// IRON WALL: the match. The only file the display needs in order to play.
//
//   SCHEMA                    version of the save
//   STARTER_HANDICAP          hit points that the player starting each round is short of
//   TURN_LIMIT                turns per round, after that the hit points decide
//   COLORS, EMBLEMS           selectable colours and emblems
//   readWish(raw)             valid settings from arbitrary data
//   createMatch(wish, seed)   new match, never throws
//   restoreMatch(payload)     match from serialize(), or null
//
// Every action answers with { ok, reason, message, report? }. With ok: false nothing has changed,
// message is then a short German sentence. All methods are at the end of makeMatch().
//
// Additions to the design in view():
//   shot            report of the last shot, stays after drive and ability (last is
//                   the report of the last action of any kind)
//   turnsLeft       turns until the decision on points, limit is the fixed limit
//   clouds[].left   turns that the shooting player's opponent still stands in it
//   tanks[].tilt    like Item.rotation: positive = right side lower
//   tanks[].reach   distance still allowed in this turn
//   tanks[].danger  hit points that lava or water cost at this spot at the end of the own turn, 0 = safe
//   opener          who began this round and therefore started with STARTER_HANDICAP less
//   terrain().origin  top edges per column at the start of the round, so the display recognises craters
//   bursts[].r      blast radius (smoke: radius of the cloud), 0 for 'leer' = left the world
//
// forecast(x) predicts a drive without driving: null if drive(x) would reject it, otherwise
//   { x, y, tilt, slid, fall, danger, stop }: position after sliding, distance slid, hit points
//   from falling and from lava or water at the end of the turn, stop = reason for an early end or ''.
//
// Randomness: nothing is carried forward, every value comes from hash(seed, turn, purpose). That is why
// a restored match continues exactly the same way.

import { random, hash, sin, cos } from './det.mjs';
import { W, H, N, CW, WALL, STEEL, MASONRY, MAX_SECTIONS, createTerrain, restoreTerrain } from './terrain.mjs';
import { LANDS, landById } from './lands.mjs';
import { generate } from './generate.mjs';
import { TANKS, TANK_GAP, HULL_HALF, BARREL, tankById, shapeOf, turretOf, wedged, poseAt, driveTank, settleTank, minX, maxX } from './tanks.mjs';
import { AMMO, SKILLS, UNLIMITED, ammoById, skillById, fullStock, fullSkills } from './arsenal.mjs';
import { makeWorld, shoot, rawDamage, previewPath } from './ballistics.mjs';

export const SCHEMA = 1;
export const STARTER_HANDICAP = 10;
export const TURN_LIMIT = 60;
export const COLORS = Object.freeze(['rot', 'blau', 'gruen', 'gelb', 'violett', 'grau']);
export const EMBLEMS = Object.freeze(['baer', 'adler', 'wolf', 'steinbock', 'blitz', 'stern']);

// power at the start of a round: so low that a shot without aiming almost never hits
const START_POWER = 50;
const START_POWER_LIGHT = 30;   // with low gravity

const PHASES = ['zug', 'runde', 'ende'];
const ROUNDS = [1, 3, 5];
const WIND_LIMIT = [0, 3, 6, 10];
const REPEAT_LIMIT = 2;
const NAME_LIMIT = 14;
const SMOKE_TURNS = 2;
const SMOKE_JITTER = 4;         // Degrees
const SMOKE_POWER = 0.08;       // share of the power: at medium angles the angle alone hardly changes the range
const FALL_FREE = 16;
const FALL_COST = 0.5;
const FALL_MOST = 40;

// Purposes for hash(), so that random values of a turn do not repeat each other.
const FOR_START = 1, FOR_LAND = 2, FOR_FIELD = 3, FOR_WIND = 4, FOR_JITTER = 5, FOR_MOVE = 6, FOR_LOT = 7;

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cutName(name, limit) {
    let end = Math.min(name.length, limit);
    const last = name.charCodeAt(end - 1);
    if (end < name.length && last >= 0xd800 && last <= 0xdbff) end -= 1;
    return name.slice(0, end).trim();
}

function cleanName(value) {
    if (typeof value !== 'string') return '';
    const visible = value.slice(0, 200)
        .replace(/\s+/g, ' ')
        .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufff9-\uffff]/g, '')
        .replace(/([\ud800-\udbff][\udc00-\udfff])|[\ud800-\udfff]/g, '$1')
        .trim();
    return cutName(visible, NAME_LIMIT);
}

function cleanNames(raw) {
    const source = Array.isArray(raw) ? raw : [];
    const first = cleanName(source[0]) || 'Person 1';
    const wanted = cleanName(source[1]) || 'Person 2';
    let second = wanted;
    for (let n = 2; second.toLowerCase() === first.toLowerCase(); n += 1) {
        second = cutName(wanted, NAME_LIMIT - 2) + ' ' + n;
    }
    return [first, second];
}

function choice(value, list, fallback) {
    return list.includes(value) ? value : fallback;
}

/** Two different entries from list. */
function distinct(raw, list, defaults) {
    const source = Array.isArray(raw) ? raw : [];
    const first = choice(source[0], list, defaults[0]);
    let second = choice(source[1], list, defaults[1]);
    if (second === first) second = defaults[1] !== first ? defaults[1] : defaults[0];
    return [first, second];
}

/** landById() also knows the countries of the campaign, in the duel only the eight from LANDS apply. */
function isDuelLand(id) {
    return LANDS.some(land => land.id === id);
}

export function readWish(raw) {
    const wish = isRecord(raw) ? raw : {};
    const tanks = Array.isArray(wish.tanks) ? wish.tanks : [];
    const types = TANKS.map(tank => tank.id);
    const all = AMMO.map(ammo => ammo.id);
    const allowed = Array.isArray(wish.ammo) ? wish.ammo : all;
    return {
        names: cleanNames(wish.names),
        tanks: [choice(tanks[0], types, 'keiler'), choice(tanks[1], types, 'keiler')],
        colors: distinct(wish.colors, COLORS, ['rot', 'blau']),
        emblems: distinct(wish.emblems, EMBLEMS, ['baer', 'adler']),
        land: isDuelLand(wish.land) ? wish.land : 'zufall',
        rounds: choice(wish.rounds, ROUNDS, 3),
        first: choice(wish.first, [0, 1, -1], -1) + 0,
        wind: choice(wish.wind, [0, 1, 2, 3], 2) + 0,
        scarce: wish.scarce === true,
        skills: wish.skills !== false,
        ammo: all.filter(id => id === 'standard' || allowed.includes(id)),
        preview: wish.preview !== false,
        show: choice(wish.show, ['still', 'schritte'], 'schritte')
    };
}

// ---------------------------------------------------------------------------
// Messages and sentences
// ---------------------------------------------------------------------------

const MESSAGES = {
    phase: 'Das ist im Moment nicht möglich.',
    zug: 'Dieser Zug ist schon vorbei.',
    wert: 'Dieser Wert ist nicht erlaubt.',
    munition: 'Diese Munition gibt es nicht.',
    gesperrt: 'Das ist in dieser Partie nicht erlaubt.',
    leer: 'Davon ist nichts mehr da.',
    faehigkeit: 'Diese Fähigkeit gibt es nicht.',
    einmal: 'Pro Zug ist nur eine Fähigkeit möglich.',
    voll: 'Der Panzer ist unbeschädigt.',
    platz: 'Dafür ist hier kein Platz.',
    ziel: 'Der Panzer steht bereits dort.',
    treibstoff: 'Der Treibstoff ist aufgebraucht.',
    reichweite: 'Weiter fährt der Panzer in diesem Zug nicht.',
    hang: 'Der Hang ist zu steil.',
    hindernis: 'Ein Hindernis versperrt den Weg.',
    abgrund: 'Dort würde der Panzer abstürzen.',
    panzer: 'Der andere Panzer versperrt den Weg.',
    rand: 'Hier endet das Spielfeld.'
};

const DONE = Object.freeze({ ok: true, reason: '', message: '' });

function refuse(reason) {
    return { ok: false, reason: reason, message: MESSAGES[reason] };
}

function points(n) {
    return n === 1 ? '1 Lebenspunkt' : n + ' Lebenspunkte';
}

/** Metres for sentences: short distances exact, long ones rounded. */
function metres(n) {
    const value = n < 20 ? Math.max(1, Math.round(n)) : Math.round(n / 5) * 5;
    return value + ' Meter';
}

function sumOf(damage, player, causes) {
    let sum = 0;
    for (const entry of damage) if (entry.player === player && causes.includes(entry.cause)) sum += entry.amount;
    return sum;
}

function hazardPlace(hazard) {
    return hazard.kind === 'lava' ? 'in der Lava' : 'im Wasser';
}

/** Sentence about where a shot without damage to the opponent landed. */
function missText(fromX, toX, me, other, bursts) {
    let best = null;
    for (const burst of bursts) {
        if (burst.lost) continue;
        if (best === null || Math.abs(burst.x - toX) < Math.abs(best.x - toX)) best = burst;
    }
    if (best === null) return 'Das Geschoss von ' + me + ' fliegt über das Spielfeld hinaus. ' + other + ' bleibt unversehrt.';
    const off = Math.abs(best.x - toX);
    if (off <= HULL_HALF) return me + ' trifft den Boden bei ' + other + ', aber ohne Wirkung.';
    const short = (best.x - toX) * (toX - fromX) < 0;
    const where = metres(off) + (short ? ' zu kurz.' : ' zu weit.');
    if (off <= 120) return 'Knapp daneben. ' + me + ' schiesst ' + where + ' ' + other + ' bleibt unversehrt.';
    return me + ' schiesst ' + where + ' ' + other + ' bleibt unversehrt.';
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function deepFreeze(value) {
    if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
    for (const key of Object.keys(value)) deepFreeze(value[key]);
    return Object.freeze(value);
}

function clampWhole(value, low, high) {
    return Math.max(low, Math.min(high, Math.round(value)));
}

function emptyRound(tanks) {
    return tanks.map(tank => ({ shots: 0, hits: 0, damage: 0, hp: tank.hp }));
}

const HASH_START = 0x811c9dc5;

function textHash(text, start) {
    let h = start;
    for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return h >>> 0;
}

function toSeed(value) {
    return typeof value === 'number' && value - value === 0 ? Math.floor(Math.abs(value)) % 4294967296 : 1;
}

// ---------------------------------------------------------------------------
// New round
// ---------------------------------------------------------------------------

/** state contains everything that is in the save except the terrain. */
function freshState(wish, seed, starter, turn) {
    return {
        wish: wish, seed: seed, starter: starter,
        phase: 'zug', turn: turn, active: starter, opener: starter,
        round: 1, repeats: 0, roundTurns: 0, score: [0, 0],
        land: '', wind: 0, hazard: null, decor: [], clouds: [], tanks: [],
        driven: 0, extra: 0, skillUsed: false,
        last: null, shot: null, result: null,
        stats: [0, 1].map(() => ({ shots: 0, hits: 0, damage: 0, rounds: 0, best: 0 })),
        roundStats: []
    };
}

function roundSeed(state) {
    return hash(state.seed, 10 * state.round + state.repeats, FOR_FIELD);
}

function pickLand(state) {
    if (state.wish.land !== 'zufall') return state.wish.land;
    const others = LANDS.filter(land => land.id !== state.land);
    return others[hash(state.seed, 10 * state.round + state.repeats, FOR_LAND) % others.length].id;
}

function makeTank(type, wish, index, x, power) {
    const stock = fullStock(wish.ammo, wish.scarce);
    for (const id of Object.keys(type.ammo)) if (stock[id] > 0) stock[id] += type.ammo[id];
    return {
        x: x, y: 0, tilt: 0,
        angle: index === 0 ? 50 : 130, power: power, ammo: 'standard',
        hp: type.hp, fuel: type.fuel, maxFuel: type.fuel,
        alive: true, shield: false, stock: stock, skills: fullSkills(wish.skills)
    };
}

/** All top edges per column that have air above them. */
function surfaceOf(columns) {
    return columns.map(column => {
        const tops = [];
        for (let k = 0; k < column.length; k += 1) if (k === 0 || column[k - 1][1] < column[k][0]) tops.push(column[k][0]);
        return tops;
    });
}

/** Builds the battlefield and tanks of the round and returns the terrain. */
function openRound(state) {
    state.land = pickLand(state);
    const land = landById(state.land);
    const field = generate(state.land, roundSeed(state));
    const terrain = createTerrain(field.columns, land);
    const wish = state.wish;
    state.phase = 'zug';
    state.active = state.opener;
    state.roundTurns = 0;
    state.hazard = field.hazard === null ? null
        : { kind: field.hazard.kind, level: field.hazard.level, damage: field.hazard.damage };
    state.decor = field.decor.map(item => Object.assign({}, item));
    state.clouds = [];
    state.tanks = [0, 1].map(i => {
        const tank = makeTank(tankById(wish.tanks[i]), wish, i, Math.round(field.starts[i]), land.gravity < 0.7 ? START_POWER_LIGHT : START_POWER);
        tank.y = terrain.surfaceAt(tank.x);
        const pose = poseAt(terrain, tank.x, tank.y);
        tank.y = pose.y;
        tank.tilt = pose.tilt;
        return tank;
    });
    // The first shot is worth a lot. Without compensation the starting player wins about 60 % of the rounds.
    state.tanks[state.opener].hp -= STARTER_HANDICAP;
    state.driven = 0;
    state.extra = 0;
    state.skillUsed = false;
    state.last = null;
    state.shot = null;
    state.result = null;
    state.roundStats = emptyRound(state.tanks);
    const most = windLimit(state);
    state.wind = clampWhole((random(hash(state.seed, state.turn, FOR_WIND))() * 2 - 1) * most, -most, most) + 0;
    return terrain;
}

function windLimit(state) {
    return Math.min(10, Math.round(WIND_LIMIT[state.wish.wind] * landById(state.land).windFactor));
}

/** The wind turns by at most 2 per turn and tends to weaken again at the outer end. */
function nextWind(state) {
    const most = windLimit(state);
    if (most === 0) return 0;
    const r = random(hash(state.seed, state.turn, FOR_WIND));
    const lean = r() * 2 - 1 - 0.35 * state.wind / most;
    const change = clampWhole(lean * (most > 3 ? 2.4 : 1.4), -2, 2);
    return Math.max(-most, Math.min(most, state.wind + change)) + 0;
}

// ---------------------------------------------------------------------------
// Match
// ---------------------------------------------------------------------------

function makeMatch(state, field, revision, surface) {
    let terrain = field;
    let origin = deepFreeze(surface);
    let base = revision - field.revision;       // keeps the terrain revision rising across rounds
    let shownView = null;
    let shownTerrain = null;
    let shownReach = null;
    let savedField = null;

    // --- General --------------------------------------------------------------

    function changed() {
        shownView = null;
        shownReach = null;
    }

    function typeOf(player) {
        return tankById(state.wish.tanks[player]);
    }

    function nameOf(player) {
        return state.wish.names[player];
    }

    function land() {
        return landById(state.land);
    }

    function world() {
        return makeWorld(terrain, state.tanks, land().gravity, state.wind);
    }

    function newReport(kind) {
        const tank = state.tanks[state.active];
        return {
            kind: kind, by: state.active, turn: state.turn, ammo: tank.ammo, skill: '',
            angle: tank.angle, power: tank.power, paths: [], bursts: [], changed: null,
            damage: [], moved: [], text: ''
        };
    }

    function keep(report) {
        for (const player of [0, 1]) state.roundStats[player].hp = state.tanks[player].hp;
        state.last = deepFreeze(report);
        if (report.kind === 'schuss') state.shot = state.last;
        changed();
        return { ok: true, reason: '', message: '', report: state.last };
    }

    function smoked(tank) {
        return state.clouds.some(cloud => {
            const dx = tank.x - cloud.x, dy = tank.y - 14 - cloud.y;
            return dx * dx + dy * dy <= cloud.r * cloud.r;
        });
    }

    // --- Damage and movement ----------------------------------------------------

    /** Deducts hit points and records them. Never more than are left. */
    function hurt(report, player, amount, cause) {
        const tank = state.tanks[player];
        const taken = Math.min(tank.hp, Math.max(1, Math.round(amount)));
        if (!(amount > 0) || taken <= 0) return;
        tank.hp -= taken;
        tank.alive = tank.hp > 0;
        report.damage.push({ player: player, amount: taken, cause: cause, x: tank.x, y: tank.y });
        if (player !== state.active) {
            state.stats[state.active].damage += taken;
            state.roundStats[state.active].damage += taken;
        }
    }

    function fallDamage(fall) {
        return fall > FALL_FREE ? Math.min(FALL_MOST, (fall - FALL_FREE) * FALL_COST) : 0;
    }

    /**
     * Both tanks look for grip after the ground or a tank has moved. If one slides away,
     * the other can lose its support and is checked once more.
     */
    function settleTanks(report) {
        const start = state.tanks.map(tank => ({ x: tank.x, y: tank.y })), falls = [0, 0], open = [true, true];
        for (let pass = 0; pass < 4; pass += 1) {
            for (const player of [0, 1]) {
                if (!open[player]) continue;
                open[player] = false;
                const tank = state.tanks[player];
                const rest = settleTank(terrain, tank, state.tanks[1 - player].x, land().grip);
                if (rest.x !== tank.x) open[1 - player] = true;
                tank.x = rest.x;
                tank.y = rest.y;
                tank.tilt = rest.tilt;
                falls[player] = Math.max(falls[player], rest.fall);
            }
        }
        for (const player of [0, 1]) {
            const tank = state.tanks[player], from = start[player];
            if (tank.x !== from.x || Math.abs(tank.y - from.y) >= 0.5) {
                report.moved.push({ player: player, fromX: from.x, fromY: from.y, x: tank.x, y: tank.y });
            }
            hurt(report, player, fallDamage(falls[player]), 'sturz');
        }
    }

    /** What happens to the other tank when a drive, a relocation or a wall takes away its grip. */
    function otherText(report) {
        const to = 1 - state.active, fall = sumOf(report.damage, to, ['sturz']);
        const move = report.moved.find(entry => entry.player === to);
        if (move === undefined) return '';
        const start = ' ' + nameOf(to) + ' verliert den Halt';
        if (!state.tanks[to].alive) return start + ', stürzt und verliert den Panzer.';
        if (fall > 0) return start + ', stürzt und verliert ' + points(fall) + '.';
        return Math.abs(move.x - move.fromX) >= 4 ? start + ' und rutscht ab.' : '';
    }

    /** After every change of the ground: let it slide, check decoration, set the tanks. */
    function settleGround(report) {
        report.changed = terrain.settle();
        if (report.changed === null) return;
        state.decor = state.decor.filter(item => Math.abs(terrain.surfaceAt(item.x) - item.y) <= 3);
        settleTanks(report);
    }

    // --- Shot ---------------------------------------------------------------------

    function addCloud(burst, ammo) {
        state.clouds.push({ x: burst.x, y: burst.y, r: ammo.radius, left: SMOKE_TURNS, by: state.active });
    }

    function explode(report, bursts, ammo) {
        const reach = typeOf(state.active).bonus.blast;
        const found = rawDamage(state.tanks.map(shapeOf), bursts, ammo, reach);
        for (const burst of bursts) {
            const force = burst.whole ? ammo.whole : ammo;
            report.bursts.push({
                x: burst.x, y: burst.y, kind: burst.kind,
                r: burst.lost ? 0 : Math.round(force.radius * (ammo.harmless ? 1 : reach))
            });
        }
        if (ammo.harmless) {
            for (const burst of bursts) if (!burst.lost) addCloud(burst, ammo);
            return;
        }
        for (const player of [0, 1]) {
            const tank = state.tanks[player];
            // Friendly fire does full damage: without shield and without the strength of the own cannon.
            const factor = (1 - typeOf(player).armor) * (player === state.active ? 1
                : typeOf(state.active).bonus.force * (tank.shield ? 0.5 : 1));
            hurt(report, player, found.direct[player] * factor, 'direkt');
            hurt(report, player, found.blast[player] * factor, 'flaeche');
        }
        for (const burst of bursts) {
            if (!burst.lost) terrain.carve(burst.x, burst.y, (burst.whole ? ammo.whole : ammo).crater * reach);
        }
        settleGround(report);
    }

    /** fromX and toX are the positions before the impact. */
    function shotText(report, bursts, ammo, fromX, toX) {
        const by = state.active, to = 1 - by;
        const me = nameOf(by), other = nameOf(to);
        const target = state.tanks[to], own = state.tanks[by];
        if (ammo.harmless) {
            if (bursts[0].lost) return 'Das Rauchgeschoss von ' + me + ' fliegt über das Spielfeld hinaus. ' + other + ' hat freie Sicht.';
            return smoked(target) ? me + ' hüllt ' + other + ' in Rauch.'
                : 'Der Rauch von ' + me + ' liegt neben ' + other + '.';
        }
        const direct = sumOf(report.damage, to, ['direkt']);
        const blast = sumOf(report.damage, to, ['flaeche']);
        const fall = sumOf(report.damage, to, ['sturz']);
        const self = sumOf(report.damage, by, ['direkt', 'flaeche', 'sturz']);
        if (!target.alive && !own.alive) return me + ' und ' + other + ' verlieren beide ihren Panzer.';
        let text;
        if (!target.alive) {
            text = (direct > 0 ? 'Volltreffer. ' : '') + me + ' zerstört den Panzer von ' + other + '.';
        } else if (direct > 0) {
            text = 'Volltreffer von ' + me + '. ' + other + ' verliert ' + points(direct + blast + fall) + '.';
        } else if (blast > 0) {
            text = me + ' trifft daneben, aber nah genug. ' + other + ' verliert ' + points(blast + fall) + '.';
        } else if (fall > 0) {
            text = me + ' sprengt den Boden weg. ' + other + ' stürzt und verliert ' + points(fall) + '.';
        } else if (self > 0) {
            text = me + ' trifft sich selbst.';
        } else {
            text = missText(fromX, toX, me, other, bursts);
        }
        if (!own.alive) return text + ' ' + me + ' zerstört dabei den eigenen Panzer.';
        if (self > 0) text += ' ' + me + ' verliert ' + points(self) + '.';
        if (self > 0 && direct + blast + fall === 0) text += ' ' + other + ' bleibt unversehrt.';
        return text;
    }

    function fire(turn) {
        if (state.phase !== 'zug') return refuse('phase');
        if (turn !== state.turn) return refuse('zug');
        const by = state.active, tank = state.tanks[by];
        const ammo = ammoById(tank.ammo);
        if (tank.stock[ammo.id] === 0) return refuse('leer');

        const report = newReport('schuss');
        let angle = tank.angle, power = tank.power;
        if (smoked(tank)) {
            const r = random(hash(state.seed, state.turn, FOR_JITTER));
            angle += (r() * 2 - 1) * SMOKE_JITTER;
            power *= 1 + (r() * 2 - 1) * SMOKE_POWER;
        }
        const flight = shoot(world(), by, ammo, angle, power);
        const fromX = tank.x, toX = state.tanks[1 - by].x;
        report.paths = flight.paths;
        if (tank.stock[ammo.id] > 0) tank.stock[ammo.id] -= 1;

        const before = state.stats[by].damage;
        explode(report, flight.bursts, ammo);
        const done = state.stats[by].damage - before;
        for (const stats of [state.stats[by], state.roundStats[by]]) {
            stats.shots += 1;
            if (done > 0) stats.hits += 1;
        }
        state.stats[by].best = Math.max(state.stats[by].best, done);
        report.text = shotText(report, flight.bursts, ammo, fromX, toX);
        endTurn(report);
        return keep(report);
    }

    // --- End of turn ------------------------------------------------------------

    /** Hit points that lava or water cost a tank at height y at the end of its turn. */
    function dangerAt(y) {
        return state.hazard !== null && y - 14 > state.hazard.level ? state.hazard.damage : 0;
    }

    /** If the round is already decided, the hazard no longer counts: a victory never becomes a draw. */
    function applyHazard(report) {
        const tank = state.tanks[state.active];
        if (dangerAt(tank.y) === 0 || !state.tanks[0].alive || !state.tanks[1].alive) return;
        const before = tank.hp;
        hurt(report, state.active, state.hazard.damage, 'gefahr');
        const lost = before - tank.hp;
        report.text += ' ' + nameOf(state.active) + (tank.alive
            ? ' verliert ' + hazardPlace(state.hazard) + ' ' + points(lost) + '.'
            : ' verliert ' + hazardPlace(state.hazard) + ' den Panzer.');
    }

    function endTurn(report) {
        applyHazard(report);
        const other = 1 - state.active;
        state.tanks[other].shield = false;
        for (const cloud of state.clouds) if (cloud.by !== state.active) cloud.left -= 1;
        state.clouds = state.clouds.filter(cloud => cloud.left > 0);
        state.turn += 1;
        state.roundTurns += 1;
        const alive = state.tanks.map(tank => tank.alive);
        if (!alive[0] || !alive[1]) {
            endRound(alive[0] ? 0 : alive[1] ? 1 : -1, alive[0] || alive[1] ? 'zerstoert' : 'beide');
            return;
        }
        if (state.roundTurns >= TURN_LIMIT) {
            const share = state.tanks.map((tank, i) => tank.hp / typeOf(i).hp);
            endRound(share[0] > share[1] ? 0 : share[1] > share[0] ? 1 : -1, 'punkte');
            return;
        }
        state.active = other;
        state.driven = 0;
        state.extra = 0;
        state.skillUsed = false;
        state.wind = nextWind(state);
        rearm(state.tanks[other]);
    }

    /** Emergency charge and a selection that can also be fired. */
    function rearm(tank) {
        if (!AMMO.some(ammo => !ammo.harmless && tank.stock[ammo.id] !== 0)) tank.stock.standard = 1;
        if (tank.stock[tank.ammo] !== 0) return;
        for (const ammo of AMMO) {
            if (tank.stock[ammo.id] === 0) continue;
            tank.ammo = ammo.id;
            return;
        }
    }

    function endRound(winner, reason) {
        let decided = winner, why = reason;
        if (winner < 0 && state.repeats >= REPEAT_LIMIT) {
            const damage = state.stats.map(stats => stats.damage);
            decided = damage[0] > damage[1] ? 0 : damage[1] > damage[0] ? 1
                : hash(state.seed, state.turn, FOR_LOT) % 2;
            why = 'punkte';
        }
        state.result = { winner: decided, reason: why };
        state.phase = 'runde';
        if (decided < 0) return;
        state.score[decided] += 1;
        state.stats[decided].rounds += 1;
        if (state.score[decided] >= needed()) state.phase = 'ende';
    }

    function needed() {
        return (state.wish.rounds + 1) / 2;
    }

    // --- Controls -----------------------------------------------------------------

    function setNumber(key, value, low, high) {
        if (state.phase !== 'zug') return refuse('phase');
        if (!Number.isInteger(value) || value < low || value > high) return refuse('wert');
        const tank = state.tanks[state.active];
        if (tank[key] !== value) {
            tank[key] = value + 0;
            changed();
        }
        return DONE;
    }

    function aim(angle) {
        return setNumber('angle', angle, 0, 180);
    }

    function charge(power) {
        return setNumber('power', power, 10, 100);
    }

    function load(id) {
        if (state.phase !== 'zug') return refuse('phase');
        const ammo = ammoById(id);
        if (ammo === null) return refuse('munition');
        const tank = state.tanks[state.active];
        if (tank.stock[id] === 0) return refuse(state.wish.ammo.includes(id) ? 'leer' : 'gesperrt');
        if (tank.ammo !== id) {
            tank.ammo = id;
            changed();
        }
        return DONE;
    }

    function preview() {
        if (state.phase !== 'zug' || !state.wish.preview) return [];
        const tank = state.tanks[state.active];
        if (smoked(tank)) return [];
        return previewPath(world(), state.active, tank.angle, tank.power, typeOf(state.active).bonus.preview);
    }

    // --- Driving ------------------------------------------------------------------

    function reachLeft(player) {
        const total = typeOf(player).reach + (player === state.active ? state.extra : 0);
        return Math.max(0, total - (player === state.active ? state.driven : 0));
    }

    function driveTo(x) {
        const by = state.active, type = typeOf(by);
        return driveTank(terrain, state.tanks[by], x, {
            fuel: state.tanks[by].fuel, reach: reachLeft(by), maxClimb: type.maxClimb,
            grip: land().grip, otherX: state.tanks[1 - by].x, fall: FALL_FREE
        });
    }

    function inside(x) {
        return Math.max(minX(), Math.min(maxX(), x));
    }

    function forecast(x) {
        if (state.phase !== 'zug' || typeof x !== 'number' || x - x !== 0) return null;
        const trip = driveTo(inside(x));
        if (trip.distance === 0) return null;
        const rest = settleTank(terrain, trip, state.tanks[1 - state.active].x, land().grip);
        return Object.freeze({
            x: rest.x, y: rest.y, tilt: rest.tilt, slid: rest.slid,
            fall: Math.round(fallDamage(rest.fall)), danger: dangerAt(rest.y), stop: trip.stop
        });
    }

    function reachable() {
        if (shownReach === null) {
            const tank = state.tanks[state.active];
            shownReach = state.phase !== 'zug' ? { from: tank.x, to: tank.x }
                : { from: driveTo(minX()).x, to: driveTo(maxX()).x };
            Object.freeze(shownReach);
        }
        return shownReach;
    }

    function drive(x) {
        if (state.phase !== 'zug') return refuse('phase');
        if (typeof x !== 'number' || x - x !== 0) return refuse('wert');
        const by = state.active, tank = state.tanks[by];
        const trip = driveTo(inside(x));
        if (trip.distance === 0) return refuse(trip.stop || 'ziel');

        const report = newReport('fahrt');
        const fromX = tank.x, fromY = tank.y;
        tank.x = trip.x;
        tank.y = trip.y;
        tank.tilt = trip.tilt;
        tank.fuel = Math.max(0, Math.round((tank.fuel - trip.cost) * 100) / 100);
        state.driven += trip.distance;
        settleTanks(report);
        const slid = Math.abs(tank.x - trip.x);
        report.moved = [{ player: by, fromX: fromX, fromY: fromY, x: tank.x, y: tank.y }]
            .concat(report.moved.filter(move => move.player !== by));
        const fall = sumOf(report.damage, by, ['sturz']);
        report.text = nameOf(by) + ' fährt ' + trip.distance + ' Meter nach ' + (trip.x < fromX ? 'links' : 'rechts')
            + (slid >= 4 ? ' und rutscht ' + metres(slid) + ' ab.' : '.');
        if (fall > 0) report.text += tank.alive ? ' Der Sturz kostet ' + points(fall) + '.' : ' Der Sturz zerstört den Panzer.';
        report.text += otherText(report);
        if (!state.tanks[0].alive || !state.tanks[1].alive) endTurn(report);
        return keep(report);
    }

    // --- Abilities ------------------------------------------------------------------

    /** Is the line from the turret at this angle clear? */
    function openLine(turret, side, raise, length) {
        const dx = side * cos(raise), dy = sin(raise);
        for (let d = 0; d <= length; d += 3) if (terrain.solidAt(turret.x + dx * d, turret.y - dy * d)) return false;
        return true;
    }

    /** Does the tank stand free there, and do shots towards the opponent leave the barrel and get this far past the others? */
    function hasRoom(spot, side, clear) {
        const s = sin(spot.tilt), c = cos(spot.tilt);
        for (let along = -36; along <= 36; along += 6) {
            for (const up of [12, 21]) {
                if (terrain.solidAt(spot.x + along * c + up * s, spot.y + along * s - up * c)) return false;
            }
        }
        const turret = turretOf(spot);
        return wedged(terrain, spot) === 0
            && [40, 50, 60, 70].every(raise => openLine(turret, side, raise, BARREL + 12))
            && [62, 68, 74, 80].some(raise => openLine(turret, side, raise, clear));
    }

    /** Safe spot in the own half, or null. */
    function shelter(player) {
        const tank = state.tanks[player], other = state.tanks[1 - player];
        const least = skillById('verlegung').distance;
        const from = player === 0 ? minX() + 10 : W / 2 + 40;
        const to = player === 0 ? W / 2 - 40 : maxX() - 10;
        const lean = Math.min(24, land().grip - 2);
        // First flat and open. In narrow gaps it is enough, if need be, that a steep shot gets out.
        for (const [steep, clear] of [[12, 170], [lean, 170], [lean, 90]]) {
            const spots = [];
            for (let x = from; x <= to; x += 2) {
                if (Math.abs(x - tank.x) < least || Math.abs(x - other.x) < TANK_GAP + 30) continue;
                const ground = terrain.surfaceAt(x);
                const material = terrain.materialAt(x, ground);
                if (material === STEEL || material === MASONRY || material === WALL) continue;
                if (state.hazard !== null && ground + 10 > state.hazard.level) continue;
                const pose = poseAt(terrain, x, ground);
                if (Math.abs(pose.slope) > steep || Math.abs(pose.y - ground) > 6) continue;
                const spot = { x: x, y: pose.y, tilt: pose.tilt };
                if (hasRoom(spot, other.x > x ? 1 : -1, clear)) spots.push(spot);
            }
            if (spots.length > 0) return spots[hash(state.seed, state.turn, FOR_MOVE) % spots.length];
        }
        return null;
    }

    /** Erects the wall. false if there is no room there; then nothing is changed. */
    function buildWall(report, skill) {
        const tank = state.tanks[state.active], other = state.tanks[1 - state.active];
        const x = tank.x + (other.x > tank.x ? skill.distance : 0 - skill.distance);
        const half = skill.width / 2;
        if (x - half < 0 || x + half > W || Math.abs(x - other.x) < half + HULL_HALF + 4) return false;
        const ground = terrain.groundBelow(x, tank.y - 30);
        let low = ground;
        for (let at = x - half + 1; at < x + half; at += 2) low = Math.max(low, terrain.groundBelow(at, ground));
        const first = Math.floor((x - half) / 2);
        if (terrain.fill(first, first + half - 1, ground - skill.height, Math.min(low, ground + 60), WALL) === null) return false;
        // Trees and bushes in front of it would hide the wall
        const middle = CW * (first + half / 2);
        state.decor = state.decor.filter(item => item.kind === 'fluegel' || Math.abs(item.x - middle) > CW * half / 2 + 26);
        settleGround(report);
        return true;
    }

    function useSkill(id) {
        if (state.phase !== 'zug') return refuse('phase');
        const skill = skillById(id);
        if (skill === null) return refuse('faehigkeit');
        if (!state.wish.skills) return refuse('gesperrt');
        if (state.skillUsed) return refuse('einmal');
        const by = state.active, tank = state.tanks[by], me = nameOf(by);
        if (tank.skills[id] === 0) return refuse('leer');
        const report = newReport('faehigkeit');
        report.skill = id;

        if (id === 'reparatur') {
            const gain = Math.min(skill.amount, typeOf(by).hp - tank.hp);
            if (gain <= 0) return refuse('voll');
            tank.hp += gain;
            report.text = me + ' repariert den Panzer und gewinnt ' + points(gain) + '.';
        } else if (id === 'schild') {
            tank.shield = true;
            report.text = me + ' spannt einen Schutzschild auf.';
        } else if (id === 'treibstoff') {
            tank.fuel += skill.amount;
            tank.maxFuel = Math.max(tank.maxFuel, Math.ceil(tank.fuel));
            state.extra += skill.reach;
            report.text = me + ' tankt nach und fährt in diesem Zug weiter.';
        } else if (id === 'verlegung') {
            const spot = shelter(by);
            if (spot === null) return refuse('platz');
            report.moved.push({ player: by, fromX: tank.x, fromY: tank.y, x: spot.x, y: spot.y });
            tank.x = spot.x;
            tank.y = spot.y;
            tank.tilt = spot.tilt;
            report.text = me + ' verlegt den Panzer an eine sichere Stelle.';
            settleTanks(report);
            report.moved = report.moved.filter((move, i) => i === 0 || move.player !== by);
        } else {
            if (!buildWall(report, skill)) return refuse('platz');
            report.text = me + ' errichtet einen Wall.';
        }
        report.text += otherText(report);
        tank.skills[id] -= 1;
        state.skillUsed = true;
        if (skill.endsTurn || !state.tanks[0].alive || !state.tanks[1].alive) endTurn(report);
        return keep(report);
    }

    // --- Rounds ---------------------------------------------------------------------

    function replaceField(next) {
        base += terrain.revision;
        terrain = next;
        origin = deepFreeze(surfaceOf(next.columns));
        shownTerrain = null;
        changed();
    }

    function nextRound() {
        if (state.phase !== 'runde') return refuse('phase');
        const winner = state.result.winner;
        if (winner < 0) {
            state.repeats += 1;
            state.opener = 1 - state.opener;
        } else {
            state.round += 1;
            state.repeats = 0;
            state.opener = 1 - winner;
        }
        state.turn += 1;
        replaceField(openRound(state));
        return DONE;
    }

    function rematch(seed) {
        if (state.phase !== 'ende') return refuse('phase');
        state = freshState(state.wish, toSeed(seed), 1 - state.starter, state.turn + 1);
        replaceField(openRound(state));
        return DONE;
    }

    // --- Output -----------------------------------------------------------------------

    function tankView(tank, player) {
        const type = typeOf(player);
        return {
            name: nameOf(player), type: type.id,
            color: state.wish.colors[player], emblem: state.wish.emblems[player],
            x: tank.x, y: tank.y, tilt: tank.tilt, angle: tank.angle, power: tank.power, ammo: tank.ammo,
            hp: tank.hp, maxHp: type.hp, fuel: Math.floor(tank.fuel), maxFuel: tank.maxFuel, reach: reachLeft(player),
            alive: tank.alive, shield: tank.shield, danger: dangerAt(tank.y),
            stock: Object.assign({}, tank.stock), skills: Object.assign({}, tank.skills),
            smoked: smoked(tank)
        };
    }

    function view() {
        if (shownView !== null) return shownView;
        shownView = deepFreeze({
            phase: state.phase, turn: state.turn, active: state.active, opener: state.opener,
            round: state.round, rounds: state.wish.rounds, needed: needed(), score: state.score.slice(),
            land: state.land, gravity: land().gravity, wind: state.wind,
            hazard: state.hazard === null ? null : Object.assign({}, state.hazard),
            decor: state.decor.map(item => Object.assign({}, item)),
            clouds: state.clouds.map(cloud => ({ x: cloud.x, y: cloud.y, r: cloud.r, left: cloud.left })),
            tanks: state.tanks.map(tankView),
            skillUsed: state.skillUsed, last: state.last, shot: state.shot,
            limit: TURN_LIMIT, turnsLeft: Math.max(0, TURN_LIMIT - state.roundTurns),
            result: state.result === null ? null : Object.assign({}, state.result),
            stats: state.stats.map(stats => Object.assign({}, stats)),
            roundStats: state.roundStats.map(stats => Object.assign({}, stats)),
            wish: state.wish
        });
        return shownView;
    }

    /** dirty covers everything that has changed since the last object delivered. */
    function terrainView() {
        const now = base + terrain.revision;
        if (shownTerrain === null || shownTerrain.revision !== now) {
            shownTerrain = Object.freeze({
                revision: now, columns: terrain.columns, dirty: terrain.dirty || [0, N - 1], origin: origin
            });
            terrain.clean();
        }
        return shownTerrain;
    }

    function summary() {
        const names = state.wish.names;
        // Progress first: the round, with only one round the turn
        const count = state.wish.rounds > 1 ? 'Runde ' + state.round + ', ' : state.phase === 'zug' ? 'Zug ' + (state.roundTurns + 1) + ', ' : '';
        if (state.phase === 'zug') return count + names[state.active] + ' am Zug';
        const winner = state.result.winner;
        if (state.phase === 'ende') {
            return names[winner] + (state.wish.rounds > 1
                ? ' gewinnt ' + state.score[winner] + ':' + state.score[1 - winner] : ' hat gewonnen');
        }
        return count + (winner < 0 ? 'unentschieden' : 'Sieg für ' + names[winner]);
    }

    /** Aiming and loading do not change the terrain: its text including checksum holds until the next change. */
    function serialize() {
        const now = base + terrain.revision;
        if (savedField === null || savedField.revision !== now || savedField.origin !== origin) {
            const text = JSON.stringify({ revision: now, origin: origin, terrain: terrain.serialize() }).slice(0, -1) + ',"state":';
            savedField = { revision: now, origin: origin, text: text, check: textHash(text, HASH_START) };
        }
        const rest = JSON.stringify(state) + '}';
        return '{"schema":' + SCHEMA + ',"check":' + textHash(rest, savedField.check) + ',"data":' + savedField.text + rest + '}';
    }

    return Object.freeze({
        view: view, terrain: terrainView, reachable: reachable,
        drive: drive, forecast: forecast, aim: aim, charge: charge, load: load, useSkill: useSkill,
        preview: preview, fire: fire, nextRound: nextRound, rematch: rematch,
        serialize: serialize, summary: summary
    });
}

export function createMatch(wish, seed) {
    const clean = deepFreeze(readWish(wish));
    const root = toSeed(seed);
    const starter = clean.first === -1 ? hash(root, 0, FOR_START) % 2 : clean.first;
    const state = freshState(clean, root, starter, 1);
    const terrain = openRound(state);
    return makeMatch(state, terrain, 1, surfaceOf(terrain.columns));
}

// ---------------------------------------------------------------------------
// Reading the save
// ---------------------------------------------------------------------------
//
// { schema, check, data: { revision, origin, terrain, state } }. check detects any accidental damage.
// Every value is still checked afterwards: no save may later trigger an exception.

function finite(value, low, high) {
    return typeof value === 'number' && value >= low && value <= high;
}

function whole(value, low, high) {
    return Number.isInteger(value) && value >= low && value <= high;
}

function sameKeys(value, model) {
    if (!isRecord(value)) return false;
    const keys = Object.keys(value);
    return keys.length === model.length && model.every(key => keys.includes(key));
}

function pairOf(value, test) {
    return Array.isArray(value) && value.length === 2 && test(value[0], 0) && test(value[1], 1);
}

const FAR = 1e6;
const COUNT = 1e9;
const STATE_KEYS = Object.keys(freshState(null, 1, 0, 1));
const TANK_KEYS = Object.keys(makeTank(TANKS[0], { ammo: [], scarce: false, skills: false }, 0, 0, 50));
const REPORT_KEYS = ['kind', 'by', 'turn', 'ammo', 'skill', 'angle', 'power', 'paths', 'bursts', 'changed', 'damage', 'moved', 'text'];

function validWish(raw) {
    return isRecord(raw) && JSON.stringify(readWish(raw)) === JSON.stringify(raw);
}

function validTank(tank, player, wish) {
    const type = tankById(wish.tanks[player]);
    if (!sameKeys(tank, TANK_KEYS)) return false;
    if (!whole(tank.x, minX(), maxX()) || !finite(tank.y, -200, H) || !finite(tank.tilt, -90, 90)) return false;
    if (!whole(tank.angle, 0, 180) || !whole(tank.power, 10, 100)) return false;
    if (!whole(tank.hp, 0, type.hp) || tank.alive !== (tank.hp > 0) || typeof tank.shield !== 'boolean') return false;
    if (!whole(tank.maxFuel, type.fuel, type.fuel + 500) || !finite(tank.fuel, 0, tank.maxFuel)) return false;
    const full = makeTank(type, wish, player, tank.x, tank.power);
    if (!sameKeys(tank.stock, Object.keys(full.stock)) || !sameKeys(tank.skills, Object.keys(full.skills))) return false;
    for (const id of Object.keys(full.stock)) {
        const most = full.stock[id], left = tank.stock[id];
        if (most === UNLIMITED ? left !== UNLIMITED : !whole(left, 0, most)) return false;
    }
    for (const id of Object.keys(full.skills)) if (!whole(tank.skills[id], 0, full.skills[id])) return false;
    return ammoById(tank.ammo) !== null && tank.stock[tank.ammo] !== undefined;
}

function validReport(report) {
    if (report === null) return true;
    if (!sameKeys(report, REPORT_KEYS) || !['schuss', 'fahrt', 'faehigkeit'].includes(report.kind)) return false;
    if (!whole(report.by, 0, 1) || !whole(report.turn, 1, COUNT) || ammoById(report.ammo) === null) return false;
    if (report.skill !== '' && skillById(report.skill) === null) return false;
    if (!whole(report.angle, 0, 180) || !whole(report.power, 10, 100)) return false;
    if (typeof report.text !== 'string' || report.text.length > 400) return false;
    if (report.changed !== null && !pairOf(report.changed, value => whole(value, 0, N - 1))) return false;
    for (const list of [report.paths, report.bursts, report.damage, report.moved]) {
        if (!Array.isArray(list) || list.length > 12) return false;
    }
    const number = value => finite(value, -FAR, FAR);
    return report.paths.every(path => Array.isArray(path) && path.length <= 2000 && path.length % 2 === 0 && path.every(number))
        && report.bursts.every(burst => sameKeys(burst, ['x', 'y', 'kind', 'r']) && number(burst.x) && number(burst.y)
            && finite(burst.r, 0, 400) && typeof burst.kind === 'string')
        && report.damage.every(entry => sameKeys(entry, ['player', 'amount', 'cause', 'x', 'y']) && whole(entry.player, 0, 1)
            && whole(entry.amount, 1, 1000) && typeof entry.cause === 'string' && number(entry.x) && number(entry.y))
        && report.moved.every(move => sameKeys(move, ['player', 'fromX', 'fromY', 'x', 'y']) && whole(move.player, 0, 1)
            && number(move.fromX) && number(move.fromY) && number(move.x) && number(move.y));
}

function validStats(stats, keys) {
    return sameKeys(stats, keys) && keys.every(key => whole(stats[key], 0, COUNT)) && stats.hits <= stats.shots;
}

function validProgress(s) {
    const most = (s.wish.rounds + 1) / 2;
    if (!PHASES.includes(s.phase) || !whole(s.turn, 1, COUNT) || !whole(s.roundTurns, 0, TURN_LIMIT)) return false;
    if (![s.active, s.opener, s.starter].every(value => whole(value, 0, 1))) return false;
    if (!whole(s.round, 1, s.wish.rounds) || !whole(s.repeats, 0, REPEAT_LIMIT)) return false;
    if (!pairOf(s.score, value => whole(value, 0, most))) return false;
    const won = s.score[0] + s.score[1];
    if (s.phase === 'zug') {
        return s.result === null && won === s.round - 1 && s.score[0] < most && s.score[1] < most
            && s.roundTurns < TURN_LIMIT && s.tanks[0].alive && s.tanks[1].alive
            && s.tanks[s.active].stock[s.tanks[s.active].ammo] !== 0;
    }
    if (!sameKeys(s.result, ['winner', 'reason']) || !whole(s.result.winner, -1, 1)) return false;
    if (!['zerstoert', 'punkte', 'beide'].includes(s.result.reason)) return false;
    if (s.result.winner < 0) return s.phase === 'runde' && won === s.round - 1 && s.repeats < REPEAT_LIMIT;
    if (won !== s.round || s.score[s.result.winner] < 1) return false;
    return (s.score[s.result.winner] === most) === (s.phase === 'ende') && s.score[1 - s.result.winner] < most;
}

function validState(s) {
    if (!sameKeys(s, STATE_KEYS) || !validWish(s.wish) || !whole(s.seed, 0, 4294967295)) return false;
    if (!isDuelLand(s.land) || (s.wish.land !== 'zufall' && s.wish.land !== s.land)) return false;
    if (!pairOf(s.tanks, (tank, player) => validTank(tank, player, s.wish))) return false;
    if (Math.abs(s.tanks[0].x - s.tanks[1].x) < TANK_GAP) return false;
    if (!validProgress(s) || typeof s.skillUsed !== 'boolean') return false;
    if (!whole(s.driven, 0, 1000) || !whole(s.extra, 0, 1000)) return false;
    if (!whole(s.wind, -windLimit(s), windLimit(s))) return false;
    if (s.hazard !== null && !(sameKeys(s.hazard, ['kind', 'level', 'damage']) && ['lava', 'wasser'].includes(s.hazard.kind)
        && finite(s.hazard.level, 0, H) && finite(s.hazard.damage, 0, 100))) return false;
    if (!Array.isArray(s.decor) || s.decor.length > 60 || !s.decor.every(item => isRecord(item) && typeof item.kind === 'string'
        && finite(item.x, 0, W) && finite(item.y, 0, H) && finite(item.scale, 0, 10))) return false;
    if (!Array.isArray(s.clouds) || s.clouds.length > 8 || !s.clouds.every(cloud => sameKeys(cloud, ['x', 'y', 'r', 'left', 'by'])
        && finite(cloud.x, 0, W) && finite(cloud.y, -FAR, H) && finite(cloud.r, 1, 200)
        && whole(cloud.left, 1, SMOKE_TURNS) && whole(cloud.by, 0, 1))) return false;
    if (!validReport(s.last) || !validReport(s.shot)) return false;
    return pairOf(s.stats, stats => validStats(stats, ['shots', 'hits', 'damage', 'rounds', 'best']))
        && pairOf(s.roundStats, stats => validStats(stats, ['shots', 'hits', 'damage', 'hp']));
}

function validOrigin(origin) {
    return Array.isArray(origin) && origin.length === N && origin.every(tops => Array.isArray(tops)
        && tops.length > 0 && tops.length <= MAX_SECTIONS && tops.every(top => whole(top, 0, H)));
}

export function restoreMatch(payload) {
    if (typeof payload !== 'string') return null;
    let raw = null;
    try {
        raw = JSON.parse(payload);
    } catch (error) {
        return null;
    }
    if (!isRecord(raw) || raw.schema !== SCHEMA || !isRecord(raw.data)) return null;
    if (textHash(JSON.stringify(raw.data), HASH_START) !== raw.check) return null;
    const data = raw.data;
    if (!sameKeys(data, ['state', 'revision', 'origin', 'terrain']) || !whole(data.revision, 1, COUNT)) return null;
    if (!validState(data.state) || !validOrigin(data.origin)) return null;
    const terrain = restoreTerrain(data.terrain, landById(data.state.land));
    if (terrain === null) return null;
    deepFreeze(data.state.wish);
    deepFreeze(data.state.last);
    deepFreeze(data.state.shot);
    return makeMatch(data.state, terrain, data.revision, data.origin);
}

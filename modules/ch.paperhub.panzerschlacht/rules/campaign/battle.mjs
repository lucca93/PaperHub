// IRON WALL campaign: the battle with up to eight units on the field. Sister of match.mjs.
//
//   BATTLE_SCHEMA             version of the save
//   SHOT_AP                   action points for a shot of the main weapon
//   GOAL_KINDS, EXTRA_KINDS   IDs of the goals and bonus goals
//   checkSetup(setup)         '' or the reason why this setup cannot be played
//   createBattle(setup, seed) new battle, null for an invalid setup
//   restoreBattle(text)       battle from serialize(), or null
//   extraText(kind, value)    sentence for a bonus goal, in case the mission does not bring its own
//
// Actions answer with { ok, reason, message, report? } and always apply to the unit to move.
// With ok: false nothing has changed. All methods are at the end of makeBattle().
//
// SETUP (setup), pure JSON. Additions to the design, section 7:
//   goal     { kind: 'vernichten' }                      all opponents that can act, including waves
//            { kind: 'boss' }                            all units with boss
//            { kind: 'ueberleben', rounds }              this many rounds, or no opponent left
//            { kind: 'verteidigen', rounds, targets? }   ditto, plus every target must remain standing
//            { kind: 'zerstoeren', targets? }            destroy targets
//            targets are numbers from units, if omitted all buildings of the own or the enemy side.
//            kills (only ueberleben and verteidigen, none if omitted) this many opponents the player must defeat
//            themselves. If they are missing after rounds, the battle continues, at the longest up to turnLimit.
//            waveEvery (with any goal) calls wave n at the latest at the start of round 1 + n * waveEvery
//   units[]  foe    ID for tally.kills, look.type if omitted
//            article  'der', 'die', 'das' or omitted, for buildings in sentences: "Schütze das Rathaus"
//            hp     hit points at the start, stats.hp if omitted
//            shells.standard   supply of standard shells, unlimited if omitted. If all have been
//                   fired, a standard shell arrives every second round as an emergency charge
//            wave   tanks only. Waves are numbered consecutively: 1, 2, 3
//
// BONUS GOALS (extras[].kind), value is a number unless stated otherwise:
//   zuege         at most this many own turns           quote         hit rate at least in %
//   schaden       at most this much own damage          leben         at least this many % HP at the end
//   geschosse     only shells from the list value       bauwerk       own buildings keep this many % HP
//   eigentreffer  hit neither yourself nor allies       strecke       drive at most this many metres
//   faehigkeiten  use at most this many times           volltreffer   at least this many direct hits
//   wucht         one shot with this much damage        gruppe        one shot hits this many opponents
//   sturz         cause this many falls of opponents    gegner        this many tanks and turrets must fall,
//   bauten        destroy this many enemy buildings                   no matter through whom
//                 without a barrel
//
// RULES
//   Turn      The player begins every round, then every opponent acts in the order of units.
//             The turn ends on its own as soon as nothing more is possible: no action points and no
//             paid distance of REST_REACH metres or more. Wind and waves change only between rounds.
//   Weapon    load(id) selects the shell, load('neben') the secondary weapon. fire() shoots the selection.
//             Main weapon and secondary weapon each shoot once per turn. stock.neben is the supply of the
//             secondary weapon, maxPower its highest power.
//   Scatter   angle up to ± spread degrees, power up to ± spread * 1.2 %, small deviations are more frequent.
//             The target is the opponent that the set shot would come closest to (tanks[].target).
//   Smoke     disturbs only the opponent of whoever laid it. Whoever stands in enemy smoke scatters 9 degrees more
//             and has no preview. Whoever shoots at a target in smoke of the target's own side scatters
//             9 degrees more as well. Light on the target cancels smoke and weather.
//   EMP       costs action points and locks all abilities except extinguishing for one turn. The points are
//             still enough for one shot.
//   Grip      grip angle according to country, weather and climbing ability, see gripFor() in weather.mjs
//   Wrecks    stop neither shells nor tanks. Buildings of both sides block the way.
//   Boss      rules and phases as described in foes.mjs.
//
// VIEW, additions to the design:
//   tanks[].incoming   true = belongs to a wave that is not there yet: do not draw
//   tanks[].size, box  scale, for buildings { half, height, gun }. shapeOf() and makeWorld() read both
//   tanks[].reach      metres per action point with weather, reachLeft = metres already paid for in this turn
//   tanks[].spread     scatter of the next shot in degrees, target = number of the target, or -1
//   tanks[].lit        flare shell: this many turns left, 0 = no
//   tanks[].smoked     stands in the opponent's smoke and sees poorly
//   tanks[].veiled     stands in smoke of its own side and is hard to hit
//   clouds[].side      side that laid the smoke
//   tanks[].guard      interceptor charge ready, aid = fire control ready for the next shot
//   tanks[].weapon     null or { id, name, ap, left, maxPower, ready, why }
//   tanks[].shot       { ready, why } for the main weapon
//   tanks[].moved      last turn in which its position changed
//   tanks[].past       the last four shots, newest last:
//                      { turn, x, wind, angle, power, ammo, hitX, hitY, hurt }, hitX -1 = left the world
//   tanks[].boss       null or { phase, phases, text, rules: [{ kind, text, open }] }, open = the protection
//                      of this rule is not in effect right now (or the weakness applies)
//   next               null or { wave, units, inRounds, text }, inRounds 0 = only after the previous wave
//   fires              burning units [{ player, x, y, left }]
//   log                [{ round, turn, by, kind, text, damage }] of this and the previous round
//   reachable()        { from, to, shotFrom, shotTo }, the inner limits leave one shot over
//   forecast(x)        as in the duel, plus distance and ap = action points the drive costs
//   Report             kind also 'zugende', cause also 'brand', ammo 'neben' = secondary weapon
//
// tally: { turns, rounds, shots, hits, damage, taken, kills, shellsUsed, shellHits, shellsLeft, weaponShots, fuelUsed,
//          driven, direct, best, group, falls, abilities, friendly, fighters, builds, hpLeft, hpMax, baseHp, baseMax, extras }
//   kills names only opponents that the player hit last, builds counts the buildings without a barrel among them.
//   fighters counts all fallen tanks and turrets of the opponent, also through lava or their own shells.
//   shellHits counts the hits per shell of the main weapon, shellsUsed the shots, shellsLeft the rest on board.
//   hpLeft and baseHp are hit points. baseHp counts all own buildings together, 0 of 0 without buildings.
//   extras: [true|false] in the order of the setup. The smoke launcher does not count as a shot.

import { random, hash, sin, cos, atan2Deg } from '../det.mjs';
import { W, H, N, CW, AIR, SOIL, WALL, STEEL, MASONRY, MAX_SECTIONS, columnAt, paint, createTerrain, restoreTerrain } from '../terrain.mjs';
import { landById } from '../lands.mjs';
import { generate } from '../generate.mjs';
import { TANK_GAP, HULL_HALF, BARREL, shapeDistance, turretOf, wedged, poseAt, blocked, driveTank, settleTank, minX, maxX } from '../tanks.mjs';
import { makeWorld, shoot, rawDamage, previewPath, GRAVITY, MUZZLE_SPEED, WIND_FORCE } from '../ballistics.mjs';
import { SHELLS, shellById } from './shells.mjs';
import { buildingById } from './buildings.mjs';
import { weatherById, weatherText, windRange, gripFor } from './weather.mjs';

export const BATTLE_SCHEMA = 1;
export const SHOT_AP = 2;

const HOLDS = ['ueberleben', 'verteidigen'];      // goals that are reached after a number of rounds
export const GOAL_KINDS = Object.freeze(['vernichten', 'boss', 'ueberleben', 'verteidigen', 'zerstoeren']);

const MAX_UNITS = 14;           // in the whole battle
const MAX_FIELD = 8;            // alive on the field at the same time
const REST_REACH = 10;
const ARRIVE_GAP = 300;
const UNLIMITED = -1;
const SECOND = 'neben';

const START_POWER = 50;
const START_POWER_LIGHT = 30;   // with low gravity
const BLIND_SPREAD = 9;        // whoever stands in the opponent's smoke
const VEIL_SPREAD = 9;         // whoever shoots at a target that its own side has wrapped in smoke
const POWER_SPREAD = 0.012;     // share of the power per degree of scatter
const FALL_FREE = 16;
const FALL_COST = 0.5;
const FALL_MOST = 40;
const PAST = 4;
const LOG = 40;

// purposes for hash(), so that random values of a turn do not repeat each other
const FOR_WIND = 21, FOR_JITTER = 22, FOR_MOVE = 23;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finite(value, low, high) {
    return typeof value === 'number' && value >= low && value <= high;
}

function whole(value, low, high) {
    return Number.isInteger(value) && value >= low && value <= high;
}

function clampWhole(value, low, high) {
    return Math.max(low, Math.min(high, Math.round(value)));
}

function deepFreeze(value) {
    if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
    for (const key of Object.keys(value)) deepFreeze(value[key]);
    return Object.freeze(value);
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

/** All top edges per column that have air above them. */
function surfaceOf(columns) {
    return columns.map(column => {
        const tops = [];
        for (let k = 0; k < column.length; k += 1) if (k === 0 || column[k - 1][1] < column[k][0]) tops.push(column[k][0]);
        return tops;
    });
}

// ---------------------------------------------------------------------------
// Sentences
// ---------------------------------------------------------------------------

const MESSAGES = {
    phase: 'Das Gefecht ist zu Ende.',
    zug: 'Dieser Zug ist schon vorbei.',
    wert: 'Dieser Wert ist nicht erlaubt.',
    staerke: 'So stark schiesst diese Waffe nicht.',
    munition: 'Dieses Geschoss ist nicht an Bord.',
    leer: 'Davon ist nichts mehr da.',
    punkte: 'Dafür reichen die Aktionspunkte nicht.',
    geschossen: 'Diese Waffe hat in diesem Zug schon geschossen.',
    faehigkeit: 'Diese Fähigkeit gibt es an Bord nicht.',
    einmal: 'Jede Fähigkeit wirkt nur einmal je Zug.',
    gestoert: 'EMP sperrt die Module in diesem Zug.',
    voll: 'Der Panzer ist unbeschädigt.',
    aktiv: 'Das ist schon bereit.',
    heil: 'Es brennt nichts, und die Technik läuft.',
    nichts: 'Es fehlt kein Sondergeschoss.',
    platz: 'Dafür ist hier kein Platz.',
    fest: 'Diese Stellung kann nicht fahren.',
    ziel: 'Der Panzer steht bereits dort.',
    treibstoff: 'Der Treibstoff ist aufgebraucht.',
    reichweite: 'Weiter reichen die Aktionspunkte nicht.',
    hang: 'Der Hang ist zu steil.',
    hindernis: 'Ein Hindernis versperrt den Weg.',
    abgrund: 'Dort würde der Panzer abstürzen.',
    panzer: 'Hier versperrt eine andere Einheit den Weg.',
    rand: 'Hier endet das Spielfeld.'
};

const WON = {
    vernichten: 'Alle Gegner sind besiegt.', boss: 'Der stärkste Gegner ist besiegt.', ueberleben: 'Du hast durchgehalten.',
    verteidigen: 'Die Stellung ist gehalten.', zerstoeren: 'Alle Ziele sind zerstört.'
};

const DONE = Object.freeze({ ok: true, reason: '', message: '' });

function refuse(reason) {
    return { ok: false, reason: reason, message: MESSAGES[reason] };
}

function count(n, one, many) {
    return n + ' ' + (n === 1 ? one : many);
}

/** Opponents in the accusative case: "einen Gegner", "2 Gegner". */
function foesWord(n) {
    return n === 1 ? 'einen Gegner' : n + ' Gegner';
}

function points(n) {
    return count(n, 'Lebenspunkt', 'Lebenspunkte');
}

/** Metres for sentences: short distances exact, long ones rounded. */
function metres(n) {
    return (n < 20 ? Math.max(1, Math.round(n)) : Math.round(n / 5) * 5) + ' Meter';
}

function listing(names) {
    if (names.length < 2) return names.join('');
    return names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1];
}

/** Name in the middle of a sentence: "Der Torwart" becomes "der", "den" or "dem Torwart". */
const CASES = { wer: ['der', 'die', 'das'], wen: ['den', 'die', 'das'], wem: ['dem', 'der', 'dem'] };
const WEAK = ['Der Hirt', 'Der Dünenfürst'];     // "den Hirten", not "den Hirt"

function inflect(name, fall) {
    const at = ['Der ', 'Die ', 'Das '].indexOf(name.slice(0, 4));
    return at < 0 ? name : CASES[fall][at] + name.slice(3) + (fall !== 'wer' && WEAK.includes(name) ? 'en' : '');
}

function from(name) {
    return ('von ' + inflect(name, 'wem')).replace(/^von dem /, 'vom ');
}

function sumOf(damage, player, causes) {
    let sum = 0;
    for (const entry of damage) if (entry.player === player && causes.includes(entry.cause)) sum += entry.amount;
    return sum;
}

// ---------------------------------------------------------------------------
// Bonus goals
// ---------------------------------------------------------------------------
//
// art 'grenze': counts as open until the end, once violated it is failed.
// art 'marke':  once reached it is fulfilled. art 'schluss': is decided at the end.

const EXTRAS = {
    zuege: { art: 'grenze', met: (t, v) => t.turns <= v, text: v => 'Gewinne in höchstens ' + count(v, 'Zug.', 'Zügen.') },
    quote: { art: 'schluss', met: (t, v) => t.shots > 0 && t.hits * 100 >= v * t.shots, text: v => 'Mindestens ' + v + ' % deiner Schüsse treffen.' },
    schaden: { art: 'grenze', met: (t, v) => t.taken <= v, text: v => v === 0 ? 'Bleib unbeschädigt.' : 'Verliere höchstens ' + points(v) + '.' },
    leben: { art: 'schluss', met: (t, v) => t.hpLeft * 100 >= v * t.hpMax, text: v => 'Behalte mindestens ' + v + ' % deiner Lebenspunkte.' },
    geschosse: {
        art: 'grenze', met: (t, v) => Object.keys(t.shellsUsed).every(id => v.includes(id)),
        text: v => 'Schiesse mit der Hauptwaffe nur ' + listing(v.map(id => shellById(id).name)) + '.'
    },
    bauwerk: {
        art: 'grenze', met: (t, v) => t.baseHp * 100 >= v * t.baseMax,
        text: v => v === 100 ? 'Eure Bauten bleiben unbeschädigt.' : 'Eure Bauten behalten mindestens ' + v + ' % ihrer Lebenspunkte.'
    },
    eigentreffer: { art: 'grenze', met: t => t.friendly === 0, text: () => 'Triff weder dich selbst noch Verbündete.' },
    strecke: { art: 'grenze', met: (t, v) => t.driven <= v, text: v => v === 0 ? 'Bleib an deinem Platz stehen.' : 'Fahre höchstens ' + v + ' Meter.' },
    faehigkeiten: { art: 'grenze', met: (t, v) => t.abilities <= v, text: v => v === 0 ? 'Setze keine Fähigkeit ein.' : 'Setze höchstens ' + count(v, 'Fähigkeit', 'Fähigkeiten') + ' ein.' },
    volltreffer: { art: 'marke', met: (t, v) => t.direct >= v, text: v => 'Lande ' + count(v, 'Volltreffer.', 'Volltreffer.') },
    wucht: { art: 'marke', met: (t, v) => t.best >= v, text: v => 'Richte mit einem Schuss mindestens ' + v + ' Schaden an.' },
    gruppe: { art: 'marke', met: (t, v) => t.group >= v, text: v => 'Triff mit einem Schuss ' + count(v, 'Gegner.', 'Gegner.') },
    sturz: { art: 'marke', met: (t, v) => t.falls >= v, text: v => v === 1 ? 'Lass einen Gegner abstürzen.' : 'Bewirke ' + v + ' Stürze von Gegnern.' },
    gegner: { art: 'marke', met: (t, v) => t.fighters >= v, text: v => v === 1 ? 'Schalte einen Gegner aus.' : 'Schalte ' + v + ' Gegner aus.' },
    bauten: { art: 'marke', met: (t, v) => t.builds >= v, text: v => v === 1 ? 'Zerstöre einen feindlichen Bau.' : 'Zerstöre ' + v + ' feindliche Bauten.' }
};

export const EXTRA_KINDS = Object.freeze(Object.keys(EXTRAS));

export function extraText(kind, value) {
    return EXTRAS[kind].text(value);
}

function validExtra(extra) {
    if (!isRecord(extra) || typeof extra.id !== 'string' || !EXTRA_KINDS.includes(extra.kind)) return false;
    if (extra.text !== undefined && typeof extra.text !== 'string') return false;
    if (extra.kind === 'geschosse') return Array.isArray(extra.value) && extra.value.length > 0 && extra.value.every(id => shellById(id) !== null);
    return extra.kind === 'eigentreffer' || whole(extra.value, 0, 100000);
}

// ---------------------------------------------------------------------------
// Checking the setup
// ---------------------------------------------------------------------------

const ABILITY_NEEDS = {
    reparatur: ['amount'], schild: ['amount'], treibstoff: ['amount', 'reach'], verlegung: ['distance'],
    verstaerkung: ['width', 'height', 'distance'], zielhilfe: ['preview'], loeschen: [], nachladen: ['amount'],
    drohne: [], nebel: ['radius', 'turns'], abfangen: ['amount'], ueberladen: ['amount']
};

const EFFECT_NEEDS = {
    brand: ['amount', 'turns'], emp: ['ap'], rauch: ['turns'], leucht: ['turns', 'spread', 'preview'], stoss: ['push'], lanze: ['pierce']
};

const RULE_NEEDS = {
    front: ['factor', 'steep'], anfaellig: ['factor'], takt: ['every', 'open', 'closed'], speisung: ['factor'],
    sturz: ['factor'], kruste: ['factor', 'turns']
};

const STAT_RANGE = {
    hp: [1, 5000], armor: [0, 0.9], resist: [0, 0.9], force: [0, 10], blast: [0, 5], spread: [0, 10], preview: [0, 1],
    reach: [0, 1000], fuel: [0, 10000], climb: [0, 80], ap: [0, 12], size: [0.5, 2]
};

function hasNumbers(entry, keys) {
    return keys.every(key => finite(entry[key], 0, 10000));
}

function validWeapon(weapon) {
    if (weapon === null) return true;
    if (!isRecord(weapon) || typeof weapon.id !== 'string' || typeof weapon.name !== 'string' || typeof weapon.burst !== 'string') return false;
    if (!hasNumbers(weapon, ['direct', 'blast', 'radius', 'crater', 'accuracy']) || weapon.radius > 300) return false;
    if (!whole(weapon.stock, 0, 99) || !whole(weapon.ap, 1, 12) || !whole(weapon.maxPower, 10, 100)) return false;
    return validEffect(weapon.effect) && (!weapon.harmless || (weapon.effect !== null && ['rauch', 'leucht'].includes(weapon.effect.kind)));
}

function validEffect(effect) {
    return effect === null || (isRecord(effect) && EFFECT_NEEDS[effect.kind] !== undefined && hasNumbers(effect, EFFECT_NEEDS[effect.kind]));
}

function validStats(stats, fixed) {
    if (!isRecord(stats)) return false;
    for (const key of Object.keys(STAT_RANGE)) if (!finite(stats[key], STAT_RANGE[key][0], STAT_RANGE[key][1])) return false;
    if (!whole(stats.hp, 1, 5000) || !whole(stats.ap, 0, 12) || (!fixed && stats.reach < 1)) return false;
    if (!validWeapon(stats.weapon) || !Array.isArray(stats.abilities) || stats.abilities.length > 12) return false;
    return stats.abilities.every((ability, i) => isRecord(ability) && ABILITY_NEEDS[ability.kind] !== undefined
        && typeof ability.name === 'string' && whole(ability.stock, 0, 99) && whole(ability.ap, 0, 12)
        && hasNumbers(ability, ABILITY_NEEDS[ability.kind])
        && stats.abilities.every((other, k) => k >= i || other.kind !== ability.kind));
}

function validBoss(boss) {
    if (boss === null || boss === undefined) return true;
    if (!isRecord(boss) || !Array.isArray(boss.rules) || !Array.isArray(boss.phases)) return false;
    const rules = boss.rules.every(rule => isRecord(rule) && RULE_NEEDS[rule.kind] !== undefined && typeof rule.text === 'string'
        && hasNumbers(rule, RULE_NEEDS[rule.kind])
        && (!['anfaellig', 'kruste'].includes(rule.kind) || Array.isArray(rule.shells))
        && (rule.kind !== 'speisung' || buildingById(rule.build) !== null) && (rule.kind !== 'takt' || whole(rule.every, 1, 99)));
    return rules && boss.phases.every((phase, i) => isRecord(phase) && finite(phase.at, 0, 1) && typeof phase.text === 'string'
        && whole(phase.ap, 0, 5) && typeof phase.wave === 'boolean' && (i === 0 || phase.at <= boss.phases[i - 1].at));
}

function unitFault(unit) {
    if (!isRecord(unit) || ![0, 1].includes(unit.side) || !['panzer', 'bau'].includes(unit.kind)) return 'Seite oder Art fehlt';
    if (typeof unit.name !== 'string' || unit.name === '' || unit.name.length > 60 || !isRecord(unit.look)) return 'Name oder Aussehen fehlt';
    if (!['', undefined].concat(CASES.wer).includes(unit.article)) return 'Artikel ungültig';
    if (unit.kind === 'bau' && buildingById(unit.look.type) === null) return 'diesen Bau gibt es nicht';
    if (!validStats(unit.stats, unit.kind === 'bau')) return 'Werte ungültig';
    if (!isRecord(unit.shells) || !Object.keys(unit.shells).every(id => shellById(id) !== null && whole(unit.shells[id], 0, 999))) return 'Beladung ungültig';
    if (!whole(unit.wave, 0, 20) || (unit.wave > 0 && unit.kind === 'bau')) return 'Welle ungültig';
    if (!finite(unit.place, 0, 1)) return 'Platz ungültig';
    if (unit.hp !== undefined && !whole(unit.hp, 1, unit.stats.hp)) return 'Lebenspunkte ungültig';
    if (unit.brain !== null && unit.brain !== undefined && !isRecord(unit.brain)) return 'Gehirn ungültig';
    if (acts(unit) && (unit.stats.ap < 1 || (unit.kind === 'bau' && buildingById(unit.look.type).gun === null))) return 'kann nicht handeln';
    if (unit.own && (unit.kind !== 'panzer' || unit.side !== 0 || unit.wave !== 0)) return 'ist kein Panzer des Spielers';
    return validBoss(unit.boss) ? '' : 'Bossregeln ungültig';
}

/** Does this unit get its turn? */
function acts(unit) {
    return unit.own === true || isRecord(unit.brain);
}

function targetsOf(setup) {
    const goal = setup.goal;
    if (goal.targets !== undefined) return goal.targets;
    const side = goal.kind === 'verteidigen' ? 0 : 1, found = [];
    setup.units.forEach((unit, i) => { if (unit.kind === 'bau' && unit.side === side) found.push(i); });
    return found;
}

export function checkSetup(setup) {
    if (!isRecord(setup) || !Array.isArray(setup.units) || !isRecord(setup.goal)) return 'Der Aufbau ist unvollständig.';
    if (landById(setup.land) === null) return 'Dieses Land gibt es nicht.';
    if (weatherById(setup.weather) === null) return 'Dieses Wetter gibt es nicht.';
    if (!finite(setup.seedField, 0, 4294967295) || !whole(setup.turnLimit, 1, 99)) return 'Startwert oder Rundengrenze ist ungültig.';
    const units = setup.units;
    if (units.length < 2 || units.length > MAX_UNITS) return 'Es braucht 2 bis ' + MAX_UNITS + ' Einheiten.';
    for (let i = 0; i < units.length; i += 1) {
        const fault = unitFault(units[i]);
        if (fault !== '') return 'Einheit ' + i + ': ' + fault + '.';
    }
    if (units.filter(unit => unit.own === true).length !== 1) return 'Genau eine Einheit gehört dem Spieler.';
    if (units.filter(unit => unit.wave === 0).length > MAX_FIELD) return 'Zu Beginn stehen höchstens ' + MAX_FIELD + ' Einheiten auf dem Feld.';
    const last = units.reduce((most, unit) => Math.max(most, unit.wave), 0);
    for (let wave = 1; wave <= last; wave += 1) if (!units.some(unit => unit.wave === wave)) return 'Welle ' + wave + ' fehlt.';
    const goal = setup.goal;
    if (!GOAL_KINDS.includes(goal.kind)) return 'Dieses Ziel gibt es nicht.';
    if (goal.waveEvery !== undefined && !whole(goal.waveEvery, 1, 99)) return 'waveEvery ist ungültig.';
    if (HOLDS.includes(goal.kind) && !whole(goal.rounds, 1, setup.turnLimit)) return 'Die Rundenzahl des Ziels ist ungültig.';
    if (goal.kills !== undefined && !(HOLDS.includes(goal.kind) && whole(goal.kills, 1, units.filter(unit => unit.side === 1 && acts(unit)).length))) return 'Die Zahl der Gegner im Ziel ist ungültig.';
    if (['verteidigen', 'zerstoeren'].includes(goal.kind)) {
        const targets = targetsOf(setup), side = goal.kind === 'verteidigen' ? 0 : 1;
        if (!Array.isArray(targets) || targets.length === 0
            || !targets.every(i => whole(i, 0, units.length - 1) && units[i].side === side && units[i].own !== true)) return 'Dem Ziel fehlt ein passendes Bauwerk.';
    }
    if (goal.kind === 'boss' && !units.some(unit => unit.side === 1 && unit.boss)) return 'Dem Ziel fehlt der Boss.';
    if (goal.kind === 'vernichten' && !units.some(unit => unit.side === 1 && acts(unit))) return 'Es gibt keinen Gegner.';
    if (!Array.isArray(setup.extras) || setup.extras.length > 6 || !setup.extras.every(validExtra)) return 'Ein Zusatzziel ist ungültig.';
    return '';
}

// ---------------------------------------------------------------------------
// Placing the units
// ---------------------------------------------------------------------------

/** Unchangeable dimensions of a unit: scale and, for buildings, the rectangle. */
function bodyOf(unit) {
    const build = unit.kind === 'bau' ? buildingById(unit.look.type) : null;
    return { size: unit.stats.size, box: build === null ? null : { half: build.half, height: build.height, gun: build.gun } };
}

function halfOf(body) {
    return body.box === null ? HULL_HALF * body.size : body.box.half;
}

/** Smallest distance between the centres of two units. */
function gapOf(a, b) {
    if (a.box === null && b.box === null) return TANK_GAP * (a.size + b.size) / 2;
    return halfOf(a) + halfOf(b) + 6;
}

/** Height at which a building stands at this spot: a third of its width must rest on the ground. */
function baseLevel(terrain, x, y, half) {
    const list = [];
    for (let k = -4; k <= 4; k += 1) list.push(terrain.groundBelow(Math.max(0, Math.min(W - 1, x + k * half * 0.22)), y - 12));
    list.sort((a, b) => a - b);
    return list[3];
}

/** Is the line from the turret at this angle clear? */
function openLine(terrain, turret, side, raise, length) {
    const dx = side * cos(raise), dy = sin(raise);
    for (let d = 0; d <= length; d += 3) if (terrain.solidAt(turret.x + dx * d, turret.y - dy * d)) return false;
    return true;
}

/** Does the tank stand free there, and do shots towards side leave the barrel and get this far past the neighbours? */
function hasRoom(terrain, spot, side, clear) {
    const s = sin(spot.tilt), c = cos(spot.tilt), size = spot.size;
    for (let along = -36; along <= 36; along += 6) {
        for (let up = 12; up <= 21; up += 9) {
            if (terrain.solidAt(spot.x + (along * c + up * s) * size, spot.y + (along * s - up * c) * size)) return false;
        }
    }
    const turret = turretOf(spot);
    return wedged(terrain, spot) === 0
        && [40, 50, 60, 70].every(raise => openLine(terrain, turret, side, raise, BARREL * size + 12))
        && [62, 68, 74, 80].some(raise => openLine(terrain, turret, side, raise, clear));
}

// First flat and open, then such that at least one steep shot gets out, finally only with grip.
const STRICT = 0, LOOSE = 2;

/** Placement of a unit with centre x, or null if it cannot stand there. side = direction to the opponent. */
function standAt(terrain, land, level, body, x, side, care) {
    const ground = terrain.surfaceAt(x);
    if (ground < 70 || ground + 10 > level) return null;
    if (body.box !== null) {
        const half = body.box.half;
        let low = ground, high = ground;
        for (let i = columnAt(x - half); i <= columnAt(x + half); i += 1) {
            const top = terrain.columns[i][0][0];
            low = Math.max(low, top);
            high = Math.min(high, top);
        }
        if (low - high > (care === STRICT ? 8 : 14) || low + 10 > level) return null;
        return { x: x, y: baseLevel(terrain, x, ground, half), tilt: 0 };
    }
    const material = terrain.materialAt(x, ground);
    if (care < LOOSE && (material === STEEL || material === MASONRY || material === WALL)) return null;
    const pose = poseAt(terrain, x, ground, body.size);
    if (Math.abs(pose.slope) > (care === STRICT ? 12 : Math.min(26, land.grip - 3)) || Math.abs(pose.y - ground) > 6) return null;
    // On a narrow crest both tracks would hang in the air
    const half = HULL_HALF * body.size;
    if (care < LOOSE && Math.min(terrain.surfaceAt(x - half), terrain.surfaceAt(x + half)) > ground + 10) return null;
    const spot = { x: x, y: pose.y, tilt: pose.tilt, size: body.size };
    if (care === LOOSE ? wedged(terrain, spot) > 0 : !hasRoom(terrain, spot, side, care === STRICT ? 170 : 90)) return null;
    return { x: x, y: pose.y, tilt: pose.tilt };
}

/** Nearest usable spot to wanted, at most far away. free(x) excludes spots. */
function findSpot(terrain, land, level, body, wanted, far, sideAt, free, cares) {
    const low = Math.ceil(body.box === null ? minX(body.size) : body.box.half + 2);
    const start = clampWhole(wanted, low, W - low);
    for (const care of cares) {
        for (let d = 0; d <= far; d += 2) {
            for (let way = -1; way <= 1; way += 2) {
                const x = start + way * d;
                if (x < low || x > W - low || (d === 0 && way > 0) || !free(x)) continue;
                const spot = standAt(terrain, land, level, body, x, sideAt(x), care);
                if (spot !== null) return spot;
            }
        }
    }
    return null;
}

/**
 * Levels a site in the unfinished terrain: what lies above is removed, what is missing is filled with earth.
 * pads collects the levelled columns. The transition of a new site leaves the earlier ones alone.
 */
function levelPad(columns, x, half, level, pads) {
    const from = columnAt(x - half - 8), to = columnAt(x + half + 8), tops = [];
    for (let i = from; i <= to; i += 1) tops.push(columns[i][0][0]);
    tops.sort((a, b) => a - b);
    const y = Math.max(120, Math.min(tops[tops.length >> 1], level - 40, 440));
    for (let i = Math.max(0, from - 24); i <= Math.min(N - 1, to + 24); i += 1) {
        const away = Math.max(from - i, i - to, 0) / 25, top = columns[i][0][0];
        if (away > 0 && pads.some(pad => i >= pad[0] && i <= pad[1])) continue;
        const line = Math.round(y + (top - y) * away * away * (3 - 2 * away));
        if (line > top) paint(columns[i], 0, line, AIR);
        else if (line < top) paint(columns[i], line, top, SOIL);
    }
    pads.push([from, to]);
}

function facing(units, bodies, nr, x) {
    let best = -1;
    units.forEach((unit, i) => {
        if (unit.side === units[nr].side || bodies[i].at === undefined) return;
        if (best < 0 || Math.abs(bodies[i].at - x) < Math.abs(bodies[best].at - x)) best = i;
    });
    return best >= 0 ? (bodies[best].at >= x ? 1 : -1) : units[nr].side === 0 ? 1 : -1;
}

/** Builds the field and places all units of wave 0. -> { terrain, spots, field } */
function setUp(setup) {
    const land = landById(setup.land), field = generate(setup.land, setup.seedField);
    const level = field.hazard === null ? H : field.hazard.level;
    const units = setup.units, bodies = units.map(bodyOf);
    // Buildings first: they determine the picture of the mission and hardly give way.
    const order = [];
    units.forEach((unit, i) => { if (unit.wave === 0 && unit.kind === 'bau') order.push(i); });
    units.forEach((unit, i) => { if (unit.wave === 0 && unit.kind !== 'bau') order.push(i); });
    units.forEach((unit, i) => { if (unit.wave === 0) bodies[i].at = unit.place * W; });
    let columns = field.columns, terrain = null, spots = [];
    const tries = units.map(() => 0), levelled = units.map(() => 0), pads = [];
    for (let attempt = 0; ; attempt += 1) {
        terrain = createTerrain(columns, land);
        terrain.settle();
        spots = units.map(() => null);
        const missing = [];
        for (const i of order) {
            const body = bodies[i], tank = body.box === null, wanted = bodies[i].at;
            // Whoever has no place yet keeps the room around its desired spot
            const free = x => order.every(k => {
                const gap = gapOf(body, bodies[k]) + (tank || bodies[k].box === null ? 16 : 0);
                if (spots[k] !== null) return Math.abs(spots[k].x - x) >= gap;
                return k === i || Math.abs(bodies[k].at - x) >= Math.min(gap, Math.abs(bodies[k].at - wanted));
            });
            const last = attempt >= 8, far = last ? W : Math.max(tank ? 90 : 36, levelled[i] + 40 * tries[i]);
            spots[i] = findSpot(terrain, land, level, body, wanted, far, x => facing(units, bodies, i, x), free,
                tries[i] > 0 || last ? [0, 1, 2] : tank ? [0, 1] : [0]);
            if (spots[i] !== null) continue;
            if (last) return null;
            // Level the next free spot and then start over
            const low = halfOf(body) + 10, start = clampWhole(wanted, low, W - low);
            for (let d = 0; d < W && spots[i] === null; d += 2) {
                for (const x of [start - d, start + d]) if (spots[i] === null && x >= low && x <= W - low && free(x)) spots[i] = { x: x };
            }
            if (spots[i] === null) return null;
            tries[i] += 1;
            levelled[i] = Math.abs(spots[i].x - wanted);
            missing.push(i);
        }
        if (missing.length === 0) break;
        columns = terrain.columns;
        for (const i of missing) levelPad(columns, spots[i].x, halfOf(bodies[i]), level, pads);
    }
    field.decor = field.decor.filter(item => Math.abs(terrain.surfaceAt(item.x) - item.y) <= 3
        && spots.every((spot, i) => spot === null || Math.abs(spot.x - item.x) > halfOf(bodies[i]) + 14));
    return { terrain: terrain, spots: spots, field: field };
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

function freshUnit(unit, spot, power) {
    const stock = { standard: unit.shells.standard === undefined ? UNLIMITED : unit.shells.standard };
    for (const shell of SHELLS) if (shell.id !== 'standard' && unit.shells[shell.id] > 0) stock[shell.id] = unit.shells[shell.id];
    if (unit.stats.weapon !== null) stock[SECOND] = unit.stats.weapon.stock;
    return {
        here: spot !== null, x: spot === null ? Math.round(unit.place * W) : spot.x, y: spot === null ? 0 : spot.y,
        tilt: spot === null ? 0 : spot.tilt, angle: unit.side === 0 ? 50 : 130, power: power, ammo: 'standard',
        hp: unit.hp === undefined ? unit.stats.hp : unit.hp, fuel: unit.stats.fuel, maxFuel: unit.stats.fuel, alive: true,
        stock: stock, skills: unit.stats.abilities.map(ability => ability.stock), special: '',
        shield: 0, guard: 0, aid: 0, burn: null, stun: null, lit: null, open: 0, phase: 0,
        moved: 0, hurtBy: -1, past: []
    };
}

function freshTally() {
    return {
        turns: 0, shots: 0, hits: 0, damage: 0, taken: 0, kills: [], fighters: 0, builds: 0, shellsUsed: {}, shellHits: {}, weaponShots: 0,
        fuelUsed: 0, driven: 0, direct: 0, best: 0, group: 0, falls: 0, abilities: 0, friendly: 0
    };
}

function windOf(setup) {
    return windRange(setup.weather, setup.land);
}

// ---------------------------------------------------------------------------
// Battle
// ---------------------------------------------------------------------------

function makeBattle(state, terrain, base, surface) {
    const setup = state.setup, plan = setup.units, units = state.units;
    const land = landById(setup.land), weather = weatherById(setup.weather);
    const grips = plan.map(unit => gripFor(setup.weather, setup.land, unit.stats.climb));
    const bodies = plan.map(bodyOf);
    const own = plan.findIndex(unit => unit.own === true);
    const actors = [own];
    plan.forEach((unit, i) => { if (i !== own && acts(unit)) actors.push(i); });
    const targets = ['verteidigen', 'zerstoeren'].includes(setup.goal.kind) ? targetsOf(setup) : [];
    const origin = deepFreeze(surface);
    const startRevision = base - terrain.revision;
    let shownView = null, shownTerrain = null, shownReach = null, savedField = null;
    let notes = [];         // sentences that go at the end of the current report
    let counted = false;    // tally.turns already contains the current turn

    // --- General --------------------------------------------------------------

    function changed() {
        shownView = null;
        shownReach = null;
    }

    function nameOf(nr) {
        return plan[nr].name;
    }

    /** Name in the middle of a sentence, for buildings with the article from the setup. */
    function named(nr, fall) {
        const at = CASES.wer.indexOf(plan[nr].article);
        return at < 0 ? inflect(nameOf(nr), fall) : CASES[fall][at] + ' ' + nameOf(nr);
    }

    /** Enumeration in a sentence. start = the sentence begins with it, then in the nominative. */
    function namesOf(list, fall, start) {
        return listing(list.map((nr, i) => start && i === 0 ? nameOf(nr) : named(nr, fall)));
    }

    /** Is alive and stands on the field. */
    function present(nr) {
        return units[nr].here && units[nr].alive;
    }

    /** Unit as the shared files expect it. */
    function bodyAt(nr) {
        const unit = units[nr];
        return {
            x: unit.x, y: unit.y, tilt: unit.tilt, size: bodies[nr].size, box: bodies[nr].box,
            alive: unit.alive, incoming: !unit.here
        };
    }

    function world() {
        return makeWorld(terrain, units.map((unit, i) => bodyAt(i)), land.gravity, state.wind);
    }

    /** What is in a unit's way. */
    function othersOf(nr) {
        const list = [];
        units.forEach((unit, i) => { if (i !== nr && present(i)) list.push({ x: unit.x, gap: gapOf(bodies[nr], bodies[i]) }); });
        return list;
    }

    function newReport(kind) {
        const unit = units[state.active];
        notes = [];
        return {
            kind: kind, by: state.active, turn: state.turn, ammo: unit.ammo, skill: '',
            angle: unit.angle, power: unit.power, paths: [], bursts: [], changed: null,
            damage: [], moved: [], text: '', effects: [], arrived: []
        };
    }

    function note(report, nr, kind, text) {
        report.effects.push({ player: nr, kind: kind, text: text });
        notes.push(text);
    }

    /** Concludes every action: check the goal, pass the turn on when nothing more is possible, file the report. */
    function finish(report, ended) {
        const round = state.round;
        shownReach = null;
        if (!judge() && (ended || !canAct())) passTurn(report);
        // Announced only after the change of turn: this way there is always at least one own turn to prepare.
        const next = nextWave();
        if (next !== null && next.inRounds === 1 && state.told < next.wave) {
            state.told = next.wave;
            notes.push(next.text);
        }
        if (notes.length > 0) report.text += (report.text === '' ? '' : ' ') + notes.join(' ');
        notes = [];
        state.last = deepFreeze(report);
        if (report.kind === 'schuss') state.shot = state.last;
        state.log.push({
            round: round, turn: report.turn, by: report.by, kind: report.kind, text: report.text,
            damage: report.damage.map(entry => ({ player: entry.player, amount: entry.amount, cause: entry.cause }))
        });
        state.log = state.log.filter(entry => entry.round >= state.round - 1).slice(-LOG);
        changed();
        return { ok: true, reason: '', message: '', report: state.last };
    }

    /** Does nr stand in smoke that this side laid? */
    function inSmoke(nr, side) {
        const unit = units[nr];
        return state.clouds.some(cloud => {
            if (plan[cloud.by].side !== side) return false;
            const dx = unit.x - cloud.x, dy = unit.y - 14 - cloud.y;
            return dx * dx + dy * dy <= cloud.r * cloud.r;
        });
    }

    function smoked(nr) {
        return inSmoke(nr, 1 - plan[nr].side);
    }

    function veiled(nr) {
        return inSmoke(nr, plan[nr].side);
    }

    // --- Target and scatter -------------------------------------------------------

    function shellOf(nr) {
        return units[nr].ammo === SECOND ? plan[nr].stats.weapon : shellById(units[nr].ammo);
    }

    /** The opponent that the set shot would come closest to on level ground, or -1. */
    function targetOf(nr) {
        const unit = units[nr], speed = MUZZLE_SPEED * unit.power / 100;
        const time = 2 * speed * sin(unit.angle) / (GRAVITY * land.gravity);
        const x = unit.x + speed * cos(unit.angle) * time + 0.5 * WIND_FORCE * state.wind * time * time;
        const dir = unit.angle < 90 ? 1 : unit.angle > 90 ? -1 : 0;
        let best = -1;
        units.forEach((other, i) => {
            if (!present(i) || plan[i].side === plan[nr].side || (other.x - unit.x) * dir < 0) return;
            if (best < 0 || Math.abs(other.x - x) < Math.abs(units[best].x - x)) best = i;
        });
        return best;
    }

    function litFor(nr, target) {
        const lit = target < 0 ? null : units[target].lit;
        return lit !== null && plan[lit.by].side === plan[nr].side ? lit : null;
    }

    /** { target, spread, share }: share = share of the preview, 0 = none. */
    function sightOf(nr) {
        const unit = units[nr], stats = plan[nr].stats, target = targetOf(nr), lit = litFor(nr, target), blind = smoked(nr);
        const scout = nr === state.active && state.scout;
        let spread = stats.spread * shellOf(nr).accuracy * (lit === null ? weather.spread : lit.spread);
        if (blind) spread += BLIND_SPREAD;
        if (lit === null && target >= 0 && veiled(target)) spread += VEIL_SPREAD;
        if (unit.aid > 0) spread = 0;
        let share = blind ? 0 : lit === null ? stats.preview * weather.preview : stats.preview + lit.preview;
        share = Math.max(share, unit.aid);
        return { target: target, spread: Math.round(spread * 100) / 100, share: scout ? 20 : Math.min(1, share) };
    }

    // --- Damage ---------------------------------------------------------------------

    function resisted(nr, amount) {
        return amount * (1 - plan[nr].stats.resist);
    }

    /** Deducts hit points and records them. Never more than are left. by = -1: nobody is to blame. */
    function hurt(report, nr, amount, cause, by) {
        const unit = units[nr], tally = state.tally;
        const taken = Math.min(unit.hp, Math.max(1, Math.round(amount)));
        if (!(amount > 0) || taken <= 0) return;
        unit.hp -= taken;
        unit.alive = unit.hp > 0;
        if (by >= 0) unit.hurtBy = by;
        report.damage.push({ player: nr, amount: taken, cause: cause, x: unit.x, y: unit.y });
        if (nr === own) tally.taken += taken;
        if (by === own && plan[nr].side === 1) tally.damage += taken;
        if (by === own && plan[nr].side === 0 && (cause === 'direkt' || cause === 'flaeche')) tally.friendly += 1;
        if (!unit.alive) {
            unit.burn = null;
            unit.stun = null;
            unit.lit = null;
            unit.shield = 0;
            unit.guard = 0;
            if (plan[nr].side === 1 && acts(plan[nr])) tally.fighters += 1;
            if (plan[nr].side === 1 && unit.hurtBy === own) {
                tally.kills.push(plan[nr].foe || plan[nr].look.type || '');
                if (!acts(plan[nr])) tally.builds += 1;
            }
        } else if (plan[nr].boss) nextPhase(report, nr);
    }

    function nextPhase(report, nr) {
        const unit = units[nr], phases = plan[nr].boss.phases;
        while (unit.phase < phases.length && unit.hp < phases[unit.phase].at * plan[nr].stats.hp) {
            const phase = phases[unit.phase];
            unit.phase += 1;
            if (phase.wave) state.called += 1;
            note(report, nr, 'phase', phase.text);
        }
    }

    function maxAp(nr) {
        let sum = plan[nr].stats.ap;
        if (plan[nr].boss) for (let k = 0; k < units[nr].phase; k += 1) sum += plan[nr].boss.phases[k].ap;
        return sum;
    }

    /** Is the protection or weakness of this rule currently not acting as protection? */
    function ruleOpen(nr, rule) {
        if (rule.kind === 'takt') return state.round % rule.every === 0;
        if (rule.kind === 'kruste') return state.round <= units[nr].open;
        if (rule.kind === 'speisung') return !plan.some((unit, i) => unit.side === plan[nr].side && unit.look.type === rule.build && unit.kind === 'bau' && present(i));
        return rule.kind === 'anfaellig' || rule.kind === 'sturz';
    }

    /** Factor of the boss rules on all damage of a shell. */
    function ruleFactor(nr, shell) {
        let factor = 1;
        if (!plan[nr].boss) return factor;
        for (const rule of plan[nr].boss.rules) {
            if (rule.kind === 'anfaellig' && rule.shells.includes(shell.id)) factor *= rule.factor;
            if (rule.kind === 'takt') factor *= ruleOpen(nr, rule) ? rule.open : rule.closed;
            if ((rule.kind === 'speisung' || rule.kind === 'kruste') && !ruleOpen(nr, rule)) factor *= rule.factor;
        }
        return factor;
    }

    function frontFactor(nr, steep) {
        let factor = 1;
        if (plan[nr].boss) for (const rule of plan[nr].boss.rules) if (rule.kind === 'front' && steep < rule.steep) factor *= rule.factor;
        return factor;
    }

    function fallDamage(nr, fall) {
        if (fall <= FALL_FREE) return 0;
        let factor = 1;
        if (plan[nr].boss) for (const rule of plan[nr].boss.rules) if (rule.kind === 'sturz') factor *= rule.factor;
        return resisted(nr, Math.min(FALL_MOST, (fall - FALL_FREE) * FALL_COST)) * factor;
    }

    // --- Movement -------------------------------------------------------------------

    /** All units look for grip. If one slides away, another can lose its support and is checked once more. */
    function settleUnits(report, by) {
        const falls = units.map(() => 0), open = units.map(unit => unit.here);
        for (let pass = 0; pass < 4 && open.includes(true); pass += 1) {
            for (let i = 0; i < units.length; i += 1) {
                if (!open[i]) continue;
                open[i] = false;
                const unit = units[i];
                if (bodies[i].box !== null) {
                    const y = Math.max(unit.y, baseLevel(terrain, unit.x, unit.y, bodies[i].box.half));
                    falls[i] = Math.max(falls[i], y - unit.y);
                    unit.y = y;
                    continue;
                }
                const rest = settleTank(terrain, bodyAt(i), unit.alive ? othersOf(i) : [], grips[i]);
                if (rest.x !== unit.x && unit.alive) units.forEach((other, k) => { if (k !== i && other.here && bodies[k].box === null) open[k] = true; });
                unit.x = rest.x;
                unit.y = rest.y;
                unit.tilt = rest.tilt;
                falls[i] = Math.max(falls[i], rest.fall);
            }
        }
        for (let i = 0; i < units.length; i += 1) {
            if (!present(i)) continue;
            const damage = fallDamage(i, falls[i]);
            if (damage > 0 && plan[i].side === 1 && by === own) state.tally.falls += 1;
            hurt(report, i, damage, 'sturz', by);
        }
    }

    function places() {
        return units.map(unit => ({ x: unit.x, y: unit.y }));
    }

    /** Records in the report who has changed their position since before. */
    function noteMoves(report, before) {
        units.forEach((unit, i) => {
            const from = before[i];
            if (!unit.here || (unit.x === from.x && Math.abs(unit.y - from.y) < 0.5)) return;
            report.moved.push({ player: i, fromX: from.x, fromY: from.y, x: unit.x, y: unit.y });
            unit.moved = state.turn;
        });
    }

    /** Lets the ground slide down. false if nothing has changed. */
    function settleGround(report) {
        const range = terrain.settle();
        if (range === null) return false;
        report.changed = range;
        state.decor = state.decor.filter(item => Math.abs(terrain.surfaceAt(item.x) - item.y) <= 3);
        return true;
    }

    /** Pushes a tank away until something stops it or the ground is missing. -> metres pushed */
    function shove(nr, dir, length) {
        const unit = units[nr], size = bodies[nr].size, others = othersOf(nr);
        let stuck = wedged(terrain, bodyAt(nr)), done = 0;
        while (done < length) {
            const x = unit.x + dir;
            if (x < minX(size) || x > maxX(size) || blocked(others, unit.x, x)) break;
            const pose = poseAt(terrain, x, unit.y, size);
            if (pose.y < unit.y - 1.2) break;
            if (pose.y > unit.y + 12) {             // here it falls, settleUnits() computes that
                unit.x = x;
                return done + 1;
            }
            const hit = wedged(terrain, { x: x, y: pose.y, tilt: pose.tilt, size: size });
            if (hit > stuck) break;
            stuck = hit;
            unit.x = x;
            done += 1;
            unit.y = pose.y;
            unit.tilt = pose.tilt;
        }
        return done;
    }

    // --- Shot -------------------------------------------------------------------------

    /** Angle of incidence in degrees: 0 = horizontal, 90 = vertically from above. */
    function steepness(path) {
        const last = path.length - 2;
        for (let i = last - 2; i >= 0; i -= 2) {
            const dx = path[last] - path[i], dy = path[last + 1] - path[i + 1];
            if (dx * dx + dy * dy >= 16) return dy <= 0 ? 0 : atan2Deg(dy, Math.abs(dx));
        }
        return 0;
    }

    /** Place smoke and light where it hit. */
    function release(report, shapes, flight, shell) {
        const by = state.active, effect = shell.effect;
        for (const burst of flight.bursts) {
            if (burst.lost) continue;
            if (effect.kind === 'rauch') {
                state.clouds.push({ x: burst.x, y: burst.y, r: shell.radius, left: effect.turns, by: by });
                if (state.clouds.length > 12) state.clouds.shift();
                continue;
            }
            shapes.forEach((shape, i) => {
                if (shape === null || plan[i].side === plan[by].side || shapeDistance(shape, burst.x, burst.y) > shell.radius) return;
                // The current turn does not count, hence one more
                units[i].lit = { left: effect.turns + 1, turns: effect.turns, by: by, spread: effect.spread, preview: effect.preview };
                report.effects.push({ player: i, kind: 'leucht', text: nameOf(i) + ' ist beleuchtet.' });
            });
        }
        if (effect.kind === 'rauch') {
            units.forEach((unit, i) => {
                if (!present(i) || !(smoked(i) || veiled(i))) return;
                report.effects.push({ player: i, kind: 'rauch', text: nameOf(i) + (smoked(i) ? ' steht im Rauch.' : ' ist im eigenen Rauch schwer zu treffen.') });
            });
        }
    }

    function explode(report, shapes, flight, shell) {
        const by = state.active, stats = plan[by].stats, bursts = flight.bursts, skip = flight.paths.length - bursts.length;
        const direct = units.map(() => 0), blast = units.map(() => 0);
        bursts.forEach((burst, k) => {
            const raw = rawDamage(shapes, [burst], shell, stats.blast), steep = steepness(flight.paths[k + skip]);
            for (let i = 0; i < units.length; i += 1) {
                direct[i] += raw.direct[i] * frontFactor(i, steep);
                blast[i] += raw.blast[i];
            }
        });
        const pierce = shell.effect !== null && shell.effect.kind === 'lanze' ? shell.effect.pierce : 0;
        // Determine before firing: if a generator falls in the same shot, it still protects the boss.
        const rules = units.map((unit, i) => ruleFactor(i, shell));
        const struck = [];
        for (let i = 0; i < units.length; i += 1) {
            if (direct[i] <= 0 && blast[i] <= 0) continue;
            const unit = units[i];
            // Friendly fire does full damage: without shield and without the strength of the own cannon.
            const factor = (1 - plan[i].stats.armor * (1 - pierce)) * rules[i] * (i === by ? 1 : stats.force * (1 - unit.shield));
            let hit = direct[i] * factor;
            if (hit > 0 && i !== by && unit.guard > 0) {
                hit *= 1 - unit.guard;
                unit.guard = 0;
                note(report, i, 'abfangen', 'Die Abfangladung ' + from(nameOf(i)) + ' schwächt den Treffer ab.');
            }
            hurt(report, i, hit, 'direkt', by);
            hurt(report, i, blast[i] * factor, 'flaeche', by);
            struck.push(i);
        }
        for (const i of struck) if (units[i].alive) strike(report, i, shell, rules[i]);

        for (const burst of bursts) {
            if (!burst.lost) terrain.carve(burst.x, burst.y, (burst.whole ? shell.whole : shell).crater * stats.blast);
        }
        if (settleGround(report)) settleUnits(report, by);
        if (shell.effect !== null && shell.effect.kind === 'stoss') pushAway(report, shapes, bursts, shell, struck);
    }

    /** Fire, EMP and the breaking open of a crust. */
    function strike(report, nr, shell, factor) {
        const unit = units[nr], effect = shell.effect, name = nameOf(nr);
        if (plan[nr].boss) {
            for (const rule of plan[nr].boss.rules) {
                if (rule.kind !== 'kruste' || !rule.shells.includes(shell.id)) continue;
                if (!ruleOpen(nr, rule)) note(report, nr, 'offen', 'Der Schutz ' + from(name) + ' bricht: ' + count(rule.turns, 'Runde', 'Runden') + ' lang zählt jeder Treffer voll.');
                unit.open = state.round + rule.turns;
            }
        }
        if (effect === null) return;
        if (effect.kind === 'brand') {
            const amount = Math.max(1, Math.round(resisted(nr, effect.amount) * factor));
            const before = unit.burn;
            unit.burn = {
                amount: before === null ? amount : Math.max(before.amount, amount),
                left: before === null ? effect.turns : Math.max(before.left, effect.turns), by: state.active
            };
            note(report, nr, 'brand', before === null ? name + ' brennt.' : name + ' brennt weiter.');
        } else if (effect.kind === 'emp') {
            if (unit.shield > 0) {
                unit.shield = 0;
                note(report, nr, 'schild', 'Der Schutzschild ' + from(name) + ' bricht zusammen.');
            }
            if (!acts(plan[nr])) return;
            // A turn without a shot would be a lost turn every time for vehicles with two action points.
            const lost = Math.min(Math.round(resisted(nr, effect.ap)), Math.max(0, maxAp(nr) - SHOT_AP));
            unit.stun = { ap: unit.stun === null ? lost : Math.max(unit.stun.ap, lost) };
            note(report, nr, 'emp', 'EMP stört ' + inflect(name, 'wen') + (lost > 0
                ? ': ' + count(lost, 'Aktionspunkt', 'Aktionspunkte') + ' weniger.' : ': Module gesperrt.'));
        }
    }

    function pushAway(report, shapes, bursts, shell, struck) {
        const radius = shell.radius * plan[state.active].stats.blast;
        let moved = false;
        for (const i of struck) {
            if (!units[i].alive || bodies[i].box !== null) continue;
            let push = 0;
            for (const burst of bursts) {
                if (burst.lost) continue;
                const gap = burst.hit === i ? 0 : shapeDistance(shapes[i], burst.x, burst.y);
                const dir = burst.hit === i ? (units[state.active].x <= shapes[i].x ? 1 : -1) : burst.x <= shapes[i].x ? 1 : -1;
                push += dir * shell.effect.push * Math.max(0, 1 - gap / radius);
            }
            const size = bodies[i].size, done = shove(i, push < 0 ? -1 : 1, Math.round(Math.abs(push) / (size * size)));
            if (done >= 3) {
                note(report, i, 'stoss', 'Der Stoss schiebt ' + inflect(nameOf(i), 'wen') + ' ' + metres(done) + ' weg.');
                moved = true;
            }
        }
        if (moved) settleUnits(report, state.active);
    }

    /** Sentence about where a shot without effect landed. toX is the target's position before the impact. */
    function missText(bursts, target, fromX, toX) {
        const me = nameOf(state.active);
        let best = null;
        for (const burst of bursts) {
            if (burst.lost) continue;
            if (best === null || Math.abs(burst.x - toX) < Math.abs(best.x - toX)) best = burst;
        }
        if (best === null) return 'Das Geschoss ' + from(me) + ' fliegt über das Spielfeld hinaus.';
        if (target < 0) return me + ' schiesst ins Leere.';
        const off = Math.abs(best.x - toX), other = nameOf(target);
        if (off <= halfOf(bodies[target])) return me + ' trifft den Boden bei ' + inflect(other, 'wem') + ', aber ohne Wirkung.';
        const short = (best.x - toX) * (toX - fromX) < 0;
        return (off <= 120 ? 'Knapp daneben. ' : '') + me + ' schiesst ' + metres(off) + (short ? ' zu kurz.' : ' zu weit.')
            + ' ' + other + ' bleibt unversehrt.';
    }

    function shotText(report, bursts, shell, target, fromX, toX) {
        const by = state.active, me = nameOf(by);
        if (shell.harmless) {
            if (bursts.every(burst => burst.lost)) return missText(bursts, target, fromX, toX);
            const light = shell.effect.kind === 'leucht', names = [];
            for (const effect of report.effects) if (light || plan[effect.player].side !== plan[by].side) names.push(effect.player);
            if (light) return names.length > 0 ? me + ' beleuchtet ' + namesOf(names, 'wen', false) + '.' : 'Das Leuchtgeschoss ' + from(me) + ' brennt neben dem Ziel ab.';
            return names.length > 0 ? me + ' hüllt ' + namesOf(names, 'wen', false) + ' in Rauch.' : 'Der Rauch ' + from(me) + ' liegt neben dem Ziel.';
        }
        const all = ['direkt', 'flaeche', 'sturz'], lines = [];
        let direct = 0, blast = 0, others = 0;
        units.forEach((unit, i) => {
            const lost = sumOf(report.damage, i, all);
            if (lost === 0 || i === by) return;
            others += 1;
            direct += sumOf(report.damage, i, ['direkt']);
            blast += sumOf(report.damage, i, ['flaeche']);
            const fell = sumOf(report.damage, i, ['sturz']) > 0, friend = plan[i].side === plan[by].side ? ' aus den eigenen Reihen' : '';
            lines.push(nameOf(i) + friend + (unit.alive ? (fell ? ' stürzt und' : '') + ' verliert ' + points(lost) + '.'
                : fell ? ' stürzt und ist zerstört.' : ' ist zerstört.'));
        });
        for (const effect of report.effects) if (['rauch', 'leucht'].includes(effect.kind) && plan[effect.player].side !== plan[by].side && units[effect.player].alive) lines.push(effect.text);
        const self = sumOf(report.damage, by, all);
        let text = others === 0 ? (self > 0 ? me + ' trifft sich selbst.' : missText(bursts, target, fromX, toX))
            : direct > 0 ? 'Volltreffer ' + from(me) + '.' : blast > 0 ? me + ' trifft knapp daneben.' : me + ' sprengt den Boden weg.';
        if (lines.length > 0) text += ' ' + lines.join(' ');
        if (!units[by].alive) text += ' ' + me + ' zerstört dabei den eigenen Panzer.';
        else if (self > 0) text += ' ' + me + (others > 0 ? ' verliert dabei ' : ' verliert ') + points(self) + '.';
        return text;
    }

    /** Shots of the main weapon in this turn: one, with an overcharged battery two. */
    function shotsAllowed() {
        return state.used.includes('ueberladen') ? 2 : 1;
    }

    /** Why the selected or named weapon cannot shoot now, '' = ready. */
    function shotBlock(nr, second) {
        const unit = units[nr], weapon = plan[nr].stats.weapon;
        if (second && weapon === null) return 'munition';
        if (second ? unit.stock[SECOND] === 0 : !Object.keys(unit.stock).some(id => id !== SECOND && unit.stock[id] !== 0)) return 'leer';
        if (nr !== state.active) return '';
        if (second ? state.seconds > 0 : state.shots >= shotsAllowed()) return 'geschossen';
        return state.ap < (second ? weapon.ap : SHOT_AP) ? 'punkte' : '';
    }

    function fire(turn) {
        if (state.phase !== 'zug') return refuse('phase');
        if (turn !== state.turn) return refuse('zug');
        const by = state.active, unit = units[by], second = unit.ammo === SECOND, shell = shellOf(by);
        const block = unit.stock[unit.ammo] === 0 ? 'leer' : shotBlock(by, second);
        if (block !== '') return refuse(block);

        const report = newReport('schuss'), sight = sightOf(by), target = sight.target, tally = state.tally;
        const r = random(hash(state.seed, 8 * state.turn + state.shots + state.seconds, FOR_JITTER));
        const angle = unit.angle + (r() + r() - 1) * sight.spread;
        const power = Math.min(unit.power, second ? shell.maxPower : 100) * (1 + (r() + r() - 1) * sight.spread * POWER_SPREAD);
        const scene = world(), before = places();
        const flight = shoot(scene, by, shell, angle, power);
        report.paths = flight.paths;
        for (const burst of flight.bursts) {
            const force = burst.whole ? shell.whole : shell;
            report.bursts.push({
                x: burst.x, y: burst.y, kind: burst.kind,
                r: burst.lost ? 0 : Math.round(force.radius * (shell.harmless ? 1 : plan[by].stats.blast))
            });
        }
        state.ap -= second ? shell.ap : SHOT_AP;
        if (second) state.seconds += 1;
        else state.shots += 1;
        if (unit.stock[unit.ammo] > 0) unit.stock[unit.ammo] -= 1;
        if (!second && unit.ammo !== 'standard') unit.special = unit.ammo;
        unit.aid = 0;

        if (!shell.harmless) explode(report, scene.shapes, flight, shell);
        if (shell.effect !== null && ['rauch', 'leucht'].includes(shell.effect.kind)) release(report, scene.shapes, flight, shell);
        noteMoves(report, before);
        report.text = shotText(report, flight.bursts, shell, target, before[by].x, target < 0 ? 0 : before[target].x);

        const foes = [], landed = [];
        for (const entry of report.damage) {
            if (plan[entry.player].side === plan[by].side) continue;
            if (!foes.includes(entry.player)) foes.push(entry.player);
            if (entry.cause === 'direkt') landed.push(entry.player);
        }
        const done = foes.reduce((sum, i) => sum + sumOf(report.damage, i, ['direkt', 'flaeche', 'sturz']), 0);
        if (by === own) {
            if (second) tally.weaponShots += 1;
            else tally.shellsUsed[unit.ammo] = (tally.shellsUsed[unit.ammo] || 0) + 1;
            if (!shell.harmless) {
                tally.shots += 1;
                if (done > 0) tally.hits += 1;
                if (done > 0 && !second) tally.shellHits[shell.id] = (tally.shellHits[shell.id] || 0) + 1;
                if (landed.length > 0) tally.direct += 1;
                tally.best = Math.max(tally.best, done);
                tally.group = Math.max(tally.group, foes.length);
            }
        }
        remember(unit, flight.bursts, target < 0 ? -1 : before[target].x, before[by].x, done);
        selectAmmo(unit);
        return finish(report, false);
    }

    /** Remembers the shot: whoever is ranging in sees their last impacts. */
    function remember(unit, bursts, toX, fromX, done) {
        let best = null;
        for (const burst of bursts) {
            if (burst.lost) continue;
            if (best === null || Math.abs(burst.x - toX) < Math.abs(best.x - toX)) best = burst;
        }
        unit.past.push({
            turn: state.turn, x: fromX, wind: state.wind, angle: unit.angle, power: unit.power, ammo: unit.ammo,
            hitX: best === null ? -1 : best.x, hitY: best === null ? -1 : best.y, hurt: done
        });
        if (unit.past.length > PAST) unit.past.shift();
    }

    /** If the selected ammunition has run out, something that shoots is in the barrel again. */
    function selectAmmo(unit) {
        if (unit.stock[unit.ammo] !== 0) return;
        for (const shell of SHELLS) {
            if (unit.stock[shell.id] === undefined || unit.stock[shell.id] === 0) continue;
            unit.ammo = shell.id;
            return;
        }
        unit.ammo = 'standard';
    }

    // --- Turn ---------------------------------------------------------------------------

    function dangerAt(nr, y) {
        if (state.hazard === null || y - 14 <= state.hazard.level) return 0;
        return Math.max(1, Math.round(resisted(nr, state.hazard.damage)));
    }

    /** Is there still something to do with the points and the paid distance? */
    function canAct() {
        const nr = state.active, unit = units[nr];
        if (state.phase !== 'zug' || !unit.alive) return false;
        if (shotBlock(nr, false) === '' || shotBlock(nr, true) === '') return true;
        if (state.ap > 0 && unit.skills.some((left, k) => skillBlock(nr, k) === '')) return true;
        if (bodies[nr].box !== null || unit.fuel < 1 || (state.ap === 0 && state.left < REST_REACH)) return false;
        const range = reachable();
        return range.from !== range.to;
    }

    function endTurn(turn) {
        if (state.phase !== 'zug') return refuse('phase');
        if (turn !== state.turn) return refuse('zug');
        const report = newReport('zugende');
        report.text = nameOf(state.active) + ' beendet den Zug.';
        return finish(report, true);
    }

    /** Passes the turn on until a unit can act or the battle is decided. */
    function passTurn(report) {
        do {
            leaveTurn(report);
            if (judge()) return;
            nextUnit(report);
            shownReach = null;
            if (state.phase !== 'zug') return;
            if (!canAct()) notes.push(nameOf(state.active) + ' kann in diesem Zug nichts tun.');
        } while (!canAct());
    }

    /** Fire and hazard at the end of the own turn. */
    function leaveTurn(report) {
        const nr = state.active, unit = units[nr];
        if (nr === own) {
            state.tally.turns += 1;
            counted = true;
        }
        burn(report, nr);
        const danger = unit.alive ? dangerAt(nr, unit.y) : 0;
        if (danger === 0) return;
        const before = unit.hp;
        hurt(report, nr, danger, 'gefahr', -1);
        const place = state.hazard.kind === 'lava' ? 'in der Lava' : 'im Wasser';
        notes.push(nameOf(nr) + ' verliert ' + place + ' ' + (unit.alive ? points(before - unit.hp) + '.' : 'den Panzer.'));
    }

    function burn(report, nr) {
        const unit = units[nr], fire = unit.burn;
        if (fire === null || !unit.alive) return;
        const before = unit.hp;
        fire.left -= 1;
        hurt(report, nr, fire.amount, 'brand', fire.by);
        const name = nameOf(nr), lost = before - unit.hp;
        notes.push(unit.alive ? name + ' verliert durch den Brand ' + points(lost) + '.' : name + ' brennt aus.');
        if (unit.alive && fire.left <= 0) unit.burn = null;
    }

    /** Smoke and light last until their creator has had this many turns again. */
    function tick(by) {
        for (const cloud of state.clouds) if (cloud.by === by) cloud.left -= 1;
        state.clouds = state.clouds.filter(cloud => cloud.left > 0);
        for (const unit of units) {
            if (unit.lit === null || unit.lit.by !== by) continue;
            unit.lit.left -= 1;
            if (unit.lit.left <= 0) unit.lit = null;
        }
    }

    function nextUnit(report) {
        let at = actors.indexOf(state.active);
        for (;;) {
            at += 1;
            if (at >= actors.length) {
                at = 0;
                newRound(report);
                if (judge()) return;
            }
            tick(actors[at]);
            if (present(actors[at])) break;
        }
        const nr = actors[at], unit = units[nr];
        counted = false;
        state.active = nr;
        state.turn += 1;
        state.ap = Math.max(1, maxAp(nr) - (unit.stun === null ? 0 : unit.stun.ap));
        state.jammed = unit.stun !== null;
        unit.stun = null;
        unit.shield = 0;
        state.left = 0;
        state.shots = 0;
        state.seconds = 0;
        state.used = [];
        state.scout = false;
        if (!Object.keys(unit.stock).some(id => unit.stock[id] !== 0 && !(id === SECOND ? plan[nr].stats.weapon : shellById(id)).harmless)) {
            // One every round, and the limit would be none: the main weapon only shoots once per turn anyway.
            if (state.round % 2 === 0) unit.stock.standard = 1;
            else notes.push(nameOf(nr) + ' wartet auf Munition. In der nächsten Runde kommt ein Standardgeschoss.');
        }
        selectAmmo(unit);
    }

    function newRound(report) {
        state.round += 1;
        // buildings without a turn of their own burn here
        for (let i = 0; i < units.length; i += 1) if (!acts(plan[i]) && present(i)) burn(report, i);
        const wind = windOf(setup), most = wind.most;
        if (most > 0) {
            const r = random(hash(state.seed, state.round, FOR_WIND));
            const lean = r() * 2 - 1 - 0.35 * state.wind / most;
            const next = Math.max(-most, Math.min(most, state.wind + clampWhole(lean * (most > 3 ? 3 : 1.4), -3, 3))) + 0;
            state.wind = Math.abs(next) >= wind.least ? next : state.wind < 0 ? 0 - wind.least : wind.least;
        }
        if (judge()) return;
        if (HOLDS.includes(setup.goal.kind) && state.round === setup.goal.rounds + 1) {
            notes.push(count(setup.goal.rounds, 'Runde ist', 'Runden sind') + ' geschafft. Besiege jetzt noch ' + foesWord(killsOpen()) + '.');
        }
        bringWaves(report);
    }

    // --- Waves -----------------------------------------------------------------------------

    function lastWave() {
        return plan.reduce((most, unit) => Math.max(most, unit.wave), 0);
    }

    /** Opponents that can act and are on the field or on their way there. */
    function foesLeft() {
        return units.some((unit, i) => plan[i].side === 1 && acts(plan[i]) && unit.alive && (unit.here || plan[i].wave <= state.wave));
    }

    function nextWave() {
        const waiting = [], late = [], every = setup.goal.waveEvery;
        units.forEach((unit, i) => {
            if (unit.here) return;
            if (plan[i].wave <= state.wave) late.push(i);
            else if (plan[i].wave === state.wave + 1) waiting.push(i);
        });
        const list = late.length > 0 ? late : waiting;
        if (list.length === 0 || state.phase !== 'zug') return null;
        const soon = late.length > 0 || state.called > 0 || !foesLeft();
        const inRounds = soon ? 1 : every === undefined ? 0 : Math.max(1, 1 + every * (state.wave + 1) - state.round);
        // Whoever would only arrive after the end of the deadline is not announced.
        if (HOLDS.includes(setup.goal.kind) && killsOpen() === 0 && state.round + inRounds > setup.goal.rounds) return null;
        const names = namesOf(list, 'wer', true), verb = list.length > 1 ? ' treffen' : ' trifft';
        return {
            wave: plan[list[0]].wave, units: list, inRounds: inRounds,
            text: names + verb + (inRounds === 0 ? ' ein, sobald die Gegner auf dem Feld besiegt sind.'
                : inRounds === 1 ? ' zu Beginn der nächsten Runde ein.' : ' in ' + inRounds + ' Runden ein.')
        };
    }

    function bringWaves(report) {
        const every = setup.goal.waveEvery;
        while (state.wave < lastWave()) {
            const told = state.told > state.wave;
            const due = (told && (state.called > 0 || !foesLeft())) || (every !== undefined && state.round >= 1 + every * (state.wave + 1));
            if (!due) break;
            if (state.called > 0) state.called -= 1;
            state.wave += 1;
        }
        state.called = Math.min(state.called, lastWave() - state.wave);
        const arrived = [];
        for (let i = 0; i < units.length; i += 1) {
            if (units[i].here || plan[i].wave > state.wave || units.filter((unit, k) => present(k)).length >= MAX_FIELD) continue;
            if (arrive(i)) arrived.push(i);
        }
        if (arrived.length === 0) return;
        report.arrived = report.arrived.concat(arrived);
        notes.push(namesOf(arrived, 'wer', true) + (arrived.length > 1 ? ' treffen ein.' : ' trifft ein.'));
    }

    function nearestFoe(nr, x) {
        let best = -1;
        units.forEach((unit, i) => {
            if (!present(i) || plan[i].side === plan[nr].side) return;
            if (best < 0 || Math.abs(unit.x - x) < Math.abs(units[best].x - x)) best = i;
        });
        return best;
    }

    function sideOf(nr, x) {
        const foe = nearestFoe(nr, x);
        return foe < 0 || units[foe].x >= x ? 1 : -1;
    }

    /** Free spot for this unit, at least gap away from every enemy tank. */
    function freeAt(nr, gap) {
        const list = othersOf(nr).map(other => [other.x, other.gap + 16]);
        units.forEach((unit, i) => { if (present(i) && plan[i].side !== plan[nr].side && bodies[i].box === null) list.push([unit.x, gap]); });
        return x => list.every(entry => Math.abs(entry[0] - x) >= entry[1]);
    }

    /** false if there is no room anywhere right now. Then the next round tries again. */
    function arrive(nr) {
        const unit = units[nr], level = state.hazard === null ? H : state.hazard.level;
        const spot = findSpot(terrain, land, level, bodies[nr], plan[nr].place * W, W, x => sideOf(nr, x), freeAt(nr, ARRIVE_GAP), [0, 1, 2]);
        if (spot === null) return false;
        unit.here = true;
        unit.x = spot.x;
        unit.y = spot.y;
        unit.tilt = spot.tilt;
        unit.angle = sideOf(nr, spot.x) > 0 ? 50 : 130;
        unit.moved = state.turn;
        return true;
    }

    // --- Goal -----------------------------------------------------------------------------------

    /** Opponents the player still has to defeat themselves for the goal. Whoever falls on their own does not count. */
    function killsOpen() {
        return Math.max(0, (setup.goal.kills || 0) - (state.tally.kills.length - state.tally.builds));
    }

    function goalDone() {
        const kind = setup.goal.kind;
        // Without opponents it is also won if none fell through the player: there is nobody left.
        const survived = () => (state.round > setup.goal.rounds && killsOpen() === 0) || !(foesLeft() || state.wave < lastWave());
        if (kind === 'zerstoeren') return targets.every(i => !units[i].alive);
        if (HOLDS.includes(kind)) return survived();
        return goalUnits().every(i => !units[i].alive);
    }

    /** Opponents that must fall for "vernichten" and "boss". */
    function goalUnits() {
        const list = [];
        plan.forEach((unit, i) => { if (unit.side === 1 && (setup.goal.kind === 'boss' ? unit.boss : acts(unit))) list.push(i); });
        return list;
    }

    /** Decides the battle as soon as it is decided. A defeat takes precedence over a victory in the same shot. */
    function judge() {
        if (state.phase !== 'zug') return true;
        const kind = setup.goal.kind;
        if (!units[own].alive) return close(false, 'panzer', nameOf(own) + ' ist zerstört.');
        const fallen = kind === 'verteidigen' ? targets.filter(i => !units[i].alive) : [];
        if (fallen.length > 0) return close(false, 'bauwerk', nameOf(fallen[0]) + ' ist gefallen.');
        if (goalDone()) return close(true, kind, WON[kind]);
        if (state.round > setup.turnLimit) return close(false, 'runden', 'Die Zeit ist abgelaufen: ' + count(setup.turnLimit, 'Runde ist', 'Runden sind') + ' vorbei.');
        return false;
    }

    function close(won, reason, text) {
        // The turn in which it is decided counts too.
        if (state.active === own && !counted) state.tally.turns += 1;
        state.result = { won: won, reason: reason, text: text };
        state.phase = 'ende';
        return true;
    }

    function giveUp() {
        if (state.phase !== 'zug') return refuse('phase');
        close(false, 'aufgabe', 'Du hast das Gefecht abgebrochen.');
        changed();
        return DONE;
    }

    // --- Controls ---------------------------------------------------------------------------------

    function setNumber(key, value, low, high, fault) {
        if (state.phase !== 'zug') return refuse('phase');
        if (!Number.isInteger(value) || value < low) return refuse('wert');
        if (value > high) return refuse(fault);
        const unit = units[state.active];
        if (unit[key] !== value) {
            unit[key] = value + 0;
            changed();
        }
        return DONE;
    }

    function aim(angle) {
        return setNumber('angle', angle, 0, 180, 'wert');
    }

    function mostPower(nr) {
        return units[nr].ammo === SECOND ? plan[nr].stats.weapon.maxPower : 100;
    }

    function charge(power) {
        const most = mostPower(state.active);
        return setNumber('power', power, 10, most, power > 100 ? 'wert' : 'staerke');
    }

    function load(id) {
        if (state.phase !== 'zug') return refuse('phase');
        const unit = units[state.active];
        if (typeof id !== 'string' || !Object.keys(unit.stock).includes(id)) return refuse('munition');
        if (unit.stock[id] === 0) return refuse('leer');
        if (unit.ammo !== id) {
            unit.ammo = id;
            unit.power = Math.min(unit.power, mostPower(state.active));
            changed();
        }
        return DONE;
    }

    function preview() {
        if (state.phase !== 'zug') return [];
        const nr = state.active, share = sightOf(nr).share;
        return share > 0 ? previewPath(world(), nr, units[nr].angle, units[nr].power, share) : [];
    }

    // --- Driving ----------------------------------------------------------------------------------

    /** Metres per action point in this weather. */
    function pace(nr) {
        return bodies[nr].box !== null ? 0 : Math.max(5, Math.round(plan[nr].stats.reach * weather.reach));
    }

    function driveTo(x, ap) {
        const nr = state.active;
        return driveTank(terrain, bodyAt(nr), Math.max(minX(bodies[nr].size), Math.min(maxX(bodies[nr].size), x)), {
            fuel: units[nr].fuel, reach: state.left + ap * pace(nr), maxClimb: plan[nr].stats.climb,
            grip: grips[nr], otherX: othersOf(nr), fall: FALL_FREE
        });
    }

    function apFor(distance) {
        return distance <= state.left ? 0 : Math.ceil((distance - state.left) / pace(state.active));
    }

    function forecast(x) {
        const nr = state.active;
        if (state.phase !== 'zug' || bodies[nr].box !== null || typeof x !== 'number' || x - x !== 0) return null;
        const trip = driveTo(x, state.ap);
        if (trip.distance === 0) return null;
        const rest = settleTank(terrain, { x: trip.x, y: trip.y, tilt: trip.tilt, size: bodies[nr].size }, othersOf(nr), grips[nr]);
        return Object.freeze({
            x: rest.x, y: rest.y, tilt: rest.tilt, slid: rest.slid,
            fall: Math.round(fallDamage(nr, rest.fall)), danger: dangerAt(nr, rest.y), stop: trip.stop,
            distance: trip.distance, ap: apFor(trip.distance)
        });
    }

    function reachable() {
        if (shownReach === null) {
            const nr = state.active, x = units[nr].x;
            shownReach = { from: x, to: x, shotFrom: x, shotTo: x };
            if (state.phase === 'zug' && bodies[nr].box === null) {
                shownReach.from = driveTo(0, state.ap).x;
                shownReach.to = driveTo(W, state.ap).x;
                const spare = state.shots < shotsAllowed() ? state.ap - SHOT_AP : state.ap;
                if (spare === state.ap) {
                    shownReach.shotFrom = shownReach.from;
                    shownReach.shotTo = shownReach.to;
                } else if (spare >= 0) {
                    shownReach.shotFrom = driveTo(0, spare).x;
                    shownReach.shotTo = driveTo(W, spare).x;
                }
            }
            Object.freeze(shownReach);
        }
        return shownReach;
    }

    function drive(x) {
        if (state.phase !== 'zug') return refuse('phase');
        if (typeof x !== 'number' || x - x !== 0) return refuse('wert');
        const nr = state.active, unit = units[nr];
        if (bodies[nr].box !== null) return refuse('fest');
        const trip = driveTo(x, state.ap);
        if (trip.distance === 0) return refuse(trip.stop === 'reichweite' ? 'punkte' : trip.stop || 'ziel');

        const report = newReport('fahrt'), before = places(), fuel = unit.fuel;
        const ap = apFor(trip.distance);
        state.left += ap * pace(nr) - trip.distance;
        state.ap -= ap;
        unit.x = trip.x;
        unit.y = trip.y;
        unit.tilt = trip.tilt;
        unit.fuel = Math.max(0, Math.round((unit.fuel - trip.cost) * 100) / 100);
        if (nr === own) {
            state.tally.driven += trip.distance;
            state.tally.fuelUsed = Math.round((state.tally.fuelUsed + fuel - unit.fuel) * 100) / 100;
        }
        settleUnits(report, nr);
        noteMoves(report, before);
        report.moved.sort((a, b) => (a.player === nr ? -1 : a.player) - (b.player === nr ? -1 : b.player));
        const slid = Math.abs(unit.x - trip.x), fall = sumOf(report.damage, nr, ['sturz']);
        report.text = nameOf(nr) + ' fährt ' + trip.distance + ' Meter nach ' + (trip.x < before[nr].x ? 'links' : 'rechts')
            + (slid >= 4 ? ' und rutscht ' + metres(slid) + ' ab.' : '.');
        if (fall > 0) report.text += unit.alive ? ' Der Sturz kostet ' + points(fall) + '.' : ' Der Sturz zerstört den Panzer.';
        report.text += othersText(report, nr);
        return finish(report, false);
    }

    /** What happens to others when a drive, a relocation or a wall takes away their grip. */
    function othersText(report, nr) {
        let text = '';
        for (const move of report.moved) {
            if (move.player === nr || !(units[move.player].alive || sumOf(report.damage, move.player, ['sturz']) > 0)) continue;
            const fall = sumOf(report.damage, move.player, ['sturz']), start = ' ' + nameOf(move.player) + ' verliert den Halt';
            if (!units[move.player].alive) text += start + ', stürzt und ist zerstört.';
            else if (fall > 0) text += start + ', stürzt und verliert ' + points(fall) + '.';
            else if (Math.abs(move.x - move.fromX) >= 4) text += start + ' und rutscht ab.';
        }
        return text;
    }

    // --- Abilities ----------------------------------------------------------------------------------

    function skillBlock(nr, k) {
        const unit = units[nr], ability = plan[nr].stats.abilities[k], kind = ability.kind;
        if (unit.skills[k] === 0) return 'leer';
        if (nr === state.active) {
            if (state.used.includes(kind)) return 'einmal';
            if (state.jammed && kind !== 'loeschen') return 'gestoert';
            if (state.ap < ability.ap) return 'punkte';
        }
        if (kind === 'reparatur' && unit.hp >= plan[nr].stats.hp) return 'voll';
        if (kind === 'loeschen' && unit.burn === null && !(nr === state.active ? state.jammed : unit.stun !== null)) return 'heil';
        if (kind === 'nachladen' && spentShell(nr) === '') return 'nichts';
        if ((kind === 'zielhilfe' && unit.aid > 0) || (kind === 'abfangen' && unit.guard > 0)
            || (kind === 'schild' && unit.shield > 0)) return 'aktiv';
        return '';
    }

    /** Special shell of which one is missing: the last one fired, otherwise the first in the list. */
    function spentShell(nr) {
        const unit = units[nr], full = plan[nr].shells, spent = id => id !== 'standard' && full[id] > 0 && unit.stock[id] < full[id];
        if (unit.special !== '' && spent(unit.special)) return unit.special;
        for (const shell of SHELLS) if (spent(shell.id)) return shell.id;
        return '';
    }

    /** Safe spot far from all enemy tanks, or null. */
    function shelter(nr, least) {
        const unit = units[nr], level = state.hazard === null ? H : state.hazard.level;
        for (let care = 0; care <= 1; care += 1) {
            for (const gap of [250, 150]) {
                const free = freeAt(nr, gap), spots = [];
                for (let x = Math.ceil(minX(bodies[nr].size)) + 10; x <= maxX(bodies[nr].size) - 10; x += 4) {
                    if (Math.abs(x - unit.x) < least || !free(x)) continue;
                    const spot = standAt(terrain, land, level, bodies[nr], x, sideOf(nr, x), care);
                    if (spot !== null) spots.push(spot);
                }
                if (spots.length > 0) return spots[hash(state.seed, state.turn, FOR_MOVE) % spots.length];
            }
        }
        return null;
    }

    /** Erects the wall in front of the barrel. false if there is no room there; then nothing is changed. */
    function buildWall(report, ability) {
        const nr = state.active, unit = units[nr], size = bodies[nr].size;
        const x = Math.round(unit.x + (unit.angle <= 90 ? 1 : -1) * ability.distance * size), half = ability.width / 2;
        if (x - half < 0 || x + half > W) return false;
        for (let i = 0; i < units.length; i += 1) if (i !== nr && present(i) && Math.abs(units[i].x - x) < half + halfOf(bodies[i]) + 4) return false;
        const ground = terrain.groundBelow(x, unit.y - 30);
        let low = ground;
        for (let at = x - half + 1; at < x + half; at += 2) low = Math.max(low, terrain.groundBelow(at, ground));
        const first = Math.floor((x - half) / 2);
        if (terrain.fill(first, first + half - 1, ground - ability.height, Math.min(low, ground + 60), WALL) === null) return false;
        const middle = CW * (first + half / 2);
        state.decor = state.decor.filter(item => item.kind === 'fluegel' || Math.abs(item.x - middle) > CW * half / 2 + 26);
        if (settleGround(report)) settleUnits(report, nr);
        return true;
    }

    function useAbility(kind) {
        if (state.phase !== 'zug') return refuse('phase');
        const nr = state.active, unit = units[nr], stats = plan[nr].stats, me = nameOf(nr);
        const k = stats.abilities.findIndex(ability => ability.kind === kind);
        if (k < 0) return refuse('faehigkeit');
        const block = skillBlock(nr, k);
        if (block !== '') return refuse(block);
        const ability = stats.abilities[k], report = newReport('faehigkeit'), before = places();
        report.skill = kind;

        if (kind === 'reparatur') {
            const gain = Math.min(ability.amount, stats.hp - unit.hp);
            unit.hp += gain;
            report.text = me + ' repariert den Panzer und gewinnt ' + points(gain) + '.';
        } else if (kind === 'schild') {
            unit.shield = ability.amount;
            report.text = me + ' spannt einen Schutzschild auf.';
        } else if (kind === 'treibstoff') {
            unit.fuel += ability.amount;
            unit.maxFuel = Math.max(unit.maxFuel, Math.ceil(unit.fuel));
            state.left += ability.reach;
            report.text = me + ' tankt nach und kann ' + ability.reach + ' Meter weiter fahren.';
        } else if (kind === 'verlegung') {
            const spot = shelter(nr, ability.distance);
            if (spot === null) return refuse('platz');
            unit.x = spot.x;
            unit.y = spot.y;
            unit.tilt = spot.tilt;
            report.text = me + ' verlegt den Panzer an eine sichere Stelle.';
            settleUnits(report, nr);
        } else if (kind === 'verstaerkung') {
            if (!buildWall(report, ability)) return refuse('platz');
            report.text = me + ' errichtet einen Wall.';
        } else if (kind === 'zielhilfe') {
            unit.aid = ability.preview;
            report.text = me + ' lässt den nächsten Schuss genau einmessen.';
        } else if (kind === 'loeschen') {
            report.text = me + (unit.burn === null ? ' startet die Technik neu.' : state.jammed ? ' löscht den Brand und startet die Technik neu.' : ' löscht den Brand.');
            unit.burn = null;
            state.jammed = false;
        } else if (kind === 'nachladen') {
            const back = [];
            for (let n = 0; n < ability.amount; n += 1) {
                const id = spentShell(nr);
                if (id === '') break;
                unit.stock[id] += 1;
                if (!back.includes(shellById(id).name)) back.push(shellById(id).name);
            }
            report.text = me + ' holt Nachschub: ' + listing(back) + '.';
        } else if (kind === 'drohne') {
            state.scout = true;
            report.text = me + ' schickt eine Drohne voraus.';
        } else if (kind === 'nebel') {
            state.clouds.push({ x: unit.x, y: unit.y - 14, r: ability.radius, left: ability.turns, by: nr });
            if (state.clouds.length > 12) state.clouds.shift();
            report.text = me + ' hüllt sich in Rauch.';
        } else if (kind === 'abfangen') {
            unit.guard = ability.amount;
            report.text = me + ' macht eine Abfangladung bereit.';
        } else {
            state.ap += ability.amount;
            report.text = me + ' überlädt die Batterie: ' + count(ability.amount, 'Aktionspunkt', 'Aktionspunkte') + ' mehr und ein zweiter Schuss.';
        }
        noteMoves(report, before);
        report.text += othersText(report, nr);
        unit.skills[k] -= 1;
        state.ap -= ability.ap;
        state.used.push(kind);
        if (nr === own) state.tally.abilities += 1;
        return finish(report, false);
    }

    // --- Output --------------------------------------------------------------------------------------

    function goalView() {
        const kind = setup.goal.kind;
        let now = 0, need = 1, text = '', kills = null;
        if (HOLDS.includes(kind)) {
            const open = killsOpen(), wanted = setup.goal.kills || 0, base = kind === 'verteidigen' ? 'Schütze ' + namesOf(targets, 'wen', false) + ' ' : '';
            need = setup.goal.rounds;
            now = Math.min(need, state.round - 1);
            if (wanted > 0) kills = { now: wanted - open, need: wanted, text: 'Besiege mindestens ' + foesWord(wanted) + '.' };
            if (open > 0 && now === need) text = base === '' ? 'Besiege jetzt noch ' + foesWord(open) + '.' : base + 'weiter und besiege noch ' + foesWord(open) + '.';
            else text = (base === '' ? 'Halte ' + count(need, 'Runde', 'Runden') + ' durch' : base + count(need, 'Runde', 'Runden') + ' lang')
                + (open > 0 ? ' und besiege ' + (open === wanted ? 'mindestens ' : 'noch ') + foesWord(open) + '.' : ' oder besiege alle Gegner.');
        } else {
            const list = kind === 'zerstoeren' ? targets : goalUnits();
            need = list.length;
            now = list.filter(i => !units[i].alive).length;
            text = kind === 'vernichten' ? (need === 1 ? 'Besiege ' + named(list[0], 'wen') + '.' : 'Besiege alle ' + need + ' Gegner.')
                : (kind === 'boss' ? 'Besiege ' : 'Zerstöre ') + (need > 3 ? 'alle ' + need + ' Ziele' : namesOf(list, 'wen', false)) + '.';
        }
        return { kind: kind, text: text, now: now, need: need, kills: kills, done: state.result !== null && state.result.won, targets: targets.slice() };
    }

    function tallyView() {
        const tally = state.tally;
        let baseHp = 0, baseMax = 0;
        units.forEach((unit, i) => {
            if (plan[i].kind !== 'bau' || plan[i].side !== 0) return;
            baseHp += unit.hp;
            baseMax += plan[i].stats.hp;
        });
        const result = Object.assign({}, tally, {
            kills: tally.kills.slice(), shellsUsed: Object.assign({}, tally.shellsUsed), shellHits: Object.assign({}, tally.shellHits),
            shellsLeft: Object.assign({}, units[own].stock), rounds: Math.min(state.round, setup.turnLimit),
            hpLeft: units[own].hp, hpMax: plan[own].stats.hp, baseHp: baseHp, baseMax: baseMax
        });
        result.extras = setup.extras.map(extra => extraState(extra, result) === 'erfuellt');
        return result;
    }

    function extraState(extra, tally) {
        // The current own turn already counts: if the battle ends in it, it is in the settlement.
        const running = state.phase === 'zug' && state.active === own && !counted ? 1 : 0;
        const rule = EXTRAS[extra.kind], met = rule.met(Object.assign({}, tally, { turns: tally.turns + running }), extra.value);
        if (state.phase === 'ende') return met && state.result.won ? 'erfuellt' : 'verfehlt';
        if (rule.art === 'grenze') return met ? 'offen' : 'verfehlt';
        return rule.art === 'marke' && met ? 'erfuellt' : 'offen';
    }

    function gate(block) {
        return { ready: block === '', why: block === '' ? '' : MESSAGES[block] };
    }

    function bossView(nr) {
        const boss = plan[nr].boss, phase = units[nr].phase;
        if (!boss) return null;
        return {
            phase: phase, phases: boss.phases.length, text: phase > 0 ? boss.phases[phase - 1].text : '',
            rules: boss.rules.map(rule => ({ kind: rule.kind, text: rule.text, open: ruleOpen(nr, rule) }))
        };
    }

    function unitView(unit, nr) {
        const data = plan[nr], stats = data.stats, look = data.look, active = nr === state.active && state.phase === 'zug';
        const sight = sightOf(nr), weapon = stats.weapon;
        return {
            id: nr, side: data.side, kind: data.kind, own: nr === own, foe: data.foe || '', name: data.name, title: data.title || '',
            look: look, type: look.type, color: look.paint || '', emblem: look.emblem || '',
            size: bodies[nr].size, box: bodies[nr].box, wave: data.wave, incoming: !unit.here,
            x: unit.x, y: unit.y, tilt: unit.tilt, angle: unit.angle, power: unit.power, maxPower: mostPower(nr), ammo: unit.ammo,
            hp: unit.hp, maxHp: stats.hp, armor: stats.armor, resist: stats.resist, force: stats.force, blast: stats.blast,
            ap: active ? state.ap : 0, maxAp: maxAp(nr), fuel: Math.floor(unit.fuel), maxFuel: unit.maxFuel, climb: stats.climb,
            reach: pace(nr), reachLeft: active ? state.left : 0, spread: sight.spread, target: sight.target, preview: Math.min(1, sight.share),
            alive: unit.alive, shield: unit.shield > 0, guard: unit.guard > 0, aid: unit.aid > 0, danger: dangerAt(nr, unit.y), smoked: smoked(nr), veiled: veiled(nr),
            burning: unit.burn === null ? 0 : unit.burn.left, stunned: active ? state.jammed : unit.stun !== null,
            lit: unit.lit === null ? 0 : Math.min(unit.lit.left, unit.lit.turns),
            stock: Object.assign({}, unit.stock), shot: gate(shotBlock(nr, false)),
            weapon: weapon === null ? null : Object.assign({
                id: weapon.id, name: weapon.name, ap: weapon.ap, left: unit.stock[SECOND], maxPower: weapon.maxPower
            }, gate(shotBlock(nr, true))),
            abilities: stats.abilities.map((ability, k) => Object.assign({
                kind: ability.kind, name: ability.name, note: ability.note || '', left: unit.skills[k], ap: ability.ap
            }, gate(skillBlock(nr, k)))),
            boss: bossView(nr), brain: data.brain || null, moved: unit.moved, past: unit.past.map(shot => Object.assign({}, shot))
        };
    }

    function view() {
        if (shownView !== null) return shownView;
        const tally = tallyView(), fires = [];
        units.forEach((unit, i) => { if (present(i) && unit.burn !== null) fires.push({ player: i, x: unit.x, y: unit.y, left: unit.burn.left }); });
        shownView = deepFreeze({
            phase: state.phase, turn: state.turn, round: Math.min(state.round, setup.turnLimit), limit: setup.turnLimit,
            roundsLeft: Math.max(0, setup.turnLimit - state.round), active: state.active, order: actors.filter(present),
            mission: setup.mission, goal: goalView(),
            extras: setup.extras.map(extra => ({ id: extra.id, kind: extra.kind, text: extra.text || extraText(extra.kind, extra.value), state: extraState(extra, tally) })),
            land: setup.land, weather: { id: weather.id, name: weather.name, text: weatherText(setup.weather, setup.land) },
            gravity: land.gravity, wind: state.wind,
            hazard: state.hazard === null ? null : Object.assign({}, state.hazard),
            decor: state.decor.map(item => Object.assign({}, item)),
            clouds: state.clouds.map(cloud => ({ x: cloud.x, y: cloud.y, r: cloud.r, left: cloud.left, side: plan[cloud.by].side })), fires: fires,
            tanks: units.map(unitView), next: nextWave(),
            last: state.last, shot: state.shot, log: state.log.slice(),
            result: state.result === null ? null : Object.assign({}, state.result), tally: tally
        });
        return shownView;
    }

    /** dirty covers everything that has changed since the last object delivered. */
    function terrainView() {
        const now = startRevision + terrain.revision;
        if (shownTerrain === null || shownTerrain.revision !== now) {
            shownTerrain = Object.freeze({ revision: now, columns: terrain.columns, dirty: terrain.dirty || [0, N - 1], origin: origin });
            terrain.clean();
        }
        return shownTerrain;
    }

    function summary() {
        if (state.phase === 'ende') return state.result.won ? 'Gefecht gewonnen' : 'Gefecht verloren';
        return 'Runde ' + state.round + ' von ' + setup.turnLimit + ', ' + inflect(nameOf(state.active), 'wer') + ' am Zug';
    }

    /** Aiming and loading do not change the terrain: its text including checksum holds until the next change. */
    function serialize() {
        const now = startRevision + terrain.revision;
        if (savedField === null || savedField.revision !== now) {
            const text = JSON.stringify({ revision: now, origin: origin, terrain: terrain.serialize(), setup: setup }).slice(0, -1) + ',"state":';
            savedField = { revision: now, text: text, check: textHash(text, HASH_START) };
        }
        const rest = JSON.stringify(Object.assign({}, state, { setup: null })) + '}';
        return '{"schema":' + BATTLE_SCHEMA + ',"check":' + textHash(rest, savedField.check) + ',"data":' + savedField.text + rest + '}';
    }

    return Object.freeze({
        view: view, terrain: terrainView, reachable: reachable, forecast: forecast, preview: preview,
        aim: aim, charge: charge, load: load, drive: drive, fire: fire, useAbility: useAbility, endTurn: endTurn, giveUp: giveUp,
        serialize: serialize, summary: summary
    });
}

export function createBattle(raw, seed) {
    if (checkSetup(raw) !== '') return null;
    const setup = deepFreeze(JSON.parse(JSON.stringify(raw)));
    const built = setUp(setup);
    if (built === null) return null;
    const field = built.field, root = toSeed(seed), wind = windOf(setup), lean = random(hash(root, 1, FOR_WIND))() * 2 - 1;
    const power = landById(setup.land).gravity < 0.7 ? START_POWER_LIGHT : START_POWER;
    const units = setup.units.map((unit, i) => freshUnit(unit, built.spots[i], power));
    units.forEach((unit, i) => {
        if (!unit.here) return;
        let best = -1;
        units.forEach((other, k) => {
            if (!other.here || setup.units[k].side === setup.units[i].side) return;
            if (best < 0 || Math.abs(other.x - unit.x) < Math.abs(units[best].x - unit.x)) best = k;
        });
        if (best >= 0) unit.angle = units[best].x >= unit.x ? 50 : 130;
    });
    const own = setup.units.findIndex(unit => unit.own === true);
    const state = {
        setup: setup, seed: root, phase: 'zug', turn: 1, round: 1, active: own,
        ap: setup.units[own].stats.ap, left: 0, shots: 0, seconds: 0, used: [], scout: false, jammed: false,
        wind: clampWhole((lean < 0 ? 0 - wind.least : wind.least) + lean * (wind.most - wind.least), 0 - wind.most, wind.most) + 0,
        hazard: field.hazard === null ? null : { kind: field.hazard.kind, level: field.hazard.level, damage: field.hazard.damage },
        decor: field.decor.map(item => Object.assign({}, item)), clouds: [], units: units, wave: 0, called: 0, told: 0,
        last: null, shot: null, log: [], result: null, tally: freshTally()
    };
    return makeBattle(state, built.terrain, 1, surfaceOf(built.terrain.columns));
}

// ---------------------------------------------------------------------------
// Reading the save
// ---------------------------------------------------------------------------
//
// { schema, check, data: { revision, origin, terrain, setup, state } }. check detects any accidental
// damage. Every value is still checked afterwards: no save may later trigger an exception.

const FAR = 1e6;
const COUNT = 1e9;
const STATE_KEYS = ['setup', 'seed', 'phase', 'turn', 'round', 'active', 'ap', 'left', 'shots', 'seconds', 'used', 'scout', 'jammed',
    'wind', 'hazard', 'decor', 'clouds', 'units', 'wave', 'called', 'told', 'last', 'shot', 'log', 'result', 'tally'];
const UNIT_KEYS = ['here', 'x', 'y', 'tilt', 'angle', 'power', 'ammo', 'hp', 'fuel', 'maxFuel', 'alive', 'stock', 'skills', 'special',
    'shield', 'guard', 'aid', 'burn', 'stun', 'lit', 'open', 'phase', 'moved', 'hurtBy', 'past'];
const REPORT_KEYS = ['kind', 'by', 'turn', 'ammo', 'skill', 'angle', 'power', 'paths', 'bursts', 'changed', 'damage', 'moved', 'text', 'effects', 'arrived'];
const KINDS = ['schuss', 'fahrt', 'faehigkeit', 'zugende'];
const CAUSES = ['direkt', 'flaeche', 'sturz', 'gefahr', 'brand'];
const REASONS = GOAL_KINDS.concat(['panzer', 'bauwerk', 'runden', 'aufgabe']);

function sameKeys(value, model) {
    if (!isRecord(value)) return false;
    const keys = Object.keys(value);
    return keys.length === model.length && model.every(key => keys.includes(key));
}

function isPoint(value) {
    return finite(value, -FAR, FAR);
}

function listOf(value, most, test) {
    return Array.isArray(value) && value.length <= most && value.every(test);
}

function validUnit(unit, plan, count, turn) {
    const stats = plan.stats, body = bodyOf(plan), full = freshUnit(plan, null, START_POWER);
    if (!sameKeys(unit, UNIT_KEYS) || typeof unit.here !== 'boolean' || (!unit.here && plan.wave === 0)) return false;
    if (!whole(unit.x, 0, W) || !finite(unit.y, -200, H) || !finite(unit.tilt, -90, 90)) return false;
    if (unit.here && (unit.x < Math.min(minX(body.size), halfOf(body)) || unit.x > W - Math.min(minX(body.size), halfOf(body)))) return false;
    if (!whole(unit.angle, 0, 180) || !whole(unit.power, 10, 100)) return false;
    if (!whole(unit.hp, 0, stats.hp) || unit.alive !== (unit.hp > 0) || (!unit.here && !unit.alive)) return false;
    if (!finite(unit.maxFuel, stats.fuel, 1e5) || !finite(unit.fuel, 0, unit.maxFuel)) return false;
    if (!sameKeys(unit.stock, Object.keys(full.stock)) || unit.stock[unit.ammo] === undefined) return false;
    if (unit.ammo === SECOND && unit.power > stats.weapon.maxPower) return false;
    for (const id of Object.keys(full.stock)) {
        const most = full.stock[id], left = unit.stock[id];
        // An emergency charge may exceed the supply of standard shells
        if (most === UNLIMITED ? left !== UNLIMITED : !whole(left, 0, id === 'standard' ? Math.max(1, most) : most)) return false;
    }
    if (!listOf(unit.skills, full.skills.length, (left, k) => whole(left, 0, full.skills[k])) || unit.skills.length !== full.skills.length) return false;
    if (unit.special !== '' && unit.stock[unit.special] === undefined) return false;
    if (![unit.shield, unit.guard, unit.aid].every(value => finite(value, 0, 1))) return false;
    if (unit.burn !== null && !(sameKeys(unit.burn, ['amount', 'left', 'by']) && whole(unit.burn.amount, 1, 10000)
        && whole(unit.burn.left, 1, 99) && whole(unit.burn.by, 0, count - 1))) return false;
    if (unit.stun !== null && !(sameKeys(unit.stun, ['ap']) && whole(unit.stun.ap, 0, 100))) return false;
    if (unit.lit !== null && !(sameKeys(unit.lit, ['left', 'turns', 'by', 'spread', 'preview']) && whole(unit.lit.left, 1, 100)
        && whole(unit.lit.turns, 1, 99) && whole(unit.lit.by, 0, count - 1) && finite(unit.lit.spread, 0, 10) && finite(unit.lit.preview, 0, 1))) return false;
    if (!whole(unit.open, 0, 1000) || !whole(unit.phase, 0, plan.boss ? plan.boss.phases.length : 0)) return false;
    if (!whole(unit.moved, 0, turn) || !whole(unit.hurtBy, -1, count - 1)) return false;
    return listOf(unit.past, PAST, shot => sameKeys(shot, ['turn', 'x', 'wind', 'angle', 'power', 'ammo', 'hitX', 'hitY', 'hurt'])
        && whole(shot.turn, 1, turn) && whole(shot.x, 0, W) && whole(shot.wind, -10, 10) && whole(shot.angle, 0, 180)
        && whole(shot.power, 10, 100) && unit.stock[shot.ammo] !== undefined && isPoint(shot.hitX) && isPoint(shot.hitY) && whole(shot.hurt, 0, COUNT));
}

function validDamage(entry, count) {
    return whole(entry.player, 0, count - 1) && whole(entry.amount, 1, 10000) && CAUSES.includes(entry.cause);
}

function validReport(report, plan, turn) {
    if (report === null) return true;
    const count = plan.length;
    if (!sameKeys(report, REPORT_KEYS) || !KINDS.includes(report.kind) || !whole(report.by, 0, count - 1) || !whole(report.turn, 1, turn)) return false;
    if (report.ammo === SECOND ? plan[report.by].stats.weapon === null : shellById(report.ammo) === null) return false;
    if (typeof report.skill !== 'string' || (report.skill !== '' && ABILITY_NEEDS[report.skill] === undefined)) return false;
    if (!whole(report.angle, 0, 180) || !whole(report.power, 10, 100) || typeof report.text !== 'string' || report.text.length > 4000) return false;
    if (report.changed !== null && !(Array.isArray(report.changed) && report.changed.length === 2
        && report.changed.every(value => whole(value, 0, N - 1)))) return false;
    return listOf(report.paths, 40, path => listOf(path, 2000, isPoint) && path.length % 2 === 0)
        && listOf(report.bursts, 40, burst => sameKeys(burst, ['x', 'y', 'kind', 'r']) && isPoint(burst.x) && isPoint(burst.y)
            && finite(burst.r, 0, 2000) && typeof burst.kind === 'string')
        && listOf(report.damage, 200, entry => sameKeys(entry, ['player', 'amount', 'cause', 'x', 'y']) && validDamage(entry, count)
            && isPoint(entry.x) && isPoint(entry.y))
        && listOf(report.moved, 40, move => sameKeys(move, ['player', 'fromX', 'fromY', 'x', 'y']) && whole(move.player, 0, count - 1)
            && isPoint(move.fromX) && isPoint(move.fromY) && isPoint(move.x) && isPoint(move.y))
        && listOf(report.effects, 200, effect => sameKeys(effect, ['player', 'kind', 'text']) && whole(effect.player, 0, count - 1)
            && typeof effect.kind === 'string' && typeof effect.text === 'string')
        && listOf(report.arrived, count, nr => whole(nr, 0, count - 1));
}

function validTally(tally) {
    const model = freshTally();
    if (!sameKeys(tally, Object.keys(model))) return false;
    for (const key of Object.keys(model)) {
        if (typeof model[key] === 'number' && !finite(tally[key], 0, COUNT)) return false;
        if (typeof model[key] === 'number' && key !== 'fuelUsed' && !Number.isInteger(tally[key])) return false;
    }
    return listOf(tally.kills, MAX_UNITS, id => typeof id === 'string') && isRecord(tally.shellsUsed)
        && Object.keys(tally.shellsUsed).every(id => shellById(id) !== null && whole(tally.shellsUsed[id], 1, COUNT))
        && isRecord(tally.shellHits) && Object.keys(tally.shellHits).every(id => whole(tally.shellHits[id], 1, tally.shellsUsed[id] || 0))
        && tally.hits <= tally.shots && tally.fighters <= MAX_UNITS && tally.builds <= tally.kills.length;
}

function validState(s, setup) {
    const plan = setup.units, count = plan.length;
    if (!sameKeys(s, STATE_KEYS) || s.setup !== null || !whole(s.seed, 0, 4294967295)) return false;
    if (!whole(s.turn, 1, COUNT) || !whole(s.round, 1, setup.turnLimit + 1)) return false;
    if (!Array.isArray(s.units) || s.units.length !== count || !s.units.every((unit, i) => validUnit(unit, plan[i], count, s.turn))) return false;
    if (!whole(s.active, 0, count - 1) || !acts(plan[s.active]) || !s.units[s.active].here) return false;
    if (s.phase === 'zug') {
        const own = plan.findIndex(unit => unit.own === true);
        if (s.result !== null || !s.units[s.active].alive || !s.units[own].alive || s.round > setup.turnLimit) return false;
    } else if (s.phase !== 'ende' || !sameKeys(s.result, ['won', 'reason', 'text']) || typeof s.result.won !== 'boolean'
        || !REASONS.includes(s.result.reason) || typeof s.result.text !== 'string') return false;
    if (!whole(s.ap, 0, 1000) || !finite(s.left, 0, 1e5) || !whole(s.shots, 0, 2) || !whole(s.seconds, 0, 1)) return false;
    if (!listOf(s.used, 12, kind => ABILITY_NEEDS[kind] !== undefined) || (s.shots > 1 && !s.used.includes('ueberladen')) || typeof s.scout !== 'boolean' || typeof s.jammed !== 'boolean') return false;
    const most = windOf(setup).most;
    if (!whole(s.wind, 0 - most, most)) return false;
    if (s.hazard !== null && !(sameKeys(s.hazard, ['kind', 'level', 'damage']) && ['lava', 'wasser'].includes(s.hazard.kind)
        && finite(s.hazard.level, 0, H) && finite(s.hazard.damage, 0, 100))) return false;
    if (!listOf(s.decor, 80, item => isRecord(item) && typeof item.kind === 'string'
        && finite(item.x, 0, W) && finite(item.y, 0, H) && finite(item.scale, 0, 10))) return false;
    if (!listOf(s.clouds, 12, cloud => sameKeys(cloud, ['x', 'y', 'r', 'left', 'by']) && finite(cloud.x, 0, W) && finite(cloud.y, -FAR, H)
        && finite(cloud.r, 1, 1000) && whole(cloud.left, 1, 99) && whole(cloud.by, 0, count - 1))) return false;
    const waves = plan.reduce((most, unit) => Math.max(most, unit.wave), 0);
    if (!whole(s.wave, 0, waves) || !whole(s.called, 0, waves) || !whole(s.told, 0, waves)) return false;
    if (s.units.some((unit, i) => unit.here && plan[i].wave > s.wave)) return false;
    if (!validReport(s.last, plan, s.turn) || !validReport(s.shot, plan, s.turn) || !validTally(s.tally)) return false;
    return listOf(s.log, LOG, entry => sameKeys(entry, ['round', 'turn', 'by', 'kind', 'text', 'damage']) && whole(entry.round, 1, s.round)
        && whole(entry.turn, 1, s.turn) && whole(entry.by, 0, count - 1) && KINDS.includes(entry.kind) && typeof entry.text === 'string'
        && listOf(entry.damage, 200, hit => sameKeys(hit, ['player', 'amount', 'cause']) && validDamage(hit, count)));
}

function validOrigin(origin) {
    return Array.isArray(origin) && origin.length === N && origin.every(tops => Array.isArray(tops)
        && tops.length > 0 && tops.length <= MAX_SECTIONS && tops.every(top => whole(top, 0, H)));
}

export function restoreBattle(payload) {
    if (typeof payload !== 'string') return null;
    let raw = null;
    try {
        raw = JSON.parse(payload);
    } catch (error) {
        return null;
    }
    if (!isRecord(raw) || raw.schema !== BATTLE_SCHEMA || !isRecord(raw.data)) return null;
    if (textHash(JSON.stringify(raw.data), HASH_START) !== raw.check) return null;
    const data = raw.data;
    if (!sameKeys(data, ['revision', 'origin', 'terrain', 'setup', 'state']) || !whole(data.revision, 1, COUNT)) return null;
    if (checkSetup(data.setup) !== '' || !validState(data.state, data.setup) || !validOrigin(data.origin)) return null;
    const terrain = restoreTerrain(data.terrain, landById(data.setup.land));
    if (terrain === null) return null;
    const state = data.state;
    state.setup = deepFreeze(data.setup);
    deepFreeze(state.last);
    deepFreeze(state.shot);
    return makeBattle(state, terrain, data.revision, data.origin);
}
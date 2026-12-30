// IRON WALL campaign: measures the computer opponents. For development, not part of the module.
//
//   node tools/eisenwall-ki.mjs stufen    [battles] [seed]   every level against the next
//   node tools/eisenwall-ki.mjs stile     [battles] [seed]   every style against "offensiv", same level
//   node tools/eisenwall-ki.mjs treffer   [battles] [seed]   hit rate per level and shot number
//   node tools/eisenwall-ki.mjs mensch    [battles] [seed]   novice and practised against every level
//   node tools/eisenwall-ki.mjs missionen [runs] [seed] [from] [to]   simulated humans in all missions
//   node tools/eisenwall-ki.mjs zeit      [battles] [seed]   computing time per job, chunk and turn
//
// Split long measurements by seed. The 95 % interval is given in square brackets.
//
// Two simulated humans play the player's side. They do not use ai.mjs: they estimate the
// power, see the impact and correct by hand.
//   neuling  estimates roughly, rarely drives, fires only standard, repairs late
//   geuebt   estimates well, corrects precisely, uses special projectiles and abilities, dodges after hits

import { createBattle } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/battle.mjs';
import { createBrain, orderFor, playTurn } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/ai.mjs';
import { vehicleById } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs';
import { startLoadout, statsOf } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs';
import { MISSIONS, buildSetup } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs';
import { shellById } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs';
import { LANDS, MORE_LANDS } from '../modules/ch.paperhub.panzerschlacht/rules/lands.mjs';
import { turretOf } from '../modules/ch.paperhub.panzerschlacht/rules/tanks.mjs';
import { GRAVITY, MUZZLE_SPEED } from '../modules/ch.paperhub.panzerschlacht/rules/ballistics.mjs';
import { random, hash } from '../modules/ch.paperhub.panzerschlacht/rules/det.mjs';

export const LEVEL_IDS = ['anfaenger', 'fortgeschritten', 'veteran', 'elite'];
export const STYLE_IDS = ['offensiv', 'defensiv', 'mobil', 'artillerie', 'stationaer'];
const FIELDS = LANDS.concat(MORE_LANDS).map(land => land.id);
const SKY = ['klar', 'wind', 'regen', 'nebel'];

// ---------------------------------------------------------------------------
// Line-up
// ---------------------------------------------------------------------------

const FIT = { neben: 'turmmg', schutz: ['abfangwerfer'], modul: ['werkzeugkran'] };
const PACK = { spreng: 2, abprall: 1, mehrfach: 1 };

function tank(side, type, brain, place) {
    const vehicle = vehicleById(type), loadout = Object.assign(startLoadout(vehicle), type === 'keiler' ? FIT : {});
    return {
        side: side, kind: 'panzer', name: side === 0 ? 'Links' : 'Rechts', look: { type: type, paint: 'oliv' }, own: side === 0 ? true : undefined,
        stats: statsOf(vehicle, loadout, [], PACK), shells: Object.assign({}, PACK), wave: 0, place: place, brain: side === 0 ? null : brain, boss: null
    };
}

/** Duel with identical tanks. Location, land and weather come from the seed. */
export function duel(seed, brain, type) {
    const r = random(hash(seed, 5, 5)), gap = 0.45 + 0.3 * r(), left = 0.08 + (0.84 - gap) * r();
    return createBattle({
        mission: 'messung', land: FIELDS[seed % FIELDS.length], weather: SKY[(seed >> 1) % SKY.length], seedField: hash(seed, 1, 1), turnLimit: 40,
        goal: { kind: 'vernichten' }, extras: [], units: [tank(0, type || 'keiler', null, left), tank(1, type || 'keiler', brain, left + gap)]
    }, hash(seed, 2, 2));
}

export function brainOf(level, style, traits) {
    return { level: level, style: style, traits: traits || [], error: 1 };
}

// ---------------------------------------------------------------------------
// Simulated humans
// ---------------------------------------------------------------------------

function clamp(value, low, high) {
    return Math.max(low, Math.min(high, Math.round(value)));
}

function normal(r) {
    return (r() + r() + r() + r() - 2) * 1.732;
}

/** Power of the parabola from the turret: dx far, up higher, 0 = impossible. */
function parabola(dx, up, raise, gravity) {
    const c = Math.cos(raise * Math.PI / 180), s = Math.sin(raise * Math.PI / 180), x = dx - 34 * c, room = x * s / c - (up - 34 * s);
    return x <= 4 || room <= 1 ? 0 : 100 * Math.sqrt(GRAVITY * gravity * x * x / (2 * c * c * room)) / MUZZLE_SPEED;
}

const PEOPLE = {
    neuling: { guess: 0.17, fix: 0.45, hand: 0.035, tilt: 2, clever: false },
    geuebt: { guess: 0.09, fix: 0.2, hand: 0.014, tilt: 0.8, clever: true }
};

export function person(kind, seed) {
    const skill = PEOPLE[kind], r = random(hash(seed, 77, 7)), memory = {};

    function pick(view) {
        const me = view.tanks[view.active], goal = view.goal, foes = view.tanks.filter(unit => unit.side !== me.side && unit.alive && !unit.incoming);
        const wanted = foes.filter(unit => goal.kind === 'zerstoeren' ? goal.targets.includes(unit.id) : goal.kind === 'boss' ? unit.boss !== null : unit.brain !== null);
        const fed = goal.kind === 'boss' ? foes.filter(unit => unit.type === 'generator') : [];
        const list = fed.length > 0 && skill.clever ? fed : wanted.length > 0 ? wanted : foes;
        return list.sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x) || a.id - b.id)[0];
    }

    function shell(view, foe, sure) {
        const stock = view.tanks[view.active].stock;
        if (!skill.clever || !sure) return stock.standard !== 0 ? 'standard' : Object.keys(stock).filter(id => stock[id] !== 0 && id !== 'neben' && !shellById(id).harmless)[0] || 'standard';
        const list = Object.keys(stock).filter(id => id !== 'neben' && stock[id] !== 0 && !shellById(id).harmless);
        // What the boss cannot stand, first
        const burns = foe.boss !== null && foe.boss.rules.some(rule => rule.kind === 'anfaellig' || rule.kind === 'kruste');
        const best = list.filter(id => burns && ['brand', 'energie', 'emp'].includes(id))[0];
        return best || list.sort((a, b) => shellById(b).direct + shellById(b).blast - shellById(a).direct - shellById(a).blast || (a < b ? -1 : 1))[0];
    }

    function shoot(battle, second) {
        const view = battle.view(), me = view.tanks[view.active], foe = pick(view);
        if (foe === undefined) return false;
        const seen = memory[foe.id] || (memory[foe.id] = { raise: skill.clever && foe.boss !== null ? 62 : 48 + 8 * r(), power: 0, x: 0, me: 0, short: 0 });
        const from = turretOf(me), side = foe.x > me.x ? 1 : -1, dx = Math.abs(foe.x - from.x), up = from.y - foe.y + 12;
        let power = parabola(dx, up, seen.raise, view.gravity) || 90, error = skill.guess, sure = false;
        if (seen.power > 0) {
            const was = parabola(seen.dx, seen.up, seen.raise, view.gravity);
            if (was > 0) {
                const change = Math.abs(power / was - 1);
                error = Math.min(error, skill.hand + skill.fix * change);
                power = seen.power * power / was;
                sure = change < 0.08;
            }
        }
        const id = second ? 'neben' : shell(view, foe, sure);
        if (!battle.load(id).ok) return false;
        const raise = clamp(seen.raise + normal(r) * skill.tilt, 1, 89);
        power = clamp(power * (1 + normal(r) * error), 10, battle.view().tanks[me.id].maxPower);
        battle.aim(side > 0 ? raise : 180 - raise);
        battle.charge(power);
        const answer = battle.fire(view.turn);
        if (!answer.ok) return false;
        const burst = answer.report.bursts[0], far = side * (burst.x - from.x);
        if (burst.kind === 'leer' || far < 40) {
            seen.power = 0;
            if (far < 40) seen.raise = Math.min(82, seen.raise + 9);
        } else {
            seen.power = power;
            seen.dx = far;
            seen.up = from.y - burst.y;
            seen.short = far < dx - 70 ? seen.short + 1 : 0;
            if (seen.short >= 2) {                     // an obstacle in the way: steeper
                seen.raise = Math.min(82, seen.raise + 9);
                seen.power = 0;
                seen.short = 0;
            }
        }
        return true;
    }

    function use(battle, kind) {
        const view = battle.view(), ability = view.tanks[view.active].abilities.filter(entry => entry.kind === kind)[0];
        return ability !== undefined && ability.ready && battle.useAbility(kind).ok;
    }

    return function turn(battle) {
        const start = battle.view(), nr = start.turn, on = () => battle.view().phase === 'zug' && battle.view().turn === nr;
        const me = () => battle.view().tanks[start.active];
        const hurt = start.log.some(entry => entry.round >= start.round - 1 && entry.damage.some(hit => hit.player === start.active));
        if (me().maxHp - me().hp >= (skill.clever ? 28 : 45) && me().hp < (skill.clever ? 0.7 : 0.5) * me().maxHp) use(battle, 'reparatur');
        if (!on()) return;
        if (skill.clever && me().burning > 1) use(battle, 'loeschen');
        if (on() && skill.clever) use(battle, 'zielhilfe');
        if (on()) shoot(battle, false);
        if (on() && skill.clever) {
            if (hurt) use(battle, 'schild');
            if (on()) use(battle, 'abfangen');
            if (on() && me().weapon !== null && me().weapon.ready) shoot(battle, true);
        }
        if (on() && (me().danger > 0 || (hurt && r() < (skill.clever ? 0.7 : 0.3)))) {
            const reach = battle.reachable(), x = reach.from + (reach.to - reach.from) * r(), trip = battle.forecast(x);
            if (trip !== null && trip.danger <= me().danger && trip.fall === 0) battle.drive(x);
        }
        if (on()) battle.endTurn(nr);
    };
}

// ---------------------------------------------------------------------------
// Playing and evaluating
// ---------------------------------------------------------------------------

/** left = brain or function for the player's side. watch(view, reports) sees every turn. */
export function playOut(battle, left, watch) {
    const brain = createBrain();
    while (battle.view().phase === 'zug') {
        const view = battle.view();
        let reports = [];
        if (view.tanks[view.active].own && typeof left === 'function') left(battle);
        else reports = playTurn(battle, brain, view.tanks[view.active].own ? left : null);
        if (watch) watch(view, reports);
    }
    return battle.view();
}

/** Hit rate with a 95 % Wilson interval. */
export function quota(won, games) {
    if (games === 0) return '-';
    const z = 1.96, p = won / games, base = 1 + z * z / games, middle = (p + z * z / (2 * games)) / base;
    const half = z * Math.sqrt(p * (1 - p) / games + z * z / (4 * games * games)) / base;
    return (100 * p).toFixed(1).padStart(5) + ' % [' + (100 * (middle - half)).toFixed(0) + ' to ' +(100 * (middle + half)).toFixed(0) + ']';
}

/** a against b, every field once with each side. -> wins of a, rounds, shots and hits of both */
function contest(a, b, games, seed) {
    const sum = { won: 0, open: 0, rounds: 0, shots: [0, 0], hits: [0, 0] };
    for (let g = 0; g < games; g += 1) {
        const swap = g % 2, sides = swap ? [b, a] : [a, b];
        const end = playOut(duel(1000 * seed + (g >> 1), sides[1]), sides[0], (view, reports) => {
            for (const report of reports) {
                if (report.kind !== 'schuss' || report.ammo === 'neben' || report.ammo === 'rauch' || report.ammo === 'leucht') continue;
                const who = report.by === swap ? 0 : 1;
                sum.shots[who] += 1;
                if (report.damage.some(hit => hit.player !== report.by)) sum.hits[who] += 1;
            }
        });
        if (end.result.reason === 'runden') sum.open += 1;
        else if (end.result.won === (swap === 0)) sum.won += 1;
        sum.rounds += end.round;
    }
    return sum;
}

function show(name, sum, games) {
    console.log(name.padEnd(34), 'wins', quota(sum.won, games - sum.open), ' rounds', (sum.rounds / games).toFixed(1), ' draws', sum.open,
        ' hits', (100 * sum.hits[0] / sum.shots[0]).toFixed(0) + ' % vs', (100 * sum.hits[1] / sum.shots[1]).toFixed(0) + ' %');
}

function measureLevels(games, seed) {
    for (let i = 1; i < LEVEL_IDS.length; i += 1) {
        show(LEVEL_IDS[i] + ' vs ' + LEVEL_IDS[i - 1], contest(brainOf(LEVEL_IDS[i], 'offensiv'), brainOf(LEVEL_IDS[i - 1], 'offensiv'), games, seed + i), games);
    }
}

function measureStyles(games, seed) {
    for (const style of STYLE_IDS.slice(1)) {
        show(style + ' vs offensiv (veteran)', contest(brainOf('veteran', style), brainOf('veteran', 'offensiv'), games, seed + STYLE_IDS.indexOf(style)), games);
    }
}

/** Every level against itself: hit rate by shot number. */
function measureHits(games, seed) {
    for (const level of LEVEL_IDS) {
        const shots = [], hits = [];
        let all = 0, good = 0, rounds = 0;
        for (let g = 0; g < games; g += 1) {
            const count = [0, 0];
            rounds += playOut(duel(1000 * seed + g, brainOf(level, STYLE_IDS[g % 5])), brainOf(level, STYLE_IDS[(g + 2) % 5]), (view, reports) => {
                for (const report of reports) {
                    if (report.kind !== 'schuss' || report.ammo === 'neben' || report.ammo === 'rauch' || report.ammo === 'leucht') continue;
                    const n = Math.min(7, count[report.by]), hit = report.damage.some(entry => entry.player !== report.by) ? 1 : 0;
                    count[report.by] += 1;
                    shots[n] = (shots[n] || 0) + 1;
                    hits[n] = (hits[n] || 0) + hit;
                    all += 1;
                    good += hit;
                }
            }).round;
        }
        console.log(level.padEnd(16), 'total', quota(good, all), ' shot 1 to 8+:', shots.map((n, i) => (100 * hits[i] / n).toFixed(0)).join(' '), ' rounds', (rounds / games).toFixed(1));
    }
}

function measurePeople(games, seed) {
    for (const kind of ['neuling', 'geuebt']) {
        for (const level of LEVEL_IDS) {
            let won = 0, rounds = 0, left = 0;
            for (let g = 0; g < games; g += 1) {
                const s = 1000 * seed + g, end = playOut(duel(s, brainOf(level, STYLE_IDS[g % 5])), person(kind, s));
                if (end.result.won) {
                    won += 1;
                    left += end.tally.hpLeft / end.tally.hpMax;
                }
                rounds += end.round;
            }
            console.log((kind + ' vs ' + level).padEnd(28), 'wins', quota(won, games), ' rounds', (rounds / games).toFixed(1), ' HP left', (100 * left / Math.max(1, won)).toFixed(0) + ' %');
        }
    }
}

function measureMissions(runs, seed) {
    const wins = {};
    for (const entry of MISSIONS) wins[entry.id] = { tries: 1, wins: 1, stars: 3, extras: [true, true, true] };
    const from = Number(process.argv[5]) || 0, to = Number(process.argv[6]) || MISSIONS.length;
    // The tank grows roughly with the campaign: Keiler, better equipped Keiler, from level 7 Hirsch. Without skills
    const gear = tier => tier <= 2 ? {} : tier <= 5 ? Object.assign({}, FIT, { ziel: 'periskop' }) : Object.assign({}, FIT, { ziel: 'schnittbild', panzerung: 'stahlplatten', motor: 'renndiesel' });
    for (const mission of MISSIONS.slice(from, to)) {
        const type = mission.tier >= 7 ? 'hirsch' : 'keiler', vehicle = vehicleById(type);
        const line = [];
        for (const kind of ['neuling', 'geuebt']) {
            let won = 0, rounds = 0, played = 0;
            for (let g = 0; g < runs; g += 1) {
                const shells = mission.tier <= 2 ? { spreng: 2 } : { spreng: 3, brand: 2 };
                const profile = {
                    name: 'Probe', emblem: 'baer', seed: hash(seed, g, 3), difficulty: 'soldat', ng: 0, xp: 0, perks: [], active: 1, shells: { spreng: 9, brand: 9 },
                    missions: Object.assign({}, wins, { [mission.id]: { tries: g, wins: 0, stars: 0, extras: [false, false, false] } }), settled: 0, cup: null,
                    vehicles: [{ uid: 1, type: type, name: vehicle.name, hp: 1, loadout: Object.assign(startLoadout(vehicle), gear(mission.tier)), paint: 'oliv', camo: 'keine', tint: 'blau', shells: shells }]
                };
                const made = buildSetup(profile, mission.id, {});
                if (!made.ok) throw new Error(mission.id + ': ' + made.reason);
                const end = playOut(createBattle(made.setup, hash(seed, g, 9)), person(kind, 1000 * seed + g));
                played += 1;
                if (end.result.won) won += 1;
                rounds += end.round;
            }
            line.push(kind + ' ' + String(won).padStart(2) + '/' + played + ' in ' + (rounds / played).toFixed(0) + ' rounds');
        }
        console.log(String(mission.number).padStart(2), mission.id.padEnd(18), 'tier', String(mission.tier).padStart(2), mission.type.padEnd(12), line.join('   '));
    }
}

/** Computing time. now() returns milliseconds, tasks = jobs per chunk. Also runs in Qt. */
export function clock(games, seed, tasks, now) {
    const steps = [], turns = [], begins = [], brain = createBrain();
    const units = [];
    for (let g = 0; g < games; g += 1) {
        const mind = brainOf(LEVEL_IDS[1 + g % 3], STYLE_IDS[g % 5]), battle = duel(1000 * seed + g, mind);
        for (let t = 0; t < 12 && battle.view().phase === 'zug'; t += 1) {
            const turn = battle.view().turn, refused = [];
            let sum = 0;
            for (let n = 0; n < 14 && battle.view().phase === 'zug' && battle.view().turn === turn; n += 1) {
                const order = orderFor(battle.view(), battle.terrain(), refused, mind);
                let start = now();
                brain.begin(order);
                begins.push(now() - start);
                sum += now() - start;
                let answer = { done: false };
                while (!answer.done) {
                    start = now();
                    answer = brain.step(tasks);
                    steps.push(now() - start);
                    sum += now() - start;
                }
                for (const move of answer.moves) {
                    if (!battle[move.act](move.value).ok) {
                        refused.push(move.act === 'useAbility' || move.act === 'load' ? move.value : move.act);
                        break;
                    }
                }
            }
            turns.push(sum);
            units.push(mind.level);
        }
    }
    const line = (name, list) => {
        list.sort((a, b) => a - b);
        const mean = list.reduce((a, b) => a + b, 0) / list.length;
        return name + ' mean ' + mean.toFixed(1) + ', 95 % ' + list[Math.floor(0.95 * list.length)].toFixed(1) + ', max ' + list[list.length - 1].toFixed(1) + ' ms (' + list.length + ')';
    };
    return [line('Begin', begins), line('Step', steps), line('Turn', turns)].join('\n');
}

// There is no process in Qt: only clock() is used there.
if (typeof process !== 'undefined' && process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('eisenwall-ki.mjs')) {
    const count = fallback => Number(process.argv[3]) || fallback, base = Number(process.argv[4]) || 1;
    const jobs = {
        stufen: () => measureLevels(count(40), base), stile: () => measureStyles(count(40), base), treffer: () => measureHits(count(30), base),
        mensch: () => measurePeople(count(30), base), missionen: () => measureMissions(count(4), base),
        zeit: () => console.log(clock(count(15), base, 4, () => performance.now()))
    };
    const job = jobs[process.argv[2]];
    if (job === undefined) console.log('Usage: eisenwall-ki.mjs ' + Object.keys(jobs).join('|') + ' [count] [seed]');
    else {
        const begin = performance.now();
        job();
        console.log('Time', ((performance.now() - begin) / 1000).toFixed(1), 's');
    }
}

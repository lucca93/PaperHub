// IRON WALL: balance measurement for development, not part of the module.
//
//   node tools/eisenwall-balance.mjs start    [games] [seed]    first-move advantage and duration per land
//   node tools/eisenwall-balance.mjs panzer   [games] [seed]    every tank type against every other
//   node tools/eisenwall-balance.mjs munition [layouts] [seed]  mean damage per ammunition
//   node tools/eisenwall-balance.mjs strategie [games] [seed]   preferred ammunition against mixed
//   node tools/eisenwall-balance.mjs flug                       ranges and wind drift
//
// After every rate comes the 95 % interval. Two values only differ if the intervals
// do not overlap: 100 games give about ±10 points, 800 games ±3.5, 3000 games ±1.8.
//
// Computer players:
//   einschiessen  like two humans: estimates the first power from distance and height, sees the impact
//                 and corrects afterwards. Knows neither terrain nor wind exactly. Measures the first-move advantage.
//   sorgfaeltig   knows the ideal setting from a search and misses it at random, the error
//                 gets smaller with every shot. Plans with ammunition, shield and repair.
//   einfach       like sorgfaeltig, but mostly fires standard and dodges more often.
//   nur-<kennung> like sorgfaeltig, uses up this ammunition first.

import { createMatch } from '../modules/ch.paperhub.panzerschlacht/rules/match.mjs';
import { LANDS, landById } from '../modules/ch.paperhub.panzerschlacht/rules/lands.mjs';
import { createTerrain } from '../modules/ch.paperhub.panzerschlacht/rules/terrain.mjs';
import { TANKS, BARREL, tankById, shapeDistance, turretOf } from '../modules/ch.paperhub.panzerschlacht/rules/tanks.mjs';
import { AMMO, ammoById } from '../modules/ch.paperhub.panzerschlacht/rules/arsenal.mjs';
import { makeWorld, shoot, rawDamage, GRAVITY, MUZZLE_SPEED } from '../modules/ch.paperhub.panzerschlacht/rules/ballistics.mjs';
import { random, hash } from '../modules/ch.paperhub.panzerschlacht/rules/det.mjs';

const ELEVATIONS = [48, 56, 64, 40, 72, 79, 32, 85];

function normal(r) {
    return r() + r() + r() + r() + r() + r() - 3;    // spread about 0.71
}

function clamp(value, low, high) {
    return Math.max(low, Math.min(high, Math.round(value)));
}

function worldOf(match) {
    const view = match.view(), land = landById(view.land);
    return makeWorld(createTerrain(match.terrain().columns, land), view.tanks, land.gravity, view.wind);
}

function toAngle(view, elevation) {
    const me = view.active;
    return view.tanks[1 - me].x > view.tanks[me].x ? elevation : 180 - elevation;
}

/** Value of a shot: expected damage to the opponent minus own damage, otherwise negative distance. */
function value(world, view, ammo, angle, power, reach) {
    const me = view.active;
    const flight = shoot(world, me, ammo, angle, power);
    const found = rawDamage(world.shapes, flight.bursts, ammo, reach);
    const gain = found.direct[1 - me] + found.blast[1 - me] - 1.2 * (found.direct[me] + found.blast[me]);
    if (gain !== 0) return gain;
    let near = 9999;
    for (const burst of flight.bursts) {
        near = Math.min(near, burst.lost ? 2000 : shapeDistance(world.shapes[1 - me], burst.x, burst.y));
    }
    return 0 - near;
}

/** Best setting for standard, prefers the last used elevation. */
function search(world, view, preferred, ammo) {
    const low = view.gravity < 0.7 ? 14 : 24, high = view.gravity < 0.7 ? 74 : 100;
    let best = null;
    for (const elevation of [preferred].concat(ELEVATIONS)) {
        const angle = toAngle(view, elevation);
        let peak = null;
        for (let power = low; power <= high; power += 3) {
            const score = value(world, view, ammo, angle, power, 1);
            if (peak === null || score > peak.score) peak = { score, power, elevation, angle };
        }
        for (const power of [peak.power - 2, peak.power - 1, peak.power + 1, peak.power + 2]) {
            if (power < 10 || power > 100) continue;
            const score = value(world, view, ammo, angle, power, 1);
            if (score > peak.score) peak = { score, power, elevation, angle };
        }
        if (best === null || peak.score > best.score) best = peak;
        if (best.score >= ammo.direct) break;
    }
    return best;
}

function spreadOf(doubt) {
    return { power: 0.04 + 0.06 * doubt, angle: 0.7 + 1.5 * doubt };
}

function miss(r, best, doubt) {
    const spread = spreadOf(doubt);
    return {
        angle: clamp(best.angle + normal(r) * spread.angle, 0, 180),
        power: clamp(best.power * (1 + normal(r) * spread.power), 10, 100)
    };
}

/** Expected damage of an ammunition when aiming with the usual error. */
function expected(r, world, view, ammo, best, doubt, samples) {
    const reach = tankById(view.tanks[view.active].type).bonus.blast;
    let sum = 0;
    for (let i = 0; i < samples; i += 1) {
        const shot = miss(r, best, doubt);
        sum += Math.max(0, value(world, view, ammo, shot.angle, shot.power, reach));
    }
    return sum / samples;
}

/** Power at which the parabola from the turret passes dx ahead and up higher, 0 = impossible. */
function parabola(dx, up, raise, gravity) {
    const c = Math.cos(raise * Math.PI / 180), s = Math.sin(raise * Math.PI / 180);
    const x = dx - BARREL * c, room = x * s / c - (up - BARREL * s);
    if (x <= 4 || room <= 1) return 0;
    return 100 * Math.sqrt(GRAVITY * gravity * x * x / (2 * c * c * room)) / MUZZLE_SPEED;
}

/** Aims without aids: estimate, look at the impact, correct. skill 0 unpractised to 1 practised. */
function gunner(r, skill) {
    const memory = { raise: r.pick([50, 55, 60, 65]), last: null, short: 0 };
    return {
        aim(view) {
            const own = view.tanks[view.active], foe = view.tanks[1 - view.active], from = turretOf(own);
            const side = foe.x > own.x ? 1 : -1, dx = Math.abs(foe.x - from.x), up = from.y - foe.y + 12;
            let power = parabola(dx, up, memory.raise, view.gravity), error = 0.2 - 0.12 * skill, close = false;
            const last = memory.last, seen = last === null ? 0 : parabola(last.dx, last.up, memory.raise, view.gravity);
            if (seen > 0 && power > 0) {
                const change = Math.log(power / seen);
                error = Math.min(error, 0.012 + 0.03 * (1 - skill) + Math.abs(change) * (0.6 - 0.35 * skill));
                power = last.power * power / seen;
                close = Math.abs(change) < 0.07;
            }
            const angle = clamp(memory.raise + normal(r) * (1.6 - skill), 1, 89);
            return { side, dx, from, close, angle: side > 0 ? angle : 180 - angle, power: clamp((power || 90) * (1 + normal(r) * 1.4 * error), 10, 100) };
        },
        see(shot, burst) {
            const dx = shot.side * (burst.x - shot.from.x);
            memory.last = burst.lost || burst.kind === 'leer' || dx < 40 ? null : { dx, up: shot.from.y - burst.y, power: shot.power };
            memory.short = dx < shot.dx - 60 ? memory.short + 1 : 0;
            if (dx < 60 || memory.short >= 2) {             // an obstacle in the way: steeper
                memory.raise = Math.min(84, memory.raise + 9);
                memory.short = 0;
            }
        }
    };
}

function player(style, r) {
    const memory = { doubt: 1, elevation: ELEVATIONS[Math.floor(r() * 3)] };
    const eye = style === 'einschiessen' ? gunner(r, r()) : null;

    function maybeSkill(match) {
        const view = match.view(), me = view.tanks[view.active];
        if (!view.wish.skills || view.skillUsed) return;
        const hurt = view.last !== null && view.last.damage.some(entry => entry.player === view.active);
        if (me.skills.schild > 0 && r() < (hurt ? 0.6 : 0.15)) match.useSkill('schild');
        else if (me.skills.reparatur > 0 && me.maxHp - me.hp >= 28 && r() < 0.35) match.useSkill('reparatur');
        else if (me.skills.verlegung > 0 && hurt && r() < 0.08) match.useSkill('verlegung');
        else if (me.skills.verstaerkung > 0 && hurt && r() < 0.08) match.useSkill('verstaerkung');
    }

    function maybeDrive(match) {
        const view = match.view(), me = view.tanks[view.active];
        const hurt = view.last !== null && view.last.damage.some(entry => entry.player === view.active);
        if (r() >= (hurt ? 0.45 : 0.08) * (style === 'einfach' ? 1.2 : 1)) return;
        const reach = match.reachable();
        const target = r() * (reach.to - reach.from) + reach.from;
        if (Math.abs(target - me.x) > 12) match.drive(target);
    }

    function pick(world, view, best) {
        const me = view.tanks[view.active];
        if (style.startsWith('nur-')) {
            const wanted = style.slice(4);
            return me.stock[wanted] !== 0 ? wanted : 'standard';
        }
        if (style === 'einfach' && r() < 0.5) return me.stock.standard !== 0 ? 'standard' : me.ammo;
        let top = me.ammo, most = -1;
        for (const ammo of AMMO) {
            if (me.stock[ammo.id] === 0 || ammo.harmless) continue;
            const gain = expected(r, world, view, ammo, best, memory.doubt, 4) * (ammo.id === 'standard' ? 1 : 0.95);
            if (gain > most) {
                most = gain;
                top = ammo.id;
            }
        }
        return top;
    }

    return {
        moved(distance) {
            memory.doubt = Math.min(1, memory.doubt + distance / 110);
        },
        turn(match) {
            const turn = match.view().turn;
            maybeSkill(match);
            if (match.view().turn !== turn || match.view().phase !== 'zug') return;
            maybeDrive(match);
            const view = match.view();
            if (view.phase !== 'zug' || view.turn !== turn) return;
            if (eye !== null) {
                const shot = eye.aim(view), own = view.tanks[view.active];
                const special = AMMO.filter(ammo => !ammo.harmless && ammo.id !== 'standard' && own.stock[ammo.id] !== 0);
                match.load(shot.close && special.length > 0 && r() < 0.7 ? r.pick(special).id : own.stock.standard !== 0 ? 'standard' : own.ammo);
                match.aim(shot.angle);
                match.charge(shot.power);
                const answer = match.fire(turn);
                if (!answer.ok) throw new Error('Shot rejected: ' + answer.reason);
                eye.see(shot, answer.report.bursts[0]);
                return;
            }
            const world = worldOf(match);
            const best = search(world, view, memory.elevation, ammoById('standard'));
            memory.elevation = best.elevation;
            const ammo = pick(world, view, best);
            match.load(ammo);
            const shot = miss(r, best, memory.doubt);
            match.aim(shot.angle);
            match.charge(shot.power);
            const done = match.fire(turn);
            if (!done.ok) throw new Error('Shot rejected: ' + done.reason);
            memory.doubt *= 0.62;
        }
    };
}

export function playRound(wish, seed, styles) {
    const match = createMatch(Object.assign({ rounds: 1 }, wish), seed);
    const r = random(hash(seed, 77, 5));
    const people = styles.map(style => player(style, r));
    const starter = match.view().active;
    const start = match.view();
    for (let n = 0; n < 400 && match.view().phase !== 'ende'; n += 1) {
        if (match.view().phase === 'runde') {
            match.nextRound();
            continue;
        }
        const before = match.view();
        people[before.active].turn(match);
        const after = match.view();
        for (const i of [0, 1]) {
            const distance = Math.abs(after.tanks[i].x - before.tanks[i].x);
            if (distance > 0) for (const person of people) person.moved(distance);
        }
    }
    const end = match.view();
    if (end.phase !== 'ende') throw new Error('The match does not end, seed ' + seed);
    return { winner: end.result.winner, starter, turns: end.turn - start.turn, stats: end.stats, land: end.land,
        reason: end.result.reason };
}

function percent(a, b) {
    return b === 0 ? '-' : (100 * a / b).toFixed(1) + ' %';
}

/** Rate with a 95 % Wilson interval, usable even with few games. */
export function quota(won, games) {
    if (games === 0) return '-';
    const z = 1.96, p = won / games, base = 1 + z * z / games;
    const middle = (p + z * z / (2 * games)) / base;
    const half = z * Math.sqrt(p * (1 - p) / games + z * z / (4 * games * games)) / base;
    return (100 * p).toFixed(1).padStart(5) + ' % [' + (100 * (middle - half)).toFixed(1) + ' to ' +(100 * (middle + half)).toFixed(1) + ']';
}

/** Every land and every measurement has its own matches, otherwise all vary together and the interval misleads. */
function gameSeed(seed, group, game) {
    return hash(seed, group, 1000 + game);
}

function measureStart(games, seed) {
    let first = 0, total = 0, shots = 0, hits = 0, decided = 0;
    for (const land of LANDS) {
        let won = 0, turns = 0, own = 0, landHits = 0, landShots = 0, left = 0;
        for (let g = 0; g < games; g += 1) {
            const type = TANKS[(g >> 1) % 4].id;        // on every terrain each side starts once
            const game = playRound({ land: land.id, first: g % 2, wind: 1 + g % 3, tanks: [type, type] },
                gameSeed(seed, LANDS.indexOf(land), g >> 1), ['einschiessen', 'einschiessen']);
            if (game.winner === game.starter) won += 1;
            if (game.winner === 0) left += 1;
            turns += game.turns;
            if (game.reason === 'punkte') decided += 1;
            for (const stats of game.stats) {
                own += stats.damage;
                landHits += stats.hits;
                landShots += stats.shots;
            }
        }
        console.log(land.id.padEnd(8), 'starter wins', quota(won, games), ' left', quota(left, games),
            ' shots per side', (landShots / games / 2).toFixed(1).padStart(5), ' turns', (turns / games).toFixed(1),
            ' hits', percent(landHits, landShots), ' damage per hit', (own / landHits).toFixed(1));
        first += won;
        total += games;
        shots += landShots;
        hits += landHits;
    }
    console.log('total    starter wins', quota(first, total), ' shots per side', (shots / total / 2).toFixed(1),
        ' hits', percent(hits, shots), ' decided on points', decided, 'of', total);
}

function measureTanks(games, seed) {
    for (let a = 0; a < TANKS.length; a += 1) {
        for (let b = a + 1; b < TANKS.length; b += 1) {
            let won = 0, shots = 0;
            for (let g = 0; g < games; g += 1) {
                const swap = g % 2 === 1;     // side, starter and land vary independently
                const types = swap ? [TANKS[b].id, TANKS[a].id] : [TANKS[a].id, TANKS[b].id];
                const game = playRound({ land: LANDS[Math.floor(g / 4) % 8].id, first: Math.floor(g / 2) % 2, wind: 2, tanks: types },
                    gameSeed(seed, 100 + 10 * a + b, g >> 2), ['sorgfaeltig', 'sorgfaeltig']);
                if (game.winner === (swap ? 1 : 0)) won += 1;
                shots += game.stats[0].shots + game.stats[1].shots;
            }
            console.log((TANKS[a].name + ' vs ' + TANKS[b].name).padEnd(22), quota(won, games),
                ' shots per side', (shots / games / 2).toFixed(1));
        }
    }
}

function measureAmmo(cases, seed) {
    for (const doubt of [1, 0.35]) {
        const table = {};
        for (const ammo of AMMO) table[ammo.id] = { sum: 0, best: 0, lands: {} };
        for (const land of LANDS) {
            for (let c = 0; c < cases; c += 1) {
                const match = createMatch({ land: land.id, rounds: 1, wind: 2, first: c % 2 }, gameSeed(seed, 200 + LANDS.indexOf(land), c));
                const r = random(hash(seed, c, 9));
                // Two random shots as a backstory so that the terrain is not always fresh.
                for (let n = 0; n < 2 * (c % 3); n += 1) {
                    const view = match.view();
                    if (view.phase !== 'zug') break;
                    match.aim(toAngle(view, 40 + Math.floor(r() * 40)));
                    match.charge(50 + Math.floor(r() * 40));
                    match.fire(view.turn);
                }
                const view = match.view();
                if (view.phase !== 'zug') continue;
                const world = worldOf(match);
                const best = search(world, view, ELEVATIONS[c % 3], ammoById('standard'));
                const gains = {};
                let top = 'standard';
                for (const ammo of AMMO) {
                    if (ammo.harmless) continue;
                    gains[ammo.id] = expected(random(hash(seed, c, 3)), world, view, ammo, best, doubt, 24);
                    if (gains[ammo.id] > gains[top]) top = ammo.id;
                    table[ammo.id].sum += gains[ammo.id];
                    table[ammo.id].lands[land.id] = (table[ammo.id].lands[land.id] || 0) + gains[ammo.id] / cases;
                }
                table[top].best += 1;
            }
        }
        console.log(doubt === 1 ? 'first shot' : 'zeroed in');
        for (const ammo of AMMO) {
            if (ammo.harmless) continue;
            const row = table[ammo.id];
            console.log(' ', ammo.id.padEnd(9), 'damage per shot', (row.sum / cases / LANDS.length).toFixed(1).padStart(5),
                ' best in', percent(row.best, cases * LANDS.length).padStart(7), ' ',
                LANDS.map(land => land.id.slice(0, 3) + ' ' + row.lands[land.id].toFixed(0)).join('  '));
        }
    }
}

function measureStyles(games, seed) {
    for (const ammo of AMMO) {
        if (ammo.harmless) continue;
        let won = 0;
        for (let g = 0; g < games; g += 1) {
            const swap = g % 2 === 1, styles = ['nur-' + ammo.id, 'sorgfaeltig'];
            if (swap) styles.reverse();
            const game = playRound({ land: LANDS[Math.floor(g / 4) % 8].id, first: Math.floor(g / 2) % 2, wind: 2 },
                gameSeed(seed, 300 + AMMO.indexOf(ammo), g >> 2), styles);
            if (game.winner === (swap ? 1 : 0)) won += 1;
        }
        console.log(('first ' + ammo.id + ', then standard').padEnd(32), 'vs mixed', quota(won, games));
    }
}

function measureFlight() {
    const columns = [];
    for (let i = 0; i < 540; i += 1) columns.push([[400, 500, 1], [500, 520, 7]]);
    const flat = createTerrain(columns, landById('huegel'));
    const range = (angle, power, wind, x) => {
        const world = makeWorld(flat, [{ x: x, y: 400, tilt: 0 }], 1, wind);
        const burst = shoot(world, 0, ammoById('standard'), angle, power).bursts[0];
        return burst.lost ? Infinity : Math.abs(burst.x - x);
    };
    for (const power of [40, 50, 60, 70, 80, 85]) {
        const line = [45, 60, 75].map(angle => {
            const still = range(angle, power, 0, 100);
            const along = range(angle, power, 10, 100), against = range(angle, power, -10, 100);
            return angle + ' deg: ' + still.toFixed(0).padStart(4) + '  wind +10 ' + percent(along - still, still) + '  -10 ' + percent(against - still, still);
        });
        console.log('power', power, ' ', line.join('   '));
    }
}

const jobs = {
    start: () => measureStart(count(100), base()), panzer: () => measureTanks(count(160), base()),
    munition: () => measureAmmo(count(40), base()), strategie: () => measureStyles(count(160), base()), flug: measureFlight
};
const count = fallback => Number(process.argv[3]) || fallback;
const base = () => Number(process.argv[4]) || 1;
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('eisenwall-balance.mjs')) {
    const job = jobs[process.argv[2]];
    if (job === undefined) console.log('Usage: eisenwall-balance.mjs ' + Object.keys(jobs).join('|') + ' [count] [seed]');
    else {
        const begin = performance.now();
        job();
        console.log('Time', ((performance.now() - begin) / 1000).toFixed(1), 's');
    }
}

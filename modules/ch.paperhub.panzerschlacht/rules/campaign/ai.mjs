// IRON WALL campaign: the computer opponents.
//
//   LEVELS                     skill per level, all numbers in one place
//   STYLES                     preferences per playing style
//   orderFor(view, terrain, refused, brain)
//                              order from battle.view() and battle.terrain(), pure JSON. The computer opponent
//                              learns nothing more. refused = actions rejected in this turn, see PROCEDURE,
//                              brain replaces the unit's brain (only for measurements)
//   createBrain()              -> { begin(order), step(tasks) -> { done, moves } }
//   plainMoves(order)          substitute without a search, in case no answer arrives
//   playTurn(battle, brain, own)   plays the whole turn of the unit to move without pause, for measurements and tests
//
// PROCEDURE. moves is a list { act, value }, executed as battle[act](value), one after the other:
//   drive x · useAbility kind · load id · aim degrees · charge power · fire turn · endTurn turn
// An answer contains only ONE step of the turn: one drive, one ability, one shot or the end of the turn.
// If the same unit is still to move in the same turn afterwards, the next order comes. That way the opponent sees,
// like a human, what its last action did. If the battle rejects something, the rest of the list is dropped, and act
// belongs in refused, for useAbility and load value instead.
// After MOST_STEPS orders in one turn the UI ends it with endTurn. playTurn() is the model.
//
// MEMORY. The brain remembers nothing between two orders. Everything an opponent knows about its last
// shots is in tanks[].past and tanks[].moved and therefore in the save. Same order, same
// answer: an interrupted turn continues exactly the same way after loading.
//
// HONESTY. Wind, terrain, scatter and supplies are visible to both sides. Nobody knows the randomness of the next
// shot. The levels differ only in the aiming error and in the quality of the decision.
//
// RANGING IN. The aiming error starts per target at aim (share of the power) and tilt (degrees). Every own shot
// near the target reduces it by the factor learn, at most down to least. If the target moves, the opponent
// itself moves or the wind turns, it grows again by the share slip. Preview helps it too.
//
// MEASURED with tools/eisenwall-ki.mjs, seed 11, the 95 % interval in parentheses. Duel with identical tanks
// (Keiler), countries and weather mixed. "Novice" and "Practised" are simulated humans, not real ones.
//   Hits per shot           Beginner 21 % (19 to 23), Advanced 35 % (32 to 38), Veteran 52 % (48 to 55),
//                           Elite 62 % (58 to 66), 40 battles each against itself
//   after shot 1 / 3 / 5    Beginner 15 / 20 / 25, Advanced 25 / 30 / 38, Veteran 39 / 53 / 64, Elite 46 / 79 / 76 %
//   Rounds until the end    Beginner 26, Advanced 16, Veteran 11, Elite 8
//   Level against level     Advanced beats Beginner at 72 % (61 to 81), Veteran beats Advanced at 75 %
//                           (65 to 83), Elite beats Veteran at 83 % (73 to 89), 80 battles each
//   Novice wins against     Beginner 71 % (61 to 79), Advanced 35 %, Veteran 12 %, Elite 5 %, 100 each
//   Practised wins against  Beginner 97 %, Advanced 91 %, Veteran 85 %, Elite 59 % (49 to 68), 100 each
//   Style vs. offensive     defensive 48 %, mobile 53 %, artillery 57 %, stationary 41 % (32 to 51), veterans, 100 each
//   Compute time in Qt, PC  slice of 2 tasks on average 0.8 ms, 99.5 % under 12 ms, occasionally up to 22 ms,
//                           whole turn on average 17 to 20 ms, at most 76 ms. Not measured on the tablet.

import { random, hash, sin, cos } from '../det.mjs';
import { W, WALL, CRATER, createTerrain } from '../terrain.mjs';
import { landById } from '../lands.mjs';
import { TANK_GAP, HULL_HALF, shapeOf, inShape, shapeDistance, poseAt, driveTank, settleTank } from '../tanks.mjs';
import { makeWorld, shoot, MUZZLE_SPEED } from '../ballistics.mjs';
import { SHELLS, shellById } from './shells.mjs';
import { componentById } from './components.mjs';
import { weatherById, gripFor } from './weather.mjs';

export const MOST_STEPS = 14;

// noise    error when weighing up, elevations = barrel angles checked per target, refine = of those computed exactly
// stops    positions checked, wind = share of the wind it accounts for without ranging in
// care     prudence: from 1 abilities according to the situation, from 2 cover, from 3 it evades opponents ranged in
export const LEVELS = Object.freeze({
    anfaenger: Object.freeze({ aim: 0.33, tilt: 6, learn: 0.85, least: 0.5, slip: 0.8, wind: 0.3, noise: 0.5, elevations: 3, refine: 1, stops: 2, targets: 1, care: 0 }),
    fortgeschritten: Object.freeze({ aim: 0.21, tilt: 3.6, learn: 0.76, least: 0.42, slip: 0.65, wind: 0.7, noise: 0.25, elevations: 5, refine: 1, stops: 4, targets: 2, care: 1 }),
    veteran: Object.freeze({ aim: 0.16, tilt: 2.6, learn: 0.7, least: 0.36, slip: 0.55, wind: 0.9, noise: 0.1, elevations: 8, refine: 2, stops: 6, targets: 3, care: 2 }),
    elite: Object.freeze({ aim: 0.12, tilt: 1.9, learn: 0.64, least: 0.32, slip: 0.45, wind: 1, noise: 0.03, elevations: 11, refine: 2, stops: 6, targets: 3, care: 3 })
});

// attack, cover, dodge   weight of the shooting opportunity, the cover and the evasion for a position
// near, far              desired distance to the target, far 0 = any distance
// stay                   this much better another position has to be
// guard                  factor on everything that protects
// hand, settle           factor on the aiming error, and how much own driving disturbs ranging in:
//                        those who stand still aim more calmly, those who drive all the time are used to it
export const STYLES = Object.freeze({
    offensiv: Object.freeze({ attack: 1, cover: 3, dodge: 5, near: 0, far: 300, stay: 3, guard: 0.8, hand: 1.08, settle: 1 }),
    defensiv: Object.freeze({ attack: 0.8, cover: 12, dodge: 6, near: 250, far: 0, stay: 4, guard: 1.4, hand: 0.9, settle: 1 }),
    mobil: Object.freeze({ attack: 0.9, cover: 5, dodge: 13, near: 180, far: 600, stay: -3, guard: 1, hand: 0.92, settle: 0.3 }),
    artillerie: Object.freeze({ attack: 0.8, cover: 6, dodge: 5, near: 420, far: 0, stay: 5, guard: 1, hand: 0.78, settle: 1 }),
    stationaer: Object.freeze({ attack: 1, cover: 0, dodge: 0, near: 0, far: 0, stay: 8, guard: 1, hand: 0.86, settle: 1 })
});

// Order in which the barrel angles are checked. Whoever checks fewer only knows the usual ones.
const RAISES = Object.freeze([48, 58, 39, 67, 30, 74, 53, 23, 79, 63, 34, 84]);
const HIGH_RAISES = Object.freeze([66, 58, 73, 50, 79, 62, 42, 70, 54, 34, 83, 26]);
const QUICK_RAISES = Object.freeze([45, 60, 72]);
const INCOMING = Object.freeze([38, 52, 66]);

// sample points for the expected damage: deviation in standard deviations and weight
const NODES = Object.freeze([[0, 0.3], [-0.7, 0.23], [0.7, 0.23], [-1.5, 0.12], [1.5, 0.12]]);
const FEW_NODES = Object.freeze([[0, 0.4], [-1, 0.3], [1, 0.3]]);

const PLAIN = shellById('standard');

const SHOT_COST = 2;
const FLY_STEP = 6;             // sampling near the ground, then refined to under 1 unit
const SKY_STEP = 24;
const JITTER = 0.408;           // standard deviation of the scatter in battle per degree
const POWER_SPREAD = 0.012;     // like battle.mjs
const BLIND_SPREAD = 9;         // like battle.mjs
const VEIL_SPREAD = 9;
const FALL_FREE = 16;
const LEAST_DRIVE = 14;

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

const UNIT_KEYS = ['id', 'side', 'kind', 'own', 'x', 'y', 'tilt', 'size', 'box', 'hp', 'maxHp', 'armor', 'resist', 'force', 'blast', 'ap', 'maxAp', 'fuel',
    'reach', 'reachLeft', 'climb', 'spread', 'preview', 'target', 'ammo', 'shield', 'guard', 'aid', 'danger', 'smoked', 'veiled', 'burning',
    'stunned', 'lit', 'stock', 'moved'];

function unitOf(tank) {
    const unit = {};
    for (const key of UNIT_KEYS) unit[key] = tank[key];
    unit.shot = tank.shot.ready;
    unit.armed = tank.own || tank.brain !== null;
    unit.weapon = tank.weapon === null ? null : { id: tank.weapon.id, ap: tank.weapon.ap, maxPower: tank.weapon.maxPower, ready: tank.weapon.ready };
    unit.skills = tank.abilities.filter(ability => ability.ready).map(ability => ({ kind: ability.kind, ap: ability.ap, left: ability.left }));
    unit.exposed = tank.boss !== null && tank.boss.rules.some(rule => rule.open && (rule.kind === 'takt' || rule.kind === 'kruste'));
    unit.past = tank.past;
    return unit;
}

export function orderFor(view, terrain, refused, brain) {
    const me = view.tanks[view.active], mind = brain || me.brain || {};
    return {
        me: me.id, side: me.side, turn: view.turn, round: view.round, roundsLeft: view.roundsLeft,
        land: view.land, weather: view.weather.id, gravity: view.gravity, wind: view.wind,
        hazard: view.hazard === null ? null : { level: view.hazard.level, damage: view.hazard.damage },
        goal: view.goal.kind, targets: view.goal.targets, clouds: view.clouds,
        units: view.tanks.filter(tank => tank.alive && !tank.incoming).map(unitOf),
        brain: {
            level: LEVELS[mind.level] === undefined ? 'fortgeschritten' : mind.level,
            style: STYLES[mind.style] === undefined ? 'offensiv' : mind.style,
            traits: mind.traits || [], error: mind.error > 0 ? mind.error : 1
        },
        refused: refused || [], columns: terrain.columns
    };
}

// ---------------------------------------------------------------------------
// Situation
// ---------------------------------------------------------------------------

function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
}

function sizeOf(unit) {
    return unit.size || 1;
}

function halfOf(unit) {
    return unit.box === null ? HULL_HALF * sizeOf(unit) : unit.box.half;
}

/** Smallest distance between the centres, as in battle. */
function gapOf(a, b) {
    return a.box === null && b.box === null ? TANK_GAP * (sizeOf(a) + sizeOf(b)) / 2 : halfOf(a) + halfOf(b) + 6;
}

function smokedAt(order, x, y) {
    return order.clouds.some(cloud => cloud.side !== order.side && (x - cloud.x) * (x - cloud.x) + (y - 14 - cloud.y) * (y - 14 - cloud.y) <= cloud.r * cloud.r);
}

/** Scatter without shell, smoke and light, calculated back from the visible scatter. */
function bareSpread(order, me) {
    if (me.aid) return 0;
    const target = order.units.filter(unit => unit.id === me.target)[0];
    const lit = target !== undefined && target.lit > 0, veiled = target !== undefined && !lit && target.veiled;
    const shell = me.ammo === 'neben' ? weaponShell(me) : shellById(me.ammo);
    const rest = me.spread - (me.smoked ? BLIND_SPREAD : 0) - (veiled ? VEIL_SPREAD : 0);
    return Math.max(0, rest) / shell.accuracy / (lit ? shellById('leucht').effect.spread : weatherById(order.weather).spread);
}

function weaponShell(unit) {
    return Object.assign({ id: 'neben', effect: null }, componentById(unit.weapon.id).weapon);
}

/** Remainder of the aiming error, 1 = never shot at this target yet. */
function doubtOf(order, me, skill, settle, target) {
    let doubt = 1, wind = null, x = me.x;
    const loosen = share => { doubt += (1 - doubt) * clamp(share, 0, 1) * skill.slip; };
    for (const shot of me.past) {
        if (wind !== null) loosen(Math.abs(shot.wind - wind) / 8);
        if (wind !== null) loosen(settle * Math.abs(shot.x - x) / 130);
        wind = shot.wind;
        x = shot.x;
        // An impact far away from the target teaches little
        const off = shot.hitX < 0 ? 400 : Math.abs(shot.hitX - target.x), worth = clamp(1.3 - off / 400, 0.3, 1);
        doubt *= 1 - (1 - skill.learn) * worth;
        if (target.moved > shot.turn) loosen(1);
    }
    if (wind !== null) {
        loosen(Math.abs(order.wind - wind) / 8);
        loosen(settle * Math.abs(me.x - x) / 130);
    }
    return Math.max(skill.least, doubt);
}

/** Preview reduces the aiming error, it is missing in smoke. A drone shows the whole flight. */
function sightFactor(me) {
    return me.preview >= 1 ? 0.35 : 1.18 - 0.8 * Math.min(0.6, me.preview);
}

function makeJob(order) {
    const land = landById(order.land);
    const terrain = createTerrain(order.columns, land);
    const at = order.units.findIndex(unit => unit.id === order.me), me = order.units[at];
    const world = makeWorld(terrain, order.units, order.gravity, order.wind);
    const mark = order.units.reduce((sum, unit) => (Math.imul(sum, 31) + 7 * unit.hp + Math.round(unit.x)) | 0, order.wind);
    const job = {
        order: order, me: me, at: at, land: land, grip: gripFor(order.weather, order.land, me.climb), terrain: terrain, world: world, home: world.shapes[at],
        skill: LEVELS[order.brain.level], style: STYLES[order.brain.style], kind: order.brain.style,
        has: trait => order.brain.traits.includes(trait),
        r: random(hash(hash(order.turn, me.id, 16 * me.ap + me.skills.length), mark, Math.round(me.reachLeft))),
        queue: [], moves: null, targets: [], probes: [], plans: [], stops: [], here: null, second: null,
        bare: bareSpread(order, me), drives: order.refused.includes('drive') ? false : me.box === null && me.fuel >= LEAST_DRIVE && me.moved !== order.turn
    };
    job.foes = order.units.filter(unit => unit.side !== me.side);
    job.threat = threatOf(job);
    job.weak = me.hp < 0.5 * me.maxHp;
    return job;
}

/** Damage to be expected before the next own turn. ranged = someone has ranged in. */
function threatOf(job) {
    const me = job.me;
    let sum = 0;
    job.ranged = false;
    for (const foe of job.foes) {
        if (!foe.armed) continue;
        const last = foe.past[foe.past.length - 1];
        const near = last !== undefined && last.hitX >= 0 && Math.abs(last.hitX - me.x) < 100 && me.moved <= last.turn;
        if (near) job.ranged = true;
        sum += (near ? 0.6 : 0.33) * 24 * foe.force * (foe.stunned ? 0.8 : 1) * (foe.smoked ? 0.6 : 1);
    }
    return sum * (1 - me.armor) * (me.veiled ? 0.6 : 1) * (me.exposed ? 1.5 : 1);
}

/** How much one hit point of this target is worth: whoever is about to fall counts more. */
function weightOf(job, foe) {
    const wanted = foe.own || (job.order.goal === 'verteidigen' && job.order.targets.includes(foe.id)) || job.me.side === 0;
    let weight = clamp(120 / (20 + foe.hp), 0.35, 1.8) * (wanted ? 1 : foe.armed ? 0.5 : 0.15);
    if (foe.own && job.kind === 'offensiv') weight *= 1.15;
    if (!foe.own && job.kind === 'artillerie') weight *= 1.3;
    if (job.has('ungestuem') && foe.own) weight *= 1.2;
    return weight;
}

function pickTargets(job) {
    const list = job.foes.map(foe => {
        const away = Math.abs(foe.x - job.me.x);
        // A beginner takes whatever is closest to it
        const value = job.skill.care === 0 ? (foe.own || foe.armed || job.order.targets.includes(foe.id) ? 0 : -5000) - away : weightOf(job, foe) * (1.2 - away / 1800);
        return { unit: foe, value: value, weight: weightOf(job, foe), doubt: doubtOf(job.order, job.me, job.skill, job.style.settle, foe), away: away };
    });
    list.sort((a, b) => b.value - a.value || a.unit.id - b.unit.id);
    return list.slice(0, job.skill.targets);
}

// ---------------------------------------------------------------------------
// Flight without recording
// ---------------------------------------------------------------------------
//
// Between two obstacles every shell flies an exact parabola. That is why the power for a
// target can be calculated instead of searched for, and the sampling may be coarse.

/** Power at which a shot from shape at angle passes through (tx, ty), 0 = impossible. */
function powerFor(world, shape, angle, tx, ty, push) {
    const c = cos(angle), s = sin(angle);
    const dx = tx - shape.turretX - shape.barrel * c, dy = ty - shape.turretY + shape.barrel * s;
    const under = push * s + world.gravity * c;
    if (c * c < 1e-6 || under * c <= 0) return 0;
    const square = 2 * (dx * s + dy * c) / under;
    if (!(square > 0)) return 0;
    const way = (dx - 0.5 * push * square) / c;
    return way > 0 ? 100 * way / Math.sqrt(square) / MUZZLE_SPEED : 0;
}

function struck(world, own, free, x, y) {
    const shapes = world.shapes;
    for (let i = 0; i < shapes.length; i += 1) {
        const shape = shapes[i];
        if (shape === null || x > shape.x + shape.wide || x < shape.x - shape.wide || (i === own && !free)) continue;
        if (inShape(shape, x, y)) return i;
    }
    return y >= world.terrain.columns[x >> 1][0][0] && world.terrain.solidAt(x, y) ? -1 : -2;
}

/** { x, y, hit, lost } of the impact. hit = position in units, or -1 */
function fly(world, own, angle, power) {
    const shape = world.shapes[own], terrain = world.terrain;
    const c = cos(angle), s = sin(angle), speed = MUZZLE_SPEED * power / 100;
    const x0 = shape.turretX + shape.barrel * c, y0 = shape.turretY - shape.barrel * s;
    if (x0 < 0 || x0 >= W || terrain.solidAt(x0, y0) || terrain.solidAt((x0 + shape.turretX) / 2, (y0 + shape.turretY) / 2)) {
        return { x: x0, y: y0, hit: -1, lost: false };
    }
    const ax = 0.5 * world.push, ay = 0.5 * world.gravity, sx = c * speed, sy = 0 - s * speed;
    let t = 0, x = x0, y = y0, free = false;
    for (let n = 0; n < 2000; n += 1) {
        const vx = sx + 2 * ax * t, vy = sy + 2 * ay * t;
        const dt = (y < world.sky ? SKY_STEP : FLY_STEP) / Math.sqrt(vx * vx + vy * vy + 100);
        const next = t + dt;
        x = x0 + sx * next + ax * next * next;
        y = y0 + sy * next + ay * next * next;
        if (x < 0 || x >= W) return { x: clamp(x, 0, W), y: y, hit: -1, lost: true };
        if (!free) free = !inShape(shape, x, y);
        if (y > world.sky) {
            let what = struck(world, own, free, x, y);
            if (what > -2) {
                let low = t, high = next;
                for (let k = 0; k < 3; k += 1) {
                    const mid = (low + high) / 2, mx = x0 + sx * mid + ax * mid * mid, my = y0 + sy * mid + ay * mid * mid;
                    const found = struck(world, own, free, mx, my);
                    if (found === -2) low = mid;
                    else {
                        high = mid;
                        what = found;
                        x = mx;
                        y = my;
                    }
                }
                return { x: x, y: y, hit: what, lost: false };
            }
        }
        t = next;
    }
    return { x: x, y: y, hit: -1, lost: true };
}

/** Flies differently from an ordinary shell and therefore needs the exact, slow calculation. */
function isSpecial(shell) {
    return shell.fan > 0 || shell.bounces > 0 || shell.drill > 0 || shell.split > 0;
}

function burstsOf(job, shell, angle, power) {
    return isSpecial(shell) ? shoot(job.world, job.at, shell, angle, power).bursts : [fly(job.world, job.at, angle, power)];
}

/** Point that is aimed at: the centre of the hit area. */
function aimY(unit) {
    return unit.y - (unit.box === null ? 13 * sizeOf(unit) : unit.box.height * 0.5);
}

function angleTo(raise, side) {
    return side > 0 ? raise : 180 - raise;
}

// ---------------------------------------------------------------------------
// Effect
// ---------------------------------------------------------------------------

function amountOf(job, shell, bursts, i) {
    const unit = job.order.units[i], shape = job.world.shapes[i], me = job.me, own = i === job.at;
    let direct = 0, blast = 0;
    for (const burst of bursts) {
        if (burst.lost) continue;
        const force = burst.whole ? shell.whole : shell;
        if (burst.hit === i) {
            direct += force.direct;
            continue;
        }
        const radius = force.radius * me.blast;
        if (burst.x - shape.x > radius + shape.wide || shape.x - burst.x > radius + shape.wide) continue;
        const gap = shapeDistance(shape, burst.x, burst.y);
        if (gap < radius) blast += force.blast * (1 - gap / radius);
    }
    const pierce = shell.effect !== null && shell.effect.kind === 'lanze' ? shell.effect.pierce : 0;
    if (!own && unit.guard) direct *= 0.4;
    return (direct + blast) * (1 - unit.armor * (1 - pierce)) * (own ? 1 : me.force * (unit.shield ? 0.5 : 1));
}

/** Fall when the crater takes the ground from under both of the target's tracks. */
function fallOf(job, shell, burst, unit) {
    if (burst.lost || unit.box !== null || burst.y < unit.y - 8) return 0;
    const r = shell.crater * job.me.blast * CRATER[job.terrain.materialAt(burst.x, burst.y + 3)];
    let depth = 0;
    for (const side of [-24, 24]) {
        const dx = unit.x + side * sizeOf(unit) - burst.x, rest = r * r - dx * dx;
        if (rest <= 0) return 0;
        depth += 0.5 * (burst.y + Math.sqrt(rest) - unit.y);
    }
    return Math.min(40, Math.max(0, 0.8 * depth - FALL_FREE) * 0.5) * (1 - unit.resist);
}

/** What an effect brings beyond the damage when it hits. */
function extraOf(job, shell, unit, share) {
    const effect = shell.effect, order = job.order;
    if (effect === null) return 0;
    if (effect.kind === 'brand') {
        return (unit.burning > 1 ? 0.35 : 0.9) * effect.amount * effect.turns * (1 - unit.resist) * (job.has('brandstifter') ? 1.5 : 1);
    }
    // Whoever has only two action points loses none, see EMP in battle.mjs
    if (effect.kind === 'emp') return !unit.armed || unit.stunned ? 0 : (unit.maxAp < 3 ? 5 : 12) * (1 - 0.5 * unit.resist) * (job.has('stoerer') ? 1.6 : 1) + (unit.shield ? 6 : 0);
    if (effect.kind === 'rauch') return unit.smoked || !unit.armed ? 0 : job.threat * (job.has('stoerer') ? 1.2 : 0.5);
    if (effect.kind === 'leucht') {
        // Light helps the whole own side
        const dim = weatherById(order.weather), friends = order.units.filter(other => other.side === job.me.side && other.armed).length;
        return unit.lit > 0 ? 0 : (6 + 14 * (dim.spread - 1) + 8 * (1 - dim.preview) + 4 * job.bare) * (0.7 + 0.3 * friends)
            * (job.has('stoerer') || job.has('geduldig') || job.has('sparsam') ? 1.2 : 0.8);
    }
    if (effect.kind !== 'stoss' || unit.box !== null) return 0;
    // Where does it push? Lower ground or lava make the push valuable
    const dir = unit.x >= job.me.x ? 1 : -1, x = clamp(unit.x + dir * effect.push * share, 0, W - 1), ground = job.terrain.surfaceAt(x);
    const drowned = order.hazard !== null && unit.danger === 0 && ground - 14 > order.hazard.level ? order.hazard.damage : 0;
    return 2 + drowned + clamp((ground - unit.y - FALL_FREE) * 0.5, 0, 20);
}

/** { gain, main }: benefit of an impact and damage to the intended target. */
function judge(job, shell, bursts, target) {
    let gain = 0, main = 0;
    const units = job.order.units;
    for (let i = 0; i < units.length; i += 1) {
        const unit = units[i];
        let amount = amountOf(job, shell, bursts, i);
        if (unit.side === job.me.side) {
            gain -= amount * (i === job.at ? 1.5 : 2);
            continue;
        }
        if (amount > 0 || shell.crater > 40) amount += (job.has('maulwurf') ? 1.6 : 0.8) * fallOf(job, shell, bursts[0], unit);
        if (unit === target.unit) main = amount;
        if (amount <= 0) continue;
        const weight = weightOf(job, unit);
        gain += weight * Math.min(amount, unit.hp) + (amount >= unit.hp ? (unit.own ? 45 : 15) : 0);
        gain += weight * extraOf(job, shell, unit, Math.min(1, amount / (shell.direct + 1)));
    }
    return { gain: gain, main: main };
}

// ---------------------------------------------------------------------------
// Searching for shots
// ---------------------------------------------------------------------------

/** Aiming error including scatter as a share of the power, plus the two parts for adjusting. */
function errorOf(job, target, raise, spread) {
    const skill = job.skill, share = target.doubt * job.style.hand * job.order.brain.error * sightFactor(job.me);
    const power = skill.aim * share, tilt = skill.tilt * share;
    // Per degree the range changes like cot(2 * angle), twice as much as with the power
    const slope = Math.min(0.09, Math.abs(cos(2 * raise) / Math.max(0.05, Math.abs(sin(2 * raise)))) * 0.01745);
    const side = JITTER * spread * POWER_SPREAD, turn = JITTER * spread;
    return { power: power, tilt: tilt, whole: Math.sqrt(power * power + side * side + (tilt * tilt + turn * turn) * slope * slope) };
}

function spreadAt(job, target, shell) {
    if (job.me.aid) return 0;
    const lit = target.unit.lit > 0;
    return job.bare * shell.accuracy * (lit ? shellById('leucht').effect.spread : weatherById(job.order.weather).spread)
        + (job.me.smoked ? BLIND_SPREAD : 0) + (!lit && target.unit.veiled ? VEIL_SPREAD : 0);
}

/** One barrel angle onto one target, only the middle shot. rank orders the angles, below 0 = blocked. */
function probe(job, target, raise, most) {
    const side = target.unit.x >= job.world.shapes[job.at].x ? 1 : -1, angle = angleTo(raise, side);
    const power = powerFor(job.world, job.world.shapes[job.at], angle, target.unit.x, aimY(target.unit), job.world.push);
    if (power < 10 || power > most) return null;
    const burst = fly(job.world, job.at, angle, power), index = job.order.units.indexOf(target.unit);
    const gap = burst.lost ? 900 : burst.hit === index ? 0 : shapeDistance(job.world.shapes[index], burst.x, burst.y);
    const error = errorOf(job, target, raise, spreadAt(job, target, PLAIN)), wide = halfOf(target.unit) + 36;
    const chance = wide / (wide + 1.6 * error.whole * Math.abs(target.unit.x - job.world.shapes[job.at].x) + 1);
    const close = 1 - gap / 45, high = job.kind === 'artillerie' && raise >= 60 ? 1.12 : 1;
    return {
        target: target, raise: raise, angle: angle, power: power, error: error, gap: gap,
        rank: close > 0 ? target.weight * high * (0.4 + 0.6 * close) * chance : 0 - gap / 1000
    };
}

function better(a, b) {
    return b.rank - a.rank || a.raise - b.raise || a.target.unit.id - b.target.unit.id;
}

/** How much more a special shell has to deliver than an ordinary one. */
function priceOf(job, shell, chance) {
    const left = job.me.stock[shell.id];
    if (left < 0) return 0;
    if (shell.id === 'standard') return left < job.order.roundsLeft ? 2 : 0;
    let price = left >= job.order.roundsLeft ? 0 : 3;
    if (job.has('sparsam')) price += chance < 0.6 ? 8 : 2;
    if (job.has('verschwender')) price = -3;
    if (job.has('geduldig') && chance < 0.45) price += 8;
    return price;
}

/** Computes an angle with all shells that fly like an ordinary one. */
function weigh(job, found) {
    const bursts = NODES.map(node => fly(job.world, job.at, found.angle, Math.max(5, found.power * (1 + node[0] * found.error.whole))));
    const plain = [], special = [];
    for (const shell of SHELLS) {
        const left = job.me.stock[shell.id];
        if (left === undefined || left === 0 || job.order.refused.includes(shell.id)) continue;
        if (isSpecial(shell)) special.push(shell);
        else plain.push(shell);
    }
    for (const shell of plain) addPlan(job, found, shell, bursts.map(burst => [burst]), NODES);
    // A beginner simply grabs one instead of calculating
    if (job.skill.care === 0) return;
    for (const shell of special) job.queue.unshift(() => weighSpecial(job, found, shell, []));
}

/** One sample point per task. */
function weighSpecial(job, found, shell, flights) {
    const node = FEW_NODES[flights.length];
    flights.push(burstsOf(job, shell, found.angle, Math.max(5, found.power * (1 + node[0] * found.error.whole))));
    if (flights.length < FEW_NODES.length) job.queue.unshift(() => weighSpecial(job, found, shell, flights));
    else addPlan(job, found, shell, flights, FEW_NODES);
}

function addPlan(job, found, shell, flights, nodes) {
    let gain = 0, chance = 0;
    nodes.forEach((node, k) => {
        const result = judge(job, shell, flights[k], found.target);
        gain += node[1] * result.gain;
        if (result.main > 0) chance += node[1];
    });
    const value = gain * (1 + job.skill.noise * (2 * job.r() - 1)) - priceOf(job, shell, chance);
    job.plans.push({ found: found, shell: shell.id, value: value, chance: chance, second: false });
}

/** The secondary weapon only hits when exact, hence flat angles and the target that is closest. */
function weighSecond(job, found) {
    const shell = weaponShell(job.me), nodes = shell.fan ? FEW_NODES : NODES;
    const flights = nodes.map(node => burstsOf(job, shell, found.angle, Math.max(5, found.power * (1 + node[0] * found.error.whole))));
    let gain = 0, chance = 0;
    nodes.forEach((node, k) => {
        if (shell.harmless) {
            const shape = job.world.shapes[job.order.units.indexOf(found.target.unit)], burst = flights[k][0];
            if (!burst.lost && shapeDistance(shape, burst.x, burst.y) < shell.radius * 0.8) gain += node[1] * (found.target.unit.smoked ? 0 : 0.45 * job.threat);
            return;
        }
        const result = judge(job, shell, flights[k], found.target);
        gain += node[1] * result.gain;
        if (result.main > 0) chance += node[1];
    });
    const plan = { found: found, shell: 'neben', value: gain, chance: chance, second: true };
    if (job.second === null || plan.value > job.second.value) job.second = plan;
}

// ---------------------------------------------------------------------------
// Positions
// ---------------------------------------------------------------------------

function othersOf(job) {
    return job.order.units.filter(unit => unit !== job.me).map(unit => ({ x: unit.x, gap: gapOf(job.me, unit) }));
}

function dangerAt(job, y) {
    const hazard = job.order.hazard;
    return hazard === null || y - 14 <= hazard.level ? 0 : Math.max(1, hazard.damage * (1 - job.me.resist));
}

/** Drives towards dir in its mind and remembers count stops on the way. One stop per task. */
function scout(job, dir, limit, count) {
    const me = job.me, others = othersOf(job), climb = Math.max(LEAST_DRIVE, limit / count);
    const trip = { x: me.x, y: me.y, tilt: me.tilt, size: me.size, distance: 0, cost: 0 };
    const next = n => {
        const leg = driveTank(job.terrain, trip, trip.x + dir * climb, {
            fuel: me.fuel - trip.cost, reach: limit - trip.distance, maxClimb: me.climb, grip: job.grip, otherX: others, fall: FALL_FREE
        });
        trip.x = leg.x;
        trip.y = leg.y;
        trip.tilt = leg.tilt;
        trip.distance += leg.distance;
        trip.cost += leg.cost;
        if (leg.distance > 0 && trip.distance >= LEAST_DRIVE) addStop(job, trip, others);
        if (n + 1 < count && leg.stop === '') job.queue.unshift(() => next(n + 1));
    };
    job.queue.unshift(() => next(0));
}

function addStop(job, trip, others) {
    const pose = poseAt(job.terrain, trip.x, trip.y, job.me.size);
    let place = { x: trip.x, y: trip.y, tilt: trip.tilt, size: job.me.size, box: null };
    let fall = 0;
    if (Math.abs(pose.slope) > job.grip) {
        const rest = settleTank(job.terrain, place, others, job.grip);
        fall = Math.max(0, rest.fall - FALL_FREE) * 0.5;
        place = { x: rest.x, y: rest.y, tilt: rest.tilt, size: job.me.size, box: null };
    }
    const paid = Math.max(0, trip.distance - job.me.reachLeft);
    job.stops.push({ goal: trip.x, place: place, fall: fall, ap: Math.ceil(paid / job.me.reach), distance: trip.distance, attack: 0, cover: 0, value: 0 });
}

/** Shooting opportunity and cover at one spot. */
function survey(job, stop) {
    const world = job.world, target = job.targets[0];
    if (target === undefined) return;
    world.shapes[job.at] = shapeOf(stop.place);
    let best = 0;
    for (const raise of QUICK_RAISES) {
        const found = probe(job, target, raise, 100);
        if (found !== null) best = Math.max(best, found.rank);
    }
    stop.attack = 26 * best;
    if (job.skill.care >= 2 && job.style.cover > 0) {
        let blocked = 0, count = 0;
        for (const foe of job.foes.filter(unit => unit.armed).slice(0, 2)) {
            const index = job.order.units.indexOf(foe), side = stop.place.x >= foe.x ? 1 : -1;
            for (const raise of INCOMING) {
                const angle = angleTo(raise, side), power = powerFor(world, world.shapes[index], angle, stop.place.x, stop.place.y - 13, world.push);
                if (power < 10 || power > 100) continue;
                const burst = fly(world, index, angle, power);
                count += 1;
                if (burst.lost || shapeDistance(world.shapes[job.at], burst.x, burst.y) > 40) blocked += 1;
            }
        }
        stop.cover = count === 0 ? 0 : blocked / count;
    }
    world.shapes[job.at] = job.home;
    stop.value = standValue(job, stop);
}

function standValue(job, stop) {
    const me = job.me, style = job.style, place = stop.place, target = job.targets[0].unit, away = Math.abs(place.x - target.x);
    let value = style.attack * stop.attack + style.cover * stop.cover * (job.weak ? 1.5 : 1);
    // The flamethrower does not reach far
    const far = me.weapon !== null && me.weapon.maxPower < 100 && style.far > 0 ? 200 : style.far;
    if (far > 0 && away > far) value -= 0.05 * (away - far) * (job.has('ungestuem') ? 1.6 : 1);
    if (away < style.near) value -= 0.05 * (style.near - away);
    if (job.has('scheu') && job.weak) value += 0.05 * Math.min(700, away);
    if (job.has('kletterer')) value += 0.12 * (me.y - place.y);
    if (job.ranged && (job.skill.care >= 3 || job.kind === 'mobil')) value += style.dodge * Math.min(1, Math.abs(place.x - me.x) / 70);
    if (me.smoked && !smokedAt(job.order, place.x, place.y)) value += 6;
    if (job.terrain.ceilingAbove(place.x, place.y - 30) > 0) value -= 10;       // under an overhang you are stuck
    value -= dangerAt(job, place.y) * (job.has('ungestuem') ? 1.5 : 3) + 1.5 * stop.fall;
    return value + job.skill.noise * 6 * (2 * job.r() - 1);
}

function exploreStands(job, limit) {
    const here = { goal: job.me.x, place: job.me, fall: 0, ap: 0, distance: 0, attack: 0, cover: 0, value: 0 };
    const count = Math.ceil(job.skill.stops / 2);
    job.here = here;
    job.queue.unshift(() => job.stops.forEach(stop => job.queue.unshift(() => survey(job, stop))));
    job.queue.unshift(() => survey(job, here));
    scout(job, -1, limit, count);
    scout(job, 1, limit, count);
}

function bestStop(job, ap) {
    let best = null;
    for (const stop of job.stops) {
        if (stop.ap > ap) continue;
        if (best === null || stop.value > best.value || (stop.value === best.value && stop.goal < best.goal)) best = stop;
    }
    return best;
}

// ---------------------------------------------------------------------------
// Abilities
// ---------------------------------------------------------------------------

/** Is there already a wall in front of the barrel, or is there no room for a new one? */
function wallBlocked(job) {
    const me = job.me, side = job.targets.length > 0 && job.targets[0].unit.x < me.x ? -1 : 1, x = Math.round(me.x + side * 58 * sizeOf(me));
    if (x < 12 || x > W - 12) return true;
    if (job.order.units.some(unit => unit !== me && Math.abs(unit.x - x) < 14 + halfOf(unit))) return true;
    for (let at = me.x + side * 40; Math.abs(at - me.x) < 90; at += side * 6) if (job.terrain.columns[clamp(at, 0, W - 1) >> 1].some(part => part[2] === WALL)) return true;
    return false;
}

/** Benefit of every ready ability. shot = value of the best shot still to come, 0 = no more. */
function skillValue(job, skill, shot) {
    const me = job.me, guard = job.style.guard, missing = me.maxHp - me.hp, before = shot > 0;
    const pressed = job.ranged || job.weak || job.kind === 'defensiv';
    switch (skill.kind) {
    case 'reparatur':
        return missing < 24 ? 0 : 28 * guard * (0.55 + 0.7 * missing / me.maxHp);
    case 'schild':
        return before || !pressed ? 0 : 0.5 * job.threat * guard;
    case 'abfangen':
        return before ? 0 : 0.4 * job.threat * guard + 2;
    case 'nebel':
        return before || me.veiled || !pressed ? 0 : 0.4 * job.threat * guard * (job.has('stoerer') ? 1.4 : 1);
    case 'verstaerkung':
        if (before && !(job.has('graeber') && job.order.round <= 2)) return 0;
        return wallBlocked(job) ? 0 : job.has('graeber') ? 14 : (pressed ? 7 : 3) * guard;
    case 'zielhilfe':
    case 'drohne':
        // Both help only the shot that follows right away
        return !before || me.aid || me.preview >= 1 ? 0 : 5 + (job.has('geduldig') ? 4 : 0) + 2 * job.bare;
    case 'loeschen':
        return 6 * me.burning + (me.stunned ? 3 : 0);
    case 'nachladen':
        return before ? 0 : job.has('verschwender') ? 9 : 6;
    case 'treibstoff':
        return me.fuel < 1.2 * me.reach && job.kind !== 'stationaer' && job.kind !== 'artillerie' ? 7 : 0;
    case 'verlegung':
        if (me.danger > 0 && job.stops.every(stop => dangerAt(job, stop.place.y) > 0)) return 30;
        if (before && shot < 2) return 12;
        return job.weak && job.ranged ? (job.has('scheu') || job.kind === 'mobil' ? 20 : 11) : 0;
    case 'ueberladen':
        // Provides a second shot
        return before && me.ap <= 3 ? Math.max(8, 0.8 * shot) : 0;
    default:
        return 0;
    }
}

function bestSkill(job, ap, shot) {
    let best = null;
    for (const skill of job.me.skills) {
        if (skill.ap > ap || job.order.refused.includes(skill.kind)) continue;
        // Whoever is not prudent often forgets its technology
        if (job.skill.care === 0 && job.r() < 0.55) continue;
        const value = skillValue(job, skill, shot) * (1 + job.skill.noise * (2 * job.r() - 1));
        if (value > 0 && (best === null || value > best.value)) best = { kind: skill.kind, ap: skill.ap, value: value };
    }
    return best;
}

// ---------------------------------------------------------------------------
// Deciding
// ---------------------------------------------------------------------------

function endMoves(order) {
    return [{ act: 'endTurn', value: order.turn }];
}

function drift(r) {
    return (r() + r() + r() + r() - 2) * 1.732;
}

/** The last shot at this target: 1 = too far, -1 = too short, 0 = hit or unknown. */
function lastMiss(me, unit) {
    const shot = me.past[me.past.length - 1];
    if (shot === undefined || shot.hurt > 0 || (shot.angle - 90) * (unit.x - me.x) > 0) return 0;
    if (shot.hitX < 0) return 1;
    return Math.abs(shot.hitX - shot.x) > Math.abs(unit.x - shot.x) ? 1 : -1;
}

/** Sets the shot with the aiming error. What visibly goes wrong it tries again, one attempt per task. */
function takeShot(job, plan) {
    const me = job.me, found = plan.found, target = found.target, unit = target.unit, most = plan.second ? me.weapon.maxPower : 100;
    const known = job.skill.wind + (1 - job.skill.wind) * (1 - target.doubt) * 1.4;
    const felt = powerFor(job.world, job.home, found.angle, unit.x, aimY(unit), job.world.push * Math.min(1, known)) || found.power;
    const shell = plan.second ? weaponShell(me) : shellById(plan.shell), last = lastMiss(me, unit);
    // Next to allies the scatter counts too
    const friends = job.order.units.some(other => other !== me && other.side === me.side);
    const shaken = 1.6 * JITTER * POWER_SPREAD * spreadAt(job, target, shell), shares = friends ? [0, 0 - shaken, shaken] : [0];
    job.queue.unshift(() => attempt(1));

    function done(angle, power) {
        job.moves = [{ act: 'load', value: plan.shell }, { act: 'aim', value: angle }, { act: 'charge', value: power }, { act: 'fire', value: job.order.turn }];
    }

    function attempt(n) {
        // Whoever shot too far tends to take too little the next time, and vice versa
        let off = drift(job.r);
        if (off * last > 0 && job.r() < 0.8) off = 0 - off;
        const a = clamp(Math.round(found.angle + drift(job.r) * found.error.tilt), 0, 180);
        const p = clamp(Math.round(felt * (1 + off * found.error.power)), 10, most);
        if ((a - 90) * (found.angle - 90) > 0) verify(n, a, p, 0);
        else retry(n);
    }

    function retry(n) {
        if (n < 6) job.queue.unshift(() => attempt(n + 1));
        else done(Math.round(found.angle), clamp(Math.round(found.power), 10, most));
    }

    function verify(n, a, p, k) {
        if (!isSound(job, plan, shell, a, p * (1 + shares[k]), k === 0)) retry(n);
        else if (k + 1 < shares.length) job.queue.unshift(() => verify(n, a, p, k + 1));
        else done(a, p);
    }
}

/** Everyone sees the start of the trajectory and their own people. */
function isSound(job, plan, shell, angle, power, middle) {
    const me = job.me, bursts = burstsOf(job, shell, angle, power);
    if (middle && !bursts[0].lost && plan.found.gap < 60 && Math.abs(bursts[0].x - me.x) < 0.2 * plan.found.target.away) return false;
    return shell.harmless || !job.order.units.some((other, i) => other.side === me.side && amountOf(job, shell, bursts, i) > 0);
}

function bestPlan(job) {
    if (job.skill.care === 0 && job.plans.length > 1) {
        // A beginner does not calculate: mostly standard, sometimes anything from stock
        const usual = job.plans.filter(plan => plan.shell === 'standard'), other = job.plans.filter(plan => plan.shell !== 'standard');
        if (other.length > 0 && (usual.length === 0 || job.r() < 0.35)) return other[Math.floor(job.r() * other.length)];
        return usual.length > 0 ? usual[0] : null;
    }
    let best = null;
    for (const plan of job.plans) if (best === null || plan.value > best.value) best = plan;
    return best;
}

/** Before the shot: first the shots from here, then other positions if needed. */
function planShot(job) {
    const raises = job.kind === 'artillerie' ? HIGH_RAISES : RAISES;
    for (const target of job.targets) {
        for (const raise of raises.slice(0, job.skill.elevations)) {
            job.queue.push(() => {
                const found = probe(job, target, raise, 100);
                if (found !== null) job.probes.push(found);
            });
        }
    }
    job.queue.push(() => {
        job.probes.sort(better);
        job.probes.slice(0, job.skill.refine).reverse().forEach(found => job.queue.unshift(() => weigh(job, found)));
    });
    job.queue.push(() => {
        const plan = bestPlan(job), chance = plan === null ? 0 : plan.chance, value = plan === null ? 0 : plan.value;
        job.shot = plan;
        if (!job.drives || job.me.reach <= 0) return;
        const spare = job.me.ap - SHOT_COST, stuck = value < 2, far = job.style.far > 0 && job.targets.length > 0 && job.targets[0].away > job.style.far + 80;
        const wish = job.me.danger > 0 || job.me.smoked || stuck || (job.skill.care > 0 && chance < 0.25 && job.kind !== 'stationaer') || (far && job.kind === 'offensiv');
        const ap = stuck || job.me.danger > 10 ? job.me.ap : spare, limit = Math.min(190, job.me.reachLeft + ap * job.me.reach, job.me.fuel);
        if (wish && job.targets.length > 0 && limit >= LEAST_DRIVE) exploreStands(job, limit);
    });
    job.queue.push(() => decideShot(job));
}

function decideShot(job) {
    const order = job.order, me = job.me, plan = job.shot, value = plan === null ? 0 : Math.max(0, plan.value), spare = me.ap - SHOT_COST;
    // Drive if it improves the shot or gets out of danger
    if (job.here !== null) {
        const stop = bestStop(job, me.ap);
        if (stop !== null) {
            const lost = stop.ap > spare ? value : 0;
            if (stop.value - job.here.value - lost > job.style.stay) {
                job.moves = [{ act: 'drive', value: stop.goal }];
                return;
            }
        }
    }
    const skill = bestSkill(job, me.ap, Math.max(0.1, value));
    if (skill !== null) {
        const keeps = skill.ap <= spare || skill.kind === 'ueberladen';
        const rival = keeps && me.weapon !== null && me.weapon.ready ? 4 : 0;
        if (keeps ? skill.value > rival : skill.value > value) {
            job.moves = [{ act: 'useAbility', value: skill.kind }];
            return;
        }
    }
    // Even a bad shot teaches something. Only those who have to save wait once
    const scarce = me.stock.standard >= 0, waited = me.past.length === 0 || me.past[me.past.length - 1].turn < order.turn - 2 * order.units.length;
    if (plan === null || plan.value < -2) {
        job.moves = digOut(job);
        if (job.moves === null) planRest(job);
    } else if (plan.value >= 0 || !scarce || waited) takeShot(job, plan);
    else planRest(job);
}

/** Stuck: shoots its way free without hitting itself. The angle that gets furthest is chosen. */
function digOut(job) {
    const me = job.me, unit = job.targets[0].unit, side = unit.x >= me.x ? 1 : -1;
    let best = null;
    for (const raise of [80, 68, 56, 44, 32, 20, 8]) {
        const angle = angleTo(raise, side), power = clamp(Math.round(powerFor(job.world, job.home, angle, unit.x, aimY(unit), job.world.push)), 40, 90);
        const burst = fly(job.world, job.at, angle, power);
        if (burst.lost || job.order.units.some((other, i) => other.side === me.side && amountOf(job, PLAIN, [burst], i) > 0)) continue;
        const left = Math.abs(unit.x - burst.x);
        if (best === null || left < best.left) best = { left: left, angle: angle, power: power };
    }
    if (best === null || me.stock.standard === 0) return null;
    return [{ act: 'load', value: 'standard' }, { act: 'aim', value: best.angle }, { act: 'charge', value: best.power }, { act: 'fire', value: job.order.turn }];
}

/** After the shot, or if none is possible: what is still worthwhile with the remaining points. */
function planRest(job) {
    const me = job.me, order = job.order;
    if (me.weapon !== null && me.weapon.ready && !order.refused.includes('neben') && !order.refused.includes('fire') && job.targets.length > 0) {
        const near = job.targets.slice().sort((a, b) => a.away - b.away || a.unit.id - b.unit.id)[0], list = [];
        const raises = me.weapon.maxPower < 100 ? [45, 60, 30] : [12, 22, 33, 45, 62];
        for (const raise of raises) {
            job.queue.push(() => {
                const found = probe(job, near, raise, me.weapon.maxPower);
                if (found !== null && found.rank > 0) list.push(found);
            });
        }
        job.queue.push(() => {
            list.sort(better);
            list.slice(0, 2).forEach(found => job.queue.unshift(() => weighSecond(job, found)));
        });
    }
    job.queue.push(() => {
        const limit = Math.min(190, me.reachLeft + me.ap * me.reach, me.fuel);
        const wish = me.danger > 0 || job.kind === 'mobil' || (job.kind !== 'stationaer' && (job.skill.care > 0 || job.r() < 0.3));
        if (job.here === null && job.drives && wish && limit >= LEAST_DRIVE && job.targets.length > 0) exploreStands(job, limit);
    });
    job.queue.push(() => decideRest(job));
}

function decideRest(job) {
    const me = job.me, options = [];
    if (job.second !== null && job.second.value > (job.skill.care === 0 ? 0.2 : 0.8)) {
        options.push({ value: job.second.value + 1, act: '' });
    }
    const skill = bestSkill(job, me.ap, 0);
    if (skill !== null && skill.value > 2) options.push({ value: skill.value, act: 'useAbility', use: skill.kind });
    const stop = job.here === null || !job.drives ? null : bestStop(job, me.ap);
    if (stop !== null) {
        const gain = stop.value - job.here.value - job.style.stay;
        if (gain > 0) options.push({ value: gain, act: 'drive', use: stop.goal });
    }
    let best = null;
    for (const option of options) if (best === null || option.value > best.value) best = option;
    if (best === null) job.moves = endMoves(job.order);
    else if (best.act === '') takeShot(job, job.second);
    else job.moves = [{ act: best.act, value: best.use }];
}

// ---------------------------------------------------------------------------
// Brain
// ---------------------------------------------------------------------------

export function createBrain() {
    let job = null;

    function begin(order) {
        job = makeJob(order);
        job.targets = pickTargets(job);
        if (job.me.shot && job.targets.length > 0 && !order.refused.includes('fire')) planShot(job);
        else planRest(job);
    }

    /** Completes at most this many tasks. A task is at most about ten coarse or three exact flights. */
    function step(tasks) {
        if (job === null) return { done: true, moves: [] };
        for (let n = 0; n < tasks && job.moves === null; n += 1) {
            const task = job.queue.shift();
            if (task === undefined) job.moves = endMoves(job.order);
            else task();
        }
        if (job.moves === null) return { done: false, moves: [] };
        const moves = job.moves;
        job = null;
        return { done: true, moves: moves };
    }

    return Object.freeze({ begin: begin, step: step });
}

/** A shot at the nearest opponent, as anyone would estimate it. Otherwise end of turn. */
export function plainMoves(order) {
    const me = order.units.filter(unit => unit.id === order.me)[0], foes = order.units.filter(unit => unit.side !== me.side);
    const shells = SHELLS.filter(shell => me.stock[shell.id] !== undefined && me.stock[shell.id] !== 0);
    if (!me.shot || foes.length === 0 || shells.length === 0 || order.refused.length > 0) return endMoves(order);
    let foe = foes[0];
    for (const other of foes) if (Math.abs(other.x - me.x) < Math.abs(foe.x - me.x)) foe = other;
    const power = 100 * Math.sqrt(Math.abs(foe.x - me.x) * order.gravity / 1350);
    return [{ act: 'load', value: shells[0].id }, { act: 'aim', value: angleTo(50, foe.x >= me.x ? 1 : -1) },
        { act: 'charge', value: clamp(Math.round(power), 10, 100) }, { act: 'fire', value: order.turn }];
}

/** own replaces the unit's brain, for instance for the player's tank in measurements. -> reports of the turn */
export function playTurn(battle, brain, own) {
    const turn = battle.view().turn, reports = [], refused = [];
    for (let n = 0; battle.view().phase === 'zug' && battle.view().turn === turn; n += 1) {
        if (n >= MOST_STEPS) {
            battle.endTurn(turn);
            break;
        }
        brain.begin(orderFor(battle.view(), battle.terrain(), refused, own));
        let answer = brain.step(20);
        while (!answer.done) answer = brain.step(20);
        for (const move of answer.moves) {
            const result = battle[move.act](move.value);
            if (!result.ok) {
                refused.push(move.act === 'useAbility' || move.act === 'load' ? move.value : move.act);
                break;
            }
            if (result.report) reports.push(result.report);
        }
    }
    return reports;
}

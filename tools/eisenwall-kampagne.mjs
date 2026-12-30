// IRON WALL campaign: plays whole campaigns and measures the balance from them. For development, not part of the module.
//
//   node tools/eisenwall-kampagne.mjs feldzug  <person> <seed> [battles] [difficulty] [ng]
//        continues where the last call stopped, at most that many battles
//   node tools/eisenwall-kampagne.mjs bericht  [person] [difficulty] [ng]       tables from all campaigns
//   node tools/eisenwall-kampagne.mjs probe    <person> [runs] [from] [to] [difficulty]
//        every mission with the equipment the campaigns arrived with there, without economy in between
//   node tools/eisenwall-kampagne.mjs vergleich <list> [runs] [seed]
//        klassen | ausstattung | geschosse | faehigkeiten | nischen, see STUDIES: same battles, different equipment
//   node tools/eisenwall-kampagne.mjs vergleich nachweis <runs> <seed> [geschosse | teile | IDs separated by commas]
//        checks the rows from PROOF with a fresh seed, each with and without the item
//
// Campaigns are stored as JSON under versuche/balance/feldzug, one file per person, difficulty and seed.
//
// SIMULATED HUMANS. They do not use ai.mjs. The shooter knows the parabola only roughly: the
// first shot at a target is off by guess (fraction of the power), every observed impact reduces
// the error to the fraction fix. Driving and wind shifts make it larger again, preview reduces it.
//   neuling  takes the nearest target and mostly standard projectiles, rarely drives, buys by feel
//   geuebt   chooses target, angle and projectile sensibly, uses abilities, equips for the mission
//   stark    like geuebt, but estimates considerably better
//   tatenlos ends every turn immediately, only for probe. It must win much less often than neuling
// Figures for these persons are a yardstick for comparisons, not a prediction for real humans.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createBattle } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/battle.mjs';
import { VEHICLES, vehicleById } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs';
import { SLOTS, partsFor, componentById } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/components.mjs';
import { startLoadout, statsOf, ratingOf, fits, swap } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs';
import { MISSIONS, COUNTED, missionById, stateOf, variantOf, buildSetup, packFor, foesOf } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs';
import { SHELLS, shellById, accepts } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs';
import { foeById } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/foes.mjs';
import { weatherById } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/weather.mjs';
import { perkBlock, rankOf } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/perks.mjs';
import { availability, priceOf } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/shop.mjs';
import { repairPrice } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/rewards.mjs';
import { createProfile, act, vehicleOf, pointsOf } from '../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs';
import { landById } from '../modules/ch.paperhub.panzerschlacht/rules/lands.mjs';
import { createTerrain, W } from '../modules/ch.paperhub.panzerschlacht/rules/terrain.mjs';
import { shapeDistance } from '../modules/ch.paperhub.panzerschlacht/rules/tanks.mjs';
import { makeWorld, shoot, rawDamage, MUZZLE_SPEED } from '../modules/ch.paperhub.panzerschlacht/rules/ballistics.mjs';
import { random, hash } from '../modules/ch.paperhub.panzerschlacht/rules/det.mjs';
import { playOut, quota } from './eisenwall-ki.mjs';

// ---------------------------------------------------------------------------
// Battle: simulated humans
// ---------------------------------------------------------------------------

// guess, fix   error of the first shot and remainder after a seen impact, hand, tilt = steady hand
// wind         share of the wind they allow for without ranging in
// sense        0 does not calculate, 1 weighs up, 2 weighs up more precisely
export const PEOPLE = Object.freeze({
    neuling: { guess: 0.17, fix: 0.45, hand: 0.035, tilt: 2, wind: 0.3, sense: 0, raises: [50, 64, 77] },
    geuebt: { guess: 0.09, fix: 0.2, hand: 0.014, tilt: 0.8, wind: 0.7, sense: 1, raises: [52, 42, 62, 72, 33] },
    stark: { guess: 0.05, fix: 0.12, hand: 0.008, tilt: 0.4, wind: 0.92, sense: 2, raises: [52, 44, 60, 68, 36, 76, 28] }
});

const NODES = [[0, 0.3], [-0.75, 0.23], [0.75, 0.23], [-1.5, 0.12], [1.5, 0.12]];
const RAD = Math.PI / 180;
const JITTER = 0.408, POWER_SPREAD = 0.012, BLIND = 9, VEIL = 9;      // like battle.mjs

function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
}

function normal(r) {
    return (r() + r() + r() + r() - 2) * 1.732;
}

/** Power at which a shot at angle passes through (tx, ty), 0 = impossible. */
function powerFor(world, shape, angle, tx, ty, push) {
    const c = Math.cos(angle * RAD), s = Math.sin(angle * RAD);
    const dx = tx - shape.turretX - shape.barrel * c, dy = ty - shape.turretY + shape.barrel * s, under = push * s + world.gravity * c;
    if (c * c < 1e-6 || under * c <= 0) return 0;
    const square = 2 * (dx * s + dy * c) / under;
    if (!(square > 0)) return 0;
    const way = (dx - 0.5 * push * square) / c;
    return way > 0 ? 100 * way / Math.sqrt(square) / MUZZLE_SPEED : 0;
}

function middleOf(unit) {
    return unit.y - (unit.box === null ? 13 * unit.size : unit.box.height * 0.5);
}

export function player(kind, seed) {
    if (kind === 'tatenlos') return battle => battle.endTurn(battle.view().turn);
    const skill = PEOPLE[kind], r = random(hash(seed, 78, 8)), memory = {};
    let battle = null, view = null, me = null, world = null, nr = 0;

    function look() {
        view = battle.view();
        me = view.tanks[nr];
        world = null;
        return view.phase === 'zug' && view.active === nr;
    }

    function field() {
        if (world === null) world = makeWorld(createTerrain(battle.terrain().columns, landById(view.land)), view.tanks, view.gravity, view.wind);
        return world;
    }

    function foes() {
        return view.tanks.filter(unit => unit.side !== me.side && unit.alive && !unit.incoming);
    }

    function armed(unit) {
        return unit.brain !== null;
    }

    /** How much damage to this opponent is worth. */
    function weightOf(unit) {
        const goal = view.goal, shut = unit.boss !== null && unit.boss.rules.some(rule => rule.kind === 'speisung' && !rule.open);
        if (shut) return 0.2;
        const feeds = unit.type === 'generator' && foes().some(other => other.boss !== null && other.boss.rules.some(rule => rule.kind === 'speisung'));
        // Whoever thinks takes the one that shoots back first, and then the buildings
        let weight = goal.kind === 'zerstoeren' ? (goal.targets.includes(unit.id) ? (skill.sense > 0 && unit.hp > 45 ? 1 : 1.5) : armed(unit) ? (skill.sense > 0 ? 1.4 : 0.8) : 0.1)
            : goal.kind === 'boss' ? (unit.boss !== null || feeds ? 1.2 : armed(unit) ? 0.9 : 0.1) : armed(unit) ? 1 : 0.1;
        return weight * (1 + 25 / (20 + unit.hp));
    }

    // --- Aiming error ---------------------------------------------------------------

    function sight() {
        return me.preview >= 1 ? 0.25 : 1.18 - 0.8 * Math.min(0.6, me.preview);
    }

    function recall(unit) {
        const known = memory[unit.id] || (memory[unit.id] = { sigma: skill.guess * sight(), bias: normal(r) * skill.guess * sight(), wind: view.wind, felt: skill.wind, x: unit.x, me: me.x, blocked: 0 });
        const change = clamp(Math.abs(unit.x - known.x) / 200 + Math.abs(me.x - known.me) / 200 + Math.abs(view.wind - known.wind) / 14, 0, 1);
        if (change > 0.02) {
            const more = 0.7 * change * skill.guess * sight();
            known.sigma = Math.min(skill.guess, Math.sqrt(known.sigma * known.sigma + more * more));
            known.bias += normal(r) * more;
        }
        known.wind = view.wind;
        known.x = unit.x;
        known.me = me.x;
        return known;
    }

    function learn(known, shared) {
        known.sigma = Math.max(skill.hand, known.sigma * shared);
        known.bias = normal(r) * known.sigma;
        known.felt = Math.max(known.felt, 0.95);
    }

    function wideness(known, raise, spread) {
        const slope = Math.min(0.09, Math.abs(Math.cos(2 * raise * RAD) / Math.max(0.05, Math.abs(Math.sin(2 * raise * RAD)))) * 0.01745);
        const side = JITTER * spread * POWER_SPREAD, turn = Math.sqrt(Math.pow(JITTER * spread, 2) + skill.tilt * skill.tilt) * slope;
        return Math.sqrt(known.sigma * known.sigma + skill.hand * skill.hand + side * side + turn * turn);
    }

    // --- Searching for a shot --------------------------------------------------------

    /** Clear path to this target per angle: { raise, angle, power, gap } */
    function lines(unit, raises, most) {
        const side = unit.x >= me.x ? 1 : -1, list = [], land = field();
        for (const raise of raises) {
            const angle = side > 0 ? raise : 180 - raise, power = powerFor(land, land.shapes[nr], angle, unit.x, middleOf(unit), land.push);
            if (power < 10 || power > most) continue;
            const burst = shoot(land, nr, shellById('standard'), angle, power).bursts[0];
            list.push({ raise: raise, angle: angle, power: power, gap: burst.lost ? 900 : burst.hit === unit.id ? 0 : shapeDistance(land.shapes[unit.id], burst.x, burst.y) });
        }
        return list;
    }

    function spreadFor(shell, unit) {
        const now = shellById(me.ammo) || me.weapon, dim = weatherById(view.weather.id);
        if (me.aid) return 0;
        const target = me.target < 0 ? null : view.tanks[me.target];
        const bare = Math.max(0, me.spread - (me.smoked ? BLIND : 0) - (target !== null && target.lit === 0 && target.veiled ? VEIL : 0)) / (now.accuracy || 1);
        return bare * shell.accuracy * (unit.lit > 0 && (target === null || target.lit === 0) ? shellById('leucht').effect.spread / dim.spread : 1) + (me.smoked ? BLIND : 0) + (unit.lit === 0 && unit.veiled ? VEIL : 0);
    }

    function amountOf(shell, sums, unit, steep) {
        const pierce = shell.effect && shell.effect.kind === 'lanze' ? shell.effect.pierce : 0;
        let direct = sums.direct[unit.id] * (unit.guard ? 0.4 : 1), factor = 1;
        const data = unit.boss === null ? null : foeById(unit.foe).boss;
        if (data !== null) {
            data.rules.forEach((rule, k) => {
                const open = unit.boss.rules[k].open;
                if (rule.kind === 'front' && steep < rule.steep) direct *= rule.factor;
                if (rule.kind === 'anfaellig' && rule.shells.includes(shell.id)) factor *= rule.factor;
                if (rule.kind === 'takt') factor *= open ? rule.open : rule.closed;
                if ((rule.kind === 'speisung' || rule.kind === 'kruste') && !open) factor *= rule.factor;
            });
        }
        return (direct + sums.blast[unit.id]) * (1 - unit.armor * (1 - pierce)) * me.force * (unit.shield ? 0.5 : 1) * factor;
    }

    /** Expected benefit of a projectile across the aiming errors. */
    function worth(shell, line, unit, wide) {
        const land = field(), others = foes(), friends = view.tanks.filter(other => other.side === me.side && other.alive);
        let value = 0, hits = 0;
        for (const [at, share] of NODES) {
            const flight = shoot(land, nr, shell, line.angle, Math.max(5, line.power * (1 + at * wide)));
            const sums = rawDamage(land.shapes, flight.bursts, shell, me.blast), steep = line.raise;
            for (const other of others) {
                const amount = Math.min(other.hp, amountOf(shell, sums, other, steep));
                if (amount <= 0) continue;
                if (other === unit) hits += share;
                value += share * (weightOf(other) * (amount + sideEffect(shell, other)) + (amount >= other.hp ? 12 : 0));
            }
            for (const friend of friends) value -= share * 1.5 * (sums.direct[friend.id] + sums.blast[friend.id]);
            if (shell.crater > 40 && !flight.bursts[0].lost && Math.abs(flight.bursts[0].x - unit.x) < 40 && unit.box === null) {
                const deep = unit.boss !== null && unit.boss.rules.some(rule => rule.kind === 'sturz') ? 14 : 5;
                value += share * deep * weightOf(unit) * shell.crater / 74;
            }
        }
        return { value: value, chance: hits };
    }

    function sideEffect(shell, unit) {
        const effect = shell.effect;
        let more = 0;
        if (unit.boss !== null) {
            foeById(unit.foe).boss.rules.forEach((rule, k) => { if (rule.kind === 'kruste' && !unit.boss.rules[k].open && rule.shells.includes(shell.id)) more += 22; });
        }
        if (!effect) return more;
        if (effect.kind === 'brand') {
            const weak = unit.boss !== null && foeById(unit.foe).boss.rules.some(rule => rule.kind === 'anfaellig' && rule.shells.includes(shell.id)) ? 2 : 1;
            return more + (unit.burning > 1 ? 0.3 : 0.85) * effect.amount * effect.turns * (1 - unit.resist) * weak;
        }
        if (effect.kind === 'emp') return more + (armed(unit) && !unit.stunned ? (unit.maxAp < 3 ? 4 : 10) * (1 - 0.5 * unit.resist) : 0);
        if (effect.kind === 'rauch') return more + (armed(unit) && !unit.smoked ? Math.min(1, unit.hp / 60) * 0.4 * effect.turns * (nearMiss(unit) ? 15 : 9) * unit.force * (1 - me.armor) : 0);
        if (effect.kind === 'leucht') {
            const dim = weatherById(view.weather.id);
            return more + (unit.lit > 0 ? 0 : Math.min(1, unit.hp / 60) * effect.turns * (2 + 9 * (dim.spread - 1) + 6 * (1 - dim.preview) + (unit.veiled ? 5 : 0)));
        }
        if (effect.kind === 'stoss') return more + (unit.box !== null ? 0 : view.hazard !== null ? 8 : 4);
        return more;
    }

    /** The smoke launcher: what it achieves when it shrouds the target. */
    function harmlessWorth(shell, line, unit, wide) {
        if (!armed(unit) || unit.smoked) return 0;
        const land = field();
        let chance = 0;
        for (const [at, share] of NODES) {
            const burst = shoot(land, nr, shell, line.angle, Math.max(5, line.power * (1 + at * wide))).bursts[0];
            if (!burst.lost && shapeDistance(land.shapes[unit.id], burst.x, burst.y) < shell.radius * 0.8) chance += share;
        }
        return chance * 0.5 * shell.effect.turns * (nearMiss(unit) ? 15 : 8) * unit.force * (1 - me.armor);
    }

    function threat() {
        let sum = 0;
        for (const foe of foes()) if (armed(foe)) sum += (nearMiss(foe) ? 15 : 8) * foe.force * (foe.smoked ? 0.5 : 1);
        return sum * (1 - me.armor);
    }

    function nearMiss(foe) {
        const last = foe.past[foe.past.length - 1];
        return last !== undefined && last.hitX >= 0 && Math.abs(last.hitX - me.x) < 90 && me.moved <= last.turn;
    }

    /** Best shot from here: { unit, line, shell, value, chance } or null. */
    function best(second) {
        const list = foes().filter(unit => weightOf(unit) > 0.15);
        if (list.length === 0) return null;
        list.sort((a, b) => weightOf(b) * (1.3 - Math.abs(b.x - me.x) / 1600) - weightOf(a) * (1.3 - Math.abs(a.x - me.x) / 1600) || a.id - b.id);
        let found = null;
        const most = second ? me.weapon.maxPower : 100;
        for (const unit of list.slice(0, 1 + skill.sense)) {
            const known = recall(unit), front = unit.boss !== null && foeById(unit.foe).boss.rules.filter(rule => rule.kind === 'front')[0];
            const raises = second && !me.weapon.harmless ? [22, 34, 45, 60] : front ? skill.raises.concat([82]).filter(raise => raise >= front.steep + 2) : skill.raises;
            const open = lines(unit, raises, most).sort((a, b) => Math.max(0, a.gap - 30) - Math.max(0, b.gap - 30) || a.power - b.power || a.raise - b.raise);
            for (const line of open.slice(0, skill.sense === 2 ? 2 : 1)) {
                const choice = pickShell(unit, line, known, second);
                if (choice !== null && (found === null || choice.value > found.value)) found = choice;
            }
        }
        return found;
    }

    function pickShell(unit, line, known, second) {
        const entry = (shell, id, value, chance) => ({ unit: unit, line: line, known: known, shell: shell, id: id, value: value, chance: chance });
        if (second) {
            const gun = Object.assign({ id: 'neben' }, componentById(me.weapon.id).weapon), wide = wideness(known, line.raise, spreadFor(gun, unit));
            if (gun.harmless) return entry(gun, 'neben', harmlessWorth(Object.assign({}, gun, { id: 'neben' }), line, unit, wide), 1);
            const result = worth(gun, line, unit, wide);
            return entry(gun, 'neben', result.value, result.chance);
        }
        const loaded = SHELLS.filter(shell => me.stock[shell.id] !== undefined && me.stock[shell.id] !== 0);
        if (loaded.length === 0) return null;
        if (skill.sense === 0) {
            // A novice only takes something special if the last shot was on target
            const special = loaded.filter(shell => shell.id !== 'standard');
            const shell = special.length > 0 && (known.sigma < 0.09 || loaded[0].id !== 'standard') && r() < 0.5 ? special[Math.floor(r() * special.length)] : loaded[0];
            if (shell === undefined) return null;
            const result = worth(shell, line, unit, wideness(known, line.raise, spreadFor(shell, unit)));
            return entry(shell, shell.id, line.gap > 60 ? 0.1 : result.value, result.chance);
        }
        let top = null;
        const left = Object.keys(me.stock).filter(id => id !== 'standard' && id !== 'neben').reduce((sum, id) => sum + me.stock[id], 0);
        const waits = unit.boss !== null && unit.boss.rules.some(rule => rule.kind === 'takt' && !rule.open);
        for (const shell of loaded) {
            const wide = wideness(known, line.raise, spreadFor(shell, unit));
            const result = worth(shell, line, unit, wide);
            // Something special has to pay off, unless there is plenty of it
            const price = shell.id === 'standard' ? 0 : waits ? 12 : left > 6 ? 1 : 3;
            if (top === null || result.value - price > top.value) top = entry(shell, shell.id, result.value - price, result.chance);
        }
        return top;
    }

    function release(plan) {
        const land = field(), known = plan.known, line = plan.line, unit = plan.unit, second = plan.id === 'neben';
        const felt = powerFor(land, land.shapes[nr], line.angle, unit.x, middleOf(unit), land.push * known.felt) || line.power;
        if (!battle.load(plan.id).ok) return false;
        const raise = clamp(line.raise + normal(r) * skill.tilt, 1, 89);
        battle.aim(Math.round(line.angle <= 90 ? raise : 180 - raise));
        battle.charge(Math.round(clamp(felt * (1 + known.bias + normal(r) * skill.hand), 10, second ? me.weapon.maxPower : 100)));
        const answer = battle.fire(view.turn);
        if (!answer.ok) return false;
        const burst = answer.report.bursts[0];
        // An impact far from the target teaches less
        const off = burst === undefined || burst.kind === 'leer' ? 400 : Math.abs(burst.x - unit.x);
        learn(known, clamp(skill.fix * (1 + off / 300), skill.fix, 0.8));
        return true;
    }

    // --- Rest of the turn -------------------------------------------------------------

    function ready(kind) {
        const ability = me.abilities.filter(entry => entry.kind === kind)[0];
        return ability !== undefined && ability.ready ? ability : null;
    }

    function use(kind) {
        return ready(kind) !== null && battle.useAbility(kind).ok && look();
    }

    /** New position: dry, without a fall, preferably with a clear line. keep = points that should remain. */
    function move(keep) {
        const range = battle.reachable(), from = keep > 0 ? range.shotFrom : range.from, to = keep > 0 ? range.shotTo : range.to;
        if (to - from < 15) return false;
        let top = null;
        for (let n = 0; n < 4 + 3 * skill.sense; n += 1) {
            const x = from + (to - from) * r(), trip = battle.forecast(x);
            if (trip === null || me.ap - trip.ap < keep) continue;
            const near = foes().reduce((gap, foe) => Math.min(gap, Math.abs(foe.x - trip.x)), 900);
            const value = -4 * trip.danger - 3 * trip.fall + 0.08 * Math.min(110, Math.abs(trip.x - me.x)) - (near < 150 ? 0.05 * (150 - near) : 0) + 2 * r();
            if (top === null || value > top.value) top = { x: x, value: value, danger: trip.danger, fall: trip.fall };
        }
        if (top === null || top.danger > me.danger || top.fall > 6) return false;
        return battle.drive(top.x).ok && look();
    }

    function finish() {
        // What achieves the most with the remaining points
        for (let n = 0; n < 5 && me.ap > 0 || (n < 5 && me.reachLeft > 20); n += 1) {
            const options = [], danger = threat(), pressed = foes().some(nearMiss);
            if (skill.sense > 0 || r() < 0.5) {
                if (ready('abfangen')) options.push([0.38 * danger, 'abfangen']);
                if (ready('schild')) options.push([(pressed ? 0.5 : 0.35) * danger, 'schild']);
                if (ready('nebel') && !me.veiled) options.push([(pressed ? 0.6 : 0.4) * danger, 'nebel']);
                if (ready('reparatur')) options.push([me.maxHp - me.hp >= 26 ? 24 : 0, 'reparatur']);
                if (ready('nachladen')) options.push([7, 'nachladen']);
                if (ready('loeschen')) options.push([5 * me.burning + (me.stunned ? 3 : 0), 'loeschen']);
                if (ready('verstaerkung')) options.push([me.past.length < 3 ? 6 : 2.5, 'verstaerkung']);
                if (ready('treibstoff')) options.push([me.fuel < me.reach ? 5 : 0, 'treibstoff']);
                // Those who can drive themselves save the winch for when they are stuck
                if (ready('verlegung')) {
                    const range = battle.reachable();
                    options.push([pressed && me.moved !== view.turn && range.to - range.from < 90 ? 0.4 * danger : 0, 'verlegung']);
                }
            }
            if (me.weapon !== null && me.weapon.ready) {
                const plan = best(true);
                if (plan !== null && plan.value > (skill.sense > 0 ? 0.8 : 0)) options.push([plan.value, 'neben', plan]);
            }
            // Those who have smoked themselves in stay in the cloud
            if (pressed && !me.veiled && me.fuel > 20 && me.moved !== view.turn) options.push([(skill.sense > 0 ? 0.3 : 0.15) * danger, 'fahren']);
            options.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1));
            let done = false;
            for (const option of options) {
                if (option[0] <= 0.5) break;
                done = option[1] === 'neben' ? release(option[2]) && look() : option[1] === 'fahren' ? move(0) : use(option[1]);
                if (done || view.phase !== 'zug' || view.active !== nr) break;
            }
            if (!done) break;
        }
    }

    return function turn(fight) {
        battle = fight;
        view = battle.view();
        nr = view.active;
        const number = view.turn, mine = () => look() && view.turn === number;
        look();
        const missing = me.maxHp - me.hp;
        if (me.burning > 1 && !use('loeschen') && !mine()) return;
        if (me.stunned) use('loeschen');
        if (missing >= (skill.sense > 0 ? 27 : 40) && me.hp < (skill.sense > 0 ? 0.65 : 0.45) * me.maxHp) use('reparatur');
        if (me.danger > 0 && !move(2) && !use('verlegung')) move(0);
        if (!mine()) return;

        let plan = me.shot.ready ? best(false) : null;
        if (plan !== null && plan.value < 2 && skill.sense > 0 && me.fuel > 30) {
            // Nothing works from here: change position
            if ((me.ap >= 3 && move(2)) || (me.past.length > 1 && use('verlegung'))) plan = me.shot.ready ? best(false) : null;
        }
        if (!mine()) return;
        if (plan !== null && skill.sense > 0) {
            const spare = me.ap - 2;
            if (ready('ueberladen') && spare === 1 && use('ueberladen')) plan = best(false);
            else if (spare >= 1 && plan.known.sigma > 0.03 && ready('drohne') && use('drohne')) {
                plan.known.sigma *= 0.3;
                plan.known.bias *= 0.3;
                plan = best(false);
            } else if (spare >= 1 && ready('zielhilfe') && use('zielhilfe')) {
                plan.known.sigma *= 0.6;
                plan.known.bias *= 0.6;
                plan = best(false);
            }
        }
        if (!mine()) return;
        if (plan === null && me.shot.ready) {
            // Buried or too far away: shoot your way out somehow
            const foe = foes().sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x) || a.id - b.id)[0];
            if (foe !== undefined && battle.load('standard').ok) {
                battle.aim(foe.x > me.x ? 68 : 112);
                battle.charge(75);
                battle.fire(number);
            }
        } else if (plan !== null) release(plan);
        if (mine() && skill.sense > 0 && me.shot.ready && me.past.some(shot => shot.turn === number)) {
            const second = best(false);
            if (second !== null) release(second);
        }
        if (mine()) finish();
        if (battle.view().phase === 'zug' && battle.view().turn === number) battle.endTurn(number);
    };
}

// ---------------------------------------------------------------------------
// Between battles: buy, install, load, repair, learn
// ---------------------------------------------------------------------------

// Five ways of approaching a campaign. likes = classes, taste = preference for the stats, perks = order
const PLANS = [
    { id: 'allround', likes: ['mittel'], taste: () => 1,
        perks: ['ruhige-hand', 'dichte-naehte', 'weitblick', 'feinarbeit', 'schraege-platten', 'leichtbau', 'dickhaut', 'ballistik', 'feilschen', 'werkstattvertrag', 'schotten', 'meisterschuss', 'schildwache'] },
    { id: 'mobil', likes: ['leicht', 'zukunft'], taste: stats => 1 + 0.0015 * (stats.reach - 90) + 0.05 * (stats.ap - 3),
        perks: ['sparsame-fahrt', 'ruhige-hand', 'flotte-fahrt', 'dichte-naehte', 'weitblick', 'feinarbeit', 'eilmarsch', 'abgehaertet', 'zaehigkeit', 'ballistik', 'langstrecke', 'leichtbau', 'ausweichen'] },
    { id: 'schwer', likes: ['schwer'], taste: stats => 1 + 0.6 * stats.armor,
        perks: ['dichte-naehte', 'schraege-platten', 'ruhige-hand', 'dickhaut', 'fester-stand', 'schotten', 'doppelte-ladung', 'leichtbau', 'schildwache', 'feilschen', 'stauraum', 'motorabstimmung'] },
    { id: 'artillerie', likes: ['artillerie'], taste: stats => 0.9 + 0.12 * stats.blast + 0.3 * (stats.preview - 0.3),
        perks: ['ruhige-hand', 'fester-stand', 'doppelte-ladung', 'dichte-naehte', 'ersatzkanister', 'sprengkunde', 'schraege-platten', 'ballistik', 'feilschen', 'pionier', 'dickhaut', 'meisterschuss'] },
    { id: 'spezial', likes: ['spezial'], taste: stats => 0.9 + 0.03 * stats.abilities.length,
        perks: ['ersatzkanister', 'ruhige-hand', 'ladekette', 'dichte-naehte', 'weitblick', 'aufklaerer', 'feinarbeit', 'loeschtrupp', 'volle-schraenke', 'leichtbau', 'sparschaltung', 'schraege-platten'] }
];

function planOf(seed) {
    return PLANS[seed % PLANS.length];
}

/** Performs an action and returns the new profile, or the old one if it is not possible. */
function apply(profile, action) {
    const answer = act(profile, action);
    return answer.ok ? answer.profile : profile;
}

function scoreOf(profile, type, loadout, buyer) {
    const stats = statsOf(vehicleById(type), loadout, profile.perks, null);
    return ratingOf(stats) * buyer.plan.taste(stats);
}

/** A novice misjudges goods, but always in the same way. */
function fancy(buyer, id) {
    if (buyer.sense > 0) return 1;
    let sum = buyer.seed;
    for (let i = 0; i < id.length; i += 1) sum = hash(sum, id.charCodeAt(i), 5);
    return 0.6 + 0.8 * (sum % 1000) / 1000;
}

/** Equips the tank: storage first, then whatever brings the most per crown. */
function dress(profile, uid, budget, buyer) {
    let p = profile, left = budget;
    for (let n = 0; n < 24; n += 1) {
        const own = vehicleOf(p, uid), type = vehicleById(own.type), now = scoreOf(p, own.type, own.loadout, buyer);
        let top = null;
        for (const slot of SLOTS.map(entry => entry.id)) {
            const room = slot === 'schutz' || slot === 'modul' ? type.plugs[slot] : slot === 'neben' ? type.plugs.neben : 1;
            if (room === 0) continue;
            for (const part of partsFor(slot)) {
                const stored = (p.parts[part.id] || 0) > 0, price = stored ? 0 : priceOf(p, 'part', part.id).price;
                if (price > left || (part.classes !== null && !part.classes.includes(type.klass))) continue;
                if (!stored && !availability(p, 'part', part.id).ok) continue;
                for (let index = 0; index < (slot === 'schutz' || slot === 'modul' ? room : 1); index += 1) {
                    const next = swap(own.loadout, slot, part.id, index);
                    if (fits(type, next, p.perks).length > 0) continue;
                    const gain = (scoreOf(p, own.type, next, buyer) - now) * (price > 0 ? fancy(buyer, part.id) : 1);
                    // 100 crowns have to achieve something relative to the wealth
                    if (gain < 0.4 + price / 900) continue;
                    const value = gain / (price + 250);
                    if (top === null || value > top.value) top = { value: value, slot: slot, id: part.id, index: index, price: price, stored: stored };
                }
            }
        }
        if (top === null) break;
        const before = p;
        if (!top.stored) p = apply(p, { type: 'kaufen', kind: 'part', id: top.id, count: 1 });
        const answer = act(p, { type: 'einbauen', uid: uid, slot: top.slot, id: top.id, index: top.index });
        if (!answer.ok) {
            p = before;
            break;
        }
        p = answer.profile;
        left -= top.price;
    }
    return p;
}

/** Takes the better parts off a parked tank so that they serve in the new one. */
function strip(profile, uid) {
    let p = profile;
    const own = vehicleOf(p, uid), start = vehicleById(own.type).start;
    for (const slot of ['neben', 'schutz', 'schutz', 'modul', 'modul', 'modul']) p = apply(p, { type: 'ausbauen', uid: uid, slot: slot, index: 0 });
    for (const slot of Object.keys(start)) if (vehicleOf(p, uid).loadout[slot] !== start[slot]) p = apply(p, { type: 'einbauen', uid: uid, slot: slot, id: start[slot] });
    return p;
}

function classTaste(buyer, vehicle) {
    return buyer.plan.likes.includes(vehicle.klass) ? 1.18 : 1;
}

function bareScore(profile, type, buyer) {
    return scoreOf(profile, type, startLoadout(vehicleById(type)), buyer) * classTaste(buyer, vehicleById(type));
}

/** Buys a new tank if it is noticeably better and money for equipment remains. */
function shopForTank(profile, buyer) {
    const best = profile.vehicles.reduce((top, own) => Math.max(top, bareScore(profile, own.type, buyer)), 0);
    let choice = null;
    for (const vehicle of VEHICLES) {
        if (profile.vehicles.some(own => own.type === vehicle.id) || !availability(profile, 'vehicle', vehicle.id).ok) continue;
        const price = priceOf(profile, 'vehicle', vehicle.id).price;
        if (price + 400 > profile.money) continue;
        const score = bareScore(profile, vehicle.id, buyer) * fancy(buyer, vehicle.id);
        if (score > 1.12 * best && (choice === null || score > choice.score)) choice = { id: vehicle.id, score: score };
    }
    return choice === null ? profile : apply(profile, { type: 'kaufen', kind: 'vehicle', id: choice.id });
}

/** Benefit of a projectile in this mission, roughly as a player sees it after the briefing. */
function shellWish(profile, mission, shell) {
    const now = variantOf(profile, mission), foes = now.foes.map(slot => foeById(slot.id)), brief = foesOf(profile, mission.id);
    const armor = Math.max(0, ...foes.map(foe => foe.stats ? foe.stats.armor : statsOf(vehicleById(foe.vehicle), startLoadout(vehicleById(foe.vehicle)), null, null).armor));
    const dim = weatherById(now.weather), blocked = ['stadt', 'ruinen', 'wald', 'alpen'].includes(now.land);
    const base = {
        spreng: 10, mehrfach: 4, abprall: 5, bohr: blocked ? 9 : 5, gelaende: 4, streu: brief.length > 2 ? 9 : 5, rauch: brief.length > 1 ? 7 : 5, splitter: foes.some(foe => foe.style === 'mobil') ? 9 : 6,
        emp: 6, brand: 9, energie: 16, lanze: 5 + 45 * armor, stoss: ['vulkan', 'fjord'].includes(now.land) ? 8 : 4, leucht: 2 + 14 * (dim.spread - 1)
    }[shell.id];
    let factor = 1;
    for (const foe of foes) {
        if (!foe.boss) continue;
        for (const rule of foe.boss.rules) {
            if ((rule.kind === 'anfaellig' || rule.kind === 'kruste') && rule.shells.includes(shell.id)) factor = 3;
            if (rule.kind === 'sturz' && shell.id === 'gelaende') factor = 3;
        }
    }
    return base * factor;
}

/** Puts together the loadout and restocks what is missing. */
function loadUp(profile, uid, mission, buyer) {
    let p = profile;
    const rules = variantOf(p, mission).rules;
    if (rules.vehicle !== null) return { profile: p, shells: {} };
    const own = vehicleOf(p, uid), stats = statsOf(vehicleById(own.type), own.loadout, p.perks, null), pack = {};
    let room = stats.cargo, count = rules.ammoCap === null ? 99 : rules.ammoCap, budget = Math.max(150, 0.2 * p.money);
    const list = SHELLS.filter(shell => shell.id !== 'standard' && accepts(stats.calibres, shell))
        .map(shell => ({ shell: shell, value: buyer.sense > 0 ? shellWish(p, mission, shell) : 6 * fancy(buyer, shell.id) }));
    list.sort((a, b) => b.value - a.value || (a.shell.id < b.shell.id ? -1 : 1));
    for (const { shell, value } of list) {
        const want = Math.min(count, Math.floor(room / shell.weight), value > 20 ? 4 : 2);
        let have = p.shells[shell.id] || 0;
        while (have < want && value > 4 && availability(p, 'shell', shell.id).ok) {
            const price = priceOf(p, 'shell', shell.id).price;
            if (price > budget || price > p.money) break;
            const next = apply(p, { type: 'kaufen', kind: 'shell', id: shell.id, count: 1 });
            if (next === p) break;
            p = next;
            budget -= price;
            have += 1;
        }
        const n = Math.min(want, have);
        if (n <= 0) continue;
        pack[shell.id] = n;
        room -= n * shell.weight;
        count -= n;
    }
    p = apply(p, { type: 'beladen', uid: uid, shells: pack });
    return { profile: p, shells: packFor(p, mission, uid) };
}

/** Everything before a sortie. -> { profile, uid, shells } */
export function prepare(profile, mission, buyer, change) {
    let p = profile;
    for (const id of buyer.plan.perks) {
        const free = pointsOf(p).free;
        if (free <= 0) break;
        const block = perkBlock(p.perks, id, free);
        if (p.perks.includes(id)) continue;
        if (block !== '') { if (block.startsWith('Dafür')) break; continue; }
        p = apply(p, { type: 'fertigkeit', id: id });
    }
    if (p.cup !== null) return { profile: p, uid: p.cup.uid, shells: {} };
    p = shopForTank(p, buyer);
    // The best own tank, after a defeat the second best if it can keep up
    const fleet = p.vehicles.map(own => ({ uid: own.uid, score: bareScore(p, own.type, buyer) })).sort((a, b) => b.score - a.score || a.uid - b.uid);
    const pick = change && fleet.length > 1 && fleet[1].score > 0.85 * fleet[0].score ? fleet[1] : fleet[0];
    if (p.active !== pick.uid) {
        p = strip(p, p.active);
        p = apply(p, { type: 'waehlen', uid: pick.uid });
    }
    const own = vehicleOf(p, pick.uid);
    if (own.hp < 0.97) {
        const cost = repairPrice(p, own, 1 - own.hp);
        p = cost <= p.money ? apply(p, { type: 'reparieren', uid: own.uid }) : apply(p, { type: 'reparieren', uid: own.uid, to: Math.min(1, own.hp + (1 - own.hp) * p.money / cost * 0.95) });
    }
    p = dress(p, pick.uid, (buyer.sense > 0 ? 0.55 : 0.8) * p.money, buyer);
    const loaded = loadUp(p, pick.uid, mission, buyer);
    return { profile: loaded.profile, uid: pick.uid, shells: loaded.shells };
}

// ---------------------------------------------------------------------------
// Campaign
// ---------------------------------------------------------------------------

const HOME = new URL('../versuche/balance/feldzug/', import.meta.url);
const GIVE_UP = 14;          // after this many defeats at one mission the campaign ends

function fileOf(person, mode, ng, seed) {
    return new URL([person, mode, ng, seed].join('-') + '.json', HOME);
}

export function newRun(person, seed, mode, ng) {
    const plan = planOf(seed), tank = plan.id === 'mobil' ? 'luchs' : 'keiler';
    let profile = createProfile({ name: 'Probe', emblem: 'baer', tank: tank, difficulty: mode }, hash(seed, 91, 1));
    return { person: person, seed: seed, mode: mode, ng: ng, plan: plan.id, profile: profile, rows: [], first: {}, losses: {}, over: '' };
}

/** Next mission: the main path, side missions in between, after two defeats something else. */
function nextMission(run, r) {
    const p = run.profile;
    if (p.cup !== null) return missionById(p.cup.mission);
    const open = MISSIONS.filter(entry => !entry.repeat && stateOf(p, entry.id) === 'offen');
    if (open.length === 0) return null;
    const lost = entry => run.losses[entry.id] || 0, last = run.rows[run.rows.length - 1];
    const stuck = last !== undefined && !last.won && lost(missionById(last.id)) % 3 === 2 ? last.id : '';
    const list = open.filter(entry => entry.id !== stuck);
    const from = list.length > 0 ? list : open;
    const value = entry => 10 * entry.tier + (entry.side ? 6 : 0) + (entry.stages !== null ? 14 : 0) + 7 * lost(entry) + 8 * r();
    return from.map(entry => ({ entry: entry, value: value(entry) })).sort((a, b) => a.value - b.value || a.entry.number - b.entry.number)[0].entry;
}

export function fightOnce(profile, mission, uid, shells, person, seed) {
    const made = buildSetup(profile, mission.id, { uid: uid, shells: profile.cup === null && variantOf(profile, mission).rules.vehicle === null ? shells : undefined });
    if (!made.ok) throw new Error(mission.id + ': ' + made.reason);
    const battle = createBattle(made.setup, hash(seed, profile.settled, 9));
    return { setup: made.setup, end: playOut(battle, player(person, hash(seed, profile.settled, 10))) };
}

function step(run) {
    const r = random(hash(run.seed, run.profile.settled, 31));
    const mission = nextMission(run, r);
    if (mission === null) {
        run.over = 'fertig';
        return;
    }
    const buyer = { plan: PLANS.filter(plan => plan.id === run.plan)[0], sense: PEOPLE[run.person].sense, seed: run.seed };
    const lost = run.losses[mission.id] || 0, before = run.profile.money;
    const ready = prepare(run.profile, mission, buyer, lost % 2 === 1);
    let p = ready.profile;
    if (run.first[mission.id] === undefined) run.first[mission.id] = { profile: p, uid: ready.uid, shells: ready.shells };
    const { setup, end } = fightOnce(p, mission, ready.uid, ready.shells, run.person, run.seed);
    const booked = act(p, { type: 'abrechnen', setup: setup, tally: end.tally, won: end.result.won });
    if (!booked.ok) throw new Error(mission.id + ': ' + booked.message);
    const own = setup.units.filter(unit => unit.own)[0], t = end.tally;
    run.rows.push({
        id: mission.id, stage: setup.stage, won: end.result.won, reason: end.result.reason, rounds: end.round, left: t.hpLeft / t.hpMax, type: own.look.type, loan: setup.loan,
        rating: ratingOf(own.stats), money: p.money, spent: before - p.money, pay: booked.gained.settlement.total.money, rank: rankOf(p.xp), stars: booked.gained.settlement.stars,
        shots: t.shots, hits: t.hits, used: t.shellsUsed, skills: t.abilities, tanks: p.vehicles.length
    });
    run.profile = booked.profile;
    if (end.result.won) run.losses[mission.id] = 0;
    else {
        run.losses[mission.id] = lost + 1;
        if (run.losses[mission.id] >= GIVE_UP) run.over = 'mauer ' + mission.id;
    }
}

function campaign(person, seed, battles, mode, ng) {
    mkdirSync(HOME, { recursive: true });
    const file = fileOf(person, mode, ng, seed);
    let run = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    if (run === null && ng > 0) {
        const earlier = JSON.parse(readFileSync(fileOf(person, mode, ng - 1, seed), 'utf8'));
        const next = act(earlier.profile, { type: 'weiterfuehren' });
        if (!next.ok) {
            console.log(person, mode, 'ng' + ng, seed, 'skipped, the previous campaign is not finished:', next.message);
            return;
        }
        run = Object.assign(newRun(person, seed, mode, ng), { profile: next.profile });
    }
    if (run === null) run = newRun(person, seed, mode, ng);
    for (let n = 0; n < battles && run.over === ''; n += 1) step(run);
    writeFileSync(file, JSON.stringify(run));
    const p = run.profile, won = COUNTED.filter(id => p.missions[id] !== undefined && p.missions[id].wins > 0).length;
    console.log([person, mode, 'ng' + ng, seed, run.plan].join(' ').padEnd(36), 'battles', run.rows.length, ' wins', run.rows.filter(row => row.won).length, ' conquered', won + '/' + COUNTED.length,
        ' rank', rankOf(p.xp), ' crowns', p.money, ' tanks', p.vehicles.map(own => own.type).join(' '), run.over);
}

function runs(person, mode, ng) {
    return existsSync(HOME) ? readdirSync(HOME).filter(name => name.startsWith([person, mode, ng].join('-') + '-')).map(name => JSON.parse(readFileSync(new URL(name, HOME), 'utf8'))) : [];
}

function mean(list) {
    return list.length === 0 ? 0 : list.reduce((sum, value) => sum + value, 0) / list.length;
}

function median(list) {
    const sorted = list.slice().sort((a, b) => a - b);
    return sorted.length === 0 ? 0 : sorted[Math.floor(sorted.length / 2)];
}

function report(person, mode, ng) {
    const all = runs(person, mode, ng);
    console.log(person, mode, 'ng' + ng, all.length + ' campaigns');
    console.log(' No Mission            Tier   Wins/Attempts         Tries until win        HP left Rounds Value Crowns Rank');
    for (const mission of MISSIONS) {
        const rows = [], tries = [], open = [];
        for (const run of all) {
            const own = run.rows.filter(row => row.id === mission.id), first = own.findIndex(row => row.won && (mission.stages === null || row.stage === mission.stages.length - 1));
            rows.push(...own);
            if (first >= 0) tries.push(mission.stages === null ? first + 1 : own.slice(0, first + 1).filter(row => !row.won).length + 1);
            else if (own.length > 0) open.push(own.length);
        }
        if (rows.length === 0) continue;
        const won = rows.filter(row => row.won);
        console.log(String(mission.number).padStart(3), mission.id.padEnd(18), String(mission.tier).padStart(4), ' ', (won.length + '/' + rows.length).padStart(7), quota(won.length, rows.length).padEnd(24),
            'mean', mean(tries).toFixed(1), 'max', String(Math.max(0, ...tries)).padStart(2), open.length > 0 ? 'open ' + open.join(',') : '       ',
            (100 * mean(won.map(row => row.left))).toFixed(0).padStart(4) + ' %', mean(rows.map(row => row.rounds)).toFixed(0).padStart(4), mean(rows.map(row => row.rating)).toFixed(0).padStart(5),
            median(rows.map(row => row.money)).toFixed(0).padStart(7), mean(rows.map(row => row.rank)).toFixed(0).padStart(3));
    }
    for (const run of all) {
        const p = run.profile, rows = run.rows, used = {};
        for (const row of rows) if (!row.loan) used[row.type] = (used[row.type] || 0) + 1;
        const korvin = rows.findIndex(row => row.id === 'korvin' && row.won);
        console.log(String(run.seed).padStart(4), run.plan.padEnd(11), 'battles', String(rows.length).padStart(3), 'wins', String(rows.filter(row => row.won).length).padStart(3), 'until Korvin', korvin < 0 ? '-' : korvin + 1,
            'earned', rows.reduce((sum, row) => sum + row.pay, 0), 'rank', rankOf(p.xp), 'tanks', Object.keys(used).map(type => type + ' ' + used[type]).join(', '), run.over);
    }
}

// ---------------------------------------------------------------------------
// Single missions with real equipment
// ---------------------------------------------------------------------------

/** The same mission, a new attempt: different terrain, different hand. */
function again(profile, mission, n) {
    const p = JSON.parse(JSON.stringify(profile));
    if (mission.stages !== null) p.cup = null;
    const record = p.missions[mission.id];
    p.missions[mission.id] = record === undefined ? { tries: n, wins: 0, stars: 0, extras: [false, false, false] } : Object.assign(record, { tries: record.tries + n });
    return p;
}

const STAND_IN = { 'altes-moor': 'waldschrat', 'endlose-wache': 'gegenschlag' };

/** Equipment from a similarly hard mission. Everything before it counts as won so that the wanted one is open. */
function standIn(run, mission) {
    const start = run.first[STAND_IN[mission.id]];
    if (start === undefined) return undefined;
    const profile = JSON.parse(JSON.stringify(start.profile));
    for (const id of COUNTED) profile.missions[id] = Object.assign({ tries: 1, stars: 3 }, profile.missions[id], { wins: 1, extras: [true, true, true] });
    return Object.assign({}, start, { profile: profile });
}

export function probe(person, count, from, to, mode, source) {
    const all = runs(source || (person === 'tatenlos' ? 'geuebt' : person), 'soldat', 0), out = [];
    for (const mission of MISSIONS.slice(from, to)) {
        // Missions that never came up in the campaigns borrow the equipment of a similarly hard one.
        const starts = all.map(run => run.first[mission.id] || standIn(run, mission)).filter(Boolean);
        if (starts.length === 0) continue;
        let won = 0, rounds = 0;
        const left = [], byPlan = [];
        for (let g = 0; g < count; g += 1) {
            const start = starts[g % starts.length], p = again(start.profile, mission, 20 + g);
            p.difficulty = mode;
            const uid = start.uid, { end } = fightOnce(p, mission, uid, start.shells, person, 7000 + g);
            const slot = g % starts.length;
            byPlan[slot] = byPlan[slot] || [0, 0];
            byPlan[slot][1] += 1;
            rounds += end.round;
            if (end.result.won) {
                won += 1;
                byPlan[slot][0] += 1;
                left.push(end.tally.hpLeft / end.tally.hpMax);
            }
        }
        out.push({ id: mission.id, won: won, games: count });
        console.log(String(mission.number).padStart(3), mission.id.padEnd(18), 'tier', String(mission.tier).padStart(2), quota(won, count), ' rounds', (rounds / count).toFixed(0).padStart(2),
            ' HP left', (100 * mean(left)).toFixed(0).padStart(3) + ' %', ' per campaign', byPlan.map(entry => entry[0] + '/' + entry[1]).join(' '));
    }
    return out;
}

// ---------------------------------------------------------------------------
// Comparisons: same battles, different equipment
// ---------------------------------------------------------------------------

/** Profile that has won everything and drives exactly this tank. There is plenty of ammunition in stock. */
export function bench(type, fit, shells, perks) {
    const p = createProfile({ name: 'Probe', emblem: 'baer', tank: 'keiler', difficulty: 'soldat' }, 4711), vehicle = vehicleById(type);
    p.xp = 9000;
    p.perks = perks || [];
    p.vehicles[0] = Object.assign(p.vehicles[0], { type: type, name: vehicle.name, loadout: Object.assign(startLoadout(vehicle), fit), shells: shells });
    for (const shell of SHELLS) if (shell.id !== 'standard') p.shells[shell.id] = 30;
    for (const id of COUNTED) p.missions[id] = { tries: 0, wins: 1, stars: 1, extras: [false, false, false] };
    const reasons = fits(vehicle, p.vehicles[0].loadout, p.perks);
    if (reasons.length > 0) throw new Error(type + ': ' + reasons.join(' '));
    return p;
}

/** Equipment for the same money: the price of the tank is deducted from the same amount. */
function equalKit(type, purse) {
    const vehicle = vehicleById(type), plan = PLANS.filter(entry => entry.likes.includes(vehicle.klass))[0];
    let p = bench(type, {}, {}, []);
    p.money = purse - vehicle.price;
    p = dress(p, 1, p.money, { plan: plan, sense: 1, seed: 1 });
    return p.vehicles[0].loadout;
}

function cell(profile, id, games, base, shells, person) {
    const mission = missionById(id);
    let won = 0;
    for (let g = 0; g < games; g += 1) {
        const p = again(profile, mission, base + g), pack = shells || loadUp(p, 1, mission, { plan: PLANS[0], sense: 1, seed: 1 }).shells;
        if (fightOnce(p, mission, 1, pack, person || 'geuebt', base + g).end.result.won) won += 1;
    }
    return won;
}

export function table(title, rows, missions, games, base, person) {
    console.log(title + ', wins in % over ' + games + ' battles each, seed ' + base);
    console.log(''.padEnd(18) + missions.map(id => id.slice(0, 11).padStart(12)).join('') + '        Mean');
    for (const row of rows) {
        const wins = missions.map(id => 100 * cell(row.profile, id, games, base, row.shells ? row.shells(id) : null, person) / games);
        console.log(row.name.padEnd(18) + wins.map(value => value.toFixed(0).padStart(12)).join('') + mean(wins).toFixed(1).padStart(12));
    }
}

export const PLACES = ['wracks', 'umspannwerk', 'bergstation', 'fjordbruecke', 'packeis', 'lavatreppe', 'halle-null', 'gardequartier'];

/** Four plans for the same tank, all with full slots and about equally expensive (versuche/balance/preise.mjs). */
export const FITS = [
    ['Factory', {}],
    ['Fortress',{ panzerung: 'verbundplatten', motor: 'turbine', schutz: ['schildprojektor'], modul: ['werkstattkran', 'ersatzglieder'], ketten: 'panzerketten', neben: 'turmmg' }],
    ['Sniper',{ kanone: 'jagdrohr', ziel: 'waermeoptik', fahrwerk: 'hydraulik', motor: 'turbine', schutz: ['nebelbecher'], modul: ['funkpeiler', 'erdstuetzen'], neben: 'turmmg' }],
    ['Siege',{ kanone: 'sturmkanone', ziel: 'periskop', lager: 'grossmagazin', motor: 'turbine', neben: 'raketenrohr', schutz: ['abfangwerfer'], modul: ['ersatzmagazin', 'erdstuetzen'] }],
    ['Speed',{ kanone: 'langrohr', motor: 'turbine', ketten: 'verbundketten', fahrwerk: 'gelaendeschwinge', panzerung: 'leichtbau', ziel: 'schnittbild', neben: 'schwermg', schutz: ['nebelbecher'], tank: 'leichttank', modul: ['stossbatterie'] }]
];

const PROOF = {
    shells: [['spreng', 'wracks'], ['mehrfach', 'rathaus'], ['abprall', 'rathaus'], ['bohr', 'umspannwerk'], ['gelaende', 'wracks'], ['streu', 'hinterhalt'], ['rauch', 'rathaus'],
        ['splitter', 'hinterhalt'], ['emp', 'wracks'], ['brand', 'eiskoloss'], ['energie', 'eiskoloss'], ['lanze', 'korvin'], ['stoss', 'hinterhalt'], ['leucht', 'altes-moor']],
    parts: [['nebelbecher', 'hochofen'], ['nebelgenerator', 'hochofen'], ['loeschanlage', 'hochofen'], ['splitterschutz', 'hochofen'], ['abfangwerfer', 'wracks'], ['schildprojektor', 'wracks'],
        ['werkzeugkran', 'weisse-nacht'], ['werkstattkran', 'weisse-nacht'], ['bergewinde', 'hochofen'], ['raeumspaten', 'gardequartier'], ['kanister', 'packeis'], ['ersatzmagazin', 'weisse-nacht'],
        ['funkpeiler', 'archiv'], ['langmast', 'altes-moor'], ['spaeherdrohne', 'bergstation'], ['stossbatterie', 'gardequartier'], ['erdstuetzen', 'wracks'], ['ersatzglieder', 'altes-moor']]
};

const STUDIES = {
    klassen: (games, base) => table('Classes at 26 000 crowns each',['sperber', 'hirsch', 'auerochs', 'reiher', 'salamander', 'molch', 'polarlicht']
        .map(type => ({ name: type, profile: bench(type, equalKit(type, 26000), {}, []) })), PLACES, games, base),
    // Last argument: person, geuebt or stark
    ausstattung: (games, base) => table('Hirsch from the factory and four loadouts, ' +(process.argv[6] || 'geuebt'), FITS.map(([name, fit]) => ({ name: name, profile: bench('hirsch', fit, {}, []) })),
        PLACES, games, base, process.argv[6]),
    geschosse: (games, base) => {
        const profile = bench('hirsch', { kanone: 'wechselrohr', ziel: 'schnittbild', motor: 'turbine', neben: 'turmmg' }, {}, []);
        const strong = bench('polarlicht', { kanone: 'koppelspule', ziel: 'schnittbild' }, {}, []);
        const rows = [{ name: 'standard only',profile: profile, shells: () => ({}) }];
        for (const shell of SHELLS) {
            if (shell.id === 'standard') continue;
            const n = Math.floor(18 / shell.weight);
            rows.push({ name: n + ' ' + shell.short, profile: shell.calibre === 'energie' ? strong : profile, shells: () => ({ [shell.id]: Math.min(6, n) }) });
        }
        rows.push({ name: 'coil standard', profile: strong, shells: () => ({}) });
        table('One shell type, 18 slots in storage, at most six rounds',rows, ['wracks', 'hinterhalt', 'duenenfuerst', 'altes-moor', 'stollen', 'archiv', 'grat', 'rathaus', 'fjordbruecke', 'eiskoloss', 'halle-null', 'korvin'], games, base);
    },
    // Confirmation with a fresh seed: per row one part or projectile at the place that the tables pointed to
    nachweis: (games, base) => {
        const rifle = bench('hirsch', { kanone: 'wechselrohr', ziel: 'schnittbild', motor: 'turbine', neben: 'turmmg' }, {}, []);
        const coil = bench('polarlicht', { kanone: 'koppelspule', ziel: 'schnittbild' }, {}, []);
        const gear = { kanone: 'langrohr', ziel: 'schnittbild', motor: 'turbine' };
        let sound = 0;
        // Last argument: geschosse, teile or individual IDs separated by commas
        const known = {}, wish = (process.argv[6] || 'geschosse,teile').split(',');
        const shells = PROOF.shells.filter(entry => wish.includes('geschosse') || wish.includes(entry[0])), parts = PROOF.parts.filter(entry => wish.includes('teile') || wish.includes(entry[0]));
        const count = (kit, id) => {
            const key = JSON.stringify([kit[0].vehicles[0].type, kit[0].vehicles[0].loadout, kit[1], id]);
            if (known[key] === undefined) known[key] = cell(kit[0], id, games, base, kit[1]);
            return known[key];
        };
        const row = (name, id, first, second) => {
            const a = count(first, id), b = count(second, id);
            const p = (a + b) / (2 * games), z = (a - b) / Math.sqrt(Math.max(1e-9, 2 * games * p * (1 - p)));
            if (z > 1.64) sound += 1;
            console.log(name.padEnd(18), id.padEnd(14), 'with', String(Math.round(100 * a / games)).padStart(3), '%  without', String(Math.round(100 * b / games)).padStart(3), '%  z', z.toFixed(1).padStart(5));
        };
        console.log('Fresh seed ' + base + ', ' + games + ' battles each with and without. z from 1.64 counts as established, one-sided (5 %)');
        for (const [id, place] of shells) {
            const shell = shellById(id), own = shell.calibre === 'energie' ? coil : rifle;
            row(shell.short, place, [own, { [id]: Math.min(6, Math.floor(18 / shell.weight)) }], [own, {}]);
        }
        for (const [id, place] of parts) {
            // Struts belong under a large barrel
            const own = id === 'erdstuetzen' ? Object.assign({}, gear, { kanone: 'sturmkanone' }) : gear;
            row(id, place, [bench('hirsch', Object.assign({}, own, { [componentById(id).slot]: [id] }), {}, []), null], [bench('hirsch', own, {}, []), null]);
        }
        console.log(sound + ' of ' + (shells.length + parts.length) + ' established');
    },
    nischen: (games, base) => {
        const gear = { kanone: 'langrohr', ziel: 'schnittbild', motor: 'turbine' }, rows = [['none', {}]];
        for (const id of ['nebelbecher', 'nebelgenerator', 'loeschanlage']) rows.push([id, { schutz: [id] }]);
        for (const id of ['bergewinde', 'kanister', 'ersatzmagazin', 'funkpeiler', 'langmast', 'erdstuetzen', 'ersatzglieder']) rows.push([id, { modul: [id] }]);
        table('The same parts at difficult places',rows.map(([name, fit]) => ({ name: name, profile: bench('hirsch', Object.assign({}, gear, fit), {}, []) })),
            ['altes-moor', 'archiv', 'packeis', 'lavatreppe', 'aschenfeld', 'halle-null'], games, base);
    },
    faehigkeiten: (games, base) => {
        const gear = { kanone: 'langrohr', ziel: 'schnittbild', motor: 'turbine' }, rows = [['none', {}]];
        for (const id of ['nebelbecher', 'nebelgenerator', 'loeschanlage', 'splitterschutz','abfangwerfer', 'schildprojektor']) rows.push([id, { schutz: [id] }]);
        for (const id of ['werkzeugkran', 'werkstattkran', 'bergewinde', 'raeumspaten', 'kanister', 'ersatzmagazin', 'funkpeiler', 'langmast', 'spaeherdrohne', 'stossbatterie', 'erdstuetzen', 'ersatzglieder']) rows.push([id, { modul: [id] }]);
        table('Hirsch with one protection system or module',rows.map(([name, fit]) => ({ name: name, profile: bench('hirsch', Object.assign({}, gear, fit), {}, []) })),
            ['wracks', 'hochofen', 'bergstation', 'dachlinie', 'weisse-nacht', 'gardequartier'], games, base);
    }
};

// ---------------------------------------------------------------------------
// Invocation
// ---------------------------------------------------------------------------

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('eisenwall-kampagne.mjs')) {
    const a = process.argv.slice(2), begin = performance.now();
    const jobs = {
        feldzug: () => { for (const seed of (a[2] || '1').split(',')) campaign(a[1] || 'geuebt', Number(seed), Number(a[3]) || 30, a[4] || 'soldat', Number(a[5]) || 0); },
        bericht: () => report(a[1] || 'geuebt', a[2] || 'soldat', Number(a[3]) || 0),
        vergleich: () => STUDIES[a[1]](Number(a[2]) || 20, Number(a[3]) || 100),
        probe: () => probe(a[1] || 'geuebt', Number(a[2]) || 10, Number(a[3]) || 0, Number(a[4]) || MISSIONS.length, a[5] || 'soldat', a[6])
    };
    if (jobs[a[0]] === undefined) console.log('Usage: eisenwall-kampagne.mjs ' + Object.keys(jobs).join('|') + ', arguments are described at the top of the file');
    else {
        jobs[a[0]]();
        console.log('Time', ((performance.now() - begin) / 1000).toFixed(1), 's');
    }
}

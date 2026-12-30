// Real battles of the campaign for the test of playing field, desk and panels. Runs in Node and in Qt.
//   fresh() midway() late() wide()   player profiles: new, mid-campaign, late and late with very long names
//   open(profile, mission, seed)     battle of this mission. Missions required before it count as won
//   crowd(profile, seed)            eight units on the field
//   play(battle, brain, test)        both sides play until test(view) holds on the player's turn or it is over
//   foesAct(battle, brain, stop)     only the opponents act, stop(report) halts after this report
//   settle(view)                     short form of a situation for error messages

import { createProfile } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs';
import { MISSIONS, buildSetup } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs';
import { VEHICLES, vehicleById } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs';
import { partsFor } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/components.mjs';
import { startLoadout, swap, fits, statsOf } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs';
import { SHELLS, accepts } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs';
import { RANKS, perkCost } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/perks.mjs';
import { createBattle } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/battle.mjs';
import { orderFor, MOST_STEPS } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/ai.mjs';

const OWN = { level: 'fortgeschritten', style: 'stationaer', traits: [], error: 1 };

function learn(p, ids) {
    p.perks = ids;
    p.spent = perkCost(ids);
}

function win(p, ids) {
    for (const id of ids) p.missions[id] = { tries: 1, wins: 1, stars: 2, extras: [true, false, false], best: { turns: 9, hits: 50, taken: 20 } };
}

/** Fills every slot with the last part that weight and power still allow. */
function equip(own, perks) {
    const type = vehicleById(own.type);
    for (const slot of ['neben', 'modul', 'modul', 'schutz', 'schutz', 'ziel', 'lager']) {
        const list = own.loadout[slot];
        if (type.plugs[slot] === 0 || (Array.isArray(list) && list.length >= type.plugs[slot])) continue;
        for (const part of partsFor(slot).slice().reverse()) {
            const next = swap(own.loadout, slot, part.id, Array.isArray(list) ? list.length : undefined);
            if (Array.isArray(list) && list.includes(part.id)) continue;
            if (fits(type, next, perks).length > 0) continue;
            own.loadout = next;
            break;
        }
    }
    return own;
}

function pack(p, own, each) {
    const stats = statsOf(vehicleById(own.type), own.loadout, p.perks, {});
    let room = stats.cargo;
    own.shells = {};
    for (const shell of SHELLS) {
        if (shell.id === 'standard' || !accepts(stats.calibres, shell)) continue;
        const n = Math.min(each, Math.floor(room / shell.weight));
        if (n <= 0) continue;
        own.shells[shell.id] = n;
        room -= n * shell.weight;
    }
}

export function fresh() {
    return createProfile({ name: 'Wacholder', tank: 'keiler' }, 11);
}

export function midway() {
    const p = fresh();
    p.xp = RANKS[8].xp + 260;
    p.money = 3460;
    learn(p, ['ruhige-hand', 'weitblick', 'feinarbeit', 'dichte-naehte', 'leichtbau', 'feilschen']);
    p.vehicles[0].name = 'Alter Fritz';
    equip(p.vehicles[0], p.perks);
    p.shells = { spreng: 5, abprall: 2, splitter: 3, rauch: 2 };
    pack(p, p.vehicles[0], 2);
    win(p, MISSIONS.slice(0, 12).map(entry => entry.id));
    return p;
}

/** type = tank with which it goes into battle. */
export function late(type) {
    const p = fresh();
    p.xp = 48210;
    p.money = 184350;
    learn(p, ['ruhige-hand', 'weitblick', 'feinarbeit', 'ballistik', 'meisterschuss', 'dichte-naehte', 'schraege-platten', 'dickhaut', 'schotten',
        'leichtbau', 'sparschaltung', 'netzausbau']);
    for (const shell of SHELLS) if (shell.id !== 'standard') p.shells[shell.id] = 20;
    p.vehicles = VEHICLES.map((vehicle, n) => {
        const own = equip({
            uid: n + 1, type: vehicle.id, name: vehicle.name, hp: 1, loadout: startLoadout(vehicle), sets: [], paint: ['oliv', 'schnee', 'tanne'][n % 3],
            camo: ['keine', 'flecken', 'splitter'][n % 3], tint: 'blau', shells: {}, log: { missions: 9, wins: 7, kills: 12, damage: 900, taken: 500 }
        }, p.perks);
        pack(p, own, 2);
        return own;
    });
    p.active = VEHICLES.findIndex(vehicle => vehicle.id === (type || 'hirsch')) + 1;
    win(p, MISSIONS.filter(entry => entry.stages === null).map(entry => entry.id));
    return p;
}

export function wide(type) {
    const p = late(type);
    p.name = 'WWWWWWWWWWWWWW';
    for (const own of p.vehicles) own.name = 'WWWWWWWWWWWWWW';
    return p;
}

export function open(profile, mission, seed) {
    const p = JSON.parse(JSON.stringify(profile));
    win(p, MISSIONS.filter(entry => entry.id !== mission && entry.stages === null).map(entry => entry.id));
    const built = buildSetup(p, mission, null);
    if (!built.ok) throw new Error(mission + ': ' + built.reason);
    return createBattle(built.setup, seed || 7);
}

/** Full field: eight units side by side, two own buildings, one boss, plus turrets and tanks. */
export function crowd(profile, seed) {
    const p = JSON.parse(JSON.stringify(profile));
    win(p, MISSIONS.filter(entry => entry.stages === null).map(entry => entry.id));
    const units = id => buildSetup(p, id, null).setup.units, setup = buildSetup(p, 'letzte-linie', null).setup;
    const home = units('rathaus').filter(unit => unit.side === 0 && unit.kind === 'bau')[0];
    const more = units('gardequartier').filter(unit => unit.side === 1), boss = units('korvin').filter(unit => unit.boss !== null)[0];
    const list = [setup.units[0], home].concat(setup.units.filter(unit => unit.kind === 'bau').slice(0, 3), more.slice(0, 2), [boss]);
    setup.units = list.map((unit, n) => Object.assign({}, unit, { wave: 0, place: [0.06, 0.17, 0.4, 0.62, 0.95, 0.5, 0.73, 0.85][n] }));
    setup.goal = { kind: 'vernichten' };
    const battle = createBattle(setup, seed || 7);
    if (battle === null) throw new Error('volles Feld nicht spielbar');
    return battle;
}
function step(battle, brain, refused, own) {
    const unit = battle.view().tanks[battle.view().active];
    brain.begin(orderFor(battle.view(), battle.terrain(), refused, unit.own ? own : undefined));
    let answer = brain.step(40);
    while (!answer.done) answer = brain.step(40);
    let report = null;
    for (const move of answer.moves) {
        const result = battle[move.act](move.value);
        if (!result.ok) {
            refused.push(move.act === 'useAbility' || move.act === 'load' ? move.value : move.act);
            break;
        }
        if (result.report) report = result.report;
    }
    return report;
}

/** Plays the turn of the unit to move. stop(report) -> true halts after this report and returns it. */
function turn(battle, brain, stop) {
    const nr = battle.view().turn, refused = [];
    for (let n = 0; battle.view().phase === 'zug' && battle.view().turn === nr; n += 1) {
        const report = n >= MOST_STEPS ? battle.endTurn(nr).report : step(battle, brain, refused, OWN);
        if (report && stop && stop(report)) return report;
    }
    return null;
}

export function foesAct(battle, brain, stop) {
    while (battle.view().phase === 'zug' && !battle.view().tanks[battle.view().active].own) {
        const report = turn(battle, brain, stop);
        if (report) return report;
    }
    return null;
}

export function play(battle, brain, test) {
    for (let n = 0; n < 400 && battle.view().phase === 'zug'; n += 1) {
        const view = battle.view();
        if (view.tanks[view.active].own && test(view)) return true;
        turn(battle, brain, null);
    }
    return false;
}

export function settle(view) {
    return view.mission + ' Runde ' + view.round + ' Zug ' + view.turn;
}

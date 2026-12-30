// Player profiles for the tests of the "Skills" and "Act" pages. All pass readProfile().
//   fresh()     newly created
//   midway()    in the middle of the campaign: rank 9, three tanks, some skills, two points free
//   late()      after two New campaigns +: 24 tanks, many rare parts, all statistics large
//   wide()      like late(), but all names made of fourteen wide characters
//   leaning()   the installation depends on a skill, so resetting is not possible

import { createProfile } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs';
import { MISSIONS } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs';
import { VEHICLES, vehicleById } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs';
import { COMPONENTS, partsFor } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/components.mjs';
import { SHELLS } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs';
import { AWARDS } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/awards.mjs';
import { PAINTS, CAMOS } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/paints.mjs';
import { startLoadout, swap, fits } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs';
import { RANKS, perkCost } from '../../../modules/ch.paperhub.panzerschlacht/rules/campaign/perks.mjs';

const PAINT = ['oliv', 'sand', 'stahl', 'rost'];

function owned(uid, type, name, scale) {
    return {
        uid: uid, type: type, name: name || vehicleById(type).name, hp: uid % 3 === 0 ? 0.62 : 1, loadout: startLoadout(vehicleById(type)), sets: [],
        paint: PAINT[uid % PAINT.length], camo: 'keine', tint: 'blau', shells: {},
        log: { missions: 7 * scale + uid, wins: 5 * scale + uid, kills: 11 * scale + uid, damage: 940 * scale + 13 * uid, taken: 610 * scale + 7 * uid }
    };
}

/** Installs whatever slots, power and weight allow: per slot the last valid part. */
function equip(own, perks) {
    const type = vehicleById(own.type);
    for (const slot of ['neben', 'schutz', 'modul', 'ziel', 'lager', 'tank']) {
        if (type.plugs[slot] === 0) continue;
        const parts = partsFor(slot).slice().reverse();
        for (const part of parts) {
            const next = swap(own.loadout, slot, part.id);
            if (fits(type, next, perks).length > 0) continue;
            own.loadout = next;
            break;
        }
    }
    return own;
}

function learn(p, ids) {
    p.perks = ids;
    p.spent = perkCost(ids);
}

function win(p, ids, stars) {
    ids.forEach((id, n) => {
        const star = stars === 0 ? 1 + n % 3 : stars;
        p.missions[id] = {
            tries: 1 + n % 4, wins: 1, stars: star, extras: [star > 1, star > 2, star > 2],
            best: { turns: 4 + n % 17, hits: 38 + n % 60, taken: 7 * (n % 13) }
        };
    });
}

function count(p, scale) {
    const s = p.stats;
    Object.assign(s, {
        battles: 31 * scale, wins: 24 * scale, losses: 7 * scale, streak: 3, turns: 260 * scale, shots: 330 * scale, hits: 171 * scale, direct: 80 * scale,
        damage: 6120 * scale, taken: 2740 * scale, kills: 58 * scale, bosses: 3 * scale, builds: 9 * scale, falls: 4 * scale, driven: 7400 * scale,
        abilities: 22 * scale, clean: 2 * scale, plain: 3 * scale, hard: 0, cups: scale - 1, challenges: 0, earned: 21800 * scale, spent: 19900 * scale, repaired: 860 * scale
    });
    p.settled = s.battles;
    p.records = {
        wucht: { value: 74 + scale, mission: 'torwart', vehicle: p.vehicles[0].name }, gruppe: { value: 2, mission: 'zwei-am-hang', vehicle: p.vehicles[0].name },
        schaden: { value: 380 + 10 * scale, mission: 'torwart', vehicle: p.vehicles[0].name }, gegner: { value: 5, mission: 'nachhut', vehicle: p.vehicles[0].name },
        zuege: { value: 3, mission: 'erste-spur', vehicle: p.vehicles[0].name }, quote: { value: 83, mission: 'regenfront', vehicle: p.vehicles[0].name },
        strecke: { value: 912, mission: 'talspeicher', vehicle: p.vehicles[0].name }, lohn: { value: 2140, mission: 'torwart', vehicle: p.vehicles[0].name },
        serie: { value: 7, mission: 'nachhut', vehicle: p.vehicles[0].name }
    };
}

function award(p) {
    AWARDS.forEach((entry, n) => {
        if (entry.count(p) >= entry.goal) p.awards[entry.id] = Math.min(p.settled, 1 + 2 * n);
    });
    return p;
}

export function fresh() {
    return createProfile({ name: 'Wacholder', tank: 'keiler' }, 11);
}

export function midway() {
    const p = fresh();
    p.xp = RANKS[8].xp + 260;
    p.money = 3460;
    for (const id of PAINT) if (!p.unlocked.paints.includes(id)) p.unlocked.paints.push(id);
    learn(p, ['ruhige-hand', 'weitblick', 'feinarbeit', 'dichte-naehte', 'leichtbau', 'feilschen']);
    p.vehicles = [equip(owned(1, 'keiler', 'Alter Fritz', 3), p.perks), owned(2, 'luchs', '', 1), owned(3, 'wisent', '', 2)];
    p.active = 1;
    p.vehicles[0].shells = { spreng: 2 };
    p.shells = { spreng: 5, abprall: 2, splitter: 3 };
    p.parts = { periskop: 1, adlerauge: 1 };
    win(p, ['erste-spur', 'zwei-am-hang', 'talspeicher', 'nachhut', 'regenfront', 'torwart', 'holzfaeller'].filter(id => MISSIONS.some(entry => entry.id === id)), 0);
    count(p, 1);
    p.stats.shells = { standard: 212, spreng: 51, abprall: 27, mehrfach: 18, splitter: 9, rauch: 2 };
    p.stats.shellHits = { standard: 104, spreng: 31, abprall: 11, mehrfach: 12, splitter: 5, rauch: 0 };
    return award(p);
}

export function late() {
    const p = fresh();
    p.ng = 2;
    p.xp = 48210;
    p.money = 184350;
    learn(p, ['ruhige-hand', 'weitblick', 'feinarbeit', 'ballistik', 'meisterschuss', 'dichte-naehte', 'schraege-platten', 'dickhaut', 'schotten',
        'leichtbau', 'sparschaltung', 'netzausbau']);
    p.unlocked.paints = PAINTS.filter(entry => entry.source !== 'gegner').map(entry => entry.id);
    p.unlocked.camos = CAMOS.filter(entry => entry.source !== 'gegner').map(entry => entry.id);
    p.vehicles = VEHICLES.concat(VEHICLES.slice(0, 3)).map((vehicle, n) => equip(owned(n + 1, vehicle.id, '', 9), p.perks));
    p.active = 3;
    p.parts = {};
    for (const part of COMPONENTS) if (part.rarity !== 'normal' && part.id !== 'schwarmdrohnen') p.parts[part.id] = 1;
    p.shells = { spreng: 40, energie: 12 };
    win(p, MISSIONS.map(entry => entry.id), 3);
    count(p, 14);
    p.stats.shells = {};
    p.stats.shellHits = {};
    SHELLS.forEach((shell, n) => { p.stats.shells[shell.id] = 2310 - 150 * n; p.stats.shellHits[shell.id] = 1200 - 85 * n; });
    p.records.stufe = { value: 11, mission: 'endlose-wache', vehicle: 'Gewitter' };
    return award(p);
}

export function wide() {
    const p = late(), name = 'WWWWWWWWWWWWWW';
    p.name = name;
    for (const own of p.vehicles) own.name = name;
    for (const id of Object.keys(p.records)) p.records[id].vehicle = name;
    return p;
}

/** Looks for an installation on the Keiler that only has enough power with "Savings". */
export function leaning() {
    const p = midway();
    learn(p, ['leichtbau', 'sparschaltung', 'netzausbau']);
    const own = owned(1, 'keiler', 'Alter Fritz', 3), type = vehicleById('keiler');
    const tried = loadout => fits(type, loadout, p.perks).length === 0;
    for (const slot of ['neben', 'modul', 'schutz', 'ziel', 'lager', 'tank', 'panzerung', 'kanone']) {
        for (const part of partsFor(slot)) {
            const next = swap(own.loadout, slot, part.id, slot === 'schutz' || slot === 'modul' ? 0 : undefined);
            if (!tried(next)) continue;
            own.loadout = next;
            if (fits(type, next, []).length > 0) {
                p.vehicles[0] = own;
                return p;
            }
        }
    }
    return p;
}

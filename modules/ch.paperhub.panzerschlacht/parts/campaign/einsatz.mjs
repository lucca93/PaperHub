// Data for map, briefing and debriefing. Only reads profile and rules, changes nothing.
//
// MAP
//   spotsOf(profile)            visible mission points: [{ id, x, y, kind, state, near, stars, type }]
//          kind   'haupt' | 'neben' | 'boss' | 'turnier' | 'stufe' (challenge) | 'fund' (hidden mission)
//          state  as stateOf(), near = one of the required missions is won or open
//   roadsOf(profile, spots)     [{ points, state }] state 'gewonnen' | 'offen' | 'gesperrt'
//   spotAt(spots, x, y)         nearest point to a tap or null
//   firstChoice(profile, id)    mission chosen on opening. id = wish or empty
//   needsOf(profile, id)        { any, list: [{ id, name, won, known }] } what opens a locked mission
//   finished(profile)           true as soon as the campaign is won
//   typeName(type), kindName(kind), areasOf(profile) for TopBar, campaignOf(profile) { won, total, stars, most }
//   figuresOf(profile, briefing, uid, own)   participants for Scenery
// BRIEFING
//   fitOf(profile, id, uid, pack)   { grade 0..3, word, mark, reasons: [{ good, text }] } suitability of a tank
//   usualLoad(profile, id, uid)     load without further action, suggestLoad(…) suggestion from the supply
//   loadable(…), loadLimit(…), loadRows(…)   types to choose, reason for "no more", rows for display
//   fixedLoad(profile, id)          true for a provided tank or a running tournament
//   missingOf(profile, id, uid)     [{ id, name, count }] wished ammunition that is missing in storage
//   mergedWish(profile, id, uid, touched)   new wished load that safely fits into storage
//   affordableRepair(profile, own)  { to, price } as far as the money goes, null = nothing to do or no money
//   rewardList(profile, id)         { money, xp, again, stage, items: [{ kind, id, name, note, picture }] }
//          In the tournament the reward applies to the cup, stage is the crowns for every stage win before it.
//   extraRows(profile, brief)       { note, list: [{ text, mark }] } bonus goals, mark as in TickBox
//   pictureOf(kind, id)             file name in art/campaign/ for an item
// DEBRIEFING
//   adviceFor(profile, id, result, tally, settlement)   at most two sentences from the course of the battle
//   newsOf(gained, room)        rows for "Neu" that fit into room pixels: [{ kind: item | mission | note, id, text, sign, picture }]

import { MISSIONS, missionById, stateOf, routes, variantOf, foesOf, vehicleFor, packFor, progressOf, mountsOf } from '../../rules/campaign/missions.mjs';
import { pointsOf } from '../../rules/campaign/profile.mjs';
import { buildingById } from '../../rules/campaign/buildings.mjs';
import { foeById } from '../../rules/campaign/foes.mjs';
import { vehicleById } from '../../rules/campaign/vehicles.mjs';
import { componentById } from '../../rules/campaign/components.mjs';
import { SHELLS, shellById, accepts } from '../../rules/campaign/shells.mjs';
import { ratingOf, fitsShells, fits, cargoOf } from '../../rules/campaign/fleet.mjs';
import { repairPrice, itemName, owns, PAY } from '../../rules/campaign/rewards.mjs';
import { weatherById } from '../../rules/campaign/weather.mjs';
import { landById } from '../../rules/lands.mjs';

const TYPES = {
    duell: 'Duell', mehrere: 'Mehrere Gegner', ueberleben: 'Überleben', verteidigung: 'Verteidigung', zerstoerung: 'Zerstörung',
    knapp: 'Knappe Munition', vorgabe: 'Gestellter Panzer', wetter: 'Schwieriges Wetter', boss: 'Bosskampf', turnier: 'Turnier'
};
const KINDS = {
    haupt: 'Hauptmission', neben: 'Nebenmission', boss: 'Bosskampf', turnier: 'Turnier', stufe: 'Herausforderung', fund: 'Versteckte Mission'
};

export function typeName(type) { return TYPES[type] || ''; }
export function kindName(kind) { return KINDS[kind] || ''; }

// ---------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------

export function kindOf(entry) {
    if (entry.repeat) return 'stufe';
    if (entry.stages !== null) return 'turnier';
    if (entry.hidden !== null) return 'fund';
    return entry.boss ? 'boss' : entry.side ? 'neben' : 'haupt';
}

function reachable(state) {
    return state === 'offen' || state === 'gewonnen';
}

export function spotsOf(profile) {
    const states = {}, regions = {};
    for (const entry of MISSIONS) {
        states[entry.id] = stateOf(profile, entry.id);
        if (reachable(states[entry.id]) && !entry.repeat) regions[entry.region] = true;
    }
    const spots = [];
    for (const entry of MISSIONS) {
        const state = states[entry.id];
        // Challenges only appear in the endgame, hidden things only once the region is reached.
        if (entry.repeat && !reachable(state)) continue;
        if (state === 'geheim' && !regions[entry.region]) continue;
        const record = profile.missions[entry.id];
        spots.push({
            id: entry.id, x: entry.at[0], y: entry.at[1], kind: kindOf(entry), state: state, type: entry.type,
            near: reachable(state) || state === 'geheim' || entry.needs.some(group => group.some(id => reachable(states[id]))),
            stars: record === undefined ? 0 : record.stars
        });
    }
    return spots;
}

export function roadsOf(profile, spots) {
    const known = {};
    for (const spot of spots) known[spot.id] = spot;
    return routes().filter(road => known[road.from] && known[road.to]).map(road => {
        const from = known[road.from].state, to = known[road.to].state;
        return { from: road.from, to: road.to, points: road.points, state: from !== 'gewonnen' || !reachable(to) ? 'gesperrt' : to };
    });
}

/** A tap still counts this far from the center. The points are at least 104 apart. */
export const NEAR = 84;

export function spotAt(spots, x, y) {
    let best = null, least = NEAR * NEAR;
    for (const spot of spots) {
        const away = (spot.x - x) * (spot.x - x) + (spot.y - y) * (spot.y - y);
        if (away < least) { best = spot; least = away; }
    }
    return best;
}

export function finished(profile) {
    return profile.missions.korvin !== undefined && profile.missions.korvin.wins > 0;
}

export function firstChoice(profile, id) {
    const spots = spotsOf(profile);
    if (id && spots.some(spot => spot.id === id)) return id;
    if (profile.cup !== null) return profile.cup.mission;
    const open = kinds => spots.filter(spot => spot.state === 'offen' && kinds.includes(spot.kind)).map(spot => spot.id);
    const main = open(['haupt', 'boss']);
    // Unlocked last means: that is where things just continued.
    for (let n = profile.news.length - 1; n >= 0; n -= 1) {
        if (profile.news[n].kind === 'mission' && main.includes(profile.news[n].id)) return profile.news[n].id;
    }
    let best = '', most = -1;
    for (const one of main) {
        const region = missionById(one).region;
        const wins = MISSIONS.filter(entry => entry.region === region && stateOf(profile, entry.id) === 'gewonnen').length;
        if (wins > most) { best = one; most = wins; }
    }
    return best || open(['fund', 'neben'])[0] || open(['turnier'])[0] || open(['stufe'])[0] || 'korvin';
}

export function needsOf(profile, id) {
    const entry = missionById(id), list = [];
    for (const group of entry.needs) for (const need of group) {
        if (list.some(row => row.id === need)) continue;
        list.push({ id: need, name: missionById(need).name, won: stateOf(profile, need) === 'gewonnen', open: stateOf(profile, need) === 'offen' });
    }
    return { any: entry.needs.length > 1, list: list };
}

/** Areas for the header bar, with the number of free skill points. */
export function areasOf(profile) {
    return [
        { id: 'garage', text: 'Garage', sign: 'garage' }, { id: 'haendler', text: 'Händler', sign: 'shop' },
        { id: 'fertigkeiten', text: 'Fertigkeiten', sign: 'tree', count: Math.max(0, pointsOf(profile).free) }, { id: 'akte', text: 'Akte', sign: 'file' }
    ];
}

/**
 * Participants for the situation picture, from left to right. own = show own tank and own structures.
 * foe is the number in briefing().foes or -1, note the sentence about the structure.
 */
export function figuresOf(profile, brief, uid, own) {
    const entry = missionById(brief.id), now = variantOf(profile, entry), list = [];
    const add = (place, figure) => list.push({ place: place, n: list.length, figure: Object.assign({ look: null, build: '', size: 1, tag: '', foe: -1, note: '', target: false, mine: false }, figure) });
    if (own) {
        const vehicle = vehicleFor(profile, entry, uid);
        add(0.24, {
            kind: 'panzer', side: 0, mine: true, name: 'Du', tag: vehicleById(vehicle.type).name,
            look: { type: vehicle.type, paint: vehicle.paint, camo: vehicle.camo, tint: vehicle.tint, emblem: profile.emblem, mounts: mountsOf(vehicle.loadout) }
        });
    }
    now.builds.forEach(bau => {
        if (bau.side === 0 && !own) return;
        const kind = buildingById(bau.kind);
        add(bau.place, {
            kind: 'bau', side: bau.side, build: bau.kind, name: bau.name, target: bau.target, note: kind.note,
            tag: bau.side === 0 ? 'Beschützen' : bau.target ? 'Ziel' : bau.kind === 'geschuetzturm' ? 'Schiesst mit' : 'Bau'
        });
    });
    now.foes.forEach((slot, n) => {
        const foe = brief.foes[n], data = foeById(slot.id);
        add(slot.place, {
            kind: 'panzer', side: 1, look: foe.look, name: foe.name, foe: n, size: foe.boss ? data.stats.size : vehicleById(data.vehicle).size,
            tag: slot.wave === 0 ? foe.levelName : now.goal.waveEvery ? 'Ab Runde ' + (1 + slot.wave * now.goal.waveEvery) : 'Verstärkung'
        });
    });
    return list.sort((a, b) => a.place - b.place || a.n - b.n).map(row => row.figure);
}

// ---------------------------------------------------------------------------
// Briefing
// ---------------------------------------------------------------------------

const LEVEL_WEIGHT = { anfaenger: 0.55, fortgeschritten: 0.8, veteran: 1, elite: 1.15 };
/** Whoever arrives later does not shoot from the start. */
const WAVE_WEIGHT = 0.55;
const TOWER = 45;

/** How much resistance is waiting, on the scale of the combat value (100 = Keiler from the factory). */
export function resistanceOf(profile, id) {
    const now = variantOf(profile, missionById(id));
    let sum = 0;
    for (const foe of foesOf(profile, id)) sum += foe.rating * LEVEL_WEIGHT[foe.level] * (foe.wave > 0 ? WAVE_WEIGHT : 1);
    for (const bau of now.builds) if (bau.side === 1 && bau.kind === 'geschuetzturm') sum += TOWER;
    return sum;
}

const GRADES = [
    { least: 1.15, word: 'Klar im Vorteil', mark: 'check' },
    { least: 0.75, word: 'Gut geeignet', mark: 'check' },
    { least: 0.5, word: 'Wird schwierig', mark: 'warn' },
    { least: 0, word: 'Klar unterlegen', mark: 'warn' }
];

/** Below this condition the briefing always advises repair first. */
const WORN = 0.5;

/** «Brandgeschoss» becomes «Brandgeschosse», «Geländesprengladung» becomes «Geländesprengladungen». */
export function manyShells(id) {
    const name = shellById(id).name;
    return name + (name.endsWith('ung') ? 'en' : 'e');
}

export function fitOf(profile, id, uid, pack) {
    const entry = missionById(id), now = variantOf(profile, entry), vehicle = vehicleFor(profile, entry, uid);
    const stats = vehicle.stats, type = vehicleById(vehicle.type), land = landById(now.land), weather = weatherById(now.weather);
    const cannot = fits(type, vehicle.loadout, profile.perks);
    if (cannot.length > 0) return { grade: 3, share: 0, word: 'Nicht einsatzbereit', mark: 'warn', reasons: [{ good: false, text: cannot[0] }] };
    const share = ratingOf(stats) * (0.35 + 0.65 * vehicle.hp) / Math.max(1, resistanceOf(profile, id));
    const grade = GRADES.findIndex(step => share >= step.least);
    const bad = [], good = [];

    if (vehicle.hp < 0.75) bad.push('Nur ' + Math.round(vehicle.hp * 100) + ' % Zustand, repariere ihn vorher.');
    const has = shell => (pack[shell] || 0) + (now.rules.given[shell] || 0) > 0 && accepts(stats.calibres, shellById(shell));
    for (const shell of Object.keys(now.rules.given)) {
        if (!accepts(stats.calibres, shellById(shell))) bad.push('Die gestellten ' + manyShells(shell) + ' passen nicht ins Rohr.');
    }
    for (const slot of now.foes) {
        const foe = foeById(slot.id);
        if (!foe.boss) continue;
        for (const rule of foe.boss.rules) {
            const useful = (rule.shells || []).filter(shell => shellById(shell) !== null);
            if (useful.length === 0) continue;
            const aboard = useful.filter(has), possible = useful.filter(shell => accepts(stats.calibres, shellById(shell)));
            if (aboard.length > 0) good.push('Hat ' + manyShells(aboard[0]) + ' gegen die Schwachstelle.');
            else if (possible.length > 0) bad.push('Lade ' + manyShells(possible[0]) + ', sie treffen die Schwachstelle.');
            else if (!useful.some(shell => now.rules.given[shell])) bad.push(manyShells(useful[0]) + ' passen nicht ins Rohr.');
        }
    }
    if (weather.preview < 0.7 && stats.preview < 0.3 && !has('leucht')) bad.push('Sieht bei ' + weather.name + ' wenig. Leuchtgeschosse helfen.');
    else if (weather.preview < 0.7 && stats.preview >= 0.3) good.push('Sieht auch bei ' + weather.name + ' noch weit.');
    const hold = stats.hp * vehicle.hp / (1 - stats.armor);
    const long = now.goal.kind === 'ueberleben' || now.goal.kind === 'verteidigen';
    if (long && hold < 100) bad.push('Dünne Haut für ' + now.goal.rounds + ' Runden.');
    else if (hold >= 145) good.push('Hält viele Treffer aus.');
    if (land.id === 'alpen' || land.id === 'huegel' || land.id === 'wald') {
        if (stats.climb >= 38) good.push('Kommt steile Hänge hinauf.');
        else if (stats.climb < 31 && land.id === 'alpen') bad.push('Kommt steile Hänge nicht hinauf.');
    }
    if (weather.spread > 1 && stats.spread > 2) bad.push('Streut bei ' + weather.name + ' noch stärker.');
    if (stats.ap >= 4) good.push('Hat nach dem Schuss noch ' + (stats.ap - 2) + ' Aktionspunkte.');
    if (stats.preview >= 0.35) good.push('Sieht viel von der Flugbahn.');
    if (stats.spread <= 1.2) good.push('Trifft sehr genau.');
    const rows = (grade >= 2 && vehicle.hp >= 0.75 ? [{ good: false, general: true, text: now.foes.length > 1 ? 'Die Gegner sind zusammen stärker.' : 'Der Gegner ist stärker.' }] : [])
        .concat(bad.slice(0, 2).map(text => ({ good: false, text: text }))).concat(good.map(text => ({ good: true, text: text })));
    if (rows.length === 0) rows.push({ good: true, text: type.pro });
    // A half-destroyed tank is never called suitable, even if its values would still suffice.
    const seen = vehicle.hp < WORN && grade < 2 ? { grade: 2, word: 'Geht', mark: 'warn' } : { grade: grade, word: GRADES[grade].word, mark: GRADES[grade].mark };
    return { grade: seen.grade, share: share, word: seen.word, mark: seen.mark, reasons: rows.slice(0, 3) };
}

/** Fixed load: provided tank or running tournament. */
function fixed(profile, entry) {
    return variantOf(profile, entry).rules.vehicle !== null || profile.cup !== null;
}

export function fixedLoad(profile, id) { return fixed(profile, missionById(id)); }

export function missingOf(profile, id, uid) {
    const entry = missionById(id), now = variantOf(profile, entry), vehicle = vehicleFor(profile, entry, uid);
    if (vehicle === null || fixed(profile, entry) || now.rules.ammoCap !== null) return [];
    return SHELLS.filter(shell => vehicle.shells[shell.id] > (profile.shells[shell.id] || 0) && accepts(vehicle.stats.calibres, shell))
        .map(shell => ({ id: shell.id, name: shell.name, count: vehicle.shells[shell.id] - (profile.shells[shell.id] || 0) }));
}

/** What a load is sensibly filled with. Expensive and rare stuff is left for your own choice until last. */
const FILLING = ['spreng', 'abprall', 'splitter', 'mehrfach', 'brand', 'bohr', 'streu', 'lanze', 'stoss', 'gelaende', 'rauch', 'leucht', 'emp', 'energie'];

/** Suggestion from the supply: first what hits the weak spot or gives light, then proven types. */
export function suggestLoad(profile, id, uid) {
    const entry = missionById(id), now = variantOf(profile, entry), vehicle = vehicleFor(profile, entry, uid), first = [], load = {};
    if (vehicle === null) return load;
    for (const slot of now.foes) {
        const foe = foeById(slot.id);
        if (foe.boss) for (const rule of foe.boss.rules) for (const shell of rule.shells || []) if (shellById(shell) !== null) first.push(shell);
    }
    if (weatherById(now.weather).preview < 0.7) first.push('leucht');
    const order = first.filter((shell, n) => first.indexOf(shell) === n).concat(FILLING.filter(shell => !first.includes(shell)))
        .map(shellById).filter(shell => profile.shells[shell.id] > 0 && accepts(vehicle.stats.calibres, shell));
    let room = vehicle.stats.cargo, count = now.rules.ammoCap === null ? 999 : now.rules.ammoCap;
    // Two each in turn, so that the supply of one type does not fill the whole storage
    for (let round = 1; round <= 4; round += 1) {
        for (const shell of order) {
            const loaded = load[shell.id] || 0;
            const more = Math.min(2 * round - loaded, profile.shells[shell.id] - loaded, count, Math.floor(room / shell.weight));
            if (more <= 0) continue;
            load[shell.id] = loaded + more;
            room -= more * shell.weight;
            count -= more;
        }
    }
    return load;
}

/** What is loaded without further action: the remembered wish, otherwise a suggestion. */
export function usualLoad(profile, id, uid) {
    const entry = missionById(id), vehicle = vehicleFor(profile, entry, uid);
    if (vehicle === null) return {};
    const wished = Object.keys(vehicle.shells).some(shell => vehicle.shells[shell] > 0);
    return wished || fixed(profile, entry) ? packFor(profile, entry, uid) : suggestLoad(profile, id, uid);
}

/** Special projectiles that fit into this barrel and are in storage, plus what is already loaded. */
export function loadable(profile, id, uid) {
    const vehicle = vehicleFor(profile, missionById(id), uid);
    return SHELLS.filter(shell => shell.id !== 'standard' && accepts(vehicle.stats.calibres, shell) && profile.shells[shell.id] > 0);
}

/** «Von der Kompanie gestellt: 4 × Leuchtgeschoss», empty = nothing provided or none of it fits */
export function lentText(profile, id, uid) {
    const entry = missionById(id), given = variantOf(profile, entry).rules.given, stats = vehicleFor(profile, entry, uid).stats;
    const list = SHELLS.filter(shell => given[shell.id] > 0 && accepts(stats.calibres, shell)).map(shell => given[shell.id] + ' × ' + shell.name);
    return list.length === 0 ? '' : 'Von der Kompanie gestellt: ' + list.join(', ');
}

/** Why no more of a type can be added, empty = one more fits. */
export function loadLimit(profile, id, uid, load, shell) {
    const now = variantOf(profile, missionById(id)), stats = vehicleFor(profile, missionById(id), uid).stats;
    const count = Object.keys(load).reduce((sum, key) => sum + load[key], 0);
    if ((load[shell] || 0) >= (profile.shells[shell] || 0)) return 'Alle geladen';
    if (now.rules.ammoCap !== null && count >= now.rules.ammoCap) return 'Mehr ist nicht erlaubt';
    return cargoOf(load) + shellById(shell).weight > stats.cargo ? 'Kein Platz mehr' : '';
}

/** Rows for the ammunition panel, standard first, provided ammunition counted in: [{ id, text, note, effect }] */
export function loadRows(profile, id, uid, load) {
    const now = variantOf(profile, missionById(id)), stats = vehicleFor(profile, missionById(id), uid).stats, few = now.rules.standard !== null;
    const rows = [{
        id: 'standard', text: few ? now.rules.standard + ' × Standard' : 'Standard', note: few ? 'mehr gibt es nicht' : 'unbegrenzt',
        effect: few ? 'Mehr gibt es für diese Mission nicht.' : shellById('standard').note
    }];
    for (const shell of SHELLS) {
        const given = accepts(stats.calibres, shell) ? now.rules.given[shell.id] || 0 : 0, own = load[shell.id] || 0;
        if (shell.id === 'standard' || own + given === 0) continue;
        const note = given > 0 ? given + ' gestellt' : '';
        rows.push({ id: shell.id, text: own + given + ' × ' + shell.short + (note === '' ? '' : ', davon ' + note), short: own + given + ' × ' + shell.short, note: note, effect: shell.note });
    }
    rows[0].short = rows[0].text;
    return rows;
}

export function mergedWish(profile, id, uid, touched) {
    const entry = missionById(id), vehicle = vehicleFor(profile, entry, uid);
    const wish = Object.assign({}, vehicle.shells, touched);
    for (const shell of Object.keys(wish)) if (wish[shell] === 0) delete wish[shell];
    // The old wish may exceed the supply. If it displaces new things, what really goes on board applies.
    return fitsShells(vehicle.stats, wish).length === 0 ? wish : packFor(profile, entry, uid, wish);
}

export function affordableRepair(profile, own) {
    if (own.hp >= 1) return null;
    const whole = repairPrice(profile, own, 1 - own.hp);
    if (whole <= profile.money) return { to: 1, price: whole };
    let to = Math.floor(100 * (own.hp + (1 - own.hp) * profile.money / whole)) / 100;
    while (to > own.hp && repairPrice(profile, own, to - own.hp) > profile.money) to = Math.round(100 * to - 1) / 100;
    return to >= own.hp + 0.01 ? { to: to, price: repairPrice(profile, own, to - own.hp) } : null;
}

export function pictureOf(kind, id) {
    if (kind === 'shell') return 'shell-' + id + '.svg';
    const part = kind === 'part' || kind === 'offer' ? componentById(id) : null;
    return part !== null ? 'slot-' + part.slot + '.svg' : 'item-kiste.svg';
}

export function rewardList(profile, id) {
    const entry = missionById(id), now = variantOf(profile, entry);
    const again = stateOf(profile, id) === 'gewonnen' && !entry.repeat;
    const scale = (1 + PAY.ng * profile.ng) * (1 + Math.min(PAY.heatMost, PAY.heat * now.heat)) * (again ? PAY.repeat : 1);
    const items = [];
    if (!again) for (const item of entry.rewards.items) {
        if (item.kind === 'offer' && owns(profile, 'offer', item.id)) continue;
        const count = item.count || 1;
        items.push({
            kind: item.kind, id: item.id, name: (count > 1 ? count + ' × ' : '') + itemName(item.kind, item.id),
            note: item.kind === 'offer' ? 'Neu beim Händler' : item.kind === 'vehicle' ? 'Panzer' : '', picture: pictureOf(item.kind, item.id)
        });
    }
    const money = entry.rewards.money * scale;
    return { money: Math.round(money), xp: Math.round(entry.rewards.xp * scale), again: again, items: items, stage: entry.stages === null ? 0 : Math.round(money * PAY.stage) };
}

/** In the tournament it says above the list that the goals apply everywhere. The rows do not repeat it. */
export function shortGoal(text) { return text.replace('In jedem Gefecht: ', ''); }

export function extraRows(profile, brief) {
    const entry = missionById(brief.id), cup = profile.cup !== null && profile.cup.mission === brief.id && profile.cup.stage > 0 ? profile.cup : null;
    const list = brief.extras.map((extra, n) => ({ text: shortGoal(extra.text), mark: cup !== null ? (cup.extras[n] ? 'erfuellt' : 'verfehlt') : extra.done ? 'erfuellt' : 'offen' }));
    const known = list.some(row => row.mark === 'erfuellt');
    return { list: list, note: cup !== null ? 'Stand in diesem Turnier' : known ? 'Haken: schon einmal geschafft' : entry.stages !== null ? 'gelten in jedem Gefecht' : 'mehr Lohn und Sterne' };
}

// ---------------------------------------------------------------------------
// Debriefing
// ---------------------------------------------------------------------------

export function adviceFor(profile, id, result, tally, settlement) {
    const entry = missionById(id), now = variantOf(profile, entry), words = [];
    const quote = tally.shots > 0 ? tally.hits / tally.shots : 0;
    const special = Object.keys(tally.shellsUsed).some(shell => shell !== 'standard');
    if (result.reason === 'aufgabe' && tally.shots === 0) {
        return ['Abbrechen kostet nichts ausser Zeit. Wähle in der Besprechung einen anderen Panzer oder andere Munition.'];
    }
    // The reason for the defeat first. There is only room for two sentences.
    if (result.reason === 'runden' && now.goal.kills > 0) words.push('Durchhalten allein genügt nicht. Besiege in dieser Zeit auch mindestens ' + (now.goal.kills === 1 ? 'einen' : now.goal.kills) + ' Gegner.');
    for (const slot of now.foes) {
        const foe = foeById(slot.id);
        if (foe.boss && !tally.kills.includes(foe.id)) words.push(foe.name + ': ' + foe.weakness);
    }
    if (tally.friendly > 0) words.push('Du hast ' + (tally.friendly === 1 ? 'einmal' : tally.friendly + '-mal') + ' die eigene Seite getroffen. Halte mehr Abstand oder schiess steiler.');
    if (result.reason === 'bauwerk') words.push('Nimm zuerst den Gegner, der auf dein Bauwerk schiesst, und nicht den, der dir am nächsten steht.');
    if (tally.shots >= 3 && quote < 0.4) {
        words.push('Nur ' + tally.hits + ' von ' + tally.shots + ' Schüssen trafen. Bleib stehen und ändere nach jedem Schuss nur Winkel oder Stärke, nie beides.');
    }
    if (tally.shots === 0) words.push('Du hast keinen Schuss abgegeben. Ziehe über dem Boden, um zu zielen, und tippe dann auf «Feuer».');
    if (result.reason === 'runden' && !(now.goal.kills > 0)) words.push('Die Runden waren zu knapp. Schiesse in jedem Zug und verzichte auf weite Fahrten.');
    if (settlement.repair !== null && settlement.repair.before < 0.75) {
        words.push('Dein Panzer ging mit ' + Math.round(settlement.repair.before * 100) + ' % der Lebenspunkte ins Gefecht. Repariere ihn vorher in der Besprechung.');
    }
    if (!special && tally.shots > 0 && now.rules.ammoCap !== 0 && now.rules.vehicle === null) words.push('Du hast nur Standardgeschosse verschossen. Explosivgeschosse treffen auch, wenn sie knapp daneben einschlagen.');
    if (tally.driven < 40 && result.reason === 'panzer') words.push('Du bist kaum gefahren. Wer nach einem Treffer die Stellung wechselt, zwingt den Gegner, sich neu einzuschiessen.');
    if (tally.abilities === 0 && result.reason === 'panzer') words.push('Setze Fähigkeiten früh ein. Nach dem Gefecht sind sie wieder da.');
    words.push('Bessere Panzerung oder ein besseres Zielsystem aus der Werkstatt helfen gegen starke Gegner.');
    return words.slice(0, 2);
}

const NEWS_SIGNS = { region: 'map', ware: 'shop', auszeichnung: 'crown', rekord: 'up' };
/** Height of a row including spacing. Notes wrap from about 38 characters. */
function roomOf(row) {
    return row.kind === 'mission' ? 112 : row.kind === 'item' ? (row.text.length > 34 ? 84 : 64) : row.text.length > 38 ? 84 : 56;
}

export function newsOf(gained, room) {
    const of = kind => gained.news.filter(entry => entry.kind === kind).map(entry => ({ kind: 'note', id: entry.id, text: entry.text, sign: NEWS_SIGNS[kind], picture: '' }));
    const items = (gained.settlement === null ? [] : gained.settlement.items)
        .map(item => ({ kind: 'item', id: item.id, text: item.text, sign: '', picture: pictureOf(item.kind, item.id) }));
    const missions = gained.missions.map(id => ({ kind: 'mission', id: id, text: 'Neue Mission: ' + missionById(id).name, sign: '', picture: '' }));
    // A new offer is already listed with the loot.
    const wares = of('ware').filter(row => !items.some(item => item.id === row.id));
    const records = of('rekord');
    const order = items.concat(of('region'), missions, wares, of('auszeichnung'),
        records.length > 1 ? [{ kind: 'note', id: 'rekorde', text: records.length + ' neue Rekorde, siehe Akte.', sign: 'up', picture: '' }] : records);
    const whole = order.reduce((sum, row) => sum + roomOf(row), 0) <= room;
    const list = [];
    let left = whole ? room : room - 56, more = 0, other = false;
    for (const row of order) {
        if (roomOf(row) <= left && more === 0 && !other) { list.push(row); left -= roomOf(row); }
        else if (row.kind === 'mission') more += 1;
        else other = true;
    }
    if (more > 0) list.push({ kind: 'note', id: 'mehr', text: more === 1 ? 'Eine weitere Mission auf der Karte.' : more + ' weitere Missionen auf der Karte.', sign: 'map', picture: '' });
    else if (other) list.push({ kind: 'note', id: 'mehr', text: 'Mehr steht in der Akte.', sign: 'file', picture: '' });
    return list;
}

/** Progress of the whole campaign including stars. */
export function campaignOf(profile) {
    const progress = progressOf(profile);
    let stars = 0;
    for (const entry of MISSIONS) if (!entry.repeat && entry.stages === null && profile.missions[entry.id]) stars += profile.missions[entry.id].stars;
    return { won: progress.won, total: progress.total, stars: stars, most: 3 * progress.total };
}

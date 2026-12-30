// IRON WALL campaign: statistics, records and awards.
//
//   freshStats()                  empty statistics of a profile
//   freshLog()                    empty statistics of a vehicle
//   RECORDS  [{ id, name, note, unit, low }]   low = the smaller value is better
//   recordText(id, value)         value with unit
//   bookBattle(profile, setup, tally, won, settlement)   enters a battle into statistics, vehicle and
//                                 records and names the broken records. MODIFIES the profile passed
//                                 in, so only call it from profile.mjs with a copy
//   AWARDS   [{ id, group, name, note, goal, secret, count(profile) }]
//   awardsOf(profile)             [{ id, group, name, note, now, goal, share, done, run }] for the display.
//                                 Secret ones show name and hint only after being achieved
//   newAwards(profile)            IDs that have been achieved but not yet recorded
//   GROUPS   [{ id, name }]
//   statRows(profile)             [{ label, text }] overview of the profile
//   shellRows(profile)            [{ id, name, shots, share, hits, quote }] shells fired, most frequent first.
//                                 quote = share of hits, or -1: never fired yet, or light

import { SHELLS } from './shells.mjs';
import { VEHICLES, CLASSES, vehicleById } from './vehicles.mjs';
import { PERKS, rankOf } from './perks.mjs';
import { MISSIONS, REGIONS, COUNTED, missionById, progressOf, regionState } from './missions.mjs';
import { foeById, isBoss } from './foes.mjs';

const STAT_KEYS = ['battles', 'wins', 'losses', 'streak', 'turns', 'shots', 'hits', 'direct', 'damage', 'taken', 'kills', 'bosses',
    'builds', 'falls', 'driven', 'abilities', 'clean', 'plain', 'hard', 'cups', 'challenges', 'risen', 'earned', 'spent', 'repaired'];

const LOST_BEFORE = 3;      // this many lost attempts before the first victory count as getting back up

export function freshStats() {
    const stats = { shells: {}, shellHits: {} };
    for (const key of STAT_KEYS) stats[key] = 0;
    return stats;
}

export function freshLog() {
    return { missions: 0, wins: 0, kills: 0, damage: 0, taken: 0 };
}

// ---------------------------------------------------------------------------
// Records
// ---------------------------------------------------------------------------

export const RECORDS = Object.freeze([
    { id: 'wucht', name: 'Härtester Schuss', note: 'Schaden mit einem einzigen Schuss', unit: ' LP', low: false },
    { id: 'gruppe', name: 'Bestes Bündel', note: 'Gegner mit einem Schuss getroffen', unit: ' Gegner', low: false },
    { id: 'schaden', name: 'Schwerstes Gefecht', note: 'Schaden in einem Gefecht', unit: ' LP', low: false },
    { id: 'gegner', name: 'Grösste Übermacht', note: 'Gegner in einem Gefecht besiegt', unit: ' Gegner', low: false },
    { id: 'zuege', name: 'Schnellster Sieg', note: 'Züge bis zum Sieg, ohne Halten und Verteidigen', unit: ' Züge', low: true },
    { id: 'quote', name: 'Beste Trefferquote', note: 'Bei einem Sieg mit mindestens fünf Schüssen', unit: ' %', low: false },
    { id: 'strecke', name: 'Weiteste Fahrt', note: 'Gefahrene Meter in einem Gefecht', unit: ' m', low: false },
    { id: 'lohn', name: 'Bester Zahltag', note: 'Lohn aus einem Gefecht', unit: ' Kronen', low: false },
    { id: 'serie', name: 'Längste Serie', note: 'Siege nacheinander', unit: ' Siege', low: false },
    { id: 'stufe', name: 'Höchste Stufe', note: 'Gewonnene Stufe einer Herausforderung', unit: '', low: false }
].map(Object.freeze));

function recordById(id) {
    for (const entry of RECORDS) if (entry.id === id) return entry;
    return null;
}

export function recordText(id, value) {
    const text = value + recordById(id).unit;
    return value !== 1 ? text : text.replace('Züge', 'Zug').replace('Siege', 'Sieg');
}

export function bookBattle(profile, setup, tally, won, settlement) {
    const stats = profile.stats;
    const entry = missionById(setup.mission);
    const vehicle = profile.vehicles.filter(own => own.uid === setup.uid)[0] || null;
    const bosses = tally.kills.filter(isBoss).length;
    const tanks = tally.kills.filter(id => foeById(id) !== null).length;
    const finished = settlement.stars > 0;

    stats.battles += 1;
    stats[won ? 'wins' : 'losses'] += 1;
    stats.streak = won ? stats.streak + 1 : 0;
    for (const key of ['turns', 'shots', 'hits', 'direct', 'damage', 'taken', 'falls', 'abilities']) stats[key] += tally[key];
    stats.driven += Math.round(tally.driven);
    stats.kills += tanks;
    stats.bosses += bosses;
    stats.builds += tally.kills.length - tanks;
    stats.earned += settlement.total.money;
    for (const id of Object.keys(tally.shellsUsed)) stats.shells[id] = (stats.shells[id] || 0) + tally.shellsUsed[id];
    for (const id of Object.keys(tally.shellHits || {})) stats.shellHits[id] = (stats.shellHits[id] || 0) + tally.shellHits[id];
    if (won) {
        if (tally.taken === 0) stats.clean += 1;
        if (tally.weaponShots === 0 && Object.keys(tally.shellsUsed).join() === 'standard') stats.plain += 1;
        if (setup.difficulty === 'veteran') stats.hard += 1;
        if (finished && entry.stages !== null) stats.cups += 1;
        if (finished && entry.repeat) stats.challenges += 1;
        // The current attempt is already booked in missions.
        const record = profile.missions[setup.mission];
        if (finished && record.wins === 1 && record.tries > LOST_BEFORE) stats.risen += 1;
    }
    if (vehicle !== null) {
        vehicle.log.missions += 1;
        vehicle.log.wins += won ? 1 : 0;
        vehicle.log.kills += tanks;
        vehicle.log.damage += tally.damage;
        vehicle.log.taken += tally.taken;
    }

    const broken = [];
    const name = vehicle !== null ? vehicle.name : vehicleById(setup.units[0].look.type).name;
    const set = (id, value) => {
        const old = profile.records[id];
        if (value <= 0 || (old !== undefined && (recordById(id).low ? value >= old.value : value <= old.value))) return;
        profile.records[id] = { value: value, mission: setup.mission, vehicle: name };
        broken.push(id);
    };
    set('wucht', tally.best);
    set('gruppe', tally.group);
    set('schaden', tally.damage);
    set('gegner', tanks);
    set('strecke', Math.round(tally.driven));
    set('lohn', settlement.total.money);
    if (won) {
        if (setup.goal.kind !== 'ueberleben' && setup.goal.kind !== 'verteidigen') set('zuege', tally.turns);
        if (tally.shots >= 5) set('quote', Math.round(100 * tally.hits / tally.shots));
        set('serie', stats.streak);
        if (entry.repeat) set('stufe', setup.heat + 1);
    }
    return broken;
}

// ---------------------------------------------------------------------------
// Awards
// ---------------------------------------------------------------------------

export const GROUPS = Object.freeze([
    { id: 'feldzug', name: 'Feldzug' }, { id: 'gefecht', name: 'Gefecht' }, { id: 'kompanie', name: 'Kompanie' }
].map(Object.freeze));

const REPEATS = MISSIONS.filter(entry => entry.repeat).map(entry => entry.id);
const CUPS = MISSIONS.filter(entry => entry.stages !== null).map(entry => entry.id);
const HIDDEN = MISSIONS.filter(entry => entry.hidden !== null).map(entry => entry.id);
const BOSS_MISSIONS = MISSIONS.filter(entry => entry.boss && !entry.repeat).map(entry => entry.id);

function wins(profile, id) {
    return profile.missions[id] === undefined ? 0 : profile.missions[id].wins;
}

function wonOf(profile, ids) {
    return ids.filter(id => wins(profile, id) > 0).length;
}

function starsOf(profile) {
    return COUNTED.reduce((sum, id) => sum + (profile.missions[id] === undefined ? 0 : profile.missions[id].stars), 0);
}

function recordOf(profile, id) {
    return profile.records[id] === undefined ? 0 : profile.records[id].value;
}

function yes(condition) {
    return condition ? 1 : 0;
}

function award(id, group, name, note, goal, count, secret) {
    return Object.freeze({ id: id, group: group, name: name, note: note, goal: goal, count: count, secret: secret === true });
}

export const AWARDS = Object.freeze([
    award('grenzgaenger', 'feldzug', 'Grenzgänger', 'Gewinne deine erste Mission.', 1, p => progressOf(p).won),
    award('kartenleser', 'feldzug', 'Kartenleser', 'Erreiche alle acht Regionen.', REGIONS.length, p => REGIONS.filter(region => regionState(p, region.id).open).length),
    award('halbzeit', 'feldzug', 'Halbzeit', 'Gewinne 25 verschiedene Missionen.', 25, p => progressOf(p).won),
    award('varland', 'feldzug', 'Varland ist frei', 'Besiege Marschall Korvin.', 1, p => yes(wins(p, 'korvin') > 0)),
    award('jeder-stein', 'feldzug', 'Jeder Stein', 'Gewinne alle Missionen des Feldzugs.', COUNTED.length, p => progressOf(p).won),
    award('kolossjaeger', 'feldzug', 'Kolossjäger', 'Besiege alle sieben Bosse.', BOSS_MISSIONS.length, p => wonOf(p, BOSS_MISSIONS)),
    award('zwei-wege', 'feldzug', 'Zwei Wege', 'Besiege den Waldschrat und den Dünenfürsten.', 2, p => wonOf(p, ['waldschrat', 'duenenfuerst'])),
    award('sterne-40', 'feldzug', 'Sternenhimmel', 'Sammle 40 Sterne.', 40, starsOf),
    award('sterne-100', 'feldzug', 'Milchstrasse', 'Sammle 100 Sterne.', 100, starsOf),
    award('sterne-alle', 'feldzug', 'Kein Stern fehlt', 'Hole in jeder Mission alle drei Sterne.', 3 * COUNTED.length, starsOf),
    award('spurensucher', 'feldzug', 'Spurensucher', 'Gewinne die drei versteckten Missionen.', HIDDEN.length, p => wonOf(p, HIDDEN), true),
    award('pokal', 'feldzug', 'Pokalsieger', 'Gewinne ein Turnier.', 1, p => p.stats.cups),
    award('pokale', 'feldzug', 'Volle Vitrine', 'Gewinne alle drei Turniere.', CUPS.length, p => wonOf(p, CUPS)),
    award('pruefgelaende', 'feldzug', 'Prüfgelände', 'Gewinne jede Herausforderung mindestens einmal.', REPEATS.length, p => wonOf(p, REPEATS)),
    award('stufe-6', 'feldzug', 'Immer weiter', 'Gewinne die sechste Stufe einer Herausforderung.', 6, p => recordOf(p, 'stufe')),
    award('neuer-feldzug', 'feldzug', 'Noch einmal von vorn', 'Beginne einen Neuen Feldzug+.', 1, p => p.ng),
    award('aufgestanden', 'feldzug', 'Aufgestanden', 'Gewinne eine Mission nach mindestens drei verlorenen Anläufen.', 1, p => p.stats.risen, true),

    award('abschuss-10', 'gefecht', 'Zehn Wracks', 'Besiege 10 Gegner.', 10, p => p.stats.kills),
    award('abschuss-60', 'gefecht', 'Schrotthändler', 'Besiege 60 Gegner.', 60, p => p.stats.kills),
    award('abschuss-200', 'gefecht', 'Schrecken der Garde', 'Besiege 200 Gegner.', 200, p => p.stats.kills),
    award('kolosse-15', 'gefecht', 'Alte Bekannte', 'Besiege Bosse insgesamt fünfzehnmal.', 15, p => p.stats.bosses),
    award('treffer-300', 'gefecht', 'Eingeschossen', 'Triff 300 Mal.', 300, p => p.stats.hits),
    award('volltreffer-100', 'gefecht', 'Mitten hinein', 'Lande 100 Volltreffer.', 100, p => p.stats.direct),
    award('scharfschuetze', 'gefecht', 'Scharfschütze', 'Gewinne mit mindestens 85 Prozent Treffern bei fünf oder mehr Schüssen.', 85, p => recordOf(p, 'quote')),
    award('wucht-80', 'gefecht', 'Hammerschlag', 'Richte mit einem Schuss 80 Schaden an.', 80, p => recordOf(p, 'wucht')),
    award('drei-auf-einmal', 'gefecht', 'Drei auf einmal', 'Triff mit einem Schuss drei Gegner.', 3, p => recordOf(p, 'gruppe')),
    award('blitzsieg', 'gefecht', 'Kurzer Prozess', 'Gewinne ein Gefecht in höchstens vier Zügen.', 1, p => yes(recordOf(p, 'zuege') > 0 && recordOf(p, 'zuege') <= 4)),
    award('unberuehrt', 'gefecht', 'Kein Kratzer', 'Gewinne 5 Gefechte ohne Schaden.', 5, p => p.stats.clean),
    award('serie-8', 'gefecht', 'Lauf', 'Gewinne 8 Gefechte nacheinander.', 8, p => recordOf(p, 'serie')),
    award('absturz', 'gefecht', 'Bodenlos', 'Bewirke 10 Stürze von Gegnern.', 10, p => p.stats.falls),
    award('hausmannskost', 'gefecht', 'Hausmannskost', 'Gewinne 10 Gefechte nur mit Standardgeschossen.', 10, p => p.stats.plain),
    award('munitionskunde', 'gefecht', 'Munitionskunde', 'Verschiesse jede Geschossart mindestens einmal.', SHELLS.length, p => Object.keys(p.stats.shells).length),
    award('handgriffe', 'gefecht', 'Jeder Handgriff sitzt', 'Setze 50 Fähigkeiten ein.', 50, p => p.stats.abilities),
    award('abriss', 'gefecht', 'Abrissunternehmen', 'Zerstöre 20 feindliche Bauten.', 20, p => p.stats.builds),
    award('kilometer', 'gefecht', 'Kettenverschleiss', 'Fahre 20 Kilometer.', 20000, p => p.stats.driven),
    award('veteran-15', 'gefecht', 'Ohne Netz', 'Gewinne 15 Gefechte mit der Schwierigkeit Veteran.', 15, p => p.stats.hard),

    award('rang-10', 'kompanie', 'Zugführer', 'Erreiche Rang 10.', 10, p => rankOf(p.xp)),
    award('rang-20', 'kompanie', 'Wallmeister', 'Erreiche Rang 20.', 20, p => rankOf(p.xp)),
    award('meisterstueck', 'kompanie', 'Meisterstück', 'Lerne die oberste Fertigkeit eines Astes.', 1, p => PERKS.filter(perk => perk.at[1] === 4 && p.perks.includes(perk.id)).length),
    award('fuhrpark', 'kompanie', 'Fuhrpark', 'Besitze vier Panzer gleichzeitig.', 4, p => p.vehicles.length),
    award('alle-klassen', 'kompanie', 'Von allem etwas', 'Besitze aus jeder Fahrzeugklasse einen Panzer.', CLASSES.length,
        p => CLASSES.filter(klass => p.vehicles.some(own => vehicleById(own.type).klass === klass.id)).length),
    award('sammler', 'kompanie', 'Sammlerstücke', 'Besitze alle drei Sammlerstücke.', VEHICLES.filter(vehicle => vehicle.collect).length,
        p => VEHICLES.filter(vehicle => vehicle.collect && p.vehicles.some(own => own.type === vehicle.id)).length),
    award('voll-besetzt', 'kompanie', 'Kein Platz frei', 'Besetze an einem Panzer mit mindestens drei freien Plätzen jeden davon.', 1, p => yes(p.vehicles.some(packed))),
    award('maler', 'kompanie', 'Farbenlehre', 'Besitze sechs Lackierungen.', 6, p => p.unlocked.paints.length),
    award('verdient-60k', 'kompanie', 'Gut bei Kasse', 'Verdiene insgesamt 60 000 Kronen.', 60000, p => p.stats.earned),
    award('werkstattkunde', 'kompanie', 'Stammgast der Werkstatt', 'Gib 5000 Kronen für Reparaturen aus.', 5000, p => p.stats.repaired)
]);

function packed(own) {
    const plugs = vehicleById(own.type).plugs, loadout = own.loadout;
    return plugs.neben + plugs.schutz + plugs.modul >= 3 && (plugs.neben === 0 || loadout.neben !== '')
        && loadout.schutz.length === plugs.schutz && loadout.modul.length === plugs.modul;
}

export function awardsOf(profile) {
    return AWARDS.map(entry => {
        const run = profile.awards[entry.id];
        const done = run !== undefined;
        const now = done ? entry.goal : Math.min(entry.goal, entry.count(profile));
        const veiled = entry.secret && !done;
        return {
            id: entry.id, group: entry.group, name: veiled ? 'Noch verborgen' : entry.name,
            note: veiled ? 'Diese Auszeichnung zeigt sich, sobald du sie erreichst.' : entry.note,
            now: now, goal: entry.goal, share: now / entry.goal, done: done, run: done ? run : -1
        };
    });
}

export function newAwards(profile) {
    return AWARDS.filter(entry => profile.awards[entry.id] === undefined && entry.count(profile) >= entry.goal).map(entry => entry.id);
}

export function awardById(id) {
    for (const entry of AWARDS) if (entry.id === id) return entry;
    return null;
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

/** Thousands with a narrow space, as is usual on signs in Switzerland. */
function grouped(value) {
    return String(value).replace(/\B(?=(\d{3})+$)/g, '\u202f');
}

export function statRows(profile) {
    const stats = profile.stats;
    const share = (part, whole) => whole === 0 ? 'keine' : Math.round(100 * part / whole) + ' %';
    return [
        { label: 'Gefechte', text: grouped(stats.battles) },
        { label: 'Siege', text: grouped(stats.wins) + (stats.battles === 0 ? '' : ' (' + share(stats.wins, stats.battles) + ')') },
        { label: 'Besiegte Gegner', text: grouped(stats.kills) },
        { label: 'Davon Bosse', text: grouped(stats.bosses) },
        { label: 'Zerstörte Bauten', text: grouped(stats.builds) },
        { label: 'Schüsse', text: grouped(stats.shots) },
        { label: 'Trefferquote', text: share(stats.hits, stats.shots) },
        { label: 'Volltreffer', text: grouped(stats.direct) },
        { label: 'Schaden ausgeteilt', text: grouped(stats.damage) + ' LP' },
        { label: 'Schaden erlitten', text: grouped(stats.taken) + ' LP' },
        { label: 'Bewirkte Stürze', text: grouped(stats.falls) },
        { label: 'Eingesetzte Fähigkeiten', text: grouped(stats.abilities) },
        { label: 'Gefahren', text: grouped(stats.driven) + ' m' },
        { label: 'Siege ohne Schaden', text: grouped(stats.clean) },
        { label: 'Verdient', text: grouped(stats.earned) + ' Kronen' },
        { label: 'Ausgegeben', text: grouped(stats.spent) + ' Kronen' }
    ];
}

export function shellRows(profile) {
    const used = profile.stats.shells, struck = profile.stats.shellHits;
    const total = Object.keys(used).reduce((sum, id) => sum + used[id], 0);
    return SHELLS.map((shell, n) => ({ shell: shell, shots: used[shell.id] || 0, hits: struck[shell.id] || 0, n: n }))
        .sort((a, b) => b.shots - a.shots || a.n - b.n)
        .map(row => ({
            id: row.shell.id, name: row.shell.name, shots: row.shots, share: total === 0 ? 0 : row.shots / total,
            hits: row.hits, quote: row.shots === 0 || row.shell.harmless ? -1 : row.hits / row.shots
        }));
}

/** Checks statistics, vehicle statistics and records when reading a profile. */
export function validStats(stats) {
    const count = value => Number.isInteger(value) && value >= 0;
    const table = value => typeof value === 'object' && value !== null && !Array.isArray(value);
    return table(stats) && Object.keys(stats).length === STAT_KEYS.length + 2
        && STAT_KEYS.every(key => count(stats[key])) && table(stats.shells) && table(stats.shellHits)
        && Object.keys(stats.shells).every(id => SHELLS.some(shell => shell.id === id) && count(stats.shells[id]))
        && Object.keys(stats.shellHits).every(id => count(stats.shellHits[id]) && stats.shellHits[id] <= (stats.shells[id] || 0))
        && stats.wins + stats.losses === stats.battles && stats.hits <= stats.shots && stats.bosses <= stats.kills;
}

export function validRecords(records) {
    return typeof records === 'object' && records !== null && !Array.isArray(records) && Object.keys(records).every(id => {
        const entry = records[id];
        return recordById(id) !== null && typeof entry === 'object' && entry !== null && Object.keys(entry).length === 3
            && Number.isInteger(entry.value) && entry.value > 0 && missionById(entry.mission) !== null && typeof entry.vehicle === 'string';
    });
}

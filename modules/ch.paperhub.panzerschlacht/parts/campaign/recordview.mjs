// Data for the "Akte" page. Only reads, all texts are finished.
//
//   awardIcon(id, group)       { art: 'type-duell' } picture from art/campaign or { sign: 'crown' } sign from Sign
//   awardTally(profile)        { now, total }
//   recordRows(profile)        [{ id, name, note, icon, value: text or '', crowns: amount or -1, place }] place = where and with what
//   missionRows(profile)       [{ id, number, name, region, stars, tries, wins, turns, hits, taken }] missions won
//   headlines(profile)         four main figures [{ id, label, value, crowns, note, share, icon }]
//   statTiles(profile)         remaining statistics [{ label, value, icon }]
//   vehicleRows(profile)       [{ uid, name, type, klass, look, missions, wins, share, kills, damage, taken }], most missions first
//   vehicleCards(profile)      collection [{ id, name, klass, owned, count, uid, collect, look, source, sale }]
//   partCards(profile)         collection [{ id, name, slot, slotName, look, rarity, grade, owned, source, sale, uid }]
//                              source = sentence on the origin, sale = available at the trader, uid = tank for the workshop or 0
//   shopArea(slot)             trader area for a component
//   rankRows(profile)          [{ rank, name, xp, state: 'erreicht' | 'hier' | 'offen', gain }] gain = what it brings besides the point

import { AWARDS, RECORDS, awardsOf, recordText, statRows } from '../../rules/campaign/awards.mjs';
import { RANKS, rankOf } from '../../rules/campaign/perks.mjs';
import { VEHICLES, vehicleById, classById } from '../../rules/campaign/vehicles.mjs';
import { COMPONENTS, slotById } from '../../rules/campaign/components.mjs';
import { SHELLS } from '../../rules/campaign/shells.mjs';
import { PAINTS, CAMOS } from '../../rules/campaign/paints.mjs';
import { MISSIONS, missionById, regionById, mountsOf } from '../../rules/campaign/missions.mjs';
import { startLoadout } from '../../rules/campaign/fleet.mjs';
import { AREAS, availability, slotsOf } from '../../rules/campaign/shop.mjs';
import { money, ownedText } from './style.mjs';

const AWARD_ART = {
    grenzgaenger: 'type-duell', halbzeit: 'type-ueberleben', varland: 'type-boss', 'jeder-stein': 'slot-panzerung', kolossjaeger: 'goal-boss',
    'sterne-40': 'item-stern', 'sterne-100': 'item-stern', 'sterne-alle': 'item-stern', spurensucher: 'item-kiste', pokal: 'type-turnier', pokale: 'type-turnier',
    pruefgelaende: 'type-knapp', aufgestanden: 'item-reparatur',
    'abschuss-10': 'goal-vernichten', 'abschuss-60': 'goal-vernichten', 'abschuss-200': 'goal-vernichten', 'kolosse-15': 'type-boss',
    'treffer-300': 'ability-zielhilfe', 'volltreffer-100': 'branch-genauigkeit', scharfschuetze: 'slot-ziel', 'wucht-80': 'shell-spreng',
    'drei-auf-einmal': 'shell-mehrfach', blitzsieg: 'ability-ueberladen', unberuehrt: 'ability-schild', absturz: 'shell-gelaende', hausmannskost: 'shell-standard',
    munitionskunde: 'slot-lager', handgriffe: 'slot-modul', abriss: 'goal-zerstoeren', kilometer: 'slot-ketten', 'veteran-15': 'type-vorgabe',
    'rang-10': 'item-xp', meisterstueck: 'branch-spezial', 'alle-klassen': 'type-mehrere', sammler: 'item-kiste', 'voll-besetzt': 'slot-schutz',
    'verdient-60k': 'item-geld', werkstattkunde: 'item-reparatur'
};
const AWARD_SIGN = { kartenleser: 'map', 'zwei-wege': 'swap', 'stufe-6': 'up', 'neuer-feldzug': 'flag', 'serie-8': 'star', 'rang-20': 'crown', fuhrpark: 'garage', maler: 'diamond' };
const GROUP_ART = { feldzug: 'type-duell', gefecht: 'goal-vernichten', kompanie: 'item-xp' };

export function awardIcon(id, group) {
    if (AWARD_SIGN[id]) return { art: '', sign: AWARD_SIGN[id] };
    return { art: AWARD_ART[id] || GROUP_ART[group], sign: '' };
}

export function awardTally(profile) {
    return { now: Object.keys(profile.awards).length, total: AWARDS.length };
}

const RECORD_ART = {
    wucht: 'shell-spreng', gruppe: 'shell-mehrfach', schaden: 'goal-vernichten', gegner: 'type-mehrere', zuege: 'type-ueberleben',
    quote: 'branch-genauigkeit', strecke: 'slot-ketten', lohn: 'item-geld', serie: 'item-stern', stufe: 'type-turnier'
};

export function recordRows(profile) {
    return RECORDS.map(entry => {
        const mark = profile.records[entry.id];
        const set = mark !== undefined;
        return {
            id: entry.id, name: entry.name, note: entry.note, icon: RECORD_ART[entry.id] || 'item-stern',
            value: !set || entry.id === 'lohn' ? '' : entry.id === 'stufe' ? 'Stufe ' + mark.value : recordText(entry.id, mark.value), crowns: set && entry.id === 'lohn' ? mark.value : -1,
            place: set ? [missionById(mark.mission).name, mark.vehicle] : []
        };
    });
}

export function missionRows(profile) {
    return MISSIONS.filter(entry => profile.missions[entry.id] !== undefined && profile.missions[entry.id].best !== null).map(entry => {
        const record = profile.missions[entry.id];
        return {
            id: entry.id, number: entry.number, name: entry.name, region: regionById(entry.region).name, stars: record.stars, tries: record.tries, wins: record.wins,
            turns: String(record.best.turns), hits: record.best.hits + ' %', taken: record.best.taken + ' LP'
        };
    });
}

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

function tenth(value) {
    return String(Math.round(value * 10) / 10);
}

export function headlines(profile) {
    const s = profile.stats, none = 'Noch kein Gefecht';
    return [
        {
            id: 'siege', label: 'Siege', value: money(s.wins), crowns: -1, icon: 'item-stern', share: s.battles === 0 ? 0 : s.wins / s.battles,
            note: s.battles === 0 ? none : 'in ' + money(s.battles) + (s.battles === 1 ? ' Gefecht' : ' Gefechten')
        },
        {
            id: 'treffer', label: 'Trefferquote', value: s.shots === 0 ? '0 %' : Math.round(100 * s.hits / s.shots) + ' %', crowns: -1, icon: 'branch-genauigkeit',
            share: s.shots === 0 ? 0 : s.hits / s.shots, note: s.shots === 0 ? 'Noch kein Schuss' : money(s.hits) + ' von ' + money(s.shots) + ' Schüssen'
        },
        {
            id: 'gegner', label: 'Besiegte Gegner', value: money(s.kills), crowns: -1, icon: 'goal-vernichten', share: -1,
            note: s.battles === 0 ? none : tenth(s.kills / s.battles) + ' je Gefecht'
        },
        {
            id: 'verdient', label: 'Verdient', value: '', crowns: s.earned, icon: 'item-geld', share: -1,
            note: s.battles === 0 ? none : 'im Schnitt ' + money(s.earned / s.battles) + ' je Gefecht'
        }
    ];
}

const HEADLINES = ['Siege', 'Trefferquote', 'Besiegte Gegner', 'Verdient'];
const STAT_ART = {
    Gefechte: 'type-duell', 'Davon Bosse': 'goal-boss', 'Zerstörte Bauten': 'goal-zerstoeren', 'Schüsse': 'shell-standard', Volltreffer: 'ability-zielhilfe',
    'Schaden ausgeteilt': 'shell-spreng', 'Schaden erlitten': 'slot-panzerung', 'Bewirkte Stürze': 'shell-gelaende', 'Eingesetzte Fähigkeiten': 'slot-modul',
    Gefahren: 'slot-ketten', 'Siege ohne Schaden': 'ability-schild', Ausgegeben: 'item-reparatur'
};

export function statTiles(profile) {
    return statRows(profile).filter(row => !HEADLINES.includes(row.label)).map(row => ({
        label: row.label === 'Davon Bosse' ? 'Besiegte Bosse' : row.label, value: row.text.replace(/\u202f/g, '\u00a0').replace(/ K$/, ' Kronen'),
        icon: STAT_ART[row.label] || 'item-stern'
    }));
}

function lookOf(own) {
    return { type: own.type, paint: own.paint, camo: own.camo, tint: own.tint, mounts: mountsOf(own.loadout) };
}

export function vehicleRows(profile) {
    return profile.vehicles.map((own, n) => ({
        uid: own.uid, name: own.name, type: vehicleById(own.type).name, klass: classById(vehicleById(own.type).klass).name, look: lookOf(own),
        missions: own.log.missions, wins: own.log.wins, share: own.log.missions === 0 ? 0 : own.log.wins / own.log.missions,
        kills: own.log.kills, damage: own.log.damage, taken: own.log.taken, n: n
    })).sort((a, b) => b.missions - a.missions || a.n - b.n);
}

// ---------------------------------------------------------------------------
// Collection
// ---------------------------------------------------------------------------

/** Where a piece of loot is waiting. Hidden missions remain a mystery. */
function lootText(kind, id) {
    const entry = MISSIONS.filter(mission => mission.rewards.items.some(item => item.kind === kind && item.id === id))[0];
    if (entry === undefined) return 'Fundstück aus Wiederholungen';
    if (entry.hidden !== null) return 'Versteckte Mission';
    return (entry.boss ? 'Beute vom Boss: ' : entry.stages !== null ? 'Turnierpreis: ' : 'Belohnung: ') + regionById(entry.region).name;
}

function origin(profile, kind, id, entry) {
    if (entry.source === 'beute') return { text: lootText(kind, id), sale: false };
    const open = availability(profile, kind, id);
    return { text: open.ok ? 'Beim Händler' : 'Beim Händler ab Rang ' + open.rank, sale: true };
}

export function vehicleCards(profile) {
    return VEHICLES.map(vehicle => {
        const own = profile.vehicles.filter(entry => entry.type === vehicle.id);
        const from = own.length > 0 ? { text: own.length === 1 ? 'In der Garage' : own.length + ' in der Garage', sale: false } : origin(profile, 'vehicle', vehicle.id, vehicle);
        return {
            id: vehicle.id, name: vehicle.name, klass: classById(vehicle.klass).name, owned: own.length > 0, count: own.length, uid: own.length > 0 ? own[0].uid : 0,
            collect: vehicle.collect, source: from.text, sale: from.sale,
            look: own.length > 0 ? lookOf(own[0]) : { type: vehicle.id, paint: 'oliv', camo: 'keine', tint: 'blau', mounts: mountsOf(startLoadout(vehicle)) }
        };
    });
}

export function shopArea(slot) {
    return AREAS.filter(area => slotsOf(area.id).some(entry => entry.id === slot))[0].id;
}

export function partCards(profile) {
    return COMPONENTS.filter(part => part.rarity !== 'normal').map(part => {
        const holds = own => {
            const place = own.loadout[part.slot];
            return Array.isArray(place) ? place.includes(part.id) : place === part.id;
        };
        const mounted = profile.vehicles.filter(holds), stored = profile.parts[part.id] || 0;
        const owned = mounted.length + stored > 0;
        const from = owned ? { text: ownedText(stored, mounted.length), sale: false } : origin(profile, 'part', part.id, part);
        const fitting = profile.vehicles.filter(own => part.classes === null || part.classes.includes(vehicleById(own.type).klass));
        const active = fitting.filter(own => own.uid === profile.active);
        const target = mounted[0] || (owned ? active[0] || fitting[0] : undefined);
        return {
            id: part.id, name: part.name, slot: part.slot, slotName: slotById(part.slot).name, look: part.look, rarity: part.rarity, grade: part.grade,
            owned: owned, source: from.text, sale: from.sale, uid: target === undefined ? 0 : target.uid
        };
    });
}

// ---------------------------------------------------------------------------
// Ranks
// ---------------------------------------------------------------------------

export function rankRows(profile) {
    const here = rankOf(profile.xp);
    const some = (count, one, many) => count === 0 ? [] : [count + ' ' + (count === 1 ? one : many)];
    return RANKS.map(entry => {
        const sold = list => list.filter(item => item.source !== 'beute' && item.rank === entry.rank);
        const goods = sold(VEHICLES).map(vehicle => vehicle.name).concat(some(sold(COMPONENTS).length, 'Bauteil', 'Bauteile'),
            some(sold(SHELLS).filter(shell => shell.price > 0).length, 'Geschoss', 'Geschosse'),
            some(sold(PAINTS.concat(CAMOS)).filter(look => look.source !== 'gegner' && look.price > 0).length, 'Lackierung', 'Lackierungen'));
        return {
            rank: entry.rank, name: entry.name, xp: entry.xp, state: entry.rank < here ? 'erreicht' : entry.rank === here ? 'hier' : 'offen',
            gain: goods.length === 0 ? 'Ein Fertigkeitspunkt' : 'Neu beim Händler: ' + goods.join(', ')
        };
    });
}

export function awardList(profile, group) {
    return awardsOf(profile).filter(entry => group === 'alle' || entry.group === group);
}

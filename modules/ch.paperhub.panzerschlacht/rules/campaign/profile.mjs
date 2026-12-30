// IRON WALL campaign: create, check and change the player profile. Pure JSON, structure in the design, section 12.
//
//   createProfile(wish, seed)   wish = { name, emblem, tank: 'keiler' | 'luchs', difficulty }
//   readProfile(raw)            checked copy or null. raw may be text or an object
//   act(profile, action)        { ok, reason, message, profile, gained }
//        The profile passed in stays unchanged. ok: false returns it unchanged.
//        reason is a short code, message a sentence for the display.
//        gained = null or { news, settlement, missions, rank, awards, records }
//          news        [{ kind, id, text }] kind: 'rang' 'mission' 'region' 'ware' 'auszeichnung' 'rekord'
//          settlement  result of settle(), only after 'abrechnen'
//          missions    newly opened missions, rank = new rank or 0, awards and records = IDs
//   pointsOf(profile)           { total, spent, free } skill points: one per rank, one per New campaign +
//   resetPrice(profile)         cost of unlearning all skills
//   summaryOf(profile)          { name, emblem, rank, rankName, won, total, stars, money, ng, battles, vehicle }
//   vehicleOf(profile, uid)     vehicle or null
//   cleanName(text)             name without control characters, at most NAME_LIMIT characters
//   START_TANKS, DIFFICULTIES, TINTS, NAME_LIMIT, SET_LIMIT, VEHICLE_LIMIT
//
// ACTIONS, action.type with further fields
//   kaufen        { kind: 'vehicle' | 'part' | 'shell' | 'paint' | 'camo', id, count }   or { offer: number }
//   verkaufen     { kind: 'part' | 'shell', id, count } | { kind: 'vehicle', uid }
//   einbauen      { uid, slot, id, index }   the previous part goes into the store
//   ausbauen      { uid, slot, index }       secondary weapon, protection and modules only
//   beladen       { uid, shells }            desired load, may exceed the supply
//   reparieren    { uid, to }                up to the share to, fully if omitted
//   waehlen       { uid }
//   umbenennen    { uid, name }
//   wappen        { emblem }                 applies to the whole company
//   lackieren     { uid, paint, camo, tint } omitted fields stay
//   setSpeichern  { uid, name, index }       without index a new slot
//   setLaden, setLoeschen   { uid, index }
//   fertigkeit    { id },  fertigkeitenZuruecksetzen {}
//   schwierigkeit { value }
//   abrechnen     { setup, tally, won }      setup as from buildSetup(), also after defeat and abort
//   turnierAufgeben {},  weiterfuehren {},  gelesen {}
//
// Every battle carries in setup.run the number following the last booked one (settled). Afterwards it no longer
// matches, so the same battle can never be booked twice.

import { EMBLEMS } from '../match.mjs';
import { VEHICLES, vehicleById } from './vehicles.mjs';
import { SLOTS, componentById, slotById } from './components.mjs';
import { shellById } from './shells.mjs';
import { PAINTS, CAMOS, paintById, camoById } from './paints.mjs';
import { startLoadout, swap, fits, fitsShells, statsOf, partsOf } from './fleet.mjs';
import { perkById, perkBlock, perkCost, validPerks, rankOf, rankProgress } from './perks.mjs';
import { MISSIONS, COUNTED, missionById, regionById, stateOf, openMissions, regionState, progressOf } from './missions.mjs';
import { settle, repairPrice, itemName, owns } from './rewards.mjs';
import { priceOf, sellPrice, canSell, availability, offersOf, offerPeriod } from './shop.mjs';
import { freshStats, freshLog, bookBattle, newAwards, awardById, validStats, validRecords, RECORDS } from './awards.mjs';

export const START_TANKS = Object.freeze(['keiler', 'luchs']);
export const DIFFICULTIES = Object.freeze([
    { id: 'rekrut', name: 'Rekrut', note: 'Empfohlen für den ersten Feldzug. Gegner zielen schlechter, der Lohn ist etwas tiefer.' },
    { id: 'soldat', name: 'Soldat', note: 'Für Geübte. Gegner zielen genauer, dafür gibt es den vollen Lohn.' },
    { id: 'veteran', name: 'Veteran', note: 'Gegner zielen besser, der Lohn ist höher.' }
].map(Object.freeze));
export const TINTS = Object.freeze(['rot', 'blau', 'gruen', 'gelb', 'violett', 'grau']);
export const NAME_LIMIT = 14;
export const SET_LIMIT = 4;
export const VEHICLE_LIMIT = 24;    // this many tanks can be bought

/** Collector's items also go into a full garage as a reward. Each exists only once. */
const VEHICLE_MOST = VEHICLE_LIMIT + VEHICLES.filter(vehicle => vehicle.collect).length;

const START_MONEY = 600;
const START_SHELLS = Object.freeze({ spreng: 2, abprall: 2 });
const MOST = 999, RICH = 9999999, NEWS_LIMIT = 40;
const RESET_BASE = 150, RESET_POINT = 100;
const FREE_SLOTS = ['neben', 'schutz', 'modul'];
const LISTS = ['schutz', 'modul'];
const KEYS = ['v', 'name', 'emblem', 'seed', 'difficulty', 'ng', 'money', 'xp', 'perks', 'spent', 'vehicles', 'active', 'parts', 'shells',
    'missions', 'settled', 'cup', 'offers', 'unlocked', 'awards', 'records', 'stats', 'news'];

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function whole(value, low, high) {
    return Number.isInteger(value) && value >= low && value <= high;
}

function sameKeys(value, keys) {
    return isRecord(value) && Object.keys(value).length === keys.length && keys.every(key => value[key] !== undefined);
}

function amount(count, one, many) {
    return count + ' ' + (count === 1 ? one : many);
}

export function cleanName(text) {
    if (typeof text !== 'string') return '';
    const visible = text.slice(0, 200)
        .replace(/\s+/g, ' ')
        .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufff9-\uffff]/g, '')
        .replace(/([\ud800-\udbff][\udc00-\udfff])|[\ud800-\udfff]/g, '$1')
        .trim();
    // A character made of two halves is not cut apart.
    const last = visible.charCodeAt(NAME_LIMIT - 1);
    const end = visible.length > NAME_LIMIT && last >= 0xd800 && last <= 0xdbff ? NAME_LIMIT - 1 : NAME_LIMIT;
    return visible.slice(0, end).trim();
}

function newVehicle(uid, type) {
    const vehicle = vehicleById(type);
    return {
        uid: uid, type: type, name: vehicle.name, hp: 1, loadout: startLoadout(vehicle), sets: [], paint: 'oliv', camo: 'keine', tint: 'blau',
        shells: {}, log: freshLog()
    };
}

export function createProfile(wish, seed) {
    const given = wish || {};
    const tank = newVehicle(1, START_TANKS.includes(given.tank) ? given.tank : START_TANKS[0]);
    tank.shells = Object.assign({}, START_SHELLS);
    // The Lynx's short barrel does not take medium calibres.
    trimShells(tank, []);
    return {
        v: 1, name: cleanName(given.name) || 'Wacholder', emblem: EMBLEMS.includes(given.emblem) ? given.emblem : 'wolf', seed: seed >>> 0,
        difficulty: DIFFICULTIES.some(entry => entry.id === given.difficulty) ? given.difficulty : 'rekrut', ng: 0,
        money: START_MONEY, xp: 0, perks: [], spent: 0, vehicles: [tank], active: 1, parts: {}, shells: Object.assign({}, START_SHELLS),
        missions: {}, settled: 0, cup: null, offers: { period: 0, rank: 1, taken: [] },
        unlocked: { vehicles: [], parts: [], paints: free(PAINTS), camos: free(CAMOS) },
        awards: {}, records: {}, stats: freshStats(), news: []
    };
}

function free(list) {
    return list.filter(entry => entry.source === 'frei').map(entry => entry.id);
}

export function vehicleOf(profile, uid) {
    for (const vehicle of profile.vehicles) if (vehicle.uid === uid) return vehicle;
    return null;
}

export function pointsOf(profile) {
    const total = rankOf(profile.xp) + profile.ng;
    return { total: total, spent: profile.spent, free: total - profile.spent };
}

export function resetPrice(profile) {
    return RESET_BASE + RESET_POINT * profile.spent;
}

export function summaryOf(profile) {
    const rank = rankProgress(profile.xp), progress = progressOf(profile);
    return {
        name: profile.name, emblem: profile.emblem, rank: rank.rank, rankName: rank.name, won: progress.won, total: progress.total,
        stars: COUNTED.reduce((sum, id) => sum + (profile.missions[id] === undefined ? 0 : profile.missions[id].stars), 0),
        money: profile.money, ng: profile.ng, battles: profile.settled, vehicle: vehicleOf(profile, profile.active).name
    };
}

// ---------------------------------------------------------------------------
// Checking when reading
// ---------------------------------------------------------------------------

function idList(value, find) {
    return Array.isArray(value) && value.every((id, n) => typeof id === 'string' && find(id) !== null && value.indexOf(id) === n);
}

function counts(value, find) {
    return isRecord(value) && Object.keys(value).every(id => id !== 'standard' && find(id) !== null && whole(value[id], 1, MOST));
}

/**
 * Only the structure counts, not power and weight: if an update changes the values of a part, the
 * profile stays readable, and buildSetup() names the reason why this tank has to be refitted.
 */
function validLoadout(vehicle, loadout) {
    if (!sameKeys(loadout, SLOTS.map(slot => slot.id))) return false;
    return SLOTS.every(slot => {
        const place = loadout[slot.id];
        const ids = LISTS.includes(slot.id) ? place : [place];
        if (!Array.isArray(ids)) return false;
        if (slot.id === 'neben' && place === '') return true;
        if (FREE_SLOTS.includes(slot.id) && ids.length > vehicle.plugs[slot.id]) return false;
        return idList(ids, id => {
            const part = componentById(id);
            return part !== null && part.slot === slot.id && (part.classes === null || part.classes.includes(vehicle.klass)) ? part : null;
        });
    });
}

function validVehicle(own, unlocked) {
    if (!sameKeys(own, ['uid', 'type', 'name', 'hp', 'loadout', 'sets', 'paint', 'camo', 'tint', 'shells', 'log'])) return false;
    const type = vehicleById(own.type);
    return whole(own.uid, 1, 999999) && type !== null && own.name !== '' && cleanName(own.name) === own.name
        && typeof own.hp === 'number' && own.hp > 0 && own.hp <= 1 && validLoadout(type, own.loadout)
        && unlocked.paints.includes(own.paint) && unlocked.camos.includes(own.camo) && TINTS.includes(own.tint) && counts(own.shells, shellById)
        && Array.isArray(own.sets) && own.sets.length <= SET_LIMIT && own.sets.every(set => sameKeys(set, ['name', 'loadout', 'shells'])
            && set.name !== '' && cleanName(set.name) === set.name && validLoadout(type, set.loadout) && counts(set.shells, shellById))
        && sameKeys(own.log, Object.keys(freshLog())) && Object.keys(own.log).every(key => whole(own.log[key], 0, Number.MAX_SAFE_INTEGER))
        && own.log.wins <= own.log.missions;
}

function flags(value) {
    return Array.isArray(value) && value.length === 3 && value.every(flag => typeof flag === 'boolean');
}

function validMission(profile, id) {
    const entry = missionById(id), record = profile.missions[id];
    if (entry === null || !sameKeys(record, ['tries', 'wins', 'stars', 'extras', 'best'])) return false;
    const met = flags(record.extras) ? record.extras.filter(Boolean).length : -1;
    if (met < 0 || !whole(record.tries, 0, 99999) || !whole(record.wins, 0, record.tries) || !whole(record.stars, 0, 3)) return false;
    const best = record.best;
    if (best !== null && !(sameKeys(best, ['turns', 'hits', 'taken']) && whole(best.turns, 0, 99) && whole(best.hits, 0, 100) && whole(best.taken, 0, 99999))) return false;
    if (record.wins === 0) return record.stars === 0 && met === 0 && (best === null || profile.ng > 0);
    // Three stars require all bonus goals in the same battle, the list collects them across all battles.
    if (best === null || record.stars < (met > 0 ? 2 : 1) || (record.stars === 3 && met < 3)) return false;
    const before = Object.assign({}, profile, { missions: Object.assign({}, profile.missions) });
    delete before.missions[id];
    return stateOf(before, id) === 'offen';
}

function validCup(profile) {
    const cup = profile.cup;
    if (cup === null) return true;
    if (!sameKeys(cup, ['mission', 'stage', 'uid', 'shells', 'extras'])) return false;
    const entry = missionById(cup.mission);
    return entry !== null && entry.stages !== null && whole(cup.stage, 1, entry.stages.length - 1) && vehicleOf(profile, cup.uid) !== null
        && counts(cup.shells, shellById) && Object.keys(cup.shells).every(id => cup.shells[id] <= (profile.shells[id] || 0))
        && flags(cup.extras) && ['offen', 'gewonnen'].includes(stateOf(profile, cup.mission));
}

function validNews(news) {
    return Array.isArray(news) && news.length <= NEWS_LIMIT && news.every(entry => sameKeys(entry, ['kind', 'id', 'text'])
        && Object.keys(entry).every(key => typeof entry[key] === 'string' && entry[key].length <= 200));
}

function valid(p) {
    if (!sameKeys(p, KEYS) || p.v !== 1) return false;
    if (typeof p.name !== 'string' || p.name === '' || cleanName(p.name) !== p.name || !EMBLEMS.includes(p.emblem)) return false;
    if (!whole(p.seed, 0, 4294967295) || !DIFFICULTIES.some(entry => entry.id === p.difficulty) || !whole(p.ng, 0, 99)) return false;
    if (!whole(p.money, 0, RICH) || !whole(p.xp, 0, RICH) || !whole(p.settled, 0, RICH)) return false;
    if (!idList(p.perks, perkById) || !validPerks(p.perks) || p.spent !== perkCost(p.perks) || p.spent > rankOf(p.xp) + p.ng) return false;
    const unlocked = p.unlocked;
    if (!sameKeys(unlocked, ['vehicles', 'parts', 'paints', 'camos']) || !idList(unlocked.vehicles, vehicleById) || !idList(unlocked.parts, componentById)) return false;
    const forPlayer = find => id => find(id) !== null && find(id).source !== 'gegner' ? find(id) : null;
    if (!idList(unlocked.paints, forPlayer(paintById)) || !idList(unlocked.camos, forPlayer(camoById))) return false;
    if (!free(PAINTS).every(id => unlocked.paints.includes(id)) || !free(CAMOS).every(id => unlocked.camos.includes(id))) return false;
    if (!Array.isArray(p.vehicles) || p.vehicles.length === 0 || p.vehicles.length > VEHICLE_MOST) return false;
    if (!p.vehicles.every(own => validVehicle(own, unlocked))) return false;
    if (!p.vehicles.every((own, n) => p.vehicles.findIndex(other => other.uid === own.uid) === n) || vehicleOf(p, p.active) === null) return false;
    if (!counts(p.parts, componentById) || !counts(p.shells, shellById)) return false;
    if (!isRecord(p.missions) || !Object.keys(p.missions).every(id => validMission(p, id)) || !validCup(p)) return false;
    if (!sameKeys(p.offers, ['period', 'rank', 'taken']) || !whole(p.offers.period, 0, offerPeriod(p)) || !whole(p.offers.rank, 1, rankOf(p.xp)) || !Array.isArray(p.offers.taken)
        || !p.offers.taken.every((n, i) => whole(n, 0, 9) && p.offers.taken.indexOf(n) === i)) return false;
    if (!isRecord(p.awards) || !Object.keys(p.awards).every(id => awardById(id) !== null && whole(p.awards[id], 0, p.settled))) return false;
    return validStats(p.stats) && p.stats.battles === p.settled && validRecords(p.records) && validNews(p.news);
}

export function readProfile(raw) {
    let value = raw;
    if (typeof raw === 'string') {
        try {
            value = JSON.parse(raw);
        } catch (error) {
            return null;
        }
    }
    return valid(value) ? clone(value) : null;
}

// ---------------------------------------------------------------------------
// Changing
// ---------------------------------------------------------------------------

/** Aborts an action. act() turns this into the response. */
function Refusal(reason, message) {
    this.reason = reason;
    this.message = message;
}

function refuse(reason, message) {
    throw new Refusal(reason, message);
}

function add(stock, id, count) {
    const left = Math.min(MOST, (stock[id] || 0) + count);
    if (left > 0) stock[id] = left;
    else delete stock[id];
}

function mine(p, uid) {
    const own = vehicleOf(p, uid);
    if (own === null) refuse('panzer', 'Diesen Panzer besitzt du nicht.');
    return own;
}

/** A tank in a tournament stays as it entered. */
function atHome(p, uid) {
    const own = mine(p, uid);
    if (p.cup !== null && p.cup.uid === uid) refuse('turnier', own.name + ' steht im ' + missionById(p.cup.mission).name + '. Bis zum Schluss bleibt alles, wie es ist.');
    return own;
}

function pay(p, price) {
    if (price > p.money) refuse('geld', 'Dafür fehlen dir ' + (price - p.money) + ' Kronen.');
    p.money -= price;
    p.stats.spent += price;
}

function earn(p, sum) {
    p.money = Math.min(RICH, p.money + sum);
}

function countOf(action) {
    const count = action.count === undefined ? 1 : action.count;
    if (!whole(count, 1, MOST)) refuse('anzahl', 'Diese Anzahl ist nicht möglich.');
    return count;
}

/** Trims the desired load to barrel and store. */
function trimShells(own, perks) {
    const stats = statsOf(vehicleById(own.type), own.loadout, perks, null);
    for (const id of Object.keys(own.shells)) {
        const only = {};
        only[id] = 1;
        if (fitsShells(Object.assign({}, stats, { cargo: MOST }), only).length > 0) delete own.shells[id];
    }
    const ids = Object.keys(own.shells);
    while (fitsShells(stats, own.shells).length > 0) add(own.shells, ids.filter(id => own.shells[id] > 0).pop(), -1);
}

function mount(p, own, loadout) {
    const reasons = fits(vehicleById(own.type), loadout, p.perks);
    if (reasons.length > 0) refuse('einbau', reasons[0]);
    own.loadout = loadout;
    trimShells(own, p.perks);
}

function idsOf(loadout) {
    return partsOf(loadout).map(entry => entry.part.id);
}

function receive(p, kind, id, count) {
    if (kind === 'part') add(p.parts, id, count);
    else if (kind === 'shell') add(p.shells, id, count);
    else if (kind === 'paint') p.unlocked.paints.push(id);
    else if (kind === 'camo') p.unlocked.camos.push(id);
    else if (kind === 'vehicle') p.vehicles.push(newVehicle(1 + p.vehicles.reduce((most, own) => Math.max(most, own.uid), 0), id));
    else if (kind === 'offer') p.unlocked[vehicleById(id) !== null ? 'vehicles' : 'parts'].push(id);
}

/** Remembers the rank with which the special offers begin: a promotion does not swap them in mid-period. */
function renewOffers(p) {
    const period = offerPeriod(p);
    if (p.offers.period !== period) p.offers = { period: period, rank: rankOf(p.xp), taken: [] };
}

const ACTIONS = {
    kaufen(p, action) {
        if (action.offer !== undefined) {
            const offer = offersOf(p).list[action.offer];
            if (offer === undefined) refuse('angebot', 'Dieses Angebot gibt es nicht mehr.');
            if (offer.taken) refuse('angebot', 'Dieses Angebot hast du schon genutzt.');
            pay(p, offer.price);
            receive(p, offer.kind, offer.id, offer.count);
            renewOffers(p);
            p.offers.taken.push(offer.index);
            return offer.name + ' liegt im Lager.';
        }
        const kind = action.kind, id = action.id;
        const open = availability(p, kind, id);
        if (!open.ok) refuse('gesperrt', open.why);
        const count = kind === 'part' || kind === 'shell' ? countOf(action) : 1;
        if ((kind === 'paint' || kind === 'camo') && owns(p, kind, id)) refuse('besitz', 'Das gehört dir schon.');
        if (kind === 'vehicle' && p.vehicles.length >= VEHICLE_LIMIT) refuse('platz', 'In der Garage ist kein Platz mehr.');
        const stock = kind === 'part' ? p.parts : p.shells;
        if ((kind === 'part' || kind === 'shell') && (stock[id] || 0) + count > MOST) refuse('platz', 'So viel fasst das Lager nicht.');
        pay(p, priceOf(p, kind, id).price * count);
        receive(p, kind, id, count);
        const name = itemName(kind, id);
        if (kind === 'vehicle') return name + ' steht in der Garage.';
        if (kind === 'shell') return count + ' × ' + name + ' gekauft.';
        return kind === 'part' ? (count === 1 ? name : count + ' × ' + name) + ' liegt im Lager.' : name + ' gehört jetzt dir.';
    },

    verkaufen(p, action) {
        const kind = action.kind, id = kind === 'vehicle' ? action.uid : action.id;
        const why = canSell(p, kind, id);
        if (why !== '') refuse('verkauf', why);
        if (kind === 'vehicle') {
            const own = mine(p, id), start = vehicleById(own.type).start;
            const sum = sellPrice(p, 'vehicle', id);
            for (const entry of partsOf(own.loadout)) if (start[entry.slot] !== entry.part.id) add(p.parts, entry.part.id, 1);
            p.vehicles = p.vehicles.filter(other => other.uid !== id);
            if (p.active === id) p.active = p.vehicles[0].uid;
            earn(p, sum);
            return own.name + ' für ' + sum + ' Kronen verkauft. Zusätzliche Teile liegen im Lager.';
        }
        const count = countOf(action), stock = kind === 'part' ? p.parts : p.shells;
        if (count > (stock[id] || 0)) refuse('vorrat', 'So viel liegt nicht im Lager.');
        const sum = sellPrice(p, kind, id) * count;
        add(stock, id, 0 - count);
        earn(p, sum);
        return count + ' × ' + itemName(kind, id) + ' für ' + sum + ' Kronen verkauft.';
    },

    einbauen(p, action) {
        const own = atHome(p, action.uid), part = componentById(action.id);
        if (part === null || part.slot !== action.slot) refuse('teil', 'Dieses Teil passt nicht auf diesen Platz.');
        if (!(p.parts[part.id] > 0)) refuse('vorrat', part.name + ' liegt nicht im Lager.');
        const list = LISTS.includes(part.slot);
        if (list && action.index !== undefined && !whole(action.index, 0, 9)) refuse('platz', 'Diesen Platz gibt es nicht.');
        const old = list ? own.loadout[part.slot][action.index === undefined ? own.loadout[part.slot].length : action.index] : own.loadout[part.slot];
        mount(p, own, swap(own.loadout, part.slot, part.id, action.index));
        add(p.parts, part.id, -1);
        if (old) add(p.parts, old, 1);
        return part.name + ' eingebaut.';
    },

    ausbauen(p, action) {
        const own = atHome(p, action.uid), slot = slotById(action.slot);
        if (slot === null) refuse('platz', 'Diesen Platz gibt es nicht.');
        if (!FREE_SLOTS.includes(slot.id)) refuse('fest', slot.name + ' muss besetzt bleiben. Baue direkt ein anderes Teil ein.');
        const list = LISTS.includes(slot.id);
        const id = list ? own.loadout[slot.id][action.index] : own.loadout[slot.id];
        if (!id) refuse('leer', 'Dieser Platz ist schon leer.');
        mount(p, own, swap(own.loadout, slot.id, '', action.index));
        add(p.parts, id, 1);
        return componentById(id).name + ' ausgebaut.';
    },

    beladen(p, action) {
        const own = atHome(p, action.uid), shells = {};
        if (!isRecord(action.shells)) refuse('beladung', 'Diese Beladung ist nicht möglich.');
        for (const id of Object.keys(action.shells)) {
            const count = action.shells[id];
            if (shellById(id) === null || id === 'standard' || !whole(count, 0, MOST)) refuse('beladung', 'Diese Beladung ist nicht möglich.');
            if (count > 0) shells[id] = count;
        }
        const reasons = fitsShells(statsOf(vehicleById(own.type), own.loadout, p.perks, null), shells);
        if (reasons.length > 0) refuse('beladung', reasons[0]);
        own.shells = shells;
        return 'Beladung für ' + own.name + ' gemerkt.';
    },

    reparieren(p, action) {
        const own = atHome(p, action.uid), to = action.to === undefined ? 1 : action.to;
        if (own.hp >= 1) refuse('heil', own.name + ' ist unbeschädigt.');
        if (typeof to !== 'number' || !(to > own.hp && to <= 1)) refuse('anteil', 'So weit ist ' + own.name + ' schon instand.');
        const price = repairPrice(p, own, to - own.hp);
        pay(p, price);
        p.stats.repaired += price;
        own.hp = to;
        return own.name + ' für ' + price + ' Kronen repariert.';
    },

    waehlen(p, action) {
        p.active = mine(p, action.uid).uid;
        return vehicleOf(p, p.active).name + ' ist einsatzbereit.';
    },

    umbenennen(p, action) {
        const own = mine(p, action.uid), name = cleanName(action.name);
        if (name === '') refuse('name', 'Der Name braucht mindestens ein Zeichen.');
        own.name = name;
        return 'Der Panzer heisst jetzt ' + name + '.';
    },

    wappen(p, action) {
        if (!EMBLEMS.includes(action.emblem)) refuse('wappen', 'Dieses Wappen gibt es nicht.');
        p.emblem = action.emblem;
        return 'Das neue Wappen steht auf allen Panzern.';
    },

    lackieren(p, action) {
        const own = mine(p, action.uid);
        const paint = action.paint === undefined ? own.paint : action.paint, camo = action.camo === undefined ? own.camo : action.camo;
        const tint = action.tint === undefined ? own.tint : action.tint;
        if (!p.unlocked.paints.includes(paint) || !p.unlocked.camos.includes(camo)) refuse('gesperrt', 'Das gehört dir noch nicht. Der Händler hilft weiter.');
        if (!TINTS.includes(tint)) refuse('farbe', 'Diese Kennfarbe gibt es nicht.');
        own.paint = paint;
        own.camo = camo;
        own.tint = tint;
        return own.name + ' ist frisch lackiert.';
    },

    setSpeichern(p, action) {
        const own = mine(p, action.uid), index = action.index === undefined ? own.sets.length : action.index;
        if (!whole(index, 0, own.sets.length)) refuse('platz', 'Diesen Speicherplatz gibt es nicht.');
        if (index >= SET_LIMIT) refuse('voll', 'Alle ' + SET_LIMIT + ' Speicherplätze sind belegt.');
        const name = cleanName(action.name) || 'Ausstattung ' + (index + 1);
        own.sets[index] = clone({ name: name, loadout: own.loadout, shells: own.shells });
        return '«' + name + '» gespeichert.';
    },

    setLaden(p, action) {
        const own = atHome(p, action.uid), set = own.sets[action.index];
        if (set === undefined) refuse('platz', 'Auf diesem Platz ist nichts gespeichert.');
        const stock = Object.assign({}, p.parts), missing = [];
        for (const id of idsOf(own.loadout)) add(stock, id, 1);
        for (const id of idsOf(set.loadout)) {
            if (!(stock[id] > 0)) missing.push(componentById(id).name);
            else add(stock, id, -1);
        }
        if (missing.length > 0) refuse('vorrat', 'Dafür fehlt im Lager: ' + missing.join(', ') + '.');
        own.shells = clone(set.shells);
        mount(p, own, clone(set.loadout));
        p.parts = stock;
        return '«' + set.name + '» eingebaut.';
    },

    setLoeschen(p, action) {
        const own = mine(p, action.uid), set = own.sets[action.index];
        if (set === undefined) refuse('platz', 'Auf diesem Platz ist nichts gespeichert.');
        own.sets.splice(action.index, 1);
        return '«' + set.name + '» gelöscht.';
    },

    fertigkeit(p, action) {
        const why = perkBlock(p.perks, action.id, pointsOf(p).free);
        if (why !== '') refuse('fertigkeit', why);
        p.perks.push(action.id);
        p.spent = perkCost(p.perks);
        return '«' + perkById(action.id).name + '» gelernt.';
    },

    fertigkeitenZuruecksetzen(p) {
        if (p.perks.length === 0) refuse('leer', 'Du hast noch keine Fertigkeit gelernt.');
        if (p.cup !== null) refuse('turnier', 'Während eines Turniers geht das nicht.');
        for (const own of p.vehicles) {
            const reasons = fits(vehicleById(own.type), own.loadout, []);
            if (reasons.length > 0) refuse('einbau', 'Ohne Fertigkeiten fährt ' + own.name + ' nicht mehr. ' + reasons[0]);
        }
        pay(p, resetPrice(p));
        p.perks = [];
        p.spent = 0;
        for (const own of p.vehicles) trimShells(own, p.perks);
        return 'Alle Fertigkeitspunkte sind wieder frei.';
    },

    schwierigkeit(p, action) {
        const mode = DIFFICULTIES.filter(entry => entry.id === action.value)[0];
        if (mode === undefined) refuse('stufe', 'Diese Schwierigkeit gibt es nicht.');
        p.difficulty = mode.id;
        return 'Schwierigkeit: ' + mode.name + '. ' + mode.note;
    },

    turnierAufgeben(p) {
        if (p.cup === null) refuse('turnier', 'Es läuft kein Turnier.');
        const name = missionById(p.cup.mission).name;
        p.cup = null;
        return name + ' aufgegeben.';
    },

    weiterfuehren(p) {
        if (p.missions.korvin === undefined || p.missions.korvin.wins === 0) refuse('gesperrt', 'Zuerst musst du Marschall Korvin besiegen.');
        if (p.cup !== null) refuse('turnier', 'Beende zuerst das Turnier.');
        p.ng = Math.min(99, p.ng + 1);
        for (const id of Object.keys(p.missions)) {
            if (missionById(id).repeat) continue;
            p.missions[id] = { tries: 0, wins: 0, stars: 0, extras: [false, false, false], best: p.missions[id].best };
        }
        return 'Der Neue Feldzug+ ' + p.ng + ' beginnt. Panzer, Teile und Fertigkeiten bleiben dir.';
    },

    gelesen(p) {
        p.news = [];
        return '';
    }
};

/** Books a battle, returns settlement and broken records. */
function book(p, action) {
    const setup = action.setup, tally = action.tally, won = action.won;
    if (!isRecord(setup) || !isRecord(tally) || typeof won !== 'boolean') refuse('gefecht', 'Dieses Gefecht lässt sich nicht abrechnen.');
    if (setup.run <= p.settled) refuse('doppelt', 'Dieses Gefecht ist schon abgerechnet.');
    const entry = missionById(setup.mission);
    const cup = p.cup !== null && p.cup.mission === setup.mission ? p.cup : null;
    if (setup.run !== p.settled + 1 || setup.ng !== p.ng || entry === null || !['offen', 'gewonnen'].includes(stateOf(p, setup.mission))
        || (p.cup !== null && cup === null) || setup.stage !== (cup === null ? 0 : cup.stage) || (!setup.loan && vehicleOf(p, setup.uid) === null)) {
        refuse('gefecht', 'Dieses Gefecht gehört nicht zum heutigen Stand der Kampagne.');
    }
    const result = settle(p, setup, tally, won);
    const finished = result.stars > 0;

    p.settled += 1;
    earn(p, result.total.money);
    p.xp = Math.min(RICH, p.xp + result.total.xp);
    renewOffers(p);
    for (const shell of result.shells) add(p.shells, shell.id, shell.back - Math.min(shell.charged, p.shells[shell.id] || 0));
    for (const item of result.items) receive(p, item.kind, item.id, item.count);
    if (result.repair !== null) vehicleOf(p, setup.uid).hp = result.repair.after;

    const old = p.missions[setup.mission] || { tries: 0, wins: 0, stars: 0, extras: [false, false, false], best: null };
    const quote = tally.shots === 0 ? 0 : Math.round(100 * tally.hits / tally.shots);
    p.missions[setup.mission] = {
        tries: old.tries + (setup.stage === 0 ? 1 : 0), wins: old.wins + (finished ? 1 : 0), stars: Math.max(old.stars, result.stars),
        extras: old.extras.map((met, n) => met || (finished && result.extras[n])),
        best: !finished ? old.best : old.best === null ? { turns: tally.turns, hits: quote, taken: tally.taken }
            : { turns: Math.min(old.best.turns, tally.turns), hits: Math.max(old.best.hits, quote), taken: Math.min(old.best.taken, tally.taken) }
    };
    p.cup = null;
    if (result.cup !== null && result.cup.next !== '') {
        const shells = {};
        const own = setup.units.filter(unit => unit.own === true)[0];
        for (const id of Object.keys(own.shells)) {
            if (id === 'standard') continue;
            const used = result.shells.filter(shell => shell.id === id)[0];
            const left = own.shells[id] - (setup.given[id] || 0) - (used === undefined ? 0 : used.charged - used.back);
            if (left > 0) shells[id] = Math.min(left, p.shells[id] || 0);
        }
        p.cup = { mission: setup.mission, stage: setup.stage + 1, uid: setup.uid, shells: shells, extras: result.extras };
    }
    return { settlement: result, records: bookBattle(p, setup, tally, won, result) };
}

function openRegions(p) {
    const seen = [];
    for (const entry of MISSIONS) if (!seen.includes(entry.region) && regionState(p, entry.region).open) seen.push(entry.region);
    return seen;
}

/** What has resulted from the action, also in p.news for later. */
function gains(before, p, booked) {
    const news = [];
    const tell = (kind, id, text) => news.push({ kind: kind, id: id, text: text });
    const rank = rankOf(p.xp) > rankOf(before.xp) ? rankOf(p.xp) : 0;
    if (rank > 0) tell('rang', String(rank), 'Rang ' + rank + ': ' + rankProgress(p.xp).name + '. Du hast ' + amount(pointsOf(p).free, 'Fertigkeitspunkt', 'Fertigkeitspunkte') + ' frei.');
    let missions = [];
    if (booked !== null) {
        const known = openMissions(before);
        missions = openMissions(p).filter(id => !known.includes(id));
        const regions = openRegions(before);
        for (const id of openRegions(p)) if (!regions.includes(id)) tell('region', id, 'Neue Region: ' + regionById(id).name + '.');
        for (const id of missions) tell('mission', id, 'Neue Mission: ' + missionById(id).name + '.');
        for (const item of booked.settlement.items) if (item.kind === 'offer') tell('ware', item.id, item.text);
        for (const id of booked.records) if (before.records[id] !== undefined) tell('rekord', id, 'Neuer Rekord: ' + RECORDS.filter(entry => entry.id === id)[0].name + '.');
    }
    const awards = newAwards(p);
    for (const id of awards) {
        p.awards[id] = p.settled;
        tell('auszeichnung', id, 'Auszeichnung: ' + awardById(id).name + '.');
    }
    if (news.length > 0) p.news = p.news.concat(news).slice(0 - NEWS_LIMIT);
    if (news.length === 0 && booked === null) return null;
    return {
        news: news, settlement: booked === null ? null : booked.settlement, missions: missions, rank: rank, awards: awards,
        records: booked === null ? [] : booked.records
    };
}

export function act(profile, action) {
    const type = isRecord(action) ? action.type : '';
    const p = clone(profile);
    let message = '', booked = null;
    try {
        if (type === 'abrechnen') {
            booked = book(p, action);
            message = booked.settlement.stars > 0 ? 'Mission gewonnen.' : action.won ? 'Gefecht gewonnen, das Turnier geht weiter.' : 'Das Gefecht ging verloren.';
        } else if (Object.keys(ACTIONS).includes(type)) {
            message = ACTIONS[type](p, action);
        } else {
            refuse('aktion', 'Diese Aktion gibt es nicht.');
        }
    } catch (error) {
        if (!(error instanceof Refusal)) throw error;
        return { ok: false, reason: error.reason, message: error.message, profile: profile, gained: null };
    }
    const gained = gains(profile, p, booked);
    // What readProfile() would reject later would be lost as a whole campaign. Better to drop this one action.
    if (!valid(p)) return { ok: false, reason: 'pruefung', message: 'Das liess sich nicht übernehmen. Dein Feldzug ist unverändert.', profile: profile, gained: null };
    return { ok: true, reason: '', message: message, profile: p, gained: gained };
}

/** Vehicles of the collection, stating whether they are in the garage. */
export function collectionOf(profile) {
    return VEHICLES.map(vehicle => ({ id: vehicle.id, name: vehicle.name, klass: vehicle.klass, collect: vehicle.collect, owned: owns(profile, 'vehicle', vehicle.id) }));
}

// IRON WALL campaign: traders. Prices, availability, special offers. Buying goes through profile.mjs.
//
//   AREAS        [{ id, name, note }]  panzer waffen munition bauteile spezial reparatur, plus lack for the garage
//   SUPPLIERS    [{ region, name, vehicles, parts, shells }]  once the region is reached, it delivers its goods
//                EARLY ranks earlier and SUPPLIER_CUT cheaper
//   SELL_SHARE   share of the price when selling
//   priceOf(profile, kind, id)      { price, full, reason } reason = '' or reason for the discount
//   sellPrice(profile, kind, id)    proceeds, kind 'part' | 'shell' | 'vehicle' (then id = uid)
//   canSell(profile, kind, id)      '' or reason
//   availability(profile, kind, id) { ok, why, rank } whether the trader sells it
//   offersOf(profile)               { until, list: [{ index, kind, id, name, count, price, full, taken }] }
//                                   changes every OFFER_EVERY battles, derives only from seed and state.
//                                   What counts is the rank at the start of the period (profile.offers.rank)
//   goods(profile, area, options)   cards: [{ kind, id, name, note, price, full, reason, ok, why, rank, rarity,
//                                   stored, mounted, grade, slot, affordable }], options = { slot }
//   sortGoods(list, by)             by: 'preis' | 'rang' | 'name', ties by position in the list
//   repairs(profile)                [{ uid, name, hp, price }] damaged vehicles
//
// Whoever buys cheap and sells dear earns nothing: the lowest purchase price (special offer and
// "Regular customer" together) is above the highest sale. Supplier and offer discounts do not add up.

import { hash, random } from '../det.mjs';
import { VEHICLES, vehicleById } from './vehicles.mjs';
import { COMPONENTS, componentById, slotById } from './components.mjs';
import { SHELLS, shellById } from './shells.mjs';
import { PAINTS, CAMOS, paintById, camoById } from './paints.mjs';
import { perkEffects, rankOf } from './perks.mjs';
import { regionState } from './missions.mjs';
import { repairPrice } from './rewards.mjs';

export const SELL_SHARE = 0.5;
export const SUPPLIER_CUT = 0.1;
export const EARLY = 2;
export const OFFER_EVERY = 3;
const OFFER_CUT = 0.3;
const FOR_OFFER = 51;

export const AREAS = Object.freeze([
    { id: 'panzer', name: 'Panzer', note: 'Ganze Fahrzeuge mit Grundausstattung.' },
    { id: 'waffen', name: 'Waffen', note: 'Hauptwaffen und Nebenwaffen.' },
    { id: 'munition', name: 'Munition', note: 'Preis je Schuss. Standardgeschosse sind gratis.' },
    { id: 'bauteile', name: 'Bauteile', note: 'Panzerung, Motor, Fahrwerk, Ketten, Zielsystem, Lager und Tank.' },
    { id: 'spezial', name: 'Spezialausrüstung', note: 'Schutzsysteme und Module mit Fähigkeiten.' },
    { id: 'reparatur', name: 'Reparatur', note: 'Bis 40 Prozent flickt die Kompanie gratis.' },
    { id: 'lack', name: 'Lack', note: 'Farben und Tarnmuster für alle eigenen Fahrzeuge.' }
].map(Object.freeze));

const AREA_SLOTS = Object.freeze({
    waffen: ['kanone', 'neben'],
    bauteile: ['panzerung', 'motor', 'fahrwerk', 'ketten', 'ziel', 'lager', 'tank'],
    spezial: ['schutz', 'modul']
});

export const SUPPLIERS = Object.freeze([
    { region: 'grenzmark', name: 'Zeughaus Grenzmark', vehicles: [], parts: ['raeumspaten', 'ersatzglieder', 'periskop'], shells: ['spreng'] },
    { region: 'nebelwald', name: 'Sägerei Tannstein', vehicles: ['gams'], parts: ['kaefig', 'nebelwerfer', 'stollenketten'], shells: ['rauch', 'brand'] },
    { region: 'duenenmeer', name: 'Basar der Söldner', vehicles: ['hermelin'], parts: ['renndiesel', 'langstreckentank', 'granatwerfer'], shells: ['splitter', 'streu'] },
    { region: 'werkstadt', name: 'Freie Belegschaft', vehicles: ['auerochs', 'maulwurf'], parts: ['verbundplatten', 'wechselrohr', 'schwerdiesel', 'hydraulik'], shells: ['emp', 'bohr'] },
    { region: 'hochalb', name: 'Seilerei am Pass', vehicles: ['reiher'], parts: ['erdstuetzen', 'bergewinde', 'waermeoptik'], shells: ['gelaende', 'stoss'] },
    { region: 'altenstadt', name: 'Markt unter dem Rathaus', vehicles: ['sperber', 'hirsch'], parts: ['jagdrohr', 'keramik', 'schildprojektor'], shells: ['lanze'] },
    { region: 'frostkap', name: 'Werft am Fjord', vehicles: ['molch'], parts: ['brennzelle', 'grossmagazin', 'druckzelle'], shells: ['leucht'] },
    { region: 'kesselberg', name: 'Versuchsbau Kessel', vehicles: ['salamander', 'polarlicht'], parts: ['kleinreaktor', 'koppelspule', 'doppelschild'], shells: ['energie'] }
].map(entry => Object.freeze(entry)));

const KEYS = { vehicle: 'vehicles', part: 'parts', shell: 'shells' };

function supplierOf(kind, id) {
    const key = KEYS[kind];
    if (key === undefined) return null;
    for (const entry of SUPPLIERS) if (entry[key].includes(id)) return entry;
    return null;
}

function entryOf(kind, id) {
    if (kind === 'vehicle') return vehicleById(id);
    if (kind === 'part') return componentById(id);
    if (kind === 'shell') return shellById(id);
    if (kind === 'paint') return paintById(id);
    return kind === 'camo' ? camoById(id) : null;
}

/** Discount of the skills on this kind of goods. */
function skillCut(profile, kind) {
    const skills = perkEffects(profile.perks);
    return kind === 'part' ? skills.partPrice : kind === 'shell' ? skills.shellPrice : 0;
}

function reached(profile, supplier) {
    return supplier !== null && regionState(profile, supplier.region).open;
}

export function priceOf(profile, kind, id) {
    const entry = entryOf(kind, id);
    const supplier = supplierOf(kind, id), cheap = reached(profile, supplier);
    const price = Math.round(entry.price * (cheap ? 1 - SUPPLIER_CUT : 1) * (1 - skillCut(profile, kind)));
    return { price: price, full: entry.price, reason: cheap ? supplier.name : price < entry.price ? 'Verhandelt' : '' };
}

function sellShare(profile) {
    return SELL_SHARE + perkEffects(profile.perks).sellShare;
}

export function sellPrice(profile, kind, id) {
    const share = sellShare(profile);
    if (kind !== 'vehicle') return Math.floor(entryOf(kind, id).price * share);
    const vehicle = profile.vehicles.filter(entry => entry.uid === id)[0];
    const type = vehicleById(vehicle.type);
    // Removed parts of the basic equipment are in the store and are sold there. They are missing here.
    let missing = 0;
    for (const slot of Object.keys(type.start)) if (vehicle.loadout[slot] !== type.start[slot]) missing += componentById(type.start[slot]).price;
    const damage = repairPrice(profile, vehicle, 1 - vehicle.hp);
    return Math.max(0, Math.floor((type.price - missing) * share) - damage);
}

export function canSell(profile, kind, id) {
    if (profile.cup !== null && (kind === 'shell' || (kind === 'vehicle' && id === profile.cup.uid))) return 'Das bleibt bis zum Ende des Turniers an Bord.';
    if (kind === 'vehicle') {
        const vehicle = profile.vehicles.filter(entry => entry.uid === id)[0];
        if (vehicle === undefined) return 'Diesen Panzer besitzt du nicht.';
        if (profile.vehicles.length === 1) return 'Den letzten Panzer behältst du.';
        return vehicleById(vehicle.type).collect ? 'Ein Sammlerstück gibt es nur einmal, es bleibt in der Garage.' : '';
    }
    if (kind === 'part') {
        const part = componentById(id);
        if (part === null || !(profile.parts[id] > 0)) return 'Davon liegt nichts im Lager.';
        return part.rarity === 'einzigartig' ? 'Ein einzigartiges Teil gibt es kein zweites Mal, du behältst es.' : '';
    }
    if (kind === 'shell') return id !== 'standard' && profile.shells[id] > 0 ? '' : 'Davon liegt nichts im Lager.';
    return 'Das lässt sich nicht verkaufen.';
}

export function availability(profile, kind, id) {
    const entry = entryOf(kind, id);
    if (entry === null || id === 'standard') return { ok: false, why: 'Das führt der Händler nicht.', rank: 0 };
    const early = reached(profile, supplierOf(kind, id)) ? EARLY : 0;
    const rank = Math.max(1, entry.rank - early);
    if (entry.source === 'beute' || entry.source === 'gegner') return { ok: false, why: 'Gibt es nur als Belohnung.', rank: rank };
    const unlocked = kind === 'vehicle' ? profile.unlocked.vehicles : kind === 'part' ? profile.unlocked.parts : [];
    if (unlocked.includes(id) || rankOf(profile.xp) >= rank) return { ok: true, why: '', rank: rank };
    return { ok: false, why: 'Ab Rang ' + rank + '.', rank: rank };
}

// ---------------------------------------------------------------------------
// Special offers
// ---------------------------------------------------------------------------

export function offerPeriod(profile) {
    return Math.floor(profile.settled / OFFER_EVERY);
}

export function offersOf(profile) {
    const period = offerPeriod(profile), current = profile.offers.period === period;
    const rank = current ? profile.offers.rank : rankOf(profile.xp);
    const draw = random(hash(profile.seed, period, FOR_OFFER));
    const list = [];
    const offer = (kind, id, count, cut) => {
        const entry = entryOf(kind, id), full = entry.price * count;
        list.push({
            index: list.length, kind: kind, id: id, name: entry.name, count: count, full: full,
            price: Math.round(full * (1 - cut) * (1 - skillCut(profile, kind))),
            taken: current && profile.offers.taken.includes(list.length)
        });
    };
    // A part that runs up to two ranks ahead, plus ammunition. Every third time something from a shady source.
    const parts = COMPONENTS.filter(part => part.source === 'laden' && part.grade > 1 && part.rank <= rank + 2 && part.rank >= rank - 5);
    offer('part', draw.pick(parts).id, 1, OFFER_CUT);
    const shells = SHELLS.filter(shell => shell.price > 0 && shell.rank <= rank + 2);
    const shell = draw.pick(shells);
    offer('shell', shell.id, shell.rarity === 'selten' ? 3 : 5, OFFER_CUT);
    if (period % 3 === 2) {
        const rare = COMPONENTS.filter(part => part.source === 'beute' && part.rarity === 'selten' && part.rank <= rank + 1);
        if (rare.length > 0) offer('part', draw.pick(rare).id, 1, 0);
    }
    return { until: OFFER_EVERY - profile.settled % OFFER_EVERY, list: list };
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function mountedCount(profile, part) {
    let count = 0;
    for (const vehicle of profile.vehicles) {
        const place = vehicle.loadout[part.slot];
        if (place === part.id || (Array.isArray(place) && place.includes(part.id))) count += 1;
    }
    return count;
}

function card(profile, kind, entry, more) {
    const cost = priceOf(profile, kind, entry.id), open = availability(profile, kind, entry.id);
    return Object.assign({
        kind: kind, id: entry.id, name: entry.name, note: entry.note, price: cost.price, full: cost.full, reason: cost.reason,
        ok: open.ok, why: open.why, rank: open.rank, rarity: entry.rarity || 'normal', stored: 0, mounted: 0, grade: 0, slot: '',
        affordable: profile.money >= cost.price
    }, more);
}

export function goods(profile, area, options) {
    const wanted = options || {};
    if (area === 'panzer') {
        return VEHICLES.map(vehicle => card(profile, 'vehicle', vehicle, {
            stored: profile.vehicles.filter(own => own.type === vehicle.id).length, rarity: vehicle.collect ? 'einzigartig' : 'normal'
        }));
    }
    if (area === 'munition') {
        return SHELLS.filter(shell => shell.id !== 'standard').map(shell => card(profile, 'shell', shell, { stored: profile.shells[shell.id] || 0 }));
    }
    if (area === 'lack') {
        const paints = PAINTS.filter(paint => paint.source !== 'gegner').map(paint => card(profile, 'paint', paint, { stored: profile.unlocked.paints.includes(paint.id) ? 1 : 0 }));
        return paints.concat(CAMOS.map(camo => card(profile, 'camo', camo, { stored: profile.unlocked.camos.includes(camo.id) ? 1 : 0 })));
    }
    const slots = AREA_SLOTS[area];
    if (slots === undefined) return [];
    return COMPONENTS.filter(part => slots.includes(part.slot) && (!wanted.slot || part.slot === wanted.slot)).map(part => card(profile, 'part', part, {
        stored: profile.parts[part.id] || 0, mounted: mountedCount(profile, part), grade: part.grade, slot: part.slot
    }));
}

/** Slots of an area for the filter: [{ id, name }]. */
export function slotsOf(area) {
    return (AREA_SLOTS[area] || []).map(id => ({ id: id, name: slotById(id).name }));
}

export function sortGoods(list, by) {
    const key = by === 'rang' ? 'rank' : by === 'name' ? 'name' : 'price';
    return list.map((entry, n) => ({ entry: entry, n: n })).sort((a, b) => {
        const left = a.entry[key], right = b.entry[key];
        return left < right ? -1 : left > right ? 1 : a.n - b.n;
    }).map(pair => pair.entry);
}

export function repairs(profile) {
    return profile.vehicles.filter(vehicle => vehicle.hp < 1).map(vehicle => ({
        uid: vehicle.uid, name: vehicle.name, hp: vehicle.hp, price: repairPrice(profile, vehicle, 1 - vehicle.hp)
    }));
}

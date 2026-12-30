// Trader: turns profile and rules into finished cards and details. Only computes, draws nothing.
//
//   AREAS                       tabs: 'angebote' and the six areas from shop.mjs [{ id, name, note, picture }]
//   SORTS                       [{ id, name }]
//   groupsOf(area)              subgroups for the filter: slot, class or caliber [{ value, text, picture }]
//   areaOf(slot)                area that a component slot belongs to
//   waresOf(profile, own, area) all cards of an area, own = tank for comparison
//        { key, kind: 'part' | 'shell' | 'vehicle' | 'own' | 'repair', id, uid, offer (-1 = none), count, name, note, group,
//          facts: [{ label, text, better }], grade, rarity, price, full, reason, affordable, lock, rank, stored, mounted, fresh,
//          badge, owned, bargain, art: 'part' | 'tank' | 'shell', face }
//          bargain = number of an offer for several units, face = appearance as text, see WarePicture
//   offerWares(profile, own)    { offers, next, title, note, until } for the Offers tab
//   isUseful(profile, own, ware)  worthwhile now: available, not yet there and suitable
//   firstPick(profile, own, cards)  preselection on a sheet, cards may have gaps (null)
//   chosenWares(profile, own, list, filter)   filtered and sorted, filter = { group, fit, cheap, mine, rare, sort }
//   freshCounts(profile)        { area: number of new goods }
//   detailsOf(profile, own, ware, place)      data for ShopDetail, see there
//   payOf(profile, ware, count, to)           price of the purchase or repair
//   saleOf(profile, ware, count)              { count, sum, why } what a sale brings
//   needsConfirm(price, money)  expensive purchases need two steps
//   mostOf(profile, ware)       largest sensible quantity when buying ammunition

import * as Shop from '../../rules/campaign/shop.mjs'
import { VEHICLES, CLASSES, vehicleById, classById } from '../../rules/campaign/vehicles.mjs'
import { COMPONENTS, componentById, slotById, abilityOf } from '../../rules/campaign/components.mjs'
import { SHELLS, CALIBRES, shellById, accepts, effectText } from '../../rules/campaign/shells.mjs'
import { statsOf, fits, swap, compare, describe, startLoadout, partTraits, shellTraits } from '../../rules/campaign/fleet.mjs'
import { MISSIONS, mountsOf, regionById, regionState, stateOf } from '../../rules/campaign/missions.mjs'
import { repairPrice } from '../../rules/campaign/rewards.mjs'
import { rankOf } from '../../rules/campaign/perks.mjs'
import { money } from './style.mjs'

const LISTS = ['schutz', 'modul']
const STOCK = 999
/** From this price or from half of the cash on, the trader asks back. */
const DEAR = 1000

const PICTURES = { panzer: 'slot-ketten', waffen: 'slot-kanone', munition: 'shell-standard', bauteile: 'slot-motor', spezial: 'slot-modul', reparatur: 'item-reparatur' }
export const AREAS = [{ id: 'angebote', name: 'Angebote', note: 'Jedes Sonderangebot gibt es nur einmal. Ist der Preis durchgestrichen, sparst du.', picture: 'item-kiste' }].concat(
    Shop.AREAS.filter(area => PICTURES[area.id] !== undefined).map(area => ({ id: area.id, name: area.name, note: area.note, picture: PICTURES[area.id] })))

export const SORTS = [{ id: 'preis', name: 'Preis' }, { id: 'rang', name: 'Rang' }, { id: 'name', name: 'Name' }]

const SHORT_SLOTS = { ziel: 'Ziel', lager: 'Lager', tank: 'Tank', schutz: 'Schutz', modul: 'Module', kanone: 'Hauptwaffen', neben: 'Nebenwaffen' }
const SHORT_CLASSES = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer', artillerie: 'Artillerie', spezial: 'Spezial', zukunft: 'Versuch' }
const SHORT_LABELS = { hp: 'Leben', ap: 'Aktionen', blast: 'Radius', cargo: 'Lager' }

export function groupsOf(area) {
    const all = [{ value: '', text: 'Alle', picture: '' }]
    if (area === 'panzer') return all.concat(CLASSES.map(entry => ({ value: entry.id, text: SHORT_CLASSES[entry.id], picture: '' })))
    if (area === 'munition') return [{ value: '', text: 'Alle Kaliber', picture: '' }].concat(CALIBRES.map(entry => ({ value: entry.id, text: capital(entry.name), picture: '' })))
    const slots = Shop.slotsOf(area)
    return slots.length === 0 ? [] : all.concat(slots.map(slot => ({ value: slot.id, text: SHORT_SLOTS[slot.id] || slot.name, picture: 'slot-' + slot.id })))
}

export function areaOf(slot) {
    for (const area of Shop.AREAS) if (Shop.slotsOf(area.id).some(entry => entry.id === slot)) return area.id
    return ''
}

function capital(text) {
    return text.charAt(0).toUpperCase() + text.slice(1)
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

/** Short details for a card: at most three lines, each short enough for half a card. */
function partFacts(part) {
    const facts = []
    for (const trait of partTraits(part)) {
        if (['weapon', 'ability', 'calibres', 'weight', 'energy'].includes(trait.key) || (trait.key === 'recoil' && facts.length > 0)) continue
        facts.push({ label: SHORT_LABELS[trait.key] || trait.label, text: trait.text.replace(' m je AP', ' m').replace(' Plätze', ''), better: trait.better })
    }
    const last = []
    if (part.weapon !== null) {
        const weapon = part.weapon
        last.push(weapon.direct > 0 ? { label: 'Schaden', text: (weapon.fan ? '3 × ' : '') + weapon.direct + ' LP', better: 0 } : { label: 'Wirkung', text: 'Rauch', better: 0 })
        last.push({ label: 'Vorrat', text: weapon.stock + ' Schuss', better: 0 })
    }
    if (part.ability !== null) {
        const ability = abilityOf(part.ability)
        last.push({ label: ability.name, text: ability.stock + ' ×', better: 0 })
    }
    // Three names have no room on the card, the details name them.
    const calibres = part.effects.calibres
    if (calibres) last.push({ label: 'Rohr', text: calibres.length > 2 ? calibres.length + ' Kaliber' : calibreText(calibres), better: 0 })
    if (facts.length + last.length < 3) last.push({ label: 'Gewicht', text: part.weight + ' t', better: 0 })
    return facts.slice(0, 3 - Math.min(3, last.length)).concat(last).slice(0, 3)
}

function calibreText(ids) {
    return CALIBRES.filter(entry => ids.includes(entry.id)).map(entry => entry.name).join(', ')
}

function shellFacts(shell) {
    const lasting = turns => turns + (turns === 1 ? ' Zug' : ' Züge')
    const effects = { brand: e => ['Brand', e.turns + ' × ' + e.amount + ' LP'], emp: e => ['EMP', '\u2212' + e.ap + ' AP'], rauch: e => ['Rauch', lasting(e.turns)],
        leucht: e => ['Licht', lasting(e.turns)], stoss: e => ['Stoss', e.push + ' m'], lanze: e => ['Durchschlag', Math.round(e.pierce * 100) + ' %'] }
    const facts = shellTraits(shell).filter(trait => ['direct', 'blast', 'radius'].includes(trait.key))
        .map(trait => ({ label: trait.label, text: trait.text.replace('bis ', ''), better: 0 }))
    if (shell.effect === null) return facts
    const words = effects[shell.effect.kind](shell.effect)
    return facts.slice(0, 1).concat([{ label: words[0], text: words[1], better: 0 }], facts.slice(1, 2))
}

function tankFacts(stats) {
    return describe(stats).filter(row => ['hp', 'force', 'ap'].includes(row.key)).map(row => ({ label: SHORT_LABELS[row.key] || row.label, text: row.text, better: 0 }))
}

function lookOf(own) {
    return JSON.stringify({ type: own.type, paint: own.paint, camo: own.camo, tint: own.tint, mounts: mountsOf(own.loadout) })
}

function factoryLook(vehicle) {
    return lookOf({ type: vehicle.id, paint: 'oliv', camo: 'keine', tint: 'blau', loadout: startLoadout(vehicle) })
}

/** For light, medium and heavy there is an adjective, otherwise a name. */
function klassWord(klass) {
    return ['leicht', 'mittel', 'schwer'].includes(klass) ? klass : SHORT_CLASSES[klass]
}

/** New is what the current rank has brought or what is listed as news in the profile. For whoever owns it, it is no longer new. */
function isFresh(profile, rank, kind, entry, open) {
    if (!open.ok) return false
    if (rank > 1 && open.rank === rank) return true
    if (profile.news.some(news => news.kind === 'ware' && news.id === entry.id)) return true
    // A new supplier delivers earlier than the rank.
    const supplier = supplierOf(kind, entry.id)
    return supplier !== null && entry.rank > rank && profile.news.some(news => news.kind === 'region' && news.id === supplier.region)
}

const SUPPLIED = { part: 'parts', vehicle: 'vehicles', shell: 'shells' }
function supplierOf(kind, id) {
    for (const entry of Shop.SUPPLIERS) if (entry[SUPPLIED[kind]].includes(id)) return entry
    return null
}

function entryOf(kind, id) {
    return kind === 'part' ? componentById(id) : kind === 'shell' ? shellById(id) : vehicleById(id)
}

function ware(kind, id, more) {
    return Object.assign({
        key: kind + ':' + id, kind: kind, id: id, uid: 0, offer: -1, count: 1, name: '', note: '', group: '', facts: [], grade: 0, rarity: 'normal',
        price: 0, full: 0, reason: '', affordable: true, lock: '', rank: 0, stored: 0, mounted: 0, fresh: false, badge: '', owned: '', bargain: -1, art: kind, face: ''
    }, more)
}

function ownedText(stored, mounted) {
    if (mounted > 0 && stored > 0) return (stored + mounted) + ' im Besitz'
    return stored > 0 ? stored + ' im Lager' : mounted > 1 ? mounted + ' eingebaut' : mounted === 1 ? 'Eingebaut' : ''
}

function partWare(good, more) {
    const part = componentById(good.id)
    return ware('part', part.id, Object.assign({
        note: slotById(part.slot).name, group: part.slot, facts: partFacts(part), grade: part.grade, owned: ownedText(good.stored, good.mounted),
        face: JSON.stringify({ slot: part.slot, look: part.look, id: part.id })
    }, more))
}

function shellWare(good, more) {
    const shell = shellById(good.id)
    return ware('shell', shell.id, Object.assign({
        note: 'Kaliber ' + calibreText([shell.calibre]), group: shell.calibre, facts: shellFacts(shell), owned: ownedText(good.stored, 0), face: shell.id
    }, more))
}

function tankWare(profile, own, good) {
    const vehicle = vehicleById(good.id)
    return ware('vehicle', vehicle.id, {
        note: classById(vehicle.klass).name, group: vehicle.klass, facts: tankFacts(statsOf(vehicle, startLoadout(vehicle), profile.perks, own.shells)),
        owned: good.stored > 1 ? good.stored + ' im Besitz' : good.stored === 1 ? 'Im Besitz' : '', art: 'tank', face: factoryLook(vehicle)
    })
}

function ownWare(profile, own, more) {
    const type = vehicleById(own.type)
    const facts = tankFacts(statsOf(type, own.loadout, profile.perks, own.shells))
    return ware('own', own.type, Object.assign({
        key: 'own:' + own.uid, uid: own.uid, name: own.name, note: type.name + ' · ' + klassWord(type.klass), group: type.klass,
        facts: [{ label: 'Zustand', text: Math.floor(own.hp * 100) + ' %', better: own.hp < 1 ? -1 : 0 }].concat(facts.slice(0, 2)), rank: type.rank,
        price: Shop.sellPrice(profile, 'vehicle', own.uid), rarity: type.collect ? 'einzigartig' : 'normal', stored: 1,
        owned: own.uid === profile.active ? 'Aktiv' : '', art: 'tank', face: lookOf(own)
    }, more))
}

function repairWare(profile, own) {
    const most = statsOf(vehicleById(own.type), own.loadout, profile.perks, null).hp
    const price = repairPrice(profile, own, 1 - own.hp)
    return ownWare(profile, own, {
        key: 'repair:' + own.uid, kind: 'repair', price: price, affordable: price <= profile.money, rarity: 'normal',
        facts: [{ label: 'Zustand', text: Math.floor(own.hp * 100) + ' %', better: -1 }, { label: 'Leben', text: Math.round(most * own.hp) + ' von ' + most, better: 0 }],
        lock: profile.cup !== null && profile.cup.uid === own.uid ? 'Steht im Turnier.' : ''
    })
}

export function waresOf(profile, own, area) {
    if (area === 'reparatur') return profile.vehicles.filter(entry => entry.hp < 1).map(entry => repairWare(profile, entry))
    const rank = rankOf(profile.xp)
    const bargains = Shop.offersOf(profile).list.filter(offer => !offer.taken)
    return Shop.goods(profile, area, null).map(good => {
        const made = good.kind === 'part' ? partWare(good) : good.kind === 'shell' ? shellWare(good) : tankWare(profile, own, good)
        const entry = entryOf(good.kind, good.id)
        const fresh = good.stored + good.mounted === 0 && isFresh(profile, rank, good.kind, entry, good)
        const offer = bargains.filter(item => item.kind === good.kind && item.id === good.id)[0]
        Object.assign(made, {
            name: good.name, rarity: good.rarity, price: good.price, full: good.full, reason: good.reason, affordable: good.affordable, lock: good.ok ? '' : good.why,
            rank: good.rank, stored: good.stored, mounted: good.mounted, fresh: fresh, badge: offer !== undefined ? 'Angebot' : fresh ? 'Neu' : ''
        })
        // Several units are only cheaper with the offer itself. The label therefore names quantity and price.
        if (offer !== undefined && offer.count > 1) Object.assign(made, { bargain: offer.index, badge: offer.count + ' für ' + money(offer.price) })
        // A single part costs the offer price here too, otherwise you would pay more by mistake.
        if (offer !== undefined && offer.count === 1) {
            Object.assign(made, { offer: offer.index, price: offer.price, full: offer.full, reason: 'Sonderangebot', affordable: offer.price <= profile.money, lock: '' })
        }
        return made
    })
}

/** Everything there is to buy or win in the game: [{ kind, entry, area, group }] */
const CATALOGUE = VEHICLES.map(entry => ({ kind: 'vehicle', entry: entry, area: 'panzer', group: entry.klass })).concat(
    SHELLS.filter(entry => entry.id !== 'standard').map(entry => ({ kind: 'shell', entry: entry, area: 'munition', group: 'munition' })),
    COMPONENTS.map(entry => ({ kind: 'part', entry: entry, area: areaOf(entry.slot), group: entry.slot })))

export function offerWares(profile, own) {
    const listing = Shop.offersOf(profile), rank = rankOf(profile.xp)
    const offers = listing.list.map(offer => {
        const good = { id: offer.id, stored: (offer.kind === 'part' ? profile.parts : profile.shells)[offer.id] || 0, mounted: 0 }
        const made = offer.kind === 'part' ? partWare(good) : shellWare(good), entry = entryOf(offer.kind, offer.id)
        return Object.assign(made, {
            key: 'offer:' + offer.index, name: offer.name, offer: offer.index, count: offer.count, stored: good.stored,
            price: offer.price, full: offer.full, reason: 'Sonderangebot', affordable: offer.price <= profile.money,
            rarity: entry.rarity, rank: entry.rank, badge: offer.count > 1 ? offer.count + ' Stück' : '', lock: offer.taken ? 'Schon gekauft.' : ''
        })
    })
    const made = {}
    // Cards are only created for the areas of the three goods shown. Computing all areas takes too long.
    const wareOf = item => {
        if (made[item.area] === undefined) made[item.area] = waresOf(profile, own, item.area)
        return made[item.area].filter(entry => entry.kind === item.kind && entry.id === item.entry.id)[0]
    }
    // One ware of each kind first, so that three cannons do not stand side by side.
    const mixed = list => {
        const first = [], rest = [], seen = []
        for (const item of list) {
            if (seen.includes(item.group)) rest.push(item)
            else { seen.push(item.group); first.push(item) }
        }
        return first.concat(rest).slice(0, 3).map(wareOf)
    }
    const answer = (list, title, note) => ({ offers: offers, next: mixed(list), title: title, note: note,
        until: listing.until === 1 ? 'Neue Angebote nach dem nächsten Gefecht' : 'Neue Angebote nach ' + listing.until + ' Gefechten' })
    const fresh = freshItems(profile)
    if (fresh.length > 0) return answer(fresh, 'Neu eingetroffen', fresh.length === 1 ? 'Eine neue Ware' : fresh.length + ' neue Waren')
    const later = CATALOGUE.map(item => ({ item: item, open: Shop.availability(profile, item.kind, item.entry.id) }))
        .filter(entry => !entry.open.ok && entry.open.rank > rank && !/Belohnung/.test(entry.open.why))
    if (later.length > 0) {
        const coming = later.reduce((low, entry) => Math.min(low, entry.open.rank), 99), soon = later.filter(entry => entry.open.rank === coming)
        return answer(soon.map(entry => entry.item), 'Kommt mit Rang ' + coming, soon.length === 1 ? 'Eine Ware' : soon.length + ' Waren')
    }
    const missing = CATALOGUE.filter(item => (item.kind === 'vehicle' ? item.entry.collect : item.entry.rarity !== 'normal') && !owns(profile, item))
    return answer(missing, 'Fehlt dir noch', missing.length === 1 ? 'Eine seltene Ware' : missing.length + ' seltene Waren')
}

function owns(profile, item) {
    if (item.kind === 'shell') return profile.shells[item.entry.id] > 0
    if (item.kind === 'vehicle') return profile.vehicles.some(own => own.type === item.entry.id)
    return profile.parts[item.entry.id] > 0 || profile.vehicles.some(own => isMounted(own, item.entry))
}

function freshItems(profile) {
    const rank = rankOf(profile.xp)
    return CATALOGUE.filter(item => {
        // Nobody delivers more than two ranks early. What lies deeper is new at most as a reward.
        const near = item.entry.rank >= rank && item.entry.rank <= rank + Shop.EARLY
        return (near || profile.news.some(news => news.id === item.entry.id)) && !owns(profile, item) && isFresh(profile, rank, item.kind, item.entry, Shop.availability(profile, item.kind, item.entry.id))
    })
}

export function freshCounts(profile) {
    const counts = {}
    for (const item of freshItems(profile)) counts[item.area] = (counts[item.area] || 0) + 1
    return counts
}

// ---------------------------------------------------------------------------
// Filtering and sorting
// ---------------------------------------------------------------------------

/** Slot that a part would go into: the first free one, otherwise the last. */
function placeOf(own, part, place) {
    const plugs = vehicleById(own.type).plugs[part.slot], used = own.loadout[part.slot].length
    return place >= 0 && place < plugs ? Math.min(place, used) : Math.min(used, plugs - 1)
}

function hasPlug(own, part) {
    const plugs = vehicleById(own.type).plugs[part.slot]
    return plugs === undefined || plugs > 0
}

function suits(own, part) {
    return hasPlug(own, part) && (part.classes === null || part.classes.includes(vehicleById(own.type).klass))
}

function isMounted(own, part) {
    const place = own.loadout[part.slot]
    return Array.isArray(place) ? place.includes(part.id) : place === part.id
}

/** Could the part be installed now, also considering weight and power? */
function fitsNow(profile, own, part) {
    if (isMounted(own, part)) return true
    if (!suits(own, part)) return false
    const next = LISTS.includes(part.slot) ? swap(own.loadout, part.slot, part.id, placeOf(own, part, -1)) : swap(own.loadout, part.slot, part.id)
    return fits(vehicleById(own.type), next, profile.perks).length === 0
}

function barrelOf(profile, own) {
    return statsOf(vehicleById(own.type), own.loadout, profile.perks, null)
}

export function isUseful(profile, own, ware) {
    if (ware.lock !== '') return false
    if (ware.kind === 'vehicle') return ware.stored === 0
    if (ware.kind === 'shell') return accepts(barrelOf(profile, own).calibres, shellById(ware.id))
    if (ware.kind !== 'part') return true
    const part = componentById(ware.id)
    return !isMounted(own, part) && fitsNow(profile, own, part)
}

/** If there is nothing worthwhile on the sheet, then at least something that is not yet installed. */
export function firstPick(profile, own, cards) {
    const list = cards.filter(ware => ware !== null)
    const other = list.filter(ware => ware.kind !== 'part' || !isMounted(own, componentById(ware.id)))
    return list.filter(ware => isUseful(profile, own, ware))[0] || other.filter(ware => ware.lock === '')[0] || other[0] || list[0] || null
}

export function chosenWares(profile, own, list, filter) {
    let wanted = list
    // Your own tanks are listed individually, each with its name.
    if (filter.mine && list.length > 0 && list[0].kind === 'vehicle') wanted = profile.vehicles.map(entry => ownWare(profile, entry))
    else if (filter.mine) wanted = wanted.filter(entry => entry.stored + entry.mounted > 0)
    if (filter.group) wanted = wanted.filter(entry => entry.group === filter.group)
    if (filter.cheap) wanted = wanted.filter(entry => entry.kind === 'own' || (entry.lock === '' && entry.affordable))
    if (filter.rare) wanted = wanted.filter(entry => entry.rarity !== 'normal')
    if (filter.fit) {
        const calibres = barrelOf(profile, own).calibres
        wanted = wanted.filter(entry => entry.kind === 'part' ? fitsNow(profile, own, componentById(entry.id)) : entry.kind !== 'shell' || accepts(calibres, shellById(entry.id)))
    }
    return Shop.sortGoods(wanted, filter.sort)
}

// ---------------------------------------------------------------------------
// Details
// ---------------------------------------------------------------------------

function row(change) {
    const minus = text => text.replace(/^-/, '\u2212')
    return { key: change.key, label: change.label, from: minus(change.from), to: minus(change.to), better: change.better, changed: change.changed,
        // If there is not enough room for both figures, this text is shown.
        brief: change.key === 'calibres' ? change.text : change.to }
}

function plain(label, text, better) {
    return { key: label, label: label, from: '', to: text, better: better || 0, changed: false, brief: text }
}

const ARTICLES = { grenzmark: 'Das', nebelwald: 'Die', duenenmeer: 'Der', werkstadt: 'Die', hochalb: 'Die', altenstadt: 'Der', frostkap: 'Die', kesselberg: 'Der' }

/** Rank with which someone arrives in a region roughly on the shortest path: the reward once for every main mission before it. */
function arrivalRank(id) {
    const region = regionById(id)
    return rankOf(MISSIONS.filter(mission => !mission.side && !mission.repeat && mission.stages === null && mission.hidden === null && regionById(mission.region).order < region.order)
        .reduce((sum, mission) => sum + mission.rewards.xp, 0))
}

/** Where the ware comes from or who delivers it earlier. */
function sourceHint(profile, item) {
    const kind = item.kind
    if (item.lock === '' || !['part', 'shell', 'vehicle'].includes(kind) || item.offer >= 0) return ''
    if (/Belohnung/.test(item.lock)) {
        for (const mission of MISSIONS) {
            if (!mission.rewards || !mission.rewards.items.some(reward => reward.kind === kind && reward.id === item.id)) continue
            const state = stateOf(profile, mission.id)
            return state === 'geheim' ? 'Eine versteckte Mission belohnt dich damit.' : state === 'gewonnen' ? '' : 'Belohnung der Mission «' + mission.name + '».'
        }
        return ''
    }
    const supplier = supplierOf(kind, item.id)
    if (supplier === null || regionState(profile, supplier.region).open) return ''
    // Whoever only reaches the region after the required rank gets nothing out of the supplier.
    if (arrivalRank(supplier.region) >= item.rank) return ''
    return ARTICLES[supplier.region] + ' ' + supplier.name.replace(/^Freie /, 'freie ') + ' liefert früher, sobald du die Region ' + regionById(supplier.region).name + ' erreichst.'
}

function partDetails(profile, own, item, place) {
    const part = componentById(item.id), type = vehicleById(own.type), list = LISTS.includes(part.slot)
    const facts = ['Gewicht ' + part.weight + ' t']
    if (part.energy > 0) facts.push('Verbrauch ' + part.energy)
    if (part.classes !== null) facts.push('nur ' + part.classes.map(id => SHORT_CLASSES[id]).join(', '))
    const out = { facts: facts.join('  ·  '), extra: '', heading: '', rows: [], warn: '', places: 0, place: 0, mounted: isMounted(own, part) }
    if (part.ability !== null) out.extra = abilityOf(part.ability).name + ': ' + abilityOf(part.ability).note
    else if (part.weapon !== null) out.extra = partTraits(part).filter(trait => trait.key === 'weapon')[0].text + '.'
    if (isMounted(own, part) || !suits(own, part)) {
        if (isMounted(own, part)) out.heading = 'Schon eingebaut in ' + own.name
        else {
            out.heading = 'Eigenschaften'
            out.warn = !hasPlug(own, part) ? own.name + ' hat dafür keinen Platz.' : 'Passt nicht in ' + own.name + '.'
        }
        out.rows = partTraits(part).filter(trait => !['weapon', 'ability', 'weight', 'energy'].includes(trait.key)).map(trait => plain(trait.label, trait.text, trait.better))
        return out
    }
    const index = list ? placeOf(own, part, place) : 0
    const old = componentById(list ? own.loadout[part.slot][index] || '' : own.loadout[part.slot])
    const next = list ? swap(own.loadout, part.slot, part.id, index) : swap(own.loadout, part.slot, part.id)
    const before = statsOf(type, own.loadout, profile.perks, own.shells), after = statsOf(type, next, profile.perks, own.shells)
    out.heading = (old === null ? 'Zusätzlich in ' : 'Statt ' + old.name + ' in ') + own.name
    out.rows = compare(before, after).filter(change => change.changed).map(row)
    if (out.rows.length === 0) out.rows = [plain('Werte', 'bleiben gleich')]
    out.warn = fits(type, next, profile.perks)[0] || ''
    if (list && own.loadout[part.slot].length === type.plugs[part.slot] && type.plugs[part.slot] > 1) {
        out.places = type.plugs[part.slot]
        out.place = index
    }
    return out
}

/** Damage of a direct hit with all charges. */
function fullHit(shell) {
    return shell.direct * (shell.fan || shell.split || 1)
}

function shellDetails(profile, own, item) {
    const shell = shellById(item.id), basic = shellById('standard'), stats = barrelOf(profile, own)
    const texts = {}, old = {}
    for (const trait of shellTraits(shell)) texts[trait.key] = trait.text
    for (const trait of shellTraits(basic)) old[trait.key] = trait.text
    const change = (key, label, value, base) => {
        const text = texts[key] || (key === 'direct' || key === 'blast' ? '0 LP' : '0 m')
        return { key: key, label: label, from: old[key], to: text, brief: text, changed: old[key] !== text,
            better: old[key] === text ? 0 : value > base ? 1 : value < base ? -1 : 0 }
    }
    const rows = [
        change('direct', 'Volltreffer', fullHit(shell), fullHit(basic)), change('blast', 'Druckwelle', shell.blast, basic.blast), change('radius', 'Radius', shell.radius, basic.radius),
        // A crater is neither good nor bad, that depends on the plan.
        change('crater', 'Krater', 0, 0), change('accuracy', 'Streuung', 0 - shell.accuracy, 0 - basic.accuracy)
    ]
    const right = accepts(stats.calibres, shell), most = Math.floor(stats.cargo / shell.weight)
    const guns = CALIBRES.filter(entry => entry.id === shell.calibre)[0].name
    return {
        facts: 'Kaliber ' + guns + '  ·  ' + (shell.weight === 1 ? 'ein Platz' : shell.weight + ' Plätze') + ' je Schuss', extra: effectText(shell.effect), heading: 'Verglichen mit dem Standardgeschoss',
        rows: rows.concat(right ? [plain('Höchstens an Bord', most + ' Schuss')] : []), places: 0, place: 0,
        warn: right ? '' : 'Passt nicht ins Rohr von ' + own.name + '. Dort passen ' + calibreText(stats.calibres) + '.'
    }
}

function plugText(plugs) {
    const words = []
    if (plugs.neben > 0) words.push('1 Nebenwaffe')
    if (plugs.schutz > 0) words.push(plugs.schutz + ' Schutz')
    if (plugs.modul > 0) words.push(plugs.modul + (plugs.modul === 1 ? ' Modul' : ' Module'))
    return 'Freie Plätze: ' + words.join(', ')
}

function tankDetails(profile, own, item) {
    const type = vehicleById(item.id), mine = item.kind === 'own' ? profile.vehicles.filter(entry => entry.uid === item.uid)[0] : null
    // Ammunition has weight. So both tanks carry what your own one has loaded, otherwise the values would not match the garage.
    const now = statsOf(vehicleById(own.type), own.loadout, profile.perks, own.shells)
    const then = statsOf(type, mine === null ? startLoadout(type) : mine.loadout, profile.perks, mine === null ? own.shells : mine.shells)
    const wanted = describe(now).map(entry => entry.key), self = mine !== null && mine.uid === own.uid
    return {
        facts: mine === null ? plugText(type.plugs) : '', extra: '', heading: self ? 'So steht er da' : (mine === null ? 'Ab Werk gegen ' : 'Gegen ') + own.name,
        rows: compare(now, then).filter(change => wanted.includes(change.key)).map(row), warn: '', places: 0, place: 0
    }
}

/**
 * { note, text, pro, contra, facts, extra, heading, rows: [{ key, label, from, to, better, changed, brief }], warn, places, place, mounted, hint, forward }
 * places > 0: this many places are occupied, place is the one compared. forward = null or { page, given, text } for the button leading further.
 */
export function detailsOf(profile, own, item, place) {
    const entry = item.kind === 'part' || item.kind === 'shell' ? entryOf(item.kind, item.id) : vehicleById(item.id)
    const made = item.kind === 'part' ? partDetails(profile, own, item, place) : item.kind === 'shell' ? shellDetails(profile, own, item)
        : item.kind === 'repair' ? { facts: '', extra: '', heading: '', rows: [], warn: '', places: 0, place: 0 } : tankDetails(profile, own, item)
    const tank = item.art === 'tank'
    Object.assign(made, {
        note: tank ? classById(entry.klass).name : item.kind === 'part' ? slotById(entry.slot).name + ', Stufe ' + entry.grade : 'Sondergeschoss',
        // Whoever already drives the type knows its kind. In return there is room for the button to the garage.
        text: tank ? entry.role + '. ' + entry.note : entry.note, mounted: made.mounted === true, pro: tank && item.stored === 0 ? entry.pro : '', contra: tank && item.stored === 0 ? entry.contra : '', hint: sourceHint(profile, item), forward: null
    })
    if (item.bargain >= 0) {
        const offer = Shop.offersOf(profile).list[item.bargain]
        made.forward = { page: '', given: { key: 'offer:' + offer.index }, text: 'Im Angebot: ' + offer.count + ' für ' + money(offer.price), sign: 'star' }
    } else if (item.kind === 'part' && item.stored > 0) {
        const home = suits(own, entry) ? own : profile.vehicles.filter(other => suits(other, entry))[0]
        if (home !== undefined) made.forward = { page: 'werkstatt', given: { uid: home.uid, slot: entry.slot, id: entry.id }, text: 'In die Werkstatt', sign: 'wrench' }
    } else if (item.kind === 'vehicle' && item.stored > 0) {
        const mine = profile.vehicles.filter(other => other.type === item.id)
        made.forward = { page: 'garage', given: { uid: mine[mine.length - 1].uid }, text: 'In die Garage', sign: 'garage' }
    } else if (item.uid > 0) {
        made.forward = { page: 'garage', given: { uid: item.uid }, text: 'In die Garage', sign: 'garage' }
    }
    return made
}

// ---------------------------------------------------------------------------
// Buying and selling
// ---------------------------------------------------------------------------

export function payOf(profile, item, count, to) {
    if (item.kind === 'own') return 0
    if (item.kind !== 'repair') return item.offer >= 0 ? item.price : item.price * count
    const own = profile.vehicles.filter(entry => entry.uid === item.uid)[0]
    return own === undefined || to <= own.hp ? 0 : repairPrice(profile, own, to - own.hp)
}

export function mostOf(profile, item) {
    const free = STOCK - item.stored
    return Math.max(1, item.price > 0 ? Math.min(free, Math.floor(profile.money / item.price)) : free)
}

export function saleOf(profile, item, count) {
    // Whoever stands in front of an offer wants to buy. Selling happens in the ware's area.
    if (item.kind === 'repair' || item.key.startsWith('offer:')) return { count: 0, sum: 0, why: '' }
    if (item.kind === 'vehicle') {
        const mine = profile.vehicles.filter(own => own.type === item.id)
        if (mine.length !== 1) return { count: mine.length, sum: 0, why: '' }
        return { count: 1, uid: mine[0].uid, name: mine[0].name, sum: Shop.sellPrice(profile, 'vehicle', mine[0].uid), why: Shop.canSell(profile, 'vehicle', mine[0].uid) }
    }
    if (item.kind === 'own') return { count: 1, uid: item.uid, name: item.name, sum: item.price, why: Shop.canSell(profile, 'vehicle', item.uid) }
    if (!(item.stored > 0)) return { count: 0, sum: 0, why: '' }
    const amount = Math.min(count, item.stored)
    return { count: amount, sum: Shop.sellPrice(profile, item.kind, item.id) * amount, why: Shop.canSell(profile, item.kind, item.id) }
}

export function needsConfirm(price, money) {
    return price >= DEAR || price * 2 >= money
}

/** Levels of a repair: [{ value, text }], the last one is always complete. */
export function repairSteps(own) {
    return [0.6, 0.8].filter(to => to > own.hp + 0.02).map(to => ({ value: to, text: 'Bis ' + Math.round(to * 100) + ' %' })).concat([{ value: 1, text: 'Ganz' }])
}

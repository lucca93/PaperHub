// Workshop and garage: turns profile and rules into the data for the display. Changes nothing, knows no QML.
//
//   lookOf(own, loadout)            appearance for TankArt, loadout omitted = installed
//   statsNow(profile, own)          stats with skills and the desired load
//   placesOf(own)                   all slots for the drawing: [{ slot, index, name, part, none, cell }]
//                                   none = this vehicle does not have the slot, cell = [column, row] on the sheet
//   linesOf(own, look, sheet)       leader lines: [{ slot, index, points: [x, y, …], dot }]
//   zoneAt(look, x, y, reach)       slot under a point in the vehicle's grid, or null
//   partChoices(profile, own, slot, index)   cards of a slot, see below
//   planPart(profile, own, slot, index, id)  comparison and state of a part, see below
//   planSet(profile, own, index)    the same for a saved loadout
//   valueRows(before, after)        twelve rows for ValueTable
//   blockOf(profile, uid, locked)   reason why nothing can be changed on this tank, otherwise ''
//   collectiblesMissing(profile)    [{ vehicle, hint, mission }] missing collector's items
//   garageCards(profile)            cards of the collection: owned, missing, the way to the trader, see below
//   paintOptions(profile, own)      { paint, camo, tint } for PaintPicker
//   careerOf(own)                   service record as [{ label, value }]
//   repairOf(profile, own)          { full, share, price } full cost and what the funds allow

import { vehicleById, VEHICLES } from '../../rules/campaign/vehicles.mjs'
import { SLOTS, componentById, slotById } from '../../rules/campaign/components.mjs'
import { shellById } from '../../rules/campaign/shells.mjs'
import { statsOf, fits, describe, compare, budgetsOf, upgradesFor, partTraits, partsOf, ratingOf, startLoadout } from '../../rules/campaign/fleet.mjs'
import { MISSIONS, mountsOf, missionById, regionById, stateOf } from '../../rules/campaign/missions.mjs'
import { priceOf, availability, goods } from '../../rules/campaign/shop.mjs'
import { act, TINTS, VEHICLE_LIMIT } from '../../rules/campaign/profile.mjs'
import { repairPrice } from '../../rules/campaign/rewards.mjs'
import { artOf, zonesOf } from './tankart/paint.mjs'
import { money } from './style.mjs'

const LISTS = ['schutz', 'modul']
const FREE = ['neben', 'schutz', 'modul']

export function lookOf(own, loadout) {
    return { type: own.type, paint: own.paint, camo: own.camo, tint: own.tint, mounts: mountsOf(loadout || own.loadout) }
}

export function statsNow(profile, own) {
    return statsOf(vehicleById(own.type), own.loadout, profile.perks, own.shells)
}

export function isFree(slot) { return FREE.includes(slot) }

export function idAt(loadout, slot, index) {
    return LISTS.includes(slot) ? loadout[slot][index] || '' : loadout[slot]
}

export function blockOf(profile, uid, locked) {
    if (locked) return 'Ein Gefecht läuft. Bis es zu Ende ist, kannst du hier nur nachsehen.'
    if (profile.cup !== null && profile.cup.uid === uid) {
        return 'Dieser Panzer steht im ' + missionById(profile.cup.mission).name + '. Bis zum Schluss bleibt er, wie er ist.'
    }
    return ''
}

// ---- Drawing sheet -------------------------------------------------------------------------------------------------

// Every slot has the same position on the sheet for all vehicles. Only the secondary weapon and the target system
// swap when the secondary weapon sits at the front, otherwise their lines cross.
const CELLS = {
    lager: [[0, 0]], motor: [[0, 1]], panzerung: [[3, 0]], kanone: [[3, 1]],
    tank: [[0, 2]], fahrwerk: [[1, 2]], ketten: [[2, 2]], schutz: [[3, 2], [2, 3]], modul: [[1, 3]]
}

function cellOf(type, slot, index) {
    if (slot === 'modul' && vehicleById(type).plugs.modul > 1) return [index, 3]
    if (slot !== 'neben' && slot !== 'ziel') return CELLS[slot][index]
    const boxes = artOf(type).mounts
    const first = boxes.neben[0] + boxes.neben[2] / 2 < boxes.ziel[0] + boxes.ziel[2] / 2
    return [(slot === 'neben') === first ? 1 : 2, 0]
}

export function placesOf(own) {
    const vehicle = vehicleById(own.type), out = []
    for (const slot of SLOTS) {
        const room = slot.fixed ? 1 : vehicle.plugs[slot.id]
        for (let i = 0; i < Math.max(1, room); ++i) {
            const id = room === 0 ? '' : idAt(own.loadout, slot.id, i)
            out.push({ slot: slot.id, index: i, name: slot.name + (room > 1 ? ' ' + (i + 1) : ''), part: id ? componentById(id) : null,
                none: room === 0, cell: cellOf(own.type, slot.id, i) })
        }
    }
    return out
}

// point on the vehicle that the leader line points to, in the grid of the drawing
function anchorOf(zones, slot, index) {
    let zone = null
    for (const entry of zones) if (entry.slot === slot && (zone === null || entry.index === index)) zone = entry
    if (slot === 'kanone') return [216, 48.5]       // barrel at under 12 degrees, see TankArt.elevation
    const at = ({ panzerung: [0.3, 0.08], ketten: [0.55, 0.9], fahrwerk: [0.5, 0.62] })[slot] || [0.5, 0.5]
    return [zone.x + zone.w * at[0], zone.y + zone.h * at[1]]
}

// sheet = { tagWidth, tagHeight, gap, rows: [y …], unit, x, y } with the top left corner of the grid
export function linesOf(own, look, sheet) {
    const zones = zonesOf(look), step = sheet.tagWidth + sheet.gap
    const lane = column => (column + 1) * step - sheet.gap / 2
    const low = sheet.rows[1] + sheet.tagHeight + 12, high = sheet.rows[2] - 12
    const bus = (sheet.rows[2] + sheet.tagHeight + sheet.rows[3]) / 2
    return placesOf(own).filter(place => !place.none).map(place => {
        const column = place.cell[0], row = place.cell[1], left = column * step
        const spot = anchorOf(zones, place.slot, place.index)
        const x = sheet.x + spot[0] * sheet.unit, y = sheet.y + spot[1] * sheet.unit
        const under = Math.max(left + 24, Math.min(left + sheet.tagWidth - 24, x))
        let points
        if (row === 0 && (column === 0 || column === 3)) {      // past the lower row
            const side = column === 0 ? left + sheet.tagWidth : left, down = lane(column === 0 ? 0 : 2), at = sheet.rows[0] + sheet.tagHeight - 26
            points = [side, at, down, at, down, low]
        } else if (row < 2) points = [under, sheet.rows[row] + sheet.tagHeight]
        else if (row === 2) points = [under, sheet.rows[2]]
        else {      // bottom row: shared line running between the tags
            const middle = left + sheet.tagWidth / 2, up = lane(place.slot === 'schutz' ? 2 : 1)
            points = [middle, sheet.rows[3], middle, bus, up, bus, up, high]
        }
        return { slot: place.slot, index: place.index, points: points.concat([x, y]) }
    })
}

export function zoneAt(look, x, y, reach) {
    let best = null, rank = 1e9
    for (const zone of zonesOf(look)) {
        const dx = Math.max(zone.x - x, 0, x - zone.x - zone.w), dy = Math.max(zone.y - y, 0, y - zone.y - zone.h)
        const away = Math.sqrt(dx * dx + dy * dy)
        if (away > reach) continue
        const score = away * 1000 + zone.w * zone.h         // inside, the smallest part counts, otherwise the nearest one
        if (score < rank) { rank = score; best = zone }
    }
    return best
}

// ---- Parts and comparison ------------------------------------------------------------------------------------------

// state: 'drin' installed | 'lager' in stock | 'kaufen' | 'teuer' not enough money | 'gesperrt' | 'leer' slot is empty | 'leeren'
function supplyOf(profile, id, installed) {
    const cost = priceOf(profile, 'part', id), open = availability(profile, 'part', id), stored = profile.parts[id] || 0
    return {
        stored: stored, price: cost.price, full: cost.full, discount: cost.reason, why: open.why,
        state: installed ? 'drin' : stored > 0 ? 'lager' : !open.ok ? 'gesperrt' : cost.price > profile.money ? 'teuer' : 'kaufen'
    }
}

// The first thing a part improves, otherwise its base performance
function headline(part) {
    const traits = partTraits(part), words = trait => (({ Munitionslager: 'Lager', Lebenspunkte: 'Leben', Wirkungsradius: 'Radius', Aktionspunkte: 'Je Zug' })[trait.label] || trait.label) +' ' + trait.text.replace(' je AP', '')
    for (const trait of traits) if (trait.key === ({ motor: 'power', fahrwerk: 'stability' })[part.slot]) return words(trait)
    for (const trait of traits) if (trait.better > 0 && trait.key !== 'ability' && trait.key !== 'weapon') return words(trait)
    if (part.ability !== null) return traits.filter(trait => trait.key === 'ability')[0].label.split(',')[0]
    if (part.weapon !== null) return part.weapon.stock + ' Schuss'
    return words(traits[0])
}

export function partChoices(profile, own, slot, index) {
    const vehicle = vehicleById(own.type)
    const list = upgradesFor(vehicle, own.loadout, slot, { perks: profile.perks, shells: own.shells, index: index }).map(entry =>
        Object.assign(supplyOf(profile, entry.part.id, entry.installed), {
            id: entry.part.id, name: entry.part.name, look: entry.part.look, slot: slot, grade: entry.part.grade, rarity: entry.part.rarity,
            trait: headline(entry.part), blocked: !entry.installed && entry.reasons.length > 0
        }))
    if (!isFree(slot)) return list
    const taken = idAt(own.loadout, slot, index) !== ''
    return [{ id: '', name: 'Platz leer', look: '', slot: slot, grade: 0, rarity: 'normal', trait: 'Spart Gewicht', blocked: false,
        stored: 0, price: 0, full: 0, discount: '', why: '', state: taken ? 'leeren' : 'leer' }].concat(list)
}

// What the rules make of the refit, including the trimmed load. Missing parts are assumed to be there.
function rehearse(profile, own, ids, action) {
    const parts = Object.assign({}, profile.parts)
    for (const id of ids) parts[id] = (parts[id] || 0) + 1
    const answer = act(Object.assign({}, profile, { parts: parts, cup: null }), action)
    if (!answer.ok) return null
    for (const next of answer.profile.vehicles) if (next.uid === own.uid) return next
    return null
}

function lostShells(before, after) {
    return Object.keys(before).filter(id => (after[id] || 0) < before[id]).map(id => (before[id] - (after[id] || 0)) + ' × ' + shellById(id).name)
}

const round = value => Math.round(value * 10) / 10

// Consequences in words: [{ kind: 'warn' | 'plus' | 'minus' | 'tausch' | 'info', text }], most important first
function notesOf(before, after, changes, reasons, lost) {
    const notes = reasons.map(text => ({ kind: 'warn', text: text }))
    for (const row of changes) {
        if (!row.changed || !/^(calibres|weapon|ability-)/.test(row.key)) continue
        const gone = row.to === 'keine', same = row.from === row.to
        const kind = row.better > 0 ? 'plus' : row.better < 0 ? 'minus' : 'tausch'
        if (row.key === 'calibres') notes.push({ kind: kind, text: 'Kaliber: ' + row.text.replace('neu', 'neu passt').replace(', ohne', ', nicht mehr').replace(/^ohne/, 'nicht mehr') + '.' })
        else if (gone) notes.push({ kind: kind, text: (row.key === 'weapon' ? 'Nebenwaffe ' + row.from : row.label) + ' entfällt.' })
        else if (row.key === 'weapon') notes.push({ kind: kind, text: row.to + ': ' + row.text + '.' })
        else notes.push({ kind: kind, text: row.label + ' ' + row.to + (row.from === 'keine' || same ? '' : ' statt ' + row.from) + ': ' + row.text })
    }
    if (reasons.length === 0) {
        const kick = stats => Math.max(0, stats.recoil - stats.stability)
        if (kick(after) > kick(before)) notes.push({ kind: 'info', text: 'Zu viel Rückstoss streut die Schüsse. Ein festeres Fahrwerk hilft.' })
        else if (kick(after) < kick(before)) notes.push({ kind: 'info', text: 'Der Stand fängt mehr Rückstoss auf, die Schüsse streuen weniger.' })
        if (after.load > before.load && after.ratio < 1 && after.ratio < before.ratio) {
            notes.push({ kind: 'info', text: round(after.load - before.load) + ' t schwerer und dadurch träger. Ein stärkerer Motor hilft.' })
        } else if (after.load < before.load && before.ratio < 1.3 && after.reach > before.reach) {
            notes.push({ kind: 'info', text: round(before.load - after.load) + ' t leichter: Der Motor hat weniger zu ziehen.' })
        }
    }
    if (lost.length > 0) notes.push({ kind: 'info', text: 'Aus der Beladung fällt: ' + lost.join(', ') + '.' })
    return notes
}

// What is special about the installed part
function ownNotes(part, reasons) {
    const notes = reasons.map(text => ({ kind: 'warn', text: text }))
    if (part === null) return notes
    for (const trait of partTraits(part)) {
        if (['calibres', 'weapon', 'ability'].includes(trait.key)) notes.push({ kind: 'info', text: (trait.key === 'calibres' ? 'Passende Kaliber' : trait.label) + ': ' + trait.text + (/\.$/.test(trait.text) ? '' : '.') })
    }
    return notes
}

/** Before without a unit if the same one follows after: "118 → 124 m per AP". Named twice it would run into the bars. */
function withoutUnit(from, to) {
    const unit = (/\d( \D+)$/.exec(to) || ['', ''])[1]
    return unit !== '' && from.endsWith(unit) ? from.slice(0, from.length - unit.length) : from
}

export function valueRows(before, after) {
    const old = describe(before), changes = compare(before, after)
    return describe(after).map((entry, n) => ({
        key: entry.key, label: entry.label, from: withoutUnit(changes[n].from, changes[n].to), to: changes[n].to, better: changes[n].better, changed: changes[n].changed,
        shareFrom: old[n].share, shareTo: entry.share
    }))
}

function planOf(profile, own, next, loadout, reasons, more) {
    const vehicle = vehicleById(own.type), before = statsNow(profile, own)
    const after = statsOf(vehicle, loadout, profile.perks, next === null ? own.shells : next.shells)
    const changes = compare(before, after)
    return Object.assign({
        before: before, after: after, loadout: loadout, changes: changes, rows: valueRows(before, after),
        budgets: budgetsOf(after), budgetsBefore: budgetsOf(before), reasons: reasons,
        notes: notesOf(before, after, changes, reasons, next === null ? [] : lostShells(own.shells, next.shells))
    }, more)
}

function same(profile, own, more) {
    const now = statsNow(profile, own), reasons = fits(vehicleById(own.type), own.loadout, profile.perks)
    const list = budgetsOf(now)
    return Object.assign({ before: now, after: now, loadout: own.loadout, changes: [], rows: valueRows(now, now), budgets: list, budgetsBefore: list,
        reasons: reasons }, more)
}

export function planPart(profile, own, slot, index, id) {
    const old = idAt(own.loadout, slot, index), vehicle = vehicleById(own.type)
    const oldPart = old ? componentById(old) : null
    if (id === old) {
        const plan = same(profile, own, { id: id, state: id ? 'drin' : 'leer', name: id ? oldPart.name : 'Platz leer',
            note: id ? oldPart.note : 'Hier passt noch ein Teil hinein.', grade: id ? oldPart.grade : 0, rarity: id ? oldPart.rarity : 'normal', old: old })
        plan.notes = ownNotes(oldPart, plan.reasons)
        return plan
    }
    const action = id ? { type: 'einbauen', uid: own.uid, slot: slot, id: id, index: index } : { type: 'ausbauen', uid: own.uid, slot: slot, index: index }
    const next = rehearse(profile, own, id ? [id] : [], action)
    if (!id) {
        const loadout = next === null ? bare(own.loadout, slot, index) : next.loadout
        return planOf(profile, own, next, loadout, next === null ? fits(vehicle, loadout, profile.perks) : [], { id: '', state: 'leeren',
            name: 'Platz leer', note: oldPart.name + ' kommt ins Lager.', grade: 0, rarity: 'normal', old: old, oldName: oldPart.name })
    }
    const entry = upgradesFor(vehicle, own.loadout, slot, { perks: profile.perks, shells: own.shells, index: index }).filter(choice => choice.part.id === id)[0]
    const loadout = next === null ? put(own.loadout, slot, index, id) : next.loadout
    return planOf(profile, own, next, loadout, entry.reasons, Object.assign(supplyOf(profile, id, false), {
        id: id, name: entry.part.name, note: entry.part.note, grade: entry.part.grade, rarity: entry.part.rarity, old: old,
        oldName: old ? oldPart.name : '' }))
}

function put(loadout, slot, index, id) {
    const next = Object.assign({}, loadout)
    if (!LISTS.includes(slot)) next[slot] = id
    else { next[slot] = loadout[slot].slice(); next[slot].splice(index, 1, id) }
    return next
}

function bare(loadout, slot, index) {
    const next = Object.assign({}, loadout)
    if (!LISTS.includes(slot)) next[slot] = ''
    else { next[slot] = loadout[slot].slice(); next[slot].splice(index, 1) }
    return next
}

// ---- Loadouts ------------------------------------------------------------------------------------------------------

export function idsOf(loadout) { return partsOf(loadout).map(entry => entry.part.id) }

// parts that differ in the saved loadout from the current one
export function differing(own, set) {
    const now = idsOf(own.loadout)
    return idsOf(set.loadout).filter(id => {
        const at = now.indexOf(id)
        if (at >= 0) now.splice(at, 1)
        return at < 0
    }).map(id => componentById(id).name)
}

export function planSet(profile, own, index) {
    const set = own.sets[index]
    if (set === undefined) {
        const plan = same(profile, own, { state: 'frei', name: 'Freier Speicherplatz', note: 'Merkt sich alle eingebauten Teile und die Beladung.', grade: 0, rarity: 'normal' })
        plan.notes = [{ kind: 'info', text: 'Gespeichert wird, was jetzt eingebaut ist. Die Teile selbst bleiben im Panzer.' }]
        return plan
    }
    const action = { type: 'setLaden', uid: own.uid, index: index }
    const real = act(Object.assign({}, profile, { cup: null }), action), next = rehearse(profile, own, idsOf(set.loadout), action)
    const other = differing(own, set), current = JSON.stringify(set.loadout) === JSON.stringify(own.loadout)
    const shells = JSON.stringify(set.shells) === JSON.stringify(own.shells)
    const plan = planOf(profile, own, next, set.loadout, real.ok ? [] : [real.message], {
        state: current && shells ? 'drin' : real.ok ? 'lager' : 'fehlt', name: set.name, grade: 0, rarity: 'normal',
        note: current ? (shells ? 'Genau so ist der Panzer jetzt ausgerüstet.' : 'Dieselben Teile, aber eine andere Beladung.')
            : other.length === 0 ? 'Weniger Teile als jetzt.' : other.length === 1 ? 'Baut ein: ' + other[0] + '.' : other.length + ' Teile sind anders als jetzt.'
    })
    if (real.ok && other.length > 1) plan.notes = [{ kind: 'info', text: 'Eingebaut wird: ' + other.join(', ') + '.' }].concat(plan.notes)
    return plan
}

// ---- Garage --------------------------------------------------------------------------------------------------------

export function collectiblesMissing(profile) {
    const out = []
    for (const vehicle of VEHICLES) {
        if (!vehicle.collect || profile.vehicles.some(own => own.type === vehicle.id)) continue
        for (const mission of MISSIONS) {
            if (!mission.rewards.items.some(item => item.kind === 'vehicle' && item.id === vehicle.id)) continue
            const open = ['offen', 'gewonnen'].includes(stateOf(profile, mission.id)), region = regionById(mission.region).name
            out.push({ vehicle: vehicle, mission: open ? mission.id : '', hint: open ? 'Er wartet als Belohnung in der Mission «' + mission.name + '», Region ' + region + '.'
                : mission.hidden !== null ? mission.hidden.hint : 'Er steht irgendwo in der Region ' + region + '. Die Mission dazu ist noch nicht offen.' })
            break
        }
    }
    return out
}

export function displayLook(vehicle) {
    return { type: vehicle.id, paint: 'oliv', camo: 'keine', tint: 'grau', mounts: mountsOf(startLoadout(vehicle)) }
}

export function healthText(hp) { return hp >= 1 ? 'heil' : Math.max(1, Math.min(99, Math.round(hp * 100))) + ' %' }

// Cards of the collection: [{ key, kind: 'own' | 'missing' | 'shop', uid, look, name, note, foot, hp, health, badge, vehicle, hint, mission }]
export function garageCards(profile) {
    const blank = { uid: 0, look: null, name: '', note: '', foot: '', hp: 1, health: '', badge: '', vehicle: null, hint: '', mission: '' }
    const list = profile.vehicles.map(own => {
        const vehicle = vehicleById(own.type)
        return Object.assign({}, blank, { key: 'own' + own.uid, kind: 'own', uid: own.uid, look: lookOf(own), name: own.name, vehicle: vehicle,
            note: own.name === vehicle.name ? vehicle.role : vehicle.name, foot: 'Wert ' + ratingOf(statsNow(profile, own)),
            hp: own.hp, health: healthText(own.hp), badge: profile.active === own.uid ? 'Aktiv' : profile.cup !== null && profile.cup.uid === own.uid ? 'Im Turnier' : '' })
    })
    for (const entry of collectiblesMissing(profile)) {
        list.push(Object.assign({}, blank, entry, { key: 'miss' + entry.vehicle.id, kind: 'missing', look: displayLook(entry.vehicle), name: entry.vehicle.name,
            note: entry.vehicle.role, foot: 'Noch nicht gefunden', badge: 'Sammlerstück' }))
    }
    if (profile.vehicles.length < VEHICLE_LIMIT) {
        list.push(Object.assign({}, blank, { key: 'shop', kind: 'shop', name: 'Neuer Panzer', note: 'Beim Händler ansehen', foot: 'Platz für ' + (VEHICLE_LIMIT - profile.vehicles.length) }))
    }
    return list
}

const TINT_NAMES = { rot: 'Rot', blau: 'Blau', gruen: 'Grün', gelb: 'Gelb', violett: 'Violett', grau: 'Grau' }

// Patterns of the paint shop, state: 'drauf' | 'frei' yours | 'kaufen' | 'gesperrt'
export function paintOptions(profile, own) {
    const cards = kind => goods(profile, 'lack').filter(card => card.kind === kind).map(card => ({ kind: kind, id: card.id, name: card.name.replace('Ohne Muster', 'Ohne'),
        note: card.note, price: card.price, reason: card.reason, why: card.why, enough: card.price <= profile.money,
        state: own[kind] === card.id ? 'drauf' : card.stored > 0 ? 'frei' : card.ok ? 'kaufen' : 'gesperrt' }))
    return { paint: cards('paint'), camo: cards('camo'), tint: TINTS.map(id => ({ kind: 'tint', id: id, name: TINT_NAMES[id], note: '', price: 0, reason: '', why: '',
        enough: true, state: own.tint === id ? 'drauf' : 'frei' })) }
}

// Service record: [{ label, value }]
export function careerOf(own) {
    const log = own.log, per = (a, b) => b > 0 ? Math.round(10 * a / b) / 10 : 0
    return [
        { label: 'Gefechte', value: String(log.missions) },
        { label: 'Siege', value: log.missions > 0 ? log.wins + ' (' + Math.round(100 * log.wins / log.missions) + ' %)' : '0' },
        { label: 'Abschüsse', value: String(log.kills) },
        { label: 'Abschüsse je Gefecht', value: String(per(log.kills, log.missions)) },
        { label: 'Schaden ausgeteilt', value: money(Math.round(log.damage)) + ' LP' },
        { label: 'Schaden eingesteckt', value: money(Math.round(log.taken)) + ' LP' }
    ]
}

export function repairOf(profile, own) {
    const full = repairPrice(profile, own, 1 - own.hp)
    if (own.hp >= 1 || profile.money >= full) return { full: full, share: 1, price: full }
    // Whole percent that can be paid for
    let share = own.hp
    for (let percent = Math.floor(own.hp * 100) + 1; percent < 100; ++percent) {
        if (repairPrice(profile, own, percent / 100 - own.hp) > profile.money) break
        share = percent / 100
    }
    return { full: full, share: share, price: share > own.hp ? repairPrice(profile, own, share - own.hp) : 0 }
}

export function isSlot(slot) { return slotById(slot) !== null }
export function slotName(slot) { return slotById(slot).name }
export function slotNote(slot) { return slotById(slot).note }

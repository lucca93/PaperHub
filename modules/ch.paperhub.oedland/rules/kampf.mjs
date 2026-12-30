// The fight: start, the player character's actions, views and conclusion. The math is done in kampfkern.mjs, enemies act in gegnerzug.mjs.
//   startBattle(d, wish, out)    sets d.battle
//   act(battle, action)          { ok: true, battle, items } | { ok: false, error }
//   enemyStep(battle)            { battle, items, done }
//   finishBattle(d, out)         transfers the result and removes d.battle
//   checkBattle(battle)          "" or the reason why this saved fight is not right. Never throws.
// Views and actions use the same functions. An action only carries out what the view previously reported as possible.

import { chance as lucky, clamp, copy, roll, round1, thousands, weighted, whole } from "./kern.mjs"
import { GROW, LV_MAX, grow, reduction } from "./balance/grund.mjs"
import { ABILITY, BLAST, COST, DEVICE, FOE, GROUP, HIT, OBJECT, RAGE, ROLE, SET_FX, STEALTH, WARD, WEAR, ZONE } from "./balance/kampf.mjs"
import { LEGEND, MOD_FX, TRAIT, UNIQUE } from "./balance/gegenstand.mjs"
import { ABILITIES, ability, objectOf, statusOf, wardOf, zoneOf } from "./data/faehigkeiten.mjs"
import { use } from "./data/ausruestung.mjs"
import { ammoOf, weapon } from "./data/waffen.mjs"
import { ALLIES, TRAITS_FOE, eliteTrait, foe, isBoss } from "./data/gegner.mjs"
import { abilitiesOf, difficultyOf, heroStats } from "./held.mjs"
import { durMaxOf, weaponStats, wornDown } from "./gegenstand.mjs"
import { brokenBattle } from "./kampfpruefung.mjs"
import { CELLS, GROUNDS, cellOf, connected, coverOf, foeStart, gap, gridOf, inside, isFree, makeMap, pathTo, reach, sight } from "./kampfkarte.mjs"
import {
    addZone, afflict, armorOf, blast, blastRange, burstObject, enter, evadeOf, famOf, finish, foesOf, fxOf, healUp, heroAttack, heroHeal, heroOf, heroStrike, immune, isBossUnit, isWard, killChance, lateRound, leastOf, raging, makeFoe, nom, objectBlast,
    reckon, remember, reveal, say, settle, sketch, spot, spotChance, stalled, statsOf, unitOf
} from "./kampfkern.mjs"
import { bigRange, closeTurn, enemyStep, openRound, refresh } from "./gegnerzug.mjs"

export { enemyStep }

const own = (table, id) => typeof id === "string" && Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
const HANDS = ["prim", "sek", "nah"], CLOTHES = ["helm", "koerper", "hose", "hand", "schuh", "ruck", "zub1", "zub2"]
const cellAt = i => ({ x: i % 9, y: Math.floor(i / 9) })
const missing = n => n === 1 ? "Dir fehlt ein Aktionspunkt." : "Dir fehlen " + n + " Aktionspunkte."
const lack = (b, ap) => heroOf(b).ap >= ap ? "" : missing(ap - heroOf(b).ap)

// ---- Groups

// Ordinary enemy group from a pool [[id, weight], …]. size: "leicht" | "normal" | "schwer", elites: this many carry an elite trait
export function enemyGroup(d, wish) {
    const aim = (wish.size === "leicht" ? GROUP.easy : wish.size === "schwer" ? GROUP.hard : GROUP.normal) * (1 + GROUP.perLevel * (wish.lv - 1)), out = [], single = {}
    let sum = 0
    while (out.length < GROUP.most && sum < aim - GROUP.slack) {
        const one = weighted(d, wish.pool.filter(p => foe(p[0]) && !(single[p[0]] && ["helfer", "rufer", "scharf"].includes(foe(p[0]).role)) && (out.length === 0 || sum + foe(p[0]).threat <= aim + GROUP.over)), p => p[1])
        if (!one) break
        single[one[0]] = true
        sum += foe(one[0]).threat
        out.push({ id: one[0], lv: clamp(wish.lv + whole(d, -1, 1), 1, LV_MAX), elite: null })
    }
    for (let i = 0; i < (wish.elites || 0) && i < out.length; i++) out[i].elite = true
    return out
}

// ---- Start

const ROWS = { stuermer: 2, rudel: 2, flanke: 2, brocken: 2, sprenger: 1, schwarm: 2, schuetze: 1, werfer: 1, scharf: 0, helfer: 0, rufer: 1, waechter: 1 }
// wish: { enemies: [{ id, lv, elite: null | true | id | [ids] }], region, ground, goal: { kind, rounds, ward: id from WARDS, waves: true: half come later, elite last }, ambush: null | "held" | "gegner", rules: { sight } }
// Sets d.battle. Returns a sentence if no fight is possible.
export function startBattle(d, wish, out) {
    const list = (wish.enemies || []).filter(e => foe(e.id) && !own(ALLIES, e.id)), items = out || []
    if (!list.length) return "Hier ist niemand, gegen den du kämpfen könntest."
    if (d.hero.hp <= 0) return "Du kannst dich kaum auf den Beinen halten."
    const hs = heroStats(d), hard = difficultyOf(d), hero = d.hero, boss = list.some(e => isBoss(e.id)), ground = GROUNDS[wish.ground] ? wish.ground : "strasse", rules = wish.rules || {}
    const lv = Math.max(1, Math.round(list.reduce((n, e) => n + (e.lv || 1), 0) / list.length))
    const b = {
        rng: Math.floor(roll(d) * 4294967296), round: 0, turn: "held", queue: [], result: null, region: wish.region || "", ground, plan: "", goal: Object.assign({ kind: boss ? "boss" : "alle", rounds: 0 }, wish.goal || null), lv,
        sight: rules.sight || 9, hard: { hp: hard.hp, dmg: hard.dmg }, objects: [], zones: [], units: [], kit: null, moved: 0, trail: [], fallen: [], wait: [], seen: null, actor: 0, next: 2, log: []
    }
    const map = makeMap(b, ground)
    b.plan = map.plan
    b.objects = map.objects.map(o => Object.assign({}, o, { hp: Math.round(o.hp * grow(GROW.weapon, lv)) }))
    b.zones = map.zones
    b.units.push({
        uid: 1, kind: "held", side: 0, x: map.hero.x, y: map.hero.y, hp: clamp(Math.round(hero.hp), 1, hs.hpMax), hpMax: hs.hpMax, ap: hs.apMax, apMax: hs.apMax, armor: hs.armor, ausw: hs.ausw, res: copy(hs.res), lv: hero.level, elite: [],
        status: {}, duck: false, hidden: false, intent: null, mem: {}
    })
    b.kit = makeKit(d, hs)
    if (b.goal.ward) b.goal.ward = placeWard(b, b.goal.ward, Math.max(WARD.least, Math.round(Math.ceil(wish.enemies.length / 2) * b.goal.rounds * WARD.part)))
    // Enemies: melee fighters in front, shooters at the back and in cover
    const watchful = !!hs.rules.wachsam, surprised = (wish.ambush === "gegner" || wish.ambush === true) && !watchful, waves = b.goal.waves && list.length > 2 && !boss
    if (waves) list.sort((x, y) => (x.elite ? 1 : 0) - (y.elite ? 1 : 0) || list.indexOf(x) - list.indexOf(y))
    const first = list.slice(0, waves ? Math.min(FOE.crowd + 1, Math.ceil(list.length / 2)) : FOE.crowd + 1)
    for (const e of first) {
        const role = foe(e.id).role, row = isBoss(e.id) ? 1 : ROWS[role] + (surprised ? 2 : 0), at = foeStart(b, gridOf(b), b.units[0], row, surprised ? 3 : 4, ROLE[role].care >= 0.7)
        if (at) b.units.push(makeFoe(b, { id: e.id, lv: e.lv, elite: e.elite || null }, at, b.units[0]))
    }
    for (let i = first.length; i < list.length; i++) b.wait.push({ id: list[i].id, lv: list[i].lv, elite: list[i].elite || null, round: waves ? GROUP.wave : 3 + 2 * (i - first.length) })
    if (b.goal.kind === "halten") {
        const plain = list.filter(e => !isBoss(e.id))
        for (let r = 2; plain.length && r < b.goal.rounds; r += 2) b.wait.push({ id: plain[whole(b, 0, plain.length - 1)].id, lv: lv, elite: null, extra: true, round: r })
    }
    // Starting hidden: certain if you surprise them, otherwise with a bit of luck
    const luck = clamp(((hs.all.schleich || 0) - STEALTH.startAt) * STEALTH.perPoint, 0, STEALTH.most), sneaky = wish.ambush === "held" || (!surprised && luck > 0 && lucky(b, luck))
    if (surprised) say(items, "hinterhalt", "Ein Hinterhalt. Sie sind schon nahe, und du musst dich erst sortieren.", { to: [1] })
    if (sneaky) { hide(b, 1); say(items, "verborgen", wish.ambush === "held" ? "Du hast sie zuerst gesehen. Niemand weiss, dass du hier bist." : "Sie haben dich noch nicht bemerkt.", { to: [1], cells: [spot(b.units[0])] }) }
    openRound(b, items)
    const h = b.units[0]
    h.ap = Math.max(2, h.ap + (hs.all.apstart || 0) - (surprised ? COST.surprised : 0))
    remember(b, items)
    d.battle = b
}
// What has to be protected replaces an obstacle near the player character: that way the map and paths stay as they are
function placeWard(b, id, hits) {
    const h = b.units[0], what = wardOf(id) || wardOf("wagen"), g = gridOf(b)
    const room = o => { let n = 0; for (let y = o.y - 1; y <= o.y + 1; y++) for (let x = o.x - 1; x <= o.x + 1; x++) if (isFree(g, x, y)) n++; return n }
    const list = b.objects.filter(o => objectOf(o.kind).cover > 0 && !objectOf(o.kind).blast).map(o => ({ o, far: Math.abs(gap(o, h) - 2) * 3 + Math.max(0, 4 - room(o)) * 4 + Math.abs(o.x - 4) + Math.max(0, o.y - 6) * 4 })).sort((x, y) => x.far - y.far || x.o.id - y.o.id)
    const fit = list.filter(one => connected(b.objects.map(o => o === one.o ? Object.assign({}, o, { kind: what.look }) : o)))[0] || list[0]
    fit.o.kind = what.look
    return { id: what.id, x: fit.o.x, y: fit.o.y, left: hits, of: hits }
}
// Everything the player character brings along. After this the fight no longer needs the rest of the state.
function makeKit(d, hs) {
    const hero = d.hero, trip = d.trip, goods = trip && trip.goods, weapons = {}, ammo = {}, fx = {}
    for (const id of hs.fx) if (id) fx[id] = true
    for (const slot of HANDS) {
        const item = hero.equip[slot], s = hs.weapon[slot]
        weapons[slot] = null
        if (!item || !s) continue
        const w = weapons[slot] = { stats: s, rounds: Math.max(0, item.rounds || 0), base: item.base, name: s.name, fired: 0, extra: 0, repair: 0, fresh: s.broken ? weaponStats(Object.assign({}, item, { dur: 1 }), hs.all) : null }
        if (!s.mag) continue
        if (ammo[s.ammo] === undefined) ammo[s.ammo] = stock(d, s.ammo)
        // Before the fight you reload in peace
        const load = Math.max(-w.rounds, Math.min(s.mag - w.rounds, ammo[s.ammo]))
        w.rounds += load
        ammo[s.ammo] -= load
    }
    const known = abilitiesOf(d).filter(id => own(ABILITY, id)).map(id => ({ id, wait: 0, uses: id === "geschuetz" && hs.rules.zwilling ? hs.rules.zwilling.count : ABILITY[id].uses || -1 }))
    if (HANDS.some(slot => weapons[slot] && fxOf(weapons[slot].stats, "werfer"))) known.push({ id: "werfer", wait: 0, uses: MOD_FX.werfer.uses })
    const saved = trip && trip.saved, gone = Array.isArray(saved) ? saved.includes("phoenix") : !!(saved && saved.phoenix)
    return {
        stats: copy(hs.all), weapons, active: weapons[hero.active] ? hero.active : HANDS.filter(slot => weapons[slot])[0] || "nah", belt: copy(hero.belt), ammo, abilities: known, fx, rules: copy(hs.rules), money: Math.floor(d.goods.money + (goods ? goods.money : 0)), paid: 0, rad: hero.rad,
        way: trip ? trip.steps || 0 : 0, used: gone ? { phoenix: true } : {}, spent: {}, turn: {}, hits: 0, ready: null, debt: 0, dose: 0, regen: 0
    }
}
function stock(d, id) { return (d.goods.ammo[id] || 0) + (d.trip && d.trip.goods && d.trip.goods.ammo ? d.trip.goods.ammo[id] || 0 : 0) }
function hide(b, more) {
    const h = heroOf(b)
    h.hidden = true
    h.status.verborgen = STEALTH.turns + (more || 0) + (b.kit.rules.langerschatten ? b.kit.rules.langerschatten.turns : 0)
}

// ---- Costs and reasons

export function attackCost(b, slot, plus) {
    const s = statsOf(b, slot), quick = b.kit.used.first ? null : fxOf(s, "schnellerste")
    return Math.max(1, s.ap + (plus || 0) - (quick ? quick.ap : 0))
}
const swapCost = (b, to) => to === b.kit.active ? 0 : b.kit.weapons[to] && b.kit.weapons[to].stats.trait === "flink" ? TRAIT.flink.swap : COST.swap
function ammoLack(b, slot, times) {
    const w = b.kit.weapons[slot], need = w && w.stats.mag > 0 ? w.stats.use * times : 0
    if (!need || w.rounds >= need) return ""
    if (w.rounds + (b.kit.ammo[w.stats.ammo] || 0) < need) return "Keine " + ammoOf(w.stats.ammo).name + " mehr."
    return times > 1 ? "Dafür brauchst du " + need + " Schuss im Magazin." : "Das Magazin ist leer. Lade zuerst nach."
}
const notNow = b => b.result ? "Der Kampf ist vorbei." : b.turn !== "held" ? "Warte, bis du wieder an der Reihe bist." : ""

// ---- Moving

function moveHow(b) {
    const h = heroOf(b), k = b.kit, s = statsOf(b, k.active)
    return {
        ap: h.ap, free: Math.max(0, (k.stats.tempo || 0) + (k.fx.windlauf ? SET_FX.windlauf : 0) + (k.turn.extra || 0) - (k.turn.free || 0)), slow: h.status.frost ? 2 : 1, light: !!k.rules.fusssicher,
        first: (h.status.fessel ? COST.tear : 0) + (s.trait === "schwer" && !b.moved ? TRAIT.schwer.ap : 0)
    }
}
export const freeSteps = b => moveHow(b).free
// Tiles hit by an announced attack: { [tile]: [units] }
function markMap(b) {
    const out = {}
    for (const u of foesOf(b)) if (u.intent && u.intent.cells && !stalled(u)) for (const c of u.intent.cells) { const i = cellOf(c.x, c.y); if (!out[i]) out[i] = []; out[i].push(u) }
    return out
}
const zoneAt = (b, x, y) => { for (const z of b.zones) if (z.x === x && z.y === y && zoneOf(z.kind).bad) return z; return null }
// A tile as it appears to the player character
function placeEntry(b, g, foes, marks, c, ap, path) {
    const i = cellOf(c.x, c.y), bad = zoneAt(b, c.x, c.y), through = !!bad || path.some(p => g.harm[cellOf(p.x, p.y)])
    let cover = 2, seen = 0
    for (const u of foes) if (sight(g, u, c)) { seen++; cover = Math.min(cover, coverOf(g, c, u)) }
    return {
        x: c.x, y: c.y, ap, path, danger: marks[i] ? 2 : through ? 1 : 0, cover, seen,
        note: marks[i] ? "Hier schlägt gleich etwas ein: " + foe(marks[i][0].kind).name + "." : bad ? zoneOf(bad.kind).name + ". " + zoneOf(bad.kind).text : through ? "Der Weg führt durch ein schädliches Feld." : !seen ? "Hier sieht dich niemand." : cover === 2 ? "Volle Deckung." : cover === 1 ? "Halbe Deckung." : "Offenes Feld."
    }
}
// → [{ x, y, ap, path, danger: 0 | 1 (harmful tile or path) | 2 (announced attack), note, cover: 0–2 against all who see you there, seen: this many enemies see you there }]
export function moveOptions(b) {
    if (notNow(b)) return []
    const g = gridOf(b), h = heroOf(b), r = reach(g, h, moveHow(b)), marks = markMap(b), foes = foesOf(b), out = []
    for (let i = 0; i < CELLS; i++) if (i !== r.start && r.cost[i] <= h.ap) { const c = cellAt(i); out.push(placeEntry(b, g, foes, marks, c, r.cost[i], pathTo(r, c.x, c.y))) }
    return out
}
// The same for the tile you are standing on right now
export const hereView = b => placeEntry(b, gridOf(b), foesOf(b), markMap(b), spot(heroOf(b)), 0, [])
function walkHero(b, path, out) {
    const h = heroOf(b), from = spot(h), done = []
    const item = say(out, "zug", path.length === 1 ? "Du gehst ein Feld weiter." : "Du gehst " + path.length + " Felder weit.", { by: 1, to: [1], from, path: done, why: "zug" })
    h.duck = false
    delete h.status.fessel
    for (const c of path) {
        h.x = c.x; h.y = c.y
        b.moved++
        b.trail.push({ x: c.x, y: c.y })
        done.push({ x: c.x, y: c.y })
        enter(b, h, out, false)
        if (h.hp <= 0) break
    }
    item.cells = [spot(h)]
}
// The fight as it would be if the player character already stood on this tile
function standing(b, at, cost, steps) {
    const h = heroOf(b)
    return Object.assign({}, b, { moved: b.moved + steps, units: [Object.assign({}, h, { x: at.x, y: at.y, duck: false, ap: h.ap - cost })].concat(b.units.slice(1)) })
}

// ---- Attacking

// Status effects this attack can trigger: [{ id, name, chance }]
function sideEffects(b, u, s, mode) {
    const out = [], add = (id, chance) => { if (chance > 0 && !immune(u, id)) out.push({ id, name: statusOf(id).name, chance: Math.min(100, Math.round(chance)) }) }, c = s.chances
    // What the first hit of the round brings for certain goes first: the page shows only the first two
    const first = { grundstein: "fessel", licht: "blind" }[s.uqfx], sure = first && !b.kit.turn[s.uqfx] ? first : ""
    if (sure) add(sure, 100)
    add("brand", c.brand || 0)
    add("blut", c.blut || 0)
    add("gift", c.gift || 0)
    add("schock", Math.max(c.schock || 0, s.trait === "betaeub" ? TRAIT.betaeub.chance : 0, mode && mode.stun || 0, b.kit.used.over ? ABILITY.ueberladen.shock : 0))
    add("frost", c.frost || 0)
    if (s.trait === "fessel" && sure !== "fessel") add("fessel", 100)
    const mark = fxOf(s, "markiert"), blind = fxOf(s, "blenden")
    if (mark) add("mark", mark.chance)
    if (blind && sure !== "blind" && gap(heroOf(b), u) <= blind.near) add("blind", blind.chance)
    return out
}
// Preview of a strike. b may be an imagined state (see standing)
function strikeEntry(b, g, u, slot, mode, ap, blocked) {
    const h = heroOf(b), a = heroAttack(b, slot, mode), q = reckon(b, g, h, u, a), s = a.stats
    let shots = a.shots, expect = q.expect, lo = 0, hi = 0
    if (s.trait === "sprung" && s.shots > 1) shots = (mode && mode.times || 1) * Math.max(1, s.shots - foesOf(b).filter(o => o.uid !== u.uid && gap(o, u) <= TRAIT.sprung.radius).length)
    expect = q.expect * shots / a.shots
    lo = q.min * shots; hi = q.max * shots
    if (shots > 1 && !q.reason) {
        // Shrouded only counts against the first hit, after that everything gets through
        const open = u.mem.veil ? reckon(b, g, h, Object.assign({}, u, { mem: Object.assign({}, u.mem, { veil: false }) }), a) : null
        if (open) { const p = q.chance / 100, any = 1 - Math.pow(1 - p, shots); expect = any * q.expect / a.shots / p + (shots * p - any) * open.expect / a.shots / p; lo = q.min + open.min * (shots - 1); hi = q.max + open.max * (shots - 1) }
        // Sixth bullet: with automatic fire it may only come in the second burst
        if (s.uqfx === "sechste" && mode && mode.times > 1) { expect = 0; for (let i = 0; i < mode.times; i++) expect += reckon(Object.assign({}, b, { kit: Object.assign({}, b.kit, { used: Object.assign({}, b.kit.used, { shots: (b.kit.used.shots || 0) + i }) }) }), g, h, u, a).expect / mode.times }
    }
    return {
        uid: u.uid, x: u.x, y: u.y, name: foe(u.kind).name, ap, chance: q.chance, crit: q.crit, min: q.min, max: q.max, critMin: q.cmin, critMax: q.cmax, shots, total: [lo, hi], cover: q.cover, dist: q.dist,
        kills: leastOf(b, u) > 0 ? 0 : killChance(q, Object.assign({}, a, { shots }), u.hp), expect: round1(expect), fx: q.reason ? [] : sideEffects(b, u, s, mode), reason: q.reason || blocked
    }
}
const blastCells = (at, radius) => { const out = []; for (let y = at.y - radius; y <= at.y + radius; y++) for (let x = at.x - radius; x <= at.x + radius; x++) if (inside(x, y)) out.push({ x, y }); return out }
// Whom an explosion hits: [{ uid, name, min, max }]
function blastHits(b, at, z) {
    const out = []
    for (const u of b.units) if (u.hp > 0 && u.side !== z.spare && gap(u, at) <= z.radius) { const r = blastRange(b, u, z, u.x === at.x && u.y === at.y); out.push({ uid: u.uid, name: u.uid === 1 ? "Du" : foe(u.kind).name, min: r.min, max: r.max, kills: r.max < u.hp || leastOf(b, u) > 0 ? 0 : r.min >= u.hp ? 100 : Math.round(100 * (r.max - u.hp + 1) / (r.max - r.min + 1)) }) }
    return out
}
// All targets of the weapon in hand, including impossible ones with a reason. from: { x, y } computes as if you had already moved there.
// → [{ uid, x, y, name, ap, chance, crit, min, max (per hit), critMin, critMax, shots, total: [from, to] without critical hits, cover, dist, kills: chance in % to defeat it, expect, fx, reason }]
// Barrels and gas cylinders: uid = −id, plus object, cells and hits
export function attackOptions(b, from) {
    if (notNow(b)) return []
    let at = b
    if (from && (from.x !== heroOf(b).x || from.y !== heroOf(b).y)) {
        const h = heroOf(b), r = reach(gridOf(b), h, moveHow(b)), cost = inside(from.x, from.y) ? r.cost[cellOf(from.x, from.y)] : 99
        if (cost > h.ap) return []
        at = standing(b, from, cost, pathTo(r, from.x, from.y).length)
    }
    const g = gridOf(at), slot = at.kit.active, ap = attackCost(at, slot, 0), blocked = ammoLack(at, slot, 1) || lack(at, ap), out = foesOf(at).map(u => strikeEntry(at, g, u, slot, null, ap, blocked))
    for (const o of at.objects) if (objectOf(o.kind).blast) out.push(objectEntry(at, g, o, slot, ap, blocked))
    return out
}
function objectEntry(b, g, o, slot, ap, blocked) {
    const q = reckon(b, g, heroOf(b), { object: true, x: o.x, y: o.y }, heroAttack(b, slot, null)), z = objectBlast(b, o)
    return { uid: -o.id, object: o.kind, x: o.x, y: o.y, name: objectOf(o.kind).name, ap, chance: q.chance, crit: 0, min: 0, max: 0, critMin: 0, critMax: 0, shots: 1, total: [0, 0], cover: 0, dist: q.dist, kills: 0, expect: 0, fx: [], cells: blastCells(o, z.radius), hits: q.reason ? [] : blastHits(b, o, z), reason: q.reason || blocked }
}
function shootObject(b, o, slot, percent, out) {
    const w = b.kit.weapons[slot], s = statsOf(b, slot)
    if (s.mag > 0 && !(s.sparen > 0 && lucky(b, s.sparen))) w.rounds = Math.max(0, w.rounds - s.use)
    if (w) w.fired++
    b.kit.used.first = true
    const name = o.kind === "fass" ? "das Fass" : "die Gasflasche"
    if (lucky(b, percent)) {
        say(out, "angriff", "Du triffst " + name + ".", { by: 1, cells: [spot(o)], object: o.kind, hits: 1, shots: 1 })
        burstObject(b, o, out, 1, true)
    } else say(out, "angriff", "Du verfehlst " + name + ". Es bleibt stehen, vorerst.", { by: 1, cells: [spot(o)], object: o.kind, hits: 0, shots: 1 })
    if (s.trait !== "leise") reveal(b, out)
}

// ---- Reload, duck, switch, flee

export function reloadView(b) {
    const k = b.kit, w = k.weapons[k.active], s = w ? w.stats : null, quick = k.fx.handgriff && !k.turn.reloaded, ap = s ? quick ? 0 : s.reload : 0, chance = quick ? 0 : clamp(Math.round(k.stats.reloadc || 0), 0, 100)
    const add = s && s.mag ? Math.min(s.mag - w.rounds, k.ammo[s.ammo] || 0) : 0
    const reason = notNow(b) || (!s || !s.mag ? "Daran gibt es nichts zu laden." : w.rounds >= s.mag ? "Das Magazin ist voll." : add <= 0 ? "Keine " + ammoOf(s.ammo).name + " mehr." : lack(b, ap))
    return { ap, chance, add, rounds: w ? w.rounds : 0, mag: s ? s.mag : 0, reserve: s && s.mag ? k.ammo[s.ammo] || 0 : 0, ammo: s && s.mag ? ammoOf(s.ammo).name : "", reason }
}
export function duckView(b) {
    const h = heroOf(b), ap = b.kit.rules.kopfunten ? b.kit.rules.kopfunten.ap || 0 : COST.duck
    return { ap, reason: notNow(b) || (h.duck ? "Du duckst dich schon." : lack(b, ap)) }
}
export function swapView(b, to) {
    const k = b.kit, ap = own({ prim: 1, sek: 1, nah: 1 }, to) ? swapCost(b, to) : 0
    return { to, ap, name: k.weapons[to] ? k.weapons[to].name : to === "nah" ? "Fäuste" : "", reason: notNow(b) || (!HANDS.includes(to) || (!k.weapons[to] && to !== "nah") ? "An diesem Platz steckt keine Waffe." : to === k.active ? "Diese Waffe hältst du schon." : lack(b, ap)) }
}
export function fleeView(b) {
    const h = heroOf(b)
    return { ap: COST.flee, reason: notNow(b) || (b.units.some(isBossUnit) ? "Vor diesem Gegner läufst du nicht davon." : h.y !== 8 ? "Fliehen kannst du nur vom unteren Rand aus." : h.status.fessel ? "Du hängst fest." : lack(b, COST.flee)) }
}

// ---- Consumables from the belt

function bombOf(b, power, stat, more) {
    const n = BLAST.base * power * grow(GROW.weapon, heroOf(b).lv) * (1 + (b.kit.stats[stat] || 0) / 100)
    return Object.assign({ lo: n * (1 - BLAST.spread), hi: n * (1 + BLAST.spread), lv: heroOf(b).lv, by: 1, own: true }, more)
}
const useBomb = (b, one) => bombOf(b, one.act.blast, "dmg_blast", { radius: one.act.radius, dtype: one.act.dtype, zone: one.act.zone || null, turns: ZONE.fireTurns, stun: one.act.stun === "maschine" ? 0 : undefined, text: "Die " + one.name + " geht hoch" })
// Tiles you can throw at
function throwCells(b, g, range) {
    const h = heroOf(b), out = []
    for (let i = 0; i < CELLS; i++) { const c = cellAt(i); if (g.solid[i] !== 2 && gap(c, h) <= range && gap(c, h) <= b.sight && sight(g, h, c)) out.push(c) }
    return out
}
const lured = (b, at) => foesOf(b).filter(u => famOf(u) === "tier" && !isBossUnit(u) && gap(u, at) <= BLAST.lure)
// brief: only for battleView, saves the list of tiles
// → { at, id, name, n, ap, aim: "selbst" | "feld", text, targets: [{ x, y, uid, chance, min, max, cells, hits, heal }], reason }
export function useOptions(b, at, brief) {
    const slot = b.kit.belt[at], one = slot ? use(slot.id) : null
    if (!one) return { at, id: null, name: "", n: 0, ap: 0, aim: "selbst", text: "", targets: [], reason: "Dieses Fach ist leer." }
    const h = heroOf(b), k = b.kit, act = one.act, field = act.blast !== undefined || act.zone !== undefined || act.lure !== undefined, ap = k.fx.laden && (k.used.shop || 0) < UNIQUE.laden.uses ? 0 : Math.max(1, one.ap - (k.rules.schnellverband ? k.rules.schnellverband.ap : 0)), w = k.weapons[k.active]
    let reason = notNow(b)
    if (!reason && act.food) reason = "Zum Essen ist jetzt keine Zeit."
    if (!reason && act.heal && h.hp >= h.hpMax && !h.status.blut) reason = "Dir fehlt nichts."
    if (!reason && act.regen && h.hp >= h.hpMax) reason = "Dir fehlt nichts."
    if (!reason && act.ap && k.turn.awake) reason = "Wacher wirst du in dieser Runde nicht."
    if (!reason && act.rad && k.rad <= 0 && !h.status[act.cure]) reason = "Du bist weder verstrahlt noch vergiftet."
    if (!reason && act.repair && !w) reason = "Du hältst keine Waffe, die man flicken könnte."
    if (!reason && act.repair && w.stats.dur + w.repair >= w.stats.durMax) reason = "Deine Waffe ist in Ordnung."
    if (!reason) reason = lack(b, ap)
    const out = { at, id: slot.id, name: one.name, n: slot.n, ap, aim: field ? "feld" : "selbst", text: one.text, targets: [], reason }
    if (!field) { out.targets.push({ x: h.x, y: h.y, uid: 1, chance: 100, min: 0, max: 0, cells: [spot(h)], hits: [], heal: act.heal ? Math.min(h.hpMax - h.hp, Math.round(heroHeal(b, act.heal))) : act.regen ? Math.round(heroHeal(b, act.regen)) : 0 }); return out }
    const g = gridOf(b), bomb = act.blast ? useBomb(b, one) : null
    if (!brief) for (const c of throwCells(b, g, BLAST.range)) {
        const hits = bomb ? blastHits(b, c, bomb) : act.lure ? lured(b, c).map(u => ({ uid: u.uid, name: foe(u.kind).name, min: 0, max: 0, kills: 0 })) : [], main = hits.filter(t => t.uid !== 1)[0]
        if (act.lure && !isFree(g, c.x, c.y)) continue
        out.targets.push({ x: c.x, y: c.y, uid: main ? main.uid : 0, chance: 100, min: bomb && main ? main.min : 0, max: bomb && main ? main.max : 0, cells: blastCells(c, act.radius || 0), hits, heal: 0 })
    }
    if (act.lure && !reason && !foesOf(b).some(u => famOf(u) === "tier" && !isBossUnit(u))) out.reason = "Hier ist kein Tier, das der Köder locken könnte."
    return out
}
function cure(b, ids, out) {
    const h = heroOf(b), gone = ids.filter(id => h.status[id])
    for (const id of gone) delete h.status[id]
    if (gone.length) say(out, "zustand", gone.map(id => statusOf(id).name).join(" und ") + (gone.length > 1 ? " beendet." : " gestoppt."), { to: [1], cells: [spot(h)], status: gone[0], value: 0 })
}
function runUse(b, one, target, out) {
    const h = heroOf(b), k = b.kit, act = one.act
    if (act.heal) { cure(b, ["blut"], out); healUp(b, h, heroHeal(b, act.heal), out, one.name) }
    if (act.regen) { h.status.regen = act.turns; k.regen = act.regen; say(out, "mittel", "Die Salbe riecht nach Wald. Sie wirkt " + act.turns + " Runden lang.", { to: [1], cells: [spot(h)], status: "regen", value: act.turns }) }
    if (act.rad) { const before = k.rad; k.rad = Math.max(0, k.rad + act.rad); cure(b, [act.cure], out); say(out, "mittel", before > k.rad ? "Die Tropfen brennen. " + Math.round(before - k.rad) + " Strahlung weniger." : "Die Tropfen brennen. Das ist ein gutes Zeichen.", { to: [1], cells: [spot(h)] }) }
    if (act.ap) { h.ap += act.ap; k.turn.awake = true; say(out, "ap", "Dein Herz schlägt schneller: +" + act.ap + " Aktionspunkte.", { to: [1], ap: act.ap }) }
    if (act.buff) { h.status[act.buff] = Math.max(h.status[act.buff] || 0, act.turns); say(out, "mittel", one.name + ": " + statusOf(act.buff).name + ", " + act.turns + " Runden lang.", { to: [1], cells: [spot(h)], status: act.buff, value: act.turns }) }
    if (act.repair) {
        const w = k.weapons[k.active]
        w.repair = Math.min(w.stats.durMax - w.stats.dur, w.repair + act.repair)
        if (w.fresh) { w.stats = Object.assign({}, w.fresh, { dur: w.stats.dur }); w.fresh = null; w.rounds = Math.min(w.rounds, w.stats.mag) }
        say(out, "mittel", "Draht, Harz und gutes Zureden. " + w.name + " hält wieder etwas länger.", { to: [1], cells: [spot(h)], repair: act.repair })
    }
    if (act.blast) { blast(b, target, useBomb(b, one), out); if (foesOf(b).length) reveal(b, out, "Der Wurf verrät dich.") }
    else if (act.zone) smoke(b, target, act.radius, ZONE.smokeTurns, out, one.name + " auf. Die Welt wird grau und ungenau.")
    if (act.lure) {
        const list = lured(b, target)
        for (const u of list) { u.status.koeder = 1; u.intent = { kind: "koeder", text: "Hat etwas Besseres gerochen als dich.", at: { x: target.x, y: target.y } } }
        say(out, "koeder", list.length ? "Der Köder riecht furchtbar. Genau richtig." : "Der Köder riecht furchtbar. Leider ist niemand nahe genug.", { by: 1, to: list.map(u => u.uid), cells: [{ x: target.x, y: target.y }] })
    }
}
function smoke(b, at, radius, turns, out, text) {
    const cells = blastCells(at, radius).filter(c => addZone(b, "rauch", c.x, c.y, turns))
    say(out, "zone", text, { by: 1, cells, zone: "rauch" })
}

// ---- Abilities

const A = ABILITY
// hand: which weapon the ability uses. If you are holding the wrong one, you switch in the process, and the switch costs as well.
function handFor(b, hand) {
    const k = b.kit, fits = slot => hand === "nah" ? statsOf(b, slot).close : !!k.weapons[slot] && !k.weapons[slot].stats.close
    if (fits(k.active)) return k.active
    const list = (hand === "nah" ? ["nah", "sek", "prim"] : ["prim", "sek", "nah"]).filter(fits)
    return list.filter(slot => !ammoLack(b, slot, 1))[0] || list[0] || null
}
const price = (rule, b) => Math.round((rule.price + rule.priceLevel * b.lv))
export const hireCost = b => Math.round(price(DEVICE.mercenary, b) * (b.kit.rules.gefolge ? b.kit.rules.gefolge.cost : 1))
export const bribeCost = (b, u) => Math.round((DEVICE.bribe.price + DEVICE.bribe.priceLevel * u.lv) * foe(u.kind).threat * (u.elite.length ? DEVICE.bribe.elite : 1))
const marks = n => thousands(n) + (n === 1 ? " Marke" : " Marken")
// Description per ability: hand, times (ammunition), mode(b, u) for strikes, need(b) → reason, cells(b, g) for tiles, run
const SKILLS = {
    gezielt: { hand: "fern", mode: () => ({ id: "gezielt", acc: A.gezielt.acc, crit: A.gezielt.crit, mult: A.gezielt.dmg, cover: A.gezielt.cover }) },
    dauerfeuer: { hand: "fern", times: A.dauerfeuer.times, mode: () => ({ id: "dauerfeuer", acc: A.dauerfeuer.acc, times: A.dauerfeuer.times }) },
    wuchtschlag: { hand: "nah", mode: () => ({ id: "wuchtschlag", mult: A.wuchtschlag.dmg, push: A.wuchtschlag.push }) },
    kehlschnitt: { hand: "nah", need: b => heroOf(b).hidden ? "" : "Das geht nur aus dem Verborgenen.", mode: (b, u) => ({ id: "kehlschnitt", mult: isBossUnit(u) ? A.kehlschnitt.boss : A.kehlschnitt.dmg, sure: true, forced: true, quiet: true }) },
    ansturm: { hand: "nah", need: b => heroOf(b).status.fessel ? "Du hängst fest." : "", charge: true, mode: () => ({ id: "ansturm", mult: A.ansturm.dmg, acc: A.ansturm.acc }) },
    rundum: { hand: "nah", sweep: true, mode: () => ({ id: "rundum", mult: A.rundum.dmg, keep: true }) },
    bereit: {
        hand: "fern", run(b, t, out, slot) {
            const s = statsOf(b, slot)
            b.kit.ready = { slot, shots: s.uqfx === "befehl" ? UNIQUE.befehl.shots : A.bereit.shots, mode: { id: "bereit", acc: A.bereit.acc } }
            say(out, "faehigkeit", "Du wartest. Der Finger liegt am Abzug.", { by: 1, to: [1], cells: [spot(heroOf(b))], ability: "bereit" })
            endTurn(b, out, true)
        }
    },
    zaehne: {
        need: b => heroOf(b).hp >= heroOf(b).hpMax && heroOf(b).status.eisen ? "Dir fehlt nichts." : "", heal: A.zaehne.heal, run(b, t, out) {
            const h = heroOf(b)
            cure(b, ["blut"], out)
            h.status.eisen = Math.max(h.status.eisen || 0, A.zaehne.turns)
            healUp(b, h, heroHeal(b, A.zaehne.heal), out, "Du beisst die Zähne zusammen")
            say(out, "faehigkeit", "Eisern, " + A.zaehne.turns + " Runden lang.", { by: 1, to: [1], cells: [spot(h)], ability: "zaehne", status: "eisen", value: A.zaehne.turns })
        }
    },
    faehrte: {
        foes: () => "", run(b, t, out) {
            const u = unitOf(b, t.uid)
            say(out, "faehigkeit", "Du siehst dir an, wie " + nom(u).charAt(0).toLowerCase() + nom(u).slice(1) + " sich bewegt. Dort ist die Stelle.", { by: 1, to: [u.uid], cells: [spot(u)], ability: "faehrte" })
            afflict(b, u, "mark", A.faehrte.turns, out)
        }
    },
    geschuetz: { cells: (b, g) => near(b, g, A.geschuetz.range), run: (b, t, out) => ally(b, "geschuetz", t, out) },
    mine: {
        cells: (b, g) => near(b, g, A.mine.range).filter(c => !b.zones.some(z => z.kind === "mine" && z.x === c.x && z.y === c.y)), bomb: b => mineBomb(b), run(b, t, out) {
            b.zones.push({ kind: "mine", x: t.x, y: t.y, left: -1, side: 0, blast: mineBomb(b) })
            say(out, "faehigkeit", "Du legst die Mine und merkst dir den Kieselstein daneben.", { by: 1, cells: [{ x: t.x, y: t.y }], ability: "mine", zone: "mine" })
        }
    },
    stoerimpuls: {
        cells: (b, g) => throwCells(b, g, A.stoerimpuls.range), bomb: b => pulse(b), run(b, t, out) {
            blast(b, t, pulse(b), out)
            if (foesOf(b).length) reveal(b, out)
        }
    },
    ueberladen: {
        need: b => b.kit.used.over ? "Die Waffe ist schon überladen." : "", run(b, t, out) {
            b.kit.used.over = A.ueberladen.dmg
            say(out, "faehigkeit", "Etwas in der Waffe pfeift leise. Der nächste Angriff wird laut.", { by: 1, to: [1], cells: [spot(heroOf(b))], ability: "ueberladen" })
        }
    },
    notverband: {
        need: b => heroOf(b).hp >= heroOf(b).hpMax && !heroOf(b).status.blut && !heroOf(b).status.gift ? "Dir fehlt nichts." : "", heal: A.notverband.heal, run(b, t, out) {
            cure(b, ["blut", "gift"], out)
            healUp(b, heroOf(b), heroHeal(b, A.notverband.heal), out, "Ein Ärmel wird zum Verband")
        }
    },
    stimulans: {
        run(b, t, out) {
            heroOf(b).ap += A.stimulans.gain
            b.kit.debt += A.stimulans.debt
            say(out, "ap", "Alles wird scharf und langsam: +" + A.stimulans.gain + " Aktionspunkte. Morgen früh, also in einer Runde, zahlst du dafür.", { by: 1, to: [1], ap: A.stimulans.gain, ability: "stimulans" })
        }
    },
    bestechen: {
        foes(b, g, u) {
            const cost = bribeCost(b, u)
            if (isBossUnit(u)) return "Bosse nehmen kein Geld."
            if (foe(u.kind).fam !== "mensch") return foe(u.kind).fam === "asche" ? "Aschekinder haben für Marken keine Verwendung." : "Damit kann hier niemand etwas anfangen."
            if (gap(u, heroOf(b)) > A.bestechen.range) return "Zu weit weg, um leise über Geld zu reden."
            if (!sight(g, u, heroOf(b))) return "Dazu müsst ihr euch sehen."
            return b.kit.money < cost ? "Das kostet " + marks(cost) + ". So viel hast du nicht." : ""
        },
        cost: bribeCost, run(b, t, out) {
            const u = unitOf(b, t.uid), cost = bribeCost(b, u)
            pay(b, cost)
            b.units = b.units.filter(o => o.uid !== u.uid)
            b.fallen.push({ id: u.kind, lv: u.lv, elite: u.elite, how: "bestochen", extra: !!u.mem.extra, by: "held" })
            say(out, "bestochen", nom(u) + " zählt " + marks(cost) + " nach, nickt und geht nach Hause.", { by: 1, to: [u.uid], cells: [spot(u)], money: cost, ability: "bestechen" })
        }
    },
    anheuern: {
        need(b) { const cost = hireCost(b); return b.units.some(u => u.kind === "soeldner") ? "Du hast schon jemanden an deiner Seite." : b.kit.money < cost ? "Das kostet " + marks(cost) + ". So viel hast du nicht." : near(b, gridOf(b), 2).length ? "" : "Neben dir ist kein Platz." },
        cost: hireCost, run(b, t, out) {
            pay(b, hireCost(b))
            const h = heroOf(b), free = near(b, gridOf(b), 2)
            ally(b, "soeldner", weighted(b, free, c => 1 + c.y - (c.y > h.y ? 0 : 1)) || free[0], out)
        }
    },
    verschwinden: {
        need: b => heroOf(b).hidden ? "Dich sieht ohnehin niemand." : raging(b) ? "Der Ton verrät jedes Versteck." : foesOf(b).some(u => gap(u, heroOf(b)) <= 1) ? "Neben dir steht jemand und sieht dir zu." : "", run(b, t, out) {
            hide(b, 0)
            b.seen = spot(heroOf(b))
            b.kit.turn.nobody = 0
            say(out, "verborgen", "Ein Schritt zur Seite, und du bist nicht mehr da.", { by: 1, to: [1], cells: [spot(heroOf(b))], ability: "verschwinden" })
        }
    },
    rauchwand: { cells: (b, g) => throwCells(b, g, A.rauchwand.range), radius: 1, run: (b, t, out) => smoke(b, t, 1, A.rauchwand.turns, out, "Rauch steigt auf. Wer jetzt schiesst, schiesst auf Vermutungen.") },
    werfer: {
        launcher: true, cells: (b, g) => throwCells(b, g, Math.max(3, statsOf(b, launcher(b)).range)), bomb: b => shell(b), run(b, t, out) {
            blast(b, t, shell(b), out)
            b.kit.weapons[launcher(b)].fired++
            if (foesOf(b).length) reveal(b, out)
        }
    }
}
function launcher(b) { const k = b.kit, has = slot => k.weapons[slot] && fxOf(k.weapons[slot].stats, "werfer"); return has(k.active) ? k.active : HANDS.filter(has)[0] || "nah" }
function shell(b) { const s = statsOf(b, launcher(b)), fx = fxOf(s, "werfer"); return { radius: fx.radius, lo: s.min * s.shots * fx.part, hi: s.max * s.shots * fx.part, dtype: "wucht", lv: heroOf(b).lv, by: 1, own: true, flat: true, text: "Es ploppt, dann kracht es. Die Ladung geht hoch" } }
function mineBomb(b) { return bombOf(b, A.mine.blast, "dmg_blast", { radius: A.mine.radius, dtype: "wucht" }) }
function pulse(b) { return bombOf(b, A.stoerimpuls.blast, "dmg_geraet", { radius: A.stoerimpuls.radius, dtype: "energie", stun: A.stoerimpuls.stun, spare: 0, text: "Die Entladung knistert über den Boden" }) }
function near(b, g, range) { const h = heroOf(b), out = []; for (let i = 0; i < CELLS; i++) { const c = cellAt(i); if (gap(c, h) <= range && isFree(g, c.x, c.y) && sight(g, h, c)) out.push(c) } return out }
function pay(b, cost) { b.kit.money -= cost; b.kit.paid += cost }
function ally(b, kind, at, out) {
    const h = heroOf(b), turret = kind === "geschuetz", rule = turret ? DEVICE.turret : DEVICE.mercenary, skill = turret ? 1 + (b.kit.stats.dmg_geraet || 0) / 100 : 1, hp = Math.max(1, Math.round(h.hpMax * rule.hp * (turret ? 1 + (skill - 1) / 2 : 1)))
    b.units.push({
        uid: b.next++, kind, side: 0, x: at.x, y: at.y, hp, hpMax: hp, ap: rule.apMax, apMax: rule.apMax, armor: Math.round(rule.armor * grow(GROW.armor, h.lv)), ausw: turret ? 0 : 5, res: turret ? { gift: 60 } : {}, lv: h.lv, elite: [], status: {}, duck: false, hidden: false,
        intent: { kind: "fern", text: turret ? "Fährt hoch und sucht sich ein Ziel." : "Lädt durch und sieht sich um." }, mem: { left: !turret && b.kit.rules.gefolge ? 99 : rule.turns, gun: { dmg: round1(rule.dmg * skill * grow(GROW.weapon, h.lv)), acc: rule.acc, range: rule.range, best: rule.best, shots: rule.shots, ap: rule.ap } }
    })
    say(out, "faehigkeit", turret ? "Drei Beine, ein Lauf, keine Fragen. Dein Geschütz steht." : "Ein Pfiff, eine Handvoll Marken. Jemand von der Kettengilde stellt sich neben dich.", { by: 1, to: [b.units[b.units.length - 1].uid], cells: [{ x: at.x, y: at.y }], ability: turret ? "geschuetz" : "anheuern" })
}
// Tile from which the charge strikes: { cell, path } or null
function chargeTo(b, g, slot, u) {
    const h = heroOf(b), r = reach(g, h, { ap: A.ansturm.reach, light: true }), range = statsOf(b, slot).range
    let best = null
    for (let i = 0; i < CELLS; i++) {
        const cell = cellAt(i)
        if (r.cost[i] > A.ansturm.reach || gap(cell, u) > range || !sight(g, cell, u)) continue
        const value = r.cost[i] + g.harm[i] * 3
        if (!best || value < best.value) best = { value, cell, path: pathTo(r, cell.x, cell.y) }
    }
    return best
}
// → { id, name, ap, aim: "gegner" | "feld" | "selbst", hand, text, wait, uses (−1 = unlimited), money, targets: [{ x, y, uid, chance, min, max, cells, hits, … as attackOptions }], reason }
// brief: only for battleView, stops as soon as it is clear whether it is possible
export function abilityOptions(b, id, brief) {
    const one = ability(id), rule = own(SKILLS, id), have = b.kit.abilities.filter(e => e.id === id)[0], h = heroOf(b)
    if (!one || !rule || !have) return { id, name: one ? one.name : "", ap: 0, aim: "selbst", hand: "", text: "", wait: 0, uses: 0, money: 0, targets: [], reason: "Das kannst du nicht." }
    const slot = rule.launcher ? launcher(b) : rule.hand ? handFor(b, rule.hand) : null, own2 = A[id], ap = own2.ap !== undefined ? own2.ap + (slot ? swapCost(b, slot) : 0) : slot ? attackCost(b, slot, own2.plus) + swapCost(b, slot) : 0
    const reason = notNow(b) || (have.uses === 0 ? "Mehr geht in diesem Kampf nicht." : have.wait > 0 ? have.wait === 1 ? "Erst in der nächsten Runde wieder bereit." : "Erst in " + have.wait + " Runden wieder bereit." : rule.hand && !slot ? "Dafür brauchst du eine Schusswaffe." : "")
        || (rule.need ? rule.need(b) : "") || (rule.hand && slot ? ammoLack(b, slot, rule.times || 1) : "") || lack(b, ap)
    const out = { id, name: one.name, ap, aim: one.aim, hand: slot || "", text: one.text, wait: have.wait, uses: have.uses, money: id === "anheuern" ? hireCost(b) : 0, targets: [], reason }
    if ((rule.hand && !slot) || (brief && reason)) return out
    const g = gridOf(b)
    if (rule.sweep) {
        const list = foesOf(b).map(u => strikeEntry(b, g, u, slot, rule.mode(b, u), ap, "")).filter(e => !e.reason), range = statsOf(b, slot).range
        out.targets.push({ x: h.x, y: h.y, uid: 1, chance: list.length ? list[0].chance : 0, min: list.length ? list[0].min : 0, max: list.length ? list[0].max : 0, cells: blastCells(h, range).filter(c => c.x !== h.x || c.y !== h.y), hits: list, heal: 0 })
        if (!list.length && !out.reason) out.reason = "Niemand steht nahe genug."
    } else if (rule.mode) for (const u of foesOf(b)) {
        const charge = rule.charge ? chargeTo(b, g, slot, u) : null, at = charge && charge.path.length ? standing(b, charge.cell, 0, charge.path.length) : b
        const entry = strikeEntry(at, at === b ? g : gridOf(at), u, slot, rule.mode(b, u), ap, reason)
        entry.cells = [spot(u)]; entry.hits = [{ uid: u.uid, name: entry.name, min: entry.min, max: entry.max, kills: entry.kills }]
        if (rule.charge) { entry.path = charge ? charge.path : []; if (!charge) entry.reason = "Kein freier Weg in Reichweite." }
        out.targets.push(entry)
        if (brief && !entry.reason) break
    } else if (rule.foes) for (const u of foesOf(b)) out.targets.push({ x: u.x, y: u.y, uid: u.uid, name: foe(u.kind).name, chance: 100, min: 0, max: 0, cells: [spot(u)], hits: [], heal: 0, money: rule.cost ? rule.cost(b, u) : 0, reason: rule.foes(b, g, u) || reason })
    else if (rule.cells) {
        const bomb = rule.bomb ? rule.bomb(b) : null, radius = bomb ? bomb.radius : rule.radius || 0
        for (const c of rule.cells(b, g)) { const hits = bomb && id !== "mine" ? blastHits(b, c, bomb) : [], main = hits.filter(t => t.uid !== 1)[0]; out.targets.push({ x: c.x, y: c.y, uid: main ? main.uid : 0, chance: 100, min: main ? main.min : bomb ? Math.round(bomb.lo) : 0, max: main ? main.max : bomb ? Math.round(bomb.hi) : 0, cells: blastCells(c, radius), hits, heal: 0, reason }); if (brief) break }
        if (!out.targets.length && !out.reason) out.reason = "Hier ist kein Platz dafür."
    } else out.targets.push({ x: h.x, y: h.y, uid: 1, chance: 100, min: 0, max: 0, cells: [spot(h)], hits: [], heal: rule.heal ? Math.min(h.hpMax - h.hp, Math.round(heroHeal(b, rule.heal))) : 0 })
    return out
}
function runAbility(b, id, view, target, out) {
    const rule = SKILLS[id], h = heroOf(b), k = b.kit, entry = k.abilities.filter(e => e.id === id)[0], slot = view.hand || null, wait = A[id].wait || 0
    h.ap -= view.ap
    if (entry.uses > 0) entry.uses--
    entry.wait = wait ? Math.max(1, wait - (k.fx.zweitschlag ? LEGEND.zweitschlag.wait : 0)) : 0
    if (slot && slot !== k.active) { k.active = slot; say(out, "wechsel", "Du greifst zu: " + (k.weapons[slot] ? k.weapons[slot].name : "Fäuste") + ".", { by: 1, to: [1], cells: [spot(h)], slot }) }
    if (rule.run) { rule.run(b, target, out, slot); return }
    if (rule.sweep) {
        // All blows count as one deed: the bonuses of Hidden and Overloading apply to each
        const mode = rule.mode(b, null), over = k.used.over
        let n = 0
        for (const t of target.hits) { const u = unitOf(b, t.uid); if (u && h.hp > 0) { heroStrike(b, slot, u, n++ ? Object.assign({ second: true }, mode) : mode, out); k.used.over = over } }
        k.used.over = 0
        reveal(b, out)
        return
    }
    if (rule.charge && target.path.length) walkHero(b, target.path, out)
    const u = unitOf(b, target.uid)
    if (u && h.hp > 0) heroStrike(b, slot, u, rule.mode(b, u), out)
}

// ---- Actions

function endTurn(b, out, quiet) {
    const h = heroOf(b), k = b.kit
    if (k.fx.ruhepuls) k.turn.calm = Math.min(LEGEND.ruhepuls.max, h.ap)
    if (statsOf(b, k.active).uqfx === "schleife" && (k.used.loop || 0) < UNIQUE.schleife.uses && !quiet) {
        k.used.loop = (k.used.loop || 0) + 1
        k.turn = {}
        h.ap = h.apMax
        b.moved = 0
        b.trail = [spot(h)]
        say(out, "ap", "Du warst schon einmal an dieser Stelle. Die Runde beginnt von vorn.", { to: [1], ap: h.apMax })
        return
    }
    if (!quiet) say(out, "ende", "Du wartest ab.", { by: 1, to: [1] })
    closeTurn(b)
}
const find = (list, action) => {
    if (typeof action.uid === "number") for (const t of list) if (t.uid === action.uid && (typeof action.x !== "number" || (t.x === action.x && t.y === action.y))) return t
    if (typeof action.x === "number") for (const t of list) if (t.x === action.x && t.y === action.y) return t
    return null
}
const ACTS = {
    zug(b, action, out) {
        const target = moveOptions(b).filter(m => m.x === action.x && m.y === action.y)[0], h = heroOf(b)
        if (!target) return h.status.fessel && h.ap < COST.tear + 1 ? "Du hängst fest. Losreissen kostet " + COST.tear + " Aktionspunkte zusätzlich." : "Dorthin kommst du in dieser Runde nicht."
        const free = moveHow(b).free
        h.ap -= target.ap
        b.kit.turn.free = (b.kit.turn.free || 0) + Math.min(free, target.path.length)
        walkHero(b, target.path, out)
    },
    angriff(b, action, out) {
        const target = attackOptions(b).filter(t => t.uid === action.uid)[0]
        if (!target) return "Dieses Ziel gibt es nicht mehr."
        if (target.reason) return target.reason
        heroOf(b).ap -= target.ap
        if (target.uid < 0) shootObject(b, b.objects.filter(o => o.id === -target.uid)[0], b.kit.active, target.chance, out)
        else heroStrike(b, b.kit.active, unitOf(b, target.uid), null, out)
    },
    nachladen(b, action, out) {
        const v = reloadView(b), k = b.kit, w = k.weapons[k.active]
        if (v.reason) return v.reason
        const free = v.ap > 0 && v.chance > 0 && lucky(b, v.chance)
        if (!free) heroOf(b).ap -= v.ap
        if (v.ap === 0 && w.stats.reload > 0) k.turn.reloaded = true
        w.rounds += v.add
        k.ammo[w.stats.ammo] -= v.add
        say(out, "nachladen", "Du lädst nach: " + w.rounds + " von " + v.mag + "." + (free || k.turn.reloaded && v.ap === 0 ? " Der Handgriff sitzt, das kostet dich nichts." : ""), { by: 1, to: [1], cells: [spot(heroOf(b))], rounds: w.rounds })
    },
    deckung(b, action, out) {
        const v = duckView(b), h = heroOf(b), g = gridOf(b)
        if (v.reason) return v.reason
        h.ap -= v.ap
        h.duck = true
        const covered = foesOf(b).some(u => coverOf(g, h, u) > 0)
        say(out, "deckung", covered ? "Du ziehst den Kopf ein. Deckung schützt dich jetzt besser." : "Du machst dich klein. Ohne Deckung hilft das nur ein wenig.", { by: 1, to: [1], cells: [spot(h)] })
    },
    wechsel(b, action, out) {
        const v = swapView(b, action.to)
        if (v.reason) return v.reason
        heroOf(b).ap -= v.ap
        b.kit.active = action.to
        say(out, "wechsel", "Du wechselst zu: " + v.name + ".", { by: 1, to: [1], cells: [spot(heroOf(b))], slot: action.to })
    },
    mittel(b, action, out) {
        const k = b.kit
        if (typeof action.at !== "number" || !k.belt[action.at]) return "Dieses Fach ist leer."
        const v = useOptions(b, action.at)
        if (v.reason) return v.reason
        const target = v.aim === "selbst" ? v.targets[0] : find(v.targets, { x: action.x, y: action.y })
        if (!target) return "So weit wirfst du nicht."
        heroOf(b).ap -= v.ap
        const entry = k.belt[action.at], one = use(entry.id)
        k.spent[entry.id] = (k.spent[entry.id] || 0) + 1
        if (k.fx.laden) k.used.shop = (k.used.shop || 0) + 1
        if (entry.n > 1) entry.n--; else k.belt[action.at] = null
        runUse(b, one, target, out)
        if (k.rules.dosis) { k.turn.dose = true; k.dose = 1 }
    },
    faehigkeit(b, action, out) {
        const v = abilityOptions(b, action.id)
        if (v.reason) return v.reason
        const target = v.aim === "selbst" ? v.targets[0] : find(v.targets, action)
        if (!target) return v.aim === "gegner" ? "Wähle zuerst einen Gegner." : "Dort geht das nicht."
        if (target.reason) return target.reason
        runAbility(b, action.id, v, target, out)
    },
    flucht(b, action, out) {
        const v = fleeView(b)
        if (v.reason) return v.reason
        heroOf(b).ap -= v.ap
        for (const u of foesOf(b)) b.fallen.push({ id: u.kind, lv: u.lv, elite: u.elite, how: "entkommen", extra: !!u.mem.extra, by: "andere" })
        finish(b, "flucht", "Du läufst, bis die Schritte hinter dir aufhören.", out)
    },
    ende(b, action, out) { endTurn(b, out, false) }
}
export function act(battle, action) {
    const rule = action && own(ACTS, action.type), no = rule ? notNow(battle) : "Das geht im Kampf nicht."
    if (no) return { ok: false, error: no }
    const b = sketch(battle), out = [], refused = rule(b, action, out)
    if (typeof refused === "string") return { ok: false, error: refused }
    if (!settle(b, out) && b.turn === "held") refresh(b)
    remember(b, out)
    return { ok: true, battle: b, items: out }
}

// ---- Conclusion

// Transfers the finished fight to d (hero, goods, trip) and sets d.battle to null.
// → { result, rounds, region, ground, lv, boss, kills: [{ id, uid (0 = not defeated), name, lv, elite, boss, fam, threat, how, extra, by }], hits, ammo: { [type]: used }, uses: { [consumable]: used }, money, healed }
export function finishBattle(d, out) {
    const b = d.battle
    if (!b || !b.result) return null
    const h = heroOf(b), k = b.kit, hero = d.hero, hs = heroStats(d), wear = difficultyOf(d).wear, trip = d.trip, bag = trip && trip.goods ? trip.goods : null, spent = {}
    hero.hp = b.result === "niederlage" ? 0 : clamp(Math.round(h.hp), 1, hs.hpMax)
    hero.rad = clamp(round1(k.rad), 0, 100)
    hero.belt = copy(k.belt)
    if (hero.equip[k.active]) hero.active = k.active
    for (const id of Object.keys(k.ammo)) {
        const used = stock(d, id) - k.ammo[id]
        spent[id] = used
        if (used > 0) { const first = bag && bag.ammo ? Math.min(used, bag.ammo[id] || 0) : 0; if (first) bag.ammo[id] -= first; if (used > first) d.goods.ammo[id] = Math.max(0, (d.goods.ammo[id] || 0) - (used - first)) }
        else if (used < 0) d.goods.ammo[id] = (d.goods.ammo[id] || 0) - used
    }
    if (k.paid) { const first = bag ? Math.min(k.paid, bag.money || 0) : 0; if (first) bag.money -= first; d.goods.money = Math.max(0, d.goods.money - (k.paid - first)) }
    for (const slot of HANDS) {
        const w = k.weapons[slot], item = hero.equip[slot]
        if (!w || !item) continue
        item.rounds = w.rounds
        const amount = (w.fired * WEAR.attack + w.extra * WEAR.extra) * wear
        item.dur = wornDown(w.repair ? Object.assign({}, item, { dur: Math.min(durMaxOf(item), item.dur + w.repair) }) : item, amount, hs.all)
    }
    for (const slot of CLOTHES) if (hero.equip[slot] && k.hits) hero.equip[slot].dur = wornDown(hero.equip[slot], WEAR.hit * k.hits * wear, hs.all)
    if (k.used.phoenix && trip) { if (Array.isArray(trip.saved)) { if (!trip.saved.includes("phoenix")) trip.saved.push("phoenix") } else trip.saved = Object.assign({}, trip.saved || null, { phoenix: true }) }
    let healed = 0
    if (b.result === "sieg") {
        const part = (k.fx.naht ? UNIQUE.naht.hp : 0) + (k.rules.nachsorge ? k.rules.nachsorge.heal : 0)
        healed = Math.min(hs.hpMax - hero.hp, Math.round(hs.hpMax * part))
        if (healed > 0) { hero.hp += healed; if (out) out.push({ kind: "heilung", text: "Nach dem Kampf versorgst du dich: +" + healed + " Leben.", heal: healed }) }
    }
    d.battle = null
    return {
        result: b.result, rounds: b.round, region: b.region, ground: b.ground, lv: b.lv, boss: b.fallen.some(f => f.how === "besiegt" && isBoss(f.id)), hits: k.hits, ammo: spent, uses: copy(k.spent), money: k.paid, healed,
        kills: b.fallen.map(f => ({ id: f.id, uid: f.uid || 0, name: foe(f.id).name, lv: f.lv, elite: f.elite, boss: isBoss(f.id), fam: foe(f.id).fam, threat: foe(f.id).threat, how: f.how, extra: f.extra, by: f.by }))
    }
}

// ---- Check

// For everything that comes from disk: "" or the reason. Never throws.
export function checkBattle(battle) {
    try {
        const wrong = brokenBattle(battle)
        if (wrong) return wrong
        battleView(battle)
        return ""
    } catch (error) { return "Der Kampf lässt sich nicht fortsetzen" }
}

// ---- Views

const INTENT_SIGN = { nah: "absicht-nah", fern: "absicht-fern", gross: "absicht-gross", sprung: "absicht-sprung", heilen: "absicht-heilen", rufen: "absicht-rufen", staerken: "absicht-staerken", panzern: "absicht-panzern", versetzen: "absicht-versetzen", zuenden: "absicht-zuenden", naehern: "absicht-naehern", suchen: "absicht-bewegen", koeder: "absicht-koeder", warten: "absicht-warten", zielen: "absicht-schuss" }
const TYPE_NAME = { wucht: "Wucht", energie: "Energie", feuer: "Feuer", gift: "Gift", strahl: "Strahlung" }
const FAMILY_NAME = { tier: "Mutant", mensch: "Mensch", maschine: "Maschine", asche: "Aschekind" }
const states = u => Object.keys(u.status).map(id => ({ id, name: statusOf(id).name, text: statusOf(id).text, good: statusOf(id).good, value: u.status[id], sign: "zustand-" + id, short: statusOf(id).kind === "schaden" ? u.status[id] + " Schaden" : u.status[id] === 1 ? "1 Runde" : u.status[id] + " Runden" }))
// An enemy's intent: fest = announced and no longer changes, dmg per hit
function intentView(b, u) {
    const it = u.intent
    if (!it) return null
    const off = u.side === 1 && stalled(u)
    let dmg = off ? null : it.dmg || null
    if (it.cells && u.side === 1 && !off) { const s = foe(u.kind).skills.filter(o => o.id === it.skill)[0], r = bigRange(b, u, s, heroOf(b)); dmg = [r.min, r.max] }
    return { kind: it.kind, sign: INTENT_SIGN[it.kind], text: off ? "Kommt aus dem Tritt. Was angekündigt war, fällt aus." : it.text, fixed: !["nah", "fern", "sprung", "naehern", "suchen"].includes(it.kind), broken: off, cells: off ? [] : it.cells || [], dmg, chance: off ? 0 : it.cells ? 100 : it.chance || 0, shots: it.shots || 1, target: it.target || 0, loot: it.loot === true }
}
// What an enemy can do: damage against you as you stand now, without cover. Bosses show only what belongs to the current phase
function skillsView(b, u) {
    const one = foe(u.kind), h = heroOf(b), order = one.phases ? one.phases[u.mem.phase].order : null, at = n => n === 1 ? "auf 1 Feld" : "bis " + n + " Felder"
    const plain = s => s.kind === "nah" || s.kind === "fern" || s.kind === "sprung", called = s => order.indexOf(s.id) >= 0 || one.skills.some(o => o.then === s.id && order.indexOf(o.id) >= 0)
    return (one.skills || []).filter(s => !order || plain(s) || called(s)).map(s => {
        const r = s.dmg ? bigRange(b, u, s, h) : null, facts = r ? [(s.shots > 1 ? s.shots + " × " : "") + (r.min === r.max ? String(r.min) : r.min + " bis " + r.max) + " Schaden"] : []
        if (s.kind === "nah") facts.push(at(s.range))
        else if (s.kind === "fern") facts.push(at(s.range) + (s.best < s.range ? ", am besten " + at(s.best) : ""))
        else if (s.kind === "sprung") facts.push("springt " + at(s.reach))
        else if (s.kind === "gross") facts.push("angekündigt, trifft jedes markierte Feld")
        else if (s.kind === "zuenden") facts.push("angekündigt, trifft alles daneben")
        else if (s.kind === "heilen") facts.push("heilt andere um " + Math.round(s.part * 100) + " %")
        else if (s.kind === "staerken") facts.push("andere schlagen danach härter zu")
        else if (s.kind === "panzern") facts.push("nimmt danach weniger Schaden")
        else if (s.kind === "versetzen") facts.push("steht danach anderswo")
        else if (s.kind === "rufen") { const who = []; for (const id of s.who) if (who.indexOf(foe(id).name) < 0) who.push(foe(id).name); facts.push("ruft herbei: " + who.join(" oder ")) }
        const more = Object.keys(s.fx || {}).map(id => statusOf(id).name)
        if (more.length) facts.push("dazu " + more.join(" und "))
        if (s.push) facts.push("stösst weg")
        if (s.pull) facts.push("zieht heran")
        return { id: s.id, name: s.name, sign: INTENT_SIGN[s.kind], dmg: r ? [r.min, r.max] : null, text: facts.join(", ") }
    })
}
const LASTING = { id: "phasen", name: "Endgegner", text: "Wechselt je Runde höchstens einmal die Phase und fällt nicht in derselben Runde." }
// full: also the attacks, for the reference card
export function unitView(b, uid, full) {
    const u = uid === 1 ? heroOf(b) : unitOf(b, uid)         // you still exist even when you are down
    if (!u) return null
    const hero = uid === 1, one = hero ? null : foe(u.kind), guard = Math.round(reduction(armorOf(b, u, 0), hero ? b.lv : heroOf(b).lv) * 100), weak = [], strong = []
    for (const key of Object.keys(TYPE_NAME)) { const v = u.res[key] || 0; if (v < 0) weak.push({ id: key, name: TYPE_NAME[key], value: v }); else if (v > 0) strong.push({ id: key, name: TYPE_NAME[key], value: Math.min(75, v) }) }
    return {
        uid, kind: u.kind, side: u.side, x: u.x, y: u.y, name: hero ? "Du" : one.name, title: hero ? "Du" : one.name + (u.elite.length ? ", " + u.elite.map(id => eliteTrait(id).name).join(" und ") : ""), lv: u.lv, family: hero ? "" : FAMILY_NAME[one.fam], boss: isBossUnit(u),
        phase: isBossUnit(u) ? { n: u.mem.phase + 1, of: one.phases.length } : null, text: hero ? "" : one.text, hp: u.hp, hpMax: u.hpMax, ap: u.ap, apMax: u.apMax, guard, ausw: Math.round(evadeOf(b, u)), weak, strong, duck: u.duck, hidden: u.hidden,
        elite: u.elite.map(id => ({ id, name: eliteTrait(id).name, text: eliteTrait(id).text })), traits: (hero || !one.traits ? [] : one.traits.map(id => ({ id, name: TRAITS_FOE[id].name, text: TRAITS_FOE[id].text }))).concat(isBossUnit(u) ? [LASTING] : []), states: states(u), intent: hero ? null : intentView(b, u), skills: full && !hero ? skillsView(b, u) : []
    }
}
// Announced tiles: [{ x, y, uids, dmg: [from, to] for you }]
export function marksOf(b) {
    const map = markMap(b), h = heroOf(b), range = {}
    return Object.keys(map).map(key => {
        const c = cellAt(Number(key)), dmg = [0, 0]
        for (const u of map[key]) { if (!range[u.uid]) range[u.uid] = bigRange(b, u, foe(u.kind).skills.filter(o => o.id === u.intent.skill)[0], h); dmg[0] += range[u.uid].min; dmg[1] += range[u.uid].max }
        return { x: c.x, y: c.y, uids: map[key].map(u => u.uid), dmg }
    })
}
// Chance in percent that any enemy discovers you in this round. at: tile you then stand on
export function spotView(b, at) {
    if (raging(b)) return 100
    const g = gridOf(b)
    let hidden = 1
    for (const u of foesOf(b)) if (!u.status.koeder) hidden *= 1 - spotChance(b, g, u, at) / 100
    return Math.round((1 - hidden) * 100)
}
export function weaponView(b, slot) {
    const w = b.kit.weapons[slot], s = statsOf(b, slot)
    return { slot, name: w ? w.name : "Fäuste", short: !w ? "Fäuste" : w.name.indexOf(weapon(w.base).name) === 0 ? weapon(w.base).name : w.name, base: w ? w.base : null, active: slot === b.kit.active, close: s.close, min: Math.round(s.min), max: Math.round(s.max), shots: s.shots, ap: attackCost(b, slot, 0), range: s.range, best: s.best, acc: Math.round(s.acc), rounds: w ? w.rounds : 0, mag: s.mag, use: s.use, reserve: w && s.mag ? b.kit.ammo[s.ammo] || 0 : 0, ammo: w && s.mag ? ammoOf(s.ammo).name : "", ammoId: w && s.mag ? s.ammo : null, broken: !!s.broken, over: !!b.kit.used.over }
}
export function goalView(b) {
    const foes = foesOf(b).length, more = b.wait.length
    const ward = b.goal.ward
    if (ward) { const left = Math.max(0, b.goal.rounds - b.round + 1); return { kind: "halten", left, ward: { x: ward.x, y: ward.y, name: wardOf(ward.id).name, left: ward.left, of: ward.of }, text: (left === 1 ? "Nur noch diese Runde, " : "Noch " + left + " Runden, ") + wardOf(ward.id).name + " " + ward.left + " von " + ward.of + " heil." } }
    if (b.goal.kind === "halten") { const left = Math.max(0, b.goal.rounds - b.round + 1); return { kind: "halten", left, text: left === 1 ? "Halte noch diese eine Runde durch." : "Halte noch " + left + " Runden durch." } }
    if (b.goal.kind === "boss") { const boss = foesOf(b).filter(isBossUnit)[0]; return { kind: "boss", left: boss ? 1 : 0, text: boss ? "Besiege " + foe(boss.kind).forms[1] + "." : "Besiege alle Gegner." } }
    return { kind: "alle", left: foes + more, text: !foes && more ? "Die zweite Welle kommt." : foes === 1 && !more ? "Noch ein Gegner." : "Noch " + foes + " Gegner" + (more ? b.goal.waves ? ", die zweite Welle kommt noch." : ", weitere unterwegs." : ".") }
}
// Everything for the fight page at once
export function battleView(b) {
    const h = heroOf(b), k = b.kit, land = GROUNDS[b.ground], reload = reloadView(b), duck = duckView(b), flee = fleeView(b)
    return {
        round: b.round, turn: b.turn, result: b.result, here: hereView(b), ground: b.ground, groundName: land.name, group: land.group, goal: goalView(b), alarm: raging(b) ? "Der Ton macht deine Gegner mit jeder Runde stärker." : lateRound(b) >= RAGE.warn ? "Der Ton wird lauter. Bring es zu Ende." : b.goal.ward && b.round < 3 ? "Jeder zweite Gegner will " + wardOf(b.goal.ward.id).to + ". Wer dich neben sich hat, lässt davon ab und kämpft." : "",
        hero: Object.assign(unitView(b, 1), { free: freeSteps(b), moved: b.moved, spot: h.hidden ? spotView(b) : 0, money: k.money }),
        units: b.units.filter(u => u.uid !== 1).map(u => ({ uid: u.uid, kind: u.kind, side: u.side, x: u.x, y: u.y, name: foe(u.kind).name, hp: u.hp, hpMax: u.hpMax, lv: u.lv, elite: u.elite.length > 0, boss: isBossUnit(u), duck: u.duck, states: states(u), intent: intentView(b, u) })),
        objects: b.objects.map(o => ({ id: o.id, kind: o.kind, x: o.x, y: o.y, cover: objectOf(o.kind).cover, name: isWard(b, o) ? wardOf(b.goal.ward.id).name : objectOf(o.kind).name, art: o.kind + "-" + land.group })), zones: b.zones.map(z => ({ kind: z.kind, x: z.x, y: z.y, left: z.left, name: zoneOf(z.kind).name })), marks: marksOf(b),
        weapons: HANDS.map(slot => Object.assign(weaponView(b, slot), { swap: swapView(b, slot) })), weapon: weaponView(b, k.active), reload, duck, flee,
        belt: k.belt.map((one, at) => { const v = useOptions(b, at, true); return { at, id: v.id, name: v.name, n: v.n, ap: v.ap, aim: v.aim, text: v.text, reason: v.reason } }),
        abilities: k.abilities.map(one => { const v = abilityOptions(b, one.id, true); return { id: v.id, name: v.name, sign: "kann-" + v.id, ap: v.ap, aim: v.aim, text: v.text, wait: v.wait, uses: v.uses, money: v.money, reason: v.reason || (v.aim === "gegner" && v.targets.length && v.targets.every(t => t.reason) ? v.targets[0].reason : "") } }),
        log: b.log
    }
}

export { ABILITIES, HIT, OBJECT }

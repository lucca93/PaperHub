// Checks a saved fight for shape and limits. Returns "" or the reason. kampf.mjs checkBattle calls this and then computes the view once.
// Everything that gets through here can be processed by actions, views and the enemy turn without stumbling or looping endlessly.

import { ABILITY, FIELD } from "./balance/kampf.mjs"
import { LEGEND, MOD_FX, TRAIT, UNIQUE } from "./balance/gegenstand.mjs"
import { OBJECTS, STATUS, ZONES, wardOf } from "./data/faehigkeiten.mjs"
import { USES } from "./data/ausruestung.mjs"
import { AMMO, weapon } from "./data/waffen.mjs"
import { ALLIES, eliteTrait, foe } from "./data/gegner.mjs"
import { RULES } from "./data/talente.mjs"
import { GROUNDS } from "./kampfkarte.mjs"

const HANDS = ["prim", "sek", "nah"], TYPES = ["wucht", "energie", "feuer", "gift", "strahl", "strahlung"], INTENTS = ["nah", "fern", "gross", "sprung", "heilen", "rufen", "staerken", "panzern", "versetzen", "zuenden", "naehern", "suchen", "koeder", "zielen"]
const ids = list => { const out = {}; for (const one of list) out[one.id] = true; return out }
const STATUS_IDS = ids(STATUS), ZONE_IDS = ids(ZONES), OBJECT_IDS = ids(OBJECTS), USE_IDS = ids(USES), AMMO_IDS = ids(AMMO)
const has = (table, id) => typeof id === "string" && Object.prototype.hasOwnProperty.call(table, id)
const isObject = v => !!v && typeof v === "object" && !Array.isArray(v)
const isNumber = (v, lo, hi) => typeof v === "number" && v >= lo && v <= hi           // NaN and infinity fail
const isWhole = (v, lo, hi) => isNumber(v, lo, hi) && Math.floor(v) === v
const isCell = c => isObject(c) && isWhole(c.x, 0, FIELD - 1) && isWhole(c.y, 0, FIELD - 1)
const isCells = (list, most) => Array.isArray(list) && list.length <= most && list.every(isCell)
const isNumbers = v => isObject(v) && Object.keys(v).every(key => isNumber(v[key], -1e6, 1e6))
const isFlag = v => typeof v === "boolean"
const isText = v => typeof v === "string" && v.length < 400
const known = id => typeof id === "string" && /^[a-z_]+$/.test(id) && !!foe(id) && foe(id).id === id
const isElite = list => Array.isArray(list) && list.length <= 12 && list.every(id => typeof id === "string" && /^[a-z]+$/.test(id) && !!eliteTrait(id) && eliteTrait(id).id === id)
// Flags: numbers, switches and lists of ids
const isNotes = v => isObject(v) && Object.keys(v).every(key => isFlag(v[key]) || isNumber(v[key], -1e6, 1e6) || (Array.isArray(v[key]) && v[key].length < 200 && v[key].every(n => isWhole(n, 0, 1e6))))

function wrongStats(s) {
    if (!isObject(s) || !isText(s.name)) return true
    for (const key of ["min", "max", "critd"]) if (!isNumber(s[key], 0, 1e6)) return true
    for (const key of ["acc", "crit", "near", "covpen", "pierce", "sparen", "lebens", "dur", "durMax"]) if (!isNumber(s[key], -1e4, 1e4)) return true
    if (s.max < s.min || !isWhole(s.shots, 1, 60) || !isWhole(s.use, 0, 100) || !isWhole(s.ap, 0, 30) || !isWhole(s.range, 1, 20) || !isWhole(s.best, 0, 20) || !isWhole(s.mag, 0, 1000) || !isWhole(s.reload, 0, 30)) return true
    if (!isFlag(s.close) || !isFlag(s.sure) || !TYPES.includes(s.dtype) || !isNumbers(s.chances) || !isNumbers(s.versus)) return true
    if ((s.mag > 0 && !has(AMMO_IDS, s.ammo)) || (s.trait && !has(TRAIT, s.trait)) || (s.leg && !has(LEGEND, s.leg)) || (s.uqfx && !has(UNIQUE, s.uqfx))) return true
    return !Array.isArray(s.fx) || s.fx.length > 12 || !s.fx.every(one => isObject(one) && has(MOD_FX, one.id) && Object.keys(MOD_FX[one.id]).every(key => key === "grow" || key === "shrink" || isNumber(one[key], -1e4, 1e4)) && (one.radius === undefined || isWhole(one.radius, 0, 4)))
}
function wrongKit(k) {
    if (!isObject(k) || !isNumbers(k.stats) || !isObject(k.weapons) || !isObject(k.ammo) || !isObject(k.fx) || !isObject(k.rules)) return "Ausrüstung unvollständig"
    if (!HANDS.includes(k.active)) return "Unbekannter Waffenplatz"
    for (const id of Object.keys(k.ammo)) if (!has(AMMO_IDS, id) || !isWhole(k.ammo[id], 0, 1e7)) return "Munition stimmt nicht"
    for (const slot of HANDS) {
        const w = k.weapons[slot]
        if (w === null) continue
        if (!isObject(w) || !isText(w.name) || !weapon(w.base) || wrongStats(w.stats) || (w.fresh !== null && wrongStats(w.fresh)) || !isWhole(w.rounds, 0, 1000)) return "Waffe unvollständig"
        for (const key of ["fired", "extra", "repair"]) if (!isNumber(w[key], 0, 1e5)) return "Waffe unvollständig"
        if (w.stats.mag > 0 && !has(k.ammo, w.stats.ammo)) return "Munition stimmt nicht"
    }
    if (!Array.isArray(k.belt) || k.belt.length > 8 || !k.belt.every(one => one === null || (isObject(one) && has(USE_IDS, one.id) && isWhole(one.n, 1, 99)))) return "Gürtel stimmt nicht"
    if (!Array.isArray(k.abilities) || k.abilities.length > 40 || !k.abilities.every(one => isObject(one) && has(ABILITY, one.id) && isWhole(one.wait, 0, 99) && isWhole(one.uses, -1, 99))) return "Unbekannte Fähigkeit"
    for (const id of Object.keys(k.fx)) if (k.fx[id] !== true) return "Unbekannte Wirkung"
    for (const id of Object.keys(k.rules)) if (!has(RULES, id) || !isNumbers(k.rules[id])) return "Unbekannte Regel"
    for (const key of ["money", "paid", "hits", "debt", "dose", "regen", "way", "rad"]) if (!isNumber(k[key], 0, 1e9)) return "Merker der Ausrüstung stimmen nicht"
    if (!isWhole(k.debt, 0, 99)) return "Merker der Ausrüstung stimmen nicht"            // is taken off the action points, and those are whole numbers
    if (!isNotes(k.used) || !isNotes(k.turn) || !isNumbers(k.spent) || !Object.keys(k.spent).every(id => has(USE_IDS, id))) return "Merker der Ausrüstung stimmen nicht"
    if ((k.used.door !== undefined && !Array.isArray(k.used.door)) || (k.turn.answered !== undefined && !Array.isArray(k.turn.answered))) return "Merker der Ausrüstung stimmen nicht"
    if (k.ready !== null && !(isObject(k.ready) && HANDS.includes(k.ready.slot) && isWhole(k.ready.shots, 0, 9) && isObject(k.ready.mode) && isNumber(k.ready.mode.acc, -100, 100))) return "Feuerbereitschaft stimmt nicht"
    return ""
}
function wrongIntent(u) {
    const it = u.intent
    if (it === null) return false
    if (!isObject(it) || !INTENTS.includes(it.kind) || !isText(it.text)) return true
    const skill = it.skill === undefined ? null : foe(u.kind).skills && foe(u.kind).skills.filter(s => s.id === it.skill)[0]
    if (it.skill !== undefined && !skill) return true
    if (["gross", "zuenden", "zielen", "rufen", "staerken", "heilen", "panzern", "versetzen"].includes(it.kind) && (!skill || (it.kind !== "zielen" && skill.kind !== it.kind))) return true
    if ((it.kind === "gross" || it.kind === "zuenden") && !it.cells) return true
    if ((it.kind === "gross" && !isCell(it.aim)) || (it.cells !== undefined && !isCells(it.cells, 81)) || (it.at !== undefined && !isCell(it.at))) return true
    return (it.dmg !== undefined && !(Array.isArray(it.dmg) && it.dmg.length === 2 && it.dmg.every(n => isNumber(n, 0, 1e7)))) || (it.chance !== undefined && !isNumber(it.chance, 0, 100)) || (it.shots !== undefined && !isWhole(it.shots, 1, 60)) || (it.target !== undefined && !isWhole(it.target, 0, 1e6))
}
function wrongUnit(u, first) {
    if (!isObject(u) || !isWhole(u.uid, 1, 1e6) || !isCell(u) || (u.side !== 0 && u.side !== 1)) return true
    if (first ? u.uid !== 1 || u.kind !== "held" || u.side !== 0 : !known(u.kind) || has(ALLIES, u.kind) !== (u.side === 0)) return true
    if (!isWhole(u.hpMax, 1, 1e8) || !isWhole(u.hp, first ? 0 : 1, u.hpMax) || !isWhole(u.ap, 0, 99) || !isWhole(u.apMax, 0, 60) || !isNumber(u.armor, 0, 1e6) || !isNumber(u.ausw, -200, 200) || !isWhole(u.lv, 1, 999)) return true
    if (!isNumbers(u.res) || !isNumbers(u.status) || !Object.keys(u.status).every(id => has(STATUS_IDS, id) && u.status[id] > 0) || !isElite(u.elite) || !isFlag(u.duck) || !isFlag(u.hidden) || !isObject(u.mem)) return true
    if (first) return u.intent !== null
    const m = u.mem
    if (wrongIntent(u)) return true
    if (u.side === 0) return !isWhole(m.left, 0, 999) || !isNumbers(m.gun) || !["dmg", "acc", "range", "best", "ap"].every(key => isNumber(m.gun[key], 0, 1e6)) || !isWhole(m.gun.shots, 1, 20)
    if (!isNumbers(m.cd) || !isNumber(m.pow, 0, 1e6)) return true
    for (const key of ["more", "calls", "caller", "parity", "ruest", "changed", "dazed", "chilled"]) if (m[key] !== undefined && !isNumber(m[key], 0, 1e6)) return true
    const phases = foe(u.kind).phases
    return !!foe(u.kind).boss && (!isWhole(m.phase, 0, phases.length - 1) || !isWhole(m.step, 0, phases[m.phase].order.length - 1) || (!!m.next && !foe(u.kind).skills.some(s => s.id === m.next)))
}
const isBlast = z => isObject(z) && isWhole(z.radius, 0, 4) && isNumber(z.lo, 0, 1e6) && isNumber(z.hi, z.lo, 1e6) && TYPES.includes(z.dtype) && isWhole(z.lv, 1, 999)
const isComing = w => isObject(w) && known(w.id) && !has(ALLIES, w.id) && isWhole(w.lv, 1, 999) && isWhole(w.round, 0, 999) && (w.elite === null || w.elite === true || isElite([].concat(w.elite)))
const isFallen = f => isObject(f) && known(f.id) && isWhole(f.lv, 1, 999) && isElite(f.elite) && ["besiegt", "geflohen", "bestochen", "entkommen"].includes(f.how) && ["held", "andere", "umgebung"].includes(f.by)

export function brokenBattle(b) {
    if (!isObject(b)) return "Kein Kampf"
    if (!isWhole(b.rng, 0, 4294967296) || !isWhole(b.round, 1, 999) || !isWhole(b.next, 2, 1e6) || !isWhole(b.lv, 1, 999) || !isWhole(b.sight, 1, 9) || !isWhole(b.moved, 0, 999) || !isWhole(b.actor, 0, 1e6)) return "Zahlen des Kampfs stimmen nicht"
    if (b.result === null ? b.turn !== "held" && b.turn !== "gegner" : b.turn !== "ende" || !["sieg", "niederlage", "flucht"].includes(b.result)) return "Unklar, wer an der Reihe ist"
    if (!has(GROUNDS, b.ground) || !isText(b.region) || !isText(b.plan)) return "Unbekanntes Gelände"
    if (!isObject(b.goal) || !["alle", "boss", "halten"].includes(b.goal.kind) || !isWhole(b.goal.rounds, 0, 99) || (b.goal.ward !== undefined && !(isCell(b.goal.ward) && wardOf(b.goal.ward.id) && isWhole(b.goal.ward.of, 1, 99) && isWhole(b.goal.ward.left, 0, b.goal.ward.of)))) return "Unbekanntes Ziel"
    if (!isObject(b.hard) || !isNumber(b.hard.hp, 0.01, 100) || !isNumber(b.hard.dmg, 0.01, 100)) return "Schwierigkeit fehlt"
    const taken = {}, uids = {}, spotted = (c, list) => { const i = c.y * FIELD + c.x, was = has(list, "" + i); list["" + i] = true; return was }
    if (!Array.isArray(b.objects) || b.objects.length > FIELD * FIELD || !b.objects.every(o => isCell(o) && has(OBJECT_IDS, o.kind) && isWhole(o.id, 1, 1e6) && isNumber(o.hp, -1e6, 1e8) && !spotted(o, taken))) return "Hindernisse stimmen nicht"
    if (!Array.isArray(b.zones) || b.zones.length > FIELD * FIELD * 7 || !b.zones.every(z => isCell(z) && has(ZONE_IDS, z.kind) && isWhole(z.left, -1, 999) && (z.kind !== "mine" || isBlast(z.blast)))) return "Felder stimmen nicht"
    if (!Array.isArray(b.units) || !b.units.length || b.units.length > 40) return "Einheiten fehlen"
    for (let i = 0; i < b.units.length; i++) {
        const u = b.units[i]
        if (wrongUnit(u, i === 0)) return "Eine Einheit ist unvollständig"
        if (has(uids, "" + u.uid) || spotted(u, taken) || (i > 0 && u.uid >= b.next)) return "Zwei Einheiten am selben Ort"
        uids["" + u.uid] = true
    }
    const kit = wrongKit(b.kit)
    if (kit) return kit
    if (b.result === null && b.units[0].hp < 1) return "Die Spielfigur steht nicht mehr"
    if (b.result === null && !b.units.some(u => u.side === 1) && !(Array.isArray(b.wait) && b.wait.length)) return "Es ist niemand mehr da"
    if (!Array.isArray(b.queue) || b.queue.length > 60 || !b.queue.every(n => isWhole(n, 1, 1e6))) return "Reihenfolge stimmt nicht"
    if (!isCells(b.trail, 999) || (b.seen !== null && !isCell(b.seen))) return "Weg stimmt nicht"
    if (!Array.isArray(b.wait) || b.wait.length > 99 || !b.wait.every(isComing) || !Array.isArray(b.fallen) || b.fallen.length > 999 || !b.fallen.every(isFallen)) return "Gegnerliste stimmt nicht"
    if (!Array.isArray(b.log) || b.log.length > 99 || !b.log.every(isText)) return "Meldungen stimmen nicht"
    return ""
}

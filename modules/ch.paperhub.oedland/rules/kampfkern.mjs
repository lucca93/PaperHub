// Shared combat math for the player character, allies and enemies. kampf.mjs (actions, views) and gegnerzug.mjs build on it.
// Principle: reckon() computes a single hit roll completely. Preview and execution both take exactly this result.
// All functions here modify a draft b of the fight, never the caller's state.

import { chance as lucky, clamp, roll, weighted, whole } from "./kern.mjs"
import { GROW, grow, reduction } from "./balance/grund.mjs"
import { ABILITY, BLAST, ELITE, FADE, FAMILY, FOE, HIT, HURT, OBJECT, RAGE, SET_FX, SHOCK_AP, STEALTH, TURNS, ZONE } from "./balance/kampf.mjs"
import { LEGEND, TRAIT, UNIQUE } from "./balance/gegenstand.mjs"
import { ELITES, eliteTrait, fallOf, foe, skillOf } from "./data/gegner.mjs"
import { objectOf } from "./data/faehigkeiten.mjs"
import { cellOf, coverOf, foeStart, gap, gridOf, inside, isFree, sight, smoky } from "./kampfkarte.mjs"

// ---- Draft

// Own copy to modify. Values that never change during the fight (character values, weapon values, rules) stay shared: in Qt every copy costs time.
const SHARED = { stats: true, fx: true, rules: true }
function clone(v) {
    if (v === null || typeof v !== "object") return v
    if (Array.isArray(v)) { const list = []; for (let i = 0; i < v.length; i++) list.push(clone(v[i])); return list }
    const out = {}
    for (const key of Object.keys(v)) if (v[key] !== undefined) out[key] = clone(v[key])
    return out
}
export function sketch(battle) {
    const b = {}, kit = {}, weapons = {}, from = battle.kit
    for (const key of Object.keys(battle)) b[key] = key === "kit" ? kit : clone(battle[key])
    for (const key of Object.keys(from)) kit[key] = SHARED[key] ? from[key] : key === "weapons" ? weapons : clone(from[key])
    for (const slot of Object.keys(from.weapons)) weapons[slot] = from.weapons[slot] ? Object.assign({}, from.weapons[slot]) : null
    return b
}

// ---- Units and names

export const heroOf = b => b.units[0]
export const unitOf = (b, uid) => { for (const u of b.units) if (u.uid === uid && u.hp > 0) return u; return null }
export const foesOf = b => b.units.filter(u => u.side === 1 && u.hp > 0)
export const friendsOf = b => b.units.filter(u => u.side === 0 && u.hp > 0)
export const famOf = u => u.uid === 1 ? "mensch" : foe(u.kind).fam
export const isBossUnit = u => u.side === 1 && !!foe(u.kind).boss
const traitsOf = u => u.uid === 1 ? [] : foe(u.kind).traits || []
export const has = (u, trait) => traitsOf(u).includes(trait)
export const nom = u => u.uid === 1 ? "Du" : foe(u.kind).forms[0]
export const akk = u => u.uid === 1 ? "dich" : foe(u.kind).forms[1]
export const dat = u => u.uid === 1 ? "dir" : foe(u.kind).forms[2]
const listed = words => words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " und " + words[words.length - 1]
export const upper = text => text.charAt(0).toUpperCase() + text.slice(1)

// Message: { kind, text, by, to: [ids], cells: [{ x, y }], dmg, … }
export function say(out, kind, text, more) {
    const item = Object.assign({ kind, text, by: 0, to: [], cells: [], dmg: 0 }, more || null)
    out.push(item)
    return item
}
const spot = u => ({ x: u.x, y: u.y })

// ---- Creating enemies

export function eliteList(d, id, wish, count) {
    const one = foe(id)
    if (!wish) return []
    if (typeof wish === "string") return eliteTrait(wish) ? [wish] : []
    if (Array.isArray(wish)) return wish.filter(e => eliteTrait(e))
    const pool = ELITES.filter(e => !(e.not && e.not.includes(one.fam)) && !(one.boss && (e.id === "verhuellt" || e.id === "zaeh"))), out = []
    for (let i = 0; i < (count || 1); i++) { const e = weighted(d, pool.filter(p => !out.includes(p.id)), () => 1); if (e) out.push(e.id) }
    return out
}
// Additional factor per level on health and damage, linear between the sample points of FOE.curve
export function curveAt(lv) {
    const list = FOE.curve
    let i = 1
    while (i < list.length - 1 && lv > list[i].lv) i++
    const a = list[i - 1], c = list[i], t = clamp((lv - a.lv) / (c.lv - a.lv), 0, 1)
    return { hp: a.hp + (c.hp - a.hp) * t, dmg: a.dmg + (c.dmg - a.dmg) * t }
}
export function makeFoe(b, wish, at, hero) {
    const one = foe(wish.id), elite = eliteList(b, wish.id, wish.elite), is = id => elite.includes(id), res = {}, lv = Math.max(1, wish.lv || b.lv), tune = curveAt(lv), rise = one.boss ? 1 + FOE.boss.grow * Math.max(0, lv - FOE.boss.from) : 1
    for (const key of ["wucht", "energie", "feuer", "gift", "strahl"]) { const v = (FAMILY[one.fam][key] || 0) + (one.res[key] || 0) + (key === "feuer" && is("glut") ? ELITE.glutRes : 0); if (v) res[key] = v }
    const life = one.hp * tune.hp * grow(GROW.enemyHp, lv) * b.hard.hp * (elite.length ? FOE.elite.hp : 1) * (is("zaeh") ? ELITE.zaeh : 1) * (wish.extra ? FOE.summoned : 1) * (one.boss ? FOE.boss.hp * rise : 1)
    const pow = tune.dmg * grow(GROW.enemyDmg, lv) * b.hard.dmg * (elite.length ? FOE.elite.dmg : 1) * (is("rasend") ? ELITE.rasend.dmg : 1) * (one.boss ? FOE.boss.dmg * rise : 1)
    const ap = one.ap + (is("rasend") ? ELITE.rasend.ap : 0), hp = Math.max(1, Math.round(life))
    const mem = { cd: {}, pow: Math.round(pow * 1000) / 1000, still: true }
    if (is("verhuellt")) mem.veil = true
    if (wish.extra) mem.extra = true
    if (one.boss) { mem.phase = 0; mem.step = 0 }
    return {
        uid: b.next++, kind: one.id, side: 1, x: at.x, y: at.y, hp, hpMax: hp, ap, apMax: ap, armor: Math.round(one.armor * grow(GROW.enemyArmor, lv) * (is("gepanzert") ? ELITE.gepanzert : 1) + (is("gepanzert") ? ELITE.gepanzertPlus * grow(GROW.enemyArmor, lv) : 0)),
        ausw: one.ausw + (is("huschend") ? ELITE.huschend : 0), res, lv, elite, status: {}, duck: false, hidden: false, intent: null, mem
    }
}
// Further enemies arrive from the top edge or next to someone
export function arrive(b, wish, near, out, text) {
    const g = gridOf(b), hero = heroOf(b)
    let at = null
    if (near) { const free = []; for (let y = near.y - 2; y <= near.y + 2; y++) for (let x = near.x - 2; x <= near.x + 2; x++) if (isFree(g, x, y) && gap({ x, y }, hero) >= 2) free.push({ x, y }); at = weighted(b, free, c => 4 - gap(c, near)) }
    if (!at) at = foeStart(b, g, hero, 0, 3, false)
    if (!at) return null
    const u = makeFoe(b, wish, at, hero)
    b.units.push(u)
    say(out, "ruf", text || upper(foe(u.kind).forms[0]) + " kommt dazu.", { by: near ? near.uid : 0, to: [u.uid], cells: [spot(u)] })
    return u
}

// ---- Values of the moment

// Round as it counts for escalation. Fights against bosses may last longer.
export const lateRound = b => b.round - (b.goal.kind === "boss" ? RAGE.boss : 0)
export const raging = b => lateRound(b) >= RAGE.from

export function evadeOf(b, u) {
    let v = u.ausw - (u.status.zorn ? HURT.zornEvade : 0)
    if (u.uid === 1) {
        const k = b.kit
        if (k.turn.calm) v += LEGEND.ruhepuls.ausw * k.turn.calm
        if (k.rules.wachsam && b.round === 1) v += k.rules.wachsam.ausw
    } else if (has(u, "netz") && u.mem.still) v += FOE.net
    return v
}
export function armorOf(b, u, pierce) {
    let v = u.armor
    if (u.uid === 1) { if (b.kit.fx.standfest && !b.moved) v *= 1 + LEGEND.standfest.armorp / 100 } else if (u.mem.ruest) v *= 1 - TRAIT.ruest.armor / 100 * u.mem.ruest
    return Math.max(0, v * (1 - (pierce || 0) / 100))
}
// Share of the damage that reaches the target. how: { dtype, lv, pierce, ranged, dist, cover, area, by, plain }
export function taken(b, to, how) {
    let f = 1 - (how.plain ? 0 : reduction(armorOf(b, to, how.pierce), how.lv || b.lv))
    f *= 1 - clamp(to.res[how.dtype === "strahlung" ? "strahl" : how.dtype] || 0, -HURT.resMax, HURT.resMax) / 100
    if (to.status.eisen) f *= HURT.eisen
    if (to.uid === 1) {
        const k = b.kit, u = k.used
        if (k.fx.bollwerk && (how.cover > 0 || to.duck)) f *= SET_FX.bollwerk
        if (k.turn.guard) f *= 1 - k.turn.guard / 100
        if (k.fx.zweithaut && !u.skin && !how.plain) f *= LEGEND.zweithaut.part
        if (k.fx.tuer && how.by && !(u.door || []).includes(how.by)) f *= UNIQUE.tuer.part
    } else if (to.side === 1) {
        if (to.mem.veil) f *= ELITE.verhuellt
        if (how.ranged && how.dist >= FOE.shield.from && has(to, "schild")) f *= FOE.shield.part
        if (how.area && has(to, "schwarm")) f *= FOE.swarmArea
    }
    return f
}
// Strength of an enemy right now: fury, frenzy, leader, late in the fight
export function mightOf(b, u) {
    let f = 1 + (u.mem.more || 0) / 100
    if (u.status.zorn) f *= HURT.zorn
    if (raging(b)) f *= 1 + RAGE.dmg * (lateRound(b) - RAGE.from + 1)
    if (has(u, "rausch") && u.hp < u.hpMax * FOE.rushBelow) f *= FOE.rush
    if (has(u, "schwarm")) f *= FOE.swarm + (1 - FOE.swarm) * u.hp / u.hpMax
    for (const other of b.units) if (other.side === 1 && other.uid !== u.uid && other.hp > 0 && other.elite.includes("anfuehrend")) { f *= ELITE.anfuehrend; break }
    return f
}

// ---- Attack descriptions. Everything an attack brings with it before a target is fixed.

const FISTS = { name: "Fäuste", cls: "nah", min: 0, max: 0, shots: 1, use: 0, ap: 2, acc: 84, crit: 5, critd: 50, range: 1, best: 1, near: 0, covpen: 0, pierce: 0, mag: 0, reload: 0, wear: 0, sparen: 0, lebens: 0, chances: {}, versus: {}, dtype: "wucht", ammo: null, trait: null, fx: [], leg: null, uqfx: null, close: true, sure: false }
export function statsOf(b, slot) {
    const w = b.kit.weapons[slot]
    if (w) return w.stats
    return Object.assign({}, FISTS, { min: HURT.fists * 0.8 * grow(GROW.weapon, heroOf(b).lv), max: HURT.fists * 1.2 * grow(GROW.weapon, heroOf(b).lv) })
}
export const fxOf = (s, id) => { for (const one of s.fx) if (one.id === id) return one; return null }
// mode: { id, acc, crit, mult, cover, times, push, stun, sure, forced }
export function heroAttack(b, slot, mode) {
    const s = statsOf(b, slot), m = mode || {}, w = b.kit.weapons[slot]
    return {
        last: !!w && s.mag > 0 && w.rounds <= s.use * (m.times || 1),      // empties the magazine
        hero: true, slot, stats: s, mode: m, melee: s.close, lo: s.min, hi: s.max, acc: s.acc + (m.acc || 0), crit: s.crit + (m.crit || 0), critd: s.critd, range: s.range, best: s.best, near: s.near, covpen: s.covpen, cover: m.cover === undefined ? 1 : m.cover,
        pierce: s.pierce, dtype: s.dtype, shots: s.shots * (m.times || 1), lv: heroOf(b).lv, mult: m.mult || 1, sure: s.sure || !!m.sure, never: s.sure, forced: !!m.forced, fx: null
    }
}
export function foeAttack(b, u, s) {
    const base = s.dmg * u.mem.pow * mightOf(b, u)
    return {
        hero: false, skill: s, melee: s.kind !== "fern", lo: base * (1 - FOE.spread), hi: base * (1 + FOE.spread), acc: s.acc + Math.min(FOE.accMost, FOE.accLevel * u.lv), crit: s.crit === undefined ? FOE.crit : s.crit, critd: FOE.critd, range: s.range, best: s.best, near: 0, covpen: 0, cover: 1,
        pierce: 0, dtype: s.dtype || "wucht", shots: s.shots || 1, lv: u.lv, mult: 1, sure: false, never: false, forced: false, fx: s.fx || null
    }
}
// Turret and mercenary: values are stored in mem.gun when they are deployed
export function allyAttack(b, u) {
    const w = u.mem.gun
    return { hero: false, skill: null, melee: false, lo: w.dmg * (1 - FOE.spread), hi: w.dmg * (1 + FOE.spread), acc: w.acc, crit: 8, critd: 50, range: w.range, best: w.best, near: 0, covpen: 0, cover: 1, pierce: 0, dtype: "wucht", shots: w.shots, lv: heroOf(b).lv, mult: 1, sure: false, never: false, forced: false, fx: null }
}

// What the player character additionally brings against exactly this target
function heroEdge(b, a, to, dist) {
    const k = b.kit, h = heroOf(b), s = a.stats, used = k.used, e = { dmg: 0, acc: 0, crit: 0, forced: a.forced, sure: a.sure, cover: a.cover }
    const fam = famOf(to), versus = s.versus[fam === "maschine" ? "masch" : fam === "tier" ? "tier" : "mensch"] || 0
    e.dmg += versus
    if (s.trait === "geduld" && !b.moved) { e.acc += TRAIT.geduld.acc; e.dmg += TRAIT.geduld.dmg }
    if (s.trait === "leise" && h.hidden) e.forced = true
    for (const one of s.fx) {
        if (one.id === "aufgelegt" && !b.moved) e.acc += one.acc
        else if (one.id === "nachfuehren" && k.turn.track === to.uid) e.acc += one.acc * Math.min(one.max, k.turn.tracked)
        else if (one.id === "bajonett" && dist <= 1) e.dmg += one.part * 100
    }
    if (s.leg === "henker" && to.hp <= to.hpMax * LEGEND.henker.below) e.dmg += LEGEND.henker.dmg
    else if (s.leg === "wut") e.dmg += LEGEND.wut.dmg * (1 - h.hp / h.hpMax)
    else if (s.leg === "letzte" && a.last) e.dmg += LEGEND.letzte.dmg
    else if (s.leg === "kettenglied") e.dmg += LEGEND.kettenglied.dmg * Math.min(LEGEND.kettenglied.max, used.chain || 0)
    else if (s.leg === "erste" && to.hp === to.hpMax) e.forced = true
    if (s.uqfx === "heimweh") e.dmg += Math.min(UNIQUE.heimweh.max, UNIQUE.heimweh.dmg * k.way)
    else if (s.uqfx === "salz" && to.status.blut) e.dmg += UNIQUE.salz.dmg
    else if (s.uqfx === "choral") e.dmg += UNIQUE.choral.dmg * Math.min(UNIQUE.choral.max, used.choral || 0)
    else if (s.uqfx === "appell") e.dmg += UNIQUE.appell.dmg * Math.min(UNIQUE.appell.max, foesOf(b).length - 1)
    else if (s.uqfx === "sechste" && ((used.shots || 0) + 1) % UNIQUE.sechste.every === 0) { e.forced = true; e.sure = true }
    else if (s.uqfx === "feierabend" && (to.status.schock || to.mem.dazed === b.round - 1)) e.forced = true
    else if (s.uqfx === "winter" && (to.status.frost || to.mem.chilled === b.round - 1)) e.forced = true
    if (k.fx.kolonne && b.zones.some(z => z.kind === "strahlung" && z.x === h.x && z.y === h.y)) e.dmg += UNIQUE.kolonne.dmg
    const r = k.rules
    if (r.standbein && !b.moved && !a.melee) { e.dmg += r.standbein.dmg; e.cover *= r.standbein.cover }
    if (r.hinterhalt && h.hidden) e.dmg += r.hinterhalt.dmg
    if (r.dosis && k.turn.dose) e.dmg += r.dosis.dmg
    if (r.nachsetzen && used.miss) e.acc += r.nachsetzen.acc
    return e
}

const NOTHING = { chance: 0, crit: 0, min: 0, max: 0, cmin: 0, cmax: 0, cover: 0, expect: 0 }
const refuse = (reason, dist) => Object.assign({ reason, dist }, NOTHING)
// The one calculation. from, to units (to can also be an obstacle), a attack description, at another tile of the attacker (preview)
//   → { reason: "" | reason, chance, crit, min, max, cmin, cmax, cover: 0|1|2, dist, expect }     expect: average damage of all shots
export function reckon(b, g, from, to, a, at) {
    const here = at || from, dist = gap(here, to)
    if (dist > a.range) return refuse(a.melee ? "Zu weit weg für diese Waffe." : "Zu weit weg. Die Waffe reicht " + a.range + " Felder.", dist)
    if (dist > b.sight) return refuse("Bei diesem Wetter siehst du nur " + b.sight + " Felder weit.", dist)
    if (!sight(g, here, to)) return refuse(a.melee ? "Dazwischen steht etwas." : "Keine freie Sicht.", dist)
    if (to.object) return { reason: "", chance: a.never ? 100 : HIT.object, crit: 0, min: 0, max: 0, cmin: 0, cmax: 0, cover: 0, dist, expect: 0 }
    const e = a.hero ? heroEdge(b, a, to, dist) : null
    let acc = a.acc + (e ? e.acc : 0) + (dist <= 2 ? a.near : 0) - HIT.perField * Math.max(0, dist - a.best), cover = 0
    if (!a.melee) {
        cover = coverOf(g, to, here)
        if (cover === 0 && to.side === 1 && dist > 1 && b.units.some(u => u.side === 1 && u.uid !== to.uid && u.hp > 0 && has(u, "deckt") && gap(u, to) === 1)) cover = 1
        const wall = cover === 2 ? HIT.full : cover === 1 ? HIT.half : 0
        acc -= wall ? Math.max(0, wall * (to.duck ? HIT.duck : 1) * (e ? e.cover : 1) - a.covpen) : to.duck ? HIT.duckOpen : 0
        if (smoky(g, here, to)) acc -= HIT.smoke
        if (g.bush[cellOf(to.x, to.y)]) acc -= HIT.bush
    } else if (has(from, "rudel")) for (const u of b.units) if (u.side === from.side && u.uid !== from.uid && u.hp > 0 && famOf(u) === "tier" && gap(u, to) === 1) acc += HIT.crowd
    acc -= evadeOf(b, to)
    if (from.status.blind) acc -= HIT.blind
    if (to.status.mark) acc += HIT.mark
    if (from.status.adler) acc += HURT.adlerHit
    if (from.hidden) acc += HIT.hidden
    if (to.uid === 1 && b.kit.rules.auftritt && b.round === 1 && (famOf(from) === "mensch" || famOf(from) === "asche")) acc -= b.kit.rules.auftritt.acc
    const sure = a.sure || (e && e.sure), chance = sure ? 100 : clamp(Math.round(acc), HIT.lo, HIT.hi)
    let crit = a.crit + (e ? e.crit : 0) + (to.status.mark ? HIT.markCrit : 0) + (from.status.adler ? HURT.adlerCrit : 0) + (from.hidden ? HIT.hiddenCrit : 0)
    crit = a.never ? 0 : e && e.forced ? 100 : clamp(Math.round(crit), 0, 95)
    let f = a.mult * (1 + (e ? e.dmg : 0) / 100) * taken(b, to, { dtype: a.dtype, lv: a.lv, pierce: a.pierce, ranged: !a.melee, dist, cover, by: from.uid })
    if (a.hero && from.status.zorn) f *= HURT.zorn
    if (a.hero && from.hidden) f *= HURT.hidden
    if (a.hero && b.kit.used.over) f *= b.kit.used.over
    if (has(from, "ruecken") && !coverOf(g, to, here) && !to.duck) f *= FOE.back
    const min = Math.max(HURT.least, Math.round(a.lo * f)), max = Math.max(min, Math.round(a.hi * f)), c = 1 + a.critd / 100
    const cmin = Math.max(min, Math.round(a.lo * f * c)), cmax = Math.max(cmin, Math.round(a.hi * f * c))
    return { reason: "", chance, crit, min, max, cmin, cmax, cover, dist, expect: a.shots * chance / 100 * ((min + max) / 2 * (1 - crit / 100) + (cmin + cmax) / 2 * crit / 100) }
}
// Probability in percent that an attack defeats the target. Exact for one shot, for several from the average of the hits.
export function killChance(r, a, hp) {
    if (r.reason || r.max <= 0) return 0
    const share = (lo, hi, need) => need <= lo ? 1 : need > hi ? 0 : (hi - need + 1) / (hi - lo + 1), p = r.chance / 100, c = r.crit / 100
    if (a.shots === 1) return Math.round(100 * p * (c * share(r.cmin, r.cmax, hp) + (1 - c) * share(r.min, r.max, hp)))
    let sum = 0, ways = 1
    for (let n = 1; n <= a.shots; n++) {
        ways = ways * (a.shots - n + 1) / n
        const mean = (r.min + r.max) / 2 * (1 - c) + (r.cmin + r.cmax) / 2 * c, wide = (r.max - r.min) / 2 / Math.sqrt(n) + 0.5
        sum += ways * Math.pow(p, n) * Math.pow(1 - p, a.shots - n) * clamp((n * mean - hp) / (2 * n * wide) + 0.5, 0, 1)
    }
    return Math.round(100 * sum)
}

// ---- Damage, healing, death

export function healUp(b, u, n, out, text, kind) {
    const got = Math.min(u.hpMax - u.hp, Math.max(0, Math.round(n)))
    if (got <= 0) return 0
    u.hp += got
    if (out) say(out, kind || "heilung", text + ": +" + got + " Leben.", { to: [u.uid], cells: [spot(u)], heal: got })
    return got
}
export const heroHeal = (b, part) => heroOf(b).hpMax * part * (1 + (b.kit.stats.heil || 0) / 100)

// This much health a unit keeps at least in this round: a boss changes phase at most once per round and does not fall in the round of the change
export function leastOf(b, u) {
    if (!isBossUnit(u)) return 0
    const phases = foe(u.kind).phases, last = phases.length - 1, changed = u.mem.changed === b.round
    if (u.mem.phase >= last && !changed) return 0
    const next = u.mem.phase + (changed ? 1 : 2)
    return Math.min(u.hp, next > last ? Math.max(1, Math.round(u.hpMax * phases[last].at * FOE.boss.hold)) : Math.floor(u.hpMax * phases[next].at) + 1)
}
// how: { by, hero: weapon slot for the player character's attacks, melee, hit: from an attack }
export function wound(b, u, n, out, how) {
    if (n <= 0 || u.hp <= 0) return 0
    const before = u.hp, h = how || {}, least = leastOf(b, u)
    u.hp = Math.max(least, u.hp - n)
    if (h.hit) {
        if (u.side === 1 && u.mem.veil) u.mem.veil = false
        if (u.uid === 1) { b.kit.used.skin = true; b.kit.hits++; if (h.by) { b.kit.used.door = b.kit.used.door || []; if (!b.kit.used.door.includes(h.by)) b.kit.used.door.push(h.by) } }
    }
    if (u.hp === 0) {
        if (u.uid !== 1) fall(b, u, out, h)
        else if (b.kit.fx.phoenix && !b.kit.used.phoenix) {
            b.kit.used.phoenix = true
            u.hp = Math.max(1, Math.round(u.hpMax * LEGEND.phoenix.hp))
            say(out, "phoenix", "Es wird dunkel. Dann fällt dir ein, dass du noch etwas vorhast.", { to: [1], cells: [spot(u)], heal: u.hp })
        }
    } else if (isBossUnit(u)) {
        nextPhase(b, u, out)
        if (before - n < least) say(out, "halt", upper(nom(u)) + " hält sich auf den Beinen. Mehr geht in dieser Runde nicht.", { by: u.uid, to: [u.uid], cells: [spot(u)] })
    }
    return before - u.hp
}
function nextPhase(b, u, out) {
    const phases = foe(u.kind).phases
    while (u.mem.phase < phases.length - 1 && u.hp <= u.hpMax * phases[u.mem.phase + 1].at) {
        const next = phases[++u.mem.phase], gain = next.gain || {}
        u.mem.step = 0
        u.mem.changed = b.round
        u.apMax += gain.ap || 0
        u.mem.more = (u.mem.more || 0) + (gain.dmg || 0)
        if (gain.armor) u.armor = Math.max(0, Math.round(u.armor * (1 + gain.armor / 100)))
        for (const bad of ["schock", "fessel", "blind", "frost"]) delete u.status[bad]
        say(out, "phase", next.say, { by: u.uid, to: [u.uid], cells: [spot(u)], phase: u.mem.phase + 1 })
    }
}
// A Rolling Bomb's explosive charge, for displaying its intent and for the explosion
export function chargeOf(b, u) {
    const s = foe(u.kind).skills[0], n = s.dmg * u.mem.pow * mightOf(b, u)
    return { radius: s.r, lo: n * (1 - FOE.spread), hi: n * (1 + FOE.spread), dtype: s.dtype, lv: u.lv, by: u.uid, flat: true, text: foe(u.kind).forms[0] + " geht hoch" }
}
// An enemy or ally falls. Whatever explodes afterwards hits everyone around.
function fall(b, u, out, how) {
    const one = foe(u.kind), at = spot(u)
    b.units = b.units.filter(other => other.uid !== u.uid)
    if (u.side === 1) b.fallen.push({ id: u.kind, uid: u.uid, lv: u.lv, elite: u.elite, how: "besiegt", extra: !!u.mem.extra, by: how.hero || how.own ? "held" : how.by && how.by !== 1 ? "andere" : "umgebung" })
    say(out, "tod", fallOf(u.kind, u.uid), { by: how.by || 0, to: [u.uid], cells: [at], boss: !!one.boss })
    if (u.side === 1 && (how.hero || how.own)) spoils(b, u, out, how)
    const scale = grow(GROW.enemyDmg, u.lv) * b.hard.dmg * curveAt(u.lv).dmg
    if (has(u, "bombe")) blast(b, at, Object.assign(chargeOf(b, u), { own: how.hero || how.own }), out)
    if (has(u, "splitter") || u.elite.includes("splitternd")) blast(b, at, { radius: ELITE.splitternd.radius, lo: ELITE.splitternd.dmg * scale * 0.8, hi: ELITE.splitternd.dmg * scale * 1.2, dtype: "wucht", lv: u.lv, by: u.uid, text: "Splitter fliegen in alle Richtungen" }, out)
    if (u.elite.includes("geladen")) blast(b, at, { radius: ELITE.ladung.radius, lo: ELITE.ladung.dmg * scale * 0.85, hi: ELITE.ladung.dmg * scale * 1.15, dtype: "energie", lv: u.lv, by: u.uid, text: "Die restliche Ladung entlädt sich", fx: { schock: [ELITE.ladung.chance, 1] } }, out)
    if (u.elite.includes("glut")) { for (let y = at.y - 1; y <= at.y + 1; y++) for (let x = at.x - 1; x <= at.x + 1; x++) addZone(b, "feuer", x, y, ZONE.fireTurns); say(out, "zone", "Wo eben noch jemand stand, brennt der Boden.", { cells: [at], zone: "feuer" }) }
    if (one.boss && b.goal.kind === "boss" && !b.units.some(isBossUnit)) {
        const rest = foesOf(b)
        for (const other of rest) b.fallen.push({ id: other.kind, lv: other.lv, elite: other.elite, how: "geflohen", extra: !!other.mem.extra, by: "andere" })
        b.units = b.units.filter(other => other.side === 0)
        b.wait = []
        if (rest.length) say(out, "flucht", "Die übrigen sehen es und gehen.", { to: rest.map(o => o.uid), cells: rest.map(spot) })
    }
}
// Reward for a victory by your own hand
function spoils(b, u, out, how) {
    const k = b.kit, h = heroOf(b), slot = how.hero, s = slot ? statsOf(b, slot) : null, w = slot ? k.weapons[slot] : null
    k.used.kills = (k.used.kills || 0) + 1
    k.used.chain = (k.used.chain || 0) + 1
    if (!s) return
    if (s.leg === "ernte" && w && s.mag) { const got = Math.min(Math.ceil(s.mag * LEGEND.ernte.part), s.mag - w.rounds, k.ammo[s.ammo] || 0); if (got > 0) { w.rounds += got; k.ammo[s.ammo] -= got; say(out, "nachladen", "Ernte: " + got + " Schuss springen von selbst ins Magazin.", { by: 1, to: [1] }) } }
    if (s.trait === "zeit") { h.ap += TRAIT.zeit.ap; say(out, "ap", "Geborgte Zeit: +" + TRAIT.zeit.ap + " Aktionspunkte.", { to: [1], ap: TRAIT.zeit.ap }) }
    if (s.close) {
        if (k.fx.raserei && !k.turn.frenzy) { k.turn.frenzy = true; h.ap += SET_FX.raserei; say(out, "ap", "Raserei: +" + SET_FX.raserei + " Aktionspunkte.", { to: [1], ap: SET_FX.raserei }) }
        if (k.rules.nachlauf) k.turn.extra = (k.turn.extra || 0) + k.rules.nachlauf.steps
    }
}

// ---- Status effects

const STATE_TEXT = {
    blut: ["blutet", "blutest"], brand: ["brennt", "brennst"], gift: ["ist vergiftet", "bist vergiftet"], schock: ["ist benommen", "bist benommen"], frost: ["wird langsam vor Kälte", "wirst langsam vor Kälte"],
    fessel: ["hängt fest", "hängst fest"], blind: ["sieht nur noch Flecken", "siehst nur noch Flecken"], mark: ["ist markiert", "bist markiert"]
}
export function immune(u, id) {
    const fam = famOf(u)
    if (fam === "maschine" && (id === "blut" || id === "gift")) return "Maschinen bluten nicht und lassen sich nicht vergiften."
    if (id === "fessel" && has(u, "fest")) return "Steht ohnehin fest."
    if (id === "brand" && (u.res.feuer || 0) >= HURT.resMax) return "Feuer macht hier keinen Eindruck."
    return ""
}
// value: for blut, brand, gift the next round's damage before protection, otherwise rounds
export function afflict(b, u, id, value, out) {
    if (u.hp <= 0 || immune(u, id)) return false
    const boss = isBossUnit(u), rule = u.uid === 1 ? b.kit.rules.abwehr : null, before = u.status[id] || 0
    let v = value
    if (FADE[id]) {
        v *= 1 - clamp(u.res[id === "brand" ? "feuer" : id === "gift" ? "gift" : "wucht"] || 0, -HURT.resMax, HURT.resMax) / 100
        if (rule) v *= Math.pow(FADE[id].keep, rule.turns)
        v = Math.min(Math.max(1, Math.round(u.hpMax * (boss ? FADE.capBoss : FADE.cap))), before + Math.max(1, Math.round(v)))
    } else {
        if (boss && id === "fessel") return afflict(b, u, "frost", 1, out)
        if (rule && id === "frost") v = Math.max(1, v - rule.turns)
        if (boss) v = Math.max(1, Math.round(v * FOE.bossStatus))
        // Whoever is dazed in the middle of their own round feels it in the next one
        if (id === "schock" && (u.uid === 1 ? b.turn === "held" : b.actor === u.uid)) v++
        v = Math.max(before, v)
    }
    u.status[id] = v
    if (out && !before) say(out, "zustand", nom(u) + " " + STATE_TEXT[id][u.uid === 1 ? 1 : 0] + ".", { to: [u.uid], cells: [spot(u)], status: id, value: v })
    return true
}
// fx: { status: [chance, strength] }, mean: average damage of a whole attack
export function afflictAll(b, u, fx, mean, out) {
    if (!fx) return
    for (const id of Object.keys(fx)) {
        const [percent, strength] = fx[id]
        if (u.hp > 0 && lucky(b, percent)) afflict(b, u, id, FADE[id] ? mean * FADE[id].part * strength : strength, out)
    }
}
// Are you carrying a weapon with this unique quirk, whether in hand or on the belt
const wields = (k, id) => ["prim", "sek", "nah"].some(slot => k.weapons[slot] && k.weapons[slot].stats.uqfx === id)
const BURN_TEXT = { blut: ["verliert Blut", "verlierst Blut"], brand: ["brennt", "brennst"], gift: ["kämpft mit dem Gift", "kämpfst mit dem Gift"] }
// Start of your own round: damage from status effects and tiles, recovery. Returns false if the unit falls.
export function suffer(b, u, out) {
    const k = b.kit, parts = []
    let sum = 0
    for (const id of ["blut", "brand", "gift"]) {
        const v = u.status[id]
        if (!v) continue
        if (id === "gift" && u.uid === 1 && k.fx.abkling) { healUp(b, u, v * SET_FX.abkling, out, "Das Gift tut dir seltsam gut") }
        else { sum += v; parts.push(id) }
        const next = Math.floor(v * FADE[id].keep)
        if (id === "brand" && u.side === 1 && wields(k, "mittag")) for (const other of foesOf(b)) if (other.uid !== u.uid && !other.status.brand && gap(other, u) <= UNIQUE.mittag.radius) afflict(b, other, "brand", v * 0.8, out)
        if (next < 1 || next < u.hpMax * FADE.end * (isBossUnit(u) ? 0.25 : 1)) delete u.status[id]; else u.status[id] = next
    }
    if (sum) {
        const me = u.uid === 1 ? 1 : 0
        say(out, "schaden", nom(u) + " " + listed(parts.map(id => BURN_TEXT[id][me])) + ": " + sum + " Schaden.", { to: [u.uid], cells: [spot(u)], dmg: sum, status: parts })
        wound(b, u, sum, out, { by: 0, own: u.side === 1 })
    }
    if (u.hp > 0) enter(b, u, out, true)
    return u.hp > 0
}
// Good status effects expire at the start of your own round, bad ones at its end. That way each lasts as long as it says.
const GOOD = ["eisen", "adler", "zorn", "regen", "verborgen"], BAD = ["schock", "frost", "fessel", "blind", "mark", "koeder"]
function tick(u, list) { const gone = []; for (const id of list) if (u.status[id]) { u.status[id]--; if (u.status[id] <= 0) { delete u.status[id]; gone.push(id) } } return gone }
export const tickGood = u => tick(u, GOOD)
export const tickBad = u => tick(u, BAD)
export const shockCost = u => u.status.schock ? Math.max(1, SHOCK_AP - (isBossUnit(u) ? 1 : 0)) : 0
// Intents that are fixed as soon as they are shown
export const FIXED = { gross: true, rufen: true, staerken: true, heilen: true, panzern: true, versetzen: true, zielen: true }
// An announced attack that fails: displaced or too dazed for it
export function stalled(u) {
    const it = u.intent, s = it && it.skill && it.kind !== "zuenden" ? skillOf(u.kind, it.skill) : null
    return !!it && (!!it.broken || (!!s && FIXED[it.kind] === true && s.ap > u.apMax - shockCost(u)))
}

// ---- Tiles and obstacles

export function addZone(b, kind, x, y, left, more) {
    if (!inside(x, y) || b.objects.some(o => o.x === x && o.y === y && objectOf(o.kind).cover === 2)) return false
    if (kind === "feuer") { if (b.zones.some(z => z.x === x && z.y === y && z.kind === "schlamm")) return false; b.zones = b.zones.filter(z => !(z.x === x && z.y === y && z.kind === "busch")) }
    const old = b.zones.filter(z => z.kind === kind && z.x === x && z.y === y)[0]
    if (old) { if (old.left >= 0) old.left = left < 0 ? left : Math.max(old.left, left); return true }
    b.zones.push(Object.assign({ kind, x, y, left }, more || null))
    return true
}
// Entering a tile, start: the unit begins its round there
export function enter(b, u, out, start) {
    const flies = has(u, "fliegt"), hero = u.uid === 1, k = b.kit
    for (const z of b.zones.slice()) {
        if (z.x !== u.x || z.y !== u.y || u.hp <= 0) continue
        if (z.kind === "mine") {
            if (z.side === u.side || flies || start) continue
            b.zones = b.zones.filter(other => other !== z)
            blast(b, z, Object.assign({}, z.blast, { by: 1, own: true, text: nom(u) + " tritt auf deine Mine" }), out)
        } else if (z.kind === "schlamm") { if (u.status.brand) { delete u.status.brand; say(out, "zustand", hero ? "Der Schlamm löscht dich. Es zischt." : "Der Schlamm löscht " + akk(u) + ".", { to: [u.uid], cells: [spot(u)], status: "brand", value: 0 }) } }
        else if (ZONE[z.kind] && !(flies && !start)) {
            const strahl = z.kind === "strahlung"
            if (hero && strahl) k.rad += ZONE.rad * (1 - clamp(u.res.strahl || 0, 0, HURT.resMax) / 100)
            let n = u.hpMax * ZONE[z.kind] * (isBossUnit(u) ? ZONE.boss : 1) * taken(b, u, { dtype: z.kind, plain: true })
            if (hero && k.rules.fusssicher) n *= 1 - k.rules.fusssicher.zone
            if (hero && k.fx.abkling && z.kind !== "feuer") { healUp(b, u, n * SET_FX.abkling, out, strahl ? "Die Strahlung wärmt dich" : "Die Schwaden tun dir gut"); continue }
            n = Math.round(n)
            if (n < 1) continue
            const where = z.kind === "feuer" ? "im Feuer" : z.kind === "gift" ? "in den Giftschwaden" : "in der Strahlung"
            say(out, "schaden", nom(u) + (hero ? " stehst " : " steht ") + where + ": " + n + " Schaden.", { to: [u.uid], cells: [spot(u)], dmg: n, zone: z.kind })
            wound(b, u, n, out, { by: 0, own: u.side === 1 })
            if (u.hp > 0 && !strahl) afflict(b, u, z.kind === "feuer" ? "brand" : "gift", Math.max(1, n * 0.5), null)
        }
    }
}
// Limits of an explosion's damage against a unit, for preview and execution. z: { lo, hi, dtype, lv, flat }
export function blastRange(b, u, z, centre) {
    const f = (centre || z.flat ? 1 : z.edge || BLAST.edge) * taken(b, u, { dtype: z.dtype, lv: z.lv, area: true, by: z.by === 1 ? 0 : z.by }), min = Math.max(1, Math.round(z.lo * f))
    return { min, max: Math.max(min, Math.round(z.hi * f)) }
}
// z: { radius, lo, hi, dtype, lv, by, own (counts as the player character's deed), text, zone, turns, stun: chance in percent (machines always), fx, spare: side that takes nothing }
export function blast(b, at, z, out) {
    const cells = [], hits = [], words = [], units = [], burst = []
    for (let y = at.y - z.radius; y <= at.y + z.radius; y++) for (let x = at.x - z.radius; x <= at.x + z.radius; x++) if (inside(x, y)) cells.push({ x, y })
    for (const u of b.units) if (u.hp > 0 && u.side !== z.spare && gap(u, at) <= z.radius) units.push(u)
    for (const u of units) {
        const r = blastRange(b, u, z, u.x === at.x && u.y === at.y), n = whole(b, r.min, r.max)
        hits.push({ uid: u.uid, dmg: n }); words.push(akk(u) + " (" + n + ")")
    }
    say(out, "explosion", z.text + (words.length ? " und trifft " + listed(words) : "") + ".", { by: z.by || 0, to: units.map(u => u.uid), cells, hits, dmg: hits.reduce((n, h) => n + h.dmg, 0), dtype: z.dtype })
    for (let i = 0; i < units.length; i++) {
        const u = units[i]
        if (u.hp <= 0 || !b.units.includes(u)) continue
        wound(b, u, hits[i].dmg, out, { by: z.by, own: z.own && u.side === 1, hit: true })
        if (u.hp <= 0) continue
        if (z.dtype === "feuer") afflict(b, u, "brand", hits[i].dmg * FADE.brand.part * 1.4, out)
        if (z.stun !== undefined && (famOf(u) === "maschine" || lucky(b, z.stun))) afflict(b, u, "schock", TURNS.schock, out)
        afflictAll(b, u, z.fx, hits[i].dmg, out)
    }
    for (const o of b.objects.slice()) {
        if (gap(o, at) > z.radius || !b.objects.includes(o)) continue
        const kind = objectOf(o.kind)
        if (kind.blast) burst.push(o); else if (o.hp > 0) hurtObject(b, o, (z.lo + z.hi) / 2, out)
    }
    if (z.zone) for (const c of cells) if (!b.objects.some(o => o.x === c.x && o.y === c.y)) addZone(b, z.zone, c.x, c.y, z.turns || ZONE.fireTurns)
    for (const o of burst) if (b.objects.includes(o)) burstObject(b, o, out, z.by, z.own)
}
// What has to be protected does not fall to a hit, only to looters
export const isWard = (b, o) => !!b.goal.ward && b.goal.ward.x === o.x && b.goal.ward.y === o.y
export function hurtObject(b, o, n, out) {
    if (isWard(b, o)) return
    o.hp = Math.round(o.hp - n)
    if (o.hp > 0) return
    b.objects = b.objects.filter(other => other !== o)
    say(out, "objekt", "Die Deckung ist weg: " + objectOf(o.kind).name + " zerstört.", { cells: [spot(o)], object: o.kind })
}
export const objectBlast = (b, o) => { const one = OBJECT.blast[o.kind], scale = grow(GROW.weapon, b.lv); return { radius: one.radius, lo: one.dmg * scale * 0.85, hi: one.dmg * scale * 1.15, dtype: one.dtype, lv: b.lv, zone: one.dtype === "feuer" ? "feuer" : null, turns: ZONE.fireTurns } }
export function burstObject(b, o, out, by, own) {
    b.objects = b.objects.filter(other => other !== o)
    blast(b, o, Object.assign(objectBlast(b, o), { by: by || 0, own: !!own, text: o.kind === "fass" ? "Das Fass fliegt in die Luft" : "Die Gasflasche zerreisst" }), out)
}
// Pushes (n > 0) or pulls (n < 0) a unit. Returns { moved, blocked }
export function shove(b, u, from, n, out) {
    if (u.hp <= 0 || has(u, "fest") || (isBossUnit(u) && n !== 0)) return { moved: 0, blocked: false }
    const dir = n > 0 ? 1 : -1, was = spot(u)
    let moved = 0
    for (let i = 0; i < Math.abs(n); i++) {
        const dx = u.x - from.x, dy = u.y - from.y, m = Math.max(Math.abs(dx), Math.abs(dy), 1)
        if (dir < 0 && m <= 1) break
        const x = u.x + dir * Math.round(dx / m), y = u.y + dir * Math.round(dy / m), g = gridOf(b)
        if (!isFree(g, x, y)) return finish(true)
        u.x = x; u.y = y; moved++
        if (u.uid === 1) b.trail.push({ x, y })
        enter(b, u, out, false)
        if (u.hp <= 0) break
    }
    return finish(false)
    function finish(blocked) {
        if (moved) { if (u.side === 1 && u.intent && u.intent.cells && u.intent.own) u.intent.broken = true; if (u.intent && u.intent.kind === "zuenden") u.intent.cells = u.intent.cells.map(c => ({ x: c.x + u.x - was.x, y: c.y + u.y - was.y })).filter(c => inside(c.x, c.y)); say(out, "schub", (u.uid === 1 ? "Du wirst " : nom(u) + " wird ") + (dir > 0 ? "zurückgestossen." : "herangezogen."), { to: [u.uid], cells: [spot(u)] }) }
        return { moved, blocked }
    }
}

// ---- An attack with dice

// Returns { hits, crits, dmg, shots, dead, mean } or null if it was not possible. word: function(result) → sentence
export function strike(b, from, to, a, out, word, more) {
    let g = gridOf(b), r = reckon(b, g, from, to, a)
    if (r.reason) return null
    const res = { hits: 0, crits: 0, dmg: 0, shots: a.shots, dead: false, mean: (r.min + r.max) / 2 * a.shots, cover: r.cover, chance: r.chance }
    let first = to.uid === 1 ? !b.kit.used.skin : !!to.mem.veil
    for (let i = 0; i < a.shots; i++) {
        if (roll(b) * 100 >= r.chance) continue
        const crit = r.crit > 0 && roll(b) * 100 < r.crit
        res.hits++
        if (crit) res.crits++
        res.dmg += crit ? whole(b, r.cmin, r.cmax) : whole(b, r.min, r.max)
        // Shrouded and Second skin apply only to the first hit
        if (first && i < a.shots - 1) { first = false; if (to.uid === 1) b.kit.used.skin = true; else to.mem.veil = false; r = reckon(b, g, from, to, a) }
    }
    const item = say(out, "angriff", word(res), Object.assign({ by: from.uid, to: [to.uid], cells: [spot(to)], dmg: res.dmg, hits: res.hits, shots: res.shots, crit: res.crits > 0, melee: a.melee, dtype: a.dtype }, more || null))
    if (res.hits) { wound(b, to, res.dmg, out, { by: from.uid, hero: a.hero ? a.slot : null, melee: a.melee, hit: true }); res.dead = to.hp <= 0; item.left = Math.max(0, to.hp) }
    return res
}
// Mirroring enemies throw part of a shot back
export function mirror(b, from, to, dmg, out) {
    if (!(has(to, "spiegel") || to.elite.includes("spiegelnd")) || dmg <= 0) return
    const n = Math.max(1, Math.round(Math.min(dmg * ELITE.spiegelnd, from.hpMax * FOE.mirrorMost)))
    say(out, "schaden", "Ein Teil deines Schusses kommt zurück: " + n + " Schaden.", { by: to.uid, to: [from.uid], cells: [spot(from)], dmg: n })
    wound(b, from, n, out, { by: to.uid })
}

// ---- The player character's attack with everything attached to it

const word = (list, seed) => list[seed % list.length]
const HERO_WORDS = {
    fern: ["Du triffst", "Dein Schuss trifft", "Du erwischst"], nah: ["Du triffst", "Du schlägst zu und triffst", "Dein Hieb trifft"],
    fernMiss: ["Dein Schuss auf {x} geht vorbei.", "Du verfehlst {x}. Irgendwo dahinter klirrt es.", "Daneben. {X} hat es gehört."], nahMiss: ["Du schlägst an {y} vorbei.", "Dein Hieb verfehlt {x}.", "{X} ist nicht mehr dort, wo du hinschlägst."]
}
function heroWords(b, to, a, r) {
    const seed = b.round + to.uid + (b.kit.used.shots || 0), kind = a.melee ? "nah" : "fern"
    if (!r.hits) return word(HERO_WORDS[kind + "Miss"], seed).replace("{x}", akk(to)).replace("{y}", dat(to)).replace("{X}", nom(to))
    const how = r.crits ? (r.crits === r.hits ? " kritisch" : ", einmal genau richtig") : ""
    if (r.shots > 1) return r.hits + " von " + r.shots + (a.melee ? " Hieben" : " Schüssen") + (r.hits === 1 ? " trifft " : " treffen ") + akk(to) + how + ": " + r.dmg + " Schaden."
    return word(HERO_WORDS[kind], seed) + " " + akk(to) + how + ": " + r.dmg + " Schaden."
}
// Secondary hits: a share of the ordinary damage without a hit chance roll of their own
function glance(b, from, to, a, part, out, text, dtype) {
    if (to.hp <= 0 || !b.units.includes(to)) return 0
    const f = a.mult * part * taken(b, to, { dtype: dtype || a.dtype, lv: a.lv, pierce: a.pierce, dist: gap(from, to) }), n = whole(b, Math.max(1, Math.round(a.lo * f)), Math.max(1, Math.round(a.hi * f)))
    say(out, "nebentreffer", text.replace("{x}", akk(to)).replace("{y}", dat(to)) + ": " + n + " Schaden.", { by: from.uid, to: [to.uid], cells: [spot(to)], dmg: n })
    wound(b, to, n, out, { by: from.uid, hero: a.hero ? a.slot : null, melee: a.melee, hit: true })
    return n
}
const nearest = (b, to, radius, not) => { let best = null; for (const u of foesOf(b)) if (!not.includes(u.uid) && gap(u, to) <= radius && (!best || gap(u, to) < gap(best, to))) best = u; return best }

export function reveal(b, out, text) {
    const h = heroOf(b)
    if (!h.hidden) return
    h.hidden = false
    delete h.status.verborgen
    b.seen = spot(h)
    say(out, "entdeckt", text || "Jetzt wissen sie, wo du bist.", { to: [1], cells: [spot(h)] })
}
// An attack with the weapon in slot slot. mode as for heroAttack, plus push, stun (chance), quiet, free (costs no ammunition), keep (further strikes of the same action follow). The caller pays the action points.
export function heroStrike(b, slot, target, mode, out) {
    const h = heroOf(b), k = b.kit, w = k.weapons[slot], m = mode || {}, a = heroAttack(b, slot, m), s = a.stats, was = h.hidden, at = spot(target), alive = foesOf(b).map(u => u.uid)
    const total = { hits: 0, crits: 0, dmg: 0, dead: false }, stun = Math.max(m.stun || 0, k.used.over ? ABILITY.ueberladen.shock : 0)
    let to = target
    // Ammunition and wear
    if (s.mag > 0 && !m.free && !(s.sparen > 0 && lucky(b, s.sparen))) w.rounds = Math.max(0, w.rounds - s.use * (m.times || 1))
    const edge = Object.assign({}, a)
    if (w && !m.second) { w.fired += m.times || 1; if (k.used.over) w.extra++ }
    let res = null
    if (s.trait === "sprung" && s.shots > 1) {
        // Each further pellet looks for a different target
        const hit = [], single = Object.assign({}, a, { shots: (m.times || 1) })
        for (let i = 0; i < s.shots; i++) {
            const next = i === 0 ? to : nearest(b, at, TRAIT.sprung.radius, hit) || (to.hp > 0 ? to : null)
            if (!next) break
            hit.push(next.uid)
            const one = strike(b, h, next, single, out, r => heroWords(b, next, single, r), { slot, mode: m.id || null })
            if (one) { total.hits += one.hits; total.crits += one.crits; total.dmg += one.dmg; if (i === 0) res = one; if (one.hits) after(next, one, single) }
            k.used.shots = (k.used.shots || 0) + 1
        }
        if (!res) return null
    } else {
        // Automatic fire: if the target falls, the next one beside it gets the rest
        let left = a.shots
        while (left > 0 && to && h.hp > 0) {
            const part = Object.assign({}, edge, { shots: m.times > 1 && left > s.shots ? s.shots : left }), aim = to
            const one = strike(b, h, aim, part, out, r => heroWords(b, aim, part, r), { slot, mode: m.id || null })
            if (!one) break
            left -= part.shots
            k.used.shots = (k.used.shots || 0) + 1
            if (!res) res = one
            total.hits += one.hits; total.crits += one.crits; total.dmg += one.dmg
            if (one.hits) after(aim, one, part)
            if (aim.hp <= 0) to = left > 0 ? nearest(b, aim, 2, []) : null
        }
        if (!res) return null
    }
    // Flags
    total.dead = alive.some(uid => !unitOf(b, uid))
    if (m.id !== "konter") {
        k.used.first = true
        k.used.miss = !total.hits
        if (!m.keep) k.used.over = 0
    }
    if (total.hits && s.uqfx === "choral") k.used.choral = (k.used.choral || 0) + 1
    if (k.turn.track === target.uid) k.turn.tracked++; else { k.turn.track = target.uid; k.turn.tracked = 1 }
    if (total.hits && s.lebens) healUp(b, h, Math.min(total.dmg, target.hpMax) * s.lebens / 100, out, "Lebensraub")
    if (total.hits && a.melee && k.rules.handgemenge) k.turn.guard = Math.min(k.rules.handgemenge.max, (k.turn.guard || 0) + k.rules.handgemenge.guard)
    if (total.crits && s.leg === "feder" && (k.turn.feather || 0) < LEGEND.feder.max) { k.turn.feather = (k.turn.feather || 0) + 1; h.ap += LEGEND.feder.ap; say(out, "ap", "Leichte Hand: +" + LEGEND.feder.ap + " Aktionspunkt.", { to: [1], ap: LEGEND.feder.ap }) }
    const back = fxOf(s, "rueckschlag")
    if (!total.hits && back) { const n = Math.max(1, Math.round((s.min + s.max) / 2 * s.shots * back.part)); say(out, "schaden", "Die Waffe schlägt zurück: " + n + " Schaden.", { by: 1, to: [1], cells: [spot(h)], dmg: n }); wound(b, h, n, out, { by: 0 }) }
    if (was && !m.keep) {
        const died = !unitOf(b, target.uid), quiet = fxOf(s, "leise") && !k.used.quiet
        if (died && (m.quiet || s.trait === "leise")) { /* nobody heard anything */ }
        else if (died && k.rules.niemand && (k.turn.nobody || 0) < k.rules.niemand.uses) k.turn.nobody = (k.turn.nobody || 0) + 1
        else if (quiet) k.used.quiet = true
        else reveal(b, out, died ? (a.melee ? "Der Hieb" : "Der Schuss") + " war zu hören. Sie drehen sich zu dir." : null)
    }
    return total

    // Effects after a hit on aim
    function after(aim, one, part) {
        const mean = (part.lo + part.hi) / 2 * part.shots * part.mult, c = s.chances, live = () => aim.hp > 0
        const fx = {}
        if (c.brand) fx.brand = [c.brand, 1]
        if (c.blut) fx.blut = [c.blut, 1]
        if (c.gift) fx.gift = [c.gift, 1]
        if (c.schock) fx.schock = [c.schock, TURNS.schock]
        if (c.frost) fx.frost = [c.frost, TURNS.frost]
        if (s.trait === "betaeub") fx.schock = [Math.max(TRAIT.betaeub.chance, c.schock || 0), TURNS.schock]
        if (stun) fx.schock = [Math.max(stun, fx.schock ? fx.schock[0] : 0), TURNS.schock]
        if (live()) afflictAll(b, aim, fx, mean, out)
        if (live() && s.trait === "fessel") afflict(b, aim, "fessel", TRAIT.fessel.turns, out)
        if ((s.uqfx === "grundstein" || s.uqfx === "licht") && !k.turn[s.uqfx]) { k.turn[s.uqfx] = true; if (live()) afflict(b, aim, s.uqfx === "licht" ? "blind" : "fessel", UNIQUE[s.uqfx].turns, out) }
        if (live() && s.trait === "ruest" && aim.armor > 0 && (aim.mem.ruest || 0) < TRAIT.ruest.max) aim.mem.ruest = (aim.mem.ruest || 0) + 1
        for (const each of s.fx) {
            if (!live()) break
            if (each.id === "markiert" && lucky(b, each.chance)) afflict(b, aim, "mark", TURNS.mark, out)
            else if (each.id === "blenden" && gap(h, aim) <= each.near && lucky(b, each.chance)) afflict(b, aim, "blind", each.turns, out)
            else if (each.id === "stoeren" && famOf(aim) === "maschine" && lucky(b, each.chance)) afflict(b, aim, "schock", TURNS.schock, out)
            else if (each.id === "echo" && lucky(b, each.chance)) glance(b, h, aim, part, each.part * part.shots, out, "Der Treffer hallt nach und trifft {x} noch einmal")
        }
        if (live() && !a.melee) mirror(b, h, aim, one.dmg, out)
        // further targets
        const around = { x: aim.x, y: aim.y }, others = (radius, most, text, share) => { const seen = [aim.uid]; for (let i = 0; i < most; i++) { const next = nearest(b, around, radius, seen); if (!next) return; seen.push(next.uid); glance(b, h, next, part, share, out, text) } }
        if (s.trait === "kette") others(TRAIT.kette.radius, 1, "Der Bogen springt über auf {x}", TRAIT.kette.part)
        if (s.trait === "faecher") {
            const dx = Math.sign(around.x - h.x), dy = Math.sign(around.y - h.y)
            for (const u of foesOf(b)) if (u.uid !== aim.uid && ((u.x === around.x - dy && u.y === around.y + dx) || (u.x === around.x + dy && u.y === around.y - dx) || (dx && dy && gap(u, around) === 1 && gap(u, h) === gap(around, h) && (u.x === around.x || u.y === around.y)))) glance(b, h, u, part, TRAIT.faecher.part, out, "Die Garbe streift {x}")
        }
        const split = fxOf(s, "gabel")
        if (split && lucky(b, split.chance)) others(1, 1, "Der Strahl gabelt sich und trifft {x}", split.part)
        if (s.leg === "nachhall" && one.crits) others(LEGEND.nachhall.radius, 1, "Der Nachhall trifft {x}", LEGEND.nachhall.part)
        if (k.fx.nadelherz) { k.used.beat = (k.used.beat || 0) + 1; if (k.used.beat % UNIQUE.nadelherz.every === 0) others(UNIQUE.nadelherz.radius, 9, "Der Ton aus deiner Tasche trifft {x}", UNIQUE.nadelherz.part) }
        if (s.trait === "lache") { addZone(b, "feuer", around.x, around.y, TRAIT.lache.turns); say(out, "zone", "Am Boden brennt es weiter.", { cells: [around], zone: "feuer" }) }
        // Pushing and pulling last, so that the secondary targets are still correct
        let push = (m.push || 0) + (s.trait === "stoss" ? TRAIT.stoss.push : 0)
        if (s.uqfx === "schaffner" && !k.turn.schaffner) { push = Math.max(push, UNIQUE.schaffner.push); k.turn.schaffner = true }
        if (live() && push) { const p = shove(b, aim, h, push, out); if (p.blocked && m.push && aim.hp > 0) { say(out, "aufprall", nom(aim) + " prallt gegen etwas Hartes.", { to: [aim.uid], cells: [spot(aim)] }); afflict(b, aim, "schock", TURNS.schock, out) } }
        if (live() && s.trait === "sog") shove(b, aim, h, -TRAIT.sog.pull, out)
    }
}

// ---- Seeing and being seen

// Chance in percent that this unit discovers the hidden player character in its round. at: another tile of the player character
export function spotChance(b, g, u, at) {
    const h = heroOf(b), here = at || h, d = gap(u, here)
    if (d > Math.min(STEALTH.sight, b.sight) || !sight(g, u, here)) return 0
    const hide = coverOf(g, here, u) || g.bush[cellOf(here.x, here.y)] || smoky(g, u, here) ? STEALTH.cover : 0
    return clamp(Math.round(STEALTH.spot - STEALTH.perField * d - STEALTH.perStealth * (b.kit.stats.schleich || 0) - hide + (u.status.blind ? -25 : 0)), STEALTH.least, STEALTH.mostSpot)
}

// ---- End

export function settle(b, out) {
    if (b.result) return true
    const h = heroOf(b)
    if (h.hp <= 0) return finish(b, "niederlage", "Du fällst. Über dir ist der Himmel sehr weit weg.", out)
    if (!b.units.some(u => u.side === 1 && u.hp > 0) && !b.wait.length) return finish(b, "sieg", "Es ist vorbei. Du stehst noch.", out)
    return false
}
export function finish(b, result, text, out) {
    b.result = result
    b.turn = "ende"
    b.queue = []
    for (const u of b.units) u.intent = null
    say(out, result, text, { to: [1], cells: [spot(heroOf(b))] })
    return true
}
// The last messages stay in the fight
export function remember(b, out) { b.log = b.log.concat(out.map(item => item.text)).slice(-FOE.log) }

export { spot }

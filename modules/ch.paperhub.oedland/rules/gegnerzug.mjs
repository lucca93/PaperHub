// Enemies and allies: intents before the player character's round, moves afterwards, change of round.
// enemyStep(battle) lets exactly one unit act completely and is repeatable from battle.rng.

import { chance as lucky, pick, whole } from "./kern.mjs"
import { COST, ELITE, FOE, PLACE, RAGE, ROLE, WARD, ZONE } from "./balance/kampf.mjs"
import { LEGEND, UNIQUE } from "./balance/gegenstand.mjs"
import { use } from "./data/ausruestung.mjs"
import { foe, skillOf } from "./data/gegner.mjs"
import { objectOf, wardOf } from "./data/faehigkeiten.mjs"
import { CELLS, cellOf, coverOf, emptySeen, gap, gridOf, inside, isFree, lineCells, pathTo, reach, shapeCells, sight } from "./kampfkarte.mjs"
import {
    addZone, afflictAll, akk, allyAttack, arrive, blastRange, burstObject, chargeOf, enter, famOf, finish, foeAttack, foesOf, friendsOf, fxOf, has, healUp, heroAttack, heroHeal, heroOf, heroStrike, hurtObject, isBossUnit, lateRound, mightOf, raging,
    FIXED, nom, reckon, remember, reveal, say, settle, shockCost, shove, sketch, spot, spotChance, statsOf, strike, suffer, taken, tickBad, tickGood, unitOf, wound
} from "./kampfkern.mjs"

const wordOf = (text, seed) => Array.isArray(text) ? text[seed % text.length] : text
const moveOf = u => ({ ap: u.status.fessel || has(u, "fest") ? 0 : u.ap, slow: u.status.frost ? 2 : 1, light: has(u, "fliegt"), brave: has(u, "fliegt") })
const cellAt = i => ({ x: i % 9, y: Math.floor(i / 9) })
// Whom enemies can currently see
const targetsOf = b => friendsOf(b).filter(u => !u.hidden)

// ---- Judging tiles and attacks

function placeValue(b, g, u, role, cell, i, cost, focus) {
    const d = gap(cell, focus)
    let v = -Math.abs(d - role.pref) * PLACE.off - cost * PLACE.step
    if (role.keep && d < role.keep) v -= PLACE.close * (role.keep - d)
    if (role.care) v += role.care * PLACE.cover * coverOf(g, cell, focus)
    if (role.flank && d <= 2 && coverOf(g, focus, cell) === 0) v += role.flank
    if (g.harm[i] && !has(u, "fliegt")) v -= PLACE.harm
    for (const other of b.units) if (other.uid !== u.uid && other.intent && other.intent.kind === "zuenden" && gap(other, cell) <= 1) v -= PLACE.harm
    return v
}
function attackValue(q, target, times) {
    const all = q.expect * times, part = Math.min(all, target.hp) / target.hpMax * 100
    return (part + (all >= target.hp ? 25 : 0)) * (target.uid === 1 ? 1 : FOE.aid)
}
// Best immediate attack including the way there: { cell, cost, path, a, target, q, leap } or null
export function bestAttack(b, g, u) {
    const one = foe(u.kind), role = ROLE[one.role], targets = targetsOf(b)
    if (!targets.length) return null
    const r = reach(g, u, moveOf(u)), attacks = [], leaps = [], focus = targets[0]
    for (const s of one.skills) {
        if (u.mem.cd[s.id] > 0 || s.aim || s.ap > u.ap) continue
        if (s.kind === "nah" || s.kind === "fern") attacks.push(foeAttack(b, u, s))
        else if (s.kind === "sprung" && !u.status.fessel) leaps.push(foeAttack(b, u, s))
    }
    let best = null
    const offer = (cell, i, cost, a, base, leap) => {
        for (const t of targets) {
            if (gap(cell, t) > a.range || (leap && gap(u, t) < 2)) continue
            const q = reckon(b, g, u, t, a, cell)
            if (q.reason) continue
            const times = leap ? 1 : Math.min(a.skill.times || 9, Math.floor((u.ap - cost) / a.skill.ap)), value = attackValue(q, t, times) + base + (leap ? 1 : 0)
            if (!best || value > best.value) best = { value, cell, i, cost, a, target: t, q, leap, times }
        }
    }
    for (let i = 0; i < CELLS; i++) {
        const cost = r.cost[i]
        if (cost > u.ap) continue
        const cell = cellAt(i), base = placeValue(b, g, u, role, cell, i, cost, focus)
        for (const a of attacks) if (a.skill.ap <= u.ap - cost) offer(cell, i, cost, a, base, false)
    }
    for (const a of leaps) {
        const far = a.skill.over ? null : reach(g, u, { ap: a.skill.reach, light: true, brave: true })
        for (const t of targets) for (let y = t.y - 1; y <= t.y + 1; y++) for (let x = t.x - 1; x <= t.x + 1; x++) {
            const i = cellOf(x, y), cell = { x, y }
            if (!isFree(g, x, y) || (far ? far.cost[i] > a.skill.reach : gap(u, cell) > a.skill.reach)) continue
            offer(cell, i, 0, a, placeValue(b, g, u, role, cell, i, 0, focus), true)
        }
    }
    if (best) best.path = best.leap ? [best.cell] : pathTo(r, best.cell.x, best.cell.y)
    return best
}
// Closer in: tile within reach from which the remaining way is shortest. null if nothing is better than staying put
function approach(b, g, u, goal, most) {
    const role = ROLE[foe(u.kind).role], r = reach(g, u, Object.assign(moveOf(u), most === undefined ? null : { ap: Math.min(most, moveOf(u).ap) })), field = reach(g, goal, { ap: 90, through: true, light: has(u, "fliegt") })
    let best = null, now = field.cost[cellOf(u.x, u.y)]
    if (now === 99) now = 60 + gap(u, goal)
    for (let i = 0; i < CELLS; i++) {
        if (r.cost[i] > u.ap || i === r.start) continue
        const cell = cellAt(i), left = field.cost[i] === 99 ? 60 + gap(cell, goal) : field.cost[i]
        if (left >= now) continue
        const value = left * 3 + r.cost[i] * 0.02 + (g.harm[i] && !has(u, "fliegt") ? 5 : 0) - (role.care || 0) * 1.5 * coverOf(g, cell, goal)
        if (!best || value < best.value) best = { value, cell, cost: r.cost[i] }
    }
    return best ? { cell: best.cell, cost: best.cost, path: pathTo(r, best.cell.x, best.cell.y) } : null
}

// ---- Moving

const WALK = {
    naehern: ["kommt näher", "rückt vor", "schliesst auf"], deckung: ["geht in Deckung", "sucht Schutz"], weichen: ["weicht zurück", "hält Abstand"], stellung: ["wechselt die Stellung", "sucht einen besseren Platz"], suchen: ["sucht die Gegend ab", "geht einem Geräusch nach"], koeder: ["folgt dem Geruch"], sprung: ["springt"]
}
function walk(b, u, path, cost, why, out) {
    if (!path.length) return true
    const start = spot(u), trail = has(u, "glutspur"), done = []
    u.ap -= cost
    u.mem.still = false
    u.duck = false
    const item = say(out, "zug", nom(u) + " " + wordOf(WALK[why], b.round + u.uid) + ".", { by: u.uid, to: [u.uid], path: done, from: start, why })
    for (const c of path) {
        const left = spot(u)
        u.x = c.x; u.y = c.y
        done.push({ x: c.x, y: c.y })
        if (trail) addZone(b, "feuer", left.x, left.y, ZONE.trailTurns)
        enter(b, u, out, false)
        if (u.hp > 0) watch(b, u, out)
        if (u.hp <= 0 || u.x !== c.x || u.y !== c.y || u.status.fessel) break
    }
    item.cells = [spot(u)]
    return u.hp > 0
}
// The player character's readiness to fire
function watch(b, u, out) {
    const k = b.kit, ready = k.ready, h = heroOf(b)
    if (!ready || ready.shots < 1 || u.side === 0 || h.hp <= 0) return
    const w = k.weapons[ready.slot], s = statsOf(b, ready.slot)
    if (!w || (s.mag > 0 && w.rounds < s.use)) return
    if (reckon(b, gridOf(b), h, u, heroAttack(b, ready.slot, ready.mode)).reason) return
    ready.shots--
    say(out, "bereit", "Du hast darauf gewartet.", { by: 1, to: [u.uid], cells: [spot(u)] })
    heroStrike(b, ready.slot, u, ready.mode, out)
}

// ---- Attacking

const SITS = ["Das sitzt", "Voll getroffen", "Das spürst du noch lange"]
function wordsOf(u, target, s, r) {
    const own = target.uid === 1, n = r.dmg
    if (!r.hits) return own ? nom(u) + " " + wordOf(s.miss, u.uid + n) + "." : nom(u) + " verfehlt " + akk(target) + "."
    const count = r.shots > 1 ? r.hits + " von " + r.shots + " treffen, " : ""
    if (!own) return nom(u) + " trifft " + akk(target) + ": " + count + n + " Schaden."
    return nom(u) + " " + wordOf(s.hit, u.uid + r.hits + n) + (r.crits ? ". " + SITS[(u.uid + n) % SITS.length] : "") + ": " + count + n + " Schaden."
}
const ELITE_FX = { giftig: ["gift", ELITE.giftig, 1.2], glut: ["brand", ELITE.glut, 1.1], geladen: ["schock", ELITE.geladen, 1] }
function attack(b, u, target, s, out) {
    watch(b, u, out)
    if (u.hp <= 0 || u.ap < s.ap) return
    u.ap -= s.ap
    const a = foeAttack(b, u, s), k = b.kit, r = strike(b, u, target, a, out, res => wordsOf(u, target, s, res), { skill: s.id })
    if (s.wait) u.mem.cd[s.id] = s.wait + 1
    if (!r) return
    if (r.hits && target.hp > 0) {
        afflictAll(b, target, s.fx, r.mean, out)
        for (const id of u.elite) if (ELITE_FX[id]) { const fx = {}; fx[ELITE_FX[id][0]] = [ELITE_FX[id][1], ELITE_FX[id][2]]; afflictAll(b, target, fx, r.mean, out) }
        if (s.push) shove(b, target, u, s.push, out)
        if (s.pull) shove(b, target, u, -s.pull, out)
    }
    if (target.uid !== 1 || target.hp <= 0) return
    const near = a.melee && gap(u, target) <= 1
    if (r.hits && k.fx.echo && a.melee) sting(b, u, r.dmg * LEGEND.echo.part, "Widerhall: Der Hieb trifft auch {x}", out)
    const thorns = fxOf(statsOf(b, k.active), "dornen")
    if (r.hits && thorns && near) { const w = statsOf(b, k.active); sting(b, u, (w.min + w.max) / 2 * w.shots * thorns.part, "Dornen: {X} greift hinein", out) }
    // Rule "Reply": half a strike back
    const rule = k.rules.konter
    k.turn.answered = k.turn.answered || []
    if (rule && u.hp > 0 && near && !k.turn.answered.includes(u.uid) && lucky(b, rule.chance)) {
        k.turn.answered.push(u.uid)
        say(out, "konter", "Du schlägst zurück.", { by: 1, to: [u.uid], cells: [spot(u)] })
        heroStrike(b, "nah", u, { mult: rule.part, id: "konter", free: true }, out)
    }
}
function sting(b, u, amount, text, out) {
    if (u.hp <= 0) return
    const n = Math.max(1, Math.round(amount))
    say(out, "schaden", text.replace("{x}", akk(u)).replace("{X}", nom(u)) + ": " + n + " Schaden.", { by: 1, to: [u.uid], cells: [spot(u)], dmg: n })
    wound(b, u, n, out, { by: 1, own: true })
}

// ---- Announced attacks

// Damage of a big attack against a particular target: { min, max }
export function bigRange(b, u, s, target) {
    if (s.kind === "zuenden") return blastRange(b, target, chargeOf(b, u))
    const f = s.dmg * u.mem.pow * mightOf(b, u) * taken(b, target, { dtype: s.dtype || "wucht", lv: u.lv, by: u.uid, area: true }), min = Math.max(1, Math.round(f * (1 - FOE.spread)))
    return { min, max: Math.max(min, Math.round(f * (1 + FOE.spread))) }
}
const WEAK = " setzt an, aber die Kraft reicht nicht."
function unleash(b, u, it, out) {
    const s = skillOf(u.kind, it.skill)
    if (u.ap < s.ap) { u.mem.cd[s.id] = 2; say(out, "abbruch", nom(u) + WEAK, { by: u.uid, cells: [spot(u)] }); return }
    if (it.broken) { u.mem.cd[s.id] = 2; say(out, "abbruch", nom(u) + " kommt aus dem Tritt. Der Angriff geht ins Leere.", { by: u.uid, cells: [spot(u)] }); return }
    u.ap -= s.ap
    u.mem.cd[s.id] = s.wait + 1
    say(out, "gross", nom(u) + " " + s.say + ".", { by: u.uid, cells: it.cells, skill: s.id, dtype: s.dtype || "wucht" })
    if (s.emerge) { u.x = -9; u.y = -9 }
    const struck = friendsOf(b).filter(t => it.cells.some(c => c.x === t.x && c.y === t.y))
    for (const t of struck) {
        const r = bigRange(b, u, s, t), n = whole(b, r.min, r.max)
        say(out, "treffer", t.uid === 1 ? nom(u) + " " + s.hit + ": " + n + " Schaden." : nom(u) + " trifft " + akk(t) + ": " + n + " Schaden.", { by: u.uid, to: [t.uid], cells: [spot(t)], dmg: n, dtype: s.dtype || "wucht" })
        if (t.uid === 1 && t.hidden) reveal(b, out)
        wound(b, t, n, out, { by: u.uid, hit: true })
        if (t.hp > 0) { afflictAll(b, t, s.fx, n, out); if (s.push && !s.emerge) shove(b, t, u, s.push, out) }
    }
    if (s.breaks) for (const o of b.objects.slice()) if (o.hp > 0 && b.objects.includes(o) && it.cells.some(c => c.x === o.x && c.y === o.y)) { if (objectOf(o.kind).blast) burstObject(b, o, out, u.uid, false); else hurtObject(b, o, s.dmg * u.mem.pow, out) }
    if (s.zone) for (const c of it.cells) if (!b.objects.some(o => o.x === c.x && o.y === c.y)) addZone(b, s.zone, c.x, c.y, s.zone === "busch" ? ZONE.bushTurns : s.zone === "feuer" ? ZONE.fireTurns : ZONE.gasTurns)
    if (s.rush) {
        const g = gridOf(b), from = spot(u)
        let at = null
        for (const c of lineCells(g, u, it.aim)) { if (!isFree(g, c.x, c.y)) break; at = c }
        if (at) { u.x = at.x; u.y = at.y; u.mem.still = false; say(out, "zug", nom(u) + " kommt schnaubend zum Stehen.", { by: u.uid, to: [u.uid], from, path: [at], cells: [at], why: "sprung" }); enter(b, u, out, false) }
    }
    if (s.emerge) {
        const g = gridOf(b)
        let at = null
        for (let i = 0; i < CELLS; i++) { const c = cellAt(i); if (isFree(g, c.x, c.y) && (!at || gap(c, it.aim) < gap(at, it.aim))) at = c }
        u.x = at.x; u.y = at.y
    }
}

// ---- Looting: with an escort (goal.ward), every second enemy goes for what has to be protected. If the player character stands next to it, it fights them instead

const SEATED = ["sprenger", "helfer", "rufer", "waechter"]
const mayLoot = u => !isBossUnit(u) && !has(u, "fest") && !SEATED.includes(foe(u.kind).role)
function loots(b, u) {
    const h = heroOf(b)
    return !!b.goal.ward && !(gap(u, h) <= 1 && !h.hidden) && foesOf(b).filter(mayLoot).indexOf(u) % 2 === 0
}
const lootPlan = (b, u) => ({ kind: "naehern", loot: true, text: gap(u, b.goal.ward) <= 1 ? "Greift zu: Etwas " + wardOf(b.goal.ward.id).at + " gefällt ihm." : "Will " + wardOf(b.goal.ward.id).to + ", nicht zu dir." })
const GRAB = ["reisst etwas los", "packt zu", "zerrt etwas herunter"]
function loot(b, u, out) {
    const ward = b.goal.ward, what = wardOf(ward.id), way = gap(u, ward) > 1 ? approach(b, gridOf(b), u, ward) : null
    if (way && !walk(b, u, way.path, way.cost, "naehern", out)) return
    if (gap(u, ward) > 1 || u.ap < WARD.ap) return
    u.ap = 0
    ward.left = Math.max(0, ward.left - 1)
    say(out, "objekt", nom(u) + " ist " + what.at + " und " + wordOf(GRAB, b.round + u.uid) + ". Heil: " + ward.left + " von " + ward.of + ".", { by: u.uid, cells: [{ x: ward.x, y: ward.y }] })
    if (ward.left) return
    for (const o of foesOf(b)) b.fallen.push({ id: o.kind, lv: o.lv, elite: o.elite, how: "entkommen", extra: !!o.mem.extra, by: "andere" })
    finish(b, "flucht", what.gone, out)
}

// ---- Intents

const APPROACH = {
    stuermer: "Will näher heran.", rudel: "Umkreist dich und wartet auf eine Lücke.", flanke: "Sucht einen Weg um deine Deckung herum.", brocken: "Stapft auf dich zu. Es eilt nicht.", schuetze: "Sucht freie Sicht auf dich.", scharf: "Sucht einen Platz mit Aussicht.",
    werfer: "Will auf Wurfweite heran.", helfer: "Hält sich in der Nähe der anderen.", rufer: "Hält Abstand und zählt seine Leute.", sprenger: "Rollt auf dich zu.", waechter: "Hat dich nicht im Blick. Noch nicht.", schwarm: "Treibt in deine Richtung."
}
// May this special attack be announced now? free: tiles the player character can reach in time
function ready(b, g, u, s, plan) {
    const targets = targetsOf(b), t = targets[0], ap = u.apMax - shockCost(u)
    if (u.mem.cd[s.id] > 0 || s.ap > ap || (s.first && b.round < s.first && !isBossUnit(u))) return false
    if (s.kind === "gross") {
        if (!t || t.uid !== 1 || (!isBossUnit(u) && (plan.boss || plan.big >= FOE.marks))) return false
        const d = gap(u, t), form = s.form.kind
        if ((s.near && d > s.near) || (s.reach && d > s.reach) || (s.rush && d < 2)) return false
        if ((form === "linie" || form === "kegel" || s.rush) && !sight(s.rush ? walled(g) : g, u, t)) return false
        return !(s.dug && coverOf(g, t, u) === 0 && b.moved)
    }
    if (s.kind === "rufen") {
        const mine = b.units.filter(o => o.mem.caller === u.uid && o.hp > 0).length
        return mine < s.most && (u.mem.calls || 0) < (isBossUnit(u) ? FOE.callsBoss : FOE.calls) && foesOf(b).length + s.n <= FOE.crowd && !raging(b)
    }
    if (s.kind === "staerken") return foesOf(b).some(o => o.uid !== u.uid && !o.status[s.status] && gap(o, u) <= s.reach + 1)
    if (s.kind === "heilen") return !raging(b) && !!wounded(b, u, s, s.reach + 3)
    if (s.kind === "panzern") return !u.status[s.status]
    return s.kind === "versetzen" && !!t
}
function wounded(b, u, s, radius) { let best = null; for (const o of foesOf(b)) if (o.uid !== u.uid && s.fams.includes(famOf(o)) && o.hp < o.hpMax * FOE.healBelow && gap(o, u) <= radius && (!best || o.hp / o.hpMax < best.hp / best.hpMax)) best = o; return best }
// For charges, half cover also blocks the way
function walled(g) { return Object.assign({}, g, { solid: g.solid.map(v => v ? 2 : 0), seen: emptySeen() }) }
function special(b, g, u, s, plan) {
    if (s.kind !== "gross") return { kind: s.kind, skill: s.id, text: s.plan }
    const hero = heroOf(b), aim = spot(hero), cells = shapeCells(s.rush ? walled(g) : g, u, s.form, aim, b, b.trail, u.mem.parity)
    // There is always a way out
    if (!cells.length || !plan.free.some(i => !plan.marked[i] && !cells.some(c => cellOf(c.x, c.y) === i))) return null
    if (s.form.kind === "schach") u.mem.parity = s.form.other && u.mem.parity !== undefined ? 1 - u.mem.parity : (aim.x + aim.y) % 2
    const r = bigRange(b, u, s, hero), own = ["linie", "kegel"].includes(s.form.kind)
    return { kind: "gross", skill: s.id, text: s.plan, cells, dmg: [r.min, r.max], aim, own, dtype: s.dtype || "wucht" }
}
function planOne(b, g, u, plan) {
    const one = foe(u.kind), targets = targetsOf(b)
    if (u.status.koeder) return u.intent && u.intent.kind === "koeder" ? u.intent : { kind: "koeder", text: "Hat etwas Besseres gerochen als dich." }
    if (loots(b, u)) return lootPlan(b, u)
    if (!targets.length) return hiding(b)
    const bomb = one.skills[0].kind === "zuenden" ? one.skills[0] : null
    if (bomb) {
        if (!targets.some(t => gap(t, u) <= 1)) return { kind: "naehern", skill: bomb.id, text: bomb.go }
        const cells = [], r = bigRange(b, u, bomb, heroOf(b))
        for (let y = u.y - bomb.r; y <= u.y + bomb.r; y++) for (let x = u.x - bomb.r; x <= u.x + bomb.r; x++) if (inside(x, y)) cells.push({ x, y })
        return { kind: "zuenden", skill: bomb.id, text: bomb.plan, cells, dmg: [r.min, r.max], dtype: bomb.dtype }
    }
    if (one.boss) {
        const next = u.mem.next ? skillOf(u.kind, u.mem.next) : null
        u.mem.next = null
        if (next && ready(b, g, u, next, plan)) { const it = special(b, g, u, next, plan); if (it) return it }
        const order = one.phases[u.mem.phase].order
        for (let n = 0; n < order.length; n++) {
            const at = (u.mem.step + n) % order.length, s = order[at] === "angriff" ? null : skillOf(u.kind, order[at])
            if (s && !ready(b, g, u, s, plan)) continue
            const it = s ? special(b, g, u, s, plan) : null
            if (s && !it) continue
            u.mem.step = (at + 1) % order.length
            if (it) { if (s.then) u.mem.next = s.then; return it }
            break
        }
    } else {
        for (const s of one.skills) {
            if (s.aim) {
                const t = targets[0]
                if (!(u.mem.cd[s.id] > 0) && !u.status.blind && !reckon(b, g, u, t, foeAttack(b, u, s)).reason) { const q = reckon(b, g, u, t, foeAttack(b, u, s)); return { kind: "zielen", skill: s.id, text: s.plan, target: t.uid, dmg: [q.min, q.max], chance: q.chance } }
                continue
            }
            if (s.kind === "nah" || s.kind === "fern" || s.kind === "sprung") continue
            if (ready(b, g, u, s, plan) && lucky(b, FOE.eager)) { const it = special(b, g, u, s, plan); if (it) return it }
        }
    }
    return plainOne(b, g, u)
}
// The ordinary attack the unit would make right now. Without randomness.
function plainOne(b, g, u) {
    const c = bestAttack(b, g, u)
    if (!c) return { kind: "naehern", text: APPROACH[foe(u.kind).role] }
    const s = c.a.skill
    return { kind: s.kind === "fern" ? "fern" : s.kind === "sprung" ? "sprung" : "nah", skill: s.id, text: s.plan, target: c.target.uid, dmg: [c.q.min, c.q.max], chance: c.q.chance, shots: c.a.shots, times: c.times }
}
// After every act of the player character: ordinary intents adapt, announced attacks, calls and help remain
const LOOSE = { nah: true, fern: true, sprung: true, naehern: true, suchen: true }
export function refresh(b) {
    const g = gridOf(b), seen = targetsOf(b).length > 0
    for (const u of foesOf(b)) {
        if (u.intent && u.intent.kind === "zielen") { aimAgain(b, g, u); continue }
        if (!u.intent || !LOOSE[u.intent.kind] || foe(u.kind).skills[0].kind === "zuenden") continue
        const full = u.ap
        u.ap = Math.max(0, u.apMax - shockCost(u))
        u.intent = loots(b, u) ? lootPlan(b, u) : seen ? plainOne(b, g, u) : hiding(b)
        u.ap = full
    }
}
function aimAgain(b, g, u) {
    const s = skillOf(u.kind, u.intent.skill), t = unitOf(b, u.intent.target), q = t && !t.hidden ? reckon(b, g, u, t, foeAttack(b, u, s)) : null, sees = !!q && !q.reason
    u.intent.text = sees ? s.plan : "Sucht dich durch das Glas und sieht dich gerade nicht."
    u.intent.chance = sees ? q.chance : 0
    u.intent.dmg = sees ? [q.min, q.max] : [0, 0]
}
function hiding(b) { return { kind: "suchen", text: b.seen ? "Sucht dich dort, wo du zuletzt warst." : "Ahnt nichts." } }
// Decides for all enemies what they are about to do and shows it
export function planAll(b) {
    const g = gridOf(b), h = heroOf(b), k = b.kit, free = [], marked = {}
    const r = reach(g, h, { ap: FOE.escape, free: k.stats.tempo || 0, slow: h.status.frost ? 2 : 1, first: h.status.fessel ? COST.tear : 0, light: !!k.rules.fusssicher })
    for (let i = 0; i < CELLS; i++) if (r.cost[i] <= FOE.escape) free.push(i)
    const plan = { boss: b.units.some(isBossUnit), big: 0, free, marked }, list = foesOf(b).sort((a, c) => (isBossUnit(c) ? 1 : 0) - (isBossUnit(a) ? 1 : 0) || a.uid - c.uid)
    for (const u of list) {
        u.ap = Math.max(0, u.apMax - shockCost(u))
        u.intent = planOne(b, g, u, plan)
        if (u.intent.cells) { plan.big++; for (const c of u.intent.cells) marked[cellOf(c.x, c.y)] = true }
    }
    for (const u of friendsOf(b)) if (u.uid !== 1) u.intent = { kind: "fern", text: u.kind === "geschuetz" ? "Sucht sich ein Ziel, noch " + left(u) + "." : "Deckt dich, noch " + left(u) + "." }
}
function left(u) { return u.mem.left > 90 ? "bis zum Schluss" : u.mem.left === 1 ? "eine Runde" : u.mem.left + " Runden" }

// ---- The turn of a unit

function runFoe(b, u, out) {
    const one = foe(u.kind), role = ROLE[one.role], it = u.intent || { kind: "nah" }, h = heroOf(b)
    u.ap = Math.max(0, u.apMax - shockCost(u))
    u.duck = false
    u.mem.still = true
    tickGood(u)
    if (u.elite.includes("nachwachsend") && !u.status.brand && !u.status.gift && !raging(b)) healUp(b, u, u.hpMax * ELITE.nachwachsend * (one.boss ? FOE.bossHeal : 1), out, nom(u) + " wächst nach")
    if (has(u, "wurzelt") && !u.status.brand && b.zones.some(z => z.kind === "busch" && z.x === u.x && z.y === u.y)) healUp(b, u, u.hpMax * FOE.roots, out, nom(u) + " schlägt Wurzeln")
    if (!suffer(b, u, out)) return
    if (shockCost(u)) say(out, "zustand", nom(u) + " schwankt und kommt kaum in Gang.", { to: [u.uid], cells: [spot(u)], status: "schock" })
    // Search for the hidden player character
    if (h.hidden && it.kind !== "koeder") {
        const p = raging(b) ? 100 : spotChance(b, gridOf(b), u)
        if (p > 0 && lucky(b, p)) reveal(b, out, nom(u) + " entdeckt dich.")
    }
    u.intent = null
    if (it.kind === "koeder") lured(b, u, it, out)
    else if (it.kind === "gross") unleash(b, u, it, out)
    else if (it.kind === "zuenden") { u.ap = 0; wound(b, u, u.hp, out, { by: u.uid }); return }
    else support(b, u, it, out)
    if (it.kind !== "koeder") {
        if (it.loot) loot(b, u, out)
        else if (targetsOf(b).length) brawl(b, u, out)
        else if (u.hp > 0 && b.seen && gap(u, b.seen) > 0) { const g = gridOf(b), way = approach(b, g, u, b.seen, 4); if (way) walk(b, u, way.path, way.cost, "suchen", out) }
    }
    if (u.hp > 0 && u.ap > 0 && role.care >= 0.7 && targetsOf(b).length && h.hp > 0) shelter(b, u, role, out)
    if (u.hp <= 0) return
    // "After-working" and "Winter Father's Finger" also count what only stopped in this round
    const gone = tickBad(u)
    if (gone.includes("schock")) u.mem.dazed = b.round
    if (gone.includes("frost")) u.mem.chilled = b.round
    for (const id of Object.keys(u.mem.cd)) if (u.mem.cd[id] > 0) u.mem.cd[id]--
}
// Help, call, aimed shot
function support(b, u, it, out) {
    const s = it.skill ? skillOf(u.kind, it.skill) : null
    if (!s || !FIXED[it.kind]) return
    const fail = text => { u.mem.cd[s.id] = 1; say(out, "abbruch", nom(u) + text, { by: u.uid, cells: [spot(u)] }) }
    if (u.ap < s.ap) { fail(WEAK); return }
    const pay = () => { u.ap -= s.ap; u.mem.cd[s.id] = (s.wait || 0) + 1 }
    if (it.kind === "zielen") {
        const t = unitOf(b, it.target)
        if (t && !t.hidden && !reckon(b, gridOf(b), u, t, foeAttack(b, u, s)).reason) attack(b, u, t, s, out)
        else fail(" verliert dich aus dem Glas.")
    } else if (it.kind === "rufen") {
        pay()
        say(out, "ruf", nom(u) + " " + s.say + ".", { by: u.uid, cells: [spot(u)] })
        for (let i = 0; i < s.n; i++) { const made = arrive(b, { id: pick(b, s.who), lv: Math.max(1, u.lv - 1), elite: null, extra: true }, u, out); if (made) { made.mem.caller = u.uid; made.intent = { kind: "naehern", text: "Ist gerade erst gekommen." } } }
        u.mem.calls = (u.mem.calls || 0) + 1
    } else if (it.kind === "staerken") {
        const list = foesOf(b).filter(o => o.uid !== u.uid && gap(o, u) <= s.reach)
        if (!list.length) { fail(" ruft, aber niemand steht nahe genug."); return }
        pay()
        for (const o of list) o.status[s.status] = Math.max(o.status[s.status] || 0, s.turns)
        say(out, "staerkung", nom(u) + " " + s.say + ".", { by: u.uid, to: list.map(o => o.uid), cells: list.map(spot), status: s.status })
    } else if (it.kind === "panzern") {
        pay()
        u.status[s.status] = s.turns
        say(out, "staerkung", nom(u) + " " + s.say + ".", { by: u.uid, to: [u.uid], cells: [spot(u)], status: s.status })
    } else if (it.kind === "heilen") {
        let t = wounded(b, u, s, s.reach)
        if (!t) {
            const far = wounded(b, u, s, 9)
            if (!far) { fail(" sucht nach einer Wunde und findet keine."); return }
            const g = gridOf(b), way = approach(b, g, u, far, u.ap - s.ap)
            if (way && !walk(b, u, way.path, way.cost, "stellung", out)) return
            t = wounded(b, u, s, s.reach)
        }
        if (!t || u.ap < s.ap) { if (u.hp > 0) fail(" kommt nicht nahe genug heran, um zu helfen."); return }
        pay()
        if (healUp(b, t, t.hpMax * s.part * (isBossUnit(t) ? FOE.bossHeal : 1), out, nom(u) + " " + s.say + ", " + (t.uid === u.uid ? "sich selbst" : akk(t)))) out[out.length - 1].by = u.uid
    } else if (it.kind === "versetzen") {
        const g = gridOf(b), h = heroOf(b), role = ROLE[foe(u.kind).role], from = spot(u), list = []
        for (let i = 0; i < CELLS; i++) { const c = cellAt(i); if (isFree(g, c.x, c.y) && gap(c, from) >= 3 && Math.abs(gap(c, h) - role.pref) <= 1) list.push(c) }
        if (!list.length) { fail(" flackert und bleibt, wo er ist."); return }
        pay()
        const at = pick(b, list)
        u.x = at.x; u.y = at.y; u.mem.still = false
        say(out, "zug", nom(u) + " " + s.say + ".", { by: u.uid, to: [u.uid], from, path: [at], cells: [at], why: "sprung" })
        enter(b, u, out, false)
    }
}
function lured(b, u, it, out) {
    if (it.at && gap(u, it.at) > 1) { const g = gridOf(b), way = approach(b, g, u, it.at); if (way && !walk(b, u, way.path, way.cost, "koeder", out)) return }
    say(out, "koeder", nom(u) + " frisst und hat dich für einen Augenblick vergessen.", { by: u.uid, cells: [spot(u)] })
    u.ap = 0
}
// Already in the right place: from here some attack will hit in the next round
function placed(b, g, u, t) { return foe(u.kind).skills.some(s => (s.kind === "nah" || s.kind === "fern") && !reckon(b, g, u, t, foeAttack(b, u, s)).reason) }
// Move and strike until the action points no longer suffice
function brawl(b, u, out) {
    for (let i = 0; i < 6 && u.hp > 0 && u.ap > 0 && heroOf(b).hp > 0; i++) {
        const g = gridOf(b), c = bestAttack(b, g, u)
        if (!c) {
            const targets = targetsOf(b).sort((x, y) => gap(u, x) - gap(u, y) || x.uid - y.uid)
            // Those who keep their distance do not leave cover with the remaining action points
            if (targets.length && ROLE[foe(u.kind).role].keep && placed(b, g, u, targets[0])) return
            const way = targets.length ? approach(b, g, u, targets[0]) : null
            if (!way || !walk(b, u, way.path, way.cost, "naehern", out)) return
            if (!bestAttack(b, gridOf(b), u)) return
            continue
        }
        const s = c.a.skill
        if (c.leap) { if (!walk(b, u, c.path, 0, "sprung", out)) return }
        else if (c.path.length) { const near = gap(c.cell, c.target) < gap(u, c.target); if (!walk(b, u, c.path, c.cost, near ? "naehern" : "stellung", out)) return }
        const t = unitOf(b, c.target.uid)
        if (!t || t.hidden) continue
        if (u.ap < s.ap || reckon(b, gridOf(b), u, t, c.a).reason) { if (!c.path.length) return; continue }
        attack(b, u, t, s, out)
    }
}
// Look for a better spot with the remaining action points, then duck
function shelter(b, u, role, out) {
    const g = gridOf(b), h = targetsOf(b)[0], r = reach(g, u, moveOf(u)), i0 = cellOf(u.x, u.y)
    const worth = (cell, i, cost) => placeValue(b, g, u, role, cell, i, cost, h) + (sight(g, cell, h) ? 1 : -3)
    const now = worth(u, i0, 0)
    let best = null
    for (let i = 0; i < CELLS; i++) if (i !== i0 && r.cost[i] <= u.ap) { const cell = cellAt(i), v = worth(cell, i, r.cost[i]); if (v > now + 1.5 && (!best || v > best.v)) best = { v, cell, cost: r.cost[i] } }
    if (best && !walk(b, u, pathTo(r, best.cell.x, best.cell.y), best.cost, gap(best.cell, h) > gap(u, h) ? "weichen" : "deckung", out)) return
    if (u.ap >= COST.duck && famOf(u) !== "tier" && coverOf(gridOf(b), u, h) > 0) { u.ap -= COST.duck; u.duck = true; say(out, "deckung", nom(u) + " duckt sich.", { by: u.uid, to: [u.uid], cells: [spot(u)] }) }
}

// Turret and mercenary
function runAlly(b, u, out) {
    u.ap = Math.max(0, u.apMax - shockCost(u))
    u.duck = false
    if (!suffer(b, u, out)) return
    const a = allyAttack(b, u), cost = u.mem.gun.ap, still = u.kind === "geschuetz" || u.status.fessel
    for (let n = 0; n < 3 && u.ap >= cost && u.hp > 0; n++) {
        const g = gridOf(b), r = reach(g, u, { ap: still ? 0 : u.ap - cost, slow: u.status.frost ? 2 : 1 })
        let best = null
        for (let i = 0; i < CELLS; i++) {
            if (r.cost[i] > u.ap - cost) continue
            const cell = cellAt(i)
            for (const t of foesOf(b)) {
                if (gap(cell, t) > a.range) continue
                const q = reckon(b, g, u, t, a, cell)
                if (q.reason) continue
                const v = q.expect / Math.max(1, Math.min(t.hp, t.hpMax)) * 60 + q.expect + coverOf(g, cell, t) * 2 - r.cost[i] * 0.3
                if (!best || v > best.v) best = { v, cell, t, cost: r.cost[i] }
            }
        }
        if (!best) {
            const t = foesOf(b).sort((x, y) => gap(u, x) - gap(u, y) || x.uid - y.uid)[0], way = !still && t ? pathToward(g, u, t) : null
            if (way) walk(b, u, way.path, way.cost, "stellung", out)
            break
        }
        if (best.cost && !walk(b, u, pathTo(r, best.cell.x, best.cell.y), best.cost, "stellung", out)) return
        if (reckon(b, gridOf(b), u, best.t, a).reason) break
        u.ap -= cost
        strike(b, u, best.t, a, out, res => res.hits ? nom(u) + " trifft " + akk(best.t) + (res.shots > 1 ? ", " + res.hits + " von " + res.shots : "") + ": " + res.dmg + " Schaden." : nom(u) + " verfehlt " + akk(best.t) + ".")
    }
    tickBad(u)
    if (--u.mem.left <= 0 && b.units.includes(u)) {
        b.units = b.units.filter(o => o.uid !== u.uid)
        say(out, "abschied", u.kind === "geschuetz" ? "Dein Geschütz ist leer geschossen und klappt die Beine ein." : "Der Söldner tippt sich an die Stirn. Die bezahlte Zeit ist um.", { to: [u.uid], cells: [spot(u)] })
    }
}
function pathToward(g, u, t) {
    const r = reach(g, u, { ap: u.ap }), field = reach(g, t, { ap: 90, through: true })
    let best = null
    for (let i = 0; i < CELLS; i++) if (r.cost[i] <= u.ap && i !== r.start && field.cost[i] < field.cost[r.start] && (!best || field.cost[i] < field.cost[best])) best = i
    return best === null ? null : { path: pathTo(r, cellAt(best).x, cellAt(best).y), cost: r.cost[best] }
}

// ---- Rounds

// Start of the player character's round
export function openRound(b, out) {
    const h = heroOf(b), k = b.kit
    b.round++
    b.turn = "held"
    b.queue = []
    for (const z of b.zones) if (z.left > 0) z.left--
    b.zones = b.zones.filter(z => z.left !== 0)
    say(out, "runde", "Runde " + b.round + ".", { round: b.round })
    if (b.goal.kind === "halten" && b.round > b.goal.rounds) {
        for (const o of foesOf(b)) b.fallen.push({ id: o.kind, lv: o.lv, elite: o.elite, how: "geflohen", extra: !!o.mem.extra, by: "andere" })
        b.units = b.units.filter(u => u.side === 0)
        b.wait = []
        return finish(b, "sieg", "Du hast lange genug durchgehalten. Sie geben auf und ziehen ab.", out)
    }
    // If the field is empty, the next ones come immediately: usually one, with two waves the whole second one
    const come = b.wait.filter(w => w.round <= b.round), now = come.length || foesOf(b).length ? come : b.goal.waves ? b.wait : b.wait.slice(0, 1)
    b.wait = b.wait.filter(w => !now.includes(w))
    for (const w of now) arrive(b, w, null, out)
    // Escalation
    const late = lateRound(b)
    if (late === RAGE.warn) say(out, "ton", "Weit weg hebt der Ton an. Wenn das hier nicht bald endet, wird es für alle schlimmer.", { round: b.round })
    if (late === RAGE.from) { say(out, "ton", "Der Ton ist da. Deine Gegner werden mit jeder Runde wilder, und niemand kann sich mehr verstecken.", { round: b.round }); if (h.hidden) reveal(b, out, "Der Ton zeigt mit dem Finger auf dich.") }
    if (late >= RAGE.tone) { const n = Math.max(1, Math.round(h.hpMax * RAGE.toneHurt * (late - RAGE.tone + 1))); say(out, "schaden", "Der Ton frisst sich durch deinen Kopf: " + n + " Schaden.", { to: [1], cells: [spot(h)], dmg: n }); wound(b, h, n, out, { by: 0 }) }
    if (settle(b, out)) return true
    // New round for the player character
    k.turn = {}
    k.ready = null
    h.duck = false
    if (h.status.regen) healUp(b, h, heroHeal(b, k.regen || use("salbe").act.regen), out, "Die Salbe wirkt")
    const gone = tickGood(h)
    if (gone.includes("verborgen")) { h.hidden = false; b.seen = spot(h); say(out, "entdeckt", "Dein Versteck hält nicht länger.", { to: [1], cells: [spot(h)] }) }
    let ap = h.apMax - shockCost(h) - (k.debt || 0)
    k.debt = 0
    if (k.fx.uhrwerk && b.round % UNIQUE.uhrwerk.every === 0) { ap += UNIQUE.uhrwerk.ap; say(out, "ap", "Die Uhr schlägt rückwärts: +" + UNIQUE.uhrwerk.ap + " Aktionspunkte.", { to: [1], ap: UNIQUE.uhrwerk.ap }) }
    if (k.dose > 0) { k.dose--; k.turn.dose = true }
    h.ap = Math.max(2, ap)
    for (const one of k.abilities) if (one.wait > 0) one.wait--
    for (const slot of ["prim", "sek", "nah"]) { const w = k.weapons[slot], sun = w ? fxOf(w.stats, "sonnig") : null; if (sun && w.rounds < w.stats.mag) w.rounds = Math.min(w.stats.mag, w.rounds + sun.cells) }
    if (k.rules.zweiteluft && h.hp < h.hpMax * k.rules.zweiteluft.below) healUp(b, h, h.hpMax * k.rules.zweiteluft.heal, out, "Noch ein Winter")
    suffer(b, h, out)
    if (settle(b, out)) return true
    planAll(b)
    b.trail = [spot(h)]
    b.moved = 0
    return false
}
// The player character's round is over: set the order of the others
export function closeTurn(b) {
    tickBad(heroOf(b))
    b.turn = "gegner"
    b.queue = friendsOf(b).filter(u => u.uid !== 1).map(u => u.uid).concat(foesOf(b).map(u => u.uid))
}

export function enemyStep(battle) {
    if (battle.result || battle.turn !== "gegner") return { battle, items: [], done: true }
    const b = sketch(battle), out = []
    while (b.queue.length && !unitOf(b, b.queue[0])) b.queue.shift()
    if (b.queue.length) { const u = unitOf(b, b.queue.shift()); b.actor = u.uid; if (u.side === 1) runFoe(b, u, out); else runAlly(b, u, out); b.actor = 0 }
    if (!settle(b, out) && !b.queue.some(uid => unitOf(b, uid))) openRound(b, out)
    remember(b, out)
    return { battle: b, items: out, done: b.turn !== "gegner" }
}

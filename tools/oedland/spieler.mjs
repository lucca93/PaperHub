// Simple, sensible test player for fights, with matching sample characters. It only uses the public views of kampf.mjs,
// exactly like a person in front of the screen, and has no randomness of its own: same fight, same decision.
//   choose(battle, style, mood)           → next action of the player character, always a permitted one     style: gewehr | nahkampf | technik | heimlichkeit (omitted: according to the weapon in hand)
//                                           mood: { heal: share of hit points below which it heals, cover: weight of cover }, CALM if omitted
//   STYLES[style]                         → origin, order of attributes and talents, preferred weapon types per slot
//   makeFighter(d, style, level, wish)    → fills d with hero, goods, trip for startBattle, equipped to match the level from rollItem     wish: { difficulty, share: share of hit points at the start }
//   makeWish(d, level, kind, wish)        → fight for this level     kind: leicht | normal | schwer | elite | boss
//   fight(d, wish, style, watch)          → result of finishBattle, plus share (remaining hit points), steps, last (last state)
import { abilityOptions, act, attackOptions, duckView, enemyGroup, enemyStep, finishBattle, hereView, moveOptions, reloadView, startBattle, swapView, useOptions } from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { attach, fits, makeMod, powerOf, rollItem, weaponStats } from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { ACTIONS, heroStats, newHero, startGoods } from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { MODS } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"
import { foe, isBoss } from "../../modules/ch.paperhub.oedland/rules/data/gegner.mjs"
import { REGIONS, ZONE_GROUNDS } from "../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { chance, pick } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"

// ---- Play styles

export const STYLES = {
    gewehr: {
        origin: "kaserne", attrs: ["wa", "gl", "be", "au"], prim: ["gewehr", "auto"], sek: ["pistole"], nah: ["nah"], hand: "prim",
        talents: ["fe_hand", "fe_hand", "fe_hand", "fe_mass", "fe_mass", "fe_mass", "ue_fleisch", "fe_griff", "fe_dauer", "fe_kopf", "ue_fleisch", "ue_fleisch", "fe_bereit", "fe_dauer", "ue_zaehne", "fe_korrektur", "fe_korrektur", "fe_bereit", "fe_standbein", "ue_faehrte", "ue_faehrte", "fe_griff", "fe_griff", "me_haende", "me_notverband", "me_haende", "me_haende", "me_anatomie", "me_anatomie", "me_anatomie", "me_nachsorge", "me_nachsorge", "me_stimulans", "me_stimulans", "fe_dauer", "fe_korrektur", "me_stimulans", "me_nachsorge", "me_abwehr", "me_abwehr"]
    },
    nahkampf: {
        origin: "wildnis", attrs: ["st", "au", "be", "gl"], prim: ["pistole", "flinte"], sek: ["pistole", "improv"], nah: ["nah"], hand: "nah",
        talents: ["na_eisen", "na_eisen", "na_eisen", "na_wucht", "na_haut", "na_haut", "ue_fleisch", "na_haut", "na_wucht", "na_rundum", "ue_fleisch", "ue_fleisch", "na_wege", "na_antwort", "ue_zaehne", "na_antwort", "na_weiter", "na_weiter", "na_rundum", "na_schritt", "na_wunden", "na_wunden", "na_wunden", "na_wege", "na_wege", "me_haende", "me_haende", "me_haende", "me_notverband", "me_anatomie", "me_nachsorge", "me_nachsorge", "me_nachsorge", "me_stimulans", "ue_faehrte", "ue_blei", "ue_blei", "ue_blei", "ue_faehrte", "me_stimulans"]
    },
    technik: {
        origin: "werkhof", attrs: ["te", "wa", "au", "be"], prim: ["energie", "improv", "auto"], sek: ["pistole", "energie"], nah: ["nah"], hand: "prim",
        talents: ["te_draht", "te_draht", "te_draht", "te_stoer", "te_geschuetz", "te_nichts", "ue_fleisch", "te_strich", "te_strich", "te_rest", "ue_fleisch", "te_rest", "te_rest", "te_schrauben", "te_schrauben", "te_schrauben", "te_nichts", "ue_fleisch", "te_ausbau", "te_zwilling", "fe_hand", "fe_hand", "fe_hand", "ue_zaehne", "ue_faehrte", "ue_fallen", "ue_fallen", "fe_mass", "me_haende", "me_haende", "me_haende", "me_notverband", "me_anatomie", "me_anatomie", "me_nachsorge", "me_stimulans", "me_stimulans", "me_stimulans", "me_nachsorge", "me_nachsorge"]
    },
    heimlichkeit: {
        origin: "kurier", attrs: ["be", "gl", "wa", "au"], prim: ["pistole", "gewehr"], sek: ["improv", "pistole"], nah: ["nah"], hand: "prim",
        talents: ["he_sohlen", "he_sohlen", "he_sohlen", "he_hinterhalt", "he_hinterhalt", "he_hinterhalt", "ue_fleisch", "he_stelle", "he_stelle", "he_stelle", "ue_fleisch", "he_schatten", "he_kehle", "he_kehle", "he_schatten", "ue_fleisch", "he_schatten", "he_lang", "he_lang", "he_niemand", "he_rauch", "he_rauch", "me_haende", "me_haende", "me_haende", "me_notverband", "me_anatomie", "me_anatomie", "me_anatomie", "ue_zaehne", "me_nachsorge", "me_nachsorge", "na_eisen", "na_eisen", "na_eisen", "na_wucht", "me_stimulans", "me_stimulans", "me_stimulans", "me_nachsorge"]
    }
}

// ---- Sample characters

const SLOT_OF = { helm: "helm", koerper: "koerper", hose: "hose", hand: "hand", schuh: "schuh", ruck: "ruck", zub1: "zub", zub2: "zub" }
// The best out of a few finds, as it would lie in the stash after a few expeditions
function bestOf(d, wish, count, bonus, instead) {
    let best = instead || null
    for (let i = 0; i < count; i++) { const found = rollItem(d, wish); if (found && (!best || powerOf(found, bonus) > powerOf(best, bonus))) best = found }
    if (best && best.k === "w") best.dur = weaponStats(best, bonus).durMax
    return best
}
function fitOut(d, weapon, level, bonus) {
    let w = weapon
    const slots = Object.keys(w.mods), count = Math.min(slots.length, 1 + Math.floor(level / 4))
    for (const slot of slots.slice(0, count)) {
        const list = MODS.filter(m => m.from <= level && m.slot === slot && !fits(w, slot, { k: "m", base: m.id }))
        for (let i = 0; i < 3 && list.length; i++) { const next = attach(w, slot, makeMod(d, { base: pick(d, list).id, q: Math.min(4, 1 + Math.floor(level / 10) + (i === 2 && level > 5 ? 1 : 0)) })).weapon; if (powerOf(next, bonus) > powerOf(w, bonus)) w = next }
    }
    return Object.assign({}, w, { rounds: weaponStats(w, bonus).mag })
}
export function makeFighter(d, style, level, wish) {
    const s = STYLES[style], hero = newHero(d, { name: "Probe", origin: s.origin }), state = Object.assign(d, { difficulty: wish && wish.difficulty || "normal", hero, goods: startGoods(s.origin), base: null, trip: null, battle: null })
    hero.level = level
    hero.talentPoints = level
    hero.attrPoints = Math.floor(level / 3)
    for (let i = 0; hero.attrPoints > 0 && i < 40; i++) ACTIONS["held.attribut"].run(state, { id: s.attrs[i % (i < 12 ? 2 : 4)] }, [])
    let open = s.talents.slice()
    for (let turn = 0; turn < 4; turn++) open = open.filter(id => hero.talentPoints > 0 ? typeof ACTIONS["held.talent"].run(state, { id }, []) === "string" : true)
    if (level > 1) {
        const finds = 3 + Math.min(4, Math.floor(level / 6))
        for (const slot of Object.keys(SLOT_OF)) hero.equip[slot] = bestOf(d, { lv: level, kinds: ["g"], slots: [SLOT_OF[slot]], maxRar: 4 }, finds, null, hero.equip[slot])
        const bonus = heroStats(state, { weapons: false }).all
        // Whole runs (simulation.mjs) show: from about level 8 you almost always hold a unique item or something similarly good
        for (const slot of ["prim", "sek", "nah"]) { const found = bestOf(d, { lv: level, kinds: ["w"], classes: s[slot], minRar: level >= 8 && slot === s.hand ? 3 : 0, maxRar: 4 }, finds, bonus, hero.equip[slot]); if (found) hero.equip[slot] = fitOut(d, found, level, bonus) }
    }
    hero.active = [s.hand, "prim", "sek", "nah"].filter(slot => hero.equip[slot])[0]
    hero.hp = Math.max(1, Math.round(heroStats(state).hpMax * (wish && wish.share || 1)))
    hero.belt = [{ id: "binde", n: 3 }, level >= 8 ? { id: "tasche", n: 1 } : null, { id: "splitter", n: level >= 4 ? 2 : 1 }, level >= 10 ? { id: "eisen", n: 1 } : null]
    state.goods.ammo = { kurz: 400, lang: 400, schrot: 400, zelle: 400, bolzen: 400 }
    state.trip = { items: [], goods: { money: 0, mats: {}, ammo: {}, uses: {} }, steps: 3, saved: {} }
    return state
}
// Enemies from a region of this level. From level 12 every second time from another region, because its tiers II and III also raise early enemies.
export function makeWish(d, level, kind, wish) {
    const home = REGIONS.filter(one => one.ground && level >= one.from && level <= one.to + 1), wide = REGIONS.filter(one => one.ground), region = home.length && !(level >= 12 && chance(d, 50)) ? pick(d, home) : level >= 12 ? pick(d, wide) : home[0]
    const size = kind === "elite" || kind === "boss" ? kind === "boss" ? "leicht" : "normal" : kind, list = enemyGroup(d, { pool: region.enemies, lv: level, size, elites: kind === "elite" ? 1 : 0 })
    const enemies = kind === "boss" ? [{ id: region.boss, lv: level + 1, elite: null }].concat(list.slice(0, 1)) : list
    return Object.assign({ enemies, region: region.id, ground: region.id === "grauzone" ? pick(d, ZONE_GROUNDS) : region.ground }, wish || null)
}

// ---- Deciding

const far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
const HARMFUL = ["feuer", "gift", "strahlung"]
const HEAL = ["tasche", "binde", "salbe"], BOMBS = ["splitter", "brandsatz", "stoerdose"]
const CALM = { heal: 0.5, cover: 1 }
export function choose(b, style, mood) {
    const own = mood || CALM
    const h = b.units[0], foes = b.units.filter(u => u.side === 1), k = b.kit, held = k.weapons[k.active], close = !held || held.stats.close, sneaks = style === "heimlichkeit"
    if (!foes.length) return { type: "ende" }
    const can = id => { const v = k.abilities.some(e => e.id === id && e.wait === 0 && e.uses !== 0) ? abilityOptions(b, id) : null; return v && !v.reason ? v : null }
    const byUid = uid => { for (const u of foes) if (u.uid === uid) return u; return null }
    const nearest = p => { let n = 9; for (const u of foes) n = Math.min(n, far(u, p)); return n }
    // Value of an expected damage: dangerous enemies first, defeating counts extra
    const worth = (u, dmg) => Math.min(dmg, u.hp) / u.hpMax * 40 * foe(u.kind).threat * (u.intent && u.intent.loot ? 1.4 : 1)
    const gain = t => { const u = byUid(t.uid); return u ? worth(u, t.expect) + t.kills / 100 * 22 : 0 }
    const share = h.hp / h.hpMax, close1 = nearest(h), tough = foes.some(u => isBoss(u.kind) || u.elite.length) || foes.length > 3

    // Heal
    if (share < own.heal) {
        for (const id of ["notverband", "zaehne"]) if (can(id)) return { type: "faehigkeit", id }
        for (const id of HEAL) for (let at = 0; at < k.belt.length; at++) if (k.belt[at] && k.belt[at].id === id && (id !== "tasche" || share < 0.38) && !useOptions(b, at).reason) return { type: "mittel", at }
    }
    // Set up. Against a boss one after the other, otherwise right at the start
    const stands = b.units.some(u => u.kind === "geschuetz")
    if (foes.some(u => isBoss(u.kind)) ? !stands : b.round <= 3) {
        const turret = can("geschuetz")
        if (turret && turret.targets.length) {
            const off = p => { let n = 9; for (const u of foes) n = Math.min(n, Math.abs(far(u, p) - 4)); return n }
            let best = turret.targets[0]
            for (const t of turret.targets) if (off(t) < off(best)) best = t
            return { type: "faehigkeit", id: "geschuetz", x: best.x, y: best.y }
        }
    }
    if (tough && share > 0.4 && can("stimulans")) return { type: "faehigkeit", id: "stimulans" }
    if (tough && close1 <= 4 && !h.status.eisen) for (let at = 0; at < k.belt.length; at++) if (k.belt[at] && k.belt[at].id === "eisen" && !useOptions(b, at).reason) return { type: "mittel", at }
    if (tough && h.ap >= 6) {
        const track = can("faehrte")
        if (track) for (const t of track.targets) { const u = byUid(t.uid); if (!t.reason && !u.status.mark && (isBoss(u.kind) || u.hp > u.hpMax * 0.6)) return { type: "faehigkeit", id: "faehrte", uid: u.uid } }
    }
    // Area attacks, if it is worth it and nobody wrong stands next to it
    const area = v => {
        let best = null
        for (const t of v.targets) {
            if (t.hits.some(x => x.uid === 1)) continue
            let sum = 0
            for (const x of t.hits) { const u = byUid(x.uid); if (u) sum += worth(u, (x.min + x.max) / 2) + (x.min >= u.hp ? 18 : 0) }
            if (!best || sum > best.sum) best = { sum, t }
        }
        return best && best.sum / Math.max(1, v.ap) > 8 ? best.t : null
    }
    if (!h.hidden) {
        for (const id of ["stoerimpuls", "werfer"]) { const v = can(id), t = v ? area(v) : null; if (t) return { type: "faehigkeit", id, x: t.x, y: t.y } }
        for (let at = 0; at < k.belt.length; at++) if (k.belt[at] && BOMBS.includes(k.belt[at].id)) { const v = useOptions(b, at), t = v.reason ? null : area(v); if (t) return { type: "mittel", at, x: t.x, y: t.y } }
    }
    const ways = moveOptions(b), here = hereView(b)
    // Approach from hiding and stab
    if (h.hidden && sneaks && k.abilities.some(e => e.id === "kehlschnitt" && e.wait === 0)) {
        const v = abilityOptions(b, "kehlschnitt"), blade = k.weapons.nah ? k.weapons.nah.stats : null
        if (blade && v.ap && !v.targets.some(t => !t.reason && t.kills > 40)) {
            let best = null
            for (const p of ways) if (p.danger < 2 && p.ap + v.ap <= h.ap) for (const u of foes) if (far(p, u) <= blade.range) { const value = worth(u, (blade.min + blade.max) * blade.shots * 2) - p.ap; if (!best || value > best.value) best = { value, p } }
            if (best && best.value > 8 && (best.p.x !== h.x || best.p.y !== h.y)) return { type: "zug", x: best.p.x, y: best.p.y }
        }
    }
    // Choose a position: effect from there, cover, danger
    const lie = p => -(p.danger === 2 ? 70 : p.danger === 1 ? 14 : 0) + (p.seen ? (close ? 2 : 6) * own.cover * p.cover : 0) - p.ap * 0.6 - (close ? 0 : foes.reduce((n, u) => n + (far(u, p) <= 1 ? 7 : 0), 0))
    const rounds = held && held.stats.mag ? Math.floor(held.rounds / held.stats.use) : 9
    let best = null
    const weigh = p => {
        let w = 0, target = null
        for (const t of attackOptions(b, p === here ? undefined : p)) {
            if (t.uid < 0 || t.reason) continue
            const u = byUid(t.uid), n = Math.min(rounds, Math.floor((h.ap - p.ap) / t.ap)), v = n < 1 ? 0 : worth(u, t.expect * n) + (t.expect * n >= u.hp ? 22 : 0) + (t.kills > 60 ? 6 : 0)
            if (v > w) { w = v; target = t }
        }
        const sum = w + lie(p)
        if (!best || sum > best.sum + (p === here ? 0 : 1.5)) best = { sum, p, target, w }
    }
    weigh(here)
    const ideal = close ? 1 : held.stats.best
    ways.map(p => { let n = 9; for (const u of foes) n = Math.min(n, Math.abs(far(u, p) - ideal)); return { p, v: lie(p) - n * 3 } }).sort((x, y) => y.v - x.v || x.p.y - y.p.y || x.p.x - y.p.x).slice(0, 14).forEach(one => weigh(one.p))
    // Empty magazine
    const load = reloadView(b)
    if (held && held.stats.mag && held.rounds < held.stats.use) {
        if (!load.reason) return { type: "nachladen" }
        for (const to of ["sek", "prim", "nah"]) if (to !== k.active && (to === "nah" || (k.weapons[to] && k.weapons[to].rounds >= k.weapons[to].stats.use)) && !swapView(b, to).reason) return { type: "wechsel", to }
    }
    if (best.p !== here && (best.w > 0 || here.danger)) return { type: "zug", x: best.p.x, y: best.p.y }
    // From here: best strike per action point, also with abilities
    if (best.target) {
        let deed = { type: "angriff", uid: best.target.uid }, rate = gain(best.target) / best.target.ap
        const over = can("ueberladen")
        if (over && h.ap >= best.target.ap + over.ap) return { type: "faehigkeit", id: "ueberladen" }
        for (const id of ["gezielt", "dauerfeuer", "wuchtschlag", "kehlschnitt"]) { const v = can(id); if (v) for (const t of v.targets) if (!t.reason) { const r = gain(t) / t.ap; if (r > rate) { rate = r; deed = { type: "faehigkeit", id, uid: t.uid } } } }
        const sweep = can("rundum")
        if (sweep && sweep.targets[0].hits.length > 1 && sweep.targets[0].hits.reduce((n, t) => n + gain(t), 0) / sweep.ap > rate) deed = { type: "faehigkeit", id: "rundum" }
        return deed
    }
    const cut = can("kehlschnitt")
    if (cut) for (const t of cut.targets) if (!t.reason) return { type: "faehigkeit", id: "kehlschnitt", uid: t.uid }
    // Nothing to hit: charge, disappear, move closer, reload, lie in wait, duck
    const charge = can("ansturm")
    if (charge) { let to = null; for (const t of charge.targets) if (!t.reason && (!to || gain(t) > gain(to))) to = t; if (to) return { type: "faehigkeit", id: "ansturm", uid: to.uid } }
    if (!h.hidden && can("verschwinden")) return { type: "faehigkeit", id: "verschwinden" }
    const least = held ? held.stats.ap : 2, blocked = h.ap >= least && !attackOptions(b).some(t => t.uid > 0 && !t.reason)
    if (blocked && h.ap > 1 && !(b.moved > 0 && close && close1 <= 3)) {
        // Melee always advances, shooters look for a clear view and otherwise move closer
        const score = p => nearest(p) * (close ? 10 : 2) - (close ? 0 : p.seen ? 30 : 0) - p.cover + p.ap * 0.1
        let to = null
        for (const p of ways) if (p.danger < 2 && (!to || score(p) < score(to))) to = p
        if (to && score(to) < score(here) - 0.5 && (close || b.moved < 4)) return { type: "zug", x: to.x, y: to.y }
    }
    if (!load.reason && load.rounds < load.mag * 0.6) return { type: "nachladen" }
    if (can("bereit")) return { type: "faehigkeit", id: "bereit" }
    if (!h.hidden && !duckView(b).reason && (here.cover > 0 || h.ap > 1)) return { type: "deckung" }
    return { type: "ende" }
}
export const stands = b => b.zones.some(z => z.x === b.units[0].x && z.y === b.units[0].y && HARMFUL.includes(z.kind))

// ---- Play a fight to the end

export const FIGHT_STEPS = 900              // no fight needs more steps, otherwise it is stuck
export function fight(d, wish, style, watch) {
    const refused = startBattle(d, wish, [])
    if (refused) throw new Error(refused)
    const start = d.battle.units[0].hp
    let b = d.battle, steps = 0
    while (!b.result && steps < FIGHT_STEPS) {
        const deed = b.turn === "held" ? choose(b, style) : null, r = deed ? act(b, deed) : enemyStep(b)
        if (deed && !r.ok) throw new Error("Rejected: " + JSON.stringify(deed) + " " + r.error)
        if (watch) watch(b, deed, r)
        b = r.battle
        steps++
    }
    if (!b.result) throw new Error("Fight does not end: " + JSON.stringify(wish) + " round " + b.round)
    d.battle = b
    const hp = b.units[0].hp, hpMax = b.units[0].hpMax
    return Object.assign(finishBattle(d, []), { share: hp / hpMax, lost: (start - hp) / hpMax, steps, last: b })
}

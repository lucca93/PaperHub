// Looks for overpowered and unplayable builds: weapon with modules, legendary quirk, clothing or set, talents. Fights with choose() from spieler.mjs.
//   node tools/oedland/bauweisen.mjs --teil waffen|sets|talente|roh|erstschlag [--stufe 20,30,40] [--kaempfe 24] [--nur id,id] [--verborgen] [--gegner boss] [--zeit 200] [--start 1]
//       waffen: every weapon and every unique item upgraded as far as possible at this level (legendary, best additions from many finds, best modules)
//       sets: the strongest weapons with each of the sets · talente: each talent tree alone, ordinary equipment · roh: every weapon with ordinary equipment, for the other end
//       erstschlag: builds that put everything into the first round: stimulants, potions, explosives, mines, mercenaries. Played with bold(), which, unlike choose(), also uses these items
//       gegner boss: against final bosses instead of ordinary groups
//       verborgen: the fight starts from hiding, as after a successful ambush
// Outliers at the top: under two rounds on average. Outliers at the bottom: under 75 % won or over ten rounds.
import { fileURLToPath } from "node:url"
import { attach, fits, makeGear, makeMod, makeWeapon, weaponStats } from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { heroStats } from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { abilityOptions, act, enemyStep, finishBattle, startBattle, useOptions } from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { GEAR, SETS, use } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { LEGENDS, UNIQUES } from "../../modules/ch.paperhub.oedland/rules/data/besonderes.mjs"
import { MODS } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"
import { TALENTS, TREES } from "../../modules/ch.paperhub.oedland/rules/data/talente.mjs"
import { WEAPONS, weapon } from "../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { STYLES, choose, fight, makeFighter, makeWish } from "./spieler.mjs"

const SLOTS = { helm: "helm", koerper: "koerper", hose: "hose", hand: "hand", schuh: "schuh", ruck: "ruck", zub1: "zub", zub2: "zub" }
const styleOf = cls => cls === "nah" ? "nahkampf" : cls === "energie" || cls === "improv" || cls === "exper" ? "technik" : cls === "pistole" ? "heimlichkeit" : "gewehr"
const mean = list => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)
// Quality of the modules reached at this level by combining
const quality = level => level >= 28 ? 5 : 4

// Damage per round from a standstill, plus a little survival: this is the build that puts everything into attack
function strength(state, item) {
    const s = heroStats(state, { weapons: false })
    return Math.log(weaponStats(item, s.all).perAp * s.apMax) + 0.25 * Math.log(s.hpMax) + 0.1 * Math.log(1 + s.armor)
}
function bestGear(state, level, item, set) {
    const hero = state.hero
    for (let round = 0; round < 2; round++) for (const slot of Object.keys(SLOTS)) {
        const pieces = GEAR.filter(one => one.slot === SLOTS[slot] && one.from <= level), own = set ? pieces.filter(one => one.set === set) : [], list = own.length ? own : pieces, uniques = set && own.length ? [] : UNIQUES.filter(one => one.kind === "g" && one.from <= level && pieces.some(each => each.id === one.base))
        let best = hero.equip[slot] && (!own.length || own.some(one => one.id === hero.equip[slot].base)) ? hero.equip[slot] : null, most = best ? strength(state, item) : -1e9
        const other = slot === "zub1" ? "zub2" : slot === "zub2" ? "zub1" : null
        const tryOn = one => { if (other && hero.equip[other] && hero.equip[other].base === one.base) return; const old = hero.equip[slot]; hero.equip[slot] = one; const now = strength(state, item); if (now > most) { most = now; best = one } else hero.equip[slot] = old }
        for (const one of list) for (let i = 0; i < 6; i++) tryOn(makeGear(state, { base: one.id, lv: level, rar: 4 }))
        for (const one of uniques) for (let i = 0; i < 3; i++) tryOn(makeGear(state, { uq: one.id, lv: level }))
        if (best) hero.equip[slot] = best
    }
}
function bestMods(state, item, q) {
    const all = heroStats(state, { weapons: false }).all
    let now = item
    for (let round = 0; round < 2; round++) for (const slot of Object.keys(item.mods)) for (const one of MODS) {
        if (one.slot !== slot || one.from > state.hero.level) continue
        const bare = attach(now, slot, null).weapon, part = makeMod(state, { base: one.id, q })
        if (fits(bare, slot, part)) continue
        const next = attach(bare, slot, part).weapon
        if (weaponStats(next, all).perAp > weaponStats(now, all).perAp) now = next
    }
    return Object.assign({}, now, { rounds: weaponStats(now, all).mag, dur: weaponStats(now, all).durMax })
}
// Character with this weapon, as strong as possible at all at this level. wish: { base | uq, leg, set }
export function makeBest(d, style, level, wish) {
    const state = makeFighter(d, style, level), all = heroStats(state, { weapons: false }).all, cls = weapon(wish.uq ? UNIQUES.filter(one => one.id === wish.uq)[0].base : wish.base).cls, slot = cls === "nah" ? "nah" : "prim"
    let item = null
    for (let i = 0; i < 30; i++) {
        const one = makeWeapon(d, wish.uq ? { uq: wish.uq, lv: level } : { base: wish.base, lv: level, rar: 4 })
        if (wish.leg && one.leg) one.leg = wish.leg
        if (!item || weaponStats(one, all).perAp > weaponStats(item, all).perAp) item = one
    }
    item = bestMods(state, item, quality(level))
    bestGear(state, level, item, wish.set)
    item = bestMods(state, item, quality(level))
    state.hero.equip[slot] = item
    state.hero.active = slot
    state.hero.hp = heroStats(state).hpMax
    return state
}
// ---- First strike

const many = (id, n) => Array(n).fill(id), MEDICINE = [...many("me_anatomie", 3), ...many("me_haende", 3), "me_notverband", ...many("me_stimulans", 3)], DRINKS = ["wachmacher", "zorn", "adler", "tasche"]
export const FIRST = [
    { id: "scharf", name: "Sniper", like: "gewehr", cls: ["gewehr"], belt: DRINKS, talents: [...many("fe_hand", 3), "fe_gezielt", ...many("fe_mass", 3), ...many("fe_griff", 3), "fe_kopf", ...many("fe_dauer", 2), ...many("fe_bereit", 2), ...many("fe_korrektur", 3), "fe_standbein", ...MEDICINE, ...many("he_sohlen", 3), ...many("he_hinterhalt", 3), "he_schatten", ...many("he_stelle", 3)] },
    { id: "salve", name: "Sustained fire", like: "gewehr", cls: ["auto"], belt: DRINKS, talents: [...many("fe_griff", 3), ...many("fe_dauer", 3), ...many("fe_hand", 3), "fe_gezielt", ...MEDICINE, ...many("fe_bereit", 2), ...many("fe_korrektur", 3), ...many("fe_mass", 3), "fe_standbein"] },
    { id: "schrot", name: "Shotgun", like: "gewehr", cls: ["flinte"], belt: DRINKS, talents: [...many("fe_griff", 3), ...many("fe_gasse", 2), ...many("fe_hand", 3), "fe_gezielt", ...MEDICINE, "fe_kopf", ...many("fe_dauer", 2), ...many("fe_bereit", 2), ...many("fe_korrektur", 3), ...many("fe_mass", 3), "fe_standbein"] },
    { id: "klinge", name: "Blade", like: "nahkampf", cls: ["nah"], set: "keiler", belt: DRINKS, talents: [...many("na_eisen", 3), ...many("na_wucht", 2), "na_wege", "na_ansturm", ...many("na_haut", 3), ...many("na_wunden", 3), ...many("na_rundum", 2), ...many("na_antwort", 2), ...many("na_weiter", 2), "na_schritt", ...MEDICINE, ...many("he_sohlen", 3), ...many("he_hinterhalt", 3)] },
    { id: "meuchler", name: "Assassin", like: "heimlichkeit", cls: ["nah"], hide: true, belt: DRINKS, talents: [...many("he_sohlen", 3), ...many("he_hinterhalt", 3), "he_weg", ...many("he_schatten", 3), ...many("he_stelle", 3), ...many("he_kehle", 2), ...many("he_lang", 2), "he_finger", "he_niemand", ...MEDICINE, ...many("na_eisen", 3), ...many("na_wucht", 2)] },
    { id: "schuetze", name: "Hidden shooter", like: "heimlichkeit", cls: ["gewehr", "pistole", "improv"], hide: true, belt: DRINKS, talents: [...many("he_sohlen", 3), ...many("he_hinterhalt", 3), "he_weg", ...many("he_schatten", 3), ...many("he_stelle", 3), ...many("he_kehle", 2), ...many("he_lang", 2), "he_finger", "he_niemand", ...MEDICINE, ...many("fe_hand", 3), ...many("fe_mass", 3)] },
    { id: "spreng", name: "Demolitions expert", like: "technik", cls: ["flinte", "auto", "gewehr"], belt: ["splitter", "brandsatz", "stoerdose", "wachmacher"], talents: [...many("ue_faehrte", 2), ...many("ue_fleisch", 3), ...many("ue_packesel", 2), ...many("ue_fallen", 2), ...many("me_haende", 3), ...many("me_anatomie", 3), "me_notverband", "me_griffe", ...many("me_stimulans", 3), ...many("me_nachsorge", 3), ...many("me_gift", 2), ...many("me_abwehr", 2), "me_dosis"] },
    { id: "ingenieur", name: "Turrets and mercenaries", like: "technik", cls: ["energie", "exper", "improv"], belt: ["wachmacher", "splitter", "zorn", "tasche"], talents: [...many("te_schrauben", 3), ...many("te_geschuetz", 2), ...many("te_draht", 3), "te_stoer", ...many("te_nichts", 2), ...many("te_strich", 2), ...many("te_rest", 3), ...many("te_ausbau", 2), "te_zwilling", ...many("ha_auftritt", 3), ...many("ha_nase", 3), "ha_feilschen", ...many("ha_mut", 2), ...many("ha_taschen", 2), ...many("ha_adressen", 2), ...many("ha_theke", 2), ...many("ha_feilschen", 2), "ha_gefallen", "ha_gefolge"] },
    { id: "exper", name: "Energy and Old World", like: "technik", cls: ["exper", "energie"], belt: DRINKS, talents: [...many("te_draht", 3), ...many("te_strich", 2), "te_stoer", ...many("te_nichts", 2), ...many("te_rest", 3), ...MEDICINE, ...many("he_sohlen", 3), ...many("he_hinterhalt", 3), "he_schatten", ...many("he_stelle", 3)] }
]
// The weapon with the highest damage per action point among these kinds, unique items included
export function pickWeapon(level, one) {
    let best = null, most = -1
    const look = wish => { const state = makeBest({ rng: 4711 + level, nextId: 1 }, "erst_" + one.id, level, Object.assign({ leg: "henker", set: one.set }, wish)), s = heroStats(state), now = s.weapon[state.hero.active].perAp; if (now > most) { most = now; best = wish } }
    for (const w of WEAPONS) if (w.from <= level && one.cls.includes(w.cls)) look({ base: w.id })
    for (const u of UNIQUES) if (u.kind === "w" && u.from <= level && one.cls.includes(weapon(u.base).cls)) look({ uq: u.id })
    return best
}
// Six different characters per build are enough, building takes longer than the fight
export function firstBuild(level, one, wish) {
    const kept = []
    return d => {
        const at = d.rng % 6, rng = d.rng
        if (!kept[at]) {
            const own = { rng: 90001 * (at + 1) + level, nextId: 1 }
            makeBest(own, "erst_" + one.id, level, Object.assign({ leg: "henker", set: one.set }, wish))
            own.hero.belt = one.belt.map(id => use(id).from <= level ? { id, n: use(id).stack } : null)
            own.goods.money = 5000
            kept[at] = JSON.stringify(own)
        }
        Object.assign(d, JSON.parse(kept[at]), { rng })
    }
}
// Like choose(), plus everything that makes the first round stronger
const far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
export function bold(b, style) {
    const h = b.units[0], k = b.kit, foes = b.units.filter(u => u.side === 1), can = id => { const v = k.abilities.some(e => e.id === id && e.wait === 0 && e.uses !== 0) ? abilityOptions(b, id) : null; return v && !v.reason && v.targets.length ? v : null }
    const packed = id => { for (let at = 0; at < k.belt.length; at++) if (k.belt[at] && k.belt[at].id === id && !useOptions(b, at).reason) return at; return -1 }
    const hire = can("anheuern")
    if (hire) return { type: "faehigkeit", id: "anheuern", x: hire.targets[0].x, y: hire.targets[0].y }
    if (can("stimulans")) return { type: "faehigkeit", id: "stimulans" }
    if (packed("wachmacher") >= 0) return { type: "mittel", at: packed("wachmacher") }
    for (const id of ["zorn", "adler"]) if (!h.status[id] && h.ap >= 5 && packed(id) >= 0) return { type: "mittel", at: packed(id) }
    const mine = can("mine")
    if (mine) {
        let best = null, most = 0
        for (const t of mine.targets) { const n = foes.filter(u => far(u, t) <= 2).length - (far(h, t) <= 1 ? 2 : 0); if (n > most) { most = n; best = t } }
        if (best) return { type: "faehigkeit", id: "mine", x: best.x, y: best.y }
    }
    return choose(b, style)
}
export function boldFight(d, wish, style) {
    startBattle(d, wish, [])
    let b = d.battle, steps = 0
    while (!b.result && steps++ < 900) {
        const deed = b.turn === "held" ? bold(b, style) : null, r = deed ? act(b, deed) : enemyStep(b)
        if (deed && !r.ok) throw new Error("Rejected: " + JSON.stringify(deed) + " " + r.error)
        b = r.battle
    }
    d.battle = b
    const share = b.units[0].hp / b.units[0].hpMax
    return Object.assign(finishBattle(d, []), { share })
}
// Fights of this level, alternately ordinary, hard and with elite enemies, started rested. more: { kind: always this kind of fight, brave: with bold() }
export function trial(build, level, count, style, hidden, from, more) {
    const kinds = more && more.kind ? [more.kind] : ["normal", "schwer", "elite"], play = more && more.brave ? boldFight : fight
    const out = []
    for (let i = 0; i < count; i++) {
        const d = { rng: ((i + from * 1000) * 7919 + level * 104729 + 17) >>> 0, nextId: 1 }
        build(d)
        const e = play(d, makeWish(d, level, kinds[i % kinds.length], hidden ? { ambush: "held" } : null), style)
        out.push({ won: e.result === "sieg" ? 1 : 0, rounds: e.rounds, share: e.result === "sieg" ? e.share : 0 })
    }
    return { n: count, won: mean(out.map(one => one.won)), rounds: mean(out.map(one => one.rounds)), rest: mean(out.map(one => one.share)), quick: mean(out.map(one => one.rounds < 2 ? 1 : 0)) }
}
// Best point of a tree first: all ranks in the order of the rows, then "Chewy meat", then the next tree
const treeTalents = tree => [].concat(...TALENTS.filter(one => one.tree === tree).map(one => Array(one.ranks).fill(one.id)), ["ue_fleisch", "ue_fleisch", "ue_fleisch"])

function main() {
    const args = process.argv.slice(2), get = (name, other) => { const at = args.indexOf("--" + name); return at < 0 ? other : args[at + 1] }, part = get("teil", "waffen"), levels = get("stufe", "20").split(",").map(Number), count = Number(get("kaempfe", 24)), only = get("nur", null), hidden = args.includes("--verborgen"), end = Date.now() + Number(get("zeit", 200)) * 1000, from = Number(get("start", 1))
    const wanted = id => !only || only.split(",").includes(id), rows = [], plain = Object.keys(STYLES)      // the parts talente and erstschlag add their own styles afterwards
    let left = 0
    const run = (name, level, style, build, sneak, brave) => { if (Date.now() > end) { left++; return } const r = trial(build, level, count, style, hidden || !!sneak, from, { kind: get("gegner", null), brave }); rows.push([name, level, r]) }
    for (const level of levels) {
        for (const style of only ? [] : plain) run("(sample figure " + style + ")", level, style, d => makeFighter(d, style, level))
        if (part === "waffen") {
            for (const one of WEAPONS) if (one.from <= level && wanted(one.id)) for (const leg of only ? LEGENDS.filter(each => each.on === "w").map(each => each.id) : ["henker"]) run(one.name + " (" + one.cls + ")" + (only ? " + " + leg : ""), level, styleOf(one.cls), d => makeBest(d, styleOf(one.cls), level, { base: one.id, leg }))
            for (const one of UNIQUES) if (one.kind === "w" && one.from <= level && wanted(one.id)) run("«" + one.name + "»", level, styleOf(weapon(one.base).cls), d => makeBest(d, styleOf(weapon(one.base).cls), level, { uq: one.id }))
        } else if (part === "sets") {
            for (const id of (only || "").split(",")) for (const set of SETS) { const special = UNIQUES.filter(one => one.id === id)[0], base = weapon(special ? special.base : id); if (!base) throw new Error("--teil sets needs --nur with IDs from data/waffen.mjs or data/besonderes.mjs, unknown: " + id); run((special || base).name + " with set " + set.name, level, styleOf(base.cls), d => makeBest(d, styleOf(base.cls), level, special ? { uq: id, set: set.id } : { base: id, leg: "henker", set: set.id })) }
        } else if (part === "talente") {
            for (const tree of TREES) for (const style of ["gewehr", "nahkampf"]) { const id = "nur_" + tree.id + "_" + style; STYLES[id] = Object.assign({}, STYLES[style], { talents: treeTalents(tree.id) }); run("only " + tree.name + ", " + style, level, style, d => makeFighter(d, id, level)) }
        } else if (part === "erstschlag") {
            for (const one of FIRST) if (wanted(one.id) && Date.now() < end) {
                STYLES["erst_" + one.id] = Object.assign({}, STYLES[one.like], { talents: one.talents })
                const wish = pickWeapon(level, one)
                run(one.name + ", " + (wish.uq ? UNIQUES.filter(each => each.id === wish.uq)[0].name : weapon(wish.base).name), level, one.like, firstBuild(level, one, wish), one.hide, true)
            }
        } else for (const one of WEAPONS) if (one.from <= level && one.from >= level - 16 && wanted(one.id)) {
            const style = styleOf(one.cls), slot = one.cls === "nah" ? "nah" : "prim"
            run(one.name + " (" + one.cls + ")", level, style, d => { const state = makeFighter(d, style, level); state.hero.equip[slot] = bestMods(state, makeWeapon(d, { base: one.id, lv: level, rar: 2 }), 2); state.hero.active = slot })
        }
    }
    rows.sort((a, b) => a[1] - b[1] || a[2].rounds - b[2].rounds || (a[0] < b[0] ? -1 : 1))
    for (const [name, level, r] of rows) console.log(String(level).padStart(2), name.padEnd(46), "rounds", r.rounds.toFixed(2).padStart(5), " won", (r.won * 100).toFixed(0).padStart(3) + " %", " left", (r.rest * 100).toFixed(0).padStart(3) + " %", " in one round", (r.quick * 100).toFixed(0).padStart(3) + " %", r.rounds < 2 ? " TOO STRONG" : r.won < 0.75 || r.rounds > 10 ? " TOO WEAK" : "")
    if (left) console.log("Time is up, " + left + " builds not played")
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()

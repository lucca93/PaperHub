// WASTELAND, loot: frequencies, bad-luck protection, unique items, notes, blueprints, crediting, views. Run: node --test tests/rules/oedland-beute.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import * as L from "../../modules/ch.paperhub.oedland/rules/beute.mjs"
import { LOOT, LOOT_RARITY, NOTE_FIND, UNIQUE_AGAIN } from "../../modules/ch.paperhub.oedland/rules/balance/tour.mjs"
import { ITEM_ROLL } from "../../modules/ch.paperhub.oedland/rules/balance/gegenstand.mjs"
import { LV_MAX } from "../../modules/ch.paperhub.oedland/rules/balance/grund.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { checkItem } from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { REGIONS } from "../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { NOTES, notesOf } from "../../modules/ch.paperhub.oedland/rules/data/notizen.mjs"
import { FOES } from "../../modules/ch.paperhub.oedland/rules/data/gegner.mjs"
import { unique } from "../../modules/ch.paperhub.oedland/rules/data/besonderes.mjs"
import { plan } from "../../modules/ch.paperhub.oedland/rules/data/plaene.mjs"
import { AMMO, weapon } from "../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { MATS, USES, gear } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { mod } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"
import { apply, check } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { tripView } from "../../modules/ch.paperhub.oedland/rules/tour.mjs"
import { endBattle, makeLife } from "../../tools/oedland/tourspieler.mjs"

const SPOTS = ["kampf", "elite", "boss", "fund", "versteck", "raetsel", "ziel"]
function clean(value, path) {
    if (typeof value === "string") assert.ok(!/undefined|NaN|\[object|\bnull\b|!(?!»)|ß|\s\s|\.\.|,\./.test(value), path + ": " + value)
    else if (value === undefined || Number.isNaN(value)) assert.fail(path + " fehlt")
    else if (value && typeof value === "object") for (const key of Object.keys(value)) if (key !== "item" && key !== "action") clean(value[key], path + "." + key)
}
const known = (list, id) => list.some(one => one.id === id)
function sound(loot, where) {
    assert.deepEqual(Object.keys(loot).sort(), Object.keys(L.noLoot()).sort())
    assert.deepEqual(JSON.parse(JSON.stringify(loot)), loot, where + " ist kein reines JSON")
    for (const item of loot.items) assert.equal(checkItem(item), "", where)
    assert.ok(Number.isInteger(loot.money) && loot.money >= 0, where)
    for (const [bag, list] of [[loot.mats, MATS], [loot.ammo, AMMO], [loot.uses, USES]]) for (const id of Object.keys(bag)) assert.ok(known(list, id) && Number.isInteger(bag[id]) && bag[id] > 0, where + " " + id + " " + bag[id])
    assert.ok(loot.plan === null || plan(loot.plan), where)
    assert.ok(loot.note === null || known(NOTES, loot.note), where)
}
const fresh = (seed, more) => makeLife(seed, Object.assign({ level: 20 }, more))
const rank = item => item.uq ? 5 : L.rankOfItem(item)

test("Fundglück ist zu spüren: mehr und bessere Gegenstände", () => {
    const N = 4000, run = luck => { const d = fresh(11); let n = 0, good = 0; for (let i = 0; i < N; i++) for (const one of L.dropFor(d, { spot: "kampf", enemies: [{ id: "pluenderer" }, { id: "pluenderer" }], region: "gleis7", lv: 12, luck }).items) { n++; if (rank(one) >= 2) good++ } return { n: n / N, good: good / N } }
    const plain = run(0), lucky = run(12)
    assert.ok(lucky.n > plain.n * 1.1, "Gegenstände je Kampf " + plain.n + " und " + lucky.n)
    assert.ok(lucky.good > plain.good * 1.2, "Selten und besser je Kampf " + plain.good + " und " + lucky.good)
})
test("Jedes Gebiet hält, was sein Beutetext verspricht", () => {
    const N = 900, slot = id => one => one.k === "m" && mod(one.base).slot === id, base = ids => one => ids.indexOf(one.base) >= 0
    const share = (area, lv, kinds, hit) => { const d = fresh(area.from + 40); let n = 0; for (let i = 0; i < N; i++) { const one = L.lootItem(d, { region: area.id, lv, kinds, luck: 0 }); if (one && hit(one)) n++ } return n / N }
    const items = [["kraehenwald", ["m"], slot("griff")], ["kraehenwald", ["m"], base(["r_holz"])], ["gleis7", ["m"], slot("magazin")], ["salz", ["m"], slot("optik")], ["eisenmund", ["m"], slot("lauf")], ["eisenmund", ["m"], slot("gehaeuse")], ["halmen", ["m"], base(["m_gift", "m_brand"])], ["glasfelder", ["m"], slot("spezial")], ["glasfelder", ["g"], one => gear(one.base).set === "strahlen" || one.base === "z_geiger"], ["morgenrot", ["m"], slot("energie")]]
    for (const [id, kinds, hit] of items) {
        const area = REGIONS.filter(one => one.id === id)[0], others = REGIONS.filter(one => one.id !== id && one.id !== "grauzone"), here = share(area, area.to, kinds, hit), there = others.reduce((n, one) => n + share(one, area.to, kinds, hit), 0) / others.length
        assert.ok(here > there * 2 && here > 0.15, id + " " + kinds + ": " + here.toFixed(3) + " gegen " + there.toFixed(3))
    }
    const goal = (id, lv, hit) => { const d = fresh(lv + 7); let n = 0; for (let i = 0; i < N; i++) if (hit(L.dropFor(d, { spot: "ziel", region: id, lv, luck: 0 }))) n++; return n / N }
    const ammo = one => Object.keys(one.ammo).length > 0, uses = one => Object.keys(one.uses).length > 0
    assert.ok(goal("dornwall", 21, ammo) > goal("graupass", 21, ammo) + 0.15, "Munition in Dornwall")
    assert.ok(goal("morgenrot", 30, one => one.plan) > goal("graupass", 30, one => one.plan) * 1.7, "Baupläne in Morgenrot")
    assert.ok(goal("tiefenruh", 30, uses) > goal("graupass", 30, uses) + 0.15, "Vorräte in Tiefenruh")
})

test("Jede Quelle in jedem Gebiet auf jeder Gefahrenstufe liefert Gültiges", () => {
    for (const area of REGIONS) for (let stage = 1; stage <= 3; stage++) {
        const d = fresh(stage * 13 + area.from), lv = Math.min(LV_MAX, area.to + (stage - 1) * 12), foes = FOES.filter(one => !one.boss).slice(0, 40)
        for (const spot of SPOTS) for (let i = 0; i < 3; i++) {
            const enemies = spot === "kampf" || spot === "elite" ? [{ id: foes[(i * 7 + stage) % foes.length].id, elite: spot === "elite" }] : spot === "boss" ? [{ id: Object.keys(L.BOSS_UNIQUE)[(i + stage) % 12] }] : undefined
            const loot = L.dropFor(d, { spot, enemies, region: area.id, lv, stage }), where = area.name + " " + stage + " " + spot
            sound(loot, where)
            assert.ok(loot.items.length >= LOOT[spot].items, where)
            for (const item of loot.items) assert.ok(item.k === "m" || item.uq || item.lv <= lv + ITEM_ROLL.levelHi, where + ": Stufe " + item.lv + " über " + lv)
            if (LOOT[spot].min) assert.ok(loot.items.some(item => rank(item) >= LOOT[spot].min), where + " ohne Mindestseltenheit")
        }
    }
})

test("Seltenes erst ab seiner Stufe", () => {
    for (const lv of [1, 2, 4, 5, 10, 14, 15]) {
        const d = fresh(lv)
        for (let i = 0; i < 150; i++) { const r = L.rankOfItem(L.lootItem(d, { region: "rosthain", lv, luck: 0 })); assert.ok(lv >= ITEM_ROLL.rarityFrom[r], "Rang " + r + " auf Stufe " + lv) }
    }
})

test("Pechschutz: Nach spätestens so vielen Funden kommt das Seltene sicher", () => {
    const d = fresh(5), since = { 2: 0, 3: 0, 4: 0 }, longest = { 2: 0, 3: 0, 4: 0 }, seen = { 2: 0, 3: 0, 4: 0 }, n = 5000
    for (let i = 0; i < n; i++) {
        const r = L.rankOfItem(L.lootItem(d, { region: "gleis7", lv: 20, luck: 0 }))
        for (const at of [2, 3, 4]) { if (r >= at) { since[at] = 0; seen[at]++ } else since[at]++; if (since[at] > longest[at]) longest[at] = since[at] }
        for (const at of [2, 3, 4]) assert.equal(d.world.flags["pech" + at], since[at])
    }
    for (const at of [2, 3, 4]) { assert.ok(longest[at] <= LOOT_RARITY.pity[at][1], "Rang " + at + ": " + longest[at]); assert.ok(seen[at] >= Math.floor(n / LOOT_RARITY.pity[at][1])) }
    // Exactly at the limit it is certain
    for (const at of [2, 3, 4]) for (let seed = 1; seed < 30; seed++) { const one = fresh(seed % 3 + 1); one.rng = seed * 991; one.world.flags["pech" + at] = LOOT_RARITY.pity[at][1]; assert.ok(L.rankOfItem(L.lootItem(one, { region: "gleis7", lv: 20, luck: 0 })) >= at) }
})

test("Fundglück und Gefahrenstufe heben die Seltenheit", () => {
    const mean = wish => { const d = fresh(8); let sum = 0; for (let i = 0; i < 1500; i++) { d.world.flags = {}; sum += L.rankOfItem(L.lootItem(d, Object.assign({ region: "gleis7", lv: 20, luck: 0 }, wish))) } return sum / 1500 }
    const base = mean({})
    assert.ok(mean({ luck: 60 }) > base * 1.12)
    assert.ok(mean({ stage: 3 }) > base)
    assert.ok(mean({ boost: 3 }) > base * 1.05)
})

test("Häufigkeiten aus 2000 Beutezügen bleiben im Rahmen der Leitlinie", () => {
    // Here without luck, elite enemies and final boss, hence at the lower limit. A raid as measurements of whole journeys show on average: three fights, two sites, a good event, sometimes a puzzle or hiding place, finally the objective
    const d = fresh(77), n = 2000, by = [0, 0, 0, 0, 0, 0], trips = [0, 0, 0, 0, 0, 0]
    const group = FOES.filter(one => !one.boss && one.fam === "mensch").slice(0, 2).map(one => ({ id: one.id }))
    let items = 0
    for (let i = 0; i < n; i++) {
        const area = REGIONS[4 + i % 6], lv = 15 + i % 20, best = [0, 0, 0, 0, 0, 0], take = loot => { for (const item of loot.items) { items++; by[rank(item)]++; best[rank(item)] = 1 } }
        for (let k = 0; k < 3; k++) take(L.dropFor(d, { spot: "kampf", enemies: group, region: area.id, lv, luck: 0 }))
        take(L.dropFor(d, { spot: "fund", items: 1, region: area.id, lv, luck: 0 }))
        take(L.dropFor(d, { spot: "fund", items: 1, region: area.id, lv, luck: 0 }))
        if (i % 2) take(L.dropFor(d, { spot: "raetsel", region: area.id, lv, luck: 0 }))
        if (i % 5 === 0) take(L.dropFor(d, { spot: "versteck", region: area.id, lv, luck: 0 }))
        take(L.dropFor(d, { spot: "ziel", region: area.id, lv, luck: 0 }))
        for (let r = 0; r < 6; r++) if (best.slice(r).some(one => one)) trips[r]++
    }
    const per = r => by.slice(r).reduce((sum, one) => sum + one, 0) / n
    assert.ok(items / n >= 6 && items / n <= 10, "Gegenstände je Zug: " + items / n)
    assert.ok(per(2) >= 0.6 && per(2) <= 1.6, "Selten und besser je Zug: " + per(2))
    assert.ok(trips[3] / n >= 0.2 && trips[3] / n <= 0.45, "Züge mit Episch: " + trips[3] / n)
    assert.ok(trips[4] / n >= 0.03 && trips[4] / n <= 0.14, "Züge mit Legendär: " + trips[4] / n)
    assert.ok(by[0] > by[1] * 0.6 && by[1] > by[2] && by[2] > by[3] && by[3] > by[4], by.join(" "))
})

test("Einzigartige Stücke: jeder Endgegner das seine, beim ersten Sieg sicher, danach selten", () => {
    const bosses = Object.keys(L.BOSS_UNIQUE)
    assert.equal(new Set(Object.values(L.BOSS_UNIQUE)).size, bosses.length)
    for (const area of REGIONS) if (area.boss) assert.ok(L.BOSS_UNIQUE[area.boss], area.name + ": " + area.boss)
    let again = 0, tries = 0
    for (const id of bosses) {
        const want = L.BOSS_UNIQUE[id], d = fresh(3, { level: 30 })
        d.rng = 4711 + tries * 97
        assert.equal(L.hasFound(d, want), false)
        const first = L.dropFor(d, { enemy: id, region: "rosthain", lv: 30 })
        assert.equal(first.items[0].uq, want, id)
        assert.ok(first.items[0].lv >= unique(want).from)
        assert.equal(first.items.filter(item => item.uq).length, 1)
        assert.equal(L.hasFound(d, want), true)
        for (let i = 0; i < 60; i++) { tries++; for (const item of L.dropFor(d, { enemy: id, region: "rosthain", lv: 30 }).items) if (item.uq) { assert.equal(item.uq, want); again++ } }
    }
    assert.ok(again / tries > UNIQUE_AGAIN / 250 && again / tries < UNIQUE_AGAIN / 50, "Noch einmal: " + again + " von " + tries)
})

test("Einzigartiges in Verstecken: passend zum Gebiet, sonst nirgends", () => {
    for (const [id, want] of [["glasfelder", "u_gelb"], ["dornwall", "u_dornwall"], ["halmen", "u_naht"]]) {
        const d = fresh(4, { level: 30 }), found = {}
        for (let i = 0; i < 400; i++) for (const item of L.dropFor(d, { spot: "versteck", region: id, lv: 30 }).items) if (item.uq) found[item.uq] = (found[item.uq] || 0) + 1
        assert.deepEqual(Object.keys(found), [want], id)
        const low = fresh(4, { level: 1 })
        for (let i = 0; i < 150; i++) for (const item of L.dropFor(low, { spot: "versteck", region: id, lv: 5 }).items) assert.ok(!item.uq, "Zu früh: " + item.uq)
    }
    const d = fresh(6)
    for (let i = 0; i < 300; i++) for (const spot of ["kampf", "elite", "fund", "raetsel", "ziel"]) for (const item of L.dropFor(d, { spot, enemies: undefined, region: "glasfelder", lv: 40 }).items) assert.ok(!item.uq, spot)
})

test("Notizen: jede genau einmal, nur im eigenen Gebiet, alle auffindbar", () => {
    let all = 0
    for (const area of REGIONS) {
        const d = fresh(9), found = []
        for (let i = 0; i < 400; i++) { const id = L.dropFor(d, { spot: "versteck", region: area.id, lv: 20 }).note; if (id) { assert.ok(!found.includes(id), "Doppelt: " + id); found.push(id) } }
        const own = notesOf(area.id).map(one => one.id)
        assert.deepEqual(found.slice().sort(), own.slice().sort(), area.name)
        for (const id of own) clean(L.noteView(id), id)
        all += own.length
    }
    assert.ok(all >= 24, "Notizen in Gebieten: " + all)
    assert.equal(L.noteView("gibtsnicht"), null)
    assert.ok(NOTE_FIND.fund > 0 && !NOTE_FIND.kampf)
})

test("Baupläne: nur unbekannte, gutgeschrieben gelten sie sofort", () => {
    const d = fresh(12, { level: 30 }), learned = []
    for (let i = 0; i < 500; i++) {
        const loot = L.dropFor(d, { spot: "raetsel", plan: 100, region: "morgenrot", lv: 36 }), out = []
        if (!loot.plan) continue
        assert.ok(!learned.includes(loot.plan), "Schon bekannt: " + loot.plan)
        L.collect(d, Object.assign(L.noLoot(), { plan: loot.plan }), out)
        learned.push(loot.plan)
        assert.ok(d.base.known.includes(loot.plan))
        assert.ok(out.some(one => one.kind === "bauplan" && one.text.endsWith(".")), JSON.stringify(out))
    }
    assert.ok(learned.length >= 10, "Nur " + learned.length + " Pläne")
})

test("Wünsche: Arten, Klassen, Plätze, Grundformen, Grenzen der Seltenheit", () => {
    const d = fresh(15, { level: 30 })
    for (let i = 0; i < 60; i++) {
        assert.equal(L.lootItem(d, { region: "salz", lv: 25, kinds: ["m"] }).k, "m")
        assert.equal(L.lootItem(d, { region: "salz", lv: 25, kinds: ["w"], classes: ["flinte"] }).k, "w")
        const base = L.lootItem(d, { region: "salz", lv: 25, base: ["h_strahlen", "z_geiger"] })
        assert.ok(["h_strahlen", "z_geiger"].includes(base.base))
        const r = L.rankOfItem(L.lootItem(d, { region: "salz", lv: 25, min: 1, max: 3 }))
        assert.ok(r >= 1 && r <= 3)
    }
    const own = {}
    for (let i = 0; i < 400; i++) { const item = L.lootItem(d, { region: "salz", lv: 25, kinds: ["w"] }); own[weapon(item.base).cls] = true }
    assert.ok(Object.keys(own).length >= 5, "Nur Klassen " + Object.keys(own))
})

test("Gutschreiben: unterwegs in den Rucksack, sonst in den Vorrat, mit einem Satz je Fund", () => {
    const loot = () => Object.assign(L.noLoot(), { money: 40, mats: { schrott: 12 }, ammo: { kurz: 9 }, uses: { binde: 2 }, note: NOTES[0].id })
    const home = fresh(2), before = copy(home), out = []
    L.collect(home, loot(), out)
    assert.equal(home.goods.money, before.goods.money + 40)
    assert.equal(home.goods.mats.schrott || 0, (before.goods.mats.schrott || 0) + 12)
    assert.deepEqual(out.map(one => one.kind), ["notiz", "gewinn"])
    clean(out, "Meldungen")
    const away = copy(apply(fresh(2), { type: "tour.start", region: "rosthain", stage: 1 }).state), was = copy(away)
    L.collect(away, loot(), [])
    assert.deepEqual(away.goods.money, was.goods.money)
    assert.deepEqual(away.goods.mats, was.goods.mats)
    assert.equal(away.trip.goods.money, was.trip.goods.money + 40)
    assert.equal(away.trip.goods.ammo.kurz, (was.trip.goods.ammo.kurz || 0) + 9)
    assert.equal(L.goodsText(loot()), "40 Marken, 12 Schrott, 9 " + AMMO.filter(one => one.id === "kurz")[0].name + ", 2 × " + L.useName("binde"))
    assert.equal(L.goodsText(L.noLoot()), "")
})

test("Ansicht der Beute: Zeilen, Last, Vergleich, Zerlegewert", () => {
    let shown = 0
    for (let seed = 1; seed <= 12; seed++) {
        let state = copy(apply(fresh(seed % 4 + 1, { style: ["gewehr", "nahkampf", "technik", "heimlichkeit"][seed % 4] }), { type: "tour.start", region: "gleis7", stage: 1 }).state)
        state.rng = seed * 555
        for (const row of state.trip.layers.slice(0, -1)) for (const one of row) { one.kind = "elite"; one.hide = 0 }
        state = apply(state, { type: "tour.weg", to: 0 }).state
        const start = apply(state, { type: "tour.kampf" })
        assert.ok(start.ok, start.error)
        state = apply(endBattle(start.state, "sieg"), { type: "tour.weiter" }).state
        assert.equal(check(state), "")
        const view = L.lootView(state)
        assert.ok(view, "Keine Beute nach einem Sieg")
        clean(view, "lootView")
        assert.deepEqual(view, tripView(state).loot)
        assert.equal(view.items.length, state.trip.spot.loot.items.length)
        assert.equal(view.left, view.items.length)
        for (const row of view.items) {
            shown++
            const detail = L.lootDetail(state, { id: row.id })
            assert.ok(detail && detail.salvage)
            clean(detail.salvage, "salvage")
            assert.ok(row.kgAfter >= view.bag.weight)
            const taken = apply(state, { type: "tour.nehmen", ids: [row.id] })
            assert.ok(taken.ok, taken.error)
            assert.equal(L.lootView(taken.state).bag.weight, Math.round(row.kgAfter * 10) / 10)
        }
        assert.equal(L.lootDetail(state, { id: 999999 }), null)
    }
    assert.ok(shown >= 12)
    assert.equal(L.lootView(fresh(1)), null)
    assert.equal(L.lootDetail(fresh(1), { id: 1 }), null)
})

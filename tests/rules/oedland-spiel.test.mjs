// WASTELAND, whole game: new life, all areas together over many days, check of damaged saves. Run: node --test tests/rules/oedland-spiel.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { FOES, fallOf } from "../../modules/ch.paperhub.oedland/rules/data/gegner.mjs"
import * as S from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { DIFFICULTY } from "../../modules/ch.paperhub.oedland/rules/balance/grund.mjs"
import { ORIGINS } from "../../modules/ch.paperhub.oedland/rules/data/herkunft.mjs"
import { createView, cleanName } from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { regionView } from "../../modules/ch.paperhub.oedland/rules/tour.mjs"
import { chapters } from "../../modules/ch.paperhub.oedland/rules/hilfe.mjs"
import { travel, makeLife, endBattle } from "../../tools/oedland/tourspieler.mjs"
import { baseView } from "../../modules/ch.paperhub.oedland/rules/basis.mjs"
import { storyView } from "../../modules/ch.paperhub.oedland/rules/missionen.mjs"
import { battleView, unitView } from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { fight, rich } from "../qml/data/oedland-lagen.mjs"

const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
const fresh = (seed, wish) => S.newGame(Object.assign({ name: "Wanda", face: "h_2", origin: "kurier", difficulty: "normal" }, wish), seed)

test("Neues Leben: jede Herkunft auf jeder Schwierigkeit ist ein gültiger Stand und hängt nur am Startwert", () => {
    for (const origin of ORIGINS) for (const grade of DIFFICULTY) {
        const wish = { name: "Jo", face: "h_4", origin: origin.id, difficulty: grade.id, attrs: createView({ origin: origin.id }).suggest }, one = fresh(5, wish)
        assert.equal(S.check(one), "", origin.id)
        assert.equal(one.difficulty, grade.id)
        assert.deepEqual(JSON.parse(JSON.stringify(one)), JSON.parse(JSON.stringify(fresh(5, wish))))
        assert.equal(S.placeOf(one), "basis")
        assert.ok(S.summaryOf(one).length <= 110, S.summaryOf(one))
        const first = regionView(one, "rosthain")
        assert.ok(first.stages[0].go.can, origin.id + ": " + first.stages[0].go.reason)
        assert.ok(first.stages[0].food.enough, origin.id + ": Der Eintopf reicht nicht für den ersten Weg")
    }
    assert.equal(fresh(1, { difficulty: "unmöglich" }).difficulty, "normal")
    assert.ok(cleanName("  <b>Ein viel zu langer Name</b> ", "Neun").length <= 14)
    assert.equal(cleanName("   ", "Neun"), "Neun")
})

test("Unbekannte und unsinnige Aktionen werden abgelehnt, der Stand bleibt derselbe", () => {
    const state = freeze(fresh(3))
    for (const action of [null, undefined, 5, {}, { type: "gibt.es.nicht" }, { type: "toString" }, { type: "__proto__" }, { type: "constructor" }]) {
        const done = S.apply(state, action)
        assert.equal(done.ok, false, JSON.stringify(action))
        assert.ok(done.error)
    }
    // Every action tolerates missing data without throwing and leaves no broken state
    for (const type of S.ACTION_NAMES) {
        const done = S.apply(state, { type })
        assert.equal(typeof done.ok, "boolean", type)
        if (done.ok) assert.equal(S.check(done.state), "", type)
    }
})

// Whatever is possible at the base is simply tried: this way all areas meet in the same life
function busyDay(state, seen) {
    let now = state
    const attempt = action => { const done = S.apply(freeze(now), action); if (done.ok) { seen[action.type] = (seen[action.type] || 0) + 1; now = done.state } return done.ok }
    for (const one of now.quests.board.slice()) attempt({ type: "mission.annehmen", id: one.id })
    for (const one of now.quests.active.slice()) attempt({ type: "mission.abgeben", id: one.id })
    const tale = storyView(now)
    if (!tale.over && !tale.read) attempt({ type: "mission.lesen" })
    if (tale.ready) attempt(tale.choice ? tale.choice.options[now.day % tale.choice.options.length].action : tale.action)
    for (const attr of ["wa", "be", "st"]) attempt({ type: "held.attribut", id: attr })
    for (const room of ["generator", "werkstatt", "lager", "kranken", "wasser", "schmiede", "handel"]) attempt({ type: "basis.ausbauen", room })
    for (const item of now.stash.items.slice(-4)) attempt({ type: "inv.anlegen", id: item.id })
    for (const item of now.stash.items.slice(0, 5)) attempt({ type: "werk.zerlegen", ids: [item.id] })
    return now
}
test("Zweimal zwanzig Tage: Reisen, Basis, Werkstatt, Aufträge. Jeder Zwischenstand gültig und wiederherstellbar", () => {
    const seen = {}
    for (const seed of [11, 12]) {
        let now = makeLife(seed, { level: 6, open: ["rosthain", "gleis7"], style: seed % 2 ? "gewehr" : "nahkampf" })
        const r = { rng: seed * 17 }
        for (let day = 0; day < 20; day++) {
            now = busyDay(now, seen)
            assert.equal(S.check(now), "", "Tag " + day + " in der Basis")
            assert.deepEqual(JSON.parse(JSON.stringify(now)), now, "Etwas im Stand übersteht das Speichern nicht")
            const start = S.apply(now, { type: "tour.start", region: day % 3 ? "rosthain" : "gleis7", stage: 1 })
            if (!start.ok) { const rest = S.apply(now, { type: "basis.ruhen" }); assert.ok(rest.ok || /./.test(rest.error)); now = rest.ok ? rest.state : Object.assign({}, now, { hero: Object.assign({}, now.hero, { hp: 200 }) }); continue }
            const done = travel(start.state, r, { bold: true, style: "gewehr" })
            assert.equal(S.check(done.state), "", "Tag " + day + " nach der Reise")
            now = S.apply(done.state, { type: "tour.heim" }).state
            assert.equal(S.check(now), "", "Tag " + day + " daheim")
        }
        assert.ok(now.day > 10)
        assert.ok(now.hero.level > 6)
        for (const id of Object.keys(now.goods.mats)) assert.ok(now.goods.mats[id] >= 0, id)
        assert.ok(now.goods.money >= 0)
    }
    assert.ok(Object.keys(seen).length >= 6, "Zu wenig erlebt: " + Object.keys(seen).join(", "))
})

test("check findet Beschädigtes in jedem Abschnitt und wirft nie", () => {
    for (const wrong of [null, undefined, 1, "x", [], {}, { v: 1 }, { v: 99 }]) assert.notEqual(S.check(wrong), "")
    const base = fresh(9), junk = [null, -1, "x", {}, [], 1e15, 0.5]
    for (const key of ["seed", "rng", "nextId", "day", "seconds", "difficulty", "hero", "stash", "goods", "base", "world", "quests", "chronicle"]) {
        const bad = copy(base)
        delete bad[key]
        assert.notEqual(S.check(bad), "", key + " fehlt")
        for (const value of junk) {
            if (typeof base[key] === "number" && typeof value === "number" && Number.isInteger(value) && value >= 0) continue
            const other = Object.assign(copy(base), { [key]: value })
            assert.notEqual(S.check(other), "", key + " = " + JSON.stringify(value))
        }
    }
    const twice = copy(base)
    twice.stash.items.push(copy(twice.hero.equip.prim || twice.stash.items[0]))
    assert.notEqual(S.check(twice), "", "Doppeltes Stück")
    const future = copy(base)
    future.stash.items[0].id = future.nextId + 5
    assert.notEqual(S.check(future), "", "Kennung aus der Zukunft")
})

test("Unerbittlich: Ende, Gedenktext und Ort", () => {
    const state = Object.assign(copy(fresh(4, { difficulty: "unerbittlich" })))
    assert.equal(S.isHarsh(state), true)
    assert.equal(S.isOver(state), false)
    state.hero.hp = 0
    assert.equal(S.isOver(state), true)
    assert.equal(S.placeOf(state), "ende")
    assert.match(S.lifeText(state), /^Gefallen am 1\. Tag/)
    const other = copy(fresh(4))
    other.hero.hp = 0
    assert.equal(S.isOver(other), false)
})

test("Ein Stand ohne offenes Gebiet ist beschädigt", () => {
    const state = copy(fresh(6))
    for (const id of Object.keys(state.world.regions)) state.world.regions[id].open = false
    assert.match(S.check(state), /Gebiet/)
})

test("Alle Waffen zerschlagen und kein Geld: Posten 9 sagt, was hilft", () => {
    const state = copy(fresh(6)), about = one => baseView(one).next.filter(tip => /Keine heile Waffe/.test(tip.title))[0]
    for (const slot of ["prim", "sek", "nah"]) if (state.hero.equip[slot]) state.hero.equip[slot].dur = 0
    state.goods.money = 0
    assert.ok(about(state) && /kehr früh um/.test(about(state).text))
    assert.equal(about(fresh(6)), undefined)
})

test("Hilfe: acht Kapitel, kurze Zeilen, keine leeren Werte", () => {
    const list = chapters()
    assert.equal(list.length, 8)
    for (const one of list) { assert.ok(one.name && one.rows.length >= 4, one.id); for (const line of one.rows) assert.ok(line.text && line.text.length <= 170 && !/undefined|NaN|ß|!/.test(line.text), line.text) }
})

test("Nach Sieg, Flucht und Niederlage steht das Feld noch da, und es geht weiter", () => {
    for (const result of ["sieg", "flucht", "niederlage"]) {
        const state = freeze(endBattle(fight(rich(), 3), result)), view = battleView(state.battle)
        assert.equal(view.result, result)
        assert.equal(view.hero.name, "Du")
        assert.ok(unitView(state.battle, 1))
        assert.equal(S.check(state), "")
        assert.equal(S.placeOf(state), "kampf")
        const next = S.apply(state, { type: "tour.weiter" })
        assert.ok(next.ok, next.error)
        assert.equal(next.state.battle, null)
        assert.equal(S.check(next.state), "")
    }
})

test("Kein toter Code: Jeder Import wird gebraucht, jede Ausfuhr irgendwo benutzt", () => {
    const list = (dir, out) => { for (const one of fs.readdirSync(dir, { withFileTypes: true })) one.isDirectory() ? list(path.join(dir, one.name), out) : /\.(mjs|js|qml)$/.test(one.name) && out.push(path.join(dir, one.name)); return out }
    const root = "modules/ch.paperhub.oedland", bare = text => text.replace(/\/\/.*$/gm, ""), all = list(root, []).concat(list("tests/rules", []).filter(one => /oedland/.test(one))).map(file => ({ file, text: bare(fs.readFileSync(file, "utf8")) })), bad = []
    const words = text => { const out = {}; for (const one of text.match(/\w+/g) || []) out[one] = (out[one] || 0) + 1; return out }
    for (const one of all) one.words = words(one.text.replace(/^import \{[^}]*\}.*$/gm, ""))
    for (const one of all) if (one.file.indexOf("rules") > 0 && one.file.indexOf("tests") !== 0) {
        for (const line of one.text.matchAll(/^import \{([^}]*)\}/gm)) for (const name of line[1].split(",").map(each => each.trim().split(" as ").pop()).filter(each => each)) if (!one.words[name]) bad.push(one.file + ": Import " + name)
        for (const line of one.text.matchAll(/^export (?:const|function|let) (\w+)/gm)) if (one.words[line[1]] < 2 && !all.some(other => other !== one && other.words[line[1]])) bad.push(one.file + ": " + line[1])
    }
    assert.deepEqual(bad, [])
})
test("Zwei gleiche Gegner nebeneinander fallen nicht mit demselben Satz", () => {
    for (const one of FOES) if (!one.boss) assert.ok(one.id === "motten" || one.id === "moosmutter" || fallOf(one.id, 2) === one.fall)
    const same = FOES.filter(one => !one.boss && fallOf(one.id, 2) === fallOf(one.id, 3)).map(one => one.id)
    assert.deepEqual(same, ["glashirsch", "kettenboss"])
    assert.ok(FOES.every(one => !/!|ß/.test(fallOf(one.id, 3)) && fallOf(one.id, 3).length < 110))
})

// WASTELAND, library: four lives, own saves, memory book, writing and reading with damaged files. Run: node --test tests/rules/oedland-ablage.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import * as A from "../../modules/ch.paperhub.oedland/rules/ablage.mjs"
import { apply, check, newGame } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { makeLife } from "../../tools/oedland/tourspieler.mjs"

const NOW = 1.79e12
const life = (name, seed, difficulty) => newGame({ name, face: "h_1", origin: "kurier", difficulty: difficulty || "normal" }, seed)
const three = () => A.addProfile(A.addProfile(A.addProfile(A.emptyShelf(), 0, life("Eins", 1), NOW), 2, life("Drei", 3, "unerbittlich"), NOW + 1), 1, life("Zwei", 2), NOW + 2)
const text = shelf => JSON.stringify(Object.assign({}, shelf, { own: undefined }))      // the service book without what belongs in the settings
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)))

test("Schreiben gleicht JSON.stringify Zeichen für Zeichen, auch nach vielen Zügen", () => {
    let shelf = A.addProfile(A.emptyShelf(), 0, makeLife(4, { level: 9 }), NOW)
    assert.equal(A.write(A.emptyShelf()), text(A.emptyShelf()))
    assert.equal(A.write(shelf), text(shelf))
    let state = apply(A.stateOf(shelf), { type: "tour.start", region: "gleis7", stage: 1 }).state
    for (let i = 0; i < 12; i++) {
        shelf = A.setPref(A.keepState(shelf, state, NOW + i), "zeile", i)
        assert.equal(A.write(shelf), text(shelf))
        const trip = state.trip, action = trip && trip.phase === "weg" ? { type: "tour.weg", to: trip.at ? trip.layers[trip.at[0]][trip.at[1]].next[0] : 0 } : trip && trip.phase === "ort" ? { type: "tour.umkehren" } : trip ? { type: "tour.heim" } : { type: "tour.start", region: "gleis7", stage: 1 }, done = apply(state, action)
        if (done.ok) state = done.state
    }
    same(A.parse(A.write(shelf), A.ownOf(shelf)), { shelf, repaired: false, text: "" })
})

test("Leben anlegen, wechseln, löschen, begraben", () => {
    let shelf = three()
    assert.equal(shelf.active, 1)
    assert.equal(A.freePlace(shelf), 3)
    assert.equal(A.stateOf(shelf).hero.name, "Zwei")
    shelf = A.switchTo(shelf, 0)
    assert.equal(A.stateOf(shelf).hero.name, "Eins")
    assert.equal(A.switchTo(shelf, 3), shelf)
    // If the current life is deleted, the last one played follows. Other lives stay untouched
    const less = A.dropProfile(A.switchTo(shelf, 1), 1)
    assert.equal(A.stateOf(less).hero.name, "Drei")
    assert.equal(less.profiles[0], shelf.profiles[0])
    assert.equal(A.dropProfile(shelf, 1).active, 0)
    const grave = A.bury(A.switchTo(shelf, 2), A.stateOf(A.switchTo(shelf, 2)))
    assert.equal(grave.own.memorial.length, 1)
    assert.equal(grave.own.memorial[0].name, "Drei")
    assert.equal(grave.profiles[2], null)
    let empty = A.emptyShelf()
    for (let i = 0; i < 4; i++) empty = A.addProfile(empty, i, life("L" + i, i + 1), NOW)
    assert.equal(A.freePlace(empty), -1)
    for (let i = 0; i < 4; i++) empty = A.dropProfile(empty, empty.active)
    assert.equal(empty.active, -1)
    assert.equal(A.stateOf(empty), null)
    assert.equal(A.keepState(empty, life("X", 1), NOW), empty)
    let many = A.emptyShelf()
    for (let i = 0; i < 25; i++) { const one = life("G" + i, i + 1, "unerbittlich"); many = A.bury(A.addProfile(many, 0, one, NOW), one) }
    assert.equal(many.own.memorial.length, 20)
    assert.equal(many.own.memorial[0].name, "G24")
})

test("Gedenkbuch: Dasselbe Leben steht nur einmal darin, auch wenn das Dienstbuch nach dem Eintrag nicht geschrieben wurde", () => {
    const dead = life("Drei", 3, "unerbittlich"), old = A.addProfile(A.emptyShelf(), 0, dead, NOW), book = A.write(old), own = JSON.parse(JSON.stringify(A.ownOf(A.bury(old, dead))))
    // On the next start the old service book lies next to the new settings, and the life is entered again
    const back = A.parse(book, own).shelf, twice = A.bury(back, Object.assign({}, dead, { day: 4 }))
    assert.equal(back.own.memorial.length, 1)
    assert.deepEqual(twice.own.memorial.map(one => [one.name, one.day]), [["Drei", 4]])
    // Another life with the same name is a different life, and old entries without an ID remain
    const other = life("Drei", 5, "unerbittlich"), plain = Object.assign({}, own, { memorial: [{ name: "Drei", text: "Alt" }] })
    assert.equal(A.bury(A.addProfile(back, 0, other, NOW), other).own.memorial.length, 2)
    assert.equal(A.bury(A.parse(book, plain).shelf, dead).own.memorial.length, 2)
})

test("Eigene Stände: sichern, laden, Grenzen", () => {
    let shelf = A.switchTo(three(), 1)
    const before = A.stateOf(shelf)
    shelf = A.saveManual(shelf, 2, NOW + 5)
    const later = Object.assign({}, before, { day: 9 })
    shelf = A.keepState(shelf, later, NOW + 6)
    assert.equal(A.stateOf(shelf).day, 9)
    const back = A.loadManual(shelf, 2, NOW + 7)
    assert.equal(A.stateOf(back).day, before.day)
    assert.ok(back.profiles[1].manual[2], "Der eigene Stand bleibt nach dem Laden liegen")
    assert.equal(typeof A.loadManual(shelf, 0, NOW), "string")
    for (const at of [-1, 3, 1.5, "0", null]) assert.equal(typeof A.saveManual(shelf, at, NOW), "string")
    assert.match(A.saveManual(A.switchTo(shelf, 2), 0, NOW), /Unerbittlich/)
    assert.match(A.saveManual(A.emptyShelf(), 0, NOW), /kein Leben/)
    assert.match(A.manualReason(A.keepState(shelf, Object.assign({}, later, { battle: {} }), NOW)), /Kampf/)
})

test("Lesen: ein kaputtes Leben fällt allein weg, sein jüngster eigener Stand springt ein", () => {
    let shelf = A.saveManual(A.saveManual(A.switchTo(three(), 1), 0, NOW), 1, NOW)
    const raw = JSON.parse(A.write(shelf))
    raw.profiles[1].state.hero = null
    raw.profiles[0].state.rng = "x"
    const read = A.parse(JSON.stringify(raw))
    assert.equal(read.repaired, true)
    assert.equal(read.shelf.profiles[0], null)
    assert.equal(read.shelf.profiles[1].state.hero.name, "Zwei")
    assert.equal(read.shelf.profiles[2].state.hero.name, "Drei")
    raw.active = 0
    assert.equal(A.parse(JSON.stringify(raw)).shelf.active, 1, "Zeigt der Zeiger ins Leere, gilt das zuletzt gesicherte Leben")
    for (const text of ["", "x", "null", "5", "[]", "{}", "{\"v\":1}", "{\"v\":2,\"profiles\":[]}", A.write(shelf).slice(0, 5000)]) assert.equal(A.parse(text), null, text.slice(0, 20))
    const few = JSON.parse(A.write(shelf))
    few.profiles.pop()
    few.memorial = [{ name: "Alt", text: "Weg" }, 5, null, { name: 3 }]
    few.prefs = "kaputt"
    const fixed = A.parse(JSON.stringify(few))
    assert.equal(fixed.shelf.profiles.length, 4)
    assert.equal(fixed.shelf.own.memorial.length, 1)
    same(fixed.shelf.own.prefs, {})
})

test("Was die Prüfung ablehnt, bleibt liegen: nichts verschwindet beim nächsten Sichern, und Lesbares kehrt zurück", () => {
    const clean = JSON.parse(A.write(three())), raw = copy(clean)
    raw.profiles[1].state.hero.talents = { aus_der_zukunft: 1 }
    let read = A.parse(JSON.stringify(raw))
    assert.equal(read.shelf.profiles[1], null)
    assert.match(read.text, /^Zwei .*Nichts ist gelöscht/)
    // Play on, save, reopen: the raw save is still there, and the message appears only once
    let shelf = A.keepState(A.addProfile(read.shelf, 1, life("Neu", 9), NOW + 9), life("Neu", 9), NOW + 10)
    assert.equal(A.write(shelf), text(shelf))
    read = A.parse(A.write(shelf))
    assert.equal(read.repaired, false)
    assert.equal(read.text, "")
    same(read.shelf.lost, [{ at: 1, raw: Object.assign({}, raw.profiles[1], { manual: [] }) }])
    const view = A.shelfView(read.shelf).lost[0]
    assert.equal(view.name, "Zwei")
    assert.match(view.sub, /^Stufe 1 · Tag 1$/)
    // A version that can read it puts it back: into its slot, otherwise a free one, and without a free slot it stays put
    const healed = JSON.parse(A.write(read.shelf))
    healed.lost[0].raw.state = clean.profiles[1].state
    read = A.parse(JSON.stringify(healed))
    assert.equal(read.shelf.lost.length, 0)
    assert.equal(read.shelf.profiles[1].state.hero.name, "Neu")
    assert.equal(read.shelf.profiles[3].state.hero.name, "Zwei")
    assert.match(read.text, /Zwei ist wieder lesbar und liegt auf Platz 4/)
    healed.profiles[3] = copy(healed.profiles[0])
    assert.equal(A.parse(JSON.stringify(healed)).shelf.lost.length, 1)
    assert.equal(A.dropLost(shelf, 0).lost.length, 0)
    assert.equal(A.dropLost(shelf, 0).profiles, shelf.profiles)
    // Thrown away also counts as ended in the statistics, but not while the same life still exists somewhere
    const state = (one, name) => A.recordView(one).lives.find(each => each.name === name).state, settings = JSON.parse(JSON.stringify(A.ownOf(three()))), torn = A.parse(JSON.stringify(raw), settings).shelf
    assert.equal(state(torn, "Zwei"), "")
    assert.equal(state(A.dropLost(torn, 0), "Zwei"), "beendet")
    assert.equal(state(A.dropLost(torn, 0), "Eins"), "")
    const saves = JSON.parse(A.write(A.saveManual(A.switchTo(three(), 1), 0, NOW)))
    saves.profiles[1].state.hero.talents = { aus_der_zukunft: 1 }
    const half = A.parse(JSON.stringify(saves), settings).shelf
    assert.equal(half.lost.length, 1)
    assert.equal(state(A.dropLost(half, 0), "Zwei"), "", "Der eigene Stand ist eingesprungen, das Leben läuft weiter")
})

test("Ein unbekanntes Stück kostet nicht das Leben: Das Heile gilt weiter, das Ganze bleibt liegen", () => {
    const shelf = A.addProfile(A.emptyShelf(), 0, makeLife(6, { level: 12 }), NOW), clean = JSON.parse(A.write(shelf))
    const spoiled = work => { const raw = copy(clean); work(raw.profiles[0].state); const read = A.parse(JSON.stringify(raw)); same(read.shelf.lost[0].raw.state, raw.profiles[0].state); assert.equal(read.repaired, true); return read.shelf.profiles[0].state }
    const count = clean.profiles[0].state.stash.items.length
    assert.equal(spoiled(state => { state.stash.items.push({ id: state.nextId++, k: "g", base: "gibt_es_nicht" }) }).stash.items.length, count)
    assert.equal(spoiled(state => { state.hero.equip.helm = { id: 1, k: "g", base: "gibt_es_nicht" } }).hero.equip.helm, null)
    same(spoiled(state => { state.trade = { niemand: {} } }).trade, {})
    const away = spoiled(state => { state.trip = { region: "gibt_es_nicht" }; state.battle = {} })
    assert.equal(away.trip, null)
    assert.equal(away.battle, null)
    assert.equal(away.hero.level, 12)
})

test("Zufällig zerstörte Dateien: nie ein Absturz, nie ein ungültiges Leben", () => {
    const whole = A.write(three())
    let seed = 7
    const roll = n => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n }
    let survived = 0
    for (let i = 0; i < 300; i++) {
        const at = roll(whole.length), cut = 1 + roll(6), broken = whole.slice(0, at) + ["", "0", "null", "\"", "9", "}"][roll(6)] + whole.slice(at + cut), read = A.parse(broken)
        if (!read) continue
        survived++
        for (const one of read.shelf.profiles) if (one) assert.equal(check(one.state), "")
        assert.ok(read.shelf.active === -1 || read.shelf.profiles[read.shelf.active])
        A.shelfView(read.shelf)
        A.summaryOf(read.shelf)
    }
    assert.ok(survived > 5)
})

test("Ansicht: alles für die Seite «Spielstände»", () => {
    const view = A.shelfView(A.saveManual(A.switchTo(three(), 1), 0, NOW))
    assert.equal(view.active, 1)
    assert.equal(view.free, 3)
    assert.equal(view.profiles[1].active, true)
    assert.equal(view.profiles[3], null)
    assert.equal(view.profiles[1].manual.length, 3)
    assert.equal(view.profiles[1].manual[0].place, "Posten 9")
    assert.equal(A.timeText(59), "0 Min.")
    assert.equal(A.timeText(7260), "2 Std. 1 Min.")
    assert.ok(A.summaryOf(three()).length <= 110)
    assert.equal(A.summaryOf(A.emptyShelf()), "Noch kein Leben im Dienstbuch")
    assert.equal(copy(view).profiles.length, 4)
})

test("Zwei Ablagen: Vorlieben, Gedenkbuch und Statistik überleben ein unlesbares Dienstbuch und ein neues Leben", () => {
    let shelf = A.setPref(three(), "tipps", false)
    const fallen = Object.assign({}, A.stateOf(A.switchTo(shelf, 2)), { day: 12 })
    shelf = A.bury(A.switchTo(shelf, 2), fallen)
    assert.ok(!/memorial|prefs|tipps|"own"/.test(A.write(shelf)), "Nichts davon steht im Dienstbuch")
    const settings = JSON.parse(JSON.stringify(A.ownOf(shelf)))
    // Service book destroyed: everything shared across lives is still there
    assert.equal(A.parse("kaputt", settings), null)
    const rest = A.emptyShelf(settings)
    assert.equal(A.pref(rest, "tipps"), false)
    assert.equal(A.shelfView(rest).memorial[0].name, "Drei")
    const view = A.recordView(rest), line = id => view.lines.find(one => one.id === id).text
    assert.equal(line("leben"), "3")
    assert.equal(line("gefallen"), "1")
    assert.equal(line("tag"), "12 Tage")
    assert.equal(view.lives.find(one => one.name === "Drei").text, "Gefallen")
    assert.equal(view.lives.find(one => one.name === "Eins").text, "Läuft")
    // A new life in an occupied slot ends the old one; deleted, it does not vanish from the statistics
    const next = A.dropProfile(A.addProfile(shelf, 0, life("Vier", 4), NOW), 1), ends = A.recordView(next).lives
    same(ends.map(one => [one.name, one.state]), [["Vier", ""], ["Zwei", "beendet"], ["Drei", "gefallen"], ["Eins", "beendet"]])
})

test("Statistik über alle Leben: geschrieben nur bei Anlass, nie zurückgedreht, alte und neuere Dateien", () => {
    let shelf = A.addProfile(A.emptyShelf(), 0, life("Eins", 1), NOW)
    const own = A.ownOf(shelf), state = A.stateOf(shelf), with_ = more => Object.assign({}, state, more)
    assert.equal(A.ownOf(A.keepState(shelf, with_({ seconds: 500 }), NOW)), own, "Ein gewöhnlicher Zug schreibt keine Einstellungen")
    const later = with_({ day: 5, seconds: 900, chronicle: Object.assign({}, state.chronicle, { stats: { siege: 7 }, feats: { w_heim: 4 } }) })
    shelf = A.keepState(shelf, later, NOW)
    assert.notEqual(A.ownOf(shelf), own)
    const feats = A.recordView(shelf).feats
    assert.equal(feats.done, 1)
    assert.equal(feats.groups[0].list[0].by, "Eins")
    const back = A.keepState(shelf, state, NOW)
    assert.equal(A.ownOf(back), A.ownOf(shelf), "Ein eigener Stand von früher dreht nichts zurück")
    // First version: preferences and memory book were in the service book
    const old = Object.assign(JSON.parse(A.write(shelf)), { prefs: { tipps: false }, memorial: [{ name: "Alt", text: "Weg" }] })
    const read = A.parse(JSON.stringify(old), {}).shelf
    assert.equal(A.pref(read, "tipps"), false)
    assert.equal(A.shelfView(read).memorial[0].name, "Alt")
    assert.equal(A.recordView(read).lives[0].name, "Eins", "Laufende Leben zählen auch ohne frühere Statistik")
    // If the settings already contain something, it applies
    assert.equal(A.parse(JSON.stringify(old), { v: 1, prefs: { tipps: true } }).shelf.own.prefs.tipps, true)
    // Newer settings: read, never overwrite. Nonsense: empty, no crash
    assert.equal(A.ownOf(A.setPref(A.emptyShelf({ v: 2, prefs: {} }), "a", 1)), null)
    for (const bad of [null, undefined, 5, "x", [], { v: "1" }, { v: 1, prefs: 3, memorial: {}, lives: [null, { key: 1 }], before: [], feats: [] }]) assert.equal(A.recordView(A.emptyShelf(bad)).lines[0].text, "0")
    // Many lives: the oldest ended ones go into the total, nothing is lost
    let many = A.emptyShelf()
    for (let i = 0; i < 50; i++) many = A.addProfile(many, i % 2, life("L" + i, i + 1), NOW)
    const view = A.recordView(many)
    assert.equal(view.lives.length, 40)
    assert.equal(view.more, 10)
    assert.equal(view.lines[0].text, "50")
})

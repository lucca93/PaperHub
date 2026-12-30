import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.oedland/rules/spiel.mjs" as Spiel
import "../../modules/ch.paperhub.oedland/rules/ablage.mjs" as Ablage
import "../../modules/ch.paperhub.oedland/rules/kampf.mjs" as Kampf
import "../../modules/ch.paperhub.oedland/rules/missionen.mjs" as Orders
import "../../modules/ch.paperhub.oedland/rules/inventar.mjs" as Inv
import "../../modules/ch.paperhub.oedland/rules/tour.mjs" as Tour
import "../../modules/ch.paperhub.oedland/rules/held.mjs" as Held
import "../../modules/ch.paperhub.oedland/parts/look.mjs" as Look
import "../../tools/oedland/spieler.mjs" as Player
import "data/oedland-lagen.mjs" as Lagen

// WASTELAND in the real shell, operated with the mouse only. The opponents compute in their own thread.
Item {
    width: 1620; height: 2160

    ShellCase {
        id: suite
        name: "Oedland"
        readonly property string oedland: "ch.paperhub.oedland"
        readonly property url home: Qt.resolvedUrl("../../modules/ch.paperhub.oedland/")
        readonly property var store: Modules.storage(oedland)
        readonly property var game: stage ? stage.game : null
        games: [Modules.module(nordlot), {
            id: oedland, title: "ÖDLAND", subtitle: "Rollenspiel in der Endzeit", description: "", version: "1.0.0", players: "1",
            landscape: false, slots: true, ok: true, problem: "", entry: home + "Main.qml", preview: home + "art/preview.png"
        }]

        // As in ShellCase, but allows one message: Qt 6.10 prints it itself when starting every compute thread.
        function init() {
            failOnWarning(/^(?!.*invalid nullptr parameter)/)
            Prefs.language = "de"
            Modules.reset()
            Modules.list = games
            Power.asleep = false
            Host.selfTest = false
            Host.exits = 0
            Host.notes = []
            Display.calls = []
            Input.holds = []
            Input.device = "Finger"
            match = null
            boot()
        }
        // bug in Qt 6.10.3 when quitting with a compute thread, see tst_landmarken.qml
        function cleanupTestCase() { gc(); wait(50) }

        // --- Saves ---

        function put(states, active) {
            let shelf = Ablage.emptyShelf()
            states.forEach((state, at) => { shelf = Ablage.addProfile(shelf, at, state, 1790000000000 + at * 60000) })
            shelf = Ablage.switchTo(shelf, active || 0)
            store.save(Ablage.write(shelf), "Test", 1)
        }
        function saved() {
            const read = Ablage.parse(store.payload, store.settings())
            if (!read || read.repaired) fail("Spielstand ist nicht einwandfrei: " + JSON.parse(store.payload).profiles.map(one => one ? Spiel.check(one.state) : "").join())
            return read.shelf
        }
        // what is on disk is exactly the current life
        function kept() { compare(JSON.stringify(Ablage.stateOf(saved())), JSON.stringify(game.life)) }
        function enter(how) {
            tap(how || "card.resume", card(oedland))
            settle()
            game.pace = 0
        }
        function resume(states, active) { put([].concat(states), active); boot(); enter() }
        function rested() {
            for (let i = 0; i < 600 && game.busy; i++) wait(50)
            if (game.busy) { const b = game.life.battle; fail("Die Gegner werden nicht fertig: Runde " + b.round + ", " + b.turn + ", Reihe " + JSON.stringify(b.queue) + ", Schritt " + game.job + ", Antwort " + (game.answer !== null) + ", " + game.notice) }
        }
        function at(name) { compare(game.page, name); return page(name) }
        function yes() { tap("action.ja") }

        // --- Combat with the fingers ---

        function touchField(x, y) {
            settle()
            const field = see("kampf.feld", game), unit = field.parent.unit
            verify(within(field, topmost()))
            mouseClick(field, (x + 0.5) * unit, (y + 0.5) * unit)
        }
        // performs an act of the test player through buttons and field and compares with the rules
        function strike() {
            const b = game.life.battle, act = Player.choose(b, "gewehr"), want = Spiel.apply(game.life, { type: "tour.zug", action: act })
            verify(want.ok, JSON.stringify(act) + ": " + want.error)
            if (act.type === "ende") tap("kampf.ende")
            else if (act.type === "nachladen") tap("kampf.nachladen")
            else if (act.type === "deckung") tap("kampf.deckung")
            else if (act.type === "flucht") { tap("kampf.flucht"); yes() }
            else if (act.type === "wechsel") { tap("kampf.wechsel"); tap("kampf.wahl." + act.to) }
            else if (act.type === "zug") { touchField(act.x, act.y); tap("kampf.tun") }
            else if (act.type === "angriff") { const t = Kampf.attackOptions(b).find(one => one.uid === act.uid); touchField(t.x, t.y); tap("kampf.tun") }
            else {
                const belt = act.type === "mittel", means = belt ? Kampf.useOptions(b, act.at) : Kampf.abilityOptions(b, act.id)
                tap(belt ? "kampf.mittel" : "kampf.faehigkeit")
                tap("kampf.wahl." + (belt ? act.at : act.id))
                if (means.aim !== "selbst") { const t = act.uid ? means.targets.find(one => one.uid === act.uid) : act; touchField(t.x, t.y) }
                tap("kampf.tun")
            }
            if (game.life.battle && want.state.battle && want.state.battle.turn === "held") compare(JSON.stringify(game.life.battle), JSON.stringify(want.state.battle), JSON.stringify(act))
            rested()
        }
        function fightOn() {
            for (let guard = 0; game.page === "kampf"; guard++) { verify(guard < 200, "Der Kampf endet nicht"); if (game.life.battle.result) { look("Kampfende"); tap("kampf.weiter") } else strike() }
        }

        // --- A new life ---

        function test_newLifeByTaps() {
            enter("card.new")
            at("titel")
            verify(!find("titel.fortsetzen", game))
            look("Hauptmenü ohne Leben")
            tap("titel.neu")
            at("erstellen")
            compare(store.exists, false)                    // selection alone saves nothing
            tap("erstellen.name"); type("Rosa"); tap("keyboard.accept")
            tap("erstellen.gesicht.7")
            const origins = page("erstellen").view.origins
            tap("erstellen.herkunft." + origins[3].id)
            compare(page("erstellen").from.id, origins[3].id)
            const less = page("erstellen").view.attrs.find(one => one.less)
            tap("erstellen.minus." + less.id)
            verify(!see("erstellen.los").enabled || page("erstellen").view.ok)
            tap("erstellen.plus." + page("erstellen").view.attrs.find(one => one.more && one.id !== less.id).id)
            tap("wahl.leicht")
            tap("erstellen.los")
            at("szene")
            compare([game.life.hero.name.slice(-4), game.life.hero.face, game.life.hero.origin, game.life.difficulty], ["Rosa", "h_7", origins[3].id, "leicht"])
            kept()
            for (let guard = 0; game.page === "szene"; guard++) { verify(guard < 20); tap("szene.weiter") }
            at("basis")
            compare(Spiel.check(game.life), "")
            kept()
            // newcomers are sent to the game rules once
            tap("basis.regeln")
            at("hilfe")
            tap("zurueck")
            verify(!find("basis.regeln", game))
            noProblems()
            tap("pause"); tap("pause.leave")
            compare(stage.game, null)
            verify(card(oedland))
            enter()
            at("basis")
            compare(game.life.hero.name.slice(-4), "Rosa")
        }

        // the whole first cycle without a single direct call: map, way, places, combat, loot, return home
        function test_firstExpeditionByTaps() {
            resume(Lagen.early())
            at("basis")
            tap("reiter.karte"); tap("karte.ort.rosthain"); tap("karte.ansehen")
            const plan = ["gebiet.plan.haupt", "gebiet.plan.ohne"].find(name => find(name))
            tap(plan)
            tap("gebiet.aufbrechen")
            at("tour")
            const places = {}
            for (let guard = 0; game.life.trip && game.life.trip.phase !== "ende"; guard++) {
                verify(guard < 400, "Die Reise endet nicht")
                kept()
                const trip = game.life.trip
                places[trip.phase + (trip.spot ? "." + trip.spot.kind : "")] = true
                if (trip.phase === "kampf") { fightOn(); continue }
                at("tour")
                if (trip.phase === "weg") tap("tour.weg." + Lagen.tripView(game.life).next.find(one => one.can).to)
                else if (trip.phase === "beute") { if (find("beute.alles") && find("beute.alles").enabled && trip.spot.loot.items.length) tap("beute.alles"); tap("tour.weiter") }
                else {
                    const open = trip.spot.open ? Lagen.tripView(game.life).spot.options.find(one => one.can) : null
                    tap(open ? "tour.wahl." + open.id : "tour.weiter")
                }
            }
            verify(places["kampf.kampf"] || places["kampf.ziel"] || places["kampf.boss"] || places["ort.kampf"], Object.keys(places).join())
            at("tour")
            tap("tour.heim")
            at("basis")
            compare(game.life.trip, null)
            kept()
        }

        // --- Continuing at every point ---

        function test_resumeEverywhere_data() {
            return ["basis", "weg", "ort.kampf", "ort.fund", "ort.ereignis", "ort.rast", "ort.haendler", "raetsel.schalter", "raetsel.rohre", "raetsel.schloss", "kampf", "sieg", "flucht", "umgefallen", "beute", "niederlage", "bilanz"].map(tag => ({ tag: tag }))
        }
        function lage(tag) {
            const r = Lagen.rich(), parts = tag.split(".")
            return tag === "basis" ? r : tag === "weg" ? Lagen.under(r, 3) : parts[0] === "ort" ? Lagen.spot(r, parts[1], 11) : parts[0] === "raetsel" ? Lagen.puzzle(r, parts[1]) : tag === "kampf" ? Lagen.fight(r, 3) : { sieg: 1, flucht: 1, umgefallen: 1 }[tag] ? Lagen.ended(r, 3, tag === "umgefallen" ? "niederlage" : tag) : tag === "beute" ? Lagen.won(r, 3) : tag === "niederlage" ? Lagen.lost(r, 3) : Lagen.home(r)
        }
        function test_resumeEverywhere(data) {
            const state = lage(data.tag), text = JSON.stringify(state)
            resume(state)
            at(Spiel.placeOf(state))
            const now = JSON.parse(JSON.stringify(game.life))
            now.seconds = state.seconds
            compare(JSON.stringify(now), text)
            look(data.tag)
            if (state.battle && state.battle.result) { tap("kampf.weiter"); at("tour"); look(data.tag + ", danach") }
            noProblems()
        }

        // --- Combat ---

        function test_fightByTaps_data() { return [{ tag: "rosthain", seed: 3, region: "rosthain" }, { tag: "gleis7", seed: 8, region: "gleis7" }, { tag: "eisenmund", seed: 5, region: "eisenmund" }] }
        function test_fightByTaps(data) {
            resume(Lagen.fight(Lagen.rich(), data.seed, data.region))
            rested()
            at("kampf")
            fightOn()
            verify(game.life.battle === null)
            compare(Spiel.check(game.life), "")
            kept()
        }
        // Tapping the same square twice executes. A tap on something else only selects anew.
        function test_secondTapActs() {
            resume(Lagen.fight(Lagen.rich(), 3))
            rested()
            const b = game.life.battle, moves = Kampf.moveOptions(b), a = moves[0], c = moves[moves.length - 1]
            touchField(a.x, a.y); touchField(c.x, c.y)
            compare([game.life.battle.units[0].x, game.life.battle.units[0].y], [b.units[0].x, b.units[0].y])
            touchField(c.x, c.y)
            compare([game.life.battle.units[0].x, game.life.battle.units[0].y], [c.x, c.y])
        }
        // Pause, library and crash in the middle of the opponents' turn: afterwards combat continues exactly there
        function test_interruptedFoes() {
            resume(Lagen.fight(Lagen.rich(), 3))
            rested()
            game.pace = 100000
            tap("kampf.ende")
            verify(game.busy)
            tap("pause"); tap("pause.continue")
            verify(game.busy)
            game.pace = 0
            boot()
            enter()
            rested()
            verify(!game.life.battle || game.life.battle.turn !== "gegner")
            game.pace = 100000
            if (find("kampf.ende", game)) {
                tap("kampf.ende")
                tap("pause"); tap("pause.leave")
                enter()
                rested()
                compare(Spiel.check(game.life), "")
            }
        }
        // if the compute thread does not answer, the UI computes itself
        function test_silentThread() {
            resume(Lagen.fight(Lagen.rich(), 3))
            rested()
            game.patience = 1
            for (let i = 0; i < 3 && find("kampf.ende", game); i++) { tap("kampf.ende"); rested() }
            compare(Spiel.check(game.life), "")
        }

        // --- Lives and saves ---

        function test_livesStayApart() {
            resume([Lagen.rich({ name: "Eins" }), Lagen.rich({ name: "Zwei", level: 5, chapter: 2 }), Lagen.rich({ name: "Drei", difficulty: "unerbittlich" })])
            compare(game.life.hero.name, "Eins")
            tap("basis.staende")
            tap("staende.sichern.0")
            const before = JSON.stringify(game.shelf.profiles[1].state)
            tap("staende.leben.1")
            compare(game.life.hero.name, "Zwei")
            compare(JSON.stringify(game.life).length > 0 && JSON.stringify(saved().profiles[1].state), before)
            tap("basis.staende"); tap("staende.leben.0")
            compare(game.life.hero.name, "Eins")
            const day = game.life.day
            game.act({ type: "tour.start", region: "rosthain", stage: 1 })
            at("tour")
            tap("tour.umkehren"); yes(); tap("tour.heim")
            tap("basis.staende")
            tap("staende.laden.0"); tap("action.nein")
            tap("staende.laden.0"); yes()
            at("basis")
            compare([game.life.day, game.life.trip], [day, null])
            compare(game.life.chronicle.stats.expeditionen || 0, 0)
            // deleting asks to confirm and only affects the one life
            tap("basis.staende"); tap("staende.loeschen.1"); tap("action.nein")
            verify(saved().profiles[1])
            tap("staende.loeschen.1"); yes()
            compare(saved().profiles.map(one => one ? one.state.hero.name : ""), ["Eins", "", "Drei", ""])
            compare(game.life.hero.name, "Eins")
        }
        // if a life on "Unrelenting" dies, every other one stays as it was
        function test_deathTakesOnlyOneLife() {
            const other = Lagen.rich({ name: "Zwei", level: 5, chapter: 2 }), text = JSON.stringify(other)
            resume([Lagen.lost(Lagen.rich({ name: "Eins", difficulty: "unerbittlich" }), 3), other])
            at("tour")
            tap("tour.heim")
            at("ende")
            look("Tod")
            for (let guard = 0; game.page === "ende"; guard++) { verify(guard < 9); tap("ende.weiter"); look("Tod, Seite " + guard) }
            at("titel")
            compare(saved().profiles.map(one => one ? one.state.hero.name : ""), ["", "Zwei", "", ""])
            compare(JSON.stringify(saved().profiles[1].state), text)
            compare(Ablage.shelfView(saved()).memorial.length, 1)
            tap("titel.staende"); tap("wahl.gedenken")
            look("Gedenkbuch")
            noProblems()
        }
        function test_storyEnds_data() { return [{ tag: "ende_still" }, { tag: "ende_licht" }, { tag: "ende_ton" }] }
        // last decision, read the ending, keep playing, open again in the journal
        function test_storyEnds(data) {
            resume(Lagen.finale())
            game.go("szene", {})
            at("szene")
            look("letzte Entscheidung")
            // the decision is only made once everything has been read
            verify(page("szene").pages.length > 1 && !find("szene.wahl." + data.tag, game))
            for (let guard = 0; !find("szene.wahl." + data.tag, game); guard++) { verify(guard < 9); tap("szene.weiter") }
            look("letzte Entscheidung, zu Ende gelesen")
            tap("szene.wahl." + data.tag); yes()
            at("ende")
            compare(game.life.quests.ending, data.tag)
            for (let guard = 0; game.page === "ende"; guard++) {
                verify(guard < 12)
                look(data.tag + ", Seite " + guard)
                const end = page("ende")
                compare(see("ende.seite", game).text, (guard + 1) + " / " + (end.pages.length + 1))
                if (end.sum) compare([see("ende.neu", game).text, see("ende.weiter", game).text], ["Neue Partie", "Fortsetzen"])
                else { compare(see("ende.weiter", game).text, "Nächste Seite"); verify(!find("ende.neu", game)) }
                tap("ende.weiter")
            }
            look("nach dem Ende")
            compare(game.life.quests.main.chapter, 8)
            verify(game.life.world.regions.grauzone)
            kept()
            tap("reiter.journal")
            tap("journal.ende")
            at("ende")
            for (let guard = 0; !page("ende").sum; guard++) { verify(guard < 12); tap("ende.weiter") }
            look("Nachlesen, Zahlen")
            verify(!find("ende.weiter", game) && !find("ende.neu", game))          // only "Back" at the top left leads back
            tap("zurueck")
            at("journal")
            noProblems()
        }
        // after the end the closing page also leads to a new game, via the main menu
        function test_newAfterTheEnd() {
            resume(Lagen.finale())
            game.go("szene", {})
            for (let guard = 0; !find("szene.wahl.ende_still", game); guard++) { verify(guard < 9); tap("szene.weiter") }
            tap("szene.wahl.ende_still"); yes()
            for (let guard = 0; !page("ende").sum; guard++) { verify(guard < 12); tap("ende.weiter") }
            tap("ende.neu")
            at("titel")
            compare(saved().profiles[0].state.quests.ending, "ende_still")
            tap("titel.neu")
            at("erstellen")
            noProblems()
        }
        function test_restartKeepsUntilConfirmed() {
            resume(Lagen.rich({ name: "Eins" }))
            tap("pause"); tap("pause.restart"); yes()
            at("erstellen")
            compare(saved().profiles[0].state.hero.name, "Eins")
            tap("zurueck")
            at("titel")
            tap("titel.fortsetzen")
            compare(game.life.hero.name, "Eins")
            tap("pause"); tap("pause.restart"); yes()
            tap("erstellen.los"); tap("action.nein")
            compare(saved().profiles[0].state.hero.level, 14)
            tap("erstellen.los"); yes()
            at("szene")
            compare([game.life.hero.name, game.life.hero.level], ["Eins", 1])
        }
        function test_damagedSaves_data() { return [{ tag: "defekt" }, { tag: "neuer" }, { tag: "unlesbar" }, { tag: "schema" }, { tag: "sicherung" }] }
        function test_damagedSaves(data) {
            put([Lagen.early()])
            const before = store.payload
            if (data.tag === "unlesbar") store.payload = "{kaputt"
            else if (data.tag === "schema") store.schema = 99
            else store.status = data.tag
            const kept = store.payload
            boot()
            tap(find("card.resume", card(oedland)) ? "card.resume" : "card.new", card(oedland))
            settle()
            if (find("action.neu", part("dialog"))) {
                look("Meldung")
                compare(store.payload, kept)                // until the decision everything stays as it is
                tap("action.neu")
                at("erstellen")
                compare(store.payload, kept)
            }
            if (data.tag === "sicherung") {
                at("basis")                                 // continues and says that it is the backup
                compare(game.notice, "Der letzte Stand war beschädigt. Der vorherige wurde geladen.")
                look("Sicherung")
            }
            noProblems()
        }
        // Merely opening changes nothing and writes nothing. Switching to another life does
        function test_openingWritesNothing() {
            resume([Lagen.rich({ name: "Eins" }), Lagen.rich({ name: "Zwei" })])     // the first time the statistics take in both lives
            const before = store.payload
            store.failSave = true                           // every write attempt would show
            boot(); enter()
            at("basis")
            compare(game.saveFailed, false)
            compare(store.payload, before)
            store.failSave = false
            tap("basis.staende"); tap("staende.leben.1")
            compare([game.life.hero.name, saved().active], ["Zwei", 1])
        }
        // without a running life there is nothing to pause
        function test_pauseOnlyInPlay() {
            resume(Lagen.rich())
            verify(see("pause", game))
            tap("basis.staende"); tap("staende.titel")
            tap("titel.hilfe")
            at("hilfe")
            verify(!find("pause", game))
            tap("zurueck")
            at("titel")
            verify(!find("pause", game))
        }
        // every confirmation question names the safe choice first, and only it is highlighted
        function test_safeChoiceFirst() {
            resume(Lagen.rich())
            for (const danger of [false, true]) {
                game.confirm({ title: "Probe?", text: "", yes: "Tun", no: "Lassen", danger: danger }, () => {})
                settle()
                const safe = see("action.nein"), bold = see("action.ja")
                compare([safe.kind, bold.kind], ["primary", danger ? "danger" : "secondary"])
                verify(safe.mapToItem(null, 0, 0).y < bold.mapToItem(null, 0, 0).y)
                tap("action.nein")
            }
        }
        function test_saveFailure() {
            resume(Lagen.rich())
            store.failSave = true
            game.act({ type: "tour.start", region: "rosthain", stage: 1 })
            compare(game.saveFailed, true)
            store.failSave = false
            tap("tour.umkehren"); yes()
            compare(game.saveFailed, false)
            kept()
        }

        // No life runs from the main menu. Saving then takes the active one's state, and all lives stay playable
        function test_saveWithoutLife() {
            resume([Lagen.rich({ name: "Eins" }), Lagen.rich({ name: "Zwei", level: 5, chapter: 2 })])
            tap("basis.staende"); tap("staende.titel")
            at("titel")
            compare(game.life, null)
            tap("titel.staende"); tap("staende.sichern.0")
            compare(game.notice, "Gesichert.")
            compare(saved().profiles[0].manual[0].state.hero.name, "Eins")
            tap("staende.leben.1")
            at("basis")
            compare(game.life.hero.name, "Zwei")
            tap("basis.staende"); tap("staende.titel"); tap("titel.fortsetzen")
            compare(game.life.hero.name, "Zwei")
            kept()
        }
        // Full storage: "Secured" claims nothing that is not on disk. When leaving, the game asks to confirm
        function test_saveFull() {
            resume(Lagen.rich())
            tap("basis.staende")
            store.failSave = true
            tap("staende.sichern.0")
            verify(game.notice.startsWith("Nicht gesichert"), game.notice)
            verify(!game.shelf.profiles[0].manual[0])
            look("Stände, nicht gesichert")
            tap("staende.titel")
            tap("titel.bibliothek")
            compare(topmost().title, "Der letzte Stand liess sich nicht sichern")
            tap("action.nein")
            at("titel")
            store.failSave = false
            tap("titel.bibliothek")
            compare(stage.game, null)
            noProblems()
        }
        // Only the settings cannot be written: the own save is still on disk, and the game says so too
        function test_saveWithoutSettings() {
            resume(Lagen.rich())
            tap("basis.staende")
            game.storage = { exists: true, settings: () => store.settings(), storeSettings: () => false, save: (text, summary, schema) => store.save(text, summary, schema) }
            game.setPref("probe", 1)
            compare(game.saveFailed, true)
            tap("staende.sichern.0")
            compare(game.notice, "Gesichert.")
            verify(game.shelf.profiles[0].manual[0])
            verify(saved().profiles[0].manual[0])
            compare(game.saveFailed, true)
        }
        // Fallen and entered, but the service book could not be written: next time the name is not listed twice
        function test_fallenOnlyOnce() {
            resume([Lagen.lost(Lagen.rich({ name: "Hanna", difficulty: "unerbittlich" }), 3), Lagen.early()])
            tap("tour.heim"); at("ende")
            store.failSave = true
            tap("ende.bibliothek"); yes(); settle()
            compare(topmost().title, "Der letzte Stand liess sich nicht sichern")
            yes(); settle()
            compare(stage.game, null)
            store.failSave = false
            boot(); enter()
            if (game.page === "tour") tap("tour.heim")
            at("ende")
            for (let guard = 0; game.page === "ende"; guard++) { verify(guard < 9); tap("ende.weiter") }
            compare(Ablage.shelfView(saved()).memorial.map(one => one.name), ["Hanna"])
        }
        // fallen on "Unrelenting" and restarted: the name is still in the memory book. Deleting likewise
        function test_fallenAreRemembered_data() { return [{ tag: "neu" }, { tag: "loeschen" }] }
        function test_fallenAreRemembered(data) {
            resume([Lagen.lost(Lagen.rich({ name: "Hanna", difficulty: "unerbittlich" }), 3), Lagen.early()])
            tap("tour.heim")
            at("ende")
            if (data.tag === "neu") { game.pauseRequested(); settle(); tap("pause.restart"); yes(); tap("erstellen.los"); yes() }
            else { game.toTitle(); page("titel"); tap("titel.staende"); tap("staende.loeschen.0"); yes() }
            compare(Ablage.shelfView(saved()).memorial.map(one => one.name), ["Hanna"])
        }
        // statistics, preferences and memory book are stored separately and survive an unreadable service book
        function test_statisticsSurvive() {
            resume(Lagen.rich())
            tap("basis.staende"); tap("staende.titel"); tap("titel.statistik")
            compare(page("staende").part, "zahlen")
            verify(page("staende").record.lives.length === 1)
            look("Statistik")
            const own = JSON.stringify(store.settings())
            verify(own.length > 20)
            store.payload = "{kaputt"
            boot()
            tap("card.resume", card(oedland)); settle()
            tap("action.neu")
            at("erstellen")
            tap("erstellen.los")
            compare(page("szene") !== null && Ablage.recordView(game.shelf).lives.length, 2)
            noProblems()
        }
        // unreadable lives stay, are named and can be thrown away after a confirmation question
        function test_unreadableLife() {
            put([Lagen.rich({ name: "Eins" }), Lagen.rich({ name: "Zwei" })])
            const raw = JSON.parse(store.payload)
            raw.profiles[1].state.hero = 7
            store.payload = JSON.stringify(raw)
            boot(); enter()
            verify(game.notice !== "")
            look("mit Meldung")
            tap("basis.staende"); tap("wahl.unlesbar")
            look("Unlesbar")
            tap("staende.wegwerfen.0"); tap("action.nein")
            compare(game.shelf.lost.length, 1)
            tap("staende.wegwerfen.0"); yes()
            compare(saved().lost.length, 0)
            noProblems()
        }
        // all six origins have room in the box
        function test_originsFit() {
            enter("card.new")
            tap("titel.neu")
            for (const one of page("erstellen").view.origins) {
                tap("erstellen.herkunft." + one.id)
                look("Herkunft " + one.id)
                const list = see("erstellen.angaben", game), room = see("erstellen.kasten", game)
                verify(list.height <= room.height - 16, one.id + ": " + list.height + " in " + room.height)
                verify(texts(list).some(text => text.text.replace(/\u00a0/g, " ").startsWith("Du beginnst mit ")))
            }
            noProblems()
        }

        function test_englishPresentation() {
            Prefs.language = "en"
            enter("card.new")
            tap("titel.neu")
            const setup = page("erstellen")
            compare(textOf("erstellen.angabe", setup), "Nine")
            for (const one of setup.view.origins) {
                tap("erstellen.herkunft." + one.id)
                verify(says("You start with", setup))
                look("English origin " + one.id)
            }

            resume(Lagen.rich({ name: "Schrott" }))
            verify(says("Map", game))
            game.go("charakter", {})
            verify(says("Schrott", page("charakter")))
            look("English character")
            game.go("staende", {})
            verify(says("Save", see("staende.sichern.0", page("staende"))))
            verify(says("Slot 1 is empty", game))
            look("English save slots")
            game.go("journal", {})
            verify(!says("Marit war nicht", page("journal")))
            look("English journal")
            noProblems()
        }

        // --- Second tap and irreversible actions ---

        function test_drawerSecondTap_data() { return [{ tag: "wechsel" }, { tag: "mittel" }, { tag: "faehigkeit" }] }
        function test_drawerSecondTap(data) {
            resume(Lagen.fight(Lagen.rich(), 3))
            rested()
            const before = JSON.stringify(game.life.battle), key = see("kampf." + data.tag, game), spot = stage.mapFromItem(key, key.width / 2, key.height / 2)
            if (!key.enabled) skip("In dieser Lage gesperrt")
            tap("kampf." + data.tag)
            compare(Input.holds[Input.holds.length - 1], 500)
            look("Schublade " + data.tag)
            mouseClick(stage, spot.x, spot.y)
            settle()
            compare(JSON.stringify(game.life.battle), before)
            verify(!find("kampf.wahl.zu", game))
            compare(page("kampf") && game.life.hero.active, game.life.hero.active)
            noProblems()
        }
        // The info sheet lies over the field. The tap closing it blocks briefly: else a double tap would attack the opponent below
        function test_sheetSecondTap_data() { return [{ tag: "blatt" }, { tag: "taste" }] }
        function test_sheetSecondTap(data) {
            resume(Lagen.fight(Lagen.rich(), 3))
            rested()
            const target = Kampf.attackOptions(game.life.battle).find(one => !one.reason)
            verify(target)
            touchField(target.x, target.y)
            tap("kampf.merkblatt"); settle()
            compare(see("kampf.karte.zu", game).text, "Schliessen")
            const field = see("kampf.feld", game), unit = field.parent.unit, key = see("kampf.karte.zu", game), n = Input.holds.length, before = JSON.stringify(game.life.battle)
            const spot = data.tag === "blatt" ? stage.mapFromItem(field, (target.x + 0.5) * unit, (target.y + 0.5) * unit) : stage.mapFromItem(key, key.width / 2, key.height / 2)
            mouseClick(stage, spot.x, spot.y)
            verify(!find("kampf.karte.zu", game))
            verify(Input.holds.slice(n).indexOf(500) >= 0, "Keine Sperre")
            compare(JSON.stringify(game.life.battle), before)
        }
        // A second tap on "Secured" does not immediately ask whether the state just saved should be overwritten
        function test_saveHolds() {
            resume(Lagen.rich())
            tap("basis.staende")
            const n = Input.holds.length
            tap("staende.sichern.0")
            compare(game.notice, "Gesichert.")
            verify(Input.holds.slice(n).indexOf(500) >= 0, "Keine Sperre")
        }
        // The confirmation belongs to the page, not to the row: on falling asleep the game saves, and the rows are rebuilt
        function test_confirmAfterSleep_data() { return ["loeschen", "sichern", "laden", "wegwerfen", "aufgeben", "szene"].map(tag => ({ tag: tag })) }
        function test_confirmAfterSleep(data) {
            const sleepThenYes = () => { settle(); game.since -= 7000; Power.asleep = true; wait(20); Power.asleep = false; settle(); compare(topmost().objectName, "dialog"); yes(); wait(20) }
            const one = Lagen.rich({ name: "Eins" })
            if (data.tag === "wegwerfen") {
                put([one, Lagen.rich({ name: "Zwei" })])
                const raw = JSON.parse(store.payload)
                raw.profiles[1].state.hero = 7
                store.payload = JSON.stringify(raw)
                boot(); enter()
                tap("basis.staende"); tap("wahl.unlesbar")
                compare(see("staende.wegwerfen.0", game).kind, "danger")
                tap("staende.wegwerfen.0"); sleepThenYes()
                compare(saved().lost.length, 0)
            } else if (data.tag === "aufgeben") {
                resume(Lagen.must(one, Orders.boardView(one).offers.find(offer => offer.accept).accept))
                tap("reiter.journal"); tap("wahl.auftraege")
                const n = game.life.quests.active.length
                compare(see("journal.aufgeben.0", game).kind, "danger")
                tap("journal.aufgeben.0"); sleepThenYes()
                compare(game.life.quests.active.length, n - 1)
            } else if (data.tag === "szene") {
                resume(Lagen.finale())
                game.go("szene", {})
                for (let guard = 0; !find("szene.wahl.ende_licht", game); guard++) { verify(guard < 9); tap("szene.weiter") }
                tap("szene.wahl.ende_licht"); sleepThenYes()
                compare(game.life.quests.ending, "ende_licht")
            } else {
                resume([one, Lagen.rich({ name: "Zwei" })])
                tap("basis.staende")
                if (data.tag === "loeschen") {
                    compare(see("staende.loeschen.1", game).kind, "danger")
                    tap("staende.loeschen.1"); sleepThenYes()
                    compare(saved().profiles[1], null)
                } else {
                    tap("staende.sichern.0")
                    const first = saved().profiles[0].manual[0].savedAt
                    wait(30)
                    tap("staende." + data.tag + ".0"); sleepThenYes()
                    if (data.tag === "sichern") verify(saved().profiles[0].manual[0].savedAt > first)
                    else compare(game.page, "basis")
                }
            }
            noProblems()
        }
        // A second tap on the spot where "Next" just was leaves no loot behind
        function test_lootStays_data() { return [{ tag: "links", x: 0.1 }, { tag: "mitte", x: 0.5 }, { tag: "rechts", x: 0.9 }] }
        function test_lootStays(data) {
            resume(Lagen.ended(Lagen.rich(), 3, "sieg"))
            const key = see("kampf.weiter", game), spot = stage.mapFromItem(key, key.width * data.x, key.height * 0.3)
            tap("kampf.weiter")
            compare(Input.holds[Input.holds.length - 1], 500)
            const left = JSON.stringify(game.life.trip.spot.loot.items), bag = game.life.trip.items.length
            mouseClick(stage, spot.x, spot.y)
            settle()
            compare([game.life.trip.phase, game.life.trip.items.length + game.life.trip.spot.loot.items.length], ["beute", bag + JSON.parse(left).length])
            verify(JSON.parse(left).length > 0)
        }
        // eight legendary items on the ground: all reachable, none dismantled with one tap, no button under a message
        function test_lootAsks() {
            resume(Lagen.spoils())
            at("tour")
            const items = game.life.trip.spot.loot.items.map(one => one.id), seen = {}
            const count = () => eachVisible(game, item => { for (const id of items) if (item.objectName === "beute." + id) seen[id] = true })
            count(); tap("beute.mehr"); settle(); count()
            compare(Object.keys(seen).length, 8)
            tap("beute.zerlegen"); tap("action.nein")
            compare(game.life.trip.spot.loot.items.length, 8)
            look("Beute")
            uncovered("Beute")
            noProblems()
        }
        // a long message leaves every button free
        function uncovered(where) {
            game.say("Erfolg: «Gibt es nur einmal». Der Bezirk Stille nickt dir zu, und die Kettengilde schreibt mit.", false)
            settle()
            const words = see("meldung", game), box = words.parent.parent, area = stage.mapFromItem(box, 0, 0, box.width, box.height)
            eachVisible(topmost(), item => {
                if (item.containsPress === undefined || item.width >= 1500) return
                const b = stage.mapFromItem(item, 0, 0, item.width, item.height)
                verify(b.x >= area.x + area.width || b.x + b.width <= area.x || b.y >= area.y + area.height || b.y + b.height <= area.y, where + ": Meldung liegt auf " + (item.objectName || item.parent.objectName))
            })
        }
        function test_noticeCoversNothing_data() { return [{ tag: "bilanz" }, { tag: "beute" }, { tag: "weg" }, { tag: "ort.ereignis" }, { tag: "szene" }] }
        function test_noticeCoversNothing(data) {
            resume(data.tag === "szene" ? Lagen.early() : lage(data.tag))
            if (data.tag === "szene") { game.go("szene", {}); page("szene") }
            uncovered(data.tag)
        }
        function test_attributesNeedTwoSteps() {
            resume(Lagen.change(Lagen.rich(), d => { d.hero.attrPoints = 2 }))
            tap("reiter.charakter")
            const free = game.life.hero.attrPoints, was = game.life.hero.attrs.st
            tap("charakter.plus.st"); tap("charakter.plus.st")
            compare([game.life.hero.attrPoints, game.life.hero.attrs.st, page("charakter").view.attrs.find(one => one.id === "st").value], [free, was, was + 2])
            look("vorgemerkt")
            tap("charakter.verwerfen")
            compare(page("charakter").view.attrPoints, free)
            tap("charakter.plus.st"); tap("charakter.nehmen")
            compare([game.life.hero.attrPoints, game.life.hero.attrs.st], [free - 1, was + 1])
            kept()
            noProblems()
        }
        function test_allSkillsShown_data() { return [{ tag: "eine Reihe", full: false }, { tag: "zwei Reihen", full: true }] }
        function test_allSkillsShown(data) {
            let state = Lagen.skilled()
            if (data.full) {
                const trees = Held.heroView(state).trees.map(one => one.id), ids = []
                for (const tree of trees) for (const one of Held.treeView(state, tree).talents) if (one.ability) ids.push(one.id)
                state = Lagen.change(state, d => { for (const id of ids) d.hero.talents[id] = d.hero.talents[id] || 1 })
            }
            resume(state)
            tap("reiter.charakter")
            const all = page("charakter").view.abilities
            verify(all.length > (data.full ? 13 : 11))
            for (const one of all) see("charakter.kann." + one.id, game)
            look("Fähigkeiten")
            noProblems()
        }

        // --- Hints in combat ---

        function test_fightNotices() {
            put([Lagen.fight(Lagen.rich(), 3)])
            store.status = "sicherung"
            boot(); enter(); rested()
            verify(see("kampf.satz", game).text.indexOf("Der letzte Stand war beschädigt") === 0)
            store.failSave = true
            tap("kampf.ende"); rested()
            verify(see("kampf.satz", game).text.indexOf("Der Spielstand konnte nicht gesichert werden") === 0)
            store.failSave = false
            const b = JSON.stringify(game.life.battle)
            tap("regeln")
            at("hilfe")
            tap("zurueck")
            at("kampf")
            compare(JSON.stringify(game.life.battle), b)
        }
        function test_fightWarningStays() {
            resume(Lagen.fight(Lagen.rich(), 3))
            rested()
            verify(!find("kampf.warnzeichen", game))
            const words = "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."
            store.failSave = true
            tap("kampf.ende"); rested()
            compare(see("kampf.satz", game).text.indexOf(words), 0)
            const step = Kampf.moveOptions(game.life.battle)[0]
            touchField(step.x, step.y)
            compare(see("kampf.warnung", game).text, words)
            verify(see("kampf.warnzeichen", game))
            verify(see("kampf.vorschau", game).text.indexOf("Dorthin gehen: ") === 0)
            look("Kampf ohne Speicherplatz, Vorschau")
            noProblems()
        }
        function test_wardShown() {
            resume(Lagen.guarded())
            rested()
            const ward = Kampf.goalView(game.life.battle).ward
            verify(texts(see("kampf.schutz", game)).some(text => text.text === ward.left + "/" + ward.of))
            look("Geleit")
            noProblems()
        }
        // a step creates no figure anew: the same elements remain, they just move
        function test_fightKeepsFigures() {
            resume(Lagen.fight(Lagen.rich(), 3))
            rested()
            const uids = Kampf.battleView(game.life.battle).units.map(unit => unit.uid), before = uids.map(uid => see("kampf.einheit." + uid, game))
            const from = Kampf.battleView(game.life.battle).hero, step = Kampf.moveOptions(game.life.battle)[0]
            verify(uids.length > 1)
            touchField(step.x, step.y); tap("kampf.tun")
            settle()
            const to = Kampf.battleView(game.life.battle).hero
            verify(to.x !== from.x || to.y !== from.y)
            uids.forEach((uid, i) => verify(see("kampf.einheit." + uid, game) === before[i], "neu angelegt: " + uid))
            noProblems()
        }
        // The line with the button disappears with the action. What comes after must not disappear with it
        function test_rowsVanishSafely() {
            const life = Lagen.rich(), card = Orders.boardView(life).offers.find(one => one.accept), taken = Lagen.must(life, card.accept)
            resume(Lagen.change(taken, d => { d.quests.active[d.quests.active.length - 1].state = "fertig" }))
            tap("reiter.journal"); tap("wahl.auftraege")
            tap("journal.abgeben.0")
            at("szene")                                     // the pay is shown
            noProblems()
            resume(Lagen.armoury(3))
            game.go("haendler", { id: "oda" })
            tap("wahl.verkaufen")
            tap("haendler.verkauf." + game.life.stash.items[0].id); tap("haendler.verkaufen")
            tap("wahl.zurueck"); tap("haendler.zurueck.0")
            verify(game.notice.startsWith("Zurückgeholt: "), game.notice)
            noProblems()
        }
        // in long fights and behind every tab the display is cleaned
        function test_cleaning() {
            resume(Lagen.rich())
            tap("reiter.journal")
            for (const id of ["brett", "leute", "geschichte"]) { const n = Display.calls.length; tap("wahl." + id); verify(Display.calls.length > n, id) }
            game.go("hilfe", {})
            const n = Display.calls.length
            tap("hilfe.kampf")
            verify(Display.calls.length > n)
            const cleans = name => { const n = Display.calls.length, held = Input.holds.length; tap(name); settle(); verify(Display.calls.length > n, name); verify(Input.holds.slice(held).indexOf(500) >= 0, "Keine Sperre: " + name) }
            game.go("haendler", { id: "oda" }); cleans("wahl.verkaufen"); cleans("wahl.kaufen")
            game.go("ausruestung", {}); cleans("wahl.waffen")
            game.go("werkstatt", {}); cleans("wahl.vorlagen")
            game.go("talente", {}); cleans("talente.baum.medizin")
            game.go("chronik", {}); cleans("wahl.erfolge"); cleans("chronik.gruppe." + page("chronik").feats.groups[1].id)
            game.go("charakter", {}); cleans("wahl.schutz")
        }

        // --- Story, map, base ---

        function test_chapterOpens() {
            resume(Lagen.chapterEnd())
            game.go("szene", {})
            const past = page("szene")
            for (let guard = 0; !past.asking && past.paid === null && past.opening === null; guard++) { verify(guard < 9); tap("szene.weiter") }
            if (past.asking) { const list = []; eachVisible(game, item => { if (item.objectName.startsWith("szene.wahl.")) list.push(item.objectName) }); tap(list[0]); yes() }
            look("Lohn")
            verify(!texts(past).some(text => text.text.startsWith("Gegenstand ab")))
            for (let guard = 0; past.mode !== "kapitel"; guard++) { verify(guard < 9); tap("szene.weiter") }
            compare(past.title, "Kapitel 2: Drei Frequenzen")
            verify(game.notice.indexOf("Kapitel") < 0, game.notice)          // is already there as a title
            verify(texts(past).some(text => text.text.indexOf("Drei Stationen hören dieselbe Stimme") >= 0))
            look("Kapitel")
            tap("szene.weiter")
            compare(past.mode, "jetzt")
            noProblems()
        }
        // the detour via the belt forgets neither the task nor the stage
        function test_planSurvivesBelt() {
            resume(Lagen.offered(Lagen.specialKinds[0]))
            tap("reiter.karte"); tap("karte.sonder")
            compare(see("karte.gebiet", game).item.plan, "sonder")
            const region = page("karte").args.region
            tap("gebiet.guertel"); at("saetze"); tap("zurueck")
            compare(see("karte.gebiet", game).item.plan, "sonder")
            game.go("karte", { region: "rosthain" })
            page("karte")
            const card = see("karte.gebiet", game).item, other = card.view.stages.find(one => one.open && one.stage !== card.stage)
            verify(other)
            tap("gebiet.stufe." + other.stage)
            tap("gebiet.guertel"); tap("zurueck")
            compare(see("karte.gebiet", game).item.stage, other.stage)
        }
        function test_regionTells() {
            resume(Lagen.early())
            tap("reiter.karte"); tap("karte.ort.rosthain"); tap("karte.ansehen")
            see("gebiet.geschichte", game)
            verify(see("gebiet.beute", game).text.indexOf("Rohstoffe vor allem: Schrott") > 0)
        }
        function test_guestsCounted() {
            resume(Lagen.rich({ level: 45, chapter: 8, open: null, day: 5 }))
            const all = page("basis").guests.length
            verify(all > 5)
            compare(see("basis.gaeste", game).text, "+" + (all - 4))
            look("viele Gäste")
            tap("basis.gaeste")
            compare(at("raum").args.id, "handel")
            noProblems()
        }

        // --- Trade and smithy ---

        function test_tradeAnswers() {
            resume(Lagen.armoury(17))
            game.go("haendler", { id: "oda" })
            const desk = page("haendler"), offer = desk.offer
            verify(offer.can)
            tap("haendler.kaufen")
            verify(game.notice.startsWith("Gekauft: "), game.notice)
            if (offer.n >= offer.max) verify(desk.offer === null && !find("haendler.kaufen", game))
            tap("wahl.verkaufen")
            while (game.life.stash.items.filter(one => one.k === "w" && !one.fav).length > 17) fail("zu viele Waffen")
            tap("pager.next")
            compare(desk.sale.items.length, game.life.stash.items.filter(one => one.k === "w").length - 16)
            for (const one of desk.sale.items.map(each => each.id)) tap("haendler.verkauf." + one)
            tap("haendler.verkaufen")
            verify(game.notice.startsWith("Verkauft: "), game.notice)
            compare(desk.sale.items.length, 16)
            tap("wahl.zurueck")
            look("Zurückholen")
            kept()
            noProblems()
        }
        function test_forgeFindsPage() {
            resume(Lagen.rich())
            const all = game.life.stash.items.filter(one => one.k !== "m")
            let far = 0
            for (const one of all) {
                game.go("raum", { id: "schmiede", item: one.id })
                page("raum")
                const row = find("schmiede." + one.id, game)
                verify(row, "Nicht aufgeschlagen: " + one.id)
                if (++far > 9) break
            }
        }
        // an ability is explained in the workshop with its sentence, the state does not count as a gain
        function test_benchExplains() {
            const state = Lagen.rich({ more: 200 })
            resume(state)
            for (const weapon of Inv.weaponsOf(state)) for (const mod of state.stash.items.filter(one => one.k === "m")) {
                const slot = Object.keys(weapon.mods).find(name => { const view = Inv.moduleChange(state, { weapon: weapon.id, slot: name, mod: mod.id }); return view && view.ok && view.module.traits.length })
                if (!slot) continue
                game.go("werkstatt", { weapon: weapon.id, slot: slot, mod: mod.id })
                const desk = page("werkstatt")
                verify(see("bench.gabe", game).text.indexOf(desk.trial.module.traits[0].text) > 0)
                look("Fähigkeit")
                tap("wahl.lagen"); look("Lagen")
                tap("wahl.waffen"); look("Waffen")
                noProblems()
                return
            }
            fail("Kein Modul mit Fähigkeit passt")
        }

        // the reason on "Installations" matches what is on the left
        function test_benchReason() {
            resume(Lagen.change(Lagen.rich(), d => { d.stash.items = d.stash.items.filter(one => one.k !== "m") }))
            game.go("werkstatt", {})
            compare(see("bench.fit", game).reason, "Kein passendes Modul da")
            tap("wahl.vorlagen")
            compare(see("bench.fit", game).reason, "Öffne links «Module»")
            tap("wahl.waffen")
            compare(see("bench.fit", game).reason, "Öffne links «Module»")
            const state = Lagen.rich({ more: 200 }), slot = Object.keys(state.hero.equip.prim.mods).find(name => Inv.moduleView(state, { weapon: state.hero.equip.prim.id, slot: name }).total)
            verify(slot)
            resume(state)
            game.go("werkstatt", { weapon: state.hero.equip.prim.id, slot: slot })
            compare(see("bench.fit", game).reason, "Wähle links ein Modul")
            look("Werkstatt")
            noProblems()
        }
        // a modified weapon looks modified everywhere, not only on the workbench
        function test_weaponsShowModules() {
            const plain = Lagen.rich({ more: 200 }), gun = plain.hero.equip.prim
            const slot = Object.keys(gun.mods).find(name => Inv.moduleView(plain, { weapon: gun.id, slot: name }).total)
            verify(slot)
            const state = Lagen.must(plain, { type: "inv.modul", weapon: gun.id, slot: slot, mod: Inv.moduleView(plain, { weapon: gun.id, slot: slot }).rows[0].id })
            const parts = item => { let n = 0; eachVisible(item, one => { if (one.source !== undefined && String(one.source).indexOf("/module/") >= 0) n++ }); return n }
            resume(state)
            game.go("ausruestung", {})
            verify(parts(see("gear.slot.prim", game)) > 0, "Ausrüstung")
            game.go("raum", { id: "schmiede", item: gun.id })
            verify(parts(page("raum")) > 1, "Schmiede, Liste und Kopf")
            resume(Lagen.change(Lagen.fight(state, 3), d => { d.battle.kit.active = "prim" }))
            rested()
            verify(parts(page("kampf")) > 0, "Kampf")
        }
        // two lines on the button: the bar of the selected one lies below them, not on them
        function test_chosenMark() {
            resume(Lagen.rich())
            game.go("staende", { part: "erfolge" })
            let seen = 0
            eachVisible(game, item => {
                if (item.chosen !== true || !item.second || !item.objectName.startsWith("staende.gruppe.")) return
                const mark = see("marke", item), last = texts(item).map(text => { const box = paintedIn(text, item); return box.y + box.height * (1 - 0.12) }).reduce((a, b) => Math.max(a, b), 0)
                verify(last <= mark.y, item.objectName + ": Schrift bis " + last + ", Balken ab " + mark.y)
                seen++
            })
            compare(seen, 1)
        }
        // the same remedy in two compartments: both are shown
        function test_beltNamesAllSlots() {
            resume(Lagen.change(Lagen.rich(), d => { d.hero.belt = d.hero.belt.map(() => null); d.hero.belt[1] = { id: "binde", n: 1 }; d.hero.belt[2] = { id: "binde", n: 1 }; d.goods.uses.binde = 3 }))
            game.go("saetze", {})
            verify(texts(see("belt.use.binde", game)).some(text => text.text === "Fach 2 und 3"), texts(see("belt.use.binde", game)).map(text => text.text).join(" | "))
            look("Gürtel")
            noProblems()
        }
        // the longest pay fits on the card, next to and above the button
        function test_rewardsFit() {
            const life = Lagen.rich(), taken = Lagen.must(life, Orders.boardView(life).offers.find(one => one.accept).accept)
            for (const state of ["laeuft", "fertig"]) {
                resume(Lagen.change(taken, d => { const quest = d.quests.active[d.quests.active.length - 1]; quest.state = state; quest.item = { minRar: 5 }; quest.money = 12345 }))
                tap("reiter.journal"); tap("wahl.auftraege")
                look("Aufträge, " + state)
                const key = find("journal.aufgeben.0", game) || see("journal.abgeben.0", game), card = key.parent
                let list = null
                eachVisible(card, item => { if (item.lines !== undefined && item.picture !== undefined) list = item })
                verify(list && list.lines.some(one => one.id === "gegenstand"))
                verify(list.y + list.childrenRect.height <= key.y, "Lohn bis " + (list.y + list.childrenRect.height) + ", Taste ab " + key.y)
                for (const text of texts(list)) { const box = paintedIn(text, list); verify(box.x + box.width <= list.width + 1, text.text + " ragt bis " + (box.x + box.width) + " von " + list.width) }
            }
            noProblems()
        }

        // every slip on the board shows area, level and danger untruncated, also with a long area name
        function test_boardFits() {
            for (const life of [Lagen.rich(), Lagen.rich({ level: 22, chapter: 5 }), Lagen.rich({ level: 45, open: null, chapter: 8, rooms: 3 })]) {
                resume(life)
                tap("reiter.journal"); tap("wahl.brett")
                const slips = []
                eachVisible(game, item => { if (/^journal\.zettel\./.test(item.objectName)) slips.push(item.objectName) })
                verify(slips.length > 3, "Zettel: " + slips.length)
                for (const name of slips) { tap(name); look(name) }
            }
            noProblems()
        }

        // opened from the item the workbench has a "Back", as a tab it has none
        function test_benchHasWayBack() {
            resume(Lagen.rich())
            tap("reiter.werkstatt")
            at("werkstatt")
            verify(!find("zurueck", game))
            game.go("stueck", { id: game.life.hero.equip.prim.id })
            tap("item.more")
            at("werkstatt")
            tap("zurueck")
            at("stueck")
            noProblems()
        }
        // when rereading, only paging leads on at the bottom, only "Back" leads back
        function test_readAgain() {
            resume(Lagen.finale())
            game.go("journal", {})
            game.go("szene", { past: Orders.pastView(game.life)[0].id })
            const past = page("szene")
            compare(past.mode, "frueher")
            for (let guard = 0; !past.ended; guard++) { verify(guard < 9); compare(see("szene.weiter", game).text, "Nächste Seite"); tap("szene.weiter") }
            verify(!find("szene.weiter", game))
            look("Nachlesen")
            tap("zurueck")
            at("journal")
            noProblems()
        }
        // several finished tasks: only one primary button
        function test_oneMainOnJournal() {
            let state = Lagen.rich()
            for (let i = 0; i < 2; i++) state = Lagen.must(state, Orders.boardView(state).offers.find(one => one.accept).accept)
            resume(Lagen.change(state, d => { for (const quest of d.quests.active) quest.state = "fertig" }))
            tap("reiter.journal"); tap("wahl.auftraege")
            let main = 0, keys = 0
            eachVisible(game, item => { if (/^journal\.abgeben\./.test(item.objectName)) { keys++; if (item.kind === "main") main++ } })
            verify(keys > 1, "Tasten: " + keys)
            compare(main, 1)
            noProblems()
        }
        // the way to the main menu stays next to the paging, and on a save error it claims nothing
        function test_savesFooter() {
            resume(Lagen.rich())
            tap("basis.staende"); tap("wahl.erfolge")
            const view = page("staende")
            const groups = view.record.feats.groups
            const much = groups.find(one => one.list.length > view.per)
            verify(much, "Keine Gruppe mit Blättern")
            tap("staende.gruppe." + much.id)
            verify(page("staende").leaves > 1)
            compare(see("staende.titel", game).sub, "dieses Leben ist gesichert")
            look("Erfolge mit Blättern")
            store.failSave = true
            game.setPref("probe", 1)
            compare(see("staende.titel", game).sub, "")
            noProblems()
        }

        // --- Equipment and workshop ---

        function test_wearAndRemember() {
            resume(Lagen.rich())
            tap("reiter.ausruestung")
            at("ausruestung")
            tap("gear.slot.koerper"); tap("gear.row.0")
            at("stueck")
            const id = game.life.hero.equip.koerper ? game.life.hero.equip.koerper.id : 0
            tap("item.wear")
            verify(!game.life.hero.equip.koerper || game.life.hero.equip.koerper.id !== id)
            kept()
            if (game.page === "stueck") tap("zurueck")
            at("ausruestung")
            tap("gear.kits"); tap("kit.save.0"); type("Rot"); tap("keyboard.accept")
            compare(game.life.stash.loadouts[0].name, "Rot")
        }
        // long value lists and comparisons: every row can be reached by tapping
        function leafThrough(name, wanted) {
            const seen = {}
            for (let i = 0; i < 12; i++) {
                for (const one of texts(page(name))) seen[one.text] = true
                look(name + ", Blatt " + (i + 1))
                const spot = find("blatt", page(name))
                if (!spot || !spot.enabled) break
                mouseClick(spot, spot.width / 2, spot.height / 2)
                settle()
            }
            for (const text of wanted) verify(seen[text], "Nie zu sehen: " + text)
        }
        function test_turnLongLists() {
            const state = Lagen.rich({ level: 45, name: Lagen.LONG, open: null, chapter: 8, rooms: 3, more: 90 })
            resume(state)
            const all = state.stash.items.filter(one => one.k === "w").map(one => Inv.detailView(state, { id: one.id, slot: "" }).item).sort((a, b) => b.lines.length + b.traits.length - a.lines.length - a.traits.length)
            verify(all[0].lines.length > 12)
            for (const view of all.slice(0, 2)) {
                game.go("stueck", { id: view.id })
                at("stueck")
                leafThrough("stueck", view.lines.map(one => one.text).concat(view.traits.map(one => one.name + ": " + one.text)))
                game.go("werkstatt", { weapon: view.id })
                at("werkstatt")
                leafThrough("werkstatt", view.lines.map(one => one.text).concat(view.traits.map(one => one.name + ": " + one.text)))
            }
            noProblems()
        }
        // for unique items the special feature is on the first sheet, and the story is there in full
        function test_specialFirst() {
            const items = Lagen.uniques()
            verify(items.length > 15)
            for (const one of items) {
                const leaves = Look.leaves(one.lines, one.traits, 360, 48, 700, one.story, true)
                verify(leaves[0].traits.length > 0, one.title)
                verify(leaves.some(each => each.tale === one.story), one.title + ": Geschichte fehlt")
            }
        }
        // on the puzzle only what changes is redrawn: the squares stay the same
        function test_puzzleKeepsFields_data() { return [{ tag: "rohre" }, { tag: "schalter" }] }
        function test_puzzleKeepsFields(data) {
            resume(lage("raetsel." + data.tag))
            const cells = () => Tour.tripView(game.life).spot.puzzle.cells, was = JSON.stringify(cells())
            const before = cells().map(one => see("raetsel.feld." + one.at, game))
            for (const field of before) if (JSON.stringify(cells()) === was) { const spot = stage.mapFromItem(field, field.width / 2, field.height / 2); mouseClick(stage, spot.x, spot.y); settle() }
            verify(JSON.stringify(cells()) !== was)
            cells().forEach((one, i) => verify(find("raetsel.feld." + one.at, game) === before[i], "Feld " + i + " neu angelegt"))
        }
        function test_lockExplained() {
            resume(lage("raetsel.schloss"))
            verify(texts(game).some(text => text.text.startsWith("Nach jedem Versuch steht hier")))
        }
        // where no own image fits, the place shows the area
        function test_placesShowRegion() {
            for (const kind of ["rast", "haendler", "versteck"]) {
                const state = Lagen.spot(Lagen.rich(), kind, 11, "eisenmund")
                resume(state)
                const art = at("tour").picture(Tour.tripView(state))
                verify(art && ["szenen/lager", "szenen/haendler", "szenen/keller"].indexOf(art) < 0, kind + ": " + art)
                noProblems()
            }
        }
        // turning back names what is left behind
        function test_turnBackWarns() {
            resume(Lagen.change(Lagen.spoils(), d => { d.trip.phase = "ort" }))
            tap("tour.umkehren")
            verify(texts(topmost()).some(text => text.text.indexOf("Hier liegen noch 8 Stücke") >= 0))
            compare(see("action.ja").kind, "danger")        // what was left behind is gone afterwards
        }
        // the common thread: before setting out and on the way
        function test_storyOnTheRoad() {
            resume(Lagen.early())
            const told = () => texts(game).some(text => text.text.indexOf("Geschichte: ") >= 0)
            tap("reiter.karte"); tap("karte.ort.rosthain"); tap("karte.ansehen")
            verify(told(), "Gebietsblatt")
            tap("gebiet.aufbrechen"); at("tour")
            verify(told(), "Weg")
        }
        // also on the way a button leads to the game rules and back
        function test_rulesOnTheRoad() {
            resume(lage("weg"))
            tap("regeln"); at("hilfe")
            tap("hilfe.ausruestung")
            const marks = see("hilfe.zeichen", game)
            let count = 0
            eachVisible(marks, item => { if (item.level !== undefined && item.parent === marks) count++ })
            compare(count, 6)
            tap("zurueck"); at("tour")
            noProblems()
        }

        // which weapon starts the fight is determined by a button at the carried item
        function test_chooseHand() {
            resume(Lagen.rich())
            for (const slot of ["sek", "nah", "prim"]) {
                const item = game.life.hero.equip[slot]
                if (!item) continue
                game.go("stueck", { id: item.id, slot: slot })
                at("stueck")
                verify(!find("item.scrap", game))
                if (game.life.hero.active !== slot) tap("item.hand")
                compare(game.life.hero.active, slot)
                verify(!see("item.hand", game).enabled)
            }
            look("Waffe in der Hand")
            kept()
            noProblems()
        }
        function test_benchByTaps() {
            resume(Lagen.rich({ more: 120 }))
            tap("reiter.werkstatt")
            at("werkstatt")
            const count = () => Object.keys(game.life.hero.equip.prim.mods).filter(key => game.life.hero.equip.prim.mods[key]).length
            let done = false
            for (const slot of ["lauf", "muendung", "magazin", "griff", "schaft", "optik", "energie", "verschluss", "kern", "seite"]) {
                const mark = find("bench.slot." + slot, game)
                if (!mark) continue
                tap("bench.slot." + slot)
                if (!find("bench.module.0", game)) continue
                const before = JSON.stringify(game.life.hero.equip.prim.mods)
                tap("bench.module.0")
                look("Werkstatt " + slot)
                if (find("bench.fit", game) && find("bench.fit", game).enabled) { tap("bench.fit"); verify(JSON.stringify(game.life.hero.equip.prim.mods) !== before); done = true; break }
            }
            verify(done, "Kein Modul liess sich anbringen")
            verify(count() > 0)
            kept()
            noProblems()
        }

        // --- Design: texts fit, buttons are large enough ---

        property var problems: []
        function cleanup() { problems = []; trees = [] }
        function paintedIn(text, target) {
            const across = text.effectiveHorizontalAlignment === Text.AlignRight ? 1 : text.effectiveHorizontalAlignment === Text.AlignHCenter ? 0.5 : 0
            const down = text.verticalAlignment === Text.AlignBottom ? 1 : text.verticalAlignment === Text.AlignVCenter ? 0.5 : 0
            return target.mapFromItem(text, across * (text.width - text.contentWidth), down * (text.height - text.contentHeight), text.contentWidth, text.contentHeight)
        }
        function look(where, from) {
            settle()
            const top = from || topmost(), shown = texts(top)
            const report = what => { if (!problems.some(known => known.endsWith(what))) problems.push(where + ": " + what) }
            for (const text of shown) {
                const quote = "«" + text.text + "» "
                if (text.contentWidth > text.width + 1) report(quote + "ist " + Math.round(text.contentWidth) + " breit, Platz ist für " + Math.round(text.width))
                else for (let area = text.parent; area; area = area === stage ? null : area.parent) {
                    if (area.width <= 0 || area.height <= 0) continue
                    const box = paintedIn(text, area)
                    // line spacing above and below the text. The combat field intentionally begins 32 above the page content
                    const air = game.page === "kampf" && area.height === 1956 ? 32 : box.height * 0.2
                    if (box.x < -1 || box.y < -air || box.x + box.width > area.width + 1 || box.y + box.height > area.height + air) {
                        report(quote + "ragt aus " + String(area).split(/_QML|\(/)[0] + " " + area.objectName + " (" + [box.x, box.y, box.width, box.height].map(Math.round).join(" ") + " in " + Math.round(area.width) + " " + Math.round(area.height) + ")")
                        break
                    }
                }
                if (text.truncated && text.objectName !== "kurz") report(quote + "ist gekürzt")
                if (text.fontInfo.pixelSize < 28) report(quote + "ist nur " + text.fontInfo.pixelSize + " hoch")
                if (/[ß!]|undefined|NaN|\[object/.test(text.text)) report(quote + "enthält etwas Verbotenes")
                if (/\d\.\d/.test(text.text.replace(/\d+\.\d+\.\d{4}/g, "").replace(/\d+\.\d\d Uhr/g, ""))) report(quote + "hat einen Punkt statt eines Kommas")
            }
            const boxes = shown.map(text => { const b = paintedIn(text, stage); const line = b.height / Math.max(1, text.lineCount); return [b.x + 1, b.y + line * 0.2, b.x + b.width - 1, b.y + b.height - line * 0.12] })
            for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i], b = boxes[j]
                if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) report("«" + shown[i].text + "» überlappt «" + shown[j].text + "»")
            }
            const targets = []
            eachVisible(top, item => {
                if (item.containsPress === undefined || item.width >= 1500) return
                const box = stage.mapFromItem(item, 0, 0, item.width, item.height), name = item.objectName !== "tap" && item.objectName || item.parent.objectName
                if (item.height < 96 || item.width < 96) report("Tippfläche " + name + " misst " + Math.round(item.width) + "x" + Math.round(item.height))
                if (box.x < 0 || box.y < 0 || box.x + box.width > stage.width || box.y + box.height > stage.height) report("Tippfläche " + name + " ragt über den Rand")
                targets.push({ name: String(name), box: box })
            })
            // at least 12 between two targets. Nested areas are one target, the squares of combat and puzzle one board
            const inside = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.width <= b.x + b.width + 1 && a.y + a.height <= b.y + b.height + 1
            const free = targets.filter(one => !/^(kampf|raetsel)\.feld/.test(one.name))
            for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
                const a = free[i].box, b = free[j].box
                if (inside(a, b) || inside(b, a)) continue
                const gap = Math.max(a.x - b.x - b.width, b.x - a.x - a.width, a.y - b.y - b.height, b.y - a.y - a.height)
                if (gap < 11.5) report("Tippflächen " + free[i].name + " und " + free[j].name + " liegen nur " + Math.round(gap) + " auseinander")
            }
        }
        function noProblems() { compare(problems.join("\n"), "") }

        // every page in three life situations: first day, in the middle, late with the widest name
        function test_layout_data() {
            const rows = []
            for (const life of ["frueh", "mitte", "spaet"]) for (const area of ["basis", "held", "ausruestung", "karte", "rest"]) rows.push({ tag: life + "." + area, life: life, area: area })
            return rows
        }
        function test_layout(data) {
            const state = data.life === "frueh" ? Lagen.early() : data.life === "mitte" ? Lagen.rich() : Lagen.rich({ level: 45, name: Lagen.LONG, open: null, chapter: 8, rooms: 3, more: 90 })
            resume([state, Lagen.early()])
            const show = (name, args, where) => { game.go(name, args || {}); page(name); look((where || name)) }
            if (data.area === "basis") {
                look("basis")
                for (const id of Object.keys(state.base.rooms)) {
                    show("raum", { id: id }, "Raum " + id)
                    const room = page("raum")
                    for (const task of room.duties.map(one => one.id)) if (find("wahl." + task, game)) { tap("wahl." + task); look("Raum " + id + ", " + task) }
                }
                show("journal"); show("chronik")
                for (const id of ["erfolge", "sammlung", "zahlen", "notizen"]) if (find("wahl." + id, game)) { tap("wahl." + id); look("Chronik " + id) }
            } else if (data.area === "held") {
                show("charakter"); show("talente")
                eachVisible(game, item => { if (item.objectName.startsWith("talente.baum.")) trees.push(item.objectName) })
                for (const name of trees) { tap(name); look(name) }
                trees = []
                show("staende")
                for (const id of ["zahlen", "erfolge", "gedenken"]) { tap("wahl." + id); look("Stände, " + id) }
                show("hilfe")
                eachVisible(game, item => { if (item.objectName.startsWith("hilfe.")) trees.push(item.objectName) })
                for (const name of trees) { tap(name); look(name) }
            } else if (data.area === "ausruestung") {
                show("ausruestung")
                for (const slot of ["helm", "koerper", "hose", "hand", "schuh", "ruck", "prim", "sek", "nah", "zub1", "zub2"]) {
                    tap("gear.slot." + slot); look("Platz " + slot)
                    if (find("gear.row.0", game)) { tap("gear.row.0"); if (game.page === "stueck") { look("Stück " + slot); tap("zurueck") } }
                }
                show("saetze"); show("werkstatt")
            } else if (data.area === "karte") {
                show("karte")
                for (const id of ["rosthain", "gleis7", "eisenmund", "glasfelder", "nadel", "grauzone"]) show("karte", { region: id }, "Gebiet " + id)
                for (const trader of ["oda", "jarek", "ilke", "brack", "fenna", "moos", "stille"]) { game.go("haendler", { id: trader }); page("haendler"); look("Händler " + trader); for (const part of ["verkaufen", "zurueck"]) if (find("wahl." + part, game)) { tap("wahl." + part); look("Händler " + trader + ", " + part) } }
            } else {
                show("szene"); show("titel")
                game.home()
                look("zurück")
            }
            noProblems()
        }
        property var trees: []

        // the longest names that items can have, on every page that shows items
        function test_layoutNames_data() { return [{ tag: "tragen", turn: 0 }, { tag: "zweite", turn: 1 }, { tag: "basis", turn: 0 }] }
        function test_layoutNames(data) {
            resume([Lagen.wordy(Lagen.rich({ level: 45, open: null, chapter: 8, rooms: 3, more: 6 }), data.turn), Lagen.early()])
            if (data.tag === "basis") {
                for (const id of ["schmiede", "werkstatt"]) {
                    game.go("raum", { id: id })
                    for (const task of page("raum").duties.map(one => one.id)) { tap("wahl." + task); look("Raum " + id + ", " + task) }
                }
                for (const part of ["", "verkaufen", "zurueck"]) { game.go("haendler", { id: "oda" }); page("haendler"); if (part !== "" && find("wahl." + part, game)) tap("wahl." + part); look("Händler " + part) }
            } else {
                game.go("ausruestung", {}); page("ausruestung"); look("Ausrüstung")
                for (const slot of Object.keys(game.life.hero.equip)) {
                    tap("gear.slot." + slot); look("Platz " + slot)
                    if (find("gear.row.0", game)) { tap("gear.row.0"); look("Stück für " + slot); tap("zurueck") }
                    tap("gear.slot." + slot); look("Getragen " + slot); tap("zurueck")
                }
                game.go("saetze", {}); page("saetze"); look("Sätze")
                game.go("werkstatt", {}); page("werkstatt")
                for (let i = 0; i < 3; i++) { look("Werkbank " + i); tap("bench.next") }
                game.go("charakter", {}); page("charakter"); look("Charakter")
                for (const item of game.life.stash.items.filter(one => one.k === "m").slice(0, 3)) { game.go("stueck", { id: item.id }); page("stueck"); look("Modul " + item.base) }
            }
            noProblems()
        }

        // every item of every trader, compared and individually, modules on every own weapon
        function test_layoutWares_data() { const rows = []; for (const id of ["oda", "jarek", "ilke", "brack", "fenna", "moos", "stille"]) for (const life of ["mitte", "spaet"]) rows.push({ tag: life + "." + id, id: id, life: life }); return rows }
        function test_layoutWares(data) {
            resume([Lagen.visited(data.life === "mitte" ? Lagen.rich({ open: null, level: data.id === "stille" ? 45 : 14 }) : Lagen.wordy(Lagen.rich({ level: 45, open: null, chapter: 8, rooms: 3, more: 6 }), 0), data.id), Lagen.early()])
            game.go("haendler", { id: data.id })
            const table = page("haendler"), wares = table.offers.map(one => one.at)
            verify(wares.length > 0, "Keine Ware")
            for (const at of wares) {
                table.leaf = Math.floor(at / table.per); table.pick(at)
                look("Ware " + at)
                for (let i = 1; i < (table.offer.mounts || []).length; i++) { tap("einbau.waffe"); look("Ware " + at + ", Waffe " + (i + 1)) }
                for (const part of ["werte", "1", "gegen"]) if (find("wahl." + part, game)) { tap("wahl." + part); look("Ware " + at + ", " + part) }
            }
            noProblems()
        }

        // every special expedition: on the map, when setting out and on the way
        function test_layoutSpecials_data() { return Lagen.specialKinds.map(id => ({ tag: id })) }
        function test_layoutSpecials(data) {
            resume([Lagen.offered(data.tag), Lagen.early()])
            game.go("karte", {}); page("karte"); look("Karte")
            tap("karte.sonder"); look("Aufbruch")
            tap("gebiet.aufbrechen"); page("tour"); look("Weg")
            compare(game.life.trip.special, data.tag)
            kept()
            noProblems()
        }

        // info sheet of every opponent at a high level: all attacks, traits and numbers have room
        function test_layoutFoes_data() { const rows = []; for (let i = 0; i < Lagen.foeKinds.length; i += 4) rows.push({ tag: Lagen.foeKinds.slice(i, i + 4).join(" "), ids: Lagen.foeKinds.slice(i, i + 4) }); return rows }
        function test_layoutFoes(data) {
            resume([Lagen.against(Lagen.rich(), 5, "halmen", () => data.ids.map(id => ({ id: id, lv: 40, elite: null }))), Lagen.early()])
            page("kampf")
            const foes = game.life.battle.units.filter(one => one.side === 1)
            compare(foes.length, data.ids.length)
            look("Kampf")
            for (const foe of foes) {
                touchField(foe.x, foe.y)
                tap("kampf.merkblatt")
                verify(texts(game).some(text => text.text === Kampf.unitView(game.life.battle, foe.uid, true).title), "Merkblatt gehört nicht zu " + foe.kind)
                look("Merkblatt " + foe.kind, find("kampf.karte", game))
                verify(find("kampf.karte", game).fits, "Merkblatt zu voll: " + foe.kind)
                if (find("kampf.karte", game).split) { tap("kampf.karte.seite"); look("Merkblatt, zweite Seite " + foe.kind, find("kampf.karte", game)) }
                tap("kampf.karte.zu")
            }
            noProblems()
        }

        // The fullest case: every final boss with two additions and all conditions that can hit it. Nothing drops out silently
        function test_layoutBossCard_data() { return Lagen.bossKinds.map(id => ({ tag: id })) }
        function test_layoutBossCard(data) {
            resume([Lagen.burdened(data.tag), Lagen.early()])
            page("kampf")
            const foe = game.life.battle.units.filter(one => one.kind === data.tag)[0], view = Kampf.unitView(game.life.battle, foe.uid, true)
            touchField(foe.x, foe.y)
            tap("kampf.merkblatt")
            const card = find("kampf.karte", game)
            verify(card.fits, "Merkblatt zu voll: " + card.most)
            verify(card.split, "Der volle Fall soll zwei Seiten brauchen")
            look("Angriffe", card)
            for (const one of view.skills) verify(texts(card).some(text => text.text === one.name), "fehlt: " + one.name)
            tap("kampf.karte.seite")
            look("Eigenschaften", card)
            for (const one of view.elite.concat(view.traits)) verify(texts(card).some(text => text.text === one.name + ": " + one.text), "fehlt: " + one.name)
            verify(view.states.length >= 4)
            for (const one of view.states) verify(texts(card).some(text => text.text.indexOf(one.name + " (") === 0), "fehlt: " + one.name)
            tap("kampf.karte.seite")
            verify(texts(card).some(text => text.text === view.skills[0].name))
            tap("kampf.karte.zu")
            noProblems()
        }

        // --- Tap everything: nothing crashes, nothing warns, every save stays valid ---

        property int luck: 1
        function roll(n) { luck = (luck * 16807) % 2147483647; return luck % n }
        function test_randomTaps_data() { return ["basis", "weg", "ort.ereignis", "ort.haendler", "kampf", "beute", "raetsel.rohre", "bilanz"].map((tag, i) => ({ tag: tag, seed: 101 + i * 37 })) }
        function test_randomTaps(data) {
            resume([lage(data.tag), Lagen.early()])
            luck = data.seed
            const seen = {}, trail = []
            for (let i = 0; i < 110; i++) {
                rested()
                settle()
                const list = [], top = topmost()
                eachVisible(top, item => {
                    if (item.containsPress === undefined || !item.enabled || item.width >= 1500) return
                    const name = item.objectName !== "tap" && item.objectName || item.parent.objectName
                    if (/^(pause|titel\.bibliothek|ende\.bibliothek|key\.)/.test(name)) return
                    list.push({ item: item, name: name })
                })
                verify(list.length > 0, "Sackgasse auf " + game.page + " nach " + trail.slice(-6).join(", "))
                const one = list[roll(list.length)]
                trail.push(game.page + ">" + one.name)
                if (one.name === "kampf.feld") mouseClick(one.item, roll(Math.floor(one.item.width)), roll(Math.floor(one.item.height)))
                else mouseClick(one.item)
                verify(game, "Spiel ist weg nach " + trail.slice(-6).join(", "))
                settle()
                const view = find(game.page, game)
                verify(view, "Seite fehlt: " + game.page + " nach " + trail.slice(-6).join(", "))
                if (game.life) compare(Spiel.check(game.life), "", trail.slice(-6).join(", "))
                if (!seen[game.page + topmost().objectName]) { seen[game.page + topmost().objectName] = true; look(trail.slice(-3).join(", ")) }
            }
            rested()
            if (game.life) kept()
            noProblems()
        }
    }
}

import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "rules/spiel.mjs" as Spiel
import "rules/ablage.mjs" as Ablage
import "rules/kampf.mjs" as Kampf
import "parts/look.mjs" as Look

// WASTELAND: owns the library and the running life, saves, switches pages and lets the opponents move.
// Contract with the pages: docs/WASTELAND-UI.md
GameModule {
    id: game
    property var shelf: Ablage.emptyShelf()
    property var life: null             // state of the running life, null on the title and during creation
    property string page: ""
    property var args: ({})
    property var trail: []              // earlier pages for "Back": [{ page, args }]
    property var ownKept: null          // what of preferences, statistics and memory book last reached the disk
    property string notice
    property bool grave: false
    property var last: []               // messages of the last action
    property real since: 0              // time of the last interaction, for the playing time
    property bool sealed: false         // The state on disk comes from a newer version or is unreadable: overwrite nothing

    // opponent whose turn it is
    property int job: 0
    property bool busy: false
    property var answer: null           // finished step still waiting for the minimum time
    property bool halted: false         // pause or rest screen
    property int pace: 900              // minimum time per opponent in ms, tests set 0
    property int patience: 12000        // after that the interface calculates the step itself

    readonly property var files: ({
        titel: "TitlePage", erstellen: "CreatePage", basis: "BasePage", raum: "RoomPage", charakter: "HeroPage", talente: "TalentPage", ausruestung: "GearPage", stueck: "ItemPage", saetze: "KitPage", werkstatt: "BenchPage",
        haendler: "TraderPage", karte: "MapPage", tour: "TripPage", kampf: "FightPage", journal: "JournalPage", szene: "StoryPage", chronik: "ChroniclePage", hilfe: "HelpPage", staende: "SavesPage", ende: "EndPage"
    })
    readonly property var flaps: ({
        basis: ["basis", "charakter", "ausruestung", "werkstatt", "karte", "journal"], tour: ["tour", "charakter", "ausruestung", "werkstatt", "journal"]
    })
    readonly property var flapNames: ({ basis: "Basis", charakter: "Charakter", ausruestung: "Ausrüstung", werkstatt: "Werkstatt", karte: "Weltkarte", journal: "Journal", tour: "Weg" })
    readonly property string place: life === null ? "titel" : Spiel.placeOf(life)
    readonly property var tabs: {
        if (life === null || !flaps[place]) return null
        const marks = Spiel.tabMarks(life)
        return flaps[place].map(id => ({ id: id, name: flapNames[id], sign: id === "tour" ? "karte" : id, mark: marks[id] || "" }))
    }

    // --- Contract with the shell ---

    function start(resume) {
        since = Date.now()
        Look.artFrom(Qt.resolvedUrl("art/"))
        Look.leafWith(renew)
        shelf = Ablage.emptyShelf(storage.settings())
        ownKept = Ablage.ownOf(shelf)
        const saved = storage.load()
        if (saved.status === "neuer" || saved.status !== "leer" && saved.schema > Ablage.SCHEMA) {
            refuse("Spielstand stammt von einer neueren Version", "Diese Version von WASTELAND kann das Dienstbuch nicht öffnen. Es bleibt erhalten, bis du eine neue Partie beginnst.")
            return
        }
        const read = saved.status === "ok" || saved.status === "sicherung" ? Ablage.parse(saved.payload, storage.settings()) : null
        if (!read && saved.status !== "leer") {
            refuse("Spielstand nicht lesbar", "Das gespeicherte Dienstbuch ist beschädigt und lässt sich nicht öffnen. Es bleibt erhalten, bis du eine neue Partie beginnst.")
            return
        }
        if (read) shelf = read.shelf
        if (JSON.stringify(Ablage.ownOf(shelf)) === JSON.stringify(ownKept)) ownKept = Ablage.ownOf(shelf)      // the same as on disk: nothing to write
        const known = Ablage.stateOf(shelf)
        if (resume && known) open(shelf.active)
        else show("titel", {})
        if (saved.status === "sicherung") say("Der letzte Stand war beschädigt. Der vorherige wurde geladen.", true)
        else if (read && read.text !== "") say(read.text, read.repaired)
        else if (!resume && Ablage.freePlace(shelf) < 0) say("Alle Plätze sind belegt. Beginne an einem davon neu oder lösche ein Leben.", false)
    }
    function conceal() {
        halted = true
        watchdog.stop()
        if (life !== null) { spend(); keep() }
        else if (saveFailed) store()
    }
    function reveal() {
        halted = false
        since = Date.now()
        if (!busy) return
        if (answer === null) request()              // a started step is requested anew
        else if (!tempo.running) commit()
    }
    // "Restart" in the pause menu: the same character in the same slot. The old life only gives way on setting out.
    function restart() {
        halted = false
        stopFoes()
        if (life === null) { if (page !== "erstellen") begin(Ablage.freePlace(shelf)); return }
        const hero = life.hero
        const wish = { at: shelf.active, name: hero.name, face: hero.face, origin: hero.origin, difficulty: life.difficulty }
        trail = [{ page: "titel", args: {} }]
        show("erstellen", wish)
        life = null
    }

    // --- Storage ---

    function refuse(title, text) {
        sealed = true
        show("titel", {})
        dialog.open({ title: title, text: text, actions: [{ id: "bibliothek", label: "Zur Spielebibliothek" }, { id: "neu", label: "Neue Partie", kind: "danger" }] }, choice => {
            if (choice !== "neu") { exitRequested(); return }
            shelf = Ablage.emptyShelf(storage.settings())
            show("erstellen", { at: 0 })
        })
    }
    // Returns whether the service book is on disk. saveFailed also applies if only the settings are missing
    function store() {
        // Preferences, statistics and memory book have their own store. It also survives an unreadable service book
        const own = Ablage.ownOf(shelf)
        let failed = false, book = false
        if (own !== null && own !== ownKept) { if (storage.storeSettings(own)) ownKept = own; else failed = true }
        if (!sealed) {
            book = storage.save(Ablage.write(shelf), life !== null ? Spiel.summaryOf(life) : Ablage.summaryOf(shelf), Ablage.SCHEMA)
            failed = failed || !book
        }
        saveFailed = failed
        return book
    }
    // To the library. Whatever could not be saved before gets one more attempt
    function exit() {
        if (saveFailed) store()
        if (!saveFailed) { exitRequested(); return }
        dialog.open({ title: "Der letzte Stand liess sich nicht sichern", text: "Gehst du jetzt, fehlt, was seit dem letzten gesicherten Schritt geschah.", actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Trotzdem verlassen", kind: "danger" }] }, choice => { if (choice === "ja") exitRequested() })
    }
    function keep() {
        shelf = Ablage.keepState(shelf, life, Date.now())
        store()
    }
    // Counts the time since the last interaction, at most two minutes at a stretch. A jumping clock does not count.
    function spend() {
        const now = Date.now(), passed = Math.round((now - since) / 1000)
        since = now
        if (life !== null && passed > 0) life = Spiel.tick(life, Math.min(120, passed))
    }
    function pref(name) { return Ablage.pref(shelf, name) }
    function setPref(name, value) {
        shelf = Ablage.setPref(shelf, name, value)
        store()
    }

    // --- Pages ---

    function show(name, wish) {
        notice = ""
        grave = false
        args = wish || {}
        page = name
        view.setSource("screens/" + files[name] + ".qml", { game: game, args: args })
        cleaner.clean("page")
        Input.hold(500)
    }
    function go(name, wish) {
        const root = life !== null && flaps[place] && flaps[place].indexOf(name) >= 0 && !(wish && Object.keys(wish).length)
        trail = root ? [] : trail.concat([{ page: page, args: args }])
        show(name, wish)
    }
    function back() {
        const before = trail.length ? trail[trail.length - 1] : { page: place, args: {} }
        trail = trail.slice(0, -1)
        show(before.page, before.args)
    }
    // For pages that rebuild without an action. still: the second tap hits nothing that has just appeared. renew: the whole content is new, for instance behind a tab
    function still() { Input.hold(500) }
    function renew() { cleaner.clean("page"); Input.hold(500) }
    // Remembers values of the current page, so that "Back" finds them again (selected tab, selected item)
    function remember(wish) { args = Object.assign({}, args, wish) }
    function home() {
        trail = []
        show(place, {})
    }
    function say(text, serious) {
        notice = text
        grave = serious === true
    }
    function confirm(question, done) {
        dialog.open({
            title: question.title, text: question.text,
            actions: [{ id: "nein", label: question.no || "Zurück", kind: "primary" }, { id: "ja", label: question.yes || "Weiter", kind: question.danger ? "danger" : "secondary" }]
        }, choice => { if (choice === "ja") done() })
    }
    function type(wish, done) {
        keyboard.open({ title: wish.title, value: wish.value, maximum: wish.maximum || 14, placeholder: wish.placeholder || "" }, text => { if (text !== null && text !== undefined) done(text) })
    }

    // --- Lives ---

    function open(at) {
        const same = at === shelf.active
        stopFoes()
        shelf = Ablage.switchTo(shelf, at)
        life = Ablage.stateOf(shelf)
        last = []
        since = Date.now()
        if (!same || saveFailed || Ablage.ownOf(shelf) !== ownKept) store()        // merely opening changes nothing and writes nothing
        home()
        foesNext()
    }
    // New life in slot at. −1: no slot free
    function begin(at) {
        if (at < 0) { say("Alle Plätze sind belegt. Beginne an einem davon neu oder lösche ein Leben.", true); return }
        trail = [{ page: "titel", args: {} }]
        show("erstellen", { at: at })
    }
    function found(at, options) {
        stopFoes()
        sealed = false
        shelf = remembered(at)
        life = Spiel.newGame(options, Math.floor(Math.random() * 4294967296))
        last = []
        shelf = Ablage.addProfile(shelf, at, life, Date.now())
        since = Date.now()
        store()
        trail = []
        show("szene", {})
    }
    function erase(at) {
        const mine = life !== null && at === shelf.active
        if (mine) stopFoes()
        shelf = Ablage.dropProfile(remembered(at), at)
        if (mine) { trail = []; show("titel", {}); life = null }      // otherwise the deleted life would write itself into another one
        store()
    }
    // Throw away an unreadable life for good, at counts in shelfView().lost
    function eraseLost(at) { shelf = Ablage.dropLost(shelf, at); store() }
    // If the slot of a life fallen on "Unrelenting" is reassigned or emptied, it first goes into the memory book
    function remembered(at) {
        const old = shelf.profiles[at] ? shelf.profiles[at].state : null
        if (!old || !Spiel.isHarsh(old) || !(Spiel.isOver(old) || old.battle && old.battle.result === "niederlage" || old.trip && old.trip.end && old.trip.end.dead)) return shelf
        const next = Ablage.bury(Ablage.switchTo(shelf, at), old)
        return at === shelf.active ? next : Ablage.switchTo(next, shelf.active)
    }
    // "Unrelenting": the life is over and goes into the memory book
    function bury() {
        shelf = Ablage.bury(shelf, life)        // another life is active now: write nothing of this one into it any more
        leave()
    }
    // Way back from the pause menu, the life stays saved
    readonly property bool canOpenMainMenu: page !== "" && page !== "titel"
    function openMainMenu() {
        halted = false
        since = Date.now()          // the time in the pause does not count as playing time
        toTitle()
    }
    function toTitle() {
        if (life !== null) { spend(); keep() }
        leave()
    }
    function leave() {
        stopFoes()
        trail = []
        show("titel", {})
        life = null                 // only now, the old page needed it to the very end
        store()
    }
    // Own saves. Both return "" or the reason. From the title no life is running, then the state of the active one applies
    function saveManual(at) {
        if (life !== null) { spend(); keep() }
        const before = shelf, next = Ablage.saveManual(shelf, at, Date.now())
        still()                         // otherwise a second tap would immediately ask whether the new save should be overwritten
        if (typeof next === "string") { say(next, true); return next }
        shelf = next
        const failed = store() ? "" : "Nicht gesichert: Auf dem Tablet liess sich nichts schreiben. Auf dem Platz liegt, was vorher dort lag."
        if (failed) shelf = before          // no slot should show anything that is not on disk
        say(failed || "Gesichert.", failed !== "")
        return failed
    }
    function loadManual(at) {
        const next = Ablage.loadManual(shelf, at, Date.now())
        if (typeof next === "string") { say(next, true); return next }
        stopFoes()
        shelf = next
        life = Ablage.stateOf(shelf)
        last = []
        since = Date.now()
        store()
        home()
        say("Der Stand ist geladen.", false)
        return ""
    }

    // --- Actions ---

    function act(action) {
        if (life === null || busy) return false
        return perform(action)
    }
    function perform(action) {
        const done = Spiel.apply(life, action), before = life, was = place
        if (!done.ok) {
            say(done.error, true)
            Input.hold(500)
            return false
        }
        notice = ""
        grave = false
        life = done.state
        last = done.items
        spend()
        keep()
        if (place !== was) home()           // setting out, combat, return, end
        else if (renewed(before)) cleaner.clean("page")
        const words = done.items.filter(one => one.note).map(one => one.text)
        if (words.length) say(Look.sentences(words.slice(0, 2)), false)
        foesNext()
        Input.hold(500)
        return true
    }
    // On the way and in long fights the page stays, but its content changes: new place, new section, every fourth round
    function renewed(before) {
        if (life.battle) return !!before.battle && life.battle.round !== before.battle.round && life.battle.round % 4 === 1
        return !!life.trip && !!before.trip && (life.trip.phase !== before.trip.phase || String(life.trip.at) !== String(before.trip.at))
    }

    // --- Opponents ---

    function foesNext() {
        if (life !== null && life.battle && life.battle.turn === "gegner") request()
        else busy = false
    }
    function request() {
        job++
        busy = true
        answer = null
        tempo.restart()
        watchdog.restart()
        worker.sendMessage({ job: job, battle: life.battle })
    }
    function stopFoes() {
        job++
        busy = false
        answer = null
        tempo.stop()
        watchdog.stop()
    }
    function receive(step) {
        watchdog.stop()
        answer = step
        if (!tempo.running && !halted) commit()
    }
    function commit() {
        const step = answer
        answer = null
        // If the rule rejects the step, it does not match the fight. Then the interface calculates again.
        if (!perform({ type: "tour.gegner", battle: step.battle, items: step.items })) {
            const own = Kampf.enemyStep(life.battle)
            if (!perform({ type: "tour.gegner", battle: own.battle, items: own.items })) stopFoes()
        }
    }
    Timer { id: tempo; interval: game.pace; onTriggered: if (game.answer !== null && !game.halted) game.commit() }
    Timer { id: watchdog; interval: game.patience; onTriggered: { game.job++; game.receive(Kampf.enemyStep(game.life.battle)) } }
    WorkerScript {
        id: worker
        source: "rules/worker.mjs"
        onMessage: message => { if (message.job === game.job && game.busy && game.answer === null) game.receive(message) }
    }

    Loader { id: view; objectName: "seite"; anchors.fill: parent }
}

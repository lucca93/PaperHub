import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "rules/engine.mjs" as Engine
import "rules/save.mjs" as Save
import "rules/lessons.mjs" as Lessons
import "rules/chronicle.mjs" as Chronicle
import "rules/daily.mjs" as Daily
import "parts/pages.mjs" as Pages
import "parts/setup.mjs" as Setup
import "screens"

// LANDMARKS: owns the store of games, saves, asks the computer opponents and switches pages.
GameModule {
    id: game
    property var shelf: Save.emptyShelf()
    property string page: ""            // "tisch", "neu", "chronik", "kapitel", "tag", "partie" or "sieg"
    property string sheet: ""           // sheet over the page, see screens/Sheets.qml
    property string under: ""           // sheet below it: "Back" leads there, otherwise to the page
    property int sheetSeat: -1
    property var match: null            // running or just finished game
    property int matchId: 0
    property var past: []               // earlier states of the same turn, not saved
    property var record: null           // finished game on the winner page or in the single sheet
    property string notice
    property string wish                // landscape tapped on the empty table
    property string chapter             // chapter of the chapter sheet
    property string origin: "chronik"   // page the chapter sheet leads back to
    property string today               // today's date, determined again on every page change
    property string day                 // day that the Map of the Day shows first
    property bool recap: false          // after a long break, "What has happened so far" comes first
    property var clock: () => new Date()        // set by tests
    readonly property int longPause: 7 * 24 * 3600 * 1000
    readonly property string report: saveFailed ? "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." : notice
    readonly property bool waitsAfterRival: shelf.prefs.wait === true
    readonly property bool endsAfterBuilding: shelf.prefs.quick === true
    readonly property bool givesHints: shelf.prefs.hints !== false
    property var lesson: null           // hint for this turn, see lessons.mjs
    property int taught: -1             // turn in which one last appeared
    property bool taughtLate: false     // namely after placing
    property bool untouched: false      // the unreadable or newer store is left alone until a game begins

    // turn of a computer opponent or advice for the human. Only one job runs at a time.
    property int job: 0
    property bool thinking: false
    property bool advising: false
    property var advice: null           // suggestion from the advice, see ai.mjs
    property bool waiting: false        // its turn has been played, "Next" is still pending
    property var answer: null           // finished turn still waiting for the minimum time
    property bool halted: false         // pause or rest screen: request no further slices
    property bool owed: false           // a slice is still pending
    property int pace: 1200             // minimum time per computer turn in ms, tests set 0
    property int patience: 45000        // upper limit for the whole turn. Partial answers do not extend it.
    readonly property int mostSlices: 100       // an ordinary turn needs about 20 at most

    // --- Contract with the shell ---

    function start(resume) {
        const saved = storage.load()
        if (saved.status === "neuer" || saved.status !== "leer" && saved.schema > Save.SCHEMA) {
            refuse("Spielstand stammt von einer neueren Version", "Diese Version von LANDMARKS kann ihn nicht öffnen. Er bleibt erhalten, bis du eine neue Partie beginnst.")
            return
        }
        const read = saved.status === "ok" || saved.status === "sicherung" ? Save.parseShelf(saved.payload) : null
        if (!read && saved.status !== "leer") {
            refuse("Spielstand nicht lesbar", "Die gespeicherten Partien sind beschädigt und lassen sich nicht öffnen. Sie bleiben erhalten, bis du eine neue Partie beginnst.")
            return
        }
        if (read) {
            shelf = read.shelf
            for (const entry of shelf.games) if (entry.state.phase === "ende") shelf = Save.finishGame(shelf, entry.id, entry.savedAt)
            if (saved.status === "sicherung") notice = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
            else if (read.repaired) notice = "Ein Teil des Spielstands war beschädigt und fehlt jetzt"
            Save.writeShelf(shelf)      // only fills the cache, otherwise the first turn converts all games to text
        }
        const current = Save.currentGame(shelf)
        today = Daily.dayKey(clock())
        if (resume && current) open(current.id)
        else page = "tisch"         // the table is the main menu, also after "New game" in the library
    }
    function conceal() {
        halted = true
        watchdog.stop()
        if (advising) dismiss()
        if (saveFailed) store()
    }
    function reveal() {
        halted = false
        if (owed) { owed = false; worker.sendMessage({ id: job }) }
        if (thinking && answer === null) watchdog.restart()
        if (answer !== null && !tempo.running) commit()
    }
    // The same game again, chapters and days exactly the same. Without a game, the selection begins. The shell has already asked.
    function restart() {
        halted = false
        if (match && (page === "partie" || page === "sieg")) begin(Save.againOf(match, freshSeed(), false), page === "partie" ? matchId : null)
        else show("neu")
    }

    // --- Storage ---

    function refuse(title, text) {
        page = "tisch"
        dialog.open({ title: title, text: text, actions: [{ id: "bibliothek", label: "Zur Spielebibliothek" }, { id: "neu", label: "Neue Partie", kind: "danger" }] }, choice => {
            if (choice !== "neu") { exitRequested(); return }
            shelf = Save.emptyShelf()
            untouched = true
            show("neu")
        })
    }
    function store() { saveFailed = !untouched && !storage.save(Save.writeShelf(shelf), Save.summaryOf(shelf) || "Keine offene Partie", Save.SCHEMA) }
    function keep() {
        shelf = Save.putGame(shelf, matchId, match, Date.now())
        if (match.phase === "ende") {
            shelf = Save.finishGame(shelf, matchId, Date.now())
            record = shelf.finished[0]
        }
        store()
    }
    // Leaving: a state that was not saved is written again, otherwise the human decides.
    function leave() {
        if (saveFailed) store()
        if (!saveFailed) { exitRequested(); return }
        dialog.open({
            title: "Der letzte Stand liess sich nicht sichern", text: "Wenn du jetzt gehst, fehlen beim nächsten Mal die letzten Züge.",
            actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Trotzdem verlassen", kind: "danger" }]
        }, choice => { if (choice === "ja") exitRequested() })
    }
    function setPref(name, value) {
        const prefs = Object.assign({}, shelf.prefs)
        prefs[name] = value
        if (name === "hints") { lesson = null; if (value) prefs.seen = [] }
        shelf = Object.assign({}, shelf, { prefs: prefs })
        store()
    }

    // --- Pages ---

    // The input lock always comes at the end: a page or sheet loads first, and that time does not count towards the lock.
    function show(name) {
        sheet = ""
        under = ""
        today = Daily.dayKey(clock())
        page = name
        cleaner.clean("page")
        Input.hold(500)         // a double tap does not hit the next page
    }
    function showChapter(id) {
        origin = page === "tisch" ? "tisch" : "chronik"
        chapter = id
        show("kapitel")
    }
    function showDay(key) {
        day = key
        show("tag")
    }
    function openSheet(name, seat) {
        sheetSeat = seat === undefined ? -1 : seat
        under = sheet           // a sheet opened from a sheet, for instance from the menu or the finished games
        sheet = name
        cleaner.clean("page")
        Input.hold(500)
    }
    function closeSheet() {
        sheet = under
        under = ""
        cleaner.clean("page")
        Input.hold(500)
    }
    // Way back from the pause menu, the game stays on the table
    readonly property bool canOpenMainMenu: page !== "tisch" || sheet !== ""
    function openMainMenu() {
        halted = false
        toTable()
    }
    function toTable() {
        cancelJob()
        if (saveFailed) store()
        past = []
        notice = ""             // messages from the game no longer apply here
        show("tisch")
        match = null            // only now, the game page needs it to the very end
    }
    function openRecord(entry) {
        record = entry
        openSheet("abschluss")
    }

    // --- Games ---

    function freshSeed() { return Math.floor(Math.random() * 4294967296) }
    function describe(state) { return Pages.titleOf(state.setup) + " mit " + Pages.namesText(state.players) + ", Runde " + state.round + " von " + state.rounds }

    // plan: { setup, players, seed }, see parts/setup.mjs. id: game whose slot the new one takes, otherwise null
    function begin(plan, id) {
        cancelJob()
        untouched = false
        past = []
        if (page === "sieg") notice = ""        // a message about the store stays until the first turn
        wish = ""
        recap = false
        match = Engine.newGame(Object.assign({}, plan.setup, { players: plan.players }), plan.seed)
        shelf = Save.putGame(shelf, id, match, Date.now())
        matchId = shelf.active
        store()
        show("partie")
        next()
    }
    // Starts a game. If an open one would have to give way for it, the human decides.
    function offer(plan) {
        const twin = Save.gameOf(shelf, plan.setup)
        if (twin) {
            dialog.open({
                title: Pages.titleOf(plan.setup) + " ist noch offen", text: "Du bist in Runde " + twin.state.round + " von " + twin.state.rounds + ". Beginnst du von vorn, geht dieser Stand verloren.",
                actions: [{ id: "fort", label: "Fortsetzen" }, { id: "ja", label: "Von vorn beginnen", kind: "danger" }, { id: "nein", label: "Abbrechen", kind: "quiet" }]
            }, choice => { if (choice === "fort") open(twin.id); else if (choice === "ja") begin(plan, null) })
            return
        }
        if (!Save.isFull(shelf)) { begin(plan, null); return }
        dialog.open({
            title: "Alle " + Save.MAX_GAMES + " Plätze sind belegt",
            text: "Die am längsten nicht gespielte Partie weicht: " + describe(Save.oldestGame(shelf).state) + ".",
            actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Alte Partie ersetzen", kind: "danger" }]
        }, choice => { if (choice === "ja") begin(plan, null) })
    }
    function choose(setup) {
        shelf = Object.assign({}, shelf, { prefs: Object.assign({}, shelf.prefs, { setup: setup }) })
        offer(Setup.planOf(setup, freshSeed()))
    }
    function startChapter(id) { offer(Chronicle.chapterGame(id, Setup.personOf(shelf.prefs))) }
    function startDay(key) { offer(Daily.dayGame(key, Setup.personOf(shelf.prefs))) }
    function open(id) {
        const entry = shelf.games.find(one => one.id === id)
        cancelJob()
        past = []
        match = entry.state
        matchId = id
        recap = clock().getTime() - entry.savedAt > longPause
        if (shelf.active !== id) { shelf = Object.assign({}, shelf, { active: id }); store() }        // it remains the current one even without a turn
        show("partie")
        next()
    }
    function drop(id) {
        const entry = shelf.games.find(one => one.id === id)
        dialog.open({
            title: "Partie löschen?",
            text: describe(entry.state) + ". Das lässt sich nicht rückgängig machen.",
            actions: [{ id: "nein", label: "Behalten" }, { id: "ja", label: "Löschen", kind: "danger" }]
        }, choice => {
            if (choice !== "ja") return
            shelf = Save.dropGame(shelf, id)
            store()
        })
    }
    // The same players, the next one begins. Chapters and days begin exactly the same.
    function rematch() { offer(Save.againOf(match, freshSeed(), true)) }

    // --- Turns ---

    // One action, or several that together form one step: saved once, undone once
    function act(wish) {
        const actions = [].concat(wish), last = actions[actions.length - 1].type
        let now = match
        for (const action of actions) {
            const done = Engine.apply(now, action)
            if (!done.ok) { notice = done.error; return }
            now = done.state
        }
        dismiss()
        notice = ""
        const reveals = last === "merken" || last === "auslage" || last === "ende"
        past = reveals ? [] : past.concat([match])
        match = now
        if (last === "legen") teach()
        else if (last === "bauen") lesson = null       // otherwise the hint covers what the building brought
        keep()
        if (last === "ende") next()
        else if (last === "bauen" && endsAfterBuilding && Engine.buildsLeft(match) === 0) act({ type: "ende" })
        Input.hold(500)         // last: the lock counts from here, computing and saving are over by then
    }
    function undo() {
        if (!past.length) return
        dismiss()
        const before = past[past.length - 1]
        lesson = null
        past = past.slice(0, -1)
        match = match.advised === before.advised ? before : Object.assign({}, before, { advised: true })      // advice stays on record
        keep()
        Input.hold(500)
    }
    function next() {
        if (match.phase === "ende") show("sieg")
        else if (match.players[match.current].kind === "computer") ask()
        else teach()
    }
    // A hint at the start of the turn. After placing, a second one follows only if it concerns building right now.
    function teach() {
        lesson = null
        const second = taught === match.turn
        if (!givesHints || second && (taughtLate || match.phase !== "bauen")) return
        const seen = shelf.prefs.seen || []
        lesson = Lessons.lessonFor(match, match.current, seen, second)
        if (!lesson) return
        taught = match.turn
        taughtLate = match.phase === "bauen"
        shelf = Object.assign({}, shelf, { prefs: Object.assign({}, shelf.prefs, { seen: seen.concat(lesson.id) }) })
    }

    // --- Computer opponents ---

    function send(extra) {
        job++
        owed = false
        watchdog.restart()
        worker.sendMessage({ id: job, order: Object.assign({ state: match, seed: (match.seed + match.turn * 7919) % 4294967296 }, extra) })
    }
    function ask() {
        thinking = true
        lesson = null
        answer = null
        tempo.restart()
        send({})
    }
    function cancelJob() {
        dismiss()
        job++
        lesson = null
        taught = -1
        thinking = false
        waiting = false
        answer = null
        owed = false
        tempo.stop()
        watchdog.stop()
    }
    // No answer, or the turn never ends: the opponent only places a tile, next time nobody waits that long any more.
    function giveUp() {
        job++
        patience = Math.min(patience, 10000)
        if (advising) { dismiss(); notice = "Der Rat weiss gerade nicht weiter"; return }
        receive([])
        notice = "Der Gegner antwortete nicht und legte nur ein Plättchen"
    }
    function receive(actions) {
        watchdog.stop()
        answer = actions
        if (!tempo.running && !halted) commit()
    }
    // Plays the whole turn. The map changes only once while doing so.
    function commit() {
        let now = match
        for (const action of answer) {
            const done = Engine.apply(now, action)
            if (!done.ok || now.turn !== match.turn) break
            now = done.state
        }
        answer = null
        thinking = false
        waiting = waitsAfterRival && finishTurn(now).phase !== "ende"
        match = finishTurn(now)
        keep()
        if (!waiting) next()
        Input.hold(500)         // the control panel switches by itself
    }
    // In case a turn arrived incomplete: place the first fitting tile and finish
    function finishTurn(state) {
        let now = state
        while (now.turn === match.turn && now.phase !== "ende") {
            let action = { type: "ende" }
            if (now.phase === "legen") for (const slot of ["merk", 2, 1, 0]) {
                const spots = Engine.placements(now, slot)
                if (spots.length) action = { type: "legen", slot: slot, rot: spots[0].rots[0], x: spots[0].x, y: spots[0].y }
            }
            now = Engine.apply(now, action).state
        }
        return now
    }
    function proceed() {
        waiting = false
        next()
        Input.hold(500)
    }
    Timer { id: tempo; interval: game.pace; onTriggered: if (game.answer !== null && !game.halted) game.commit() }
    Timer { id: watchdog; interval: game.patience; onTriggered: game.giveUp() }
    WorkerScript {
        id: worker
        source: "rules/worker.mjs"
        onMessage: message => {
            if (message.id !== game.job || !game.thinking && !game.advising) return
            if (message.done) { if (game.advising) game.counsel(message.advice); else game.receive(message.actions); return }
            if (message.slices >= game.mostSlices) { game.giveUp(); return }
            if (game.halted) { game.owed = true; return }
            sendMessage({ id: message.id })
        }
    }

    // --- Advice ---

    // The computer calculates as a master for the player to move. The first time, it states what it costs.
    function consult() {
        if (thinking || waiting || advising) return
        if (match.advised || !Chronicle.notesAdvice(match.setup)) { seek(); return }
        dialog.open({
            title: "Rat holen?",
            text: (match.setup.chapter ? "Der Rat achtet auf Punkte, nicht auf die Ziele des Kapitels." : "Der Rat zeigt dir einen guten Zug.") + " Eine Partie mit Rat zählt nicht für Bestwerte und Stufen.",
            actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Rat holen" }]
        }, choice => { if (choice === "ja") seek() })
    }
    function seek() {
        notice = ""
        advice = null
        advising = true
        send({ advice: true })
    }
    function dismiss() {
        advice = null
        if (!advising) return
        advising = false
        job++
        owed = false
        watchdog.stop()
    }
    // The note is saved before the suggestion appears.
    function counsel(found) {
        watchdog.stop()
        advising = false
        if (!found) { notice = "Der Rat weiss gerade nicht weiter"; return }
        if (!match.advised && Chronicle.notesAdvice(match.setup)) {
            match = Object.assign({}, match, { advised: true })
            keep()
        }
        advice = found
        Input.hold(500)         // the buttons switch by themselves
    }

    // --- Views ---

    // Table and game belong to the module. The other pages and the sheets live in their own files and are only
    // compiled when someone opens them. This way the game appears faster.
    readonly property var pages: ({ tisch: tablePage, partie: gamePage, neu: "NewPage", chronik: "ChroniclePage", kapitel: "ChapterPage", tag: "DayPage", sieg: "VictoryPage" })
    Loader {
        id: leaf
        // If a page cannot be loaded, the table appears. The games are already saved at that point.
        function turn() {
            const wanted = game.pages[game.page] || null
            if (typeof wanted === "string") setSource("screens/" + wanted + ".qml", { game: game })
            else sourceComponent = wanted
            if (status !== Loader.Error || game.page === "tisch") return
            game.notice = "Diese Seite liess sich nicht öffnen"
            game.page = "tisch"
        }
        anchors.fill: parent
        visible: game.sheet === ""
        Component.onCompleted: turn()
    }
    Connections {
        target: game
        function onPageChanged() { leaf.turn() }
    }
    Loader {
        anchors.fill: parent
        source: game.sheet === "" ? "" : "screens/Sheets.qml"
        onLoaded: item.game = game
    }

    Component {
        id: tablePage
        TableScreen {
            objectName: "tisch"
            shelf: game.shelf
            day: game.today
            notice: game.report
            onOpened: id => game.open(id)
            onDropped: id => game.drop(id)
            onNewRequested: game.show("neu")
            onScenarioRequested: id => { game.wish = id; game.show("neu") }
            onChapterRequested: id => game.showChapter(id)
            onChronicleRequested: { game.chapter = ""; game.show("chronik") }
            onDayRequested: game.showDay("")
            onRecordRequested: entry => game.openRecord(entry)
            onSheetRequested: name => game.openSheet(name)
            onLeaveRequested: game.leave()
        }
    }
    Component {
        id: gamePage
        GameScreen {
            objectName: "partie"
            cleaner: game.cleaner
            match: game.match
            thinking: game.thinking
            waiting: game.waiting
            canUndo: game.past.length > 0
            lesson: game.lesson
            advising: game.advising
            advice: game.advice
            notice: game.report
            recap: game.recap
            onActed: action => game.act(action)
            onUndoRequested: game.undo()
            onProceed: game.proceed()
            onSheetRequested: (name, seat) => game.openSheet(name, seat)
            onAdviceRequested: game.consult()
            onAdviceDropped: game.dismiss()
            onPauseRequested: game.pauseRequested()
        }
    }
}

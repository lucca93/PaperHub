import QtQuick
import PaperHub 1.0
import PaperHub.Host 1.0
import "rules/match.mjs" as Rules
import "rules/opponents.mjs" as Zoo
import "screens"

// SUMMIT CHESS: owns the game, saves, asks the computer opponent and switches sides.
GameModule {
    id: game
    property bool playing: false        // false = opponent selection
    property var match: null
    property var waiting: null          // open game, offered as "Continue" on the opponent selection
    property bool parked: false         // it was put aside through the pause menu: replacing it needs a confirmation
    property var view: null             // view of the game, set before the game page appears
    property var options: readOptions({})
    property bool optionsFailed: false  // settings could not be written, is retried
    property bool backup: false         // the save comes from the backup, until the first own move
    property bool reading: false        // game rules open, the page underneath stays
    property int leaf: 0                // sheet of the game rules
    property int selected: -1           // selected square
    property var targets: []            // possible targets of the selected piece
    property var hint: [-1, -1]
    property var promotion: null        // { from, to }, while the promotion is open
    property string speech
    property string advice              // hint about the last input
    readonly property string warning: saveFailed ? "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."
        : backup ? "Der letzte Stand war beschädigt. Der vorherige wurde geladen." : ""
    readonly property int freshAfter: 8 // this many turn changes until the next cleaning

    // order to the computer opponent
    property int job: 0
    property string task: ""            // "zug", "tipp" or empty
    property string answer: ""          // finished move still waiting for the minimum time or the return
    property bool halted: false         // pause or sleep screen: request nothing and move nothing
    property bool owed: false           // a slice is still pending
    readonly property bool thinking: task === "zug"
    property int pace: 900              // minimum time until the answer in ms, tests set 0

    // --- Contract with the shell ---

    function start(resume) {
        options = readOptions(storage.settings())
        if (!resume) { offer(); return }
        const saved = storage.load()
        if (saved.status === "leer") return
        if (saved.status === "neuer" || saved.schema > Rules.SCHEMA) {
            refuse("Spielstand stammt von einer neueren Version", "Diese Version von SUMMIT CHESS kann ihn nicht öffnen. Er bleibt erhalten, bis du eine neue Partie beginnst.")
            return
        }
        const restored = restoreFrom(saved)
        if (!restored) {
            refuse("Spielstand nicht lesbar", "Die gespeicherte Partie ist beschädigt und lässt sich nicht fortsetzen.")
            return
        }
        backup = saved.status === "sicherung"
        enter(restored)
    }
    function conceal() {
        halted = true
        patience.stop()
        flush()
    }
    function reveal() {
        halted = false
        if (task === "zug") patience.restart()
        else if (task === "tipp" && answer !== "") accept(answer)
        if (owed) { owed = false; worker.sendMessage({ id: job }) }
    }
    function restart() {
        halted = false
        if (playing) begin(view.opponent, view.side)
    }

    // --- Flow ---

    function readOptions(raw) {
        const wins = {}
        for (const one of Zoo.OPPONENTS) wins[one.id] = raw.wins && raw.wins[one.id] > 0 ? Math.floor(raw.wins[one.id]) : 0
        return {
            schema: 1,
            opponent: Zoo.byId(raw.opponent).id,
            side: raw.side === 0 || raw.side === 1 ? raw.side : -1,     // -1 = draw lots
            wins: wins,
            taught: raw.taught === true                                 // the usage hint has been followed
        }
    }
    function storeOptions() { optionsFailed = !storage.storeSettings(options) }
    function refuse(title, text) {
        dialog.open({ title: title, text: text, actions: [{ id: "bibliothek", label: "Zur Spielebibliothek" }, { id: "neu", label: "Neue Partie", kind: "danger" }] },
                    choice => { if (choice !== "neu") exitRequested() })
    }
    function restoreFrom(saved) {
        if (saved.status === "defekt") return null
        const restored = Rules.createMatch({ opponent: options.opponent, side: 0 })
        return restored.restore(saved.payload) ? restored : null
    }
    // New game from the library: as long as none has been started, the open one can still be continued.
    function offer() {
        const saved = storage.load()
        if (saved.status !== "ok" && saved.status !== "sicherung" || saved.schema > Rules.SCHEMA) return
        const restored = restoreFrom(saved)
        if (!restored || restored.view().over) return
        backup = saved.status === "sicherung"
        waiting = restored
    }
    function enter(restored) {
        match = restored
        waiting = null
        parked = false
        refresh()
        speech = view.over ? closing() : Zoo.line(view.opponent, "hello", view.count)
        playing = true
        continuePlay()
    }
    function carryOn() {
        if (!waiting) return
        clearMarks()
        enter(waiting)
        cleaner.clean("page")
        Input.hold(500)
    }
    function keep() { saveFailed = !storage.save(match.serialize(), match.summary(), Rules.SCHEMA) }
    // Retry what could not be written
    function flush() {
        if (saveFailed && match) keep()
        if (optionsFailed) storeOptions()
    }
    function leave() {
        flush()
        exitRequested()
    }
    function refresh() { view = match.view() }
    function clearMarks() {
        advice = ""
        selected = -1
        targets = []
        hint = [-1, -1]
        promotion = null
    }
    function begin(opponent, side) {
        cancelJob()
        match = Rules.createMatch({ opponent: opponent, side: side < 0 ? Math.floor(Math.random() * 2) : side })
        waiting = null
        parked = false
        backup = false
        reading = false
        clearMarks()
        refresh()
        speech = Zoo.line(opponent, "hello", Math.floor(Math.random() * 8))
        playing = true
        keep()
        cleaner.clean("page")
        continuePlay()
        Input.hold(500)     // a double tap does not hit the next page
    }
    function choose(opponent, side) {
        if (!parked || !waiting) { take(opponent, side); return }
        dialog.open({ title: "Angefangene Partie ersetzen?", text: "Die angefangene Partie geht verloren.",
                      actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Neue Partie", kind: "danger" }] }, choice => {
            Input.hold(500)
            if (choice === "ja") take(opponent, side)
        })
    }
    function take(opponent, side) {
        options = Object.assign({}, options, { opponent: opponent, side: side })
        storeOptions()
        begin(opponent, side)
    }
    // Way back from the pause menu: the opponent selection offers the game as "Continue"
    readonly property bool canOpenMainMenu: playing || reading
    function openMainMenu() {
        halted = false
        reading = false
        if (!playing) return
        const open = view.over ? null : match
        leaveMatch()
        waiting = open
        parked = open !== null
    }
    function leaveMatch() {
        cancelJob()
        clearMarks()
        backup = false
        playing = false
        cleaner.clean("page")
        Input.hold(500)
    }
    function openRules() {
        leaf = 0
        reading = true
        cleaner.clean("page")
        Input.hold(500)
    }
    function turnRules(step) {
        leaf += step
        cleaner.clean("page")
        Input.hold(500)
    }
    function closeRules() {
        reading = false
        cleaner.clean("page")
        Input.hold(500)
    }
    function closing() { return Zoo.line(view.opponent, view.result > 0 ? "lose" : view.result < 0 ? "win" : "draw", 0) }
    function continuePlay() { if (!view.over && !view.yours) ask("zug") }

    // After every half-move: display, save, continue
    function settle(mood) {
        clearMarks()
        refresh()
        keep()
        if (view.over) {
            speech = closing()
            if (view.result > 0) {
                const wins = Object.assign({}, options.wins)
                wins[view.opponent]++
                options = Object.assign({}, options, { wins: wins })
                storeOptions()
            }
            if (!reading) cleaner.clean("page")
            Input.hold(500)     // the buttons now mean something else
            return
        }
        if (mood) speech = Zoo.line(view.opponent, view.check >= 0 ? "check" : mood, view.count)
        // Clean long games now and then: only after the opponent's reply, when nothing is selected
        if (view.yours && !reading && !dialog.visible && view.count >= freshAfter && view.count % freshAfter < 2) cleaner.clean("page")
        continuePlay()
    }

    // --- Input on the board ---

    function pick(field) {
        if (!view.yours || promotion) return
        targets = match.targets(field)
        selected = field
        advice = targets.length ? "" : "Diese Figur kann nicht ziehen"
    }
    function drop() {
        targets = []
        selected = -1
        advice = ""
    }
    // target square, tapped or reached with a stroke
    function aim(field) {
        if (!view.yours || promotion) return
        const target = targets.find(one => one.to === field)
        if (!target) drop()
        else if (target.promotion) {
            promotion = { from: selected, to: field }
            Input.hold(500)     // a double tap does not select a piece straight away
        } else move(selected, field, 0)
    }
    function promote(piece) {
        const wish = promotion
        promotion = null
        if (piece) move(wish.from, wish.to, piece)
        else drop()
        Input.hold(500)
    }
    function move(from, to, piece) {
        if (!match.play(from, to, piece)) return
        cancelJob()
        backup = false
        if (!options.taught) {
            options = Object.assign({}, options, { taught: true })
            storeOptions()
        }
        settle("")
    }
    function undo() {
        if (!match.undo()) return
        cancelJob()
        clearMarks()
        refresh()
        keep()
        Input.hold(500)         // a double tap takes back only one move
    }
    function askHint() {
        if (!view.yours || task !== "") return
        match.help()
        keep()
        ask("tipp")
    }
    function resign() {
        dialog.open({ title: "Partie aufgeben?", text: Zoo.byId(view.opponent).name + " gewinnt dann diese Partie.",
                      actions: [{ id: "nein", label: "Weiterspielen" }, { id: "ja", label: "Aufgeben", kind: "danger" }] }, choice => {
            if (choice !== "ja" || !match.resign()) return
            cancelJob()
            settle("")
        })
    }

    // --- Computer opponents ---

    function ask(what) {
        const skill = what === "tipp" ? { depth: 7, time: 2500, noise: 0, haste: 0, book: true } : Zoo.byId(view.opponent).skill
        task = what
        answer = ""
        owed = false
        job++
        if (what === "zug") patience.restart()
        worker.sendMessage({ id: job, order: { moves: match.moves(), skill: skill, seed: Math.floor(Math.random() * 1e9) } })
    }
    function cancelJob() {
        job++
        task = ""
        answer = ""
        owed = false
        patience.stop()
    }
    function accept(code) {
        const what = task, before = view
        task = ""
        answer = ""
        if (what === "tipp") {
            const field = at => "abcdefgh".indexOf(code[at]) + (Number(code[at + 1]) - 1) * 8
            clearMarks()
            hint = [field(0), field(2)]
            return
        }
        if (!match.playCode(code)) { cancelJob(); return }
        const now = match.view(), took = now.prey[1 - now.side].length > before.prey[1 - now.side].length
        settle(took ? "take" : before.struck ? "hurt" : "move")
    }
    Timer {
        id: patience
        interval: game.pace
        onTriggered: {
            if (game.answer !== "") game.accept(game.answer)
            else if (game.thinking) game.speech = Zoo.line(game.view.opponent, "think", game.view.count)
        }
    }
    WorkerScript {
        id: worker
        source: "rules/worker.mjs"
        onMessage: message => {
            if (message.id !== game.job) return
            if (!message.done) {
                if (game.halted) game.owed = true
                else sendMessage({ id: message.id })
            } else if (game.halted || game.thinking && patience.running) game.answer = message.move
            else game.accept(message.move)
        }
    }

    Loader {
        anchors.fill: parent
        visible: !game.reading
        sourceComponent: game.playing ? playPage : choicePage
    }
    Loader {
        anchors.fill: parent
        active: game.reading
        sourceComponent: rulesPage
    }
    Component {
        id: choicePage
        ChoiceScreen {
            objectName: "choice"
            title: game.manifest.title
            opponent: game.options.opponent
            side: game.options.side
            wins: game.options.wins
            resumable: game.waiting !== null
            notice: game.warning
            onBegin: (opponent, side) => game.choose(opponent, side)
            onResumeRequested: game.carryOn()
            onRulesRequested: game.openRules()
            onLeaveRequested: game.leave()
        }
    }
    Component {
        id: playPage
        PlayScreen {
            objectName: "play"
            view: game.view
            speech: game.speech
            notice: game.warning
            taught: game.options.taught
            task: game.task
            selected: game.selected
            targets: game.targets
            hint: game.hint
            promotion: game.promotion
            advice: game.advice
            onPicked: field => game.pick(field)
            onDropped: game.drop()
            onTapped: field => game.aim(field)
            onMissed: if (game.targets.length) game.advice = "Dorthin geht diese Figur nicht"
            onPromoted: piece => game.promote(piece)
            onUndoRequested: game.undo()
            onHintRequested: game.askHint()
            onResignRequested: game.resign()
            onRematch: game.begin(game.view.opponent, 1 - game.view.side)
            onOtherOpponent: game.leaveMatch()
            onRulesRequested: game.openRules()
            onLeaveRequested: game.leave()
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: rulesPage
        RulesScreen {
            objectName: "rulesPage"
            leaf: game.leaf
            pausable: game.playing && !game.view.over
            notice: game.warning
            onTurned: step => game.turnRules(step)
            onClosed: game.closeRules()
            onPauseRequested: game.pauseRequested()
        }
    }
}

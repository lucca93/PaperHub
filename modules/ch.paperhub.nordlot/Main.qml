import QtQuick
import PaperHub 1.0
import PaperHub.Host 1.0
import "rules/nordlot.mjs" as Rules
import "screens"

// NORDLOT: owns the session, saves and switches pages.
// The phase of the rules alone determines which page is loaded. The game rules lie above it,
// the page below stays in place.
GameModule {
    id: game
    property var session: Rules.createSession(Math.random)
    property var view: session.publicView()
    property var placement: null        // only set during the own deployment
    property var options: readOptions({})
    property string message             // rejected input or note about the loaded state
    property bool cleaning: false
    property bool rulesOpen: false
    property string resumable           // summary of an open game that the set-up offers
    property bool aside: false          // it was put aside through the pause menu: replacing it needs a confirmation
    property string unwritten           // the game put aside, only while it could not be saved
    property int turns: 0               // turn changes since the last cleanup in battle
    readonly property int cleanEvery: 8
    readonly property string phase: view.phase
    readonly property string notice: [message, saveFailed ? "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter." : ""]
        .filter(text => text !== "").join(" ")
    readonly property var actions: ({
        checkShip: (slot, r, c, vertical) => session.checkShip(slot, r, c, vertical),
        placeShip: (slot, r, c, vertical) => edited(session.placeShip(slot, r, c, vertical)),
        rotateShip: slot => edited(session.rotateShip(slot)),
        removeShip: slot => edited(session.removeShip(slot)),
        undo: () => edited(session.undo()),
        clearFleet: () => edited(session.clearFleet()),
        randomFleet: () => edited(session.randomFleet())
    })

    secret: phase === "aufstellung" || phase === "reinigung"

    // --- Contract with the shell ---

    function start(resume) {
        options = readOptions(storage.settings())
        if (resume) continueGame()
        else resumable = openSummary()
    }
    function conceal() {
        rulesOpen = false
        turns = 0           // the shell now cleans the display itself
        if (phase === "aufstellung") {
            session.restore(session.serialize())    // back to the neutral handover page
            refresh()
        }
        cleaning = false    // in secret phases the shell now cleans thoroughly itself
        retrySave()
    }
    // The same game with the same settings from the start. Without a game, just a fresh set-up.
    function restart() {
        rulesOpen = false
        turns = 0
        cleaning = false
        if (phase === "leer") setUp()
        else proceed(session.newGame({ names: view.names, variant: view.rules.variant, turnRule: view.rules.turnRule,
                                       gap: view.rules.gap, first: view.first }))
        Input.hold(500)
    }

    // --- Flow ---

    function readOptions(raw) {
        const names = raw.names || []
        return {
            names: [0, 1].map(player => typeof names[player] === "string" ? names[player] : ""),
            variant: Object.keys(Rules.VARIANTS).includes(raw.variant) ? raw.variant : "standard",
            turnRule: raw.turnRule === "treffer" ? "treffer" : "wechsel",
            gap: raw.gap !== false,
            first: raw.first === 0 || raw.first === 1 ? raw.first : -1
        }
    }
    // Way back from the pause menu: the set-up offers the game as "Continue"
    readonly property bool canOpenMainMenu: phase !== "leer" || rulesOpen
    function openMainMenu() {
        rulesOpen = false
        if (phase === "leer") return
        const open = phase !== "ende"
        retrySave()
        const text = open && saveFailed ? session.serialize() : ""
        const line = text !== "" ? session.summary() : ""
        setUp()
        if (text !== "") { unwritten = text; resumable = line }
        aside = resumable !== ""
    }
    // loads the saved state and shows its page
    function continueGame() {
        const saved = storage.load()
        if (saved.status === "leer") return
        if (saved.status === "neuer" || saved.schema > Rules.SCHEMA) {
            refuse("Spielstand stammt von einer neueren Version",
                   "Diese Version von NORDLOT kann ihn nicht öffnen. Er bleibt erhalten, bis du «Neue Partie» wählst.",
                   () => storage.clear())
            return
        }
        if (saved.status === "defekt" || !session.restore(saved.payload).ok) {
            refuse("Spielstand nicht lesbar", "Die gespeicherte Partie ist beschädigt und lässt sich nicht fortsetzen.", () => {})
            return
        }
        saveFailed = false      // the display matches the saved state
        resumable = ""
        message = saved.status === "sicherung" ? "Der letzte Stand war beschädigt. Der vorherige wurde geladen." : ""
        refresh()
        if (phase === "ende" && message !== "") announce("Älterer Stand geladen", message)
        options = {
            // old states name the placeholders "Spieler 1" and "Spieler 2"
            names: view.names.map((name, player) => name === "Person " + (player + 1) || name === "Spieler " + (player + 1) ? "" : name),
            variant: view.rules.variant, turnRule: view.rules.turnRule, gap: view.rules.gap, first: options.first
        }
        // The shell flashes itself after start(), so the thorough cleanup follows after that.
        if (phase === "reinigung") {
            cleaning = true
            Qt.callLater(cleanSecret)
        }
    }
    // summary of the saved game if it is open and readable, otherwise empty
    function openSummary() {
        if (!storage.exists) return ""
        const saved = storage.load()
        if (saved.status !== "ok" && saved.status !== "sicherung" || saved.schema > Rules.SCHEMA) return ""
        const probe = Rules.createSession(Math.random)
        if (!probe.restore(saved.payload).ok) return ""
        const found = probe.publicView().phase
        return found === "leer" || found === "ende" ? "" : probe.summary()
    }
    function takeUp() {
        aside = false
        if (unwritten === "") continueGame()
        else {      // the storage holds an older state than the game put aside
            session.restore(unwritten)
            unwritten = ""
            resumable = ""
            message = ""
            refresh()
            keep()
            if (phase === "reinigung") cleanSecret()
        }
        cleaner.clean("page")
        Input.hold(500)
    }
    function refuse(title, text, prepare) {
        dialog.open({ title: title, text: text, actions: [{ id: "bibliothek", label: "Zur Spielebibliothek" }, { id: "neu", label: "Neue Partie", kind: "danger" }] },
                    choice => {
            if (choice === "neu") prepare()
            else exitRequested()
        })
    }
    // The victory page has no room for notes, so they appear before it.
    function announce(title, text) {
        dialog.open({ title: title, text: text, actions: [{ id: "ok", label: "Zum Ergebnis" }] })
    }
    function keep() { saveFailed = !storage.save(session.serialize(), session.summary(), Rules.SCHEMA) }
    // Without a game nothing is ever written, otherwise the saved state would be lost.
    function retrySave() { if (saveFailed && phase !== "leer") keep() }
    // placement is empty before another page appears, and filled before the deployment appears.
    function refresh() {
        const next = session.publicView()
        if (next.phase !== phase) Input.hold(500)   // a double tap does not hit the next page
        placement = session.placementView()
        view = next
    }
    // Takes over a reply from the rules. A button whose page has already moved on has no effect.
    function proceed(answer) {
        if (answer.reason === "phase") return false
        message = answer.message
        if (answer.ok) keep()
        refresh()
        return answer.ok
    }
    // accepted step to a new page
    function turnPage(answer) {
        if (!proceed(answer)) return
        turns = 0
        cleaner.clean("page")
        Input.hold(500)
    }
    function edited(answer) {
        if (!answer.ok) return answer
        message = ""
        keep()
        placement = session.placementView()
        return answer
    }
    function setUp() {
        retrySave()         // after that the finished game is no longer in storage
        session = Rules.createSession(Math.random)
        message = ""
        cleaning = false
        refresh()
        resumable = saveFailed ? "" : openSummary()
    }
    function begin(wish) {
        if (!aside || resumable === "") { startGame(wish); return }
        dialog.open({ title: "Angefangene Partie ersetzen?", text: "Die angefangene Partie geht verloren.",
                      actions: [{ id: "nein", label: "Zurück" }, { id: "ja", label: "Neue Partie", kind: "danger" }] }, choice => {
            Input.hold(500)
            if (choice === "ja") startGame(wish)
        })
    }
    function startGame(wish) {
        if (!proceed(session.newGame(wish))) return
        options = wish
        resumable = ""
        aside = false
        unwritten = ""
        storage.storeSettings(wish)
        cleaner.clean("page")
        Input.hold(500)
    }
    function shoot(index, revision) {
        const turn = view.turn
        if (!proceed(session.fire(index, revision))) return
        if (phase === "ende") finish()
        else if (view.turn !== turn && ++turns >= cleanEvery) {     // long battles, never with a target selected
            turns = 0
            cleaner.clean("page")
        }
        Input.hold(500)
    }
    function finish() {
        if (saveFailed) announce("Endstand nicht gesichert", "Die Partie ist entschieden, der Endstand liess sich aber nicht speichern.")
        cleaner.clean("page")
    }
    function cleanSecret() {
        cleaning = true
        cleaner.clean("secret", () => cleaning = false)
    }
    function openRules() {
        if (rulesOpen) return
        const after = phase === "aufstellung" ? "secret" : "page"     // the own fleet must not show through
        rulesOpen = true
        cleaner.clean(after)
        Input.hold(500)
    }
    function closeRules() {
        rulesOpen = false
        cleaner.clean("page")
        Input.hold(500)
    }

    Loader {
        objectName: "screenLoader"
        anchors.fill: parent
        visible: !game.rulesOpen
        sourceComponent: ({
            leer: setupPage, uebergabe: handoverPage, aufstellung: placementPage, reinigung: cleaningPage,
            bereit: readyPage, gefecht: battlePage, ende: victoryPage
        })[game.phase]
    }
    Loader {
        anchors.fill: parent
        active: game.rulesOpen
        sourceComponent: rulesPage
    }

    Component {
        id: rulesPage
        RulesScreen {
            objectName: "rulesPage"
            current: game.phase === "leer" ? null : game.view.rules
            onBackRequested: game.closeRules()
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: setupPage
        SetupScreen {
            objectName: "setup"
            names: game.options.names
            variant: game.options.variant
            turnRule: game.options.turnRule
            gap: game.options.gap
            first: game.options.first
            keyboard: game.keyboard
            notice: game.notice
            resumable: game.resumable
            onBegin: wish => game.begin(wish)
            onResume: game.takeUp()
            onRulesRequested: game.openRules()
            onLeaveRequested: game.exitRequested()
        }
    }
    Component {
        id: handoverPage
        HandoverScreen {
            objectName: "handover"
            view: game.view
            notice: game.notice
            playerName: game.view.names[game.view.placing]
            other: game.view.names[1 - game.view.placing]
            onAccepted: game.turnPage(game.session.acceptHandover())
            onRulesRequested: game.openRules()
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: placementPage
        PlacementScreen {
            objectName: "placement"
            view: game.view
            placement: game.placement
            actions: game.actions
            notice: game.notice
            onConfirmed: if (game.proceed(game.session.confirmFleet())) { game.cleanSecret(); Input.hold(500) }
            onRulesRequested: game.openRules()
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: cleaningPage
        CleaningScreen {
            objectName: "cleaning"
            view: game.view
            notice: game.notice
            nextName: game.view.placing === 0 ? game.view.names[1] : ""
            busy: game.cleaning
            onCleanAgain: game.cleanSecret()
            onFinished: game.turnPage(game.session.finishCleaning())
            onRulesRequested: game.openRules()
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: readyPage
        ReadyScreen {
            objectName: "ready"
            view: game.view
            notice: game.notice
            onBegin: game.turnPage(game.session.startBattle())
            onRulesRequested: game.openRules()
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: battlePage
        BattleScreen {
            objectName: "battle"
            view: game.view
            notice: game.notice
            onFire: (index, revision) => game.shoot(index, revision)
            onRulesRequested: game.openRules()
            onPauseRequested: game.pauseRequested()
        }
    }
    Component {
        id: victoryPage
        VictoryScreen {
            objectName: "victory"
            view: game.view
            onRematch: game.turnPage(game.session.rematch())
            onNewGame: {
                game.setUp()
                game.cleaner.clean("page")
                Input.hold(500)
            }
            onLeaveRequested: {
                game.retrySave()
                game.exitRequested()
            }
        }
    }
}

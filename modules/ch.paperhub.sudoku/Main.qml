
import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "parts"
import "parts/palette.mjs" as Look
import "parts/texts.mjs" as Texts
import "rules/game.mjs" as Rules
import "screens"

GameModule {
    id: game

    gameColors: GameColors {
        ink: Look.ink
        paper: Look.paper
        face: Look.face
        accent: Look.accent
        second: Look.accent
        danger: Look.danger
    }

    property string page: "menu"
    property string returnPage: "menu"
    property string notice: ""
    property string bookNotice: ""
    property string feedback: "guide"
    property var feedbackFields: ({})
    property var match: null
    property var openMatch: null
    property bool parked: false     // the open puzzle was put aside through the pause menu: replacing it needs a confirmation
    property var clues: []
    property int level: 0
    property int selected: -1
    property var book: Rules.newBook()
    property bool bookLocked: false
    property bool bookDirty: false
    property bool finishPending: false
    readonly property bool inPlay: page === "board" || (page === "rules" && returnPage === "board")

    function word(key, fields) { return Texts.text(I18n.language, key, fields) }

    function go(destination) {
        page = destination
        cleaner.clean("page")
        Input.hold(500)
    }

    function readBook() {
        const saved = storage.settings()
        if (!saved || !Object.keys(saved).length) return
        if (Rules.validBook(saved)) {
            book = saved
            level = saved.level
        } else {
            bookLocked = true
            bookNotice = saved.schema > Rules.SCHEMA ? "settingsNewer" : "settingsBroken"
        }
    }

    function writeBook() {
        if (!bookLocked) bookDirty = !storage.storeSettings(book)
    }

    function start(resume) {
        readBook()
        const saved = storage.load()
        if (saved.status === "leer") return
        if (saved.status === "neuer" || saved.schema > Rules.SCHEMA) {
            askInvalid("Spielstand stammt von einer neueren Version")
            return
        }
        const loaded = Rules.parse(saved.payload)
        if ((saved.status !== "ok" && saved.status !== "sicherung") || !loaded) {
            askInvalid("Spielstand nicht lesbar")
            return
        }
        if (saved.status === "sicherung") notice = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
        if (resume) resumeMatch(loaded)
        else openMatch = loaded
    }

    function askInvalid(title) {
        notice = title
        dialog.open({title: title, text: word("invalid"), actions: [
            {id: "leave", label: "Zur Spielebibliothek", kind: "primary"},
            {id: "new", label: "Neue Partie", kind: "danger"}
        ]}, answer => {
            if (answer === "new") go("setup")
            else exitRequested()
        })
    }

    function setMatch(next) {
        match = next
        openMatch = null
        parked = false
        clues = Rules.cluesFor(next.level, next.seed)
        selected = -1
        feedback = "guide"
        feedbackFields = ({})
    }

    function resumeMatch(loaded) {
        setMatch(loaded)
        if (Rules.solved(loaded.cells)) {
            finishPending = true
            keep()
            go("result")
        } else go("board")
    }

    function startPuzzle(toLevel, seed) {
        const attempt = Date.now().toString(36) + "-" + Math.floor(Math.random() * 4294967296).toString(36)
        level = toLevel
        setMatch(Rules.fresh(toLevel, seed, attempt))
        finishPending = false
        book = Object.assign({}, book, {level: toLevel})
        writeBook()
        keep()
        go("board")
    }

    function anotherPuzzle(toLevel) {
        const previous = openMatch || match
        let seed = Math.floor(Math.random() * 4294967296)
        if (previous && seed === previous.seed) seed = (seed + 1) >>> 0
        startPuzzle(toLevel, seed)
    }

    // Way back from the pause menu: the main menu offers the puzzle as "Continue"
    readonly property bool canOpenMainMenu: page !== "menu"
    function openMainMenu() {
        if (match && !Rules.solved(match.cells)) {
            openMatch = match
            parked = true
        }
        go("menu")
    }

    function newPuzzle() {
        if (!parked || !openMatch) { anotherPuzzle(level); return }
        const wanted = level
        dialog.open({title: "Angefangene Partie ersetzen?", text: "Die angefangene Partie geht verloren.", actions: [
            {id: "back", label: "Zurück", kind: "primary"},
            {id: "new", label: "Neue Partie", kind: "danger"}
        ]}, answer => {
            Input.hold(500)
            if (answer === "new") anotherPuzzle(wanted)
        })
    }

    function restart() {
        // The shell has already asked. The same puzzle starts over.
        if (match) startPuzzle(match.level, match.seed)
        else anotherPuzzle(level)
    }

    function keep() {
        const progress = Rules.progress(match.cells, clues)
        saveFailed = !storage.save(JSON.stringify(match), progress.filled + " / " + progress.total, Rules.SCHEMA)
        if (saveFailed || !finishPending) return

        if (!bookLocked) {
            const updated = Rules.recordWin(book, match)
            if (updated !== book) {
                book = updated
                writeBook()
            }
            if (bookDirty) return
        }
        // Only after the statistics have been saved may the finished save disappear.
        saveFailed = !storage.clear()
        finishPending = saveFailed
    }

    function conceal() {
        if (page === "board" && pages.item) pages.item.cancelInk()
        if (bookDirty) writeBook()
        if (match && (saveFailed || finishPending)) keep()
    }

    function leave() {
        conceal()
        if (!saveFailed) {
            exitRequested()
            Input.hold(500)
            return
        }
        dialog.open({title: "Der letzte Stand liess sich nicht sichern", text: word("lostSave"), actions: [
            {id: "back", label: "Zurück", kind: "primary"},
            {id: "leave", label: "Trotzdem verlassen", kind: "danger"}
        ]}, answer => {
            if (answer === "leave") exitRequested()
        })
    }

    function showRules() {
        returnPage = page
        go("rules")
    }

    function selectCell(index, message) {
        selected = index
        feedback = message || (clues[index] ? "given" : "selected")
        Input.hold(500)
    }

    function play(action, success, fields) {
        const next = Rules.apply(match, action)
        if (next.error) feedback = next.error
        else {
            match = next.state
            selected = next.index
            feedback = Rules.conflicts(match.cells).some(Boolean) ? "conflict" : success
            feedbackFields = fields || ({})
            const finished = Rules.solved(match.cells)
            finishPending = finished
            keep()
            if (finished) go("result")
            else if (match.moves % 12 === 0) cleaner.clean("page")
        }
        Input.hold(500)
    }

    Rectangle { anchors.fill: parent; color: Look.paper }

    PageHeader {
        id: header
        title: ({
            menu: "", setup: "Neue Partie", board: "Sudoku", rules: "Spielregeln",
            stats: "Statistik", result: "Sudoku"
        })[game.page]
        canGoBack: ["setup", "stats", "rules"].includes(game.page)
        corner: ["menu", "result"].includes(game.page) ? "library" : game.inPlay ? "pause" : ""
        onExitRequested: game.leave()
        onPauseRequested: {
            game.pauseRequested()
            Input.hold(500)
        }
        onBackRequested: game.go(game.page === "rules" ? game.returnPage : "menu")
    }

    Label {
        visible: game.page === "menu"
        x: Theme.margin
        y: header.y
        height: Theme.touch
        text: "Sudoku"
        role: "display"
        color: Look.ink
    }

    Rectangle {
        objectName: "notice"
        readonly property string message: game.saveFailed
            ? I18n.tr("Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter.")
            : game.bookDirty ? game.word("settingsFailed")
            : game.notice ? I18n.tr(game.notice) : game.word(game.bookNotice)
        visible: message !== ""
        x: Theme.margin
        y: 208
        width: noticeText.implicitWidth + 48
        height: 60
        radius: Theme.radius
        border.width: 4
        border.color: Look.ink
        color: Look.face
        Label {
            id: noticeText
            anchors.centerIn: parent
            role: "caption"
            color: Look.ink
            text: parent.message
        }
    }

    Loader {
        id: pages
        x: Theme.margin
        y: 280
        width: game.width - 2 * Theme.margin
        height: game.height - y - Theme.margin
        sourceComponent: ({
            menu: menuView, setup: setupView, board: boardView, rules: rulesView,
            stats: statsView, result: resultView
        })[game.page]
    }

    component WideButton: ActionButton {
        width: parent.width
        kind: "secondary"
    }

    component MainButton: WideButton {
        height: 150
        textSize: 46
        kind: "primary"
    }

    component Copy: Label {
        width: Math.min(parent.width, 1110)
        wrapMode: Text.WordWrap
        lineHeight: 1.15
        color: Look.ink
    }

    Component {
        id: menuView
        Column {
            objectName: "menu"
            spacing: Theme.gap

            Hero {}
            MainButton {
                objectName: "menu.resume"
                visible: game.openMatch !== null
                text: "Fortsetzen"
                onClicked: game.resumeMatch(game.openMatch)
            }
            WideButton {
                objectName: "menu.new"
                height: game.openMatch ? Theme.touch : 150
                textSize: game.openMatch ? 38 : 46
                kind: game.openMatch ? "secondary" : "primary"
                text: "Neue Partie"
                onClicked: game.go("setup")
            }
            WideButton { objectName: "menu.stats"; text: "Statistik"; onClicked: game.go("stats") }
            WideButton { objectName: "menu.rules"; text: "Spielregeln"; onClicked: game.showRules() }
        }
    }

    Component {
        id: setupView
        Item {
            objectName: "setup"
            Column {
                width: parent.width
                spacing: 48

                Hero { height: 680 }
                Column {
                    width: parent.width
                    spacing: Theme.gap
                    Label { role: "heading"; color: Look.ink; text: game.word("difficulty") }
                    Row {
                        width: parent.width
                        spacing: Theme.gap
                        Repeater {
                            model: Rules.LEVELS
                            ActionButton {
                                required property int index
                                readonly property bool chosen: game.level === index
                                objectName: "level." + index
                                width: (parent.width - (Rules.LEVELS - 1) * Theme.gap) / Rules.LEVELS
                                text: game.word("level" + index)
                                iconSource: chosen ? Qt.resolvedUrl("art/check.svg") : ""
                                kind: chosen ? "primary" : "secondary"
                                onClicked: {
                                    game.level = index
                                    Input.hold(500)
                                }
                            }
                        }
                    }
                    Copy { text: game.word("detail" + game.level) }
                }
            }
            MainButton {
                objectName: "setup.begin"
                anchors.bottom: parent.bottom
                text: "Partie beginnen"
                // The library has already confirmed replacing a running save, newPuzzle() asks after the pause menu.
                onClicked: game.newPuzzle()
            }
        }
    }

    Component {
        id: boardView
        Board {
            cells: game.match.cells
            clues: game.clues
            selected: game.selected
            canUndo: game.match.history.length > 0
            status: game.word(game.feedback, game.feedbackFields)
            onSelectCell: index => game.selectCell(index)
            onUnclear: index => game.selectCell(index, "unread")
            onEnterDigit: (index, digit) => game.play(
                {type: "enter", index: index, digit: digit}, digit ? "entered" : "erased", {digit: digit})
            onUndo: game.play({type: "undo"}, "undone")
            onHelp: game.showRules()
        }
    }

    Component {
        id: rulesView
        RulesPage {}
    }

    Component {
        id: statsView
        Column {
            objectName: "stats"
            spacing: 48
            Hero { height: 620 }
            StatsTable { book: game.book }
            Copy { text: game.word("statsDetail") }
        }
    }

    Component {
        id: resultView
        Item {
            objectName: "result"
            Column {
                width: parent.width
                spacing: Theme.gap
                Hero { height: 830 }
                Label {
                    role: "display"
                    color: Look.ink
                    text: game.word("solved")
                }
                Label {
                    role: "heading"
                    color: Look.ink
                    text: game.word("level" + game.match.level)
                }
                Copy {
                    text: game.word("result", {
                        total: Rules.progress(game.match.cells, game.clues).total,
                        moves: game.match.moves
                    })
                }
            }
            Column {
                anchors.bottom: parent.bottom
                width: parent.width
                spacing: Theme.gap
                WideButton {
                    objectName: "result.new"
                    text: "Neue Partie"
                    onClicked: {
                        game.conceal()
                        game.go("menu")
                    }
                }
                MainButton {
                    objectName: "result.again"
                    text: "Nochmals spielen"
                    onClicked: {
                        game.conceal()
                        game.anotherPuzzle(game.match.level)
                    }
                }
            }
        }
    }
}

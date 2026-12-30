import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "rules/game.mjs" as R
import "parts/palette.mjs" as P
import "parts/texts.mjs" as T
import "screens"
import "parts"

GameModule {
    id: game
    property string page: "menu"
    property string origin: "menu"
    property var match: null
    property var previous: null
    property var pending: null      // open game that the main menu offers as "Continue"
    property bool parked: false     // it was put aside through the pause menu: replacing it needs a confirmation
    readonly property int cleanEvery: 8     // moves between two cleanings during the game
    property int selected: -1
    property string statusLine: T.choose
    property string notice: ""
    property bool finished: false
    property int deck: 0
    property int scene: 0
    property string optionNotice: ""
    function choose(cards, landscape) {
        deck = cards
        scene = landscape
        if (storage.settings().schema > 1) optionNotice = T.optionFuture
        else optionNotice = storage.storeSettings({schema: 1, deck: deck, scene: scene}) ? "" : T.optionError
        Input.hold(500)
    }
    function settingsPage() {
        origin = page
        show("design")
    }
    gameColors: GameColors { ink: P.pine; paper: P.ivory; accent: P.pine; second: P.pine; danger: P.berry }
    function show(where) {
        page = where
        cleaner.clean("page")
        Input.hold(500)
    }
    function start(resume) {
        const options = storage.settings()
        if (options.schema === 1) {
            if (Number.isInteger(options.deck) && T.decks[options.deck]) deck = options.deck
            if (Number.isInteger(options.scene) && T.tables[options.scene]) scene = options.scene
        }
        const saved = storage.load()
        if (saved.status === "leer") return
        const future = saved.status === "neuer" || saved.schema > R.SCHEMA
        const data = !future && saved.status !== "defekt" ? R.parse(saved.payload) : null
        if (!data) {
            dialog.open({title: future ? T.newer : T.broken, text: T.replace, actions: [
                {id: "library", label: T.library, kind: "primary"}, {id: "new", label: T.newGame, kind: "danger"}
            ]}, choice => { if (choice === "new") deal(); else exitRequested() })
            return
        }
        if (saved.status === "sicherung") notice = T.backup
        pending = data
        if (resume) proceed()
    }
    function proceed() {
        match = pending.current
        previous = pending.previous
        pending = null
        parked = false
        show("play")
    }
    function keep() {
        if (finished) saveFailed = !storage.clear()
        else if (match) saveFailed = !storage.save(JSON.stringify({current: match, previous: previous}),
            T.summary(R.score(match), match.moves), R.SCHEMA)
    }
    function conceal() { if (saveFailed) keep() }
    // Only to the library. "Pause" always opens the pause menu, there the shell asks for confirmation itself.
    function leave() {
        if (saveFailed) keep()
        if (saveFailed) {
            dialog.open({title: T.leaveFailed, text: T.loss, actions: [
                {id: "back", label: T.back, kind: "primary"}, {id: "leave", label: T.leaveAnyway, kind: "danger"}
            ]}, choice => { if (choice === "leave") exitRequested() })
        } else exitRequested()
        Input.hold(500)
    }
    // Way back from the pause menu: the main menu offers the game as "Continue"
    readonly property bool canOpenMainMenu: page !== "menu"
    function openMainMenu() {
        if (match && !finished) {
            pending = {current: match, previous: previous}
            parked = true
        }
        selected = -1
        statusLine = T.choose
        show("menu")
    }
    function newGame() {
        if (!parked || !pending) { deal(); return }
        dialog.open({title: T.replaceOpen, text: T.replaceOpenText, actions: [
            {id: "back", label: T.back, kind: "primary"}, {id: "new", label: T.newGame, kind: "danger"}
        ]}, choice => { Input.hold(500); if (choice === "new") deal() })
    }
    function deal(seed) {
        pending = null
        parked = false
        finished = false
        match = R.fresh(seed === undefined ? Math.floor(Math.random() * 4294967296) : seed)
        previous = null
        selected = -1
        statusLine = T.choose
        keep()
        show("play")
    }
    function restart() { deal(match ? match.seed : undefined) }
    function endMatch() {
        finished = true
        keep()
        show("result")
    }
    function play(from, to) {
        const result = R.apply(match, from, to)
        if (result.error) statusLine = T.errors[result.error]
        else {
            statusLine = from === "draw" ? (match.stock.length ? T.drawn : T.recycled) : T.moved
            previous = match
            match = result.state
            selected = -1
            if (R.score(match) === R.SIZE) { endMatch(); return }
            keep()
            if (match.moves % cleanEvery === 0) cleaner.clean("page")
        }
        Input.hold(500)
    }
    function pick(place) {
        if (place === selected) { selected = -1; statusLine = T.choose }
        else if (selected >= 0 && place !== R.COLUMNS) {
            play(selected, place < R.COLUMNS ? place : place - 1)
            return
        } else if (place <= R.COLUMNS && (place === R.COLUMNS ? match.waste : match.columns[place]).length) {
            selected = place
            statusLine = T.target
        } else statusLine = place <= R.COLUMNS ? T.errors.empty : T.choose
        Input.hold(500)
    }
    function takeBack() {
        if (!previous) return
        match = previous
        previous = null
        selected = -1
        statusLine = T.undone
        keep()
        Input.hold(500)
    }
    function guide() { origin = page; show("guide") }
    function resign() {
        dialog.open({title: T.resign, text: T.resignInfo, actions: [
            {id: "keep", label: T.keepGame, kind: "primary"}, {id: "end", label: T.giveUp, kind: "danger"}
        ]}, choice => { if (choice === "end") endMatch() })
        Input.hold(500)
    }

    Rectangle { anchors.fill: parent; color: P.ivory }
    PageHeader {
        title: game.page === "guide" ? T.rules : game.page === "design" ? T.settings : T.title
        canGoBack: game.page === "guide" || game.page === "design"
        corner: game.page === "play" || (canGoBack && game.origin === "play") ? "pause" : canGoBack ? "" : "library"
        onBackRequested: game.show(game.origin)
        onPauseRequested: { game.pauseRequested(); Input.hold(500) }
        onExitRequested: game.leave()
    }
    Label {
        x: Theme.margin; y: 218; width: parent.width - 2*x
        role: "caption"; wrapMode: Text.WordWrap
        readonly property string message: game.saveFailed ? T.failed : game.optionNotice || game.notice
        text: message ? "◇ " + I18n.tr(message) : ""
    }
    Loader {
        x: Theme.margin; y: 310
        width: parent.width - 2*x; height: parent.height - y - Theme.margin
        sourceComponent: game.page === "design" ? designPage : game.page === "guide" ? guidePage : game.page === "play" ? playPage : coverPage
    }
    Component {
        id: designPage
        Design {
            deck: game.deck; scene: game.scene
            onChoose: (cards, landscape) => game.choose(cards, landscape)
        }
    }
    Component {
        id: coverPage
        Item {
            Landscape {
                width: parent.width; height: 820; scene: game.scene
                Repeater {
                    model: [-1, 12, 27, 13, -1]
                    Card {
                        required property int index
                        required property int modelData
                        design: game.deck; card: modelData; back: modelData < 0
                        width: 204; height: 282; scale: 1.72
                        x: parent.width / 2 - width / 2 + (index - 2) * 204
                        y: 190 + Math.abs(index - 2) * 45
                        rotation: (index - 2) * 13
                    }
                }
            }
            Column {
                y: 870; width: parent.width; spacing: Theme.gap
                Label {
                    role: "display"; color: P.pine
                    text: I18n.tr(game.page === "result" ? (R.score(game.match) === R.SIZE ? T.won : T.ended) : T.title)
                }
                Label { role: "body"; text: I18n.tr(game.page === "result" ? T.summary(R.score(game.match), game.match.moves) : T.intro) }
                Item { width: 1; height: 24 }
                ActionButton {
                    visible: game.page === "menu" && !!game.pending
                    objectName: "continue"; width: parent.width; height: 150; textSize: 46; text: T.carryOn
                    onClicked: game.proceed()
                }
                ActionButton {
                    // If there is an open game, "Continue" is the primary button and this one a secondary button.
                    // The library has already asked about replacing the save before starting.
                    readonly property bool beside: game.page === "menu" && !!game.pending
                    objectName: "deal"; width: parent.width
                    height: beside ? Theme.touch : 150; textSize: beside ? 38 : 46
                    kind: beside ? "secondary" : "primary"
                    text: game.page === "result" ? T.again : T.newGame
                    onClicked: game.newGame()
                }
                ActionButton {
                    objectName: game.page === "result" ? "menu" : "rules"
                    width: parent.width; kind: "secondary"; text: game.page === "result" ? T.newGame : T.rules
                    onClicked: game.page === "result" ? game.show("menu") : game.guide()
                }
                ActionButton {
                    visible: game.page === "menu"
                    objectName: "settings"; width: parent.width; kind: "secondary"; text: T.settings
                    onClicked: game.settingsPage()
                }
            }
        }
    }
    Component {
        id: guidePage
        Column {
            spacing: 48
            Image { width: 520; height: 312; source: "art/preview.svg"; sourceSize: Qt.size(520,312) }
            Repeater {
                model: T.guide
                Column {
                    required property var modelData
                    width: parent.width; spacing: 12
                    Label { role: "heading"; text: I18n.tr(parent.modelData[0]); color: P.pine }
                    // at most about 60 characters per line
                    Label { width: Math.min(parent.width, 1100); wrapMode: Text.WordWrap; lineHeight: 1.15; text: I18n.tr(parent.modelData[1]) }
                }
            }
        }
    }
    Component {
        id: playPage
        Item {
            Label { role: "heading"; text: I18n.tr(T.summary(R.score(game.match), game.match.moves)); color: P.pine }
            Label { y: 82; width: parent.width; text: I18n.tr(game.statusLine); wrapMode: Text.WordWrap }
            Table {
                y: 210; width: parent.width; height: parent.height - y - Theme.touch - 48
                state: game.match; selected: game.selected; deck: game.deck; scene: game.scene
                onPick: place => game.pick(place)
                onDraw: game.play("draw", -1)
            }
            Row {
                anchors.bottom: parent.bottom; spacing: Theme.gap
                ActionButton { objectName: "undo"; text: T.undo; enabled: !!game.previous; kind: "secondary"; onClicked: game.takeBack() }
                ActionButton { objectName: "rules"; text: T.rules; kind: "secondary"; onClicked: game.guide() }
                ActionButton { objectName: "settings"; text: T.settings; kind: "secondary"; onClicked: game.settingsPage() }
                ActionButton { objectName: "resign"; text: T.giveUp; kind: "danger"; onClicked: game.resign() }
            }
        }
    }
}

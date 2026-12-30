import QtQuick
import PaperHub 1.4
import "../rules/match.mjs" as Rules
import "../rules/opponents.mjs" as Zoo
import "../parts"

// Game: at the top the opponent in its landscape, the board in the middle, the own buttons at the bottom.
Rectangle {
    id: page
    property var view
    property string speech
    property string notice          // save error or loaded backup, otherwise empty
    property string advice
    property bool taught: false     // do not show the usage hint any more
    property string task
    property int selected: -1
    property var targets: []
    property var hint: [-1, -1]
    property var promotion: null
    signal picked(int field)
    signal dropped()
    signal tapped(int field)
    signal missed()
    signal promoted(int piece)      // 0 = aborted
    signal undoRequested()
    signal hintRequested()
    signal resignRequested()
    signal rematch()
    signal otherOpponent()
    signal rulesRequested()
    signal leaveRequested()
    signal pauseRequested()

    readonly property var opponent: Zoo.byId(view.opponent)
    readonly property int rounds: Math.ceil(view.count / 2)
    readonly property bool warned: notice !== ""
    // the last three move pairs
    readonly property string record: {
        const log = view.log, first = Math.max(0, (Math.ceil(log.length / 2) - 3) * 2), parts = []
        for (let i = first; i < log.length; i += 2)
            parts.push((i / 2 + 1) + ". " + moveLabel(log[i]) + (log[i + 1] ? " " + moveLabel(log[i + 1]) : ""))
        return parts.join("   ")
    }
    function moveLabel(move) {
        if (!I18n.isEnglish) return move
        const pieces = { S: "N", L: "B", T: "R", D: "Q" }
        return move.replace(/^[SLTD]/, piece => pieces[piece])
                   .replace(/([1-8])([SLTD])([+#]?)$/, (_, rank, piece, check) => rank + "=" + pieces[piece] + check)
    }
    function squareName(field) { return "abcdefgh"[field % 8] + (Math.floor(field / 8) + 1) }

    color: Theme.paper

    Image {
        objectName: "sky"
        width: 1620; height: 300
        source: "../art/" + (!page.view.over ? "kopf" : page.view.result > 0 ? "sieg" : page.view.result < 0 ? "nacht" : "kopf") + ".svg"
        sourceSize: Qt.size(1620, 300)
    }
    Image {
        x: 60; y: 28; width: 250; height: 250
        source: "../art/" + page.view.opponent + ".svg"
        sourceSize: Qt.size(250, 250)
    }
    // Speech bubble. With a notice line it moves up, at the end it makes way for the corner button.
    Rectangle { x: 330; y: bubble.y + 98; width: 40; height: 40; rotation: 45; color: Theme.white; border.color: Theme.ink; border.width: 5 }
    Rectangle {
        id: bubble
        objectName: "bubble"
        x: 346; y: page.warned ? 16 : 40
        width: page.view.over ? corner.x - 24 - x : 900
        height: page.warned ? 180 : 220
        radius: 30
        color: Theme.white
        border.color: Theme.ink
        border.width: 5
        Rectangle { x: -1; y: 97; width: 14; height: 42; color: Theme.white }
        Column {
            anchors { left: parent.left; right: parent.right; verticalCenter: parent.verticalCenter; leftMargin: 44; rightMargin: 36 }
            spacing: page.warned ? 2 : 8
            Label {
                objectName: "result"
                visible: page.view.over
                role: page.warned ? "heading" : "title"
                text: I18n.tr(page.view.result > 0 ? "Gewonnen" : page.view.result < 0 ? page.opponent.name + " gewinnt" : "Unentschieden")
            }
            Label {
                visible: !page.view.over
                role: "caption"
                font.variableAxes: ({ wght: 700, wdth: 90 })
                color: Theme.petrol
                text: I18n.tr(page.opponent.name + ", " + page.opponent.animal + " auf " + page.opponent.height + " m")
            }
            Label {
                objectName: "speech"
                width: parent.width
                role: "chart"
                font.pixelSize: page.warned && page.view.over ? 38 : 46
                lineHeight: 0.92
                wrapMode: Text.WordWrap
                maximumLineCount: 2
                text: I18n.isEnglish ? "“" + I18n.tr(page.speech) + "”" : "«" + page.speech + "»"
            }
        }
    }
    Notice { objectName: "notice"; x: 346; y: 208; width: 900; height: 88; text: page.notice }
    // Top right: during the game "Pause", at the end the way to the library
    Rectangle {
        id: corner
        x: 1560 - width; y: 48
        width: page.view.over ? leave.implicitWidth : 300; height: Theme.touch
        radius: Theme.radius
        color: Theme.paper
        ActionButton { objectName: "menu"; visible: !page.view.over; anchors.fill: parent; kind: "secondary"; text: "Pause"; onClicked: page.pauseRequested() }
        ActionButton { id: leave; objectName: "leave"; visible: page.view.over; anchors.fill: parent; kind: "secondary"; text: "Zur Spielebibliothek"; onClicked: page.leaveRequested() }
    }
    Rectangle {
        x: 1260; y: 176; width: 300; height: Theme.touch
        radius: Theme.radius
        color: Theme.paper
        ActionButton { objectName: "rules"; anchors.fill: parent; kind: "secondary"; text: "Spielregeln"; onClicked: page.rulesRequested() }
    }

    Item {
        x: 60; y: 306; width: 1500; height: 64
        Prey { pieces: page.view.prey[1 - page.view.side]; lead: -page.view.balance }
        Label {
            objectName: "status"
            anchors.right: parent.right
            height: 64
            font.variableAxes: ({ wght: 700, wdth: 90 })
            color: page.view.check >= 0 ? Theme.red : Theme.ink
            text: I18n.tr(page.view.over ? Rules.REASONS[page.view.reason]
                : page.task === "zug" ? page.opponent.name + " denkt nach …"
                : page.task === "tipp" ? "Ich suche einen guten Zug …"
                : page.advice !== "" ? page.advice
                : page.hint[0] >= 0 ? "Tipp: " + page.squareName(page.hint[0]) + " nach " + page.squareName(page.hint[1]) + ", dick umrahmt"
                : page.view.check >= 0 ? "Schach. Du bist am Zug" : "Du bist am Zug")
        }
    }

    Board {
        id: board
        objectName: "board"
        x: 60; y: 376
        board: page.view.board
        side: page.view.side
        flipped: page.view.side === 1
        last: page.view.last
        check: page.view.check
        selected: page.selected
        targets: page.targets
        hint: page.hint
        active: page.view.yours && page.promotion === null
        onPicked: field => page.picked(field)
        onDropped: page.dropped()
        onTapped: field => page.tapped(field)
        onMissed: page.missed()
    }

    Item {
        x: 60; y: 1882; width: 1500; height: 64
        Prey { id: own; pieces: page.view.prey[page.view.side]; lead: page.view.balance }
        Label {
            objectName: "record"
            anchors { left: own.right; leftMargin: 20; right: parent.right }
            height: 64
            horizontalAlignment: Text.AlignRight
            elide: Text.ElideLeft
            color: Theme.muted
            text: I18n.tr(page.view.over ? page.rounds + (page.rounds === 1 ? " Zug" : " Züge") + (page.view.helps ? ", Hilfen: " + page.view.helps : ", ohne Hilfe")
                : page.view.count < 2 && !page.taught ? "Figur antippen oder zum Zielfeld ziehen" : page.record)
        }
    }

    component Key: ActionButton { width: 484; height: Theme.touch; implicitWidth: 0 }
    Row {
        x: 60; y: 1970
        spacing: Theme.gap
        visible: !page.view.over
        Key { objectName: "undo"; kind: "secondary"; text: "Zurücknehmen"; enabled: page.view.canUndo; onClicked: page.undoRequested() }
        Key { objectName: "hint"; kind: "secondary"; text: "Tipp"; enabled: page.view.yours && page.task === ""; onClicked: page.hintRequested() }
        Key { objectName: "resign"; kind: "danger"; text: "Aufgeben"; onClicked: page.resignRequested() }
    }
    Row {
        x: 60; y: 1970
        height: 150
        spacing: Theme.gap
        visible: page.view.over
        Key { objectName: "rematch"; width: 738; height: 150; textSize: 46; text: "Revanche"; onClicked: page.rematch() }
        Key { objectName: "other"; width: 738; anchors.verticalCenter: parent.verticalCenter; kind: "secondary"; text: "Neue Partie"; onClicked: page.otherOpponent() }
    }

    // Promotion of a pawn. The header stays free, "Pause" and "Game rules" are reachable.
    MouseArea {
        objectName: "promotion"
        anchors.fill: parent
        anchors.topMargin: 300
        visible: page.promotion !== null
        onClicked: page.promoted(0)
        Rectangle {
            x: 310; y: 580; width: 1000; height: 532
            radius: Theme.radius
            color: Theme.white
            border.color: Theme.ink
            border.width: 8
            MouseArea { anchors.fill: parent }
            Label { width: parent.width; y: 30; horizontalAlignment: Text.AlignHCenter; role: "heading"; text: I18n.tr("Dein Bauer wird befördert") }
            Row {
                anchors.horizontalCenter: parent.horizontalCenter; y: 126
                spacing: Theme.gap
                Repeater {
                    model: [5, 4, 3, 2]
                    Rectangle {
                        required property int modelData
                        objectName: "promote." + modelData
                        width: 210; height: 240
                        radius: Theme.radius
                        color: choice.pressed ? Theme.gold : "#FBF1D3"
                        border.color: Theme.ink
                        border.width: 4
                        Image { x: 15; y: 6; width: 180; height: 180; sourceSize: Qt.size(180, 180); source: "../art/" + "wb"[page.view.side] + ".pnbrqk"[parent.modelData] + ".svg" }
                        Label { width: parent.width; y: 186; height: 44; role: "caption"; horizontalAlignment: Text.AlignHCenter; text: I18n.tr(["Springer", "Läufer", "Turm", "Dame"][parent.modelData - 2]) }
                        MouseArea { id: choice; anchors.fill: parent; onClicked: page.promoted(parent.modelData) }
                    }
                }
            }
            ActionButton { objectName: "promotion.close"; x: 290; y: 392; width: 420; kind: "quiet"; text: "Schliessen"; onClicked: page.promoted(0) }
        }
    }
}

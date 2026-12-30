import QtQuick
import PaperHub 1.4
import "gefecht.mjs" as Words
import "style.mjs" as Style

// Order of the enemies while it is their turn, 2100 × 262: who has already gone and what it brought, who is acting,
// who is still to come. One card per enemy, at most seven.
Item {
    id: board
    property var view
    readonly property var turns: Words.turnsOf(view)
    readonly property int gap: 16
    readonly property int wide: Math.min(520, Math.floor((width - gap * (turns.length - 1)) / Math.max(1, turns.length)))
    width: 2100; height: 262
    Repeater {
        model: board.turns.length
        Rectangle {
            id: card
            required property int index
            readonly property var turn: board.turns[index] || { tank: { name: "", hp: 0, maxHp: 1, emblem: "" }, state: "", text: "", hurt: 0 }
            readonly property bool now: turn.state === "dran"
            readonly property bool past: turn.state === "war"
            readonly property color front: now ? Style.C.ink : Style.C.white
            objectName: "foe." + index
            x: index * (board.wide + board.gap)
            width: board.wide; height: 262
            radius: 12
            color: now ? Style.C.yellow : past ? Style.C.steelDark : "transparent"
            border.color: now ? Style.C.white : Style.C.steelLight
            border.width: now ? 5 : 3
            Rectangle {
                x: 14; y: 14; width: 56; height: 56; radius: 6
                color: Style.C.red
                border.color: card.front
                border.width: 3
                Image { anchors.centerIn: parent; width: 44; height: 44; source: card.turn.tank.emblem === "" ? "" : Qt.resolvedUrl("../../art/emblem-" + card.turn.tank.emblem + ".svg"); sourceSize: Qt.size(44, 44) }
            }
            Label {
                objectName: "foe.name"
                x: 82; y: 10; width: parent.width - 94; height: 64
                wrapMode: Text.WordWrap
                fontSizeMode: Text.Fit
                minimumPixelSize: 28
                font.pixelSize: 36
                lineHeight: 0.86
                font.variableAxes: ({ wght: 750, wdth: 74 })
                color: card.front
                text: I18n.tr(card.turn.tank.name)
            }
            Bar { x: 14; y: 84; width: parent.width - 28; height: 22; share: card.turn.tank.hp / card.turn.tank.maxHp; tone: Style.C.rust }
            Label {
                x: 14; y: 112; width: parent.width - 28; height: 40
                font.pixelSize: 28
                font.variableAxes: ({ wght: 750, wdth: 80 })
                color: card.now ? Style.C.ink : Style.C.steelLight
                text: I18n.tr(card.now ? "JETZT" : card.past ? "FERTIG" : "FOLGT")
            }
            Label {
                objectName: "foe.text"
                x: 14; y: 150; width: parent.width - 28; height: 104
                verticalAlignment: Text.AlignTop
                wrapMode: Text.WordWrap
                font.pixelSize: board.wide > 400 ? 34 : 30
                lineHeight: 0.92
                font.variableAxes: ({ wght: 600, wdth: 78 })
                color: card.front
                text: I18n.tr(card.turn.text)
            }
        }
    }
}

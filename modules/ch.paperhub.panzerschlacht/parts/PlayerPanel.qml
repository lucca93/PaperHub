import QtQuick
import PaperHub 1.4

// A player's panel in the header of the battle. The right panel is built mirrored.
// Turn = dark surface, golden label with arrow and the words "to play".
Rectangle {
    id: panel
    property var tank
    property int side: 0
    property bool active: false
    readonly property color front: active ? Theme.white : Theme.ink
    readonly property bool low: tank.hp <= tank.maxHp * 0.3
    readonly property int inner: width - 140  // Width next to the crest
    function place(x, w) { return side === 0 ? x : width - x - w }

    width: 638; height: 170          // "Pause" lies to the right of it in the corner
    color: active ? Theme.ink : Theme.paper

    Emblem {
        x: panel.place(12, width); y: 33
        width: 104
        emblem: panel.tank.emblem
        tint: panel.tank.color
        border.color: panel.active ? Theme.white : Theme.ink
    }

    NameLabel {
        objectName: "player." + panel.side + ".name"
        x: panel.place(128, width); y: 10
        width: panel.active ? panel.inner - 172 : panel.inner
        size: 54
        horizontalAlignment: panel.side === 0 ? Text.AlignLeft : Text.AlignRight
        color: panel.front
        text: I18n.tr(panel.tank.name)
    }
    Rectangle {
        objectName: "player." + panel.side + ".turn"
        visible: panel.active
        x: panel.place(panel.width - 12 - width, width); y: 16
        width: 164; height: 60
        radius: 8
        color: Theme.gold
        Row {
            anchors.centerIn: parent
            spacing: 4
            layoutDirection: panel.side === 0 ? Qt.RightToLeft : Qt.LeftToRight
            Glyph { width: 32; height: 32; anchors.verticalCenter: parent.verticalCenter; name: panel.side === 0 ? "left" : "right" }
            Label { role: "heading"; font.pixelSize: 32; text: I18n.tr("am Zug") }
        }
    }

    // Hit points
    Glyph { x: panel.place(128, width); y: 102; width: 40; height: 40; name: "heart"; tint: panel.active ? Theme.white : Theme.red }
    Rectangle {
        id: track
        x: panel.place(176, width); y: 100
        width: 120; height: 44
        color: Theme.white
        border.color: Theme.ink
        border.width: 4
        Rectangle {
            readonly property real share: Math.max(0, Math.min(1, panel.tank.hp / panel.tank.maxHp))
            y: 8
            x: panel.side === 0 ? 8 : parent.width - 8 - width
            width: Math.round((parent.width - 16) * share); height: 28
            color: panel.low ? Theme.red : Theme.petrol
        }
    }
    Label {
        objectName: "player." + panel.side + ".hp"
        x: panel.place(304, width); y: 88
        width: 150; height: 68
        role: "heading"
        font.pixelSize: 44
        font.variableAxes: ({ wght: 750, wdth: 75 })
        horizontalAlignment: panel.side === 0 ? Text.AlignLeft : Text.AlignRight
        color: panel.front
        text: I18n.tr(Math.ceil(panel.tank.hp) + "/" + Math.round(panel.tank.maxHp))
    }

    // Fuel
    Glyph { x: panel.place(462, width); y: 102; width: 34; height: 40; name: "fuel"; tint: panel.front }
    Label {
        objectName: "player." + panel.side + ".fuel"
        x: panel.place(500, width); y: 88
        width: 62; height: 68
        font.pixelSize: 36
        font.variableAxes: ({ wght: 600, wdth: 75 })
        horizontalAlignment: panel.side === 0 ? Text.AlignLeft : Text.AlignRight
        color: panel.front
        text: I18n.tr(Math.floor(panel.tank.fuel))
    }
    Rectangle {
        objectName: "player." + panel.side + ".shield"
        visible: panel.tank.shield ? true : false
        x: panel.place(570, width); y: 94
        width: 52; height: 56
        radius: 8
        color: Theme.gold
        border.color: Theme.ink
        border.width: 3
        Glyph { anchors.centerIn: parent; width: 42; height: 42; name: "shield" }
    }
    Rectangle { anchors { left: parent.left; right: parent.right; bottom: parent.bottom } height: 6; color: Theme.ink }
}

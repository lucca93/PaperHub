import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// A player in the player bar: coat of arms, name, gift, points, stock. Whoever's turn it is wears a dark band and a pennant.
Item {
    id: card
    property var player
    property bool active: false
    property string gift                // character whose gift applies, otherwise empty
    property int limit: 9               // this many the storage holds per resource
    signal clicked()
    height: 152
    readonly property bool narrow: width < 450
    readonly property bool tucked: narrow && gift !== ""        // then the gift sits below the coat of arms, the name keeps its place

    Rectangle {
        y: 0; width: parent.width; height: 140
        color: Look.PLATE
        radius: 10
        border.color: Look.FRAME
        border.width: card.active ? 6 : 3
        Rectangle {
            x: parent.border.width; y: x; width: parent.width - 2 * x; height: 70 - x
            color: card.active ? Theme.ink : Look.SAND
        }
        Rectangle { x: 4; y: 70; width: parent.width - 8; height: 3; color: Look.FRAME }
    }
    // pennant towards the map
    Rectangle {
        visible: card.active
        x: card.width / 2 - 17; y: 122
        width: 34; height: 34
        rotation: 45
        color: Look.RED
        border.color: Look.FRAME; border.width: 4
    }
    Rectangle { visible: card.active; x: card.width / 2 - 40; y: 100; width: 80; height: 34; color: Look.PLATE }

    Coat { x: card.tucked ? 18 : card.narrow ? 6 : 8; y: card.tucked ? 8 : card.narrow ? 24 : 12; coat: card.player.coat; size: card.tucked ? 68 : card.narrow ? 88 : 116 }
    NameTag {
        objectName: "name"
        x: card.narrow ? 98 : 138; y: 6; width: score.x - x - (card.gift === "" || card.tucked ? 4 : 64); height: 62
        text: I18n.tr(card.player.name)
        size: 38
        color: card.active ? Look.PLATE : Theme.ink
    }
    // The gift icons are coloured and need a light ground on the dark band.
    Rectangle {
        id: present
        visible: card.gift !== ""
        x: card.tucked ? 27 : score.x - width - 8; y: card.tucked ? 82 : 12
        width: 50; height: 50
        radius: 6
        color: Look.PLATE
        Sign { anchors.centerIn: parent; name: card.gift === "" ? "" : "gabe-" + card.gift; size: 44 }
    }
    Script {
        id: score
        objectName: "points"
        anchors { right: parent.right; rightMargin: card.narrow ? 10 : 18 }
        y: 4; height: 64
        text: I18n.tr(card.player.points)
        size: card.narrow ? 46 : 54
        strength: 800
        color: card.active ? Look.GOLD : Theme.ink
    }
    Goods {
        x: card.narrow ? 100 : 134; y: card.narrow ? 88 : 84
        amounts: card.player.goods
        all: true
        full: card.limit
        size: card.narrow ? 34 : 42
        spacing: 0
        step: Math.min(150, (card.width - x - 4) / 4)
    }
    MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: card.clicked() }
}

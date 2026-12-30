import QtQuick
import PaperHub 1.4
import "ui.mjs" as Ui

// Label above a tank: crest on the player colour, name, hit point bar.
Rectangle {
    id: tag
    property string name
    property string emblem
    property string tint: "rot"
    property real hp: 0
    property real maxHp: 1
    property bool active: false
    readonly property bool low: hp <= maxHp * 0.3
    width: 74 + Math.max(126, Math.ceil(title.implicitWidth)) + 14
    height: 68
    radius: 8
    color: active ? Theme.white : Theme.paper
    border.color: Theme.ink
    border.width: active ? 5 : 3

    Rectangle {
        x: 8; y: 8
        width: 52; height: 52
        radius: 5
        color: Ui.colorOf(tag.tint)
        border.color: Theme.ink
        border.width: 3
        Image {
            anchors.centerIn: parent
            width: 42; height: 42
            source: tag.emblem === "" ? "" : Qt.resolvedUrl("../art/emblem-" + tag.emblem + ".svg")
            sourceSize: Qt.size(42, 42)
        }
    }
    Label {
        id: title
        x: 72; y: 3; height: 36
        role: "caption"
        font.pixelSize: 29
        font.weight: 750
        font.variableAxes: ({ wght: 750, wdth: 80 })
        text: I18n.tr(tag.name)
    }
    Rectangle {
        x: 72; y: 40
        width: tag.width - 86; height: 19
        color: Theme.white
        border.color: Theme.ink
        border.width: 3
        Rectangle {
            x: 3; y: 3; height: 13
            width: Math.round((parent.width - 6) * Math.max(0, Math.min(1, tag.hp / Math.max(1, tag.maxHp))))
            color: tag.low ? Theme.red : Theme.petrol
        }
        Repeater {      // Quarter marks so that the share can be read in grayscale too
            model: 3
            Rectangle { required property int index; x: Math.round((index + 1) * (parent.width - 3) / 4); y: 3; width: 3; height: 5; color: Theme.ink }
        }
    }
}

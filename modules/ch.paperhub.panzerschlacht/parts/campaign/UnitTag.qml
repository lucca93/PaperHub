import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Label of a unit on the field: crest, name, hit points as number and bar, signs for status effects.
// Own side light, enemies dark: that way they can be told apart at a glance in grayscale too.
Rectangle {
    id: tag
    property string name
    property string emblem
    property bool foe: false
    property real hp: 0
    property real maxHp: 1
    property bool active: false
    property bool arrived: false        // just arrived
    property string marks               // Names from Sign, separated by commas
    readonly property var signs: marks === "" ? [] : marks.split(",")
    readonly property bool low: hp <= maxHp * 0.3
    readonly property color front: foe ? Style.C.white : Style.C.ink
    readonly property int inner: Math.max(118, Math.ceil(title.implicitWidth) + 14 + Math.ceil(points.implicitWidth))
    width: 72 + inner + 12 + (signs.length > 0 ? 6 + 34 * signs.length : 0) + (arrived ? 76 : 0)
    height: 68
    radius: 8
    color: foe ? Style.C.steelDark : active ? Style.C.white : Style.C.sandLight
    border.color: active && foe ? Style.C.yellow : foe ? Style.C.sandLight : Style.C.ink
    border.width: active ? 5 : 3

    Rectangle {
        x: 8; y: 8
        width: 52; height: 52
        radius: 5
        color: tag.foe ? Style.C.red : Style.C.green
        border.color: tag.foe ? Style.C.sandLight : Style.C.ink
        border.width: 3
        Image {
            anchors.centerIn: parent
            width: 42; height: 42
            source: tag.emblem === "" ? "" : Qt.resolvedUrl("../../art/emblem-" + tag.emblem + ".svg")
            sourceSize: Qt.size(42, 42)
        }
    }
    Label {
        id: title
        objectName: "tag.name"
        x: 70; y: 3; height: 36
        font.pixelSize: 29
        font.variableAxes: ({ wght: 750, wdth: 76 })
        color: tag.front
        text: I18n.tr(tag.name)
    }
    Label {
        id: points
        objectName: "tag.points"
        x: 70 + tag.inner - width; y: 3; height: 36
        font.pixelSize: 29
        font.variableAxes: ({ wght: 800, wdth: 76 })
        color: tag.front
        text: I18n.tr(Math.ceil(tag.hp))
    }
    Rectangle {
        x: 70; y: 40
        width: tag.inner; height: 19
        color: Style.C.white
        border.color: Style.C.ink
        border.width: 3
        Rectangle {
            x: 3; y: 3; height: 13
            width: Math.round((parent.width - 6) * Math.max(0, Math.min(1, tag.hp / Math.max(1, tag.maxHp))))
            color: tag.low ? Style.C.red : tag.foe ? Style.C.rust : Style.C.olive
        }
        Repeater {      // Quarter marks
            model: 3
            Rectangle { required property int index; x: Math.round((index + 1) * (parent.width - 3) / 4); y: 3; width: 3; height: 5; color: Style.C.ink }
        }
    }
    Row {
        x: 70 + tag.inner + 10; y: 0
        height: parent.height
        spacing: 4
        Repeater {
            model: tag.signs
            Sign {
                required property string modelData
                anchors.verticalCenter: parent.verticalCenter
                width: 30; height: 30
                name: modelData
                tint: tag.foe ? Style.C.yellow : Style.C.ink
            }
        }
        Rectangle {
            visible: tag.arrived
            anchors.verticalCenter: parent.verticalCenter
            width: 68; height: 44
            radius: 5
            color: Style.C.yellow
            border.color: Style.C.ink
            border.width: 3
            Label { anchors.centerIn: parent; font.pixelSize: 28; font.variableAxes: ({ wght: 800, wdth: 78 }); color: Style.C.ink; text: I18n.tr("NEU") }
        }
    }
}

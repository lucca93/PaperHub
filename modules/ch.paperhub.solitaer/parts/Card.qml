import QtQuick
import PaperHub 1.4
import "palette.mjs" as P
import "texts.mjs" as T
import "../rules/game.mjs" as R

Rectangle {
    id: face
    property int design: 0
    property int card: -1
    property int familyHint: -1
    property string mark: ""
    property bool back: false
    property bool recycle: false
    property bool chosen: false
    property bool fullFace: true
    readonly property int familyIndex: card >= 0 ? R.suit(card) : familyHint
    readonly property int value: card >= 0 ? R.rank(card) : 0
    readonly property url symbol: familyIndex >= 0 ? Qt.resolvedUrl("../art/suit" + familyIndex + ".svg") : ""
    readonly property color ink: familyIndex >= 0 && familyIndex % 2 ? P.berry : P.pine
    readonly property color trim: P.decks[design]
    radius: Theme.radius
    color: chosen ? P.gold : back ? trim : card >= 0 ? P.faces[design] : P.ivory
    border.width: chosen ? 9 : 4
    border.color: chosen ? Theme.ink : trim

    Image {
        anchors.fill: parent; anchors.margins: 7
        source: face.back ? "../art/back" + face.design + ".svg" : ""
        sourceSize: Qt.size(400,552)
    }
    Rectangle {
        visible: !face.back && face.fullFace
        anchors.fill: parent; anchors.margins: 10
        radius: Theme.radius
        color: "transparent"; border.color: face.card < 0 ? face.trim : P.gold; border.width: 2
    }
    component Corner: Row {
        spacing: 4
        Label {
            text: face.value ? (I18n.isEnglish ? T.englishRanks : T.ranks)[face.value - 1] : ""
            font.pixelSize: 46; role: "heading"; color: face.ink
        }
        Image {
            anchors.verticalCenter: parent.verticalCenter
            width: 36; height: 36; sourceSize: Qt.size(72,72); source: face.symbol
        }
    }
    Corner { x: 17; y: 4; visible: face.card >= 0 }
    Corner {
        anchors.right: parent.right; anchors.bottom: parent.bottom
        anchors.rightMargin: 17; anchors.bottomMargin: 4
        rotation: 180; visible: face.card >= 0 && face.fullFace
    }
    Loader {
        anchors.centerIn: parent
        width: parent.width - 48; height: parent.height - 124
        active: face.fullFace && !face.back && face.familyIndex >= 0
        sourceComponent: face.value >= 2 && face.value <= 10 ? pips : emblem
    }
    Component {
        id: pips
        Item {
            id: field
            readonly property int rows: face.value < 4 ? 2 : Math.min(4, Math.floor(face.value / 2))
            readonly property int sides: face.value < 4 ? 2 : rows * 2
            readonly property int extra: face.value - sides
            Repeater {
                model: face.value
                Image {
                    required property int index
                    readonly property bool middle: index >= field.sides
                    readonly property real fraction: middle ? (field.extra === 1 ? 0.5 : index === field.sides ? 0.25 : 0.75)
                                                            : (index % field.rows) / (field.rows - 1)
                    width: face.value < 4 ? 48 : face.value < 8 ? 40 : 34
                    height: width
                    x: (field.width - width) * (middle || face.value < 4 ? 0.5 : index < field.rows ? 0.12 : 0.88)
                    y: (field.height - height) * fraction
                    rotation: fraction > 0.5 ? 180 : 0
                    source: face.symbol; sourceSize: Qt.size(96,96)
                }
            }
        }
    }
    Component {
        id: emblem
        Item {
            Rectangle {
                visible: face.value === 1
                anchors.centerIn: parent; width: 108; height: width
                rotation: face.design === 1 ? 45 : 0
                radius: face.design === 1 ? 8 : 54
                color: "transparent"; border.width: 3; border.color: face.trim
            }
            Image {
                anchors.horizontalCenter: parent.horizontalCenter
                y: 4; width: 96; height: 48; visible: face.value > 10
                source: "../art/crown.svg"; sourceSize: Qt.size(192,96)
            }
            Image {
                anchors.centerIn: parent; anchors.verticalCenterOffset: face.value > 10 ? 23 : 0
                width: face.value === 0 ? 70 : 86; height: width
                source: face.symbol; sourceSize: Qt.size(180,180)
            }
        }
    }
    Image {
        anchors.centerIn: parent
        visible: face.recycle
        source: face.recycle ? "../art/recycle.svg" : ""
        sourceSize: Qt.size(80,80)
    }
    Label {
        anchors.centerIn: parent
        visible: !face.back && face.fullFace && face.familyIndex < 0
        text: I18n.tr(face.mark)
        font.pixelSize: 60; color: face.trim
    }
}

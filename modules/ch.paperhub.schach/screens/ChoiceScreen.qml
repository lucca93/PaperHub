import QtQuick
import PaperHub 1.4
import "../rules/opponents.mjs" as Zoo
import "../parts"

// Opponent selection: the animals wait along the mountain path, the higher, the stronger.
Rectangle {
    id: page
    property string title: "SUMMIT CHESS"
    property string opponent: "murmel"
    property int side: -1               // -1 = draw lots
    property var wins: ({})
    property bool resumable: false      // an open game is waiting
    property string notice
    signal begin(string opponent, int side)
    signal resumeRequested()
    signal rulesRequested()
    signal leaveRequested()

    readonly property var chosen: Zoo.byId(opponent)
    readonly property int level: Zoo.OPPONENTS.findIndex(one => one.id === opponent) + 1
    readonly property var places: [[200, 1090], [640, 1066], [1330, 985], [880, 790], [1240, 590], [960, 330]]

    color: Theme.paper

    Image { width: 1620; height: 1310; source: "../art/berg.svg"; sourceSize: Qt.size(1620, 1310) }
    Rectangle { y: 1306; width: parent.width; height: 8; color: Theme.ink }

    Label { x: 60; y: 40; role: "display"; text: I18n.tr(page.title) }
    Label { x: 64; y: 166; role: "chart"; text: I18n.tr("Wie hoch willst du hinaus?") }
    // buttons on the mountain picture get a paper background
    Rectangle {
        x: page.width - Theme.margin - width; y: 48
        width: leave.implicitWidth; height: Theme.touch
        radius: Theme.radius
        color: Theme.paper
        ActionButton { id: leave; objectName: "choice.leave"; anchors.fill: parent; kind: "secondary"; text: "Zur Spielebibliothek"; onClicked: page.leaveRequested() }
    }
    Column {
        x: 60; y: 244; width: 560
        spacing: Theme.gap
        Notice { objectName: "notice"; width: parent.width; text: page.notice }
        Rectangle {
            visible: page.resumable
            width: parent.width; height: 150
            radius: Theme.radius
            color: Theme.paper
            ActionButton { objectName: "choice.resume"; anchors.fill: parent; textSize: 46; text: "Fortsetzen"; onClicked: page.resumeRequested() }
        }
        Rectangle {
            width: parent.width; height: Theme.touch
            radius: Theme.radius
            color: Theme.paper
            ActionButton { objectName: "choice.rules"; anchors.fill: parent; kind: "secondary"; text: "Spielregeln"; onClicked: page.rulesRequested() }
        }
    }

    Repeater {
        model: Zoo.OPPONENTS
        Item {
            id: stop
            required property var modelData
            required property int index
            readonly property bool picked: modelData.id === page.opponent
            objectName: "opponent." + modelData.id
            x: page.places[index][0] - 120; y: page.places[index][1] - 120
            width: 240; height: 270
            Rectangle {
                visible: stop.picked
                anchors.centerIn: portrait
                width: 238; height: 238; radius: 119
                color: Theme.gold
                border.color: Theme.ink
                border.width: 8
            }
            Image {
                id: portrait
                x: 22; y: 22; width: 196; height: 196
                source: "../art/" + stop.modelData.id + ".svg"
                sourceSize: Qt.size(196, 196)
            }
            Image {
                objectName: "flag." + stop.modelData.id
                visible: (page.wins[stop.modelData.id] || 0) > 0
                x: 172; y: -18; width: 80; height: 96
                source: "../art/fahne.svg"
                sourceSize: Qt.size(80, 96)
            }
            Rectangle {
                anchors.horizontalCenter: portrait.horizontalCenter
                y: 206; width: 226; height: 58
                radius: Theme.radius
                color: stop.picked ? Theme.ink : Theme.white
                border.color: Theme.ink
                border.width: 4
                Label {
                    objectName: "name." + stop.modelData.id
                    anchors.centerIn: parent
                    role: "caption"
                    font.variableAxes: ({ wght: 700, wdth: 90 })
                    color: stop.picked ? Theme.white : Theme.ink
                    text: I18n.tr(stop.modelData.name + ", " + stop.modelData.height + " m")
                }
            }
            MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: page.opponent = stop.modelData.id }
        }
    }

    // profile
    Image {
        x: 60; y: 1346; width: 320; height: 320
        source: "../art/" + page.opponent + ".svg"
        sourceSize: Qt.size(320, 320)
    }
    Label { x: 424; y: 1334; role: "display"; font.pixelSize: 84; text: I18n.tr(page.chosen.name) }
    Label { x: 428; y: 1450; role: "chart"; color: Theme.petrol; text: I18n.tr(page.chosen.animal + " auf " + page.chosen.height + " m") }
    Label { objectName: "about"; x: 428; y: 1524; width: 1132; wrapMode: Text.WordWrap; lineHeight: 1.15; text: I18n.tr(page.chosen.about) }
    Label {
        objectName: "wins"
        x: 428; y: 1648
        role: "caption"
        color: Theme.muted
        text: I18n.tr(page.wins[page.opponent] ? "Deine Siege: " + page.wins[page.opponent] : "Noch nicht bezwungen")
    }
    Column {
        x: 1130; y: 1356; width: 430
        spacing: 14
        Label { objectName: "grade"; width: parent.width; horizontalAlignment: Text.AlignRight; role: "heading"; text: I18n.tr(page.chosen.grade) }
        Row {
            anchors.right: parent.right
            spacing: 10
            Repeater {
                model: 6
                Item {
                    required property int index
                    width: 40; height: 78
                    Rectangle {
                        anchors.bottom: parent.bottom
                        width: 40; height: 18 + parent.index * 12
                        color: parent.index < page.level ? Theme.ink : "transparent"
                        border.color: Theme.ink
                        border.width: 4
                    }
                }
            }
        }
    }

    // colour
    Row {
        x: 60; y: 1712
        spacing: 24
        Repeater {
            model: [{ side: 0, text: "Weiss", art: ["wk"] }, { side: -1, text: "Auslosen", art: ["wk", "bk"] }, { side: 1, text: "Schwarz", art: ["bk"] }]
            Rectangle {
                id: tint
                required property var modelData
                readonly property bool picked: page.side === modelData.side
                objectName: "side." + modelData.side
                width: 484; height: 170
                radius: Theme.radius
                color: picked ? Theme.gold : Theme.white
                border.color: Theme.ink
                border.width: picked ? 9 : 4
                Row {
                    anchors.centerIn: parent
                    spacing: 14
                    Row {
                        spacing: -46
                        Repeater {
                            model: tint.modelData.art
                            Image { required property string modelData; width: 130; height: 130; source: "../art/" + modelData + ".svg"; sourceSize: Qt.size(130, 130) }
                        }
                    }
                    Label { anchors.verticalCenter: parent.verticalCenter; role: "heading"; text: I18n.tr(tint.modelData.text) }
                }
                // tick: the choice is recognisable without colour too
                Image {
                    objectName: "check"
                    visible: tint.picked
                    x: parent.width - 58; y: 12; width: 44; height: 44
                    source: "../art/haken.svg"
                    sourceSize: Qt.size(44, 44)
                }
                MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: page.side = tint.modelData.side }
            }
        }
    }
    ActionButton {
        objectName: "choice.begin"
        x: 60; y: 1950; width: 1500; height: 150
        textSize: 46
        kind: page.resumable ? "secondary" : "primary"
        text: "Partie beginnen"
        onClicked: page.begin(page.opponent, page.side)
    }
}

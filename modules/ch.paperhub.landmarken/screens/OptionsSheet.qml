import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../parts/look.mjs" as Look
import "../parts"

// Settings for the flow of play. They apply to all games.
SheetFrame {
    id: page
    property bool waits: false
    property bool quick: false
    property bool hints: true
    signal chosen(string name, bool value)

    title: "Einstellungen"

    Column {
        y: 20
        spacing: 20
        Repeater {
            model: [
                { id: "hints", title: "Hinweise", text: "Kurze Sätze erklären im passenden Moment, was du tun kannst. Jeder erscheint einmal. Nach dem Einschalten beginnen sie von vorn." },
                { id: "wait", title: "Nach jedem Computerzug warten", text: "Du siehst in Ruhe, was der Computer getan hat, und tippst dann auf «Weiter»." },
                { id: "quick", title: "Nach dem Bauen gleich weiter", text: "Der Zug endet von selbst, sobald du gebaut hast. Zurücknehmen geht dann nicht mehr." }
            ]
            Plate {
                id: option
                required property var modelData
                readonly property bool on: ({ hints: page.hints, wait: page.waits, quick: page.quick })[modelData.id]
                objectName: "option." + modelData.id
                width: 1500; height: 280        // even three lines of explanation stay within the ornamental line
                Script { x: 44; y: 32; height: 64; size: 46; text: I18n.tr(option.modelData.title) }
                Label { x: 44; y: 98; width: 1090; wrapMode: Text.WordWrap; text: I18n.tr(option.modelData.text) }
                Row {
                    objectName: "switch"
                    x: 1156; y: 82
                    Repeater {
                        model: [true, false]
                        Rectangle {
                            id: half
                            required property bool modelData
                            readonly property bool picked: modelData === option.on
                            // Each half sets its value. A tap on the one already selected changes nothing.
                            objectName: modelData ? "on" : "off"
                            width: 150; height: 116
                            radius: Theme.radius
                            color: hit.pressed ? Look.PRESSED : picked ? Theme.ink : "transparent"
                            border.color: Look.FRAME; border.width: 4
                            Row {
                                anchors.centerIn: parent
                                spacing: 6
                                Sign { visible: half.picked; anchors.verticalCenter: parent.verticalCenter; name: "haken"; light: !hit.pressed; size: 46 }
                                Label { height: 60; font.pixelSize: 38; font.variableAxes: ({ wght: 700, wdth: 85 }); color: half.picked && !hit.pressed ? Look.PLATE : Theme.ink; text: I18n.tr(half.modelData ? "Ein" : "Aus") }
                            }
                            MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; onClicked: { if (!half.picked) page.chosen(option.modelData.id, half.modelData); Input.hold(500) } }
                        }
                    }
                }
            }
        }
    }
}

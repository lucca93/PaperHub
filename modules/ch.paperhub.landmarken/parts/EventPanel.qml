import QtQuick
import PaperHub 1.4
import "../rules/events.mjs" as Events

// Event of this and the next round
Item {
    id: panel
    property var match
    signal closed()

    Column {
        width: parent.width
        spacing: 14
        Repeater {
            model: [{ when: "Diese Runde", id: panel.match.event }, { when: "Nächste Runde", id: panel.match.nextEvent }]
            Plate {
                id: plate
                required property var modelData
                required property int index
                readonly property var event: Events.eventById(modelData.id)
                width: index ? 1230 : parent.width; height: 220
                Sign { x: 40; anchors.verticalCenter: parent.verticalCenter; name: plate.modelData.id || "runde"; opacity: plate.modelData.id ? 1 : 0.35; size: 150 }
                Column {
                    x: 230; width: parent.width - x - 40
                    anchors.verticalCenter: parent.verticalCenter
                    Label { height: 40; font.pixelSize: 32; color: Theme.muted; text: I18n.tr(plate.modelData.when) }
                    Script { height: 60; size: 46; text: I18n.tr(plate.event.name || "Kein Ereignis") }
                    Label { width: parent.width; wrapMode: Text.WordWrap; visible: text !== ""; text: I18n.tr(plate.event.text) }
                }
            }
        }
    }
    // The button sits over the result panel, so a second tap after closing hits no other button.
    MapButton { objectName: "event.close"; x: 1244; y: 292; width: 336; height: 162; sign: "schliessen"; text: "Schliessen"; onClicked: panel.closed() }
}

import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// Battery level as a symbol and number. Without a readable value the display stays away.
// A low level is named with a word and colour, never with colour alone.
Row {
    id: battery
    property bool body: false           // as an ordinary line of text instead of a label
    readonly property int size: body ? 36 : 28  // Font size, the symbol follows it
    property string prefix: ""
    readonly property bool low: Power.battery >= 0 && Power.battery <= 15 && !Power.charging
    readonly property color tone: low ? Theme.red : Theme.ink
    readonly property string text: Power.battery < 0 ? ""
        : prefix + Power.battery + " %" + (Power.charging ? ", lädt" : low ? ", niedrig" : "")
    visible: text !== ""
    spacing: 12

    Item {
        width: battery.size * 2; height: battery.size
        anchors.verticalCenter: parent.verticalCenter
        Rectangle {
            id: shape
            width: parent.width - 6; height: parent.height
            color: "transparent"; radius: 4
            border { width: 3; color: battery.tone }
            Rectangle {
                objectName: "battery.fill"
                x: 6; y: 6; height: parent.height - 12
                width: Math.round((parent.width - 12) * Math.max(0, Power.battery) / 100)
                color: battery.tone
            }
        }
        Rectangle { x: shape.width; width: 6; height: parent.height / 2; anchors.verticalCenter: parent.verticalCenter; color: battery.tone }
    }
    Label {
        objectName: "battery.text"
        anchors.verticalCenter: parent.verticalCenter
        role: battery.body ? "body" : "caption"
        color: battery.low ? Theme.red : battery.body ? Theme.ink : Theme.muted
        text: I18n.tr(battery.text)
    }
}

import QtQuick
import PaperHub 1.4
import "ui.mjs" as Ui

// Wind: ten cells fill up in the wind direction, plus arrow, number and word.
Item {
    id: gauge
    property int wind: 0
    readonly property int force: Math.min(10, Math.abs(wind))
    readonly property bool leftward: wind < 0
    width: 256; height: 164

    Label { x: 0; y: 8; width: parent.width; height: 38; role: "caption"; font.pixelSize: 28; horizontalAlignment: Text.AlignHCenter; color: Theme.muted; text: I18n.tr("WIND") }
    Item {
        y: 52; width: parent.width; height: 48
        Glyph {
            visible: gauge.wind !== 0
            x: gauge.leftward ? 10 : parent.width - width - 10
            width: 48; height: 48
            name: gauge.leftward ? "left" : "right"
        }
        Repeater {
            model: 10
            Rectangle {
                required property int index
                readonly property int slot: gauge.leftward ? 9 - index : index
                readonly property bool filled: slot < gauge.force
                x: (gauge.leftward ? 62 : gauge.wind === 0 ? 40 : 16) + index * 18
                y: 8
                width: 14; height: 32
                color: filled ? Theme.ink : "transparent"
                border.color: Theme.ink
                border.width: 2
            }
        }
    }
    Label {
        objectName: "wind"
        y: 104; width: parent.width; height: 48
        horizontalAlignment: Text.AlignHCenter
        font.pixelSize: 38
        font.weight: 700
        font.variableAxes: ({ wght: 700, wdth: 80 })
        text: I18n.tr(gauge.wind === 0 ? "windstill" : gauge.force + " " + Ui.windWord(gauge.wind))
    }
}

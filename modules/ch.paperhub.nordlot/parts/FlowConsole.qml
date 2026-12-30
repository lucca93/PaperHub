import QtQuick
import PaperHub 1.0

// Command post on the right edge. The edge towards the chart carries the graduations of the margin scale.
Rectangle {
    id: panel
    readonly property int inset: 48     // inner margin towards the chart
    default property alias content: inside.data

    color: Theme.ink
    Repeater {
        model: Math.ceil(panel.height / 108)
        Rectangle {
            required property int index
            y: index * 108
            width: 14; height: 54
            color: Theme.paper
        }
    }
    Item {
        id: inside
        x: panel.inset + 14
        width: panel.width - x - Theme.margin     // corner buttons and main button with the page margin
        height: panel.height
    }
}

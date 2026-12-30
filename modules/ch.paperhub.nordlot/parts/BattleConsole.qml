import QtQuick
import PaperHub 1.0

// Command post below the charts: three fields with engraved dividing lines.
// The top edge carries the graduations of the margin scale.
Rectangle {
    y: 1140
    width: 2160; height: 480
    color: Theme.ink
    Repeater {
        model: 20
        Rectangle {
            required property int index
            x: index * 108 + 27
            width: 54; height: 12
            color: Theme.paper
        }
    }
    Repeater {
        model: [694, 1464]
        Rectangle {
            required property int modelData
            x: modelData; y: 40
            width: 2; height: 400
            color: Theme.line
        }
    }
}

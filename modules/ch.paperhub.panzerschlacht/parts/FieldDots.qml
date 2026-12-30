import QtQuick
import PaperHub 1.0

// Row of dots. A fixed number of individual dots instead of one large surface: when dragging, only the dots themselves change.
Item {
    id: dots
    property var points: []         // [x, y, …] in pixels
    property int most: 24
    property int size: 12
    property color tone: Theme.ink
    property color rim: Theme.white
    Repeater {
        model: dots.most
        Rectangle {
            required property int index
            readonly property bool used: 2 * index + 1 < dots.points.length
            visible: used
            x: used ? Math.round(dots.points[2 * index] - width / 2) : 0
            y: used ? Math.round(dots.points[2 * index + 1] - height / 2) : 0
            width: dots.size; height: width
            radius: width / 2
            color: dots.tone
            border.color: dots.rim
            border.width: 3
            antialiasing: true
        }
    }
}

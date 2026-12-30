import QtQuick
import "look.mjs" as Look

// Plate with an ink border and a fine ornamental line. picked highlights it as selected, shut shows it as locked.
// down: whoever uses the plate as a button binds the pressed of its touch area here, so that the press is visible.
Rectangle {
    property bool picked: false
    property bool down: false
    property bool shut: false
    color: shut ? "transparent" : picked ? Look.GOLD : Look.PLATE
    radius: 10
    border.color: Look.FRAME
    border.width: shut ? 2 : picked ? 7 : 4
    Rectangle {
        anchors { fill: parent; margins: 9 }
        visible: !parent.picked && !parent.shut
        color: "transparent"
        radius: 4
        border.color: Look.HAIR
        border.width: 2
    }
    Rectangle {     // under the finger, above the plate's own colours and below its content
        anchors.fill: parent
        visible: parent.down
        color: Look.PRESSED
        radius: parent.radius
        border.color: Look.FRAME
        border.width: 10
    }
}

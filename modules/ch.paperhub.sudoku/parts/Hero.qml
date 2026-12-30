
import QtQuick
import PaperHub 1.4

Item {
    width: parent.width
    height: 900
    clip: true

    Image {
        anchors.fill: parent
        source: "../art/preview.svg"
        sourceSize: Qt.size(1500, 900)
        fillMode: Image.PreserveAspectCrop
    }
    Rectangle {
        anchors.fill: parent
        color: "transparent"
        radius: Theme.radius
        border.width: 4
        border.color: Theme.colorsFor(parent).ink
    }
}

import QtQuick
import PaperHub 1.3
import "palette.mjs" as P

Rectangle {
    id: landscape
    required property int scene
    color: P.tables[scene]
    radius: Theme.radius
    Image {
        anchors.bottom: parent.bottom; anchors.horizontalCenter: parent.horizontalCenter
        width: parent.width; height: width * 4 / 15
        source: "../art/scene" + landscape.scene + ".svg"
        sourceSize: Qt.size(1560,416)
    }
    Rectangle {
        anchors.fill: parent; anchors.margins: 8
        radius: Theme.radius
        color: "transparent"; border.width: 3; border.color: P.decks[landscape.scene]
    }
}
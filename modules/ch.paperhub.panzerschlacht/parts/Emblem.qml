import QtQuick
import PaperHub 1.0
import "ui.mjs" as Ui

// A player's crest on their colour.
Rectangle {
    id: badge
    property string emblem
    property string tint: "rot"
    width: 128; height: width
    radius: Math.round(width * 0.14)
    color: Ui.colorOf(tint)
    border.color: Theme.ink
    border.width: Math.max(3, Math.round(width / 28))
    Image {
        anchors.centerIn: parent
        width: Math.round(badge.width * 0.76); height: width
        source: badge.emblem === "" ? "" : Qt.resolvedUrl("../art/emblem-" + badge.emblem + ".svg")
        sourceSize: Qt.size(width, height)
    }
}

import QtQuick
import "look.mjs" as Look

// Portrait of a character, a silhouette for humans
Image {
    property var player
    property int size: 120
    width: size; height: size
    source: player ? Look.faceArt(player, size > 210) : ""
    sourceSize: Qt.size(size, size)
}

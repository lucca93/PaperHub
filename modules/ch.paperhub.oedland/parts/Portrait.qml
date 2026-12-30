import QtQuick
import "look.mjs" as Look

// Face in a frame. small: small version with its own crop.
Rectangle {
    id: portrait
    property string face
    property bool small: false
    property bool chosen: false
    width: small ? 150 : 336
    height: small ? 150 : 416
    color: Look.C.dim
    border.color: chosen ? Look.C.ochre : Look.C.ink
    border.width: chosen ? 10 : 4
    Image { anchors.fill: parent; anchors.margins: portrait.border.width; source: portrait.face === "" ? "" : Look.face(portrait.face, portrait.small); fillMode: Image.PreserveAspectCrop; smooth: true }
}

import QtQuick
import "look.mjs" as Look

// A room of the base in the large version. Whatever is too tall or too wide is cut off at the top and sides, the floor stays
Item {
    id: view
    property string picture
    clip: true
    Image { x: 0; y: 0; width: view.width; height: view.height; visible: view.picture !== ""; source: view.picture !== "" ? Look.art(view.picture) : ""; fillMode: Image.PreserveAspectCrop; verticalAlignment: Image.AlignBottom; smooth: true }
    Rectangle { anchors.fill: parent; color: "transparent"; border.width: 4; border.color: Look.C.ink }
}

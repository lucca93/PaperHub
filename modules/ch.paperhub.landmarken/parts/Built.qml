import QtQuick
import "look.mjs" as Look

// Building or masterpiece over the middle of a tile, bottom right the owner's coat of arms
Item {
    id: built
    property string kind
    property string coat
    property int unit: 210
    readonly property bool small: unit <= 150
    property bool keepSmall: small      // The map holds both images, so that a different scale reloads nothing.
    property bool keepLarge: !small
    width: unit; height: unit
    visible: kind !== ""
    component Picture: Image {
        x: (built.unit - width) / 2; y: (built.unit - height) / 2 - built.unit * 0.02
        width: Math.floor(built.unit * 0.88); height: width
    }
    Picture { visible: built.small; source: built.keepSmall && built.kind !== "" ? Look.sized(Look.buildingArt(built.kind), true) : "" }
    Picture { visible: !built.small; source: built.keepLarge && built.kind !== "" ? Look.buildingArt(built.kind) : "" }
    Coat {
        anchors { right: parent.right; bottom: parent.bottom; margins: built.unit * 0.02 }
        coat: built.kind === "" ? "" : built.coat
        size: Math.max(Math.min(38, built.unit * 0.5), built.unit * 0.36)
        grain: 97
    }
}

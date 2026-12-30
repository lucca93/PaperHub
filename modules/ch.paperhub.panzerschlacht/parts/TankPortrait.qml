import QtQuick

// Tank as a picture outside the field: selection, round result, award ceremony.
// The dimensions follow the drawings: hull 144 × 88, turret center at (72, 32), barrel 68 × 16.
Item {
    id: portrait
    property string type: "keiler"
    property string tint: "rot"
    property real zoom: 1
    property int elevation: 20      // Barrel above the horizontal
    property bool mirrored: false   // Facing left
    property bool wrecked: false
    implicitWidth: 144 * zoom
    implicitHeight: 88 * zoom

    Item {
        anchors.fill: parent
        transform: Scale { origin.x: portrait.width / 2; xScale: portrait.mirrored ? -1 : 1 }
        Image {
            visible: !portrait.wrecked
            x: 72 * portrait.zoom; y: 24 * portrait.zoom
            width: 68 * portrait.zoom; height: 16 * portrait.zoom
            transformOrigin: Item.Left
            rotation: -portrait.elevation
            smooth: true
            antialiasing: true
            source: Qt.resolvedUrl("../art/barrel-" + portrait.type + ".svg")
            sourceSize: Qt.size(width, height)
        }
        Image {     // The drawing is 4 wider than the hull on both sides, so that the contour has room
            x: -4 * portrait.zoom
            width: 152 * portrait.zoom; height: 88 * portrait.zoom
            source: Qt.resolvedUrl("../art/" + (portrait.wrecked ? "wreck" : "tank-" + portrait.type + "-" + portrait.tint) + ".svg")
            sourceSize: Qt.size(width, height)
        }
    }
}

import QtQuick
import "style.mjs" as Style

// Background of a page: map paper with a grid or the drawing sheet of the workshop.
Rectangle {
    id: ground
    property string tone: "sand"        // or "plan"
    readonly property bool dark: tone === "plan"
    anchors.fill: parent
    color: dark ? Style.C.plan : Style.C.sand
    Raster { anchors.fill: parent; tint: ground.dark ? Style.C.planGrid : Style.C.sandLine }
}

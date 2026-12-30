import QtQuick
import "style.mjs" as Style

// Rivet with a slot, decoration of the panels.
Rectangle {
    width: 20; height: 20; radius: 10
    color: Style.C.steelLight
    border.color: Style.C.ink
    border.width: 3
    Rectangle { anchors.centerIn: parent; width: 10; height: 3; rotation: -35; color: Style.C.ink }
}

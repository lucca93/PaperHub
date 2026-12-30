import QtQuick

// Map grid of fine lines.
Item {
    id: grid
    property int step: 120
    property color tint
    Repeater {
        model: Math.max(0, Math.ceil(grid.width / grid.step) - 1)
        Rectangle { required property int index; x: (index + 1) * grid.step; width: 2; height: grid.height; color: grid.tint }
    }
    Repeater {
        model: Math.max(0, Math.ceil(grid.height / grid.step) - 1)
        Rectangle { required property int index; y: (index + 1) * grid.step; width: grid.width; height: 2; color: grid.tint }
    }
}

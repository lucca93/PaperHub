import QtQuick

// The three seals of a chapter. A missing one is just a dashed circle.
Row {
    id: seals
    property var marks: [false, false, false]
    property int size: 84
    spacing: Math.round(size * 0.12)
    Repeater {
        model: seals.marks
        Sign { required property bool modelData; name: modelData ? "siegel" : "siegel-leer"; size: seals.size }
    }
}

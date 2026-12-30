import QtQuick
import "look.mjs" as Look

// Switch: one choice out of a few. options: [{ id, name, sign?, count?, enabled? }]
Row {
    id: choice
    property var options: []
    property string current
    property int unit: Math.floor((width - (options.length - 1) * spacing) / Math.max(1, options.length))
    property int tall: 98
    property int size: 32
    property bool leafs: false              // Tab: there is different content behind it, the display is cleaned
    signal picked(string id)
    spacing: 12
    Repeater {
        model: choice.options
        Key {
            required property var modelData
            objectName: "wahl." + modelData.id
            width: choice.unit
            height: choice.tall
            size: choice.size
            text: modelData.name + (modelData.count === undefined ? "" : " " + modelData.count)
            sign: modelData.sign || ""
            enabled: modelData.enabled !== false
            chosen: choice.current === modelData.id
            onClicked: { choice.picked(modelData.id); if (choice.leafs) Look.leaf() }
        }
    }
}

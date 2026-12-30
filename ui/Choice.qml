import QtQuick
import PaperHub 1.0

// Choice between a few values. The selected one is filled and carries a tick.
Row {
    id: choice
    property string name            // ID for the tests
    property var options: []        // [{ value, label }]
    property var value
    signal chosen(var value)
    spacing: 12

    Repeater {
        model: choice.options
        ActionButton {
            required property var modelData
            readonly property bool active: modelData.value === choice.value
            objectName: choice.name + "." + modelData.value
            width: (choice.width - (choice.options.length - 1) * choice.spacing) / choice.options.length
            kind: active ? "primary" : "secondary"
            iconSource: active ? Qt.resolvedUrl("art/haken.svg") : ""
            text: modelData.label
            onClicked: choice.chosen(modelData.value)
        }
    }
}

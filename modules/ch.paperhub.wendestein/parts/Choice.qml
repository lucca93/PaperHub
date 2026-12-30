import QtQuick
import PaperHub 1.0

Row {
    id: group
    required property var labels
    required property int current
    required property string tag
    signal chosen(int value)
    height: Theme.touch
    spacing: Theme.gap
    Repeater {
        model: group.labels
        ActionButton {
            required property int index
            required property string modelData
            objectName: group.tag+"."+index
            width: (group.width-(group.labels.length-1)*group.spacing)/group.labels.length
            height: group.height
            readonly property bool selected: group.current===index
            kind: selected ? "primary" : "secondary"
            border.width: selected ? 8 : 4
            iconSource: selected ? Qt.resolvedUrl("../art/tick.svg") : ""
            text: modelData
            onClicked: group.chosen(index)
        }
    }
}

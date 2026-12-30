import QtQuick
import PaperHub 1.4

// A row with few options, exactly one applies. Selected = dark surface with a check mark.
// options: [{ value, text }]
Column {
    id: segment
    property string title
    property var options: []
    property var value
    property int size: 32
    property var widths: []        // fixed widths, empty = even
    property bool marks: true      // Check mark on the selected option
    property int gap: 10
    signal picked(var value)
    width: 800
    spacing: 6
    Label { height: 40; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 90 }); color: Theme.muted; text: I18n.tr(segment.title) }
    Row {
        id: line
        spacing: segment.gap
        Repeater {
            model: segment.options
            Rectangle {
                id: cell
                required property var modelData
                required property int index
                readonly property bool chosen: segment.value === modelData.value
                objectName: segment.objectName + "." + modelData.value
                width: segment.widths[index] || (segment.width - (segment.options.length - 1) * line.spacing) / segment.options.length
                height: 98
                radius: 12
                color: chosen ? Theme.ink : area.pressed ? Theme.mist : Theme.white
                border.color: Theme.ink
                border.width: chosen ? 0 : 3
                Glyph { visible: cell.chosen && segment.marks; x: 14; anchors.verticalCenter: parent.verticalCenter; width: 32; height: 32; name: "check"; tint: Theme.gold }
                NameLabel {
                    anchors.verticalCenter: parent.verticalCenter
                    readonly property int inset: segment.marks ? 14 : 5
                    x: cell.chosen && segment.marks ? 52 : inset
                    width: cell.width - x - inset
                    horizontalAlignment: Text.AlignHCenter
                    size: segment.size
                    strength: 650
                    color: cell.chosen ? Theme.white : Theme.ink
                    text: I18n.tr(cell.modelData.text)
                }
                MouseArea { id: area; objectName: "tap"; anchors.fill: parent; onClicked: segment.picked(cell.modelData.value) }
            }
        }
    }
}

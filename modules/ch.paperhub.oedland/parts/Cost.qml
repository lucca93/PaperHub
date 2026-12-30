import QtQuick
import PaperHub 1.4
import "../rules/kern.mjs" as Kern
import "look.mjs" as Look

// Cost from costView: per row image, name, requirement and in brackets the stock (as the heading calls it). If something is missing, ▼ is added.
Grid {
    id: cost
    property var cost: null
    property int size: 30
    columns: 2
    columnSpacing: 18
    rowSpacing: 4
    readonly property int cell: Math.floor((width - (columns - 1) * columnSpacing) / columns)
    Repeater {
        model: cost.cost ? cost.cost.lines : []
        Item {
            id: line
            required property var modelData
            width: cost.cell; height: 52
            Image { width: 48; height: 48; y: 2; source: Look.art(line.modelData.art); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
            Txt { x: 58; width: line.width - 58 - amount.width - 12; height: 52; verticalAlignment: Text.AlignVCenter; size: cost.size; text: I18n.tr(line.modelData.name); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
            Txt { id: amount; anchors.right: parent.right; height: 52; verticalAlignment: Text.AlignVCenter; role: "strong"; size: cost.size; color: line.modelData.ok ? Look.C.ink : Look.C.bad; text: I18n.tr((line.modelData.ok ? "" : "▼ ") + Kern.thousands(line.modelData.need) + " (" + Kern.thousands(line.modelData.have) + ")"); wrapMode: Text.NoWrap }
        }
    }
    Txt { visible: cost.cost !== null && cost.cost.lines.length === 0; width: cost.cell; height: 52; verticalAlignment: Text.AlignVCenter; size: cost.size; color: Look.C.soft; text: I18n.tr("Kostet nichts") }
}

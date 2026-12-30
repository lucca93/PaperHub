import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Bar with tick marks. ghost: part that a preview would take away (hatched instead of filled).
Item {
    id: meter
    property real value: 0
    property real maximum: 1
    property real ghost: 0
    property color tone: Look.C.rust
    property int parts: 10
    property string text
    implicitHeight: 40
    readonly property real thick: text === "" ? height : Math.max(18, height - 36)      // height of the bar below the label
    readonly property real share: maximum > 0 ? Math.max(0, Math.min(1, value / maximum)) : 0
    readonly property real lost: maximum > 0 ? Math.max(0, Math.min(share, ghost / maximum)) : 0
    Txt { visible: meter.text !== ""; width: parent.width; height: parent.height - meter.thick; role: "strong"; size: 28; text: I18n.tr(meter.text); wrapMode: Text.NoWrap }
    Item {
        y: parent.height - height; width: parent.width; height: meter.thick
        Rectangle { anchors.fill: parent; color: Look.C.dim; border.color: Look.C.ink; border.width: 3 }
        Rectangle { x: 3; y: 3; height: parent.height - 6; width: Math.round((parent.width - 6) * (meter.share - meter.lost)); color: meter.tone }
        Row {
            x: 3 + Math.round((parent.width - 6) * (meter.share - meter.lost)); y: 3; clip: true
            width: Math.round((parent.width - 6) * meter.lost); height: parent.height - 6; spacing: 5
            Repeater { model: Math.ceil(parent.width / 10); Rectangle { width: 5; height: parent.height; color: meter.tone } }
        }
        Repeater {
            model: Math.max(0, meter.parts - 1)
            Rectangle { required property int index; x: Math.round(meter.width * (index + 1) / meter.parts) - 1; y: 3; width: 2; height: meter.thick - 6; color: Look.C.ink; opacity: 0.35 }
        }
    }
}

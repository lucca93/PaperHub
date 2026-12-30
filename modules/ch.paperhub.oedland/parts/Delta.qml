import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// change with arrow: better 1 better, -1 worse, 0 equal or neutral
Row {
    id: delta
    property int better: 0
    property string text
    property int size: 32
    spacing: 8
    Txt { width: 34; role: "strong"; size: Math.max(28, delta.size - 2); color: delta.better > 0 ? Look.C.good : delta.better < 0 ? Look.C.bad : Look.C.soft; text: I18n.tr(delta.better > 0 ? "▲" : delta.better < 0 ? "▼" : "–"); horizontalAlignment: Text.AlignHCenter; anchors.verticalCenter: parent.verticalCenter }
    Txt { role: "strong"; size: delta.size; color: delta.better > 0 ? Look.C.good : delta.better < 0 ? Look.C.bad : Look.C.soft; text: I18n.tr(delta.text); wrapMode: Text.NoWrap; anchors.verticalCenter: parent.verticalCenter }
}

import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Loaded ammunition from loadRows(). Few types are stacked with their effect, many in two columns.
Grid {
    id: rack
    property var rows: []
    property int most: 8                // this many cells in two columns, the rest is counted
    readonly property bool wide: rows.length <= most / 2
    readonly property var shown: rows.length <= most ? rows : rows.slice(0, most - 1).concat([{ id: "", short: "und " + (rows.length - most + 1) + " weitere Sorten", note: "" }])
    columns: wide ? 1 : 2
    columnSpacing: 20
    rowSpacing: 4
    Repeater {
        model: rack.shown
        Item {
            id: entry
            required property var modelData
            readonly property string note: rack.wide ? modelData.effect : modelData.note
            width: rack.wide ? rack.width : (rack.width - 20) / 2; height: 72
            Image { visible: entry.modelData.id !== ""; width: 64; height: 64; y: 4; source: entry.modelData.id === "" ? "" : Qt.resolvedUrl("../../art/campaign/shell-" + entry.modelData.id + ".svg"); sourceSize: Qt.size(64, 64) }
            Label { x: 80; y: entry.note === "" ? 14 : -2; width: parent.width - x; height: 44; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 80 }); text: I18n.tr(rack.wide ? entry.modelData.text : entry.modelData.short) }
            Label { visible: text !== ""; x: 80; y: 37; width: parent.width - x; height: 36; font.pixelSize: 28; font.variableAxes: ({ wght: 500, wdth: 78 }); color: Style.C.muted; text: I18n.tr(entry.note) }
        }
    }
}

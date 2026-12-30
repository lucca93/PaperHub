import QtQuick
import PaperHub 1.4

// Captured pieces of a side and its lead in pawn units.
Row {
    id: row
    property var pieces: []
    property int lead: 0
    height: 64
    spacing: -20
    Repeater {
        model: row.pieces.length
        Image {
            required property int index
            readonly property int piece: row.pieces[index] || 1
            width: 64; height: 64
            source: "../art/" + "wb"[piece >> 3] + ".pnbrqk"[piece & 7] + ".svg"
            sourceSize: Qt.size(64, 64)
        }
    }
    Item { visible: row.pieces.length > 0; width: 40; height: 1 }
    Label { visible: row.lead > 0; height: row.height; font.variableAxes: ({ wght: 700, wdth: 95 }); text: I18n.tr("+" + row.lead) }
}

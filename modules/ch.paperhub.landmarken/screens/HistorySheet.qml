import QtQuick
import PaperHub 1.4
import "../parts/texts.mjs" as Texts
import "../parts"

// the last turns with the reasons for the points, newest first
SheetFrame {
    id: page
    property var match
    readonly property var entries: match.log.slice().reverse()
    readonly property int size: 5              // tall enough that three others with their points also fit

    title: "Verlauf"

    Column {
        spacing: 12
        Repeater {
            model: page.entries.slice(pager.page * page.size, (pager.page + 1) * page.size)
            Plate {
                id: row
                required property var modelData
                required property int index
                readonly property string recap: Texts.recapOf(page.match, modelData).deed
                objectName: "turn." + modelData.turn
                width: 1500; height: 326
                Coat { x: 24; y: 24; coat: page.match.players[row.modelData.player].coat; size: 104 }
                Label { x: 10; y: 134; width: 132; height: 44; horizontalAlignment: Text.AlignHCenter; role: "caption"; text: I18n.tr("Runde " + (Math.floor(row.modelData.turn / page.match.players.length) + 1)) }
                Label {
                    id: deed
                    x: 156; y: 12; width: 1318
                    wrapMode: Text.WordWrap
                    font.pixelSize: 32
                    font.variableAxes: ({ wght: 650, wdth: 95 })
                    lineHeight: 0.94
                    text: I18n.tr(row.recap)
                }
                Label {
                    objectName: "reasons"
                    x: 156; y: deed.y + deed.height + 4; width: 1318; height: parent.height - y - 10
                    verticalAlignment: Text.AlignTop
                    wrapMode: Text.WordWrap
                    font.pixelSize: 32
                    lineHeight: 0.92
                    text: Texts.reasonLines(page.match, row.modelData.items, row.modelData.player, 4, 84, Math.floor(height / 39),
                                           [], line => I18n.tr(line)).map(line => I18n.tr(line)).join("\n")
                }
            }
        }
        Label { visible: page.entries.length === 0; text: I18n.tr("Noch hat niemand gespielt.") }
    }
    Pager { id: pager; visible: count > 1; onPageChanged: page.turned(); y: 1730; count: Math.max(1, Math.ceil(page.entries.length / page.size)) }
}

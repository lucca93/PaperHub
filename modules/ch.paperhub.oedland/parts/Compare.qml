import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Comparison table. rows: rows from compareItems ({ name, now, before, text, better }).
// Order of the columns: what, before, after, change. If not everything fits, a tap on the table pages on.
Item {
    id: table
    property var rows: []
    property int most: 12
    property string nowName: "neu"
    property string beforeName: "bisher"
    property string lead                    // header of the first column
    property int line: 46
    property int leaf: 0
    readonly property bool full: rows.length > most
    readonly property int per: Math.max(1, full ? most - 1 : rows.length)
    readonly property int leaves: Math.max(1, Math.ceil(rows.length / per))
    readonly property int from: leaf % leaves * per
    readonly property int shown: Math.min(per, rows.length - from)
    readonly property int rest: rows.length - from - shown
    implicitHeight: body.height
    onRowsChanged: leaf = 0
    readonly property int first: Math.round(width * 0.39)
    readonly property int unit: Math.round(width * 0.18)
    // words instead of numbers, such as set or ammunition: need the whole row
    function worded(text) { return text.length > 7 && /^[A-Za-zÄÖÜäöü«]{3}/.test(text) }
    Column {
        id: body
        width: parent.width
        Item {
            width: table.width; height: 40
            Txt { x: 6; width: table.first + 20; height: 40; role: "small"; color: Look.C.soft; text: I18n.tr(table.lead); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { x: table.first; width: table.unit - 10; height: 40; horizontalAlignment: Text.AlignRight; role: "small"; color: Look.C.soft; text: I18n.tr(table.beforeName); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { x: table.first + table.unit; width: table.unit - 10; height: 40; horizontalAlignment: Text.AlignRight; role: "small"; color: Look.C.soft; text: I18n.tr(table.nowName); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        }
        Repeater {
            model: table.shown
            Item {
                id: entry
                required property int index
                readonly property var row: table.rows[table.from + index] || ({ name: "", now: "", before: "", text: "", better: 0 })
                readonly property bool words: table.worded(row.now) || table.worded(row.before)
                readonly property bool gift: row.now === "ja" || row.now === "nein"        // ability: "new" or "falls away" says it all, the name gets the space
                width: table.width
                height: table.line
                Rectangle { visible: entry.index % 2 === 0; anchors.fill: parent; color: Look.C.dim; opacity: 0.45 }
                Txt { x: 6; width: entry.words ? table.first * 0.6 : entry.gift ? table.first + 2 * table.unit - 18 : table.first + table.unit - 30 - old.contentWidth; height: parent.height; size: 30; text: I18n.isEnglish ? I18n.tr(entry.row.name).replace("Damage against ", "Vs. ") : Look.brief(entry.row.name).replace("Schaden gegen ", "Gegen "); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                Txt { id: old; visible: !entry.words && !entry.gift; x: table.first; width: table.unit - 6; height: parent.height; horizontalAlignment: Text.AlignRight; role: "body"; size: 28; color: Look.C.soft; text: I18n.tr(entry.row.before.replace(" × ", "×")); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { visible: !entry.words && !entry.gift; x: table.first + table.unit; width: table.unit - 6; height: parent.height; horizontalAlignment: Text.AlignRight; role: "strong"; size: 28; text: I18n.tr(entry.row.now.replace(" × ", "×")); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Delta { visible: !entry.words; x: table.first + 2 * table.unit; height: parent.height; better: entry.row.better; text: entry.row.text; size: 28 }
                Txt { visible: entry.words; x: table.first * 0.6 + 12; width: table.width - x - 6; height: parent.height; horizontalAlignment: Text.AlignRight; role: "strong"; size: 28; text: I18n.tr((entry.row.better > 0 ? "▲ " : entry.row.better < 0 ? "▼ " : "") + entry.row.before + " → " + entry.row.now); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            }
        }
        More { visible: table.full; width: table.width; height: table.line; text: table.rest ? "Antippen: " + table.rest + (table.rest > 1 ? " weitere Unterschiede" : " weiterer Unterschied") : "Antippen: von vorn" }
        Txt { visible: table.rows.length === 0; width: table.width; height: table.line * 2; role: "small"; color: Look.C.soft; text: I18n.tr("Kein Unterschied in den Werten.") }
    }
    // The same size on every sheet, so that repeated tapping in the same spot always pages on
    MouseArea { objectName: "blatt"; width: parent.width; height: Math.max(96, 40 + table.most * table.line); visible: table.full; onClicked: { table.leaf = (table.leaf + 1) % table.leaves; Look.leaf() } }
}

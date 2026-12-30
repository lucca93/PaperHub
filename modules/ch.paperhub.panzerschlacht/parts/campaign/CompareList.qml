import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Tight list of values before and after, one row per value. DeltaRow shows the same with bars and sentences, but needs
// twice as much room and three canvases per row. Here all signs lie on one.
Item {
    id: list
    property var rows: []               // [{ label, from, to, better, changed, brief }], from "" = only one value
    readonly property int line: rows.length > 11 ? 36 : 40      // whole vehicles have twelve values
    implicitWidth: 592
    implicitHeight: rows.length * line

    Repeater {
        model: 14
        Item {
            id: row
            required property int index
            readonly property var it: list.rows[index] || null
            readonly property bool pair: it !== null && it.changed && it.from !== ""
            // If both figures do not fit next to the name, the short version is enough.
            readonly property bool roomy: 46 + name.implicitWidth + 24 + before.implicitWidth + 10 + both.advanceWidth + 10 <= width
            visible: it !== null
            y: index * list.line
            width: list.width; height: list.line
            Rectangle { visible: row.index % 2 === 0; anchors.fill: parent; color: Style.C.sand }
            Label { id: name; x: 46; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 80 }); text: I18n.tr(row.it === null ? "" : row.it.label) }
            Label {
                id: before
                visible: row.pair && row.roomy
                x: after.x - 10 - implicitWidth; height: parent.height
                font.pixelSize: 28
                font.variableAxes: ({ wght: 500, wdth: 76 })
                color: Style.C.muted
                text: I18n.tr(row.it === null ? "" : row.it.from + "  \u203A")
            }
            Label {
                id: after
                x: parent.width - implicitWidth - 8; height: parent.height
                font.pixelSize: 32
                font.variableAxes: ({ wght: 800, wdth: 76 })
                text: I18n.tr(row.it === null ? "" : row.pair && !row.roomy ? row.it.brief : row.it.to)
            }
            TextMetrics { id: both; font.family: Theme.sans; font.pixelSize: 32; font.variableAxes: ({ wght: 800, wdth: 76 }); text: row.it === null ? "" : row.it.to }
        }
    }
    Canvas {
        width: list.width; height: Math.max(1, list.implicitHeight)
        readonly property string look: list.rows.map(row => row.better + (row.changed ? "x" : "o") + (row.from === "" ? "e" : "")).join() + width
        renderStrategy: Canvas.Immediate
        onLookChanged: requestPaint()
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            ctx.lineJoin = ctx.lineCap = "round"
            list.rows.forEach((row, n) => {
                const y = n * list.line + (list.line - 30) / 2, middle = y + 15, up = row.better > 0
                if (row.better !== 0) {
                    ctx.fillStyle = up ? Style.C.green : Style.C.red
                    ctx.fillRect(4, y, 30, 30)
                    ctx.fillStyle = Style.C.white
                    ctx.beginPath()
                    ctx.moveTo(9, middle + (up ? 8 : -8)); ctx.lineTo(29, middle + (up ? 8 : -8)); ctx.lineTo(19, middle + (up ? -8 : 8))
                    ctx.closePath(); ctx.fill()
                } else if (row.from !== "" && !row.changed) {
                    ctx.fillStyle = Style.C.muted
                    ctx.fillRect(9, middle - 7, 20, 4)
                    ctx.fillRect(9, middle + 3, 20, 4)
                } else {
                    ctx.fillStyle = Style.C.ink
                    ctx.beginPath(); ctx.arc(19, middle, 5, 0, 2 * Math.PI); ctx.fill()
                }
            })
        }
    }
}

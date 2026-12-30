import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Label of a list row: name, below it a summary. Long names wrap, then one line remains for the summary.
// The full text appears at the selected item after tapping, so the summary may omit values at the end
Column {
    id: caption
    property string title
    property string facts
    property int size: 32
    property color tone: Look.C.ink
    property color soft: Look.C.soft
    Txt { id: head; width: parent.width; role: "strong"; size: caption.size; color: caption.tone; text: I18n.tr(caption.title); maximumLineCount: 2; elide: Text.ElideRight; lineHeight: 0.86 }
    Txt { objectName: "kurz"; visible: caption.facts !== ""; width: parent.width; size: 28; color: caption.soft; text: I18n.tr(Look.fit(Look.brief(caption.facts).replace("\u00a0kg\u00a0Gewicht", "\u00a0kg"), width / 14.6, head.lineCount > 1 ? 1 : 2)); maximumLineCount: head.lineCount > 1 ? 1 : 2; elide: Text.ElideRight; lineHeight: 0.86 }
}

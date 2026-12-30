import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// rarity: symbol, colour and word
Row {
    id: tag
    property int level: 0
    property bool named: true
    property int size: 40
    spacing: 10
    RarityMark { level: tag.level; size: tag.size; anchors.verticalCenter: parent.verticalCenter }
    Txt { visible: tag.named; role: "strong"; size: Math.max(28, tag.size - 10); color: Look.RARITY[tag.level].colour; text: I18n.tr(Look.RARITY[tag.level].name); wrapMode: Text.NoWrap; anchors.verticalCenter: parent.verticalCenter }
}

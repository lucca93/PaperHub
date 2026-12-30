
import QtQuick
import PaperHub 1.4
import "../parts/palette.mjs" as Look
import "../parts/texts.mjs" as Texts
import "../rules/game.mjs" as Rules

Column {
    id: table
    objectName: "stats.table"
    required property var book
    width: parent.width

    function word(key) { return Texts.text(I18n.language, key) }

    Repeater {
        model: Rules.LEVELS + 1
        Rectangle {
            required property int index
            readonly property int level: index - 1
            readonly property bool heading: index === 0
            width: table.width
            height: 98
            color: heading ? Look.tile : Look.face

            Label {
                x: 32
                anchors.verticalCenter: parent.verticalCenter
                role: parent.heading ? "caption" : "body"
                color: Look.ink
                text: parent.heading ? table.word("difficulty") : table.word("level" + parent.level)
            }
            Repeater {
                model: ["rounds", "wins", "best"]
                Label {
                    required property int index
                    required property string modelData
                    readonly property int level: parent.level
                    x: parent.width * (0.29 + 0.23 * index)
                    width: parent.width * 0.23 - 32
                    horizontalAlignment: Text.AlignRight
                    anchors.verticalCenter: parent.verticalCenter
                    role: parent.heading ? "caption" : "body"
                    color: Look.ink
                    text: parent.heading ? table.word(modelData)
                        : modelData === "best" ? String(table.book.best[level] || "–") : String(table.book.wins[level])
                }
            }
            Rectangle {
                anchors.bottom: parent.bottom
                width: parent.width
                height: 2
                color: Look.ink
            }
        }
    }
}

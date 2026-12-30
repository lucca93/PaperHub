
import QtQuick
import PaperHub 1.4
import "../parts/palette.mjs" as Look
import "../parts/texts.mjs" as Texts
import "../rules/game.mjs" as Rules

Column {
    id: rulesPage
    objectName: "rules"
    spacing: 48

    Rectangle {
        id: sample
        width: parent.width
        height: 644
        color: Look.tile
        radius: Theme.radius
        border.width: 4
        border.color: Look.ink

        Grid {
            anchors.centerIn: parent
            columns: Rules.BOX
            spacing: 8

            Repeater {
                model: Rules.SIZE
                Rectangle {
                    required property int index
                    readonly property bool answer: index === 4
                    width: 165
                    height: width
                    radius: Theme.radius
                    color: answer ? Look.selection : Look.face
                    border.color: Look.ink
                    border.width: answer ? 7 : 2
                    Label {
                        anchors.centerIn: parent
                        font.pixelSize: 84
                        font.variableAxes: parent.answer ? ({wght: 450, wdth: 90}) : ({wght: 760, wdth: 90})
                        color: Look.ink
                        text: String(parent.index + 1)
                    }
                }
            }
        }
    }

    Repeater {
        model: 3
        Column {
            required property int index
            width: Math.min(rulesPage.width, 1110)
            spacing: 12
            Label {
                role: "heading"
                color: Look.ink
                text: Texts.text(I18n.language, "rules" + (parent.index + 1) + "Title")
            }
            Label {
                width: parent.width
                color: Look.ink
                wrapMode: Text.WordWrap
                lineHeight: 1.15
                text: Texts.text(I18n.language, "rules" + (parent.index + 1), {size: Rules.SIZE, box: Rules.BOX})
            }
        }
    }
}

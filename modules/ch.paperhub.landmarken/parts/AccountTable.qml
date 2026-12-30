import QtQuick
import PaperHub 1.4
import "../rules/balance.mjs" as Balance
import "look.mjs" as Look

// Scoring by category. players: [{ name, coat, points, tally }]
Column {
    id: table
    property var players: []
    property var best: []               // seats whose total is highlighted
    property var late: []               // points from final scoring per seat, empty hides the row
    property int row: 64
    property int head: 132              // height of the header row with coats of arms and names
    property int first: 380             // width of the column with the categories
    readonly property real column: (width - first) / Math.max(1, players.length)
    width: 1500

    Item {
        width: parent.width; height: table.head
        Repeater {
            model: table.players
            Item {
                id: cell
                required property var modelData
                required property int index
                x: table.first + index * table.column; width: table.column; height: table.head
                Coat { anchors.horizontalCenter: parent.horizontalCenter; coat: cell.modelData.coat; size: table.head - 62 }
                NameTag {
                    x: 6; y: table.head - 62; width: parent.width - 12; height: 60
                    horizontalAlignment: Text.AlignHCenter
                    size: 32
                    text: I18n.tr(cell.modelData.name)
                }
            }
        }
    }
    Repeater {
        model: Balance.RUBRICS
        Rectangle {
            id: line
            required property var modelData
            required property int index
            width: table.width; height: table.row
            color: index % 2 ? "transparent" : Look.SAND
            Script { x: 20; height: parent.height; size: 38; text: I18n.tr(line.modelData.name) }
            Repeater {
                model: table.players
                Label {
                    required property var modelData
                    required property int index
                    x: table.first + index * table.column; width: table.column; height: table.row
                    horizontalAlignment: Text.AlignHCenter
                    font.pixelSize: 38
                    font.variableAxes: ({ wght: 600, wdth: 95 })
                    color: modelData.tally[line.modelData.id] ? Theme.ink : Theme.muted
                    text: I18n.tr(modelData.tally[line.modelData.id])
                }
            }
        }
    }
    Rectangle { width: parent.width; height: 2; color: Look.FRAME }
    Item {
        width: parent.width; height: table.row + 24
        Script { x: 20; height: parent.height; size: 46; strength: 750; text: I18n.tr("Punkte") }
        Repeater {
            model: table.players
            Item {
                id: total
                required property var modelData
                required property int index
                x: table.first + index * table.column; width: table.column; height: table.row + 24
                Rectangle {
                    anchors.centerIn: parent
                    visible: table.best.indexOf(total.index) >= 0
                    width: 170; height: parent.height - 10
                    radius: height / 2
                    color: Look.GOLD
                    border.color: Look.FRAME; border.width: 4
                }
                Script { objectName: "total." + total.index; anchors.centerIn: parent; size: 54; strength: 800; text: I18n.tr(total.modelData.points) }
            }
        }
    }
    Item {
        visible: table.late.length > 0
        width: parent.width; height: 48
        Script { x: 20; height: parent.height; size: 32; text: I18n.tr("davon am Schluss") }
        Repeater {
            model: table.late
            Label {
                required property int modelData
                required property int index
                objectName: "late." + index
                x: table.first + index * table.column; width: table.column; height: 48
                horizontalAlignment: Text.AlignHCenter
                font.pixelSize: 32
                font.variableAxes: ({ wght: 600, wdth: 95 })
                text: I18n.tr(modelData)
            }
        }
    }
}

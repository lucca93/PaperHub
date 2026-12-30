import QtQuick
import PaperHub 1.4
import "ui.mjs" as Ui

// Comparison of two players: bars grow from the center outwards, the number stands at the edge.
// rows: [{ id, label, values: [a, b], texts: [a, b] }]
Item {
    id: table
    property var tanks
    property var rows: []
    property int winner: -1
    property int rowHeight: 116
    readonly property int middle: 330       // Width of the label
    readonly property int figure: 170       // Width of the number
    readonly property int half: (width - middle) / 2
    readonly property int bar: half - figure - 10
    width: 1110
    height: 150 + rows.length * rowHeight

    Repeater {
        model: 2
        Item {
            id: head
            required property int index
            readonly property var tank: table.tanks[index]
            x: index === 0 ? 0 : table.width - width
            width: table.width / 2 - 20; height: 130
            Emblem { x: head.index === 0 ? 0 : parent.width - width; y: 12; width: 104; emblem: head.tank.emblem; tint: head.tank.color }
            NameLabel {
                objectName: "table.name." + head.index
                x: head.index === 0 ? 124 : 0; y: table.winner === head.index ? 10 : 32
                width: parent.width - 124
                size: 46
                horizontalAlignment: head.index === 0 ? Text.AlignLeft : Text.AlignRight
                text: I18n.tr(head.tank.name)
            }
            Label {
                x: head.index === 0 ? 124 : 0; y: 74; width: parent.width - 124; height: 40
                horizontalAlignment: head.index === 0 ? Text.AlignLeft : Text.AlignRight
                font.pixelSize: 32
                font.variableAxes: ({ wght: 600, wdth: 85 })
                color: table.winner === head.index ? Theme.red : Theme.muted
                text: I18n.tr(table.winner === head.index ? "Sieg" : "")
            }
        }
    }
    Repeater {
        model: table.rows
        Item {
            id: row
            required property var modelData
            required property int index
            readonly property real most: Math.max(1e-6, modelData.most || Math.max(modelData.values[0], modelData.values[1]))
            y: 150 + index * table.rowHeight
            width: table.width; height: table.rowHeight
            Rectangle { width: parent.width; height: 3; color: Theme.ink }
            Label {
                anchors.horizontalCenter: parent.horizontalCenter
                width: table.middle; height: parent.height
                horizontalAlignment: Text.AlignHCenter
                font.pixelSize: 32
                font.variableAxes: ({ wght: 600, wdth: 85 })
                text: I18n.tr(row.modelData.label)
            }
            Repeater {
                model: 2
                Item {
                    id: part
                    required property int index
                    readonly property real share: Math.max(0, Math.min(1, row.modelData.values[index] / row.most))
                    readonly property bool leftSide: index === 0
                    x: leftSide ? 0 : table.width - table.half
                    width: table.half; height: row.height
                    Label {
                        objectName: "stat." + row.modelData.id + "." + part.index
                        x: part.leftSide ? 0 : parent.width - width
                        width: table.figure; height: parent.height
                        role: "heading"
                        font.pixelSize: 46
                        horizontalAlignment: part.leftSide ? Text.AlignLeft : Text.AlignRight
                        text: I18n.tr(row.modelData.texts[part.index])
                    }
                    Rectangle {
                        width: Math.max(part.share > 0 ? 12 : 4, Math.round(table.bar * part.share)); height: 48
                        x: part.leftSide ? parent.width - width : 0
                        anchors.verticalCenter: parent.verticalCenter
                        color: part.share > 0 ? Ui.colorOf(table.tanks[part.index].color) : Theme.ink
                        border.color: Theme.ink
                        border.width: 4
                    }
                }
            }
        }
    }
    Rectangle { y: table.height; width: parent.width; height: 3; color: Theme.ink }
}

import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Settlement after a battle: one row per reason with crowns and experience, below it the total.
Column {
    id: table
    property var settlement             // settle()
    // Both lists carry the same reasons, mostly in the same order
    readonly property var rows: {
        const list = settlement.money.map(entry => ({ label: entry.label, money: entry.amount, xp: 0 }))
        for (const entry of settlement.xp) {
            const same = list.filter(row => row.label === entry.label && row.xp === 0)[0]
            if (same) same.xp = entry.amount; else list.push({ label: entry.label, money: 0, xp: entry.amount })
        }
        return list
    }
    readonly property int coins: 160    // Width of the crowns column
    readonly property int points: 118
    spacing: 4

    component Figure: Label {
        horizontalAlignment: Text.AlignRight
        font.pixelSize: 32
        font.variableAxes: ({ wght: 700, wdth: 76 })
    }

    Item {
        width: parent.width; height: 48
        Image { x: parent.width - table.points - 48; width: 44; height: 44; source: Qt.resolvedUrl("../../art/campaign/item-geld.svg"); sourceSize: Qt.size(44, 44) }
        Image { x: parent.width - 44; width: 44; height: 44; source: Qt.resolvedUrl("../../art/campaign/item-xp.svg"); sourceSize: Qt.size(44, 44) }
        Label { height: 44; font.pixelSize: 28; font.variableAxes: ({ wght: 550, wdth: 80 }); color: Style.C.muted; text: I18n.tr("Kronen, Erfahrung") }
    }
    Repeater {
        model: table.rows
        Item {
            required property var modelData
            width: table.width; height: 44
            Label {
                width: parent.width - table.coins - table.points; height: 44
                font.pixelSize: 32
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 28
                font.variableAxes: ({ wght: 500, wdth: 76 })
                text: I18n.tr(parent.modelData.label)
            }
            Figure { x: parent.width - table.coins - table.points; width: table.coins; height: 44; text: parent.modelData.money === 0 ? "" : Style.money(parent.modelData.money, true) }
            Figure { x: parent.width - table.points; width: table.points; height: 44; text: parent.modelData.xp === 0 ? "" : Style.money(parent.modelData.xp, true) }
        }
    }
    Rectangle { width: parent.width; height: 4; color: Style.C.ink }
    Item {
        width: parent.width; height: 64
        Title { width: 260; height: 64; size: 38; text: I18n.tr("Total") }
        Figure { objectName: "pay.money"; x: parent.width - table.coins - table.points; width: table.coins; height: 64; font.pixelSize: 46; text: Style.money(table.settlement.total.money, true) }
        Figure { objectName: "pay.xp"; x: parent.width - table.points; width: table.points; height: 64; font.pixelSize: 46; text: Style.money(table.settlement.total.xp, true) }
    }
}

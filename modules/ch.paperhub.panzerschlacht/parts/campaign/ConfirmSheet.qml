import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import ".."
import "style.mjs" as Style

// Confirmation panel with content, cost and cash. For plain questions the shell's dialog is enough.
// The page below stays visible but is locked. Children are stacked between text and cost.
Item {
    id: sheet
    property string title
    property string text
    property string confirmText: "Übernehmen"
    property string cancelText: "Abbrechen"
    property bool danger: false         // red button and rust-red header for irreversible things
    property int cost: 0                // above 0 = expense, below 0 = proceeds, 0 = no line
    property int money: 0               // Cash before
    property string side: "links"       // "links", "mitte", "rechts": lie where the triggering button does NOT lie
    default property alias content: slot.data
    readonly property bool enough: money >= cost
    signal confirmed()
    signal canceled()

    anchors.fill: parent
    z: 500
    // The second tap of a double tap must not already answer the panel
    onVisibleChanged: if (visible) Input.hold(500)
    Component.onCompleted: if (visible) Input.hold(500)

    MouseArea { anchors.fill: parent }      // nothing underneath reachable
    Rectangle { x: plate.x - 16; y: plate.y - 16; width: plate.width + 32; height: plate.height + 32; radius: 20; color: Style.C.white; border.color: Style.C.ink; border.width: 6 }
    Plate {
        id: plate
        objectName: "confirm.plate"
        x: sheet.side === "links" ? 80 : sheet.side === "rechts" ? parent.width - width - 80 : (parent.width - width) / 2
        y: (parent.height - height) / 2
        width: 1000
        height: chrome + column.height
        pad: 40
        title: sheet.title
        head: sheet.danger ? "rost" : "stahl"
        Column {
            id: column
            width: parent.width
            spacing: 28
            Label { visible: text !== ""; width: parent.width; wrapMode: Text.WordWrap; lineHeight: 1.05; text: I18n.tr(sheet.text) }
            Column { id: slot; width: parent.width; spacing: 14 }
            Rectangle {
                visible: sheet.cost !== 0
                width: parent.width; height: 92
                color: Style.C.sand
                border.color: Style.C.ink
                border.width: 3
                Label { x: 24; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 85 }); text: I18n.tr(sheet.cost > 0 ? "Kosten" : "Erlös") }
                Money { objectName: "confirm.cost"; x: 150; anchors.verticalCenter: parent.verticalCenter; amount: Math.abs(sheet.cost); enough: sheet.enough }
                Label { id: rest; x: 480; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 600, wdth: 85 }); text: I18n.tr(sheet.enough ? "Kasse danach" : "Es fehlen") }
                Money { objectName: "confirm.rest"; x: rest.x + rest.width + 20; anchors.verticalCenter: parent.verticalCenter; amount: Math.abs(sheet.money - sheet.cost) }
            }
            Row {
                spacing: 24
                Key { objectName: "confirm.no"; width: (column.width - 24) * 0.42; onDark: false; text: sheet.cancelText; onClicked: sheet.canceled() }
                Key { objectName: "confirm.yes"; width: (column.width - 24) * 0.58; onDark: false; tone: sheet.danger ? "rot" : "gold"; enabled: sheet.enough; text: sheet.confirmText; onClicked: sheet.confirmed() }
            }
        }
    }
}

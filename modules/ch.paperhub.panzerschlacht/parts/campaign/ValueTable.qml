import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// All vehicle values stacked, always in the same place. What changes stands out: sign, light stripe,
// bar with gain or loss, before and after. rows from valueRows().
// The rows stay when switching, only what changes is repainted.
Column {
    id: table
    property var rows: []
    property int line: 40
    readonly property var blank: ({ label: "", from: "", to: "", better: 0, changed: false, shareFrom: 0, shareTo: 0 })
    width: 892
    Repeater {
        model: table.rows.length
        Item {
            id: row
            required property int index
            readonly property var entry: table.rows[index] || table.blank
            readonly property bool changed: entry.changed
            width: table.width; height: table.line
            Rectangle { visible: row.changed; y: 1; width: parent.width; height: parent.height - 2; radius: 4; color: Style.C.white; border.color: Style.C.ink; border.width: 2 }
            Rectangle {
                visible: row.changed
                y: 1; width: 40; height: parent.height - 2; radius: 4
                color: row.entry.better > 0 ? Style.C.green : Style.C.red
                border.color: Style.C.ink; border.width: 2
                Sign { anchors.centerIn: parent; width: 26; height: 26; name: row.entry.better > 0 ? "up" : "down"; tint: Style.C.white }
            }
            Label {
                x: 50; height: parent.height
                font.pixelSize: 32
                font.variableAxes: ({ wght: row.changed ? 750 : 500, wdth: 78 })
                text: I18n.tr(row.entry.label)
            }
            Bar {
                x: 262; anchors.verticalCenter: parent.verticalCenter
                width: 318; height: 24
                share: row.entry.shareTo
                from: row.changed ? row.entry.shareFrom : -1
            }
            Row {
                x: parent.width - width - 10
                height: parent.height
                spacing: 10
                Label { visible: row.changed; height: parent.height; font.pixelSize: 28; font.variableAxes: ({ wght: 500, wdth: 74 }); color: Style.C.muted; text: I18n.tr(row.entry.from) }
                Sign { visible: row.changed; anchors.verticalCenter: parent.verticalCenter; width: 24; height: 24; name: "arrow"; tint: Style.C.ink }
                Label { height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: row.changed ? 800 : 600, wdth: 76 }); text: I18n.tr(row.entry.to) }
            }
        }
    }
}

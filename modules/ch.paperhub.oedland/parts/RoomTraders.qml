import QtQuick
import PaperHub 1.4
import "../rules/handel.mjs" as Trade
import "look.mjs" as Look

// trade station: who is there, who comes when
Item {
    id: box
    property var game: null
    readonly property var list: game && game.life ? Trade.tradersView(game.life).filter(one => one.known) : []
    Column {
        width: parent.width; spacing: 12
        Repeater {
            model: box.list
            Rectangle {
                id: row
                required property var modelData
                objectName: "raum.haendler." + modelData.id
                width: 1524; height: 180; color: !modelData.here ? "transparent" : tap.pressed ? Look.C.dim : Look.C.card; border.width: 3; border.color: modelData.here ? Look.C.ink : Look.C.line
                Rectangle { x: 3; y: 3; width: 14; height: parent.height - 6; color: row.modelData.faction ? Look.FACTIONS[row.modelData.faction] : Look.C.line }
                Portrait { x: 36; y: 15; small: true; face: "n_" + row.modelData.id; opacity: row.modelData.here ? 1 : 0.6 }
                Txt { x: 212; y: 14; width: 860; role: "head"; text: I18n.tr(row.modelData.name); wrapMode: Text.NoWrap }
                Txt { x: 212; y: 70; width: 860; size: 30; color: Look.C.soft; text: I18n.tr(row.modelData.role); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 212; y: 116; width: 1000; role: "quote"; size: 34; text: I18n.tr(row.modelData.note); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Sign { visible: row.modelData.faction !== null && row.modelData.faction !== undefined; anchors { right: parent.right; rightMargin: 24 } y: 20; size: 72; name: row.modelData.faction ? "fraktion-" + row.modelData.faction : "" }
                Txt { anchors { right: parent.right; rightMargin: 24 } y: 112; role: "strong"; size: 30; text: I18n.tr(row.modelData.rank); wrapMode: Text.NoWrap }
                MouseArea { id: tap; anchors.fill: parent; onClicked: box.game.go("haendler", { id: row.modelData.id }) }
            }
        }
    }
}

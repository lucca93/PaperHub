import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/hilfe.mjs" as Help

// Game rules: eight chapters to look things up, reachable from the title, from the base, from the road, from a fight and from the saves
Frame {
    id: page
    property var args: ({})
    readonly property var all: Help.chapters()
    property string part: args.part || "anfang"
    readonly property int at: { for (let i = 0; i < all.length; i++) if (all[i].id === part) return i; return 0 }
    readonly property var one: all[at]
    title: "Spielregeln"
    backText: "Zurück"
    objectName: "hilfe"

    function turn(id) { part = id; game.remember({ part: id }) }
    Component.onCompleted: if (game && !game.pref("regeln")) game.setPref("regeln", true)      // The base only points here as long as nobody has been here

    Grid {
        columns: 4; spacing: 12
        Repeater {
            model: page.all
            Key { required property var modelData; objectName: "hilfe." + modelData.id; width: 372; height: 96; size: 32; text: modelData.name; chosen: page.part === modelData.id; onClicked: { page.turn(modelData.id); page.game.renew() } }
        }
    }
    Rectangle {
        y: 220; width: parent.width; height: 420; color: Look.C.dim; border.width: 4; border.color: Look.C.ink
        Image { x: 4; y: 4; width: parent.width - 8; height: parent.height - 8; source: Look.art("gebiete/" + page.one.art + ".png"); fillMode: Image.PreserveAspectCrop; smooth: true; sourceSize: Qt.size(width, height) }
        Rectangle {
            x: 24; anchors.bottom: parent.bottom; anchors.bottomMargin: 24; width: head.implicitWidth + 56; height: 84; color: Look.C.card; border.width: 4; border.color: Look.C.ink
            Txt { id: head; x: 28; height: parent.height; role: "head"; text: I18n.tr(page.one.name); wrapMode: Text.NoWrap }
        }
    }
    Column {
        y: 664; width: parent.width; spacing: 14
        Repeater {
            model: page.one.rows
            Item {
                id: row
                required property var modelData
                width: 1524; height: Math.min(178, Math.floor(1270 / page.one.rows.length) - 14)
                // All six rarity signs, wherever rarity is mentioned
                Row { objectName: "hilfe.zeichen"; visible: row.modelData.name === "Seltenheit"; anchors.right: parent.right; y: 14; spacing: 12; Repeater { model: row.modelData.name === "Seltenheit" ? 6 : 0; Rarity { required property int index; level: index; size: 34; spacing: 6 } } }
                Rectangle { width: 112; height: 112; radius: 56; y: 22; color: Look.C.card; border.width: 4; border.color: Look.C.ink; Sign { anchors.centerIn: parent; size: 72; name: row.modelData.sign } }
                Txt { x: 144; y: 12; width: row.modelData.name === "Seltenheit" ? 200 : 1380; height: 46; role: "strong"; size: 38; text: I18n.tr(row.modelData.name); wrapMode: Text.NoWrap }
                Txt { x: 144; y: 64; width: 1380; verticalAlignment: Text.AlignTop; size: 33; text: I18n.tr(row.modelData.text); maximumLineCount: 2; elide: Text.ElideRight }
                Rectangle { x: 144; y: parent.height - 2; width: 1380; height: 2; color: Look.C.dim }
            }
        }
    }
}

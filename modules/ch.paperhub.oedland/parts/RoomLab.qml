import QtQuick
import PaperHub 1.4
import "../rules/basis.mjs" as Base
import "look.mjs" as Look

// research: three branches of five rows each, below them the selected project
Item {
    id: box
    property var game: null
    property string picked: ""
    readonly property var view: game && game.life ? Base.researchView(game.life) : null
    readonly property var all: { const out = []; for (const branch of view ? view.branches : []) for (const one of branch.projects) out.push(one); return out }
    readonly property var one: all.filter(each => each.id === picked)[0] || all.filter(each => each.state === "laeuft")[0] || all.filter(each => each.state === "offen")[0] || all[0] || null
    readonly property var colours: ({ eisen: Look.C.rust, leib: Look.C.good, licht: Look.C.tone })
    Row {
        spacing: 21
        Repeater {
            model: box.view ? box.view.branches : []
            Item {
                id: branch
                required property var modelData
                width: 494; height: 760
                Rectangle { width: parent.width; height: 56; color: box.colours[branch.modelData.id]; Txt { x: 16; width: 380; height: 56; verticalAlignment: Text.AlignVCenter; role: "label"; color: Look.C.card; text: I18n.tr(branch.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight } Txt { anchors { right: parent.right; rightMargin: 16 } height: 56; verticalAlignment: Text.AlignVCenter; role: "small"; color: Look.C.card; text: I18n.tr(branch.modelData.done + " / " + branch.modelData.projects.length); wrapMode: Text.NoWrap } }
                Grid {
                    y: 68; columns: 2; spacing: 12
                    Repeater {
                        model: branch.modelData.projects
                        Rectangle {
                            id: tile
                            required property var modelData
                            readonly property bool on: box.one !== null && box.one.id === modelData.id
                            objectName: "forschung." + modelData.id
                            width: 241; height: 126; color: modelData.state === "fertig" ? Look.C.dim : modelData.state === "zu" ? "transparent" : Look.C.card; border.width: on ? 8 : 3; border.color: on ? Look.C.ochre : modelData.state === "zu" ? Look.C.line : Look.C.ink
                            Txt { x: 12; y: 8; width: 220; height: 70; role: "strong"; size: 28; lineHeight: 0.86; text: I18n.tr(tile.modelData.name); color: tile.modelData.state === "zu" ? Look.C.soft : Look.C.ink; maximumLineCount: 2; elide: Text.ElideRight }
                            Sign { x: 12; y: 78; size: 38; name: ({ fertig: "haken", laeuft: "uhr", offen: "offen", teuer: "marken", zu: "schloss" })[tile.modelData.state] }
                            Txt { x: 58; y: 78; width: 174; height: 38; verticalAlignment: Text.AlignVCenter; size: 28; color: Look.C.soft; text: I18n.tr(({ fertig: "erforscht", laeuft: "läuft", offen: "bereit", teuer: "zu teuer", zu: "Reihe " + tile.modelData.row })[tile.modelData.state]); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                            MouseArea { anchors.fill: parent; onClicked: box.picked = tile.modelData.id }
                        }
                    }
                }
            }
        }
    }
    Panel {
        visible: box.one !== null
        y: 780; width: parent.width; height: 460; title: box.one ? box.one.name : ""; note: box.view && box.view.active ? "In Arbeit: " + box.view.active.name + ", " + box.view.active.text : box.view ? box.view.done + " von " + box.view.total + " erforscht" : ""
        Column {
            width: 720; spacing: 12
            Txt { width: parent.width; role: "quote"; text: I18n.tr(box.one ? box.one.text : "") }
            Repeater { model: box.one ? box.one.effects : []; Txt { required property string modelData; width: 720; role: "strong"; size: 31; color: Look.C.good; text: I18n.tr("▲ " + modelData) } }
            Txt { visible: text !== ""; width: parent.width; size: 29; color: Look.C.soft; text: I18n.tr(box.one && box.one.need.length ? "Baut auf " + box.one.need.map(each => "«" + each.name + "»" + (each.ok ? "" : " (fehlt)")).join(" und ") + " auf." : "") }
        }
        Column {
            x: 764; width: parent.width - x; spacing: 8
            Row { visible: box.one !== null && box.one.state !== "fertig"; spacing: 12; height: 52; Sign { size: 46; name: "uhr"; anchors.verticalCenter: parent.verticalCenter } Txt { height: 52; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 30; text: I18n.tr(box.one ? "Dauert " + box.one.daysText + ", je Expedition einer." : ""); wrapMode: Text.NoWrap } }
            Cost { visible: box.one !== null && box.one.state !== "fertig" && box.one.state !== "laeuft"; width: parent.width; cost: box.one ? box.one.cost : null }
        }
    }
    Key { objectName: "forschung.beginnen"; visible: box.one !== null && box.one.state !== "fertig"; x: 772; y: 1258; width: 752; height: 112; kind: "main"; text: box.one && box.one.state === "laeuft" ? "Läuft" : "Beginnen"; sub: box.one ? box.one.daysText : ""; enabled: box.one !== null && box.one.can; reason: box.one ? box.one.reason : ""; onClicked: box.game.act(box.one.action) }
}

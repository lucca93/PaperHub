import QtQuick
import PaperHub 1.4
import "../rules/handwerk.mjs" as Craft
import "../rules/inventar.mjs" as Inv
import "../rules/kern.mjs" as Kern
import "look.mjs" as Look

// Forge: raise an item, reroll a bonus, raise the rarity. The selection on the left, the item on the right.
Item {
    id: box
    property var game: null
    property int picked: 0                  // id of the item
    property string work: "heben"           // heben | zusatz | seltenheit
    property int slotAt: 0
    property int leaf: 0
    readonly property int per: 8
    readonly property var life: game ? game.life : null
    readonly property var rows: life ? Inv.equipView(life).filter(one => one.item).map(one => ({ view: one.item, where: one.name })).concat(Inv.listView(life, { filter: "alle", sort: "staerke" }).rows.filter(one => one.k !== "m").map(one => ({ view: one, where: "" }))) : []
    readonly property int leaves: Math.max(1, Math.ceil(rows.length / per))
    readonly property int at: Math.min(leaf, leaves - 1)
    readonly property int id: rows.some(one => one.view.id === picked) ? picked : rows.length ? rows[0].view.id : 0
    readonly property var view: life && id ? Craft.forgeView(life, id) : null
    readonly property var step: !view ? null : work === "seltenheit" ? view.refine : work === "zusatz" ? (view.reroll && view.reroll.slots.length ? view.reroll.slots[Math.min(slotAt, view.reroll.slots.length - 1)] : null) : view.raise[Math.min(times, view.raise.length - 1)]
    property int times: 0                   // 0: one level, 1: as many as possible
    onIdChanged: { times = 0; slotAt = 0 }
    // Open the sheet with the selected item: on opening and when it moves on after the work
    function find() { const i = rows.findIndex(one => one.view.id === id); if (i >= 0) leaf = Math.floor(i / per) }
    function finish() { picked = id; if (game.act(step.action)) find() }
    Component.onCompleted: find()

    Column {
        width: 620; spacing: 12
        Repeater {
            model: box.rows.slice(box.at * box.per, (box.at + 1) * box.per)
            Rectangle {
                id: line
                required property var modelData
                readonly property bool on: modelData.view.id === box.id
                objectName: "schmiede." + modelData.view.id
                width: 620; height: 132; color: on ? "#F6DDB8" : tap.pressed ? Look.C.dim : Look.C.card; border.width: on ? 6 : 2; border.color: on ? Look.C.ochre : Look.C.ink
                Thing { x: 10; y: 12; width: 108; height: 108; view: line.modelData.view; onClicked: box.picked = line.modelData.view.id }
                Caption { x: 134; width: 470; anchors.verticalCenter: parent.verticalCenter; size: 31; title: line.modelData.view.title; tone: Look.rank(line.modelData.view) ? Look.RARITY[Look.rank(line.modelData.view)].colour : Look.C.ink; facts: line.modelData.where !== "" ? line.modelData.where + ", getragen" : line.modelData.view.text }
                MouseArea { id: tap; anchors.fill: parent; onClicked: box.picked = line.modelData.view.id }
            }
        }
    }
    Pager { visible: box.leaves > 1; y: 1152; page: box.at; pages: box.leaves; onTurned: to => { box.leaf = to; box.picked = box.rows[to * box.per].view.id } }

    Item {
        visible: box.view !== null
        x: 640; width: 884; height: 1370
        Rectangle {
            width: parent.width; height: 240; color: box.view ? Look.RARITY[box.view.view.rarity.id].tint : "transparent"; border.width: 4; border.color: Look.C.ink
            ThingArt { x: 16; y: 14; width: 380; height: 212; view: box.view ? box.view.view : null }
            Txt { x: 416; y: 16; width: 448; role: "head"; size: 38; text: I18n.tr(box.view ? box.view.view.title : ""); maximumLineCount: 2; elide: Text.ElideRight; lineHeight: 0.95 }
            Row { x: 416; y: 114; spacing: 20; Rarity { level: box.view ? box.view.view.rarity.id : 0; size: 36 } Txt { height: 44; size: 30; text: I18n.tr(box.view ? "Stufe " + box.view.view.lv : ""); wrapMode: Text.NoWrap } }
            Txt { x: 416; y: 168; width: 448; size: 28; color: Look.C.soft; text: I18n.tr(box.view ? "Höchstens Stufe " + box.view.raiseTop + (box.view.refined ? ". Seltenheit schon gehoben." : ".") : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        }
        Choice { y: 256; width: parent.width; current: box.work; size: 31; leafs: true; options: [{ id: "heben", name: "Stufe heben" }, { id: "zusatz", name: "Zusatz" }, { id: "seltenheit", name: "Seltenheit" }]; onPicked: id => box.work = id }
        Panel {
            y: 368; width: parent.width; height: 860; pad: 22
            // raise the level
            Column {
                visible: box.work === "heben"; width: parent.width; spacing: 10
                Choice { visible: box.view !== null && box.view.raise.length > 1; width: parent.width; height: visible ? 98 : 0; current: String(box.times); options: box.view ? box.view.raise.map((one, i) => ({ id: String(i), name: one.n === 1 ? "Eine Stufe" : one.n + " Stufen" })) : []; onPicked: id => box.times = Number(id) }
                Txt { visible: box.step !== null && (!box.step.rows || box.step.rows.length === 0); width: parent.width; color: Look.C.soft; text: I18n.tr(box.step ? box.step.reason : "") }
                Compare { visible: box.work === "heben" && box.step !== null && box.step.rows !== undefined && box.step.rows.length > 0; width: parent.width; rows: box.work === "heben" && box.step ? box.step.rows : []; most: 7; beforeName: box.view ? "Stufe " + box.view.view.lv : ""; nowName: box.step && box.step.lv ? "Stufe " + box.step.lv : "" }
            }
            // reroll a bonus
            Column {
                visible: box.work === "zusatz"; width: parent.width; spacing: 12
                Txt { visible: box.view !== null && box.view.reroll !== null && box.view.reroll.slots.length === 0; width: parent.width; color: Look.C.soft; text: I18n.tr("Dieses Stück hat keinen Zusatz, den man neu würfeln könnte.") }
                Repeater {
                    model: box.view && box.view.reroll ? box.view.reroll.slots : []
                    Key { required property var modelData; required property int index; objectName: "schmiede.zusatz." + index; width: 836; height: 96; size: 31; text: modelData.text; sub: "Bestenfalls " + modelData.best; chosen: box.step !== null && box.step.at === modelData.at; onClicked: box.slotAt = index }
                }
                Txt { visible: box.view !== null && box.view.reroll !== null && box.view.reroll.random.length > 0; width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr(box.view && box.view.reroll ? "Möglich sind: " + box.view.reroll.random.map(one => one.text).join(", ") + "." : ""); maximumLineCount: 7; elide: Text.ElideRight }
            }
            // raise the rarity
            Column {
                visible: box.work === "seltenheit" && box.view !== null; width: parent.width; spacing: 14
                Row { visible: box.view !== null && box.view.refine.to !== null; spacing: 24; Rarity { level: box.view && box.view.refine.from ? box.view.refine.from.id : 0; size: 46 } Txt { height: 50; verticalAlignment: Text.AlignVCenter; role: "strong"; text: I18n.tr("wird"); wrapMode: Text.NoWrap } Rarity { level: box.view && box.view.refine.to ? box.view.refine.to.id : 0; size: 46 } }
                Txt { visible: text !== ""; width: parent.width; text: I18n.tr(box.view ? box.view.refine.text : "") }
                Txt { visible: box.view !== null && box.view.refine.to === null; width: parent.width; color: Look.C.soft; text: I18n.tr(box.view ? box.view.refine.reason : "") }
                Txt { visible: box.view !== null && box.view.refine.legends.length > 0; width: parent.width; size: 29; color: Look.C.tone; text: I18n.tr(box.view ? "Mögliche Eigenheiten: " + box.view.refine.legends.map(one => "«" + one.name + "»").join(", ") : ""); maximumLineCount: 4; elide: Text.ElideRight }
                Txt { visible: box.view !== null && box.view.refine.random.length > 0; width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr(box.view ? "Mögliche Zusätze: " + box.view.refine.random.map(one => one.text).join(", ") + "." : ""); maximumLineCount: 5; elide: Text.ElideRight }
            }
            Column {
                anchors.bottom: parent.bottom; width: parent.width; spacing: 4
                visible: box.step !== null && (box.work !== "seltenheit" || box.view.refine.to !== null)
                Rectangle { width: parent.width; height: 3; color: Look.C.dim }
                Txt { width: parent.width; height: 42; role: "label"; text: I18n.tr("Kosten, in Klammern dein Vorrat") }
                Cost { width: parent.width; cost: box.step ? box.step.cost : null }
            }
        }
        Key {
            objectName: "schmiede.machen"; y: 1248; width: parent.width; height: 120; kind: "main"; enabled: box.step !== null && box.step.can; reason: box.step ? box.step.reason : ""
            text: box.work === "heben" ? (box.step && box.step.n > 1 ? "Um " + box.step.n + " Stufen heben" : "Um eine Stufe heben") : box.work === "zusatz" ? "Neu würfeln" : "Seltenheit heben"
            onClicked: if (box.work === "heben") box.finish(); else box.game.confirm(box.work === "zusatz" ? { title: "Zusatz neu würfeln?", text: "«" + box.step.text + "» verschwindet, dafür kommt zufällig ein anderer. Kosten: " + box.step.cost.text + ".", yes: "Würfeln", no: "Behalten" } : { title: "Seltenheit heben?", text: "Das geht bei jedem Stück nur einmal. Kosten: " + box.step.cost.text + ".", yes: "Heben", no: "Warten" }, () => box.finish())
        }
    }
}

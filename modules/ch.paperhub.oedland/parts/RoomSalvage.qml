import QtQuick
import PaperHub 1.4
import "../rules/handwerk.mjs" as Craft
import "../rules/inventar.mjs" as Inv
import "../rules/kern.mjs" as Kern
import "look.mjs" as Look

// Dismantling in bulk: tick items, see what comes out, only then dismantle
Item {
    id: box
    property var game: null
    property var marked: ({})               // id → true
    property string filter: "alle"
    property int leaf: 0
    readonly property int per: 14
    readonly property var life: game ? game.life : null
    readonly property var list: life ? Inv.listView(life, { filter: filter, sort: "wert", page: leaf, per: per }) : null
    readonly property var ids: life ? life.stash.items.filter(one => marked[one.id] && !one.fav).map(one => one.id) : []
    readonly property var sum: life ? Craft.salvageView(life, ids) : null
    readonly property var room: life ? Inv.capacity(life) : null
    function flip(id) { const next = Object.assign({}, marked); if (next[id]) delete next[id]; else next[id] = true; marked = next }
    function suggest() { const next = {}; for (const id of Craft.clutterOf(life)) next[id] = true; marked = next; if (!Object.keys(next).length) game.say("Nichts Überflüssiges gefunden. Alles hier könnte noch nützlich sein.", false) }

    Choice {
        width: 1020; current: box.filter; size: 30; leafs: true
        options: [{ id: "alle", name: "Alle" }, { id: "waffen", name: "Waffen" }, { id: "kleidung", name: "Kleidung" }, { id: "module", name: "Module" }]
        onPicked: id => { box.filter = id; box.leaf = 0 }
    }
    Key { objectName: "zerlegen.vorschlag"; x: 1040; width: 484; height: 96; size: 31; text: "Entbehrliches markieren"; onClicked: box.suggest() }
    Txt { visible: box.list !== null && box.list.total === 0; y: 130; width: parent.width; color: Look.C.soft; text: I18n.tr(box.list ? box.list.text : "") }
    Grid {
        y: 112; columns: 2; columnSpacing: 20; rowSpacing: 12
        Repeater {
            model: box.list ? box.list.rows : []
            Rectangle {
                id: line
                required property var modelData
                readonly property bool on: box.marked[modelData.id] === true && !modelData.fav
                objectName: "zerlegen." + modelData.id
                width: 752; height: 124; color: on ? "#F6DDB8" : Look.C.card; border.width: on ? 5 : 2; border.color: Look.C.ink
                Rectangle { x: 16; anchors.verticalCenter: parent.verticalCenter; width: 56; height: 56; color: "transparent"; border.width: 4; border.color: line.modelData.fav ? Look.C.line : Look.C.ink; Sign { visible: line.on || line.modelData.fav; anchors.centerIn: parent; size: 50; name: line.modelData.fav ? "liebling" : "haken" } }
                Thing { x: 86; y: 8; width: 108; height: 108; view: line.modelData; onClicked: tap.clicked(null) }
                Caption { x: 206; width: (word.visible ? word.x : 740) - x - 8; anchors.verticalCenter: parent.verticalCenter; size: 30; title: line.modelData.title; tone: Look.rank(line.modelData) ? Look.RARITY[Look.rank(line.modelData)].colour : Look.C.ink; facts: line.modelData.text }
                Verdict { id: word; visible: line.modelData.slot !== "" && line.modelData.slot !== undefined; anchors { right: parent.right; rightMargin: 16; verticalCenter: parent.verticalCenter } better: line.modelData.better; text: line.modelData.better > 0 ? "besser" : line.modelData.better < 0 ? "schwächer" : "ähnlich" }
                MouseArea { id: tap; anchors.fill: parent; enabled: !line.modelData.fav; onClicked: box.flip(line.modelData.id) }
            }
        }
    }
    Pager { visible: box.list !== null && box.list.pages > 1; y: 1070; page: box.list ? box.list.page : 0; pages: box.list ? box.list.pages : 1; onTurned: to => box.leaf = to }
    Txt { x: 640; y: 1070; width: 884; height: 96; verticalAlignment: Text.AlignVCenter; horizontalAlignment: Text.AlignRight; size: 29; color: Look.C.soft; text: I18n.tr(box.list ? box.life.stash.items.length + " von " + box.room.max + " Plätzen belegt" : ""); wrapMode: Text.NoWrap }
    Panel {
        y: 1180; width: 960; height: 190; pad: 20
        Txt { width: parent.width; role: "strong"; text: I18n.tr(!box.sum || !box.sum.n ? "Setz Haken bei allem, was weg kann." : Kern.plural(box.sum.n, "Stück ergibt", "Stücke ergeben") + " " + box.sum.text); maximumLineCount: 2; elide: Text.ElideRight }
        Txt { anchors.bottom: parent.bottom; width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr(box.sum ? (box.sum.note !== "" ? box.sum.note + " " : "") + box.sum.share : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
    }
    Key {
        objectName: "zerlegen.machen"; x: 980; y: 1210; width: 544; height: 130; kind: "danger"; sign: "warnung"; text: "Zerlegen"; sub: box.sum && box.sum.n ? Kern.plural(box.sum.n, "Stück", "Stücke") : ""; enabled: box.sum !== null && box.sum.can; reason: box.sum ? box.sum.reason : ""
        onClicked: box.game.confirm({ title: Kern.plural(box.sum.n, "Stück", "Stücke") + " zerlegen?", text: "Du erhältst " + box.sum.text + ". " + box.sum.note + " Die Stücke sind danach weg.", yes: "Zerlegen", no: "Behalten", danger: true }, () => { if (box.game.act({ type: "werk.zerlegen", ids: box.ids })) box.marked = ({}) })
    }
}

import QtQuick
import PaperHub 1.4
import "../rules/handwerk.mjs" as Craft
import "../rules/kern.mjs" as Kern
import "look.mjs" as Look

// Crafting: the recipes on the left, the selected one with grade, result and cost on the right.
// kinds: kinds "m", "w", "g", "use", "ammo". med: for supplies only medicine (true) or only devices (false)
Item {
    id: box
    property var game: null
    property var kinds: ["m"]
    property bool med: false
    property string kind: kinds[0]
    property string group: ""
    property string base: ""
    property int rank: kind === "m" ? 1 : 0             // selected grade or rarity
    property int count: 1
    property int leaf: 0
    readonly property int per: 8
    readonly property var life: game ? game.life : null
    readonly property var list: life ? Craft.recipesView(life, { kind: kind, group: group }) : null
    readonly property var rows: !list ? [] : kind === "use" && kinds.length ? list.rows.filter(one => (one.group === "Krankenstation") === med) : list.rows
    readonly property int leaves: Math.max(1, Math.ceil(rows.length / per))
    readonly property int at: Math.min(leaf, leaves - 1)
    readonly property var row: rows.filter(one => one.base === base)[0] || rows[0] || null
    readonly property var view: life && row ? Craft.recipeView(life, { kind: kind, base: row.base, q: rank, rar: rank, n: count }) : null
    readonly property var names: ({ m: "Module", use: med ? "Arznei" : "Geräte", w: "Waffen", g: "Kleidung", ammo: "Munition" })
    readonly property var marks: ({ m: "modul-", w: "art-", g: "platz-" })

    function pick(id) { base = id; rank = kind === "m" ? 1 : 0; count = 1 }
    function open(id) { group = group === id ? "" : id; leaf = 0; pick("") }
    function turn(id) { kind = id; group = ""; leaf = 0; pick("") }

    Choice {
        id: tabs
        visible: box.kinds.length > 1
        width: 660; height: visible ? 98 : 0; current: box.kind; leafs: true; options: box.kinds.map(id => ({ id: id, name: box.names[id] })); onPicked: id => box.turn(id)
    }
    // filter by slot or weapon type: one tap selects, the second clears it
    Row {
        id: sieve
        visible: box.list !== null && box.list.groups.length > 0
        x: 672; spacing: 12
        Repeater {
            model: box.list ? box.list.groups : []
            Key {
                required property var modelData
                objectName: "herstellen.filter." + modelData.id
                width: Math.floor((852 - 12 * (box.list.groups.length - 1)) / box.list.groups.length); height: 96; chosen: box.group === modelData.id; sign: box.marks[box.kind] + modelData.id
                onClicked: box.open(modelData.id)
            }
        }
    }
    readonly property int start: tabs.visible ? 112 : 0

    Column {
        y: box.start; width: 752; spacing: 12
        Txt { visible: box.rows.length === 0; width: parent.width; color: Look.C.soft; text: I18n.tr("Dafür gibt es hier noch kein Rezept.") }
        Repeater {
            model: box.rows.slice(box.at * box.per, (box.at + 1) * box.per)
            Rectangle {
                id: line
                required property var modelData
                readonly property bool on: box.row !== null && box.row.base === modelData.base
                objectName: "herstellen.rezept." + modelData.base
                width: 752; height: 124; color: on ? Look.C.steel : tap.pressed ? Look.C.dim : Look.C.card; border.width: on ? 6 : 3; border.color: on ? Look.C.ochre : Look.C.ink
                Rectangle { x: 10; y: 10; width: box.kind === "w" ? 220 : 104; height: 104; color: Look.C.card; Image { x: 4; y: 4; width: parent.width - 8; height: parent.height - 8; source: Look.art(line.modelData.art); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height); opacity: line.modelData.state === "zu" ? 0.55 : 1 } }
                Caption {
                    x: box.kind === "w" ? 246 : 130; width: 660 - x; anchors.verticalCenter: parent.verticalCenter
                    tone: line.on ? Look.C.card : Look.C.ink; soft: line.on ? Look.C.card : Look.C.soft; title: line.modelData.name
                    facts: line.modelData.plan ? "Bauplan fehlt" : line.modelData.state === "zu" ? "Noch nicht möglich" : line.modelData.n ? "Vorrat " + Kern.thousands(line.modelData.n) + ". " + line.modelData.text : line.modelData.group
                }
                Sign { anchors { right: parent.right; rightMargin: 20; verticalCenter: parent.verticalCenter } size: 54; light: line.on; name: line.modelData.state === "bereit" ? "haken" : line.modelData.state === "teuer" ? "marken" : "schloss" }
                MouseArea { id: tap; anchors.fill: parent; onClicked: box.pick(line.modelData.base) }
            }
        }
    }
    Pager { visible: box.leaves > 1; y: box.start + 8 * 136; page: box.at; pages: box.leaves; onTurned: to => { box.leaf = to; box.pick(box.rows[to * box.per].base) } }

    // the recipe
    Rectangle { x: 772; y: 112; width: 752; height: 1130; color: Look.C.card; border.width: 4; border.color: Look.C.ink }
    Item {
        id: sheet
        visible: box.view !== null
        x: 796; y: 132; width: 704; height: 1090
        Rectangle { width: box.kind === "w" ? 704 : 200; height: 200; color: box.view && box.view.result.view ? Look.RARITY[Look.rank(box.view.result.view)].tint : Look.C.dim; border.width: 3; border.color: Look.C.ink; Image { x: 8; y: 8; width: parent.width - 16; height: parent.height - 16; source: box.row ? Look.art(box.row.art) : ""; fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) } }
        Txt { id: called; x: box.kind === "w" ? 0 : 224; y: box.kind === "w" ? 208 : 0; width: 704 - x; role: "head"; size: 40; text: I18n.tr(box.view ? box.view.name : ""); maximumLineCount: box.kind === "w" ? 1 : 2; elide: Text.ElideRight }
        Txt { x: called.x; y: called.y + called.height + 2; width: 704 - x; height: box.kind === "w" ? 90 : 200 - called.height; role: "quote"; size: 32; lineHeight: 0.94; text: I18n.tr(box.view ? box.view.text : ""); elide: Text.ElideRight; maximumLineCount: box.kind === "w" ? 2 : 4 }
        Row {
            id: ranks
            visible: box.view !== null && box.view.choices.length > 0
            y: box.kind === "w" ? 356 : 216; spacing: 12
            Repeater {
                model: box.view ? box.view.choices : []
                Key { required property var modelData; objectName: "herstellen.guete." + modelData.value; width: Math.max(130, 38 + ({ Abgenutzt: 136, Meisterlich: 144, "Gewöhnlich": 149, "Ungewöhnlich": 183 }[modelData.name] || 88)); height: 96; size: 28; text: modelData.name; sign: ""; chosen: modelData.chosen; enabled: modelData.open; onClicked: box.rank = modelData.value }
            }
        }
        Row {
            visible: box.view !== null && box.view.choices.length === 0
            y: 216; spacing: 16
            Key { objectName: "herstellen.weniger"; width: 110; height: 96; sign: "minus"; enabled: box.count > 1; onClicked: box.count-- }
            Txt { width: 250; height: 96; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "strong"; text: I18n.tr(box.view ? box.view.result.title : ""); maximumLineCount: 2; elide: Text.ElideRight }
            Key { objectName: "herstellen.mehr"; width: 110; height: 96; sign: "plus"; enabled: box.view !== null && box.count < box.view.most; onClicked: box.count++ }
            Txt { width: 180; height: 96; verticalAlignment: Text.AlignVCenter; size: 28; color: Look.C.soft; text: I18n.tr(box.view && box.view.have !== undefined ? "Vorrat " + Kern.thousands(box.view.have) : "") }
        }
        Column {
            y: (box.kind === "w" ? 356 : 216) + 108; width: 704; spacing: 2
            Repeater {
                model: box.view && box.view.result.view ? box.view.result.view.lines.slice(0, box.kind === "w" ? 6 : 8) : []
                Row { required property var modelData; height: 40; spacing: 8; Txt { width: 32; height: 40; role: "strong"; size: 28; color: modelData.good === false ? Look.C.bad : Look.C.good; text: I18n.tr(modelData.good === true ? "▲" : modelData.good === false ? "▼" : "") } Txt { width: 660; height: 40; size: 29; text: I18n.tr(modelData.text); wrapMode: Text.NoWrap; elide: Text.ElideRight } }
            }
            Txt { visible: text !== ""; width: 704; size: 28; color: Look.C.tone; text: I18n.tr(box.view ? box.view.result.note : ""); topPadding: 6 }
            Txt { visible: text !== ""; width: 704; size: 28; color: Look.C.soft; text: I18n.tr(box.view && box.view.result.random.length ? box.view.result.random.map(one => one.text).join(", ") : ""); maximumLineCount: 3; elide: Text.ElideRight }
        }
        Column {
            anchors.bottom: parent.bottom; width: 704; spacing: 4
            Rectangle { width: 704; height: 3; color: Look.C.dim }
            Txt { width: 704; role: "label"; text: I18n.tr("Kosten, in Klammern dein Vorrat"); height: 42 }
            Cost { width: 704; cost: box.view ? box.view.cost : null }
        }
    }
    Key {
        objectName: "herstellen.machen"; visible: box.view !== null; x: 772; y: 1256; width: 752; height: 114; kind: "main"; text: "Herstellen"; sub: box.view && box.view.result.title ? box.view.result.title : ""; enabled: box.view !== null && box.view.can; reason: box.view ? box.view.reason : ""
        onClicked: if (box.game.act(box.view.action)) { const made = box.game.last.filter(one => one.kind === "hergestellt")[0]; if (made && made.item) box.game.go("stueck", { id: made.item.id }) }
    }
}

import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/inventar.mjs" as Inv
import "../rules/held.mjs" as Held
import "../rules/kern.mjs" as Kern

// Equipment: character with eleven slots, below it the luggage with filter, sorting and comparison
Frame {
    id: page
    property var args: ({})
    property string slot: args.slot || ""       // Slot the list is restricted to
    property string filter: args.filter || "alle"
    property string sort: args.sort || "neu"
    property int leaf: args.leaf || 0
    // Computed together, because the slots and the carrying capacity need the same values
    readonly property var sheet: { if (!life) return null; const s = Held.heroStats(life); return { stats: s, places: Inv.equipView(life, s), room: Inv.capacity(life, s) } }
    readonly property var places: sheet ? sheet.places : []
    readonly property var stats: sheet ? sheet.stats : null
    readonly property var memo: ({})             // belongs to listView
    readonly property var bag: life ? Inv.listView(life, { filter: filter, sort: sort, slot: slot, page: leaf, per: 10 }, memo) : null
    readonly property var room: sheet ? sheet.room : null
    readonly property var orders: [{ id: "neu", name: "Neues zuerst" }, { id: "staerke", name: "Stärke" }, { id: "stufe", name: "Stufe" }, { id: "seltenheit", name: "Seltenheit" }, { id: "gewicht", name: "Gewicht" }, { id: "wert", name: "Wert" }]
    title: "Ausrüstung"
    tab: "ausruestung"
    objectName: "ausruestung"

    function at(name) { return places.filter(one => one.slot === name)[0] || { slot: name, name: "", item: null } }
    function keep() { game.remember({ slot: slot, filter: filter, sort: sort, leaf: leaf }) }
    function narrow(name) {
        slot = slot === name ? "" : name
        filter = "alle"
        leaf = 0
        keep()
    }
    // A tap on a slot shows what fits there. A second one opens the worn piece.
    function touch(one) {
        if (slot === one.slot && one.item) { keep(); game.go("stueck", { id: one.item.id, slot: one.slot }) }
        else narrow(one.slot)
    }

    component Place: Item {
        id: place
        property string name
        property int side: 150
        property bool wide: false
        property bool below: false          // Name below the tile instead of next to it
        readonly property var one: page.at(name)
        height: below ? side + 76 : side
        Thing {
            id: tile
            objectName: "gear.slot." + place.name
            width: place.below ? place.width : place.wide ? 300 : place.side; height: place.side
            view: place.one.item; hint: ""; sign: "platz-" + place.name.replace(/\d/, "")
            chosen: page.slot === place.name
            onClicked: page.touch(place.one)
        }
        Txt { visible: place.below; y: place.side + 2; width: place.width; height: 72; horizontalAlignment: Text.AlignHCenter; role: "small"; lineHeight: 0.86; text: I18n.tr(place.one.item ? place.one.item.short : place.one.name); color: place.one.item ? Look.C.ink : Look.C.soft; maximumLineCount: 2; elide: Text.ElideRight }
        Column {
            visible: !place.below
            x: tile.width + 12; width: place.width - x; anchors.verticalCenter: parent.verticalCenter
            // For weapons there are up to four lines next to the tile, hence fixed row heights
            Txt { width: parent.width; height: place.wide ? 32 : implicitHeight; role: "small"; color: Look.C.soft; text: I18n.tr(place.one.name + (place.one.active ? ", in der Hand" : "")); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { width: parent.width; role: "strong"; size: 28; text: I18n.tr(place.one.item ? place.one.item.title : "leer"); color: !place.one.item ? Look.C.soft : Look.rank(place.one.item) ? Look.RARITY[Look.rank(place.one.item)].colour : Look.C.ink; maximumLineCount: 2; elide: Text.ElideRight; lineHeight: place.wide ? 0.8 : 0.9 }
            Txt { visible: place.wide && place.one.item !== null; width: parent.width; height: 32; role: "small"; text: I18n.tr(place.one.item ? place.one.item.text.split(", ").slice(0, 2).join(", ") : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        }
    }
    component Fact: Item {
        id: fact
        property string name
        property string value
        property string sign
        height: 56
        Sign { anchors.verticalCenter: parent.verticalCenter; size: 46; name: fact.sign }
        Txt { x: 58; height: parent.height; text: I18n.tr(fact.name); size: 32; wrapMode: Text.NoWrap }
        Txt { width: parent.width; height: parent.height; horizontalAlignment: Text.AlignRight; role: "num"; text: I18n.tr(fact.value); wrapMode: Text.NoWrap }
    }

    // Clothing on the left
    Column {
        spacing: 12
        Repeater { model: ["helm", "koerper", "hand", "hose", "schuh"]; Place { required property string modelData; name: modelData; width: 416; side: 146 } }
    }
    FigureArt { x: 416; width: 400; height: 800; equip: page.life ? page.life.hero.equip : ({}) }

    // Weapons, backpack, accessories on the right
    Column {
        x: 824; width: 700; spacing: 12
        Repeater { model: ["prim", "sek", "nah"]; Place { required property string modelData; name: modelData; width: 700; side: 126; wide: true } }
        Row {
            spacing: 12
            Repeater { model: ["ruck", "zub1", "zub2"]; Place { required property string modelData; name: modelData; width: 225; side: 106; below: true } }
        }
        Column {
            width: parent.width
            Fact { width: parent.width; name: "Leben"; sign: "leben"; value: page.stats ? Math.ceil(page.life.hero.hp) + " / " + page.stats.hpMax : "" }
            Fact { width: parent.width; name: "Rüstung und Ausweichen"; sign: "ruestung"; value: page.stats ? Kern.comma(page.stats.armor) + " · " + Kern.comma(page.stats.ausw) + " %" : "" }
            Fact { width: parent.width; name: "Traglast"; sign: "gewicht"; value: page.stats ? Kern.comma(page.stats.weight) + " / " + Kern.comma(page.stats.carry) + " kg" : "" }
        }
    }

    // Luggage
    Choice {
        y: 846; width: parent.width; size: 30; current: page.slot === "" ? page.filter : ""; leafs: true
        options: [{ id: "alle", name: "Alles" }, { id: "waffen", name: "Waffen" }, { id: "kleidung", name: "Kleidung" }, { id: "zubehoer", name: "Zubehör" }, { id: "module", name: "Module" }, { id: "lieblinge", name: "Lieblinge" }]
        onPicked: id => { page.slot = ""; page.filter = id; page.leaf = 0; page.keep() }
    }
    Txt {
        y: 952; width: 1000; height: 56; role: "label"; wrapMode: Text.NoWrap; elide: Text.ElideRight
        text: I18n.tr(!page.bag ? "" : (page.slot !== "" ? "Für " + page.at(page.slot).name + ": " : "") + page.bag.text + (page.room && page.room.max ? " · " + page.room.used + " von " + page.room.max + " Plätzen belegt" : ""))
    }
    Grid {
        y: 1014; columns: 2; columnSpacing: 20; rowSpacing: 12
        Repeater {
            model: page.bag ? page.bag.rows.length : 0
            ItemRow {
                required property int index
                readonly property var was: ({ one: null })
                readonly property var modelData: { const now = page.bag ? page.bag.rows[index] : null; if (now) was.one = now; return was.one }
                objectName: "gear.row." + index
                width: 752; height: 128
                view: modelData; facts: modelData.text
                better: modelData.better; gain: modelData.k === "m" ? "" : modelData.better > 0 ? "besser" : modelData.better < 0 ? "schwächer" : "ähnlich"
                onClicked: { page.keep(); page.game.go("stueck", { id: modelData.id, slot: page.slot }) }
            }
        }
    }
    Txt {
        visible: page.bag !== null && page.bag.total === 0
        y: 1060; width: parent.width; color: Look.C.soft
        text: I18n.tr(page.life && page.life.trip ? "Im Rucksack ist nichts davon. Draussen liegt genug herum." : "Nichts davon im Lager. Expeditionen, Händler und die Schmiede füllen es.")
    }
    Pager { objectName: "gear.pager"; y: page.space.height - 96; page: page.bag ? page.bag.page : 0; pages: page.bag ? page.bag.pages : 1; onTurned: to => { page.leaf = to; page.keep() } }
    Key { objectName: "gear.sort"; x: 560; y: page.space.height - 96; width: 420; height: 96; sign: "sortieren"; size: 32; text: page.orders.filter(one => one.id === page.sort)[0].name; onClicked: { page.sort = page.orders[(page.orders.findIndex(one => one.id === page.sort) + 1) % page.orders.length].id; page.leaf = 0; page.keep() } }
    Key { objectName: "gear.kits"; x: 1000; y: page.space.height - 96; width: 524; height: 96; size: 32; text: "Sätze und Gürtel"; onClicked: page.game.go("saetze", {}) }
}

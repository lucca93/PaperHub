import QtQuick
import PaperHub 1.4
import "look.mjs" as Look
import "../rules/beute.mjs" as Loot
import "../rules/kern.mjs" as Kern

// Loot: marks and resources are already pocketed, you decide on every item with the comparison in front of you
Item {
    id: part
    property var page
    property var view
    property int picked: 0
    property string table: "werte"
    readonly property var game: page.game
    readonly property var loot: view.loot
    // There is room for six items. If there are more, the last square pages on
    property int leaf: 0
    readonly property bool many: loot.items.length > 6
    readonly property int leaves: Math.ceil(loot.items.length / 5)
    readonly property int at: many ? Math.min(leaf, leaves - 1) : 0
    readonly property var shown: many ? loot.items.slice(at * 5, at * 5 + 5) : loot.items
    readonly property var row: loot.items.filter(one => one.id === picked)[0] || shown[0] || null
    readonly property var one: row && page.life.trip.phase === "beute" ? Loot.lootDetail(page.life, { id: row.id }) : null
    // a blueprint has the longest name and gets two squares
    readonly property var goods: (loot.plan !== "" ? [{ id: "bauplan", kind: "plan", text: "Bauplan: " + loot.plan }] : []).concat(loot.lines.slice(0, loot.plan !== "" ? 8 : 10))
    readonly property int across: goods.length + (loot.plan !== "" ? 1 : 0) > 8 ? 5 : 4

    function picture(line) { return Look.art("dinge/" + (line.kind === "mat" ? "mat_" : line.kind === "ammo" ? "ammo_" : "") + line.id + ".png") }

    Txt { width: 1524; height: 62; role: "head"; size: 50; text: I18n.tr(part.loot.title); wrapMode: Text.NoWrap; elide: Text.ElideRight }
    Txt { y: 66; width: 1524; height: 150; role: "story"; size: 38; text: I18n.tr(part.loot.text); elide: Text.ElideRight; fontSizeMode: Text.VerticalFit; minimumPixelSize: 32 }

    Rectangle {
        y: 226; width: 1524; height: 172; color: Look.C.card; border.width: 3; border.color: Look.C.ink
        Txt { visible: part.goods.length === 0; anchors.centerIn: parent; size: 32; color: Look.C.soft; text: I18n.tr("Kein Kleinkram dabei.") }
        Flow {
            x: 20; y: 12; width: 1500; spacing: 4
            Repeater {
                model: part.goods
                Row {
                    id: small
                    required property var modelData
                    width: (part.across > 4 ? 294 : 368) * (modelData.kind === "plan" ? 2 : 1); height: 72; spacing: 10
                    Image { width: 64; height: 64; anchors.verticalCenter: parent.verticalCenter; source: part.picture(small.modelData); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
                    Txt { width: small.width - 74; height: 72; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 30; text: I18n.tr(Look.tie(small.modelData.text)); maximumLineCount: 2; elide: Text.ElideRight; lineHeight: 0.9 }
                }
            }
        }
    }
    Row {
        visible: part.loot.note !== null
        y: 408; spacing: 12
        Sign { size: 48; name: "buch" }
        Txt { height: 48; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 32; text: I18n.tr(part.loot.note ? "Notiz «" + part.loot.note.title + "». Sie steht jetzt in der Chronik." : ""); wrapMode: Text.NoWrap }
    }

    // finds
    Grid {
        y: 470; columns: 2; columnSpacing: 20; rowSpacing: 12
        Repeater {
            model: part.shown
            ItemRow { required property var modelData; objectName: "beute." + modelData.id; width: 752; height: 128; view: modelData; facts: modelData.text; chosen: part.row !== null && part.row.id === modelData.id; better: modelData.better; gain: modelData.k === "m" ? "" : modelData.better > 0 ? "besser" : modelData.better < 0 ? "schwächer" : "ähnlich"; onClicked: part.picked = modelData.id }
        }
    }
    Key { objectName: "beute.mehr"; visible: part.many; x: 772; y: 750; width: 752; height: 128; sign: "weiter"; text: "Weitere Stücke"; sub: "Blatt " + (part.at + 1) + " von " + part.leaves + ". Am Boden liegen " + part.loot.items.length + "."; onClicked: { part.leaf = (part.at + 1) % part.leaves; part.picked = 0; part.game.renew() } }
    Column {
        visible: part.loot.items.length === 0
        y: 640; width: 1524; spacing: 20
        Sign { anchors.horizontalCenter: parent.horizontalCenter; size: 150; name: "rucksack" }
        Txt { width: parent.width; horizontalAlignment: Text.AlignHCenter; role: "quote"; color: Look.C.soft; text: I18n.tr("Hier liegt nichts mehr, das sich zu tragen lohnt.") }
    }

    // the selected item against the worn one
    Item {
        id: detail
        visible: part.one !== null
        y: 470 + Math.ceil(Math.min(6, part.loot.items.length) / 2) * 140 + 10; width: 1524; height: 1556 - y
        Panel {
            width: 752; height: parent.height; pad: 20; title: part.row ? part.row.kind : ""; note: part.row && part.row.lv ? "Stufe " + part.row.lv : ""
            // large image if there is room below
            Item {
                readonly property bool gun: part.row !== null && part.row.k === "w"
                readonly property var raw: part.one !== null && page.life.trip.spot.loot ? page.life.trip.spot.loot.items.filter(one => one.id === part.row.id)[0] || null : null
                readonly property var mounted: { const out = {}; if (gun && raw) for (const name in raw.mods) out[name] = raw.mods[name] ? raw.mods[name].base : ""; return out }
                visible: height > 180; anchors { left: parent.left; right: parent.right; top: words.bottom; bottom: parent.bottom; topMargin: 20 }
                WeaponArt { visible: parent.gun; anchors.centerIn: parent; width: Math.min(712, parent.height * 2.6); height: width / 2.6923; base: parent.gun ? part.row.base : ""; mods: parent.mounted }
                Image { visible: !parent.gun; anchors.centerIn: parent; width: part.row && part.row.k === "m" ? 560 : height; height: Math.min(360, parent.height); source: part.row && !parent.gun ? Look.big(part.row) : ""; fillMode: Image.PreserveAspectFit; smooth: true }
            }
            Column {
                id: words
                width: parent.width; spacing: 8
                Txt { width: parent.width; role: "head"; size: 40; color: part.row ? Look.RARITY[Look.rank(part.row)].colour : Look.C.ink; text: I18n.tr(part.row ? part.row.title : ""); maximumLineCount: 2; elide: Text.ElideRight }
                Rarity { level: part.row ? Look.rank(part.row) : 0; size: 38 }
                Facts { width: parent.width; tall: Math.min(360, detail.height - 360); lines: part.one ? part.one.item.lines : []; traits: part.one ? part.one.item.traits : []; special: part.row !== null && Look.rank(part.row) >= 4; tale: special && part.one ? part.one.item.story : "" }
                Txt { width: parent.width; size: 29; color: part.row && part.row.tooHeavy ? Look.C.bad : Look.C.soft; text: I18n.tr(!part.row ? "" : part.row.tooHeavy ? Kern.comma(part.row.kg) + " kg: Damit trägst du zu viel." : (part.row.kg > 0 ? Kern.comma(part.row.kg) + " kg. " : "") + "Zerlegt: " + part.row.salvage); maximumLineCount: 2; elide: Text.ElideRight }
            }
        }
        Panel {
            x: 772; width: 752; height: parent.height; pad: 20; title: !part.one ? "" : part.one.against ? "Statt " + part.one.against.title : part.one.slot ? "Der Platz ist frei" : "An deinen Waffen"
            Item {
                anchors.fill: parent
                Choice { id: tables; visible: part.one !== null && part.one.slot !== ""; width: parent.width; size: 30; current: part.table; options: [{ id: "werte", name: "Werte" }, { id: "held", name: "Für dich" }]; onPicked: id => part.table = id }
                Compare { visible: tables.visible; y: 110; width: parent.width; line: 44; most: Math.max(1, Math.floor((parent.height - 150) / line)); lead: part.one && part.one.against ? part.one.against.fitted : ""; rows: !part.one ? [] : part.table === "held" ? part.one.hero : part.one.rows; beforeName: "jetzt"; nowName: "danach" }
                Mount { visible: part.one !== null && part.one.slot === ""; anchors.fill: parent; mounts: part.one ? part.one.mounts : []; fits: part.one ? part.one.item.fits + "." : "" }
            }
        }
    }

    TripStatus { objectName: "tour.zustand"; y: 1576; game: part.game; view: part.view }
    // On the right, where "Next" or "Viewing loot" was just now, is "Plug-in": a second tap leaves nothing behind and dismantles nothing
    function scrap() { game.act({ type: "tour.zerlegen", id: row.id }) }
    Key {
        objectName: "beute.zerlegen"; visible: part.row !== null; x: 308; y: 1708; width: 296; height: 116; size: 34; text: "Zerlegen"; sub: "gibt Rohstoffe"
        onClicked: if (Look.rank(part.row) < 2) part.scrap(); else part.game.confirm({ title: Kern.quoted(part.row.title) + " zerlegen?", text: "Du erhältst " + part.row.salvage + ". Das Stück ist danach weg.", yes: "Zerlegen", no: "Behalten", danger: true }, () => part.scrap())
    }
    Key { objectName: "beute.nehmen"; visible: part.row !== null; x: 924; y: 1708; width: 600; height: 116; kind: "main"; size: 40; text: "Einstecken"; onClicked: part.game.act({ type: "tour.nehmen", ids: [part.row.id] }) }
    Key { objectName: "beute.alles"; visible: part.loot.items.length > 1 && !part.view.bag.over; x: 616; y: 1708; width: 296; height: 116; size: 34; text: "Alles nehmen"; sub: part.loot.all.over ? "wird zu schwer" : ""; onClicked: part.game.act({ type: "tour.nehmen", alles: true }) }
    Key { objectName: "beute.ordnen"; visible: part.view.bag.over; x: part.row === null ? 0 : 616; y: 1708; width: part.row === null ? 440 : 296; height: 116; size: 32; sign: part.row === null ? "rucksack" : ""; text: "Rucksack ordnen"; onClicked: part.game.go("ausruestung", {}) }
    Key {
        objectName: "tour.weiter"; x: part.row === null && part.view.bag.over ? 460 : 0; y: 1708; width: part.row === null ? 1524 - x : 296; height: 116; kind: part.row === null ? "main" : "plain"; size: 38
        text: part.view.go.text; sub: part.row !== null ? "Rest bleibt liegen" : ""; reason: "Zu schwer beladen"; enabled: part.view.go.can
        onClicked: {
            const left = part.loot.items.filter(one => Look.rank(one) >= 3)
            if (left.length) part.game.confirm({ title: "Wirklich liegen lassen?", text: left.map(one => Kern.quoted(one.title)).join(" und ") + (left.length > 1 ? " sind" : " ist") + " danach weg.", yes: "Liegen lassen", no: "Noch einmal ansehen", danger: true }, () => part.game.act(part.view.go.action))
            else part.game.act(part.view.go.action)
        }
    }
}

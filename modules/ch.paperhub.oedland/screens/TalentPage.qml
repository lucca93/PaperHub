import QtQuick
import PaperHub 1.5
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/held.mjs" as Held

// Talents: seven trees as drawn plans, plus mastery after the last level
Frame {
    id: page
    property var args: ({})
    readonly property bool master: hero !== null && hero.mastery.length > 0
    property string tree: args.tree || ""
    property string picked: args.picked || ""
    readonly property var hero: life ? Held.heroView(life) : null
    readonly property var view: life ? Held.treeView(life, tree === "meister" ? "" : tree !== "" ? tree : favourite()) : null
    readonly property bool summit: tree === "meister"
    readonly property var one: view && !summit ? view.talents.filter(each => each.id === picked)[0] || view.talents.filter(each => each.state === "offen")[0] || view.talents[0] : null
    readonly property var way: hero && summit ? hero.mastery.filter(each => each.id === picked)[0] || hero.mastery[0] : null
    title: "Talente"
    tab: "charakter"
    backText: "Zurück"
    objectName: "talente"

    // Numbers of a direction. The same protection against all five damage types becomes one entry
    function gains(lines) {
        const shield = lines.filter(one => one.text.indexOf(" Schutz vor ") > 0), rest = lines.filter(one => shield.length < 4 || shield.indexOf(one) < 0).map(one => one.text)
        if (shield.length > 3) rest.push(shield[0].text.split(" Schutz vor ")[0] + " Schutz vor jedem Schaden")
        return I18n.isEnglish ? rest.map(text => I18n.tr(text)).join(", ") : Look.brief(rest.join(", "))
    }

    // The tree with the most points first
    function favourite() {
        let best = null
        for (const each of Held.heroView(life).trees) if (!best || each.points > best.points) best = each
        return best ? best.id : ""
    }
    function turn(id) { tree = id; picked = ""; game.remember({ tree: tree }); game.renew() }

    // ---- Trees
    Row {
        id: heads
        spacing: 12
        readonly property var list: (page.view ? page.view.trees.map(each => ({ id: each.id, name: each.name, points: each.points, sign: "baum-" + each.id })) : []).concat(page.master ? [{ id: "meister", name: "Meister", points: page.hero.masteryPoints, sign: "stufe" }] : [])
        Repeater {
            model: heads.list
            Rectangle {
                id: head
                required property var modelData
                readonly property bool on: page.summit ? modelData.id === "meister" : page.view && page.view.id === modelData.id
                objectName: "talente.baum." + modelData.id
                width: Math.floor((1524 - 12 * (heads.list.length - 1)) / heads.list.length); height: 168
                color: on ? Look.C.steel : press.pressed ? Look.C.dim : Look.C.card
                border.width: 4; border.color: Look.C.ink
                Sign { x: 14; y: 14; size: 84; name: head.modelData.sign; light: head.on }
                Txt { anchors.right: parent.right; anchors.rightMargin: 16; y: 16; role: "head"; size: 58; text: I18n.tr(head.modelData.points); color: head.on ? Look.C.card : head.modelData.points ? Look.C.ink : Look.C.line }
                Txt { x: 6; y: 112; width: parent.width - 12; horizontalAlignment: Text.AlignHCenter; role: "strong"; size: 28; text: I18n.tr(head.modelData.name); color: head.on ? Look.C.card : Look.C.ink; wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28 }
                MouseArea { id: press; anchors.fill: parent; onClicked: page.turn(head.modelData.id) }
            }
        }
    }
    Txt { y: 184; width: parent.width - 420; height: 60; verticalAlignment: Text.AlignVCenter; role: "quote"; size: 38; text: I18n.tr(page.summit ? "Nach der letzten Stufe gibt jede volle Leiste einen Meisterpunkt." : page.view ? page.view.text : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
    Txt {
        anchors.right: parent.right; y: 184; height: 60; verticalAlignment: Text.AlignVCenter; role: "strong"; color: Look.C.rust
        text: I18n.tr(!page.hero ? "" : page.summit ? page.hero.masteryPoints + " frei" : page.view.free === 1 ? "1 Punkt frei" : page.view.free + " Punkte frei")
    }

    // ---- The plan: five rows, three columns. Lines run behind the labels
    Item {
        id: plan
        visible: !page.summit
        y: 256; width: 1000; height: 1430
        readonly property int wide: 280
        readonly property int tall: 206
        readonly property int stepX: 306
        readonly property int stepY: 288
        readonly property int left0: 96
        function px(col) { return left0 + col * stepX }
        function py(row) { return row * stepY + 26 }
        function named(id) { return page.view.talents.filter(each => each.id === id)[0] }
        // A connection as horizontal and vertical pieces. If it skips a row, it runs next to the column
        readonly property var wires: {
            const out = []
            if (!page.view) return out
            for (const link of page.view.links) {
                const a = named(link.from), b = named(link.to), ax = px(a.col) + wide / 2, bx = px(b.col) + wide / 2, ay = py(a.row) + tall, by = py(b.row)
                if (b.row - a.row > 1) {
                    const side = px(b.col) + wide + 13
                    out.push({ x: ax + 90, y: ay, w: 6, h: 24, on: link.on }, { x: Math.min(ax + 90, side), y: ay + 20, w: Math.abs(side - ax - 90) + 6, h: 6, on: link.on }, { x: side, y: ay + 20, w: 6, h: by - ay - 40, on: link.on }, { x: Math.min(bx + 90, side), y: by - 24, w: Math.abs(side - bx - 90) + 6, h: 6, on: link.on }, { x: bx + 90, y: by - 24, w: 6, h: 24, on: link.on })
                } else {
                    const mid = Math.round((ay + by) / 2)
                    out.push({ x: ax - 3, y: ay, w: 6, h: mid - ay + 3, on: link.on }, { x: Math.min(ax, bx) - 3, y: mid - 3, w: Math.abs(ax - bx) + 6, h: 6, on: link.on }, { x: bx - 3, y: mid - 3, w: 6, h: by - mid + 3, on: link.on })
                }
            }
            return out
        }
        // Rows with their threshold
        Repeater {
            model: page.view ? page.view.rows : []
            Item {
                id: shelf
                required property var modelData
                y: plan.py(modelData.row) - 14; width: 1000; height: plan.tall + 28
                Rectangle { anchors.fill: parent; color: shelf.modelData.open ? Look.C.card : "transparent"; border.width: 2; border.color: shelf.modelData.open ? Look.C.line : Look.C.dim }
                Sign { visible: !shelf.modelData.open; x: 14; y: 44; size: 56; name: "schloss" }
                Txt { x: 0; y: shelf.modelData.open ? 72 : 108; width: 84; horizontalAlignment: Text.AlignHCenter; role: "head"; size: 32; lineHeight: 0.9; color: Look.C.soft; text: I18n.tr(shelf.modelData.need ? "ab\n" + shelf.modelData.need : "") }
            }
        }
        Repeater { model: plan.wires; Rectangle { required property var modelData; x: modelData.x; y: modelData.y; width: modelData.w; height: modelData.h; color: modelData.on ? Look.C.rust : Look.C.line } }
        Repeater {
            model: page.view ? page.view.talents : []
            Rectangle {
                id: node
                required property var modelData
                readonly property bool on: page.one && page.one.id === modelData.id
                readonly property bool full: modelData.state === "voll"
                readonly property bool shut: modelData.state === "zu"
                readonly property color front: full ? Look.C.card : shut ? Look.C.soft : Look.C.ink
                objectName: "talente.talent." + modelData.id
                x: plan.px(modelData.col); y: plan.py(modelData.row); width: plan.wide; height: plan.tall
                color: full ? Look.C.steel : modelData.rank > 0 ? "#F3DDB0" : shut ? Look.C.page : Look.C.card
                border.width: on ? 10 : modelData.state === "offen" ? 6 : 3; border.color: on ? Look.C.ochre : modelData.state === "offen" ? Look.C.rust : shut ? Look.C.line : Look.C.ink
                Rectangle { visible: node.modelData.key; anchors.fill: parent; anchors.margins: 14; color: "transparent"; border.width: 2; border.color: node.front }
                Sign { visible: node.modelData.ability !== null; anchors.horizontalCenter: parent.horizontalCenter; y: 16; size: 62; name: node.modelData.ability ? "kann-" + node.modelData.ability.id : ""; light: node.full; opacity: node.shut ? 0.55 : 1 }
                Txt { x: 14; y: node.modelData.ability ? 78 : 24; width: parent.width - 28; height: node.modelData.ability ? 80 : 126; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; role: "strong"; size: node.modelData.ability ? 28 : 34; lineHeight: 0.88; text: I18n.tr(node.modelData.name); color: node.front; maximumLineCount: 2; elide: Text.ElideRight }
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter; y: parent.height - 44; spacing: 10
                    Repeater { model: node.modelData.max; Rectangle { required property int index; width: 26; height: 26; radius: 13; border.width: 4; border.color: node.front; color: index < node.modelData.rank ? node.front : "transparent" } }
                }
                MouseArea { anchors.fill: parent; onClicked: page.picked = node.modelData.id }
            }
        }
    }

    // ---- The chosen talent
    Panel {
        visible: page.one !== null
        x: 1020; y: 268; width: 504; height: 1402; pad: 22
        title: page.one ? page.one.max > 1 ? "Rang " + page.one.rank + " von " + page.one.max : page.one.rank ? "Gelernt" : "Nicht gelernt" : ""
        note: page.one && page.one.key ? "Schlussstein" : page.one && page.one.gift ? "Mitgebracht" : ""
        Column {
            width: parent.width; spacing: 16
            Txt { width: parent.width; role: "head"; text: I18n.tr(page.one ? page.one.name : "") }
            Txt { width: parent.width; role: "quote"; size: 36; color: Look.C.soft; text: I18n.tr(page.one ? page.one.text : "") }
            Txt { visible: page.one !== null && page.one.now.length > 0; width: parent.width; role: "label"; text: I18n.tr("Jetzt") }
            Repeater { model: page.one ? page.one.now : []; Txt { required property var modelData; width: 460; size: 31; text: I18n.tr(modelData.text); color: modelData.good ? Look.C.ink : Look.C.bad } }
            Txt { visible: page.one !== null && page.one.next.length > 0; width: parent.width; role: "label"; color: Look.C.good; text: I18n.tr(page.one && page.one.rank ? "▲ Nächster Rang" : "▲ Gelernt bringt es") }
            Repeater { model: page.one ? page.one.next : []; Txt { required property var modelData; width: 460; size: 31; text: I18n.tr(modelData.text); color: modelData.good ? Look.C.good : Look.C.bad } }
            Txt { visible: page.one !== null && page.one.ability !== null; width: parent.width; size: 30; color: Look.C.tone; text: I18n.tr(page.one && page.one.ability ? page.one.ability.name + ": " + page.one.ability.text : "") }
            Txt { visible: page.one !== null && page.one.needs.length > 0; width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr(page.one && page.view ? "Baut auf " + page.one.needs.map(id => "«" + page.view.talents.filter(each => each.id === id)[0].name + "»").join(" und ") : "") }
        }
    }

    // ---- Mastery
    Column {
        visible: page.summit
        y: 268; width: parent.width; spacing: 12
        Repeater {
            model: page.summit && page.hero ? page.hero.mastery : []
            Rectangle {
                id: way
                required property var modelData
                readonly property bool on: page.way && page.way.id === modelData.id
                objectName: "talente.meister." + modelData.id
                width: 1524; height: 150; color: tap.pressed ? Look.C.dim : Look.C.card; border.width: on ? 8 : 3; border.color: on ? Look.C.ochre : Look.C.ink
                Txt { x: 28; width: 130; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "big"; size: 72; text: I18n.tr(way.modelData.n) }
                Column {
                    x: 160; width: 560; anchors.verticalCenter: parent.verticalCenter
                    Txt { width: parent.width; role: "strong"; text: I18n.tr(way.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Txt { width: parent.width; size: 30; lineHeight: 0.9; color: Look.C.soft; text: I18n.tr(way.modelData.text); maximumLineCount: 2; elide: Text.ElideRight }
                }
                Txt { x: 740; width: 370; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "small"; lineHeight: 0.88; text: way.modelData.lines.length ? I18n.format("Bisher: %1", [page.gains(way.modelData.lines)]) : I18n.tr("Bisher noch nichts"); maximumLineCount: 4; elide: Text.ElideRight }
                Txt { x: 1126; width: 384; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "small"; lineHeight: 0.88; color: Look.C.good; text: "▲ " + page.gains(way.modelData.next); maximumLineCount: 4; elide: Text.ElideRight }
                MouseArea { id: tap; anchors.fill: parent; onClicked: page.picked = way.modelData.id }
            }
        }
    }

    // ---- Footer
    // Why the chosen talent is not possible yet, otherwise the hint about relearning
    Txt { objectName: "talente.grund"; readonly property string why: page.one && !page.one.can && page.one.state !== "voll" ? page.one.reason : ""; visible: !page.summit && page.hero !== null && (why !== "" || page.hero.respec !== null); y: page.space.height - 116; width: 780; height: 116; verticalAlignment: Text.AlignVCenter; size: why !== "" ? 31 : 28; color: why !== "" ? Look.C.ink : Look.C.soft; text: I18n.tr(why !== "" ? why + (why.slice(-1) === "." ? "" : ".") + " Die Zahl am Rand sagt, ab wie vielen Punkten im Baum eine Reihe aufgeht." : "Verlernt? In der Krankenstation wird ein ganzer Kopf neu sortiert, gegen Marken und drei Tage Fieber.") }
    Key {
        objectName: "talente.lernen"; visible: !page.summit; x: parent.width - 700; y: page.space.height - 116; width: 700; height: 116; kind: "main"
        text: page.one && page.one.state === "voll" ? "Voll ausgebildet" : page.one && page.one.rank ? "Vertiefen" : "Lernen"; sub: "1 Talentpunkt"
        enabled: page.one !== null && page.one.can; reason: !page.one ? "" : page.one.state === "voll" ? "Alle Ränge gelernt" : page.one.reason
        onClicked: { const id = page.one.id; if (page.game.act({ type: "held.talent", id: id })) page.picked = id }
    }
    Key {
        objectName: "talente.meister"; visible: page.summit; x: parent.width - 700; y: page.space.height - 116; width: 700; height: 116; kind: "main"
        text: "Vertiefen"; sub: "1 Meisterpunkt"; enabled: page.way !== null && page.way.can; reason: "Kein Punkt übrig"
        onClicked: { const id = page.way.id; if (page.game.act({ type: "held.meisterschaft", id: id })) page.picked = id }
    }
}

import QtQuick
import PaperHub 1.4
import "look.mjs" as Look
import "../rules/inventar.mjs" as Inv
import "../rules/data/ausruestung.mjs" as Gear

// A location: scene, text, who is there, what came out, answers with prospects and consequences. At the trader also the goods.
Item {
    id: part
    property var page
    property var view
    readonly property var game: page.game
    readonly property var spot: view.spot
    readonly property bool shop: spot.wares.length > 0 && spot.open
    readonly property bool tight: spot.options.length > 3
    readonly property int big: spot.foes.length > 3 || spot.result !== null ? 96 : 140        // image per opponent
    // view goods as if they were already in the backpack: same rows, same comparison
    readonly property var goods: {
        const by = {}
        if (!shop) return by
        const items = spot.wares.filter(one => one.item).map(one => one.item), life = page.life
        for (const row of Inv.listView(Object.assign({}, life, { trip: Object.assign({}, life.trip, { items: items }) }), {}).rows) by[row.id] = row
        return by
    }
    function choose(one) {
        if (!shop) { game.act(one.action); return }
        const ware = spot.wares[one.at]
        game.confirm({ title: one.text + " kaufen?", text: "Das kostet " + ware.price + " Marken. Einen Rückweg gibt es bei fahrenden Händlern nicht.", yes: "Kaufen", no: "Doch nicht" }, () => game.act(one.action))
    }

    Rectangle {
        id: scene
        width: 1524; height: part.shop ? 440 : 719; color: Look.C.dim; border.width: 4; border.color: Look.C.ink; clip: true
        Image { anchors.fill: parent; anchors.margins: 4; source: Look.art(part.page.picture(part.view) + ".png"); fillMode: Image.PreserveAspectCrop; smooth: true }
        Rectangle {
            x: 24; anchors.bottom: parent.bottom; anchors.bottomMargin: 24; width: name.implicitWidth + 128; height: 92; color: Look.C.card; border.width: 4; border.color: Look.C.ink
            Sign { x: 16; y: 14; size: 64; name: "ort-" + part.spot.kind }
            Txt { id: name; x: 96; height: parent.height; verticalAlignment: Text.AlignVCenter; role: "head"; size: 46; text: I18n.tr(part.spot.title); wrapMode: Text.NoWrap }
        }
    }

    Column {
        y: scene.height + 14; width: 1524; spacing: 14
        Txt { width: parent.width; height: Math.min(implicitHeight, part.shop ? 160 : 250); role: "story"; size: 40; text: I18n.tr(part.spot.text); elide: Text.ElideRight }
        Flow {
            visible: part.spot.foes.length > 0
            width: parent.width; spacing: 12
            Repeater {
                model: part.spot.foes
                Row {
                    id: foe
                    required property var modelData
                    spacing: 14
                    Rectangle { width: part.big; height: part.big; color: Look.C.card; border.width: 3; border.color: Look.C.ink; Image { anchors.fill: parent; anchors.margins: 4; source: Look.art("gegner/k/" + foe.modelData.id + ".png"); fillMode: Image.PreserveAspectFit; smooth: true } }
                    Txt { width: Math.min((part.spot.foes.length > 2 ? 490 : 740) - part.big, implicitWidth); height: part.big; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 32; text: I18n.tr(foe.modelData.text) }
                }
            }
        }
        Txt { visible: part.spot.goal !== ""; width: parent.width; role: "strong"; text: I18n.tr(part.spot.goal) }

        // what happened
        Rectangle {
            visible: part.spot.result !== null
            width: parent.width; height: found.height + 40; color: Look.C.card; border.width: 4; border.color: part.spot.result && !part.spot.result.good ? Look.C.bad : Look.C.good
            Sign { x: 20; y: 20; size: 64; name: part.spot.result && !part.spot.result.good ? "warnung" : "haken" }
            Column {
                id: found
                x: 104; y: 20; width: parent.width - 128; spacing: 8
                Txt { width: parent.width; role: "story"; size: 38; text: I18n.tr(part.spot.result ? part.spot.result.text : "") }
                Txt { visible: text !== ""; width: parent.width; role: "strong"; size: 34; text: I18n.tr(part.spot.result ? part.spot.result.lines.join(" · ") : "") }
                Txt { visible: text !== ""; width: parent.width; role: "quote"; size: 34; color: Look.C.soft; text: I18n.tr(part.spot.result && part.spot.result.note ? "Notiz «" + part.spot.result.note.title + "»: im Journal nachzulesen." : "") }
            }
        }

        // answers
        Grid {
            columns: part.tight ? 2 : 1; columnSpacing: 12; rowSpacing: 12
            Repeater {
                model: part.spot.options
                Rectangle {
                    id: answer
                    required property var modelData
                    readonly property var ware: part.shop ? part.spot.wares[modelData.at] : null
                    readonly property var row: ware && ware.item ? part.goods[ware.item.id] : null
                    readonly property string facts: [modelData.needs, modelData.cost.length ? "Kostet " + modelData.cost.join(", ") : ""].filter(one => one !== "").join(". ")
                    readonly property int edge: ware ? 186 : 24
                    objectName: "tour.wahl." + modelData.id
                    width: part.tight ? 756 : 1524; height: ware ? 190 : Math.max(part.tight ? 196 : 128, words.implicitHeight + 34, odds.visible ? odds.implicitHeight + 24 : 0)
                    color: press.pressed && modelData.can ? "#F6DDB8" : modelData.can ? Look.C.card : "transparent"; border.width: modelData.can ? 5 : 2; border.color: modelData.can ? Look.C.ink : Look.C.line
                    Thing { visible: answer.row !== null; x: 16; y: 16; width: 154; height: 158; view: answer.row; onClicked: if (answer.modelData.can) part.choose(answer.modelData) }
                    Image { visible: answer.ware !== null && !answer.row; x: 16; y: 16; width: 154; height: 158; source: answer.ware && answer.ware.use ? Look.art("dinge/" + answer.ware.use + ".png") : ""; fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
                    Column {
                        id: words
                        x: answer.edge; width: parent.width - x - 24 - (odds.visible ? odds.width + 20 : 0); anchors.verticalCenter: parent.verticalCenter; spacing: 2
                        Txt { width: parent.width; role: "strong"; size: 36; color: answer.modelData.can ? Look.C.ink : Look.C.soft; text: I18n.tr(answer.modelData.text); maximumLineCount: 2; elide: Text.ElideRight }
                        Txt { visible: text !== ""; width: parent.width; size: 29; color: Look.C.soft; text: I18n.tr(answer.row ? Look.tie(answer.row.text) + (answer.row.against !== "" ? answer.row.better > 0 ? ". Besser als getragen" : answer.row.better < 0 ? ". Schwächer als getragen" : ". Etwa wie getragen" : "") : answer.ware && answer.ware.use ? Gear.use(answer.ware.use).text : answer.modelData.outcome); maximumLineCount: answer.ware ? 2 : 3; elide: Text.ElideRight }
                        Txt { visible: text !== ""; width: parent.width; role: "strong"; size: 29; color: answer.modelData.can ? Look.C.ink : Look.C.bad; text: I18n.tr(!answer.modelData.can ? answer.modelData.reason : answer.facts); maximumLineCount: 2; elide: Text.ElideRight }
                    }
                    Column {
                        id: odds
                        visible: answer.modelData.chance !== null
                        anchors { right: parent.right; rightMargin: 24; verticalCenter: parent.verticalCenter }
                        width: part.tight ? 170 : 470
                        Txt { width: parent.width; horizontalAlignment: Text.AlignRight; role: "head"; size: 48; text: I18n.tr(answer.modelData.chance !== null ? answer.modelData.chance + " %" : "") }
                        Txt { width: parent.width; horizontalAlignment: Text.AlignRight; size: 28; color: Look.C.soft; text: I18n.tr(Look.tie(answer.modelData.why)); visible: !part.tight && text !== ""; maximumLineCount: 3; elide: Text.ElideRight }
                    }
                    MouseArea { id: press; objectName: "tap"; anchors.fill: parent; enabled: answer.modelData.can; onClicked: part.choose(answer.modelData) }
                }
            }
        }
    }

    TripStatus { objectName: "tour.zustand"; y: 1576; game: part.game; view: part.view }
    Key { objectName: "tour.umkehren"; y: 1708; width: 440; height: 116; sign: "zurueck"; text: part.view.back.text; reason: part.view.back.reason; enabled: part.view.back.can; onClicked: part.page.turnBack() }
    Key { objectName: "tour.weiter"; x: 924; y: 1708; width: 600; height: 116; kind: part.spot.open ? "plain" : "main"; size: 40; text: part.spot.leave.text; reason: part.spot.leave.reason; enabled: part.spot.leave.can; onClicked: part.game.act(part.spot.leave.action) }
}

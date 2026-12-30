import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../parts/basisbild.mjs" as Plan
import "../rules/basis.mjs" as Base
import "../rules/missionen.mjs" as Quests
import "../rules/kern.mjs" as Kern

// Post 9: cross-section through the base with nine rooms, below it the story and what is worthwhile right now
Frame {
    id: page
    property var args: ({})
    readonly property var view: life ? Base.baseView(life) : null
    readonly property var story: life ? Quests.storyView(life) : null
    readonly property int waiting: life ? life.quests.active.filter(one => one.state === "fertig").length : 0
    readonly property var guests: view ? view.traders.filter(one => one.here) : []
    readonly property int faces: guests.length > 5 ? 4 : guests.length
    // Whoever starts anew is told where the game rules are until the page has been open once
    readonly property bool greet: life !== null && life.day <= 3 && !game.pref("regeln")
    readonly property bool idle: view !== null && view.next.slice(0, 3).some(one => one.kind === "forschung")
    readonly property string latest: life && life.news.length ? life.news[life.news.length - 1].text : ""
    title: "Posten 9"
    tab: "basis"
    objectName: "basis"

    // go from nextSteps: { page, room?, duty?, trader? }
    function follow(go) { game.go(go.page, go.page === "raum" ? { id: go.room, duty: go.duty || "" } : go.page === "haendler" ? { id: go.trader } : {}) }

    Item {
        x: -8; width: 1540; height: 1160
        Image { anchors.fill: parent; source: Look.art("basis/grund.png") }
        Repeater {
            model: page.view ? page.view.rooms : []
            Item {
                id: room
                required property var modelData
                readonly property var at: Plan.ROOMS_AT[modelData.id]
                objectName: "basis.raum." + modelData.id
                x: at.box[0]; y: at.box[1]; width: at.box[2]; height: at.box[3]
                Image { visible: room.modelData.art !== ""; x: room.at.art[0] - room.x; y: room.at.art[1] - room.y; source: room.modelData.art !== "" ? Look.art(room.modelData.art) : "" }
                Rectangle { visible: press.pressed; anchors.fill: parent; color: "transparent"; border.width: 8; border.color: Look.C.ochre }
                // Label with name and level
                Rectangle {
                    x: 8; y: parent.height - height - 8; width: Math.max(label.implicitWidth, 124) + 24; height: 64; color: Look.C.card; border.width: 3; border.color: Look.C.ink
                    Txt { id: label; x: 12; y: 1; height: 38; role: "strong"; size: 28; text: I18n.tr(room.modelData.name); wrapMode: Text.NoWrap }
                    Row {
                        x: 12; y: 43; spacing: 6
                        Repeater { model: room.modelData.max; Rectangle { required property int index; width: 20; height: 12; color: index < room.modelData.stage ? Look.C.steel : "transparent"; border.width: 2; border.color: Look.C.ink } }
                    }
                }
                // Upgrade possible
                Rectangle { visible: room.modelData.state === "bereit"; anchors { right: parent.right; top: parent.top; margins: 8 } width: 68; height: 68; radius: 34; color: Look.C.ochre; border.width: 4; border.color: Look.C.ink; Sign { anchors.centerIn: parent; size: 46; name: "hoch" } }
                MouseArea { id: press; anchors.fill: parent; onClicked: page.game.go("raum", { id: room.modelData.id }) }
            }
        }
    }

    // The story
    Rectangle {
        id: tale
        objectName: "basis.geschichte"
        y: 1176; width: 744; height: 352; color: press.pressed ? Look.C.dim : Look.C.card; border.width: 4; border.color: page.story && page.story.ready ? Look.C.rust : Look.C.ink
        Rectangle { width: parent.width; height: 52; color: Look.C.steel; Txt { x: 20; width: parent.width - 40; height: 52; verticalAlignment: Text.AlignVCenter; role: "label"; color: Look.C.card; text: I18n.tr(page.story && page.story.chapter ? page.story.chapter.title : "Nach dem Ende"); wrapMode: Text.NoWrap; elide: Text.ElideRight } }
        Portrait { x: 20; y: 72; width: 150; height: 150; small: true; face: page.story && page.story.who ? page.story.who.id : page.life ? page.life.hero.face : "" }
        Txt { x: 190; y: 62; width: 534; height: 50; role: "head"; size: 38; text: I18n.tr(page.story ? page.story.title : ""); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
        Txt { x: 190; y: 114; width: 534; height: 122; size: 30; lineHeight: 0.92; role: page.waiting > 0 ? "strong" : "body"; color: page.waiting > 0 ? Look.C.rust : Look.C.ink; text: I18n.tr(!page.story ? "" : page.waiting > 0 ? (page.waiting === 1 ? "Ein Auftrag ist fertig. Der Lohn wartet" : page.waiting + " Aufträge sind fertig. Der Lohn wartet") + " im Journal." : page.story.over ? page.story.text[0] : page.story.ready ? (page.story.choice ? "Eine Entscheidung wartet auf dich." : "Erledigt. Hol dir den Abschluss.") : page.story.hint); maximumLineCount: 3; elide: Text.ElideRight }
        Goals { x: 20; y: 238; width: 704; most: 2; rows: page.story && page.story.goals.length > 1 ? 1 : 2; size: 29; goals: page.story && !page.story.over ? page.story.goals : [] }
        MouseArea { id: press; anchors.fill: parent; onClicked: page.game.go(page.story && !page.story.over && page.waiting === 0 ? "szene" : "journal", page.waiting > 0 ? { part: "auftraege" } : {}) }
    }

    // What is worthwhile
    Column {
        x: 764; y: 1176; width: 760; spacing: 12
        Repeater {
            model: page.view ? page.view.next.slice(0, 3) : []
            Rectangle {
                id: tip
                required property var modelData
                required property int index
                width: 760; height: 142; color: tap.pressed ? Look.C.dim : Look.C.card; border.width: 3; border.color: Look.C.ink
                Rectangle { x: 3; y: 3; width: 12; height: parent.height - 6; color: tip.modelData.ready ? Look.C.ochre : Look.C.dim }
                Txt { x: 32; y: 10; width: (doit.visible ? 520 : 710); height: 46; role: "strong"; size: 32; text: I18n.tr(tip.modelData.title); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
                Txt { x: 32; y: 56; width: (doit.visible ? 520 : 710); height: 82; verticalAlignment: Text.AlignTop; size: 28; color: Look.C.soft; text: I18n.tr(Look.tie(tip.modelData.text)); maximumLineCount: 2; elide: Text.ElideRight }
                MouseArea { id: tap; objectName: "basis.tipp." + tip.index; anchors.fill: parent; onClicked: page.follow(tip.modelData.go) }
                Key { id: doit; objectName: "basis.tun." + tip.index; visible: tip.modelData.action !== null; anchors { right: parent.right; rightMargin: 8; verticalCenter: parent.verticalCenter } width: 184; height: 96; size: 30; text: "Machen"; onClicked: page.game.act(tip.modelData.action) }
            }
        }
    }

    // Visit, latest message and operations
    Key { objectName: "basis.regeln"; visible: page.greet; x: visitors.width + (visitors.width ? 20 : 0); y: 1562; width: 744 - x; height: 130; size: 32; sign: "hilfe"; text: "Spielregeln"; sub: "zuerst lesen"; onClicked: page.game.go("hilfe", {}) }
    Txt { visible: page.guests.length > 0; y: 1530; width: 744; height: 36; size: 28; color: Look.C.soft; text: I18n.tr("Heute hier"); wrapMode: Text.NoWrap }
    Txt { readonly property int from: visitors.width + 20; visible: width > 280 && !page.greet; x: from; y: 1540; width: 744 - from; height: 164; role: "quote"; size: 34; color: Look.C.soft; text: I18n.tr(page.latest); elide: Text.ElideRight; fontSizeMode: Text.Fit; minimumPixelSize: 28 }
    Row {
        id: visitors
        y: 1564; spacing: 12
        Repeater {
            model: page.guests.slice(0, page.faces)
            Item {
                id: guest
                required property var modelData
                objectName: "basis.gast." + modelData.id
                width: 139; height: 140
                Portrait { x: 18; width: 104; height: 104; small: true; face: "n_" + guest.modelData.id }
                Txt { y: 104; width: 139; height: 38; horizontalAlignment: Text.AlignHCenter; role: "strong"; size: 28; text: I18n.tr(guest.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                MouseArea { anchors.fill: parent; onClicked: page.game.go("haendler", { id: guest.modelData.id }) }
            }
        }
        Key { objectName: "basis.gaeste"; visible: page.faces < page.guests.length; width: 139; height: 140; size: 32; text: "+" + (page.guests.length - page.faces); sub: "weitere"; onClicked: page.game.go("raum", { id: "handel" }) }
    }
    Column {
        x: 764; y: 1634; width: 760
        Txt { width: parent.width; height: 38; size: 28; text: I18n.tr(page.view ? page.view.store.text + " im Lager · " + (page.view.power.made ? page.view.power.text : "kein Strom") : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
        Txt { width: parent.width; height: 38; size: 28; text: I18n.tr(!page.view ? "" : page.view.research.text !== "" ? "Forschung: " + page.view.research.text : page.view.research.idle && !page.idle ? "Forschung: nichts in Arbeit" : page.view.day.length ? "Je Tag: " + page.view.day.slice(0, page.view.day.length > 4 ? 3 : 4).join(", ") + (page.view.day.length > 4 ? " und " + (page.view.day.length - 3) + " weitere" : "") : ""); wrapMode: Text.NoWrap; elide: Text.ElideRight }
    }

    Key {
        objectName: "basis.ruhen"; y: 1716; width: 440; size: 34; sign: "leben"; text: "Ausruhen"
        sub: page.view ? (page.view.rest.hp ? "+" + page.view.rest.hp + " Leben · " : page.view.rest.rad ? "−" + Kern.comma(page.view.rest.rad) + " Strahlung · " : "") + page.view.rest.cost + " Eintopf" : ""; enabled: page.view !== null && page.view.rest.can; reason: !page.view ? "" : !page.view.rest.hp && !page.view.rest.rad ? "Wach, satt und ganz" : page.view.rest.have < page.view.rest.cost ? "Eintopf " + page.view.rest.have + ", nötig " + page.view.rest.cost : page.view.rest.reason
        onClicked: page.game.act(page.view.rest.action)
    }
    Key { objectName: "basis.staende"; x: 456; y: 1716; width: 292; size: 32; sign: "speichern"; text: "Spielstände"; onClicked: page.game.go("staende", {}) }
    Key { objectName: "basis.karte"; x: 764; y: 1716; width: 760; kind: "main"; sign: "karte"; text: "Zur Karte"; onClicked: page.game.go("karte", {}) }
}

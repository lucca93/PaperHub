import QtQuick
import PaperHub 1.4
import "look.mjs" as Look
import "ziel.mjs" as Aim
import "../rules/kern.mjs" as Kern

// on the way between two locations: route map, where to next, how you are doing
Item {
    id: part
    property var page
    property var view
    readonly property var game: page.game
    readonly property var seen: map.picked
    readonly property var aim: view.mission && view.mission.id === "haupt" ? null : Aim.storyHere(page.life, view.region.id)      // what the main story wants here
    readonly property bool told: aim !== null && !view.mission && !view.special
    onViewChanged: map.picked = null

    function briefing() {
        const lead = view.mission ? view.mission.text
            : view.special ? view.special.reward
            : told ? "" : "Ohne Auftrag. Am Ende des Wegs wartet, wer oder was das Gebiet beherrscht."
        return [lead, aim ? aim.text : "", view.stageName + ", Gegner um Stufe " + view.lv + "."]
            .filter(Boolean).map(text => I18n.tr(text)).join(" ")
    }

    function conditions() {
        if (view.rules.length) return view.rules.map(one => I18n.tr(one.name)).join(", ") + "."
        return I18n.tr(view.danger.name) + ": " + I18n.tr(view.danger.eased || view.danger.rule)
    }

    // where and what for
    Rectangle {
        width: 1524; height: 212; color: Look.C.card; border.width: 4; border.color: Look.C.ink
        Image { x: 4; y: 4; width: 316; height: 204; source: Look.art(part.view.region.art + ".png"); fillMode: Image.PreserveAspectCrop; smooth: true; sourceSize: Qt.size(width, height) }
        Rectangle { x: 320; width: 4; height: parent.height; color: Look.C.ink }
        Sign { x: 344; y: 20; size: 64; name: part.told ? "auftrag-haupt" : part.view.mission ? part.view.mission.id === "haupt" ? "auftrag-haupt" : "journal" : part.view.special ? "fahne" : "karte" }
        Column {
            x: 424; y: 14; width: 1080; spacing: 2
            Txt { width: parent.width; role: "strong"; size: 36; text: I18n.tr(part.view.mission ? part.view.mission.title : part.view.special ? part.view.special.name : part.told ? part.aim.title : "Freie Expedition"); wrapMode: Text.NoWrap; elide: Text.ElideRight }
            Txt { width: parent.width; size: 30; text: part.briefing(); maximumLineCount: 2; elide: Text.ElideRight }
            Txt { width: parent.width; size: 30; color: Look.C.soft; text: part.conditions(); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
        }
    }

    WayMap { id: map; objectName: "tour.karte"; y: 228; width: 1524; height: 594; map: part.view.map }
    Txt {
        y: 830; width: 1524; height: 48; verticalAlignment: Text.AlignVCenter; size: 31; wrapMode: Text.NoWrap; elide: Text.ElideRight; color: part.seen ? Look.C.ink : Look.C.soft
        text: part.seen
            ? I18n.tr(part.seen.name) + (part.seen.place !== "" && part.seen.place !== part.seen.name ? ", " + I18n.tr(part.seen.place) : "") + ": " + I18n.tr(part.seen.text)
            : I18n.tr("Noch " + Kern.plural(part.view.left, "Etappe", "Etappen") + " bis zum Ziel. Ein Tipp auf ein Zeichen sagt, was dort wartet.")
    }

    // where to next
    Row {
        y: 888; spacing: 14
        Repeater {
            model: part.view.next
            Rectangle {
                id: goal
                required property var modelData
                objectName: "tour.weg." + modelData.to
                width: Math.floor((1524 - (part.view.next.length - 1) * 14) / part.view.next.length); height: 272
                color: press.pressed && modelData.can ? "#F6DDB8" : Look.C.card; border.width: modelData.can ? 6 : 2; border.color: modelData.can ? Look.C.ink : Look.C.line
                Sign { x: 22; y: 22; size: 92; name: "ort-" + goal.modelData.kind; opacity: goal.modelData.can ? 1 : 0.4 }
                Txt { x: 130; y: 14; width: parent.width - 150; height: 50; role: "head"; size: 38; text: I18n.tr(goal.modelData.name); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28 }
                Txt { x: 130; y: 64; width: parent.width - 146; height: 68; role: "strong"; size: 28; lineHeight: 0.86; color: Look.C.soft; text: I18n.tr(goal.modelData.place); maximumLineCount: 2; elide: Text.ElideRight }
                Txt { x: 22; y: 132; width: parent.width - 44; size: 30; color: goal.modelData.can ? Look.C.ink : Look.C.bad; text: I18n.tr(goal.modelData.can ? goal.modelData.text : goal.modelData.reason); maximumLineCount: 2; elide: Text.ElideRight }
                Row {
                    visible: goal.modelData.can; anchors { right: parent.right; bottom: parent.bottom; margins: 14 } spacing: 10
                    Txt { height: 44; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 32; color: Look.C.rust; text: I18n.tr("Dorthin"); wrapMode: Text.NoWrap }
                    Sign { size: 44; name: "weiter" }
                }
                MouseArea { id: press; objectName: "tap"; anchors.fill: parent; enabled: goal.modelData.can; onClicked: part.game.act(goal.modelData.action) }
            }
        }
    }

    // how you are doing, what you carry
    Panel {
        y: 1174; width: 752; height: 314; pad: 20; title: "Du"; note: "Stufe " + part.view.hero.level + ", +" + Kern.thousands(part.view.hero.xp) + " Erfahrung"
        Column {
            width: parent.width; spacing: 10
            Row {
                spacing: 14
                Sign { size: 50; name: "leben" }
                Meter { width: 460; height: 50; value: part.view.hero.hp; maximum: part.view.hero.hpMax; tone: Look.C.good; text: Kern.thousands(Math.ceil(part.view.hero.hp)) + " / " + Kern.thousands(part.view.hero.hpMax) }
                Sign { size: 50; name: "strahlung" }
                Txt { height: 50; verticalAlignment: Text.AlignVCenter; role: "num"; text: I18n.tr(Kern.comma(part.view.hero.rad)); wrapMode: Text.NoWrap }
            }
            Txt { width: parent.width; size: 30; color: part.view.food.missing ? Look.C.bad : Look.C.ink; text: I18n.tr(part.view.food.text); maximumLineCount: 2; elide: Text.ElideRight }
            Txt { width: parent.width; size: 30; color: Look.C.soft; text: part.view.lasting.length ? part.view.lasting.map(text => I18n.tr(text)).join(" ") : part.view.hero.hurt ? I18n.tr("Du bist schwer verletzt. Ein Verband oder ein Rastplatz wäre jetzt klug.") : ""; maximumLineCount: 3; elide: Text.ElideRight }
        }
    }
    Panel {
        x: 772; y: 1174; width: 752; height: 314; pad: 20; title: "Rucksack"; note: Kern.plural(part.view.bag.n, "Fundstück", "Fundstücke")
        Column {
            width: parent.width; spacing: 10
            Row {
                spacing: 14
                Sign { size: 50; name: "gewicht" }
                Meter { width: 640; height: 50; tone: part.view.bag.over ? Look.C.bad : Look.C.steel; value: part.view.bag.weight; maximum: part.view.bag.carry; text: part.view.bag.text }
            }
            Txt { visible: part.view.bag.note !== ""; width: parent.width; size: 30; color: part.view.bag.over ? Look.C.bad : Look.C.ink; text: I18n.tr(part.view.bag.note); maximumLineCount: 2; elide: Text.ElideRight }
            Txt { width: parent.width; size: 30; color: Look.C.soft; text: part.view.goods.length ? part.view.goods.map(one => I18n.tr(one.text)).join(", ") + "." : I18n.tr("Noch keine Marken und Rohstoffe gefunden."); maximumLineCount: part.view.bag.note !== "" ? 2 : 4; elide: Text.ElideRight }
        }
    }

    Txt { y: 1500; width: 1524; height: 44; role: "label"; color: Look.C.soft; text: I18n.tr("Gürtel: ein Tipp benutzt das Fach") }
    TripBelt { y: 1548; game: part.game; slots: part.view.belt }

    Key { objectName: "tour.umkehren"; y: 1708; width: 440; height: 116; sign: "zurueck"; text: part.view.back.text; reason: part.view.back.reason; enabled: part.view.back.can; onClicked: part.page.turnBack() }
    Key { objectName: "tour.gepaeck"; x: 460; y: 1708; width: 440; height: 116; sign: "rucksack"; text: "Rucksack ordnen"; size: 34; onClicked: part.game.go("ausruestung", {}) }
    Txt { x: 924; y: 1708; width: 600; height: 116; verticalAlignment: Text.AlignVCenter; size: 28; color: Look.C.soft; text: I18n.tr(part.view.log.length ? part.view.log[part.view.log.length - 1] : ""); maximumLineCount: 3; elide: Text.ElideRight }
}

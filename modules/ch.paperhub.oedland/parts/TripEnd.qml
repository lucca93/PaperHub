import QtQuick
import PaperHub 1.4
import "look.mjs" as Look
import "ziel.mjs" as Aim
import "../rules/gegenstand.mjs" as Things
import "../rules/held.mjs" as Held
import "../rules/balance/grund.mjs" as Pace
import "../rules/kern.mjs" as Kern

// return home: what it brought and cost
Item {
    id: part
    property var page
    property var view
    readonly property var game: page.game
    readonly property var end: view.end
    readonly property bool lost: end.outcome === "niederlage"
    readonly property bool bare: end.lines.length === 0 && end.items.length === 0   // nothing brought along: a large image instead of empty boxes
    readonly property int deep: bare ? 712 : 520
    readonly property var finds: end.items.map(one => ({ id: one.id, title: one.title, lv: one.lv, rarity: one.rarity, fav: false, dur: null, durMax: 0, art: (one.k === "w" ? "waffen/k/" : "dinge/") + one.base + ".png", base: one.base, fitted: one.k === "w" ? Things.fittedOf(page.life.stash.items.filter(each => each.id === one.id)[0]) : null }))
    readonly property var aim: end.dead ? null : Aim.storyHere(page.life, view.region.id)
    readonly property int missing: end.dead ? 0 : Held.xpToNext(page.life.hero) - page.life.hero.xp
    readonly property string further: missing <= 0 ? "" : " Noch " + Kern.thousands(missing) + (page.life.hero.level < Pace.LEVEL_CAP ? " bis Stufe " + (page.life.hero.level + 1) + "." : " bis zum nächsten Meisterpunkt.")
    function picture(line) { return Look.art("dinge/" + (line.kind === "mat" ? "mat_" : line.kind === "ammo" ? "ammo_" : "") + line.id + ".png") }

    Rectangle {
        width: 1524; height: part.deep; color: Look.C.dim; border.width: 4; border.color: Look.C.ink; clip: true
        Image { anchors.fill: parent; anchors.margins: 4; source: Look.art((part.bare && part.lost ? "szenen/" + (part.end.dead ? "tod" : "verletzt") : part.view.region.art) + ".png"); fillMode: Image.PreserveAspectCrop; smooth: true }
        Rectangle {
            x: 24; anchors.bottom: parent.bottom; anchors.bottomMargin: 24; width: Math.max(name.implicitWidth, place.implicitWidth) + 136; height: 142; color: Look.C.card; border.width: 4; border.color: Look.C.ink
            Sign { x: 18; y: 36; size: 72; name: part.lost ? "warnung" : part.end.outcome === "sieg" ? "haken" : "zurueck" }
            Txt { id: name; x: 106; y: 12; height: 74; verticalAlignment: Text.AlignVCenter; role: "title"; size: 56; text: I18n.tr(part.end.title); wrapMode: Text.NoWrap }
            Txt { id: place; x: 106; y: 86; height: 42; size: 30; color: Look.C.soft; text: I18n.tr(part.end.regionName + ", " + part.end.stageName + ". " + part.end.timeText); wrapMode: Text.NoWrap }
        }
    }
    Txt { y: part.deep + 16; width: 1524; height: 150; verticalAlignment: Text.AlignVCenter; role: "story"; size: 40; text: I18n.tr(part.end.text + (part.end.weak !== "" ? " " + part.end.weak : "")); elide: Text.ElideRight; fontSizeMode: Text.VerticalFit; minimumPixelSize: 32 }

    Panel {
        visible: !part.bare; y: 704; width: 752; height: 560; pad: 20; title: "Mitgebracht"; note: part.end.lines.length > 12 ? part.end.lines.length + " Arten" : ""
        Txt { visible: part.end.lines.length === 0; width: parent.width; color: Look.C.soft; text: I18n.tr("Keine Marken, keine Rohstoffe.") }
        Grid {
            columns: 2; columnSpacing: 12; rowSpacing: 4
            Repeater {
                model: part.end.lines.slice(0, 12)
                Row {
                    id: small
                    required property var modelData
                    width: 350; height: 72; spacing: 10
                    Image { width: 60; height: 60; anchors.verticalCenter: parent.verticalCenter; source: part.picture(small.modelData); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
                    Txt { width: 280; height: 72; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 30; text: I18n.tr(Look.tie(small.modelData.text)); maximumLineCount: 2; elide: Text.ElideRight; lineHeight: 0.9 }
                }
            }
        }
    }
    Panel {
        visible: !part.bare; x: 772; y: 704; width: 752; height: 560; pad: 20; title: "Fundstücke"; note: part.end.items.length > 6 ? "6 von " + part.end.items.length + " gezeigt" : ""
        Txt { visible: part.finds.length === 0; width: parent.width; color: Look.C.soft; text: I18n.tr(part.end.itemsText) }
        Grid {
            columns: 3; columnSpacing: 12; rowSpacing: 10
            Repeater {
                model: part.finds.slice(0, 6)
                Item {
                    id: find
                    required property var modelData
                    width: 229; height: 228
                    Thing { width: 229; height: 126; view: find.modelData }
                    Txt { y: 128; width: 229; height: 100; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignTop; size: 28; text: I18n.tr(find.modelData.title); maximumLineCount: 3; elide: Text.ElideRight; lineHeight: 0.85 }
                }
            }
        }
    }

    Panel {
        y: part.bare ? 900 : 1284; width: 1524; height: part.bare ? 640 : 500; pad: 24; title: "Bilanz"
        Column {
            width: parent.width; spacing: part.bare ? 26 : 12
            Repeater {
                model: [
                    { sign: "erfahrung", text: part.end.xpText + (part.end.levelUp !== "" ? ". " + part.end.levelUp : ".") + part.further, tone: Look.C.ink },
                    { sign: "leben", text: Kern.thousands(part.end.hp) + " von " + Kern.thousands(part.end.hpMax) + " Lebenspunkten." + (part.end.home.healed.length ? " In der Basis erholt: " + part.end.home.healed.join(" und ") + "." : ""), tone: Look.C.ink },
                    { sign: "journal", text: part.end.mission ? "«" + part.end.mission.title + "»: " + part.end.mission.text : "", tone: part.end.mission && part.end.mission.done ? Look.C.good : Look.C.ink },
                    { sign: "auftrag-haupt", text: part.aim ? part.aim.text : "", tone: part.aim && part.aim.done ? Look.C.good : Look.C.ink },
                    { sign: "karte", text: part.end.opened, tone: Look.C.good },
                    { sign: "warnung", text: part.end.lost.text + (part.end.lost.items.length ? " Verloren: " + part.end.lost.items.slice(0, 4).join(", ") + (part.end.lost.items.length > 4 ? " und " + (part.end.lost.items.length - 4) + " weitere." : ".") : ""), tone: Look.C.bad },
                    { sign: "basis", text: part.end.dead ? "" : part.end.home.text, tone: Look.C.ink }
                ].filter(one => one.text !== "")
                Row {
                    id: line
                    required property var modelData
                    spacing: 18
                    Sign { size: 56; name: line.modelData.sign }
                    Txt { width: 1390; height: Math.max(56, implicitHeight); verticalAlignment: Text.AlignVCenter; size: 33; color: line.modelData.tone; text: I18n.tr(Look.tie(line.modelData.text)); maximumLineCount: 2; elide: Text.ElideRight }
                }
            }
        }
    }
    Key { objectName: "tour.heim"; x: 384; y: 1812; width: 756; height: 128; kind: "main"; size: 44; text: part.view.go.text; onClicked: part.game.act(part.view.go.action) }
}

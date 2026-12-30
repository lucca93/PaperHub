import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/inventar.mjs" as Inv

// Three loadouts and the belt for fights
Frame {
    id: page
    property var args: ({})
    property int at: 0                      // chosen belt pouch
    readonly property var kits: life ? Inv.loadoutView(life) : []
    readonly property var belt: life ? Inv.beltView(life) : null
    readonly property var slot: belt ? belt.slots[Math.min(at, belt.slots.length - 1)] : null
    title: "Sätze und Gürtel"
    backText: "Zurück"
    tab: "ausruestung"
    objectName: "saetze"

    function keep(one) {
        game.type({ title: one.saved ? "Satz überschreiben" : "Name des Satzes", value: one.saved ? one.name : "", placeholder: "Satz " + (one.at + 1) }, name => game.act({ type: "inv.set.sichern", at: one.at, name: name }))
    }

    Txt { id: lead; width: parent.width; color: Look.C.soft; text: I18n.tr("Ein Satz merkt sich, was du gerade trägst. Mit einem Tipp ziehst du dich um, etwa vom Schleichmantel in den Wachharnisch.") }
    Row {
        y: 130; spacing: 18
        Repeater {
            model: page.kits
            Panel {
                id: kit
                required property var modelData
                width: 496; height: 450; pad: 20; title: modelData.name; note: modelData.on ? "angelegt" : ""
                Txt { width: parent.width; height: 130; verticalAlignment: Text.AlignTop; text: I18n.tr(kit.modelData.text); color: kit.modelData.saved ? Look.C.ink : Look.C.soft; elide: Text.ElideRight }
                Key { objectName: "kit.load." + kit.modelData.at; y: 142; width: parent.width; height: 96; text: "Umziehen"; enabled: kit.modelData.saved && !kit.modelData.on; reason: kit.modelData.on ? "Du trägst ihn" : ""; onClicked: page.game.act({ type: "inv.set.laden", at: kit.modelData.at }) }
                Key { objectName: "kit.save." + kit.modelData.at; y: 250; width: parent.width; height: 96; size: 30; kind: kit.modelData.saved ? "danger" : "plain"; sign: kit.modelData.saved ? "warnung" : ""; text: kit.modelData.saved ? "Überschreiben" : "Jetziges sichern"; enabled: !page.life.trip; reason: "Nur in der Basis"; onClicked: page.keep(kit.modelData) }
            }
        }
    }

    Txt { y: 598; width: 240; height: 60; role: "head"; text: I18n.tr("Gürtel") }
    Txt { x: 250; y: 598; width: parent.width - x; height: 60; verticalAlignment: Text.AlignVCenter; horizontalAlignment: Text.AlignRight; role: "small"; color: Look.C.soft; text: I18n.tr("Im Kampf zur Hand. Leere Fächer füllen sich vor jedem Aufbruch aus dem Vorrat."); wrapMode: Text.NoWrap }
    Row {
        y: 664; spacing: 14
        Repeater {
            model: page.belt ? page.belt.slots : []
            Rectangle {
                id: pocket
                required property var modelData
                objectName: "belt." + modelData.at
                width: (page.space.width - 14 * (page.belt.slots.length - 1)) / page.belt.slots.length; height: 206
                color: page.slot && page.slot.at === modelData.at ? "#F6DDB8" : Look.C.card; border.color: Look.C.ink; border.width: page.slot && page.slot.at === modelData.at ? 7 : 3
                Image { visible: pocket.modelData.id !== null; anchors.horizontalCenter: parent.horizontalCenter; y: 10; width: 112; height: 112; source: pocket.modelData.id ? Look.art("dinge/" + pocket.modelData.id + ".png") : "" }
                Txt { x: 8; y: 122; width: parent.width - 16; height: 40; horizontalAlignment: Text.AlignHCenter; role: "strong"; size: 28; text: I18n.tr(pocket.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 8; y: 160; width: parent.width - 16; height: 40; horizontalAlignment: Text.AlignHCenter; role: "num"; size: 28; text: I18n.tr(pocket.modelData.id ? pocket.modelData.n + " / " + pocket.modelData.max : "") }
                MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: page.at = pocket.modelData.at }
            }
        }
    }
    Txt { y: 902; width: 1000; height: 56; role: "label"; text: I18n.tr(page.slot ? "Fach " + (page.slot.at + 1) + " füllen mit" : "") }
    Key { objectName: "belt.empty"; x: page.space.width - width; y: 882; width: 340; height: 96; size: 30; text: "Fach leeren"; enabled: page.slot !== null && page.slot.id !== null; onClicked: page.game.act({ type: "inv.guertel", at: page.slot.at, id: null }) }
    Grid {
        y: 990; columns: 2; columnSpacing: 20; rowSpacing: 12
        Repeater {
            model: page.belt ? page.belt.options : []
            Rectangle {
                id: choice
                required property var modelData
                required property int index
                objectName: "belt.use." + modelData.id
                width: 752; height: page.belt.options.length > 12 ? 108 : 122
                color: page.slot && page.slot.id === modelData.id ? "#F6DDB8" : Look.C.card; border.color: Look.C.ink; border.width: page.slot && page.slot.id === modelData.id ? 5 : 2
                Image { x: 10; anchors.verticalCenter: parent.verticalCenter; width: 96; height: 96; source: Look.art("dinge/" + choice.modelData.id + ".png"); smooth: true; sourceSize: Qt.size(width, height) }
                Caption { x: 122; width: parent.width - 122 - Math.max(100, stock.width + 36); anchors.verticalCenter: parent.verticalCenter; size: 31; title: choice.modelData.name; facts: choice.modelData.text }
                Column {
                    id: stock
                    anchors { right: parent.right; rightMargin: 18; verticalCenter: parent.verticalCenter }
                    Txt { anchors.right: parent.right; role: "num"; size: 32; text: I18n.tr(choice.modelData.have); wrapMode: Text.NoWrap }
                    Txt { anchors.right: parent.right; role: "small"; color: Look.C.soft; text: I18n.tr(choice.modelData.at.length ? "Fach " + choice.modelData.at.map(at => at + 1).join(", ").replace(/, (\d+)$/, " und $1") : "Vorrat"); wrapMode: Text.NoWrap }
                }
                MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: page.game.act({ type: "inv.guertel", at: page.slot.at, id: choice.modelData.id }) }
            }
        }
    }
    Txt { visible: page.belt !== null && page.belt.options.length === 0; y: 1010; width: parent.width; color: Look.C.soft; text: I18n.tr("Dein Vorrat ist leer. Verbände, Granaten und Spritzen findest du draussen, bei Ilke oder in der Krankenstation.") }
}

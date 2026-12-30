import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/look.mjs" as Look
import "../rules/basis.mjs" as Base

// A room of the base: picture and condition, below it upgrades and everything you can do here.
// args: { id: room, duty?: task, item?: item for the forge }
Frame {
    id: page
    property var args: ({})
    readonly property string room: args.id || "werkstatt"
    property string duty: args.duty || (args.item ? "heben" : "")
    property int item: args.item || 0
    readonly property var view: life ? Base.roomView(life, room) : null
    readonly property var labels: ({ herstellen: "Herstellen", verbinden: "Verbinden", zerlegen: "Zerlegen", reparieren: "Reparieren", schmieden: "Schmieden", heben: "Verbessern", ausmisten: "Ausmisten", ruhen: "Ausruhen", arznei: "Arznei", umlernen: "Umlernen", projekte: "Projekte", haendler: "Händler" })
    readonly property var duties: {
        const out = [{ id: "ausbau", name: "Ausbau" }], seen = {}
        for (const one of view ? view.duties : []) if (!seen[one.id]) { seen[one.id] = true; out.push({ id: one.id, name: page.labels[one.id], count: one.n > 0 && one.id !== "ruhen" ? one.n : undefined }) }
        return out
    }
    // Without a wish: first what you can do here, otherwise the upgrade
    readonly property string open: duties.some(one => one.id === duty) ? duty : duties.length > 1 && view.stage > 0 ? duties[1].id : "ausbau"
    title: view ? view.name : ""
    backText: "Zurück"
    objectName: "raum"

    function keep() { game.remember({ id: room, duty: duty, item: item }) }

    RoomArt { width: 760; height: 430; picture: page.view ? page.view.large : "" }
    Item {
        x: 788; width: 736; height: 430
        Row {
            spacing: 10; height: 44
            Repeater { model: page.view ? page.view.max : 0; Rectangle { required property int index; y: 8; width: 44; height: 26; color: page.view && index < page.view.stage ? Look.C.steel : "transparent"; border.width: 3; border.color: Look.C.ink } }
            Txt { height: 44; leftPadding: 14; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 30; text: I18n.tr(page.view ? page.view.stageText : ""); wrapMode: Text.NoWrap }
        }
        Txt { id: saying; y: 54; width: parent.width; role: "quote"; size: 35; text: I18n.tr(page.view ? page.view.text : ""); maximumLineCount: 4; elide: Text.ElideRight; lineHeight: 0.96 }
        Column {
            y: Math.max(200, saying.y + saying.implicitHeight + 10); width: parent.width
            Repeater {
                model: page.view ? page.view.facts.slice(0, 5) : []
                Item {
                    required property var modelData
                    width: 736; height: 44
                    Txt { id: factName; height: 44; verticalAlignment: Text.AlignVCenter; size: 29; color: Look.C.soft; text: I18n.tr(modelData.name); wrapMode: Text.NoWrap }
                    Txt { x: factName.implicitWidth + 16; width: parent.width - x; height: 44; verticalAlignment: Text.AlignVCenter; horizontalAlignment: Text.AlignRight; role: "strong"; size: 29; text: I18n.tr(modelData.id !== "tools" && modelData.id !== "med" ? modelData.text : modelData.text === "nichts" ? "noch nicht" : modelData.text.split(", ").length === 1 ? modelData.text : modelData.text.split(", ").length + " Arten"); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                }
            }
            Txt { visible: text !== ""; width: parent.width; size: 28; color: Look.C.tone; text: I18n.tr(page.view && page.view.facts.length < 5 ? page.view.extra.concat(page.view.power.text !== "" ? [page.view.power.text] : []).join(" · ") : ""); maximumLineCount: 5 - (page.view ? page.view.facts.length : 5); elide: Text.ElideRight }
        }
    }
    Choice {
        visible: page.duties.length > 1
        y: 454; width: parent.width; options: page.duties; current: page.open; leafs: true
        onPicked: id => { page.duty = id; page.keep() }
    }
    Loader {
        y: page.duties.length > 1 ? 574 : 460; width: parent.width; height: parent.height - y
        sourceComponent: !page.view ? null : ({ ausbau: upgrade, herstellen: craft, schmieden: forge, arznei: medicine, verbinden: fuse, zerlegen: salvage, ausmisten: salvage, reparieren: repair, heben: improve, ruhen: rest, umlernen: relearn, projekte: lab, haendler: traders })[page.open]
    }
    Component { id: upgrade; RoomUpgrade { game: page.game; view: page.view } }
    Component { id: craft; RoomCraft { game: page.game; kinds: ["m", "use"]; med: false } }
    Component { id: forge; RoomCraft { game: page.game; kinds: ["w", "g", "ammo"] } }
    Component { id: medicine; RoomCraft { game: page.game; kinds: ["use"]; med: true } }
    Component { id: fuse; RoomFuse { game: page.game } }
    Component { id: salvage; RoomSalvage { game: page.game } }
    Component { id: repair; RoomRepair { game: page.game } }
    Component { id: improve; RoomForge { game: page.game; picked: page.item; onPickedChanged: { page.item = picked; page.keep() } } }
    Component { id: rest; RoomRest { game: page.game } }
    Component { id: relearn; RoomRelearn { game: page.game } }
    Component { id: lab; RoomLab { game: page.game } }
    Component { id: traders; RoomTraders { game: page.game } }
}

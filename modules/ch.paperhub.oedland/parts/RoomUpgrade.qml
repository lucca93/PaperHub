import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// upgrade of a room: before and after, requirements, cost
Item {
    id: box
    property var game: null
    property var view: null
    readonly property var plan: view ? view.upgrade : null
    // lists: only what is added. Everything else as before and after
    function fresh(one) {
        if (["tools", "med", "stand"].indexOf(one.id) < 0 || one.before === "") return ""
        const names = text => text === "nichts" || text === "" ? [] : text.replace(" und ", ", ").split(", "), old = names(one.before)
        return names(one.after).filter(name => old.indexOf(name) < 0).join(", ")
    }
    Panel {
        width: 752; height: box.height - 164; title: box.plan ? "Was sich ändert" : "Was der Raum bringt"
        Column {
            id: gains
            width: parent.width; spacing: 10
            Repeater {
                model: box.plan ? box.plan.changes : box.view ? box.view.facts.map(one => ({ id: one.id, name: one.name, before: "", after: one.text })) : []
                Item {
                    id: change
                    required property var modelData
                    readonly property string more: box.fresh(modelData)
                    width: 704; height: Math.max(100, 50 + after.implicitHeight + 6)
                    Txt { width: parent.width; height: 42; size: 30; color: Look.C.soft; text: I18n.tr(change.modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                    Row {
                        y: 42; spacing: 14; height: 50
                        Txt { visible: change.modelData.before !== "" && change.more === ""; width: Math.min(implicitWidth, 300); height: 50; verticalAlignment: Text.AlignVCenter; size: 31; text: I18n.tr(change.modelData.before); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                        Txt { visible: change.modelData.before !== ""; height: 50; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 31; color: Look.C.good; text: I18n.tr(change.more !== "" ? "+" : "▶"); wrapMode: Text.NoWrap }
                        Txt { id: after; width: change.modelData.before === "" ? 700 : change.more !== "" ? 660 : 340; topPadding: 4; role: "strong"; size: 31; text: I18n.tr(change.more !== "" ? change.more : change.modelData.after); maximumLineCount: 3; elide: Text.ElideRight }
                    }
                    Rectangle { y: parent.height - 3; width: parent.width; height: 2; color: Look.C.dim }
                }
            }
            Txt { visible: text !== ""; width: 704; size: 29; color: Look.C.tone; text: I18n.tr(box.view && box.view.day.length ? "Je Tag jetzt: " + box.view.day.join(", ") : "") }
            Txt { visible: text !== ""; width: 704; size: 29; color: Look.C.tone; text: I18n.tr(box.view ? box.view.extra.join(" · ") : "") }
        }
        // what it used to look like here, the latest level first, as much as there is room for
        Column {
            id: past
            readonly property int room: parent.height - gains.height - 30
            readonly property var texts: box.view ? box.view.past.map((text, i) => ({ name: i ? "Ausbau " + i : "Am Anfang", text })).reverse() : []
            visible: texts.length > 0 && room > 180
            anchors.bottom: parent.bottom; width: parent.width; spacing: 6
            Txt { width: parent.width; height: 44; role: "label"; color: Look.C.soft; text: I18n.tr("So war es früher") }
            Repeater {
                model: Math.max(0, Math.min(past.texts.length, Math.floor((past.room - 50) / 138)))
                Column {
                    id: page
                    required property int index
                    width: 704
                    Txt { width: parent.width; height: 38; role: "strong"; size: 28; color: Look.C.soft; text: I18n.tr(past.texts[page.index] ? past.texts[page.index].name : ""); wrapMode: Text.NoWrap }
                    Txt { width: parent.width; height: 88; verticalAlignment: Text.AlignTop; role: "quote"; size: 32; lineHeight: 0.94; text: I18n.tr(past.texts[page.index] ? past.texts[page.index].text : ""); maximumLineCount: 2; elide: Text.ElideRight }
                }
            }
        }
    }
    Panel {
        x: 772; width: 752; height: box.height - 164; title: box.plan ? box.plan.title : "Fertig ausgebaut"
        Txt { visible: box.plan === null; width: parent.width; role: "quote"; text: I18n.tr("Mehr geht hier nicht. Du könntest höchstens aufräumen.") }
        Column {
            visible: box.plan !== null; width: parent.width; spacing: 12
            RoomArt { width: 704; height: box.height > 1400 ? 398 : 330; picture: box.plan ? box.plan.large : "" }
            Repeater {
                model: box.plan ? box.plan.needs : []
                Row { required property var modelData; spacing: 12; Sign { size: 42; anchors.verticalCenter: parent.verticalCenter; name: modelData.ok ? "haken" : "schloss" } Txt { width: 640; size: 30; color: modelData.ok ? Look.C.ink : Look.C.bad; text: I18n.tr(modelData.text); maximumLineCount: 2; elide: Text.ElideRight } }
            }
            Txt { width: parent.width; role: "label"; text: I18n.tr("Kosten, in Klammern dein Vorrat") }
            Cost { width: 704; columns: 1; cost: box.plan ? box.plan.cost : null }
        }
    }
    Key {
        objectName: "raum.ausbauen"; visible: box.plan !== null; x: 772; y: box.height - 140; width: 752; height: 140; kind: "main"; text: box.view && box.view.stage ? "Ausbauen" : "Einrichten"; enabled: box.plan !== null && box.plan.can; reason: box.plan ? box.plan.reason : ""
        onClicked: box.game.act(box.plan.action)
    }
}

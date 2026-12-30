import QtQuick
import PaperHub 1.4
import "../rules/handwerk.mjs" as Craft
import "look.mjs" as Look

// combine three identical modules into a better one
Item {
    id: box
    property var game: null
    property string picked: ""
    property int leaf: 0
    readonly property int per: 8
    readonly property var view: game && game.life ? Craft.fuseView(game.life) : null
    readonly property var groups: view ? view.groups : []
    readonly property int leaves: Math.max(1, Math.ceil(groups.length / per))
    readonly property int at: Math.min(leaf, leaves - 1)
    readonly property var one: groups.filter(each => each.base + each.q === picked)[0] || (picked === "" ? groups[at * per] : null) || null
    // After that nothing is selected if the group is used up: nothing moves up under the button
    function fuse() { const mine = one.base + one.q; if (game.act({ type: "werk.verbinden", ids: one.ids })) picked = mine }
    Txt { visible: box.view !== null && box.groups.length === 0; width: 1100; color: Look.C.soft; text: I18n.tr("Hier liegt noch kein Modul. Drei gleiche in gleicher Güte ergeben zusammen eines, das eine Güte besser ist.") }
    Column {
        width: 752; spacing: 12
        Repeater {
            model: box.groups.slice(box.at * box.per, (box.at + 1) * box.per)
            Rectangle {
                id: line
                required property var modelData
                readonly property bool on: box.one !== null && box.one.base === modelData.base && box.one.q === modelData.q
                objectName: "verbinden." + modelData.base + "." + modelData.q
                width: 752; height: 124; color: on ? Look.C.steel : tap.pressed ? Look.C.dim : Look.C.card; border.width: on ? 6 : 3; border.color: on ? Look.C.ochre : Look.C.ink
                Rectangle { x: 10; y: 10; width: 104; height: 104; color: Look.C.card; Image { x: 4; y: 4; width: parent.width - 8; height: parent.height - 8; source: Look.art(line.modelData.art); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) } }
                Txt { x: 130; y: 14; width: 440; role: "strong"; size: 32; color: line.on ? Look.C.card : Look.C.ink; text: I18n.tr(line.modelData.title); wrapMode: Text.NoWrap; elide: Text.ElideRight }
                Txt { x: 130; y: 66; width: 440; size: 28; color: line.on ? Look.C.card : Look.C.soft; text: I18n.tr(line.modelData.quality); wrapMode: Text.NoWrap }
                Txt { anchors { right: parent.right; rightMargin: 90 } height: parent.height; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 36; color: line.on ? Look.C.card : Look.C.ink; text: I18n.tr("× " + line.modelData.n); wrapMode: Text.NoWrap }
                Sign { visible: line.modelData.can; anchors { right: parent.right; rightMargin: 20; verticalCenter: parent.verticalCenter } size: 54; light: line.on; name: "haken" }
                MouseArea { id: tap; anchors.fill: parent; onClicked: box.picked = line.modelData.base + line.modelData.q }
            }
        }
    }
    Pager { visible: box.leaves > 1; y: 1088; page: box.at; pages: box.leaves; onTurned: to => { box.leaf = to; box.picked = "" } }
    Panel {
        visible: box.one !== null
        x: 772; width: 752; height: 1130; title: box.one ? box.one.title : ""; note: box.view ? "bis «" + box.view.topName + "»" : ""
        Row {
            id: sum
            anchors.horizontalCenter: parent.horizontalCenter; spacing: 12
            Repeater {
                model: 3
                Rectangle { required property int index; width: 140; height: 140; color: Look.C.card; border.width: 3; border.color: box.one && index < box.one.n ? Look.C.ink : Look.C.line; Image { x: 6; y: 6; width: parent.width - 12; height: parent.height - 12; visible: box.one !== null && index < box.one.n; source: box.one ? Look.art(box.one.art) : ""; fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) } }
            }
            Txt { height: 140; verticalAlignment: Text.AlignVCenter; role: "head"; text: "="; wrapMode: Text.NoWrap }
            Rectangle { width: 160; height: 160; y: -10; color: box.one ? Look.RARITY[box.one.to.rarity.id].tint : "transparent"; border.width: 6; border.color: box.one ? Look.RARITY[box.one.to.rarity.id].colour : Look.C.ink; Image { x: 8; y: 8; width: parent.width - 16; height: parent.height - 16; source: box.one ? Look.art(box.one.art) : ""; fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) } }
        }
        Column {
            y: 190; width: parent.width; spacing: 10
            Txt { width: parent.width; role: "strong"; text: I18n.tr(box.one ? box.one.quality + ", bisher" : "") }
            Txt { width: parent.width; size: 30; color: Look.C.soft; text: box.one ? Look.modifiers(box.one.now, value => I18n.tr(value)) : "" }
            Txt { width: parent.width; role: "strong"; color: Look.C.good; text: I18n.tr(box.one ? "▲ " + box.one.to.quality + ", danach" : "") }
            Txt { width: parent.width; size: 30; text: box.one ? Look.modifiers(box.one.to.text, value => I18n.tr(value)) : "" }
            Rectangle { width: parent.width; height: 3; color: Look.C.dim }
            Txt { width: parent.width; role: "label"; text: I18n.tr("Kosten, in Klammern dein Vorrat") }
            Cost { width: parent.width; cost: box.one ? box.one.cost : null }
            Txt { width: parent.width; size: 28; color: Look.C.soft; text: I18n.tr("Lieblinge werden nie verbunden.") }
        }
    }
    Key { objectName: "verbinden.machen"; visible: box.one !== null; x: 772; y: 1154; width: 752; height: 120; kind: "main"; text: "Verbinden"; sub: box.one ? "3 × " + box.one.quality + " wird " + box.one.to.quality : ""; enabled: box.one !== null && box.one.can; reason: box.one ? box.one.reason : ""; onClicked: box.fuse() }
}

import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// reference sheet on an opponent or the own character, lies over the combat field
Rectangle {
    id: card
    objectName: "kampf.karte"
    property var one                        // unitView
    property string face                    // face of the player character
    property var log: []
    property int side: 0                    // 0 attacks, 1 attributes and conditions, only if not everything fits together
    readonly property real room: 556
    readonly property bool split: first.implicitHeight > 0 && second.implicitHeight > 0 && first.implicitHeight + 8 + second.implicitHeight > room
    readonly property real most: Math.max(first.implicitHeight, second.implicitHeight)
    readonly property bool fits: most <= room
    signal closed()
    width: 1512
    height: 1392
    color: Look.C.card
    border.width: 6
    border.color: Look.C.ink
    MouseArea { anchors.fill: parent; onClicked: card.closed() }

    Rectangle { x: 28; y: 28; width: 520; height: 560; color: Look.C.page; border.width: 4; border.color: Look.C.ink; Image { anchors.fill: parent; anchors.margins: 8; source: card.one.uid === 1 ? Look.face(card.face) : Look.art("gegner/" + card.one.kind + ".png"); fillMode: Image.PreserveAspectFit; smooth: true } }
    Column {
        x: 580; y: 24; width: 740; spacing: 8
        Txt { width: parent.width; role: "head"; size: 46; text: I18n.tr(card.one.title); maximumLineCount: 2; elide: Text.ElideRight }
        Txt { width: parent.width; size: 31; color: Look.C.soft; text: I18n.tr(["Stufe " + card.one.lv].concat(card.one.family !== "" ? [card.one.family] : []).concat(card.one.phase ? ["Phase " + card.one.phase.n + " von " + card.one.phase.of] : []).join(" · ")) }
        Meter { width: 560; height: 66; value: card.one.hp; maximum: card.one.hpMax; tone: card.one.side === 1 ? Look.C.rust : Look.C.good; text: Math.ceil(card.one.hp) + " / " + card.one.hpMax }
        Txt { width: parent.width; size: 31; text: I18n.tr("Rüstung hält " + card.one.guard + " % ab · weicht zu " + card.one.ausw + " % aus") }
        // What harms the opponent is good for you. For the own character it is the other way round
        Txt { visible: card.one.weak.length > 0; width: parent.width; size: 31; role: "strong"; color: card.one.side === 1 ? Look.C.good : Look.C.bad; text: I18n.tr((card.one.side === 1 ? "▲" : "▼") + " Schwach gegen " + card.one.weak.map(w => w.name).join(", ")) }
        Txt { visible: card.one.strong.length > 0; width: parent.width; size: 31; color: card.one.side === 1 ? Look.C.bad : Look.C.good; text: I18n.tr((card.one.side === 1 ? "▼" : "▲") + " Geschützt gegen " + card.one.strong.map(w => w.name + " " + w.value + " %").join(", ")) }
        Txt { visible: !!card.one.intent; width: parent.width; role: "strong"; size: 32; text: I18n.tr(card.one.intent ? "Hat vor: " + card.one.intent.text : ""); maximumLineCount: 3; elide: Text.ElideRight }
    }
    Column {
        id: first
        visible: !card.split || card.side === 0
        x: 28; y: 604; width: 1456; spacing: 8
        Txt { visible: card.one.text !== ""; width: parent.width; role: "quote"; size: 38; text: I18n.tr(card.one.text); maximumLineCount: 2; elide: Text.ElideRight }
        Repeater { model: card.one.skills.slice(0, 6); Row { required property var modelData; height: 50; spacing: 12; Sign { anchors.verticalCenter: parent.verticalCenter; size: 44; name: modelData.sign } Txt { width: 330; height: 50; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 31; text: I18n.tr(modelData.name); wrapMode: Text.NoWrap; elide: Text.ElideRight } Txt { width: 1058; height: 50; verticalAlignment: Text.AlignVCenter; size: 30; text: I18n.tr(modelData.text); wrapMode: Text.NoWrap; elide: Text.ElideRight } } }
    }
    Column {
        id: second
        visible: !card.split || card.side === 1
        x: 28; y: card.split || first.implicitHeight === 0 ? 604 : 612 + first.implicitHeight; width: 1456; spacing: 3
        Repeater { model: card.one.elite.concat(card.one.traits); Txt { required property var modelData; width: 1456; size: 30; text: I18n.tr(modelData.name + ": " + modelData.text); maximumLineCount: 2; elide: Text.ElideRight } }
        Repeater { model: card.one.states.slice(0, 7); Row { required property var modelData; spacing: 12; Sign { size: 42; name: modelData.sign } Txt { width: 1402; size: 29; lineHeight: 0.94; text: I18n.tr(modelData.name + " (" + modelData.short + "): " + modelData.text); maximumLineCount: 2; elide: Text.ElideRight } } }
    }
    Column {
        x: 28; anchors.bottom: parent.bottom; anchors.bottomMargin: 24; width: 1200
        Txt { width: parent.width; role: "label"; color: Look.C.soft; text: I18n.tr("Zuletzt geschehen") }
        Repeater { model: card.log.slice(-4); Txt { required property var modelData; width: 1200; height: 42; size: 29; color: Look.C.soft; text: I18n.tr(typeof modelData === "string" ? modelData : modelData.text); wrapMode: Text.NoWrap; elide: Text.ElideRight } }
    }
    Key { objectName: "kampf.karte.seite"; visible: card.split; anchors { right: parent.right; rightMargin: 24; bottom: parent.bottom; bottomMargin: 132 } width: 250; height: 96; size: 30; text: card.side === 0 ? "Eigenschaften" : "Angriffe"; onClicked: { card.side = 1 - card.side; Look.leaf() } }
    Key { objectName: "kampf.karte.zu"; anchors { right: parent.right; bottom: parent.bottom; margins: 24 } width: 250; height: 96; text: "Schliessen"; onClicked: card.closed() }
}

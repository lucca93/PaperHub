import QtQuick
import PaperHub 1.5
import "look.mjs" as Look

// Values, traits and story of an item. Whatever does not fit into tall goes onto the next sheet: a tap on the list pages on.
Item {
    id: facts
    property var lines: []                  // from itemView: { text, good }
    property var traits: []                 // from itemView: { name, text, good }
    property string tale                    // story of the item, empty = none
    property bool special: false            // legendary or unique: effect and story come before the numbers
    property int tall: 400                  // this much height is available
    property int line: 44
    property int size: 30
    property int leaf: 0
    readonly property var translatedTraits: traits.map(one => ({
        name: I18n.tr(one.name), text: one.steps ? setBonus(one.steps) : I18n.tr(one.text), good: one.good
    }))
    readonly property var leaves: Look.leaves(lines, translatedTraits, tall, line, width, I18n.tr(tale), special)
    readonly property int at: leaf % leaves.length
    readonly property int rest: leaves.slice(at + 1).reduce((sum, one) => sum + one.lines.length + one.traits.length + (one.tale ? 1 : 0), 0)
    implicitHeight: body.height
    onLinesChanged: leaf = 0

    function setBonus(steps) {
        return steps.map(step => {
            const stats = step.stats.map(value => I18n.tr(value)).join(", ")
            const effect = step.effect ? I18n.format("«%1»: %2", [I18n.tr(step.effect.name), I18n.tr(step.effect.text)]) : ""
            return I18n.format("%1 Teile: %2", [step.count, effect ? stats + ", " + effect : stats])
        }).join(" · ")
    }

    component Traits: Column {
        id: some
        property var list: []
        width: facts.width
        Repeater {
            model: some.list
            Txt { required property var modelData; width: facts.width; size: 29; color: modelData.good ? Look.C.tone : Look.C.bad; text: modelData.name + ": " + modelData.text; bottomPadding: 6 }
        }
    }
    component Tale: Txt { width: facts.width; role: "quote"; size: 34; color: Look.C.soft; text: facts.leaves[facts.at].tale; topPadding: 4; bottomPadding: 6 }
    Column {
        id: body
        width: parent.width
        Traits { visible: facts.special; list: facts.special ? facts.leaves[facts.at].traits : [] }
        Tale { visible: facts.special && text !== "" }
        Repeater {
            model: facts.leaves[facts.at].lines
            Row {
                id: fact
                required property var modelData
                height: facts.line; spacing: 8
                Txt { width: 32; height: facts.line; role: "strong"; size: 28; color: fact.modelData.good === false ? Look.C.bad : Look.C.good; text: I18n.tr(fact.modelData.good === true ? "▲" : fact.modelData.good === false ? "▼" : "") }
                Txt { width: facts.width - 40; height: facts.line; size: facts.size; text: I18n.tr(fact.modelData.text); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight }
            }
        }
        Item { visible: !facts.special && facts.leaves[facts.at].lines.length > 0 && facts.leaves[facts.at].traits.length > 0; width: 1; height: 8 }
        Traits { visible: !facts.special; list: facts.special ? [] : facts.leaves[facts.at].traits }
        Tale { visible: !facts.special && text !== "" }
        More { visible: facts.leaves.length > 1; width: parent.width; text: facts.rest ? "Antippen: " + facts.rest + (facts.rest > 1 ? " weitere Angaben" : " weitere Angabe") : "Antippen: von vorn" }
    }
    // The same size on every sheet: whoever keeps tapping in the same spot keeps paging, even after a short last sheet
    MouseArea { objectName: "blatt"; width: parent.width; height: Math.max(96, facts.tall); visible: facts.leaves.length > 1; onClicked: { facts.leaf = facts.at + 1; Look.leaf() } }
}

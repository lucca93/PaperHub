import QtQuick
import PaperHub 1.4
import "../parts"
import "../parts/texts.mjs" as T
import "../parts/palette.mjs" as P

Item {
    id: panel
    required property int deck
    required property int scene
    signal choose(int deck, int scene)

    component Options: Row {
        id: choices
        property bool cards: false
        spacing: Theme.gap
        Repeater {
            model: choices.cards ? T.decks : T.tables
            Column {
                required property int index
                required property string modelData
                readonly property bool selected: index === (choices.cards ? panel.deck : panel.scene)
                width: 484; spacing: Theme.gap
                Item {
                    width: parent.width; height: choices.cards ? 304 : 206
                    Loader {
                        anchors.fill: parent
                        property int choice: parent.parent.index
                        sourceComponent: choices.cards ? deckSample : tableSample
                    }
                }
                ActionButton {
                    width: parent.width
                    objectName: (choices.cards ? "deck." : "scene.") + parent.index
                    kind: parent.selected ? "primary" : "secondary"
                    iconSource: parent.selected ? Qt.resolvedUrl("../art/check.svg") : ""
                    text: parent.modelData
                    onClicked: panel.choose(choices.cards ? parent.index : panel.deck, choices.cards ? panel.scene : parent.index)
                }
            }
        }
    }
    Component {
        id: deckSample
        Item {
            Card { x: 28; y: 10; width: 204; height: 282; design: choice; back: true }
            Card { x: 252; y: 10; width: 204; height: 282; design: choice; card: 13 }
        }
    }
    Component {
        id: tableSample
        Landscape { scene: choice }
    }
    Column {
        width: parent.width; spacing: 48
        Label { role: "heading"; text: I18n.tr(T.cards); color: P.pine }
        Options { cards: true }
        Label { role: "heading"; text: I18n.tr(T.table); color: P.pine }
        Options {}
        Landscape {
            width: parent.width; height: 470; scene: panel.scene
            Row {
                anchors.centerIn: parent; spacing: 20
                Repeater {
                    model: [-1,0,20,37,51]
                    Card {
                        required property int modelData
                        width: 204; height: 282; design: panel.deck
                        card: modelData; back: modelData < 0
                    }
                }
            }
        }
    }
}
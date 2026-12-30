import QtQuick
import PaperHub 1.5
import "../rules/tiles.mjs" as Tiles
import "../rules/words.mjs" as Words
import "look.mjs" as Look

// Trading with the bank: give on the left, receive on the right. The rate can differ per resource.
Item {
    id: bank
    property var goods: [0, 0, 0, 0]
    property var rates: [3, 3, 3, 3]    // this many the bank takes for 1
    property int limit: 9               // this many the storage holds per resource
    property bool canUndo: false
    property int closeX: 904            // position of the "Bank" button on the page, see GameScreen.qml
    property int closeWidth: 328
    property int give: -1
    property int take: -1
    readonly property bool ready: give >= 0 && take >= 0 && give !== take && goods[give] >= rates[give] && goods[take] < limit
    signal traded(string give, string take)
    signal closed()
    signal undoRequested()

    onVisibleChanged: { give = -1; take = -1 }

    component Side: Item {
        id: side
        property string title
        property int chosen: -1
        property string prefix
        property var allowed: [true, true, true, true]
        property var notes: ["", "", "", ""]
        signal picked(int index)
        width: 730; height: 450
        Script { objectName: side.prefix + "title"; height: 50; size: 38; text: I18n.tr(side.title) }
        Grid {
            y: 56
            columns: 2
            spacing: 12
            Repeater {
                model: Tiles.RESOURCES
                Plate {
                    id: good
                    required property string modelData
                    required property int index
                    readonly property bool open: side.allowed[index]
                    objectName: side.prefix + modelData
                    width: 359; height: 184
                    picked: side.chosen === index
                    down: hit.pressed
                    Sign { x: 24; anchors.verticalCenter: parent.verticalCenter; name: good.modelData; size: 104; opacity: good.open ? 1 : 0.4 }
                    Script { x: 144; y: 22; height: 54; text: I18n.tr(Words.GOODS[good.index]); size: 42; color: good.open ? Theme.ink : Theme.muted }
                    Label { x: 144; y: 76; height: 44; text: I18n.tr(bank.goods[good.index] + " im Lager"); font.pixelSize: 32 }
                    Label { x: 144; y: 120; width: parent.width - x - 14; height: 40; text: I18n.tr(side.notes[good.index]); font.pixelSize: 30; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; font.variableAxes: ({ wght: 650, wdth: 95 }) }
                    MouseArea { id: hit; objectName: "tap"; anchors.fill: parent; enabled: good.open; onClicked: side.picked(good.index) }
                }
            }
        }
    }
    Side {
        title: bank.give < 0 ? "Was gibst du?" : "Du gibst " + bank.rates[bank.give]
        prefix: "give."
        chosen: bank.give
        allowed: bank.goods.map((amount, index) => amount >= bank.rates[index])
        notes: bank.rates.map(rate => rate + " gegen 1")
        onPicked: index => { bank.give = index; if (bank.take === index) bank.take = -1 }
    }
    Sign { x: 755; y: 210; name: "weiter"; size: 70 }
    Side {
        x: 850
        title: "Du erhältst 1"
        prefix: "take."
        chosen: bank.take
        allowed: bank.goods.map((amount, index) => amount < bank.limit && index !== bank.give)
        notes: bank.goods.map(amount => amount < bank.limit ? "" : "Lager voll")
        onPicked: index => bank.take = index
    }
    Item {
        y: 488
        MapButton {
            objectName: "bank.trade"
            width: bank.closeX - 12; height: 120
            kind: "haupt"; sign: "tauschen"
            text: bank.ready ? I18n.format("%1 %2 gegen 1 %3",
                [bank.rates[bank.give], I18n.tr(Words.GOODS[bank.give]), I18n.tr(Words.GOODS[bank.take])]) : "Tauschen"
            enabled: bank.ready
            onClicked: bank.traded(Tiles.RESOURCES[bank.give], Tiles.RESOURCES[bank.take])
        }
        MapButton { objectName: "bank.close"; x: bank.closeX; width: bank.closeWidth; height: 120; sign: "schliessen"; text: "Schliessen"; onClicked: bank.closed() }
        MapButton { objectName: "bank.undo"; x: 1244; width: 336; height: 120; sign: "zurueck"; text: "Zurücknehmen"; textSize: 32; enabled: bank.canUndo; onClicked: bank.undoRequested() }
    }
}

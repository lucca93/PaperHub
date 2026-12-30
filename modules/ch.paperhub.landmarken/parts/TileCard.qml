import QtQuick
import PaperHub 1.4
import "../rules/tiles.mjs" as Tiles
import "texts.mjs" as Texts
import "look.mjs" as Look

// A tile of the display or of the reserve slot: large image, next to it the yield, below it name and benefit of the landmark
Plate {
    id: card
    property int tile: -1               // -1 = empty
    property int rot: 0
    property bool usable: true          // fits somewhere on the map
    property bool reserve: false
    property var kinds: []              // buildings that exist in this game
    signal clicked()
    readonly property var info: tile < 0 ? null : Tiles.TILES[tile]
    height: 276

    TileArt {
        x: 16; y: 14
        visible: card.tile >= 0
        tile: card.tile
        rot: card.rot
        size: 178
        opacity: card.usable ? 1 : 0.45
    }
    Column {
        x: 208; y: 14; width: card.width - x - 14
        visible: card.tile >= 0
        spacing: 2
        Repeater {
            model: card.info ? card.info.gain.map((amount, i) => ({ amount: amount, sign: Tiles.RESOURCES[i] })).filter(one => one.amount) : []
            Row {
                required property var modelData
                spacing: 6
                Sign { name: parent.modelData.sign; size: 58 }
                Label { height: 58; text: I18n.tr("+" + parent.modelData.amount); role: "heading"; font.pixelSize: 40 }
            }
        }
    }
    Sign { visible: card.reserve && card.tile >= 0; anchors { right: parent.right; rightMargin: 14 } y: 14; name: "merken"; size: 56 }
    Script {
        objectName: "title"
        x: 16; y: 194; width: card.width - 30; height: 42
        visible: card.tile >= 0
        text: I18n.tr(card.info ? card.info.name : "")
        size: 36
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
    }
    Label {
        x: 16; y: 232; width: card.width - 30; height: 34
        visible: card.tile >= 0
        role: "caption"
        color: card.usable ? Theme.ink : Look.RED
        text: I18n.tr(!card.info ? "" : !card.usable ? "Passt zurzeit nirgends" : card.info.landmark ? Texts.landmarkHint(card.info.landmark, card.kinds) : "")
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
    }
    Column {
        anchors.centerIn: parent
        visible: card.tile < 0
        spacing: 12
        Sign { anchors.horizontalCenter: parent.horizontalCenter; name: card.reserve ? "merken" : "stapel"; size: 84; opacity: 0.5 }
        Label { width: card.width - 50; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.WordWrap; role: "caption"; color: Theme.muted; text: I18n.tr(card.reserve ? "Dein Merkplatz ist frei" : "Kein Plättchen mehr") }
    }
    MouseArea { objectName: "tap"; anchors.fill: parent; enabled: card.tile >= 0; onClicked: card.clicked() }
}

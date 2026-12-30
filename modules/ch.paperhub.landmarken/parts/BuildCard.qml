import QtQuick
import PaperHub 1.4
import "../rules/buildings.mjs" as Buildings
import "look.mjs" as Look

// A possible building: image, name, cost, points and whether it is affordable. A masterpiece carries a dark band.
// flat is the low form for two rows, when more than six buildings are on offer.
Plate {
    id: card
    property var option: ({ building: "hof", work: false, landmark: false, points: 0, cost: [0, 0, 0, 0], missing: [0, 0, 0, 0], affordable: false, trade: false })     // from buildOptions
    property bool flat: false
    signal clicked()
    readonly property bool narrow: width < 290      // with six buildings side by side
    readonly property bool possible: option.affordable || option.trade
    readonly property bool free: !option.cost.some(amount => amount > 0)
    height: flat ? 132 : 276

    Rectangle {
        visible: card.option.work
        x: 9; y: card.flat ? 6 : 144; width: parent.width - 18; height: card.flat ? 40 : 48
        color: Theme.ink
    }
    Image {
        x: card.flat ? 12 : (parent.width - width) / 2 - 34; y: card.flat ? 48 : 10
        width: card.flat ? 76 : 132; height: width
        source: Look.sized(Look.buildingArt(card.option.building), true)
        opacity: card.possible ? 1 : 0.5
    }
    Points { anchors { right: parent.right; rightMargin: 14 } y: card.flat ? 48 : 10; text: "+" + card.option.points; size: card.flat ? 34 : 40 }
    Sign {
        x: card.flat ? 96 : parent.width - width - 16; y: card.flat ? 50 : 62
        name: card.option.work ? "werk" : card.option.landmark ? "haken" : ""
        size: card.flat ? 32 : 44
    }
    Script {
        objectName: "title"
        x: 14; y: card.flat ? 4 : 146; width: parent.width - 28; height: 44
        horizontalAlignment: Text.AlignHCenter
        text: I18n.tr(Buildings.kindOf(card.option.building).name)
        color: card.option.work ? Look.PLATE : Theme.ink
        size: card.flat ? 32 : 36
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
    }
    Goods {
        objectName: "cost"
        x: card.flat ? 94 : (parent.width - width) / 2; y: card.flat ? 90 : 194
        visible: !card.free
        amounts: card.option.cost
        missing: card.option.missing
        size: card.flat ? 28 : card.narrow ? 30 : 36
        spacing: card.flat ? 2 : card.narrow ? 4 : 8
    }
    Label { x: card.flat ? 94 : 0; width: parent.width - x; y: card.flat ? 88 : 194; height: 36; horizontalAlignment: card.flat ? Text.AlignLeft : Text.AlignHCenter; visible: card.free; text: I18n.tr("Kostenlos"); font.pixelSize: 30 }
    Label {
        x: 10; y: 230; width: parent.width - 20; height: 36
        visible: !card.flat
        horizontalAlignment: Text.AlignHCenter
        role: "caption"
        color: card.option.affordable ? Theme.ink : Look.RED
        text: I18n.tr(card.option.affordable ? "Bezahlbar" : card.option.trade ? "Mit Tausch" : "Zu teuer")
    }
    MouseArea { objectName: "tap"; anchors.fill: parent; onClicked: card.clicked() }
}

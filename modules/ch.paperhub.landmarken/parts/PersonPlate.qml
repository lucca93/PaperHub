import QtQuick
import PaperHub 1.4
import "../rules/characters.mjs" as Characters
import "../rules/gifts.mjs" as Gifts
import "pages.mjs" as Pages
import "setup.mjs" as Setup

// Who plays chapters and Maps of the Day: portrait, name, coat of arms and, with gifts, the gift. A tap opens the selection.
Plate {
    id: plate
    property var person                 // { name, coat, character }
    property bool gifts: false
    signal clicked()

    width: 1500; height: 164
    Face { x: 20; anchors.verticalCenter: parent.verticalCenter; size: 120; player: plate.person }
    Coat { x: 146; anchors.verticalCenter: parent.verticalCenter; size: 88; coat: plate.person.coat }
    NameTag { objectName: "person.name"; x: 248; y: plate.gifts ? 8 : 28; width: 560; height: 64; size: 46; text: I18n.tr(Setup.seatName({ kind: "mensch", name: plate.person.name }, 0)) }
    Label { x: 760; y: plate.gifts ? 8 : 28; width: 400; height: 64; horizontalAlignment: Text.AlignRight; font.pixelSize: 32; text: I18n.tr(Characters.characterById(plate.person.character).name) }
    Label {
        objectName: "person.gift"
        x: 248; y: plate.gifts ? 68 : 92; width: 916; height: plate.gifts ? 84 : 44
        wrapMode: Text.WordWrap
        font.pixelSize: 32
        fontSizeMode: Text.Fit
        minimumPixelSize: 28
        lineHeight: 0.98
        color: plate.gifts ? Theme.ink : Theme.muted
        text: I18n.tr(plate.gifts ? "Gabe «" + Gifts.giftById(plate.person.character).name + "»: " + Pages.tied(Gifts.giftById(plate.person.character).text) : "So sitzt du am Tisch.")
    }
    MapButton { objectName: "person"; x: 1176; y: 24; width: 300; height: 116; text: "Ändern"; onClicked: plate.clicked() }
}

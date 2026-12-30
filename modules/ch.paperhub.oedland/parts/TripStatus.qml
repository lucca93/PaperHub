import QtQuick
import PaperHub 1.4
import "look.mjs" as Look
import "../rules/kern.mjs" as Kern

// Line at the foot of location, puzzle and loot: health, radiation, stew, backpack. The button unfolds the belt.
Item {
    id: status
    property var game: null
    property var view                       // tripView
    property bool open: false
    width: 1524; height: 116

    Sign { y: 30; size: 56; name: "leben" }
    Meter { x: 68; y: 24; width: 390; height: 64; value: status.view.hero.hp; maximum: status.view.hero.hpMax; tone: Look.C.good; text: Kern.thousands(Math.ceil(status.view.hero.hp)) + " / " + Kern.thousands(status.view.hero.hpMax) }
    Sign { x: 486; y: 30; size: 56; name: "strahlung" }
    Txt { x: 550; y: 30; height: 56; verticalAlignment: Text.AlignVCenter; role: "num"; text: I18n.tr(Kern.comma(status.view.hero.rad)); wrapMode: Text.NoWrap }
    Image { x: 660; y: 30; width: 56; height: 56; source: Look.art("dinge/ration.png"); fillMode: Image.PreserveAspectFit; smooth: true; sourceSize: Qt.size(width, height) }
    Txt { x: 726; y: 30; height: 56; verticalAlignment: Text.AlignVCenter; role: "num"; text: I18n.tr(status.view.food.have); wrapMode: Text.NoWrap }
    Sign { x: 836; y: 30; size: 56; name: "rucksack" }
    Txt { x: 904; y: 30; width: 330; height: 56; verticalAlignment: Text.AlignVCenter; role: "strong"; size: 32; color: status.view.bag.over ? Look.C.bad : Look.C.ink; text: I18n.tr(status.view.bag.text + (status.view.bag.over ? ", zu viel" : "")); wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28 }
    Key { objectName: "tour.guertel"; x: 1244; width: 280; height: 116; size: 32; sign: "tat-mittel"; text: "Gürtel"; chosen: status.open; onClicked: status.open = !status.open }
    Rectangle {
        visible: status.open
        y: -height - 12; width: 1524; height: 156; color: Look.C.dim; border.width: 4; border.color: Look.C.ink
        MouseArea { anchors.fill: parent }          // catches taps next to the pouches
        TripBelt { x: 20; y: 20; width: 1484; game: status.game; slots: status.open ? status.view.belt : [] }
    }
}

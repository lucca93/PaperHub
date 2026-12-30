import QtQuick
import PaperHub 1.4
import ".."
import "tankart"
import "style.mjs" as Style

// A piece of the collection, 491 × 350. Owned = coloured on white, missing = blueprint on blue.
// entry from vehicleCards() or partCards(). If a tap leads further (leads), there is an arrow at the bottom right.
Rectangle {
    id: card
    property var entry
    property bool leads: false
    readonly property bool owned: entry ? entry.owned : false
    readonly property bool part: entry ? entry.slot !== undefined : false
    readonly property color front: touch.pressed ? Style.C.white : owned ? Style.C.ink : Style.C.sandLight
    signal clicked()

    implicitWidth: 491
    implicitHeight: 350
    radius: 12
    color: touch.pressed ? Style.C.steel : owned ? Style.C.white : Style.C.plan
    border.color: Style.C.ink
    border.width: owned ? 5 : 4

    Raster { visible: !card.owned && !touch.pressed; anchors.fill: parent; anchors.margins: 4; step: 70; tint: Style.C.planGrid }
    NameLabel {
        objectName: "name"
        x: 22; y: 12; width: parent.width - 44 - (mark.visible ? mark.width + 12 : 0)
        size: 38
        color: card.front
        text: I18n.tr(card.entry ? card.entry.name : "")
    }
    Label {
        x: 22; y: 60; width: parent.width - 44; height: 38
        font.pixelSize: 28
        font.variableAxes: ({ wght: 550, wdth: 82 })
        color: card.owned && !touch.pressed ? Style.C.muted : card.front
        text: I18n.tr(!card.entry ? "" : card.part ? card.entry.slotName + ", " + Style.rarityName(card.entry.rarity).toLowerCase() : card.entry.klass)
    }
    Badge {
        id: mark
        visible: card.entry ? card.entry.collect === true || card.entry.rarity === "einzigartig" : false
        x: parent.width - width - 16; y: 16
        tone: "gelb"
        sign: card.part ? "diamond" : "star"
        text: card.part ? "" : "Sammlerstück"
    }
    Loader {
        x: 24; y: 104; width: parent.width - 48; height: 178
        active: card.entry !== undefined && card.entry !== null
        sourceComponent: card.part ? piece : tank
    }
    Component {
        id: tank
        Item {
            TankArt {
                x: 60; y: 32; width: parent.width - 120; height: parent.height - 32
                look: card.entry.look
                style: card.owned ? "farbe" : "plan"
                paper: Style.C.plan
            }
        }
    }
    Component {
        id: piece
        PartPicture { part: card.entry.id; slot: card.entry.slot; look: card.entry.look; style: card.owned ? "farbe" : "plan"; paper: Style.C.plan }
    }
    Rectangle { x: 22; y: 290; width: parent.width - 44; height: 3; color: card.owned ? Style.C.sandLine : Style.C.planLine }
    Sign { x: 22; y: 304; width: 30; height: 30; name: card.owned ? "check" : card.entry && card.entry.sale ? "shop" : "flag"; tint: card.front }
    Label {
        objectName: "source"
        x: 64; y: 296; width: parent.width - x - (arrow.visible ? 64 : 20); height: 46
        font.pixelSize: 32
        font.variableAxes: ({ wght: 650, wdth: 78 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: card.front
        text: I18n.tr(card.entry ? card.entry.source : "")
    }
    Sign { id: arrow; visible: card.leads; x: parent.width - 54; y: 302; width: 34; height: 34; name: "arrow"; tint: card.front }
    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; enabled: card.leads; onClicked: card.clicked() }
}

import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Card in the garage collection. entry comes from garageCards(): own tank, missing collector's item as an
// outline or the way to the trader.
Item {
    id: card
    property var entry: null
    property bool chosen: false
    signal clicked()
    readonly property bool own: entry.kind === "own"
    readonly property bool missing: entry.kind === "missing"
    readonly property color front: missing && !chosen ? Style.C.white : Style.C.ink
    readonly property int frameY: entry.badge !== "" ? 60 : 12     // the label has its place above the picture
    readonly property bool wide: gauge.advanceWidth > width - 44
    width: 300; height: 344

    Rectangle {
        width: parent.width - 12; height: parent.height
        radius: 10
        color: card.chosen ? Style.C.yellow : touch.pressed ? Style.C.white : card.missing ? Style.C.plan : card.own ? Style.C.sandLight : Style.C.sand
        border.color: card.missing && !card.chosen ? Style.C.planLine : Style.C.ink
        border.width: card.chosen ? 8 : 4
        Rectangle {
            visible: !card.missing || card.chosen
            x: 12; y: card.frameY; width: parent.width - 24; height: 198 - y
            radius: 6
            color: card.missing ? Style.C.plan : Style.C.white
            border.color: Style.C.ink
            border.width: 2
        }
        TankArt {
            visible: card.entry.look !== null
            x: (parent.width - width) / 2
            width: 212; height: width * 176 / 288
            y: 194 - height
            look: card.entry.look
            style: card.missing ? "plan" : "farbe"
            paper: Style.C.plan
        }
        Sign { visible: card.entry.kind === "shop"; anchors.horizontalCenter: parent.horizontalCenter; y: 45; width: 120; height: 120; name: "shop"; tint: Style.C.ink }
        Badge {
            visible: card.entry.badge !== ""
            x: 12; y: 12; height: 42
            tone: card.entry.badge === "Aktiv" ? "oliv" : "stahl"
            sign: card.entry.badge === "Aktiv" ? "check" : card.missing ? "star" : "lock"
            text: card.entry.badge
        }
        NameLabel {
            visible: !card.wide
            x: 16; y: 202; width: parent.width - 32; height: 46
            size: 32
            color: card.front
            text: I18n.tr(card.entry.name)
        }
        // Very wide names wrap instead of running over the edge. In return the line below is dropped.
        Label {
            visible: card.wide
            x: 16; y: 202; width: parent.width - 32; height: 82
            wrapMode: Text.WrapAnywhere
            font.pixelSize: 32
            lineHeight: 0.9
            font.variableAxes: ({ wght: 750, wdth: 76 })
            color: card.front
            text: I18n.tr(card.entry.name)
        }
        TextMetrics { id: gauge; font.family: Theme.sans; font.pixelSize: 28; font.weight: 750; font.variableAxes: ({ wght: 750, wdth: 65 }); text: card.entry.name }
        Label {
            visible: !card.wide
            x: 16; y: 247; width: parent.width - 28; height: 36
            font.pixelSize: 28
            font.variableAxes: ({ wght: 500, wdth: 70 })
            color: card.front
            text: I18n.tr(card.entry.note)
        }
        Bar {
            visible: card.own
            x: 16; y: 295; width: 68; height: 26
            share: card.entry.hp
            tone: card.entry.hp < 0.5 ? Style.C.rust : Style.C.olive
        }
        Label {
            objectName: "health"
            visible: card.own
            x: 92; y: 288; width: 66; height: 40
            font.pixelSize: 28
            font.variableAxes: ({ wght: 700, wdth: 72 })
            color: card.front
            text: I18n.tr(card.entry.health)
        }
        Label {
            objectName: "foot"
            x: card.own ? 160 : 16; y: 288; width: parent.width - x - 14; height: 40
            horizontalAlignment: card.own ? Text.AlignRight : Text.AlignLeft
            font.pixelSize: 28
            font.variableAxes: ({ wght: 700, wdth: 72 })
            color: card.front
            text: I18n.tr(card.entry.foot)
        }
    }
    MouseArea { id: touch; objectName: "tap"; width: parent.width - 12; height: parent.height; onClicked: card.clicked() }
}

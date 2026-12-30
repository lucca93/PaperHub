import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style
import "tankart/colors.mjs" as Colors
import "tankart/camo.mjs" as Camo

// Colour swatch in the paint shop: paint, camouflage pattern or marking colour with name. The state is shown as a sign in the swatch.
Item {
    id: chip
    property string kind: "paint"       // "paint", "camo", "tint"
    property string value
    property string base: "oliv"        // Paint on which a camouflage pattern is shown
    property string title
    property string state2: "frei"      // "frei", "drauf", "kaufen", "gesperrt"
    property bool chosen: false
    signal clicked()
    width: 156; height: 96

    Rectangle {
        anchors.fill: parent
        radius: 8
        color: chip.chosen ? Style.C.yellow : touch.pressed ? Style.C.white : Style.C.sandLight
        border.color: Style.C.ink
        border.width: chip.chosen ? 6 : 3
        Canvas {
            id: swatch
            x: 9; y: 9; width: parent.width - 18; height: 46
            renderStrategy: Canvas.Immediate
            readonly property string look: [chip.kind, chip.value, chip.base, chip.state2, width, height].join()
            onLookChanged: requestPaint()
            onPaint: {
                const ctx = getContext("2d"), w = width, h = height
                ctx.reset()
                const paint = Colors.PAINTS[chip.kind === "paint" ? chip.value : chip.base]
                if (chip.kind === "tint") {
                    ctx.fillStyle = Colors.FIXED.cream
                    ctx.fillRect(0, 0, w, h)
                    ctx.save()
                    ctx.translate((chip.state2 === "drauf" ? w - 38 : w) / 2, h / 2)
                    ctx.scale(1.9, 1.9)
                    ctx.path = Colors.TINTS[chip.value].path
                    ctx.fillStyle = Colors.TINTS[chip.value].color
                    ctx.fill()
                    ctx.restore()
                } else {
                    ctx.fillStyle = paint.base
                    ctx.fillRect(0, 0, w, h)
                    if (chip.kind === "paint") {
                        ctx.fillStyle = paint.light
                        ctx.fillRect(0, 0, w, h * 0.3)
                        ctx.fillStyle = paint.dark
                        ctx.fillRect(0, h * 0.72, w, h * 0.28)
                    }
                    const shapes = chip.kind === "camo" ? Camo.CAMO[chip.value] : null
                    if (shapes) {
                        ctx.save()
                        ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip()
                        ctx.translate(-60, -30)
                        shapes.forEach((shape, i) => { ctx.path = shape; ctx.fillStyle = paint.camo[i]; ctx.fill() })
                        ctx.restore()
                    }
                }
                ctx.strokeStyle = Style.C.ink
                ctx.lineWidth = 3
                ctx.strokeRect(1.5, 1.5, w - 3, h - 3)
            }
        }
        Rectangle {
            visible: chip.state2 !== "frei"
            x: parent.width - width - 9; y: 9
            width: 40; height: 46
            color: chip.state2 === "drauf" ? Style.C.oliveDark : Style.C.steelDark
            border.color: Style.C.ink
            border.width: 3
            Sign { visible: chip.state2 !== "kaufen"; anchors.centerIn: parent; width: 26; height: 26; name: chip.state2 === "drauf" ? "check" : "lock"; tint: Style.C.white }
            Image { visible: chip.state2 === "kaufen"; anchors.centerIn: parent; width: 32; height: 32; source: Qt.resolvedUrl("../../art/campaign/item-geld.svg"); sourceSize: Qt.size(32, 32) }
        }
        NameLabel {
            x: 6; y: 56; width: parent.width - 12; height: 38
            horizontalAlignment: Text.AlignHCenter
            size: 28
            strength: 650
            text: I18n.tr(chip.title)
        }
    }
    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: chip.clicked() }
}

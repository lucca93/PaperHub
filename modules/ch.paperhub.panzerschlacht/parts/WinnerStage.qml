import QtQuick
import PaperHub 1.4
import "ui.mjs" as Ui

// Poster of the winning player: rays, tank on the hill, crest and name.
// winner -1 shows both tanks as wrecks.
Item {
    id: poster
    property var tanks
    property int winner: -1
    property string verdict             // "wins the round"
    property bool grand: false          // Award ceremony at the end of the match
    readonly property var hero: tanks[Math.max(0, winner)]
    width: 900; height: 1620

    Rectangle { anchors.fill: parent; color: Theme.ink }
    Canvas {
        id: rays
        readonly property string look: [poster.winner, poster.grand, poster.hero.color, width].join()
        x: 0; y: 0; width: poster.width; height: 900
        onLookChanged: requestPaint()
        onPaint: {
            const ctx = getContext("2d"), cx = width / 2, cy = 762
            ctx.reset()
            ctx.fillStyle = Theme.paper
            ctx.fillRect(0, 0, width, height)
            ctx.fillStyle = poster.winner < 0 ? Theme.mist : Theme.gold
            const far = 1300, count = 14
            for (let i = 0; i < count; i++) {
                const a = Math.PI + i * Math.PI / count, b = a + Math.PI / count / 2
                ctx.beginPath()
                ctx.moveTo(cx, cy)
                ctx.lineTo(cx + far * Math.cos(a), cy + far * Math.sin(a))
                ctx.lineTo(cx + far * Math.cos(b), cy + far * Math.sin(b))
                ctx.closePath()
                ctx.fill()
            }
            // Hill with hatching
            const top = poster.winner < 0 ? 706 : 664, side = poster.winner < 0 ? 716 : 760
            ctx.beginPath()
            ctx.moveTo(-10, side)
            ctx.bezierCurveTo(180, top + 0.27 * (side - top), 300, top, 450, top)
            ctx.bezierCurveTo(600, top, 760, top + 0.27 * (side - top), 910, side)
            ctx.lineTo(910, 910)
            ctx.lineTo(-10, 910)
            ctx.closePath()
            ctx.fillStyle = "#7cc043"
            ctx.fill()
            ctx.strokeStyle = Theme.ink
            ctx.lineWidth = 7
            ctx.stroke()
            ctx.lineWidth = 4
            ctx.beginPath()
            for (let i = 0; i < 26; i++) {
                const x = 30 + i * 34, y = 770 + (i * 37 % 5) * 24
                ctx.moveTo(x, y)
                ctx.lineTo(x - 18, y + 26)
            }
            ctx.stroke()
        }
    }
    TankPortrait {
        visible: poster.winner >= 0
        anchors.horizontalCenter: parent.horizontalCenter
        y: 678 - height
        zoom: 4.4
        elevation: 28
        type: poster.hero.type
        tint: poster.hero.color
        mirrored: poster.winner === 1
    }
    Repeater {
        model: poster.winner < 0 ? 2 : 0
        TankPortrait {
            required property int index
            x: index === 0 ? 40 : poster.width - width - 40
            y: 716 - height
            zoom: 2.7
            wrecked: true
            mirrored: index === 1
        }
    }
    Rectangle { y: 896; width: parent.width; height: 8; color: Theme.ink }
    Rectangle { x: parent.width - 8; width: 8; height: 904; color: Theme.ink }
    Emblem {
        visible: poster.winner >= 0
        anchors.horizontalCenter: parent.horizontalCenter
        y: 804
        width: 200
        emblem: poster.hero.emblem
        tint: poster.hero.color
        border.color: Theme.white
        border.width: 8
    }
    Row {
        visible: poster.grand && poster.winner >= 0
        anchors.horizontalCenter: parent.horizontalCenter
        y: 850
        spacing: 236
        Repeater { model: 2; Glyph { width: 100; height: 100; name: "star"; tint: Theme.gold } }
    }
    NameLabel {
        objectName: "winner"
        x: 50; y: 1024
        width: poster.width - 100
        size: poster.grand ? 104 : 84
        least: 48
        horizontalAlignment: Text.AlignHCenter
        color: Theme.white
        text: I18n.tr(poster.winner < 0 ? "Unentschieden" : poster.hero.name)
    }
    Label {
        objectName: "verdict"
        x: 50; y: 1160; width: poster.width - 100; height: 80
        role: "title"
        font.pixelSize: 60
        horizontalAlignment: Text.AlignHCenter
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 36
        color: Theme.gold
        text: I18n.tr(poster.verdict)
    }
}

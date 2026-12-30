import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// An award, 661 × 258. entry from awardsOf(). Achieved = coloured medal on a ribbon on a white background,
// open = empty setting on sand with progress, hidden = grey with a lock.
Rectangle {
    id: card
    property var entry
    property var icon: ({ art: "", sign: "" })
    readonly property bool done: entry ? entry.done : false
    readonly property bool veiled: entry ? !entry.done && entry.name === "Noch verborgen" : false
    readonly property color ribbon: !entry ? Style.C.steel : entry.group === "feldzug" ? Style.C.olive : entry.group === "gefecht" ? Style.C.rust : Style.C.steel

    implicitWidth: 661
    implicitHeight: 258
    radius: 12
    color: done ? Style.C.white : veiled ? Style.C.stone : Style.C.sandLight
    border.color: done ? Style.C.ink : Style.C.line
    border.width: done ? 5 : 3

    Canvas {
        id: medal
        readonly property string look: [card.done, card.ribbon].join()
        x: 24; y: 0; width: 148; height: parent.height
        renderStrategy: Canvas.Immediate
        onLookChanged: requestPaint()
        onPaint: {
            const ctx = getContext("2d"), mid = width / 2, low = 164
            ctx.reset()
            ctx.lineJoin = "round"
            ctx.strokeStyle = card.done ? Style.C.ink : Style.C.line
            ctx.lineWidth = card.done ? 5 : 4
            // Ribbon
            ctx.beginPath()
            ctx.moveTo(mid - 38, card.done ? 3 : 2); ctx.lineTo(mid + 38, card.done ? 3 : 2); ctx.lineTo(mid + 38, 78); ctx.lineTo(mid, 106); ctx.lineTo(mid - 38, 78)
            ctx.closePath()
            if (card.done) { ctx.fillStyle = card.ribbon; ctx.fill() }
            ctx.stroke()
            if (card.done) {
                ctx.fillStyle = Style.C.sandLight
                ctx.fillRect(mid - 9, 6, 18, 84)
            }
            // Setting with twelve points
            ctx.beginPath()
            for (let i = 0; i < 24; i++) {
                const r = i % 2 ? 61 : 70, a = i * Math.PI / 12
                ctx.lineTo(mid + r * Math.sin(a), low - r * Math.cos(a))
            }
            ctx.closePath()
            ctx.fillStyle = card.done ? Style.C.yellow : card.color
            ctx.fill()
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(mid, low, 49, 0, 2 * Math.PI)
            ctx.fillStyle = card.done ? Style.C.sandLight : card.color
            ctx.fill()
            ctx.lineWidth = 3
            ctx.stroke()
        }
    }
    Image {
        visible: !card.veiled && card.icon.art !== ""
        x: medal.x + 74 - 34; y: 164 - 34; width: 68; height: 68
        opacity: card.done ? 1 : 0.4
        source: visible ? Qt.resolvedUrl("../../art/campaign/" + card.icon.art + ".svg") : ""
        sourceSize: Qt.size(68, 68)
    }
    Sign {
        visible: card.veiled || card.icon.sign !== ""
        x: medal.x + 74 - 30; y: 164 - 30; width: 60; height: 60
        name: card.veiled ? "lock" : card.icon.sign
        tint: card.done ? Style.C.ink : Style.C.line
    }
    NameLabel {
        objectName: "name"
        x: 196; y: 20; width: parent.width - x - 24
        size: 38
        color: card.done ? Style.C.ink : Style.C.muted
        text: I18n.tr(card.entry ? card.entry.name : "")
    }
    Label {
        x: 196; y: 72; width: parent.width - x - 24; height: 110
        verticalAlignment: Text.AlignTop
        wrapMode: Text.WordWrap
        font.pixelSize: 28
        lineHeight: 0.96
        font.variableAxes: ({ wght: 520, wdth: 84 })
        text: I18n.tr(card.entry ? card.entry.note : "")
    }
    Row {
        visible: card.done
        x: 196; y: parent.height - 62
        spacing: 16
        Badge { sign: "check"; tone: "oliv"; text: "Erreicht" }
        Label { height: 44; font.pixelSize: 28; font.variableAxes: ({ wght: 550, wdth: 80 }); color: Style.C.muted; text: I18n.tr(!card.entry || card.entry.run <= 0 ? "" : "nach Gefecht " + Style.money(card.entry.run)) }
    }
    Item {
        visible: !card.done && !card.veiled
        x: 196; y: parent.height - 62; width: parent.width - x - 24; height: 44
        Bar { id: bar; visible: card.entry ? card.entry.goal > 1 : false; anchors.verticalCenter: parent.verticalCenter; width: 180; share: card.entry ? card.entry.share : 0 }
        Label {
            objectName: "progress"
            x: bar.visible ? 196 : 0; width: parent.width - x; height: parent.height
            font.pixelSize: 32
            font.variableAxes: ({ wght: 700, wdth: 78 })
            text: I18n.tr(!card.entry ? "" : card.entry.goal > 1 ? Style.money(card.entry.now) + " von " + Style.money(card.entry.goal) : "Noch offen")
        }
    }
}

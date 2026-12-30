import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Card in the trader, looks like ItemCard. A trader page shows nine of them, so all small signs lie on
// one single canvas, and the card stays while paging: only ware changes (see shoplist.mjs).
Rectangle {
    id: card
    property var ware: null
    property bool tall: false           // Picture on top and large, details side by side: for tanks
    property bool chosen: false
    signal clicked()

    readonly property var it: ware || ({ name: "", note: "", facts: [], grade: 0, rarity: "normal", price: 0, full: 0, affordable: true, lock: "", badge: "", owned: "", kind: "", art: "", face: "" })
    readonly property bool barred: it.lock !== ""
    readonly property bool grey: barred && it.owned === ""       // What you own stays light, even if the trader does not carry it
    readonly property color front: grey ? Style.C.muted : Style.C.ink
    readonly property int headHeight: 64
    readonly property int footY: height - 66
    readonly property var facts: it.facts

    visible: ware !== null
    implicitWidth: 449
    implicitHeight: tall ? 464 : 304
    radius: 12
    color: grey ? Style.C.stone : Style.C.sandLight

    Rectangle {
        width: parent.width; height: card.headHeight
        topLeftRadius: 12; topRightRadius: 12
        color: card.chosen ? Style.C.yellow : card.grey ? Style.C.line : Style.C.steelDark
        NameLabel {
            x: card.chosen ? 60 : 20
            width: parent.width - x - (card.it.grade > 0 ? 116 : 20); height: parent.height
            size: 36
            strength: 750
            color: card.chosen || card.grey ? Style.C.ink : Style.C.white
            text: I18n.tr(card.it.name)
        }
    }
    Rectangle {
        id: frame
        x: 16; y: card.headHeight + 14
        width: card.tall ? parent.width - 32 : 160
        height: (card.tall ? sheet.y - 4 : card.footY - 12) - y
        color: card.grey ? "transparent" : Style.C.white
        border.color: card.grey ? Style.C.line : Style.C.ink
        border.width: 3
        // Superstructures such as a crane jut out of the drawing's grid and therefore end at the edge of the picture.
        WarePicture { clip: true; anchors.fill: parent; anchors.margins: card.it.art === "tank" ? 4 : 10; anchors.bottomMargin: rare.visible && !card.tall ? 46 : 10; opacity: card.grey ? 0.45 : 1; code: card.it.art === "" ? "" : card.it.art + ":" + card.it.face }
        Rectangle {
            visible: card.it.badge !== ""
            x: -4; y: -4; width: badgeText.implicitWidth + 24; height: 42; radius: 6
            color: Style.C.yellow
            border.color: Style.C.ink
            border.width: 3
            Label { id: badgeText; anchors.centerIn: parent; font.pixelSize: 28; font.variableAxes: ({ wght: 750, wdth: 78 }); text: I18n.tr(card.it.badge) }
        }
        Rectangle {
            id: rare
            visible: card.it.rarity !== "normal"
            x: parent.width - width; y: parent.height - height
            width: Math.max(160, rareText.implicitWidth + 24); height: 42
            color: card.it.rarity === "einzigartig" ? Style.C.rust : Style.C.steelDark
            border.color: Style.C.ink
            border.width: 3
            Label { id: rareText; anchors.centerIn: parent; font.pixelSize: 28; font.variableAxes: ({ wght: 750, wdth: 74 }); color: Style.C.white; text: I18n.tr(Style.rarityName(card.it.rarity, card.it.art === "tank")) }
        }
    }
    Item {
        id: sheet
        x: card.tall ? 18 : 190; y: card.tall ? card.footY - height - 6 : card.headHeight + 8
        width: parent.width - x - 20; height: 42 + (card.tall ? 72 : 114)
        Label {
            width: parent.width; height: 42
            font.pixelSize: 32
            font.variableAxes: ({ wght: 700, wdth: 76 })
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            color: card.front
            text: I18n.tr(card.it.note)
        }
        Repeater {
            model: 3
            Item {
                id: fact
                required property int index
                readonly property var it: card.facts[index] || null
                readonly property real cell: sheet.width / Math.max(1, card.facts.length)
                visible: it !== null
                x: card.tall ? index * cell : 0
                y: 42 + (card.tall ? 0 : index * 38)
                width: card.tall ? cell - 8 : sheet.width; height: card.tall ? 72 : 38
                Label {
                    y: card.tall ? 36 : 0
                    width: parent.width; height: 38
                    font.pixelSize: 28
                    font.variableAxes: ({ wght: 500, wdth: 72 })
                    color: card.front
                    text: I18n.tr(fact.it === null ? "" : fact.it.label)
                }
                Label {
                    id: value
                    width: parent.width; height: 38
                    horizontalAlignment: card.tall ? Text.AlignLeft : Text.AlignRight
                    font.pixelSize: card.tall ? 32 : 28
                    font.variableAxes: ({ wght: 750, wdth: 72 })
                    fontSizeMode: Text.HorizontalFit
                    minimumPixelSize: 28
                    color: card.front
                    text: I18n.tr(fact.it === null ? "" : fact.it.text)
                }
            }
        }
    }

    // --- Footer ---
    Image { visible: !card.barred; x: 16; y: card.footY + 11; width: 46; height: 46; opacity: card.it.affordable ? 1 : 0.45; source: Qt.resolvedUrl("../../art/campaign/item-geld.svg"); sourceSize: Qt.size(46, 46) }
    Label {
        id: price
        objectName: "price"
        visible: !card.barred
        x: 70; y: card.footY + 6; height: 54
        font.pixelSize: 38
        font.variableAxes: ({ wght: 800, wdth: 78 })
        color: card.it.affordable ? Style.C.ink : Style.C.rust
        text: I18n.tr(Style.money(card.it.price))
    }
    Label {
        objectName: "full"
        visible: !card.barred && card.it.full > card.it.price && x + implicitWidth + 16 <= (card.it.owned === "" ? parent.width - 14 : owned.x - 34)
        x: price.x + price.implicitWidth + 12; y: price.y; height: 54
        font.pixelSize: 28
        font.strikeout: true
        font.variableAxes: ({ wght: 500, wdth: 78 })
        color: Style.C.muted
        text: I18n.tr(Style.money(card.it.full))
    }
    Label {
        id: owned
        objectName: "owned"
        visible: card.it.owned !== ""
        x: parent.width - implicitWidth - 18; y: price.y; height: 54
        font.pixelSize: 28
        font.variableAxes: ({ wght: 700, wdth: 76 })
        text: I18n.tr(card.it.owned)
    }
    Label {
        objectName: "lock"
        visible: card.barred
        x: 74; y: price.y; width: (card.it.owned === "" ? parent.width - 14 : owned.x - 46) - x; height: 54
        font.pixelSize: 28
        font.variableAxes: ({ wght: 650, wdth: card.it.owned === "" ? 80 : 74 })
        text: I18n.tr((card.it.owned === "" ? card.it.lock : card.it.lock.replace("Gibt es nur als Belohnung.", "Nur Belohnung")).replace(/\.$/, ""))
    }

    // All signs and lines of the card
    Canvas {
        anchors.fill: parent
        readonly property string look: [card.it.grade, card.chosen, card.grey, card.barred, card.it.affordable, card.it.owned, card.tall, card.facts.map(fact => fact.better).join(""), width, height].join()
        renderStrategy: Canvas.Immediate
        onLookChanged: requestPaint()
        onPaint: {
            const ctx = getContext("2d"), it = card.it, foot = card.footY
            const line = (points, thick, color) => {
                ctx.beginPath()
                for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
                ctx.lineWidth = thick; ctx.strokeStyle = color
                ctx.stroke()
            }
            const check = (x, y, size, color) => line([x, y + size * 0.5, x + size * 0.36, y + size * 0.86, x + size, y + size * 0.1], size * 0.18, color)
            ctx.reset()
            ctx.lineJoin = ctx.lineCap = "round"
            if (card.chosen) check(20, 17, 30, Style.C.ink)
            for (let i = 0; i < 4 && it.grade > 0; i++) {       // rising columns for the level
                const high = 12 + 6 * i, dark = card.chosen || card.grey
                ctx.lineWidth = 3
                ctx.strokeStyle = dark ? Style.C.ink : Style.C.sandLight
                ctx.fillStyle = dark ? Style.C.ink : Style.C.yellow
                ctx.beginPath(); ctx.rect(width - 104 + i * 22, 48 - high, 14, high)
                if (i < it.grade) ctx.fill()
                ctx.stroke()
            }
            ctx.fillStyle = card.grey ? Style.C.line : Style.C.ink
            ctx.fillRect(16, foot, width - 32, 3)
            if (card.barred) {                                  // Lock
                ctx.fillStyle = Style.C.ink
                ctx.fillRect(24, foot + 30, 34, 24)
                ctx.beginPath(); ctx.arc(41, foot + 29, 11, Math.PI, 2 * Math.PI)
                ctx.lineWidth = 5; ctx.strokeStyle = Style.C.ink
                ctx.stroke()
            } else if (!it.affordable) line([18, foot + 54, 58, foot + 14], 6, Style.C.rust)
            if (it.owned !== "") check(owned.x - 34, foot + 22, 24, Style.C.oliveDark)
            if (card.tall) return
            card.facts.forEach((fact, n) => {                   // Arrows before the values
                if (fact.better === 0) return
                const x = sheet.x + sheet.width - (texts.width(fact.text) + 28), y = sheet.y + 42 + n * 38 + 19, up = fact.better > 0
                ctx.fillStyle = card.grey ? card.front : up ? Style.C.green : Style.C.red
                ctx.beginPath()
                ctx.moveTo(x, y + (up ? 8 : -8)); ctx.lineTo(x + 18, y + (up ? 8 : -8)); ctx.lineTo(x + 9, y + (up ? -8 : 8))
                ctx.closePath(); ctx.fill()
            })
        }
    }
    FontMetrics {
        id: texts
        font.family: Theme.sans; font.pixelSize: 28; font.variableAxes: ({ wght: 750, wdth: 72 })
        function width(text) { return advanceWidth(text) }
    }

    // On press only the frame gets thicker, so the change on the display stays small.
    Rectangle {
        anchors.fill: parent
        radius: 12
        color: "transparent"
        border.color: card.grey && !card.chosen && !touch.pressed ? Style.C.muted : Style.C.ink
        border.width: touch.pressed ? 14 : card.chosen ? 9 : 4
    }
    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: card.clicked() }
}

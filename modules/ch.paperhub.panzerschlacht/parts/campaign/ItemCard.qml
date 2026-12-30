import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Card for tanks, parts, projectiles and enemies. The picture comes in from outside as a component and fills its area.
// Locked cards still accept a tap so that the page can show details.
Rectangle {
    id: card
    property string title
    property string note                // Line below the header: class, slot, role
    property Component picture: null
    property string layout: "quer"      // "quer" picture on the left (parts, projectiles), "hoch" picture on top (tanks, enemies)
    property var traits: []             // [{ label, text, better }], from the top, as many as there is room for
    property string rarity: "normal"    // "normal", "selten", "einzigartig"
    property int grade: 0               // Quality level 1 to 4, 0 = none
    property int threat: 0              // Threat 1 to 5 for enemies, 0 = none
    property int price: -1              // below 0 = no price
    property int full: 0                // former price for a discount
    property bool enough: true          // is the money enough
    property string owned               // "Eingebaut", "3 im Lager", see Style.ownedText()
    property string badge               // "Neu", "Angebot"
    property string lock                // Lock reason, empty = free
    property bool chosen: false
    property bool enemy: false          // rust-red header
    signal clicked()

    readonly property bool locked: lock !== ""
    readonly property bool tall: layout === "hoch"
    readonly property color front: locked ? Style.C.muted : Style.C.ink
    readonly property bool footed: locked || price >= 0 || owned !== ""
    readonly property int footY: footed ? height - 72 : height - 8
    readonly property int bodyY: 68

    implicitWidth: 500
    implicitHeight: tall ? 440 : 330
    radius: 12
    color: locked ? Style.C.stone : Style.C.sandLight

    // --- Header ---
    Rectangle {
        width: parent.width; height: card.bodyY
        topLeftRadius: 12; topRightRadius: 12
        color: card.chosen ? Style.C.yellow : card.locked ? Style.C.line : card.enemy ? Style.C.rust : Style.C.steelDark
        readonly property color front: card.chosen || card.locked ? Style.C.ink : Style.C.white
        Sign { visible: card.chosen; x: 18; anchors.verticalCenter: parent.verticalCenter; width: 36; height: 36; name: "check"; tint: Style.C.ink }
        NameLabel {
            x: card.chosen ? 64 : 20
            width: marks.x - x - 12; height: parent.height
            size: 36
            strength: 750
            color: parent.front
            text: I18n.tr(card.title)
        }
        Row {
            id: marks
            x: parent.width - width - 18
            anchors.verticalCenter: parent.verticalCenter
            Pips { visible: card.grade > 0; shape: "stufe"; size: 34; total: 4; count: card.grade; onDark: !card.chosen && !card.locked }
            Pips { visible: card.threat > 0; shape: "gefahr"; size: 28; total: 5; count: card.threat; onDark: !card.chosen && !card.locked }
        }
    }

    // --- Picture and details ---
    Rectangle {
        id: frame
        x: 16; y: card.bodyY + 14
        width: card.tall ? parent.width - 32 : Math.round(parent.width * 0.36)
        height: card.tall ? card.footY - y - 16 - facts.used : card.footY - y - 14
        color: card.locked ? "transparent" : Style.C.white
        border.color: card.locked ? Style.C.line : Style.C.ink
        border.width: 3
        Loader { anchors.fill: parent; anchors.margins: 12; anchors.bottomMargin: card.rarity === "normal" || card.tall ? 12 : 44; opacity: card.locked ? 0.45 : 1; sourceComponent: card.picture }
        Badge { visible: card.badge !== ""; x: -4; y: -4; tone: "gelb"; text: card.badge }
        Badge {
            visible: card.rarity !== "normal"
            x: parent.width - width + 4; y: parent.height - height + 4
            tone: card.rarity === "einzigartig" ? "rost" : "stahl"
            sign: card.rarity === "einzigartig" ? "star" : "diamond"
            text: Style.rarityName(card.rarity, false)
        }
    }
    Column {
        id: facts
        readonly property int space: card.footY - card.bodyY - (card.tall ? 144 : 18)     // portrait: picture at least 120
        readonly property int used: Math.min(space, height)
        x: card.tall ? 18 : frame.x + frame.width + 16
        y: card.tall ? frame.y + frame.height + 8 : card.bodyY + 10
        width: parent.width - x - 16
        Label {
            visible: card.note !== ""
            width: parent.width; height: 42
            font.pixelSize: 32
            font.variableAxes: ({ wght: 700, wdth: 76 })
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            color: card.front
            text: I18n.tr(card.note)
        }
        Repeater {
            model: card.traits
            // A line with name, direction and value. Values that are too long wrap as a sentence.
            Item {
                id: fact
                required property var modelData
                readonly property int better: modelData.better || 0
                readonly property bool wide: factName.implicitWidth + factValue.implicitWidth + (better ? 28 : 10) > width
                width: facts.width; height: wide ? sentence.implicitHeight + 6 : 38
                opacity: y + height <= facts.space ? 1 : 0
                Label { id: factName; visible: !fact.wide; height: 38; font.pixelSize: 28; font.variableAxes: ({ wght: 500, wdth: 72 }); color: card.front; text: I18n.tr(fact.modelData.label) }
                Sign { visible: !fact.wide && fact.better !== 0; x: factValue.x - 26; y: 8; width: 22; height: 22; name: fact.better > 0 ? "up" : "down"; tint: card.locked ? card.front : fact.better > 0 ? Style.C.green : Style.C.red }
                Label { id: factValue; visible: !fact.wide; x: parent.width - width; height: 38; font.pixelSize: 28; font.variableAxes: ({ wght: 750, wdth: 72 }); color: card.front; text: I18n.tr(fact.modelData.text) }
                Label {
                    id: sentence
                    visible: fact.wide
                    y: 3; width: parent.width
                    wrapMode: Text.WordWrap
                    font.pixelSize: 28
                    lineHeight: 0.9
                    font.variableAxes: ({ wght: 600, wdth: 72 })
                    color: card.front
                    text: I18n.tr(fact.modelData.label + ": " + fact.modelData.text.replace(/(\d) /g, "$1\u00A0"))     // Number and unit stay together
                }
            }
        }
    }

    // --- Footer: price and ownership or lock reason ---
    Rectangle { visible: card.footed; x: 16; y: card.footY; width: parent.width - 32; height: 3; color: card.locked ? Style.C.line : Style.C.ink }
    Money {
        id: cost
        objectName: "cost"
        visible: !card.locked && card.price >= 0
        x: 18; y: card.footY + 10
        amount: Math.max(0, card.price); full: card.full; enough: card.enough
        showFull: card.owned === "" || x + longest + 24 <= possession.x      // Ownership takes precedence over the old price
    }
    Row {
        id: possession
        objectName: "owned"
        visible: !card.locked && card.owned !== ""
        x: parent.width - width - 20; y: card.footY + 10
        height: 52
        spacing: 8
        Sign { anchors.verticalCenter: parent.verticalCenter; width: 28; height: 28; name: "check"; tint: Style.C.oliveDark }
        Label { height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 700, wdth: 76 }); color: Style.C.ink; text: I18n.tr(card.owned) }
    }
    Sign { visible: card.locked; x: 22; y: card.footY + 16; width: 42; height: 42; name: "lock"; tint: Style.C.ink }
    Label {
        visible: card.locked
        x: 78; y: card.footY + 4; width: parent.width - x - 16; height: 64
        wrapMode: Text.WordWrap
        font.pixelSize: 28
        lineHeight: 0.86
        font.variableAxes: ({ wght: 650, wdth: 78 })
        color: Style.C.ink
        text: I18n.tr(card.lock)
    }

    // The frame lies on top. On press only it gets thicker, so the change on the display stays small.
    Rectangle {
        anchors.fill: parent
        radius: 12
        color: "transparent"
        border.color: card.locked && !card.chosen && !touch.pressed ? Style.C.muted : Style.C.ink
        border.width: touch.pressed ? 14 : card.chosen ? 9 : 4
    }
    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: card.clicked() }
}

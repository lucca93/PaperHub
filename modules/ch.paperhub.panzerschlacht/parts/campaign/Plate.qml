import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Riveted panel with a drawing header. Children lie in the free area below the header.
Rectangle {
    id: plate
    property string title               // empty = no header
    property string code                // short field on the left of the header, such as a mission number
    property string note                // short information on the right of the header
    property string tone: "sand"        // Surface: "sand", "stahl", "plan"
    property string head: "stahl"       // Header: "stahl" ordinary, "oliv" own side, "rost" enemies and danger
    property bool rivets: true
    property int pad: 28
    default property alias content: inner.data
    readonly property bool dark: tone !== "sand"
    readonly property color front: dark ? Style.C.sandLight : Style.C.ink     // Text colour on the surface
    readonly property int headHeight: title === "" ? 0 : 76
    readonly property int above: headHeight + (rivets && headHeight === 0 ? Math.max(pad, 46) : pad)
    readonly property int chrome: above + (rivets ? Math.max(pad, 46) : pad)     // Height of the panel without its free area

    implicitWidth: 800
    implicitHeight: 600
    radius: 12
    color: tone === "stahl" ? Style.C.steelDark : tone === "plan" ? Style.C.plan : Style.C.sandLight
    border.color: tone === "plan" ? Style.C.planLine : Style.C.ink
    border.width: 4

    Raster {
        visible: plate.tone === "plan"
        x: 4; y: plate.headHeight + 4
        width: parent.width - 8; height: parent.height - y - 4
        step: 80
        tint: Style.C.planGrid
    }
    Rectangle {
        id: band
        readonly property int start: plate.rivets ? 52 : 24
        visible: plate.headHeight > 0
        width: parent.width; height: plate.headHeight
        topLeftRadius: 12; topRightRadius: 12
        color: plate.head === "oliv" ? Style.C.oliveDark : plate.head === "rost" ? Style.C.rust : Style.C.steelDark
        border.color: plate.border.color
        border.width: 4
        Rectangle {
            id: field
            visible: plate.code !== ""
            x: band.start; y: 12
            width: codeText.implicitWidth + 32; height: 52
            color: Style.C.sandLight
            Title { id: codeText; anchors.centerIn: parent; size: 36; color: Style.C.ink; text: I18n.tr(plate.code) }
        }
        Title {
            x: field.visible ? field.x + field.width + 20 : band.start
            width: noteText.x - x - 16; height: parent.height
            size: 38
            color: Style.C.white
            text: I18n.tr(plate.title)
        }
        Label {
            id: noteText
            x: parent.width - band.start - width; height: parent.height
            font.pixelSize: 32
            font.variableAxes: ({ wght: 600, wdth: 85 })
            color: Style.C.sandLight
            text: I18n.tr(plate.note)
        }
    }
    Repeater {
        model: plate.rivets ? 4 : 0
        Rivet {
            required property int index
            readonly property bool upper: index < 2
            x: index % 2 ? plate.width - width - 16 : 16
            y: !upper ? plate.height - height - 16 : plate.headHeight > 0 ? (plate.headHeight - height) / 2 : 16
        }
    }
    Item {
        id: inner
        x: plate.pad; y: plate.above
        width: plate.width - 2 * plate.pad; height: plate.height - plate.chrome
    }
}

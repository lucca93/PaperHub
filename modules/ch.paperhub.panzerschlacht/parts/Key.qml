import QtQuick
import PaperHub 1.4

// Button of the game, light like an ivory key. When disabled, only the outline remains.
// tone: "hell" (ordinary), "gold" (leading button, once per view), "rot" (fire)
Rectangle {
    id: key
    property string text
    property string glyph
    property string tone: "hell"
    property int textSize: 38
    property int glyphSize: 52
    property bool onDark: true      // lies on the dark console
    property color faint: Theme.line // Text of a disabled button on dark
    property bool stacked: false    // Sign above instead of next to the text
    readonly property color face: tone === "gold" ? Theme.gold : tone === "rot" ? Theme.red : Theme.white
    readonly property color front: !enabled ? (onDark ? faint : Theme.muted)
        : area.pressed ? (tone === "hell" ? Theme.white : Theme.ink) : tone === "rot" ? Theme.white : Theme.ink
    signal clicked()

    readonly property real iconWidth: glyph === "" ? 0 : glyphSize
    implicitWidth: Math.max(300, (stacked ? Math.max(iconWidth, caption.implicitWidth)
        : iconWidth + (text !== "" && glyph !== "" ? content.spacing : 0) + caption.implicitWidth) + 80)
    implicitHeight: Theme.touch
    radius: 14
    color: !enabled ? "transparent" : area.pressed ? (tone === "hell" ? Theme.petrol : Theme.white) : face
    border.color: !enabled ? Theme.line : onDark && !area.pressed ? (tone === "rot" ? Theme.white : face) : Theme.ink
    border.width: enabled ? 4 : 2

    Grid {
        id: content
        anchors.centerIn: parent
        columns: key.stacked || key.text === "" || key.glyph === "" ? 1 : 2
        spacing: key.stacked ? 10 : 20
        horizontalItemAlignment: Grid.AlignHCenter
        verticalItemAlignment: Grid.AlignVCenter
        Glyph { visible: key.glyph !== ""; width: key.glyphSize; height: key.glyphSize; name: key.glyph; tint: key.front }
        Label {
            id: caption
            visible: key.text !== ""
            text: I18n.tr(key.text)
            width: Math.min(implicitWidth, Math.max(1, key.width - 20
                - (key.stacked || key.glyph === "" ? 0 : key.iconWidth + content.spacing)))
            font.pixelSize: key.textSize
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            font.weight: 750
            font.variableAxes: ({ wght: 750, wdth: 85 })
            horizontalAlignment: Text.AlignHCenter
            color: key.front
        }
    }
    MouseArea {
        id: area
        objectName: "tap"
        anchors.fill: parent
        onClicked: key.clicked()
    }
}

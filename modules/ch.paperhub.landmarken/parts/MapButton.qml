import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Button in map style. kind: "haupt" dark, "neben" light, "gefahr" with red text and border. stacked puts the word below the icon.
// Font as everywhere: 38, the large main button 46. Smaller only where the game console leaves no room.
Rectangle {
    id: button
    property string text
    property string sign
    property string kind: "neben"
    property bool stacked: false
    property int textSize: stacked ? 30 : kind === "haupt" && height >= 136 ? 46 : 38
    readonly property bool dark: enabled && (kind === "haupt") !== area.pressed
    readonly property color tone: !enabled ? Theme.muted : dark ? Look.PLATE : kind === "gefahr" ? Look.RED : Theme.ink
    signal clicked()

    readonly property real iconWidth: sign !== "" ? symbol.width : 0
    implicitWidth: (stacked ? Math.max(iconWidth, caption.implicitWidth)
        : iconWidth + content.spacing + caption.implicitWidth) + 56
    implicitHeight: 116
    radius: Theme.radius
    color: dark ? Theme.ink : enabled ? Look.PLATE : "transparent"
    border.color: !enabled ? Theme.line : kind === "gefahr" ? Look.RED : Look.FRAME
    border.width: enabled ? 4 : 2
    Rectangle {
        anchors { fill: parent; margins: 9 }
        visible: button.enabled && button.kind === "haupt"
        color: "transparent"
        radius: 3
        border.color: Look.GOLD
        border.width: 2
    }
    Grid {
        id: content
        anchors.centerIn: parent
        columns: button.stacked ? 1 : 2
        spacing: button.stacked ? 2 : button.text !== "" && button.sign !== "" ? 14 : 0
        horizontalItemAlignment: Grid.AlignHCenter
        verticalItemAlignment: Grid.AlignVCenter
        Sign { id: symbol; name: button.sign; light: button.dark; size: button.stacked || button.text === "" ? 60 : Math.max(48, Math.round(button.textSize * 1.2)); opacity: button.enabled ? 1 : 0.45 }
        Label {
            id: caption
            visible: button.text !== ""
            text: I18n.tr(button.text)
            width: Math.min(implicitWidth, Math.max(1, button.width - 16
                - (button.stacked || button.sign === "" ? 0 : button.iconWidth + content.spacing)))
            horizontalAlignment: Text.AlignHCenter
            lineHeight: 0.95
            color: button.tone
            font.pixelSize: button.textSize
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            font.variableAxes: ({ wght: 700, wdth: 85 })
        }
    }
    MouseArea { id: area; objectName: "tap"; anchors.fill: parent; onClicked: button.clicked() }
}

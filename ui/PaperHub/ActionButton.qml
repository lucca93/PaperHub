import QtQuick
import PaperHub 1.4

// Button with a clear outline. The pressed state only inverts its own area.
Rectangle {
    id: button
    property string text
    property string kind: "primary"     // primary | secondary | danger | quiet
    property url iconSource
    property int textSize: 38
    property var colors: Theme.colorsFor(parent)    // GameColors of the game or Theme
    readonly property color accent: kind === "danger" ? colors.danger : kind === "secondary" ? colors.second : colors.ink     // Frame and lettering
    readonly property color fill: kind === "primary" ? colors.accent : accent
    readonly property bool filled: enabled && (kind === "primary") !== area.pressed
    signal clicked()

    implicitWidth: Math.max(300, content.naturalWidth + 80)
    implicitHeight: Theme.touch
    radius: Theme.radius
    color: filled ? fill : enabled && kind !== "primary" ? colors.face : "transparent"
    border.color: enabled ? accent : colors.faint
    border.width: !enabled || kind === "quiet" && !area.pressed ? 2 : 4     // disabled is recognisable even without colour

    Item {
        id: content
        readonly property int iconSpace: icon.visible ? icon.width + 18 : 0
        readonly property real naturalWidth: caption.implicitWidth + iconSpace
        anchors.centerIn: parent
        width: Math.min(naturalWidth, Math.max(0, button.width - 40))
        height: button.height - 16
        Image {
            id: icon
            visible: button.iconSource.toString() !== ""
            source: button.iconSource
            sourceSize: Qt.size(56, 56)
            anchors.verticalCenter: parent.verticalCenter
        }
        Label {
            id: caption
            x: content.iconSpace
            width: Math.max(0, content.width - x)
            height: parent.height
            text: I18n.tr(button.text)
            horizontalAlignment: Text.AlignHCenter
            wrapMode: Text.Wrap
            maximumLineCount: 2
            fontSizeMode: Text.Fit
            minimumPixelSize: 28
            font.pixelSize: button.textSize
            font.weight: 700
            font.variableAxes: ({ wght: 700, wdth: 85 })
            color: !button.enabled ? button.colors.faint : button.filled ? Theme.textOn(button.fill, button.colors) : button.accent
        }
    }
    MouseArea {
        id: area
        objectName: "tap"
        anchors.fill: parent
        onClicked: button.clicked()
    }
}

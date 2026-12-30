import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0

// Header of a game page (since interface 1.2, import PaperHub 1.2).
// "Back" on the left, next to it the title, "Pause" or "Back to library" on the right.
// Places and words are defined only here, so that they are the same in all games.
// Positions itself at the top edge of the page. The signals are named as in GameModule.
Item {
    id: header
    property string title
    property bool canGoBack: false
    property string corner          // "" | "pause" | "library"
    property bool ruled: true       // Line below the header
    property var colors: Theme.colorsFor(parent)    // since 1.3, GameColors of the game or Theme
    signal backRequested()
    signal pauseRequested()
    signal exitRequested()

    x: Theme.margin; y: 48
    width: parent ? parent.width - 2 * Theme.margin : 0
    implicitHeight: Theme.touch + (ruled ? Theme.gap + 8 : 0)

    ActionButton {
        id: backButton
        objectName: "header.back"
        visible: header.canGoBack
        kind: "secondary"
        text: "Zurück"
        colors: header.colors
        // The lock follows the page change: a double tap hits nothing on the new page.
        onClicked: { header.backRequested(); Input.hold(500) }
    }
    Label {     // measures the title at full size
        id: probe
        visible: false
        role: "title"
        text: I18n.tr(titleLabel.text)
    }
    Label {     // titles that are too long are first made smaller, then shortened
        id: titleLabel
        objectName: "header.title"
        x: header.canGoBack ? backButton.width + 2 * Theme.gap : 0
        width: Math.max(0, (cornerButton.visible ? cornerButton.x - 2 * Theme.gap : header.width) - x)
        height: Theme.touch
        role: probe.implicitWidth > width ? "heading" : "title"
        elide: Text.ElideRight
        text: I18n.tr(Theme.unbroken(header.title))
        color: header.colors.ink
    }
    ActionButton {
        id: cornerButton
        objectName: "header." + header.corner
        visible: header.corner === "pause" || header.corner === "library"
        x: header.width - width
        kind: "secondary"
        text: header.corner === "library" ? "Zur Spielebibliothek" : "Pause"
        colors: header.colors
        onClicked: {
            if (header.corner === "library") header.exitRequested()
            else header.pauseRequested()
        }
    }
    Rectangle {
        objectName: "header.rule"
        visible: header.ruled
        y: Theme.touch + Theme.gap
        width: header.width; height: 8
        color: header.colors.ink
    }
}

import QtQuick
import QtQuick.Window
import PaperHub 1.0
import PaperHub.Host 1.0

// Window of the app: orientation, switching games, pause, sleep screen and error handling.
Window {
    id: win
    width: Screen.width
    height: Screen.height
    visible: true
    color: Theme.paper
    title: "PaperHub Games"

    Item {
        anchors.fill: parent
        // "UI" showed the clearest colours in the device test. No effect without an e-ink display.
        Component.onCompleted: {
            const mode = Display.setMode(this, "UI") ? "UI" : "Standard"
            if (!Host.selfTest) Host.note("modus", mode)
        }
        ShellStage {
            anchors.centerIn: parent
            area: Qt.size(win.width, win.height)
        }
    }
}
import QtQuick
import QtQuick.Window
// Renders a QML or image file and saves it as a PNG. Invoked via tools/shot.ps1.
Window {
    id: win
    property var args: { const a = Qt.application.arguments; return a.slice(a.indexOf("--") + 1) }
    width: Number(args[2]); height: Number(args[3]); visible: true; color: "white"
    Item {
        id: stage
        anchors.fill: parent
        Rectangle { anchors.fill: parent; color: "white" }
        Loader {
            anchors.fill: parent
            property bool picture: /\.(svg|png)$/.test(win.args[0])
            sourceComponent: picture ? image : undefined
            source: picture ? "" : win.args[0]
            onStatusChanged: if (status === Loader.Error) { console.error("Load error: " + win.args[0]); Qt.exit(2) }
            onLoaded: {
                if (!picture && win.args[4]) {
                    const p = JSON.parse(win.args[4])
                    for (const k in p) item[k] = p[k]
                }
                grab.start()
            }
        }
    }
    Component { id: image; Image { source: win.args[0]; sourceSize: Qt.size(win.width, win.height); fillMode: Image.PreserveAspectFit } }
    Timer { id: grab; interval: 350; onTriggered: stage.grabToImage(r => { const ok = r.saveToFile(win.args[1]); Qt.exit(ok ? 0 : 3) }) }
}
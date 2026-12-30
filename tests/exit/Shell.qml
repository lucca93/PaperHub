import QtQuick
import QtQuick.Window
import PaperHub.Host 1.0

// Loaded instead of the UI: ends PaperHub while a garbage collection is outstanding.
// Last argument: "ruht", "rechnet" or "endlos" for the worker, "taste" for the way of the power button.
Window {
    id: win
    property var keep: []
    readonly property var how: Qt.application.arguments
    width: 200
    height: 200
    visible: true

    WorkerScript { id: worker; source: "worker.mjs" }
    Component.onCompleted: worker.sendMessage({ ms: how.includes("endlos") ? Infinity : how.includes("rechnet") ? 400 : 0 })
    Timer {
        interval: 100
        running: true
        onTriggered: {
            // So much that the incremental collection starts and is not yet finished when quitting
            for (let i = 0; i < 300000; i++) win.keep.push({ a: [i], b: "x" + i })
            if (win.how.includes("taste")) Power.exitRequested()
            else Host.exitToRemarkable()
        }
    }
}

import QtQuick
import QtQuick.Window
// For each job, lays the ink drawing (SVG) on the wash (PNG) and saves the result.
// Argument after "--": JSON file with { breite, bilder: [{ grund, svg, aus }] }
Window {
    id: win
    width: 200; height: 200; visible: true
    property var auftrag: ({ breite: 1, bilder: [] })
    property int nr: -1
    function weiter() {
        if (++nr >= auftrag.bilder.length) { Qt.exit(0); return }
        const b = auftrag.bilder[nr]
        grund.source = b.grund; tusche.source = b.svg
        if (grund.status !== Image.Ready || tusche.status !== Image.Ready) { console.error("Image missing: " + b.svg); Qt.exit(2); return }
        Qt.callLater(() => blatt.grabToImage(r => { if (r.saveToFile(b.aus)) weiter(); else Qt.exit(3) }))
    }
    Item {
        id: blatt
        width: win.auftrag.breite; height: width
        Image { id: grund; anchors.fill: parent; smooth: false; cache: false }
        Image { id: tusche; anchors.fill: parent; sourceSize: Qt.size(width, height); cache: false }
    }
    Component.onCompleted: {
        const a = Qt.application.arguments, x = new XMLHttpRequest()
        x.open("GET", a[a.indexOf("--") + 1], false); x.send()
        auftrag = JSON.parse(x.responseText)
        weiter()
    }
}

import QtQuick
import QtQuick.Window
// Draws a list of SVG files with transparent background. Called through figuren-stift.mjs.
// The list is JSON: [{ svg: URL, png: path, w, h }]
Window {
    id: win
    property var args: { const a = Qt.application.arguments; return a.slice(a.indexOf("--") + 1) }
    property var list: []
    property int at: 0
    width: 400; height: 300; visible: true
    Item {
        id: stage
        width: picture.width; height: picture.height
        Image { id: picture; cache: false; asynchronous: false }
    }
    function next() {
        if (at >= list.length) { Qt.exit(0); return }
        const job = list[at]
        picture.width = job.w; picture.height = job.h
        picture.sourceSize = Qt.size(job.w, job.h)
        picture.source = job.svg
        if (picture.status !== Image.Ready) { console.error("Image not readable: " + job.svg); Qt.exit(2); return }
        stage.grabToImage(r => { if (!r.saveToFile(job.png)) { Qt.exit(3); return } at++; picture.source = ""; next() }, Qt.size(job.w, job.h))
    }
    Timer { id: begin; interval: 100; onTriggered: win.next() }
    Component.onCompleted: {
        const x = new XMLHttpRequest()
        x.onreadystatechange = () => { if (x.readyState === XMLHttpRequest.DONE) { list = JSON.parse(x.responseText); begin.start() } }
        x.open("GET", args[0]); x.send()
    }
}

import QtQuick
import "tankart"
import "partmarks.mjs" as Marks

// Picture of a particular component: the drawing of its slot, plus at the bottom right the mark from partmarks.mjs.
Item {
    id: view
    property string part                // Id of the part
    property alias slot: art.slot
    property alias look: art.look
    property alias style: art.style
    property alias paper: art.paper
    property int markSize: Math.round(Math.max(28, Math.min(56, height * 0.4)))
    readonly property string mark: Marks.markOf(part)
    implicitWidth: 120
    implicitHeight: 90
    PartArt { id: art; anchors.fill: parent }
    Image {
        objectName: "part.mark"
        visible: view.mark !== ""
        x: Math.min(parent.width - width, (parent.width + art.unit * 120) / 2 - width * 0.6)
        y: Math.min(parent.height - height, (parent.height + art.unit * 90) / 2 - height * 0.8)
        width: view.markSize; height: view.markSize
        sourceSize: Qt.size(view.markSize, view.markSize)
        source: view.mark === "" ? "" : Qt.resolvedUrl("../../art/campaign/" + view.mark + ".svg")
    }
}

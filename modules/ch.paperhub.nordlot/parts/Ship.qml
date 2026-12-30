import QtQuick
import PaperHub 1.0

// Ship from above on length × 1 squares. Horizontally the bow points right, vertically down.
Item {
    id: ship
    property string kind
    property int length: 2
    property int cell: 88
    property bool vertical: false
    property string style: "umriss"     // "umriss" or "farbig"
    property color tint: Theme.ink      // hull colour of the silhouette, anything but navy for dark backgrounds
    readonly property bool inverted: style === "umriss" && !Qt.colorEqual(tint, Theme.ink)
    readonly property url source: kind === "" ? "" : Qt.resolvedUrl("../art/" + (style === "farbig" ? "schiff-" : "umriss-") + kind + ".svg")

    implicitWidth: vertical ? cell : length * cell
    implicitHeight: vertical ? length * cell : cell

    Item {
        id: hull
        width: ship.length * ship.cell
        height: ship.cell
        x: ship.vertical ? ship.cell : 0
        transformOrigin: Item.TopLeft
        rotation: ship.vertical ? 90 : 0

        Image {
            anchors.fill: parent
            visible: !ship.inverted
            source: ship.inverted ? "" : ship.source
            sourceSize: Qt.size(width, height)
        }
        // Swaps hull (navy) and drawing (paper), so that the silhouette stands out on a dark background.
        Canvas {
            readonly property string look: [ship.inverted, ship.source, ship.tint, width].join()
            anchors.fill: parent
            visible: ship.inverted
            onLookChanged: refresh()
            Component.onCompleted: refresh()
            onImageLoaded: requestPaint()
            function refresh() {
                if (!ship.inverted || ship.kind === "" || width <= 0) return
                unloadImage(ship.source)    // otherwise a drawing in the earlier size would remain
                loadImage(ship.source, Qt.size(width, height))
                requestPaint()
            }
            function share(tint, ink, paper) { return Math.max(0, Math.min(1, (tint - ink) / (paper - ink))) }
            onPaint: {
                const ctx = getContext("2d"), t = ship.tint, i = Theme.ink, p = Theme.paper
                ctx.reset()
                if (!ship.inverted || !isImageLoaded(ship.source)) return
                ctx.drawImage(ship.source, 0, 0, width, height)
                for (const [mode, color] of [["qt-difference", p], ["qt-multiply", Qt.rgba(share(t.r, i.r, p.r), share(t.g, i.g, p.g), share(t.b, i.b, p.b), 1)], ["lighter", i]]) {
                    ctx.globalCompositeOperation = mode
                    ctx.fillStyle = color
                    ctx.fillRect(0, 0, width, height)
                }
                ctx.globalCompositeOperation = "destination-in"
                ctx.drawImage(ship.source, 0, 0, width, height)
            }
        }
    }
}

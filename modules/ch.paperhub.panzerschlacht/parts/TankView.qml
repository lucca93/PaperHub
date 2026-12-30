import QtQuick
import PaperHub 1.0
import "ui.mjs" as Ui

// A tank on the field. (x, y) is the ground under the center of the hull in pixels.
// Dimensions of the drawings: hull 144 × 88 with the turret center at (72, 32), barrel 68 × 16 with pivot point (0, 8).
Item {
    id: view
    property string type: "keiler"
    property string tint: "rot"
    property string emblem: ""
    property real tilt: 0           // Degrees, positive = right side lower
    property int angle: 0           // 0 = right, 90 = up, 180 = left
    property bool alive: true
    property bool shield: false
    property bool ghost: false      // Silhouette at the drive target
    readonly property bool mirrored: angle > 90
    readonly property real lean: tilt * Math.PI / 180
    opacity: ghost ? 0.5 : 1

    Image {     // Barrel, behind the turret
        visible: view.alive
        x: Math.round(56 * Math.sin(view.lean)); y: Math.round(-56 * Math.cos(view.lean)) - 8
        width: 68; height: 16
        source: Qt.resolvedUrl("../art/barrel-" + view.type + ".svg")
        sourceSize: Qt.size(136, 32)
        smooth: true
        antialiasing: true
        transform: [
            Scale { origin.y: 8; yScale: view.mirrored ? -1 : 1 },      // Light stays at the top
            Rotation { origin.y: 8; angle: -view.angle }
        ]
    }
    Item {
        x: -72; y: -88
        width: 144; height: 88
        transformOrigin: Item.Bottom
        rotation: view.tilt
        Item {      // Pennant at the rear
            visible: view.alive && !view.ghost && view.emblem !== ""
            x: view.mirrored ? 118 : 26; y: -22
            Rectangle { x: -2; width: 5; height: 70; color: Theme.ink; antialiasing: true }
            Rectangle {
                x: view.mirrored ? 0 : -width; y: 0
                width: 36; height: 32
                color: Ui.colorOf(view.tint)
                border.color: Theme.ink
                border.width: 3
                antialiasing: true
                Image {
                    anchors.centerIn: parent
                    width: 26; height: 26
                    source: view.emblem === "" ? "" : Qt.resolvedUrl("../art/emblem-" + view.emblem + ".svg")
                    sourceSize: Qt.size(64, 64)
                    smooth: true
                }
            }
        }
        Image {     // 4 wider than the hull on both sides, so that the contour has room
            x: -4
            width: 152; height: 88
            source: Qt.resolvedUrl("../art/" + (view.alive ? "tank-" + view.type + "-" + view.tint : "wreck") + ".svg")
            sourceSize: Qt.size(304, 176)
            smooth: true
            antialiasing: true
            transform: Scale { origin.x: 76; xScale: view.mirrored ? -1 : 1 }
        }
    }
    Loader {
        x: -124; y: -142
        active: view.shield && view.alive && !view.ghost
        sourceComponent: Canvas {       // Shield: arc of dashes
            width: 248; height: 150
            renderStrategy: Canvas.Immediate
            onPaint: {
                const ctx = getContext("2d")
                ctx.reset()
                ctx.lineCap = "round"
                for (const pass of [["#ffffff", 17], [Theme.ink, 13], [Theme.gold, 6]]) {
                    ctx.beginPath()
                    for (let a = 188; a < 352; a += 20.5) {
                        const from = a * Math.PI / 180, to = (a + 12) * Math.PI / 180
                        ctx.moveTo(124 + 112 * Math.cos(from), 132 + 118 * Math.sin(from))
                        for (let s = 1; s <= 4; s++) {
                            const t = from + (to - from) * s / 4
                            ctx.lineTo(124 + 112 * Math.cos(t), 132 + 118 * Math.sin(t))
                        }
                    }
                    ctx.strokeStyle = pass[0]
                    ctx.lineWidth = pass[1]
                    ctx.stroke()
                }
            }
        }
    }
}

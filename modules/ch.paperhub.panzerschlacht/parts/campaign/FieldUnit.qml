import QtQuick
import PaperHub 1.0
import ".."
import "tankart/paint.mjs" as Art
import "style.mjs" as Style

// A tank or structure of the campaign on the field. (x, y) is the ground under its center in pixels.
// unit is an entry from tanks[]. Bosses are larger by unit.size, the turret center lies 56 * size above the ground.
Item {
    id: view
    property var unit: null
    property int angle: unit ? unit.angle : 0       // while dragging, the field runs ahead of the rules
    property real tilt: unit ? unit.tilt : 0
    property bool ghost: false                      // Silhouette at the drive target
    readonly property bool building: unit !== null && unit.box !== null
    readonly property bool alive: unit !== null && unit.alive
    readonly property real size: unit ? unit.size : 1
    readonly property bool mirrored: angle > 90
    readonly property real lean: tilt * Math.PI / 180
    // Every view of the rules is a new object. Painting only happens when something about the appearance changes.
    readonly property string dress: unit && !building ? JSON.stringify(unit.look) : ""
    property var look: null
    onDressChanged: look = dress === "" ? null : JSON.parse(dress)
    opacity: ghost ? 0.5 : 1

    Loader {
        active: view.building
        sourceComponent: BuildView {
            kind: view.unit ? view.unit.type : "bunker"
            side: view.unit ? view.unit.side : 0
            share: view.unit ? view.unit.hp / view.unit.maxHp : 1
            angle: view.angle
        }
    }

    Canvas {        // Barrel, behind the turret
        id: barrel
        readonly property real bore: view.look ? Art.artOf(view.look.type).barrel.scale : 1
        readonly property real above: 16 * bore - 16 + 13      // Margin above the grid of the barrel, which grows around its center. Branches and smoke pipes jut out above it.
        readonly property real pivot: (16 + above) / 2
        visible: view.look !== null && view.alive
        x: Math.round(56 * view.size * Math.sin(view.lean)) - 3; y: Math.round(-56 * view.size * Math.cos(view.lean) - pivot)
        width: Math.ceil(68 * bore + 6) + 1; height: Math.ceil(2 * pivot) + 1
        renderStrategy: Canvas.Immediate
        smooth: true
        antialiasing: true
        transform: [
            Scale { origin.y: barrel.pivot; yScale: view.mirrored ? -1 : 1 },      // Light stays at the top
            Rotation { origin.x: 3; origin.y: barrel.pivot; angle: -view.angle }
        ]
        Connections { target: view; function onLookChanged() { barrel.requestPaint() } }
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            if (!view.look) return
            ctx.scale(0.5, 0.5)
            ctx.translate(6, above)
            Art.paintTank(ctx, view.look, { part: "rohr", unit: 0.5 })
        }
    }
    Item {
        visible: view.look !== null
        x: -72 * view.size; y: -88 * view.size
        width: 144 * view.size; height: 88 * view.size
        transformOrigin: Item.Bottom
        rotation: view.tilt
        Item {      // Flag at the rear. The shape distinguishes the sides even without colour.
            id: pole
            objectName: "pole"
            // Bosses have chimneys, towers, pennants at the rear. Their flag stands before these: [from rear, foot above ground, length]
            readonly property var boss: ({ torwart: [34, 46, 94], waldschrat: [34, 60, 76], duenenfuerst: [30, 60, 92], hochofen: [14, 46, 108],
                ruinenkoenig: [34, 60, 76], eiskoloss: [36, 58, 92], korvin: [36, 74, 72] })[view.look ? view.look.type : ""]
            readonly property var spot: boss || [26 * view.size, 88 * view.size - 48, 70]
            visible: view.alive && !view.ghost
            z: boss ? 1 : 0
            x: view.mirrored ? parent.width - spot[0] : spot[0]; y: 88 * view.size - spot[1] - spot[2]
            Rectangle { x: -2; width: 5; height: pole.spot[2]; color: Theme.ink; antialiasing: true }
            Rectangle {
                visible: view.unit !== null && view.unit.side === 0
                x: view.mirrored ? 0 : -width
                width: 38; height: 34
                color: Style.C.green
                border.color: Theme.ink
                border.width: 3
                antialiasing: true
                Image {
                    anchors.centerIn: parent
                    width: 28; height: 28
                    source: view.unit === null || view.unit.emblem === "" ? "" : Qt.resolvedUrl("../../art/emblem-" + view.unit.emblem + ".svg")
                    sourceSize: Qt.size(64, 64)
                    smooth: true
                }
            }
            Canvas {        // Swallowtail with a cross as on the enemy structures
                visible: view.unit !== null && view.unit.side === 1
                x: view.mirrored ? 0 : -width
                width: 46; height: 34
                renderStrategy: Canvas.Immediate
                transform: Scale { origin.x: 23; xScale: view.mirrored ? 1 : -1 }
                onPaint: {
                    const ctx = getContext("2d")
                    ctx.reset()
                    ctx.lineJoin = ctx.lineCap = "round"
                    ctx.beginPath()
                    ctx.moveTo(2, 2); ctx.lineTo(44, 2); ctx.lineTo(32, 17); ctx.lineTo(44, 32); ctx.lineTo(2, 32); ctx.closePath()
                    ctx.fillStyle = Style.C.red
                    ctx.fill()
                    ctx.strokeStyle = Theme.ink
                    ctx.lineWidth = 3.5
                    ctx.stroke()
                    ctx.beginPath()
                    ctx.moveTo(10, 10); ctx.lineTo(23, 24); ctx.moveTo(23, 10); ctx.lineTo(10, 24)
                    ctx.strokeStyle = "#FFF6E3"
                    ctx.lineWidth = 5
                    ctx.stroke()
                }
            }
        }
        TankArt {
            visible: view.alive
            width: parent.width; height: parent.height
            part: "wanne"
            look: view.look
            mirrored: view.mirrored
        }
        Image {
            visible: !view.alive
            x: -4 * view.size
            width: 152 * view.size; height: 88 * view.size
            source: visible ? Qt.resolvedUrl("../../art/wreck.svg") : ""
            sourceSize: Qt.size(304, 176)
            smooth: true
            antialiasing: true
            transform: Scale { origin.x: 76 * view.size; xScale: view.mirrored ? -1 : 1 }
        }
    }

    // --- Status effects -----------------------------------------------------------

    component Sketch: Loader {
        id: sketch
        property real wide: 1
        property real high: 1
        property var picture: null      // function (ctx)
        width: wide; height: high
        sourceComponent: Canvas {
            renderStrategy: Canvas.Immediate
            onPaint: {
                const ctx = getContext("2d")
                ctx.reset()
                ctx.lineCap = ctx.lineJoin = "round"
                sketch.picture(ctx)
            }
        }
    }
    Sketch {        // Shield: arc of dashes
        x: -124; y: -142
        wide: 248; high: 150
        transform: Scale { origin.x: 124; origin.y: 142; xScale: view.size; yScale: view.size }
        active: view.alive && !view.ghost && view.unit.shield
        picture: ctx => {
            for (const pass of [["#ffffff", 17], [Theme.ink, 13], [Theme.gold, 6]]) {
                ctx.beginPath()
                for (let a = 188; a < 352; a += 20.5) {
                    for (let s = 0; s <= 4; s++) {
                        const t = (a + 3 * s) * Math.PI / 180, x = 124 + 112 * Math.cos(t), y = 132 + 118 * Math.sin(t)
                        if (s) ctx.lineTo(x, y)
                        else ctx.moveTo(x, y)
                    }
                }
                ctx.strokeStyle = pass[0]
                ctx.lineWidth = pass[1]
                ctx.stroke()
            }
        }
    }
    Sketch {        // Fire: three flames on the bow, the turret stays clear
        x: (view.mirrored ? -1 : 1) * 40 * view.size - 40; y: -40 * view.size - 62
        wide: 80; high: 76
        active: view.alive && !view.ghost && view.unit.burning > 0
        picture: ctx => {
            const flame = (x, foot, w, h) => {
                ctx.beginPath()
                ctx.moveTo(x, foot - h)
                ctx.bezierCurveTo(x + w * 0.1, foot - h * 0.66, x + w * 0.56, foot - h * 0.56, x + w * 0.5, foot - h * 0.24)
                ctx.bezierCurveTo(x + w * 0.46, foot, x - w * 0.46, foot, x - w * 0.5, foot - h * 0.24)
                ctx.bezierCurveTo(x - w * 0.54, foot - h * 0.48, x - w * 0.16, foot - h * 0.58, x, foot - h)
                ctx.closePath()
            }
            const all = [[17, 70, 28, 42], [63, 70, 28, 46], [40, 72, 40, 66]]
            for (const f of all) {
                flame(f[0], f[1], f[2], f[3])
                ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 10; ctx.stroke()
            }
            for (const f of all) {
                flame(f[0], f[1], f[2], f[3])
                ctx.strokeStyle = Theme.ink; ctx.lineWidth = 6; ctx.stroke()
                ctx.fillStyle = "#F0641E"; ctx.fill()
                flame(f[0], f[1] - 2, f[2] * 0.5, f[3] * 0.52)
                ctx.fillStyle = "#FFD83A"; ctx.fill()
            }
        }
    }
    Sketch {        // Technology disrupted: bolts on both sides of the turret
        x: -78 * view.size; y: view.building ? -view.unit.box.height * 2 - 10 : -100 * view.size
        wide: 156 * view.size; high: 56
        active: view.alive && !view.ghost && view.unit.stunned
        picture: ctx => {
            for (const at of [8, 156 * view.size - 40]) {
                ctx.beginPath()
                ctx.moveTo(at + 20, 4); ctx.lineTo(at + 2, 30); ctx.lineTo(at + 14, 30); ctx.lineTo(at + 8, 52)
                ctx.lineTo(at + 30, 22); ctx.lineTo(at + 17, 22); ctx.lineTo(at + 28, 4); ctx.closePath()
                ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 9; ctx.stroke()
                ctx.strokeStyle = Theme.ink; ctx.lineWidth = 5; ctx.stroke()
                ctx.fillStyle = "#FFD83A"; ctx.fill()
            }
        }
    }
}

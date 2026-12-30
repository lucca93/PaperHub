import QtQuick
import PaperHub 1.0
import "../FieldMath.mjs" as Geo
import "../../rules/campaign/buildings.mjs" as Rules

// A structure on the field. (x, y) is the ground under its center in pixels, as with TankView.
// The drawings come from tools/eisenwall-art/landschaften-bauten.mjs and are twice as large as on screen.
Item {
    id: view
    property string kind: "bunker"
    property int side: 0            // 0 = own side, 1 = enemy
    property real share: 1          // Share of hit points, 0 = destroyed
    property bool alive: share > 0
    property int angle: side === 0 ? 0 : 180    // only for structures with a barrel: 0 = right, 90 = up, 180 = left
    property bool flag: true
    readonly property var build: Rules.buildingById(kind)
    readonly property bool mirrored: build !== null && build.gun !== null ? angle > 90 : side === 1
    // Stage 0 intact, 1 cracks, 2 holes, 3 burning, 4 destroyed
    readonly property int damage: !alive ? 4 : share > 0.8 ? 0 : share > 0.55 ? 1 : share > 0.3 ? 2 : 3
    // This far the structure including its flag juts above the ground, room for labels above it
    readonly property int rise: build === null ? 0 : alive ? Math.max(2 * build.height + 4, flag ? pole.foot + pole.height : 0) : build.height + 40

    // Margin of the drawing in pixels, see FRAME in the tool
    readonly property int wide: build === null ? 0 : 4 * build.half + 40
    readonly property int high: build === null ? 0 : 2 * build.height + 64
    readonly property string art: Qt.resolvedUrl("../../art/campaign/build-" + kind)

    Item {      // Flag behind the structure. Shape and sign distinguish the sides even without colour.
        id: pole
        readonly property var spot: Geo.POLES[view.kind] || [0, 0, 60]
        readonly property int foot: spot[1]
        visible: view.flag && view.alive && view.build !== null
        x: view.mirrored ? -spot[0] : spot[0]; y: -foot - height
        width: 1; height: spot[2]
        Rectangle { x: -3; width: 6; height: parent.height; color: Theme.ink; antialiasing: true }
        Canvas {
            x: view.mirrored ? 0 : -width; y: -2
            width: 54; height: 38
            renderStrategy: Canvas.Immediate
            renderTarget: Canvas.Image
            readonly property bool foe: view.side === 1
            onFoeChanged: requestPaint()
            transform: Scale { origin.x: 27; xScale: view.mirrored ? 1 : -1 }
            onPaint: {
                const ctx = getContext("2d")
                ctx.reset()
                ctx.lineJoin = ctx.lineCap = "round"
                ctx.beginPath()
                ctx.moveTo(3, 3); ctx.lineTo(51, 3)
                if (foe) ctx.lineTo(37, 19)
                ctx.lineTo(51, 35); ctx.lineTo(3, 35); ctx.closePath()
                ctx.fillStyle = foe ? "#C8201A" : "#3F8F4A"
                ctx.fill()
                ctx.strokeStyle = Theme.ink
                ctx.lineWidth = 4
                ctx.stroke()
                ctx.beginPath()
                if (foe) { ctx.moveTo(12, 11); ctx.lineTo(28, 27); ctx.moveTo(28, 11); ctx.lineTo(12, 27) }
                else { ctx.moveTo(35, 19); ctx.arc(27, 19, 8, 0, 6.2832) }
                ctx.strokeStyle = "#FFF6E3"
                ctx.lineWidth = 6
                ctx.stroke()
            }
        }
    }
    Image {     // Barrel, behind the dome
        readonly property var gun: view.build === null ? null : view.build.gun
        visible: gun !== null && view.alive
        y: gun === null ? 0 : -2 * gun.up - 12
        width: 88; height: 24
        source: visible ? view.art + "-rohr.svg" : ""
        sourceSize: Qt.size(176, 48)
        smooth: true
        antialiasing: true
        transform: [
            Scale { origin.y: 12; yScale: view.mirrored ? -1 : 1 },     // Light stays at the top
            Rotation { origin.y: 12; angle: -view.angle }
        ]
    }
    Repeater {      // the structure itself and above it its damage
        model: view.build === null ? [] : view.damage === 4 ? ["-zerstoert"] : view.damage === 0 ? [""] : ["", "-schaden" + view.damage]
        Image {
            required property string modelData
            x: -view.wide / 2; y: 14 - view.high
            width: view.wide; height: view.high
            source: view.art + modelData + ".svg"
            sourceSize: Qt.size(2 * view.wide, 2 * view.high)
            smooth: true
            transform: Scale { origin.x: view.wide / 2; xScale: view.mirrored ? -1 : 1 }
        }
    }
}

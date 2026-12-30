import QtQuick
import PaperHub 1.4
import "FieldMath.mjs" as Geo

// Traces of the last action: trajectories, impacts, drive track, fall and damage.
// stage as in Field: 1 = trajectory only, 2 = impact at full size, 0 = result. After that the trajectory stays
// subtly during the next turn, and small stars leave the crater clear.
Item {
    id: trail
    property var shot: null         // Report of the last shot
    property var act: null          // Report of the last action, often the same one
    property int stage: 0
    property var columns: null      // Terrain for the drive track
    property var taken: []          // Boxes that damage numbers must not cover
    property string hazard: ""
    property bool told: false       // Leave out damage numbers
    property var tanks: []
    // As soon as the next player does something, the star releases the hit tank: that is where they are aiming right now.
    readonly property bool past: quiet && (told || (act !== null && act.kind !== "schuss"))
    readonly property bool quiet: stage === 0
    readonly property var strips: Geo.dashStrips(shot ? shot.paths : [], 24, 17, 180)
    readonly property var peak: Geo.peakOf(shot ? shot.paths : [])
    readonly property var bursts: shot ? shot.bursts.filter(burst => burst.kind !== "leer" && burst.r > 0) : []
    readonly property var moves: quiet && act && act.moved ? act.moved : []
    readonly property var falls: moves.filter(move => dropped(move))
    readonly property var slides: moves.filter(move => !dropped(move))
    readonly property var badges: quiet && act && !told ? layBadges(act, taken) : []

    function onTank(burst) {
        return tanks.some(tank => {
            const size = Geo.sizeOf(tank), side = tank.box ? 2 * tank.box.half + 40 : 110 * size, top = tank.box ? 2 * tank.box.height + 40 : 150 * size
            return tank.alive && !tank.incoming && Math.abs(2 * (burst.x - tank.x)) < side && 2 * (tank.y - burst.y) > -20 && 2 * (tank.y - burst.y) < top
        })
    }
    function dropped(move) { return move.y - move.fromY > 10 && move.y - move.fromY > Math.abs(move.x - move.fromX) }
    function layBadges(report, boxes) {
        const list = [], busy = boxes.concat((report.bursts || []).map(burst => [2 * burst.x - 40, 2 * burst.y - 40, 80, 80]))
        for (const hurt of Geo.hurtOf(report.damage)) {
            const at = report.damage.filter(d => d.player === hurt.player)[0]
            // With up to eight units it also states whom it hit
            const unit = tanks[hurt.player], who = !unit || !unit.look ? "" : unit.own ? "Dein Panzer" : unit.name
            const width = Math.max(186, 114 + 38 * String(hurt.amount).length, who === "" ? 0 : 36 + 15 * who.length), side = at.x > 540 ? -1 : 1
            const box = Geo.place(2 * at.x + (side > 0 ? 92 : -92 - width), 2 * at.y - 150, width, who === "" ? 112 : 146, busy, 10)
            busy.push(box)
            list.push({ box: box, amount: hurt.amount, cause: hurt.cause, who: who })
        }
        return list
    }
    function wordOf(cause) {
        return cause === "direkt" ? "Treffer" : cause === "flaeche" ? "Druckwelle" : cause === "sturz" ? "Sturz" : cause === "brand" ? "Brand"
            : hazard === "lava" ? "Lava" : "Wasser"
    }

    // Drive track, sliding and relocation
    Repeater {
        model: Math.max(2, trail.slides.length)
        FieldDots {
            required property int index
            readonly property var move: trail.slides[index] || null
            most: 34
            size: 13
            tone: Theme.muted
            points: {
                if (!move || !trail.columns || Math.abs(move.x - move.fromX) < 3) return []
                if (trail.act.skill !== "verlegung") {
                    const way = Geo.groundPath(trail.columns, move.x, move.y, move.fromX, 4)
                    return Geo.beads(way.map((value, k) => k % 2 ? value - 4 : value), Math.max(26, 2 * Math.abs(move.x - move.fromX) / 30), most)
                }
                const arc = []      // Jump in a high arc
                for (let s = 0; s <= 24; s++) {
                    const t = s / 24
                    arc.push(move.fromX + (move.x - move.fromX) * t, move.fromY - 20 + (move.y - move.fromY) * t - Math.min(150, move.fromY - 40) * 4 * t * (1 - t))
                }
                return Geo.beads(arc, 44, most)
            }
        }
    }

    // Trajectories in strips so that only small areas repaint
    Repeater {
        model: 12
        Canvas {
            required property int index
            readonly property var strip: trail.strips[index]
            readonly property bool quiet: trail.quiet
            objectName: "trace." + index
            visible: !!strip
            x: 180 * index
            y: strip ? Math.floor(strip.top) - 8 : 0
            width: 180
            height: strip ? Math.ceil(strip.bottom - strip.top) + 18 : 1
            renderStrategy: Canvas.Immediate
            renderTarget: Canvas.Image
            onStripChanged: requestPaint()
            onQuietChanged: if (strip) requestPaint()
            onPaint: {
                const ctx = getContext("2d"), fine = quiet || trail.shot.paths.length > 1
                ctx.reset()
                if (!strip) return
                ctx.translate(-x, -y)
                ctx.lineCap = "round"
                ctx.lineJoin = "round"
                ctx.beginPath()
                for (const points of strip.dashes) {
                    ctx.moveTo(points[0], points[1])
                    for (let k = 2; k < points.length; k += 2) ctx.lineTo(points[k], points[k + 1])
                }
                ctx.strokeStyle = "#ffffff"
                ctx.lineWidth = fine ? 10 : 13
                ctx.stroke()
                ctx.strokeStyle = quiet ? Theme.muted : Theme.ink
                ctx.lineWidth = fine ? 5 : 7
                ctx.stroke()
            }
        }
    }
    Rectangle {     // Trajectory above the edge of the picture
        objectName: "peak"
        visible: trail.peak !== null
        x: trail.peak ? Math.max(10, Math.min(2160 - 10 - width, trail.peak.x - width / 2)) : 0
        y: 6
        width: 58 + rise.implicitWidth; height: 48
        radius: 8
        color: Theme.white
        border.color: trail.quiet ? Theme.muted : Theme.ink
        border.width: 4
        Glyph { x: 8; y: 8; width: 32; height: 32; name: "up"; tint: parent.border.color }
        Label { id: rise; x: 46; height: 48; role: "caption"; font.pixelSize: 30; color: parent.border.color; text: I18n.tr(trail.peak ? trail.peak.height + " m" : "") }
    }

    Repeater {
        model: trail.stage === 1 ? [] : trail.bursts
        FieldBurst {
            required property var modelData
            required property int index
            readonly property real full: 2 * modelData.r
            x: Math.round(2 * modelData.x); y: Math.round(2 * modelData.y)
            objectName: "burst." + index
            visible: !(trail.quiet && modelData.kind === "rauch") && !(trail.past && trail.onTank(modelData))
            kind: modelData.kind
            number: index
            reach: trail.quiet ? Math.max(22, Math.min(36, full * 0.36)) : Math.max(30, full)
        }
    }

    Repeater {      // Fall: arrow next to the tank from the old to the new ground
        model: trail.falls
        Canvas {
            required property var modelData
            readonly property int depth: Math.round(2 * (modelData.y - modelData.fromY))
            x: Math.max(4, Math.min(2160 - 4 - width, 2 * modelData.x + (modelData.x > 980 ? -128 : 88))); y: Math.round(2 * modelData.fromY) - 24
            width: 40; height: Math.max(44, depth) + 24
            renderStrategy: Canvas.Immediate
            renderTarget: Canvas.Image
            onPaint: {
                const ctx = getContext("2d"), foot = height - 6
                ctx.reset()
                ctx.lineJoin = "round"
                ctx.lineCap = "round"
                const arrow = () => {
                    ctx.beginPath()
                    ctx.moveTo(14, 8); ctx.lineTo(26, 8); ctx.lineTo(26, foot - 22); ctx.lineTo(35, foot - 22)
                    ctx.lineTo(20, foot); ctx.lineTo(5, foot - 22); ctx.lineTo(14, foot - 22)
                    ctx.closePath()
                }
                arrow()
                ctx.strokeStyle = Theme.ink
                ctx.lineWidth = 8
                ctx.stroke()
                ctx.fillStyle = Theme.gold
                ctx.fill()
            }
        }
    }

    Repeater {
        model: trail.badges
        Rectangle {
            required property var modelData
            required property int index
            objectName: "damage." + index
            x: modelData.box[0]; y: modelData.box[1]
            width: modelData.box[2]; height: modelData.box[3]
            radius: 10
            color: Theme.white
            border.color: Theme.ink
            border.width: 5
            Label {
                width: parent.width; y: 2; height: 70
                role: "display"
                font.pixelSize: 64
                horizontalAlignment: Text.AlignHCenter
                color: Theme.red
                text: I18n.tr("\u2212" + parent.modelData.amount)
            }
            Label {
                width: parent.width; y: 66; height: 38
                role: "caption"
                font.pixelSize: 28
                horizontalAlignment: Text.AlignHCenter
                text: I18n.tr(trail.wordOf(parent.modelData.cause))
            }
            Label {
                objectName: "damage.who"
                visible: text !== ""
                x: 10; width: parent.width - 20; y: 101; height: 38
                font.pixelSize: 28
                font.variableAxes: ({ wght: 750, wdth: 76 })
                fontSizeMode: Text.HorizontalFit
                horizontalAlignment: Text.AlignHCenter
                text: I18n.tr(parent.modelData.who)
            }
        }
    }
}

import QtQuick
import PaperHub 1.4

// Chart background: depth areas, depth contours, soundings, grid and margin scale.
// Depends only on size and chartSeed, never on ships, and is painted once.
Item {
    id: ground
    property int size: 10
    property int cell: 88
    property int chartSeed: 0
    property int target: -1             // highlights letter and number in the margin scale
    readonly property int margin: 64    // 12 margin mark, 36 labels, 16 graduations with frame
    readonly property int band: 14
    readonly property int span: size * cell
    readonly property string look: [size, cell, chartSeed].join()
    onLookChanged: paper.requestPaint()

    width: span + 2 * margin
    height: width

    // mulberry32: same sequence on every device
    function randomSource(seed) {
        let state = seed * 7919 + 104729
        return () => {
            state = state + 0x6D2B79F5 | 0
            let t = Math.imul(state ^ state >>> 15, 1 | state)
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
            return ((t ^ t >>> 14) >>> 0) / 4294967296
        }
    }
    // depth in metres for x and y from 0 to 1
    function seabed(random) {
        const waves = []
        for (let i = 0; i < 5; i++) {
            const angle = random() * 2 * Math.PI, pace = 3 + 1.5 * i
            waves.push([Math.cos(angle) * pace, Math.sin(angle) * pace, random() * 2 * Math.PI, 1 / (1 + 0.45 * i)])
        }
        return (x, y) => {
            let sum = 0
            for (const w of waves) sum += w[3] * Math.sin(w[0] * x + w[1] * y + w[2])
            return 24 * Math.exp(0.5 * sum)
        }
    }

    Canvas {
        id: paper
        anchors.fill: parent
        onPaint: {
            const ctx = getContext("2d")
            const random = ground.randomSource(22 + 2 * ground.chartSeed)   // 0 and 1 give two selected charts
            const depth = ground.seabed(random)
            ctx.reset()
            ctx.fillStyle = Theme.paper
            ctx.fillRect(0, 0, width, height)
            ctx.save()
            ctx.translate(ground.margin, ground.margin)
            contours(ctx, depth)
            soundings(ctx, depth, random)
            lines(ctx)
            ctx.restore()
            scale(ctx)
        }

        // Marching squares: for each level fills the shallower area and draws the depth contour.
        function contours(ctx, depth) {
            const parts = 60, step = ground.span / parts, z = []
            for (let i = 0; i <= parts; i++) {
                const row = []
                for (let j = 0; j <= parts; j++) row.push(depth(j / parts, i / parts))
                z.push(row)
            }
            ctx.lineWidth = 2
            ctx.strokeStyle = "#78AAA9"
            for (const [level, tint] of [[50, ""], [30, ""], [20, "#E3EDE7"], [11, "#C6DCD8"]]) {
                const strokes = []
                ctx.beginPath()
                for (let i = 0; i < parts; i++) {
                    let from = 0    // start of a strip entirely below the level
                    for (let j = 0; j <= parts; j++) {
                        const corners = j < parts ? [[j, i, z[i][j]], [j + 1, i, z[i][j + 1]], [j + 1, i + 1, z[i + 1][j + 1]], [j, i + 1, z[i + 1][j]]] : []
                        const below = corners.filter(corner => corner[2] < level).length
                        if (below === 4) continue
                        if (tint !== "" && j > from) ctx.rect(from * step, i * step, (j - from) * step, step)
                        from = j + 1
                        if (below === 0) continue
                        const shape = [], cuts = []
                        for (let k = 0; k < 4; k++) {
                            const a = corners[k], b = corners[(k + 1) % 4]
                            if (a[2] < level) shape.push([a[0] * step, a[1] * step])
                            if (a[2] < level === b[2] < level) continue
                            const t = (level - a[2]) / (b[2] - a[2])
                            const cut = [(a[0] + (b[0] - a[0]) * t) * step, (a[1] + (b[1] - a[1]) * t) * step]
                            shape.push(cut)
                            cuts.push(cut)
                        }
                        for (let k = 0; k < cuts.length; k += 2) strokes.push([cuts[k], cuts[k + 1]])
                        if (tint === "") continue
                        ctx.moveTo(shape[0][0], shape[0][1])
                        for (let k = 1; k < shape.length; k++) ctx.lineTo(shape[k][0], shape[k][1])
                        ctx.closePath()
                    }
                }
                if (tint !== "") {
                    ctx.fillStyle = tint
                    ctx.fill()
                }
                ctx.beginPath()
                for (const [a, b] of strokes) {
                    ctx.moveTo(a[0], a[1])
                    ctx.lineTo(b[0], b[1])
                }
                ctx.stroke()
            }
        }
        // Soundings always lie entirely within one square and never on a depth contour.
        function soundings(ctx, depth, random) {
            ctx.fillStyle = "#6F9FA1"
            ctx.textBaseline = "alphabetic"
            for (let i = 0; i < ground.size * ground.size; i++) {
                const wanted = random() < 0.5
                const x = i % ground.size * ground.cell + 7 + (ground.cell - 53) * random()
                const y = (Math.floor(i / ground.size) + 0.42 + 0.44 * random()) * ground.cell
                const metres = depth((x + 16) / ground.span, (y - 9) / ground.span)
                const ends = [-6, 44].map(shift => depth((x + shift) / ground.span, (y - 6) / ground.span))
                if (!wanted || [11, 20, 30, 50].some(level => Math.min(...ends) < level * 1.06 && Math.max(...ends) > level * 0.94)) continue
                const whole = Math.floor(metres)
                ctx.font = "italic 28px '" + Theme.serif + "'"
                ctx.fillText(whole, x, y)
                if (whole >= 20) continue
                const advance = ctx.measureText(whole).width
                ctx.font = "italic 20px '" + Theme.serif + "'"
                ctx.fillText(Math.floor(metres * 10) % 10, x + advance + 1, y + 6)
            }
        }
        function lines(ctx) {
            ctx.fillStyle = "#8FA9AC"
            for (let i = 1; i < ground.size; i++) {
                ctx.fillRect(i * ground.cell - 1, 0, 2, ground.span)
                ctx.fillRect(0, i * ground.cell - 1, ground.span, 2)
            }
        }
        // Two segments per square, bounded by one line outside and inside.
        function scale(ctx) {
            const m = ground.margin, b = ground.band, s = ground.span, half = ground.cell / 2
            ctx.fillStyle = Theme.white
            ctx.fillRect(m - b, m - b, s + 2 * b, b)
            ctx.fillRect(m - b, m + s, s + 2 * b, b)
            ctx.fillRect(m - b, m, b, s)
            ctx.fillRect(m + s, m, b, s)
            ctx.fillStyle = Theme.ink
            for (let i = 0; i < ground.size; i++) {
                const from = Math.round(m + i * ground.cell), length = Math.round(half)
                ctx.fillRect(from, m - b, length, b)
                ctx.fillRect(from, m + s, length, b)
                ctx.fillRect(m - b, from, b, length)
                ctx.fillRect(m + s, from, b, length)
            }
            ctx.strokeStyle = Theme.ink
            ctx.lineWidth = 3
            ctx.strokeRect(m - 1.5, m - 1.5, s + 3, s + 3)
            ctx.strokeRect(m - b - 1.5, m - b - 1.5, s + 2 * b + 3, s + 2 * b + 3)
        }
    }

    // labels: top, bottom, left, right
    Repeater {
        model: 4 * ground.size
        Item {
            required property int index
            readonly property int side: Math.floor(index / ground.size)
            readonly property int place: index % ground.size
            readonly property bool column: side < 2
            readonly property bool marked: ground.target >= 0 && place === (column ? ground.target % ground.size : Math.floor(ground.target / ground.size))
            readonly property int along: ground.margin + place * ground.cell + (ground.cell - width) / 2
            readonly property int across: side % 2 === 0 ? 12 : ground.width - 12 - 36
            width: column ? 52 : 36; height: 36
            x: column ? along : across
            y: column ? across : ground.margin + place * ground.cell + (ground.cell - height) / 2
            Rectangle {     // row and column of the target, with a gap to the margin mark
                visible: parent.marked
                anchors.centerIn: parent
                width: parent.column ? 52 : 28; height: parent.column ? 28 : 40
                color: Theme.ink
            }
            Label {
                anchors.centerIn: parent
                text: I18n.tr(parent.column ? String.fromCharCode(65 + parent.place) : parent.place + 1)
                color: parent.marked ? Theme.white : Theme.ink
                font.pixelSize: 28
                font.weight: 700
                font.variableAxes: ({ wght: 700, wdth: text.length > 1 ? 62 : 75 })
            }
        }
    }
}

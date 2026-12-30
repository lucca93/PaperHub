import QtQuick
import PaperHub 1.0

// Small single-colour sign. Drawn instead of loaded, so that it is right on a light and a dark background.
// All shapes lie in a box of 48 × 48.
Canvas {
    id: glyph
    property string name
    property color tint: Theme.ink
    readonly property var shapes: ({
        left: { fill: ["M34 6 L10 24 L34 42 Z"] },
        right: { fill: ["M14 6 L38 24 L14 42 Z"] },
        up: { fill: ["M6 34 L24 10 L42 34 Z"] },
        minus: { fill: ["M8 20 L40 20 L40 28 L8 28 Z"] },
        plus: { fill: ["M20 8 L28 8 L28 20 L40 20 L40 28 L28 28 L28 40 L20 40 L20 28 L8 28 L8 20 L20 20 Z"] },
        check: { line: ["M8 25 L20 37 L41 11"], width: 7 },
        cross: { line: ["M11 11 L37 37", "M37 11 L11 37"], width: 7 },
        lock: { fill: ["M10 21 L38 21 L38 43 L10 43 Z"], line: ["M16 21 L16 14 C16 3 32 3 32 14 L32 21"], width: 5 },
        fuel: { fill: ["M24 4 C24 4 8 22 8 31 C8 39 15 45 24 45 C33 45 40 39 40 31 C40 22 24 4 24 4 Z"] },
        shield: { fill: ["M24 4 L41 10 L41 23 C41 34 34 41 24 45 C14 41 7 34 7 23 L7 10 Z"] },
        heart: { fill: ["M24 43 C8 31 4 23 4 16 C4 8 10 5 15 5 C20 5 23 8 24 11 C25 8 28 5 33 5 C38 5 44 8 44 16 C44 23 40 31 24 43 Z"] },
        dice: { line: ["M8 8 L40 8 L40 40 L8 40 Z"], width: 5, dots: [16, 16, 32, 16, 24, 24, 16, 32, 32, 32] },
        drive: { fill: ["M2 24 L14 12 L14 19 L34 19 L34 12 L46 24 L34 36 L34 29 L14 29 L14 36 Z"] },
        shell: { fill: ["M10 15 L27 15 C36 15 43 21 45 24 C43 27 36 33 27 33 L10 33 Z", "M2 13 L7 13 L7 35 L2 35 Z"] },
        aim: { line: ["M24 10 C32 10 38 16 38 24 C38 32 32 38 24 38 C16 38 10 32 10 24 C10 16 16 10 24 10 Z", "M24 3 L24 15", "M24 33 L24 45", "M3 24 L15 24", "M33 24 L45 24"], width: 4 },
        power: { fill: ["M3 42 L12 42 L12 32 L3 32 Z", "M15 42 L24 42 L24 23 L15 23 Z", "M27 42 L36 42 L36 14 L27 14 Z", "M39 42 L46 42 L46 5 L39 5 Z"] },
        flame: { fill: ["M24 2 C27 12 40 18 40 31 C40 40 33 46 24 46 C15 46 8 40 8 31 C8 24 13 21 14 14 C18 17 20 20 20 23 C24 18 25 10 24 2 Z"] },
        skill: { fill: ["M27 2 L9 27 L22 27 L18 46 L39 19 L26 19 Z"] },
        star: { fill: ["M24 3 L30 18 L46 19 L34 29 L38 45 L24 36 L10 45 L14 29 L2 19 L18 18 Z"] },
        pause: { fill: ["M12 8 L20 8 L20 40 L12 40 Z", "M28 8 L36 8 L36 40 L28 40 Z"] },
        wind: { line: ["M3 17 L28 17 C36 17 36 6 29 6 C25 6 23 9 24 12", "M3 25 L38 25 C46 25 46 37 38 37 C34 37 32 34 33 31", "M3 33 L20 33 C27 33 27 43 20 43"], width: 4 }
    })
    readonly property var names: Object.keys(shapes)
    readonly property string look: [name, tint, width, height].join()
    width: 48; height: 48
    onLookChanged: requestPaint()
    onPaint: {
        const ctx = getContext("2d"), shape = shapes[name]
        ctx.reset()
        if (!shape) return
        const size = Math.min(width, height)
        ctx.translate((width - size) / 2, (height - size) / 2)
        ctx.scale(size / 48, size / 48)
        ctx.fillStyle = tint
        ctx.strokeStyle = tint
        ctx.lineWidth = shape.width || 4
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        for (const outline of shape.fill || []) { trace(ctx, outline); ctx.fill() }
        for (const outline of shape.line || []) { trace(ctx, outline); ctx.stroke() }
        for (let i = 0; i < (shape.dots || []).length; i += 2) {
            ctx.beginPath()
            ctx.arc(shape.dots[i], shape.dots[i + 1], 3.6, 0, 2 * Math.PI)
            ctx.fill()
        }
    }
    // M, L, C and Z with absolute values are enough for all signs.
    function trace(ctx, outline) {
        const words = outline.split(" ")
        const at = i => Number(words[i].replace(/^[MLC]/, ""))
        ctx.beginPath()
        for (let i = 0; i < words.length;) {
            const kind = words[i][0]
            if (kind === "Z") { ctx.closePath(); i++ }
            else if (kind === "M") { ctx.moveTo(at(i), at(i + 1)); i += 2 }
            else if (kind === "C") { ctx.bezierCurveTo(at(i), at(i + 1), at(i + 2), at(i + 3), at(i + 4), at(i + 5)); i += 6 }
            else { ctx.lineTo(at(i), at(i + 1)); i += 2 }
        }
    }
}

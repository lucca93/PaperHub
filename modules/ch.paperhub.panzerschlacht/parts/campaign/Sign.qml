import QtQuick
import ".."

// Glyph with the additional signs of the campaign. Also knows all names from Glyph.
Glyph {
    id: sign
    readonly property var more: ({
        down: { fill: ["M6 14 L24 38 L42 14 Z"] },
        arrow: { line: ["M5 24 L41 24", "M28 10 L42 24 L28 38"], width: 6 },
        same: { fill: ["M8 14 L40 14 L40 21 L8 21 Z", "M8 27 L40 27 L40 34 L8 34 Z"] },
        swap: { line: ["M8 16 L38 16", "M29 7 L39 16 L29 25", "M40 33 L10 33", "M19 24 L9 33 L19 42"], width: 5 },
        diamond: { fill: ["M24 3 L42 24 L24 45 L6 24 Z"] },
        warn: { line: ["M24 6 L44 41 L4 41 Z", "M24 19 L24 27"], width: 5, dots: [24, 34] },
        info: { line: ["M24 4 C35 4 44 13 44 24 C44 35 35 44 24 44 C13 44 4 35 4 24 C4 13 13 4 24 4 Z", "M24 23 L24 34"], width: 5, dots: [24, 14] },
        crown: { fill: ["M6 39 L3 13 L15 23 L24 7 L33 23 L45 13 L42 39 Z"] },
        map: { line: ["M4 11 L17 6 L31 12 L44 7 L44 37 L31 42 L17 36 L4 41 Z", "M17 6 L17 36", "M31 12 L31 42"], width: 4 },
        garage: { line: ["M4 42 L4 18 L24 6 L44 18 L44 42", "M12 42 L12 24 L36 24 L36 42", "M12 33 L36 33"], width: 4.5 },
        shop: { fill: ["M8 5 L40 5 L46 20 L2 20 Z"], line: ["M7 22 L7 42 L41 42 L41 22", "M7 32 L41 32"], width: 4.5 },
        tree: { line: ["M24 36 L24 26 L10 26 L10 16", "M24 26 L38 26 L38 16", "M24 26 L24 14"], width: 4,
            fill: ["M4 5 L16 5 L16 16 L4 16 Z", "M18 5 L30 5 L30 16 L18 16 Z", "M32 5 L44 5 L44 16 L32 16 Z", "M17 34 L31 34 L31 45 L17 45 Z"] },
        file: { line: ["M8 4 L40 4 L40 44 L8 44 Z", "M15 26 L33 26", "M15 34 L33 34"], width: 4.5, fill: ["M15 11 L33 11 L33 18 L15 18 Z"] },
        wrench: { fill: ["M30 4 C36 2 42 4 45 8 L36 13 L38 19 L46 18 C45 26 37 30 30 27 L14 44 C9 47 3 41 5 36 L22 19 C20 13 23 6 30 4 Z"] },
        flag: { fill: ["M12 5 L42 13 L12 25 Z"], line: ["M10 4 L10 45"], width: 5 }
    })
    // Runs after Glyph's onPaint, which leaves unknown names empty.
    onPaint: {
        const shape = more[name]
        if (!shape) return
        const ctx = getContext("2d"), size = Math.min(width, height)
        ctx.reset()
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
            ctx.arc(shape.dots[i], shape.dots[i + 1], 3.2, 0, 2 * Math.PI)
            ctx.fill()
        }
    }
}

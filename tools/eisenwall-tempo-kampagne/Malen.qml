import QtQuick
import "@OLD@/tankart/paint.mjs" as Old
import "@PARTS@/tankart/paint.mjs" as New

// Paint time per tank in ms, two versions alternately on surfaces at real size. Without alt= both are the same.
// "Befehle" is the JavaScript including reading the paths, "Pixel" the painting of the collected commands.
Item {
    id: probe
    width: 1300; height: 900
    readonly property var full: ({ neben: "rakete", motor: "reaktor", kanone: "spule", panzerung: "keramik", fahrwerk: "balken", ketten: "breit", ziel: "radar",
        lager: "magazin", tank: "panzertank", schutz: ["nebel", "schild"], modul: ["kran", "batterie", "spaten"] })
    property int missing: 3
    Repeater {
        model: [0.5, 1, 3.4]
        Canvas {
            required property real modelData
            width: 361 * modelData; height: 241 * modelData
            renderStrategy: Canvas.Immediate
            onPaint: {
                const ctx = getContext("2d"), unit = modelData
                for (const mode of ["nackt", "voll", "tarn", "plan"]) {
                    const sum = [[0, 0], [0, 0]]
                    for (const type of @TYPES@) {
                        const look = { type: type, paint: "oliv", camo: mode === "tarn" ? "raster" : "keine", tint: "rot", mounts: mode === "nackt" ? {} : probe.full }
                        const best = [[1e9, 1e9], [1e9, 1e9]], rounds = unit < 2 ? 14 : 6, times = unit < 2 ? 4 : 1
                        for (let i = 0; i < 2 * rounds; ++i) {
                            const painter = i % 2 ? New : Old
                            let script = 0, pixels = 0
                            for (let k = 0; k < times; ++k) {
                                ctx.reset()
                                ctx.getImageData(0, 0, 1, 1)
                                const start = Date.now()
                                ctx.scale(unit, unit)
                                ctx.translate(36, 58)
                                painter.paintTank(ctx, look, { unit: unit, style: mode === "plan" ? "plan" : "farbe", part: "alles" })
                                const middle = Date.now()
                                ctx.getImageData(0, 0, 1, 1)        // forces the canvas to execute everything
                                script += middle - start
                                pixels += Date.now() - middle
                            }
                            const mine = best[i % 2]
                            if (script + pixels < times * (mine[0] + mine[1])) { mine[0] = script / times; mine[1] = pixels / times }
                        }
                        for (const n of [0, 1]) for (const k of [0, 1]) sum[n][k] += best[n][k] / @TYPES@.length
                    }
                    if (mode === "voll" && unit < 2 && New.paintOnce) {     // the same image a second time
                        let copy = 1e9
                        for (let i = 0; i < 8; ++i) {
                            ctx.reset()
                            ctx.getImageData(0, 0, 1, 1)
                            const start = Date.now()
                            for (let k = 0; k < 10; ++k) New.paintOnce(ctx, "probe", () => New.paintTank(ctx, { type: "hirsch" }, { unit: unit }))
                            ctx.getImageData(0, 0, 1, 1)
                            if (i) copy = Math.min(copy, (Date.now() - start) / 10)
                        }
                        console.log(unit, "copy cached image", copy)
                    }
                    const text = s => (s[0] + s[1]).toFixed(1).padStart(6) + " (commands " + s[0].toFixed(1) + ", pixels " + s[1].toFixed(1) + ")"
                    console.log(String(unit).padEnd(4) + mode.padEnd(6) + "old" + text(sum[0]) + "   new" + text(sum[1]))
                }
            }
            onPainted: if (--probe.missing === 0) Qt.exit(0)
        }
    }
}

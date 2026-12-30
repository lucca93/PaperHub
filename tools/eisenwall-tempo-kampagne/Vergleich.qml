import QtQuick
import "@OLD@/tankart/paint.mjs" as Old
import "@PARTS@/tankart/paint.mjs" as New

// Paints every tank with two versions of the painter and counts the pixels that differ.
Item {
    id: probe
    width: 1300; height: 900
    // Four equipment sets, together every component occurs. Each pose takes the next one.
    readonly property var kits: [
        { neben: "rakete", motor: "reaktor", kanone: "spule", panzerung: "keramik", fahrwerk: "balken", ketten: "breit", ziel: "radar", lager: "magazin", tank: "panzertank", schutz: ["nebel", "schild"], modul: ["kran", "batterie", "spaten"] },
        { neben: "mg", motor: "turbine", kanone: "kurz", panzerung: "platten", fahrwerk: "hydraulik", ketten: "stollen", ziel: "periskop", lager: "trommel", tank: "faesser", schutz: ["aktiv", "loescher"], modul: ["funk", "drohne", "ersatz"] },
        { neben: "werfer", motor: "doppelauspuff", kanone: "zwilling", panzerung: "schuerzen", fahrwerk: "feder", ketten: "leise", ziel: "optik", lager: "kiste", tank: "intern", schutz: ["schild", "nebel"], modul: ["stuetzen", "kran"] },
        { neben: "flamme", motor: "diesel", kanone: "haubitze", panzerung: "kaefig", fahrwerk: "balken", ketten: "normal", ziel: "visier", lager: "magazin", tank: "faesser", schutz: ["loescher"], modul: ["spaten", "funk"] }]
    readonly property var cases: {
        const list = []
        for (const type of @TYPES@) for (const unit of @UNITS@) for (const mode of ["nackt", "voll", "tarn", "plan", "rohr"]) list.push({ type: type, unit: unit, mode: mode, kit: list.length % 4 })
        return list
    }
    property int at: 0
    property var worst: ({})
    component Sheet: Canvas {
        property var painter
        property var data1
        width: 1300; height: 900
        renderStrategy: Canvas.Immediate
        onPaint: {
            const it = probe.cases[probe.at], ctx = getContext("2d")
            ctx.reset()
            const w = Math.ceil(400 * it.unit), h = Math.ceil(300 * it.unit)
            ctx.scale(it.unit, it.unit)
            ctx.translate(36, 96)
            const look = { type: it.type, paint: "sand", camo: it.mode === "tarn" ? "splitter" : "keine", tint: "rot", mounts: it.mode === "nackt" ? {} : probe.kits[it.kit] }
            painter.paintTank(ctx, look, { unit: it.unit, style: it.mode === "plan" ? "plan" : "farbe", part: it.mode === "rohr" ? "rohr" : "alles", highlight: it.mode === "plan" ? "motor" : "" })
            data1 = ctx.getImageData(0, 0, Math.min(1300, w), Math.min(900, h)).data
        }
    }
    Sheet { id: before; painter: Old }
    Sheet { id: after; painter: New; onPainted: next.restart() }
    Timer {
        id: next
        interval: 1
        onTriggered: {
            const it = probe.cases[probe.at], a = before.data1, b = after.data1
            let some = 0, many = 0, most = 0, drawn = 0
            for (let i = 0; i < a.length; i += 4) {
                const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]))
                if (b[i + 3] > 0) ++drawn
                if (d > 0) ++some
                if (d > 24) ++many
                if (d > most) most = d
            }
            const key = it.mode + " " + it.unit, sum = probe.worst[key] || [0, 0, 0, 0, ""]
            if (many > sum[1]) { sum[1] = many; sum[4] = it.type }
            sum[0] += some; sum[2] = Math.max(sum[2], most); sum[3] += drawn
            probe.worst[key] = sum
            if (++probe.at < probe.cases.length) { before.requestPaint(); after.requestPaint(); return }
            for (const key in probe.worst) {
                const s = probe.worst[key]
                console.log(key, "of", s[3], "painted pixels differ:", (100 * s[0] / s[3]).toFixed(3) + " %, clearly (> 24 of 255) at most", s[1], "pixels per image", s[4], ", largest deviation", s[2])
            }
            Qt.exit(0)
        }
    }
}

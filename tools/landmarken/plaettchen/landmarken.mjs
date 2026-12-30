// The nine printed landmarks. Positions apply to the unrotated tile, buildings always stand upright.
import { M, kurve } from "./grundlagen.mjs"
import * as O from "./objekte.mjs"
import { Stift, TUSCHE } from "./stift.mjs"

const { DACH, WAND, STEIN, STEINSCHATTEN } = O.farben

// Related buildings around an anchor point, enlarged together
function aufbau(b, anker, k = 1) {
    const [ax, ay] = b.ort(anker)
    const huelle = zeichnen => s => { const t = new Stift(`${b.tile.id}/${s.keim}`); zeichnen(t); s.svg.push(`<g transform="translate(${ax.toFixed(2)} ${ay.toFixed(2)}) scale(${k})">${t}</g>`) }
    return {
        setze: (y, zeichnen) => b.stelle(ay + y * k, huelle(zeichnen)),
        boden: zeichnen => huelle(zeichnen)(b.flach)
    }
}

export const LANDMARKENBILDER = {
    weiler(b) {
        const id = b.tile.id
        const lagen = {
            weiler: [[-44, -24, 40, "ziegel"], [2, -48, 38, "stroh"], [48, -18, 42, "ziegel2"], [-38, 32, 38, "holz"], [32, 36, 44, "ziegel"]],
            dorfende: [[-44, -20, 40, "ziegel"], [44, -24, 40, "stroh"], [-40, 32, 40, "ziegel2"], [42, 28, 44, "ziegel"], [0, 54, 36, "holz"]],
            dorfbogen: [[-46, -36, 40, "ziegel"], [-8, 8, 42, "ziegel2"], [42, 44, 42, "ziegel"], [72, -70, 38, "stroh"], [-42, 48, 38, "holz"]],
            brueckendorf: [[-50, -46, 42, "ziegel"], [52, -46, 44, "ziegel2"], [-50, 48, 42, "stroh"], [52, 48, 44, "ziegel"]],
            fischerweiler: [[-38, -36, 40, "ziegel"], [10, -34, 38, "schiefer"], [-38, 30, 40, "ziegel2"], [10, 32, 38, "holz"]]
        }[id]
        // Trodden ground in front of the houses and one vegetable bed each
        lagen.forEach(([dx, dy, w], i) => {
            const [x, y] = b.ort([M + dx, M + dy]), f = y + w * 0.36
            const trocken = (u, v) => b.da.wasser(u, v) < -5 && b.da.weg(u, v) < -5
            if ([[-0.66, 0], [0.62, 0], [0.1, 0.24], [-0.5, 0.18]].every(([u, v]) => trocken(x + u * w, f + v * w))) b.flach.flaeche(kurve([[x - w * 0.66, f - 1], [x - w * 0.2, f - w * 0.2], [x + w * 0.55, f - w * 0.2], [x + w * 0.62, f + 4], [x + w * 0.1, f + w * 0.24], [x - w * 0.5, f + w * 0.18]], true), "#e9d8a4", 0.85)
            const u = x + w * (i % 4 === 1 ? -0.72 : 0.72)
            if (i % 2 && [-9, 9].every(q => trocken(u + q, f - 7) && trocken(u + q, f + 5))) O.beet(b.flach, u, f - 1, 12, 9, i % 4 === 1 ? "kraut" : "saat")
        })
        lagen.forEach(([dx, dy, w, dach], i) => {
            const [x, y] = b.ort([M + dx, M + dy]), fuss = y + w * 0.36
            b.sperre([M + dx, M + dy], w * 0.62)
            b.stelle(fuss, s => { O.haus(s, x, fuss, w, { dach, blick: i % 2 ? -1 : 1 }); if (i === 0) O.rauch(s, x + w * 0.22, fuss - w * 0.92, 15) })
        })
        const mitte = { weiler: [0, 2], dorfende: [2, 6], dorfbogen: [10, -28], fischerweiler: [-12, -4] }[id]
        if (mitte) {
            const [x, y] = b.ort([M + mitte[0], M + mitte[1]])
            if (id !== "dorfbogen") b.stelle(y + 5, s => brunnen(s, x, y + 6))
            b.sperre([M + mitte[0], M + mitte[1]], 13)
        }
        if (id === "fischerweiler") {
            const [x, y] = b.ort([206, 136]); b.sperre([206, 136], 18)
            b.stelle(y + 8, s => O.kahn(s, x, y + 8, 28))
            const a = b.ort([160, 118]), e = b.ort([192, 116]); O.steg(b.flach, a, e, 10); b.sperre([176, 117], 18)
        }
    },

    gutshof(b) {
        const strasse = b.tile.id === "hofstrasse", k = strasse ? 0.84 : 1.02, anker = strasse ? [96, M] : [M, M], a = aufbau(b, anker, k)
        b.sperre(anker, 62 * k)
        a.boden(s => { s.flaeche(kurve([[-52, 4], [-20, -20], [40, -16], [54, 20], [20, 42], [-36, 38]], true), "#e6d29a", 0.9); O.flur(s, -34, -40, -0.1, 48, 26, 3, ["kraut", "saat", "acker"]) })
        a.setze(-6, s => O.laubbaum(s, 50, -12, 42))
        a.setze(4, s => O.haus(s, 14, 4, 62, { dach: "ziegel", hoch: 1.05 }))
        a.setze(20, s => O.haus(s, -36, 22, 44, { dach: "stroh", tor: true, kamin: false, blick: -1 }))
        a.setze(24, s => O.heuhaufen(s, 44, 24, 20))
        a.setze(36, s => O.kuh(s, 6, 36, 18, 1))
        a.setze(31, s => O.schaf(s, 24, 30, 10))
        a.setze(48, s => O.zaun(s, [[-54, 38], [-30, 48], [30, 48], [56, 36]]))
    },

    holzschlag(b) {
        const eng = ["holzweg", "holzschlag"].includes(b.tile.id), k = eng ? 0.94 : 1, anker = b.tile.id === "holzschlag" ? [M - 30, M + 30] : [M, M + 2], a = aufbau(b, anker, k)
        b.sperre(anker, 58 * k)
        a.boden(s => s.flaeche(kurve([[-54, 0], [-30, -34], [20, -38], [54, -8], [44, 34], [-6, 46], [-46, 32]], true), "#dcc68c", 0.92))
        // Charcoal kiln with smoke
        a.setze(-6, s => {
            const p = kurve([[-46, -6], [-42, -26], [-26, -40], [-10, -26], [-6, -6]])
            s.flaeche(p, "#8a6b4c").flaeche(p.filter(q => q[0] > -24), "#3c2a20", 0.5)
            for (let i = 0; i < 7; i++) s.haar([-26 + (i - 3) * 1.6, -36 + Math.abs(i - 3) * 1.6], [-26 + (i - 3) * 5.6, -8], 0.9)
            s.strich([...p, p[0]], 1.3); O.rauch(s, -27, -40, 26)
        })
        a.setze(-4, s => O.haus(s, 28, -6, 38, { dach: "holz", kamin: false }))
        // Woodpile
        a.setze(24, s => {
            for (const [n, y] of [[4, 24], [3, 15.5], [2, 7]]) for (let i = 0; i < n; i++) {
                const x = -34 + (4 - n) * 4.8 + i * 9.6
                s.form([[x, y - 9.6], [x + 26, y - 14], [x + 28, y - 5.5], [x, y]], "#a87445", 0.9)
                s.form(O.ellipse(x, y - 4.8, 4.7, 4.9, 14), "#eccb91", 1); s.strich(O.ellipse(x, y - 4.8, 2.2, 2.3, 10), 0.6, { zu: true, zittern: 0 })
            }
        })
        const stumpf = (x, y, g) => a.setze(y, s => { s.form([[x - g * 0.55, y], [x - g * 0.42, y - g * 0.6], [x + g * 0.42, y - g * 0.6], [x + g * 0.58, y]], "#8d6240", 1); s.form(O.ellipse(x, y - g * 0.62, g * 0.44, g * 0.2, 14), "#f0d29b", 0.9) })
        stumpf(24, 16, 13); stumpf(42, 24, 11); stumpf(8, 42, 12); stumpf(-44, 34, 10)
        // Axe in the chopping block
        a.setze(37, s => { s.form([[22, 38], [23, 27], [37, 27], [39, 38]], "#8d6240", 1.1); s.form(O.ellipse(30, 27, 7, 2.6, 14), "#f0d29b", 0.9); s.strich([[31, 26], [44, 10]], 2.2, { spitz: false, farbe: "#6a4527" }); s.form([[27, 26.5], [31, 17], [36, 21], [34, 27]], "#cfd6da", 1) })
    },

    bergwerk(b) {
        const k = { bergwerk: 1, erzstollen: 1.02, stollenweg: 0.92 }[b.tile.id], anker = b.tile.id === "stollenweg" ? [M, M + 16] : [M - 4, M + 8], a = aufbau(b, anker, k)
        b.sperre(anker, 56 * k)
        a.boden(s => s.flaeche(kurve([[-54, 8], [-20, -6], [44, -4], [56, 16], [30, 40], [-30, 40]], true), "#d9c092", 0.95))
        a.setze(4, s => {
            // Rock with adit
            const p = [[-54, 6], [-49, -16], [-38, -24], [-30, -46], [-14, -52], [0, -62], [16, -50], [27, -42], [36, -22], [47, -12], [54, 6]]
            s.verlauf(p, -62, 6, [[0, "#eadcbc", 1], [0.75, "#e0d0ac", 1], [1, "#d9c092", 0.1]]).verlauf([[0, -62], [16, -50], [27, -42], [36, -22], [47, -12], [54, 6], [22, 6], [20, -20], [8, -34]], -62, 6, [[0, "#877666", 0.9], [0.7, "#93806a", 0.8], [1, "#a8916c", 0]])
            s.schraffur([[2, -58], [16, -48], [27, -40], [36, -20], [46, -10], [52, 4], [26, 4], [22, -20]], 1.05, 3.6, 0.85)
            for (const l of [[[-30, -46], [-26, -30], [-34, -14]], [[-14, -52], [-16, -40]], [[-46, -12], [-38, -4]], [[0, -62], [8, -34], [20, -20], [22, 4]]]) s.strich(l, 0.9)
            s.strich(p, 1.7)
            s.flaeche([[-19, 6], [-18, -20], [-9, -30], [7, -30], [16, -20], [17, 6]], "#1f1713", 1, 0)
            for (const q of [[[-19, 7], [-18, -21]], [[17, 7], [16, -21]]]) { s.strich(q, 5.6, { spitz: false }); s.strich(q, 3.4, { spitz: false, farbe: "#b98149", zittern: 0.1 }) }
            s.strich([[-24, -23], [22, -23]], 6.6, { spitz: false }); s.strich([[-23, -23], [21, -23]], 4.2, { spitz: false, farbe: "#b98149", zittern: 0.1 })
            s.haar([-17, -14], [-10, -21], 2); s.haar([15, -14], [8, -21], 2)
            // Hammer and chisel
            s.strich([[-8, -29], [6, -42]], 1.6, { spitz: false, farbe: "#5b3d24" }); s.strich([[6, -29], [-8, -42]], 1.6, { spitz: false, farbe: "#5b3d24" })
            s.form([[1, -42], [6, -47], [11, -42], [6, -38]], "#cfd6da", 1); s.form([[-3, -42], [-8, -47], [-13, -42], [-8, -38]], "#cfd6da", 1)
        })
        a.boden(s => { for (let i = 0; i < 7; i++) s.strich([[-13 + i * 0.6, 6 + i * 5.4], [12 + i * 1.6, 6 + i * 5.4]], 2, { spitz: false, farbe: "#6d4a2c" }); s.strich([[-8, 0], [-5, 42]], 1.5, { spitz: false }); s.strich([[7, 0], [15, 42]], 1.5, { spitz: false }) })
        a.setze(32, s => {
            s.form([[-13, 12], [21, 12], [17, 27], [-8, 27]], "#8a9199", 1.4); s.flaeche([[8, 12], [21, 12], [17, 27], [8, 27]], "#33393f", 0.5)
            for (const [x, y, g] of [[-6, 13, 9], [4, 12, 11], [14, 13, 9]]) s.form([[x - g / 2, y], [x - g * 0.2, y - g * 0.7], [x + g * 0.35, y - g * 0.55], [x + g / 2, y]], "#e0ae3a", 0.9)
            for (const x of [-4, 13]) { s.form(O.ellipse(x, 29, 4, 4, 12), "#54422f", 1.1); s.punkt(x, 29, 1.1, "#d9c9a4") }
        })
        a.setze(26, s => { for (const [x, y, g] of [[-42, 24, 15], [-32, 30, 12], [-50, 31, 10]]) O.felsen(s, x, y, g); for (const [x, y] of [[-39, 15], [-30, 23]]) s.punkt(x, y, 1.6, "#d9a020") })
        a.setze(28, s => { O.felsen(s, 40, 26, 13); O.felsen(s, 48, 31, 9) })
    },

    wassermuehle(b) {
        const bogen = b.tile.id === "muehlbogen", anker = bogen ? [M - 1, M + 1] : [106, M]
        const [x, y] = b.ort(anker), ziel = b.ort(bogen ? [177, 93] : [160, M]), l = Math.hypot(ziel[0] - x, ziel[1] - y), d = [(ziel[0] - x) / l, (ziel[1] - y) / l]
        let q = 10
        while (q < 90 && b.da.wasser(x + d[0] * q, y + d[1] * q) < 3) q++
        const rad = [x + d[0] * q, y + d[1] * q], g = 17, seite = Math.sign(d[0]) || 1, vorn = d[1] > 0.8
        b.sperre(anker, 40)
        b.stelle(y + 16, s => {
            O.haus(s, x - (vorn ? 0 : seite * 3), y + 18, 54, { dach: "ziegel", hoch: 1.3, blick: -seite })
        })
        b.stelle(y + 19, s => {   // Sacks of flour
            const sx = x - seite * (vorn ? 38 : 36)
            for (const [u, v] of [[0, 0], [8, 1], [4, -7]]) s.form(kurve([[sx + u - 4, y + 20 + v], [sx + u - 4, y + 13 + v], [sx + u, y + 10 + v], [sx + u + 4, y + 13 + v], [sx + u + 4, y + 20 + v]], true), "#f3e6c4", 1)
        })
        const ry = vorn ? Math.max(rad[1], y + 24) : rad[1] + (Math.abs(d[1]) > 0.3 ? d[1] * 2 : 6)
        b.stelle(Math.max(ry + g * 0.6, y + 20), s => {
            const c = [vorn ? x + 8 : rad[0], ry]
            const ring = h => O.ellipse(c[0], c[1], g * h * 0.92, g * h, 30)
            s.strich([[c[0] - (vorn ? 0 : seite * 14), c[1]], c], 3.4, { spitz: false })
            for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, u = [Math.cos(a) * 0.92, Math.sin(a)], n = [-u[1] * 3, u[0] * 3], p = [c[0] + u[0] * g * 0.86, c[1] + u[1] * g * 0.86], e = [c[0] + u[0] * g * 1.2, c[1] + u[1] * g * 1.2]; s.form([[p[0] - n[0], p[1] - n[1]], [e[0] - n[0], e[1] - n[1]], [e[0] + n[0] * 0.2, e[1] + n[1] * 0.2], [p[0] + n[0] * 0.2, p[1] + n[1] * 0.2]], "#c08a52", 0.9) }
            s.strich(ring(0.96), 5, { zu: true, zittern: 0 }); s.strich(ring(0.96), 2.9, { zu: true, zittern: 0, farbe: "#c08a52" })
            for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI + 0.2; s.strich([c, [c[0] + Math.cos(a) * g * 0.85, c[1] + Math.sin(a) * g * 0.9]], 2.2, { spitz: false, zittern: 0, farbe: "#6d4524" }) }
            s.form(O.ellipse(c[0], c[1], 3.2, 3.2, 12), "#8a5a30", 1.1)
            for (const [u, v] of [[-10, 0.98], [2, 1.12], [11, 0.95]]) s.strich([[c[0] + u - 5, c[1] + g * v + 1], [c[0] + u - 2, c[1] + g * v - 2], [c[0] + u + 2, c[1] + g * v + 1], [c[0] + u + 5, c[1] + g * v - 1]], 1.7, { rund: true, farbe: "#fbf8ea", zittern: 0.1 })
        })
    },

    markt(b) {
        const kreuz = b.tile.id === "marktplatz"
        b.sperre([M, M], 24)
        const [mx, my] = b.ort([M, M])
        b.stelle(my + 10, s => {   // Market fountain with column
            s.form(O.ellipse(mx, my + 6, 17, 7.5, 26), STEIN, 1.3); s.form(O.ellipse(mx, my + 3, 17, 7, 26), STEIN, 1.2); s.form(O.ellipse(mx, my + 3, 13.4, 4.9, 24), "#79b0c6", 0.9)
            s.form([[mx - 3, my + 4], [mx - 2.4, my - 22], [mx + 2.4, my - 22], [mx + 3, my + 4]], STEIN, 1.1); s.flaeche([[mx + 0.4, my + 4], [mx + 0.4, my - 22], [mx + 2.4, my - 22], [mx + 3, my + 4]], STEINSCHATTEN)
            s.form([[mx - 5, my - 22], [mx - 4, my - 26], [mx + 4, my - 26], [mx + 5, my - 22]], STEIN, 1)
            s.haar([mx, my - 26], [mx, my - 40], 1.5); s.form([[mx, my - 40], [mx + 14, my - 36.5], [mx, my - 32]], "#c2402f", 1)
            s.strich([[mx - 3, my - 12], [mx - 8, my - 10], [mx - 9, my + 2]], 1.1, { farbe: "#3b7a9e", rund: true }); s.strich([[mx + 3, my - 12], [mx + 8, my - 10], [mx + 9, my + 2]], 1.1, { farbe: "#3b7a9e", rund: true })
        })
        const staende = kreuz ? [[-46, -42], [46, -42], [-46, 42], [46, 42]] : [[-46, -28], [46, -27], [-47, 28], [47, 29]]
        const tuch = ["#c2402f", "#3b689c", "#d79a1e", "#4d7f4e"]
        staende.forEach(([dx, dy], i) => { const [x, y] = b.ort([M + dx, M + dy]); b.sperre([M + dx, M + dy], 28); b.stelle(y + 16, s => stand(s, x, y + 16, 46, tuch[i], i)) })
    },

    ruine(b) {
        const anker = { bergruine: [M, M + 24], waldruine: [M, M + 22], burgweg: [M - 14, M + 14], seefeste: [M, M + 26] }[b.tile.id], k = b.tile.id === "burgweg" ? 1 : 1.14, a = aufbau(b, anker, k)
        b.sperre(anker, 58 * k)
        a.boden(s => {
            const p = kurve([[-60, 26], [-46, 4], [-10, -8], [36, -4], [60, 24], [30, 40], [-30, 41]], true)
            s.flaeche(p, "#c3c582", 0.95); for (let i = 0; i < 11; i++) s.haar([-50 + i * 10, 32 + Math.sin(i) * 3 + 3], [-54 + i * 10.6, 41 - Math.abs(i - 5) * 0.8], 0.9, TUSCHE, 0.75)
        })
        // Rear wall with empty window arch
        a.setze(-2, s => {
            s.flaeche([[-6, 4], [-6, -24], [2, -31], [8, -27], [15, -38], [23, -36], [27, -26], [35, -28], [40, -14], [47, -12], [50, 6]], STEIN)
            s.flaeche([[32, 5], [35, -28], [40, -14], [47, -12], [50, 6]], STEINSCHATTEN, 0.85)
            s.form(kurve([[11, 2], [11, -14], [17, -24], [23, -14], [23, 2]]), "#a9b77c", 1.1)
            O.mauerwerk(s, -4, 9, -20, 0, 6); O.mauerwerk(s, 25, 46, -14, 2, 7)
            s.strich([[-6, 4], [-6, -24], [2, -31], [8, -27], [15, -38], [23, -36], [27, -26], [35, -28], [40, -14], [47, -12], [50, 6]], 1.5, { spitz: false })
        })
        // Cracked keep
        a.setze(10, s => {
            const p = [[-42, 12], [-41, -48], [-35, -44], [-33, -56], [-26, -60], [-22, -46], [-17, -40], [-14, -26], [-9, -20], [-8, 14]]
            s.flaeche(p, STEIN).flaeche([[-22, 15], [-22, -46], [-17, -40], [-14, -26], [-9, -20], [-8, 14]], STEINSCHATTEN)
            s.schraffur([[-19, 13], [-19, -38], [-14, -24], [-9, -18], [-9, 13]], 0.5, 3.8, 0.8)
            s.flaeche([[-35, -24], [-35, -34], [-31.5, -38], [-28, -34], [-28, -24]], TUSCHE); s.flaeche([[-34, 13], [-34, 1], [-30, -4], [-26, 1], [-26, 14]], TUSCHE)
            O.mauerwerk(s, -40, -24, -44, 8, 13)
            s.strich([...p, [-26, 17], [-42, 12]], 1.6, { spitz: false }); s.strich([[-22, 15], [-22, -46]], 0.8)
            for (const [x, y] of [[-40, 2], [-38, -6], [-41, -13], [-37, -18], [-40, -24], [-10, 6], [-12, -3], [-9, -10]]) { s.punkt(x, y, 2.6, "#4d7a44"); s.punkt(x - 0.6, y - 0.7, 1.3, "#93b061") }
        })
        // Front wall remains and rubble
        a.setze(28, s => {
            const p = [[8, 26], [8, 12], [14, 10], [18, 15], [25, 7], [31, 9], [34, 16], [42, 14], [46, 24], [28, 31]]
            s.form(p, STEIN, 1.3); s.flaeche([[31, 9], [34, 16], [42, 14], [46, 24], [30, 30]], STEINSCHATTEN, 0.8); O.mauerwerk(s, 10, 30, 14, 25, 6)
            for (const [x, y, g] of [[-4, 30, 9], [-14, 34, 11], [2, 36, 6], [54, 28, 8], [-48, 28, 9]]) O.felsen(s, x, y, g)
        })
        a.setze(32, s => O.busch(s, 48, 36, 12))
    },

    anlegestelle(b) {
        const id = b.tile.id
        const p = {   // Jetty from, to; shed; ship; crane
            hafenweg: { a: [135, 122], e: [135, 54], haus: [92, 138], schiff: [178, 60, 46], kran: [172, 128] },
            faehrstelle: { a: [160, 136], e: [120, 136], haus: [176, 102], schiff: [128, 174, 24], kran: [176, 170] },
            flusslaende: { a: [164, 136], e: [116, 136], haus: [188, 112], schiff: [121, 94, 26], kran: [178, 166] },
            ankerbucht: { a: [118, 154], e: [168, 104], haus: [86, 124], schiff: [208, 66, 52], kran: [146, 186] }
        }[id]
        const o = q => b.ort(q)
        O.steg(b.flach, o(p.a), o(p.e), 16)
        b.sperre([(p.a[0] + p.e[0]) / 2, (p.a[1] + p.e[1]) / 2], 30); b.sperre(p.haus, 25); b.sperre(p.schiff, p.schiff[2] * 0.62); b.sperre(p.kran, 20); b.sperre(p.a, 14)
        const h = o(p.haus), w = o(p.schiff), k = o(p.kran), f = o([p.a[0] + (p.e[0] - p.a[0]) * 0.3, p.a[1] + (p.e[1] - p.a[1]) * 0.3])
        b.stelle(h[1] + 12, s => O.haus(s, h[0], h[1] + 14, 40, { dach: "schiefer", tor: true, kamin: false, blick: h[0] > w[0] ? 1 : -1 }))
        if (p.schiff[2] > 40) b.stelle(w[1] + 20, s => O.kogge(s, w[0], w[1] + 22, p.schiff[2], w[0] > M ? 1 : -1))
        else b.stelle(w[1] + 7, s => O.kahn(s, w[0], w[1] + 7, p.schiff[2] + 4))
        b.stelle(k[1] + 16, s => kran(s, k[0], k[1] + 16, w[0] >= k[0] ? 1 : -1))
        b.stelle(f[1] + 6, s => { fass(s, f[0] - 3, f[1] + 3, 9); fass(s, f[0] + 5, f[1] + 5, 8) })
    },

    kloster(b) {
        const id = b.tile.id
        const [anker, k] = { kloster: [[M, M + 6], 1.08], waldkapelle: [[M - 18, M + 6], 0.94], klosterweg: [[M, M + 26], 0.94], pilgerweg: [[M, M + 26], 0.78], klosterinsel: [[M, M + 8], 0.96] }[id]
        const a = aufbau(b, anker, k)
        b.sperre(anker, 58 * k)
        if (id === "klosterinsel") {
            O.steg(b.flach, b.ort([M, 214]), b.ort([M, 240]), 11); b.sperre([M, 226], 16)
            const [x, y] = b.ort([222, 208]); b.sperre([222, 208], 18); b.stelle(y + 6, s => O.kahn(s, x, y + 6, 26))
        }
        a.boden(s => { s.flaeche([[-56, 0], [-30, -20], [56, -20], [58, 36], [-54, 40]], "#d9d68f", 0.9); for (const [x, y] of [[-40, 18], [-22, 18], [-40, 29], [-22, 29]]) O.beet(s, x, y, 15, 8) })
        // Cloister
        a.setze(0, s => {
            s.flaeche([[-52, 4], [-52, -14], [-12, -14], [-12, 4]], WAND)
            for (let i = 0; i < 5; i++) s.flaeche(kurve([[-49 + i * 8, 4], [-49 + i * 8, -6], [-46 + i * 8, -9.5], [-43 + i * 8, -6], [-43 + i * 8, 4]]), "#4b3b36", 1, 0)
            s.strich([[-52, -14], [-52, 4], [-12, 4]], 1.2, { spitz: false })
            const d = [[-55, -12], [-48, -26], [-12, -26], [-10, -12]]; s.flaeche(d, DACH.schiefer)
            s.schraffur(d, 1.35, 4.4, 0.75); s.strich(d, 1.2, { zu: true })
        })
        // Church nave with choir
        a.setze(6, s => {
            O.haus(s, 25, 10, 60, { dach: "schiefer", kamin: false, hoch: 1.12, blick: 1 })
            for (const x of [36, 45, 53]) { s.flaeche(kurve([[x - 2, -0.5], [x - 2, -10], [x, -13], [x + 2, -10], [x + 2, -0.5]]), "#33475c", 1, 0) }
            s.punkt(7.5, -20, 3.4); s.punkt(7.5, -20, 2.3, "#d8a63a")
        })
        // Bell tower with cross
        a.setze(9, s => { const sp = O.turm(s, -10, 11, 20, 52, { helm: "schiefer", spitze: 1.75 }); O.kreuz(s, sp[0], sp[1] + 1, 13); s.form(O.ellipse(-12.5, -34, 3.2, 3.6, 12), "#efe3bd", 0.8) })
        // Wall with gate
        a.setze(42, s => {
            for (const [x1, x2] of [[-58, -8], [10, 58]]) { s.form([[x1, 42], [x1, 33], [x2, 33], [x2, 42]], STEIN, 1.2); s.strich([[x1 - 1, 33], [x2 + 1, 33]], 2, { spitz: false }); O.mauerwerk(s, x1 + 2, x2 - 2, 36, 41, 6) }
            s.form([[-9, 43], [-9, 28], [1, 20], [11, 28], [11, 43]], STEIN, 1.3); s.flaeche(kurve([[-4.5, 43], [-4.5, 34], [1, 29], [6.5, 34], [6.5, 43]]), "#57381f")
        })
        a.setze(30, s => O.laubbaum(s, 44, 31, 26))
        a.setze(28, s => O.pappel(s, 24, 30, 26))
    }
}

function brunnen(s, x, y) {
    s.form(O.ellipse(x, y - 2, 8, 4, 18), STEIN, 1); s.form([[x - 8, y - 2], [x - 8, y - 7], [x + 8, y - 7], [x + 8, y - 2]], STEIN, 0.9); s.form(O.ellipse(x, y - 7, 8, 3.2, 18), "#5c8fa8", 1)
    s.haar([x - 7, y - 6], [x - 7, y - 18], 1.6); s.haar([x + 7, y - 6], [x + 7, y - 18], 1.6)
    s.form([[x - 10, y - 16], [x, y - 24], [x + 10, y - 16]], DACH.holz, 1.1)
}
function fass(s, x, y, g) {
    s.form(kurve([[x - g * 0.32, y], [x - g * 0.44, y - g * 0.5], [x - g * 0.32, y - g], [x + g * 0.32, y - g], [x + g * 0.44, y - g * 0.5], [x + g * 0.32, y]], true), "#a9713f", 1)
    for (const t of [0.3, 0.7]) s.strich([[x - g * 0.4, y - g * t], [x + g * 0.4, y - g * t]], 1, { spitz: false, zittern: 0 })
}
function kran(s, x, y, blick) {
    for (const [a, c] of [[[x - 8, y], [x, y - 32]], [[x + 8, y], [x, y - 32]], [[x - 5, y - 11], [x + 5, y - 11]], [[x - blick * 9, y - 24], [x + blick * 22, y - 42]]]) { s.strich([a, c], 4, { spitz: false }); s.strich([a, c], 2.3, { spitz: false, farbe: "#b98149", zittern: 0.1 }) }
    s.haar([x + blick * 21, y - 41], [x + blick * 21, y - 24], 1)
    s.form([[x + blick * 21 - 5, y - 24], [x + blick * 21 + 5, y - 24], [x + blick * 21 + 5, y - 15], [x + blick * 21 - 5, y - 15]], "#d0a56b", 1); s.haar([x + blick * 21 - 5, y - 24], [x + blick * 21 + 5, y - 15], 0.8)
}
function stand(s, x, y, w, farbe, nr) {
    const h = w * 0.72, l = x - w / 2, r = x + w / 2
    O.schatten(s, x, y, w * 1.1)
    for (const u of [l + 2, r - 2]) s.strich([[u, y], [u, y - h * 0.66]], 2, { spitz: false, farbe: "#5b3d24" })
    s.form([[l + 1, y - 2], [l + 1, y - h * 0.28], [r - 1, y - h * 0.28], [r - 1, y - 2]], "#b98149", 1.1)
    const ware = [["#d9532f", "#e2ac35"], ["#e3c069", "#c98a3c"], ["#7f9c43", "#c94a3a"], ["#8a5a8f", "#e2ac35"]][nr % 4]
    for (let i = 0; i < 7; i++) { const u = l + 4 + i * (w - 8) / 6, v = y - h * 0.33 - (i % 2) * 1.4; s.punkt(u, v, 2.8); s.punkt(u, v, 2.1, ware[i % 2]) }
    const n = 6, oben = i => [l + 4 + (w - 8) * i / n, y - h], unten = i => [l - 2 + (w + 4) * i / n, y - h * 0.6]
    for (let i = 0; i < n; i++) s.flaeche([oben(i), oben(i + 1), unten(i + 1), [(unten(i)[0] + unten(i + 1)[0]) / 2, y - h * 0.52], unten(i)], i % 2 ? "#fbf1da" : farbe)
    for (let i = 0; i <= n; i++) s.haar(oben(i), unten(i), 0.8)
    s.strich([oben(0), oben(n), ...Array.from({ length: n + 1 }, (_, i) => n - i).flatMap(i => i ? [unten(i), [(unten(i)[0] + unten(i - 1)[0]) / 2, y - h * 0.52]] : [unten(0)]), oben(0)], 1.2, { spitz: false, zittern: 0.15 })
}

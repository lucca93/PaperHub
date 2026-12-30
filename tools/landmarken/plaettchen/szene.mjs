// Assembles a tile: edge vegetation, landmarks, mountains, forest, fields and small things by the path.
import { G, M, zufall, rauschen, streuwert, dreh } from "./grundlagen.mjs"
import { Stift } from "./stift.mjs"
import * as O from "./objekte.mjs"
import { ablesen } from "./gelaende.mjs"
import { LANDMARKENBILDER } from "./landmarken.mjs"

// Trees, mountains, waves and grass that reach over a tile side. They depend only on the letter and on the
// direction of the side (H horizontal, V vertical). Both neighbours draw the same ones, each shows its half.
const RAND = {}
function randbewuchs(b, richtung) {
    const k = b + richtung
    if (RAND[k]) return RAND[k]
    const z = zufall("rand/" + k), h = richtung === "H", aus = []
    const setze = (u, v, art, w, hoch) => aus.push({ x: h ? u : v, y: h ? v : u, art, w, h: hoch, keim: `rand/${k}/${aus.length}` })
    if (b === "F") {
        for (let i = 0; i < 4000; i++) {
            const nah = i % 3 === 2, hoch = nah ? z.von(20, 27) : z.von(33, 45)
            const x = h ? z.von(6, 264) : z.von(-9, 9), y = h ? z.von(3, 38) : z.von(8, 266)
            const mitte = y - hoch / 2, ecke = h ? Math.min(x, G - x) : Math.min(mitte, G - mitte)
            if (h && (y - hoch > -2 || x - hoch * 0.3 < 2 || x + hoch * 0.3 > 268 || Math.abs(mitte) > ecke * 0.6)) continue
            if (!h && (y - hoch < 2 || y > 267 || (ecke < 34 && !nah))) continue
            if (aus.some(a => zuNah(a, { x, y, h: hoch }))) continue
            const art = z.ja(0.5) ? "tanne" : "laub"
            aus.push({ x, y, art, h: hoch, keim: `rand/${k}/${aus.length}` })
        }
    }
    if (b === "B") {
        if (h) for (const [u, v, w, hh] of [[20, 7, 26, 17], [54, 17, 64, 43], [130, 37, 124, 88], [198, 23, 74, 50], [240, 11, 42, 28]]) setze(u, v, "berg", w, hh)
        else for (const [u, v, w, hh] of [[24, -5, 24, 17], [60, 8, 58, 42], [130, -12, 108, 82], [188, 14, 84, 60], [229, -8, 60, 42], [254, 4, 32, 22]]) setze(u, v, "berg", w, hh)
    }
    if (b === "M") for (const [u, v] of h ? [[74, 1], [148, -2], [205, 2]] : [[62, 0], [131, 1], [210, -1]]) setze(u, v, "welle", 9)
    if (b === "W") for (const [u, v, art] of h ? [[44, 2, "gras"], [97, 4, "gras"], [178, 3, "gras"], [226, 1, "gras"]] : [[52, 0, "gras"], [118, 1, "gras"], [187, -1, "gras"], [231, 1, "gras"]]) setze(u, v, art, 5)
    return RAND[k] = aus
}
const zuNah = (a, b) => ((a.x - b.x) / (0.19 * (a.h + b.h) + 1.5)) ** 2 + ((a.y - b.y) / (0.14 * (a.h + b.h) + 1.5)) ** 2 < 1

export function zeichne(land, r) {
    const { tile, felder } = land, id = tile.id, stehend = [], flach = new Stift(id + r + "/flach")
    const z = zufall(id + r + "/szene"), za = zufall(id + "/anlage")          // za: the same in every rotation
    const da = Object.fromEntries(Object.entries(felder).map(([k, f]) => [k, ablesen(f, r)]))
    const kante = [0, 1, 2, 3].map(d => tile.edges[(d - r + 4) % 4]), ort = p => dreh(p, r)
    const sperren = []                                                          // Circles [x, y, radius] in the rotated image
    const sperre = (p, h) => sperren.push([...ort(p), h])
    let nummer = 0
    const stelle = (y, zeichnen, keim) => { const s = new Stift(keim || `${id}${r}/${nummer++}`); zeichnen(s); stehend.push({ y, svg: s.toString() }) }

    const buehne = { land, tile, r, ort, da, flach, stelle, sperre, sperren, z, za, M }

    // 1. Edge vegetation
    const baeume = [], berge = []
    kante.forEach((b, d) => {
        const h = d % 2 === 0, dx = d === 1 ? G : 0, dy = d === 2 ? G : 0
        for (const a of randbewuchs(b, h ? "H" : "V")) {
            const s = new Stift(a.keim)
            if (a.art === "tanne") O.tanne(s, a.x, a.y, a.h)
            if (a.art === "laub") O.laubbaum(s, a.x, a.y, a.h * 0.92)
            if (a.art === "berg") O.berg(s, a.x, a.y, a.w, a.h, { schnee: a.h > 45 ? 0.36 : 0 })
            if (a.art === "welle") O.welle(s, a.x, a.y, a.w)
            if (a.art === "gras") O.grasbueschel(s, a.x, a.y, a.w)
            stehend.push({ y: a.y + dy, svg: `<g transform="translate(${dx} ${dy})">${s}</g>` })
            if (b === "F") baeume.push({ x: a.x + dx, y: a.y + dy, h: a.h })
            if (b === "B") berge.push({ x: a.x + dx, y: a.y + dy, w: a.w, h: a.h })
        }
    })

    // 2. Landmark, bridges and special things
    if (tile.landmark) LANDMARKENBILDER[tile.landmark](buehne)
    if (BESONDERES[id]) BESONDERES[id](buehne)

    const frei = (x, y, luft = 0) => sperren.every(k => Math.hypot(k[0] - x, k[1] - y) > k[2] + luft)

    // 3. Mountains, large ones first
    if (tile.edges.includes("B")) {
        for (let i = 0; i < 9000; i++) {
            const w = i < 1500 ? z.von(118, 150) : i < 3500 ? z.von(78, 100) : z.von(24, 60), h = w * z.von(0.56, 0.72) * (w < 50 ? 0.9 : 1), x = z.von(w / 2 + 2, G - 2 - w / 2), y = z.von(h + 3, 268)
            if (h + 3 > 268 || da.berg(x - w * 0.36, y - 2) < 0 || da.berg(x + w * 0.36, y - 2) < 0 || da.berg(x, y) < 1 || da.berg(x, y - h * 0.6) < 0 || da.berg(x - w * 0.2, y - h * 0.4) < 0 || da.berg(x + w * 0.2, y - h * 0.4) < 0) continue
            if (da.weg(x, y - h * 0.85) > -2 || da.wasser(x, y - h * 0.85) > -2 || da.weg(x, y - h * 0.5) > -2) continue
            if (!frei(x, y, w * 0.24) || !frei(x, y - h * 0.5, w * 0.12)) continue
            if (berge.some(b => ((b.x - x) / (0.33 * (b.w + w))) ** 2 + ((b.y - y) / (0.22 * (b.h + h) + 3)) ** 2 < 1)) continue
            berge.push({ x, y, w, h })
            stelle(y, s => O.berg(s, x, y, w, h, { schnee: h > 44 ? z.von(0.3, 0.4) : 0 }))
        }
    }

    // Scree and rubble strokes at the foot of the mountains
    if (tile.edges.includes("B")) {
        const steine = []
        for (let i = 0; i < 1500 && steine.length < 46; i++) {
            const x = z.von(10, G - 10), y = z.von(12, G - 6), d = da.berg(x, y)
            if (d < -4 || d > 22 || da.weg(x, y) > -4 || da.wasser(x, y) > -4 || !frei(x, y, 4) || steine.some(p => Math.hypot(p[0] - x, (p[1] - y) * 1.4) < 11)) continue
            if (berge.some(b => Math.abs(b.x - x) < b.w * 0.4 && y < b.y + 1 && y > b.y - b.h * 0.7)) continue
            steine.push([x, y])
            const g = z.von(4, 11), hang = z.ja(0.5)
            stelle(y, s => { if (hang) for (let k = 0; k < 3; k++) s.haar([x + k * 3, y - 5 + k], [x + k * 3 + 3, y + 1 + k], 0.85, "#6b5138", 0.85); else O.felsen(s, x, y, g) })
        }
    }

    // 4. Forest: groups of conifers and broadleaved trees
    if (tile.edges.includes("F")) {
        const keim = streuwert(id)
        for (let i = 0; i < 9000; i++) {
            const klein = i > 5200, h = klein ? z.von(20, 27) : z.von(33, 46), x = z.von(h * 0.3 + 2, G - 2 - h * 0.3), y = z.von(h + 2, 267)
            const d = da.wald(x, y - 1)
            if (d < 1.5 || (!klein && d < 7) || da.wald(x, y - h * 0.6) < 0 || da.weg(x, y - h * 0.9) > -1 || da.wasser(x, y - h * 0.9) > -1) continue
            if (!frei(x, y, h * 0.14) || !frei(x, y - h * 0.5, h * 0.2)) continue
            if (baeume.some(b => zuNah(b, { x, y, h }))) continue
            baeume.push({ x, y, h })
            const nadel = rauschen(x / 42, y / 42, keim) + (tile.edges.includes("B") ? 0.25 : 0) > z.von(-0.35, 0.35)
            stelle(y, s => nadel ? O.tanne(s, x, y, h) : O.laubbaum(s, x, y, h * 0.92))
        }
    }

    // 5. Liven up meadows: always continue at the largest free spot
    if (/[WSR]/.test(tile.edges) || tile.landmark) wiesen(buehne, kante)

    // 6. Liven up water
    if (tile.edges.includes("M") || land.eigen.teich) {
        const wellen = []
        for (let i = 0; i < 400; i++) {
            const x = z.von(14, G - 14), y = z.von(10, G - 12)
            if (da.wasser(x, y) < 26 || !frei(x, y, 9) || wellen.some(w => Math.hypot((w[0] - x) * 0.7, w[1] - y) < 25)) continue
            wellen.push([x, y]); O.welle(flach, x, y, z.von(8, 11))
        }
        const rohr = []
        for (let i = 0; i < 500 && rohr.length < 7; i++) {
            const x = z.von(22, G - 22), y = z.von(24, G - 16), d = da.wasser(x, y)
            if (d < -1 || d > 6 || da.weg(x, y) > -16 || !frei(x, y, 6) || rohr.some(p => Math.hypot(p[0] - x, p[1] - y) < 13)) continue
            rohr.push([x, y]); stelle(y, s => O.schilf(s, x, y, z.von(9, 13)))
        }
    }
    stehend.sort((a, b) => a.y - b.y)
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G} ${G}" width="${G}" height="${G}">${flach}${stehend.map(s => s.svg).join("")}</svg>`
}

function wiesen(b, kante) {
    const { r, da, flach, stelle, za, ort, sperren } = b
    // Look for free space in the unrotated tile so that the same arrangement merely appears rotated
    const raum = p => {
        const [x, y] = ort(p)
        let d = Math.min(-da.wald(x, y), -da.berg(x, y) - 3, -da.wasser(x, y) - 4, -da.weg(x, y) - 4, Math.min(x, y, G - x, G - y) - 3)
        for (const k of sperren) d = Math.min(d, Math.hypot(k[0] - x, k[1] - y) - k[2])
        return d
    }
    // Only a little of each kind: a map also lives from calm areas
    const passt = (x, y, h = 20) => x > h * 0.4 + 3 && x < G - 3 - h * 0.4 && y > h + 3 && y < G - 4 && da.wasser(x, y) < -4 && da.wasser(x, y - h * 0.8) < -1 && da.weg(x, y) < -4 && da.weg(x, y - h * 0.8) < -1 && da.wald(x, y) < 2 && da.berg(x, y) < 2
    const laub = (x, y, h) => { if (passt(x, y, h)) stelle(y, s => O.laubbaum(s, x, y, h)) }
    const { tile } = b, rest = { flur: za.wahl([1, 1, 2]), schafe: za.wahl([0, 1]), hain: za.wahl([2, 3]), heu: za.wahl([0, 1]), huegel: tile.edges.includes("B") ? 2 : za.wahl([0, 1]), baum: 3, busch: 3, blumen: 0 }
    if (tile.id === "blumenwiese") { rest.flur = 0; rest.schafe = 1; rest.blumen = 3 }
    const folge = d => (d > 38 ? ["blumen", "flur", "schafe", "huegel", "hain"] : d > 24 ? ["flur", "hain", "huegel", "schafe"] : d > 16 ? ["hain", "heu", "huegel", "baum"] : ["baum", "busch"]).filter(a => rest[a] > 0)
    let zuletzt = ""
    for (let runde = 0; runde < 22; runde++) {
        let best = null, d = 0
        for (let y = 12; y < G - 10; y += 5) for (let x = 12; x < G - 10; x += 5) { const q = raum([x, y]) * (0.93 + 0.14 * rauschen(x / 9, y / 9, 5)); if (q > d) { d = q; best = [x, y] } }
        if (d < 10) break
        const moeglich = folge(d), [x, y] = ort(best), g = Math.min(d, 60) * 0.95
        const art = moeglich.find(a => a !== zuletzt) || moeglich[0] || ""
        sperren.push([x, y, d > 16 ? g * 0.95 : 13])
        if (!art) continue
        zuletzt = art; rest[art]--
        const w = za.von(-0.5, 0.5) + r * Math.PI / 2
        if (art === "flur") {
            const l = g * 1.55, br = g * 1.12, p = O.flur(flach, x, y, w, l, br, Math.max(3, Math.round(br / 11)))
            for (const [u, v] of [[-0.56, -0.52], [-0.28, -0.66], [0.02, -0.68], [0.56, 0.5]]) { const q = p(u, v); if (za.ja(0.75) && passt(q[0], q[1] + 4, 13)) stelle(q[1] + 4, s => O.busch(s, q[0], q[1] + 4, 8 + (u + 1) * 2)) }
            const q = p(0.6, -0.56); laub(q[0], q[1] + 9, 25)
        }
        if (art === "schafe") {
            const n = g > 36 ? 5 : 3
            stelle(y - g * 0.5, s => O.zaun(s, [[x - g * 0.72, y - g * 0.3], [x - g * 0.2, y - g * 0.55], [x + g * 0.5, y - g * 0.46]]))
            for (let i = 0; i < n; i++) { const a = i / n * 6.3 + 0.6, u = x + Math.cos(a) * g * 0.4, v = y + Math.sin(a) * g * 0.32 + 5; stelle(v, s => O.schaf(s, u, v, 11.5)) }
            laub(x + g * 0.66, y + g * 0.5, 27)
        }
        if (art === "hain") for (let i = 0, form = Math.floor(za() * 4), n = g > 26 ? za.wahl([4, 5, 6]) : za.wahl([2, 3]); i < n; i++) {
            const a = form * 1.7 + i * 2.4 + za() * 0.5, q = i ? g * 0.42 : 0, u = x + Math.cos(a) * q, v = y + Math.sin(a) * q * 0.7 + 10, h = za.von(23, 36)
            if (passt(u, v, h * 1.25)) stelle(v, s => form === 0 && i % 2 || form === 1 && i === 1 ? O.pappel(s, u, v, h * 1.2) : O.laubbaum(s, u, v, h))
        }
        if (art === "huegel") for (const [u, v, k] of [[0.25, -0.2, 1], [-0.35, 0.25, 1.15]]) stelle(y + v * g, s => O.huegel(s, x + u * g, y + v * g + 3, g * k))
        if (art === "heu" && passt(x + 10, y + 5, 21) && passt(x - 4, y + 9, 21)) { stelle(y + 5, s => O.heuhaufen(s, x - 4, y + 5, 16)); stelle(y + 9, s => O.heuhaufen(s, x + 10, y + 9, 12)) }
        if (art === "baum") { const h = za.von(23, 29); laub(Math.min(Math.max(x, 16), G - 16), Math.min(Math.max(y + 10, h + 6), G - 6), h) }
        if (art === "busch" && passt(x - 4, y + 3, 14) && passt(x + 6, y + 6, 14)) { stelle(y + 3, s => O.busch(s, x - 3, y + 3, 12)); stelle(y + 5, s => O.busch(s, x + 6, y + 6, 9)) }
        if (art === "blumen") for (let i = 0; i < 9; i++) { const u = x + za.von(-0.7, 0.7) * g, v = y + za.von(-0.7, 0.7) * g; stelle(v, s => O.blumen(s, u, v)) }
    }
    // Grass, flowers and stones into the gaps
    const klein = []
    for (let i = 0; i < 700 && klein.length < 30; i++) {
        const p = [za.von(12, G - 12), za.von(14, G - 10)], [x, y] = ort(p)
        if (da.wald(x, y) > -5 || da.berg(x, y) > -6 || da.wasser(x, y) > -6 || da.weg(x, y) > -5 || Math.min(x, G - x) < 9 || y < 12 || y > G - 5) continue
        if (sperren.some(k => Math.hypot(k[0] - x, k[1] - y) < k[2] * 0.96) || klein.some(q => Math.hypot(q[0] - x, q[1] - y) < 19)) continue
        klein.push([x, y])
        const art = za()
        stelle(y, s => art < 0.62 ? O.grasbueschel(s, x, y, za.von(4.5, 6.5)) : art < 0.85 ? O.blumen(s, x, y) : O.felsen(s, x, y, za.von(4, 7)))
    }
    // Stones by the path
    for (let i = 0, n = 0; i < 300 && n < 14; i++) {
        const [x, y] = [za.von(12, G - 12), za.von(12, G - 12)], d = da.weg(x, y)
        if (d > 3 && sperren.every(k => Math.hypot(k[0] - x, k[1] - y) > k[2])) { O.strassensteine(flach, x, y); n++ }
    }
}

const BESONDERES = {
    kornfeld({ flach, stelle, sperre }) {
        O.flur(flach, 76, 66, 0.12, 112, 84, 6, ["korn", "saat", "korn", "brache"])
        O.flur(flach, 192, 56, 1.42, 84, 104, 7, ["saat", "acker", "korn", "kraut"])
        O.flur(flach, 192, 148, -0.1, 112, 76, 6, ["korn", "brache", "korn", "saat"])
        O.flur(flach, 68, 164, 1.5, 88, 88, 6, ["acker", "saat", "kraut", "korn"])
        O.flur(flach, 88, 236, 0.05, 128, 38, 3, ["korn", "saat"])
        for (const [x, y] of [[44, 58], [66, 80], [96, 60], [166, 142], [196, 162], [222, 138]]) stelle(y, s => O.garbe(s, x, y, 12))
        for (const [x, y] of [[136, 24], [134, 44], [136, 66], [26, 112], [52, 114], [80, 114], [124, 118], [126, 140], [124, 178], [246, 104], [214, 106], [160, 106]]) stelle(y, s => O.busch(s, x, y, 11))
        for (const [x, y, h] of [[134, 108, 34], [22, 128, 26], [252, 122, 28], [124, 214, 30], [24, 224, 26]]) stelle(y, s => O.laubbaum(s, x, y, h))
        stelle(236, s => O.haus(s, 208, 236, 42, { dach: "stroh", tor: true, kamin: false })); stelle(240, s => O.heuhaufen(s, 172, 240, 18)); stelle(246, s => O.laubbaum(s, 242, 246, 34))
        sperre([135, 135], 160)
    },
    blumenwiese({ stelle, za }) {
        for (let i = 0; i < 26; i++) { const x = za.von(16, 254), y = za.von(20, 260); stelle(y, s => O.blumen(s, x, y)) }
    },
    waldbucht({ stelle, ort, sperre }) {
        const [x, y] = ort([44, 138]); sperre([44, 138], 20)
        stelle(y + 8, s => O.hirsch(s, x - 4, y + 8, 20)); stelle(y + 2, s => O.hirsch(s, x + 13, y + 1, 14, -1))
    },
    steinbruecke: b => bruecke(b, 32, 1),
    brueckendorf: b => bruecke(b, 32, 1),
    seebruecke: b => bruecke(b, 74, 4),
    weiher({ ort, stelle, sperre }) { const [x, y] = ort([140, 154]); stelle(y + 4, s => O.kahn(s, x, y + 5, 24)); sperre([140, 154], 16) },
    offenersee({ stelle, sperre }) {
        stelle(118, s => O.kogge(s, 92, 122, 76)); sperre([92, 90], 46)
        stelle(214, s => O.seeschlange(s, 186, 216, 66)); sperre([188, 202], 40)
    },
    seeenge({ ort, stelle, sperre }) { const [x, y] = ort([135, 118]); stelle(y + 12, s => O.kogge(s, x, y + 16, 46, 1, "#3f6d9c")); sperre([135, 118], 28) },
    seebucht({ ort, stelle, sperre }) { const [x, y] = ort([196, 76]); stelle(y + 12, s => O.kogge(s, x, y + 18, 50)); sperre([196, 76], 30) },
    seeufer({ ort, stelle, sperre }) { const [x, y] = ort([150, 46]); stelle(y + 8, s => O.kahn(s, x, y + 8, 28)); sperre([150, 46], 18) },
    landzunge({ ort, stelle, sperre }) { const [x, y] = ort([222, 140]); stelle(y + 12, s => O.kogge(s, x, y + 18, 44, -1, "#3f6d9c")); sperre([222, 140], 28) },
    waldsee({ ort, stelle, sperre }) { const [x, y] = ort([128, 50]); stelle(y + 8, s => O.kahn(s, x, y + 8, 28)); sperre([128, 50], 18) },
    bergsee({ ort, stelle, sperre }) { const [x, y] = ort([144, 54]); stelle(y + 8, s => O.kahn(s, x, y + 8, 26, -1)); sperre([144, 54], 18) },
    waldbuchtsee({ ort, stelle, sperre }) { const [x, y] = ort([192, 76]); stelle(y + 8, s => O.kahn(s, x, y + 8, 30)); sperre([192, 76], 20) },
    fjord({ ort, stelle, sperre }) { const [x, y] = ort([196, 78]); stelle(y + 12, s => O.kogge(s, x, y + 20, 54)); sperre([196, 78], 32) },
    uferstrasse({ ort, stelle, sperre }) { const [x, y] = ort([110, 40]); stelle(y + 8, s => O.kahn(s, x, y + 8, 28, -1)); sperre([110, 40], 18) },
    kuestenweg({ ort, stelle, sperre }) { const [x, y] = ort([200, 74]); stelle(y + 12, s => O.kogge(s, x, y + 18, 46, 1, "#c08a24")); sperre([200, 74], 28) },
    muendung({ ort, stelle, sperre }) { const [x, y] = ort([92, 44]); stelle(y + 8, s => O.kahn(s, x, y + 8, 26)); sperre([92, 44], 16) },
    waldquelle: quelle, bergquelle: quelle
}
function quelle({ ort, stelle, sperre, da }) {
    const [x, y] = ort([M, 132]); sperre([M, 134], 32)
    for (const [dx, dy, g] of [[-22, 4, 20], [21, 2, 22], [-14, -15, 24], [12, -17, 26], [-15, 18, 16], [16, 20, 18], [0, 25, 13]].filter(q => da.wasser(x + q[0], y + q[1] - q[2] * 0.4) < 5)) { const p = [x + dx, y + dy]; stelle(p[1] - 2, s => O.felsen(s, p[0], p[1], g)) }
}
// Bridge in the middle; halb is half the length including ramps, it reads the shores from the terrain
function bruecke({ r, stelle, sperre, da }, halb, n) {
    const ufer = d => { let q = 0; while (q < 120 && da.wasser(...(r % 2 ? [M, M + d * q] : [M + d * q, M + 14])) > 0) q++; return M + d * q }
    const a = ufer(-1), e = ufer(1)
    if (r % 2) stelle(136, s => O.brueckeLaengs(s, M, a - 12, e + 10, n + 1))
    else stelle(136, s => O.brueckeQuer(s, Math.min(M - halb, a - 14), Math.max(M + halb, e + 14), M, a, e, n))
    for (let q = M - halb; q <= M + halb; q += 16) sperre([q, M], 26)
}

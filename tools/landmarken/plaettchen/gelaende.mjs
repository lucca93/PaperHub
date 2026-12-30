// Terrain of a tile: position of forest, mountains, water and path as distance fields, plus the wash of the ground.
// All positions apply to the unrotated tile, rotation only happens on reading.
//
// So that neighbouring tiles fit together, the same profile always applies at the edge:
// areas cover the whole side and end exactly in the corners, path and river cross perpendicularly in the middle,
// and all shading runs out to a fixed colour towards the edge.
import { G, M, zufall, streuwert, rauschen, weich, dreh, bezier, abstand, drin } from "./grundlagen.mjs"

export const FLUSS = 18, WEG = 11     // half widths
const N = G + 1

// Deviations of individual tiles. tiefe: belly depth of the area on one side; schwung: bend of river or path
const EIGEN = {
    lichtung: { loch: [M, M + 2, 72] },
    waldkapelle: { tiefe: [0, 0, 0, 172] },
    klosterinsel: { loch: [M, M + 4, 86] },
    weiher: { teich: [M, 152, 47], ende: 128 },
    waldquelle: { teich: [M, 128, 17], ende: 124 }, bergquelle: { teich: [M, 128, 17], ende: 124 },
    dorfende: { ende: 128 }, klosterweg: { ende: 118 }, burgweg: { ende: 124 },
    holzweg: { ende: 128, tiefe: [198, 0, 0, 0] }, stollenweg: { ende: 132 }, pilgerweg: { ende: 118, tiefe: [0, 80, 0, 80] },
    hafenweg: { ende: 142, tiefe: [98, 0, 0, 0] }, faehrstelle: { ende: 112, schwung: -14 },
    wassermuehle: { schwung: 30 }, flusslaende: { schwung: -26 },
    steinbruecke: { schwung: 0 }, brueckendorf: { schwung: 0 },
    seebruecke: { tiefe: [0, 72, 0, 72], schwung: 0 },
    seefeste: { tiefe: [92, 0, 0, 0] }, fischerweiler: { tiefe: [0, 0, 0, 178] }, landzunge: { tiefe: [0, 0, 0, 158] },
    bergruine: { tiefe: [92, 0, 0, 0] }, waldruine: { tiefe: [86, 0, 0, 0] },
    marktplatz: { platz: 60 }, strassenmarkt: { platz: 56, schwung: 0 },
    hofstrasse: { schwung: 24 }
}

export function gelaende(tile) {
    const e = tile.edges, eigen = EIGEN[tile.id] || {}, z = zufall(tile.id + "/gelaende"), keim = streuwert(tile.id)
    const seiten = b => [0, 1, 2, 3].filter(s => e[s] === b)
    const flaeche = s => "FBM".includes(e[s])

    function tiefe(s) {
        if (eigen.tiefe && eigen.tiefe[s]) return eigen.tiefe[s]
        const rest = [1, 2, 3].map(i => e[(s + i) % 4])
        if ("FBM".includes(rest[0]) && rest.every(b => b === rest[0])) return flaeche(s) ? 112 : { W: 92, S: 176, R: 124 }[e[s]]
        if (!flaeche(s)) return e[s] === "S" ? 74 : 64
        if (e[(s + 2) % 4] === e[s]) return 84
        if (/[SR]/.test(e)) return e[s] === "M" ? 96 : 86
        return { F: 92, B: 98, M: 102 }[e[s]]
    }
    const merker = {}
    const wackeln = (linie, weite, k) => linie.map((p, i) => {
        const t = i / (linie.length - 1), a = linie[Math.max(0, i - 1)], b = linie[Math.min(linie.length - 1, i + 1)], l = abstand(a, b) || 1
        const f = weich(Math.min(t, 1 - t) / 0.22) * weite * (rauschen(t * 5.5, k, keim) + 0.45 * rauschen(t * 13, k + 9, keim))
        return [p[0] - (b[1] - a[1]) / l * f, p[1] + (b[0] - a[0]) / l * f]
    })
    // Arc from corner to corner along one side. The fixed angle in the corners keeps neighbours apart.
    function linse(s) {
        if (merker[s]) return merker[s]
        const t = tiefe(s), w = 42 * Math.PI / 180, l = 58, m = M + z.von(-14, 14), weit = t > 130 ? 70 : 54
        const links = bezier([0, 0], [l * Math.cos(w), l * Math.sin(w)], [m - weit, t], [m, t])
        const rechts = bezier([m, t], [m + weit, t], [G - l * Math.cos(w), l * Math.sin(w)], [G, 0])
        return merker[s] = wackeln(links.concat(rechts.slice(1)), 6, s).map(p => dreh(p, s))
    }
    // Arc from corner s to corner s + 2, across the tile
    function quer(s) {
        const k = "q" + s % 2
        if (merker[k]) return merker[k]
        const v = /[SR]/.test(e) ? (("SR".includes(e[s % 2 + 1])) ? -9 : 9) : z.von(-5, 5)
        const c = [M + v, M - v].map((q, i) => s % 2 ? [M + v, M + v][i] : q), a = dreh([0, 0], s % 2), b = dreh([0, 0], s % 2 + 2)
        const d = [b[0] - a[0], b[1] - a[1]].map(q => q / Math.hypot(b[0] - a[0], b[1] - a[1]))
        const erst = bezier(a, [a[0] + d[0] * 60, a[1] + d[1] * 60], [c[0] - d[0] * 50, c[1] - d[1] * 50], c)
        const zweit = bezier(c, [c[0] + d[0] * 50, c[1] + d[1] * 50], [b[0] - d[0] * 60, b[1] - d[1] * 60], b)
        return merker[k] = wackeln(erst.concat(zweit.slice(1)), 11, 7)
    }
    const ecke = (i, w = 0) => { const p = dreh([0, 0], i); return [p[0] < M ? -w : G + w, p[1] < M ? -w : G + w] }
    const kreis = ([x, y, r]) => {
        const p = []
        for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, q = r * (1 + 0.14 * rauschen(Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3 + 5, keim) + 0.05 * rauschen(Math.cos(a) * 3.4 + 9, Math.sin(a) * 3.4 + 9, keim)); p.push([x + Math.cos(a) * q * 1.04, y + Math.sin(a) * q * 0.96]) }
        return p
    }
    const linsenflaeche = s => ({ kurven: [linse(s)], poly: [[...linse(s), ecke(s + 1, 60), ecke(s, 60)]] })

    function gebiete(b) {
        const s = seiten(b)
        if (!s.length) return []
        let aus
        if (s.length === 1 || tile.split.includes(b)) aus = s.map(linsenflaeche)
        else if (s.length === 2 && s[1] - s[0] !== 2) {
            const a = s[1] - s[0] === 1 ? s[0] : 3, q = quer(a)
            aus = [{ kurven: [q], poly: [[...q, ...(abstand(q[q.length - 1], ecke(a)) < 1 ? [ecke(a, 60), ecke(a + 1, 200), ecke(a + 2, 60)] : [ecke(a + 2, 60), ecke(a + 1, 200), ecke(a, 60)])]] }]
        } else {
            const rest = [0, 1, 2, 3].filter(i => !s.includes(i)).map(linsenflaeche)
            aus = [{ kurven: rest.flatMap(q => q.kurven), poly: rest.flatMap(q => q.poly), umkehr: true }]
        }
        if (eigen.loch) { const k = kreis(eigen.loch); aus[0].kurven.push(k); aus[0].poly.push(k) }
        return aus
    }
    const feldVon = (liste) => {
        const f = new Float32Array(N * N).fill(-999)
        for (const g of liste) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            let d = 9999
            for (const k of g.kurven) for (let i = 1; i < k.length; i++) d = Math.min(d, strecke(x, y, k[i - 1], k[i])[0])
            const p = [Math.min(G - 0.01, Math.max(0.01, x)), Math.min(G - 0.01, Math.max(0.01, y))]
            const innen = g.poly.some(q => drin(p, q)) !== !!g.umkehr
            f[y * N + x] = Math.max(f[y * N + x], innen ? d : -d)
        }
        return f
    }

    // Rivers and paths as centre lines. The piece at the edge stays straight and of equal width.
    function linien(b, halb) {
        const s = seiten(b), aus = [], ende = eigen.ende || 130, sch = eigen.schwung
        const rand = i => [dreh([M, -8], i), dreh([M, 26], i)]
        const wellig = (l, w) => l.map((p, i) => {
            const nah = Math.min(p[0], p[1], G - p[0], G - p[1]), a = l[Math.max(0, i - 1)], c = l[Math.min(l.length - 1, i + 1)], n = abstand(a, c) || 1
            const f = weich((nah - 20) / 34) * w * rauschen(i / 7, 3, keim + b.charCodeAt(0))
            return [p[0] - (c[1] - a[1]) / n * f, p[1] + (c[0] - a[0]) / n * f]
        })
        const gegen = (i, k) => {
            const w = k === undefined ? z.wahl([-1, 1]) * z.von(b === "R" ? 13 : 7, b === "R" ? 24 : 15) : k
            const p = v => dreh(v, i)
            const oben = bezier(p([M, -8]), p([M, 48]), p([M + w, 80]), p([M + w * 0.7, M])), unten = bezier(p([M + w * 0.7, M]), p([M + w * 0.4, 190]), p([M, 222]), p([M, G + 8]))
            return oben.concat(unten.slice(1))
        }
        if (s.length === 1) {
            const see = b === "R" && e.includes("M")
            const l = see ? 200 : ende
            const bogen = bezier(dreh([M, -8], s[0]), dreh([M, 40], s[0]), dreh([M + (see ? 16 : -10), 60], s[0]), dreh([M, l], s[0]), 30)
            aus.push({ punkte: wellig(bogen, 5), halb, schluss: b === "R" && !see && !eigen.teich ? 7 : halb })
        } else if (s.length === 2 && s[1] - s[0] === 2) aus.push({ punkte: wellig(gegen(s[0], sch), b === "R" ? 5 : 3), halb })
        else if (s.length === 2) {
            const a = s[1] - s[0] === 1 ? s[0] : 3, p = v => dreh(v, a)
            aus.push({ punkte: wellig(bezier(p([M, -8]), p([M, 74]), p([196, M]), p([G + 8, M]), 48), b === "R" ? 7 : 4), halb })
        } else if (s.length === 3) {
            const einzeln = [0, 1, 2, 3].find(i => !s.includes(i)), ab = (einzeln + 2) % 4
            const lang = gegen((einzeln + 1) % 4, (einzeln + 1) % 4 < 2 ? 5 : -5)
            aus.push({ punkte: wellig(lang, 4), halb })
            const p = v => dreh(v, ab)
            aus.push({ punkte: bezier(p([M, -8]), p([M, 60]), p([M + (b === "R" ? 26 : 8), 90]), p([M + (b === "R" ? 12 : 0), M - 7])), halb })
        } else if (s.length === 4) for (const i of [0, 1]) aus.push({ punkte: wellig(gegen(i, i ? 5 : -5), 3), halb })
        return aus
    }
    const feldLinien = liste => {
        const f = new Float32Array(N * N).fill(-999)
        for (const l of liste) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            let d = 9999, h = l.halb
            for (let i = 1; i < l.punkte.length; i++) {
                const [q, t] = strecke(x, y, l.punkte[i - 1], l.punkte[i])
                if (q < d) { d = q; h = l.schluss === undefined ? l.halb : l.halb + (l.schluss - l.halb) * weich(((i + t) / l.punkte.length - 0.35) / 0.65) }
            }
            f[y * N + x] = Math.max(f[y * N + x], h - d)
        }
        return f
    }

    const fluss = linien("R", FLUSS), wege = linien("S", WEG)
    let wasser = verbinde(feldVon(gebiete("M")), feldLinien(fluss), 16)
    if (eigen.teich) wasser = verbinde(wasser, feldVon([{ kurven: [kreis(eigen.teich)], poly: [kreis(eigen.teich)] }]), 14)
    let weg = feldLinien(wege)
    if (eigen.platz) { const k = kreis([M, M, eigen.platz]); weg = verbinde(weg, feldVon([{ kurven: [k], poly: [k] }]), 8) }
    return { tile, eigen, fluss, wege, felder: { wald: feldVon(gebiete("F")), berg: feldVon(gebiete("B")), wasser, weg } }
}

// Union of two fields with a soft transition, gives round river mouths
function verbinde(a, b, k) {
    return a.map((v, i) => { const h = Math.max(0, k - Math.abs(v - b[i])) / k; return Math.max(v, b[i]) + h * h * k * 0.25 })
}
function strecke(x, y, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy
    const t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0
    return [Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), t]
}

// Reading a field in the rotated tile. Positive means inside, the unit is the tile unit.
export function ablesen(feld, r) {
    return (x, y) => {
        const p = dreh([Math.max(0, Math.min(G, x)), Math.max(0, Math.min(G, y))], 4 - r)
        const xi = Math.min(N - 2, Math.floor(p[0])), yi = Math.min(N - 2, Math.floor(p[1])), u = p[0] - xi, v = p[1] - yi, i = yi * N + xi
        return (feld[i] * (1 - u) + feld[i + 1] * u) * (1 - v) + (feld[i + N] * (1 - u) + feld[i + N + 1] * u) * v
    }
}

// Wash: colour areas as with a brush, shore lines as with a pen. fein = pixels per unit
export function lavierung(land, r, fein) {
    const b = G * fein, rgb = new Uint8Array(b * b * 3), keim = streuwert(land.tile.id + r), e = land.tile.edges
    const da = Object.fromEntries(Object.entries(land.felder).map(([k, f]) => [k, f[0] > -999 || f.some(v => v > -999) ? ablesen(f, r) : null]))
    const kante = [0, 1, 2, 3].map(d => e[(d - r + 4) % 4])
    const farbe = [0, 0, 0]
    const misch = (c, t) => { if (t > 0) { const q = Math.min(1, t); for (let i = 0; i < 3; i++) farbe[i] += (c[i] - farbe[i]) * q } }
    for (let py = 0; py < b; py++) for (let px = 0; px < b; px++) {
        const x = (px + 0.5) / fein, y = (py + 0.5) / fein
        // rand: 0 at the edge, 1 inside. At river and path points inside applies, the profile is fixed there anyway.
        let rand = 1
        const ab = [y, G - x, G - y, x], laengs = [x, y, x, y]
        for (let d = 0; d < 4; d++) if (!("RS".includes(kante[d]) && Math.abs(laengs[d] - M) < 40)) rand = Math.min(rand, weich((ab[d] - 1) / 26))
        const innen = weich(Math.min(ab[0], ab[1], ab[2], ab[3]) / 40)
        const n1 = rauschen(x / 54, y / 54, keim) * innen, n2 = rauschen(x / 20, y / 20, keim + 1) * innen, n3 = rauschen(x / 7, y / 7, keim + 2)
        const papier = rauschen(x / 30, y / 30, 77, 9)

        farbe[0] = 224; farbe[1] = 218; farbe[2] = 160
        misch([196, 206, 130], Math.max(0, n1 * 0.75 + n2 * 0.25))
        misch([238, 224, 178], Math.max(0, -n1 * 0.7 - n2 * 0.3))
        misch([210, 205, 145], Math.max(0, papier) * 0.25)

        if (da.berg) {
            const d = da.berg(x, y)
            misch([206, 187, 150], weich((d + 5 * rand + (n3 * 2 + n2 * 5) * rand) / (0.8 + 13 * rand)))
            if (d > 0) misch([184, 160, 122], Math.max(0, n2) * 0.5)
        }
        if (da.wald) {
            const d = da.wald(x, y) + n3 * 1.6 * rand
            misch([176, 188, 112], Math.exp(-((d / 9) ** 2)) * 0.5 * rand * (d < 0 ? 1 : 0))
            misch([112, 136, 84], (d + 0.4) / 0.8)
        }
        if (da.weg) {
            const d = da.weg(x, y) + n3 * 0.5 * rand
            misch([198, 176, 118], Math.exp(-((Math.min(0, d) / 3.2) ** 2)) * 0.5)
            misch([244, 231, 197], (d + 0.4) / 0.8)
            if (d > 0) misch([214, 186, 134], Math.exp(-((d / 2.6) ** 2)) * 0.65)
            misch([88, 58, 32], strich(d + 0.2, 0.75 + 0.3 * n3 * rand) * (n2 * 0.9 + n3 * 0.5 < -0.42 ? 0.25 : 0.95))
        }
        if (da.wasser) {
            const d = da.wasser(x, y) + n3 * 0.6 * rand
            misch([238, 226, 180], Math.exp(-(((d + 2.5) / 3.5) ** 2)) * 0.8 * (d < 0 ? 1 : 0) * rand)
            misch([110, 163, 188], (d + 0.4) / 0.8)
            if (d > 0) {
                misch([176, 210, 216], Math.exp(-((d / 8) ** 2)) * 0.75 * rand)
                misch([92, 146, 176], Math.max(0, n1 * 0.7 + n2 * 0.3) * 0.4)
                misch([134, 182, 201], Math.max(0, -n1 * 0.7 - n2 * 0.3) * 0.4)
                const tief = [[4.6, 0.62], [9.4, 0.5], [15.5, 0.42], [23, 0.34]]
                for (const [t, w] of tief) {
                    const s = rauschen(x / 13 + t * 7, y / 13, keim + 5) * innen
                    misch([44, 92, 126], strich(d - t - s * 0.7, w) * (s < -0.35 ? 0 : 0.85) * rand)
                }
            }
            misch([46, 44, 44], strich(d, 0.95 + 0.35 * n3 * rand) * 0.95)
        }
        const o = (py * b + px) * 3
        for (let i = 0; i < 3; i++) rgb[o + i] = Math.max(0, Math.min(255, Math.round(farbe[i])))
    }
    return { breite: b, hoehe: b, rgb }
}
const strich = (d, halb) => Math.max(0, Math.min(1, (halb - Math.abs(d)) / 0.35 + 0.5))

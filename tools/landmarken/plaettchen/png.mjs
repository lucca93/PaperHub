// Read and write PNG, reduce colours to a common palette. Only with Node built-ins.
import zlib from "node:zlib"

const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n })
function block(name, daten) {
    const b = Buffer.alloc(daten.length + 12)
    b.writeUInt32BE(daten.length, 0); b.write(name, 4, "latin1"); daten.copy(b, 8)
    let c = 0xFFFFFFFF
    for (let i = 4; i < b.length - 4; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8)
    b.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0, b.length - 4)
    return b
}
function datei(breite, hoehe, art, mehr, zeilen, stufe) {
    const kopf = Buffer.alloc(13)
    kopf.writeUInt32BE(breite, 0); kopf.writeUInt32BE(hoehe, 4); kopf[8] = 8; kopf[9] = art
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), block("IHDR", kopf), ...mehr,
        block("IDAT", zlib.deflateSync(zeilen, { level: stufe, memLevel: 9 })), block("IEND", Buffer.alloc(0))])
}

// Colour image without opacity, rgb as Uint8Array
export function schreibeRgb(rgb, breite, hoehe, stufe = 3) {
    const n = breite * 3, z = Buffer.alloc((n + 1) * hoehe)
    for (let y = 0; y < hoehe; y++) {
        const o = y * (n + 1)
        z[o] = 1
        for (let i = 0; i < n; i++) z[o + 1 + i] = rgb[y * n + i] - (i >= 3 ? rgb[y * n + i - 3] : 0)
    }
    return datei(breite, hoehe, 2, [], z, stufe)
}

// deckkraft: one value per colour; if missing, everything is opaque
export function schreibePalette(nummern, palette, breite, hoehe, deckkraft) {
    const z = Buffer.alloc((breite + 1) * hoehe)
    for (let y = 0; y < hoehe; y++) z.set(nummern.subarray(y * breite, (y + 1) * breite), y * (breite + 1) + 1)
    return datei(breite, hoehe, 3, [block("PLTE", Buffer.from(palette.flat())), ...(deckkraft ? [block("tRNS", Buffer.from(deckkraft))] : [])], z, 9)
}

// → { breite, hoehe, rgb, palette }. Reads 8-bit images as greyscale, RGB, palette or RGBA (opacity is dropped).
export function liesPng(inhalt) {
    let o = 8, breite, hoehe, art, palette
    const daten = []
    while (o < inhalt.length) {
        const n = inhalt.readUInt32BE(o), name = inhalt.toString("latin1", o + 4, o + 8), d = inhalt.subarray(o + 8, o + 8 + n)
        if (name === "IHDR") {
            breite = d.readUInt32BE(0); hoehe = d.readUInt32BE(4); art = d[9]
            if (d[8] !== 8 || d[12]) throw new Error("PNG type not supported")
        } else if (name === "PLTE") palette = d
        else if (name === "IDAT") daten.push(d)
        o += n + 12
    }
    const k = { 0: 1, 2: 3, 3: 1, 6: 4 }[art], roh = zlib.inflateSync(Buffer.concat(daten)), z = breite * k
    const bild = new Uint8Array(z * hoehe)
    for (let y = 0; y < hoehe; y++) {
        const filter = roh[y * (z + 1)]
        for (let i = 0; i < z; i++) {
            const a = i >= k ? bild[y * z + i - k] : 0, b = y ? bild[(y - 1) * z + i] : 0, c = i >= k && y ? bild[(y - 1) * z + i - k] : 0
            let v = 0
            if (filter === 1) v = a
            else if (filter === 2) v = b
            else if (filter === 3) v = (a + b) >> 1
            else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
            bild[y * z + i] = roh[y * (z + 1) + 1 + i] + v
        }
    }
    const rgb = new Uint8Array(breite * hoehe * 3)
    for (let i = 0; i < breite * hoehe; i++) for (let q = 0; q < 3; q++) {
        rgb[i * 3 + q] = art === 3 ? palette[bild[i] * 3 + q] : art === 0 ? bild[i] : bild[i * k + q]
    }
    return { breite, hoehe, rgb, palette: palette && Array.from({ length: palette.length / 3 }, (_, i) => [...palette.subarray(i * 3, i * 3 + 3)]) }
}

// Downscales by an integer divisor by averaging
export function verkleinere(bild, teiler) {
    const b = Math.floor(bild.breite / teiler), h = Math.floor(bild.hoehe / teiler), rgb = new Uint8Array(b * h * 3)
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) for (let q = 0; q < 3; q++) {
        let s = 0
        for (let j = 0; j < teiler; j++) for (let i = 0; i < teiler; i++) s += bild.rgb[((y * teiler + j) * bild.breite + x * teiler + i) * 3 + q]
        rgb[(y * b + x) * 3 + q] = Math.round(s / teiler / teiler)
    }
    return { breite: b, hoehe: h, rgb }
}

// Common palette: median cut over all occurring colours, then a few rounds of means
export function bildePalette(bilder, anzahl) {
    const zaehler = new Map()
    for (const { rgb } of bilder) for (let i = 0; i < rgb.length; i += 3 * 5) {
        const s = (rgb[i] >> 2) << 12 | (rgb[i + 1] >> 2) << 6 | rgb[i + 2] >> 2
        zaehler.set(s, (zaehler.get(s) || 0) + 1)
    }
    const farben = [...zaehler].map(([s, n]) => [(s >> 12) * 4 + 2, (s >> 6 & 63) * 4 + 2, (s & 63) * 4 + 2, Math.pow(n, 0.6)])
    let kisten = [farben]
    const mass = k => {
        let beste = [0, 0]
        for (let q = 0; q < 3; q++) {
            let m = 0, g = 0, v = 0
            for (const f of k) { m += f[q] * f[3]; g += f[3] }
            m /= g
            for (const f of k) v += (f[q] - m) ** 2 * f[3]
            if (v > beste[0]) beste = [v, q]
        }
        return beste
    }
    let werte = [mass(farben)]
    while (kisten.length < anzahl) {
        let i = 0
        werte.forEach((w, j) => { if (w[0] > werte[i][0]) i = j })
        const q = werte[i][1], k = kisten[i].sort((a, b) => a[q] - b[q])
        let halb = k.reduce((s, f) => s + f[3], 0) / 2, n = 0
        while (n < k.length - 1 && halb > 0) halb -= k[n++][3]
        n = Math.max(1, n)
        const a = k.slice(0, n), b = k.slice(n)
        kisten.splice(i, 1, a, b); werte.splice(i, 1, mass(a), mass(b))
    }
    let palette = kisten.map(k => [0, 1, 2].map(q => k.reduce((s, f) => s + f[q] * f[3], 0) / k.reduce((s, f) => s + f[3], 0)))
    for (let runde = 0; runde < 8; runde++) {
        const summe = palette.map(() => [0, 0, 0, 0])
        for (const f of farben) {
            const s = summe[naechste(palette, f[0], f[1], f[2])]
            for (let q = 0; q < 3; q++) s[q] += f[q] * f[3]
            s[3] += f[3]
        }
        palette = palette.map((p, i) => summe[i][3] ? summe[i].slice(0, 3).map(v => v / summe[i][3]) : p)
    }
    return palette.map(p => p.map(Math.round)).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])
}
function naechste(palette, r, g, b) {
    let nr = 0, beste = Infinity
    for (let i = 0; i < palette.length; i++) {
        const p = palette[i], d = (p[0] - r) ** 2 * 0.8 + (p[1] - g) ** 2 * 1.3 + (p[2] - b) ** 2 * 0.6
        if (d < beste) { beste = d; nr = i }
    }
    return nr
}
export function zuPalette(rgb, palette, merker) {
    const aus = new Uint8Array(rgb.length / 3)
    for (let i = 0; i < aus.length; i++) {
        const s = rgb[i * 3] << 16 | rgb[i * 3 + 1] << 8 | rgb[i * 3 + 2]
        let n = merker.get(s)
        if (n === undefined) merker.set(s, n = naechste(palette, rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]))
        aus[i] = n
    }
    return aus
}

// Single large image (RGBA) with its own palette, at most 256 colours including opacity. Counts exact colours by
// frequency so that gradients like the sky get enough steps. gewicht below 1 boosts rare colours.
export function feinesPng({ w, h, px }, gewicht = 0.85, anzahl = 256) {
    const G = [0.8, 1.3, 0.6, 1], eimer = new Map(), leer = t => px[t + 3] < 8
    for (let t = 0; t < px.length; t += 4) if (!leer(t)) {
        const s = ((px[t] >> 1) * 128 + (px[t + 1] >> 1)) * 16384 + (px[t + 2] >> 1) * 128 + (px[t + 3] >> 1)
        let b = eimer.get(s)
        if (!b) eimer.set(s, b = [0, 0, 0, 0, 0])
        for (let q = 0; q < 4; q++) b[q] += px[t + q]
        b[4]++
    }
    const farben = [...eimer.values()].map(b => [b[0] / b[4], b[1] / b[4], b[2] / b[4], b[3] / b[4], Math.pow(b[4], gewicht)])
    const mitte = l => { const s = [0, 0, 0, 0, 0]; for (const f of l) { for (let q = 0; q < 4; q++) s[q] += f[q] * f[4]; s[4] += f[4] } return s.slice(0, 4).map(v => v / s[4]) }
    const kiste = l => {
        const m = mitte(l)
        let mass = 0, achse = 0
        for (let q = 0; q < 4; q++) { let v = 0; for (const f of l) v += (f[q] - m[q]) ** 2 * f[4] * G[q]; if (v > mass) { mass = v; achse = q } }
        return { l, m, mass, achse }
    }
    // Always cut where the deviation decreases most
    const kisten = [kiste(farben)]
    while (kisten.length < anzahl - 1) {
        const k = kisten.reduce((a, b) => b.mass > a.mass ? b : a), q = k.achse
        if (!k.mass) break
        k.l.sort((a, b) => a[q] - b[q])
        const g = k.l.reduce((s, f) => s + f[4], 0), m = k.m[q] * g
        let ga = 0, ma = 0, beste = -1, n = 1
        for (let i = 0; i < k.l.length - 1; i++) {
            ga += k.l[i][4]; ma += k.l[i][4] * k.l[i][q]
            const w = ma * ma / ga + (m - ma) ** 2 / (g - ga)
            if (w > beste) { beste = w; n = i + 1 }
        }
        kisten.splice(kisten.indexOf(k), 1, kiste(k.l.slice(0, n)), kiste(k.l.slice(n)))
    }
    let palette = kisten.map(k => k.m)
    const naechste = (r, g, b, a) => { let nr = 0, beste = Infinity; for (let i = 0; i < palette.length; i++) { const p = palette[i], d = (p[0] - r) ** 2 * G[0] + (p[1] - g) ** 2 * G[1] + (p[2] - b) ** 2 * G[2] + (p[3] - a) ** 2 * G[3]; if (d < beste) { beste = d; nr = i } } return nr }
    for (let runde = 0; runde < 12; runde++) {
        const teile = palette.map(() => [])
        for (const f of farben) teile[naechste(f[0], f[1], f[2], f[3])].push(f)
        palette = palette.map((p, i) => teile[i].length ? mitte(teile[i]) : p)
    }
    palette = palette.map(p => p.map(Math.round)).sort((a, b) => a[3] - b[3] || a[0] + a[1] + a[2] - b[0] - b[1] - b[2])
    const merker = new Map(), nummern = new Uint8Array(w * h)
    for (let t = 0; t < px.length; t += 4) {
        const s = leer(t) ? -1 : ((px[t] * 256 + px[t + 1]) * 256 + px[t + 2]) * 256 + px[t + 3]
        let n = merker.get(s)
        if (n === undefined) merker.set(s, n = s < 0 ? 0 : 1 + naechste(px[t], px[t + 1], px[t + 2], px[t + 3]))
        nummern[t / 4] = n
    }
    const blass = palette.filter(p => p[3] < 255).length
    return schreibePalette(nummern, [[0, 0, 0], ...palette.map(p => p.slice(0, 3))], w, h, blass || merker.has(-1) ? [0, ...palette.slice(0, blass).map(p => p[3])] : undefined)
}

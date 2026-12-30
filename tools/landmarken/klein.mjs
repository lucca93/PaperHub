// Small images for the map and the portraits: E-Ink should never unpack a large image just to show it small.
// art/klein/tiles (150), art/klein/bauten (132, which is 88 % of that), art/figuren (400 and 210 from tools/landmarken/vorlagen)
// and the dashed frame for spaces that only fit after rotating.
// Usage: node tools/landmarken/klein.mjs [tiles] [bauten] [figuren] [rahmen]
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { ART, HIER, TMP, pngLesen, pngSchreiben, rastern } from "./figuren-stift.mjs"
import { bildePalette, liesPng, schreibePalette, zuPalette } from "./plaettchen/png.mjs"

const VORLAGEN = join(HIER, "vorlagen")

// Averages over areas. Colours count according to their opacity, otherwise edges would get a dark fringe.
function kleiner({ w, h, px }, size) {
    const f = w / size, tief = Math.round(h / f), out = new Uint8Array(size * tief * 4)
    for (let y = 0; y < tief; y++) for (let x = 0; x < size; x++) {
        const summe = [0, 0, 0, 0]
        let flaeche = 0
        for (let v = Math.floor(y * f); v < Math.min(h, (y + 1) * f); v++) for (let u = Math.floor(x * f); u < Math.min(w, (x + 1) * f); u++) {
            const teil = (Math.min(v + 1, (y + 1) * f) - Math.max(v, y * f)) * (Math.min(u + 1, (x + 1) * f) - Math.max(u, x * f)), i = (v * w + u) * 4, deck = px[i + 3] * teil
            flaeche += teil
            summe[3] += deck
            for (let q = 0; q < 3; q++) summe[q] += px[i + q] * deck
        }
        const o = (y * size + x) * 4
        for (let q = 0; q < 3; q++) out[o + q] = summe[3] ? Math.round(summe[q] / summe[3]) : 0
        out[o + 3] = Math.round(summe[3] / flaeche)
    }
    return { w: size, h: tief, px: out }
}
const deckend = ({ breite, hoehe, rgb }) => { const px = new Uint8Array(breite * hoehe * 4).fill(255); for (let i = 0; i < breite * hoehe; i++) px.set(rgb.subarray(i * 3, i * 3 + 3), i * 4); return { w: breite, h: hoehe, px } }
const nurFarbe = px => { const rgb = new Uint8Array(px.length / 4 * 3); for (let i = 0; i < px.length / 4; i++) rgb.set(px.subarray(i * 4, i * 4 + 3), i * 3); return rgb }

// At most 256 colours: one empty, 7 opacity steps of 8 edge colours each, the rest opaque
const RAND = 8, STUFEN = 7
function sparsam({ w, h, px }) {
    const voll = [], rand = [], aus = new Uint8Array(w * h)
    for (let i = 0; i < w * h; i++) { const a = px[i * 4 + 3]; if (a > 247) voll.push(i); else if (a > 7) rand.push(i) }
    const farben = liste => { const rgb = new Uint8Array(liste.length * 3); liste.forEach((i, n) => rgb.set(px.subarray(i * 4, i * 4 + 3), n * 3)); return rgb }
    const palette = [[0, 0, 0]], deckkraft = [0]
    if (rand.length) {
        const rgb = farben(rand), saum = bildePalette([{ rgb }], RAND), nummern = zuPalette(rgb, saum, new Map())
        for (let s = 1; s <= STUFEN; s++) for (const farbe of saum) { palette.push(farbe); deckkraft.push(Math.round(s * 255 / (STUFEN + 1))) }
        rand.forEach((i, n) => { aus[i] = 1 + (Math.max(1, Math.min(STUFEN, Math.round(px[i * 4 + 3] * (STUFEN + 1) / 255))) - 1) * RAND + nummern[n] })
    }
    const rgb = farben(voll), mitte = bildePalette([{ rgb }], 256 - palette.length), nummern = zuPalette(rgb, mitte, new Map()), ab = palette.length
    voll.forEach((i, n) => { aus[i] = ab + nummern[n] })
    return schreibePalette(aus, [...palette, ...mitte], w, h, deckkraft)
}

function ordner(...teile) { const ziel = join(ART, ...teile); rmSync(ziel, { recursive: true, force: true }); mkdirSync(ziel, { recursive: true }); return ziel }
const melde = (name, daten) => console.log(name, daten.length, "images", Math.round(daten.reduce((s, d) => s + d.length, 0) / 1024), "KB")

const TEILE = {
    tiles() {
        const ziel = ordner("klein", "tiles"), merker = new Map(), daten = []
        let palette
        for (const name of readdirSync(join(ART, "tiles"))) {
            const bild = liesPng(readFileSync(join(ART, "tiles", name))), klein = kleiner(deckend(bild), 150)
            if (JSON.stringify(palette) !== JSON.stringify(bild.palette)) { palette = bild.palette; merker.clear() }
            daten.push(schreibePalette(zuPalette(nurFarbe(klein.px), palette, merker), palette, klein.w, klein.h))
            writeFileSync(join(ziel, name), daten[daten.length - 1])
        }
        melde("tiles", daten)
    },
    bauten() {
        const ziel = ordner("klein", "bauten")
        melde("bauten", readdirSync(join(ART, "bauten")).map(name => { const d = sparsam(kleiner(pngLesen(join(ART, "bauten", name)), 132)); writeFileSync(join(ziel, name), d); return d }))
    },
    figuren() {
        const namen = readdirSync(VORLAGEN).filter(name => name.endsWith(".svg")).map(name => name.slice(0, -4)), ziel = ordner("figuren"), daten = []
        rastern(namen.map(name => ({ svg: join(VORLAGEN, name + ".svg"), png: join(TMP, "bildnis-" + name + ".png"), w: 1600, h: 1600 })))
        for (const name of namen) for (const size of [400, 210]) {
            daten.push(sparsam(kleiner(pngLesen(join(TMP, "bildnis-" + name + ".png")), size)))
            writeFileSync(join(ziel, name + "-" + size + ".png"), daten[daten.length - 1])
        }
        melde("figuren", daten)
    },
    // 64 × 64: fixed corners of 20, one dash each in between
    rahmen() {
        const w = 64, px = new Uint8Array(w * w * 4), dick = 5, strich = i => i < 20 || i >= 44 || i >= 26 && i < 38
        for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
            const quer = y < dick || y >= w - dick, hoch = x < dick || x >= w - dick
            if (quer && strich(x) || hoch && strich(y)) px.set([51, 36, 27, 255], (y * w + x) * 4)
        }
        pngSchreiben(join(ART, "schmuck", "feld-gestrichelt.png"), { w, h: w, px }, true)
    }
}

const nur = process.argv.slice(2)
mkdirSync(TMP, { recursive: true })
for (const [name, mache] of Object.entries(TEILE)) if (!nur.length || nur.includes(name)) mache()

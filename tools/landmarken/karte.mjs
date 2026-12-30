// Check images from finished tiles.
//   node tools/landmarken/karte.mjs uebersicht out.png [--mass 135] [--spalten 16] [--nur id,id] [--grau]
//   node tools/landmarken/karte.mjs karte out.png [--mass 200] [--breite 7] [--hoehe 7] [--start 1] [--grau]
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { TILES, edgeAt, plainRotation } from "../../modules/ch.paperhub.landmarken/rules/tiles.mjs"
import { zufall } from "./plaettchen/grundlagen.mjs"
import { liesPng, schreibeRgb } from "./plaettchen/png.mjs"

const [art, aus] = process.argv.slice(2)
const wert = (n, sonst) => { const i = process.argv.indexOf("--" + n); return i < 0 ? sonst : process.argv[i + 1] }
const quelle = path.resolve(wert("quelle", path.join(path.dirname(fileURLToPath(import.meta.url)), "../../modules/ch.paperhub.landmarken/art/tiles")))
const mass = Number(wert("mass", art === "karte" ? 200 : 135)), grau = process.argv.includes("--grau")
const speicher = {}
const bild = name => speicher[name] || (speicher[name] = auf(liesPng(fs.readFileSync(path.join(quelle, name + ".png"))), mass))

// Downscale to any edge length with area weighting
function auf({ breite, rgb }, n) {
    if (n === breite) return rgb
    const f = breite / n, zeile = new Float32Array(n * breite * 3), b = new Uint8Array(n * n * 3)
    const anteile = i => { const a = i * f, e = a + f, l = []; for (let k = Math.floor(a); k < Math.min(breite, Math.ceil(e)); k++) l.push([k, (Math.min(e, k + 1) - Math.max(a, k)) / f]); return l }
    for (let x = 0; x < n; x++) for (const [k, w] of anteile(x)) for (let y = 0; y < breite; y++) for (let q = 0; q < 3; q++) zeile[(y * n + x) * 3 + q] += rgb[(y * breite + k) * 3 + q] * w
    for (let y = 0; y < n; y++) { const t = anteile(y); for (let x = 0; x < n * 3; x++) { let s = 0; for (const [k, w] of t) s += zeile[k * n * 3 + x] * w; b[y * n * 3 + x] = Math.round(s) } }
    return b
}
function sammle(felder, spalten, zeilen, luft) {
    const b = spalten * (mass + luft) + luft, h = zeilen * (mass + luft) + luft, rgb = new Uint8Array(b * h * 3).fill(luft ? 70 : 236)
    for (const { x, y, name } of felder) {
        const t = bild(name)
        for (let j = 0; j < mass; j++) rgb.set(t.subarray(j * mass * 3, (j + 1) * mass * 3), ((y * (mass + luft) + luft + j) * b + x * (mass + luft) + luft) * 3)
    }
    if (grau) for (let i = 0; i < rgb.length; i += 3) rgb[i] = rgb[i + 1] = rgb[i + 2] = Math.round(rgb[i] * 0.299 + rgb[i + 1] * 0.587 + rgb[i + 2] * 0.114)
    fs.mkdirSync(path.dirname(path.resolve(aus)), { recursive: true })
    fs.writeFileSync(aus, schreibeRgb(rgb, b, h, 6))
    console.log(`${aus} ${b} × ${h}`)
}

if (art === "uebersicht") {
    const nur = wert("nur", "").split(",").filter(Boolean), spalten = Number(wert("spalten", 16))
    const namen = TILES.filter(t => !nur.length || nur.includes(t.id)).flatMap(t => [0, 1, 2, 3].filter(r => plainRotation(t, r) === r && (!wert("drehung") || Number(wert("drehung")) === r)).map(r => `${t.id}-${r}`))
    sammle(namen.map((name, i) => ({ name, x: i % spalten, y: Math.floor(i / spalten) })), spalten, Math.ceil(namen.length / spalten), 4)
} else if (art === "karte") {
    // Fill according to the rules: the space with the fewest fitting tiles first, every tile as rarely as possible
    const b = Number(wert("breite", 7)), h = Number(wert("hoehe", 7)), z = zufall("karte" + wert("start", 1)), nurBuchstaben = wert("buchstaben")
    const arten = TILES.flatMap((t, i) => [0, 1, 2, 3].filter(r => plainRotation(t, r) === r).map(r => ({ t, i, r }))).filter(a => !nurBuchstaben || [...a.t.edges].every(e => nurBuchstaben.includes(e)))
    let gitter
    for (let versuch = 0; versuch < 400; versuch++) {
        gitter = {}
        const oft = TILES.map(() => 0)
        let gut = true
        for (let n = 0; n < b * h && gut; n++) {
            let wahl = null
            for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (!gitter[x + "," + y]) {
                const nachbarn = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy], d) => { const q = gitter[(x + dx) + "," + (y + dy)]; return q ? edgeAt(q.t, q.r, (d + 2) % 4) : null })
                const p = arten.filter(a => nachbarn.every((e, d) => !e || edgeAt(a.t, a.r, d) === e))
                const w = p.length + z() * 0.5
                if (!wahl || w < wahl.w) wahl = { x, y, p, w }
            }
            if (!wahl.p.length) gut = false
            else {
                const p = wahl.p.map(a => [oft[a.i] * 3 + z() + (a.t.landmark ? 0 : 0.35), a]).sort((c, d) => c[0] - d[0])[0][1]
                oft[p.i]++; gitter[wahl.x + "," + wahl.y] = p
            }
        }
        if (gut) break
        gitter = null
    }
    if (!gitter) throw new Error("No map found")
    sammle(Object.entries(gitter).map(([k, a]) => ({ x: Number(k.split(",")[0]), y: Number(k.split(",")[1]), name: `${a.t.id}-${a.r}` })), b, h, 0)
} else throw new Error("specify uebersicht or karte")

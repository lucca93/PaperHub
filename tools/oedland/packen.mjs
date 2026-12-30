// Packing: makes finished palette images smaller without anyone seeing it.
//   node tools/oedland/packen.mjs [--spiel 8] bild.png …     by hand
//   packen(path)  or  packen(path, 5)                        at the end of a generator
// If a pixel differs by at most `spiel` per colour channel from the already set neighbour to the left, top left, top or top right, it takes
// its colour. The comparison is always with the original colour, so nothing can drift. Only the fine grain is affected; lines and
// edges stay, as do calm areas (otherwise horizontal steps would appear there). Palette, size and alpha stay the same.
// Packing twice does no harm, but hardly gains anything more.
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { resolve } from "node:path"
import * as zlib from "node:zlib"

const { deflateSync, inflateSync } = zlib

const pruefsumme = zlib.crc32 || (() => {
    const tafel = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
    return b => { let c = 0xFFFFFFFF; for (const v of b) c = tafel[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 }
})()
function stueck(typ, daten) {
    const b = Buffer.alloc(daten.length + 12)
    b.writeUInt32BE(daten.length, 0); b.write(typ, 4, "latin1"); daten.copy(b, 8)
    b.writeUInt32BE(pruefsumme(b.subarray(4, daten.length + 8)), daten.length + 8)
    return b
}

export function packen(pfad, spiel = 8) {
    const b = readFileSync(pfad), daten = []
    let kopf = null, pal = null, deck = null
    for (let at = 8; at < b.length;) {
        const l = b.readUInt32BE(at), typ = b.toString("latin1", at + 4, at + 8), d = b.subarray(at + 8, at + 8 + l)
        if (typ === "IHDR") kopf = d
        else if (typ === "PLTE") pal = d
        else if (typ === "tRNS") deck = d
        else if (typ === "IDAT") daten.push(d)
        at += l + 12
    }
    const w = kopf.readUInt32BE(0), h = kopf.readUInt32BE(4), roh = inflateSync(Buffer.concat(daten)), z = w + 1
    // Only palette images with 8 bits and unfiltered rows, which is how bildwerk.mjs writes them
    if (kopf[8] !== 8 || kopf[9] !== 3) return [b.length, b.length]
    for (let y = 0; y < h; y++) if (roh[y * z]) return [b.length, b.length]
    const n = pal.length / 3, nah = new Uint8Array(n * n), voll = i => !deck || i >= deck.length ? 255 : deck[i]
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) nah[i * n + j] = voll(i) === voll(j) && [0, 1, 2].every(c => Math.abs(pal[i * 3 + c] - pal[j * 3 + c]) <= spiel) ? 1 : 0
    const alt = Buffer.from(roh)
    // How many of the nine points around already have the same colour? From six on it is an area, not grain
    const flach = (x, y, p) => { let k = 0; for (let j = y ? -1 : 0; j <= (y < h - 1 ? 1 : 0); j++) for (let i = x ? -1 : 0; i <= (x < w - 1 ? 1 : 0); i++) if (alt[p + j * z + i] === alt[p]) k++; return k > 5 }
    for (let y = 0; y < h; y++) for (let x = 0, p = y * z + 1; x < w; x++, p++) {
        if (flach(x, y, p)) continue
        const v = roh[p] * n
        if (x && nah[v + roh[p - 1]]) roh[p] = roh[p - 1]
        else if (y && nah[v + roh[p - z]]) roh[p] = roh[p - z]
        else if (y && x && nah[v + roh[p - z - 1]]) roh[p] = roh[p - z - 1]
        else if (y && x < w - 1 && nah[v + roh[p - z + 1]]) roh[p] = roh[p - z + 1]
    }
    const neu = Buffer.concat([b.subarray(0, 8), stueck("IHDR", kopf), stueck("PLTE", pal), ...(deck ? [stueck("tRNS", deck)] : []), stueck("IDAT", deflateSync(roh, { level: 9, memLevel: 9 })), stueck("IEND", Buffer.alloc(0))])
    if (neu.length < b.length) writeFileSync(pfad, neu)
    return [b.length, Math.min(b.length, neu.length)]
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    const args = process.argv.slice(2), i = args.indexOf("--spiel"), spiel = i < 0 ? 8 : Number(args.splice(i, 2)[1])
    let vor = 0, nach = 0
    for (const p of args) { const [a, c] = packen(p, spiel); vor += a; nach += c; console.log(`${p.split(/[\\/]/).pop()}: ${Math.round(a / 1024)} -> ${Math.round(c / 1024)} KB`) }
    console.log(`${args.length} images: ${(vor / 1048576).toFixed(2)} -> ${(nach / 1048576).toFixed(2)} MB`)
}

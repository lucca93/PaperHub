// Post 9 in cross section: art/basis/grund.png (1540 × 1160, all rooms empty), five upgrade images per room, the same ones large for the room page
// (art/basis/gross/<room>-<0..5>.png, 1.8x) and parts/basisbild.mjs.
//   node tools/oedland/basis.mjs                       everything
//   node tools/oedland/basis.mjs werkstatt lager       only these rooms (all upgrade images, small and large)
//   … --nur gross | --nur klein                        only one of the two outputs. --stufe 24 draws only these levels
//   … --probe folder [--stufe 012345] [--mal 2]          view only: the named rooms enlarged, nothing is stored
//   … --zustand folder                                 four whole states from the stored files: empty, mixed, medium, full
// The upgrade images are sections of the same sheet. That is why stroke, grain and surroundings match without a seam.
import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { ausschnitt, pngLesen, pngPalette, rastern } from "./bildwerk.mjs"
import { blatt } from "./stift.mjs"
import { packen } from "./packen.mjs"
import { ruhig } from "./ruhe.mjs"
import { zimmer } from "./basisbau.mjs"
import { W, H, umgebung } from "./basishang.mjs"
import * as R1 from "./basisraum-1.mjs"
import * as R2 from "./basisraum-2.mjs"
import * as R3 from "./basisraum-3.mjs"

const MODUL = join(dirname(fileURLToPath(import.meta.url)), "../../modules/ch.paperhub.oedland")
export const KASTEN = {
    gewaechs: [560, 62, 440, 250], forschung: [58, 324, 424, 256], werkstatt: [562, 324, 424, 256], handel: [1088, 318, 440, 262],
    kranken: [58, 596, 424, 256], schmiede: [562, 596, 424, 256], lager: [1016, 596, 500, 256], wasser: [58, 868, 424, 256], generator: [562, 868, 460, 256]
}
const MALER = { ...R1, ...R2, ...R3 }, IDS = Object.keys(KASTEN), ZIMMER = {}
for (const id of IDS) ZIMMER[id] = zimmer(id, KASTEN[id])
// Rooms whose file still knows three images (no STUFEN = 5) get the old numbers
const ZAHL = (id, n) => [R1, R2, R3].filter(teil => teil[id])[0].STUFEN === 5 ? n : [0, 1, 1, 2, 2, 3][n]
// Whole sheet. stufe(id) → 0 … 5, less than 0: leave the room out
export const bild = stufe => umgebung(id => MALER[id] && stufe(id) >= 0 ? MALER[id](ZIMMER[id], ZAHL(id, stufe(id))) : "", ZIMMER)
// Finer jitter stroke than usual, because the rooms are small
const FEIN = `<filter id="fein" x="-1%" y="-1%" width="102%" height="102%"><feTurbulence type="fractalNoise" baseFrequency="0.034" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" xChannelSelector="R" yChannelSelector="G"/></filter>`
const seite = (inhalt, [x, y, w, h] = [0, 0, W, H], mal = 1) => ruhig(blatt(W, H, `<g filter="url(#fein)">${inhalt}</g>`, { saat: 9, tusche: false, defs: FEIN })).replace(/^<svg [^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="${w * mal}" height="${h * mal}" viewBox="${x} ${y} ${w} ${h}">`)

// Every upgrade level has its own palette, so a faint edge would show in the sky. Whatever is unchanged from the border takes exactly the colours of grund.png
const HIMMEL = { gewaechs: 0, handel: 0 }             // Rows from the top in which only ink lines count as a boundary. 0: with the coarse boundary (172, 62) tower, houses and sky ran into roofs, signs and light walls
// innen: box [x0, y0, x1, y1] in which nothing is taken from grund.png. Otherwise cobwebs and stains of the empty room seep into the early levels through the equally black outlines.
// A room file switches this on for its framed rooms: export const RAHMEN_DICHT = true (all) or a list of rooms
const dicht = (id, w, h) => [R1, R2, R3].some(teil => teil[id] && (teil.RAHMEN_DICHT === true || (teil.RAHMEN_DICHT || []).includes?.(id))) ? [4, 4, w - 4, h - 34] : null
function nahtlos(b, g, himmel = 0, innen = null) {
    const { w, h } = b, gleich = new Uint8Array(w * h), auf = new Uint8Array(w * h), st = []
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let ok = !(innen && x >= innen[0] && y >= innen[1] && x < innen[2] && y < innen[3]); for (let c = 0; c < 3 && ok; c++) { let s = 0, k = 0; for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) { const p = (j * w + i) * 4 + c; s += b.px[p] - g.px[p]; k++ } if (Math.abs(s / k) > (y < himmel ? 46 : 20)) ok = false } gleich[y * w + x] = ok ? 1 : 0 }
    const rein = (x, y) => { const p = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && gleich[p] && !auf[p]) { auf[p] = 1; st.push(p) } }
    for (let x = 0; x < w; x++) { rein(x, 0); rein(x, h - 1) } for (let y = 0; y < h; y++) { rein(0, y); rein(w - 1, y) }
    while (st.length) { const p = st.pop(), x = p % w, y = (p - x) / w; rein(x - 1, y); rein(x + 1, y); rein(x, y - 1); rein(x, y + 1) }
    const px = b.px.slice(); for (let p = 0; p < w * h; p++) if (auf[p]) for (let c = 0; c < 4; c++) px[p * 4 + c] = g.px[p * 4 + c]
    return { w, h, px }
}

const args = process.argv.slice(2), wert = (n, v) => { const i = args.indexOf(n); return i < 0 ? v : args[i + 1] }, ids = args.filter((a, i) => IDS.includes(a) && !(args[i - 1] || "").startsWith("--"))
if (process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1])) {
    const probe = wert("--probe"), zustand = wert("--zustand"), mal = Number(wert("--mal", 2))
    if (probe) {
        mkdirSync(probe, { recursive: true })
        const stufen = wert("--stufe", "012345").split("").map(Number)
        if (args.includes("--ganz")) rastern(stufen.map(n => ({ svg: seite(bild(() => n), undefined, mal), png: join(probe, `ganz-${n}.png`), w: W * mal, h: H * mal, farben: 200 })))
        else rastern(ids.flatMap(id => stufen.map(n => ({ svg: seite(bild(k => k === id ? n : 0), KASTEN[id], mal), png: join(probe, `${id}-${n}.png`), w: KASTEN[id][2] * mal, h: KASTEN[id][3] * mal, farben: 200 }))))
    } else if (zustand) {
        // Assembled from the stored files, exactly as in the game. Draws nothing anew
        const aus = join(MODUL, "art/basis"), grund = pngLesen(join(aus, "grund.png")), misch = { gewaechs: 2, forschung: 3, werkstatt: 5, handel: 1, kranken: 0, schmiede: 4, lager: 2, wasser: 1, generator: 4 }; mkdirSync(zustand, { recursive: true })
        for (const [name, st] of [["leer", () => 0], ["gemischt", id => misch[id]], ["mittel", () => 3], ["voll", () => 5]]) {
            const g = { w: W, h: H, px: grund.px.slice() }
            for (const id of IDS) { const n = st(id); if (!n) continue; const [x, y, w, h] = KASTEN[id], t = pngLesen(join(aus, `${id}-${n}.png`)); for (let j = 0; j < h; j++) g.px.set(t.px.subarray(j * w * 4, (j + 1) * w * 4), ((y + j) * W + x) * 4) }
            pngPalette(join(zustand, name + ".png"), g, 255, 0)
        }
    } else {
        const aus = join(MODUL, "art/basis"), roh = join(process.env.OEDLAND_TMP || aus, "basis-roh"); mkdirSync(aus, { recursive: true }); mkdirSync(roh, { recursive: true })
        const alle = !ids.length, wahl = wert("--stufe", "") ? wert("--stufe").split("").map(Number) : [0, 1, 2, 3, 4, 5], stufen = wahl.filter(n => alle || n > 0), nur = wert("--nur", "")
        // Large for the room page: only that one room, 1.8x, own palette
        if (nur !== "klein") {
            mkdirSync(join(aus, "gross"), { recursive: true })
            for (const id of alle ? IDS : ids) { const [, , w, h] = KASTEN[id], gw = Math.round(w * 1.8), gh = Math.round(h * 1.8); rastern(wahl.map(n => ({ svg: seite(bild(k => k === id ? n : -1), KASTEN[id], 1.8), png: join(aus, "gross", `${id}-${n}.png`), w: gw, h: gh, farben: 80, dither: 0.15 }))); for (const n of wahl) packen(join(aus, "gross", `${id}-${n}.png`)); console.log("large " + id) }
        }
        if (nur === "gross") { rmSync(roh, { recursive: true, force: true }); process.exit(0) }
        // With large sheets the browser occasionally leaves out an area (black or empty). Then repeat the run
        const heil = b => { let k = 0; for (let i = 0; i < W * H; i++) { const p = i * 4; if (b.px[p + 3] < 250 || b.px[p] + b.px[p + 1] + b.px[p + 2] < 24) k++ } return k < W * H * 0.004 }
        for (const n of stufen) for (let v = 0; v < 4; v++) { rastern([{ svg: seite(bild(() => n)), png: join(roh, n + ".png"), w: W, h: H, farben: 255, dither: 0.2 }]); if (heil(pngLesen(join(roh, n + ".png")))) break; console.log(`Level ${n}: gap in the image, run ${v + 2}`) }
        const B = stufen.map(n => [n, pngLesen(join(roh, n + ".png"))])
        {
            if (alle && B[0][0] === 0) { pngPalette(join(aus, "grund.png"), B[0][1], 96, 0.3); packen(join(aus, "grund.png")) }     // before the cut-outs so that the seams keep the same colour
            const g = pngLesen(join(aus, "grund.png"))
            for (const [n, b] of B) if (n) for (const id of alle ? IDS : ids) { const [x, y, w, h] = KASTEN[id], r = { x, y, w, h }; pngPalette(join(aus, `${id}-${n}.png`), nahtlos({ w, h, px: ausschnitt(b, r).px }, { w, h, px: ausschnitt(g, r).px }, HIMMEL[id], dicht(id, w, h)), 112, 0.15) }
            writeFileSync(join(MODUL, "parts/basisbild.mjs"), `// Generated by tools/oedland/basis.mjs. Position of the nine rooms in the image art/basis/grund.png (1540 × 1160).\n// box: touch area [x, y, b, h]. art: place where art/basis/<raum>-1..5.png lies (same size as box)\nexport const ROOMS_AT = {\n${IDS.map(id => `    ${id}: { box: [${KASTEN[id].join(", ")}], art: [${KASTEN[id][0]}, ${KASTEN[id][1]}] }`).join(",\n")}\n}\n`)
        }
        rmSync(roh, { recursive: true, force: true })
    }
}

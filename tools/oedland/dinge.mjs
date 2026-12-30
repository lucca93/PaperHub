// Objects: icon images for clothing, accessories, consumables, resources, ammunition, tokens, blueprint and bundle.
// 176 × 176, clothing and accessories 352 × 352 because the item page stretches them to 528. The image content fills the same share in both.
//   node tools/oedland/dinge.mjs                       draws all to art/dinge
//   node tools/oedland/dinge.mjs k_stahl binde         only these
//   node tools/oedland/dinge.mjs --liste               lists all IDs
//   node tools/oedland/dinge.mjs --gross z_uhr         plus large versions of 528 × 528 with a finer stroke to art/dinge/gross
// For experimenting: OEDLAND_DINGE=folder instead of art/dinge.
//
// Clothing and accessories are made from the same shapes as the layers of the figure (figur-*.mjs), only from their own viewing angle: dinge-kleid.mjs.
// Everything else is in dinge-mittel.mjs, dinge-stoff.mjs: { id: { stoffe, bau, malt, davor, blick: { gier, nick, roll } } }.
// Every image is shot twice: once small to measure the extent, then fitted. After that reduced to 176 or 352.
import { existsSync, mkdirSync, rmSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { ausschnitt, pngLesen, pngPalette, rahmen, rastern, verkleinern } from "./bildwerk.mjs"
import { aufnahme, raum, schicht } from "./figurbau.mjs"

const HIER = dirname(fileURLToPath(import.meta.url)), ZIEL = process.env.OEDLAND_DINGE || join(HIER, "../../modules/ch.paperhub.oedland/art/dinge")
const FLAECHE = 560, PLATZ = 500, KLEIN = 176, INNEN = 166, DOPPELT = 352, GROSS = 528, RAND = 512
const nummer = id => { let v = 11; for (const c of id) v = (v * 31 + c.charCodeAt(0)) % 9973; return v }

export async function dinge() {
    const alle = {}
    for (const d of ["kleid", "mittel", "stoff"]) if (existsSync(join(HIER, `dinge-${d}.mjs`))) for (const liste of Object.values(await import(`./dinge-${d}.mjs`))) if (liste && typeof liste === "object") for (const [id, c] of Object.entries(liste)) if (c && c.bau) alle[id] = Object.assign({}, c, { id, seite: d === "kleid" ? DOPPELT : KLEIN })
    return alle
}
// Measure the extent, then fit. weit: half width of the space that is searched
function sichtfuer(c) {
    const { gier = 0, nick = 12, roll = 0, um = [0, 0, 0] } = c.blick || {}, R = raum({ gier, nick, roll, um }), mehr = Object.assign({}, c.sicht, { R, w: FLAECHE, h: FLAECHE }), mitte = R.hin(c.mitte || [0, 0, 0]), weit = c.weit || 12, s0 = FLAECHE / 2 / weit
    const { b } = aufnahme(c, Object.assign({}, mehr, { s: s0, x: FLAECHE / 2 - mitte[0] * s0, y: FLAECHE / 2 + mitte[1] * s0, zelle: 4 }))
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    for (let i = 0; i < b.id.length; i++) if (b.id[i] >= 0) { const k = i % b.gw, j = Math.floor(i / b.gw), X = (k - b.rand + 0.5) * 4, Y = (j - b.rand + 0.5) * 4; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y }
    if (x1 < x0) throw new Error(c.id + ": nothing visible")
    if (x0 < 4 || y0 < 4 || x1 > FLAECHE - 4 || y1 > FLAECHE - 4) console.log("Warning: " + c.id + " is larger than the searched area (weit)")
    // luft: room for flames, smoke and sparks that are only painted: [left, top, right, bottom] in dimensions
    const l = c.luft || [0, 0, 0, 0]; x0 -= l[0] * s0; y0 -= l[1] * s0; x1 += l[2] * s0; y1 += l[3] * s0
    const f = Math.min(PLATZ / (x1 - x0 + 8), PLATZ / (y1 - y0 + 8)) * (c.gross || 1), s = s0 * f, mx = ((x0 + x1) / 2 - (FLAECHE / 2 - mitte[0] * s0)) / s0, my = ((FLAECHE / 2 + mitte[1] * s0) - (y0 + y1) / 2) / s0
    return Object.assign(mehr, { s, x: FLAECHE / 2 - mx * s, y: FLAECHE / 2 + my * s, zelle: 2, massstab: 1.5 })
}
// Place the image on the square, centred
function quadrat(b, seite, innen) {
    const f = Math.min(innen / b.w, innen / b.h, 1.02), w = Math.max(1, Math.round(b.w * f)), h = Math.max(1, Math.round(b.h * f)), k = f >= 1 ? b : verkleinern(b, w, h), px = new Uint8Array(seite * seite * 4), dx = Math.floor((seite - k.w) / 2), dy = Math.floor((seite - k.h) / 2)
    for (let y = 0; y < k.h; y++) if (y + dy >= 0 && y + dy < seite) for (let x = 0; x < k.w; x++) if (x + dx >= 0 && x + dx < seite) for (let c = 0; c < 4; c++) px[((y + dy) * seite + x + dx) * 4 + c] = k.px[(y * k.w + x) * 4 + c]
    return { w: seite, h: seite, px }
}
function zeichnen(alle, ids, gross) {
    mkdirSync(ZIEL, { recursive: true }); if (gross) mkdirSync(join(ZIEL, "gross"), { recursive: true })
    let auftraege = [], lauf = []
    const raus = () => {
        if (!auftraege.length) return
        rastern(auftraege)
        for (const [id, roh, fein] of lauf) {
            const bild = pngLesen(roh), r = rahmen(bild, 1); rmSync(roh, { force: true })
            if (r.x <= 0 || r.y <= 0 || r.x + r.w >= bild.w || r.y + r.h >= bild.h) console.log(`Warning: ${id} touches the edge (${r.x} ${r.y} ${r.w} ${r.h})`)
            if (fein) pngPalette(join(ZIEL, "gross", id + ".png"), quadrat(ausschnitt(bild, r), GROSS, RAND), 64, 0.3)
            else pngPalette(join(ZIEL, id + ".png"), quadrat(ausschnitt(bild, r), alle[id].seite, INNEN * alle[id].seite / KLEIN), 64, 0.25)
        }
        auftraege = []; lauf = []
    }
    for (const id of ids) {
        const t0 = performance.now(), c = alle[id], sicht = sichtfuer(c); sicht.fertig = aufnahme(c, sicht)
        for (const fein of gross ? [false, true] : [false]) {
            const a = schicht(Object.assign({}, c, { wurf: false }), nummer(id) % 997, "", Object.assign({}, sicht, { dk: (fein ? 1.15 : c.seite > KLEIN ? 1.6 : 1.9) * (c.dk || 1) })), roh = join(ZIEL, id + ".roh-" + process.pid + (fein ? "g" : "") + ".png")
            auftraege.push({ svg: a.svg, png: roh, w: FLAECHE, h: FLAECHE, farben: 255, dither: 0 }); lauf.push([id, roh, fein])
        }
        console.log(id, Math.round((performance.now() - t0) / 100) / 10, "s"); if (auftraege.length >= 8) raus()
    }
    raus()
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
    const args = process.argv.slice(2), ja = n => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0 }, liste = ja("--liste"), gross = ja("--gross"), alle = await dinge(), fehlt = args.filter(id => !alle[id])
    if (liste) console.log(Object.keys(alle).join(" "))
    else { if (fehlt.length) throw new Error("Unknown: " + fehlt.join(" ")); zeichnen(alle, args.length ? args : Object.keys(alle), gross) }
}

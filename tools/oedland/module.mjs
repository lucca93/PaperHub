// Modules of WASTELAND: entry point for all weapon modules.
//   node tools/oedland/module.mjs                     draws all modules including icon images and enters them in parts/waffenbild.mjs
//   node tools/oedland/module.mjs o_rot l_lang        only these (mounts for melee are called <id>_nah, magazines in the grip <id>_griff)
//   node tools/oedland/module.mjs --platz optik       only one slot
//   node tools/oedland/waffe-bauen.mjs ziel.png g_wacht:optik=o_rot,lauf=l_lang     assembles them on the weapon and checks the fit
//
// STRUCTURE. Every slot has a file module-<platz>.mjs with
//   export const MODULE = { <id>: { zeichnen: () => [parts], mass, over, at, keep, symbol: { dreh, gross }, klein } }     mass: enlargement of the drawing · schnitt: nothing is shown above it
//   klein: separate, stocky drawing only for the icon image (long barrels and scopes would otherwise be just a line)
// Drawn at scale 1 (rifle) with the ANCHOR AT THE ORIGIN: x to the right towards the muzzle, y downwards. Dimensions per slot: header of waffen.mjs.
// Output: art/module/<id>.png at 1.5 times the resolution, so that the modules stay sharp on pistols, and art/dinge/<id>.png (176 × 176) with
// a stronger stroke. MOD_ART gives size and attachment point at scale 1.
import { mkdirSync, readdirSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { ausschnitt, pngLesen, pngPalette, rahmen, rastern } from "./bildwerk.mjs"
import { blatt, eintragen, gruppe, schicht } from "./waffenbau.mjs"

const HIER = dirname(fileURLToPath(import.meta.url)), ART = join(HIER, "../../modules/ch.paperhub.oedland/art"), FEIN = 1.5
const ZELLE = [860, 420], NULL = { optik: [430, 250], lauf: [160, 210], griff: [430, 170], magazin: [430, 120], schaft: [640, 190], gehaeuse: [430, 210], energie: [430, 130], spezial: [330, 150] }

// Sheet without filters and without unused textures (like bogenBlatt in waffenbau.mjs)
const schlank = (w, h, inhalt, massstab) => ["wash", "schmutz", "rost1", "rost2", "rost3"].reduce((t, k) => { const o = t.replace(new RegExp(`<g id="${k}">.*?</g>`), ""); return o.includes(`href="#${k}0"`) ? o : o.replace(new RegExp(`<image id="${k}0"[^>]*/>`), "") }, blatt(w, h, inhalt, { massstab, tusche: false }))
const eigen = (s, p) => s.replace(/id="q(\d+)"/g, `id="${p}$1"`).replace(/url\(#q(\d+)\)/g, `url(#${p}$1)`)

// Several drawings on one sheet, then cut apart again. One sheet instead of many pages saves the browser work
function bogen(liste, w, h, faktor, massstab, datei, spalten = 3) {
    const zeilen = Math.ceil(liste.length / spalten), W = w * spalten, H = h * zeilen
    const innen = liste.map((s, i) => `<svg x="${i % spalten * w}" y="${Math.floor(i / spalten) * h}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${eigen(s, "z" + i + "_")}</svg>`).join("")
    rastern([{ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W * faktor}" height="${H * faktor}" viewBox="0 0 ${W} ${H}">${schlank(W, H, innen, massstab)}</svg>`, png: datei, w: W * faktor, h: H * faktor, farben: 255, dither: 0 }])
    const bild = pngLesen(datei)
    return liste.map((_, i) => ausschnitt(bild, { x: i % spalten * w * faktor, y: Math.floor(i / spalten) * h * faktor, w: w * faktor, h: h * faktor }))
}

function ausgeben(liste) {
    const roh = join(process.env.OEDLAND_TMP || HIER, "module-roh-" + process.pid), daten = {}, an = m => NULL[m.platz], z = v => Math.round(v * 100) / 100
    mkdirSync(roh, { recursive: true })
    try {
        const bilder = bogen(liste.map(m => gruppe(schicht(m.zeichnen), `translate(${an(m)}) scale(${m.mass || 1})`)), ...ZELLE, FEIN, 0.92, join(roh, "m.png"))
        liste.forEach((m, i) => {
            const b = bilder[i]; if (m.schnitt !== undefined) b.px.fill(0, 0, Math.round((an(m)[1] + m.schnitt * (m.mass || 1)) * FEIN) * b.w * 4)      // show nothing above that
            const r = rahmen(b, 2); if (r.x <= 0 || r.y <= 0 || r.x + r.w >= b.w || r.y + r.h >= b.h) console.log(`Warning: ${m.id} touches the edge of the cell`)
            pngPalette(join(ART, "module", m.id + ".png"), ausschnitt(b, r), m.farben || 72, 0.3); m.lage = r
            daten[m.id] = { w: z(r.w / FEIN), h: z(r.h / FEIN), px: z(an(m)[0] - r.x / FEIN), py: z(an(m)[1] - r.y / FEIN) }
            for (const k of ["over", "at", "keep"]) if (m[k]) daten[m.id][k] = m[k]
            // Bottom edge of the barrel every 20 units, at most m.tief below the axis (whatever hangs lower is wrapped by the clamp)
            if (m.platz === "lauf") daten[m.id].kante = m.kante || Array.from({ length: Math.floor(r.w / FEIN / 20) + 2 }, (_, n) => { const x = Math.min(r.x + r.w - 3, r.x + Math.round(n * 20 * FEIN)); let y = r.y + r.h; while (y > r.y && b.px[(y * b.w + x) * 4 + 3] < 128) y--; return Math.round(Math.min((y - r.y) / FEIN, an(m)[1] - r.y / FEIN + (m.tief || 99))) })
        })
        eintragen("MOD_ART", daten)
        // Icon images: rotated, fitted and redrawn with a stronger stroke. The extent after rotation comes from the finished image
        const s = liste.filter(m => !/_(nah|griff)$/.test(m.id)); if (!s.length) return
        const kurz = s.filter(m => m.klein), kurzbild = kurz.length ? bogen(kurz.map(m => gruppe(schicht(m.klein), `translate(430 210)`)), ...ZELLE, FEIN, 0.92, join(roh, "k.png")) : []
        const symbole = bogen(s.map(m => {
            const o = m.symbol || {}, a = (o.dreh || 0) * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), eigens = kurzbild[kurz.indexOf(m)], b = eigens || bilder[liste.indexOf(m)], r = eigens ? rahmen(b, 2) : m.lage, [X0, Y0] = eigens ? [430, 210] : an(m), gr = eigens ? 1 : m.mass || 1; let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9
            for (let j = r.y; j < r.y + r.h; j += 2) for (let i = r.x; i < r.x + r.w; i += 2) if (b.px[(j * b.w + i) * 4 + 3] > 40) { const q = (i / FEIN - X0) / gr, t = (j / FEIN - Y0) / gr, u = q * c - t * n, v = q * n + t * c; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v }
            const f = Math.min(o.gross || 2.2, 164 / (u1 - u0), 164 / (v1 - v0)), strich = Math.max(1, Math.min(2.4, 0.86 / f))
            return `<g transform="translate(${z(88 - (u0 + u1) / 2 * f)} ${z(88 - (v0 + v1) / 2 * f)}) scale(${z(f)}) rotate(${o.dreh || 0})">${schicht(m.klein || m.zeichnen, { strich, fein: f > 0.55 })}</g>`
        }), 176, 176, 1, 0.8, join(roh, "s.png"), 6)
        s.forEach((m, i) => pngPalette(join(ART, "dinge", m.id + ".png"), symbole[i], 64, 0.25))
    } finally { rmSync(roh, { recursive: true, force: true }) }
}

const args = process.argv.slice(2), alle = [], p = args.indexOf("--platz"), platz = p < 0 ? null : args.splice(p, 2)[1]
for (const datei of readdirSync(HIER).filter(f => /^module-[\w-]+\.mjs$/.test(f)).sort()) {
    const k = datei.slice(7, -4); if (platz && k !== platz) continue
    const { MODULE } = await import("./" + datei); for (const [id, m] of Object.entries(MODULE)) alle.push(Object.assign({ id, platz: k }, m))
}
const fehlt = args.filter(k => !alle.some(m => m.id === k)); if (fehlt.length) throw new Error("Unknown module: " + fehlt.join(" "))
const liste = args.length ? alle.filter(m => args.includes(m.id)) : alle
for (let i = 0; i < liste.length; i += 6) { ausgeben(liste.slice(i, i + 6)); console.log(liste.slice(i, i + 6).map(m => m.id).join(" ")) }

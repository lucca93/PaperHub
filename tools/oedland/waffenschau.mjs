// Weapon show: assembles weapons from the finished PNGs, exactly like parts/WeaponArt.qml, and puts them on a sheet. Without a browser, only for checking.
//   node tools/oedland/waffenschau.mjs ziel.png [--breite 1400] [--spalten 1] [--grau] [--anker] p_kurz g_wacht:optik=<modul>,lauf=<modul>
//   --anker shows every module slot as a cross. An ID with ! shows only the body without base parts
import { existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { pngLesen, pngPalette, verkleinern } from "./bildwerk.mjs"
import { WEAPON_ART, weaponLayers } from "../../modules/ch.paperhub.oedland/parts/waffenbild.mjs"

const ART = join(dirname(fileURLToPath(import.meta.url)), "../../modules/ch.paperhub.oedland/art"), args = process.argv.slice(2)
const wert = (n, v) => { const i = args.indexOf(n); return i < 0 ? v : Number(args.splice(i, 2)[1]) }, schalter = n => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0 }
const B = wert("--breite", 1400), S = wert("--spalten", 1), grau = schalter("--grau"), anker = schalter("--anker"), [ziel, ...ids] = args
const H = Math.round(520 * B / 1400), W = B * S, G = H * Math.ceil(ids.length / S), out = new Uint8Array(W * G * 4), GRUND = [241, 231, 206, 255]
for (let i = 0; i < W * G; i++) out.set(GRUND, i * 4)

// Place image q at (x0, y0) with alpha onto the 1400 × 520 canvas, the overhang is cut off
function legen(ziel, q, x0, y0) {
    for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) {
        const s = (y * q.w + x) * 4, X = x + x0, Y = y + y0, a = q.px[s + 3] / 255
        if (!a || X < 0 || Y < 0 || X >= 1400 || Y >= 520) continue
        const t = (Y * 1400 + X) * 4; for (let c = 0; c < 3; c++) ziel[t + c] = ziel[t + c] * (1 - a) + q.px[s + c] * a
    }
}
ids.forEach((angabe, i) => {
    const [kopf, einbau = ""] = angabe.split(":"), nur = kopf.endsWith("!"), id = kopf.replace("!", ""), plan = WEAPON_ART[id], fl = new Uint8Array(1400 * 520 * 4)
    if (!plan) throw new Error("Not in waffenbild.mjs: " + id)
    for (let k = 0; k < 1400 * 520; k++) fl.set(GRUND, k * 4)
    for (const l of weaponLayers(id, Object.fromEntries(einbau.split(",").filter(Boolean).map(t => t.split("="))))) {
        if (nur && l.src !== `waffen/${id}.png`) continue
        const datei = join(ART, l.src); if (!existsSync(datei)) { console.log("missing: " + l.src); continue }
        const roh = pngLesen(datei), w = Math.round(l.w), h = Math.round(l.h); legen(fl, roh.w === w && roh.h === h ? roh : verkleinern(roh, w, h), Math.round(l.x), Math.round(l.y))
    }
    if (anker) for (const [x, y] of Object.values(plan.anchors)) for (let d = -10; d <= 10; d++) for (const [X, Y] of [[x + d, y], [x + d, y + 1], [x, y + d], [x + 1, y + d]]) if (X >= 0 && Y >= 0 && X < 1400 && Y < 520) fl.set([220, 20, 160, 255], (Math.round(Y) * 1400 + Math.round(X)) * 4)
    const q = B === 1400 ? { px: fl } : verkleinern({ w: 1400, h: 520, px: fl }, B, H)
    for (let y = 0; y < H; y++) out.set(q.px.subarray(y * B * 4, (y + 1) * B * 4), ((Math.floor(i / S) * H + y) * W + i % S * B) * 4)
})
if (grau) for (let i = 0; i < out.length; i += 4) out[i] = out[i + 1] = out[i + 2] = out[i] * 0.3 + out[i + 1] * 0.59 + out[i + 2] * 0.11
pngPalette(ziel, { w: W, h: G, px: out }, 250, 0)

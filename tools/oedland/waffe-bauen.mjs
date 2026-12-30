// Build a weapon: assembles a weapon with the chosen modules exactly like parts/WeaponArt.qml (weaponLayers from parts/waffenbild.mjs) and checks the fit.
// Without a browser, only for checking.
//   node tools/oedland/waffe-bauen.mjs ziel.png [--breite 1400] [--spalten 1] [--grau] p_kurz g_wacht:optik=o_rot,lauf=l_lang
//       "alle:optik=o_rot" puts the module on every weapon it fits. "g_wacht:*" builds a random but repeatable loadout (g_wacht:*2 differently)
//   node tools/oedland/waffe-bauen.mjs --pruefen [weapons or modules …]
//       checks every fitting module on every weapon: inside the image, connected, visible, covers nothing important. All if omitted.
//       If a module has the name of a weapon (e_kalt), write modul:e_kalt
//   node tools/oedland/waffe-bauen.mjs --ausbau 20
//       checks this many full loadouts per weapon: in every loadout every module must still be visible
import { existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { pngLesen, pngPalette, verkleinern } from "./bildwerk.mjs"
import { zufall } from "./stift.mjs"
import { MOD_ART, weaponLayers } from "../../modules/ch.paperhub.oedland/parts/waffenbild.mjs"
import { CLASSES, WEAPONS } from "../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { MODS } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"

const ART = join(dirname(fileURLToPath(import.meta.url)), "../../modules/ch.paperhub.oedland/art"), W = 1400, H = 520, GRUND = [241, 231, 206]
const klasse = id => CLASSES.find(c => c.id === WEAPONS.find(w => w.id === id).cls)
export const passende = (id, platz) => MODS.filter(m => m.slot === platz && m.fits.includes(klasse(id).id) && klasse(id).slots.includes(platz)).map(m => m.id)

const roh = new Map(), fertig = new Map()
function bild(l) {
    const w = Math.max(1, Math.round(l.w)), h = Math.max(1, Math.round(l.h)), k = l.src + w + "x" + h
    if (!fertig.has(k)) {
        if (!roh.has(l.src)) { const datei = join(ART, l.src); roh.set(l.src, existsSync(datei) ? pngLesen(datei) : null) }
        const b = roh.get(l.src); fertig.set(k, !b ? null : b.w === w && b.h === h ? b : verkleinern(b, w, h)); if (fertig.size > 260) fertig.delete(fertig.keys().next().value)
    }
    return fertig.get(k)
}
// Layers with image and position in whole points
export const ebenen = (id, mods) => weaponLayers(id, mods).map(l => ({ src: l.src, x: Math.round(l.x), y: Math.round(l.y), roh: l, bild: bild(l) }))
export function setzen(id, mods) {
    const out = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { out[i * 4] = GRUND[0]; out[i * 4 + 1] = GRUND[1]; out[i * 4 + 2] = GRUND[2]; out[i * 4 + 3] = 255 }
    for (const e of ebenen(id, mods)) {
        if (!e.bild) { console.log("missing: " + e.src); continue }
        const q = e.bild; for (let y = Math.max(0, -e.y); y < q.h && y + e.y < H; y++) for (let x = Math.max(0, -e.x); x < q.w && x + e.x < W; x++) { const s = (y * q.w + x) * 4, a = q.px[s + 3] / 255; if (!a) continue; const t = ((y + e.y) * W + x + e.x) * 4; for (let c = 0; c < 3; c++) out[t + c] = out[t + c] * (1 - a) + q.px[s + c] * a }
    }
    return { w: W, h: H, px: out }
}
// Random full loadout, always the same for a weapon and number
export function ausbau(id, nr = 1) {
    let saat = nr * 7919; for (const c of id) saat = saat * 31 + c.charCodeAt(0) | 0
    const z = zufall(saat), out = {}; for (const p of klasse(id).slots) { const l = passende(id, p); if (l.length && z() < 0.93) out[p] = z.aus(l) } return out
}
// Check the fit: defects as a list of sentences. knapp: minimum share of every module that must be visible
export function pruefen(id, mods, knapp = 0.4) {
    const liste = ebenen(id, mods), wem = new Int16Array(W * H).fill(-1), unten = new Int16Array(W * H).fill(-1), mangel = [], istModul = e => e.src.startsWith("module/")
    for (const p in mods) if (mods[p] && !liste.some(e => e.src.replace(/_(nah|griff)/, "") === `module/${mods[p]}.png`)) mangel.push(`${mods[p]} does not appear`)
    const summe = liste.map(() => 0), kontakt = liste.map(() => 0), gesamt = liste.map(() => 0)
    liste.forEach((e, i) => {
        if (!e.bild) { mangel.push("file missing: " + e.src); return }
        const r = e.roh; if (istModul(e) && (r.x < 0 || r.y < 0 || r.x + r.w > W || r.y + r.h > H)) mangel.push(`${e.src} sticks out: left ${Math.round(-r.x)}, top ${Math.round(-r.y)}, right ${Math.round(r.x + r.w - W)}, bottom ${Math.round(r.y + r.h - H)}`)
        for (let y = 0; y < e.bild.h; y++) for (let x = 0; x < e.bild.w; x++) { if (e.bild.px[(y * e.bild.w + x) * 4 + 3] < 128) continue; const X = x + e.x, Y = y + e.y; gesamt[i]++; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const t = Y * W + X; if (wem[t] >= 0) { kontakt[i]++; kontakt[wem[t]]++ } unten[t] = wem[t]; wem[t] = i }
    })
    for (let t = 0; t < W * H; t++) if (wem[t] >= 0) summe[wem[t]]++
    liste.forEach((e, i) => {
        if (!istModul(e) || !e.bild) return
        const f = summe[i] / gesamt[i]; if (f < knapp) mangel.push(`${e.src} only ${Math.round(f * 100)} % visible`)
        if (kontakt[i] < 120) mangel.push(`${e.src} is not attached to the weapon (${kontakt[i]} points)`)
    })
    // How much of the body the modules cover together
    const k = liste.findIndex(e => e.src === `waffen/${id}.png`), frei = summe[k] / gesamt[k]; if (frei < 0.5) mangel.push(`body only ${Math.round(frei * 100)} % visible`)
    return { mangel, anteil: Object.fromEntries(liste.map((e, i) => [e.src, Math.round(100 * summe[i] / gesamt[i])])) }
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replace(/\//g, "\\").toLowerCase()) {
    const args = process.argv.slice(2), wert = (n, v) => { const i = args.indexOf(n); return i < 0 ? v : Number(args.splice(i, 2)[1]) }, schalter = n => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0 }
    const alle = WEAPONS.map(w => w.id)
    if (schalter("--pruefen")) {
        const waffen = args.some(a => alle.includes(a)) ? alle.filter(i => args.includes(i)) : alle, module = args.map(a => a.replace("modul:", "")).filter((a, i) => MODS.some(m => m.id === a) && !alle.includes(args[i])); let n = 0, m = 0      // both a weapon and a module are called e_kalt
        for (const id of waffen) for (const p of klasse(id).slots) for (const k of passende(id, p)) { if (module.length && !module.includes(k)) continue; const r = pruefen(id, { [p]: k }); n++; if (r.mangel.length) { m++; console.log(`${id} ${p}=${k}: ${r.mangel.join(" · ")}`) } }
        console.log(`${n} installations checked, ${m} with defects`)
    } else if (args.includes("--ausbau")) {
        const je = wert("--ausbau", 10), waffen = args.length ? args : alle; let n = 0, m = 0
        for (const id of waffen) for (let i = 1; i <= je; i++) { const b = ausbau(id, i), r = pruefen(id, b, 0.3); n++; if (r.mangel.length) { m++; console.log(`${id}:*${i} ${Object.values(b).join(" ")}: ${r.mangel.join(" · ")}`) } }
        console.log(`${n} loadouts checked, ${m} with defects`)
    } else {
        const B = wert("--breite", 1400), S = wert("--spalten", 1), grau = schalter("--grau"), [ziel, ...angaben] = args, h = Math.round(H * B / W), liste = []
        for (const a of angaben) {
            const [id, einbau = ""] = a.split(":"), mods = einbau.startsWith("*") ? null : Object.fromEntries(einbau.split(",").filter(Boolean).map(t => t.split("=")))
            for (const w of id === "alle" ? alle.filter(w => Object.entries(mods).every(([p, k]) => passende(w, p).includes(k))) : [id]) liste.push([w, mods || ausbau(w, Number(einbau.slice(1) || 1))])
        }
        const G = h * Math.ceil(liste.length / S), out = new Uint8Array(B * S * G * 4); for (let i = 0; i < out.length; i += 4) { out[i] = GRUND[0]; out[i + 1] = GRUND[1]; out[i + 2] = GRUND[2]; out[i + 3] = 255 }
        liste.forEach(([id, mods], i) => {
            const q = B === W ? setzen(id, mods) : verkleinern(setzen(id, mods), B, h), r = pruefen(id, mods); console.log(id + " " + Object.values(mods).join(" ") + (r.mangel.length ? "  DEFECT " + r.mangel.join(" · ") : ""))
            for (let y = 0; y < h; y++) out.set(q.px.subarray(y * B * 4, (y + 1) * B * 4), ((Math.floor(i / S) * h + y) * B * S + i % S * B) * 4)
        })
        if (grau) for (let i = 0; i < out.length; i += 4) out[i] = out[i + 1] = out[i + 2] = out[i] * 0.3 + out[i + 1] * 0.59 + out[i + 2] * 0.11
        pngPalette(ziel, { w: B * S, h: G, px: out }, 250, 0)
    }
}

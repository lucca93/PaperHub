// Image works: draws SVG to palette PNG with a local browser (Edge).
//   import { rastern, verkleinern, pngLesen, pngPalette, kontaktbogen } from "./bildwerk.mjs"
//   rastern([{ svg: "<svg …>" or path, png: path, w, h, farben: 64, dither: 0.35 }])
// All calls share ONE browser, it starts on the first call and stays open (saves memory).
// Quit: node tools/oedland/bildwerk.mjs --stop
import { spawn, spawnSync } from "node:child_process"
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, writeSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { deflateSync, inflateSync } from "node:zlib"

const HIER = fileURLToPath(import.meta.url)
const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"]
const HEIM = process.env.OEDLAND_TMP || join(tmpdir(), "oedland-bildwerk")
const PORT = Number(process.env.OEDLAND_PORT || 9377)

// ---- Invocation from generators (synchronous)

export function rastern(auftraege) {
    if (!auftraege.length) return
    mkdirSync(HEIM, { recursive: true })
    const liste = join(HEIM, `auftrag-${process.pid}-${Math.floor(performance.now())}.json`)
    writeFileSync(liste, JSON.stringify(auftraege.map(a => Object.assign({}, a, { png: resolve(a.png), svg: a.svg.trimStart().startsWith("<") ? a.svg : readFileSync(a.svg, "utf8") }))))
    const r = spawnSync(process.execPath, ["--experimental-websocket", "--no-warnings", HIER, "--auftrag", liste], { encoding: "utf8", maxBuffer: 1 << 26 })
    rmSync(liste, { force: true })
    if (r.status !== 0) throw new Error("Drawing failed: " + (r.stderr || r.stdout))
    if (process.env.OEDLAND_ZEIT) console.log(r.stdout.trim())
}

// ---- PNG

export function pngLesen(quelle) {
    const b = Buffer.isBuffer(quelle) ? quelle : readFileSync(quelle), teile = []
    let w = 0, h = 0, k = 4, art = 6, at = 8, plte = null, trns = null, tiefe = 8
    while (at < b.length) {
        const len = b.readUInt32BE(at), typ = b.toString("latin1", at + 4, at + 8), d = b.subarray(at + 8, at + 8 + len)
        if (typ === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); art = d[9]; tiefe = d[8]; k = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[art]; if (tiefe !== 8 && art !== 3) throw new Error("PNG depth not supported") }
        if (typ === "PLTE") plte = d
        if (typ === "tRNS") trns = d
        if (typ === "IDAT") teile.push(d)
        at += len + 12
    }
    const roh = inflateSync(Buffer.concat(teile)), z = Math.ceil(w * k * tiefe / 8), px = new Uint8Array(w * h * 4), alt = new Uint8Array(z), neu = new Uint8Array(z), bpp = Math.max(1, k * tiefe >> 3)
    for (let y = 0; y < h; y++) {
        const f = roh[y * (z + 1)]
        const ab = y * (z + 1) + 1
        if (f === 0) for (let i = 0; i < z; i++) neu[i] = roh[ab + i]
        else if (f === 1) for (let i = 0; i < z; i++) neu[i] = roh[ab + i] + (i >= bpp ? neu[i - bpp] : 0)
        else if (f === 2) for (let i = 0; i < z; i++) neu[i] = roh[ab + i] + alt[i]
        else if (f === 3) for (let i = 0; i < z; i++) neu[i] = roh[ab + i] + ((i >= bpp ? neu[i - bpp] : 0) + alt[i] >> 1)
        else for (let i = 0; i < z; i++) {
            const a = i >= bpp ? neu[i - bpp] : 0, c = i >= bpp ? alt[i - bpp] : 0, o = alt[i], pa = o > c ? o - c : c - o, pb = a > c ? a - c : c - a, q = a + o - c - c, pc = q < 0 ? -q : q
            neu[i] = roh[ab + i] + (pa <= pb && pa <= pc ? a : pb <= pc ? o : c)
        }
        for (let x = 0; x < w; x++) {
            const t = (y * w + x) * 4, s = x * k
            if (art === 3) { const n = tiefe === 8 ? neu[x] : (neu[x * tiefe >> 3] >> (8 - tiefe - (x * tiefe & 7))) & ((1 << tiefe) - 1); px[t] = plte[n * 3]; px[t + 1] = plte[n * 3 + 1]; px[t + 2] = plte[n * 3 + 2]; px[t + 3] = trns && n < trns.length ? trns[n] : 255 }
            else if (k >= 3) { px[t] = neu[s]; px[t + 1] = neu[s + 1]; px[t + 2] = neu[s + 2]; px[t + 3] = k === 4 ? neu[s + 3] : 255 }
            else { px[t] = px[t + 1] = px[t + 2] = neu[s]; px[t + 3] = k === 2 ? neu[s + 1] : 255 }
        }
        alt.set(neu)
    }
    return { w, h, px }
}
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
function stueck(typ, d) {
    const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(typ, 4, "latin1"); d.copy(b, 8)
    let c = 0xFFFFFFFF; for (let i = 4; i < d.length + 8; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8)
    b.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0, d.length + 8); return b
}
// Write an image with at most `farben` colours (median cut, then three rounds of k-means) as a palette image
export function pngPalette(pfad, { w, h, px }, farben = 64, dither = 0.35) {
    const n = w * h, topf = new Float64Array(5 << 19), belegt = []
    for (let i = 0; i < n; i++) {
        const t = i * 4, a = px[t + 3] < 10 ? 0 : px[t + 3] > 245 ? 255 : px[t + 3]
        px[t + 3] = a
        if (!a) { px[t] = px[t + 1] = px[t + 2] = 0; continue }
        const key = (px[t] >> 3) << 14 | (px[t + 1] >> 3) << 9 | (px[t + 2] >> 3) << 4 | (a >> 4), e = key * 5
        if (!topf[e + 4]) belegt.push(key)
        topf[e] += px[t]; topf[e + 1] += px[t + 1]; topf[e + 2] += px[t + 2]; topf[e + 3] += a; topf[e + 4]++
    }
    const punkte = belegt.map(key => { const e = key * 5, z = topf[e + 4]; return [topf[e] / z, topf[e + 1] / z, topf[e + 2] / z, topf[e + 3] / z, z] })
    const kisten = punkte.length ? [punkte] : [], platz = farben - 1, GEW = [0.9, 1.2, 0.7, 0.8]
    const mass = k => {
        const lo = [1e9, 1e9, 1e9, 1e9], hi = [-1, -1, -1, -1]; let best = 0, achse = 0, sum = 0
        for (let i = 0; i < k.length; i++) { const p = k[i]; sum += p[4]; for (let c = 0; c < 4; c++) { if (p[c] < lo[c]) lo[c] = p[c]; if (p[c] > hi[c]) hi[c] = p[c] } }
        for (let c = 0; c < 4; c++) { const s = (hi[c] - lo[c]) * GEW[c]; if (s > best) { best = s; achse = c } }
        return [best * Math.pow(sum, 0.32), achse]
    }
    const noten = kisten.map(mass)
    while (kisten.length < platz) {
        let at = -1, best = 0
        for (let i = 0; i < noten.length; i++) if (kisten[i].length > 1 && noten[i][0] > best) { best = noten[i][0]; at = i }
        if (at < 0) break
        const k = kisten[at], c = noten[at][1]
        k.sort((a, b) => a[c] - b[c])
        let sum = 0; for (const p of k) sum += p[4]
        let lauf = 0, i = 0; while (i < k.length - 1 && (lauf += k[i][4]) < sum / 2) i++
        const a = k.slice(0, Math.max(1, i)), b = k.slice(Math.max(1, i))
        kisten[at] = a; noten[at] = mass(a); kisten.push(b); noten.push(mass(b))
    }
    const mittel = k => { const s = [0, 0, 0, 0, 0]; for (const p of k) { for (let c = 0; c < 4; c++) s[c] += p[c] * p[4]; s[4] += p[4] } return s.slice(0, 4).map(v => v / s[4]) }
    let pal = kisten.map(mittel), P = new Float64Array(0), anzahl = 0
    const laden = () => { anzahl = pal.length; P = new Float64Array(anzahl * 4); for (let i = 0; i < anzahl; i++) for (let c = 0; c < 4; c++) P[i * 4 + c] = pal[i][c] }
    const naechste = (r, g, b, a) => {
        let best = 1e9, at = 0
        for (let i = 0, j = 0; i < anzahl; i++, j += 4) { const dr = r - P[j], dg = g - P[j + 1], db = b - P[j + 2], da = a - P[j + 3], d = 0.9 * dr * dr + 1.3 * dg * dg + 0.6 * db * db + da * da; if (d < best) { best = d; at = i } }
        return at
    }
    for (let runde = 0; runde < 3; runde++) { laden(); const neu = pal.map(() => []); for (const p of punkte) neu[naechste(p[0], p[1], p[2], p[3])].push(p); pal = pal.map((p, i) => neu[i].length ? mittel(neu[i]) : p) }
    pal = pal.map(p => p.map(v => Math.max(0, Math.min(255, Math.round(v))))).sort((a, b) => a[3] - b[3])
    laden()
    // Lookup table: full coverage separate from edges (5 bits per colour there, 4 bits coverage)
    const index = new Uint8Array(n), tafel = new Int16Array(1 << 18).fill(-1), kante = new Int16Array(1 << 19).fill(-1)
    const fehler = [new Float32Array((w + 2) * 3), new Float32Array((w + 2) * 3)]
    for (let y = 0; y < h; y++) {
        const jetzt = fehler[y & 1], dann = fehler[1 - (y & 1)]; dann.fill(0)
        for (let x = 0, i = y * w; x < w; x++, i++) {
            const t = i * 4, a = px[t + 3]
            if (!a) continue
            const e = (x + 1) * 3
            let r = px[t] + jetzt[e], g = px[t + 1] + jetzt[e + 1], b = px[t + 2] + jetzt[e + 2]
            r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b
            let at
            if (a === 255) { const key = (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2); at = tafel[key]; if (at < 0) tafel[key] = at = naechste(r, g, b, a) }
            else { const key = (r >> 3) << 14 | (g >> 3) << 9 | (b >> 3) << 4 | (a >> 4); at = kante[key]; if (at < 0) kante[key] = at = naechste(r, g, b, a) }
            index[i] = at + 1
            if (dither) {
                const dr = (r - P[at * 4]) * dither, dg = (g - P[at * 4 + 1]) * dither, db = (b - P[at * 4 + 2]) * dither
                jetzt[e + 3] += dr * 0.4375; jetzt[e + 4] += dg * 0.4375; jetzt[e + 5] += db * 0.4375
                dann[e - 3] += dr * 0.1875; dann[e - 2] += dg * 0.1875; dann[e - 1] += db * 0.1875
                dann[e] += dr * 0.3125; dann[e + 1] += dg * 0.3125; dann[e + 2] += db * 0.3125
                dann[e + 3] += dr * 0.0625; dann[e + 4] += dg * 0.0625; dann[e + 5] += db * 0.0625
            }
        }
        jetzt.fill(0)
    }
    const voll = [[0, 0, 0, 0], ...pal], bit = voll.length <= 16 ? 4 : 8, z = Math.ceil(w * bit / 8), roh = Buffer.alloc((z + 1) * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = index[y * w + x]; if (bit === 8) roh[y * (z + 1) + 1 + x] = v; else roh[y * (z + 1) + 1 + (x >> 1)] |= x & 1 ? v : v << 4 }
    const kopf = Buffer.alloc(13); kopf.writeUInt32BE(w, 0); kopf.writeUInt32BE(h, 4); kopf[8] = bit; kopf[9] = 3
    mkdirSync(dirname(pfad), { recursive: true })
    writeFileSync(pfad, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck("IHDR", kopf), stueck("PLTE", Buffer.from(voll.flatMap(p => p.slice(0, 3)))), stueck("tRNS", Buffer.from(voll.map(p => p[3]))), stueck("IDAT", deflateSync(roh, { level: 6 })), stueck("IEND", Buffer.alloc(0))]))
}
// Downscale with area weighting
export function verkleinern({ w, h, px }, W, H) {
    const out = new Uint8Array(W * H * 4), fx = w / W, fy = h / H
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let r = 0, g = 0, b = 0, a = 0, s = 0
        const x0 = x * fx, x1 = x0 + fx, y0 = y * fy, y1 = y0 + fy
        for (let j = Math.floor(y0); j < Math.min(h, Math.ceil(y1)); j++) for (let i = Math.floor(x0); i < Math.min(w, Math.ceil(x1)); i++) {
            const g0 = (Math.min(i + 1, x1) - Math.max(i, x0)) * (Math.min(j + 1, y1) - Math.max(j, y0)), t = (j * w + i) * 4, al = px[t + 3] * g0
            r += px[t] * al; g += px[t + 1] * al; b += px[t + 2] * al; a += al; s += g0
        }
        const t = (y * W + x) * 4
        if (a > 0) { out[t] = r / a; out[t + 1] = g / a; out[t + 2] = b / a; out[t + 3] = a / s }
    }
    return { w: W, h: H, px: out }
}
// Rectangle in which something is drawn: { x, y, w, h }
export function rahmen({ w, h, px }, rand = 0) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    if (x1 < 0) return { x: 0, y: 0, w: 1, h: 1 }
    x0 = Math.max(0, x0 - rand); y0 = Math.max(0, y0 - rand); x1 = Math.min(w - 1, x1 + rand); y1 = Math.min(h - 1, y1 + rand)
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}
export function ausschnitt({ w, px }, r) {
    const out = new Uint8Array(r.w * r.h * 4)
    for (let y = 0; y < r.h; y++) out.set(px.subarray(((r.y + y) * w + r.x) * 4, ((r.y + y) * w + r.x + r.w) * 4), y * r.w * 4)
    return { w: r.w, h: r.h, px: out }
}

// Contact sheet: many PNGs on one page, optionally in greyscale. For viewing, never into the module.
export function kontaktbogen(pfade, ziel, { spalten = 5, breite = 300, hoehe = 300, grund = "#F1E7CE", grau = false, namen = true } = {}) {
    const zeilen = Math.ceil(pfade.length / spalten), H = hoehe + (namen ? 30 : 0)
    const bild = (p, i) => { const x = (i % spalten) * breite, y = Math.floor(i / spalten) * H; return `<image href="data:image/png;base64,${readFileSync(p).toString("base64")}" x="${x + 6}" y="${y + 6}" width="${breite - 12}" height="${hoehe - 12}" preserveAspectRatio="xMidYMid meet"/>` + (namen ? `<text x="${x + breite / 2}" y="${y + hoehe + 18}" font-size="19" font-family="Segoe UI" text-anchor="middle" fill="#222">${p.split(/[\\/]/).pop().replace(".png", "")}</text>` : "") }
    const inhalt = `<rect width="100%" height="100%" fill="${grund}"/>` + pfade.map(bild).join("")
    rastern([{ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${spalten * breite}" height="${zeilen * H}" viewBox="0 0 ${spalten * breite} ${zeilen * H}"${grau ? ' style="filter:grayscale(1)"' : ""}>${inhalt}</svg>`, png: ziel, w: spalten * breite, h: zeilen * H, farben: 250, dither: 0 }])
}

// ---- Textures: compute noise once and store it as a seamless tile. stift.mjs refers to it with href="textur:name".

const KACHEL = 1024
const rausch = (f, okt, saat, werte) => `<feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="${okt}" seed="${saat}" stitchTiles="stitch"/><feColorMatrix values="${werte}"`
const TEXTUREN = {
    wash: rausch("0.012", 4, 4, "0 0 0 0 0.12  0 0 0 0 0.09  0 0 0 0 0.05  0 0 0 0.9 -0.36") + ' result="w"/>' + rausch("0.55", 2, 5, "0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.85  0 0 0 0.9 -0.5") + ' result="k"/><feMerge><feMergeNode in="w"/><feMergeNode in="k"/></feMerge>',
    schmutz: rausch("0.03 0.05", 4, 10, "0 0 0 0 0.0103  0 0 0 0 0.0075  0 0 0 0 0.006  5 0 0 0 -2.75") + "/>"
}
for (const [i, schwelle] of [5.6, 4.8, 4.0].entries()) TEXTUREN["rost" + (i + 1)] = rausch("0.022 0.035", 4, 11, "0 0 0 0 0.462  0 0 0 0 0.084  0 0 0 0 0.023  9 0 0 0 " + -schwelle) + ' result="r"/>' + rausch("0.35", 2, 4, "0 0 0 0 0.022  0 0 0 0 0.006  0 0 0 0 0.003  0 0 0 2.2 -0.95") + ' result="k"/><feComposite in="k" in2="r" operator="in" result="k2"/><feMerge><feMergeNode in="r"/><feMergeNode in="k2"/></feMerge>'
const texturPfad = name => join(HEIM, "textur2-" + name + ".png")
async function texturen(seite, svg) {
    const namen = [...new Set([...svg.matchAll(/"textur:(\w+)"/g)].map(m => m[1]))]
    for (const name of namen) {
        if (!TEXTUREN[name]) throw new Error("Unknown texture: " + name)
        if (existsSync(texturPfad(name))) continue
        const roh = await aufnahme(seite, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${KACHEL} ${KACHEL}"><filter id="t" x="0" y="0" width="100%" height="100%">${TEXTUREN[name]}</filter><rect width="${KACHEL}" height="${KACHEL}" filter="url(#t)"/></svg>`, KACHEL, KACHEL)
        const halb = texturPfad(name) + "." + process.pid; writeFileSync(halb, roh); renameSync(halb, texturPfad(name))
    }
    return namen.reduce((t, name) => t.split(`"textur:${name}"`).join(`"data:image/png;base64,${readFileSync(texturPfad(name)).toString("base64")}"`), svg)
}

// ---- Two slots: more drawing runs at once only slow each other down and fill the memory

const lebt = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === "EPERM" } }
async function platz() {
    for (;;) {
        for (let i = 0; i < 2; i++) {
            const datei = join(HEIM, "platz-" + i)
            try { const f = openSync(datei, "wx"); writeSync(f, String(process.pid)); closeSync(f); return () => rmSync(datei, { force: true }) } catch (e) {
                try { const pid = Number(readFileSync(datei, "utf8")); if (pid ? !lebt(pid) : Date.now() - statSync(datei).mtimeMs > 5000) rmSync(datei, { force: true }) } catch (e2) { /* just released */ }
            }
        }
        await warte(60 + Math.random() * 60)
    }
}

// ---- Browser

const warte = ms => new Promise(ok => setTimeout(ok, ms))
async function erreichbar() { try { return await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json() } catch (e) { return null } }
async function browser() {
    for (let versuch = 0; versuch < 3; versuch++) {
        const da = await erreichbar(); if (da) return da
        const sperre = join(HEIM, "start.sperre")
        if (existsSync(sperre) && Date.now() - statSync(sperre).mtimeMs < 20000) { for (let i = 0; i < 60; i++) { await warte(250); const neu = await erreichbar(); if (neu) return neu } }
        writeFileSync(sperre, String(process.pid))
        const exe = EDGE.find(existsSync); if (!exe) throw new Error("No browser found")
        const kind = spawn(exe, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(HEIM, "profil")}`, "--no-first-run", "--disable-extensions", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--disable-gpu", "--disable-background-networking", "--disable-sync", "--no-default-browser-check", "--force-color-profile=srgb", "--hide-scrollbars", "about:blank"], { detached: true, stdio: "ignore", windowsHide: true })
        writeFileSync(join(HEIM, "browser.pid"), String(kind.pid)); kind.unref()
        for (let i = 0; i < 80; i++) { await warte(250); const neu = await erreichbar(); if (neu) { rmSync(sperre, { force: true }); return neu } }
        rmSync(sperre, { force: true })
    }
    throw new Error("Browser does not start")
}
function leitung(url) {
    return new Promise((ok, nein) => {
        const ws = new WebSocket(url), offen = new Map(); let nr = 0
        ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && offen.has(d.id)) { const [a, b] = offen.get(d.id); offen.delete(d.id); d.error ? b(new Error(d.error.message)) : a(d.result) } }
        ws.onerror = () => nein(new Error("Connection disrupted"))
        ws.onopen = () => ok({ sende: (method, params = {}) => new Promise((a, b) => { offen.set(++nr, [a, b]); ws.send(JSON.stringify({ id: nr, method, params })) }), zu: () => ws.close() })
    })
}
async function aufnahme(seite, svg, w, h) {
    await seite.sende("Emulation.setDeviceMetricsOverride", { width: Math.ceil(w), height: Math.ceil(h), deviceScaleFactor: 1, mobile: false })
    const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden}svg{display:block;width:${w}px;height:${h}px}</style>${svg.replace(/^<\?xml[^>]*>/, "")}`
    await seite.sende("Page.setDocumentContent", { frameId: seite.rahmenId, html })
    await seite.sende("Runtime.evaluate", { expression: "Promise.all([document.fonts.ready,...[...document.querySelectorAll('image')].map(i=>{const p=new Image();p.src=i.href.baseVal;return p.decode().catch(()=>0)})]).then(()=>1)", awaitPromise: true })
    return Buffer.from((await seite.sende("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: true })).data, "base64")
}
async function arbeite(liste) {
    const frei = await platz()
    try { await zeichne(liste) } finally { frei() }
}
async function zeichne(liste) {
    await browser()
    const ziel = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json()
    const seite = await leitung(ziel.webSocketDebuggerUrl)
    try {
        await seite.sende("Page.enable")
        await seite.sende("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } })
        seite.rahmenId = (await seite.sende("Page.getFrameTree")).frameTree.frame.id
        for (const a of JSON.parse(readFileSync(liste, "utf8"))) {
            const t0 = performance.now(), svg = await texturen(seite, a.svg), png = await aufnahme(seite, svg, a.w, a.h)
            const t1 = performance.now(), roh = pngLesen(png)
            pngPalette(a.png, roh, a.farben || 64, a.dither === undefined ? 0.35 : a.dither)
            if (process.env.OEDLAND_ZEIT) console.log(`${a.w}x${a.h}: Browser ${Math.round(t1 - t0)} ms, Palette ${Math.round(performance.now() - t1)} ms`)
        }
    } finally {
        seite.zu()
        await fetch(`http://127.0.0.1:${PORT}/json/close/${ziel.id}`).catch(() => 0)
    }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
    if (process.argv[2] === "--auftrag") arbeite(process.argv[3]).then(() => process.exit(0), e => { console.error(e.stack || String(e)); process.exit(1) })
    else if (process.argv[2] === "--stop") {
        const da = await erreichbar()
        if (da) { const r = spawnSync(process.execPath, ["--experimental-websocket", "--no-warnings", "-e", `const w=new WebSocket(${JSON.stringify(da.webSocketDebuggerUrl)});w.onopen=()=>{w.send(JSON.stringify({id:1,method:"Browser.close"}));setTimeout(()=>process.exit(0),500)}`]); console.log(r.status === 0 ? "Browser closed" : "Browser not closed") } else console.log("No browser open")
    } else { // node bildwerk.mjs file.svg image.png w h [colours]
        const [, , svg, png, w, h, farben] = process.argv
        rastern([{ svg, png, w: Number(w), h: Number(h), farben: Number(farben || 64) }]); console.log(png)
    }
}

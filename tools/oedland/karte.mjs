// World map: art/karte.png (1620 × 1500) and parts/kartenbild.mjs (REGIONS_AT, BASE_AT)
//   node tools/oedland/karte.mjs                         draw and save the map
//   node tools/oedland/karte.mjs --orte datei.png        only the landmarks as a sheet (test)
//   node tools/oedland/karte.mjs --probe datei.png       whole map to another location, nothing is saved
//   node tools/oedland/karte.mjs --schilder datei.png    saved map with mocked-up name labels and tap areas
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { pngLesen, rastern } from "./bildwerk.mjs"
import { blatt as svgBlatt } from "./stift.mjs"
import { packen } from "./packen.mjs"
import { ruhig } from "./ruhe.mjs"
import * as B0 from "./basisbau.mjs"
import { ORT, block, giebel, kahlbaum, laubbaum, tannchen } from "./kartenorte.mjs"
const { F, L, zufall, rauschen, misch, dunkler, heller, eckig, form, linie, kreisPfad, voll, umriss, strichlage, textur, klecks, glatt, zug, linienzug, reihe, klemme, mix, beschnitten, blatt2, re } = B0

const MODUL = join(dirname(fileURLToPath(import.meta.url)), "../../modules/ch.paperhub.oedland")
export const W = 1620, H = 1500
// Journey in a serpentine: at the bottom from west to east, then row by row to the north up to the ashen edge
export const BASE_AT = [200, 1286]
export const REGIONS_AT = {
    rosthain: [560, 1326], kraehenwald: [944, 1268], gleis7: [1372, 1290], salz: [1344, 1000], eisenmund: [936, 1000], halmen: [334, 976], dornwall: [612, 756],
    glasfelder: [1012, 744], graupass: [1396, 690], morgenrot: [1132, 446], tiefenruh: [716, 474], nadel: [318, 330], grauzone: [838, 164]
}
const M = L.stimmung({ dunst: "#E2D7B4" }), ORTE = [["basis", BASE_AT], ...Object.entries(REGIONS_AT)]

// ---- Keep clear: landmark (and status symbol above it) and the name label below
const frei = (x, y, r = 0) => ORTE.every(([, [a, b]]) => !(Math.abs(x - a) < 104 + r && y > b - 100 - r && y < b + 66 + r) && !(Math.abs(x - a) < 172 + r * 0.5 && y > b + 54 - r * 0.3 && y < b + 118 + r))
const inBild = (x, y, r = 58) => x > r && y > r && x < W - r && y < H - r

const flaeche = (pts, farbe, { fein = 7, o, schmutz = 0.1, rand = 1.6, randO = 0.7, randF } = {}) => { const p = glatt(pts, true, fein); return voll(p, farbe, o) + textur(p) + (schmutz ? textur(p, "schmutz", schmutz) : "") + (rand ? linie(eckig(p), rand, randF || F.tinte, randO) : "") }
const kontur = (pts, w, farbe, o) => linie(eckig(glatt(pts, false, 8), false), w, farbe, o)

// ---- Terrain
const BUCHT = [[-20, 838, 1], [70, 856], [150, 832], [250, 850], [352, 838], [440, 862], [500, 912], [516, 968], [478, 1030], [492, 1084], [420, 1126], [330, 1120], [250, 1142], [160, 1124], [70, 1150], [-20, 1136, 1]]
const FLUSS = [[866, 604], [842, 648], [806, 690], [816, 742], [796, 796], [816, 846], [770, 886], [690, 898], [620, 926], [560, 930], [500, 950]]
const BAHN = [[-20, 1204], [140, 1186], [330, 1196], [520, 1210], [700, 1176], [880, 1158], [1060, 1150], [1190, 1098], [1270, 1052], [1344, 1040], [1440, 1016], [1640, 900]]
const SCHIENE = [[1640, 1392], [1520, 1356], [1400, 1318], [1290, 1312], [1200, 1250], [1168, 1170], [1120, 1098], [1040, 1050], [936, 1034], [830, 1040], [740, 1010], [660, 982], [566, 990], [508, 1006]]

function gelaende() {
    const o = [], r = zufall(12)
    // Base tone with elevation bands
    o.push(flaeche([[-20, 560], [200, 596], [470, 560], [760, 600], [1100, 570], [1640, 520], [1640, 1520, 1], [-20, 1520, 1]], "#D6C98F", { rand: 0, o: 0.85 }))
    o.push(flaeche([[-20, 1164], [180, 1160], [420, 1176], [700, 1130], [1090, 1140], [1150, 1290], [1080, 1420], [1240, 1520, 1], [-20, 1520, 1]], "#BDBC78", { rand: 0, o: 0.8 }))
    o.push(flaeche([[420, 890], [620, 860], [760, 900], [840, 890], [1080, 880], [1140, 960], [1110, 1080], [900, 1130], [640, 1100], [520, 1100]], "#CDBB86", { rand: 0, o: 0.7 }))
    // Cold country in the north
    o.push(flaeche([[-20, 120], [300, 120], [700, 120], [1100, 120], [1640, 120], [1640, 560], [1300, 600], [1000, 590], [700, 610], [420, 580], [160, 604], [-20, 570]], "#C9CDB4", { rand: 0, o: 0.85 }))
    o.push(flaeche([[960, 330], [1200, 316], [1420, 350], [1560, 430], [1500, 560], [1240, 590], [1000, 560], [920, 460]], "#DCDCC8", { rand: 0, o: 0.8 }))
    // Salt flats
    const salz = [[1140, 930], [1230, 884], [1380, 872], [1500, 896], [1640, 862, 1], [1640, 1150, 1], [1500, 1162], [1340, 1148], [1220, 1160], [1130, 1090], [1108, 1010]]
    o.push(flaeche(salz, "#EFE8D4", { rand: 1.8, randF: "#8E8468", schmutz: 0.15 })); let ri = ""
    for (let i = 0; i < 150; i++) { const x = r.von(1130, 1610), y = r.von(890, 1146); let g = r() * 6.3, a = [x, y], z = [a]; for (let k = 0; k < 3; k++) { g += r.um(1); a = [a[0] + Math.cos(g) * r.von(7, 17), a[1] + Math.sin(g) * r.von(3, 8)]; z.push(a) } ri += linienzug(z) } o.push(beschnitten(glatt(salz, true, 7), linie(ri, 1, "#B0A68A", 0.9)))
    // Forest floor, field of glass
    o.push(flaeche([[756, 1230], [800, 1166], [920, 1150], [1060, 1160], [1146, 1220], [1150, 1330], [1080, 1420], [930, 1440], [790, 1410], [736, 1320]], "#97A05A", { rand: 0, o: 0.9 }))
    const glas = [[856, 700], [900, 652], [1000, 640], [1110, 652], [1186, 700], [1190, 790], [1120, 850], [990, 866], [890, 842], [846, 776]]
    o.push(flaeche(glas, "#A9BFA6", { rand: 1.6, randF: "#5F7F78" })); let st = "", he = ""; for (let i = 0; i < 90; i++) { const g = r() * 6.28, a = r.von(0.45, 0.8), b = a + r.von(0.1, 0.28), P = t => [1016 + Math.cos(g) * 170 * t, 752 + Math.sin(g) * 104 * t]; if (i % 3) st += zug(P(a), P(b), 1.6); else he += zug(P(a), P(b), 2.4) } o.push(beschnitten(glatt(glas, true, 7), form(st, "#5E8A84", 0.75) + form(he, "#EAF7EC")))
    return o.join("")
}
function wasser() {
    const o = [], r = zufall(5), b = glatt(BUCHT, true, 8)
    // Shorelines
    o.push(linie(eckig(b), 15, "#CBBE8E"), voll(b, "#A3C2B8"), textur(b), textur(b, "schmutz", 0.08), beschnitten(b, linie(eckig(b), 34, "#C2D6C8", 0.8) + linie(eckig(b), 20, "#DCE6D2", 0.8)), linie(eckig(b), 2.4))
    for (const [d, o2] of [[13, 0.65], [24, 0.4]]) { const k = b.map(([x, y]) => { const a = Math.atan2(y - 985, x - 200), l = Math.hypot(x - 200, y - 985); return [200 + Math.cos(a) * (l - d), 985 + Math.sin(a) * (l - d * 0.9)] }); o.push(linie(eckig(k), 1.1, "#4F7470", o2)) }
    let w = ""; for (let i = 0; i < 90; i++) { const x = r.von(10, 480), y = r.von(866, 1120); if (Math.abs(x - 334) < 112 && y > 880 && y < 1100) continue; const l = r.von(7, 13); w += `M${x - l} ${y}q${l / 2} ${-l * 0.5} ${l} 0q${l / 2} ${-l * 0.5} ${l} 0` } o.push(beschnitten(b, linie(w, 1.5, "#5E8884", 0.9)))
    // River: grows towards the mouth
    const f = glatt(FLUSS, false, 9), br = (i, k) => mix(5, 17, i / (f.length - 1)) * k, seite = k => f.map((p, i) => { const a = f[Math.max(0, i - 1)], c = f[Math.min(f.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] - (c[1] - a[1]) / l * br(i, k) / 2, p[1] + (c[0] - a[0]) / l * br(i, k) / 2] })
    const band = [...seite(1), ...seite(-1).reverse()]; o.push(voll([...seite(1.7), ...seite(-1.7).reverse()], "#CBBE8E"), voll(band, "#A3C2B8"), linie(eckig(seite(1), false) + eckig(seite(-1), false), 1.9), linie(eckig(f.slice(20), false), 1.2, "#EAF2E2", 0.9))
    return o.join("")
}
function asche() {
    const o = [], r = zufall(33), n = rauschen(7), kante = (y, a, s) => { const p = [[-20, -20]]; for (let x = -20; x <= W + 20; x += 18) p.push([x, y + n(x / 120, s) * a + n(x / 34, s + 3) * a * 0.35]); p.push([W + 20, -20]); return p }
    for (const [y, a, f, d] of [[246, 26, "#CDCABB", 0.8], [214, 24, "#C0BCAE", 0.85], [150, 22, "#B2AEA1", 0.75], [92, 16, "#A29E92", 0.75]]) { const p = kante(y, a, y); o.push(voll(p, f, d), textur(p), textur(p, "schmutz", 0.16)) }
    // Charcoal strokes and flakes
    let s = "", h = ""; for (let i = 0; i < 260; i++) { const x = r.von(40, W - 40), y = Math.pow(r(), 0.8) * 226 + 36, l = r.von(20, 90) * (1.2 - y / 300); if (!frei(x, y, -14)) continue; const z = zug([x - l / 2, y + r.um(3)], [x + l / 2, y + r.um(3)], r.von(0.8, 2.6), r.um(5)); if (i % 4) s += z; else h += z } o.push(form(s, "#5E5A52", 0.5), form(h, "#EDE8D8", 0.7))
    let fl = ""; for (let i = 0; i < 420; i++) { const x = r.von(30, W - 30), y = 40 + Math.pow(r(), 1.3) * 300; if (!frei(x, y, -20)) continue; fl += kreisPfad(x, y, r.von(0.7, 2.4)) } o.push(form(fl, "#6A665C", 0.75))
    return o.join("")
}

// ---- Routes
function wege() {
    const o = [], r = zufall(8)
    // Country roads
    const land = [[[200, 1330], [320, 1352], [440, 1346], [560, 1366], [700, 1360], [820, 1330], [944, 1310]], [[944, 1310], [1090, 1330], [1210, 1360], [1372, 1346]], [[560, 1290], [540, 1240], [520, 1210]], [[612, 800], [566, 846], [524, 868], [484, 890]], [[612, 800], [740, 850], [820, 860], [900, 830], [1012, 790]], [[1012, 790], [1160, 800], [1280, 770], [1396, 750]], [[1396, 700], [1330, 620], [1260, 560], [1132, 500]], [[1132, 500], [980, 520], [860, 540], [716, 532]], [[716, 530], [560, 500], [440, 440], [318, 390]]]
    for (const l of land) o.push(kontur(l, 6.4, "#6B5A40", 0.85), kontur(l, 3.4, "#E3D3A2"))
    // Motorway: lanes, central reservation, breaks. The tracks run underneath it
    o.push(gleise())
    o.push(kontur(BAHN, 17), kontur(BAHN, 13, "#B7AF9C"), kontur(BAHN, 2.2, F.knochen)); const bp = glatt(BAHN, false, 10); for (let i = 3; i < bp.length - 3; i += 5) { const [x, y] = bp[i], q = klecks(r, x + r.um(5), y + r.um(5), r.von(4, 8), r.von(3, 5), 0.3, 6, 1); if (r() < 0.5) o.push(voll(q, "#BDBC78"), linie(eckig(q), 1.1)) }
    // Bridges across the river
    for (const [x, y, dreh] of [[806, 858, 8]]) { const B = blatt2(M, x, y, 1, { dreh, w: 1.8 }); o.push(B.eck([[-22, -6], [22, -6], [22, 6], [-22, 6]], "#B7AF9C"), B.striche([[[-24, 8], [24, 8]], [[-24, -8], [24, -8]]], 2.6)) }
    return o.join("")
}
function gleise() {
    const o = [], g = glatt(SCHIENE, false, 14); let sw = "", s1 = ""; let rest = 0; for (let i = 1; i < g.length; i++) { const a = g[i - 1], b = g[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (let t = rest; t < l; t += 9) { const x = mix(a[0], b[0], t / l), y = mix(a[1], b[1], t / l); sw += linienzug([[x - nx * 7, y - ny * 7], [x + nx * 7, y + ny * 7]]); rest = t + 9 - l } } s1 = eckig(g, false)
    o.push(linie(sw, 2.6, "#5A4632"), linie(s1, 6.4), linie(s1, 3.6, "#D6C98F"))
    return o.join("")
}
// Travel route in the order of the regions: red dash-dot line, interrupted at the places
function reise() {
    const pts = ORTE.map(([, p]) => p), o = []; let d = ""
    const bauch = [0.16, -0.12, 0.12, 0.2, 0.14, -0.12, -0.2, 0.14, -0.14, 0.16, -0.12, 0.14, -0.18]
    for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]].map(p => [p[0], p[1] + 30]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bauch[i], (a[1] + b[1]) / 2 + (b[0] - a[0]) * bauch[i]], q = t => [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]], n = Math.round(l / 21); for (let k = 0; k < n; k++) { const u = q(k / n), v = q((k + 0.55) / n); if ([u, v].some(p => [a, b].some(z => Math.abs(p[0] - z[0]) < 108 && Math.abs(p[1] - z[1] + 30) < 92))) continue; d += linienzug([u, v]) } }
    o.push(linie(d, 8.4, "#F1E7CE", 0.9), linie(d, 5, "#B8301F")); return o.join("")
}

// ---- Filler
function fuellwerk() {
    const r = zufall(21), teile = [], neu = (y, s) => teile.push([y, s]), B = (x, y, mehr) => blatt2(M, x, y, 1, { w: 1.7, strich: 0.5, ...mehr })
    const abFluss = (x, y, d) => glatt(FLUSS, false, 5).every(p => Math.hypot(p[0] - x, p[1] - y) > d), abWeg = (x, y, d) => [BAHN, SCHIENE].every(w => glatt(w, false, 6).every(p => Math.hypot(p[0] - x, p[1] - y) > d)), land = (x, y) => !(x < 530 && y > 822 && y < 1160)
    // Mountains: chain across the country, with a gap for river and pass
    const gipfel = (x, y, b, h, s, schnee) => { const q = zufall(s), n = 4, l = [[x - b, y]], re2 = [[x, y - h]]; for (let i = 1; i < n; i++) { l.push([x - b * (1 - i / n) + q.um(b * 0.06), y - h * i / n + q.um(h * 0.06)]); re2.push([x + b * i / n + q.um(b * 0.06), y - h * (1 - i / n) + q.um(h * 0.06)]) } re2.push([x + b, y]); const g = [...l, ...re2], m = [[x, y - h], [x + b * 0.1, y - h * 0.68], [x - b * 0.06, y - h * 0.42], [x + b * 0.12, y - h * 0.2], [x + b * 0.04, y]], d = [...m, ...re2.slice().reverse()], f = schnee ? "#A9ABA4" : q.aus(["#B0A78E", "#A8A28E", "#B5A88A"]); const sn = schnee ? [[x, y - h], [x + b * 0.3, y - h * 0.7], [x + b * 0.16, y - h * 0.66], [x + b * 0.08, y - h * 0.5], [x - b * 0.04, y - h * 0.66], [x - b * 0.16, y - h * 0.52], [x - b * 0.32, y - h * 0.68]] : null; return voll(g, f) + textur(g) + voll(d, dunkler(f, 0.24)) + strichlage(d, { winkel: 60, abstand: 5.5, w: 1.2, o: 0.55, saat: s }) + (sn ? voll(sn, "#F7F5E8") + linie(eckig(sn), 1.2) : "") + linie(eckig(g, false), 2.2) + form(zug([x - b * 0.4, y - h * 0.3], [x - b * 0.52, y - 3], 1.4) + zug([x - b * 0.2, y - h * 0.5], [x - b * 0.3, y - h * 0.2], 1.3), F.tinte, 0.8) }
    const kette = [[70, 632, 48, 84], [132, 612, 40, 60], [176, 660, 42, 62], [232, 628, 52, 96], [286, 606, 36, 50], [312, 664, 40, 52], [370, 636, 50, 86], [424, 612, 32, 42], [440, 662, 34, 42], [492, 628, 42, 64], [548, 614, 30, 38], [574, 646, 30, 36], [690, 652, 32, 40], [716, 624, 38, 56], [770, 638, 46, 76], [902, 632, 44, 70], [944, 606, 34, 48], [986, 632, 36, 46], [1040, 612, 48, 72], [1092, 634, 32, 38], [1128, 608, 40, 60], [1180, 634, 46, 74], [1236, 660, 50, 94], [1566, 640, 54, 108], [1504, 596, 48, 90], [1452, 570, 36, 50], [1424, 600, 50, 92], [1340, 584, 48, 80], [1290, 622, 44, 72], [1552, 724, 52, 92], [1584, 806, 40, 66], [1512, 790, 36, 50], [1262, 728, 40, 62], [1236, 790, 32, 38], [1540, 836, 28, 32]]
    kette.forEach(([x, y, b, h], i) => { if (frei(x, y - h * 0.4, -30)) neu(y, gipfel(x, y, b, h, i * 7 + 3, x > 1000 || i % 3 === 0)) })
    for (const [x, y, b, h] of [[1540, 330, 44, 60], [1480, 352, 36, 44], [1580, 386, 38, 52], [70, 420, 40, 54], [120, 446, 34, 38]]) neu(y, gipfel(x, y, b, h, x, true))
    // Forest around the Crow Forest, smaller copses
    const G = ["#5C7A4C", "#4E6B45", "#688450", "#738C52"], wald = (cx, cy, rx, ry, n, h0, h1, s, art = "tanne") => { const q = zufall(s), da = []; for (let i = 0; i < n * 6 && da.length < n; i++) { const g = q() * 6.28, t = Math.sqrt(q()), x = cx + Math.cos(g) * rx * t, y = cy + Math.sin(g) * ry * t; if (!inBild(x, y) || !frei(x, y, 4) || !frei(x, y - 24, -2) || !abFluss(x, y, 18) || !abWeg(x, y, 20) || !abWeg(x, y - 20, 14) || !land(x, y) || da.some(p => Math.hypot((p[0] - x), (p[1] - y) * 1.7) < h0 * 0.62)) continue; da.push([x, y]); const h = q.von(h0, h1); neu(y, art === "tanne" ? tannchen(B(x, y), 0, 0, h, q.aus(G)) : art === "laub" ? laubbaum(B(x, y), 0, 0, h, q.aus(["#A3A85A", "#8E9A4C", "#B58E4A", "#9FA04E"]), Math.round(x)) : kahlbaum(B(x, y), 0, 0, h, 1.3, q() < 0.5 ? 1 : -1)) } }
    wald(944, 1290, 218, 130, 110, 34, 52, 3); wald(700, 1270, 70, 40, 14, 26, 36, 5, "laub"); wald(360, 1270, 60, 34, 12, 26, 36, 6, "laub"); wald(400, 1420, 90, 26, 12, 24, 34, 8, "laub"); wald(90, 1400, 40, 40, 9, 32, 46, 9); wald(1220, 1420, 60, 24, 9, 26, 34, 10, "laub")
    wald(420, 742, 70, 40, 16, 28, 40, 11); wald(180, 752, 100, 44, 24, 28, 42, 12); wald(1130, 900, 40, 26, 7, 22, 30, 13, "kahl"); wald(700, 1080, 90, 30, 14, 24, 34, 14, "laub"); wald(960, 380, 40, 60, 9, 28, 40, 15); wald(1360, 470, 70, 60, 18, 28, 42, 16); wald(520, 380, 60, 60, 14, 26, 38, 17, "kahl"); wald(140, 520, 60, 40, 12, 28, 40, 18); wald(480, 560, 40, 20, 7, 26, 34, 19); wald(910, 520, 30, 40, 7, 26, 36, 20); wald(1510, 480, 50, 44, 12, 28, 40, 22); wald(1200, 330, 120, 26, 10, 24, 34, 23, "kahl"); wald(600, 330, 80, 26, 9, 24, 34, 24, "kahl")
    // Hills
    for (let i = 0; i < 130; i++) { const x = r.von(60, W - 60), y = r.von(330, H - 60), b = r.von(16, 32), h = b * r.von(0.36, 0.5); if (!frei(x, y, 10) || !frei(x, y - h, 2) || !land(x, y) || !abFluss(x, y, b + 8) || !abWeg(x, y, b * 0.7 + 12) || (x > 1100 && y > 860 && y < 1170) || (y > 560 && y < 690) || (x > 740 && x < 1150 && y > 1150)) continue; const p = [[x - b, y], [x - b * 0.6, y - h * 0.7], [x, y - h], [x + b * 0.6, y - h * 0.7], [x + b, y]], g = glatt(p, false, 5); neu(y - 2, voll(g, y < 560 ? "#C2C6AC" : "#C9BE82") + linie(eckig(g, false), 1.6) + form([0.2, 0.42, 0.64].map(t => zug([x + b * t, y - h * (0.92 - t * 0.6)], [x + b * (t + 0.12), y - h * (0.4 - t * 0.4)], 1.1)).join(""), F.tinte, 0.7)) }
    // Tufts of grass, stones and cracks in the earth: the handwriting of the map
    { let g = "", s1 = [], ri = ""; for (let i = 0; i < 900; i++) { const x = r.von(56, W - 56), y = r.von(250, H - 58); if (!frei(x, y, -6) || !land(x, y) || !abFluss(x, y, 14) || !abWeg(x, y, 16) || (x > 1100 && y > 866 && y < 1166) || (x > 846 && x < 1190 && y > 640 && y < 866)) continue; const k = r(); if (k < 0.66) { const h = r.von(5, 9); g += linienzug([[x - 4, y - h * 0.6], [x - 1.4, y]]) + linienzug([[x, y - h], [x, y]]) + linienzug([[x + 4.4, y - h * 0.7], [x + 1.4, y]]) } else if (k < 0.86) s1.push(klecks(r, x, y, r.von(3, 6), r.von(2, 4), 0.2, 6, 1)); else { let a = [x, y], z = [a]; for (let j = 0; j < 4; j++) { a = [a[0] + r.von(5, 12), a[1] + r.um(5)]; z.push(a) } ri += linienzug(z) } } neu(-900, linie(g, 1.4, "#4F5230", 0.8) + voll(s1, "#CFC7AC") + linie(s1.map(q => eckig(q)).join(""), 1.1) + linie(ri, 1.1, "#6B5A40", 0.7)) }
    // Cars and signs on the motorway
    for (const [x, y, f, k] of [[262, 1186, "#A2553A", 1], [438, 1202, "#7F9A96", -1], [664, 1180, "#C79A42", 1], [1050, 1144, "#8E9A92", -1], [1500, 978, "#A2553A", 1]]) { const Q = B(x, y, { k }); neu(y + 6, Q.teil([[-14, 0, 1], [-13, 5], [-7, 9], [3, 9], [7, 5], [14, 4], [15, 0, 1]], f, { w: 1.5 }) + Q.kreis(-8, 0, 2.8, F.stahldunkel, { w: 1 }) + Q.kreis(8, 0, 2.8, F.stahldunkel, { w: 1 })) }
    { const Q = B(604, 1174); neu(1174, Q.striche([[[-20, 0], [-20, 34]], [[20, 0], [20, 34]]], 2.6) + Q.eck([[-26, 18], [26, 20], [26, 38], [-26, 36]], "#4F7A9A", { w: 1.8 }) + Q.striche([[[-18, 31], [4, 32]], [[-18, 25], [-4, 26]], [[14, 24], [14, 33]], [[10, 29], [14, 33], [18, 29]]], 1.7, F.papier)) }
    // Broken railway bridge in the lake
    { const Q = B(500, 1012); neu(1030, Q.striche([[[12, 2], [8, -18]], [[-4, 0], [-8, -20]], [[-20, -6], [-20, -20]], [[-34, -10], [-36, -20]]], 3.4) + Q.eck([[-2, -2], [-30, -14], [-32, -9], [-2, 5]], "#7A5A3C", { w: 1.7 }) + Q.striche([[[-44, -20], [-28, -21]], [[-14, -21], [4, -20]]], 1.7, "#EAF2E2")) }
    // Small finds in the north: burial mounds with poles, crashed aeroplane, tent of the Lamp Order
    { const Q = B(1010, 286); if (frei(1010, 286, 0)) neu(286, Q.teil([[-34, 0], [-28, 10], [10, 16], [30, 13], [38, 4], [26, -3]], "#A9B4B0", { w: 1.9 }) + Q.teil([[-30, 6], [-44, 24], [-34, 26], [-18, 11]], "#8E9A98", { w: 1.7 }) + Q.eck([[-4, 5], [-22, -16], [-8, -18], [14, 3]], "#8E9A98", { w: 1.7 }) + Q.punkt(20, 9, 1.6) + Q.punkt(13, 10, 1.6) + Q.punkt(6, 10, 1.6)) }
    { const Q = B(596, 300); neu(300, Q.eck([[-22, 0], [18, 0], [0, 26]], "#D9A33C", { w: 1.8 }) + Q.eck([[18, 0], [30, 8], [0, 26]], "#A9762C", { w: 1.8 }) + Q.eck([[-8, 0], [4, 0], [-1, 16]], "#5E4634", { w: 1.3 }) + form(kreisPfad(...Q.P(40, 14), 12), "#FFE9A6", 0.8) + Q.strich([[40, 0], [40, 12]], 2) + Q.kreis(40, 15, 4, "#FFF3C2", { w: 1.4, tiefe: 0 })) }
    for (const [x, y] of [[1240, 268], [474, 276], [1412, 404], [250, 520]]) if (frei(x, y, 6)) { const Q = B(x, y); neu(y, Q.teil([[-20, 0, 1], [-14, 8], [0, 12], [14, 8], [20, 0, 1]], "#B9B7A2", { w: 1.6 }) + Q.striche([[[-8, 9], [-10, 28]], [[-15, 22], [-4, 23]], [[6, 11], [8, 26]], [[2, 21], [13, 20]]], 2)) }
    // Fields near Rust Grove
    for (const [x, y, dreh, f] of [[300, 1410, -8, "#C9B25E"], [366, 1300, 6, "#A3A552"], [728, 1424, 5, "#C2A654"], [650, 1236, -6, "#B5B060"]]) { const Q = B(x, y, { dreh }); if (frei(x, y, 26)) neu(y - 30, Q.eck([[-32, -14], [28, -18], [34, 10], [-24, 16]], f, { w: 1.4 }) + Q.striche(reihe(6, i => [[-28 + i * 10.4, -13 + i * -0.6], [-20 + i * 10.4, 14 - i]]), 1, dunkler(f, 0.45))) }
    // Single ruins
    const dach = ["#A2482C", "#8E6A5A", "#7F8E8A", "#B5684A"]; for (const [x, y] of [[420, 1240], [716, 1330], [1180, 1390], [1532, 1240], [612, 1052], [770, 1112], [1090, 1030], [440, 800], [96, 780], [1160, 880], [560, 440], [960, 330], [1330, 380], [1480, 300], [180, 470], [880, 420], [1250, 1230], [700, 1440]]) if (frei(x, y, 14)) neu(y, giebel(B(x, y), -14, 0, 15, 11, 9, 15, "#D9C8A0", y < 560 ? "#8E8A80" : r.aus(dach), { schlot: false, tuer: false, loch: r() < 0.5, w: 1.5 }))
    for (const [x, y, s] of [[60, 1240, 3], [1560, 1210, 5], [1110, 960, 7], [520, 1090, 9], [450, 330, 11], [1440, 300, 13]]) if (frei(x, y, 14)) neu(y, block(B(x, y), -10, 0, 18, 36, 8, y < 560 ? "#A9A79A" : "#B9AE96", { zack: 8, saat: s, fen: [2, 4, "#5E625C"], w: 1.5 }))
    // Power line from the ironworks to the freight station
    const lm = [[1080, 930], [1120, 1010], [1150, 1080], [1206, 1180], [1226, 1290]], sp = lm.map(([x, y]) => [x, y - 44]); lm.forEach(([x, y]) => neu(y, B(x, y).striche([[[-7, 0], [-2, 44]], [[7, 0], [2, 44]], [[-6, 10], [4, 24]], [[6, 10], [-4, 24]], [[-14, 36], [14, 36]], [[-10, 43], [10, 43]]], 1.5))); for (let i = 0; i + 1 < sp.length; i++) for (const k of [-13, 13]) neu(lm[i + 1][1] - 1, L.kabel([sp[i][0] + k, sp[i][1] + 8], [sp[i + 1][0] + k, sp[i + 1][1] + 8], 7, 1, F.tinte, 0.7))
    // Ships and animals of the bay
    { const Q = B(120, 960); neu(960, Q.teil([[-26, 2, 1], [-20, -9], [18, -9], [28, 4, 1], [0, 0]], "#8E5A3C", { w: 1.8 }) + Q.strich([[0, 0], [0, 38]], 2.4) + Q.teil([[2, 36, 1], [18, 22], [20, 6, 1], [2, 5, 1]], F.papier, { w: 1.6 }) + Q.teil([[-2, 32, 1], [-14, 18], [-15, 7, 1], [-2, 6, 1]], "#E3D3A2", { w: 1.6 })) }
    { const Q = B(110, 1060); neu(1060, Q.teil([[-44, -4, 1], [-34, 12], [-20, 14], [-12, -2, 1]], "#6F8E88", { w: 1.8 }) + Q.teil([[-4, -3, 1], [4, 20], [20, 22], [30, -2, 1]], "#6F8E88", { w: 1.8 }) + Q.teil([[38, -2, 1], [46, 24], [60, 34], [72, 30], [74, 22], [62, 22], [56, 12], [56, -2, 1]], "#6F8E88", { w: 1.8 }) + Q.punkt(65, 28, 1.6) + Q.striche([[[-50, -5], [-8, -4]], [[-10, -5], [34, -4]], [[34, -4], [62, -4]]], 1.8, "#EAF2E2")) }
    // Bones and wreck in the salt flats
    { const Q = B(1500, 1096); neu(1096, Q.strich([[-34, 4], [0, 9], [34, 2]], 3.4) + Q.striche(reihe(6, i => [[-24 + i * 9, 6], [-27 + i * 9, 18 - Math.abs(i - 2)], [-20 + i * 9, 24 - Math.abs(i - 2) * 2]]), 3.4) + Q.striche(reihe(6, i => [[-24 + i * 9, 6], [-27 + i * 9, 18 - Math.abs(i - 2)], [-20 + i * 9, 24 - Math.abs(i - 2) * 2]]), 1.6, F.knochen) + Q.teil([[34, -2], [36, 10], [48, 12], [60, 4], [58, -3], [46, -5]], F.knochen, { w: 1.7 }) + Q.punkt(45, 6, 2)) }
    { const Q = B(1190, 1016); neu(1016, Q.teil([[-20, 0, 1], [-19, 7], [-10, 13], [4, 13], [10, 7], [20, 6], [21, 0, 1]], "#7F9A96", { w: 1.7 }) + Q.kreis(-11, 0, 3.6, F.stahldunkel, { w: 1.2 }) + Q.kreis(12, 0, 3.6, F.stahldunkel, { w: 1.2 })) }
    // Distant pylons
    for (const [x, y, h] of [[1500, 230, 118], [86, 330, 104]]) neu(y, L.pylon(M, x, y, h, { fern: 0.22, w: 1.5, saat: x, seile: false }))
    // Landmarks
    for (const [id, [x, y]] of ORTE) neu(y + 48, ORT[id](M, x, y))
    return teile.sort((a, b) => a[0] - b[0]).map(t => t[1]).join("")
}

// ---- Paper, frame, trimmings
function papier() {
    const p = [[-10, -10], [W + 10, -10], [W + 10, H + 10], [-10, H + 10]]; return voll(p, "#E9DDBA") + textur(p) + textur(p, "schmutz", 0.2)
}
function alter() {
    const o = [], r = zufall(17)
    // Folds: light and dark edge, rubbed off at the crossings
    for (const x of [405, 810, 1215]) o.push(linie(`M${x} 0L${x + 3} ${H}`, 2.4, "#FBF3DA", 0.6), linie(`M${x + 2.4} 0L${x + 5.4} ${H}`, 1.5, "#7A6644", 0.42)); for (const y of [500, 1000]) o.push(linie(`M0 ${y}L${W} ${y + 3}`, 2.4, "#FBF3DA", 0.6), linie(`M0 ${y + 2.4}L${W} ${y + 5.4}`, 1.5, "#7A6644", 0.42))
    for (const x of [405, 810, 1215]) for (const y of [500, 1000]) { const q = klecks(r, x + 3, y + 3, r.von(5, 9), r.von(4, 7), 0.3, 9, 1); o.push(voll(q, "#F3E8C8", 0.85), linie(eckig(q), 1, "#8E7A56", 0.6)) }
    // Adhesive tape over two tears
    for (const [x, y, dreh] of [[1216, 58, 82], [70, 1002, 4]]) { const B = blatt2(M, x, y, 1, { dreh, w: 1.4 }), p = [[-44, -13], [-40, -9], [-44, -4], [-40, 1], [-44, 6], [-41, 13], [42, 13], [45, 7], [41, 2], [45, -3], [41, -8], [44, -13]].map(q => B.P(...q)); o.push(voll(p, "#EAD9A0", 0.82), textur(p), linie(eckig(p), 1.4, "#7A6644", 0.8), B.striche([[[-30, 10], [-22, -10]], [[24, 10], [30, -8]]], 1, "#A98F54")) }
    // Coffee ring and stains at the edge
    o.push(linie(`M${1500} ${1382}a52 50 0 1 1 -30 48`, 6, "#8A6238", 0.32), linie(`M${1498} ${1386}a48 46 0 1 1 -30 44`, 1.6, "#6E4A28", 0.45)); for (const [x, y, s] of [[60, 690, 20], [1590, 560, 26], [470, 1470, 18]]) { const q = klecks(r, x, y, s, s * 0.8, 0.2, 12); o.push(voll(q, "#A9854E", 0.22), linie(eckig(q), 1.2, "#8A6238", 0.35)) }
    return o.join("")
}
function rahmen() {
    const o = [], a = 26, b = 44, rand = [voll([[0, 0], [W, 0], [W, a + 2], [0, a + 2]], "#E4D5AC"), voll([[0, H - a - 2], [W, H - a - 2], [W, H], [0, H]], "#E4D5AC"), voll([[0, 0], [a + 2, 0], [a + 2, H], [0, H]], "#E4D5AC"), voll([[W - a - 2, 0], [W, 0], [W, H], [W - a - 2, H]], "#E4D5AC")]
    o.push(...rand); for (const p of [[[0, 0], [W, 0], [W, a], [0, a]], [[0, H - a], [W, H - a], [W, H], [0, H]], [[0, a], [a, a], [a, H - a], [0, H - a]], [[W - a, a], [W, a], [W, H - a], [W - a, H - a]]]) o.push(textur(p), textur(p, "schmutz", 0.25))
    // Scale ticks: alternately light and dark
    const hell = [], dunkel = [], n = 27, m = 25, bw = (W - 2 * a) / n, bh = (H - 2 * a) / m, d = 10; for (let i = 0; i < n; i++) for (const y of [a, H - a - d]) (i % 2 ? dunkel : hell).push([[a + i * bw, y], [a + (i + 1) * bw, y], [a + (i + 1) * bw, y + d], [a + i * bw, y + d]]); for (let i = 0; i < m; i++) for (const x of [a, W - a - d]) (i % 2 ? dunkel : hell).push([[x, a + i * bh], [x + d, a + i * bh], [x + d, a + (i + 1) * bh], [x, a + (i + 1) * bh]])
    o.push(voll(hell, "#F3E8C8"), voll(dunkel, "#7A5A3C"), linie(hell.concat(dunkel).map(p => eckig(p)).join(""), 1.3)); const R = q => eckig([[q, q], [W - q, q], [W - q, H - q], [q, H - q]]); o.push(linie(R(a), 3), linie(R(a + d), 2.4), linie(R(b), 1.2, F.tinte, 0.8))
    for (const [x, y] of [[a, a], [W - a - 22, a], [a, H - a - 22], [W - a - 22, H - a - 22]]) { const q = [[x, y], [x + 22, y], [x + 22, y + 22], [x, y + 22]]; o.push(voll(q, "#C24A2E"), textur(q), umriss(q, 2.4), form(kreisPfad(x + 11, y + 11, 4.4), F.ockerhell), linie(kreisPfad(x + 11, y + 11, 4.4), 1.6)) }
    return o.join("")
}
// Compass rose. Centre (x, y), radius s
function windrose(x, y, s) {
    const o = [], Z = (g, r) => [x + Math.sin(g * Math.PI / 180) * r, y - Math.cos(g * Math.PI / 180) * r]
    o.push(form(kreisPfad(x, y, s * 0.8), "#EFE3BE", 0.92), linie(kreisPfad(x, y, s * 0.8), 2.2), linie(kreisPfad(x, y, s * 0.7), 1.1), linie(reihe(24, i => linienzug([Z(i * 15, s * 0.7), Z(i * 15, s * (i % 2 ? 0.75 : 0.8))])).join(""), 1.3))
    for (const [ver, l, b] of [[45, 0.62, 0.17], [0, 1, 0.2]]) for (let i = 0; i < 4; i++) { const g = ver + i * 90, sp = Z(g, s * l), li = Z(g - 45, s * b), re2 = Z(g + 45, s * b), rot = ver === 0 && i === 0; o.push(voll([[x, y], li, sp], rot ? "#D9502A" : ver ? "#C9B98C" : "#F6EED6"), voll([[x, y], re2, sp], rot ? "#8E2F1C" : ver ? "#7F8E8A" : "#5E6A66"), linie(eckig([[x, y], li, sp, re2]) + linienzug([[x, y], sp]), 1.7)) }
    const t = Z(0, s * 1.02), B = blatt2(M, t[0], t[1] - 13, 1, { w: 1.7 }); o.push(B.teil([[0, 13, 1], [9, -7, 1], [0, -2, 1], [-9, -7, 1]], "#D9502A"), form(kreisPfad(x, y, s * 0.08), F.ocker), linie(kreisPfad(x, y, s * 0.08), 1.7)); return o.join("")
}
function massstab(x, y) {
    const o = [], n = 5, b = 30; for (let i = 0; i < n; i++) { const p = [[x + i * b, y], [x + (i + 1) * b, y], [x + (i + 1) * b, y + 9], [x + i * b, y + 9]]; o.push(voll(p, i % 2 ? "#7A5A3C" : "#F6EED6"), linie(eckig(p), 1.6)) } o.push(linie(reihe(n + 1, i => linienzug([[x + i * b, y - (i % 5 ? 5 : 9)], [x + i * b, y]])).join(""), 1.6)); return o.join("")
}
// Margin drawings by earlier travellers: cross, squiggle, arrow
function notizen() {
    const o = [], stift = (d, w = 3) => linie(d, w, "#2F4F6A", 0.85)
    o.push(stift("M1534 1140l22 20M1556 1140l-22 20"), stift("M676 262l16 16M692 262l-16 16", 2.8), stift("M1246 1176c10 -12 30 -10 34 2s-14 18 -26 14s-14 -10 -8 -16", 2.6))
    return o.join("")
}

export const karte = () => [papier(), gelaende(), wasser(), asche(), wege(), fuellwerk(), reise(), windrose(116, 140, 62), massstab(1376, 1430), notizen(), alter(), rahmen()].join("")

const FEIN = `<filter id="fein" x="-1%" y="-1%" width="102%" height="102%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>`
const seite = (w, h, inhalt) => ruhig(svgBlatt(w, h, `<g filter="url(#fein)">${inhalt}</g>`, { saat: 5, tusche: false, defs: FEIN }))
if (process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1])) {
    const args = process.argv.slice(2), wert = n => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1] }, aus = join(MODUL, "art/karte.png")
    if (wert("--orte")) {
        const o = [voll([[0, 0], [1400, 0], [1400, 800], [0, 800]], "#D6C98F")]; ORTE.forEach(([id], i) => o.push(ORT[id](M, 140 + i % 5 * 280, (id === "nadel" ? 190 : 150) + Math.floor(i / 5) * 262)))
        rastern([{ svg: seite(1400, 800, o.join("")), png: wert("--orte"), w: 1400, h: 800, farben: 200 }])
    } else if (wert("--schilder")) {
        const b64 = (await import("node:fs")).readFileSync(aus).toString("base64"), br = { basis: 150, rosthain: 170, kraehenwald: 200, gleis7: 320, salz: 200, eisenmund: 330, halmen: 300, dornwall: 230, glasfelder: 240, graupass: 170, morgenrot: 270, tiefenruh: 260, nadel: 170, grauzone: 220 }
        const o = ORTE.map(([id, [x, y]]) => `<rect x="${x - 75}" y="${y - 75}" width="150" height="150" fill="none" stroke="#B8301F" stroke-width="2" stroke-dasharray="8 6"/><rect x="${x - br[id] / 2}" y="${y + 64}" width="${br[id]}" height="44" fill="#F1E7CE" stroke="#1C1815" stroke-width="3"/><rect x="${x - br[id] / 2 + 16}" y="${y + 82}" width="${br[id] - 32}" height="9" fill="#1C1815"/>${id === "basis" ? "" : `<circle cx="${x + 54}" cy="${y - 58}" r="30" fill="#F1E7CE" stroke="#1C1815" stroke-width="3"/>`}`)
        rastern([{ svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><image href="data:image/png;base64,${b64}" width="${W}" height="${H}"/>${o.join("")}</svg>`, png: wert("--schilder"), w: W, h: H, farben: 200, dither: 0 }])
    } else {
        // Check tap areas before drawing
        for (let i = 0; i < ORTE.length; i++) for (let j = i + 1; j < ORTE.length; j++) { const a = ORTE[i][1], b = ORTE[j][1], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < 190) throw new Error(`${ORTE[i][0]} and ${ORTE[j][0]} are only ${Math.round(d)} px apart`) }
        const ziel = wert("--probe") || aus, svg = seite(W, H, karte()); mkdirSync(dirname(ziel), { recursive: true })
        // On large sheets the browser occasionally leaves out an area: count black pixels and repeat
        for (let v = 0; v < 4; v++) { rastern([{ svg, png: ziel, w: W, h: H, farben: 96, dither: 0.3 }]); const b = pngLesen(ziel); let k = 0; for (let i = 0; i < W * H; i++) if (b.px[i * 4 + 3] < 250 || b.px[i * 4] + b.px[i * 4 + 1] + b.px[i * 4 + 2] < 24) k++; if (k < W * H * 0.004) break; console.log("Gap in the image, run " + (v + 2)) }
        packen(ziel)
        if (!wert("--probe")) writeFileSync(join(MODUL, "parts/kartenbild.mjs"), `// Generated by tools/oedland/karte.mjs. Centre of the landmarks on art/karte.png (1620 × 1500), touch area 150 × 150 around it\nexport const BASE_AT = [${BASE_AT.join(", ")}]\nexport const REGIONS_AT = {\n${Object.entries(REGIONS_AT).map(([k, v]) => `    ${k}: [${v.join(", ")}]`).join(",\n")}\n}\n`)
    }
}
void misch; void heller; void klemme; void re

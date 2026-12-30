// Layout of the Varland peninsula: coast, regions, routes, and the coloured paint ground of the map.
import { rauschen, kurve } from "../landmarken/plaettchen/grundlagen.mjs"
import { Pen } from "./landschaften-tusche.mjs"
import { S } from "./kampagne-karte-bild.mjs"
import { MISSIONS } from "../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs"

export const W = 1560, H = 1400, EDGE = 24

export const REGIONS = {
    grenzmark: { box: [60, 1040, 480, 320], color: "#D2D67F", dark: "#BCC568" },
    nebelwald: { box: [80, 680, 460, 330], color: "#A3BC66", dark: "#8CA955" },
    duenenmeer: { box: [580, 1060, 520, 300], color: "#FBD886", dark: "#F0C468" },
    werkstadt: { box: [600, 700, 460, 330], color: "#DED4BA", dark: "#CBBF9F" },
    hochalb: { box: [90, 300, 470, 350], color: "#CFD8B4", dark: "#B8C5A2" },
    altenstadt: { box: [1110, 760, 400, 380], color: "#EBC79A", dark: "#DAB082" },
    frostkap: { box: [300, 40, 620, 230], color: "#F6F8F4", dark: "#DCE9EC" },
    kesselberg: { box: [980, 320, 500, 400], color: "#CF9A80", dark: "#B7806A" }
}

// Where mission points lie it stays calm. After a change in missions.mjs, regenerate the map.
const ALL = MISSIONS.map(m => m.at)
export const free = (x, y, r) => ALL.every(p => Math.hypot(p[0] - x, p[1] - y) > r)
// Distance of a rectangle to the nearest mission point
export const room = (x0, y0, x1, y1) => Math.min(...ALL.map(p => Math.hypot(Math.max(x0 - p[0], 0, p[0] - x1), Math.max(y0 - p[1], 0, p[1] - y1))))

const pen = new Pen(W, H, 4711)
const rough = (pts, k, min, closed) => { const p = pen.fractal(closed ? pts.concat([pts[0]]) : pts, k, min); if (closed) p.pop(); return p }

export const COAST = rough([[-60, 1215], [30, 1190], [66, 1140], [58, 1086], [30, 1050], [54, 980], [78, 930], [44, 876], [38, 810], [76, 766], [72, 712], [42, 662], [52, 600], [82, 556], [66, 500], [44, 452], [78, 408], [62, 350],
    [98, 296], [150, 306], [196, 272], [244, 300], [294, 292], [272, 256], [226, 236], [252, 196], [292, 160], [254, 122], [282, 74], [340, 62], [372, 40], [424, 46], [446, 70], [450, 110], [470, 138], [488, 110], [492, 76], [512, 50], [568, 34], [612, 54], [650, 40],
    [692, 56], [700, 100], [718, 150], [738, 108], [746, 60], [790, 34], [850, 50], [916, 74], [928, 120], [962, 156], [926, 196], [950, 240], [1004, 250], [1034, 302], [1092, 312], [1150, 280], [1210, 292], [1290, 276], [1356, 316], [1430, 316], [1496, 366],
    [1512, 420], [1484, 468], [1494, 520], [1526, 566], [1514, 624], [1482, 672], [1512, 726], [1488, 770], [1516, 820], [1526, 880], [1494, 938], [1506, 990], [1526, 1036], [1494, 1096], [1436, 1112], [1392, 1160], [1330, 1140], [1270, 1158], [1232, 1192], [1176, 1178], [1122, 1210], [1110, 1256], [1148, 1296], [1132, 1346], [1096, 1376], [1110, 1470], [-60, 1470]], .13, 12, true)
export const LAKE = rough([[652, 398], [664, 352], [714, 326], [764, 346], [812, 318], [872, 340], [884, 386], [936, 408], [926, 462], [894, 500], [930, 546], [902, 598], [842, 594], [806, 634], [746, 642], [700, 610], [650, 622], [612, 574], [636, 520], [602, 470], [612, 424]], .12, 11, true)
export const ISLES = [[[96, 92], [136, 74], [176, 92], [170, 122], [122, 132]], [[196, 172], [222, 160], [238, 180], [214, 196]], [[1120, 120], [1172, 92], [1236, 104], [1254, 140], [1206, 166], [1146, 158]], [[1376, 200], [1410, 186], [1432, 208], [1400, 226]],
    [[1204, 1268], [1246, 1250], [1278, 1276], [1250, 1306], [1212, 1300]], [[1180, 1346], [1208, 1336], [1220, 1354], [1196, 1366]]].map(p => rough(p, .16, 9, true))

const soft = pts => kurve(pts, false, 9)
export const RIVERS = [
    [[430, 505], [476, 452], [520, 442], [566, 470], [612, 478]],
    [[1010, 470], [972, 498], [930, 504], [894, 500]],
    [[744, 632], [722, 672], [650, 700], [588, 716], [566, 780], [578, 850], [558, 920], [572, 990], [610, 1040], [700, 1046], [800, 1032], [900, 1046], [1000, 1034], [1082, 1048], [1100, 1110], [1112, 1170], [1140, 1212]],
    [[330, 830], [330, 900], [320, 960], [330, 1020], [210, 1036], [120, 1050], [36, 1070]]
].map(soft)
export const ROADS = [
    [[30, 1380], [84, 1330], [180, 1296], [214, 1200], [220, 1100], [230, 1020], [205, 940], [214, 850], [206, 760], [214, 668], [220, 560], [240, 420], [222, 330], [252, 282], [322, 244], [430, 236], [540, 236], [660, 240], [800, 240], [900, 224]],
    [[180, 1296], [300, 1284], [420, 1290], [540, 1230], [590, 1190], [712, 1186], [840, 1168], [970, 1210], [1060, 1250]],
    [[214, 850], [330, 810], [450, 830], [590, 830], [730, 780], [850, 830], [960, 830], [1080, 850], [1110, 900], [1240, 1030], [1360, 1000], [1370, 860], [1390, 742], [1384, 680]],
    [[1080, 850], [1070, 742], [1004, 684], [984, 590], [996, 440]]
].map(soft)
export const RAIL = soft([[560, 1420], [548, 1330], [556, 1240], [530, 1180], [546, 1090], [600, 1012], [720, 1010], [840, 1016], [970, 1010], [1070, 984], [1110, 1020], [1130, 1120], [1230, 1130], [1360, 1118], [1470, 1100]])
export const WALL = [[50, 664], [130, 655], [214, 664], [300, 656], [390, 668], [470, 662], [560, 676], [640, 680], [722, 676], [800, 668], [880, 682], [960, 712], [1040, 736], [1120, 744], [1210, 738], [1300, 748], [1390, 742], [1512, 748]]

const IDS = Object.keys(REGIONS)
const rgbOf = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
const fbm = (x, y, s) => rauschen(x, y, s) * .6 + rauschen(x * 2.1, y * 2.1, s + 1) * .28 + rauschen(x * 4.3, y * 4.3, s + 2) * .12

// Nearest region and distance to its ragged edge, negative = inside
export function regionAt(x, y) {
    const wx = x + rauschen(x / 95, y / 95, 5) * 46 + rauschen(x / 30, y / 30, 7) * 12, wy = y + rauschen(x / 95, y / 95, 6) * 46 + rauschen(x / 30, y / 30, 8) * 12
    let best = "", dist = 1e9
    for (const id of IDS) {
        const [bx, by, bw, bh] = REGIONS[id].box, r = Math.min(bw, bh) * .46
        const dx = Math.max(Math.abs(wx - bx - bw / 2) - bw / 2 + r, 0), dy = Math.max(Math.abs(wy - by - bh / 2) - bh / 2 + r, 0), d = Math.hypot(dx, dy) - r
        if (d < dist) { dist = d; best = id }
    }
    return { id: best, dist }
}

function fillMask(mask, poly, value) {
    const w = W * S, h = H * S
    for (let y = 0; y < h; y++) {
        const xs = [], v = (y + .5) / S
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const a = poly[i], b = poly[j]
            if ((a[1] > v) !== (b[1] > v)) xs.push(((b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) * S)
        }
        xs.sort((a, b) => a - b)
        for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i])); x < Math.min(w, xs[i + 1]); x++) mask[y * w + x] = value
    }
}
// Distance of every point to the nearest point of the other side, in map pixels
function distance(mask) {
    const w = W * S, h = H * S, d = new Float32Array(w * h).fill(1e6), D = 1.38
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (mask[i] !== mask[i + 1] || mask[i] !== mask[i + w] || mask[i] !== mask[i - 1] || mask[i] !== mask[i - w]) d[i] = 0 }
    for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + D, d[i - w + 1] + D) }
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + D, d[i + w - 1] + D) }
    for (let i = 0; i < d.length; i++) d[i] /= S
    return d
}

export function ground() {
    const w = W * S, h = H * S, mask = new Uint8Array(w * h)
    fillMask(mask, COAST, 1)
    fillMask(mask, LAKE, 0)
    for (const p of ISLES) fillMask(mask, p, 1)
    const dist = distance(mask), rgb = new Uint8Array(w * h * 3)
    const LAND = rgbOf("#EDE0AC"), LAND2 = rgbOf("#E0D296"), BEACH = rgbOf("#F6EAC0"), SEPIA = rgbOf("#7A5B34")
    const SEA = rgbOf("#9FD0D6"), SEA2 = rgbOf("#8CC2CC"), SHORE = rgbOf("#D6EDE6"), RING = rgbOf("#5F98A3")
    const tones = {}
    for (const id of IDS) tones[id] = [rgbOf(REGIONS[id].color), rgbOf(REGIONS[id].dark)]
    const mixTo = (c, t, k) => { for (let q = 0; q < 3; q++) c[q] += (t[q] - c[q]) * k }
    // Contour lines from a smooth noise field
    const level = new Int8Array(w)
    const above = new Int8Array(w), near = new Array(W).fill({ id: IDS[0], dist: 999 }), mottle = new Float32Array(W)
    for (let y = 0; y < h; y++) {
        let left = 0
        for (let x = 0; x < w; x++) {
            // Region and patches change slowly, one value per map pixel is enough
            const slow = (x >> 1)
            if (!(y & 1) && !(x & 1) && mask[y * w + x]) { near[slow] = regionAt(slow, y / S); mottle[slow] = fbm(slow / 46, y / S / 38, 51) }
            const i = y * w + x, X = x / S, Y = y / S, d = dist[i], c = [0, 0, 0]
            if (mask[i]) {
                const step = Math.floor((fbm(X / 170, Y / 150, 31) + 1) * 11)
                const r = near[slow], patch = mottle[slow]
                for (let q = 0; q < 3; q++) c[q] = LAND[q]
                if (patch > .12) mixTo(c, LAND2, .8)
                const steps = r.dist < 14 ? 1 : r.dist < 24 ? .55 : 0
                if (steps) mixTo(c, tones[r.id][patch > .1 || (r.dist > 8 && r.dist < 14) ? 1 : 0], steps)
                if (y && x && (step !== left || step !== above[x])) mixTo(c, SEPIA, step % 4 ? .13 : .24)
                if (d < 6) mixTo(c, BEACH, .75)
                left = step; level[x] = step
            } else {
                for (let q = 0; q < 3; q++) c[q] = SEA[q]
                if (fbm(X / 120, Y / 30, 71) > .1) mixTo(c, SEA2, .8)
                if (d < 9) mixTo(c, SHORE, .9); else if (d < 21) mixTo(c, SHORE, .5)
                const wob = d + rauschen(X / 18, Y / 18, 81) * 1.6
                if (Math.abs(wob - 10) < 1.1) mixTo(c, RING, .85)
                else if (Math.abs(wob - 21) < .95) mixTo(c, RING, .65)
                else if (Math.abs(wob - 35) < .85) mixTo(c, RING, .5)
                else if (Math.abs(wob - 53) < .75) mixTo(c, RING, .35)
                left = 0; level[x] = 0
            }
            const o = i * 3
            rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2]
        }
        above.set(level)
    }
    return { rgb, land: (x, y) => mask[Math.round(y * S) * w + Math.round(x * S)] === 1, depth: (x, y) => dist[Math.round(y * S) * w + Math.round(x * S)] }
}

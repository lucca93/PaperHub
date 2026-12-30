// Single motifs (hut, mill, ship ...). Origin always at the bottom centre, y upwards negative.
// They carry their own colours as defaults, the scenes pass paler or stronger ones.
import { polyD, smoothD } from "./landschaften-tusche.mjs"

const P = (d, fill, extra) => `<path d="${d}"${fill ? ` fill="${fill}"` : ""}${extra ? " " + extra : ""}/>`
const NO = 'stroke="none"'
const W = (pen, pts, fill, amp = 0.8, extra) => P(polyD(pen.wobble(pts, amp, pen.coarse || 22, true), true, 1), fill, extra)
const L = (pen, pts, extra, amp = 0.6) => P(polyD(pen.wobble(pts, amp, pen.coarse || 24), false, 1), "", extra)
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const C = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}"${fill ? ` fill="${fill}"` : ""}${extra ? " " + extra : ""}/>`

export function place(pen, fn, x, y, s, o = {}) {
    const w = (o.w || 3) / s
    return pen.group(x, pen.warp ? pen.warp(y) : y, s, `<g fill="none" stroke="${o.ink}" stroke-width="${w.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round">${fn(pen, o)}</g>`, o.flip)
}

export function chalet(pen, o) {
    const wood = o.wood || "#e2b98c", roof = o.roof || "#d99a7a", stone = o.stone || "#dde3e6", light = o.light || "#fff3cf"
    let s = W(pen, box(-46, -20, 92, 20), stone) + W(pen, [[-46, -20], [46, -20], [46, -46], [0, -74], [-46, -46]], wood)
    s += L(pen, [[-46, -46], [46, -46]]) + L(pen, [[-44, -30], [-20, -30]]) + L(pen, [[22, -30], [44, -30]]) + L(pen, [[-28, -54], [28, -54]]) + L(pen, [[-14, -63], [14, -63]])
    s += W(pen, [[-62, -40], [0, -84], [62, -40], [58, -33], [0, -74], [-58, -33]], roof)
    s += W(pen, [[26, -66], [26, -90], [37, -90], [37, -58]], stone) + L(pen, [[23, -90], [40, -90]])
    for (const x of [-34, 20]) s += P(`M${x} -43h14v11h-14zM${x + 7} -43v11`, light)
    s += P("M-7 -20v-18h14v18z", roof) + P("M-7 -62h14v10h-14zM0 -62v10", light)
    s += L(pen, [[-50, -24], [50, -24]]) + P("M-50 -24v-7M-38 -24v-7M-26 -24v-7M26 -24v-7M38 -24v-7M50 -24v-7M-50 -31h34M16 -31h34")
    s += P("M-38 -4h9M-18 -10h10M16 -5h11M32 -12h8M-30 -13h6")
    return s
}

export function gondola(pen, o) {
    const c = o.color || "#ef9a86"
    return P("M-9 -60l18 -3M0 -61l2 14 -4 6v8") + W(pen, [[-24, -33], [24, -33], [27, -20], [22, 0], [-22, 0], [-27, -20]], c) +
        P("M-20 -28h11v11h-13zM-5 -28h11v11h-11zM10 -28h10l2 11h-12z", o.light || "#f7fbfb") + P("M-25 -11h50")
}

export function mast(pen, o) {
    const h = o.h || 90
    let s = L(pen, [[-9, 0], [-3, -h]]) + L(pen, [[9, 0], [3, -h]]) + L(pen, [[-20, -h], [20, -h]]) + P(`M-20 ${-h}v5M20 ${-h}v5`)
    let y = 0, side = 1
    while (y < h - 10) { const a = 9 - 6 * y / h, b = 9 - 6 * (y + 14) / h; s += P(`M${(-a * side).toFixed(1)} ${-y}L${(b * side).toFixed(1)} ${-(y + 14)}`); y += 14; side = -side }
    return s
}

export function windmill(pen, o) {
    const wall = o.wall || "#f7efda", cap = o.cap || "#e2a184", sail = o.sail || "#fffaf0", a0 = o.turn || 22
    let s = W(pen, [[-27, 0], [-16, -92], [16, -92], [27, 0]], wall)
    s += P("M8 -88L15 -2 25 -2 15 -88z", o.shade || "#e5d3b0", NO)
    s += W(pen, [[-20, -90], [-17, -106], [0, -118], [17, -106], [20, -90]], cap)
    s += W(pen, [[-33, -34], [33, -34], [30, -28], [-30, -28]], cap) + P("M-32 -34v-9M-20 -34v-9M-8 -34v-9M8 -34v-9M20 -34v-9M32 -34v-9M-33 -43h66")
    s += P("M-7 0v-19q7 -8 14 0v19z", cap) + P("M-5 -76h10v13h-10zM0 -76v13M-5 -69h10", o.light || "#cfe4ea")
    s += P("M-21 -10h7M-18 -54h6M-13 -66h5M-4 -48h6M2 -84h5M-20 -20h5")
    let arms = ""
    for (let i = 0; i < 4; i++) {
        const l = 76
        let lat = `M4 -16h15v${-(l - 16)}h-15z`
        for (let k = 26; k < l; k += 10) lat += `M4 ${-k}h15`
        lat += `M11.500 -16v${-(l - 16)}`
        arms += `<g transform="translate(0 -98) rotate(${a0 + 90 * i})">${P(lat.replace("11.500", "11.5"), sail)}${P(`M0 0v${-l - 3}`, "", `stroke-width="${(1.7 * (o.w || 3) / (o.s || 1)).toFixed(1)}"`)}</g>`
    }
    return s + arms + C(0, -98, 5, cap)
}

export function church(pen, o) {
    const wall = o.wall || "#fbf5e6", roof = o.roof || "#d98f78"
    let s = W(pen, [[-8, 0], [-8, -36], [58, -36], [58, 0]], wall) + W(pen, [[-10, -34], [2, -58], [50, -58], [64, -34]], roof)
    s += W(pen, box(-32, -72, 28, 72), wall) + W(pen, [[-37, -70], [-18, -128], [1, -70]], roof) + P("M-18 -128v-16M-24 -138h12")
    s += C(-18, -58, 6, "#fff") + P("M-18 -62v4l3 2") + P("M-24 0v-16q6 -7 12 0v16z", roof)
    for (const x of [6, 22, 38]) s += P(`M${x} -10v-12q5 -6 10 0v12z`, o.light || "#cfe4ea")
    s += P("M8 -40h12M26 -46h14M14 -52h10M42 -40h10M-28 -34h8M-14 -42h6")
    return s
}

export function house(pen, o) {
    const w = o.hw || 56, h = o.hh || 32, wall = o.wall || "#f4a08c", roof = o.roof || "#93a7b4"
    let s = W(pen, [[-w / 2, 0], [-w / 2, -h], [-w / 2 + w * 0.2, -h - w * 0.34], [-w / 2 + w * 0.4, -h], [-w / 2 + w * 0.4, 0]], wall)
    s += W(pen, box(-w * 0.1, -h, w * 0.6, h), wall)
    s += W(pen, [[-w * 0.3, -h - w * 0.36], [w * 0.36, -h - w * 0.36], [w * 0.56, -h + 1], [-w * 0.08, -h + 1]], roof)
    s += P(`M${-w * 0.56} ${-h + 3}L${-w * 0.3} ${-h - w * 0.36}`)
    s += P(`M${-w * 0.36} ${-h * 0.75}h8v9h-8z`, "#fff") + P(`M0 ${-h * 0.72}h8v9h-8zM${w * 0.28} ${-h * 0.72}h8v9h-8z`, "#fff") + P(`M${w * 0.14} 0v${-h * 0.55}h8v${h * 0.55}z`, "#fff")
    s += W(pen, box(w * 0.12, -h - w * 0.36 - 9, 7, 14), "#fff")
    return s
}

export function balloon(pen, o) {
    const a = o.a || "#f3a48e", b = o.b || "#fff0c2", c = o.c || "#9fd0d6"
    let s = P("M0 -150C-42 -150 -60 -118 -58 -92C-55 -62 -26 -46 -14 -26L14 -26C26 -46 55 -62 58 -92C60 -118 42 -150 0 -150z", b)
    s += P("M0 -150C-42 -150 -60 -118 -58 -92C-55 -62 -26 -46 -14 -26L-9 -26C-20 -50 -38 -66 -38 -94C-38 -120 -24 -146 0 -150z", a)
    s += P("M0 -150C-14 -146 -18 -120 -18 -92C-18 -64 -8 -44 -4 -26L4 -26C8 -44 18 -64 18 -92C18 -120 14 -146 0 -150z", a)
    s += P("M0 -150C42 -150 60 -118 58 -92C55 -62 26 -46 14 -26L9 -26C20 -50 38 -66 38 -94C38 -120 24 -146 0 -150z", a)
    s += P("M-57 -98q57 22 115 0l-1 15q-57 23 -113 0z", c)
    s += P("M-14 -26L-9 -12M14 -26L9 -12M0 -26v14") + W(pen, [[-11, -12], [11, -12], [9, 3], [-9, 3]], o.basket || "#e0bd8c", 0.3) + P("M-10 -7h20M-9 -2h18M-4 -12v14M4 -12v14")
    s += P("M40 -128q12 14 12 32M34 -72q10 -6 16 -16M46 -114q5 10 5 20")
    return s
}

export function steamer(pen, o) {
    const hull = o.hull || "#6f9fb4", red = o.red || "#ee9580", white = o.white || "#fffdf6"
    let s = W(pen, [[-104, -30], [-92, -26], [84, -26], [112, -38], [94, 0], [-90, 0]], hull)
    s += P("M-97 -10L100 -12 94 0 -90 0z", red) + P("M-104 -30L-92 -26 84 -26 112 -38")
    s += W(pen, box(-78, -44, 138, 18), white) + W(pen, box(-62, -60, 104, 16), white) + W(pen, box(16, -76, 30, 16), white)
    s += W(pen, [[-26, -60], [-22, -94], [0, -94], [-2, -60]], red) + P("M-24 -78L-1 -78L-1.500 -70L-25 -70z".replace("1.500", "1.5"), white) + P("M-22 -94h22v7h-22.500z".replace("22.500", "22.5"), hull)
    for (let x = -70; x < 54; x += 14) s += C(x, -35, 3.4, hull)
    for (let x = -54; x < 10; x += 13) s += P(`M${x} -55h7v6h-7z`, hull)
    s += P("M19 -72h24v6h-24zM27 -72v6M35 -72v6", hull)
    s += P("M66 -26v-78M-86 -28v-66M66 -100L104 -36M66 -100L46 -76M-86 -92L-62 -60M-86 -92L-104 -32") + P("M-86 -94l-17 5 17 5z", red)
    for (const x of [-52, -30]) s += P(`M${x} -66q9 7 18 0v5h-18z`, white)
    return s
}

export function bear(pen, o) {
    const f = o.fur || "#fffdf4"
    return P("M-34 0C-37 -10 -39 -22 -33 -31C-26 -39 -8 -36 4 -37C14 -39 21 -45 29 -46C31 -50 35 -49 36 -46C43 -45 49 -39 52 -36C52 -32 46 -31 41 -31C35 -29 31 -24 28 -21L29 0L19 0L17 -13C10 -11 2 -11 -5 -12L-3 0L-13 0L-17 -11L-21 -10L-22 0z", f) + C(42, -39.5, 1.2, o.ink) + P("M-9 -31q-9 8 -8 18M12 -30q4 7 5 15M50 -37l3 1")
}

export function station(pen, o) {
    const a = o.a || "#f2a07f", b = o.b || "#fff6da"
    let s = ""
    for (const x of [-70, -46, -20, 6, 30, 58]) s += L(pen, [[x, 0], [x + 3, -18]])
    s += L(pen, [[-70, -4], [-43, -16]]) + L(pen, [[30, -2], [61, -16]])
    s += P("M-80 -18v-26q0 -8 9 -8h58q8 0 8 8v26z", a) + P("M4 -18v-20q0 -8 8 -8h50q9 0 9 8v20z", a) + W(pen, box(-5, -34, 9, 14), b)
    for (const x of [-70, -54, -38]) s += P(`M${x} -42h10v11h-10z`, b)
    for (const x of [16, 33, 50]) s += P(`M${x} -37h9v9h-9z`, b)
    s += P("M-22 -18v-22h11v22z", b) + P("M-80 -24h75M4 -23h67")
    s += P("M24 -46a17 17 0 0 1 34 0z", b) + P("M41 -63v17M29 -58q3 6 4 12M53 -58q-3 6 -4 12")
    s += L(pen, [[-60, -52], [-60, -108]]) + P("M-60 -106l-20 54M-60 -106l19 54M-66 -84h12M-69 -72h18") + P("M-60 -108l26 6 -26 8z", o.flag || "#f6cf6a")
    return s
}

export function camel(pen, o) {
    const f = o.fur || "#d9a97c"
    return P("M-24 0L-23 -21C-29 -24 -27 -34 -20 -35C-17 -46 -9 -47 -6 -36C-2 -34 0 -36 2 -39C6 -47 13 -44 14 -35C18 -30 21 -33 24 -44C25 -52 32 -54 39 -50C41 -47 37 -45 32 -45C30 -34 26 -25 19 -21L20 0L16 0L13 -18L11 0L7 0L6 -18C-2 -16 -10 -17 -15 -19L-14 0L-18 0L-19 -17L-20 0z", f) + (o.load ? P("M-7 -39L7 -40 9 -26 -6 -25z", o.load) : "")
}

export function ruin(pen, o) {
    const a = o.stone || "#f6dfb6", b = o.dark || "#e3bd8e"
    const col = (x, h, broken) => {
        let s = W(pen, box(x - 9, -h, 18, h), a, 0.6) + P(`M${x + 3} ${-h + 1}h5v${h - 2}h-5z`, b, NO) + W(pen, box(x - 13, -6, 26, 6), a, 0.4)
        s += P(`M${x - 4} ${-h + 5}v${h - 14}M${x + 1} ${-h + 9}v${h - 22}`)
        return s + (broken ? P(`M${x - 9} ${-h}l5 -7 6 4 4 -6 3 9z`, a) : W(pen, box(x - 13, -h - 7, 26, 7), a, 0.4))
    }
    let s = W(pen, box(-150, -4, 300, 8), b, 1.2)
    s += col(-130, 74) + col(-94, 74) + W(pen, [[-148, -81], [-76, -81], [-79, -94], [-90, -92], [-98, -97], [-148, -96]], a) + P("M-140 -88h20M-112 -89h14")
    s += col(-52, 48, true) + col(-14, 66, true)
    // Archway
    s += P("M28 -2V-62C28 -106 108 -106 108 -62V-2H88V-60C88 -80 48 -80 48 -60V-2z", a) + P("M96 -92Q108 -82 108 -62V-2H98V-60Q98 -78 90 -86z", b, NO)
    s += P("M28 -44h20M28 -22h20M88 -44h20M88 -22h20M31 -72l19 6M46 -90l10 13M68 -95v15M90 -90l-10 13M105 -72l-19 6")
    s += P("M36 -88L30 -108L52 -112L60 -104L82 -110L104 -106L102 -86", a) + P("M44 -103h14M74 -101h16")
    s += W(pen, [[122, -2], [120, -24], [132, -34], [144, -20], [150, -2]], a) + P("M-40 -2l10 -11 12 10M6 -2l7 -8 10 8", a)
    return s
}

export function chimney(pen, o) {
    const h = o.h || 200, a = o.brick || "#eab59c", b = o.band || "#fbf0dc"
    const x = t => 17 - 7 * t
    const ring = (t0, t1, f) => P(`M${-x(t0)} ${(-h * t0).toFixed(0)}L${-x(t1)} ${(-h * t1).toFixed(0)}H${x(t1)}L${x(t0)} ${(-h * t0).toFixed(0)}z`, f)
    let s = W(pen, [[-17, 0], [-10, -h], [10, -h], [17, 0]], a) + ring(0.72, 0.8, b) + ring(0.87, 0.94, b)
    s += P(`M4 ${-h + 3}L9 ${-h + 3}L16 -2H8z`, o.dark || "#d79478", NO + ' opacity=".6"') + W(pen, box(-13, -h - 6, 26, 7), b, 0.4)
    let d = ""
    for (let y = 14; y < h * 0.7; y += 17) d += `M${(-15 + pen.r(0, 12)).toFixed(0)} ${-y}h${pen.r(4, 9).toFixed(0)}`
    return s + P(d)
}

export function coolingTower(pen, o) {
    const a = o.a || "#e4e4dc", b = o.b || "#c4cdcf"
    let s = P("M-66 0C-50 -50 -44 -92 -50 -138H50C44 -92 50 -50 66 0z", a) + P("M22 -138H50C44 -92 50 -50 66 0H30C22 -46 18 -92 22 -138z", b, NO)
    s += `<ellipse cx="0" cy="-138" rx="50" ry="8" fill="${b}"/>` + P("M-66 0C-50 -50 -44 -92 -50 -138M66 0C50 -50 44 -92 50 -138")
    s += P("M-48 -112q48 8 96 0M-60 -18q60 9 120 0") + P("M-60 -6l9 -14 9 15 9 -14 9 15 10 -14 9 14 10 -14 9 14 9 -15 9 14 9 -14 9 13")
    s += P("M-34 -100q-2 30 -8 60M-18 -84q-1 16 -4 34M28 -100q1 24 6 54M38 -100q1 24 6 50M33 -76q1 16 4 34M12 -108q0 14 1 26")
    return s
}

export function sawHall(pen, o) {
    const n = o.bays || 4, bw = 56, h = o.h || 60, wall = o.wall || "#edbda2", roof = o.roof || "#b9ced0", light = o.light || "#fbf3d6"
    const w = n * bw, x0 = -w / 2
    let s = "", top = [[x0, 0]]
    for (let i = 0; i < n; i++) top.push([x0 + i * bw, -h - 32], [x0 + (i + 1) * bw, -h])
    top.push([x0 + w, 0])
    s += W(pen, top, wall)
    for (let i = 0; i < n; i++) {
        const x = x0 + i * bw
        s += P(`M${x} ${-h - 32}L${x + bw} ${-h}L${x + bw} ${-h + 6}L${x} ${-h - 24}z`, roof)
        s += P(`M${x + 9} ${-h + 16}h38v24h-38z`, light)
        const broken = pen.rand() < 0.5
        s += P(`M${x + 9} ${-h + 28}h38M${x + 21.5} ${-h + 16}v24M${x + 34} ${-h + 16}v24`) + (broken ? P(`M${x + 21.5} ${-h + 16}h12.5v12h-12.500z`.replace("12.500", "12.5"), o.hole || "#a9b4b4") : P(`M${x + 34} ${-h + 28}h13v12h-13z`, o.hole || "#a9b4b4"))
    }
    s += P(`M${x0 + 10} -8h12M${x0 + 40} -13h10M${x0 + 84} -7h12M${x0 + 120} -12h12M${x0 + w - 60} -7h12M${x0 + w - 30} -13h12`)
    return s
}

export function brickBlock(pen, o) {
    const w = o.bw || 90, h = o.h || 110, nx = o.nx || 4, ny = o.ny || 4, wall = o.wall || "#edbda2", light = o.light || "#fbf3d6"
    let s = o.jag ? W(pen, [[-w / 2, 0], [-w / 2, -h], [-w * 0.2, -h], [-w * 0.12, -h + 16], [w * 0.05, -h + 12], [w * 0.14, -h + 32], [w * 0.32, -h + 26], [w / 2, -h + 44], [w / 2, 0]], wall) : W(pen, box(-w / 2, -h, w, h), wall) + W(pen, box(-w / 2 - 4, -h - 6, w + 8, 8), o.roof || "#b9ced0", 0.4)
    s += P(`M${w / 2 - w * 0.16} ${-h + (o.jag ? 46 : 3)}H${w / 2 - 1}V-2H${w / 2 - w * 0.16}z`, o.dark || "#dca183", NO + ' opacity=".55"')
    let a = "", b = ""
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) {
        const x = -w / 2 + (i + 0.5) * w / nx - 5, y = -h + 14 + k * (h - 22) / ny
        if (o.jag && y < -h + 50 && i > 0) continue
        const d = `M${x.toFixed(0)} ${y.toFixed(0)}h10v13h-10z`
        if (pen.rand() < 0.4) b += d; else a += d
    }
    return s + (a ? P(a, light) : "") + (b ? P(b, o.hole || "#a9b4b4") : "")
}

export function towerCrane(pen, o) {
    const h = o.h || 230, c = o.color || "#f3c766"
    let s = "", d = ""
    s += P(`M-9 0V${-h}H9V0z`, o.fill || "#fbe5ab")
    for (let y = 0; y > -h + 8; y -= 18) d += `M-9 ${y}L9 ${y - 18}M9 ${y}L-9 ${y - 18}`
    s += P(d) + P(`M-70 ${-h}H190L176 ${-h - 11}H-62z`, c)
    d = `M-62 ${-h}`
    for (let x = -62; x < 180; x += 12) d += `l6 -11 6 11`
    s += P(d) + P(`M-9 ${-h - 11}L0 ${-h - 48}L9 ${-h - 11}`, c) + P(`M0 ${-h - 48}L-58 ${-h - 11}M0 ${-h - 48}L132 ${-h - 11}`)
    s += W(pen, box(-68, -h, 26, 22), o.weight || "#c3cccc") + W(pen, box(9, -h + 1, 19, 20), "#fff") + P(`M136 ${-h}v74q-7 7 0 12 7 -3 4 -9`)
    s += P(`M-18 0L-9 -16M18 0L9 -16M-20 0H20`)
    return s
}

export function waterTower(pen, o) {
    const c = o.color || "#a9cfcc"
    return P("M-30 0L-20 -84M30 0L20 -84M-10 0V-84M10 0V-84M-26 -30L23 -58M26 -30L-23 -58M-26 -30H26M-23 -58H23") + P("M-34 -86V-122H34V-86Q0 -72 -34 -86z", c) + P("M14 -122H34V-86Q24 -81 14 -80z", o.dark || "#86b4b3", NO) + P("M-39 -122L0 -146L39 -122z", o.roof || "#eab59c") + P("M-34 -104H34M-34 -86V-122M34 -86V-122M0 -146v-8")
}

export function gasometer(pen, o) {
    let s = P("M-70 0V-58Q0 -74 70 -58V0z", o.color || "#c9d8d6"), d = ""
    for (let i = 0; i <= 6; i++) { const x = -70 + i * 140 / 6, y = -120 - 8 * Math.sin(Math.PI * i / 6); d += `M${x.toFixed(0)} 0V${y.toFixed(0)}` }
    s += P(d) + P("M-70 -120Q0 -137 70 -120M-70 -90Q0 -106 70 -90M-70 -58Q0 -74 70 -58M-70 -28Q0 -42 70 -28")
    d = ""
    for (let i = 0; i < 6; i++) { const x = -70 + i * 140 / 6; d += `M${x.toFixed(0)} ${i % 2 ? -92 : -120}l23 ${i % 2 ? -32 : 26}` }
    return s + P(d)
}

export function lander(pen, o) {
    const gold = o.gold || "#f6cf74", white = o.white || "#fdfbf2", grey = o.grey || "#c3cbdb"
    let s = P("M-34 -34L-62 -4M-34 -22L-60 -5M34 -34L62 -4M34 -22L60 -5M-12 -22L-15 -4M12 -22L15 -4") + P("M-74 -3h24l-3 4h-18zM50 -3h24l-3 4h-18zM-24 -3h20l-3 4h-14zM6 -3h20l-3 4h-14z", grey)
    s += W(pen, [[-42, -40], [-30, -48], [30, -48], [42, -40], [42, -22], [32, -16], [-32, -16], [-42, -22]], gold)
    s += P("M-14 -47v31M14 -47v31M-42 -32h84M-36 -44l8 10 -9 10M-6 -46l9 12 -8 14M20 -46l7 12 -7 16") + P("M-9 -16L-13 -6H13L9 -16z", grey)
    s += W(pen, [[-26, -50], [-33, -66], [-26, -86], [-10, -96], [14, -96], [29, -84], [33, -64], [25, -50]], white) + P("M12 -95L28 -84L33 -64L25 -50H14z", grey, NO)
    s += P("M-24 -78l12 -7v13l-10 4zM2 -86l13 5 1 13 -14 -4z", o.glass || "#8fb2cf") + P("M-9 -50v-13h14v13z", grey) + C(-28, -60, 5, white) + C(24, -60, 5, white)
    s += P("M-4 -96v-14M20 -92L32 -110M22 -114q14 -2 18 12q-13 4 -18 -12zM-4 -110l-8 -5M-4 -110l8 -5M-20 -92l-10 -12") + P("M-37 -40L-58 -8M-40 -32h-6M-46 -24h-6M-51 -16h-6")
    return s
}

export function rover(pen, o) {
    const g = o.grey || "#c3cbdb"
    let s = C(-30, -10, 10, g) + C(26, -10, 10, g) + C(-30, -10, 3, "#fff") + C(26, -10, 3, "#fff") + P("M-42 -20H40L46 -28H-42z", o.gold || "#f6cf74")
    s += P("M-30 -28v-16h15v16zM-8 -28v-8h16M8 -36l6 -14M18 -28v-34M8 -72q12 12 24 0q-12 -9 -24 0zM20 -66l1 -14M-36 -28v-10h-8", "#fff")
    return s
}

export function windPump(pen, o) {
    let s = P("M-15 0L-4 -92M15 0L4 -92M-12 -24H12M-9 -48H9M-12 -24L9 -48M12 -24L-9 -48M-9 -48L5 -76M9 -48L-5 -76"), d = ""
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, c = Math.cos(a), n = Math.sin(a); d += `M${(c * 5).toFixed(1)} ${(-96 + n * 5).toFixed(1)}L${(c * 21 - n * 5).toFixed(1)} ${(-96 + n * 21 + c * 5).toFixed(1)}L${(c * 21 + n * 5).toFixed(1)} ${(-96 + n * 21 - c * 5).toFixed(1)}z` }
    return s + P("M6 -98L34 -106V-88z", o.color || "#f3b48e") + P(d, "#fffaf0") + C(0, -96, 4, "#fff")
}

export function sheep(pen, o) {
    return P("M-5 0v-6M5 0v-6M-3 0v-5M7 0v-5") + P("M-9 -6q-4 -5 1 -8q3 -5 8 -3q6 -3 8 2q5 3 1 8q-8 3 -18 1z", "#fffdf6") + P("M9 -13l6 1 -1 5 -5 -1z", o.ink)
}

export function ibex(pen, o) {
    const f = o.fur || "#c8a98c"
    return P("M-22 0L-20 -16C-24 -24 -20 -31 -10 -31L8 -31C12 -32 14 -38 17 -44L26 -44L32 -38L30 -35L24 -35L20 -20L22 0L17 0L15 -16L12 -14L13 0L8 0L7 -14L-9 -14L-12 0L-17 0L-15 -13L-18 0z", f) + P("M19 -44C17 -58 8 -66 -4 -64C4 -61 10 -54 14 -43M23 -44C22 -60 14 -70 2 -71")
}

export { P, W, L, C, box, NO, smoothD }

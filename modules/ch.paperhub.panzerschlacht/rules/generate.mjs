// IRON WALL: generates the landscapes.
//
//   generate(landId, seed) -> { land, columns, hazard, starts: [x0, x1], decor }
//     land     ID of the actual country ("zufall" is already resolved by then)
//     columns  finished, settled columns: createTerrain(columns, land).settle() changes nothing more
//     hazard   null or { kind, level, damage }
//     decor    [{ kind, x, y, scale }], y = ground height at position x at generation
//
// Same seed, same result. Every landscape is created in three steps: contour line (top),
// layers (raise), then caves, buildings and bridges. Finally the terrain settles as in the
// game, and only then are start positions and decoration determined.

import { hash, random, wave } from "./det.mjs"
import { DECOR, landFor, LANDS, MORE_LANDS } from "./lands.mjs"
import { AIR, BEDROCK_MIN, BEDROCK, columnAt, createTerrain, CW, H, ICE, MASONRY, N, paint, ROCK, SOIL, STEEL, validColumns, W } from "./terrain.mjs"

const ATTEMPTS = 12;
const PAD = 44;             // half width of the level area around a start position
const SKY = 150;
const ROOM = 10;
const FRAGILE = 8;          // this many columns may give way on the first settling
const SHIFT = 24;           // how far the start position may deviate from the planned one
const START_MIN = 91;

// Distance of the left start position from the edge, the right one is mirrored. Widely spread so that no
// memorised setting fits: depending on the round the tanks stand roughly 400 to 890 apart.
const START_SPAN = Object.freeze({
    alpen: [97, 341], arktis: [97, 331], wueste: [97, 331], stadt: [97, 331],
    huegel: [97, 331], vulkan: [97, 311], fjord: [97, 331], mond: [97, 341],
    wald: [97, 331], ruinen: [97, 331]
});

// --- Helpers -----------------------------------------------------------------

function clamp(value, low, high) {
    return value < low ? low : value > high ? high : value;
}

function smooth(t) {
    const s = clamp(t, 0, 1);
    return s * s * (3 - 2 * s);
}

function mix(a, b, t) {
    return a + (b - a) * t;
}

// 1 in the middle, softly to 0 at the distance width.
function bump(x, center, width) {
    return smooth(1 - Math.abs(x - center) / width);
}

function centerOf(i) {
    return CW * i + 1;
}

// Workbench for a landscape.
function bench(seed, variant, span) {
    const r = random(seed);
    const g = { r: r, seed: seed, variant: variant, top: [], columns: [], level: H, extra: [], blocked: [] };
    let layer = 0;

    // Own noise per call of field(): rough(x) in -1 .. 1, scale = length of a hump.
    g.field = scale => {
        const own = wave(hash(seed, ++layer, 3)), half = wave(hash(seed, layer, 4));
        return x => (own(x / scale) * 2 + half(x * 2.3 / scale)) / 3;
    };

    g.starts = [r.int((span[0] - 1) / 2, (span[1] - 1) / 2) * 2 + 1, 0];
    g.starts[1] = clamp(W - g.starts[0] + 2 * r.int(-14, 14), W - span[1], W - START_MIN);

    g.shape = line => {
        for (let i = 0; i < N; ++i) g.top[i] = line(centerOf(i));
    };

    // Pulls the contour line between from and to to y, with a soft transition fade.
    g.flatten = (from, to, y, fade) => {
        for (let i = 0; i < N; ++i) {
            const x = centerOf(i), away = Math.max(from - x, x - to, 0);
            if (away < fade) g.top[i] = mix(y, g.top[i], smooth(away / fade));
        }
    };

    g.pads = (y0, y1, fade) => {
        g.flatten(g.starts[0] - PAD - 4, g.starts[0] + PAD + 4, y0, fade);
        g.flatten(g.starts[1] - PAD - 4, g.starts[1] + PAD + 4, y1, fade);
    };

    // Earth down to the bedrock, the contour line becomes integral.
    g.raise = material => {
        const bed = g.field(90);
        for (let i = 0; i < N; ++i) {
            const floor = H - BEDROCK_MIN - Math.round(7 + 7 * bed(centerOf(i)));
            g.top[i] = Math.round(clamp(g.top[i], 40, floor - 6));
            g.columns[i] = [[g.top[i], floor, material], [floor, H, BEDROCK]];
        }
    };

    // Everything below the line becomes material, but is never covered thinner than cover.
    g.below = (line, cover, material) => {
        for (let i = 0; i < N; ++i) {
            const x = centerOf(i);
            over(g.columns[i], Math.max(line(x, g.top[i]), g.top[i] + cover), H, material);
        }
    };

    // Band or lenses: where thickness(x) falls below 5, the layer is skipped.
    g.seam = (line, thickness, cover, material) => {
        for (let i = 0; i < N; ++i) {
            const x = centerOf(i), y = line(x), thick = thickness(x) * smooth((y - g.top[i] - cover) / 24);
            if (thick >= 4) over(g.columns[i], y, y + thick, material);
        }
    };

    // Cave with a flatter floor. shell > 0 lines it with material so that soft ground holds.
    g.cave = (cx, cy, a, b, shell, material) => {
        const edge = g.field(26);
        for (let i = columnAt(cx - a - shell); i <= columnAt(cx + a + shell); ++i) {
            const x = centerOf(i), wide = (x - cx) / (a + shell);
            if (shell > 0 && wide > -1 && wide < 1) {
                const arc = Math.sqrt(1 - wide * wide), rough = 1 + 0.2 * edge(x + 500);
                over(g.columns[i], cy - (b + shell) * arc * rough, cy + (b * 0.7 + shell * 0.6) * arc, material);
            }
        }
        for (let i = columnAt(cx - a); i <= columnAt(cx + a); ++i) {
            const x = centerOf(i), rel = (x - cx) / a;
            if (rel <= -1 || rel >= 1) continue;
            const arc = Math.sqrt(1 - rel * rel), rough = 1 + 0.22 * edge(x);
            paint(g.columns[i], cy - b * arc * rough, cy + b * 0.7 * Math.min(1, arc * 1.5), AIR);
        }
    };

    // Centre of the first column from cx in direction side whose terrain lies deeper than y.
    g.flank = (cx, y, side) => {
        let i = columnAt(cx);
        while (i > 0 && i < N - 1 && g.top[i] < y) i += side;
        return centerOf(i);
    };

    // Tunnel at height y leading from the flank on side side into the mountain around cx, with a level
    // floor and a short ramp in front. The ceiling only hangs at the inner end, hence length stays below 100.
    g.adit = (cx, y, side, length, radius, shell, material) => {
        const mouth = columnAt(g.flank(cx, y - radius * 0.4, side)), edge = g.field(30);
        for (let pass = shell > 0 ? 0 : 1; pass < 2; ++pass) {
            const extra = pass === 0 ? shell : 0;
            for (let n = pass === 0 ? 0 : -24; n * CW <= length + extra; ++n) {
                const at = mouth - side * n;
                if (at < 0 || at >= N) continue;
                const t = clamp(n * CW / (length + extra), 0, 1), arc = Math.sqrt(1 - t * t * t * t);
                const roof = y - (radius * (1 + 0.2 * edge(centerOf(at))) + extra) * arc;
                const floor = y + radius * 0.7 * Math.min(1, arc * 1.6) + (n < 0 ? n : 0);
                if (pass === 0) over(g.columns[at], roof, floor + shell * 0.6, material);
                else paint(g.columns[at], roof, floor, AIR);
            }
        }
    };

    // Free shape: halfWidth(y) around the axis axis(y), conceived row by row, painted column by column.
    g.figure = (axis, halfWidth, y0, y1, material) => {
        const runs = {};
        for (let y = Math.round(y0); y < y1; y += 2) {
            const middle = axis(y), half = halfWidth(y);
            if (half < 1) continue;
            const from = Math.ceil((middle - half - 1) / CW), to = Math.floor((middle + half - 1) / CW);
            for (let i = Math.max(0, from); i <= Math.min(N - 1, to); ++i) {
                const list = runs[i] || (runs[i] = []);
                const last = list[list.length - 1];
                if (last && last[1] === y) last[1] = y + 2;
                else list.push([y, y + 2]);
            }
        }
        for (const key in runs) for (let n = 0; n < runs[key].length; ++n) paint(g.columns[key], runs[key][n][0], runs[key][n][1], material);
    };

    // Rock spur that juts out of the slope at x in direction side and tapers.
    g.ledge = (x, y, length, thick, side, material) => {
        const edge = g.field(18);
        for (let i = 0; i < length / CW; ++i) {
            const at = columnAt(x + side * i * CW), t = i * CW / length;
            const lower = thick * (1 - t * t) + 3 + 3 * edge(centerOf(at));
            paint(g.columns[at], y + 7 * t * t + 2 * edge(centerOf(at) + 300), y + 4 + lower, material);
        }
    };

    g.block = (from, to) => g.blocked.push([from, to]);
    return g;
}

// Like paint(), but only where there is already something: layers do not grow into the air.
function over(column, top, bottom, material) {
    const runs = [];
    for (let k = 0; k < column.length - 1; ++k) {
        const a = Math.max(column[k][0], top), b = Math.min(column[k][1], bottom);
        if (a < b) runs.push([a, b]);
    }
    for (let n = 0; n < runs.length; ++n) paint(column, runs[n][0], runs[n][1], material);
}

// --- Structures --------------------------------------------------------------

// House with rows of windows. crown(t) shortens the roof (0 .. 1 of the width) for ruins.
function house(g, x0, width, floors, y, storey, crown) {
    const a = columnAt(x0), count = Math.round(width / CW), bays = Math.max(1, Math.round((count - 4) / 9));
    for (let c = 0; c < count; ++c) {
        const column = g.columns[a + c], place = (c - 2) / (count - 4) * bays;
        const part = place - Math.floor(place), roof = y - floors * storey - 6 + Math.round(crown(c / (count - 1)));
        paint(column, 0, y, AIR);
        paint(column, roof, y + 14, MASONRY);
        const glazed = c > 2 && c < count - 3 && part > 0.27 && part < 0.76;
        for (let f = 0; glazed && f < floors; ++f) {
            const sill = y - f * storey - (f === 0 ? 0 : 9), head = y - f * storey - storey + 7;
            // A window without a lintel above it would just be a jag in the roof.
            if (head > roof + 5) paint(column, head, f === 0 && Math.floor(place) % 2 === 1 ? sill - 9 : sill, AIR);
        }
    }
    g.block(x0 - 8, x0 + width + 8);
}

// Shell construction: floor slabs on columns, between them open storeys that a shell flies into.
function frame(g, x0, width, floors, y, storey) {
    const a = columnAt(x0), count = Math.round(width / CW), bays = Math.max(1, Math.round(count / 17));
    const broken = g.r.int(1, bays), side = g.r.chance(0.5);
    for (let c = 0; c < count; ++c) {
        const column = g.columns[a + c], raw = Math.floor(c / count * bays), bay = side ? raw : bays - 1 - raw;
        const levels = bay >= broken ? Math.max(1, floors - 1 - (bay - broken)) : floors;
        const at = c / (count - 1) * bays, near = Math.abs(at - Math.round(at)) * count / bays;
        paint(column, 0, y, AIR);
        paint(column, y - 1, y + 14, MASONRY);
        for (let f = 1; f <= levels; ++f) paint(column, y - f * storey, y - f * storey + 6, MASONRY);
        if (near < 2.5) paint(column, y - levels * storey - (levels < floors ? 9 : 0), y, MASONRY);
    }
    g.block(x0 - 8, x0 + width + 8);
}

function chimney(g, x, y, height) {
    g.figure(() => x, at => mix(6, 10, (at - y + height) / height) + (at < y - height + 6 ? 3 : 0), y - height, y + 14, MASONRY);
    g.block(x - 18, x + 18);
}

// Sawtooth-roof hall with gates.
function hall(g, x0, width, y) {
    const a = columnAt(x0), count = Math.round(width / CW), teeth = Math.round(width / 34), flip = g.r.chance(0.5);
    for (let c = 0; c < count; ++c) {
        const column = g.columns[a + c], t = c / count * teeth, saw = flip ? 1 - (t - Math.floor(t)) : t - Math.floor(t);
        paint(column, 0, y, AIR);
        paint(column, y - 46 - 18 * saw, y + 14, MASONRY);
        const part = t - Math.floor(t);
        if (c > 3 && c < count - 4 && part > 0.22 && part < 0.78) paint(column, y - 32, y - (Math.floor(t) % 2 === 0 ? 0 : 14), AIR);
    }
    g.block(x0 - 8, x0 + width + 8);
}

function waterTower(g, x, y) {
    const lift = g.r.int(48, 66);
    g.figure(() => x, at => at < y - lift - 26 ? (at - y + lift + 40) * 1.7 : 23, y - lift - 38, y - lift, STEEL);
    for (let leg = -1; leg <= 1; ++leg) {
        g.figure(at => x + leg * mix(16, 22, (at - y + lift) / lift), () => 2.4, y - lift, y + 12, STEEL);
    }
    g.figure(() => x, () => 20, y - Math.round(lift / 2) - 2, y - Math.round(lift / 2) + 2, STEEL);
    g.block(x - 32, x + 32);
}

function cottage(g, x0, width, y) {
    const a = columnAt(x0), count = Math.round(width / CW);
    for (let c = -2; c < count + 2; ++c) {
        const column = g.columns[a + c], t = Math.abs((c + 0.5) / count - 0.5) * 2;
        paint(column, 0, y, AIR);
        const ridge = y - 24 - 30 * (1 - t);
        if (c < 0 || c >= count) {
            paint(column, y - 25, y - 20, MASONRY);
            continue;
        }
        paint(column, ridge, y + 12, MASONRY);
        const place = c / count;
        if (place > 0.16 && place < 0.32 || place > 0.7 && place < 0.86) paint(column, y - 19, y - 9, AIR);
        if (place > 0.45 && place < 0.57) paint(column, y - 20, y, AIR);
    }
    g.block(x0 - 12, x0 + width + 12);
}

function mill(g, x, y) {
    const height = g.r.int(64, 76);
    g.figure(() => x, at => {
        const up = y - at;
        if (up > height) return 13 * Math.sqrt(Math.max(0, 1 - (up - height) * (up - height) / 196));
        return up > height - 5 ? 14 : mix(17, 11, up / height);
    }, y - height - 14, y + 12, MASONRY);
    g.figure(() => x, () => 4, y - 19, y, AIR);
    g.figure(() => x, () => 3, y - 46, y - 36, AIR);
    g.block(x - 28, x + 28);
    g.extra.push({ kind: "fluegel", x: x });
}

// Steel bridge from x0 to x1 (abutments included). piers = fractions of the length with a pier.
function bridge(g, x0, x1, y0, y1, style, piers, material) {
    const a = columnAt(x0), b = columnAt(x1), last = b - a, rest = 9;
    const deck = c => Math.round(mix(y0, y1, c / last));
    const inner = last - 2 * rest;
    for (let p = 0; p < piers.length; ++p) {
        const middle = rest + piers[p] * inner;
        for (let c = Math.round(middle) - 4; c <= Math.round(middle) + 4; ++c) {
            const column = g.columns[a + c], y = deck(c), wide = Math.abs(c - middle) <= 2.6;
            paint(column, y + 6, wide ? footing(column, y + 8) + 4 : y + 13, material);
        }
    }
    for (let c = 0; c <= last; ++c) {
        const column = g.columns[a + c], y = deck(c), t = (c - rest) / inner;
        paint(column, y, y + 8, STEEL);
        if (t < 0 || t > 1) continue;
        const post = (c - rest) % 9 <= 1;
        if (style === "bogen") {
            const rise = 4 * t * (1 - t) * Math.min(64, inner * 0.55);
            if (rise < 7) paint(column, y - rise, y, STEEL);
            else paint(column, y - rise, post ? y : y - rise + 5, STEEL);
        } else if (style === "fachwerk") {
            const cell = (c - rest) / 13, part = cell - Math.floor(cell);
            const slant = Math.floor(cell) % 2 === 0 ? 1 - part : part;
            if (t > 0.04 && t < 0.96) paint(column, y - 30, y - 26, STEEL);
            paint(column, y - 28 * slant - 3, y - 28 * slant + 3, STEEL);
        } else {
            const tower = 0.2, high = 62, away = Math.min(Math.abs(t - tower), Math.abs(t - 1 + tower));
            const sag = t < tower ? t / tower : t > 1 - tower ? (1 - t) / tower : -1;
            const middle = (t - 0.5) / (0.5 - tower);
            const rope = sag >= 0 ? 4 + (high - 8) * sag * (0.35 + 0.65 * sag) : 12 + (high - 16) * middle * middle;
            if (away * inner < 2.6) paint(column, y - high, y, STEEL);
            else paint(column, y - rope, (c - rest) % 8 === 0 ? y : y - rope + 4, STEEL);
        }
    }
    g.block(x0 - 6, x1 + 6);
}

function footing(column, from) {
    for (let k = 0; k < column.length; ++k) if (column[k][0] >= from) return column[k][0];
    return H;
}

// --- Landscapes ----------------------------------------------------------------
//
// Every country knows three layouts (g.variant 0 .. 2), so that two games in the same country look
// different and play differently.

// Raises the edges of the world, this frames the picture and keeps tanks in the field.
function rim(x, width, height) {
    return height * (smooth((width - x) / (width + 24)) + smooth((x - W + width) / (width + 24)));
}

function alpen(g) {
    const r = g.r, rough = g.field(46), jag = g.field(15), roll = g.field(150);
    const y0 = r.range(332, 376), y1 = clamp(y0 + r.range(-45, 45), 326, 382);
    const c = 540 + r.range(-55, 55), ridge = g.variant === 2, wide = r.range(84, 118), crest = r.range(150, 195);
    const tilt = r.range(-0.22, 0.22), apart = r.range(84, 106);
    let peaks;
    if (g.variant === 0) {
        peaks = [[c, r.range(86, 122), 1.75, 1.6]];
        if (r.chance(0.8)) peaks.push([c - r.range(92, 140), r.range(190, 262), 1.35, 2.1]);
        if (r.chance(0.8)) peaks.push([c + r.range(92, 140), r.range(190, 262), 2.1, 1.35]);
    } else if (g.variant === 1) {
        peaks = [[c - apart, r.range(105, 165), 1.8, 1.9], [c + apart, r.range(105, 165), 1.9, 1.8]];
    } else peaks = [[c - wide * r.range(1.1, 1.4), r.range(235, 285), 1.4, 1.8], [c + wide * r.range(1.1, 1.4), r.range(235, 285), 1.8, 1.4]];
    g.shape(x => {
        let y = mix(y0, y1, smooth((x - 300) / 480)) + 14 * roll(x) - rim(x, 68, 74);
        for (let p = 0; p < peaks.length; ++p) {
            const d = x - peaks[p][0], away = Math.abs(d), slope = d < 0 ? peaks[p][2] : peaks[p][3];
            // At the bottom the mountain tapers off more gently.
            const line = peaks[p][1] + away * slope - Math.max(0, away - 85) * slope * 0.35;
            y = Math.min(y, line + 15 * rough(x) + 7 * jag(x));
        }
        if (ridge) {
            const out = Math.max(0, Math.abs(x - c) - wide);
            y = Math.min(y, crest + tilt * (x - c) + out * 3.1 + 17 * rough(x + 200) + 9 * jag(x));
        }
        return y;
    });
    g.pads(y0, y1, 60);
    g.raise(SOIL);
    const crust = g.field(38), vein = g.field(120), veinDepth = g.field(55);
    g.below((x, top) => top + 5 + 34 * smooth((top - 270) / 70) + 10 * crust(x), 3, ROCK);
    g.seam(x => 414 + 26 * vein(x), x => 13 + 12 * veinDepth(x), 60, SOIL);

    // Caverns in the rock, plus tunnels as shelter.
    const deep = r.range(312, 330), way = r.chance(0.5) ? 1 : -1;
    if (g.variant === 1) {
        // Rock bridge between the summits.
        const y = r.range(208, 236), under = g.field(22);
        for (let i = columnAt(c - apart); i <= columnAt(c + apart); ++i) {
            const x = centerOf(i), t = Math.abs(x - c) / apart;
            if (g.top[i] > y) paint(g.columns[i], y + 3 * jag(x), y + 17 + 16 * t * t + 5 * under(x), ROCK);
        }
        g.cave(c - way * (apart + r.range(8, 22)), deep, r.range(38, 48), 27, 0, ROCK);
    } else if (ridge) {
        g.cave(c - wide * 0.45, deep - r.range(0, 60), r.range(34, 44), 29, 0, ROCK);
        g.cave(c + wide * 0.45, deep - r.range(0, 60), r.range(34, 44), 29, 0, ROCK);
    } else if (r.chance(0.75)) g.cave(c + r.range(-20, 20), deep, r.range(48, 66), r.range(28, 36), 0, ROCK);
    g.adit(c, r.range(306, 322), way, r.range(66, 88), 31, 0, ROCK);
    if (r.chance(0.45)) g.adit(c, r.range(300, 318), -way, r.range(52, 72), 29, 0, ROCK);

    // Overhangs: rock spurs at various heights, sometimes a notch below.
    for (let side = -1; side <= 1; side += 2) {
        const heights = ridge ? [crest + 14, crest + 74] : [r.range(180, 210), r.range(238, 262)];
        for (let n = 0; n < 2; ++n) {
            if (!r.chance(n === 0 ? 0.85 : 0.6)) continue;
            const from = ridge ? c + side * wide * 0.7 : peaks[g.variant === 1 && side > 0 ? 1 : 0][0];
            const x = g.flank(from, heights[n], side);
            if (n === 0 && r.chance(0.6)) g.cave(x + side * 10, heights[n] + 28, 36, 18, 0, ROCK);
            g.ledge(x - side * 8, heights[n], r.range(42, 66), r.range(13, 18), side, ROCK);
        }
    }
}

function arktis(g) {
    const r = g.r, roll = g.field(170), rough = g.field(40), jag = g.field(14);
    const y0 = r.range(310, 352), y1 = clamp(y0 + r.range(-50, 50), 304, 362);
    const c = 540 + r.range(-50, 50), half = r.range(56, 70), crest = r.range(180, 222);
    const left = r.range(100, 150), right = r.range(100, 150), tilt = r.range(-0.16, 0.16);
    g.shape(x => {
        let y = mix(y0, y1, smooth((x - 260) / 560)) + 18 * roll(x) - rim(x, 60, 58);
        if (g.variant === 0) {
            // Crevasse between two humps.
            y -= 64 * bump(x, c - half - 40, 130) + 64 * bump(x, c + half + 40, 130);
            y = mix(452 + 8 * jag(x), y, smooth((Math.abs(x - c) + 8 * rough(x) - half + 14) / 22));
        } else if (g.variant === 1) {
            // Glacier tongue with steep break-off edges.
            const d = Math.abs(x - c) + 10 * rough(x), edge = x < c ? left : right;
            y = mix(crest + 13 * rough(x) + tilt * (x - c), y, smooth((d - edge) / 26));
        } else y -= 52 * bump(x, c, 270) + 12 * rough(x) * bump(x, c, 300);
        return y + 2 * jag(x);
    });
    g.pads(y0, y1, 56);
    g.raise(ICE);
    const snow = g.field(60), deep = g.field(110), bed = g.field(80);
    g.below(x => 402 + 22 * bed(x), 30, ROCK);
    g.seam(x => 366 + 16 * deep(x + 400), x => 11 + 13 * snow(x + 900), 36, SOIL);
    for (let i = 0; i < N; ++i) {
        const steep = Math.abs(g.top[Math.min(N - 1, i + 3)] - g.top[Math.max(0, i - 3)]);
        if (steep < 14) over(g.columns[i], g.top[i], g.top[i] + 11 + 6 * snow(centerOf(i)), SOIL);
    }

    if (g.variant === 0) {
        // Ice bridge over the crevasse, slightly arched, thinnest in the middle.
        const from = c - half - 22, to = c + half + 22, a = g.top[columnAt(from)], b = g.top[columnAt(to)], under = g.field(24);
        for (let i = columnAt(from); i <= columnAt(to); ++i) {
            const t = (centerOf(i) - from) / (to - from), arch = 4 * t * (1 - t), y = mix(a, b, t) - 16 * arch;
            paint(g.columns[i], y + 7, y + 42 - 20 * arch + 7 * under(centerOf(i)), ICE);
            paint(g.columns[i], y, y + 7, SOIL);
        }
        g.block(from, to);
        for (let side = -1; side <= 1; side += 2) {
            const x = c + side * (half + 52);
            if (r.chance(0.8)) g.cave(c + side * (half + 6), Math.min(a, b) + r.range(72, 96), 38, 21, 0, ICE);
            if (r.chance(0.8)) serac(g, x + side * r.range(0, 14), g.top[columnAt(x)] + 18, r.range(64, 116), -side * r.range(8, 20));
        }
    } else if (g.variant === 1) {
        const middle = c + (right - left) / 2;
        g.cave(middle, mix(y0, y1, 0.5) - r.range(26, 44), r.range(38, 52), r.range(28, 40), 0, ICE);
        if (r.chance(0.8)) g.adit(c, y0 - 20, -1, r.range(44, 60), 31, 0, ICE);
        if (r.chance(0.8)) g.adit(c, y1 - 20, 1, r.range(44, 60), 31, 0, ICE);
        for (let side = -1; side <= 1; side += 2) {
            const x = c + side * ((side < 0 ? left : right) - 6);
            if (r.chance(0.85)) g.ledge(x, g.top[columnAt(x)] + 2, r.range(40, 62), 17, side, ICE);
        }
        const towers = r.int(1, 3);
        for (let n = 0; n < towers; ++n) {
            const x = mix(c - left + 34, c + right - 34, (n + r.range(0.3, 0.7)) / towers);
            serac(g, x, g.top[columnAt(x)] + 16, r.range(36, 72), r.range(-14, 14));
        }
    } else {
        // Pinnacle field: piled-up ice needles with clear firing gaps between them.
        const towers = r.int(4, 5), tall = r.int(1, towers - 2);
        for (let n = 0; n < towers; ++n) {
            const x = c - 184 + 368 * (n + 0.5) / towers + r.range(-14, 14);
            serac(g, x, g.top[columnAt(x)] + 18, n === tall ? r.range(140, 172) : r.range(76, 128), r.range(-22, 22));
        }
        g.cave(c + r.range(-60, 60), y0 + r.range(8, 22), r.range(50, 64), 25, 0, ICE);
    }
}

// Ice tower with overhang, leans by lean.
function serac(g, x, y, height, lean) {
    const edge = g.field(17), wide = g.r.range(11, 15) + height * 0.055, tip = g.r.range(0.74, 0.84);
    g.figure(at => x + lean * (y - at) / height, at => {
        const up = (y - at) / height;
        return wide * (up > tip ? (1.03 - up) / (1.03 - tip) * 1.2 : 0.78 + 0.42 * up * up / tip) + 3 * edge(at) + (up < 0.15 ? 5 : 0);
    }, y - height, y + 12, ICE);
    g.block(x - 34, x + 34);
}

function wueste(g) {
    const r = g.r, roll = g.field(230), ripple = g.field(30);
    const y0 = r.range(325, 366), y1 = clamp(y0 + r.range(-40, 40), 318, 374);
    const c = 540 + r.range(-46, 46), wave = r.range(170, 215), shift = r.range(0, 200), high = r.range(26, 40);
    const swell = g.variant === 2 ? 76 : 30;
    g.shape(x => {
        const t = (x + shift) / wave, part = t - Math.floor(t);
        const dune = part < 0.68 ? smooth(part / 0.68) : 1 - smooth((part - 0.68) / 0.32);
        return mix(y0, y1, smooth((x - 280) / 520)) + 24 * roll(x) - high * (dune - 0.4) - swell * bump(x, c, 260) + 1.5 * ripple(x)
            - rim(x, 60, 44);
    });
    g.pads(y0, y1, 60);
    g.raise(SOIL);
    const base = g.field(100), lens = g.field(60);
    g.below(x => 428 + 24 * base(x), 34, ROCK);
    g.seam(x => 388 + 20 * base(x + 700), x => 15 * lens(x) + 6, 22, ROCK);

    if (g.variant === 0) {
        // Mesa with a rock arch.
        const top = r.range(160, 196), wide = r.range(76, 94);
        mesa(g, c, wide, top);
        const sill = Math.min(g.top[columnAt(c - 40)], g.top[columnAt(c + 40)]), hole = c + r.range(-9, 9), a = r.range(38, 48);
        g.cave(hole, sill - 26, a, Math.min(64, sill - top - 60), 0, ROCK);
        // Sand hollow at the bottom of the arch, otherwise the bare rock is exposed.
        for (let i = columnAt(hole - a + 5); i <= columnAt(hole + a - 5); ++i) {
            over(g.columns[i], sill - 12, sill + 24 * bump(centerOf(i), hole, a * 1.4), SOIL);
        }
        for (let side = -1; side <= 1; side += 2) if (r.chance(0.8)) needle(g, c + side * r.range(148, 184), r.range(186, 250));
    } else if (g.variant === 1) {
        // Two mesas, connected at the top by a rock bridge.
        const apart = r.range(84, 104), wide = r.range(40, 52), top0 = r.range(165, 215), top1 = clamp(top0 + r.range(-40, 40), 160, 220);
        mesa(g, c - apart, wide, top0);
        mesa(g, c + apart, wide * r.range(0.8, 1.1), top1);
        const under = g.field(24);
        for (let i = columnAt(c - apart); i <= columnAt(c + apart); ++i) {
            const x = centerOf(i), t = (x - c + apart) / (2 * apart), arch = 4 * t * (1 - t);
            const y = mix(top0, top1, smooth(t)) + 20 - 6 * arch;
            paint(g.columns[i], y, y + 42 - 20 * arch + 6 * under(x), ROCK);
        }
        if (r.chance(0.7)) needle(g, c + (r.chance(0.5) ? 1 : -1) * r.range(178, 200), r.range(236, 280));
    } else {
        // Coniferous forest on a large dune.
        const count = r.int(4, 5), tall = r.int(1, count - 2);
        for (let n = 0; n < count; ++n) needle(g, c - 190 + 380 * (n + 0.5) / count + r.range(-12, 12), n === tall ? r.range(120, 150) : r.range(168, 236));
    }
}

function mesa(g, x, wide, top) {
    const edge = g.field(24), crown = g.field(34), foot = 474;
    g.figure(y => x + 5 * edge(y), y => {
        const down = (y - top) / (foot - top);
        return wide * (0.86 + 0.34 * down * down) + 6 * edge(y + 400) - 10 * bump(down, 0.2, 0.1);
    }, top, foot, ROCK);
    for (let i = columnAt(x - wide * 1.3); i <= columnAt(x + wide * 1.3); ++i) {
        const at = centerOf(i), away = Math.abs(at - x) / wide;
        paint(g.columns[i], 0, top + 6 + 6 * crown(at) + 18 * smooth((away - 0.55) / 0.4), AIR);
    }
    g.block(x - wide - 16, x + wide + 16);
}

// Rock needle with a round cap.
function needle(g, x, top) {
    const edge = g.field(19), wide = g.r.range(12, 16), hat = g.r.range(1.6, 2.2), y = g.top[columnAt(x)], height = y - top;
    g.figure(at => x + 4 * edge(at + 900), at => {
        const up = (y - at) / height, cap = (at - top) / 40;
        const body = wide * (up < 0 ? 1.7 - up : 0.8 + 0.9 * (1 - up) * (1 - up)) + 3 * edge(at);
        // The cap is a flat lens of harder rock.
        return cap < 1 ? Math.max(body * smooth(cap * 6 + 0.5), wide * hat * Math.sqrt(Math.max(0, 1 - (2 * cap - 1) * (2 * cap - 1) * 0.9)) + 2 * edge(at)) : body;
    }, top, 476, ROCK);
    g.block(x - 36, x + 36);
}

function stadt(g) {
    const r = g.r, roll = g.field(200), canal = g.variant !== 2;
    const y0 = r.range(312, 342), y1 = clamp(y0 + r.range(-30, 30), 308, 346);
    const c = 540 + r.range(-40, 40), half = canal ? r.range(80, 100) : r.range(96, 116), edge0 = c - half, edge1 = c + half;
    const street = Math.round(r.range(312, 336)), floor = Math.round(r.range(420, 440));
    g.shape(x => mix(x < c ? y0 : y1, street, smooth(x < c ? (x - g.starts[0] - 50) / 60 : (g.starts[1] - 50 - x) / 60))
        + 5 * roll(x) * smooth(Math.abs(x - c) / 300 - 0.8) - rim(x, 56, 34));
    g.pads(y0, y1, 40);
    if (canal) for (let i = 0; i < N; ++i) if (centerOf(i) > edge0 && centerOf(i) < edge1) g.top[i] = floor;
    g.raise(SOIL);
    const base = g.field(90), lens = g.field(60);
    g.below(x => 452 + 14 * base(x), 14, ROCK);

    if (canal) {
        for (let i = columnAt(edge0 - 12); i <= columnAt(edge1 + 12); ++i) {
            const x = centerOf(i);
            over(g.columns[i], x < edge0 || x > edge1 ? 0 : floor, floor + 8, MASONRY);
        }
        // Sewer tunnel from the canal underneath the houses.
        for (let side = -1; side <= 1; side += 2) {
            const near = side < 0 ? edge0 : edge1, length = r.range(80, 150);
            if (side > 0 && r.chance(0.4)) continue;
            for (let i = columnAt(near - 3 * side); Math.abs(centerOf(i) - near) < length; i += side) {
                over(g.columns[i], floor - 36, floor + 5, MASONRY);
                over(g.columns[i], floor + 5, H, ROCK);
                if (Math.abs(centerOf(i) - near) < length - 6) paint(g.columns[i], floor - 30, floor, AIR);
            }
        }
        g.seam(x => 386 + 14 * base(x + 300), x => Math.abs(x - c) < half + 170 ? 0 : 16 * lens(x) + 6, 36, ROCK);
        const piers = r.pick([[0.5], [0.3, 0.7], [0.33, 0.67]]);
        bridge(g, edge0 - 22, edge1 + 22, street, street, r.pick(["bogen", "fachwerk", "haengend"]), piers, MASONRY);
    } else {
        g.seam(x => 386 + 14 * base(x + 300), x => 18 * lens(x) + 7, 36, ROCK);
        // Elevated railway over the street: a tank fits through underneath. Plus an old railway tunnel.
        const lift = r.range(58, 70);
        bridge(g, edge0 - 12, edge1 + 12, street - lift, street - lift, r.pick(["fachwerk", "bogen"]), [0.02, 0.34, 0.66, 0.98], MASONRY);
        for (let i = columnAt(c - 74); i <= columnAt(c + 74); ++i) {
            const t = Math.abs(centerOf(i) - c) / 74, arc = Math.sqrt(1 - Math.min(1, t * t * t * t));
            over(g.columns[i], 408 - 38 * arc, 434, MASONRY);
            if (t < 0.92) paint(g.columns[i], 408 - 30 * Math.sqrt(1 - t * t * t * t), 428, AIR);
        }
    }

    // On each side one tall and usually one low structure between start position and centre.
    for (let side = -1; side <= 1; side += 2) {
        const inner = side < 0 ? edge0 - 34 : edge1 + 34, start = g.starts[side < 0 ? 0 : 1];
        const room = Math.abs(inner - start) - PAD - 16;
        if (room < 34) continue;
        const wide = Math.min(room, r.int(36, 46) * 2), x = side < 0 ? inner - wide : inner;
        const storey = r.int(31, 36), kind = r.int(0, 2);
        if (kind === 0) {
            const drop = r.range(14, 34), tilt = r.chance(0.5), crumble = g.field(16);
            house(g, x, wide, 4, street, storey, t => {
                const s = tilt ? t : 1 - t;
                return s > 0.55 ? drop * (s - 0.55) * 3 + 5 * crumble(s * 90) + 5 : 0;
            });
        } else if (kind === 1) frame(g, x, wide, r.int(3, 4), street, storey);
        else house(g, x, wide, r.int(2, 4), street, storey, () => 0);
        const left = room - wide - 12, outer = side < 0 ? inner - wide - 10 : inner + wide + 10, other = r.int(0, 3);
        if (left > 74 && other === 0) hall(g, side < 0 ? outer - 70 : outer, 70, street);
        else if (left > 62 && other < 2) waterTower(g, outer + side * 32, street);
        else if (left > 26 && other < 3) chimney(g, outer + side * 14, street, r.range(100, 150));
    }
}

function huegel(g) {
    const r = g.r, roll = g.field(210), soft = g.field(80), fine = g.field(28), valley = g.variant === 2;
    const y0 = r.range(310, 356), y1 = clamp(y0 + r.range(-50, 50), 304, 366);
    const c = 540 + r.range(-46, 46), crest = r.range(192, 240), gap = r.range(74, 92);
    const off = valley ? gap + r.range(38, 50) : r.range(98, 122), second = r.range(0.62, 1), bottom = r.range(392, 412);
    g.shape(x => {
        const plain = mix(y0, y1, smooth((x - 260) / 560)) + 22 * roll(x) + 7 * soft(x) + 1.5 * fine(x);
        const a = bump(x, c - off, valley ? 130 : 165), b = second * bump(x, c + off, valley ? 130 : 165);
        const hill = g.variant === 0 ? bump(x, c, 235) : 1 - (1 - a) * (1 - b);
        const y = mix(plain, (valley ? crest + 34 : crest) + 12 * soft(x), hill);
        // Valley cut that the stone bridge spans.
        return (valley ? mix(bottom + 5 * soft(x), y, smooth((Math.abs(x - c) - gap + 30) / 46)) : y) - rim(x, 60, 50);
    });
    g.pads(y0, y1, 70);
    const turn = r.chance(0.5) ? 1 : -1;
    const mills = g.variant === 0 ? c + r.range(-24, 24) : c - off, farm = g.variant === 0 ? c + turn * r.range(135, 160) - 32 : c + off - 32;
    const millY = Math.round(g.top[columnAt(mills)]) + 1, farmY = Math.round(g.top[columnAt(farm + 32)]) + 2;
    g.flatten(mills - 24, mills + 24, millY, 34);
    g.flatten(farm - 8, farm + 72, farmY, 40);
    g.raise(SOIL);
    const base = g.field(120), lens = g.field(70), stones = g.field(34);
    g.below(x => 440 + 20 * base(x), 34, ROCK);
    g.seam(x => mix(g.top[columnAt(x)] + 62, 386, 0.45) + 14 * base(x + 500), x => 8 + 15 * lens(x), 34, ROCK);
    g.seam(x => 410 + 14 * lens(x + 800), x => 17 * stones(x), 30, ROCK);

    if (valley) {
        const from = c - gap - 6, to = c + gap + 6;
        viaduct(g, from, to, g.top[columnAt(from)] + 1, g.top[columnAt(to)] + 1, r.int(2, 3));
    }
    // Old tunnel in the mill hill, lined with rock, open on the side without a yard.
    const way = farm + 32 > mills ? -1 : 1;
    const tunnel = mix(millY, Math.min(y0, y1), 0.78), room = Math.abs(g.flank(mills, tunnel - 12, way) - mills) - 42;
    if (tunnel - millY > 40 && room > 36) g.adit(mills, tunnel, way, Math.min(room, r.range(60, 84)), 30, 12, ROCK);
    if (g.variant === 0 && r.chance(0.7)) g.cave(mills, mix(crest, 400, 0.66), r.range(40, 52), 24, 13, ROCK);
    if (g.variant === 1 && r.chance(0.6)) g.cave(c + off + r.range(-14, 14), mix(farmY, 400, 0.62), r.range(34, 46), 23, 12, ROCK);
    mill(g, 2 * columnAt(mills) + 1, millY);
    cottage(g, farm, 64, farmY);
}

// Stone arch bridge, the openings reach down to the valley floor.
function viaduct(g, x0, x1, y0, y1, arches) {
    const a = columnAt(x0), b = columnAt(x1), cell = (b - a) / arches, pier = 3.4;
    for (let i = a; i <= b; ++i) {
        const y = mix(y0, y1, (i - a) / (b - a)), part = (i - a) / cell, u = (part - Math.floor(part) - 0.5) * cell / (cell / 2 - pier);
        const ground = Math.max(g.top[i], y);
        paint(g.columns[i], y, ground + 8, MASONRY);
        if (u <= -1 || u >= 1) continue;
        const head = y + 13 + (cell - 2 * pier) * (1 - Math.sqrt(1 - u * u));
        paint(g.columns[i], head, ground, AIR);
    }
    g.block(x0 - 6, x1 + 6);
}

function vulkan(g) {
    const r = g.r, rough = g.field(42), jag = g.field(15), roll = g.field(120), caldera = g.variant === 1;
    const y0 = r.range(308, 344), y1 = clamp(y0 + r.range(-40, 40), 302, 350);
    const lean = r.chance(0.5) ? 1 : -1, c = 540 + (g.variant === 2 ? lean * r.range(62, 84) : r.range(-34, 34));
    const peak = r.range(108, 146), reach = r.range(146, 168), mouth = r.range(28, 38);
    const apart = r.range(108, 124), brow0 = r.range(160, 215), brow1 = r.range(160, 215), basin = r.range(72, 86);
    g.level = Math.round(r.range(384, 398));
    // Lava lakes: on both sides of the cone, only on the wide side or in the caldera.
    const lakes = [];
    if (caldera) lakes.push([c, basin + 12]);
    if (g.variant === 0 || g.variant === 2 && lean > 0) lakes.push([mix(g.starts[0] + 62, c - 92, r.range(0.46, 0.54)), g.variant === 2 ? r.range(66, 80) : r.range(48, 58)]);
    if (g.variant === 0 || g.variant === 2 && lean < 0) lakes.push([mix(g.starts[1] - 62, c + 92, r.range(0.46, 0.54)), g.variant === 2 ? r.range(66, 80) : r.range(48, 58)]);
    g.shape(x => {
        const d = Math.abs(x - c), t = clamp(1 - d / reach, 0, 1);
        let y = mix(y0, y1, smooth((x - 300) / 480)) + 12 * roll(x) + 3 * jag(x);
        if (caldera) {
            const a = Math.abs(x - c + apart), b = Math.abs(x - c - apart), inner0 = x > c - apart ? 3.6 : 1.35, inner1 = x < c + apart ? 3.6 : 1.35;
            y = Math.min(y, brow0 + a * inner0 + 12 * rough(x) + 5 * jag(x), brow1 + b * inner1 + 12 * rough(x) + 5 * jag(x));
        } else {
            y = mix(y, peak, t * (0.42 + 0.58 * t)) + (t > 0 ? 9 * rough(x) * (1 - t) + 4 * jag(x) : 0);
            if (d < mouth + 8) y = Math.max(y, peak + 62 * smooth((mouth + 8 - d) / 30));
        }
        for (let n = 0; n < lakes.length; ++n) {
            const w = Math.abs(x - lakes[n][0]) + 7 * rough(x + 300);
            y = mix(g.level + 32 + 6 * jag(x), y, smooth((w - lakes[n][1] + 26) / 30));
        }
        return y - rim(x, 64, 62);
    });
    g.pads(y0, y1, 42);
    g.raise(SOIL);
    const crust = g.field(44), band = g.field(100), lens = g.field(50);
    g.below((x, top) => top + 13 + 11 * crust(x), 4, ROCK);
    g.seam(x => 412 + 22 * band(x), x => 12 + 12 * lens(x), 30, SOIL);
    g.seam(x => 292 + 30 * band(x + 600), x => 10 + 14 * lens(x + 600), 40, SOIL);

    if (caldera) {
        // Vent plug in the middle of the lake, tunnels in the outer flanks.
        const stump = r.range(262, 322), edge = g.field(16), at = c + r.range(-14, 14);
        g.figure(() => at, y => 11 + 13 * smooth((y - stump) / 150) + 3 * edge(y), stump, g.level + 50, ROCK);
        for (let side = -1; side <= 1; side += 2) {
            const from = c + side * apart;
            const dug = r.chance(0.6);
            if (dug) g.adit(from, (side < 0 ? y0 : y1) - 22, side, r.range(44, 60), 30, 0, ROCK);
            else columnsAt(g, g.flank(from, r.range(235, 262), side), side, r.int(3, 5));
            const high = r.range(225, 262), x = g.flank(from, high, -side);
            if (r.chance(0.8)) g.ledge(x + side * 6, high, r.range(30, 42), 13, -side, ROCK);
        }
        return;
    }
    // Magma chamber below the vent: the lava in it stands as high as in the lakes.
    const chamber = r.range(56, 74), open = r.chance(0.5);
    g.cave(c, g.level - 6, chamber, 40, 0, ROCK);
    if (open) g.figure(y => c + 8 * rough(y), y => 9 + 3 * jag(y), peak + 40, g.level - 28, AIR);
    for (let n = 0; n < lakes.length; ++n) {
        // Solidified tongues jut out over the lakes, basalt columns line the shores.
        const inward = lakes[n][0] < c ? 1 : -1, shore = lakes[n][0] + inward * (lakes[n][1] + 4);
        if (r.chance(0.8)) g.ledge(shore, g.top[columnAt(shore)] + 2, r.range(40, 58), 15, -inward, ROCK);
        columnsAt(g, shore + inward * 2, inward, r.int(3, 5));
        const tube = Math.min(4, Math.floor((Math.abs(c - lakes[n][0]) - chamber - 78) / 20));
        if (r.chance(0.6)) for (let step = 0; step < tube; ++step) g.cave(lakes[n][0] + inward * (30 + step * 20), g.level - 6 - step * 2, 25, 24, 0, ROCK);
    }
    if (g.variant === 2) {
        g.adit(c, (lean > 0 ? y1 : y0) - 22, lean, r.range(40, 56), 30, 0, ROCK);
        const high = r.range(215, 250), x = g.flank(c, high, lean);
        g.ledge(x - lean * 6, high, r.range(34, 48), 14, lean, ROCK);
    }
}

// Group of hexagonal basalt columns from x in direction side.
function columnsAt(g, x, side, count) {
    for (let p = 0; p < count; ++p) {
        const at = x + side * p * 11, y = g.top[columnAt(at)], high = 12 + 22 * bump(p, count * 0.4, count * 0.7) + g.r.range(0, 12);
        g.figure(() => at, () => 5, y - high, y + 24, ROCK);
    }
    g.block(Math.min(x, x + side * count * 11) - 40, Math.max(x, x + side * count * 11) + 40);
}

function fjord(g) {
    const r = g.r, rough = g.field(40), jag = g.field(14), roll = g.field(140);
    const y0 = r.range(276, 318), y1 = clamp(y0 + r.range(-44, 44), 272, 322);
    const c = 540 + r.range(-30, 30), half = r.range(136, 172);
    g.level = Math.round(r.range(384, 398));
    const isles = [], humps = [];
    if (g.variant === 0) isles.push([c + r.range(-60, 60), r.range(318, 350), r.range(66, 96)]);
    if (g.variant === 2) isles.push([c - r.range(40, 74), r.range(334, 364), r.range(44, 60)], [c + r.range(40, 74), r.range(334, 364), r.range(44, 60)]);
    // Cliff hump between start position and shore: cover against flat shots.
    for (let side = -1; side <= 1; side += 2) {
        const start = g.starts[side < 0 ? 0 : 1] - side * (PAD + 14), shore = c + side * (half + 44);
        const width = Math.abs(shore - start) / 2;
        if (width > 34 && r.chance(g.variant === 1 ? 0.9 : 0.55)) humps.push([mix(start, shore, r.range(0.44, 0.56)), Math.min(width, 76), Math.min(width, 76) * r.range(0.4, 0.62)]);
    }
    g.shape(x => {
        let y = mix(y0, y1, smooth((x - 300) / 480)) + 9 * roll(x) + 2 * jag(x) - rim(x, 84, 98) + 10 * rough(x) * smooth((90 - Math.min(x, W - x)) / 60);
        for (let n = 0; n < humps.length; ++n) y -= (humps[n][2] + 13 * rough(x)) * bump(x, humps[n][0], humps[n][1]);
        const d = Math.abs(x - c) + 6 * jag(x), sea = 460 + 10 * rough(x);
        y = mix(sea, y, smooth((d - half + 10) / 22));
        for (let n = 0; n < isles.length; ++n) {
            const t = Math.min(1, 1.4 * bump(x, isles[n][0], isles[n][2]));
            if (t > 0) y = Math.min(y, mix(sea, isles[n][1], t) + 9 * rough(x + 77) + 4 * jag(x));
        }
        return y;
    });
    g.pads(y0, y1, 26);
    const from = c - half - 34, to = c + half + 34;
    const d0 = Math.round(g.top[columnAt(from)]), d1 = Math.round(g.top[columnAt(to)]);
    g.flatten(from - 6, from + 20, d0, 24);
    g.flatten(to - 20, to + 6, d1, 24);
    g.raise(SOIL);
    const crust = g.field(50), band = g.field(110), lens = g.field(55);
    g.below((x, top) => top + (top > g.level ? 10 : 13) + 9 * crust(x), 4, ROCK);
    g.seam(x => 364 + 24 * band(x), x => 11 + 13 * lens(x), 40, SOIL);

    // Surf caves in the cliffs, the rock hangs above them.
    for (let side = -1; side <= 1; side += 2) {
        const x = c + side * (half - 2);
        if (r.chance(0.85)) g.cave(x + side * 20, g.level - 14, r.range(34, 46), r.range(24, 32), 0, ROCK);
        if (r.chance(0.5)) g.cave(x + side * r.range(58, 68), g.level - r.range(16, 30), 34, 22, 0, ROCK);
    }
    const style = r.pick(["haengend", "bogen", "fachwerk"]);
    bridge(g, from, to, d0, d1, style, style === "haengend" ? [0.2, 0.8] : r.pick([[0.27, 0.73], [0.5], [0.25, 0.5, 0.75]]), style === "bogen" ? MASONRY : STEEL);
}

function mond(g) {
    const r = g.r, roll = g.field(180), rough = g.field(44), jag = g.field(13);
    const y0 = r.range(312, 356), y1 = clamp(y0 + r.range(-55, 55), 308, 362);
    const side = r.chance(0.5) ? 1 : -1, c = 540 + r.range(-34, 34);
    // Massif [centre, half width, height] and large crater [centre, radius, depth].
    const mass = g.variant === 0 ? [c, r.range(126, 150), r.range(180, 210)] : g.variant === 2 ? [c + side * 84, r.range(74, 88), r.range(165, 200)] : null;
    const bowl = g.variant === 1 ? [c, r.range(120, 146), r.range(84, 100)] : g.variant === 2 ? [c - side * 92, r.range(72, 84), r.range(60, 74)] : null;
    const pits = [];
    for (let n = 0; n < 12; ++n) {
        const x = r.range(20, W - 20), w = r.range(14, 38);
        const free = Math.abs(x - g.starts[0]) > w * 1.5 + PAD && Math.abs(x - g.starts[1]) > w * 1.5 + PAD
            && (!mass || Math.abs(x - mass[0]) > mass[1] + 24 + w) && (!bowl || Math.abs(x - bowl[0]) > bowl[1] * 1.35 + w)
            && pits.every(p => Math.abs(x - p[0]) > 1.4 * (w + p[1]));
        if (free) pits.push([x, w, w * r.range(0.45, 0.62)]);
    }
    if (bowl) pits.push(bowl);
    // Impact with a thrown-up rim.
    const dip = (d, w, deep) => {
        const t = d / w;
        return t < 1 ? deep * (1 - t * t) - deep * 0.34 * t * t * t : -deep * 0.34 * smooth((1.6 - t) / 0.6);
    };
    const central = g.variant === 1 ? r.range(120, 190) : 0, spire = c + r.range(-18, 18);
    g.shape(x => {
        let y = mix(y0, y1, smooth((x - 280) / 520)) + 16 * roll(x) + 4 * rough(x) + jag(x);
        for (let n = 0; n < pits.length; ++n) y += dip(Math.abs(x - pits[n][0]), pits[n][1], pits[n][2]);
        y -= central * bump(x, spire, 54) * (1 + 0.12 * jag(x));
        if (mass) y = mix(y, mass[2] + 18 * rough(x), smooth((mass[1] - Math.abs(x - mass[0]) + 9 * rough(x)) / 34));
        return y;
    });
    g.pads(y0, y1, 46);
    g.raise(SOIL);
    const crust = g.field(60), band = g.field(90), lens = g.field(46);
    g.below((x, top) => top + (top < 280 ? 9 : 24) + 11 * crust(x), 4, ROCK);
    g.seam(x => 424 + 18 * band(x), x => 10 + 13 * lens(x), 30, SOIL);

    if (mass) {
        // Lava tubes in the massif, the middle one with a collapsed skylight.
        const broad = g.variant === 0, cy = r.range(270, 288), hole = mass[0] + r.range(-24, 24);
        g.cave(mass[0], cy, broad ? r.range(40, 54) : r.range(26, 34), broad ? 36 : 28, 0, ROCK);
        if (broad && r.chance(0.6)) g.figure(y => hole + 5 * rough(y), y => 15 - 5 * bump(y, 236, 30) + 2 * jag(y), 140, cy, AIR);
        for (let way = -1; way <= 1; way += 2) {
            const ground = Math.min(way < 0 ? y0 : y1, 340);
            if (broad || way === side) g.adit(mass[0], ground - 16, way, broad ? r.range(40, 58) : r.range(30, 38), 30, 0, ROCK);
            const high = r.range(222, 250);
            if (r.chance(0.8)) g.ledge(g.flank(mass[0], high, way) - way * 8, high, r.range(36, 54), 15, way, ROCK);
        }
    }
    if (g.variant === 1) {
        // Tubes open into the crater wall, the rim juts out above them.
        for (let way = -1; way <= 1; way += 2) {
            const rimX = c + way * bowl[1] * 1.12, rimY = Math.max(g.top[columnAt(rimX)], 250);
            if (r.chance(0.85)) g.adit(rimX, rimY + 60, -way, r.range(46, 74), 28, 11, ROCK);
            if (r.chance(0.7)) g.ledge(g.flank(rimX, rimY + 12, -way) + way * 8, rimY + 12, r.range(34, 50), 13, -way, ROCK);
        }
    }
    // Half-sunken boulders.
    const stones = r.int(3, 8);
    for (let n = 0; n < stones; ++n) {
        const x = r.range(300, 780), size = r.range(9, 17), y = g.top[columnAt(x)] - size * 0.3;
        const uneven = Math.max(Math.abs(g.top[columnAt(x - 18)] - g.top[columnAt(x)]), Math.abs(g.top[columnAt(x + 18)] - g.top[columnAt(x)]));
        if (uneven > 9 || (mass && Math.abs(x - mass[0]) < mass[1] + 34) || (bowl && Math.abs(x - bowl[0]) < bowl[1] * 1.3)
            || Math.min(Math.abs(x - g.starts[0]), Math.abs(x - g.starts[1])) < PAD + 34) continue;
        const own = g.field(9);
        g.figure(() => x, at => size * 1.3 * Math.sqrt(Math.max(0, 1 - (at - y) * (at - y) / (size * size))) + 2 * own(at), y - size, y + size, ROCK);
        g.block(x - 28, x + 28);
    }
}

// --- The two countries of the campaign -------------------------------------------
//
// In the forest MASONRY is stacked wood and STEEL a tree trunk. terrainpaint paints the end faces of the
// logs on a fixed grid: LOG wide, ROW high. Stacks therefore always stand on a multiple of ROW.

const LOG = 15, ROW = 13;

function onRow(y) {
    return ROW * Math.round(y / ROW);
}

// Wood stack around x with wide logs in the bottom layer. upright: piled vertically between posts,
// otherwise every layer becomes one log narrower.
function logs(g, x, y, wide, rows, upright) {
    const first = Math.round(y / ROW) - 1, tops = {};
    let left = LOG * (Math.round((x - wide * LOG / 2) / LOG) + (first % 2 === 0 ? 0.5 : 0)), count = wide;
    const from = left - LOG / 2, to = from + wide * LOG;
    for (let row = 0; row < rows; ++row) {
        const middle = (first - row) * ROW + ROW / 2;
        for (let k = 0; k < count; ++k) {
            const cx = left + k * LOG;
            for (let i = columnAt(cx - LOG / 2 + 0.5); i <= columnAt(cx + LOG / 2 - 0.5); ++i) {
                const d = centerOf(i) - cx, top = middle - Math.sqrt(Math.max(0, 56 - d * d));
                if (!(tops[i] <= top)) tops[i] = top;
            }
        }
        const narrower = !upright || row % 2 === 0;
        left += narrower ? LOG / 2 : 0 - LOG / 2;
        count += narrower ? -1 : 1;
        if (count < 1) break;
    }
    for (const i in tops) paint(g.columns[i], tops[i], y, MASONRY);
    if (upright) for (let side = -1; side <= 1; side += 2) {
        const at = side < 0 ? from - 3 : to + 3;
        g.figure(() => at, () => 3, y - rows * ROW + 4, y + 16, STEEL);
    }
    g.block(from - 12, to + 12);
}

// Standing trunk of an old tree with root flare and branch stubs. crown: green crown as decoration,
// otherwise it is broken off at this height.
function giant(g, x, y, height, half, lean, crown) {
    const bark = g.field(21), top = y - height, slope = g.r.range(-0.8, 0.8);
    const axis = at => x + lean * (y - at) / height + 1.6 * bark(at + 700);
    g.figure(axis, at => {
        const up = (y - at) / height, root = at > y ? (at - y) / 13 : 0;
        return (half * (1 - 0.34 * up) + 9 * smooth(1 - (y - at) / 20) + 1.4 * bark(at)) * Math.sqrt(Math.max(0, 1 - root * root));
    }, top, y + 13, STEEL);
    for (let i = columnAt(x + lean - half); i <= columnAt(x + lean + half); ++i) {
        const d = centerOf(i) - x - lean;
        // Break point: slanted and splintered
        paint(g.columns[i], 0, top + (crown ? 0 : 7 + slope * d + 5 * (i % 3)), AIR);
    }
    const twigs = g.r.int(2, 3);
    for (let n = 0; n < twigs; ++n) {
        const side = n % 2 === 0 ? 1 : -1, at = y - height * mix(0.42, 0.8, (n + g.r.range(0, 0.6)) / twigs), length = g.r.range(9, 17);
        for (let s = 0; s < length; s += CW) {
            const i = columnAt(axis(at) + side * (half * 0.7 + s)), rise = at - s * 0.75;
            paint(g.columns[i], rise - 2.5 + s * 0.05, rise + 2.5 - s * 0.05, STEEL);
        }
    }
    if (crown) g.extra.push({ kind: "krone", x: 2 * columnAt(x + lean) + 1 });
    g.block(x - half - 16, x + half + 16);
}

// Fallen trunk from x0 to x1, carries itself. roots: root plate at end x0
function fallen(g, x0, x1, y0, y1, half, roots) {
    const bark = g.field(30), side = x1 > x0 ? 1 : -1, length = Math.abs(x1 - x0);
    for (let s = 0; s <= length; s += CW) {
        const x = x0 + side * s, t = s / length, middle = mix(y0, y1, t) - half + 2 * bark(x), thick = half * (1 - 0.28 * t);
        paint(g.columns[columnAt(x)], middle - thick, middle + thick, STEEL);
    }
    if (roots) {
        const edge = g.field(8);
        g.figure(() => x0, at => {
            const d = (at - y0 + half) / (half * 2.9);
            return 6 * Math.sqrt(Math.max(0, 1 - d * d)) + 3 * edge(at);
        }, y0 - half * 3.9, y0 + half * 1.6, STEEL);
    }
    g.block(Math.min(x0, x1) - 14, Math.max(x0, x1) + 14);
}

// Raised hide: cabin on slanted legs
function perch(g, x, y, height) {
    const floor = y - height;
    for (let leg = -1; leg <= 1; leg += 2) {
        g.figure(at => x + leg * mix(11, 19, (at - floor) / height), () => 3, floor, y + 12, STEEL);
    }
    g.figure(() => x, () => 17, y - Math.round(height * 0.45) - 3, y - Math.round(height * 0.45) + 2, STEEL);
    g.figure(() => x, at => at < floor - 24 ? 21 - (floor - 24 - at) * 0.7 : 15, floor - 32, floor + 3, STEEL);
    g.figure(() => x, () => 9, floor - 19, floor - 10, AIR);
    g.block(x - 30, x + 30);
}

function wald(g) {
    const r = g.r, roll = g.field(190), soft = g.field(70), fine = g.field(24);
    const y0 = r.range(308, 350), y1 = clamp(y0 + r.range(-46, 46), 302, 360);
    const c = 540 + r.range(-40, 40), turn = r.chance(0.5) ? 1 : -1, crest = r.range(212, 246);
    const gap = r.range(66, 84), apart = r.range(112, 134);
    g.shape(x => {
        const plain = mix(y0, y1, smooth((x - 260) / 560)) + 16 * roll(x) + 7 * soft(x) + 2 * fine(x);
        let y;
        if (g.variant === 0) y = mix(plain, crest + 8 * soft(x), bump(x, c, 245));
        else if (g.variant === 1) {
            const banks = Math.max(bump(x, c - gap - 62, 150), 0.86 * bump(x, c + gap + 62, 150));
            y = mix(plain, crest + 32 + 8 * soft(x), banks);
            y = mix(438 + 6 * soft(x), y, smooth((Math.abs(x - c) - gap + 58) / 66));
        } else y = plain - 46 * bump(x, c - apart, 120) - 56 * bump(x, c + apart, 120);
        return y - rim(x, 64, 56);
    });
    g.pads(y0, y1, 60);

    // Choose the places first: stacks need level ground, and that is made before the layers.
    const sites = [];
    const free = (x, half) => Math.min(Math.abs(x - g.starts[0]), Math.abs(x - g.starts[1])) > PAD + half + 10
        && x > half + 20 && x < W - half - 20 && sites.every(s => Math.abs(s.x - x) > s.half + half + 16);
    const site = (kind, x, half) => {
        if (!free(x, half)) return null;
        const level = kind === "stapel" ? onRow(g.top[columnAt(x)]) : Math.round(g.top[columnAt(x)]) + 1;
        const s = { kind: kind, x: x, half: half, y: level };
        g.flatten(x - half - 4, x + half + 4, level, kind === "stapel" ? 34 : 16);
        sites.push(s);
        return s;
    };
    let log = null;
    if (g.variant === 0) {
        site("riese", c + turn * r.range(6, 26), 13);
        site("stapel", c - turn * r.range(82, 112), 40);
        site("sitz", c + turn * r.range(104, 132), 21);
    } else if (g.variant === 1) {
        // Fallen giant as a bridge over the gorge
        const from = c - turn * (gap + 26), to = c + turn * (gap + 34);
        log = [from, to, Math.round(g.top[columnAt(from)]) + 3, Math.round(g.top[columnAt(to)]) + 5];
        site("riese", c - turn * (gap + r.range(66, 84)), 12);
        site("stapel", c + turn * (gap + r.range(88, 106)), 33);
    } else {
        site("polter", c + r.range(-12, 12), 48);
        site("riese", c - turn * (apart + r.range(-8, 14)), 13);
        site(r.chance(0.5) ? "sitz" : "riese", c + turn * (apart + r.range(-8, 14)), 21);
    }
    // What remains free between centre and edge is filled by further trunks and stacks.
    for (let n = 0; n < 14 && sites.length < 7; ++n) {
        const x = r.range(40, W - 40), kind = r.chance(0.45) ? "stapel" : "riese";
        if (Math.abs(x - c) > 150) site(kind, x, kind === "stapel" ? 26 : 12);
    }
    g.raise(SOIL);
    const base = g.field(110), lens = g.field(60), stones = g.field(30);
    g.below(x => 436 + 20 * base(x), 26, ROCK);
    g.seam(x => mix(g.top[columnAt(x)] + 70, 392, 0.5) + 16 * base(x + 500), x => 6 + 13 * lens(x), 40, ROCK);
    g.seam(x => 408 + 14 * lens(x + 800), x => 17 * stones(x), 30, ROCK);

    // Badger sett: caves and tunnels, held up by rock
    if (g.variant === 0) {
        const way = 0 - turn, y = mix(crest, Math.min(y0, y1), 0.86), room = Math.abs(g.flank(c, y - 12, way) - c) - 40;
        if (room > 36) g.adit(c, y, way, Math.min(room, r.range(58, 80)), 30, 13, ROCK);
        g.cave(c - way * r.range(10, 34), mix(crest, 420, 0.62), r.range(36, 48), 23, 13, ROCK);
    } else if (g.variant === 1) {
        for (let side = -1; side <= 1; side += 2) {
            if (r.chance(0.75)) g.adit(c + side * (gap + 60), r.range(376, 392), 0 - side, r.range(48, 66), 28, 13, ROCK);
        }
    } else g.cave(c + r.range(-30, 30), r.range(388, 400), r.range(46, 60), 24, 13, ROCK);

    for (let n = 0; n < sites.length; ++n) {
        const s = sites[n], near = Math.abs(s.x - c) < 170;
        if (s.kind === "stapel") logs(g, s.x, s.y, s.half > 30 ? r.int(4, 5) : 3, s.half > 30 ? r.int(3, 4) : r.int(2, 3), false);
        else if (s.kind === "polter") logs(g, s.x, s.y, 5, r.int(6, 8), true);
        else if (s.kind === "sitz") perch(g, s.x, s.y, r.int(50, 66));
        else {
            const crown = r.chance(near ? 0.5 : 0.7);
            giant(g, s.x, s.y, near ? r.range(96, 138) : r.range(70, 112), r.range(9, 12.5), r.range(-12, 12), crown);
        }
    }
    if (log) fallen(g, log[0], log[1], log[2], log[3], r.range(8.5, 10.5), true);
    else if (g.variant === 2 && r.chance(0.8)) {
        // Windthrown tree leans against the log pile
        const pile = sites[0], side = r.chance(0.5) ? 1 : -1, foot = pile.x + side * r.range(88, 100);
        fallen(g, foot, pile.x + side * 30, g.top[columnAt(foot)] + 6, pile.y - 5 * ROW, 7.5, true);
    }
}

// Burnt-out house: on one side the facade stands, on the other only floor slabs.
// tall(t) = fraction of the height that still stands at position t (0 .. 1).
function shell(g, x0, width, floors, y, storey, tall) {
    const a = columnAt(x0), count = Math.round(width / CW), jag = g.field(7), split = g.r.range(0.4, 0.72), flip = g.r.chance(0.5);
    const bays = Math.max(1, Math.round((count - 6) / 11)), full = floors * storey + 5;
    for (let c = 0; c < count; ++c) {
        const column = g.columns[a + c], t = c / (count - 1), high = full * clamp(tall(t), 0.06, 1) + 7 * jag(c * CW);
        const roof = y - Math.max(5, high), front = (flip ? 1 - t : t) < split, place = (c - 3) / (count - 6) * bays, part = place - Math.floor(place);
        paint(column, 0, y, AIR);
        paint(column, y - 1, y + 14, MASONRY);
        if (front || c < 4 || c >= count - 4) {
            paint(column, roof, y, MASONRY);
            if (c < 4 || c >= count - 4 || part < 0.26 || part > 0.74) continue;
            for (let f = 0; f < floors; ++f) {
                const sill = y - f * storey - (f === 0 ? 0 : 9), head = y - f * storey - storey + 8;
                if (head > roof + 5) paint(column, head, sill, AIR);
                else if (sill > roof) paint(column, 0, sill, AIR);      // open window without a lintel: only the parapet remains
            }
        } else for (let f = 1; f <= floors; ++f) if (f * storey <= high + 4) paint(column, y - f * storey, y - f * storey + 6, MASONRY);
    }
    g.block(x0 - 8, x0 + width + 8);
}

// Cellar under the street, bricked. open: ceiling collapsed, a rubble ramp leads out on side side
// so that nobody is stuck in it. Otherwise the ceiling stays with a hole.
function cellar(g, x0, x1, y, depth, open, side) {
    const a = columnAt(x0), b = columnAt(x1), hole = mix(x0, x1, g.r.range(0.34, 0.66)), chip = g.field(9);
    for (let i = a - 3; i <= b + 3; ++i) over(g.columns[i], y, y + depth + 7, MASONRY);
    for (let i = a; i <= b; ++i) {
        const x = centerOf(i), gone = open || Math.abs(x - hole) < 13 + 4 * chip(x);
        paint(g.columns[i], gone ? 0 : y + 7, y + depth, AIR);
        if (!open) continue;
        const ramp = depth - Math.abs(x - (side < 0 ? x0 : x1)) * 0.5;
        if (ramp > 1) paint(g.columns[i], y + depth - ramp + 2 * chip(x), y + depth, SOIL);
    }
    g.block(x0 - 12, x1 + 12);
}

// Rubble heap, interspersed with individual chunks of masonry
function rubble(g, x, y, half, high) {
    const edge = g.field(13);
    for (let i = columnAt(x - half); i <= columnAt(x + half); ++i) {
        const at = centerOf(i), top = y - high * bump(at, x, half) * (1 + 0.3 * edge(at));
        paint(g.columns[i], top, y, SOIL);
    }
    const stones = Math.round(half / 13);
    for (let n = 0; n < stones; ++n) {
        const cx = x + half * 0.66 * ((n + 0.5) / stones * 2 - 1), size = g.r.range(5, 8), cy = y - high * bump(cx, x, half) * 0.55, tilt = g.r.range(-0.6, 0.6);
        for (let i = columnAt(cx - size); i <= columnAt(cx + size); ++i) {
            const d = centerOf(i) - cx;
            over(g.columns[i], cy + tilt * d - size * 0.6, cy + tilt * d + size * 0.6, MASONRY);
        }
    }
    g.block(x - half * 0.6, x + half * 0.6);
}

// Church nave with a pointed arch, at one end the broken-off tower
function minster(g, x0, width, y, side) {
    const a = columnAt(x0), count = Math.round(width / CW), jag = g.field(9), wave = g.field(46), tower = 22, last = count - 1;
    const height = g.r.range(132, 158), nave = g.r.range(74, 88), bays = Math.round((count - tower) / 15), gone = g.r.int(1, bays - 1);
    for (let c = 0; c < count; ++c) {
        const column = g.columns[a + (side < 0 ? c : last - c)], x = c * CW;
        paint(column, 0, y, AIR);
        if (c < tower) {
            // Tower: belfry windows at the top, portal at the bottom
            const middle = Math.abs(c - (tower - 1) / 2), roof = y - height - 9 * jag(x) + 1.7 * c;
            paint(column, roof, y + 16, MASONRY);
            if (middle < 5) paint(column, y - height + 34 + middle * middle * 0.5, y - height + 66, AIR);
            if (middle < 6) paint(column, y - 38 + middle * middle * 0.6, y, AIR);
            continue;
        }
        const at = (c - tower) / (count - tower) * bays, bay = Math.floor(at), part = Math.abs(at - bay - 0.5) * 2;
        const roof = y - nave * (bay === gone ? 0.36 : 1 - 0.1 * Math.abs(bay - gone)) - 9 * wave(x) - 5 * jag(x);
        paint(column, roof, y + 16, MASONRY);
        if (part < 0.68) {
            const head = y - nave * 0.72 + 26 * part * part + 6 * part;
            if (head > roof + 6) paint(column, head, y - 11, AIR);
            else paint(column, 0, y - 11, AIR);
        }
    }
    g.block(x0 - 8, x0 + width + 8);
}

// Bent steel girder jutting freely into the air. It hangs only by its foot.
function girder(g, x, y, length, rise, side) {
    for (let s = 0; s < length; s += CW) {
        const t = s / length, bend = y - rise * t * (1.7 - 0.9 * t);
        paint(g.columns[columnAt(x + side * s)], bend - 3, bend + 4, STEEL);
    }
    g.figure(() => x, () => 4, y - 6, y + 22, STEEL);
}

function ruinen(g) {
    const r = g.r, roll = g.field(150), chip = g.field(17), side = r.chance(0.5) ? 1 : -1;
    const y0 = r.range(308, 340), y1 = clamp(y0 + r.range(-32, 32), 304, 344);
    const c = 540 + r.range(-36, 36), street = Math.round(r.range(312, 334));
    const pit = r.range(88, 106), deep = r.range(84, 104), half = g.variant === 0 ? r.range(84, 98) : g.variant === 1 ? r.range(118, 136) : pit + 34;
    g.shape(x => {
        let y = mix(x < c ? y0 : y1, street, smooth(x < c ? (x - g.starts[0] - 50) / 60 : (g.starts[1] - 50 - x) / 60));
        y += (5 * roll(x) + 2 * chip(x)) * smooth(Math.abs(x - c) / 260 - 0.7) - rim(x, 58, 42);
        if (g.variant === 2) {
            // Bomb crater with a thrown-up rim
            const t = Math.abs(x - c) / pit;
            y += t < 1 ? deep * (1 - t * t) - 15 * t * t : -15 * smooth((1.5 - t) / 0.5);
        }
        return y;
    });
    g.pads(y0, y1, 40);
    g.raise(SOIL);
    const base = g.field(90), lens = g.field(56);
    g.below(x => 446 + 16 * base(x), 14, ROCK);
    g.seam(x => 396 + 14 * base(x + 300), x => 17 * lens(x) + 5, 40, ROCK);

    // From the centre outwards: main building, then alternately cellar hole, house and rubble, as long as there is room.
    if (g.variant === 0) {
        const width = Math.round(half) * 2;
        cellar(g, c - half * 0.62, c + half * 0.3, street + 16, r.range(36, 42), false, side);
        minster(g, c - half, width, street, side);
    } else if (g.variant === 1) {
        const parts = r.int(3, 4), width = 2 * half / parts;
        for (let n = 0; n < parts; ++n) {
            const x = c - half + n * width, storey = r.int(29, 34), low = r.range(0.25, 0.5), lean = r.chance(0.5), wide = 2 * Math.round(width / 2) - 6;
            if (n % 2 === 0) cellar(g, x + 8, x + wide - 8, street + 14, r.range(34, 40), false, side);
            shell(g, x, wide, r.int(2, 4), street, storey, t => mix(low, 1.05, smooth((lean ? t : 1 - t) * 1.5)));
        }
    } else {
        for (let way = -1; way <= 1; way += 2) {
            // Cut-open cellars in the crater wall
            const wall = c + way * pit * 0.72, length = r.range(52, 68), y = street + r.range(18, 26);
            for (let i = columnAt(wall); Math.abs(centerOf(i) - wall) < length; i += way) {
                over(g.columns[i], y - 7, y + 44, MASONRY);
                if (Math.abs(centerOf(i) - wall) < length - 7) paint(g.columns[i], y, y + 37, AIR);
            }
        }
        rubble(g, c + r.range(-14, 14), g.top[columnAt(c)] + 4, r.range(34, 46), r.range(18, 28));
        const foot = c - side * (pit + 4);
        girder(g, foot, g.top[columnAt(foot)] + 6, r.range(62, 82), r.range(14, 34), side);
        g.block(c - pit - 14, c + pit + 14);
    }
    for (let way = -1; way <= 1; way += 2) {
        const start = g.starts[way < 0 ? 0 : 1];
        let at = c + way * (half + 14), step = r.int(0, 2);
        for (let n = 0; n < 6; ++n, ++step) {
            const room = Math.abs(start - at) - PAD - 14;
            if (room < 30) break;
            const kind = step % 3;
            let wide = 0;
            if (kind === 0 && room > 78) {
                wide = Math.min(room, r.range(78, 96));
                const from = way < 0 ? at - wide : at;
                cellar(g, from + 8, from + wide - 8, street + 2, r.range(26, 32), true, way);
            } else if (kind === 1 && room > 46) {
                wide = 2 * Math.round(Math.min(room, r.range(54, 80)) / 2);
                const lean = r.chance(0.5), low = r.range(0.1, 0.4), storey = r.int(29, 33);
                shell(g, way < 0 ? at - wide : at, wide, r.int(2, 3), street, storey, t => mix(low, 1.05, smooth((lean ? t : 1 - t) * 1.3)));
            } else {
                wide = Math.min(room, r.range(46, 70));
                rubble(g, at + way * wide / 2, street + 3, wide / 2 + 6, r.range(16, 30));
            }
            at += way * (wide + 12);
        }
        // Remains of a wall behind the start position, if there is still town there
        const back = way < 0 ? start : W - start;
        if (back > 190) {
            const wide = 2 * r.int(18, 26), x = way < 0 ? start - PAD - 24 - wide : start + PAD + 24, level = Math.round(g.top[columnAt(x + wide / 2)]) + 3;
            shell(g, x, wide, r.int(1, 2), level, 30, t => mix(0.2, 1, way < 0 ? t : 1 - t));
        }
    }
}

const BUILDERS = { alpen: alpen, arktis: arktis, wueste: wueste, stadt: stadt, huegel: huegel, vulkan: vulkan, fjord: fjord, mond: mond, wald: wald, ruinen: ruinen };

// --- Start positions and decoration ----------------------------------------------

// How well is x suited as a start position? Unevenness, smaller is better, -1 = not at all.
function unevenness(terrain, x, level) {
    const y = terrain.surfaceAt(x);
    if (y < SKY || y > level - 30) return -1;
    let worst = 0;
    for (let i = columnAt(x - PAD); i <= columnAt(x + PAD); ++i) {
        const s = terrain.columns[i][0];
        if (s[2] === MASONRY || s[2] === STEEL) return -1;
        worst = Math.max(worst, Math.abs(s[0] - y));
    }
    const tilt = Math.abs(terrain.slopeAt(x, y, 34));
    return worst > 9 || tilt >= 9 ? -1 : worst + tilt;
}

function findStarts(terrain, wanted, level, span) {
    const most = span[1] + SHIFT;
    const found = [];
    for (let n = 0; n < 2; ++n) {
        const low = n === 0 ? START_MIN : Math.max(W - most, W - found[0] - 40);
        const high = n === 0 ? most : Math.min(W - START_MIN, W - found[0] + 40);
        let best = -1, value = 0;
        for (let step = 0 - SHIFT; step <= SHIFT; step += 2) {
            const x = wanted[n] + step, rough = x < low || x > high ? -1 : unevenness(terrain, x, level);
            if (rough < 0) continue;
            const cost = rough + Math.abs(step) * 0.15;
            if (best < 0 || cost < value) {
                best = x;
                value = cost;
            }
        }
        if (best < 0) return null;
        found.push(best);
    }
    return Math.abs(terrain.surfaceAt(found[0]) - terrain.surfaceAt(found[1])) <= 90 ? found : null;
}

function decorate(g, terrain, land, starts, level) {
    const r = g.r, list = [], kinds = DECOR[land.id], wanted = r.int(18, 25) + (land.id === "wald" ? 14 : 0);
    for (let n = 0; n < g.extra.length; ++n) {
        const x = g.extra[n].x;
        list.push({ kind: g.extra[n].kind, x: x, y: terrain.surfaceAt(x), scale: 1 });
    }
    // Groups look more natural than an even spread.
    let middle = 0, kind = kinds[0], left = 0;
    for (let n = 0; n < (land.id === "wald" ? 320 : 160) && list.length < wanted; ++n) {
        if (left === 0) {
            middle = r.int(12, W - 12);
            kind = r.pick(kinds);
            left = kind === "tanne" || kind === "laubbaum" ? r.int(2, 5) : r.int(1, 2);
        }
        --left;
        const x = 2 * Math.floor((middle + r.range(-34, 34)) / 2) + 1;
        if (x < 9 || x > W - 9) continue;
        const y = terrain.surfaceAt(x), material = terrain.columns[columnAt(x)][0][2];
        const single = kind === "sonde" || kind === "fahne";
        if (Math.abs(x - starts[0]) < 48 || Math.abs(x - starts[1]) < 48 || y > level - 8 || y < 70) continue;
        if (material === STEEL || material === MASONRY || Math.abs(terrain.slopeAt(x, y, 8)) > (kind === "tanne" || kind === "jungtanne" ? 34 : 22)) continue;
        // On tips and edges nothing would have grip
        if (Math.max(terrain.surfaceAt(x - 9), terrain.surfaceAt(x + 9)) - y > 11) continue;
        if (g.blocked.some(b => x > b[0] && x < b[1])) continue;
        if (list.some(d => Math.abs(d.x - x) < (d.kind === kind ? 14 : 20) || (single && d.kind === kind))) continue;
        list.push({ kind: kind, x: x, y: y, scale: r.int(8, 13) / 10 });
    }
    return list.sort((a, b) => a.x - b.x);
}

function mirror(g) {
    g.columns.reverse();
    g.starts = [W - g.starts[1], W - g.starts[0]];
    for (let n = 0; n < g.blocked.length; ++n) g.blocked[n] = [W - g.blocked[n][1], W - g.blocked[n][0]];
    for (let n = 0; n < g.extra.length; ++n) g.extra[n].x = W - g.extra[n].x;
}

// Gentle plain as a last fallback in case no attempt yields fair start positions.
function plain(g) {
    g.level = H;
    g.shape(x => 330 - 90 * bump(x, 540, 250));
    g.raise(SOIL);
    g.below(() => 430, 30, ROCK);
}

// At most ROOM sections at the start, so that craters can still split the columns: the thinnest
// embedded layer merges into its neighbouring layer. Air is never created or removed in the process.
function thinOut(columns) {
    for (let i = 0; i < N; ++i) {
        const column = columns[i];
        while (column.length > ROOM) {
            let best = -1;
            for (let k = 0; k < column.length - 1; ++k) {
                const s = column[k], lower = column[k + 1][0] === s[1] && k + 1 < column.length - 1, upper = k > 0 && column[k - 1][1] === s[0];
                const into = upper ? column[k - 1][2] : lower ? column[k + 1][2] : BEDROCK;
                if (into < MASONRY && s[2] < MASONRY && (best < 0 || s[1] - s[0] < column[best][1] - column[best][0])) best = k;
            }
            if (best < 0) break;
            const s = column[best], upper = best > 0 && column[best - 1][1] === s[0];
            paint(column, s[0], s[1], column[upper ? best - 1 : best + 1][2]);
        }
    }
}

// How many columns have lost solid parts while settling? Structures and ceilings should stand.
function collapsed(before, after) {
    let count = 0;
    for (let i = 0; i < N; ++i) {
        let sum = 0;
        for (let k = 0; k < before[i].length; ++k) if (before[i][k][2] !== SOIL) sum += before[i][k][0] * before[i][k][0] - before[i][k][1] * before[i][k][1];
        for (let k = 0; k < after[i].length; ++k) if (after[i][k][2] !== SOIL) sum -= after[i][k][0] * after[i][k][0] - after[i][k][1] * after[i][k][1];
        if (sum !== 0) ++count;
    }
    return count;
}

export function generate(landId, seed) {
    const land = landFor(landId, seed), number = LANDS.concat(MORE_LANDS).indexOf(land) + 1, variant = hash(seed, number, 77) % 3;
    const span = START_SPAN[land.id];
    for (let attempt = 0; ; ++attempt) {
        const g = bench(hash(seed, number, attempt), variant, span);
        if (attempt < ATTEMPTS) BUILDERS[land.id](g);
        else plain(g);
        if (g.r.chance(0.5)) mirror(g);
        thinOut(g.columns);
        const terrain = createTerrain(g.columns, land);
        terrain.settle();
        const starts = findStarts(terrain, g.starts, land.hazard ? g.level : H, span);
        if (attempt < ATTEMPTS && (!starts || !validColumns(terrain.columns) || collapsed(g.columns, terrain.columns) > FRAGILE)) continue;
        const level = land.hazard ? g.level : H;
        return {
            land: land.id,
            columns: terrain.columns,
            hazard: land.hazard ? { kind: land.hazard.kind, level: level, damage: land.hazard.damage } : null,
            starts: starts,
            decor: decorate(g, terrain, land, starts, level)
        };
    }
}

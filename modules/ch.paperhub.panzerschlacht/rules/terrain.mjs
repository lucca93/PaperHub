// IRON WALL: terrain made of vertical columns, destructible.
//
// A column is a list [top, bottom, material] sorted from top to bottom (integers,
// top is inclusive, bottom exclusive). y grows downwards. Column i covers x from 2i to 2i + 2.
// At the very bottom there is always BEDROCK down to H.
//
//   W, H, CW, N, MAX_SECTIONS, BEDROCK_MIN
//   AIR (0), SOIL, ROCK, ICE, MASONRY, STEEL, WALL, BEDROCK
//   CRATER[material]         share of the crater radius that takes effect in this material
//   columnAt(x)              column number for x, limited to 0 .. N-1
//   createTerrain(columns, land)   takes over a copy; land = { slip } (entry from LANDS)
//   restoreTerrain(data, land)     terrain from serialize(), null for any invalid content
//   validColumns(columns)    true if all rules from the design are kept
//   paint(column, top, bottom, material)   only for generation: overwrites, AIR deletes
//
// Terrain object:
//   columns                  columns, read only
//   revision                 increases with every real change
//   dirty                    [from, to] of all columns that have changed since clean(), or null
//   clean()                  resets dirty
//   surfaceAt(x)             highest top edge of the column (roof, bridge, mountain)
//   groundBelow(x, y)        ground for something that is at height y: from the air the next top edge
//                            downwards. If (x, y) is in the ground, the top edge of this ground above it
//                            (driving uphill: rise = y - groundBelow(x + step, y)). In tunnels it finds
//                            the tunnel floor, never the roof. Always returns a number.
//   ceilingAbove(x, y)       bottom edge of the next ceiling above y, -Infinity under open sky
//   slopeAt(x, y, half)      incline of the ground in degrees over x - half .. x + half (default 12),
//                            positive = rises to the right
//   materialAt(x, y)         material or AIR. To the sides of and above the world AIR, below it BEDROCK
//   solidAt(x, y)            true if there is no AIR there
//   carve(x, y, r)           crater. -> [from, to] or null. Call settle() afterwards
//   fill(from, to, top, bottom, material)   fills only the air in the columns from .. to (both
//                            inclusive) between top and bottom. -> [from, to] or null
//   settle()                 let it slide until at rest. -> [from, to] of all columns that have changed
//                            since the last settle() (craters and fill included),
//                            or null. A second call never changes anything.
//   serialize()              plain data for the save

import { atan2Deg } from "./det.mjs"

export const W = 1080;
export const H = 520;
export const CW = 2;
export const N = 540;
export const MAX_SECTIONS = 12;
export const BEDROCK_MIN = 14;

export const AIR = 0;
export const SOIL = 1;
export const ROCK = 2;
export const ICE = 3;
export const MASONRY = 4;
export const STEEL = 5;
export const WALL = 6;
export const BEDROCK = 7;

export const CRATER = Object.freeze([0, 1, 0.6, 1, 0.8, 0.75, 0.45, 0]);

const SPAN = 60;        // this many columns everything except STEEL carries itself
const CRUMB = 3;        // thinner remains of solid materials crumble on impact
const SWEEPS = 4000;    // safeguard, is never reached: every rearrangement lowers the potential energy

export function columnAt(x) {
    const i = Math.floor(x / CW);
    return i > 0 ? (i < N ? i : N - 1) : 0;
}

// Merges flush sections of the same material.
function join(column) {
    for (let k = column.length - 1; k > 0; --k) {
        if (column[k - 1][2] === column[k][2] && column[k - 1][1] >= column[k][0]) {
            column[k - 1][1] = column[k][1];
            column.splice(k, 1);
        }
    }
}

// A crater can split a column beyond the permitted number: the thinnest remnant crumbles.
function limit(column) {
    while (column.length > MAX_SECTIONS) {
        let thin = 0;
        for (let k = 1; k < column.length - 1; ++k) {
            if (column[k][1] - column[k][0] < column[thin][1] - column[thin][0]) thin = k;
        }
        column.splice(thin, 1);
    }
}

export function paint(column, top, bottom, material) {
    const bed = column[column.length - 1][0];
    const a = Math.max(0, Math.round(top)), b = Math.min(bed, Math.round(bottom));
    if (!(a < b)) return;
    const next = [];
    let placed = material === AIR;
    for (let k = 0; k < column.length; ++k) {
        const s = column[k];
        if (s[0] < a) next.push([s[0], Math.min(s[1], a), s[2]]);
        if (!placed && s[1] > a) {
            next.push([a, b, material]);
            placed = true;
        }
        if (s[1] > b) next.push([Math.max(s[0], b), s[1], s[2]]);
    }
    column.length = 0;
    for (let k = 0; k < next.length; ++k) column.push(next[k]);
    join(column);
}

function isWhole(value) {
    return typeof value === "number" && Math.floor(value) === value;
}

function validColumn(column) {
    if (!Array.isArray(column) || column.length < 1 || column.length > MAX_SECTIONS) return false;
    const last = column.length - 1;
    for (let k = 0; k <= last; ++k) {
        const s = column[k];
        if (!Array.isArray(s) || s.length !== 3 || !isWhole(s[0]) || !isWhole(s[1]) || !isWhole(s[2])) return false;
        if (s[0] < 0 || s[0] >= s[1] || s[1] > H || s[2] < SOIL || s[2] > BEDROCK) return false;
        if ((s[2] === BEDROCK) !== (k === last)) return false;
        if (k > 0) {
            const above = column[k - 1];
            if (above[1] > s[0] || (above[1] === s[0] && above[2] === s[2])) return false;
        }
    }
    return column[last][1] === H && H - column[last][0] >= BEDROCK_MIN;
}

export function validColumns(columns) {
    if (!Array.isArray(columns) || columns.length !== N) return false;
    for (let i = 0; i < N; ++i) if (!validColumn(columns[i])) return false;
    return true;
}

export function createTerrain(source, land) {
    const slip = land && land.slip >= 1 ? Math.floor(land.slip) : 4;
    const columns = [];
    for (let i = 0; i < N; ++i) {
        const column = [];
        for (let k = 0; k < source[i].length; ++k) column.push([source[i][k][0], source[i][k][1], source[i][k][2]]);
        join(column);
        columns.push(column);
    }

    let pending = null;     // changes since the last settle()
    let moved = 0;          // amount of the last rearrangement by pile()

    const terrain = {
        columns: columns,
        revision: 1,
        dirty: [0, N - 1],
        clean: clean,
        surfaceAt: surfaceAt,
        groundBelow: groundBelow,
        ceilingAbove: ceilingAbove,
        slopeAt: slopeAt,
        materialAt: materialAt,
        solidAt: solidAt,
        carve: carve,
        fill: fill,
        settle: settle,
        serialize: serialize
    };
    return terrain;

    function widen(range, from, to) {
        return range ? [Math.min(range[0], from), Math.max(range[1], to)] : [from, to];
    }

    function touched(from, to) {
        ++terrain.revision;
        terrain.dirty = widen(terrain.dirty, from, to);
        pending = widen(pending, from, to);
    }

    function clean() {
        terrain.dirty = null;
    }

    // --- Reading -----------------------------------------------------------

    function surfaceAt(x) {
        return columns[columnAt(x)][0][0];
    }

    function groundBelow(x, y) {
        const column = columns[columnAt(x)];
        let k = 0;
        while (k < column.length - 1 && column[k][1] <= y) ++k;
        if (column[k][0] < y) while (k > 0 && column[k - 1][1] === column[k][0]) --k;
        return column[k][0];
    }

    function ceilingAbove(x, y) {
        const column = columns[columnAt(x)];
        let found = -Infinity;
        for (let k = 0; k < column.length && column[k][0] < y; ++k) found = Math.min(y, column[k][1]);
        return found;
    }

    function slopeAt(x, y, half) {
        const reach = half > 0 ? half : 12;
        const left = Math.max(1, x - reach), right = Math.min(W - 1, x + reach);
        return atan2Deg(groundBelow(left, y) - groundBelow(right, y), right - left);
    }

    function materialAt(x, y) {
        if (!(x >= 0 && x < W)) return AIR;
        if (y >= H) return BEDROCK;
        const column = columns[Math.floor(x / CW)];
        for (let k = 0; k < column.length; ++k) {
            if (y < column[k][0]) return AIR;
            if (y < column[k][1]) return column[k][2];
        }
        return AIR;
    }

    function solidAt(x, y) {
        return materialAt(x, y) !== AIR;
    }

    // --- Changing ----------------------------------------------------------

    function carve(x, y, r) {
        if (!(r > 0) || !(r < 4 * W) || !(x > -4 * W && x < 4 * W) || !(y > -4 * W && y < 4 * W)) return null;
        const first = Math.max(0, Math.floor((x - r - 1) / CW)), last = Math.min(N - 1, Math.ceil((x + r - 1) / CW));
        const tops = [], bottoms = [];
        let from = -1, to = -1;
        for (let i = first; i <= last; ++i) {
            const dx = 2 * i + 1 - x;
            for (let m = SOIL; m < BEDROCK; ++m) {
                const radius = r * CRATER[m], rest = radius * radius - dx * dx;
                const half = rest > 0 ? Math.sqrt(rest) : 0;
                tops[m] = Math.round(y - half);
                bottoms[m] = half > 0 ? Math.round(y + half) : tops[m];
            }
            if (carveColumn(columns[i], tops, bottoms)) {
                limit(columns[i]);
                if (from < 0) from = i;
                to = i;
            }
        }
        if (from < 0) return null;
        touched(from, to);
        return [from, to];
    }

    function carveColumn(column, tops, bottoms) {
        let changed = false;
        for (let k = column.length - 2; k >= 0; --k) {
            const s = column[k], m = s[2], a = Math.max(s[0], tops[m]), b = Math.min(s[1], bottoms[m]);
            if (a >= b) continue;
            changed = true;
            const least = m === SOIL ? 1 : CRUMB;
            const upper = a - s[0] >= least, lower = s[1] - b >= least;
            if (upper && lower) {
                column.splice(k + 1, 0, [b, s[1], m]);
                s[1] = a;
            } else if (upper) s[1] = a;
            else if (lower) s[0] = b;
            else column.splice(k, 1);
        }
        return changed;
    }

    function fill(from, to, top, bottom, material) {
        if (!(material >= SOIL && material < BEDROCK)) return null;
        const a = Math.max(0, Math.round(top)), b = Math.min(H, Math.round(bottom));
        if (!(a < b)) return null;
        let first = -1, last = -1;
        for (let i = Math.max(0, Math.floor(from)); i <= Math.min(N - 1, Math.floor(to)); ++i) {
            const column = columns[i];
            let ceiling = a, changed = false;
            for (let k = 0; k < column.length && ceiling < b; ++k) {
                const floor = Math.min(b, column[k][0]), under = column[k][1];
                if (ceiling < floor && column.length < MAX_SECTIONS) {
                    column.splice(k, 0, [ceiling, floor, material]);
                    changed = true;
                    ++k;
                }
                ceiling = Math.max(ceiling, under);
            }
            if (!changed) continue;
            join(column);
            if (first < 0) first = i;
            last = i;
        }
        if (first < 0) return null;
        touched(first, last);
        return [first, last];
    }

    // --- Sliding down --------------------------------------------------------

    function settle() {
        drop();
        slide();
        const range = pending;
        pending = null;
        return range;
    }

    // Lets everything fall that is not held. The distance to the support (in columns) spreads out
    // from the standing parts: sideways only through solid materials, upwards through everything that
    // rests on them, downwards only solid materials hang. The way through STEEL costs nothing.
    function drop() {
        const held = [];
        let loose = 0;
        for (let i = 0; i < N; ++i) {
            const column = columns[i], marks = [];
            let k = column.length - 1;
            marks[k] = 0;
            while (k > 0 && column[k - 1][1] === column[k][0]) marks[--k] = 0;
            loose += k;
            while (k > 0) marks[--k] = -1;
            held.push(marks);
        }
        if (loose === 0) return;

        let level = [], further = [];
        for (let i = 0; i < N; ++i) {
            if (held[i][0] === 0) continue;
            if (i > 0) level.push(i - 1);
            if (i < N - 1) level.push(i + 1);
        }
        // Start: standing solid sections next to columns with loose parts, as pairs [column, k].
        const starts = level;
        level = [];
        for (let n = 0; n < starts.length; ++n) {
            const i = starts[n], marks = held[i];
            for (let k = marks.length - 1; k >= 0 && marks[k] === 0; --k) if (columns[i][k][2] !== SOIL) level.push(i, k);
        }
        for (let distance = 0; distance <= SPAN; ++distance) {
            for (let n = 0; n < level.length; n += 2) {
                const i = level[n], k = level[n + 1];
                if (held[i][k] !== distance) continue;
                const column = columns[i], s = column[k];
                if (k > 0 && column[k - 1][1] === s[0]) reach(i, k - 1, distance, level);
                if (s[2] === SOIL) continue;
                if (k < column.length - 1 && column[k + 1][0] === s[1] && column[k + 1][2] !== SOIL) reach(i, k + 1, distance, level);
                if (i > 0) spread(i - 1, s, distance);
                if (i < N - 1) spread(i + 1, s, distance);
            }
            level = further;
            further = [];
        }

        for (let i = 0; i < N; ++i) if (held[i][0] === -1 || held[i].indexOf(-1) > 0) fall(i, held[i]);

        function reach(i, k, distance, list) {
            const before = held[i][k];
            if (before !== -1 && before <= distance) return;
            held[i][k] = distance;
            list.push(i, k);
        }

        function spread(i, s, distance) {
            const column = columns[i];
            for (let k = 0; k < column.length && column[k][0] < s[1]; ++k) {
                if (column[k][1] <= s[0] || column[k][2] === SOIL) continue;
                if (column[k][2] === STEEL) reach(i, k, distance, level);
                else if (distance < SPAN) reach(i, k, distance + 1, further);
            }
        }
    }

    function fall(i, marks) {
        const column = columns[i];
        let moved = false;
        for (let k = column.length - 2; k >= 0; --k) {
            const depth = column[k + 1][0] - column[k][1];
            if (marks[k] !== -1 || depth === 0) continue;
            column[k][0] += depth;
            column[k][1] += depth;
            moved = true;
        }
        if (!moved) return;
        join(column);
        touched(i, i);
    }

    // Levels slopes that are too steep, alternately running through to the right and to the left.
    function slide() {
        let from = 0, to = N - 1;
        for (let sweep = 0; sweep < SWEEPS; ++sweep) {
            let first = N, last = -1;
            const step = sweep % 2 === 0 ? 1 : -1;
            for (let i = step > 0 ? from : to; i >= from && i <= to; i += step) {
                const right = shed(i, 1), left = shed(i, -1);
                if (right < 0 && left < 0) continue;
                first = Math.min(first, left < 0 ? i : left);
                last = Math.max(last, right < 0 ? i : right);
            }
            if (last < 0) return;
            touched(first, last);
            from = Math.max(0, first - 1);
            to = Math.min(N - 1, last + 1);
        }
    }

    // Section on which something lands that comes sideways into the column at height y.
    function ground(column, y) {
        let q = 0;
        while (column[q][1] < y) ++q;
        return q;
    }

    // Lets earth slide from the free top edges of column i towards side until they are flat enough
    // there. The earth rolls over the whole steep slope up to the first column that can hold it.
    // Every rearrangement goes from top to bottom, so this always ends.
    // -> changed column furthest away, or -1
    function shed(i, side) {
        const source = columns[i];
        let far = -1;
        if (i + side < 0 || i + side >= N) return far;
        for (let k = source.length - 2; k >= 0; --k) {
            const s = source[k];
            if (s[2] !== SOIL || (k > 0 && source[k - 1][1] === s[0])) continue;
            while (s[0] < s[1]) {
                const top = s[0], near = i + side, q = ground(columns[near], top), drop = columns[near][q][0] - top;
                if (drop <= slip) break;
                let foot = near, at = q, height = top + drop, room = 0;
                while (room === 0) {
                    const next = foot + side;
                    if (next < 0 || next >= N) {
                        room = H;
                        break;
                    }
                    const p = ground(columns[next], height), depth = columns[next][p][0] - height;
                    if (depth < slip) room = slip - depth;
                    else {
                        foot = next;
                        at = p;
                        height += depth;
                    }
                }
                const half = Math.floor((drop - slip + 1) / 2);
                const amount = foot === near ? half : Math.min(drop - slip, room, Math.floor((height - top) / 2));
                if (!pile(foot, at, Math.min(amount, s[1] - top))) {
                    foot = near;
                    if (!pile(foot, q, Math.min(half, s[1] - top))) break;
                }
                s[0] += moved;
                far = far < 0 ? foot : side > 0 ? Math.max(far, foot) : Math.min(far, foot);
            }
            if (s[0] === s[1]) source.splice(k, 1);
        }
        return far;
    }

    // Puts earth on section k, under a ceiling at least one unit of air remains.
    function pile(i, k, amount) {
        const column = columns[i], s = column[k];
        moved = k > 0 ? Math.min(amount, s[0] - column[k - 1][1] - 1) : amount;
        if (moved < 1) return false;
        if (s[2] === SOIL) s[0] -= moved;
        else if (column.length < MAX_SECTIONS) column.splice(k, 0, [s[0] - moved, s[0], SOIL]);
        else return false;
        return true;
    }

    function serialize() {
        const list = [];
        for (let i = 0; i < N; ++i) {
            const flat = [];
            for (let k = 0; k < columns[i].length; ++k) flat.push(columns[i][k][0], columns[i][k][1], columns[i][k][2]);
            list.push(flat);
        }
        return { version: 1, columns: list };
    }
}

export function restoreTerrain(data, land) {
    if (!data || typeof data !== "object" || data.version !== 1) return null;
    if (!Array.isArray(data.columns) || data.columns.length !== N) return null;
    const columns = [];
    for (let i = 0; i < N; ++i) {
        const flat = data.columns[i];
        if (!Array.isArray(flat) || flat.length === 0 || flat.length % 3 !== 0 || flat.length > 3 * MAX_SECTIONS) return null;
        const column = [];
        for (let k = 0; k < flat.length; k += 3) column.push([flat[k], flat[k + 1], flat[k + 2]]);
        columns.push(column);
    }
    return validColumns(columns) ? createTerrain(columns, land) : null;
}

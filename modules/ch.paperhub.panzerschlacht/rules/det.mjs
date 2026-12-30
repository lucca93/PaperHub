// IRON WALL: arithmetic with the same result everywhere.
//
// Math.sin, Math.atan2, Math.pow etc. may differ in the last digit depending on the JavaScript
// environment. Here only + - * / and Math.floor/abs/imul are used, which is precisely specified.
//
//   sin(deg), cos(deg)       angles in degrees, exactly 0, 0.5, 1 at the usual points (error < 1e-9)
//   atan2Deg(dy, dx)         angle in degrees, -180 < w <= 180, atan2Deg(0, 0) = 0 (error < 1e-7)
//   random(seed)             -> function r() with 0 <= value < 1 (mulberry32), plus
//                               r.state()       state as a number; random(r.state()) resumes exactly there
//                               r.range(a, b)   decimal number a <= z < b
//                               r.int(a, b)     integer a <= z <= b
//                               r.chance(p)     true with probability p
//                               r.pick(list)    one entry of the list
//   hash(a, b, c)            well mixed integer 0 .. 2^32-1 from up to three integers,
//                            to derive independent seeds: random(hash(seed, round, turn))
//   noise(x, seed)           continuous noise -1 .. 1, lattice spacing 1
//   wave(seed)               -> function x => noise(x, seed), fast for ascending x

const RAD = 3.141592653589793 / 180;

// Taylor series, only used for -45 .. 45 degrees.
function sinSmall(degrees) {
    const a = degrees * RAD, q = a * a;
    return a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110)))));
}

function cosSmall(degrees) {
    const a = degrees * RAD, q = a * a;
    return 1 - q / 2 * (1 - q / 12 * (1 - q / 30 * (1 - q / 56 * (1 - q / 90 * (1 - q / 132)))));
}

export function sin(degrees) {
    const turn = degrees - 360 * Math.floor(degrees / 360);
    const quarter = Math.floor((turn + 45) / 90);
    const rest = turn - 90 * quarter;
    if (rest === 30 || rest === -30) {
        // The round values lie in the even quadrant (30, 150, 210, 330 degrees).
        if (quarter % 2 === 0) return (quarter % 4 === 0) === (rest > 0) ? 0.5 : -0.5;
    }
    switch (quarter % 4) {
    case 0: return sinSmall(rest);
    case 1: return cosSmall(rest);
    case 2: return 0 - sinSmall(rest);
    default: return 0 - cosSmall(rest);
    }
}

export function cos(degrees) {
    return sin(degrees + 90);
}

// atan for 0 <= t <= 1. Halving the angle twice keeps the series short.
function atanUnit(t) {
    let z = t / (1 + Math.sqrt(1 + t * t));
    z = z / (1 + Math.sqrt(1 + z * z));
    const q = z * z;
    return 4 * z * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q * (1 / 11 - q / 13))))));
}

export function atan2Deg(dy, dx) {
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax === 0 && ay === 0) return 0;
    let angle;
    if (ax === ay) angle = 45;
    else if (ay < ax) angle = atanUnit(ay / ax) / RAD;
    else angle = 90 - atanUnit(ax / ay) / RAD;
    if (dx < 0) angle = 180 - angle;
    return dy < 0 ? 0 - angle : angle;
}

export function random(seed) {
    let state = seed >>> 0;
    function next() {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    next.state = () => state;
    next.range = (a, b) => a + (b - a) * next();
    next.int = (a, b) => a + Math.floor((b - a + 1) * next());
    next.chance = p => next() < p;
    next.pick = list => list[Math.floor(list.length * next())];
    return next;
}

export function hash(a, b, c) {
    // One mixing round per number. Written out because terrain generation spends most of its time here.
    let h = (a | 0) ^ 0x2f6e2b1;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 16), 31) + (b | 0) + 0x3c6ef372 | 0;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 16), 31) + (c | 0) + 0x1b873593 | 0;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
}

export function noise(x, seed) {
    const cell = Math.floor(x), t = x - cell;
    const a = hash(cell, seed, 7) / 2147483648 - 1;
    const b = hash(cell + 1, seed, 7) / 2147483648 - 1;
    return a + (b - a) * t * t * (3 - 2 * t);
}

// Remembers the last lattice cell: neighbouring columns almost always lie in the same one.
export function wave(seed) {
    let cell = NaN, a = 0, b = 0;
    return x => {
        const at = Math.floor(x), t = x - at;
        if (at !== cell) {
            a = at === cell + 1 ? b : hash(at, seed, 7) / 2147483648 - 1;
            b = hash(at + 1, seed, 7) / 2147483648 - 1;
            cell = at;
        }
        return a + (b - a) * t * t * (3 - 2 * t);
    };
}

// The battlefield: maps per terrain, paths, lines of sight, cover and the shapes of announced attacks.
// Tiles are { x, y } with 0–8, row 0 at the top. Distance counts in eight directions.

import { chance, pick, roll, shuffle, weighted, whole } from "./kern.mjs"
import { COST, FIELD, OBJECT } from "./balance/kampf.mjs"
import { objectOf } from "./data/faehigkeiten.mjs"

export const CELLS = FIELD * FIELD
export const cellOf = (x, y) => y * FIELD + x
export const inside = (x, y) => x >= 0 && y >= 0 && x < FIELD && y < FIELD
export const gap = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]
// The same directions one by one, because destructuring is expensive in Qt
const DX = DIRS.map(d => d[0]), DY = DIRS.map(d => d[1])
const HARM = { feuer: true, gift: true, strahlung: true }

// Neighbours per tile as a flat list: tile, plus for diagonal steps the two tiles beside them (otherwise -1)
const NEAR = []
for (let i = 0; i < CELLS; i++) {
    const list = [], x = i % FIELD, y = (i - x) / FIELD
    for (const [dx, dy] of DIRS) if (inside(x + dx, y + dy)) list.push(cellOf(x + dx, y + dy), dx && dy ? cellOf(x + dx, y) : -1, dx && dy ? cellOf(x, y + dy) : -1)
    NEAR.push(list)
}

export function emptySeen() { const rows = []; for (let i = 0; i < CELLS; i++) rows.push(null); return rows }

// ---- Grid: built once per question from the fight, afterwards only read
//   solid 0 free, 1 blocks the way, 2 also blocks sight · cover cover of the obstacle 0–2 · unit id · rough, smoke, bush, harm: tiles
//   wall: there is cover next to this tile · smokes: there is smoke somewhere · seen: sight questions already answered, one dense list per target (0 open, 1 yes, 2 no)
export function gridOf(b) {
    const solid = [], cover = [], unit = [], rough = [], smoke = [], bush = [], harm = [], wall = []
    let smokes = false
    for (let i = 0; i < CELLS; i++) { solid.push(0); cover.push(0); unit.push(0); rough.push(0); smoke.push(0); bush.push(0); harm.push(0); wall.push(false) }
    for (const o of b.objects) { const i = cellOf(o.x, o.y), c = objectOf(o.kind).cover; solid[i] = c === 2 ? 2 : 1; cover[i] = c; if (c) { const near = NEAR[i]; for (let n = 0; n < near.length; n += 3) wall[near[n]] = true } }
    for (const z of b.zones) {
        const i = cellOf(z.x, z.y)
        if (z.kind === "rauch") { smoke[i] = 1; smokes = true }
        else if (z.kind === "busch") { bush[i] = 1; rough[i] = 1 }
        else if (z.kind === "schlamm") rough[i] = 1
        else if (HARM[z.kind]) harm[i]++
    }
    for (const u of b.units) if (u.hp > 0) unit[cellOf(u.x, u.y)] = u.uid
    return { solid, cover, unit, rough, smoke, bush, harm, wall, smokes, seen: emptySeen() }
}
export const isFree = (g, x, y) => inside(x, y) && g.solid[cellOf(x, y)] === 0 && g.unit[cellOf(x, y)] === 0
// Step from a to b: target free, not diagonally between two full obstacles
const opens = (g, x, y, dx, dy) => dx === 0 || dy === 0 || g.solid[cellOf(x + dx, y)] !== 2 || g.solid[cellOf(x, y + dy)] !== 2

// ---- Paths. how: { ap, free: free steps, slow: factor in frost, light: mud and bush count as normal, first: surcharge on the first step, brave: does not shy away from harmful tiles, through: units block nothing }
// Result: cost[i] action points (99 = unreachable), prev[i] previous tile. At equal price the path with fewer harmful tiles wins.
export function reach(g, from, how) {
    const cost = [], prev = [], key = [], start = cellOf(from.x, from.y), slow = how.slow || 1, first = how.first || 0, solid = g.solid, unit = g.unit, harm = g.harm, rough = g.rough, through = !!how.through, light = !!how.light, brave = !!how.brave, most = how.ap
    for (let i = 0; i < CELLS; i++) { cost.push(99); prev.push(-1); key.push(1e6) }
    cost[start] = 0; key[start] = 0
    const queue = [start]
    // Free steps: everything reachable within this many steps costs nothing
    if (how.free > 0 && first <= most) {
        const steps = []
        for (let i = 0; i < CELLS; i++) steps.push(99)
        steps[start] = 0
        for (let head = 0; head < queue.length; head++) {
            const at = queue[head], near = NEAR[at]
            if (steps[at] >= how.free) continue
            for (let i = 0; i < near.length; i += 3) {
                const n = near[i], a = near[i + 1]
                if (steps[n] !== 99 || solid[n] !== 0 || (!through && unit[n] !== 0) || (a >= 0 && solid[a] === 2 && solid[near[i + 2]] === 2)) continue
                steps[n] = steps[at] + 1; cost[n] = first; key[n] = first * 64 + (brave ? 0 : harm[n]) + key[at] % 64; prev[n] = at
                queue.push(n)
            }
        }
    }
    for (let head = 0; head < queue.length; head++) {
        const at = queue[head], near = NEAR[at], base = cost[at] + (at === start ? first : 0), hurt = key[at] % 64
        for (let i = 0; i < near.length; i += 3) {
            const n = near[i], a = near[i + 1]
            if (solid[n] !== 0 || (!through && unit[n] !== 0) || (a >= 0 && solid[a] === 2 && solid[near[i + 2]] === 2)) continue
            const total = base + (rough[n] && !light ? COST.rough : COST.step) * slow
            if (total > most) continue
            const k = total * 64 + hurt + (brave ? 0 : harm[n])
            if (k < key[n]) { key[n] = k; cost[n] = total; prev[n] = at; queue.push(n) }
        }
    }
    return { cost, prev, start }
}
export function pathTo(r, x, y) {
    const out = []
    for (let i = cellOf(x, y); i !== r.start && i >= 0; i = r.prev[i]) out.push({ x: i % FIELD, y: Math.floor(i / FIELD) })
    return out.reverse()
}

// ---- Sight. Both directions always give the same result.
export function sight(g, a, b) {
    const to = b.y * FIELD + b.x, at = a.y * FIELD + a.x
    let row = g.seen[to]
    if (!row) { row = []; for (let i = 0; i < CELLS; i++) row.push(0); g.seen[to] = row }
    if (row[at] === 0) row[at] = look(g, a, b) ? 1 : 2
    return row[at] === 1
}
function look(g, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, m = Math.max(Math.abs(dx), Math.abs(dy))
    if (m <= 1) return m === 0 || opens(g, a.x, a.y, dx, dy)
    const straight = Math.abs(dx) === Math.abs(dy)
    for (let i = 1; i < m; i++) {
        const px = a.x + dx * i / m, py = a.y + dy * i / m, lx = Math.floor(px), ly = Math.floor(py), fx = px - lx, fy = py - ly
        // exactly between two tiles: blocked only if both are blocked
        if (fx === 0.5) { if (g.solid[cellOf(lx, py)] === 2 && g.solid[cellOf(lx + 1, py)] === 2) return false }
        else if (fy === 0.5) { if (g.solid[cellOf(px, ly)] === 2 && g.solid[cellOf(px, ly + 1)] === 2) return false }
        else if (g.solid[cellOf(Math.round(px), Math.round(py))] === 2) return false
    }
    if (straight) for (let i = 0; i < m; i++) if (!opens(g, a.x + Math.sign(dx) * i, a.y + Math.sign(dy) * i, Math.sign(dx), Math.sign(dy))) return false
    return true
}
// Smoke anywhere along the line, also on the tiles of both sides
export function smoky(g, a, b) {
    if (!g.smokes) return false
    const dx = b.x - a.x, dy = b.y - a.y, m = Math.max(Math.abs(dx), Math.abs(dy), 1)
    for (let i = 0; i <= m; i++) if (g.smoke[cellOf(Math.round(a.x + dx * i / m), Math.round(a.y + dy * i / m))]) return true
    return false
}
// The target's cover against an attacker: obstacle directly next to the target, at most 45 degrees off the line of fire
export function coverOf(g, target, from) {
    if (!g.wall[target.y * FIELD + target.x]) return 0
    const ax = from.x - target.x, ay = from.y - target.y, len = ax * ax + ay * ay
    let best = 0
    if (ax * ax <= 1 && ay * ay <= 1) return 0
    for (let i = 0; i < 8; i++) {
        const dx = DX[i], dy = DY[i], x = target.x + dx, y = target.y + dy
        if (x < 0 || y < 0 || x >= FIELD || y >= FIELD) continue
        const c = g.cover[y * FIELD + x]
        if (c <= best) continue
        const dot = ax * dx + ay * dy
        if (dot > 0 && 2 * dot * dot >= len * (dx * dx + dy * dy)) best = c
    }
    return best
}

// ---- Shapes of announced attacks. d supplies the randomness for scattered tiles. trail: the player character's last steps
export function shapeCells(g, from, form, aim, d, trail, parity) {
    const hit = []
    for (let i = 0; i < CELLS; i++) hit.push(false)
    const put = (x, y) => { if (inside(x, y)) hit[cellOf(x, y)] = true }
    const disc = (cx, cy, r) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) put(x, y) }
    const each = fn => { for (let y = 0; y < FIELD; y++) for (let x = 0; x < FIELD; x++) if (fn(x, y)) put(x, y) }
    if (form.kind === "kreis") { const c = form.at === "ziel" ? aim : from; disc(c.x, c.y, form.r) }
    else if (form.kind === "ring") each((x, y) => { const n = Math.max(Math.abs(x - from.x), Math.abs(y - from.y)); return n >= form.from && n <= form.to })
    else if (form.kind === "linie") for (const c of lineCells(g, from, aim)) {
        put(c.x, c.y)
        if (form.w > 1) { if (Math.abs(aim.x - from.x) > Math.abs(aim.y - from.y)) { put(c.x, c.y - 1); put(c.x, c.y + 1) } else { put(c.x - 1, c.y); put(c.x + 1, c.y) } }
    }
    else if (form.kind === "kegel") {
        const ax = aim.x - from.x, ay = aim.y - from.y, len = ax * ax + ay * ay
        each((x, y) => { const bx = x - from.x, by = y - from.y, n = Math.max(Math.abs(bx), Math.abs(by)), dot = ax * bx + ay * by; return n >= 1 && n <= form.len && dot > 0 && dot * dot * 1.55 >= len * (bx * bx + by * by) })
    }
    else if (form.kind === "reihen") { const lo = Math.max(0, Math.min(FIELD - form.n, aim.y - Math.floor(form.n / 2))); each((x, y) => y >= lo && y < lo + form.n) }
    else if (form.kind === "spalten") {
        const s = aim.x < 4 ? 1 : -1, columns = [aim.x, aim.x + s, aim.x + 3 * s, aim.x + 4 * s].slice(0, form.n)
        each(x => columns.includes(x))
    }
    else if (form.kind === "kreuz") each((x, y) => (x === aim.x && Math.abs(y - aim.y) <= form.len) || (y === aim.y && Math.abs(x - aim.x) <= form.len))
    else if (form.kind === "diagonal") each((x, y) => Math.abs(x - aim.x) === Math.abs(y - aim.y) && Math.abs(x - aim.x) <= form.len)
    else if (form.kind === "schach") { const p = form.other && parity !== undefined ? 1 - parity : (aim.x + aim.y) % 2; each((x, y) => (x + y) % 2 === p) }
    else if (form.kind === "streu") {
        const r = form.r || 0, near = []
        disc(aim.x, aim.y, r)
        for (let y = 0; y < FIELD; y++) for (let x = 0; x < FIELD; x++) if (g.solid[cellOf(x, y)] === 0 && !(x === aim.x && y === aim.y)) near.push({ x, y })
        // Near tiles first. In two passes instead of with sort, which orders ties differently in Qt
        const mixed = shuffle(d, near), list = []
        for (let ring = 0; ring < FIELD; ring += 3) for (const c of mixed) if (Math.floor(gap(c, aim) / 3) * 3 === ring) list.push(c)
        for (let i = 0; i < form.n && i < list.length; i++) disc(list[i].x, list[i].y, r)
    }
    else if (form.kind === "spur") { put(aim.x, aim.y); for (const c of trail || []) put(c.x, c.y) }
    else if (form.kind === "haelfte") {
        // The half you can get out of fastest
        const ways = [[5 - aim.x, x => x <= 4], [aim.x - 3, x => x >= 4], [5 - aim.y, (x, y) => y <= 4], [aim.y - 3, (x, y) => y >= 4]].map((w, i) => w.concat([i])).filter(w => w[0] > 0).sort((a, b) => a[0] - b[0] || a[2] - b[2])
        each(ways[0][1])
    }
    const out = []
    for (let i = 0; i < CELLS; i++) if (hit[i] && g.solid[i] !== 2) { const x = i % FIELD, y = (i - x) / FIELD; if (x !== from.x || y !== from.y) out.push({ x, y }) }
    return out
}
// Tiles from from through aim up to the edge or the first full obstacle
export function lineCells(g, from, aim) {
    const dx = aim.x - from.x, dy = aim.y - from.y, m = Math.max(Math.abs(dx), Math.abs(dy)), out = []
    if (m === 0) return out
    for (let i = 1; i <= FIELD; i++) {
        const x = Math.round(from.x + dx * i / m), y = Math.round(from.y + dy * i / m)
        if (!inside(x, y) || g.solid[cellOf(x, y)] === 2) break
        out.push({ x, y })
    }
    return out
}

// ---- Terrain. group: picture group of the obstacles · plans: patterns with weight · full, half: obstacles · zones: [type, chance %, size] · blast: weight of barrel and gas cylinder
export const GROUNDS = {
    strasse: { name: "Strasse", group: "stadt", plans: { strasse: 5, ruine: 3 }, full: ["wrack", "wrack", "mauer", "container"], half: ["sandsack", "kiste", "kiste", "stamm"], zones: [["busch", 35, 2]], blast: ["fass", 45] },
    wald: { name: "Wald", group: "natur", plans: { lichtung: 6, graben: 2 }, full: ["mauer", "saeule", "saeule"], half: ["stamm", "stamm", "fels"], zones: [["busch", 95, 4], ["busch", 60, 3], ["schlamm", 35, 3]], blast: ["gasflasche", 10] },
    gleise: { name: "Gleise", group: "werk", plans: { strasse: 4, halle: 3 }, full: ["container", "container", "wrack"], half: ["kiste", "maschine", "sandsack"], zones: [["schlamm", 20, 2]], blast: ["fass", 60] },
    salz: { name: "Salzpfanne", group: "natur", plans: { lichtung: 4, strasse: 3 }, full: ["wrack", "wrack", "mauer"], half: ["fels", "fels", "kiste"], zones: [["schlamm", 40, 3]], blast: ["gasflasche", 30] },
    halle: { name: "Werkhalle", group: "werk", plans: { halle: 7, ruine: 1 }, full: ["saeule", "saeule", "container"], half: ["maschine", "maschine", "kiste"], zones: [["feuer", 45, 1]], blast: ["fass", 75] },
    flut: { name: "Geflutete Stadt", group: "stadt", plans: { ruine: 5, graben: 3 }, full: ["mauer", "mauer", "container"], half: ["kiste", "stamm", "sandsack"], zones: [["schlamm", 100, 5], ["schlamm", 80, 4], ["gift", 25, 1]], blast: ["gasflasche", 25] },
    fort: { name: "Fort", group: "stadt", plans: { graben: 6, ruine: 3 }, full: ["mauer", "mauer", "wrack"], half: ["sandsack", "sandsack", "kiste"], zones: [["schlamm", 60, 4]], blast: ["fass", 50] },
    glas: { name: "Glasfeld", group: "eis", plans: { lichtung: 5, ruine: 2 }, full: ["saeule", "mauer"], half: ["fels", "fels", "stamm"], zones: [["strahlung", 90, 3], ["strahlung", 50, 2]], blast: ["gasflasche", 15] },
    schnee: { name: "Passhöhe", group: "eis", plans: { lichtung: 4, graben: 3, ruine: 2 }, full: ["mauer", "saeule"], half: ["fels", "fels", "stamm", "kiste"], zones: [["schlamm", 70, 4]], blast: ["gasflasche", 20] },
    labor: { name: "Labor", group: "werk", plans: { halle: 5, ruine: 3 }, full: ["mauer", "saeule", "container"], half: ["maschine", "maschine", "kiste"], zones: [["gift", 35, 2], ["strahlung", 25, 1]], blast: ["gasflasche", 60] },
    bunker: { name: "Bunker", group: "werk", plans: { ruine: 5, halle: 4 }, full: ["mauer", "mauer", "saeule"], half: ["kiste", "maschine", "sandsack"], zones: [["gift", 20, 2]], blast: ["fass", 40] },
    turm: { name: "Nadel", group: "eis", plans: { halle: 4, lichtung: 3, ruine: 2 }, full: ["saeule", "saeule", "mauer"], half: ["maschine", "fels", "kiste"], zones: [["strahlung", 55, 2]], blast: ["gasflasche", 35] }
}
const KEEP = [[4, 7], [3, 7], [5, 7], [4, 8], [3, 8], [5, 8], [4, 1], [4, 2], [4, 0]]      // stay free: the player character's start, space for bosses

// Patterns supply obstacles as [x, y, full?]. They are mirrored at random afterwards.
const PLANS = {
    // Roadway in the middle, wrecks on it, cover along the edges
    strasse(d) {
        const out = [[whole(d, 3, 4), whole(d, 3, 4), 1], [whole(d, 5, 6), 5, 0], [1, whole(d, 2, 3), 1], [1, 5, 0], [7, whole(d, 3, 4), 1], [2, whole(d, 6, 7), 0], [6, 2, 0], [7, whole(d, 6, 7), 0], [4, 6, 0]]
        if (chance(d, 60)) out.push([3, 1, 0], [0, 4, 0])
        if (chance(d, 50)) out.push([whole(d, 2, 3), 2, 0])
        return out
    },
    // Pillars in a grid, rows of machines in between
    halle(d) {
        const out = [[2, 2, 1], [6, 2, 1], [2, 5, 1], [6, 5, 1]], row = whole(d, 3, 4)
        out.push([3, row, 0], [4, row, 0])
        if (chance(d, 55)) out.push([5, row, 0])
        out.push([0, whole(d, 3, 4), 0], [8, whole(d, 3, 4), 0], [whole(d, 3, 5), 6, 0], [whole(d, 1, 2), 7, 0], [7, whole(d, 6, 7), 0])
        if (chance(d, 50)) out.push([5, 1, 0])
        return out
    },
    // Open centre, trunks and rocks all around
    lichtung(d) {
        const ring = shuffle(d, [[1, 2], [2, 3], [1, 4], [2, 5], [1, 6], [3, 6], [6, 6], [7, 5], [6, 4], [7, 3], [6, 2], [3, 2], [5, 5]]), out = []
        for (let i = 0; i < 9; i++) out.push([ring[i][0], ring[i][1], i < 3 ? 1 : 0])
        out.push([4, whole(d, 3, 5), 0])
        return out
    },
    // Remains of walls with gaps
    ruine(d) {
        const x = whole(d, 1, 2), y = whole(d, 2, 3), out = [[x, y, 1], [x + 1, y, 1], [x, y + 1, 1], [6, y + 1, 1], [7, y + 1, 1], [6, y + 2, chance(d, 50) ? 1 : 0]]
        out.push([4, whole(d, 4, 5), 0], [whole(d, 2, 3), 6, 0], [5, 6, 0], [5, 2, 0], [whole(d, 1, 2), 7, 0], [8, 3, 0])
        if (chance(d, 50)) out.push([3, 4, 0])
        return out
    },
    // Two ramparts with gaps, open ground between them
    graben(d) {
        const out = [], low = shuffle(d, [1, 2, 4, 6, 7]).slice(0, 4), high = shuffle(d, [1, 2, 3, 5, 6, 7]).slice(0, 4)
        for (const x of low) out.push([x, 6, 0])
        for (const x of high) out.push([x, 2, 0])
        out.push([whole(d, 2, 3), 4, 1], [whole(d, 5, 6), 4, 1], [0, whole(d, 3, 5), 0], [8, whole(d, 3, 5), 0])
        return out
    }
}
const kept = (x, y) => KEEP.some(k => k[0] === x && k[1] === y)
const BARE = { objects: [], zones: [], units: [] }

// All free tiles are connected
export function connected(objects) {
    const g = gridOf(Object.assign({}, BARE, { objects })), r = reach(g, firstFree(g), { ap: 98 })
    for (let i = 0; i < CELLS; i++) if (g.solid[i] === 0 && r.cost[i] === 99) return false
    return true
}
function firstFree(g) { for (let i = CELLS - 1; i >= 0; i--) if (g.solid[i] === 0) return { x: i % FIELD, y: Math.floor(i / FIELD) } }

function layout(d, land) {
    const plan = weighted(d, Object.keys(land.plans), id => land.plans[id]), flip = chance(d, 50), taken = {}, objects = []
    const add = (kind, x, y) => { if (!inside(x, y) || kept(x, y) || taken[cellOf(x, y)]) return; taken[cellOf(x, y)] = true; objects.push({ id: objects.length + 1, kind, x, y, hp: OBJECT.hp[kind] || 0 }) }
    for (const [x, y, full] of PLANS[plan](d)) add(pick(d, full ? land.full : land.half), flip ? FIELD - 1 - x : x, y)
    for (let i = 0; i < 2; i++) if (chance(d, land.blast[1])) add(land.blast[0], whole(d, 1, 7), whole(d, 2, 5))
    return { plan, objects, taken }
}
// Map with start tiles. d: draft with rng. Result { plan, objects, zones, hero }
export function makeMap(d, ground) {
    const land = GROUNDS[ground] || GROUNDS.strasse
    let made = null
    for (let tries = 0; tries < 24 && !made; tries++) {
        const one = layout(d, land)
        if (one.objects.filter(o => objectOf(o.kind).cover > 0).length >= 7 && connected(one.objects) && open(one.objects)) made = one
    }
    if (!made) made = { plan: "strasse", taken: {}, objects: [["sandsack", 3, 6], ["sandsack", 5, 6], ["kiste", 1, 4], ["kiste", 7, 4], [land.full[0], 2, 3], [land.full[0], 6, 3], ["kiste", 3, 1], ["kiste", 5, 2]].map((o, i) => ({ id: i + 1, kind: o[0], x: o[1], y: o[2], hp: OBJECT.hp[o[0]] || 0 })) }
    const zones = [], used = {}
    for (const o of made.objects) used[cellOf(o.x, o.y)] = true
    for (const [kind, percent, size] of land.zones) {
        if (!chance(d, percent)) continue
        let x = whole(d, 1, 7), y = whole(d, 2, 5)
        for (let i = 0; i < size; i++) {
            if (inside(x, y) && !used[cellOf(x, y)] && !kept(x, y) && y < 7) { used[cellOf(x, y)] = true; zones.push({ kind, x, y, left: -1 }) }
            if (roll(d) < 0.5) x += roll(d) < 0.5 ? -1 : 1; else y += roll(d) < 0.5 ? -1 : 1
        }
    }
    return { plan: made.plan, objects: made.objects, zones, hero: heroStart(d, made.objects) }
}
// From the start row you see enough, but not everything
function open(objects) {
    const g = gridOf(Object.assign({}, BARE, { objects })), from = { x: 4, y: 7 }
    let seen = 0, all = 0
    for (let y = 0; y < 6; y++) for (let x = 0; x < FIELD; x++) if (g.solid[cellOf(x, y)] === 0) { all++; if (sight(g, from, { x, y })) seen++ }
    return seen >= all * 0.4 && seen <= all * 0.95
}
// The player character's start tile: row 7, behind something if possible
function heroStart(d, objects) {
    const g = gridOf(Object.assign({}, BARE, { objects })), list = []
    for (let x = 2; x <= 6; x++) if (g.solid[cellOf(x, 7)] === 0) list.push({ x, y: 7, w: 1 + 6 * coverOf(g, { x, y: 7 }, { x: 4, y: 0 }) + (g.solid[cellOf(x, 6)] === 2 ? -12 : 0) })
    const best = weighted(d, list, c => c.w * c.w * (c.w > 0 ? 1 : 0)) || { x: 4, y: 7 }
    return { x: best.x, y: best.y }
}
// An enemy's start tile. want: row, from: minimum distance to the player character, melee: in front instead of in cover
export function foeStart(d, g, hero, want, from, sheltered) {
    const list = []
    for (let y = 0; y < FIELD - 2; y++) for (let x = 0; x < FIELD; x++) {
        if (!isFree(g, x, y) || g.harm[cellOf(x, y)] || gap({ x, y }, hero) < from) continue
        list.push({ x, y, w: Math.max(0.2, 9 - 4 * Math.abs(y - want) - 0.4 * Math.abs(x - 4)) * (1 + (sheltered ? 1.5 * coverOf(g, { x, y }, hero) : 0)) })
    }
    const best = weighted(d, list, c => c.w * c.w)
    if (best) return { x: best.x, y: best.y }
    for (let i = 0; i < CELLS; i++) { const x = i % FIELD, y = (i - x) / FIELD; if (isFree(g, x, y)) return { x, y } }
    return null
}

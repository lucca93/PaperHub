// Calculations of the field: pointer, ground, trajectories, room for labels. World in units, display in pixels (times 2).
// Campaign tanks have size (scale), structures box { half, height, gun }. In the duel both are missing.

import * as Tanks from "../rules/tanks.mjs"

export const SCALE = 2
export const WIDTH = 2160
export const HEIGHT = 1040
const TURRET = 56               // Pixels of the turret center above the ground
// Grab area for driving in pixels: the whole tank picture including the turret, with a margin
const GRIP = { side: 100, above: 94, below: 40 }

export function sizeOf(tank) { return tank.size || 1 }
export function turretOf(tank) {
    if (tank.box) return { x: SCALE * tank.x, y: SCALE * (tank.y - (tank.box.gun ? tank.box.gun.up : tank.box.height)) }
    const a = tank.tilt * Math.PI / 180, up = TURRET * sizeOf(tank)
    return { x: SCALE * tank.x + up * Math.sin(a), y: SCALE * tank.y - up * Math.cos(a) }
}
// Whole numbers 0 (right) to 180 (left). Below the turret the barrel stays level.
export function angleTo(tank, x, y) {
    const t = turretOf(tank), dx = x - t.x, dy = t.y - y
    if (dy <= 0) return dx < 0 ? 180 : 0
    return Math.max(0, Math.min(180, Math.round(Math.atan2(dy, dx) * 180 / Math.PI)))
}
export function grabs(tank, x, y) {
    const a = tank.tilt * Math.PI / 180, dx = x - SCALE * tank.x, dy = y - SCALE * tank.y
    const along = dx * Math.cos(a) + dy * Math.sin(a), up = dx * Math.sin(a) - dy * Math.cos(a), size = sizeOf(tank)
    return !tank.box && Math.abs(along) <= GRIP.side * size && up <= GRIP.above * size && up >= -GRIP.below
}
// A press in the soil or in the liquid below the turret: that is more likely the hand than a target.
export function buried(columns, tank, level, x, y) {
    if (y <= turretOf(tank).y) return false
    const depth = y / SCALE
    if (depth > level) return true
    const column = columns[Math.max(0, Math.min(columns.length - 1, Math.floor(x / 4)))]
    for (let s = 0; s < column.length; s++) if (depth >= column[s][0] && depth < column[s][1]) return true
    return depth >= column[column.length - 1][1]
}

// ---------------------------------------------------------------- Ground

// Ground for something at height y, same as groundBelow in rules/terrain.mjs
export function groundBelow(columns, x, y) {
    const column = columns[Math.max(0, Math.min(columns.length - 1, Math.floor(x / 2)))]
    let k = 0
    while (k < column.length - 1 && column[k][1] <= y) k++
    if (column[k][0] < y) while (k > 0 && column[k - 1][1] === column[k][0]) k--
    return column[k][0]
}
// Positions on the way to targetX, the ground is followed in caves too: [x, y, x, y, …]
export function groundPath(columns, x, y, targetX, step) {
    const path = [x, y], way = targetX < x ? -1 : 1
    let at = x, height = y
    while (at !== targetX) {
        const next = Math.abs(targetX - at) <= 2 ? targetX : at + 2 * way
        height = groundBelow(columns, next, height - 12)
        at = next
        if (at === targetX || Math.abs(at - path[path.length - 2]) >= step) path.push(at, height)
    }
    return path
}
// Position of a tank after driving to x: same steps and same attitude as in driveTank
export function poseAt(columns, tank, x) {
    const soil = { groundBelow: (at, y) => groundBelow(columns, at, y) }, way = x < tank.x ? -1 : 1
    let at = tank.x, pose = { y: tank.y, tilt: tank.tilt }
    while (at !== x && Math.abs(at - tank.x) < 1080) {
        at = Math.abs(x - at) <= 1 ? x : at + way
        pose = Tanks.poseAt(soil, at, pose.y, sizeOf(tank))
    }
    return pose
}
// ---------------------------------------------------------------- Trajectory

// Splits trajectories into dashes and distributes them over strips strip pixels wide, so that only small areas repaint.
// -> per strip null or { top, bottom, dashes: [[x, y, …], …] }
export function dashStrips(paths, dash, gap, strip) {
    const strips = []
    for (let x = 0; x < WIDTH; x += strip) strips.push(null)
    const keep = points => {
        let left = 1e9, right = -1e9, top = 1e9, bottom = -1e9
        for (let k = 0; k < points.length; k += 2) {
            left = Math.min(left, points[k]); right = Math.max(right, points[k])
            top = Math.min(top, points[k + 1]); bottom = Math.max(bottom, points[k + 1])
        }
        if (bottom < -8 || points.length < 4) return
        for (let s = Math.max(0, Math.floor((left - 8) / strip)); s <= Math.min(strips.length - 1, Math.floor((right + 8) / strip)); s++) {
            if (!strips[s]) strips[s] = { top: top, bottom: bottom, dashes: [] }
            strips[s].top = Math.max(-8, Math.min(strips[s].top, top))
            strips[s].bottom = Math.max(strips[s].bottom, bottom)
            strips[s].dashes.push(points)
        }
    }
    for (const path of paths || []) {
        let drawn = true, left = dash, x = SCALE * path[0], y = SCALE * path[1], points = [x, y]
        for (let k = 2; k < path.length; k += 2) {
            const tx = SCALE * path[k], ty = SCALE * path[k + 1]
            let length = Math.sqrt((tx - x) * (tx - x) + (ty - y) * (ty - y))
            while (length > left) {
                x += (tx - x) * left / length
                y += (ty - y) * left / length
                length -= left
                if (drawn) { points.push(x, y); keep(points) }
                drawn = !drawn
                left = drawn ? dash : gap
                points = [x, y]
            }
            left -= length
            x = tx
            y = ty
            if (drawn && length > 0) points.push(x, y)
        }
        if (drawn) keep(points)
    }
    return strips
}
// Highest point above the picture: { x in pixels, height in units above the launch } or null
export function peakOf(paths) {
    let peak = null, top = 0
    for (const path of paths || []) for (let k = 0; k < path.length; k += 2) {
        if (path[k + 1] < top) { top = path[k + 1]; peak = { x: SCALE * path[k], height: Math.round(path[1] - path[k + 1]) } }
    }
    return peak
}
// Evenly spaced points on a trajectory: [x, y, …] in pixels
export function beads(path, spacing, most) {
    const list = []
    if (!path || path.length < 4) return list
    let left = spacing, x = SCALE * path[0], y = SCALE * path[1]
    for (let k = 2; k < path.length && list.length < 2 * most; k += 2) {
        const tx = SCALE * path[k], ty = SCALE * path[k + 1]
        let length = Math.sqrt((tx - x) * (tx - x) + (ty - y) * (ty - y))
        while (length >= left && list.length < 2 * most) {
            x += (tx - x) * left / length
            y += (ty - y) * left / length
            length -= left
            left = spacing
            list.push(x, y)
        }
        left -= length
        x = tx
        y = ty
    }
    return list
}

// ---------------------------------------------------------------- Labels

// Boxes are [x, y, width, height] in pixels.
function overlap(a, b) { return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3] }
// Flags of the structures, see campaign/BuildView.qml: [x, foot above the ground, length] in pixels
export const POLES = { basis: [16, 80, 62], bunker: [38, 52, 58], depot: [-25, 74, 56], funkmast: [-13, 150, 48], generator: [-9, 24, 92], geschuetzturm: [-30, 60, 68] }
// Area of the flag of a structure that is still standing, or null. It juts out beside and above the structure.
export function flagBox(tank) {
    const pole = tank.box && tank.alive ? POLES[tank.type] : null
    if (!pole) return null
    const mirrored = tank.box.gun ? tank.angle > 90 : tank.side === 1, x = SCALE * tank.x + (mirrored ? -pole[0] : pole[0])
    return [mirrored ? x - 4 : x - 56, SCALE * tank.y - pole[1] - pole[2] - 4, 60, 44]
}
// Area of a unit's picture including the flag. A wreck in the campaign is flatter.
export function tankBox(tank) {
    const x = SCALE * tank.x, y = SCALE * tank.y, size = sizeOf(tank)
    if (tank.box) {
        const half = SCALE * tank.box.half + 8, high = tank.alive ? SCALE * tank.box.height + 44 : tank.box.height + 24
        return [x - half, y - high, 2 * half, high + 6]
    }
    if (tank.look && !tank.alive) return [x - 80 * size, y - 92 * size, 160 * size, 92 * size + 6]
    return [x - 84 * size, y - 134 * size, 168 * size, 134 * size + 6]
}

function fit(x, y, width, height, edge) {
    return [Math.max(edge, Math.min(WIDTH - edge - width, x)), Math.max(edge, Math.min(HEIGHT - edge - height, y)), width, height]
}
// Free spot as close as possible to (x, y), entirely within the picture, or null
function free(x, y, width, height, taken, edge) {
    let best = null, least = 1e9
    for (let down = -6; down <= 9; down++) for (let across = -10; across <= 10; across++) {
        const box = fit(x + 34 * across, y + 30 * down, width, height, edge), dx = box[0] - x, dy = box[1] - y
        const cost = Math.abs(dx) + 1.3 * Math.abs(dy) + (dy > 0 ? 10 : 0)
        if (cost >= least || taken.some(other => overlap(box, other))) continue
        best = box
        least = cost
    }
    return best
}
// Like free. If no spot is found, the first one in the picture stays.
export function place(x, y, width, height, taken, edge) {
    return free(x, y, width, height, taken, edge) || fit(x, y, width, height, edge)
}
// Boxes around points [x, y, …], reach = half width
export function dotBoxes(points, reach) {
    const list = []
    for (let k = 0; k + 1 < points.length; k += 2) list.push([points[k] - reach, points[k + 1] - reach, 2 * reach, 2 * reach])
    return list
}
export function covered(box, taken) { return taken.some(other => overlap(box, other)) }
// Arrow above the active tank. Next to a preview it moves to the side behind the barrel.
export function arrowBox(tank, aside) {
    return [SCALE * tank.x - 24 + (aside ? (tank.angle > 90 ? 34 : -34) : 0), Math.max(0, SCALE * tank.y - 170 * sizeOf(tank)), 48, 34]
}
// Labels of both tanks: first the active one, then the other. sizes = [[width, height], …], lifts = distance to the ground.
// With a preview (dots) the active tank's label stands behind the barrel, so that the trajectory stays clear.
// spots are boxes of the impacts, paths the trajectories of the last shot: labels avoid them as long as there is room.
export function placeTags(tanks, active, sizes, lifts, dots, spots, paths) {
    const aside = !!dots && dots.length > 0, boxes = tanks.map(tankBox).concat(dotBoxes(dots || [], 12)), tags = []
    if (tanks[active].alive) boxes.push(arrowBox(tanks[active], aside))
    const trail = []
    for (const path of paths || []) trail.push(beads(path, 22, 1200))
    for (const i of [active, 1 - active]) {
        const w = sizes[i][0], h = sizes[i][1], mid = SCALE * tanks[i].x, y = SCALE * tanks[i].y - lifts[i] - h
        const x = !aside || i !== active ? mid - w / 2 : tanks[i].angle > 90 ? mid + 22 : mid - 22 - w
        const near = (spots || []).slice()
        for (const points of trail) for (let k = 0; k < points.length; k += 2) {
            if (Math.abs(points[k] - mid) < 340 + w && Math.abs(points[k + 1] - y) < 420) near.push([points[k] - 8, points[k + 1] - 8, 16, 16])
        }
        tags[i] = free(x, y, w, h, boxes.concat(near), 10) || free(x, y, w, h, boxes.concat(spots || []), 10) || place(x, y, w, h, boxes, 10)
        boxes.push([tags[i][0] - 8, tags[i][1] - 6, w + 16, h + 12])
    }
    return tags
}
// Labels of the campaign for up to eight units: sizes[i] = [width, height] or null for those that show none.
// The active tank comes first, then from left to right. before = previous boxes: whoever stands clear there stays,
// which saves screen changes. fixed[i] = false as soon as the unit has moved.
export function spreadTags(tanks, active, sizes, dots, spots, paths, before, fixed) {
    const aside = !!dots && dots.length > 0, busy = dotBoxes(dots || [], 12), tags = tanks.map(() => [0, 0, 0, 0]), soft = (spots || []).slice()
    tanks.forEach(tank => {
        if (tank.incoming) return
        busy.push(tankBox(tank))
        const flag = flagBox(tank)
        if (flag) busy.push(flag)
    })
    if (tanks[active].alive) busy.push(arrowBox(tanks[active], aside))
    for (const path of paths || []) {
        const points = beads(path, 30, 400)
        for (let k = 0; k < points.length; k += 2) soft.push([points[k] - 12, points[k + 1] - 12, 24, 24])
    }
    const rank = i => i === active ? -1 : tanks[i].x
    const order = tanks.map((tank, i) => i).filter(i => sizes[i]).sort((a, b) => rank(a) - rank(b) || a - b)
    for (const i of order) {
        const w = sizes[i][0], h = sizes[i][1], tank = tanks[i], box = tankBox(tank), mid = SCALE * tank.x, old = before && before[i]
        const y = box[1] - h - (i === active ? 44 : 8), x = !aside || i !== active ? mid - w / 2 : tank.angle > 90 ? mid + 22 : mid - 22 - w
        // Only what is within reach has to be checked
        const near = [x - 360, y - 200, w + 720, h + 500], hard = busy.filter(other => overlap(other, near)), all = hard.concat(soft.filter(other => overlap(other, near)))
        if (old && old[2] === w && fixed && fixed[i] && !covered(old, all)) tags[i] = old
        else tags[i] = free(x, y, w, h, all, 10) || free(x, y, w, h, hard, 10) || roomiest(x, y, w, h, busy)
        busy.push([tags[i][0] - 6, tags[i][1] - 6, w + 12, h + 12])
    }
    return tags
}
// In a crowd: the spot anywhere in the picture that covers nothing, otherwise the one with the smallest overlap
function roomiest(x, y, width, height, taken) {
    let best = null, least = 1e12
    for (let top = 10; top <= HEIGHT - height - 10; top += 38) for (let left = 10; left <= WIDTH - width - 10; left += 48) {
        let cost = Math.abs(left - x) + 1.3 * Math.abs(top - y)
        for (const other of taken) {
            const across = Math.min(left + width, other[0] + other[2]) - Math.max(left, other[0]), down = Math.min(top + height, other[1] + other[3]) - Math.max(top, other[1])
            if (across > 0 && down > 0) cost += 1e5 + across * down
        }
        if (cost < least) { least = cost; best = [left, top, width, height] }
    }
    return best
}
// Line from the label to its unit if it is not right above it: [x, y, length, degrees] or null.
// marked = the arrow is already above the unit, then roughly above is enough.
export function stemOf(tag, tank, marked) {
    const box = tankBox(tank), mid = SCALE * tank.x, foot = box[1] + (tank.box ? 4 : 30), under = tag[1] > foot
    const gap = under ? tag[1] - box[1] - box[3] : box[1] - tag[1] - tag[3]
    if (tag[2] === 0 || (mid > tag[0] + 20 && mid < tag[0] + tag[2] - 20 && gap < 60) || (marked && gap < 120 && mid > tag[0] - 90 && mid < tag[0] + tag[2] + 90)) return null
    const x = Math.max(tag[0] + 14, Math.min(tag[0] + tag[2] - 14, mid)), y = under ? tag[1] : tag[1] + tag[3]
    const dx = mid - x, dy = foot - y
    return [x, y, Math.sqrt(dx * dx + dy * dy), Math.atan2(dy, dx) * 180 / Math.PI]
}
// Clearings in a smoke cloud, in pixels from its center: [x, y, half width, half height, …]
// Whoever stands in the smoke should see their barrel and the wall they are building there.
export function clearings(cloud, tanks, columns, wall) {
    const list = [], reach = cloud.r + 40
    for (const tank of tanks) {
        const dx = tank.x - cloud.x, dy = tank.y - 34 - cloud.y, size = sizeOf(tank)
        if (tank.alive && !tank.incoming && dx * dx + dy * dy < reach * reach) {
            list.push(SCALE * dx, SCALE * dy, tank.box ? SCALE * tank.box.half + 24 : 104 * size, tank.box ? tank.box.height + 40 : 84 * size)
        }
    }
    // Contiguous columns with a wall
    let first = -1, top = 0, bottom = 0
    const from = Math.max(0, Math.floor((cloud.x - cloud.r) / 2)), to = Math.min(columns.length - 1, Math.floor((cloud.x + cloud.r) / 2))
    for (let i = from; i <= to + 1; i++) {
        let seg = null
        if (i <= to) for (const s of columns[i]) if (s[2] === wall && s[0] < cloud.y + cloud.r && s[1] > cloud.y - cloud.r) seg = s
        if (seg) {
            if (first < 0) { first = i; top = seg[0]; bottom = seg[1] }
            top = Math.min(top, seg[0])
            bottom = Math.max(bottom, seg[1])
        } else if (first >= 0) {
            list.push(2 * (first + i) - SCALE * cloud.x, top + bottom - SCALE * cloud.y, 2 * (i - first) + 18, bottom - top + 14)
            first = -1
        }
    }
    return list
}
// Totals per player: [{ player, amount, cause }], cause = largest share
export function hurtOf(damage) {
    const list = [], players = []
    for (const d of damage || []) if (!players.includes(d.player)) players.push(d.player)
    for (const player of players.sort((a, b) => a - b)) {
        const parts = (damage || []).filter(d => d.player === player && d.amount > 0)
        if (!parts.length) continue
        let amount = 0, main = parts[0]
        for (const d of parts) { amount += d.amount; if (d.amount > main.amount) main = d }
        list.push({ player: player, amount: Math.round(amount), cause: main.cause })
    }
    return list
}

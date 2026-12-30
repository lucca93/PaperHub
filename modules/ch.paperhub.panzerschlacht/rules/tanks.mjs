// IRON WALL: tank types, their hit area and their movement in the terrain.
//
//   TANKS                 [{ id, name, role, note, hp, armor, fuel, reach, maxClimb, bonus, ammo }]
//                         bonus = { force, blast, preview }: factor on the damage to the opponent and on
//                         the blast radius, share of the preview in the reach
//                         ammo  = { id: additional supply }
//   tankById(id)          entry or null
//   shapeOf(tank)         hit area of a tank { x, y, tilt } for fast calculation
//                         tank.size = scale (1 if omitted), tank.box = building instead of tank:
//                         { half, height, gun: null | { up, length } }, always stands upright
//   inShape(shape, x, y), shapeDistance(shape, x, y)
//   turretOf(tank)        { x, y } of the turret centre
//   poseAt(terrain, x, yRef, size)      pose of a tank with centre x that stands at about height yRef
//   wedged(terrain, tank)               how much hull and turret are stuck in solid ground, 0 = free
//   driveTank(terrain, tank, targetX, limits)   drive, changes nothing
//   settleTank(terrain, tank, others, grip)     falling and sliding, changes nothing
//   blocked(others, x, nx)              does another unit block the step from x to nx?
//   others                x of the other tank or list [{ x, gap }] with smallest distance between centres
//
// Angle of the tank: tilt in degrees like Item.rotation in QML, positive = turned clockwise,
// so the right side is lower. Barrel angles, by contrast, are world angles (0 right, 90 up).

import { sin, cos, atan2Deg } from './det.mjs';
import { W } from './terrain.mjs';

export const TANKS = Object.freeze([
    {
        id: 'luchs', name: 'Luchs', role: 'Leicht und beweglich',
        note: 'Fährt weit und steil, schiesst scharf, hält wenig aus.',
        hp: 88, armor: 0, fuel: 420, reach: 130, maxClimb: 38,
        bonus: Object.freeze({ force: 1.17, blast: 1, preview: 0.22 }), ammo: Object.freeze({})
    },
    {
        id: 'keiler', name: 'Keiler', role: 'Ausgewogen',
        note: 'Ohne Schwäche, für jedes Gelände.',
        hp: 100, armor: 0.05, fuel: 300, reach: 90, maxClimb: 34,
        bonus: Object.freeze({ force: 1.0, blast: 1, preview: 0.22 }), ammo: Object.freeze({})
    },
    {
        id: 'wisent', name: 'Wisent', role: 'Schwer gepanzert',
        note: 'Steckt viel ein, hat aber die schwächere Kanone.',
        hp: 118, armor: 0.1, fuel: 200, reach: 55, maxClimb: 30,
        bonus: Object.freeze({ force: 0.82, blast: 1, preview: 0.22 }), ammo: Object.freeze({})
    },
    {
        id: 'kranich', name: 'Kranich', role: 'Artillerie',
        note: 'Grössere Wirkung und längere Vorschau, sehr langsam.',
        hp: 96, armor: 0, fuel: 160, reach: 40, maxClimb: 28,
        bonus: Object.freeze({ force: 1.08, blast: 1.12, preview: 0.35 }), ammo: Object.freeze({})
    }
].map(Object.freeze));

export function tankById(id) {
    for (const tank of TANKS) if (tank.id === id) return tank;
    return null;
}

// ---------------------------------------------------------------------------
// Hit area
// ---------------------------------------------------------------------------

export const HULL_HALF = 34;
export const HULL_HEIGHT = 22;
export const TURRET_RADIUS = 13;
export const TURRET_HEIGHT = 28;
export const BARREL = 34;
/** Smallest horizontal distance between two tank centres. */
export const TANK_GAP = 74;
/** How close a tank centre gets to the edge of the world. */
export const EDGE_GAP = 36;

export function shapeOf(tank) {
    if (tank.box) return boxShape(tank);
    const s = sin(tank.tilt), c = cos(tank.tilt), size = tank.size || 1;
    return {
        x: tank.x, y: tank.y, s: s, c: c,
        turretX: tank.x + TURRET_HEIGHT * size * s,
        turretY: tank.y - TURRET_HEIGHT * size * c,
        half: HULL_HALF * size, height: HULL_HEIGHT * size, radius: TURRET_RADIUS * size, barrel: BARREL * size,
        wide: 50 * size, over: 60 * size, under: 40 * size
    };
}

function boxShape(tank) {
    const box = tank.box, gun = box.gun;
    return {
        x: tank.x, y: tank.y, s: 0, c: 1,
        turretX: tank.x, turretY: tank.y - (gun ? gun.up : box.height),
        half: box.half, height: box.height, radius: 0, barrel: gun ? gun.length : 0,
        wide: box.half + 1, over: box.height + 1, under: 1
    };
}

export function inShape(shape, x, y) {
    const dx = x - shape.x, dy = y - shape.y;
    if (dx > shape.wide || dx < -shape.wide || dy < -shape.over || dy > shape.under) return false;
    const along = dx * shape.c + dy * shape.s;
    const up = dx * shape.s - dy * shape.c;
    if (up >= 0 && up <= shape.height && along >= -shape.half && along <= shape.half) return true;
    const tx = x - shape.turretX, ty = y - shape.turretY;
    return tx * tx + ty * ty <= shape.radius * shape.radius;
}

/** Distance of a point from the edge of the hit area, 0 inside. */
export function shapeDistance(shape, x, y) {
    const dx = x - shape.x, dy = y - shape.y;
    const along = Math.abs(dx * shape.c + dy * shape.s) - shape.half;
    const up = dx * shape.s - dy * shape.c;
    const gapX = Math.max(0, along);
    const gapY = Math.max(0, up - shape.height, 0 - up);
    const hull = Math.sqrt(gapX * gapX + gapY * gapY);
    const tx = x - shape.turretX, ty = y - shape.turretY;
    const turret = Math.max(0, Math.sqrt(tx * tx + ty * ty) - shape.radius);
    return Math.min(hull, turret);
}

export function turretOf(tank) {
    const shape = shapeOf(tank);
    return { x: shape.turretX, y: shape.turretY };
}

// ---------------------------------------------------------------------------
// Standing
// ---------------------------------------------------------------------------

const SUPPORT = 28;        // distance of the contact points from the centre
const STEP = 12;           // how high a step below the centre may be
const SAG = 6;             // how deep the hull sinks into a narrow hollow
const MAX_LEAN = 30;       // a greater height difference does not raise a contact point
const MAX_TILT = 40;
const HEADROOM = 42;

/** Average of three columns, so that a single jag does not tip the tank. */
function smoothGround(terrain, x, y) {
    return (terrain.groundBelow(x - 2, y) + terrain.groundBelow(x, y) + terrain.groundBelow(x + 2, y)) / 3;
}

/**
 * { y, tilt, slope }: y is the bottom edge of the hull in the middle, slope the incline of the ground
 * in degrees, positive = rises to the right, also beyond the tilt that can be shown.
 */
export function poseAt(terrain, x, yRef, size) {
    const support = SUPPORT * (size || 1);
    const centre = terrain.groundBelow(x, yRef - STEP);
    const left = smoothGround(terrain, x - support, centre - STEP);
    const right = smoothGround(terrain, x + support, centre - STEP);
    const slope = atan2Deg(left - right, 2 * support);
    const mean = (Math.max(left, centre - MAX_LEAN) + Math.max(right, centre - MAX_LEAN)) / 2;
    const y = Math.min(centre, mean + SAG);
    const tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, 0 - slope));
    return { y: Math.round(y * 100) / 100 + 0, tilt: Math.round(tilt * 100) / 100 + 0, slope: slope };
}

/**
 * Test points [along, up] in the tank. It drives over crater rims below CLEARANCE and narrow ridges,
 * in the turret every contact counts: from there it would hit itself with every shot.
 */
const CLEARANCE = 18;
const PROBES = [];
for (let along = -32; along <= 32; along += 8) PROBES.push(along, CLEARANCE);
PROBES.push(0, 28, 0, 40, 8.5, 36.5, -8.5, 36.5, 12, 28, -12, 28);

export function wedged(terrain, tank) {
    const s = sin(tank.tilt), c = cos(tank.tilt), size = tank.size || 1;
    let count = 0;
    for (let k = 0; k < PROBES.length; k += 2) {
        const along = PROBES[k] * size, up = PROBES[k + 1] * size;
        if (terrain.solidAt(tank.x + along * c + up * s, tank.y + along * s - up * c)) count += PROBES[k + 1] > HULL_HEIGHT ? 2 : 1;
    }
    return count > 1 ? count : 0;
}

// ---------------------------------------------------------------------------
// Driving
// ---------------------------------------------------------------------------

const MAX_DESCENT = 46;
const CLIMB_COST = 2.2;

export function minX(size) { return EDGE_GAP * (size || 1); }

export function maxX(size) { return W - EDGE_GAP * (size || 1); }

/** Would a tank get too close to another on the step from x to nx? Moving apart is always possible. */
export function blocked(others, x, nx) {
    if (typeof others === 'number') return tooClose(others, TANK_GAP, x, nx);
    for (const other of others) if (tooClose(other.x, other.gap, x, nx)) return true;
    return false;
}

function tooClose(otherX, gap, x, nx) {
    return Math.abs(nx - otherX) < gap && Math.abs(nx - otherX) < Math.abs(x - otherX);
}

/**
 * Drives in steps of one unit towards targetX.
 * limits = { fuel, reach, maxClimb, grip, otherX, fall }, fall = drop height that costs nothing yet,
 * otherX = like others in settleTank()
 * -> { x, y, tilt, distance, cost, stop } with stop: '' at the destination, otherwise 'treibstoff',
 *    'reichweite', 'hang', 'hindernis', 'abgrund', 'panzer' or 'rand'.
 */
export function driveTank(terrain, tank, targetX, limits) {
    const target = Math.round(targetX);
    const dir = target < tank.x ? -1 : 1;
    const climb = Math.min(limits.maxClimb, limits.grip);
    const size = tank.size || 1, low = minX(size), high = maxX(size);
    let x = tank.x, y = tank.y, tilt = tank.tilt;
    let distance = 0, cost = 0, stop = '';
    let from = poseAt(terrain, x, y, size);
    let stuck = wedged(terrain, tank);     // a buried tank may work its way out
    while (x !== target) {
        const nx = x + dir;
        if (nx < low || nx > high) { stop = 'rand'; break; }
        if (blocked(limits.otherX, x, nx)) { stop = 'panzer'; break; }
        if (distance + 1 > limits.reach) { stop = 'reichweite'; break; }
        const next = poseAt(terrain, nx, y, size);
        const uphill = next.slope * dir;
        // Out of a position that is too steep, the way may become flatter.
        if (uphill > climb && uphill >= from.slope * dir) { stop = 'hang'; break; }
        if (uphill < 0 - MAX_DESCENT && uphill <= from.slope * dir) { stop = 'hang'; break; }
        if (!clearAhead(terrain, nx, next, dir, size)) { stop = 'hindernis'; break; }
        const place = { x: nx, y: next.y, tilt: next.tilt, size: size };
        const hit = wedged(terrain, place);
        if (hit > stuck) { stop = 'hindernis'; break; }
        // Where the tank does not grip, it may drive through or slide down, but not plunge.
        if (Math.abs(next.slope) > limits.grip
            && settleTank(terrain, place, limits.otherX, limits.grip).fall > limits.fall) { stop = 'abgrund'; break; }
        if (hit === 0) stuck = 0;
        const price = 1 + CLIMB_COST * Math.max(0, y - next.y);
        if (cost + price > limits.fuel) { stop = 'treibstoff'; break; }
        cost += price;
        distance += 1;
        x = nx;
        y = next.y;
        tilt = next.tilt;
        from = next;
    }
    return { x: x, y: y, tilt: tilt, distance: distance, cost: cost, stop: stop };
}

/** Free height above the ground at x for a tank at height y. */
function headroom(terrain, x, y) {
    const ground = terrain.groundBelow(x, y - STEP);
    return ground - terrain.ceilingAbove(x, ground);
}

/** Does the tank with its turret fit under what hangs in front of it? */
function clearAhead(terrain, x, pose, dir, size) {
    if (headroom(terrain, x + dir * TURRET_RADIUS * size, pose.y) < HEADROOM * size) return false;
    return headroom(terrain, x + dir * HULL_HALF * size, pose.y) >= HULL_HEIGHT * size + 4;
}

// ---------------------------------------------------------------------------
// Falling and sliding
// ---------------------------------------------------------------------------

/**
 * Lets a tank fall to the ground and then slide downhill until it holds.
 * -> { x, y, tilt, fall, slid }: fall is the sum of the falls, slid the distance slid.
 */
export function settleTank(terrain, tank, others, grip) {
    const size = tank.size || 1, low = minX(size), high = maxX(size);
    let x = tank.x;
    let pose = poseAt(terrain, x, tank.y, size);
    let y = pose.y;
    let fall = Math.max(0, y - tank.y);
    let slid = 0;
    const first = pose.slope;
    let stuck = Math.abs(first) > grip ? wedged(terrain, { x: x, y: y, tilt: pose.tilt, size: size }) : 0;
    while (slid < 400 && Math.abs(pose.slope) > grip) {
        if (pose.slope * first < 0) break;          // valley floor reached
        const nx = pose.slope > 0 ? x - 1 : x + 1;
        if (nx < low || nx > high) break;
        if (blocked(others, x, nx)) break;
        const next = poseAt(terrain, nx, y, size);
        if (next.y < y - 3) break;                  // nothing slides uphill
        const hit = wedged(terrain, { x: nx, y: next.y, tilt: next.tilt, size: size });
        if (hit > stuck) break;                     // an obstacle stops it
        stuck = hit;
        if (next.y - y > STEP) fall += next.y - y;
        x = nx;
        y = next.y;
        pose = next;
        slid += 1;
    }
    return { x: x, y: y, tilt: pose.tilt, fall: fall, slid: slid };
}

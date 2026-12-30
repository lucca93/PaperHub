// IRON WALL: flight of the shells. Only computes, changes neither terrain nor tanks.
//
//   GRAVITY, MUZZLE_SPEED, WIND_FORCE   units and seconds; full power at 45 degrees flies
//                                       1350 units (1.25 worlds) on level ground without wind
//   makeWorld(terrain, tanks, gravity, wind)   environment for the following functions. Destroyed and
//                                       not yet arrived tanks (alive, incoming) are missing from it
//   flightRange(world, power)           greatest distance on level ground without wind
//   shoot(world, by, ammo, angle, power)       -> { paths, bursts }
//       bursts: [{ x, y, kind, hit, lost, whole }]  hit = tank that was hit, or -1,
//       lost = left the world, whole = cluster shell that hit before splitting up
//   rawDamage(shapes, bursts, ammo, reach)     damage before armour and shield, per tank:
//       { direct: [a, b, …], blast: [a, b, …] }, reach = factor on the blast radius,
//       shapes = hit areas per tank, null = cannot be hit
//   previewPath(world, by, angle, power, share)  points of the first flight segment
//
// A step is never longer than 1 unit once the shell is low enough for an obstacle.

import { sin, cos } from './det.mjs';
import { W, H, AIR, SOIL, ROCK, ICE, MASONRY, STEEL, WALL, BEDROCK } from './terrain.mjs';
import { shapeOf, inShape, shapeDistance } from './tanks.mjs';

export const GRAVITY = 100;
export const MUZZLE_SPEED = Math.sqrt(1350 * GRAVITY);
export const WIND_FORCE = 1.5;

const STEP = 0.9;           // below 1 including the increase from the acceleration
const TIME_STEP = 0.04;
const SKY_STEP = 6;         // above all obstacles
const SKY_TIME = 0.2;
const MAX_STEPS = 60000;
const MAX_POINTS = 360;     // per trajectory, pairs of numbers count as one

const BOUNCE_NORMAL = 0.5;
const BOUNCE_ALONG = 0.75;
const BOUNCE_LEAST = 40;    // anything slower no longer bounces on

const SPLIT_AFTER = 60;
const SPLIT_SPREAD = 0.052;

/** Digging cost per unit: earth 70 far, rock 30 far. */
const DIG = [];
DIG[SOIL] = 1;
DIG[ICE] = 1;
DIG[ROCK] = 70 / 30;
DIG[MASONRY] = 1.4;
DIG[STEEL] = 2;
DIG[WALL] = 2;

export function makeWorld(terrain, tanks, gravity, wind) {
    let sky = H;
    const columns = terrain.columns;
    for (let i = 0; i < columns.length; i += 1) if (columns[i][0][0] < sky) sky = columns[i][0][0];
    const shapes = tanks.map(tank => tank.alive === false || tank.incoming === true ? null : shapeOf(tank));
    for (const shape of shapes) if (shape !== null) sky = Math.min(sky, shape.y - shape.over);
    return {
        terrain: terrain,
        shapes: shapes,
        gravity: GRAVITY * gravity,
        push: WIND_FORCE * wind,
        sky: sky - 12
    };
}

function speedOf(power) {
    return MUZZLE_SPEED * power / 100;
}

export function flightRange(world, power) {
    const speed = speedOf(power);
    return speed * speed / world.gravity;
}

// ---------------------------------------------------------------------------
// Recording the trajectory
// ---------------------------------------------------------------------------

/** + 0 turns -0 into 0: there is no negative zero in the save. */
function round1(value) {
    return Math.round(value * 10) / 10 + 0;
}

function makeTrack(x, y, spacing) {
    return { points: [round1(x), round1(y)], spacing: spacing, open: 0 };
}

function follow(track, x, y, length) {
    track.open += length;
    if (track.open < track.spacing) return;
    track.points.push(round1(x), round1(y));
    track.open = 0;
    if (track.points.length > 2 * MAX_POINTS) {
        const kept = [];
        for (let i = 0; i < track.points.length; i += 4) kept.push(track.points[i], track.points[i + 1]);
        track.points = kept;
        track.spacing *= 2;
    }
}

/** A point that is in the trajectory in any case: impact, split, end. */
function pin(track, x, y) {
    track.points.push(round1(x), round1(y));
    track.open = 0;
}

// ---------------------------------------------------------------------------
// Flight
// ---------------------------------------------------------------------------

/** Number of the tank at this point, or -1. The own one only counts after the shell has left it. */
function tankHit(world, body, x, y) {
    for (let i = 0; i < world.shapes.length; i += 1) {
        if (world.shapes[i] === null) continue;
        const inside = inShape(world.shapes[i], x, y);
        if (i === body.own && !body.free) {
            if (!inside) body.free = true;
        } else if (inside) return i;
    }
    return -1;
}

/**
 * Moves body { x, y, vx, vy, own, free, length } up to the next event:
 * 'panzer', 'boden' (body stands at the last free point, hitX/hitY in the ground), 'rand',
 * 'teilung' (only with split) or 'weg' (only with limit).
 */
function advance(world, body, track, split, limit) {
    const terrain = world.terrain;
    body.tank = -1;
    for (let n = 0; n < MAX_STEPS; n += 1) {
        const high = body.y < world.sky;
        const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
        const longest = high ? SKY_TIME : TIME_STEP;
        const reach = high ? SKY_STEP : STEP;
        const dt = speed * longest > reach ? reach / speed : longest;
        const x = body.x + body.vx * dt + 0.5 * world.push * dt * dt;
        const y = body.y + body.vy * dt + 0.5 * world.gravity * dt * dt;
        body.vx += world.push * dt;
        body.vy += world.gravity * dt;

        if (x < 0 || x >= W) {
            body.x = Math.max(0, Math.min(W, x));
            body.y = y;
            pin(track, body.x, y);
            return 'rand';
        }
        if (!high) {
            const tank = tankHit(world, body, x, y);
            if (tank >= 0) {
                body.x = x;
                body.y = y;
                body.tank = tank;
                pin(track, x, y);
                return 'panzer';
            }
            if (terrain.solidAt(x, y)) {
                body.hitX = x;
                body.hitY = y;
                pin(track, x, y);
                return 'boden';
            }
        } else body.free = true;

        const length = speed * dt;
        body.x = x;
        body.y = y;
        body.length += length;
        follow(track, x, y, length);
        if (split && body.vy >= 0 && body.length >= SPLIT_AFTER) {
            pin(track, x, y);
            return 'teilung';
        }
        if (limit > 0 && body.length >= limit) {
            pin(track, x, y);
            return 'weg';
        }
    }
    // Unreachable: gravity brings every shell back long before.
    body.hitX = body.x;
    body.hitY = body.y;
    return 'boden';
}

/**
 * Starting point in the barrel. If the barrel is stuck in the slope or in another tank, the flight begins at
 * the last free spot and ends there at once.
 */
function launch(world, by, angle, power) {
    const shape = world.shapes[by];
    const dx = cos(angle), dy = 0 - sin(angle);
    let free = 0;
    for (let d = 0; d <= shape.barrel; d += 0.85) {
        const x = shape.turretX + dx * d, y = shape.turretY + dy * d;
        if (x < 0 || x >= W || world.terrain.solidAt(x, y)) break;
        if (world.shapes.some((other, i) => i !== by && other !== null && inShape(other, x, y))) break;
        free = d;
    }
    const speed = speedOf(power);
    const x = shape.turretX + dx * free, y = shape.turretY + dy * free;
    return {
        x: x, y: y, vx: dx * speed, vy: dy * speed,
        own: by, free: !inShape(shape, x, y), length: 0, tank: -1, hitX: x, hitY: y
    };
}

function burstAt(x, y, kind, hit) {
    return {
        x: round1(x), y: round1(y), kind: kind, hit: hit,
        lost: false, whole: false
    };
}

function endOf(body, result, ammo) {
    if (result === 'rand') {
        const gone = burstAt(body.x, body.y, 'leer', -1);
        gone.lost = true;
        return gone;
    }
    if (result === 'panzer') return burstAt(body.x, body.y, ammo.burst, body.tank);
    return burstAt(body.hitX, body.hitY, ammo.burst, -1);
}

/** Unit vector out of the ground, from the distribution of the ground around the impact. */
function normalAt(terrain, x, y) {
    let nx = 0, ny = 0;
    for (let a = 0; a < 360; a += 22.5) {
        const dx = cos(a), dy = sin(a);
        for (let r = 3; r <= 9; r += 3) {
            if (!terrain.solidAt(x + dx * r, y + dy * r)) continue;
            nx -= dx;
            ny -= dy;
        }
    }
    const size = Math.sqrt(nx * nx + ny * ny);
    return size < 0.5 ? { x: 0, y: -1 } : { x: nx / size, y: ny / size };
}

function bounce(world, body) {
    const n = normalAt(world.terrain, body.hitX, body.hitY);
    const into = body.vx * n.x + body.vy * n.y;
    if (into >= 0) return false;
    const alongX = body.vx - into * n.x, alongY = body.vy - into * n.y;
    body.vx = alongX * BOUNCE_ALONG - into * n.x * BOUNCE_NORMAL;
    body.vy = alongY * BOUNCE_ALONG - into * n.y * BOUNCE_NORMAL;
    return body.vx * body.vx + body.vy * body.vy >= BOUNCE_LEAST * BOUNCE_LEAST;
}

/** Keeps digging straight ahead: up to the tank, into the open, to the bedrock or until the force runs out. */
function dig(world, body, track, ammo) {
    const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy) || 1;
    const dx = body.vx / speed * STEP, dy = body.vy / speed * STEP;
    let force = ammo.drill;
    let x = body.hitX, y = body.hitY;
    let tank = -1;
    while (force > 0) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= W) break;
        tank = tankHit(world, body, nx, ny);
        if (tank >= 0) {
            x = nx;
            y = ny;
            break;
        }
        const material = world.terrain.materialAt(nx, ny);
        if (material === BEDROCK) break;
        x = nx;
        y = ny;
        if (material === AIR) break;
        force -= STEP * DIG[material];
    }
    pin(track, x, y);
    return burstAt(x, y, ammo.burst, tank);
}

function scatter(world, body, ammo, paths, bursts) {
    const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
    const spread = Math.max(speed, speedOf(35)) * SPLIT_SPREAD;
    for (let i = 0; i < ammo.split; i += 1) {
        const piece = Object.assign({}, body);
        piece.vx += (i - (ammo.split - 1) / 2) * spread;
        piece.free = true;
        const track = makeTrack(piece.x, piece.y, 8);
        const result = advance(world, piece, track, false, 0);
        paths.push(track.points);
        bursts.push(endOf(piece, result, ammo));
    }
}

function single(world, by, ammo, angle, power, paths, bursts) {
    const body = launch(world, by, angle, power);
    const track = makeTrack(body.x, body.y, 6);
    let result = advance(world, body, track, ammo.split > 0, 0);
    for (let n = 0; result === 'boden' && n < (ammo.bounces || 0); n += 1) {
        if (!bounce(world, body)) break;
        result = advance(world, body, track, false, 0);
    }
    if (result === 'teilung') {
        paths.push(track.points);
        scatter(world, body, ammo, paths, bursts);
        return;
    }
    const burst = result === 'boden' && ammo.drill > 0 ? dig(world, body, track, ammo) : endOf(body, result, ammo);
    burst.whole = ammo.split > 0;
    paths.push(track.points);
    bursts.push(burst);
}

export function shoot(world, by, ammo, angle, power) {
    const paths = [], bursts = [];
    single(world, by, ammo, angle, power, paths, bursts);
    if (ammo.fan > 0) {
        single(world, by, ammo, angle + ammo.fan, power, paths, bursts);
        single(world, by, ammo, angle - ammo.fan, power, paths, bursts);
    }
    return { paths: paths, bursts: bursts };
}

export function rawDamage(shapes, bursts, ammo, reach) {
    const direct = shapes.map(() => 0), blast = shapes.map(() => 0);
    for (const burst of bursts) {
        if (burst.lost) continue;
        const force = burst.whole ? ammo.whole : ammo;
        const radius = force.radius * reach;
        for (let i = 0; i < shapes.length; i += 1) {
            if (shapes[i] === null) continue;
            if (burst.hit === i) {
                direct[i] += force.direct;
                continue;
            }
            const gap = shapeDistance(shapes[i], burst.x, burst.y);
            if (gap < radius) blast[i] += force.blast * (1 - gap / radius);
        }
    }
    return { direct: direct, blast: blast };
}

export function previewPath(world, by, angle, power, share) {
    const body = launch(world, by, angle, power);
    const track = makeTrack(body.x, body.y, 9);
    advance(world, body, track, false, share * flightRange(world, power));
    return track.points;
}

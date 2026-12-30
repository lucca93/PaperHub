// Paints mission points and roads of the map. Shape = type of mission, fill and sign = state.
// That way everything stays distinguishable in grayscale too.
//
//   paintNode(ctx, spot, x, y, scale)   spot = { kind, state, near, stars } from einsatz.mjs, center at (x, y)
//   paintRoad(ctx, road)                road = { points, state }
//   radiusOf(spot)                      radius without stars

import { C } from './style.mjs';

const RADIUS = { haupt: 35, neben: 41, boss: 46, turnier: 42, stufe: 44, fund: 40 };

export function radiusOf(spot) {
    if (spot.state === 'gesperrt') return spot.near ? 0.78 * RADIUS[spot.kind] : 15;
    return spot.state === 'geheim' ? 32 : RADIUS[spot.kind];
}

function around(ctx, x, y, corners, turn, outer, inner) {
    ctx.beginPath();
    for (let i = 0; i < corners; i += 1) {
        const r = i % 2 ? inner : outer, a = turn + 2 * Math.PI * i / corners;
        ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
    }
    ctx.closePath();
}

function outline(ctx, kind, x, y, r) {
    if (kind === 'neben') around(ctx, x, y, 4, 0, r, r);
    else if (kind === 'boss') around(ctx, x, y, 8, Math.PI / 8, r, r);
    else if (kind === 'turnier') {
        ctx.beginPath();
        ctx.moveTo(x - 0.86 * r, y - 0.86 * r);
        ctx.lineTo(x + 0.86 * r, y - 0.86 * r);
        ctx.lineTo(x + 0.86 * r, y + 0.16 * r);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - 0.86 * r, y + 0.16 * r);
        ctx.closePath();
    } else if (kind === 'stufe') around(ctx, x, y, 20, 0, r, 0.8 * r);
    else if (kind === 'fund') {
        ctx.beginPath();
        ctx.rect(x - 0.8 * r, y - 0.8 * r, 1.6 * r, 1.6 * r);
    } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
    }
}

function star(ctx, x, y, r) {
    ctx.beginPath();
    for (let k = 0; k < 10; k += 1) {
        const d = k % 2 ? 0.45 * r : r, a = k * Math.PI / 5;
        ctx.lineTo(x + d * Math.sin(a), y - d * Math.cos(a));
    }
    ctx.closePath();
}

function lock(ctx, x, y, s, tint) {
    ctx.fillStyle = tint;
    ctx.fillRect(x - 11 * s, y - 2 * s, 22 * s, 17 * s);
    ctx.strokeStyle = tint;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(x, y - 4 * s, 7.5 * s, Math.PI, 2 * Math.PI);
    ctx.lineTo(x + 7.5 * s, y);
    ctx.moveTo(x - 7.5 * s, y - 4 * s);
    ctx.lineTo(x - 7.5 * s, y);
    ctx.stroke();
}

export function paintNode(ctx, spot, x, y, scale) {
    const s = scale, r = radiusOf(spot) * s;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash([]);
    if (spot.state === 'gesperrt') {
        outline(ctx, spot.near ? spot.kind : 'haupt', x, y, r);
        ctx.fillStyle = C.stone;
        ctx.fill();
        ctx.lineWidth = 4 * s;
        ctx.strokeStyle = C.muted;
        ctx.stroke();
        if (spot.near) lock(ctx, x, y - 2 * s, 0.85 * s, C.muted);
        return;
    }
    // Light halo: lifts the point off the colourful background
    outline(ctx, spot.kind, x, y, r);
    ctx.lineWidth = 15 * s;
    ctx.strokeStyle = C.white;
    ctx.stroke();
    ctx.fillStyle = spot.state === 'offen' ? C.yellow : spot.state === 'gewonnen' ? C.oliveDark : C.white;
    ctx.fill();
    ctx.lineWidth = 6 * s;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
    if (spot.state === 'geheim') {
        ctx.lineWidth = 6 * s;
        ctx.beginPath();
        ctx.arc(x, y - 7 * s, 8 * s, 1.05 * Math.PI, 2.35 * Math.PI);
        ctx.quadraticCurveTo(x, y + 2 * s, x, y + 7 * s);
        ctx.stroke();
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.arc(x, y + 17 * s, 4 * s, 0, 2 * Math.PI);
        ctx.fill();
    }
    if (spot.state !== 'gewonnen') return;
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(x - 15 * s, y - 4 * s);
    ctx.lineTo(x - 4 * s, y + 8 * s);
    ctx.lineTo(x + 16 * s, y - 16 * s);
    ctx.stroke();
    // Three stars on a band at the lower edge
    const top = y + r - 16 * s;
    ctx.fillStyle = C.ink;
    ctx.fillRect(x - 44 * s, top, 88 * s, 30 * s);
    for (let n = 0; n < 3; n += 1) {
        star(ctx, x + (n - 1) * 28 * s, top + 16 * s, 13 * s);
        ctx.fillStyle = n < spot.stars ? C.yellow : C.ink;
        ctx.fill();
        ctx.lineWidth = 2 * s;
        ctx.strokeStyle = n < spot.stars ? C.yellow : C.steelLight;
        ctx.stroke();
    }
}

function trace(ctx, points) {
    ctx.beginPath();
    points.forEach((point, n) => { if (n === 0) ctx.moveTo(point[0], point[1]); else ctx.lineTo(point[0], point[1]); });
}

/** Won: continuous band. Open: wide yellow dashes. Locked: small pale dots. */
export function paintRoad(ctx, road) {
    ctx.lineJoin = 'round';
    ctx.lineCap = road.state === 'gesperrt' ? 'round' : 'butt';
    ctx.setLineDash([]);
    trace(ctx, road.points);
    if (road.state === 'gesperrt') {
        // Dash lengths count in Qt as multiples of the line width
        ctx.setLineDash([0.1, 2.2]);
        ctx.lineWidth = 9;
        ctx.strokeStyle = C.white;
        ctx.stroke();
        ctx.setLineDash([0.18, 3.78]);
        ctx.lineWidth = 5;
        ctx.strokeStyle = C.muted;
        ctx.stroke();
        ctx.setLineDash([]);
        return;
    }
    ctx.lineWidth = 18;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.strokeStyle = road.state === 'gewonnen' ? C.olive : C.white;
    ctx.stroke();
    if (road.state !== 'offen') return;
    ctx.setLineDash([1.6, 1.2]);
    ctx.strokeStyle = C.yellow;
    ctx.stroke();
    ctx.setLineDash([]);
}

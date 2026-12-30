
/*
 * Own vector patterns for common digit shapes. The stroke order
 * is free. Uniform sampling prevents slow movements
 * from getting more weight than fast ones.
 */
const shapes = [
    [1, "40,0 40,100"],
    [1, "8,28 40,0 40,100"],
    [1, "5,26 39,0 39,100 / 7,100 72,100"],
    [2, "7,22 18,6 39,0 61,10 66,25 58,43 42,60 7,98 68,98"],
    [2, "6,17 29,2 53,5 65,22 59,39 38,62 10,94 67,100"],
    [3, "7,9 32,0 56,6 63,21 53,38 35,47 57,53 68,70 63,86 43,100 17,98 5,91"],
    [3, "6,0 66,0 39,43 61,50 69,70 61,91 42,100 18,99 5,90"],
    [4, "47,0 4,63 71,63 / 51,18 51,100"],
    [4, "10,3 3,59 58,59 / 52,0 52,100"],
    [4, "51,0 4,68 54,68 51,0 51,100"],
    [5, "67,0 14,0 6,47 26,41 51,45 67,61 67,79 52,95 31,100 6,93"],
    [5, "67,0 15,0 / 15,0 9,47 31,43 53,47 65,65 64,83 48,99 22,100 7,92"],
    [6, "60,0 40,8 21,28 9,53 8,77 20,94 37,100 55,94 67,77 65,59 53,47 33,44 11,56"],
    [6, "63,4 38,4 20,17 9,42 6,73 17,93 37,100 58,91 67,73 60,55 42,44 20,48 8,60"],
    [7, "5,2 70,2 46,42 23,100"],
    [7, "5,2 70,2 46,42 23,100 / 19,52 62,52"],
    [8, "36,49 18,37 9,21 18,6 37,0 56,6 65,22 56,38 36,49 14,62 6,77 14,93 36,100 60,94 69,78 60,62 36,49"],
    [8, "35,47 19,38 11,22 18,6 35,0 56,6 63,24 53,40 35,47 / 35,47 13,58 5,76 14,94 36,100 58,94 68,78 58,60 35,47"],
    [9, "64,41 48,54 28,54 12,44 5,27 12,10 29,0 48,4 62,17 68,40 64,66 50,87 29,100"],
    [9, "62,41 48,53 27,50 13,39 9,22 20,6 38,0 55,7 62,24 60,57 50,100"]
];

function pointCloud(strokes) {
    let loX = Infinity, loY = Infinity, hiX = -Infinity, hiY = -Infinity;
    for (const stroke of strokes) for (const p of stroke) {
        loX = Math.min(loX, p.x);
        loY = Math.min(loY, p.y);
        hiX = Math.max(hiX, p.x);
        hiY = Math.max(hiY, p.y);
    }
    const scale = Math.max(hiX - loX, hiY - loY);
    if (!Number.isFinite(scale) || scale < 22) return null;

    const points = [];
    const centerX = (loX + hiX) / 2;
    const centerY = (loY + hiY) / 2;
    const normalized = p => ({x: (p.x - centerX) / scale, y: (p.y - centerY) / scale});
    for (const stroke of strokes) {
        if (stroke.length < 2) continue;
        let a = normalized(stroke[0]);
        points.push(a);
        let remaining = 0.045;
        for (let i = 1; i < stroke.length; i++) {
            const b = normalized(stroke[i]);
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const length = Math.hypot(dx, dy);
            let travel = remaining;
            for (; travel <= length; travel += 0.045) {
                points.push({x: a.x + dx * travel / length, y: a.y + dy * travel / length});
            }
            remaining = travel - length;
            a = b;
        }
        points.push(a);
    }
    return points.length ? points : null;
}

const templates = shapes.map(([digit, drawing]) => {
    const strokes = drawing.split(" / ").map(line => line.split(" ").map(pair => {
        const pieces = pair.split(",").map(Number);
        return {x: pieces[0], y: pieces[1]};
    }));
    return {digit, points: pointCloud(strokes)};
});

function nearestSquared(a, b) {
    let sum = 0;
    for (const point of a) {
        let best = Infinity;
        for (const other of b) {
            const dx = other.x - point.x;
            const dy = other.y - point.y;
            best = Math.min(best, dx * dx + dy * dy);
        }
        sum += best;
    }
    return sum / a.length;
}

export function recognize(strokes) {
    const points = pointCloud(strokes);
    if (!points || points.length > 200) return 0;
    const scores = Array(10).fill(Infinity);
    for (const template of templates) {
        const score = (nearestSquared(points, template.points) + nearestSquared(template.points, points)) / 2;
        scores[template.digit] = Math.min(scores[template.digit], score);
    }
    let digit = 0;
    let best = Infinity;
    let second = Infinity;
    for (let i = 1; i < scores.length; i++) {
        if (scores[i] < best) {
            second = best;
            best = scores[i];
            digit = i;
        } else second = Math.min(second, scores[i]);
    }
    return best <= 0.015 && second - best >= 0.002 && second >= best * 1.25 ? digit : 0;
}

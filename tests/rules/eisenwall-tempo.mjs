// Unit of measure for runtime tests: how much slower than when idle is this machine computing right now?
// If other programs are running alongside, measured times and limit grow in the same proportion.

const IDLE = 4;         // ms for one unit on the idle development machine

function unit() {
    const list = [];
    let h = 1;
    for (let n = 0; n < 12000; n += 1) {
        h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + n | 0;
        if (n % 4 === 0) list.push([h & 1023, n]);
    }
    return list.sort((a, b) => a[0] - b[0]).length;
}
for (let n = 0; n < 40; n += 1) unit();

/** Factor from 1 upwards. Call several times during the measurement and take the average. */
export function slowness() {
    const start = performance.now();
    for (let n = 0; n < 3; n += 1) unit();
    return Math.max(1, (performance.now() - start) / 3 / IDLE);
}

import { feder, umriss } from "./figuren-stift.mjs"

// Laurel leaf with midrib, stem at the origin, tip upwards. About 20 high
export const kranzblatt = farbe => [umriss([[0, 1, 1], [6, -7], [5, -14], [0, -21, 1], [-5, -14], [-6, -7]], farbe, 2.2), feder([[0, 0], [0.4, -9], [0, -17]], 1.5, { an: 0.7 })]

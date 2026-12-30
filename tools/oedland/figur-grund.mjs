// Base figure: person in long underwear and socks. Closely cropped hair, calm face, gaze alert and neutral,
// so that every portrait fits.
import * as B from "./figurbau.mjs"
const { F, FUSSWINKEL, auge, RUMPF, S, armform, armring, beinform, beinring, beule, ei, haar, haarstoff, halb, handform, hautstoff, kn, kopf, mund, nase, raum, reif, schnitt, setze, stab, stoff, straehnen, strichfeld, teil, vereint, weich, zotteln } = B

// Foot in sock: f 0 left, 1 right, d allowance
export const fussform = (i, d = 0) => { const R = raum({ gier: FUSSWINKEL[i], nach: S.fuss[i] }); return setze(schnitt(0.2, weich(1.0, ei([0, -0.75, 2.6], [1.5 + d, 1.15 + d, 2.7 + d]), stab([0, 0.6, -0.4], [0, -0.7, 1.4], 1.45 + d, 1.35 + d), ei([0, -0.8, -0.9], [1.35 + d, 1.15 + d, 1.4 + d])), halb([0, -1.95, 0], [0, -1, 0])), R) }

export const GRUND = {
    grund: {
        z: 10, wurf: false,
        stoffe: {
            haut: hautstoff("#C99A76", { schatten: 0.5, licht: 0.86 }), haar: haarstoff("#65503F", straehnen([0, 4, -3], [0, 1, 0.1], 90, 5, 0.1), { hell: "#96795F", korn: 1 }),
            wolle: stoff("#D8CCAD", { hell: "#F2EAD2", dunkel: "#A6977B", tief: "#77694F", strich: strichfeld(0.5, 0.8, 0.3, 0.42) }), rippe: stoff("#C4B694", { hell: "#E4D9BC", dunkel: "#96876A", tief: "#6C5E46" }), socke: stoff("#8E9490", { hell: "#B9BEB6", dunkel: "#666B6B" }), ferse: stoff("#B5653C", { hell: "#D98B5C" })
        },
        bau: () => {
            const Z = kopf({}, {}), T = Z.T
            const arme = [0, 1].map(i => beule(armform(S, i, { r: [2.05, 1.7, 1.25], bis: 0.94 }), kn(5 + i * 9, 0.44, 0.22), 1.2)), beine = [0, 1].map(i => beule(beinform(S, i, { r: [3.55, 2.45, 1.5], bis: 0.93, wade: 0.42 }), kn(3 + i * 7, 0.34, 0.26), 1.2))
            return {
                zeug: Z,
                teile: [
                    Z.teile, T("haar", "haar", haar({ g: Z.G }, { oben: 0.75, seite: 0.3, hinten: 0.4, k: 0.2, ansatz: [[10, 7.6], [7.6, 7.2], [6.4, 6.2], [5.4, 5.0], [4.4, 4.4], [3.4, 2.0], [2.7, -0.4], [1.5, -1.2], [0.9, 0.6], [-0.4, 2.2], [-2.6, 2.0], [-3.4, -3.0], [-5, -6.0], [-12, -6.6]] }), { innen: 0.5 }),
                    teil("hemd", "wolle", weich(0.7, beule(schnitt(0.2, RUMPF, stab([0, 15, 0], [0, -4, 0], 30)), kn(4, 0.32, 0.3), 1.3), ...arme, ...beine), undefined, { fein: 0.3, e: 0.07 }),
                    teil("saum", "rippe", vereint(reif([0, 16.1, 0.35], [0, 1, 0.34], 2.7, 0.42, 0.6), armring(0, 1.9, 1.2, 0.35, 0.8), armring(1, 1.9, 1.2, 0.35, 0.8), beinring(0, 1.9, 1.45, 0.35, 0.8), beinring(1, 1.9, 1.45, 0.35, 0.8)), undefined, { fein: 0.16 }),
                    teil("haende", "haut", vereint(handform(0), handform(1)), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }),
                    teil("socken", "socke", vereint(fussform(0), fussform(1)), undefined, { fein: 0.2 })
                ]
            }
        },
        malt: K => {
            K.gesicht(K.e.zeug, G => {
                // Calm, alert gaze: eye socket slightly shaded, lid slit, dark iris without colour, so that every portrait fits
                for (const s of [-1, 1]) {
                    G.fleck([[s * 1.35, 1.7], [s * 3.2, 2.1], [s * 5.1, 1.5], [s * 5.3, 0.4], [s * 3.4, 0.7], [s * 1.6, 0.3]], "#6B4433", 0.5)
                    auge(G, s, { offen: 0.62, unten: 0.42, iris: "#43352B", falte: 0.2, traene: 0.5, neig: 0.08, weiss: "#EFE6D2" })
                    G.strich([[s * 1.2, 1.6], [s * 3.0, 2.25], [s * 5.2, 1.5]], 6.4, { farbe: "#3A2A20", an: 0.5, ab: 0.2 })
                }
                nase(G, { kraft: 0.8 }); mund(G, { ecke: 0, rot: "#A4614C", kraft: 0.8, o: 0.5 })
            }, 0.62)
            const h = K.an("hemd")
            // Button placket, seam at the crotch, darned knee, elbow
            h.strich([[0.1, 15.6], [0.25, 9], [0.1, 2.4], [0, -3.4]], 3.2).strich([[-1.1, 15.4], [-1.0, 9], [-1.0, 3]], 2.2, { o: 0.7 })
            for (const y of [13.6, 10.9, 8.2, 5.5, 2.8]) h.knopf(-0.42, y, 0.3, "#B9A67C", 2.4)
            h.strich([[-6.2, 2.6], [-3, 1.8], [0, 1.7], [3, 1.9], [6.2, 2.7]], 2.6, { o: 0.6 })
            h.flicken([[-6.5, -11.6], [-3.6, -11.4], [-3.5, -15.0], [-6.4, -15.2]], "#B9654A")
            h.naht([[4.2, -11.2], [5.8, -12.6]], { farbe: "#6D5B44" }); h.naht([[4.1, -12.4], [5.7, -13.8]], { farbe: "#6D5B44" }); h.naht([[5.9, -11.4], [4.0, -13.4]], { farbe: "#6D5B44" })
            const so = K.an("socken"); for (const s of [0, 1]) { const x = S.fuss[s][0] + (s ? 1.3 : -1.3); so.fleck([[x - 1.5, -26.8], [x + 1.4, -26.8], [x + 1.4, -28.4], [x - 1.5, -28.4]], s ? "#B5653C" : "#C98A3A", 1, 1); so.strich([[x - 1.6, -26.8], [x, -26.6], [x + 1.6, -26.8]], 2.6) }
        }
        ,
        davor: K => { K.dazu(zotteln(K, "haar", 210, (x, y) => [(x + 0.3) * 0.9 + 0.5, y > 24.2 ? y - 23.2 : -1.1], { hell: "#A98A6C", dunkel: "#3A2C22", lang: 0.62, w: 2.5, saat: 5, rand: 0.55 })) }
    }
}

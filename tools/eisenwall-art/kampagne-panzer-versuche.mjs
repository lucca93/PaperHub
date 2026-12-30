// Special vehicles (Maulwurf, Salamander, Molch) and experimental tanks (Polarlicht, Quecksilber, Gewitter) of the campaign.
// How a vehicle is set up is described in the header of kampagne-panzer.mjs.
import { fill, line, both, seg, lines, box, dot, dots, INK, CREAM, GLASS, GLOW, RED, WARN, EMBER, PAINT as p, STEEL, BRASS, CANVAS } from './kampagne-panzer-tusche.mjs'
import { spot, trunnion, lamp } from './kampagne-panzer-fahrzeuge.mjs'

export const VERSUCHE = {
    // Engineer: round hump, drill head as a snout, digging claw on the side
    maulwurf: {
        wheels: [[36, 140, 16], [68, 152, 13], [99, 152, 13], [130, 152, 13], [161, 152, 13], [192, 152, 13], [221, 141, 14]], road: [1, 2, 3, 4, 5], top: 130,
        track: { t: 8, step: 11 },
        hull(s) {
            // Drill head with screw thread
            s.plate([[232, 64, 2], [262, 82, 3], [294, 101, 2], [262, 119, 3], [232, 136, 2]], STEEL.base, {
                amp: .3, facets: [[STEEL.light, [[226, 56], [300, 100], [226, 88]]], [STEEL.dark, [[226, 116], [300, 101], [226, 146]]]] })
            s.add(line('M242 69Q250 100 238 133M256 78Q264 100 252 125M270 87Q275 100 267 116', 5))
            s.fine(line('M249 74Q257 100 245 129M263 83Q269 100 260 120', 1.4))
            s.plate([[226, 60, 3], [238, 60, 3], [238, 138, 3], [226, 138, 3]], WARN, { w: 5, amp: .3, facets: [[BRASS.light, box(220, 54, 244, 78)], [BRASS.dark, box(220, 122, 244, 144)]] })
            s.add(line('M228 84L236 76M228 100L236 92M228 116L236 108', 4))
            // Hump
            s.plate([[10, 128, 3], [6, 104, 14], [30, 78, 22], [74, 64, 26], [200, 74, 8], [230, 72, 5], [230, 130, 3]], p.base, {
                r: 2, facets: [[p.light, [[0, 88], [40, 54], [90, 50], [236, 64], [236, 84], [196, 86], [80, 78], [42, 90], [18, 112], [0, 112]]], [p.dark, box(0, 117, 236, 136)], [p.dark, [[0, 100], [20, 98], [26, 134], [0, 134]]]],
                hatch: [[[[8, 98], [44, 84], [48, 128], [10, 128]], 116, 8, 3]] })
            s.add(line('M62 70Q50 98 56 128M208 76L210 128', 4), fill(dots([[74, 112], [96, 112], [178, 112], [196, 112]], 2.8), INK))
            s.fine(line('M68 82L98 82M66 120L204 119M214 82L224 82M214 90L224 90', 1.4), fill(dots([[74, 92], [90, 92], [217, 104], [217, 120]], 1.6), INK))
            // Digging claw
            s.slot('fahrwerk')
            for (const [x, y] of [[238, 126], [238, 141], [232, 156]]) s.plate([[x, y - 5, 2], [x + 20, y - 3, 7], [x + 33, y + 11, 1], [x + 16, y + 8, 6], [x, y + 8, 2]], CREAM, { w: 4.5, amp: .2, facets: [['ceramicD', [[x - 4, y + 3], [x + 18, y + 4], [x + 36, y + 12], [x + 10, y + 16], [x - 4, y + 14]]]] })
            s.plate([[196, 112, 6], [222, 114, 6], [244, 124, 6], [244, 162, 6], [226, 164, 8], [206, 142, 8]], p.plain, { w: 5, facets: [[p.light, [[190, 106], [226, 106], [250, 122], [250, 134], [222, 126], [190, 124]]], [p.dark, [[204, 146], [250, 150], [250, 170], [214, 170]]]] })
            s.disc(214, 126, 6, STEEL.light, 4, true)
            s.add(line('M228 132L238 134M228 143L238 145M229 153L238 154', 3.6))
            s.slot('panzerung')
        },
        turret(s) {
            // Goggles
            s.slot('ziel')
            s.plate([[170, 44, 5], [196, 50, 5], [206, 60, 5], [200, 70, 5], [172, 68, 4]], STEEL.dark, { w: 4.5, amp: .3 })
            s.disc(195, 59, 8, GLASS, 4, true)
            s.add(line('M191 58Q192 54 196 54', 2.2, CREAM))
            s.slot('panzerung')
            s.plate([[104, 88, 3], [98, 66, 12], [116, 42, 16], [156, 38, 16], [182, 54, 12], [190, 80, 4], [184, 90, 3]], p.base, {
                facets: [[p.light, [[90, 30], [166, 26], [190, 48], [182, 58], [156, 49], [120, 53], [102, 72], [90, 72]]], [p.dark, box(90, 79, 196, 94)], [p.dark, [[90, 58], [108, 56], [112, 94], [90, 94]]]],
                hatch: [[[[98, 60], [118, 54], [122, 88], [102, 88]], 114, 7.5, 3]] })
            s.plate([[122, 43], [125, 32, 4], [146, 30, 4], [150, 41]], p.dark, { r: 1, w: 4.5 })
            s.fine(line('M112 84L178 83M128 48L156 45M130 37L142 36', 1.4), fill(dots([[126, 84], [164, 82], [176, 78]], 1.6), INK))
            trunnion(s, 13)
        },
        badge: [117, 70, 8.5],
        armor: { cheek: [[[164, 40], [184, 52], [193, 80], [186, 92], [166, 92]]], glacis: [[[176, 78], [226, 78], [226, 108], [178, 108]]], skirt: [16, 196, 118, 149, 4], cage: [[168, 34, 212, 92], [-6, 76, 44, 124, 'hull']] },
        places: {
            motor: [spot('motor', 72, 70, 46)], lager: [spot('lager', 93, 80, 34, 'turm')], tank: [spot('tank', 30, 118, 42)],
            ziel: [spot('ziel', 160, 43, 28)], neben: [spot('neben', 206, 77, 48)],
            nebel: [spot('nebel', 186, 90, 30, 'turm')], aktiv: [spot('aktiv', 34, 90, 28)], schild: [spot('schild', 106, 128, 32)], loescher: [spot('loescher', 74, 127, 28)],
            funk: [spot('funk', 100, 56, 28, 'hinten')], kran: [spot('kran', 38, 82, 68, 'hinten', 1)], drohne: [spot('drohne', 66, 46, 48)], spaten: [spot('spaten', 4, 173, 33, 'vorn', 1)],
            batterie: [spot('batterie', 152, 126, 44)], ersatz: [spot('ersatz', 190, 108, 38)], stuetzen: [spot('stuetzen', 40, 174, 32, 'vorn'), spot('stuetzen', 180, 174, 32, 'vorn')]
        }
    },

    // Fireproof: long flat lizard body with yellow spots, cooling crest on the back, upturned exhaust rear
    salamander: {
        wheels: [[50, 143, 13], [80, 152, 13], [111, 152, 13], [142, 152, 13], [173, 152, 13], [204, 152, 13], [234, 144, 13]], road: [1, 2, 3, 4, 5], top: 131,
        track: { t: 8, step: 11 }, roll: 'scheibe',
        hull(s) {
            // Rear pipe as a tail
            s.slot('motor')
            s.plate([[52, 122, 6], [20, 118, 16], [2, 92, 18], [4, 54, 8], [14, 36, 2], [24, 40, 2], [20, 60, 8], [22, 82, 12], [38, 96, 8], [60, 96, 4]], p.base, {
                facets: [[p.light, [[-4, 100], [-2, 40], [14, 30], [12, 62], [12, 92], [30, 110], [20, 122]]], [p.dark, [[26, 122], [14, 104], [22, 96], [40, 104], [64, 104], [64, 128]]]] })
            s.add(line('M4 74L20 74M8 96L24 88M22 114L34 97', 4))
            s.plate([[8, 45, 1], [11, 30, 1], [29, 34, 1], [26, 48, 1]], STEEL.dark, { w: 4.5, amp: .3, facets: [[EMBER, [[8, 26], [32, 30], [30, 38], [8, 34]]]] })
            s.slot('panzerung')
            // Body with a round head
            s.plate([[36, 124, 6], [40, 100, 10], [80, 90], [206, 90, 6], [244, 86, 14], [282, 100, 14], [289, 116, 8], [270, 128, 6], [234, 133, 4], [56, 133, 6]], p.base, {
                r: 2, facets: [[p.light, [[30, 84], [206, 82], [246, 78], [296, 104], [284, 108], [244, 97], [204, 100], [30, 104]]], [p.dark, [[30, 121], [240, 121], [292, 116], [292, 140], [30, 140]]]] })
            s.add(line('M286 112L262 114L254 131', 4), line('M218 92Q210 110 216 130', 4))
            for (const [x, y, a, b] of [[66, 109, 11, 7], [100, 107, 10, 7], [168, 108, 12, 7], [234, 116, 9, 6]])     // Fire spots
                s.plate([[x - a, y, 6], [x - a * .5, y - b, 6], [x + a * .7, y - b * .8, 6], [x + a, y + b * .3, 6], [x + a * .2, y + b, 6]], WARN, { w: 3.8, amp: .3, inner: true })
            s.disc(252, 101, 7.4, 'lamp', 4, true)
            s.add(line('M245 101L259 101', 2.6))
            s.plate([[240, 92, 2], [252, 89, 3], [264, 95, 2], [262, 99, 1], [251, 95, 2], [241, 98, 1]], p.dark, { w: 4, amp: .2, inner: true })
            s.fine(line('M52 98L200 97M60 127L208 127M226 126L262 124M262 96L278 104', 1.4), fill(dots([[84, 124], [120, 124], [156, 124], [192, 124], [274, 110]], 1.6), INK))
        },
        turret(s) {
            // Cooling crest
            const fin = (x, y, h, w) => s.plate([[x - w * .5, y, 1], [x - w * .75, y - h, 2], [x - w * .3, y - h * .96, 2], [x + w * .5, y, 1]], EMBER, { w: 4.5, amp: .2, facets: [[WARN, [[x - w, y - h - 3], [x - w * .1, y - h - 3], [x + w * .1, y - h * .45], [x - w, y - h * .45]]]] })
            fin(92, 68, 20, 17); fin(107, 58, 26, 18); fin(123, 52, 28, 18); fin(139, 48, 24, 17)
            s.plate([[92, 93, 3], [86, 76, 12], [104, 54, 14], [160, 44, 18], [206, 66, 14], [212, 84, 6], [204, 93, 3]], p.base, {
                facets: [[p.light, [[78, 48], [160, 34], [220, 64], [204, 72], [160, 55], [110, 64], [94, 80], [78, 80]]], [p.dark, box(78, 83, 220, 98)]] })
            s.plate([[172, 72, 5], [180, 63, 5], [194, 68, 5], [192, 78, 5], [180, 80, 5]], WARN, { w: 3.8, amp: .3, inner: true })
            s.fine(line('M106 88L200 87M116 58L156 50', 1.4), fill(dots([[98, 86], [128, 86], [164, 85]], 1.6), INK))
            trunnion(s, 13)
        },
        badge: [115, 75, 8.5],
        armor: { cheek: [[[168, 44], [208, 64], [215, 85], [206, 95], [170, 95]]], glacis: [[[222, 88], [246, 84], [270, 92], [284, 108], [264, 126], [224, 130]]], skirt: [40, 236, 119, 150, 5], cage: [[176, 40, 224, 94], [36, 88, 82, 126, 'hull']] },
        places: {
            motor: [spot('motor', 64, 95, 44)], lager: [spot('lager', 93, 92, 33, 'turm')], tank: [spot('tank', 54, 128, 40)],
            ziel: [spot('ziel', 166, 47, 28)], neben: [spot('neben', 226, 91, 48)],
            nebel: [spot('nebel', 206, 91, 30, 'turm')], aktiv: [spot('aktiv', 262, 93, 28)], schild: [spot('schild', 126, 130, 30)], loescher: [spot('loescher', 90, 130, 28)],
            funk: [spot('funk', 84, 74, 28, 'hinten')], kran: [spot('kran', 0, 104, 64, 'hinten', 1)], drohne: [spot('drohne', 62, 60, 46)], spaten: [spot('spaten', 264, 173, 33, 'vorn')],
            batterie: [spot('batterie', 172, 130, 42)], ersatz: [spot('ersatz', 218, 129, 36)], stuetzen: [spot('stuetzen', 36, 174, 32, 'vorn'), spot('stuetzen', 248, 174, 32, 'vorn')]
        }
    },

    // Recovery tank for water: boat hull with a high bow, propeller and rudder at the rear, snorkel, portholes
    molch: {
        wheels: [[56, 146, 12], [82, 155, 10], [106, 155, 10], [130, 155, 10], [154, 155, 10], [178, 155, 10], [202, 155, 10], [226, 146, 12]], road: [1, 2, 3, 4, 5, 6], top: 136,
        track: { t: 8, step: 11 },
        hull(s) {
            // Propeller in a ring
            s.slot('motor')
            s.add(line('M16 122L40 122', 9), line('M16 122L40 122', 3.6, STEEL.light))
            s.disc(12, 122, 19, STEEL.base, 5).disc(12, 122, 13, INK, 0, true)
            s.add(fill('M12 122Q2 118 5 111Q13 110 12 122ZM12 122Q24 116 24 124Q20 132 12 122ZM12 122Q14 134 6 133Q0 126 12 122Z', BRASS.base), fill(dot(12, 122, 3.6), STEEL.light))
            s.slot('panzerung')
            // Rudder blade
            s.plate([[36, 92, 2], [8, 60, 5], [4, 38, 3], [20, 36, 5], [58, 84, 2]], p.light, { w: 5, amp: .4, facets: [[p.base, [[0, 60], [14, 52], [50, 96], [30, 96]]]] })
            s.add(line('M16 48L28 74M26 46L42 74', 3.6))
            // Hull
            s.plate([[22, 104, 3], [28, 88, 5], [214, 86, 10], [254, 70, 8], [294, 60, 2], [284, 92, 16], [262, 124, 14], [236, 138, 5], [48, 138, 8]], p.base, {
                r: 2, facets: [[p.light, [[16, 82], [214, 78], [252, 62], [300, 52], [298, 68], [256, 82], [218, 97], [16, 99]]], [p.dark, [[16, 118], [230, 118], [262, 106], [292, 78], [300, 84], [270, 144], [16, 144]]]],
                hatch: [[[[26, 104], [58, 102], [64, 138], [44, 138]], 118, 8, 3]] })
            // Rubbing strake of rope
            s.add(line('M24 107L222 106Q258 98 284 74', 8), line('M24 107L222 106Q258 98 284 74', 3.4, CANVAS.base))
            s.fine(line(lines(Array.from({ length: 16 }, (_, i) => [[34 + i * 12, 108.6], [37 + i * 12, 104.6]])), 1.4))
            for (const x of [184, 208]) s.disc(x, 122, 7, BRASS.base, 4, true).disc(x, 122, 4, GLASS, 0, true)
            s.add(fill(dots([[74, 124], [96, 124]], 2.8), INK), line('M262 84L262 96M255 91Q262 101 269 90', 4))       // Anchor at the bow
            s.disc(262, 82, 3, STEEL.light, 3, true)
            s.fine(line('M40 94L206 93M226 88L256 76M62 131L232 131', 1.4), fill(dots([[50, 98], [80, 98], [226, 124], [240, 118]], 1.6), INK))
        },
        turret(s) {
            // Snorkel
            s.add(line('M90 88L90 -14Q90 -26 80 -26L76 -26', 17))
            s.pipe('M90 88L90 -14Q90 -26 80 -26L76 -26', 8, p.plain, p.light)
            s.plate([[68, -34, 2], [78, -34, 2], [78, -18, 2], [68, -18, 2]], STEEL.dark, { w: 4.5, amp: .2 })
            s.add(line('M86 14L94 14M86 44L94 44', 3.6), line('M92 30L112 52', 3.6))
            // Turret with breakwater
            s.plate([[104, 90, 3], [100, 62, 10], [120, 42, 12], [166, 40, 12], [186, 58, 8], [190, 82, 4], [184, 90, 3]], p.base, {
                facets: [[p.light, [[92, 34], [170, 30], [196, 58], [182, 62], [164, 51], [122, 53], [108, 66], [92, 68]]], [p.dark, box(92, 80, 200, 96)], [p.dark, [[92, 56], [108, 54], [112, 94], [92, 94]]]],
                hatch: [[[[100, 60], [120, 54], [124, 88], [102, 88]], 114, 7.5, 3]] })
            s.plate([[122, 43], [125, 31, 4], [148, 30, 4], [152, 41]], p.dark, { r: 1, w: 4.5 })
            s.plate([[192, 92, 2], [184, 66, 2], [191, 62, 2], [206, 90, 2]], p.light, { w: 4.5, amp: .3 })
            s.fine(line('M112 85L182 84M128 48L162 46M130 36L144 36', 1.4), fill(dots([[126, 84], [164, 83], [174, 60]], 1.6), INK))
            trunnion(s, 13)
        },
        badge: [119, 71, 8.5],
        armor: { cheek: [[[166, 38], [188, 56], [194, 82], [186, 92], [168, 92]]], glacis: [[[218, 86], [254, 70], [288, 62], [276, 94], [222, 104]]], skirt: [44, 240, 126, 153, 5], cage: [[174, 34, 216, 92], [30, 82, 76, 124, 'hull']] },
        places: {
            motor: [spot('motor', 60, 91, 42)], lager: [spot('lager', 98, 88, 33, 'turm')], tank: [spot('tank', 46, 124, 40)],
            ziel: [spot('ziel', 170, 44, 28)], neben: [spot('neben', 220, 88, 48)],
            nebel: [spot('nebel', 196, 88, 28, 'turm')], aktiv: [spot('aktiv', 254, 74, 28)], schild: [spot('schild', 116, 134, 30)], loescher: [spot('loescher', 82, 134, 28)],
            funk: [spot('funk', 110, 54, 27, 'hinten')], kran: [spot('kran', 10, 98, 64, 'hinten', 1)], drohne: [spot('drohne', 56, 58, 46)], spaten: [spot('spaten', 256, 173, 33, 'vorn')],
            batterie: [spot('batterie', 153, 134, 42)], ersatz: [spot('ersatz', 226, 120, 36)], stuetzen: [spot('stuetzen', 40, 174, 32, 'vorn'), spot('stuetzen', 238, 174, 32, 'vorn')]
        }
    },

    // Energy carrier: curtain of glowing cooling fins above the rear, smooth lens-shaped hull, saucer turret
    polarlicht: {
        wheels: [[44, 144, 14], [74, 153, 12], [103, 153, 12], [132, 153, 12], [161, 153, 12], [190, 153, 12], [220, 144, 13]], road: [1, 2, 3, 4, 5], top: 134,
        track: { t: 8, step: 11 }, roll: 'scheibe',
        hull(s) {
            s.slot('motor')
            // Fins from back to front, slightly wavy
            for (const [x, y] of [[104, 14], [84, -8], [64, -26], [44, -10], [24, 16]]) {
                s.plate([[x - 8, 98], [x - 10, y + 58, 10], [x - 4, y + 30, 10], [x - 11, y + 13, 1], [x + 9, y - 7, 1], [x + 13, y + 32, 10], [x + 7, y + 58, 10], [x + 9, 98]], GLOW, {
                    w: 5, amp: .3, facets: [[CREAM, [[x - 14, y - 9], [x - 3, y - 9], [x + 2, y + 30], [x - 4, y + 48], [x - 14, y + 48]]], [p.light, box(x - 20, y + 48, x + 20, 104)], [p.plain, box(x - 20, y + 62, x + 20, 104)]] })
                s.fine(line(`M${x + 2} ${y + 10}Q${x + 7} ${y + 32} ${x + 1} ${y + 56}`, 1.5))
            }
            s.slot('panzerung')
            s.plate([[8, 118, 8], [36, 98, 18], [110, 90], [192, 90, 14], [258, 102, 16], [286, 119, 5], [252, 134, 8], [38, 136, 10]], p.base, {
                r: 2, facets: [[p.light, [[0, 116], [30, 88], [110, 82], [200, 82], [292, 112], [280, 120], [252, 110], [190, 100], [40, 106], [14, 120]]], [p.dark, [[0, 124], [290, 124], [290, 142], [0, 142]]]] })
            s.add(line('M28 117L246 117', 9), line('M30 117L244 117', 4, GLOW))       // Light strip
            s.add(line('M202 92L212 112M66 95L64 112', 4), fill(dots([[262, 117], [270, 118]], 2.6), INK))
            s.fine(line('M74 102L196 100M216 102L256 112M48 128L244 128', 1.4), fill(dots([[90, 128], [130, 128], [170, 128], [210, 128], [86, 108], [180, 107]], 1.6), INK))
            lamp(s, [[236, 88], [249, 92], [252, 100], [247, 106], [236, 102]])
        },
        turret(s) {
            // Saucer with dome
            s.plate([[112, 58, 4], [118, 36, 14], [150, 30, 14], [172, 40, 12], [180, 58, 4]], p.base, { facets: [[p.light, [[104, 26], [176, 22], [184, 46], [166, 48], [148, 41], [124, 46], [104, 54]]]] })
            s.plate([[118, 93, 3], [84, 78, 6], [82, 68, 6], [112, 54, 10], [178, 54, 10], [214, 68, 6], [212, 78, 6], [184, 93, 3]], p.base, {
                facets: [[p.light, [[76, 64], [110, 46], [182, 46], [220, 66], [204, 70], [176, 62], [116, 62], [92, 72], [76, 72]]], [p.dark, box(76, 80, 220, 98)]] })
            s.add(line('M90 74L124 76M164 76L206 74', 5), line('M92 74L122 76M166 76L204 74', 1.9, GLOW))
            s.fine(line('M126 88L178 88M128 40L150 36', 1.4), fill(dots([[122, 86], [182, 86], [176, 60], [190, 66]], 1.6), INK))
            trunnion(s, 13)
        },
        badge: [113, 77, 8],
        armor: { cheek: [[[176, 50], [218, 67], [216, 80], [186, 95], [172, 90]]], glacis: [[[206, 90], [258, 101], [286, 118], [262, 130], [214, 122]]], skirt: [34, 238, 122, 151, 5], cage: [[178, 34, 224, 92], [6, 86, 54, 126, 'hull']] },
        places: {
            motor: [spot('motor', 46, 102, 46)], lager: [spot('lager', 90, 96, 32)], tank: [spot('tank', 34, 128, 40)],
            ziel: [spot('ziel', 154, 36, 28)], neben: [spot('neben', 214, 95, 46)],
            nebel: [spot('nebel', 204, 86, 28, 'turm')], aktiv: [spot('aktiv', 126, 43, 26)], schild: [spot('schild', 104, 134, 30)], loescher: [spot('loescher', 72, 134, 26)],
            funk: [spot('funk', 130, 42, 27, 'hinten')], kran: [spot('kran', 0, 106, 64, 'hinten', 1)], drohne: [spot('drohne', 246, 100, 44)], spaten: [spot('spaten', 254, 173, 33, 'vorn')],
            batterie: [spot('batterie', 146, 134, 42)], ersatz: [spot('ersatz', 226, 132, 38)], stuetzen: [spot('stuetzen', 24, 174, 32, 'vorn'), spot('stuetzen', 236, 174, 32, 'vorn')]
        }
    },

    // Lightning runner: teardrop hull on two triangular running gears, glass canopy, swept tail fin
    quecksilber: {
        wheels: [[62, 126, 12], [32, 155, 10], [62, 157, 8], [92, 155, 10], [222, 126, 12], [192, 155, 10], [222, 157, 8], [252, 155, 10]], road: [[1, 2, 3], [5, 6, 7]], top: 128,
        track: { t: 8, step: 11, groups: [[0, 1, 2, 3], [4, 5, 6, 7]] }, roll: 'scheibe',
        hull(s) {
            // Tail fins
            s.plate([[60, 88, 2], [14, 30, 3], [32, 28, 4], [100, 74, 2]], p.dark, { w: 4.5, amp: .3 })
            s.plate([[40, 100, 2], [-8, 52, 3], [10, 48, 4], [88, 84, 2]], p.light, { w: 4.5, amp: .3, facets: [[p.base, [[-10, 58], [10, 58], [84, 92], [60, 104], [30, 104]]]] })
            // Teardrop
            s.plate([[16, 116, 10], [18, 98, 14], [54, 82, 24], [120, 74, 20], [196, 78, 30], [292, 116, 2], [236, 125, 10], [168, 134, 10], [118, 134, 10], [54, 124, 10]], p.base, {
                r: 4, facets: [[p.light, [[8, 104], [16, 84], [60, 72], [120, 66], [210, 70], [300, 112], [260, 112], [196, 92], [120, 86], [56, 94], [24, 110]]], [p.dark, [[10, 114], [120, 118], [240, 114], [300, 116], [230, 140], [40, 140]]]] })
            s.add(line('M34 108Q120 92 212 104', 3.4, CREAM), line('M186 80Q200 100 194 128M96 78Q88 100 94 128', 4), fill(dots([[110, 118], [128, 119], [160, 119], [178, 118]], 2.7), INK))
            s.fine(line('M44 114Q120 104 240 112M104 126L186 126M208 90L254 107', 1.4), fill(dots([[64, 114], [78, 112], [210, 114], [226, 114]], 1.6), INK))
            s.plate([[238, 98, 3], [264, 108, 1], [246, 111, 2], [234, 106, 2]], 'lamp', { w: 4, amp: .2, inner: true })
        },
        turret(s) {
            s.plate([[92, 80, 3], [98, 58, 14], [132, 40, 18], [170, 44, 18], [236, 86, 2], [176, 90, 6], [104, 88, 4]], p.base, {
                facets: [[p.light, [[84, 50], [134, 28], [180, 36], [246, 86], [206, 80], [166, 55], [134, 51], [104, 66], [84, 78]]], [p.dark, [[84, 78], [180, 80], [246, 84], [246, 96], [84, 96]]]] })
            s.plate([[170, 54, 5], [186, 60, 2], [214, 78, 1], [180, 74, 3]], GLASS, { w: 4, amp: 0, inner: true })
            s.add(line('M176 58L184 71', 2.4, CREAM))
            s.plate([[108, 52, 2], [84, 24, 2], [96, 22, 3], [130, 42, 2]], p.dark, { w: 4.5, amp: .3 })
            s.fine(line('M112 62Q134 52 158 54M108 84L176 85', 1.4), fill(dots([[120, 82], [166, 82]], 1.6), INK))
            trunnion(s, 12)
        },
        badge: [118, 71, 8],
        armor: { cheek: [[[166, 42], [180, 47], [238, 86], [180, 93], [166, 88]]], glacis: [[[200, 80], [232, 90], [282, 114], [238, 123], [200, 124]]], skirt: [28, 256, 112, 140, 5], cage: [[172, 38, 220, 90], [8, 80, 56, 122, 'hull']] },
        places: {
            motor: [spot('motor', 54, 92, 42)], lager: [spot('lager', 94, 87, 32, 'turm')], tank: [spot('tank', 34, 119, 38)],
            ziel: [spot('ziel', 150, 43, 28)], neben: [spot('neben', 224, 90, 46)],
            nebel: [spot('nebel', 196, 88, 28, 'turm')], aktiv: [spot('aktiv', 124, 48, 26)], schild: [spot('schild', 112, 132, 30)], loescher: [spot('loescher', 82, 122, 26)],
            funk: [spot('funk', 112, 50, 27, 'hinten')], kran: [spot('kran', 8, 102, 62, 'hinten', 1)], drohne: [spot('drohne', 66, 62, 46)], spaten: [spot('spaten', 280, 173, 32, 'vorn')],
            batterie: [spot('batterie', 154, 132, 42)], ersatz: [spot('ersatz', 222, 122, 36)], stuetzen: [spot('stuetzen', 122, 174, 30, 'vorn'), spot('stuetzen', 164, 174, 30, 'vorn')]
        }
    },

    // Storm tip: anvil-shaped cloud turret, two lightning columns at the rear, forked bow with spark gap
    gewitter: {
        wheels: [[34, 142, 15], [70, 150, 15], [106, 150, 15], [142, 150, 15], [178, 150, 15], [214, 150, 15], [248, 141, 14]], road: [1, 2, 3, 4, 5], top: 128,
        track: { t: 8, step: 11 }, roll: 'nabe',
        hull(s) {
            // Lightning columns
            s.slot('motor')
            for (const [x, y] of [[46, 14], [20, 34]]) {
                s.under(seg([x - 2, y], [x + 2, y], [x + 2, 100], [x - 2, 100]) + 'Z')
                s.add(line(seg([x, y], [x, 98]), 11), line(seg([x, y], [x, 98]), 5, STEEL.base))
                for (let k = 0; k < 4; ++k) s.plate(box(x - 11 + k * .8, y + 18 + k * 11, x + 11 - k * .8, y + 24 + k * 11), BRASS.base, { r: 3, w: 4, amp: 0, facets: [[BRASS.light, box(x - 14, y + 16 + k * 11, x - 2, y + 28 + k * 11)]] })
                s.disc(x, y, 10.5, GLOW, 5)
                s.add(fill(dot(x - 3, y - 3, 3.6), CREAM))
            }
            s.slot('panzerung')
            // Forked bow
            s.plate([[226, 96, 2], [292, 94, 1], [270, 106, 2], [228, 114, 2]], p.light, { w: 5, amp: .3, facets: [[p.base, [[220, 104], [280, 100], [280, 118], [220, 118]]]] })
            s.plate([[226, 116, 2], [262, 116, 2], [290, 128, 1], [240, 134, 2]], p.dark, { w: 5, amp: .3 })
            s.add(line('M291 97L281 107L289 112L284 125', 6.5), line('M290 98L281 107L289 112L285 123', 2.6, GLOW))
            s.under('M288 97L280 107L286 112L282 125L287 125L291 112L284 107L292 98Z')
            // Jagged hull
            s.plate([[4, 116, 2], [16, 94, 3], [60, 88], [222, 88, 3], [246, 100, 3], [238, 110, 2], [252, 120, 3], [238, 132, 3], [28, 132, 4]], p.base, {
                r: 2, facets: [[p.light, [[0, 88], [222, 80], [254, 96], [246, 102], [218, 98], [0, 103]]], [p.dark, box(0, 121, 260, 138)], [p.dark, box(0, 88, 22, 138)]],
                hatch: [[box(8, 102, 42, 132), 118, 7.5, 2.5]] })
            s.add(line('M72 90L82 104L74 114L84 130M206 90L198 104L208 114L200 130', 4), fill(dots([[98, 111], [120, 111], [164, 111], [184, 111]], 2.8), INK))
            s.fine(line('M90 99L194 98M92 124L192 124M214 104L234 106M214 122L238 122', 1.4), fill(dots([[54, 110], [222, 112], [110, 120], [174, 120]], 1.6), INK))
        },
        turret(s) {
            // Anvil
            s.plate([[108, 92, 3], [100, 66, 4], [72, 48, 3], [62, 26, 4], [84, 14, 4], [206, 6, 5], [244, 20, 3], [226, 38, 4], [196, 52, 4], [190, 84, 3], [184, 92, 3]], p.base, {
                facets: [[p.light, [[54, 28], [84, 6], [210, -2], [252, 20], [230, 26], [206, 17], [90, 25], [66, 38], [54, 38]]], [p.dark, [[66, 44], [112, 58], [122, 96], [98, 96], [98, 70]]], [p.dark, [[190, 54], [232, 30], [240, 36], [206, 62], [196, 96], [180, 96]]], [p.dark, box(98, 82, 200, 98)]],
                hatch: [[[[72, 40], [110, 46], [118, 84], [102, 84], [96, 62]], 114, 8, 3]] })
            s.add(both('M184 24L170 45L180 46L170 70L194 40L183 39L194 22Z', WARN, 4))
            s.add(line('M104 34L150 31', 4.5))
            s.fine(line('M88 30L166 25M200 24L228 24M118 84L180 83M112 62L114 78', 1.4), fill(dots([[84, 36], [94, 40], [212, 34], [128, 84], [164, 84]], 1.7), INK))
            trunnion(s, 14)
        },
        badge: [121, 50, 8.5],
        armor: { cheek: [[[164, 6], [206, 2], [248, 19], [228, 41], [200, 56], [194, 88], [166, 92]]], glacis: [[[204, 86], [224, 86], [270, 100], [246, 110], [254, 122], [206, 122]]], skirt: [14, 250, 118, 149, 5], cage: [[182, 2, 238, 90], [-4, 84, 50, 126, 'hull']] },
        places: {
            motor: [spot('motor', 34, 95, 44)], lager: [spot('lager', 80, 90, 34)], tank: [spot('tank', 26, 122, 42)],
            ziel: [spot('ziel', 168, 13, 30)], neben: [spot('neben', 118, 17, 52)],
            nebel: [spot('nebel', 192, 90, 30, 'turm')], aktiv: [spot('aktiv', 218, 92, 30)], schild: [spot('schild', 98, 130, 32)], loescher: [spot('loescher', 64, 129, 28)],
            funk: [spot('funk', 84, 26, 27, 'hinten')], kran: [spot('kran', 10, 100, 66, 'hinten', 1)], drohne: [spot('drohne', 218, 14, 48)], spaten: [spot('spaten', 280, 173, 33, 'vorn')],
            batterie: [spot('batterie', 146, 129, 44)], ersatz: [spot('ersatz', 224, 130, 38)], stuetzen: [spot('stuetzen', 14, 174, 32, 'vorn'), spot('stuetzen', 250, 174, 32, 'vorn')]
        }
    }
}

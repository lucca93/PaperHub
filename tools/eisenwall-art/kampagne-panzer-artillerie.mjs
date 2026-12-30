// Artillery of the campaign: Kranich, Reiher, Rohrdommel and the collector's piece Donnerkeil.
// How a vehicle is set up is described in the header of kampagne-panzer.mjs.
import { fill, line, both, seg, lines, box, dot, dots, INK, CREAM, GLASS, RED, WARN, PAINT as p, STEEL, BRASS } from './kampagne-panzer-tusche.mjs'
import { spot, trunnion, lamp } from './kampagne-panzer-fahrzeuge.mjs'

export const ARTILLERIE = {
    // Gun carriage on a truck frame: toothed arc, slanted shield, cab at the front. Modelled on the duel's Kranich.
    kranich: {
        wheels: [[40, 145, 11], [66, 153, 12], [97, 153, 12], [128, 153, 12], [159, 153, 12], [190, 153, 12], [221, 153, 12], [246, 144, 11]], road: [1, 2, 3, 4, 5, 6], top: 130,
        track: { t: 8, step: 11 },
        hull(s) {
            // Elevation arc behind the carriage
            const gear = []
            for (let i = 0; i < 16; ++i) for (const [f, r] of [[-.3, 36], [-.17, 45], [.17, 45], [.3, 36]]) { const a = (i + f) / 16 * 2 * Math.PI; gear.push([144 + r * Math.cos(a), 64 + r * Math.sin(a)]) }
            s.slot('kanone')
            s.plate(gear, STEEL.base, { amp: 0, w: 4.5, facets: [[STEEL.light, [[88, 10], [196, 10], [88, 96]]]] })
            s.disc(144, 64, 26, STEEL.dark, 4, true)
            s.slot('panzerung')
            // Long low carriage with cab
            s.plate([[6, 122], [8, 107, 4], [204, 105], [212, 80, 6], [246, 79, 6], [268, 101, 5], [283, 110, 5], [281, 129, 4], [12, 129, 4]], p.base, {
                r: 2, facets: [[p.light, [[0, 100], [204, 98], [206, 74], [250, 74], [264, 87], [213, 89], [208, 113], [0, 114]]], [p.light, [[258, 94], [292, 108], [292, 115], [250, 109]]], [p.dark, box(0, 121, 290, 134)]],
                hatch: [[box(10, 110, 48, 129), 118, 8, 2.5]] })
            s.plate([[220, 90], [243, 90], [257, 104], [220, 105]], GLASS, { r: 2, w: 4.5, inner: true, amp: .3 })
            s.add(line('M232 92L228 103', 3, CREAM), line('M212 110L212 127M58 109L58 127', 4), fill(dots([[74, 117], [200, 117], [222, 117], [240, 117]], 2.7), INK))
            s.fine(line('M66 111L200 110M216 96L216 120M218 112L252 112M66 124L204 123', 1.4), fill(dots([[90, 121], [166, 121], [182, 121], [230, 124], [250, 124]], 1.6), INK))
            lamp(s, [[256, 99], [269, 101], [271, 110], [257, 110]])
        },
        turret(s) {
            // Side plate of the carriage
            s.plate([[86, 109, 2], [120, 50, 9], [138, 37, 10], [156, 38, 10], [172, 54, 9], [202, 109, 2]], p.base, {
                facets: [[p.light, [[106, 62], [138, 30], [160, 30], [180, 58], [168, 60], [154, 48], [138, 48], [124, 60], [98, 110], [80, 110]]], [p.dark, [[150, 86], [176, 70], [206, 112], [84, 112], [88, 102], [150, 102]]]],
                hatch: [[[[162, 80], [180, 70], [204, 110], [164, 110]], 118, 7.5, 3]] })
            s.plate([[130, 109], [133, 94, 5], [154, 94, 5], [158, 109]], INK, { r: 1, w: 3, inner: true, amp: .3 })
            s.fine(line('M116 74L132 50M136 44L154 44M100 100L126 100M166 62L188 104', 1.4), fill(dots([[126, 58], [162, 56], [108, 104], [186, 104]], 1.6), INK))
            // Gun shield
            s.plate([[163, 22, 3], [177, 17, 3], [205, 86, 3], [192, 94, 3]], p.base, { facets: [[p.light, [[175, 10], [184, 10], [214, 88], [199, 91]]]] })
            s.add(fill(dots([[176, 38], [192, 77]], 2.8), INK))
            s.fine(line('M172 28L196 86', 1.4), fill(dots([[180, 48], [184, 58], [188, 68]], 1.5), INK))
            trunnion(s, 14)
        },
        badge: [111, 92, 9],
        armor: { cheek: [[[160, 18], [179, 11], [210, 88], [192, 98]]], glacis: [[[214, 107], [257, 107], [268, 101], [284, 110], [281, 128], [214, 128]]], skirt: [18, 266, 121, 151, 5], cage: [[176, 8, 216, 98], [-4, 84, 50, 124, 'hull']] },
        places: {
            motor: [spot('motor', 32, 108, 46)], lager: [spot('lager', 78, 108, 38)], tank: [spot('tank', 26, 128, 40)],
            ziel: [spot('ziel', 228, 82, 30)], neben: [spot('neben', 236, 82, 50)],
            nebel: [spot('nebel', 212, 108, 30, 'turm')], aktiv: [spot('aktiv', 272, 104, 28)], schild: [spot('schild', 146, 130, 30)], loescher: [spot('loescher', 64, 128, 26)],
            funk: [spot('funk', 104, 70, 28, 'hinten')], kran: [spot('kran', 48, 108, 70, 'hinten', 1)], drohne: [spot('drohne', 76, 72, 48)], spaten: [spot('spaten', 280, 173, 33, 'vorn')],
            batterie: [spot('batterie', 180, 130, 42)], ersatz: [spot('ersatz', 234, 129, 40)], stuetzen: [spot('stuetzen', 14, 174, 33, 'vorn'), spot('stuetzen', 258, 174, 33, 'vorn')]
        }
    },

    // Long-range gunner: rangefinder on a curved neck, split trail to the rear, tall spoked wheels
    reiher: {
        wheels: [[58, 136, 13], [91, 147, 18], [130, 147, 18], [169, 147, 18], [208, 147, 18], [242, 135, 13]], road: [1, 2, 3, 4], top: 122,
        track: { t: 8, step: 11 }, roll: 'speiche', bolts: 6,
        extra(s) {
            // Split trail with spade
            s.slot('panzerung')
            s.plate([[66, 98, 2], [74, 112, 2], [26, 163, 2], [13, 154, 2]], p.base, { w: 4.5, amp: .3, facets: [[p.light, [[60, 92], [70, 104], [20, 158], [6, 150]]]] })
            s.add(line('M52 121L44 113M38 136L30 128', 3.6))
            s.plate([[0, 143, 3], [11, 140, 3], [36, 166, 3], [34, 174, 3], [6, 174, 3]], STEEL.base, { w: 4.5, amp: .3, facets: [[STEEL.light, [[-4, 136], [16, 136], [40, 166], [26, 166]]], [STEEL.dark, box(-4, 165, 26, 180)]] })
        },
        hull(s) {
            s.plate([[50, 118], [54, 100, 5], [96, 92], [198, 92, 5], [262, 107, 5], [272, 117, 4], [252, 125, 3], [66, 125, 4]], p.base, {
                r: 2, facets: [[p.light, [[44, 92], [96, 86], [200, 86], [282, 108], [276, 118], [250, 113], [196, 101], [44, 105]]], [p.dark, box(40, 116, 250, 130)]],
                hatch: [[[[52, 100], [78, 98], [74, 125], [52, 125]], 118, 7, 2.5]] })
            s.add(line('M206 94L214 122M102 94L101 122', 4), fill(dots([[114, 108], [134, 108], [154, 108], [174, 108], [192, 108]], 2.7), INK))
            s.fine(line('M108 101L194 100M212 102L256 113M216 114L252 119M108 119L206 118', 1.4), fill(dots([[224, 109], [240, 113], [84, 108], [84, 118]], 1.6), INK))
            lamp(s, [[232, 90], [245, 92], [250, 100], [246, 107], [232, 104]])
        },
        turret(s) {
            // Neck: double-curved tube, the rangefinder on top as a head
            const neck = 'M112 78Q78 62 90 34Q104 10 90 -10Q84 -22 96 -26'
            s.slot('ziel')
            s.add(line(neck, 17.5))
            s.pipe(neck, 8.5, STEEL.base, STEEL.light)
            s.add(line('M83 56L94 52M88 34L98 38M94 14L104 12', 3.6))
            // Sensor head: box with eyepiece, long lens to the front, two direction-finding rods to the rear
            s.under(seg([88, -34], [60, -42], [62, -40]) + 'Z')
            s.add(line('M90 -34L60 -42M88 -27L68 -28', 4.5), fill(dots([[59, -42], [67, -28]], 3), INK))
            s.plate([[118, -37, 1], [150, -34, 1], [150, -22, 1], [118, -20, 1]], STEEL.base, { w: 4.5, amp: .2, facets: [[STEEL.light, box(110, -42, 155, -30.5)], [STEEL.dark, box(110, -24.5, 155, -15)]] })
            s.plate([[148, -38, 1], [160, -40, 1], [160, -16, 1], [148, -18, 1]], STEEL.dark, { w: 4.5, amp: .2, facets: [[GLASS, box(155, -44, 164, -10)]] })
            s.plate([[84, -38, 4], [94, -42, 3], [122, -42, 4], [124, -18, 3], [90, -16, 4]], p.plain, { w: 4.5, amp: .2, facets: [[p.light, box(80, -46, 128, -34)], [p.dark, box(80, -22, 128, -10)]] })
            s.disc(103, -29, 6.4, STEEL.light, 4, true)
            s.add(fill(dot(103, -29, 2.6), INK), line('M116 -36L116 -23', 3.6))
            s.fine(line('M128 -32L128 -24M136 -31.500L136 -24.500', 1.4), fill(dots([[90, -36], [90, -22]], 1.4), INK))
            s.slot('panzerung')
            // Narrow turret with a steep front
            s.plate([[106, 93, 3], [98, 74, 8], [110, 46, 10], [152, 38, 8], [180, 44, 6], [196, 80, 5], [192, 93, 3]], p.base, {
                facets: [[p.light, [[90, 40], [152, 30], [186, 38], [204, 82], [190, 80], [176, 53], [152, 47], [116, 55], [94, 74]]], [p.dark, box(90, 83, 210, 98)], [p.dark, [[90, 60], [108, 56], [116, 98], [90, 98]]]],
                hatch: [[[[98, 62], [120, 58], [124, 92], [104, 92]], 114, 7.5, 3]] })
            s.add(line('M170 45L180 84', 4), fill(dots([[182, 62], [188, 76]], 2.7), INK))
            s.fine(line('M124 50L164 44M120 88L172 86M184 54L192 74', 1.4), fill(dots([[128, 84], [160, 83], [160, 48]], 1.6), INK))
            trunnion(s, 13)
        },
        badge: [120, 73, 8.5],
        armor: { cheek: [[[166, 38], [182, 40], [201, 81], [196, 93], [168, 93]]], glacis: [[[206, 90], [262, 104], [274, 116], [250, 126], [212, 116]]], skirt: [54, 246, 114, 144, 5], cage: [[176, 30, 214, 92], [40, 90, 86, 126, 'hull']] },
        places: {
            motor: [spot('motor', 76, 97, 42)], lager: [spot('lager', 102, 94, 32, 'turm')], tank: [spot('tank', 64, 121, 38)],
            ziel: [spot('ziel', 154, 42, 28)], neben: [spot('neben', 226, 98, 48)],
            nebel: [spot('nebel', 192, 91, 30, 'turm')], aktiv: [spot('aktiv', 126, 48, 28)], schild: [spot('schild', 122, 124, 30)], loescher: [spot('loescher', 92, 123, 26)],
            funk: [spot('funk', 122, 50, 27, 'hinten')], kran: [spot('kran', 58, 99, 62, 'hinten', 1)], drohne: [spot('drohne', 62, 70, 46)], spaten: [spot('spaten', 274, 172, 32, 'vorn')],
            batterie: [spot('batterie', 164, 123, 42)], ersatz: [spot('ersatz', 234, 122, 38)], stuetzen: [spot('stuetzen', 48, 174, 31, 'vorn'), spot('stuetzen', 244, 174, 31, 'vorn')]
        }
    },

    // Siege: vertical shell hoist with pulley, tall like the bird in the reeds, wide ribbed casemate, rear plate
    rohrdommel: {
        wheels: [[30, 143, 15], [58, 153, 12], [86, 153, 12], [114, 153, 12], [142, 153, 12], [170, 153, 12], [198, 153, 12], [226, 153, 12], [252, 143, 14]], road: [1, 2, 3, 4, 5, 6, 7], top: 132,
        track: { t: 8, step: 11 },
        hull(s) {
            s.plate([[10, 126], [12, 98, 5], [30, 90], [236, 90, 5], [272, 106, 5], [282, 120, 4], [272, 132, 4], [20, 132, 4]], p.base, {
                r: 2, facets: [[p.light, [[4, 84], [240, 84], [292, 108], [288, 120], [268, 114], [232, 100], [4, 102]]], [p.dark, box(0, 122, 290, 138)], [p.dark, box(0, 86, 24, 138)]],
                hatch: [[box(12, 102, 44, 132), 118, 8, 2.5]] })
            s.add(line('M232 93L240 129M92 92L92 129', 4), fill(dots([[106, 112], [128, 112], [172, 112], [194, 112], [216, 112]], 2.8), INK))
            s.fine(line('M98 104L226 102M242 106L272 118M98 124L232 124M50 104L86 103', 1.4), fill(dots([[56, 114], [76, 114], [250, 118], [262, 121]], 1.6), INK))
            lamp(s, [[250, 88], [263, 90], [268, 98], [264, 107], [250, 103]])
            // Rear plate against the recoil
            s.plate([[14, 104], [20, 116], [6, 138], [-2, 130]], STEEL.dark, { r: 1, w: 4.5, amp: .3 })
            s.plate([[-4, 116, 2], [5, 114, 3], [9, 150, 8], [20, 170, 2], [4, 173, 2], [-7, 158, 8]], STEEL.base, { w: 5, amp: .3, facets: [[STEEL.light, box(-10, 108, 24, 134)], [STEEL.dark, box(-10, 156, 24, 178)]] })
        },
        turret(s) {
            // Hoist: open shaft with two shells
            s.slot('lager')
            s.disc(88, -34, 9, STEEL.base, 4.5).disc(88, -34, 4, INK, 0, true)
            s.plate([[60, -14], [60, -34, 3], [78, -44, 3], [84, -40, 2], [106, -14]], p.plain, { w: 5, amp: .3, facets: [[p.light, [[56, -30], [80, -50], [88, -42], [74, -30], [72, -10], [56, -10]]]] })
            s.plate([[64, 92], [64, -15], [100, -15], [100, 92]], p.base, { r: 1, w: 5, amp: .4, facets: [[p.light, box(58, -20, 72, 96)], [p.dark, box(92, -12, 104, 96)]] })
            s.plate(box(73, -8, 91, 74), INK, { r: 2, w: 3, inner: true, amp: 0 })
            for (const y of [32, 72]) s.plate([[76, y], [76, y - 20], [82, y - 34, 2], [88, y - 20], [88, y]], BRASS.base, { w: 3, amp: 0, inner: true, facets: [[RED, box(70, y - 40, 94, y - 19)], [BRASS.light, box(70, y - 19, 80, y + 2)]] })
            s.add(line('M58 -15L106 -15', 6.5), line('M60 -15L104 -15', 2.2, STEEL.light), line('M73 34L91 34', 4))
            s.fine(line('M68 0L68 86M96 0L96 86M68 -22L88 -22M68 -28L80 -28', 1.4), fill(dots([[68, -6], [96, -6], [82, 82]], 1.5), INK))
            s.slot('panzerung')
            // Ribbed casemate with a far-projecting front
            s.plate([[100, 92, 3], [96, 34, 6], [112, 18, 5], [190, 16, 5], [226, 58, 5], [220, 84, 4], [210, 92, 3]], p.base, {
                facets: [[p.light, [[90, 10], [196, 8], [236, 58], [214, 60], [186, 28], [90, 31]]], [p.dark, box(90, 79, 240, 98)]] })
            s.add(line(lines([[[108, 36], [109, 74]], [[122, 34], [122, 40]], [[172, 32], [172, 38]], [[185, 34], [186, 76]], [[198, 46], [199, 76]], [[211, 62], [211, 76]]]), 5))
            s.add(line('M116 24L176 23', 4))
            s.fine(line('M114 38L115 74M178 34L179 74M192 42L193 76M205 56L205 76M106 87L214 85', 1.4), fill(dots([[104, 82], [130, 84], [158, 84], [204, 83]], 1.7), INK))
            trunnion(s, 17)
        },
        badge: [121, 57, 10],
        armor: { cheek: [[[178, 15], [194, 14], [230, 57], [224, 86], [212, 94], [180, 94]]], glacis: [[[236, 90], [272, 105], [284, 119], [274, 132], [242, 130]]], skirt: [12, 268, 124, 156, 5], cage: [[184, 14, 240, 92], [24, 20, 62, 88]] },
        places: {
            motor: [spot('motor', 36, 93, 46)], lager: [spot('lager', 122, 132, 36)], tank: [spot('tank', 38, 128, 42)],
            ziel: [spot('ziel', 170, 20, 32)], neben: [spot('neben', 130, 20, 54)],
            nebel: [spot('nebel', 216, 89, 33, 'turm')], aktiv: [spot('aktiv', 240, 94, 30)], schild: [spot('schild', 156, 130, 32)], loescher: [spot('loescher', 80, 130, 28)],
            funk: [spot('funk', 106, 28, 28, 'hinten')], kran: [spot('kran', 40, 92, 70, 'hinten', 1)], drohne: [spot('drohne', 38, 62, 48)], spaten: [spot('spaten', 284, 173, 34, 'vorn')],
            batterie: [spot('batterie', 198, 130, 44)], ersatz: [spot('ersatz', 244, 130, 40)], stuetzen: [spot('stuetzen', 34, 174, 33, 'vorn'), spot('stuetzen', 258, 174, 33, 'vorn')]
        }
    },

    // Collector's piece: coastal gun on a well-bed between two bogies, with loading crane, railing and buffers
    donnerkeil: {
        wheels: [[24, 146, 13], [49, 154, 11], [75, 154, 11], [100, 146, 13], [188, 146, 13], [213, 154, 11], [239, 154, 11], [264, 146, 13]],
        road: [[1, 2], [5, 6]], top: 130, track: { t: 8, step: 11, groups: [[0, 1, 2, 3], [4, 5, 6, 7]] },
        hull(s) {
            // Loading crane with hanging shell
            s.slot('lager')
            s.add(line('M50 -20L89 -34', 3.6), line('M89 -36L89 0', 3.6))
            s.plate([[44, 106], [47, -18, 3], [57, -18, 3], [60, 106]], p.plain, { w: 5, amp: .3, facets: [[p.light, box(40, -24, 51, 110)]] })
            s.plate([[42, -8, 2], [46, -20, 2], [92, -42, 3], [96, -34, 3], [58, -8, 2]], WARN, { w: 4.5, amp: .3, facets: [[BRASS.light, [[40, -18], [92, -48], [96, -40], [44, -10]]]] })
            s.add(line('M58 36L60 22M46 60L58 48M46 84L58 72', 3.6))
            s.plate([[80, 44], [80, 14], [89, -8, 3], [98, 14], [98, 44]], BRASS.base, { r: 1, w: 4.5, amp: 0, facets: [[RED, box(76, -14, 102, 15)], [BRASS.light, box(76, 15, 86, 48)], [BRASS.dark, box(93, 15, 102, 48)]] })
            s.add(line('M80 35L98 35', 3.4))
            s.slot('panzerung')
            // Bed with lowered middle
            s.plate([[4, 126], [4, 106, 3], [284, 106, 3], [284, 126], [180, 130, 4], [168, 154, 4], [120, 154, 4], [108, 130, 4]], p.base, {
                r: 2, facets: [[p.light, box(0, 100, 290, 115)], [p.dark, [[0, 122], [110, 122], [122, 142], [168, 142], [180, 122], [290, 122], [290, 160], [0, 160]]]] })
            s.add(line('M116 120L116 132M172 120L172 132M126 148L144 120L162 148M144 120L144 150', 4.5), fill(dots([[16, 119], [36, 119], [56, 119], [76, 119], [96, 119], [192, 119], [212, 119], [232, 119], [252, 119], [272, 119]], 2.7), INK))
            s.fine(line('M10 111L278 111M10 123L104 123M184 123L278 123M130 151L158 151', 1.4))
            // Buffers at both ends
            for (const [x, d] of [[2, -1], [286, 1]]) {
                s.pipe(seg([x, 116], [x + d * 7, 116]), 6, STEEL.base)
                s.plate(box(x + d * 8 - 3, 105, x + d * 8 + 3, 127), STEEL.light, { r: 3, w: 4.5, amp: 0 })
            }
            // Railing at the front
            s.under(seg([214, 90], [262, 90], [262, 93], [214, 93]) + 'Z')
            s.add(line('M216 106L216 91L262 91L262 106M239 91L239 106M216 99L262 99', 4))
        },
        turret(s) {
            // Breech and cradle behind the shield
            s.slot('kanone')
            s.plate([[92, 50, 4], [120, 44, 2], [120, 84, 2], [92, 78, 4]], STEEL.base, { w: 5, amp: .3, facets: [[STEEL.light, box(80, 40, 124, 57)], [STEEL.dark, box(80, 72, 124, 90)]] })
            s.add(line('M104 48L104 81', 4), fill(dot(97, 64, 2.6), INK))
            s.slot('panzerung')
            s.plate([[110, 108, 2], [106, 68, 6], [120, 22, 10], [172, 8, 8], [192, 16, 6], [214, 108, 2]], p.base, {
                facets: [[p.light, [[100, 30], [120, 12], [174, 0], [200, 10], [224, 112], [208, 112], [186, 26], [172, 20], [126, 34], [114, 68], [100, 70]]], [p.dark, box(100, 94, 220, 112)], [p.dark, [[100, 66], [118, 60], [124, 112], [100, 112]]]],
                hatch: [[[[108, 66], [126, 60], [132, 106], [110, 106]], 114, 8, 3]] })
            const rivets = []
            for (let i = 0; i < 7; ++i) rivets.push([188 + i * 3.6, 34 + i * 11])
            for (let x = 132; x < 200; x += 12) rivets.push([x, 100])
            s.add(line('M176 24L200 104', 4), fill(dots(rivets, 2.2), INK), line('M134 32L156 26', 4.5))
            s.add(both('M176 52L163 73L173 73L166 94L188 66L177 66L184 52Z', WARN, 3.6))
            s.fine(line('M128 40L166 28M126 92L162 91M186 26L206 98', 1.4), fill(dots([[128, 46], [150, 38], [162, 36]], 1.6), INK))
            trunnion(s, 17)
        },
        badge: [135, 88, 8],
        armor: { cheek: [[[170, 6], [194, 13], [218, 104], [196, 106]]], glacis: [[[222, 104], [284, 104], [284, 127], [222, 127]]], skirt: [8, 280, 118, 148, 6], cage: [[180, 4, 226, 104], [60, 50, 100, 104, 'hull']] },
        places: {
            motor: [spot('motor', 26, 109, 46)], lager: [spot('lager', 80, 109, 36)], tank: [spot('tank', 26, 130, 40)],
            ziel: [spot('ziel', 146, 22, 32)], neben: [spot('neben', 244, 106, 50)],
            nebel: [spot('nebel', 218, 107, 32, 'turm')], aktiv: [spot('aktiv', 250, 108, 30)], schild: [spot('schild', 94, 134, 30)], loescher: [spot('loescher', 64, 132, 28)],
            funk: [spot('funk', 112, 40, 28, 'hinten')], kran: [spot('kran', 40, 108, 70, 'hinten', 1)], drohne: [spot('drohne', 178, 14, 46)], spaten: [spot('spaten', 284, 173, 34, 'vorn')],
            batterie: [spot('batterie', 144, 152, 42)], ersatz: [spot('ersatz', 232, 130, 40)], stuetzen: [spot('stuetzen', 116, 174, 31, 'vorn'), spot('stuetzen', 172, 174, 31, 'vorn')]
        }
    }
}

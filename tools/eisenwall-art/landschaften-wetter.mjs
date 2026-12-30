// Weather icons, 96 × 96, in the style of the other campaign icons.
import { svg, both } from './panzer-tusche.mjs'
import { icon, INK, CREAM, SKY, NIGHT, FLAME, SAND, line, fill, dot, dots, star } from './kampagne-symbole-teile.mjs'

const CLOUD = { light: '#E4EBEE', dark: '#A3B3BC' }, STORM = { light: '#A9BAC4', dark: '#6B8291' }, ASH = { light: '#B4A9B0', dark: '#7D6F79' }
const SHAPE = 'M26 54C10 54 6 36 20 31C18 14 40 6 50 18C62 10 78 18 77 32C92 34 92 54 76 54Z'
const BELLY = 'M26 54C14 54 8 44 13 36C20 46 34 46 42 40C54 48 70 46 80 34C92 36 90 54 76 54Z'
const cloud = (s, tone) => s.under(SHAPE).add(both(SHAPE, tone.light, 5), fill(BELLY, tone.dark), line(SHAPE, 5), line('M38 24Q44 20 50 25', 4))

const WEATHER = {
    klar(s) {
        s.plate(star(48, 48, 40, 25, 10, -90), FLAME.light, { r: 2, amp: .2 })
        s.disc(48, 48, 20, FLAME.base, 5, true)
        s.add(fill('M34 46a15 15 0 0 1 15 -13a19 19 0 0 0 -15 13Z', CREAM))
    },
    // Three gusts that curl up at the end
    wind(s) {
        s.cord('M10 36H56C72 36 72 14 57 14C49 14 46 21 50 26', 6.5, SKY.light)
        s.cord('M18 52H74C92 52 92 30 78 30C72 30 69 35 71 39', 6.5, SKY.base)
        s.cord('M8 68H54C70 68 70 88 56 88C49 88 46 82 49 77', 6.5, SKY.light)
    },
    // Whirlwind
    sturm(s) {
        s.plate([[8, 10, 8], [88, 10, 8], [82, 30, 8], [66, 44, 6], [64, 58, 6], [54, 70, 4], [56, 90, 3], [44, 78, 4], [40, 64, 6], [28, 48, 6], [14, 32, 8]], STORM.light, { amp: .2, facets: [[STORM.dark, [[56, 0], [96, 0], [96, 40], [60, 96], [46, 96], [58, 44]]]] })
        s.add(line('M13 27C34 36 66 35 84 25M27 45C40 51 56 50 67 42M40 62C47 66 56 65 63 58M22 15H58', 5))
        s.trace('M78 62L88 56M80 78L90 82M18 66L8 62', 6)
    },
    // Hill vanishing into banks of fog
    nebel(s) {
        s.plate([[14, 58], [34, 22, 8], [48, 38, 5], [62, 14, 8], [86, 58]], NIGHT.light, { amp: .2, facets: [[NIGHT.base, [[62, 0], [96, 40], [96, 70], [66, 70], [56, 30]]]] })
        s.cord('M10 52H62M74 52H86', 7, CREAM)
        s.cord('M8 68H24M36 68H88', 7, CREAM)
        s.cord('M16 84H70M82 84H84', 7, CREAM)
    },
    regen(s) {
        for (const [x, y] of [[24, 70], [44, 82], [62, 68], [80, 80]]) { const d = `M${x + 3} ${y - 13}C${x + 11} ${y - 2} ${x + 9} ${y + 9} ${x} ${y + 9}C${x - 9} ${y + 9} ${x - 9} ${y - 2} ${x + 3} ${y - 13}Z`; s.under(d).add(both(d, SKY.base, 4.5)) }
        cloud(s, CLOUD)
    },
    // A large star of ice, two small flakes
    schnee(s) {
        let d = ''
        for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3 + Math.PI / 6, c = Math.cos(a), v = Math.sin(a), p = (r, t) => `${(48 + r * c - t * v).toFixed(1)} ${(48 + r * v + t * c).toFixed(1)}`
            d += `M48 48L${p(37, 0)}M${p(33, 11)}L${p(22, 0)}L${p(33, -11)}`
        }
        s.trace(d, 13.5)
        s.add(line(d, 6, '#E9F7FC'), fill(dot(48, 48, 6), SKY.base))
    },
    // Sand cloud over a dune
    sandsturm(s) {
        s.plate([[6, 88], [22, 74, 10], [44, 62, 14], [60, 66, 10], [90, 82, 4], [90, 88]], SAND.dark, { amp: .3, facets: [[SAND.base, [[0, 96], [44, 56], [60, 66], [50, 96]]]] })
        s.cord('M8 24H60C76 24 76 8 63 8', 7, SAND.base)
        s.cord('M22 40H78C92 40 92 56 79 56', 7, SAND.light)
        s.cord('M8 54H40', 7, SAND.base)
        const l = [[74, 22], [86, 26], [80, 12], [12, 40], [54, 53], [64, 50]]
        s.add(fill(dots(l, 5.5), INK), fill(dots(l, 2.6), SAND.light))
    },
    nacht(s) {
        const m = 'M58 8C30 10 12 28 12 50C12 74 32 90 54 88C70 86 80 76 84 64C62 74 38 60 40 36C41 24 48 14 58 8Z'
        s.under(m).add(both(m, FLAME.light, 5), fill('M20 40C16 64 34 82 56 80C66 79 74 73 79 68C72 82 62 86 52 86C32 86 14 72 14 50C14 46 16 42 20 40Z', FLAME.base), line(m, 5))
        s.plate(star(70, 28, 15, 6, 4, -90), CREAM, { r: .5, amp: .1, w: 4.5 })
        s.plate(star(80, 51, 9, 4, 4, -90), CREAM, { r: .5, amp: .1, w: 4 })
    },
    // Volcano with cloud, flakes falling from it
    asche(s) {
        s.plate([[10, 90], [36, 56, 3], [60, 56, 3], [86, 90]], NIGHT.base, { amp: .3, facets: [[NIGHT.light, [[0, 96], [30, 50], [46, 50], [32, 96]]]] })
        s.plate([[38, 56], [58, 56], [54, 68, 3], [50, 63], [46, 76, 3], [42, 64]], FLAME.base, { r: 1, amp: .1, w: 4, inner: true })
        const c = 'M22 44C6 44 6 26 20 24C18 8 40 4 48 14C58 4 78 8 77 23C92 26 90 44 74 44C68 52 56 52 48 47C40 52 28 52 22 44Z'
        s.under(c).add(both(c, ASH.light, 5), fill('M22 44C10 42 10 32 15 29C24 38 36 36 44 30C54 38 70 36 80 27C90 32 86 44 74 44C68 52 56 52 48 47C40 52 28 52 22 44Z', ASH.dark), line(c, 5))
        const l = [[10, 62], [20, 72], [80, 60], [88, 72], [70, 68]]
        s.add(fill(dots(l, 6), INK), fill(dots(l, 3), ASH.light))
    }
}
export function weathers() {
    const out = {}
    for (const id of Object.keys(WEATHER)) out['weather-' + id] = svg(96, 96, icon('wetter' + id, WEATHER[id]))
    return out
}

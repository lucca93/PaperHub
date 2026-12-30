// Shared definitions of the controls: colours, emblems, game modes, words. Knows no rules and no QML.

export const COLORS = [
    { id: 'rot', name: 'Rot', fill: '#E0301E' },
    { id: 'blau', name: 'Blau', fill: '#1F78D1' },
    { id: 'gruen', name: 'Grün', fill: '#35A53F' },
    { id: 'gelb', name: 'Gelb', fill: '#FFC814' },
    { id: 'violett', name: 'Violett', fill: '#8E4CCB' },
    { id: 'grau', name: 'Grau', fill: '#A8B3BA' }
]
export const EMBLEMS = [
    { id: 'baer', name: 'Bär' },
    { id: 'adler', name: 'Adler' },
    { id: 'wolf', name: 'Wolf' },
    { id: 'steinbock', name: 'Steinbock' },
    { id: 'blitz', name: 'Blitz' },
    { id: 'stern', name: 'Stern' }
]
export const AMMO_ORDER = ['standard', 'spreng', 'mehrfach', 'abprall', 'bohr', 'gelaende', 'streu', 'rauch']
const SHORT = {
    standard: 'Standard', spreng: 'Explosiv', mehrfach: 'Mehrfach', abprall: 'Abprall',
    bohr: 'Bohr', gelaende: 'Gelände', streu: 'Streu', rauch: 'Rauch',
    // campaign
    splitter: 'Splitter', emp: 'EMP', brand: 'Brand', energie: 'Energie', lanze: 'Lanze', stoss: 'Stoss', leucht: 'Leucht'
}
export const LAND_NAMES = {
    zufall: 'Zufall', alpen: 'Alpen', arktis: 'Arktis', wueste: 'Wüste', stadt: 'Stadt',
    huegel: 'Hügelland', vulkan: 'Vulkan', fjord: 'Fjorde', mond: 'Mond',
    wald: 'Wald', ruinen: 'Ruinen'      // campaign only
}
export const WINDS = ['aus', 'schwach', 'mittel', 'stark']

// Preset per game mode. Whatever is not listed here stays as it was.
export const MODES = [
    { id: 'klassisch', name: 'Klassisches Duell', note: 'Eine Runde, keine Fähigkeiten', sign: '', glyph: 'aim',
      preset: { rounds: 1, wind: 1, scarce: false, skills: false, ammo: AMMO_ORDER } },
    { id: 'best3', name: 'Best of 3', note: 'Zwei Rundensiege entscheiden', sign: '3', glyph: '',
      preset: { rounds: 3, wind: 2, scarce: false, skills: true, ammo: AMMO_ORDER } },
    { id: 'best5', name: 'Best of 5', note: 'Drei Rundensiege entscheiden', sign: '5', glyph: '',
      preset: { rounds: 5, wind: 2, scarce: false, skills: true, ammo: AMMO_ORDER } },
    { id: 'knapp', name: 'Knappe Munition', note: 'Jeder Schuss will überlegt sein', sign: '', glyph: 'shell',
      preset: { rounds: 1, wind: 1, scarce: true, skills: false, ammo: AMMO_ORDER } },
    { id: 'spezial', name: 'Spezialkräfte', note: 'Alle Fähigkeiten, starker Wind', sign: '', glyph: 'skill',
      preset: { rounds: 1, wind: 3, scarce: false, skills: true, ammo: AMMO_ORDER } },
    { id: 'zufall', name: 'Zufallsschlacht', note: 'Panzer, Land und Wind aus dem Los', sign: '', glyph: 'dice',
      preset: { rounds: 1, land: 'zufall', scarce: false, skills: true, ammo: AMMO_ORDER } }
]

function find(list, id) {
    for (const entry of list) if (entry.id === id) return entry
    return list[0]
}
export function colorOf(id) { return find(COLORS, id).fill }
export function shortAmmo(id) { return SHORT[id] || id }
export function modeOf(id) { return find(MODES, id) }

// ID of the mode whose preset still applies unchanged, otherwise empty.
export function matchingMode(wish, id) {
    for (const mode of MODES) {
        if (mode.id !== id) continue
        const same = Object.keys(mode.preset).every(key => key === 'ammo'
            ? mode.preset.ammo.every(entry => wish.ammo.includes(entry)) : wish[key] === mode.preset[key])
        return same ? id : ''
    }
    return ''
}

// Barrel angle: the rules count 0 to 180 from right to left. Displayed are elevation and direction,
// so that + means "steeper" for both players.
export function steepness(angle) { return angle <= 90 ? angle : 180 - angle }
// Next angle, or -1 if it goes no further. From vertical the barrel lowers to the opposite side.
export function raised(angle, by = 1) {
    if (angle === 90) return -1
    const steep = Math.min(90, steepness(angle) + by)
    return angle < 90 ? steep : 180 - steep
}
export function lowered(angle, enemyRight, by = 1) {
    if (angle === 0 || angle === 180) return -1
    const steep = Math.max(0, steepness(angle) - by)
    return (angle === 90 ? enemyRight : angle < 90) ? steep : 180 - steep
}
// same elevation to the other side
export function flipped(angle) { return angle === 90 ? -1 : 180 - angle }

export function hazardPlace(hazard) { return hazard.kind === 'lava' ? 'in der Lava' : 'im Wasser' }

export function windWord(wind) {
    const force = Math.abs(wind)
    return force === 0 ? 'windstill' : force <= 3 ? 'schwach' : force <= 6 ? 'mässig' : 'stark'
}
export function roundsWord(rounds) { return rounds === 1 ? 'Eine Runde' : 'Best of ' + rounds }
export function percent(part, whole) { return whole > 0 ? Math.round(100 * part / whole) : 0 }
export function whole(value) { return Math.round(Number(value) || 0) }

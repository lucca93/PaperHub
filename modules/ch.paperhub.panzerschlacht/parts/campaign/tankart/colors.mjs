// Colours of the campaign vehicles. Chosen to be strong because the display is matte and darker than the PC.

// Per paint: light, base tone, shadow and the two colours of the camouflage pattern.
export const PAINTS = {
    oliv: { light: '#BAC76B', base: '#7F923C', dark: '#4C5B25', camo: ['#4A5E2B', '#D9C68C'] },
    sand: { light: '#FBEFC4', base: '#E3C988', dark: '#AD8B4C', camo: ['#B5803F', '#7E8B4C'] },
    stahl: { light: '#D3DEE4', base: '#8A9EAB', dark: '#51646F', camo: ['#566B78', '#E6EDF0'] },
    rost: { light: '#F09B6A', base: '#C85A2C', dark: '#7F3216', camo: ['#7B3819', '#EBC27C'] },
    schnee: { light: '#FFFFFF', base: '#DDE6EA', dark: '#94A8B4', camo: ['#9FB4C0', '#647F90'] },
    tanne: { light: '#7DBB8C', base: '#2F7D50', dark: '#174A30', camo: ['#164330', '#9ABF6C'] },
    nacht: { light: '#93A9DC', base: '#4A639E', dark: '#29386B', camo: ['#27355F', '#8CA0D2'] },
    kupfer: { light: '#F7BE86', base: '#CC7A3E', dark: '#8A4720', camo: ['#844220', '#5DA18C'] },
    garde: { light: '#EB6F5C', base: '#AE2620', dark: '#661012', camo: ['#5A0F13', '#E0B48E'] },
    krone: { light: '#F6C547', base: '#5F5A54', dark: '#33302F', camo: ['#D8A028', '#2B2929'] }
}

// Colours that no paint changes
export const FIXED = {
    ink: '#0B2436', cream: '#FFF6E3', lamp: '#FFF3C4', glass: '#A9E2F2', glow: '#4FD3E8', red: '#D8281E', warn: '#F2B21B', ember: '#F4732A',
    steelL: '#E1E8EC', steel: '#A9B9C4', steelD: '#667B89',
    brassL: '#FFE38A', brass: '#F2B31E', brassD: '#B87A08',
    canvasL: '#F0D49A', canvas: '#D5AC63', canvasD: '#9C7335',
    track: '#8D9CA6', gap: '#173242', rubber: '#46586A', ceramic: '#F1E7D3', ceramicD: '#C2B193'
}

// Technical drawing: light lines on steel blue, the highlighted slot in signal yellow
export const PLAN = { paper: '#2F5270', line: '#EAF4F9', hot: '#FFD04A', hotPaper: '#5B5F48' }

// Emblems of the parties, mirrored, center (0, 0)
export const TINTS = {
    rot: { color: '#E0301E', path: 'M-3.6 -9L3.6 -9L3.6 9L-3.6 9Z' },
    blau: { color: '#1F78D1', path: 'M-7.6 -8L-1.8 -8L-1.8 8L-7.6 8ZM1.8 -8L7.6 -8L7.6 8L1.8 8Z' },
    gruen: { color: '#35A53F', path: 'M-8.500 2L0 -8L8.500 2L8.500 8L0 -1L-8.500 8Z' },
    gelb: { color: '#FFC814', path: 'M0 -9.500L8.500 0L0 9.500L-8.500 0Z' },
    violett: { color: '#8E4CCB', path: 'M-9 -6.500L9 -6.500L0 9Z' },
    grau: { color: '#7C8991', path: 'M-8 -7L8 -7L8 -1.500L-8 -1.500ZM-8 2L8 2L8 7.500L-8 7.500Z' }
}

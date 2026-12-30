// IRON WALL: ammunition and abilities.
//
//   AMMO   [{ id, name, note, direct, blast, radius, crater, stock, scarce, ... }]
//          direct  damage on a hit on the tank
//          blast   area damage right at the tank, falls off linearly to 0 up to radius
//          crater  crater radius in earth (harder materials correspondingly smaller)
//          stock   supply per round, -1 = unlimited; scarce = supply with scarce ammunition
//          burst   kind of impact for the display
//          harmless  true: does no damage, does not count as combat ammunition
//          whole     values of the cluster shell if it hits before splitting up
//   SKILLS [{ id, name, note, stock, endsTurn }]
//   ammoById(id), skillById(id)   entry or null
//   fullStock(allowed, scarce), fullSkills(allowed)   supplies at the start of a round
//
// The numbers are tuned with tools/eisenwall-balance.mjs.

export const UNLIMITED = -1;

export const AMMO = Object.freeze([
    {
        id: 'standard', name: 'Standardgeschoss', note: 'Verlässlich auf jede Entfernung.',
        direct: 30, blast: 20, radius: 42, crater: 26, stock: UNLIMITED, scarce: 8, burst: 'standard'
    },
    {
        id: 'spreng', name: 'Explosivgeschoss', note: 'Grosse Wirkung in der Fläche, tiefer Krater.',
        direct: 30, blast: 34, radius: 72, crater: 42, stock: 3, scarce: 2, burst: 'spreng'
    },
    {
        id: 'mehrfach', name: 'Mehrfachgeschoss', note: 'Drei Geschosse in einem schmalen Fächer.',
        direct: 13, blast: 9, radius: 32, crater: 17, stock: 3, scarce: 2, burst: 'klein',
        fan: 3
    },
    {
        id: 'abprall', name: 'Abprallgeschoss', note: 'Springt bis zu dreimal weiter, zündet am Panzer.',
        direct: 32, blast: 19, radius: 40, crater: 24, stock: 3, scarce: 2, burst: 'standard',
        bounces: 3
    },
    {
        id: 'bohr', name: 'Bohrgeschoss', note: 'Gräbt sich durch Deckung und zündet dahinter.',
        direct: 36, blast: 24, radius: 44, crater: 32, stock: 2, scarce: 1, burst: 'standard',
        drill: 70
    },
    {
        id: 'gelaende', name: 'Geländesprengladung', note: 'Reisst einen riesigen Krater, der Gegner stürzt hinein.',
        direct: 20, blast: 18, radius: 80, crater: 74, stock: 2, scarce: 1, burst: 'gelaende'
    },
    {
        id: 'streu', name: 'Streugeschoss', note: 'Zerlegt sich im Flug in fünf kleine Ladungen.',
        direct: 8, blast: 6, radius: 34, crater: 14, stock: 2, scarce: 1, burst: 'klein',
        split: 5, whole: Object.freeze({ direct: 26, blast: 18, radius: 44, crater: 26 })
    },
    {
        id: 'rauch', name: 'Rauchgeschoss', note: 'Nimmt für zwei Züge Vorschau und Genauigkeit.',
        direct: 0, blast: 0, radius: 70, crater: 0, stock: 2, scarce: 1, burst: 'rauch',
        harmless: true
    }
].map(Object.freeze));

export const SKILLS = Object.freeze([
    { id: 'reparatur', name: 'Reparaturset', note: '28 Lebenspunkte zurück. Beendet den Zug.',
        stock: 1, endsTurn: true, amount: 28 },
    { id: 'schild', name: 'Schutzschild', note: 'Halbiert den nächsten gegnerischen Treffer.',
        stock: 1, endsTurn: false },
    { id: 'treibstoff', name: 'Zusätzlicher Treibstoff', note: '120 Treibstoff und 60 Meter mehr in diesem Zug.',
        stock: 1, endsTurn: false, amount: 120, reach: 60 },
    { id: 'verlegung', name: 'Notfallverlegung', note: 'Versetzt den Panzer an eine sichere Stelle.',
        stock: 1, endsTurn: false, distance: 120 },
    { id: 'verstaerkung', name: 'Geländeverstärkung', note: 'Errichtet einen Wall auf der Seite des Gegners.',
        stock: 1, endsTurn: false, width: 16, height: 42, distance: 58 }
].map(Object.freeze));

function find(list, id) {
    for (const entry of list) if (entry.id === id) return entry;
    return null;
}

export function ammoById(id) {
    return find(AMMO, id);
}

export function skillById(id) {
    return find(SKILLS, id);
}

/** Supply at the start of a round. Ammunition that is not allowed is listed with 0. */
export function fullStock(allowed, scarce) {
    const stock = {};
    for (const ammo of AMMO) {
        const permitted = ammo.id === 'standard' || allowed.includes(ammo.id);
        stock[ammo.id] = !permitted ? 0 : scarce ? ammo.scarce : ammo.stock;
    }
    return stock;
}

export function fullSkills(allowed) {
    const stock = {};
    for (const skill of SKILLS) stock[skill.id] = allowed ? skill.stock : 0;
    return stock;
}

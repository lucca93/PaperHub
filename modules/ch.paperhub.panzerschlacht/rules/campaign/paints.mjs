// IRON WALL campaign: paints and camouflage patterns. Colours and patterns themselves are in the drawing.
//
//   PAINTS, CAMOS [{ id, name, note, rank, price, source }]
//          rank   rank from which on it is available
//          price  crowns, one-off for all own vehicles
//          source 'frei' (from the start), 'laden', 'beute' (only as a reward), 'gegner' (never for players)
//   paintById(id), camoById(id)   entry or null

export const PAINTS = Object.freeze([
    { id: 'oliv', name: 'Oliv', note: 'Die Farbe der Kompanie Wacholder.', rank: 1, price: 0, source: 'frei' },
    { id: 'sand', name: 'Sand', note: 'Hell und matt, für das Dünenmeer.', rank: 1, price: 0, source: 'frei' },
    { id: 'stahl', name: 'Stahl', note: 'Kühles Grau aus der Werkstadt.', rank: 2, price: 200, source: 'laden' },
    { id: 'tanne', name: 'Tanne', note: 'Tiefes Grün aus dem Nebelwald.', rank: 3, price: 250, source: 'laden' },
    { id: 'rost', name: 'Rost', note: 'Sieht alt aus, hält aber.', rank: 5, price: 350, source: 'laden' },
    { id: 'schnee', name: 'Schnee', note: 'Kalkweiss für das Frostkap.', rank: 7, price: 400, source: 'laden' },
    { id: 'nacht', name: 'Nacht', note: 'Fast schwarz, mit blauem Schimmer.', rank: 10, price: 700, source: 'laden' },
    { id: 'kupfer', name: 'Kupfer', note: 'Nur für Besatzungen, die sich bewährt haben.', rank: 12, price: 1200, source: 'beute' },
    { id: 'garde', name: 'Garde', note: 'Das Dunkelrot der Garde.', rank: 1, price: 0, source: 'gegner' },
    { id: 'krone', name: 'Krone', note: 'Schwarz und Gold, dem Marschall vorbehalten.', rank: 1, price: 0, source: 'gegner' }
].map(Object.freeze));

export const CAMOS = Object.freeze([
    { id: 'keine', name: 'Ohne Muster', note: 'Reiner Lack.', rank: 1, price: 0, source: 'frei' },
    { id: 'flecken', name: 'Flecken', note: 'Runde Flecken, zeitlos.', rank: 1, price: 0, source: 'frei' },
    { id: 'streifen', name: 'Streifen', note: 'Schräge Bänder über die ganze Wanne.', rank: 3, price: 200, source: 'laden' },
    { id: 'wolken', name: 'Wolken', note: 'Weiche Schwaden, gut im Nebel.', rank: 6, price: 350, source: 'laden' },
    { id: 'splitter', name: 'Splitter', note: 'Harte Kanten, aus der Ferne kaum zu fassen.', rank: 9, price: 600, source: 'laden' },
    { id: 'raster', name: 'Raster', note: 'Kleine Vierecke aus dem Versuchsbau.', rank: 13, price: 1000, source: 'beute' }
].map(Object.freeze));

function find(list, id) {
    for (const entry of list) if (entry.id === id) return entry;
    return null;
}

export function paintById(id) {
    return find(PAINTS, id);
}

export function camoById(id) {
    return find(CAMOS, id);
}

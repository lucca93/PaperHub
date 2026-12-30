// IRON WALL campaign: base dimensions of the buildings. The drawing (parts/campaign/BuildView.qml) and
// the hit area in battle read the same numbers.
//
//   BUILDINGS         [{ id, name, half, height, gun, note }]
//   buildingById(id)  entry or null
//
// Dimensions in world units, 1 unit = 2 pixels. A building stands with the centre of its bottom edge on (x, y).
// half    half width, the hit area is the rectangle x - half .. x + half, y - height .. y
// height  height of the hit area. Only thin antennas and flags stick out above it.
// gun     null or { up, length }: pivot of the barrel above the ground and length up to the muzzle

export const BUILDINGS = Object.freeze([
    { id: "basis", name: "Basis", half: 48, height: 54, gun: null,
      note: "Kommandostand der Kompanie: gross, zäh und kaum zu verfehlen." },
    { id: "bunker", name: "Bunker", half: 40, height: 30, gun: null,
      note: "Flach und dick gepanzert. Flache Schüsse gleiten darüber hinweg." },
    { id: "depot", name: "Depot", half: 44, height: 40, gun: null,
      note: "Lagerhalle mit Fässern und Kisten, breit und schlecht geschützt." },
    { id: "funkmast", name: "Funkmast", half: 14, height: 92, gun: null,
      note: "Hoch und schmal. Hält wenig aus, ist aber schwer zu treffen." },
    { id: "generator", name: "Generator", half: 31, height: 42, gun: null,
      note: "Versorgt die Stellung mit Strom, zwei Kühltürme verraten ihn." },
    { id: "geschuetzturm", name: "Geschützturm", half: 24, height: 56, gun: Object.freeze({ up: 44, length: 38 }),
      note: "Steht fest und schiesst. Sein Rohr liegt höher als das eines Panzers." }
].map(Object.freeze));

export function buildingById(id) {
    for (let i = 0; i < BUILDINGS.length; ++i) if (BUILDINGS[i].id === id) return BUILDINGS[i];
    return null;
}

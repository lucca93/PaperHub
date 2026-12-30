// All landscape tiles as data. Rules, images and interface only read this file.
//
// edges      connections in the order north, east, south, west:
//            W meadow, F forest, B mountains, S road, R river, M lake or sea
// split      letters of the landscapes whose sides stay separate on this tile.
//            Otherwise equal sides are connected. River and lake always form one body of water together.
// landmark   printed landmark, see LANDMARKS
// gain       yield when placed: [wood, stone, food, gold]
// weight     frequency per scenario: [Kingdom, River landscape, Alpine, North coast, Island world, Salt road, Dark forest]
//
// rotation r = 0 to 3 quarter turns clockwise.

export const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]]     // north, east, south, west
export const RESOURCES = ["holz", "stein", "nahrung", "gold"]
export const TERRAINS = { W: "Wiese", F: "Wald", B: "Gebirge", S: "Strasse", R: "Fluss", M: "See" }

// place: counts as a neutral place on roads (and with water also on waters)
// building: this building is cheaper here and brings extra points
export const LANDMARKS = {
    weiler: { name: "Weiler", building: "dorf", place: true },
    gutshof: { name: "Gutshof", building: "hof" },
    holzschlag: { name: "Holzschlag", building: "saegewerk" },
    bergwerk: { name: "Bergwerk", building: "steinbruch" },
    wassermuehle: { name: "Wassermühle", building: "muehle" },
    markt: { name: "Marktplatz", building: "handelsposten", place: true },
    ruine: { name: "Burgruine", building: "burg" },
    anlegestelle: { name: "Anlegestelle", building: "hafen", place: true, water: true },
    kloster: { name: "Kloster", building: null, place: true }
}

const T = (id, name, edges, gain, weight, more) => Object.assign({ id: id, name: name, edges: edges, split: "", landmark: null, gain: gain, weight: weight }, more)

export const TILES = [
    // meadows and fields
    T("blumenwiese", "Blumenwiese", "WWWW", [0, 0, 2, 0], [1, 1, 1, 1, 0, 1, 1]),
    T("kornfeld", "Kornfeld", "WWWW", [0, 0, 2, 0], [2, 1, 0, 1, 1, 2, 2]),
    T("gutshof", "Gutshof", "WWWW", [0, 0, 1, 0], [1, 1, 1, 1, 1, 1, 1], { landmark: "gutshof" }),
    T("weiler", "Weiler im Grünen", "WWWW", [0, 0, 1, 0], [1, 1, 0, 0, 1, 1, 1], { landmark: "weiler" }),
    T("kloster", "Klostergarten", "WWWW", [0, 0, 0, 1], [1, 0, 0, 0, 0, 1, 1], { landmark: "kloster" }),

    // forests
    T("waldrand", "Waldrand", "FWWW", [1, 0, 1, 0], [2, 1, 1, 1, 1, 2, 4]),
    T("waldecke", "Waldecke", "FFWW", [1, 0, 1, 0], [2, 1, 1, 2, 1, 2, 4]),
    T("waldstreifen", "Waldstreifen", "FWFW", [1, 0, 1, 0], [1, 1, 0, 1, 0, 1, 2]),
    T("waldzungen", "Zwei Wäldchen", "FWFW", [1, 0, 1, 0], [1, 1, 0, 1, 0, 1, 2], { split: "F" }),
    T("waldbucht", "Waldbucht", "FFFW", [2, 0, 0, 0], [2, 1, 1, 2, 1, 2, 6]),
    T("tiefwald", "Tiefer Wald", "FFFF", [2, 0, 0, 0], [1, 1, 1, 2, 0, 1, 3]),
    T("lichtung", "Köhlerlichtung", "FFFF", [1, 0, 0, 0], [1, 1, 1, 1, 0, 1, 3], { landmark: "holzschlag" }),
    T("holzschlag", "Holzschlag", "FFWW", [1, 0, 0, 0], [1, 1, 1, 1, 1, 1, 2], { landmark: "holzschlag" }),
    T("waldkapelle", "Waldkapelle", "FFFW", [1, 0, 0, 0], [1, 1, 0, 1, 0, 1, 3], { landmark: "kloster" }),

    // mountains
    T("huegel", "Vorberge", "BWWW", [0, 1, 1, 0], [1, 1, 2, 1, 1, 1, 1]),
    T("bergecke", "Bergflanke", "BBWW", [0, 1, 1, 0], [2, 1, 3, 1, 1, 1, 2]),
    T("bergkamm", "Bergkamm", "BWBW", [0, 1, 1, 0], [1, 0, 2, 0, 0, 1, 1]),
    T("bergkessel", "Bergkessel", "BBBW", [0, 2, 0, 0], [1, 1, 3, 1, 0, 1, 1]),
    T("hochgebirge", "Hochgebirge", "BBBB", [0, 2, 0, 0], [1, 0, 3, 1, 0, 1, 1]),
    T("bergwerk", "Bergwerk", "BBWW", [0, 1, 0, 0], [1, 1, 2, 1, 1, 1, 1], { landmark: "bergwerk" }),
    T("erzstollen", "Erzstollen", "BBBW", [0, 0, 0, 1], [1, 0, 2, 0, 0, 1, 1], { landmark: "bergwerk" }),
    T("bergruine", "Ruine am Hang", "BWWW", [0, 1, 0, 0], [1, 1, 1, 1, 1, 1, 1], { landmark: "ruine" }),
    T("waldruine", "Ruine am Wald", "FWWW", [1, 0, 0, 0], [1, 1, 1, 1, 0, 1, 2], { landmark: "ruine" }),
    T("bergwald", "Bergwald", "BBFF", [1, 1, 0, 0], [1, 1, 2, 1, 0, 1, 2]),
    T("talmulde", "Talmulde", "BFWF", [1, 1, 0, 0], [1, 0, 1, 1, 0, 1, 2], { split: "F" }),
    T("sonnenhang", "Sonnenhang", "BWFW", [1, 1, 0, 0], [1, 1, 1, 1, 1, 1, 2]),
    T("forstberg", "Forstberg", "BFFF", [1, 1, 0, 0], [1, 0, 2, 1, 0, 1, 3]),
    T("felswald", "Felswald", "FBBB", [1, 1, 0, 0], [0, 0, 2, 1, 0, 0, 2]),
    T("almrand", "Almrand", "BFWW", [1, 1, 0, 0], [1, 1, 2, 1, 1, 1, 2]),

    // roads
    T("landstrasse", "Landstrasse", "SWSW", [0, 0, 1, 1], [3, 2, 1, 1, 1, 6, 3]),
    T("strassenkurve", "Strassenbogen", "SSWW", [0, 0, 1, 1], [3, 2, 1, 2, 1, 6, 3]),
    T("gabelung", "Weggabelung", "SSSW", [0, 0, 1, 1], [2, 1, 1, 1, 1, 8, 2]),
    T("wegkreuz", "Wegkreuz", "SSSS", [0, 0, 1, 1], [1, 1, 0, 0, 0, 4, 1]),
    T("marktplatz", "Marktplatz", "SSSS", [0, 0, 0, 1], [1, 1, 0, 0, 0, 4, 1], { landmark: "markt" }),
    T("strassenmarkt", "Strassenmarkt", "SWSW", [0, 0, 0, 1], [1, 1, 1, 1, 1, 2, 1], { landmark: "markt" }),
    T("dorfende", "Weiler am Wegende", "SWWW", [0, 0, 1, 0], [2, 1, 1, 1, 1, 4, 2], { landmark: "weiler" }),
    T("dorfbogen", "Weiler am Weg", "SSWW", [0, 0, 1, 0], [1, 1, 1, 1, 1, 2, 1], { landmark: "weiler" }),
    T("hofstrasse", "Hof an der Strasse", "SWSW", [0, 0, 1, 0], [1, 1, 1, 1, 0, 2, 1], { landmark: "gutshof" }),
    T("klosterweg", "Klosterweg", "SWWW", [0, 0, 0, 1], [1, 1, 1, 0, 0, 2, 1], { landmark: "kloster" }),
    T("waldweg", "Waldweg", "SFSF", [1, 0, 0, 1], [1, 1, 1, 1, 0, 2, 2], { split: "F" }),
    T("forststrasse", "Forststrasse", "SFSW", [1, 0, 0, 1], [1, 1, 1, 1, 0, 2, 2]),
    T("waldbogen", "Weg am Wald", "SSFF", [1, 0, 0, 1], [1, 1, 1, 1, 1, 2, 2]),
    T("holzweg", "Holzweg", "SFFF", [1, 0, 0, 0], [1, 1, 1, 1, 0, 2, 3], { landmark: "holzschlag" }),
    T("waldgabel", "Gabelung am Wald", "SSSF", [1, 0, 0, 1], [1, 0, 0, 1, 0, 4, 2]),
    T("pilgerweg", "Pilgerweg", "SFWF", [0, 0, 0, 1], [1, 0, 1, 1, 0, 2, 2], { split: "F", landmark: "kloster" }),
    T("passstrasse", "Passstrasse", "SBSB", [0, 1, 0, 1], [1, 0, 3, 0, 0, 2, 1], { split: "B" }),
    T("bergstrasse", "Bergstrasse", "SSBB", [0, 1, 0, 1], [1, 1, 2, 1, 0, 2, 1]),
    T("felsenweg", "Felsenweg", "SBSW", [0, 1, 0, 1], [1, 0, 2, 0, 0, 2, 1]),
    T("stollenweg", "Stollenweg", "SBBB", [0, 0, 0, 1], [1, 0, 2, 0, 0, 2, 1], { landmark: "bergwerk" }),
    T("burgweg", "Burgweg", "SBWW", [0, 1, 0, 0], [1, 1, 1, 1, 1, 2, 1], { landmark: "ruine" }),

    // rivers
    T("flusslauf", "Flusslauf", "RWRW", [0, 0, 2, 0], [2, 4, 1, 1, 0, 1, 1]),
    T("flussbogen", "Flussbogen", "RRWW", [0, 0, 2, 0], [2, 4, 1, 1, 1, 1, 1]),
    T("zusammenfluss", "Zusammenfluss", "RRRW", [0, 0, 2, 0], [1, 2, 0, 0, 0, 0, 1]),
    T("wassermuehle", "Wassermühle", "RWRW", [0, 0, 1, 0], [1, 2, 1, 0, 0, 0, 1], { landmark: "wassermuehle" }),
    T("muehlbogen", "Mühle am Bogen", "RRWW", [0, 0, 1, 0], [1, 1, 0, 1, 1, 0, 1], { landmark: "wassermuehle" }),
    T("steinbruecke", "Steinbrücke", "RSRS", [0, 0, 1, 1], [2, 3, 1, 1, 0, 4, 1]),
    T("faehrstelle", "Fährstelle", "RSRW", [0, 0, 0, 1], [1, 2, 0, 1, 1, 2, 1], { landmark: "anlegestelle" }),
    T("auenwald", "Auenwald", "RFRF", [1, 0, 1, 0], [1, 2, 1, 1, 0, 0, 2], { split: "F" }),
    T("waldfluss", "Fluss am Wald", "RRFF", [1, 0, 1, 0], [1, 2, 1, 1, 0, 0, 2]),
    T("uferwald", "Uferwald", "RFRW", [1, 0, 1, 0], [1, 2, 0, 1, 0, 0, 2]),
    T("klamm", "Klamm", "RBRB", [0, 1, 1, 0], [1, 1, 2, 0, 0, 1, 1], { split: "B" }),
    T("bergfluss", "Bergfluss", "RRBB", [0, 1, 1, 0], [1, 1, 2, 1, 0, 1, 1]),
    T("bergquelle", "Bergquelle", "RBBB", [0, 1, 1, 0], [1, 1, 2, 1, 1, 1, 1]),
    T("waldquelle", "Waldquelle", "RFFF", [1, 0, 1, 0], [1, 1, 1, 1, 1, 0, 3]),
    T("flussweg", "Weg am Fluss", "RRSS", [0, 0, 1, 1], [1, 2, 0, 1, 0, 2, 1]),
    T("brueckendorf", "Brückenweiler", "RSRS", [0, 0, 1, 0], [1, 1, 0, 0, 0, 2, 1], { landmark: "weiler" }),
    T("flusslaende", "Lände am Fluss", "RWRW", [0, 0, 0, 1], [0, 2, 0, 1, 0, 0, 0], { landmark: "anlegestelle" }),
    T("weiher", "Weiher", "RWWW", [0, 0, 2, 0], [1, 2, 1, 1, 1, 0, 1]),

    // lakes, coasts, islands
    T("seeufer", "Seeufer", "MWWW", [0, 0, 2, 0], [2, 1, 1, 3, 3, 1, 1]),
    T("seebucht", "Seebucht", "MMWW", [0, 0, 2, 0], [2, 1, 1, 3, 4, 1, 1]),
    T("landzunge", "Landzunge", "MMMW", [0, 0, 2, 0], [1, 0, 0, 2, 4, 0, 1]),
    T("offenersee", "Offenes Wasser", "MMMM", [0, 0, 1, 1], [0, 0, 0, 1, 4, 0, 0]),
    T("seeenge", "Seeenge", "MWMW", [0, 0, 2, 0], [0, 1, 0, 1, 2, 0, 0]),
    T("muendung", "Flussmündung", "MWRW", [0, 0, 2, 0], [1, 2, 0, 2, 1, 0, 1]),
    T("hafenweg", "Schiffslände", "MWSW", [0, 0, 0, 1], [1, 1, 1, 2, 2, 2, 1], { landmark: "anlegestelle" }),
    T("waldsee", "Waldsee", "MFFF", [1, 0, 1, 0], [1, 0, 0, 2, 1, 0, 3]),
    T("waldbuchtsee", "Bewaldete Bucht", "MMFF", [1, 0, 1, 0], [0, 0, 0, 2, 2, 0, 2]),
    T("bergsee", "Bergsee", "MBBB", [0, 1, 1, 0], [1, 0, 2, 1, 1, 1, 1]),
    T("fjord", "Fjord", "MMBB", [0, 1, 1, 0], [0, 0, 1, 2, 1, 0, 0]),
    T("uferstrasse", "Uferstrasse", "MSWS", [0, 0, 1, 1], [1, 0, 0, 2, 2, 2, 1]),
    T("kuestenweg", "Küstenweg", "MMSS", [0, 0, 1, 1], [0, 0, 0, 2, 3, 2, 0]),
    T("ankerbucht", "Ankerbucht", "MMWW", [0, 0, 0, 1], [0, 0, 0, 1, 2, 0, 0], { landmark: "anlegestelle" }),
    T("fischerweiler", "Fischerweiler", "MMMW", [0, 0, 1, 0], [0, 0, 0, 1, 2, 0, 0], { landmark: "weiler" }),
    T("seefeste", "Alte Seefeste", "MWWW", [0, 1, 0, 0], [0, 0, 0, 1, 1, 0, 0], { landmark: "ruine" }),
    T("klosterinsel", "Klosterinsel", "MMMM", [0, 0, 0, 1], [0, 0, 0, 1, 1, 0, 0], { landmark: "kloster" }),
    T("seebruecke", "Lange Brücke", "MSMS", [0, 0, 1, 1], [0, 0, 0, 1, 3, 2, 0])
]

const INDEX = {}
TILES.forEach((tile, at) => { INDEX[tile.id] = at })

export function tileById(id) { return TILES[INDEX[id]] || null }
export function indexOf(id) { return INDEX.hasOwnProperty(id) ? INDEX[id] : -1 }

// connection in compass direction after rotation
export function edgeAt(tile, rotation, direction) { return tile.edges[(direction - rotation + 4) % 4] }

// connected parts of an unrotated tile: [{ kind: "F" | "B" | "S" | "A", sides: [0..3] }]
// "A" is water: river and lake together. Meadows form no areas.
export function partsOf(tile) {
    const parts = []
    for (const kind of ["F", "B", "S", "A"]) {
        const sides = [0, 1, 2, 3].filter(side => kind === "A" ? "RM".includes(tile.edges[side]) : tile.edges[side] === kind)
        if (!sides.length) continue
        if (tile.split.includes(kind)) for (const side of sides) parts.push({ kind: kind, sides: [side] })
        else parts.push({ kind: kind, sides: sides })
    }
    return parts
}

// smallest rotation with the same connections and the same meaning
export function plainRotation(tile, rotation) {
    for (let r = 0; r < rotation; r++) if ([0, 1, 2, 3].every(d => edgeAt(tile, r, d) === edgeAt(tile, rotation, d))) return r
    return rotation
}

export function countEdges(edges, letters) {
    let count = 0
    for (let i = 0; i < edges.length; i++) if (letters.indexOf(edges[i]) >= 0) count++
    return count
}

// Coats of arms, levels and characters. How a character plays is in ai.mjs.

export const COATS = [
    { id: "hirsch", name: "Hirsch", color: "#B4231B" },
    { id: "fisch", name: "Fisch", color: "#1D4F91" },
    { id: "sonne", name: "Sonne", color: "#E0A100" },
    { id: "turm", name: "Turm", color: "#1E1E22" },
    { id: "distel", name: "Distel", color: "#6B3A83" },
    { id: "eule", name: "Eule", color: "#00706B" }
]

export const LEVELS = [
    { id: "lehrling", name: "Lehrling", text: "Lernt noch und macht Fehler." },
    { id: "geselle", name: "Geselle", text: "Spielt ordentlich und übersieht manches." },
    { id: "meister", name: "Meister", text: "Baut überlegt und kennt gute Plätze." },
    { id: "fuerst", name: "Fürst", text: "Plant voraus und schenkt dir nichts." }
]

// likes: preferred buildings, the favourite first
// style: this is how ai.mjs plays the character. kinds are points of preference per building, rubrics factors on points and
//        prospects (landschaft, gebaeude, landmarken, routen, wald, gebirge, auftraege, muehlen, vorrat).
export const CHARACTERS = [
    { id: "kunigunde", name: "Ritterin Kunigunde", coat: "hirsch", text: "Baut Burgen und beherrscht ganze Landstriche.", likes: ["burg", "steinbruch"],
      style: { kinds: { burg: 2.5, steinbruch: 0.5 }, rubrics: { wald: 1.2, gebirge: 1.3 } } },
    { id: "jakob", name: "Händler Jakob", coat: "fisch", text: "Liebt Handelsposten, Häfen und lange Routen.", likes: ["handelsposten", "hafen"],
      style: { kinds: { handelsposten: 1.8, hafen: 1.2 }, rubrics: { routen: 1.3 } } },
    { id: "adelheid", name: "Äbtissin Adelheid", coat: "distel", text: "Erfüllt Aufträge und pflegt alte Landmarken.", likes: ["dorf", "muehle"],
      style: { kinds: { dorf: 0.4, muehle: 0.4 }, rubrics: { auftraege: 1.6, landmarken: 2 } } },
    { id: "konrad", name: "Baumeister Konrad", coat: "turm", text: "Gründet Dörfer und macht Städte daraus.", likes: ["stadt", "dorf"],
      style: { kinds: { stadt: 3, dorf: 1.2 }, rubrics: {} } },
    { id: "vreni", name: "Bäuerin Vreni", coat: "sonne", text: "Setzt auf Höfe, Mühlen und volle Speicher.", likes: ["hof", "muehle"],
      style: { kinds: { hof: 1.8, muehle: 1.2 }, rubrics: { muehlen: 1.3, vorrat: 1.1 } } },
    { id: "wendel", name: "Förster Wendel", coat: "eule", text: "Kennt jeden Wald und zieht klare Grenzen.", likes: ["saegewerk", "burg"],
      style: { kinds: { saegewerk: 1.8, burg: 0.8 }, rubrics: { wald: 1.7 } } }
]

export function coatById(id) { return COATS.find(coat => coat.id === id) || null }
export function levelById(id) { return LEVELS.find(level => level.id === id) || null }
export function characterById(id) { return CHARACTERS.find(character => character.id === id) || null }
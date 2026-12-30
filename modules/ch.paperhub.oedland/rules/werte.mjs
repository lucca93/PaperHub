// All game values in one place. Modules, affixes, talents, sets, facilities and potions only specify these keys.
// Values add up per key, then they are calculated once (see gegenstand.mjs and held.mjs).
//   unit "%": percent or percentage points, "": fixed value · good: 1 = more is better, -1 = less is better
//   where "w": affects only the weapon that carries it · "h": affects the whole character

export const STATS = [
    { id: "dmg", name: "Schaden", unit: "%", good: 1, where: "w" },
    { id: "acc", name: "Präzision", unit: "%", good: 1, where: "w" },
    { id: "crit", name: "Kritische Treffer", unit: "%", good: 1, where: "w" },
    { id: "critd", name: "Kritischer Schaden", unit: "%", good: 1, where: "w" },
    { id: "ap", name: "Aktionspunkte je Angriff", one: "Aktionspunkt je Angriff", unit: "", good: -1, where: "w" },
    { id: "range", name: "Reichweite", unit: "", good: 1, where: "w" },
    { id: "near", name: "Präzision auf 1–2 Felder", unit: "%", good: 1, where: "w" },
    { id: "covpen", name: "Durch Deckung", unit: "%", good: 1, where: "w" },
    { id: "pierce", name: "Durchschlag", unit: "%", good: 1, where: "w" },
    { id: "mag", name: "Magazin", unit: "%", good: 1, where: "w" },
    { id: "reload", name: "Aktionspunkte zum Nachladen", one: "Aktionspunkt zum Nachladen", unit: "", good: -1, where: "w" },
    { id: "kg", name: "Gewicht", unit: " kg", good: -1, where: "w" },
    { id: "dur", name: "Haltbarkeit", unit: "", good: 1, where: "w" },
    { id: "wear", name: "Verschleiss", unit: "%", good: -1, where: "w" },
    { id: "sparen", name: "Munition sparen", unit: "%", good: 1, where: "w" },
    { id: "lebens", name: "Lebensraub", unit: "%", good: 1, where: "w" },
    { id: "brand", name: "Brandchance", unit: "%", good: 1, where: "w" },
    { id: "blut", name: "Blutungschance", unit: "%", good: 1, where: "w" },
    { id: "giftc", name: "Giftchance", unit: "%", good: 1, where: "w" },
    { id: "schockc", name: "Schockchance", unit: "%", good: 1, where: "w" },
    { id: "frostc", name: "Frostchance", unit: "%", good: 1, where: "w" },
    { id: "dmg_tier", name: "Schaden gegen Mutanten", unit: "%", good: 1, where: "w" },
    { id: "dmg_mensch", name: "Schaden gegen Menschen", unit: "%", good: 1, where: "w" },
    { id: "dmg_masch", name: "Schaden gegen Maschinen", unit: "%", good: 1, where: "w" },
    // Damage by weapon class, affects the character
    { id: "dmg_pistole", name: "Schaden mit Pistolen", unit: "%", good: 1, where: "h" },
    { id: "dmg_gewehr", name: "Schaden mit Gewehren", unit: "%", good: 1, where: "h" },
    { id: "dmg_flinte", name: "Schaden mit Schrotflinten", unit: "%", good: 1, where: "h" },
    { id: "dmg_auto", name: "Schaden mit automatischen Waffen", unit: "%", good: 1, where: "h" },
    { id: "dmg_energie", name: "Schaden mit Energiewaffen", unit: "%", good: 1, where: "h" },
    { id: "dmg_nah", name: "Schaden im Nahkampf", unit: "%", good: 1, where: "h" },
    { id: "dmg_improv", name: "Schaden mit improvisierten Waffen", unit: "%", good: 1, where: "h" },
    { id: "dmg_exper", name: "Schaden mit experimentellen Waffen", unit: "%", good: 1, where: "h" },
    { id: "dmg_blast", name: "Schaden mit Sprengkörpern", unit: "%", good: 1, where: "h" },
    { id: "dmg_geraet", name: "Wirkung von Geräten", unit: "%", good: 1, where: "h" },
    { id: "hp", name: "Lebenspunkte", one: "Lebenspunkt", unit: "", good: 1, where: "h" },
    { id: "hpp", name: "Lebenspunkte", unit: "%", good: 1, where: "h" },
    { id: "armor", name: "Rüstung", unit: "", good: 1, where: "h" },
    { id: "armorp", name: "Rüstung", unit: "%", good: 1, where: "h" },
    { id: "apmax", name: "Aktionspunkte je Runde", one: "Aktionspunkt je Runde", unit: "", good: 1, where: "h" },
    { id: "apstart", name: "Aktionspunkte in der ersten Runde", one: "Aktionspunkt in der ersten Runde", unit: "", good: 1, where: "h" },
    { id: "tempo", name: "Freie Schritte je Runde", one: "Freier Schritt je Runde", unit: "", good: 1, where: "h" },
    { id: "ausw", name: "Ausweichen", unit: "%", good: 1, where: "h" },
    { id: "trag", name: "Tragfähigkeit", unit: " kg", good: 1, where: "h" },
    { id: "heil", name: "Heilung", unit: "%", good: 1, where: "h" },
    { id: "schleich", name: "Heimlichkeit", unit: "", good: 1, where: "h" },
    { id: "sicht", name: "Spürsinn", unit: "", good: 1, where: "h" },
    { id: "reloadc", name: "Chance auf freies Nachladen", unit: "%", good: 1, where: "h" },
    { id: "res_wucht", name: "Schutz vor Wucht", unit: "%", good: 1, where: "h" },
    { id: "res_energie", name: "Schutz vor Energie", unit: "%", good: 1, where: "h" },
    { id: "res_feuer", name: "Schutz vor Feuer", unit: "%", good: 1, where: "h" },
    { id: "res_gift", name: "Schutz vor Gift", unit: "%", good: 1, where: "h" },
    { id: "res_strahl", name: "Schutz vor Strahlung", unit: "%", good: 1, where: "h" },
    { id: "xp", name: "Erfahrung", unit: "%", good: 1, where: "h" },
    { id: "fund", name: "Fundglück", unit: "%", good: 1, where: "h" },
    { id: "handel", name: "Bessere Preise", unit: "%", good: 1, where: "h" },
    { id: "rep", name: "Günstigere Reparatur", unit: "%", good: 1, where: "h" },
    { id: "zerlegen", name: "Mehr Rohstoffe beim Zerlegen", unit: "%", good: 1, where: "h" }
]
// If a piece of clothing, talent or set carries a weapon value (where "w"), it applies to all of the character's weapons.

export const ATTRIBUTES = [
    { id: "st", name: "Stärke", text: "Nahkampf, Tragfähigkeit, Flinten" },
    { id: "au", name: "Ausdauer", text: "Lebenspunkte, Schutz vor Gift und Strahlung" },
    { id: "wa", name: "Wahrnehmung", text: "Präzision, Reichweite, Verstecke" },
    { id: "be", name: "Beweglichkeit", text: "Aktionspunkte, Ausweichen, Heimlichkeit" },
    { id: "in", name: "Intelligenz", text: "Erfahrung, Heilung, Forschung" },
    { id: "te", name: "Technik", text: "Reparatur, Module, Energiewaffen, Geräte" },
    { id: "gl", name: "Glück", text: "Kritische Treffer, Funde, Preise" }
]

const BY_ID = {}
for (const one of STATS) BY_ID[one.id] = one
export const stat = id => BY_ID[id] || null
export function addStats(into, stats, times) {
    if (stats) for (const key of Object.keys(stats)) into[key] = (into[key] || 0) + stats[key] * (times === undefined ? 1 : times)
    return into
}
// Signed text of a value: "+6 % accuracy"
// Only the number: "+14 %"
export function valueText(id, value) {
    const amount = Math.round(value * 10) / 10
    return (amount > 0 ? "+" : amount < 0 ? "−" : "±") + String(Math.abs(amount)).replace(".", ",") + (BY_ID[id].unit === "%" ? " %" : BY_ID[id].unit)
}
export function statText(id, value) {
    const one = BY_ID[id], amount = Math.round(value * 10) / 10
    return valueText(id, value) + " " + (one.one && Math.abs(amount) === 1 ? one.one : one.name)
}
export const isGood = (id, value) => value * BY_ID[id].good > 0

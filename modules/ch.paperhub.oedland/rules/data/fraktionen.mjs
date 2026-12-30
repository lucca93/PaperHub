// The four factions, their ranks and people. Numbers on reputation: ../balance/auftrag.mjs (REP_RANKS, REP_RIVAL).
//   sign: symbol in the interface (art/zeichen/<sign>.png) · face: person at the board · rival: loses reputation when you gain it here
//   scene: image for contracts without their own location
//   ranks: one sentence per rank 0 to 5, how people there talk about you

export const FACTIONS = [
    {
        id: "gilde", name: "Kettengilde", the: "die Kettengilde", of: "der Kettengilde", by: "bei der Kettengilde", rival: "ziegel", sign: "gilde", scene: "haendler", colour: "#B07A1E", face: "n_oda", head: "n_varga",
        text: "Händler und Fahrerinnen. Alles hat einen Preis, auch das Schweigen darüber.",
        want: "Die Gilde will, dass die Strassen offen bleiben und die Preise nicht.",
        ranks: [
            "Dein Bild hängt in der Zollschranke. Die Beschreibung ist unfreundlich, der Betrag schmeichelhaft.",
            "Man wiegt deine Marken nach, bevor man grüsst.",
            "Du hast eine Zeile im Buch. Bleistift, aber immerhin.",
            "Jemand bietet dir einen Stuhl an, bevor vom Preis die Rede ist.",
            "Oda zeigt dir, was unter dem Tisch liegt. Es ist mehr als auf dem Tisch.",
            "Du bezahlst, wenn du möchtest. Alle wissen, dass du möchtest."
        ]
    },
    {
        id: "ziegel", name: "Ziegelbund", the: "der Ziegelbund", of: "des Ziegelbunds", by: "beim Ziegelbund", rival: "gilde", sign: "ziegel", scene: "lager", colour: "#A8452B", face: "n_jarek", head: "n_hedwig",
        text: "Siedlungen, die mauern, säen und zusammenhalten. Wer isst, trägt am nächsten Tag Steine.",
        want: "Der Bund will eine Mauer um alles, was wächst, und niemanden, der daran verdient.",
        ranks: [
            "Die Tore gehen zu, wenn du kommst. Kinder werfen mit Rüben, und sie treffen.",
            "Man fragt, ob du etwas trägst. Gemeint ist: für andere.",
            "Du darfst durch den Hof gehen, ohne dass jemand die Hühner zählt.",
            "Am langen Tisch rückt jemand zur Seite.",
            "Man fragt dich, wo die nächste Mauer stehen soll. Man hört sogar zu.",
            "Du hast einen eigenen Haken neben der Tür. Mehr Ehre wird hier nicht vergeben."
        ]
    },
    {
        id: "lampe", name: "Lampenorden", the: "der Lampenorden", of: "des Lampenordens", by: "beim Lampenorden", rival: "wacht", sign: "lampe", scene: "labor", colour: "#1F6F72", face: "n_fenna", head: "n_lucian",
        text: "Sie bewahren Wissen und Technik der Vorzeit. Sie bewahren auch auf, wovon sie lieber nichts wüssten.",
        want: "Der Orden will alles aufschreiben. Was davon jemand lesen darf, entscheidet er später.",
        ranks: [
            "Im Lesesaal löscht man das Licht, wenn du eintrittst.",
            "Du wirst gebeten, die Hände zu waschen und nichts zu berühren.",
            "Dein Name steht auf einer Karteikarte. Hinter «Zweck» steht ein Fragezeichen.",
            "Fenna erklärt dir etwas zu Ende.",
            "Man lässt dich mit den Büchern allein. Das ist hier eine Liebeserklärung.",
            "Es gibt eine Lampe, die brennt, solange du unterwegs bist."
        ]
    },
    {
        id: "wacht", name: "Graue Wacht", the: "die Graue Wacht", of: "der Grauen Wacht", by: "bei der Grauen Wacht", rival: "lampe", sign: "wacht", scene: "strasse", colour: "#4C5A66", face: "n_brack", head: "n_oberst",
        text: "Der Rest einer Armee. Ordnung um jeden Preis, und den Preis zahlt selten der, der sie befiehlt.",
        want: "Die Wacht will, dass jemand die Tür bewacht. Sie fragt nicht mehr, welche.",
        ranks: [
            "Schusswaffengebrauch ohne Anruf. So steht es im Tagesbefehl, neben deinem Namen.",
            "Man lässt dich passieren und notiert die Uhrzeit. Es ist immer dieselbe.",
            "Der Posten am Tor hebt zwei Finger. Bei dreien wäre es ein Gruss.",
            "Brack nickt. Ein ganzes Nicken, mit Anfang und Ende.",
            "Man bespricht die Lage, während du im Raum bist.",
            "Für dich wird das Tor geöffnet, bevor du davorstehst."
        ]
    }
]

// all people with image art/gesichter/<id>.png
export const PEOPLE = [
    { id: "n_oda", name: "Oda", role: "Händlerin der Kettengilde", faction: "gilde" }, { id: "n_varga", name: "Varga", role: "Gildenmeisterin", faction: "gilde" },
    { id: "n_jarek", name: "Jarek", role: "Baumeister des Ziegelbunds", faction: "ziegel" }, { id: "n_hedwig", name: "Hedwig", role: "Sprecherin des Ziegelbunds", faction: "ziegel" },
    { id: "n_fenna", name: "Fenna", role: "Technikerin des Lampenordens", faction: "lampe" }, { id: "n_lucian", name: "Lucian", role: "Lampenwart", faction: "lampe" },
    { id: "n_brack", name: "Brack", role: "Waffenmeister der Wacht", faction: "wacht" }, { id: "n_oberst", name: "Oberst Tarn", role: "Graue Wacht", faction: "wacht" },
    { id: "n_ilke", name: "Ilke", role: "Ärztin", faction: null }, { id: "n_moos", name: "Moos", role: "Schrotthändler", faction: null }, { id: "n_stille", name: "Die Stille", role: "Schwarzmarkt", faction: null },
    { id: "n_stimme", name: "Die Stimme", role: "Im Funk", faction: null }, { id: "n_kind", name: "Nele", role: "Zählt alles", faction: null }, { id: "n_vael", name: "Kantor Vael", role: "Aschekinder", faction: null }
]

// The last contract of each series brings an item that only exists there.
// made: fixed assembled item with the best make of all bonuses. mods: modules in the best grade.
// unique: the same reward as a unique item in the format of besonderes.mjs. As soon as these entries are in UNIQUES there, the series hands them out.
export const PRIZES = {
    gilde: {
        made: { k: "g", base: "r_kiepe", leg: "wanderer", aff: ["last", "sammler", "leben", "schutz"] },
        unique: { id: "u_gilde", kind: "g", base: "r_kiepe", name: "Odas ganzer Laden", from: 14, stats: { trag: 14, handel: 3, fund: 10 }, fx: "laden", fxText: "Nutzt sich nie ab. Der erste Griff an den Gürtel kostet in jedem Kampf keine Aktionspunkte.", source: "Letzter Auftrag der Reihe «Offene Posten»", story: "Zwei Deckel, elf Fächer, ein doppelter Boden. Im doppelten Boden liegt ein Zettel: «Falls du das hier findest, bist du gut. Leg es zurück.»" }
    },
    ziegel: {
        made: { k: "w", base: "n_vorschlag", leg: "wut", aff: ["wucht", "schaerfe", "grausam", "stich"], mods: ["r_gewicht", "h_beschlag"] },
        unique: { id: "u_ziegel", kind: "w", base: "n_vorschlag", name: "Grundsteinleger", from: 14, stats: { dmg: 14, crit: 6 }, fx: "grundstein", fxText: "Der erste Treffer jeder Runde hält das Ziel an seinem Platz fest.", source: "Letzter Auftrag der Reihe «Dreizehn Steine»", story: "Mit diesem Hammer wurde in jeder Siedlung des Bunds der erste Stein gesetzt. Der Stiel ist fünfmal ersetzt worden, der Kopf zweimal. Es ist trotzdem derselbe." }
    },
    lampe: {
        made: { k: "w", base: "e_glimmer", leg: "erste", aff: ["wucht", "ruhe", "schaerfe", "sparsam"], mods: ["o_jagd", "l_linse", "r_form", "e_schnell"] },
        unique: { id: "u_lampe", kind: "w", base: "e_glimmer", name: "Ewiges Licht", from: 14, stats: { dmg: 12, sparen: 25 }, fx: "licht", fxText: "Der erste Treffer jeder Runde blendet das Ziel.", source: "Letzter Auftrag der Reihe «Was fehlt»", story: "Die Lampe über dem Archiv ging in einundsechzig Jahren nie aus. Lucian hat sie abgenommen, ausgeblasen und dir gegeben. «Es ist hell genug», sagte er." }
    },
    wacht: {
        made: { k: "w", base: "g_wacht", leg: "henker", aff: ["wucht", "ruhe", "schaerfe", "fuelle"], mods: ["o_vier", "l_schwer", "m_schnell", "s_polster"] },
        unique: { id: "u_wacht", kind: "w", base: "a_kolonne", name: "Letzter Appell", from: 16, stats: { acc: 8, dmg: 10 }, fx: "appell", fxText: "Mehr Schaden für jeden weiteren Gegner, der noch steht.", source: "Letzter Auftrag der Reihe «Anwesenheit»", story: "Auf dem Gehäuse sind zweiunddreissig Namen eingraviert. Hinter siebenundzwanzig steht ein Kreuz, hinter fünf ein Haken. Einer davon gehört Brack. Er fand, du solltest es tragen." }
    }
}

const FACTION_BY = {}, PERSON_BY = {}
for (const one of FACTIONS) FACTION_BY[one.id] = one
for (const one of PEOPLE) PERSON_BY[one.id] = one
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const faction = id => own(FACTION_BY, id)
export const person = id => own(PERSON_BY, id)

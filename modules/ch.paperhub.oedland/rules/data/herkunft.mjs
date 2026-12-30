// Six origins. Each starts with different weapons, a free talent with its active ability, a quirk and its own supplies.
// Numbers: ../balance/held.mjs ORIGIN. Base forms: waffen.mjs, ausruestung.mjs, module.mjs, all from the lowest level.
//   gift: talent at rank 1 that you bring along · equip: equipped items per slot · stash: further modules in storage · belt: consumables on the belt
//   answer: special answer in events (need: { origin }), the events use it as a template for the tone
import { ORIGIN } from "../balance/held.mjs"

const O = (id, name, gift, active, equip, stash, belt, trait, text, answer) => ({
    id, name, gift, active, equip, stash, belt, trait: { name: trait[0], text: trait[1], stats: ORIGIN[id].stats },
    bonus: ORIGIN[id].bonus, attrs: ORIGIN[id].attrs, money: ORIGIN[id].money, mats: ORIGIN[id].mats, ammo: ORIGIN[id].ammo, uses: ORIGIN[id].uses, text, answer
})

export const ORIGINS = [
    O("kurier", "Aus der Kurierstation", "he_weg", "prim",
        { koerper: "t_jacke", hose: "b_cord", schuh: "s_turn", ruck: "r_beutel", prim: "p_kurz", nah: "n_messer" }, ["x_riemen"], ["binde", "wachmacher"],
        ["Nie stehen bleiben", "Schnell hin, schneller weg."],
        "Du hast Briefe getragen, als es noch jemanden gab, der welche schrieb. Dann kamen drei Umschläge ungeöffnet zurück, und am vierten Tag stand die Station leer. Den Weg nach Posten 9 kanntest du längst: Es war die letzte Adresse auf deiner Liste.",
        "Du kennst einen Weg, der auf keiner Karte steht."),
    O("werkhof", "Vom Werkhof", "te_geschuetz", "prim",
        { koerper: "t_jacke", hose: "b_cord", hand: "h_fingerlos", ruck: "r_beutel", prim: "i_nagel", nah: "n_brech" }, ["r_gummi", "o_kimme"], ["binde", "flick"],
        ["Alles noch brauchbar", "Du zerlegst sauber und flickst billig."],
        "Auf dem Werkhof lernte man lesen, indem man Typenschilder entzifferte. Du hast dort eine Pumpe siebzehnmal repariert und beim achtzehnten Mal begriffen, dass sie nicht mehr laufen wollte. Das Dreibein im Schuppen, das auf Bewegung zielt, hast du nie jemandem erklärt.",
        "Du legst die Hand auf das Blech und hörst, was fehlt."),
    O("kaserne", "Aus der Kaserne", "fe_gezielt", "prim",
        { helm: "k_muetze", koerper: "t_jacke", hose: "b_cord", schuh: "s_turn", prim: "g_foerster", nah: "n_messer" }, ["o_kimme"], ["binde", "splitter"],
        ["Drill", "Du bist bereit, bevor du wach bist."],
        "Die Graue Wacht nahm dich mit neun auf und zählte dich seither jeden Morgen. An einem Appell im November fehlte jemand, und niemand fragte nach. Am nächsten Morgen haben sie eine Zahl mehr übersprungen.",
        "Du nimmst Haltung an und nennst einen Dienstgrad, der nicht deiner ist."),
    O("lazarett", "Aus dem Lazarett", "me_notverband", "prim",
        { helm: "k_muetze", koerper: "t_jacke", hose: "b_cord", hand: "h_fingerlos", ruck: "r_beutel", prim: "p_kurz", nah: "n_messer" }, ["r_gummi"], ["binde", "salbe", "tasche"],
        ["Ruhiger Puls", "Was du verbindest, bleibt verbunden."],
        "Im Lazarett von Halde Ost lagen die Betten so dicht, dass man auf den Kanten ging. Du hast dort gelernt, wer schreit und wer es ernst meint. Als der letzte Verband verbraucht war, blieb nur noch, die Hände zu waschen und zu gehen.",
        "Du siehst dir die Wunde an, bevor jemand darum bittet."),
    O("kontor", "Aus dem Kontor", "ha_gefallen", "prim",
        { koerper: "t_jacke", hose: "b_cord", hand: "h_fingerlos", schuh: "s_turn", ruck: "r_beutel", prim: "p_kurz", nah: "n_brech" }, ["o_kimme", "x_riemen"], ["binde", "rauch"],
        ["Zahlen im Kopf", "Du weisst, was etwas wert ist, und meistens auch, wo es liegt."],
        "Du hast für die Kettengilde Bücher geführt, in denen immer eine Zeile zu viel stand. Eines Abends hast du sie ausgerechnet und verstanden, wessen Zeile es war. Mit der Differenz in der Manteltasche bist du nach Osten gegangen, bevor jemand nachzählte.",
        "Du nennst eine Summe, die knapp unter der Schmerzgrenze liegt."),
    O("wildnis", "Aus der Wildnis", "na_ansturm", "nah",
        { helm: "k_muetze", koerper: "t_jacke", hose: "b_cord", schuh: "s_turn", sek: "i_nagel", nah: "n_brech" }, ["r_gummi"], ["binde", "salbe", "koeder"],
        ["Dickes Fell", "Du hast unter Tieren gelebt und bist geblieben, wenn sie gingen."],
        "Aufgewachsen bist du dort, wo die Karten einen Kaffeefleck haben. Die Menschen, die dich fanden, hielten dich zuerst für etwas, das man abschiesst, und entschuldigten sich später mit Suppe. Seither weisst du, dass beides zusammengehört.",
        "Du bleibst still stehen, bis das Tier entschieden hat.")
]

const BY_ID = {}
for (const one of ORIGINS) BY_ID[one.id] = one
const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
export const origin = id => own(BY_ID, id)

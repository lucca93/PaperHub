// Gifts of the six characters. The numbers are in balance.mjs.
//
// cheaper    { gebäude: [h, s, n, g] }: discount
// income     { gebäude: [h, s, n, g] }: extra delivery in every every-th round
// orders     extra own contracts
// reach      one may build this many cells far horizontally or vertically, otherwise 1
// fair       this many trades per turn the bank does 1 for 1
// swapCost   gold for the new display
// both       reserve and new display on the same turn

import { BALANCE } from "./balance.mjs"
import { goodsText } from "./words.mjs"

const N = BALANCE.gifts, ROUNDS = ["", "", "zweiten", "dritten"]

export const GIFTS = [
    { id: "kunigunde", name: "Festungsrecht", get text() { return "Burgen kosten dich " + goodsText(N.kunigunde.cheaper.burg) + " weniger." }, get cheaper() { return N.kunigunde.cheaper } },
    { id: "jakob", name: "Handelsgeschick", text: "Einmal je Zug tauscht die Bank für dich 1 gegen 1.", get fair() { return N.jakob.fair } },
    { id: "adelheid", name: "Gelübde", text: "Du hast einen eigenen Auftrag mehr.", get orders() { return N.adelheid.orders } },
    { id: "konrad", name: "Bauhütte", get text() { return "Du baust auch " + N.konrad.reach + " Felder weit, aber nicht schräg. Städte kosten dich " + goodsText(N.konrad.cheaper.stadt) + " weniger." },
      get reach() { return N.konrad.reach }, get cheaper() { return N.konrad.cheaper } },
    { id: "vreni", name: "Fleissige Hände", get text() { return "In jeder " + ROUNDS[N.vreni.every] + " Runde liefern deine Bauernhöfe " + (BALANCE.buildings.hof.income[2] + N.vreni.income.hof[2]) + " Nahrung statt " + BALANCE.buildings.hof.income[2] + "." },
      get income() { return N.vreni.income }, get every() { return N.vreni.every } },
    { id: "wendel", name: "Spürsinn", text: "Die neue Auslage kostet dich nichts, und du darfst im selben Zug auch merken.", both: true, get swapCost() { return N.wendel.swapCost } }
]

const NONE = { id: null, name: "", text: "" }
const BY_ID = {}
GIFTS.forEach(gift => { BY_ID[gift.id] = gift })

// gift of a character, independent of the game
export function giftById(id) { return typeof id === "string" && BY_ID.hasOwnProperty(id) ? BY_ID[id] : NONE }

// Gift of a player. Without gifts switched on, an entry without effect is returned.
export function giftOf(state, seat) { return state.setup.gifts ? giftById(state.players[seat].character) : NONE }

// The nine ordinary buildings and the information about everything that can be built.
//
// kindOf(id) knows buildings and masterpieces. All other files only ask this function.
//
// the, a   name with article at the start of a sentence and after "builds"
// place    counts as a place on roads
// water    counts as a place on waters
// trades   improves the bank's exchange rate
// reach    1: influence also on the eight neighbouring cells
// from     upgrade of this own building instead of a new building
// work     masterpiece. Further fields for it are explained in works.mjs.

import { BALANCE } from "./balance.mjs"
import { LANDMARKS, TILES, countEdges } from "./tiles.mjs"
import { eventById } from "./events.mjs"
import { giftOf } from "./gifts.mjs"
import { ruleOf } from "./scenarios.mjs"
import { WORKS } from "./works.mjs"
import { goodsText, pointsText } from "./words.mjs"

const N = BALANCE.buildings
const delivers = id => "Liefert " + goodsText(N[id].income) + " je Zug."
const bank = () => " Die Bank tauscht " + BALANCE.bankRateTrader + " gegen 1."

export const BUILDINGS = [
    { id: "hof", name: "Bauernhof", the: "Der Bauernhof", a: "einen Bauernhof", ground: "Braucht mindestens 2 Wiesenseiten.", get text() { return delivers("hof") },
      fits: edges => countEdges(edges, "W") >= 2 },
    { id: "saegewerk", name: "Sägewerk", the: "Das Sägewerk", a: "ein Sägewerk", ground: "Braucht eine Waldseite.", get text() { return delivers("saegewerk") },
      fits: edges => countEdges(edges, "F") >= 1 },
    { id: "steinbruch", name: "Steinbruch", the: "Der Steinbruch", a: "einen Steinbruch", ground: "Braucht eine Gebirgsseite.",
      get text() { return delivers("steinbruch") + " Auf einem Bergwerk kommt jede zweite Runde " + BALANCE.mineGold + " Gold dazu." },
      fits: edges => countEdges(edges, "B") >= 1 },
    { id: "muehle", name: "Mühle", the: "Die Mühle", a: "eine Mühle", ground: "Braucht eine Flussseite oder 2 Wiesenseiten.",
      get text() { return "Bringt am Ende " + pointsText(BALANCE.millPoints) + " je Bauernhof auf den acht Nachbarfeldern, höchstens " + BALANCE.millCap + "." },
      fits: edges => countEdges(edges, "R") >= 1 || countEdges(edges, "W") >= 2 },
    { id: "handelsposten", name: "Handelsposten", the: "Der Handelsposten", a: "einen Handelsposten", ground: "Braucht eine Strassenseite.",
      get text() { return delivers("handelsposten") + bank() + " Verbindet Handelsrouten." },
      place: true, trades: true, fits: edges => countEdges(edges, "S") >= 1 },
    { id: "dorf", name: "Dorf", the: "Das Dorf", a: "ein Dorf", ground: "Braucht eine Wiesen- oder Strassenseite.", text: "Verbindet Handelsrouten. Lässt sich zur Stadt ausbauen.",
      place: true, fits: edges => countEdges(edges, "WS") >= 1 },
    { id: "stadt", name: "Stadt", the: "Die Stadt", a: "eine Stadt", ground: "Entsteht nur aus einem eigenen Dorf.",
      get text() { return "Jede neue Handelsroute an dieser Stadt bringt dir " + pointsText(BALANCE.routeCity) + " mehr." },
      place: true, from: "dorf", fits: edges => countEdges(edges, "WS") >= 1 },
    { id: "burg", name: "Burg", the: "Die Burg", a: "eine Burg", ground: "Steht überall ausser auf offenem Wasser.",
      get text() { return "Hat Einfluss " + N.burg.influence + ", auch in allen Gebieten der acht Nachbarfelder." },
      reach: 1, fits: edges => edges !== "MMMM" },
    { id: "hafen", name: "Hafen", the: "Der Hafen", a: "einen Hafen", ground: "Braucht eine Fluss- oder Seeseite.",
      get text() { return delivers("hafen") + bank() + " Verbindet Routen auf Strasse und Wasser." },
      place: true, water: true, trades: true, fits: edges => countEdges(edges, "RM") >= 1 }
]

const BY_ID = {}
BUILDINGS.concat(WORKS).forEach(kind => { BY_ID[kind.id] = kind })

export function kindOf(id) { return typeof id === "string" && BY_ID.hasOwnProperty(id) ? BY_ID[id] : null }

export function isOnLandmark(id, tile) { return tile.landmark !== null && LANDMARKS[tile.landmark].building === id }

// ---- Prices, points and delivery ----

// Takes away n resources, always from the largest cost kind, on a tie from the first
function cheapen(cost, n) {
    for (; n > 0; n--) {
        const most = cost.indexOf(Math.max.apply(null, cost))
        if (cost[most] > 0) cost[most]--
    }
    return cost
}

// Cost and points without event, landscape and gift, for cards outside a game: { cost, points }
export function numbersOf(id, length) {
    const plain = N[id], short = length === "kurz" && BALANCE.short
    if (short && BY_ID[id].work) return { cost: cheapen(plain.cost.slice(), short.workDiscount), points: plain.points }
    return short && short.buildings[id] || plain
}

function change(cost, amounts, sign) {
    if (amounts) for (let i = 0; i < 4; i++) cost[i] = Math.max(0, cost[i] + sign * amounts[i])
}

// The full price: length, event, scenario, gift, landmark, in this order and never below 0.
// Without tile it applies to a building site without a matching landmark.
export function costOf(state, seat, id, tile) {
    const cost = numbersOf(id, state.setup.length).cost.slice(), rule = ruleOf(state), gift = giftOf(state, seat)
    change(cost, eventById(state.event).price, 1)
    change(cost, rule.cheaper && rule.cheaper[id], -1)
    change(cost, gift.cheaper && gift.cheaper[id], -1)
    return tile && isOnLandmark(id, tile) ? cheapen(cost, BALANCE.landmarkDiscount) : cost
}

// Points on building. The landmark counts in its own category, see landmarkPointsOf.
export function pointsOf(state, id) {
    const rule = ruleOf(state), event = eventById(state.event)
    return numbersOf(id, state.setup.length).points + (rule.points && rule.points[id] || 0) + (event.points && event.points[id] || 0)
}

export function landmarkPointsOf(id, tile) { return isOnLandmark(id, tile) ? BALANCE.landmarkPoints : 0 }

// delivery of a building at the end of the turn in this round
export function yieldOf(state, seat, id, tile) {
    const goods = N[id].income.slice(), gift = giftOf(state, seat), more = gift.income && gift.income[id]
    if (more && state.round % gift.every === 0) for (let i = 0; i < 4; i++) goods[i] += more[i]
    if (id === "steinbruch" && tile.landmark === "bergwerk" && state.round % 2 === 0) goods[3] += BALANCE.mineGold
    return goods
}

// Turn in which something was first built at this place. Older states do not know first yet.
export function firstTurn(building) { return building.first === undefined ? building.turn : building.first }

export function ownsKind(state, seat, id) { return state.tiles.some(entry => entry.building !== null && entry.building.owner === seat && entry.building.kind === id) }

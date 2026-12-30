// Events as data. Each applies for a whole round. The numbers are in balance.mjs.
//
// price        surcharge on every building and masterpiece, negative is a discount
// lay          { edges, goods }: extra yield for a placed tile with one of these sides
// abbey        { goods, points }: whoever places a monastery or a tile next to one
// floods       nothing is built on tiles with a river or lake
// routeBonus   extra points per new trade route and involved player
// orderBonus   extra points per fulfilled contract
// points       { gebäude: zahl }: extra points on building
// bank         change of the exchange rate
// builds       how often each player may build on their turn, otherwise once

import { BALANCE } from "./balance.mjs"
import { goodsText, pointsText } from "./words.mjs"

const N = BALANCE.events

export const EVENTS = [
    { id: "duerre", name: "Dürre", get text() { return "Jedes Gebäude kostet " + goodsText(N.duerre.price) + " mehr." }, get price() { return N.duerre.price } },
    { id: "winter", name: "Winter", get text() { return "Jedes Gebäude kostet " + goodsText(N.winter.price) + " mehr." }, get price() { return N.winter.price } },
    { id: "fruehling", name: "Frühling", get text() { return "Jedes Gebäude kostet " + goodsText(N.fruehling.price.map(amount => 0 - amount)) + " weniger." }, get price() { return N.fruehling.price } },
    { id: "ernte", name: "Reiche Ernte", get text() { return "Wer ein Plättchen mit Wiese legt, erhält " + goodsText(N.ernte.goods) + " mehr." }, get lay() { return { edges: "W", goods: N.ernte.goods } } },
    { id: "fund", name: "Rohstofffund", get text() { return "Wer ein Plättchen mit Gebirge legt, erhält " + goodsText(N.fund.goods) + " mehr." }, get lay() { return { edges: "B", goods: N.fund.goods } } },
    { id: "flut", name: "Überschwemmung", text: "Auf Plättchen mit Fluss oder See wird nicht gebaut.", floods: true },
    { id: "handel", name: "Handelsboom", get text() { return "Jede neue Handelsroute bringt " + pointsText(N.handel.route) + " mehr." }, get routeBonus() { return N.handel.route } },
    { id: "markt", name: "Markttag", get text() { return "Die Bank nimmt bei jedem Tausch " + (0 - N.markt.bank) + " Rohstoff weniger, mindestens aber 1." }, get bank() { return N.markt.bank } },
    { id: "zuzug", name: "Zuzug", get text() { return "Neue Dörfer und Städte bringen " + pointsText(N.zuzug.points) + " mehr." }, get points() { return { dorf: N.zuzug.points, stadt: N.zuzug.points } } },
    { id: "fest", name: "Volksfest", get text() { return "Jeder in dieser Runde erfüllte Auftrag bringt " + pointsText(N.fest.order) + " mehr." }, get orderBonus() { return N.fest.order } },
    { id: "zimmerleute", name: "Wandernde Zimmerleute", text: "Du darfst in dieser Runde zweimal bauen.", get builds() { return N.zimmerleute.builds } },
    { id: "pilger", name: "Pilgerzug", get text() { return "Wer ein Kloster oder ein Plättchen neben einem Kloster legt, erhält " + goodsText(N.pilger.goods) + " und " + pointsText(N.pilger.points) + "." }, get abbey() { return N.pilger } }
]

const NONE = { id: null, name: "", text: "" }
const BY_ID = {}
EVENTS.forEach(event => { BY_ID[event.id] = event })

// Without an event, an entry without effect is returned.
export function eventById(id) { return typeof id === "string" && BY_ID.hasOwnProperty(id) ? BY_ID[id] : NONE }

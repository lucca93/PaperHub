// The nine masterpieces. Fields as in buildings.mjs, numbers in balance.mjs. kindOf from buildings.mjs gives information.
//
// scenarios  only in these landscapes, everywhere if not given
// perOrder   every contract fulfilled afterwards brings more
// perRoute   every new own route brings more: "alle" or "wasser"
// final      points at the end: "arten", "wald", "vorrat" or "nachbarn", calculated in engine.mjs
// store      larger storage
// goldRate   the bank takes gold at this rate

import { BALANCE } from "./balance.mjs"
import { countEdges } from "./tiles.mjs"
import { pointsText } from "./words.mjs"

const N = BALANCE.buildings

export const WORKS = [
    { id: "dom", name: "Dom", the: "Der Dom", a: "den Dom", work: true, ground: "Braucht eine Wiesen- oder Strassenseite.",
      get text() { return "Verbindet Handelsrouten. Jeder Auftrag, den du danach erfüllst, bringt dir " + pointsText(N.dom.perOrder) + " mehr." },
      place: true, perOrder: true, fits: edges => countEdges(edges, "WS") >= 1 },
    { id: "universitaet", name: "Universität", the: "Die Universität", a: "die Universität", work: true, ground: "Braucht eine Wiesen- oder Strassenseite.",
      get text() { return "Bringt am Ende " + pointsText(N.universitaet.perKind) + " für jede Art der gewöhnlichen Gebäude, die du besitzt." },
      final: "arten", fits: edges => countEdges(edges, "WS") >= 1 },
    { id: "messe", name: "Messehalle", the: "Die Messehalle", a: "die Messehalle", work: true, ground: "Braucht eine Strassenseite.",
      get text() { return "Verbindet Handelsrouten. Jede deiner neuen Routen bringt " + pointsText(N.messe.perRoute) + " mehr. Die Bank tauscht " + BALANCE.bankRateTrader + " gegen 1." },
      place: true, trades: true, perRoute: "alle", fits: edges => countEdges(edges, "S") >= 1 },
    { id: "leuchtturm", name: "Leuchtturm", the: "Der Leuchtturm", a: "den Leuchtturm", work: true, ground: "Braucht eine Seeseite.", scenarios: ["fluss", "kueste", "inseln"],
      get text() { return "Verbindet Wasserrouten. Jede deiner neuen Wasserrouten bringt " + pointsText(N.leuchtturm.perRoute) + " mehr." },
      water: true, perRoute: "wasser", fits: edges => countEdges(edges, "M") >= 1 },
    { id: "bergfeste", name: "Bergfeste", the: "Die Bergfeste", a: "die Bergfeste", work: true, ground: "Braucht eine Gebirgsseite.", scenarios: ["koenigreich", "alpen", "kueste", "salz", "forst"],
      get text() { return "Hat Einfluss " + N.bergfeste.influence + ", auch in allen Gebieten der acht Nachbarfelder." },
      reach: 1, fits: edges => countEdges(edges, "B") >= 1 },
    { id: "jagdschloss", name: "Jagdschloss", the: "Das Jagdschloss", a: "das Jagdschloss", work: true, ground: "Braucht eine Waldseite.", scenarios: ["koenigreich", "fluss", "alpen", "kueste", "salz", "forst"],
      get text() { return "Bringt am Ende " + pointsText(N.jagdschloss.perTile) + " je Plättchen des grössten Waldes, in dem du Einfluss hast und niemand mehr als du, höchstens " + N.jagdschloss.cap + "." },
      final: "wald", fits: edges => countEdges(edges, "F") >= 1 },
    { id: "zehntscheune", name: "Zehntscheune", the: "Die Zehntscheune", a: "die Zehntscheune", work: true, ground: "Braucht mindestens 2 Wiesenseiten.",
      get text() { return "Dein Lager fasst " + N.zehntscheune.store + " von jeder Sorte. Am Ende zählt der Vorrat doppelt, höchstens " + pointsText(N.zehntscheune.cap) + "." },
      store: true, final: "vorrat", fits: edges => countEdges(edges, "W") >= 2 },
    { id: "muenze", name: "Münzstätte", the: "Die Münzstätte", a: "die Münzstätte", work: true, ground: "Steht überall ausser auf offenem Wasser.",
      get text() { return "Liefert " + N.muenze.income[3] + " Gold je Zug. Die Bank nimmt dein Gold " + N.muenze.goldRate + " gegen 1." },
      goldRate: true, fits: edges => edges !== "MMMM" },
    { id: "rathaus", name: "Rathaus", the: "Das Rathaus", a: "das Rathaus", work: true, ground: "Braucht eine Wiesen- oder Strassenseite.",
      get text() { return "Bringt am Ende " + pointsText(N.rathaus.perNeighbour) + " je eigenes Gebäude auf den acht Nachbarfeldern." },
      final: "nachbarn", fits: edges => countEdges(edges, "WS") >= 1 }
]

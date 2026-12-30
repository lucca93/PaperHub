// All numbers of the game in one place. Resources are always given as [wood, stone, food, gold].
// The rules and texts only read the values when calculating. A simulation may therefore change them before a game.

export const BALANCE = {
    rounds: { kurz: 10, mittel: 15, lang: 22 },
    startGoods: [2, 1, 3, 2],
    seatBonus: [[0, 0, 0, 0], [0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 1, 1]],     // compensation by seat
    storeLimit: 9,
    spareTiles: 4,              // Pile = turns + spareTiles + players. A change makes open games unreadable.
    swapCost: 1,                // gold for a new display

    touchPoints: 1,             // per side that has grown together
    landmarkDiscount: 2,
    landmarkPoints: 2,

    bankRate: 3,
    bankRateTrader: 2,          // with an own trading post, harbour or own exhibition hall

    routePoints: [0, 0, 1, 2, 4, 6, 9],     // by length in tiles, longer ones count like the last value
    routeAbbey: 2,              // per monastery as an end
    routeCity: 1,               // per own town as an end
    routeGold: 1,

    areaMinimum: 3,
    areaPoints: 2,              // per tile
    areaCap: 16,
    areaClose: 3,               // for the player who closes an area

    millPoints: 3,              // per farm on the eight neighbouring cells
    millCap: 9,
    goodsPerPoint: 3,           // leftover resources at the end

    orderFirst: 7,              // shared contract, fulfilled in the first player's round
    orderLater: 4,
    orderOwn: 6,
    commonOrders: 3,
    ownOrders: { kurz: 2, mittel: 2, lang: 3 },

    eventEvery: 3,
    workCount: { kurz: 2, mittel: 3, lang: 3 },

    // cost: cost, points: points on building, influence: influence in areas, income: delivery at the end of the turn
    buildings: {
        hof: { cost: [1, 0, 0, 2], points: 2, influence: 1, income: [0, 0, 1, 0] },
        saegewerk: { cost: [0, 0, 3, 1], points: 2, influence: 1, income: [1, 0, 0, 0] },
        steinbruch: { cost: [1, 0, 3, 0], points: 2, influence: 1, income: [0, 1, 0, 0] },
        muehle: { cost: [2, 2, 0, 2], points: 3, influence: 1, income: [0, 0, 0, 0] },
        handelsposten: { cost: [1, 0, 4, 0], points: 2, influence: 1, income: [0, 0, 0, 1] },
        dorf: { cost: [3, 2, 4, 1], points: 7, influence: 1, income: [0, 0, 0, 0] },
        stadt: { cost: [2, 4, 4, 4], points: 14, influence: 2, income: [0, 0, 0, 0] },
        burg: { cost: [2, 6, 2, 4], points: 7, influence: 3, income: [0, 0, 0, 0] },
        hafen: { cost: [3, 2, 3, 1], points: 4, influence: 1, income: [0, 0, 1, 0] },
        // masterpieces with the numbers of their effect
        dom: { cost: [2, 7, 2, 4], points: 11, influence: 2, income: [0, 0, 0, 0], perOrder: 3 },
        universitaet: { cost: [2, 3, 3, 7], points: 3, influence: 2, income: [0, 0, 0, 0], perKind: 2 },
        messe: { cost: [5, 1, 3, 6], points: 9, influence: 2, income: [0, 0, 0, 0], perRoute: 1 },
        leuchtturm: { cost: [4, 7, 1, 3], points: 10, influence: 2, income: [0, 0, 0, 0], perRoute: 1 },
        bergfeste: { cost: [2, 8, 2, 3], points: 13, influence: 5, income: [0, 0, 0, 0] },
        jagdschloss: { cost: [7, 2, 4, 2], points: 5, influence: 2, income: [0, 0, 0, 0], perTile: 2, cap: 16 },
        zehntscheune: { cost: [6, 2, 6, 1], points: 12, influence: 2, income: [0, 0, 0, 0], store: 14, factor: 2, cap: 12 },
        muenze: { cost: [1, 5, 2, 7], points: 8, influence: 2, income: [0, 0, 0, 2], goldRate: 1 },
        rathaus: { cost: [5, 5, 3, 2], points: 10, influence: 2, income: [0, 0, 0, 0], perNeighbour: 2 }
    },
    mineGold: 1,                // quarry on a mine, every second round

    // short games: different cost and points, masterpieces cost this many resources less
    short: {
        workDiscount: 2,
        buildings: {
            muehle: { cost: [1, 1, 0, 2], points: 3 },
            dorf: { cost: [2, 1, 3, 1], points: 5 },
            stadt: { cost: [1, 3, 3, 3], points: 9 },
            burg: { cost: [1, 4, 2, 3], points: 4 },
            hafen: { cost: [2, 1, 3, 1], points: 3 }
        }
    },

    // effect of the gifts, by character
    gifts: {
        kunigunde: { cheaper: { burg: [1, 1, 0, 1] } },
        jakob: { fair: 1 },                                     // this many 1-for-1 trades per turn
        adelheid: { orders: 1 },
        konrad: { reach: 2, cheaper: { stadt: [1, 1, 1, 0] } },
        vreni: { income: { hof: [0, 0, 1, 0] }, every: 2 },         // only every second round
        wendel: { swapCost: 0 }
    },

    events: {
        duerre: { price: [0, 0, 1, 0] },
        winter: { price: [1, 0, 0, 0] },
        fruehling: { price: [-1, 0, 0, 0] },
        ernte: { goods: [0, 0, 2, 0] },
        fund: { goods: [0, 1, 0, 1] },
        handel: { route: 2 },
        markt: { bank: -1 },
        zuzug: { points: 2 },
        fest: { order: 4 },
        zimmerleute: { builds: 2 },
        pilger: { goods: [0, 0, 0, 2], points: 1 }
    },

    // special rules of the scenarios
    scenarios: {
        fluss: { points: { muehle: 1 } },
        alpen: { cheaper: { burg: [0, 1, 0, 0] } },
        kueste: { points: { hafen: 1 } },
        inseln: { points: { dorf: 1, stadt: 1 } },
        salz: { route: { from: 4, points: 2 } },
        forst: { close: { F: 6 } }
    },

    // target per contract for short, medium and long games
    orderNeed: {
        siedler: [2, 3, 4],
        stadtherr: [1, 1, 2],
        burgherr: [1, 1, 3],
        kornkammer: [2, 2, 2],
        waldwirt: [2, 2, 2],
        steinhauer: [2, 2, 2],
        handelsnetz: [6, 7, 10],
        fernweg: [5, 5, 5],
        seefahrer: [3, 3, 4],
        wasserweg: [4, 5, 8],
        waldhueter: [4, 5, 5],
        bergvogt: [5, 6, 7],
        schutzherr: [2, 3, 4],
        vielfalt: [6, 7, 8],
        speicher: [13, 17, 22],
        schatzkammer: [8, 8, 9],
        grenzstein: [1, 1, 1],
        muellerin: [1, 1, 1],
        nachbarn: [4, 5, 6],
        weitsicht: [7, 9, 10],
        bauherr: [9, 14, 19],
        baukunst: [32, 65, 120],
        haeuserzeile: [3, 3, 3],
        dorfplatz: [3, 4, 5],
        vierwinde: [3, 4, 4],
        marktweg: [5, 6, 6],
        landvogt: [3, 3, 4],
        landeskunde: [5, 6, 6],
        genauigkeit: [1, 1, 1],
        heimathafen: [2, 2, 3],
        grenzstreit: [1, 1, 1],
        grenznachbar: [5, 5, 6],
        landundwasser: [3, 4, 5],
        handelspartner: [4, 5, 7],
        knotenpunkt: [4, 4, 4]
    },

    chapterRounds: 5,           // "in the first 5 rounds" in the chapter "Empty storage"

    lessonReach: 3,             // hint about a masterpiece when at most this many resources are missing

    // Badges of honour: points per game length roughly the 90th percentile of a master
    honors: { points: { kurz: 130, mittel: 190, lang: 285 }, days: 7, castles: 5, route: 7, forest: 12, mills: 18, landmarks: 6, works: 2, villages: 3 }
}

export const LENGTHS = [
    { id: "kurz", name: "Kurz" },
    { id: "mittel", name: "Mittel" },
    { id: "lang", name: "Lang" }
]

// categories of the scoring in the order of display
export const RUBRICS = [
    { id: "landschaft", name: "Landschaft" },
    { id: "gebaeude", name: "Gebäude" },
    { id: "werke", name: "Meisterwerke" },
    { id: "landmarken", name: "Landmarken" },
    { id: "routen", name: "Handelsrouten" },
    { id: "gebiete", name: "Gebiete" },
    { id: "auftraege", name: "Aufträge" },
    { id: "muehlen", name: "Mühlen" },
    { id: "vorrat", name: "Vorrat" }
]

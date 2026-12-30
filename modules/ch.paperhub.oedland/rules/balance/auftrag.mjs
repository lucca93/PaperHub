// Numbers for reputation, contracts, main story and achievements. Used by missionen.mjs and erfolge.mjs, the ranks also by trading.

// ---- Reputation

export const REP_LIMIT = { min: -1000, max: 2000 }
// The rank applies from this reputation on. Below −200 you are hostile.
export const REP_RANKS = [
    { id: "verfeindet", name: "Verfeindet", at: -1000 }, { id: "fremd", name: "Fremd", at: -200 }, { id: "bekannt", name: "Bekannt", at: 100 },
    { id: "geachtet", name: "Geachtet", at: 350 }, { id: "vertraut", name: "Vertraut", at: 800 }, { id: "verbuendet", name: "Verbündet", at: 1500 }
]
// A gain with a faction costs this share with the rival. Rivalry alone never makes an enemy: reputation does not drop below floor through it.
export const REP_RIVAL = { share: 0.3, floor: -150 }

// ---- Contracts on the board

export const QUEST_BOARD = {
    size: 5,                                // at most this many offers
    active: 4,                              // at most this many running contracts (the main story does not count)
    fresh: 2,                               // at least this many offers are new after every expedition
    days: 3,                                // an offer stays this many days
    quit: 15,                               // reputation loss on giving up
    levels: [-2, 1],                        // level of the contract relative to the own one, then clamped to the limits of the area
    low: 0.6,                               // share of the marks if the contract is far below the own level …
    lowBelow: 10,                           // … namely by more than this many levels
    far: 0.5,                               // the larger, the more rarely areas appear that do not match the own level
    extra: 60,                              // probability of an additional condition in percent
    foe: 0.5,                               // how often a hostile faction offers something, relative to others
    sameKind: 2, sameHome: 4                // the larger, the more rarely two slips of the same kind or faction hang side by side
}
// Reward in marks = (base + perLevel × level) × factor of the kind × QUEST_TIER, experience = share of a whole level at the contract's level
export const QUEST_MONEY = { base: 20, perLevel: 4.6 }
// money, xp: factors · rep: reputation · item: probability of an item in percent
export const QUEST_KINDS = {
    jagd: { money: 1, xp: 0.07, rep: 34, item: 10 },
    sammeln: { money: 1.15, xp: 0.05, rep: 34, item: 0 },
    bergen: { money: 0.7, xp: 0.06, rep: 36, item: 45 },
    schutz: { money: 1.35, xp: 0.07, rep: 40, item: 0 },
    erobern: { money: 1.2, xp: 0.09, rep: 42, item: 30 },
    retten: { money: 0.6, xp: 0.08, rep: 46, item: 15 },
    daten: { money: 0.9, xp: 0.08, rep: 38, item: 20 }
}
export const QUEST_ITEM = [[1, 1], [10, 2], [30, 3]]        // from this level on at least this rarity
// Bonus for a fulfilled additional condition: share on marks and experience, plus fixed reputation. The rest are the thresholds of the conditions
export const QUEST_EXTRA = { share: 0.4, rep: 10, leben: 50, rasch: 2, zuegig: 6, nahkampf: 3, eliteFrom: 6 }        // eliteFrom: from this level on a contract requires elite opponents
// Hunt: count = whole(count) × frequency in the area × scale, at least min, at most max
export const QUEST_PREY = { count: [4, 7], scale: 4, min: 2, max: 9 }
// Deliveries: trade value of the required resources as a share of the marks the contract brings. two: percent for two sorts
// Measured with the test player on 41 contracts: 13 fulfilled after one expedition into the named area, 18 after two, 6 after three or four, 4 still open (there with defeats)
export const QUEST_MATS = { share: 0.4, max: 45, two: 60 }
export const QUEST_AMENDS = 1.6             // factor on reputation when a hostile faction accepts amends
export const QUEST_TIER = [1, 1.25, 1.5]    // factor on the marks per danger level I to III
// Opponents at the special location: sum of the threat (data/gegner.mjs threat). perLevel: increase per level, early: share below level 4
export const QUEST_FIGHT = { jagd: 1.6, schutz: 3, erobern: 3.8, retten: 3, bergen: 2.6, daten: 2.6, elite: 1.6, perLevel: 0.012, early: 0.75, most: 5, same: 3 }
export const QUEST_HOLD = [4, 5]            // rounds for which a traders' convoy has to be held

// ---- Main story and fixed series: share of a whole level, factor on QUEST_MONEY

export const STORY_PAY = { xp: 0.11, boss: 0.17, money: 1.3 }
export const SERIES_PAY = { xp: 0.12, money: 1.6, rep: [60, 75, 90, 110, 150], minRar: [1, 2, 2, 3] }
// reputation from which the first to fifth contract of a series is offered
export const SERIES_FROM = [60, 180, 350, 600, 900]

// ---- Achievements

export const FEAT_PAY = [0, 15, 40, 90, 180]        // marks per weight 1 to 4 of an achievement
export const FEAT_GIFT = [null, null, null, { energiekern: 1 }, { tonkristall: 2 }]        // plus resources
export const FEAT_RASCH = 4                         // final boss in at most this many rounds
export const FEAT_KNAPP = 0.1                       // at most this share of health points after a victory
export const FEAT_GROUP = 3                         // a fight without being hit needs this many opponents to count
export const NEWS_MAX = 30                          // this many news items stay in the chronicle

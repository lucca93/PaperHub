// Numbers for expeditions, events, puzzles and loot. Used by tour.mjs, beute.mjs and raetsel.mjs.

// ---- Levels of the areas
export const STAGE_STEP = 12                // each danger level I, II, III is this many levels above the previous one
export const STAGE_MAX = 3
export const STAGE_ELITE = [4, 40, 75]      // percent of ordinary fights with an elite opponent at level I, II, III
export const STAGE_ELITE_FROM = 8           // at level I only from this opponent level
export const STAGE_LUCK = [1, 1.25, 1.5]    // factor on rare finds per danger level
export const BOSS_LEVEL = { over: 1, below: 1 }     // boss: this many levels above the path, but at most this many below the upper limit of the area
export const ZONE_LEVEL = { base: 38, perDepth: 2, bossEvery: 5, eliteFrom: 30, elitePer: 4 }    // grey area: level per depth, boss every fifth, percent elite

// ---- Route map
export const WAY = {
    layers: { easy: [6, 7], normal: [7, 8], hard: [7, 9] },     // number of layers, easy up to level 7, hard from level 19
    easyTo: 7, hardFrom: 19,
    three: 60,                              // percent of layers with three instead of two locations
    diagonal: 45,                           // the larger, the fewer additional connections
    hide: 62,                               // percent of expeditions with a hidden location (then half as often a second)
    hideLo: 2, hideHi: 34,                  // this much intuition is needed to see it
    restFrom: 0.5                           // rest places are in the rear half
}
// weights of the location types in the middle layers
export const WAY_KINDS = { kampf: 36, elite: 9, fund: 18, ereignis: 25, raetsel: 9, haendler: 4, rast: 8 }
export const WAY_FIRST = { kampf: 40, fund: 25, ereignis: 35 }
export const WAY_LAST = { kampf: 30, elite: 16, rast: 30, haendler: 9, fund: 9, ereignis: 12 }       // layer before the destination
export const VISION = { layers: 2, at: [22, 48], sturm: 1, least: 1 }       // this many layers can be seen ahead, one more per threshold of intuition
export const FOOD = { perStep: 1, hungry: 0.08 }                            // cans of stew per stage, otherwise this share of health points
export const DOG_SENSE = 14                 // this much intuition the dog from the kennel brings

// ---- Peculiarities of the areas. Every number is in the rule sentence on the area sheet.
export const DANGER = {
    boeden: { chance: 14 },                 // additional risk when searching thoroughly, percentage points
    dickicht: { ambush: 12 },               // ambush
    pfiff: { from: 3 },                     // from which fight on one more opponent comes
    durst: { every: 2, food: 1 },           // one more can every second stage
    hitze: { wear: 1.6 },                   // durability of worn equipment per stage
    nebel: { sight: 1 },                    // layers less sight
    minen: { chance: 24, hp: 0.11, perAttr: 2.5 },      // per stage, perception above 4 lowers the chance
    strahlung: { rad: 4 },                  // per stage before your own protection
    kaelte: { hp: 0.04 },                   // share of health points per stage
    alarm: { foes: 2 },                     // a failed puzzle calls this many machines
    dunkel: { sight: 1, ambush: 7 },
    ton: { hp: 0.025, rad: 2 },
    grau: {}
}
// rules of the grey area, data/gebiete.mjs ZONE_RULES
export const ZONE_FX = {
    nebelbank: { sight: 1 }, hungerland: { food: 1 }, bleiregen: { rad: 5 }, frostnacht: { hp: 0.04 }, ueberzahl: { foes: 1 }, elitewache: { elite: 100, luck: 1.35 }, schlaflos: { rest: 0.5 },
    hinterhalt: { ambush: 22 }, rudelzeit: { fam: ["tier"] }, maschinenzeit: { fam: ["maschine"] }, menschenzeit: { fam: ["mensch", "asche"] }, abendlicht: { lv: 1 }, goldstaub: { money: 2 }, scharfkant: { wear: 2.2 }
}
export const ZONE_RULE_N = [[3, 1], [9, 2], [999, 3]]       // up to this depth this many rules at once

// ---- Opponent groups. Threat per group is in kampf.mjs as GROUP
export const FOES_N = { late: 0.6, hard: 38, most: 6, prey: 2.5 }
//   first fight easy, from the share late of the path "hard" percent of fights are hard · most: at most this many opponents including reinforcements · prey: this much more often you meet what a running hunting contract is looking for
export const FIGHT_XP = { group: 3, lo: 0.5, hi: 1.7, fled: 0.6 }                   // experience: defeated threat relative to this group, limits of the factor (the lower one only on victory) · opponents that leave at the end count at this share
export const AMBUSH = { base: 14, hidden: 0.25, perSense: 0.12, most: 45, mast: 4, hum: 12 }     // percent ambush, less per point of stealth and intuition · mast: points less if the mast transmits for Post 9 · hum: points more for Ash children whose patterns you have blurred
export const SNEAK = { base: 34, attr: 6, stat: 0.8, perFoe: -4, lo: 5, hi: 92, xp: 0.35 }    // avoiding a fight: chance at agility 4 · xp: experience if it succeeds, share of a fight
export const LURK = { base: 40, attr: 6, lo: 10, hi: 92 }                           // lying in wait: if it succeeds, one opponent is missing

// ---- Tests: chance = base of the answer + perPoint × (attribute − 4), falls slowly with the level
export const TEST = { perPoint: 6, stat: 0.6, perLevel: 0.6, most: 20, lo: 8, hi: 95 }

// ---- Events. Factor 1 of the effects corresponds to these values
export const MONEY = { base: 7.5, perLevel: 1.1 }          // marks per unit at level lv
export const MATS_WORTH = { base: 5, perLevel: 0.72 }       // trade value of the resources per unit
export const EVENT = { xp: 0.35, done: 0.12, ammo: 0.7 }    // xp: share of a fight per unit · done: for every event experienced · ammo: packs per unit
export const EVENT_WEIGHT = { own: 3, follow: 6, seen: 0.35 }        // the area's own events, consequences of earlier decisions, already experienced ones

// ---- Locations
export const SEARCH = {
    quick: { items: 1, money: 0.6, mats: 0.8 },             // grab quickly
    deep: { items: 2, money: 1, mats: 1.5, risk: 34, perAttr: 3 },      // search everything: risk in percent, less per point of perception above 4
    sturz: 0.14, schnitt: 0.1, gift: 0.12, strahl: 12       // what it costs: share of health points or radiation
}
export const CAMP = { sleep: 0.35, rad: -8, cook: { food: 1, heal: 0.55 }, mend: 16, look: 1 }     // rest place, exactly one choice. look: reveal the path and this many fights with one opponent less
export const HIDEOUT = { base: 46, attr: 6, force: 58, hurt: 0.14 }                 // open a cache: tech, strength
export const PEDLAR = { price: 1.5, friend: 0.86, foe: 1.25, least: 1.15 }        // Moss on the way: price relative to the value
export const PUZZLE = {
    xp: 0.75, clean: 0.4, force: { base: 48, attr: 6, hurt: 0.1 },      // experience, bonus for a clean solution, breaking open with strength
    level: [9, 20],                         // from these levels the next difficulty
    schalter: [{ size: 3, taps: 3 }, { size: 3, taps: 5 }, { size: 4, taps: 5 }],
    schloss: [{ signs: 5 }, { signs: 6 }, { signs: 7 }], tries: 7, length: 4,
    rohre: [{ size: 4, stuck: 0, least: 3, most: 7 }, { size: 4, stuck: 2, least: 6, most: 12 }, { size: 5, stuck: 3, least: 7, most: 16 }],       // least, most: this many turns the shortest path needs
    spare: 2                                // this many moves above the shortest path still count as solved cleanly
}
export const PUZZLE_KINDS = { schalter: 4, schloss: 4, rohre: 4 }
export const GOAL_XP = 0.9                  // arrival at the destination, share of a fight

// ---- Special expeditions
export const SPECIAL = {
    every: 4, days: 2,                      // every fourth day brings an offer that is valid for two days
    from: 3, mast: 1,                       // at the earliest on this day · mast: days longer if the mast transmits for the Lamp orders
    sturm: { field: 5, kinds: { fund: 34, kampf: 26 }, minRar: 2 },       // field: this many squares far you can see in combat · sight on the route map: VISION.sturm
    konvoi: { kinds: { kampf: 44, elite: 14, raetsel: 3 }, money: 2, ammo: 2, minRar: 1 },
    signal: { kinds: { raetsel: 30, ereignis: 22 }, minQ: 3 },
    jagd: { kinds: { elite: 16 }, minRar: 3 }
}

// ---- Loot. items: certain items, more: percent for one more, min: minimum rarity of the first item, money and mats in units (MONEY, MATS_WORTH)
export const LOOT = {
    kampf: { items: 0, more: 78, min: 0, money: 0.7, mats: 0.5, ammo: 48, use: 20 },
    elite: { items: 1, more: 55, min: 1, money: 1.3, mats: 1, ammo: 60, use: 30 },
    boss: { items: 3, more: 40, min: 2, money: 3.4, mats: 3, ammo: 100, use: 60, plan: 45 },
    fund: { items: 0, more: 0, min: 0, money: 0, mats: 0, ammo: 40, use: 34, plan: 4 },
    versteck: { items: 2, more: 20, min: 1, money: 1.4, mats: 1.4, ammo: 40, use: 45, plan: 12, unique: 4 },
    raetsel: { items: 1, more: 15, min: 1, money: 1.2, mats: 1, ammo: 25, use: 30, plan: 16 },
    ziel: { items: 2, more: 40, min: 1, money: 2, mats: 2, ammo: 70, use: 55, plan: 14 },
    group: 3,                               // threat of an ordinary group, money and mats in combat refer to it
    eliteMore: 45, luckMore: 1, spareValue: 6,          // percent more for another item: per elite opponent in ordinary fights, per percent of find luck · most expensive resource through "Excavation"
    famMoney: { mensch: 1.25, tier: 0.45, maschine: 0.6, asche: 0.8 },          // who usually carries something with them
    famMats: { mensch: 0.7, tier: 1.1, maschine: 1.5, asche: 0.8 }
}
export const LOOT_RARITY = {
    weights: [56, 34, 4.3, 1.25, 0.25],     // weight per rarity 0 to 4, for modules grade 1 to 5
    luck: 1.4,                              // find luck in percent acts this strongly per rank
    pity: { 2: [14, 26], 3: [38, 66], 4: [140, 230] },      // bad-luck protection: from the first value of finds without this rarity the chance rises, at the second it is certain
    pityRise: 6                             // shortly before certainty the chance is this many times higher
}
export const LOOT_AIM = { region: 55, own: 22 }     // percent of finds from the focus of the area, matching the weapons carried
export const LOOT_MORE = { ammo: 1.6, use: 1.6, plan: 2.5, fine: 45 }      // what an area has plenty of (loot.more in data/gebiete.mjs): factor on the chance · fine: percent of modules one grade better
export const UNIQUE_AGAIN = 9               // percent with which a boss has its unique item again later
export const NOTE_FIND = { fund: 14, versteck: 34, raetsel: 26, ziel: 30 }         // percent for a note of the area, as long as one is still missing there
export const AMMO_FIND = { lo: 0.45, hi: 1, own: 72 }       // packs of ammunition per find, percent for a type you are currently using up

// supplies found: weights
export const USE_FIND = { ration: 11, binde: 8, tasche: 2, salbe: 5, jod: 4, wachmacher: 3, eisen: 2, adler: 2, zorn: 2, rauch: 3, splitter: 4, brandsatz: 3, stoerdose: 2, koeder: 2, flick: 5 }

// ---- End of an expedition
export const DEFEAT = { hp: 0.3, wear: 14, wearFrom: ["schwer", "unerbittlich"] }   // health on waking, durability of the equipment (Severe and harder)
export const START_HP = 0.2                 // below this nobody lets you leave as long as there is enough stew for a rest. You have at least this much after every return home without defeat, after a short trip (under DAY_STEPS) only without stew for a rest
export const LOG_LINES = 24                 // this many lines the diary of an expedition keeps
export const GOAL_AGAIN = 0.1               // failed puzzle at the contract location: share of health points, then it resets
export const ZONE_REWARD = { splitter: 45 }         // percent for an echo splinter at the end of every depth

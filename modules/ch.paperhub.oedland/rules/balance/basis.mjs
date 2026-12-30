// Numbers for base, crafting, research and trading. Lists with six values apply to levels 0 to 5 of a facility.
// Storage slots are STASH_SLOTS in held.mjs, reputation ranks REP_RANKS in auftrag.mjs, base prices PRICE in gegenstand.mjs.

// ---- Facilities
export const ROOM_MAX = 5
export const ROOM_START = { werkstatt: 1, lager: 1 }
// power: every level from 3 on occupies one unit, the generator supplies them (its own levels cost nothing)
export const POWER_FROM = 3
export const POWER = [0, 2, 5, 10, 16, 24]

export const HOME_HEAL = [25, 40, 55, 70, 80, 90]                   // Medical station: percent of health points after every return. With "Clean seams" 10 are added, never above 100 in total
export const REST_HEAL = [50, 60, 70, 80, 90, 100]                  // resting: percent of health points
export const REST_COST = 2                                          // cans of stew per rest
export const REST_RAD = 15                                          // radiation that wears off while resting
export const HOME_RAD = [6, 15, 24, 34, 46, 60]                     // water treatment: radiation that wears off after every return
export const RELEARN_AT = 3                                         // relearning from this level of the medical station (held.mjs)

// delivery per day, by facility and level
export const DAILY = {
    wasser: { uses: { ration: [0, 1, 2, 3, 4, 5], jod: [0, 0, 0, 1, 1, 2] } },
    gewaechs: { mats: { stoff: [0, 2, 4, 6, 8, 11], chemie: [0, 1, 2, 3, 5, 7] }, uses: { salbe: [0, 0, 1, 1, 2, 2] } },
    generator: { ammo: { zelle: [0, 2, 4, 6, 9, 13] } },
    kranken: { uses: { tasche: [0, 0, 0, 0, 0, 1] } },
    handel: { money: [0, 5, 12, 22, 36, 55] }                       // stall fee of the traders
}
export const DAY_STEPS = 3                                          // whoever covers fewer stages was hardly gone: no delivery, no research. After that the delivery comes in proportion to the way, in full only from the destination

// Workshop
export const MOD_CRAFT_Q = [0, 0, 1, 2, 3, 4]                       // highest grade when crafting
export const MOD_FUSE_Q = [0, 2, 3, 4, 5, 5]                        // highest grade that can come out of combining
export const SHOP_SALVAGE = [0, 0, 4, 8, 12, 16]                    // more resources when dismantling, percent
export const FUSE_N = 3                                             // this many identical modules give a better one
// Forge
export const SMITH_RARITY = [-1, 0, 1, 1, 2, 3]                     // highest rarity when crafting
export const SMITH_LEVEL = [0, 10, 18, 27, 40, 90]                  // crafting and raising are possible up to this level
export const SMITH_REPAIR = [0, 0, 8, 16, 24, 32]                   // cheaper repair, percent
export const REROLL_AT = 4                                          // reroll a bonus
export const REFINE_AT = 5                                          // raise the rarity
export const RAISE_LOOK = 8                                          // this many levels ahead, the forge searches for the first one that changes something
export const REFINE_MAX = 4                                         // at most up to Legendary
// craftable from this level: medicine in the medical station, devices in the workshop
export const MED_AT = { binde: 1, salbe: 1, jod: 2, tasche: 2, wachmacher: 3, eisen: 3, adler: 4, zorn: 4 }
export const TOOL_AT = { flick: 1, rauch: 1, splitter: 2, koeder: 2, brandsatz: 2, stoerdose: 3 }
// Trade station
export const STATION_PRICE = [0, 2, 4, 6, 8, 10]                    // better prices, percent
export const STATION_STOCK = [0, 1, 1, 2, 3, 4]                     // additional goods per trader
export const STATION_PURSE = [0, 10, 20, 35, 50, 75]                // fuller tills, percent
// Research station
export const LAB_CHEAP = [0, 0, 5, 10, 15, 20]                      // cheaper projects, percent
export const LAB_FAST = [0, 0, 0, 0, 1, 1]                          // this many days shorter
export const LAB_MIND = [8, 13]                                     // intelligence from these values on: one day shorter each
// Research: marks and days per row 1 to 5. The resources are listed with the project
export const LAB_COST = [{ money: 60, days: 1 }, { money: 150, days: 2 }, { money: 290, days: 3 }, { money: 700, days: 4 }, { money: 1900, days: 5 }]

// Upgrade: marks, resources, hero level, reputation. Order level 1 to 5. Reputation: [at least, with one of these factions]
// Measured with tools/oedland/simulation.mjs: about two fifths of income go into upgrades, most rooms are at level 3 after about 30 to 45 expeditions, at level 4 after 50 to 75, at level 5 after 75 to 100
const R = (money, mats, level, rep) => ({ money, mats, level: level || 1, rep: rep || null })
const ANY = ["gilde", "ziegel", "lampe", "wacht"]
export const ROOM_COST = {
    werkstatt: [
        R(0, {}), R(150, { schrott: 40, leder: 12 }, 4), R(390, { schrott: 50, stahl: 28, feinteile: 14 }, 11),
        R(1150, { stahl: 40, feinteile: 30, polymer: 20, elektronik: 10 }, 20), R(3000, { feinteile: 40, elektronik: 30, legierung: 10, energiekern: 5 }, 30)
    ],
    schmiede: [
        R(45, { schrott: 22 }, 1), R(180, { schrott: 55, leder: 14 }, 5), R(470, { schrott: 80, stahl: 44, leder: 20 }, 12),
        R(1410, { stahl: 90, feinteile: 24, legierung: 5 }, 22, [100, ["wacht", "lampe"]]), R(3600, { stahl: 110, legierung: 16, energiekern: 6, tonkristall: 2 }, 32)
    ],
    lager: [
        R(0, {}), R(120, { schrott: 36, stoff: 16 }, 3), R(320, { schrott: 60, stahl: 20, stoff: 20 }, 10),
        R(960, { stahl: 60, polymer: 25, feinteile: 8 }, 19), R(2450, { stahl: 90, polymer: 40, legierung: 6 }, 28)
    ],
    kranken: [
        R(55, { stoff: 14, schrott: 8 }, 2), R(150, { stoff: 26, chemie: 12 }, 6), R(380, { stoff: 40, chemie: 30, polymer: 12 }, 13),
        R(1100, { chemie: 60, polymer: 30, elektronik: 14 }, 22), R(2900, { chemie: 90, elektronik: 30, energiekern: 6, legierung: 5 }, 31)
    ],
    handel: [
        R(70, { schrott: 26, stoff: 8 }, 3), R(190, { schrott: 40, leder: 20 }, 7), R(460, { schrott: 60, leder: 40, polymer: 16 }, 14, [100, ANY]),
        R(1280, { leder: 60, polymer: 40, feinteile: 26 }, 23), R(3300, { polymer: 70, elektronik: 36, legierung: 9 }, 33, [350, ANY])
    ],
    forschung: [
        R(80, { schrott: 26, stoff: 10, leder: 6 }, 4), R(190, { schrott: 40, chemie: 14, feinteile: 4 }, 8), R(430, { feinteile: 22, chemie: 24, elektronik: 9 }, 15),
        R(1250, { feinteile: 30, elektronik: 30, polymer: 22 }, 24, [100, ["lampe", "wacht"]]), R(3200, { elektronik: 50, energiekern: 8, legierung: 7, tonkristall: 2 }, 33)
    ],
    wasser: [
        R(50, { schrott: 20, stoff: 6 }, 2), R(135, { schrott: 40, chemie: 8 }, 6), R(340, { schrott: 50, stahl: 24, polymer: 12 }, 12),
        R(990, { stahl: 50, polymer: 32, chemie: 24 }, 21), R(2550, { polymer: 60, elektronik: 22, legierung: 6, energiekern: 4 }, 30)
    ],
    generator: [
        R(130, { schrott: 48, leder: 8 }, 6), R(240, { schrott: 50, stahl: 18, feinteile: 6 }, 10), R(520, { stahl: 40, feinteile: 18, elektronik: 10 }, 16),
        R(1440, { stahl: 60, elektronik: 28, energiekern: 6 }, 24), R(3600, { elektronik: 50, energiekern: 18, legierung: 7 }, 32)
    ],
    gewaechs: [
        R(60, { schrott: 18, stoff: 12 }, 3), R(145, { schrott: 30, stoff: 20, chemie: 6 }, 7), R(350, { schrott: 40, polymer: 18, chemie: 20 }, 13),
        R(1020, { polymer: 40, chemie: 32, stahl: 34 }, 22, [100, ["ziegel", "gilde"]]), R(2650, { polymer: 60, chemie: 50, elektronik: 20, energiekern: 5 }, 31)
    ]
}

// ---- Crafting. Value: trade value in marks at full durability (gegenstand.valueOf)
export const CRAFT = {
    markup: 1.3,            // effort for a new item relative to its value
    modMarkup: 1.25,
    money: 0.3,             // of which in marks, the rest in resources
    raise: 2.2,             // effort of a level relative to the gain in value
    raiseWear: 0.2,         // per previous improvement the next one gets more expensive by this share …
    raiseWearMax: 6,        // … at most this much
    reroll: 0.22,           // rerolling a bonus relative to the value
    refine: 1.25,           // raising the rarity relative to the gain in value
    refineMats: { tonkristall: 2 },         // plus always these resources
    fuse: 0.12,             // fee for combining relative to the value of the result, marks only
    repair: 0.2,            // full repair relative to the value …
    repairRare: [1, 0.8, 0.62, 0.48, 0.38, 0.34],     // … per rarity, otherwise good equipment would become a burden
    discountMax: 40,        // there is never a discount of more than this percent
    repairMax: 60,          // on repair
    floor: 1.04             // safeguard against money machines: effort at least this many times the highest extra proceeds on sale
}
export const SALVAGE = {
    base: 24,               // dismantling: resources in percent of the value
    max: 40,                // at most with all bonuses
    crystalFrom: 20         // legendary and unique items from this level contain a clay crystal (it counts towards the maximum value)
}
// resources per construction type: shares of the value, for levels from MIX_FROM
export const MIX_FROM = [1, 7, 14, 22, 33]
export const MIX = {
    schuss: [{ schrott: 5, leder: 1 }, { schrott: 2, stahl: 4, feinteile: 2 }, { stahl: 4, feinteile: 3, polymer: 1 }, { stahl: 3, feinteile: 3, legierung: 3, polymer: 1 }, { legierung: 4, feinteile: 2, stahl: 2, tonkristall: 1.5, echosplitter: 0.5 }],
    klinge: [{ schrott: 4, leder: 1 }, { stahl: 5, leder: 2, schrott: 1 }, { stahl: 6, leder: 2 }, { stahl: 5, legierung: 3, leder: 1 }, { legierung: 5, stahl: 3, tonkristall: 1.5, echosplitter: 0.5 }],
    strom: [{ schrott: 3, chemie: 2 }, { chemie: 2, feinteile: 3, elektronik: 2 }, { elektronik: 5, feinteile: 2, energiekern: 2 }, { elektronik: 4, energiekern: 4, legierung: 1 }, { energiekern: 4, elektronik: 3, tonkristall: 2, echosplitter: 1 }],
    bastel: [{ schrott: 5, stoff: 1 }, { schrott: 5, leder: 2, feinteile: 1 }, { schrott: 3, stahl: 4, feinteile: 2 }, { stahl: 4, feinteile: 4, energiekern: 1 }, { stahl: 3, feinteile: 3, energiekern: 2, tonkristall: 1, echosplitter: 0.5 }],
    stoff: [{ stoff: 5, leder: 2 }, { stoff: 3, leder: 4 }, { stoff: 2, leder: 4, polymer: 3 }, { leder: 3, polymer: 5, legierung: 1 }, { polymer: 5, legierung: 3, tonkristall: 1.5, echosplitter: 0.5 }],
    leder: [{ leder: 5, stoff: 1 }, { leder: 5, schrott: 1, stahl: 1 }, { leder: 5, stahl: 2, feinteile: 1 }, { leder: 4, stahl: 2, legierung: 2 }, { leder: 3, legierung: 4, tonkristall: 1.5, echosplitter: 0.5 }],
    platte: [{ schrott: 5, leder: 1 }, { stahl: 5, leder: 1 }, { stahl: 6, polymer: 1 }, { stahl: 5, legierung: 3 }, { legierung: 5, stahl: 3, tonkristall: 1.5, echosplitter: 0.5 }],
    gummi: [{ stoff: 3, chemie: 2 }, { chemie: 3, polymer: 3, stoff: 2 }, { polymer: 5, chemie: 3 }, { polymer: 5, chemie: 2, legierung: 2 }, { polymer: 4, legierung: 3, tonkristall: 1.5, echosplitter: 0.5 }],
    klein: [{ schrott: 3, leder: 2 }, { feinteile: 4, leder: 2 }, { feinteile: 4, elektronik: 3 }, { feinteile: 3, elektronik: 3, legierung: 2 }, { elektronik: 3, legierung: 3, tonkristall: 2, echosplitter: 1 }]
}
export const MOD_TIER = 5                   // per grade above 1, a module counts this many levels higher for resources
// ammunition from the cartridge press: quantity per run, marks and resources
export const AMMO_CRAFT = {
    kurz: { n: 20, money: 1, mats: { schrott: 9, chemie: 2 } }, schrot: { n: 10, money: 1, mats: { schrott: 10, chemie: 2 } }, bolzen: { n: 16, money: 1, mats: { schrott: 13 } },
    lang: { n: 12, money: 1, mats: { schrott: 6, stahl: 2, chemie: 2 } }, zelle: { n: 10, money: 1, mats: { chemie: 3, elektronik: 1, feinteile: 1 } }
}
export const AMMO_WORTH = 0.6      // trade value per round relative to the figure in data/waffen.mjs
// consumables: marks and resources per unit
export const USE_CRAFT = {
    binde: { money: 1, mats: { stoff: 4, chemie: 1 } }, salbe: { money: 2, mats: { stoff: 4, chemie: 3 } }, jod: { money: 2, mats: { chemie: 5 } },
    tasche: { money: 4, mats: { stoff: 6, chemie: 4, leder: 3 } }, wachmacher: { money: 4, mats: { chemie: 7 } },
    eisen: { money: 4, mats: { chemie: 5, stahl: 3 } }, adler: { money: 4, mats: { chemie: 6, feinteile: 1 } }, zorn: { money: 4, mats: { chemie: 8 } },
    rauch: { money: 3, mats: { schrott: 5, chemie: 4 } }, splitter: { money: 3, mats: { schrott: 12, chemie: 3 } }, brandsatz: { money: 3, mats: { stoff: 4, chemie: 5 } },
    stoerdose: { money: 5, mats: { feinteile: 2, elektronik: 3 } }, koeder: { money: 2, mats: { leder: 6, chemie: 1 } }, flick: { money: 3, mats: { schrott: 9, leder: 4 } }
}
export const CRAFT_BATCH = 20      // at most this many runs at once

// ---- Trading. All prices relative to the value
export const TRADE = {
    buyMin: 1.15,           // purchase price never below that …
    everydayMin: 0.88,      // … for everyday goods here, otherwise good prices there would have no effect. Always far above sellMax
    sellMax: 0.55,          // sale price never above that
    everyday: 0.76,         // ammunition, resources and supplies are this much cheaper to buy than equipment
    liked: 12,              // surcharge in percent when someone buys goods to their taste from you
    rankPrice: [0, 0, 4, 8, 12, 16],        // better prices in percent per standing, 0 Enemies to 5 Collective
    rankStock: [0, 0, 1, 1, 2, 3],          // additional goods per standing
    exclusive: 4,           // exclusive goods from "Trusted" on
    purse: 70,              // till at level 1 …
    purseLv: 12,            // … and increase per level
    back: 6,                // this many sold items can be bought back
    levels: [-2, 1],        // level of the goods relative to the hero level
    bundle: 1.4,            // Moss' tied bundles relative to the average value of their contents
    unique: 4,              // percent probability per visit that Oda has "The clock that goes" with her
    favour: [-6, 4],        // price in percent if you annoyed or helped someone (flag from events)
    goodsGrow: 0.03,        // quantities of ammunition and resources grow by this share per level
    plan: 45,               // base value of a blueprint …
    planLv: 13              // … and increase per level of the blueprint
}
// From level 40, goods and forge follow the deepest grey area: base level + this much per depth
export const ZONE_GEAR = { base: 36, per: 2 }
// trader: buy and sell relative to the value before all bonuses · purse: factor on the till · every: the same goods stay for this many days
// station: from this level of the trade station the stall is always manned · rare: before that only every nth visit
export const TRADER_RATE = {
    oda: { buy: 1.9, sell: 0.25, purse: 1.5, every: 2, station: 0, rare: 1 },
    jarek: { buy: 1.8, sell: 0.24, purse: 0.9, every: 2, station: 1, rare: 3 },
    ilke: { buy: 1.75, sell: 0.23, purse: 0.8, every: 2, station: 2, rare: 3 },
    brack: { buy: 1.85, sell: 0.25, purse: 1.3, every: 3, station: 3, rare: 3 },
    fenna: { buy: 1.85, sell: 0.24, purse: 1.1, every: 3, station: 4, rare: 3 },
    moos: { buy: 1.7, sell: 0.27, purse: 0.8, every: 2, station: 9, rare: 2 },
    stille: { buy: 2.6, sell: 0.29, purse: 4, every: 3, station: 9, rare: 2 }
}
// traders without a faction count the turnover in marks: from here on rank 0 to 5
export const CUSTOM = [0, 0, 250, 1200, 4000, 12000]
export const STILLE_FROM = 20      // from this hero level at the latest, The silence finds you by itself

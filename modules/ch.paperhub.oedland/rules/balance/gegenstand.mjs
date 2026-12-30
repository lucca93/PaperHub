// Numbers for weapons, modules, clothing and accessories. Used by gegenstand.mjs, kampf.mjs, beute.mjs, handwerk.mjs and the help.
// TRAIT, MOD_FX, LEGEND and UNIQUE belong here and are in no other balance file.

// ---- Effect in combat

// Special features of the weapons (texts: data/waffen.mjs TRAITS).
// What is under "stats" is already factored into penetration, condition chances and versus by weaponStats(). Combat must not count it again.
// Combat carries out everything else.
export const TRAIT = {
    flink: { swap: 0 },                                 // cost of switching to this weapon
    stoss: { push: 1 },                                 // squares back
    geduld: { acc: 10, dmg: 15 },                       // only without movement in this round
    faecher: { part: 0.5 },                             // share of damage on the two squares next to the target
    schwer: { ap: 1 },                                  // surcharge on the first movement per round
    durch: { stats: { pierce: 50 } },
    kette: { radius: 2, part: 0.5 },
    brand: { stats: { brand: 35 } },
    frost: { stats: { frostc: 40 } },
    ruest: { armor: 12, max: 4 },                       // per hit −12 % armour of the target, at most four times
    blut: { stats: { blut: 25 } },
    betaeub: { chance: 30, ap: 2 },                     // target loses this many AP in its next round
    schock: { stats: { schockc: 15, dmg_masch: 25 } },
    leise: {},
    lache: { turns: 2 },                                // the target's square burns for this many rounds
    ton: { acc: 0.8, crit: 0.6 },                       // always hits, never critical. Precision and critical chance from bonuses become damage percent at this share
    fessel: { turns: 1 },
    sog: { pull: 2 },
    sprung: { radius: 3 },                              // without another target, all fragments hit the same one
    zeit: { ap: 2 }
}

// Abilities of the modules (texts: data/module.mjs MOD_FX). weaponStats().fx delivers them fully calculated: { id, q, …numbers }.
// grow: these numbers grow with the grade (MOD_QUALITY.plus) and with tech, shrink: these get smaller with the grade. chance in percent.
export const MOD_FX = {
    markiert: { chance: 20, grow: ["chance"] },
    nachfuehren: { acc: 8, max: 3, grow: ["acc"] },     // precision per further attack on the same target in the same round
    schnellerste: { ap: 1 },
    leise: {},
    gabel: { chance: 30, part: 0.5, grow: ["chance"] },
    dornen: { part: 0.2, grow: ["part"] },              // share of the average weapon damage back to the attacker
    aufgelegt: { acc: 7, grow: ["acc"] },
    sonnig: { cells: 1 },
    rueckschlag: { part: 0.2, shrink: ["part"] },       // share of the average weapon damage against you on a miss
    blenden: { chance: 20, near: 2, turns: 1, grow: ["chance"] },
    bajonett: { part: 0.1, grow: ["part"] },           // additional share of the average weapon damage on the neighbouring square
    stoeren: { chance: 30, ap: 2, grow: ["chance"] },
    werfer: { part: 0.55, radius: 1, ap: 3, uses: 1, grow: ["part"] },     // share of a whole attack, in full on all in the radius
    echo: { chance: 8, part: 0.5, grow: ["chance"] }
}

// Legendary traits (texts: data/besonderes.mjs LEGENDS). dmg in percent, part and hp as a share
export const LEGEND = {
    nachhall: { radius: 2, part: 0.5 },
    ernte: { part: 0.5 },                               // share of the magazine
    letzte: { dmg: 60 },
    erste: {},
    henker: { below: 0.3, dmg: 40 },                    // below this share of health points
    wut: { dmg: 50 },                                   // at almost no health, proportional in between
    feder: { ap: 1, max: 2 },
    kettenglied: { dmg: 8, max: 5 },
    zweithaut: { part: 0.25 },                          // this much damage gets through
    standfest: { armorp: 25 },
    phoenix: { hp: 0.25 },
    echo: { part: 0.25 },
    wanderer: { hp: 0.04 },                             // per leg between two locations
    goldzahn: { money: 50 },                            // percent more marks
    ruhepuls: { ausw: 4, max: 4 },                      // evasion per remaining AP, at most this many AP count
    zweitschlag: { wait: 1 }
}

// traits of the unique items (key: fx in data/besonderes.mjs UNIQUES)
export const UNIQUE = {
    sechste: { every: 6 },
    heimweh: { dmg: 3, max: 24 },                       // per stage covered
    schaffner: { push: 2 },
    salz: { dmg: 50 },
    feierabend: {},
    choral: { dmg: 6, max: 5 },
    befehl: { shots: 2 },
    mittag: { radius: 1 },
    winter: {},
    schleife: { uses: 1 },
    naht: { hp: 0.1 },
    laden: { uses: 1 },
    grundstein: { turns: 1 },
    licht: { turns: 1 },
    appell: { dmg: 7, max: 4 },                         // per further opponent on the field
    kolonne: { dmg: 20 },
    uhrwerk: { every: 3, ap: 2 },
    schluessel: {},
    tuer: { part: 0.5 },
    nadelherz: { every: 3, radius: 2, part: 0.5 }
}

// ---- Calculation of a weapon

// at 0 durability: factor on damage and precision, on armour
export const BROKEN = { weapon: 0.6, armor: 0.4 }
export const RANGE_OVER = 3                     // precision per square of range that would go beyond the field size
// Limits of the final values. Precision above 97 still helps against cover and distance, so the cap is higher than the best hit chance.
export const WEAPON_CAP = { acc: 120, crit: 75, critd: 250, pierce: 85, pierceLo: -40, covpen: 38, sparen: 60, lebens: 20, chance: 75, near: 60, wearLo: 0.2, dmgLo: -70, kgLo: 0.1, durLo: 10 }
export const MOD_TECH = 1                               // percent stronger advantages of modules per point of tech above 4 (key "modul" in the hero values)
// The fewer slots a weapon type has, the more it gets out of each module. Factor on advantages, in addition to the grade.
export const MOD_CLASS = { pistole: 1.1, gewehr: 1, flinte: 1, auto: 1, energie: 1, nah: 2, improv: 1.35, exper: 1.35 }
export const SPRING_AP = 5                              // modules that make attacks cheaper require at least this many AP per attack
export const GEAR_STAT_GROW = 0.01                      // increase of fixed values of clothing and accessories per level

// ---- Comparison numbers perAp and powerOf

// assumptions about an ordinary opponent and an ordinary fight
export const EXPECT = {
    evade: 5,                                           // evasion of the target
    coverHalf: 22,                                      // reduction by half cover
    coverShare: 0.45,                                   // this often the target is in cover
    armor: 0.25,                                        // armour relative to the half value, 0.25 absorbs a fifth
    hitLo: 5, hitHi: 97,                                // limits of the hit chance
    perField: 6,                                        // reduction per square beyond the ideal distance
    still: 0.5,                                         // share of rounds without movement
    turnAp: 8, fightAp: 28,                             // action points per round, those used for attacks per fight
    dot: { brand: 0.7, blut: 0.55, gift: 0.7 },         // total damage of a condition as a share of the hit that triggers it (balance/kampf.mjs FADE)
    mark: { acc: 15, crit: 10 }
}
// benefit besides pure damage, as a factor in powerOf
export const WORTH = {
    best: 0.03, bestAt: 4, bestMax: 7, range: 0.02, rangeAt: 5, rangeMax: 8,       // per square of ideal distance and range above the reference value
    near: 0.0025,                                       // per percentage point of precision at short distance, if the weapon reaches further
    second: 0.35,                                       // this often a second target is suitably placed
    ammo: 0.05,                                         // reduction per unit of ammunition and action point
    cadence: [0, 1.08, 1.05, 1, 0.97, 0.95, 0.9, 0.85, 0.82],      // how well the AP per attack can be divided into rounds of 5 to 11 AP
    dtype: { wucht: 0.01, energie: 0.05, feuer: 0.03, gift: -0.08 },               // weaknesses and protection of the opponent families on average
    kg: 0.006,                                          // per kilogram
    wear: 0.04,                                         // at double wear
    durAt: 90, dur: 0.0004,                             // per point of durability above the reference value
    lebens: 0.02, frost: 0.0025, schock: 0.003, versus: 0.0033,
    trait: { flink: 0.03, stoss: 0.05, schwer: -0.06, ruest: 0.07, betaeub: 0.08, leise: 0.04, lache: 0.22, fessel: 0.14, sog: 0.05, zeit: 0.08, ton: 0.02 },
    fx: { leise: 0.03, blenden: 0.0025, stoeren: 0.0012, dornen: 0.15, rueckschlag: -0.35 },
    leg: 0.12, uq: 0.18
}
// Situations in which the workshop shows a weapon. dist: squares beyond the ideal distance or "nah", foe: opponent family
export const SITUATIONS = [
    { id: "ideal", name: "Ideale Entfernung, freies Ziel", dist: 0, cover: 0 },
    { id: "nah", name: "Ziel auf Tuchfühlung", dist: "nah", cover: 0 },
    { id: "fern", name: "Zwei Felder zu weit", dist: 2, cover: 0 },
    { id: "deckung", name: "Ziel hinter voller Deckung", dist: 0, cover: 38 },
    { id: "panzer", name: "Schwer gepanzertes Ziel", dist: 0, cover: 0, armor: 1 },
    { id: "gruppe", name: "Zwei Gegner nebeneinander", dist: 0, cover: 0, second: 1 },
    { id: "lauf", name: "Nach einem Schritt", dist: 0, cover: 0, still: 0 },
    { id: "lang", name: "Langes Gefecht, oft nachladen", dist: 0, cover: 0, reload: 2 },
    { id: "kurz", name: "Erster Angriff aus der Ruhe", dist: 0, cover: 0, reload: 0, still: 1, first: true }
]

// Weight per unit of a value, roughly in percent of combat strength. Basis of powerOf for modules, clothing and accessories.
export const STAT_WEIGHT = {
    dmg: 1, acc: 1, crit: 0.55, critd: 0.12, ap: -20, range: 4, near: 0.3, covpen: 0.45, pierce: 0.35, mag: 0.12, reload: -6, kg: -1.4, dur: 0.12, wear: -0.1,
    sparen: 0.2, lebens: 2.2, brand: 0.4, blut: 0.35, giftc: 0.4, schockc: 0.35, frostc: 0.3, dmg_tier: 0.33, dmg_mensch: 0.33, dmg_masch: 0.33,
    dmg_pistole: 0.4, dmg_gewehr: 0.4, dmg_flinte: 0.4, dmg_auto: 0.4, dmg_energie: 0.4, dmg_nah: 0.4, dmg_improv: 0.4, dmg_exper: 0.4, dmg_blast: 0.3, dmg_geraet: 0.3,
    hpp: 1.2, armorp: 0.8, apmax: 14, apstart: 6, tempo: 8, ausw: 1.4, trag: 0.5, heil: 0.35, schleich: 0.45, sicht: 0.45, reloadc: 0.3,
    res_wucht: 0.5, res_energie: 0.3, res_feuer: 0.3, res_gift: 0.3, res_strahl: 0.3, xp: 0.9, fund: 0.6, handel: 1.6, rep: 0.3, zerlegen: 0.3
}
// Fixed armour and fixed health points count with diminishing gain: factor × ln(1 + value / half)
export const STAT_CURVE = { armor: { times: 60, half: 30 }, hp: { times: 45, half: 60 } }
// Weight of the module abilities at grade 2, grows with the grade. rueckschlag is a disadvantage and shrinks.
export const FX_WEIGHT = { markiert: 5, nachfuehren: 5, schnellerste: 3.5, leise: 4, gabel: 5, dornen: 4, aufgelegt: 4.5, sonnig: 5, rueckschlag: -4, blenden: 6, bajonett: 5, stoeren: 6, werfer: 11, echo: 6 }

// ---- Trade value in marks

export const PRICE = {
    weapon: 22, mod: 16, gear: 14, from: 0.03,          // base value at level 1, surcharge per area level from which the item occurs
    perLevel: 0.14,                                     // increase per level of the item
    cls: { improv: 0.65, exper: 1.6, energie: 1.2, nah: 0.85 },
    slot: { helm: 1, koerper: 1.4, hose: 1, hand: 0.7, schuh: 0.8, ruck: 1.1, zub: 1.3 },
    worn: 0.45                                          // share of the value that depends on durability
}

// ---- Random finds (rollItem). beute.mjs controls via lv, luck, minRar and maxRar.

export const ITEM_ROLL = {
    kinds: { w: 30, m: 34, g: 36 },
    rarity: [57, 30, 9.4, 3.1, 0.9, 0.2],               // weight per rarity at luck 0. Unique items only if maxRar 5 allows it
    rarityFrom: [1, 1, 2, 5, 15, 6],                    // below this the rarity only comes on explicit request (minRar)
    luck: 0.6,                                          // percent of luck act this strongly per rarity rank
    fresh: 14,                                          // the larger, the longer old base forms remain common
    withMod: 16,                                        // percent of found weapons already carry a module
    levelLo: -2, levelHi: 1,                            // level of the find around the area level
    durLo: 0.55                                         // finds are used: durability between this share and full
}
// Numbers of combat. Damage, health and armour of the opponents apply to level 1 and grow according to GROW in grund.mjs.

export const FIELD = 9                      // side length of the field

// ---- Action points
export const COST = {
    step: 1, rough: 2,                      // per square, per square in mud or bush
    tear: 3,                                // surcharge for the first step when you are bound
    duck: 1, swap: 1, flee: 3,
    surprised: 3                            // this many action points are missing in the first round of an ambush
}

// ---- Hit chance in percentage points
export const HIT = {
    lo: 5, hi: 97,                          // limits of every chance, unless something always hits according to its text
    perField: 6,                            // reduction per square beyond the ideal distance
    half: 22, full: 38,                     // half and full cover
    duck: 1.5, duckOpen: 10,                // crouched: factor on cover, fixed reduction without cover
    smoke: 20, bush: 12,                    // smoke on the line of fire, target in the bush
    blind: 25, mark: 15, markCrit: 10,
    hidden: 15, hiddenCrit: 25,             // attack from hiding
    object: 95,                             // on barrels and gas bottles
    crowd: 6                                // every ally next to the target makes melee easier (only opponents with pack)
}

// ---- Damage
export const HURT = {
    least: 1,                               // every hit does at least this much
    hidden: 1.25,                           // from hiding
    eisen: 0.72, zorn: 1.25, zornEvade: 8,  // iron potion, kettle brew
    adlerHit: 14, adlerCrit: 12,            // eagle drops
    resMax: 75,                             // protection of one kind at most
    fists: 5                                // damage without a melee weapon
}
// Weaknesses and strengths of the families in percent protection. Negative means vulnerable.
export const FAMILY = {
    tier: { feuer: -30 }, mensch: {}, maschine: { energie: -30, gift: 60 }, asche: { feuer: 35, wucht: -8 }
}

// ---- Conditions. Bleeding, fire and poison carry the damage of the next round as a number and then fade.
export const FADE = {
    blut: { part: 0.28, keep: 0.55 }, brand: { part: 0.25, keep: 0.68 }, gift: { part: 0.15, keep: 0.82 },   // part: share of an average hit
    end: 0.02,                              // below this share of health points it stops
    cap: 0.16, capBoss: 0.035               // a condition never costs more than this share of health points per round
}
export const SHOCK_AP = 2                   // action points that a shock costs
export const TURNS = { frost: 2, blind: 1, mark: 2, schock: 1, fessel: 1 }     // duration in rounds, unless stated otherwise

// ---- Squares
export const ZONE = {
    feuer: 0.045, gift: 0.035, strahlung: 0.04,         // damage as a share of health points on entering and at the start of a round
    boss: 0.35,                             // bosses only take this part of it
    rad: 3,                                 // radiation per contact with an irradiated square
    fireTurns: 3, gasTurns: 3, smokeTurns: 3, bushTurns: 4, trailTurns: 2      // new squares remain this long, trail: ember trail
}
// health of the obstacles (share of the vitality of an opponent of that level) and their explosions
export const OBJECT = {
    hp: { fass: 6, gasflasche: 4, kiste: 26, sandsack: 40, stamm: 40, fels: 90, maschine: 60 },
    blast: { fass: { dmg: 17, radius: 1, dtype: "feuer" }, gasflasche: { dmg: 13, radius: 1, dtype: "wucht" } }
}

// ---- Escort: every second opponent wants to loot instead of fight and needs ap action points for it.
// What has to be protected survives this many grabs: looters × rounds × part, at least least. Set so that running away loses and whoever fights almost always wins
export const WARD = { part: 0.8, least: 4, ap: 2 }

// ---- Hiding
export const STEALTH = {
    startAt: 14, perPoint: 2.4, most: 90,   // chance to start hidden: (stealth − startAt) × perPoint
    spot: 74, perField: 13, perStealth: 0.8, cover: 14, least: 3, mostSpot: 95, sight: 6,   // being discovered, per opponent and round
    turns: 3                                // "Disappearance" lasts this long at most
}

// ---- Escalation: no fight lasts forever
export const RAGE = {
    warn: 9, from: 11,                      // note and start
    dmg: 0.22,                              // opponents get this much stronger per further round
    tone: 15, toneHurt: 0.05,               // from this round the tone costs health points, a share more per round
    boss: 4                                 // against bosses everything comes this many rounds later
}

// ---- Wear in points of durability
export const WEAR = { attack: 0.55, extra: 1.5, hit: 0.4 }     // per attack, additionally when overloading, per hit taken and piece of clothing

// ---- Explosives and devices of the player character. Base damage at level 1, grows like weapons.
export const BLAST = { base: 13, range: 5, edge: 0.6, spread: 0.15, lure: 5 }       // edge: share next to the centre, lure: this far the bait can be smelled
export const DEVICE = {
    turret: { hp: 0.8, dmg: 14, acc: 82, range: 7, best: 4, shots: 2, apMax: 4, ap: 4, armor: 12, turns: 6 },
    mercenary: { hp: 0.75, dmg: 11, acc: 76, range: 6, best: 4, shots: 1, apMax: 7, ap: 4, armor: 14, turns: 4, price: 26, priceLevel: 7 },
    bribe: { price: 18, priceLevel: 6, elite: 2 }              // marks for bribing, times the threat of the opponent
}

// Special features of the weapons (TRAIT), module abilities (MOD_FX), legendary (LEGEND) and unique (UNIQUE) are in balance/gegenstand.mjs.
// ---- Five-piece effects of the sets (data/ausruestung.mjs SET_FX)
export const SET_FX = { windlauf: 2, abkling: 0.5, bollwerk: 0.75, raserei: 2 }

// ---- Active abilities. ap: fixed price, plus: surcharge on the price of the held weapon
// wait: rounds until the next use · uses: at most this often per fight
export const ABILITY = {
    gezielt: { plus: 1, wait: 2, acc: 25, crit: 20, dmg: 1.3, cover: 0.5 },
    dauerfeuer: { plus: 2, wait: 3, times: 2, acc: -10 },
    bereit: { plus: 0, wait: 2, acc: -8, shots: 1 },
    wuchtschlag: { plus: 1, wait: 2, dmg: 1.6, push: 1 },
    rundum: { plus: 1, wait: 2, dmg: 0.9 },
    ansturm: { plus: 1, wait: 3, reach: 5, dmg: 1.2, acc: 10 },
    zaehne: { ap: 2, wait: 4, heal: 0.1, turns: 2 },
    faehrte: { ap: 1, wait: 2, turns: 3 },
    geschuetz: { ap: 4, uses: 1, range: 2 },
    mine: { ap: 2, uses: 2, wait: 1, range: 3, blast: 1.7, radius: 1 },
    stoerimpuls: { ap: 3, wait: 3, range: 5, radius: 1, blast: 0.8, stun: 60 },
    ueberladen: { ap: 1, wait: 3, dmg: 1.55, shock: 60 },
    notverband: { ap: 3, uses: 2, wait: 2, heal: 0.24 },
    stimulans: { ap: 0, wait: 4, gain: 4, debt: 2 },
    bestechen: { ap: 3, uses: 1, range: 6 },
    anheuern: { ap: 3, uses: 1 },
    verschwinden: { ap: 2, wait: 3 },
    rauchwand: { ap: 2, wait: 4, range: 4, turns: 3 },
    kehlschnitt: { plus: 1, wait: 1, dmg: 2.6, boss: 1.6 },
    werfer: { ap: 3, uses: 1 }
}

// ---- Opponents
export const FOE = {
    // Health and damage of all opponents in addition to GROW: at level 1 the player character wears borrowed stuff, soon after suitable finds with modules and talents
    // Set with tools/oedland/simulation.mjs over whole playthroughs on "Normal": four styles, 90 to 95 expeditions each
    curve: [{ lv: 1, hp: 1, dmg: 1.05 }, { lv: 6, hp: 1.25, dmg: 2.2 }, { lv: 10, hp: 1.5, dmg: 3.5 }, { lv: 15, hp: 1.7, dmg: 4.5 }, { lv: 20, hp: 1.85, dmg: 5.5 }, { lv: 30, hp: 2.3, dmg: 7 }, { lv: 40, hp: 2.8, dmg: 8.2 }, { lv: 50, hp: 3.7, dmg: 11.5 }, { lv: 60, hp: 4.8, dmg: 15.5 }, { lv: 80, hp: 7.5, dmg: 26 }],
    boss: { hp: 1, dmg: 1.2, from: 15, grow: 0.007, hold: 0.5 },    // Bosses, additionally. grow: increase on both per level above from · hold: share of the last phase that at least remains in the round it begins
    accLevel: 0.25, accMost: 9,             // precision rises slightly with the level
    net: 14, back: 1.25, rush: 1.5, rushBelow: 0.4,      // camouflage net (evasion while standing still), open side, frenzy below this share of health
    swarm: 0.45, swarmArea: 2,              // swarm: remaining share of damage at almost no health, factor against it for explosions
    healBelow: 0.75, bossHeal: 0.35, roots: 0.03,        // when healing starts, share of healing for bosses, roots per round
    shield: { from: 3, part: 0.6 },         // shield: from this distance only this part gets through
    mirrorMost: 0.05,                       // reflected damage costs at most this share of your health points
    calls: 3, callsBoss: 5, crowd: 7,       // this often someone calls for help, this many opponents are on the field at most
    marks: 2, escape: 5,                    // at most this many big attacks at once, a free square is always within this many action points
    eager: 75,                              // percent with which a ready special attack is also chosen
    log: 8,                                 // the fight remembers this many messages
    crit: 6, critd: 50,
    spread: 0.18,
    elite: { hp: 1.3, dmg: 1.1 },           // every elite trait is added
    summoned: 0.7,                          // health of summoned opponents
    aid: 0.75,                              // this much of their damage opponents preferably direct against turrets and mercenaries (target choice only)
    bossStatus: 0.5                         // conditions last half as long on bosses, shock costs them one point less
}
// How opponents rate squares, in percentage points of damage: reduction per square off the ideal distance, per step, per square below the minimum distance, for dangerous squares. cover: bonus per level of cover
export const PLACE = { off: 0.7, step: 0.5, close: 6, cover: 8, harm: 15 }
// behaviour: pref ideal distance · care weight of own cover · keep keeps its distance · flank seeks the open side
export const ROLE = {
    stuermer: { pref: 1, care: 0.1 }, rudel: { pref: 1, care: 0.1, flank: 3 }, flanke: { pref: 1, care: 0.2, flank: 6 }, brocken: { pref: 1, care: 0 },
    schuetze: { pref: 4, care: 0.9, keep: 3 }, scharf: { pref: 6, care: 1, keep: 4 }, werfer: { pref: 4, care: 0.8, keep: 3 },
    helfer: { pref: 5, care: 1, keep: 4 }, rufer: { pref: 4, care: 0.7, keep: 3 }, sprenger: { pref: 1, care: 0 }, waechter: { pref: 4, care: 0.3 }, schwarm: { pref: 1, care: 0 }
}
// elite traits (data/gegner.mjs ELITES)
export const ELITE = {
    gepanzert: 1.7, rasend: { ap: 1, dmg: 1.12 }, zaeh: 1.4, nachwachsend: 0.06, giftig: 45, glut: 40, glutRes: 60, geladen: 40, gepanzertPlus: 8, huschend: 12,
    spiegelnd: 0.2, anfuehrend: 1.18, verhuellt: 0.5, splitternd: { dmg: 11, radius: 1 }, ladung: { dmg: 9.5, radius: 1, chance: 60 }
}
// Composition of a group: sum of the threat (data/gegner.mjs threat) for an ordinary fight
// slack: this close below it counts as full · over: a single opponent may exceed it by this much
// wave: round in which the second wave comes during a conquest
export const GROUP = { wave: 3, easy: 2.2, normal: 3, hard: 3.8, most: 5, perLevel: 0.02, slack: 0.4, over: 0.5 }

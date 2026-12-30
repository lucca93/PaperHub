// Basic numbers that all others depend on. Specialist numbers are in the neighbouring files, balance.mjs bundles them.

export const LEVEL_CAP = 40                 // after that you collect mastery instead of levels
export const LV_MAX = 90                    // highest level of opponents and items (grey area)

// Growth per level, linear. This way good equipment stays usable for a few levels.
export const GROW = { weapon: 0.12, armor: 0.10, enemyHp: 0.155, enemyDmg: 0.13, enemyArmor: 0.10, heal: 0.12 }
export const grow = (rate, lv) => 1 + rate * (Math.max(1, lv) - 1)

// armour: share of the damage absorbed against an attacker of level lv
export const ARMOR = { base: 30, perLevel: 9, max: 0.7 }
export const reduction = (armor, lv) => armor <= 0 ? 0 : Math.min(ARMOR.max, armor / (armor + ARMOR.base + ARMOR.perLevel * lv))

// Rarity 0–5: factor on damage or armour, the number of bonuses is in data/besonderes.mjs, value is the trade factor
export const RARITY = { power: [1, 1.06, 1.12, 1.19, 1.27, 1.3], value: [1, 1.7, 3.2, 6.5, 14, 24] }
// grade of a module 1–5: factor on the advantages, trade factor and displayed rarity
export const MOD_QUALITY = { plus: [0.7, 1, 1.35, 1.75, 2.2], value: [0.6, 1, 2.2, 5, 11], rarity: [0, 1, 2, 3, 4] }
// these values grow neither with the grade nor with the level
export const FIXED = ["range", "ap", "reload", "tempo", "apmax", "apstart"]

// Attributes: 1 to 8 at creation, at most 16 later. Effect per point above or below 4.
export const ATTR = { start: 4, points: 8, lo: 2, hiStart: 8, hi: 16, everyLevels: 3 }
export const ATTR_FX = {
    st: { dmg_nah: 3.5, trag: 3, dmg_flinte: 1.5 },
    au: { hpp: 5, res_gift: 2, res_strahl: 2 },
    wa: { acc: 1.5, sicht: 4 },                         // plus +1 range at 9 and 14
    be: { ausw: 1, schleich: 3 },                       // plus +1 action point at 6, 10 and 14
    in: { xp: 3, heil: 3, dmg_energie: 1.5 },
    te: { rep: 3, dmg_geraet: 5, dmg_improv: 3.5, dmg_exper: 2.5, dmg_energie: 3, zerlegen: 3 },
    gl: { crit: 1, fund: 3, handel: 0.7 }
}
export const ATTR_STEPS = { wa: { stat: "range", at: [9, 14] }, be: { stat: "apmax", at: [6, 10, 14] } }

export const HERO = {
    hp: 62, hpLevel: 8.2,                   // health points at level 1 and increase per level, then percentages
    ap: 8, moveAp: 1, carry: 26, evade: 4, critFloor: 2,
    startMoney: 60
}
// difficulty: factors on opponents and loot. lose: share of the expedition loot lost on a defeat
export const DIFFICULTY = [
    { id: "leicht", name: "Leicht", text: "Für die Geschichte. Gegner: 20 % weniger Leben, 30 % weniger Schaden. Eine Niederlage kostet ein Drittel der Beute.", hp: 0.8, dmg: 0.7, loot: 1, xp: 1, lose: 0.35, wear: 0.7, last: false },
    { id: "normal", name: "Normal", text: "So ist WASTELAND gedacht. Eine Niederlage kostet die ganze Beute der Expedition.", hp: 1, dmg: 1, loot: 1, xp: 1, lose: 1, wear: 1, last: false },
    { id: "schwer", name: "Schwer", text: "Gegner: 20 % mehr Leben, 25 % mehr Schaden. Bessere Beute. Eine Niederlage beschädigt auch die Ausrüstung.", hp: 1.2, dmg: 1.25, loot: 1.15, xp: 1.1, lose: 1, wear: 1.3, last: false },
    { id: "unerbittlich", name: "Unerbittlich", text: "Wie Schwer, aber du hast nur ein Leben. Keine eigenen Spielstände.", hp: 1.2, dmg: 1.25, loot: 1.3, xp: 1.2, lose: 1, wear: 1.3, last: true }
]

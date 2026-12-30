// Numbers for the player character and their luggage: experience, talents, mastery, origin, radiation, load, belt.
// Used by held.mjs, inventar.mjs, data/talente.mjs and data/herkunft.mjs.

// ---- Experience
// An ordinary fight (three to four opponents of level lv) brings XP_PER_FIGHT(lv), elite and boss a multiple of it.
// Combat distributes this amount among the opponents. needXp() calculates from it how long a level takes.
export const XP_FIGHT = { base: 40, grow: 0.15 }
export const XP_PER_FIGHT = lv => Math.round(XP_FIGHT.base * (1 + XP_FIGHT.grow * (Math.max(1, lv) - 1)))
export const XP_ELITE = 1.8                 // factor for a fight with elite opponents
export const XP_BOSS = 4                    // factor for a fight against a boss
// Pace: level L takes first + perLevel × L expeditions. fights: fights per expedition including events and puzzles worth one fight.
// quests: share of a level that contracts and main story contribute per expedition on average
export const XP_PACE = { first: 0.75, perLevel: 0.12, fights: 3.8, quests: 0.1, round: 10 }
// Easy opponents teach little: full experience down to free levels below your own, below that less per level, never under min
export const XP_LOW = { free: 3, perLevel: 0.12, min: 0.1 }
export const LEVEL_HEAL = 0.25              // share of health points that a level up heals

// ---- Talents
export const TREE_NEED = [0, 3, 7, 12, 18]  // this many points in the tree open row 1 to 5
export const TALENT_START = 1               // talent points at level 1, then one per level
export const RESPEC = { base: 40, perLevel: 9 }                 // cost of relearning in marks: base amount and per level. Required medical station: RELEARN_AT in basis.mjs

// Effect per rank via the keys from werte.mjs. Values for weapons apply to all weapons of the player character.
export const TALENT_STATS = {
    // ranged combat
    fe_hand: { acc: 2 }, fe_griff: { reloadc: 7, dmg_pistole: 4 }, fe_gezielt: { critd: 8 }, fe_mass: { dmg_gewehr: 5 }, fe_gasse: { dmg_flinte: 7, near: 4 },
    fe_kopf: { ausw: 2 }, fe_dauer: { dmg_auto: 5 }, fe_bereit: { crit: 3 }, fe_korrektur: { covpen: 3 },
    // Melee. The fixed health points help in the first ten levels, where the way to the opponent costs the most, and hardly matter later
    na_eisen: { dmg_nah: 4, hp: 6 }, na_wege: { ausw: 1, res_wucht: 2 }, na_wucht: { critd: 8, dmg_nah: 2 }, na_haut: { armorp: 5, hp: 5 }, na_ansturm: { apstart: 1 },
    na_wunden: { blut: 5, crit: 1 }, na_rundum: { dmg_nah: 3, hpp: 2 },
    // survival
    ue_fleisch: { hpp: 4 }, ue_packesel: { trag: 3 }, ue_zaehne: { res_wucht: 4 }, ue_kost: { res_gift: 5 }, ue_faehrte: { sicht: 5, dmg_tier: 5 },
    ue_blei: { res_strahl: 6, res_feuer: 4 }, ue_fallen: { dmg_blast: 10 }, ue_schritt: { trag: 2, res_energie: 3 },
    // tech
    te_schrauben: { rep: 6, wear: -6, armorp: 5 }, te_draht: { dmg_energie: 5, res_energie: 3 }, te_geschuetz: { dmg_geraet: 10 }, te_nichts: { dmg_improv: 7, zerlegen: 8 },
    te_stoer: { dmg_masch: 8 }, te_strich: { schockc: 5, dmg_energie: 3 }, te_rest: { sparen: 6, dmg_exper: 5 },
    // medicine
    me_haende: { heil: 6 }, me_anatomie: { critd: 6, dmg_mensch: 3 }, me_notverband: { hpp: 3 }, me_gift: { giftc: 5, res_gift: 4 }, me_stimulans: { lebens: 1 },
    me_bett: { res_strahl: 4 },
    // trading
    ha_feilschen: { handel: 1.5 }, ha_nase: { fund: 4 }, ha_gefallen: { handel: 1, dmg_mensch: 5 }, ha_mut: { xp: 3 },
    // stealth
    he_sohlen: { schleich: 4 }, he_schatten: { ausw: 1.5 }, he_weg: { schleich: 3, ausw: 1 }, he_finger: { crit: 1.5 }, he_rauch: { covpen: 5 },
    he_stelle: { crit: 2, pierce: 3 }, he_kehle: { critd: 12 }
}
// Named rules per rank. Meaning and place of evaluation: RULES in data/talente.mjs. dmg, acc, chance, ausw, less, more in percent, part, heal, zone as a share
export const TALENT_RULES = {
    kopfunten: [{ ap: 0 }], nachsetzen: [{ acc: 8 }, { acc: 14 }, { acc: 20 }], standbein: [{ dmg: 22, cover: 0.5 }],
    konter: [{ chance: 25, part: 0.5 }, { chance: 45, part: 0.5 }], nachlauf: [{ steps: 1 }, { steps: 2 }], handgemenge: [{ guard: 9, max: 27 }],
    fusssicher: [{ zone: 0.25 }, { zone: 0.5 }], wachsam: [{ ausw: 6 }, { ausw: 12 }], zweiteluft: [{ below: 0.5, heal: 0.07 }],
    zwilling: [{ count: 2 }], nachsorge: [{ heal: 0.04 }, { heal: 0.08 }, { heal: 0.12 }], schnellverband: [{ ap: 1 }], abwehr: [{ turns: 1 }, { turns: 2 }], dosis: [{ dmg: 30 }],
    auftritt: [{ acc: 7 }, { acc: 14 }, { acc: 21 }], gefolge: [{ cost: 0.5 }], hinterhalt: [{ dmg: 16 }, { dmg: 27 }, { dmg: 36 }], langerschatten: [{ turns: 1 }, { turns: 2 }], niemand: [{ uses: 1 }],
    genuegsam: [{ chance: 20 }, { chance: 40 }], ausschlachten: [{ chance: 35, n: 2 }, { chance: 70, n: 2 }], taschen: [{ more: 25 }, { more: 50 }], dietrich: [{ tries: 1 }, { tries: 2 }],
    nachtschicht: [{ chance: 50 }, { chance: 100 }], bettruhe: [{ rad: 12 }, { rad: 25 }], bauherr: [{ less: 8 }, { less: 16 }],
    kasse: [{ more: 20 }, { more: 40 }], vorrang: [{ more: 1 }, { more: 2 }]
}

// ---- Mastery after the highest level. Effect at n points: value × n × half / (n + half), so at first almost the full value per point and never more than value × half
export const MASTERY = {
    half: 40,
    trips: 1.2, more: 0.03,                 // expeditions per point and increase per point already received
    stats: {
        wucht: { dmg: 1 }, ruhe: { acc: 0.4, critd: 1.5 }, leben: { hpp: 1 }, haut: { armorp: 1.2 }, abwehr: { res_wucht: 0.5, res_energie: 0.5, res_feuer: 0.5, res_gift: 0.5, res_strahl: 0.5 },
        schatten: { ausw: 0.3, schleich: 0.8 }, werk: { rep: 1, zerlegen: 1, dmg_geraet: 1.5 }, glueck: { fund: 1.2, crit: 0.3 }
    }
}

// ---- Origin: bonus on attributes, suggested distribution (sum as required at creation), trait, supplies
export const ORIGIN = {
    kurier: { bonus: { be: 2, wa: 1 }, attrs: { st: 4, au: 5, wa: 6, be: 7, in: 4, te: 4, gl: 6 }, stats: { tempo: 1, hp: 10 }, money: 50, mats: { stoff: 4 }, ammo: { kurz: 48 }, uses: { binde: 3, wachmacher: 1, ration: 9 } },
    werkhof: { bonus: { te: 2, st: 1 }, attrs: { st: 5, au: 5, wa: 5, be: 6, in: 4, te: 7, gl: 4 }, stats: { rep: 10, zerlegen: 15 }, money: 40, mats: { schrott: 24, stoff: 4, feinteile: 3 }, ammo: { bolzen: 64 }, uses: { binde: 3, flick: 2, ration: 8 } },
    kaserne: { bonus: { wa: 2, au: 1 }, attrs: { st: 5, au: 5, wa: 7, be: 6, in: 4, te: 4, gl: 5 }, stats: { apstart: 1, res_wucht: 4 }, money: 40, mats: { schrott: 6 }, ammo: { lang: 36 }, uses: { binde: 3, splitter: 1, ration: 8 } },
    lazarett: { bonus: { in: 2, au: 1 }, attrs: { st: 4, au: 6, wa: 5, be: 6, in: 7, te: 4, gl: 4 }, stats: { heil: 15, res_gift: 6 }, money: 50, mats: { stoff: 8, chemie: 4 }, ammo: { kurz: 40 }, uses: { binde: 5, tasche: 1, salbe: 2, jod: 1, ration: 8 } },
    kontor: { bonus: { gl: 2, in: 1 }, attrs: { st: 4, au: 5, wa: 5, be: 6, in: 5, te: 4, gl: 7 }, stats: { handel: 1.5, fund: 6 }, money: 160, mats: { schrott: 6, leder: 3 }, ammo: { kurz: 44 }, uses: { binde: 3, rauch: 1, ration: 10 } },
    wildnis: { bonus: { st: 2, au: 1 }, attrs: { st: 7, au: 6, wa: 4, be: 6, in: 4, te: 4, gl: 5 }, stats: { hpp: 6, dmg_tier: 8 }, money: 20, mats: { leder: 8, stoff: 3 }, ammo: { bolzen: 32 }, uses: { binde: 2, salbe: 2, koeder: 1, ration: 12 } }
}

// ---- State of the player character
// Radiation 0–100: from at on the effect of this stage applies (only the highest reached)
export const RAD_STEPS = [
    { at: 25, id: "flau", stats: { hpp: -6 } },
    { at: 50, id: "krank", stats: { hpp: -14, acc: -4 } },
    { at: 75, id: "gezeichnet", stats: { hpp: -24, acc: -8, apmax: -1 } }
]
// Load = weight ÷ carrying capacity. From heavy on you get slower, above 1 you cannot go on during the expedition.
export const LOAD = { heavy: 0.85, heavyStats: { ausw: -3 }, overStats: { ausw: -10, apmax: -2 } }
export const EVADE_CAP = 45                 // highest effective evasion

// ---- Luggage
export const STASH_SLOTS = [60, 90, 130, 180, 240, 320]         // slots in storage per level of the storage room 0–5. With research: storeSize() in data/basis.mjs
export const BELT_SLOTS = 4                 // pouches on the belt
export const SAVED_SETS = 3                 // slots for equipment sets, and as many templates per weapon
export const POWER_GAP = 0.02               // difference in strength from which a list shows ▲ or ▼
export const NAME_MAX = 14                  // length of own names (character, templates, equipment sets)

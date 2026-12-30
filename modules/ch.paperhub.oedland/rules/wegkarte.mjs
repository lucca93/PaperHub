// Everything that is fixed before the first step: levels, peculiarities of the regions, rules of the Gray area, special expeditions and the route map itself.
// Computation only, no actions. tour.mjs executes.
//
//   ranksOf(id, stage) → [from, to]      tripLevel(state, id, stage)      bossLevelOf(id, stage, lv)
//   zoneFacts(seed, depth) → { rules: [ids], ground, boss: id|null }      always the same for this life
//   laws(state, id, stage, special) → all numbers that apply on an expedition (see below)
//   dangerView(state, id) → { id, name, text, rule, eased }
//   offerOf(state) → null | { special, region, stage, left, no }      special expedition of these days
//   poolOf(state, id, families) → [[id, weight]]
//   makeWay(r, how) → layers      node: { kind, place, next: [columns], known, seed, hide } · hide: instinct required for a hidden location, otherwise 0
import { chance, clamp, comma, pick, plural, seedFrom, shuffle, weighted, whole } from "./kern.mjs"
import { LV_MAX } from "./balance/grund.mjs"
import { AMBUSH, BOSS_LEVEL, DANGER, DOG_SENSE, SPECIAL, STAGE_ELITE, STAGE_ELITE_FROM, STAGE_MAX, STAGE_STEP, VISION, WAY, WAY_FIRST, WAY_KINDS, WAY_LAST, ZONE_FX, ZONE_LEVEL, ZONE_RULE_N } from "./balance/tour.mjs"
import { REGIONS, SPECIALS, ZONE_GROUNDS, ZONE_RULES, region, zoneRule } from "./data/gebiete.mjs"
import { foe } from "./data/gegner.mjs"

export const isZone = id => id === "grauzone"
export const ROMAN = ["", "I", "II", "III"]
export const stageName = (id, stage) => isZone(id) ? "Tiefe " + stage : "Gefahrenstufe " + ROMAN[stage]
const flagOf = (state, id) => state.world.flags[id] === undefined ? 0 : state.world.flags[id]

// ---- Levels

export function ranksOf(id, stage) {
    const one = region(id), up = (stage - 1) * STAGE_STEP, deep = clamp(ZONE_LEVEL.base + (stage - 1) * ZONE_LEVEL.perDepth, 1, LV_MAX)
    return isZone(id) ? [deep, deep] : [one.from + up, one.to + up]
}
// Enemies adapt to your own level, but only within the region's range
export function tripLevel(state, id, stage) {
    const span = ranksOf(id, stage)
    return clamp(state.hero.level, span[0], span[1])
}
export function bossLevelOf(id, stage, lv) {
    const top = ranksOf(id, stage)[1]
    return clamp(Math.max(lv + BOSS_LEVEL.over, top - BOSS_LEVEL.below), 1, LV_MAX)
}

// ---- Grey area

const FAMILY_RULES = ["rudelzeit", "maschinenzeit", "menschenzeit"]
export function zoneFacts(seed, depth) {
    const r = { rng: seedFrom(seed || 0, "tiefe:" + depth) }, rules = [], bosses = REGIONS.filter(one => one.boss)
    let n = 1
    for (const step of ZONE_RULE_N) if (depth <= step[0]) { n = step[1]; break }
    for (const one of shuffle(r, ZONE_RULES)) {
        if (rules.length >= n) break
        if (FAMILY_RULES.indexOf(one.id) >= 0 && rules.some(id => FAMILY_RULES.indexOf(id) >= 0)) continue
        rules.push(one.id)
    }
    return { rules, ground: pick(r, ZONE_GROUNDS), boss: depth % ZONE_LEVEL.bossEvery === 0 ? pick(r, bosses).boss : null }
}

// ---- What earlier decisions change about the peculiarity of a region: flag, factor per value, sentence

const EASED = {
    dickicht: { flag: "turm14", by: { 1: 0 }, text: { 1: "Seit der Turm schweigt, ist der Wald wieder ein Wald. Niemand lauert mehr." } },
    pfiff: { flag: "losung", by: { 1: 0, "-1": 1 }, text: { 1: "Du kennst die Losung. Die Pfiffe gelten jetzt anderen.", "-1": "Seit der Sache mit der Kasse pfeifen sie einen Kampf früher." } },
    durst: { flag: "brunnen", by: { 1: 0 }, text: { 1: "Am Brunnen füllt man dir die Flaschen. Der Durst bleibt aus." } },
    hitze: { flag: "luft", by: { 1: 0, "-1": 2 }, text: { 1: "Der Lüfter läuft. Man kann hier wieder atmen, und das Material auch.", "-1": "Ohne Lüfter ist es doppelt so heiss wie zuvor." } },
    nebel: { flag: "schleuse", by: { 1: 0 }, text: { 1: "Das Wasser ist gesunken und hat den Nebel mitgenommen." } },
    minen: { flag: "minenplan", by: { 1: 0 }, text: { 1: "Du hast den Minenplan. Nur die eine ist nicht eingezeichnet, und die kennst du jetzt." } },
    strahlung: { flag: "kolonne", by: { 1: 0.5 }, text: { 1: "Die Gelbe Kolonne hat Wege abgesteckt. Du nimmst nur halb so viel mit." } },
    kaelte: { flag: "huette", by: { 1: 0 }, text: { 1: "In der Hütte ist immer Holz. Du weisst jetzt, wo man sich wärmt." } }
}
function easeOf(state, danger) {
    const one = EASED[danger], value = one ? flagOf(state, one.flag) : 0
    return one && one.by[value] !== undefined ? { part: one.by[value], text: one.text[value] } : { part: 1, text: "" }
}

// ---- All applicable numbers. What does not apply is 0 (factors: 1).
// { food, foodEvery, foodMore, sight, ambush, wear, hp, rad, mine: { chance, hp }|null, search, foes, whistle, alarm, elite, luck, rest, money, lv, fam: [families]|null, field: sight in the fight }

export function laws(state, id, stage, special) {
    const area = region(id), zone = isZone(id), facts = zone ? zoneFacts(state.seed, stage) : null, d = DANGER[area.danger.id] || {}, part = easeOf(state, area.danger.id).part, wa = state.hero.attrs.wa
    const out = {
        foodEvery: 0, foodMore: 0, sight: Math.ceil((d.sight || 0) * part), ambush: (d.ambush || 0) * part - (flagOf(state, "mast") === 1 ? AMBUSH.mast : 0), wear: (d.wear || 0) * part, hp: area.danger.id === "minen" ? 0 : (d.hp || 0) * part, rad: (d.rad || 0) * part,
        mine: area.danger.id === "minen" && part > 0 ? { chance: Math.max(4, d.chance - d.perAttr * (wa - 4)), hp: d.hp } : null, search: area.danger.id === "boeden" ? d.chance : 0, foes: 0, whistle: area.danger.id === "pfiff" && part > 0 ? d.from - (flagOf(state, "losung") === -1 ? 1 : 0) : 0, alarm: area.danger.id === "alarm" ? d.foes : 0,
        elite: zone ? Math.min(100, ZONE_LEVEL.eliteFrom + ZONE_LEVEL.elitePer * stage) : tripLevel(state, id, stage) < STAGE_ELITE_FROM ? 0 : STAGE_ELITE[stage - 1], luck: 1, rest: 1, money: 1, lv: 0, fam: null, field: special === "sturm" ? SPECIAL.sturm.field : 9
    }
    if (area.danger.id === "durst" && part > 0) { out.foodEvery = d.every; out.foodMore = d.food }
    for (const rule of facts ? facts.rules : []) {
        const fx = ZONE_FX[rule]
        for (const key of ["sight", "hp", "rad", "wear", "ambush", "foes", "lv"]) if (fx[key]) out[key] += fx[key]
        for (const key of ["luck", "rest", "money"]) if (fx[key]) out[key] *= fx[key]
        if (fx.food) { out.foodEvery = 1; out.foodMore = fx.food }
        if (fx.elite) out.elite = fx.elite
        if (fx.fam) out.fam = fx.fam
    }
    if (special === "konvoi") out.money *= SPECIAL.konvoi.money
    return out
}

const share = part => comma(part * 100) + " %"
// Rule sentence of a peculiarity, built from the same numbers
const RULE_TEXT = {
    boeden: d => "Gründliches Suchen geht um " + d.chance + " Prozentpunkte öfter schief.",
    dickicht: d => "Hinterhalte sind um " + d.ambush + " Prozentpunkte häufiger.",
    pfiff: d => "Ab dem " + d.from + ". Kampf kommt jedes Mal ein Gegner mehr.",
    durst: d => "Jede zweite Etappe kostet " + plural(d.food, "Eintopfdose", "Eintopfdosen") + " mehr.",
    hitze: d => "Jede Etappe kostet deine Ausrüstung " + comma(d.wear) + " Haltbarkeit.",
    nebel: () => "Auf der Wegkarte siehst du eine Ebene weniger weit.",
    minen: d => "Auf jeder Etappe liegt mit " + d.chance + " % Wahrscheinlichkeit eine Mine: −" + share(d.hp) + " Leben. Wahrnehmung hilft.",
    strahlung: d => "Jede Etappe bringt " + comma(d.rad) + " Strahlung. Schutzkleidung hilft.",
    kaelte: d => "Jede Etappe kostet " + share(d.hp) + " der Lebenspunkte.",
    alarm: d => "Wer an einem Rätsel scheitert, weckt " + (d.foes === 2 ? "zwei" : String(d.foes)) + " Maschinen.",
    dunkel: d => "Auf der Wegkarte siehst du eine Ebene weniger weit, und Hinterhalte sind um " + d.ambush + " Prozentpunkte häufiger.",
    ton: d => "Jede Etappe kostet " + share(d.hp) + " der Lebenspunkte und bringt " + comma(d.rad) + " Strahlung.",
    grau: () => "Tiefen sind die Gefahrenstufen der Grauzone, nur ohne Ende. In jeder gelten andere Regeln, je tiefer, desto mehr davon zugleich."
}
export function dangerView(state, id) {
    const one = region(id).danger, ease = easeOf(state, one.id)
    return { id: one.id, name: one.name, text: one.text, rule: RULE_TEXT[one.id](DANGER[one.id]), eased: ease.text, off: ease.part === 0 }
}
export const ruleViews = (seed, depth) => zoneFacts(seed, depth).rules.map(id => { const one = zoneRule(id); return { id, name: one.name, text: one.text } })

// ---- Instinct and sight on the route map

export const senseOf = (state, all) => Math.round((all.sicht || 0) + (flagOf(state, "hund") > 0 ? DOG_SENSE : 0))
export function sightOf(state, all, law, special) {
    if (special === "sturm") return VISION.sturm
    const sense = senseOf(state, all)
    return Math.max(VISION.least, VISION.layers + VISION.at.filter(at => sense >= at).length + (flagOf(state, "mast") === 1 ? 1 : 0) - law.sight)
}

// ---- Special expeditions: every fourth day brings an offer for two days

export function offerOf(state) {
    const day = state.day || 0
    if (day < SPECIAL.from) return null
    const no = Math.floor((day - SPECIAL.from) / SPECIAL.every) + 1, start = SPECIAL.from + (no - 1) * SPECIAL.every, left = start + SPECIAL.days + (flagOf(state, "mast") === 2 ? SPECIAL.mast : 0) - day
    if (left <= 0 || flagOf(state, "sonder") === no) return null
    const r = { rng: seedFrom(state.seed || 0, "sonder:" + no) }, level = state.hero.level, spots = []
    for (const one of REGIONS) {
        const known = state.world.regions[one.id]
        if (isZone(one.id) || !known || !known.open) continue
        for (let stage = 1; stage <= clamp(known.stage || 1, 1, STAGE_MAX); stage++) { const span = ranksOf(one.id, stage); spots.push({ region: one.id, stage, off: level < span[0] ? (span[0] - level) * 3 : level > span[1] ? level - span[1] : 0 }) }
    }
    if (!spots.length) return null
    const least = spots.reduce((low, one) => Math.min(low, one.off), 999), spot = pick(r, spots.filter(one => one.off <= least + 3)), special = pick(r, SPECIALS)
    return { special: special.id, region: spot.region, stage: spot.stage, left, no }
}

// ---- The route map

const isLate = (i, n) => i >= n * WAY.restFrom
function kindsFor(i, n, special) {
    if (i === 0) return WAY_FIRST
    if (i === n - 2) return WAY_LAST
    const base = Object.assign({}, WAY_KINDS, special ? SPECIAL[special].kinds : null)
    if (!isLate(i, n)) { base.rast = 0; base.haendler = Math.floor(base.haendler / 2) }
    if (i < 2) base.elite = 0
    return base
}
const ONCE = ["elite", "raetsel", "haendler", "rast", "ereignis"]
// Connections without crossing: every location has at least one exit and one entrance
function link(r, from, to) {
    let a = 0, b = 0
    from[0].next.push(0)
    while (a < from.length - 1 || b < to.length - 1) {
        const left = from.length - 1 - a, right = to.length - 1 - b
        if (left && right && chance(r, WAY.diagonal)) { a++; b++ } else if (left && (!right || chance(r, 50))) a++; else b++
        from[a].next.push(b)
    }
}
function namer(r, area) {
    const left = {}
    return kind => {
        const list = area.places[kind === "elite" ? "kampf" : kind]
        if (!list) return "Karren am Wegrand"
        if (!left[kind === "elite" ? "kampf" : kind] || !left[kind === "elite" ? "kampf" : kind].length) left[kind === "elite" ? "kampf" : kind] = shuffle(r, list)
        return left[kind === "elite" ? "kampf" : kind].pop()
    }
}
// how: { id, lv, special, boss: id|null, onlyBoss, mission, sparse }     r: { rng }
export function makeWay(r, how) {
    const area = region(how.id), size = how.lv <= WAY.easyTo ? WAY.layers.easy : how.lv >= WAY.hardFrom ? WAY.layers.hard : WAY.layers.normal, n = whole(r, size[0], size[1]), name = namer(r, area), layers = []
    const node = (kind, place) => ({ kind, place: place || name(kind), next: [], known: false, seed: Math.floor(chance(r, 100) ? r.rng : 0), hide: 0 })
    for (let i = 0; i < n - 1; i++) {
        const kinds = kindsFor(i, n, how.special), row = [], many = chance(r, WAY.three) ? 3 : 2
        while (row.length < many) {
            const kind = weighted(r, Object.keys(kinds), one => (ONCE.indexOf(one) >= 0 || row.length === many - 1) && row.some(each => each.kind === one) ? 0 : how.sparse && one === "fund" ? kinds[one] / 2 : kinds[one])
            row.push(node(kind || "kampf"))
        }
        layers.push(shuffle(r, row))
    }
    // In the rear half there is always a place to rest
    if (!layers.some((row, i) => isLate(i, n) && row.some(one => one.kind === "rast"))) { const row = layers[n - 2]; row[whole(r, 0, row.length - 1)] = node("rast") }
    const goal = pick(r, area.goals), end = []
    if (how.mission) end.push(node("ziel", how.mission.place))
    else {
        if (!how.onlyBoss) end.push(node("ziel", goal[0]))
        if (how.boss) end.push(node("boss", area.den[0]))
    }
    layers.push(end)
    for (let i = 0; i < n - 2; i++) link(r, layers[i], layers[i + 1])
    for (const one of layers[n - 2]) for (let i = 0; i < end.length; i++) one.next.push(i)
    // Hideouts hang off the side of the route and never in adjacent layers, so that no lines cross. Only before the destination with a boss do all routes lead to both
    const sides = shuffle(r, Array.from({ length: n - 3 }, (_, at) => at + 1)), second = sides.filter(i => Math.abs(i - sides[0]) > 1)[0]
    let odds = WAY.hide
    for (const i of second === undefined ? [sides[0]] : [sides[0], second]) {
        if (chance(r, odds)) {
            const hidden = node("versteck")
            hidden.hide = whole(r, WAY.hideLo, WAY.hideHi)
            hidden.next.push(layers[i + 1].filter(one => !one.hide).length - 1)
            layers[i].push(hidden)
            const before = layers[i - 1].filter(one => !one.hide)
            before[before.length - 1].next.push(layers[i].length - 1)
        }
        odds = WAY.hide / 2
    }
    return layers
}
export const goalText = (id, place) => { const one = region(id).goals.filter(each => each[0] === place)[0]; return one ? one[1] : "" }

// A region's enemy pool [[id, weight]]. In the Gray area sometimes only certain families. Whoever is employed at the ironworks is not attacked by Sweeper drones
export function poolOf(state, id, fam) {
    const staff = id === "eisenmund" && flagOf(state, "schicht") === 1, all = region(id).enemies.filter(one => !staff || one[0] !== "kehrdrohne"), list = all.filter(one => !fam || fam.indexOf(foe(one[0]).fam) >= 0)
    return list.length ? list : all
}

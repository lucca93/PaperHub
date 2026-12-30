// Views around expeditions, fully worded. No rules: the math is done in tourkern.mjs and wegkarte.mjs.
//   mapView(state)         world map
//   regionView(state, id)  a region before departure
//   tripView(state)        everything for on the road, including spot, loot, puzzle and end depending on the phase
//   spotView(state)        the current location with all answers, null on the way
//   endView(state)         summary, null while the expedition is running
//
// The same everywhere: a button is { text, can, reason, action }. can says whether it works, reason otherwise gives the reason, action goes to the rules unchanged.
import { comma, plural, thousands } from "./kern.mjs"
import { DAY_STEPS } from "./balance/basis.mjs"
import { FOOD, STAGE_MAX, WAY } from "./balance/tour.mjs"
import { EQUIP } from "./data/ausruestung.mjs"
import { RARITIES } from "./data/besonderes.mjs"
import { wardOf } from "./data/faehigkeiten.mjs"
import { foe, isBoss } from "./data/gegner.mjs"
import { REGIONS, region, special } from "./data/gebiete.mjs"
import { STEPS } from "./data/geschichte.mjs"
import { HOME_TEXT, HOME_WEAK, LASTING, REGION_SCENE, RISK_WORDS } from "./data/wegtexte.mjs"
import { durMaxOf } from "./gegenstand.mjs"
import { difficultyOf, hpMaxOf } from "./held.mjs"
import { beltView, capacity } from "./inventar.mjs"
import { missionsFor } from "./missionen.mjs"
import { puzzleView } from "./raetsel.mjs"
import { goodsLines, goodsText, lootView, noteView } from "./beute.mjs"
import { bossLevelOf, dangerView, isZone, laws, offerOf, ranksOf, ruleViews, senseOf, sightOf, stageName, tripLevel, zoneFacts } from "./wegkarte.mjs"
import { backReason, canSee, flagOf, isLast, lawsOf, leaveReason, listed, nextOf, optionsOf, rationsOf, statsFor, stayReason, stepCost, topStage, useNow } from "./tourkern.mjs"

const key = (text, action, reason) => ({ text, can: !reason, reason: reason || "", action })
const cans = n => plural(n, "Eintopfdose", "Eintopfdosen")
const span = pair => pair[0] === pair[1] ? "Stufe " + pair[0] : "Stufe " + pair[0] + " bis " + pair[1]

// ---- Danger in words: { word, text, off }     off: enemy level minus your own level
export function riskOf(state, lv) {
    const off = lv - state.hero.level, one = RISK_WORDS.filter(each => off <= each[0])[0]
    return { word: one[1], text: one[2], off }
}

// ---- Which regions are still closed and why

const OPENED = {}
for (const step of STEPS) for (const id of step.open || []) OPENED[id] = step
function lockedText(state, id) {
    if (topStage(state, id)) return ""
    const step = OPENED[id], main = state.quests ? state.quests.main : null, now = main ? main.chapter : 1
    if (!step) return "Dorthin führt noch kein Weg."
    const when = step.chapter > 7 ? "nach dem Ende der Hauptgeschichte" : step.chapter > now ? "in Kapitel " + step.chapter + " der Geschichte" : "im Lauf dieses Kapitels"
    return "Öffnet sich " + when + "."          // Only the region's range says how strong you should be there
}

// ---- Special expedition

function offerView(state, reason) {
    const offer = offerOf(state), one = offer ? special(offer.special) : null
    if (!one || state.trip) return null
    const lv = tripLevel(state, offer.region, offer.stage)
    return {
        id: one.id, name: one.name, text: one.text, reward: one.reward, region: offer.region, regionName: region(offer.region).name, stage: offer.stage, stageName: stageName(offer.region, offer.stage), lv, risk: riskOf(state, lv), left: offer.left,
        leftText: offer.left === 1 ? "Nur noch heute." : "Noch " + offer.left + " Tage.", go: key("Zur Sonderexpedition", { type: "tour.start", region: offer.region, stage: offer.stage, special: offer.special }, reason)
    }
}

// ---- World map

export function mapView(state) {
    const s = statsFor(state), reason = leaveReason(state, s), offer = offerView(state, reason)
    const regions = REGIONS.map(one => {
        const known = state.world.regions[one.id] || {}, top = topStage(state, one.id), levels = top ? ranksOf(one.id, top) : [one.from, one.to], missions = top ? missionsFor(state, one.id) : [], beaten = known.boss || 0
        return {
            id: one.id, name: one.name, sort: one.sort, art: "gebiete/" + one.id, open: top > 0, locked: lockedText(state, one.id), top, stageText: top ? "Bis " + stageName(one.id, top) : "", levels: span(levels), risk: riskOf(state, tripLevel(state, one.id, Math.max(1, top))),
            boss: isZone(one.id) ? "" : foe(one.boss).name, beaten, beatenText: isZone(one.id) ? state.world.zone ? "Tiefe " + state.world.zone + " bezwungen" : "" : beaten ? "Endgegner auf " + stageName(one.id, beaten) + " besiegt" : "",
            missions: missions.length, main: missions.some(each => each.id === "haupt"), special: !!offer && offer.region === one.id, fresh: top > 0 && !known.runs, runs: known.runs || 0
        }
    })
    return { regions, open: regions.filter(one => one.open).length, of: regions.length, level: state.hero.level, offer, can: !reason, reason }
}

// ---- A region before departure

const seenOf = (state, id) => state.chronicle && state.chronicle.found ? state.chronicle.found.enemies[id] || 0 : 0
const FAMILY = { tier: "Mutant", mensch: "Mensch", maschine: "Maschine", asche: "Aschekind" }
const foeEntry = (state, id) => { const one = foe(id), n = seenOf(state, id); return { id, name: one.name, family: FAMILY[one.fam], text: n ? one.text : "Noch nie begegnet.", seen: n > 0, beaten: n } }
const wayLength = lv => lv <= WAY.easyTo ? WAY.layers.easy : lv >= WAY.hardFrom ? WAY.layers.hard : WAY.layers.normal
// What the whole route costs in stew, with the rules of the region
function foodPlan(state, id, stage, lv, kind) {
    const law = laws(state, id, stage, kind), steps = wayLength(lv), have = rationsOf(state), need = steps.map(n => n * FOOD.perStep + (law.foodEvery ? Math.floor(n / law.foodEvery) * law.foodMore : 0)), short = have < need[1]
    return {
        steps, need, have, enough: !short, text: "Der Weg hat " + (steps[0] === steps[1] ? String(steps[0]) : steps[0] + " bis " + steps[1]) + " Etappen und kostet " + (need[0] === need[1] ? cans(need[0]) : need[0] + " bis " + cans(need[1])) + ". Du hast " + have + "."
            + (short ? " Jede fehlende Dose kostet " + Math.round(FOOD.hungry * 100) + " % der Lebenspunkte." : "")
    }
}
const lastingFor = (state, id, fams) => LASTING.filter(one => one.at.indexOf(flagOf(state, one.flag)) >= 0 && (!one.region || one.region === id) && (!one.fam || fams.indexOf(one.fam) >= 0)).map(one => one.text)
function stageEntry(state, id, stage, top, reason) {
    const area = region(id), zone = isZone(id), levels = ranksOf(id, stage), lv = tripLevel(state, id, stage), facts = zone ? zoneFacts(state.seed, stage) : null, boss = zone ? facts.boss : area.boss, known = state.world.regions[id] || {}, law = laws(state, id, stage, null), open = stage <= top
    const closed = open ? "" : zone ? "Zuerst Tiefe " + (stage - 1) + " bezwingen." : top ? "Besiege zuerst " + foe(area.boss).forms[1] + " auf " + stageName(id, stage - 1) + "." : lockedText(state, id)
    return {
        stage, name: stageName(id, stage), levels: span(levels), lv, open, risk: riskOf(state, lv), elite: Math.round(law.elite), eliteText: law.elite >= 100 ? "Jede Gruppe hat einen Elitegegner." : law.elite ? "Etwa " + Math.round(law.elite) + " von 100 Gruppen haben einen Elitegegner." : "Elitegegner sind hier selten.",
        boss: boss ? { id: boss, name: foe(boss).name, lv: bossLevelOf(id, stage, lv), beaten: (known.boss || 0) >= stage } : null, rules: zone ? ruleViews(state.seed, stage) : [], food: foodPlan(state, id, stage, lv, null), go: key("Aufbrechen", { type: "tour.start", region: id, stage }, closed || reason)
    }
}
// What you should know before departure, the most urgent first
function warningsFor(state, s, risk, food) {
    const out = [], hero = state.hero, hard = difficultyOf(state), weapons = ["prim", "sek", "nah"].map(slot => hero.equip[slot]).filter(one => one), worn = EQUIP.map(slot => hero.equip[slot]).filter(one => one && one.dur < durMaxOf(one) * 0.25).length
    if (hard.last) out.push("Unerbittlich: Wer fällt, kommt nicht zurück.")
    if (!weapons.length) out.push("Du trägst keine Waffe.")
    if (risk.off > 3) out.push("Die Gegner sind " + risk.off + " Stufen über dir.")
    if (hero.hp < s.hpMax * 0.6) out.push("Du gehst mit " + thousands(hero.hp) + " von " + thousands(s.hpMax) + " Lebenspunkten los.")
    if (hero.rad >= 30) out.push("Du trägst " + comma(hero.rad) + " Strahlung mit dir herum.")
    if (!food.enough) out.push("Der Eintopf reicht nicht für den ganzen Weg.")
    if (worn) out.push(plural(worn, "Stück", "Stücke") + " deiner Ausrüstung " + (worn === 1 ? "hält" : "halten") + " nicht mehr lange.")
    if (!hero.belt.some(one => one && one.n > 0)) out.push("Dein Gürtel ist leer.")
    if (s.burden === "schwer") out.push("Du bist schwer beladen und wirst im Kampf langsamer sein.")
    return out
}
export function regionView(state, id) {
    const area = region(id)
    if (!area) return null
    const s = statsFor(state), leave = leaveReason(state, s), zone = isZone(id), known = state.world.regions[id] || {}, top = topStage(state, id), stages = [], lowest = zone ? Math.max(1, top - 2) : 1, highest = zone ? Math.max(1, top) : STAGE_MAX
    for (let stage = lowest; stage <= highest; stage++) stages.push(stageEntry(state, id, stage, top, leave))
    const now = stages.filter(one => one.open).pop() || stages[0], offer = offerView(state, leave), fams = []
    for (const one of area.enemies) if (fams.indexOf(foe(one[0]).fam) < 0) fams.push(foe(one[0]).fam)
    const missions = (top ? missionsFor(state, id) : []).map(one => {
        const closed = one.stage > top ? stageName(id, one.stage) + " ist noch nicht offen." : ""
        return { id: one.id, kind: one.kind, main: one.id === "haupt", title: one.title, place: one.place, text: one.text, stage: one.stage, stageName: stageName(id, one.stage), go: key("Mit diesem Auftrag aufbrechen", { type: "tour.start", region: id, stage: one.stage, mission: one.id }, closed || leave) }
    })
    return {
        id, name: area.name, sort: area.sort, art: "gebiete/" + id, text: area.text, open: top > 0, locked: lockedText(state, id), top, stages, stage: now.stage, danger: dangerView(state, id), enemies: area.enemies.map(one => foeEntry(state, one[0])), boss: zone ? null : Object.assign(foeEntry(state, area.boss), { beatenStage: known.boss || 0 }),
        loot: area.loot.text, lasting: lastingFor(state, id, fams), missions, special: offer && offer.region === id ? Object.assign(offer, { food: foodPlan(state, id, offer.stage, offer.lv, offer.id) }) : null, belt: beltView(state).slots, hero: { hp: state.hero.hp, hpMax: s.hpMax, level: state.hero.level, rad: state.hero.rad },
        warnings: top ? warningsFor(state, s, now.risk, now.food) : [], runs: known.runs || 0, wins: known.wins || 0, runsText: known.runs ? plural(known.runs, "Mal", "Mal") + " dort gewesen, " + plural(known.wins || 0, "Mal", "Mal") + " bis ans Ziel." : "Du warst noch nie dort.", can: top > 0 && !leave, reason: lockedText(state, id) || leave
    }
}

// ---- The route map

const KIND = {
    kampf: ["Gegner", "Jemand steht im Weg."], elite: ["Elitegegner", "Gefährlicher als üblich, dafür lohnender."], fund: ["Fundort", "Hier lässt sich suchen."], ereignis: ["Begegnung", "Etwas ist hier anders. Was, weiss man erst dort."], raetsel: ["Rätsel", "Verschlossen, aber nicht für immer."],
    haendler: ["Fahrender Händler", "Ein Karren, ein Tuch, ein Preis."], rast: ["Rastplatz", "Schlafen, kochen, flicken oder umsehen. Eines davon."], versteck: ["Versteck", "Das hat jemand gut versteckt. Nicht gut genug."], boss: ["Endgegner", "Hier wartet der, dem das Gebiet gehört."], ziel: ["Ziel", "Dafür bist du losgegangen."], unbekannt: ["Unbekannt", "Zu weit weg, um etwas zu erkennen."]
}
// layers: [[{ s, kind, name, place, text, state, next: [columns of the next layer], hold }]]      s remains the column in the rules, even if a hidden tile is missing
//   state: "hier" · "erledigt" (been there) · "frei" (reachable from here) · "offen" (further ahead) · "vorbei" (no longer reachable)
function wayView(state, s) {
    const trip = state.trip, at = trip.at ? trip.at[0] : -1, sense = senseOf(state, s.all), sight = at + sightOf(state, s.all, lawsOf(state), trip.special), last = trip.layers.length - 1, free = trip.phase === "weg" ? nextOf(state, s) : [], live = {}
    // Where you can still get to from here at all
    let reach = trip.at ? [trip.at[1]] : trip.layers[0].map((_, i) => i)
    for (let e = Math.max(at, 0); e <= last; e++) {
        live[e] = reach
        const after = {}
        for (const i of reach) for (const n of trip.layers[e][i].next) after[n] = true
        reach = Object.keys(after).map(Number)
    }
    const shown = (node, e) => canSee(node, sense) || node.done || (trip.at && trip.at[0] === e && trip.layers[e][trip.at[1]] === node)
    return trip.layers.map((row, e) => row.map((node, i) => {
        if (!shown(node, e)) return null
        const here = trip.at && e === at && i === trip.at[1], known = node.known || node.done || e <= sight || e === last, kind = known ? node.kind : "unbekannt"
        return {
            s: i, kind, name: KIND[kind][0], place: known ? node.place : "", text: node.bare && known ? "Hier warst du heute schon. Es ist nichts mehr da." : KIND[kind][1], state: here ? "hier" : node.done ? "erledigt" : e === at + 1 && free.indexOf(i) >= 0 ? "frei" : e > at && live[e].indexOf(i) >= 0 ? "offen" : "vorbei", hold: !!node.hold,
            next: node.next.filter(n => shown(trip.layers[e + 1][n], e + 1))
        }
    }).filter(one => one))
}

// ---- The current location

function foesView(fight) {
    const groups = []
    for (const one of fight.enemies) {
        const elite = one.elite === true || (Array.isArray(one.elite) && one.elite.length > 0), same = groups.filter(each => each.id === one.id && each.elite === elite)[0]
        if (same) { same.n++; same.lv = Math.max(same.lv, one.lv) } else groups.push({ id: one.id, name: foe(one.id).name, n: 1, lv: one.lv, elite, boss: isBoss(one.id) })
    }
    return groups.map(one => Object.assign(one, { text: (one.n > 1 ? one.n + " × " : "") + one.name + (one.elite ? ", Elite" : "") + ", Stufe " + one.lv }))
}
const chanceWord = n => n >= 85 ? "fast sicher" : n >= 65 ? "gute Aussicht" : n >= 45 ? "ungewiss" : n >= 25 ? "wenig Aussicht" : "kaum möglich"
const LEAVE = { fund: "Liegen lassen", versteck: "Weitergehen", raetsel: "Das Rätsel aufgeben", rast: "Ohne Rast weiter", haendler: "Weiterziehen" }
export function spotView(state, stats) {
    const trip = state.trip, spot = trip ? trip.spot : null
    if (!spot) return null
    const deciding = trip.phase === "ort", list = deciding ? optionsOf(state, stats) : [], fight = spot.fight, stay = stayReason(state), end = !spot.then && isLast(trip), kind = fight ? "kampf" : spot.kind
    const options = list.map((one, at) => ({ at, id: one.id, text: one.text, can: !one.reason, reason: one.reason, chance: one.chance, chanceText: one.chance === null ? "" : one.chance + " %, " + chanceWord(one.chance), why: one.why, cost: one.cost ? one.cost.lines : [], needs: one.needs, outcome: one.outcome, action: { type: "tour.wahl", option: at } }))
    return {
        kind, title: spot.title, scene: spot.scene, art: spot.scene === REGION_SCENE[trip.region] && trip.at[0] % 2 === 0 ? "gebiete/" + trip.region : "szenen/" + spot.scene, place: trip.layers[trip.at[0]][trip.at[1]].place, text: spot.text, open: spot.open, mission: spot.prize === "auftrag",
        result: spot.result ? { text: spot.result.text, good: spot.result.good, lines: spot.result.lines, note: spot.result.note ? noteView(spot.result.note) : null } : null,
        foes: fight ? foesView(fight) : [], ambush: fight ? fight.ambush : null, goal: fight && fight.goal && fight.goal.kind === "halten" ? fight.goal.ward ? "Schütze " + wardOf(fight.goal.ward).them + ", " + plural(fight.goal.rounds, "Runde", "Runden") + " lang." : "Halte " + plural(fight.goal.rounds, "Runde", "Runden") + " durch." : fight && fight.goal && fight.goal.waves && fight.enemies.length > 2 ? "Sie kommen in zwei Wellen." : "",
        puzzle: spot.puzzle && !fight ? puzzleView(spot.puzzle) : null, options, wares: kind === "haendler" && spot.wares ? spot.wares.map((ware, at) => ({ at, item: ware.item, use: ware.use, n: ware.n, price: ware.price, sold: ware.sold })) : [],
        leave: deciding ? key(!spot.open && spot.loot ? "Beute ansehen" : !spot.open ? end ? "Heimkehren" : "Weiter" : LEAVE[kind] || "Weiter", { type: "tour.weiter" }, stay) : null
    }
}

// ---- Summary

const rarityName = id => { const one = RARITIES.filter(each => each.id === id)[0]; return one ? one.name : "" }
const END_TITLE = { sieg: "Zurück mit Beute", zurueck: "Umgekehrt", niederlage: "Niedergeschlagen" }
export function endView(state) {
    const trip = state.trip, end = trip ? trip.end : null
    if (!end || trip.phase !== "ende") return null
    const lost = end.outcome === "niederlage", soft = lost && difficultyOf(state).lose < 1, home = end.yield, texts = HOME_TEXT[end.outcome], homeLines = home.short ? [] : goodsLines(home)
    const healed = home.short ? [] : [].concat(home.hp ? ["+" + thousands(home.hp) + " Lebenspunkte"] : [], home.rad ? ["−" + comma(home.rad) + " Strahlung"] : [])
    return {
        outcome: end.outcome, dead: end.dead, title: end.dead ? "Das war es" : end.outcome === "sieg" && trip.mission && trip.mission.done ? "Auftrag am Ort erledigt" : END_TITLE[end.outcome], text: end.dead ? HOME_TEXT.tod : soft ? HOME_TEXT.leicht : texts[end.text % texts.length], weak: end.weak ? HOME_WEAK : "",
        region: trip.region, regionName: region(trip.region).name, stage: trip.stage, stageName: stageName(trip.region, trip.stage), lines: goodsLines(end), goodsText: goodsText(end), items: end.items.map(one => ({ id: one.id, k: one.k, base: one.base, uq: one.uq, title: one.title, rarity: one.rarity, rarityName: rarityName(one.rarity), lv: one.lv })),
        itemsText: end.items.length ? plural(end.items.length, "Stück", "Stücke") + " im Lager." : "Keine Fundstücke.", xp: end.xp, xpText: end.xp ? "+" + thousands(end.xp) + " Erfahrung" : "Keine Erfahrung", level: state.hero.level, levelUp: state.hero.level > trip.level ? "Du bist jetzt Stufe " + state.hero.level + "." : "",
        steps: end.steps, days: end.days, timeText: plural(end.steps, "Etappe", "Etappen") + (end.days ? ". Ein Tag ist vergangen." : ". Der Tag ist noch jung."),
        home: { short: home.short, lines: homeLines, healed, text: home.short ? "Unter " + DAY_STEPS + " Etappen liefert die Basis nichts." : homeLines.length ? (home.part ? "Du bist früh zurück, in der Basis wartet erst: " : "In der Basis wartet: ") + listed(homeLines.map(one => one.text)) + "." : "In der Basis hat niemand etwas dazugelegt." },
        mission: end.mission ? { title: end.mission.title, done: end.mission.done, text: end.mission.done ? "Am Ort ist alles getan. Der Lohn wartet im Journal." : "Der Auftrag bleibt offen." } : null, opened: end.opened,
        lost: { items: end.lost.items, money: end.lost.money, text: !lost ? "" : end.dead ? "" : soft ? end.lost.items.length || end.lost.money ? "Ein Teil deiner Beute ist weg." : "Deine Beute ist noch da." : "Alles, was du unterwegs gefunden hast, ist weg. Was du trugst, hast du behalten." },
        hp: end.hp, hpMax: hpMaxOf(state), go: key(end.dead ? "Abschied nehmen" : "Zur Basis", { type: "tour.heim" }, "")
    }
}

// ---- Everything for on the road

function beltOf(state, s) {
    return beltView(state).slots.map(one => {
        const now = one.id ? useNow(state, s, one.id) : { reason: "Dieses Fach ist leer.", text: "" }
        return Object.assign({}, one, { effect: now.reason ? "" : now.text, can: !now.reason, reason: now.reason, action: { type: "tour.mittel", at: one.at } })
    })
}
export function tripView(state) {
    const trip = state.trip
    if (!trip) return null
    if (trip.phase === "ende") {
        const end = endView(state)
        return { phase: "ende", region: { id: trip.region, name: region(trip.region).name, art: "gebiete/" + trip.region }, end, go: end.go }
    }
    const s = statsFor(state), law = lawsOf(state), bag = capacity(state), area = region(trip.region), cost = stepCost(state, law), onWay = trip.phase === "weg", layers = wayView(state, s), after = trip.at ? trip.at[0] + 1 : 0, spot = spotView(state, s), loot = lootView(state)
    const next = onWay ? layers[after].filter(one => one.state === "frei").map(one => ({ to: one.s, kind: one.kind, name: one.name, place: one.place, text: one.hold ? "Von hier bist du geflohen. Sie sind noch da." : one.text, hold: one.hold, can: !bag.over, reason: bag.over ? bag.note : "", action: { type: "tour.weg", to: one.s } })) : []
    const fams = [], done = trip.phase === "ort" && !!spot && !spot.open, back = backReason(state, bag)
    for (const one of area.enemies) if (fams.indexOf(foe(one[0]).fam) < 0) fams.push(foe(one[0]).fam)
    const go = trip.phase === "beute" ? key(trip.spot.then || !isLast(trip) ? "Weiter" : "Heimkehren", { type: "tour.weiter" }, bag.over ? bag.note : "") : trip.phase === "kampf" ? state.battle && state.battle.result ? key("Weiter", { type: "tour.weiter" }, "") : null : spot ? spot.leave : null
    return {
        phase: trip.phase, region: { id: trip.region, name: area.name, art: "gebiete/" + trip.region }, stage: trip.stage, stageName: stageName(trip.region, trip.stage), lv: trip.lv, special: trip.special ? { id: trip.special, name: special(trip.special).name, reward: special(trip.special).reward } : null,
        mission: trip.mission ? { id: trip.mission.id, title: trip.mission.title, place: trip.mission.place, done: trip.mission.done, text: trip.mission.done ? "Am Ort ist alles getan." : "Ort: " + trip.mission.place + ", am Ende des Wegs." } : null,
        hero: { hp: state.hero.hp, hpMax: s.hpMax, rad: state.hero.rad, level: state.hero.level, xp: trip.xp, hurt: state.hero.hp < s.hpMax * 0.35 }, belt: beltOf(state, s), bag: { n: trip.items.length, weight: bag.weight, carry: bag.carry, load: bag.load, state: bag.state, over: bag.over, text: bag.text, note: bag.note }, goods: goodsLines(trip.goods),
        food: { have: cost.have, need: cost.food, missing: cost.missing, text: cost.missing ? "Die nächste Etappe kostet " + cans(cost.food) + ", dir " + (cost.missing === 1 ? "fehlt eine" : "fehlen " + cost.missing) + ": −" + Math.round(cost.hungry * 100) + " % Leben." : "Die nächste Etappe kostet " + cans(cost.food) + ". Du hast " + cost.have + "." },
        steps: trip.steps, left: trip.layers.length - after, map: { at: trip.at ? { e: trip.at[0], s: trip.at[1] } : null, layers }, next, danger: dangerView(state, trip.region), rules: isZone(trip.region) ? ruleViews(state.seed, trip.stage) : [], lasting: lastingFor(state, trip.region, fams).concat(trip.calm ? [plural(trip.calm, "Kampf", "Kämpfe") + " lang fehlt ein Gegner."] : [], trip.alarm ? [plural(trip.alarm, "Kampf", "Kämpfe") + " lang kommt einer mehr."] : []),
        log: trip.log.map(one => one.text), spot, loot, end: null, go, back: Object.assign(key(done && isLast(trip) && !trip.spot.then ? "Heimkehren" : "Umkehren", { type: "tour.umkehren" }, back), { hint: trip.mission && !trip.mission.done ? "Du behältst alles, was im Rucksack ist. Der Auftrag bleibt offen." : "Du behältst alles, was im Rucksack ist." })
    }
}

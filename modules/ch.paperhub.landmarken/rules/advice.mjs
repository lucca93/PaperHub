// Advice: puts the turn that ai.mjs calculated into words as a suggestion. Nothing hidden appears in it.
//
// adviceOf(state, all, help) returns:
//   actions    visible steps, without "ende". After reserving or a new display nothing follows
//   step       "merken", "auslage", "legen", "bauen" or "ende"
//   slot, rot, x, y      the tile and its cell, in the build phase x and y of the building, otherwise null
//   building, site       first building and its cell { x, y }, otherwise null
//   points     points of the suggestion including fulfilled contracts
//   reason     one to four short sentences, at most MOST characters
//
// help comes from ai.mjs:
//   others     other checked turns as lists of actions
//   weigh      weigh(state): prospects by origin, in points. The names of the parts are in REASONS
//   goalFor    goalFor(state): id of the masterpiece worth saving for, or null
//
// If another turn brings more points now, the last sentence states what speaks for the suggestion instead. The numbers from weigh
// only select what it is about. Only what can be verified with the rules on both positions is claimed, otherwise it is left out.

import { TILES } from "./tiles.mjs"
import { BALANCE } from "./balance.mjs"
import { costOf, kindOf } from "./buildings.mjs"
import { giftOf } from "./gifts.mjs"
import { orderById, orderProgress } from "./orders.mjs"
import { AROUND, allRegions, cellOf, createBoard, influenceOf } from "./board.mjs"
import { apply, bankTerms, buildOptions, buildsLeft, finalOf, income, openKinds, preview, swapCostOf, totalTurns, whyNotSwap } from "./engine.mjs"
import { GOODS, listText, pointsText } from "./words.mjs"

const RUBRIC_WORDS = { landschaft: "die Landschaft", landmarken: "die Landmarke", routen: "Handelsrouten", gebiete: "Gebiete" }
const LEAST = 0.5       // a reason has to amount to at least this many points of prospect
const MOST = 240        // this many characters fit into the result panel at full font size

const sumOf = list => list.reduce((sum, one) => sum + one, 0)
const isOrder = item => item.kind === "auftrag" || item.kind === "dom"
const inside = the => the.charAt(0).toLowerCase() + the.slice(1)        // "The sawmill" in the middle of a sentence
// own turns after this one
const turnsAfter = state => Math.floor((totalTurns(state) - state.turn - 1) / state.players.length)

// What a turn yields, including delivery and contracts at the end of the turn: { state, builds, goods, items, points, others: [points per seat] }
function outcome(state, actions) {
    let now = state, items = []
    for (const action of actions) {
        const answer = apply(now, action)
        now = answer.state
        items = items.concat(answer.items)
    }
    const end = preview(now, { type: "ende" }).items, goods = now.players[state.current].goods.slice()
    for (const item of end) if (item.kind === "lieferung") for (let i = 0; i < 4; i++) goods[i] += item.goods[i]
    items = items.concat(end.filter(isOrder)).filter(item => item.points)
    const points = state.players.map((player, seat) => sumOf(items.filter(item => item.player === seat).map(item => item.points)))
    const players = now.players.map((player, seat) => seat === state.current ? Object.assign({}, player, { goods: goods }) : player)
    return { state: now, builds: actions.some(action => action.type === "bauen"), later: Object.assign({}, now, { players: players }), board: createBoard(now.tiles), goods: goods, items: items.filter(item => item.player === state.current), points: points[state.current], others: points }
}

export function adviceOf(state, all, help) {
    const actions = all.filter(action => action.type !== "ende"), lead = actions[0], built = actions.filter(action => action.type === "bauen")
    const lay = actions.find(action => action.type === "legen"), spot = lay || built[0]
    const advice = {
        actions: actions, step: lead ? lay ? "legen" : built.length ? "bauen" : lead.type : "ende", slot: lead && lead.slot !== undefined ? lead.slot : null, rot: lay ? lay.rot : null,
        x: spot ? spot.x : null, y: spot ? spot.y : null, building: built.length ? built[0].building : null, site: built.length ? { x: built[0].x, y: built[0].y } : null, points: 0, reason: ""
    }
    if (advice.step === "merken") advice.reason = holdText(state, lead.slot)
    else if (advice.step === "auslage") advice.reason = "Die neue Auslage kostet dich nichts. Vielleicht liegt danach etwas Besseres da. Frage dann nochmals um Rat."
    else {
        const own = outcome(state, actions), wait = built.length ? null : waitingFor(own.state, help)
        advice.points = own.points
        const said = [gainText(own, built, lay, actions), wait ? wait.text : ""].filter(text => text !== "").join(" "), why = because(state, own, built, help, wait !== null && wait.saves)
        advice.reason = why && said.length + why.length < MOST ? said + " " + why : said
    }
    return advice
}

function holdText(state, slot) {
    const seat = state.current, name = "«" + TILES[state.display[slot]].name + "»", renews = !!giftOf(state, seat).both && swapCostOf(state, seat) === 0 && whyNotSwap(state) === ""
    return "Merken kostet nichts" + (state.stack.length ? " und deckt ein neues Plättchen auf. " : ". ") + name
        + (renews ? " behältst du auch, wenn du danach neu auslegst." : turnsAfter(state) ? " bleibt dir für später." : " kannst du trotzdem noch legen.") + " Frage danach nochmals um Rat."
}

// the points and what they are for
function gainText(own, built, lay, actions) {
    const parts = []
    let next = 0
    for (const item of own.items) {
        const raised = item.kind === "bauen", words = raised ? kindOf(built[next++].building).a : item.kind === "auftrag" ? "den Auftrag «" + orderById(item.order).name + "»" : item.kind === "dom" ? "den Dom" : RUBRIC_WORDS[item.rubric]
        const known = parts.find(part => part.words === words)
        if (known) known.points += item.points
        else parts.push({ at: parts.length, words: words, points: item.points, raised: raised, order: item.kind === "auftrag" })
    }
    parts.sort((a, b) => b.points - a.points || a.at - b.at)
    if (lay && built.length) {
        // The map next to it only shows what placing brings. So this states what comes on top.
        const main = parts.find(part => !part.raised && (part.order || part.points * 2 >= own.points))
        return "Lege hier und baue danach " + (actions.some(action => action.type === "tauschen") ? "mit Tausch " : "") + listText(built.map(action => kindOf(action.building).a))
            + ". Zusammen bringt dir das " + pointsText(own.points) + (main ? ", davon " + main.points + " für " + main.words : "") + "."
    }
    if (parts.length > 3) parts.splice(2, parts.length, { words: "anderes", points: sumOf(parts.slice(2).map(part => part.points)) })
    if (parts.length < 2) return parts.length ? "Das bringt dir " + pointsText(own.points) + " für " + parts[0].words + "." : ""
    return "Das bringt dir " + pointsText(own.points) + ": " + listText(parts.map(part => part.points + " für " + part.words)) + "."
}

// Why the suggestion builds nothing: { text, saves }. saves means: the sentence already advises saving up.
function waitingFor(state, help) {
    if (!buildsLeft(state)) return { text: "Beende deinen Zug.", saves: false }
    const options = buildOptions(state).filter(option => !option.reason), ready = options.filter(option => option.affordable || option.trade)
    if (!options.length) return { text: "Hier lässt sich gerade nichts bauen. Beende deinen Zug.", saves: false }
    if (!ready.length) return { text: turnsAfter(state) ? "Zum Bauen reicht dein Vorrat noch nicht." : "Zum Bauen reicht dein Vorrat nicht. Beende deinen Zug.", saves: false }
    if (!turnsAfter(state)) return { text: "Ein Bau lohnt sich nicht mehr, dein Vorrat zählt am Schluss. Beende deinen Zug.", saves: true }
    const goal = help.goalFor(state)
    return { text: goal && !ready.some(option => option.building === goal) ? "Spare deinen Vorrat für " + kindOf(goal).a + "." : "Baue jetzt nichts und spare deinen Vorrat.", saves: true }
}

// ---- What tips the balance ----

// Open forests and mountains in which a turn changes something: { kind, size, leads, grown, wider }. leads: the player is ahead, grown: their influence grows, wider: their area grows
function openRegions(facts, one) {
    const count = facts.state.players.length, before = createBoard(facts.state.tiles), seat = facts.seat, fresh = one.state.tiles.length > facts.state.tiles.length ? cellOf(one.state.placed.x, one.state.placed.y) : -1
    return allRegions(one.board).filter(region => region.open && !one.state.areas.some(area => area.key === region.key)).map(region => {
        const sums = influenceOf(one.board, region, count), leads = sums.every((sum, at) => at === seat || sum < sums[seat])
        return { kind: region.kind, size: region.size, leads: leads, grown: sums[seat] > influenceOf(before, region, count)[seat], wider: leads && region.size > 1 && region.cells.indexOf(fresh) >= 0 }
    })
}

// For each part of the evaluation one sentence after "but", or "" if it is not true here. What the other turn brings just as well does not speak for the suggestion.
const REASONS = {
    supply(facts) {
        const seat = facts.seat, more = facts.left ? income(facts.own.state, seat).map((amount, i) => amount - income(facts.other.state, seat)[i]) : null
        const kind = more && facts.built.find(one => { const goods = BALANCE.buildings[one.id].income; return sumOf(goods) > 0 && goods.every((amount, i) => amount === 0 || more[i] > 0) })
        return kind ? inside(kind.the) + " liefert dir danach jeden Zug " + listText(GOODS.filter((name, i) => BALANCE.buildings[kind.id].income[i] > 0)) : ""
    },
    area(facts) {
        const theirs = openRegions(facts, facts.other)
        const mine = openRegions(facts, facts.own).filter(one => (one.grown || one.wider) && !theirs.some(other => other.kind === one.kind && other.size >= one.size && (one.leads ? other.leads : other.grown)))
        if (!mine.length) return ""
        const best = mine.reduce((most, one) => one.size > most.size ? one : most), name = best.kind === "F" ? "Wald" : "Gebirge"
        return !best.grown ? "so wächst ein " + name + ", in dem du vorne liegst" : best.leads ? "so liegst du in einem offenen " + name + " vorne" : "so wächst dein Einfluss in einem offenen " + name
    },
    routes(facts) { return facts.left && facts.ways > 0 ? "so hast du mehr offene Wege für spätere Routen" : "" },
    orders(facts) {
        const seat = facts.seat, before = createBoard(facts.state.tiles), open = facts.own.state.orders.filter(order => order.done.indexOf(seat) < 0).concat(facts.own.state.players[seat].orders.filter(order => !order.done))
        const further = open.find(order => {
            const now = orderProgress(order.id, facts.own.later, seat, facts.own.board)
            return now.have < now.need && now.have > orderProgress(order.id, facts.other.later, seat, facts.other.board).have && now.have > orderProgress(order.id, facts.state, seat, before).have
        })
        return further ? "so kommst du beim Auftrag «" + orderById(further.id).name + "» weiter" : ""
    },
    stock(facts) {
        const own = sumOf(facts.own.goods), other = sumOf(facts.other.goods), points = sum => Math.floor(sum / BALANCE.goodsPerPoint)
        return facts.left ? own > other ? "so bleibt dir mehr Vorrat für später" : "" : points(own) > points(other) ? "so zählt dein Vorrat am Schluss mehr" : ""
    },
    goals(facts) {
        const goal = facts.goalFor(facts.own.state), cost = goal && costOf(facts.state, facts.seat, goal), missing = goods => sumOf(cost.map((amount, i) => Math.max(0, amount - goods[i])))
        // If the other turn builds the work itself, "more resources for it" is not an advantage.
        return goal && facts.other.state.works.some(work => work.id === goal && work.owner === null) && missing(facts.own.goods) < missing(facts.other.goods) ? "so behältst du mehr Rohstoffe für " + kindOf(goal).a : ""
    },
    village(facts) {
        const villages = one => one.state.tiles.filter(entry => entry.building !== null && entry.building.kind === "dorf" && entry.building.owner === facts.seat).length
        return facts.left && facts.built.some(kind => kind.id === "dorf") && villages(facts.own) > villages(facts.other) && openKinds(facts.own.state).some(kind => kind.from === "dorf") ? "aus dem Dorf kann später eine Stadt werden" : ""
    },
    mills(facts) {
        const mills = one => one.state.tiles.filter(entry => entry.building !== null && entry.building.kind === "muehle" && entry.building.owner === facts.seat)
        const worth = one => sumOf(mills(one).map(entry => Math.min(BALANCE.millCap, BALANCE.millPoints * AROUND[cellOf(entry.x, entry.y)].filter(cell => one.board.building[cell] === "hof").length)))
        return worth(facts.own) > worth(facts.other) ? mills(facts.own).length > 1 ? "so bringen deine Mühlen am Schluss mehr" : "so bringt deine Mühle am Schluss mehr" : ""
    },
    works(facts) {
        const worth = (one, id) => { const entry = one.state.tiles.find(tile => tile.building !== null && tile.building.kind === id && tile.building.owner === facts.seat); return entry ? finalOf(one.later, one.board, facts.seat, id, cellOf(entry.x, entry.y)).points : 0 }
        const work = facts.own.state.works.find(one => one.owner === facts.seat && worth(facts.own, one.id) > worth(facts.other, one.id))
        return work ? "so bringt " + inside(kindOf(work.id).the) + " am Schluss mehr" : ""
    },
    bank(facts) { return facts.left && bankTerms(facts.own.state).rates[0] < bankTerms(facts.other.state).rates[0] ? "so tauscht die Bank für dich künftig " + BALANCE.bankRateTrader + " gegen 1" : "" },
    rivals(facts) {
        const more = facts.other.others.map((points, seat) => ({ seat: seat, points: points })).filter(one => one.seat !== facts.seat && one.points > facts.own.others[one.seat]).sort((a, b) => b.points - a.points || a.seat - b.seat)[0]
        return more ? "dabei erhält auch " + facts.state.players[more.seat].name + " " + pointsText(more.points) : ""
    }
}

function because(state, own, built, help, saves) {
    let other = null
    for (const actions of help.others) {
        const one = outcome(state, actions)
        if (one.points > (other || own).points) other = one
    }
    if (!other) return ""
    const mine = help.weigh(own.state), theirs = help.weigh(other.state), done = one => sumOf(one.items.filter(isOrder).map(item => item.points)), abroad = one => sumOf(one.others) - one.points
    // Fulfilled contracts are already in the points, only started ones count here.
    mine.orders -= done(own)
    theirs.orders -= done(other)
    mine.rivals = -mine.rivals * abroad(own)
    theirs.rivals = -theirs.rivals * abroad(other)
    const gaps = Object.keys(REASONS).filter(key => !(saves && (key === "stock" || key === "goals"))).map((key, at) => ({ key: key, at: at, worth: mine[key] - theirs[key] }))
        .filter(gap => gap.worth >= LEAST).sort((a, b) => b.worth - a.worth || a.at - b.at)
    const facts = { state: state, seat: state.current, own: own, other: other, built: built.map(action => kindOf(action.building)), left: turnsAfter(state), ways: mine.ways - theirs.ways, goalFor: help.goalFor }
    for (const gap of gaps) {
        const text = REASONS[gap.key](facts)
        if (text) return (state.phase !== "legen" && built.length && !other.builds ? "Ohne Bau bekommst du" : (state.phase === "legen" ? "Ein anderer Zug" : built.length ? "Ein anderer Bau" : other.builds ? "Ein Bau" : "Ein Tausch") + " bringt") + " jetzt mehr Punkte, aber " + text + "."
    }
    return ""
}

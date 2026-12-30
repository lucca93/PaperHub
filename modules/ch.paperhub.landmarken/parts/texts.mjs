// Sentences and summaries for display. Number and word are already tied together in them, see tied in pages.mjs.

import { TILES, TERRAINS, LANDMARKS } from "../rules/tiles.mjs"
import { RUBRICS } from "../rules/balance.mjs"
import { kindOf } from "../rules/buildings.mjs"
import { orderById } from "../rules/orders.mjs"
import { goodsText, listText, pointsText } from "../rules/words.mjs"
import { cellOf, createBoard, influenceOf, pointOf, regionsAt } from "../rules/board.mjs"
import { openKinds } from "../rules/engine.mjs"
import { tied } from "./pages.mjs"

const MONTHS = ["Jan.", "Feb.", "März", "April", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]
const ENGLISH_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export { pointsText }

export function dateText(time, english = false) {
    const date = new Date(time), two = number => (number < 10 ? "0" : "") + number
    const month = (english ? ENGLISH_MONTHS : MONTHS)[date.getMonth()]
    return date.getDate() + (english ? " " : ". ") + month + ", " + two(date.getHours()) + ":" + two(date.getMinutes())
}

// ---- What a turn brings ----

// Points and resources of a player from a sequence of event lines: { points, goods: [h, s, n, g], others: [{ player, points }] }
export function gainsOf(items, player) {
    const gains = { points: 0, goods: [0, 0, 0, 0], others: [] }
    for (const item of items) {
        if (item.player === player) {
            gains.points += item.points || 0
            if (item.goods) for (let i = 0; i < 4; i++) gains.goods[i] += item.goods[i]
        } else if (item.points) {
            const other = gains.others.find(one => one.player === item.player)
            if (other) other.points += item.points
            else gains.others.push({ player: item.player, points: item.points })
        }
    }
    return gains
}

const isOrder = item => item.kind === "auftrag"

// what no longer fitted into storage, added up
function lostText(items) {
    const lost = [0, 1, 2, 3].map(good => items.reduce((sum, item) => sum + item.lost[good], 0)), amount = lost.reduce((sum, one) => sum + one, 0)
    return "Lager voll: " + goodsText(lost) + (amount === 1 ? " verfällt." : " verfallen.")
}

// a player's points by category, the largest first: [{ name, points }]
function rubricsOf(items, player) {
    return RUBRICS.map((rubric, at) => ({ at: at, name: rubric.name, points: items.filter(item => item.player === player && item.rubric === rubric.id).reduce((sum, item) => sum + (item.points || 0), 0) }))
        .filter(one => one.points).sort((a, b) => b.points - a.points || a.at - b.at)
}
// What the others receive on this turn and what for: with several items the categories, with one the sentence of the rule.
// Next to it there is a short version for fitLines, because several such sentences rarely fit.
function received(match, items, player) {
    return gainsOf(items, player).others.map(other => {
        const name = match.players[other.player].name, own = items.filter(item => item.player === other.player && item.points), rubrics = rubricsOf(items, other.player)
        const start = name + " erhält " + pointsText(other.points), short = start + " für " + listText(rubrics.map(one => one.name)) + "."
        if (own.length === 1) return [name + ": " + own[0].text, short]
        return rubrics.length === 1 ? short : [start + ", davon " + listText(rubrics.map(one => one.points + " für " + one.name)) + ".", short]
    })
}

const orderText = (match, item) => match.players[item.player].name + " erfüllt «" + orderById(item.order).name + "»: " + pointsText(item.points) + "."

// Why there were points: the sentences of the rules, contracts first, then those with the most points, at most most.
// After the most important own reason comes what others receive and what is lost. The sequence is also the priority.
// A line can have two versions, see fitLines.
export function reasonsOf(match, items, player, most) {
    const weight = item => (isOrder(item) ? 1000 : 0) + (item.points || 0)
    const own = items.map((item, at) => ({ item: item, at: at })).filter(one => one.item.player === player && (one.item.points || one.item.kind === "gebiet"))
        .sort((a, b) => weight(b.item) - weight(a.item) || a.at - b.at).slice(0, most).map(one => one.item.text)
    const lapsed = items.filter(item => item.player === player && item.kind === "verfall")
    const orders = items.filter(item => item.player !== player && isOrder(item)).map(item => [match.players[item.player].name + ": " + item.text, orderText(match, item)])
    return own.slice(0, 1).concat(orders, received(match, items.filter(item => !isOrder(item)), player), lapsed.length ? [lostText(lapsed)] : [], own.slice(1)).map(line => typeof line === "string" ? tied(line) : line.map(tied))
}

// As many sentences as fit into rows lines of about wide characters. Wide letters count double, names can consist of them.
// A sentence can come as a list of several versions, the most detailed first. If space is short, the next one applies to the longest.
// What still does not fit is dropped. What comes first has priority.
export function fitLines(lines, wide, rows, display = text => text) {
    const span = line => {
        const text = display(line)
        return text.length + (text.match(/[MWOQÄÖÜ]/g) || []).length
    }
    const needOf = text => Math.ceil(span(text) / wide)
    const forms = lines.map(line => [].concat(line))
    while (forms.reduce((sum, one) => sum + needOf(one[0]), 0) > rows) {
        const longest = forms.reduce((best, one) => one.length > 1 && (!best || span(one[0]) > span(best[0])) ? one : best, null)
        if (!longest) break
        longest.shift()
    }
    return forms.map(one => one[0]).filter(line => {
        const need = needOf(line)
        if (need > rows) return false
        rows -= need
        return true
    })
}

// The reasons for a played turn in rows lines, preceded by the sentences in first. If not all own reasons fit,
// the last line states how many points are still missing. This way the sum matches the number above.
export function reasonLines(match, items, player, most, wide, rows, first, display) {
    const own = items.filter(item => item.player === player && item.points), lines = (first || []).concat(reasonsOf(match, items, player, most))
    const missing = shown => {
        const left = shown.slice()
        return own.filter(item => {
            const at = left.indexOf(tied(item.text))
            if (at >= 0) left.splice(at, 1)
            return at < 0
        })
    }
    const all = fitLines(lines, wide, rows, display)
    if (!missing(all).length) return all
    const some = fitLines(lines, wide, rows - 1, display), rest = missing(some)
    return some.concat([tied("Dazu " + pointsText(rest.reduce((sum, item) => sum + item.points, 0)) + (rest.length === 1 ? " aus einem weiteren Grund." : " aus weiteren Gründen."))])
}

// cells that count for these lines: routes, areas and neighbours, each once
export function cellsOf(items) {
    const cells = []
    for (const item of items) if (item.cells && item.cells.length > 1) for (const cell of item.cells) if (!cells.some(one => one.x === cell.x && one.y === cell.y)) cells.push(cell)
    return cells
}

export function tradeText(plan) { return tied("Die Bank nimmt " + goodsText(plan.gives) + " und gibt " + goodsText(plan.gets) + ".") }

// A turn in sentences: deed names only what the player did, text also what others received from it and why.
// brief says the same in keywords, short omits what others received, except for the player whose turn it is now.
// Fulfilled contracts are named in the first three.
export function recapOf(match, entry) {
    const gains = gainsOf(entry.items, entry.player), name = match.players[entry.player].name, orders = entry.items.filter(isOrder)
    const nameOf = item => "«" + orderById(item.order).name + "»", own = orders.filter(item => item.player === entry.player), foreign = orders.filter(item => item.player !== entry.player)
    const tile = match.tiles.find(one => one.turn === entry.turn), built = match.tiles.filter(one => one.building && one.building.turn === entry.turn).map(one => one.building.kind)
    const deeds = []
    if (entry.items.some(item => item.kind === "merken")) deeds.push("merkt sich ein Plättchen")
    if (tile) deeds.push("legt «" + TILES[tile.tile].name + "»")
    for (const kind of built) deeds.push(kind === "stadt" ? "baut ein Dorf zur Stadt aus" : "baut " + kindOf(kind).a)
    const deed = tied(name + " " + (listText(deeds) || "ist am Zug") + (gains.points ? ": " + pointsText(gains.points) + "." : ".") + (own.length ? " Erfüllt: " + listText(own.map(nameOf)) + "." : ""))
    const text = tied([deed].concat(foreign.map(item => orderText(match, item)),
        received(match, entry.items.filter(item => !isOrder(item)), entry.player).map(line => typeof line === "string" ? line : line[0])).join(" "))
    const what = name + ": " + (listText(built.map(kind => kindOf(kind).name)) || (tile ? "«" + TILES[tile.tile].name + "»" : "kein Plättchen")) + ", " + pointsText(gains.points)
    const others = given => given.map(other => " (" + match.players[other.player].name + " +" + other.points + " für " + listText(rubricsOf(entry.items, other.player).map(one => one.name)) + ")").join("")
    const brief = what + (own.length ? ", erfüllt " + listText(own.map(nameOf)) : "") + foreign.map(item => ", " + match.players[item.player].name + " erfüllt " + nameOf(item)).join("") + others(gains.others)
    return { player: entry.player, turn: entry.turn, deed: deed, text: text, brief: tied(brief), short: tied(what + others(gains.others.filter(other => other.player === match.current))), points: gains.points }
}

// the turns of the others since the own last turn
export function recapsBefore(match) {
    return match.log.filter(entry => entry.turn < match.turn && entry.turn > match.turn - match.players.length).map(entry => recapOf(match, entry))
}

// at the start of the second-to-last round
export function closingText(match) { return "Danach zählen offene Gebiete" + (openKinds(match).some(kind => kind.id === "muehle") ? ", Mühlen" : "") + " und Vorrat." }

// own contracts that were completed at the end of the own last turn
export function doneBefore(match) {
    const entry = match.log.find(one => one.turn === match.turn - match.players.length)
    return (entry ? entry.items : []).filter(item => isOrder(item) && item.player === entry.player).map(item => tied("Du hast «" + orderById(item.order).name + "» erfüllt: " + pointsText(item.points) + "."))
}

// ---- Information about a tile ----

function landscapes(tile) {
    const names = []
    for (const letter of tile.edges) if (names.indexOf(TERRAINS[letter]) < 0) names.push(TERRAINS[letter])
    return names.join(", ")
}

// Benefit of a landmark in three words. kinds are the buildings of this game, it does not advertise others.
export function landmarkHint(id, kinds) {
    const building = LANDMARKS[id].building
    return building === null ? "Routen zählen mehr" : kinds.indexOf(building) >= 0 ? "Günstig für " + kindOf(building).name : ""
}

function landmarkText(id, kinds) {
    const mark = LANDMARKS[id], routes = kinds.some(kind => kindOf(kind).place || kindOf(kind).water)
    return mark.name + (mark.building && kinds.indexOf(mark.building) >= 0 ? ", günstig für " + kindOf(mark.building).a : "") + (mark.place && routes ? ". Ziel für Handelsrouten" : "")
}

// Everything worth knowing about a tile on the map. cells are cells that a row shows on the map.
export function tileCard(match, x, y) {
    const entry = match.tiles.find(one => one.x === x && one.y === y)
    if (!entry) return null
    const tile = TILES[entry.tile], board = createBoard(match.tiles), cell = cellOf(x, y), name = seat => match.players[seat].name, lines = []
    if (entry.building) {
        const building = kindOf(entry.building.kind)
        lines.push({ sign: building.work ? "werk" : "bauen", cells: [], text: building.name + " von " + name(entry.building.owner) + ". " + building.text })
    }
    if (tile.landmark) lines.push({ sign: "haken", cells: [], text: "Landmarke " + landmarkText(tile.landmark, openKinds(match).map(kind => kind.id)) + "." })
    for (const region of regionsAt(board, cell)) {
        const powers = influenceOf(board, region, match.players.length).map((power, seat) => power ? name(seat) + " " + power : "").filter(text => text)
        lines.push({
            sign: region.kind === "F" ? "gebiet-wald" : "gebiet-gebirge", cells: region.cells.map(pointOf),
            text: (region.kind === "F" ? "Wald" : "Gebirge") + " aus " + region.size + " Plättchen, " + (region.open === 0 ? "abgeschlossen" : region.open === 1 ? "1 Seite offen" : region.open + " Seiten offen")
                + ". " + (powers.length ? "Einfluss: " + powers.join(", ") + "." : "Noch ohne Einfluss.")
        })
    }
    for (const kind of ["strasse", "wasser"]) {
        const routes = match.routes.filter(route => route.kind === kind && (route.a === cell || route.b === cell))
        if (!routes.length) continue
        const points = routes.reduce((sum, route) => sum + route.points.reduce((all, one) => all + one, 0), 0), cells = []
        for (const route of routes) for (const one of route.path) if (cells.indexOf(one) < 0) cells.push(one)
        // Whoever later builds on an ownerless place enters the same path again. It remains one route.
        const count = routes.filter((route, at) => routes.findIndex(other => other.a === route.a && other.b === route.b) === at).length
        lines.push({
            sign: kind, cells: cells.map(pointOf),
            text: count + (kind === "strasse" ? " Handelsroute" : " Wasserroute") + (count === 1 ? "" : "n") + " ab hier, zusammen " + pointsText(points) + "."
        })
    }
    for (const line of lines) line.text = tied(line.text)
    return { x: x, y: y, entry: entry, name: tile.name, landscapes: landscapes(tile), by: entry.by < 0 ? "Startkarte" : "Gelegt von " + name(entry.by), lines: lines }
}

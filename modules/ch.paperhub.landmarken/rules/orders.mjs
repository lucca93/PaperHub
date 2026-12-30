// Contracts. An entry consists of id, name, sentence and progress.
//
// text(need)                      a sentence with the goal
// have(state, player, board)      achieved so far. board comes from createBoard(state.tiles)
// scenarios, lengths              suitability, everywhere if not given
// common                          false: only as an own contract. This way the common ones remain a race for the map.
// builds                          without one of these buildings it cannot be done
//
// The goals per game length are in balance.mjs under orderNeed.

import { TILES } from "./tiles.mjs"
import { BALANCE } from "./balance.mjs"
import { isOnLandmark, kindOf } from "./buildings.mjs"
import { AROUND, NEAR, NEUTRAL, allRegions, cellOf, createBoard, influenceOf, leadersOf, networks, placeOwner } from "./board.mjs"

const ownTiles = (state, player) => state.tiles.filter(entry => entry.building !== null && entry.building.owner === player)
const countOf = (state, player, kinds) => ownTiles(state, player).filter(entry => kinds.indexOf(entry.building.kind) >= 0).length
const ownRoutes = (state, player) => state.routes.filter(route => route.players.indexOf(player) >= 0)
const largest = numbers => numbers.reduce((most, number) => Math.max(most, number), 0)
const sum = numbers => numbers.reduce((total, number) => total + number, 0)
const kinds = list => list.filter((value, at) => list.indexOf(value) === at).length

// areas in which nobody has influence any more
function realms(state, player, board) {
    return allRegions(board).filter(region => leadersOf(influenceOf(board, region, state.players.length)).indexOf(player) >= 0)
}
const largestRealm = (state, player, board, kind) => largest(realms(state, player, board).filter(region => region.kind === kind).map(region => region.size))
// largest group of own buildings touching each other across the eight neighbouring cells
function largestGroup(state, player) {
    const open = {}
    let most = 0
    const cells = ownTiles(state, player).map(entry => cellOf(entry.x, entry.y))
    for (const cell of cells) open[cell] = true
    for (const cell of cells) {
        if (!open[cell]) continue
        const group = [cell]
        open[cell] = false
        for (let i = 0; i < group.length; i++) {
            for (const near of AROUND[group[i]]) if (open[near]) { open[near] = false; group.push(near) }
        }
        most = Math.max(most, group.length)
    }
    return most
}

function span(state, player) {
    const own = ownTiles(state, player)
    if (own.length < 2) return 0
    const width = numbers => Math.max.apply(null, numbers) - Math.min.apply(null, numbers)
    return Math.max(width(own.map(entry => entry.x)), width(own.map(entry => entry.y)))
}

function farmsAtMill(state, player, board) {
    return largest(ownTiles(state, player).filter(entry => entry.building.kind === "muehle")
        .map(entry => AROUND[cellOf(entry.x, entry.y)].filter(cell => board.building[cell] === "hof").length))
}

// longest row of own buildings, horizontal or vertical
function longestRow(state, player) {
    const own = {}
    let most = 0
    for (const entry of ownTiles(state, player)) own[cellOf(entry.x, entry.y)] = true
    for (const start of Object.keys(own)) for (const direction of [1, 2]) {
        let count = 1
        for (let near = NEAR[start * 4 + direction]; near >= 0 && own[near]; near = NEAR[near * 4 + direction]) count++
        most = Math.max(most, count)
    }
    return most
}

// most buildings around an own village or an own town
function busiestVillage(state, player, board) {
    return largest(ownTiles(state, player).filter(entry => entry.building.kind === "dorf" || entry.building.kind === "stadt")
        .map(entry => AROUND[cellOf(entry.x, entry.y)].filter(cell => board.building[cell] !== null).length))
}

function corners(state, player) {
    return kinds(ownTiles(state, player).filter(entry => entry.x !== 7 && entry.y !== 7).map(entry => (entry.x < 7 ? "w" : "o") + (entry.y < 7 ? "n" : "s")))
}

// most places on a connected road on which an own one also lies
function placesOnRoad(state, player, board) {
    return largest(networks(board, false).map(net => {
        const owners = net.map(cell => placeOwner(board, cell, false)).filter(owner => owner >= NEUTRAL)
        return owners.indexOf(player) >= 0 ? owners.length : 0
    }))
}

function landscapes(state, player) {
    return kinds(ownTiles(state, player).reduce((all, entry) => all.concat(TILES[entry.tile].edges.split("")), []))
}

// Self-placed tiles that bordered at least three others when placed. board.index follows the placing order.
function snugTiles(state, player, board) {
    return state.tiles.filter(entry => {
        if (entry.by !== player) return false
        const cell = cellOf(entry.x, entry.y), own = board.index[cell]
        let near = 0
        for (let d = 0; d < 4; d++) {
            const at = NEAR[cell * 4 + d] < 0 ? -1 : board.index[NEAR[cell * 4 + d]]
            if (at >= 0 && (own < 0 || at < own)) near++
        }
        return near >= 3
    }).length
}

function harboursOnWater(state, player, board) {
    return largest(networks(board, true).map(net => net.filter(cell => board.building[cell] === "hafen" && board.owner[cell] === player).length))
}

// Self-closed areas in which only others had the greatest influence. Whoever placed on the turn of the closing has closed it.
function closedForOthers(state, player) {
    return state.areas.filter(area => !area.open && area.players.indexOf(player) < 0 && state.tiles.some(entry => entry.turn === area.turn && entry.by === player)).length
}

// most foreign buildings around an own one
function besideOthers(state, player, board) {
    return largest(ownTiles(state, player).map(entry => AROUND[cellOf(entry.x, entry.y)].filter(cell => board.building[cell] !== null && board.owner[cell] !== player).length))
}

// trade routes in which two players are involved, even if the second only joined later
function sharedRoutes(state, player) {
    const same = (one, other) => one.kind === other.kind && one.a === other.a && one.b === other.b
    return ownRoutes(state, player).filter(route => state.routes.some(other => same(route, other) && other.players.some(seat => seat !== player))).length
}

// most own routes ending at one place
function busiestPlace(state, player) {
    const ends = {}
    for (const route of ownRoutes(state, player)) for (const cell of [route.a, route.b]) ends[cell] = (ends[cell] || 0) + 1
    return largest(Object.keys(ends).map(cell => ends[cell]))
}
const many = (need, one, more) => need === 1 ? one : need + " " + more
const WITH_FOREST = ["koenigreich", "fluss", "alpen", "kueste", "salz", "forst"], WITH_WATER = ["fluss", "kueste", "inseln"], WITH_MOUNTAIN = ["koenigreich", "alpen", "kueste", "salz", "forst"]

export const ORDERS = [
    { id: "siedler", name: "Siedler", common: false, builds: ["dorf"], text: need => "Besitze " + many(need, "ein Dorf oder eine Stadt", "Dörfer oder Städte") + ".",
      have: (state, player) => countOf(state, player, ["dorf", "stadt"]) },
    { id: "stadtherr", name: "Stadtrecht", builds: ["stadt"], text: need => "Besitze " + many(need, "eine Stadt", "Städte") + ".",
      have: (state, player) => countOf(state, player, ["stadt"]) },
    { id: "burgherr", name: "Burgherr", builds: ["burg"], text: need => "Besitze " + many(need, "eine Burg", "Burgen") + ".",
      have: (state, player) => countOf(state, player, ["burg"]) },
    { id: "kornkammer", name: "Kornkammer", common: false, builds: ["hof"], text: need => "Besitze " + many(need, "einen Bauernhof", "Bauernhöfe") + ".",
      have: (state, player) => countOf(state, player, ["hof"]) },
    { id: "waldwirt", name: "Waldwirtschaft", common: false, builds: ["saegewerk"], scenarios: WITH_FOREST, text: need => "Besitze " + many(need, "ein Sägewerk", "Sägewerke") + ".",
      have: (state, player) => countOf(state, player, ["saegewerk"]) },
    { id: "steinhauer", name: "Steinhauer", common: false, builds: ["steinbruch"], scenarios: WITH_MOUNTAIN, text: need => "Besitze " + many(need, "einen Steinbruch", "Steinbrüche") + ".",
      have: (state, player) => countOf(state, player, ["steinbruch"]) },
    { id: "handelsnetz", name: "Handelsnetz", common: false, text: need => "Sei an " + many(need, "einer Handelsroute", "Handelsrouten") + " beteiligt.",
      have: (state, player) => ownRoutes(state, player).length },
    { id: "fernweg", name: "Fernweg", scenarios: ["koenigreich", "fluss", "alpen", "kueste", "inseln", "forst"], text: need => "Sei an einer Handelsroute über mindestens " + need + " Plättchen beteiligt.",
      have: (state, player) => largest(ownRoutes(state, player).map(route => route.length)) },
    { id: "seefahrer", name: "Seefahrer", common: false, builds: ["hafen"], scenarios: WITH_WATER, text: need => "Besitze " + many(need, "einen Hafen", "Häfen") + ".",
      have: (state, player) => countOf(state, player, ["hafen"]) },
    { id: "wasserweg", name: "Wasserweg", scenarios: WITH_WATER, text: need => "Sei an " + many(need, "einer Wasserroute", "Wasserrouten") + " beteiligt.",
      have: (state, player) => ownRoutes(state, player).filter(route => route.kind === "wasser").length },
    { id: "waldhueter", name: "Waldhüter", scenarios: ["koenigreich", "fluss", "alpen", "kueste", "salz"], text: need => "Habe den grössten Einfluss in einem Wald aus mindestens " + need + " Plättchen.",
      have: (state, player, board) => largestRealm(state, player, board, "F") },
    { id: "bergvogt", name: "Bergvogt", scenarios: ["koenigreich", "alpen"], text: need => "Habe den grössten Einfluss in einem Gebirge aus mindestens " + need + " Plättchen.",
      have: (state, player, board) => largestRealm(state, player, board, "B") },
    { id: "schutzherr", name: "Schutzherr", text: need => "Baue auf " + many(need, "einer Landmarke", "Landmarken") + " das passende Gebäude.",
      have: (state, player) => ownTiles(state, player).filter(entry => isOnLandmark(entry.building.kind === "stadt" ? "dorf" : entry.building.kind, TILES[entry.tile])).length },
    { id: "vielfalt", name: "Vielfalt", common: false, text: need => "Besitze " + need + " verschiedene Arten von Gebäuden, Meisterwerke nicht mitgezählt.",
      have: (state, player) => kinds(ownTiles(state, player).map(entry => entry.building.kind).filter(kind => !kindOf(kind).work)) },
    { id: "speicher", name: "Volle Speicher", text: need => "Habe am Ende eines Zuges " + need + " Rohstoffe im Lager.",
      have: (state, player) => sum(state.players[player].goods) },
    { id: "schatzkammer", name: "Schatzkammer", text: need => "Habe am Ende eines Zuges " + need + " Gold im Lager.",
      have: (state, player) => state.players[player].goods[3] },
    { id: "grenzstein", name: "Grenzstein", scenarios: WITH_MOUNTAIN, text: need => "Habe beim Schliessen " + many(need, "eines Gebiets", "Gebieten") + " ab " + BALANCE.areaMinimum + " Plättchen den grössten Einfluss.",
      have: (state, player) => state.areas.filter(area => !area.open && area.players.indexOf(player) >= 0).length },
    { id: "muellerin", name: "Mahlrecht", builds: ["muehle", "hof"], text: need => "Besitze eine Mühle mit " + many(need, "einem Bauernhof", "Bauernhöfen") + " auf den Nachbarfeldern.",
      have: farmsAtMill },
    { id: "nachbarn", name: "Gute Nachbarn", text: need => "Besitze " + need + " Gebäude, die sich berühren, auch über Eck.",
      have: largestGroup },
    { id: "weitsicht", name: "Weites Land", text: need => "Zwei deiner Gebäude liegen " + need + " Felder auseinander, waagrecht oder senkrecht.",
      have: span },
    { id: "bauherr", name: "Bauherr", common: false, text: need => "Besitze " + need + " Gebäude.",
      have: (state, player) => ownTiles(state, player).length },
    { id: "baukunst", name: "Baukunst", common: false, text: need => "Erreiche " + need + " Punkte in der Rubrik Gebäude.",
      have: (state, player) => state.players[player].tally.gebaeude },
    { id: "haeuserzeile", name: "Häuserzeile", text: need => need + " deiner Gebäude stehen in einer Reihe, waagrecht oder senkrecht und ohne Lücke.",
      have: longestRow },
    { id: "dorfplatz", name: "Dorfplatz", builds: ["dorf"], text: need => "Rund um eines deiner Dörfer oder eine deiner Städte stehen " + need + " Gebäude, auch fremde.",
      have: busiestVillage },
    { id: "vierwinde", name: "Vier Winde", text: need => "Besitze Gebäude in " + (need === 4 ? "allen" : need + " der") + " vier Ecken der Karte. Die mittlere Zeile und Spalte zählen nicht.",
      have: corners },
    { id: "marktweg", name: "Marktweg", text: need => "Eine zusammenhängende Strasse verbindet " + need + " Orte, einer davon gehört dir.",
      have: placesOnRoad },
    { id: "landvogt", name: "Landvogt", scenarios: WITH_FOREST, text: need => "Habe in " + need + " Gebieten ab " + BALANCE.areaMinimum + " Plättchen gleichzeitig den grössten Einfluss.",
      have: (state, player, board) => realms(state, player, board).filter(region => region.size >= BALANCE.areaMinimum).length },
    { id: "landeskunde", name: "Landeskunde", lengths: ["kurz", "mittel"], text: need => "Deine Gebäude stehen auf " + need + " verschiedenen Landschaften. Jede Seite eines Plättchens zählt.",
      have: landscapes },
    { id: "genauigkeit", name: "Gute Augen", text: need => "Lege " + many(need, "ein Plättchen", "Plättchen") + " so, dass " + (need === 1 ? "es" : "jedes") + " an mindestens 3 andere grenzt.",
      have: snugTiles },
    { id: "heimathafen", name: "Heimathafen", builds: ["hafen"], scenarios: WITH_WATER, text: need => "An einem zusammenhängenden Gewässer liegen " + need + " deiner Häfen.",
      have: harboursOnWater },
    { id: "grenzstreit", name: "Grenzstreit", scenarios: WITH_FOREST, text: need => "Schliesse " + many(need, "ein Gebiet", "Gebiete") + ", in dem nur andere den grössten Einfluss haben.",
      have: closedForOthers },
    { id: "grenznachbar", name: "Zaungäste", text: need => "Rund um eines deiner Gebäude " + (need === 1 ? "steht ein fremdes" : "stehen " + need + " fremde") + ", auch über Eck.",
      have: besideOthers },
    { id: "landundwasser", name: "Land und Wasser", scenarios: WITH_WATER, text: need => "Sei an " + many(need, "einer Strassenroute", "Strassenrouten") + " und an " + many(need, "einer Wasserroute", "Wasserrouten") + " beteiligt.",
      have: (state, player) => Math.min.apply(null, ["strasse", "wasser"].map(kind => ownRoutes(state, player).filter(route => route.kind === kind).length)) },
    { id: "handelspartner", name: "Handelspartner", text: need => "Teile " + many(need, "eine Handelsroute", "Handelsrouten") + " mit einer anderen Person.",
      have: sharedRoutes },
    { id: "knotenpunkt", name: "Knotenpunkt", text: need => "An einem Ort enden " + need + " deiner Handelsrouten.",
      have: busiestPlace }
]

const BY_ID = {}
ORDERS.forEach(order => { BY_ID[order.id] = order })

export function orderById(id) { return typeof id === "string" && BY_ID.hasOwnProperty(id) ? BY_ID[id] : null }

export function suits(order, scenario, length) {
    return (!order.scenarios || order.scenarios.indexOf(scenario) >= 0) && (!order.lengths || order.lengths.indexOf(length) >= 0)
}

export function needOf(id, length) { return BALANCE.orderNeed[id][["kurz", "mittel", "lang"].indexOf(length)] }

export function orderText(id, length) { return BY_ID[id].text(needOf(id, length)) }

// Progress of a contract. have can be larger than need. board saves time when checking many contracts.
export function orderProgress(id, state, player, board) {
    return { have: BY_ID[id].have(state, player, board || createBoard(state.tiles)), need: needOf(id, state.setup.length) }
}

// Distributes different contracts: { common: [id], own: [[id] per player] }
// common is the number of common ones, own the number of own ones per seat. allowed: permitted buildings, all if not given
export function dealOrders(random, scenario, length, common, own, allowed) {
    const canBuild = id => !allowed || (BY_ID[id].builds || []).every(kind => allowed.indexOf(kind) >= 0)
    const mixed = random.shuffle(ORDERS.filter(order => suits(order, scenario, length)).map(order => order.id)).filter(canBuild)
    const shared = mixed.filter(id => BY_ID[id].common !== false).slice(0, common), rest = mixed.filter(id => shared.indexOf(id) < 0)
    return { common: shared, own: own.map(count => rest.splice(0, count)) }
}

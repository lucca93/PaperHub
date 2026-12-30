// Trade: who is there right now, what is on the table, prices, cash, standing.
//
// The offer of a visit follows solely from the seed, the trader and the visiting day. So nothing has to be saved before the first deal,
// afterwards it is in trade[id] = { day, money, stock, sum, back, made }:
//   day: first day of the visit · money: cash · stock: [{ item }|{ use|mat|ammo, n }|{ plan }|{ bundle: "w"|"g", item, price }], best: true for exclusive goods
//   sum: turnover of all time · back: things sold last [{ item|use|mat|ammo, n, price }] · made: slots already laid out
//
// Prices: buying never costs less than TRADE.buyMin of the value (everyday items TRADE.everydayMin), selling never yields more than TRADE.sellMax. In between, standing, trade station, values, research and flags take effect.
import { chance, clamp, isWhole, nextId, plural, quoted, seedFrom, thousands, weighted, whole } from "./kern.mjs"
import { LV_MAX } from "./balance/grund.mjs"
import { REP_RANKS } from "./balance/auftrag.mjs"
import { CUSTOM, ROOM_MAX, STATION_PRICE, STATION_PURSE, STATION_STOCK, STILLE_FROM, TRADE, TRADER_RATE } from "./balance/basis.mjs"
import { EQUIP, GEAR, MATS, USES, mat, use } from "./data/ausruestung.mjs"
import { AMMO, WEAPONS, ammoOf, weapon } from "./data/waffen.mjs"
import { unique } from "./data/besonderes.mjs"
import { perk, stageOf, storeSize } from "./data/basis.mjs"
import { opensNames, plan, rollPlan } from "./data/plaene.mjs"
import { faction } from "./data/fraktionen.mjs"
import { NOTES, TRADERS, trader } from "./data/haendler.mjs"
import { checkItem, compareItems, itemName, itemView, makeGear, makeWeapon, powerOf, rarityOf, rollItem, valueOf } from "./gegenstand.mjs"
import { heroStats, slotName, slotsFor } from "./held.mjs"
import { mountsOf } from "./inventar.mjs"
import { FULL, ammoWorth, bare, coins, fullWorth, gearLevel, give, learnPlan, lookUp, repairCost, repairCut, shortOf, takeOut, takeOutReason, useWorth, worthOf } from "./handwerk.mjs"

const busy = d => d.battle ? "Mitten im Kampf ist dafür keine Zeit." : d.trip ? "Das geht nur in der Basis." : ""
const listed = names => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " und " + names[names.length - 1]
const flagOf = (state, id) => { const value = state.world.flags[id]; return value === undefined ? 0 : value }

// ---- Standing and visits

const sumOf = (state, id) => state.trade[id] ? state.trade[id].sum || 0 : 0
export function standingOf(state, id) {
    const one = trader(id), value = one.faction ? state.quests.rep[one.faction] || 0 : sumOf(state, id)
    let at = 0
    for (let i = 1; i < REP_RANKS.length; i++) if (value >= (one.faction ? REP_RANKS[i].at : CUSTOM[i])) at = i
    return at
}
// Does The silence come at all? Through its event or at the latest with STILLE_FROM
export const isKnown = (state, id) => id !== "stille" || flagOf(state, "stille") === 1 || state.hero.level >= STILLE_FROM
// Visit today: { here, always, known, day: first day, left: this many days left, next: days until the next visit (0 = here) }
export function visitOf(state, id) {
    const rate = TRADER_RATE[id], phase = seedFrom(state.seed, "besuch:" + id), shift = phase % rate.every, block = Math.floor((state.day + shift) / rate.every), known = isKnown(state, id)
    const roams = rate.station > ROOM_MAX, always = rate.rare === 1 || stageOf(state.base, "handel") >= rate.station || (roams && perk(state.base, "visits") > 0), turn = at => always || (at + (phase >>> 8)) % rate.rare === 0
    let next = 0
    if (!turn(block)) for (let i = 1; i <= rate.rare; i++) if (turn(block + i)) { next = (block + i) * rate.every - shift - state.day; break }
    return { here: known && turn(block), always, known, day: Math.max(0, block * rate.every - shift), left: (block + 1) * rate.every - shift - state.day, next }
}

// ---- Goods

const VIRTUAL = 900000000                                 // Ids on the table. Real ones only exist upon purchase
const bands = {}
// Average and highest value of all weapons or clothing of one level and rarity
function bandOf(kind, lv, rar) {
    const key = kind + lv + ":" + rar
    if (!bands[key]) {
        const d = { rng: 1, nextId: 1 }, values = (kind === "w" ? WEAPONS : GEAR).filter(one => one.from <= lv).map(one => loadedWorth(kind === "w" ? makeWeapon(d, { base: one.id, lv, rar }) : makeGear(d, { base: one.id, lv, rar })))
        bands[key] = { mean: values.reduce((n, one) => n + one, 0) / values.length, top: values.reduce((n, one) => Math.max(n, one), 0) }
    }
    return bands[key]
}
function loadedWorth(item) { return valueOf(item) + (item.k === "w" && weapon(item.base).ammo ? item.rounds * ammoWorth(weapon(item.base).ammo) : 0) }
// Price of a bundle before all bonuses, and high enough that even the best content cannot be resold at a profit
function bundlePrice(kind, lv, ranks) {
    let mean = 0, top = 0
    for (const rar of ranks) { const band = bandOf(kind, lv, rar); mean += band.mean / ranks.length; top = Math.max(top, band.top) }
    return { price: Math.ceil(mean * TRADE.bundle), floor: Math.ceil(top * TRADE.sellMax) }
}
// One ware for a slot, or null if it does not exist at this level yet. The result follows only from the key and is therefore cached,
// otherwise the same ware would be rolled anew on every view
let kept = {}, keptCount = 0
function offerFor(state, id, one, day, stock) {
    const plans = one.slot.k === "plan" ? state.base.known.concat(stock.filter(each => each.plan).map(each => each.plan)) : [], name = [state.seed, id, day, one.key, gearLevel(state)].concat(plans).join(":")
    if (kept[name] === undefined) {
        if (keptCount >= 160) { kept = {}; keptCount = 0 }
        const made = makeOffer(state, id, one.slot, one.key, day, plans)
        kept[name] = made && one.best ? Object.assign(made, { best: true }) : made
        keptCount++
    }
    return kept[name]
}
function makeOffer(state, id, slot, key, day, plans) {
    const d = { rng: seedFrom(state.seed, id + ":" + day + ":" + key), nextId: VIRTUAL + TRADERS.indexOf(trader(id)) * 10000 + ({ s: 0, b: 1000, e: 2000, u: 3000 })[key[0]] + (Number(key.slice(1)) || 0) * 10 }, lv = gearLevel(state)
    const some = (ids, table) => { const open = ids.filter(one => table(one).from === undefined || table(one).from <= lv + 2); return open.length ? open[Math.min(open.length - 1, whole(d, 0, open.length - 1))] : null }
    const amount = () => Math.round(whole(d, slot.n[0], slot.n[1]) * (1 + TRADE.goodsGrow * (lv - 1)))
    if (slot.k === "item") {
        const at = clamp(lv + whole(d, TRADE.levels[0], TRADE.levels[1]) + (slot.up || 0), 1, LV_MAX), item = rollItem(d, Object.assign({}, slot.wish, { lv: at, exact: true })) || (slot.or ? rollItem(d, Object.assign({}, slot.or, { lv: at, exact: true })) : null)
        return item ? { item } : null
    }
    if (slot.k === "use") { const one = some(slot.ids, use); return one ? { use: one, n: whole(d, slot.n[0], slot.n[1]) } : null }
    if (slot.k === "mat") { const one = some(slot.ids, mat); return one ? { mat: one, n: amount() } : null }
    if (slot.k === "ammo") { const one = some(slot.ids, ammoOf); return { ammo: one, n: amount() * ammoOf(one).n } }
    if (slot.k === "plan") { const one = rollPlan(d, { lv, kind: slot.kind, known: plans }); return one ? { plan: one } : null }
    if (slot.k === "unique") return { item: makeGear(d, { uq: slot.uq, lv }) }
    const kind = chance(d, 50) ? "w" : "g", rar = slot.rar[whole(d, 0, slot.rar.length - 1)]
    return { bundle: kind, item: rollItem(d, { kinds: [kind], lv, minRar: rar, maxRar: rar, exact: true }), ranks: slot.rar, lv }
}
const owns = (state, uq) => state.stash.items.some(one => one.uq === uq) || EQUIP.some(slot => state.hero.equip[slot] && state.hero.equip[slot].uq === uq)
function slotsNow(state, id, s, day) {
    const one = trader(id), rank = standingOf(state, id), out = one.stock.map((slot, i) => ({ key: "s" + i, slot, best: false })), rule = s.rules.vorrang
    const more = perk(state.base, "stock") + STATION_STOCK[stageOf(state.base, "handel")] + TRADE.rankStock[rank] + (rule ? rule.more : 0)
    if (rank >= TRADE.exclusive) one.best.forEach((slot, i) => out.push({ key: "b" + i, slot, best: true }))
    for (let i = 0; i < more; i++) out.push({ key: "e" + i, slot: one.extra[i % one.extra.length], best: false })
    if (id === "oda" && gearLevel(state) >= unique("u_glocke").from && !owns(state, "u_glocke") && chance({ rng: seedFrom(state.seed, "uhr:" + day) }, TRADE.unique)) out.push({ key: "uhr", slot: { k: "unique", uq: "u_glocke" }, best: true })
    return out
}
export function purseMax(state, id, s) {
    const rule = (s || heroStats(state, { weapons: false })).rules.kasse
    return Math.round((TRADE.purse + TRADE.purseLv * (gearLevel(state) - 1)) * TRADER_RATE[id].purse * (1 + STATION_PURSE[stageOf(state.base, "handel")] / 100) * (1 + (rule ? rule.more : 0) / 100))
}
// Today's table. If your standing grows in the middle of a visit, goods are added, nothing disappears
export function tableOf(state, id, s) {
    const visit = visitOf(state, id), saved = state.trade[id], same = saved && saved.day === visit.day, stats = s || heroStats(state, { weapons: false })
    const table = same ? { day: saved.day, money: saved.money, stock: saved.stock.slice(), sum: saved.sum || 0, back: (saved.back || []).slice(), made: (saved.made || []).slice() } : { day: visit.day, money: purseMax(state, id, stats), stock: [], sum: sumOf(state, id), back: [], made: [] }
    for (const one of slotsNow(state, id, stats, visit.day)) {
        if (table.made.indexOf(one.key) >= 0) continue
        const offer = offerFor(state, id, one, visit.day, table.stock)
        table.made.push(one.key)
        if (offer) table.stock.push(offer)
    }
    return table
}

// ---- Prices

// Everything that shifts your prices: { total, lines: [{ name, n }], cut }. cut: your forge's discount on repairs, −1 without a forge
export function priceTerms(state, id, s) {
    const one = trader(id), rank = standingOf(state, id), lines = [], add = (name, n) => { if (n) lines.push({ name, n }) }, flag = one.favour ? flagOf(state, one.favour.flag) : 0
    add("Ansehen: " + REP_RANKS[rank].name, TRADE.rankPrice[rank])
    add("Handelsstation", STATION_PRICE[stageOf(state.base, "handel")])
    const all = (s || heroStats(state, { weapons: false })).all
    add("Glück, Talente und Ausrüstung", Math.round(all.handel || 0))
    add("Händlerfunk", perk(state.base, "trade"))
    if (one.favour && one.favour.up.indexOf(flag) >= 0) add("Du hast geholfen", TRADE.favour[1])
    if (one.favour && one.favour.down.indexOf(flag) >= 0) add("Nachtragend", TRADE.favour[0])
    return { total: lines.reduce((n, each) => n + each.n, 0), lines, cut: stageOf(state.base, "schmiede") ? repairCut(state, all) : -1 }
}
const cheaper = total => 1 / Math.max(0.5, 1 + total / 100)
// Purchase price for n units of a ware
export function buyPrice(id, terms, offer, n) {
    const rate = TRADER_RATE[id].buy, daily = !offer.item, factor = Math.max(daily ? TRADE.everydayMin : TRADE.buyMin, rate * (daily ? TRADE.everyday : 1) * cheaper(terms.total))
    if (offer.bundle) { const price = bundlePrice(offer.bundle, offer.lv, offer.ranks); return Math.max(price.floor, Math.ceil(price.price * cheaper(terms.total))) }
    if (offer.plan) return Math.ceil((TRADE.plan + TRADE.planLv * plan(offer.plan).from) * rate * cheaper(terms.total))
    if (offer.item) return Math.ceil(loadedWorth(offer.item) * factor)
    return Math.ceil(goodsWorth(offer) * n * factor)
}
function goodsWorth(what) { return what.use ? useWorth(what.use) : what.mat ? mat(what.mat).value : ammoWorth(what.ammo) }
const goodsPart = what => what.use ? "uses" : what.mat ? "mats" : "ammo"
const goodsName = what => what.use ? use(what.use).name : what.mat ? mat(what.mat).name : ammoOf(what.ammo).name
const goodsArt = what => what.use ? "dinge/" + what.use + ".png" : what.mat ? "dinge/mat_" + what.mat + ".png" : "dinge/ammo_" + what.ammo + ".png"
const goodsId = what => what.use || what.mat || what.ammo
const hasOne = (list, value) => list === true || (Array.isArray(list) && list.indexOf(value) >= 0)
const rarOf = item => item.k === "m" ? item.q - 1 : item.rar
// Goods to the trader's taste. what: item or { use|mat|ammo }
export function isLiked(id, what) {
    const likes = trader(id).likes
    if (!what.k) return what.use ? hasOne(likes.uses, what.use) : what.mat ? hasOne(likes.mats, what.mat) : hasOne(likes.ammo, what.ammo)
    return hasOne(likes.kinds, what.k) || (what.k === "w" && hasOne(likes.classes, weapon(what.base).cls)) || (likes.minRar !== undefined && rarOf(what) >= likes.minRar) || (likes.worn === true && what.k !== "m" && valueOf(what) < valueOf(Object.assign({}, what, { dur: 1e4 })) * 0.8)
}
// "" or why they never buy this
function unwanted(id, what) {
    const one = trader(id), wont = one.wont
    if (!wont) return ""
    return what.k && hasOne(wont.kinds, what.k) && (wont.maxRar === undefined || rarOf(what) <= wont.maxRar) ? one.wontText : ""
}
// The same with a sentence from the trader in front, for the refusal itself
const turnedDown = (state, id, what) => { const text = unwanted(id, what); return text ? say(state, id, "no") + " " + text : "" }
const worthless = (state, id) => say(state, id, "no") + " Das ist weniger wert als eine Marke. Biete mehr davon an."
const sellRate = (id, terms, what) => Math.min(TRADE.sellMax, TRADER_RATE[id].sell * Math.max(0.5, 1 + (terms.total + (isLiked(id, what) ? TRADE.liked : 0)) / 100))
// Sale price. Attached modules stay with you and do not count. Whoever has a forge does not have to repair damaged things first:
// the trader pays at least as much as would be left after the repair and its cost
export function sellPrice(id, terms, what, n) {
    if (!what.k) return Math.floor(goodsWorth(what) * n * sellRate(id, terms, what))
    const worth = worthOf(what), now = Math.floor(worth * sellRate(id, terms, what)), full = what.k === "m" || terms.cut < 0 ? worth : fullWorth(what)
    return full <= worth ? now : Math.max(now, Math.floor(full * sellRate(id, terms, Object.assign({}, what, { dur: 1e4 }))) - repairCost(bare(what), terms.cut).money)
}

// ---- Actions

function say(state, id, list) { const lines = trader(id)[list]; return lines[seedFrom(state.seed, list + id + state.day + ":" + sumOf(state, id)) % lines.length] }
function closed(state, id) {
    const one = trader(id)
    if (!one) return "Hier handelt niemand unter diesem Namen."
    const refused = busy(state), visit = refused ? null : visitOf(state, id)
    if (refused) return refused
    if (!visit.known) return "Hier handelt niemand unter diesem Namen."
    if (!visit.here) return one.name + " ist unterwegs. Wieder hier in " + plural(visit.next, "Tag", "Tagen") + "."
    return standingOf(state, id) === 0 ? one.name + " handelt nicht mit dir. Zuerst muss " + (one.faction ? "dein Ruf bei " + reputeOf(one.faction) : "dein Ruf") + " besser werden." : ""
}
function reputeOf(id) { return ({ gilde: "der Kettengilde", ziegel: "dem Ziegelbund", lampe: "dem Lampenorden", wacht: "der Grauen Wacht" })[id] || faction(id).name }
const withRealIds = (d, item) => {
    const own = Object.assign({}, item, { id: nextId(d) })
    if (own.mods) { own.mods = Object.assign({}, own.mods); for (const slot of Object.keys(own.mods)) if (own.mods[slot]) own.mods[slot] = Object.assign({}, own.mods[slot], { id: nextId(d) }) }
    return own
}
const HUGE = 1e9                                       // there are no more units or tokens than that
const isFull = state => state.stash.items.length >= storeSize(state.base)
const lacking = (goods, money) => shortOf(goods, { money, mats: {} })
const act = run => ({ parts: ["trade", "goods", "stash", "base"], run(d, action, out) {
    const refused = closed(d, action.trader)
    if (refused) return refused
    const table = tableOf(d, action.trader)
    d.trade[action.trader] = table
    return run(d, action, out, table)
} })
export const ACTIONS = {
    "handel.kaufen": act((d, action, out, table) => {
        const id = action.trader, offer = isWhole(action.at, 0, table.stock.length - 1) ? table.stock[action.at] : null, n = action.n === undefined ? 1 : action.n
        if (!offer) return "Das liegt nicht mehr auf dem Tisch."
        if (!isWhole(n, 1, offer.n || 1)) return offer.n ? "Zwischen 1 und " + thousands(offer.n) + "." : "Davon gibt es nur eines."
        if (offer.plan && d.base.known.indexOf(offer.plan) >= 0) return "Diesen Bauplan kennst du schon."
        if (offer.item && isFull(d)) return FULL
        const money = buyPrice(id, priceTerms(d, id), offer, n), short = lacking(d.goods, money)
        if (short) return short
        d.goods.money -= money
        table.money += money
        table.sum += money
        const line = say(d, id, "sold")
        let item = null, text = ""
        if (offer.item) {
            item = withRealIds(d, offer.item)
            d.stash.items.push(item)
            text = offer.bundle ? "Im Bündel: " + quoted(itemName(item)) + ", " + rarityOf(item).name + "." : quoted(itemName(item)) + " gekauft für " + coins(money) + "."
        } else if (offer.plan) text = "Bauplan gekauft für " + coins(money) + "."
        else { give(d.goods[goodsPart(offer)], goodsId(offer), n); text = thousands(n) + " × " + goodsName(offer) + " gekauft für " + coins(money) + "." }
        if (offer.n && offer.n > n) table.stock[action.at] = Object.assign({}, offer, { n: offer.n - n })
        else table.stock.splice(action.at, 1)
        out.push({ kind: "kauf", trader: id, money, n, item, use: offer.use || null, mat: offer.mat || null, ammo: offer.ammo || null, plan: offer.plan || null, bundle: !!offer.bundle, text, say: line })
        if (offer.plan) learnPlan(d, offer.plan, out)
    }),
    "handel.verkaufen": act((d, action, out, table) => {
        const id = action.trader, terms = priceTerms(d, id), sold = []
        if (action.ids !== undefined) {
            const items = takeOut(d, action.ids, "verkaufen")
            if (typeof items === "string") return items
            for (const item of items) { const refused = turnedDown(d, id, item); if (refused) return refused; const own = Object.assign({}, item, item.k === "w" ? { mods: emptied(item.mods), rounds: 0 } : {}); sold.push({ item: own, n: 1, price: sellPrice(id, terms, item, 1) }) }
        } else {
            const what = goodsWish(action), n = action.n === undefined ? 1 : action.n
            const wrong = amountReason(d.goods, what, n)
            if (wrong) return wrong
            const own = d.goods[goodsPart(what)]
            own[goodsId(what)] -= n
            if (!own[goodsId(what)]) delete own[goodsId(what)]
            sold.push(Object.assign({}, what, { n, price: sellPrice(id, terms, what, n) }))
        }
        const asked = sold.reduce((n, one) => n + one.price, 0), line = say(d, id, "bought")
        if (!asked) return worthless(d, id)
        if (asked > table.money && !(action.accept && table.money > 0)) return table.money > 0 ? trader(id).name + " hat nur noch " + coins(table.money) + ", verlangt wären " + thousands(asked) + "." : "Die Kasse ist leer. " + say(d, id, "poor")
        let left = table.money
        for (const one of sold) { one.price = Math.min(left, one.price); left -= one.price }
        const money = table.money - left
        table.money = left
        table.sum += money
        d.goods.money += money
        table.back = sold.slice().reverse().concat(table.back).slice(0, TRADE.back)
        const count = sold[0].item ? sold.length : sold[0].n
        out.push({ kind: "verkauf", trader: id, money, n: count, text: (sold[0].item ? (count === 1 ? quoted(itemName(sold[0].item)) : plural(count, "Stück", "Stücke")) : thousands(count) + " × " + goodsName(sold[0])) + " verkauft für " + coins(money) + ".", say: line })
    }),
    "handel.zurueck": act((d, action, out, table) => {
        const one = isWhole(action.at, 0, table.back.length - 1) ? table.back[action.at] : null, id = action.trader
        if (!one) return "Das ist schon weiterverkauft."
        if (one.item && isFull(d)) return FULL
        const short = lacking(d.goods, one.price)
        if (short) return short
        d.goods.money -= one.price
        table.money += one.price
        table.sum = Math.max(0, table.sum - one.price)
        table.back.splice(action.at, 1)
        if (one.item) d.stash.items.push(one.item)
        else give(d.goods[goodsPart(one)], goodsId(one), one.n)
        out.push({ kind: "rueckkauf", trader: id, money: one.price, text: (one.item ? quoted(itemName(one.item)) : thousands(one.n) + " × " + goodsName(one)) + " zurückgekauft für " + coins(one.price) + "." })
    })
}
function emptied(mods) { const out = {}; for (const slot of Object.keys(mods)) out[slot] = null; return out }
// Exactly one of use, mat, ammo, otherwise null
function goodsWish(action) {
    if (action.use !== undefined) return lookUp(use, action.use) ? { use: action.use } : null
    if (action.mat !== undefined) return lookUp(mat, action.mat) ? { mat: action.mat } : null
    return lookUp(ammoOf, action.ammo) ? { ammo: action.ammo } : null
}
// "" or why nothing of this amount can be sold
function amountReason(goods, what, n) {
    const have = what ? goods[goodsPart(what)][goodsId(what)] || 0 : 0
    if (!what || !isWhole(n, 1, HUGE)) return "Wähle zuerst etwas aus."
    return have >= n ? "" : have ? "Davon hast du nur " + thousands(have) + "." : "Davon hast du nichts."
}

// ---- Check of saved tables: "" or what is wrong. Never throws. An empty section {} is valid, tables are created at the first deal.

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
function badOffer(one) {
    if (!isMap(one)) return true
    if (one.plan !== undefined) return !plan(one.plan)
    if (one.item !== undefined) return !!checkItem(one.item) || (one.bundle !== undefined && !((one.bundle === "w" || one.bundle === "g") && isWhole(one.lv, 1, LV_MAX) && Array.isArray(one.ranks) && one.ranks.length > 0 && one.ranks.every(rar => isWhole(rar, 0, 5))))
    return badGoods(one)
}
function badGoods(one) { return !isWhole(one.n, 1, HUGE) || !(one.use !== undefined ? lookUp(use, one.use) : one.mat !== undefined ? lookUp(mat, one.mat) : lookUp(ammoOf, one.ammo)) }
const badBack = one => !isMap(one) || !isWhole(one.price, 0, HUGE) || (one.item !== undefined ? !!checkItem(one.item) : badGoods(one))
export function checkTrade(trade) {
    if (!isMap(trade)) return "Handel fehlt"
    for (const id of Object.keys(trade)) {
        const one = trade[id]
        if (!trader(id)) return "Unbekannter Händler"
        if (!isMap(one) || !isWhole(one.day, 0, 1e6) || !isWhole(one.money, 0, HUGE) || !isWhole(one.sum, 0, HUGE)) return "Kasse unlesbar"
        if (!Array.isArray(one.stock) || one.stock.length > 60 || one.stock.some(badOffer)) return "Angebot unlesbar"
        if (!Array.isArray(one.back) || one.back.length > TRADE.back || one.back.some(badBack)) return "Rückkauf unlesbar"
        if (!Array.isArray(one.made) || !one.made.every(key => typeof key === "string")) return "Tisch unlesbar"
    }
    return ""
}

// ---- Views

function holds(state, when) {
    const main = state.quests.main
    if (when.chapter && !(main.chapter >= when.chapter[0] && main.chapter <= when.chapter[1] && !state.quests.ending)) return false
    if (when.ending && !(when.ending === true ? state.quests.ending : state.quests.ending === when.ending)) return false
    if (when.boss && !(state.world.regions[when.boss] && state.world.regions[when.boss].boss)) return false
    if (when.flag) for (const id of Object.keys(when.flag)) if (when.flag[id].indexOf(flagOf(state, id)) < 0) return false
    return true
}
// Greeting according to standing, sometimes with a sentence about the situation. Stays the same for one day
export function greetingOf(state, id) {
    const one = trader(id), rank = standingOf(state, id), lines = one.greet[rank], fits = rank > 0 ? one.story.filter(each => holds(state, each.when)) : [], at = seedFrom(state.seed, "gruss:" + id + ":" + state.day)
    return { text: lines[at % lines.length], story: fits.length ? weighted({ rng: at }, fits, each => 1 + Object.keys(each.when).length + (each.when.chapter || each.when.ending ? 2 : 0)).text : "" }
}
const signed = n => (n > 0 ? "+" : "−") + Math.abs(n) + " %"
function moodOf(state, id) {
    const one = trader(id), at = standingOf(state, id), next = at + 1 < REP_RANKS.length ? at + 1 : -1, value = one.faction ? state.quests.rep[one.faction] || 0 : sumOf(state, id), goal = next < 0 ? 0 : one.faction ? REP_RANKS[next].at : CUSTOM[next]
    return { at, name: REP_RANKS[at].name, next: next < 0 ? "" : REP_RANKS[next].name, text: next < 0 ? "Mehr Vertrauen gibt es nicht." : one.faction ? "Noch " + thousands(goal - value) + " Ruf bis «" + REP_RANKS[next].name + "»" : "Noch " + thousands(goal - value) + " Marken Umsatz bis «" + REP_RANKS[next].name + "»", best: at >= TRADE.exclusive ? "" : "Exklusive Ware ab «" + REP_RANKS[TRADE.exclusive].name + "»" }
}
// List of all traders: here, open (trades with you), always, known, next (days), note (a sentence), art
export function tradersView(state) {
    return TRADERS.map(one => {
        const visit = visitOf(state, one.id), at = standingOf(state, one.id)
        return {
            id: one.id, name: one.name, role: one.role, about: one.about, art: "gesichter/" + one.face + ".png", faction: one.faction, here: visit.here, always: visit.always, known: visit.known, open: visit.here && at > 0, next: visit.next, left: visit.left, rank: REP_RANKS[at].name,
            note: !visit.known ? "" : at === 0 ? "Handelt nicht mit dir." : visit.here ? NOTES[visit.always ? "always" : "passing"][one.id] : "Wieder hier in " + plural(visit.next, "Tag", "Tagen")
        }
    })
}
const titleOf = offer => offer.bundle ? (offer.bundle === "w" ? "Schweres Bündel" : "Weiches Bündel") : offer.plan ? plan(offer.plan).name : offer.item ? itemName(offer.item) : goodsName(offer)
const kindOf = offer => offer.bundle ? "bundle" : offer.plan ? "plan" : offer.item ? "item" : goodsPart(offer) === "uses" ? "use" : offer.mat ? "mat" : "ammo"
// Comparison with what you wear: on the slot with the weakest piece, empty counts as the weakest. null for modules
function trends(state, all) {
    const worn = {}, power = slot => { if (worn[slot] === undefined) worn[slot] = state.hero.equip[slot] ? powerOf(state.hero.equip[slot], all) : -1; return worn[slot] }
    return item => {
        if (item.k === "m") return null
        const low = slotsFor(item).reduce((n, slot) => Math.min(n, power(slot)), 1e9), mine = low < 0 ? 1 : powerOf(item, all)
        return mine > low + 0.5 ? 1 : mine < low - 0.5 ? -1 : 0
    }
}
function subOf(offer) {
    if (offer.bundle) return "Fest verschnürt, mindestens " + rarityText(Math.min.apply(null, offer.ranks))
    if (offer.plan) return "Bauplan: " + listed(opensNames(plan(offer.plan)))
    if (offer.item) return rarityOf(offer.item).name + (offer.item.k === "m" ? "" : ", Stufe " + offer.item.lv)
    return offer.use ? use(offer.use).text : offer.mat ? "Rohstoff" : "Munition"
}
function rarityText(rar) { return rarityOf({ k: "g", rar }).name }
function offerRow(state, id, terms, offer, at, trend) {
    const money = buyPrice(id, terms, offer, 1), known = offer.plan && state.base.known.indexOf(offer.plan) >= 0, short = lacking(state.goods, money), real = offer.item && !offer.bundle
    const reason = known ? "Kennst du schon" : offer.item && isFull(state) ? FULL : short, whole = offer.n ? buyPrice(id, terms, offer, offer.n) : money, lot = offer.n > 1 && goodsWorth(offer) < 5
    return {
        at, kind: kindOf(offer), title: titleOf(offer), sub: subOf(offer), n: offer.n || 1, money, priceText: thousands(lot ? whole : money), amount: lot ? "für alle " + thousands(offer.n) : offer.n > 1 ? "je Stück, " + thousands(offer.n) + " da" : "", have: offer.item || offer.plan ? 0 : state.goods[goodsPart(offer)][goodsId(offer)] || 0,
        rarity: real ? rarityOf(offer.item) : null, lv: real && offer.item.k !== "m" ? offer.item.lv : 0, trend: real ? trend(offer.item) : null, best: !!offer.best, can: !reason, reason,
        art: offer.bundle ? "dinge/buendel.png" : offer.plan ? "dinge/bauplan.png" : offer.item ? artOf(offer.item) : goodsArt(offer)
    }
}
function artOf(item) { return (item.k === "w" ? "waffen/k/" : "dinge/") + item.base + ".png" }
// Everything for a trader's table. If they are not there, the introduction, standing and next visit remain
export function traderView(state, id) {
    const one = trader(id)
    if (!one || !isKnown(state, id)) return null
    const reason = closed(state, id), visit = visitOf(state, id), s = heroStats(state), terms = priceTerms(state, id, s), greeting = greetingOf(state, id), out = {
        id, name: one.name, role: one.role, about: one.about, art: "gesichter/" + one.face + ".png", faction: one.faction, here: visit.here, open: !reason, reason, always: visit.always, rank: moodOf(state, id), likes: one.likesText, wont: one.wontText || "",
        greeting: visit.here ? greeting.text : "", story: visit.here ? greeting.story : "", prices: { total: terms.total, text: terms.total ? "Preise " + Math.abs(terms.total) + " % " + (terms.total > 0 ? "besser" : "schlechter") : "Übliche Preise", lines: terms.lines.map(each => each.name + " " + signed(each.n)) },
        visit: !visit.here ? "Wieder hier in " + plural(visit.next, "Tag", "Tagen") : (visit.always ? "Neue Ware in " : "Bleibt noch ") + plural(visit.left, "Tag", visit.always ? "Tagen" : "Tage"), money: state.goods.money, purse: null, offers: [], back: []
    }
    if (!visit.here || standingOf(state, id) === 0) return out
    const table = tableOf(state, id, s), trend = trends(state, s.all)
    out.purse = { now: table.money, max: purseMax(state, id, s), text: "Kasse: " + coins(table.money) }
    out.offers = table.stock.map((offer, at) => offerRow(state, id, terms, offer, at, trend))
    out.back = table.back.map((each, at) => ({ at, title: each.item ? itemName(each.item) : thousands(each.n) + " × " + goodsName(each), money: each.price, can: !reason && state.goods.money >= each.price && !(each.item && isFull(state)), rarity: each.item ? rarityOf(each.item) : null, art: each.item ? artOf(each.item) : goodsArt(each), action: { type: "handel.zurueck", trader: id, at } }))
    return out
}
// A single ware in detail: view of the item, comparison with what you wear, price for n units, tokens afterwards
export function offerView(state, id, at, n) {
    if (!trader(id) || closed(state, id)) return null
    const s = heroStats(state), table = tableOf(state, id, s), offer = isWhole(at, 0, table.stock.length - 1) ? table.stock[at] : null
    if (!offer) return null
    const terms = priceTerms(state, id, s), count = clamp(n || 1, 1, offer.n || 1), money = buyPrice(id, terms, offer, count), row = offerRow(state, id, terms, offer, at, trends(state, s.all)), short = lacking(state.goods, money), reason = !row.can && row.reason !== lacking(state.goods, row.money) ? row.reason : short, real = offer.item && !offer.bundle
    let most = 0
    if (offer.n) { let lo = 0, hi = offer.n; while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (buyPrice(id, terms, offer, mid) <= state.goods.money) lo = mid; else hi = mid - 1 } most = lo }
    return {
        row, n: count, max: offer.n || 1, most: offer.n ? most : short ? 0 : 1, money, after: state.goods.money - money, can: !reason, reason, view: real ? itemView(offer.item, s.all) : null, mounts: real && offer.item.k === "m" ? mountsOf(state, offer.item) : [],
        against: real && offer.item.k !== "m" ? slotsFor(offer.item).map(slot => { const worn = state.hero.equip[slot]; return { slot, name: slotName(slot), title: worn ? itemName(worn) : "Leer", rarity: worn ? rarityOf(worn) : null, rows: compareItems(offer.item, worn || null, s.all) } }) : [],
        text: offer.bundle ? "Der Inhalt steht fest, aber niemand kennt ihn. " + (offer.bundle === "w" ? "Es klirrt." : "Es knistert.") + " Mindestens " + rarityText(Math.min.apply(null, offer.ranks)) + ", höchstens " + rarityText(Math.max.apply(null, offer.ranks)) + ", Stufe " + offer.lv + "." : offer.plan ? plan(offer.plan).text : offer.item ? "" : row.sub,
        opens: offer.plan ? opensNames(plan(offer.plan)) : [], action: { type: "handel.kaufen", trader: id, at, n: count }
    }
}
// What you can sell here, the most expensive first. Favorites and worn items are missing. wish: { kind: "w"|"g"|"m", from, n } selects kind and excerpt
// (for paged lists, trend is only computed for the rows shown). total: number of all rows of this kind
export function sellView(state, id, wish) {
    if (!trader(id)) return null
    const reason = closed(state, id), s = heroStats(state), terms = priceTerms(state, id, s), trend = trends(state, s.all)
    const rows = state.stash.items.filter(one => !one.fav && !(wish && wish.kind && one.k !== wish.kind)).map(item => { const refused = unwanted(id, item); return { item, refused, money: refused ? 0 : sellPrice(id, terms, item, 1) } })
    rows.sort((a, b) => (a.refused ? 1 : 0) - (b.refused ? 1 : 0) || b.money - a.money || a.item.id - b.item.id)
    const from = wish && wish.from || 0, items = rows.slice(from, wish && wish.n ? from + wish.n : rows.length).map(row => { const one = row.item; return { id: one.id, kind: one.k, title: itemName(one), sub: rarityOf(one).name + (one.k === "m" ? "" : ", Stufe " + one.lv), rarity: rarityOf(one), money: row.money, liked: isLiked(id, one), trend: trend(one), can: !reason && !row.refused, reason: reason || row.refused, art: artOf(one) } })
    const goods = []
    const row = (what, have) => { if (have > 0) goods.push({ id: goodsId(what), kind: what.use ? "use" : what.mat ? "mat" : "ammo", title: goodsName(what), have, money: sellPrice(id, terms, what, have), each: Math.round(sellPrice(id, terms, what, 100)) / 100, liked: isLiked(id, what), can: !reason && sellPrice(id, terms, what, have) > 0, reason, art: goodsArt(what) }) }
    for (const one of MATS) row({ mat: one.id }, state.goods.mats[one.id] || 0)
    for (const one of AMMO) row({ ammo: one.id }, state.goods.ammo[one.id] || 0)
    for (const one of USES) row({ use: one.id }, state.goods.uses[one.id] || 0)
    return { reason, purse: reason ? 0 : tableOf(state, id, s).money, likes: trader(id).likesText, wont: trader(id).wontText || "", total: rows.length, items, goods }
}
// Offer for a selection before the sale. wish: { ids } or { use|mat|ammo, n }. short: the cash is not enough, in that case action with accept sells for the rest of the cash
export function sellQuote(state, id, wish) {
    const reason = trader(id) ? closed(state, id) : "Hier handelt niemand unter diesem Namen."
    if (reason) return { n: 0, asked: 0, money: 0, short: false, mods: 0, can: false, reason, note: "", action: null }
    const s = heroStats(state, { weapons: false }), terms = priceTerms(state, id, s), purse = tableOf(state, id, s).money, what = wish.ids ? null : goodsWish(wish), amount = wish.n === undefined ? 1 : wish.n, action = Object.assign({ type: "handel.verkaufen", trader: id }, wish)
    let asked = 0, n = 0, mods = 0, refused = wish.ids ? takeOutReason(state, wish.ids, "verkaufen") : amountReason(state.goods, what, amount)
    if (wish.ids) for (const one of state.stash.items) { if (wish.ids.indexOf(one.id) < 0) continue; refused = refused || turnedDown(state, id, one); asked += sellPrice(id, terms, one, 1); n++; if (one.k === "w") for (const slot of Object.keys(one.mods)) if (one.mods[slot]) mods++ }
    else if (!refused) { n = amount; asked = sellPrice(id, terms, what, n) }
    const short = asked > purse, why = refused || (!asked ? worthless(state, id) : short && !purse ? "Die Kasse ist leer." : "")
    return { n, asked, money: Math.min(asked, purse), short, mods, can: !why, reason: why, note: (short && purse ? "Mehr als " + coins(purse) + " liegen nicht in der Kasse. " : "") + (mods ? plural(mods, "Modul bleibt", "Module bleiben") + " bei dir." : ""), action: short ? Object.assign(action, { accept: true }) : action }
}

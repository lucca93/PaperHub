// Statistics, achievements, collection, news. Every achievement is reached the way the game does it: through messages or through the state, never by setting the result.
import test from "node:test"
import assert from "node:assert/strict"

const R = new URL("../../modules/ch.paperhub.oedland/rules/", import.meta.url)
const [kern, E, M, held, geg, D, dbasis, dgebiete, dgegner, dausr, dwaffen, dmod, dbesond, dplan, dforsch, dtal, dnot, A, F, bal, basbal, grund, tourbal] = await Promise.all(
    ["kern", "erfolge", "missionen", "held", "gegenstand", "data/erfolge", "data/basis", "data/gebiete", "data/gegner", "data/ausruestung", "data/waffen", "data/module", "data/besonderes", "data/plaene", "data/forschung", "data/talente", "data/notizen", "data/auftraege", "data/fraktionen", "balance/auftrag", "balance/basis", "balance/grund", "balance/tour"].map(name => import(new URL(name + ".mjs", R))))
const { FEATS } = D, { FEAT_GIFT, FEAT_GROUP, FEAT_KNAPP, FEAT_PAY, FEAT_RASCH, NEWS_MAX, REP_RANKS } = bal, FACTION_IDS = F.FACTIONS.map(one => one.id), KIND_IDS = Object.keys(bal.QUEST_KINDS), BOSS_REGIONS = dgebiete.REGIONS.filter(one => one.boss)

const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
const sane = value => { if (typeof value === "number") return Number.isFinite(value); return !value || typeof value !== "object" || Object.values(value).every(sane) }
const texts = (value, out = []) => { if (typeof value === "string") out.push(value); else if (value && typeof value === "object") for (const one of Object.values(value)) texts(one, out); return out }
function goodTexts(value, where) { for (const text of texts(value)) assert.ok(text !== "null" && !/undefined|NaN|\[object|[{}]|ß|!|\s\s|\.\.\./.test(text) && !/«[^»]*«/.test(text), where + ": " + text) }
function start(seed) {
    const d = { v: 1, seed, rng: seed, nextId: 1, day: 7, seconds: 0, difficulty: "normal", hero: null, stash: null, goods: null, trip: null, battle: null, trade: {}, news: [], base: dbasis.newBase(), world: { regions: {}, zone: 0, flags: {} }, chronicle: E.newChronicle() }
    d.hero = held.newHero(d, { origin: "werkhof", name: "Prüf" })
    d.goods = held.startGoods("werkhof")
    d.stash = { items: held.startItems(d, "werkhof"), loadouts: [null, null, null] }
    M.beginQuests(d)
    E.collect(d)
    return freeze(d)
}
const change = (state, edit) => { const d = Object.assign({}, state); for (const part of ["hero", "stash", "goods", "base", "world", "quests"]) d[part] = kern.copy(state[part]); edit(d); return freeze(d) }
// One step of the game: settle with a check for immutability and repeatability
function step(before, after, events) {
    const list = freeze((events || []).map(one => Object.assign({ text: "" }, one))), one = E.settle(before, after, list), two = E.settle(before, after, list)
    assert.equal(JSON.stringify(one), JSON.stringify(two), "nicht wiederholbar")
    assert.ok(sane(one.state))
    assert.equal(E.checkChronicle(one.state), "")
    assert.deepEqual(one.items.slice(0, list.length), list.slice(), "alte Meldungen bleiben vorn")
    freeze(one.state)
    return one
}
const send = (state, events) => step(state, state, events), many = (n, event) => Array.from({ length: n }, () => event)
const home = more => Object.assign({ kind: "heimkehr", region: "rosthain", stage: 1, outcome: "zurueck", steps: 4, hp: 0.8, mats: {} }, more)
const foeOf = fam => dgegner.FOES.filter(one => one.fam === fam && !one.boss)[0].id
const kill = (enemy, more) => Object.assign({ kind: "besiegt", enemy, elite: false, cls: "gewehr", region: "salz", stage: 1 }, more), fight = more => Object.assign({ kind: "kampfende", result: "sieg", rounds: 5, used: 1, boss: false, hits: 3, foes: 3, hp: 0.7 }, more)

// Which message raises a counter by one. amount: message with a quantity
const FEED = {
    heimgekehrt: () => home(), etappen: n => home({ steps: Math.max(n, basbal.DAY_STEPS) }), beste_reihe: () => home(), ans_ziel: () => home({ outcome: "sieg" }), gescheitert: () => home({ outcome: "niederlage" }), raetsel: () => ({ kind: "raetsel", ok: true }), ereignisse: () => ({ kind: "ereignis", id: "x" }), funde: () => ({ kind: "beute", id: 1 }),
    kaempfe: () => fight({ result: "flucht" }), siege: () => fight(), geflohen: () => fight({ result: "flucht" }), besiegt: () => kill("aschhund"), besiegt_tier: () => kill(foeOf("tier")), besiegt_mensch: () => kill(foeOf("mensch")), besiegt_maschine: () => kill(foeOf("maschine")), besiegt_asche: () => kill(foeOf("asche")),
    elite: () => kill("aschhund", { elite: true }), bosse: () => kill("b_zahn"), nahkampf: () => kill("aschhund", { cls: "nah" }), unberuehrt: () => fight({ hits: 0, foes: FEAT_GROUP }), knapp: () => fight({ hp: FEAT_KNAPP }), boss_ohne: () => fight({ boss: true, used: 0 }), boss_rasch: () => fight({ boss: true, rounds: FEAT_RASCH }),
    gebaut: () => ({ kind: "hergestellt", item: { k: "w" }, n: 1 }), zerlegt: n => ({ kind: "zerlegt", n }), verbunden: () => ({ kind: "verbunden" }), gehoben: () => ({ kind: "gehoben", n: 1 }), veredelt: () => ({ kind: "veredelt" }),
    ausgegeben: n => ({ kind: "kauf", money: n }), eingenommen: n => ({ kind: "verkauf", money: n }), lohn: n => ({ kind: "lohn", money: n }), abgelehnt: () => ({ kind: "auftrag", state: "weg" })
}
const BULK = ["etappen", "zerlegt", "ausgegeben", "eingenommen", "lohn"]
const feed = (state, stat, n) => n <= 0 ? { state, items: [] } : send(state, BULK.indexOf(stat) >= 0 ? [FEED[stat](n)] : many(n, FEED[stat]()))
const give = (state, items) => step(state, change(state, d => { d.stash.items = d.stash.items.concat(items.map((one, i) => Object.assign(kern.copy(one), { id: 5000 + d.stash.items.length + i }))) }))
const dice = { rng: 4711, nextId: 90000 }, fresh = (list, had) => list.filter(one => !had || !had[one.id])      // had: already in the collection
const weaponsOf = (n, had) => fresh(dwaffen.WEAPONS, had).slice(0, n).map(one => geg.makeWeapon(dice, { base: one.id, lv: 40, rar: 0 })), gearOf = (n, had) => fresh(dausr.GEAR, had).slice(0, n).map(one => geg.makeGear(dice, { base: one.id, lv: 40, rar: 0 })), modsOf = (n, had) => fresh(dmod.MODS, had).slice(0, n).map(one => geg.makeMod(dice, { base: one.id, q: 1 }))
const uniquesOf = n => dbesond.UNIQUES.slice(0, n).map(one => one.kind === "w" ? geg.makeWeapon(dice, { uq: one.id, lv: 40 }) : geg.makeGear(dice, { uq: one.id, lv: 40 }))
const slotOf = item => item.k === "g" ? dausr.gear(item.base).slot : ""
// Meets the condition of an achievement. On the first call with short: just barely not (or not at all if there is only yes and no)
const WAYS = {
    stat: (s, need, short) => feed(s, need.stat, need.at - (short ? 1 : 0)),
    level: (s, need, short) => step(s, change(s, d => { d.hero.level = need.level - (short ? 1 : 0) })),
    attr: (s, need, short) => step(s, change(s, d => { d.hero.attrs.st = need.attr - (short ? 1 : 0) })),
    keystone: (s, need, short) => step(s, change(s, d => { d.hero.talents[dtal.TALENTS.filter(one => !!one.key !== short)[1].id] = 1 })),
    mastery: (s, need, short) => step(s, change(s, d => { d.hero.masteryPoints = 1; d.hero.mastery[dtal.MASTERIES[0].id] = need.mastery - 1 - (short ? 1 : 0) })),
    regions: (s, need, short) => step(s, change(s, d => { for (const one of BOSS_REGIONS.slice(0, need.regions - (short ? 1 : 0))) { M.openRegion(d, one.id); d.world.regions[one.id].runs = 1 } })),
    bosses: (s, need, short) => step(s, change(s, d => { BOSS_REGIONS.slice(0, need.bosses).forEach((one, i) => { M.openRegion(d, one.id); d.world.regions[one.id].boss = need.stage - (short && !i ? 1 : 0) }) })),
    found: (s, need, short) => {
        const lists = { weapons: dwaffen.WEAPONS, mods: dmod.MODS, gear: dausr.GEAR, uniques: dbesond.UNIQUES, enemies: dgegner.FOES, uses: dausr.USES }, n = (need.at || lists[need.found].length) - (short ? 1 : 0)
        if (need.found === "enemies") return send(s, dgegner.FOES.slice(0, n).map(one => kill(one.id)))
        if (need.found === "uses") return step(s, change(s, d => { d.hero.belt = d.hero.belt.map(() => null); d.goods.uses = {}; for (const one of fresh(dausr.USES, s.chronicle.found.uses).slice(0, n - Object.keys(s.chronicle.found.uses).length)) d.goods.uses[one.id] = 1 }))
        const had = s.chronicle.found[need.found]
        return give(s, { weapons: weaponsOf, mods: modsOf, gear: gearOf, uniques: uniquesOf }[need.found](n - Object.keys(had).length, had))
    },
    rarity: (s, need, short) => give(s, [geg.makeGear(dice, { base: dausr.GEAR[0].id, lv: 40, rar: need.rarity - (short ? 1 : 0) })]),
    quality: (s, need, short) => give(s, [geg.makeMod(dice, { base: "o_rot", q: need.quality - (short ? 1 : 0) })]),
    set: (s, need, short) => step(s, change(s, d => { const slots = {}; for (const one of dausr.GEAR) if (one.set === "wacht" && !slots[one.slot]) slots[one.slot] = one; const list = Object.values(slots).slice(0, need.set - (short ? 1 : 0)); assert.equal(list.length, need.set - (short ? 1 : 0)); for (const one of list) d.hero.equip[one.slot === "zub" ? "zub1" : one.slot] = geg.makeGear(d, { base: one.id, lv: 40, rar: 0 }) })),
    full: (s, need, short) => {
        let item = geg.makeWeapon(dice, { base: "g_wacht", lv: 40, rar: 2 }), n = 0
        for (const one of dmod.MODS) { if (n >= need.full - (short ? 1 : 0) || item.mods[one.slot] !== null) continue; const done = geg.attach(item, one.slot, geg.makeMod(dice, { base: one.id, q: 3 })); if (!done.error) { item = done.weapon; n++ } }
        assert.equal(n, need.full - (short ? 1 : 0))
        return give(s, [item])
    },
    worn: (s, need, short) => step(s, change(s, d => { for (const slot of dausr.EQUIP) { const cls = { prim: "g_wacht", sek: "p_grenzer", nah: "n_speer" }[slot], base = cls || dausr.GEAR.filter(one => one.slot === slot || (one.slot === "zub" && slot.indexOf("zub") === 0))[0].id; d.hero.equip[slot] = (cls ? geg.makeWeapon : geg.makeGear)(d, { base, lv: 40, rar: need.worn - (short && slot === "helm" ? 1 : 0) }) } })),
    rooms: (s, need, short) => step(s, change(s, d => { dbasis.ROOMS.slice(0, need.rooms).forEach((one, i) => { d.base.rooms[one.id] = need.stage - (short && !i ? 1 : 0) }) })),
    room: (s, need, short) => step(s, change(s, d => { d.base.rooms[need.room] = need.stage - (short ? 1 : 0) })),
    projects: (s, need, short) => step(s, change(s, d => { d.base.research.done = dforsch.PROJECTS.slice(0, (need.projects || dforsch.PROJECTS.length) - (short ? 1 : 0)).map(one => one.id) })),
    plans: (s, need, short) => step(s, change(s, d => { d.base.known = dplan.PLANS.slice(0, need.plans - (short ? 1 : 0)).map(one => one.id) })),
    money: (s, need, short) => step(s, change(s, d => { d.goods.money = need.money - (short ? 1 : 0) })),
    rank: (s, need, short) => step(s, change(s, d => { FACTION_IDS.slice(0, need.factions).forEach((id, i) => { d.quests.rep[id] = REP_RANKS[need.rank].at - (short && !i ? 1 : 0) }) })),
    rivals: (s, need, short) => step(s, change(s, d => { d.quests.rep.lampe = REP_RANKS[need.rivals].at; d.quests.rep[short ? "ziegel" : "wacht"] = REP_RANKS[need.rivals].at })),
    series: (s, need, short) => step(s, change(s, d => { FACTION_IDS.slice(0, need.series).forEach((id, i) => { d.quests.done["reihe_" + id] = A.SERIES[id].steps.length - (short && !i ? 1 : 0) }) })),
    quests: (s, need, short) => step(s, change(s, d => { d.quests.done = { jagd: need.quests - 5, daten: 5 - (short ? 1 : 0) } })),
    done: (s, need, short) => step(s, change(s, d => { d.quests.done[need.done] = need.at - (short ? 1 : 0) })),
    kinds: (s, need, short) => step(s, change(s, d => { KIND_IDS.forEach((id, i) => { d.quests.done[id] = need.kinds - (short && !i ? 1 : 0) }) })),
    chapter: (s, need, short) => step(s, change(s, d => { d.quests.main = { chapter: need.chapter + (short ? 0 : 1), step: 0, progress: 0, done: need.chapter === 8 && !short, read: false } })),
    ending: (s, need, short) => step(s, change(s, d => { d.quests.ending = short ? null : "ende_licht" })),
    notes: (s, need, short) => send(s, dnot.NOTES.slice(0, (need.notes || dnot.NOTES.length) - (short ? 1 : 0)).map(one => ({ kind: "notiz", id: one.id }))),
    zone: (s, need, short) => step(s, change(s, d => { d.world.zone = need.zone - (short ? 1 : 0) }))
}
const wayOf = need => Object.keys(WAYS).filter(id => need[id] !== undefined).sort((a, b) => (a === "stat" ? -1 : b === "stat" ? 1 : ["found", "bosses", "rooms", "room", "rank", "done"].indexOf(b) - ["found", "bosses", "rooms", "room", "rank", "done"].indexOf(a)))[0]

test("Daten: Erfolge, Gruppen und Zähler sind vollständig", () => {
    assert.ok(FEATS.length >= 45)
    for (const key of ["id", "name", "text", "say"]) assert.equal(new Set(FEATS.map(one => one[key])).size, FEATS.length, "doppelt: " + key)
    for (const group of D.FEAT_GROUPS) assert.ok(FEATS.filter(one => one.group === group.id).length >= 3, group.name)
    for (const one of FEATS) {
        assert.ok(D.FEAT_GROUPS.some(group => group.id === one.group) && kern.isWhole(one.weight, 1, 4) && FEAT_PAY[one.weight] > 0 && wayOf(one.need), one.id)
        if (one.need.stat) assert.ok(FEED[one.need.stat], one.id + ": Zähler " + one.need.stat + " wird nie erhöht")
        assert.ok(/\.$/.test(one.text) && /[.?»]$/.test(one.say), one.id)
        goodTexts(one, one.id)
    }
    // Numbers in the texts match the condition
    const words = { 2: "zwei", 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 8: "acht", 10: "zehn", 12: "zwölf", 15: "fünfzehnte", 20: "zwanzig" }
    for (const one of FEATS) { const at = one.need.at || one.need.level || one.need.attr || one.need.mastery || one.need.regions || one.need.money || one.need.quests || one.need.plans || one.need.projects; if (at > 1) assert.ok(one.text.indexOf(kern.thousands(at)) >= 0 || (words[at] && one.text.toLowerCase().indexOf(words[at]) >= 0), one.id + ": " + at + " steht nicht in «" + one.text + "»") }
    assert.ok(FEAT_RASCH === 4 && FEAT_KNAPP === 0.1 && FEAT_GROUP === 3, "Texte von k_rasch, k_knapp, k_heil anpassen")
    for (const one of D.COUNTERS) assert.ok(FEED[one.id] && D.COUNTER_GROUPS.some(group => group.id === one.group), one.id)
    assert.ok(!D.feat("constructor") && !D.feat("fehlt"))
})

test("Jeder Erfolg ist erreichbar, kommt nicht zu früh und wird genau einmal belohnt", () => {
    const base = start(3), gained = E.dueFeats(base)
    assert.deepEqual(gained, [], "Ein neues Leben hat noch nichts erreicht")
    for (const one of FEATS) {
        const way = WAYS[wayOf(one.need)], near = way(base, one.need, true)
        assert.ok(near.state.chronicle.feats[one.id] === undefined, one.id + " zu früh")
        const at = E.featState(near.state, one)
        assert.ok(at.now < at.of && at.now >= 0, one.id)
        const done = way(base, one.need, false), said = done.items.filter(item => item.kind === "erfolg" && item.id === one.id)
        assert.equal(said.length, 1, one.id + " nicht erreicht: " + JSON.stringify(E.featState(done.state, one)))
        assert.equal(done.state.chronicle.feats[one.id], base.day)
        assert.ok(said[0].name === one.name && said[0].reward[0].id === "marken" && said[0].text)
        goodTexts(said, one.id)
        // There is nothing a second time, even if the condition disappears and returns
        const again = send(done.state, [{ kind: "ereignis", id: "x" }])
        assert.ok(!again.items.some(item => item.kind === "erfolg" && item.id === one.id), one.id + " zweimal")
        const lost = step(done.state, change(done.state, d => { d.goods.money = 0; d.hero.equip = kern.copy(base.hero.equip); d.stash.items = []; d.quests.rep = kern.copy(base.quests.rep) })), back = way(lost.state, one.need, false)
        assert.ok(!back.items.some(item => item.kind === "erfolg" && item.id === one.id) && back.state.chronicle.feats[one.id] === base.day, one.id + " kommt wieder")
    }
})

test("Belohnung kommt genau an", () => {
    const base = start(4)
    for (const weight of [1, 2, 3, 4]) {
        const one = FEATS.filter(each => each.weight === weight && each.need.stat || each.weight === weight && each.need.zone)[0], done = WAYS[wayOf(one.need)](base, one.need, false), list = done.items.filter(item => item.kind === "erfolg").map(item => D.feat(item.id)), money = list.reduce((n, each) => n + FEAT_PAY[each.weight], 0)
        assert.equal(done.state.goods.money, base.goods.money + money)
        for (const id of ["energiekern", "tonkristall"]) assert.equal(done.state.goods.mats[id] || 0, (base.goods.mats[id] || 0) + list.reduce((n, each) => n + ((FEAT_GIFT[each.weight] || {})[id] || 0), 0))
    }
    // All of them together remain a small extra income
    assert.ok(FEATS.reduce((n, one) => n + FEAT_PAY[one.weight], 0) < 8000)
})

test("Was ein Erfolg verlangt, gibt es im Spiel wirklich", () => {
    // Weapons, modules and clothing occur as finds
    const seen = { w: {}, m: {}, g: {} }, d = { rng: 99, nextId: 1 }
    for (let i = 0; i < 9000; i++) { const item = geg.rollItem(d, { lv: 1 + i % grund.LV_MAX }); seen[item.k][item.base] = 1 }
    assert.equal(Object.keys(seen.w).length, dwaffen.WEAPONS.length)
    assert.equal(Object.keys(seen.m).length, dmod.MODS.length)
    assert.equal(Object.keys(seen.g).length, dausr.GEAR.length)
    // Remedies are found or made
    for (const one of dausr.USES) assert.ok(tourbal.USE_FIND[one.id] > 0, one.name)
    // Twenty-two species live in the territories
    const living = {}
    for (const area of dgebiete.REGIONS) { for (const one of area.enemies) living[one[0]] = 1; if (area.boss) living[area.boss] = 1 }
    assert.deepEqual(dgegner.FOES.map(one => one.id).filter(id => !living[id]), [], "Gegner ohne Gebiet")
    assert.ok(Object.keys(living).length >= 22 && BOSS_REGIONS.length === 12)
    for (const fam of ["tier", "mensch", "maschine", "asche"]) assert.ok(dgegner.FOES.some(one => one.fam === fam && living[one.id]), fam)
    assert.deepEqual(Array.from(new Set(dgegner.FOES.map(one => one.fam))).sort(), ["asche", "maschine", "mensch", "tier"], "Jede Familie hat einen Zähler")
    for (const one of dnot.NOTES) assert.ok(dgebiete.region(one.region), one.id)
    assert.ok(dbesond.UNIQUES.length >= 6 && dbesond.UNIQUES.every(one => one.source))
    assert.ok(dbasis.ROOMS.length === 9 && basbal.ROOM_MAX === 5 && dforsch.PROJECTS.length >= 8 && dplan.PLANS.length >= 20 && grund.ATTR.hi >= 12 && grund.LEVEL_CAP >= 40)
    assert.ok(dtal.TALENTS.some(one => one.key))
})

test("Zähler: jede Meldung zählt richtig, Leerlauf zählt nicht", () => {
    const base = start(5), stat = (state, id) => state.chronicle.stats[id] || 0
    for (const id of Object.keys(FEED)) { assert.equal(stat(feed(base, id, 1).state, id), id === "etappen" ? basbal.DAY_STEPS : 1, id); assert.equal(stat(feed(base, id, 7).state, id), 7 * (BULK.indexOf(id) < 0 ? 1 : 1), id) }
    // Turning back behind the door, lost fights, buyback, failed puzzles
    const idle = send(base, [home({ steps: 1 }), home({ steps: basbal.DAY_STEPS - 1, outcome: "sieg" }), fight({ result: "niederlage", hits: 0, hp: 0, boss: true, used: 0 }), { kind: "raetsel", ok: false }, { kind: "hergestellt", ammo: "kurz", n: 20 }, { kind: "notiz", id: "gibt es nicht" }]).state
    for (const id of ["heimgekehrt", "etappen", "reihe", "ans_ziel", "siege", "unberuehrt", "boss_ohne", "knapp", "raetsel", "gebaut"]) assert.equal(stat(idle, id), 0, id)
    assert.deepEqual(idle.chronicle.notes, [])
    // Selling and buying back in a circle generates no turnover
    let loop = base
    for (let i = 0; i < 20; i++) loop = send(loop, [{ kind: "verkauf", money: 90 }, { kind: "rueckkauf", money: 90 }]).state
    assert.equal(stat(loop, "eingenommen"), 0)
    // Streak without defeat
    const row = send(base, many(4, home()).concat([home({ outcome: "niederlage" })], many(2, home()))).state
    assert.deepEqual([stat(row, "reihe"), stat(row, "beste_reihe"), stat(row, "gescheitert"), stat(row, "heimgekehrt")], [2, 4, 1, 6])
    // Elite as a list, as kampf.mjs keeps it, or as yes and no
    assert.equal(stat(send(base, [kill("aschhund", { elite: [] }), kill("aschhund", { elite: null }), kill("aschhund", { elite: ["rasend"] }), kill("aschhund", { elite: true })]).state, "elite"), 2)
    // The same note only once
    assert.equal(send(base, many(3, { kind: "notiz", id: dnot.NOTES[0].id })).state.chronicle.notes.length, 1)
    // Edge cases of the combat achievements
    const edge = send(base, [fight({ hits: 0, foes: FEAT_GROUP - 1 }), fight({ hp: FEAT_KNAPP + 0.01 }), fight({ boss: true, used: 1, rounds: FEAT_RASCH + 1 })]).state
    for (const id of ["unberuehrt", "knapp", "boss_ohne", "boss_rasch"]) assert.equal(stat(edge, id), 0, id)
    // Unknown and broken things do no harm
    assert.ok(sane(send(base, [{ kind: "besiegt" }, { kind: "besiegt", enemy: "constructor" }, { kind: "kampfende" }, { kind: "heimkehr" }, { kind: "kauf" }, { kind: "toString" }, { kind: "zerlegt" }]).state))
})

test("Sammlung: bestes Stück bleibt, auch wenn es verkauft ist, unterwegs und an der Waffe zählt mit", () => {
    const base = start(6), good = geg.makeWeapon(dice, { base: "g_wacht", lv: 30, rar: 3 }), poor = geg.makeWeapon(dice, { base: "g_wacht", lv: 30, rar: 0 })
    const armed = geg.attach(good, "optik", geg.makeMod(dice, { base: "o_rot", q: 4 })), withMod = armed.error ? good : armed.weapon
    let state = give(base, [withMod]).state
    assert.equal(state.chronicle.found.weapons.g_wacht, 4)
    if (!armed.error) assert.equal(state.chronicle.found.mods.o_rot, 4)
    state = step(state, change(state, d => { d.stash.items = [] })).state
    state = give(state, [poor]).state
    assert.equal(state.chronicle.found.weapons.g_wacht, 4, "Das Beste bleibt stehen")
    const trip = Object.assign({}, base, { trip: freeze({ region: "salz", stage: 1, items: [geg.makeGear(dice, { base: dausr.GEAR[3].id, lv: 5, rar: 1 })], goods: { money: 0, mats: {}, ammo: {}, uses: { zorn: 1 } } }) })
    const away = step(base, freeze(trip)).state
    assert.ok(away.chronicle.found.gear[dausr.GEAR[3].id] === 2 && away.chronicle.found.uses.zorn === 1)
    const unique = give(base, uniquesOf(1)).state, view = E.collectionView(unique).parts.filter(one => one.id === "uniques")[0]
    assert.ok(view.now === 1 && view.list[0].known && view.list[0].note)
})

test("settle: ein Aufruf für alles, unberührte Abschnitte bleiben dieselben Objekte", () => {
    const base = start(7), quiet = E.settle(base, base, [{ kind: "irgendwas", text: "Nichts geschieht." }])
    for (const part of kern.PARTS) assert.equal(quiet.state[part], base[part], part)
    const rode = send(base, [kill("aschhund")]).state
    for (const part of ["hero", "stash", "goods", "base", "world", "trip", "news"]) assert.equal(rode[part], base[part], part)
    assert.notEqual(rode.chronicle, base.chronicle)
    // Story objectives that follow from the state report exactly once
    const waiting = change(base, d => { d.quests.main = { chapter: 7, step: 0, progress: 0, done: false, read: true }; d.hero.level = 29 }), risen = change(waiting, d => { d.hero.level = 30 }), first = step(waiting, risen)
    assert.equal(first.items.filter(one => one.kind === "geschichte" && one.step === "pruefung").length, 1)
    assert.ok(!send(first.state, [{ kind: "ereignis" }]).items.some(one => one.kind === "geschichte"))
    // What settle triggers counts in the same step: the contract is completed, reputation does not rise by itself
    const day = send(base, [home()])
    assert.ok(day.items.some(one => one.kind === "geschichte" && one.step === "knacken") && day.items.some(one => one.kind === "erfolg" && one.id === "w_heim"))
    // Many random messages: nothing is counted backwards, nothing breaks
    const kinds = Object.keys(FEED)
    for (let seed = 1; seed <= 16; seed++) {
        const own = { rng: seed }
        let state = start(seed)
        for (let i = 0; i < 15; i++) {
            const list = Array.from({ length: kern.whole(own, 1, 6) }, () => FEED[kern.pick(own, kinds)](kern.whole(own, 1, 300))), next = send(state, list).state
            for (const id of Object.keys(state.chronicle.stats)) if (id !== "reihe") assert.ok(next.chronicle.stats[id] >= state.chronicle.stats[id], id)
            assert.ok(Object.keys(state.chronicle.feats).every(id => next.chronicle.feats[id] === state.chronicle.feats[id]))
            assert.equal(M.checkQuests(next), "")
            state = next
        }
    }
})

test("Neuigkeiten: nur Wichtiges, höchstens dreissig, das Neueste zuletzt", () => {
    let state = start(8)
    for (let i = 0; i < 50; i++) state = send(state, [{ kind: "stufe", level: i, text: "Stufe " + i + "." }, { kind: "ansehen", text: "Unwichtig." }]).state
    assert.equal(state.news.length, NEWS_MAX)
    assert.ok(state.news.every(one => one.day === state.day && one.text && one.kind !== "ansehen"))
    assert.equal(state.news[NEWS_MAX - 1].text, "Stufe 49.")
})

test("Ansichten sind vollständig, anzeigefertig und verraten nichts", () => {
    const fresh = start(9)
    let rich = give(give(give(fresh, weaponsOf(30)).state, gearOf(20)).state, uniquesOf(5).concat(modsOf(12))).state
    rich = send(rich, dgegner.FOES.map(one => kill(one.id)).concat(many(40, kill("aschhund")), many(12, home()), [fight(), fight()], dnot.NOTES.slice(0, 5).map(one => ({ kind: "notiz", id: one.id })))).state
    for (const state of [fresh, rich]) {
        const feats = E.featView(state), stats = E.statsView(state), all = E.collectionView(state), notes = E.notesView(state)
        goodTexts([feats, stats, all, notes].map(one => JSON.parse(JSON.stringify(one))), "Ansicht")
        assert.ok(sane([feats, stats, all, notes]))
        assert.equal(feats.of, FEATS.length)
        assert.equal(feats.groups.reduce((n, one) => n + one.of, 0), FEATS.length)
        assert.equal(feats.done, Object.keys(state.chronicle.feats).length)
        for (const group of feats.groups) for (const one of group.list) assert.ok(one.share >= 0 && one.share <= 1 && one.now <= one.of && (one.done ? one.say && one.dayText : !one.say) && one.reward.length, one.id)
        assert.ok(feats.near.length <= 3 && feats.near.every((one, i, list) => one.share > 0 && one.share < 1 && (!i || one.share <= list[i - 1].share)))
        assert.deepEqual(stats.groups.map(one => one.id), ["weg", "kampf", "werk", "handel", "auftraege"])
        assert.ok(stats.groups.every(one => one.name && one.lines.length && one.lines.every(line => line.name && line.text)) && stats.foes.length <= 5)
        assert.deepEqual(all.parts.map(one => one.id), ["weapons", "mods", "gear", "uniques", "enemies", "uses", "notes"])
        assert.deepEqual(all.parts[6], notes)
        assert.equal(all.of, all.parts.reduce((n, one) => n + one.list.length, 0))
        for (const part of all.parts) {
            assert.equal(part.now, part.list.filter(one => one.known).length)
            for (const one of part.list) { assert.ok(one.name && typeof one.note === "string" && one.note, part.id + " " + one.id); if (!one.known) assert.ok(one.name === (part.id === "notes" ? "Fehlt noch" : "Unbekannt") && !one.text && one.n === 0, "verrät: " + one.id) }
        }
        assert.ok(notes.list.every(one => one.where && (one.known ? one.text.length > 40 : one.text === "")))
    }
    assert.ok(E.featView(rich).near.length === 3 && E.notesView(rich).now === 5)
    assert.equal(E.statsView(rich).foes[0].id, "aschhund")
    assert.deepEqual(E.rankNames(), REP_RANKS.map(one => one.name))
})

test("Prüfung beim Laden: Beschädigtes wird erkannt, nichts wirft", () => {
    const base = send(start(10), [kill("aschhund"), home(), { kind: "notiz", id: dnot.NOTES[0].id }]).state, junk = [null, undefined, -1, 1.5, "x", {}, [], NaN]
    assert.equal(E.checkChronicle(base), "")
    let caught = 0, tried = 0
    const paths = [], walk = (value, path) => { if (path.length) paths.push(path); if (value && typeof value === "object") for (const key of Object.keys(value)) walk(value[key], path.concat(key)) }
    walk({ chronicle: base.chronicle, news: base.news }, [])
    for (const path of paths) for (const bad of junk) {
        const d = Object.assign({}, base, { chronicle: kern.copy(base.chronicle), news: kern.copy(base.news) })
        let at = d
        for (const key of path.slice(0, -1)) at = at[key]
        at[path[path.length - 1]] = bad
        const said = E.checkChronicle(d)
        assert.equal(typeof said, "string")
        tried++
        if (said) caught++; else assert.doesNotThrow(() => { E.featView(d); E.statsView(d); E.collectionView(d); E.settle(d, d, [kill("aschhund"), { kind: "stufe", text: "Stufe 2." }]) }, path.join(".") + " = " + String(bad))
    }
    assert.ok(caught > tried * 0.6, caught + " von " + tried)
    for (const chronicle of [undefined, null, 5, {}, []]) assert.ok(E.checkChronicle(Object.assign({}, base, { chronicle })))
})

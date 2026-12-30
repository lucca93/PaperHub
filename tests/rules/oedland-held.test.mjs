// WASTELAND, character: talents, origin, stats, experience, actions, views. Run: node --test tests/rules/oedland-held.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import * as H from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import * as B from "../../modules/ch.paperhub.oedland/rules/balance/held.mjs"
import { ATTR, ATTR_FX, DIFFICULTY, HERO, LEVEL_CAP } from "../../modules/ch.paperhub.oedland/rules/balance/grund.mjs"
import { LEGEND, MOD_FX, TRAIT, UNIQUE } from "../../modules/ch.paperhub.oedland/rules/balance/gegenstand.mjs"
import { ABILITY, SET_FX } from "../../modules/ch.paperhub.oedland/rules/balance/kampf.mjs"
import { ABILITIES } from "../../modules/ch.paperhub.oedland/rules/data/faehigkeiten.mjs"
import { MASTERIES, RULES, TALENTS, TREES, talent } from "../../modules/ch.paperhub.oedland/rules/data/talente.mjs"
import { ORIGINS } from "../../modules/ch.paperhub.oedland/rules/data/herkunft.mjs"
import { EQUIP, GEAR, SETS, SET_FX as SET_TEXT, gear, use } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { WEAPONS, ammoOf, weapon } from "../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { MODS } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"
import { UNIQUES } from "../../modules/ch.paperhub.oedland/rules/data/besonderes.mjs"
import { newBase } from "../../modules/ch.paperhub.oedland/rules/data/basis.mjs"
import { PROJECTS } from "../../modules/ch.paperhub.oedland/rules/data/forschung.mjs"
import { attach, fits, gearStats, makeGear, makeMod, makeWeapon, rollItem, weaponStats } from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { chance, perform, pick, whole } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { ATTRIBUTES, STATS, stat } from "../../modules/ch.paperhub.oedland/rules/werte.mjs"

const HANDS = ["prim", "sek", "nah"]
const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
const near = (a, b, gap = 0.051) => Math.abs(a - b) <= gap
// Searches finished views for anything that must never appear on the screen
function clean(value, path = "") {
    if (typeof value === "number") assert.ok(Number.isFinite(value), path + " ist keine Zahl")
    else if (typeof value === "string") assert.ok(!/undefined|NaN|\[object|null|\{\w+%?\}|!|ß/.test(value), path + ": " + value)
    else if (value === undefined) assert.fail(path + " fehlt")
    else if (value && typeof value === "object") for (const key of Object.keys(value)) clean(value[key], path + "." + key)
}
function fresh(seed, origin) {
    const d = { v: 1, seed, rng: seed, nextId: 1, day: 1, seconds: 0, difficulty: "normal", base: newBase(), trip: null, battle: null, news: [] }
    d.hero = H.newHero(d, { name: "Probe", face: "h_2", origin })
    d.goods = H.startGoods(origin)
    d.stash = { items: H.startItems(d, origin), loadouts: [null, null, null] }
    return d
}
// A piece for this slot: every rarity, including unique items, weapons with modules, some worn out
function piece(d, slot, lv) {
    const hand = HANDS.includes(slot), k = hand ? "w" : "g", fit = base => H.slotsFor({ k, base }).includes(slot), special = UNIQUES.filter(one => one.kind === k && fit(one.base))
    const wish = special.length && chance(d, 15) ? { uq: pick(d, special).id, lv } : { base: pick(d, (hand ? WEAPONS : GEAR).filter(one => fit(one.id))).id, lv, rar: whole(d, 0, 4) }
    let item = hand ? makeWeapon(d, wish) : makeGear(d, wish)
    if (hand) for (const place of Object.keys(item.mods)) if (chance(d, 60)) {
        const fitting = MODS.filter(one => !fits(item, place, { k: "m", base: one.id }))
        if (fitting.length) item = attach(item, place, makeMod(d, { base: pick(d, fitting).id, q: whole(d, 1, 5) })).weapon
    }
    if (item.dur && chance(d, 15)) item.dur = 0
    return item
}
// Any plausible character: level, permitted talents, a colourful mix of equipment
function anyone(seed) {
    const d = fresh(seed, ORIGINS[seed % ORIGINS.length].id), hero = d.hero, level = whole(d, 1, LEVEL_CAP)
    hero.level = level; hero.talentPoints = level; hero.attrPoints = Math.floor(level / ATTR.everyLevels)
    if (level === LEVEL_CAP) hero.masteryPoints = whole(d, 0, 60)
    for (const slot of EQUIP) if (chance(d, 80)) {
        const item = piece(d, slot, level)
        if (!(slot === "zub2" && hero.equip.zub1 && hero.equip.zub1.base === item.base)) hero.equip[slot] = item
    }
    if (!hero.equip[hero.active]) hero.active = ["prim", "sek", "nah"].find(slot => hero.equip[slot])
    hero.rad = chance(d, 50) ? 0 : whole(d, 1, 100)
    for (const one of PROJECTS) if (chance(d, 20)) d.base.research.done.push(one.id)
    if (chance(d, 30)) d.trip = { items: Array.from({ length: whole(d, 0, 26) }, () => rollItem(d, { lv: level })), goods: { money: 0, mats: {}, ammo: {}, uses: {} } }
    for (let i = 0; i < 200 && hero.talentPoints; i++) { const one = pick(d, TALENTS); if (!H.talentBlocked(hero, one.id)) { hero.talents[one.id] = H.rankOf(hero, one.id) + 1; hero.talentPoints-- } }
    for (let i = 0; i < 9 && hero.attrPoints; i++) { const one = pick(d, ATTRIBUTES); if (hero.attrs[one.id] < ATTR.hi) { hero.attrs[one.id]++; hero.attrPoints-- } }
    for (let i = 0; i < 40 && hero.masteryPoints; i++) { const one = pick(d, MASTERIES); hero.mastery[one.id] = (hero.mastery[one.id] || 0) + 1; hero.masteryPoints-- }
    d.hero.hp = whole(d, 1, H.hpMaxOf(d))
    return d
}

test("Sieben Bäume zu zehn Talenten, erreichbar aufgebaut", () => {
    assert.equal(TREES.length, 7)
    assert.equal(TALENTS.length, 70)
    assert.equal(new Set(TALENTS.map(one => one.id)).size, 70)
    assert.equal(new Set(TALENTS.map(one => one.name)).size, 70)
    for (const tree of TREES) {
        const list = TALENTS.filter(one => one.tree === tree.id)
        assert.equal(list.length, 10)
        assert.equal(new Set(list.map(one => one.row + "/" + one.col)).size, 10, "Jede Stelle nur einmal")
        assert.equal(list.filter(one => one.key).length, 1)
        const grants = list.filter(one => one.grants).length
        assert.ok(grants >= 1 && grants <= 3, tree.id + " verleiht " + grants)
        for (let row = 1; row < 5; row++) assert.ok(list.filter(one => one.row < row).reduce((n, one) => n + one.ranks, 0) > B.TREE_NEED[row], tree.id + " Reihe " + row + " lässt keine Wahl")
        for (const one of list) {
            assert.ok(one.row >= 0 && one.row <= 4 && one.col >= 0 && one.col <= 2 && one.ranks >= 1 && one.ranks <= 3, one.id)
            assert.equal(one.key, one.row === 4)
            if (one.key) assert.ok(one.rule && one.ranks === 1, "Schlussstein mit eigener Regel")
            for (const need of one.needs) { assert.equal(talent(need).tree, one.tree); assert.ok(talent(need).row < one.row, one.id) }
            assert.ok(Object.keys(one.stats).length || one.rule || one.grants, one.id + " bewirkt nichts")
            for (const key of Object.keys(one.stats)) assert.ok(stat(key), one.id + ": " + key)
            assert.ok(one.text.length > 15 && !one.text.includes("!"), one.id)
        }
    }
})
test("Jede Fähigkeit des Bauplans wird genau einmal verliehen", () => {
    const plan = "gezielt dauerfeuer bereit wuchtschlag rundum ansturm zaehne faehrte geschuetz mine stoerimpuls ueberladen notverband stimulans bestechen anheuern verschwinden rauchwand kehlschnitt".split(" ")
    const given = TALENTS.filter(one => one.grants).map(one => one.grants)
    assert.deepEqual(given.slice().sort(), plan.slice().sort())
    for (const id of given) { assert.ok(ABILITY[id], id); assert.ok(ABILITIES.some(one => one.id === id)) }
})
test("Regeln: jede gehört zu genau einem Talent, hat Zahlen je Rang, einen Ort und einen lesbaren Text", () => {
    const used = TALENTS.filter(one => one.rule).map(one => one.rule)
    assert.equal(new Set(used).size, used.length)
    assert.deepEqual(used.slice().sort(), Object.keys(RULES).sort())
    assert.deepEqual(Object.keys(B.TALENT_RULES).sort(), Object.keys(RULES).sort())
    for (const one of TALENTS) if (one.rule) {
        assert.equal(B.TALENT_RULES[one.rule].length, one.ranks, one.rule)
        assert.ok(["kampf", "tour", "basis", "handel"].includes(RULES[one.rule].where) && RULES[one.rule].at.length > 20)
        for (let rank = 1; rank <= one.ranks; rank++) { const text = H.ruleText(one.rule, rank); clean(text); assert.ok(text.endsWith("."), text) }
        for (let rank = 2; rank <= one.ranks; rank++) assert.notEqual(H.ruleText(one.rule, rank), H.ruleText(one.rule, rank - 1), one.rule + ": Rang " + rank + " liest sich gleich")
    }
    for (const other of [LEGEND, UNIQUE, SET_FX, MOD_FX, TRAIT, ABILITY]) for (const id of Object.keys(RULES)) assert.ok(!Object.prototype.hasOwnProperty.call(other, id), id + " ist doppelt vergeben")
})
test("Zwei Talente erhöhen nie nur dieselbe Zahl", () => {
    const keys = TALENTS.filter(one => !one.rule && !one.grants).map(one => Object.keys(one.stats).sort().join("+"))
    assert.equal(new Set(keys).size, keys.length)
})
test("Jeder Baum lässt sich ganz lernen, der Schlussstein braucht genau 18 Punkte davor", () => {
    for (const tree of TREES) {
        const state = freeze(Object.assign(fresh(3, "kurier")))
        let now = Object.assign({}, state, { hero: Object.assign({}, state.hero, { talentPoints: 40, talents: {} }) }), spent = 0, keyAt = 0
        for (let turn = 0; turn < 60; turn++) {
            const view = H.treeView(now, tree.id), key = view.talents.find(one => one.key), next = key.can ? key : view.talents.find(one => one.can)
            if (!next) break
            if (next.key) keyAt = spent
            const r = perform(H.ACTIONS, now, { type: "held.talent", id: next.id })
            assert.ok(r.ok, r.error)
            now = r.state; spent++
        }
        assert.equal(spent, TALENTS.filter(one => one.tree === tree.id).reduce((n, one) => n + one.ranks, 0))
        assert.equal(keyAt, 18, tree.id)
    }
})
test("Herkünfte: sechs verschiedene Anfänge aus der untersten Stufe", () => {
    assert.deepEqual(ORIGINS.map(one => one.id), ["kurier", "werkhof", "kaserne", "lazarett", "kontor", "wildnis"])
    assert.equal(new Set(ORIGINS.map(one => talent(one.gift).grants)).size, 6, "Jede bringt eine andere Fähigkeit mit")
    assert.equal(new Set(ORIGINS.map(one => JSON.stringify(one.trait.stats))).size, 6)
    for (const one of ORIGINS) {
        assert.equal(H.checkAttrs(one.attrs), "", one.id)
        assert.equal(Object.values(one.bonus).reduce((a, b) => a + b, 0), 3)
        assert.ok(talent(one.gift).row === 1)
        assert.equal(one.text.split(/[.] /).length, 3, "Drei Sätze: " + one.text)
        const state = fresh(11, one.id), hero = state.hero
        assert.equal(H.checkHero(hero), "")
        for (const slot of EQUIP) if (hero.equip[slot]) {
            const item = hero.equip[slot], base = item.k === "w" ? weapon(item.base) : gear(item.base)
            assert.ok(base.from === 1 && item.lv === 1 && item.rar === 0, item.base)
            if (item.k === "w" && base.ammo) assert.ok(state.goods.ammo[base.ammo] >= 30, "Munition für " + base.name)
        }
        for (const id of Object.keys(state.goods.ammo)) assert.ok(ammoOf(id))
        const uses = Object.assign({}, state.goods.uses)
        for (const each of hero.belt) if (each) { assert.ok(each.n > 0 && each.n <= use(each.id).stack); uses[each.id] = (uses[each.id] || 0) + each.n }
        assert.deepEqual(uses, B.ORIGIN[one.id].uses)
        assert.ok(uses.ration >= 8 && state.goods.money > 0)
        const ids = EQUIP.map(slot => hero.equip[slot]).filter(Boolean).concat(state.stash.items).map(item => item.id)
        assert.equal(new Set(ids).size, ids.length)
        assert.equal(hero.hp, H.heroStats(state).hpMax)
        assert.deepEqual(H.abilitiesOf(state), [talent(one.gift).grants])
        assert.ok(H.heroStats(state).load < 0.4)
    }
})
test("Neues Leben: Unsinn wird ersetzt, Gültiges übernommen", () => {
    const d = () => ({ rng: 1, nextId: 1 })
    const odd = H.newHero(d(), { name: "  \u0007  ", face: "../x", origin: "mars", attrs: { st: 99 } })
    assert.equal(H.checkHero(odd), "")
    assert.equal(odd.origin, "kurier")
    assert.equal(H.newHero(d(), { name: "WWWWWWWWWWWWWWWWWW", origin: "kontor" }).name.length, B.NAME_MAX)
    const attrs = { st: 8, au: 8, wa: 8, be: 2, in: 2, te: 4, gl: 4 }
    assert.equal(H.checkAttrs(attrs), "")
    const own = H.newHero(d(), { name: "Ada", origin: "wildnis", attrs })
    assert.equal(own.attrs.st, 10)
    assert.equal(own.attrs.be, 2)
    assert.match(H.checkAttrs({ st: 8, au: 8, wa: 8, be: 8, in: 2, te: 4, gl: 4 }), /zu viel/)
    assert.match(H.checkAttrs({ st: 4, au: 4, wa: 4, be: 4, in: 4, te: 4, gl: 4 }), /8 Punkte zu verteilen/)
    assert.equal(H.checkAttrs({ st: 8, au: 8, wa: 8, be: 3, in: 3, te: 3, gl: 2 }), "Es bleibt noch 1 Punkt zu verteilen.")
    assert.equal(H.checkAttrs({ st: 8, au: 8, wa: 8, be: 4, in: 4, te: 3, gl: 2 }), "Das ist 1 Punkt zu viel.")
    for (const bad of [null, 5, "x", {}, { st: NaN }, { st: 4.5 }]) assert.ok(H.checkAttrs(bad))
    for (const one of ORIGINS) { const view = H.createView({ origin: one.id }); clean(view); assert.ok(view.ok && view.left === 0) }
    const half = H.createView({ origin: "kaserne", attrs: { st: 4, au: 4, wa: 4, be: 4, in: 4, te: 4, gl: 4 } })
    assert.ok(!half.ok && half.left === 8 && half.attrs.every(each => each.more && each.less))
})
test("Werte: über 250 beliebige Figuren endlich, in Grenzen, wiederholbar und aus ihren Beiträgen erklärbar", () => {
    let bigSets = 0, over = 0
    for (let seed = 1; seed <= 250; seed++) {
        const state = freeze(anyone(seed)), s = H.heroStats(state, { sources: true }), hero = state.hero
        clean(Object.assign({}, s, { from: s.from.map(one => one.stats), weapon: 0, rad: "" }))
        assert.deepEqual(H.heroStats(state, { sources: true }), s)
        for (const key of Object.keys(s.all)) {
            assert.ok(key === "modul" || stat(key), key)
            assert.ok(near(s.from.reduce((n, one) => n + (one.stats[key] || 0), 0), s.all[key], 0.06), key)
        }
        assert.ok(s.hpMax >= 1 && s.apMax >= 3 && s.armor >= 0 && s.ausw >= 0 && s.ausw <= B.EVADE_CAP && s.carry > 0 && s.weight >= 0)
        for (const id of Object.keys(s.res)) assert.ok(s.res[id] <= 75 && s.res[id] >= -75)
        assert.equal(s.burden, s.weight > s.carry ? "zuviel" : s.load > B.LOAD.heavy ? "schwer" : "leicht")
        if (s.burden === "zuviel") over++
        for (const slot of ["prim", "sek", "nah"]) { assert.equal(!!s.weapon[slot], !!hero.equip[slot]); if (s.weapon[slot]) assert.ok(s.weapon[slot].perAp > 0) }
        for (const one of s.sets) { assert.ok(one.n >= 1); if (one.steps.length) bigSets++ }
        for (const id of Object.keys(s.rules)) assert.ok(B.TALENT_RULES[id].includes(s.rules[id]))
        // Calculated without a slot is the same as with an empty slot (storage weight never counts)
        const slot = EQUIP[seed % EQUIP.length], bare = Object.assign({}, state, { hero: Object.assign({}, hero, { equip: Object.assign({}, hero.equip, { [slot]: null }) }) })
        assert.deepEqual(H.heroStats(state, { without: slot }), H.heroStats(bare))
        assert.equal(H.checkHero(hero), "")
    }
    assert.ok(bigSets > 10 && over > 3, "Die Prüfung sah Sets (" + bigSets + ") und Überlast (" + over + ")")
})
test("Gewicht: der schnelle Weg stimmt mit den Werten des Gegenstands überein", () => {
    const d = fresh(77, "kurier")
    for (let i = 0; i < 1500; i++) { const item = piece(d, pick(d, EQUIP), whole(d, 1, 38)); assert.equal(H.kgOf(item), item.k === "w" ? weaponStats(item).kg : gearStats(item).kg, item.base) }
})
test("Attribute, Schwellen und Technik für Module", () => {
    const at = (id, value) => H.attributeStats(id, value)
    assert.deepEqual(at("st", 4), {})
    assert.equal(at("be", 5).apmax, undefined)
    assert.deepEqual([6, 9, 10, 14, 16].map(value => at("be", value).apmax), [1, 1, 2, 3, 3])
    assert.deepEqual([8, 9, 14].map(value => at("wa", value).range), [undefined, 1, 2])
    assert.equal(at("te", 9).modul, 5)
    assert.equal(at("te", 3).modul, undefined)
    for (const one of ATTRIBUTES) for (let value = ATTR.lo; value < ATTR.hi; value++) for (const key of Object.keys(ATTR_FX[one.id])) assert.ok((at(one.id, value + 1)[key] || 0) > (at(one.id, value)[key] || 0), one.id + " " + key)
    const state = fresh(5, "werkhof"), before = H.heroStats(state)
    assert.equal(before.all.modul, 5)
    assert.equal(before.apMax, HERO.ap + 1)
})
test("Sets, Strahlung und Last wirken in Stufen", () => {
    const state = fresh(8, "kurier"), d = state, plain = H.heroStats(state)
    for (const set of SETS) {
        const pieces = ["helm", "koerper", "hose", "hand", "schuh"].map(slot => ({ slot, base: { laeufer: ["k_kapuze", "t_mantel", "b_laeufer", "h_laeufer", "s_laeufer"], strahlen: ["k_maske", "t_anzug", "b_strahlen", "h_strahlen", "s_strahlen"], mechaniker: ["k_brille", "t_overall", "b_taschen", "h_mech", "s_mech"], wacht: ["k_stahl", "t_platten", "b_wacht", "h_wacht", "s_wacht"], keiler: ["k_schaedel", "t_keiler", "b_keiler", "h_keiler", "s_keiler"] }[set.id][["helm", "koerper", "hose", "hand", "schuh"].indexOf(slot)] }))
        const steps = []
        for (let n = 0; n <= 5; n++) {
            const equip = Object.assign({}, state.hero.equip)
            for (const slot of ["helm", "koerper", "hose", "hand", "schuh"]) equip[slot] = null
            for (const one of pieces.slice(0, n)) equip[one.slot] = makeGear(d, { base: one.base, lv: 5, rar: 0 })
            const s = H.heroStats(Object.assign({}, state, { hero: Object.assign({}, state.hero, { equip }) }))
            steps.push(s.sets.length ? s.sets[0].steps.length : 0)
            assert.equal(s.fx.length, n === 5 ? 1 : 0)
            if (n === 5) assert.ok(SET_TEXT[s.fx[0]], s.fx[0])
        }
        assert.deepEqual(steps, [0, 0, 1, 2, 2, 3], set.id)
    }
    const sick = rad => H.heroStats(Object.assign({}, state, { hero: Object.assign({}, state.hero, { rad }) }))
    assert.equal(sick(24).hpMax, plain.hpMax)
    assert.ok(sick(25).hpMax < plain.hpMax && sick(50).hpMax < sick(49).hpMax && sick(75).apMax === plain.apMax - 1)
    const heavy = n => H.heroStats(Object.assign({}, state, { trip: { items: Array.from({ length: n }, () => makeWeapon(d, { base: "a_mahl", lv: 1, rar: 0 })) } }))
    assert.equal(heavy(3).burden, "schwer")
    assert.equal(heavy(4).burden, "zuviel")
    assert.equal(heavy(4).apMax, plain.apMax - 2)
    assert.ok(heavy(3).ausw < plain.ausw && heavy(4).ausw < heavy(3).ausw)
})
test("«Woher kommt das?» rechnet jeden Wert vor", () => {
    const number = text => Number(text.replace(/[^0-9,−-]/g, "").replace("−", "-").replace(",", "."))
    for (let seed = 300; seed < 340; seed++) {
        const state = freeze(anyone(seed)), s = H.heroStats(state)
        for (const id of ["hp", "ap", "armor", "ausw", "trag", "modul"].concat(STATS.map(one => one.id))) {
            const view = H.explain(state, id)
            clean(view)
            assert.ok(view.name && view.total !== "", id)
            const sum = view.rows.reduce((n, row) => n + number(row.text), 0)
            if (id === "ap" && s.apMax > 3) assert.ok(near(sum, s.apMax), id)
            if (id === "trag" && s.carry > 1) assert.ok(near(sum, s.carry, 0.11), id)
            if (stat(id) && !["hp", "ap", "armor", "ausw", "trag"].includes(id) && !view.note.startsWith("Mehr als")) assert.ok(near(sum, s.all[id] || 0, 0.11), id + " " + sum)
        }
    }
})
test("Erfahrung: Tempo laut Bauplan, stets steigend", () => {
    let trips = 0
    const reached = {}
    for (let level = 1; level < LEVEL_CAP; level++) {
        assert.ok(H.needXp(level + 1) >= H.needXp(level) && H.needXp(level) % 10 === 0)
        const perTrip = B.XP_PACE.fights * B.XP_PER_FIGHT(level) + B.XP_PACE.quests * H.needXp(level)
        trips += H.needXp(level) / perTrip
        reached[level + 1] = trips
    }
    assert.ok(reached[2] < 1, "Der erste Aufstieg gelingt auf der ersten Expedition")
    assert.ok(reached[10] >= 9 && reached[10] <= 14, "Stufe 10 nach " + reached[10])
    assert.ok(reached[20] >= 28 && reached[20] <= 40, "Stufe 20 nach " + reached[20])
    assert.ok(reached[30] >= 55 && reached[30] <= 75, "Stufe 30 nach " + reached[30])
    for (let n = 0; n < 300; n++) assert.ok(H.masteryXp(n + 1) >= H.masteryXp(n))
    assert.equal(H.xpShare(10, 10), 1)
    assert.equal(H.xpShare(10, 7), 1)
    assert.ok(H.xpShare(10, 5) < 1 && H.xpShare(40, 1) === B.XP_LOW.min && H.xpShare(5, 30) === 1)
})
test("Erfahrung geht nie verloren, Punkte stimmen, Aufstieg heilt", () => {
    for (let seed = 1; seed <= 120; seed++) {
        const d = anyone(seed), hero = d.hero, level = hero.level, points = hero.talentPoints, attr = hero.attrPoints, earned = H.masteryEarned(hero), hp = hero.hp, out = []
        const spent = from => { let n = 0; for (let i = from; i < hero.level; i++) n += H.needXp(i); for (let i = earned; i < H.masteryEarned(hero); i++) n += H.masteryXp(i); return n }
        const got = H.gainXp(d, whole(d, 1, 60000), out)
        assert.equal(got, spent(level) + hero.xp)
        assert.ok(hero.xp < H.xpToNext(hero) && hero.level <= LEVEL_CAP)
        assert.equal(hero.talentPoints - points, hero.level - level)
        assert.equal(hero.attrPoints - attr, Math.floor(hero.level / 3) - Math.floor(level / 3))
        assert.equal(out.filter(one => one.kind === "stufe").length, hero.level - level)
        if (hero.level > level) assert.ok(hero.hp > hp && hero.hp <= H.heroStats(d).hpMax)
        else assert.equal(hero.hp, hp)
        clean(out)
    }
    const d = fresh(1, "kurier")
    for (const bad of [0, -5, NaN, undefined]) assert.equal(H.gainXp(d, bad, []), 0)
    assert.equal(d.hero.xp, 0)
    const easy = fresh(1, "kaserne"), hard = Object.assign(fresh(1, "kaserne"), { difficulty: "schwer" })
    assert.equal(H.gainXp(easy, 100), 100)
    assert.equal(H.gainXp(hard, 100), Math.round(100 * DIFFICULTY[2].xp))
    const old = fresh(1, "kaserne"); old.hero.level = 20
    assert.equal(H.gainXp(old, 100, null, 1), Math.round(100 * B.XP_LOW.min))
    const wise = fresh(1, "lazarett")
    assert.equal(H.gainXp(wise, 100), 115)
})
test("Aktionen: 200 zufällige Lebensläufe, Ablehnungen begründet und folgenlos, Punkte bleiben erhalten", () => {
    let refused = 0, done = 0
    for (let seed = 1; seed <= 200; seed++) {
        const d = { rng: seed * 77, n: 0 }
        let state = fresh(seed, ORIGINS[seed % 6].id)
        state.hero.level = 25; state.hero.talentPoints = 25; state.hero.attrPoints = 8; state.goods.money = 5000; state.base.rooms.kranken = whole(d, 0, 5)
        state = freeze(state)
        const wealth = one => Object.values(one.hero.talents).reduce((a, b) => a + b, 0) + one.hero.talentPoints
        const all = wealth(state)
        for (let i = 0; i < 40; i++) {
            const action = pick(d, [{ type: "held.talent", id: pick(d, TALENTS).id }, { type: "held.talent", id: pick(d, TALENTS).id }, { type: "held.talent", id: "x" }, { type: "held.attribut", id: pick(d, ATTRIBUTES).id }, { type: "held.attribut" }, { type: "held.meisterschaft", id: "wucht" }, { type: "held.umlernen" }])
            const text = JSON.stringify(state), r = perform(H.ACTIONS, state, action)
            assert.equal(JSON.stringify(state), text)
            if (!r.ok) { refused++; clean(r.error); assert.ok(/[.]$/.test(r.error), r.error); continue }
            done++
            clean(r.items)
            assert.ok(r.items.length === 1 && r.items[0].text)
            assert.deepEqual(perform(H.ACTIONS, state, action), r)
            assert.equal(wealth(r.state), all)
            assert.equal(H.checkHero(r.state.hero), "")
            for (const id of Object.keys(r.state.hero.talents)) if (r.state.hero.talents[id] > (state.hero.talents[id] || 0)) assert.ok(H.treePoints(state.hero, talent(id).tree) >= B.TREE_NEED[talent(id).row] && talent(id).needs.every(need => state.hero.talents[need]))
            assert.ok(r.state.hero.hp <= H.hpMaxOf(r.state))
            state = freeze(r.state)
        }
    }
    assert.ok(done > 1500 && refused > 1500, done + " / " + refused)
})
test("Umlernen: gibt alles zurück ausser dem ersten Talent und den Attributen", () => {
    const state = anyone(7)
    state.trip = null; state.battle = null; state.goods.money = 1000; state.base.rooms.kranken = 3
    const attrs = JSON.stringify(state.hero.attrs), gift = ORIGINS.find(one => one.id === state.hero.origin).gift, earned = H.masteryEarned(state.hero), r = perform(H.ACTIONS, freeze(state), { type: "held.umlernen" })
    assert.ok(r.ok, r.error)
    assert.deepEqual(r.state.hero.talents, { [gift]: 1 })
    assert.equal(r.state.hero.masteryPoints, earned)
    assert.equal(JSON.stringify(r.state.hero.attrs), attrs)
    assert.equal(1000 - r.state.goods.money, H.respecView(state).cost)
    assert.match(perform(H.ACTIONS, r.state, { type: "held.umlernen" }).error, /noch nichts/)
    const but = change => { const next = JSON.parse(JSON.stringify(state)); change(next); return perform(H.ACTIONS, freeze(next), { type: "held.umlernen" }).error }
    assert.match(but(s => { s.base.rooms.kranken = 2 }), /Stufe 3/)
    assert.match(but(s => { s.goods.money = 1 }), /fehlen/)
    assert.match(but(s => { s.trip = { items: [], goods: {} } }), /Basis/)
    assert.match(but(s => { s.battle = {} }), /Kampf/)
})
test("Meisterschaft: jeder Punkt wirkt, jeder etwas weniger", () => {
    assert.equal(MASTERIES.length, 8)
    assert.deepEqual(MASTERIES.map(one => one.id).sort(), Object.keys(B.MASTERY.stats).sort())
    for (const one of MASTERIES) for (const key of Object.keys(B.MASTERY.stats[one.id])) {
        assert.ok(stat(key))
        const at = n => H.masteryStats(one.id, n)[key], raw = n => B.MASTERY.stats[one.id][key] * n * B.MASTERY.half / (n + B.MASTERY.half)
        assert.ok(near(at(1), B.MASTERY.stats[one.id][key], 0.1))
        for (let n = 1; n < 400; n++) { assert.ok(at(n + 1) >= at(n)); assert.ok(raw(n + 1) - raw(n) < raw(n) - raw(n - 1)) }
        assert.ok(at(100000) <= B.MASTERY.stats[one.id][key] * B.MASTERY.half + 0.05)
    }
})
test("Ansichten sind vollständig und verändern nichts", () => {
    for (let seed = 500; seed < 560; seed++) {
        const state = freeze(anyone(seed)), view = H.heroView(state)
        clean(Object.assign({}, view, { rad: Object.assign({}, view.rad, { id: "" }), abilities: view.abilities }))
        assert.equal(view.attrs.length, 7)
        assert.equal(view.values.length, 5)
        assert.equal(view.resist.length, 5)
        assert.deepEqual(view.abilities.map(one => one.id), H.abilitiesOf(state))
        assert.ok(view.xp.share >= 0 && view.xp.share <= 1 && view.hp.share >= 0 && view.hp.share <= 1)
        for (const tree of TREES) {
            const one = H.treeView(state, tree.id)
            clean(Object.assign({}, one, { talents: one.talents.map(each => Object.assign({}, each, { ability: each.ability || 0 })) }))
            assert.equal(one.talents.length, 10)
            for (const each of one.talents) { assert.equal(each.can, perform(H.ACTIONS, state, { type: "held.talent", id: each.id }).ok, each.id); assert.equal(each.next.length === 0, each.rank === each.max) }
        }
    }
})
test("Beschädigte Figuren werden erkannt und bringen nichts zum Absturz", () => {
    const good = JSON.stringify(anyone(9).hero)
    assert.equal(H.checkHero(JSON.parse(good)), "")
    const spoil = [h => { h.level = 41 }, h => { h.level = "7" }, h => { h.xp = -1 }, h => { h.attrs.st = 17 }, h => { delete h.attrs }, h => { h.talents.xx = 1 }, h => { h.talents.fe_hand = 9 }, h => { h.mastery = [] }, h => { h.equip.helm = h.equip.nah || h.equip.prim || h.equip.sek }, h => { h.equip = null }, h => { h.active = "helm" }, h => { h.belt = [] }, h => { h.belt[0] = { id: "ration", n: 3 } }, h => { h.rad = 101 }, h => { h.hp = null }, h => { h.origin = "mars" }, h => { h.name = "" }]
    for (const change of spoil) { const hero = JSON.parse(good); change(hero); assert.ok(H.checkHero(hero), String(change)) }
    for (const bad of [null, undefined, 4, "x", [], {}]) assert.ok(H.checkHero(bad))
})
test("heroStats ist schnell genug für jede Anzeige", () => {
    const state = anyone(40), best = []
    for (let round = 0; round < 12; round++) { const start = performance.now(); for (let i = 0; i < 40; i++) H.heroStats(state); best.push((performance.now() - start) / 40) }
    assert.ok(Math.min(...best) < 3, Math.min(...best) + " ms")
})

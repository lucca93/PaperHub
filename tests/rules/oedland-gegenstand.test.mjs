// WASTELAND, items: generation, stats, modules, comparison, views, balance. Run: node --test tests/rules/oedland-gegenstand.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import * as G from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import * as B from "../../modules/ch.paperhub.oedland/rules/balance/gegenstand.mjs"
import { FIXED, LV_MAX, MOD_QUALITY, RARITY, grow } from "../../modules/ch.paperhub.oedland/rules/balance/grund.mjs"
import { SHOCK_AP } from "../../modules/ch.paperhub.oedland/rules/balance/kampf.mjs"
import { AMMO, CLASSES, DAMAGE, TRAITS, WEAPONS, weapon, weaponClass } from "../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { MODS, MOD_FX, SLOTS, mod } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"
import { GEAR, gear } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { AFFIXES, LEGENDS, RARITIES, UNIQUES, affix, unique } from "../../modules/ch.paperhub.oedland/rules/data/besonderes.mjs"
import { chance, pick, roll, whole } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { STATS, stat } from "../../modules/ch.paperhub.oedland/rules/werte.mjs"

const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
const seeded = seed => ({ rng: seed * 7919 + 13, nextId: 1 })
const number = text => Number(text.replace("−", "-").replace(",", ".").replace(/[^0-9.\-]/g, ""))
const plain = (base, lv = 20, extra) => freeze(Object.assign(G.makeWeapon(seeded(1), { base, lv, rar: 0 }), extra))
const part = (base, q = 2, id = 900) => freeze({ id, k: "m", base, q, fav: false })
const fitting = item => { const out = []; for (const slot of weaponClass(weapon(item.base).cls).slots) for (const one of MODS) if (one.slot === slot && !G.fits(item, slot, part(one.id))) out.push(one); return out }
const with_ = (item, base, q = 2) => { const made = G.attach(item, mod(base).slot, part(base, q)); assert.equal(made.error, "", item.base + " " + base); return freeze(made.weapon) }
// Everything that can end up on the screen must be clean
function clean(value, path = "") {
    if (typeof value === "number") assert.ok(Number.isFinite(value), path + " ist keine Zahl")
    else if (typeof value === "string") assert.ok(!/undefined|NaN|Infinity|\[object|null|\{\w+%?\}|!|ß|±|  | -\d|^-\d/.test(value), path + ": " + value)
    else if (value === undefined) assert.fail(path + " fehlt")
    else if (value && typeof value === "object") for (const key of Object.keys(value)) clean(value[key], path + "." + key)
}
// Weapon with random equipment up to the limit
function loaded(d, lv) {
    let item = G.rollItem(d, { lv, luck: whole(d, 0, 200), kinds: ["w"], minRar: whole(d, 0, 4), maxRar: 5 })
    for (const slot of Object.keys(item.mods)) {
        const options = MODS.filter(one => one.slot === slot && !G.fits(item, slot, part(one.id)))
        if (options.length && chance(d, 70)) item = G.attach(item, slot, G.makeMod(d, { base: pick(d, options).id, q: whole(d, 1, 5) })).weapon
    }
    if (chance(d, 10)) item = Object.assign({}, item, { dur: 0 })
    return freeze(item)
}
// Hero stats from nothing to far beyond the attainable
function bonusOf(d, most) {
    const out = { modul: whole(d, 0, 12) }
    for (const one of STATS) if (chance(d, 45)) out[one.id] = FIXED.includes(one.id) || one.id === "kg" ? whole(d, -2, 2) : whole(d, -most, most)
    return freeze(out)
}
const FINITE = ["min", "max", "avg", "shots", "use", "ap", "acc", "crit", "critd", "range", "best", "near", "covpen", "pierce", "mag", "reload", "kg", "dur", "durMax", "wear", "sparen", "lebens", "perAp"]

test("Zufallsfunde sind gültig, passen zur Stufe und wiederholen sich mit demselben Startwert", () => {
    for (let seed = 1; seed <= 1500; seed++) {
        const wish = freeze({ lv: 1 + seed % 60, luck: seed % 5 * 40, minRar: seed % 7 === 0 ? 3 : 0, maxRar: seed % 3 === 0 ? 5 : 4 }), a = seeded(seed), b = seeded(seed), one = G.rollItem(a, wish)
        assert.deepEqual(G.rollItem(b, wish), one)
        assert.deepEqual(a, b)
        assert.deepEqual(Object.keys(a), ["rng", "nextId"])
        assert.equal(G.checkItem(one), "", JSON.stringify(one))
        assert.deepEqual(JSON.parse(JSON.stringify(one)), one)
        assert.ok(one.id < a.nextId)
        const base = one.k === "w" ? weapon(one.base) : one.k === "g" ? gear(one.base) : mod(one.base)
        assert.ok(one.uq || base.from <= wish.lv, one.base + " auf Stufe " + wish.lv)
        if (one.k === "m") { assert.ok(one.q >= wish.minRar + 1 && one.q <= 5); continue }
        assert.ok(one.rar >= wish.minRar && one.rar <= wish.maxRar)
        assert.ok(one.lv >= Math.max(1, wish.lv - 2) && one.lv <= wish.lv + 1)
        assert.ok(one.dur >= 0 && one.dur <= base.dur && (base.dur === 0 || one.dur > 0))
        assert.equal(!!one.uq, one.rar === 5)
        assert.equal(!!one.leg, one.rar === 4)
        assert.equal(new Set(one.aff.map(each => each[0])).size, one.aff.length)
        assert.equal(one.aff.length, RARITIES[one.rar].affixes)
        const on = one.k === "w" ? "w" : base.slot === "zub" ? "z" : "g"
        for (const each of one.aff) { const rule = affix(each[0]); assert.equal(rule.on, on); assert.ok(each[1] >= rule.lo && each[1] <= rule.hi, each.join(" ")) }
        if (one.k === "w") {
            const worn = Object.keys(one.mods).filter(slot => one.mods[slot])
            assert.ok(worn.length <= 1)
            for (const slot of worn) assert.ok(mod(one.mods[slot].base).from <= wish.lv && one.mods[slot].id !== one.id)
            assert.ok(one.rounds <= G.weaponStats(one).mag)
        }
    }
})

test("Filter der Zufallsfunde wirken, unmögliche Wünsche liefern null", () => {
    for (let seed = 1; seed <= 400; seed++) {
        const d = seeded(seed), lv = 1 + seed % 40, cls = CLASSES[seed % CLASSES.length].id, slot = SLOTS[seed % SLOTS.length].id
        const gun = G.rollItem(d, { lv, kinds: ["w"], classes: [cls] })
        if (gun) assert.equal(weapon(gun.base).cls, cls); else assert.ok(!WEAPONS.some(one => one.cls === cls && one.from <= lv))
        const piece = G.rollItem(d, { lv, kinds: ["m"], slots: [slot] })
        if (piece) assert.equal(mod(piece.base).slot, slot); else assert.ok(!MODS.some(one => one.slot === slot && one.from <= lv))
        const suited = G.rollItem(d, { lv, kinds: ["m"], classes: [cls] })
        if (suited) assert.ok(mod(suited.base).fits.includes(cls))
        const coat = G.rollItem(d, { lv, kinds: ["g"], slots: ["koerper"] })
        if (coat) assert.equal(gear(coat.base).slot, "koerper")
        const fresh = G.rollItem(d, { lv, kinds: ["w"], minRar: 2, maxRar: 2, exact: true })
        assert.deepEqual([fresh.lv, fresh.rar, fresh.dur, fresh.rounds], [lv, 2, weapon(fresh.base).dur, weapon(fresh.base).mag])
    }
    assert.equal(G.rollItem(seeded(1), { lv: 1, kinds: ["w"], classes: ["exper"] }), null)
    assert.equal(G.rollItem(seeded(1), { lv: 1, kinds: ["m"], slots: ["energie"] }), null)
})

test("Seltenheit: selten bleibt selten, Glück und Stufe helfen, Einzigartiges nur auf Wunsch", () => {
    const share = (lv, luck, maxRar) => { const d = seeded(77 + lv), n = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 8000; i++) n[G.rollItem(d, { lv, luck, kinds: ["g"], maxRar }).rar]++; return n.map(value => value / 80) }
    const low = share(1, 0), mid = share(20, 0), lucky = share(20, 100), open = share(40, 0, 5)
    assert.ok(low[0] > 60 && low[2] + low[3] + low[4] === 0, low.join(" "))
    assert.ok(mid[0] > 50 && mid[0] < 64 && mid[1] > 25 && mid[1] < 35 && mid[2] > 7 && mid[2] < 12 && mid[3] > 2 && mid[3] < 4.5 && mid[4] > 0.4 && mid[4] < 1.6 && mid[5] === 0, mid.join(" "))
    assert.ok(lucky[4] > mid[4] * 1.5 && lucky[0] < mid[0], lucky.join(" "))
    assert.ok(open[5] > 0.02 && open[5] < 0.6, open.join(" "))
})

test("Waffenwerte bleiben mit jeder Ausstattung und jedem Bonus in den Grenzen", () => {
    for (let seed = 1; seed <= 1200; seed++) {
        const d = seeded(seed), item = loaded(d, 1 + seed % 60), bonus = seed % 4 === 0 ? undefined : bonusOf(d, seed % 4 * 60), before = JSON.stringify(item), s = G.weaponStats(item, bonus), base = weapon(item.base), cap = B.WEAPON_CAP
        assert.equal(JSON.stringify(item), before)
        assert.deepEqual(G.weaponStats(item, bonus), s)
        for (const key of FINITE) assert.ok(typeof s[key] === "number" && Number.isFinite(s[key]), key + " " + item.base)
        for (const group of [s.chances, s.versus]) for (const key of Object.keys(group)) assert.ok(Number.isFinite(group[key]))
        assert.ok(s.min > 0 && s.min <= s.avg && s.avg <= s.max)
        assert.ok(s.ap >= 1 && s.reload >= 0)
        assert.ok(s.acc >= 5 && s.acc <= cap.acc && s.crit >= 0 && s.crit <= cap.crit && s.critd >= 0 && s.critd <= cap.critd)
        assert.ok(s.best >= 1 && s.best <= s.range && s.range <= 9)
        assert.ok(s.pierce >= cap.pierceLo && s.pierce <= cap.pierce && s.covpen >= 0 && s.covpen <= cap.covpen && s.sparen >= 0 && s.sparen <= cap.sparen && s.lebens >= 0 && s.lebens <= cap.lebens)
        for (const key of Object.keys(s.chances)) assert.ok(s.chances[key] >= 0 && s.chances[key] <= cap.chance)
        assert.ok(s.wear >= cap.wearLo && s.kg > 0 && s.durMax >= 10 && s.dur >= 0 && s.dur <= s.durMax)
        assert.ok(base.mag ? s.mag >= Math.max(1, s.use) && Number.isInteger(s.mag) : s.mag === 0 && s.reload === 0)
        if (base.trait === "ton") assert.deepEqual([s.sure, s.crit, s.critd, s.acc], [true, 0, 0, 100])
        assert.equal(s.broken, item.dur === 0)
        for (const fx of s.fx) { assert.ok(MOD_FX[fx.id]); for (const key of Object.keys(fx)) if (key !== "id") assert.ok(Number.isFinite(fx[key]) && fx[key] >= 0) }
        assert.ok(s.perAp > 0 && G.powerOf(item, bonus) > 0)
    }
})

test("Beschädigtes: Schaden und Präzision der Waffe × 0,6, Rüstung × 0,4", () => {
    for (const one of WEAPONS) {
        const good = G.weaponStats(plain(one.id)), bad = G.weaponStats(plain(one.id, 20, { dur: 0 }))
        assert.ok(Math.abs(bad.avg / good.avg - 0.6) < 0.01, one.id)
        if (!good.sure) assert.ok(Math.abs(bad.acc / good.acc - 0.6) < 0.01)
        assert.ok(bad.broken && !good.broken)
        assert.ok(G.powerOf(plain(one.id, 20, { dur: 0 })) < G.powerOf(plain(one.id)) && G.valueOf(plain(one.id, 20, { dur: 0 })) < G.valueOf(plain(one.id)))
    }
    for (const one of GEAR) if (one.armor && one.dur) {
        const item = freeze(G.makeGear(seeded(1), { base: one.id, lv: 30, rar: 0 })), bad = G.gearStats(freeze(Object.assign({}, item, { dur: 0 })))
        assert.ok(Math.abs(bad.armor / G.gearStats(item).armor - 0.4) < 0.02 && bad.broken)
    }
})

// Module key → field in weaponStats. Sign: +1 larger, −1 smaller
const FIELD = { dmg: "avg", acc: "acc", crit: "crit", critd: "critd", ap: "ap", range: "range", near: "near", covpen: "covpen", pierce: "pierce", mag: "mag", reload: "reload", kg: "kg", dur: "durMax", wear: "wear", sparen: "sparen", brand: "brand", blut: "blut", giftc: "gift", schockc: "schock", frostc: "frost" }
const read = (s, key) => FIELD[key] in s.chances ? s.chances[FIELD[key]] : s[FIELD[key]]
test("Jeder Vorteil und jeder Nachteil jedes Moduls kommt an jeder passenden Waffe an", () => {
    let pairs = 0
    const worn = {}
    for (const base of WEAPONS) {
        const item = plain(base.id), bare = G.weaponStats(item), hero = G.weaponHeroStats(item)
        for (const one of fitting(item)) {
            let last = null
            worn[one.id] = true
            for (let q = 1; q <= 5; q++) {
                const armed = with_(item, one.id, q), s = G.weaponStats(armed), label = base.id + " " + one.id + " Güte " + q
                pairs++
                assert.notDeepEqual([s, G.weaponHeroStats(armed)], [bare, hero], label)
                for (const [key, sign] of Object.keys(one.plus).map(key => [key, 1]).concat(Object.keys(one.minus).map(key => [key, -1]))) {
                    const value = sign > 0 ? one.plus[key] : one.minus[key]
                    if (stat(key).where === "h") { assert.ok((G.weaponHeroStats(armed)[key] || 0) > (hero[key] || 0), label + " " + key); continue }
                    if (bare.sure && ["acc", "crit", "critd", "dmg"].includes(key)) continue               // with the resonator this turns into damage, see its own test
                    if (bare.close && (key === "covpen" || key === "near") && read(s, key) === read(bare, key)) assert.fail(label + ": " + key + " wirkt nicht")
                    if (key === "range" && bare.range === 9 && value > 0) continue                          // nothing reaches further than 9 spaces
                    if (key === "mag" && value < 0 && bare.mag === bare.use) continue                       // less than one attack never fits in
                    assert.ok((read(s, key) - read(bare, key)) * value > 0, label + ": " + key + " " + read(bare, key) + " → " + read(s, key))
                }
                if (one.fx) {
                    const fx = s.fx.filter(each => each.id === one.fx)
                    assert.equal(fx.length, 1, label)
                    for (const key of Object.keys(B.MOD_FX[one.fx])) if (key !== "grow" && key !== "shrink") assert.ok(fx[0][key] > 0, label + " " + key)
                } else assert.equal(s.fx.length, 0)
                // More quality never hurts and helps wherever something can grow
                if (last) assert.ok(G.powerOf(armed) >= G.powerOf(last) - 0.02, label + ": " + G.powerOf(last) + " → " + G.powerOf(armed))
                last = armed
            }
        }
    }
    assert.ok(pairs > 5000, String(pairs))
    assert.deepEqual(MODS.filter(one => !worn[one.id]).map(one => one.id), [], "Module ohne passende Waffe")
})

test("Der Resonator macht aus Präzision und kritischer Chance Schaden", () => {
    const item = plain("x_reson"), bare = G.weaponStats(item)
    assert.ok(G.weaponStats(with_(item, "o_rot")).avg > bare.avg)
    assert.ok(G.weaponStats(item, { acc: 10 }).avg > bare.avg && G.weaponStats(item, { crit: 10 }).avg > bare.avg)
    assert.ok(G.damageSteps(with_(item, "o_rot")).some(one => one.text.indexOf("Der Ton") === 0))
})

test("Gleiche Modulfähigkeiten an einer Waffe zählen zusammen", () => {
    const item = with_(with_(plain("p_kurz"), "l_kurz", 3), "r_schnell", 3), fx = G.weaponStats(item).fx
    assert.deepEqual(fx.filter(one => one.id === "schnellerste").map(one => one.ap), [2])
})

test("fits und attach: Ablehnungen nennen den Grund und ändern nichts, Überzähliges kommt zurück", () => {
    let refused = 0
    for (const base of WEAPONS) {
        const item = plain(base.id, 10, { rounds: base.mag })
        for (const one of MODS) for (const slot of SLOTS) {
            const piece = part(one.id, 3), reason = G.fits(item, slot.id, piece), made = G.attach(item, slot.id, piece)
            assert.equal(made.error, reason)
            if (reason) {
                refused++
                assert.ok(/^[A-ZÄÖÜ«].{8,}\.$/.test(reason), reason)
                clean(reason)
                assert.equal(made.weapon, item)
                assert.deepEqual([made.removed, made.spare], [null, 0])
                continue
            }
            const s = G.weaponStats(made.weapon)
            assert.equal(made.weapon.mods[slot.id], piece)
            assert.equal(made.removed, null)
            assert.equal(made.weapon.rounds + made.spare, base.mag)
            assert.ok(made.weapon.rounds <= s.mag)
            assert.equal(G.checkItem(made.weapon), "")
            const off = G.attach(freeze(made.weapon), slot.id, null)
            assert.equal(off.removed, piece)
            assert.deepEqual(off.weapon.mods, item.mods)
            assert.deepEqual(G.weaponStats(Object.assign({}, off.weapon, { rounds: item.rounds })), G.weaponStats(item))
        }
    }
    assert.ok(refused > 10000)
    const swap = G.attach(with_(plain("p_kurz"), "o_rot"), "optik", part("o_kimme"))
    assert.equal(swap.removed.base, "o_rot")
    for (const odd of [G.fits(null, "optik", part("o_rot")), G.fits(plain("p_kurz"), "optik", null), G.fits(plain("p_kurz"), "quatsch", part("o_rot")), G.attach(plain("p_kurz"), "energie", null).error, G.fits(part("o_rot"), "optik", part("o_rot"))]) assert.ok(odd.length > 8)
})

test("powerOf und valueOf wachsen mit Stufe, Seltenheit und Güte", () => {
    for (let seed = 1; seed <= 500; seed++) {
        const d = seeded(seed), item = G.rollItem(d, { lv: 2 + seed % 58, kinds: seed % 2 ? ["w"] : ["g"], maxRar: 4 }), up = freeze(Object.assign({}, item, { lv: item.lv + 1 }))
        freeze(item)
        assert.ok(G.valueOf(up) > G.valueOf(item), "Wert " + item.base + " " + item.lv)
        assert.ok(G.powerOf(up) >= G.powerOf(item), "Stärke " + item.base + " " + item.lv + ": " + G.powerOf(item) + " → " + G.powerOf(up))
        if (item.k === "w") assert.ok(G.powerOf(up) > G.powerOf(item))
        if (item.rar < 4) {
            const rare = freeze(Object.assign({}, item, { rar: item.rar + 1 }))
            assert.ok(G.valueOf(rare) > G.valueOf(item) && G.powerOf(rare) >= G.powerOf(item))
            const real = G.raiseRarity(d, item)
            assert.ok(G.powerOf(real) > G.powerOf(item), item.base)
        }
    }
    for (const one of MODS) for (let q = 2; q <= 5; q++) {
        assert.ok(G.valueOf(part(one.id, q)) > G.valueOf(part(one.id, q - 1)), one.id)
        assert.ok(G.powerOf(part(one.id, q)) > G.powerOf(part(one.id, q - 1)), one.id + " " + q)
    }
    for (const base of WEAPONS) assert.ok(G.valueOf(with_(plain(base.id), fitting(plain(base.id))[0].id)) > G.valueOf(plain(base.id)))
})

test("Aufwerten: Stufe, Zusatz und Seltenheit liefern neue, gültige Gegenstände", () => {
    for (let seed = 1; seed <= 400; seed++) {
        const d = seeded(seed), item = freeze(G.rollItem(d, { lv: 20, kinds: ["w", "g"], minRar: seed % 4, maxRar: seed % 4 })), raised = G.raiseLevel(item, item.lv + 5)
        assert.deepEqual([raised.lv, raised.up, raised.aff], [item.lv + 5, 1, item.aff])
        if (item.aff.length) {
            const at = seed % item.aff.length, next = G.rerollAffix(d, item, at)
            assert.equal(G.checkItem(next), "")
            assert.ok(!item.aff.some(one => one[0] === next.aff[at][0]), "derselbe Zusatz kam wieder")
            assert.deepEqual(next.aff.filter((one, i) => i !== at), item.aff.filter((one, i) => i !== at))
        }
        const rare = G.raiseRarity(d, item)
        assert.equal(rare.rar, item.rar + 1)
        assert.equal(rare.aff.length, RARITIES[rare.rar].affixes)
        assert.deepEqual(rare.aff.slice(0, item.aff.length), item.aff)
        assert.equal(!!rare.leg, rare.rar === 4)
        assert.equal(G.checkItem(rare), "")
    }
    const rare = G.makeWeapon(seeded(3), { uq: "u_mira", lv: 9 })
    assert.equal(G.raiseRarity(seeded(4), rare), rare)
    assert.equal(G.raiseLevel(rare, 500).lv, LV_MAX)
})

test("Die Schadensrechnung in der Ansicht endet beim echten Mittelwert", () => {
    for (let seed = 1; seed <= 800; seed++) {
        const d = seeded(seed), item = loaded(d, 1 + seed % 50), bonus = seed % 2 ? bonusOf(d, 40) : undefined, steps = G.damageSteps(item, bonus), s = G.weaponStats(item, bonus)
        assert.ok(Math.abs(number(steps[steps.length - 1].value) - s.avg) <= 0.11, item.base + ": " + steps[steps.length - 1].value + " statt " + s.avg)
        assert.equal(number(steps[0].value), weapon(item.base).dmg)
        clean(steps)
    }
})

test("Vergleich: Richtung stimmt, Spiegelbild ist umgekehrt, Gleiches ist gleich", () => {
    const core = ["perAp", "dmg", "ap", "acc"], badUp = ["ap", "reload", "use", "wear", "kg"]
    for (let seed = 1; seed <= 900; seed++) {
        const d = seeded(seed), kinds = [["w"], ["m"], ["g"]][seed % 3], make = () => seed % 3 === 0 ? loaded(d, 20) : freeze(G.rollItem(d, { lv: 25, kinds, maxRar: 5 })), a = make(), b = make(), ab = G.compareItems(a, b), ba = G.compareItems(b, a)
        clean(ab, a.base + "/" + b.base)
        assert.deepEqual(ab.map(one => [one.id, one.now, one.before]).sort(), ba.map(one => [one.id, one.before, one.now]).sort())
        for (const one of ab) {
            const mirror = ba.filter(each => each.id === one.id)[0]
            assert.equal(one.better, -mirror.better || 0, one.id)
            assert.ok([-1, 0, 1].includes(one.better) && one.name && one.text)
            if (/^[+−]/.test(one.text) && one.better) {
                const up = one.text[0] === "+", bad = badUp.includes(one.id) || !!(stat(one.id) && stat(one.id).good < 0)
                assert.equal(one.better, up === bad ? -1 : 1, a.base + "/" + b.base + " " + one.id + " " + one.text)
            }
        }
        if (a.k === "w") assert.deepEqual(ab.slice(0, 4).map(one => one.id), core)
        const same = G.compareItems(a, a)
        assert.ok(same.every(one => one.better === 0 && one.text === "gleich"))
        assert.deepEqual(same.map(one => one.id), a.k === "w" ? core : [])
        const alone = G.compareItems(a, null)
        clean(alone)
        // Empty slot: weapon stats are shown without a rating, abilities and character stats count as gain or loss
        if (a.k === "w") assert.ok(alone.length >= 4 && alone.every(one => one.id.indexOf("f_") === 0 || (stat(one.id) && stat(one.id).where === "h") || (one.better === 0 && one.before === "–" && one.text === "")))
    }
    assert.deepEqual(G.compareItems(plain("p_kurz"), part("o_rot")), [])
    assert.deepEqual(G.compareItems(null, null), [])
})

test("Waffe mit Modul gegen dieselbe ohne: jeder Vorteil und jeder Nachteil hat eine Zeile", () => {
    const row = (rows, id) => rows.filter(one => one.id === id)[0]
    let seen = 0
    for (const base of WEAPONS) {
        const item = plain(base.id), bare = G.weaponStats(item)
        for (const one of fitting(item)) {
            const armed = with_(item, one.id, 3), rows = G.compareItems(armed, item), s = G.weaponStats(armed)
            clean(rows, base.id + " " + one.id)
            for (const key of Object.keys(one.plus).concat(Object.keys(one.minus))) {
                if (stat(key).where === "h") { assert.equal(row(rows, key).better, 1); continue }
                const now = read(s, key), before = read(bare, key), id = key === "giftc" ? "gift" : key === "schockc" ? "schock" : key === "frostc" ? "frost" : key === "dur" ? "durMax" : key
                if (Math.round(now * 10) === Math.round(before * 10) || (Math.round(now) === Math.round(before) && key !== "kg" && key !== "wear" && key !== "dmg")) continue
                const found = row(rows, id), grew = now > before
                seen++
                assert.ok(found, base.id + " " + one.id + ": Zeile " + id + " fehlt")
                assert.equal(found.better, (grew ? 1 : -1) * stat(key).good, base.id + " " + one.id + " " + id)
            }
            if (one.fx) assert.equal(row(rows, "f_" + one.fx).better, one.fx === "rueckschlag" ? -1 : 1)
            assert.ok(rows.some(each => each.better === 1), base.id + " " + one.id + " bringt sichtbar nichts")
            // The layers show the same direction as the calculation
            const scenes = G.situationRows(armed, item)
            clean(scenes)
            assert.equal(scenes.length, B.SITUATIONS.length)
            for (let i = 0; i < scenes.length; i++) if (scenes[i].better) assert.equal(scenes[i].better, G.inSituation(s, B.SITUATIONS[i]) > G.inSituation(bare, B.SITUATIONS[i]) ? 1 : -1)
        }
    }
    assert.ok(seen > 1500, String(seen))
})

test("Ansichten sind vollständig und fertig für die Anzeige", () => {
    const keys = ["id", "k", "base", "title", "kind", "rarity", "lv", "lines", "traits", "story", "kg", "dur", "durMax", "value", "fav", "fits"]
    const check = (item, bonus) => {
        const before = JSON.stringify(item), view = G.itemView(item, bonus)
        assert.equal(JSON.stringify(item), before)
        for (const key of keys) assert.ok(view[key] !== undefined, key)
        clean(view, item.base)
        assert.ok(view.title && view.kind && view.story && view.fits && view.rarity.name && view.rarity.sign && view.rarity.colour)
        for (const one of view.lines) assert.ok(one.id && one.text && [true, false, null].includes(one.good), JSON.stringify(one))
        for (const one of view.traits) assert.ok(one.name && one.text.length > 8, JSON.stringify(one))
        assert.ok(Number.isInteger(view.value) && view.value >= 1 && view.power > 0)
        if (item.k !== "m") assert.equal(view.affixes.length, item.aff.length)
        if (item.k === "w") assert.deepEqual(view.slots.map(one => one.slot), weaponClass(weapon(item.base).cls).slots)
        return view
    }
    for (let seed = 1; seed <= 900; seed++) {
        const d = seeded(seed), bonus = seed % 2 ? bonusOf(d, 30) : undefined
        check(seed % 3 === 0 ? loaded(d, 1 + seed % 60) : freeze(G.rollItem(d, { lv: 1 + seed % 60, maxRar: 5 })), bonus)
    }
    for (const one of WEAPONS) check(plain(one.id))
    for (const one of GEAR) check(freeze(G.makeGear(seeded(2), { base: one.id, lv: 9, rar: 4 })))
    for (const one of UNIQUES) { const view = check(freeze((one.kind === "w" ? G.makeWeapon : G.makeGear)(seeded(5), { uq: one.id, lv: one.from }))); assert.equal(view.title, one.name); assert.equal(view.rarity.id, 5); assert.equal(view.story, one.story) }
    for (const one of MODS) for (let q = 1; q <= 5; q++) {
        const view = check(part(one.id, q)), good = view.lines.filter(each => each.good), bad = view.lines.filter(each => !each.good), fx = view.traits.filter(each => each.good).length
        assert.ok(good.length + fx >= 1, one.id + " ohne Vorteil")
        assert.ok(bad.length + (view.traits.length - fx) >= (Object.keys(one.minus).filter(key => one.minus[key] * stat(key).good < 0).length ? 1 : 0), one.id)
        assert.ok(G.modText(part(one.id, q)).length > 5)
    }
})

test("Kleidung: feste Werte wachsen, Feststehendes und Nachteile bleiben, Unverwüstliches nutzt sich nicht ab", () => {
    for (const one of GEAR) {
        const low = G.gearStats(freeze(G.makeGear(seeded(1), { base: one.id, lv: 1, rar: 0 }))), high = G.gearStats(freeze(G.makeGear(seeded(1), { base: one.id, lv: 40, rar: 0 })))
        assert.ok(!one.armor || Math.abs(high.armor / low.armor - grow(0.1, 40)) < 0.05)
        for (const key of Object.keys(one.stats)) if (FIXED.includes(key) || one.stats[key] * stat(key).good < 0) assert.equal(high.stats[key], one.stats[key], one.id + " " + key); else assert.ok(high.stats[key] > low.stats[key], one.id + " " + key)
    }
    for (let seed = 1; seed <= 300; seed++) {
        const d = seeded(seed), item = freeze(G.rollItem(d, { lv: 30, kinds: ["w", "g"], maxRar: 5 })), left = G.wornDown(item, roll(d) * 60)
        assert.ok(left >= 0 && left <= Math.max(item.dur, 0) && Number.isFinite(left))
        if (G.durMaxOf(item)) assert.ok(G.wornDown(item, 5) < item.dur || item.dur === 0)
    }
    const coat = G.makeGear(seeded(1), { uq: "u_naht", lv: 12 })
    assert.deepEqual([G.durMaxOf(coat), G.wornDown(coat, 50), G.gearStats(Object.assign({}, coat, { dur: 0 })).broken], [0, coat.dur, false])
})

test("Abkürzungen für Haltbarkeit und Heldenwerte sagen dasselbe wie die ganze Rechnung", () => {
    const d = seeded(31)
    for (let i = 0; i < 1500; i++) {
        const lv = 1 + i % 45, item = i % 3 ? G.rollItem(d, { lv, luck: 80, maxRar: 5, kinds: ["g"] }) : loaded(d, lv)
        assert.equal(G.durMaxOf(item), (item.k === "w" ? G.weaponStats(item) : G.gearStats(item)).durMax, item.base)
    }
    // Every module that gives the character something arrives on every matching weapon
    for (const base of WEAPONS) for (const one of fitting(plain(base.id))) {
        const item = with_(plain(base.id), one.id, 3), before = G.weaponHeroStats(plain(base.id)), after = G.weaponHeroStats(item), all = G.modStats(part(one.id, 3), null, base.cls)
        for (const key of Object.keys(all.plus).concat(Object.keys(all.minus))) if (stat(key).where === "h") assert.equal(Math.round(((after[key] || 0) - (before[key] || 0)) * 10), Math.round((all.plus[key] || all.minus[key]) * 10), base.id + " " + one.id)
    }
})
test("checkItem erkennt Beschädigtes und wirft nie", () => {
    const junk = [null, undefined, 0, "x", [], {}, { id: 0 }, { id: 1, k: "z" }, { id: 1, k: "w", base: "gibtsnicht" }, { id: 1, k: "m", base: "o_rot", q: 9 }]
    for (const one of junk) assert.ok(G.checkItem(one).length > 3)
    for (let seed = 1; seed <= 1500; seed++) {
        const d = seeded(seed), item = JSON.parse(JSON.stringify(loaded(d, 30))), key = pick(d, Object.keys(item)), broken = Object.assign({}, item)
        broken[key] = pick(d, [null, -1, "x", {}, [], 1e12, true])
        const word = G.checkItem(broken)
        assert.equal(typeof word, "string")
        if (word === "") { const s = G.weaponStats(broken); for (const each of FINITE) assert.ok(Number.isFinite(s[each]), key + " " + JSON.stringify(broken[key])) }
    }
    for (const key of ["base", "lv", "rar", "aff", "dur", "mods", "rounds", "presets"]) { const item = Object.assign({}, plain("p_kurz")); delete item[key]; assert.ok(G.checkItem(item), key) }
    assert.ok(G.checkItem(Object.assign({}, plain("p_kurz"), { mods: Object.assign({}, plain("p_kurz").mods, { optik: part("m_gross") }) })))
})

// ---- Balance

const mean = list => list.reduce((a, b) => a + b, 0) / list.length
const byClass = of => CLASSES.map(one => ({ id: one.id, v: mean(WEAPONS.filter(each => each.cls === one.id).map(of)) }))
const spread = list => Math.max(...list.map(one => one.v)) / Math.min(...list.map(one => one.v))
test("Waffenarten liegen auf gleicher Stufe nah beieinander", () => {
    for (const [lv, rar] of [[1, 0], [20, 0], [40, 0]]) {
        const item = id => freeze(Object.assign(G.makeWeapon(seeded(1), { base: id, lv, rar }), {})), rate = byClass(one => G.weaponStats(item(one.id)).perAp), power = byClass(one => G.powerOf(item(one.id)))
        assert.ok(spread(rate) <= 1.27, "perAp " + JSON.stringify(rate))
        assert.ok(spread(power) <= 1.27, "Stärke " + JSON.stringify(power))
        const all = WEAPONS.map(one => ({ id: one.id, v: G.powerOf(item(one.id)) }))
        assert.ok(spread(all) <= 1.4, "einzelne Waffen " + spread(all))
        const get = id => power.filter(one => one.id === id)[0].v, usual = mean(["pistole", "gewehr", "flinte", "auto", "energie", "nah"].map(get))
        assert.ok(get("improv") < usual * 0.95 && get("exper") > usual * 1.03 && get("exper") < usual * 1.2)
    }
    // With random additions the picture stays the same
    for (const rar of [2, 4]) {
        const power = byClass(one => mean([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(seed => G.powerOf(G.makeWeapon(seeded(seed), { base: one.id, lv: 25, rar })))))
        assert.ok(spread(power) <= 1.33, "Seltenheit " + rar + " " + JSON.stringify(power))
    }
})

test("Voll ausgerüstet hängt keine Waffenart die anderen ab", () => {
    // Per slot the module with the greatest effect, three times in turn
    const best = (id, lv, q) => {
        let item = plain(id, lv)
        for (let turn = 0; turn < 2; turn++) for (const slot of weaponClass(weapon(id).cls).slots) {
            let top = item, score = G.powerOf(G.attach(item, slot, null).weapon)
            for (const one of MODS) if (one.slot === slot && one.from <= lv && !G.fits(item, slot, part(one.id))) { const next = G.attach(item, slot, part(one.id, q)).weapon, value = G.powerOf(next); if (value > score) { score = value; top = next } }
            item = top
        }
        return G.powerOf(item)
    }
    for (const [lv, q, most] of [[30, 3, 1.3], [40, 5, 1.42]]) {
        const power = byClass(one => best(one.id, lv, q))
        assert.ok(spread(power) <= most, "Stufe " + lv + ": " + spread(power).toFixed(2) + " " + JSON.stringify(power))
    }
})

test("Improvisiertes ist billig, Experimentelles teuer und hat einen Haken", () => {
    const price = cls => mean(WEAPONS.filter(one => one.cls === cls).map(one => G.valueOf(plain(one.id)))), usual = mean(["pistole", "gewehr", "flinte", "auto"].map(price))
    assert.ok(price("improv") < usual * 0.75 && price("exper") > usual * 1.5)
    for (const one of WEAPONS) if (one.cls === "exper") assert.ok(one.dur <= 65 && one.ammo === "zelle" && one.trait)
})

test("Kein Modul ist an seinem Platz in jeder Lage und in jedem Nutzen das beste", () => {
    const heroes = [null, { acc: 25 }, { crit: 25, critd: 50 }, { dmg: 60 }], num = (s, id) => { for (const one of s.fx) if (one.id === id) return one.chance || one.part || one.ap || 1; return 0 }
    const vector = item => {
        const out = []
        for (const bonus of heroes) { const s = G.weaponStats(item, bonus); for (const one of B.SITUATIONS) out.push(Math.round(G.inSituation(s, one) * 1e4)) }
        const s = G.weaponStats(item), h = G.weaponHeroStats(item)
        return out.concat([-s.kg, s.durMax, -s.wear, s.sparen, num(s, "leise"), h.ausw || 0, h.fund || 0, s.chances.frost, num(s, "stoeren"), num(s, "blenden"), num(s, "dornen"), -num(s, "rueckschlag"), s.range, s.mag])
    }
    const kings = [], beaten = {}
    let pairs = 0, lost = 0
    for (const base of WEAPONS) {
        const item = plain(base.id), all = fitting(item)
        for (const slot of weaponClass(base.cls).slots) {
            const here = all.filter(one => one.slot === slot), values = here.map(one => vector(with_(item, one.id, 3))), beats = (a, b) => a.every((value, i) => value >= b[i]) && a.some((value, i) => value > b[i])
            assert.ok(here.length >= 2, base.id + " hat am Platz " + slot + " keine Wahl")
            for (let i = 0; i < here.length; i++) {
                let wins = 0
                for (let j = 0; j < here.length; j++) if (i !== j) { pairs++; if (beats(values[i], values[j])) { wins++; lost++; beaten[here[j].id] = (beaten[here[j].id] || 0) + 1 } }
                if (wins === here.length - 1) kings.push(base.id + " " + here[i].id)
            }
        }
    }
    assert.deepEqual(kings, [])
    assert.ok(lost / pairs < 0.005, lost + " von " + pairs)
    // No module is completely outclassed by another one on the majority of its weapons
    for (const id of Object.keys(beaten)) assert.ok(beaten[id] <= WEAPONS.filter(one => mod(id).fits.includes(one.cls)).length / 2, id + " " + beaten[id])
})

// ---- Data

test("Reichweite über dem Feld hinaus hilft beim Zielen, und feine Module sind kaum je schwächer als ein leerer Platz", () => {
    const far = plain("g_langohr"), s = G.weaponStats(far), more = G.weaponStats(with_(far, "l_lang", 3))
    assert.equal(more.range, 9)
    assert.ok(more.acc - s.acc >= G.modStats(part("l_lang", 3), null, "gewehr").plus.acc + B.RANGE_OVER * (s.range + 1 - 9) - 0.01)
    for (const one of ["s_klapp", "s_leicht", "m_leicht", "l_kurz"]) {
        const all = WEAPONS.map(w => plain(w.id)).filter(w => fitting(w).some(m => m.id === one)), worse = all.filter(w => Math.round(G.powerOf(with_(w, one, 3)) - G.powerOf(w)) < 0)
        assert.ok(worse.length <= 1, one + ": " + worse.map(w => w.base))
    }
})
test("Daten: Kennungen eindeutig, Schlüssel bekannt, zu jedem Text gibt es Zahlen und umgekehrt", () => {
    for (const all of [WEAPONS, MODS, GEAR, AFFIXES, LEGENDS, UNIQUES]) assert.equal(new Set(all.map(one => one.id)).size, all.length)
    const known = (stats, label) => { for (const key of Object.keys(stats)) assert.ok(stat(key), label + " " + key) }
    for (const one of MODS) {
        known(one.plus, one.id); known(one.minus, one.id)
        assert.ok(Object.keys(one.minus).some(key => one.minus[key] * stat(key).good < 0), one.id + " hat keinen Nachteil")
        assert.ok(SLOTS.some(each => each.id === one.slot) && one.fits.length && one.fits.every(id => weaponClass(id).slots.includes(one.slot)), one.id)
        assert.ok(!one.fx || (MOD_FX[one.fx] && B.MOD_FX[one.fx]), one.id)
        assert.ok(one.from >= 1 && one.from <= 40 && one.text)
        for (const key of Object.keys(one.plus)) assert.ok(one.plus[key] * stat(key).good > 0 || one.id === "h_feder", one.id + " " + key)
    }
    for (const one of GEAR) known(one.stats, one.id)
    for (const one of UNIQUES) { known(one.stats, one.id); assert.ok(B.UNIQUE[one.fx] && one.fxText && one.source && (one.kind === "w" ? weapon(one.base) : gear(one.base))) }
    for (const one of AFFIXES) { assert.ok(stat(one.stat) && Math.abs(one.lo) + Math.abs(one.hi) > 0 && one.lo <= one.hi && one.weight > 0, one.id); assert.ok(one.on === "w" ? stat(one.stat).where === "w" : true) }
    for (const one of WEAPONS) {
        assert.ok(weaponClass(one.cls) && DAMAGE.some(each => each.id === one.dtype) && (one.ammo === null ? one.mag === 0 && one.use === 0 : AMMO.some(each => each.id === one.ammo)), one.id)
        assert.ok(!one.trait || (TRAITS[one.trait] && B.TRAIT[one.trait]), one.id)
        assert.ok(one.best <= one.range && one.range <= 9 && one.ap >= 1 && one.spread > 0 && one.spread < 1 && (!one.mag || one.mag >= one.use), one.id)
    }
    for (const [text, numbers] of [[TRAITS, B.TRAIT], [MOD_FX, B.MOD_FX]]) assert.deepEqual(Object.keys(text).sort(), Object.keys(numbers).sort())
    assert.deepEqual(LEGENDS.map(one => one.id).sort(), Object.keys(B.LEGEND).sort())
    assert.deepEqual(UNIQUES.map(one => one.fx).sort(), Object.keys(B.UNIQUE).sort())
    for (const id of Object.keys(TRAITS)) clean(G.traitText(id))
    for (const one of LEGENDS) clean(G.legendText(one.id))
    for (const one of UNIQUES) clean(G.uniqueText(one.id))
    assert.equal(unique("u_mira").base, "p_grenzer")
    for (const cls of ["pistole", "gewehr", "nah"]) assert.ok(WEAPONS.some(one => one.cls === cls && one.from === 1))
    assert.equal(MOD_QUALITY.plus.length, 5)
    assert.equal(RARITY.power.length, RARITIES.length)
    // Texts in this file state how many action points a shock costs. Combat carries it out.
    assert.deepEqual([B.MOD_FX.stoeren.ap, B.TRAIT.betaeub.ap], [SHOCK_AP, SHOCK_AP])
})

test("Kein Name kommt in zwei balance-Dateien vor", async () => {
    const dir = new URL("../../modules/ch.paperhub.oedland/rules/balance/", import.meta.url), seen = {}
    for (const file of readdirSync(dir)) if (file.endsWith(".mjs")) for (const name of Object.keys(await import(new URL(file, dir).href))) { assert.ok(!seen[name], name + " in " + seen[name] + " und " + file); seen[name] = file }
})

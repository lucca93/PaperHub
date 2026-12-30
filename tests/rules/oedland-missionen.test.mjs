// Main story, contracts, reputation: everything is played through the real actions, the expedition's messages are simulated.
//
// act() runs an action like spiel.mjs (perform, then settle) and checks every time: input unchanged, second run identical, no broken numbers or texts,
// load checks satisfied. send() simulates messages from other areas.
import test from "node:test"
import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"

const R = new URL("../../modules/ch.paperhub.oedland/rules/", import.meta.url)
const [kern, M, E, held, geg, handel, G, A, F, dbasis, dgebiete, dgegner, dausr, dbesond, bal, tourbal, basbal] = await Promise.all(
    ["kern", "missionen", "erfolge", "held", "gegenstand", "handel", "data/geschichte", "data/auftraege", "data/fraktionen", "data/basis", "data/gebiete", "data/gegner", "data/ausruestung", "data/besonderes", "balance/auftrag", "balance/tour", "balance/basis"].map(name => import(new URL(name + ".mjs", R))))
const { QUEST_BOARD, QUEST_EXTRA, QUEST_KINDS, REP_LIMIT, REP_RANKS, REP_RIVAL, SERIES_FROM, SERIES_PAY } = bal, FACTION_IDS = F.FACTIONS.map(one => one.id), KIND_IDS = Object.keys(QUEST_KINDS), REGION_IDS = Object.keys(A.WHERE)
const SCENES = "strasse haus keller lager haendler funkmast bruecke tresor labor schrein wasser werkhalle wald verletzt kinder sturm grab zug gipfel schlafsaal pylon bahnhof dorf vorgarten salz fort glas posten kolonne konzerthaus amt hotel abgelegt wasserturm nadeln ende_still ende_licht ende_ton tod".split(" ")

const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
const sane = value => { if (typeof value === "number") return Number.isFinite(value); return !value || typeof value !== "object" || Object.values(value).every(sane) }
const texts = (value, out = []) => { if (typeof value === "string") out.push(value); else if (value && typeof value === "object") for (const one of Object.values(value)) texts(one, out); return out }
// Quotation marks alternate and are never nested in the same kind: "… ‹…› …"
function quotesFine(text) {
    const stack = []
    for (const sign of text) {
        if (sign === "«" || sign === "‹") { if (stack.indexOf(sign) >= 0 || (sign === "‹" && !stack.length)) return false; stack.push(sign) }
        if (sign === "»" && stack.pop() !== "«") return false
        if (sign === "›" && stack.pop() !== "‹") return false
    }
    return !stack.length
}
function goodTexts(value, where) {
    for (const text of texts(value)) {
        assert.ok(text !== "null" && !/undefined|NaN|\[object|[{}]/.test(text), where + ": " + text)
        assert.ok(!/ß|!|\s\s|\.\.\./.test(text), where + ": " + text)
        assert.ok(quotesFine(text), "Anführungen in " + where + ": " + text)
    }
}
function start(seed, level) {
    const d = { v: 1, seed, rng: seed, nextId: 1, day: 1, seconds: 0, difficulty: "normal", hero: null, stash: null, goods: null, trip: null, battle: null, trade: {}, news: [], base: dbasis.newBase(), world: { regions: {}, zone: 0, flags: {} }, chronicle: E.newChronicle() }
    d.hero = held.newHero(d, { origin: "werkhof", name: "Prüf" })
    d.goods = held.startGoods("werkhof")
    d.stash = { items: held.startItems(d, "werkhof"), loadouts: [null, null, null] }
    d.hero.level = level || 1
    M.beginQuests(d)
    E.collect(d)
    return d
}
const change = (state, edit) => { const d = kern.copy(state); edit(d); return freeze(d) }
function sound(state, where) {
    assert.ok(sane(state), where + ": Zahlen")
    assert.equal(M.checkQuests(state), "", where)
    assert.equal(E.checkChronicle(state), "", where)
    for (const item of state.stash.items) assert.equal(geg.checkItem(item), "", where)
}
function act(state, action) {
    freeze(state)
    const run = () => { const done = kern.perform(M.ACTIONS, state, action); if (!done.ok) return done; return Object.assign({ ok: true }, E.settle(state, freeze(done.state), freeze(done.items))) }
    const before = JSON.stringify(state), one = run(), two = run()
    assert.equal(JSON.stringify(state), before, "Eingabe verändert: " + action.type)
    assert.equal(JSON.stringify(one), JSON.stringify(two), "Nicht wiederholbar: " + action.type)
    if (!one.ok) {
        assert.ok(typeof one.error === "string" && /^[A-ZÄÖÜ].*\.$/.test(one.error), action.type + " lehnt ab mit: " + one.error)
        goodTexts(one.error, "Ablehnung")
        return one
    }
    sound(one.state, JSON.stringify(action))
    for (const item of one.items) assert.ok(typeof item.kind === "string" && typeof item.text === "string" && item.text, JSON.stringify(item))
    goodTexts(one.items.map(item => Object.assign({}, item, { item: null })), action.type)
    return one
}
const must = (state, action) => { const done = act(state, action); assert.ok(done.ok, JSON.stringify(action) + ": " + done.error); return done }
const refuse = (state, action, like) => { const done = act(state, action); assert.equal(done.ok, false, JSON.stringify(action)); if (like) assert.match(done.error, like); return done.error }
function send(state, events) {
    freeze(state)
    const list = freeze(events.map(one => Object.assign({ text: "" }, one))), before = JSON.stringify(state), one = E.settle(state, state, list)
    assert.equal(JSON.stringify(state), before)
    assert.equal(JSON.stringify(one), JSON.stringify(E.settle(state, state, list)))
    sound(one.state, "Meldungen " + events[0].kind)
    goodTexts(one.items.slice(list.length), "Meldungen")
    return one
}
const home = more => Object.assign({ kind: "heimkehr", region: "rosthain", stage: 1, outcome: "zurueck", steps: 5, hp: 0.8, mats: {} }, more)
const kill = (enemy, region, more) => Object.assign({ kind: "besiegt", enemy, elite: null, cls: "gewehr", region, stage: 1 }, more)
const lohnOf = done => done.items.filter(one => one.kind === "lohn")[0]

// ---- Playing the main story

const goalNow = state => { const step = M.storyNow(state); let goal = step.goal; for (const one of goal.alt || []) if (state.world.flags[one.if.flag] === one.if.is) goal = Object.assign({}, goal, one.set); return goal }
// Meets the objective of the current step with the means the game has too
function fulfil(state) {
    const goal = goalNow(state), step = M.storyNow(state)
    if (goal.region) assert.ok(state.world.regions[goal.region] && state.world.regions[goal.region].open, step.id + ": " + goal.region + " ist nicht offen")
    if (goal.kind === "besuche") return send(state, [home({ region: goal.region })])
    if (goal.kind === "besiege") return send(state, Array.from({ length: goal.n }, () => kill(goal.enemy, goal.region)))
    if (goal.kind === "boss") {
        const after = change(state, d => { d.world.regions[goal.region].boss = 1 }), done = E.settle(state, after, [kill(goal.enemy, goal.region, { text: "" })])
        assert.ok(done.items.some(one => one.kind === "geschichte" && one.step === step.id), step.id + " meldet das Ziel nicht")
        return done
    }
    if (goal.kind === "bringe") return { state: change(state, d => { for (const id of Object.keys(goal.mats)) d.goods.mats[id] = (d.goods.mats[id] || 0) + goal.mats[id]; d.goods.money += goal.money || 0 }) }
    if (goal.kind === "baue") return { state: change(state, d => { d.base.rooms[goal.room] = goal.level }) }
    if (goal.kind === "stufe") return { state: change(state, d => { d.hero.level = goal.at }) }
    if (goal.kind === "ruf") return { state: change(state, d => { const id = goal.faction || "lampe"; if (d.quests.rep[id] < goal.at) M.addRep(d, id, goal.at - d.quests.rep[id], []) }) }
    if (goal.kind === "tiefe") return { state: change(state, d => { d.world.zone = goal.at }) }
    if (goal.kind === "finde") {
        const mission = M.tripMission(state, "haupt")
        checkMission(mission, state)
        assert.equal(M.missionsFor(state, goal.region).filter(one => one.id === "haupt").length, 1)
        const done = send(state, [{ kind: "auftragsort", mission: "haupt" }])
        assert.equal(M.tripMission(done.state, "haupt"), null, "Ort lässt sich zweimal besuchen")
        return done
    }
    assert.equal(goal.kind, "frei")
    return { state }
}
const CHOICES = G.STEPS.filter(one => one.choice).map(one => ({ id: one.id, ending: !!one.choice.ending, options: one.choice.options }))
const DECISIONS = CHOICES.filter(one => !one.ending), ENDS = CHOICES.filter(one => one.ending)[0].options.map(one => one.id)
// picks: { step: answer }. watch(state, step, ready) is called before and after each objective is reached
function play(state, picks, watch) {
    const seen = []
    for (let i = 0; i < 60 && !M.isStoryOver(state); i++) {
        const step = M.storyNow(state), goal = goalNow(state)
        seen.push(step.id)
        if (watch) watch(state, step, false)
        if (i % 3 === 0) { state = must(state, { type: "mission.lesen" }).state; assert.equal(M.storyView(state).read, true) }
        if (!M.storyReady(state)) {
            refuse(state, step.choice ? { type: "mission.wahl", option: step.choice.options[0].id } : { type: "mission.abgeben", id: "haupt" }, /^Noch nicht so weit\. /)
            state = fulfil(state).state
        }
        assert.ok(M.storyReady(state), step.id + ": Ziel nicht erreicht")
        if (watch) watch(state, step, true)
        if (step.choice) refuse(state, { type: "mission.abgeben", id: "haupt" }, /entscheiden/)
        const before = state, option = step.choice ? step.choice.options.filter(one => one.id === picks[step.id])[0] : null
        const done = must(state, option ? { type: "mission.wahl", option: option.id } : { type: "mission.abgeben", id: "haupt" }), lohn = lohnOf(done), feats = done.items.filter(one => one.kind === "erfolg")
        const gift = id => feats.reduce((n, one) => n + one.reward.filter(line => line.id === id).reduce((sum, line) => sum + Number(line.text.replace(/[^0-9]/g, "")), 0), 0), more = step.reward || {}
        // every reward arrives
        assert.equal(done.state.goods.money - before.goods.money, lohn.money - (goal.kind === "bringe" ? goal.money || 0 : 0) + gift("marken"), step.id + ": Marken")
        assert.ok(lohn.money > 0 && lohn.reward.length >= 2 && (lohn.reply.length > 0 || (step.choice && step.choice.ending)), step.id)
        assert.ok(done.items.some(one => one.kind === "erfahrung" && one.n > 0), step.id + ": Erfahrung")
        assert.equal(done.state.stash.items.length - before.stash.items.length, more.item ? 1 : 0, step.id + ": Gegenstand")
        if (more.item) assert.ok(lohn.item.rar >= more.item.minRar || lohn.item.q - 1 >= Math.min(4, more.item.minRar), step.id + ": Seltenheit")
        if (more.packs) assert.ok(lohn.reward.some(line => /^munition_/.test(line.id)), step.id + ": Munition")
        for (const part of ["uses", "ammo"]) for (const id of Object.keys(more[part] || {})) assert.equal((done.state.goods[part][id] || 0) - (before.goods[part][id] || 0), more[part][id], step.id + ": " + id)
        const mats = Object.assign({}, more.mats)
        for (const id of Object.keys(option && option.mats || {})) mats[id] = (mats[id] || 0) + option.mats[id]
        for (const id of Object.keys(mats)) assert.equal((done.state.goods.mats[id] || 0) - (before.goods.mats[id] || 0), mats[id] - (goal.kind === "bringe" ? goal.mats[id] || 0 : 0) + gift("rohstoff_" + id), step.id + ": " + id)
        if (goal.kind === "bringe") for (const id of Object.keys(goal.mats)) if (!mats[id]) assert.equal((done.state.goods.mats[id] || 0) - (before.goods.mats[id] || 0), gift("rohstoff_" + id) - goal.mats[id], step.id + ": Kosten")
        if (option) {
            if (option.flag) assert.equal(done.state.world.flags[option.flag[0]], option.flag[1])
            for (const id of Object.keys(option.rep || {})) assert.equal(M.repOf(done.state, id), Math.max(REP_LIMIT.min, Math.min(REP_LIMIT.max, M.repOf(before, id) + option.rep[id])), step.id + ": Ruf " + id)
            if (step.choice.ending) assert.ok(done.items.some(one => one.kind === "ende" && one.id === option.id) && done.state.quests.ending === option.id)
        }
        assert.ok(done.items.some(one => one.kind === "kapitel") === (done.state.quests.main.chapter !== before.quests.main.chapter && !M.isStoryOver(done.state)), step.id + ": Kapitel")
        state = done.state
        if (state.stash.items.length > 40) state = change(state, d => { d.stash.items = d.stash.items.slice(-5) })
    }
    assert.ok(M.isStoryOver(state), "Die Geschichte bleibt stehen bei " + (M.storyNow(state) || {}).id)
    assert.deepEqual(seen, G.STEPS.map(one => one.id), "Ausgelassene Schritte")
    return state
}
const everyGiven = (mask, end) => { const picks = { ende: end }; DECISIONS.forEach((one, i) => { picks[one.id] = one.options[mask >> i & 1].id }); return picks }

function checkMission(one, state) {
    assert.ok(one && one.where === "ziel" && one.done === false && one.place && one.title && SCENES.indexOf(one.scene) >= 0, JSON.stringify(one))
    assert.ok(["kampf", "fund", "raetsel"].indexOf(one.task) >= 0 && kern.isWhole(one.stage, 1, 999) && kern.isWhole(one.lv, 1, 90))
    assert.equal(one.task === "raetsel", ["schalter", "schloss", "rohre"].indexOf(one.puzzle) >= 0, "Rätsel ohne Art: " + one.title)
    if (one.task === "kampf") assert.ok(one.fight, one.title + ": Kampf ohne Gegner")
    if (one.fight) {
        assert.ok(one.fight.enemies.length >= 1 && one.fight.enemies.length <= 5, one.title)
        for (const foe of one.fight.enemies) assert.ok(dgegner.foe(foe.id) && !dgegner.isBoss(foe.id) && foe.lv === one.lv && typeof foe.elite === "boolean", JSON.stringify(foe))
        assert.ok(one.fight.goal.kind === "alle" ? one.fight.goal.rounds === 0 : one.fight.goal.kind === "halten" && kern.isWhole(one.fight.goal.rounds, 3, 8))
    }
    goodTexts(one, one.title)
    assert.deepEqual(M.tripMission(state, one.id), one)
}

test("Daten: Geschichte, Aufträge und Fraktionen sind vollständig und verweisen nur auf Vorhandenes", () => {
    const personal = id => assert.ok(F.person(id), "Person " + id), list = value => Array.isArray(value) ? value.map(one => one.is) : [value]
    assert.ok(G.STEPS.filter(one => one.chapter <= 7).length >= 22 && G.CHAPTERS.length === 8)
    const ids = G.STEPS.map(one => one.id)
    assert.equal(new Set(ids).size, ids.length)
    const opened = []
    for (const step of G.STEPS) {
        list(step.who).forEach(personal)
        assert.ok(SCENES.indexOf(step.scene) >= 0, step.id + ": Bild " + step.scene)
        assert.ok(texts(step.text).join("").length > 200 && step.hint && step.after && step.lv >= 1, step.id)
        for (const id of step.open || []) { assert.ok(dgebiete.region(id), id); opened.push(id) }
        for (const goal of [step.goal].concat((step.goal.alt || []).map(one => Object.assign({}, step.goal, one.set)))) {
            if (goal.region) assert.ok(opened.indexOf(goal.region) >= 0, step.id + ": Gebiet noch nicht offen")
            if (goal.kind === "boss") assert.ok(dgegner.isBoss(goal.enemy) && dgebiete.region(goal.region).boss === goal.enemy, step.id)
            if (goal.kind === "besiege") assert.ok(dgebiete.region(goal.region).enemies.some(one => one[0] === goal.enemy), step.id + ": " + goal.enemy + " lebt nicht in " + goal.region)
            if (goal.kind === "bringe") { assert.ok(Object.keys(goal.mats).every(id => dausr.mat(id))); assert.ok(Object.keys(goal.mats).length + (goal.money ? 1 : 0) <= 2, step.id + ": höchstens zwei Zeilen Ziel") }
            if (goal.scene) assert.ok(SCENES.indexOf(goal.scene) >= 0)
        }
        goodTexts([step.title, step.text, step.hint, step.after, step.goal, step.choice].map(one => JSON.parse(JSON.stringify(one || "").replace(/\{(name|n)\}/g, "x"))), step.id)
    }
    assert.deepEqual(opened.slice().sort(), REGION_IDS.slice().sort(), "Jedes Gebiet wird genau einmal geöffnet")
    assert.ok(DECISIONS.length >= 5 && ENDS.length === 3)
    for (const id of ENDS) assert.ok(G.ENDINGS[id] && SCENES.indexOf(G.ENDINGS[id].scene) >= 0)
    for (const faction of FACTION_IDS) for (const kind of KIND_IDS) {
        const own = A.TEMPLATES.filter(one => one.faction === faction && one.kind === kind)
        assert.ok(own.length >= 2, faction + " " + kind)
        for (const one of own) { personal(one.who); assert.ok(one.title && one.text && one.done && (kind === "sammeln" || (kind === "jagd" && !one.wanted) || (one.place && one.say && SCENES.indexOf(one.scene) >= 0)), one.id) }
    }
    const bodies = A.TEMPLATES.map(one => one.text).concat(FACTION_IDS.reduce((out, id) => out.concat(A.SERIES[id].steps.map(one => one.text)), []), G.STEPS.map(one => texts(one.text).join("")))
    assert.equal(new Set(bodies).size, bodies.length, "Doppelte Texte")
    for (const id of FACTION_IDS) {
        const one = F.faction(id)
        assert.equal(F.faction(one.rival).rival, id)
        assert.ok(one.ranks.length === REP_RANKS.length && SCENES.indexOf(one.scene) >= 0 && A.SERIES[id].steps.length === 5)
        A.SERIES[id].steps.forEach(step => { personal(step.who); assert.ok(dgebiete.region(step.region) && step.text && step.done, step.id); if (step.mats) assert.ok(Object.keys(step.mats).length <= 2) })
        assert.ok(A.SERIES[id].steps.every((step, i, all) => !i || step.lv >= all[i - 1].lv), "Stufen steigen")
        assert.equal(new Set(A.SERIES[id].steps.map(step => step.kind)).size >= 4, true, id + ": zu gleichförmig")
    }
    // Every ordinary enemy of a territory has a name for the hunt
    for (const id of REGION_IDS) for (const one of dgebiete.region(id).enemies) if (!dgegner.isBoss(one[0])) assert.ok(A.PREY[one[0]] && A.PREY[one[0]].length === 3 && A.PREY[one[0]].every(text => text), one[0])
})

test("Hauptgeschichte: jede Entscheidung mit jedem Ende vom ersten bis zum letzten Schritt", () => {
    // Eight playthroughs are enough: every pair of decisions in every combination, every answer with every ending
    const masks = [22, 74, 2, 43, 38, 125, 100, 17]
    for (const one of DECISIONS) for (const end of ENDS) assert.ok([0, 1].every(side => masks.some((m, i) => ENDS[i % 3] === end && (m >> DECISIONS.indexOf(one) & 1) === side)), one.id + " fehlt mit " + end)
    for (let a = 0; a < DECISIONS.length; a++) for (let b = a + 1; b < DECISIONS.length; b++) assert.equal(new Set(masks.map(m => (m >> a & 1) + 2 * (m >> b & 1))).size, 4, "Paar " + a + "," + b + " unvollständig")
    masks.forEach((mask, i) => {
        const end = ENDS[i % 3], over = play(freeze(start(100 + i)), everyGiven(mask, end), (state, step, ready) => {
            const view = M.storyView(state), next = M.nextView(state)
            assert.equal(view.id, step.id)
            assert.equal(view.ready, ready || view.ready)
            assert.ok(view.goals.length <= 2 && view.text.length >= 1 && view.hint && view.who && view.reward.length >= 2, step.id)
            if (step.after.length) assert.equal(view.ready, view.after.length > 0, step.id + ": Text nach dem Ziel")
            if (view.ready && !view.read) assert.deepEqual(view.after.slice(0, view.text.length), view.text, "Ungelesene Erzählung geht verloren")
            assert.equal(view.can, view.ready, step.id + ": " + view.reason)
            if (step.choice) assert.ok(view.choice.options.length >= 2 && view.choice.options.every(one => one.can === view.ready && one.text && one.hint) && view.action === null)
            else assert.deepEqual(view.action, { type: "mission.abgeben", id: "haupt" })
            assert.equal(next.ready, view.ready)
            goodTexts([view, next], step.id)
        })
        const last = M.storyView(over), past = M.pastView(over), ending = M.endingView(over)
        assert.ok(last.over && !last.ready && Object.keys(M.storyView(freeze(start(1)))).every(key => key in last), "Ansicht am Ende hat andere Felder")
        assert.equal(past.length, G.STEPS.length)
        assert.ok(past.every(one => one.text.length && (one.after.length || one.id === "ende")) && past.filter(one => one.choice).length === CHOICES.length)
        assert.ok(ending.id === end && ending.text.length >= 5 && ending.deeds.length >= 1 && ending.close)
        goodTexts([last, past, ending, M.nextView(over), M.journalView(over)], "Ende")
        refuse(over, { type: "mission.abgeben", id: "haupt" })
        refuse(over, { type: "mission.wahl", option: "ende_still" })
        assert.equal(E.featView(over).groups.filter(one => one.id === "geschichte")[0].done, 4)
    })
})

test("Alle 384 Verläufe: Texte jedes Schritts und jedes Endes stimmen", () => {
    const base = freeze(start(5)), bodies = { ende_still: {}, ende_licht: {}, ende_ton: {} }
    for (const end of ENDS) for (let mask = 0; mask < 128; mask++) {
        const d = kern.copy(base)
        DECISIONS.forEach((one, i) => { const flag = one.options[mask >> i & 1].flag; d.world.flags[flag[0]] = flag[1] })
        d.quests.ending = end
        const view = M.endingView(d)
        bodies[end][view.text.join("|")] = 1
        goodTexts(view, end + mask)
        if (mask % 8 === 3) for (const step of G.STEPS) { d.quests.main = { chapter: step.chapter, step: G.stepsOf(step.chapter).indexOf(step), progress: 0, done: false, read: false }; for (const id of step.open || []) M.openRegion(d, id); goodTexts(M.storyView(d), step.id); const trip = M.tripMission(d, "haupt"); if (trip) checkMission(trip, d) }
    }
    // Five decisions change every ending, the sixth additionally the bright one
    assert.deepEqual(ENDS.map(end => Object.keys(bodies[end]).length), [32, 64, 32])
})

test("Jede Entscheidung hat eine spätere, nachweisbare Folge", () => {
    const base = change(start(9), d => { for (const id of REGION_IDS) M.openRegion(d, id); d.hero.level = 40; d.quests.rep = { gilde: 400, ziegel: 400, lampe: 400, wacht: 400 } })
    const at = (state, step) => change(state, d => { d.quests.main = { chapter: step.chapter, step: G.stepsOf(step.chapter).indexOf(step), progress: 0, done: false, read: true } })
    const report = {}
    for (const choice of DECISIONS) {
        const from = G.STEPS.findIndex(one => one.id === choice.id), sides = choice.options.map(one => change(base, d => { d.world.flags[one.flag[0]] = one.flag[1] })), found = { schritte: [], spiel: [], enden: [], haendler: [] }
        for (const step of G.STEPS.slice(from + 1)) {
            const views = sides.map(one => M.storyView(at(one, step))), trips = sides.map(one => M.tripMission(at(one, step), "haupt")), story = view => [view.text, view.who, view.hint, view.after]
            const done = sides.map(one => { const ready = change(at(one, step), d => { d.quests.main.progress = 99; d.quests.ending = step.chapter > 7 ? "ende_still" : null }); return M.pastView(change(ready, d => { d.quests.main.step++ })).pop() })
            if (JSON.stringify(story(views[0])) !== JSON.stringify(story(views[1])) || JSON.stringify(done[0]) !== JSON.stringify(done[1])) found.schritte.push(step.id)
            if (JSON.stringify([views[0].goals, trips[0]]) !== JSON.stringify([views[1].goals, trips[1]])) found.spiel.push(step.id)
        }
        for (const end of ENDS) { const both = sides.map(one => JSON.stringify(M.endingView(change(one, d => { d.quests.ending = end })).text)); if (both[0] !== both[1]) found.enden.push(end) }
        // Traders talk about it: greetings over many days
        for (const id of ["oda", "jarek", "ilke", "brack", "fenna", "moos"]) {
            const said = sides.map(one => { const out = {}; for (let chapter = 2; chapter <= 7; chapter++) for (let day = 1; day <= 40; day++) out[handel.greetingOf(Object.assign({}, one, { day, quests: Object.assign({}, one.quests, { main: { chapter, step: 0 } }) }), id).story] = 1; return Object.keys(out).sort() })
            if (JSON.stringify(said[0]) !== JSON.stringify(said[1])) found.haendler.push(id)
        }
        report[choice.id] = found
        assert.ok(found.schritte.length + found.spiel.length >= 1 || found.haendler.length >= 1, choice.id + " bleibt ohne Folge")
        assert.ok(found.enden.length >= 1 || found.schritte.length >= 2, choice.id + " hallt nicht nach: " + JSON.stringify(found))
    }
    // Four decisions change what has to be done
    assert.ok(report.schaffner.spiel.indexOf("winterfutter") >= 0 && report.vael.spiel.indexOf("treppe") >= 0 && report.rhun.spiel.indexOf("tor") >= 0 && report.winter.spiel.indexOf("stuehle") >= 0, JSON.stringify(report))
    if (process.env.OEDLAND_ZEIGEN) process.stdout.write(JSON.stringify(report, null, 1) + "\n")
})

// ---- Contracts

const openAll = d => { for (const id of REGION_IDS) if (id !== "grauzone") { M.openRegion(d, id); d.world.regions[id].stage = 3; d.world.regions[id].runs = 3 } }
// For every template an offer as the board actually generates it
const offers = {}
for (let seed = 1; seed <= 700 && Object.keys(offers).length < A.TEMPLATES.length; seed++) {
    const d = start(seed, 2 + seed % 38)
    openAll(d)
    d.quests.board = []
    M.refreshBoard(d)
    for (const one of d.quests.board) if (!offers[one.tpl]) offers[one.tpl] = freeze(d)
}
// Completes a running contract through messages. trip: details of the return home
function finish(state, id, trip) {
    const quest = state.quests.active.filter(one => one.id === id)[0], mission = M.tripMission(state, id), base = Object.assign({ region: quest.region, stage: quest.stage }, trip)
    if (mission) { checkMission(mission, state); return send(state, (trip && trip.first || []).concat([{ kind: "auftragsort", mission: id }, home(base)])) }
    if (quest.kind === "jagd") return send(state, (trip && trip.first || []).concat(Array.from({ length: quest.n }, () => kill(quest.enemy, quest.region, { stage: quest.stage })), [home(base)]))
    const after = change(state, d => { for (const key of Object.keys(quest.mats)) d.goods.mats[key] = (d.goods.mats[key] || 0) + quest.mats[key] })
    return send(after, (trip && trip.first || []).concat([home(Object.assign(base, { mats: quest.mats }))]))
}

test("Alle 56 Vorlagen: annehmen, erfüllen, abgeben, Lohn und Ruf", () => {
    assert.deepEqual(Object.keys(offers).sort(), A.TEMPLATES.map(one => one.id).sort(), "Vorlage erscheint nie am Brett")
    for (const plan of A.TEMPLATES) {
        const state = change(offers[plan.id], d => { d.quests.board = d.quests.board.map(one => one.tpl === plan.id ? Object.assign(one, { extra: null }) : one) }), quest = state.quests.board.filter(one => one.tpl === plan.id)[0], rival = F.faction(plan.faction).rival
        const card = M.boardView(state).offers.filter(one => one.id === quest.id)[0]
        assert.ok(card.goals.length >= 1 && card.goals.length <= 2 && card.reward.length >= 3 && card.accept && !card.turnIn && !card.quit && card.left && SCENES.indexOf(card.scene) >= 0 && card.who, plan.id)
        goodTexts(card, plan.id)
        const taken = must(state, { type: "mission.annehmen", id: quest.id })
        assert.ok(taken.items.some(one => one.kind === "auftrag" && one.state === "laeuft" && one.id === quest.id))
        assert.equal(taken.state.quests.board.length, state.quests.board.length - 1)
        refuse(taken.state, { type: "mission.annehmen", id: quest.id }, /hängt nicht mehr/)
        refuse(taken.state, { type: "mission.abgeben", id: quest.id }, /noch nicht erreicht/)
        // What does not fit does not count
        const other = send(taken.state, [kill(quest.enemy || "aschhund", quest.region === "rosthain" ? "salz" : "rosthain", { stage: 3 }), kill("b_zahn", quest.region, { stage: 3 }), { kind: "auftragsort", mission: 99999 }, home({ region: quest.region, stage: quest.stage, mats: {} })])
        assert.equal(other.state.quests.active[0].state, "laeuft")
        assert.equal(other.state.quests.active[0].now, 0)
        if (quest.kind === "jagd" && !plan.place && quest.stage > 1) assert.equal(send(taken.state, [kill(quest.enemy, quest.region, { stage: quest.stage - 1 })]).state.quests.active[0].now, 0, "Zu niedrige Gefahrenstufe zählt")
        const done = finish(taken.state, quest.id), running = done.state.quests.active[0]
        assert.equal(running.state, "fertig", plan.id)
        assert.equal(done.items.filter(one => one.kind === "auftrag" && one.state === "fertig").length, 1)
        assert.equal(M.tripMission(done.state, quest.id), null)
        const ready = M.journalView(done.state).active[0]
        assert.ok(ready.done && ready.turnIn && ready.turnInReason === "" && ready.goals.every(one => one.done), plan.id)
        const paid = must(done.state, { type: "mission.abgeben", id: quest.id }), lohn = lohnOf(paid), kind = QUEST_KINDS[plan.kind], gifts = paid.items.filter(one => one.kind === "erfolg").length
        assert.equal(lohn.money, quest.money)
        if (!gifts) assert.equal(paid.state.goods.money, done.state.goods.money + quest.money)
        assert.equal(M.repOf(paid.state, plan.faction), kind.rep)
        assert.equal(M.repOf(paid.state, rival), -Math.round(kind.rep * REP_RIVAL.share))
        assert.equal(paid.state.quests.done[plan.kind], 1)
        assert.equal(paid.state.quests.active.length, 0)
        assert.equal(paid.state.stash.items.length, done.state.stash.items.length + (quest.item ? 1 : 0))
        for (const id of Object.keys(quest.mats || {})) if (!gifts) assert.equal(paid.state.goods.mats[id] || 0, done.state.goods.mats[id] - quest.mats[id])
        assert.ok(lohn.who && lohn.scene && lohn.reply.length === 1 && lohn.faction === plan.faction)
        refuse(paid.state, { type: "mission.abgeben", id: quest.id }, /hast du nicht/)
        // Giving up costs reputation and brings nothing
        const left = must(taken.state, { type: "mission.aufgeben", id: quest.id })
        assert.equal(M.repOf(left.state, plan.faction), -QUEST_BOARD.quit)
        assert.equal(M.repOf(left.state, rival), 0)
        assert.equal(left.state.quests.board.length, state.quests.board.length - 1, "Aufgegebenes kommt nicht zurück")
        assert.equal(left.state.goods.money, taken.state.goods.money)
        refuse(left.state, { type: "mission.aufgeben", id: quest.id })
    }
})

test("Lieferungen: nur Heimgebrachtes zählt, es muss bei der Abgabe noch da sein", () => {
    const id = "z_sam1", state = offers[id], quest = state.quests.board.filter(one => one.tpl === id)[0], rich = change(state, d => { for (const key of Object.keys(quest.mats)) d.goods.mats[key] = 500 })
    const taken = must(rich, { type: "mission.annehmen", id: quest.id }).state
    assert.equal(M.journalView(taken).active[0].goals.some(one => one.now > 0), false, "Vorrat im Lager zählt nicht")
    const key = Object.keys(quest.mats)[0], half = {}
    half[key] = Math.max(0, quest.mats[key] - 1)
    const some = send(taken, [home({ region: "rosthain", mats: half })]).state
    assert.equal(some.quests.active[0].state, "laeuft")
    assert.equal(some.quests.active[0].found[key], half[key])
    const ready = send(some, [home({ region: "rosthain", mats: quest.mats, outcome: "niederlage" })]).state
    assert.equal(ready.quests.active[0].state, "fertig", "Auch nach einer Niederlage zählt, was mitkam")
    const spent = change(ready, d => { d.goods.mats[key] = 0 })
    assert.match(refuse(spent, { type: "mission.abgeben", id: quest.id }), /Es fehlen \d+/)
    assert.ok(M.journalView(spent).active[0].turnInReason)
    assert.ok(act(ready, { type: "mission.abgeben", id: quest.id }).ok)
})

test("Zusatzbedingungen: erfüllt bringt mehr, verfehlt bringt den üblichen Lohn", () => {
    const base = offers.g_jagd1, tpl = base.quests.board.filter(one => one.tpl === "g_jagd1")[0], n = QUEST_EXTRA.nahkampf
    const fight = more => Object.assign({ kind: "kampfende", result: "sieg", rounds: 4, used: 0 }, more), cases = {
        ohnemittel: [{ first: [fight()] }, { first: [fight({ used: 1 })] }], leben: [{ hp: QUEST_EXTRA.leben / 100 }, { hp: QUEST_EXTRA.leben / 100 - 0.01 }], rasch: [{ day: QUEST_EXTRA.rasch }, { day: QUEST_EXTRA.rasch + 1 }], zuende: [{ outcome: "sieg" }, { outcome: "zurueck" }],
        elite: [{ first: [kill("aschhund", "rosthain", { elite: ["gepanzert"] })] }, { first: [kill("aschhund", "rosthain", { elite: [] })] }], nahkampf: [{ first: Array.from({ length: n }, () => kill("aschhund", "rosthain", { cls: "nah" })) }, { first: Array.from({ length: n - 1 }, () => kill("aschhund", "rosthain", { cls: "nah" })) }],
        zuegig: [{ first: [fight({ rounds: QUEST_EXTRA.zuegig })] }, { first: [fight({ rounds: QUEST_EXTRA.zuegig + 1 })] }], ohnerast: [{}, { first: [{ kind: "rast" }] }]
    }
    assert.deepEqual(Object.keys(cases).sort(), A.EXTRAS.map(one => one.id).sort())
    for (const id of Object.keys(cases)) cases[id].forEach((trip, missed) => {
        const state = change(base, d => { d.quests.board.filter(one => one.tpl === "g_jagd1")[0].extra = { id, ok: null } }), taken = must(state, { type: "mission.annehmen", id: tpl.id }).state
        const done = finish(trip.day ? change(taken, d => { d.day += trip.day }) : taken, tpl.id, trip), quest = done.state.quests.active[0], card = M.journalView(done.state).active[0]
        assert.equal(quest.extra.ok, !missed, id + (missed ? " verfehlt" : " erfüllt"))
        assert.equal(card.extra.state, missed ? "verfehlt" : "erfuellt")
        assert.ok(card.extra.text && card.extra.bonus)
        const paid = must(done.state, { type: "mission.abgeben", id: tpl.id })
        assert.equal(M.repOf(paid.state, "gilde"), QUEST_KINDS.jagd.rep + (missed ? 0 : QUEST_EXTRA.rep), id)
        assert.ok(missed ? lohnOf(paid).money === tpl.money : lohnOf(paid).money > tpl.money, id)
        // The next expedition can no longer change anything about it
        assert.equal(send(done.state, [fight({ used: 9, rounds: 30 }), { kind: "rast" }, home({ hp: 0.01, outcome: "niederlage" })]).state.quests.active[0].extra.ok, !missed)
        assert.deepEqual(done.state.quests.run, M.newQuests().run, "Zähler der Expedition beginnen neu")
    })
    // Defeat on the way back: objective counts, bonus does not
    const state = change(base, d => { d.quests.board.filter(one => one.tpl === "g_jagd1")[0].extra = { id: "ohnerast", ok: null } }), lost = finish(must(state, { type: "mission.annehmen", id: tpl.id }).state, tpl.id, { outcome: "niederlage" }).state
    assert.ok(lost.quests.active[0].state === "fertig" && lost.quests.active[0].extra.ok === false)
})

test("Feste Reihen: fünf Aufträge je Fraktion bis zum Einzelstück", () => {
    for (const id of FACTION_IDS) {
        let state = change(start(40, 30), d => { openAll(d) })
        const steps = A.SERIES[id].steps, prize = F.PRIZES[id]
        steps.forEach((step, at) => {
            const row = M.boardView(state).series.filter(one => one.faction === id)[0]
            assert.ok(row.at === at && row.of === 5 && !row.over && row.next === step.title && row.prizeText)
            if (M.repOf(state, id) < SERIES_FROM[at]) {
                assert.match(refuse(state, { type: "mission.annehmen", id: step.id }), /fehlen .* Ruf/)
                assert.equal(row.card, null)
                state = change(state, d => { d.quests.rep[id] = SERIES_FROM[at] })
            }
            for (const other of steps) if (other !== step) refuse(state, { type: "mission.annehmen", id: other.id })
            const closed = change(state, d => { d.world.regions[step.region].open = false; d.quests.board = [] })
            assert.match(refuse(closed, { type: "mission.annehmen", id: step.id }), /Karte/)
            const card = M.boardView(state).series.filter(one => one.faction === id)[0].card
            assert.ok(card && card.id === step.id && card.accept.id === step.id && card.series && card.goals.length <= 2)
            goodTexts(card, step.id)
            const taken = must(state, { type: "mission.annehmen", id: step.id }), quest = taken.state.quests.active[0], count = taken.state.stash.items.length
            refuse(taken.state, { type: "mission.annehmen", id: step.id }, /läuft bereits/)
            // Giving up does not lose the place in the queue
            const back = change(must(taken.state, { type: "mission.aufgeben", id: quest.id }).state, d => { d.quests.rep[id] = SERIES_FROM[at] })
            assert.ok(act(back, { type: "mission.annehmen", id: step.id }).ok)
            const before = M.repOf(taken.state, id), paid = must(finish(taken.state, quest.id).state, { type: "mission.abgeben", id: quest.id })
            assert.equal(M.repOf(paid.state, id) - before, SERIES_PAY.rep[at])
            assert.equal(paid.state.stash.items.length, count + 1, step.id + ": Gegenstand")
            assert.equal(M.seriesAt(paid.state, id), at + 1)
            state = paid.state
            if (at === 4) {
                const item = lohnOf(paid).item
                assert.ok(item.uq ? item.uq === prize.unique.id : item.leg === prize.made.leg && item.base === prize.made.base && item.rar === 4 && item.aff.length === prize.made.aff.length, id)
                if (!item.uq && prize.made.mods) assert.equal(Object.values(item.mods).filter(one => one && one.q === 5).length, prize.made.mods.length, id + ": Module passen nicht")
                assert.ok(item.fav && lohnOf(paid).reward.some(line => line.text.indexOf(geg.itemName(item).replace(/«/g, "‹").replace(/»/g, "›")) >= 0), "Angezeigt wird, was es gibt")
            }
        })
        const row = M.boardView(state).series.filter(one => one.faction === id)[0]
        assert.ok(row.over && row.card === null && row.reason && row.at === 5)
        refuse(state, { type: "mission.annehmen", id: steps[4].id })
        goodTexts([M.boardView(state), M.factionsView(state)], id)
    }
})

test("Ruf: Ränge, Rivalen, Grenzen, Feindschaft und Wiedergutmachung", () => {
    REP_RANKS.forEach((one, i) => { assert.equal(M.rankAt(one.at), i); if (i) assert.equal(M.rankAt(one.at - 1), i - 1) })
    assert.ok(M.rankAt(0) === 1)
    for (let seed = 1; seed <= 60; seed++) {
        const d = kern.copy(start(seed)), dice = { rng: seed }, out = []
        for (let i = 0; i < 120; i++) {
            const id = kern.pick(dice, FACTION_IDS), n = kern.whole(dice, -90, 160), rival = F.faction(id).rival, before = Object.assign({}, d.quests.rep)
            M.addRep(d, id, n, out)
            assert.ok(kern.isWhole(d.quests.rep[id], REP_LIMIT.min, REP_LIMIT.max))
            assert.equal(d.quests.rep[id], Math.max(REP_LIMIT.min, Math.min(REP_LIMIT.max, before[id] + n)))
            for (const other of FACTION_IDS) if (other !== id && other !== rival) assert.equal(d.quests.rep[other], before[other])
            if (n > 0) assert.ok(d.quests.rep[rival] <= before[rival] && (d.quests.rep[rival] === before[rival] || d.quests.rep[rival] >= REP_RIVAL.floor), "Rivalität macht nie zum Feind")
            else assert.equal(d.quests.rep[rival], before[rival])
        }
        assert.ok(out.every(one => (one.kind === "ansehen" && one.n) || (one.kind === "rang" && kern.isWhole(one.rank, 0, 5))))
        goodTexts(out, "Ruf")
    }
    // Two rivals trusting you at once: possible if you alternate
    const both = kern.copy(start(3))
    for (let i = 0; i < 200 && !(M.repRank(both, "gilde") >= 4 && M.repRank(both, "ziegel") >= 4); i++) M.addRep(both, i % 2 ? "gilde" : "ziegel", 40, null)
    assert.ok(M.repRank(both, "gilde") >= 4 && M.repRank(both, "ziegel") >= 4)
    // Hostile: trade is closed, the board only has deliveries that bring more reputation
    let hostile = 0, lines = 0
    for (let seed = 1; seed <= 120; seed++) {
        const d = kern.copy(start(seed, 10))
        openAll(d)
        d.quests.rep.gilde = -400
        d.quests.board = []
        M.refreshBoard(d)
        for (const one of d.quests.board) if (one.faction === "gilde") { hostile++; assert.equal(one.kind, "sammeln") }
        if (seed === 1) { assert.equal(handel.standingOf(d, "oda"), 0); assert.ok(M.factionsView(d)[0].hostile && M.factionsView(d)[0].effects.length) }
        const offer = d.quests.board.filter(one => one.faction === "gilde")[0]
        if (offer && !lines) {
            lines++
            offer.extra = null
            const taken = must(freeze(d), { type: "mission.annehmen", id: offer.id }), paid = must(finish(taken.state, offer.id).state, { type: "mission.abgeben", id: offer.id })
            assert.ok(M.boardView(d).offers.filter(one => one.id === offer.id)[0].amends)
            assert.equal(M.repOf(paid.state, "gilde"), -400 + Math.round(QUEST_KINDS.sammeln.rep * bal.QUEST_AMENDS))
        }
    }
    assert.ok(hostile > 5 && lines, "Es gibt einen Weg zurück")
    // Good reputation pays off in trade
    const plain = change(start(3, 12), d => { d.quests.rep.gilde = 0 }), liked = change(plain, d => { d.quests.rep.gilde = 1500 })
    const price = state => handel.priceTerms(state, "oda", held.heroStats(state)).total
    assert.ok(price(liked) > price(plain), "Besserer Rang, bessere Preise")
})

test("Brett: Grenzen, Stufen und Vielfalt über viele Zufallsspiele", () => {
    const kinds = {}, homes = {}, total = { boards: 0, offers: 0, extras: 0, variety: 0 }
    for (let seed = 1; seed <= 240; seed++) {
        const level = 1 + seed % 40, d = kern.copy(start(seed, level)), dice = { rng: seed }
        d.world.regions = {}
        M.openRegion(d, "rosthain")
        for (const id of REGION_IDS) if (dgebiete.region(id).from <= level + 3 && kern.chance(dice, 80)) { M.openRegion(d, id); d.world.regions[id].stage = kern.whole(dice, 1, 3) }
        d.world.zone = kern.whole(dice, 0, 12)
        d.quests.board = []
        M.refreshBoard(d)
        const board = d.quests.board
        assert.equal(board.length, QUEST_BOARD.size)
        assert.equal(new Set(board.map(one => one.tpl)).size, board.length, "Doppelte Zettel")
        total.boards++
        total.variety += new Set(board.map(one => one.kind)).size
        for (const one of board) {
            const region = dgebiete.region(one.region)
            total.offers++
            if (one.extra) total.extras++
            kinds[one.kind] = (kinds[one.kind] || 0) + 1
            homes[one.faction] = (homes[one.faction] || 0) + 1
            assert.ok(d.world.regions[one.region].open && (one.region === "grauzone" ? one.stage === Math.max(1, d.world.zone) : one.stage <= d.world.regions[one.region].stage), "Gefahrenstufe nicht offen")
            assert.ok(one.lv >= 1 && one.lv <= 90 && one.money >= 5 && one.n >= 1 && one.n <= 9)
            if (one.kind === "jagd") assert.ok(region.enemies.some(each => each[0] === one.enemy), one.enemy + " lebt nicht in " + one.region)
            if (one.mats) assert.ok(Object.keys(one.mats).length <= 2 && Object.keys(one.mats).every(id => region.loot.mats[id] > 0 && one.mats[id] <= bal.QUEST_MATS.max), JSON.stringify(one.mats))
            if (one.extra && one.extra.id === "elite") assert.ok(one.lv >= QUEST_EXTRA.eliteFrom)
        }
        assert.equal(M.checkQuests(d), "")
        const view = M.boardView(freeze(d))
        goodTexts(view, "Brett " + seed)
        assert.ok(view.offers.every(one => one.danger.text && one.level && one.where && one.reward.length))
        // Every special site can be taken along and yields the same fight every time
        for (const one of board.slice(0, 2)) { const run = change(d, x => { x.quests.active = [Object.assign(x.quests.board.filter(each => each.id === one.id)[0], { state: "laeuft", found: one.mats ? {} : null })]; x.quests.board = [] }), trip = M.tripMission(run, one.id); if (trip) { checkMission(trip, run); assert.equal(M.missionsFor(run, one.region).filter(each => each.id === one.id).length, 1); assert.equal(M.missionsFor(run, one.region === "salz" ? "halmen" : "salz").filter(each => each.id === one.id).length, 0) } }
    }
    for (const id of KIND_IDS) assert.ok(kinds[id] > total.offers * 0.07, id + " zu selten: " + kinds[id])
    for (const id of FACTION_IDS) assert.ok(homes[id] > total.offers * 0.18, id + " zu selten: " + homes[id])
    assert.ok(total.variety / total.boards > 3.3, "Zu eintönig: " + total.variety / total.boards)
    assert.ok(total.extras / total.offers > 0.5 && total.extras / total.offers < 0.7)
})

test("Brett: neue Angebote nur nach einer richtigen Expedition, nichts durch Wiederholen", () => {
    const state = freeze(start(12, 6)), ids = one => one.quests.board.map(quest => quest.id).join()
    assert.equal(ids(send(state, [home({ steps: basbal.DAY_STEPS - 1 })]).state), ids(state), "Umkehren hinter der Tür frischt nichts auf")
    const next = send(state, [home()]).state, fresh = next.quests.board.filter(one => !state.quests.board.some(old => old.id === one.id)).length
    assert.ok(fresh >= QUEST_BOARD.fresh && fresh < QUEST_BOARD.size, "neu: " + fresh)
    // Expired things disappear
    const later = send(change(state, d => { d.day += QUEST_BOARD.days }), [home()]).state
    assert.ok(!later.quests.board.some(one => state.quests.board.some(old => old.id === one.id)))
    // Accepting and giving up in a circle only costs
    let loop = state, count = 0
    while (loop.quests.board.length) { const id = loop.quests.board[0].id; loop = must(must(loop, { type: "mission.annehmen", id }).state, { type: "mission.aufgeben", id }).state; count++ }
    assert.ok(count === QUEST_BOARD.size && FACTION_IDS.every(id => M.repOf(loop, id) <= 0) && loop.goods.money === state.goods.money && loop.hero.xp === state.hero.xp)
    // At most four running contracts, none of them on the road
    let full = change(start(12, 10), openAll)
    for (let i = 0; i < QUEST_BOARD.active; i++) full = must(full, { type: "mission.annehmen", id: full.quests.board[0].id }).state
    assert.match(refuse(full, { type: "mission.annehmen", id: full.quests.board[0].id }), /schon 4 Aufträge/)
    assert.ok(!M.boardView(full).can && M.boardView(full).reason)
    const away = change(full, d => { d.trip = { region: "rosthain", stage: 1, items: [], goods: { money: 0, mats: {}, uses: {}, ammo: {} } } })
    for (const action of [{ type: "mission.annehmen", id: full.quests.board[0].id }, { type: "mission.aufgeben", id: full.quests.active[0].id }, { type: "mission.abgeben", id: "haupt" }, { type: "mission.wahl", option: "posten" }]) assert.match(refuse(away, action), /zurück/)
})

test("Volles Lager: kein Gegenstand geht verloren", () => {
    const state = change(offers.g_jagd1, d => { const one = d.quests.board.filter(each => each.tpl === "g_jagd1")[0]; one.item = { minRar: 1 }; one.extra = null }), quest = state.quests.board.filter(one => one.tpl === "g_jagd1")[0]
    const done = finish(must(state, { type: "mission.annehmen", id: quest.id }).state, quest.id).state, full = change(done, d => { while (d.stash.items.length < dbasis.storeSize(d.base)) d.stash.items.push(geg.makeMod(d, { base: "o_rot", q: 1 })) })
    assert.match(refuse(full, { type: "mission.abgeben", id: quest.id }), /Lager ist voll/)
    assert.match(M.journalView(full).active[0].turnInReason, /Lager ist voll/)
    const story = change(full, d => { d.quests.main = { chapter: 1, step: 3, progress: 0, done: false, read: true }; d.world.regions.rosthain.boss = 1 })
    assert.equal(M.storyNow(story).id, "zahn")
    assert.match(refuse(story, { type: "mission.abgeben", id: "haupt" }), /Lager ist voll/)
    assert.ok(!M.storyView(story).can && /Lager ist voll/.test(M.storyView(story).reason))
})

test("Unsinnige Aktionen werden abgelehnt und ändern nichts", () => {
    const state = freeze(start(8, 5))
    for (const id of [undefined, null, 0, -1, "", "haupt2", "constructor", "__proto__", "rg1x", 1e9, {}, []]) for (const type of ["mission.annehmen", "mission.abgeben", "mission.aufgeben"]) refuse(state, { type, id })
    for (const option of [undefined, null, "posten", "constructor", 3]) refuse(state, { type: "mission.wahl", option })
    assert.equal(M.tripMission(state, 4711), null)
    assert.equal(M.tripMission(state, "haupt"), null)
    assert.deepEqual(M.missionsFor(state, "salz"), [])
    assert.equal(M.endingView(state), null)
    for (const event of [{ kind: "auftragsort", mission: "haupt" }, { kind: "auftragsort" }, { kind: "besiegt" }, { kind: "heimkehr" }, { kind: "kampfende" }, { kind: "unbekannt" }, { kind: "constructor" }]) { const done = send(state, [event]); assert.equal(done.state.quests.main.progress, 0); assert.ok(sane(done.state)) }
})

test("Prüfung beim Laden: beschädigte Spielstände werden erkannt, nie geworfen", () => {
    const base = change(offers.g_sam1, d => { const id = d.quests.board.filter(one => one.tpl === "g_sam1")[0].id, quest = d.quests.board.filter(one => one.id === id)[0]; d.quests.board = d.quests.board.filter(one => one.id !== id); Object.assign(quest, { state: "laeuft", found: {} }); d.quests.active = [quest] }), junk = [null, undefined, -1, 1.5, "x", [], {}, NaN, true, 1e12]
    assert.equal(M.checkQuests(base), "")
    const paths = [], walk = (value, path) => { if (path.length) paths.push(path); if (value && typeof value === "object") for (const key of Object.keys(value)) walk(value[key], path.concat(key)) }
    walk(base.quests, [])
    let caught = 0, tried = 0
    for (const path of paths) for (const bad of junk) {
        const d = kern.copy(base)
        let at = d.quests
        for (const key of path.slice(0, -1)) at = at[key]
        at[path[path.length - 1]] = bad
        const said = M.checkQuests(d)
        tried++
        assert.equal(typeof said, "string", path.join("."))
        // What passes must also be displayable
        if (said) caught++; else { assert.doesNotThrow(() => { M.boardView(d); M.journalView(d); M.pastView(d) }, path.join(".") + " = " + String(bad)) }
    }
    assert.ok(caught > tried * 0.5, caught + " von " + tried)
    for (const quests of [undefined, null, 5, "x", [], {}]) assert.ok(M.checkQuests(Object.assign({}, base, { quests })))
    assert.ok(M.checkQuests(change(base, d => { d.quests.main = { chapter: 2, step: 40, progress: 0, done: true, read: false } })), "Mitten in der Geschichte zu Ende")
    assert.ok(M.checkQuests(change(base, d => { d.quests.board[0].tpl = "constructor" })))
    assert.ok(M.checkQuests(change(base, d => { d.quests.board[0].stage = 4 })))
})

test("Ansichten der Fraktionen und des Journals sind anzeigefertig", () => {
    for (const rep of [-1000, -200, -150, 0, 100, 349, 800, 1499, 2000]) {
        const state = change(start(20, 14), d => { for (const id of FACTION_IDS) d.quests.rep[id] = rep }), views = M.factionsView(state)
        assert.equal(views.length, 4)
        for (const one of views) {
            assert.ok(one.share >= 0 && one.share <= 1 && one.people.length === 2 && one.people.every(each => each.name && each.art) && one.effects.length >= 2 && /^#[0-9A-F]{6}$/i.test(one.colour), one.id)
            assert.equal(one.next === null, one.rank === 5)
            if (one.next) assert.ok(one.next.missing > 0)
        }
        goodTexts(views, "Fraktionen " + rep)
    }
    const view = M.journalView(freeze(start(20)))
    assert.ok(view.story && view.empty && view.active.length === 0 && view.done.length === 7 && view.ending === null)
    goodTexts(view, "Journal")
})

// Whole expeditions with the expedition's test player: do the messages really arrive the way the contracts expect them?
const PLAYER = new URL("../../tools/oedland/tourspieler.mjs", import.meta.url)
test("Zusammenspiel mit der echten Expedition: Ort der Geschichte, Auftrag vom Brett, Jagd nebenher", { skip: existsSync(fileURLToPath(PLAYER)) ? false : "tourspieler.mjs fehlt" }, async () => {
    const { makeLife, travel } = await import(PLAYER), { apply, check } = await import(new URL("spiel.mjs", R)), fields = { besiegt: ["enemy", "elite", "cls", "region", "stage"], kampfende: ["result", "rounds", "used", "boss", "hits", "foes", "hp"], auftragsort: ["mission"], heimkehr: ["region", "stage", "outcome", "steps", "hp", "mats"], notiz: ["id"], raetsel: ["ok"] }
    let reached = 0
    for (const plan of ["haupt", "ort", "jagd"]) for (let seed = 1; seed <= 2; seed++) {
        let state = makeLife(300 + seed, { level: 16 + 6 * seed, stage: 1 }), id = "haupt", from = null
        if (plan === "haupt") { const step = G.storyStep(seed === 1 ? "lichtung" : "mauer"); state.quests.main = { chapter: step.chapter, step: G.stepsOf(step.chapter).indexOf(step), progress: 0, done: false, read: true }; from = M.tripMission(state, "haupt") }
        else {
            for (let i = 0; i < 40 && !from; i++) { state.quests.board = []; M.refreshBoard(state); from = state.quests.board.filter(one => !!A.template(one.tpl).place === (plan === "ort") && (plan === "ort" || one.kind === "jagd"))[0] || null }
            id = from.id
            state = apply(state, { type: "mission.annehmen", id }).state
        }
        const go = apply(state, Object.assign({ type: "tour.start", region: from.region, stage: from.stage }, plan === "jagd" ? {} : { mission: id }))
        assert.ok(go.ok, go.error)
        const done = travel(go.state, { rng: seed }, { bold: true }), last = done.state, told = done.items.filter(one => fields[one.kind])
        for (const one of told) for (const key of fields[one.kind]) assert.notEqual(one[key], undefined, one.kind + "." + key)
        assert.equal(check(last), "")
        assert.equal(done.items.filter(one => one.kind === "heimkehr").length, 1)
        assert.equal(last.chronicle.stats.besiegt || 0, done.items.filter(one => one.kind === "besiegt").length)
        assert.deepEqual(last.quests.run, M.newQuests().run)
        const place = done.items.some(one => one.kind === "auftragsort"), quest = last.quests.active[0]
        if (place) reached++
        if (plan === "haupt") assert.equal(M.storyReady(last), place)
        else if (plan === "ort") assert.equal(quest.state === "fertig", place)
        else assert.equal(quest.now, Math.min(quest.n, done.items.filter(one => one.kind === "besiegt" && one.enemy === quest.enemy).length))
    }
    assert.ok(reached >= 2, "Nur " + reached + " von 4 Orten erreicht")
})
const waffen = await import(new URL("data/waffen.mjs", R)), { ORIGINS } = await import(new URL("data/herkunft.mjs", R))
test("Der erste Lohn passt zur Schusswaffe in der Hand", () => {
    const first = G.STEPS.filter(one => one.reward && one.reward.packs)[0]
    assert.ok(first)
    const seen = {}
    for (const from of ORIGINS) {
        const fresh = change(start(5), d => { d.hero = held.newHero(d, { origin: from.id, name: "Tal" }); d.quests.main.chapter = first.chapter; d.quests.main.step = G.STEPS.filter(one => one.chapter === first.chapter).indexOf(first) })
        const gun = [fresh.hero.equip[fresh.hero.active], fresh.hero.equip.prim, fresh.hero.equip.sek].filter(one => one && waffen.weapon(one.base).ammo)[0], kind = gun ? waffen.weapon(gun.base).ammo : "kurz"
        const lines = M.storyView(fresh).reward.filter(one => /^munition_/.test(one.id)).map(one => one.id)
        assert.deepEqual(lines, ["munition_" + kind], from.id)
        seen[kind] = true
    }
    assert.ok(Object.keys(seen).length > 1, Object.keys(seen).join())
})

// LANDMARKS: measures Chronicle, Map of the Day, badges of honour and hints. The numbers of the objectives come from this.
//
//   node tools/landmarken/eichen.mjs <experiment> [partien=100] [faeden=2] [kapitel=feld,markt|1|2|3] [spiel=nebenbei|gezielt] [stufe=…] [ab=0] [ablage=file.jsonl] [nur=lesen]
//
// Experiments
//   kapitel      every chapter with many seeds: how often each objective succeeds, and how often at which number
//   fest         every chapter with its own seed. startwerte=1,2,3 compares others
//   tage         the maps of the day. von=2026-12-28 tage=120 wochentag=0 to 6 (Monday is 0) measures only that one
//   ehren        how often a master receives each badge of honour achievable in a single game, and the points per length
//   laufbahn     chapters, days and free games in turn: after how many games is which badge there? laenge=150 lehre=15
//   hinweise     which hints appear in the first four chapters, and when
//
// In seat 0 the computer calculates for the human: in book 1 as a journeyman, afterwards as a master, balanced and with a changing figure.
//   nebenbei     plays for points and does not know the objectives. The targets in docs/LANDMARKS-EXPANSION.md apply to this
//   gezielt      pursues the three objectives like own contracts. A human is more likely to play this way
// The opponents calculate as in the app. ablage keeps every game as a line and does not play it again, fassung=… separates changed
// setups. nur=lesen only evaluates, probe=file.json replaces parts of chapters. ± is twice the standard error of the mean.

import os from "node:os"
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { appendFileSync, existsSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const RULES = "../../modules/ch.paperhub.landmarken/rules/"
const { BALANCE } = await import(RULES + "balance.mjs")
const { BUILDINGS } = await import(RULES + "buildings.mjs")
const { CHARACTERS, characterById } = await import(RULES + "characters.mjs")
const { ORDERS } = await import(RULES + "orders.mjs")
const { SCENARIOS } = await import(RULES + "scenarios.mjs")
const { createRandom } = await import(RULES + "deck.mjs")
const { createBoard } = await import(RULES + "board.mjs")
const { apply, newGame, totalTurns } = await import(RULES + "engine.mjs")
const { HOPES, SKILLS, createThinker } = await import(RULES + "ai.mjs")
const { CHAPTERS, chapterById, chapterGame, goalsOf, nextGoal, sealsOf, tableOf } = await import(RULES + "chronicle.mjs")
const { dayGame, weekdayOf } = await import(RULES + "daily.mjs")
const { HONORS } = await import(RULES + "honors.mjs")
const { LESSON_IDS, lessonFor } = await import(RULES + "lessons.mjs")
const { emptyShelf, finishGame, putGame } = await import(RULES + "save.mjs")
const { mean, median, percent, spread, table } = await import("./turnier.mjs")

const FIGURES = CHARACTERS.map(one => one.id), LENGTHS = ["kurz", "mittel", "lang"]

// probe=file.json replaces parts of chapters, for trying out: { "wald": { "limits": { … } } }
const change = (chapter, parts) => Object.assign(chapter, parts)
function tryOut(file) { const parts = file ? JSON.parse(readFileSync(file, "utf8")) : {}; for (const id in parts) change(chapterById(id), parts[id]) }

// ---- Playing purposefully ----

// Objectives that measure a number from the contracts are pursued by the computer on its own like an own contract.
// For all others, what it prefers to do is listed here. kinds: preference in points, rubrics: factors, saves: saves this much more for masterpieces
const missing = (state, kinds, points) => Object.fromEntries(kinds.filter(kind => !state.tiles.some(entry => entry.building !== null && entry.building.owner === 0 && entry.building.kind === kind)).map(kind => [kind, points]))
const WISHES = {
    betriebe: state => ({ kinds: missing(state, ["hof", "saegewerk", "steinbruch"], 5) }),
    routenpunkte: () => ({ rubrics: { routen: 1.7 } }),
    haefen: () => ({ kinds: { hafen: 4 } }),
    gebietspunkte: () => ({ rubrics: { wald: 1.7, gebirge: 1.7 } }),
    schliessen: () => ({ rubrics: { wald: 2, gebirge: 2 } }),
    auftraege: () => ({ rubrics: { auftraege: 2.2 } }),
    zuerst: () => ({ rubrics: { auftraege: 2.2 } }),
    burgen: () => ({ kinds: { burg: 4 } }),
    staedte: () => ({ kinds: { dorf: 1.5, stadt: 5 } }),
    meisterwerk: state => ({ kinds: Object.fromEntries(state.works.map(work => [work.id, 6])), saves: 2 }),
    siedler: () => ({ kinds: { dorf: 3 } }),
    muehlen: () => ({ kinds: { muehle: 2.5, hof: 1.5 }, rubrics: { muehlen: 1.8 } }),
    fruehstart: state => state.round <= BALANCE.chapterRounds ? { kinds: Object.fromEntries(BUILDINGS.map(building => [building.id, 3])) } : {}
}

function wishFor(entry, state) {
    if (WISHES[entry.aim]) return WISHES[entry.aim](state)
    if (state.works.some(work => work.id === entry.aim)) return { kinds: { [entry.aim]: 8 }, saves: 2.5 }
    const order = ORDERS.find(one => one.have === entry.have)
    return order ? { order: order.id, need: entry.need } : {}
}

// Thinks for seat 0. aims: numbers of the objectives it pursues. figure: figure whose preference it shares
function planFor(thinker, state, seed, level, aims, figure) {
    const likes = figure ? characterById(figure).style : { kinds: {}, rubrics: {} }, style = { kinds: Object.assign({}, likes.kinds), rubrics: Object.assign({}, likes.rubrics) }
    const skill = Object.assign({}, SKILLS[level]), chapter = chapterById(state.setup.chapter), at = LENGTHS.indexOf(state.setup.length), extra = [], kept = []
    for (const n of aims) {
        const wish = wishFor(chapter.goals[n], state)
        for (const kind in wish.kinds) style.kinds[kind] = (style.kinds[kind] || 0) + wish.kinds[kind]
        for (const rubric in wish.rubrics) style.rubrics[rubric] = Math.max(style.rubrics[rubric] || 1, wish.rubrics[rubric])
        if (wish.saves) skill.saves *= wish.saves
        if (!wish.order) continue
        const needs = BALANCE.orderNeed[wish.order]
        extra.push({ id: wish.order, done: false })
        kept.push([wish.order, needs])
        BALANCE.orderNeed[wish.order] = needs.map((need, i) => i === at ? wish.need : need)
    }
    if (extra.length) style.rubrics.auftraege = Math.max(style.rubrics.auftraege || 1, 2)
    const view = extra.length ? Object.assign({}, state, { players: state.players.map((player, seat) => seat ? player : Object.assign({}, player, { orders: player.orders.concat(extra) })) }) : state
    const actions = think(thinker, { state: view, seed, profile: { skill, style, hopes: HOPES } })
    for (const [id, needs] of kept) BALANCE.orderNeed[id] = needs
    return actions
}

function think(thinker, task) {
    thinker.begin(task)
    let answer
    do answer = thinker.step(1000); while (!answer.done)
    if (answer.actions.problem) throw new Error(answer.actions.problem)
    return answer.actions
}

// ---- One game ----

// job: { key, chapter | day | free, seed?, salt, level, aims?, figure, style?, lessons?, seen?, honors? }
function run(job) {
    const person = { name: "Du", character: job.figure }
    const game = job.chapter ? chapterGame(job.chapter, person) : job.day ? dayGame(job.day, person) : job.free
    let state = newGame(Object.assign({}, game.setup, { players: game.players }), job.seed === undefined ? game.seed : job.seed)
    const own = createThinker(), other = createThinker(), seen = (job.seen || []).slice(), lessons = [], events = [], builds = [], from = Date.now()
    if (job.chapter && goalsOf(state).some(goal => goal.done)) throw new Error(job.chapter + ": already fulfilled at the start")
    const ask = () => {
        if (!job.lessons || state.phase === "ende" || lessons.some(lesson => lesson.turn === state.turn)) return
        const lesson = lessonFor(state, 0, seen)
        if (lesson) { seen.push(lesson.id); lessons.push({ id: lesson.id, turn: state.turn, round: state.round, phase: state.phase, text: lesson.text }) }
    }
    while (state.phase !== "ende") {
        const seat = state.current
        if (state.event && state.turn % state.players.length === 0) events.push(state.event)
        if (seat === 0) ask()
        const actions = seat === 0 ? planFor(own, state, (job.salt * 104729 + state.turn * 7919 + 1) % 4294967296, job.level, job.aims || [], job.style) : think(other, { state, seed: (state.seed + state.turn * 7919) % 4294967296 })
        for (const action of actions) {
            const answer = apply(state, action)
            if (!answer.ok) throw new Error(JSON.stringify(action) + ": " + answer.error)
            if (action.type === "bauen") builds.push([seat, action.building, state.round])
            state = answer.state
            if (seat === 0 && action.type === "legen") ask()
        }
    }
    const board = createBoard(state.tiles), chapter = chapterById(job.chapter)
    return { state, row: Object.assign({}, job, {
        free: undefined, figure: state.players[0].character, setup: state.setup, turns: totalTurns(state), rounds: state.rounds, points: state.players.map(player => player.points), tally: state.players.map(player => player.tally),
        won: state.result.winners.indexOf(0) >= 0 ? 1 / state.result.winners.length : 0, have: chapter ? chapter.goals.map(entry => entry.have(state, 0, board)) : [],
        counts: state.players.map((_, seat) => { const counts = {}; for (const [who, kind] of builds) if (who === seat) counts[kind] = (counts[kind] || 0) + 1; return counts }),
        works: state.works.map(work => [work.id, work.owner, work.turn === null ? null : Math.floor(work.turn / state.players.length) + 1]), closed: state.areas.filter(area => !area.open).length, events, lessons,
        honors: job.honors ? honorsIn(state) : [], ms: Date.now() - from
    }) }
}

// Badges of honour of one game, as if the only human sat in each seat once: [[id, …] per seat]
function honorsIn(state) {
    return state.players.map((_, own) => {
        const record = {
            length: state.setup.length, winners: state.result.winners, works: state.works,
            players: state.players.map((player, seat) => ({ kind: seat === own ? "mensch" : "computer", level: seat === own ? null : player.level || "meister", points: player.points, tally: player.tally }))
        }
        return HONORS.filter(honor => honor.check && honor.check(record, state, null)).map(honor => honor.id)
    })
}

// ---- Several games in succession ----

// The first chapters in order, with a memory for hints already seen
function school(job) {
    const seen = [], games = []
    for (const id of job.school) {
        const { state, row } = run({ chapter: id, salt: job.salt, level: job.level, aims: job.aims, figure: job.figure, lessons: true, seen })
        for (const lesson of row.lessons) seen.push(lesson.id)
        games.push({ id, rounds: state.rounds, lessons: row.lessons })
    }
    return Object.assign({}, job, { games })
}

// A career: chapters, Map of the Day and free game in turn, stored as in the app. Returns after which game which badge was there.
// A journeyman plays the first games, then a master. In chapters it pursues the missing seals, otherwise only points and its figure's preference.
function career(job) {
    const random = createRandom(job.salt * 7919 + 5), honors = {}, seals = [], pick = list => list[Math.floor(random.next() * list.length)]
    let shelf = emptyShelf(), day = Date.UTC(2026, 11, 28)
    for (let n = 1; n <= job.career; n++) {
        const next = nextGoal(shelf), level = n > job.learning ? "meister" : "geselle", figure = pick(FIGURES), base = { salt: job.salt * 1000 + n, level, figure }
        let task
        if (n % 3 === 1 && next) task = Object.assign(base, { chapter: next.chapter, aims: [0, 1, 2].filter(at => !sealsOf(shelf, next.chapter)[at]) })
        else if (n % 3 === 2) { task = Object.assign(base, { day: new Date(day).toISOString().slice(0, 10) }); day += 86400000 }
        else {
            const others = random.shuffle(FIGURES.filter(id => id !== figure)).slice(0, pick([1, 1, 1, 2, 2, 3])), strong = level === "geselle" ? ["geselle", "geselle", "meister"] : ["meister", "meister", "fuerst"]
            const setup = { scenario: pick(SCENARIOS).id, length: pick(["kurz", "kurz", "kurz", "mittel", "mittel", "lang"]), events: true, works: random.next() < 0.8, gifts: random.next() < 0.7, chapter: null, day: null }
            task = Object.assign(base, { style: figure, free: { setup, players: tableOf({ name: "Du", character: figure }, others.map(id => ({ character: id, level: pick(strong) }))), seed: Math.floor(random.next() * 4294967296) } })
        }
        const put = putGame(shelf, null, run(task).state, n)
        shelf = finishGame(put, put.active, n)
        for (const id of shelf.finished[0].news.honors) honors[id] = n
        seals.push(CHAPTERS.reduce((sum, chapter) => sum + sealsOf(shelf, chapter.id).filter(seal => seal).length, 0))
    }
    return Object.assign({}, job, { honors, seals })
}

const play = job => job.school ? school(job) : job.career ? career(job) : run(job).row

// ---- Several threads ----

if (!isMainThread && workerData && workerData.eichen) {
    os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
    tryOut(workerData.probe)
    parentPort.on("message", job => parentPort.postMessage(play(job)))
}

// Plays everything not yet in the store and returns the results in the order of the jobs.
export function playAll(jobs, options) {
    const known = {}, open = []
    if (options.ablage && existsSync(options.ablage)) for (const line of readFileSync(options.ablage, "utf8").split("\n")) if (line) { const row = JSON.parse(line); known[row.key] = row }
    for (const job of jobs) if (!known[job.key]) open.push(job)
    const collect = () => jobs.map(job => known[job.key]).filter(Boolean)
    if (!open.length || options.nur === "lesen") return Promise.resolve(collect())
    return new Promise((resolve, reject) => {
        let busy = Math.min(options.faeden, open.length)
        for (let n = busy; n > 0; n--) {
            const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { eichen: true, probe: options.probe } })
            const next = () => { if (open.length) worker.postMessage(open.shift()); else { worker.terminate(); if (!--busy) resolve(collect()) } }
            worker.on("message", row => { known[row.key] = row; if (options.ablage) appendFileSync(options.ablage, JSON.stringify(row) + "\n"); next() })
            worker.on("error", reject)
            next()
        }
    })
}

// ---- Evaluation ----

const share = list => list.length ? percent(mean(list)) + " ±" + (100 * spread(list)).toFixed(0) : "–"
const several = (count, options, make) => [...Array(count)].map((_, n) => make(n + options.ab))
const chaptersOf = options => CHAPTERS.filter(chapter => !options.kapitel || String(options.kapitel).split(",").some(name => name === chapter.id || name === String(chapter.book)))
const levelOf = (chapter, options) => options.stufe || (chapter.book === 1 ? "geselle" : "meister")
const aimsOf = options => options.spiel === "gezielt" ? [0, 1, 2] : []
const RANGES = { 1: ["75 and up", "50 to 85", "15 to 50"], 2: ["60 and up", "–", "10 to 45"], 3: ["60 and up", "–", "10 to 45"] }

// Share of games reaching a number, for every number that makes a difference
function ladder(values, need) {
    const most = Math.max(...values), step = most > 40 ? 5 : most > 20 ? 2 : 1, cells = []
    for (let number = 1; number <= most; number++) {
        const part = mean(values.map(value => value >= number ? 1 : 0))
        if (number === need || part < 0.97 && part > 0.03 && number % step === 0) cells.push((number === need ? "[" + number : number) + ": " + percent(part) + (number === need ? "]" : ""))
    }
    return cells.join("  ")
}

const HEAD = ["chapter", "games", "goal 1", "goal 2", "goal 3", "one seal", "seals", "wins", "points", "best opponent"]
function chapterRow(chapter, rows, name) {
    const seals = rows.map(row => chapter.goals.map((goal, n) => row.have[n] >= goal.need ? 1 : 0)), sums = seals.map(list => list[0] + list[1] + list[2])
    return [name || chapter.number + " " + chapter.id, rows.length].concat([0, 1, 2].map(n => share(seals.map(list => list[n]))), share(sums.map(sum => sum ? 1 : 0)), mean(sums).toFixed(1), share(rows.map(row => row.won)),
        mean(rows.map(row => row.points[0])).toFixed(0), mean(rows.map(row => Math.max(...row.points.slice(1)))).toFixed(0))
}

const EXPERIMENTS = {
    async kapitel(options) {
        const list = chaptersOf(options), aims = aimsOf(options), rows = []
        const all = await playAll(list.flatMap(chapter => several(options.partien, options, at => ({ key: ["k", chapter.id, options.fassung || "", options.stufe || "", aims.join(""), at].join("/"), chapter: chapter.id, seed: 500000 + at * 7717, salt: at, level: levelOf(chapter, options), aims, figure: FIGURES[at % 6] }))), options)
        for (const chapter of list) {
            const games = all.filter(row => row.chapter === chapter.id)
            if (!games.length) continue
            rows.push(chapterRow(chapter, games).concat(RANGES[chapter.book]))
            console.log(chapter.number + " " + chapter.id + "\n" + chapter.goals.map((goal, n) => "    " + goal.text + "\n        " + ladder(games.map(row => row.have[n]), goal.need)).join("\n"))
        }
        console.log("")
        table(HEAD.concat("target 1", "target 2", "target 3"), rows)
        for (const book of [1, 2, 3]) { const own = rows.filter((_, at) => list[at].book === book); if (own.length) console.log("Book " + book + ": on average " + mean(own.map(row => Number(row[6]))).toFixed(2) + " seals per game") }
    },

    async fest(options) {
        const list = chaptersOf(options), aims = aimsOf(options), rows = [], seeds = options.startwerte ? String(options.startwerte).split(",").map(Number) : null
        const all = await playAll(list.flatMap(chapter => (seeds || [chapter.seed]).flatMap(seed => several(options.partien, options, at => ({ key: ["f", chapter.id, options.fassung || "", options.stufe || "", aims.join(""), seed, at].join("/"), chapter: chapter.id, seed, salt: at, level: levelOf(chapter, options), aims, figure: FIGURES[at % 6] })))), options)
        for (const chapter of list) for (const seed of seeds || [chapter.seed]) {
            const games = all.filter(row => row.chapter === chapter.id && row.seed === seed)
            if (games.length) rows.push(chapterRow(chapter, games, chapter.number + " " + chapter.id + " " + seed).concat(games[0].works.map(work => work[0]).concat(games[0].events).join(" ")))
        }
        table(HEAD.concat("masterpieces and events"), rows)
    },

    async tage(options) {
        const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], first = Date.parse((options.von || "2026-12-28") + "T00:00:00Z"), level = options.stufe || "meister"
        const days = [...Array(Number(options.tage || 120))].map((_, n) => new Date(first + n * 86400000).toISOString().slice(0, 10)).filter(day => options.wochentag === undefined || weekdayOf(day) === Number(options.wochentag)), plans = days.map(day => ({ weekday: weekdayOf(day), plan: dayGame(day, {}) }))
        const all = await playAll(days.flatMap((day, n) => several(options.partien, options, at => ({ key: ["t", day, options.fassung || "", level, at].join("/"), day, salt: n * 100 + at, level, figure: FIGURES[(n + at) % 6] }))), options)
        table(["seat 0: " + level, "days", "games", "wins", "points", "best opponent", "moves at the table", "own moves", "opponents"], names.map((name, weekday) => {
            const rows = all.filter(row => weekdayOf(row.day) === weekday), week = plans.filter(one => one.weekday === weekday)
            if (!week.length) return null
            return [name, week.length, rows.length, share(rows.map(row => row.won)), mean(rows.map(row => row.points[0])).toFixed(0), mean(rows.map(row => Math.max(...row.points.slice(1)))).toFixed(0), median(rows.map(row => row.turns)), median(rows.map(row => row.rounds)), week[0].plan.players.slice(1).map(one => one.level).join(" ")]
        }).filter(Boolean))
        const count = list => { const counts = {}; for (const id of list) counts[id] = (counts[id] || 0) + 1; return Object.keys(counts).sort().map(id => id + " " + counts[id]).join(", ") }
        console.log("Landscapes: " + count(plans.map(one => one.plan.setup.scenario)))
        console.log("Opponents: " + count(plans.flatMap(one => one.plan.players.slice(1).map(player => player.character))))
        console.log("Own figure on days with gifts: " + count(plans.filter(one => one.plan.setup.gifts).map(one => one.plan.players[0].character)))
        console.log("Masterpieces: " + count(plans.filter(one => one.plan.setup.works).flatMap(one => newGame(Object.assign({}, one.plan.setup, { players: one.plan.players }), one.plan.seed).works.map(work => work.id))))
        const repeats = (what, by) => plans.filter((one, at) => at >= by && what(one) === what(plans[at - by])).length, scene = one => one.plan.setup.scenario, face = one => one.plan.players[1].character
        console.log("Same as the day before: landscape " + repeats(scene, 1) + ", first opponent " + repeats(face, 1) + ". Same as a week before: landscape " + repeats(scene, 7) + ", first opponent " + repeats(face, 7) + "\n")
    },

    async ehren(options) {
        const jobs = [], scenes = SCENARIOS.map(scenario => scenario.id)
        for (const players of [2, 3, 4]) for (const length of LENGTHS) jobs.push(...several(options.partien, options, at => {
            const figures = createRandom(at * 31 + players).shuffle(FIGURES).slice(0, players), setup = { scenario: scenes[at % 7], length, events: at % 3 > 0, works: (at + 1) % 3 > 0, gifts: (at + 2) % 3 > 0, chapter: null, day: null }
            return { key: ["e", players, length, at].join("/"), free: { setup, players: tableOf({ character: figures[0] }, figures.slice(1).map(character => ({ character, level: "meister" }))), seed: 900000 + at * 7717 + players * 31 + LENGTHS.indexOf(length) }, salt: at, level: "meister", figure: figures[0], style: figures[0], honors: true }
        }))
        const all = await playAll(jobs, options), seats = all.flatMap(row => row.honors.map((ids, seat) => ({ ids, seat, row })))
        table(["badge", ...LENGTHS, "all", "one in"], HONORS.filter(honor => honor.check).map(honor => {
            const got = list => list.map(one => one.ids.includes(honor.id) ? 1 : 0), rate = mean(got(seats))
            return [honor.id, ...LENGTHS.map(length => share(got(seats.filter(one => one.row.setup.length === length)))), share(got(seats)), rate ? (1 / rate).toFixed(0) : "–"]
        }))
        table(["points", "cases", "50 %", "80 %", "90 %", "95 %"], LENGTHS.map(length => { const list = seats.filter(one => one.row.setup.length === length).map(one => one.row.points[one.seat]).sort((a, b) => a - b); return [length, list.length, ...[0.5, 0.8, 0.9, 0.95].map(part => list[Math.floor(part * list.length)])] }))
        const works = all.flatMap(row => row.works)
        table(["masterpiece", "in game", "built"], [...new Set(works.map(work => work[0]))].map(id => { const list = works.filter(work => work[0] === id); return [id, list.length, share(list.map(work => work[1] === null ? 0 : 1))] }))
    },

    async hinweise(options) {
        const ids = CHAPTERS.slice(0, Number(options.anzahl || 4)).map(chapter => chapter.id), aims = aimsOf(options)
        const all = await playAll(several(options.partien, options, at => ({ key: ["h", options.fassung || "", aims.join(""), ids.length, at].join("/"), school: ids, aims, salt: at, level: "geselle", figure: FIGURES[at % 6] })), options)
        const shown = all.map(row => row.games.flatMap((game, at) => game.lessons.map(lesson => Object.assign({ at }, lesson))))
        table(["chapter", "hints", "at most", "own moves", "of these with a hint"], ids.map((id, at) => { const counts = all.map(row => row.games[at].lessons.length), rounds = all[0].games[at].rounds; return [id, mean(counts).toFixed(1), Math.max(...counts), rounds, percent(mean(counts) / rounds)] }))
        table(["hint", "appears", ...ids, "median round"], LESSON_IDS.map(id => { const found = shown.map(list => list.filter(lesson => lesson.id === id)); return [id, share(found.map(list => list.length ? 1 : 0)), ...ids.map((_, at) => percent(mean(found.map(list => list.some(lesson => lesson.at === at) ? 1 : 0)))), median(found.flat().map(lesson => lesson.round))] }))
        const doubled = key => shown.filter(list => new Set(list.map(key)).size < list.length).length
        console.log("Repeated: " + doubled(lesson => lesson.id) + ", several in one move: " + doubled(lesson => lesson.at + "/" + lesson.turn) + " of " + all.length + " runs. Missing on average: " + mean(shown.map(list => LESSON_IDS.length - list.length)).toFixed(1) + " of " + LESSON_IDS.length + "\n")
    },

    async laufbahn(options) {
        const count = Number(options.laenge || 150), all = await playAll(several(options.partien, options, at => ({ key: ["l", options.fassung || "", count, at].join("/"), career: count, learning: Number(options.lehre || 15), salt: at })), options)
        const show = value => value > count ? "over " + count : value
        table(["badge", "received", "early", "middle", "late"], HONORS.map(honor => { const list = all.map(row => row.honors[honor.id] || count + 1).sort((a, b) => a - b); return [honor.id, percent(mean(list.map(value => value > count ? 0 : 1))), show(list[0]), show(median(list)), show(list[list.length - 1])] }))
        table(["after game", "badges", "seals"], [5, 10, 15, 20, 30, 40, 60, 80, 100, 120, 150, 200, 250, 300].filter(n => n <= count).map(n => [n, mean(all.map(row => Object.keys(row.honors).filter(id => row.honors[id] <= n).length)).toFixed(1), mean(all.map(row => row.seals[n - 1])).toFixed(1)]))
    }
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
    const name = process.argv[2], options = { partien: 100, faeden: 2, ab: 0 }, begun = Date.now()
    for (const text of process.argv.slice(3)) { const at = text.indexOf("="); options[text.slice(0, at)] = text.slice(at + 1) }
    for (const key of ["partien", "faeden", "ab"]) options[key] = Number(options[key])
    if (!EXPERIMENTS[name]) { console.log("Experiments: " + Object.keys(EXPERIMENTS).join(", ")); process.exit(1) }
    tryOut(options.probe)
    console.log("Experiment \"" + name + "\", " + JSON.stringify(options) + "\n")
    await EXPERIMENTS[name](options)
    console.log(((Date.now() - begun) / 1000).toFixed(0) + " s")
}

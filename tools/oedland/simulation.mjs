// Whole game runs with the test player from lebensspieler.mjs, plus the evaluation against the targets from the build plan, section 12.
//   node tools/oedland/simulation.mjs --ordner DIR --stil gewehr,technik --schwierigkeit normal --start 1,2 --expeditionen 90 --zeit 240 [--pruefen] [--stand 15,30,45] [--von DIR2 --ab 45] [--art vorsichtig]
//       plays every life (style × difficulty × seed) up to the desired number of expeditions. After each expedition the intermediate state is in DIR,
//       an aborted run continues there on the next call. zeit: stop after this many seconds. pruefen: check(state) after every action.
//       stand: after this many expeditions, store a copy of the life in DIR/stand. von, ab: a new life starts with such a copy from DIR2/stand instead of at level 1, so numbers for late levels can be compared quickly
//       art: ausgewogen (if omitted) | vorsichtig | draufgaenger, see MANNERS in lebensspieler.mjs. A separate folder per manner
//   node tools/oedland/simulation.mjs --bericht DIR [--stil …] [--schwierigkeit …] [--lang]
//       evaluates everything in DIR. lang: additionally progression, income, rooms, weapons, never used items
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { isOverLife, newLife, playTrip } from "./lebensspieler.mjs"
import { STYLES } from "./spieler.mjs"
import { CLASSES, WEAPONS } from "../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { MODS } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"
import { XP_PER_FIGHT } from "../../modules/ch.paperhub.oedland/rules/balance/held.mjs"
import { TALENTS } from "../../modules/ch.paperhub.oedland/rules/data/talente.mjs"
import { USES } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"

const FORMAT = 1
const fileOf = (dir, style, difficulty, seed) => join(dir, style + "-" + difficulty + "-" + seed + ".json")
export function load(dir, style, difficulty, seed, from, manner) {
    const file = fileOf(dir, style, difficulty, seed)
    if (existsSync(file)) { const one = JSON.parse(readFileSync(file, "utf8")); if (one.format === FORMAT) return one }
    const start = from ? join(from.dir, "stand", style + "-" + difficulty + "-" + seed + "-" + from.trip + ".json") : null
    if (start && !existsSync(start)) return null
    return { format: FORMAT, style, difficulty, seed, life: start ? JSON.parse(readFileSync(start, "utf8")) : newLife(style, difficulty, seed, manner), logs: [], ms: 0, over: false }
}
function save(dir, one) {
    const file = fileOf(dir, one.style, one.difficulty, one.seed), part = file + "." + process.pid + ".neu"
    writeFileSync(part, JSON.stringify(one))
    renameSync(part, file)
}
export function run(wish) {
    mkdirSync(wish.dir, { recursive: true })
    const end = Date.now() + wish.seconds * 1000
    for (const seed of wish.seeds) for (const difficulty of wish.difficulties) for (const style of wish.styles) {
        const one = load(wish.dir, style, difficulty, seed, wish.from, wish.manner)
        if (!one) continue
        const from = one.logs.length
        while (one.logs.length < wish.trips && !one.over && Date.now() < end) {
            const start = Date.now()
            try { one.logs.push(playTrip(one.life, { check: wish.check })) } catch (e) { console.log("ERROR " + style + " " + difficulty + " " + seed + " Expedition " + (one.logs.length + 1) + ": " + (e.stack || e).toString().split("\n").slice(0, 6).join(" | ")); one.broken = (one.broken || 0) + 1; if (one.broken > 3) break; const back = load(wish.dir, style, difficulty, seed, wish.from, wish.manner); one.life = back.life; one.life.mind.rng = (one.life.mind.rng + 7919) >>> 0; continue }
            one.ms += Date.now() - start
            one.over = isOverLife(one.life)
            save(wish.dir, one)
            if (wish.keep && wish.keep.indexOf(one.logs.length) >= 0) { mkdirSync(join(wish.dir, "stand"), { recursive: true }); writeFileSync(join(wish.dir, "stand", style + "-" + difficulty + "-" + seed + "-" + one.logs.length + ".json"), JSON.stringify(one.life)) }
        }
        if (one.logs.length > from) { const last = one.logs[one.logs.length - 1]; console.log(style + " " + difficulty + " " + seed + ": " + from + " → " + one.logs.length + " expeditions, level " + last.end.lv + ", chapter " + last.end.chapter + "." + last.end.step + (one.over ? ", fallen" : "") + ", " + (one.ms / one.logs.length / 1000).toFixed(1) + " s per expedition") }
        if (Date.now() >= end) return
    }
}

// ---- Evaluation

const mean = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : NaN
const show = (n, digits) => Number.isNaN(n) || n === undefined || n === null ? "–" : n.toFixed(digits === undefined ? 1 : digits)
const pct = (n, of) => of ? show(100 * n / of, 1) + " %" : "–"
const table = rows => { const wide = rows[0].map((_, i) => Math.max(...rows.map(row => String(row[i]).length))); return rows.map(row => row.map((cell, i) => i ? String(cell).padStart(wide[i]) : String(cell).padEnd(wide[i])).join("  ")).join("\n") }
export function read(dir, wish) {
    return readdirSync(dir).filter(name => /^[a-z]+-[a-z]+-\d+\.json$/.test(name)).map(name => JSON.parse(readFileSync(join(dir, name), "utf8"))).filter(one => one.logs.length && (!wish.styles || wish.styles.indexOf(one.style) >= 0) && (!wish.difficulties || wish.difficulties.indexOf(one.difficulty) >= 0) && (!wish.seeds || wish.seeds.indexOf(one.seed) >= 0))
}
// After how many expeditions was something reached? NaN: not yet
const tripsTo = (one, test) => { const at = one.logs.findIndex(test); return at < 0 ? NaN : at + 1 }
export function measure(list) {
    const logs = [].concat(...list.map(one => one.logs)), fights = [].concat(...logs.map(one => one.fights)), plain = fights.filter(one => !one.b), boss = fights.filter(one => one.b), won = some => some.filter(one => one.r === "sieg").length
    const reach = test => { const all = list.map(one => tripsTo(one, test)), done = all.filter(n => !Number.isNaN(n)); return { mean: mean(done), n: done.length, of: list.length, lo: Math.min(...done), hi: Math.max(...done) } }
    return {
        lives: list.length, trips: logs.length, fights: fights.length, perTrip: fights.length / logs.length, rounds: mean(plain.map(one => one.n)), won: won(fights) / fights.length, plainWon: won(plain) / plain.length, bossWon: boss.length ? won(boss) / boss.length : NaN, bosses: boss.length, bossRounds: mean(boss.map(one => one.n)), fled: fights.filter(one => one.r === "flucht").length / fights.length,
        failed: logs.filter(one => one.outcome === "niederlage").length / logs.length, back: logs.filter(one => one.outcome === "zurueck").length / logs.length,
        l10: reach(one => one.end.lv >= 10), l20: reach(one => one.end.lv >= 20), l30: reach(one => one.end.lv >= 30), l40: reach(one => one.end.lv >= 40), story: reach(one => !!one.end.ending)
    }
}
const reached = one => one.n ? show(one.mean) + (one.n < one.of ? " (" + one.n + "/" + one.of + ")" : "") : "–"
export function report(dir, wish) {
    const all = read(dir, wish), out = []
    if (!all.length) return "Nothing in " + dir
    const diffs = ["leicht", "normal", "schwer", "unerbittlich"].filter(id => all.some(one => one.difficulty === id)), styles = Object.keys(STYLES)
    const rows = [["", "lives", "exp.", "fights", "per exp.", "rounds", "won", "bosses", "boss won", "fled", "failed", "turned back", "lv 10", "lv 20", "lv 30", "lv 40", "story"]]
    for (const diff of diffs) for (const style of styles.concat(["all"])) {
        const list = all.filter(one => one.difficulty === diff && (style === "all" || one.style === style))
        if (!list.length) continue
        const m = measure(list)
        rows.push([diff + " " + style, m.lives, m.trips, m.fights, show(m.perTrip), show(m.rounds), show(m.won * 100) + " %", m.bosses, m.bosses ? show(m.bossWon * 100, 0) + " %" : "–", show(m.fled * 100) + " %", show(m.failed * 100) + " %", show(m.back * 100) + " %", reached(m.l10), reached(m.l20), reached(m.l30), reached(m.l40), reached(m.story)])
    }
    out.push(table(rows))
    if (wish.long) for (const diff of diffs) out.push(longReport(diff, all.filter(one => one.difficulty === diff)))
    return out.join("\n\n")
}
const sumOf = (logs, part) => { const out = {}; for (const log of logs) for (const id of Object.keys(log[part])) out[id] = (out[id] || 0) + log[part][id]; return out }
const LEVELS = [[1, 2], [3, 5], [6, 9], [10, 14], [15, 19], [20, 24], [25, 29], [30, 34], [35, 39], [40, 40]]
const SPANS =[[1, 10], [11, 20], [21, 35], [36, 50], [51, 70], [71, 90], [91, 140]]
function longReport(diff, list) {
    const out = ["== " + diff + ", " + list.length + " lives"], logs = [].concat(...list.map(one => one.logs))
    // Progression in sections
    const rows = [["expeditions", "n", "level", "above region", "failed", "turned back", "won", "rounds", "money at departure", "materials (value)", "stew", "stored items", "rests", "better per exp.", "weapon changes", "defeats elite/boss"]]
    for (const [from, to] of SPANS) {
        const some = logs.filter(one => one.n >= from && one.n <= to), fights = [].concat(...some.map(one => one.fights)), lost = fights.filter(one => one.r === "niederlage")
        if (!some.length) continue
        rows.push([from + "–" + to, some.length, show(mean(some.map(one => one.lv))), show(mean(some.map(one => one.tlv - one.lv))), pct(some.filter(one => one.outcome === "niederlage").length, some.length), pct(some.filter(one => one.outcome === "zurueck").length, some.length), pct(fights.filter(one => one.r === "sieg").length, fights.length), show(mean(fights.map(one => one.n))),
            show(mean(some.map(one => one.start.money)), 0), show(mean(some.map(one => one.start.mats)), 0), show(mean(some.map(one => one.start.food)), 0), show(mean(some.map(one => one.start.items)), 0), show(mean(some.map(one => one.rests)), 2), show(mean(some.map(one => one.better))), show(mean(some.map(one => one.changed.length)), 2), lost.filter(one => one.e && !one.b).length + "/" + lost.filter(one => one.b).length + " of " + lost.length])
    }
    out.push(table(rows))
    // The same by hero level and style: fights won, loss of hit points per fight in percent, failed expeditions. Fight values: experience per expedition, measured in fights of this level
    const bands = [["hero level"].concat(Object.keys(STYLES).map(id => id + ": wins, loss, failed"), ["fight values per exp."])]
    for (const [from, to] of LEVELS) {
        const some = logs.filter(one => one.lv >= from && one.lv <= to)
        if (some.length) bands.push([from + "–" + to].concat(Object.keys(STYLES).map(style => {
            const mine = [].concat(...list.filter(one => one.style === style).map(one => one.logs)).filter(one => one.lv >= from && one.lv <= to), fights = [].concat(...mine.map(one => one.fights))
            return fights.length ? pct(fights.filter(one => one.r === "sieg").length, fights.length) + ", " + show(100 * mean(fights.map(one => one.from - one.hp)), 0) + ", " + pct(mine.filter(one => one.outcome === "niederlage").length, mine.length) + " (" + mine.length + ")" : "–"
        }), [show(mean(some.map(one => one.xp / XP_PER_FIGHT(one.lv))))]))
    }
    out.push(table(bands))
    for (const [part, title] of [["money", "tokens per expedition"], ["mats", "materials per expedition (trade value)"]]) {
        const keys = Object.keys(sumOf(logs, part)).filter(id => Math.abs(sumOf(logs, part)[id]) > 0.5).sort((a, b) => sumOf(logs, part)[b] - sumOf(logs, part)[a]), lines = [[title].concat(SPANS.filter(([from]) => logs.some(one => one.n >= from)).map(([a, b]) => a + "–" + b), ["share"])], plus = keys.reduce((n, id) => n + Math.max(0, sumOf(logs, part)[id]), 0), minus = keys.reduce((n, id) => n + Math.min(0, sumOf(logs, part)[id]), 0)
        for (const id of keys) { const total = sumOf(logs, part)[id]; lines.push([id].concat(SPANS.filter(([from]) => logs.some(one => one.n >= from)).map(([a, b]) => { const some = logs.filter(one => one.n >= a && one.n <= b); return show((sumOf(some, part)[id] || 0) / some.length, 0) }), [show(100 * total / (total > 0 ? plus : -minus), 0) + " %"])) }
        out.push(table(lines))
    }
    // Rooms: after how many expeditions which level was built
    const rooms = {}, lines = [["room finished after expedition", "1", "2", "3", "4", "5"]]
    for (const one of list) for (const log of one.logs) for (const id of log.built) (rooms[id] = rooms[id] || []).push(log.n)
    for (const id of [...new Set(Object.keys(rooms).map(key => key.slice(0, -1)))].sort()) lines.push([id].concat([1, 2, 3, 4, 5].map(n => rooms[id + n] ? show(mean(rooms[id + n]), 0) + (rooms[id + n].length < list.length ? " (" + rooms[id + n].length + ")" : "") : "–")))
    out.push(table(lines))
    // Weapons in hand
    const spells = [], used = {}, classes = {}, rar = {}
    for (const one of list) {
        const hand = STYLES[one.style].hand
        let id = null, n = 0
        for (const log of one.logs) {
            const now = log.kit[hand]
            if (now) { used[now[0]] = (used[now[0]] || 0) + 1; rar[now[2]] = (rar[now[2]] || 0) + 1 }
            for (const slot of ["prim", "sek", "nah"]) if (log.kit[slot] && slot !== hand) used[log.kit[slot][0]] = (used[log.kit[slot][0]] || 0) + 1
            if (now && now[4] === id) n++; else { if (id !== null) spells.push([n, log.n]); id = now ? now[4] : null; n = 1 }
        }
        for (const cls of Object.keys(one.life.sum.cls)) classes[cls] = (classes[cls] || 0) + one.life.sum.cls[cls]
    }
    const kills = Object.keys(classes).reduce((n, id) => n + classes[id], 0)
    out.push("Main weapon: carried for " + show(mean(spells.map(one => one[0]))) + " expeditions on average, longest " + Math.max(0, ...spells.map(one => one[0])) + " · rarity in hand " + [0, 1, 2, 3, 4, 5].map(n => n + ": " + pct(rar[n] || 0, logs.length)).join(", "))
    const seen = logs.reduce((n, one) => n + one.seen, 0), better = logs.reduce((n, one) => n + one.better, 0), found = sumOf(logs, "found"), byRar = [0, 1, 2, 3, 4, 5].map(n => Object.keys(found).filter(key => key.slice(1) === String(n)).reduce((sum, key) => sum + found[key], 0))
    out.push("Finds: " + show(seen / logs.length) + " per expedition, better than what is carried " + pct(better, seen) + " · rarity " + byRar.map((n, i) => i + ": " + show(n / logs.length, 2)).join(", "))
    out.push("Defeated with: " + Object.keys(classes).sort((a, b) => classes[b] - classes[a]).map(id => id + " " + pct(classes[id], kills)).join(", ") + " · never: " + CLASSES.filter(one => !classes[one.id]).map(one => one.name).join(", "))
    out.push("Weapons never carried: " + WEAPONS.filter(one => !used[one.id]).map(one => one.name).join(", "))
    const mods = {}, uses = {}, talents = {}
    for (const one of list) { for (const id of Object.keys(one.life.sum.mods)) mods[id] = (mods[id] || 0) + one.life.sum.mods[id]; for (const id of Object.keys(one.life.sum.uses)) uses[id] = (uses[id] || 0) + one.life.sum.uses[id]; for (const id of Object.keys(one.life.state.hero.talents)) talents[id] = 1 }
    out.push("Modules never installed: " + (MODS.filter(one => !mods[one.id]).map(one => one.name).join(", ") || "none"))
    out.push("Consumables per expedition: " + USES.map(one => one.name + " " + show((uses[one.id] || 0) / logs.length, 2)).join(", "))
    out.push("Talents never learned: " + TALENTS.filter(one => !talents[one.id]).map(one => one.name).join(", "))
    const quest = [].concat(...logs.map(one => one.quest)), haul = quest.filter(one => one[0] === "sammeln"), glass = haul.filter(one => one[1] === "glasfelder"), dropped = [].concat(...logs.map(one => one.dropped))
    out.push("Quests completed: " + show(quest.length / logs.length, 2) + " per expedition, duration in days " + show(mean(quest.map(one => one[2]))) + " · deliveries " + haul.length + ", duration " + show(mean(haul.map(one => one[2]))) + " · of these Glass Fields " + glass.length + ", duration " + show(mean(glass.map(one => one[2]))) + " · abandoned " + dropped.length + " (deliveries " + dropped.filter(one => one === "sammeln").length + ")")
    const power = logs.map(one => one.start.power), tight = power.filter(one => one[1] > 0)
    out.push("Power: used " + show(mean(tight.map(one => one[0]))) + " of " + show(mean(tight.map(one => one[1]))) + ", fully used " + pct(tight.filter(one => one[0] >= one[1]).length, tight.length) + " of the time with a generator")
    out.push("Chapters finished after expedition: " + [2, 3, 4, 5, 6, 7, 8].map(n => (n - 1) + ": " + show(mean(list.map(one => tripsTo(one, log => log.end.chapter >= n)).filter(x => !Number.isNaN(x))), 0)).join(", "))
    const after = list.map(one => { const at = tripsTo(one, log => !!log.end.ending); return Number.isNaN(at) ? null : one.logs.slice(at) }).filter(one => one && one.length)
    if (after.length) { const flat = [].concat(...after), zone = flat.filter(one => one.region === "grauzone"); out.push("After the story: " + flat.length + " expeditions, of these Grey Zone " + zone.length + " (failed " + pct(zone.filter(one => one.outcome === "niederlage").length, zone.length) + "), deepest " + Math.max(...after.map(one => one[one.length - 1].end.zone)) + ", mastery up to " + Math.max(...after.map(one => one[one.length - 1].end.mastery)) + ", money " + show(mean(flat.map(one => one.start.money)), 0)) }
    return out.join("\n\n")
}

// ---- Invocation

function main() {
    const args = process.argv.slice(2), get = (name, other) => { const at = args.indexOf("--" + name); return at < 0 ? other : args[at + 1] }, list = (name, other) => { const text = get(name, null); return text ? text.split(",") : other }
    if (args.indexOf("--bericht") >= 0) { const seeds = list("start", null); console.log(report(get("bericht"), { styles: list("stil", null), difficulties: list("schwierigkeit", null), seeds: seeds ? seeds.map(Number) : null, long: args.indexOf("--lang") >= 0 })); return }
    if (!get("ordner")) { console.log("Usage: see the header of simulation.mjs"); process.exitCode = 1; return }
    run({ dir: get("ordner"), manner: get("art", "ausgewogen"), styles: list("stil", Object.keys(STYLES)), difficulties: list("schwierigkeit", ["normal"]), seeds: list("start", ["1"]).map(Number), trips: Number(get("expeditionen", 90)), seconds: Number(get("zeit", 240)), check: args.indexOf("--pruefen") >= 0, keep: list("stand", []).map(Number), from: get("von", null) ? { dir: get("von"), trip: Number(get("ab", 30)) } : null })
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()

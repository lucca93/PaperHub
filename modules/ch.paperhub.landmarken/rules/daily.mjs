// Map of the Day. From the date follows the same for everyone: landscape, opponents, masterpieces and pile.
//
// A day is a text like "2026-12-28" in local time. The calculation uses numbers instead of Date:
// this way nothing depends on time zone, daylight saving or clock.

import { SCENARIOS } from "./scenarios.mjs"
import { CHARACTERS } from "./characters.mjs"
import { createRandom } from "./deck.mjs"
import { tableOf } from "./chronicle.mjs"

const FIRST_YEAR = 2026, LAST_YEAR = 2099
const WEEKDAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"]
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
const ENGLISH_WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
const ENGLISH_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

// ---- Calendar ----

const two = number => String(number).padStart(2, "0")
const keyOf = (year, month, day) => year + "-" + two(month) + "-" + two(day)
const isLeap = year => year % 4 === 0 && year % 100 !== 0 || year % 400 === 0
const daysIn = (year, month) => month === 2 ? isLeap(year) ? 29 : 28 : [4, 6, 9, 11].indexOf(month) >= 0 ? 30 : 31

// Id of the day in local time. If the clock is wrong, it may not be a valid day, see isDay.
export function dayKey(date) { return keyOf(date.getFullYear(), date.getMonth() + 1, date.getDate()) }

function partsOf(key) {
    const found = typeof key === "string" ? /^(\d{4})-(\d\d)-(\d\d)$/.exec(key) : null
    return found ? { year: Number(found[1]), month: Number(found[2]), day: Number(found[3]) } : null
}

// whether the day exists and lies between 2026 and 2099
export function isDay(key) {
    const date = partsOf(key)
    return date !== null && date.year >= FIRST_YEAR && date.year <= LAST_YEAR && date.month >= 1 && date.month <= 12 && date.day >= 1 && date.day <= daysIn(date.year, date.month)
}

// days since 1 January 2026, a Thursday
function numberOf(date) {
    let count = date.day - 1
    for (let year = FIRST_YEAR; year < date.year; year++) count += isLeap(year) ? 366 : 365
    for (let month = 1; month < date.month; month++) count += daysIn(date.year, month)
    return count
}

// 0 is Monday, 6 Sunday
export function weekdayOf(key) { return (numberOf(partsOf(key)) + 3) % 7 }

// "Monday, 28 December 2026"
export function dayTitle(key, english = false, showYear = true) {
    if (!isDay(key)) return ""
    const date = partsOf(key)
    const weekday = (english ? ENGLISH_WEEKDAYS : WEEKDAYS)[weekdayOf(key)]
    const month = (english ? ENGLISH_MONTHS : MONTHS)[date.month - 1]
    return weekday + ", " + date.day + (english ? " " : ". ") + month + (showYear ? " " + date.year : "")
}

// all days of the month that key belongs to: [{ key, day, weekday }], weekday 0 is Monday
export function monthOf(key) {
    if (!isDay(key)) return []
    const date = partsOf(key), days = []
    for (let day = 1; day <= daysIn(date.year, date.month); day++) {
        const own = keyOf(date.year, date.month, day)
        days.push({ key: own, day: day, weekday: weekdayOf(own) })
    }
    return days
}

// "December 2026"
export function monthTitle(key, english = false) {
    if (!isDay(key)) return ""
    const date = partsOf(key)
    return (english ? ENGLISH_MONTHS : MONTHS)[date.month - 1] + " " + date.year
}

// first day of the month before (by -1) or after (by 1), null outside the limits
export function monthBeside(key, by) {
    if (!isDay(key)) return null
    const date = partsOf(key), at = date.year * 12 + date.month - 1 + by, other = keyOf(Math.floor(at / 12), at % 12 + 1, 1)
    return isDay(other) ? other : null
}

// ---- Game ----

// From a leisurely Monday to a demanding Sunday. rivals: levels of the opponents
const WEEK = [
    { length: "kurz", rivals: ["lehrling"] },
    { length: "kurz", rivals: ["geselle"], events: true },
    { length: "kurz", rivals: ["geselle", "geselle"], events: true, works: true },
    { length: "mittel", rivals: ["geselle", "meister"], events: true, works: true },
    { length: "kurz", rivals: ["meister", "meister"], events: true, works: true, gifts: true },
    { length: "mittel", rivals: ["meister", "meister"], events: true, works: true, gifts: true },
    { length: "mittel", rivals: ["fuerst", "meister"], events: true, works: true, gifts: true }
]

// Goes through all ids once per round, never the same one twice in a row. Only the front is swapped, so the end of every round stays as drawn.
function drawn(ids, salt, round, at) {
    const order = number => createRandom(number * 7919 + salt).shuffle(ids), row = order(round), last = order(round - 1)[ids.length - 1]
    if (row[0] === last) { row[0] = row[1]; row[1] = last }
    return row[at]
}

// Input for newGame: { setup, players, seed } or null. person: { name, coat, character }
// On days with gifts the human also plays a given character, otherwise the map would not be the same for everyone.
export function dayGame(key, person) {
    if (!isDay(key)) return null
    const number = numberOf(partsOf(key)), weekday = weekdayOf(key), plan = WEEK[weekday], random = createRandom(number * 104729 + 11)
    const all = CHARACTERS.map(character => character.id), first = drawn(all, 29, Math.floor(number / all.length) + 1, number % all.length)
    const figures = [first].concat(random.shuffle(all.filter(id => id !== first))), wish = Object.assign({}, person)
    if (plan.gifts) wish.character = figures[plan.rivals.length]
    return {
        setup: {
            scenario: drawn(SCENARIOS.map(scenario => scenario.id), 17, Math.floor((number + 3) / 7) + 1, weekday), length: plan.length,
            events: !!plan.events, works: !!plan.works, gifts: !!plan.gifts, chapter: null, day: key
        },
        players: tableOf(wish, plan.rivals.map((level, at) => ({ character: figures[at], level: level }))),
        seed: Math.floor(random.next() * 4294967296)
    }
}

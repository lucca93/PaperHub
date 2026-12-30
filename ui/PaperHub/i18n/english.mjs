import { messages as hub } from './hub.mjs'
import { messages as games } from './games.mjs'
import { messages as gameContent } from './game-content.mjs'
import { patterns } from './patterns.mjs'
import { patterns as gamePatterns } from './game-patterns.mjs'

const has = (catalog, key) => Object.prototype.hasOwnProperty.call(catalog, key)
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Match typography added by views and older saves without changing the captured values.
const normalise = text => text.replace(/[\u00a0\u202f]/g, ' ').replace(/\u2011/g, '-')
const resource = /^(?:(\d[\d’]*) )?(Holz|Stein|Nahrung|Gold|Schrott|Stahl|Stoff|Leder|Chemie|Elektronik|Feinteile|Energiekern|Energiekerne|Energiezellen|Marke|Marken)$/
const playerSlots = {
    'Aufstellung, %1 am Zug': ['%1'],
    'Bereit zum Gefecht, %1 am Zug': ['%1'],
    'Displayreinigung, %1 am Zug': ['%1'],
    'Runde %1 von %2, %3 am Zug': ['%3'],
    'Runde %1 von %2, %3 am Zug, %4': ['%3'],
    'Runde %1 von %2, %3 am Zug, %4, 1 weitere Partie': ['%3'],
    'Runde %1 von %2, %3 am Zug, %4, %5 weitere Partien': ['%3'],
    'Runde %1, %2 am Zug': ['%2'],
    'Zug %1, %2 am Zug': ['%2'],
    '%1 Schuss, %2 am Zug': ['%2'],
    '%1 Schüsse, %2 am Zug': ['%2'],
    'Noch kein Schuss, %1 am Zug': ['%1'],
    '%1 gegen %2, %3 gewinnt nach %4 Schüssen': ['%1', '%2', '%3'],
    'Partie %1 / %2, Zug %3, %4 am Zug': ['%4'],
    '%1     ·     Partien  %2': ['%1'],
    '%1 · Stimmst du zu?': ['%1'],
    '%1, Stufe %2': ['%1'],
    'Letzte Partie: %1 gewinnt mit %2 Punkten': ['%1'],
    'Letzte Partie: %1 und %2 gewinnen mit %3 Punkten': ['%1', '%2'],
    'Letzte Partie: %1, %2 und %3 gewinnen mit %4 Punkten': ['%1', '%2', '%3'],
    '%1 legt «%2» und baut %3: %4.': ['%1'],
    '%1 legt «%2»: %3.': ['%1'],
    '%1 baut %2: %3.': ['%1']
}
const cache = new Map()
const cacheLimit = 1024
let templates

function buildTemplates() {
    const catalog = Object.assign({}, gamePatterns, patterns)
    return Object.keys(catalog).map((source, index) => {
        const parts = normalise(source).split(/(%[1-9][0-9]*)/g)
        const literals = parts.filter((part, i) => i % 2 === 0)
        return {
            parts,
            prefix: parts[0],
            suffix: parts[parts.length - 1],
            marker: literals.reduce((longest, part) => part.length > longest.length ? part : longest, ''),
            length: literals.join('').length,
            players: playerSlots[source] || [],
            route: source.startsWith('Die ') && source.includes('route %1 über '),
            text: catalog[source],
            index,
            regex: null
        }
    }).sort((a, b) => b.length - a.length || a.index - b.index)
}

function lookup(text) {
    if (has(hub, text)) return hub[text]
    if (has(games, text)) return games[text]
    if (has(gameContent, text)) return gameContent[text]
    return text
}

function listText(text, named = false) {
    // Restrict free-standing lists to resources. Only specific labels pass lists of named items.
    const parts = normalise(text).split(/(, | und | oder )/)
    const values = parts.filter((_, i) => i % 2 === 0).map(part => {
        const amount = resource.exec(part)
        if (amount)
            return amount[1] ? amount[1] + ' ' + lookup(amount[2]).toLowerCase() : lookup(amount[2])
        if (!named) return null
        const quoted = /^«([^«»]+)»$/.exec(part)
        const item = /^(\d[\d’]* × )(.+)$/.exec(part)
        if (item) return item[1] + lookup(item[2])
        const label = lookup(quoted ? quoted[1] : part)
        return quoted ? '“' + label + '”' : label
    })
    if (values.some(value => value === null)) return null
    return parts.map((part, i) => i % 2 === 0 ? values[i / 2] : part === ' und ' ? ' and ' : part === ' oder ' ? ' or ' : part).join('')
}

export function playerName(name) {
    return /^(?:Person [1-4]|Spieler [12])$/.test(name) ? 'Player ' + name.slice(-1) : name
}

export function format(source, values, english) {
    const template = !english ? source : has(patterns, source) ? patterns[source]
        : has(gamePatterns, source) ? gamePatterns[source] : lookup(source)
    return template.replace(/%([1-9][0-9]*)/g, (slot, number) => values[number - 1] ?? slot)
}

function localized(text, depth) {
    const exact = lookup(text)
    if (exact !== text || !depth || !/[A-Za-zÄÖÜäöü]/.test(text)) return exact
    const plain = normalise(text)
    if (plain !== text) {
        const translated = lookup(plain)
        if (translated !== plain) return translated
    }
    if (plain.endsWith('.')) {
        const sentence = plain.slice(0, -1)
        const translated = lookup(sentence)
        if (translated !== sentence) return translated + '.'
    }
    if (/^\d[\d’]* von \d[\d’]*$/.test(plain))
        return plain.replace(' von ', ' of ')
    if (/^\d+(?:, \d+)* oder \d+$/.test(plain))
        return plain.replace(' oder ', ' or ')
    const resources = listText(plain)
    if (resources !== null) return resources

    const trimmed = text.trim()
    if (trimmed !== text) {
        const inner = localized(trimmed, depth - 1)
        return inner === trimmed ? text : text.replace(trimmed, () => inner)
    }

    if (!templates) templates = buildTemplates()
    for (const template of templates) {
        if (template.prefix && !plain.startsWith(template.prefix)) continue
        if (template.suffix && !plain.endsWith(template.suffix)) continue
        if (!plain.includes(template.marker)) continue
        if (!template.regex)
            template.regex = new RegExp('^' + template.parts.map((part, i) =>
                i % 2 ? '([\\s\\S]+?)' : escape(part)).join('') + '$')
        const matched = template.regex.exec(plain)
        if (!matched) continue
        const args = {}
        let from = template.prefix.length
        for (let i = 1; i < matched.length; i++) {
            const to = from + matched[i].length
            args[template.parts[2 * i - 1]] = text.slice(from, to)
            from = to + template.parts[2 * i].length
        }
        return template.text.replace(/%[1-9][0-9]*/g, slot => {
            const value = args[slot]
            if (template.players.includes(slot)) return playerName(value)
            if (template.route && slot === '%1')
                return value.split('–').map(place => localized(place, depth - 1)).join('–')
            if (slot === '%1' && ['Bauplan: ', 'Bereit: ', 'Fast geschafft: ', 'Je Tag jetzt: '].includes(template.prefix))
                return listText(value, true)
            return localized(value, depth - 1)
        })
    }

    // Many views join independent labels, paragraphs or bullet points.
    const sections = text.split(/( *[·•] *|\r?\n| +\/ +)/g)
    if (sections.length > 1)
        return sections.map((part, i) =>
            i % 2 ? part : localized(part, depth - 1)).join('')

    const sentences = text.split(/([.!?]+[»”"]* +)/g)
    if (sentences.length > 1) {
        let result = ''
        for (let i = 0; i < sentences.length; i += 2)
            result += localized(sentences[i] + (sentences[i + 1] || ''), depth - 1)
        return result
    }
    return text
}

export function translate(text) {
    if (cache.has(text)) return cache.get(text)
    const result = localized(text, 4)
    if (cache.size >= cacheLimit) cache.delete(cache.keys().next().value)
    cache.set(text, result)
    return result
}

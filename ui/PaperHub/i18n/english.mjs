import { messages as hub } from './hub.mjs'
import { messages as games } from './games.mjs'
import { messages as gameContent } from './game-content.mjs'
import { patterns } from './patterns.mjs'
import { patterns as gamePatterns } from './game-patterns.mjs'

const has = (catalog, key) => Object.prototype.hasOwnProperty.call(catalog, key)
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const playerSlots = {
    'Aufstellung, %1 am Zug': '%1',
    'Bereit zum Gefecht, %1 am Zug': '%1',
    'Displayreinigung, %1 am Zug': '%1',
    'Runde %1 von %2, %3 am Zug': '%3',
    'Runde %1, %2 am Zug': '%2',
    'Zug %1, %2 am Zug': '%2'
}
const cache = new Map()
const cacheLimit = 1024
let templates

function buildTemplates() {
    const catalog = Object.assign({}, gamePatterns, patterns)
    return Object.keys(catalog).map((source, index) => {
        const parts = source.split(/(%[1-9][0-9]*)/g)
        const literals = parts.filter((part, i) => i % 2 === 0)
        return {
            parts,
            prefix: parts[0],
            suffix: parts[parts.length - 1],
            marker: literals.reduce((longest, part) => part.length > longest.length ? part : longest, ''),
            length: literals.join('').length,
            player: playerSlots[source],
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

export function playerName(name) {
    return /^Person [1-4]$/.test(name) ? 'Player ' + name.slice(-1) : name
}

function localized(text, depth) {
    const exact = lookup(text)
    if (exact !== text || !depth || !/[A-Za-zÄÖÜäöü]/.test(text)) return exact

    const trimmed = text.trim()
    if (trimmed !== text) {
        const inner = localized(trimmed, depth - 1)
        return inner === trimmed ? text : text.replace(trimmed, () => inner)
    }

    if (!templates) templates = buildTemplates()
    for (const template of templates) {
        if (template.prefix && !text.startsWith(template.prefix)) continue
        if (template.suffix && !text.endsWith(template.suffix)) continue
        if (!text.includes(template.marker)) continue
        if (!template.regex)
            template.regex = new RegExp('^' + template.parts.map((part, i) =>
                i % 2 ? '([\\s\\S]+?)' : escape(part)).join('') + '$')
        const matched = template.regex.exec(text)
        if (!matched) continue
        const args = {}
        for (let i = 1; i < matched.length; i++)
            args[template.parts[2 * i - 1]] = matched[i]
        return template.text.replace(/%[1-9][0-9]*/g, slot =>
            slot === template.player ? playerName(args[slot]) : localized(args[slot], depth - 1))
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

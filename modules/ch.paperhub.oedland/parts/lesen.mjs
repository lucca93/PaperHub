// Splits long narratives into pages that can be read without scrolling.

// Lines that a paragraph needs roughly. perLine: characters per line, estimated cautiously
const rowsOf = (text, perLine) => Math.max(1, Math.ceil(text.length / perLine))
// a paragraph that is too long is split at sentence ends
function pieces(text, perLine, rows) {
    if (rowsOf(text, perLine) <= rows) return [text]
    const out = []
    let rest = ""
    for (const part of text.split(/([.?…:][»”]?\s)/)) {
        if (rest !== "" && rowsOf(rest + part, perLine) > rows && !/^[.?…:]/.test(part)) { out.push(rest.trim()); rest = "" }
        rest += part
    }
    if (rest.trim() !== "") out.push(rest.trim())
    return out
}
// Paragraphs → [[paragraph, …], …]. rows: lines per page, every paragraph costs half a line of spacing
export function leaves(paragraphs, perLine, rows) {
    const out = [[]]
    let used = 0
    for (const paragraph of paragraphs) for (const text of pieces(paragraph, perLine, rows)) {
        const cost = rowsOf(text, perLine) + 0.5
        if (used + cost > rows + 0.5 && out[out.length - 1].length) { out.push([]); used = 0 }
        out[out.length - 1].push(text)
        used += cost
    }
    return out
}
export const joined = paragraphs => paragraphs.join("\n\n")

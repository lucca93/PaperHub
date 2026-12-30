// Design of WASTELAND in one place: colours, type roles, image paths. Dimensions in display pixels.
// Guiding image: the service book of Post 9. Old paper, sheet metal, stencil lettering, stamps.

export const C = {
    ink: "#1C1815",         // text, outlines
    soft: "#574A3D",        // secondary text, easy to read on paper
    page: "#EFE5CB",        // page
    card: "#F8F2E0",        // slips, cards
    dim: "#DCCFAC",         // resting surfaces, tabs
    line: "#8D7C5E",        // fine lines, disabled buttons
    steel: "#31434D",       // sheet metal, active tabs, header
    rust: "#A8431C",        // main button
    ochre: "#C98A1E",       // selection, marks
    good: "#386420",        // better (always with ▲ or a tick)
    bad: "#A3231A",         // worse, danger (always with ▼ or a warning sign)
    tone: "#1C6E6C",        // the tone: everything alien, technology of the past age
    rad: "#7D8B12"          // radiation
}

// size, weight, width of the variable font. caps: stencil lettering in capitals
export const TYPE = {
    title: { family: "Noto Sans", size: 60, weight: 800, wdth: 65, caps: true, track: 3 },
    head: { family: "Noto Sans", size: 42, weight: 800, wdth: 68, caps: true, track: 1.5 },
    label: { family: "Noto Sans", size: 28, weight: 750, wdth: 74, caps: true, track: 1.5 },
    body: { family: "Noto Sans", size: 34, weight: 450, wdth: 90 },
    strong: { family: "Noto Sans", size: 34, weight: 750, wdth: 84 },
    small: { family: "Noto Sans", size: 28, weight: 500, wdth: 88 },
    story: { family: "EB Garamond", size: 44, weight: 500 },
    quote: { family: "EB Garamond", size: 40, weight: 500, italic: true },
    num: { family: "Noto Sans Mono", size: 34, weight: 650 },
    big: { family: "Noto Sans", size: 84, weight: 800, wdth: 66 },
    logo: { family: "Noto Sans", size: 340, weight: 800, wdth: 66, track: 22 }
}
const typeOf = role => TYPE[role] || TYPE.body
export const sizeOf = role => typeOf(role).size
export const lineOf = role => role === "story" || role === "quote" ? 1.02 : role === "body" ? 1.04 : 1
// Finished font per role and size, remembered: a page has up to two hundred texts.
// The true weight is in the wght axis. From weight 700, Qt additionally emboldens the font artificially on the tablet and smears it, hence at most 600
const fonts = {}
export function font(role, size) {
    const key = role + size, one = typeOf(role)
    if (!fonts[key]) fonts[key] = Qt.font({
        family: one.family, pixelSize: size, weight: Math.min(600, one.weight), italic: one.italic === true, capitalization: one.caps === true ? 1 : 0, letterSpacing: one.track || 0,
        variableAxes: one.wdth ? { wght: one.weight, wdth: one.wdth } : { wght: one.weight }
    })
    return fonts[key]
}

export const M = { margin: 48, gap: 20, touch: 116, small: 96, head: 120, foot: 150 }

// Rarity 0–5. Symbol and word always stand next to the colour.
export const RARITY = [
    { name: "Gewöhnlich", colour: "#6F6A60", tint: "#E6DFCD" }, { name: "Ungewöhnlich", colour: "#3F7A2A", tint: "#DCE6C6" }, { name: "Selten", colour: "#1F5FA3", tint: "#D2E0EA" },
    { name: "Episch", colour: "#6F2F98", tint: "#E3D5EA" }, { name: "Legendär", colour: "#C4600A", tint: "#F6DDB8" }, { name: "Einzigartig", colour: "#A81C16", tint: "#F3D0C2" }
]
// views name the rarity as an entry from RARITIES or as a number
export const rank = view => typeof view.rarity === "object" ? view.rarity.id : view.rarity
// designation of a value for narrow columns
const BRIEF = [["Aktionspunkte", "AP"], ["Aktionspunkt", "AP"], ["Chance auf freies Nachladen", "Freies Nachladen"], ["Schaden im Nahkampf", "Nahkampfschaden"], ["Schaden mit Schrotflinten", "Flintenschaden"], ["Schaden mit automatischen Waffen", "Automatikschaden"], ["Schaden mit Energiewaffen", "Energieschaden"],
    ["Schaden mit improvisierten Waffen", "Schaden, improvisiert"], ["Schaden mit experimentellen Waffen", "Experimentalschaden"], ["Schaden mit Sprengkörpern", "Sprengschaden"], ["Mehr Rohstoffe beim Zerlegen", "Mehr beim Zerlegen"],
    ["Lebenspunkte insgesamt", "Leben insgesamt"], ["Präzision auf 1–2 Felder", "Präzision ganz nah"], ["Freie Schritte je Runde", "Freie Schritte"], ["Freier Schritt je Runde", "Freier Schritt"], ["in der ersten Runde", "in Runde 1"]]
// number, unit and the noun after it stay together when wrapping
export const tie = text => text.replace(/(\d) (%|kg|AP|×)/g, "$1\u00a0$2").replace(/× (\S)/g, "×\u00a0$1").replace(/([Ss]tufe) (\d)/g, "$1\u00a0$2").replace(/(\d) von (?=\d)/g, "$1\u00a0von\u00a0").replace(/(\d(?:\u00a0(?:%|kg|AP))?) (?=[A-ZÄÖÜ])/g, "$1\u00a0")
export const brief = text => { for (const pair of BRIEF) text = text.replace(pair[0], pair[1]); return tie(text) }
// A summary may combine a base value with several signed modifiers. Preserve decimal commas.
export const modifiers = (text, translate) => text.split(/, (?=[+−±-]\d)/).map(translate).join(", ")
// shorten a list of values to as many lines as there is room for: whole values are dropped at the end. letters: characters per line, estimated
export function fit(text, letters, lines) {
    const parts = text.split(", ")
    let line = 1, used = 0, n = 0
    for (; n < parts.length; n++) {
        const need = parts[n].length + (n < parts.length - 1 ? 1 : 0)
        if (used && used + 1 + need > letters) { line++; used = need } else used += (used ? 1 : 0) + need
        if (n && line > lines && /^[+−\d]/.test(parts[n])) break
    }
    return parts.slice(0, n).join(", ")
}
// Distribute values, traits and the story (tale) over sheets that fit into tall. Traits need several lines depending on length, estimated with a reserve.
// special: for special items, effect and story come before the numbers
export function leaves(lines, traits, tall, line, width, tale, special) {
    const rows = (text, wide) => Math.ceil(text.length / Math.max(20, Math.floor(width / wide))), need = one => rows(one.name + ": " + one.text, 15) * 40 + 6, told = tale ? rows(tale, 14) * 44 + 12 : 0
    if (lines.length * line + traits.reduce((sum, one) => sum + need(one), traits.length ? 8 : 0) + told <= tall) return [{ lines, traits, tale: tale || "" }]
    const pages = [{ lines: [], traits: [], tale: "" }]
    let left = tall - 52, empty = true
    const put = (high, to) => {
        if (left < high && !empty) { pages.push({ lines: [], traits: [], tale: "" }); left = tall - 52 }
        to(pages[pages.length - 1])
        left -= high
        empty = false
    }
    const numbers = () => { for (const one of lines) put(line, page => page.lines.push(one)) }
    if (!special) numbers()
    for (const one of traits) put(need(one), page => page.traits.push(one))
    if (tale) put(told, page => { page.tale = tale })
    if (special) numbers()
    return pages
}
// messages one after another, each a full sentence
export const sentences = texts => texts.map(text => /[.?…]»?$/.test(text) ? text : text + ".").join(" ")
// shorten text at the last sentence end that fits into most characters
export function excerpt(text, most) {
    if (text.length <= most) return text
    const cut = text.slice(0, most)
    const end = cut.match(/^.*[.?…][»”]? /)
    const out = end ? end[0].trim() : cut.slice(0, cut.lastIndexOf(" ")) + " …"
    if (out.lastIndexOf("«") > out.lastIndexOf("»")) return out + "»"
    if (out.lastIndexOf("“") > out.lastIndexOf("”")) return out + "”"
    return out
}
// Main.qml reports at start what happens on turning pages: clean the display, briefly lock input
let leafed = null
export const leafWith = run => { leafed = run }
export const leaf = () => { if (leafed) leafed() }
export const FACTIONS = { gilde: "#A8700F", ziegel: "#A8431C", lampe: "#1C6E6C", wacht: "#46555D" }

// Main.qml reports the full address of the images at start. With a relative one, Qt reloads every image every time instead of taking it from
// the cache: a symbol then costs seven times as much. Until then the path starting from parts/ and screens/ applies (same depth).
let ART = "../art/"
export const artFrom = address => { ART = String(address) }
export const art = path => ART + path
// image for a view from itemView or listView: weapons in landscape format, everything else as an icon image
export const thing = view => view && view.art ? art(view.art) : ""
// the same for large areas: modules as they sit on the weapon
export const big = view => view && view.k === "m" ? art("module/" + view.base + ".png") : thing(view)
export const sign = (name, light) => art("zeichen/" + name + (light ? "-hell" : "") + ".png")
export const face = (id, small) => art("gesichter/" + id + (small ? "-k" : "") + ".png")

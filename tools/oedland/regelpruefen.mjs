// Checks rule files of WASTELAND: forbidden language features and characters, then loading in Qt (V4), not only in Node.
//   node tools/oedland/regelpruefen.mjs                       all files under rules/
//   node tools/oedland/regelpruefen.mjs rules/kampf.mjs …     only these (paths from the module folder)
//   node tools/oedland/regelpruefen.mjs --lauf probe.mjs      runs run() from probe.mjs in Qt and shows the returned text
// Without $env:PAPERHUB_TC the Qt part is skipped, and this is stated.
import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), "../.."), MODUL = join(WURZEL, "modules/ch.paperhub.oedland")
const alle = ordner => readdirSync(ordner, { withFileTypes: true }).flatMap(e => e.isDirectory() ? alle(join(ordner, e.name)) : e.name.endsWith(".mjs") ? [join(ordner, e.name)] : [])

// Patterns against the code without comments. Strings remain, so that texts are checked too.
const VERBOTEN = [
    [/\{\s*\.\.\.|,\s*\.\.\.\w+\s*\}/, "object spread or object rest"], [/\?\?=|\|\|=|&&=/, "logical assignment"], [/catch\s*\{/, "catch without variable"],
    [/\basync\b|\bawait\b/, "async/await"], [/\b\d+n\b|\bBigInt\b/, "BigInt"], [/\.(at|flat|flatMap|findLast|findLastIndex|replaceAll|trimEnd|trimStart|matchAll|toSorted|toReversed)\(/, "method missing in Qt"],
    [/\bObject\.(fromEntries|hasOwn|groupBy)\b|\bstructuredClone\b|\bsetTimeout\b|\bsetInterval\b|\bIntl\b/, "function missing in Qt"], [/\bWeak(Map|Set|Ref)\b/, "makes Qt 6.10.3 crash during cleanup"], [/\(\?<|\\p\{/, "regular expression does not work in Qt"],
    [/\bMath\.random\b|\bDate\b|\bperformance\b/, "clock or external randomness in rules"], [/\bconsole\b|\bprint\(|\bqsTr\b|XMLHttpRequest/, "output or network"], [/^\s*(static\s+)?#?\w+\s*=\s*[^=].*;?\s*$(?=[\s\S]*^\s*constructor)/m, "class field (please check)"],
    [/ß/, "ß instead of ss"], [/\b(TODO|FIXME|Platzhalter|lorem)\b/i, "placeholder"]
]
const ohneKommentar = t => t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/(^|[\s;{}(,])\/\/[^\n]*/g, "$1")
// Exclamation marks in German texts: a letter or punctuation mark before, then whitespace or the end of the string
const RUF = /"[^"\n]*[A-Za-zäöüÄÖÜ»]!(\s[^"\n]*)?"/

const args = process.argv.slice(2), lauf = args.indexOf("--lauf"), probe = lauf >= 0 ? resolve(args[lauf + 1]) : null
const namen = args.filter((a, i) => i !== lauf && (lauf < 0 || i !== lauf + 1))
const dateien = namen.length ? namen.map(n => existsSync(n) ? resolve(n) : join(MODUL, n)) : probe ? [] : alle(join(MODUL, "rules"))
let fehler = 0
for (const datei of dateien) {
    const code = ohneKommentar(readFileSync(datei, "utf8"))
    code.split("\n").forEach((zeile, i) => {
        for (const [muster, was] of VERBOTEN) if (!muster.multiline && muster.test(zeile)) { fehler++; console.log(`${relative(MODUL, datei)}:${i + 1} ${was}: ${zeile.trim().slice(0, 110)}`) }
        if (RUF.test(zeile)) { fehler++; console.log(`${relative(MODUL, datei)}:${i + 1} exclamation mark: ${zeile.trim().slice(0, 110)}`) }
    })
}
if (dateien.length) console.log(`${dateien.length} files read, ${fehler} findings`)

const bin = process.env.PAPERHUB_TC ? join(process.env.PAPERHUB_TC, "qt-win/6.10.3/llvm-mingw_64/bin") : ""
if (!bin || !existsSync(join(bin, "qml.exe"))) console.log("Qt NOT checked: PAPERHUB_TC is missing")
else {
    const ordner = mkdtempSync(join(tmpdir(), "oedland-qt-"))
    const url = p => pathToFileURL(p).href
    const importe = (probe ? [probe] : dateien).map((d, i) => `import "${url(d)}" as M${i}`).join("\n")
    const rumpf = probe ? `melde("RESULT " + M0.run())` : `melde("LOADED " + [${dateien.map((d, i) => `Object.keys(M${i}).length`).join(",")}].length)`
    writeFileSync(join(ordner, "p.qml"), `import QtQuick\n${importe}\nItem { function melde(t) { console.log(t) } Component.onCompleted: { try { ${rumpf} } catch (e) { melde("ERROR " + e + "\\n" + e.stack) } Qt.exit(0) } }\n`)
    const r = spawnSync(join(bin, "qml.exe"), [join(ordner, "p.qml")], { encoding: "utf8", timeout: 90000, maxBuffer: 1 << 26, env: Object.assign({}, process.env, { PATH: bin + ";" + process.env.PATH, QT_QPA_PLATFORM: "offscreen", QT_QUICK_BACKEND: "software", QT_FORCE_STDERR_LOGGING: "1", QML_DISABLE_DISK_CACHE: "1", QT_QPA_FONTDIR: join(WURZEL, "tests/fonts") }) })
    rmSync(ordner, { recursive: true, force: true })
    const aus = (r.stdout + r.stderr).split(/\r?\n/).map(z => z.replace(/^qml: /, "")).join("\n").trim(), gut = aus.includes(probe ? "RESULT " : "LOADED ")
    if (!gut) fehler++
    // This warning counts as an error in the UI tests: a const variable or arrow function appears in the file only below its first use
    const frueh = [...new Set(aus.split("\n").filter(z => z.includes("before its declaration")).map(z => z.replace(/^.*ch\.paperhub\.oedland\//, "")))]
    for (const z of frueh) { fehler++; console.log(z) }
    if (frueh.length) console.log("^ Move the declaration above its use in the file (or use function instead of const)")
    console.log(gut && !probe ? `Qt loads all ${dateien.length} files` : aus || "Qt: no response (time limit)")
}
process.exitCode = fehler ? 1 : 0

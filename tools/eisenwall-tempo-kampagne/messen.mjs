// Measures loading and painting of the campaign vehicles in Qt on the PC and compares two versions pixel by pixel.
//   node tools/eisenwall-tempo-kampagne/messen.mjs laden|malen|speicher|dauerlauf [ordner=…] [typen=hirsch,korvin]
//   node tools/eisenwall-tempo-kampagne/messen.mjs vergleich alt=<folder> [ordner=…] [typen=…] [massstab=0.5,1.7]
// ordner is a parts/campaign folder, without it the module's own. Needs qml.exe on the search path.
// The times vary with the load on the machine, so the smallest value always counts.
// On the PC every opened file costs about 30 ms regardless of its size (antivirus). Not measured on the tablet.
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { constants, setPriority, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..', '..')
const what = process.argv[2] || 'malen'
const given = {}
for (const word of process.argv.slice(3)) given[word.slice(0, word.indexOf('='))] = word.slice(word.indexOf('=') + 1)
const parts = given.ordner || join(root, 'modules', 'ch.paperhub.panzerschlacht', 'parts', 'campaign')
const file = { laden: 'Laden.qml', speicher: 'Laden.qml', malen: 'Malen.qml', dauerlauf: 'Dauerlauf.qml', vergleich: 'Vergleich.qml' }[what]
if (!file || (what === 'vergleich' && !given.alt)) throw new Error('Usage: see the header of the file')

const dir = mkdtempSync(join(tmpdir(), 'tempo-'))
const url = folder => pathToFileURL(resolve(folder)).href
const values = { '@PARTS@': url(parts), '@OLD@': url(given.alt || parts), '@TYPES@': JSON.stringify((given.typen || 'hirsch,kranich,korvin').split(',')), '@UNITS@': '[' + (given.massstab || '0.5,1.7') + ']', '@WAIT@': what === 'speicher' ? '6000' : '1' }
for (const name of new Set([file, 'Zugriff.qml'])) writeFileSync(join(dir, name), readFileSync(join(here, name), 'utf8').replace(/@\w+@/g, key => values[key]))

function start() {
    const run = spawn('qml.exe', ['-I', join(root, 'ui'), '-I', join(root, 'tests', 'mock'), join(dir, file)], { stdio: ['ignore', 'inherit', 'inherit'], timeout: 110000 })
    try { setPriority(run.pid, constants.priority.PRIORITY_ABOVE_NORMAL) } catch (gone) { }
    return { pid: run.pid, end: new Promise(done => run.on('exit', done)) }
}
function memory(pid) {
    const ask = spawnSync('powershell', ['-NoProfile', '-Command', `$p = Get-Process -Id ${pid}; '{0:n1} MB in use, peak {1:n1} MB' -f ($p.PrivateMemorySize64 / 1MB), ($p.PeakPagedMemorySize64 / 1MB)`], { encoding: 'utf8' })
    return ask.stdout.trim()
}
try {
    if (what === 'speicher' || what === 'dauerlauf') {
        const run = start()
        let running = true
        run.end.then(() => { running = false })
        while (running) {
            await new Promise(done => setTimeout(done, 2000))
            if (running) console.log(memory(run.pid))
        }
    } else for (let i = 0; i < (what === 'laden' ? 4 : 1); ++i) await start().end
} finally { rmSync(dir, { recursive: true, force: true }) }

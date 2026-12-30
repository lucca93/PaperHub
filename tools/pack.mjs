// Builds the installation package:  node tools/pack.mjs <folder with paperhub> <target folder>
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { listFiles, moduleFiles, sha256, writeTarGz } from './tar.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const [, , build, target] = process.argv
if (!target) {
    console.error('Usage: node tools/pack.mjs <build folder> <target folder>')
    process.exit(1)
}
mkdirSync(target, { recursive: true })
const now = Math.floor(Date.now() / 1000)
const version = /project\(PaperHubGames VERSION ([\d.]+)/.exec(readFileSync(join(root, 'CMakeLists.txt'), 'utf8'))[1]
const program = readFileSync(join(build, 'paperhub'))
const portablePath = path => path.replaceAll('\\', '/').toLowerCase()
const binaryText = portablePath(program.toString('latin1'))
const localPaths = [root, resolve(build), process.env.PAPERHUB_TC].filter(Boolean).map(portablePath)
if (localPaths.some(path => binaryText.includes(path + '/'))
    || /(?:[a-z]:\/users\/[^/\0]+\/|\/(?:users|home)\/(?!root\/)[a-z0-9._-]+\/)/.test(binaryText)) {
    throw new Error('The tablet program contains a local build path. Please rebuild from the current source code.')
}

// Scripts must have pure LF line endings on the tablet.
const script = name => Buffer.from(readFileSync(join(root, 'device', name), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'))
const addSums = (files, prefix) => {
    const lines = [...files].filter(([n]) => n.startsWith(prefix)).map(([n, f]) => `${sha256(f.data)}  ${n.slice(prefix.length)}`)
    files.set(prefix + 'SHA256SUMS', { data: Buffer.from(lines.join('\n') + '\n') })
}

const files = new Map([
    ['version/VERSION', { data: Buffer.from(version + '\n') }],
    ['version/paperhub', { data: program, mode: 0o700 }],
    ['version/ph', { data: script('ph'), mode: 0o700 }],
    ['version/sitzung.sh', { data: script('sitzung.sh') }],
])
for (const name of listFiles(join(root, 'ui'))) files.set('version/ui/' + name, { data: readFileSync(join(root, 'ui', name)) })
addSums(files, 'version/')
files.set('installieren.sh', { data: script('installieren.sh') })
const license = join(root, 'LICENSE')
files.set('LICENSE', { data: readFileSync(license) })

const modules = join(root, 'modules')
for (const entry of readdirSync(modules, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || !entry.name.startsWith('ch.paperhub.')) continue
    const game = moduleFiles(join(modules, entry.name), license)
    if (game.manifest.id !== entry.name) throw new Error('Module ID and module folder do not match: ' + entry.name)
    const archive = `${game.manifest.id}-${game.manifest.version}.tgz`
    writeTarGz(join(target, archive), game.files, now)
    files.set('module/' + archive, { data: readFileSync(join(target, archive)) })
}
addSums(files, '')

const name = `PaperHub-Games-${version}`
const outer = new Map([...files].map(([n, f]) => [`${name}/${n}`, f]))
const archive = name + '.tgz'
const checksum = `${writeTarGz(join(target, archive), outer, now)}  ${archive}\n`
writeFileSync(join(target, archive + '.sha256'), checksum)
console.log(checksum.trimEnd())

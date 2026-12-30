// Packs a game module: node tools/pack-module.mjs <module folder> <target folder> [licence file]
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { moduleFiles, writeTarGz } from './tar.mjs'

const [, , folder, target, license] = process.argv
if (!target) {
    console.error('Usage: node tools/pack-module.mjs <module folder> <target folder> [license file]')
    process.exit(1)
}
mkdirSync(target, { recursive: true })
const { manifest, files } = moduleFiles(folder, license)
const name = `${manifest.id}-${manifest.version}.tgz`
const hash = writeTarGz(join(target, name), files, Math.floor(Date.now() / 1000))
console.log(`${hash}  ${name}`)

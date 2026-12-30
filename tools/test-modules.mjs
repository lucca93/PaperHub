// Creates the data directory for the interplay tests:  node tools/test-modules.mjs <target folder>
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { moduleFiles } from './tar.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const target = process.argv[2]
if (!target) { console.error('Usage: node tools/test-modules.mjs <target folder>'); process.exit(1) }
rmSync(target, { recursive: true, force: true })
const put = (name, data) => { mkdirSync(dirname(join(target, name)), { recursive: true }); writeFileSync(join(target, name), data) }
for (const folder of ['modules/ch.paperhub.nordlot'])
    for (const [name, { data }] of moduleFiles(join(root, folder)).files) put(name, data)
put('test.defekt/manifest.json', '{ "manifest": 1, "id": "test.defekt"')
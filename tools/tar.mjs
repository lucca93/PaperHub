// Small tar.gz writer without dependencies. Sets permissions explicitly because Windows
// has no execute permission.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

export const sha256 = data => createHash('sha256').update(data).digest('hex')

export function listFiles(folder, prefix = '') {
    return readdirSync(folder, { withFileTypes: true })
        .sort((a, b) => (a.name < b.name ? -1 : 1))
        .flatMap(entry => {
            const name = prefix + entry.name
            if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(entry.name)) throw new Error('Disallowed file name: ' + name)
            if (entry.isDirectory()) return listFiles(join(folder, entry.name), name + '/')
            if (!entry.isFile()) throw new Error('Not a regular file: ' + name)
            return [name]
        })
}

function header(name, size, mode, type, mtime) {
    if (Buffer.byteLength(name) > 100) throw new Error('Path too long: ' + name)
    const h = Buffer.alloc(512)
    const octal = (value, at, length) => h.write(value.toString(8).padStart(length - 1, '0') + '\0', at, 'latin1')
    h.write(name, 0)
    octal(mode, 100, 8)
    octal(0, 108, 8)
    octal(0, 116, 8)
    octal(size, 124, 12)
    octal(mtime, 136, 12)
    h.write('        ', 148)
    h.write(type, 156)
    h.write('ustar\0' + '00', 257)
    h.write('root', 265)
    h.write('root', 297)
    const sum = h.reduce((a, b) => a + b, 0)
    h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148)
    return h
}

// files: Map<path in the archive, { data: Buffer, mode?: number }>
export function writeTarGz(target, files, mtime) {
    const blocks = []
    const folders = new Set()
    for (const [name, { data, mode = 0o600 }] of files) {
        const parts = name.split('/')
        for (let i = 1; i < parts.length; i++) {
            const folder = parts.slice(0, i).join('/') + '/'
            if (folders.has(folder)) continue
            folders.add(folder)
            blocks.push(header(folder, 0, 0o700, '5', mtime))
        }
        blocks.push(header(name, data.length, mode, '0', mtime), data, Buffer.alloc((512 - data.length % 512) % 512))
    }
    blocks.push(Buffer.alloc(1024))
    const packed = gzipSync(Buffer.concat(blocks), { level: 9 })
    writeFileSync(target, packed)
    return sha256(packed)
}

// Reads a module folder and adds SHA256SUMS.
export function moduleFiles(folder, license) {
    const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'))
    if (typeof manifest.id !== 'string' || manifest.id.length > 64 || !/^[a-z0-9]+(\.[a-z0-9][a-z0-9-]*)+$/.test(manifest.id)) {
        throw new Error('Invalid module ID')
    }
    if (typeof manifest.version !== 'string' || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(manifest.version)) {
        throw new Error('Invalid module version')
    }
    const files = new Map()
    const sums = []
    const sources = new Map(listFiles(folder).filter(name => name !== 'SHA256SUMS').map(name => [name, join(folder, name)]))
    if (license && !sources.has('LICENSE')) sources.set('LICENSE', license)
    for (const [name, source] of sources) {
        const data = readFileSync(source)
        files.set(manifest.id + '/' + name, { data })
        sums.push(sha256(data) + '  ' + name)
    }
    files.set(manifest.id + '/SHA256SUMS', { data: Buffer.from(sums.join('\n') + '\n') })
    return { manifest, files }
}

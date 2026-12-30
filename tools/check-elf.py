"""Checks an ARM64 program against the libraries of the tablet.

    python -I tools/check-elf.py <program> <device folder>

Every required symbol must exist on the tablet in exactly the requested version.
This way an unsuitable build is noticed on the PC and not only when it starts on the device.
"""
import struct
import sys
from pathlib import Path


class Elf:
    def __init__(self, path):
        self.data = d = Path(path).read_bytes()
        if d[:6] != b'\x7fELF\x02\x01':
            raise SystemExit('%s is not a 64-bit ELF file' % path)
        self.type, self.machine = struct.unpack_from('<HH', d, 16)
        offset, = struct.unpack_from('<Q', d, 32)
        size, count = struct.unpack_from('<HH', d, 54)
        self.loads, self.dynamic, self.interpreter = [], {}, ''
        needed = []
        for i in range(count):
            kind, flags, off, vaddr, _, filesz = struct.unpack_from('<IIQQQQ', d, offset + i * size)
            if kind == 1:
                self.loads.append((vaddr, off, filesz))
            elif kind == 3:
                self.interpreter = d[off:off + filesz].rstrip(b'\0').decode()
            elif kind == 2:
                for at in range(off, off + filesz, 16):
                    tag, value = struct.unpack_from('<QQ', d, at)
                    if tag == 1:
                        needed.append(value)
                    else:
                        self.dynamic[tag] = value
        self.strings = self.file(self.dynamic[5])
        self.needed = [self.text(n) for n in needed]
        self.runpath = [self.text(self.dynamic[t]) for t in (15, 29) if t in self.dynamic]
        self.read_versions()
        self.read_symbols()

    def file(self, address):
        for vaddr, off, size in self.loads:
            if vaddr <= address < vaddr + size:
                return address - vaddr + off
        raise ValueError(hex(address))

    def text(self, at):
        start = self.strings + at
        return self.data[start:self.data.index(b'\0', start)].decode()

    def read_versions(self):
        self.versions = {}
        if 0x6ffffffe in self.dynamic:  # required versions
            at = self.file(self.dynamic[0x6ffffffe])
            for _ in range(self.dynamic[0x6fffffff]):
                _, count, _, aux, step = struct.unpack_from('<HHIII', self.data, at)
                entry = at + aux
                for _ in range(count):
                    _, _, index, name, skip = struct.unpack_from('<IHHII', self.data, entry)
                    self.versions[index & 0x7fff] = self.text(name)
                    entry += skip
                at += step
        if 0x6ffffffc in self.dynamic:  # offered versions
            at = self.file(self.dynamic[0x6ffffffc])
            for _ in range(self.dynamic[0x6ffffffd]):
                _, _, index, _, _, aux, step = struct.unpack_from('<HHHHIII', self.data, at)
                name, = struct.unpack_from('<I', self.data, at + aux)
                self.versions[index & 0x7fff] = self.text(name)
                at += step

    def symbol_count(self):
        if 4 in self.dynamic:  # DT_HASH
            return struct.unpack_from('<I', self.data, self.file(self.dynamic[4]) + 4)[0]
        at = self.file(self.dynamic[0x6ffffef5])  # DT_GNU_HASH
        buckets, first, bloom, _ = struct.unpack_from('<IIII', self.data, at)
        table = at + 16 + bloom * 8
        last = max(struct.unpack_from('<%dI' % buckets, self.data, table), default=0)
        if last < first:
            return first
        chain = table + buckets * 4
        while not struct.unpack_from('<I', self.data, chain + (last - first) * 4)[0] & 1:
            last += 1
        return last + 1

    def read_symbols(self):
        self.defined, self.undefined = set(), []
        table = self.file(self.dynamic[6])
        versions = self.file(self.dynamic[0x6ffffff0]) if 0x6ffffff0 in self.dynamic else None
        for i in range(1, self.symbol_count()):
            name, info, _, section, _, _ = struct.unpack_from('<IBBHQQ', self.data, table + i * 24)
            index = struct.unpack_from('<H', self.data, versions + i * 2)[0] & 0x7fff if versions else 1
            version = self.versions.get(index) if index > 1 else None
            if section:
                self.defined.add((self.text(name), version))
                self.defined.add((self.text(name), None))
            else:
                self.undefined.append((self.text(name), version, info >> 4 == 2))


def main(program, device):
    elf = Elf(program)
    problems = []
    if elf.machine != 183:
        problems.append('Architecture is not ARM64')
    if elf.interpreter != '/lib/ld-linux-aarch64.so.1':
        problems.append('Unexpected loader: ' + elf.interpreter)
    if elf.runpath:
        problems.append('Contains a fixed search path: ' + ', '.join(elf.runpath))
    offered = set()
    for name in elf.needed + ['ld-linux-aarch64.so.1']:
        found = [p for p in (Path(device, 'lib', name), Path(device, 'usr/lib', name)) if p.is_file()]
        if found:
            offered |= Elf(found[0]).defined
        else:
            problems.append('Library not copied from the tablet: ' + name)
    for name, version, weak in elf.undefined:
        if not weak and (name, version) not in offered:
            problems.append('Symbol missing on the tablet: %s %s' % (name, version or ''))
    newest = {}
    for version in elf.versions.values():
        family, _, number = version.partition('_')
        key = tuple(int(x) if x.isdigit() else 0 for x in number.split('.'))
        newest[family] = max(newest.get(family, ((), '')), (key, version))
    print('Needed:    ' + ', '.join(elf.needed))
    print('Versions:  ' + ', '.join(sorted(v for _, v in newest.values())))
    print('Symbols:   %d checked' % len(elf.undefined))
    for problem in problems[:40]:
        print('ERROR      ' + problem)
    return 1 if problems else 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.exit(main(*sys.argv[1:3]))

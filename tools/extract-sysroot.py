"""Extracts only the headers and startup files for the cross build from the reMarkable SDK.

    python -I tools/extract-sysroot.py <remarkable-sdk.sh> <target folder>

The SDK is a shell script with an appended archive. The script is not executed.
Links are stored as copies, because Windows otherwise requires special privileges for them.
"""
import os
import posixpath
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

ROOT = 'sysroots/cortexa53-crypto-remarkable-linux/'
SKIP = ('usr/include/Qt', 'usr/include/boost', 'usr/include/python', 'usr/include/linux/netfilter')


def wanted(name):
    if name.startswith('usr/include/'):
        return not name.startswith(SKIP)
    base = posixpath.basename(name)
    if name.startswith('usr/lib/aarch64-'):
        return base.endswith(('.o', '.a')) and 'san' not in base
    if name.startswith(('usr/lib/', 'lib/')) and name.count('/') <= 2:
        return base.endswith('.o') or base.startswith((
            'libc.', 'libc_', 'libm.', 'libm-', 'libmvec', 'libdl', 'libpthread', 'librt',
            'libgcc_s', 'libstdc++.so', 'ld-linux'))
    return False


def payload(path, work):
    """Unpacks the appended zstd archive with the Windows tar and returns the tar stream."""
    with open(path, 'rb') as data:
        head = data.read(4 * 1024 * 1024)
        at = head.index(b'\nMARKER:\n') + len(b'\nMARKER:\n')
        if head[at:at + 4] != b'\x28\xb5\x2f\xfd':
            raise SystemExit('Unknown archive format in the SDK: %r' % head[at:at + 6])
        data.seek(at)
        archive = Path(work) / 'sdk.tar.zst'
        with open(archive, 'wb') as out:
            shutil.copyfileobj(data, out, 1 << 22)
    tar = os.path.join(os.environ['SystemRoot'], 'System32', 'tar.exe')
    return subprocess.Popen([tar, '-cf', '-', '@' + str(archive)], stdout=subprocess.PIPE)

def main(sdk, target):
    target = Path(target)
    target.mkdir(parents=True, exist_ok=True)
    links, count = [], 0
    work = tempfile.TemporaryDirectory(dir=target.parent)
    source_tar = payload(sdk, work.name)
    with tarfile.open(fileobj=source_tar.stdout, mode='r|', bufsize=1 << 20) as tar:
        for member in tar:
            name = posixpath.normpath(member.name)
            at = name.find(ROOT)
            if at < 0:
                continue
            name = name[at + len(ROOT):]
            if '..' in name.split('/') or not wanted(name):
                continue
            out = target / name
            if member.issym() or member.islnk():
                source = member.linkname
                if member.islnk():
                    source = posixpath.normpath(source)
                    source = source[source.find(ROOT) + len(ROOT):]
                elif source.startswith('/'):
                    source = source[1:]
                else:
                    source = posixpath.normpath(posixpath.join(posixpath.dirname(name), source))
                links.append((name, source))
            elif member.isfile():
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_bytes(tar.extractfile(member).read())
                count += 1
    source_tar.stdout.close()
    if source_tar.wait() != 0:
        raise SystemExit('The SDK archive is incomplete or damaged.')
    work.cleanup()
    for _ in range(4):  # links to links
        for name, source in links:
            origin, out = target / source, target / name
            if origin.is_file() and not out.exists():
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_bytes(origin.read_bytes())
    missing = [n for n, _ in links if not (target / n).exists()]
    print('%d files, %d links, %d links without a target' % (count, len(links), len(missing)))


if __name__ == '__main__':
    main(*sys.argv[1:3])

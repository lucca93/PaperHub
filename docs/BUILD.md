# Build

Building takes place on a Windows PC without administrator rights, without WSL and without Docker. Nothing is ever compiled on the tablet.

## Why not simply use reMarkable's SDK

There is no SDK for firmware 3.30.0.121 yet. The newest one for the Paper Pro is 3.29.1.0, and it only runs on Linux. The build only uses the glibc and libstdc++ headers from it:

| Part | Source |
| --- | --- |
| Compiler | Clang from llvm-mingw 20261215, target `aarch64-linux-gnu` |
| glibc, libstdc++ | reMarkable SDK 3.29.1.0. An older glibc at build time is compatible with a newer one on the device, not the other way round |
| Qt headers | official Qt 6.10.3 package for Linux ARM64 |
| Qt libraries | copied directly from the tablet, also 6.10.3 |
| `moc`, tests on the PC | official Qt 6.10.3 package for Windows |

The finished program uses the tablet's Qt. No Qt of its own is bundled.

## Setting up the tools

The folder needs a short path and about 6 GB of space. The download is about 0.9 GB. All files are checked against published checksums.

```powershell
$env:PAPERHUB_TC = "C:\Werkzeuge\paperhub"
powershell -ExecutionPolicy Bypass -File tools\fetch-toolchain.ps1 -Dest $env:PAPERHUB_TC
```

Files are only read from the SDK; its installation script is not executed:

```powershell
& "$env:PAPERHUB_TC\llvm\python\bin\python.exe" -I tools\extract-sysroot.py "$env:PAPERHUB_TC\dl\remarkable-sdk.sh" "$env:PAPERHUB_TC\sysroot"
```

The libraries come from the connected tablet (read-only):

```powershell
powershell -ExecutionPolicy Bypass -File tools\fetch-device-libs.ps1 -Target root@10.11.99.1
```

Also required: Node version 20 or later. Python comes with the compiler. You can choose a different one, version 3.9 or later, with `PAPERHUB_PYTHON`.

## Building, checking, packing

```powershell
powershell -ExecutionPolicy Bypass -File tools\build.ps1
```

The script runs, in order:

1. Build for Windows, C++ tests, exiting the program with a computing worker, rule tests, interface tests, integration with the real services
2. Build for the tablet
3. Check of the ARM64 program: architecture, required libraries, symbol versions against the tablet's libraries
4. In `dist`: the complete package with all nine games and its own `.tgz.sha256` file, the individual game packages and the overview `SHA256SUMS`

The platform version is only set in `CMakeLists.txt` (`project(... VERSION)`); program, display and package name follow it. Individual interface tests: `tools\test-ui.ps1 -Test tst_library.qml` (library, start and leaving, sleep, settings), `-Test tst_layout.qml` (dimensions, overlaps, truncation).

If a step fails, no package is created. With `-Only Host` only the build and tests on the PC run, with `-Only Device` only the build and check for the tablet. Neither partial run packs.

The tests on the tablet and their results are in [TEST-STATUS.md](TEST-STATUS.md).

## GitHub release

Check the new ARM64 complete package on a Paper Pro with the firmware you name in the release. Test a first installation, an update with existing saved games, starting with the five-finger gesture and returning to reMarkable. Enable private vulnerability reporting on GitHub. For the tag of the package version, upload the freshly built archive and its `.sha256` file of the same name as release assets. The README names the package of the current release; update it with each new version.

The development archives up to 1.4.0 contain local build paths. For the first public release, use a source code import without the development archives and without their old Git history. The packer checks new tablet programs for local build paths. Only upload freshly generated files of the respective release version.

## After a firmware update

1. Run `ph test` on the tablet. If it approves the firmware, no new build is needed.
2. If the tablet has a different Qt version, run `tools\fetch-device-libs.ps1` again and rebuild. The Qt version is set in `tools\fetch-toolchain.ps1` (including checksums), `tools\build.ps1`, `tools\test-ui.ps1`, `tools\shot.ps1` and `cmake\device-qt.cmake`.
3. The display interface (`EPFramebuffer`) is undocumented. If it is missing after an update, PaperHub keeps running and only cleans with black and white. The device test shows this.

# Downloads the build tools into a local folder and checks every file against the
# checksum published by the provider. Nothing is installed or executed.
#
#   powershell -File tools\fetch-toolchain.ps1 -Dest C:\ph\toolchain
#
# Keep the target path short: Windows limits paths to 260 characters.
param([Parameter(Mandatory = $true)][string]$Dest)
$ErrorActionPreference = 'Stop'

$qt = 'https://download.qt.io/online/qtsdkrepository'
$arm = "$qt/linux_arm64/desktop/qt6_6103/qt6_6103/qt.qt6.6103.linux_gcc_arm64/6.10.3-0-202603310406"
$win = "$qt/windows_x86/desktop/qt6_6103/qt6_6103/qt.qt6.6103.win64_llvm_mingw/6.10.3-0-202603310407"
$armTail = '-Linux-Ubuntu_24_04-GCC-Linux-Ubuntu_24_04-AARCH64.7z'
$winTail = '-Windows-Windows_11_24H2-Clang-Windows-Windows_11_24H2-X86_64.7z'

$items = @(
    # Qt for the PC first: this makes UI tests possible even before the compiler.
    @{ n = 'win-qtbase.7z'; a = 'SHA256'; h = '1962470e8400704a9b5269f842f1776eb5fd390df7dd9d62c5ca8b03fe235081'; u = "${win}qtbase$winTail" }
    @{ n = 'win-qtdeclarative.7z'; a = 'SHA256'; h = 'b1cafedeefb18c927daa49fa0e644db4b961b6346dd13b3b054dfb3c2c7f3ffd'; u = "${win}qtdeclarative$winTail" }
    @{ n = 'win-qtsvg.7z'; a = 'SHA256'; h = '40722187395811b9559a728539e5c82c440ef6427fc3cb39e3e8b608f0e89ae2'; u = "${win}qtsvg$winTail" }
    @{ n = 'win-qttools.7z'; a = 'SHA256'; h = 'fa7ff258fb852cc4dff1851e28069acba747779ba946fbec753da905bec34744'; u = "${win}qttools$winTail" }
    @{ n = 'win-runtime.7z'; a = 'SHA256'; h = 'c346529637e82122c38436f2b2577aa6807642c84a621b3c279a264e0a18415a'; u = "${win}llvm-mingw-20231128-ucrt-x86_64-runtime.7z" }
    @{ n = 'llvm-mingw.zip'; a = 'SHA256'; h = '3a8a99a53ba23f48e8f9c41214e3170a97aeb1b0b7d9dd2eb4e2c514669a2797'
       u = 'https://github.com/mstorsjo/llvm-mingw/releases/download/20261215/llvm-mingw-20261215-ucrt-x86_64.zip' }
    @{ n = 'cmake.zip'; a = 'SHA256'; h = '146cb18047db605762c0ac1297fc52236d6d03ac0b866a40bbd680534d96d01d'
       u = 'https://github.com/Kitware/CMake/releases/download/v4.5.2/cmake-4.5.2-windows-x86_64.zip' }
    @{ n = 'ninja.zip'; a = 'SHA256'; h = '07fc8261b42b20e71d1720b39068c2e14ffcee6396b76fb7a795fb460b78dc65'
       u = 'https://github.com/ninja-build/ninja/releases/download/v1.13.2/ninja-win.zip' }
    # MD5 is the only checksum Google Storage publishes here (x-goog-hash).
    @{ n = 'remarkable-sdk.sh'; a = 'MD5'; h = 'cbd68a36b6d00b445b3a63065d96f0b5'
       u = 'https://storage.googleapis.com/remarkable-codex-toolchain/3.29.1.0/remarkable-production-image-6.0.112-ferrari-public-x86_64-toolchain.sh' }
    @{ n = 'arm-qtbase.7z'; a = 'SHA256'; h = '5a340420793c1a1c0d608080c67320ff2c335300d74c5fbc75e9fa6c5234c5ab'; u = "${arm}qtbase$armTail" }
    @{ n = 'arm-qtdeclarative.7z'; a = 'SHA256'; h = '646ec7276692c9b5b9bcd11f53cb4a7e612bdaf95ff9647ae31100878b088e98'; u = "${arm}qtdeclarative$armTail" }
    @{ n = 'arm-qtsvg.7z'; a = 'SHA256'; h = '8dc22c14719b7f44c86e34b1991a660a83b5f526409d61069fbd0e9ba4f99556'; u = "${arm}qtsvg$armTail" }
)

$dl = Join-Path $Dest 'dl'
New-Item -ItemType Directory -Force -Path $dl | Out-Null

function Test-Item($i) {
    $f = Join-Path $dl $i.n
    (Test-Path $f) -and ((Get-FileHash -Algorithm $i.a $f).Hash -eq $i.h)
}

$missing = @($items | Where-Object { -not (Test-Item $_) })
# A separate, resumable download per file. Interrupted transfers continue
# where they stopped. At most four at the same time.
$fetch = {
    param($url, $file)
    foreach ($try in 1..12) {
        & curl.exe --http1.1 --fail -s -L -C - --connect-timeout 20 --speed-limit 1000 --speed-time 30 -o $file $url
        if ($LASTEXITCODE -eq 0) { return }
        Start-Sleep -Seconds 2
    }
}
$queue = [Collections.Queue]::new($missing)
$running = @()
while ($queue.Count -or $running.Count) {
    while ($queue.Count -and $running.Count -lt 4) {
        $i = $queue.Dequeue()
        $running += Start-Job -Name $i.n -ScriptBlock $fetch -ArgumentList $i.u, (Join-Path $dl $i.n)
    }
    $done = Wait-Job -Job $running -Any
    "downloaded: $($done.Name)"
    Remove-Job $done -Force
    $running = @($running | Where-Object { $_.Id -ne $done.Id })
}
foreach ($i in $items) {
    if (-not (Test-Item $i)) { throw "Wrong checksum: $($i.n)" }
    "OK  $($i.a)  $($i.n)"
}

# Unpack. The tar.exe of Windows 11 reads zip, 7z and xz.
$tar = "$env:SystemRoot\System32\tar.exe"
function Expand-Into($archive, $dir, [string[]]$filter) {
    $target = Join-Path $Dest $dir
    New-Item -ItemType Directory -Force -Path $target | Out-Null
    & $tar -xf (Join-Path $dl $archive) -C $target @filter
    if ($LASTEXITCODE) { throw "Extraction failed: $archive" }
}
if (-not (Test-Path (Join-Path $Dest 'llvm'))) {
    Expand-Into 'llvm-mingw.zip' 'llvm.tmp'
    Move-Item (Get-ChildItem (Join-Path $Dest 'llvm.tmp') -Directory | Select-Object -First 1).FullName (Join-Path $Dest 'llvm')
    Remove-Item (Join-Path $Dest 'llvm.tmp')
}
if (-not (Test-Path (Join-Path $Dest 'cmake'))) {
    Expand-Into 'cmake.zip' 'cmake.tmp'
    Move-Item (Get-ChildItem (Join-Path $Dest 'cmake.tmp') -Directory | Select-Object -First 1).FullName (Join-Path $Dest 'cmake')
    Remove-Item (Join-Path $Dest 'cmake.tmp')
}
if (-not (Test-Path (Join-Path $Dest 'ninja'))) { Expand-Into 'ninja.zip' 'ninja' }
# The Qt archives contain no version folder.
$qtWin = 'qt-win\6.10.3\llvm-mingw_64'; $qtArm = 'qt-arm\6.10.3\gcc_arm64'
if (-not (Test-Path (Join-Path $Dest $qtWin))) {
    foreach ($a in 'win-qtbase.7z', 'win-qtdeclarative.7z', 'win-qtsvg.7z', 'win-qttools.7z') { Expand-Into $a $qtWin }
    Expand-Into 'win-runtime.7z' (Join-Path $qtWin 'bin')
}
if (-not (Test-Path (Join-Path $Dest $qtArm))) {
    # Headers only. Linking is done against the libraries from the tablet.
    foreach ($a in 'arm-qtbase.7z', 'arm-qtdeclarative.7z', 'arm-qtsvg.7z') { Expand-Into $a $qtArm 'include' }
}
'Extracted.'

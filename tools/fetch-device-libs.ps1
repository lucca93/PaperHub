# Copies the libraries needed for the build from the connected tablet. Read only.
#   tools\fetch-device-libs.ps1 [-Target remarkable]
param([string]$Target = 'remarkable')
$ErrorActionPreference = 'Stop'
if (-not $env:PAPERHUB_TC) { throw 'PAPERHUB_TC is not set.' }
$to = Join-Path $env:PAPERHUB_TC 'device'
$names = @('lib/ld-linux-aarch64.so.1', 'lib/libc.so.6', 'lib/libm.so.6', 'usr/lib/libstdc++.so.6', 'usr/lib/libgcc_s.so.1', 'usr/lib/libdrm.so.2')
$names += 'Core', 'DBus', 'Gui', 'Network', 'Qml', 'QmlMeta', 'QmlModels', 'QmlWorkerScript', 'Quick', 'QuickTest', 'Svg', 'Test' | ForEach-Object { "usr/lib/libQt6$_.so.6" }
$names += 'usr/lib/plugins/platforms/libepaper.so', 'usr/lib/plugins/platforms/libqoffscreen.so', 'usr/lib/plugins/scenegraph/libqsgepaper.so'
foreach ($group in ($names | Group-Object { Split-Path $_ })) {
    $folder = Join-Path $to $group.Name
    New-Item -ItemType Directory -Force $folder | Out-Null
    & scp -q ($group.Group | ForEach-Object { "${Target}:/$_" }) $folder
    if ($LASTEXITCODE) { throw "Copy failed: $($group.Name)" }
}
$sums = & ssh $Target ("cd / && sha256sum " + ($names -join ' '))
foreach ($line in $sums) {
    $hash, $name = $line -split '\s+', 2
    if ((Get-FileHash (Join-Path $to $name)).Hash -ne $hash) { throw "Transfer corrupted: $name" }
}
"$($names.Count) libraries copied and verified."
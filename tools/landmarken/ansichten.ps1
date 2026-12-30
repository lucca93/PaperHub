# Photographs the LANDMARKS game and its sheets on the PC. All other pages: ansichten-seiten.ps1
#   tools\landmarken\ansichten.ps1 -Out folder [-Only spaet,rat] [-Grey]
#   -Grey saves the greyscale version alongside: colour must never be the only cue anywhere.
#   The path to the tools folder is in $env:PAPERHUB_TC.
param([Parameter(Mandatory)][string]$Out, [string]$Only = '', [switch]$Grey)
$root = Split-Path (Split-Path $PSScriptRoot)
$bin = (Get-ChildItem "$env:PAPERHUB_TC\qt-win\6.10.3\*\bin" | Select-Object -First 1).FullName
$env:PATH = "$bin;$env:PATH"
$env:QT_QPA_PLATFORM = 'offscreen'; $env:QT_QUICK_BACKEND = 'software'; $env:QT_SCALE_FACTOR = '1'; $env:QT_FORCE_STDERR_LOGGING = '1'
$env:QT_QPA_FONTDIR = "$root\tests\fonts"; $env:QML_XHR_ALLOW_FILE_READ = '1'; $env:QML_DISABLE_DISK_CACHE = '1'
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Out)
New-Item -ItemType Directory -Force $target | Out-Null
$states = Join-Path ([IO.Path]::GetTempPath()) "landmarken-ansichten-$PID"
node "$PSScriptRoot\ansichten.mjs" $states
if ($LASTEXITCODE) { throw 'Saved games not created' }
& "$bin\qml.exe" -I "$root\ui" -I "$root\tests\mock" "$PSScriptRoot\ansichten.qml" '--' ([Uri]$states).AbsoluteUri $target $Only
$code = $LASTEXITCODE
Remove-Item -Recurse -Force $states
if ($code) { throw "Images not created (code $code)" }
if ($Grey) {
    Add-Type -AssemblyName System.Drawing
    New-Item -ItemType Directory -Force "$target\grau" | Out-Null
    $weights = New-Object System.Drawing.Imaging.ColorMatrix
    foreach ($to in 0..2) { $weights.Item(0, $to) = 0.299; $weights.Item(1, $to) = 0.587; $weights.Item(2, $to) = 0.114 }
    $look = New-Object System.Drawing.Imaging.ImageAttributes
    $look.SetColorMatrix($weights)
    foreach ($file in Get-ChildItem $target -Filter *.png) {
        $from = [Drawing.Image]::FromFile($file.FullName)
        $copy = New-Object Drawing.Bitmap $from.Width, $from.Height
        $pen = [Drawing.Graphics]::FromImage($copy)
        $pen.DrawImage($from, (New-Object Drawing.Rectangle 0, 0, $from.Width, $from.Height), 0, 0, $from.Width, $from.Height, 'Pixel', $look)
        $copy.Save("$target\grau\$($file.Name)")
        $pen.Dispose(); $copy.Dispose(); $from.Dispose()
    }
}
"$((Get-ChildItem $target -Filter *.png).Count) images in $target"

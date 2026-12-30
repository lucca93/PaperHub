# Renders a QML or SVG file into a PNG without a visible window.
#   tools\shot.ps1 -File ui\Hub.qml -Out bild.png [-Width 1620] [-Height 2160] [-Props '{"x":1}']
#   The path to the tools folder is in $env:PAPERHUB_TC.
param([Parameter(Mandatory)][string]$File, [Parameter(Mandatory)][string]$Out, [int]$Width = 1620, [int]$Height = 2160, [string]$Props = '')
$root = Split-Path $PSScriptRoot
$bin = (Get-ChildItem "$env:PAPERHUB_TC\qt-win\6.10.3\*\bin" | Select-Object -First 1).FullName
$env:PATH = "$bin;$env:PATH"
$env:QT_QPA_PLATFORM = 'offscreen'; $env:QT_QUICK_BACKEND = 'software'; $env:QT_SCALE_FACTOR = '1'; $env:QT_FORCE_STDERR_LOGGING = '1'
$env:QT_QPA_FONTDIR = "$root\tests\fonts"; $env:QML_XHR_ALLOW_FILE_READ = '1'; $env:QML_DISABLE_DISK_CACHE = '1'
$url = ([Uri](Resolve-Path $File).Path).AbsoluteUri
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Out)
$arguments = @('-I', "$root\ui", '-I', "$root\tests\mock", "$root\tools\shot.qml", '--', $url, $target, $Width, $Height)
if ($Props) { $arguments += $Props.Replace('"', '\"') }
& "$bin\qml.exe" @arguments
if ($LASTEXITCODE) { throw "Image not created (code $LASTEXITCODE)" }
"$target"
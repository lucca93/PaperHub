# Builds, checks and packages PaperHub Games.
#   tools\build.ps1 [-Only Host|Device]
# If a step fails, no package is produced. A partial run never packages.
param([ValidateSet('All', 'Host', 'Device')][string]$Only = 'All')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$tc = $env:PAPERHUB_TC
if (-not $tc) { throw 'PAPERHUB_TC is not set.' }
$qt = (Get-ChildItem "$tc\qt-win\6.10.3" -Directory | Select-Object -First 1).FullName
$cmake = "$tc\cmake\bin\cmake.exe"
$env:PATH = "$tc\ninja;$tc\llvm\bin;$tc\llvm\x86_64-w64-mingw32\bin;$qt\bin;$env:PATH"
$python = if ($env:PAPERHUB_PYTHON) { $env:PAPERHUB_PYTHON } else { "$tc\llvm\python\bin\python.exe" }     # ships with the compiler

function Step([string]$name, [scriptblock]$action) {
    "== $name"
    $global:LASTEXITCODE = 0
    & $action
    if ($LASTEXITCODE) { throw "$name failed (code $LASTEXITCODE)" }
}

if ($Only -ne 'Device') {
    Step 'Windows: configure' { & $cmake -S $root -B "$tc\build\host" -G Ninja -DCMAKE_BUILD_TYPE=Release -DPAPERHUB_TESTS=ON "-DCMAKE_CXX_COMPILER=$tc\llvm\bin\x86_64-w64-mingw32-clang++.exe" "-DCMAKE_PREFIX_PATH=$qt" --log-level=WARNING }
    Step 'Windows: build' { & $cmake --build "$tc\build\host" }
    Step 'C++ tests' {
        $env:QT_QPA_PLATFORM = 'offscreen'; $env:QT_QUICK_BACKEND = 'software'; $env:QT_QPA_FONTDIR = "$root\tests\fonts"; $env:QT_FORCE_STDERR_LOGGING = '1'
        & "$tc\build\host\tests\tst_core.exe"
    }
    # The program also ends cleanly when a garbage collection is pending or a worker is still computing.
    # A fault shows up in only about three out of four runs, hence six runs.
    Step 'Shutdown' {
        New-Item -ItemType Directory -Force "$tc\build\leer" | Out-Null
        foreach ($round in @('endlos', 'ruht', 'rechnet'), @('taste', 'ruht', 'rechnet')) {
            $running = foreach ($how in $round) {
                $process = Start-Process "$tc\build\host\paperhub.exe" -PassThru -NoNewWindow -RedirectStandardError "$tc\build\leer\$how.txt" `
                    -ArgumentList '--root', "`"$tc\build\leer`"", '--ui', "`"$root\tests\exit`"", $how
                $null = $process.Handle     # otherwise the return value is missing later
                [pscustomobject]@{ How = $how; Process = $process }
            }
            foreach ($one in $running) {
                if (-not $one.Process.WaitForExit(30000)) { $one.Process.Kill(); "FAIL $($one.How): does not exit"; $global:LASTEXITCODE = 1 }
                elseif ($one.Process.ExitCode) { "FAIL $($one.How): code $($one.Process.ExitCode)"; $global:LASTEXITCODE = 1 }
            }
        }
    }
    Step 'Rule tests' { & node --test (Get-ChildItem "$root\tests\rules\*.test.mjs").FullName }
    Step 'UI tests' { & "$PSScriptRoot\test-ui.ps1" }
    Step 'Integration' {
        & node "$PSScriptRoot\test-modules.mjs" "$tc\build\testmodule"
        if ($LASTEXITCODE) { return }
        $env:PAPERHUB_TEST_MODULE = "$tc\build\testmodule"; $env:PAPERHUB_TEST_UI = "$root\ui"
        & "$tc\build\host\tests\tst_ui.exe" -input "$root\tests\integration"
    }
}
if ($Only -ne 'Host') {
    Step 'Tablet: configure' { & $cmake -S $root -B "$tc\build\ferrari" -G Ninja -DCMAKE_BUILD_TYPE=Release -DPAPERHUB_TESTS=ON "-DCMAKE_TOOLCHAIN_FILE=$root\cmake\ferrari.cmake" --log-level=WARNING }
    Step 'Tablet: build' { & $cmake --build "$tc\build\ferrari" }
    Step 'Tablet: strip symbols' {
        New-Item -ItemType Directory -Force "$tc\build\paket" | Out-Null
        & "$tc\llvm\bin\llvm-strip.exe" --strip-unneeded -o "$tc\build\paket\paperhub" "$tc\build\ferrari\paperhub"
    }
    Step 'Tablet: check program' { & $python -I "$PSScriptRoot\check-elf.py" "$tc\build\paket\paperhub" "$tc\device" }
}
if ($Only -eq 'All') {
    Step 'Package' { & node "$PSScriptRoot\pack.mjs" "$tc\build\paket" "$root\dist" }
    $sums = Get-ChildItem "$root\dist\*.tgz" | ForEach-Object { (Get-FileHash $_ -Algorithm SHA256).Hash.ToLower() + '  ' + $_.Name + "`n" }
    [IO.File]::WriteAllText("$root\dist\SHA256SUMS", -join $sums)
}
'Done.'

# Runs the UI tests on the PC, each test function in its own process and several side by side.
#   tools\test-ui.ps1 [-Test tst_library.qml] [-Jobs 6]
param([string]$Test = 'tst_*.qml', [int]$Jobs = [Math]::Max(1, [Math]::Min(8, [Environment]::ProcessorCount - 2)))
$root = Split-Path $PSScriptRoot
$bin = (Get-ChildItem "$env:PAPERHUB_TC\qt-win\6.10.3\*\bin" | Select-Object -First 1).FullName
$env:PATH = "$bin;$env:PATH"
$env:QT_QPA_PLATFORM = 'offscreen'; $env:QT_QUICK_BACKEND = 'software'; $env:QT_SCALE_FACTOR = '1'; $env:QT_FORCE_STDERR_LOGGING = '1'
$env:QT_QPA_FONTDIR = "$root\tests\fonts"; $env:QML_XHR_ALLOW_FILE_READ = '1'; $env:QML_DISABLE_DISK_CACHE = '1'
$work = Join-Path ([IO.Path]::GetTempPath()) "paperhub-ui-$PID"
New-Item -ItemType Directory -Force $work | Out-Null

function Start-Runner([string]$file, [string]$argument, [string]$log) {
    $process = Start-Process "$bin\qmltestrunner.exe" -PassThru -NoNewWindow -RedirectStandardOutput $log -RedirectStandardError "$log.err" `
        -ArgumentList '-import', "`"$root\ui`"", '-import', "`"$root\tests\mock`"", '-input', "`"$file`"", $argument
    $null = $process.Handle     # otherwise the return value is missing later
    $process
}

$found = @()
$failed = 0
$files = @(Get-ChildItem "$root\tests\qml" -Filter $Test)
if (-not $files) { "No test file '$Test' in $root\tests\qml"; exit 1 }
foreach ($file in $files) {
    $list = "$work\$($file.BaseName).liste"
    (Start-Runner $file.FullName '-functions' $list).WaitForExit()
    $names = @(Get-Content $list, "$list.err" | Where-Object { $_ -match '^\w+::test_\w+\(\)$' } | ForEach-Object { $_.TrimEnd('(', ')') } | Sort-Object -Unique)
    if (-not $names) { "FAIL $($file.Name) cannot be loaded"; Get-Content $list, "$list.err"; $failed++ }
    # Functions with data rows take longest and start first
    $source = Get-Content $file.FullName -Raw
    foreach ($name in $names) { $found += [pscustomobject]@{ File = $file.FullName; Name = $name; Rows = $source.Contains(($name -replace '^\w+::') + '_data(') } }
}
$queue = New-Object Collections.Queue (, @($found | Sort-Object Rows -Descending))
$running = @(); $passed = 0; $done = 0; $count = $found.Count
while ($queue.Count -or $running) {
    while ($queue.Count -and $running.Count -lt $Jobs) {
        $next = $queue.Dequeue()
        $log = "$work\$($next.Name -replace '::', '.').txt"
        $running += [pscustomobject]@{ Name = $next.Name; Log = $log; Process = Start-Runner $next.File $next.Name $log }
    }
    Start-Sleep -Milliseconds 100
    $ended = @($running | Where-Object { $_.Process.HasExited })
    $running = @($running | Where-Object { $ended -notcontains $_ })
    foreach ($item in $ended) {
        $done++
        $lines = Get-Content $item.Log -Encoding UTF8
        $totals = $lines | Select-String '^Totals: (\d+) passed, (\d+) failed, (\d+) skipped'
        # Start and end of every process count as two passed tests
        $ok = $totals -and $item.Process.ExitCode -eq 0 -and [int]$totals.Matches[0].Groups[1].Value -gt 2 -and $totals.Matches[0].Groups[3].Value -eq '0'
        if ($totals) { $passed += [Math]::Max(0, [int]$totals.Matches[0].Groups[1].Value - 2) }
        if (-not $ok) { $failed++; "FAIL $($item.Name) (code $($item.Process.ExitCode))"; $lines | Where-Object { $_ -notmatch '^(PASS|\*{5}|Config)' } | Select-Object -First 25 }
    }
}
Remove-Item -Recurse -Force $work
"$done of $count test functions run, $passed cases passed, $failed functions failed"
exit [int]($failed -gt 0 -or $count -eq 0 -or $done -ne $count)
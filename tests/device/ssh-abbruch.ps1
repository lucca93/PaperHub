# Checks from the PC: if the SSH connection drops hard, PaperHub ends and the interface returns.
#   ssh-abbruch.ps1 [-Ziel root@10.11.99.1] [-Basis <test installation under /tmp>] [-Terminal]
param([string]$Ziel = 'root@10.11.99.1', [string]$Basis = '/tmp/ph-t/echt/ziel', [switch]$Terminal)
$ErrorActionPreference = 'Stop'
$log = [IO.Path]::GetTempFileName()
function Invoke-Step($step) { ssh $Ziel "PH_BASIS=$Basis sh /tmp/ph-t/ssh-abbruch.sh $step" }
scp -q "$PSScriptRoot\ssh-abbruch.sh" "${Ziel}:/tmp/ph-t/"
Invoke-Step vor
$tty = if ($Terminal) { '-tt' } else { '-T' }
$command = "`"PH_BASIS=$Basis sh /tmp/ph-t/ssh-abbruch.sh test`""
$client = Start-Process ssh -ArgumentList $tty, $Ziel, $command -PassThru -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
try {
    for ($i = 0; $i -lt 15 -and (Invoke-Step blick) -notmatch 'PaperHub active, Wache 1, USB ja'; $i++) { Start-Sleep -Milliseconds 500 }
    $before = Invoke-Step blick
    Stop-Process -Id $client.Id -Force
    $watch = [Diagnostics.Stopwatch]::StartNew()
    do { Start-Sleep -Milliseconds 300; $after = Invoke-Step blick } until ($after -match 'UI active, PaperHub inactive' -or $watch.Elapsed.TotalSeconds -gt 15)
    $ok = $before -match 'PaperHub active, Wache 1, USB ja' -and $after -match 'UI active, PaperHub inactive'
    $kind = if ($Terminal) { 'mit Terminal' } else { 'ohne Terminal' }
    '{0} SSH-Abbruch {1}: zurueck nach {2:N1} s' -f $(if ($ok) { 'OK    ' } else { 'FEHLER' }), $kind, $watch.Elapsed.TotalSeconds
    if (-not $ok) { $before; $after; Get-Content $log }
} finally {
    Invoke-Step nach | Out-Null
    Remove-Item $log, "$log.err" -ErrorAction SilentlyContinue
}

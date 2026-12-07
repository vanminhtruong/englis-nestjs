# Private local publisher. The mutex prevents duplicate instances.
$ErrorActionPreference = 'Continue'
$mutex = New-Object System.Threading.Mutex($false, 'Local\VocabMasterBackendRuntime')
$owned = $false
try {
    try { $owned = $mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $owned = $true }
    if (-not $owned) { return }
    $script = Join-Path $PSScriptRoot 'sync-backend-runtime.cjs'
    $logs = Join-Path (Split-Path -Parent $PSScriptRoot) 'logs'
    New-Item -ItemType Directory -Path $logs -Force | Out-Null
    while ($true) {
        try {
            $result = & node $script 2>$null
            $result | Where-Object { $_ -match '^runtime-config: [a-z-]+$' } | Set-Content (Join-Path $logs 'backend-runtime.status') -Encoding Ascii
        } catch {}
        Start-Sleep -Seconds 30
    }
} finally {
    if ($owned) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}

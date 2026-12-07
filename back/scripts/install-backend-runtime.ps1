# Opt in to a per-user publisher; does not inspect device identifiers.
$ErrorActionPreference = 'Stop'
$runner = Join-Path $PSScriptRoot 'watch-backend-runtime.ps1'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $runner + '"'
New-ItemProperty -Path $key -Name 'VocabMasterBackendRuntime' -Value ('powershell.exe ' + $arguments) -PropertyType String -Force | Out-Null
Start-Process powershell.exe -ArgumentList $arguments -WindowStyle Hidden
Write-Output 'RUNTIME_PUBLISHER_INSTALLED'

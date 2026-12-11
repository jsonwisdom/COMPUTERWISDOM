$ErrorActionPreference = "Stop"
$root = Join-Path $env:RUNNER_TEMP "boss-bre-smoke"
Remove-Item $root -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $root | Out-Null

& "$PSScriptRoot\..\scripts\nightshift\boss-bre-night-shift.ps1" -Hours 0.01 -StateRoot $root -SmokeTest

$receipts = Get-ChildItem (Join-Path $root "receipts") -Filter "*.json" |
  ForEach-Object { Get-Content $_.FullName -Raw | ConvertFrom-Json }

if (-not ($receipts | Where-Object { $_.task_id -eq "smoke-success" -and $_.receipt_type -eq "SUCCESS_RECEIPT" -and $_.status -eq "GREEN" })) { throw "Missing success receipt" }
if (-not ($receipts | Where-Object { $_.task_id -eq "smoke-fail" -and $_.receipt_type -eq "FAILURE_RECEIPT" -and $_.failure_class -eq "NONZERO_EXIT" })) { throw "Missing nonzero failure receipt" }
if (-not ($receipts | Where-Object { $_.task_id -eq "smoke-timeout" -and $_.receipt_type -eq "FAILURE_RECEIPT" -and $_.failure_class -eq "TASK_TIMEOUT" })) { throw "Missing timeout failure receipt" }
if (-not (Test-Path (Join-Path $root "today-console.json"))) { throw "Today console missing" }
if (-not (Test-Path (Join-Path $root "checkpoints\latest.json"))) { throw "Latest checkpoint missing" }
Write-Host "BOSS_BRE_NIGHT_SHIFT_CI_PASS"

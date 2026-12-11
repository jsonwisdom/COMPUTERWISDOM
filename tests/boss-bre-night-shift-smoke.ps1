$ErrorActionPreference = "Stop"
$root = Join-Path $env:RUNNER_TEMP "boss-bre-workers-smoke"
Remove-Item $root -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $root | Out-Null

$index = [ordered]@{
  schema = "COMPUTER_WISDOM_CANONICAL_SYSTEM_INDEX_V1"
  authority_created = $false
  projects = @(
    [ordered]@{
      project_id = "ci-demo"
      status = "ACTIVE"
      exact_commit = $env:GITHUB_SHA
      pending_work = @(
        [ordered]@{ task_id="ci-success-1"; action="STATE_SUMMARY"; objective="first success"; expected_status="GREEN" },
        [ordered]@{ task_id="ci-failure-1"; action="INTENTIONAL_FAILURE"; objective="prove failure receipt"; expected_status="BLOCKED" },
        [ordered]@{ task_id="ci-success-2"; action="STATE_SUMMARY"; objective="prove continuation after failure"; expected_status="GREEN" }
      )
    }
  )
}

$indexPath = Join-Path $root "canonical_system_index.json"
$index | ConvertTo-Json -Depth 20 | Set-Content $indexPath -Encoding UTF8
$queuePath = Join-Path $root "nightshift-queue.json"

if (Test-Path $queuePath) { throw "Queue must not exist before supervisor starts" }

& "$PSScriptRoot\..\scripts\nightshift\boss-bre-night-shift.ps1" -Hours 0.01 -TaskTimeoutSeconds 30 -PollSeconds 1 -QueuePath $queuePath -StateRoot $root -CanonicalIndexPath $indexPath

if (-not (Test-Path $queuePath)) { throw "Ziggy did not create queue" }

$receipts = Get-ChildItem (Join-Path $root "receipts") -Filter "*.json" | ForEach-Object { Get-Content $_.FullName -Raw | ConvertFrom-Json }

if (-not ($receipts | Where-Object { $_.task_id -eq "ci-success-1" -and $_.receipt_type -eq "SUCCESS_RECEIPT" -and $_.status -eq "GREEN" })) { throw "First success missing" }
if (-not ($receipts | Where-Object { $_.task_id -eq "ci-failure-1" -and $_.receipt_type -eq "FAILURE_RECEIPT" -and $_.status -eq "BLOCKED" })) { throw "Failure receipt missing" }
if (-not ($receipts | Where-Object { $_.task_id -eq "ci-success-2" -and $_.receipt_type -eq "SUCCESS_RECEIPT" -and $_.status -eq "GREEN" })) { throw "Continuation after failure missing" }

$queue = @(Get-Content $queuePath -Raw | ConvertFrom-Json)
if (@($queue | Where-Object { -not $_.done }).Count -ne 0) { throw "Queue not fully consumed" }

if (-not (Test-Path (Join-Path $root "today-console.json"))) { throw "Today console missing" }
if (-not (Test-Path (Join-Path $root "checkpoints\latest.json"))) { throw "Latest checkpoint missing" }

Write-Host "GV034_ZIGGY_JOSHUA_CI_PASS"

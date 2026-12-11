$ErrorActionPreference = "Stop"
$root = Join-Path $env:RUNNER_TEMP "gv034-productive-core"
Remove-Item $root -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $root | Out-Null
New-Item -ItemType Directory -Force (Join-Path $root "receipts") | Out-Null
New-Item -ItemType Directory -Force (Join-Path $root "evidence") | Out-Null

$index = [ordered]@{
  schema = "COMPUTER_WISDOM_CANONICAL_SYSTEM_INDEX_V1"
  authority_created = $false
  projects = @(
    [ordered]@{
      project_id = "ci-productive-core"
      status = "ACTIVE"
      exact_commit = $env:GITHUB_SHA
      pending_work = @()
    }
  )
}
$indexPath = Join-Path $root "canonical_system_index.json"
$index | ConvertTo-Json -Depth 20 | Set-Content $indexPath -Encoding UTF8

@{
  receipt_type = "FAILURE_RECEIPT"
  task_id = "historical-failure"
  status = "BLOCKED"
  failure_class = "CI_FIXTURE_FAILURE"
  detail = "Preserved failure requiring review"
} | ConvertTo-Json | Set-Content (Join-Path $root "receipts\historical-failure.json") -Encoding UTF8

Set-Content (Join-Path $root "evidence\unresolved-a.md") "TODO: reconcile source identity before promotion. HOLD: external authority is not established." -Encoding UTF8
Set-Content (Join-Path $root "evidence\unresolved-b.txt") "BLOCKED: replay evidence missing. UNRESOLVED: exact source binding required." -Encoding UTF8

$queuePath = Join-Path $root "nightshift-queue.json"
if (Test-Path $queuePath) { throw "Queue must not exist before productive-core test" }

& "$PSScriptRoot\..\scripts\nightshift\boss-bre-night-shift.ps1" -Hours 0.005 -TaskTimeoutSeconds 30 -PollSeconds 1 -QueuePath $queuePath -StateRoot $root -CanonicalIndexPath $indexPath

if (-not (Test-Path $queuePath)) { throw "Ziggy did not create queue from unresolved state" }

$queue = @(Get-Content $queuePath -Raw | ConvertFrom-Json)
$derived = @($queue | Where-Object { $_.routed_by -eq "ZIGGY" -and $_.task_id -like "AUTO-*" })
if ($derived.Count -lt 3) { throw "Expected at least 3 autonomously derived work orders; got $($derived.Count)" }

$results = @(Get-ChildItem (Join-Path $root "results") -Filter "AUTO-*.json" -File -ErrorAction SilentlyContinue)
if ($results.Count -lt 3) { throw "Expected at least 3 autonomous result products; got $($results.Count)" }

$successReceipts = @(Get-ChildItem (Join-Path $root "receipts") -Filter "SUCCESS_RECEIPT-AUTO-*.json" -File -ErrorAction SilentlyContinue)
if ($successReceipts.Count -lt 3) { throw "Expected at least 3 autonomous success receipts; got $($successReceipts.Count)" }

$checkpoints = @(Get-ChildItem (Join-Path $root "checkpoints") -Filter "*.json" -File -ErrorAction SilentlyContinue | Where-Object { $_.BaseName -match '^\d{6}$' })
if ($checkpoints.Count -lt 3) { throw "Expected at least 3 checkpoints; got $($checkpoints.Count)" }

$before = @($queue | Where-Object { $_.task_id -like "AUTO-*" }).Count
$ziggyAgain = & "$PSScriptRoot\..\scripts\nightshift\ziggy.ps1" -CanonicalIndexPath $indexPath -QueuePath $queuePath -StateRoot $root -DiscoveryBatchSize 25 | ConvertFrom-Json
$queue2 = @(Get-Content $queuePath -Raw | ConvertFrom-Json)
$after = @($queue2 | Where-Object { $_.task_id -like "AUTO-*" }).Count

if ($after -ne $before) { throw "Duplicate autonomous tasks were regenerated: before=$before after=$after" }
if ($ziggyAgain.added -ne 0) { throw "Ziggy should add zero unchanged-source tasks on replay; added=$($ziggyAgain.added)" }

Write-Host "GV034_PRODUCTIVE_CORE_CI_PASS results=$($results.Count) receipts=$($successReceipts.Count) checkpoints=$($checkpoints.Count)"

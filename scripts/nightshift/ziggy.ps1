param(
  [string]$CanonicalIndexPath = ".\canonical_system_index.json",
  [string]$QueuePath = ".\nightshift-queue.json",
  [string]$StateRoot = "."
)
$ErrorActionPreference = "Stop"

if (-not (Test-Path $CanonicalIndexPath)) {
  Write-Error "CANONICAL_INDEX_MISSING: $CanonicalIndexPath"
  exit 21
}

$index = Get-Content $CanonicalIndexPath -Raw | ConvertFrom-Json
if (-not $index.projects) {
  Write-Error "CANONICAL_INDEX_INVALID: projects missing"
  exit 22
}

$workDir = Join-Path $StateRoot "work-orders"
$receiptDir = Join-Path $StateRoot "receipts"
New-Item -ItemType Directory -Force $workDir | Out-Null

$existingQueue = @()
if (Test-Path $QueuePath) {
  try { $existingQueue = @(Get-Content $QueuePath -Raw | ConvertFrom-Json) } catch { $existingQueue = @() }
}

$completedIds = @{}
if (Test-Path $receiptDir) {
  Get-ChildItem $receiptDir -Filter "*.json" -File -ErrorAction SilentlyContinue | ForEach-Object {
    try {
      $r = Get-Content $_.FullName -Raw | ConvertFrom-Json
      if ($r.task_id -and $r.receipt_type -in @("SUCCESS_RECEIPT","FAILURE_RECEIPT")) {
        $completedIds[[string]$r.task_id] = $true
      }
    } catch {}
  }
}

$queue = @($existingQueue)
$added = 0
foreach ($project in @($index.projects)) {
  if ($project.status -ne "ACTIVE") { continue }

  foreach ($work in @($project.pending_work)) {
    $taskId = [string]$work.task_id
    if (-not $taskId) { continue }
    if ($completedIds.ContainsKey($taskId)) { continue }
    if ($queue | Where-Object { $_.task_id -eq $taskId }) { continue }

    $workOrder = [ordered]@{
      task_id = $taskId
      project = [string]$project.project_id
      action = [string]$work.action
      objective = [string]$work.objective
      exact_commit = [string]$project.exact_commit
      expected_status = [string]$work.expected_status
      authority_created = $false
    }

    $workPath = Join-Path $workDir "$taskId.json"
    $workOrder | ConvertTo-Json -Depth 20 | Set-Content $workPath -Encoding UTF8

    $queue += [pscustomobject]@{
      task_id = $taskId
      script = (Join-Path $PSScriptRoot "joshua.ps1")
      arguments = @("-WorkOrderPath",$workPath,"-StateRoot",$StateRoot)
      done = $false
      routed_by = "ZIGGY"
    }
    $added++
  }
}

$queue | ConvertTo-Json -Depth 30 | Set-Content $QueuePath -Encoding UTF8

[ordered]@{
  ziggy_status = "ROUTED"
  recovered_projects = @($index.projects | Where-Object { $_.status -eq "ACTIVE" } | ForEach-Object { $_.project_id })
  queue_count = @($queue | Where-Object { -not $_.done }).Count
  added = $added
  timestamp = (Get-Date -Format o)
} | ConvertTo-Json -Depth 20

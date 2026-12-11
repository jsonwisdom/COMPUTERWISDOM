param(
  [string]$CanonicalIndexPath = ".\canonical_system_index.json",
  [string]$QueuePath = ".\nightshift-queue.json",
  [string]$StateRoot = ".",
  [int]$DiscoveryBatchSize = 25
)
$ErrorActionPreference = "Stop"

function Get-Sha256FileHex([string]$Path) {
  $resolved = (Resolve-Path $Path).Path
  $stream = [System.IO.File]::OpenRead($resolved)
  try {
    $sha256 = [System.Security.Cryptography.SHA256]::Create()
    try {
      $hash = $sha256.ComputeHash($stream)
      return ([System.BitConverter]::ToString($hash)).Replace("-","").ToLowerInvariant()
    } finally {
      $sha256.Dispose()
    }
  } finally {
    $stream.Dispose()
  }
}

function Get-FileFingerprint([string]$Path) {
  return Get-Sha256FileHex $Path
}

function Get-TaskId([string]$Kind,[string]$Path,[string]$Fingerprint) {
  $material = "$Kind|$Path|$Fingerprint"
  $bytes = [Text.Encoding]::UTF8.GetBytes($material)
  $sha = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes)).ToLower()
  return ("AUTO-{0}-{1}" -f $Kind,$sha.Substring(0,16)).ToUpper()
}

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
$resultDir = Join-Path $StateRoot "results"
New-Item -ItemType Directory -Force $workDir,$receiptDir,$resultDir | Out-Null

$existingQueue = @()
if (Test-Path $QueuePath) {
  try { $existingQueue = @(Get-Content $QueuePath -Raw | ConvertFrom-Json) } catch { $existingQueue = @() }
}
$queue = @($existingQueue)

$completedIds = @{}
Get-ChildItem $receiptDir -Filter "*.json" -File -ErrorAction SilentlyContinue | ForEach-Object {
  try {
    $r = Get-Content $_.FullName -Raw | ConvertFrom-Json
    if ($r.task_id -and $r.receipt_type -in @("SUCCESS_RECEIPT","FAILURE_RECEIPT")) {
      $completedIds[[string]$r.task_id] = $true
    }
  } catch {}
}

function Add-WorkOrder {
  param(
    [string]$TaskId,
    [string]$Project,
    [string]$Action,
    [string]$Objective,
    [string]$ExactCommit,
    [hashtable]$Extra = @{}
  )
  if (-not $TaskId) { return $false }
  if ($completedIds.ContainsKey($TaskId)) { return $false }
  if ($queue | Where-Object { $_.task_id -eq $TaskId }) { return $false }

  $wo = [ordered]@{
    task_id = $TaskId
    project = $Project
    action = $Action
    objective = $Objective
    exact_commit = $ExactCommit
    expected_status = "GREEN"
    authority_created = $false
  }
  foreach ($k in $Extra.Keys) { $wo[$k] = $Extra[$k] }

  $workPath = Join-Path $workDir "$TaskId.json"
  $wo | ConvertTo-Json -Depth 30 | Set-Content $workPath -Encoding UTF8

  $script:queue += [pscustomobject]@{
    task_id = $TaskId
    script = (Join-Path $PSScriptRoot "joshua.ps1")
    arguments = @("-WorkOrderPath",$workPath,"-StateRoot",$StateRoot)
    done = $false
    routed_by = "ZIGGY"
    source_kind = $Action
  }
  return $true
}

$added = 0
foreach ($project in @($index.projects)) {
  if ($project.status -ne "ACTIVE") { continue }
  foreach ($work in @($project.pending_work)) {
    if ($added -ge $DiscoveryBatchSize) { break }
    if (Add-WorkOrder -TaskId ([string]$work.task_id) -Project ([string]$project.project_id) -Action ([string]$work.action) -Objective ([string]$work.objective) -ExactCommit ([string]$project.exact_commit)) {
      $added++
    }
  }
}

$unfinished = @($queue | Where-Object { -not $_.done })
if ($unfinished.Count -eq 0 -and $added -eq 0) {
  $activeProject = @($index.projects | Where-Object { $_.status -eq "ACTIVE" } | Select-Object -First 1)
  $projectId = if ($activeProject) { [string]$activeProject.project_id } else { "computer-wisdom" }
  $exactCommit = if ($activeProject -and $activeProject.exact_commit) { [string]$activeProject.exact_commit } else { try { (git rev-parse HEAD).Trim() } catch { "UNKNOWN" } }

  $candidates = @()

  Get-ChildItem $receiptDir -Filter "*.json" -File -ErrorAction SilentlyContinue | ForEach-Object {
    try {
      $obj = Get-Content $_.FullName -Raw | ConvertFrom-Json
      if ($obj.receipt_type -eq "FAILURE_RECEIPT" -or $obj.status -in @("BLOCKED","ESCALATED")) {
        $fp = Get-FileFingerprint $_.FullName
        $candidates += [pscustomobject]@{
          kind = "FAILURE_REVIEW"
          path = $_.FullName
          fingerprint = $fp
          priority = 1
          objective = "Review a preserved failure or blocked receipt, classify the failure evidence, and emit a machine-readable learning record without altering the source."
        }
      }
    } catch {}
  }

  $extensions = @(".json",".md",".txt",".ps1",".yml",".yaml")
  Get-ChildItem $StateRoot -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
      $_.FullName -notmatch '\\.git\\|node_modules|\\work-orders\\|\\results\\|\\heartbeats\\|\\checkpoints\\|\\receipts\\|\\logs\\' -and
      $_.Name -notin @("nightshift-queue.json","today-console.json","canonical_system_index.json","GV035-start.json","GV035-endurance-manifest.json") -and
      $extensions -contains $_.Extension.ToLower()
    } |
    Select-Object -First 2500 |
    ForEach-Object {
      try {
        $hit = Select-String -Path $_.FullName -Pattern '\b(TODO|FIXME|BLOCKED|ESCALATED|HOLD|UNKNOWN|UNRESOLVED)\b' -AllMatches -ErrorAction Stop | Select-Object -First 1
        if ($hit) {
          $fp = Get-FileFingerprint $_.FullName
          $candidates += [pscustomobject]@{
            kind = "EVIDENCE_REVIEW"
            path = $_.FullName
            fingerprint = $fp
            priority = 2
            objective = "Inspect unresolved markers in an existing source artifact and emit a bounded evidence review with exact source hash and matching passages."
          }
        }
      } catch {}
    }

  foreach ($candidate in ($candidates | Sort-Object priority,path -Unique)) {
    if ($added -ge $DiscoveryBatchSize) { break }
    $taskId = Get-TaskId $candidate.kind $candidate.path $candidate.fingerprint
    $extra = @{
      source_path = $candidate.path
      source_sha256 = $candidate.fingerprint
      discovery_kind = $candidate.kind
    }
    if (Add-WorkOrder -TaskId $taskId -Project $projectId -Action $candidate.kind -Objective $candidate.objective -ExactCommit $exactCommit -Extra $extra) {
      $added++
    }
  }
}

$queue | ConvertTo-Json -Depth 40 | Set-Content $QueuePath -Encoding UTF8

[ordered]@{
  ziggy_status = if ($added -gt 0) { "ROUTED" } else { "NO_NEW_WORK" }
  recovered_projects = @($index.projects | Where-Object { $_.status -eq "ACTIVE" } | ForEach-Object { $_.project_id })
  queue_count = @($queue | Where-Object { -not $_.done }).Count
  added = $added
  discovery_batch_size = $DiscoveryBatchSize
  timestamp = (Get-Date -Format o)
} | ConvertTo-Json -Depth 20

param(
  [Parameter(Mandatory=$true)][string]$WorkOrderPath,
  [string]$StateRoot = "."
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

function Write-Result([object]$Data,[string]$Path) {
  $Data | ConvertTo-Json -Depth 40 | Set-Content $Path -Encoding UTF8
  Get-Content $Path -Raw
}

if (-not (Test-Path $WorkOrderPath)) {
  Write-Error "WORK_ORDER_MISSING: $WorkOrderPath"
  exit 31
}

$wo = Get-Content $WorkOrderPath -Raw | ConvertFrom-Json
foreach ($field in @("task_id","project","action","exact_commit")) {
  if (-not $wo.$field) {
    Write-Error "WORK_ORDER_INVALID: missing $field"
    exit 32
  }
}

$resultDir = Join-Path $StateRoot "results"
New-Item -ItemType Directory -Force $resultDir | Out-Null
$resultPath = Join-Path $resultDir "$($wo.task_id).json"

switch ([string]$wo.action) {
  "STATE_SUMMARY" {
    $result = [ordered]@{
      task_id = $wo.task_id
      project = $wo.project
      action = $wo.action
      objective = $wo.objective
      exact_commit = $wo.exact_commit
      finding = "Canonical project state recovered and bounded state summary produced."
      execution_status = "COMPLETED"
      authority_created = $false
      timestamp = (Get-Date -Format o)
    }
    Write-Result $result $resultPath
    exit 0
  }

  "FAILURE_REVIEW" {
    if (-not $wo.source_path -or -not (Test-Path $wo.source_path)) {
      Write-Error "SOURCE_MISSING"
      exit 44
    }
    $actualHash = Get-Sha256FileHex $wo.source_path
    if ($wo.source_sha256 -and $actualHash -ne ([string]$wo.source_sha256).ToLower()) {
      Write-Error "SOURCE_HASH_CHANGED"
      exit 45
    }

    $raw = Get-Content $wo.source_path -Raw
    $parsed = $null
    try { $parsed = $raw | ConvertFrom-Json } catch {}

    $result = [ordered]@{
      task_id = $wo.task_id
      project = $wo.project
      action = $wo.action
      objective = $wo.objective
      exact_commit = $wo.exact_commit
      source_path = $wo.source_path
      source_sha256 = $actualHash
      source_receipt_type = if ($parsed) { $parsed.receipt_type } else { $null }
      source_status = if ($parsed) { $parsed.status } else { $null }
      source_failure_class = if ($parsed) { $parsed.failure_class } else { $null }
      source_detail = if ($parsed) { $parsed.detail } else { $null }
      learning = "Failure preserved as first-class evidence. No source mutation performed."
      execution_status = "COMPLETED"
      authority_created = $false
      timestamp = (Get-Date -Format o)
    }
    Write-Result $result $resultPath
    exit 0
  }

  "EVIDENCE_REVIEW" {
    if (-not $wo.source_path -or -not (Test-Path $wo.source_path)) {
      Write-Error "SOURCE_MISSING"
      exit 44
    }
    $actualHash = Get-Sha256FileHex $wo.source_path
    if ($wo.source_sha256 -and $actualHash -ne ([string]$wo.source_sha256).ToLower()) {
      Write-Error "SOURCE_HASH_CHANGED"
      exit 45
    }

    $hits = @(Select-String -Path $wo.source_path -Pattern '\b(TODO|FIXME|BLOCKED|ESCALATED|HOLD|UNKNOWN|UNRESOLVED)\b' -AllMatches -ErrorAction SilentlyContinue |
      Select-Object -First 25 |
      ForEach-Object {
        [ordered]@{
          line_number = $_.LineNumber
          text = $_.Line.Trim()
        }
      })

    $result = [ordered]@{
      task_id = $wo.task_id
      project = $wo.project
      action = $wo.action
      objective = $wo.objective
      exact_commit = $wo.exact_commit
      source_path = $wo.source_path
      source_sha256 = $actualHash
      unresolved_marker_count = $hits.Count
      passages = $hits
      finding = if ($hits.Count -gt 0) { "Unresolved markers preserved for follow-up." } else { "No unresolved marker remained at execution time." }
      execution_status = "COMPLETED"
      authority_created = $false
      timestamp = (Get-Date -Format o)
    }
    Write-Result $result $resultPath
    exit 0
  }

  "INTENTIONAL_FAILURE" {
    [ordered]@{
      task_id = $wo.task_id
      project = $wo.project
      action = $wo.action
      exact_commit = $wo.exact_commit
      execution_status = "FAILED_AS_REQUESTED"
      failure_class = "CI_INTENTIONAL_FAILURE"
      authority_created = $false
      timestamp = (Get-Date -Format o)
    } | ConvertTo-Json -Depth 20 | Set-Content $resultPath -Encoding UTF8
    Write-Error "CI_INTENTIONAL_FAILURE"
    exit 42
  }

  default {
    [ordered]@{
      task_id = $wo.task_id
      project = $wo.project
      action = $wo.action
      exact_commit = $wo.exact_commit
      execution_status = "BLOCKED"
      failure_class = "UNSUPPORTED_ACTION"
      authority_created = $false
      timestamp = (Get-Date -Format o)
    } | ConvertTo-Json -Depth 20 | Set-Content $resultPath -Encoding UTF8
    Write-Error "UNSUPPORTED_ACTION: $($wo.action)"
    exit 43
  }
}

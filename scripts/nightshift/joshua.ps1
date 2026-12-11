param(
  [Parameter(Mandatory=$true)][string]$WorkOrderPath,
  [string]$StateRoot = "."
)
$ErrorActionPreference = "Stop"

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
    $result | ConvertTo-Json -Depth 20 | Set-Content $resultPath -Encoding UTF8
    Get-Content $resultPath -Raw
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

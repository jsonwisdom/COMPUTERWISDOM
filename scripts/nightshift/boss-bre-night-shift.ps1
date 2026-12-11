param(
  [double]$Hours = 8,
  [int]$TaskTimeoutSeconds = 1200,
  [int]$PollSeconds = 60,
  [string]$QueuePath = ".\nightshift-queue.json",
  [string]$StateRoot = ".",
  [string]$CanonicalIndexPath = ".\canonical_system_index.json"
)
$ErrorActionPreference = "Stop"
$start = Get-Date
$deadline = $start.AddHours($Hours)
$receiptDir = Join-Path $StateRoot "receipts"
$checkpointDir = Join-Path $StateRoot "checkpoints"
$logDir = Join-Path $StateRoot "logs"
New-Item -ItemType Directory -Force $receiptDir,$checkpointDir,$logDir | Out-Null

function Write-Receipt([hashtable]$r) {
  $json = $r | ConvertTo-Json -Depth 50
  $sha = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($json))).ToLower()
  $r.receipt_sha256 = "sha256:$sha"
  $path = Join-Path $receiptDir ("{0}-{1}-{2}.json" -f $r.receipt_type,$r.task_id,(Get-Date -Format "yyyyMMddHHmmssfff"))
  $r | ConvertTo-Json -Depth 50 | Set-Content $path -Encoding UTF8
  return $r
}
function Checkpoint([hashtable]$r) {
  & "$PSScriptRoot\atomic-checkpoint.ps1" -Data $r -CheckpointDir $checkpointDir | Out-Null
}
function Next-Task {
  if (-not (Test-Path $QueuePath)) { return $null }
  @(Get-Content $QueuePath -Raw | ConvertFrom-Json) | Where-Object { -not $_.done } | Select-Object -First 1
}
function Route-With-Ziggy {
  try {
    & "$PSScriptRoot\ziggy.ps1" -CanonicalIndexPath $CanonicalIndexPath -QueuePath $QueuePath -StateRoot $StateRoot | Out-Null
    return $true
  } catch {
    $commit = if ($env:GITHUB_SHA) { $env:GITHUB_SHA } else { try { (git rev-parse HEAD).Trim() } catch { "UNKNOWN" } }
    $r = Write-Receipt @{
      receipt_type="FAILURE_RECEIPT"; task_id="ZIGGY-ROUTING"; status="ESCALATED";
      failure_class="ZIGGY_ROUTING_FAILURE"; detail=$_.Exception.Message; timestamp=(Get-Date -Format o);
      exact_commit=$commit; authority_created=$false
    }
    Checkpoint $r
    return $false
  }
}

while ((Get-Date) -lt $deadline) {
  $task = Next-Task
  if (-not $task) {
    $routed = Route-With-Ziggy
    if (-not $routed) { Start-Sleep -Seconds $PollSeconds; continue }
    $task = Next-Task
    if (-not $task) { Start-Sleep -Seconds $PollSeconds; continue }
  }

  $taskId = [string]$task.task_id
  $status = "BLOCKED"
  $failureClass = $null
  $detail = $null

  try {
    if (-not $task.script) { throw "Task missing script" }
    $script = Resolve-Path ([string]$task.script)
    $out = Join-Path $logDir "$taskId.out.log"
    $err = Join-Path $logDir "$taskId.err.log"
    $args = @('-NoProfile','-ExecutionPolicy','Bypass','-File',$script.Path)
    if ($task.arguments) { $args += @($task.arguments) }
    $workerExe = (Get-Command pwsh.exe -ErrorAction Stop).Source
    $p = Start-Process $workerExe -ArgumentList $args -RedirectStandardOutput $out -RedirectStandardError $err -WindowStyle Hidden -PassThru
    $finished = $p.WaitForExit($TaskTimeoutSeconds * 1000)
    if (-not $finished) {
      taskkill.exe /PID $p.Id /T /F | Out-Null
      $failureClass = "TASK_TIMEOUT"
    } elseif ($p.ExitCode -ne 0) {
      $failureClass = "NONZERO_EXIT"
      $detail = "ExitCode=$($p.ExitCode)"
    } else {
      $status = "GREEN"
    }
  } catch {
    $failureClass = "UNHANDLED_EXCEPTION"
    $detail = $_.Exception.Message
  }

  $commit = if ($env:GITHUB_SHA) { $env:GITHUB_SHA } else { try { (git rev-parse HEAD).Trim() } catch { "UNKNOWN" } }
  $receiptType = if ($status -eq "GREEN") { "SUCCESS_RECEIPT" } else { "FAILURE_RECEIPT" }
  $r = Write-Receipt @{
    receipt_type=$receiptType; task_id=$taskId; status=$status;
    failure_class=$failureClass; detail=$detail; timestamp=(Get-Date -Format o);
    exact_commit=$commit; authority_created=$false
  }
  Checkpoint $r

  $queue = @(Get-Content $QueuePath -Raw | ConvertFrom-Json)
  foreach ($x in $queue) {
    if ($x.task_id -eq $taskId) {
      $x.done = $true
      if ($x.PSObject.Properties.Name -contains "final_status") {
        $x.final_status = $status
      } else {
        $x | Add-Member -NotePropertyName "final_status" -NotePropertyValue $status
      }
    }
  }
  $queue | ConvertTo-Json -Depth 30 | Set-Content $QueuePath -Encoding UTF8
}

$commit = if ($env:GITHUB_SHA) { $env:GITHUB_SHA } else { try { (git rev-parse HEAD).Trim() } catch { "UNKNOWN" } }
$r = Write-Receipt @{
  receipt_type="SHIFT_RECEIPT"; task_id="night-shift"; status="SHIFT_COMPLETE";
  timestamp=(Get-Date -Format o); started_at=$start.ToString("o"); ended_at=(Get-Date -Format o);
  exact_commit=$commit; authority_created=$false
}
Checkpoint $r
& "$PSScriptRoot\build-today-console.ps1" -ReceiptDir $receiptDir -OutputPath (Join-Path $StateRoot "today-console.json") | Out-Null

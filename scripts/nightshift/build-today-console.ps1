param(
  [string]$ReceiptDir = ".\receipts",
  [string]$OutputPath = ".\today-console.json"
)
$ErrorActionPreference = "Stop"
$items = @()
if (Test-Path $ReceiptDir) {
  Get-ChildItem $ReceiptDir -Filter "*.json" -File | Sort-Object LastWriteTime |
    ForEach-Object {
      try {
        $r = Get-Content $_.FullName -Raw | ConvertFrom-Json
        $items += [pscustomobject]@{
          task_id = $r.task_id
          status = $r.status
          receipt_type = $r.receipt_type
          failure_class = $r.failure_class
          timestamp = $r.timestamp
          exact_commit = $r.exact_commit
        }
      } catch {}
    }
}
$console = [ordered]@{
  generated_at = (Get-Date -Format o)
  completed = @($items | Where-Object { $_.status -eq "GREEN" })
  blocked = @($items | Where-Object { $_.status -eq "BLOCKED" })
  escalated = @($items | Where-Object { $_.status -eq "ESCALATED" })
  all = $items
}
$console | ConvertTo-Json -Depth 50 | Set-Content $OutputPath -Encoding UTF8
Get-Content $OutputPath -Raw

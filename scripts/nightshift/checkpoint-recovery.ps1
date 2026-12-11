param([string]$CheckpointDir = ".\checkpoints")
$ErrorActionPreference = "Stop"
if (-not (Test-Path $CheckpointDir)) { Write-Output "{}"; exit 0 }
$files = Get-ChildItem $CheckpointDir -Filter "*.json" -File |
  Where-Object { $_.BaseName -match '^\d{6}$' } |
  Sort-Object BaseName -Descending
foreach ($f in $files) {
  try {
    $obj = Get-Content $f.FullName -Raw | ConvertFrom-Json
    if ($obj.receipt_sha256 -and $obj.exact_commit -and $obj.status) {
      $obj | ConvertTo-Json -Depth 50
      exit 0
    }
  } catch {}
}
Write-Output "{}"

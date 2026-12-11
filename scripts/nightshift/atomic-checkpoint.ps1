param(
  [Parameter(Mandatory=$true)][object]$Data,
  [string]$CheckpointDir = ".\checkpoints"
)
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force $CheckpointDir | Out-Null
$existing = Get-ChildItem $CheckpointDir -Filter "*.json" -File -ErrorAction SilentlyContinue |
  Where-Object { $_.BaseName -match '^\d{6}$' } | Sort-Object BaseName
$next = if ($existing) { ([int]$existing[-1].BaseName) + 1 } else { 1 }
$name = "{0:D6}.json" -f $next
$tmp = Join-Path $CheckpointDir "$name.next"
$final = Join-Path $CheckpointDir $name
$latestTmp = Join-Path $CheckpointDir "latest.next.json"
$latest = Join-Path $CheckpointDir "latest.json"
$Data | ConvertTo-Json -Depth 50 | Set-Content $tmp -Encoding UTF8
$null = Get-Content $tmp -Raw | ConvertFrom-Json
Move-Item $tmp $final -Force
@{ checkpoint = $name; written_at = (Get-Date -Format o) } |
  ConvertTo-Json | Set-Content $latestTmp -Encoding UTF8
$null = Get-Content $latestTmp -Raw | ConvertFrom-Json
Move-Item $latestTmp $latest -Force
Write-Output $final

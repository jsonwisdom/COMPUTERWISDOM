# ALMS057 — authenticated replay handoff
Authority: false. Production HOLD. This is the exact ALMS056-R1 local reference, not a deployed D1 adapter.

## Recover the private fixture
Use the existing authorized Wrangler session. No new bucket, token, or Worker is required. From this directory, in PowerShell:

```powershell
$h = "5373fd2f6dac7bdc67cbd3e72478b6388bf86dee5f32db4c34ffebb38649f150"
wrangler r2 object get "cw-ooda-ci-first-receipts/alms049/$h.json" --remote --file ALMS049-authentic-receipt.json
if ($LASTEXITCODE -ne 0) { throw "R2 recovery failed" }
if ((Get-FileHash ALMS049-authentic-receipt.json -Algorithm SHA256).Hash -ne $h) { throw "Integrity failure" }
python -m unittest -v test_replay
if ($LASTEXITCODE -ne 0) { throw "Regression failure" }
python test_replay.py
```

The receipt remains in R2 and is ignored locally. Do not commit it, disclose credentials, or substitute synthetic evidence. The exact fixture contains 7 document records and 7 linked findings; SHA-256 verification does not reauthenticate the original PDFs or prove the findings. Independent factual implementation remains UNKNOWN.

## Verified local baseline
- kernel.py SHA-256: 54ec112b0e9957471e5c257c498098e5387d4ed27b3468e431d07b201065152e
- test_replay.py SHA-256: 2cf10aac1703e2cc4717af0faf39cab65f6ede4a815237025b5819e9995eca97
- Fresh local run: 9/9 tests passed; 30/30 cold/warm outputs identical.
- Local SQLite trust boundary: coordinated result/digest tampering remains possible.
- No network or model-token savings measured by local replay.

## Integration boundary
The previously observed deployed watchdog bindings are MASTER_DB, MASTER_EVIDENCE and CW_RECEIPTS. The actual deployed watchdog source was not located in the checked master/runtime branch trees. Do not create another watchdog or modify production bindings to compensate. Recover the actual deployed source and schema, then add a read-only shadow replay adapter and isolated integration tests before any production cutover. This commit does not enable workflows, merge, deploy, or write to Cloudflare.

CI FIRST. 60/25/10/5. Seven-cycle OODA. Jason final authority.

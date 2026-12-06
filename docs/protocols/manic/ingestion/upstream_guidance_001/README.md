# UPSTREAM_GUIDANCE_001 — CI-FIRST bounded evidence gate

Uses existing COMPUTERWISDOM MANIC ingestion and witness protocol, not a second evidence engine.
Source cutoff: **2016-12-08 16:53, timezone unverified**. Original government custodian searches have not been completed.

## Evidence and scope
- ODNI 2016-12-08 PDB postponement was communicated by Deputy Director / PDB; upstream originator and authorizing document remain unlocated.
- G01–G05 are all OPEN; recovery objective count 0/5; calendar closure credit 0.
- Cloudflare R2 CI bucket: first 5,000 object keys examined, pagination *not* exhausted; names are not document contents.
- Cloudflare D1: four databases' schemas inspected; government record repositories were not searched.
- A qualifying negative response requires written provenance from a **named government custodian**, bounded search scope, date, exact response, and completed search. It advances *search provenance*, not substantive authority.
- No original 2016 or declassified evidence bytes independently hashed by this adapter.

## CP161 / BUILD 024.7 boundary
Local synthetic tests are **not independent verification**. Independent review needs an actual distinct reviewer, read-only access to evidence, independently reproduced artifact SHA-256, discrepancies logged, and no production authority.
Global Sync continuity remains UNKNOWN; security review PENDING; feature freeze RETAINED; production promotion BLOCKED.
Historical **1,890 obligation-days (Dec 5)** and conditional **1,897 (Dec 6)** are *not* current legal findings.

## Replay
```sh
node docs/protocols/manic/ingestion/upstream_guidance_001/test.js
node docs/protocols/manic/ingestion/upstream_guidance_001/validate.js docs/protocols/manic/ingestion/upstream_guidance_001/status.json
```
No network, no evidence ingestion, no writes in tests. New primary evidence requires a separate verified update and human authority gate.

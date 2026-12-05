# VIPER × Double OODA × Computer Wisdom — candidate integration

Status: STAGED / HOLD. Authority: false. No deployment, publication or automatic runtime promotion.

## Existing rails, not new infrastructure
- AL supplies bounded doctrine; COMPUTERWISDOM verifies; JOY protects continuity; ENS is display-only; ALMS stores receipts.
- Confirmed repository sources: `docs/PURPOSE.md`, `docs/three_repo_proof_stack_v1.md`, `docs/alms_fetch_spec_v1.md`, `docs/constitutional_index_v1.md`.
- GitHub PR #165 merged 2026-05-31; `alms/ALMS_REPLAY_MEMORY_9_ROUTE_V0_1.md` still reports it queued. Treat this document as stale, NOT as proof of runtime activation.
- Read-only Cloudflare R2 inventory shows existing evidence buckets. No R2 objects, Workers, schedules, keys or permissions were altered.

## Required per-cycle artifacts
`EVIDENCE.json`, `GRAPH.json`, `CONTRADICTIONS.json`, `LESSONS.json`, `METRICS.json`, `CHANGELOG.md`, `REPORT.md`, `RECEIPT.json`, `SHA256SUMS.txt`.

## Gate sequence
1. CI-FIRST: fetch prior sealed cycle. If absent, bootstrap with explicit HOLD; never retroactively invent 45 receipts.
2. Retrieve exact source bytes and record URL, retrieval date, provenance and claim-level evidence IDs.
3. Authenticate edges with independently identifiable objects, no surname/geographic inference.
4. Preserve contradiction status, competing explanations, negative evidence and historical corrections.
5. Report and log actual operations, human-review cost, failed tests, source coverage and unresolved edges. Unknown measurements remain null.
6. Seal exact file bytes using SHA-256, excluding the checksum manifest itself.
7. Independently replay: hash validation, schema, source references, duplicate identifiers, contradictory claims, tamper fixtures, version diff. GitHub commit and R2 are separate witnesses.
8. PATCH = verified correction; MINOR = independently replayed authenticated relationship; MAJOR = tested architectural change; otherwise HOLD.

## Cloudflare boundary
Use an existing R2 evidence bucket only after retention/access and object-key policy review. Future Workers may read and verify; no live writes, secrets, runtime upgrades or cron activation authorized here. Avoid public release of nonpublic records.

## Current disposition
Local baseline archive was produced in this conversation, ZIP SHA-256:
`c71d331dfea537e81de6c72fea3e5e991a1eb705971b13f5271dcf7014de88c6`.
Its contents and historical Minnesota evidence must be independently imported and verified before any repository or runtime promotion. This branch contains an implementation candidate, not proof of historical recovery.

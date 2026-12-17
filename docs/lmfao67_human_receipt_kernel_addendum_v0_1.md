# LMFAO67 — Human Receipt addendum to Replay Kernel V0.1

**Status: REVIEW_CANDIDATE · authority=false · PRODUCTION=HOLD**

This change supplements, but does not alter, the existing locked constitutional baseline or the proposed `REPLAY_KERNEL_V0_1` specification. It is an **Observation-layer adapter**, not a replacement of the four kernels.

Source-bound GitHub material:
- `docs/replay_kernel_v0_1.md` (pre-change blob SHA `611c3ed6ee0ba8355d8e7f721921a2fed9c41473`)
- `schemas/ers.v0_1.schema.json` (pre-change blob SHA `144fa4fba0cb7cb9772de9a609b51496b1a35b44`)
- `docs/computer_wisdom_constitutional_baseline_v1.md` (LOCKED; pre-change blob SHA `c6e5467bc25a742711693267a2f46fb7421dc71c`)

## Contract

`scripts/kernel/lmfao67_human_receipt_v0_1.py` accepts a local, preferably redacted JSON object:

```json
{"artifacts":[],"human_receipts":[{"case_id":"sample","start_utc":"2026-04-06T00:00:00.000Z","end_utc":"2026-12-12T00:00:00.000Z"}]}
```

Example: `python3 scripts/kernel/lmfao67_human_receipt_v0_1.py --input example.json`.

- Strictly validates replay-critical ERS V0.1 fields, the V1 constitutional root, and `authority=false`.
- Preserves replay order: timestamp UTC ascending, artifact ID ascending, hash ascending.
- Emits a domain-separated SHA-256 over deterministic, compact, sorted-key UTF-8 JSON. **This adapter output hash is not source authenticity, a signature, RFC8785/JCS conformance, or an external trust anchor.**
- `elapsed_microseconds` is derived by exact datetime subtraction; never inferred to be agency fault or documented human work.
- `documented_labor_seconds`, `documented_damages_cents`, and `received_remedy_cents` are nullable nonnegative integer quantities, not estimates.
- `unremedied_monetary_cents = damages - received_remedy` only when both are known. Unknown = `null`, not zero. Negative results signal possible discrepancies and must not be suppressed.
- Claims of a verified remedy require a source reference and primary-byte evidence classification. Actual payment authentication remains a **separate HOLD gate**.
- `external_causation_established=false`, `authority=false`, `truth_adjudicated=false` are non-authority defaults. They do not assert wrongdoing is disproven.

## Human gate and existing system protections

No recipient identity, case records, secrets, claims of misconduct, payment evidence, or private filings are included here. The script does no network, credential operation, signing, spending, deletion, publication, or deployment.

Existing ALMS, HEX64, and JMath engines are unchanged. Missing primary source bytes, missing original E009 proof, measured avoidable labor, provider causation, and verified remedy remain **HOLD**.

This review addendum does not assert a Grok revised-skill archive match; the unrecovered `719723c1…12dc5` archive remains separately held.

**Jason retains final merge and production authority.**

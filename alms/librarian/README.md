# ALMS Purposeful Librarian 001 — Constitutional Differences

**Status:** local experimental implementation. **AUTHORITY=false.** The existing ALMS 9-route memory and its merge gate are unchanged. COMMS 012 is untouched.

## Purpose
Make a bounded document corpus queryable and detect conflicts without inventing findings. This is an ALMS-compatible *child reader* and does not replace the ALMS receipt ledger.

Seven logical functions: Recover -> Classify -> Relate -> Contradict -> Construct -> Verify -> Inherit. They are deterministic stages, **not autonomous agents** or independent custodians.

## Run
Requires Node.js 22+, no NPM dependencies.

    node --test alms/librarian/tests/librarian.test.mjs
    node alms/librarian/librarian.mjs alms/librarian/fixtures.json ./librarian-output

The second command writes pulse-0001.json and history.json to a local directory. Each subsequent run increments the checkpoint.

Search the verified local index without regenerating a pulse:

    node alms/librarian/librarian.mjs --query ./librarian-output council-A

Search returns provenance pointers, hashes and disposition, never verdicts. It checks local checkpoint history and stored report integrity before displaying results. Inputs are read-only. Reports are metadata only; they contain hashes and provenance pointers, not original source bodies.

## Input fields
JSON array. Each artifact requires:
- id: unique stable identifier
- source: exact provenance pointer, not a claim of authority
- revision: immutable observed source revision
- content: exact UTF-8 content to hash

Optional: title, claimed_sha256, claim_id, scope, valid_from, valid_to (YYYY-MM-DD), disposition (PASS|FAIL|HOLD|UNKNOWN), value, unit, denominator, links.

A separate third CLI argument can supply golden-vectors.json, an object mapping artifact IDs to expected SHA-256 strings. **Golden vectors must be independently established**; a self-supplied expected hash is not a signature.

## Contradiction rules
- Same source+revision with different bytes => SAME_REVISION_DIFFERENT_BYTES.
- Claimed hash mismatch => SOURCE_HASH_MISMATCH.
- Golden vector mismatch => GOLDEN_VECTOR_MISMATCH.
- Same claim+scope with overlapping valid time: conflicting PASS/FAIL/HOLD => DISPOSITION_CONFLICT.
- Same claim+scope+overlapping time: different numerical values with equal unit and denominator => VALUE_CONFLICT.
- Nonoverlapping time => update, not contradiction.
- Different scope => do not equate.
- Different denominator or unit => noncomparable, not contradiction.
- Missing claim identity => no semantic inference.

Outputs preserve both provenance pointers. Flags are **candidates, not judgments**. Political/government claims receive no privileged authority, credibility ranking or automated decision.

## Durability and limitations
Local append-only SHA-256 checkpoint linkage and atomic file replacement; single writer only. This is not external notarization, independent attestation, authenticated source provenance, Merkle consistency proof, or durable fsync-backed transactionality. The source body is NOT stored in the output; preserve original bytes separately.

An adversary who can edit local files can rewrite history. Do not store secrets, personal private files or privileged government records in public GitHub fixtures. Do not deploy the Librarian on Cloudflare until private storage, access controls and an explicit human deployment decision exist.

## Cloudflare fit (design only)
- Workers: authenticated query API / UI (not created)
- D1: metadata and contradiction flags (not created)
- R2: private evidence bytes (not created)
- No direct Cloudflare account mutations, spend or publication are part of 001.

## Acceptance
Run the tests, then inspect local pulse and checkpoint files. Compare the fixture flags and run your own manually supplied golden vectors. Human review controls any disposition changes.

## Jason's Applied Wisdom — Global Pulse 003 / Sophia Fold

Reuse, not replacement: ALMS Librarian remains the single deterministic analyzer and checkpoint engine. Sophia derives read-only WIKI ATOM projections and JOYSPACE renders metadata without source bodies. The LeeLoo MULTI-PASS interaction pattern is reused from draft PR #791, without copying its spacecraft simulation.

The conceptual WIKI ATOM is A_i(t)=(K_i,P_i,U_i,C_i,R_i): K=hash pointer and byte count; P=source URL, revision and integrity label; U=HOLD/UNKNOWN/review requirement; C=access and explicit local demonstration authorization; R=links only to other visible public records. Jurisdiction and population scope remain distinct.

The mathematical global pulse G(t+1)=G(t) ∪ ⋃ ΔA_i*(t) is a design constraint, not an implemented publication channel. Even a claimed SHA-256 match is untrusted. globalPulse() always declares transmitted=false, published=false, independently_verified=false, authority=false. An exact opt-in may create a local candidate but cannot establish global verification.

JOYSPACE offers OBSERVE → FOLD → CHALLENGE → CHOOSE → RADIATE as a five-step local-only demonstration. English, Spanish, Hindi and Arabic (RTL); visible provenance and HOLD; keyboard controls; no telemetry, browser storage or network transmission. Consent defaults off and resets. Source links are restricted to GitHub repository blob URLs.

CI performs Node regression tests, executes the five-document pinned corpus pulse, uploads checkpoint and Golden Fleece receipts, then uses the existing LeeLoo Chromium testing approach to exercise the generated interface and preserve browser evidence.

To use on a local Node.js 22+ checkout: generate an input manifest with the five public corpusPaths from sophia.mjs, original parent SHA ebcea750514912c0858b1c2f49177ddf14f84b5c, access_scope=public, consent_status=not_applicable, and expected per-file hashes. Use a detached worktree at that parent, then run: node alms/librarian/sophia.mjs --pulse /path/to/worktree ./sophia-output ./manifest.json. Open sophia-output/joyspace.html locally.

Hashes derived from the same Git checkout are reproducibility checks, not independent provenance. Query-loop timing is a technical microbenchmark, not a verified human-benefit outcome. No merge, privileged deployment or global publication.

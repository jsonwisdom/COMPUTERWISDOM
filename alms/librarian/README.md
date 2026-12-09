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

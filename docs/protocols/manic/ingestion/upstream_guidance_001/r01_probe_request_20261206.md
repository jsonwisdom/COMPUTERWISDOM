# R01 host-equivalence probe — one-shot intent

Purpose: use a separate GitHub runner and curl+sha256sum implementation to compare the exact three percent-encoded NARA finding-aid URLs on `obamalibrary.archives.gov` with identical paths on `www.obamalibrary.gov`.

Scope: public requests, DNS answers, requested/effective URLs, direct HTTP statuses (no redirects followed), SHA-256, PDF parser, compare against prior SHA derivations. Preserve **text receipts only**. Original bytes remain uncommitted and must not be represented as durably preserved.

One explicit trigger commit `[r01-probe]`; never recurring or every-push acquisition. R01/independent party confirmation remain open until the actual outcomes are inspected.

PR #786 remains draft. Production=HOLD; authority_created=false.

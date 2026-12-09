# TEST RECEIPT 056 — Project Apollo

**Date:** 2026-12-09  
**Head:** feature/leeloo-multipass-school-game-049 (post GSD 056 push)  
**Status:** CP161 HOLD · AUTHORITY=false · no merge or deployment

## Implementation checks
- Controlled fault injection into one of five laboratory parameters; recorded in failures and injectedFault.
- Laboratory diagnosis identifies injected fault, non-zero conservation residual, and failures. Discovery does not award unaided stars.
- Numerical conservation residual = |conservation − 1.0| (should be ~0).
- Sensitivity analysis: Δ synthetic score under +5% perturbation of each parameter.
- Uncertainty-aware synthetic scores explicitly labeled "SYNTHETIC EDUCATIONAL SCORE — not a calibrated probability" with [lower, upper].
- Canonical SHA-256 receipts via crypto.subtle.digest of sorted JSON state.
- Educational metrics (stars, signed dividend, JOY) kept separate from mission synthetic scores.
- Women lead each laboratory. LeeLoo coordinates.

## Historical anchors (unchanged)
- Katherine Johnson / Skopinski 1960 azimuth-at-burnout.
- Grace Hopper A-0 / COBOL.
- Dorothy Vaughan FORTRAN transition.
- Mary W. Jackson 1958 supersonic (first African-American female NASA engineer).
- Shirley Ann Jackson (distinct): first African-American woman PhD MIT 1973; Bell Labs 2D systems; NRC; RPI.
- Emmy Noether 1918 symmetries → conservation.

All scores and simulations remain synthetic educational. No fabricated scientific validation.

## Regression / adversarial / numerical notes
- Numeric targets deterministic from mulberry32(seed).
- Assisted or sticky-history correct leave unaided stars unchanged.
- Fault injection and diagnosis do not award stars or manufacture PASS.
- Incorrect → RETRY, no star.
- Full 18 unaided correct → MULTI-PASS certificate shows signed dividend, synthetic score interval, residual, SHA-256 prefix.
- Negative findings preserved.
- Hard-rights option rejected; analogy disclaimer present.
- Test hooks (computeSynthetic, getSensitivity, injectFault, diagnose, getSHA256) available for independent verification; cannot mint credentials.

**Receipt language:** Synthetic educational only. No production credential, ALMS receipt, or authority. No claim of real scientific validation. CP161 HOLD maintained. Jason retains final authority.

CI FIRST · JASON FIRST · AUTHORITY=false

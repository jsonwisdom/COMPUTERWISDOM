# LeeLoo MULTI-PASS — Project Apollo (GSD 056)

**Status:** educational preview on feature branch. **CP161 HOLD · AUTHORITY=false · no live operational writes. No merge or deployment.**

Extends `school-of-wisdom/leeloo-multipass.html`. Existing `school-of-wisdom/index.html` and `latest.json` unchanged.

## Project Apollo — Fault Injection, Diagnosis, Residuals, Sensitivity, SHA-256
- **Controlled fault injection**: button injects a reproducible fault into one laboratory parameter (azimuth, efficiency, capacity, mach, or density). Deterministic from seed.
- **Laboratory diagnosis**: button identifies injected fault, non-zero conservation residual, and present failures. Discovery and correction of failures rewarded educationally (does not award unaided stars).
- **Numerical conservation residuals**: residual = |conservation − 1.0|. Should remain ~0 under Noether analogy.
- **Sensitivity analysis**: Δ synthetic score for +5% perturbation of each parameter.
- **Uncertainty-aware synthetic scores**: explicitly labeled "SYNTHETIC EDUCATIONAL SCORE — not a calibrated probability" with [lower, upper] interval. Replaces prior uncalibrated successProb.
- **Canonical SHA-256 receipts**: `crypto.subtle.digest("SHA-256")` of sorted JSON state. Replaces simple checksum.
- Educational performance metrics (unaided stars, signed wisdom dividend, JOY benefit) kept strictly separate from mission synthetic scores.
- Women lead scientific investigations. LeeLoo coordinates. JMATH computes synthetic scores. ALMS preserves. HEX64 integrity now via SHA-256. JOY measures educational benefit.

## Compounding features retained
- Signed wisdom dividends, sticky assistance, unseen transfers, pre/post, cumulative mastery, interactive sliders, cross-lab dependencies.
- Analogies labeled. No fabricated scientific validation.

## Safeguards
- Stars only on correct unaided answers with no sticky assistance.
- Test hooks set practice state only; cannot mint credentials.
- Fault injection and diagnosis do not manufacture PASS states.
- Progress ephemeral. No personal data. Hard rights non-exchangeable.
- Conceptual reuse of JOY / JMATH / ALMS / HEX64 only. No duplicate engines. No fabricated metrics.

## Test coverage notes
- Independent numerical reference: synthetic score and residual deterministic from seed.
- Deterministic failure replay via seed + injectFault.
- Adversarial: assisted/sticky leave stars unchanged; diagnosis does not award stars.
- Conservation residual ~0 unless externally perturbed.
- SHA-256 receipt available via test hook.
- Full 18 unaided correct reaches MULTI-PASS with synthetic score, residual, and SHA-256 summary.

**Important:** Synthetic educational simulation only. Does not validate real spacecraft or scientific claims. GitHub availability is not proof of deployment. Jason retains final authority.

CI FIRST · JASON FIRST · AUTHORITY=false · CP161 HOLD

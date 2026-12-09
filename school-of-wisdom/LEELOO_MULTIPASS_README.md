# LeeLoo MULTI-PASS — Project Athena (GSD 055)

**Status:** educational preview on feature branch. **CP161 HOLD · AUTHORITY=false · no live operational writes. No merge or deployment.**

Extends `school-of-wisdom/leeloo-multipass.html`. Existing `school-of-wisdom/index.html` and `latest.json` unchanged.

## Project Athena — Cooperative Spacecraft Simulation
Six laboratories integrated into one shared mission state:
- **LeeLoo coordinates** overall progression and crew.
- **JMATH computes** dimensionally consistent synthetic equations (trajectory factor from azimuth, efficiency, capacity, aero from Mach, materials from density, conservation invariant). Uncertainty propagated as [lower, upper] interval around successProb.
- **ALMS preserves** receipt-style log of state.
- **HEX64 verifies integrity** via simple deterministic checksum of shared state (not cryptographic).
- **JOY measures educational benefit** from signed wisdom dividend + unaided stars.

Cross-laboratory dependencies: each lab contributes a factor. Reproducible failure scenarios triggered by seed + stage (e.g., high Mach early, low efficiency mid, low density late).

Women lead: Katherine Johnson (orbital/azimuth), Grace Hopper (algorithms/efficiency), Dorothy Vaughan (capacity/FORTRAN), Mary Jackson (aero/Mach), Shirley Ann Jackson (materials/density — distinct), Emmy Noether (conservation invariant).

## Compounding features retained
- Signed wisdom dividends (postScore − preScore, can be negative).
- Sticky assistance history, unseen transfers, pre/post assessments.
- Interactive sliders that update shared state and canvas.
- Explicit denominators and cumulative mastery.
- Analogies labeled as such; no fabricated scientific validation of the spacecraft.

## Safeguards
- Stars only on correct unaided answers with no sticky assistance.
- Test hooks set practice state only; cannot mint credentials.
- Progress ephemeral. No personal data. Hard rights non-exchangeable.
- Conceptual reuse of JOY / JMATH / ALMS / HEX64 only. No duplicate engines. No fabricated metrics or scientific claims.

## Test coverage notes
- Numerical reference: JMATH successProb and uncertainty interval deterministic from seed.
- Conservation check: conservation remains 1.0.
- Adversarial gates: assisted/sticky do not award stars; seeded failures reproducible; negative dividend preserved.
- Full regression path: 18 unaided correct reaches MULTI-PASS with shared state summary.
- HEX64 integrity and ALMS preserve available via test hooks.

**Important:** Synthetic educational simulation only. Does not validate real spacecraft, trajectories, materials, or institutional outcomes. GitHub availability is not proof of deployment. Jason retains final authority.

CI FIRST · JASON FIRST · AUTHORITY=false · CP161 HOLD

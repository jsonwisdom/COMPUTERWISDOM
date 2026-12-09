# LeeLoo MULTI-PASS — Women of American Mathematics (GSD 053)

**Status:** educational preview on feature branch. **CP161 HOLD · AUTHORITY=false · no live operational writes. No merge or deployment.**

Extends `school-of-wisdom/leeloo-multipass.html`. Existing `school-of-wisdom/index.html` and `latest.json` unchanged.

## Historically grounded missions
- **Katherine Johnson**: orbital trajectories, azimuth at burnout (1960 report with Skopinski), backup navigation for Mercury/Apollo. Synthetic numeric challenges on two-body style simplifications.
- **Grace Hopper**: A-0 compiler (1952), FLOW-MATIC, COBOL, reusable subroutines and algorithmic efficiency.
- **Dorothy Vaughan**: FORTRAN transition, teaching staff, Scout Launch Vehicle Program.
- **Mary Jackson**: first African-American female NASA engineer (1958), supersonic boundary-layer experiments, 4×4 tunnel.
- **Emmy Noether**: 1918 theorems — continuous symmetries of the action imply conservation laws. Transfer to hard rights constraints.

LeeLoo, Maya, Rosa and Ada remain the investigative crew leading each mission.

## Compounding features (053)
- **Sticky assistance history**: `assistanceHistory` Set records any assist request or assisted-mode use per challenge key. Once sticky, that challenge never awards unaided stars even if mode is toggled off. Prevents hint-toggle exploitation.
- **Unseen transfer examinations**: each mission ends with a transfer question applying the historical concept to a new domain.
- **Comparable pre/post assessments**: first unaided correct answers contribute to `preScore`; later phase to `postScore`. **Wisdom dividend** = max(0, postScore − preScore). Measured strictly as unaided improvement. No intelligence scores.
- **Deterministic adaptive-state replay**: `LEELOO_TEST.replayState` restores seed, skill counters, assistanceHistory, and pre/post scores, regenerating identical challenges.
- Cooperative engineering challenges and conservation-law reasoning preserved.
- Hard rights constraints remain non-exchangeable.

## Safeguards
- Stars only on correct unaided answers with no sticky assistance on that challenge.
- Test hooks (`requestAssist`, `setAssisted`, `answerNumeric`, etc.) set practice state only; cannot mint credentials or contaminate scores.
- Progress ephemeral. No localStorage of learner identity. No personal data.
- Conceptual reuse of JOY / JMATH / ALMS / HEX64 only. No duplicate engines. No fabricated metrics.

## Historical verification
Claims grounded in NASA biographies (Johnson, Vaughan, Jackson), IEEE/BBC records on Hopper, and Noether 1918 / standard physics references. Synthetic numbers are educational only.

## Test coverage notes
- 15-question path with historical missions.
- Adversarial: assisted correct and sticky-history correct leave unaided stars unchanged.
- ReplayState restores exact counters and assistance set.
- Pre/post delta computed only from unaided correct answers.
- Constitutional: rights-violating options rejected.

**Important:** Synthetic examples do not establish institutional effectiveness. GitHub availability is not proof of deployment. Jason retains final authority.

CI FIRST · JASON FIRST · AUTHORITY=false · CP161 HOLD

# LeeLoo MULTI-PASS — Compounding American Wisdom (GSD 052)

**Status:** educational preview on feature branch. **CP161 HOLD · AUTHORITY=false · no live operational writes. No merge or deployment.**

Extends `school-of-wisdom/leeloo-multipass.html`. Existing `school-of-wisdom/index.html` and `latest.json` unchanged.

## Compounding features
- **Knowledge-transfer examinations**: each mission ends with a transfer question applying the concept to a new domain (civic budgeting, engineering sensors, economic surplus, civic dashboards).
- **Assisted learning vs unaided mastery**: toggle assisted mode for hints. Assisted correct answers do not award unaided stars. Unaided stars and cumulative unaided correct count only correct unaided responses.
- **Deterministic adaptive-state replay**: `LEELOO_TEST.replayState({seed, skill, recentCorrect, recentTotal, ...})` restores exact adaptive counters and regenerates identical challenges.
- **Cumulative skill progression**: tracks unaided streak and cumulative unaided correct. Adaptive ranges scale from in-session accuracy only. No intelligence scores invented. No personal data stored.
- Collaborative missions: women (LeeLoo, Maya, Rosa, Ada) lead discovery across cryptography, economics, engineering and civic mathematics.
- Hard rights constraints remain non-exchangeable. Final mission reports infeasibility.

## Safeguards
- Stars only on correct unaided answers. Retries do not increase score.
- Test hooks set practice state only; cannot mint credentials or convert the practice certificate into an authority receipt.
- Progress ephemeral. No localStorage of learner identity.
- Conceptual reuse of JOY / JMATH / ALMS / HEX64 only. No duplicate engines.

## Test coverage notes
- 15-question path: sequential correct unaided answers advance all passes and missions.
- Adversarial score tests: incorrect answers and assisted-mode answers leave unaided stars unchanged.
- Independent seeded holdouts: `forceSeed` / `replayState` reproduce identical numeric targets.
- Constitutional constraint tests: rights-violating options rejected with hard-constraint explanation.
- Mobile accessibility: focus-visible outlines, ARIA labels, responsive stats grid preserved.

**Important:** Synthetic examples do not establish institutional effectiveness. GitHub availability is not proof of deployment. Jason retains final authority.

CI FIRST · JASON FIRST · AUTHORITY=false · CP161 HOLD

# LeeLoo MULTI-PASS — American Wisdom Engine (GSD 051)

**Status:** educational preview on feature branch. **CP161 HOLD · AUTHORITY=false · no live operational writes. No merge or deployment.**

Extends the single-file game at `school-of-wisdom/leeloo-multipass.html`. Existing `school-of-wisdom/index.html` and `latest.json` remain unchanged.

## Demonstrated mastery (not score alone)
- **NOVICE** → **SILVER** → **GOLD** → **MULTI-PASS**
- Advancement requires correct numeric answers and explicit assumption statements.
- Adaptive difficulty adjusts numeric ranges solely from in-session accuracy (skill-only). No demographic data used or stored.

## Challenges
- Numeric entry for partial-identification bounds and causal deltas.
- Assumption discovery: learner must state what is assumed (counterfactual, missingness, etc.).
- Collaborative final mission: LeeLoo, Maya, Rosa and Ada jointly review.
- Women lead as scientists, engineers, mathematicians and constitutional investigators throughout.

## Safeguards
- Stars awarded only on correct answers. Incorrect attempts set RETRY with explanation; no score increase.
- Progress ephemeral. No localStorage, no personal data, no tracking.
- Seeded examinations (default `0x4C45454C`) for reproducible fixtures.
- Test hooks (`LEELOO_TEST`) set state for testing only. They cannot mint credentials, alter the practice certificate into an authority receipt, or bypass hard rights constraints.
- Final mission reports infeasibility on rights violations. Constraints remain hard.
- Conceptual reuse of JOY / JMATH / ALMS / HEX64 only. No duplicate engines. No fabricated verification receipts.

## Browser test checklist (executed this session)
1. Load: NOVICE, 0/15, seed 4c45454c, LeeLoo hero.
2. Incorrect numeric / choice: RETRY, stars unchanged.
3. Correct numeric (within 0.05) and choice: star awarded, advance shown.
4. Full path through 15 questions possible via sequential correct answers.
5. Reset: returns to 0/15, NOVICE, new seed, skill reset.
6. Seed replay: `forceSeed` regenerates identical numbers.
7. Completion: practice certificate explicitly states no production credential.
8. Adaptive skill label updates only from accuracy counters.

**Important:** Synthetic examples do not establish institutional effectiveness. GitHub availability is not proof of deployment or independent audit. Jason retains final authority.

CI FIRST · JASON FIRST · AUTHORITY=false · CP161 HOLD

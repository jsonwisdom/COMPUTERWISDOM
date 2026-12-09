# LeeLoo MULTI-PASS — GSD Merica' / School of Wisdom

**Status:** educational preview on feature branch. **CP161 HOLD · AUTHORITY=false · no live operational writes. No merge or deployment.**

A single-file accessible, mobile-first, no-dependency multiple-choice game at `school-of-wisdom/leeloo-multipass.html`. Keeps the existing `school-of-wisdom/index.html` morning beacon and `latest.json` unchanged.

## Progression
- **Bronze**: 0–4 stars  
- **Silver**: 5–9 stars  
- **Gold**: 10–14 stars  
- **MULTI-PASS**: 15/15 stars (final mission cleared)

Women (LeeLoo, Maya, Rosa, Ada) lead every investigation, mathematical discovery, and constitutional problem-solving step.

## Game rules
- Five missions × three passes (**OBSERVE → CHALLENGE → DECIDE**) = 15 evidence stars.
- Wrong answer → explanation and retry. Stars awarded only on correct answer. Score cannot increase on incorrect attempts.
- Progress is ephemeral per page visit; no account, localStorage, tracking, or server calls.
- LeeLoo mission uses seeded synthetic mathematics (partial identification bounds). Fixed seed `0x4C45454C` on load for reproducible fixtures. Restart generates a new seed. Console API `window.LEELOO_TEST.forceSeed(n)` available for tests.
- Questions cover known versus missing denominators; SHA-256 wrap versus original-byte rehash; source dependency; hard rights constraints (not exchangeable for benefit); causal impact versus compliance; honest UNKNOWN/HOLD.
- Final mission enforces hard constitutional rights constraints: infeasibility is reported, not overridden.
- No real-world claim grading, credentials, production activation, or external dispatch.
- Reuses conceptual architecture of JOY (human benefit), JMATH (performance measures), ALMS/HEX64 (evidence integrity) without duplicating engines.

## Browser interaction test checklist (manual / CI-FIRST)
1. Open `school-of-wisdom/leeloo-multipass.html` directly in a browser (mobile viewport recommended).
2. Confirm initial seed display and Bronze tier.
3. Answer incorrectly on first question: status becomes RETRY, stars remain 0, feedback shows gap.
4. Answer correctly: stars become 1, advance button appears.
5. Complete to 5 stars: tier becomes Silver.
6. Complete to 10: Gold. Complete to 15: MULTI-PASS certificate.
7. Reset: stars return to 0/15, new seed generated, mission 1 reloads.
8. Final mission: selecting rights-violating options is rejected with hard-constraint explanation; only correct escalation advances.
9. Keyboard/focus: buttons receive visible focus outline. ARIA labels present on options.
10. Confirm `school-of-wisdom/index.html` and `latest.json` unchanged.

## Reproducible fixtures
- Default load seed: `0x4C45454C` (deterministic Missing Denominator numbers).
- Test hook: `LEELOO_TEST.getState()` and `LEELOO_TEST.forceSeed(seed)`.
- No fabricated verification receipts. Browser tests remain manual until independent CI runner confirms.

**Important:** Synthetic accuracy assumptions and counterfactuals do not establish institutional effectiveness. GitHub content availability is not proof of public Pages deployment, accessibility audit, or independent runtime verification. Jason retains final production authority.

CI FIRST · JASON FIRST · AUTHORITY=false · CP161 HOLD

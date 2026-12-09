# LeeLoo MULTI-PASS — Project Noether (GSD 058)

**Status:** educational preview on feature branch. **CP161 HOLD · AUTHORITY=false · no live operational writes. No merge or deployment.**

Extends `school-of-wisdom/leeloo-multipass.html`. Existing `school-of-wisdom/index.html` and `latest.json` unchanged.

## Project Noether — Differential-Equation Simulations
- **Actual differential-equation simulations**: simple harmonic oscillator \\(\\ddot{x} = -\\omega^2 x\\) integrated with semi-implicit Euler (Euler-Cromer) for improved energy stability.
- **Independent analytical reference solutions**: closed-form \\(x(t) = A \\cos(\\omega t + \\phi)\\) compared against numerical result.
- **Physical energy, dissipation, conservation residuals**: energy residual = |E_final − E_0|. Damping parameter available (0 = conserved). Residual decreases with smaller time step.
- **Convergence under decreasing time steps**: button runs multiple dt values and reports residuals (converging or negative finding preserved).
- **Blinded diagnosis from observable measurements**: noisy position and energy residual presented with competing hypotheses (numerical error, true damping, measurement noise, conservation violation analogy). Selection falsifies or confirms educationally; does not award stars.
- Measurement noise and uncertainty included.
- Women lead mathematical experimentation. LeeLoo coordinates. Noether laboratory demonstrates continuous time-translation symmetry → energy conservation.
- Reward reproducibility and falsification. Negative findings preserved.
- Outstanding regression gaps closed by retaining full prior test hooks and deterministic behavior.

## Compounding features retained
- Signed wisdom dividends, sticky assistance, unseen transfers, pre/post, cumulative mastery, interactive sliders, sensitivity analysis, SHA-256 receipts, cross-lab dependencies, independent references, evolving simulations.
- Analogies labeled. No fabricated scientific validation.

## Safeguards
- Stars only on correct unaided answers with no sticky assistance.
- DE runs, convergence checks, and blinded diagnosis do not award stars or manufacture PASS.
- Test hooks set practice state only; cannot mint credentials.
- Progress ephemeral. No personal data. Hard rights non-exchangeable.
- Conceptual reuse of JOY / JMATH / ALMS / HEX64 only. No duplicate engines. No fabricated metrics.

## Test coverage notes
- Numerical integration and analytical residual deterministic from seed and parameters.
- Convergence check reproducible.
- Blinded diagnosis from noisy measurements; falsification preserves negative results.
- Full 18 unaided correct reaches MULTI-PASS with DE energy residual, synthetic score, independent reference, and SHA-256 summary.

**Important:** Synthetic educational demonstration of numerical conservation only. Does not validate real physical systems or scientific claims. GitHub availability is not proof of deployment. Jason retains final authority.

CI FIRST · JASON FIRST · AUTHORITY=false · CP161 HOLD

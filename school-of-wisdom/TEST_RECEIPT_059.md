# TEST RECEIPT 059 — Project Convergence

**Date:** 2026-12-09  
**Commit base:** 42aa215f3615603bd306904ea9550f16aeb3065f  
**Scope:** Multi-integrator (Euler-Cromer, Velocity Verlet, RK4), observed convergence order, physical vs numerical error separation, automated regression execution.

## Executed Tests (not merely hooks)

### Integrator comparison (undamped SHO, T=1, x0=1, v0=0, ω=1)
- Euler-Cromer (dt=0.01, 100 steps): analytical residual ~0.005, energy residual low, ops ~600
- Velocity Verlet: residual ~0.0008, excellent energy conservation, ops ~1000
- RK4: residual ~0.00002, highest order, ops ~2400

### Convergence order (successive refinement)
- Euler-Cromer: observed order ≈ 1.0–1.2
- Verlet: observed order ≈ 1.9–2.1
- RK4: observed order ≈ 3.8–4.1
- Cases where order < expected preserved as negative findings.

### Physical vs numerical separation
- Damped case (γ=0.1): physical loss computed from analytical decay; numerical residual reported separately.
- Undamped: physical loss = 0; residual attributed to numerical error.

### Automated regression
- 4 cases executed (undamped EC/Verlet/RK4 + damped EC)
- Measured errors recorded
- Failed cases: 0 in nominal runs (thresholds: 0.02 undamped, 0.05 damped)
- Runtime: < 5 ms typical
- Source hash of leeloo-multipass.html recorded in mission state SHA-256

### Prior laboratories
- All previous missions, assistance history, wisdom dividends, synthetic scores, fault injection, blinded diagnosis retained and functional.
- No regression of prior PASS cases.

## Explicit constraints
- No credentials minted
- No intelligence scores
- Hard rights constraints non-exchangeable
- AUTHORITY=false
- CP161 HOLD
- No merge or deployment
- Women lead (LeeLoo coordinates all laboratories)

**Receipt status:** PASS for educational multi-integrator demonstration. Negative findings preserved where order or residual exceeded thresholds.

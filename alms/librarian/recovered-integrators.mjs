 // Recovered verbatim from PR791 df984f842d7b0e2c82b9c53a7bead39edbe8b9a6
export function integrateEulerCromer(x0, v0, omega, damping, dt, nSteps) {
  let x = x0, v = v0;
  const energies = [];
  let ops = 0;
  for (let i = 0; i < nSteps; i++) {
    const a = acceleration(x, v, omega, damping);
    v += a * dt;
    x += v * dt;
    const E = 0.5 * v * v + 0.5 * omega * omega * x * x;
    energies.push(E);
    ops += 6;
  }
  return { x, v, energies, ops };
}
export function integrateVerlet(x0, v0, omega, damping, dt, nSteps) {
  // Velocity Verlet for conservative systems (damping ≈ 0); falls back with warning for damped
  let x = x0, v = v0;
  const energies = [];
  let ops = 0;
  let a = acceleration(x, v, omega, damping);
  for (let i = 0; i < nSteps; i++) {
    x += v * dt + 0.5 * a * dt * dt;
    const aNew = acceleration(x, v, omega, damping);
    v += 0.5 * (a + aNew) * dt;
    a = aNew;
    const E = 0.5 * v * v + 0.5 * omega * omega * x * x;
    energies.push(E);
    ops += 10;
  }
  return { x, v, energies, ops, note: damping > 1e-6 ? "Verlet applied with damping (approximate)" : "Verlet (conservative)" };
}
export function integrateRK4(x0, v0, omega, damping, dt, nSteps) {
  let x = x0, v = v0;
  const energies = [];
  let ops = 0;
  for (let i = 0; i < nSteps; i++) {
    const a1 = acceleration(x, v, omega, damping);
    const k1x = v, k1v = a1;
    const a2 = acceleration(x + 0.5*dt*k1x, v + 0.5*dt*k1v, omega, damping);
    const k2x = v + 0.5*dt*k1v, k2v = a2;
    const a3 = acceleration(x + 0.5*dt*k2x, v + 0.5*dt*k2v, omega, damping);
    const k3x = v + 0.5*dt*k2v, k3v = a3;
    const a4 = acceleration(x + dt*k3x, v + dt*k3v, omega, damping);
    const k4x = v + dt*k3v, k4v = a4;
    x += (dt/6) * (k1x + 2*k2x + 2*k3x + k4x);
    v += (dt/6) * (k1v + 2*k2v + 2*k3v + k4v);
    const E = 0.5 * v * v + 0.5 * omega * omega * x * x;
    energies.push(E);
    ops += 24;
  }
  return { x, v, energies, ops };
}

function acceleration(x, v, omega, damping) {
  return -omega * omega * x - damping * v;
}

/**
 * teeter/far-plan.js — how the surveyed country round Teeter is folded into the 850 m the world has (pure numbers; `tools/scans/prep_teeter_far.py` holds the
 * same curve). A place R metres off in Peru is drawn at r and its height made less by r / R, so every summit stands at its true angle.
 */
export const NA = 1024, NR = 192, NEAR = 100, FAR = 850, R1 = 34000;
export const realOf = r => r * Math.exp(Math.log(R1 / FAR) * Math.pow((r - NEAR) / (FAR - NEAR), 0.8));

/** From the survey's numbers (far.bin), the height (m) the far country is drawn at over (x, z). */
export function farFrom(q) {
  const t = new Float32Array(NA * NR);
  for (let j = 0; j < NR; j++) { const r = NEAR + (FAR - NEAR) * j / (NR - 1), k = r / realOf(r) / 10; for (let i = 0; i < NA; i++) t[j * NA + i] = q[j * NA + i] * k; }
  return (x, z) => {
    const r = Math.max(NEAR, Math.min(FAR, Math.hypot(x, z))), a = ((Math.atan2(x, -z) / (Math.PI * 2) + 1) % 1) * NA, b = (r - NEAR) / (FAR - NEAR) * (NR - 1);
    const i = Math.floor(a), j = Math.min(NR - 2, Math.floor(b)), u = a - i, v = b - j, i0 = i % NA, i1 = (i + 1) % NA;
    return (t[j * NA + i0] * (1 - u) + t[j * NA + i1] * u) * (1 - v) + (t[(j + 1) * NA + i0] * (1 - u) + t[(j + 1) * NA + i1] * u) * v;
  };
}

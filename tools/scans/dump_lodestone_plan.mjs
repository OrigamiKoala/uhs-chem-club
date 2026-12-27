/**
 * scans/dump_lodestone_plan.mjs — Lodestone's canyon plan (`lodestone/canyon-plan.js`) sampled for the rock carver (gen_lodestone_rock.py).
 *
 *   node tools/scans/dump_lodestone_plan.mjs <out dir>
 *
 * Writes plan.json (the grid and the alcoves) and plan.bin: three float32 grids, row by row along z: how far outside the open canyon a point is
 * (the hollow, the runs and the pothole, without the alcoves), the floor of the nearest part of the walk, the tableland's height.
 */
import fs from 'node:fs';
import { makeCanyonPlan, HOLLOW, POTHOLE } from '../../src/three/lodestone/canyon-plan.js';

const out = process.argv[2];
const plan = makeCanyonPlan();
const G = { x0: -76, z0: -108, step: 0.25, nx: 760, nz: 892 };
const n = G.nx * G.nz, D = new Float32Array(n), F = new Float32Array(n), T = new Float32Array(n);
const rectOut = (r, x, z) => { const dx = Math.max(r.minX - x, x - r.maxX), dz = Math.max(r.minZ - z, z - r.maxZ); return dx <= 0 && dz <= 0 ? Math.max(dx, dz) : Math.hypot(Math.max(dx, 0), Math.max(dz, 0)); };
for (let j = 0, k = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++, k++) {
  const x = G.x0 + i * G.step, z = G.z0 + j * G.step;
  let d = Math.min(rectOut(HOLLOW.rect, x, z), Math.hypot(x - POTHOLE.x, z - POTHOLE.z) - POTHOLE.r);
  for (const r of plan.runs) {
    const px = x - r.A.x, pz = z - r.A.z, t = px * r.dx + pz * r.dz, c = -px * r.dz + pz * r.dx;
    const a = Math.abs(c) - r.hw, b = Math.abs(t - r.L / 2) - r.L / 2 - r.hw;
    d = Math.min(d, a <= 0 && b <= 0 ? Math.max(a, b) : Math.hypot(Math.max(a, 0), Math.max(b, 0)));
  }
  D[k] = d; F[k] = plan.sample(x, z).floor; T[k] = plan.tableland(x, z);
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(`${out}/plan.bin`, Buffer.concat([D, F, T].map(a => Buffer.from(a.buffer))));
fs.writeFileSync(`${out}/plan.json`, JSON.stringify({ grid: G, alcoves: plan.alcoves.map(a => ({ id: a.id, rect: a.rect, side: a.side, floor: a.floor, roof: a.roof, roofBack: a.roofBack || 0, backDepth: a.backDepth || 0, chimney: a.chimney || null })) }));

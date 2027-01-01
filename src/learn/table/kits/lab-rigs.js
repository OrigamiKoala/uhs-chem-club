/**
 * kits/lab-rigs.js — the solid apparatus of Kettle's descriptive benches at 3D On, made of the labware the worlds' laboratories are furnished with
 * (`three/labware.js`): the burner and its flame with a salt on a wire in it, a rack for tubes, reagent bottles, basins of ore, a balance pan, a crucible
 * over the burner. Each is one function `want(f, state)` -> what stands there now, or null; `rigs(...)` puts several on one instrument. Measures are the
 * fixture's units (one is a centimeter of labware), at the place the flat picture draws the same thing.
 */

import * as THREE from 'three';
import { createFlame } from './flame3d.js';

const CM = 100;

/** Several rigs on one instrument. */
export const rigs = (...list) => api => { const made = list.map(r => r(api)); return { sync: (f, state) => { for (const m of made) m?.sync?.(f, state); }, tick: (dt, quiet) => { for (const m of made) m?.tick?.(dt, quiet); } }; };

/** Parts rebuilt only when what they show has changed: `want` -> a plain description, `make(api, d, put)` -> the parts of one description. */
const shown = (want, make) => api => {
  let key = ''; let made = [];
  return { sync(f, state) { const d = want(f, state); const k = JSON.stringify(d ?? null); if (k === key) return; key = k; for (const g of made) api.drop(g); made = []; if (d) make(api, d, g => { made.push(g); return g; }); } };
};

const tints = new WeakMap();
/** One material for a color: `powder` (matt), `metal` or `clear` (a colored solution in a bottle). */
function tinted({ M, std }, kind, color) {
  if (!tints.has(M)) tints.set(M, new Map());
  const m = tints.get(M), k = `${kind}|${color}`;
  if (!m.has(k)) m.set(k, kind === 'metal' ? std({ color, roughness: 0.38, metalness: 0.86 }) : kind === 'clear' ? std({ color, roughness: 0.06, transparent: true, opacity: 0.74, depthWrite: false }) : std({ color, roughness: 0.94 }));
  return m.get(k);
}

/**
 * A burner alight, with a platinum wire in a glass holder carried by a stand: { x, y, color, plume, seat, wire, k }. `color` null: a plain blue flame.
 * `k` scales it (1: a burner 15 units tall). The stand is behind, on the right.
 */
export const burnerRig = want => api => {
  const { L, M, piece, own, std } = api; let flame = null, bead = null, holder = null, key = '';
  const build = d => {
    const k = CM * (d.k ?? 1);
    piece(d.x, 0, d.y, k, g => {
      L.bunsen({ hose: d.hose === false ? null : [[0.02, 0.016, -0.12], [0.07, 0.008, -0.16], [0.16, 0.0075, -0.17]] });
      flame = createFlame(own, { w: 0.05, h: 0.14, seed: d.x }); flame.mesh.position.y = 0.149; g.add(flame.mesh);
    });
    bead = std({ color: 0xded8c8, roughness: 0.5, emissive: 0x000000, emissiveIntensity: 1.6 });
    holder = piece(d.x, 0, d.y, k, () => {
      const y = 0.149 + 0.14 * 0.4;
      L.bent(M.nickel, [[0.0034, y - 0.0022, 0], [0.001, y - 0.0034, 0], [-0.0022, y - 0.0016, 0], [-0.0022, y + 0.0016, 0], [0.001, y + 0.0034, 0], [0.0038, y + 0.0014, 0], [0.012, y + 0.0004, 0], [0.045, y + 0.003, 0]], 0.00055, 6, 40); L.ball(bead, 0.0027, 0, y, 0, 0.9);
      L.rod(M.glass, [0.042, y + 0.0028, 0], [0.17, y + 0.014, 0], 0.0032, 12); L.ball(M.glass, 0.0036, 0.042, y + 0.0028, 0);
      L.at(0.155, 0, -0.07, () => { L.stand(y + 0.09, { w: 0.1, d: 0.14 }); L.clamp(y + 0.012, 0.07, 0.0042); });
    });
  };
  return {
    sync(f, state) {
      const d = want(f, state); if (!d && !flame) return; if (!flame) build(d);
      const k = JSON.stringify(d ?? null); if (k === key) return; key = k;
      flame.mesh.visible = Boolean(d) && d.lit !== false; holder.visible = Boolean(d) && d.wire !== false; if (!d) return;
      flame.set({ color: d.color || null, plume: d.plume ?? 1, seat: d.seat ?? 0.4 }); bead.emissive.set(d.color || 0x402010);
    },
    tick(dt, quiet) { flame?.tick(dt, quiet); }
  };
};

/** A wooden rack round tubes standing in a row: { x0, x1, y, h, r } (the row's ends, its middle line, the tubes' height and radius). */
export const rackRig = want => shown(want, ({ L, M, piece }, d, put) => {
  const w = (d.x1 - d.x0) / CM, h = d.h / CM, r = (d.r + 0.9) / CM;
  put(piece((d.x0 + d.x1) / 2, 0, d.y, CM, () => {
    for (const z of [-1, 1]) { L.board(w, 0.016, 0.011, 0, h * 0.62, z * (r + 0.0055), { grain: 'x', mat: M.oak, c: 0.002 }); L.board(w, 0.012, 0.011, 0, h * 0.14, z * (r + 0.0055), { grain: 'x', mat: M.oak, c: 0.002 }); }
    for (const q of [-1, 1]) { L.board(0.013, h * 0.66, r * 2 + 0.034, q * (w / 2 + 0.0065), h * 0.33, 0, { grain: 'y', mat: M.oak, c: 0.003 }); L.board(0.03, 0.012, r * 2 + 0.06, q * (w / 2 + 0.0065), 0.006, 0, { grain: 'z', mat: M.oak, c: 0.003 }); for (const y of [0.62, 0.14]) for (const z of [-1, 1]) L.screw(M.brass, 0.0026, q * (w / 2 + 0.0135), h * y, z * (r + 0.0055), [0, 0, -q * Math.PI / 2]); }
  }));
});

/** Reagent bottles: [{ x, y, h, glass: 'clear'|'amber'|'green'|'white', of, powder, full, stop }]. */
export const bottleRig = want => shown(want, (api, list, put) => {
  for (const b of list) put(api.piece(b.x, 0, b.y, CM, () => api.L.bottle({ h: b.h / CM, r: b.r ? b.r / CM : undefined, kind: b.glass || 'clear', of: b.of ? tinted(api, b.powder ? 'powder' : 'clear', b.of) : null, powder: Boolean(b.powder), full: b.full ?? 0.62, stop: b.stop || 'glass', tag: b.tag !== false })));
});

/** Broken rock heaped in china basins: [{ x, y, r, color, metal }]. Each lump is a chipped block, no two alike. */
export const basinRig = want => shown(want, (api, list, put) => {
  const { L, piece } = api;
  list.forEach((b, n) => put(piece(b.x, 0, b.y, CM, () => {
    const r = b.r / CM, mat = tinted(api, b.metal ? 'metal' : 'powder', b.color), rnd = i => { const v = Math.sin((i + 1) * 91.7 + n * 47.3) * 24634.6; return v - Math.floor(v); };
    L.basin(r, { of: mat, level: 0.25 });
    for (let i = 0; i < 15; i++) { const ring = i < 8 ? 0.56 : i < 13 ? 0.3 : 0.06, a = (i * 2.4) % 6.283, s = r * (0.3 + rnd(i) * 0.2); L.slab(mat, s, s * (0.62 + rnd(i + 20) * 0.3), s * (0.7 + rnd(i + 40) * 0.3), Math.cos(a) * r * ring, r * (i < 8 ? 0.42 : i < 13 ? 0.62 : 0.8), Math.sin(a) * r * ring, s * 0.22, [rnd(i + 3) * 1.1, rnd(i + 7) * 3, rnd(i + 11) * 1.1]); }
  })));
});

/** A watch glass on a balance pan, a solid lying on it: { x, y, color, heap (0..1), k }. The balance is the analytical one in its case. */
export const balanceRig = want => shown(want, (api, d, put) => {
  const { L, M, piece } = api, mat = tinted(api, 'powder', d.color);
  put(piece(d.x, 0, d.y, CM * (d.k ?? 0.8), () => L.balance({
    w: 0.44, tilt: d.tilt ?? 0,
    left: () => { L.lathe(M.glass, L.soft([[0, 0], [0.018, 0.0012], [0.034, 0.006], [0.0345, 0.0072], [0.018, 0.0026], [0, 0.0014]], 0.0006), 0, 0, 0, { n: 24 }); if (d.heap > 0) { const q = 0.012 + 0.014 * d.heap; L.lathe(mat, [[q, 0.0016], [q * 0.72, 0.004 + 0.005 * d.heap], [q * 0.3, 0.007 + 0.009 * d.heap], [0, 0.008 + 0.010 * d.heap]], 0, 0, 0, { n: 18 }); } },
    right: () => { L.at(-0.008, 0, 0, () => L.weight(0.009)); L.at(0.013, 0, 0.004, () => L.weight(0.006)); }
  })));
});

/** A crucible on its gauze over a burner: { x, y, color, lid, k }. The burner is `burnerRig`'s, with no wire; this is the tripod and what stands on it. */
export const crucibleRig = want => shown(want, (api, d, put) => {
  const { L, piece } = api;
  put(piece(d.x, 0, d.y, CM * (d.k ?? 1), () => { L.tripod(0.3, 0.072); L.at(0, 0.302, 0, () => L.crucible(0.075, { of: tinted(api, d.metal ? 'metal' : 'powder', d.color), level: 0.66, dome: 0.008, lid: false })); }));
});

/**
 * A wide glass basin of water with a lump of metal on it, and the gas coming off: { x, y, r, speed, flame, melt, color }. The lump goes round on the
 * water as fast as `speed`; `melt` makes it a bright ball and not a cut block; `flame` burns over it.
 */
export const troughRig = want => api => {
  const { L, M, piece, own } = api; let basin = null, lump = null, flame = null, bubbles = null, now = null, key = '', t = 0; const H = 0.05;
  const place = () => {
    const a = t * now.speed, k = (now.r / CM) * 0.52, x = now.x + Math.cos(a) * k * CM * (0.8 + 0.2 * Math.sin(a * 2.3)), z = now.y + Math.sin(a * 0.9 + 0.6) * k * CM * 0.7;
    const y = (H * 0.74 + 0.0026 + Math.sin(t * 9) * 0.0003) * CM, c = lump.userData.lift;
    lump.position.set(...c(x, y, z)); lump.rotation.y = -a; if (flame) flame.mesh.position.copy(lump.position);
    const m4 = new THREE.Matrix4(); for (let i = 0; i < bubbles.count; i++) { const u = (t * (0.9 + (i % 5) * 0.13) + i * 0.37) % 1, q = i * 2.4, d = (0.004 + 0.013 * u) * CM, s = (0.5 + (i % 3) * 0.28) * (1 - u) * 0.0017 * CM * c.k; const p = c(x + Math.cos(q) * d, H * 0.745 * CM, z + Math.sin(q) * d); m4.makeScale(s, s, s).setPosition(p[0], p[1], p[2]); bubbles.setMatrixAt(i, m4); } bubbles.instanceMatrix.needsUpdate = true;
  };
  return {
    sync(f, state) {
      const d = want(f, state), k = JSON.stringify(d ?? null); if (k === key) return; key = k; for (const g of [basin, lump]) if (g) api.drop(g); if (bubbles) { bubbles.removeFromParent(); bubbles.dispose(); } if (flame) flame.mesh.removeFromParent(); basin = lump = flame = bubbles = now = null; if (!d) return; now = d;
      const r = d.r / CM;
      basin = piece(d.x, 0, d.y, CM, () => { L.lathe(M.glass, L.soft([[0, 0], [r * 0.95, 0], [r, 0.005], [r, H], [r * 1.02, H + 0.0012], [r * 0.985, H + 0.0012], [r * 0.975, 0.006], [r * 0.93, 0.0028], [0, 0.0028]], 0.0012), 0, 0, 0, { n: 46 }); L.lathe(M.water, [[0, 0.0034], [r * 0.93, 0.0034], [r * 0.968, 0.007], [r * 0.968, H * 0.74], [0, H * 0.74]], 0, 0, 0, { n: 46 }); });
      const mat = tinted(api, 'metal', d.color);
      lump = piece(d.x, H * 0.74 * CM, d.y, CM, () => { if (d.melt) L.ball(mat, 0.0056, 0, 0, 0, 0.72); else { L.slab(mat, 0.011, 0.006, 0.009, 0, 0, 0, 0.0008, [0, 0.4, 0]); } });
      const at0 = lump.position.clone(), s = lump.scale.x / CM; const lift = (x, y, z) => [at0.x + (x - d.x) * s, at0.y + (y - H * 0.74 * CM) * s, at0.z + (z - d.y) * s]; lift.k = s; lump.userData.lift = lift;
      bubbles = new THREE.InstancedMesh(own(new THREE.SphereGeometry(1, 8, 6)), M.glass, 22); bubbles.frustumCulled = false; lump.parent.add(bubbles);
      if (d.flame) { flame = createFlame(own, { w: 0.03, h: 0.055, seed: 3 }); flame.mesh.scale.setScalar(lump.scale.x); lump.parent.add(flame.mesh); flame.set({ color: d.flame, plume: 1, seat: 0.02 }); }
      place();
    },
    tick(dt, quiet) { if (!now) return; if (!quiet) { t += Math.min(0.05, dt); place(); } flame?.tick(dt, quiet); }
  };
};

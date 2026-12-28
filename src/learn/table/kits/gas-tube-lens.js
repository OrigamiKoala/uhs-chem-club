/**
 * kits/gas-tube-lens.js — Inside the tube (Bellows why-audit, fix T): what the two coloured fronts are made of.
 *
 * Under the tube (`tube(..., { lens: true })`), its contents drawn as molecules along the same 100 cm. Air molecules fill the whole
 * tube. Ammonia comes in from the left and hydrogen chloride from the right; each molecule zig-zags, changing direction each time it
 * meets an air molecule, the lighter ammonia changing direction more often and covering more ground. No molecule of a gas is past
 * that gas's front (`tubeRead`, the planner's `front`), and more of them sit near the end they came from. Where the fronts have met,
 * the two gases are gone from beyond the meeting place and pairs have joined into specks of solid ammonium chloride: the white ring.
 * Before the prediction is placed (`gated`) the fronts are drawn as they are but no speck is.
 *
 * `lensMolecules` is the one list both settings draw: the flat plate paints it, and at `3D On` the molecules stand up over the plate as
 * balls and sticks (`dressTubeLens`). Every place is a function of the clock, so reduced motion is one still frame.
 */

import { PLATE_COLORS, fillFit } from '../../engine/plates.js';
import { paintMolGlyph } from '../../engine/molglyph.js';
import { ParticleField, hashUnit } from '../../engine/gas-particles.js';
import { GASES } from '../../engine/gasdata.js';
import { fixtureLayout } from '../layout.js';

export const LENS_H = 11;
const AIR = 34;
const PER_GAS = 16;
const SALT_MAX = 10;

/** Where the view stands in table units: under the tube's ring line, across the tube's width. */
export function lensRect(f, lay) {
  const b = lay.box;
  const top = f.props?.dialsBelow ? 9.5 : 12;
  const y0 = b.y0 + top + 5.4 + 5.6;
  return { x0: b.x0 + 4, x1: b.x0 + f.size.w - 4, y0, y1: y0 + LENS_H };
}

/** A zig-zag about 0: straight runs between hashed turning points, one turn every `dt` seconds (a hit on an air molecule). */
function zig(i, k, t, dt) {
  const s = t / dt; const n = Math.floor(s); const u = s - n;
  const a = hashUnit(i * 977 + n, k) * 2 - 1; const b = hashUnit(i * 977 + n + 1, k) * 2 - 1;
  return a + (b - a) * u;
}

/**
 * The molecules in the view, as {kind: 'air'|'a'|'b'|'salt', u (0 at the left end, 1 at the right), v (0..1 across), i}. `fa`, `fb` are
 * how far each front has crept (cm), `L` the tube's length, `ring` where they meet (cm from the left), `met` whether they have.
 */
export function lensMolecules({ ends, fa, fb, L, ring, met, gated, clock = 0 }) {
  const out = [];
  const rel = g => Math.sqrt(GASES.NH3.M / GASES[g].M);
  for (let i = 0; i < AIR; i++) {
    out.push({ kind: 'air', i, u: Math.min(0.995, Math.max(0.005, hashUnit(i, 1) + 0.006 * zig(i, 3, clock, 0.3))), v: Math.min(0.94, Math.max(0.06, hashUnit(i, 2) + 0.05 * zig(i, 4, clock, 0.3))) });
  }
  const cut = met && !gated ? ring / L : null;
  [[ends[0], fa, 'a'], [ends[1], fb, 'b']].forEach(([gas, fr, kind], side) => {
    const reach = Math.min(1, fr / L);
    const turn = 0.22 / rel(gas);
    for (let i = 0; i < PER_GAS; i++) {
      // More molecules near the end they came from: a share of 1 - sqrt(h) of the way to the front.
      let d = reach * (1 - Math.sqrt(hashUnit(i, 11 + side)));
      d = Math.max(0, Math.min(reach, d + 0.012 * rel(gas) * zig(i, 13 + side, clock, turn)));
      let u = side ? 1 - d : d;
      if (reach <= 0.001) continue;
      // Beyond the meeting place there is none of this gas left: those molecules have joined the other's.
      if (cut != null && (side ? u < cut : u > cut)) continue;
      out.push({ kind, i, u, v: Math.min(0.94, Math.max(0.06, hashUnit(i, 15 + side) + 0.07 * rel(gas) * zig(i, 17 + side, clock, turn))) });
    }
  });
  if (cut != null) {
    const n = Math.max(1, Math.min(SALT_MAX, Math.round(((fa + fb - L) / L) * 40) + 2));
    for (let i = 0; i < n; i++) out.push({ kind: 'salt', i, u: cut + (hashUnit(i, 21) - 0.5) * 0.012, v: 0.08 + 0.84 * hashUnit(i, 22) });
  }
  return out;
}

const GAS_COL = ['rgba(150,196,84,0.95)', 'rgba(229,155,36,0.95)'];

/** The flat view: a dark strip with the molecules, and the key under it. `fa`, `fb` are the fronts the tube is showing now. */
export function paintTubeLens(ctx, f, r, b, { fa, fb, gated }) {
  const R = lensRect(f, b.lay);
  const X = u => b.X(R.x0 + u * (R.x1 - R.x0));
  const Y = v => b.Y(R.y0 + v * (R.y1 - R.y0));
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(X(0), Y(0), X(1) - X(0), Y(1) - Y(0));
  ctx.strokeStyle = PLATE_COLORS.steel;
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(X(0)) + 0.5, Math.round(Y(0)) + 0.5, Math.round(X(1) - X(0)), Math.round(Y(1) - Y(0)));
  const mols = lensMolecules({ ends: r.ends, fa, fb, L: r.length, ring: r.ringFromLeft, met: fa + fb >= r.length - 1e-9, gated, clock: b.clock || 0 });
  const rad = Math.max(1.3, 0.55 * b.sc);
  if (!b.bodies) {
    for (const m of mols) {
      const x = X(m.u); const y = Y(m.v);
      ctx.beginPath();
      if (m.kind === 'air') { ctx.strokeStyle = PLATE_COLORS.dim; ctx.arc(x, y, rad * 0.9, 0, Math.PI * 2); ctx.stroke(); continue; }
      if (m.kind === 'salt') { ctx.fillStyle = '#ece6d8'; ctx.fillRect(x - rad * 1.1, y - rad * 1.1, rad * 2.2, rad * 2.2); continue; }
      ctx.fillStyle = GAS_COL[m.kind === 'a' ? 0 : 1];
      if (m.kind === 'a') ctx.arc(x, y, rad, 0, Math.PI * 2); else ctx.rect(x - rad, y - rad, rad * 2, rad * 2);
      ctx.fill();
    }
  }
  // The key: which mark is which molecule (at 3D On, the molecules themselves).
  const ky = b.Y(R.y1 + 2.4);
  const items = [[r.ends[0], GASES[r.ends[0]].sym, 'a'], [r.ends[1], GASES[r.ends[1]].sym, 'b'], ['N2', 'AIR', 'air'], ['NH4+', 'NH₄Cl', 'salt']];
  const step = (X(1) - X(0)) / items.length;
  ctx.font = `500 ${Math.max(6, 2.2 * b.sc)}px "JetBrains Mono", "Quantico", monospace`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  items.forEach(([gas, word, kind], i) => {
    const x = X(0) + i * step + rad * 2;
    if (b.bodies && kind !== 'salt') paintMolGlyph(ctx, gas, x, ky, Math.max(5, 2.4 * b.sc));
    else {
      ctx.beginPath();
      if (kind === 'air') { ctx.strokeStyle = PLATE_COLORS.dim; ctx.arc(x, ky, rad * 0.9, 0, Math.PI * 2); ctx.stroke(); }
      else if (kind === 'salt') { ctx.fillStyle = '#ece6d8'; ctx.fillRect(x - rad, ky - rad, rad * 2, rad * 2); }
      else { ctx.fillStyle = GAS_COL[kind === 'a' ? 0 : 1]; if (kind === 'a') ctx.arc(x, ky, rad, 0, Math.PI * 2); else ctx.rect(x - rad, ky - rad, rad * 2, rad * 2); ctx.fill(); }
    }
    ctx.fillStyle = PLATE_COLORS.dust;
    fillFit(ctx, word, x + rad * 2.4, ky, step - rad * 4);
  });
}

/**
 * The molecules standing up over the flat view at `3D On`: ammonia, hydrogen chloride and nitrogen (for the air) as balls and sticks,
 * the ammonium chloride specks as small white cubes. `read(state)` gives what `paintTubeLens` is given.
 */
export function dressTubeLens(f, state, c, read) {
  const { THREE, toPlate, scale: s } = c;
  const group = new THREE.Group();
  group.name = 'gas-tube-lens';
  const field = new ParticleField({ own: c.own, kinds: [{ shape: 'circle', color: 0xd6cfb8 }, { shape: 'circle', color: 0xd6cfb8 }, { shape: 'circle', color: 0xd6cfb8 }], cap: 40 });
  group.add(field.group);
  const salt = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), c.own(new THREE.MeshStandardMaterial({ color: 0xece6d8, roughness: 0.6, metalness: 0 })), SALT_MAX);
  salt.count = 0; salt.frustumCulled = false; salt.castShadow = false;
  group.add(salt);
  const R = lensRect(f, fixtureLayout(f));
  const radius = 0.62 * s;
  let clock = 0;
  let st = state;
  let fa = NaN; let fb = NaN;
  const m4 = new THREE.Matrix4(); const qid = new THREE.Quaternion(); const sc = new THREE.Vector3(); const at = new THREE.Vector3();
  const place = () => {
    const rd = read(st);
    if (!Number.isFinite(fa)) { fa = rd.fa; fb = rd.fb; }
    const mols = lensMolecules({ ...rd, fa, fb, met: rd.met && fa + fb >= rd.L - 1e-9, clock });
    const by = { a: [], b: [], air: [], salt: [] };
    for (const m of mols) by[m.kind].push(m);
    const kinds = [by.a, by.b, by.air];
    field.set({ box: { x0: -9, x1: 9, y0: -9, y1: 9, z0: -9, z1: 9 }, radius, groups: [{ count: by.a.length, speeds: [0], species: rd.ends[0] }, { count: by.b.length, speeds: [0], species: rd.ends[1] }, { count: by.air.length, speeds: [0], species: 'N2' }] });
    kinds.forEach((list, ki) => {
      const k = field.kinds[ki];
      list.forEach((m, j) => {
        const p = toPlate({ x: R.x0 + m.u * (R.x1 - R.x0), y: R.y0 + m.v * (R.y1 - R.y0) });
        k.pos[j * 3] = p.x; k.pos[j * 3 + 1] = c.ground + radius + 0.003; k.pos[j * 3 + 2] = p.z;
      });
    });
    field.clock = clock;
    field.write();
    by.salt.forEach((m, j) => {
      const p = toPlate({ x: R.x0 + m.u * (R.x1 - R.x0), y: R.y0 + m.v * (R.y1 - R.y0) });
      at.set(p.x, c.ground + radius * 0.8, p.z); sc.setScalar(radius * 1.5);
      m4.compose(at, qid, sc); salt.setMatrixAt(j, m4);
    });
    salt.count = by.salt.length;
    salt.instanceMatrix.needsUpdate = true;
  };
  // A turn of the stopwatch starts the fronts creeping at once (the first step of the catch-up `tick` carries on).
  group.userData.sync = (live, s2) => {
    st = s2;
    const rd = read(st);
    if (Number.isFinite(fa)) { fa += (rd.fa - fa) * 0.15; fb += (rd.fb - fb) * 0.15; }
    place();
  };
  // The fronts creep to where the stopwatch says (as on the flat plate); reduced motion shows them there at once.
  group.userData.tick = (dt, still) => {
    const rd = read(st);
    if (still) { if (fa !== rd.fa || fb !== rd.fb) { fa = rd.fa; fb = rd.fb; place(); } return; }
    if (!(dt > 0)) return;
    const k = 1 - Math.exp(-dt / 0.6);
    fa += (rd.fa - fa) * k; fb += (rd.fb - fb) * k;
    clock += Math.min(dt, 0.05);
    place();
  };
  place();
  return group;
}


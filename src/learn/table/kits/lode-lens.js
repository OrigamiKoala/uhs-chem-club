/**
 * kits/lode-lens.js — the spectrometer's sample, magnified (Lodestone q5-colour 1 and 5, q6-spin 6).
 *
 * WHY IT IS HERE. The strip shows which colours come out dark; this shows why. White light is photons of every colour, drawn as short
 * waves (violet's waves shortest, red's longest) crossing the sample from the lamp toward the prism. The sample is complex ions, each a
 * metal ion with its six ligands, and above each a pair of short bars, its d-orbital gap, drawn to the energy of the light it takes up.
 * A photon whose colour the complex absorbs is taken up when it reaches the ion it is headed for: it vanishes, the ion's d electron (the
 * dot on the lower bar) jumps up the gap, falls back, and the ion shakes as that energy becomes heat. Every other photon passes on.
 * "Add Ammonia" turns each copper ion's four water ligands into ammonia; the gap grows and red light starts to pass.
 *
 * Every colour and gap is `lodedata.js`'s (COMPLEXES, BANDS, photonKJ). The schedule of photons is a pure function of the clock, so the
 * flat painter and the 3D dress (`lensDress`) show the same photons at the same moment.
 */

import { C, say } from './lode-draw.js';
import { COMPLEXES, BANDS, photonKJ } from '../../engine/lodedata.js';

const DONOR = { h2o: '#b5573a', nh3: '#6f8fb0', cn: '#55524c', f: '#a8c48a' };
/** The six ligands of each complex on the benches, equatorial four first. */
const LIGS = cx => {
  if (cx === 'cu-nh3') return ['nh3', 'nh3', 'nh3', 'nh3', 'h2o', 'h2o'];
  if (cx === 'co-nh3') return Array(6).fill('nh3');
  if (cx === 'co-f') return Array(6).fill('f');
  if (cx === 'fe2-cn' || cx === 'fe3-cn') return Array(6).fill('cn');
  return Array(6).fill('h2o');
};
/** Where each ligand sits round its ion (units, before the ion's size): four round the middle, one above, one below, seen a little from above. */
const LIG_AT = [[1, 0.25], [-1, -0.25], [0.35, -0.55], [-0.35, 0.55], [0, -1.15], [0, 1.15]];

const SPEED = 16;    // units a second
const PERIOD = 2.2;  // seconds between photons of one colour
export const ION_R = 1.05;

/** Where the lens lies inside a spectrometer `f` (units from its corner), or null when it has none. */
export function lensBox(f, stripX1) {
  if (!f.props.lens) return null;
  const h = Math.max(8, Math.min(14, f.size.h - 34));
  return { x: 1.6, y: 5.6, w: stripX1 - 1.6, h };
}

/**
 * The lens at the clock: the ions (place, ligands, how far the electron is up its gap, how hard it shakes) and the photons in flight.
 * `cx` the complex in the holder (null: no sample), `lig` 0..1 how far a copper ion's ligands have changed to ammonia.
 */
export function lensScene(box, cx, clock, lig = 1) {
  if (!cx) return { ions: [], photons: [], gap: 0 };
  const c = COMPLEXES[cx];
  const rows = box.h >= 12 ? 2 : 1;
  const gapU = c.nm ? photonKJ(c.nm) * 0.012 : 0; // bar spacing, units (3 units for 250 kJ/mol)
  const n = Math.max(3, Math.floor((box.w - 6) / 9));
  const ions = Array.from({ length: n }, (_, j) => {
    const row = rows === 2 ? j % 2 : 0;
    const y = box.y + (rows === 2 ? (row ? box.h * 0.74 : box.h * 0.36) : box.h * 0.6);
    return { j, x: box.x + 5 + (j + 0.5) * ((box.w - 8) / n), y, row, kicks: [] };
  });
  const t = clock || 0;
  const photons = [];
  const absorbs = new Set(c.absorb || []);
  // Photons of each colour leave the lamp edge in turn. Photon k of colour i heads for ion (5k + 2i) mod n, on its row.
  BANDS.forEach((band, i) => {
    const phase = i * 0.25;
    const kNow = Math.floor((t - phase) / PERIOD);
    for (let k = kNow; k >= kNow - Math.ceil((box.w / SPEED) / PERIOD) - 1; k--) {
      const t0 = phase + k * PERIOD;
      const ion = ions[(((5 * k + 2 * i) % n) + n) % n];
      const x = box.x + (t - t0) * SPEED;
      const y = ion.y + ((i % 3) - 1) * 0.55;
      const taken = absorbs.has(band.id);
      const tHit = t0 + (ion.x - box.x) / SPEED;
      if (taken && t >= tHit) { if (t - tHit < 1.4) ion.kicks.push(t - tHit); continue; }
      if (x < box.x || x > box.x + box.w) continue;
      photons.push({ x, y, band: band.id, ink: band.css, nm: band.nm });
    }
  });
  for (const ion of ions) {
    const a = ion.kicks.length ? Math.min(...ion.kicks) : null;
    // Up the gap over 0.3 s, held 0.2 s, back down over 0.3 s; the shake follows the fall.
    ion.up = a == null ? 0 : a < 0.3 ? a / 0.3 : a < 0.5 ? 1 : a < 0.8 ? 1 - (a - 0.5) / 0.3 : 0;
    ion.shake = a == null ? 0 : a < 0.5 ? 0 : Math.max(0, 1 - (a - 0.5) / 0.9);
    const amp = 0.08 + ion.shake * 0.38;
    ion.dx = Math.sin(t * 9 + ion.j * 2.1) * amp; ion.dy = Math.cos(t * 7.3 + ion.j * 1.3) * amp * 0.7;
    const water = LIGS(cx === 'cu-nh3' ? 'cu-aq' : cx); const after = LIGS(cx);
    ion.ligs = LIG_AT.map((p, i) => ({ dx: p[0] * ION_R * 1.85, dy: p[1] * ION_R * 1.85, z: i < 4 ? (i % 2 ? -0.35 : 0.35) : (i === 4 ? 1 : -1), id: lig >= (i + 1) / 4 || i >= 4 ? after[i] : water[i] }));
  }
  return { ions, photons, gap: gapU, d: c.d, nm: c.nm };
}

/** A photon as a short wave along its path, its wavelength drawn in proportion to its colour's. */
function wave(ctx, F, p, len = 3.2) {
  const lam = (p.nm / 660) * 1.3; const amp = 0.38;
  ctx.strokeStyle = p.ink; ctx.lineWidth = Math.max(1.6, F.len(0.3));
  ctx.beginPath();
  for (let u = 0; u <= len; u += 0.12) {
    const x = p.x - len + u; const y = p.y + Math.sin((u / lam) * Math.PI * 2) * amp * Math.sin((u / len) * Math.PI);
    if (u === 0) ctx.moveTo(F.x(x), F.y(y)); else ctx.lineTo(F.x(x), F.y(y));
  }
  ctx.stroke(); ctx.lineWidth = 1;
}

/** The flat lens. At 3D On only its window and words are drawn: the ions and photons stand up (`lensDress`). */
export function paintLens(ctx, F, b, box, scene, hasSample) {
  const solid = b.bodies || b.scope === '3d-live';
  ctx.fillStyle = C.win; ctx.fillRect(F.x(box.x), F.y(box.y), F.len(box.w), F.len(box.h));
  ctx.strokeStyle = C.steel; ctx.strokeRect(Math.round(F.x(box.x)) + 0.5, Math.round(F.y(box.y)) + 0.5, Math.round(F.len(box.w)), Math.round(F.len(box.h)));
  // Its name on the title's row, at its right end, so the window holds only particles.
  say(ctx, 'The sample, magnified', F.x(box.x + box.w), F.y(3.2), F.size(1.7, 6), { align: 'right', color: C.dust, maxW: F.len(box.w * 0.42) });
  if (!hasSample) say(ctx, 'No sample', F.x(box.x + box.w / 2), F.y(box.y + box.h / 2), F.size(1.8, 6), { align: 'center', color: C.dim });
  if (!hasSample || solid) return;
  ctx.save(); ctx.beginPath(); ctx.rect(F.x(box.x), F.y(box.y), F.len(box.w), F.len(box.h)); ctx.clip();
  for (const p of scene.photons) wave(ctx, F, p);
  for (const ion of scene.ions) {
    const x = ion.x + ion.dx; const y = ion.y + ion.dy;
    for (const L of ion.ligs.filter(l => l.z < 0)) dotAt(ctx, F, x + L.dx, y + L.dy, 0.55, DONOR[L.id]);
    dotAt(ctx, F, x, y, ION_R, C.metal);
    for (const L of ion.ligs.filter(l => l.z >= 0)) dotAt(ctx, F, x + L.dx, y + L.dy, 0.55, DONOR[L.id]);
    if (scene.gap > 0) {
      // The gap: two short bars, as far apart as the energy of the light this complex takes up, with its d electron.
      const gx = x + 3.3; const lo = y - 0.2; const hi = lo - scene.gap;
      ctx.strokeStyle = C.d3; ctx.lineWidth = Math.max(1.2, F.len(0.2));
      ctx.beginPath(); ctx.moveTo(F.x(gx - 0.8), F.y(lo)); ctx.lineTo(F.x(gx + 0.8), F.y(lo)); ctx.moveTo(F.x(gx - 0.8), F.y(hi)); ctx.lineTo(F.x(gx + 0.8), F.y(hi)); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = ion.up > 0 ? C.amber : C.e;
      ctx.beginPath(); ctx.arc(F.x(gx), F.y(lo + (hi - lo) * ion.up), Math.max(1.6, F.len(0.34)), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function dotAt(ctx, F, x, y, r, ink) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.4, F.len(r)), 0, Math.PI * 2); ctx.fill(); }

/**
 * The lens at 3D On: ion balls with their ligand balls, photons as small glowing rods, each gap as two thin bars standing over its ion
 * with its electron ball. `read(f, state)` gives `{ box, cx, lig }`; positions come from `lensScene` at the dress's own clock.
 */
export function lensDress(THREE, f, state, c, read) {
  const { scale: s, toPlate, box: fbox, own, ground } = c;
  const group = new THREE.Group(); group.name = 'lode-lens';
  const ballGeo = own(new THREE.SphereGeometry(1, 14, 10));
  const std = col => own(new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: 0.15 }));
  const metals = new THREE.InstancedMesh(ballGeo, std(C.metal), 24);
  const ligs = new THREE.InstancedMesh(ballGeo, std('#ffffff'), 24 * 6);
  ligs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(24 * 6 * 3), 3);
  const photonMat = own(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
  const photons = new THREE.InstancedMesh(own(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(1, 1, 4, 8) : new THREE.CylinderGeometry(1, 1, 1, 8)), photonMat, 60);
  photons.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(60 * 3), 3);
  const bars = new THREE.InstancedMesh(own(new THREE.BoxGeometry(1, 1, 1)), std(C.d3), 48);
  const electrons = new THREE.InstancedMesh(ballGeo, own(new THREE.MeshStandardMaterial({ color: C.e, roughness: 0.35, emissive: '#3a2a10', emissiveIntensity: 0.5 })), 24);
  for (const m of [metals, ligs, photons, bars, electrons]) { m.frustumCulled = false; m.count = 0; group.add(m); }
  let fx = f; let st = state; let clock = 0;
  const tmp = new THREE.Object3D(); const col = new THREE.Color(); const across = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  const render = () => {
    const r = read(fx, st);
    const scene = r.box ? lensScene(r.box, r.cx, clock, r.lig) : { ions: [], photons: [] };
    const at = (x, y, h) => { const p = toPlate({ x: fbox.x0 + x, y: fbox.y0 + y }); return [p.x, ground + h * s, p.z]; };
    const lift = r.box ? Math.min(3.6, r.box.h * 0.3) : 3;
    let mi = 0; let li = 0; let bi = 0; let ei = 0; let pi = 0;
    for (const ion of scene.ions) {
      const x = ion.x + ion.dx; const y = ion.y + ion.dy * 0.4;
      const h = lift + ion.dy;
      tmp.position.set(...at(x, y, h)); tmp.quaternion.identity(); tmp.scale.setScalar(ION_R * s); tmp.updateMatrix(); metals.setMatrixAt(mi++, tmp.matrix);
      for (const L of ion.ligs) {
        // In 3D the axial pair stands above and below the ion; the four others lie round it.
        const axial = Math.abs(L.z) === 1;
        tmp.position.set(...at(x + (axial ? 0 : L.dx), y + (axial ? 0 : L.dy * 1.4), h + (axial ? L.z * ION_R * 1.85 : 0)));
        tmp.scale.setScalar(0.55 * s); tmp.updateMatrix(); ligs.setMatrixAt(li, tmp.matrix); ligs.setColorAt(li++, col.set(DONOR[L.id]));
      }
      if (scene.gap > 0) {
        const gx = x + 3.3; const lo = h + 1.2; const hi = lo + scene.gap;
        for (const yy of [lo, hi]) { tmp.position.set(...at(gx, y, yy)); tmp.scale.set(1.6 * s, 0.14 * s, 0.5 * s); tmp.updateMatrix(); bars.setMatrixAt(bi++, tmp.matrix); }
        tmp.position.set(...at(gx, y, lo + 0.3 + (hi - lo) * ion.up)); tmp.scale.setScalar(0.32 * s); tmp.updateMatrix(); electrons.setMatrixAt(ei++, tmp.matrix);
      }
    }
    for (const p of scene.photons) {
      if (pi >= 60) break;
      tmp.position.set(...at(p.x - 1.4, p.y, lift)); tmp.quaternion.copy(across); tmp.scale.set(0.16 * s, 1.2 * s, 0.16 * s); tmp.updateMatrix();
      photons.setMatrixAt(pi, tmp.matrix); photons.setColorAt(pi++, col.set(p.ink));
      tmp.quaternion.identity();
    }
    metals.count = mi; ligs.count = li; bars.count = bi; electrons.count = ei; photons.count = pi;
    for (const m of [metals, ligs, photons, bars, electrons]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  };
  render();
  group.userData.sync = (nf, ns) => { fx = nf || fx; st = ns || st; render(); };
  group.userData.update = group.userData.sync;
  group.userData.tick = (dt, still) => { if (still) return; clock += dt; render(); };
  return group;
}

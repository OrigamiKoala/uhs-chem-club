/**
 * kits/lode-spins.js — between the magnet's poles: the tube's complex ions, magnified (Lodestone q6-spin 1, 5–7, and the Coil).
 *
 * WHY IT IS HERE. The balance shows a pull; this shows what is pulled. Each d electron is a tiny magnet, drawn as an arrow. An electron
 * alone in its orbital (unpaired) is a magnet free to turn. Two in one orbital point opposite ways and cancel, so a pair is drawn as two
 * opposite arrows locked together. With the magnet off, the free arrows point every which way as the ions tumble. Switched on, field
 * lines cross the gap from N to S, the free arrows swing toward them and keep jostling (warmth keeps knocking them), and the pairs do
 * not turn at all: they have nothing to turn. A sample with more free arrows lined up is pulled harder into the field. In a real
 * sample each turns only a very little; the turn is drawn far stronger, which the bench says under the view.
 *
 * Counts are `COMPLEXES[cx].d` and `.unpaired`. A sealed vial shows its ions bare until it is measured, then one arrow per ion, its
 * length the ion's total magnet: its free electrons are never drawn one by one, which would name it.
 */

import { C, say } from './lode-draw.js';
import { COMPLEXES } from '../../engine/lodedata.js';

/** The window between the poles: `{ x, y, w, h }` units from the fixture's corner, given the magnet's own geometry. */
export function spinsBox(cx, cy, poleGap, poleH) {
  return { x: cx - poleGap / 2 + 0.5, y: cy - poleH / 2 + 0.4, w: poleGap - 1, h: poleH - 0.8 };
}

const ARROW = 1.5; // units, one electron's magnet

/**
 * The ions in the window at the clock: two ions, one above the other, each with its arrows round it. `on` 0..1 how far the field has come
 * on. Each arrow: `{ x, y, a, len, paired }` (`a` radians, 0 points from N to S, the field's way).
 */
export function spinScene(box, cx, sealed, measured, on, clock) {
  if (!cx) return { ions: [] };
  const c = COMPLEXES[cx];
  const t = clock || 0;
  const ions = [0, 1].map(k => {
    const x = box.x + box.w * (k ? 0.62 : 0.38); const y = box.y + box.h * (k ? 0.73 : 0.27);
    const arrows = [];
    const tumble = (seed, rate) => Math.sin(t * rate + seed) * 2.6 + Math.sin(t * rate * 0.37 + seed * 2.1) * 1.9 + seed * 1.7;
    if (sealed) {
      if (measured && c.unpaired) {
        const free = tumble(k * 3.1, 0.9);
        const a = free * (1 - on) + on * Math.sin(t * 3.1 + k) * 0.45;
        // Through the ion, longer than the ball by the ion's total magnet (√(n(n + 2)), the same measure the pull uses).
        arrows.push({ x, y, a, len: 1.9 + 0.75 * Math.sqrt(c.unpaired * (c.unpaired + 2)), paired: false, net: true });
      }
      return { x, y, arrows };
    }
    const n = c.unpaired; const pairs = (c.d - c.unpaired) / 2;
    const slots = n + pairs;
    for (let i = 0; i < slots; i++) {
      const ring = (i / Math.max(1, slots)) * Math.PI * 2 + k * 0.4;
      const px = x + Math.cos(ring) * 2.45; const py = y + Math.sin(ring) * 1.55;
      if (i < n) {
        const free = tumble(i * 1.37 + k * 4.2, 0.8 + i * 0.11);
        // Off: each points wherever the tumbling takes it. On: it swings toward the field and keeps jostling about it.
        const a = free * (1 - on) + on * Math.sin(t * (3 + i * 0.4) + i * 2 + k) * 0.5;
        arrows.push({ x: px, y: py, a, len: ARROW, paired: false });
      } else {
        // A pair: two opposite magnets locked together. It tumbles with its ion and the field does not turn it.
        const a = tumble(i * 2.9 + k * 1.1, 0.5);
        arrows.push({ x: px, y: py, a, len: ARROW * 0.9, paired: true });
      }
    }
    return { x, y, arrows };
  });
  return { ions };
}

function arrow(ctx, F, x, y, a, len, ink, w) {
  const dx = Math.cos(a) * len / 2; const dy = Math.sin(a) * len / 2;
  const x0 = F.x(x - dx); const y0 = F.y(y - dy); const x1 = F.x(x + dx); const y1 = F.y(y + dy);
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return;
  const ux = (x1 - x0) / L; const uy = (y1 - y0) / L; const hd = Math.min(L * 0.42, Math.max(3, w * 2.6));
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * hd * 0.8, y1 - uy * hd * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * hd - uy * hd * 0.55, y1 - uy * hd + ux * hd * 0.55); ctx.lineTo(x1 - ux * hd + uy * hd * 0.55, y1 - uy * hd - ux * hd * 0.55); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 1;
}

/** The flat window. At 3D On only its frame, field lines and words are drawn; the ions and arrows stand up (`spinsDress`). */
export function paintSpins(ctx, F, b, box, scene, on, below) {
  const solid = b.bodies || b.scope === '3d-live';
  ctx.fillStyle = C.win; ctx.fillRect(F.x(box.x), F.y(box.y), F.len(box.w), F.len(box.h));
  // The field: lines from N to S once the magnet is on.
  if (on > 0.02) {
    ctx.strokeStyle = `rgba(184,175,160,${0.45 * on})`; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    for (const f of [0.14, 0.5, 0.86]) { const y = F.y(box.y + box.h * f); ctx.beginPath(); ctx.moveTo(F.x(box.x), y); ctx.lineTo(F.x(box.x + box.w), y); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  if (scene.ions.length) {
    say(ctx, 'in the tube, magnified', F.x(below.x), F.y(below.y), F.size(1.55, 5.5), { align: 'center', color: C.dust, maxW: F.len(below.w) });
    say(ctx, 'turning drawn far stronger than real', F.x(below.x), F.y(below.y + 2.5), F.size(1.45, 5.5), { align: 'center', color: C.dim, maxW: F.len(below.w) });
  }
  if (solid) return;
  ctx.save(); ctx.beginPath(); ctx.rect(F.x(box.x), F.y(box.y), F.len(box.w), F.len(box.h)); ctx.clip();
  const w = Math.max(1.4, F.len(0.22));
  for (const ion of scene.ions) {
    ctx.fillStyle = C.metal; ctx.beginPath(); ctx.arc(F.x(ion.x), F.y(ion.y), Math.max(2.2, F.len(0.85)), 0, Math.PI * 2); ctx.fill();
    for (const a of ion.arrows) {
      if (a.paired) {
        // Two opposite arrows side by side: their magnets cancel.
        const nx = -Math.sin(a.a) * 0.28; const ny = Math.cos(a.a) * 0.28;
        arrow(ctx, F, a.x + nx, a.y + ny, a.a, a.len, C.eDim, w * 0.85);
        arrow(ctx, F, a.x - nx, a.y - ny, a.a + Math.PI, a.len, C.eDim, w * 0.85);
      } else arrow(ctx, F, a.x, a.y, a.a, a.len, C.e, a.net ? w * 1.4 : w);
    }
  }
  ctx.restore();
}

/**
 * The window at 3D On: ion balls, each free magnet a rod with a cone on its north end, each pair two opposite rods side by side, and the
 * field as thin rods across the gap once the magnet is on. `read(f, state)` gives `{ box, cx, sealed, measured, on }`.
 */
export function spinsDress(THREE, f, state, c, read) {
  const { scale: s, toPlate, box: fbox, own, ground } = c;
  const group = new THREE.Group(); group.name = 'lode-spins';
  const ballGeo = own(new THREE.SphereGeometry(1, 14, 10));
  const ions = new THREE.InstancedMesh(ballGeo, own(new THREE.MeshStandardMaterial({ color: C.metal, roughness: 0.4, metalness: 0.3 })), 2);
  const freeMat = own(new THREE.MeshStandardMaterial({ color: C.e, roughness: 0.35, emissive: '#3a2a10', emissiveIntensity: 0.3 }));
  const pairMat = own(new THREE.MeshStandardMaterial({ color: '#8a8174', roughness: 0.6 }));
  const netMat = own(new THREE.MeshStandardMaterial({ color: C.e, roughness: 0.4, emissive: '#3a2a10', emissiveIntensity: 0.3 }));
  const rodGeo = own(new THREE.CylinderGeometry(1, 1, 1, 8)); const coneGeo = own(new THREE.ConeGeometry(1, 1, 10));
  const mk = mat => { const r = new THREE.InstancedMesh(rodGeo, mat, 24); const k = new THREE.InstancedMesh(coneGeo, mat, 24); return { r, k }; };
  const free = mk(freeMat); const pair = mk(pairMat); const net = mk(netMat);
  const field = new THREE.InstancedMesh(rodGeo, own(new THREE.MeshStandardMaterial({ color: '#b8afa0', roughness: 0.6, transparent: true, opacity: 0.35 })), 3);
  const all = [ions, free.r, free.k, pair.r, pair.k, net.r, net.k, field];
  for (const m of all) { m.frustumCulled = false; m.count = 0; group.add(m); }
  let fx = f; let st = state; let clock = 0; let onShown = null;
  const tmp = new THREE.Object3D(); const Y = new THREE.Vector3(0, 1, 0); const d = new THREE.Vector3();
  const render = () => {
    const r = read(fx, st);
    if (onShown == null) onShown = r.on;
    const scene = r.box ? spinScene(r.box, r.cx, r.sealed, r.measured, onShown, clock) : { ions: [] };
    const lift = r.box ? r.box.h * 0.55 : 4;
    const at = (x, y, h) => { const p = toPlate({ x: fbox.x0 + x, y: fbox.y0 + y }); return new THREE.Vector3(p.x, ground + h * s, p.z); };
    const n = { ions: 0, fr: 0, fk: 0, pr: 0, pk: 0, nr: 0, nk: 0, f: 0 };
    const put = (rod, cone, key, x, y, a, len, rad, h, side = 0) => {
      // The arrow lies level, pointing at angle a across the plate (0: from N to S); `side` shifts it sideways (a pair's two halves).
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const sideV = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(side * s);
      const mid = at(x, y, h).add(sideV);
      tmp.position.copy(mid).addScaledVector(dir, -0.12 * len * s); tmp.quaternion.setFromUnitVectors(Y, dir); tmp.scale.set(rad * s, len * 0.76 * s, rad * s); tmp.updateMatrix();
      rod.setMatrixAt(n[`${key}r`]++, tmp.matrix);
      tmp.position.copy(mid).addScaledVector(dir, 0.38 * len * s); tmp.scale.set(rad * 2.4 * s, len * 0.26 * s, rad * 2.4 * s); tmp.updateMatrix();
      cone.setMatrixAt(n[`${key}k`]++, tmp.matrix);
    };
    for (const ion of scene.ions) {
      tmp.position.copy(at(ion.x, ion.y, lift)); tmp.quaternion.identity(); tmp.scale.setScalar(0.85 * s); tmp.updateMatrix(); ions.setMatrixAt(n.ions++, tmp.matrix);
      for (const a of ion.arrows) {
        if (a.paired) { put(pair.r, pair.k, 'p', a.x, a.y, a.a, a.len, 0.1, lift, 0.28); put(pair.r, pair.k, 'p', a.x, a.y, a.a + Math.PI, a.len, 0.1, lift, 0.28); } else if (a.net) put(net.r, net.k, 'n', a.x, a.y, a.a, a.len, 0.16, lift);
        else put(free.r, free.k, 'f', a.x, a.y, a.a, a.len, 0.12, lift);
      }
    }
    if (r.box && onShown > 0.02) {
      for (const fr of [0.14, 0.5, 0.86]) {
        const a0 = at(r.box.x, r.box.y + r.box.h * fr, lift); const a1 = at(r.box.x + r.box.w, r.box.y + r.box.h * fr, lift);
        d.copy(a1).sub(a0);
        tmp.position.copy(a0).addScaledVector(d, 0.5); tmp.quaternion.setFromUnitVectors(Y, d.clone().normalize()); tmp.scale.set(0.05 * s, d.length() * onShown, 0.05 * s); tmp.updateMatrix();
        field.setMatrixAt(n.f++, tmp.matrix);
      }
    }
    ions.count = n.ions; free.r.count = n.fr; free.k.count = n.fk; pair.r.count = n.pr; pair.k.count = n.pk; net.r.count = n.nr; net.k.count = n.nk; field.count = n.f;
    for (const m of all) m.instanceMatrix.needsUpdate = true;
  };
  render();
  group.userData.sync = (nf, ns) => { fx = nf || fx; st = ns || st; render(); };
  group.userData.update = group.userData.sync;
  group.userData.tick = (dt, still) => {
    if (still) return;
    clock += dt;
    const target = read(fx, st).on;
    onShown += Math.sign(target - onShown) * Math.min(Math.abs(target - onShown), dt);
    render();
  };
  return group;
}

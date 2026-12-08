/**
 * kits/pot-yield.js — where a furnace's iron goes (Kettle, `q6-stoich` 10).
 *
 * The furnace's panel shows the ore it was fed as formula units of Fe₂O₃ (each two iron atoms and three oxygen atoms), `n` of them
 * for the whole charge, so each iron ball stands for 1/(2n) of the iron fed. Before the key: the units, intact. After it: the oxygen
 * atoms leave (as CO₂, with the CO the furnace supplies), and the iron atoms go where the furnace sends them. As many reach the jar as
 * the furnace's measured yield keeps (`yieldFrac`, the share the balance will read); the rest are lost. The furnace measures only how much
 * is lost, not why, so the bench draws the loss split evenly between ore that never reacted and iron carried off in the slag, and says so.
 *
 * Positions are pure functions of the clock (a six-second cycle that replays the run), drawn flat here and stood up as balls on the panel
 * by `dressYield`. At 3D On the plate keeps the zone names and the note.
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { frameOf, say } from './pot-draw.js';
import { reactorRead } from './pot-read.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const AMBER = PLATE_COLORS.amber;
export const FE_INK = '#9aa0a8';
export const O_INK = '#c0652b';
const SLAG_INK = '#3a2f24';
const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** How the fed iron is shared out: atoms to the jar, ore units left unreacted, atoms in the slag. */
export function yieldShare(yv, yieldFrac) {
  const total = yv.n * yv.perUnit;
  const toJar = Math.round(total * yieldFrac);
  const lost = total - toJar;
  const unreacted = Math.floor(lost / (2 * yv.perUnit));
  return { total, toJar, unreacted, slag: lost - unreacted * yv.perUnit };
}

/** The panel's zones, in fixture units: the ore, the slag and the jar, each with a name and a box for atoms. */
export function yieldZones(P) {
  const top = P.py + 4.2; const bot = P.py + P.ph - 5.6;
  const z = (a, b) => ({ x0: P.px + 1.5 + (P.pw - 3) * a, x1: P.px + 1.5 + (P.pw - 3) * b, y0: top, y1: bot });
  return { ore: z(0, 0.38), slag: z(0.42, 0.6), jar: z(0.64, 1) };
}

/** Every atom at clock `t`: `[x, y, kind, k]` where `k` is how much is left of an oxygen leaving (1 = all of it), in fixture units. */
export function yieldScene(yv, yieldFrac, ran, P, t) {
  const Z = yieldZones(P);
  const S = yieldShare(yv, yieldFrac);
  const u = ((t % 6) + 6) % 6 / 6;
  const go = ran ? ease((u - 0.15) / 0.45) : 0;
  const atoms = [];
  const cols = Math.ceil(yv.n / 2);
  const cw = (Z.ore.x1 - Z.ore.x0) / cols; const ch = (Z.ore.y1 - Z.ore.y0) / 2;
  const jarCols = Math.ceil(S.toJar / 2);
  const jw = (Z.jar.x1 - Z.jar.x0) / Math.max(1, jarCols); const jh = (Z.jar.y1 - Z.jar.y0) / 2;
  let toJar = 0; let toSlag = 0;
  for (let i = 0; i < yv.n; i++) {
    const hx = Z.ore.x0 + (i % cols + 0.5) * cw; const hy = Z.ore.y0 + (Math.floor(i / cols) + 0.5) * ch;
    const shake = k => Math.sin(t * 5 + i * 1.9 + k) * 0.12;
    // The last units in the charge are the ones that never react.
    const reacts = ran && i < yv.n - S.unreacted;
    for (let a = 0; a < yv.perUnit; a++) {
      const sx = hx + (a - (yv.perUnit - 1) / 2) * 1.3; const sy = hy + 0.3;
      let tx = sx; let ty = sy;
      if (reacts) {
        if (toJar < S.toJar) { const j = toJar++; tx = Z.jar.x0 + (j % jarCols + 0.5) * jw; ty = Z.jar.y0 + (Math.floor(j / jarCols) + 0.5) * jh; }
        else { const j = toSlag++; const sc = Math.max(1, S.slag); tx = Z.slag.x0 + (Z.slag.x1 - Z.slag.x0) * ((j + 0.5) / sc); ty = (Z.slag.y0 + Z.slag.y1) / 2 + (j % 2 ? 0.8 : -0.8); }
      }
      atoms.push([sx + (tx - sx) * go + shake(a), sy + (ty - sy) * go + shake(a + 2), 'Fe', 1]);
    }
    for (let o = 0; o < 3; o++) {
      const sx = hx + (o - 1) * 1.1; const sy = hy - 0.9 + (o === 1 ? -0.3 : 0);
      const lift = reacts ? go : 0;
      atoms.push([sx + shake(o + 4), sy - lift * (sy - (P.py + 1.2)) + shake(o + 6), 'O', 1 - lift]);
    }
  }
  return { atoms, S, Z };
}

/** The panel's box, from the fixture (the same numbers the reactor painter uses). */
export const panelOf = f => { const py = f.props.panelTop; return { px: 2.5, pw: f.size.w - 5, py, ph: f.size.h - py - 7 }; };

export function paintYield(ctx, f, r, b, P) {
  const F = frameOf(b);
  const yv = f.props.yieldView;
  const { atoms, S, Z } = yieldScene(yv, f.props.yieldFrac, r.ran, P, b.clock > 0 ? b.clock : 0);
  if (r.ran) {
    if (!b.bodies) { ctx.fillStyle = SLAG_INK; ctx.fillRect(F.x(Z.slag.x0), F.y(Z.slag.y0 + 0.6), F.len(Z.slag.x1 - Z.slag.x0), F.len(Z.slag.y1 - Z.slag.y0 - 1.2)); }
    say(ctx, `UNREACTED ORE (${S.unreacted} UNITS)`, F.x(Z.ore.x0), F.y(P.py + 2.2), F.size(1.6, 5.4), { color: DUST, maxW: F.len(Z.ore.x1 - Z.ore.x0) });
    say(ctx, 'SLAG', F.x(Z.slag.x0), F.y(P.py + 2.2), F.size(1.6, 5.4), { color: DUST });
    say(ctx, 'TO THE JAR', F.x(Z.jar.x0), F.y(P.py + 2.2), F.size(1.6, 5.4), { color: AMBER, weight: 700 });
  } else {
    say(ctx, `ORE FED: ${yv.n} UNITS OF ${yv.label}`, F.x(Z.ore.x0), F.y(P.py + 2.2), F.size(1.6, 5.4), { color: DUST, maxW: F.len(Z.jar.x1 - Z.ore.x0) });
  }
  if (!b.bodies) {
    for (const [x, y, kind, k] of atoms) {
      if (k <= 0.02) continue;
      ctx.globalAlpha = k; ctx.fillStyle = kind === 'Fe' ? FE_INK : O_INK;
      ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.2, F.len(kind === 'Fe' ? 0.6 : 0.45)), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  say(ctx, `Grey: 1/${S.total} of the iron fed. Red: oxygen, leaving as CO₂. Lost iron drawn split evenly; only the loss is measured.`, F.x(P.px + 1.5), F.y(P.py + P.ph - 3.9), F.size(1.35, 5), { color: DIM, maxW: F.len(P.pw - 3) });
}

/** The atoms as balls over the panel, and the slag as a dark slab. */
export function dressYield(f, state, c) {
  const { scale: s, toPlate, box, own } = c;
  const P = panelOf(f);
  const yv = f.props.yieldView;
  let ran = reactorRead(state, f.id).ran;
  const g = new THREE.Group();
  const first = yieldScene(yv, f.props.yieldFrac, ran, P, 0);
  const nFe = first.atoms.filter(a => a[2] === 'Fe').length; const nO = first.atoms.length - nFe;
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const fe = new THREE.InstancedMesh(ball, own(new THREE.MeshStandardMaterial({ color: FE_INK, roughness: 0.35, metalness: 0.6 })), nFe);
  const ox = new THREE.InstancedMesh(ball, own(new THREE.MeshStandardMaterial({ color: O_INK, roughness: 0.45 })), nO);
  const Zs = first.Z.slag;
  const slag = new THREE.Mesh(new THREE.BoxGeometry((Zs.x1 - Zs.x0) * s, 0.006, (Zs.y1 - Zs.y0 - 1.2) * s), own(new THREE.MeshStandardMaterial({ color: SLAG_INK, roughness: 0.9 })));
  const q = toPlate({ x: box.x0 + (Zs.x0 + Zs.x1) / 2, y: box.y0 + (Zs.y0 + Zs.y1) / 2 });
  slag.position.set(q.x, c.ground + 0.004, q.z);
  g.add(fe, ox, slag);
  const tmp = new THREE.Object3D();
  let clock = 0;
  const place = () => {
    slag.visible = ran;
    const { atoms } = yieldScene(yv, f.props.yieldFrac, ran, P, clock);
    let i = 0; let j = 0;
    for (const [x, y, kind, k] of atoms) {
      const p = toPlate({ x: box.x0 + x, y: box.y0 + y });
      const r = (kind === 'Fe' ? 0.6 : 0.45) * s;
      // An oxygen leaving rises off the panel as it goes.
      tmp.position.set(p.x, c.ground + 0.008 + r + (kind === 'O' ? (1 - k) * 0.05 : 0), p.z);
      tmp.scale.setScalar(kind === 'O' ? r * Math.max(0, k) : r);
      tmp.updateMatrix();
      if (kind === 'Fe') fe.setMatrixAt(i++, tmp.matrix); else ox.setMatrixAt(j++, tmp.matrix);
    }
    fe.instanceMatrix.needsUpdate = true; ox.instanceMatrix.needsUpdate = true;
  };
  place();
  g.userData.sync = (fx, st) => { ran = reactorRead(st, fx.id).ran; place(); };
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return g;
}

/**
 * kits/lode-magnet.js — Lodestone's magnetic balance (`magnet`) for q6-spin and boss-coil.
 *
 *   magnet  two pole pieces, a hanging sample tube, and a pull bar. "Switch On" measures the pull on the seated vial (proportional to
 *           n(n + 2), never printing the unpaired count) and stamps `vial.props.pull` so the vial keeps its reading.
 */

import { COMPLEXES, pull as spinPull } from '../../engine/lodedata.js';
import { registerFixture } from './lode-registry.js';
import { C, frameOf, say, title, glide } from './lode-draw.js';
import { spinsBox, spinScene, paintSpins, spinsDress } from './lode-spins.js';
import { liveDress } from './lode-3d.js';
import * as THREE from 'three';

const seated = (state, slotId) => (slotId ? Object.values(state.pieces).find(p => p.zone === `slot:${slotId}`) || null : null);

function gateOpen(state, gate) {
  if (!gate) return true;
  if (gate.kind === 'slot') return Boolean(seated(state, gate.id));
  if (gate.kind === 'rail') {
    const order = state.zones?.rail?.order || [];
    if (order.length < 2) return false;
    return order.some((id, i) => id !== gate.initial[i]);
  }
  return true;
}

/**
 * `gate` (optional): `{ kind: 'rail', id, initial, msg }` or `{ kind: 'slot', id, msg }` keeps Switch On locked until committed.
 */
export function magnetFixture(id, at, { w = 74, h = 44, gate = null, title: ttl = 'Magnet balance' } = {}) {
  const slotId = `${id}.holder`;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  return {
    fixture: {
      id, kind: 'magnet', label: ttl, at: { ...at }, size: { w, h }, dials: {}, runLabel: 'Switch On',
      props: { slot: slotId, gate, last: null }
    },
    slot: { id: slotId, label: 'Sample', at: { x: x0 - 9, y: y0 + h / 2 }, size: { w: 13, h: 18 } }
  };
}

/** What the balance holds: the seated vial, its complex id, its stamped pull, and the last Switch On reading. */
export function magnetRead(state, id) {
  const f = state.fixtures[id];
  const v = seated(state, f.props.slot);
  return { vial: v, cx: v ? v.props.cx : null, pull: v ? (v.props.pull ?? null) : null, last: f.props.last };
}

function paintMagnet(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const r = magnetRead(state, f.id);
  const open = gateOpen(state, p.gate);
  title(ctx, f, F, b);

  const { cx, cy, poleW, poleH, poleGap } = magnetGeom(f);
  // Two pole pieces framing the window on the tube.
  ctx.fillStyle = '#534f49'; ctx.strokeStyle = C.steel; ctx.lineWidth = 1.4;
  ctx.fillRect(F.x(cx - poleGap / 2 - poleW), F.y(cy - poleH / 2), F.len(poleW), F.len(poleH));
  ctx.strokeRect(F.x(cx - poleGap / 2 - poleW), F.y(cy - poleH / 2), F.len(poleW), F.len(poleH));
  ctx.fillRect(F.x(cx + poleGap / 2), F.y(cy - poleH / 2), F.len(poleW), F.len(poleH));
  ctx.strokeRect(F.x(cx + poleGap / 2), F.y(cy - poleH / 2), F.len(poleW), F.len(poleH));
  ctx.lineWidth = 1;
  say(ctx, 'N', F.x(cx - poleGap / 2 - poleW / 2), F.y(cy), F.size(1.9, 6.2), { align: 'center', color: C.text, weight: 700 });
  say(ctx, 'S', F.x(cx + poleGap / 2 + poleW / 2), F.y(cy), F.size(1.9, 6.2), { align: 'center', color: C.text, weight: 700 });

  // Balance beam and hanging sample tube.
  const measured = r.vial && r.pull != null;
  const frac = measured ? Math.min(1, r.pull / 35) : 0;
  const shownFrac = glide(`${f.id}:pull`, b, frac, frac, 0.7);
  const drop = shownFrac * 4.6;
  const pivotX = cx; const pivotY = 10.5;
  ctx.strokeStyle = C.dust; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(F.x(pivotX - 9), F.y(pivotY)); ctx.lineTo(F.x(pivotX + 9), F.y(pivotY)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(F.x(pivotX), F.y(pivotY)); ctx.lineTo(F.x(pivotX), F.y(Math.min(pivotY + 2.4, cy - poleH / 2 + 0.4 - 4) + drop)); ctx.stroke();
  ctx.lineWidth = 1;

  if (r.vial) {
    // The tube hangs from the beam down into the window, which shows its inside; it drops as the field pulls it.
    const sb = spinsBox(cx, cy, poleGap, poleH);
    const c = COMPLEXES[r.cx];
    const tint = r.vial.props.sealedTint ? '#7a7466' : c.tint;
    const tw = 4.2; const ty = Math.min(pivotY + 2.4, sb.y - 4) + drop; const th = Math.max(2, sb.y - 0.4 + drop - ty);
    ctx.fillStyle = tint; ctx.globalAlpha = 0.9;
    ctx.fillRect(F.x(cx - tw / 2), F.y(ty + th * 0.35), F.len(tw), F.len(th * 0.65));
    ctx.globalAlpha = 1;
    ctx.strokeStyle = measured && r.pull > 0 ? C.amber : '#cfd8de';
    ctx.lineWidth = measured && r.pull > 0 ? 2 : 1.3;
    ctx.strokeRect(F.x(cx - tw / 2), F.y(ty), F.len(tw), F.len(th));
    ctx.lineWidth = 1;
  } else {
    say(ctx, 'Load a vial', F.x(cx), F.y(cy + 9), F.size(1.8, 6.5), { align: 'center', color: C.dim });
  }
  // Between the poles, over the tube's lower end: what is in the tube, magnified (`lode-spins.js`).
  const win = spinsBox(cx, cy, poleGap, poleH);
  const on = glide(`${f.id}:on`, b, measured ? 1 : 0, measured ? 1 : 0, 1.0);
  const sealed = r.vial?.props.name === 'Sealed';
  paintSpins(ctx, F, b, win, spinScene(win, r.cx, sealed, measured, on, b.clock), on, { x: cx, y: cy + poleH / 2 + 1.7, w: poleGap + poleW * 2 });

  // Pull bar on the right, clear of the S pole and the Switch On key.
  const bx = f.size.w - 11; const byTop = 10; const byBot = f.size.h - 10; const bh = byBot - byTop;
  ctx.strokeStyle = C.steel; ctx.strokeRect(F.x(bx), F.y(byTop), F.len(5.5), F.len(bh));
  if (measured) {
    const fillH = bh * shownFrac;
    ctx.fillStyle = r.pull > 0 ? C.amber : C.dim;
    ctx.fillRect(F.x(bx), F.y(byBot - fillH), F.len(5.5), F.len(fillH));
    say(ctx, `pull ${r.pull}`, F.x(bx + 2.75), F.y(byTop - 2.2), F.size(1.9, 6.5), { align: 'center', color: r.pull > 0 ? C.amber : C.text, weight: 700 });
  } else {
    say(ctx, 'Pull', F.x(bx + 2.75), F.y(byTop - 2.2), F.size(1.75, 6), { align: 'center', color: C.dust });
  }

  const foot = f.size.h - 3.4;
  const maxFoot = F.len(Math.max(18, f.size.w - 25));
  if (!open) say(ctx, p.gate.msg || 'Complete the step first', F.x(2.2), F.y(foot), F.size(1.75, 6), { color: C.dim, maxW: maxFoot });
  else if (measured) say(ctx, r.pull > 0 ? 'Pulled toward poles' : 'No pull', F.x(2.2), F.y(foot), F.size(1.85, 6.2), { color: r.pull > 0 ? C.amber : C.phosphor, weight: 600, maxW: maxFoot });
  else if (r.vial) say(ctx, 'Press "Switch On"', F.x(2.2), F.y(foot), F.size(1.8, 6), { color: C.dim, maxW: maxFoot });
}

function runMagnet(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  if (!gateOpen(state, p.gate)) return { noop: p.gate.msg || 'Complete the step first.' };
  const v = seated(state, p.slot);
  if (!v) return { noop: 'There is no sample in the holder.' };
  const val = spinPull(COMPLEXES[v.props.cx].unpaired);
  v.props.pull = val;
  p.last = { id: v.id, pull: val };
  return { stamp: {} };
}

/** The balance's geometry, shared by the flat painter and the 3D window. */
function magnetGeom(f) {
  const cx = f.size.w * 0.36; const cy = f.size.h * 0.54;
  const poleW = Math.min(8, f.size.w * 0.14); const poleH = Math.min(11, f.size.h * 0.32); const poleGap = Math.min(13, f.size.w * 0.24);
  return { cx, cy, poleW, poleH, poleGap };
}

/** At 3D On: the balance's live screen and, standing over the pole gap, the tube's ions and their magnets. */
function dressMagnet(f, state, c) {
  const screen = liveDress({ paint: paintMagnet })(f, state, c);
  const spins = spinsDress(THREE, f, state, c, (fx, st) => {
    const r = magnetRead(st, fx.id); const g = magnetGeom(fx);
    const measured = Boolean(r.vial && r.pull != null);
    return { box: spinsBox(g.cx, g.cy, g.poleGap, g.poleH), cx: r.cx, sealed: r.vial?.props.name === 'Sealed', measured, on: measured ? 1 : 0 };
  });
  const g = new c.THREE.Group(); g.add(screen, spins);
  g.userData.sync = (fx, st) => { screen.userData.sync?.(fx, st); spins.userData.sync(fx, st); };
  g.userData.update = (fx, st) => { screen.userData.update?.(fx, st); spins.userData.update(fx, st); };
  g.userData.tick = (dt, still) => { screen.userData.tick?.(dt, still); spins.userData.tick(dt, still); };
  return g;
}

registerFixture('magnet', { paint: paintMagnet, run: runMagnet, live: () => true, dress3d: dressMagnet });

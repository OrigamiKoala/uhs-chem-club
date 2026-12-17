/**
 * kits/pour-show.js — The containers of a pour at 3D On: a jar on its seat opens, rises, moves over the reaction glass, tips and empties
 * into it, then goes back; a container that is not on the table (the water for a solution, the pot's own supply) is set down beside
 * the glass first and taken away after.
 *
 * ONE CLOCK. The glass (`engine/vessel3d.js`) runs the pour's clock and drops each poured particle in while its container is tipped;
 * the containers read the same clock and the same timeline (`engine/pour-timeline.js`), so the stream leaves the mouth when the jar
 * is over the glass and stops when it is empty.
 *
 * HOW A KIT USES IT. The kit's `vessels(f, state)` (`vessel-dress.js`) gives a glass `pours`: [{ kind, tint, piece?: id, proxy?:
 * { name, shape } }]. A pour from a piece moves that piece's 3D container (built by `pot-props3d.js` `buildLabContainer3d` with
 * `pourable`); a pour with `proxy` is a container this file builds beside the glass. After the pour the piece's container stays empty
 * for as long as the glass shows that run.
 *
 * WHAT IS HELD BACK. While a fixture's glass is still pouring and reacting, `pourBusy(fid)` is true: a painter shows the readings of
 * the run (the after side, the lamps) only once the glass has shown the reaction they come from.
 */

import * as THREE from 'three';
import { pourPose, TILT } from '../../engine/pour-timeline.js';
import { buildLabContainer3d } from './pot-props3d.js';
import { TEXT_ANISO, sharpCanvas } from '../../engine/text-res.js';

/* ------------------------------------------------------------------
   THE REGISTRY: pieces poured from, fixtures still showing a run
   ------------------------------------------------------------------ */

const PIECES = new Map();    // piece id -> { clock(), row, kind, anchor: Vector3 (world) }
const FIXTURES = new Map();  // fixture id -> { busy(), live(), seen (ms) }
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
// A glass that has not ticked for this long is no longer on screen (the bench was left): it holds nothing back.
const STALE_MS = 1500;

/** The pour a piece's container is in, or null. */
export const pieceShow = id => PIECES.get(id) || null;

/** True while the glass on fixture `fid` is still pouring or reacting at 3D On. */
export function pourBusy(fid) {
  const f = FIXTURES.get(fid);
  return Boolean(f && now() - f.seen < STALE_MS && f.busy());
}

/** Progress (0..1) of a gas-collecting reaction on fixture `fid` (1 when complete or at 3D Off). */
export function pourGasProgress(fid) {
  const f = FIXTURES.get(fid);
  if (!f || now() - f.seen >= STALE_MS || !f.gasProgress) return 1;
  return f.gasProgress();
}

/** True while any glass is showing a run, and for a moment after (so the readings are painted once it ends). */
export function pourLive() {
  for (const f of FIXTURES.values()) if (now() - f.seen < STALE_MS && f.live()) return true;
  return false;
}

/* ------------------------------------------------------------------
   MOVING A CONTAINER
   ------------------------------------------------------------------ */

const UP = new THREE.Vector3(0, 1, 0);
const lerp = (a, b, k) => a + (b - a) * k;
const tmp = { d: new THREE.Vector3(), axis: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Vector3(), M: new THREE.Vector3(), cap: new THREE.Vector3() };

/**
 * Put a container (`rig` = `group.userData.pourRig` from `buildLabContainer3d`) where it is at time `t` of pour `row`, the glass's
 * mouth at `anchor` (in the container group's own frame), the glass `glassR` across from its middle to its rim.
 */
export function poseContainer(rig, t, row, anchor, glassR = 0) {
  const pose = pourPose(t, row);
  const { body, cap, capHome, fill, mouthY, bodyZ, H, baseR } = rig;
  // The pour leaves over the lip on the glass's side, so that lip is what is brought over the glass's mouth (and, tipped past level,
  // it is the container's lowest point: nothing of it dips below the glass's rim). A gas jar stands mouth to mouth, centred.
  const lip = row.kind === 'gas' ? 0 : (rig.neckR || 0);
  // The lip's path: up from its seat, across to the glass, down onto the mouth as it tips; back the same way.
  const homeY = mouthY;
  const liftY = Math.max(homeY, anchor.y) + H * 0.95 + 0.012;
  const y = lerp(lerp(homeY, liftY, pose.up), anchor.y, pose.tilt);
  // It tips toward the glass, turning about that lip so the lip stays over the glass.
  const d = tmp.d.set(anchor.x, 0, anchor.z - bodyZ);
  if (d.lengthSq() < 1e-8) d.set(1, 0, 0);
  d.normalize();
  const x = lerp(d.x * lip, anchor.x, pose.carry);
  const z = lerp(bodyZ + d.z * lip, anchor.z, pose.carry);
  const axis = tmp.axis.crossVectors(UP, d).normalize();
  const shake = row.kind === 'powder' && pose.flowing ? 0.07 * Math.sin(t * 13) * Math.min(1, pose.tilt) : 0;
  const theta = pose.tilt * (TILT[row.kind] ?? TILT.liquid) + shake;
  tmp.q.setFromAxisAngle(axis, theta);
  // Nothing of the container may be lower than the glass's mouth where it is over the glass: if a shoulder or a base would be, the
  // whole container is held that much higher. (Lateral offsets are left out: the container moves in the plane of `d`.)
  let yHeld = y;
  if (rig.profile) {
    const sn = Math.sin(theta); const cs = Math.cos(theta);
    const along = (x - anchor.x) * d.x + (z - anchor.z) * d.z;
    const R = glassR + rig.baseR;
    let low = Infinity;
    for (const [r, py] of rig.profile) for (const sgn of [1, -1]) {
      const toward = (sgn * r - lip) * cs + (py - mouthY) * sn;
      if (Math.abs(along + toward) < R) low = Math.min(low, y - (sgn * r - lip) * sn + (py - mouthY) * cs);
    }
    if (low < anchor.y) yHeld = y + (anchor.y - low);
  }
  body.quaternion.copy(tmp.q);
  tmp.m.set(d.x * lip, mouthY, d.z * lip).applyQuaternion(tmp.q);
  body.position.set(x - tmp.m.x, yHeld - tmp.m.y, z - tmp.m.z);
  // The cap comes off upward, then is set down on the table beside the container, on the side away from the glass.
  if (cap) {
    const k = pose.cap;
    const rise = Math.min(1, k * 2); const away = Math.max(0, k * 2 - 1);
    tmp.cap.copy(capHome);
    tmp.cap.y += H * 0.35 * rise - (mouthY + H * 0.35) * away;
    tmp.cap.x -= d.x * baseR * 2.6 * away;
    tmp.cap.z -= d.z * baseR * 2.6 * away + baseR * 0.6 * away;
    cap.position.copy(tmp.cap);
  }
  // What is in it runs to the mouth as it tips and leaves as it pours.
  if (fill) {
    const left = Math.max(0, 1 - pose.drain);
    fill.mesh.visible = left > 0.01;
    if (fill.mesh.visible) {
      const len = fill.len * left;
      const toMouth = Math.min(1, theta / (Math.PI / 2));
      const lo = lerp(fill.lo, mouthY - len - 0.0015, toMouth * toMouth);
      fill.mesh.scale.y = left;
      fill.mesh.position.y = lo - fill.geoLo * left;
    }
  }
  return pose;
}

/** Back at rest: upright on its seat, capped, full. */
export function restContainer(rig) {
  rig.body.quaternion.identity();
  rig.body.position.set(0, 0, rig.bodyZ);
  if (rig.cap) rig.cap.position.copy(rig.capHome);
  if (rig.fill) { rig.fill.mesh.visible = true; rig.fill.mesh.scale.y = 1; rig.fill.mesh.position.y = rig.fill.y0; }
}

/**
 * A piece's container's per-frame step (`buildLabContainer3d` with `pourId` sets it as the group's `tick`): follow the pour the
 * piece is in, or stand at rest.
 */
export function pieceTick(group, pieceId) {
  const rig = group.userData.pourRig;
  let wasMoved = false;
  return () => {
    const show = PIECES.get(pieceId);
    if (!show) { if (wasMoved) { restContainer(rig); wasMoved = false; } return; }
    const local = group.worldToLocal(tmp.M.copy(show.anchor));
    poseContainer(rig, show.clock(), show.row, local, show.glassR);
    wasMoved = true;
  };
}

/** Make a piece's container (`buildLabContainer3d`) follow the pours it is bound to. Returns the container. */
export function pourable(container, pieceId) {
  if (container?.userData?.pourRig && pieceId) container.userData.tick = pieceTick(container, pieceId);
  return container;
}

/* ------------------------------------------------------------------
   THE GLASS'S SIDE: binding pieces, building proxies
   ------------------------------------------------------------------ */

const WATER = '#6f8fb0';

/** A text label that faces the camera (a proxy container's name). */
function nameSprite(text, own, width) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  const x = sharpCanvas(cv, 320, 112);
  if (!x) return null;
  x.fillStyle = 'rgba(16,14,11,0.94)'; x.fillRect(8, 8, cv.width - 16, cv.height - 16);
  x.strokeStyle = '#d8a24a'; x.lineWidth = 6; x.strokeRect(8, 8, cv.width - 16, cv.height - 16);
  x.font = `700 ${text.length > 10 ? 40 : 52}px Quantico, "JetBrains Mono", monospace`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f5f0e6';
  x.fillText(text, cv.width / 2, cv.height / 2 + 2, cv.width - 30);
  const tex = own(new THREE.CanvasTexture(cv));
  tex.anisotropy = TEXT_ANISO;
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })));
  sp.scale.set(width, width * 0.35, 1);
  sp.renderOrder = 6;
  return sp;
}

/**
 * The pours of the glasses on one fixture, for `vessel-dress.js`. `c` is the dress's context, `group` the dress's group.
 *   sync(fid, rec, sp)   after the glass is set: bind its pieces, build its proxies (or clear them when it has no pours)
 *   tick(rec)            each frame: move the proxies, keep each piece's target on the glass's mouth
 *   watch(fid, recs)     register the fixture's busy test
 */
export function pourRig(c, group) {
  const { own, scale: s } = c;
  const v3 = new THREE.Vector3();

  const clear = rec => {
    for (const id of rec.bound || []) if (PIECES.get(id)?.rec === rec) PIECES.delete(id);
    rec.bound = [];
    for (const px of rec.proxies || []) { group.remove(px.group); }
    rec.proxies = [];
    rec.pourSig = '';
  };

  const anchorWorld = (rec, kind, out) => {
    const m = rec.v.mouth(kind);
    rec.v.group.updateWorldMatrix(true, false);
    return rec.v.group.localToWorld(out.set(m[0], m[1], m[2]));
  };

  function sync(fid, rec, sp) {
    const pours = Array.isArray(sp.pours) && sp.pours.length ? sp.pours : null;
    const sig = pours ? `${sp.sig}|${JSON.stringify(pours)}` : '';
    if (sig === rec.pourSig) return;
    clear(rec);
    if (!pours) return;
    rec.pourSig = sig;
    const tl = () => rec.v.timeline;
    // The glass has just been set: its timeline is the one these pours make (or none, when it shows the end at once).
    pours.forEach((p, k) => {
      const rowOf = () => tl()?.rows[k] || null;
      const clock = () => (tl() ? rec.v.showClock : Infinity);
      if (p.piece) {
        const show = { rec, kind: p.kind, anchor: new THREE.Vector3(), glassR: rec.v.dims.w / 2, clock, get row() { return rowOf() || STILL_ROW(p.kind); } };
        anchorWorld(rec, p.kind, show.anchor);
        PIECES.set(p.piece, show);
        rec.bound.push(p.piece);
      } else if (p.proxy) {
        // A container that is not on the table: built here, the size of a reagent jar, beside the glass on the side away from the seats.
        const hw = 8.5 * s; const hh = 6.6 * s;
        const shape = p.proxy.shape || (p.kind === 'gas' ? 'gas' : p.kind === 'powder' ? 'jar' : 'bottle');
        const cont = buildLabContainer3d({ hw, hh, own }, {
          shape, fillKind: p.kind, fillColor: p.tint || WATER, fillAlpha: p.kind === 'liquid' ? 0.5 : 0.7, fillLevel: 0.6
        });
        const holder = new THREE.Group();
        holder.add(cont);
        const label = p.proxy.name ? nameSprite(p.proxy.name, own, hw * 1.7) : null;
        if (label) holder.add(label);
        holder.visible = false;
        group.add(holder);
        const side = p.proxy.side ?? 1;
        const rig = cont.userData.pourRig;
        const off = (rec.v.dims.w / 2 + rig.baseR * 2.6) * side;
        rec.proxies.push({ group: holder, cont, label, rig, off, kind: p.kind, rowOf });
      }
    });
  }

  function tick(rec) {
    if (!rec.pourSig) return;
    for (const id of rec.bound) { const show = PIECES.get(id); if (show?.rec === rec) anchorWorld(rec, show.kind, show.anchor); }
    if (!rec.proxies.length) return;
    const t = rec.v.timeline ? rec.v.showClock : Infinity;
    for (const px of rec.proxies) {
      const row = px.rowOf();
      if (!row || !Number.isFinite(t) || t < row.t0) { px.group.visible = false; continue; }
      const pose = pourPose(t, row);
      if (pose.gone || pose.appear <= 0.01) { px.group.visible = false; continue; }
      px.group.visible = true;
      const vp = rec.v.group.position;
      px.group.position.set(vp.x + px.off, vp.y + (1 - pose.appear) * 0.05, vp.z);
      px.group.scale.setScalar(Math.max(0.02, pose.appear));
      const m = rec.v.mouth(px.kind);
      v3.set(vp.x + m[0] - px.group.position.x, vp.y + m[1] - px.group.position.y, vp.z + m[2] - px.group.position.z);
      poseContainer(px.rig, t, row, v3, rec.v.dims.w / 2);
      if (px.label) px.label.position.set(px.rig.body.position.x, px.rig.body.position.y + px.rig.H * 1.55, px.rig.body.position.z);
    }
  }

  function watch(fid, recs) {
    const f = {
      seen: now(),
      busy: () => { for (const rec of recs.values()) if (rec.v.group.visible && rec.v.busy) return true; return false; },
      live: () => { for (const rec of recs.values()) if (rec.v.group.visible && Number.isFinite(rec.v.showClock)) return true; return false; },
      gasProgress: () => {
        for (const rec of recs.values()) if (rec.v.group.visible && rec.v.gasProgress != null) return rec.v.gasProgress;
        return 1;
      }
    };
    FIXTURES.set(fid, f);
    return () => { f.seen = now(); };
  }

  return { sync, tick, watch, clear };
}

/** A pour that is over (the glass shows its end at once): the container stands at rest, empty. */
const STILL_ROW = kind => ({ t0: 0, pre: 0, flowA: 0, flowB: 1e-6, end: 0, kind, proxy: false });

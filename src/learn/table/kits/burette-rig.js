/**
 * kits/burette-rig.js — the 3D burette of every titration bench: a cast-iron retort stand and clamp, a graduated glass tube of base hanging
 * over the flask's mouth, and the stopcock button on it that pours while it is held. The pot kit's titrator (`pot-titrate.js`) and the ph
 * kit's burette (`ph-burette.js`) stand the same one.
 */

import * as THREE from 'three';
import { isHoldingRun } from '../gestures.js';
import { TEXT_ANISO, sharpCanvas } from '../../engine/text-res.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { say } from './pot-draw.js';

const AMBER = PLATE_COLORS.amber;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;

/** The stopcock button's rect in the fixture's units, for a flask whose centre is at x = 14: the fixture's Run key. */
export const TAP_RECT = Object.freeze({ x0: 7.5, x1: 20.5, y0: 22.2, y1: 27.2 });

/** The burette over its flask on the flat table (3D Off), the flask's centre at `x`; `bare` is the flask alone. `clear`: the liquid has no colour of its own. */
export function paintBuretteFlat(ctx, F, { x: fx, mL, cap, ink, clear, holding, clock, bare = false }) {
  if (bare) { flatFlask(ctx, F, fx, ink, clear); return; }
  // Retort stand rod & clamp
  ctx.fillStyle = '#3a3732';
  ctx.fillRect(F.x(fx - 11.8), F.y(3.5), F.len(1.4), F.len(45.5));
  ctx.fillRect(F.x(fx - 11.8), F.y(47.8), F.len(22.5), F.len(1.8));
  ctx.fillStyle = STEEL;
  ctx.fillRect(F.x(fx - 10.4), F.y(12.2), F.len(7.6), F.len(1.3));
  // Vertical burette tube directly centered over flask
  const tw = 5.4; const tx = fx - tw / 2; const ty = 4.0; const th = 17.8;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(tx), F.y(ty), F.len(tw), F.len(th));
  const level = th * (mL / cap);
  ctx.fillStyle = '#7f9cb8'; ctx.globalAlpha = 0.65;
  ctx.fillRect(F.x(tx) + 1, F.y(ty + level), F.len(tw) - 2, F.len(th - level));
  ctx.globalAlpha = 1;
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(tx)) + 0.5, Math.round(F.y(ty)) + 0.5, Math.round(F.len(tw)), Math.round(F.len(th)));
  for (let m = 0; m <= cap; m += 10) {
    const yy = ty + (m / cap) * th;
    ctx.strokeStyle = DIM; ctx.beginPath(); ctx.moveTo(F.x(tx - 1.1), F.y(yy)); ctx.lineTo(F.x(tx), F.y(yy)); ctx.stroke();
    say(ctx, String(m), F.x(tx - 1.6), F.y(yy), F.size(1.7, 5.5), { align: 'right', color: DIM });
  }
  ctx.strokeStyle = AMBER; ctx.beginPath(); ctx.moveTo(F.x(tx - 1.2), F.y(ty + level)); ctx.lineTo(F.x(tx + tw), F.y(ty + level)); ctx.stroke();
  // Burette tip below the stopcock button
  ctx.fillStyle = STEEL;
  ctx.fillRect(F.x(fx - 0.45), F.y(27.2), F.len(0.9), F.len(3.4));
  if (holding) {
    const dy = (clock * 14) % 4;
    ctx.fillStyle = '#9ab8d4'; ctx.beginPath(); ctx.arc(F.x(fx), F.y(30.8 + dy), F.len(0.55), 0, Math.PI * 2); ctx.fill();
  }
  flatFlask(ctx, F, fx, ink, clear);
}

function flatFlask(ctx, F, fx, ink, clear) {
  const neckY = 32.6; const bodyY = 36.2; const baseY = 47.4;
  const poly = (pts, fill, stroke) => {
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(F.x(x), F.y(y)) : ctx.moveTo(F.x(x), F.y(y)))); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  };
  poly([[fx - 2.8, neckY], [fx + 2.8, neckY], [fx + 2.8, bodyY], [fx + 9.8, baseY], [fx - 9.8, baseY], [fx - 2.8, bodyY]], '#100f0c', STEEL);
  ctx.save();
  ctx.globalAlpha = clear ? 0.35 : 0.82;
  poly([[fx + 3.2, bodyY + 2.2], [fx + 9.2, baseY - 0.4], [fx - 9.2, baseY - 0.4], [fx - 3.2, bodyY + 2.2]], ink, null);
  ctx.restore();
}

/** Canvas label for the 3D stopcock button on the burette. */
function makeTapLabelTex(label) {
  const W = 160; const H = 64;
  const cv = document.createElement('canvas');
  const ctx = sharpCanvas(cv, W, H);
  if (!ctx) return new THREE.CanvasTexture(cv);
  ctx.fillStyle = '#3d2a12';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#e59b24';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, W - 6, H - 6);
  ctx.fillStyle = '#f6d598';
  ctx.font = '700 28px "JetBrains Mono", "Quantico", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, W / 2, H / 2 + 1);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = TEXT_ANISO;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * One burette over the flask centred at (`x`, `y`) in the fixture's units, `flaskH` units tall. `hot` is the point of the fixture's Run key (in
 * the same units): a press on the button is a press there. `read()` gives `{ mL, presses }`, `cap` what the tube holds. Returns
 * `{ group, sync, tick }`.
 */
export function buretteRig(c, { fid, x, y, flaskH: flaskUnits, hot, label = 'Hold', cap = 50, read }) {
  const { scale: s, toPlate, box, ground, own, mats } = c;
  const fc = toPlate({ x: box.x0 + x, y: box.y0 + y });
  const flaskH = flaskUnits * s;
  const rig = new THREE.Group();
  rig.name = 'burette-rig-3d';
  rig.position.set(fc.x, ground, fc.z);
  const hotUnits = { x: box.x0 + hot.x, y: box.y0 + hot.y };

  const standMat = own(new THREE.MeshStandardMaterial({ color: '#2b2926', roughness: 0.72, metalness: 0.55 }));
  const rodMat = own(new THREE.MeshStandardMaterial({ color: '#8f9396', roughness: 0.35, metalness: 0.8 }));
  const brassMat = own(new THREE.MeshStandardMaterial({ color: '#c48d36', roughness: 0.35, metalness: 0.72 }));
  const glassMat = mats?.labGlass || own(new THREE.MeshPhysicalMaterial({ color: '#dbe7ef', transparent: true, opacity: 0.32, roughness: 0.12, metalness: 0.05 }));
  const liqMat = own(new THREE.MeshStandardMaterial({ color: '#7fa3c4', transparent: true, opacity: 0.62, roughness: 0.25 }));
  const tickMat = own(new THREE.MeshStandardMaterial({ color: '#e6dfd0', roughness: 0.6 }));

  // Retort stand base (under & slightly behind the flask) + vertical steel rod behind the flask
  const baseW = 16 * s; const baseD = 18 * s; const baseH = 0.008;
  const base = new THREE.Mesh(new THREE.BoxGeometry(baseW, baseH, baseD), standMat);
  base.position.set(0, baseH / 2, -2.5 * s);
  rig.add(base);

  const rodZ = -9.5 * s;
  const rodH = flaskH + 0.29;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, rodH, 10), rodMat);
  rod.position.set(0, rodH / 2, rodZ);
  rig.add(rod);

  // Burette geometry hanging vertically directly over the flask mouth (x = 0, z = 0 in rig space)
  const tipBottomY = flaskH + 0.012;
  const tipH = 0.032;
  const stopcockY = tipBottomY + tipH + 0.012;
  const tubeBottomY = stopcockY + 0.014;
  const tubeH = 0.21;
  const tubeR = 0.0145;

  // Clamp bosshead + arm gripping the burette to the stand rod
  const clampY = tubeBottomY + tubeH * 0.52;
  const boss = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.026), standMat);
  boss.position.set(0, clampY, rodZ);
  rig.add(boss);
  const armLen = Math.abs(rodZ) - tubeR;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, armLen, 8), rodMat);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0, clampY, rodZ + armLen / 2);
  rig.add(arm);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(tubeR + 0.003, 0.0035, 8, 18), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, clampY, 0);
  rig.add(collar);

  // Tapered glass tip
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(tubeR * 0.65, 0.003, tipH, 12, 1, true), glassMat);
  tip.position.set(0, tipBottomY + tipH / 2, 0);
  rig.add(tip);

  // Glass burette cylinder + flared top rim
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(tubeR, tubeR, tubeH, 16, 1, true), glassMat);
  tube.position.set(0, tubeBottomY + tubeH / 2, 0);
  rig.add(tube);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(tubeR * 1.08, 0.0022, 8, 18), glassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, tubeBottomY + tubeH, 0);
  rig.add(rim);

  // Graduation rings (0, 10, 20, 30, 40, 50 mL) along the burette
  for (let i = 0; i <= 5; i++) {
    const yy = tubeBottomY + (i / 5) * (tubeH * 0.9) + tubeH * 0.05;
    const tick = new THREE.Mesh(new THREE.TorusGeometry(tubeR + 0.0008, 0.001, 6, 16, Math.PI), tickMat);
    tick.rotation.x = Math.PI / 2;
    tick.position.set(0, yy, 0);
    rig.add(tick);
  }

  // Liquid column inside the burette (height shrinks as vMl increases from 0 to 50 mL)
  const liqMaxH = tubeH * 0.92;
  const liqGeo = new THREE.CylinderGeometry(tubeR * 0.82, tubeR * 0.82, 1, 14);
  const liqMesh = new THREE.Mesh(liqGeo, liqMat);
  rig.add(liqMesh);

  // Stopcock housing + interactive 3D release button mounted directly on the burette!
  const stopGroup = new THREE.Group();
  stopGroup.position.set(0, stopcockY, 0);
  rig.add(stopGroup);

  const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 12), standMat);
  valveBody.rotation.z = Math.PI / 2;
  valveBody.userData.hotUnits = hotUnits;
  stopGroup.add(valveBody);

  // Brass tap lever + clearly labeled HOLD button facing the player
  const lever = new THREE.Group();
  lever.position.set(0.016, 0, 0);
  stopGroup.add(lever);

  const btnW = 0.1; const btnH = 0.046; const btnD = 0.016;
  const btnHousing = new THREE.Mesh(new THREE.BoxGeometry(btnW, btnH, btnD), brassMat);
  btnHousing.position.set(btnW / 2 - 0.004, 0, 0.008);
  btnHousing.rotation.x = -0.55;
  btnHousing.userData.hotUnits = hotUnits;
  lever.add(btnHousing);

  const tapTex = own(makeTapLabelTex(label.toUpperCase()));
  const tapFaceMat = own(new THREE.MeshStandardMaterial({
    map: tapTex, emissive: new THREE.Color('#2a1a06'), emissiveIntensity: 0.45, roughness: 0.5
  }));
  const btnFace = new THREE.Mesh(new THREE.PlaneGeometry(btnW * 0.94, btnH * 0.88), tapFaceMat);
  btnFace.position.set(0, 0, btnD / 2 + 0.0008);
  btnFace.userData.hotUnits = hotUnits;
  btnHousing.add(btnFace);

  // Generous invisible hit proxy around the stopcock button so pressing/holding is effortless
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(btnW + 0.04, btnH + 0.035, 0.055),
    own(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hitProxy.position.set(btnW / 2 - 0.004, 0, 0.012);
  hitProxy.userData.hotUnits = hotUnits;
  lever.add(hitProxy);

  // Falling droplet from the burette tip into the flask mouth
  const dropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.005, 10, 8), liqMat);
  dropMesh.visible = false;
  rig.add(dropMesh);

  let lastCount = -1;
  let dropT = 9;
  const sync = () => {
    const r = read();
    const hNow = liqMaxH * Math.max(0.01, 1 - r.mL / cap);
    liqMesh.scale.set(1, hNow, 1);
    liqMesh.position.set(0, tubeBottomY + hNow / 2, 0);
    if (lastCount >= 0 && r.presses > lastCount) dropT = 0;
    lastCount = r.presses;
  };
  sync();
  const tick = (dt, still) => {
    if (still || !(dt > 0)) return;
    const holding = isHoldingRun(fid);
    // The button tilts a little while it is held.
    lever.rotation.z += ((holding ? 0.35 : 0) - lever.rotation.z) * Math.min(1, dt * 16);
    if (holding || dropT < 0.28) {
      dropT = (dropT + dt) % 0.28;
      if (!holding && dropT > 0.24) { dropMesh.visible = false; dropT = 9; return; }
      const u = dropT / 0.28;
      dropMesh.visible = true;
      dropMesh.position.set(0, tipBottomY - u * (tipBottomY - flaskH * 0.45), 0);
    } else {
      dropMesh.visible = false;
    }
  };
  return { group: rig, sync, tick };
}

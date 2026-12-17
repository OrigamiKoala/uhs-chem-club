/**
 * kits/pot-hsab3d.js — 3D core-and-cloud ion spheres, vertical Cloud Probe plates,
 * and 3D Bond Viewer for Kettle's q9-hsab (Hard–Soft Ions).
 *
 * Shared by Stage 1 (draggable `hsabion` pieces + `hsabprobe` tester with two vertical plates)
 * and Stage 3 (`hsabbond` Bond Viewer showing separate hard spheres vs overlapping soft clouds).
 * Every ion has a solid 3D spherical core with one label on the core, surrounded by a translucent
 * 3D spherical electron cloud that visibly warps when a soft ion is tested or paired.
 */

import * as THREE from 'three';
import { IONS, ionText } from '../../engine/reactdata.js';
import { probeIon } from '../../engine/reactdata-hsab.js';
import { inkOfIon } from './pot-ionic.js';
import { TEXT_ANISO, sharpCanvas } from '../../engine/text-res.js';

const DARK_IONS = new Set(['I', 'Cu2', 'O', 'Ba', 'Fe2', 'Fe3', 'NO3']);

/** Crisp single-label sprite texture with transparent background (node-safe). */
function makeCoreLabelTexture(text, lightText = false) {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 128;
  const cv = document.createElement('canvas');
  const ctx = sharpCanvas(cv, W, H);
  if (!ctx) return null;
  ctx.clearRect(0, 0, W, H);
  ctx.font = '700 66px "Quantico", "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = lightText ? 'rgba(18, 16, 12, 0.88)' : 'rgba(245, 240, 230, 0.72)';
  ctx.strokeText(text, W / 2, H / 2 + 2);
  ctx.fillStyle = lightText ? '#f6f2e8' : '#14120e';
  ctx.fillText(text, W / 2, H / 2 + 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = TEXT_ANISO;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp plate polarity sign (`+` or `−`) texture (node-safe). */
function makePlateSignTexture(sign, color) {
  if (typeof document === 'undefined') return null;
  const N = 128;
  const cv = document.createElement('canvas');
  const ctx = sharpCanvas(cv, N, N);
  if (!ctx) return null;
  ctx.clearRect(0, 0, N, N);
  ctx.font = '700 84px "Quantico", "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(16, 14, 11, 0.85)';
  ctx.strokeText(sign, N / 2, N / 2 + 2);
  ctx.fillStyle = color;
  ctx.fillText(sign, N / 2, N / 2 + 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = TEXT_ANISO;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const CLOUD_TINT = Object.freeze({
  Ca: 0xded4b4,
  Mg: 0xc2d4a4,
  F: 0xa4d4c6,
  Ag: 0xc6d0de,
  I: 0xb69ce0,
  Pb2: 0xd8c47a,
  S: 0xe0d276
});

/**
 * Build one 3D ion: a solid spherical core with one label on the core,
 * wrapped in a translucent 3D spherical electron cloud.
 *
 * Returns `{ group, cloudGroup, coreR, cloudR, hard, charge }`.
 */
export function buildHsabIon3d(ionId, { own, radius, labelScale = 1, centerY = null } = {}) {
  const data = probeIon(ionId);
  const hard = Boolean(data.hard);
  const charge = IONS[ionId]?.q ?? 0;

  // Core is a true 3D sphere; soft ions have a noticeably larger, puffier cloud around their core.
  const coreR = radius * (hard ? 0.44 : 0.40);
  const cloudR = radius * (hard ? 0.72 : 0.98);
  const cy = centerY ?? (cloudR + 0.004);

  const group = new THREE.Group();
  group.name = `hsab-ion-${ionId}`;

  // Solid 3D spherical core
  const coreMat = own(new THREE.MeshStandardMaterial({
    color: new THREE.Color(inkOfIon(ionId)),
    roughness: 0.34,
    metalness: 0.12
  }));
  const core = new THREE.Mesh(own(new THREE.SphereGeometry(coreR, 24, 18)), coreMat);
  core.position.y = cy;
  core.castShadow = true;
  core.receiveShadow = true;
  core.renderOrder = 2;
  group.add(core);

  // Translucent 3D spherical electron cloud (inner denser shell + outer diffuse shell)
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(0, cy, 0);
  const tint = CLOUD_TINT[ionId] ?? 0xc8c4b8;

  const innerCloudMat = own(new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.25,
    metalness: 0.0,
    transparent: true,
    opacity: hard ? 0.28 : 0.24,
    depthWrite: false
  }));
  const innerCloud = new THREE.Mesh(own(new THREE.SphereGeometry(cloudR * 0.84, 24, 18)), innerCloudMat);
  innerCloud.renderOrder = 4;

  const outerCloudMat = own(new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.18,
    metalness: 0.0,
    transparent: true,
    opacity: hard ? 0.15 : 0.14,
    depthWrite: false
  }));
  const outerCloud = new THREE.Mesh(own(new THREE.SphereGeometry(cloudR, 24, 18)), outerCloudMat);
  outerCloud.renderOrder = 5;

  cloudGroup.add(innerCloud, outerCloud);
  group.add(cloudGroup);

  // Exactly one crisp label centered right on the core sphere
  const labelTex = makeCoreLabelTexture(ionText(ionId), DARK_IONS.has(ionId));
  if (labelTex) {
    own(labelTex);
    const spMat = own(new THREE.SpriteMaterial({
      map: labelTex,
      transparent: true,
      depthTest: false,
      depthWrite: false
    }));
    const sprite = new THREE.Sprite(spMat);
    sprite.position.set(0, cy, 0);
    const sw = coreR * 2.15 * labelScale;
    sprite.scale.set(sw, sw * 0.5, 1);
    sprite.renderOrder = 8;
    group.add(sprite);
  }

  return { group, cloudGroup, coreR, cloudR, hard, charge, cy };
}

/**
 * Interactive draggable `hsabion` piece (`piece3d`).
 * When seated in the Cloud Probe socket and tested, its 3D cloud warps toward the attracting plate
 * (barely budging for hard ions; stretching dramatically into a 3D ellipsoid for soft ions).
 */
export function buildHsabIonPiece3d(p, state, c, probeRead) {
  const { s, own } = c;
  const ionId = p.props.ion;
  const radius = 5.6 * s;
  const built = buildHsabIon3d(ionId, { own, radius });
  const { group, cloudGroup, coreR, hard, charge, cy } = built;

  // + plate is on the left (-x), - plate is on the right (+x)
  const pullDir = charge < 0 ? -1 : 1;

  let targetWarp = 0;
  let warp = 0;
  let phase = 0;

  const readWarp = (piece, st) => {
    if (!piece || !st) return 0;
    const zone = String(piece.zone || '');
    if (!zone.startsWith('slot:')) return 0;
    const slotId = zone.slice(5);
    const fid = slotId.split('.')[0];
    const r = probeRead(st, fid);
    return r && r.ran && r.piece?.id === piece.id ? 1 : 0;
  };

  const applyWarp = (w, shimmer = 0) => {
    if (hard) {
      // Hard ion: holds its tight spherical cloud (tiny imperceptible twitch only)
      const sx = 1 + w * 0.04;
      const syz = 1 - w * 0.015;
      cloudGroup.scale.set(sx, syz, syz);
      cloudGroup.position.set(pullDir * w * coreR * 0.08, cy, 0);
    } else {
      // Soft ion: cloud visibly stretches into a 3D ellipsoid pulled toward the attracting plate
      const pulse = w * shimmer * 0.035;
      const sx = 1 + w * 0.62 + pulse;
      const syz = 1 - w * 0.22 - pulse * 0.3;
      cloudGroup.scale.set(sx, syz, syz);
      cloudGroup.position.set(pullDir * w * coreR * 0.98, cy, 0);
    }
  };

  targetWarp = readWarp(p, state);
  warp = targetWarp;
  applyWarp(warp, 0);

  group.userData.height = built.cloudR * 2 + 0.008;
  group.userData.sync = (piece, st) => {
    targetWarp = readWarp(piece, st);
  };
  group.userData.tick = (dt, still) => {
    if (still) {
      warp = targetWarp;
      applyWarp(warp, 0);
      return;
    }
    phase += dt * 3.2;
    const k = Math.min(1, dt * 7.5);
    warp += (targetWarp - warp) * k;
    if (Math.abs(targetWarp - warp) < 0.002) warp = targetWarp;
    applyWarp(warp, Math.sin(phase));
  };

  return group;
}

/**
 * 3D dress for `hsabprobe`: two vertical magnetic/electric plates rising out of the tabletop
 * on either side of the central ion socket, energizing when Test is pressed.
 */
export function dressProbe3d(f, state, c, probeRead) {
  const { scale: s, toPlate, own, box, ground, mats } = c;
  const group = new THREE.Group();
  group.name = 'hsab-probe-3d';

  const slotX = f.size.w * 0.5;
  const slotY = f.size.h * 0.5 - 1.5;
  const plateOffset = 14.5; // table units left & right of center socket
  const plateW = 1.6 * s;
  const plateH = 12.0 * s;
  const plateD = 15.0 * s;
  const baseH = 1.4 * s;

  const steelMat = mats?.labSteel || own(new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.48, metalness: 0.68 }));
  const brassMat = mats?.brass || own(new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.38, metalness: 0.72 }));

  const posMat = own(new THREE.MeshStandardMaterial({
    color: 0x3f6f9c, roughness: 0.34, metalness: 0.52,
    emissive: new THREE.Color(0x2d6aa3), emissiveIntensity: 0.08
  }));
  const negMat = own(new THREE.MeshStandardMaterial({
    color: 0x9c4d3f, roughness: 0.34, metalness: 0.52,
    emissive: new THREE.Color(0xa84432), emissiveIntensity: 0.08
  }));

  const makePlate = (dx, faceMat, sign, signColor) => {
    const g = new THREE.Group();
    const pt = toPlate({ x: box.x0 + slotX + dx, y: box.y0 + slotY });
    g.position.set(pt.x, ground + 0.001, pt.z);

    // Base mounting foot
    const foot = new THREE.Mesh(own(new THREE.BoxGeometry(plateW * 2.4, baseH, plateD * 1.12)), steelMat);
    foot.position.y = baseH / 2;
    foot.castShadow = true;
    foot.receiveShadow = true;
    g.add(foot);

    // Vertical plate body
    const plate = new THREE.Mesh(own(new THREE.BoxGeometry(plateW, plateH, plateD)), faceMat);
    plate.position.y = baseH + plateH / 2;
    plate.castShadow = true;
    plate.receiveShadow = true;
    g.add(plate);

    // Top brass cap rail
    const cap = new THREE.Mesh(own(new THREE.BoxGeometry(plateW * 1.15, 0.7 * s, plateD * 1.03)), brassMat);
    cap.position.y = baseH + plateH + 0.35 * s;
    cap.castShadow = true;
    g.add(cap);

    // Polarity sign sprite above plate
    const signTex = makePlateSignTexture(sign, signColor);
    if (signTex) {
      own(signTex);
      const sp = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: signTex, transparent: true, depthWrite: false })));
      sp.position.set(0, baseH + plateH + 3.0 * s, 0);
      sp.scale.set(4.6 * s, 4.6 * s, 1);
      sp.renderOrder = 7;
      g.add(sp);
    }

    group.add(g);
  };

  makePlate(-plateOffset, posMat, '+', '#8ec4f4');
  makePlate(plateOffset, negMat, '−', '#f09a88');

  // Subtle translucent field lines between the plates (visible only when field is ON)
  const centerPt = toPlate({ x: box.x0 + slotX, y: box.y0 + slotY });
  const fieldGroup = new THREE.Group();
  fieldGroup.position.set(centerPt.x, ground + baseH + plateH * 0.46, centerPt.z);
  const fieldSpan = (plateOffset * 2 - 2.6) * s;
  const fieldMat = own(new THREE.MeshBasicMaterial({
    color: 0xd8a24a,
    transparent: true,
    opacity: 0.24,
    depthWrite: false
  }));
  const lineGeo = own(new THREE.CylinderGeometry(0.18 * s, 0.18 * s, fieldSpan, 8));
  lineGeo.rotateZ(Math.PI / 2);
  for (const dz of [-4.2 * s, 0, 4.2 * s]) {
    const bar = new THREE.Mesh(lineGeo, fieldMat);
    bar.position.z = dz;
    bar.renderOrder = 3;
    fieldGroup.add(bar);
  }
  fieldGroup.visible = false;
  group.add(fieldGroup);

  let active = false;
  let phase = 0;

  const sync = (fx, st) => {
    const r = probeRead(st, fx.id);
    active = Boolean(r && r.ran);
    fieldGroup.visible = active;
    posMat.emissiveIntensity = active ? 0.42 : 0.06;
    negMat.emissiveIntensity = active ? 0.42 : 0.06;
  };

  sync(f, state);
  group.userData.sync = sync;
  group.userData.tick = (dt, still) => {
    if (!active || still) return;
    phase += dt * 3.5;
    const pulse = 0.2 + 0.08 * Math.sin(phase);
    fieldMat.opacity = pulse;
  };

  return group;
}

/**
 * 3D dress for `hsabbond` (Stage 3 Bond Viewer): uses the exact same 3D core+cloud spheres as Stage 1.
 * Left panel: Ca2+ and F- as compact separate spheres (no cloud overlap).
 * Right panel: Ag+ and I- with large soft clouds warped toward each other and overlapping.
 * Exactly one label per ion, on the core.
 */
export function dressBondViewer3d(f, state, c) {
  const { scale: s, toPlate, own, box, ground } = c;
  const group = new THREE.Group();
  group.name = 'hsab-bond-viewer-3d';

  const radius = 5.4 * s;
  const panelY = 12.2; // centered in the upper viewer panels, well above the two card slots

  // Left panel (CaF2): hard compact ions standing separate
  const caPos = toPlate({ x: box.x0 + 13.0, y: box.y0 + panelY });
  const fPos = toPlate({ x: box.x0 + 26.0, y: box.y0 + panelY });

  const ca = buildHsabIon3d('Ca', { own, radius, labelScale: 1.05 });
  ca.group.position.set(caPos.x, ground + 0.002, caPos.z);

  const fl = buildHsabIon3d('F', { own, radius, labelScale: 1.05 });
  fl.group.position.set(fPos.x, ground + 0.002, fPos.z);

  // Right panel (AgI): soft ions with large clouds stretching toward each other and overlapping
  const agPos = toPlate({ x: box.x0 + 48.8, y: box.y0 + panelY });
  const iPos = toPlate({ x: box.x0 + 61.2, y: box.y0 + panelY });

  const ag = buildHsabIon3d('Ag', { own, radius, labelScale: 1.05 });
  ag.group.position.set(agPos.x, ground + 0.002, agPos.z);
  // Stretch Ag+ cloud toward I- (+x) so the two clouds clearly overlap in the middle
  ag.cloudGroup.scale.set(1.38, 0.90, 0.90);
  ag.cloudGroup.position.x = ag.coreR * 0.72;

  const iod = buildHsabIon3d('I', { own, radius, labelScale: 1.05 });
  iod.group.position.set(iPos.x, ground + 0.002, iPos.z);
  // Stretch I- cloud toward Ag+ (-x) so the two clouds clearly overlap in the middle
  iod.cloudGroup.scale.set(1.42, 0.90, 0.90);
  iod.cloudGroup.position.x = -iod.coreR * 0.76;

  group.add(ca.group, fl.group, ag.group, iod.group);

  let phase = 0;
  group.userData.tick = (dt, still) => {
    if (still) return;
    phase += dt * 2.2;
    const breath = Math.sin(phase) * 0.03;
    ag.cloudGroup.scale.set(1.38 + breath, 0.90 - breath * 0.3, 0.90 - breath * 0.3);
    iod.cloudGroup.scale.set(1.42 + breath, 0.90 - breath * 0.3, 0.90 - breath * 0.3);
  };

  return group;
}

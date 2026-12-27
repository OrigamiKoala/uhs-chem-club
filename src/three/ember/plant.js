/**
 * ember/plant.js — the parts of the plant that stand on the walk and are the story's: the separator and the silencers by the arena road, the landing pad,
 * the power lines, and on the overlook the thing the Fifth Guild clamped to the main: a heat exchanger furred with frost in a field of steam, which vents
 * nothing. The lamp post is here for the worlds that borrow it. Everything else that was built here is a great work (`works/`).
 *
 * Builders return ONE group in the landmark's own frame, with `userData.colliders` (circles, or boxes for an unturned building) and `userData.vents` (steam
 * mouths) in that frame. ONLY LAMPS ARE LIT: a lamp is a mark the world pools into three real lights, and nothing here owns a PointLight.
 */

import * as THREE from 'three';
import { placard } from '../materials/pbr-kit.js';
import { part, put, between, noise3 } from './kit.js';

/** A lamp: the glass that glows, and the mark the pool lights from. */
function lampAt(ctx, g, x, y, z, { intensity = 5, distance = 13, w = 0.15, h = 0.24 } = {}) {
  g.add(part(ctx, new THREE.CylinderGeometry(w / 2, w / 2, h, 8), ctx.M.lantern, x, y, z));
  const mark = new THREE.Object3D();
  mark.position.set(x, y, z);
  mark.userData.lamp = { color: 0xe6a443, intensity, distance, decay: 1.6 };
  g.add(mark);
  ctx.lamps.push(mark);
}

function sign(ctx, text, w, h) {
  const p = placard(text, { w, h, fg: '#1e1a14', bg: '#d8c9a2' });
  ctx.own(p.geometry, p.material, p.material.map);
  return p;
}

/** A ladder up a face: two stiles and rungs, from y0 to y1 at (x, z), facing `along` (x or z). */
function ladder(ctx, g, x, z, y0, y1, along = 'x') {
  const off = along === 'x' ? [0.22, 0] : [0, 0.22];
  for (const k of [-1, 1]) g.add(between(ctx, [x + off[0] * k, y0, z + off[1] * k], [x + off[0] * k, y1, z + off[1] * k], 0.022, ctx.M.darkSteel, 6));
  for (let y = y0 + 0.3; y < y1; y += 0.3) g.add(between(ctx, [x - off[0], y, z - off[1]], [x + off[0], y, z + off[1]], 0.014, ctx.M.darkSteel, 5));
}

/* ------------------------------------------------------------ separator */

/**
 * The separator: a tall cyclone vessel that spins the water out of the steam.
 * Inlet on its west side at the main's height, steam out of the top, brine out
 * of the bottom to a sump; a scrubber beside it; a ladder and a platform.
 */
export function buildSeparator(ctx) {
  const g = new THREE.Group();
  const plinth = part(ctx, new THREE.BoxGeometry(7.2, 0.16, 7.2), ctx.M.concrete, 0, 0.0, 0);
  plinth.userData.phys = 'ground';
  plinth.receiveShadow = ctx.t4;
  g.add(plinth);
  const R = 1.6;
  g.add(part(ctx, new THREE.CylinderGeometry(R, R, 7, 28), ctx.M.clad, 0, 5.7, 0, { cast: true }));
  g.add(part(ctx, new THREE.SphereGeometry(R, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), ctx.M.clad, 0, 9.2, 0, { cast: true }));
  g.add(part(ctx, new THREE.ConeGeometry(R, 1.1, 28, 1, true).rotateX(Math.PI), ctx.M.clad, 0, 1.65, 0));
  for (let k = 0; k < 6; k++) g.add(part(ctx, new THREE.TorusGeometry(R + 0.02, 0.04, 6, 32).rotateX(Math.PI / 2), ctx.M.darkSteel, 0, 2.6 + k * 1.25, 0));
  for (const [x, z] of [[1.1, 1.1], [-1.1, 1.1], [1.1, -1.1], [-1.1, -1.1]]) {
    g.add(part(ctx, new THREE.BoxGeometry(0.26, 2.4, 0.26), ctx.M.steel, x, 1.2, z, { cast: true }));
    g.add(part(ctx, new THREE.BoxGeometry(0.5, 0.06, 0.5), ctx.M.darkSteel, x, 0.11, z));
  }
  // The inlet, west, at the main's height, with its flange.
  g.add(between(ctx, [-R + 0.1, 3.0, 0], [-1.86, 3.0, 0], 0.6, ctx.M.clad, 18));
  put(g, part(ctx, new THREE.CylinderGeometry(0.78, 0.78, 0.1, 20), ctx.M.darkSteel, -1.8, 3.0, 0), 0, 0, Math.PI / 2);
  // Steam out of the top.
  g.add(part(ctx, new THREE.CylinderGeometry(0.34, 0.34, 1.1, 14), ctx.M.clad, 0, 10.6, 0));
  g.add(part(ctx, new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14), ctx.M.darkSteel, 0, 11.12, 0));
  // Brine out of the bottom, east to the sump.
  g.add(between(ctx, [0, 1.05, 0], [0, 0.5, 0], 0.2, ctx.M.rusted, 10));
  g.add(between(ctx, [0, 0.5, 0], [5.2, 0.5, 0], 0.2, ctx.M.rusted, 10));
  g.add(part(ctx, new THREE.BoxGeometry(1.2, 0.7, 1.2), ctx.M.concrete, 5.5, 0.35, 0));
  // The scrubber.
  g.add(part(ctx, new THREE.CylinderGeometry(0.75, 0.75, 4.6, 20), ctx.M.clad, 2.6, 2.6, 2.7, { cast: true }));
  g.add(part(ctx, new THREE.SphereGeometry(0.75, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), ctx.M.clad, 2.6, 4.9, 2.7));
  g.add(between(ctx, [2.6, 5.4, 2.7], [2.6, 6.2, 2.7], 0.14, ctx.M.clad));
  g.add(between(ctx, [2.6, 6.2, 2.7], [0.8, 8.2, 1.1], 0.14, ctx.M.clad));
  // The platform at the top, its railing and the ladder up to it.
  g.add(part(ctx, new THREE.CylinderGeometry(R + 0.9, R + 0.9, 0.08, 28), ctx.M.darkSteel, 0, 9.45, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.add(part(ctx, new THREE.BoxGeometry(0.05, 1.0, 0.05), ctx.M.darkSteel, Math.sin(a) * (R + 0.85), 9.98, Math.cos(a) * (R + 0.85)));
  }
  g.add(part(ctx, new THREE.TorusGeometry(R + 0.85, 0.03, 5, 36).rotateX(Math.PI / 2), ctx.M.paintYellow, 0, 10.48, 0));
  ladder(ctx, g, 0, R + 0.45, 0.1, 9.45, 'x');
  const tag = sign(ctx, 'SEPARATOR 1', 1.2, 0.3);
  tag.position.set(0, 4.0, R + 0.02);
  g.add(tag);
  g.userData.colliders = [
    { x: 0, z: 0, r: 1.95 }, { x: 0, z: R + 0.45, r: 0.4 }, { x: 2.6, z: 2.7, r: 0.95 },
    { x: 5.5, z: 0, r: 0.95 }, { x: 3, z: 0, r: 0.35 }, { x: 1.5, z: 0, r: 0.35 }, { x: 4.2, z: 0, r: 0.35 }
  ];
  g.userData.vents = [{ x: 0, y: 11.2, z: 0, size: 0.5, rise: 12, life: 10, rate: 0.5, alpha: 0.3 }];
  return g;
}

/* ------------------------------------------------------------- silencers */

/** Two rock-muffler silencers: open-topped drums that let unwanted steam go quietly. */
export function buildSilencerPair(ctx) {
  const g = new THREE.Group();
  const vents = [];
  const colliders = [];
  for (const x of [-2.6, 2.6]) {
    const plinth = part(ctx, new THREE.CylinderGeometry(2.1, 2.2, 0.3, 24), ctx.M.concrete, x, 0.1, 0);
    g.add(plinth);
    g.add(part(ctx, new THREE.CylinderGeometry(1.7, 1.75, 5.4, 28, 1, true), ctx.M.rusted, x, 2.95, 0, { cast: true }));
    g.add(part(ctx, new THREE.CylinderGeometry(1.62, 1.62, 0.2, 28), ctx.M.rock, x, 4.9, 0));
    for (let k = 0; k < 4; k++) g.add(part(ctx, new THREE.TorusGeometry(1.76, 0.05, 6, 32).rotateX(Math.PI / 2), ctx.M.darkSteel, x, 0.9 + k * 1.35, 0));
    g.add(part(ctx, new THREE.TorusGeometry(1.72, 0.07, 6, 32).rotateX(Math.PI / 2), ctx.M.darkSteel, x, 5.62, 0));
    // The inlet, low on the back, coming up out of the ground.
    g.add(between(ctx, [x, 1.0, -1.6], [x, 1.0, -2.9], 0.36, ctx.M.clad, 14));
    g.add(between(ctx, [x, 1.0, -2.9], [x, -0.2, -2.9], 0.36, ctx.M.clad, 14));
    vents.push({ x, y: 5.6, z: 0, size: 1.15, rise: 34, life: 18, rate: 1.1, alpha: 0.34 });
    colliders.push({ x, z: 0, r: 2.0 }, { x, z: -2.9, r: 0.55 });
  }
  ladder(ctx, g, 2.6, 1.95, 0.25, 5.6, 'x');
  const tag = sign(ctx, 'SILENCERS', 1.0, 0.26);
  tag.position.set(0, 1.6, 0.6);
  g.add(tag);
  g.userData.colliders = colliders;
  g.userData.vents = vents;
  return g;
}

/* ---------------------------------------------------------- cooling cells */

/* ------------------------------------------------------------------ pylon */

/* -------------------------------------------------------------------- pad */

/** The plain lamp post. Ember's own are made again in `works/landmarks.js`; Kettle, Teeter, Brinewire and Thornmere still stand this one. */
export function buildLampPost(ctx, index = 0) {
  const g = new THREE.Group();
  const H = 3.5;
  g.add(part(ctx, new THREE.CylinderGeometry(0.055, 0.08, H, 6), ctx.M.darkSteel, 0, H / 2, 0, { cast: true }));
  g.add(part(ctx, new THREE.BoxGeometry(0.36, 0.14, 0.36), ctx.M.concrete, 0, 0.07, 0));
  g.add(part(ctx, new THREE.BoxGeometry(0.6, 0.045, 0.045), ctx.M.darkSteel, 0.29, H - 0.12, 0));
  g.add(between(ctx, [0.05, H - 0.6, 0], [0.42, H - 0.14, 0], 0.02, ctx.M.darkSteel, 5));
  // A heat-shield hood, then the caged lantern hanging from it.
  g.add(part(ctx, new THREE.ConeGeometry(0.2, 0.14, 8), ctx.M.rusted, 0.55, H - 0.2, 0));
  lampAt(ctx, g, 0.55, H - 0.42, 0, { intensity: 5, distance: 13, w: 0.15, h: 0.26 });
  for (const a of [0, Math.PI / 2]) {
    const cage = part(ctx, new THREE.BoxGeometry(0.21, 0.3, 0.012), ctx.M.darkSteel, 0.55, H - 0.42, 0);
    cage.rotation.y = a;
    g.add(cage);
  }
  g.rotation.y = (index * 2.399) % (Math.PI * 2);
  g.userData.colliders = [{ x: 0, z: 0, r: 0.3 }];
  return g;
}

/** The pad the Avalon lands on: an octagon of concrete with painted rings, a hand above the crust. */
export function buildLandingPad(ctx, field) {
  const g = new THREE.Group();
  const R = field.PAD_R;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#8e877c';
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#e2d4a8';
  x.lineWidth = 12;
  x.beginPath(); x.arc(256, 256, 205, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 6;
  x.beginPath(); x.arc(256, 256, 150, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#c9a14a';
  x.beginPath(); x.moveTo(256, 120); x.lineTo(320, 250); x.lineTo(256, 215); x.lineTo(192, 250); x.closePath(); x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.own(tex);
  const mat = ctx.own(new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.9, metalness: 0.05,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  }));
  const deckTop = field.PAD_TOP + 0.06;
  const padH = deckTop + 0.14;
  const geo = ctx.own(new THREE.CylinderGeometry(R, R + 0.45, padH, 8));
  geo.rotateY(Math.PI / 8);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (R * 2.2), 0.5 + pos.getZ(i) / (R * 2.2));
  const plate = new THREE.Mesh(geo, mat);
  plate.position.y = deckTop - padH / 2;
  plate.receiveShadow = ctx.t4;
  plate.userData.phys = 'ground';
  g.add(plate);
  // Edge lamps at four corners, flush on the raised pad deck.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lamp = part(ctx, new THREE.BoxGeometry(0.24, 0.06, 0.24), ctx.M.lantern, Math.cos(a) * (R - 0.6), deckTop + 0.03, Math.sin(a) * (R - 0.6));
    lamp.userData.phys = 'ground';
    g.add(lamp);
    const mark = new THREE.Object3D();
    mark.position.set(Math.cos(a) * (R - 0.6), deckTop + 0.4, Math.sin(a) * (R - 0.6));
    mark.userData.lamp = { color: 0xe6a443, intensity: 3, distance: 9, decay: 1.6 };
    g.add(mark);
    ctx.lamps.push(mark);
  }
  g.userData.colliders = [];
  return g;
}

/* ----------------------------------------------------------------- habitat */

/* ---------------------------------------------------- the Fifth's siphon */

/**
 * The siphon manifold: a shell-and-tube heat exchanger in the Fifth Guild's
 * dark livery, clamped onto the main by two taps from above and drawing its
 * heat away into a bundle of lines that go straight down into the ground. It
 * vents no steam. It is furred with frost: whatever it feeds below the crust
 * is taking heat, not giving it. Long axis along local x.
 */
export function buildSiphonManifold(ctx) {
  const g = new THREE.Group();
  const L = 7.0, R = 1.0, Y = 1.0;
  put(g, part(ctx, new THREE.CylinderGeometry(R, R, L, 28), ctx.M.livery, 0, Y, 0, { cast: true }), 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) {
    put(g, part(ctx, new THREE.CylinderGeometry(R + 0.14, R + 0.14, 0.22, 28), ctx.M.darkSteel, sx * (L / 2 - 0.05), Y, 0), 0, 0, Math.PI / 2);
    const head = part(ctx, new THREE.SphereGeometry(R, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), ctx.M.livery, sx * (L / 2 + 0.06), Y, 0);
    head.rotation.z = -sx * Math.PI / 2;
    head.scale.y = 0.5;
    g.add(head);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      g.add(part(ctx, new THREE.SphereGeometry(0.045, 6, 4), ctx.M.brass, sx * (L / 2 + 0.07), Y + Math.cos(a) * (R + 0.08), Math.sin(a) * (R + 0.08)));
    }
    // The saddles it sits in.
    g.add(part(ctx, new THREE.BoxGeometry(0.6, Y - 0.25, 1.9), ctx.M.concrete, sx * 2.3, (Y - 0.25) / 2, 0));
    g.add(part(ctx, new THREE.BoxGeometry(0.7, 0.18, 2.1), ctx.M.darkSteel, sx * 2.3, Y - 0.2, 0));
  }
  // Frost: one coat of rime over the shell, thin and broken at the warm end, thick at the cold one, and lost under the belly where it drips.
  const rime = new THREE.CylinderGeometry(R, R, L - 0.5, 48, 44, true), rp = rime.attributes.position;
  for (let k = 0; k < rp.count; k++) {
    const x = rp.getX(k), y = rp.getY(k), z = rp.getZ(k), cold = 0.5 - y / (L - 0.5), end = Math.min(1, (0.5 - Math.abs(y / (L - 0.5))) * 9);
    const t = -0.05 + 0.105 * cold + 0.13 * (noise3(x * 2.6, y * 2.2, z * 2.6, 71) - 0.5) + 0.035 * (noise3(x * 9, y * 9, z * 9, 72) - 0.5) - (1 - end) * 0.12, r = (R + Math.max(-0.03, Math.min(0.1, t))) / R;
    rp.setX(k, x * r); rp.setZ(k, z * r);
  }
  rime.computeVertexNormals();
  put(g, part(ctx, rime, ctx.M.rime, 0, Y, 0), 0, 0, Math.PI / 2);
  // Nozzles on top, where the taps come down onto it.
  for (const x of [-2.2, 2.2]) {
    g.add(part(ctx, new THREE.CylinderGeometry(0.3, 0.3, 0.3, 16), ctx.M.livery, x, Y + R + 0.03, 0));
    g.add(part(ctx, new THREE.CylinderGeometry(0.4, 0.4, 0.08, 16), ctx.M.darkSteel, x, Y + R + 0.14, 0));
  }
  // The bundle of lines going down into the crust, and the pump that drives them.
  g.add(part(ctx, new THREE.BoxGeometry(1.4, 1.2, 1.1), ctx.M.livery, 0, 0.6, -2.0, { cast: true }));
  put(g, part(ctx, new THREE.CylinderGeometry(0.34, 0.34, 1.0, 16), ctx.M.darkSteel, 0.95, 0.6, -2.0), 0, 0, Math.PI / 2);
  for (const [x, z] of [[-0.5, -1.2], [0, -1.15], [0.5, -1.2]]) {
    g.add(between(ctx, [x, Y - 0.4, -0.6], [x, Y - 0.4, z - 0.1], 0.11, ctx.M.rime, 10));
  }
  for (const x of [-0.45, 0, 0.45]) {
    g.add(between(ctx, [x, 0.6, -2.6], [x * 1.4, -0.2, -3.6], 0.12, ctx.M.rime, 10));
  }
  const hz = placard('V-5', { w: 0.5, h: 0.2, fg: '#1a1714', bg: '#c9a14a' });
  ctx.own(hz.geometry, hz.material, hz.material.map);
  hz.position.set(0, 0.85, -2.56);
  hz.rotation.y = Math.PI;
  g.add(hz);
  g.userData.colliders = [
    { x: -2.6, z: 0, r: 1.15 }, { x: 0, z: 0, r: 1.15 }, { x: 2.6, z: 0, r: 1.15 },
    { x: -3.7, z: 0, r: 0.8 }, { x: 3.7, z: 0, r: 0.8 }, { x: 0, z: -2.1, r: 0.95 }, { x: 0, z: -3.3, r: 0.6 }
  ];
  return g;
}

/* -------------------------------------------------------------- lamp post */

/* ===================================================== laid by the world */

/**
 * Power lines from the transformer down the line of pylons: three conductors a
 * span, sagging, in pieces no longer than two metres.
 */
export function buildPowerLines(ctx, chain) {
  const g = new THREE.Group();
  g.name = 'ember-power-lines';
  for (let s = 0; s < chain.length - 1; s++) {
    const A = chain[s], B = chain[s + 1];
    for (let c = 0; c < 3; c++) {
      const a = A[Math.min(c, A.length - 1)], b = B[Math.min(c, B.length - 1)];
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      const sag = Math.min(3.2, L * 0.045);
      const n = Math.max(4, Math.ceil(L / 2));
      let prev = null;
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        // Stop a finger short of each insulator, so the wire meets it and does not run into it.
        const tt = 0.004 + t * 0.992;
        const p = [a.x + (b.x - a.x) * tt, a.y + (b.y - a.y) * tt - Math.sin(tt * Math.PI) * sag, a.z + (b.z - a.z) * tt];
        if (prev) g.add(between(ctx, prev, p, 0.018, ctx.M.darkSteel, 4));
        prev = p;
      }
    }
  }
  return g;
}

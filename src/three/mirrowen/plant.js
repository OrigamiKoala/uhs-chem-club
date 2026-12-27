/**
 * mirrowen/plant.js — The harbour's landmarks: the work lamps, the mooring bollards, the warehouses, the portal crane, the pad the Avalon lands on, and the
 * Fifth's ice standing in the canal.
 *
 * Builders return ONE group in the landmark's own frame (set down and turned by `mirrowen.js`), with `userData.colliders` (circles, in that frame). ONLY
 * LAMPS ARE LIT: a lamp is a mark the world pools into its real lights, and nothing here owns a PointLight. Nothing written stands in the harbour.
 */

import * as THREE from 'three';
import { part } from './kit.js';
import { structure } from './forge.js';
import { portalCrane, iceWall } from './works.js';
import { warehouse } from './town.js';

/** A work lamp: a cast post on a stone foot, a hooded lantern on a scrolled arm, snow on the hood. */
export function buildLampPost(ctx, index = 0) {
  const H = 3.7, turn = (index * 2.399) % (Math.PI * 2);
  return structure(ctx, 'lamp-post', (F, g) => F.at(0, 0, 0, turn, () => {
    F.chunk('granite', 0.46, 0.2, 0.46, 0, 0.1, 0, 0, { round: 0.2, wear: 0.01, chip: 0.03, cell: 0.2 });
    F.lathe('ironGreen', [[0.17, 0.2], [0.17, 0.3], [0.12, 0.36], [0.11, 0.8], [0.14, 0.86], [0.075, 0.98], [0.055, H - 0.3], [0.08, H - 0.26], [0.05, H - 0.16], [0.04, H + 0.02], [0.0, H + 0.06]], 0, 0, 0, 12);
    let p = [0.03, H - 0.75, 0];
    for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2, q = [0.03 + Math.sin(a) * 0.6, H - 0.75 + (1 - Math.cos(a)) * 0.62, 0]; F.tube('ironGreen', p, q, 0.022, 6); p = q; }
    F.ring('ironGreen', 0.13, 0.014, 0.2, H - 0.36, 0, 0, 0, 14, 5);
    F.lathe('ironGreen', [[0.24, -0.02], [0.2, 0.05], [0.08, 0.13], [0.05, 0.2], [0, 0.2]], 0.62, H - 0.28, 0, 14);
    F.lathe('drift', [[0.235, 0.0], [0.2, 0.12], [0.1, 0.2], [0, 0.23]], 0.62, H - 0.26, 0, 12);
    F.lamp(g, 0.62, H - 0.47, 0, { intensity: 5, distance: 13, w: 0.15, h: 0.26 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; F.tube('ironGreen', [0.62 + Math.cos(a) * 0.12, H - 0.28, Math.sin(a) * 0.12], [0.62 + Math.cos(a) * 0.08, H - 0.63, Math.sin(a) * 0.08], 0.01, 4); }
    F.lathe('ironGreen', [[0, -0.05], [0.09, 0], [0.1, 0.03], [0, 0.03]], 0.62, H - 0.65, 0, 10);
  }), { seed: 40 + index, colliders: [{ x: 0, z: 0, r: 0.3 }] });
}

/** A mooring bollard: a cast-iron post on a stone foot, snow on its head, the turns of a rope round its waist. */
export function buildBollard(ctx) {
  return structure(ctx, 'bollard', F => {
    F.lathe('granite', [[0, 0], [0.4, 0], [0.4, 0.09], [0.35, 0.14], [0, 0.14]], 0, 0, 0, 18);
    F.lathe('rusted', [[0.001, 0.14], [0.25, 0.14], [0.24, 0.2], [0.2, 0.26], [0.18, 0.46], [0.19, 0.6], [0.26, 0.66], [0.27, 0.72], [0.24, 0.79], [0.16, 0.81], [0.001, 0.815]], 0, 0, 0, 20);
    for (let i = 0; i < 3; i++) F.ring('rope', 0.225, 0.042, 0, 0.32 + i * 0.078, 0, Math.PI / 2 + 0.05 * (i - 1), 0, 20, 6);
    F.lathe('drift', [[0.255, 0.76], [0.25, 0.86], [0.17, 0.93], [0, 0.95]], 0, 0, 0, 14);
  }, { colliders: [{ x: 0, z: 0, r: 0.4 }] });
}

/** A brick warehouse (`town.js`); `seed` picks which of its three makes it is. */
export function buildShed(ctx, lm, seed = 1) {
  return structure(ctx, 'warehouse', F => warehouse(F, { w: lm.width || 17, floors: lm.floors || 3, style: seed % 3, wall: ['brick', 'brickDark', 'brickYellow'][seed % 3] }), { seed: 60 + seed });
}

/** The crane over the ice-breaker's berth. */
export function buildGantryCrane(ctx) {
  const legs = [[-5, -3], [5, -3], [-5, 3], [5, 3]];
  return structure(ctx, 'gantry-crane', F => portalCrane(F, { slew: 0.42, luff: 1.02, reach: 21, drop: 14, key: 'craneYellow' }), { seed: 90, colliders: legs.flatMap(([x, z]) => [{ x: x - 0.5, z, r: 0.5 }, { x: x + 0.5, z, r: 0.5 }]) });
}

/** The pad the Avalon lands on: an octagon of concrete with painted rings, a hand above the shelf. */
export function buildLandingPad(ctx, field) {
  const g = new THREE.Group();
  const R = field.PAD_R;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#7f8887';
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#dfe6e4';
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

/* ------------------------------------------------------------ the Fifth's ice */

/** A stand of clear ice in the canal, inside its landmark's circle (radius 4.4 times its scale). */
export function buildIceWall(ctx, lm, seed = 1) {
  let discs = [];
  const g = structure(ctx, 'ice-wall', F => { discs = iceWall(F, lm.scale || 1, seed); }, { seed: 120 + seed });
  g.userData.colliders = discs;
  return g;
}

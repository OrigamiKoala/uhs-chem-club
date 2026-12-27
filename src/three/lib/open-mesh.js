/** lib/open-mesh.js — steel with holes in it: chain-link and floor grating, drawn on a canvas and cut by alpha. */

import * as THREE from 'three';
import { canvas2d } from '../materials/pbr-kit.js';

/** A diamond mesh with its holes cut (alpha), for chain-link (`diamond`) or for floor grating (`bars`). */
export function openMesh(S = 128, kind = 'diamond') {
  const c = canvas2d(S, S);
  const x = c.getContext('2d');
  const img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let strand;
    if (kind === 'diamond') {
      const u = (i / S) * 8, v = (j / S) * 8;
      const fu = Math.abs((u % 1) - 0.5), fv = Math.abs((v % 1) - 0.5);
      strand = Math.abs(fu + fv - 0.5) < 0.05;
    } else {
      strand = (i % 8) < 2 || (j % 32) < 2;
    }
    const k = (j * S + i) * 4;
    const shade = 130 + ((i * 7 + j * 3) % 15);
    img.data[k] = shade; img.data[k + 1] = shade + 2; img.data[k + 2] = shade + 4;
    img.data[k + 3] = strand ? 255 : 0;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

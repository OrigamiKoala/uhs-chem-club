/**
 * materials/scan-props.js — scanned props cut down and packed into one file (`tools/scans/prep_tallow_props.mjs`, `prep_bellows_props.mjs`).
 *
 * All of a world's pieces share one picture, so its clutter is one material. In the Node checks, or if the file does not come, a box of the
 * piece's true size stands in, so the walk's colliders and the overlap checks are the same either way.
 */

import * as THREE from 'three';
import { unpacked } from '../../shared/packed-file.js';

/** @param {Record<string, object>} MAN the manifest the packer wrote: each piece's size and where its numbers lie. */
export function makePieces(MAN) {
  let bin = null;

  /** Fetch the shapes. Resolves either way. */
  function preparePieces(url) {
    return fetch(url).then(r => (r.ok ? unpacked(r) : null)).then(b => { bin = b; }).catch(() => {});
  }

  /** One piece's geometry, standing on y = 0 with its middle over the origin, in metres. */
  function pieceGeometry(name) {
    const p = MAN[name];
    if (!bin) {
      const g = new THREE.BoxGeometry(...p.size);
      g.translate(0, p.size[1] / 2, 0);
      return g;
    }
    const g = new THREE.BufferGeometry();
    const q = new Int16Array(bin, p.p, p.v * 4), n = new Int8Array(bin, p.n, p.v * 4), u = new Uint16Array(bin, p.u, p.v * 2);
    const P = new Float32Array(p.v * 3), N = new Float32Array(p.v * 3), T = new Float32Array(p.v * 2), k = p.span / 32767;
    for (let i = 0; i < p.v; i++) {
      for (let c = 0; c < 3; c++) { P[i * 3 + c] = q[i * 4 + c] * k; N[i * 3 + c] = n[i * 4 + c] / 127; }
      T[i * 2] = u[i * 2] / 65535; T[i * 2 + 1] = u[i * 2 + 1] / 65535;
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin.slice(p.i, p.i + p.t * 6)), 1));
    return g;
  }

  return { preparePieces, pieceGeometry, pieceSize: name => MAN[name].size };
}

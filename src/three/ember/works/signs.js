/**
 * ember/works/signs.js — every stencilled plate and painted number on Ember Reach's works, on one picture, so all of them are one material.
 *
 * A plate is a cell of the sheet: `SIGNS[id]` says what is on it and how it is painted, `cellOf(id)` where it lies. Words are labels a real plant
 * carries (what a pipe holds, which unit this is, what will burn you) and nothing else.
 */

import * as THREE from 'three';
import { canvas2d, makeRng, hashStr } from '../../materials/pbr-kit.js';

/** [text, style, width / height]. Styles: plate (enamel, dark letters), warn (yellow), stop (red), paint (white stencil on nothing). */
export const SIGNS = {
  rig: ['RIG 4', 'plate', 3], lake: ['LAKE STATION', 'plate', 4], gate: ['AUTHORISED CREW ONLY', 'stop', 5], hot: ['HOT SURFACE', 'warn', 4], hv: ['DANGER  11 kV', 'warn', 4],
  steam: ['STEAM', 'plate', 4], brine: ['BRINE', 'plate', 4], cond: ['CONDENSATE', 'plate', 4], reinj: ['TO REINJECTION', 'plate', 4], cool: ['COOLING WATER', 'plate', 4],
  sep: ['SEPARATORS', 'plate', 4], sulphur: ['SULPHUR STORE', 'plate', 4], acc: ['AIR CONDENSER', 'plate', 4], core: ['CORE STORE', 'plate', 4], glass: ['SHELTER GARDEN', 'plate', 4],
  h2s: ['H2S  TEST THE AIR', 'warn', 4], load: ['SWL 10 t', 'plate', 4], muster: ['MUSTER POINT', 'plate', 4], eye: ['EYE WASH', 'plate', 4], fire: ['FIRE HOSE', 'stop', 4],
  t1: ['1', 'paint', 1], t2: ['2', 'paint', 1], c1: ['CAL-01', 'plate', 3], c2: ['CAL-02', 'plate', 3], c3: ['CAL-03', 'plate', 3], c4: ['CAL-04', 'plate', 3], c5: ['CAL-05', 'plate', 3],
  c6: ['CAL-06', 'plate', 3], c7: ['TURBINE HALL', 'plate', 4], well1: ['WELL ER-1', 'plate', 4], well2: ['WELL ER-2', 'plate', 4], wells: ['WELL ER-7', 'plate', 4], sub: ['SWITCHYARD', 'plate', 4], shelter: ['SHELTER', 'plate', 4],
  main: ['CALDERA MAIN', 'plate', 5], lvl0: ['LEVEL 0', 'paint', 4], lvl1: ['LEVEL 1', 'paint', 4], lvl2: ['LEVEL 2', 'paint', 4], lvl3: ['LEVEL 3', 'paint', 4], lvl4: ['LEVEL 4', 'paint', 4], slow: ['SLOW  STEAM ACROSS ROAD', 'warn', 5]
};
const SIZE = 1024, ROW = 60, PAD = 4, STYLE = { plate: ['#d5cbb2', '#26221c'], warn: ['#d3a02e', '#1c1914'], stop: ['#8f2f20', '#e6ddc8'], paint: [null, '#e8e2d2'] };
const CELLS = {};
{
  let x = PAD, y = PAD;
  for (const [id, [, , aspect]] of Object.entries(SIGNS)) {
    const w = Math.round((ROW - PAD) * aspect);
    if (x + w + PAD > SIZE) { x = PAD; y += ROW; }
    CELLS[id] = { x, y, w, h: ROW - PAD }; x += w + PAD;
  }
}
export const aspectOf = id => SIGNS[id][2];
/** [u0, v0, u1, v1] of a sign's cell. */
export function cellOf(id) { const c = CELLS[id]; if (!c) throw new Error(`no sign ${id}`); return [c.x / SIZE, 1 - (c.y + c.h) / SIZE, (c.x + c.w) / SIZE, 1 - c.y / SIZE]; }

export function signMaterial() {
  const c = canvas2d(SIZE, SIZE), g = c.getContext('2d');
  g.clearRect(0, 0, SIZE, SIZE); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [id, [text, style]] of Object.entries(SIGNS)) {
    const { x, y, w, h } = CELLS[id], [bg, fg] = STYLE[style], r = makeRng(hashStr(id));
    if (bg) { g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = fg; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, w - 8, h - 8); }
    g.fillStyle = fg;
    let px = style === 'paint' ? h * 0.94 : h * 0.5;
    for (; px > 8; px--) { g.font = `bold ${px}px "Quantico", "JetBrains Mono", monospace`; if (g.measureText(text).width <= w * (bg ? 0.86 : 0.98)) break; }
    g.fillText(text, x + w / 2, y + h / 2 + h * 0.04);
    if (bg) {
      // Rust from the four bolts, dust along the foot, and the paint's own chips.
      for (const [a, b] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) { g.fillStyle = 'rgba(84,44,24,.85)'; g.fillRect(x + a - 2, y + b - 2, 4, 4); g.fillStyle = 'rgba(110,62,34,.22)'; g.fillRect(x + a - 1.5, y + b, 3, 6 + r() * 14); }
      g.fillStyle = 'rgba(70,58,48,.16)'; g.fillRect(x, y + h * 0.78, w, h * 0.22);
      for (let i = 0; i < w / 5; i++) { g.fillStyle = r() < 0.4 ? 'rgba(80,46,28,.5)' : 'rgba(60,54,46,.22)'; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 4, 1 + r() * 2); }
    } else {
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < w * 1.6; i++) { g.globalAlpha = 0.2 + r() * 0.6; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 2); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, roughness: 0.72, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.name = 'ember-signs'; m.userData.surfaceMaps = [t];
  return m;
}

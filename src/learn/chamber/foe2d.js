/**
 * chamber/foe2d.js — A boss's body at 3D Off: stills of the 3D body itself (`tools/foe-forge/stills.mjs`), one for each part it has lost,
 * under the drawing. The same `Foe` moves it, so it comes at the glass on a miss, reels on a hit and goes down at the end as it does in 3D.
 */
import { Foe } from './foe.js';
import { FOE_DIR, STILL, metre } from './foe3d-files.js';

export class Foe2D {
  constructor(host, id, { shed, calm }) {
    this.motion = new Foe({ parts: [] }, { shed, calm }); this.id = id; this.shown = -1; this.key = ''; this.age = calm ? 9 : 0;
    this.el = document.createElement('div'); this.el.className = 'ch-foe'; this.el.setAttribute('aria-hidden', 'true'); const bog = document.createElement('div'); bog.className = 'ch-foe-bog'; bog.style.backgroundImage = `url(${FOE_DIR}/bog.webp)`; this.el.append(bog); this.pics = [0, 1].map(() => { const i = document.createElement('img'); i.alt = ''; i.decoding = 'async'; this.el.append(i); return i; }); host.prepend(this.el);
  }
  /** Lay it behind the molecules in the part of the glass nothing covers. */
  update(dt, E) {
    const M = this.motion; M.step(dt); this.age += dt;
    if (M.gone !== this.shown) { const [a, b] = this.pics; b.onload = () => { b.classList.add('is-on'); a.classList.remove('is-on'); }; b.src = `${FOE_DIR}/${this.id}/still-${Math.min(M.gone, M.shed.length)}.webp`; this.pics.reverse(); this.shown = M.gone; }
    const [cx, cy] = E.centre; const s = metre(E); const h = s * STILL.metres; const w = h * STILL.w / STILL.h; const [x, y, z] = M.root; const k = 1 + z * 0.11; const rise = Math.min(1, this.age / 1.8); const down = M.over ? 1 : M.fall ? Math.min(1, M.fall / 3) : 0;
    const key = [w, h, cx, cy].map(Math.round).join('|'); if (key !== this.key) { this.key = key; Object.assign(this.el.style, { width: `${w}px`, height: `${h}px`, left: `${cx - w / 2}px`, top: `${cy - h / 2}px` }); }
    this.el.style.transform = `translate(${(x * s).toFixed(1)}px, ${(-y * s * 0.25).toFixed(1)}px) scale(${k.toFixed(4)})`; this.el.style.opacity = String((rise * rise * (1 - 0.92 * down)).toFixed(3)); this.el.style.filter = `brightness(${(0.72 + 0.28 * Math.min(1.8, M.lamp)).toFixed(3)})`;
  }
  dispose() { this.el.remove(); }
}

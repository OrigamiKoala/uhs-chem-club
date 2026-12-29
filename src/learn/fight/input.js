/**
 * input.js — The player's hands in an assault: keys, mouse or thumbs. While it is on, nothing it takes reaches the table underneath.
 *
 *   A D / arrows  run      Space  jump      Shift  dash      hold the button (or J)  fire
 *   E / right button  parry      F / Q  release a full charge      Esc / P / K  pause
 *
 * The pointer is never locked: the sight simply follows it. On keys alone (J to fire) and on touch, the sight finds its own target.
 */
const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyS: 'dash', ArrowDown: 'dash', KeyE: 'parry', KeyF: 'burst', KeyQ: 'burst', KeyL: 'burst', KeyJ: 'fire', Enter: 'fire' };

export class FightInput {
  /** @param {HTMLElement} pad what the pointer is read on  @param {{ touch?: boolean, onPause: () => void }} o */
  constructor(pad, { touch = false, onPause }) {
    this.pad = pad; this.touch = touch; this.onPause = onPause; this.held = new Set(); this.once = new Set(); this.sx = 0; this.sy = 0.05; this.auto = touch; this.mouse = false; this.on = false; this.off = []; this.stick = null;
    const on = (t, e, f, o) => { t.addEventListener(e, f, o); this.off.push(() => t.removeEventListener(e, f, o)); };
    const stop = e => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
    on(window, 'keydown', e => { if (!this.on || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyK') { stop(e); this.onPause(); return; } if (this.paused) return; const k = KEYS[e.code]; if (!k) { if (e.code !== 'Tab' && !/^F\d+$/.test(e.code)) stop(e); return; } stop(e); if (e.repeat) return; this.held.add(k); if (k !== 'left' && k !== 'right' && k !== 'fire') this.once.add(k); if (k === 'fire') this.auto = true; }, true);
    on(window, 'keyup', e => { const k = KEYS[e.code]; if (!this.on || this.paused) { if (k) this.held.delete(k); return; } stop(e); if (k) this.held.delete(k); }, true);
    on(window, 'blur', () => { this.release(); if (this.on && !this.paused) this.onPause(true); });
    const see = e => { const r = pad.getBoundingClientRect(); this.sx = ((e.clientX - r.left) / r.width) * 2 - 1; this.sy = 1 - ((e.clientY - r.top) / r.height) * 2; };
    on(pad, 'pointermove', e => { if (e.pointerType === 'touch') return; see(e); if (!this.touch) this.auto = false; });
    on(pad, 'pointerdown', e => { if (e.target.closest?.('button')) return; e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') return; see(e); this.auto = false; if (e.button === 2) this.once.add('parry'); else if (e.button === 0) { this.mouse = true; try { pad.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } } });
    on(window, 'pointerup', e => { if (e.pointerType !== 'touch' && e.button === 0) this.mouse = false; }); on(pad, 'contextmenu', e => e.preventDefault());
  }
  /** Thumb controls: a pad that slides on the left, keys on the right. */
  thumbs(stick, keys) {
    const T = (el, e, f) => { el.addEventListener(e, f, { passive: false }); this.off.push(() => el.removeEventListener(e, f)); }; const nub = stick.firstElementChild; let id = null, x0 = 0;
    const move = e => { if (e.pointerId !== id) return; e.preventDefault(); const w = stick.clientWidth * 0.34, d = Math.max(-1, Math.min(1, (e.clientX - x0) / w)); this.stick = Math.abs(d) < 0.18 ? 0 : d; nub.style.transform = `translateX(${d * w}px)`; };
    T(stick, 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; const r = stick.getBoundingClientRect(); x0 = r.left + r.width / 2; stick.setPointerCapture(id); move(e); }); T(stick, 'pointermove', move); for (const n of ['pointerup', 'pointercancel']) T(stick, n, e => { if (e.pointerId !== id) return; id = null; this.stick = 0; nub.style.transform = ''; });
    for (const k of keys) { const a = k.dataset.key; T(k, 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); k.classList.add('is-down'); if (a === 'fire') this.held.add('fire'); else this.once.add(a); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) T(k, n, () => { k.classList.remove('is-down'); if (a === 'fire') this.held.delete('fire'); }); }
  }
  release() { this.held.clear(); this.once.clear(); this.mouse = false; this.stick = 0; }
  /** What was asked for since the last read. */
  read() { const h = this.held, o = { move: this.stick || (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0), fire: this.mouse || h.has('fire'), jump: this.once.has('jump'), dash: this.once.has('dash'), parry: this.once.has('parry'), burst: this.once.has('burst'), sx: this.sx, sy: this.sy, auto: this.auto }; this.once.clear(); return o; }
  dispose() { this.off.forEach(f => f()); this.off = []; }
}

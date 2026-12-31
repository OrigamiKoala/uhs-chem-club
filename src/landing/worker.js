/** worker.js — runs the journey (journey.js) away from the page, so nothing the page is busy with can make it stutter. */
import { Journey } from './journey.js';

/** Used on the page itself where a worker cannot draw. */
export function start(canvas, o, tell) {
  const j = new Journey(canvas, o); let on = true, id = 0, first = true;
  const tick = now => { id = requestAnimationFrame(tick); if (j.frame(now) && first) { first = false; tell('drawn'); } };
  const run = v => { if (v === on && id) return; on = v; cancelAnimationFrame(id); id = 0; j.last = null; if (v) id = requestAnimationFrame(tick); };
  canvas.addEventListener?.('webglcontextlost', e => { e.preventDefault(); run(false); tell('lost'); });
  run(true);
  return m => {
    if (m.type === 'size') j.size(m.w, m.h, m.dpr, m.word, m.tag);
    else if (m.type === 'stir') j.stir(m.x, m.y, m.jump);
    else if (m.type === 'leave') j.letGo();
    else if (m.type === 'to') { j.to = m.p; j.wordsTo = m.words; }
    else if (m.type === 'still') j.still = m.still;
    else if (m.type === 'run') run(m.on);
    else if (m.type === 'end') { run(false); j.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}

if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  let hear = null;
  self.onmessage = e => {
    if (e.data.type !== 'init') { hear?.(e.data); return; }
    try { hear = start(e.data.canvas, e.data, m => self.postMessage(m)); hear({ ...e.data, type: 'size' }); hear({ ...e.data, type: 'to' }); }
    catch (err) { console.warn('landing picture:', err); self.postMessage('none'); }
  };
}

/**
 * star-map.js — The star map at 3D Off: the same chart as 3D (`ui/galaxy-map.js` places the worlds), drawn
 * as pixel art, with the Avalon parked at the world you were last on.
 *
 * Pick a world (click or tap it, or step along the road with the arrow keys) and its plate shows what it
 * teaches and how far you are; Enter (or the plate's key) flies the Avalon there along the lane and lands.
 *
 * COST. Everything that does not move (stars, dust, orbits, lanes, planets) is painted once into an
 * offscreen canvas; a redraw is that, a bracket, a label and the ship. Nothing is drawn while nothing
 * changes; the flight is the only animation.
 */
import { layoutSystems, layoutLanes, lookFor, GALAXY_W, GALAXY_H } from '../ui/galaxy-map.js';
import { esc } from '../ui/layout.js';
import { drawText, textWidth } from './font.js';
import { shipHeading } from './avalon.js';
import { pixelScale } from './game.js';

const SHIP_AT = 'avalon_px_ship_at';
const STATE_TAG = { open: '', complete: 'Complete', locked: 'Locked', charted: 'Coming soon' };
const DUST = { prologue: [150, 124, 80], act1: [165, 150, 110], act2: [110, 130, 160], act3: [160, 100, 92], act4: [180, 104, 60], aside: [160, 158, 144] };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** One planet as pixels: a lit sphere in three tones, ordered-dithered at the terminator, with its surface's mark. */
function paintPlanet(ctx, cx, cy, r, id, dim) {
  const look = lookFor(id);
  let base = hexRgb(look.base), dark = hexRgb(look.dark);
  const vein = look.vein ? hexRgb(look.vein) : null;
  if (dim) { base = mixc(base, [40, 38, 40], 0.6); dark = mixc(dark, [10, 9, 10], 0.5); }
  const hi = mixc(base, [255, 250, 240], 0.25);
  const L = [-0.55, -0.6, 0.58];
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d2 = (x * x + y * y) / (r * r);
      if (d2 > 1) continue;
      const nz = Math.sqrt(1 - d2);
      let s = (x / r) * L[0] + (y / r) * L[1] + nz * L[2];
      const t = BAYER[((y + 64) % 4) * 4 + ((x + 64) % 4)] / 16 - 0.5;
      s += t * 0.25;
      let c = s > 0.62 ? hi : s > 0.12 ? base : dark;
      const v = (y + r) / (2 * r);
      if ((look.kind === 'gas' || look.kind === 'storm') && Math.floor(v * 6) % 2 === 1 && s > 0.12) c = mixc(c, dark, 0.35);
      if ((look.kind === 'ice' || look.kind === 'salt' || look.kind === 'pans') && (v < 0.18 || v > 0.86) && s > 0.12) c = mixc(c, [240, 240, 236], 0.6);
      if (vein && s > 0.05 && ((x * 7 + y * 13 + id.length * 5) % 11 === 0)) c = vein;
      ctx.fillStyle = rgb(c);
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
}

function dotLine(ctx, ax, ay, bx, by, color, gap = 2) {
  const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay)));
  ctx.fillStyle = color;
  for (let i = 0; i <= n; i += gap) {
    ctx.fillRect(Math.round(ax + (bx - ax) * i / n), Math.round(ay + (by - ay) * i / n), 1, 1);
  }
}

/**
 * Mount in `root`. `nodes` as `screens/starmap.js` builds them (road order); `currentId` the
 * world the player is working on; `onAction(id, node)` runs an action that has no `href`.
 */
export function mountPixelStarMap(root, { nodes: raw, currentId = null, onAction, reducedMotion = false }) {
  const placed = layoutSystems(raw, 'avalon-pixel');
  const nodes = raw.map((n, i) => ({ ...n, x: placed[i].x, y: placed[i].y, system: placed[i].system, orbitR: placed[i].orbitR, orbitPhase: placed[i].orbitPhase, index: i }));
  const lanes = layoutLanes(nodes);
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));

  root.innerHTML = `
    <div class="px-starmap">
      <canvas class="px-star-canvas" tabindex="0" aria-label="Star map. Left and right arrow keys step along the road from world to world, Enter flies there."></canvas>
      <aside class="px-plate plate" aria-live="polite"></aside>
    </div>
  `;
  const canvas = root.querySelector('.px-star-canvas');
  const plate = root.querySelector('.px-plate');
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduce = reducedMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

  let shipId = null;
  try { shipId = localStorage.getItem(SHIP_AT); } catch (e) { /* private mode */ }
  if (!byId[shipId]) shipId = byId[currentId] ? currentId : (nodes.find(n => n.state === 'open') || nodes[0]).id;
  let selectedId = byId[currentId] ? currentId : shipId;
  let hoverId = null;
  let flight = null;     // { from, to, t0, then }
  let W = 0, H = 0, s = 0, k = 0.34, ox = 0, oy = 0;
  let back = null;
  let raf = 0;
  let disposed = false;

  const sx = x => Math.round(ox + x * k);
  const sy = y => Math.round(oy + y * k);
  const radius = () => Math.max(3, Math.round(16 * k));

  function paintBack() {
    back = document.createElement('canvas');
    back.width = W; back.height = H;
    const g = back.getContext('2d');
    g.fillStyle = '#080708';
    g.fillRect(0, 0, W, H);
    const r = rng(7);
    // Stars: most a single dim pixel, a few brighter, a handful with a cross.
    for (let i = 0; i < W * H / 90; i++) {
      const x = Math.floor(r() * W), y = Math.floor(r() * H), b = r();
      g.fillStyle = b > 0.97 ? '#e8cf9c' : b > 0.85 ? '#a49c90' : '#4a4640';
      g.fillRect(x, y, 1, 1);
      if (b > 0.995) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    }
    // Dust about each system, tinted by the act its worlds belong to: sparse dithered pixels, never a glow.
    for (const n of nodes) {
      const c = DUST[n.act] || DUST.act1;
      const cx = sx(n.system?.baseX ?? n.x), cy = sy(n.system?.baseY ?? n.y);
      const R = Math.round(110 * k);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d = Math.hypot(x, y) / R;
        if (d > 1) continue;
        const th = BAYER[((y + 64) % 4) * 4 + ((x + 64) % 4)] / 16;
        if ((1 - d) * 0.22 > th * 0.9 + 0.08 && r() > 0.55) {
          g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},0.16)`;
          g.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
    // Host stars and the worlds' orbits.
    const stars = new Set();
    for (const n of nodes) {
      const sys = n.system;
      if (!sys) continue;
      if (!stars.has(sys)) {
        stars.add(sys);
        const x = sx(sys.baseX), y = sy(sys.baseY);
        g.fillStyle = '#e8cf9c';
        g.fillRect(x - 1, y - 1, 3, 3);
        g.fillStyle = '#fff4dc';
        g.fillRect(x, y, 1, 1);
        g.fillStyle = 'rgba(232,207,156,0.5)';
        g.fillRect(x - 3, y, 2, 1); g.fillRect(x + 2, y, 2, 1); g.fillRect(x, y - 3, 1, 2); g.fillRect(x, y + 2, 1, 2);
      }
      const steps = Math.max(24, Math.round(n.orbitR * k * 6));
      g.fillStyle = 'rgba(214,196,168,0.22)';
      for (let i = 0; i < steps; i += 2) {
        const a = (i / steps) * Math.PI * 2;
        const lx = Math.cos(a) * n.orbitR, ly = Math.sin(a) * n.orbitR * sys.tilt;
        const c = Math.cos(sys.planeRot), sn = Math.sin(sys.planeRot);
        g.fillRect(sx(sys.baseX + lx * c - ly * sn), sy(sys.baseY + lx * sn + ly * c), 1, 1);
      }
    }
    // Lanes along the road: lit where both worlds are open to you.
    for (const l of lanes) {
      const a = byId[l.from], b = byId[l.to];
      const lit = a.state !== 'locked' && a.state !== 'charted' && b.state !== 'locked' && b.state !== 'charted';
      dotLine(g, sx(l.ax), sy(l.ay), sx(l.bx), sy(l.by), lit ? 'rgba(204,165,110,0.75)' : 'rgba(140,131,118,0.35)', lit ? 2 : 3);
    }
    for (const n of nodes) {
      const dim = n.state === 'locked' || n.state === 'charted';
      paintPlanet(g, sx(n.x), sy(n.y), radius(), n.id, dim);
      if (n.state === 'complete') {
        const x = sx(n.x) + radius() + 1, y = sy(n.y) - radius() - 1;
        g.fillStyle = '#78a142';
        g.fillRect(x, y + 2, 1, 1); g.fillRect(x + 1, y + 3, 1, 1); g.fillRect(x + 2, y + 2, 1, 1); g.fillRect(x + 3, y + 1, 1, 1); g.fillRect(x + 4, y, 1, 1);
      }
    }
  }

  function resize() {
    const r = root.getBoundingClientRect();
    if (!r.width) return;
    const vh = window.visualViewport?.height || window.innerHeight || 800;
    const maxH = Math.max(220, vh * 0.62);
    const ns = pixelScale(Math.min(r.width / 320, maxH / 224));
    const nW = Math.floor(r.width / ns);
    const nH = Math.min(Math.floor(maxH / ns), Math.round(nW * 0.7));
    // The chart grows its own box when it paints, which fires the observer again: repaint only on a real change.
    if (ns === s && nW === W && nH === H) return;
    s = ns; W = nW; H = nH;
    k = Math.min((W - 12) / GALAXY_W, (H - 12) / GALAXY_H);
    ox = Math.round((W - GALAXY_W * k) / 2);
    oy = Math.round((H - GALAXY_H * k) / 2);
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${W * s}px`;
    canvas.style.height = `${H * s}px`;
    ctx.imageSmoothingEnabled = false;
    paintBack();
    draw(performance.now());
  }

  /** The boxes the parked ship, the planets and the stars take up, which a name may not cover. */
  function solids() {
    const R = radius() + 1;
    const boxes = nodes.map(n => ({ x0: sx(n.x) - R, x1: sx(n.x) + R + 1, y0: sy(n.y) - R, y1: sy(n.y) + R + 1 }));
    for (const sys of new Set(nodes.map(n => n.system).filter(Boolean))) {
      const x = sx(sys.baseX), y = sy(sys.baseY);
      boxes.push({ x0: x - 3, x1: x + 4, y0: y - 3, y1: y + 4 });
    }
    if (!flight) {
      const n = byId[shipId], img = shipHeading(0, -1);
      const x = sx(n.x) + radius() + 5, y = sy(n.y) - radius() - 4;
      boxes.push({ x0: x - img.width / 2, x1: x + img.width / 2, y0: y - img.height / 2, y1: y + img.height / 2 });
    }
    return boxes;
  }

  /** Print a world's name in the nearest space round its planet that covers nothing in `taken`, and take that space. */
  function label(n, color, taken) {
    const w = textWidth(n.name), R = radius(), cx = sx(n.x), cy = sy(n.y);
    let best = null;
    for (let out = 4; out <= 40; out += 4) {
      const mid = cx - Math.floor(w / 2), low = cy + R + out, high = cy - R - out - 5;
      const right = cx + R + out, left = cx - R - out - w;
      for (const [x0, y] of [[mid, low], [mid, high], [right, cy - 2], [left, cy - 2], [right, low], [left, low], [right, high], [left, high]]) {
        const x = Math.min(W - w - 2, Math.max(2, x0));
        if (y < 1 || y + 7 > H) continue;
        const box = { x0: x - 1, x1: x + w + 1, y0: y - 1, y1: y + 7 };
        const hits = taken.filter(t => box.x0 < t.x1 && t.x0 < box.x1 && box.y0 < t.y1 && t.y0 < box.y1).length;
        if (!best || hits < best.hits) best = { x, y, box, hits };
        if (!hits) break;
      }
      if (best && !best.hits) break;
    }
    if (!best) return;
    taken.push(best.box);
    drawText(ctx, n.name, best.x, best.y, color);
  }

  function draw(now) {
    if (disposed || !back) return;
    ctx.drawImage(back, 0, 0);
    const taken = solids();
    const sel = byId[selectedId];
    if (sel) {
      const x = sx(sel.x), y = sy(sel.y), R = radius() + 3;
      ctx.fillStyle = '#e59b24';
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.fillRect(x + dx * R - (dx > 0 ? 2 : 0), y + dy * R, 3, 1);
        ctx.fillRect(x + dx * R, y + dy * R - (dy > 0 ? 2 : 0), 1, 3);
      }
      label(sel, '#e59b24', taken);
    }
    const hov = byId[hoverId];
    if (hov && hov !== sel) label(hov, '#dcd6cc', taken);
    // The ship: parked off its world's upper right, or on its way.
    let px, py, img;
    if (flight) {
      const t = Math.min(1, (now - flight.t0) / flight.ms);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const a = byId[flight.from], b = byId[flight.to];
      const ax = sx(a.x) + radius() + 5, ay = sy(a.y) - radius() - 4;
      const bx = sx(b.x) + radius() + 5, by = sy(b.y) - radius() - 4;
      px = ax + (bx - ax) * e; py = ay + (by - ay) * e;
      img = shipHeading(bx - ax, by - ay);
    } else {
      const n = byId[shipId];
      px = sx(n.x) + radius() + 5; py = sy(n.y) - radius() - 4;
      img = shipHeading(0, -1);
    }
    ctx.drawImage(img, Math.round(px - img.width / 2), Math.round(py - img.height / 2));
  }

  function animate(now) {
    raf = 0;
    if (disposed || !canvas.isConnected) { dispose(); return; }
    draw(now);
    if (!flight) return;
    if (now - flight.t0 >= flight.ms) {
      const done = flight.then;
      shipId = flight.to;
      try { localStorage.setItem(SHIP_AT, shipId); } catch (e) { /* private mode */ }
      flight = null;
      draw(now);
      done();
      return;
    }
    raf = requestAnimationFrame(animate);
  }

  function renderPlate() {
    const n = byId[selectedId];
    if (!n) { plate.innerHTML = ''; return; }
    const tag = STATE_TAG[n.state] || '';
    const actions = (n.actions || []).map((a, i) => `
      <button type="button" class="${a.primary ? 'btn-primary' : 'btn-secondary'} quest-btn-sm m-tap" data-px-act="${i}">${esc(a.label)}</button>
    `).join('');
    plate.innerHTML = `
      <div class="px-plate-head">
        <span class="eyebrow lit">${esc(n.code || '')}</span>
        ${tag ? `<span class="tag ${n.state === 'complete' ? 'live' : 'locked'}">${esc(tag)}</span>` : ''}
        ${n.beyondAp ? '<span class="tag tag-dim">Beyond AP</span>' : ''}
      </div>
      <h2 class="px-plate-name">${esc(n.name)}</h2>
      ${n.place ? `<p class="px-plate-place">${esc(n.place)}</p>` : ''}
      ${n.line ? `<p class="px-plate-line">${esc(n.line)}</p>` : ''}
      ${n.progressText ? `<p class="px-plate-count">${esc(n.progressText)}</p>` : ''}
      ${actions ? `<div class="px-plate-actions">${actions}</div>` : ''}
    `;
    plate.querySelectorAll('[data-px-act]').forEach(btn => {
      btn.addEventListener('click', () => act(n, n.actions[Number(btn.dataset.pxAct)]));
    });
  }

  function select(id) {
    if (!byId[id] || flight) return;
    selectedId = id;
    renderPlate();
    draw(performance.now());
  }

  function act(n, a) {
    if (!a || flight) return;
    const go = () => {
      if (a.href) window.location.hash = a.href;
      else onAction?.(a.id, n);
    };
    if (n.id === shipId || reduce) {
      shipId = n.id;
      try { localStorage.setItem(SHIP_AT, shipId); } catch (e) { /* private mode */ }
      go();
      return;
    }
    const d = Math.hypot(byId[shipId].x - n.x, byId[shipId].y - n.y);
    flight = { from: shipId, to: n.id, t0: performance.now(), ms: Math.min(1400, 500 + d * 1.4), then: go };
    if (!raf) raf = requestAnimationFrame(animate);
  }

  function hit(e) {
    if (!s) return null;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / s, y = (e.clientY - r.top) / s;
    let best = null, bd = Math.max(9, radius() + 5);
    for (const n of nodes) {
      const d = Math.hypot(sx(n.x) - x, sy(n.y) - y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  canvas.addEventListener('pointerdown', e => {
    const n = hit(e);
    if (n) select(n.id);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const n = hit(e);
    const id = n ? n.id : null;
    canvas.style.cursor = n ? 'pointer' : '';
    if (id !== hoverId) { hoverId = id; draw(performance.now()); }
  });
  canvas.addEventListener('pointerleave', () => { if (hoverId) { hoverId = null; draw(performance.now()); } });
  canvas.addEventListener('keydown', e => {
    const i = byId[selectedId]?.index ?? 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select(nodes[Math.min(nodes.length - 1, i + 1)].id); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select(nodes[Math.max(0, i - 1)].id); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const n = byId[selectedId];
      act(n, (n.actions || []).find(a => a.primary) || n.actions?.[0]);
    }
  });

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => resize()) : null;
  ro?.observe(root);
  resize();
  renderPlate();

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    ro?.disconnect();
  }
  return { dispose, select };
}

/**
 * game.js — The 3D Off walking game: one low-resolution canvas, a baked place, the player and whatever
 * the caller stands on it (crew, bench lamps, items).
 *
 * COST. The place is painted once (`map-data.js` `mapPicture`; a very large one in pieces, as they come into view); a frame is one `drawImage` of the part in
 * view plus a few dozen small sprites, on a canvas of roughly 320 × 240 pixels that CSS scales up by a
 * whole number with no smoothing. The loop draws at most 60 frames a second (fewer makes a walk judder at
 * large scales) and stops when the page is hidden or the canvas leaves the page. There is no WebGL in it.
 *
 * CONTROLS. Arrow keys or WASD walk (Shift runs); E, Enter or Space uses what the prompt names, or shows the
 * next line of a talk. A click or tap on the ground walks there; on a person or a bench it walks there and
 * uses it. On a touch screen a stick sits in the bottom-left corner. The prompt is a real button, so it
 * can be clicked or tapped too.
 *
 * WHAT THE CALLER GIVES
 *   place, cellPx        the decoded place and the pixels per cell it is painted at
 *   spawn [x, z], face   where the player starts
 *   speed, runSpeed      metres a second
 *   targets()            [{ x, z, reach, label, act }]: what [E] can use, read every frame; one with no `act`
 *                        only says its label; `covers(x, z)` says what else of the picture a tap on counts as a tap on it
 *   ride                 a vehicle (`thornmere.js`): while `on`, it sets the speed, where there is room, and what is drawn
 *   sprites()            [{ x, z, img, lift?, layer? }]: what stands on the map besides the player; one with `paint(ctx, sx, sy)`
 *                        and its reach `w, h` in place of `img` draws itself (the quests' damage, `intro-scene.js`)
 *   blocked(x, z)        true where something that comes and goes stands in the way
 *   view()               while a scene plays, { x, z, up, wide, tall, sink }: what the picture is of, how much of the map it must
 *                        hold in pixels, and how far down the picture (0 to 1) that point sits; null while the player walks
 *   labels(t)            [{ x, z, text, color?, lift? }]: names drawn on the map in the pixel font, centred
 *                        `lift` pixels above the point
 *   guide()              { x, z } to point an edge chevron at when it is off screen, or null
 *   update(dt, player)   step anything that moves (the crew)
 *   onKey(e)             first look at a key the game would not use itself
 */
import { mapPicture } from './map-data.js';
import { findPath } from './path.js';
import { personFrame, PLAYER_LOOK, faceOf, marker } from './sprites.js';
import { drawText, textWidth } from './font.js';
import { isLineCardOpen, advanceLineCard, closeLineCard } from '../ui/npc-card.js';

const FRAME_MS = 1000 / 60 - 1;
/** How long each leg pose is held while walking / running: a stride the eye can follow (about 7 and 9 a second). */
export const STRIDE_MS = Object.freeze({ walk: 140, run: 110 });

/**
 * CSS pixels per game pixel, at most `fit`: a whole number of *device* pixels, so on a screen scaled by
 * 125 % or 150 % every game pixel is still the same size (4.5 device pixels a pixel would alternate 4 and 5
 * and shimmer as the map scrolls).
 */
export function pixelScale(fit, dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1) {
  return Math.max(1, Math.floor(fit * dpr)) / dpr;
}

/**
 * Where the camera's top-left sits on the map (whole pixels) to centre the player at map pixel (px, py).
 * The player's position is rounded first and the camera taken from that, so the player is drawn at the
 * same screen pixel every frame. Rounding the two separately let the player rock a pixel against the map
 * while walking, which reads as a blur when the canvas is scaled up.
 */
export function cameraFor(px, py, W, H, mw, mh) {
  const rx = Math.round(px), ry = Math.round(py);
  const camX = mw <= W ? Math.round((mw - W) / 2) : Math.min(Math.max(rx - (W >> 1), 0), mw - W);
  const camY = mh <= H ? Math.round((mh - H) / 2) : Math.min(Math.max(ry - (H >> 1), 0), mh - H);
  return [camX, camY];
}
const MIN_W = 240;

/** True while a dialog that is not the game's own is up: the game takes no keys then. */
function dialogOpen() {
  const modal = document.getElementById('modal-container');
  if (modal && !modal.classList.contains('hidden')) return true;
  return Boolean(document.querySelector('.px-dialog-open, .learn-sites-popup-scrim:not(.hidden), .field-check-overlay:not([hidden])'));
}

function typingInField(e) {
  const t = e.target;
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
}

export function mountPixelGame(root, opts) {
  const { place, cellPx } = opts;
  const minH = opts.minH || 180;
  const speed = opts.speed || 8;
  const runSpeed = opts.runSpeed || speed * 1.7;
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  root.classList.add('px-root');
  root.insertAdjacentHTML('afterbegin', `
    <div class="px-game">
      <canvas class="px-canvas" tabindex="0" aria-label="${opts.ariaLabel || 'Map. Arrow keys or WASD walk, E uses what is in front of you.'}"></canvas>
      <button type="button" class="px-prompt" hidden></button>
      ${touch ? '<div class="px-stick" aria-hidden="true"><span class="px-stick-knob"></span></div>' : ''}
    </div>
  `);
  const wrap = root.querySelector('.px-game');
  const canvas = wrap.querySelector('.px-canvas');
  const promptBtn = wrap.querySelector('.px-prompt');
  const stickEl = wrap.querySelector('.px-stick');
  const ctx = canvas.getContext('2d', { alpha: false });
  const mapCanvas = mapPicture(place, cellPx);
  const ride = opts.ride || null;
  const pxPerM = cellPx / place.cell;

  const start = place.nearestWalkable(opts.spawn[0], opts.spawn[1]) || [place.spawn[0], place.spawn[1]];
  const player = { x: start[0], z: start[1], face: opts.face || 'up', moving: false, step: 0, walkMs: 0, running: false };

  if (ride) ride.player = player;

  let W = 320, H = 200, scale = 1;
  let disposed = false;
  let raf = 0, last = 0, acc = 0;
  const keys = new Set();
  let path = null;           // [[x, z], ...] the player is walking
  let pendingAct = null;     // a target to use on arriving
  let stick = null;          // { id, x, y, dx, dy }
  let near = null;           // the target the prompt names
  let shown = '';

  /* ---------------------------------------------------------------- size */

  function resize() {
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const v = opts.view?.();
    scale = pixelScale(v ? Math.min(r.height / v.tall, r.width / v.wide) : Math.min(r.height / minH, r.width / MIN_W));
    W = Math.ceil(r.width / scale);
    H = Math.ceil(r.height / scale);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W * scale}px`;
    canvas.style.height = `${H * scale}px`;
    ctx.imageSmoothingEnabled = false;
    draw(performance.now());
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  ro?.observe(wrap);

  /* ---------------------------------------------------------------- coordinates */

  const toMapPx = (x, z) => [(x - place.bounds.minX) * pxPerM, (z - place.bounds.minZ) * pxPerM];
  let camX = 0, camY = 0;
  function placeCamera() {
    const v = opts.view?.();
    if (v) {
      const [vx, vy] = toMapPx(v.x, v.z), sink = Math.round(H * (v.sink - 0.5)), y = vy - v.up;
      [camX, camY] = cameraFor(vx, y - sink, W, H, mapCanvas.width, mapCanvas.height);
      // At the map's edge the view stops short; not so far that what it is of leaves the middle of the picture.
      if (Math.abs(vx - camX - W / 2) > W * 0.12) camX = Math.round(vx - W / 2);
      if (Math.abs(y - camY - H * v.sink) > H * 0.08) camY = Math.round(y - H * v.sink);
      return;
    }
    const [px, py] = toMapPx(player.x, player.z);
    [camX, camY] = cameraFor(px, py, W, H, mapCanvas.width, mapCanvas.height);
  }
  const toScreen = (x, z) => { const [px, py] = toMapPx(x, z); return [Math.round(px) - camX, Math.round(py) - camY]; };
  const toWorld = (sx, sy) => [place.bounds.minX + (sx + camX) / pxPerM, place.bounds.minZ + (sy + camY) / pxPerM];

  /* ---------------------------------------------------------------- moving */

  const shutAt = (x, z) => Boolean(opts.blocked?.(x, z)) && !opts.blocked(player.x, player.z);   // someone already inside may walk out
  const room = (x, z) => !shutAt(x, z) && (ride?.on ? ride.fits(x, z) : place.walkable(x, z));
  const cellShut = opts.blocked && !ride ? k => shutAt(place.bounds.minX + (k % place.w + 0.5) * place.cell, place.bounds.minZ + (Math.floor(k / place.w) + 0.5) * place.cell) : null;
  /** In steps of a quarter metre at most, so something fast goes right up to a wall instead of stopping a stride short of it. */
  function tryMove(dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25)), sx = dx / n, sz = dz / n;
    let moved = false;
    for (let i = 0; i < n; i++) {
      if (sx && room(player.x + sx, player.z)) { player.x += sx; moved = true; }
      if (sz && room(player.x, player.z + sz)) { player.z += sz; moved = true; }
    }
    return moved;
  }

  function steer(dt) {
    let dx = 0, dz = 0;
    if (keys.has('left')) dx -= 1;
    if (keys.has('right')) dx += 1;
    if (keys.has('up')) dz -= 1;
    if (keys.has('down')) dz += 1;
    if (stick && (Math.abs(stick.dx) > 0.2 || Math.abs(stick.dy) > 0.2)) { dx = stick.dx; dz = stick.dy; }
    const v = (ride?.on ? ride.speed(dt, Boolean(dx || dz || path?.length), player) : keys.has('run') ? runSpeed : speed) * dt;
    if (dx || dz) {
      path = null; pendingAct = null;
      const l = Math.hypot(dx, dz);
      const mx = (dx / Math.max(1, l)) * v, mz = (dz / Math.max(1, l)) * v;
      player.face = faceOf(dx, dz, player.face);
      player.moving = tryMove(mx, mz);
      if (player.moving) player.step += Math.hypot(mx, mz);
      return;
    }
    if (path && path.length) {
      const [tx, tz] = path[0];
      const ddx = tx - player.x, ddz = tz - player.z;
      const d = Math.hypot(ddx, ddz);
      if (d <= v) {
        player.x = tx; player.z = tz;
        path.shift();
      } else {
        player.x += (ddx / d) * v;
        player.z += (ddz / d) * v;
      }
      player.face = faceOf(ddx, ddz, player.face);
      player.moving = true;
      player.step += Math.min(v, d);
      if (!path.length) {
        path = null;
        if (pendingAct) {
          const t = pendingAct;
          pendingAct = null;
          if (Math.hypot(t.x - player.x, t.z - player.z) <= (t.reach || 2) + 0.6) t.act();
        }
      }
      return;
    }
    player.moving = false;
  }

  /** Walk to (x, z) on foot; `then` is a target to use on arriving. */
  function walkTo(x, z, then = null) {
    const at = ride?.on ? ride.nearest(x, z) : place.nearestWalkable(x, z, 6);
    if (!at) return false;
    const p = findPath(place, player.x, player.z, at[0], at[1], ride?.on ? { closed: ride.closed } : { closed: cellShut });
    if (!p) return false;
    path = p;
    pendingAct = then;
    return true;
  }

  /* ---------------------------------------------------------------- targets */

  function nearest() {
    if (ride?.on) return { label: ride.label(), act: () => { path = null; ride.off(player); } };
    let best = null, bd = Infinity;
    for (const t of opts.targets?.() || []) {
      const d = Math.hypot(t.x - player.x, t.z - player.z);
      if (d <= (t.reach || 2) && d < bd) { bd = d; best = t; }
    }
    return best;
  }

  function syncPrompt() {
    if (opts.view?.()) return;
    near = nearest();
    const text = near ? (touch || !near.act ? near.label : `[E] ${near.label}`) : '';
    if (text === shown) return;
    shown = text;
    promptBtn.hidden = !near;
    promptBtn.textContent = text;
  }

  function use() {
    if (isLineCardOpen()) { advanceLineCard(); return; }
    const t = near || nearest();
    t?.act?.();
  }

  promptBtn.addEventListener('click', () => { use(); canvas.focus({ preventScroll: true }); });

  /* ---------------------------------------------------------------- input */

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ShiftLeft: 'run', ShiftRight: 'run'
  };
  function onKeyDown(e) {
    if (disposed) return;
    if (!canvas.isConnected) { dispose(); return; }
    if (typingInField(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.getElementById('site-tour-overlay')) return;
    if (dialogOpen()) return;
    if (opts.view?.()) return;   // a scene has the keys
    if (e.code === 'Escape' && isLineCardOpen()) { closeLineCard(); return; }
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
      if (e.code !== 'KeyE' && document.activeElement && document.activeElement !== canvas && document.activeElement !== document.body) return;
      e.preventDefault();
      if (!e.repeat) use();
      return;
    }
    const k = KEYMAP[e.code];
    if (k) {
      if (k !== 'run') e.preventDefault();
      keys.add(k);
      return;
    }
    opts.onKey?.(e);
  }
  function onKeyUp(e) {
    const k = KEYMAP[e.code];
    if (k) keys.delete(k);
  }
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (opts.view?.()) return;
    canvas.focus({ preventScroll: true });
    const r = canvas.getBoundingClientRect();
    const sx = (e.clientX - r.left) / scale, sy = (e.clientY - r.top) / scale;
    const [wx, wz] = toWorld(sx, sy);
    // A tap on something usable walks there and uses it.
    let hit = null, hd = Infinity;
    for (const t of (ride?.on ? [] : opts.targets?.()) || []) {
      if (!t.act) continue;
      const d = Math.hypot((t.hitX ?? t.x) - wx, (t.hitZ ?? t.z) - wz);
      if (d < Math.max(1.6, 14 / pxPerM) && d < hd) { hd = d; hit = t; }
    }
    hit ||= (!ride?.on && opts.targets?.().find(t => t.act && t.covers?.(wx, wz))) || null;
    if (hit) {
      if (Math.hypot(hit.x - player.x, hit.z - player.z) <= (hit.reach || 2)) { path = null; hit.act(); return; }
      if (walkTo(hit.x, hit.z, hit)) return;
    }
    walkTo(wx, wz);
  });

  if (stickEl) {
    const R = 34;
    const knob = stickEl.querySelector('.px-stick-knob');
    const move = e => {
      const r = stickEl.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const l = Math.hypot(dx, dy);
      if (l > R) { dx = dx / l * R; dy = dy / l * R; }
      stick.dx = dx / R; stick.dy = dy / R;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    stickEl.addEventListener('pointerdown', e => {
      e.preventDefault();
      stickEl.setPointerCapture(e.pointerId);
      stick = { id: e.pointerId, dx: 0, dy: 0 };
      move(e);
    });
    stickEl.addEventListener('pointermove', e => { if (stick && e.pointerId === stick.id) move(e); });
    const end = e => {
      if (!stick || e.pointerId !== stick.id) return;
      stick = null;
      knob.style.transform = '';
    };
    stickEl.addEventListener('pointerup', end);
    stickEl.addEventListener('pointercancel', end);
  }

  /* ---------------------------------------------------------------- drawing */

  const shadow = (() => {
    const c = document.createElement('canvas');
    c.width = 8; c.height = 3;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.fillRect(1, 0, 6, 3);
    g.fillRect(0, 1, 8, 1);
    return c;
  })();

  function drawGuide(t) {
    const g = opts.guide?.();
    if (!g) return;
    const [sx, sy] = toScreen(g.x, g.z);
    if (sx > 8 && sy > 8 && sx < W - 8 && sy < H - 8) return;
    if (Math.floor(t / 600) % 2 === 1) return;
    const cx = W / 2, cy = H / 2;
    const ang = Math.atan2(sy - cy, sx - cx);
    const ex = cx + Math.cos(ang) * (W / 2 - 9), ey = cy + Math.sin(ang) * (H / 2 - 9);
    const img = marker('chevron');
    ctx.save();
    ctx.translate(Math.round(ex), Math.round(ey));
    ctx.rotate(Math.round(ang / (Math.PI / 4)) * (Math.PI / 4));
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  }

  function draw(t) {
    if (disposed) return;
    placeCamera();
    ctx.fillStyle = '#080708';
    ctx.fillRect(0, 0, W, H);
    const sx0 = Math.max(0, camX), sy0 = Math.max(0, camY);
    const sw = Math.min(mapCanvas.width - sx0, W - Math.max(0, -camX)), sh = Math.min(mapCanvas.height - sy0, H - Math.max(0, -camY));
    if (sw > 0 && sh > 0) mapCanvas.draw(ctx, sx0, sy0, sw, sh, Math.max(0, -camX), Math.max(0, -camY));

    const list = (opts.sprites?.(t) || []).slice();
    const scene = Boolean(opts.view?.());
    const frame = player.moving ? 1 + (Math.floor(player.walkMs / (player.running ? STRIDE_MS.run : STRIDE_MS.walk)) % 2) : 0;
    if (scene) { /* the player is not in the picture */ }
    else if (ride?.on) list.push(...ride.riding(player));
    else list.push({ x: player.x, z: player.z, img: personFrame('player', PLAYER_LOOK, player.face, frame), person: true });
    list.sort((a, b) => (a.layer || 0) - (b.layer || 0) || a.z - b.z);
    for (const s of list) {
      const [x, y] = toScreen(s.x, s.z);
      const img = s.img;
      if (s.paint) { if (x > -s.w && y > -s.h && x < W + s.w && y < H + s.h) s.paint(ctx, x, y); continue; }
      if (x < -img.width || y < -img.height - 16 || x > W + img.width || y > H + img.height + 16) continue;
      if (s.person) ctx.drawImage(shadow, x - 4, y - 1);
      ctx.drawImage(img, x - Math.floor(img.width / 2), y - img.height + 1 - (s.lift || 0));
    }
    if (scene) return;
    for (const l of opts.labels?.(t) || []) {
      const [x, y] = toScreen(l.x, l.z);
      const tw = textWidth(l.text);
      const lx = Math.round(x - tw / 2), ly = y - (l.lift || 0) - 5;
      if (lx > W || ly > H || lx + tw < 0 || ly + 5 < 0) continue;
      drawText(ctx, l.text, lx, ly, l.color || '#dcd6cc');
    }
    drawGuide(t);
  }


  /* ---------------------------------------------------------------- loop */

  function frame(now) {
    raf = 0;
    if (disposed) return;
    if (!canvas.isConnected) { dispose(); return; }
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    acc += dt * 1000;
    const busy = dialogOpen();
    if (opts.view?.()) { keys.clear(); path = null; pendingAct = null; player.moving = false; }
    else if (!busy) steer(dt);
    player.running = keys.has('run');
    player.walkMs = player.moving ? player.walkMs + dt * 1000 : 0;
    ride?.update(dt, player);
    opts.update?.(dt, player);
    if (acc >= FRAME_MS) {
      acc = 0;
      syncPrompt();
      draw(now);
    }
    raf = requestAnimationFrame(frame);
  }
  const onVisible = () => {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; keys.clear(); }
    else if (!raf && !disposed) { last = 0; raf = requestAnimationFrame(frame); }
  };
  document.addEventListener('visibilitychange', onVisible);

  resize();
  raf = requestAnimationFrame(frame);
  if (!touch) canvas.focus({ preventScroll: true });

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    ro?.disconnect();
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisible);
    opts.onDispose?.();
  }

  return {
    player, canvas, root: wrap, dispose, walkTo, toScreen,
    /** The view has changed (`opts.view`): fit the picture to it. */
    refit: resize,
    /** Put the player at (x, z) (snapped to standable ground), facing `face`. */
    teleport(x, z, face = player.face) {
      const at = place.nearestWalkable(x, z);
      if (!at) return;
      player.x = at[0]; player.z = at[1]; player.face = face;
      path = null; pendingAct = null;
    }
  };
}

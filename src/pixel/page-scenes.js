/**
 * page-scenes.js — the pixel pictures at the top of the pages at 3D Off. Each shows one thing happening, start to finish:
 *   paintWorlds     Learn, Star Map   the Avalon flies past five worlds, each turning
 *   paintHold       Inventory         a crane lifts each crate off the belt and loads it on a truck, which drives off
 *   paintCabin      Profile           a cabin: somebody reading at the desk while a world drifts by the window
 *   paintTitration  Practice          a drop falls in the flask, turns pink, and the pink is stirred away
 *
 * They are painted at the size of the banner (`fit` in `scenes.js`): `w` runs from about 170 to 370, `h` from 36 to 50. Things stand
 * on the floor line and keep their size; a wider banner has more room between them. The 3D On twins of the first and the last are
 * `tools/briefing-films/loops/learn.py` and `practice.py`.
 */

import { hash, clamp, px, dot, pxLine } from './draw.js';

/** 4 x 4 ordered dither, 0..1: how two shades are mixed without a third colour. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const smooth = v => v * v * (3 - 2 * v);
const win = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ease = (t, a, b) => smooth(win(t, a, b));
const lerp = (a, b, v) => a + (b - a) * v;

function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = smooth(x - xi), fy = smooth(y - yi), fz = smooth(z - zi);
  const c = (a, b, d) => hash((xi + a) * 7919 + (yi + b) * 104729 + (zi + d) * 1299709);
  const row = (b, d) => lerp(c(0, b, d), c(1, b, d), fx);
  return lerp(lerp(row(0, 0), row(1, 0), fy), lerp(row(0, 1), row(1, 1), fy), fz);
}
const fbm = (x, y, z) => noise3(x, y, z) * 0.55 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.15;

/** A picture written out in letters, one colour each; '.' is clear. */
function sprite(ctx, rows, colors, x, y, flip = false) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = colors[row[flip ? row.length - 1 - i : i]];
      if (c) dot(ctx, x + i, y + j, c);
    }
  });
}

/** A lit box: face, lighter top edge, darker foot and right side. */
function block(ctx, x, y, w, h, [face, hi, lo]) {
  px(ctx, x, y, w, h, face);
  px(ctx, x, y, w, 1, hi);
  px(ctx, x, y + h - 1, w, 1, lo);
  px(ctx, x + w - 1, y, 1, h, lo);
}

const BACKDROPS = new Map();
/** What never moves is painted once for each size and stamped from then on. In Node, which has no canvas, it is painted straight. */
function backdrop(ctx, key, w, h, paint) {
  if (typeof document === 'undefined') { paint(ctx); return; }
  const id = `${key}:${w}x${h}`;
  let c = BACKDROPS.get(id);
  if (!c) {
    // A window being dragged asks for many sizes: only the last few are kept.
    if (BACKDROPS.size > 11) BACKDROPS.clear();
    c = document.createElement('canvas');
    c.width = w; c.height = h;
    paint(c.getContext('2d'));
    BACKDROPS.set(id, c);
  }
  ctx.drawImage(c, 0, 0);
}

/* ---------------------------------------------------------------- the worlds */

/** Each surface gives a list of shades, dark to light, for a spot on the ball (a point on the unit sphere, turned with the world). */
const RUST = ['#1c0e0a', '#4a2013', '#7e3a20', '#a9552f', '#cf7c4c'];
const RUST_LOW = ['#150a08', '#351710', '#5c2a19', '#7e3a20', '#9b5031'];
const SNOW = ['#23262e', '#59626f', '#95a0ac', '#ccd3d9', '#f3f4f2'];
const SEA = ['#070c16', '#10233c', '#1b4164', '#2a6690', '#4f93b8'];
const LAND = ['#14120c', '#3a3a20', '#6b6a37', '#988d50', '#c2b279'];
const ICE = ['#121a22', '#30475a', '#56798f', '#8fb1c2', '#d0e2e8'];
const ROCK = ['#121113', '#302e30', '#524e4d', '#79736e', '#a59d94'];
const ROCK_LOW = ['#0d0c0e', '#232224', '#3a3737', '#57524f', '#736c66'];
const SAND = ['#1f1710', '#574430', '#907352', '#c2a378', '#ecd6ab'];
const SAND_LOW = ['#1a130e', '#453424', '#75593c', '#a07f57', '#c9a97a'];

const WORLDS = [
  { at: 0.085, y: 0.52, r: 0.40, spin: 0.10, tilt: 0.2, skin: (x, y, z) => (y < -0.80 + 0.3 * noise3(x * 4, 3, z * 4) ? SNOW : fbm(x * 2 + 9, y * 2, z * 2) > 0.5 ? RUST : RUST_LOW) },
  { at: 0.285, y: 0.30, r: 0.16, spin: 0.16, tilt: 0, skin: (x, y, z) => (fbm(x * 2, y * 2 + 5, z * 2) > 0.52 ? SNOW : ICE) },
  { at: 0.43, y: 0.62, r: 0.12, spin: 0.13, tilt: 0, skin: (x, y, z) => (noise3(x * 3.2 + 4, y * 3.2, z * 3.2) > 0.44 ? ROCK : ROCK_LOW) },
  { at: 0.60, y: 0.50, r: 0.43, spin: 0.12, tilt: -0.25, skin: (x, y, z, t) => (fbm(x * 1.7 + 40 + t * 0.02, y * 3.4, z * 1.7) > 0.575 || Math.abs(y) > 0.90 ? SNOW : fbm(x * 1.6 + 3, y * 1.6 + 7, z * 1.6) > 0.545 ? LAND : SEA) },
  { at: 0.875, y: 0.47, r: 0.31, spin: 0.2, tilt: 0.2, ring: true, skin: (x, y) => (noise3(3, y * 6.5 + 20, 1) > 0.5 ? SAND : SAND_LOW) }
];

function drawWorld(ctx, W, cx, cy, r, t) {
  const c = Math.cos(t * W.spin + 1), s = Math.sin(t * W.spin + 1), ct = Math.cos(W.tilt), st = Math.sin(W.tilt);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const nx = x / (r + 0.3), ny = y / (r + 0.3), q = nx * nx + ny * ny;
    if (q > 1) continue;
    const nz = Math.sqrt(1 - q);
    // Light from the upper left, a little in front.
    const lit = clamp((-0.70 * nx - 0.42 * ny + 0.58 * nz) * 1.12 + 0.06, 0, 1);
    const ax = nx * ct + ny * st, ay = -nx * st + ny * ct;
    const shades = W.skin(ax * c + nz * s, ay, nz * c - ax * s, t);
    dot(ctx, cx + x, cy + y, shades[clamp(Math.floor(lit * 4.2 + bayer(cx + x, cy + y) * 0.9), 0, 4)]);
  }
}

/** One half of the ring (`side` -1 behind the ball, 1 in front of it), with the ball's shadow across it. */
function drawRing(ctx, cx, cy, r, side) {
  const R = r * 2.15;
  for (let x = -Math.ceil(R); x <= R; x++) for (let y = -r; y <= r; y++) {
    const v = y - x * 0.16, d = Math.hypot(x, v * 3.7) / R;
    if (d > 1 || d < 0.60 || (d > 0.79 && d < 0.835) || (side < 0 ? v >= 0 : v < 0)) continue;
    const dark = side < 0 && x > r * 0.2 && x < r * 1.5;
    dot(ctx, cx + x, cy + y, dark ? '#2b2219' : d < 0.70 ? '#8a7050' : d < 0.79 ? '#d9c294' : '#ab8f66');
  }
}

const AVALON = [
  '..........aa..........................',
  '.EEEEe.bbbbbbbbbbb....................',
  'DEEEEEebwwbwwbwwbbbbbb................',
  '.DDDDDdbbbbbbbbbbbbbbbbbbbb...........',
  '...ccccccoccoccocccccccccccbbbbb......',
  '.EEEEecccccccccccccccccccccccccccbbbb.',
  'DEEEEEeddddddddddddddddddddddddddd....',
  '.DDDDDdddddddddddddddddd..............',
  '.......dd......dd.....................'
];
const HULL = { a: '#d8d2c4', b: '#c3b8a2', c: '#958a77', d: '#5a5348', w: '#f5c76b', o: '#e59b24', E: '#8a8375', e: '#6b655a', D: '#4b463d' };

function stars(ctx, w, h, t, n) {
  for (let i = 0; i < n; i++) {
    const near = hash(i * 31 + 5), x = ((hash(i * 17 + 1) * w - t * (0.25 + near * 0.9)) % w + w) % w, y = Math.floor(hash(i * 13 + 3) * h);
    const lum = near > 0.86 ? (Math.sin(t * 2.2 + i * 2.1) > 0.75 ? '#fff8e6' : '#d5cdbd') : near > 0.5 ? '#86807a' : '#4a474c';
    dot(ctx, x, y, lum);
  }
}

export function paintWorlds(ctx, w, h, t) {
  backdrop(ctx, 'sky', w, h, g => {
    px(g, 0, 0, w, h, '#0b0a0e');
    // A band of far dust, dithered into the dark.
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((noise3(x * 0.022, y * 0.05 + x * 0.006, 4) - 0.5) * 1.6 > bayer(x, y)) dot(g, x, y, '#17141b');
  });
  stars(ctx, w, h, t, Math.round(w * 0.4));
  const ship = -44 + ((t * 13) % (w + 130));
  const sy = Math.round(h * 0.40 + Math.sin(t * 0.7) * 1.4);
  WORLDS.forEach((W, i) => {
    const r = Math.max(4, Math.round(h * W.r)), cx = Math.round(w * W.at), cy = Math.round(h * W.y);
    if (W.ring) drawRing(ctx, cx, cy, r, -1);
    drawWorld(ctx, W, cx, cy, r, t);
    if (W.ring) drawRing(ctx, cx, cy, r, 1);
    // The ship passes behind the ringed world and in front of the others.
    if (i === 3) {
      for (let k = 0; k < 26; k++) {
        const a = 1 - k / 26;
        for (const row of [2, 6]) if (a * 0.9 > bayer(Math.round(ship) - k, sy + row + (Math.floor(t * 12) & 1))) dot(ctx, ship - 1 - k, sy + row, a > 0.8 ? '#fff0c4' : a > 0.5 ? '#f0a23a' : '#8a4a1c');
      }
      sprite(ctx, AVALON, HULL, Math.round(ship), sy);
    }
  });
}

/* ---------------------------------------------------------------- the hold */

const CRATES = [['#a8703c', '#d79c5e', '#5f3a1c'], ['#7f8794', '#b4bcc6', '#454a54'], ['#8c4a30', '#c0714c', '#4a2417'], ['#74804a', '#a5b06e', '#3d4527']];

function crate(ctx, x, y, kind) {
  const [face, hi, lo] = CRATES[kind % CRATES.length];
  x = Math.round(x); y = Math.round(y);
  px(ctx, x - 1, y - 1, 18, 14, '#0c0b0d');
  block(ctx, x, y, 16, 12, [face, hi, lo]);
  px(ctx, x + 3, y + 1, 1, 10, lo); px(ctx, x + 12, y + 1, 1, 10, lo);
  px(ctx, x + 5, y + 4, 6, 4, '#efe6d2'); px(ctx, x + 6, y + 5, 4, 1, '#4a4238'); px(ctx, x + 6, y + 6, 2, 1, '#4a4238');
}

const LOADER = ['..YYYY..', '.YYYYYY.', '.HSSSS..', '..SSES..', '..SSSS..', '.OOOOO..', 'OOOWWOOP', 'SOOOOOSP', '.OOOOO.P', '.BBBBB..', '.LL.LL..', '.LL.LL..', '.BB.BB..'];
const LOADER_INK = { Y: '#f0a92c', H: '#3a2618', S: '#c98d62', E: '#1d140f', O: '#c4622c', W: '#f0e6cf', P: '#e8e2d2', B: '#241f1e', L: '#3f4552' };

export function paintHold(ctx, w, h, t) {
  const floor = h - 7;
  backdrop(ctx, 'hold', w, h, g => {
    // The far wall in panels, lit from the lamps down.
    for (let y = 0; y < floor; y++) for (let x = 0; x < w; x++) {
      const lamp = Math.abs(((x + 30) % 60) - 30) / 30;
      const lit = clamp(0.95 - lamp * 0.55 - y / floor * 0.5, 0, 1);
      dot(g, x, y, x % 30 === 0 ? '#1b1c22' : lit * 2 > bayer(x, y) + 1 ? '#5a5d68' : lit * 2 > bayer(x, y) ? '#444752' : '#33353e');
    }
    for (let x = 30; x < w; x += 60) { px(g, x - 6, 0, 13, 2, '#7a7d88'); px(g, x - 5, 2, 11, 1, '#fff0c4'); }
    px(g, 0, 6, w, 3, '#23242a'); px(g, 0, 6, w, 1, '#8d919d');
    px(g, 0, floor, w, 7, '#26262c'); px(g, 0, floor, w, 1, '#8b8e98');
    for (let x = 0; x < w; x += 12) px(g, x, floor + 4, 6, 1, '#b8791f');
  });

  // One crate every 12 seconds: in on the belt, up on the hook, across, down on the truck, and away.
  const T = 12, c = t % T, n = Math.floor(t / T);
  const beltEnd = Math.round(w * 0.36), truck = Math.round(w * 0.66), top = 10;
  const beltY = floor - 8, bedY = floor - 7;
  block(ctx, 0, beltY, beltEnd + 4, 4, ['#3c3e47', '#a0a4b0', '#1d1e23']);
  const roll = c < 2.6 ? Math.floor(c * 14) : 36;
  for (let x = 3; x < beltEnd; x += 6) { px(ctx, x, beltY + 1, 2, 2, (x / 6 + roll) & 1 ? '#c9ccd4' : '#6d707b'); px(ctx, x + 1, beltY + 4, 1, floor - beltY - 4, '#23242a'); }
  // Waiting stock, at the back wall between the belt and the truck.
  const stock = Math.round(w * 0.47); if (h > 46) { crate(ctx, stock, floor - 12, 1); if (w > 230) crate(ctx, stock + 18, floor - 12, 3); }

  const pickX = beltEnd - 15, dropX = truck + 6;
  const drive = c > 9.4 ? ease(c, 9.4, 11.6) * (w - truck + 40) : 0;
  const arrive = (1 - ease(c, 0.4, 2.4)) * -(w * 0.36 + 20) + pickX;
  const across = ease(c, 4.6, 7.0) - ease(c, 9.2, 11.6);
  const hookX = lerp(pickX, dropX, across);
  const down = Math.max(ease(c, 2.6, 3.6) - ease(c, 3.8, 4.6), ease(c, 7.0, 8.1) - ease(c, 8.4, 9.2));
  const held = c >= 3.7 && c < 8.25;
  const restY = c < 6 ? beltY - 12 : bedY - 12;
  const hookY = lerp(top, restY - 5, down);
  // The truck comes back empty while the next crate is on the belt.
  const back = c < 2.4 ? (1 - ease(c, 0.2, 2.4)) * (w - truck + 40) : 0;
  const tx = Math.round(truck + drive + back);
  if (c >= 8.25) crate(ctx, dropX + drive, bedY - 12, n);
  px(ctx, tx, bedY, 34, 3, '#c98a24'); px(ctx, tx, bedY, 34, 1, '#f5c76b');
  block(ctx, tx + 28, bedY - 11, 14, 14, ['#c98a24', '#f5c76b', '#7a4d10']); px(ctx, tx + 33, bedY - 8, 6, 5, '#2a3440'); px(ctx, tx + 33, bedY - 8, 6, 1, '#8fb1c2'); px(ctx, tx + 41, bedY - 1, 1, 2, '#fff0c4');
  for (const wx of [5, 30]) { px(ctx, tx + wx, bedY + 2, 6, 5, '#111013'); px(ctx, tx + wx + 2, bedY + 4, 2, 1, '#9397a3'); }
  if (!held && c < 8.25) crate(ctx, arrive, beltY - 12, n);
  if (held) crate(ctx, hookX, hookY + 5, n);
  // The crane over everything.
  const X = Math.round(hookX) + 8;
  block(ctx, X - 8, 5, 16, 5, ['#d08a1e', '#f5c76b', '#7a4d10']); px(ctx, X - 5, 10, 1, 1, '#1a1a1e');
  px(ctx, X - 4, 10, 1, hookY - 8, '#17171b'); px(ctx, X + 3, 10, 1, hookY - 8, '#17171b');
  block(ctx, X - 7, hookY + 1, 14, 3, ['#8b8e98', '#d5d8de', '#45474f']); px(ctx, X - 8, hookY + 2, 1, held ? 5 : 3, '#d5d8de'); px(ctx, X + 7, hookY + 2, 1, held ? 5 : 3, '#d5d8de');
  dot(ctx, X, 7, Math.floor(t * 3) & 1 ? '#fff0c4' : '#c4592c');
  // Whoever signs for it.
  sprite(ctx, LOADER, LOADER_INK, beltEnd + 9, floor - 13 + (c > 8.4 && c < 9.2 && Math.floor(t * 5) & 1 ? -1 : 0), true);
}

/* ---------------------------------------------------------------- the cabin */

const READER = ['...HHHH...', '..HHHHHH..', '..HHSSSS..', '..HSSSES..', '...SSSSS..', '...SSSS...', '..CCCCC...', '.CCCCCCC..', '.CCCCCSSS.', '.CCACCCCS.', '.CCCCC....', '.LLLLLLLL.', '.LLLLLLLL.', '......LLL.', '......LLL.', '......BBB.'];
const READER_INK = { H: '#4a3020', S: '#d09a6c', E: '#1d140f', C: '#a34d28', A: '#f0b84a', L: '#4b5263', B: '#1d1a1a' };

export function paintCabin(ctx, w, h, t) {
  const floor = h - 6;
  backdrop(ctx, 'cabin', w, h, g => {
    for (let y = 0; y < floor; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot((x - w * 0.70) / (w * 0.30), (y - floor * 0.45) / (floor * 0.9));
      dot(g, x, y, x % 26 === 0 ? '#2b2722' : 1.25 - d > bayer(x, y) ? '#6f5f4b' : '#4a433b');
    }
    px(g, 0, 0, w, 3, '#26231f'); px(g, 0, 3, w, 1, '#8b7c66');
    px(g, 0, floor, w, 6, '#2c2723'); px(g, 0, floor, w, 1, '#93826a');
    px(g, 0, floor - 3, w, 1, '#352f29');

    // The bunk, with its pillow and blanket.
    const bx = Math.round(w * 0.035), bw = Math.round(clamp(w * 0.19, 38, 62));
    px(g, bx, 9, bw, 2, '#8b7c66'); px(g, bx, 11, bw, 1, '#26231f'); px(g, bx + bw - 2, 9, 2, floor - 9, '#7a6d5a'); px(g, bx, 9, 2, floor - 9, '#7a6d5a');
    px(g, bx + 2, 12, bw - 4, floor - 24, '#322d28'); px(g, bx + 4, 14, 8, 6, '#c9b48a'); px(g, bx + 5, 15, 6, 4, '#5b7a87');
    block(g, bx + 2, floor - 12, bw - 4, 5, ['#d8cfbd', '#f3ecdc', '#9c927e']); block(g, bx + 4, floor - 15, 10, 4, ['#efe8d8', '#fffaf0', '#b6ab96']);
    block(g, bx + 16, floor - 13, bw - 19, 7, ['#9b4627', '#c96a40', '#5c2614']); px(g, bx + 20, floor - 13, 3, 7, '#d99a5c');
    block(g, bx, floor - 7, bw, 6, ['#7a6d5a', '#a89a80', '#453d33']); px(g, bx + bw / 2 - 4, floor - 4, 8, 1, '#26231f');
  });

  // The window: a world goes by, slowly.
  const ww = Math.round(clamp(w * 0.25, 46, 92)), wx = Math.round(w * (w > 230 ? 0.30 : 0.27)), wy = 7, wh = floor - 18;
  px(ctx, wx - 3, wy - 2, ww + 6, wh + 4, '#a0927a'); px(ctx, wx - 2, wy - 1, ww + 4, wh + 2, '#4b4338');
  ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
  px(ctx, wx, wy, ww, wh, '#0b0a0e');
  for (let i = 0; i < 26; i++) dot(ctx, wx + ((hash(i * 7 + 2) * ww - t * 0.8) % ww + ww) % ww, wy + Math.floor(hash(i * 11 + 4) * wh), i % 4 ? '#8a847c' : '#f3ecdc');
  const r = Math.round(wh * 0.85); drawWorld(ctx, WORLDS[3], Math.round(wx + ww + r - ((t * 1.6 + ww * 0.7) % (ww + r * 2))), wy + Math.round(wh * 0.85), r, t);
  ctx.restore();
  px(ctx, wx + Math.round(ww / 2), wy, 1, wh, '#8b7c66');
  px(ctx, wx - 4, wy + wh + 2, ww + 8, 2, '#c4b496');

  // The desk, its lamp, and the reader.
  const dx = Math.round(w * 0.64), dy = floor - 14, lampX = dx + 32;
  for (let y = dy - 10; y < dy; y++) for (let x = -13; x <= 13; x++) if (Math.abs(x) < (y - dy + 14) && 0.6 > bayer(lampX - 5 + x, y)) dot(ctx, lampX - 5 + x, y, '#c79a56');
  block(ctx, dx - 2, dy, 44, 3, ['#a07a4c', '#d9b07a', '#5b4227']); px(ctx, dx + 1, dy + 3, 2, 11, '#6d5234'); px(ctx, dx + 37, dy + 3, 2, 11, '#6d5234'); block(ctx, dx + 24, dy + 3, 13, 7, ['#8a683f', '#a8824f', '#5b4227']); px(ctx, dx + 29, dy + 6, 3, 1, '#e8d5b0');
  px(ctx, lampX + 4, dy - 1, 6, 1, '#2b2a2e'); pxLine(ctx, lampX + 7, dy - 2, lampX + 8, dy - 9, '#8f929c'); pxLine(ctx, lampX + 8, dy - 9, lampX, dy - 14, '#8f929c'); px(ctx, lampX - 8, dy - 14, 9, 2, '#d08a1e'); px(ctx, lampX - 9, dy - 12, 11, 1, '#fff0c4');
  // A mug, steaming.
  px(ctx, dx + 1, dy - 4, 4, 4, '#e6dfd3'); px(ctx, dx + 5, dy - 3, 1, 2, '#e6dfd3');
  for (let i = 0; i < 6; i++) { const u = (t * 0.55 + i / 6) % 1; if (1 - u > bayer(i * 3, Math.floor(u * 8))) dot(ctx, dx + 2.5 + Math.sin(u * 7 + i) * 1.3, dy - 5 - u * 8, '#cfc4b0'); }
  // The book: a page turns every five seconds.
  const p = (t % 5) / 0.6, bk = dx + 14;
  px(ctx, bk, dy - 2, 15, 2, '#8c3b1e'); px(ctx, bk + 1, dy - 3, 6, 2, '#f3ecdc'); px(ctx, bk + 8, dy - 3, 6, 2, '#f3ecdc');
  if (p < 1) pxLine(ctx, bk + 7, dy - 3, bk + 7 + Math.round(Math.cos(p * Math.PI) * 6), dy - 3 - Math.round(Math.sin(p * Math.PI) * 5), '#fffaf0');
  const nod = Math.sin(t * 0.8) > 0.6 ? 1 : 0;
  px(ctx, dx - 14, floor - 6, 11, 2, '#6b6e78'); px(ctx, dx - 15, floor - 17, 2, 13, '#6b6e78'); px(ctx, dx - 10, floor - 4, 2, 4, '#3a3b42'); px(ctx, dx - 13, floor - 1, 9, 1, '#3a3b42');
  sprite(ctx, READER.slice(6), READER_INK, dx - 13, floor - 15); sprite(ctx, READER.slice(0, 6), READER_INK, dx - 13, floor - 21 + nod);
  if (p < 1) px(ctx, dx - 4, floor - 14, 5 + Math.round(p * 5), 1, READER_INK.S);

  // The locker and the suit, where there is room for them.
  const lx = Math.round(w * 0.87);
  if (lx > dx + 48) {
    block(ctx, lx, 9, 28, floor - 9, ['#5c616d', '#9aa0ad', '#2f323a']); px(ctx, lx + 3, 12, 22, floor - 15, '#1d1e23');
    px(ctx, lx + 9, 14, 10, 8, '#e6dfd3'); px(ctx, lx + 10, 15, 8, 5, '#c98a24'); px(ctx, lx + 11, 16, 3, 1, '#fff0c4');
    px(ctx, lx + 7, 22, 14, 9, '#d8d0c0'); px(ctx, lx + 11, 24, 6, 4, '#8c4a30'); px(ctx, lx + 5, 23, 3, 9, '#b9b09f'); px(ctx, lx + 20, 23, 3, 9, '#b9b09f'); px(ctx, lx + 9, 31, 4, Math.max(1, floor - 35), '#c8bfae'); px(ctx, lx + 15, 31, 4, Math.max(1, floor - 35), '#c8bfae');
  }
}

/* ---------------------------------------------------------------- the titration */

const PINK = ['#6d4a5c', '#a84e78', '#e0609c', '#ff9cc8'];

function bottle(ctx, x, y, bw, bh, ink, hi) {
  px(ctx, x, y - bh, bw, bh, '#7d8791'); px(ctx, x + 1, y - Math.round(bh * 0.62), bw - 2, Math.round(bh * 0.62) - 1, ink); px(ctx, x + 1, y - Math.round(bh * 0.62), bw - 2, 1, hi);
  px(ctx, x + Math.floor(bw / 2) - 1, y - bh - 2, 3, 2, '#1d1c1f'); px(ctx, x + 1, y - bh + 1, 1, bh - 2, '#c3ccd2');
}

/** A straight glass with something in it. */
function glass(ctx, x, y, gw, gh, level, ink, hi, lo) {
  px(ctx, x, y - gh, 1, gh, '#b9c4ca'); px(ctx, x + gw - 1, y - gh, 1, gh, '#8e999f'); px(ctx, x, y - 1, gw, 1, '#b9c4ca'); px(ctx, x - 1, y - gh, gw + 2, 1, '#dfe7ea');
  px(ctx, x + 1, y - level, gw - 2, level - 1, ink); px(ctx, x + 1, y - level, gw - 2, 1, hi); px(ctx, x + gw - 3, y - level + 1, 2, level - 2, lo); px(ctx, x + 2, y - gh + 2, 1, gh - 5, '#eef4f5');
}

const INKS = [['#7b2a9a', '#b765d2', '#4a155f'], ['#c8324e', '#ec7084', '#7c1a2e'], ['#c8742a', '#eda45c', '#7d4212'], ['#dcb21c', '#f8dc6c', '#93730a'], ['#2f9a5c', '#6fce94', '#175c34'], ['#2f74cc', '#74aef0', '#173f7c']];

export function paintTitration(ctx, w, h, t) {
  const floor = h - 7, mid = Math.round(w * 0.5);
  backdrop(ctx, 'bench', w, h, g => {
    for (let y = 0; y < floor; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot((x - mid) / (w * 0.34), (y - h * 0.4) / h);
      dot(g, x, y, 1.15 - d > bayer(x, y) ? '#46505a' : '#30363f');
    }
    // Shelves of stock bottles behind.
    const shelf = Math.round(h * 0.42);
    px(g, 0, shelf, w, 2, '#6d5234'); px(g, 0, shelf, w, 1, '#a07a4c');
    for (let x = 5, i = 0; x < w - 10; i++) {
      const bw = 7 + Math.floor(hash(i * 5 + 3) * 4), bh = 9 + Math.floor(hash(i * 9 + 1) * 6), ink = INKS[Math.floor(hash(i * 3 + 8) * 6)];
      if (Math.abs(x + bw / 2 - mid) > 20) bottle(g, x, shelf, bw, Math.min(bh, shelf - 3), ink[2], ink[0]);
      x += bw + 4 + Math.floor(hash(i * 7) * 7);
    }
    px(g, 0, floor, w, 7, '#4a3a2a'); px(g, 0, floor, w, 1, '#c19a68'); px(g, 0, floor + 1, w, 1, '#7a5e3f');

    // Left: a beaker of copper sulfate and one of nickel. Right: a rack of tubes.
    const wide = w > 230, bl = Math.round(w * (wide ? 0.20 : 0.07)); glass(g, bl, floor, 22, 21, 13, ...INKS[5]); glass(g, bl + 30, floor, 16, 16, 8, ...INKS[4]); if (wide) glass(g, bl - 28, floor, 18, 24, 9, ...INKS[2]);
    const inks = wide ? INKS : INKS.slice(0, 4), rw = inks.length * 9 + 3, rk = Math.round(wide ? w * 0.68 : w - rw - 4);
    inks.forEach((ink, i) => { const x = rk + 3 + i * 9; glass(g, x, floor - 2, 6, 23, 9 + ((i * 7) % 5) * 2, ...ink); });
    for (const y of [floor - 16, floor - 4]) { px(g, rk, y, rw, 2, '#a07a4c'); px(g, rk, y, rw, 1, '#d9b07a'); }
    px(g, rk - 1, floor - 18, 3, 18, '#8a683f'); px(g, rk + rw - 1, floor - 18, 3, 18, '#8a683f');

    // The stirrer, the stand, and the burette.
    block(g, mid - 17, floor - 6, 34, 6, ['#2b2b30', '#6b6e78', '#141416']); px(g, mid - 14, floor - 7, 28, 1, '#e6e3da'); px(g, mid + 11, floor - 3, 2, 2, '#f5a63a'); px(g, mid - 13, floor - 4, 4, 3, '#a8abb4');
    px(g, mid + 24, 0, 2, floor, '#a8abb4'); px(g, mid + 17, floor - 2, 16, 2, '#1d1c1f'); px(g, mid + 2, 5, 23, 2, '#6b6e78');
  });
  const base = floor - 8, top = Math.max(8, base - 29);
  px(ctx, mid - 2, 0, 1, top - 3, '#dfe7ea'); px(ctx, mid + 2, 0, 1, top - 3, '#9aa5ab'); px(ctx, mid - 1, 0, 3, top - 3, '#b8cdd6'); px(ctx, mid - 4, top - 5, 9, 2, '#f0eee6'); px(ctx, mid - 1, top - 3, 3, 2, '#dfe7ea'); px(ctx, mid, top - 1, 1, 2, '#dfe7ea');

  // One drop every three seconds.
  const T = 3, c = t % T, hit = 1.05, age = (c - hit + T) % T, tip = top + 1;
  // The flask: neck, shoulders, and the liquid.
  const neck = Math.min(9, Math.round((base - top) * 0.3)), ly = base - Math.min(11, Math.round((base - top) * 0.42));
  const half = y => (y < top + neck ? 5 : y >= base - 1 ? 14 : Math.min(15, 5 + Math.round((y - top - neck + 1) * 10 / (base - top - neck - 2))));
  const turn = t * 6.5, fade = ease(age, 0, 0.12) * (1 - ease(age, 1.1, 2.6)), reach = 4 + 13 * (1 - Math.exp(-age / 0.6));
  for (let y = ly; y < base; y++) {
    const hw = half(y) - 1;
    for (let x = -hw; x <= hw; x++) {
      // The surface dips in the middle, where the bar stirs.
      if (y === ly && Math.abs(x) < 4) continue;
      const dy = (y - ly) * 1.15, d = Math.hypot(x, dy), arm = Math.sin(Math.atan2(dy - 5, x) * 2 + d * 0.75 - age * 7) * 0.5 + 0.5;
      const much = fade * clamp(1.35 - d / reach, 0, 1) * (0.45 + 0.75 * arm);
      const k = much * 4 + bayer(mid + x, y) - 0.5;
      dot(ctx, mid + x, y, k > 0.5 ? PINK[clamp(Math.floor(k), 0, 3)] : y === ly || (y === ly + 1 && Math.abs(x) < 4) ? '#cfe0e6' : x > hw - 3 ? '#647884' : '#8ba1ac');
    }
  }
  const bar = Math.round(Math.cos(turn) * 6); px(ctx, mid - Math.abs(bar), base - 2, Math.abs(bar) * 2 + 1, 2, '#ffffff');
  for (let y = top; y < base; y++) { const hw = half(y); dot(ctx, mid - hw, y, '#eef4f5'); dot(ctx, mid + hw, y, '#a5b1b8'); if (y > top + neck && y < base - 3 && y % 7) dot(ctx, mid - hw + 2, y, '#dfe9ec'); }
  px(ctx, mid - 14, base - 1, 29, 1, '#c9d4d9'); px(ctx, mid - 6, top, 13, 1, '#eef4f5');
  // The drop swells, falls, and rings the surface.
  if (c < 0.75) px(ctx, mid, tip, 1, c > 0.35 ? 2 : 1, '#eaf6fa');
  else if (c < hit) { const y = lerp(tip, ly - 2, win(c, 0.75, hit) ** 2); px(ctx, mid, y, 1, 3, '#ffffff'); px(ctx, mid - 1, y + 1, 3, 1, '#d6eaf2'); }
  if (age < 0.5) { const rr = Math.round(2 + age * 16); dot(ctx, mid - rr, ly, '#ffffff'); dot(ctx, mid + rr, ly, '#ffffff'); if (age < 0.2) { dot(ctx, mid - 2, ly - 2, '#ffd0e4'); dot(ctx, mid + 2, ly - 3, '#ffd0e4'); } }
}

/**
 * scenes.js — Code-based pixel-art animations for banners, CRT transmissions, and cinematics.
 *
 * Replaces all generated .mp4/.webm clips with crisp low-resolution pixel canvases drawn in the
 * SCOURED PLATE palette (obsidian/titanium plates, warm filament amber, desert ochre, steel).
 * Every painter takes `(ctx, w, h, t, opts)` where `ctx` is a 2D context with smoothing off,
 * `w × h` is the logical pixel buffer size, and `t` is elapsed seconds.
 */

const PAL = {
  void: '#08070a',
  plate0: '#0d0c0f',
  plate1: '#151419',
  plate2: '#1f1e24',
  plate3: '#2c2c34',
  plate4: '#42434d',
  steel: '#686b76',
  steelHi: '#9397a3',
  seam: '#060608',
  amberDim: '#6e4211',
  amberMid: '#b8721b',
  amber: '#e59b24',
  amberHi: '#f5c76b',
  gold: '#ffe4a3',
  rust: '#8c3b1e',
  rustHi: '#c4592c',
  sandDark: '#3b2416',
  sandMid: '#6b4226',
  sand: '#9c6438',
  sandHi: '#c78c54',
  skyDusk: '#1a1214',
  skyHaze: '#382218',
  skyGlow: '#6e3d21',
  starDim: '#5c5a63',
  starMid: '#9a9691',
  starHi: '#e6dfd3',
  earth: '#8f6b47',
  air: '#8a99a8',
  fire: '#d95b26',
  water: '#4f7a8c'
};

/** Deterministic pseudo-random in [0, 1). */
function hash(n) {
  let x = (n | 0) * 374761393;
  x = (x ^ (x >> 13)) * 1274126177;
  return ((x ^ (x >> 16)) >>> 0) / 4294967296;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function dot(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** Draw a pixel-stepped line using integer coordinates. */
function pxLine(ctx, x0, y0, x1, y1, color) {
  x0 = Math.round(x0); y0 = Math.round(y0);
  x1 = Math.round(x1); y1 = Math.round(y1);
  ctx.fillStyle = color;
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let steps = 0; steps < 600; steps++) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/** Draw a pixel circle outline or filled disc. */
function pxCircle(ctx, cx, cy, r, color, fill = false) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  ctx.fillStyle = color;
  if (r <= 0) { ctx.fillRect(cx, cy, 1, 1); return; }
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d2 = x * x + y * y;
      if (fill ? d2 <= r * r : (d2 <= r * r && d2 >= (r - 1) * (r - 1))) {
        ctx.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }
}

/** Draw a starfield drifting slowly. */
function drawStars(ctx, w, h, t, count, speedX = 1.5, speedY = 0, seed = 1, maxY = h) {
  for (let i = 0; i < count; i++) {
    const bx = hash(seed * 97 + i * 3) * w;
    const by = hash(seed * 131 + i * 3 + 1) * maxY;
    const depth = 0.35 + hash(seed * 173 + i * 3 + 2) * 0.9;
    const x = ((bx - t * speedX * depth) % w + w) % w;
    const y = ((by + t * speedY * depth) % maxY + maxY) % maxY;
    const twinkle = Math.sin(t * (1.8 + depth * 2) + i * 1.7);
    const col = depth > 1.0 && twinkle > 0.2 ? PAL.starHi
      : depth > 0.65 ? PAL.starMid
      : PAL.starDim;
    dot(ctx, x, y, col);
  }
}

/** Draw a dark steel cockpit canopy frame around the viewport. */
function drawCanopyFrame(ctx, w, h, consoleH) {
  // Top bulkhead beam
  px(ctx, 0, 0, w, 4, PAL.plate1);
  px(ctx, 0, 4, w, 1, PAL.plate3);
  // Side struts (angled)
  const strutW = Math.max(8, Math.round(w * 0.08));
  for (let y = 0; y < h - consoleH; y++) {
    const inset = Math.round((y / Math.max(1, h - consoleH)) * strutW);
    px(ctx, 0, y, strutW - inset + 3, 1, PAL.plate1);
    dot(ctx, strutW - inset + 3, y, PAL.plate3);
    px(ctx, w - (strutW - inset + 3), y, strutW - inset + 3, 1, PAL.plate1);
    dot(ctx, w - (strutW - inset + 4), y, PAL.plate3);
  }
  // Center divider mullion (subtle)
  const mid = Math.round(w * 0.5);
  px(ctx, mid - 1, 0, 2, 6, PAL.plate2);
  // Console deck at bottom
  const cy = h - consoleH;
  px(ctx, 0, cy, w, consoleH, PAL.plate1);
  px(ctx, 0, cy, w, 1, PAL.plate4);
  px(ctx, 0, cy + 1, w, 1, PAL.seam);
  // Rivets along console bezel
  for (let rx = 6; rx < w - 6; rx += 14) {
    dot(ctx, rx, cy + 2, PAL.plate3);
  }
}

/** Draw an Erebus relay pylon at (cx, baseY) with height `ph` and glow [0..1]. */
function drawPylon(ctx, cx, baseY, ph, glow = 0, t = 0) {
  cx = Math.round(cx);
  baseY = Math.round(baseY);
  ph = Math.max(8, Math.round(ph));
  const halfBase = Math.max(2, Math.round(ph * 0.18));
  const halfTop = Math.max(1, Math.round(ph * 0.07));
  const topY = baseY - ph;

  // Tapered steel tower silhouette
  for (let i = 0; i < ph; i++) {
    const f = i / ph;
    const hw = Math.max(1, Math.round(halfTop + (halfBase - halfTop) * f));
    const y = topY + i;
    px(ctx, cx - hw, y, hw * 2 + 1, 1, i % 4 === 0 ? PAL.plate3 : PAL.plate1);
    dot(ctx, cx - hw, y, PAL.plate2);
    if (glow > 0.1 && i % 2 === 0 && i > ph * 0.15 && i < ph * 0.85) {
      dot(ctx, cx, y, glow > 0.6 ? PAL.amberHi : PAL.amberMid);
    }
  }
  // Crossbar near top
  const barY = topY + Math.round(ph * 0.22);
  const barW = Math.max(3, Math.round(ph * 0.26));
  px(ctx, cx - barW, barY, barW * 2 + 1, 2, PAL.plate2);
  px(ctx, cx - barW, barY, barW * 2 + 1, 1, PAL.plate4);

  // Filament lamp head
  const lampR = Math.max(1, Math.round(ph * 0.09));
  const lampY = topY + Math.round(ph * 0.08);
  if (glow > 0.05) {
    const pulse = 0.85 + 0.15 * Math.sin(t * 5 + cx);
    const g = clamp(glow * pulse, 0, 1);
    if (g > 0.45) {
      pxCircle(ctx, cx, lampY, lampR + 2, PAL.amberDim, true);
    }
    pxCircle(ctx, cx, lampY, lampR + 1, g > 0.65 ? PAL.amber : PAL.amberMid, true);
    pxCircle(ctx, cx, lampY, Math.max(1, lampR - 1), g > 0.75 ? PAL.gold : PAL.amberHi, true);
  } else {
    pxCircle(ctx, cx, lampY, lampR, PAL.plate3, true);
  }
}

/** Draw layered Erebus dunes from horizonY down to h. */
function drawDunes(ctx, w, h, horizonY, scroll = 0) {
  // Back ridge
  for (let x = 0; x < w; x++) {
    const y1 = horizonY + Math.round(Math.sin((x + scroll * 0.2) * 0.04) * 4 + Math.cos((x + scroll * 0.2) * 0.09) * 2);
    px(ctx, x, y1, 1, h - y1, PAL.sandDark);
  }
  // Mid dune
  const midY = horizonY + Math.round((h - horizonY) * 0.28);
  for (let x = 0; x < w; x++) {
    const y2 = midY + Math.round(Math.sin((x + scroll * 0.5) * 0.055 + 1.4) * 5);
    px(ctx, x, y2, 1, h - y2, PAL.sandMid);
    dot(ctx, x, y2, PAL.sand);
  }
  // Foreground ridge
  const fgY = horizonY + Math.round((h - horizonY) * 0.62);
  for (let x = 0; x < w; x++) {
    const y3 = fgY + Math.round(Math.sin((x + scroll) * 0.045 + 3.1) * 4);
    px(ctx, x, y3, 1, h - y3, PAL.sandDark);
    dot(ctx, x, y3, PAL.sandMid);
  }
}

/** Draw wind-blown pixel dust streaks. */
function drawDust(ctx, w, h, t, count, yMin, yMax) {
  for (let i = 0; i < count; i++) {
    const speed = 28 + hash(i * 19 + 5) * 45;
    const len = 3 + Math.floor(hash(i * 23 + 7) * 8);
    const x = (((hash(i * 11) * (w + 20)) - t * speed) % (w + 20) + (w + 20)) % (w + 20) - 10;
    const y = yMin + hash(i * 17 + 3) * (yMax - yMin);
    px(ctx, x, y, len, 1, i % 3 === 0 ? PAL.sandHi : PAL.sand);
  }
}

/* ============================================================================
   1. CRT PORTRAIT — Quartermaster Vess (32×32)
   ============================================================================ */

const VESS_PORTRAIT = [
  '................................',
  '................................',
  '...........HHHHHHHHHH...........',
  '.........HHHHHHHHHHHHHH.........',
  '........HHHHHHHHHHHHHHHH........',
  '........HHHSSSSSSSSSSHHH........',
  '.......HHSSPPPPPPPPPPSSHH.......',
  '.......HHSSEEPSSSSEEPSSHH.......',
  '.......HHSSSSSSSSSSSSSSHH.......',
  '.......HHSSSSSSSSSSSSSSHH.......',
  '........HSSSMMMMMMMMSSSH........',
  '........HHSSSSSSSSSSSSHH........',
  '.........HHSSSMMMMSSSSHH........',
  '..........HSSSSSSSSSSSH.........',
  '...........SSSSSSSSSSS..........',
  '............SSSSSSSSS...........',
  '..........CC.SSSSSSS.CC.........',
  '........CCCC..SSSSS..CCCC.......',
  '.......CCCCCA.......ACCCCC......',
  '......CCCCCCAA.....AACCCCCC.....',
  '.....CCCCCCCCAAAAAAAACCCCCCC....',
  '.....CCCCCCCCCCCCCCCCCCCCCCC....',
  '....CCCCCCCCCCCCCCCCCCCCCCCCC...',
  '....CCCCCCC.CCCCCCCCC.CCCCCCC...',
  '....CCCCCCC.CCCCCCCCC.CCCCCCC...',
  '....CCCCCCC.CCCCCCCCC.CCCCCCC...',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................'
];

export function paintVessTransmission(ctx, w, h, t, opts = {}) {
  const speaking = opts.speaking !== false;
  px(ctx, 0, 0, w, h, '#0b0907');

  // Subtle amber CRT phosphor backdrop glow
  px(ctx, 3, 2, w - 6, h - 4, '#14100a');
  px(ctx, 6, 4, w - 12, h - 8, '#1b140b');

  // Scale portrait if w/h differs from 32x32
  const ox = Math.floor((w - 32) / 2);
  const oy = Math.floor((h - 32) / 2) + 2;

  const blink = (t % 4.3) > 4.15;
  const mouthOpen = speaking && (Math.floor(t * 7.5) % 3 !== 0);
  const headBob = speaking && (Math.floor(t * 3.2) % 4 === 0) ? 1 : 0;

  const map = {
    H: '#2b1f14',
    S: '#b57e3a',
    P: '#8f5d24',
    E: blink ? '#b57e3a' : '#24170c',
    M: '#6e4519',
    C: '#3a2b1c',
    A: '#e59b24'
  };

  for (let r = 0; r < VESS_PORTRAIT.length; r++) {
    const row = VESS_PORTRAIT[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      let col = map[ch];
      // Highlight eyes slightly when open
      if (ch === 'E' && !blink && (c === 12 || c === 19)) col = '#ffe09e';
      // Animated mouth on row 12
      if (r === 12 && c >= 14 && c <= 17) {
        col = mouthOpen ? '#24170c' : '#8c5a22';
      }
      const dy = r < 16 ? headBob : 0;
      dot(ctx, ox + c, oy + r + dy, col);
    }
  }

  // Headset boom mic on right cheek
  px(ctx, ox + 22, oy + 9 + headBob, 2, 3, '#686b76');
  px(ctx, ox + 19, oy + 12 + headBob, 4, 1, '#9397a3');
  dot(ctx, ox + 18, oy + 12 + headBob, speaking ? PAL.amberHi : PAL.amberDim);

  // Subtle CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  for (let y = 0; y < h; y += 2) {
    ctx.fillRect(0, y, w, 1);
  }

  // Rolling phosphor sync bar
  const barY = Math.floor((t * 14) % (h + 6)) - 3;
  ctx.fillStyle = 'rgba(245, 199, 107, 0.14)';
  ctx.fillRect(0, barY, w, 2);

  // Occasional static pixels
  const frame = Math.floor(t * 12);
  for (let i = 0; i < 4; i++) {
    if (hash(frame * 31 + i) > 0.65) {
      const sx = Math.floor(hash(frame * 17 + i * 5) * w);
      const sy = Math.floor(hash(frame * 29 + i * 7) * h);
      dot(ctx, sx, sy, 'rgba(245, 199, 107, 0.35)');
    }
  }

  // Bottom audio VU bar while speaking
  if (speaking) {
    for (let i = 0; i < 6; i++) {
      const lv = Math.floor(hash(frame * 13 + i) * 4);
      if (lv > 0) {
        px(ctx, 2 + i * 2, h - 2 - lv, 1, lv, lv > 2 ? PAL.amberHi : PAL.amberMid);
      }
    }
  }
}

/* ============================================================================
   2. BANNER LOOPS (180×56 logical pixels)
   ============================================================================ */

function paintCockpitLoop(ctx, w, h, t) {
  px(ctx, 0, 0, w, h, PAL.void);
  // Faint amber nebula band on horizon
  px(ctx, 0, h - 22, w, 6, '#140f0c');
  px(ctx, 0, h - 18, w, 3, '#1f150e');
  drawStars(ctx, w, h, t, 55, 2.2, 0.25, 11, h - 14);

  // Distant planet limb
  const pxX = Math.round(w * 0.72);
  const pxY = h - 12;
  pxCircle(ctx, pxX, pxY, 14, '#291a12', true);
  pxCircle(ctx, pxX - 2, pxY - 2, 13, '#4a2b19', false);

  // Canopy & console
  const conH = Math.max(12, Math.round(h * 0.28));
  drawCanopyFrame(ctx, w, h, conH);

  // Blinking console indicators
  const cy = h - conH + 4;
  for (let i = 0; i < 12; i++) {
    const lx = 14 + i * Math.floor((w - 28) / 12);
    const on = Math.sin(t * (1.5 + (i % 4) * 0.7) + i * 1.9) > -0.15;
    px(ctx, lx, cy, 4, 2, on ? (i % 3 === 0 ? PAL.amberHi : PAL.amber) : PAL.plate3);
    px(ctx, lx, cy + 4, 3, 2, PAL.plate2);
  }
  // Center radar/horizon line on console
  const mid = Math.round(w / 2);
  px(ctx, mid - 16, cy - 1, 32, 7, PAL.plate0);
  px(ctx, mid - 15, cy + 2, 30, 1, PAL.amberDim);
  const blip = mid - 14 + Math.floor(((t * 14) % 28));
  px(ctx, blip, cy + 1, 2, 3, PAL.amberHi);
}

function paintStarmapLoop(ctx, w, h, t) {
  px(ctx, 0, 0, w, h, PAL.plate0);
  // Subtle coordinate grid
  for (let x = 0; x < w; x += 16) px(ctx, x, 0, 1, h, '#14141a');
  for (let y = 0; y < h; y += 14) px(ctx, 0, y, w, 1, '#14141a');

  drawStars(ctx, w, h, t, 36, 0.4, 0, 29, h);

  const cx = Math.round(w * 0.5);
  const cy = Math.round(h * 0.52);

  // Concentric orbital rings (elliptical)
  const radii = [[22, 9], [44, 16], [68, 23]];
  for (let ri = 0; ri < radii.length; ri++) {
    const [rx, ry] = radii[ri];
    for (let a = 0; a < 48; a++) {
      if (a % 2 === 1) continue;
      const ang = (a / 48) * Math.PI * 2;
      dot(ctx, cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry, PAL.plate3);
    }
  }

  // Central star
  pxCircle(ctx, cx, cy, 3, PAL.amber, true);
  pxCircle(ctx, cx, cy, 1, PAL.gold, true);

  // Orbiting worlds
  const planets = [
    { rx: 22, ry: 9, speed: 0.45, phase: 0.4, r: 2, col: PAL.sandHi },
    { rx: 44, ry: 16, speed: 0.25, phase: 2.1, r: 3, col: PAL.steelHi },
    { rx: 68, ry: 23, speed: 0.16, phase: 4.5, r: 2, col: PAL.rustHi }
  ];
  for (const p of planets) {
    const ang = p.phase + t * p.speed;
    const x = cx + Math.cos(ang) * p.rx;
    const y = cy + Math.sin(ang) * p.ry;
    pxCircle(ctx, x, y, p.r, p.col, true);
    if (p === planets[0]) {
      // Amber target brackets on Erebus
      px(ctx, x - 5, y - 4, 2, 1, PAL.amberHi);
      px(ctx, x - 5, y - 4, 1, 2, PAL.amberHi);
      px(ctx, x + 4, y + 4, 2, 1, PAL.amberHi);
      px(ctx, x + 5, y + 3, 1, 2, PAL.amberHi);
    }
  }

  // Slow vertical scan bar
  const scanX = Math.floor((t * 18) % w);
  px(ctx, scanX, 0, 1, h, 'rgba(229, 155, 36, 0.22)');
}

function paintCommsLoop(ctx, w, h, t) {
  px(ctx, 0, 0, w, h, PAL.void);
  drawStars(ctx, w, h, t, 30, 0.5, 0, 41, h - 16);

  // Horizon deck / antenna ridge
  px(ctx, 0, h - 12, w, 12, PAL.plate1);
  px(ctx, 0, h - 12, w, 1, PAL.plate3);

  // Three comms masts with blinking beacons
  const masts = [Math.round(w * 0.2), Math.round(w * 0.5), Math.round(w * 0.8)];
  for (let i = 0; i < masts.length; i++) {
    const mx = masts[i];
    const mh = i === 1 ? 26 : 19;
    const topY = h - 12 - mh;
    px(ctx, mx - 1, topY, 2, mh, PAL.plate3);
    px(ctx, mx - 5, topY + 6, 11, 1, PAL.plate4);
    px(ctx, mx - 3, topY + 11, 7, 1, PAL.plate3);
    // Blinking beacon
    const lit = Math.sin(t * 3 + i * 2.1) > 0.1;
    px(ctx, mx - 1, topY - 2, 2, 2, lit ? PAL.amberHi : PAL.amberDim);
    // Expanding signal arc
    const ringR = Math.floor(((t * 12 + i * 7) % 16));
    if (ringR > 2 && ringR < 14) {
      for (let a = -5; a <= 5; a++) {
        const ang = -Math.PI / 2 + a * 0.18;
        dot(ctx, mx + Math.cos(ang) * ringR, topY - 1 + Math.sin(ang) * ringR, ringR < 8 ? PAL.amber : PAL.amberDim);
      }
    }
  }

  // Waveform readout strip along bottom
  const wy = h - 6;
  for (let x = 6; x < w - 6; x += 2) {
    const amp = Math.round(Math.sin(x * 0.18 - t * 6) * 2.5 + Math.cos(x * 0.07 + t * 3) * 1.5);
    px(ctx, x, wy + amp, 1, 2, Math.abs(amp) > 2 ? PAL.amberHi : PAL.amberMid);
  }
}

function paintAirlockLoop(ctx, w, h, t) {
  px(ctx, 0, 0, w, h, PAL.plate1);
  // Bulkhead vertical ribs
  for (let x = 8; x < w; x += 24) {
    px(ctx, x, 0, 3, h, PAL.plate2);
    px(ctx, x + 3, 0, 1, h, PAL.seam);
  }
  // Observation porthole window centered
  const winW = Math.round(w * 0.42);
  const winH = Math.round(h * 0.56);
  const wx = Math.round((w - winW) / 2);
  const wy = Math.round((h - winH) / 2);
  px(ctx, wx - 2, wy - 2, winW + 4, winH + 4, PAL.plate3);
  px(ctx, wx - 1, wy - 1, winW + 2, winH + 2, PAL.seam);
  px(ctx, wx, wy, winW, winH, PAL.void);

  // Stars visible inside porthole
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx, wy, winW, winH);
  ctx.clip();
  drawStars(ctx, winW, winH, t, 28, 3.0, 0.3, 53, winH);
  // Passing station hull glint
  const glintX = wx + Math.floor(((t * 10) % (winW + 20))) - 10;
  pxLine(ctx, glintX, wy, glintX - 8, wy + winH, 'rgba(255, 228, 163, 0.08)');
  ctx.restore();

  // Status lamps flanking the porthole
  const lampOn = Math.floor(t * 2) % 2 === 0;
  px(ctx, wx - 12, wy + 4, 4, 3, lampOn ? PAL.amberHi : PAL.amberMid);
  px(ctx, wx + winW + 8, wy + 4, 4, 3, PAL.amber);
  // Deck floor strip
  px(ctx, 0, h - 5, w, 5, PAL.plate0);
  px(ctx, 0, h - 5, w, 1, PAL.plate3);
}

function paintCargoLoop(ctx, w, h, t) {
  px(ctx, 0, 0, w, h, PAL.plate0);
  // Overhead steel trusses
  px(ctx, 0, 4, w, 3, PAL.plate2);
  for (let x = 0; x < w; x += 18) {
    px(ctx, x, 0, 2, 7, PAL.plate3);
  }
  // Overhead bay lamps
  for (let x = 22; x < w - 16; x += 44) {
    px(ctx, x, 7, 10, 2, PAL.amberHi);
    px(ctx, x - 4, 9, 18, 4, 'rgba(229, 155, 36, 0.12)');
  }

  // Moving gantry crane
  const craneX = 24 + Math.round(((Math.sin(t * 0.45) + 1) * 0.5) * (w - 58));
  px(ctx, craneX, 7, 12, 4, PAL.plate4);
  px(ctx, craneX + 5, 11, 2, 10, PAL.steel);
  px(ctx, craneX + 2, 21, 8, 3, PAL.amberMid);
  dot(ctx, craneX + 1, 8, Math.floor(t * 3) % 2 ? PAL.amberHi : PAL.amberDim);

  // Stacked riveted cargo crates on deck
  const deckY = h - 9;
  const crates = [
    [10, deckY - 14, 24, 14, PAL.plate2],
    [36, deckY - 18, 22, 18, PAL.plate3],
    [14, deckY - 24, 18, 10, PAL.plate3],
    [w - 64, deckY - 16, 26, 16, PAL.plate2],
    [w - 34, deckY - 22, 24, 22, PAL.plate3]
  ];
  for (const [cx, cy, cw, ch, col] of crates) {
    px(ctx, cx, cy, cw, ch, col);
    px(ctx, cx, cy, cw, 1, PAL.plate4);
    px(ctx, cx, cy + ch - 1, cw, 1, PAL.seam);
    px(ctx, cx + 2, cy + 3, 5, 2, PAL.amberDim);
  }

  // Deck plates with hazard stripes
  px(ctx, 0, deckY, w, 9, PAL.plate1);
  for (let x = 0; x < w; x += 10) {
    px(ctx, x, deckY + 1, 5, 2, PAL.amberDim);
  }
}

function paintCrucibleLoop(ctx, w, h, t) {
  px(ctx, 0, 0, w, h, PAL.plate0);
  // Furnace walls
  px(ctx, 0, 0, Math.round(w * 0.18), h, PAL.plate1);
  px(ctx, Math.round(w * 0.82), 0, Math.round(w * 0.18), h, PAL.plate1);
  // Molten crucible glow
  const bathY = h - 14;
  px(ctx, 0, bathY, w, 14, PAL.rust);
  px(ctx, 0, bathY, w, 4, PAL.amber);
  for (let x = 0; x < w; x += 3) {
    const wave = Math.round(Math.sin(x * 0.15 + t * 4) * 1.5);
    px(ctx, x, bathY + wave, 3, 2, PAL.amberHi);
  }
  // Rising pixel embers
  for (let i = 0; i < 24; i++) {
    const ex = 20 + hash(i * 13) * (w - 40);
    const ey = bathY - ((t * (12 + hash(i * 7) * 18) + hash(i * 19) * bathY) % bathY);
    const drift = Math.sin(t * 3 + i) * 3;
    dot(ctx, ex + drift, ey, ey > bathY * 0.5 ? PAL.amberHi : PAL.rustHi);
  }
}

function paintGuildBanner(ctx, w, h, t, accent) {
  px(ctx, 0, 0, w, h, PAL.plate0);
  drawStars(ctx, w, h, t, 24, 1.0, 0, 77, h);
  for (let x = 0; x < w; x += 12) {
    const barH = 6 + Math.round((Math.sin(x * 0.08 + t * 2) + 1) * 5);
    px(ctx, x, h - barH, 8, barH, PAL.plate2);
    px(ctx, x, h - barH, 8, 1, accent);
  }
}

/* ============================================================================
   3. FULL-SCREEN CINEMATICS (240×135 logical pixels — exact 16:9)
   ============================================================================ */

function paintColdOpen(ctx, w, h, t) {
  // 0–3s: cockpit dark, relays click on one by one; 3–8s: viewport wakes, amber signal pulses
  px(ctx, 0, 0, w, h, PAL.void);
  const wake = clamp((t - 1.2) / 3.0, 0, 1);

  // Stars fade in as canopy clears
  drawStars(ctx, w, h, t, Math.floor(20 + wake * 65), 1.4, 0.15, 101, h - 38);

  // Distant weak amber beacon in deep space
  const bx = Math.round(w * 0.62);
  const by = Math.round(h * 0.34);
  if (t > 2.2) {
    const pulse = Math.sin(t * 4.5) * 0.5 + 0.5;
    pxCircle(ctx, bx, by, 1, PAL.gold, true);
    if (pulse > 0.35) {
      pxCircle(ctx, bx, by, Math.round(3 + pulse * 5), PAL.amberDim, false);
    }
    if (pulse > 0.65) {
      pxCircle(ctx, bx, by, 2, PAL.amber, false);
    }
  }

  // Canopy & instrument console
  drawCanopyFrame(ctx, w, h, 38);
  const cy = h - 34;

  // 10 relays click on sequentially across 0.4s..3.4s
  for (let i = 0; i < 10; i++) {
    const on = t > 0.4 + i * 0.28;
    const rx = 20 + i * 20;
    px(ctx, rx, cy + 4, 12, 6, PAL.plate0);
    px(ctx, rx + 2, cy + 6, 8, 2, on ? (i % 3 === 0 ? PAL.amberHi : PAL.amber) : PAL.plate2);
    px(ctx, rx + 2, cy + 14, 8, 3, on ? PAL.amberDim : PAL.plate2);
  }

  // Center CRT waveform display
  const mx = Math.round(w / 2) - 30;
  px(ctx, mx, cy + 18, 60, 14, PAL.plate0);
  px(ctx, mx, cy + 18, 60, 1, PAL.plate3);
  if (t > 2.5) {
    for (let x = 2; x < 58; x += 2) {
      const a = Math.round(Math.sin(x * 0.25 - t * 8) * 3 * wake);
      px(ctx, mx + x, cy + 25 + a, 1, 2, PAL.amberHi);
    }
  }
}

function paintLaunch(ctx, w, h, t) {
  // 0–3.5s: throttle pushes forward, engines roar; 3.5–8s: stars streak past into orbit
  const accel = clamp((t - 1.5) / 4.5, 0, 1);
  const shakeX = accel > 0.1 ? Math.round(Math.sin(t * 48) * accel * 1.5) : 0;
  const shakeY = accel > 0.1 ? Math.round(Math.cos(t * 53) * accel * 1.2) : 0;

  px(ctx, 0, 0, w, h, PAL.void);

  // Expanding star streaks from center vanishing point
  const vx = Math.round(w * 0.5);
  const vy = Math.round(h * 0.36);
  for (let i = 0; i < 70; i++) {
    const ang = hash(i * 17 + 3) * Math.PI * 2;
    const baseDist = 6 + ((hash(i * 29 + 7) * 140 + t * (12 + accel * 95)) % 145);
    const streak = 1 + Math.round(accel * 14 * (baseDist / 120));
    const x0 = vx + Math.cos(ang) * baseDist;
    const y0 = vy + Math.sin(ang) * baseDist * 0.72;
    const x1 = vx + Math.cos(ang) * (baseDist + streak);
    const y1 = vy + Math.sin(ang) * (baseDist + streak) * 0.72;
    const col = baseDist > 85 ? PAL.starHi : baseDist > 40 ? PAL.starMid : PAL.starDim;
    pxLine(ctx, x0, y0, x1, y1, col);
  }

  // Warm engine glow rising along canopy edges
  if (accel > 0.05) {
    const glowH = Math.round(accel * 14);
    px(ctx, 0, h - 38 - glowH, w, glowH, 'rgba(229, 155, 36, 0.14)');
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawCanopyFrame(ctx, w, h, 38);

  // Throttle lever pair sliding up
  const leverY = h - 12 - Math.round(clamp(t / 3.2, 0, 1) * 18);
  const lx = Math.round(w * 0.5) - 18;
  px(ctx, lx - 4, h - 32, 36, 26, PAL.plate0);
  px(ctx, lx + 4, h - 30, 2, 22, PAL.plate3);
  px(ctx, lx + 22, h - 30, 2, 22, PAL.plate3);
  px(ctx, lx, leverY, 10, 5, PAL.steelHi);
  px(ctx, lx + 18, leverY, 10, 5, PAL.steelHi);
  px(ctx, lx + 2, leverY + 1, 6, 2, PAL.amberHi);
  px(ctx, lx + 20, leverY + 1, 6, 2, PAL.amberHi);

  // Thrust gauges flanking throttle
  const barFill = Math.round(clamp((t - 0.5) / 3.5, 0, 1) * 20);
  for (const gx of [36, w - 52]) {
    px(ctx, gx, h - 30, 16, 22, PAL.plate0);
    px(ctx, gx + 2, h - 10 - barFill, 12, barFill, barFill > 14 ? PAL.amberHi : PAL.amber);
  }
  ctx.restore();
}

function paintErebusDescent(ctx, w, h, t) {
  // 0–9s: atmospheric entry with orange/rust plasma friction; 9–19s: breaks through dust haze onto desert dunes & pylons
  if (t < 9.5) {
    const heat = Math.sin(clamp(t / 9.5, 0, 1) * Math.PI);
    px(ctx, 0, 0, w, h, PAL.skyDusk);
    // Atmospheric bands
    px(ctx, 0, 0, w, Math.round(h * 0.4), '#140c0d');
    px(ctx, 0, Math.round(h * 0.6), w, Math.round(h * 0.4), '#2e160d');

    // Plasma friction streaks rushing upward past viewport
    for (let i = 0; i < 48; i++) {
      const x = Math.floor(hash(i * 19) * w);
      const speed = 70 + hash(i * 23) * 85;
      const y = h - (((t * speed + hash(i * 31) * h) % (h + 20)) - 10);
      const len = 8 + Math.floor(heat * 18);
      px(ctx, x, y, 2, len, i % 3 === 0 ? PAL.amberHi : PAL.rustHi);
    }

    // Heat-shield glow on lower canopy
    px(ctx, 0, h - 52, w, 18, `rgba(217, 91, 38, ${(0.25 + heat * 0.35).toFixed(2)})`);

    const shake = Math.round(Math.sin(t * 55) * heat * 1.5);
    ctx.save();
    ctx.translate(shake, Math.round(Math.cos(t * 43) * heat));
    drawCanopyFrame(ctx, w, h, 34);
    // Altitude readout bar dropping
    const alt = Math.round((1 - t / 9.5) * 44);
    px(ctx, Math.round(w / 2) - 24, h - 22, 48, 8, PAL.plate0);
    px(ctx, Math.round(w / 2) - 22, h - 20, alt, 4, PAL.amberHi);
    ctx.restore();
  } else {
    // Breaking through haze onto Erebus desert & distant pylons
    const dt = t - 9.5;
    px(ctx, 0, 0, w, h, PAL.skyHaze);
    px(ctx, 0, 0, w, Math.round(h * 0.25), PAL.skyDusk);
    px(ctx, 0, Math.round(h * 0.44), w, 18, PAL.skyGlow);

    // Pale amber sun in desert haze
    pxCircle(ctx, Math.round(w * 0.76), 34, 10, PAL.amberMid, true);
    pxCircle(ctx, Math.round(w * 0.76), 34, 7, PAL.amberHi, true);

    const horizonY = 64;
    drawDunes(ctx, w, h, horizonY, dt * 6);

    // Line of silhouette relay pylons across the dune line
    const spots = [
      [0.18, 72, 14], [0.34, 75, 18], [0.52, 82, 26], [0.71, 78, 20], [0.87, 73, 15]
    ];
    for (const [fx, by, ph] of spots) {
      drawPylon(ctx, w * fx - dt * 1.4, by, ph, 0, t);
    }

    drawDust(ctx, w, h, t, 28, horizonY - 8, h - 6);
  }
}

function paintGardensReveal(ctx, w, h, t) {
  px(ctx, 0, 0, w, h, PAL.skyHaze);
  px(ctx, 0, 0, w, 26, PAL.skyDusk);
  px(ctx, 0, 48, w, 20, PAL.skyGlow);

  const pan = t * 5;
  drawDunes(ctx, w, h, 62, pan);

  // Field of dark pylons receding into the dust
  for (let i = 0; i < 9; i++) {
    const x = 18 + i * 26 - pan * 0.3;
    const row = i % 2;
    const by = row === 0 ? 80 : 96;
    const ph = row === 0 ? 18 : 30;
    const glow = i === 4 ? clamp((t - 3.5) / 3, 0, 0.7) : 0;
    drawPylon(ctx, x, by, ph, glow, t);
  }
  drawDust(ctx, w, h, t, 34, 48, h - 4);
}

function paintPylonWake(ctx, w, h, t) {
  // Close-up of a single pylon warming from dull red to bright amber, sending sand ripples
  px(ctx, 0, 0, w, h, PAL.skyDusk);
  px(ctx, 0, 46, w, 26, PAL.skyHaze);
  drawDunes(ctx, w, h, 72, 0);

  const warm = clamp((t - 1.2) / 3.8, 0, 1);
  const cx = Math.round(w * 0.5);

  // Ambient glow behind pylon as it ignites
  if (warm > 0.2) {
    const r = Math.round(16 + warm * 32);
    pxCircle(ctx, cx, 42, r, 'rgba(229, 155, 36, 0.14)', true);
  }

  // Tall close-up pylon
  drawPylon(ctx, cx, 118, 86, warm, t);

  // Expanding harmonic pulse ring across the sand once awake
  if (t > 3.8) {
    const rp = ((t - 3.8) * 36) % 110;
    const rx = Math.round(14 + rp);
    const ry = Math.round(4 + rp * 0.22);
    for (let a = 0; a < 48; a++) {
      const ang = (a / 48) * Math.PI * 2;
      dot(ctx, cx + Math.cos(ang) * rx, 114 + Math.sin(ang) * ry, rp < 60 ? PAL.amberHi : PAL.amberMid);
    }
  }

  drawDust(ctx, w, h, t, 20, 62, h - 6);
}

function paintGardensRestored(ctx, w, h, t) {
  // Wide desert panorama; pylons ignite ring-by-ring from foreground to horizon
  const bright = clamp(t / 10, 0, 1);
  px(ctx, 0, 0, w, h, PAL.skyDusk);
  px(ctx, 0, 28, w, 34, PAL.skyHaze);
  px(ctx, 0, 54, w, 16, bright > 0.4 ? PAL.skyGlow : PAL.skyHaze);
  drawStars(ctx, w, h, t, 28, 0.3, 0, 211, 44);

  drawDunes(ctx, w, h, 64, 0);

  // 11 pylons arranged in 3 depth rings
  const field = [
    // Back ring (ignites last)
    [34, 72, 13, 6.2], [78, 70, 13, 6.8], [122, 71, 14, 7.4], [168, 70, 13, 8.0], [208, 72, 13, 8.6],
    // Mid ring
    [52, 88, 22, 3.2], [118, 86, 24, 4.0], [186, 88, 22, 4.8],
    // Front ring (ignites first)
    [38, 114, 34, 0.6], [120, 118, 38, 1.4], [202, 114, 34, 2.2]
  ];

  // Harmonic energy arcs between lit front/mid pylons
  if (t > 5.0) {
    const arcPulse = Math.sin(t * 6) > -0.3 ? PAL.amber : PAL.amberDim;
    pxLine(ctx, 38, 84, 120, 84, arcPulse);
    pxLine(ctx, 120, 84, 202, 84, arcPulse);
    pxLine(ctx, 52, 68, 118, 65, PAL.amberDim);
    pxLine(ctx, 118, 65, 186, 68, PAL.amberDim);
  }

  for (const [x, by, ph, igniteAt] of field) {
    const glow = clamp((t - igniteAt) / 1.4, 0, 1);
    drawPylon(ctx, x, by, ph, glow, t);
  }

  drawDust(ctx, w, h, t, 18, 60, h - 8);
}

function paintItemAward(ctx, w, h, t) {
  // Riveted quartermaster crate on deck; clamps snap open and amber light vents out
  px(ctx, 0, 0, w, h, PAL.plate0);
  // Cargo bay deck
  px(ctx, 0, 92, w, h - 92, PAL.plate1);
  px(ctx, 0, 92, w, 1, PAL.plate3);
  for (let x = 0; x < w; x += 24) {
    px(ctx, x, 93, 1, h - 93, PAL.plate2);
  }

  const open = clamp((t - 1.6) / 2.2, 0, 1);
  const cx = Math.round(w * 0.5);
  const crateW = 84;
  const crateH = 44;
  const left = cx - Math.round(crateW / 2);
  const top = 62;
  const lidLift = Math.round(open * 12);

  // Venting amber light rays from inside the crate
  if (open > 0.05) {
    for (let i = -3; i <= 3; i++) {
      const rx = cx + i * 11;
      const spread = i * 18;
      pxLine(ctx, rx, top + 2, rx + spread, Math.max(8, top - 42), open > 0.5 ? PAL.amber : PAL.amberDim);
    }
    px(ctx, left + 4, top - lidLift + 4, crateW - 8, lidLift + 4, PAL.amberHi);
    px(ctx, left + 10, top - lidLift + 6, crateW - 20, Math.max(2, lidLift), PAL.gold);
  }

  // Crate body
  px(ctx, left, top + 6, crateW, crateH - 6, PAL.plate2);
  px(ctx, left, top + 6, crateW, 2, PAL.plate4);
  px(ctx, left, top + crateH - 2, crateW, 2, PAL.seam);
  px(ctx, left, top + 6, 3, crateH - 6, PAL.plate3);
  px(ctx, left + crateW - 3, top + 6, 3, crateH - 6, PAL.plate3);
  // Stencil emblem on front
  px(ctx, cx - 10, top + 18, 20, 12, PAL.plate1);
  px(ctx, cx - 8, top + 20, 16, 2, PAL.amberMid);
  px(ctx, cx - 8, top + 25, 10, 2, PAL.plate4);

  // Crate lid lifting
  px(ctx, left - 2, top - lidLift, crateW + 4, 8, PAL.plate3);
  px(ctx, left - 2, top - lidLift, crateW + 4, 2, PAL.steel);
  // Clamps snapping outward
  const clampShift = Math.round(open * 5);
  px(ctx, left + 8 - clampShift, top + 2 - lidLift, 6, 6, PAL.amber);
  px(ctx, left + crateW - 14 + clampShift, top + 2 - lidLift, 6, 6, PAL.amber);

  // Rising warm dust motes
  if (open > 0.15) {
    for (let i = 0; i < 16; i++) {
      const mx = left + 8 + hash(i * 17) * (crateW - 16);
      const my = top - ((t * (10 + hash(i * 23) * 14) + hash(i * 13) * 48) % 52);
      dot(ctx, mx, my, i % 2 === 0 ? PAL.gold : PAL.amberHi);
    }
  }
}

/* ============================================================================
   SCENE REGISTRY
   ============================================================================ */

export const PIXEL_SCENES = {
  // CRT portrait
  vess_transmission: { width: 32, height: 32, fps: 12, paint: paintVessTransmission },

  // Banner loops
  cockpit_loop: { width: 180, height: 56, fps: 16, paint: paintCockpitLoop },
  starmap_loop: { width: 180, height: 56, fps: 16, paint: paintStarmapLoop },
  comms_loop: { width: 180, height: 56, fps: 16, paint: paintCommsLoop },
  airlock_loop: { width: 180, height: 56, fps: 16, paint: paintAirlockLoop },
  quarters_loop: { width: 180, height: 56, fps: 16, paint: paintAirlockLoop },
  cargo_loop: { width: 180, height: 56, fps: 16, paint: paintCargoLoop },
  crucible_loop: { width: 180, height: 56, fps: 16, paint: paintCrucibleLoop },
  guild_mining: { width: 180, height: 56, fps: 14, paint: (c, w, h, t) => paintGuildBanner(c, w, h, t, PAL.earth) },
  guild_air: { width: 180, height: 56, fps: 14, paint: (c, w, h, t) => paintGuildBanner(c, w, h, t, PAL.air) },
  guild_fire: { width: 180, height: 56, fps: 14, paint: (c, w, h, t) => paintGuildBanner(c, w, h, t, PAL.fire) },
  guild_water: { width: 180, height: 56, fps: 14, paint: (c, w, h, t) => paintGuildBanner(c, w, h, t, PAL.water) },

  // Full-screen cinematics (16:9)
  cold_open: { width: 240, height: 135, fps: 20, duration: 8, paint: paintColdOpen },
  launch: { width: 240, height: 135, fps: 24, duration: 8, paint: paintLaunch },
  erebus_descent: { width: 240, height: 135, fps: 24, duration: 19, paint: paintErebusDescent },
  gardens_reveal: { width: 240, height: 135, fps: 20, duration: 8, paint: paintGardensReveal },
  pylon_wake: { width: 240, height: 135, fps: 20, duration: 8, paint: paintPylonWake },
  gardens_restored: { width: 240, height: 135, fps: 20, duration: 18, paint: paintGardensRestored },
  item_award: { width: 240, height: 135, fps: 20, duration: 8, paint: paintItemAward }
};

/** Resolve a scene id (accepts bare id or legacy `/video/<id>.webm` path). */
export function resolvePixelSceneId(raw) {
  if (!raw) return null;
  const clean = String(raw).replace(/^.*\//, '').replace(/\.[^.]+$/, '');
  return PIXEL_SCENES[clean] ? clean : null;
}

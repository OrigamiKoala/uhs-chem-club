/**
 * cutscene/intro.js — the campaign's opening cutscene, over Vess's four opening lines (`CAMPAIGN_STORY`).
 *   1. The Avalon crosses the dark; then Vess, a silhouette in the comms bay window.
 *   2. Three things that have been turning up on the rim: metal in the salt, a tank that stays hot in the frost, a foundry
 *      that ships more iron than it took in ore. A hooded figure of the Fifth stands over them.
 *   3. A Fifth Guild engineer welds outpost machinery into a towering automated guardian; it stands up to block the hidden
 *      rig while a survey hand scans its chemical seams.
 *   4. The rim on the star map, and the Avalon's route lighting the worlds one by one.
 */

import {
  C, W, H, TAU, win, span, lerp, clamp01, alpha, rng, sky, stars, nebula, ridge, hauler, vessWindow, frame, block,
  heatLines, person, fifthMark, brackets, scan, shake, held, setLight, keyLight, mix, ground, moon, texture
} from './kit.js';
import { light, cone, pool, halo, snow } from './shot.js';
import { heap, tank, stack, lattice, truss, building, crate, cylGrad, weather, tone, lampGlow, pipe, footShadow, smoke } from './props.js';

const B1 = 6.4;
const B2 = 7.6;
const B3 = 8.0;
const B4 = 6.4;

function space(ctx, T, clock) {
  sky(ctx, [[0, '#040408'], [0.6, '#0a0a10'], [1, '#14110e']]);
  nebula(ctx, 9, '130, 104, 120', 0.09, T * 12);
  stars(ctx, 5, 260, clock, H, T * 30);
}

function panel(ctx, x, y, pw, ph, a, draw) {
  if (a <= 0.01) return;
  alpha(ctx, a, () => {
    ctx.save();
    ctx.translate(x, y + (1 - a) * 30);
    ctx.fillStyle = '#100e0c';
    ctx.fillRect(0, 0, pw, ph);
    ctx.beginPath();
    ctx.rect(0, 0, pw, ph);
    ctx.clip();
    draw(pw, ph);
    ctx.restore();
    ctx.strokeStyle = C.rim;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y + (1 - a) * 30, pw, ph);
  });
}

/** Metal in the salt: a heap of white salt in a pan at dusk, and a dark nugget of metal half-buried in it, glinting. */
function saltPanel(ctx, pw, ph, clock) {
  setLight({ x: pw * 0.85, y: ph * 0.35, color: '236, 200, 150', power: 0.7 });
  sky(ctx, [[0, '#1a1614'], [0.6, '#4a3a2e'], [1, '#8a6a4a']], ph * 0.7);
  ridge(ctx, { y: ph * 0.66, amp: 16, seed: 3101, color: '#2a2420', top: '#5a4a3a', rim: 0.6, bottom: ph * 0.72 });
  ground(ctx, ph * 0.7, '#cfc8b8', '#8a8274', 'rgba(236, 200, 150, 0.3)', 0, 3103);
  heap(ctx, pw * 0.5, ph * 0.86, pw * 0.8, ph * 0.3, { base: '#e6e0d2', grain: 'grit', seed: 31, lumps: 14, lumpColors: ['#f4f0e6', '#a69e90', '#d6cebd'] });
  // The nugget: dark, metallic, a bright point of light on its edge.
  block(ctx, pw * 0.52, ph * 0.66, 22, '#8a8274', '#1e1c1a', '#3a3632', 3105);
  const gl = 0.5 + 0.4 * Math.sin(clock * 2);
  light(ctx, () => lampGlow(ctx, pw * 0.52 + 6, ph * 0.66 - 22, 12, '255, 250, 240', 0.5 * gl));
  ctx.fillStyle = `rgba(255, 250, 240, ${gl})`;
  ctx.fillRect(pw * 0.52 + 2, ph * 0.66 - 23, 8, 1.6);
}

/** A tank that stays hot in the frost: snow falling and lying all round, none on the tank, the air above it wavering. */
function tankPanel(ctx, pw, ph, clock) {
  setLight({ x: pw * 0.2, y: ph * 0.2, color: '200, 210, 220', power: 0.45 });
  sky(ctx, [[0, '#14181e'], [1, '#3a3e44']], ph);
  ridge(ctx, { y: ph * 0.62, amp: 22, seed: 4101, color: '#2a2e34', top: '#5a5e64', rim: 0.4, snow: 0.8, bottom: ph * 0.76 });
  ground(ctx, ph * 0.75, '#b4bcc2', '#6a7278', 'rgba(220, 226, 230, 0.4)', 0, 4103);
  tank(ctx, pw / 2, ph * 0.78, 64, ph * 0.42, { base: '#6a5a48', hoops: 3, seed: 41, ladder: true });
  // A ring of bare wet ground round its foot where the snow has melted.
  ctx.fillStyle = 'rgba(40, 36, 32, 0.6)';
  ctx.beginPath(); ctx.ellipse(pw / 2, ph * 0.78 + 3, 60, 6, 0, 0, TAU); ctx.fill();
  heatLines(ctx, pw / 2, ph * 0.33, 60, 70, clock, 0.45);
  // Falling snow, melting to nothing in the warm air over the tank.
  const r = rng(41);
  for (let i = 0; i < 90; i++) {
    const x = r() * pw;
    const y = ((r() * ph + clock * (20 + r() * 20)) % ph);
    const near = Math.abs(x - pw / 2) < 50 && y > ph * 0.2;
    if (near) continue;
    ctx.fillStyle = `rgba(236, 240, 244, ${0.5 + r() * 0.4})`;
    ctx.beginPath(); ctx.arc(x + Math.sin(clock + i) * 4, y, 1 + r() * 1.2, 0, TAU); ctx.fill();
  }
}

/**
 * A foundry that ships more iron than it took in ore: the yard at night, the ore heap under its weigh board (40 t) and
 * the iron stack under its board (50 t, in red).
 */
function foundryPanel(ctx, pw, ph) {
  setLight({ x: pw * 0.5, y: ph * 0.6, color: '236, 150, 80', power: 0.7 });
  ctx.fillStyle = '#0e0c0a';
  ctx.fillRect(0, 0, pw, ph);
  building(ctx, -20, ph * 0.78, pw + 40, ph * 0.7, { base: '#2a221c', roof: 'flat', windows: [2, 7], lit: 0.4, seed: 5101, depth: 0, fittings: false, wear: 1, litColor: '236, 150, 80' });
  ground(ctx, ph * 0.78, '#2a2018', '#0c0908', 'rgba(236, 150, 80, 0.2)', 0, 5103);
  const board = (x, label, color) => {
    ctx.fillStyle = '#0c0b09';
    ctx.fillRect(x - 46, ph * 0.22, 92, 50);
    ctx.strokeStyle = '#4a443c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 46, ph * 0.22, 92, 50);
    ctx.fillStyle = '#26221e';
    ctx.fillRect(x - 2, ph * 0.22 + 50, 4, 26);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px Quantico, monospace';
    ctx.fillStyle = color;
    ctx.fillText(label, x, ph * 0.22 + 26);
  };
  board(pw * 0.27, '40 t', C.amber);
  board(pw * 0.73, '50 t', C.danger);
  heap(ctx, pw * 0.27, ph * 0.9, pw * 0.38, ph * 0.2, { base: '#4a3a2c', grain: 'rock', seed: 51, lumps: 10, lumpColors: ['#6a5644', '#2a2018', '#4a3a2c'] });
  for (let i = 0; i < 12; i++) {
    const row = Math.floor(i / 4);
    const x = pw * 0.6 + (i % 4) * 26 + (row % 2) * 13 - 6;
    const y = ph * 0.9 - row * 10;
    ctx.fillStyle = '#4c4844';
    ctx.fillRect(x - 11, y - 8, 22, 8);
    ctx.fillStyle = mix('#8a857c', keyLight().color, 0.3);
    ctx.fillRect(x - 10, y - 11, 22, 3);
  }
}

const PLANETS = ['#a08a74', '#8a8e94', '#9a6a4a', '#b8afa0', '#7a8a6a', '#a07a5a', '#8a8274', '#6a7078', '#9a8270'];

const RIM = [[200, 470], [300, 390], [410, 330], [530, 290], [650, 275], [770, 285], [880, 320], [980, 370], [1070, 440]];

function starMap(ctx, T, clock) {
  space(ctx, 0, clock);
  ctx.strokeStyle = 'rgba(107, 98, 90, 0.4)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  RIM.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
  const p = span(T, 0.6, B4 - 1.2) * (RIM.length - 1);
  // The lit route so far.
  ctx.strokeStyle = C.amber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(RIM[0][0], RIM[0][1]);
  const k = Math.floor(p);
  for (let i = 1; i <= k; i++) ctx.lineTo(RIM[i][0], RIM[i][1]);
  const head = k < RIM.length - 1 ? [lerp(RIM[k][0], RIM[k + 1][0], p - k), lerp(RIM[k][1], RIM[k + 1][1], p - k)] : RIM[RIM.length - 1];
  ctx.lineTo(head[0], head[1]);
  ctx.stroke();
  // Each world a small sphere, lit from the rim's star off the top of the frame; brighter once the route reaches it.
  setLight({ x: 640, y: -200, color: '236, 220, 196', power: 0.8 });
  RIM.forEach(([x, y], i) => {
    const lit = i <= p;
    const r = 12 + (i % 3) * 4;
    const tint = PLANETS[i % PLANETS.length];
    alpha(ctx, lit ? 1 : 0.55, () => moon(ctx, x, y, r, tint, '#0c0b0a'));
    if (lit) { ctx.strokeStyle = C.amber; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 6, 0, TAU); ctx.stroke(); }
  });
  // The Avalon at the head of the route.
  ctx.save();
  ctx.translate(head[0], head[1] - 26);
  hauler(ctx, 0, 0, 0.09, clock);
  ctx.restore();
  // The mark of the Fifth, faint, at the far edge of the rim, where the trail leads.
  alpha(ctx, 0.25 + 0.15 * Math.sin(clock * 1.5), () => fifthMark(ctx, 1150, 250, 30, C.rust, 3));
}

/** Draw an articulated industrial leg/arm segment from (x0, y0) through knee (mx, my) to (x1, y1). */
function strut(ctx, x0, y0, mx, my, x1, y1, w, color, rim) {
  const L = keyLight();
  // One shaded segment: a dark underside, the body, and a lit edge on the side facing the light.
  const seg = (ax, ay, bx, by, wa, wb) => {
    const nx = -(by - ay);
    const ny = bx - ax;
    const nl = Math.hypot(nx, ny) || 1;
    const ux = nx / nl;
    const uy = ny / nl;
    const toL = (L.x - ax) * ux + (L.y - ay) * uy > 0 ? 1 : -1;
    const quad = (k) => {
      ctx.beginPath();
      ctx.moveTo(ax + ux * wa / 2 * k, ay + uy * wa / 2 * k); ctx.lineTo(bx + ux * wb / 2 * k, by + uy * wb / 2 * k);
      ctx.lineTo(bx - ux * wb / 2 * k, by - uy * wb / 2 * k); ctx.lineTo(ax - ux * wa / 2 * k, ay - uy * wa / 2 * k);
      ctx.closePath();
    };
    ctx.fillStyle = tone(color, -0.45);
    quad(1);
    ctx.fill();
    ctx.fillStyle = color;
    quad(0.7);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1.2, wa * 0.16);
    ctx.beginPath();
    ctx.moveTo(ax + toL * ux * wa * 0.3, ay + toL * uy * wa * 0.3); ctx.lineTo(bx + toL * ux * wb * 0.3, by + toL * uy * wb * 0.3);
    ctx.stroke();
  };
  // Thigh: a heavy box section; shin: a hydraulic ram, sleeve then polished rod.
  seg(x0, y0, mx, my, w * 1.2, w);
  const sx = lerp(mx, x1, 0.55);
  const sy = lerp(my, y1, 0.55);
  seg(mx, my, sx, sy, w * 0.9, w * 0.8);
  seg(sx, sy, x1, y1, w * 0.45, w * 0.45);
  ctx.strokeStyle = 'rgba(240, 226, 196, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x1, y1); ctx.stroke();
  // A slave cylinder braced across the knee.
  ctx.strokeStyle = tone(color, -0.2);
  ctx.lineWidth = Math.max(1.5, w * 0.25);
  ctx.beginPath(); ctx.moveTo(lerp(x0, mx, 0.4), lerp(y0, my, 0.4)); ctx.lineTo(lerp(mx, x1, 0.3), lerp(my, y1, 0.3)); ctx.stroke();
  // Foot pad.
  ctx.fillStyle = tone(color, -0.3);
  ctx.beginPath(); ctx.moveTo(x1 - w, y1); ctx.lineTo(x1 - w * 0.6, y1 - w * 0.5); ctx.lineTo(x1 + w * 0.6, y1 - w * 0.5); ctx.lineTo(x1 + w, y1); ctx.closePath(); ctx.fill();
  // Riveted hinge pin at the joint.
  ctx.fillStyle = '#1b1815';
  ctx.beginPath();
  ctx.arc(mx, my, Math.max(2, w * 0.62), 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#8d8579';
  ctx.beginPath();
  ctx.arc(mx, my, Math.max(1, w * 0.26), 0, TAU);
  ctx.fill();
}

/**
 * Beat 3: The Fifth Guild welds outpost machinery into an automated guardian.
 *   0.0 - 2.6 s: Hooded figure welds a dormant industrial hopper/furnace rig; sparks shower.
 *   2.6 - 5.2 s: The guardian stands up on jointed legs, flares its amber filament lens, stamps its guard stance.
 *   5.2 - 8.0 s: A survey hand approaches and scans the guardian's chemical/pressure seams.
 */
function guardiansShot(ctx, lt, clock) {
  const gy = 568;
  const rise = span(lt, 2.3, 4.6);
  const wake = span(lt, 3.3, 4.8);
  const stepThud = held(lt, 4.35, 4.85, 0.14);
  const [sx, sy] = shake(clock, stepThud * 0.7);

  setLight({ x: 840, y: 240, color: '229, 174, 110', power: 0.42 + wake * 0.22 });

  ctx.save();
  ctx.translate(sx, sy);

  // Dark industrial rim sky + distant ridges.
  sky(ctx, [[0, '#07070b'], [0.55, '#12100e'], [1, '#1c1713']]);
  stars(ctx, 19, 110, clock, gy * 0.65, 0);
  ridge(ctx, { y: gy - 120, amp: 54, seed: 31, color: '#14120f', top: '#241f1a', rim: 0.25, jag: 0.25 });
  ridge(ctx, { y: gy - 55, amp: 32, seed: 57, color: '#1b1814', top: '#2b251e', rim: 0.2, jag: 0.15 });

  // Distant station silos and the gantry frame on the right.
  tank(ctx, 957, gy, 74, 260, { base: '#26221d', hoops: 5, seed: 61, ladder: true });
  tank(ctx, 1044, gy, 58, 210, { base: '#221e1a', hoops: 4, seed: 62, ladder: false });
  lattice(ctx, 870, gy, 20, 290, { color: '#26221d', wTop: 14, bays: 9 });
  lattice(ctx, 1110, gy, 20, 290, { color: '#26221d', wTop: 14, bays: 9 });
  truss(ctx, 860, gy - 290, 1120, gy - 290, 16, { color: '#26221d' });

  // Outpost yard ground.
  ground(ctx, gy, '#2a251f', '#0e0c0a', 'rgba(214, 196, 168, 0.14)', 0, 63);

  // Hidden Fifth Guild extraction rig behind the guardian (what it protects): a riveted housing with its intake pipes
  // glowing hot.
  const rigX = 965;
  crate(ctx, rigX, gy, 116, 118, { base: '#3a332c', steel: true, seed: 64 });
  const hot = 0.45 + 0.18 * Math.sin(clock * 3.1);
  for (const [py, pr] of [[gy - 92, 4.5], [gy - 66, 3.5]]) {
    pipe(ctx, [[rigX - 60, py], [rigX + 60, py]], pr, { base: '#4a3a2a', flanges: true });
    light(ctx, () => {
      ctx.fillStyle = `rgba(229, 155, 36, ${hot})`;
      ctx.fillRect(rigX - 56, py - pr * 0.6, 112, pr * 1.2);
    });
  }
  fifthMark(ctx, rigX, gy - 36, 14, C.rust, 2.5);
  heatLines(ctx, rigX, gy - 122, 70, 56, clock, 0.24);

  // Outpost scrap and crates on the ground.
  crate(ctx, 524, gy, 30, 24, { base: '#5a534a', seed: 65 });
  crate(ctx, 556, gy, 22, 18, { base: '#4e4840', seed: 66 });
  crate(ctx, 882, gy, 32, 26, { base: '#625a50', seed: 67 });

  // --- THE GUARDIAN MACHINE (centered around gx, rising from dormant to towering guard stance) ---
  const gx = 740;
  const bodyY = lerp(gy - 86, gy - 216, rise) + Math.sin(clock * 2.2) * 3 * wake;
  const tilt = lerp(0.14, 0, rise);

  // Ground shadow under the guardian.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 4, lerp(110, 145, rise), 14, 0, 0, TAU);
  ctx.fill();

  // Far mechanical legs (mantis/hopper style).
  const farHipL = [gx - 42, bodyY + 34];
  const farHipR = [gx + 46, bodyY + 34];
  strut(ctx, farHipL[0], farHipL[1], gx - lerp(96, 128, rise), lerp(gy - 42, gy - 118, rise), gx - lerp(112, 134, rise), gy, 11, '#26221d', '#443e37');
  strut(ctx, farHipR[0], farHipR[1], gx + lerp(98, 130, rise), lerp(gy - 40, gy - 116, rise), gx + lerp(118, 136, rise), gy, 11, '#26221d', '#443e37');

  // Rear articulated clamp arm (swings outward as it wakes).
  const armOpen = span(lt, 3.0, 4.9);
  strut(
    ctx,
    gx + 54, bodyY - 12,
    gx + lerp(86, 138, armOpen), bodyY + lerp(28, -32, armOpen),
    gx + lerp(104, 178, armOpen), bodyY + lerp(62, 18, armOpen),
    12, '#2d2823', '#544d44'
  );

  // Main riveted industrial hopper/furnace torso.
  ctx.save();
  ctx.translate(gx, bodyY);
  ctx.rotate(tilt);

  // The torso is an old ore hopper turned on its side: a faceted steel body, its upper faces lit, lower ones in shadow,
  // plate seams and rivets, rust and soot over it.
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-64, -68); ctx.lineTo(64, -68); ctx.lineTo(78, -14); ctx.lineTo(54, 56); ctx.lineTo(-54, 56); ctx.lineTo(-78, -14);
    ctx.closePath();
  };
  ctx.fillStyle = '#3b3630';
  body();
  ctx.fill();
  ctx.save();
  body();
  ctx.clip();
  ctx.fillStyle = mix('#6a6257', '#e5ae6e', 0.25);
  ctx.beginPath(); ctx.moveTo(-64, -68); ctx.lineTo(64, -68); ctx.lineTo(78, -14); ctx.lineTo(-78, -14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1e1b17';
  ctx.beginPath(); ctx.moveTo(-78, -14); ctx.lineTo(-54, 56); ctx.lineTo(-20, 56); ctx.lineTo(-40, -14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2622';
  ctx.beginPath(); ctx.moveTo(40, -14); ctx.lineTo(78, -14); ctx.lineTo(54, 56); ctx.lineTo(20, 56); ctx.closePath(); ctx.fill();
  weather(ctx, -80, -70, 160, 128, 1.2, 71);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-78, -14); ctx.lineTo(78, -14); ctx.moveTo(0, -68); ctx.lineTo(0, -54); ctx.moveTo(0, -20); ctx.lineTo(0, 56); ctx.stroke();
  ctx.fillStyle = '#1b1815';
  for (let k = -60; k <= 60; k += 12) { ctx.beginPath(); ctx.arc(k, -62, 1.6, 0, TAU); ctx.arc(k * 0.9, -10, 1.6, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(214, 196, 168, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-78, -14); ctx.lineTo(-64, -68); ctx.lineTo(64, -68); ctx.stroke();

  // Exhaust stacks and a pressure tank welded onto its shoulders.
  ctx.fillStyle = cylGrad(ctx, -52, -34, '#2d2924');
  ctx.fillRect(-52, -98, 18, 32);
  ctx.fillStyle = cylGrad(ctx, 34, 50, '#2d2924');
  ctx.fillRect(34, -94, 16, 28);
  ctx.fillStyle = '#141210';
  ctx.beginPath(); ctx.ellipse(-43, -98, 9, 2.5, 0, 0, TAU); ctx.ellipse(42, -94, 8, 2.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a433a';
  ctx.beginPath(); ctx.moveTo(-26, -68); ctx.lineTo(-26, -80); ctx.quadraticCurveTo(-26, -88, -16, -88); ctx.lineTo(16, -88); ctx.quadraticCurveTo(26, -88, 26, -80); ctx.lineTo(26, -68); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(240, 210, 170, 0.3)';
  ctx.fillRect(-18, -87, 34, 1.5);

  // Glowing chemical/thermal pressure seams along its casing (what the survey hand scans).
  const seamA = 0.18 + wake * (0.62 + 0.16 * Math.sin(clock * 4.5));
  ctx.fillStyle = `rgba(229, 155, 36, ${clamp01(seamA)})`;
  ctx.fillRect(-52, -4, 104, 5);
  ctx.fillRect(-38, 22, 76, 4);

  // Sensor head: a recessed visor box with a lens in a ringed mount.
  ctx.fillStyle = '#100e0c';
  ctx.fillRect(-34, -52, 68, 32);
  ctx.strokeStyle = '#5e564c';
  ctx.lineWidth = 2;
  ctx.strokeRect(-34, -52, 68, 32);
  ctx.fillStyle = '#2a2622';
  ctx.beginPath(); ctx.arc(-8, -36, 15, 0, TAU); ctx.fill();
  const eyeR = 11;
  ctx.fillStyle = wake > 0.05 ? `rgba(229, 155, 36, ${clamp01(0.25 + wake * 0.75)})` : '#2a241e';
  ctx.beginPath();
  ctx.arc(-8, -36, eyeR, 0, TAU);
  ctx.fill();
  if (wake > 0.2) {
    ctx.fillStyle = `rgba(255, 240, 200, ${clamp01(wake * 0.9)})`;
    ctx.beginPath();
    ctx.arc(-8, -36, eyeR * 0.42, 0, TAU);
    ctx.fill();
  }

  // The Fifth's triangle mark stamped onto the guardian's chest plate.
  alpha(ctx, clamp01(0.35 + win(lt, 1.4, 2.2) * 0.65), () => fifthMark(ctx, 22, 34, 14, C.rust, 2.5));
  ctx.restore();

  // Near mechanical legs (foreground, heavier).
  const nearHipL = [gx - 34, bodyY + 42];
  const nearHipR = [gx + 34, bodyY + 42];
  strut(ctx, nearHipL[0], nearHipL[1], gx - lerp(74, 92, rise), lerp(gy - 36, gy - 104, rise), gx - lerp(82, 98, rise), gy, 14, '#3a352f', '#736b60');
  strut(ctx, nearHipR[0], nearHipR[1], gx + lerp(72, 90, rise), lerp(gy - 34, gy - 102, rise), gx + lerp(80, 96, rise), gy, 14, '#3a352f', '#736b60');

  // Near articulated saw/clamp arm (facing left toward approaching survey hand).
  const clawX = gx - lerp(96, 174, armOpen);
  const clawY = bodyY + lerp(58, 10, armOpen);
  strut(
    ctx,
    gx - 56, bodyY - 8,
    gx - lerp(84, 134, armOpen), bodyY + lerp(24, -24, armOpen),
    clawX, clawY,
    14, '#433d36', '#7b7266'
  );
  // Twin pincer jaws at the arm tip: hooked steel blades on a pivot block.
  ctx.fillStyle = '#2d2924';
  ctx.fillRect(clawX - 6, clawY - 7, 12, 14);
  for (const k of [-1, 1]) {
    ctx.fillStyle = k < 0 ? '#6c6459' : '#4a443c';
    ctx.beginPath();
    ctx.moveTo(clawX - 4, clawY + k * 3);
    ctx.quadraticCurveTo(clawX - 20, clawY + k * 20, clawX - 30, clawY + k * 8);
    ctx.lineTo(clawX - 24, clawY + k * 6);
    ctx.quadraticCurveTo(clawX - 16, clawY + k * 12, clawX - 4, clawY - k * 2);
    ctx.closePath();
    ctx.fill();
  }

  // --- HOODED FIFTH ENGINEER (welds the guardian 0..2.4s, then steps back into shadow) ---
  const weldOn = lt < 2.35;
  const retreat = span(lt, 2.5, 4.4);
  const hx = lerp(590, 910, retreat);
  const hoodAlpha = 1 - win(lt, 3.8, 4.5);
  if (hoodAlpha > 0.01) {
    alpha(ctx, hoodAlpha, () => {
      const h = person(ctx, hx, gy, 0.72, {
        kind: 'hood',
        pose: weldOn ? 'point' : 'walk',
        phase: lt * 7,
        f: 1,
        clock,
        crouch: weldOn ? 0.35 : 0
      });
      if (weldOn) {
        // Welding arc flash and flying sparks at the guardian's knee joint.
        const wx = h.hand[0] + 22;
        const wy = h.hand[1] - 6;
        const flicker = 0.65 + 0.35 * Math.sin(clock * 46);
        light(ctx, () => {
          halo(ctx, wx, wy, 48 * flicker, '255, 224, 160', 0.65);
          halo(ctx, wx, wy, 14, '255, 252, 240', 0.95);
        });
        const sr = rng(Math.floor(lt * 12) + 7);
        ctx.strokeStyle = 'rgba(255, 210, 120, 0.85)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          const ang = -Math.PI * 0.9 + sr() * Math.PI * 1.3;
          const dist = 12 + sr() * 54;
          ctx.beginPath();
          ctx.moveTo(wx + Math.cos(ang) * dist * 0.35, wy + Math.sin(ang) * dist * 0.35);
          ctx.lineTo(wx + Math.cos(ang) * dist, wy + Math.sin(ang) * dist + 14);
          ctx.stroke();
        }
      }
    });
  }

  // --- SURVEY HAND (approaches from the left 4.2..6.0s and scans the guardian's chemical seams) ---
  const handIn = span(lt, 4.2, 6.0);
  if (lt > 4.1) {
    const px = lerp(120, 360, handIn);
    const scanning = lt > 5.7;
    const who = person(ctx, px, gy, 0.78, {
      kind: 'hand',
      pose: lt < 5.9 ? 'walk' : 'point',
      phase: lt * 7.2,
      f: 1,
      clock,
      lamp: true
    });
    if (scanning) {
      const scanP = win(lt, 5.7, 6.3);
      scan(ctx, who.hand[0] + 6, who.hand[1], gx - 4, bodyY + 12, 130, scanP, clock);
      brackets(ctx, gx, bodyY + 8, 176, 136, win(lt, 6.0, 6.8), C.amber);
    }
  }

  // Guardian's amber searchlight cone sweeping across the yard once awake.
  if (wake > 0.15) {
    const eyeX = gx - 8;
    const eyeY = bodyY - 36;
    const sweepAng = Math.PI - 0.34 + Math.sin(clock * 1.1) * 0.12;
    light(ctx, () => {
      cone(ctx, eyeX, eyeY, sweepAng, 0.18, 480, '229, 155, 36', 0.24 * wake);
      halo(ctx, eyeX, eyeY, 42 * wake, '229, 155, 36', 0.42 * wake);
      pool(ctx, gx - 260, gy, 150, '229, 155, 36', 0.2 * wake);
    });
  }

  ctx.restore();
}

export function introScene(lines) {
  const t2 = B1;
  const t3 = B1 + B2;
  const t4 = t3 + B3;
  const end = t4 + B4;
  const paint = (ctx, T, clock) => {
    if (T < t2) {
      // 1. The hauler crosses, then the comms bay window.
      const cut = win(T, 3.0, 3.6);
      if (cut < 1) {
        space(ctx, T, clock);
        hauler(ctx, lerp(-420, 1700, T / 8), 360 + Math.sin(T * 0.6) * 6, 1.0, clock);
      }
      if (cut > 0) alpha(ctx, cut, () => {
        ctx.fillStyle = '#0c0b09';
        ctx.fillRect(0, 0, W, H);
        // Bulkhead plates round the window.
        for (let i = 0; i < 8; i++) {
          const g = ctx.createLinearGradient(0, H * 0.12, 0, H * 0.88);
          g.addColorStop(0, '#1a1712');
          g.addColorStop(1, '#100e0b');
          ctx.fillStyle = g;
          ctx.fillRect(i * 160 + 2, H * 0.12, 156, H * 0.76);
          ctx.fillStyle = 'rgba(240, 226, 196, 0.06)';
          ctx.fillRect(i * 160 + 2, H * 0.12, 156, 1.5);
          ctx.fillStyle = '#0a0908';
          for (const yy of [0.15, 0.85]) for (const xx of [12, 144]) { ctx.beginPath(); ctx.arc(i * 160 + xx, H * yy, 2.2, 0, TAU); ctx.fill(); }
        }
        weather(ctx, 0, H * 0.12, W, H * 0.76, 0.6, 81);
        const zoom = lerp(1, 1.12, win(T, 3.0, B1));
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoom, zoom);
        vessWindow(ctx, -220, -150, 440, 300, clock);
        ctx.restore();
      });
      frame(ctx, 1 - win(T, 0, 0.8), clock);
      return;
    }
    if (T < t3) {
      // 2. What has been turning up on the rim.
      const lt = T - t2;
      sky(ctx, [[0, '#0a0908'], [1, '#14120f']]);
      const pw = 360;
      const ph = 300;
      const y = 190;
      panel(ctx, 60, y, pw, ph, win(lt, 0.4, 1.0), (a, b) => saltPanel(ctx, a, b, clock));
      panel(ctx, 460, y, pw, ph, win(lt, 1.8, 2.4), (a, b) => tankPanel(ctx, a, b, clock));
      panel(ctx, 860, y, pw, ph, win(lt, 3.2, 3.8), (a, b) => foundryPanel(ctx, a, b));
      // A hooded figure walks across in front of them and stops.
      const fx = lerp(1400, 640, span(lt, 4.4, 6.6));
      alpha(ctx, win(lt, 4.4, 4.8), () => person(ctx, fx, 640, 1.25, { kind: 'hood', pose: lt < 6.5 ? 'walk' : 'stand', phase: lt * 6, f: -1, clock }));
      frame(ctx, 1 - win(lt, 0, 0.4), clock);
      return;
    }
    if (T < t4) {
      // 3. The Fifth Guild's automated guardians.
      const lt = T - t3;
      guardiansShot(ctx, lt, clock);
      frame(ctx, 1 - win(lt, 0, 0.45), clock);
      return;
    }
    // 4. The rim on the star map.
    const lt = T - t4;
    starMap(ctx, lt, clock);
    frame(ctx, 1 - win(lt, 0, 0.5), clock);
  };
  return {
    id: 'intro',
    beats: [
      { dur: B1, say: lines[0] },
      { dur: B2, say: lines[1] },
      { dur: B3, say: lines[2] },
      { dur: B4, say: lines[3] }
    ],
    duration: end,
    paint
  };
}

export { held };

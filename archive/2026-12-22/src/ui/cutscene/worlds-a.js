/**
 * cutscene/worlds-a.js — arrival cutscenes for Erebus, Tallow, Lanternfall, Ligar and Bellows.
 * Each is a spec for `arrivalScene` (see `arrival.js`): the ground, what happened, and what was left behind.
 */

import {
  C, W, H, TAU, win, span, lerp, clamp01, alpha, rng, person, fifthMark, block, heatLines, shake, drift, shade, held, keyLight, mix, texture,
  fbm, ridged
} from './kit.js';
import { scape, at } from './scape.js';
import { building, stack, tank, heap, crate, boulder, truss, pipe, weather, cylGrad, footShadow, lampGlow } from './props.js';
import { light, cone, darkShip } from './shot.js';

const GY = 560;

// ---------------------------------------------------------------- Erebus: twenty shield towers go dark

const EREBUS = {
  sky: [[0, '#05060a'], [0.45, '#10131b'], [0.8, '#20212a'], [1, '#34302b']], far: '#1c1e26', mid: '#202027', ground: ['#302d29', '#121110'],
  gy: GY, seed: 11, stars: 180, jag: 0.4, moon: [1040, 150, 46, '#8a8176', '#15130f'],
  light: { x: 1040, y: 150, color: '196, 200, 212', power: 0.6 }, clouds: 6, nebula: '120, 104, 140', rays: 0.025
};

/**
 * A shield tower: a tapered shaft of cast plates on a footing, with service platforms, a cable conduit up its dark
 * side, and the emitter on top: a ringed drum that burns amber while the shield runs and is dead iron once cut.
 * `n` is the number stencilled on its shaft.
 */
function tower(ctx, x, gy, s, lit, n) {
  const h = 230 * s;
  const L = keyLight();
  const ld = L.x < x ? -1 : 1;
  const wB = 17 * s;
  const wT = 7 * s;
  const top = gy - h;
  footShadow(ctx, x - 24 * s, x + 24 * s, gy, h * 0.5, 0.5);
  // Footing.
  ctx.fillStyle = '#26231f';
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, gy); ctx.lineTo(x - 22 * s, gy - 12 * s); ctx.lineTo(x + 22 * s, gy - 12 * s); ctx.lineTo(x + 26 * s, gy);
  ctx.closePath();
  ctx.fill();
  const shaft = () => {
    ctx.beginPath();
    ctx.moveTo(x - wB, gy - 10 * s); ctx.lineTo(x - wT, top); ctx.lineTo(x + wT, top); ctx.lineTo(x + wB, gy - 10 * s);
    ctx.closePath();
  };
  ctx.fillStyle = cylGrad(ctx, x - wB, x + wB, '#3c3833', { spec: 0.6 });
  shaft();
  ctx.fill();
  ctx.save();
  shaft();
  ctx.clip();
  // Plate courses, each a little lit along its top lip.
  for (let i = 1; i < 9; i++) {
    const y = gy - 10 * s - ((h - 10 * s) * i) / 9;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(x - wB, y, wB * 2, Math.max(1, 1.6 * s));
    ctx.fillStyle = `rgba(${L.color}, ${0.06 + 0.12 * L.power})`;
    ctx.fillRect(x - wB, y - Math.max(1, s), wB * 2, Math.max(0.6, s * 0.8));
  }
  // The shield's amber light running down from the emitter while it runs.
  if (lit > 0.01) {
    const sg = ctx.createLinearGradient(0, top, 0, top + h * 0.5);
    sg.addColorStop(0, `rgba(229, 155, 36, ${0.45 * lit})`);
    sg.addColorStop(1, 'rgba(229, 155, 36, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x - wB, top, wB * 2, h * 0.5);
  }
  weather(ctx, x - wB, top, wB * 2, h, 0.9, Math.round(x));
  ctx.restore();
  // Cable conduit on the shaded side, clamped every few metres.
  const cx0 = x - ld * wB * 0.55;
  ctx.strokeStyle = '#1a1815';
  ctx.lineWidth = Math.max(1, 2.4 * s);
  ctx.beginPath(); ctx.moveTo(cx0, gy - 10 * s); ctx.lineTo(x - ld * wT * 0.6, top + 6 * s); ctx.stroke();
  // Service platforms with railings.
  for (const k of [0.38, 0.72]) {
    const py = gy - h * k;
    const pw = lerp(wB, wT, k) + 6 * s;
    ctx.fillStyle = '#1e1c19';
    ctx.fillRect(x - pw, py, pw * 2, Math.max(1, 2.2 * s));
    ctx.strokeStyle = '#2a2723';
    ctx.lineWidth = Math.max(0.6, 0.9 * s);
    ctx.beginPath();
    ctx.moveTo(x - pw, py); ctx.lineTo(x - pw, py - 7 * s); ctx.lineTo(x + pw, py - 7 * s); ctx.lineTo(x + pw, py);
    ctx.stroke();
  }
  // The lit edge of the shaft.
  ctx.strokeStyle = `rgba(${L.color}, ${0.2 + 0.4 * L.power})`;
  ctx.lineWidth = Math.max(0.8, 1.1 * s);
  ctx.beginPath(); ctx.moveTo(x + ld * wB, gy - 10 * s); ctx.lineTo(x + ld * wT, top); ctx.stroke();
  // The emitter: a drum with cooling rings, a lens on top.
  const ey = top - 4 * s;
  ctx.fillStyle = cylGrad(ctx, x - 9 * s, x + 9 * s, lit > 0.5 ? '#6a5a42' : '#3a3631');
  ctx.fillRect(x - 9 * s, ey - 14 * s, 18 * s, 18 * s);
  ctx.fillStyle = '#1c1a17';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 11 * s, ey - 12 * s + i * 4.2 * s, 22 * s, Math.max(1, 1.6 * s));
  ctx.fillStyle = lit > 0.5 ? C.amber : '#2e2b27';
  ctx.beginPath(); ctx.ellipse(x, ey - 15 * s, 7 * s, 2.6 * s, 0, 0, TAU); ctx.fill();
  if (lit > 0.5) {
    ctx.fillStyle = 'rgba(255, 236, 196, 0.9)';
    ctx.beginPath(); ctx.ellipse(x, ey - 15 * s, 3.5 * s, 1.2 * s, 0, 0, TAU); ctx.fill();
  }
  if (n != null) {
    // The number, stencilled on the shaft and worn.
    alpha(ctx, 0.55, () => {
      ctx.fillStyle = '#a39b8c';
      ctx.font = `700 ${Math.round(13 * s)}px Quantico, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(String(n), x, gy - h * 0.5);
    });
  }
}

function shieldArc(ctx, x0, x1, gy, a) {
  if (a <= 0.01) return;
  alpha(ctx, a, () => {
    // The shield: a faint shell of light over the towers, brightest at its rim where you look through most of it.
    const cx = (x0 + x1) / 2;
    const rx = (x1 - x0) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, gy, rx, 300, 0, Math.PI, TAU);
    ctx.closePath();
    ctx.clip();
    const g = ctx.createRadialGradient(cx, gy, rx * 0.55, cx, gy, rx);
    g.addColorStop(0, 'rgba(229, 155, 36, 0.02)');
    g.addColorStop(0.8, 'rgba(229, 155, 36, 0.07)');
    g.addColorStop(1, 'rgba(229, 155, 36, 0.2)');
    ctx.save();
    ctx.translate(cx, gy);
    ctx.scale(1, 300 / rx);
    ctx.translate(-cx, -gy);
    ctx.fillStyle = g;
    ctx.fillRect(x0 - 20, gy - rx - 20, rx * 2 + 40, rx + 20);
    ctx.restore();
    ctx.restore();
    ctx.strokeStyle = 'rgba(240, 190, 110, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, gy, rx, 300, 0, Math.PI, TAU);
    ctx.stroke();
  });
}

const erebus = {
  id: 'erebus', name: 'Erebus', sub: 'Charge Gardens', groundY: GY, lamp: true, guide: 'local', evidenceX: 1470,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, EREBUS, clock);
    for (let i = 0; i < 6; i++) tower(ctx, at(820 + i * 230, camX, 0.6), GY - 30, 0.7, 0);
    tower(ctx, at(1470, camX), GY, 1.1, 0, 20);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, EREBUS, clock);
    // A row of towers under one shield; they go dark from the far end, one after another.
    const n = 10;
    const out = i => win(t, 1.0 + i * 0.22, 1.1 + i * 0.22);
    shieldArc(ctx, 120, 1160, GY, 1 - win(t, 1.0, 3.2));
    for (let i = 0; i < n; i++) tower(ctx, 140 + i * 112, GY, 0.85, 1 - out(n - 1 - i));
    // A hooded figure at the nearest tower runs off into the dark.
    const fx = t < 3.3 ? 1040 : lerp(1040, 1420, win(t, 3.3, 4.8));
    person(ctx, fx, GY, 0.62, { kind: 'hood', pose: t < 3.3 ? 'crouch' : 'run', phase: t * 12, f: 1, clock });
    if (t < 3.3) alpha(ctx, held(t, 0.5, 3.2) * (0.5 + 0.5 * Math.sin(clock * 30)), () => {
      ctx.fillStyle = C.amber;
      ctx.fillRect(1062, GY - 70, 4, 4);
    });
  },
  evidence(ctx, sx, gy, rev) {
    // Tower 20's access panel, opened: a recess of cable terminals, the mark scratched into its back plate, and the
    // door hanging open on its hinges.
    const L = keyLight();
    ctx.fillStyle = '#0e0d0b';
    ctx.fillRect(sx - 34, gy - 92, 68, 74);
    ctx.fillStyle = '#1a1815';
    ctx.fillRect(sx - 30, gy - 88, 60, 66);
    ctx.strokeStyle = '#2e2b27';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) { ctx.moveTo(sx - 24 + i * 16, gy - 86); ctx.quadraticCurveTo(sx - 20 + i * 14, gy - 50, sx - 26 + i * 17, gy - 24); }
    ctx.stroke();
    alpha(ctx, rev, () => fifthMark(ctx, sx, gy - 52, 20, C.rust, 3));
    ctx.fillStyle = '#3a3631';
    ctx.beginPath();
    ctx.moveTo(sx - 34, gy - 92); ctx.lineTo(sx - 58, gy - 86); ctx.lineTo(sx - 58, gy - 24); ctx.lineTo(sx - 34, gy - 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = `rgba(${L.color}, ${0.25 + 0.3 * L.power})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = '#5a544b';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - 34, gy - 92, 68, 74);
  }
};

// ---------------------------------------------------------------- Tallow: heavy metal in the salt bins

const TALLOW = {
  sky: [[0, '#1a1410'], [0.35, '#3a2a1e'], [0.7, '#7a5232'], [0.9, '#b07a44'], [1, '#c99a60']], far: '#2a2420', mid: '#3a332c', ground: ['#a69e90', '#4a453e'],
  gy: GY, seed: 21, stars: 30, farAmp: 40, midAmp: 18, haze: 'rgba(214, 196, 168, 0.12)',
  light: { x: 260, y: 400, color: '246, 196, 128', power: 1, sun: 38 }, clouds: 9, rays: 0.06
};

/** The salt refinery: a boiling house and a store, a stack, an evaporator tank, and a conveyor up to its hopper. */
function refinery(ctx, x, gy, a = 1) {
  alpha(ctx, a, () => {
    // Conveyor first, so the buildings stand in front of its foot.
    truss(ctx, x + 240, gy - 34, x + 420, gy - 160, 9, { color: '#2a2420' });
    ctx.fillStyle = '#2a2420';
    ctx.fillRect(x + 404, gy - 176, 34, 22);
    ctx.strokeStyle = '#2a2420';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 330, gy - 100); ctx.lineTo(x + 330, gy); ctx.moveTo(x + 410, gy - 150); ctx.lineTo(x + 410, gy); ctx.stroke();
    stack(ctx, x + 41, gy - 150, 22, 110, { base: '#3a322b', bands: 4, seed: 3 });
    building(ctx, x, gy, 92, 160, { base: '#3a322b', roof: 'shed', windows: [3, 2], lit: 0.5, seed: 11, depth: 18 });
    building(ctx, x + 100, gy, 140, 110, { base: '#41382f', roof: 'gable', windows: [1, 4], lit: 0.35, door: true, seed: 12, depth: 16 });
    tank(ctx, x + 300, gy, 96, 104, { base: '#4a4038', hoops: 3, seed: 13 });
  });
}

/** An open steel bin heaped with salt: a granular white mound with clear cubic crystals glinting on it. */
function saltBin(ctx, x, gy, seed, metal = 0, clock = 0) {
  const L = keyLight();
  footShadow(ctx, x - 72, x + 72, gy, 46, 0.5);
  // The back lip of the bin, the heap inside it, then the front wall over the heap's foot.
  ctx.fillStyle = '#26211c';
  ctx.fillRect(x - 70, gy - 50, 140, 6);
  heap(ctx, x, gy - 40, 132, 34, { base: '#e2dccd', seed, lumps: 14, lumpColors: ['#f6f2e8', '#a9a194', '#d8d1c2'] });
  // Cubic crystals catch the light: a few bright corners.
  const r = rng(seed * 3 + 1);
  for (let i = 0; i < 9; i++) {
    const px = x - 50 + r() * 100;
    const py = gy - 44 - Math.sin(((px - x + 66) / 132) * Math.PI) * 26 + r() * 6;
    const tw = 0.5 + 0.5 * Math.sin(clock * 1.7 + i * 2.1);
    ctx.fillStyle = `rgba(255, 252, 244, ${0.35 + 0.45 * tw * L.power})`;
    ctx.fillRect(px, py, 2, 2);
  }
  if (metal > 0) alpha(ctx, metal, () => hopperCrystal(ctx, x + 6, gy - 58, 18, clock));
  const fg = ctx.createLinearGradient(0, gy - 44, 0, gy);
  fg.addColorStop(0, '#4a4038');
  fg.addColorStop(1, '#2a241f');
  ctx.fillStyle = fg;
  ctx.fillRect(x - 70, gy - 44, 140, 44);
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 70, gy - 44, 140, 44); ctx.clip();
  // Stiffening ribs and salt crusted along the rim.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  for (let i = 1; i < 6; i++) ctx.fillRect(x - 70 + i * 23.3, gy - 44, 3, 44);
  weather(ctx, x - 70, gy - 44, 140, 44, 1, seed);
  const crust = ctx.createLinearGradient(0, gy - 44, 0, gy - 30);
  crust.addColorStop(0, 'rgba(226, 220, 205, 0.45)');
  crust.addColorStop(1, 'rgba(226, 220, 205, 0)');
  ctx.fillStyle = crust;
  ctx.fillRect(x - 70, gy - 44, 140, 14);
  ctx.restore();
  ctx.fillStyle = `rgba(${L.color}, ${0.25 + 0.35 * L.power})`;
  ctx.fillRect(x - 70, gy - 45, 140, 1.5);
}

/**
 * A hopper crystal: the stepped, hollow-faced cube salt grows when it grows fast, here stained with the muted tints
 * metal leaves in it. Drawn in a three-quarter view: a lit top, a front and a side, each face stepped inward.
 */
function hopperCrystal(ctx, x, y, s, clock = 0) {
  const tints = ['#7a6a86', '#5e7a6c', '#8a6a4a', '#6a6a86'];
  const shift = 0.5 + 0.5 * Math.sin(clock * 0.8);
  for (let i = 0; i < 4; i++) {
    const k = s * (1 - i * 0.22);
    const c = mix(tints[i % 4], tints[(i + 1) % 4], shift);
    const d = k * 0.45;
    // Top face.
    ctx.fillStyle = mix(c, '#ffffff', 0.25);
    ctx.beginPath();
    ctx.moveTo(x - k, y - k * 0.7); ctx.lineTo(x - k + d, y - k * 0.7 - d * 0.6); ctx.lineTo(x + k + d, y - k * 0.7 - d * 0.6); ctx.lineTo(x + k, y - k * 0.7);
    ctx.closePath();
    ctx.fill();
    // Side face.
    ctx.fillStyle = mix(c, '#000000', 0.4);
    ctx.beginPath();
    ctx.moveTo(x + k, y - k * 0.7); ctx.lineTo(x + k + d, y - k * 0.7 - d * 0.6); ctx.lineTo(x + k + d, y + k * 0.7 - d * 0.6); ctx.lineTo(x + k, y + k * 0.7);
    ctx.closePath();
    ctx.fill();
    // Front face, with its sunken middle.
    ctx.fillStyle = c;
    ctx.fillRect(x - k, y - k * 0.7, k * 2, k * 1.4);
    ctx.fillStyle = mix(c, '#000000', 0.55);
    ctx.fillRect(x - k * 0.78, y - k * 0.5, k * 1.56, k * 1.0);
  }
  ctx.fillStyle = 'rgba(255, 250, 240, 0.7)';
  ctx.fillRect(x - s, y - s * 0.7, s * 2, 1.5);
}

const tallow = {
  id: 'unit01', name: 'Tallow', sub: 'Salt refinery', groundY: GY, guide: 'cloak', evidenceX: 1380,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, TALLOW, clock);
    refinery(ctx, at(620, camX, 0.5), GY - 6);
    saltBin(ctx, at(980, camX), GY, 5);
    saltBin(ctx, at(1700, camX), GY, 9);
    drift(ctx, 211, 40, clock, { color: '236, 230, 216', a: 0.2, vx: 30, vy: 2, y0: GY - 120, y1: GY + 40 });
  },
  front(ctx, camX) {
    saltBin(ctx, at(1180, camX), GY + 60, 13);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, { ...TALLOW, sky: [[0, '#06070a'], [0.6, '#12121a'], [1, '#2a2220']], stars: 120, nebula: '120, 104, 120', rays: 0.02, light: { x: 980, y: 130, color: '200, 200, 214', power: 0.4 }, moon: [980, 130, 30, '#8f887b', '#15130f'] }, clock);
    refinery(ctx, 140, GY - 6, 0.9);
    saltBin(ctx, 820, GY, 5, win(t, 2.6, 3.0), clock);
    // Two hooded figures carry a dark crate to the bin, tip it, and go.
    const carry = t < 2.2 ? lerp(1360, 900, win(t, 0.2, 2.2)) : t < 3.2 ? 900 : lerp(900, 1400, win(t, 3.2, 4.8));
    const moving = t < 2.2 || t > 3.2;
    const f = t > 3.2 ? 1 : -1;
    person(ctx, carry, GY, 0.6, { kind: 'hood', pose: moving ? 'walk' : 'stand', phase: t * 7, f, clock });
    person(ctx, carry + 70, GY, 0.6, { kind: 'hood', pose: moving ? 'walk' : 'stand', phase: t * 7 + 1.4, f, clock });
    if (t < 3.2) {
      const tip = win(t, 2.2, 2.8);
      ctx.save();
      ctx.translate(carry + 34, GY - 70);
      ctx.rotate(-tip * 1.1);
      crate(ctx, 0, 18, 60, 36, { base: '#1e1b17', steel: true, seed: 41, shadow: false });
      ctx.restore();
      // Dark chunks falling into the white salt.
      for (let i = 0; i < 5; i++) {
        const u = win(t, 2.4 + i * 0.06, 2.85 + i * 0.06);
        if (u > 0 && u < 1) block(ctx, lerp(870, 830 + i * 6, u), lerp(GY - 76, GY - 52, u * u), 7 + (i % 3), '#5a544b', '#1d1b18', '#3c3833', 50 + i);
      }
    }
    // The night lamp at the refinery door comes on as they leave.
    alpha(ctx, win(t, 3.8, 4.2), () => {
      ctx.fillStyle = 'rgba(240, 210, 150, 0.95)';
      ctx.fillRect(162, GY - 118, 6, 6);
      light(ctx, () => lampGlow(ctx, 165, GY - 115, 70, '232, 196, 130', 0.35));
    });
  },
  evidence(ctx, sx, gy, rev, clock) { saltBin(ctx, sx, gy, 17, rev, clock); }
};

// ---------------------------------------------------------------- Lanternfall: the lighthouses go dark

const LANTERN = {
  sky: [[0, '#04050a'], [0.5, '#0e1220'], [0.85, '#1e2432'], [1, '#2c3240']], far: '#1a1e24', mid: '#262b32', ground: ['#5a6068', '#1a1d22'],
  gy: GY, seed: 31, stars: 220, jag: 1.4, farAmp: 110, midAmp: 50,
  light: { x: 880, y: 120, color: '200, 206, 222', power: 0.5 }, clouds: 4, nebula: '110, 120, 150', rays: 0.02
};

/**
 * A glacier lighthouse: a tapering tower of dressed stone on a plinth, a door and slit windows, a gallery with a rail,
 * the lantern room's glazing between its frames, and a domed cap. `beam` 0..1 lights the lamp and throws the beam at
 * angle `ang`.
 */
function lighthouse(ctx, x, gy, s, beam, ang, clock) {
  const L = keyLight();
  const h = 260 * s;
  const wB = 27 * s;
  const wT = 16 * s;
  const top = gy - h;
  footShadow(ctx, x - 34 * s, x + 34 * s, gy, h * 0.4, 0.45);
  ctx.fillStyle = '#23272c';
  ctx.fillRect(x - 34 * s, gy - 10 * s, 68 * s, 10 * s);
  const tower = () => {
    ctx.beginPath();
    ctx.moveTo(x - wB, gy - 10 * s); ctx.lineTo(x - wT, top); ctx.lineTo(x + wT, top); ctx.lineTo(x + wB, gy - 10 * s);
    ctx.closePath();
  };
  ctx.fillStyle = cylGrad(ctx, x - wB, x + wB, '#4a5058', { spec: 0.4 });
  tower();
  ctx.fill();
  ctx.save();
  tower();
  ctx.clip();
  // Courses of stone, offset, and two dark bands painted round it.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = Math.max(0.6, 0.8 * s);
  ctx.beginPath();
  for (let i = 1; i < 26; i++) {
    const y = gy - 10 * s - (h * i) / 26;
    ctx.moveTo(x - wB, y); ctx.lineTo(x + wB, y);
    const w = lerp(wB, wT, i / 26);
    for (let k = -2; k <= 2; k++) { const bx = x + (k + (i % 2) * 0.5) * w * 0.45; ctx.moveTo(bx, y); ctx.lineTo(bx, y + h / 26); }
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(20, 22, 26, 0.65)';
  for (const k of [0.3, 0.62]) ctx.fillRect(x - wB, gy - h * k, wB * 2, 14 * s);
  texture(ctx, 'snow', 0.4, { x: x - wB, y: top, w: wB * 2, h, ox: x, oy: gy, scale: 0.6 });
  ctx.restore();
  // Door and slit windows, one of them lit while the keepers are in.
  ctx.fillStyle = '#121418';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, gy - 10 * s); ctx.lineTo(x - 6 * s, gy - 30 * s); ctx.quadraticCurveTo(x, gy - 36 * s, x + 6 * s, gy - 30 * s); ctx.lineTo(x + 6 * s, gy - 10 * s);
  ctx.closePath();
  ctx.fill();
  for (const k of [0.45, 0.78]) {
    ctx.fillStyle = beam > 0.1 && k < 0.5 ? `rgba(232, 196, 130, ${0.8 * beam})` : '#121418';
    ctx.fillRect(x - 2 * s, gy - h * k, 4 * s, 11 * s);
  }
  ctx.strokeStyle = `rgba(${L.color}, ${0.2 + 0.4 * L.power})`;
  ctx.lineWidth = Math.max(0.8, s);
  const ld = L.x < x ? -1 : 1;
  ctx.beginPath(); ctx.moveTo(x + ld * wB, gy - 10 * s); ctx.lineTo(x + ld * wT, top); ctx.stroke();
  // Gallery: a deck wider than the tower, with a rail.
  ctx.fillStyle = '#1a1d22';
  ctx.fillRect(x - 24 * s, top - 3 * s, 48 * s, 5 * s);
  ctx.strokeStyle = '#2c3138';
  ctx.lineWidth = Math.max(0.6, 0.9 * s);
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, top - 3 * s); ctx.lineTo(x - 24 * s, top - 11 * s); ctx.lineTo(x + 24 * s, top - 11 * s); ctx.lineTo(x + 24 * s, top - 3 * s);
  for (let i = -3; i <= 3; i++) { ctx.moveTo(x + i * 7 * s, top - 3 * s); ctx.lineTo(x + i * 7 * s, top - 11 * s); }
  ctx.stroke();
  // Lantern room: glazing, lit or dark, behind its frames; then the domed cap and its vent.
  const lw = 14 * s;
  const ly0 = top - 30 * s;
  const lg = ctx.createLinearGradient(0, ly0, 0, top - 4 * s);
  if (beam > 0.1) { lg.addColorStop(0, '#fff4dc'); lg.addColorStop(1, '#e8c890'); } else { lg.addColorStop(0, '#2a3038'); lg.addColorStop(1, '#14171b'); }
  ctx.fillStyle = lg;
  ctx.fillRect(x - lw, ly0, lw * 2, 26 * s);
  if (beam <= 0.1) {
    ctx.fillStyle = `rgba(${L.color}, 0.25)`;
    ctx.fillRect(x - lw, ly0 + 3 * s, lw * 2, 3 * s);
  }
  ctx.fillStyle = '#1a1d22';
  for (const k of [-1, -0.33, 0.33, 1]) ctx.fillRect(x + k * lw - 1.2 * s, ly0, 2.4 * s, 26 * s);
  ctx.beginPath();
  ctx.moveTo(x - 19 * s, ly0); ctx.quadraticCurveTo(x, ly0 - 22 * s, x + 19 * s, ly0);
  ctx.closePath();
  ctx.fillStyle = cylGrad(ctx, x - 19 * s, x + 19 * s, '#2c3138');
  ctx.fill();
  ctx.fillStyle = '#1a1d22';
  ctx.fillRect(x - 2.5 * s, ly0 - 20 * s, 5 * s, 6 * s);
  if (beam > 0.01) {
    const by = top - 17 * s;
    const len = 900;
    light(ctx, () => {
      alpha(ctx, beam, () => {
        // The beam, soft at its edges, and the light the lamp throws round itself.
        for (const [spread, a] of [[0.12, 0.12], [0.07, 0.16], [0.03, 0.2]]) {
          const g = ctx.createLinearGradient(x, by, x + Math.cos(ang) * len, by + Math.sin(ang) * len);
          g.addColorStop(0, `rgba(240, 226, 196, ${a})`);
          g.addColorStop(1, 'rgba(240, 226, 196, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(x, by);
          ctx.lineTo(x + Math.cos(ang - spread) * len, by + Math.sin(ang - spread) * len);
          ctx.lineTo(x + Math.cos(ang + spread) * len, by + Math.sin(ang + spread) * len);
          ctx.closePath();
          ctx.fill();
        }
        lampGlow(ctx, x, by, 90 * s, '240, 226, 196', 0.35);
      });
    });
  }
}

const lanternfall = {
  id: 'unit02', name: 'Lanternfall', sub: 'Glacier lighthouses', groundY: GY, lamp: true, guide: 'cloak', evidenceX: 1400,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, LANTERN, clock);
    lighthouse(ctx, at(900, camX, 0.5), GY - 40, 0.55, 0, 0, clock);
    lighthouse(ctx, at(1560, camX), GY, 0.9, 0, 0, clock);
    drift(ctx, 312, 70, clock, { color: '220, 226, 232', a: 0.3, vx: -20, vy: 30 });
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, LANTERN, clock);
    // The beam sweeps; a ship with no lights crosses the stars; the lamp dies as it passes.
    const beam = 1 - win(t, 2.8, 3.1);
    lighthouse(ctx, 300, GY, 0.9, beam, -0.15 + Math.sin(t * 1.1) * 0.35, clock);
    const sx = lerp(1500, -300, win(t, 0.6, 4.8));
    // The hull is unlit: it shows only as a shape where the stars go out, and as a thin edge of moonlight.
    darkShip(ctx, sx, 205, 1, 0.5);
    // Faint keepers' windows in the tower go dark too.
  },
  evidence(ctx, sx, gy, rev) {
    // A thick ribbed lens from a lantern room, half sunk in the snow, clear but for a faint violet-grey cast.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath(); ctx.ellipse(sx + 6, gy - 4, 40, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a2e34';
    ctx.beginPath(); ctx.ellipse(sx, gy - 18, 36, 22, -0.15, 0, TAU); ctx.fill();
    alpha(ctx, 0.4 + 0.6 * rev, () => {
      const g = ctx.createRadialGradient(sx - 10, gy - 26, 2, sx, gy - 18, 32);
      g.addColorStop(0, 'rgba(236, 232, 244, 0.95)');
      g.addColorStop(0.5, 'rgba(170, 164, 190, 0.85)');
      g.addColorStop(1, 'rgba(80, 76, 100, 0.9)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(sx, gy - 19, 31, 18, -0.15, 0, TAU); ctx.fill();
      // The lens's stepped rings.
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      for (const k of [0.35, 0.6, 0.85]) { ctx.beginPath(); ctx.ellipse(sx, gy - 19, 31 * k, 18 * k, -0.15, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath(); ctx.ellipse(sx - 12, gy - 28, 8, 2, -0.3, 0, TAU); ctx.fill();
    });
    // Snow drifted against its lower edge.
    ctx.fillStyle = '#7a8088';
    ctx.beginPath(); ctx.ellipse(sx + 4, gy - 2, 44, 7, 0, Math.PI, TAU); ctx.fill();
  }
};

// ---------------------------------------------------------------- Ligar: the rescue tunnel caves in

const LIGAR = {
  sky: [[0, '#120c0a'], [0.4, '#2e1a14'], [0.75, '#6a3420'], [1, '#a2522c']], far: '#1a1512', mid: '#211b17', ground: ['#2e2924', '#100e0c'],
  gy: GY, seed: 41, stars: 40, jag: 0.8, farAmp: 90, midAmp: 30, haze: 'rgba(154, 74, 46, 0.12)',
  light: { x: 980, y: 400, color: '236, 128, 72', power: 0.95, sun: 44 }, clouds: 10, rays: 0.05
};

/**
 * A cliff of basalt columns: tall six-sided prisms, two faces of each showing, one toward the light, their tops broken
 * off at different heights. A tunnel mouth shored with timber; miners' lamps inside; `fill` 0..1 buries the mouth.
 */
function cliff(ctx, x, gy, fill = 0, lamps = 1, clock = 0) {
  const L = keyLight();
  const ld = L.x < x + 200 ? -1 : 1;
  const r = rng(91);
  // The quarry face is one flow of basalt: a lower band of tall regular columns (the colonnade), under a band of
  // small, chaotic columns (the entablature), under a capping of rubbly overburden. The sides fall away to scree.
  const x0 = x - 30;
  const x1 = x + 450;
  const cTop = gy - 250; // top of the colonnade
  // Height of the face along its length: the overburden's broken crest over the colonnade, and past either end a
  // scree slope falling concave to the floor.
  const outline = [];
  for (let xx = x0 - 170; xx <= x1 + 190; xx += 6) {
    const crest = gy - cTop + 40 + 70 * (fbm(xx * 0.006, 93, 5) + 0.5) + 10 * ridged(xx * 0.03, 94, 3);
    const d = xx < x0 ? (x0 - xx) / 170 : xx > x1 ? (xx - x1) / 190 : 0;
    outline.push([xx, gy - crest * Math.max(0, 1 - d) ** 1.7]);
  }
  const mass = () => {
    ctx.beginPath();
    outline.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
  };
  const mg = ctx.createLinearGradient(0, cTop - 110, 0, gy);
  mg.addColorStop(0, mix('#4a3f36', L.color, 0.18 * L.power));
  mg.addColorStop(0.4, '#2a231e');
  mg.addColorStop(1, '#16120f');
  ctx.fillStyle = mg;
  mass();
  ctx.fill();
  ctx.save();
  mass();
  ctx.clip();
  // Entablature: thin, crooked joints running every way, where the top of the flow cooled fast and cracked in a jumble.
  ctx.lineWidth = 1.1;
  for (let k = 0; k < 220; k++) {
    const ex = lerp(x0 - 120, x1 + 120, r());
    const ey = cTop - 8 - r() * 140;
    const a = -Math.PI / 2 + (r() - 0.5) * 1.6;
    const len = 8 + r() * 18;
    const lit = r() > 0.6;
    ctx.strokeStyle = lit ? `rgba(${L.color}, ${0.06 + 0.1 * L.power})` : 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + Math.cos(a) * len * 0.5 + (r() - 0.5) * 3, ey + Math.sin(a) * len * 0.5);
    ctx.lineTo(ex + Math.cos(a) * len, ey + Math.sin(a) * len);
    ctx.stroke();
  }
  // The scree slopes at either end: the face crumbling onto its own talus.
  for (const side of [-1, 1]) {
    const bx = side < 0 ? x0 - 170 : x1 + 190;
    const g = ctx.createLinearGradient(bx, 0, side < 0 ? x0 : x1, 0);
    g.addColorStop(0, side === ld ? `rgba(${L.color}, ${0.12 * L.power})` : 'rgba(0, 0, 0, 0.3)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(bx, side < 0 ? x0 : x1), gy - 260, 170, 260);
  }
  // The colonnade: tall six-sided prisms packed side by side. Of each, three faces show: one turned to the light,
  // one away, and the front between them. Cross-joints crack each at intervals, as it cooled.
  let cx = x0;
  while (cx < x1 - 20) {
    const w = Math.min(30 + r() * 16, x1 - cx);
    // Columns near the ends of the face are broken lower, so the colonnade frays into the scree.
    const e = Math.min(cx - x0, x1 - cx - w) / 70;
    const topY = cTop + (r() - 0.5) * 16 + Math.max(0, 1 - e) * (40 + r() * 90);
    const side = w * 0.22;
    const front = ctx.createLinearGradient(0, topY, 0, gy);
    front.addColorStop(0, '#3e352d');
    front.addColorStop(1, '#1d1814');
    ctx.fillStyle = front;
    ctx.fillRect(cx, topY, w, gy - topY);
    ctx.fillStyle = mix('#4a4038', L.color, 0.3 * L.power);
    ctx.globalAlpha = 0.85;
    ctx.fillRect(ld > 0 ? cx + w - side : cx, topY, side, gy - topY);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(ld > 0 ? cx : cx + w - side, topY, side, gy - topY);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(cx - 0.8, topY, 1.6, gy - topY);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let yy = topY + 30 + r() * 30; yy < gy - 10; yy += 40 + r() * 60) {
      const dip = (r() - 0.5) * 6;
      ctx.moveTo(cx, yy); ctx.lineTo(cx + side, yy + dip * 0.5); ctx.lineTo(cx + w - side, yy + dip); ctx.lineTo(cx + w, yy);
    }
    ctx.stroke();
    // A column now and then broken off short, its stump-end lit.
    if (r() < 0.18) {
      const by = topY + 30 + r() * 120;
      const bk = ctx.createLinearGradient(0, topY, 0, by);
      bk.addColorStop(0, '#1d1814');
      bk.addColorStop(1, '#2a231d');
      ctx.fillStyle = bk;
      ctx.fillRect(cx, topY, w, by - topY);
      ctx.fillStyle = mix('#5a4e44', L.color, 0.4 * L.power);
      ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx + w * 0.5, by - 5); ctx.lineTo(cx + w, by); ctx.lineTo(cx + w * 0.5, by + 3); ctx.closePath(); ctx.fill();
    }
    cx += w;
  }
  // The entablature overhangs the colonnade a little: a band of shadow under it.
  const sh = ctx.createLinearGradient(0, cTop - 4, 0, cTop + 40);
  sh.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
  sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sh;
  ctx.fillRect(x0, cTop - 4, x1 - x0, 44);
  texture(ctx, 'rock', 0.55, { x: x0 - 160, y: cTop - 140, w: x1 - x0 + 340, h: gy - cTop + 140, ox: x, oy: gy, scale: 0.9 });
  ctx.restore();
  // The crest catches the light.
  ctx.strokeStyle = `rgba(${L.color}, ${0.15 + 0.35 * L.power})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  outline.forEach(([px, py], k) => (k ? ctx.lineTo(px, py + 1) : ctx.moveTo(px, py + 1)));
  ctx.stroke();
  // Talus: broken column pieces piled at the foot of each end.
  heap(ctx, x0 - 50, gy, 150, 46, { base: '#2a231e', grain: 'rock', seed: 411, lumps: 10, lumpColors: ['#5a4e44', '#1d1916', '#3a322b'] });
  heap(ctx, x1 + 60, gy, 170, 52, { base: '#2a231e', grain: 'rock', seed: 412, lumps: 12, lumpColors: ['#5a4e44', '#1d1916', '#3a322b'] });
  // Tunnel mouth, shored with timber posts and a lintel.
  ctx.fillStyle = '#050403';
  ctx.beginPath();
  ctx.moveTo(x + 140, gy); ctx.lineTo(x + 140, gy - 90); ctx.quadraticCurveTo(x + 200, gy - 140, x + 260, gy - 90); ctx.lineTo(x + 260, gy);
  ctx.closePath();
  ctx.fill();
  // Miners' lamps deep inside, and the light they throw on the tunnel floor.
  alpha(ctx, lamps, () => {
    for (let i = 0; i < 3; i++) {
      const lx = x + 170 + i * 26;
      const ly = gy - 60 + (i % 2) * 6;
      const fl = 0.6 + 0.3 * Math.sin(clock * 2 + i);
      light(ctx, () => lampGlow(ctx, lx, ly, 26, '232, 190, 120', 0.45 * fl));
      ctx.fillStyle = `rgba(250, 220, 160, ${fl})`;
      ctx.fillRect(lx, ly, 3, 3);
    }
  });
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(x + 140, gy - 92, 9, 92);
  ctx.fillRect(x + 251, gy - 92, 9, 92);
  ctx.fillRect(x + 134, gy - 100, 132, 10);
  ctx.fillStyle = `rgba(${L.color}, ${0.2 + 0.3 * L.power})`;
  ctx.fillRect(x + 134, gy - 100, 132, 1.5);
  // Rubble piled over the mouth: a heap of broken basalt with blocks on it.
  if (fill > 0) {
    heap(ctx, x + 200, gy, 160, 130 * fill, { base: '#2e2722', grain: 'rock', seed: 404, lumps: Math.round(26 * fill), lumpColors: ['#5a4e44', '#1d1916', '#3a322b'] });
  }
}

const ligar = {
  id: 'unit03', name: 'Ligar', sub: 'Basalt quarry', groundY: GY, lamp: true, guide: 'local', evidenceX: 1360,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, LIGAR, clock);
    cliff(ctx, at(560, camX, 0.7), GY, 1, 0.5, clock);
    drift(ctx, 413, 50, clock, { color: '184, 160, 130', a: 0.18, vx: 10, vy: -4 });
  },
  incident(ctx, t, clock) {
    const [dx, dy] = shake(clock, held(t, 1.4, 3.0, 0.2));
    ctx.save();
    ctx.translate(dx, dy);
    scape(ctx, 0, LIGAR, clock);
    cliff(ctx, 360, GY, span(t, 1.5, 3.0), 1, clock);
    // A flash from the blast, then falling rock and dust.
    alpha(ctx, held(t, 1.3, 1.8, 0.15) * 0.6, () => { ctx.fillStyle = '#e8d8b0'; ctx.fillRect(0, 0, W, H); });
    const r = rng(77);
    for (let i = 0; i < 24; i++) {
      const u = win(t, 1.4 + r() * 0.8, 2.6 + r() * 0.6);
      const bx = 380 + r() * 360;
      const bs = 10 + r() * 16;
      if (u > 0 && u < 1) block(ctx, bx, lerp(GY - 340, GY - 10, u * u), bs, '#5a4e44', '#1d1916', '#3a322b', 700 + i);
    }
    // Dust boiling out of the cave-in, rolling up and out along the ground.
    alpha(ctx, held(t, 1.6, 5.2, 0.6), () => {
      const k = Math.max(0, t - 1.6);
      for (let i = 0; i < 12; i++) {
        const px = 420 + i * 36 + Math.sin(i * 2.7) * 20 + k * (i - 5) * 9;
        const py = GY - 30 - k * (12 + (i % 4) * 8);
        const rad = 40 + k * 26 + (i % 3) * 14;
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, 'rgba(130, 108, 88, 0.45)');
        g.addColorStop(0.6, 'rgba(110, 92, 76, 0.22)');
        g.addColorStop(1, 'rgba(110, 92, 76, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
    });
    ctx.restore();
  },
  evidence(ctx, sx, gy, rev) {
    // A basalt boulder with one face cut flat and smooth as glass.
    boulder(ctx, sx - 22, gy, 84, 76, { seed: 33, base: '#2e2722' });
    const g = ctx.createLinearGradient(sx + 10, gy - 70, sx + 56, gy);
    g.addColorStop(0, '#5a5650');
    g.addColorStop(0.5, '#1a1816');
    g.addColorStop(1, '#3a3632');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx + 10, gy - 70); ctx.lineTo(sx + 54, gy - 56); ctx.lineTo(sx + 54, gy); ctx.lineTo(sx + 10, gy);
    ctx.closePath();
    ctx.fill();
    alpha(ctx, rev, () => {
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx + 18, gy - 60); ctx.lineTo(sx + 46, gy - 14); ctx.stroke();
    });
  }
};

// ---------------------------------------------------------------- Bellows: jammed tanks and one that stays hot

const BELLOWS = {
  sky: [[0, '#1e2228'], [0.5, '#4a4e56'], [0.85, '#7a7c80'], [1, '#8e8c88']], far: '#4a4e54', mid: '#5a5e62', ground: ['#3c3833', '#15130f'],
  gy: GY, seed: 51, stars: 0, farAmp: 24, midAmp: 14, haze: 'rgba(220, 226, 232, 0.18)',
  light: { x: 620, y: 170, color: '236, 234, 228', power: 0.65 }, clouds: 14, rays: 0.04
};

/**
 * A fuel tank on the cloud-deck rig: a pressure vessel on a skirt, frosted where the cold fuel chills it, with a dial
 * gauge on its face. `needle` 0..1 is the pressure; `wobble` shakes it as the pressure climbs.
 */
function fuelTank(ctx, x, gy, s, needle, wobble = 0, clock = 0) {
  const L = keyLight();
  const w = 90 * s;
  const h = 150 * s;
  const b = 1 + wobble * 0.04 * Math.sin(clock * 40);
  const cy = gy - 18 * s - h / 2;
  footShadow(ctx, x - w * 0.45, x + w * 0.45, gy, h, 0.45);
  // The skirt it stands on.
  ctx.fillStyle = cylGrad(ctx, x - w * 0.36, x + w * 0.36, '#2a2622');
  ctx.fillRect(x - w * 0.36, gy - 20 * s, w * 0.72, 20 * s);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(x - 6 * s, gy - 14 * s, 12 * s, 14 * s);
  // The vessel: a cylinder with rounded heads, shaded round.
  const vessel = () => {
    const rw = (w / 2) * b;
    const rh = rw * 0.75;
    ctx.beginPath();
    ctx.moveTo(x - rw, cy - h / 2 + rh);
    ctx.ellipse(x, cy - h / 2 + rh, rw, rh, 0, Math.PI, TAU);
    ctx.lineTo(x + rw, cy + h / 2 - rh);
    ctx.ellipse(x, cy + h / 2 - rh, rw, rh, 0, 0, Math.PI);
    ctx.closePath();
  };
  ctx.fillStyle = cylGrad(ctx, x - w / 2, x + w / 2, mix('#7a7368', L.color, 0.15 * L.power), { spec: 0.8 });
  vessel();
  ctx.fill();
  ctx.save();
  vessel();
  ctx.clip();
  // A weld seam round its middle and frost crusted thickest low down where the fuel sits.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.ellipse(x, cy + h * 0.12, w / 2, w * 0.08, 0, 0, Math.PI); ctx.stroke();
  const fg = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
  fg.addColorStop(0, 'rgba(236, 240, 244, 0.05)');
  fg.addColorStop(1, 'rgba(236, 240, 244, 0.5)');
  ctx.fillStyle = fg;
  ctx.fillRect(x - w, cy - h / 2, w * 2, h);
  texture(ctx, 'snow', 0.9, { x: x - w / 2, y: cy - h / 2, w, h, ox: x, oy: gy, scale: 0.5 });
  ctx.restore();
  // A gauge: bezel, face, red band, needle.
  const gyy = cy - h * 0.05;
  const gr = 16 * s;
  ctx.fillStyle = '#3a3631';
  ctx.beginPath(); ctx.arc(x, gyy, gr + 3 * s, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d8d2c4';
  ctx.beginPath(); ctx.arc(x, gyy, gr, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = Math.max(0.6, s);
  for (let i = 0; i <= 8; i++) {
    const a = lerp(Math.PI * 0.8, Math.PI * 2.2, i / 8);
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * gr * 0.75, gyy + Math.sin(a) * gr * 0.75); ctx.lineTo(x + Math.cos(a) * gr * 0.92, gyy + Math.sin(a) * gr * 0.92); ctx.stroke();
  }
  ctx.strokeStyle = C.danger;
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.arc(x, gyy, gr * 0.82, Math.PI * 1.85, Math.PI * 2.2); ctx.stroke();
  const a = lerp(Math.PI * 0.8, Math.PI * 2.2, needle);
  ctx.strokeStyle = '#15130f';
  ctx.lineWidth = Math.max(1, 1.8 * s);
  ctx.beginPath(); ctx.moveTo(x, gyy); ctx.lineTo(x + Math.cos(a) * gr * 0.8, gyy + Math.sin(a) * gr * 0.8); ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath(); ctx.ellipse(x - gr * 0.3, gyy - gr * 0.45, gr * 0.4, gr * 0.15, -0.4, 0, TAU); ctx.fill();
}

/** The small gas cylinder left behind: warm to the touch, so the frost has melted in a ring round it. */
function warmCyl(ctx, sx, gy, rev, clock) {
  ctx.fillStyle = 'rgba(46, 42, 38, 1)';
  ctx.beginPath(); ctx.ellipse(sx, gy, 60, 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(70, 62, 54, 0.6)';
  ctx.beginPath(); ctx.ellipse(sx, gy, 36, 6, 0, 0, TAU); ctx.fill();
  footShadow(ctx, sx - 18, sx + 18, gy, 80, 0.4);
  ctx.fillStyle = cylGrad(ctx, sx - 18, sx + 18, '#6a5440');
  ctx.beginPath();
  ctx.moveTo(sx - 18, gy);
  ctx.lineTo(sx - 18, gy - 66);
  ctx.quadraticCurveTo(sx - 18, gy - 80, sx, gy - 80);
  ctx.quadraticCurveTo(sx + 18, gy - 80, sx + 18, gy - 66);
  ctx.lineTo(sx + 18, gy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(sx - 18, gy - 58, 36, 3);
  // The valve and its guard.
  ctx.fillStyle = '#26221e';
  ctx.fillRect(sx - 6, gy - 90, 12, 10);
  ctx.strokeStyle = '#3a3631';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx, gy - 92, 9, Math.PI, TAU); ctx.stroke();
  heatLines(ctx, sx, gy - 92, 40, 70, clock, 0.15 + 0.3 * rev);
}

const bellows = {
  id: 'unit04', name: 'Bellows', sub: 'Cloud-deck fuel rig', groundY: GY, guide: 'local', evidenceX: 1380,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, BELLOWS, clock);
    for (let i = 0; i < 3; i++) fuelTank(ctx, at(760 + i * 130, camX, 0.85), GY - 10, 0.7, 0.92);
    drift(ctx, 512, 90, clock, { color: '236, 240, 244', a: 0.35, vx: -40, vy: 14 });
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, BELLOWS, clock);
    const press = span(t, 0.6, 3.6);
    for (let i = 0; i < 4; i++) fuelTank(ctx, 220 + i * 180, GY, 1, lerp(0.2, 0.95, press), press, clock);
    // A hooded figure jams the main valve wheel with a bar, then sets down a small cylinder and goes.
    const fx = t < 2.6 ? 1000 : lerp(1000, 1400, win(t, 2.6, 4.2));
    const vx = 960;
    // The main valve: a stem out of the deck, a hand wheel with spokes.
    pipe(ctx, [[vx - 200, GY - 40], [vx, GY - 40], [vx, GY]], 7, { base: '#4a453e' });
    ctx.fillStyle = cylGrad(ctx, vx - 5, vx + 5, '#3a3631');
    ctx.fillRect(vx - 5, GY - 92, 10, 52);
    ctx.strokeStyle = '#5b554c';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(vx, GY - 92, 22, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.moveTo(vx + Math.cos(a) * 22, GY - 92 + Math.sin(a) * 22); ctx.lineTo(vx - Math.cos(a) * 22, GY - 92 - Math.sin(a) * 22); }
    ctx.stroke();
    ctx.strokeStyle = `rgba(${keyLight().color}, 0.4)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(vx, GY - 94, 22, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
    alpha(ctx, win(t, 1.2, 1.5), () => pipe(ctx, [[vx - 34, GY - 112], [vx + 34, GY - 72]], 3, { base: '#8a8274', flanges: false }));
    alpha(ctx, win(t, 2.2, 2.5), () => warmCyl(ctx, 1060, GY, 0.6, clock));
    person(ctx, fx, GY, 0.62, { kind: 'hood', pose: t < 2.6 ? (t > 1.9 ? 'crouch' : 'point') : 'walk', phase: t * 7, f: t < 2.6 ? -1 : 1, clock });
    drift(ctx, 513, 90, clock, { color: '236, 240, 244', a: 0.35, vx: -40, vy: 14 });
  },
  evidence: warmCyl
};

export const WORLDS_A = { erebus, unit01: tallow, unit02: lanternfall, unit03: ligar, unit04: bellows };
export { GY, shade, clamp01 };
/** Props and settings the story shots (`plots-a.js`) reuse. */
export const PROPS_A = { EREBUS, tower, shieldArc, TALLOW, refinery, saltBin, hopperCrystal, LANTERN, lighthouse, LIGAR, cliff, BELLOWS, fuelTank, warmCyl };

/**
 * cutscene/worlds-c.js — arrival cutscenes for Brinewire, Quicklight, Lodestone, Thornmere and Cinder Halo.
 */

import {
  C, W, H, TAU, win, span, lerp, alpha, rng, person, fifthMark, block, heatLines, drift, held, shake, keyLight, mix, texture, clamp01
} from './kit.js';
import { scape, at } from './scape.js';
import {
  building, stack, lattice, truss, pipe, barrel, crate, dome, smoke, cylGrad, weather, footShadow, lampGlow, tone, heap
} from './props.js';
import { light } from './shot.js';

const GY = 560;

// ---------------------------------------------------------------- Brinewire: power taps on the salt pools

const BRINE = {
  sky: [[0, '#0a0c0e'], [0.45, '#1a1e22'], [0.8, '#4a4640'], [1, '#7a6a56']], far: '#181a1a', mid: '#202222', ground: ['#5a5650', '#1d1b18'],
  gy: GY, seed: 111, stars: 70, farAmp: 14, midAmp: 8,
  light: { x: 700, y: 420, color: '226, 196, 150', power: 0.75, sun: 40 }, clouds: 9, rays: 0.05
};

/**
 * A transmission pylon: a tapering lattice tower with a crossarm truss near the top, a peak for the earth wire, and
 * strings of glass insulator discs hanging from the arm ends, where the cables hang (x ± 40, gy - 226).
 */
function pylon(ctx, x, gy) {
  const L = keyLight();
  lattice(ctx, x, gy, 64, 252, { color: '#2a2826', bays: 8, wTop: 12 });
  // The crossarm: a shallow truss either side, braced back to the tower.
  ctx.strokeStyle = '#2a2826';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 46, gy - 238); ctx.lineTo(x + 46, gy - 238);
  ctx.moveTo(x - 46, gy - 238); ctx.lineTo(x - 7, gy - 220); ctx.moveTo(x + 46, gy - 238); ctx.lineTo(x + 7, gy - 220);
  ctx.moveTo(x - 30, gy - 238); ctx.lineTo(x - 20, gy - 230); ctx.moveTo(x + 30, gy - 238); ctx.lineTo(x + 20, gy - 230);
  ctx.moveTo(x - 6, gy - 252); ctx.lineTo(x, gy - 268); ctx.lineTo(x + 6, gy - 252);
  ctx.stroke();
  ctx.strokeStyle = `rgba(${L.color}, ${0.15 + 0.3 * L.power})`;
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(x - 46, gy - 239.5); ctx.lineTo(x + 46, gy - 239.5); ctx.stroke();
  // Insulator strings: stacked glass discs, each catching a point of light.
  for (const k of [-1, 1]) {
    const ix = x + k * 40;
    for (let i = 0; i < 4; i++) {
      const iy = gy - 236 + i * 2.6;
      ctx.fillStyle = '#4a5052';
      ctx.beginPath(); ctx.ellipse(ix, iy, 3.4, 1.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(${L.color}, 0.5)`;
      ctx.fillRect(ix - 2, iy - 0.8, 1.2, 0.8);
    }
  }
}

/** A conductor hanging in its catenary between two arm ends, with a faint glint along its upper side. */
function cable(ctx, x0, x1, y) {
  const L = keyLight();
  ctx.strokeStyle = '#2e2c2a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + 50, x1, y); ctx.stroke();
  ctx.strokeStyle = `rgba(${L.color}, ${0.15 + 0.2 * L.power})`;
  ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(x0, y - 1); ctx.quadraticCurveTo((x0 + x1) / 2, y + 49, x1, y - 1); ctx.stroke();
}

/** An electric arc at a bad joint: forked white-hot threads that jump each frame, a glow, and falling sparks. */
function sparks(ctx, x, y, clock, a = 1) {
  if (a <= 0.01) return;
  const r = rng(Math.floor(clock * 12));
  alpha(ctx, a, () => {
    light(ctx, () => lampGlow(ctx, x, y, 34, '240, 190, 110', 0.35));
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const ang = r() * TAU;
      const l = 8 + r() * 16;
      ctx.strokeStyle = 'rgba(229, 155, 36, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      let px = x;
      let py = y;
      ctx.moveTo(px, py);
      for (let k = 1; k <= 3; k++) { px = x + Math.cos(ang) * l * k / 3 + (r() - 0.5) * 6; py = y + Math.sin(ang) * l * k / 3 + (r() - 0.5) * 6; ctx.lineTo(px, py); }
      ctx.stroke();
      ctx.strokeStyle = '#fff4dc';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const u = ((clock * 1.5 + i / 6) % 1);
      ctx.fillStyle = `rgba(255, 210, 140, ${1 - u})`;
      ctx.fillRect(x + (i - 3) * 4 * u * 3, y + u * u * 60, 1.6, 1.6);
    }
  });
  ctx.lineCap = 'butt';
}

/** One cast bar at (x, gy), of the given colours: a long tapered block, top lit, end face showing. */
function castBar(ctx, x, gy, w, top, front, end) {
  const h = w * 0.3;
  const d = w * 0.2;
  ctx.fillStyle = front;
  ctx.beginPath(); ctx.moveTo(x - w / 2, gy); ctx.lineTo(x + w / 2, gy); ctx.lineTo(x + w / 2 - 2, gy - h); ctx.lineTo(x - w / 2 + 2, gy - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = top;
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 2, gy - h); ctx.lineTo(x + w / 2 - 2, gy - h); ctx.lineTo(x + w / 2 - 2 + d * 0.6, gy - h - d * 0.5); ctx.lineTo(x - w / 2 + 2 + d * 0.6, gy - h - d * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = end;
  ctx.beginPath(); ctx.moveTo(x + w / 2, gy); ctx.lineTo(x + w / 2 + d * 0.6, gy - d * 0.5); ctx.lineTo(x + w / 2 - 2 + d * 0.6, gy - h - d * 0.5); ctx.lineTo(x + w / 2 - 2, gy - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 220, 0.35)';
  ctx.fillRect(x - w / 2 + 3, gy - h - 0.5, w * 0.5, 1);
}

/** Copper bars stacked four to a row on (x, y). */
function copperBars(ctx, x, y, n) {
  const L = keyLight();
  for (let i = 0; i < n; i++) castBar(ctx, x + (i % 4) * 30 - 45, y - Math.floor(i / 4) * 9, 26, mix('#d8a070', L.color, 0.2), '#a0603a', '#6a3a20');
}

/** The salt pool along the foot of the frame: dark brine with a white crust at its edges and the sky's light on it. */
function brinePool(ctx, y, clock) {
  const L = keyLight();
  const g = ctx.createLinearGradient(0, y, 0, y + 30);
  g.addColorStop(0, mix('#3a4040', L.color, 0.2));
  g.addColorStop(1, '#1a1e1e');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, 30);
  ctx.fillStyle = 'rgba(236, 232, 220, 0.6)';
  ctx.fillRect(0, y, W, 2);
  const r = rng(1103);
  for (let i = 0; i < 18; i++) {
    const x = ((r() * W + clock * 6) % W);
    ctx.fillStyle = `rgba(${L.color}, ${0.1 + 0.15 * r()})`;
    ctx.fillRect(x, y + 6 + r() * 20, 20 + r() * 40, 1);
  }
}

/** The thieves' clamp box on the pylon feed at (x, y): a weatherproof steel case with a cable gland and a red seal. */
function clampBox(ctx, x, y) {
  ctx.fillStyle = cylGrad(ctx, x - 13, x + 13, '#4a453e');
  ctx.fillRect(x - 13, y - 17, 26, 34);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(x - 13, y - 5, 26, 1.5);
  ctx.fillStyle = '#2a2622';
  ctx.fillRect(x - 15, y - 19, 30, 3);
  ctx.fillRect(x - 3, y + 17, 6, 5);
  ctx.fillStyle = '#7a2a1a';
  ctx.fillRect(x + 6, y - 2, 4, 4);
}

const brinewire = {
  id: 'unit10', name: 'Brinewire', sub: 'Salt marsh grid', groundY: GY, lamp: true, guide: 'local', evidenceX: 1400,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, BRINE, clock);
    brinePool(ctx, GY + 20, clock);
    pylon(ctx, at(800, camX, 0.7), GY - 6);
    pylon(ctx, at(1600, camX), GY);
    cable(ctx, at(800, camX, 0.7) - 40, at(1600, camX) - 40, GY - 226);
    sparks(ctx, at(1420, camX), GY - 70, clock, 0.6);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, BRINE, clock);
    brinePool(ctx, GY + 20, clock);
    pylon(ctx, 260, GY);
    pylon(ctx, 1020, GY);
    cable(ctx, 220, 980, GY - 226);
    // A clamp box goes on the pylon's feed; sparks; copper bars stack on a sled that lifts away.
    const on = win(t, 1.2, 1.5);
    alpha(ctx, on, () => {
      clampBox(ctx, 1023, GY - 73);
      pipe(ctx, [[1023, GY - 56], [1023, GY - 20], [760, GY - 20]], 2.5, { base: '#2a2826', flanges: false });
    });
    sparks(ctx, 1023, GY - 74, clock, on);
    const lift = span(t, 3.6, 5.0);
    const sy = GY - 6 - lift * 380;
    const sxx = 700 + lift * 300;
    // The sled: a steel cargo pallet on short skids.
    ctx.fillStyle = cylGrad(ctx, sxx - 80, sxx + 80, '#2e2a26');
    ctx.fillRect(sxx - 80, sy, 160, 10);
    ctx.fillStyle = '#1a1714';
    ctx.fillRect(sxx - 70, sy + 10, 20, 4);
    ctx.fillRect(sxx + 50, sy + 10, 20, 4);
    ctx.fillStyle = 'rgba(240, 210, 170, 0.25)';
    ctx.fillRect(sxx - 80, sy, 160, 1.2);
    copperBars(ctx, sxx, sy, Math.round(lerp(0, 12, span(t, 1.6, 3.4))));
    person(ctx, t < 3.6 ? 980 : lerp(980, 1360, win(t, 3.6, 5)), GY, 0.6, { kind: 'hood', pose: t < 1.4 ? 'point' : t < 3.6 ? 'stand' : 'run', phase: t * 12, f: t < 3.6 ? 1 : 1, clock });
    person(ctx, t < 3.6 ? 620 : lerp(620, 1300, win(t, 3.6, 5)), GY, 0.6, { kind: 'hood', pose: t < 3.6 ? 'stand' : 'run', phase: t * 12 + 2, f: 1, clock });
  },
  evidence(ctx, sx, gy, rev, clock) {
    // The clamp box left on a pylon leg, its lead running down into the ground.
    ctx.strokeStyle = '#2a2826';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(sx - 24, gy); ctx.lineTo(sx - 8, gy - 140); ctx.stroke();
    clampBox(ctx, sx, gy - 68);
    pipe(ctx, [[sx, gy - 46], [sx, gy]], 2.5, { base: '#2a2826', flanges: false });
    alpha(ctx, rev, () => fifthMark(ctx, sx, gy - 68, 9, C.rust, 2));
  }
};

// ---------------------------------------------------------------- Quicklight: dust in the vents, towers running hot

const QUICK = {
  sky: [[0, '#0e0c0a'], [0.45, '#2a2018'], [0.8, '#6a4a2a'], [1, '#9a6a3a']], far: '#1a1612', mid: '#221d18', ground: ['#3a342e', '#14120f'],
  gy: GY, seed: 121, stars: 40, farAmp: 30, midAmp: 14,
  light: { x: 350, y: 400, color: '236, 172, 100', power: 0.9, sun: 36 }, clouds: 9, rays: 0.055
};

/**
 * A fuel tower: a riveted steel column with stiffening bands and a cage ladder, a railed platform on top with its vent
 * stacks, a temperature gauge strip down its side, and vent smoke that grows thicker and darker the hotter it runs.
 */
function fuelTower(ctx, x, gy, heat, clock) {
  footShadow(ctx, x - 44, x + 44, gy, 300, 0.45);
  const col = () => { ctx.beginPath(); ctx.moveTo(x - 42, gy); ctx.lineTo(x - 38, gy - 300); ctx.lineTo(x + 38, gy - 300); ctx.lineTo(x + 42, gy); ctx.closePath(); };
  ctx.fillStyle = cylGrad(ctx, x - 42, x + 42, '#3a332c', { spec: 0.6 });
  col();
  ctx.fill();
  ctx.save();
  col();
  ctx.clip();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  for (let i = 1; i < 8; i++) ctx.fillRect(x - 44, gy - i * 38, 88, 3);
  ctx.fillStyle = 'rgba(240, 210, 170, 0.12)';
  for (let i = 1; i < 8; i++) ctx.fillRect(x - 44, gy - i * 38 - 1.5, 88, 1.5);
  weather(ctx, x - 44, gy - 300, 88, 300, 1, Math.round(x / 7) % 50 + 1);
  // Heat-scorch round the vent at the top, darker as it runs hotter.
  const sg = ctx.createLinearGradient(0, gy - 300, 0, gy - 200);
  sg.addColorStop(0, `rgba(20, 12, 8, ${0.3 + 0.4 * heat})`);
  sg.addColorStop(1, 'rgba(20, 12, 8, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(x - 44, gy - 300, 88, 100);
  ctx.restore();
  // Cage ladder up the dark side.
  ctx.strokeStyle = '#1a1612';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 30, gy - 10); ctx.lineTo(x - 28, gy - 296); ctx.moveTo(x - 22, gy - 10); ctx.lineTo(x - 20, gy - 296);
  for (let y = gy - 14; y > gy - 296; y -= 7) { ctx.moveTo(x - 30, y); ctx.lineTo(x - 22, y); }
  ctx.stroke();
  // Top platform: deck, rail, stanchions, and two vent stacks.
  stack(ctx, x - 14, gy - 316, 12, 34, { base: '#2a241e', bands: 2, ladder: false, seed: 5 });
  stack(ctx, x + 16, gy - 316, 10, 26, { base: '#2a241e', bands: 2, ladder: false, seed: 6 });
  ctx.fillStyle = '#1d1b18';
  ctx.fillRect(x - 50, gy - 316, 100, 8);
  ctx.fillStyle = 'rgba(240, 210, 170, 0.25)';
  ctx.fillRect(x - 50, gy - 316, 100, 1.2);
  ctx.strokeStyle = '#1d1b18';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 50, gy - 330); ctx.lineTo(x + 50, gy - 330);
  for (let k = -50; k <= 50; k += 25) { ctx.moveTo(x + k, gy - 316); ctx.lineTo(x + k, gy - 330); }
  ctx.moveTo(x - 38, gy - 308); ctx.lineTo(x - 50, gy - 300); ctx.moveTo(x + 38, gy - 308); ctx.lineTo(x + 50, gy - 300);
  ctx.stroke();
  // The temperature gauge: a sealed strip in a bracket down the column's side.
  ctx.fillStyle = '#0c0b09';
  ctx.fillRect(x + 48, gy - 260, 14, 220);
  ctx.strokeStyle = '#3c3833';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 47, gy - 261, 16, 222);
  ctx.beginPath(); ctx.moveTo(x + 40, gy - 250); ctx.lineTo(x + 47, gy - 250); ctx.moveTo(x + 40, gy - 50); ctx.lineTo(x + 47, gy - 50); ctx.stroke();
  ctx.fillStyle = heat > 0.75 ? C.danger : C.amber;
  ctx.fillRect(x + 50, gy - 42 - 216 * heat, 10, 216 * heat);
  // Vent smoke, heavier as it runs hotter.
  smoke(ctx, Math.round(x) % 97 + 1210, x - 14, gy - 350, clock, { color: '84, 74, 66', a: 0.2 + 0.4 * heat, rise: 220, drift: 70, n: 12, size: 16 + 14 * heat, lit: 0.5 });
  if (heat > 0.5) heatLines(ctx, x, gy - 300, 80, 80, clock, 0.3 * heat);
}

const quicklight = {
  id: 'unit11', name: 'Quicklight', sub: 'Fuel towers', groundY: GY, lamp: true, guide: 'local', evidenceX: 1380,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, QUICK, clock);
    fuelTower(ctx, at(820, camX, 0.6), GY - 10, 0.9, clock);
    fuelTower(ctx, at(1560, camX), GY, 0.85, clock);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, QUICK, clock);
    // A hooded figure on the tower top shakes dust into the vent; the tower's heat climbs fast.
    fuelTower(ctx, 360, GY, lerp(0.25, 0.95, span(t, 2.0, 4.0)), clock);
    fuelTower(ctx, 820, GY, 0.25, clock);
    const fx = t < 2.4 ? 360 : lerp(360, 500, win(t, 2.4, 3.6));
    person(ctx, fx, GY - 316, 0.5, { kind: 'hood', pose: t < 2.4 ? 'point' : 'walk', phase: t * 7, f: 1, clock });
    for (let i = 0; i < 12; i++) {
      const u = win(t, 0.8 + i * 0.1, 1.5 + i * 0.1);
      if (u > 0 && u < 1) {
        ctx.fillStyle = `rgba(150, 140, 124, ${0.7 * (1 - u * 0.5)})`;
        ctx.beginPath(); ctx.arc(386 + Math.sin(i * 3) * 8 + u * 6, GY - 352 + u * 40, 2 + u * 5, 0, TAU); ctx.fill();
      }
    }
  },
  evidence(ctx, sx, gy, rev) {
    // A small grey drift of dust swept out of a vent grate.
    // The vent's grate: a steel frame with angled louvres, dark behind them.
    ctx.fillStyle = cylGrad(ctx, sx - 40, sx + 40, '#3a342e');
    ctx.fillRect(sx - 40, gy - 30, 80, 30);
    ctx.fillStyle = '#0c0b09';
    ctx.fillRect(sx - 34, gy - 26, 68, 22);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#4a443c';
      ctx.beginPath(); ctx.moveTo(sx - 34, gy - 26 + i * 4); ctx.lineTo(sx + 34, gy - 26 + i * 4); ctx.lineTo(sx + 34, gy - 23 + i * 4); ctx.lineTo(sx - 34, gy - 24 + i * 4); ctx.closePath(); ctx.fill();
    }
    alpha(ctx, 0.5 + 0.5 * rev, () => {
      heap(ctx, sx + 50, gy, 70, 10, { base: '#8a8274', grain: 'grit', seed: 1121, lumps: 0 });
      ctx.fillStyle = 'rgba(138, 130, 116, 0.6)';
      ctx.fillRect(sx - 34, gy - 6, 68, 2);
    });
  }
};

// ---------------------------------------------------------------- Lodestone: the sorting magnet and the drums

const LODE = {
  sky: [[0, '#120a08'], [0.4, '#341a10'], [0.75, '#7a3a1e'], [1, '#b2582a']], far: '#2a1610', mid: '#351c12', ground: ['#4a2c1e', '#1a100a'],
  gy: GY, seed: 131, stars: 30, jag: 1.0, farAmp: 160, midAmp: 60,
  light: { x: 640, y: 330, color: '244, 140, 76', power: 0.95, sun: 40 }, clouds: 7, rays: 0.06
};

/** A steel drum standing at (x, gy): grey for iron ore, tan-painted for the rest. */
function drum(ctx, x, gy, iron) {
  barrel(ctx, x, gy, 32, 44, { base: iron ? '#4a453e' : '#6a5a40', seed: iron ? 31 : 32 });
}

/**
 * The sorting crane: a lattice mast with a cab, a jib truss with a counterweight behind, a trolley at armX and a
 * lifting magnet on its cable at height `hook`, a round slab with an amber lamp that shows it is switched on.
 */
function crane(ctx, x, gy, armX, hook) {
  const L = keyLight();
  lattice(ctx, x, gy, 34, 354, { color: '#26201a', wTop: 26, bays: 12 });
  // Cab under the jib.
  ctx.fillStyle = '#3a2e24';
  ctx.fillRect(x - 22, gy - 352, 44, 26);
  ctx.fillStyle = 'rgba(229, 190, 120, 0.5)';
  ctx.fillRect(x + 4, gy - 346, 14, 10);
  // The jib, out to the trolley and a little past it; a short counter-jib with its weight behind.
  const jEnd = Math.max(armX + 60, x + 120);
  truss(ctx, x - 14, gy - 354, jEnd, gy - 354, 18, { color: '#26201a' });
  truss(ctx, x - 90, gy - 354, x - 14, gy - 354, 14, { color: '#26201a' });
  ctx.fillStyle = cylGrad(ctx, x - 90, x - 50, '#3a3430');
  ctx.fillRect(x - 92, gy - 352, 40, 34);
  ctx.strokeStyle = '#26201a';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, gy - 400); ctx.lineTo(jEnd, gy - 372); ctx.moveTo(x, gy - 400); ctx.lineTo(x - 90, gy - 372); ctx.moveTo(x - 6, gy - 372); ctx.lineTo(x, gy - 400); ctx.lineTo(x + 6, gy - 372); ctx.stroke();
  // Trolley and cable.
  ctx.fillStyle = '#3c3833';
  ctx.fillRect(armX - 10, gy - 340, 20, 8);
  ctx.strokeStyle = '#3c3833';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(armX - 3, gy - 332); ctx.lineTo(armX - 3, hook - 30); ctx.moveTo(armX + 3, gy - 332); ctx.lineTo(armX + 3, hook - 30); ctx.stroke();
  // The magnet: chains to a round slab, its lamp lit.
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(armX, hook - 30); ctx.lineTo(armX - 34, hook - 18); ctx.moveTo(armX, hook - 30); ctx.lineTo(armX + 34, hook - 18); ctx.stroke();
  ctx.fillStyle = cylGrad(ctx, armX - 44, armX + 44, '#5b554c');
  ctx.fillRect(armX - 44, hook - 18, 88, 16);
  ctx.fillStyle = mix('#7a7268', L.color, 0.3);
  ctx.beginPath(); ctx.ellipse(armX, hook - 18, 44, 5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a2622';
  ctx.beginPath(); ctx.ellipse(armX, hook - 2, 44, 4, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = C.amber;
  ctx.beginPath(); ctx.arc(armX, hook - 10, 3, 0, TAU); ctx.fill();
  light(ctx, () => lampGlow(ctx, armX, hook - 10, 10, '229, 155, 36', 0.35));
}

const lodestone = {
  id: 'unit12', name: 'Lodestone', sub: 'Iron canyon', groundY: GY, guide: 'local', evidenceX: 1400,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, LODE, clock);
    crane(ctx, at(900, camX, 0.6), GY - 10, at(1100, camX, 0.6), GY - 130);
    for (let i = 0; i < 4; i++) drum(ctx, at(1600 + i * 40, camX), GY, i % 2);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, LODE, clock);
    // The magnet swings over a row of drums, lifts the iron ones, drops them in a crate; the crate goes up and away.
    const armX = lerp(420, 860, span(t, 1.8, 2.8));
    const hook = t < 1.0 ? GY - 300 : t < 1.8 ? lerp(GY - 300, GY - 48, win(t, 1.0, 1.4)) - (t > 1.4 ? win(t, 1.4, 1.8) * 200 : 0) : GY - 248 + (t > 2.8 ? win(t, 2.8, 3.2) * 120 : 0);
    crane(ctx, 200, GY, armX, hook);
    const lifted = t > 1.4;
    const dropped = t > 3.2;
    [0, 1, 2, 3, 4, 5].forEach(i => {
      const iron = i % 2 === 0;
      if (iron && lifted && !dropped) drum(ctx, armX - 30 + (i / 2) * 30, hook + 44, true);
      else if (!(iron && lifted)) drum(ctx, 340 + i * 36, GY, iron);
    });
    const up = span(t, 3.6, 5.0);
    crate(ctx, 860, GY - up * 500, 120, 70, { base: '#4a3a2a', seed: 1231, shadow: up < 0.05 });
  },
  evidence(ctx, sx, gy, rev) {
    // A drum that fell from a crate, its shipping tag hanging off it.
    ctx.save();
    ctx.translate(sx, gy - 16);
    ctx.rotate(Math.PI / 2);
    barrel(ctx, 0, 22, 32, 44, { base: '#4a453e', seed: 33 });
    ctx.restore();
    alpha(ctx, 0.4 + 0.6 * rev, () => {
      // The shipping tag on its wire: a buff card with an amber stripe.
      ctx.strokeStyle = '#5b554c'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx + 20, gy - 24); ctx.quadraticCurveTo(sx + 26, gy - 26, sx + 30, gy - 20); ctx.stroke();
      ctx.save();
      ctx.translate(sx + 34, gy - 14);
      ctx.rotate(0.2);
      ctx.fillStyle = '#cfc8b8'; ctx.fillRect(-9, -6, 18, 12);
      ctx.fillStyle = C.amber; ctx.fillRect(-5, -2, 10, 4);
      ctx.restore();
    });
  }
};

// ---------------------------------------------------------------- Thornmere: the outpost behind plastic armour

const THORN = {
  sky: [[0, '#0a0c0a'], [0.45, '#181c18'], [0.8, '#323a30'], [1, '#4a5244']], far: '#141812', mid: '#1a2016', ground: ['#262c20', '#0e100c'],
  gy: GY, seed: 141, stars: 20, farAmp: 30, midAmp: 20, haze: 'rgba(184, 190, 170, 0.14)',
  light: { x: 300, y: 260, color: '214, 218, 196', power: 0.6, sun: 28 }, clouds: 12, rays: 0.06
};

/**
 * The swamp outpost: a two-storey block with a watch-room on its roof, and `plates` (0..12) of the grey composite armour
 * plates bolted over its front, six to a row, each with a moulded rim, bolt heads and swamp grime.
 */
function outpost(ctx, x, gy, plates) {
  const L = keyLight();
  const R = rng(1400);
  // The hut stands on timber piles above the waterline, so the walls start a little above the ground.
  const lift = 22;
  const top = gy - lift - 186;
  footShadow(ctx, x - 10, x + 350, gy, 200, 0.45);
  for (let i = 0; i < 8; i++) {
    const px = x + 8 + i * 46 + (R() - 0.5) * 6;
    const g = ctx.createLinearGradient(px - 5, 0, px + 5, 0);
    g.addColorStop(0, '#2c2820'); g.addColorStop(1, '#14120e');
    ctx.fillStyle = g;
    ctx.fillRect(px - 5, gy - lift - 2, 10, lift + 8);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(px - 5, gy - 4, 10, 3);
  }
  // Cross braces between the piles.
  ctx.strokeStyle = '#1a1814';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) { const px = x + 8 + i * 46; ctx.moveTo(px, gy - lift + 2); ctx.lineTo(px + 46, gy - 2); }
  ctx.stroke();
  building(ctx, x + 140, top, 60, 52, { base: '#2a2e26', roof: 'flat', windows: [1, 2], lit: 0.5, seed: 1401, depth: 12, fittings: true, wear: 1 });
  building(ctx, x, gy - lift, 340, 186, { base: '#262a22', roof: 'flat', windows: [2, 6], lit: 0.4, seed: 1402, depth: 26, fittings: false, wear: 1.2 });
  // Plates bolted over the walls: each hangs slightly askew and overlaps its neighbour, with a shadow behind it.
  const PR = rng(1420);
  const jit = [];
  for (let i = 0; i < 12; i++) jit.push([(PR() - 0.5) * 5, (PR() - 0.5) * 4, (PR() - 0.5) * 0.035, (PR() - 0.5) * 0.16]);
  for (let i = 0; i < 12; i++) {
    if (i >= plates) break;
    const [jx, jy, rot, tint] = jit[i];
    const px = x + (i % 6) * 56 + 1 + jx;
    const py = top + Math.floor(i / 6) * 92 + 2 + jy;
    const w = 60;
    const h = 92;
    ctx.save();
    ctx.translate(px + w / 2, py + h / 2);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, mix(tone('#6a6a5c', tint), L.color, 0.2 * L.power));
    g.addColorStop(1, tone('#4a4a40', tint));
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.save();
    ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
    weather(ctx, -w / 2, -h / 2, w, h, 0.9, 1410 + i);
    // Swamp water and algae have stained the lower edge of each plate.
    const s = ctx.createLinearGradient(0, h / 2 - 30, 0, h / 2);
    s.addColorStop(0, 'rgba(40, 46, 30, 0)');
    s.addColorStop(1, 'rgba(40, 46, 30, 0.45)');
    ctx.fillStyle = s;
    ctx.fillRect(-w / 2, h / 2 - 30, w, 30);
    ctx.restore();
    ctx.fillStyle = `rgba(${L.color}, 0.2)`;
    ctx.fillRect(-w / 2, -h / 2, w, 1.5);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(-w / 2, h / 2 - 1.5, w, 1.5);
    [[-22, -38], [22, -38], [-22, 38], [22, 38]].forEach(([bx, by]) => {
      ctx.fillStyle = '#1a1a16';
      ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(220, 210, 180, 0.25)';
      ctx.beginPath(); ctx.arc(bx - 0.7, by - 0.7, 1, 0, TAU); ctx.fill();
    });
    ctx.restore();
  }
  // A shallow corrugated roof overhangs the walls.
  const ry = top - 4;
  const rg = ctx.createLinearGradient(0, ry - 16, 0, ry + 4);
  rg.addColorStop(0, mix('#3a3c34', L.color, 0.25 * L.power));
  rg.addColorStop(1, '#1c1e1a');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(x - 16, ry + 4); ctx.lineTo(x + 6, ry - 14); ctx.lineTo(x + 334, ry - 14); ctx.lineTo(x + 356, ry + 4); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let rx = x - 10; rx < x + 352; rx += 7) { const k = (rx - x + 16) / 372; ctx.moveTo(rx, ry + 4); ctx.lineTo(x + 6 + k * 328, ry - 14); }
  ctx.stroke();
  ctx.fillStyle = `rgba(${L.color}, 0.22)`;
  ctx.fillRect(x + 6, ry - 15, 328, 1.5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - 16, ry + 4, 372, 3);
}

const thornmere = {
  id: 'unit13', name: 'Thornmere', sub: 'Swamp outpost', groundY: GY, lamp: true, guide: 'cloak', evidenceX: 1380,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, THORN, clock);
    outpost(ctx, at(1320, camX), GY, 12);
    drift(ctx, 1411, 30, clock, { color: '184, 190, 170', a: 0.12, vx: 10, vy: 0, size: 40, y0: GY - 80, y1: GY + 40 });
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, THORN, clock);
    // Hooded figures bolt plate after plate over the outpost walls until it is sealed.
    outpost(ctx, 470, GY, Math.round(lerp(0, 12, span(t, 0.6, 4.2))));
    person(ctx, 420, GY, 0.6, { kind: 'hood', pose: 'point', f: 1, clock });
    person(ctx, 860, GY, 0.6, { kind: 'hood', pose: Math.sin(clock * 3) > 0 ? 'point' : 'stand', f: -1, clock });
    drift(ctx, 1412, 30, clock, { color: '184, 190, 170', a: 0.12, vx: 10, vy: 0, size: 40, y0: GY - 80, y1: GY + 40 });
  },
  evidence(ctx, sx, gy, rev) {
    // A plate prised off the wall, lying against it: plastic outside, a dull grey core showing at its broken edge.
    ctx.save();
    ctx.translate(sx, gy);
    ctx.rotate(-0.25);
    const g = ctx.createLinearGradient(-26, -90, 26, 0);
    g.addColorStop(0, '#6a6a5c');
    g.addColorStop(1, '#4a4a40');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-26, -82); ctx.lineTo(-18, -90); ctx.lineTo(-4, -86); ctx.lineTo(8, -91); ctx.lineTo(26, -88); ctx.lineTo(26, 0); ctx.lineTo(-26, 0); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.rect(-26, -92, 52, 92); ctx.clip();
    weather(ctx, -26, -92, 52, 92, 0.8, 1431);
    ctx.restore();
    ctx.fillStyle = '#1e1e1a';
    [[-16, -76], [16, -76], [-16, -10], [16, -10]].forEach(([bx, by]) => { ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, TAU); ctx.fill(); });
    alpha(ctx, rev, () => {
      // At the broken top edge, the plate's grey metal core shows between the plastic skins.
      ctx.fillStyle = '#8a8c90';
      ctx.beginPath(); ctx.moveTo(-26, -82); ctx.lineTo(-18, -90); ctx.lineTo(-4, -86); ctx.lineTo(8, -91); ctx.lineTo(26, -88); ctx.lineTo(26, -82); ctx.lineTo(8, -85); ctx.lineTo(-4, -80); ctx.lineTo(-18, -84); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillRect(-20, -86, 40, 1);
    });
    ctx.restore();
  }
};

// ---------------------------------------------------------------- Cinder Halo: the old reactor running hot

const CINDER = {
  sky: [[0, '#060508'], [0.45, '#100e12'], [0.8, '#221c1a'], [1, '#3a2e26']], far: '#16130f', mid: '#1d1914', ground: ['#3a3631', '#100e0c'],
  gy: GY, seed: 151, stars: 90, farAmp: 24, midAmp: 12,
  light: { x: 1000, y: 140, color: '214, 196, 168', power: 0.45 }, clouds: 5, nebula: '150, 110, 96', rays: 0.02, moon: [1000, 140, 34, '#8f887b', '#15130f']
};

/**
 * The reactor station: a hyperbolic cooling tower venting steam (more the hotter it runs), a containment dome, and the
 * low turbine hall between them with a lit door.
 */
function reactor(ctx, x, gy, clock, hot = 1) {
  const L = keyLight();
  const tower = () => {
    ctx.beginPath();
    ctx.moveTo(x, gy); ctx.quadraticCurveTo(x + 50, gy - 160, x + 20, gy - 280);
    ctx.lineTo(x + 160, gy - 280); ctx.quadraticCurveTo(x + 130, gy - 160, x + 180, gy);
    ctx.closePath();
  };
  footShadow(ctx, x, x + 180, gy, 280, 0.45);
  ctx.fillStyle = cylGrad(ctx, x, x + 180, '#4a4540', { spec: 0.4 });
  tower();
  ctx.fill();
  ctx.save();
  tower();
  ctx.clip();
  // Shell rings, stains running down from the lip, and the legs and opening at its foot.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 1;
  for (let y = gy - 270; y < gy; y += 22) { ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 190, y); ctx.stroke(); }
  weather(ctx, x, gy - 280, 180, 280, 1.2, 1511);
  const st = ctx.createLinearGradient(0, gy - 280, 0, gy - 150);
  st.addColorStop(0, 'rgba(20, 18, 16, 0.5)');
  st.addColorStop(1, 'rgba(20, 18, 16, 0)');
  ctx.fillStyle = st;
  ctx.fillRect(x, gy - 280, 180, 130);
  ctx.fillStyle = '#0c0b09';
  ctx.fillRect(x, gy - 18, 180, 18);
  ctx.fillStyle = '#3a3631';
  for (let k = 0; k < 9; k++) {
    ctx.beginPath(); ctx.moveTo(x + 6 + k * 21, gy); ctx.lineTo(x + 14 + k * 21, gy - 18); ctx.lineTo(x + 18 + k * 21, gy - 18); ctx.lineTo(x + 10 + k * 21, gy); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#26221e';
  ctx.beginPath(); ctx.ellipse(x + 90, gy - 280, 70, 6, 0, 0, TAU); ctx.fill();
  smoke(ctx, 1513, x + 90, gy - 290, clock, { color: '200, 196, 186', a: 0.12 + 0.3 * hot, rise: 300, drift: 120, n: 16, size: 40, rate: 0.08, lit: 0.6 });
  // Turbine hall and containment dome.
  building(ctx, x + 200, gy, 280, 44, { base: '#2e2a26', roof: 'flat', windows: [1, 7], lit: 0.4, seed: 1515, depth: 18, wear: 1 });
  dome(ctx, x + 340, gy - 40, 120, { base: '#3a3632', lit: 0, seed: 1517 });
  heatLines(ctx, x + 340, gy - 150, 160, 60, clock, 0.25 * hot);
  ctx.fillStyle = 'rgba(229, 190, 120, 0.6)';
  ctx.fillRect(x + 300, gy - 30, 12, 18);
}

const cinderhalo = {
  id: 'unit14', name: 'Cinder Halo', sub: 'Old reactor station', groundY: GY, lamp: true, guide: 'cloak', evidenceX: 1400,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, CINDER, clock);
    reactor(ctx, at(1500, camX, 0.6), GY - 10, clock);
    drift(ctx, 1511, 60, clock, { color: '160, 150, 140', a: 0.25, vx: 12, vy: 10 });
  },
  incident(ctx, t, clock) {
    const [dx, dy] = shake(clock, 0.15 * held(t, 1.0, 5.0));
    ctx.save();
    ctx.translate(dx, dy);
    scape(ctx, 0, CINDER, clock);
    reactor(ctx, 380, GY, clock, lerp(0.4, 1, span(t, 0.5, 3)));
    // The fuel line that should feed it lies cut and dry.
    pipe(ctx, [[-10, GY - 15], [260, GY - 15]], 7, { base: '#3c3833', flanges: true, stands: GY });
    pipe(ctx, [[300, GY - 15], [400, GY - 15]], 7, { base: '#3c3833', flanges: true, stands: GY });
    for (const ex of [260, 300]) { ctx.fillStyle = '#0c0b09'; ctx.beginPath(); ctx.ellipse(ex, GY - 15, 3, 6.5, 0, 0, TAU); ctx.fill(); }
    // Hooded figures stand watch on the hall roof.
    person(ctx, 680, GY - 124, 0.42, { kind: 'hood', pose: 'stand', f: -1, clock });
    person(ctx, 760, GY - 122, 0.42, { kind: 'hood', pose: 'stand', f: 1, clock });
    ctx.restore();
  },
  evidence(ctx, sx, gy, rev) {
    // The cut end of the fuel line, its bore empty.
    pipe(ctx, [[sx - 90, gy - 16], [sx, gy - 16]], 8, { base: '#3c3833', flanges: false, stands: gy });
    ctx.fillStyle = cylGrad(ctx, sx - 4, sx + 4, '#5b554c');
    ctx.fillRect(sx - 4, gy - 30, 8, 28);
    // The cut face: bright sawn metal ring.
    ctx.fillStyle = '#9a9488';
    ctx.beginPath(); ctx.ellipse(sx + 4, gy - 16, 4, 9, 0, 0, TAU); ctx.fill();
    alpha(ctx, 0.4 + 0.6 * rev, () => { ctx.fillStyle = '#0c0b09'; ctx.beginPath(); ctx.ellipse(sx + 4, gy - 16, 2.6, 6.5, 0, 0, TAU); ctx.fill(); });
  }
};

export const WORLDS_C = { unit10: brinewire, unit11: quicklight, unit12: lodestone, unit13: thornmere, unit14: cinderhalo };

/** Props and settings the story shots (`plots-c.js`) reuse. */
export const PROPS_C = { BRINE, pylon, cable, sparks, copperBars, clampBox, QUICK, fuelTower, LODE, drum, crane, THORN, outpost, CINDER, reactor };

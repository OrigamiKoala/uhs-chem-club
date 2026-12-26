/**
 * cutscene/worlds-b.js — arrival cutscenes for Ember Reach, Mirrowen, Kettle, Teeter and Verdigris.
 */

import {
  C, W, H, TAU, win, span, lerp, alpha, rng, person, fifthMark, block, heatLines, drift, held, keyLight, mix, texture, haze, clamp01
} from './kit.js';
import { scape, at } from './scape.js';
import {
  massif, smoke, dome, pipe, building, stack, lattice, crate, barrel, heap, cylGrad, weather, footShadow, lampGlow, tone, valve, reedBed
} from './props.js';
import { light, frost } from './shot.js';

const GY = 560;

// ---------------------------------------------------------------- Ember Reach: the volcano heat is drained away

const EMBER = {
  sky: [[0, '#0e0808'], [0.45, '#2a1410'], [0.8, '#5a2414'], [1, '#8a3618']], far: '#1a120e', mid: '#221812', ground: ['#2a221c', '#0e0c0a'],
  gy: GY, seed: 61, stars: 50, farAmp: 30, midAmp: 22, haze: 'rgba(154, 74, 46, 0.14)',
  light: { x: 1000, y: 540, color: '236, 110, 46', power: 1 }, clouds: 8, rays: 0.03
};

/** The volcano: a broad cone with a vent glowing at its top, lava light in its gullies, and a plume of ash and steam. */
function volcano(ctx, x, gy, clock) {
  const { peak } = massif(ctx, x, gy, 760, 310, { seed: 61, base: '#221814', crater: 1, glow: '236, 110, 46', lava: 0.45, clock });
  smoke(ctx, 612, peak[0], peak[1] + 8, clock, { color: '70, 56, 50', a: 0.55, rise: 330, drift: 110, n: 16, size: 30, lit: 0.6 });
}

/** A shelter dome; its ports glow with the heat-lamps inside while `lit` is up. */
function shelter(ctx, x, gy, lit, seed = 5) {
  const r = 62;
  dome(ctx, x, gy, r, { base: '#3a322c', lit: 0, seed });
  const wall = r * 0.18;
  for (let i = 0; i < 4; i++) {
    const px = x - r * 0.6 + i * r * 0.4;
    const py = gy - wall - r * 0.25;
    ctx.fillStyle = `rgba(236, 170, 96, ${0.85 * lit})`;
    ctx.beginPath(); ctx.arc(px, py, Math.max(1.5, r * 0.045), 0, TAU); ctx.fill();
    if (lit > 0.02) light(ctx, () => lampGlow(ctx, px, py, 14, '236, 150, 70', 0.25 * lit));
  }
}

/** The heat pipe along the ground, with pulses of heat running along it from x0 toward x1. */
/**
 * The heat pipe along the ground on its stands: a lagged pipe with clamp bands, the heat in it showing as a dull glow
 * that travels from x0 toward x1 (stopping at `stopAt`).
 */
function heatPipe(ctx, x0, x1, y, flow, clock, stopAt = Infinity) {
  const py = y - 5;
  pipe(ctx, [[x0, py], [x1, py]], 7, { base: '#5a4a3e', flanges: false, stands: y + 8 });
  ctx.fillStyle = '#2a221c';
  for (let x = x0 + 30; x < x1; x += 90) {
    ctx.fillRect(x, py - 8, 4, 16);
    ctx.fillStyle = 'rgba(240, 200, 160, 0.18)';
    ctx.fillRect(x, py - 8, 4, 1.5);
    ctx.fillStyle = '#2a221c';
  }
  if (flow <= 0) return;
  const len = x1 - x0;
  light(ctx, () => {
    for (let i = 0; i < 10; i++) {
      const px = x0 + (((clock * 160 + i * 110) % len) + len) % len;
      if (px > stopAt) continue;
      const g = ctx.createLinearGradient(px - 40, 0, px + 40, 0);
      g.addColorStop(0, 'rgba(229, 120, 40, 0)');
      g.addColorStop(0.5, `rgba(229, 130, 46, ${0.55 * flow})`);
      g.addColorStop(1, 'rgba(229, 120, 40, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - 40, py - 5, 80, 8);
      lampGlow(ctx, px, py, 26, '229, 120, 40', 0.12 * flow);
    }
  });
}

const ember = {
  id: 'unit05', name: 'Ember Reach', sub: 'Volcano heat pipes', groundY: GY, lamp: true, guide: 'cloak', evidenceX: 1380,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, EMBER, clock);
    volcano(ctx, at(1500, camX, 0.25), GY - 40, clock);
    heatPipe(ctx, at(-200, camX), at(2400, camX), GY + 40, 0, clock);
    shelter(ctx, at(900, camX, 0.8), GY - 4, 0.1, 6);
    drift(ctx, 612, 40, clock, { color: '120, 100, 90', a: 0.3, vx: 8, vy: 6 });
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, EMBER, clock);
    volcano(ctx, 220, GY - 20, clock);
    const tapped = win(t, 2.0, 2.4);
    // Heat runs along the pipe to the shelters until the tap is set; after that it turns down into the ground.
    heatPipe(ctx, 300, 1280, GY + 20, 1, clock, tapped > 0.5 ? 720 : Infinity);
    for (let i = 0; i < 3; i++) shelter(ctx, 900 + i * 150, GY + 10, 1 - win(t, 2.6 + i * 0.5, 3.0 + i * 0.5), 7 + i);
    // The tap: a valve with a pipe going straight down.
    alpha(ctx, tapped, () => {
      pipe(ctx, [[723, GY + 22], [723, H + 20]], 6, { base: '#4a453e', flanges: false });
      valve(ctx, 723, GY + 14, 1, { base: '#5b554c' });
      light(ctx, () => {
        for (let i = 0; i < 4; i++) {
          const py = GY + 40 + ((clock * 120 + i * 30) % 100);
          const g = ctx.createLinearGradient(0, py - 14, 0, py + 14);
          g.addColorStop(0, 'rgba(229, 130, 46, 0)');
          g.addColorStop(0.5, 'rgba(229, 130, 46, 0.55)');
          g.addColorStop(1, 'rgba(229, 130, 46, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(719, py - 14, 8, 28);
        }
      });
    });
    const fx = t < 2.5 ? lerp(-60, 700, win(t, 0.3, 1.7)) : lerp(700, -80, win(t, 2.6, 4.6));
    person(ctx, fx, GY, 0.62, { kind: 'hood', pose: t > 1.7 && t < 2.5 ? 'crouch' : 'walk', phase: t * 7, f: t < 2.5 ? 1 : -1, clock });
  },
  evidence(ctx, sx, gy, rev, clock) {
    // A tap cut into the heat pipe: a tee with a valve on it, and a branch going straight down into the ground.
    pipe(ctx, [[sx - 90, gy - 20], [sx + 90, gy - 20]], 7, { base: '#5a4a3e', flanges: false, stands: gy });
    pipe(ctx, [[sx, gy - 20], [sx, gy + 6]], 6, { base: '#4a453e', flanges: false });
    ctx.fillStyle = cylGrad(ctx, sx - 12, sx + 12, '#5b554c');
    ctx.fillRect(sx - 12, gy - 30, 24, 20);
    valve(ctx, sx, gy - 42, 1.3, { base: '#5b554c' });
    heatLines(ctx, sx, gy - 4, 60, 40, clock, 0.12 + 0.25 * rev);
    alpha(ctx, rev, () => fifthMark(ctx, sx, gy - 22, 10, C.rust, 2));
  }
};

// ---------------------------------------------------------------- Mirrowen: the canals freeze round the boats

const MIRR = {
  sky: [[0, '#121418'], [0.5, '#2c3036'], [0.85, '#4e5258'], [1, '#64666a']], far: '#1e2226', mid: '#262a2e', ground: ['#4a453e', '#1d1b18'],
  gy: GY, seed: 71, stars: 0, farAmp: 20, midAmp: 10,
  light: { x: 400, y: 180, color: '222, 222, 226', power: 0.6, sun: 26 }, clouds: 11, rays: 0.045
};

/** The canal town: a row of tall, narrow gabled houses, a warehouse and a church tower, lit windows here and there. */
function town(ctx, x, gy) {
  const r = rng(717);
  const shades = ['#24282d', '#2c2a27', '#2a2e33', '#302b26'];
  let bx = x;
  for (let i = 0; i < 13; i++) {
    const w = 46 + r() * 34;
    const h = 70 + r() * 80;
    if (i === 5) {
      // The church: a tower with a spire.
      building(ctx, bx, gy, 30, 190, { base: '#2a2c30', roof: 'gable', windows: [3, 1], lit: 0.2, seed: 740, depth: 8, fittings: false, wear: 0.5 });
      ctx.fillStyle = '#1e2024';
      ctx.beginPath(); ctx.moveTo(bx - 2, gy - 190); ctx.lineTo(bx + 15, gy - 262); ctx.lineTo(bx + 32, gy - 190); ctx.closePath(); ctx.fill();
      bx += 38;
      continue;
    }
    building(ctx, bx, gy, w, h, {
      base: shades[i % 4], roof: i === 8 ? 'shed' : 'gable', windows: [Math.max(2, Math.round(h / 34)), Math.max(1, Math.round(w / 26))],
      lit: 0.3, seed: 720 + i, depth: 10, fittings: i % 3 === 0, wear: 0.6
    });
    bx += w * (0.82 + r() * 0.2);
  }
  // The town lies some way off across the water: wash it back into the air.
  haze(ctx, gy - 140, 150, 'rgba(90, 94, 100, 0.22)');
}

/** The canal: water from y to y + 56, with ice spreading from the left to `ice` (a screen x). */
/**
 * The canal: still water from y to y + 56 between stone quays, mirroring what stands above it, with ice spreading from
 * the left to screen x `ice`: grey-white, crazed with cracks, its leading edge raised and catching the light.
 */
function canal(ctx, y, ice, clock) {
  const L = keyLight();
  // The far quay: dressed stone with a coping.
  ctx.fillStyle = '#34302b';
  ctx.fillRect(0, y - 10, W, 10);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  for (let x = 0; x < W; x += 34) ctx.fillRect(x, y - 10, 1.2, 10);
  ctx.fillStyle = `rgba(${L.color}, 0.25)`;
  ctx.fillRect(0, y - 10, W, 1.5);
  const wg = ctx.createLinearGradient(0, y, 0, y + 56);
  wg.addColorStop(0, '#3a4046');
  wg.addColorStop(1, '#161a1e');
  ctx.fillStyle = wg;
  ctx.fillRect(0, y, W, 56);
  // Reflection of the town and sky, where the frame is drawn untransformed.
  const m = ctx.getTransform ? ctx.getTransform() : null;
  const k = ctx.canvas && ctx.canvas.width ? ctx.canvas.width / W : 0;
  if (m && k && Math.abs(m.a - k) < 1e-6 && Math.abs(m.d - k) < 1e-6 && m.b === 0 && m.c === 0 && m.e === 0 && m.f === 0) {
    reflectRows(ctx, y, 56, clock, k);
  }
  // Wind ripples catching the sky as thin light lines.
  const r = rng(741);
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const x = ((r() * W + clock * (12 + r() * 10)) % (W + 120)) - 60;
    const yy = y + 4 + r() * 50;
    const len = 20 + r() * 60 * ((yy - y) / 56 + 0.4);
    if (x + len < ice) continue;
    ctx.strokeStyle = `rgba(${L.color}, ${0.08 + 0.1 * r()})`;
    ctx.beginPath(); ctx.moveTo(Math.max(x, ice), yy); ctx.lineTo(x + len, yy); ctx.stroke();
  }
  if (ice > 0) {
    const ix = Math.min(W + 10, ice);
    const front = (yy) => ix + Math.sin(yy * 0.4) * 5 + Math.sin(yy * 0.13 + 2) * 8;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(-10, y);
      for (let yy = y; yy <= y + 56; yy += 4) ctx.lineTo(front(yy), yy);
      ctx.lineTo(-10, y + 56);
      ctx.closePath();
    };
    const ig = ctx.createLinearGradient(0, y, 0, y + 56);
    ig.addColorStop(0, '#c4cacd');
    ig.addColorStop(1, '#8a9298');
    ctx.fillStyle = ig;
    shape();
    ctx.fill();
    ctx.save();
    shape();
    ctx.clip();
    texture(ctx, 'snow', 0.6, { x: 0, y, w: ix, h: 56, oy: y });
    // Cracks: long branching lines across the sheet.
    const cr = rng(733);
    ctx.strokeStyle = 'rgba(40, 48, 54, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < 22; i++) {
      let cx = cr() * ix;
      let cy = y + cr() * 56;
      ctx.moveTo(cx, cy);
      for (let j = 0; j < 4; j++) {
        cx += 10 + cr() * 24;
        cy += (cr() - 0.5) * 14;
        ctx.lineTo(cx, cy);
        if (cr() < 0.4) { ctx.lineTo(cx + 8, cy + (cr() - 0.5) * 16); ctx.moveTo(cx, cy); }
      }
    }
    ctx.stroke();
    ctx.restore();
    // The raised edge of the ice, lit.
    ctx.strokeStyle = 'rgba(236, 240, 244, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let yy = y; yy <= y + 56; yy += 4) (yy === y ? ctx.moveTo(front(yy), yy) : ctx.lineTo(front(yy), yy));
    ctx.stroke();
  }
  // The near quay's lip.
  ctx.fillStyle = '#3a3631';
  ctx.fillRect(0, y + 56, W, 5);
  ctx.fillStyle = `rgba(${L.color}, 0.3)`;
  ctx.fillRect(0, y + 56, W, 1.2);
}

/** The frame above y0 copied upside down into y0..y0 + h, in rows that waver, darkened like water. */
function reflectRows(ctx, y0, h, clock, k) {
  const cv = ctx.canvas;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.4;
  for (let yy = 0; yy < h; yy += 2) {
    const src = y0 - 12 - yy * 1.6;
    if (src < 2) break;
    const dx = Math.sin(yy * 0.5 + clock * 2.2) * (0.5 + yy * 0.06);
    ctx.drawImage(cv, 0, src * k, W * k, 2 * k, dx * k, (y0 + yy) * k, W * k, 2 * k);
  }
  ctx.restore();
}

/**
 * A canal workboat at (x, y), the waterline: a steel hull with a sheer and rubbing strake, tyre fenders, a cargo hatch,
 * a wheelhouse with lit windows and a mast with its stays. Afloat it rocks; frozen in, it sits fixed with a list.
 */
function boat(ctx, x, y, bobbing, clock) {
  const L = keyLight();
  const ld = L.x < x ? -1 : 1;
  const b = bobbing ? Math.sin(clock * 2 + x) * 2.5 : 0;
  const tilt = bobbing ? Math.sin(clock * 1.6 + x) * 0.015 : 0.06;
  ctx.save();
  ctx.translate(x, y + b);
  ctx.rotate(tilt);
  // Mast and stays first, behind.
  ctx.strokeStyle = '#1e1c1a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(4, -40); ctx.lineTo(4, -86); ctx.stroke();
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(4, -84); ctx.lineTo(-58, -12); ctx.moveTo(4, -84); ctx.lineTo(62, -12); ctx.moveTo(4, -70); ctx.lineTo(18, -70); ctx.stroke();
  // Hull: a sheer that rises to the bow (right), a raked stem, a rounded stern.
  const hull = () => {
    ctx.beginPath();
    ctx.moveTo(-64, -12);
    ctx.quadraticCurveTo(0, -8, 70, -18);
    ctx.lineTo(58, 8);
    ctx.quadraticCurveTo(0, 14, -56, 8);
    ctx.quadraticCurveTo(-68, 0, -64, -12);
    ctx.closePath();
  };
  const hg = ctx.createLinearGradient(0, -16, 0, 12);
  hg.addColorStop(0, mix('#3a3a38', L.color, 0.2 * L.power));
  hg.addColorStop(0.5, '#262624');
  hg.addColorStop(1, '#121212');
  ctx.fillStyle = hg;
  hull();
  ctx.fill();
  ctx.save();
  hull();
  ctx.clip();
  ctx.fillStyle = '#5a2a20';
  ctx.fillRect(-70, 4, 150, 12);
  weather(ctx, -70, -20, 150, 34, 0.8, 61);
  ctx.restore();
  // Rubbing strake and the sheer's lit edge.
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-62, -6); ctx.quadraticCurveTo(0, -2, 66, -11); ctx.stroke();
  ctx.strokeStyle = `rgba(${L.color}, ${0.25 + 0.35 * L.power})`;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-64, -12); ctx.quadraticCurveTo(0, -8, 70, -18); ctx.stroke();
  // Tyre fenders hung over the side.
  ctx.fillStyle = '#121212';
  for (const fx of [-36, -6, 24]) { ctx.beginPath(); ctx.ellipse(fx, -3, 4, 6, 0, 0, TAU); ctx.fill(); }
  // Cargo hatch forward, wheelhouse aft.
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(12, -18, 40, 7);
  ctx.fillStyle = `rgba(${L.color}, 0.2)`;
  ctx.fillRect(12, -18, 40, 1.2);
  const wh = ctx.createLinearGradient(-40, 0, -6, 0);
  wh.addColorStop(ld < 0 ? 0 : 1, mix('#5a4a3a', L.color, 0.25 * L.power));
  wh.addColorStop(ld < 0 ? 1 : 0, '#3a2e24');
  ctx.fillStyle = wh;
  ctx.fillRect(-40, -40, 34, 30);
  ctx.fillStyle = '#2a221c';
  ctx.beginPath(); ctx.moveTo(-44, -40); ctx.lineTo(-2, -40); ctx.lineTo(-4, -45); ctx.lineTo(-42, -45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(229, 190, 120, 0.7)';
  ctx.fillRect(-35, -34, 9, 8);
  ctx.fillRect(-22, -34, 9, 8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(-35, -30, 22, 1);
  ctx.restore();
}

/** A gas canister standing at (x, y) (its middle), s a scale: a steel cylinder with domed ends, a valve and a band. */
function canister(ctx, x, y, s) {
  ctx.fillStyle = cylGrad(ctx, x - 10 * s, x + 10 * s, '#7a7268');
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y - 12 * s);
  ctx.quadraticCurveTo(x - 10 * s, y - 18 * s, x, y - 18 * s);
  ctx.quadraticCurveTo(x + 10 * s, y - 18 * s, x + 10 * s, y - 12 * s);
  ctx.lineTo(x + 10 * s, y + 14 * s);
  ctx.quadraticCurveTo(x + 10 * s, y + 17 * s, x, y + 17 * s);
  ctx.quadraticCurveTo(x - 10 * s, y + 17 * s, x - 10 * s, y + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(160, 60, 40, 0.8)';
  ctx.fillRect(x - 10 * s, y - 4 * s, 20 * s, 4 * s);
  ctx.fillStyle = '#3c3833';
  ctx.fillRect(x - 3 * s, y - 24 * s, 6 * s, 7 * s);
  ctx.fillRect(x - 6 * s, y - 26 * s, 12 * s, 2.5 * s);
}

const mirrowen = {
  id: 'unit06', name: 'Mirrowen', sub: 'Shipping canals', groundY: GY, guide: 'local', evidenceX: 1400,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, MIRR, clock);
    town(ctx, at(200, camX, 0.3), GY - 90);
    canal(ctx, GY - 76, W, clock);
    boat(ctx, at(900, camX, 0.8), GY - 50, false, clock);
    boat(ctx, at(1500, camX, 0.8), GY - 50, false, clock);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, MIRR, clock);
    town(ctx, 80, GY - 90);
    const ice = lerp(-10, W + 20, span(t, 1.6, 4.4));
    canal(ctx, GY - 76, ice, clock);
    [260, 640, 1000].forEach(bx => boat(ctx, bx, GY - 50, bx > ice, clock));
    // On the quay a hooded figure tips a canister into the water, then walks off.
    const fx = t < 2.0 ? 160 : lerp(160, -100, win(t, 2.4, 4.2));
    person(ctx, fx, GY + 40, 0.62, { kind: 'hood', pose: t < 2.0 ? 'stand' : 'walk', phase: t * 7, f: t < 2.0 ? 1 : -1, clock });
    if (t < 2.2) {
      ctx.save();
      ctx.translate(200, GY - 40);
      ctx.rotate(win(t, 0.6, 1.2) * 1.6);
      canister(ctx, 0, -5, 1);
      ctx.restore();
      alpha(ctx, held(t, 1.0, 2.0, 0.2), () => {
        // The liquid gas pours out as a pale stream, boiling to vapour as it falls.
        const g = ctx.createLinearGradient(0, GY - 40, 0, GY);
        g.addColorStop(0, 'rgba(220, 226, 230, 0.8)');
        g.addColorStop(1, 'rgba(220, 226, 230, 0.2)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(213, GY - 40); ctx.quadraticCurveTo(216, GY - 20, 214, GY); ctx.lineTo(220, GY); ctx.quadraticCurveTo(220, GY - 20, 217, GY - 40); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 6; i++) {
          const u = ((clock * 0.8 + i / 6) % 1);
          ctx.fillStyle = `rgba(226, 230, 234, ${0.3 * (1 - u)})`;
          ctx.beginPath(); ctx.arc(216 + Math.sin(i * 2 + clock) * 10 * u, GY - 4 - u * 40, 6 + u * 14, 0, TAU); ctx.fill();
        }
      });
    }
  },
  evidence(ctx, sx, gy, rev) {
    // The empty canister on its side, the quay frosted where it spilled.
    ctx.fillStyle = 'rgba(200, 210, 216, 0.5)';
    ctx.beginPath(); ctx.ellipse(sx + 10, gy - 2, 70, 9, 0, 0, TAU); ctx.fill();
    frost(ctx, 1611, sx + 30, gy - 2, 40, 1);
    ctx.save();
    ctx.translate(sx - 6, gy - 14);
    ctx.rotate(Math.PI / 2);
    canister(ctx, 0, 0, 1.4);
    ctx.restore();
    alpha(ctx, rev, () => fifthMark(ctx, sx - 6, gy - 15, 8, C.rust, 2));
  }
};

// ---------------------------------------------------------------- Kettle: more iron out than ore went in

const KETTLE = {
  sky: [[0, '#0c0a0a'], [0.5, '#1e1612'], [0.85, '#3e2a1e'], [1, '#5a3a24']], far: '#17120f', mid: '#1d1713', ground: ['#2e2924', '#100e0c'],
  gy: GY, seed: 81, stars: 20, farAmp: 18, midAmp: 12,
  light: { x: 820, y: 440, color: '229, 160, 96', power: 0.75 }, clouds: 6, nebula: '140, 100, 80', rays: 0.03
};

/**
 * The foundry: a long steel-clad furnace hall with three stacks smoking, and its pouring floor open at the front, lit
 * orange by the iron running inside.
 */
function foundry(ctx, x, gy, clock) {
  for (let i = 0; i < 3; i++) stack(ctx, x + 60 + i * 110, gy - 150, 30, 190, { base: '#3a2e26', bands: 4, seed: 80 + i, ladder: i === 1 });
  for (let i = 0; i < 3; i++) {
    smoke(ctx, 801 + i, x + 60 + i * 110, gy - 340, clock, { color: '64, 54, 48', a: 0.4, rise: 200, drift: 70, n: 10, size: 16, lit: 0.4 });
  }
  building(ctx, x, gy, 360, 200, { base: '#2e2621', roof: 'shed', windows: [2, 8], lit: 0.5, seed: 811, depth: 30, fittings: true, wear: 1, litColor: '236, 150, 80' });
  // The open pouring bay: a tall doorway full of furnace light.
  const fl = 0.75 + 0.12 * Math.sin(clock * 3) + 0.06 * Math.sin(clock * 7.3);
  const dg = ctx.createLinearGradient(0, gy - 110, 0, gy);
  dg.addColorStop(0, `rgba(160, 60, 24, ${fl})`);
  dg.addColorStop(1, `rgba(250, 160, 70, ${fl})`);
  ctx.fillStyle = '#0c0806';
  ctx.fillRect(x + 140, gy - 112, 80, 112);
  ctx.fillStyle = dg;
  ctx.fillRect(x + 146, gy - 104, 68, 104);
  // Silhouette of a ladle tipping inside, and the glow spilling out over the ground.
  ctx.fillStyle = '#140c08';
  ctx.beginPath(); ctx.moveTo(x + 156, gy - 60); ctx.lineTo(x + 196, gy - 70); ctx.lineTo(x + 192, gy - 40); ctx.lineTo(x + 160, gy - 36); ctx.closePath(); ctx.fill();
  ctx.fillRect(x + 172, gy - 104, 3, 38);
  light(ctx, () => {
    lampGlow(ctx, x + 180, gy - 50, 120, '236, 120, 50', 0.25 * fl);
    const pg = ctx.createRadialGradient(x + 180, gy + 4, 0, x + 180, gy + 4, 160);
    pg.addColorStop(0, `rgba(236, 130, 60, ${0.35 * fl})`);
    pg.addColorStop(1, 'rgba(236, 130, 60, 0)');
    ctx.fillStyle = pg;
    ctx.save();
    ctx.translate(0, gy + 4);
    ctx.scale(1, 0.2);
    ctx.fillRect(x + 20, -160, 320, 320);
    ctx.restore();
  });
}

function counter(ctx, x, y, label, val, a = 1) {
  alpha(ctx, a, () => {
    ctx.fillStyle = '#0c0b09';
    ctx.fillRect(x - 70, y - 30, 140, 60);
    ctx.strokeStyle = C.rim;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 70, y - 30, 140, 60);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.dust;
    ctx.font = '400 15px Quantico, monospace';
    ctx.fillText(label, x, y - 14);
    ctx.fillStyle = C.amber;
    ctx.font = '700 26px Quantico, monospace';
    ctx.fillText(val, x, y + 10);
  });
}

/** One pig-iron bar lying on the ground at (x, gy): a long tapered block, its top lit, its end face showing. */
function ingot(ctx, x, gy, s = 1) {
  const L = keyLight();
  const ld = L.x < x ? -1 : 1;
  const w = 30 * s;
  const h = 9 * s;
  const d = 6 * s;
  ctx.fillStyle = '#4c4844';
  ctx.beginPath(); ctx.moveTo(x - w / 2, gy); ctx.lineTo(x + w / 2, gy); ctx.lineTo(x + w / 2 - 2 * s, gy - h); ctx.lineTo(x - w / 2 + 2 * s, gy - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#8a857c', L.color, 0.3 * L.power);
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 2 * s, gy - h); ctx.lineTo(x + w / 2 - 2 * s, gy - h); ctx.lineTo(x + w / 2 - 2 * s + d * 0.6, gy - h - d * 0.5); ctx.lineTo(x - w / 2 + 2 * s + d * 0.6, gy - h - d * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ld > 0 ? '#6a655e' : '#2e2b28';
  ctx.beginPath(); ctx.moveTo(x + w / 2, gy); ctx.lineTo(x + w / 2 + d * 0.6, gy - d * 0.5); ctx.lineTo(x + w / 2 - 2 * s + d * 0.6, gy - h - d * 0.5); ctx.lineTo(x + w / 2 - 2 * s, gy - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120, 60, 30, 0.25)';
  ctx.fillRect(x - w / 2 + 4 * s, gy - h * 0.6, w * 0.3, h * 0.4);
}

/** A stack of `n` bars, laid in rows of five, each row resting across the one below. */
function ingots(ctx, x, gy, n) {
  footShadow(ctx, x - 90, x + 90, gy, 40, 0.35);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 5);
    const col = i % 5;
    ingot(ctx, x + col * 34 + (row % 2) * 17 - 70, gy - row * 12);
  }
}

const kettle = {
  id: 'unit07', name: 'Kettle', sub: 'Iron foundry', groundY: GY, lamp: true, guide: 'local', evidenceX: 1380,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, KETTLE, clock);
    foundry(ctx, at(600, camX, 0.6), GY - 10, clock);
    ingots(ctx, at(1650, camX), GY, 14);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, KETTLE, clock);
    foundry(ctx, 460, GY - 10, clock);
    // Ore goes in on the left and is counted; iron bars stack up on the right and are counted.
    const r = rng(818);
    heap(ctx, 230, GY, 220, 60, { base: '#4a3a2c', grain: 'rock', seed: 818, lumps: 14, lumpColors: ['#6a5644', '#2a2018', '#4a3a2c'] });
    for (let i = 0; i < 6; i++) block(ctx, 140 + r() * 180, GY - r() * 6, 14 + r() * 10, '#6a5644', '#2a2018', '#4a3a2c', 8180 + i);
    const n = Math.round(lerp(0, 20, span(t, 1.0, 4.2)));
    ingots(ctx, 1000, GY, n);
    counter(ctx, 240, GY - 210, 'ORE IN', '40 t', win(t, 0.4, 0.8));
    const out = Math.round(lerp(0, 50, span(t, 1.0, 4.2)));
    counter(ctx, 1040, GY - 210, 'IRON OUT', `${out} t`, win(t, 0.9, 1.3));
    alpha(ctx, win(t, 4.2, 4.5) * (0.6 + 0.4 * Math.sin(clock * 8)), () => {
      ctx.strokeStyle = C.danger; ctx.lineWidth = 3; ctx.strokeRect(966, GY - 244, 148, 68);
    });
  },
  evidence(ctx, sx, gy, rev) {
    // The foundry's shipping log, open on a crate.
    crate(ctx, sx, gy, 88, 40, { base: '#4a3a2c', seed: 71 });
    // The ledger lies open on the lid: two pages bowed up at the spine, ruled, one line struck through in red.
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(sx - 38, gy - 44, 76, 4);
    for (const side of [-1, 1]) {
      const pg = ctx.createLinearGradient(sx, 0, sx + side * 36, 0);
      pg.addColorStop(0, '#a8a090');
      pg.addColorStop(0.3, '#d8d0c0');
      pg.addColorStop(1, '#c8c0b0');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(sx, gy - 45);
      ctx.quadraticCurveTo(sx + side * 4, gy - 56, sx + side * 18, gy - 54);
      ctx.lineTo(sx + side * 36, gy - 52);
      ctx.lineTo(sx + side * 36, gy - 44);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(70, 64, 56, 0.6)';
    for (let i = 0; i < 3; i++) { ctx.fillRect(sx - 32, gy - 52 + i * 2.6, 26, 0.8); ctx.fillRect(sx + 6, gy - 52 + i * 2.6, 26, 0.8); }
    alpha(ctx, rev, () => {
      ctx.fillStyle = C.danger;
      ctx.fillRect(sx + 6, gy - 49.6, 26, 1.8);
    });
  }
};

// ---------------------------------------------------------------- Teeter: dead ponds that are still pumping

const TEETER = {
  sky: [[0, '#1a1814'], [0.45, '#3e382e'], [0.8, '#7a705e'], [1, '#a29682']], far: '#2a2620', mid: '#34302a', ground: ['#8a8274', '#3a3631'],
  gy: GY, seed: 91, stars: 0, farAmp: 16, midAmp: 8, haze: 'rgba(220, 214, 204, 0.12)',
  light: { x: 500, y: 190, color: '246, 230, 196', power: 0.85, sun: 32 }, clouds: 10, rays: 0.06
};

/**
 * An evaporation pond at (x, gy), w wide: a low earth berm with a concrete lip round a sheet of still brine, crusted
 * white with salt at its edges and mirroring the bright sky.
 */
function pond(ctx, x, gy, w) {
  const L = keyLight();
  const bg = ctx.createLinearGradient(0, gy - 12, 0, gy + 4);
  bg.addColorStop(0, '#9a9080');
  bg.addColorStop(1, '#5a544a');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(x - 14, gy + 4); ctx.lineTo(x - 4, gy - 12); ctx.lineTo(x + w + 4, gy - 12); ctx.lineTo(x + w + 14, gy + 4); ctx.closePath(); ctx.fill();
  const wg = ctx.createLinearGradient(x, 0, x + w, 0);
  wg.addColorStop(0, '#6a6e70');
  wg.addColorStop(L.x > x && L.x < x + w ? clamp01((L.x - x) / w) : 0.5, mix('#a8aaa8', L.color, 0.4));
  wg.addColorStop(1, '#5a5e60');
  ctx.fillStyle = wg;
  ctx.fillRect(x, gy - 10, w, 7);
  ctx.fillStyle = 'rgba(244, 240, 230, 0.85)';
  ctx.fillRect(x, gy - 10, w, 1.4);
  const r = rng(Math.round(w) + 919);
  for (let i = 0; i < 8; i++) {
    const cx = x + r() * w;
    ctx.fillStyle = 'rgba(244, 240, 230, 0.6)';
    ctx.fillRect(cx, gy - 5, 6 + r() * 20, 1.5);
  }
  ctx.fillStyle = '#7a7266';
  ctx.fillRect(x - 6, gy - 13, 6, 3);
  ctx.fillRect(x + w, gy - 13, 6, 3);
}

/** The cut-away under the ground: a buried pipe with product pulsing along it to a pump. */
/**
 * The cut-away under the ground: bands of soil and clay, a buried pipe with brine pulsing along it, and the pump it
 * feeds, its motor shaking and its indicator lamp lit.
 */
function underground(ctx, gy, a, clock, x0 = 120, x1 = 1160) {
  alpha(ctx, a, () => {
    const sg = ctx.createLinearGradient(0, gy + 14, 0, H);
    sg.addColorStop(0, '#3a3228');
    sg.addColorStop(0.3, '#2a241e');
    sg.addColorStop(1, '#100e0c');
    ctx.fillStyle = sg;
    ctx.fillRect(0, gy + 14, W, H);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, gy + 14, W, H); ctx.clip();
    const r = rng(881);
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = `rgba(${k % 2 ? '90, 76, 60' : '0, 0, 0'}, 0.18)`;
      ctx.beginPath();
      ctx.moveTo(0, gy + 30 + k * 30);
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, gy + 30 + k * 30 + Math.sin(x * 0.01 + k) * 5 + r() * 3);
      ctx.lineTo(W, gy + 44 + k * 30);
      ctx.lineTo(0, gy + 44 + k * 30);
      ctx.closePath();
      ctx.fill();
    }
    texture(ctx, 'grit', 0.7, { y: gy + 14, h: H - gy, oy: gy });
    ctx.restore();
    // The cut edge of the ground, lit.
    ctx.fillStyle = 'rgba(244, 230, 200, 0.3)';
    ctx.fillRect(0, gy + 14, W, 1.5);
    pipe(ctx, [[x0, gy + 67], [x1, gy + 67]], 8, { base: '#4a453e', flanges: true });
    light(ctx, () => {
      for (let i = 0; i < 9; i++) {
        const px = x0 + ((clock * 140 + i * 120) % (x1 - x0));
        const g = ctx.createLinearGradient(px - 24, 0, px + 24, 0);
        g.addColorStop(0, 'rgba(220, 214, 196, 0)');
        g.addColorStop(0.5, 'rgba(220, 214, 196, 0.4)');
        g.addColorStop(1, 'rgba(220, 214, 196, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - 24, gy + 62, 48, 8);
      }
    });
    // The pump: a motor on a skid, shaking.
    const j = Math.sin(clock * 30) * 1.2;
    ctx.fillStyle = '#26221e';
    ctx.fillRect(x1 - 30, gy + 92, 90, 8);
    ctx.fillStyle = cylGrad(ctx, x1 - 20 + j, x1 + 40 + j, '#5b554c');
    ctx.fillRect(x1 - 20 + j, gy + 44, 60, 48);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    for (let k = 0; k < 6; k++) ctx.fillRect(x1 - 14 + j + k * 9, gy + 48, 2, 40);
    ctx.fillStyle = C.amber;
    ctx.beginPath(); ctx.arc(x1 + 46 + j, gy + 52, 3, 0, TAU); ctx.fill();
    light(ctx, () => lampGlow(ctx, x1 + 46 + j, gy + 52, 10, '229, 155, 36', 0.4));
  });
}

const teeter = {
  id: 'unit08', name: 'Teeter', sub: 'Salt ponds', groundY: GY, guide: 'local', evidenceX: 1400,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, TEETER, clock);
    for (let i = 0; i < 4; i++) pond(ctx, at(560 + i * 300, camX, 0.9), GY + 30, 220);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, TEETER, clock);
    for (let i = 0; i < 4; i++) pond(ctx, 80 + i * 300, GY - 4, 240);
    // Above, nothing moves. Below, the ground falls away to show the pipe still running.
    underground(ctx, GY, span(t, 1.6, 2.6), clock);
    person(ctx, 1150, GY - 4, 0.5, { kind: 'hood', pose: 'stand', f: -1, clock });
  },
  evidence(ctx, sx, gy, rev, clock) {
    // A drain valve coming out of the ground, shuddering with the pump below.
    const j = Math.sin(clock * 30) * 1.5 * rev;
    // A concrete collar where the pipe comes up out of the ground.
    ctx.fillStyle = '#7a7266';
    ctx.beginPath(); ctx.ellipse(sx, gy, 26, 6, 0, 0, TAU); ctx.fill();
    pipe(ctx, [[sx + j, gy], [sx + j, gy - 30]], 8, { base: '#3c3833', flanges: false });
    valve(ctx, sx + j, gy - 38, 1.4, { base: '#5b554c' });
  }
};

// ---------------------------------------------------------------- Verdigris: acid runoff creeps toward the radio fort

const VERD = {
  sky: [[0, '#0a0c0a'], [0.45, '#1a1e16'], [0.8, '#3a3e24'], [1, '#5a5a30']], far: '#161a12', mid: '#1c2016', ground: ['#2e3424', '#10120c'],
  gy: GY, seed: 101, stars: 60, farAmp: 18, midAmp: 12, haze: 'rgba(120, 161, 66, 0.08)',
  light: { x: 900, y: 400, color: '200, 196, 120', power: 0.7, sun: 30 }, clouds: 8, rays: 0.04
};

/**
 * The radio fort on its knoll: a squat concrete blockhouse with slit windows and a sandbagged door, and a guyed lattice
 * mast with a warning lamp at its head.
 */
function fort(ctx, x, gy, clock) {
  lattice(ctx, x + 95, gy - 100, 26, 210, {
    color: '#22261e', guys: true, wTop: 6,
    head: (c, hx, hy) => {
      const on = Math.sin(clock * 3) > 0 ? 1 : 0.15;
      c.fillStyle = `rgba(229, 155, 36, ${on})`;
      c.beginPath(); c.arc(hx, hy - 3, 3, 0, TAU); c.fill();
      if (on > 0.5) light(c, () => lampGlow(c, hx, hy - 3, 16, '229, 155, 36', 0.4));
    }
  });
  building(ctx, x, gy, 220, 110, { base: '#3a3e34', roof: 'flat', windows: null, seed: 1013, depth: 26, fittings: true, wear: 1 });
  // Slit windows, one lit, and a door behind a sandbag wall.
  ctx.fillStyle = '#0e100c';
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 30 + i * 46, gy - 76, 22, 5);
  ctx.fillStyle = 'rgba(229, 190, 120, 0.7)';
  ctx.fillRect(x + 30, gy - 76, 22, 5);
  ctx.fillStyle = '#0e100c';
  ctx.fillRect(x + 150, gy - 44, 26, 44);
  const r = rng(1014);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 4; k++) {
      const sx = x + 128 + k * 16 + (row % 2) * 8;
      const sy = gy - 6 - row * 8;
      ctx.fillStyle = r() > 0.5 ? '#5a5240' : '#4e4838';
      ctx.beginPath(); ctx.ellipse(sx, sy, 8, 4.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(240, 226, 196, 0.15)';
      ctx.beginPath(); ctx.ellipse(sx, sy - 2, 6, 1.6, 0, 0, TAU); ctx.fill();
    }
  }
}

function reeds(ctx, x0, x1, gy, seed, clock) {
  reedBed(ctx, x0, x1, gy, seed, clock, { h: 44 });
}

const verdigris = {
  id: 'unit09', name: 'Verdigris', sub: 'Marsh radio fort', groundY: GY, lamp: true, guide: 'local', evidenceX: 1380,
  backdrop(ctx, camX, T, clock) {
    scape(ctx, camX, VERD, clock);
    fort(ctx, at(1500, camX, 0.5), GY - 10, clock);
    reeds(ctx, at(0, camX), at(2400, camX), GY + 4, 1011, clock);
  },
  incident(ctx, t, clock) {
    scape(ctx, 0, VERD, clock);
    // Upstream a washing plant spills; the stain spreads across the marsh toward the fort; fence posts darken.
    stack(ctx, 113, GY - 140, 24, 90, { base: '#2a2e24', bands: 3, seed: 91, ladder: false });
    smoke(ctx, 911, 113, GY - 232, clock, { color: '120, 130, 100', a: 0.3, rise: 160, drift: 60, n: 8, size: 14 });
    building(ctx, 60, GY, 180, 150, { base: '#2a2e24', roof: 'shed', windows: [2, 4], lit: 0.4, seed: 912, depth: 20, wear: 1 });
    pipe(ctx, [[240, GY - 30], [262, GY - 30], [270, GY - 4]], 6, { base: '#3c3833', flanges: true });
    fort(ctx, 980, GY - 10, clock);
    const reach = lerp(240, 1000, span(t, 0.8, 4.6));
    const g = ctx.createLinearGradient(240, 0, reach, 0);
    g.addColorStop(0, 'rgba(120, 161, 66, 0.55)');
    g.addColorStop(1, 'rgba(120, 161, 66, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse((240 + reach) / 2, GY + 14, (reach - 240) / 2 + 1, 18, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const px = 400 + i * 100;
      const eaten = win(reach, px, px + 140);
      // A wooden fence post; where the acid reaches it the foot rots green and it sinks and leans.
      ctx.save();
      ctx.translate(px + 4, GY);
      ctx.rotate(eaten * 0.12);
      ctx.fillStyle = cylGrad(ctx, -4, 4, '#5a4a3a');
      ctx.fillRect(-4, -40 + eaten * 14, 8, 40 - eaten * 14);
      ctx.fillStyle = `rgba(94, 122, 58, ${0.8 * eaten})`;
      ctx.fillRect(-4, -16, 8, 16);
      ctx.restore();
    }
    reeds(ctx, 0, W, GY + 4, 1012, clock);
  },
  evidence(ctx, sx, gy, rev) {
    // A drain pipe from the plant's side, its mouth crusted green, a pool spreading under it.
    const pg = ctx.createRadialGradient(sx + 20, gy, 0, sx + 20, gy, 70);
    pg.addColorStop(0, 'rgba(120, 161, 66, 0.6)');
    pg.addColorStop(1, 'rgba(120, 161, 66, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(sx + 20, gy, 70, 10, 0, 0, TAU); ctx.fill();
    pipe(ctx, [[sx - 70, gy - 29], [sx + 6, gy - 29]], 11, { base: '#3c3833', flanges: true, stands: gy });
    alpha(ctx, 0.4 + 0.6 * rev, () => {
      // Green copper salts crusted round the mouth, and a thin run of liquid from it to the pool.
      ctx.fillStyle = '#5e7a3a';
      ctx.beginPath(); ctx.ellipse(sx + 8, gy - 29, 5, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a9a4a';
      ctx.beginPath(); ctx.ellipse(sx + 9, gy - 36, 3, 4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(120, 161, 66, 0.7)';
      ctx.beginPath(); ctx.moveTo(sx + 8, gy - 20); ctx.quadraticCurveTo(sx + 14, gy - 10, sx + 12, gy); ctx.lineTo(sx + 16, gy); ctx.quadraticCurveTo(sx + 16, gy - 10, sx + 11, gy - 20); ctx.closePath(); ctx.fill();
    });
  }
};

export const WORLDS_B = { unit05: ember, unit06: mirrowen, unit07: kettle, unit08: teeter, unit09: verdigris };
export { W, H, drift, fifthMark };
/** Props and settings the story shots (`plots-b.js`) reuse. */
export const PROPS_B = { EMBER, volcano, shelter, heatPipe, MIRR, town, canal, boat, KETTLE, foundry, ingots, counter, TEETER, pond, underground, VERD, fort, reeds };

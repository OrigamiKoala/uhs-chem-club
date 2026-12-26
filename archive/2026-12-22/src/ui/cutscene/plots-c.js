/**
 * cutscene/plots-c.js — what happens after the Avalon arrives at Brinewire, Quicklight, Lodestone, Thornmere and Cinder Halo.
 *
 *   Brinewire  — the lander touches down as the marsh town's lights go out district by district; a lineworker hooks one
 *                tap off a pylon in a burst of arc light and the town comes back; pulling back, sparks wake on pylon after
 *                pylon to the horizon and the town goes dark again.
 *   Quicklight — alarms and turning beacons; the crew run past the lander away from the towers; the survey hand runs the
 *                other way and dives behind a barrier as a vent spits flame; wiping the vent grate clear of grey dust
 *                uncovers a name scratched into it.
 *   Lodestone  — down into a slot canyon; the sorting coil swings over and switches on, and every loose piece of iron
 *                leaps at it, the lander sliding on its skids; a crate of drums lifts away and drops a blinking route chip.
 *   Thornmere  — the lander cannot set down in the swamp and lowers a skiff; the survey hand poles through the mist and
 *                ducks a searchlight; at the armoured wall a pried plate shows grey metal under the plastic, and sinks.
 *   Cinder Halo— lamps out, the lander glides onto the crater rim in silence; the survey hand crawls under a sweeping
 *                searchlight as the dosimeter climbs; through the hall window, the core glows with its control rods drawn.
 */

import {
  C, W, H, TAU, win, span, lerp, clamp01, alpha, rng, person, fifthMark, held, shake, setLight, sky, stars, skyGlow,
  sunDisc, ridge, ground, haze, clouds, moon, brackets, heatLines, drift, block, keyLight, mix
} from './kit.js';
import { scape } from './scape.js';
import {
  camera, handheld, smooth, light, grade, cone, pool, halo, flash, bolt, snow, ash, embers, fog, veil, plume, ripples,
  reflect, shimmer, craft, craftLamps, craftShadow, device, glove, darkShip, burst
} from './shot.js';
import { PROPS_C } from './worlds-c.js';
import { building, crate, heap, pipe, cylGrad, weather, footShadow, lampGlow, tone, boulder } from './props.js';
import { texture } from './tex.js';

const GY = 560;
const LAMP = '240, 226, 196';
const { BRINE, pylon, cable, sparks, clampBox, QUICK, fuelTower, LODE, drum, CINDER, reactor, outpost } = PROPS_C;

// ================================================================= BRINEWIRE: the blackout

const MARSH_NIGHT = [[0, '#05070a'], [0.6, '#10161a'], [1, '#262a2a']];

/** The town on the horizon: a row of lit windows in districts that can go dark one at a time. `on(i)` 0..1 per district. */
function townLights(ctx, y, on) {
  const r = rng(10101);
  for (let d = 0; d < 6; d++) {
    const k = on(d);
    for (let i = 0; i < 14; i++) {
      const x = 120 + d * 180 + r() * 160;
      const yy = y - r() * 26;
      // A house: walls and a pitched roof, dark against the sky; a window lit while its district has power.
      ctx.fillStyle = '#0c0e10';
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 2); ctx.lineTo(x - 6, yy); ctx.lineTo(x + 1, yy - 6); ctx.lineTo(x + 8, yy); ctx.lineTo(x + 8, y + 2);
      ctx.closePath();
      ctx.fill();
      if (r() > 0.3) { ctx.fillStyle = `rgba(229, 190, 120, ${0.85 * k})`; ctx.fillRect(x, yy + 3, 2.5, 2.5); }
    }
    light(ctx, () => halo(ctx, 200 + d * 180, y - 6, 120, '229, 190, 120', 0.12 * k));
  }
}

/** The salt marsh from the horizon y down: dark mud flats, grit, and long flat pools catching the sky. */
function marsh(ctx, y, x0 = 0, x1 = W) {
  const g = ctx.createLinearGradient(0, y, 0, H + 200);
  g.addColorStop(0, '#1e2222');
  g.addColorStop(1, '#0c0e0e');
  ctx.fillStyle = g;
  ctx.fillRect(x0, y, x1 - x0, H + 400 - y);
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y, x1 - x0, H + 400 - y); ctx.clip();
  texture(ctx, 'grit', 0.6, { x: x0, y, w: x1 - x0, h: H + 400 - y, oy: y });
  const r = rng(10107);
  for (let i = 0; i < 16; i++) {
    const k = r();
    const py = y + 6 + k * k * 260;
    const pw = 60 + k * 400 * (0.5 + r());
    const px = x0 + r() * (x1 - x0);
    ctx.fillStyle = 'rgba(40, 48, 52, 0.9)';
    ctx.beginPath(); ctx.ellipse(px, py, pw / 2, 1.5 + k * 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(160, 170, 176, 0.18)';
    ctx.beginPath(); ctx.ellipse(px, py - (1 + k * 6), pw / 2 * 0.9, 0.6 + k * 1.5, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** Pylons marching off to a vanishing point at (vx, vy); `spark(i)` 0..1 lights a tap on pylon i. */
function pylonRow(ctx, vx, vy, n, clock, spark = () => 0) {
  const tops = [];
  for (let i = n - 1; i >= 0; i--) {
    const u = Math.pow(0.72, i);
    const x = lerp(vx, 1140, u);
    const y = lerp(vy, GY + 40, u);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(u, u);
    pylon(ctx, 0, 0);
    ctx.restore();
    tops.push([x, y - 220 * u, u]);
    const s = spark(i);
    if (s > 0.01) {
      sparks(ctx, x + 18 * u, y - 70 * u, clock + i, s);
      light(ctx, () => halo(ctx, x + 18 * u, y - 70 * u, 60 * u + 10, '255, 214, 150', 0.3 * s * (0.6 + 0.4 * Math.sin(clock * 30 + i))));
    }
  }
  ctx.strokeStyle = '#2a2826';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < tops.length; i++) {
    const [x0, y0] = tops[i - 1];
    const [x1, y1, u] = tops[i];
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 30 * u, x1, y1); ctx.stroke();
  }
}

const brinewire = [
  {
    // The lander settles by the salt pools. As it touches down, the town on the horizon goes dark, district by district.
    dur: 5.2,
    paint(ctx, t, clock) {
      const hy = 430;
      sky(ctx, MARSH_NIGHT);
      stars(ctx, 10103, 120, clock, hy - 60);
      townLights(ctx, hy, d => 1 - win(t, 3.4 + d * 0.22, 3.5 + d * 0.22));
      marsh(ctx, hy);
      pylonRow(ctx, 360, hy, 7, clock, i => (i === 1 ? held(t, 3.0, 5.2, 0.1) : 0));
      const land = span(t, 0.2, 3.6);
      const ly = lerp(100, 600, land);
      craft(ctx, 520, ly, 0.85, { tilt: lerp(-0.08, 0, land), thrust: (1 - win(t, 3.6, 4.0)) * win(t, 0.4, 0.9), clock });
      grade(ctx, '3, 4, 6', 0.3);
      craftLamps(ctx, 520, ly, 0.85, lerp(-0.08, 0, land), 1);
      // The pools: black mirrors between the dikes.
      reflect(ctx, 610, 34, clock, { a: 0.5, ripple: 2 });
      fog(ctx, 10105, clock, hy + 30, 40, { color: '120, 126, 128', a: 0.2 });
    }
  },
  {
    // A lineworker on the pylon hooks the tap off with an insulated pole. A burst of arc light; across the marsh, the town relights.
    dur: 5.4,
    paint(ctx, t, clock) {
      const off = win(t, 2.2, 2.3);
      const arc = held(t, 2.2, 2.7, 0.05);
      const [qx, qy] = shake(clock, arc * 0.5);
      ctx.save();
      ctx.translate(qx, qy);
      sky(ctx, MARSH_NIGHT);
      stars(ctx, 10111, 100, clock, 300);
      townLights(ctx, 420, () => win(t, 2.9, 3.4));
      marsh(ctx, 420);
      // The pylon, close, the tap box low on its leg and the lineworker strapped on above it.
      ctx.save();
      ctx.translate(760, GY + 40);
      ctx.scale(1.9, 1.9);
      pylon(ctx, 0, 0);
      ctx.restore();
      const tapX = 790;
      const tapY = GY - 100;
      // The clamp box: on the leg, then knocked off and falling into the pool.
      const fall = span(t, 2.3, 3.2);
      clampBox(ctx, tapX, lerp(tapY, GY + 67, fall * fall));
      const worker = person(ctx, 820, GY - 210, 0.6, { kind: 'local', pose: t < 2.3 ? 'point' : 'stand', f: -1, clock });
      // The hot stick: from the worker's hands down to the box.
      ctx.strokeStyle = '#c4b44a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(worker.hand[0], worker.hand[1]); ctx.lineTo(lerp(worker.hand[0], tapX + 4, span(t, 0.4, 1.9)), lerp(worker.hand[1], tapY, span(t, 0.4, 1.9))); ctx.stroke();
      person(ctx, 480, GY + 40, 0.74, { kind: 'hand', pose: 'stand', f: 1, clock });
      grade(ctx, '3, 4, 6', 0.4 * (1 - arc));
      if (!off) sparks(ctx, tapX, tapY, clock, 0.8);
      bolt(ctx, Math.floor(clock * 12), tapX, tapY - 40, tapY + 30, arc);
      flash(ctx, 0.55 * arc, '236, 232, 214');
      // Steam where the hot box hits the brine.
      plume(ctx, 10113, tapX, GY + 50, span(t, 3.1, 5.4), win(t, 3.0, 3.2), { color: '200, 204, 206', reach: 120, rise: 120 });
      ctx.restore();
    }
  },
  {
    // Pull back across the marsh: on pylon after pylon to the horizon, more taps spark. The town's lights die again.
    dur: 5.0,
    say: 'objective',
    paint(ctx, t, clock) {
      const z = lerp(1.6, 1.0, span(t, 0, 2.6));
      camera(ctx, lerp(820, 640, span(t, 0, 2.6)), lerp(470, 380, span(t, 0, 2.6)), z, () => {
        sky(ctx, MARSH_NIGHT);
        ctx.fillStyle = '#05070a';
        ctx.fillRect(-400, -400, W + 800, 400);
        stars(ctx, 10121, 140, clock, 340);
        townLights(ctx, 430, d => 1 - win(t, 2.6 + d * 0.25, 2.7 + d * 0.25));
        marsh(ctx, 430, -400, W + 400);
        pylonRow(ctx, 360, 430, 9, clock, i => win(t, 0.6 + (8 - i) * 0.2, 0.8 + (8 - i) * 0.2) * (i === 0 ? 0 : 1));
        grade(ctx, '3, 4, 6', 0.25);
      });
      brackets(ctx, 640, 360, 640, 220, win(t, 3.0, 3.8));
    }
  }
];

// ================================================================= QUICKLIGHT: running hot

/** A rotating warning beacon: a lamp housing with a beam turning round it. */
function beacon(ctx, x, y, clock, k = 1) {
  ctx.fillStyle = cylGrad(ctx, x - 7, x + 7, '#2a2622');
  ctx.fillRect(x - 7, y, 14, 8);
  const a = clock * 4;
  const facing = Math.cos(a);
  // The amber dome over the turning lamp, brightest when the lamp faces out.
  const lit = 0.4 + 0.6 * Math.max(0, facing);
  ctx.fillStyle = `rgba(229, 155, 36, ${lit})`;
  ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x - 6, y - 5); ctx.quadraticCurveTo(x, y - 12, x + 6, y - 5); ctx.lineTo(x + 6, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(255, 236, 200, ${0.6 * Math.max(0, facing)})`;
  ctx.fillRect(x - 2, y - 7, 4, 3);
  light(ctx, () => {
    cone(ctx, x, y - 4, a % TAU > Math.PI ? Math.PI : 0, 0.18, 260 * Math.abs(Math.sin(a)), '229, 155, 36', 0.18 * k);
    lampGlow(ctx, x, y - 5, 16, '229, 155, 36', 0.3 * lit * k);
  });
}

/** A flame jet from a vent at (x, y), along `ang`, `len` long. */
function flare(ctx, x, y, ang, len, clock) {
  if (len <= 1) return;
  light(ctx, () => {
    cone(ctx, x, y, ang, 0.16, len, '255, 214, 150', 0.6);
    cone(ctx, x, y, ang, 0.32, len * 0.8, '236, 120, 40', 0.35);
    halo(ctx, x, y, len * 0.6, '236, 140, 60', 0.25);
  });
  for (let i = 0; i < 10; i++) {
    const u = ((clock * 3 + i / 10) % 1);
    ctx.fillStyle = `rgba(90, 80, 70, ${0.4 * u})`;
    ctx.beginPath(); ctx.arc(x + Math.cos(ang) * len * (0.6 + u * 0.6), y + Math.sin(ang) * len * (0.6 + u * 0.6) - u * 40, 10 + u * 30, 0, TAU); ctx.fill();
  }
}

const quicklight = [
  {
    // Alarms: beacons turning on the towers. The lander comes in as the crew run from the towers toward it.
    dur: 5.2,
    paint(ctx, t, clock) {
      scape(ctx, 0, QUICK, clock);
      fuelTower(ctx, 820, GY - 10, 0.92, clock);
      fuelTower(ctx, 1120, GY, 0.97, clock);
      flare(ctx, 820, GY - 330, -Math.PI / 2, 120 + 40 * Math.sin(clock * 6), clock);
      flare(ctx, 1120, GY - 320, -Math.PI / 2 - 0.2, 90 + 30 * Math.sin(clock * 7), clock);
      shimmer(ctx, 120, GY - 260, clock, 3, 700, 1250);
      const land = span(t, 0.2, 3.6);
      const ly = lerp(100, GY, land);
      craft(ctx, 300, ly, 0.85, { tilt: lerp(-0.1, 0, land), thrust: (1 - win(t, 3.6, 4.0)) * win(t, 0.4, 0.9), ramp: span(t, 4.0, 4.6), clock });
      // The crew, running from the towers toward the lander.
      for (let i = 0; i < 5; i++) {
        const x = lerp(1300 + i * 60, 520 + i * 40, span(t, 0.8 + i * 0.25, 5.2));
        person(ctx, x, GY, 0.6, { kind: 'local', pose: 'run', phase: t * 12 + i, f: -1, clock });
      }
      beacon(ctx, 820, GY - 318, clock);
      beacon(ctx, 1120, GY - 308, clock + 1.3);
    }
  },
  {
    // The survey hand runs the other way. A vent at ground level spits a jet of flame; a dive behind the barrier; then on.
    dur: 5.4,
    paint(ctx, t, clock) {
      const jet = held(t, 1.8, 3.4, 0.1);
      const [qx, qy] = shake(clock, jet * 0.6);
      ctx.save();
      ctx.translate(qx, qy);
      scape(ctx, 500, QUICK, clock);
      fuelTower(ctx, 1000, GY, 0.98, clock);
      beacon(ctx, 1000, GY - 308, clock);
      // The vent box at the foot of the tower, and the low concrete barrier in front of it.
      // The vent: a steel housing with a louvred mouth, scorched round it.
      ctx.fillStyle = cylGrad(ctx, 896, 954, '#3a332c');
      ctx.fillRect(898, GY - 54, 56, 54);
      ctx.fillStyle = '#0c0a08';
      ctx.fillRect(898, GY - 44, 10, 30);
      ctx.fillStyle = 'rgba(20, 12, 8, 0.6)';
      ctx.beginPath(); ctx.ellipse(898, GY - 30, 16, 26, 0, 0, TAU); ctx.fill();
      flare(ctx, 900, GY - 30, Math.PI + 0.05, 420 * jet, clock);
      // The barrier: a precast concrete wall with a sloped foot, hazard paint along its top.
      const bar = () => { ctx.beginPath(); ctx.moveTo(552, GY); ctx.lineTo(566, GY - 20); ctx.lineTo(572, GY - 56); ctx.lineTo(698, GY - 56); ctx.lineTo(704, GY - 20); ctx.lineTo(718, GY); ctx.closePath(); };
      footShadow(ctx, 552, 718, GY, 56, 0.5);
      const bg = ctx.createLinearGradient(0, GY - 56, 0, GY);
      bg.addColorStop(0, '#5a544c');
      bg.addColorStop(1, '#3a3631');
      ctx.fillStyle = bg;
      bar();
      ctx.fill();
      ctx.save();
      bar();
      ctx.clip();
      weather(ctx, 552, GY - 56, 166, 56, 1, 1131);
      ctx.fillStyle = 'rgba(229, 155, 36, 0.6)';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(572 + i * 24, GY - 56); ctx.lineTo(584 + i * 24, GY - 56); ctx.lineTo(576 + i * 24, GY - 46); ctx.lineTo(564 + i * 24, GY - 46); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      // Down behind the barrier when it fires, up and running once it stops.
      let px;
      let pose;
      if (t < 1.8) { px = lerp(200, 520, span(t, 0, 1.8)); pose = 'run'; }
      else if (t < 3.6) { px = 520; pose = 'crouch'; }
      else { px = lerp(520, 860, span(t, 3.6, 5.4)); pose = 'run'; }
      person(ctx, px, GY, 0.74, { kind: 'hand', pose, phase: t * 12, f: 1, clock });
      ctx.restore();
      shimmer(ctx, GY - 120, GY + 20, clock, 3 * jet + 0.6);
    }
  },
  {
    // At the vent grate, grey dust lies in drifts. A glove wipes it away: a name has been scratched into the steel.
    dur: 5.0,
    say: 'objective',
    paint(ctx, t, clock) {
      setLight({ x: 300, y: 0, color: '236, 172, 100', power: 0.6 });
      // The tower's skin round the vent: riveted plate, heat-stained.
      ctx.fillStyle = '#2a241e';
      ctx.fillRect(0, 0, W, H);
      weather(ctx, 0, 0, W, H, 1.2, 1141);
      ctx.fillStyle = '#16120e';
      for (let x = 40; x < W; x += 80) { ctx.beginPath(); ctx.arc(x, 120, 3, 0, TAU); ctx.arc(x, 600, 3, 0, TAU); ctx.fill(); }
      // The grate: a heavy frame, and louvres with the heat glowing faintly between them.
      ctx.fillStyle = cylGrad(ctx, 240, 1040, '#3a342e');
      ctx.fillRect(240, 160, 800, 400);
      ctx.fillStyle = 'rgba(240, 210, 170, 0.2)';
      ctx.fillRect(240, 160, 800, 2);
      for (let i = 0; i < 14; i++) {
        const lx = 270 + i * 54;
        ctx.fillStyle = '#0c0b09';
        ctx.fillRect(lx, 290, 30, 240);
        const hg = ctx.createLinearGradient(0, 380, 0, 530);
        hg.addColorStop(0, 'rgba(229, 120, 40, 0)');
        hg.addColorStop(1, `rgba(229, 120, 40, ${0.35 + 0.1 * Math.sin(clock * 3 + i)})`);
        ctx.fillStyle = hg;
        ctx.fillRect(lx + 2, 380, 26, 150);
        ctx.fillStyle = cylGrad(ctx, lx - 6, lx + 6, '#4a443c');
        ctx.fillRect(lx - 6, 290, 10, 240);
      }
      // The name, scratched into the plate above the louvres: each stroke a dark groove with a bright burr on its lower lip.
      ctx.fillStyle = cylGrad(ctx, 300, 980, '#4a443c');
      ctx.fillRect(300, 190, 680, 84);
      ctx.save();
      ctx.beginPath(); ctx.rect(300, 190, 680, 84); ctx.clip();
      weather(ctx, 300, 190, 680, 84, 0.8, 1143);
      ctx.restore();
      ctx.font = '700 42px Quantico, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240, 226, 200, 0.5)';
      ctx.fillText('— THE CATALYST', 641.5, 234);
      ctx.fillStyle = 'rgba(14, 11, 8, 0.9)';
      ctx.fillText('— THE CATALYST', 640, 232);
      // Dust over it all, wiped away where the glove has passed: soft grey drifts with fine grit in them.
      const wipe = lerp(260, 1000, span(t, 0.6, 2.6));
      const r = rng(11121);
      ctx.save();
      ctx.beginPath();
      ctx.rect(240, 160, 800, 400);
      ctx.clip();
      ctx.beginPath();
      ctx.rect(wipe, 160, 1040 - wipe, 130);
      ctx.rect(240, 290, 800, 270);
      ctx.clip();
      for (let i = 0; i < 90; i++) {
        const x = 240 + r() * 800;
        const y = 160 + r() * 400;
        const rad = 20 + r() * 50;
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, `rgba(150, 142, 128, ${0.25 + r() * 0.25})`);
        g.addColorStop(1, 'rgba(150, 142, 128, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      ctx.restore();
      // Smears where the glove dragged through, along the wiped edge.
      ctx.fillStyle = 'rgba(150, 142, 128, 0.25)';
      for (let i = 0; i < 4; i++) ctx.fillRect(260, 200 + i * 20, Math.max(0, wipe - 260), 3);
      // A drift of it piled along the bottom.
      heap(ctx, 640, 562, 800, 50, { base: '#8a8274', grain: 'grit', seed: 11123, lumps: 0 });
      glove(ctx, lerp(200, 940, span(t, 0.6, 2.6)) + 200, 760, lerp(220, 980, span(t, 0.6, 2.6)), 250 + Math.sin(t * 9) * 6, 1.2);
      brackets(ctx, 640, 232, 690, 80, win(t, 2.8, 3.6));
    }
  }
];

// ================================================================= LODESTONE: the coil

/** One side of a slot canyon: a wall of red strata, leaning in toward the top. */
/**
 * One side of a slot canyon: a wall of red sandstone leaning in toward the top, its beds curving with the wall, cross
 * cracks, and its inner edge lit by the strip of sky above.
 */
function canyonWall(ctx, side, y0, y1, clock) {
  const r = rng(side > 0 ? 12101 : 12103);
  const edge = y => (side < 0 ? lerp(140, 460, (y - y0) / (y1 - y0)) : lerp(1140, 820, (y - y0) / (y1 - y0)));
  const pts = [];
  for (let y = y0; y <= y1; y += 20) pts.push([edge(y) + Math.sin(y * 0.03) * 16 + (r() - 0.5) * 10, y]);
  const out = side < 0 ? -400 : W + 400;
  const wall = () => {
    ctx.beginPath();
    ctx.moveTo(out, y0);
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(out, y1);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(side < 0 ? 460 : 820, 0, side < 0 ? -400 : W + 400, 0);
  g.addColorStop(0, side < 0 ? '#5a2e18' : '#3a1e12');
  g.addColorStop(0.3, side < 0 ? '#3a1e12' : '#2a160e');
  g.addColorStop(1, '#140a06');
  ctx.fillStyle = g;
  wall();
  ctx.fill();
  ctx.save();
  wall();
  ctx.clip();
  // Beds: bands that follow the wall's line, alternately harder (lit lip) and softer (recessed, dark).
  for (let y = y0; y < y1; y += 26 + r() * 20) {
    const th = 4 + r() * 8;
    const hard = r() > 0.5;
    ctx.fillStyle = hard ? 'rgba(178, 88, 42, 0.22)' : 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.moveTo(out, y);
    for (let x = side < 0 ? -400 : W + 400; side < 0 ? x < edge(y) + 20 : x > edge(y) - 20; x -= side * 40) ctx.lineTo(x, y + Math.sin(x * 0.01 + y) * 4);
    ctx.lineTo(edge(y) + side * -20, y + th);
    ctx.lineTo(out, y + th);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 30; i++) {
    const y = lerp(y0, y1, r());
    const x = edge(y) - side * (20 + r() * 300);
    ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 20, y + 30 + r() * 60);
  }
  ctx.stroke();
  texture(ctx, 'rock', 0.6, { x: Math.min(out, 460) - 10, y: y0, w: Math.abs(out - edge(y1)) + 500, h: y1 - y0, ox: side * 300, oy: y0, scale: 1.2 });
  ctx.restore();
  // The lip toward the slot, lit by the sky.
  ctx.strokeStyle = 'rgba(244, 160, 96, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

/** The sorting coil: a heavy ring magnet hanging on a cable, its lamp lit while it is on. */
/**
 * The sorting coil: a heavy lifting electromagnet on its cable, a steel-cased drum with the copper winding showing at
 * its rim and a lamp that lights while it is on.
 */
function coil(ctx, x, y, on, clock) {
  ctx.strokeStyle = '#3c3833'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 4, -400); ctx.lineTo(x - 4, y - 50); ctx.moveTo(x + 4, -400); ctx.lineTo(x + 4, y - 50); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 50); ctx.lineTo(x - 80, y - 26); ctx.moveTo(x, y - 50); ctx.lineTo(x + 80, y - 26); ctx.stroke();
  // Casing: a short wide cylinder seen a little from below.
  ctx.fillStyle = cylGrad(ctx, x - 110, x + 110, '#3a3430', { spec: 0.6 });
  ctx.fillRect(x - 110, y - 26, 220, 34);
  ctx.fillStyle = '#4a443c';
  ctx.beginPath(); ctx.ellipse(x, y - 26, 110, 12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(240, 210, 170, 0.25)';
  ctx.beginPath(); ctx.ellipse(x, y - 27, 108, 10, 0, Math.PI * 1.05, Math.PI * 1.6); ctx.fill();
  // The winding band round its waist, copper, with its turns showing.
  ctx.fillStyle = cylGrad(ctx, x - 110, x + 110, '#a0603a');
  ctx.fillRect(x - 110, y - 8, 220, 10);
  ctx.fillStyle = 'rgba(40, 20, 10, 0.4)';
  for (let k = -108; k < 110; k += 4) ctx.fillRect(x + k, y - 8, 1, 10);
  // Its flat face underneath.
  ctx.fillStyle = '#1e1b18';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 110, 12, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = on > 0.5 ? C.amber : '#3c3833';
  ctx.beginPath(); ctx.arc(x, y - 36, 4, 0, TAU); ctx.fill();
  if (on > 0.5) light(ctx, () => lampGlow(ctx, x, y - 36, 14, '229, 155, 36', 0.4));
  // The hum of the field, as faint arcs under it.
  if (on > 0.01) {
    ctx.strokeStyle = `rgba(229, 190, 120, ${0.2 * on})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const k = ((clock * 2 + i / 3) % 1);
      ctx.beginPath(); ctx.ellipse(x, y + 20 + k * 120, 120 + k * 80, 20 + k * 20, 0, 0, Math.PI); ctx.stroke();
    }
  }
}

const lodestone = [
  {
    // Down into the slot canyon, walls of red rock rising past the canopy, a thin strip of sky above.
    dur: 5.2,
    paint(ctx, t, clock) {
      const cy = lerp(-420, 360, span(t, 0.2, 4.6));
      camera(ctx, 640, cy, 1, () => {
        const g = ctx.createLinearGradient(0, -900, 0, GY);
        g.addColorStop(0, '#d6844a');
        g.addColorStop(0.4, '#7a3a1e');
        g.addColorStop(1, '#1a0e08');
        ctx.fillStyle = g;
        ctx.fillRect(-400, -1000, W + 800, 1700);
        light(ctx, () => cone(ctx, 700, -900, Math.PI * 0.5 + 0.1, 0.12, 1500, '244, 140, 76', 0.12));
        canyonWall(ctx, -1, -900, GY, clock);
        canyonWall(ctx, 1, -900, GY, clock);
        ground(ctx, GY, '#3a2014', '#120a06', 'rgba(244, 140, 76, 0.15)', 0, 12107);
        // The rail line along the canyon floor.
        ctx.fillStyle = '#2a2420';
        for (let x = -400; x < W + 400; x += 30) ctx.fillRect(x, GY + 32, 18, 6);
        ctx.fillStyle = '#4a443c';
        ctx.fillRect(-400, GY + 28, W + 800, 3);
        ctx.fillRect(-400, GY + 38, W + 800, 3);
        ctx.fillStyle = 'rgba(244, 160, 96, 0.3)';
        ctx.fillRect(-400, GY + 28, W + 800, 1);
        for (let i = 0; i < 4; i++) drum(ctx, 820 + i * 40, GY, i % 2);
        const ly = lerp(-700, GY, span(t, 0, 4.8));
        craft(ctx, 600, ly, 0.85, { tilt: Math.sin(t * 2) * 0.04, thrust: (1 - win(t, 4.7, 5.1)) * 0.8, clock });
        drift(ctx, 12105, 40, clock, { color: '200, 140, 100', a: 0.2, vx: 10, vy: -8, y0: -900, y1: GY });
      });
    }
  },
  {
    // The coil swings overhead and switches on. Every loose bit of iron leaps up at it; the lander slides on its skids.
    dur: 5.6,
    paint(ctx, t, clock) {
      const on = held(t, 1.4, 4.2, 0.15);
      const [qx, qy] = shake(clock, on * 0.35);
      ctx.save();
      ctx.translate(qx, qy);
      scape(ctx, 0, { ...LODE, farAmp: 220, midAmp: 90 }, clock);
      const cx = lerp(1400, 760, span(t, 0, 1.4));
      const cyy = 230;
      // The lander dragged toward it a little, rocking.
      const pull = span(t, 1.6, 3.6) * (1 - span(t, 4.2, 4.6) * 0.3);
      craft(ctx, 260 + pull * 70, GY, 0.85, { tilt: on * 0.05 * Math.sin(clock * 14), ramp: 1, clock });
      // Scrap on the ground: bolts and plates that fly up into the coil while it is on and fall when it is off.
      const r = rng(12111);
      for (let i = 0; i < 40; i++) {
        const x0 = 400 + r() * 760;
        const delay = r() * 0.6;
        const up = span(t, 1.5 + delay, 2.2 + delay) * (1 - span(t, 4.2, 4.6));
        const tx = cx + (r() - 0.5) * 160;
        const x = lerp(x0, tx, up);
        const y = lerp(GY - 4, cyy + 30 + r() * 10, up * up);
        // A piece of scrap: a bent plate or a bolt, tumbling as it flies.
        const sw = 5 + r() * 8;
        const sh = 3 + r() * 4;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(up * (r() - 0.5) * 8);
        ctx.fillStyle = r() > 0.5 ? '#5b554c' : '#3c3833';
        ctx.beginPath(); ctx.moveTo(-sw / 2, -sh / 2); ctx.lineTo(sw / 2, -sh / 2 + 1); ctx.lineTo(sw / 2 - 1, sh / 2); ctx.lineTo(-sw / 2 + 1, sh / 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(244, 160, 96, 0.4)';
        ctx.fillRect(-sw / 2, -sh / 2, sw, 1);
        ctx.restore();
      }
      coil(ctx, cx, cyy, on, clock);
      // The survey hand, down on one knee, holding the rail as the tools tear off the belt.
      person(ctx, 640, GY, 0.74, { kind: 'hand', pose: on > 0.5 ? 'crouch' : 'stand', f: 1, clock });
      const w = span(t, 1.8, 2.6) * (1 - span(t, 4.2, 4.6));
      // A spanner torn off the belt.
      ctx.save();
      ctx.translate(lerp(650, cx - 30, w), lerp(GY - 50, cyy + 34, w * w));
      ctx.rotate(w * 5);
      ctx.fillStyle = '#8f887b';
      ctx.fillRect(-9, -1.5, 18, 3);
      ctx.beginPath(); ctx.arc(9, 0, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a100a';
      ctx.fillRect(10, -1.2, 4, 2.4);
      ctx.restore();
      ctx.restore();
    }
  },
  {
    // A crate of sorted drums lifts out of the canyon on its sled. Something falls from it: a chip, blinking a route.
    dur: 5.0,
    say: 'objective',
    paint(ctx, t, clock) {
      scape(ctx, 0, { ...LODE, farAmp: 220, midAmp: 90 }, clock);
      // The sled climbing away with its crate, burners under it.
      const up = span(t, 0, 3.4);
      const sx = lerp(760, 980, up);
      const sy = lerp(GY - 20, 60, up);
      crate(ctx, sx, sy, 140, 70, { base: '#4a3a2a', seed: 1231, shadow: false });
      ctx.fillStyle = cylGrad(ctx, sx - 90, sx + 90, '#2e2a26');
      ctx.fillRect(sx - 90, sy, 180, 12);
      ctx.fillStyle = '#1a1714';
      ctx.fillRect(sx - 60, sy + 12, 20, 6);
      ctx.fillRect(sx + 40, sy + 12, 20, 6);
      light(ctx, () => { cone(ctx, sx - 50, sy + 12, Math.PI / 2, 0.1, 80, '255, 214, 150', 0.5); cone(ctx, sx + 50, sy + 12, Math.PI / 2, 0.1, 80, '255, 214, 150', 0.5); });
      // The chip: drops, bounces once, lies blinking.
      const fall = win(t, 0.6, 1.4);
      const cx = lerp(800, 700, fall);
      const cy = fall < 1 ? lerp(GY - 140, GY - 6, fall * fall) : GY - 6 - Math.abs(Math.sin(win(t, 1.4, 1.8) * Math.PI)) * 16;
      // The chip: a small dark board with contact pins along its edge and a status lamp.
      ctx.fillStyle = '#1a1816';
      ctx.fillRect(cx - 12, cy - 6, 24, 8);
      ctx.fillStyle = '#8a7a50';
      for (let k = 0; k < 6; k++) ctx.fillRect(cx - 10 + k * 4, cy + 2, 2, 2);
      ctx.fillStyle = 'rgba(244, 160, 96, 0.3)';
      ctx.fillRect(cx - 12, cy - 6, 24, 1);
      const blink = Math.sin(clock * 6) > 0;
      ctx.fillStyle = blink ? C.amber : '#5b554c';
      ctx.fillRect(cx + 4, cy - 5, 4, 3);
      if (blink) light(ctx, () => lampGlow(ctx, cx + 6, cy - 4, 8, '229, 155, 36', 0.4));
      person(ctx, lerp(500, 640, span(t, 1.2, 2.4)), GY, 0.74, { kind: 'hand', pose: t < 2.4 ? 'walk' : 'crouch', phase: t * 7.5, f: 1, clock });
      // Its route, read on the wrist: this canyon, a string of jumps, and an end point off the charts we carry.
      device(ctx, 860, 120, 300, 180, win(t, 2.6, 3.2), () => {
        const r = rng(12121);
        for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(220, 214, 204, 0.4)'; ctx.fillRect(r() * 300, r() * 180, 1.5, 1.5); }
        const pts = [[30, 150], [90, 110], [150, 120], [210, 70], [268, 34]];
        const k = span(t, 3.0, 4.4);
        ctx.strokeStyle = C.amber;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        pts.forEach(([x, y], i) => { if (i / (pts.length - 1) <= k + 0.01) { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } });
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.amber;
        ctx.fillRect(26, 146, 8, 8);
        if (k > 0.98) { ctx.strokeStyle = C.amber; ctx.beginPath(); ctx.arc(268, 34, 9, 0, TAU); ctx.stroke(); }
      });
    }
  }
];

// ================================================================= THORNMERE: under the plastic

/** A dead tree standing in the water, moss hanging off its branches. */
/** A tapered limb from (x0, y0) to (x1, y1), w0 thick at its base, bending a little, dark with a lit edge. */
function limb(ctx, x0, y0, x1, y1, w0, bend, color) {
  const L = keyLight();
  const nx = -(y1 - y0);
  const ny = x1 - x0;
  const nl = Math.hypot(nx, ny) || 1;
  const ux = nx / nl;
  const uy = ny / nl;
  const mx = (x0 + x1) / 2 + ux * bend;
  const my = (y0 + y1) / 2 + uy * bend;
  const w1 = w0 * 0.25;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x0 + ux * w0 / 2, y0 + uy * w0 / 2);
  ctx.quadraticCurveTo(mx + ux * (w0 + w1) / 4, my + uy * (w0 + w1) / 4, x1 + ux * w1 / 2, y1 + uy * w1 / 2);
  ctx.lineTo(x1 - ux * w1 / 2, y1 - uy * w1 / 2);
  ctx.quadraticCurveTo(mx - ux * (w0 + w1) / 4, my - uy * (w0 + w1) / 4, x0 - ux * w0 / 2, y0 - uy * w0 / 2);
  ctx.closePath();
  ctx.fill();
  const ld = L.x < x0 ? -1 : 1;
  ctx.strokeStyle = `rgba(${L.color}, 0.12)`;
  ctx.lineWidth = Math.max(0.6, w0 * 0.12);
  ctx.beginPath();
  ctx.moveTo(x0 + ld * ux * w0 * 0.4, y0 + ld * uy * w0 * 0.4);
  ctx.quadraticCurveTo(mx + ld * ux * w0 * 0.3, my + ld * uy * w0 * 0.3, x1, y1);
  ctx.stroke();
}

/** A dead tree standing in the water: a tapering trunk flared at its foot, crooked branches, moss hanging off them. */
function deadTree(ctx, x, y, s, seed) {
  const r = rng(seed);
  const col = '#141612';
  // Flared buttress roots at the waterline.
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(x - 24 * s, y + 2); ctx.quadraticCurveTo(x - 6 * s, y - 10 * s, x - 5 * s, y - 40 * s); ctx.lineTo(x + 7 * s, y - 40 * s); ctx.quadraticCurveTo(x + 8 * s, y - 10 * s, x + 26 * s, y + 2); ctx.closePath(); ctx.fill();
  limb(ctx, x + 1 * s, y - 20 * s, x + 6 * s, y - 300 * s, 14 * s, 8 * s, col);
  const moss = [];
  for (let i = 0; i < 5; i++) {
    const by = y - (120 + i * 40) * s;
    const dir = i % 2 ? 1 : -1;
    const ex = x + dir * (60 + r() * 50) * s;
    const ey = by - (20 + r() * 40) * s;
    limb(ctx, x + 3 * s, by, ex, ey, 6 * s, dir * (r() - 0.3) * 14 * s, col);
    // A twig off the end.
    limb(ctx, lerp(x, ex, 0.7), lerp(by, ey, 0.7), ex + dir * 20 * s, ey - 26 * s, 2.4 * s, 4 * s, col);
    moss.push([x, by, ex, ey]);
  }
  // Moss hanging in strands, swaying a little.
  ctx.strokeStyle = 'rgba(70, 78, 58, 0.65)';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  for (const [x0, y0, ex, ey] of moss) {
    for (let k = 1; k < 7; k++) {
      const mx = lerp(x0, ex, k / 7);
      const my = lerp(y0, ey, k / 7);
      const len = (20 + r() * 40) * s;
      ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + 3, my + len * 0.5, mx + (r() - 0.5) * 6, my + len);
    }
  }
  ctx.stroke();
}

/** The skiff: a flat boat at (x, y). */
/** The skiff: a flat-bottomed boat at (x, y), its inside showing, planked, with a raised gunwale catching the light. */
function skiff(ctx, x, y) {
  const L = keyLight();
  // The inside, seen from a little above: the far gunwale and the bottom boards.
  ctx.fillStyle = '#1a1612';
  ctx.beginPath(); ctx.moveTo(x - 86, y - 10); ctx.quadraticCurveTo(x, y - 18, x + 104, y - 14); ctx.lineTo(x + 96, y - 10); ctx.lineTo(x - 86, y - 10); ctx.closePath(); ctx.fill();
  const hg = ctx.createLinearGradient(0, y - 10, 0, y + 4);
  hg.addColorStop(0, mix('#3a3028', L.color, 0.15));
  hg.addColorStop(1, '#1a1612');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.moveTo(x - 90, y - 10); ctx.lineTo(x + 100, y - 10); ctx.lineTo(x + 80, y + 4); ctx.lineTo(x - 80, y + 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x - 86, y - 4); ctx.lineTo(x + 92, y - 4); ctx.stroke();
  ctx.fillStyle = `rgba(${L.color}, 0.3)`;
  ctx.fillRect(x - 90, y - 10, 190, 1.5);
}

const SWAMP = [[0, '#0a0c0a'], [0.6, '#1e241c'], [1, '#3a4236']];

const thornmere = [
  {
    // No ground firm enough to land on. The lander hangs over the black water and lowers a skiff on a line; the survey hand climbs down.
    dur: 5.2,
    paint(ctx, t, clock) {
      const wy = 470;
      sky(ctx, SWAMP);
      fog(ctx, 13101, clock, 380, 80, { color: '150, 160, 140', a: 0.35 });
      deadTree(ctx, 160, wy, 1.1, 13103);
      deadTree(ctx, 1100, wy, 0.9, 13105);
      deadTree(ctx, 880, wy, 0.6, 13107);
      const ly = 230 + Math.sin(clock * 1.1) * 5;
      craft(ctx, 560, ly, 0.85, { thrust: 0.5, clock });
      // The skiff on its line, lowered to the water, then the survey hand down the line onto it.
      const lower = span(t, 0.4, 2.4);
      const by = lerp(ly + 20, wy, lower);
      ctx.strokeStyle = '#8f887b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(530, ly); ctx.lineTo(530, by - 10); ctx.moveTo(600, ly); ctx.lineTo(600, by - 10); ctx.stroke();
      skiff(ctx, 565, by);
      const climb = span(t, 2.6, 4.6);
      person(ctx, 580, lerp(ly + 40, wy - 10, climb), 0.6, { kind: 'hand', pose: climb < 1 ? 'stand' : 'crouch', f: 1, clock });
      ctx.fillStyle = '#0c0f0c';
      ctx.fillRect(0, wy, W, H - wy);
      reflect(ctx, wy, 180, clock, { a: 0.6, tint: '10, 14, 10', ripple: 2 });
      // The burners' downdraft roughening the water under it.
      ripples(ctx, 565, wy + 10, clock, { n: 4, period: 1.0, r: 200, a: 0.3 });
      fog(ctx, 13109, clock, wy, 60, { color: '150, 160, 140', a: 0.3, speed: 14 });
    }
  },
  {
    // Poling through the mist. The armoured outpost looms; its searchlight crosses the water and the survey hand drops flat.
    dur: 5.6,
    paint(ctx, t, clock) {
      const wy = 470;
      sky(ctx, SWAMP);
      alpha(ctx, 0.6, () => outpost(ctx, 760, wy, 12));
      person(ctx, 820, wy - 200, 0.4, { kind: 'hood', pose: 'stand', f: -1, clock });
      person(ctx, 1040, wy - 200, 0.4, { kind: 'hood', pose: 'stand', f: -1, clock });
      fog(ctx, 13111, clock, 400, 70, { color: '150, 160, 140', a: 0.4 });
      deadTree(ctx, 300, wy, 1.0, 13113);
      ctx.fillStyle = '#0c0f0c';
      ctx.fillRect(0, wy, W, H - wy);
      reflect(ctx, wy, 180, clock, { a: 0.55, tint: '10, 14, 10', ripple: 2 });
      const bx = lerp(80, 420, span(t, 0, 5.6));
      ripples(ctx, bx - 80, wy + 34, clock, { n: 3, period: 1.4, r: 90, a: 0.25 });
      skiff(ctx, bx, wy + 30);
      const duck = held(t, 2.2, 4.0, 0.25);
      const who = person(ctx, bx + 10, wy + 20, 0.66, { kind: 'hand', pose: duck > 0.5 ? 'kneel' : 'stand', f: 1, clock, crouch: duck });
      // The pole.
      if (duck < 0.5) {
        ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(who.hand[0] - 20, who.hand[1] - 60); ctx.lineTo(who.hand[0] - 70, wy + 60); ctx.stroke();
      }
      grade(ctx, '3, 5, 3', 0.35);
      // The searchlight from the wall: it crosses the water, passes over the skiff, and moves on.
      const ang = lerp(Math.PI * 0.62, Math.PI * 0.95, span(t, 1.6, 4.6));
      light(ctx, () => {
        cone(ctx, 1000, wy - 240, ang, 0.06, 1100, LAMP, 0.22);
        const hx = 1000 + Math.cos(ang) / Math.sin(ang) * 250;
        pool(ctx, hx, wy + 30, 120, LAMP, 0.3);
      });
      fog(ctx, 13115, clock, wy + 10, 50, { color: '150, 160, 140', a: 0.3, speed: 16 });
    }
  },
  {
    // At the wall's waterline, a pry bar under a plate's edge. Behind the plastic: dull grey metal. The piece drops and sinks like a stone.
    dur: 5.0,
    say: 'objective',
    paint(ctx, t, clock) {
      const wy = 500;
      ctx.fillStyle = '#121410';
      ctx.fillRect(0, 0, W, H);
      // The plated wall, close.
      setLight({ x: 200, y: -100, color: '214, 218, 196', power: 0.5 });
      const plate = (x, y, w, h, seed, oy = 0) => {
        const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
        g.addColorStop(0, '#565648');
        g.addColorStop(1, '#3e3e36');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        weather(ctx, x, y, w, h, 1, seed);
        // Swamp scum dried in a band at the waterline height.
        ctx.fillStyle = 'rgba(60, 70, 44, 0.3)';
        ctx.fillRect(x, wy - 40 - oy, w, 40);
        ctx.restore();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
        ctx.fillStyle = 'rgba(255, 250, 240, 0.12)';
        ctx.fillRect(x, y, w, 2);
        [[13, 13], [w - 13, 13], [13, h - 13], [w - 13, h - 13]].forEach(([bx, by]) => {
          ctx.fillStyle = '#1e1e1a';
          ctx.beginPath(); ctx.arc(x + bx, y + by, 4.5, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255, 250, 240, 0.25)';
          ctx.beginPath(); ctx.arc(x + bx - 1, y + by - 1, 1.5, 0, TAU); ctx.fill();
        });
      };
      // Each plate hangs a little askew on its bolts and throws a shadow on the wall behind it.
      const PJ = rng(1330);
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 3; j++) {
          const jx = (PJ() - 0.5) * 8;
          const jy = (PJ() - 0.5) * 6;
          const rot = (PJ() - 0.5) * 0.02;
          if (i === 2 && j === 2) continue;
          ctx.save();
          ctx.translate(220 + i * 210 + jx, 156 + j * 140 + jy);
          ctx.rotate(rot);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
          ctx.fillRect(-96, -60, 200, 132);
          plate(-100, -66, 200, 132, 1300 + i * 3 + j, 156 + j * 140 + jy);
          ctx.restore();
        }
      }
      // One plate peeling back from the bottom: plastic outside, grey metal sheet behind it.
      const peel = span(t, 0.4, 2.2);
      ctx.fillStyle = cylGrad(ctx, 540, 740, '#5e6064', { spec: 0.9 });
      ctx.fillRect(540, 370, 200, 132);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      for (let k = 0; k < 6; k++) ctx.fillRect(540, 380 + k * 20, 200, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(540, 370, 200, 6);
      ctx.save();
      ctx.translate(540, 370);
      ctx.transform(1, 0, 0, 1 - peel * 0.8, 0, 0);
      plate(0, 0, 200, 132, 1320, 370);
      ctx.restore();
      // The peeled lip: the plate's underside, pale, and the thin metal core showing at its edge.
      const lipY = 370 + 132 * (1 - peel * 0.8);
      ctx.fillStyle = '#6a6a5c';
      ctx.fillRect(540, lipY, 200, 5 * peel);
      // The pry bar: a round steel bar with its flattened tip under the plate.
      ctx.strokeStyle = '#4a453e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(660, lipY); ctx.lineTo(800, 620); ctx.stroke();
      ctx.strokeStyle = '#a49c90'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(659, lipY - 2); ctx.lineTo(799, 618); ctx.stroke();
      ctx.lineCap = 'butt';
      glove(ctx, 1000, 760, 800, 610, 1.1);
      // A broken corner of the metal sheet falls into the water and is gone at once.
      const drop = win(t, 2.6, 3.0);
      if (t > 2.6) {
        ctx.fillStyle = '#5e6064';
        const y = lerp(470, wy + 160, drop * drop);
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, wy + (drop < 1 ? 200 : 0)); ctx.clip();
        if (drop < 1) {
          ctx.save();
          ctx.translate(715, y + 11);
          ctx.rotate(drop * 2);
          ctx.fillStyle = cylGrad(ctx, -15, 15, '#5e6064', { spec: 0.9 });
          ctx.beginPath(); ctx.moveTo(-15, -11); ctx.lineTo(13, -9); ctx.lineTo(15, 11); ctx.lineTo(-10, 8); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(12, 15, 12, 0.92)';
      ctx.fillRect(0, wy, W, H - wy);
      reflect(ctx, wy, 140, clock, { a: 0.35, tint: '10, 14, 10', ripple: 3 });
      ripples(ctx, 715, wy + 6, clock - 2.9, { n: 3, period: 1.2, r: 140, a: 0.45 * win(t, 2.8, 3.0) });
      for (let b = 0; b < 6 && t > 2.8; b++) {
        const life = ((t - 2.8) * 0.8 + b / 6) % 1;
        ctx.strokeStyle = `rgba(200, 210, 190, ${0.5 * (1 - life)})`;
        ctx.beginPath(); ctx.arc(715 + Math.sin(b * 2) * 8, wy + 120 - life * 110, 2, 0, TAU); ctx.stroke();
      }
      brackets(ctx, 640, 436, 200, 132, win(t, 2.0, 2.8));
    }
  }
];

// ================================================================= CINDER HALO: the core

const CRATER = [[0, '#030306'], [0.6, '#0c0b10'], [1, '#1e1a1c']];

/** The crater below the rim: the reactor across it, its work lamps, and haulers coming in to land with drums. */
function crater(ctx, clock, t) {
  setLight({ x: 1000, y: 140, color: '196, 200, 212', power: 0.4 });
  sky(ctx, CRATER);
  stars(ctx, 14101, 200, clock, 380);
  moon(ctx, 1000, 140, 30, '#8f887b', '#15130f');
  ridge(ctx, { y: 380, amp: 40, seed: 14103, color: '#0e0c0c', top: '#2a2624', par: 0, rim: 0.6 });
  ground(ctx, 380, '#1a1716', '#0a0909', 'rgba(196, 200, 212, 0.1)', 0, 14104);
  ctx.save();
  ctx.translate(520, 470);
  ctx.scale(0.6, 0.6);
  reactor(ctx, 0, 0, clock, 1);
  ctx.restore();
  light(ctx, () => { pool(ctx, 720, 474, 260, '229, 190, 120', 0.2); halo(ctx, 700, 450, 80, '229, 190, 120', 0.1); });
  // Haulers dropping in over the hall, one after another.
  for (let i = 0; i < 2; i++) {
    const u = ((t * 0.18 + i * 0.5) % 1);
    const hx = lerp(1300, 800, u);
    const hy = lerp(200, 440, u);
    darkShip(ctx, hx, hy, 0.22, 0.4);
    ctx.fillStyle = 'rgba(229, 155, 36, 0.8)';
    ctx.beginPath(); ctx.arc(hx - 36, hy + 6, 1.6, 0, TAU); ctx.fill();
    light(ctx, () => lampGlow(ctx, hx - 36, hy + 6, 8, '229, 155, 36', 0.3));
  }
}

/** The crater rim in the foreground: dark broken rock from y0 at the left through ym to y1 at the right. */
function rimRock(ctx, y0, ym, y1) {
  const path = () => { ctx.beginPath(); ctx.moveTo(-40, y0); ctx.quadraticCurveTo(640, ym, W + 40, y1); ctx.lineTo(W + 40, H + 200); ctx.lineTo(-40, H + 200); ctx.closePath(); };
  const g = ctx.createLinearGradient(0, ym, 0, H);
  g.addColorStop(0, '#221e1c');
  g.addColorStop(1, '#0c0a0a');
  ctx.fillStyle = g;
  path();
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  texture(ctx, 'rock', 0.7, { y: ym, h: H - ym + 200, oy: ym, scale: 1.3 });
  const r = rng(14109);
  for (let i = 0; i < 14; i++) boulder(ctx, r() * W, ym + 40 + r() * 200, 40 + r() * 90, 20 + r() * 40, { seed: 14110 + i, base: '#1e1a18' });
  ctx.restore();
}

/** The wrist dosimeter: bars that fill as the dose rate climbs. */
function dosimeter(ctx, x, y, k, a) {
  device(ctx, x, y, 140, 60, a, () => {
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i / 10 < k ? (i > 6 ? C.danger : C.amber) : '#26221e';
      ctx.fillRect(10 + i * 12, 50 - i * 4, 8, 4 + i * 4);
    }
  });
}

const cinderhalo = [
  {
    // Lamps out, burners cold, the lander glides onto the crater rim under the moon. Across the crater, the reactor is awake.
    dur: 5.4,
    paint(ctx, t, clock) {
      crater(ctx, clock, t);
      // The rim in the foreground.
      rimRock(ctx, 560, 520, 580);
      ctx.strokeStyle = 'rgba(196, 200, 212, 0.25)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 560); ctx.quadraticCurveTo(640, 520, W, 580); ctx.stroke();
      const u = span(t, 0, 4.6);
      const lx = lerp(-200, 300, u);
      const ly = lerp(260, 552, Math.pow(u, 1.3));
      // One short breath of thrust at touchdown; nothing else lights it.
      craft(ctx, lx, ly, 0.75, { tilt: lerp(0.06, 0, u), thrust: held(t, 4.2, 4.7, 0.1) * 0.4, clock });
      plume(ctx, 14105, 300, 552, span(t, 4.4, 5.4), win(t, 4.3, 4.6) * 0.6, { color: '90, 84, 80', reach: 200 });
      ash(ctx, 14107, clock, { n: 60, a: 0.25, color: '150, 146, 140' });
    }
  },
  {
    // Crawling along the rim. A searchlight from the hall sweeps up the slope; the survey hand lies still as it passes. The dosimeter climbs.
    dur: 5.6,
    paint(ctx, t, clock) {
      camera(ctx, 640, 380, 1.25, () => {
        crater(ctx, clock, t);
        rimRock(ctx, 540, 500, 520);
        const flat = held(t, 1.8, 3.8, 0.3);
        const px = lerp(260, 560, span(t, 0, 1.8)) + span(t, 3.8, 5.6) * 220;
        person(ctx, px, 524, 0.5, { kind: 'hand', pose: flat > 0.5 ? 'kneel' : 'walk', phase: t * 5, f: 1, clock, crouch: 0.6 + 0.4 * flat });
        grade(ctx, '3, 3, 6', 0.3);
        const ang = lerp(-Math.PI * 0.95, -Math.PI * 0.55, span(t, 1.2, 4.6));
        light(ctx, () => cone(ctx, 700, 450, ang, 0.05, 700, LAMP, 0.22));
      });
      dosimeter(ctx, 1060, 120, lerp(0.2, 0.7, span(t, 0.5, 5.4)), 1);
    }
  },
  {
    // Through the hall's window: the core under water, glowing; its control rods pulled all the way up. A hooded figure logs it.
    dur: 5.0,
    say: 'objective',
    paint(ctx, t, clock) {
      ctx.fillStyle = '#0a0909';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.beginPath(); ctx.rect(200, 120, 880, 440); ctx.clip();
      // The hall inside: a concrete back wall in panels, a crane rail high up.
      const wg = ctx.createLinearGradient(0, 120, 0, 560);
      wg.addColorStop(0, '#16141a');
      wg.addColorStop(1, '#0e0c10');
      ctx.fillStyle = wg;
      ctx.fillRect(200, 120, 880, 440);
      weather(ctx, 200, 120, 880, 440, 0.6, 1421);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      for (let x = 200; x < 1080; x += 110) ctx.fillRect(x, 120, 2, 240);
      // The pool, tiled at its lip, and the core's pale glow through the water.
      ctx.fillStyle = '#2a2a30';
      ctx.fillRect(350, 352, 580, 10);
      ctx.fillStyle = 'rgba(200, 206, 230, 0.2)';
      ctx.fillRect(350, 352, 580, 1.5);
      const pg = ctx.createLinearGradient(0, 362, 0, 560);
      pg.addColorStop(0, '#1e2238');
      pg.addColorStop(1, '#101220');
      ctx.fillStyle = pg;
      ctx.fillRect(360, 362, 560, 200);
      light(ctx, () => { halo(ctx, 640, 470, 240, '150, 160, 220', 0.35 + 0.05 * Math.sin(clock * 2)); pool(ctx, 640, 360, 300, '150, 160, 220', 0.25, 0.2); });
      // The core: a square grid of fuel assemblies, seen through the water, glowing at their tops.
      ctx.fillStyle = '#2a2a3a';
      ctx.fillRect(560, 430, 160, 100);
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 4; j++) {
          ctx.fillStyle = 'rgba(170, 180, 236, 0.35)';
          ctx.fillRect(566 + i * 26, 436 + j * 24, 20, 18);
          ctx.fillStyle = 'rgba(20, 20, 40, 0.5)';
          ctx.fillRect(566 + i * 26, 446 + j * 24, 20, 8);
        }
      }
      ctx.strokeStyle = 'rgba(190, 200, 236, 0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(380 + i * 4, 364 + i * 6 + Math.sin(clock + i) * 2); ctx.lineTo(900 - i * 4, 364 + i * 6 + Math.sin(clock * 1.3 + i) * 2); ctx.stroke(); }
      // The control rods, drawn up out of the core on their drives, almost to the ceiling.
      for (let i = 0; i < 5; i++) {
        const x = 580 + i * 30;
        ctx.fillStyle = cylGrad(ctx, x - 5, x + 5, '#5b554c');
        ctx.fillRect(x - 5, 160, 10, 240 - i % 2 * 10);
        ctx.fillStyle = cylGrad(ctx, x - 9, x + 9, '#2e2a26');
        ctx.fillRect(x - 9, 140, 18, 24);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(x - 9, 148, 18, 2);
      }
      ctx.fillStyle = cylGrad(ctx, 520, 760, '#24221e');
      ctx.fillRect(520, 128, 240, 16);
      // At the desk on the right, a hooded figure writes in a log under a lamp.
      ctx.fillStyle = '#2a2622';
      ctx.fillRect(900, 470, 150, 10);
      ctx.fillStyle = '#1a1714';
      ctx.fillRect(906, 480, 6, 80);
      ctx.fillRect(1038, 480, 6, 80);
      ctx.strokeStyle = '#3a3631'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(1014, 470); ctx.lineTo(1018, 432); ctx.lineTo(994, 420); ctx.stroke();
      ctx.fillStyle = '#3a3631';
      ctx.beginPath(); ctx.moveTo(980, 416); ctx.lineTo(1004, 416); ctx.lineTo(998, 426); ctx.lineTo(986, 426); ctx.closePath(); ctx.fill();
      light(ctx, () => halo(ctx, 980, 460, 70, '229, 190, 120', 0.3));
      person(ctx, 1000, 560, 0.7, { kind: 'hood', pose: Math.sin(clock * 2) > 0 ? 'point' : 'stand', f: -1, clock });
      ctx.fillStyle = '#cfc8b8';
      ctx.fillRect(930, 462, 40, 8);
      // Grime and a faint reflection on the glass.
      texture(ctx, 'grime', 0.5, { x: 200, y: 120, w: 880, h: 440, scale: 1.4 });
      const rg = ctx.createLinearGradient(200, 120, 640, 560);
      rg.addColorStop(0, 'rgba(200, 206, 220, 0.06)');
      rg.addColorStop(0.5, 'rgba(200, 206, 220, 0)');
      rg.addColorStop(1, 'rgba(200, 206, 220, 0.04)');
      ctx.fillStyle = rg;
      ctx.fillRect(200, 120, 880, 440);
      ctx.restore();
      // Window frame: the outer wall round it, deep reveals, and a mullion.
      ctx.strokeStyle = '#1e1c1a'; ctx.lineWidth = 14;
      ctx.strokeRect(200, 120, 880, 440);
      ctx.beginPath(); ctx.moveTo(640, 120); ctx.lineTo(640, 560); ctx.stroke();
      ctx.strokeStyle = 'rgba(196, 200, 212, 0.15)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(192, 112, 896, 456);
      dosimeter(ctx, 1104, 470, lerp(0.7, 0.95, span(t, 0, 3)), 1);
      brackets(ctx, 640, 280, 200, 280, win(t, 2.2, 3.0));
    }
  }
];

export const PLOTS_C = { unit10: brinewire, unit11: quicklight, unit12: lodestone, unit13: thornmere, unit14: cinderhalo };

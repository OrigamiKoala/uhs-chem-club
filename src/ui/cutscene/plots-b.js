/**
 * cutscene/plots-b.js — what happens after the Avalon arrives at Ember Reach, Mirrowen, Kettle, Teeter and Verdigris.
 *
 *   Ember Reach — the lander comes down through falling ash over rivers of lava, yet the colony beside it is dark;
 *                 inside a shelter the crew huddle at one small stove, breath fogging; the survey hand's heat camera
 *                 follows the warmth along the pipe to where it turns and dives into the ground.
 *   Mirrowen    — a grey dawn landing on the quay of a frozen canal town; an icebreaker tug rams the ice and rides up
 *                 onto it without a crack; a chip of that ice sits in a warm glove, solid, while snowflakes beside it melt.
 *   Kettle      — a night landing in the foundry yard; inside, the pour runs and the gate counters say more iron left
 *                 than ore came in; behind the foundry an unmarked hauler unloads crates of finished ingots in the dark.
 *   Teeter      — straight down over a patchwork of salt ponds with no one on them; on the dike, the survey hand lays a
 *                 palm on the ground and every pond ripples to the same beat; through the "dead" pump house's grimy
 *                 window, machinery is running.
 *   Verdigris   — a storm landing lit by lightning; the fort's crew passes sandbags to wall off the water intake as the
 *                 green runoff rises; at the mast's footing the bolts fizz in the green water until a guy wire snaps.
 */

import {
  C, W, H, TAU, win, span, lerp, clamp01, alpha, rng, person, fifthMark, held, shake, setLight, sky, stars, skyGlow,
  sunDisc, ridge, ground, haze, clouds, brackets, heatLines, drift, block, keyLight, mix
} from './kit.js';
import { scape } from './scape.js';
import {
  camera, handheld, smooth, light, grade, cone, pool, halo, flash, bolt, rain, snow, ash, embers, fog, veil, plume,
  ripples, reflect, shimmer, craft, craftLamps, craftShadow, device, glove, darkShip, burst
} from './shot.js';
import { PROPS_B } from './worlds-b.js';
import {
  building, stack, crate, heap, pipe, cylGrad, weather, footShadow, lampGlow, tone, smoke, valve, lattice
} from './props.js';
import { texture } from './tex.js';

const GY = 560;
const LAMP = '240, 226, 196';
const { volcano, shelter, heatPipe, MIRR, town, canal, boat, KETTLE, foundry, ingots, counter, pond, fort, reeds } = PROPS_B;

// ================================================================= EMBER REACH: the cold colony

/** Rivers of lava across dark ground: bright channels with a cooled crust breaking on them. */
/**
 * Rivers of lava across dark ground: each a channel glowing white-orange at its core and red at its banks, crusted over
 * with dark plates that ride the flow and crack to show the glow between them, and lighting the ground either side.
 */
function lava(ctx, seed, clock, y0) {
  const r = rng(seed);
  for (let k = 0; k < 3; k++) {
    const yb = y0 + 20 + k * 40 + r() * 10;
    const w = 6 + k * 5;
    const yAt = x => yb + Math.sin(x * 0.006 + k * 2) * 18 + Math.sin(x * 0.021 + k) * 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const path = () => {
      ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 20) (x === -20 ? ctx.moveTo(x, yAt(x)) : ctx.lineTo(x, yAt(x)));
    };
    light(ctx, () => {
      ctx.strokeStyle = 'rgba(200, 70, 24, 0.18)';
      ctx.lineWidth = w * 7;
      path(); ctx.stroke();
    });
    ctx.strokeStyle = '#7a2410';
    ctx.lineWidth = w * 1.6;
    path(); ctx.stroke();
    ctx.strokeStyle = `rgb(236, ${120 + 30 * Math.sin(clock * 1.7 + k)}, 46)`;
    ctx.lineWidth = w;
    path(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 226, 160, 0.8)';
    ctx.lineWidth = Math.max(1, w * 0.3);
    path(); ctx.stroke();
    // Crust plates riding the flow: dark, irregular, each with a glowing seam.
    for (let i = 0; i < 16; i++) {
      const x = ((r() * W + clock * 8 * (k + 1)) % W);
      const y = yAt(x);
      const pw = 8 + r() * 10;
      const ph = w * (0.5 + r() * 0.3);
      ctx.fillStyle = 'rgba(34, 20, 16, 0.92)';
      ctx.beginPath();
      ctx.moveTo(x - pw / 2, y - ph * 0.3); ctx.lineTo(x - pw * 0.1, y - ph * 0.5); ctx.lineTo(x + pw / 2, y - ph * 0.2);
      ctx.lineTo(x + pw * 0.4, y + ph * 0.4); ctx.lineTo(x - pw * 0.3, y + ph * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }
}

const ember = [
  {
    // Down through the ash, the lander's belly lit orange from the lava below it. Beside the pad, every window is dark.
    dur: 5.2,
    paint(ctx, t, clock) {
      setLight({ x: 640, y: 700, color: '236, 110, 46', power: 1 });
      sky(ctx, [[0, '#0a0606'], [0.6, '#2a1410'], [1, '#5a2414']]);
      skyGlow(ctx, 470);
      volcano(ctx, 980, 470, clock);
      ridge(ctx, { y: 470, amp: 24, seed: 6101, color: '#140e0b', top: '#3a1e14', par: 0, rim: 0.8 });
      ground(ctx, 470, '#1e1410', '#0a0706', 'rgba(236, 110, 46, 0.2)', 0, 6102);
      lava(ctx, 6103, clock, 480);
      for (let i = 0; i < 3; i++) shelter(ctx, 840 + i * 150, 600, 0, 11 + i);
      const land = span(t, 0.2, 4.4);
      const ly = lerp(80, 600, land);
      // The lava's light on the hull's underside.
      light(ctx, () => halo(ctx, 420, ly - 20, 120 * land + 30, '236, 110, 46', 0.25 * land));
      craft(ctx, 420, ly, 0.9, { tilt: lerp(-0.08, 0, land), thrust: (1 - win(t, 4.4, 4.9)) * win(t, 0.6, 1.2), clock });
      plume(ctx, 6105, 420, 600, span(t, 4.1, 5.2), win(t, 4.0, 4.3), { color: '70, 56, 50', reach: 340 });
      shimmer(ctx, 470, 620, clock, 2.2);
      embers(ctx, 6107, clock, { n: 60, y0: 640, rise: 400 });
      ash(ctx, 6109, clock, { n: 160 });
    }
  },
  {
    // Inside a shelter: the crew in blankets round one small stove, their breath showing. One points out at the pipe.
    dur: 5.4,
    paint(ctx, t, clock) {
      setLight({ x: 640, y: GY - 40, color: '229, 140, 60', power: 0.6 });
      ctx.fillStyle = '#0c0908';
      ctx.fillRect(0, 0, W, H);
      // The inside of the dome: curved panels between ribs that meet overhead, frost in the seams.
      const wall = () => { ctx.beginPath(); ctx.ellipse(640, GY + 40, 700, 520, 0, Math.PI, TAU); };
      const wg = ctx.createRadialGradient(640, GY - 40, 40, 640, GY - 40, 760);
      wg.addColorStop(0, '#3a2a20');
      wg.addColorStop(0.5, '#1d1714');
      wg.addColorStop(1, '#0e0b09');
      ctx.fillStyle = wg;
      wall();
      ctx.fill();
      ctx.save();
      wall();
      ctx.clip();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 6;
      for (let i = 1; i < 10; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        ctx.beginPath(); ctx.moveTo(640, GY - 480); ctx.quadraticCurveTo(640 + Math.cos(a) * 500, GY - 300, 640 + Math.cos(a) * 700, GY + 40); ctx.stroke();
      }
      ctx.lineWidth = 3;
      for (const k of [0.35, 0.65]) { ctx.beginPath(); ctx.ellipse(640, GY + 40, 700 * (1 - k * 0.3), 520 * (1 - k), 0, Math.PI, TAU); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(214, 224, 230, 0.12)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        ctx.beginPath(); ctx.moveTo(643, GY - 480); ctx.quadraticCurveTo(643 + Math.cos(a) * 500, GY - 300, 643 + Math.cos(a) * 700, GY + 40); ctx.stroke();
      }
      weather(ctx, 0, 0, W, GY, 0.6, 61);
      ctx.restore();
      // A porthole: a thick bolted frame round frosted glass, the lava's glow outside it.
      const pg = ctx.createRadialGradient(990, 270, 0, 980, 260, 54);
      pg.addColorStop(0, '#6a2a14');
      pg.addColorStop(1, '#2a120a');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(980, 260, 54, 0, TAU); ctx.fill();
      light(ctx, () => halo(ctx, 980, 260, 70, '236, 110, 46', 0.25));
      ctx.strokeStyle = '#3c3833'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(980, 260, 58, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(240, 200, 160, 0.2)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(980, 260, 63, Math.PI * 0.6, Math.PI * 1.3); ctx.stroke();
      ctx.fillStyle = '#5b554c';
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.beginPath(); ctx.arc(980 + Math.cos(a) * 58, 260 + Math.sin(a) * 58, 2.5, 0, TAU); ctx.fill(); }
      // Frost on the inside of the glass.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        ctx.save(); ctx.translate(980 + Math.cos(a) * 50, 260 + Math.sin(a) * 50); ctx.rotate(a + Math.PI / 2);
        ctx.strokeStyle = 'rgba(214, 224, 230, 0.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); for (let j = 0; j < 4; j++) { ctx.moveTo(0, 0); ctx.lineTo(-10 + j * 7, 16 + j * 3); } ctx.stroke();
        ctx.restore();
      }
      // Deck plates.
      const fg = ctx.createLinearGradient(0, GY, 0, H);
      fg.addColorStop(0, '#221a15');
      fg.addColorStop(1, '#0e0b09');
      ctx.fillStyle = fg;
      ctx.fillRect(0, GY, W, H - GY);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(640 + i * 60, GY); ctx.lineTo(640 + i * 160, H); ctx.lineTo(640 + i * 160 + 2, H); ctx.lineTo(640 + i * 60 + 1, GY); ctx.fill(); }
      ctx.fillRect(0, GY + 50, W, 1.5);
      // The stove: a small cast-iron pot-belly on legs, its flue running up out of frame, a weak glow in its grate.
      const flick = 0.75 + 0.25 * Math.sin(clock * 9) * Math.sin(clock * 5.3);
      ctx.fillStyle = cylGrad(ctx, 632, 648, '#2a2420');
      ctx.fillRect(632, 0, 16, GY - 66);
      ctx.fillStyle = '#1a1512';
      ctx.fillRect(622, GY - 10, 5, 10);
      ctx.fillRect(653, GY - 10, 5, 10);
      ctx.fillStyle = cylGrad(ctx, 610, 670, '#2e2824');
      ctx.beginPath(); ctx.ellipse(640, GY - 36, 32, 30, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a1512';
      ctx.fillRect(612, GY - 70, 56, 8);
      ctx.fillStyle = '#100c0a';
      ctx.fillRect(624, GY - 46, 32, 18);
      ctx.fillStyle = `rgba(229, 140, 60, ${flick})`;
      for (let i = 0; i < 5; i++) ctx.fillRect(626 + i * 6.4, GY - 44, 4, 14);
      const crew = [[480, 1], [560, 1], [740, -1], [820, -1]];
      const heads = crew.map(([x, f], i) => {
        const stand = i === 3 ? win(t, 2.6, 2.9) : 0;
        return person(ctx, x, GY, 0.66, { kind: 'cloak', pose: stand > 0.5 ? (t > 3.2 ? 'point' : 'stand') : 'crouch', f: stand > 0.5 ? 1 : f, clock }).head;
      });
      const who = person(ctx, lerp(1300, 1100, span(t, 0, 1.4)), GY, 0.72, { kind: 'hand', pose: t < 1.4 ? 'walk' : 'stand', phase: t * 7.5, f: -1, clock });
      heads.push(who.head);
      grade(ctx, '6, 4, 3', 0.45);
      light(ctx, () => pool(ctx, 640, GY - 20, 260, '229, 140, 60', 0.4 * flick, 0.6));
      // Breath in the cold air, each in its own rhythm.
      heads.forEach(([hx, hy], i) => {
        const life = (clock * 0.5 + i * 0.27) % 1;
        alpha(ctx, 0.3 * (1 - life), () => {
          ctx.fillStyle = '#d6d0c8';
          ctx.beginPath(); ctx.ellipse(hx + (i < 2 ? 14 : -14) + life * 10, hy - life * 24, 4 + life * 14, 3 + life * 8, 0, 0, TAU); ctx.fill();
        });
      });
    }
  },
  {
    // The survey hand's heat camera: warmth runs along the pipe toward the colony, and at the tap it turns down into the ground.
    dur: 4.8,
    say: 'objective',
    paint(ctx, t, clock) {
      ctx.fillStyle = '#060506';
      ctx.fillRect(0, 0, W, H);
      device(ctx, 140, 100, 1000, 500, 1, () => {
        // Cold ground in false colour: near black, the shelters a dull cold shape.
        const g = ctx.createLinearGradient(0, 0, 0, 500);
        g.addColorStop(0, '#0e0a14');
        g.addColorStop(1, '#1a1220');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 1000, 500);
        ctx.fillStyle = '#20182a';
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(720 + i * 110, 300, 52, 44, 0, Math.PI, TAU); ctx.fill(); }
        // The pipe: hot from the left, cold past the tap.
        const hot = ctx.createLinearGradient(0, 0, 1000, 0);
        hot.addColorStop(0, '#f0d090');
        hot.addColorStop(0.42, '#e59b24');
        hot.addColorStop(0.46, '#3a2440');
        hot.addColorStop(1, '#241a2c');
        ctx.fillStyle = hot;
        ctx.fillRect(0, 300, 1000, 14);
        // The tap, and the heat diving down from it, pulse after pulse.
        ctx.fillStyle = '#e59b24';
        ctx.fillRect(432, 306, 16, 194);
        for (let i = 0; i < 6; i++) {
          const y = 320 + ((clock * 140 + i * 40) % 200);
          ctx.fillStyle = `rgba(255, 228, 170, ${0.8 * (1 - (y - 320) / 200)})`;
          ctx.fillRect(434, y, 12, 16);
        }
        for (let i = 0; i < 8; i++) {
          const x = (clock * 160 + i * 60) % 440;
          ctx.fillStyle = 'rgba(255, 236, 196, 0.8)';
          ctx.fillRect(x, 302, 22, 10);
        }
        // Crosshair settling on the tap.
        const cx = lerp(800, 440, span(t, 0.3, 1.8));
        const cy = lerp(160, 306, span(t, 0.3, 1.8));
        ctx.strokeStyle = C.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 10, cy); ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 30, cy);
        ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy - 10); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + 30);
        ctx.stroke();
        // The scale bar: cold to hot.
        const sc = ctx.createLinearGradient(940, 460, 940, 40);
        sc.addColorStop(0, '#1a1220'); sc.addColorStop(0.5, '#9a4a2e'); sc.addColorStop(0.8, '#e59b24'); sc.addColorStop(1, '#f0d090');
        ctx.fillStyle = sc;
        ctx.fillRect(960, 40, 14, 420);
      });
      brackets(ctx, 580, 520, 60, 150, win(t, 2.0, 2.8));
    }
  }
];

// ================================================================= MIRROWEN: the ice that holds

const DAWN = [[0, '#1a1d22'], [0.55, '#4a4e56'], [1, '#8a8a88']];

/**
 * An icebreaker tug, drawn with its waterline at y = 0 and its bow to the left: a heavy steel hull with a rubber bow
 * fender and a raised foredeck, a two-storey wheelhouse, a banded funnel, a mast and a lifebuoy.
 */
function tug(ctx) {
  const L = keyLight();
  // Mast behind.
  ctx.strokeStyle = '#1a1816';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(60, -70); ctx.lineTo(60, -140); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(60, -136); ctx.lineTo(-30, -16); ctx.moveTo(60, -136); ctx.lineTo(200, -12); ctx.moveTo(48, -120); ctx.lineTo(72, -120); ctx.stroke();
  const hull = () => {
    ctx.beginPath();
    ctx.moveTo(-40, -26);
    ctx.quadraticCurveTo(60, -14, 210, -16);
    ctx.lineTo(222, 0);
    ctx.quadraticCurveTo(220, 22, 200, 26);
    ctx.lineTo(10, 26);
    ctx.quadraticCurveTo(-34, 18, -48, -6);
    ctx.closePath();
  };
  const hg = ctx.createLinearGradient(0, -26, 0, 26);
  hg.addColorStop(0, mix('#2e2a26', L.color, 0.25 * L.power));
  hg.addColorStop(0.5, '#1e1a17');
  hg.addColorStop(1, '#0c0a09');
  ctx.fillStyle = hg;
  hull();
  ctx.fill();
  ctx.save();
  hull();
  ctx.clip();
  ctx.fillStyle = '#5a2418';
  ctx.fillRect(-60, 10, 300, 20);
  weather(ctx, -60, -30, 300, 60, 1, 71);
  ctx.restore();
  // Bow fender: a thick black rubber pad.
  ctx.fillStyle = '#0e0e0e';
  ctx.beginPath(); ctx.moveTo(-42, -24); ctx.quadraticCurveTo(-56, -6, -46, 14); ctx.lineTo(-36, 12); ctx.quadraticCurveTo(-44, -6, -32, -22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(${L.color}, 0.4)`;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-40, -26); ctx.quadraticCurveTo(60, -14, 210, -16); ctx.stroke();
  // Wheelhouse in two tiers, windows lit, then the funnel.
  const tier = (x, y, w, h, c) => {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, mix(c, L.color, 0.25 * L.power));
    g.addColorStop(1, tone(c, -0.35));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = tone(c, -0.5);
    ctx.fillRect(x - 3, y - 4, w + 6, 4);
  };
  tier(30, -56, 110, 38, '#5a4a3a');
  tier(44, -84, 70, 28, '#5a4a3a');
  ctx.fillStyle = 'rgba(229, 190, 120, 0.65)';
  for (let i = 0; i < 4; i++) ctx.fillRect(50 + i * 15, -78, 10, 10);
  ctx.fillStyle = 'rgba(20, 18, 16, 0.8)';
  for (let i = 0; i < 5; i++) ctx.fillRect(40 + i * 19, -48, 12, 10);
  ctx.fillStyle = cylGrad(ctx, 132, 156, '#2a2622');
  ctx.beginPath(); ctx.moveTo(134, -56); ctx.lineTo(130, -106); ctx.lineTo(154, -106); ctx.lineTo(156, -56); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a3a24';
  ctx.fillRect(131, -98, 23, 7);
  // A lifebuoy on the wheelhouse side.
  ctx.strokeStyle = '#c8b8a0';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(126, -37, 6, 0, TAU); ctx.stroke();
}

/** The heated glove, palm up, at (x, y): fingers curled up behind, a padded palm stitched over its heating wires. */
function palmUp(ctx, x, y, clock) {
  const L = keyLight();
  // Fingers behind the palm: tapered, padded, each a little lit along its top.
  for (let i = 0; i < 4; i++) {
    const fx = x - 210 + i * 110;
    const top = y - 250 + Math.abs(i - 1.5) * 34;
    const g = ctx.createLinearGradient(fx - 32, 0, fx + 32, 0);
    g.addColorStop(0, '#1e1b18');
    g.addColorStop(0.4, mix('#3a3430', L.color, 0.2));
    g.addColorStop(1, '#1a1714');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(fx - 34, y - 40);
    ctx.lineTo(fx - 32, top + 30);
    ctx.quadraticCurveTo(fx, top - 8, fx + 32, top + 30);
    ctx.lineTo(fx + 34, y - 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx - 30, top + 60); ctx.quadraticCurveTo(fx, top + 52, fx + 30, top + 60); ctx.stroke();
  }
  // The thumb, folded in from the left.
  ctx.fillStyle = '#26221e';
  ctx.beginPath(); ctx.ellipse(x - 250, y - 40, 40, 70, -0.6, 0, TAU); ctx.fill();
  // The palm: a broad padded pad, with a cuff below it.
  const palm = () => { ctx.beginPath(); ctx.ellipse(x, y, 270, 118, 0, 0, TAU); };
  const pg = ctx.createRadialGradient(x - 60, y - 50, 20, x, y, 300);
  pg.addColorStop(0, mix('#4a423a', L.color, 0.2));
  pg.addColorStop(0.6, '#2e2a26');
  pg.addColorStop(1, '#161412');
  ctx.fillStyle = pg;
  palm();
  ctx.fill();
  ctx.save();
  palm();
  ctx.clip();
  texture(ctx, 'cloth', 0.8, { x: x - 270, y: y - 118, w: 540, h: 236, ox: x, oy: y, scale: 1.5 });
  // Quilted channels over the heating wires, faintly warm.
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 180, y - 40 + i * 22); ctx.bezierCurveTo(x - 80, y - 60 + i * 22, x + 80, y - 20 + i * 22, x + 180, y - 40 + i * 22); ctx.stroke();
    ctx.strokeStyle = `rgba(229, 140, 60, ${0.2 + 0.06 * Math.sin(clock * 2 + i)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 180, y - 37 + i * 22); ctx.bezierCurveTo(x - 80, y - 57 + i * 22, x + 80, y - 17 + i * 22, x + 180, y - 37 + i * 22); ctx.stroke();
  }
  ctx.restore();
}

/** The chip of canal ice: a broken, faceted lump, grey and cloudy, with trapped bubbles and a bright broken edge. */
function iceChip(ctx) {
  const facets = [
    [[580, 470], [610, 390], [660, 420], [640, 480]],
    [[610, 390], [690, 380], [660, 420]],
    [[690, 380], [720, 450], [680, 488], [660, 420]],
    [[660, 420], [680, 488], [640, 480]]
  ];
  const cols = ['#b4bcc2', '#dce2e6', '#8a949c', '#a2acb2'];
  facets.forEach((f, i) => {
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    f.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
  });
  ctx.save();
  ctx.beginPath(); ctx.moveTo(580, 470); ctx.lineTo(610, 390); ctx.lineTo(690, 380); ctx.lineTo(720, 450); ctx.lineTo(680, 488); ctx.closePath(); ctx.clip();
  texture(ctx, 'snow', 0.7, { x: 570, y: 370, w: 160, h: 130 });
  const r = rng(7125);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = 'rgba(240, 244, 248, 0.55)';
    ctx.beginPath(); ctx.arc(600 + r() * 110, 400 + r() * 80, 1 + r() * 2.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(582, 466); ctx.lineTo(610, 390); ctx.lineTo(690, 380); ctx.stroke();
  // Its shadow on the palm.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath(); ctx.ellipse(670, 492, 60, 8, 0, 0, TAU); ctx.fill();
}

const mirrowen = [
  {
    // Grey dawn over a frozen canal town. The lander settles on the quay; the ice holds its reflection like dull glass.
    dur: 5.0,
    say: 'The Avalon settles onto the quay beside the locked supply boats.',
    paint(ctx, t, clock) {
      setLight({ x: 380, y: 210, color: '222, 222, 226', power: 0.55 });
      sky(ctx, DAWN);
      skyGlow(ctx, 470);
      sunDisc(ctx, 22);
      clouds(ctx, 7101, 9, 0, 400, clock, '40, 44, 50');
      town(ctx, -40, 400);
      fog(ctx, 7103, clock, 380, 50, { color: '170, 176, 182', a: 0.35 });
      // The canal, frozen: pale grey ice with boats stuck in it at odd angles.
      const ig = ctx.createLinearGradient(0, 404, 0, 514);
      ig.addColorStop(0, '#b0b8bc');
      ig.addColorStop(1, '#848c92');
      ctx.fillStyle = ig;
      ctx.fillRect(0, 404, W, 110);
      const land = span(t, 0.2, 4.2);
      const ly = lerp(120, 600, land);
      boat(ctx, 300, 440, false, clock);
      boat(ctx, 860, 452, false, clock);
      reflect(ctx, 404, 110, clock, { a: 0.3, tint: '120, 128, 134', ripple: 0 });
      // Cracks and scratches in the ice.
      ctx.strokeStyle = 'rgba(60, 66, 72, 0.4)'; ctx.lineWidth = 1;
      const r = rng(7105);
      ctx.beginPath(); for (let i = 0; i < 24; i++) { const x = r() * W; const y = 410 + r() * 100; ctx.moveTo(x, y); ctx.lineTo(x + 30 - r() * 60, y + r() * 8); } ctx.stroke();
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 404, W, 110); ctx.clip();
      texture(ctx, 'snow', 0.55, { y: 404, h: 110, oy: 404 });
      ctx.restore();
      // The quay in front: a dressed-stone wall with a coping, and the frosted paving behind it.
      ctx.fillStyle = '#3a3631';
      ctx.fillRect(0, 514, W, 18);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      for (let x = 0; x < W; x += 48) ctx.fillRect(x, 514, 1.5, 18);
      ctx.fillStyle = 'rgba(222, 222, 226, 0.35)';
      ctx.fillRect(0, 514, W, 2);
      ground(ctx, 532, '#3a3834', '#1a1918', 'rgba(222, 222, 226, 0.15)', 0, 7106);
      craft(ctx, 640, ly, 1.0, { tilt: lerp(0.1, 0, land), thrust: (1 - win(t, 4.2, 4.7)) * win(t, 0.4, 1.0), clock });
      plume(ctx, 7107, 640, 600, span(t, 3.9, 5.0), win(t, 3.8, 4.1), { color: '214, 220, 226', reach: 420 });
      snow(ctx, 7109, clock, { n: 80, wind: -20, fall: 30, a: 0.5 });
    }
  },
  {
    // An icebreaker tug charges the ice at full steam. Its bow rides up and the ice does not crack. Picks bounce off it.
    dur: 5.6,
    say: 'Even the icebreaker tug rides up onto the barrier without leaving a crack.',
    paint(ctx, t, clock) {
      const hit = win(t, 2.3, 2.4);
      const [sx, sy] = shake(clock, held(t, 2.3, 2.8, 0.1));
      ctx.save();
      ctx.translate(sx, sy);
      scape(ctx, 0, { ...MIRR, gy: 470 }, clock);
      town(ctx, 400, 380);
      // Open black water on the right, where the tug has come from; ice from the middle leftward.
      const wg = ctx.createLinearGradient(0, 470, 0, 590);
      wg.addColorStop(0, '#2a3238');
      wg.addColorStop(1, '#10161a');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 470, W, 120);
      const ig = ctx.createLinearGradient(0, 470, 0, 590);
      ig.addColorStop(0, '#bcc4c8');
      ig.addColorStop(1, '#8a949a');
      ctx.fillStyle = ig;
      ctx.fillRect(0, 470, 740, 120);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 470, 740, 120); ctx.clip();
      texture(ctx, 'snow', 0.6, { y: 470, h: 120, oy: 470 });
      ctx.restore();
      // The ice's broken edge, thick: a lit top lip and a blue-grey face down to the water.
      ctx.fillStyle = '#6a767e';
      ctx.beginPath(); ctx.moveTo(740, 470); ctx.lineTo(752, 474); ctx.lineTo(748, 590); ctx.lineTo(736, 590); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e6eaee'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(740, 470); ctx.lineTo(736, 590); ctx.stroke();
      // The tug: charges in, rides up the ice edge, hangs, slides back.
      const charge = span(t, 0, 2.3);
      const back = span(t, 3.0, 4.6);
      const tx = lerp(1300, 760, charge) + back * 120;
      const ride = hit * (1 - back);
      ctx.save();
      ctx.translate(tx, 500 - ride * 18);
      ctx.rotate(-0.12 * ride);
      tug(ctx);
      ctx.restore();
      // Black smoke from its stack, thick while it pushes.
      plume(ctx, 7111, tx + 90, 390 - ride * 18, clamp01(0.3 + t * 0.15), 0.8 - 0.4 * back, { color: '30, 28, 26', reach: 200, rise: 160 });
      // Spray of powder where the bow hits, and nothing more.
      plume(ctx, 7113, 740, 480, span(t, 2.3, 3.3), hit * (1 - win(t, 3.3, 4.0)), { color: '230, 234, 238', reach: 120, rise: 60 });
      reflect(ctx, 590, 54, clock, { a: 0.4, ripple: 3 });
      // A crew member out on the ice swings a pick; it bounces back with a chip of light.
      const swing = (clock * 1.4) % 1;
      const who = person(ctx, 420, 530, 0.62, { kind: 'local', pose: swing < 0.5 ? 'wave' : 'crouch', f: 1, clock });
      if (swing > 0.5 && swing < 0.6) burst(ctx, Math.floor(clock * 20), who.hand[0] + 10, 530, 0.8, 5);
      person(ctx, 200, 600, 0.72, { kind: 'hand', pose: 'stand', f: 1, clock });
      ctx.restore();
      snow(ctx, 7115, clock, { n: 60, wind: -20, fall: 30, a: 0.4 });
    }
  },
  {
    // A chip of the canal ice in a heated glove. Snowflakes land beside it and melt to beads. The chip stays solid.
    dur: 4.8,
    say: 'objective',
    paint(ctx, t, clock) {
      ctx.fillStyle = '#2a2e34';
      ctx.fillRect(0, 0, W, H);
      fog(ctx, 7121, clock, 300, 300, { color: '120, 126, 132', a: 0.5, n: 6 });
      setLight({ x: 300, y: 100, color: '222, 222, 226', power: 0.6 });
      palmUp(ctx, 640, 470, clock);
      iceChip(ctx);
      // Snowflakes falling onto the palm turn into wet beads where they land.
      const r = rng(7123);
      for (let i = 0; i < 14; i++) {
        const x = 440 + r() * 400;
        const land = 430 + r() * 70;
        if (x > 570 && x < 730) continue;
        const start = r() * 3;
        const fall = win(t, start, start + 1.2);
        if (fall < 1) {
          ctx.fillStyle = 'rgba(236, 240, 244, 0.9)';
          ctx.beginPath(); ctx.arc(x + Math.sin(t * 3 + i) * 6, lerp(80, land, fall), 2.2, 0, TAU); ctx.fill();
        } else {
          // A bead of meltwater: dark where it shows the glove through it, a bright point where it catches the sky.
          ctx.fillStyle = 'rgba(20, 18, 16, 0.5)';
          ctx.beginPath(); ctx.ellipse(x, land + 1, 4.5, 2.8, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(180, 188, 196, 0.6)';
          ctx.beginPath(); ctx.ellipse(x, land, 4, 2.4, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath(); ctx.arc(x - 1.2, land - 0.8, 1, 0, TAU); ctx.fill();
        }
      }
      // The wrist readout: the glove well above freezing.
      device(ctx, 960, 140, 150, 210, win(t, 1.4, 2.0), () => {
        ctx.fillStyle = '#26221e';
        ctx.fillRect(65, 20, 20, 170);
        const k = 0.72;
        ctx.fillStyle = C.amber;
        ctx.fillRect(68, 187 - 164 * k, 14, 164 * k);
        ctx.fillStyle = C.dust;
        ctx.fillRect(56, 130, 38, 2);
        ctx.font = '400 13px Quantico, monospace';
        ctx.textAlign = 'right';
        ctx.fillText('0°', 50, 135);
      });
      brackets(ctx, 650, 434, 170, 130, win(t, 2.6, 3.4));
    }
  }
];

// ================================================================= KETTLE: the back door

/** Sparks thrown from (x, y): bright points flying out in arcs and dying. */
function sparks(ctx, x, y, clock, n, rate, reach, rise) {
  for (let i = 0; i < n; i++) {
    const life = (clock * rate + i / n) % 1;
    const dir = (i % 7) / 3.5 - 1;
    const px = x + dir * life * reach;
    const py = y - Math.sin(life * Math.PI) * rise * (0.5 + (i % 3) * 0.3) + life * 20;
    const vx = dir * reach;
    const vy = -Math.cos(life * Math.PI) * rise;
    const len = 0.012;
    ctx.strokeStyle = `rgba(255, 210, 140, ${1 - life})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - vx * len, py - vy * len); ctx.stroke();
  }
}

/** A steel I-beam stanchion from y0 to y1 at x, w wide: flanges lit on the light's side, the web darker between. */
function ibeam(ctx, x, y0, y1, w) {
  const L = keyLight();
  const ld = L.x < x + w / 2 ? -1 : 1;
  ctx.fillStyle = '#17130f';
  ctx.fillRect(x, y0, w, y1 - y0);
  ctx.fillStyle = mix('#2a2420', L.color, 0.25 * L.power);
  ctx.fillRect(ld > 0 ? x + w - 6 : x, y0, 6, y1 - y0);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(x + w / 2 - 2, y0, 4, y1 - y0);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  for (let y = y0 + 40; y < y1; y += 70) ctx.fillRect(x + 2, y, w - 4, 2);
}

/** A roof truss between two points, d deep, barely lit: top and bottom chords with web diagonals between them. */
function truss2(ctx, x0, y0, x1, y1, d) {
  ctx.strokeStyle = '#16120f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, y0); ctx.lineTo((x0 + x1) / 2, y0 - d * 0.6); ctx.lineTo(x1, y1);
  ctx.moveTo(x0, y0 + d); ctx.lineTo(x1, y1 + d);
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = lerp(x0, x1, u);
    const top = y0 - d * 0.6 * (1 - Math.abs(u - 0.5) * 2);
    ctx.moveTo(x, top); ctx.lineTo(x, y0 + d);
    if (i < n) { ctx.moveTo(x, y0 + d); ctx.lineTo(lerp(x0, x1, (i + 1) / n), y0 - d * 0.6 * (1 - Math.abs((i + 1) / n - 0.5) * 2)); }
  }
  ctx.stroke();
}

/**
 * The foundry ladle at (x, y), tipped by `tilt`: a tapered steel bucket with a pouring lip, trunnions and a bail, its
 * rim glowing with the iron inside.
 */
function ladle(ctx, x, y, tilt) {
  ctx.strokeStyle = '#3c3833';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 58, y); ctx.lineTo(x, y - 58); ctx.lineTo(x + 58, y); ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = cylGrad(ctx, -60, 60, '#3a3430');
  ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(60, -40); ctx.lineTo(46, 46); ctx.quadraticCurveTo(0, 56, -46, 46); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(60, -40); ctx.lineTo(46, 46); ctx.quadraticCurveTo(0, 56, -46, 46); ctx.closePath(); ctx.clip();
  weather(ctx, -60, -46, 120, 100, 1, 81);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  for (const yy of [-20, 10, 34]) ctx.fillRect(-60, yy, 120, 3);
  ctx.restore();
  ctx.fillStyle = '#2a2420';
  ctx.beginPath(); ctx.arc(-58, 0, 7, 0, TAU); ctx.arc(58, 0, 7, 0, TAU); ctx.fill();
  // The rim and the iron just under it, white-hot.
  ctx.fillStyle = '#2a2420';
  ctx.fillRect(-64, -46, 128, 7);
  ctx.fillStyle = '#f8c070';
  ctx.beginPath(); ctx.ellipse(0, -42, 58, 4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a2420';
  ctx.beginPath(); ctx.moveTo(56, -46); ctx.lineTo(74, -50); ctx.lineTo(70, -40); ctx.lineTo(58, -38); ctx.closePath(); ctx.fill();
  ctx.restore();
}

const kettle = [
  {
    // Night at the foundry. The lander sets down in the yard among the ore heaps, lit by the furnace doors.
    dur: 5.0,
    paint(ctx, t, clock) {
      scape(ctx, 0, KETTLE, clock);
      foundry(ctx, 640, GY - 10, clock);
      heap(ctx, 200, GY + 10, 260, 70, { base: '#4a3a2c', grain: 'rock', seed: 8101, lumps: 18, lumpColors: ['#6a5644', '#2a2018', '#4a3a2c'] });
      heap(ctx, 420, GY + 14, 180, 44, { base: '#42342a', grain: 'rock', seed: 8102, lumps: 10, lumpColors: ['#6a5644', '#2a2018', '#4a3a2c'] });
      const land = span(t, 0.2, 4.2);
      const ly = lerp(120, GY + 30, land);
      craft(ctx, 330, ly, 0.85, { tilt: lerp(-0.1, 0, land), thrust: (1 - win(t, 4.2, 4.6)) * win(t, 0.3, 0.8), clock });
      grade(ctx, '6, 4, 3', 0.35);
      light(ctx, () => {
        pool(ctx, 820, GY + 10, 260, '229, 140, 60', 0.45);
        cone(ctx, 820, GY - 60, Math.PI * 0.55, 0.5, 260, '229, 140, 60', 0.18);
      });
      craftLamps(ctx, 330, ly, 0.85, lerp(-0.1, 0, land), 0.8);
      // Sparks spilling out of the furnace door.
      sparks(ctx, 820, GY - 40, clock, 18, 1.3, 60, 50);
      plume(ctx, 8103, 330, GY + 30, span(t, 3.9, 5.0), win(t, 3.8, 4.1), { color: '90, 74, 60', reach: 300 });
    }
  },
  {
    // Inside: the ladle pours. On the wall the gate counters run: forty tons of ore in, and still counting iron out.
    dur: 5.6,
    paint(ctx, t, clock) {
      setLight({ x: 450, y: GY - 40, color: '236, 150, 60', power: 0.8 });
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(0, 0, W, H);
      // The hall: steel stanchions down each side, roof trusses in the dark, a crane girder across, the ladle on its hook.
      for (let i = 0; i < 4; i++) truss2(ctx, i * 360 - 80, 40, i * 360 + 280, 40, 50);
      for (let i = 0; i < 6; i++) ibeam(ctx, 60 + i * 240, 80, GY, 30);
      ctx.fillStyle = '#221c18';
      ctx.fillRect(0, 118, W, 26);
      ctx.fillStyle = 'rgba(240, 180, 110, 0.25)';
      ctx.fillRect(0, 142, W, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      for (let x = 0; x < W; x += 40) ctx.fillRect(x, 120, 2, 22);
      // The crab on the girder and its chains down to the ladle's bail.
      ctx.fillStyle = '#2e2622';
      ctx.fillRect(350, 104, 60, 20);
      const tilt = 0.5 + 0.1 * Math.sin(clock * 0.4);
      ctx.strokeStyle = '#3c3833'; ctx.lineWidth = 3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(372, 144); ctx.lineTo(372, 222); ctx.moveTo(388, 144); ctx.lineTo(388, 222); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#3c3833';
      ctx.fillRect(366, 220, 28, 10);
      ladle(ctx, 380, 280, tilt);
      // The stream of iron into the moulds, and its light on everything.
      ctx.strokeStyle = 'rgba(255, 150, 60, 0.5)';
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(430, 262); ctx.quadraticCurveTo(452, 330, 450, GY - 30); ctx.stroke();
      ctx.strokeStyle = '#ffe0a0';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(430, 262); ctx.quadraticCurveTo(452, 330, 450, GY - 30); ctx.stroke();
      // Pig moulds in a line on the sand floor: one filling, those behind it glowing as they cool, those ahead empty.
      for (let i = 0; i < 6; i++) {
        const mx = 300 + i * 60;
        ctx.fillStyle = '#2a2420';
        ctx.beginPath(); ctx.moveTo(mx, GY - 30); ctx.lineTo(mx + 50, GY - 30); ctx.lineTo(mx + 46, GY); ctx.lineTo(mx + 4, GY); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#100c0a';
        ctx.fillRect(mx + 5, GY - 30, 40, 5);
        if (i <= 2) {
          const hot = i === 2 ? 1 : 0.5 - i * 0.15;
          ctx.fillStyle = `rgba(240, ${110 + 80 * hot}, 50, ${0.5 + 0.5 * hot})`;
          ctx.fillRect(mx + 5, GY - 30, 40, 5);
        }
        ctx.fillStyle = 'rgba(240, 180, 110, 0.3)';
        ctx.fillRect(mx, GY - 31, 50, 1.2);
      }
      light(ctx, () => {
        halo(ctx, 450, GY - 40, 260, '236, 150, 60', 0.4);
        halo(ctx, 450, 300, 120, '255, 216, 144', 0.25);
      });
      sparks(ctx, 450, GY - 30, clock, 30, 1.6, 160, 90);
      ground(ctx, GY, '#2a2018', '#0c0908', 'rgba(236, 150, 60, 0.2)', 0, 8111);
      // Workers in silhouette; the survey hand looking up at the board.
      person(ctx, 250, GY, 0.66, { kind: 'local', pose: 'point', f: 1, clock });
      person(ctx, 640, GY, 0.66, { kind: 'local', pose: 'stand', f: -1, clock });
      person(ctx, lerp(1300, 940, span(t, 0, 1.6)), GY, 0.72, { kind: 'hand', pose: t < 1.6 ? 'walk' : 'stand', phase: t * 7.5, f: -1, clock });
      counter(ctx, 880, 250, 'ORE IN', '40 t', win(t, 1.4, 1.8));
      const out = Math.round(lerp(28, 50, span(t, 2.0, 4.6)));
      counter(ctx, 1060, 250, 'IRON OUT', `${out} t`, win(t, 1.7, 2.1));
      alpha(ctx, win(t, 4.6, 4.9) * (0.6 + 0.4 * Math.sin(clock * 8)), () => { ctx.strokeStyle = C.danger; ctx.lineWidth = 3; ctx.strokeRect(986, 216, 148, 68); });
      shimmer(ctx, 140, 380, clock, 2.5, 300, 600);
    }
  },
  {
    // Behind the foundry, in the dark: an unmarked hauler unloading crates of finished ingots down a back chute.
    dur: 5.0,
    say: 'objective',
    paint(ctx, t, clock) {
      scape(ctx, 0, { ...KETTLE, light: { x: 1080, y: 150, color: '196, 200, 212', power: 0.4 }, moon: [1080, 150, 28, '#8f887b', '#15130f'] }, clock);
      // The foundry's blind back wall and its chute.
      building(ctx, -40, GY, 560, GY - 200, { base: '#2a221c', roof: 'flat', windows: null, seed: 8131, depth: 0, fittings: true, wear: 1 });
      ctx.fillStyle = '#0c0a08';
      ctx.fillRect(470, GY - 170, 40, 50);
      ctx.fillStyle = '#3a3029';
      ctx.beginPath(); ctx.moveTo(470, GY - 130); ctx.lineTo(520, GY - 160); ctx.lineTo(580, GY - 110); ctx.lineTo(540, GY - 86); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(196, 200, 212, 0.25)';
      ctx.beginPath(); ctx.moveTo(470, GY - 130); ctx.lineTo(520, GY - 160); ctx.lineTo(522, GY - 157); ctx.lineTo(474, GY - 127); ctx.closePath(); ctx.fill();
      // The hauler, no markings, low on its skids, its ramp down.
      ctx.fillStyle = '#16140f';
      ctx.fillRect(820, GY - 16, 300, 16);
      darkShip(ctx, 990, GY - 60, 1.3, 0.6);
      ctx.fillStyle = '#0a0908';
      ctx.beginPath(); ctx.moveTo(800, GY - 40); ctx.lineTo(860, GY - 50); ctx.lineTo(820, GY); ctx.lineTo(760, GY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(229, 190, 120, 0.25)';
      ctx.fillRect(808, GY - 46, 50, 1.5);
      // Two hooded figures carry a crate from the hauler to the chute, over and over.
      const cyc = (t * 0.5) % 1;
      const cx = lerp(760, 560, cyc < 0.5 ? cyc * 2 : 2 - cyc * 2);
      const f = cyc < 0.5 ? -1 : 1;
      person(ctx, cx, GY, 0.6, { kind: 'hood', pose: 'walk', phase: t * 7, f, clock });
      person(ctx, cx + 70, GY, 0.6, { kind: 'hood', pose: 'walk', phase: t * 7 + 1.4, f, clock });
      if (cyc < 0.5) crate(ctx, cx + 35, GY - 56, 78, 26, { base: '#4a3a2c', seed: 8133, shadow: false });
      // One crate dropped by the hauler's ramp, split open: bars with a mark on them.
      crate(ctx, 735, GY, 70, 24, { base: '#4a3a2c', seed: 8134 });
      ingots(ctx, 680, GY - 4, 5);
      alpha(ctx, win(t, 2.4, 3.0), () => fifthMark(ctx, 660, GY - 34, 7, C.rust, 2));
      // The survey hand, low behind an ore heap in the foreground.
      heap(ctx, 330, GY + 76, 300, 80, { base: '#3a2e24', grain: 'rock', seed: 8121, lumps: 16, lumpColors: ['#5a4a3a', '#2a2018', '#4a3a2c'] });
      person(ctx, 360, GY + 70, 0.86, { kind: 'hand', pose: 'crouch', f: 1, clock });
      grade(ctx, '4, 5, 9', 0.4);
      light(ctx, () => pool(ctx, 980, GY, 200, '229, 190, 120', 0.12));
      brackets(ctx, 700, GY - 20, 120, 60, win(t, 2.8, 3.6));
    }
  }
];

// ================================================================= TEETER: the beat under the ponds

/** The lander seen from straight above (or, with `shade`, its shadow): a tapered hull, canopy, pods and fins. */
function landerTop(ctx, shade) {
  const hull = () => {
    ctx.beginPath();
    ctx.moveTo(72, 0); ctx.quadraticCurveTo(64, -20, 30, -24); ctx.lineTo(-56, -26); ctx.lineTo(-66, -14); ctx.lineTo(-66, 14); ctx.lineTo(-56, 26); ctx.lineTo(30, 24);
    ctx.quadraticCurveTo(64, 20, 72, 0);
    ctx.closePath();
  };
  if (shade) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    hull();
    ctx.fill();
    ctx.fillRect(-50, -40, 30, 80);
    return;
  }
  // Engine pods and fins out to the sides.
  ctx.fillStyle = '#3a352f';
  ctx.fillRect(-50, -40, 30, 14);
  ctx.fillRect(-50, 26, 30, 14);
  const g = ctx.createLinearGradient(0, -26, 0, 26);
  g.addColorStop(0, '#7a7268');
  g.addColorStop(0.5, '#5a544c');
  g.addColorStop(1, '#3a352f');
  ctx.fillStyle = g;
  hull();
  ctx.fill();
  ctx.save();
  hull();
  ctx.clip();
  weather(ctx, -70, -30, 144, 60, 0.6, 9131);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(30, 0); ctx.moveTo(-20, -24); ctx.lineTo(-20, 24); ctx.stroke();
  ctx.fillStyle = '#1a1c20';
  ctx.beginPath(); ctx.moveTo(62, 0); ctx.quadraticCurveTo(56, -12, 36, -12); ctx.lineTo(36, 12); ctx.quadraticCurveTo(56, 12, 62, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(200, 210, 220, 0.35)';
  ctx.fillRect(40, -10, 14, 2);
}

const PONDS = ['#7a9488', '#a2ae9c', '#b49c96', '#d6d0c0', '#8aa094', '#c6b8b0', '#94a29a'];

const teeter = [
  {
    // Straight down over the ponds: a patchwork of brines, from green to rose to white crust. The lander's shadow crosses it.
    dur: 5.0,
    paint(ctx, t, clock) {
      const pan = lerp(0, 260, t / 5);
      camera(ctx, 640 + pan, 360, 1.05, () => {
        // The dikes between the ponds: packed earth, rutted, a track along the top.
        ctx.fillStyle = '#a49a86';
        ctx.fillRect(-200, -200, W + 800, H + 400);
        texture(ctx, 'grit', 0.8, { x: -200, y: -200, w: W + 800, h: H + 400, scale: 1.5 });
        // The dikes follow surveyed lines that have wandered over the years: a jittered grid, so no two ponds are the
        // same shape. Each pond is that grid cell pulled in from the dike by its own amount.
        const r = rng(9101);
        const NX = 10;
        const NY = 6;
        const V = [];
        for (let j = 0; j <= NY; j++) {
          V.push([]);
          for (let i = 0; i <= NX; i++) {
            const edge = i === 0 || j === 0 || i === NX || j === NY;
            V[j].push([-120 + i * 190 + (edge ? 0 : (r() - 0.5) * 70), -60 + j * 170 + (edge ? 0 : (r() - 0.5) * 50)]);
          }
        }
        // Tyre ruts along a few dike tops.
        ctx.strokeStyle = 'rgba(70, 60, 46, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        [2, 4].forEach(j => { for (const off of [-4, 4]) { ctx.moveTo(V[j][0][0], V[j][0][1] + off); for (let i = 1; i <= NX; i++) ctx.lineTo(V[j][i][0], V[j][i][1] + off); } });
        ctx.stroke();
        for (let j = 0; j < NY; j++) {
          for (let i = 0; i < NX; i++) {
            const q = [V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]];
            const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4;
            const cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
            const inset = 0.08 + r() * 0.05;
            const pts = q.map(([px, py]) => [px + (cx - px) * inset, py + (cy - py) * inset]);
            const c = PONDS[Math.floor(r() * PONDS.length)];
            const dry = r();
            const path = () => { ctx.beginPath(); pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); };
            // The brine: deeper colour in the middle, paling to a white salt crust where it has dried at the edges.
            path();
            const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
            g.addColorStop(0, mix(c, '#000000', 0.14));
            g.addColorStop(0.7, c);
            g.addColorStop(1, mix(c, '#f0ece0', 0.55));
            ctx.fillStyle = g;
            ctx.fill();
            ctx.save();
            path(); ctx.clip();
            texture(ctx, 'snow', 0.35, { x: cx - 120, y: cy - 100, w: 240, h: 200, ox: cx * 3, oy: cy * 3 });
            // Ponds further along the chain have dried back from one side, leaving a crust shelf.
            if (dry > 0.55) {
              const k = (dry - 0.55) / 0.45;
              const sg = ctx.createLinearGradient(pts[0][0], pts[0][1], cx, cy);
              sg.addColorStop(0, 'rgba(236, 232, 220, 0.9)');
              sg.addColorStop(clamp01(0.35 + k * 0.5), 'rgba(236, 232, 220, 0.5)');
              sg.addColorStop(1, 'rgba(236, 232, 220, 0)');
              ctx.fillStyle = sg;
              ctx.fillRect(cx - 120, cy - 100, 240, 200);
            }
            // The crust rim along the dike, and the dike's shadow on the water's near edge.
            path();
            ctx.strokeStyle = 'rgba(240, 236, 226, 0.7)';
            ctx.lineWidth = 9;
            ctx.stroke();
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(pts[3][0], pts[3][1]); ctx.lineTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.stroke();
            // Wind ripples catching the overcast light, drifting slowly across.
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const yy = cy - 80 + ((k * 28 + clock * 6 + i * 11) % 170);
              ctx.moveTo(cx - 110, yy); ctx.quadraticCurveTo(cx, yy - 4, cx + 110, yy + 2);
            }
            ctx.stroke();
            ctx.restore();
          }
        }
        // The lander from above, and its shadow offset by the soft light.
        const lx = lerp(-200, 1000, span(t, 0, 4.6));
        const ly = lerp(80, 300, span(t, 0, 4.6));
        const alt = 1 - span(t, 3.0, 4.6);
        ctx.save(); ctx.translate(lx + 40 + alt * 60, ly + 30 + alt * 40); ctx.rotate(0.35);
        landerTop(ctx, true); ctx.restore();
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(0.35);
        landerTop(ctx, false);
        ctx.restore();
      });
      veil(ctx, 60, 200, '230, 226, 216', 0.25);
    }
  },
  {
    // On the dike. Not a sound, nothing moving. The survey hand kneels and lays a palm on the ground: every pond ripples at once.
    dur: 5.6,
    paint(ctx, t, clock) {
      const hy = 360;
      setLight({ x: 640, y: 120, color: '236, 232, 220', power: 0.5 });
      sky(ctx, [[0, '#6a6a66'], [1, '#c8c4ba']]);
      clouds(ctx, 9111, 8, 0, hy, clock, '120, 118, 112');
      // The far dikes, a thin pale line on the horizon.
      ctx.fillStyle = '#8a8478';
      ctx.fillRect(0, hy - 4, W, 6);
      const wg = ctx.createLinearGradient(0, hy, 0, H);
      wg.addColorStop(0, '#6a7072');
      wg.addColorStop(1, '#3a4042');
      ctx.fillStyle = wg;
      ctx.fillRect(0, hy, W, H - hy);
      // The pump house, far off down the dike.
      building(ctx, 1010, hy, 60, 40, { base: '#4a443c', roof: 'shed', windows: null, seed: 9113, depth: 10, fittings: false, wear: 1 });
      stack(ctx, 1035, hy - 40, 7, 26, { base: '#3a3631', bands: 2, ladder: false, seed: 9114 });
      reflect(ctx, hy + 2, 300, clock, { a: 0.75, tint: '70, 78, 80', ripple: 1 });
      // A salt crust floating in the near water.
      const sr = rng(9115);
      for (let i = 0; i < 40; i++) {
        const y = hy + 10 + sr() ** 1.6 * (H - hy - 10);
        const k = (y - hy) / (H - hy);
        ctx.fillStyle = `rgba(236, 232, 220, ${0.2 + 0.2 * sr()})`;
        ctx.beginPath(); ctx.ellipse(sr() * W, y, 10 + k * 50 * sr(), 1 + k * 5, 0, 0, TAU); ctx.fill();
      }
      // The dike runs from the viewer to the horizon: packed earth with a lit edge and a stone-faced side.
      const dike = () => { ctx.beginPath(); ctx.moveTo(560, H); ctx.lineTo(630, hy); ctx.lineTo(650, hy); ctx.lineTo(820, H); ctx.closePath(); };
      const dg = ctx.createLinearGradient(0, hy, 0, H);
      dg.addColorStop(0, '#a49c8c');
      dg.addColorStop(1, '#8a8274');
      ctx.fillStyle = dg;
      dike();
      ctx.fill();
      ctx.save();
      dike();
      ctx.clip();
      texture(ctx, 'grit', 0.9, { y: hy, h: H - hy, scale: 1.2 });
      ctx.strokeStyle = 'rgba(70, 64, 54, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(650, H); ctx.lineTo(638, hy); ctx.moveTo(730, H); ctx.lineTo(644, hy); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#6a6458';
      ctx.beginPath(); ctx.moveTo(820, H); ctx.lineTo(650, hy); ctx.lineTo(652, hy); ctx.lineTo(850, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(236, 230, 216, 0.5)';
      ctx.beginPath(); ctx.moveTo(560, H); ctx.lineTo(630, hy); ctx.lineTo(634, hy); ctx.lineTo(574, H); ctx.closePath(); ctx.fill();
      // The beat: from the moment the palm goes down, rings rise on every pond together.
      const on = win(t, 2.4, 2.8);
      if (on > 0) {
        const pts = [[300, 420], [180, 560], [420, 600], [960, 430], [1100, 560], [880, 610], [520, 390], [760, 395]];
        pts.forEach(([x, y]) => ripples(ctx, x, y, clock, { n: 2, period: 0.9, r: 30 + (y - hy) * 0.4, a: 0.4 * on, flat: 0.18 }));
      }
      const kneel = span(t, 1.8, 2.4);
      person(ctx, 690, 640, 0.95, { kind: 'hand', pose: t < 1.6 ? 'walk' : 'stand', phase: t * 7.5, f: -1, clock, crouch: kneel });
    }
  },
  {
    // The "abandoned" pump house: boarded up, rusted. Through the grime on its one window, machinery turns under a lamp.
    dur: 4.8,
    say: 'objective',
    paint(ctx, t, clock) {
      const [qx, qy] = shake(clock, 0.12);
      ctx.save();
      ctx.translate(qx, qy);
      // Corrugated wall: each fold lit on one face and shaded on the other, streaked with rust from the bolts down.
      const cg = ctx.createLinearGradient(0, 0, 18, 0);
      cg.addColorStop(0, '#2e2a26');
      cg.addColorStop(0.35, '#5a544a');
      cg.addColorStop(0.55, '#4a453e');
      cg.addColorStop(1, '#26231f');
      ctx.save();
      ctx.fillStyle = '#3a3631';
      ctx.fillRect(-20, -20, W + 40, H + 40);
      for (let x = -18; x < W + 18; x += 18) { ctx.save(); ctx.translate(x, 0); ctx.fillStyle = cg; ctx.fillRect(0, -20, 18, H + 40); ctx.restore(); }
      ctx.restore();
      weather(ctx, -20, -20, W + 40, H + 40, 1.2, 912);
      const rr = rng(9122);
      for (let i = 0; i < 14; i++) {
        const x = 40 + i * 90 + rr() * 40;
        const y0 = 40 + rr() * 120;
        const g = ctx.createLinearGradient(0, y0, 0, y0 + 300);
        g.addColorStop(0, 'rgba(154, 74, 46, 0.45)');
        g.addColorStop(1, 'rgba(154, 74, 46, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y0, 5 + rr() * 6, 300);
      }
      ctx.fillStyle = '#26231f';
      for (let x = 9; x < W; x += 54) { ctx.beginPath(); ctx.arc(x, 60, 2.5, 0, TAU); ctx.arc(x, 640, 2.5, 0, TAU); ctx.fill(); }
      // The window, and inside it: a lamp, a flywheel, a piston, all running.
      ctx.save();
      ctx.beginPath(); ctx.rect(420, 180, 440, 280); ctx.clip();
      ctx.fillStyle = '#1a140e';
      ctx.fillRect(420, 180, 440, 280);
      light(ctx, () => halo(ctx, 640, 220, 260, '229, 170, 90', 0.4));
      // A lamp under a tin shade.
      ctx.fillStyle = '#2a2622';
      ctx.beginPath(); ctx.moveTo(620, 196); ctx.lineTo(660, 196); ctx.lineTo(672, 210); ctx.lineTo(608, 210); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe0a0';
      ctx.beginPath(); ctx.ellipse(640, 211, 10, 3, 0, 0, TAU); ctx.fill();
      ctx.fillRect(639, 180, 2, 16);
      // The engine: a flywheel with spokes turning, a crank, a connecting rod to a piston in its cylinder.
      const a = clock * 2.6;
      ctx.strokeStyle = '#4a453e'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(560, 360, 70, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(240, 200, 140, 0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(560, 360, 75, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
      ctx.strokeStyle = '#3c3833'; ctx.lineWidth = 5;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const sa = a + (k / 6) * TAU; ctx.moveTo(560, 360); ctx.lineTo(560 + Math.cos(sa) * 64, 360 + Math.sin(sa) * 64); }
      ctx.stroke();
      ctx.fillStyle = '#5b554c';
      ctx.beginPath(); ctx.arc(560, 360, 10, 0, TAU); ctx.fill();
      const cx = 560 + Math.cos(a) * 40;
      const cy = 360 + Math.sin(a) * 40;
      const px = 700 + Math.cos(a) * 40;
      ctx.strokeStyle = '#6b625a'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, 360); ctx.stroke();
      ctx.fillStyle = cylGrad(ctx, 690, 830, '#5b554c');
      ctx.fillRect(740, 326, 90, 68);
      ctx.fillStyle = '#7a7268';
      ctx.fillRect(px, 344, 46, 32);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      for (let k = 0; k < 4; k++) ctx.fillRect(760 + k * 18, 326, 3, 68);
      // A hooded figure crosses behind the glass.
      const fx = lerp(380, 920, span(t, 1.6, 3.6));
      person(ctx, fx, 480, 1.0, { kind: 'hood', pose: 'walk', phase: t * 7, f: 1, clock });
      // Grime on the glass.
      const gg = ctx.createRadialGradient(640, 320, 60, 640, 320, 300);
      gg.addColorStop(0, 'rgba(90, 84, 70, 0.15)');
      gg.addColorStop(1, 'rgba(90, 84, 70, 0.7)');
      ctx.fillStyle = gg;
      ctx.fillRect(420, 180, 440, 280);
      texture(ctx, 'grime', 0.9, { x: 420, y: 180, w: 440, h: 280, scale: 1.4 });
      ctx.restore();
      ctx.strokeStyle = '#26221e'; ctx.lineWidth = 10;
      ctx.strokeRect(420, 180, 440, 280);
      ctx.beginPath(); ctx.moveTo(640, 180); ctx.lineTo(640, 460); ctx.moveTo(420, 320); ctx.lineTo(860, 320); ctx.stroke();
      ctx.strokeStyle = 'rgba(240, 226, 196, 0.15)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(415, 175); ctx.lineTo(865, 175); ctx.stroke();
      // A board nailed half across it: grain, a split end, two rusty nail heads.
      ctx.save(); ctx.translate(640, 440); ctx.rotate(-0.12);
      const bg = ctx.createLinearGradient(0, -20, 0, 14);
      bg.addColorStop(0, '#6a5440');
      bg.addColorStop(1, '#3a2c20');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(-300, -20); ctx.lineTo(300, -20); ctx.lineTo(296, -2); ctx.lineTo(304, 14); ctx.lineTo(-300, 14); ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.rect(-300, -20, 604, 34); ctx.clip();
      ctx.strokeStyle = 'rgba(30, 20, 12, 0.35)'; ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-300, -16 + k * 5.5); ctx.bezierCurveTo(-100, -18 + k * 5.5, 100, -12 + k * 5.5, 304, -15 + k * 5.5); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = '#5a2a18';
      for (const nx of [-270, 270]) { ctx.beginPath(); ctx.arc(nx, -8, 3, 0, TAU); ctx.arc(nx, 4, 3, 0, TAU); ctx.fill(); }
      ctx.restore();
      ctx.restore();
      brackets(ctx, 640, 320, 440, 280, win(t, 3.2, 4.0));
    }
  }
];

// ================================================================= VERDIGRIS: the fort in the storm

/** A sandbag at (x, y): a filled sack, rounded, tied off at one end, lit on top, with the weave showing. */
function sandbag(ctx, x, y, s, seed) {
  const L = keyLight();
  const g = ctx.createLinearGradient(0, y - 11 * s, 0, y + 11 * s);
  g.addColorStop(0, mix('#7a6a4c', L.color, 0.25 * L.power));
  g.addColorStop(0.6, '#5a4a34');
  g.addColorStop(1, '#2e2618');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y);
  ctx.quadraticCurveTo(x - 20 * s, y - 11 * s, x - 4 * s, y - 11 * s);
  ctx.quadraticCurveTo(x + 14 * s, y - 12 * s, x + 20 * s, y - 4 * s);
  ctx.lineTo(x + 25 * s, y - 6 * s);
  ctx.lineTo(x + 24 * s, y + 3 * s);
  ctx.lineTo(x + 20 * s, y + 3 * s);
  ctx.quadraticCurveTo(x + 14 * s, y + 11 * s, x - 4 * s, y + 11 * s);
  ctx.quadraticCurveTo(x - 20 * s, y + 11 * s, x - 20 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 9 * s); ctx.quadraticCurveTo(x - 4 * s, y, x - 8 * s, y + 9 * s); ctx.stroke();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(x + 19 * s, y - 5 * s, 2 * s, 8 * s);
}

const STORM = { sky: [[0, '#06080a'], [0.5, '#14181a'], [1, '#2a3024']], far: '#101410', mid: '#161a12', ground: ['#22281c', '#0c0e0a'], gy: GY, seed: 1001, farAmp: 18, midAmp: 10, light: { x: 900, y: 120, color: '180, 190, 170', power: 0.25 }, clouds: 14 };

const verdigris = [
  {
    // Rain and dark. Lightning shows the radio fort for an instant; the lander comes down through the rain, lamps cutting it.
    dur: 5.0,
    paint(ctx, t, clock) {
      const f1 = held(t, 0.7, 1.0, 0.05) * (Math.sin(t * 90) > -0.4 ? 1 : 0.3);
      const f2 = held(t, 3.7, 3.95, 0.05);
      scape(ctx, 0, STORM, clock);
      fort(ctx, 900, GY - 10, clock);
      reeds(ctx, 0, W, GY + 4, 1011, clock);
      const land = span(t, 0.3, 4.4);
      const ly = lerp(80, GY, land);
      craft(ctx, 420, ly, 0.9, { tilt: lerp(0.08, 0, land) + Math.sin(clock * 3) * 0.02, thrust: (1 - win(t, 4.4, 4.8)) * win(t, 0.5, 1.0), clock });
      grade(ctx, '3, 4, 5', 0.5 * (1 - Math.max(f1, f2)));
      craftLamps(ctx, 420, ly, 0.9, lerp(0.08, 0, land), 1);
      light(ctx, () => pool(ctx, 420, GY, 160 + 200 * land, LAMP, 0.25 * land));
      bolt(ctx, 1003, 1060, 60, GY - 300, f1);
      bolt(ctx, 1007, 180, 60, GY - 200, f2);
      flash(ctx, 0.35 * Math.max(f1, f2));
      rain(ctx, 1009, clock, { n: 320, a: 0.32, ground: GY });
    }
  },
  {
    // The fort's crew passes sandbags hand to hand to wall off the water intake. The green water climbs toward it.
    dur: 5.6,
    paint(ctx, t, clock) {
      scape(ctx, 0, STORM, clock);
      // The fort wall and the intake grate at its foot.
      building(ctx, -40, GY, 340, GY - 160, { base: '#34382e', roof: 'flat', windows: null, seed: 9201, depth: 0, fittings: false, wear: 1.2 });
      ctx.fillStyle = '#0c0e0a';
      ctx.fillRect(220, GY - 60, 60, 60);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = cylGrad(ctx, 222 + i * 16, 228 + i * 16, '#4a453e');
        ctx.fillRect(222 + i * 16, GY - 60, 5, 60);
      }
      ctx.fillStyle = 'rgba(180, 190, 170, 0.2)';
      ctx.fillRect(216, GY - 64, 68, 4);
      // The runoff: a green sheet coming in from the right, rain pocking it.
      const reach = lerp(1300, 520, span(t, 0, 5.6));
      const g = ctx.createLinearGradient(reach, 0, W, 0);
      g.addColorStop(0, 'rgba(120, 161, 66, 0.25)');
      g.addColorStop(0.3, 'rgba(94, 122, 58, 0.6)');
      g.addColorStop(1, 'rgba(70, 96, 44, 0.7)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(reach, GY + 56);
      for (let y = GY + 56; y >= GY - 4; y -= 6) ctx.lineTo(reach + Math.sin(y * 0.3 + clock * 2) * 6, y);
      ctx.lineTo(W + 20, GY - 4); ctx.lineTo(W + 20, GY + 56);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 10; i++) {
        const rx = reach + 20 + ((i * 97 + clock * 60) % Math.max(1, W - reach));
        ripples(ctx, rx, GY + 20 + (i % 3) * 10, clock + i * 0.3, { n: 1, period: 0.7, r: 10, color: '180, 210, 140', a: 0.3, flat: 0.3 });
      }
      // The wall of sandbags, growing.
      const bags = Math.floor(lerp(2, 14, span(t, 0.4, 5.2)));
      for (let i = 0; i < bags; i++) {
        const row = Math.floor(i / 5);
        const col = i % 5;
        sandbag(ctx, 330 + col * 36 + (row % 2) * 18, GY - 10 - row * 18, 1, i);
      }
      // The chain of crew: a bag passes from hand to hand.
      const xs = [1000, 870, 740, 610];
      const pass = (t * 1.6) % 1;
      const k = Math.floor(t * 1.6) % 3;
      xs.forEach((x, i) => person(ctx, x, GY, 0.64, { kind: i === 0 ? 'hand' : 'local', pose: i === k || i === k + 1 ? 'point' : 'stand', f: -1, clock }));
      const bx = lerp(xs[k] - 30, xs[k + 1] - 30, pass);
      sandbag(ctx, bx, GY - 80 - Math.sin(pass * Math.PI) * 14, 1, 99);
      grade(ctx, '3, 4, 5', 0.35);
      const f = held(t, 2.8, 3.05, 0.04);
      flash(ctx, 0.3 * f);
      rain(ctx, 1011, clock, { n: 300, a: 0.3, ground: GY });
    }
  },
  {
    // At the mast's footing, the anchor bolts stand in green water and fizz. One gives; a guy wire whips away.
    dur: 4.8,
    say: 'objective',
    paint(ctx, t, clock) {
      const snap = win(t, 2.6, 2.7);
      const [qx, qy] = shake(clock, held(t, 2.6, 3.0, 0.05) * 0.6);
      ctx.save();
      ctx.translate(qx, qy);
      setLight({ x: 900, y: 100, color: '180, 190, 170', power: 0.4 });
      const bgd = ctx.createLinearGradient(0, 0, 0, H);
      bgd.addColorStop(0, '#0a0c0a');
      bgd.addColorStop(1, '#161a12');
      ctx.fillStyle = bgd;
      ctx.fillRect(-20, -20, W + 40, H + 40);
      fog(ctx, 9301, clock, 200, 260, { color: '60, 70, 56', a: 0.4, n: 6 });
      // The concrete footing: its top face seen from above, its front face below, both stained and pitted.
      ctx.fillStyle = '#4a4a42';
      ctx.beginPath(); ctx.moveTo(300, 400); ctx.lineTo(980, 400); ctx.lineTo(1020, 450); ctx.lineTo(260, 450); ctx.closePath(); ctx.fill();
      const fg = ctx.createLinearGradient(0, 450, 0, 650);
      fg.addColorStop(0, '#3a3a34');
      fg.addColorStop(1, '#22221e');
      ctx.fillStyle = fg;
      ctx.fillRect(260, 450, 760, 200);
      ctx.save();
      ctx.beginPath(); ctx.moveTo(300, 400); ctx.lineTo(980, 400); ctx.lineTo(1020, 450); ctx.lineTo(1020, 650); ctx.lineTo(260, 650); ctx.lineTo(260, 450); ctx.closePath(); ctx.clip();
      weather(ctx, 260, 400, 760, 250, 1.2, 931);
      ctx.restore();
      ctx.fillStyle = 'rgba(180, 190, 170, 0.25)';
      ctx.fillRect(260, 449, 760, 2);
      // The green water lying over it, rain pocking it.
      const pg = ctx.createLinearGradient(0, 470, 0, 530);
      pg.addColorStop(0, 'rgba(120, 161, 66, 0.8)');
      pg.addColorStop(1, 'rgba(70, 96, 44, 0.85)');
      ctx.fillStyle = pg;
      ctx.fillRect(260, 470, 760, 60);
      ctx.fillStyle = 'rgba(200, 230, 160, 0.4)';
      ctx.fillRect(260, 470, 760, 1.5);
      // Four anchor bolts up through the mast leg's base plate; the second thins and goes.
      for (let i = 0; i < 4; i++) {
        const x = 380 + i * 170;
        const thin = i === 1 ? lerp(1, 0.35, span(t, 0, 2.6)) : 0.75;
        const gone = i === 1 && snap > 0.5;
        if (!gone) {
          ctx.fillStyle = cylGrad(ctx, x - 11 * thin, x + 11 * thin, '#5b554c');
          ctx.fillRect(x - 11 * thin, 380, 22 * thin, 120);
          // Thread on the rod, and a hex nut on top.
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          for (let y = 384; y < 466; y += 4) ctx.fillRect(x - 11 * thin, y, 22 * thin, 1.2);
          ctx.fillStyle = cylGrad(ctx, x - 22, x + 22, '#6b625a');
          ctx.beginPath(); ctx.moveTo(x - 22, 380); ctx.lineTo(x - 16, 368); ctx.lineTo(x + 16, 368); ctx.lineTo(x + 22, 380); ctx.lineTo(x + 22, 392); ctx.lineTo(x - 22, 392); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = cylGrad(ctx, x - 4, x + 4, '#5b554c');
          ctx.fillRect(x - 4, 470, 8, 30);
        }
        ctx.fillStyle = 'rgba(120, 161, 66, 0.8)';
        ctx.fillRect(x - 14, 466, 28, 6);
        // Bubbles rising off the metal.
        for (let b = 0; b < 6; b++) {
          const life = (clock * 1.2 + b / 6 + i * 0.2) % 1;
          ctx.strokeStyle = `rgba(214, 226, 190, ${0.7 * (1 - life)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(x + Math.sin(b * 2.3 + i) * 10, 520 - life * 50, 2 + b % 2, 0, TAU); ctx.stroke();
        }
      }
      // The guy wire: taut to the bolt, then loose and whipping up out of frame.
      ctx.strokeStyle = '#8a8274';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (snap < 0.5) { ctx.moveTo(550, 385); ctx.lineTo(1100, -40); }
      else {
        const u = span(t, 2.6, 3.4);
        ctx.moveTo(lerp(550, 900, u), lerp(385, -100, u));
        ctx.quadraticCurveTo(lerp(700, 1000, u) + Math.sin(clock * 30) * 30 * (1 - u), lerp(200, -60, u), 1100, -40);
      }
      ctx.stroke();
      burst(ctx, 1021, 550, 400, held(t, 2.6, 2.9, 0.05), 10);
      rain(ctx, 1023, clock, { n: 220, a: 0.28 });
      ctx.restore();
      brackets(ctx, 550, 450, 90, 150, win(t, 3.4, 4.1));
    }
  }
];

export const PLOTS_B = { unit05: ember, unit06: mirrowen, unit07: kettle, unit08: teeter, unit09: verdigris };

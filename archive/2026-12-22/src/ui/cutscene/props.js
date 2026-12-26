/**
 * cutscene/props.js — the built and natural things the cutscenes stand on their ground: industrial buildings, stacks,
 * tanks, domes, lattice towers, pipes, boulders, whole mountains and volcanoes, smoke, crates and barrels.
 *
 * Everything is lit by the frame's key light (`keyLight()` in kit.js): the faces toward it lighter, an edge along it,
 * the rest falling into shadow, with real surface wear laid over (tex.js). A volume shows its front and the one side
 * face a viewer would see from the middle of the frame. All of it is a pure function of its arguments and the light,
 * so the same call draws the same thing every frame; small details come from a seed, never from screen position.
 */

import { W, H, TAU, clamp01, lerp, rng, mix, rgbOf, keyLight, texture, fbm, ridged, vnoise, sprite } from './kit.js';

const rgb = c => rgbOf(c).map(Math.round).join(', ');
const lightSide = x => (keyLight().x < x ? -1 : 1);

/** A colour lightened (k > 0) or darkened (k < 0), any format in. */
export function tone(c, k) {
  return k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k);
}

/** A horizontal gradient that makes a flat band read as a lit cylinder from x0 to x1. */
export function cylGrad(ctx, x0, x1, base, { spec = 0.5 } = {}) {
  const L = keyLight();
  const ld = lightSide((x0 + x1) / 2);
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  const lit = mix(base, L.color, 0.25 * L.power);
  const hi = ld > 0 ? 0.72 : 0.28;
  g.addColorStop(0, ld > 0 ? tone(base, -0.6) : tone(base, -0.15));
  g.addColorStop(clamp01(hi - 0.2), base);
  g.addColorStop(hi, mix(lit, '#ffffff', 0.12 * spec));
  g.addColorStop(clamp01(hi + 0.12), base);
  g.addColorStop(1, ld > 0 ? tone(base, -0.2) : tone(base, -0.65));
  return g;
}

/** Lay grime, streaks and mottling over the current clip, inside (x, y, w, h). */
export function weather(ctx, x, y, w, h, a = 1, seed = 1) {
  texture(ctx, 'rock', 0.35 * a, { x, y, w, h, ox: x + seed * 37, oy: y, scale: 0.8 });
  texture(ctx, 'grime', 0.4 * a, { x, y, w, h, ox: x + seed * 53, oy: y, scale: 1.2 });
  // Run-off below seams and fittings: dark streaks thinning downward.
  const r = rng(seed * 97 + 3);
  const n = Math.round(w / 18);
  for (let i = 0; i < n; i++) {
    const sx = x + r() * w;
    const sy = y + r() * h * 0.5;
    const len = h * (0.15 + r() * 0.5);
    const g = ctx.createLinearGradient(0, sy, 0, sy + len);
    g.addColorStop(0, `rgba(20, 14, 10, ${0.22 * a})`);
    g.addColorStop(1, 'rgba(20, 14, 10, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, sy, 1.5 + r() * 3, len);
  }
}

/** The contact shadow along the foot of something standing on the ground, and the shadow it throws away from the light. */
export function footShadow(ctx, x0, x1, gy, h, a = 0.5) {
  const L = keyLight();
  const ld = lightSide((x0 + x1) / 2);
  const reach = Math.min(h * 1.2, 260) * (0.4 + 0.6 * clamp01(1 - (gy - L.y) / 700));
  ctx.fillStyle = `rgba(0, 0, 0, ${a})`;
  ctx.beginPath();
  ctx.moveTo(x0 - 4, gy);
  ctx.lineTo(x1 + 4, gy);
  ctx.lineTo(x1 - ld * reach, gy + 6);
  ctx.lineTo(x0 - ld * reach, gy + 6);
  ctx.closePath();
  ctx.fill();
  const g = ctx.createLinearGradient(0, gy - 3, 0, gy + 5);
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, `rgba(0, 0, 0, ${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(x0 - 6, gy - 3, x1 - x0 + 12, 8);
}

/**
 * A building: a front face, a side face receding toward the middle of the frame, and a roof. `opts`:
 *   base     wall colour          depth   how far the side face recedes (px)
 *   roof     'flat' | 'shed' | 'gable' | 'arch'
 *   windows  [rows, cols]         lit     0..1 share of windows lit (warm)
 *   door     true for a roller door at the foot
 *   seed     detail seed          wear    0..1
 *   fittings true for vents and a ladder on the roof line
 */
export function building(ctx, x, gy, w, h, opts = {}) {
  const { base = '#3a342e', depth = Math.min(40, w * 0.18), roof = 'flat', windows = null, lit = 0.3, door = false, seed = 1, wear = 1, fittings = true, litColor = '232, 196, 130' } = opts;
  const L = keyLight();
  const cx = x + w / 2;
  const side = cx < W / 2 ? 1 : -1; // which side face shows
  const ld = lightSide(cx);
  const sideLit = side === ld;
  const dx = side * depth;
  const dy = -depth * 0.32;
  const top = gy - h;
  const fx0 = x;
  const fx1 = x + w;
  const sx = side > 0 ? fx1 : fx0;
  footShadow(ctx, fx0, fx1, gy, h);
  // Side face.
  const sideC = sideLit ? mix(base, L.color, 0.22 * L.power) : tone(base, -0.45);
  ctx.fillStyle = sideC;
  ctx.beginPath();
  ctx.moveTo(sx, gy); ctx.lineTo(sx, top); ctx.lineTo(sx + dx, top + dy); ctx.lineTo(sx + dx, gy + dy * 0.3); ctx.closePath();
  ctx.fill();
  // Roof.
  let roofTop = top;
  const roofPath = () => {
    ctx.beginPath();
    if (roof === 'gable') {
      const peak = h * 0.22;
      roofTop = top - peak;
      ctx.moveTo(fx0 - 3, top); ctx.lineTo(cx, top - peak); ctx.lineTo(fx1 + 3, top);
      ctx.lineTo(fx1 + 3 + dx, top + dy); ctx.lineTo(cx + dx, top - peak + dy); ctx.lineTo(fx0 - 3 + dx, top + dy);
    } else if (roof === 'shed') {
      const rise = h * 0.12;
      roofTop = top - rise;
      const hiX = ld > 0 ? fx0 : fx1;
      ctx.moveTo(fx0, hiX === fx0 ? top - rise : top); ctx.lineTo(fx1, hiX === fx1 ? top - rise : top);
      ctx.lineTo(fx1 + dx, (hiX === fx1 ? top - rise : top) + dy); ctx.lineTo(fx0 + dx, (hiX === fx0 ? top - rise : top) + dy);
    } else if (roof === 'arch') {
      const rise = Math.min(h * 0.4, w * 0.3);
      roofTop = top - rise;
      ctx.moveTo(fx0, top); ctx.quadraticCurveTo(cx, top - rise * 2, fx1, top);
      ctx.lineTo(fx1 + dx, top + dy); ctx.quadraticCurveTo(cx + dx, top - rise * 2 + dy, fx0 + dx, top + dy);
    } else {
      ctx.moveTo(fx0, top); ctx.lineTo(fx1, top); ctx.lineTo(fx1 + dx, top + dy); ctx.lineTo(fx0 + dx, top + dy);
    }
    ctx.closePath();
  };
  ctx.fillStyle = mix(tone(base, -0.2), L.color, 0.3 * L.power);
  roofPath();
  ctx.fill();
  // Front face.
  const frontPath = () => {
    ctx.beginPath();
    ctx.moveTo(fx0, gy);
    if (roof === 'gable') { ctx.lineTo(fx0, top); ctx.lineTo(cx, roofTop); ctx.lineTo(fx1, top); }
    else if (roof === 'shed') { const hiX = ld > 0 ? fx0 : fx1; ctx.lineTo(fx0, hiX === fx0 ? roofTop : top); ctx.lineTo(fx1, hiX === fx1 ? roofTop : top); }
    else if (roof === 'arch') { ctx.lineTo(fx0, top); ctx.quadraticCurveTo(cx, top - (top - roofTop) * 2, fx1, top); }
    else { ctx.lineTo(fx0, top); ctx.lineTo(fx1, top); }
    ctx.lineTo(fx1, gy);
    ctx.closePath();
  };
  const fg = ctx.createLinearGradient(ld > 0 ? fx1 : fx0, 0, ld > 0 ? fx0 : fx1, 0);
  fg.addColorStop(0, mix(base, L.color, 0.14 * L.power));
  fg.addColorStop(1, tone(base, -0.3));
  ctx.fillStyle = fg;
  frontPath();
  ctx.fill();
  ctx.save();
  frontPath();
  ctx.clip();
  // Cladding: vertical panel seams, a band at each floor.
  const r = rng(seed * 31 + 7);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const pw = Math.max(10, Math.min(26, w / 8));
  for (let px = fx0 + pw; px < fx1; px += pw) { ctx.moveTo(px, roofTop); ctx.lineTo(px, gy); }
  ctx.stroke();
  // Windows: dark glass, some lit, each with a sill.
  if (windows) {
    const [rows, cols] = windows;
    const ww = (w * 0.7) / cols;
    const wh = Math.min(ww * 0.8, (h * 0.55) / rows);
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const wx = fx0 + w * 0.15 + j * (w * 0.7) / cols + ww * 0.15;
        const wy = top + h * 0.12 + i * (h * 0.7) / rows;
        const on = r() < lit;
        ctx.fillStyle = on ? `rgba(${litColor}, 0.85)` : 'rgba(10, 10, 12, 0.85)';
        ctx.fillRect(wx, wy, ww * 0.7, wh);
        if (on) {
          ctx.fillStyle = `rgba(${litColor}, 0.25)`;
          ctx.fillRect(wx - 2, wy + wh, ww * 0.7 + 4, wh * 0.5);
        } else {
          ctx.fillStyle = `rgba(${L.color}, ${0.08 * L.power})`;
          ctx.fillRect(wx, wy, ww * 0.7, wh * 0.3);
        }
        ctx.fillStyle = `rgba(${L.color}, ${0.12 + 0.15 * L.power})`;
        ctx.fillRect(wx - 1, wy + wh, ww * 0.7 + 2, 1.5);
      }
    }
  }
  if (door) {
    const dw = Math.min(w * 0.35, 60);
    const dh = Math.min(h * 0.5, 70);
    const ddx = fx0 + w * 0.5 - dw / 2;
    ctx.fillStyle = tone(base, -0.5);
    ctx.fillRect(ddx, gy - dh, dw, dh);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    for (let yy = gy - dh + 4; yy < gy; yy += 4) { ctx.moveTo(ddx, yy); ctx.lineTo(ddx + dw, yy); }
    ctx.stroke();
  }
  weather(ctx, fx0, roofTop, w, gy - roofTop, wear, seed);
  ctx.restore();
  // Edges: the corner and roofline toward the light catch it.
  ctx.strokeStyle = `rgba(${L.color}, ${0.18 + 0.4 * L.power})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (roof === 'flat') { ctx.moveTo(fx0, top); ctx.lineTo(fx1, top); }
  const lx = ld > 0 ? fx1 : fx0;
  ctx.moveTo(lx, top); ctx.lineTo(lx, gy);
  ctx.stroke();
  // Fittings on the roof: vents, a stub stack and a rail.
  if (fittings && roof === 'flat' && w > 50) {
    const fr = rng(seed * 13 + 1);
    for (let i = 0; i < 3; i++) {
      const vx = fx0 + w * (0.15 + fr() * 0.7);
      const vw = 6 + fr() * 12;
      const vh = 5 + fr() * 10;
      ctx.fillStyle = tone(base, -0.25);
      ctx.fillRect(vx, top - vh, vw, vh);
      ctx.fillStyle = `rgba(${L.color}, ${0.15 + 0.3 * L.power})`;
      ctx.fillRect(vx, top - vh, vw, 1.2);
    }
    ctx.strokeStyle = tone(base, -0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx0 + 4, top - 7); ctx.lineTo(fx1 - 4, top - 7);
    for (let px = fx0 + 4; px <= fx1 - 4; px += 14) { ctx.moveTo(px, top); ctx.lineTo(px, top - 7); }
    ctx.stroke();
  }
  return { top: roofTop, x0: fx0, x1: fx1 };
}

/** A round stack or chimney, slightly tapered, ringed with bands, with a ladder up the side and a lip at the top. */
export function stack(ctx, x, gy, w, h, { base = '#3a342e', bands = 5, ladder = true, seed = 2, taper = 0.15 } = {}) {
  const L = keyLight();
  const top = gy - h;
  const tw = w * (1 - taper);
  footShadow(ctx, x - w / 2, x + w / 2, gy, h, 0.4);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, gy); ctx.lineTo(x - tw / 2, top); ctx.lineTo(x + tw / 2, top); ctx.lineTo(x + w / 2, gy);
    ctx.closePath();
  };
  ctx.fillStyle = cylGrad(ctx, x - w / 2, x + w / 2, base);
  path();
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  for (let i = 1; i <= bands; i++) {
    const yy = gy - (h * i) / (bands + 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x - w, yy, w * 2, 3);
    ctx.fillStyle = `rgba(${L.color}, ${0.08 + 0.12 * L.power})`;
    ctx.fillRect(x - w, yy - 1, w * 2, 1);
  }
  weather(ctx, x - w / 2, top, w, h, 1, seed);
  // Soot at the top.
  const sg = ctx.createLinearGradient(0, top, 0, top + h * 0.25);
  sg.addColorStop(0, 'rgba(8, 6, 4, 0.7)');
  sg.addColorStop(1, 'rgba(8, 6, 4, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(x - w, top, w * 2, h * 0.25);
  ctx.restore();
  ctx.fillStyle = tone(base, -0.3);
  ctx.fillRect(x - tw / 2 - 3, top - 4, tw + 6, 5);
  ctx.fillStyle = `rgba(${L.color}, ${0.2 + 0.3 * L.power})`;
  ctx.fillRect(x - tw / 2 - 3, top - 4, tw + 6, 1.2);
  if (ladder && h > 60) {
    const ld = lightSide(x);
    const lx = x - ld * tw * 0.3;
    ctx.strokeStyle = 'rgba(10, 8, 6, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx - 3, gy); ctx.lineTo(lx - 3, top + 6);
    ctx.moveTo(lx + 3, gy); ctx.lineTo(lx + 3, top + 6);
    for (let yy = gy - 5; yy > top + 6; yy -= 6) { ctx.moveTo(lx - 3, yy); ctx.lineTo(lx + 3, yy); }
    ctx.stroke();
  }
}

/** A vertical storage tank with a domed top, hoops, and a ladder. */
export function tank(ctx, x, gy, w, h, { base = '#4a453e', hoops = 4, seed = 3, dome = 0.12, ladder = true } = {}) {
  const L = keyLight();
  const top = gy - h;
  const dh = w * dome;
  footShadow(ctx, x - w / 2, x + w / 2, gy, h, 0.45);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, gy);
    ctx.lineTo(x - w / 2, top);
    ctx.quadraticCurveTo(x - w / 2, top - dh, x, top - dh);
    ctx.quadraticCurveTo(x + w / 2, top - dh, x + w / 2, top);
    ctx.lineTo(x + w / 2, gy);
    ctx.closePath();
  };
  ctx.fillStyle = cylGrad(ctx, x - w / 2, x + w / 2, base);
  path();
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // The dome takes more of the sky.
  const dg = ctx.createLinearGradient(0, top - dh, 0, top + dh * 0.5);
  dg.addColorStop(0, `rgba(${L.color}, ${0.15 + 0.25 * L.power})`);
  dg.addColorStop(1, `rgba(${L.color}, 0)`);
  ctx.fillStyle = dg;
  ctx.fillRect(x - w, top - dh, w * 2, dh * 1.5);
  for (let i = 1; i <= hoops; i++) {
    const yy = top + (h * i) / (hoops + 1);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, yy, w / 2, w * 0.06, 0, 0, Math.PI);
    ctx.stroke();
  }
  weather(ctx, x - w / 2, top - dh, w, h + dh, 0.9, seed);
  ctx.restore();
  if (ladder && h > 50) {
    const ld = lightSide(x);
    const lx = x - ld * w * 0.28;
    ctx.strokeStyle = 'rgba(10, 8, 6, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx - 3, gy); ctx.lineTo(lx - 3, top);
    ctx.moveTo(lx + 3, gy); ctx.lineTo(lx + 3, top);
    for (let yy = gy - 5; yy > top; yy -= 6) { ctx.moveTo(lx - 3, yy); ctx.lineTo(lx + 3, yy); }
    ctx.stroke();
  }
}

/** A habitat dome: ribbed panels over a low ring wall, a door and a few lit ports. */
export function dome(ctx, x, gy, r, { base = '#3c3833', lit = 0.6, seed = 4, litColor = '232, 196, 130' } = {}) {
  const L = keyLight();
  const ld = lightSide(x);
  const wall = r * 0.18;
  footShadow(ctx, x - r, x + r, gy, r, 0.45);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - r, gy);
    ctx.lineTo(x - r, gy - wall);
    ctx.ellipse(x, gy - wall, r, r * 0.85, 0, Math.PI, TAU);
    ctx.lineTo(x + r, gy);
    ctx.closePath();
  };
  const g = ctx.createRadialGradient(x + ld * r * 0.45, gy - r * 0.8, r * 0.05, x, gy - r * 0.3, r * 1.2);
  g.addColorStop(0, mix(tone(base, 0.25), L.color, 0.35 * L.power));
  g.addColorStop(0.55, base);
  g.addColorStop(1, tone(base, -0.6));
  ctx.fillStyle = g;
  path();
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // Ribs, meridians foreshortened toward the edges, and two rings.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    ctx.beginPath();
    ctx.ellipse(x, gy - wall, Math.abs(Math.cos(a)) * r, r * 0.85, 0, Math.PI, TAU);
    ctx.stroke();
  }
  for (const k of [0.45, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(x - r, gy - wall - r * 0.85 * k);
    ctx.lineTo(x + r, gy - wall - r * 0.85 * k);
    ctx.stroke();
  }
  weather(ctx, x - r, gy - r * 1.1, r * 2, r * 1.1, 0.7, seed);
  ctx.restore();
  // A door in the ring wall and lit ports above it.
  ctx.fillStyle = tone(base, -0.55);
  ctx.fillRect(x - r * 0.12, gy - r * 0.32, r * 0.24, r * 0.32);
  const rr = rng(seed * 7);
  for (let i = 0; i < 4; i++) {
    const px = x - r * 0.6 + i * r * 0.4;
    const on = rr() < lit;
    ctx.fillStyle = on ? `rgba(${litColor}, 0.85)` : 'rgba(10, 10, 12, 0.7)';
    ctx.beginPath(); ctx.arc(px, gy - wall - r * 0.25, Math.max(1.5, r * 0.045), 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = `rgba(${L.color}, ${0.2 + 0.35 * L.power})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(x, gy - wall, r, r * 0.85, 0, ld > 0 ? Math.PI * 1.45 : Math.PI * 1.05, ld > 0 ? Math.PI * 1.95 : Math.PI * 1.55);
  ctx.stroke();
}

/**
 * A lattice tower: two tapering legs tied by cross-bracing, a platform near the top, optional guy wires and a head
 * (`head(ctx, x, y)` draws whatever sits on top: a lamp, an emitter, an insulator).
 */
export function lattice(ctx, x, gy, w, h, { color = '#2a2622', guys = false, bays = null, head = null, wTop = null } = {}) {
  const L = keyLight();
  const top = gy - h;
  const tw = wTop ?? w * 0.28;
  const n = bays ?? Math.max(4, Math.round(h / (w * 0.9)));
  const at = (k) => [lerp(w / 2, tw / 2, k), gy - h * k];
  footShadow(ctx, x - w / 2, x + w / 2, gy, h * 0.4, 0.3);
  if (guys) {
    ctx.strokeStyle = 'rgba(30, 26, 22, 0.55)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, top + h * 0.1); ctx.lineTo(x - h * 0.55, gy);
    ctx.moveTo(x, top + h * 0.1); ctx.lineTo(x + h * 0.55, gy);
    ctx.moveTo(x, top + h * 0.45); ctx.lineTo(x - h * 0.4, gy);
    ctx.moveTo(x, top + h * 0.45); ctx.lineTo(x + h * 0.4, gy);
    ctx.stroke();
  }
  const lw = Math.max(1, w * 0.06);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, gy); ctx.lineTo(x - tw / 2, top);
  ctx.moveTo(x + w / 2, gy); ctx.lineTo(x + tw / 2, top);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.7, lw * 0.5);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const [a0, y0] = at(i / n);
    const [a1, y1] = at((i + 1) / n);
    ctx.moveTo(x - a0, y0); ctx.lineTo(x + a1, y1);
    ctx.moveTo(x + a0, y0); ctx.lineTo(x - a1, y1);
    ctx.moveTo(x - a1, y1); ctx.lineTo(x + a1, y1);
  }
  ctx.stroke();
  // The legs' lit edge.
  const ld = lightSide(x);
  ctx.strokeStyle = `rgba(${L.color}, ${0.2 + 0.35 * L.power})`;
  ctx.lineWidth = Math.max(0.6, lw * 0.35);
  ctx.beginPath();
  ctx.moveTo(x + ld * w / 2, gy); ctx.lineTo(x + ld * tw / 2, top);
  ctx.stroke();
  // Platform.
  const [pa, py] = at(0.86);
  ctx.fillStyle = tone(color, -0.2);
  ctx.fillRect(x - pa - 6, py - 2, pa * 2 + 12, 3);
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - pa - 6, py - 2); ctx.lineTo(x - pa - 6, py - 9); ctx.lineTo(x + pa + 6, py - 9); ctx.lineTo(x + pa + 6, py - 2);
  ctx.stroke();
  if (head) head(ctx, x, top);
}

/** A pipe along the polyline `pts`, `r` thick, shaded round, with flanges at its joints and stands under it. */
export function pipe(ctx, pts, r, { base = '#4a453e', flanges = true, stands = null } = {}) {
  const L = keyLight();
  if (stands != null) {
    ctx.strokeStyle = tone(base, -0.5);
    ctx.lineWidth = Math.max(1.5, r * 0.4);
    ctx.beginPath();
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const segs = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 90);
      for (let k = 1; k <= segs; k++) {
        const u = k / (segs + 1);
        const sx = lerp(x0, x1, u);
        const sy = lerp(y0, y1, u);
        if (stands > sy) { ctx.moveTo(sx, sy + r); ctx.lineTo(sx, stands); }
      }
    }
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = () => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); };
  ctx.strokeStyle = tone(base, -0.55);
  ctx.lineWidth = r * 2;
  line();
  ctx.stroke();
  ctx.strokeStyle = base;
  ctx.lineWidth = r * 1.4;
  ctx.save();
  ctx.translate(0, -r * 0.2);
  line();
  ctx.stroke();
  ctx.strokeStyle = mix(base, L.color, 0.4 * L.power + 0.15);
  ctx.lineWidth = Math.max(0.8, r * 0.35);
  ctx.translate(0, -r * 0.4);
  line();
  ctx.stroke();
  ctx.restore();
  if (flanges) {
    ctx.fillStyle = tone(base, -0.3);
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i];
      const [qx, qy] = pts[Math.min(pts.length - 1, i + 1)][0] === px && pts[Math.min(pts.length - 1, i + 1)][1] === py ? pts[Math.max(0, i - 1)] : pts[Math.min(pts.length - 1, i + 1)];
      const ang = Math.atan2(qy - py, qx - px);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillRect(-r * 0.25, -r * 1.25, r * 0.5, r * 2.5);
      ctx.restore();
    }
  }
}

/** A boulder: an irregular lump with a lit top face, a shadowed side, cracks, and stone texture. */
export function boulder(ctx, x, gy, w, h, { seed = 5, base = '#3a342e', moss = null } = {}) {
  const L = keyLight();
  const ld = lightSide(x);
  const r = rng(seed);
  const n = 9;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    const k = 0.78 + r() * 0.3;
    pts.push([x + Math.cos(a) * w / 2 * k, gy + Math.sin(a) * h * k * (0.9 + 0.1 * Math.sin(a * 3))]);
  }
  pts[0][1] = gy; pts[n][1] = gy;
  footShadow(ctx, x - w / 2, x + w / 2, gy, h, 0.5);
  const path = () => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); };
  const g = ctx.createLinearGradient(x + ld * w / 2, gy - h, x - ld * w / 3, gy);
  g.addColorStop(0, mix(base, L.color, 0.35 * L.power + 0.1));
  g.addColorStop(0.5, base);
  g.addColorStop(1, tone(base, -0.6));
  ctx.fillStyle = g;
  path();
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // Facets: a few planes struck off it.
  for (let i = 0; i < 3; i++) {
    const a0 = r() * Math.PI + Math.PI;
    const fx = x + Math.cos(a0) * w * 0.3;
    const fy = gy - h * (0.3 + r() * 0.5);
    ctx.fillStyle = r() > 0.5 ? `rgba(${L.color}, ${0.06 + 0.1 * L.power})` : 'rgba(0, 0, 0, 0.16)';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (r() - 0.3) * w * 0.6, fy - h * (0.2 + r() * 0.3));
    ctx.lineTo(fx + (r() - 0.5) * w * 0.6, gy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const cx0 = x + (r() - 0.5) * w * 0.4;
  ctx.moveTo(cx0, gy - h * 0.9); ctx.lineTo(cx0 + (r() - 0.5) * w * 0.2, gy - h * 0.5); ctx.lineTo(cx0 + (r() - 0.5) * w * 0.3, gy);
  ctx.stroke();
  if (moss) {
    const mg = ctx.createLinearGradient(0, gy - h, 0, gy - h * 0.6);
    mg.addColorStop(0, moss);
    mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mg;
    ctx.fillRect(x - w, gy - h * 1.1, w * 2, h * 0.5);
  }
  texture(ctx, 'rock', 0.55, { x: x - w / 2, y: gy - h, w, h, ox: x + seed * 41, oy: gy, scale: Math.max(0.4, h / 120) });
  ctx.restore();
  ctx.strokeStyle = `rgba(${L.color}, ${0.15 + 0.35 * L.power})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const half = ld > 0 ? pts.slice(Math.floor(n / 2)) : pts.slice(0, Math.ceil(n / 2) + 1);
  half.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
}

/**
 * One mountain standing on its own: a volcano, a peak, a mesa. Its outline is a cone (or a plateau) roughened by
 * noise; its slopes break into lit and shadowed spurs; `crater` cuts a vent at the top, `glow` lights it from inside
 * ('r, g, b'), `lava` runs that colour down its gullies, `snow` caps it.
 */
export function massif(ctx, x, gy, w, h, { seed = 6, base = '#2a2420', top = null, crater = 0, glow = null, lava = 0, snow = 0, mesa = 0, clock = 0, rimA = 1 } = {}) {
  const L = keyLight();
  const step = 4;
  const pts = [];
  const half = w / 2;
  for (let px = -half; px <= half + 0.01; px += step) {
    const u = px / half;
    // A concave-sided cone, or a flat-topped mesa, with noise biting into it.
    let env = mesa ? clamp01((1 - Math.abs(u)) / (1 - mesa * 0.6)) ** 0.8 : (1 - Math.abs(u)) ** 1.35;
    if (crater > 0) env -= crater * Math.max(0, 1 - Math.abs(u) / 0.14) * 0.12;
    const n = fbm(u * 3 + seed, seed, 5) * 0.12 + (ridged(u * 2.2 + seed * 0.7, seed + 3, 4) - 0.3) * 0.08;
    pts.push([x + px, gy - Math.max(0, env * (1 + n * (1 - Math.abs(u) * 0.3)) * h)]);
  }
  let minY = gy;
  let peakX = x;
  for (const [px, py] of pts) if (py < minY) { minY = py; peakX = px; }
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - half - 4, gy + 2);
    pts.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.lineTo(x + half + 4, gy + 2);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, minY, 0, gy);
  g.addColorStop(0, top || mix(base, L.color, 0.15 * L.power));
  g.addColorStop(1, base);
  ctx.fillStyle = g;
  path();
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // The flank toward the light lit, the other in shade, broken by spurs that run from the summit to the foot.
  const ld = lightSide(x);
  const sideG = ctx.createLinearGradient(x + ld * half, 0, x - ld * half * 0.3, 0);
  sideG.addColorStop(0, `rgba(${L.color}, ${0.1 + 0.18 * L.power})`);
  sideG.addColorStop(0.5, `rgba(${L.color}, 0)`);
  sideG.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = sideG;
  ctx.fillRect(x - half, minY, w, gy - minY);
  const r = rng(seed * 11 + 1);
  const spurs = 9 + Math.round(w / 90);
  for (let i = 0; i < spurs; i++) {
    const u = (i + 0.5) / spurs * 2 - 1 + (r() - 0.5) * 0.08;
    const idx = Math.round((u * half + half) / step);
    const [sx, sy] = pts[Math.max(0, Math.min(pts.length - 1, idx))];
    const footX = x + u * half * (1.25 + r() * 0.2);
    const lit = (footX - sx) * ld > 0;
    const sw = 6 + r() * w * 0.025;
    const sg = ctx.createLinearGradient(0, sy, 0, gy);
    sg.addColorStop(0, lit ? `rgba(${L.color}, ${0.08 + 0.15 * L.power})` : 'rgba(0, 0, 0, 0.28)');
    sg.addColorStop(1, lit ? `rgba(${L.color}, 0.02)` : 'rgba(0, 0, 0, 0.06)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(lerp(sx, footX, 0.5) + (r() - 0.5) * 20, lerp(sy, gy, 0.5), footX - sw, gy);
    ctx.lineTo(footX + sw, gy);
    ctx.quadraticCurveTo(lerp(sx, footX, 0.5) + sw * 0.4, lerp(sy, gy, 0.5), sx + 2, sy);
    ctx.closePath();
    ctx.fill();
    // Lava down the gullies between spurs.
    if (lava > 0 && glow && i % 2 === 0 && Math.abs(u) < 0.75) {
      const flick = 0.7 + 0.3 * Math.sin(clock * 2 + i * 1.7);
      ctx.strokeStyle = `rgba(${glow}, ${lava * 0.65 * flick})`;
      ctx.lineWidth = 2 + r() * 2.5;
      ctx.beginPath();
      ctx.moveTo(peakX + (sx - peakX) * 0.2, minY + 6);
      const ex = lerp(sx, footX, 0.6 + r() * 0.3);
      ctx.bezierCurveTo(sx + (r() - 0.5) * 30, lerp(minY, gy, 0.3), ex + (r() - 0.5) * 30, lerp(minY, gy, 0.55), ex, lerp(minY, gy, 0.75 + r() * 0.2));
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 220, 160, ${lava * 0.4 * flick})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  if (snow > 0) {
    ctx.fillStyle = `rgba(226, 230, 236, ${0.8 * snow})`;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    for (let i = pts.length - 1; i >= 0; i--) {
      const [px, py] = pts[i];
      const k = clamp01((gy - py) / h - 0.55) / 0.45;
      ctx.lineTo(px, py + k * h * 0.18 * (0.5 + vnoise(px * 0.05, seed)));
    }
    ctx.closePath();
    ctx.fill();
  }
  texture(ctx, 'rock', 0.5, { x: x - half, y: minY, w, h: gy - minY, ox: x + seed * 17, oy: gy, scale: Math.max(0.5, h / 200) });
  // Glow from inside the vent on the summit and the smoke over it.
  if (glow) {
    const gg = ctx.createRadialGradient(peakX, minY, 0, peakX, minY, h * 0.6);
    gg.addColorStop(0, `rgba(${glow}, 0.55)`);
    gg.addColorStop(1, `rgba(${glow}, 0)`);
    ctx.fillStyle = gg;
    ctx.fillRect(x - half, minY, w, h * 0.6);
  }
  ctx.restore();
  if (glow) {
    const gg = ctx.createRadialGradient(peakX, minY, 0, peakX, minY, w * 0.22);
    gg.addColorStop(0, `rgba(${glow}, 0.35)`);
    gg.addColorStop(1, `rgba(${glow}, 0)`);
    ctx.fillStyle = gg;
    ctx.fillRect(peakX - w * 0.22, minY - w * 0.22, w * 0.44, w * 0.44);
  }
  // The skyline toward the light catches it.
  ctx.strokeStyle = `rgba(${L.color}, ${(0.15 + 0.4 * L.power) * rimA})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const lit = pts.filter(([px]) => (px - peakX) * ld >= -2);
  lit.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  return { peak: [peakX, minY] };
}

/** A column of smoke from (x, y): soft masses that grow, thin and drift as they rise. */
export function smoke(ctx, seed, x, y, clock, { color = '60, 54, 48', a = 0.5, rise = 260, drift = 60, n = 14, size = 22, rate = 0.12, lit = 0.3 } = {}) {
  const L = keyLight();
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const off = r();
    const u = ((clock * rate + off) % 1 + 1) % 1;
    const px = x + drift * u * u + Math.sin(u * 6 + i) * size * 0.4 * u;
    const py = y - rise * u;
    const rad = size * (0.5 + u * 2.2) * (0.8 + r() * 0.4);
    const al = a * Math.sin(Math.PI * Math.min(1, u * 1.3)) * (1 - u * 0.6);
    if (al <= 0.01) continue;
    const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, `rgba(${color}, ${al})`);
    g.addColorStop(0.6, `rgba(${color}, ${al * 0.5})`);
    g.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    if (lit > 0) {
      const ld = lightSide(px);
      const lg = ctx.createRadialGradient(px + ld * rad * 0.35, py - rad * 0.3, 0, px + ld * rad * 0.35, py - rad * 0.3, rad * 0.7);
      lg.addColorStop(0, `rgba(${L.color}, ${al * lit * L.power})`);
      lg.addColorStop(1, `rgba(${L.color}, 0)`);
      ctx.fillStyle = lg;
      ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
  }
}

/** A wooden or steel crate on the ground: front and side faces, battens, and wear. */
export function crate(ctx, x, gy, w, h, { base = '#5a4a38', steel = false, seed = 7, shadow = true } = {}) {
  const L = keyLight();
  const ld = lightSide(x);
  const d = w * 0.28;
  const side = x < W / 2 ? 1 : -1;
  const sx = side > 0 ? x + w / 2 : x - w / 2;
  if (shadow) footShadow(ctx, x - w / 2, x + w / 2, gy, h, 0.45);
  ctx.fillStyle = side === ld ? mix(base, L.color, 0.2 * L.power) : tone(base, -0.45);
  ctx.beginPath();
  ctx.moveTo(sx, gy); ctx.lineTo(sx, gy - h); ctx.lineTo(sx + side * d, gy - h - d * 0.35); ctx.lineTo(sx + side * d, gy - d * 0.35); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix(tone(base, 0.1), L.color, 0.3 * L.power);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, gy - h); ctx.lineTo(x + w / 2, gy - h); ctx.lineTo(x + w / 2 + side * d, gy - h - d * 0.35); ctx.lineTo(x - w / 2 + side * d, gy - h - d * 0.35); ctx.closePath();
  ctx.fill();
  const fg = ctx.createLinearGradient(x + ld * w / 2, 0, x - ld * w / 2, 0);
  fg.addColorStop(0, mix(base, L.color, 0.12 * L.power));
  fg.addColorStop(1, tone(base, -0.3));
  ctx.fillStyle = fg;
  ctx.fillRect(x - w / 2, gy - h, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w / 2, gy - h, w, h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = Math.max(1, w * 0.03);
  ctx.beginPath();
  if (steel) {
    for (let px = x - w / 2 + w / 6; px < x + w / 2; px += w / 6) { ctx.moveTo(px, gy - h); ctx.lineTo(px, gy); }
  } else {
    for (let py = gy - h + h / 4; py < gy; py += h / 4) { ctx.moveTo(x - w / 2, py); ctx.lineTo(x + w / 2, py); }
    ctx.moveTo(x - w / 2, gy); ctx.lineTo(x + w / 2, gy - h);
  }
  ctx.stroke();
  ctx.strokeStyle = tone(base, -0.35);
  ctx.lineWidth = Math.max(1.5, w * 0.07);
  ctx.strokeRect(x - w / 2 + 1, gy - h + 1, w - 2, h - 2);
  weather(ctx, x - w / 2, gy - h, w, h, 0.8, seed);
  ctx.restore();
}

/** An upright drum or barrel: a shaded cylinder with rolled hoops and an elliptical lid. */
export function barrel(ctx, x, gy, w, h, { base = '#4a3a2c', seed = 8, lid = true } = {}) {
  const L = keyLight();
  footShadow(ctx, x - w / 2, x + w / 2, gy, h, 0.45);
  ctx.fillStyle = cylGrad(ctx, x - w / 2, x + w / 2, base);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, gy - h);
  ctx.lineTo(x - w / 2, gy);
  ctx.ellipse(x, gy, w / 2, w * 0.12, 0, Math.PI, 0, true);
  ctx.lineTo(x + w / 2, gy - h);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w / 2, gy - h, w, h + w * 0.12);
  ctx.clip();
  for (const k of [0.25, 0.75]) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = Math.max(1, w * 0.06);
    ctx.beginPath(); ctx.ellipse(x, gy - h * k, w / 2, w * 0.12, 0, 0, Math.PI); ctx.stroke();
  }
  weather(ctx, x - w / 2, gy - h, w, h, 0.7, seed);
  ctx.restore();
  if (lid) {
    ctx.fillStyle = mix(tone(base, -0.1), L.color, 0.3 * L.power);
    ctx.beginPath(); ctx.ellipse(x, gy - h, w / 2, w * 0.12, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = tone(base, -0.5);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/** Light from a lamp or window falling on the air: a soft disc. Draw it inside `light()` from shot.js to add. */
export function lampGlow(ctx, x, y, r, color = '232, 196, 130', a = 0.4) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color}, ${a})`);
  g.addColorStop(0.3, `rgba(${color}, ${a * 0.35})`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A truss: two chords tied by diagonals, from (x0, y0) to (x1, y1), `d` deep. */
export function truss(ctx, x0, y0, x1, y1, d, { color = '#2a2622', n = null } = {}) {
  const L = keyLight();
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len * d;
  const ny = (x1 - x0) / len * d;
  const k = n ?? Math.max(2, Math.round(len / (d * 1.4)));
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, d * 0.14);
  ctx.beginPath();
  ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.moveTo(x0 + nx, y0 + ny); ctx.lineTo(x1 + nx, y1 + ny);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.8, d * 0.08);
  ctx.beginPath();
  for (let i = 0; i < k; i++) {
    const a = i / k;
    const b = (i + 1) / k;
    const ax = lerp(x0, x1, a); const ay = lerp(y0, y1, a);
    const bx = lerp(x0, x1, b); const by = lerp(y0, y1, b);
    if (i % 2) { ctx.moveTo(ax, ay); ctx.lineTo(bx + nx, by + ny); } else { ctx.moveTo(ax + nx, ay + ny); ctx.lineTo(bx, by); }
    ctx.moveTo(bx, by); ctx.lineTo(bx + nx, by + ny);
  }
  ctx.stroke();
  ctx.strokeStyle = `rgba(${L.color}, ${0.15 + 0.3 * L.power})`;
  ctx.lineWidth = Math.max(0.6, d * 0.05);
  ctx.beginPath();
  ctx.moveTo(x0, y0 - 1); ctx.lineTo(x1, y1 - 1);
  ctx.stroke();
}

/** A heap of loose material (salt, ore, rubble, slag) on the ground: a lit mound with grains and a few lumps on it. */
export function heap(ctx, x, gy, w, h, { base = '#d6cebd', grain = 'grit', seed = 9, lumps = 8, lumpColors = null } = {}) {
  const L = keyLight();
  const ld = lightSide(x);
  const r = rng(seed);
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const env = Math.sin(Math.PI * u) ** 0.8;
    pts.push([x - w / 2 + u * w, gy - env * h * (0.9 + 0.2 * vnoise(u * 7, seed))]);
  }
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, gy);
    pts.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.lineTo(x + w / 2, gy);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(x + ld * w / 2, gy - h, x - ld * w / 2, gy);
  g.addColorStop(0, mix(base, L.color, 0.3 * L.power));
  g.addColorStop(0.55, base);
  g.addColorStop(1, tone(base, -0.45));
  ctx.fillStyle = g;
  path();
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  texture(ctx, grain, 0.8, { x: x - w / 2, y: gy - h, w, h, ox: x + seed * 11, oy: gy, scale: 0.5 });
  ctx.restore();
  // Lumps sitting on its surface.
  const [lt, ls, lf] = lumpColors || [tone(base, 0.15), tone(base, -0.35), base];
  for (let i = 0; i < lumps; i++) {
    const u = 0.12 + r() * 0.76;
    const idx = Math.round(u * 24);
    const [px, py] = pts[idx];
    const sz = 3 + r() * Math.min(10, h * 0.25);
    blockLump(ctx, px, py + sz * 0.5, sz, lt, ls, lf, seed * 100 + i);
  }
}

/** A small irregular lump (re-exported shape of kit's `block`, without importing it twice). */
function blockLump(ctx, x, y, s, top, side, front, seed) {
  const r = rng(seed);
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i / 5) * Math.PI;
    pts.push([x + Math.cos(a) * s * (0.5 + r() * 0.2), y + Math.sin(a) * s * (0.7 + r() * 0.4)]);
  }
  ctx.fillStyle = front;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.lineTo(pts[3][0], pts[3][1]); ctx.lineTo(x, y - s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.moveTo(pts[3][0], pts[3][1]); ctx.lineTo(pts[4][0], pts[4][1]); ctx.lineTo(pts[5][0], pts[5][1]); ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

export { rgb, lightSide, sprite };

/**
 * A gate valve on a pipe end: a flanged body, a bonnet, a threaded stem and a spoked handwheel, at (x, y) (the
 * middle of the body), `s` a scale. `turn` spins the wheel (radians).
 */
export function valve(ctx, x, y, s = 1, { base = '#4a453e', wheel = '#6a3a2a', turn = 0 } = {}) {
  const L = keyLight();
  // Flanges either side and the body between them.
  ctx.fillStyle = tone(base, -0.3);
  ctx.fillRect(x - 15 * s, y - 9 * s, 4 * s, 18 * s);
  ctx.fillRect(x + 11 * s, y - 9 * s, 4 * s, 18 * s);
  ctx.fillStyle = cylGrad(ctx, x - 11 * s, x + 11 * s, base);
  ctx.beginPath();
  ctx.ellipse(x, y, 11 * s, 8 * s, 0, 0, TAU);
  ctx.fill();
  // Bonnet and stem.
  ctx.fillStyle = cylGrad(ctx, x - 5 * s, x + 5 * s, base);
  ctx.fillRect(x - 5 * s, y - 20 * s, 10 * s, 13 * s);
  ctx.fillStyle = tone(base, 0.15);
  ctx.fillRect(x - 1.2 * s, y - 28 * s, 2.4 * s, 9 * s);
  // Handwheel, seen a little from above: a flattened rim and spokes.
  const wy = y - 28 * s;
  ctx.strokeStyle = wheel;
  ctx.lineWidth = Math.max(1, 2.2 * s);
  ctx.beginPath();
  ctx.ellipse(x, wy, 11 * s, 3.4 * s, 0, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.8, 1.4 * s);
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = turn + (k / 3) * Math.PI;
    ctx.moveTo(x - Math.cos(a) * 11 * s, wy - Math.sin(a) * 3.4 * s);
    ctx.lineTo(x + Math.cos(a) * 11 * s, wy + Math.sin(a) * 3.4 * s);
  }
  ctx.stroke();
  ctx.strokeStyle = `rgba(${L.color}, ${0.25 + 0.35 * L.power})`;
  ctx.lineWidth = Math.max(0.6, 0.8 * s);
  ctx.beginPath();
  ctx.ellipse(x, wy - 0.6 * s, 11 * s, 3.4 * s, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
}

/**
 * A stand of marsh reeds from x0 to x1 on the line gy: clumps of long blades in several greens and browns, bending
 * with the wind, some carrying a brown seed head.
 */
export function reedBed(ctx, x0, x1, gy, seed, clock, { h = 50, dense = 1, color = '#3a4228', dry = '#5a5236' } = {}) {
  const L = keyLight();
  const r = rng(seed);
  const lit = mix(color, L.color, 0.3 * L.power);
  ctx.lineCap = 'round';
  for (let x = x0; x < x1; x += (14 + r() * 18) / dense) {
    const n = 4 + Math.floor(r() * 5);
    const ch = h * (0.6 + r() * 0.7);
    for (let i = 0; i < n; i++) {
      const bx = x + (r() - 0.5) * 10;
      const bh = ch * (0.55 + r() * 0.5);
      const lean = (r() - 0.5) * 0.5 + Math.sin(clock * 1.2 + bx * 0.04) * 0.08;
      const tx = bx + Math.sin(lean) * bh;
      const ty = gy - Math.cos(lean) * bh;
      const k = r();
      ctx.strokeStyle = k < 0.25 ? dry : k < 0.6 ? color : lit;
      ctx.lineWidth = 1 + r() * 1.4;
      ctx.beginPath();
      ctx.moveTo(bx, gy + 2);
      ctx.quadraticCurveTo(bx + Math.sin(lean) * bh * 0.3, gy - bh * 0.6, tx, ty);
      ctx.stroke();
      if (r() < 0.12) {
        // A cattail head: a brown cylinder near the top of a stem.
        ctx.strokeStyle = '#4a3424';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(lerp(bx, tx, 0.78), lerp(gy, ty, 0.78));
        ctx.lineTo(lerp(bx, tx, 0.9), lerp(gy, ty, 0.9));
        ctx.stroke();
      }
    }
  }
  ctx.lineCap = 'butt';
}

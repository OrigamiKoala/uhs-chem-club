/**
 * tallow-explainers.js — Custom animated explainers for Tallow (Unit 1) reward cards:
 *   - rutherford-beam: closeup particles passing an atom, turned by the push of its nucleus (no text inside).
 *   - charge-plates: closeup proton deflecting toward − plate while neutron flies straight through.
 *   - shell-fill: electrons added to a nucleus in succession, filling shells 2 -> 8 -> 1.
 *   - mg-cation: two valence electrons leaving Mg, with the pull on each shell drawn (no text inside).
 */

const AMBER = '#e59b24';
const AMBER_SOFT = 'rgba(229, 155, 36, 0.28)';
/** An electron, and a fired particle: warm pale, never cyan (DESIGN.md bans it). */
const ELECTRON = '#efe8da';
const SHOT = '#d9cba8';
const STEEL = '#8a8178';
const INK = '#e8e2d5';
const BG = '#12100d';

function makeCanvas(view, h = 210) {
  const cv = document.createElement('canvas');
  cv.style.cssText = `display:block;width:100%;height:${h}px;background:${BG};`;
  view.appendChild(cv);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    const w = Math.max(320, Math.floor(view.clientWidth || 440));
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    return { w, h };
  };
  let dims = resize();
  const ctx = cv.getContext('2d');
  return { cv, ctx, dpr, getDims: () => { dims = resize(); return dims; } };
}

function runLoop(cv, still, draw) {
  let raf = 0;
  let dead = false;
  const t0 = performance.now();
  const frame = (now) => {
    if (dead || !cv.isConnected) return;
    const t = still ? 2.4 : (now - t0) / 1000;
    draw(t);
    if (!still) raf = requestAnimationFrame(frame);
  };
  frame(t0);
  return () => { dead = true; cancelAnimationFrame(raf); };
}

/**
 * 1. Rutherford beam close-up, no text inside the canvas. Each + particle is traced under the push of the + nucleus, a force that grows
 * as 1/r² close in and is cancelled by the atom's own electrons further out (screened, so a shot through the outer atom goes nearly
 * straight). A shot aimed close slows, turns and leaves at a wide angle; the one aimed dead on stops short of the nucleus and comes
 * back. Nothing touches the nucleus: the turn is the push (tallow-why-audit fix H).
 */
export function mountRutherfordBeam(view, still) {
  const { cv, ctx, dpr, getDims } = makeCanvas(view, 200);
  // Paths in the atom's own units (nucleus at the origin, the shot coming in along +x at speed 1), integrated once.
  const K = 0.1; const SCREEN = 0.07;
  const trace = (b) => {
    let x = -1.35; let y = b; let vx = 1; let vy = 0;
    const pts = [[x, y]];
    const dt = 0.002;
    for (let i = 0; i < 4000; i++) {
      const r = Math.hypot(x, y);
      const f = (K / (r * r)) * Math.exp(-r / SCREEN) * (1 + r / SCREEN);
      vx += (f * x / r) * dt; vy += (f * y / r) * dt;
      x += vx * dt; y += vy * dt;
      if (i % 6 === 0) pts.push([x, y]);
      if (Math.abs(x) > 1.45 || Math.abs(y) > 1.1) break;
    }
    return pts;
  };
  const shots = [-0.42, 0.31, -0.19, 0.0, 0.055, -0.3, 0.4, 0.36, -0.07, 0.24].map((b, i) => {
    const pts = trace(b === 0 ? 0.0004 : b);
    const last = pts[pts.length - 1];
    const turned = Math.abs(Math.atan2(last[1] - b, last[0] + 1.35)) > 0.25 || last[0] < 0;
    return { pts, phase: i * 0.27, turned };
  });
  const PERIOD = 3.0;

  return runLoop(cv, still, (t) => {
    const { w, h } = getDims();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const unit = Math.min(w * 0.34, h * 0.44);
    const X = x => cx + x * unit;
    const Y = y => cy + y * unit;

    // The atom's edge (its electrons, far out) and its nucleus, small and solid.
    ctx.strokeStyle = 'rgba(184, 175, 160, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(cx, cy, unit * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();

    for (const s of shots) {
      const n = s.pts.length;
      const u = still ? 0.62 : ((t / PERIOD + s.phase) % 1);
      const k = Math.min(n - 1, Math.floor(u * n));
      // The track so far, fading toward its start.
      ctx.lineWidth = s.turned ? 2 : 1.4;
      for (let j = Math.max(1, k - 40); j <= k; j++) {
        ctx.strokeStyle = s.turned ? `rgba(229, 155, 36, ${0.6 * (1 - (k - j) / 40)})` : `rgba(217, 203, 168, ${0.4 * (1 - (k - j) / 40)})`;
        ctx.beginPath();
        ctx.moveTo(X(s.pts[j - 1][0]), Y(s.pts[j - 1][1]));
        ctx.lineTo(X(s.pts[j][0]), Y(s.pts[j][1]));
        ctx.stroke();
      }
      ctx.fillStyle = s.turned ? '#f0c27a' : SHOT;
      ctx.beginPath(); ctx.arc(X(s.pts[k][0]), Y(s.pts[k][1]), s.turned ? 3 : 2.8, 0, Math.PI * 2); ctx.fill();
    }
  });
}

/** 2. Charged plates closeup: proton bends toward − plate, neutron flies straight through. */
export function mountChargePlates(view, still) {
  const { cv, ctx, dpr, getDims } = makeCanvas(view, 200);
  const PERIOD = 3.0;

  return runLoop(cv, still, (t) => {
    const { w, h } = getDims();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);

    const px0 = w * 0.28;
    const px1 = w * 0.78;
    const topY = h * 0.18;
    const botY = h * 0.82;
    const midY = h * 0.50;

    // Top (+) plate
    ctx.fillStyle = AMBER;
    ctx.fillRect(px0, topY - 5, px1 - px0, 10);
    // Bottom (−) plate
    ctx.fillStyle = STEEL;
    ctx.fillRect(px0, botY - 5, px1 - px0, 10);

    // Minimal + / − polarity signs on the plates
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = AMBER;
    ctx.fillText('+', px1 + 14, topY);
    ctx.fillStyle = STEEL;
    ctx.fillText('−', px1 + 14, botY);

    // Subtle vertical electric field lines
    ctx.strokeStyle = 'rgba(229, 155, 36, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i++) {
      const fx = px0 + ((px1 - px0) * i) / 6;
      ctx.beginPath();
      ctx.moveTo(fx, topY + 8);
      ctx.lineTo(fx, botY - 8);
      ctx.stroke();
    }

    const u = (t % PERIOD) / PERIOD;
    const startX = w * 0.06;
    const endX = w * 0.94;
    const x = startX + (endX - startX) * u;

    // Neutron trajectory: straight through
    const nY = midY - 12;
    ctx.strokeStyle = 'rgba(184, 175, 160, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(startX, nY);
    ctx.lineTo(x, nY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = STEEL;
    ctx.beginPath();
    ctx.arc(x, nY, 8, 0, Math.PI * 2);
    ctx.fill();

    // Proton trajectory: curves down toward − plate once between plates
    const pPos = (px) => {
      if (px <= px0) return midY + 12;
      const k = Math.min(1.25, (px - px0) / (px1 - px0));
      return Math.min(botY - 14, midY + 12 + k * k * (botY - midY - 26));
    };
    ctx.strokeStyle = 'rgba(229, 155, 36, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const sx = startX + ((x - startX) * i) / 32;
      const sy = pPos(sx);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    const py = pPos(x);
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(x, py, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#12100d';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText('+', x, py + 0.5);
  });
}

/** 3. Shell-filling animation: electrons added one by one into shells 2, 8, 1. */
export function mountShellFill(view, spec, still) {
  const { cv, ctx, dpr, getDims } = makeCanvas(view, 210);
  const shells = spec.shells || [2, 8, 1];
  const total = shells.reduce((a, b) => a + b, 0);
  const STEP = 0.55;
  const HOLD = 1.8;
  const PERIOD = total * STEP + HOLD;

  // Build ordered list of (shellIdx, slotIdx, slotCount)
  const slots = [];
  shells.forEach((n, si) => {
    for (let j = 0; j < n; j++) slots.push({ si, j, n });
  });

  return runLoop(cv, still, (t) => {
    const { w, h } = getDims();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.min(w, h) * 0.42;
    const radii = shells.map((_, i) => maxR * (0.36 + (i / Math.max(1, shells.length - 1)) * 0.60));

    // Shell rings
    radii.forEach((rr) => {
      ctx.strokeStyle = 'rgba(184, 175, 160, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Nucleus
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();

    const localT = still ? total * STEP : (t % PERIOD);
    const spin = t * 0.45;

    for (let idx = 0; idx < slots.length; idx++) {
      const start = idx * STEP;
      if (localT < start) break;
      const p = Math.min(1, (localT - start) / (STEP * 0.85));
      const ease = 1 - Math.pow(1 - p, 3);
      const { si, j, n } = slots[idx];
      const rr = radii[si];
      const ang = -Math.PI / 2 + (j / n) * Math.PI * 2 + spin * (si % 2 === 0 ? 1 : -1) * (1 / (1 + si * 0.35));
      const tx = cx + Math.cos(ang) * rr;
      const ty = cy + Math.sin(ang) * rr;
      const sx = cx + Math.cos(ang) * (maxR * 1.45);
      const sy = cy + Math.sin(ang) * (maxR * 1.45);
      const ex = sx + (tx - sx) * ease;
      const ey = sy + (ty - sy) * ease;

      if (p < 1) {
        ctx.fillStyle = AMBER_SOFT;
        ctx.beginPath();
        ctx.arc(ex, ey, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = p < 1 ? '#f0c27a' : ELECTRON;
      ctx.beginPath();
      ctx.arc(ex, ey, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/**
 * 4. Magnesium losing its two outer electrons, no text inside the canvas. A line runs from the nucleus to every electron, as thick as
 * the charge that pulls it in: +12 less the electrons on the shells inside it, so +12 on the first shell, +10 on the second and only
 * +2 on the third. The two thin-held outer electrons leave; the thick-held eight stay (tallow-why-audit fix H).
 */
export function mountMgCation(view, still) {
  const { cv, ctx, dpr, getDims } = makeCanvas(view, 220);
  const PERIOD = 5.2;
  const PULL = 'rgba(159, 191, 106, 0.85)';

  return runLoop(cv, still, (t) => {
    const { w, h } = getDims();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const radii = [30, 56, 84];
    const counts = [2, 8, 2];
    const felt = [12, 10, 2];
    const u = still ? 0.8 : (t % PERIOD) / PERIOD;
    const leaveP = Math.max(0, Math.min(1, (u - 0.25) / 0.35));
    const easeLeave = 1 - Math.pow(1 - leaveP, 2);
    const spin = t * 0.35;

    radii.forEach((rr, i) => {
      ctx.strokeStyle = i === 2 ? `rgba(184, 175, 160, ${0.3 * (1 - leaveP)})` : 'rgba(184, 175, 160, 0.3)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
    });

    radii.forEach((rr, si) => {
      for (let k = 0; k < counts[si]; k++) {
        let a = (k / counts[si]) * Math.PI * 2 + spin * (si % 2 ? -0.7 : 1) + si * 0.4;
        let r = rr;
        if (si === 2) {
          // The outer two move off outward; their pull lines stretch thinner and are gone once they are clear.
          a = k === 0 ? Math.PI * 0.15 : Math.PI * 1.15;
          r = rr + easeLeave * Math.max(w, h) * 0.5;
        }
        const ex = cx + Math.cos(a) * r;
        const ey = cy + Math.sin(a) * r;
        const held = si < 2 || leaveP < 0.5;
        if (held) {
          ctx.strokeStyle = PULL;
          ctx.lineWidth = 0.5 + felt[si] * 0.42 * (si === 2 ? 1 - leaveP * 2 : 1);
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15); ctx.lineTo(ex - Math.cos(a) * 5, ey - Math.sin(a) * 5); ctx.stroke();
        }
        ctx.fillStyle = si === 2 ? '#f0c27a' : ELECTRON;
        ctx.beginPath(); ctx.arc(ex, ey, si === 2 ? 5.5 : 4.5, 0, Math.PI * 2); ctx.fill();
      }
    });

    ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
  });
}

/** 5. Absorption ladder animation (Lanternfall Q3 S5): matching photon lifts electron up ladder; wrong colours pass through. */
export function mountAbsorptionLadder(view, still) {
  const { cv, ctx, dpr, getDims } = makeCanvas(view, 210);
  // 3 sequential photons: green (passes through), red (matches n=2 -> n=3, absorbed & lifts electron), blue (passes through)
  const CYCLE = 7.2;

  return runLoop(cv, still, (t) => {
    const { w, h } = getDims();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);

    const lx0 = w * 0.42;
    const lx1 = w * 0.72;
    const midX = (lx0 + lx1) / 2;
    const rungs = [h * 0.80, h * 0.56, h * 0.34, h * 0.16]; // n=1, 2, 3, 4

    // Draw energy ladder rungs
    rungs.forEach((ry, idx) => {
      ctx.strokeStyle = 'rgba(184, 175, 160, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx0, ry);
      ctx.lineTo(lx1, ry);
      ctx.stroke();
      ctx.fillStyle = STEEL;
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`n = ${idx + 1}`, lx1 + 10, ry);
    });

    const u = still ? 4.4 : (t % CYCLE);
    // Shot 1 (0..2.2): green photon passes straight through
    // Shot 2 (2.2..5.0): red photon hits electron at n=2, gets absorbed, electron climbs to n=3!
    // Shot 3 (5.0..7.2): violet photon passes straight through while electron returns
    let eY = rungs[1];
    let hitGlow = 0;

    if (u < 2.2) {
      const p = u / 2.2;
      const px = w * 0.06 + (w * 0.88) * p;
      drawPhotonWave(ctx, px, rungs[1], '#4ade80');
    } else if (u < 5.0) {
      const p = (u - 2.2) / 2.8;
      const hitAt = 0.42;
      if (p < hitAt) {
        const px = w * 0.06 + (midX - w * 0.06) * (p / hitAt);
        drawPhotonWave(ctx, px, rungs[1], '#ef4444');
      } else {
        const climbP = Math.min(1, (p - hitAt) / 0.30);
        const ease = 1 - Math.pow(1 - climbP, 3);
        eY = rungs[1] + (rungs[2] - rungs[1]) * ease;
        hitGlow = Math.max(0, 1 - (p - hitAt) / 0.35);
      }
    } else {
      const p = (u - 5.0) / 2.2;
      const backP = Math.min(1, p / 0.25);
      eY = rungs[2] + (rungs[1] - rungs[2]) * backP;
      const px = w * 0.06 + (w * 0.88) * p;
      drawPhotonWave(ctx, px, rungs[1], '#60a5fa');
    }

    // Absorption ring flash
    if (hitGlow > 0) {
      ctx.strokeStyle = `rgba(239, 68, 68, ${hitGlow * 0.8})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(midX, rungs[1], 10 + (1 - hitGlow) * 20, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Electron dot
    ctx.fillStyle = ELECTRON;
    ctx.beginPath();
    ctx.arc(midX, eY, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPhotonWave(ctx, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = -16; i <= 16; i++) {
    const x = cx + i;
    const y = cy + Math.sin(i * 0.55) * 5;
    if (i === -16) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx + 17, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

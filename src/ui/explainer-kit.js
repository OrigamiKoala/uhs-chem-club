/**
 * explainer-kit.js — shared SCOURED PLATE drawing, canvas-mounting, and 3D lighting helper
 * for bench and reward explainer animations (`src/ui/*-explainer.js`, `src/ui/*-anims.js`).
 *
 * Pure 2D drawing helpers work without a DOM (safe for Node checks). Only `mountCanvasExplainer`
 * touches `document` / `window`.
 */

import { hasCanvasMath, drawMathText } from './math-canvas.js';

export const PALETTE = Object.freeze({
  bg0: '#0d0c0a',
  bg1: '#15130f',
  plate: '#1e1d22',
  plateDark: '#0f0e11',
  rim: '#38363f',
  seamLight: 'rgba(255, 245, 230, 0.12)',
  seamDark: 'rgba(0, 0, 0, 0.65)',
  steel: '#8c8376',
  dim: '#544e46',
  bone: '#dcd6cc',
  bright: '#efe8da',
  amber: '#e59b24',
  lampAmber: '#f5b742',
  gold: '#cca56e',
  green: '#78a142',
  lampGreen: '#97bd58',
  rust: '#ab5722',
  danger: '#b8382c',
  patina: '#628786',
  water: '#42877f',
  air: '#7d8b96',
  bronze: '#967c50',
  purple: '#877178'
});

/** Deterministic hash so static grain never shimmers between frames. */
function hash01(i, seed = 0x51a) {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function parseHex(hex) {
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

function mixRgb(a, b, t) {
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

/**
 * Recessed SCOURED PLATE instrument background:
 * warm obsidian vertical gradient, subtle survey grid, corner registration ticks,
 * seeded static grain, 1 px machined bezel with top light seam, and soft dark vignette.
 */
export function paintPlate(ctx, w, h, clock = 0, { grid = true, ticks = true, bezel = true } = {}) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, PALETTE.bg1);
  bg.addColorStop(1, PALETTE.bg0);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (grid) {
    const stepX = Math.max(24, Math.round(w / 12));
    const stepY = Math.max(22, Math.round(h / 7));
    ctx.strokeStyle = 'rgba(214, 196, 168, 0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = stepX; x < w; x += stepX) {
      const px = Math.round(x) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
    }
    for (let y = stepY; y < h; y += stepY) {
      const py = Math.round(y) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
    }
    ctx.stroke();
  }

  // Static sandblast grain (never flickers).
  const count = Math.min(180, Math.round((w * h) / 700));
  for (let i = 0; i < count; i++) {
    const gx = hash01(i, 11) * w;
    const gy = hash01(i, 23) * h;
    const a = 0.015 + hash01(i, 37) * 0.028;
    ctx.fillStyle = `rgba(220, 210, 190, ${a.toFixed(3)})`;
    ctx.fillRect(gx, gy, 1.2, 1.2);
  }

  // Very subtle drifting dust speck in warm lamp light (only when animated).
  if (clock > 0) {
    for (let i = 0; i < 8; i++) {
      const sp = 0.5 + hash01(i, 71) * 0.8;
      const dx = ((hash01(i, 41) * w + clock * 5 * sp) % w + w) % w;
      const dy = ((hash01(i, 53) * h - clock * 2 * sp) % h + h) % h;
      ctx.fillStyle = `rgba(220, 206, 176, ${(0.04 + hash01(i, 61) * 0.06).toFixed(3)})`;
      ctx.fillRect(dx, dy, 1.2, 1.2);
    }
  }

  if (ticks) {
    const m = Math.max(6, Math.round(Math.min(w, h) * 0.04));
    const k = Math.max(6, Math.round(Math.min(w, h) * 0.055));
    ctx.strokeStyle = 'rgba(214, 196, 168, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const corners = [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.moveTo(cx + sx * k, cy + 0.5);
      ctx.lineTo(cx + 0.5, cy + 0.5);
      ctx.lineTo(cx + 0.5, cy + sy * k);
    }
    ctx.stroke();
  }

  // Vignette keeping edges grounded and dark.
  const v = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  v.addColorStop(0, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, 'rgba(0, 0, 0, 0.46)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);

  if (bezel) {
    ctx.strokeStyle = PALETTE.rim;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    ctx.fillStyle = PALETTE.seamLight;
    ctx.fillRect(1, 1, Math.max(0, w - 2), 1);
  }
}

/** Hard-edged flat contact shadow under a sphere or vessel. */
export function contactShadow(ctx, x, y, rx, ry = rx * 0.28, a = 0.48) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(0, 0, 0, ${a})`;
  ctx.fill();
}

/** Matte sphere lit from top-left by a warm key light (#f5efe0), with subtle dark rim and optional shadow. */
export function shadedSphere(ctx, x, y, r, baseHex, { highlightHex = '#f5efe0', rim = true, shadow = false, alpha = 1 } = {}) {
  const rad = Math.max(0.8, r);
  const base = parseHex(baseHex) || [140, 131, 118];
  const hi = parseHex(highlightHex) || [245, 239, 224];
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
  if (shadow) contactShadow(ctx, x + rad * 0.16, y + rad * 0.96, rad * 0.9, rad * 0.25, 0.44);
  const g = ctx.createRadialGradient(x - rad * 0.34, y - rad * 0.36, rad * 0.08, x, y, rad * 1.04);
  g.addColorStop(0, mixRgb(base, hi, 0.56));
  g.addColorStop(0.46, baseHex);
  g.addColorStop(1, mixRgb(base, [8, 7, 8], 0.62));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();
  if (rim && rad >= 3) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = Math.max(0.75, Math.min(1.4, rad * 0.06));
    ctx.stroke();
  }
  ctx.restore();
}

/** Cylindrical shaded rod joining two points (bonds, pistons, linkages). */
export function shadedRod(ctx, x0, y0, x1, y1, width = 3, color = '#8c8376') {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = width + 2;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = 'rgba(245, 239, 224, 0.28)';
  ctx.lineWidth = Math.max(0.8, width * 0.26);
  ctx.beginPath(); ctx.moveTo(x0 - width * 0.14, y0 - width * 0.14); ctx.lineTo(x1 - width * 0.14, y1 - width * 0.14); ctx.stroke();
  ctx.restore();
}

/** Minimal symbol or numeric label in Quantico (never ui-monospace / JetBrains Mono). */
export function drawLabel(ctx, str, x, y, { size = 11, color = PALETTE.bone, align = 'center', baseline = 'middle', weight = 600 } = {}) {
  const s = String(str ?? '');
  if (!s) return;
  if (hasCanvasMath(s)) {
    drawMathText(ctx, s, x, y, { size: Math.round(size), color, align, weight, base: baseline });
    return;
  }
  ctx.save();
  ctx.font = `${weight} ${Math.round(size)}px Quantico, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(s, x, y);
  ctx.restore();
}

/**
 * Mount a DPR-scaled, ResizeObserver-backed SCOURED PLATE 2D explainer canvas.
 * `draw(ctx, w, h, tSec)` runs continuously unless `still` or `prefers-reduced-motion` is true.
 */
export function mountCanvasExplainer(view, { height = 210, width = null, className = '', draw, still = false, period = 0, stillTime = 2.4, border = true } = {}) {
  const canvas = document.createElement('canvas');
  if (className) canvas.className = className;
  const hCss = typeof height === 'number' ? `${height}px` : height;
  const wCss = width != null ? (typeof width === 'number' ? `${width}px` : width) : '100%';
  canvas.style.cssText = `display:block;width:${wCss};height:${hCss};background:${PALETTE.bg0};${border ? 'border:1px solid var(--border-durasteel);' : ''}box-sizing:border-box;`;
  view.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
  const reduced = Boolean(still || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches));

  let W = 0;
  let H = 0;
  let dead = false;
  let raf = 0;
  let ro = null;
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;

  const currentT = now => {
    if (reduced) return stillTime;
    const raw = Math.max(0, (now - t0) / 1000);
    return period > 0 ? (raw % period) / period : raw;
  };

  const paint = now => {
    if (dead || !ctx) return;
    if (W <= 0 || H <= 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, W, H, currentT(now), reduced);
  };

  const resize = () => {
    if (dead) return;
    const rectW = Math.round(canvas.clientWidth || view.clientWidth || (typeof width === 'number' ? width : 360));
    const rectH = Math.round(canvas.clientHeight || (typeof height === 'number' ? height : 210));
    const nw = Math.max(120, rectW);
    const nh = Math.max(80, rectH);
    if (nw === W && nh === H) return;
    W = nw;
    H = nh;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    paint(typeof performance !== 'undefined' ? performance.now() : 0);
  };

  resize();
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(resize);
    ro.observe(canvas);
  } else if (typeof window !== 'undefined') {
    window.addEventListener('resize', resize);
  }

  if (!reduced) {
    const loop = now => {
      if (dead || !canvas.isConnected) return;
      paint(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  return {
    canvas,
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      else if (typeof window !== 'undefined') window.removeEventListener('resize', resize);
      canvas.remove();
    }
  };
}

/**
 * Shared SCOURED PLATE lighting rig for 3D reward/bench explainers:
 * obsidian backdrop, warm directional key light, warm-dark hemisphere fill, subtle gold-steel rim.
 */
export function setupScouredLights(THREE, scene, { bg = 0x0f0e11, keyIntensity = 1.25, hemiIntensity = 1.0, rimIntensity = 0.45 } = {}) {
  if (bg !== null) scene.background = new THREE.Color(bg);
  const hemi = new THREE.HemisphereLight(0xdcd6cc, 0x161519, hemiIntensity);
  const key = new THREE.DirectionalLight(0xfff0d4, keyIntensity);
  key.position.set(4, 6, 5);
  const rim = new THREE.DirectionalLight(0xcca56e, rimIntensity);
  rim.position.set(-4, 2, -4);
  scene.add(hemi, key, rim);
  return { hemi, key, rim };
}

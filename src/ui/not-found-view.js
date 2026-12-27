/**
 * not-found-view.js — Full-page interactive 404 molecular-lattice canvas.
 *
 * Shared by both standalone `404.html` (real HTTP 404 on Vercel) and the
 * in-app hash router (`src/screens/not-found.js`). Uses only SCOURED PLATE
 * palette hexes and zero WebGL so it paints immediately on every device.
 */

const PALETTE = {
  bg: '#080708',
  grid: '#18171c',
  axis: '#29282f',
  bond: '#4a4854',
  bondStretched: '#967c50',
  vdw: '#323039',
  vdwCursor: 'rgba(229, 155, 36, 0.24)',
  cursorRing: 'rgba(229, 155, 36, 0.30)',
  pulse: '#e59b24',
  atoms: {
    backbone: { fill: '#dcd6cc', rim: '#a49c90', core: '#080708' },
    amber: { fill: '#e59b24', rim: '#f5b742', core: '#080708' },
    gold: { fill: '#cca56e', rim: '#dcd6cc', core: '#080708' },
    patina: { fill: '#628786', rim: '#a49c90', core: '#080708' },
    rust: { fill: '#ab5722', rim: '#cca56e', core: '#080708' }
  }
};

const TEMP_COOL = 298;
const TEMP_HOT = 1380;
const HEAT_UP_RATE = 3.6;    // quick heating & breaking when hovering (s^-1)
const COOL_DOWN_RATE = 0.42; // slow, gradual cooling after leaving (s^-1)

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Construct the "4 0 4" molecular graph in normalized coordinates:
 * x in [-1, 1], y in [-0.5, 0.5].
 */
function buildLatticeBlueprint() {
  const nodes = [];
  const bonds = [];

  function addDigit4(cx) {
    const base = nodes.length;
    const pts = [
      [-0.22, -0.34, 'backbone', 6.4], // 0 top-left
      [-0.22, -0.14, 'patina', 5.4],   // 1 mid-left
      [-0.22, 0.05, 'gold', 6.8],      // 2 crossbar-left
      [-0.06, 0.05, 'backbone', 5.6],  // 3 crossbar-mid
      [0.10, 0.05, 'amber', 7.2],      // 4 junction (active valence node)
      [0.22, 0.05, 'backbone', 5.2],   // 5 crossbar-right spur
      [0.10, -0.34, 'gold', 6.4],      // 6 stem-top
      [0.10, -0.15, 'backbone', 5.5],  // 7 stem-upper
      [0.10, 0.21, 'backbone', 5.5],   // 8 stem-lower
      [0.10, 0.36, 'rust', 6.2]        // 9 stem-bottom
    ];
    for (const [dx, dy, kind, r] of pts) {
      nodes.push({ nx: cx + dx, ny: dy, kind, r });
    }
    const edges = [
      [0, 1, 1], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 1],
      [6, 7, 1], [7, 4, 1], [4, 8, 1], [8, 9, 2]
    ];
    for (const [a, b, order] of edges) bonds.push({ a: base + a, b: base + b, order });
  }

  function addDigit0(cx) {
    const base = nodes.length;
    const pts = [
      [0.0, -0.36, 'amber', 7.0],      // 0 top
      [0.16, -0.22, 'backbone', 5.8],  // 1 upper-right
      [0.18, 0.0, 'gold', 6.0],        // 2 mid-right
      [0.16, 0.22, 'backbone', 5.8],   // 3 lower-right
      [0.0, 0.36, 'patina', 6.6],      // 4 bottom
      [-0.16, 0.22, 'backbone', 5.8],  // 5 lower-left
      [-0.18, 0.0, 'gold', 6.0],       // 6 mid-left
      [-0.16, -0.22, 'backbone', 5.8]  // 7 upper-left
    ];
    for (const [dx, dy, kind, r] of pts) {
      nodes.push({ nx: cx + dx, ny: dy, kind, r });
    }
    const edges = [
      [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1],
      [4, 5, 2], [5, 6, 1], [6, 7, 2], [7, 0, 1]
    ];
    for (const [a, b, order] of edges) bonds.push({ a: base + a, b: base + b, order });
  }

  addDigit4(-0.62);
  addDigit0(0.0);
  addDigit4(0.62);

  return { nodes, bonds };
}

function formatDisplayPath(rawPath) {
  const s = String(rawPath || '').trim();
  if (!s || s === '/') return '';
  return s.length > 64 ? s.slice(0, 61) + '...' : s;
}

/**
 * Mount the full-page interactive molecular 404 directly into `container`.
 * Returns `{ dispose }` to stop the animation loop and listeners early.
 */
export function mountNotFound(container, opts = {}) {
  const standalone = Boolean(opts.standalone);
  const isAuthed = Boolean(opts.isAuthed);
  const displayPath = formatDisplayPath(opts.path);

  const primaryHref = standalone ? '/' : (isAuthed ? '#/bridge' : '#/');
  const primaryLabel = standalone ? 'Home' : (isAuthed ? 'Bridge' : 'Home');
  const showBack = typeof window !== 'undefined' && window.history.length > 1;

  container.innerHTML = `
    <section class="nf-stage" aria-labelledby="nf-heading">
      <canvas class="nf-canvas" aria-label="404 built from bonded atoms"></canvas>
      <div class="nf-content">
        <h1 id="nf-heading" class="nf-title">No reaction here</h1>
        <p class="nf-copy">
          ${displayPath
            ? `No page exists at <code class="nf-path-code">${escHtml(displayPath)}</code>.`
            : 'No page exists at this address.'}
        </p>
        <div class="nf-actions">
          <a href="${primaryHref}" class="nf-btn nf-btn-primary">${primaryLabel}</a>
          ${showBack ? '<button type="button" class="nf-btn nf-btn-secondary" data-nf-back>Go Back</button>' : ''}
        </div>
      </div>
    </section>
  `;

  const backBtn = container.querySelector('[data-nf-back]');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (window.history.length > 1) window.history.back();
      else window.location.href = primaryHref;
    });
  }

  const canvas = container.querySelector('.nf-canvas');
  const contentEl = container.querySelector('.nf-content');
  const stopCanvas = startLatticeCanvas(canvas, contentEl);
  return { dispose: stopCanvas };
}

function startLatticeCanvas(canvas, contentEl) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return () => {};

  const reduceMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let reduceMotion = Boolean(reduceMotionQuery?.matches);
  const { nodes: blueprintNodes, bonds: blueprintBonds } = buildLatticeBlueprint();

  let width = window.innerWidth || 1280;
  let height = window.innerHeight || 720;
  let dpr = 1;
  let pixelScale = 1;
  let radiusScale = 1;

  const atoms = blueprintNodes.map((n, i) => ({
    i,
    nx: n.nx,
    ny: n.ny,
    kind: n.kind,
    baseR: n.r,
    r: n.r,
    hx: 0,
    hy: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tempK: TEMP_COOL
  }));

  // Ambient gas particles drifting across the open page
  const gas = Array.from({ length: 24 }, (_, idx) => {
    const a = (idx * 2.39996) % (Math.PI * 2);
    return {
      x: ((idx * 73 + 19) % 96 + 2) / 100,
      y: ((idx * 41 + 13) % 92 + 4) / 100,
      vx: Math.cos(a) * (14 + (idx % 4) * 7),
      vy: Math.sin(a) * (14 + (idx % 3) * 7),
      r: idx % 3 === 0 ? 3.2 : 2.3,
      kind: idx % 5 === 0 ? 'amber' : (idx % 3 === 0 ? 'patina' : 'backbone')
    };
  });

  const pulses = [];
  const pointer = {
    active: false,
    x: width * 0.5,
    y: height * 0.5,
    sx: width * 0.5,
    sy: height * 0.5
  };

  function computeHomes(snapPositions = false) {
    const canvasRect = canvas.getBoundingClientRect();
    let regionBottom = height * 0.62;
    if (contentEl) {
      const contentRect = contentEl.getBoundingClientRect();
      const relTop = contentRect.top - canvasRect.top;
      if (relTop > 120) {
        regionBottom = relTop - 20;
      }
    }

    const padX = Math.max(28, width * 0.1);
    const padY = Math.max(24, regionBottom * 0.14);
    const usableW = Math.max(160, Math.min(920, width - padX * 2));
    const usableH = Math.max(110, Math.min(420, regionBottom - padY * 2));
    const scale = Math.min(usableW / 1.9, usableH / 0.86);

    radiusScale = Math.max(0.8, Math.min(1.55, scale / 245));
    const cx = width * 0.5;
    const cy = Math.max(padY + scale * 0.38, regionBottom * 0.52);

    for (const a of atoms) {
      a.hx = cx + a.nx * scale;
      a.hy = cy + a.ny * scale;
      a.r = a.baseR * radiusScale;
      if (snapPositions) {
        a.x = a.hx;
        a.y = a.hy;
        a.vx = 0;
        a.vy = 0;
        a.tempK = TEMP_COOL;
      }
    }

    for (const b of blueprintBonds) {
      const n1 = atoms[b.a];
      const n2 = atoms[b.b];
      b.restLen = Math.hypot(n2.hx - n1.hx, n2.hy - n1.hy);
    }
  }

  function resize(snap = false) {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(240, Math.round(rect.width || window.innerWidth || 640));
    height = Math.max(240, Math.round(rect.height || window.innerHeight || 480));
    const isPixel = document.body.classList.contains('pixel-mode');
    pixelScale = isPixel ? 3 : 1;
    dpr = isPixel ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(80, Math.round((width * dpr) / pixelScale));
    canvas.height = Math.max(80, Math.round((height * dpr) / pixelScale));
    computeHomes(snap);
    if (reduceMotion) draw();
  }

  function fireImpulse(x, y) {
    pulses.push({ x, y, r: 8, maxR: Math.max(width, height) * 0.32, alpha: 0.7 });
    for (const a of atoms) {
      const dx = a.x - x;
      const dy = a.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 220) {
        const strength = (1 - dist / 220) * 340;
        a.vx += (dx / dist) * strength;
        a.vy += (dy / dist) * strength;
      }
    }
    for (const g of gas) {
      const gx = g.x * width;
      const gy = g.y * height;
      const dx = gx - x;
      const dy = gy - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 220) {
        const strength = (1 - dist / 220) * 90;
        g.vx += (dx / dist) * strength;
        g.vy += (dy / dist) * strength;
      }
    }
  }

  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerMove = (e) => {
    const p = toLocal(e);
    pointer.active = p.y >= 0 && p.y <= height && p.x >= 0 && p.x <= width;
    pointer.x = p.x;
    pointer.y = p.y;
  };

  const onPointerDown = (e) => {
    if (e.target && e.target.closest?.('a, button')) return;
    const p = toLocal(e);
    if (p.y < 0 || p.y > height || p.x < 0 || p.x > width) return;
    pointer.active = true;
    pointer.x = p.x;
    pointer.y = p.y;
    if (!reduceMotion) fireImpulse(p.x, p.y);
  };

  const onPointerLeave = () => {
    pointer.active = false;
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('blur', onPointerLeave, { passive: true });

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize(false)) : null;
  ro?.observe(canvas);
  if (contentEl) ro?.observe(contentEl);

  const onMotionChange = (e) => {
    reduceMotion = Boolean(e.matches);
    if (reduceMotion) {
      computeHomes(true);
      draw();
    } else if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };
  reduceMotionQuery?.addEventListener?.('change', onMotionChange);

  const mo = typeof MutationObserver !== 'undefined'
    ? new MutationObserver(() => resize(false))
    : null;
  mo?.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  function step(dt) {
    // Smooth pointer tracking for parallax
    const tx = pointer.active ? pointer.x : width * 0.5;
    const ty = pointer.active ? pointer.y : height * 0.5;
    pointer.sx += (tx - pointer.sx) * Math.min(1, dt * 6);
    pointer.sy += (ty - pointer.sy) * Math.min(1, dt * 6);

    const heatRadius = Math.max(96, 128 * radiusScale);
    const heatCore = Math.max(20, 28 * radiusScale);
    const heatStep = Math.min(1, dt * HEAT_UP_RATE);
    const coolStep = Math.min(1, dt * COOL_DOWN_RATE);

    let maxAtomHeat = 0;

    // Local per-atom heating/cooling + springs + thermal vibration + mouse repulsion
    for (const a of atoms) {
      let targetTemp = TEMP_COOL;
      let dxP = 0;
      let dyP = 0;
      let dP = Infinity;

      if (pointer.active) {
        // Measure from cursor to both home and current position so moving over a
        // heated region keeps warming it smoothly even after atoms drift slightly
        const dxH = a.hx - pointer.x;
        const dyH = a.hy - pointer.y;
        const dH = Math.hypot(dxH, dyH);
        dxP = a.x - pointer.x;
        dyP = a.y - pointer.y;
        dP = Math.hypot(dxP, dyP) || 1;
        const dHeat = Math.min(dH, dP);
        if (dHeat < heatRadius) {
          const prox = 1 - Math.max(0, Math.min(1, (dHeat - heatCore) / (heatRadius - heatCore)));
          targetTemp = TEMP_COOL + (TEMP_HOT - TEMP_COOL) * smoothstep(prox);
        }
      }

      // Heat responsively, cool slowly so atoms & bonds drift back gently
      const rateStep = targetTemp > a.tempK ? heatStep : coolStep;
      a.tempK += (targetTemp - a.tempK) * rateStep;

      const heatFactor = Math.max(0, Math.min(1, (a.tempK - TEMP_COOL) / (TEMP_HOT - TEMP_COOL)));
      if (heatFactor > maxAtomHeat) maxAtomHeat = heatFactor;

      const bondFactor = 1 - smoothstep((a.tempK - 480) / 540);
      const homeSpring = 0.12 + 12 * Math.pow(1 - heatFactor, 2.4) * (0.15 + 0.85 * bondFactor);
      const damping = 0.988 - 0.068 * bondFactor * (1 - heatFactor * 0.5);
      const jitter = (10 + Math.sqrt(a.tempK) * 3.4) * (0.28 + heatFactor * 1.3);

      const fxHome = (a.hx - a.x) * homeSpring;
      const fyHome = (a.hy - a.y) * homeSpring;
      const jx = (Math.random() - 0.5) * jitter;
      const jy = (Math.random() - 0.5) * jitter;
      a.vx += (fxHome + jx) * dt;
      a.vy += (fyHome + jy) * dt;

      if (pointer.active && dP < heatRadius) {
        const push = (1 - dP / heatRadius) * 920;
        a.vx += (dxP / dP) * push * dt;
        a.vy += (dyP / dP) * push * dt;
      }

      a.vx *= Math.pow(damping, dt * 60);
      a.vy *= Math.pow(damping, dt * 60);
    }

    // Bond springs between bonded neighbors (re-engage gently over a wide cooling window)
    for (const b of blueprintBonds) {
      const n1 = atoms[b.a];
      const n2 = atoms[b.b];
      const bondTemp = (n1.tempK + n2.tempK) * 0.5;
      const bondFactor = 1 - smoothstep((bondTemp - 480) / 540);
      if (bondFactor <= 0.01) continue;

      const heatFactor = Math.max(0, Math.min(1, (bondTemp - TEMP_COOL) / (TEMP_HOT - TEMP_COOL)));
      const bondK = 7.5 * bondFactor * Math.pow(1 - heatFactor, 1.2);
      const dx = n2.x - n1.x;
      const dy = n2.y - n1.y;
      const d = Math.hypot(dx, dy) || 1;
      const diff = d - b.restLen;
      const f = diff * bondK * dt;
      const nx = dx / d;
      const ny = dy / d;
      n1.vx += nx * f;
      n1.vy += ny * f;
      n2.vx -= nx * f;
      n2.vy -= ny * f;
    }

    // Integrate atoms & bounce gently inside viewport
    const margin = 16;
    for (const a of atoms) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;

      if (a.x < margin) { a.x = margin; a.vx = Math.abs(a.vx) * 0.85; }
      else if (a.x > width - margin) { a.x = width - margin; a.vx = -Math.abs(a.vx) * 0.85; }
      if (a.y < margin) { a.y = margin; a.vy = Math.abs(a.vy) * 0.85; }
      else if (a.y > height - margin) { a.y = height - margin; a.vy = -Math.abs(a.vy) * 0.85; }
    }

    // Ambient gas drift + gentle cursor deflection
    const gasSpeed = 0.65 + maxAtomHeat * 0.85;
    for (const g of gas) {
      if (pointer.active) {
        const gx = g.x * width;
        const gy = g.y * height;
        const dx = gx - pointer.x;
        const dy = gy - pointer.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 110) {
          const push = (1 - d / 110) * 140;
          g.vx += (dx / d) * push * dt;
          g.vy += (dy / d) * push * dt;
        }
      }

      // Gently clamp boosted velocities back to cruising range
      const spd = Math.hypot(g.vx, g.vy);
      if (spd > 68) {
        g.vx *= 0.96;
        g.vy *= 0.96;
      }

      g.x += (g.vx * gasSpeed * dt) / width;
      g.y += (g.vy * gasSpeed * dt) / height;
      if (g.x < 0.015) { g.x = 0.015; g.vx = Math.abs(g.vx); }
      else if (g.x > 0.985) { g.x = 0.985; g.vx = -Math.abs(g.vx); }
      if (g.y < 0.02) { g.y = 0.02; g.vy = Math.abs(g.vy); }
      else if (g.y > 0.98) { g.y = 0.98; g.vy = -Math.abs(g.vy); }
    }

    // Expanding impulse rings
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.r += 260 * dt;
      p.alpha = Math.max(0, 0.7 * (1 - p.r / p.maxR));
      if (p.r >= p.maxR) pulses.splice(i, 1);
    }
  }

  function draw() {
    const scale = dpr / pixelScale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = pixelScale === 1;

    // Seamless full-page ground
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle parallax coordinate grid
    const offX = ((pointer.sx - width * 0.5) / Math.max(1, width)) * -18;
    const offY = ((pointer.sy - height * 0.5) / Math.max(1, height)) * -18;
    const stepPx = 44;

    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const startX = (((width * 0.5 + offX) % stepPx) + stepPx) % stepPx;
    const startY = (((height * 0.5 + offY) % stepPx) + stepPx) % stepPx;
    for (let x = startX - stepPx; x < width + stepPx; x += stepPx) {
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, height);
    }
    for (let y = startY - stepPx; y < height + stepPx; y += stepPx) {
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(width, Math.round(y) + 0.5);
    }
    ctx.stroke();

    // Faint crosshair ticks at edges
    ctx.strokeStyle = PALETTE.axis;
    ctx.beginPath();
    ctx.moveTo(width * 0.5 + offX * 0.4, 12);
    ctx.lineTo(width * 0.5 + offX * 0.4, 24);
    ctx.moveTo(width * 0.5 + offX * 0.4, height - 24);
    ctx.lineTo(width * 0.5 + offX * 0.4, height - 12);
    ctx.moveTo(12, height * 0.5 + offY * 0.4);
    ctx.lineTo(24, height * 0.5 + offY * 0.4);
    ctx.moveTo(width - 24, height * 0.5 + offY * 0.4);
    ctx.lineTo(width - 12, height * 0.5 + offY * 0.4);
    ctx.stroke();

    // Ambient gas particles & proximity lines
    for (let i = 0; i < gas.length; i++) {
      const g1 = gas[i];
      const gx1 = g1.x * width;
      const gy1 = g1.y * height;
      for (let j = i + 1; j < gas.length; j++) {
        const g2 = gas[j];
        const gx2 = g2.x * width;
        const gy2 = g2.y * height;
        if (Math.hypot(gx2 - gx1, gy2 - gy1) < 108) {
          ctx.strokeStyle = PALETTE.vdw;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 5]);
          ctx.beginPath();
          ctx.moveTo(gx1, gy1);
          ctx.lineTo(gx2, gy2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      if (pointer.active && Math.hypot(pointer.x - gx1, pointer.y - gy1) < 110) {
        ctx.strokeStyle = PALETTE.vdwCursor;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(gx1, gy1);
        ctx.lineTo(pointer.x, pointer.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = PALETTE.atoms[g1.kind].rim;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(gx1, gy1, g1.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Subtle cursor interaction ring
    if (pointer.active) {
      ctx.strokeStyle = PALETTE.cursorRing;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Shockwave rings from clicks/taps
    for (const p of pulses) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.strokeStyle = PALETTE.pulse;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Bonds of the "404" lattice (fade smoothly with local bond temperature and stretch)
    for (const b of blueprintBonds) {
      const n1 = atoms[b.a];
      const n2 = atoms[b.b];
      const bondTemp = (n1.tempK + n2.tempK) * 0.5;
      const bondFactor = 1 - smoothstep((bondTemp - 480) / 540);
      const dx = n2.x - n1.x;
      const dy = n2.y - n1.y;
      const d = Math.hypot(dx, dy) || 1;
      const stretch = d / (b.restLen || 1);
      if (stretch > 2.2) continue;

      const stretchFade = 1 - smoothstep((stretch - 1.35) / 0.85);
      const bondAlpha = Math.max(0, Math.min(1, stretchFade * (0.2 + 0.8 * bondFactor)));
      if (bondAlpha < 0.03) continue;

      const isStrained = bondFactor < 0.7 || stretch > 1.24;
      ctx.save();
      ctx.globalAlpha = bondAlpha;
      ctx.strokeStyle = isStrained ? PALETTE.bondStretched : PALETTE.bond;
      ctx.lineWidth = b.order === 2 ? 1.6 : 2.1;
      if (isStrained) ctx.setLineDash([4, 4]);

      if (b.order === 2) {
        const px = (-dy / d) * (2.6 * radiusScale);
        const py = (dx / d) * (2.6 * radiusScale);
        ctx.beginPath();
        ctx.moveTo(n1.x + px, n1.y + py);
        ctx.lineTo(n2.x + px, n2.y + py);
        ctx.moveTo(n1.x - px, n1.y - py);
        ctx.lineTo(n2.x - px, n2.y - py);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(n1.x, n1.y);
        ctx.lineTo(n2.x, n2.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Atoms of the "404" lattice
    for (const a of atoms) {
      const spec = PALETTE.atoms[a.kind] || PALETTE.atoms.backbone;
      const nearCursor = pointer.active && Math.hypot(a.x - pointer.x, a.y - pointer.y) < 135;

      ctx.fillStyle = spec.core;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r + 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = spec.fill;
      ctx.beginPath();
      ctx.arc(a.x, a.y, nearCursor ? a.r * 1.12 : a.r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle machined rim highlight
      ctx.fillStyle = spec.rim;
      ctx.beginPath();
      ctx.arc(a.x - a.r * 0.28, a.y - a.r * 0.28, Math.max(1.3, a.r * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let rafId = 0;
  let stopped = false;
  let lastTs = performance.now();

  function dispose() {
    if (stopped) return;
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    ro?.disconnect();
    mo?.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    document.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('blur', onPointerLeave);
    reduceMotionQuery?.removeEventListener?.('change', onMotionChange);
  }

  function tick(ts) {
    if (stopped || !canvas.isConnected) {
      dispose();
      return;
    }
    const dt = Math.min(0.033, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    step(dt);
    draw();
    rafId = requestAnimationFrame(tick);
  }

  resize(true);
  draw();

  if (!reduceMotion) {
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  return dispose;
}

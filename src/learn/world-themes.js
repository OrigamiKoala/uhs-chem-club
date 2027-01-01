/**
 * world-themes.js — How each Learn world colours its flat (3D Off / drawn) screens.
 *
 * The 2D bench and the world's quest list used to be one grey plate for all fourteen worlds. Each world now
 * lends the flat screens two things, both taken from the place itself:
 *
 *  - A TINT for the SCOURED PLATE chrome: the plates, seams and borders take the world's hue at the same
 *    darkness, and one accent (the story line, the stage lamps) takes the colour the world is known by.
 *    Amber stays the signal colour for keys and selections, as everywhere else.
 *  - A BACKDROP: the world's sky and ground at its horizon, with the skyline the story puts there
 *    (Lanternfall's glacier lighthouses standing dark, Ember Reach's tapped vents, Cinder Halo's reactor).
 *    Sky and ground colours are the ones each world's 3D atmosphere uses (`three/<world>/atmosphere.js`),
 *    dimmed so text panels still read against them.
 *
 * Pure data and string building, no DOM: `tools/verify-world-themes.mjs` checks every world has a theme,
 * that text stays readable on every tinted plate, and that no accent drifts into banned neon cyan.
 */

/* ---------- colour helpers ---------- */

const hex = h => {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));

export function hsl(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

export function rgbOf(h) { return hex(h); }

/** The base obsidian every backdrop colour is dimmed towards, so a bright salt-flat sky cannot glare behind text. */
const VOID = '#080708';
const dim = (c, t = 0.5) => mix(c, VOID, t);

/* ---------- the worlds ---------- */

/**
 * `hue`/`sat` tint the plates; `accent` is the world's colour on the chrome; `sky`/`ground` come from the world's
 * 3D atmosphere (zenith, horizon, ground); `glow` is the light the story puts in the scene, if any; `scene` picks
 * the skyline.
 */
export const WORLD_THEMES = {
  unit01: { hue: 36, sat: 16, accent: '#d8c8a2', sky: ['#7c7f82', '#e4ddcf'], ground: '#d2c8b3', scene: 'refinery', dimBy: 0.62 },
  unit02: { hue: 212, sat: 42, accent: '#9cc0e4', sky: ['#040716', '#1c4a5e'], ground: '#1c2b3d', scene: 'glacier', glow: '#6fa8d8', dimBy: 0.2 },
  unit03: { hue: 22, sat: 22, accent: '#cf9f7a', sky: ['#2f2c31', '#9a7358'], ground: '#2a2421', scene: 'arches', dimBy: 0.35 },
  unit04: { hue: 226, sat: 40, accent: '#b9c7ec', sky: ['#0b1c52', '#c8d6ea'], ground: '#8f9fba', scene: 'cloudsea', dimBy: 0.62 },
  unit05: { hue: 14, sat: 36, accent: '#ea8350', sky: ['#2e2826', '#a68b69'], ground: '#3b322b', scene: 'vents', glow: '#e8692c', dimBy: 0.4 },
  unit06: { hue: 200, sat: 16, accent: '#b2c6cd', sky: ['#7f98ac', '#ccd7da'], ground: '#8b9ca2', scene: 'canal', dimBy: 0.6 },
  unit07: { hue: 32, sat: 30, accent: '#dcae6c', sky: ['#5d5b58', '#bfa77d'], ground: '#9a8c76', scene: 'foundry', glow: '#e08a3a', dimBy: 0.55 },
  unit08: { hue: 196, sat: 10, accent: '#cdd6d2', sky: ['#7f949f', '#dedacb'], ground: '#c8c3b0', scene: 'ponds', dimBy: 0.62 },
  unit09: { hue: 148, sat: 20, accent: '#93c49e', sky: ['#5f6f69', '#a9b4a6'], ground: '#7d8a7c', scene: 'fort', dimBy: 0.55 },
  unit10: { hue: 196, sat: 14, accent: '#dc9563', sky: ['#566a78', '#c9bb9c'], ground: '#9b917c', scene: 'grid', dimBy: 0.55 },
  unit11: { hue: 228, sat: 26, accent: '#cbc4ee', sky: ['#273548', '#b6976e'], ground: '#3b4048', scene: 'storm', glow: '#d8d2ff', dimBy: 0.4 },
  unit12: { hue: 10, sat: 30, accent: '#d87866', sky: ['#2a1d1a', '#c08158'], ground: '#3a2a24', scene: 'canyon', dimBy: 0.35 },
  unit13: { hue: 78, sat: 14, accent: '#bdb98f', sky: ['#4b4f4e', '#b4b3a6'], ground: '#2a2b28', scene: 'swamp', dimBy: 0.55 },
  unit14: { hue: 24, sat: 8, accent: '#ddb08c', sky: ['#687888', '#d8cfc2'], ground: '#5a524a', scene: 'reactor', glow: '#e4783e', dimBy: 0.6 },
  unit15: { hue: 48, sat: 7, accent: '#d2c9a6', sky: ['#5f6f80', '#c4cbd0'], ground: '#4c4b3c', scene: 'assay', dimBy: 0.55 }
};

/** The SCOURED PLATE scale at the same lightness, in the world's hue. */
const PLATE_L = { '000': 3.2, '100': 5.6, '200': 8.2, '300': 11.2, '400': 15.6, '500': 21, '600': 27 };

export function themeColors(id) {
  const t = WORLD_THEMES[id];
  if (!t) return null;
  const plates = {};
  for (const [k, l] of Object.entries(PLATE_L)) plates[k] = hsl(t.hue, t.sat, l);
  return {
    plates,
    accent: t.accent,
    muted: hsl(t.hue, Math.min(t.sat, 18), 60),
    border: hsl(t.hue, Math.min(t.sat + 10, 50), 62),
    glass: hsl(t.hue, Math.min(t.sat + 8, 50), 7.5)
  };
}

/* ---------- the backdrop ---------- */

const W = 1600;
const H = 900;
const HORIZON = 640;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = n => Math.round(n * 10) / 10;

/** A broken ridge line across the width, closed to the bottom. */
function ridge(r, base, amp, step, sharp = false) {
  let d = `M0 ${H} L0 ${f(base)}`;
  for (let x = 0; x <= W + step; x += step) {
    const y = base - r() * amp;
    if (sharp) d += ` L${f(x - step / 2)} ${f(y - amp * 0.35 * r())} L${f(x)} ${f(base - r() * amp * 0.3)}`;
    else d += ` Q${f(x - step / 2)} ${f(y)} ${f(x)} ${f(base - r() * amp * 0.5)}`;
  }
  return d + ` L${W} ${H} Z`;
}

const rect = (x, y, w, h) => `M${f(x)} ${f(y)} h${f(w)} v${f(h)} h${f(-w)} Z`;

/** One skyline per world: what the story says stands on that horizon. */
const SCENES = {
  // Tallow: the raided salt refinery's hoppers and conveyor on a white flat.
  refinery(r) {
    let far = ridge(r, HORIZON - 8, 18, 160);
    let near = '';
    for (const x of [980, 1080, 1170]) {
      near += rect(x, HORIZON - 150, 62, 110) + `M${x} ${HORIZON - 40} L${x + 31} ${HORIZON + 10} L${x + 62} ${HORIZON - 40} Z`;
      near += rect(x + 8, HORIZON - 40, 6, 50) + rect(x + 48, HORIZON - 40, 6, 50);
    }
    near += `M780 ${HORIZON} L980 ${HORIZON - 140} l6 8 L792 ${HORIZON + 4} Z`;
    near += rect(1240, HORIZON - 210, 14, 220) + rect(300, HORIZON - 26, 120, 30) + rect(330, HORIZON - 50, 40, 26);
    return { far, near, extra: '' };
  },
  // Lanternfall: glacier ridges under aurora, the lighthouses standing dark.
  glacier(r, c) {
    const far = ridge(r, HORIZON - 30, 120, 90, true);
    let near = ridge(r, HORIZON + 40, 70, 140, true);
    for (const [x, h] of [[360, 190], [1130, 240], [1420, 150]]) {
      near += `M${x - 16} ${HORIZON + 40} L${x - 9} ${HORIZON + 40 - h} h18 L${x + 16} ${HORIZON + 40} Z`;
      near += rect(x - 14, HORIZON + 40 - h - 34, 28, 30) + `M${x - 18} ${HORIZON + 40 - h - 34} L${x} ${HORIZON + 40 - h - 56} L${x + 18} ${HORIZON + 40 - h - 34} Z`;
    }
    let extra = '<defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter><linearGradient id="au" x1="0" y1="0" x2="0" y2="1">'
      + `<stop offset="0" stop-color="${c.glow}" stop-opacity="0"/><stop offset=".55" stop-color="${c.glow}" stop-opacity=".14"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></linearGradient></defs>`;
    for (let i = 0; i < 3; i++) {
      const y = 90 + i * 70;
      let d = `M-50 ${y + 160}`;
      for (let x = 0; x <= W + 200; x += 200) d += ` Q${x - 100} ${f(y + r() * 140)} ${x} ${f(y + 60 + r() * 100)}`;
      d += ` L${W + 200} ${y + 320} L-50 ${y + 320} Z`;
      extra += `<path d="${d}" fill="url(#au)" filter="url(#soft)" opacity="${f(0.9 - i * 0.25)}"/>`;
    }
    for (let i = 0; i < 70; i++) extra += `<circle cx="${f(r() * W)}" cy="${f(r() * 360)}" r="${f(0.6 + r() * 1.1)}" fill="#dfe8f4" opacity="${f(0.12 + r() * 0.3)}"/>`;
    return { far, near, sky: extra };
  },
  // Ligar: the basalt arches and the quarry's cut faces.
  arches(r) {
    const far = ridge(r, HORIZON - 20, 90, 200);
    let near = '';
    for (const [x, w, h] of [[120, 300, 260], [760, 380, 320], [1290, 260, 220]]) {
      const ix = x + w * 0.22;
      const iw = w * 0.56;
      near += `M${x} ${HORIZON + 20} L${x + 20} ${HORIZON + 20 - h} L${x + w - 20} ${HORIZON + 20 - h} L${x + w} ${HORIZON + 20} Z`;
      near += `M${ix} ${HORIZON + 20} L${ix} ${f(HORIZON + 20 - h * 0.45)} A${iw / 2} ${f(h * 0.3)} 0 0 1 ${ix + iw} ${f(HORIZON + 20 - h * 0.45)} L${ix + iw} ${HORIZON + 20} Z`;
    }
    near += rect(0, HORIZON + 20, W, H);
    return { far, near, extra: '', evenodd: true };
  },
  // Bellows: floating fuel tanks moored over the cloud sea.
  cloudsea(r) {
    let far = `M0 ${H}`;
    for (let x = -60; x <= W + 60; x += 70) far += ` M${x} ${H} L${x} ${f(HORIZON - 10 + r() * 30)} a70 50 0 0 1 140 0 L${x + 140} ${H} Z`;
    let near = '';
    for (const [x, y, rad] of [[300, 300, 70], [1180, 230, 95], [820, 380, 48]]) {
      near += `M${x - rad} ${y} a${rad} ${rad * 0.8} 0 1 0 ${rad * 2} 0 a${rad} ${rad * 0.8} 0 1 0 ${-rad * 2} 0 Z`;
      near += rect(x - 3, y + rad * 0.8, 6, HORIZON - y) + rect(x - rad * 0.7, y + rad * 0.5, rad * 1.4, 8);
    }
    near += rect(0, HORIZON + 50, W, H);
    for (let x = -40; x <= W + 40; x += 110) near += `M${x} ${HORIZON + 60} a${f(60 + r() * 30)} ${f(28 + r() * 16)} 0 0 1 150 0 Z`;
    return { far, near, extra: '' };
  },
  // Ember Reach: vent cones with their heat pipes running into the ground.
  vents(r, c) {
    const far = `M0 ${H} L0 ${HORIZON - 40} L380 ${HORIZON - 70} L620 ${HORIZON - 300} L700 ${HORIZON - 300} L940 ${HORIZON - 60} L1600 ${HORIZON - 30} L1600 ${H} Z`;
    let near = ridge(r, HORIZON + 50, 60, 180);
    for (const [x, y] of [[180, HORIZON - 20], [1240, HORIZON - 60]]) near += `M${x - 120} ${HORIZON + 60} L${x - 20} ${y} h40 L${x + 120} ${HORIZON + 60} Z`;
    near += rect(0, HORIZON + 6, W, 10) + rect(860, HORIZON - 90, 12, 100) + rect(1500, HORIZON - 60, 12, 70);
    const extra = '<defs><radialGradient id="vg"><stop offset="0" stop-color="' + c.glow + '" stop-opacity=".55"/><stop offset="1" stop-color="' + c.glow + '" stop-opacity="0"/></radialGradient></defs>'
      + `<ellipse cx="660" cy="${HORIZON - 300}" rx="140" ry="90" fill="url(#vg)"/><ellipse cx="180" cy="${HORIZON - 20}" rx="90" ry="60" fill="url(#vg)"/><ellipse cx="1240" cy="${HORIZON - 60}" rx="90" ry="60" fill="url(#vg)"/>`;
    return { far, near, extra };
  },
  // Mirrowen: the frozen shipping canal between its banks, hulls stuck fast.
  canal(r) {
    const far = ridge(r, HORIZON - 10, 40, 220);
    let near = `M0 ${H} L0 ${HORIZON + 30} L520 ${HORIZON + 10} L300 ${H} Z M${W} ${H} L${W} ${HORIZON + 30} L1080 ${HORIZON + 10} L1300 ${H} Z`;
    near += `M700 ${HORIZON + 24} h150 l-14 22 h-122 Z` + rect(760, HORIZON - 30, 40, 54) + rect(776, HORIZON - 80, 6, 50);
    let extra = '';
    for (let i = 0; i < 9; i++) extra += `<rect x="${f(520 - i * 26)}" y="${f(HORIZON + 30 + i * 28)}" width="${f(560 + i * 52)}" height="1.5" fill="#e8eef0" opacity="${f(0.06 + r() * 0.08)}"/>`;
    return { far, near, extra };
  },
  // Kettle: the hijacked iron foundry's stacks and casting hall.
  foundry(r, c) {
    const far = ridge(r, HORIZON - 10, 50, 200);
    let near = rect(560, HORIZON - 160, 520, 180) + `M540 ${HORIZON - 160} L820 ${HORIZON - 250} L1100 ${HORIZON - 160} Z`;
    for (const [x, h] of [[640, 380], [760, 440], [1010, 340]]) near += rect(x, HORIZON - h, 34, h);
    near += rect(0, HORIZON + 20, W, H) + rect(200, HORIZON - 60, 200, 80);
    let extra = '<defs><filter id="smoke" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter></defs>';
    for (const [x, h] of [[657, 380], [777, 440], [1027, 340]]) {
      let d = '';
      for (let i = 0; i < 5; i++) d += `<circle cx="${f(x + i * 30 + r() * 10)}" cy="${f(HORIZON - h - 30 - i * 44)}" r="${f(26 + i * 14)}"/>`;
      extra += `<g fill="#a8a29a" opacity=".09" filter="url(#smoke)">${d}</g>`;
    }
    extra += `<rect x="600" y="${HORIZON - 60}" width="440" height="20" fill="${c.glow}" opacity=".35"/>`;
    return { far, near, extra };
  },
  // Teeter: the salt ponds in their berms, and the plant that was meant to be abandoned.
  ponds(r) {
    const far = ridge(r, HORIZON - 6, 24, 240);
    let near = rect(1180, HORIZON - 110, 180, 120) + rect(1220, HORIZON - 180, 20, 70) + rect(1300, HORIZON - 150, 14, 40) + rect(1000, HORIZON - 34, 180, 10);
    let extra = '';
    for (let i = 1; i < 7; i++) {
      const y = HORIZON + i * i * 7;
      extra += `<rect x="0" y="${y}" width="${W}" height="${f(1 + i * 0.6)}" fill="#0a0908" opacity=".5"/>`;
    }
    for (const x of [200, 520, 900, 1300]) extra += `<path d="M${x} ${HORIZON} L${x - 260} ${H}" stroke="#0a0908" stroke-width="3" opacity=".45"/>`;
    return { far, near, extra };
  },
  // Verdigris: reeds in the acid marsh and the radio fort's mast.
  fort(r) {
    const far = ridge(r, HORIZON - 20, 50, 180);
    let near = rect(1050, HORIZON - 120, 260, 140) + rect(1030, HORIZON - 140, 40, 40) + rect(1290, HORIZON - 140, 40, 40);
    near += `M1176 ${HORIZON - 120} L1186 ${HORIZON - 420} L1196 ${HORIZON - 120} Z` + rect(1150, HORIZON - 360, 72, 4) + rect(1160, HORIZON - 300, 52, 4);
    for (let i = 0; i < 160; i++) {
      const x = r() * W;
      const h = 30 + r() * 90;
      near += `M${f(x)} ${HORIZON + 40} l${f(r() * 10 - 5)} ${f(-h)} l2 0 l${f(r() * 4)} ${f(h)} Z`;
    }
    near += rect(0, HORIZON + 40, W, H);
    return { far, near, extra: '' };
  },
  // Brinewire: the marsh grid's pylons, and the wires the taps hang from.
  grid(r) {
    const far = ridge(r, HORIZON - 10, 40, 220);
    let near = rect(0, HORIZON + 30, W, H);
    const towers = [[140, 300], [560, 260], [980, 230], [1400, 210]];
    for (const [x, h] of towers) near += `M${x - 34} ${HORIZON + 30} L${x - 4} ${HORIZON + 30 - h} h8 L${x + 34} ${HORIZON + 30} h-10 L${x} ${HORIZON - h * 0.3} L${x - 24} ${HORIZON + 30} Z` + rect(x - 50, HORIZON + 30 - h + 20, 100, 6);
    let extra = '';
    for (let i = 0; i < towers.length - 1; i++) {
      const [x1, h1] = towers[i];
      const [x2, h2] = towers[i + 1];
      for (const dx of [-46, 46]) {
        extra += `<path d="M${x1 + dx} ${HORIZON + 50 - h1} Q${(x1 + x2) / 2} ${HORIZON + 140 - (h1 + h2) / 2} ${x2 + dx} ${HORIZON + 50 - h2}" fill="none" stroke="#050505" stroke-width="2" opacity=".7"/>`;
      }
    }
    return { far, near, extra };
  },
  // Quicklight: the fuel towers under the storm belt, and the lightning it carries.
  storm(r, c) {
    const far = ridge(r, HORIZON - 10, 40, 200);
    let near = rect(0, HORIZON + 20, W, H);
    for (const [x, h, w] of [[420, 320, 60], [520, 260, 50], [1180, 360, 70]]) near += rect(x, HORIZON + 20 - h, w, h) + `M${x - 6} ${HORIZON + 20 - h} h${w + 12} l-${w / 2 + 6} -30 Z`;
    let extra = '';
    for (let i = 0; i < 14; i++) extra += `<ellipse cx="${f(r() * W)}" cy="${f(40 + r() * 160)}" rx="${f(180 + r() * 220)}" ry="${f(50 + r() * 50)}" fill="#05070c" opacity="${f(0.25 + r() * 0.25)}"/>`;
    let d = 'M860 160';
    let x = 860;
    for (let y = 160; y < HORIZON - 40; y += 40) { x += r() * 50 - 22; d += ` L${f(x)} ${y}`; }
    extra += `<path d="${d}" fill="none" stroke="${c.glow}" stroke-width="2" opacity=".32"/>`;
    return { far, near, extra };
  },
  // Lodestone: the iron canyon walls and the sorting coil standing between them.
  canyon(r) {
    let near = `M0 ${H} L0 120 L120 140 L210 260 L260 ${HORIZON - 120} L330 ${HORIZON + 40} L0 ${HORIZON + 40} Z`;
    near += `M${W} ${H} L${W} 100 L1470 150 L1390 280 L1330 ${HORIZON - 100} L1250 ${HORIZON + 40} L${W} ${HORIZON + 40} Z`;
    near += rect(0, HORIZON + 40, W, H);
    near += `M690 ${HORIZON + 40} L690 ${HORIZON - 150} A110 110 0 0 1 910 ${HORIZON - 150} L910 ${HORIZON + 40} L880 ${HORIZON + 40} L880 ${HORIZON - 150} A80 80 0 0 0 720 ${HORIZON - 150} L720 ${HORIZON + 40} Z`;
    near += rect(980, HORIZON + 10, 60, 30) + rect(1050, HORIZON + 10, 60, 30) + rect(1015, HORIZON - 20, 60, 30);
    const far = ridge(r, HORIZON - 10, 60, 160, true);
    return { far, near, extra: '' };
  },
  // Thornmere: dead swamp trees and the sealed outpost behind them.
  swamp(r) {
    const far = ridge(r, HORIZON - 14, 40, 200);
    let near = rect(0, HORIZON + 30, W, H) + `M980 ${HORIZON + 30} L990 ${HORIZON - 70} A100 70 0 0 1 1190 ${HORIZON - 70} L1200 ${HORIZON + 30} Z`;
    for (const x of [180, 420, 640, 1380]) {
      const h = 220 + r() * 160;
      near += `M${x - 10} ${HORIZON + 30} L${x - 3} ${HORIZON + 30 - h} h6 L${x + 10} ${HORIZON + 30} Z`;
      for (let b = 0; b < 4; b++) {
        const y = HORIZON + 30 - h * (0.5 + b * 0.12);
        const s = b % 2 ? 1 : -1;
        // One winding for every limb: a mirrored limb wound the other way would cancel against the trunk and leave a hole.
        const pts = [[x - s * 4, y + 2], [x + s * (44 + r() * 50), y - 30 - r() * 40], [0, 0], [x - s * 4, y + 10]];
        pts[2] = [pts[1][0] + s * 3, pts[1][1] + 3];
        if (s < 0) pts.reverse();
        near += 'M' + pts.map(([px, py]) => `${f(px)} ${f(py)}`).join(' L') + ' Z';
      }
    }
    return { far, near, extra: '' };
  },
  // Cinder Halo: the crater rim over the ash sea, and the old reactor running hot.
  reactor(r, c) {
    const far = `M0 ${H} L0 ${HORIZON - 120} Q800 ${HORIZON - 260} 1600 ${HORIZON - 120} L1600 ${H} Z`;
    let near = rect(0, HORIZON + 20, W, H);
    near += `M600 ${HORIZON + 20} L600 ${HORIZON - 60} A140 110 0 0 1 880 ${HORIZON - 60} L880 ${HORIZON + 20} Z`;
    near += `M960 ${HORIZON + 20} L985 ${HORIZON - 300} h50 L1060 ${HORIZON + 20} Z` + rect(420, HORIZON - 40, 140, 60);
    const sky = `<ellipse cx="800" cy="230" rx="330" ry="70" fill="none" stroke="#e8dccb" stroke-width="3" opacity=".14"/>`;
    const mid = `<defs><radialGradient id="rg"><stop offset="0" stop-color="${c.glow}" stop-opacity=".4"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient></defs>`
      + `<ellipse cx="740" cy="${HORIZON - 40}" rx="220" ry="90" fill="url(#rg)"/>`;
    return { far, near, sky, mid };
  },
  // Touchstone: the long assay house with its glazed hall, its chimneys and the boiler stack, under the moor.
  assay(r) {
    const far = `M0 ${H} L0 ${HORIZON - 70} Q260 ${HORIZON - 190} 560 ${HORIZON - 110} T1100 ${HORIZON - 150} T1600 ${HORIZON - 80} L1600 ${H} Z`;
    let near = rect(0, HORIZON + 20, W, H);
    near += rect(420, HORIZON - 70, 640, 100);
    near += `M400 ${HORIZON - 70} L440 ${HORIZON - 104} H1040 L1080 ${HORIZON - 70} Z`;
    near += `M640 ${HORIZON - 104} V${HORIZON - 140} L740 ${HORIZON - 176} L840 ${HORIZON - 140} V${HORIZON - 104} Z`;
    for (let i = 0; i < 4; i++) near += rect(480 + i * 46 + (i > 1 ? 340 : 0), HORIZON - 138 - Math.round(r() * 10), 15, 46);
    near += `M1190 ${HORIZON + 20} L1198 ${HORIZON - 250} h22 L1228 ${HORIZON + 20} Z` + rect(1120, HORIZON - 30, 160, 60);
    return { far, near };
  }
};

/** Pure: the world's backdrop as a standalone SVG string. */
export function backdropSvg(id) {
  const t = WORLD_THEMES[id];
  if (!t) return '';
  const k = t.dimBy;
  const zen = dim(t.sky[0], k);
  const hor = dim(t.sky[1], k);
  const gnd = dim(t.ground, Math.min(0.9, k + 0.2));
  const farC = dim(mix(t.sky[1], t.ground, 0.55), Math.min(0.92, k + 0.25));
  const nearC = dim(t.ground, 0.86);
  const r = rng([...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
  const s = SCENES[t.scene](r, { glow: t.glow || t.accent });
  const rule = s.evenodd ? ' fill-rule="evenodd"' : '';
  // Layers back to front: what is in the sky, the far country, what stands between (a glow from the ground),
  // the near skyline, and what is in front of it.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">`
    + `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${zen}"/><stop offset=".72" stop-color="${hor}"/><stop offset="1" stop-color="${gnd}"/></linearGradient></defs>`
    + `<rect width="${W}" height="${H}" fill="url(#sk)"/>`
    + (s.sky || '')
    + `<path d="${s.far}" fill="${farC}"/>`
    + (s.mid || '')
    + `<path d="${s.near}" fill="${nearC}"${rule}/>`
    + (s.extra || '')
    + '</svg>';
}

const cache = new Map();

/**
 * The inline `style` for a themed container: the tinted plate tokens, the world accent, and the backdrop. Empty for
 * an unknown world, which leaves the plain SCOURED PLATE look.
 */
export function worldThemeStyle(id) {
  if (cache.has(id)) return cache.get(id);
  const c = themeColors(id);
  if (!c) return '';
  const [br, bg, bb] = hex(c.border);
  const p = c.plates;
  const uri = `url("data:image/svg+xml,${encodeURIComponent(backdropSvg(id))}")`;
  const vars = {
    '--plate-000': p['000'], '--plate-100': p['100'], '--plate-200': p['200'], '--plate-300': p['300'],
    '--plate-400': p['400'], '--plate-500': p['500'], '--plate-600': p['600'],
    '--border-durasteel': `rgba(${br}, ${bg}, ${bb}, 0.2)`,
    '--seam-light': `rgba(${br}, ${bg}, ${bb}, 0.14)`,
    '--text-muted': c.muted,
    '--world-accent': c.accent,
    '--world-glass': c.glass,
    '--world-backdrop': uri
  };
  const style = Object.entries(vars).map(([k, v]) => `${k}: ${v}`).join('; ');
  cache.set(id, style);
  return style;
}

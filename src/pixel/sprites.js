/**
 * sprites.js — The pixel game's people and markers, drawn from character grids.
 *
 * Each sprite is a grid of letters; each letter is a colour slot filled from a palette, so one body serves
 * the player and every crew member. Every sprite gets a one-pixel dark outline (it has to read on salt
 * white and on basalt black alike) and is painted once into a small canvas and cached.
 *
 * People are seen from above and a little in front, the usual top-down view: four facings (down, up,
 * side, side mirrored), a standing frame and two walking frames.
 */

/* Slots: H hair, S skin, E eye, C suit, A suit trim, B belt and boots, L legs. '.' is empty. */
const BODY = {
  down: [
    '..HHHH..',
    '.HHHHHH.',
    '.HSSSSH.',
    '.SESSES.',
    '..SSSS..',
    '.CCAACC.',
    'CCCAACCC',
    'SCCCCCCS',
    '.CCCCCC.',
    '.BBBBBB.',
    '.LL..LL.',
    '.BB..BB.'
  ],
  up: [
    '..HHHH..',
    '.HHHHHH.',
    '.HHHHHH.',
    '.HHHHHH.',
    '..SSSS..',
    '.CCCCCC.',
    'CCCCCCCC',
    'SCCAACCS',
    '.CCCCCC.',
    '.BBBBBB.',
    '.LL..LL.',
    '.BB..BB.'
  ],
  side: [
    '..HHHH..',
    '.HHHHHH.',
    '.HHHSSS.',
    '.HHSSES.',
    '..SSSS..',
    '..CCAC..',
    '..CCAC..',
    '..CSCC..',
    '..CCCC..',
    '..BBBB..',
    '..LLLL..',
    '..BBBB..'
  ]
};

/** Leg rows (the last two) for the two walking frames, per facing. */
const STRIDE = {
  down: [['.LL...L.', '.BB...B.'], ['.L...LL.', '.B...BB.']],
  up: [['.LL...L.', '.BB...B.'], ['.L...LL.', '.B...BB.']],
  side: [['.LL..LL.', '.BB..BB.'], ['..LLLL..', '..BBBB..']]
};

const OUTLINE = [14, 12, 14];

const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** Paint a grid with `pal` (slot letter -> '#rrggbb'), outlined, into a canvas. `flip` mirrors it. */
function paintGrid(rows, pal, { flip = false, outline = true } = {}) {
  const gw = rows[0].length, gh = rows.length;
  const pad = outline ? 1 : 0;
  const W = gw + pad * 2, H = gh + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;
  const filled = new Uint8Array(W * H);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const ch = rows[y][flip ? gw - 1 - x : x];
      if (ch === '.' || !pal[ch]) continue;
      const [r, g, b] = hexRgb(pal[ch]);
      const p = ((y + pad) * W + (x + pad));
      d[p * 4] = r; d[p * 4 + 1] = g; d[p * 4 + 2] = b; d[p * 4 + 3] = 255;
      filled[p] = 1;
    }
  }
  if (outline) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = y * W + x;
        if (filled[p]) continue;
        const near = (x > 0 && filled[p - 1]) || (x < W - 1 && filled[p + 1]) || (y > 0 && filled[p - W]) || (y < H - 1 && filled[p + W]);
        if (!near) continue;
        d[p * 4] = OUTLINE[0]; d[p * 4 + 1] = OUTLINE[1]; d[p * 4 + 2] = OUTLINE[2]; d[p * 4 + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/* ------------------------------------------------------------------ people */

/** The player: titanium flight suit, amber trim (the one person on the map who is "you"). */
export const PLAYER_LOOK = { H: '#2b241f', S: '#c99a78', E: '#1a1412', C: '#8d929b', A: '#e59b24', B: '#2a2b30', L: '#55595f' };

const SUITS = ['#6f7457', '#7c5a44', '#58606e', '#8a7550', '#5d6b66', '#73525a', '#6a6f78', '#866243', '#4f5a4a', '#7a6c5c'];
const TRIMS = ['#b8a780', '#c9b79a', '#9da6ae', '#b38a5c', '#a3a58c'];
const SKINS = ['#e2b896', '#c99a78', '#a8774f', '#8a5a3c', '#6b4430', '#d8a888'];
const HAIRS = ['#1d1714', '#3b2a1e', '#6b4a2c', '#8f8a82', '#4a3a2e', '#2c2520', '#a87b4a'];

function hashOf(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** A crew member's colours, fixed by their id so they look the same every visit. */
export function crewLook(id) {
  const h = hashOf(String(id));
  return {
    H: HAIRS[h % HAIRS.length],
    S: SKINS[(h >>> 4) % SKINS.length],
    E: '#1a1412',
    C: SUITS[(h >>> 8) % SUITS.length],
    A: TRIMS[(h >>> 12) % TRIMS.length],
    B: '#25262a',
    L: '#4a4c52'
  };
}

const personCache = new Map();

/**
 * The frame for a person: `look` from PLAYER_LOOK or `crewLook`, `face` 'down' | 'up' | 'left' | 'right',
 * `frame` 0 standing, 1 or 2 walking. 10 × 14 pixels with the outline.
 */
export function personFrame(lookKey, look, face, frame) {
  const k = `${lookKey}|${face}|${frame}`;
  let c = personCache.get(k);
  if (c) return c;
  const base = face === 'left' || face === 'right' ? 'side' : face;
  const rows = BODY[base].slice();
  if (frame > 0) {
    const [a, b] = STRIDE[base][frame - 1];
    rows[10] = a;
    rows[11] = b;
  }
  c = paintGrid(rows, look, { flip: face === 'left' });
  personCache.set(k, c);
  return c;
}

/** The facing that best matches a direction of travel (dx, dz in world metres, +z is down the screen). */
export function faceOf(dx, dz, fallback = 'down') {
  if (Math.abs(dx) < 1e-6 && Math.abs(dz) < 1e-6) return fallback;
  if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? 'right' : 'left';
  return dz > 0 ? 'down' : 'up';
}

/* ------------------------------------------------------------------ markers */

const MARK = {
  /** The next bench: an amber lamp on a post. */
  lamp: [
    '.AA.',
    'AYYA',
    'AYYA',
    '.AA.',
    '.PP.',
    '.PP.'
  ],
  /** A finished bench: a tick. */
  tick: [
    '.....G',
    '....GG',
    'G..GG.',
    'GGGG..',
    '.GG...'
  ],
  /** A sealed bench: a padlock. */
  lock: [
    '.PPP.',
    'P...P',
    'PPPPP',
    'PPKPP',
    'PPPPP'
  ],
  /** A ship station's screen, where [E] works. */
  station: [
    'AAA',
    'AYA',
    'AAA'
  ],
  /** A ship station seen from above and in front: a console with a lit amber screen on a grey stand. */
  terminal: [
    'PPPPPPP',
    'PAAAAAP',
    'PAYYYAP',
    'PAAAAAP',
    'PPPPPPP',
    '.PKKKP.',
    '.PPPPP.'
  ],
  /** The same console with its screen dimmed, the off beat of its blink. */
  terminalDim: [
    'PPPPPPP',
    'PHHHHHP',
    'PHAAAHP',
    'PHHHHHP',
    'PPPPPPP',
    '.PKKKP.',
    '.PPPPP.'
  ],
  /** A lead's item on the ground. */
  item: [
    '.Y.',
    'YWY',
    '.Y.'
  ],
  /** Something a side lead has the player look at, choose or work at. */
  crate: [
    'RRRRRR',
    'RDRRDR',
    'RRRRRR',
    'RDRRDR',
    'RRRRRR'
  ],
  /** The guide chevron at the screen's edge, pointing right (rotated as needed). */
  chevron: [
    'AA...',
    '.AA..',
    '..AA.',
    '.AA..',
    'AA...'
  ]
};

const MARK_PAL = { H: '#b37f19', A: '#e59b24', Y: '#f2c46a', P: '#8c8376', G: '#78a142', K: '#1a1714', W: '#efe6d4', R: '#7a5b3a', D: '#4a3524' };
const markCache = new Map();

export function marker(name) {
  let c = markCache.get(name);
  if (!c) { c = paintGrid(MARK[name], MARK_PAL); markCache.set(name, c); }
  return c;
}

/* ------------------------------------------------------------------ Thornmere's ATV */

/* Slots: T tyre, K tyre's tread, B body, D its shaded side, S seat, M steel, Y lamp, R rack. */
const ATV = {
  down: [
    '..RRRRRRRR..',
    '..RMRMMRMR..',
    'MM..SSSS..MM',
    '.MBBSSSSBBM.',
    'TTBBBSSBBBTT',
    'TKBBBBBBBBKT',
    'TTYYDBBDYYTT',
    'TKYYDMMDYYKT',
    'TT..DMMD..TT',
    'TT........TT'
  ],
  up: [
    'MM...BB...MM',
    '.MBBBBBBBBM.',
    'TTBBSSSSBBTT',
    'TKBBSSSSBBKT',
    'TTBBSSSSBBTT',
    'TKRRRRRRRRKT',
    'TTRMRMMRMRTT',
    'TKDDDDDDDDKT',
    'TT..DMMD..TT',
    'TT........TT'
  ],
  side: [
    '...........MM.',
    '...........M..',
    'RRRR.SSSS.BBB.',
    '.MM.SSSSSBBBBY',
    'BBBBBBBBBBBBBY',
    '.TTTBDDDDBTTT.',
    'TTKTTDMMDTTKTT',
    'TKMKTDDDDTKMKT',
    'TTKTT....TTKTT',
    '.TTT......TTT.'
  ]
};
const ATV_PAL = { T: '#1d1c1e', K: '#35332f', B: '#7a5a3a', D: '#4b3826', S: '#2c2a2b', M: '#8c8f94', Y: '#f2c46a', R: '#5b5e63' };
const atvCache = new Map();
/** The ATV facing 'down' | 'up' | 'left' | 'right'. */
export function atvSprite(face) {
  let c = atvCache.get(face);
  if (!c) { c = paintGrid(ATV[face === 'left' || face === 'right' ? 'side' : face], ATV_PAL, { flip: face === 'left' }); atvCache.set(face, c); }
  return c;
}

/* ------------------------------------------------------------------ the Avalon, seen from above */

const SHIP_ROWS = [
  '.......TT.......',
  '......TGGT......',
  '.....TGGGGT.....',
  '.....THHHHT.....',
  '....THHHHHHT....',
  '....THHHHHHT....',
  '...THHHHHHHHT...',
  '...THHDHHDHHT...',
  '..THHHHHHHHHHT..',
  '.WTHHHHHHHHHHTW.',
  'WWTHHHDHHDHHHTWW',
  'WWTHHHHHHHHHHTWW',
  'WWTHHHHHHHHHHTWW',
  '.WTHHHDHHDHHHTW.',
  '..THHHHHHHHHHT..',
  '..THHHHHHHHHHT..',
  '...THHHHHHHHT...',
  '...TEE.TT.EET...',
  '....EE....EE....'
];
const SHIP_PAL = { T: '#5b5e66', H: '#9a9ea6', G: '#cfd9f2', D: '#3a3c42', W: '#6e7179', E: '#e59b24' };
let shipCanvas = null;

const shipScaled = new Map();

/** The Avalon from above, nose up: 18 × 21 pixels with its outline, or `scale` times that (pixels doubled). */
export function shipSprite(scale = 1) {
  if (!shipCanvas) shipCanvas = paintGrid(SHIP_ROWS, SHIP_PAL);
  if (scale === 1) return shipCanvas;
  let c = shipScaled.get(scale);
  if (!c) {
    c = document.createElement('canvas');
    c.width = shipCanvas.width * scale;
    c.height = shipCanvas.height * scale;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(shipCanvas, 0, 0, c.width, c.height);
    shipScaled.set(scale, c);
  }
  return c;
}

/** The Avalon turned to fly along (dx, dy) on the star map. Cached per eighth of a turn. */
const turned = new Map();
export function shipHeading(dx, dy) {
  const step = Math.round(Math.atan2(dx, -dy) / (Math.PI / 4));
  const k = ((step % 8) + 8) % 8;
  let c = turned.get(k);
  if (c) return c;
  const src = shipSprite();
  const S = Math.ceil(Math.hypot(src.width, src.height));
  c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(S / 2, S / 2);
  ctx.rotate(k * Math.PI / 4);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  turned.set(k, c);
  return c;
}

/** The raw grids, for `verify:pixel` (every row of a sprite the same width). */
export const SPRITE_GRIDS = Object.freeze({ BODY, STRIDE, MARK, ATV, SHIP_ROWS });

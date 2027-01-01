/**
 * story-scenes-kettle-ions.js — the debrief animations of Kettle's optional benches: `q13-colors` (`flame-to-name`), `q14-tests` (`one-at-a-time`),
 * `q15-metals` (`metal-meets`) and `q16-nonmetals` (`electrons-taken`). The last three are particles before and after a change
 * (`story-particles.js`); the first is flames, a sublevel and a graph, all from the figures the bench reads (`reactdata-colors.js`).
 */

import { particleStory } from './story-particles.js';
import { flatBurner } from '../learn/table/kits/flame3d.js';
import { paintGraph } from '../learn/table/kits/graph-draw.js';
import { flameOf, GROUP2 } from '../learn/engine/reactdata-colors.js';
import { C, text, ground, win, ease, lerp, clamp01 } from './story-kit.js';

const U = 9.6, TOS = [0.3, 0.62, 0.95];
const F = { x: v => v * U, y: v => v * U, len: v => v * U, size: a => Math.max(17, a * U * 1.12) };

/** Three flames lighting one by one; ten places filling in the 3d sublevel; two lines crossing down group 2. */
function flameToName(ctx, w, h, t) {
  ground(ctx, w, h);
  const i = Math.max(0, TOS.findIndex(to => t <= to + 1e-6)), at = t > TOS[2] ? 2 : i, from = at ? TOS[at - 1] : 0, p = ease(win(t, from, from + (TOS[at] - from) * 0.8));
  if (at === 0) {
    ['Na', 'K', 'Ba'].forEach((id, k) => { const x = 22 + k * 28, on = p * 3.2 > k + 0.35; flatBurner(ctx, F, { x, y0: 9, y1: 47, color: on ? flameOf(id).ink : null, clock: t * 9 + k }); if (on) text(ctx, flameOf(id).seen, x * U, 490, { size: 25, color: C.text, weight: 700 }); });
    return;
  }
  if (at === 1) {
    const ions = [['$\\ce{Sc^3+}$', 0, null], ['$\\ce{Cu^2+}$', 9, '#1560b4'], ['$\\ce{Cu+}$', 10, null]];
    ions.forEach(([name, d, ink], r) => {
      const y = 110 + r * 135, seen = clamp01(p * 3.4 - r); ctx.globalAlpha = seen;
      text(ctx, name, 130, y, { size: 30, color: C.text, weight: 700 });
      for (let k = 0; k < 5; k++) { const x = 250 + k * 84; ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.strokeRect(x, y - 36, 72, 72); for (const s of [0, 1]) if (k + s * 5 < d) { ctx.strokeStyle = C.amber; ctx.lineWidth = 4; const ax = x + 24 + s * 24, u = s ? -1 : 1; ctx.beginPath(); ctx.moveTo(ax, y + 24 * u); ctx.lineTo(ax, y - 24 * u); ctx.lineTo(ax - 8, y - 12 * u); ctx.stroke(); } }
      ctx.fillStyle = ink || '#1a1916'; ctx.fillRect(740, y - 40, 62, 80); ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.strokeRect(740, y - 40, 62, 80); text(ctx, ink ? 'blue' : 'no color', 872, y, { size: 23, color: ink ? C.text : C.dust, weight: 700 }); ctx.globalAlpha = 1;
    });
    return;
  }
  const L = Math.log10, grow = k => { const end = 1 + p * 3, out = []; for (let x = 1; x <= end + 1e-6; x += 0.05) { const a = Math.min(2, Math.floor(x - 1)), u = x - 1 - a; out.push([x, lerp(L(GROUP2[a][k]), L(GROUP2[a + 1][k]), u)]); } return out.length > 1 ? out : [...out, ...out]; };
  paintGraph(ctx, F, { x: 16, y: 8, w: 68, h: 36, xr: [0.6, 4.4], yr: [-5.4, 1], xTicks: GROUP2.map((m, k) => [k + 1, `$\\ce{${m.id}^2+}$`]), yTicks: [[-5, '$10^{-5}$'], [-3, '$10^{-3}$'], [-1, '$10^{-1}$']], yLabel: 'Dissolved, mol/L', yLabelY: 4, curves: [{ pts: grow('so4'), color: C.amber, lw: 0.5 }, { pts: grow('oh'), color: '#6f8fb0', lw: 0.5 }] });
  text(ctx, 'sulfates', 330, 500, { size: 25, color: C.amber, weight: 700 }); text(ctx, 'hydroxides', 640, 500, { size: 25, color: '#6f8fb0', weight: 700 });
}

export const ION_SCENES = {
  'flame-to-name': flameToName,
  // Silver leaves with chloride; copper with sulfide in acid, zinc staying; zinc with sulfide in base.
  'one-at-a-time': particleStory([
    { before: [['Ag+', 2, 'aq'], ['Ba 2+', 2, 'aq'], ['Cl-', 2, 'aq']], after: [['Ba 2+', 2, 'aq'], ['AgCl', 2, 's']] },
    { before: [['Cu 2+', 2, 'aq'], ['Zn 2+', 2, 'aq'], ['H2S', 2, 'aq']], after: [['Zn 2+', 2, 'aq'], ['H+', 4, 'aq'], ['CuS', 2, 's']] },
    { before: [['Zn 2+', 2, 'aq'], ['H2S', 2, 'aq'], ['OH-', 4, 'aq']], after: [['H2O', 4, 'l'], ['ZnS', 2, 's']] }
  ]),
  // Sodium on water; magnesium in nitrogen; aluminum in base.
  'metal-meets': particleStory([
    { before: [['H2O', 2, 'l'], ['Na', 2, 's']], after: [['H2', 1, 'g'], ['Na+', 2, 'aq'], ['OH-', 2, 'aq']] },
    { before: [['N2', 2, 'g'], ['Mg', 6, 's']], after: [['Mg3N2', 2, 's']] },
    { before: [['OH-', 2, 'aq'], ['H2O', 6, 'l'], ['Al', 2, 's']], after: [['H2', 3, 'g'], ['Al(OH)4-', 2, 'aq']] }
  ]),
  // Chlorine and iodide; copper in dilute nitric acid; bleach and an acid.
  'electrons-taken': particleStory([
    { before: [['Cl2', 2, 'g'], ['I-', 4, 'aq']], after: [['I2', 2, 'aq'], ['Cl-', 4, 'aq']] },
    { before: [['H+', 8, 'aq'], ['NO3-', 2, 'aq'], ['Cu', 3, 's']], after: [['NO', 2, 'g'], ['Cu 2+', 3, 'aq'], ['H2O', 4, 'l']] },
    { before: [['ClO-', 2, 'aq'], ['Cl-', 2, 'aq'], ['H+', 4, 'aq']], after: [['Cl2', 2, 'g'], ['H2O', 2, 'l']] }
  ])
};

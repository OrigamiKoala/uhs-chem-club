/**
 * kits/vessel-dress.js — How a kit stands the 3D reaction kit's glassware (`engine/vessel3d.js`) on one of its instruments at `3D On`.
 *
 * A kit writes one pure function, `vessels(f, state)`, that says what glass stands on the fixture and what is in it, read from the
 * kit's own planner (the same reading the flat picture prints). This file turns it into a fixture dress (`dress3d`):
 *
 *   vessels(f, state) -> [{
 *     key,                 a name for this glass on the fixture (the same glass keeps its particles from one sync to the next)
 *     x, y,                the glass's centre, table units from the fixture's top-left corner
 *     w, d, h,             its width, depth and height in table units (d defaults to w)
 *     shape,               'beaker' | 'flask' | 'round' | 'tube' | 'jar' | 'tank'
 *     contents, before, play, sig, liquid, sealed, solvent   as `vessel3d.js` `set` reads them
 *   }]
 *
 * Glasses on one fixture share one scale (`unit`, metres per ångström), so the same molecule is the same size in each of them.
 * On the dress's first build nothing is played (a reaction already run shows its end); a reaction is played when a sync gives a glass a
 * new `sig` with `play`. The flat atoms under the glass are stripped at `3D On` by the kit's claim (`solid-claims.js`, `build: false`).
 */

import { createVessel } from '../../engine/vessel3d.js';
import { molecule } from '../../engine/molecules3d.js';
import { particlesOf } from '../../engine/vessel3d.js';

/** The scale every glass on a fixture can share: the smallest that fits the largest molecule into the smallest glass. */
function sharedUnit(list, s) {
  let u = Infinity;
  for (const sp of list) {
    const inner = Math.min(sp.w, sp.d ?? sp.w, sp.h) * s;
    let maxR = 1;
    for (const e of [...(sp.contents || []), ...(sp.before || [])]) for (const p of particlesOf({ ...e, n: 1 })) maxR = Math.max(maxR, molecule(p.key).radius);
    u = Math.min(u, inner * 0.05, (0.3 * inner) / (2 * maxR));
  }
  return Number.isFinite(u) ? u : null;
}

export function vesselDress(vessels) {
  return function dress3d(f, state, c) {
    const { THREE, scale: s, toPlate, own, box, ground, mats } = c;
    const group = new THREE.Group();
    group.name = 'vessels-3d';
    const live = new Map();

    const apply = (fx, stt, still) => {
      const list = (vessels(fx, stt) || []).filter(Boolean);
      const unit = sharedUnit(list, s);
      const seen = new Set();
      for (const sp of list) {
        const w = sp.w * s; const d = (sp.d ?? sp.w) * s; const h = sp.h * s;
        const geom = [sp.shape || 'beaker', w.toFixed(5), d.toFixed(5), h.toFixed(5)].join('|');
        let rec = live.get(sp.key);
        if (!rec || rec.geom !== geom) {
          if (rec) group.remove(rec.v.group);
          rec = { geom, v: createVessel(THREE, { own, mats, shape: sp.shape || 'beaker', w, d, h, unit: sp.unit ?? unit }) };
          live.set(sp.key, rec);
          group.add(rec.v.group);
        }
        const at = toPlate({ x: box.x0 + sp.x, y: box.y0 + sp.y });
        rec.v.group.position.set(at.x, ground + 0.001, at.z);
        rec.v.group.visible = true;
        rec.v.set({ ...sp, ...(unit != null && sp.unit == null ? { unit } : {}) }, still);
        seen.add(sp.key);
      }
      for (const [k, rec] of live) if (!seen.has(k)) rec.v.group.visible = false;
    };

    apply(f, state, true);
    group.userData.sync = (fx, stt) => apply(fx, stt, false);
    group.userData.tick = (dt, still) => { for (const rec of live.values()) if (rec.v.group.visible) rec.v.tick(dt, still); };
    group.userData.vessels = live;
    // What is drawn, for checks: every ball (atom) in every glass that is shown.
    Object.defineProperty(group.userData, 'counts', {
      enumerable: true,
      get: () => { let atoms = 0; for (const rec of live.values()) if (rec.v.group.visible) atoms += rec.v.drawn.balls; return { atoms }; }
    });
    return group;
  };
}

/**
 * kits/ph-3d.js — the particles of Verdigris's windows as solid spheres at `3D On`.
 *
 * The flat painter of each instrument already says where every particle is at clock time t (`ball(ctx, x, y, r, ink)` in `ph-flask.js`), and its
 * counts come from the planner. This dress runs that same painter against a recording canvas (the `__ball` hook), at a scale that makes pixels and
 * table units the same, and stands every recorded sphere up as an instance of one InstancedMesh. So the 3D and the flat picture are one fact, and
 * a painter that learns a new motion is seen in both. At `3D On` the plate leaves the spheres to this dress (`__skip`, set by the kit when the
 * handler names `bodies3d`). The spheres hover a little over the plate and bob with the wobble; gravity is not the point, clarity is.
 */

import { inkLuma, ionText } from './ph-flask.js';
import { TEXT_ANISO, sharpCanvas } from '../../engine/text-res.js';

const S = 8;            // pixels per table unit in the recording frame
const CAP = 1800;       // the most spheres one fixture shows (a 200-unit window with 3 parts, plus a 1000-dot sample)

function recorder(rec) {
  const own = {};
  const nop = () => undefined;
  return new Proxy(own, {
    get(t, k) {
      if (k === '__ball') return (x, y, r, ink, label = '') => { if (rec.length < CAP) rec.push([x, y, r, ink, label]); };
      if (k === 'measureText') return s => ({ width: String(s).length * 6 });
      return k in t ? t[k] : nop;
    },
    set(t, k, v) { t[k] = v; return true; }
  });
}

/** Every sphere a flat painter draws at `clock`: [x, y, r, ink] in pixels of a frame that is `S` pixels to the table unit (the 3D dress divides by S). */
export function recordBalls(paint, f, state, box, clock, key = '3d') {
  const rec = [];
  const b = { sc: S, X: u => u * S, Y: u => u * S, lay: { box }, bodies: false, clock, sk: key, x0: box.x0 * S, y0: box.y0 * S, x1: box.x1 * S, y1: box.y1 * S };
  try { paint(recorder(rec), f, state, b); } catch { /* a painter that wants a real canvas draws nothing here */ }
  return rec;
}
export const FRAME_SCALE = S;

/** The group of spheres for one fixture whose handler paints through `ball`. `paint` is the handler's flat painter. */
export function bodiesDress(f, state, c, paint, keep = null) {
  const { THREE, scale: s, toPlate, box } = c;
  const group = new THREE.Group();
  group.name = 'ph-bodies';
  // A window of a few big atoms gets rounder spheres than one of hundreds of dots.
  const geo = new THREE.SphereGeometry(1, 10, 7);
  const round = new THREE.SphereGeometry(1, 28, 18);
  // A clean white matte-ish material so instance colours read brightly and stay identical across stage 1 and later stages
  // (never inheriting labSteel's worldCover flag or being double-darkened by world bake + cover inside covered rooms).
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.12, roughness: 0.42 });
  mat.userData.noBake = true;
  mat.userData.noWorldCover = true;
  if (c.own) c.own(mat);
  const mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.count = 0;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
  group.add(mesh);

  // On-atom element/ion text sprites (transparent background, crisp contrast outline).
  const labelGroup = new THREE.Group();
  labelGroup.name = 'ph-atom-labels';
  group.add(labelGroup);
  const labelMats = new Map();
  const labelPool = [];
  const matForLabel = (label, ink) => {
    const txt = ionText(label);
    const bright = inkLuma(ink) > 0.58;
    const key = `${txt}|${bright ? 'd' : 'l'}`;
    if (labelMats.has(key)) return labelMats.get(key);
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    const x = sharpCanvas(cv, 128, 128);
    if (!x) return null;
    x.clearRect(0, 0, 128, 128);
    const fs = txt.length >= 4 ? 42 : txt.length === 3 ? 52 : txt.length === 2 ? 64 : 76;
    x.font = `700 ${fs}px Quantico, "JetBrains Mono", monospace`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(6, fs * 0.16);
    x.strokeStyle = bright ? 'rgba(255,255,255,0.55)' : 'rgba(12,10,8,0.85)';
    x.strokeText(txt, 64, 66, 118);
    x.fillStyle = bright ? '#17140f' : '#f7f3ea';
    x.fillText(txt, 64, 66, 118);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = TEXT_ANISO;
    tex.colorSpace = THREE.SRGBColorSpace;
    const sm = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    if (c.own) { c.own(tex); c.own(sm); }
    labelMats.set(key, sm);
    return sm;
  };

  const st = { f, state, clock: 0 };
  const col = new THREE.Color(); const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const v = new THREE.Vector3(); const sc = new THREE.Vector3();
  const cache = new Map();
  const inkOf = ink => { let c0 = cache.get(ink); if (!c0) { c0 = new THREE.Color(ink); cache.set(ink, c0); } return c0; };

  const render = () => {
    // `keep([x, y])`: only the spheres outside the glass of the 3D reaction kit are this dress's (`vessel-drive.js`).
    const all = recordBalls(paint, st.f, st.state, box, st.clock);
    const rec = keep ? all.filter(([x, y, r, ink]) => keep({ x: x / S, y: y / S, r: r / S, color: ink })) : all;
    const n = Math.min(rec.length, CAP);
    let li = 0;
    for (let i = 0; i < n; i++) {
      const [px, py, pr, ink, label] = rec[i];
      const tx = px / S; const ty = py / S; const r = Math.max(0.12, pr / S) * s;
      const pl = toPlate({ x: tx, y: ty });
      const bob = Math.sin(st.clock * 1.6 + i * 1.7) * 0.0025;
      const cy = c.ground + 0.014 + r + bob;
      v.set(pl.x, cy, pl.z);
      sc.set(r, r, r);
      m4.compose(v, q, sc);
      mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, col.copy(inkOf(ink)));
      if (label) {
        const sm = matForLabel(label, ink);
        if (sm) {
          let sp = labelPool[li];
          if (!sp) {
            sp = new THREE.Sprite(sm);
            sp.renderOrder = 10;
            labelPool[li] = sp;
            labelGroup.add(sp);
          } else if (sp.material !== sm) {
            sp.material = sm;
          }
          const spSize = Math.max(0.014, r * 1.85);
          sp.scale.set(spSize, spSize, 1);
          sp.position.set(pl.x, cy + r * 0.15, pl.z);
          sp.visible = true;
          li++;
        }
      }
    }
    for (let k = li; k < labelPool.length; k++) labelPool[k].visible = false;
    mesh.count = n;
    mesh.geometry = n <= 160 ? round : geo;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  render();
  group.userData.sync = (fx, stt) => { st.f = fx; st.state = stt; render(); };
  group.userData.tick = (dt, still) => { if (still) return; st.clock += dt; render(); };
  return group;
}

/**
 * engine/vessel3d.js — The 3D reaction kit: a piece of glassware on the bench with ball-and-stick molecules inside it, at `3D On`.
 *
 * WHAT IT SHOWS. Each species a bench puts in the glass is drawn as its real molecule (`molecules3d.js`), and moves the way its phase
 * moves:
 *   s   packed tight in a crystal block on the floor of the glass, each particle shaking about its place;
 *       an ionic solid is a lattice of its ions, a metal a lattice of its atoms;
 *   l   inside a body of liquid that fills the glass to a level, molecules close together that drift and turn slowly;
 *   aq  dissolved: the solute spread through the water (an ionic solute as its separate ions), with water molecules among it;
 *   g   far apart, flying in straight lines and bouncing off the glass; in an open glass a gas marked `escape` rises out and is gone.
 * A REACTION is played, not cut to: given what the glass held before and what it holds after, particles that are in both stay (a
 * spectator ion stays where it was; a dissolved ion that ends up in a solid travels to its place in the lattice); particles that are used
 * up gather in small groups and meet. Where they meet their bonds break: each used particle comes apart into its atoms, and every atom
 * flies to its own place in a product particle, matched element by element (`regroupLinks`), so the products are visibly built from the
 * reactants' own atoms. A product stands complete once its atoms have arrived, then takes its own phase's motion. The drawn counts are
 * a few particles rounded from the bench's amounts, so they need not conserve atoms: an atom with no place fades where it stood, and a
 * product with a place no atom fills grows in, as every product did before atoms were regrouped.
 *
 * WHAT IT DOES NOT DO. Nothing here decides a figure. What is in the glass, in what phase and how many, is the bench's planner's answer,
 * passed in by the kit (`table/kits/vessel-dress.js`). Nothing is graded from it, and `3D Off` keeps the flat picture.
 *
 * POURING. A set-up may say what is poured in and from what (`pours`, read with `engine/pour-timeline.js`): the glass then starts with
 * only what was in it already, and each poured particle falls in from the mouth while its container is tipped over the glass (the
 * container itself is moved by the kit, `table/kits/pour-show.js`, on the same clock). A pour of liquid raises the level as it goes.
 *
 * Usage: `const v = createVessel(THREE, { own, shape, w, d, h, unit })`; `v.set(spec)` whenever the table changes; `v.tick(dt, still)` each
 * frame (`still` for reduced motion: the glass shows the end state, nothing moves). Sizes are metres; `unit` is metres per ångström.
 * `real: true` stands heavy laboratory glass there: a wall with a polished rim, edges that catch the light, a meniscus (`lab-glass.js`).
 */

import { molecule, ionsOf, isMetal, speciesKey, splitCharge } from './molecules3d.js';
import { pourTimeline } from './pour-timeline.js';
import { regroupLinks } from './regroup.js';
import { TEXT_ANISO, sharpCanvas } from './text-res.js';
import { glassMaterial, liquidMaterial, gasMaterial, wallProfile, tankGeometry, volumeMarks } from './lab-glass.js';

export { regroupLinks };

const TAU = Math.PI * 2;
// Slow enough to follow by eye: pouring stays brisk (pour-timeline.js), while the reaction itself unfolds clearly.
const POUR_DUR = 0.7;    // seconds a poured sample takes to drop into the flask (a glass with no containers to pour from)
const FALL = 0.45;       // seconds one particle takes to fall from a container's mouth to its place in the glass
const MEET = 2.4;        // seconds reactants swim and meet before transforming/precipitating
const GROW = 0.9;        // seconds a product takes to appear
const FLY = 1.3;         // seconds the freed atoms take to fly from the broken reactants to their places in the products
const SETTLE = 1.5;      // seconds a particle takes to reach its place in a solid
const FADE = 0.75;       // seconds a used-up particle takes to fade
const ESCAPE_DUR = 3.8;  // seconds a finite gas-evolution cloud rises and finishes
const WATER_TINT = '#6f8fb0';
const GLASS = 0xd6dcdf;

const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻' };

/** Format a species key like `Pb 2+`, `NO3-`, `SO4 2-`, `H2O` into readable chemistry notation (`Pb²⁺`, `NO₃⁻`, `SO₄²⁻`, `H₂O`). */
function prettySpecies(key) {
  const s = String(key || '').trim();
  if (!s) return '';
  const m = /^(.*?)\s*(\d*)([+-])$/.exec(s);
  if (m) {
    const base = m[1].replace(/(\d+)/g, d => d.split('').map(c => SUB[c] || c).join(''));
    const mag = m[2] && m[2] !== '1' ? m[2].split('').map(c => SUP[c] || c).join('') : '';
    return `${base}${mag}${SUP[m[3]]}`;
  }
  return s.replace(/(\d+)/g, d => d.split('').map(c => SUB[c] || c).join(''));
}

/* ------------------------------------------------------------------ small helpers */

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hashText = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** The particles a content entry stands for: an ionic formula in any phase but gas is its ions; otherwise its molecules. */
export function particlesOf(entry) {
  const n = Math.max(0, Math.round(entry.n ?? 1));
  const phase = entry.phase || 's';
  const ions = phase === 'g' ? null : ionsOf(entry.f);
  if (ions) {
    const out = [];
    for (let k = 0; k < n; k++) for (const ion of ions) for (let j = 0; j < ion.n; j++) out.push({ key: ion.f, phase, entry, unitIndex: k });
    return out;
  }
  return Array.from({ length: n }, (_, k) => ({ key: speciesKey(entry.f), phase, entry, unitIndex: k }));
}

/* ------------------------------------------------------------------ shapes of glass */

/**
 * A glass shape's outer profile `[r, y]` from the bottom centre up (metres), its neck radius and the height of its mouth.
 * `tank` is a box and has no profile.
 */
function profileOf(shape, w, d, h) {
  const R = Math.min(w, d) / 2;
  const pts = [];
  if (shape === 'flask') {
    const neck = R * 0.3; const top = h; const shoulder = h * 0.64;
    pts.push([0, 0], [R * 0.93, 0], [R, h * 0.05], [neck * 1.05, shoulder], [neck, shoulder + h * 0.05], [neck, top]);
    return { pts, R, neck, top };
  }
  if (shape === 'round') {
    const Rb = Math.min(R, h * 0.36); const neck = Rb * 0.34;
    for (let k = 0; k <= 14; k++) {
      const a = -Math.PI / 2 + (k / 14) * (Math.PI / 2 + Math.asin(Math.min(0.98, Math.sqrt(1 - (neck / Rb) ** 2))));
      const x = Rb * Math.cos(a); const y = Rb + Rb * Math.sin(a);
      pts.push([a > 0 ? Math.max(neck, x) : Math.max(0, x), y]);
      if (a > 0 && x <= neck) break; // the ball has closed in to the neck (at its foot it starts from nothing)
    }
    pts.push([neck, h]);
    return { pts, R: Rb, neck, top: h };
  }
  if (shape === 'tube') {
    for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + (k / 6) * (Math.PI / 2); pts.push([R * Math.cos(a), R + R * Math.sin(a)]); }
    pts.push([R, h]);
    return { pts, R, neck: R, top: h };
  }
  // beaker and jar: straight walls
  pts.push([0, 0], [R * 0.95, 0], [R, h * 0.03], [R, h]);
  return { pts, R, neck: R, top: h };
}

/** The outer radius of a profile at height y. */
function radiusAt(pts, y) {
  if (y <= pts[0][1]) return pts[0][0];
  for (let k = 1; k < pts.length; k++) {
    const [r0, y0] = pts[k - 1]; const [r1, y1] = pts[k];
    if (y <= y1) return y1 === y0 ? Math.max(r0, r1) : r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
  }
  return pts[pts.length - 1][0];
}

/* ------------------------------------------------------------------ the vessel */

export function createVessel(THREE, { own = m => m, mats = {}, shape = 'beaker', w, d, h, unit = null, wall = 0.0025, glass: showGlass = true, real = false } = {}) {
  const group = new THREE.Group();
  group.name = `vessel-${shape}`;
  const box = shape === 'tank';
  const prof = box ? null : profileOf(shape, w, d, h);
  const hw = w / 2 - wall; const hd = d / 2 - wall;
  const floor = wall * 1.2;
  const top = h;
  const bodyTop = shape === 'round' ? prof.R * 1.9 : shape === 'flask' ? h * 0.6 : Infinity;
  /** The room inside at height y: radius (round glass) or half extents (a tank). */
  const inner = y => (box ? null : Math.max(0, radiusAt(prof.pts, y) - wall));
  const innerMin = box ? Math.min(2 * hw, 2 * hd, h) : Math.min(2 * prof.R, h);
  // Where a solid block starts: the lowest height with room for most of the floor.
  let solidFloor = floor;
  if (!box) {
    const want = prof.R * 0.62;
    for (let y = floor; y < h * 0.5; y += h / 200) { if (inner(y) >= want) { solidFloor = y; break; } }
  }

  /* --- glass --- */
  const glassMat = own(new THREE.MeshStandardMaterial({ color: GLASS, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  const rimMat = own(new THREE.MeshStandardMaterial({ color: 0xe4e8ea, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false }));
  // `glass: false`: the bench already stands its own container here (Ember Reach's lagged cup); only the particles are this vessel's.
  if (!showGlass) { /* no glass */ } else if (real) {
    const mat = glassMaterial(THREE, own);
    const geos = box ? tankGeometry(THREE, w, d, h, wall) : [new THREE.LatheGeometry(wallProfile(prof.pts, wall, floor).map(([r, y]) => new THREE.Vector2(r, y)), 64)];
    for (const g of geos) { const m = new THREE.Mesh(own(g), mat); m.renderOrder = 3; group.add(m); }
    if (shape === 'beaker' || shape === 'flask') group.add(...volumeMarks(THREE, own, y => radiusAt(prof.pts, y), shape === 'flask' ? h * 0.62 : h, wall));
  } else if (box) {
    const glass = new THREE.Mesh(own(new THREE.BoxGeometry(w, h, d)), glassMat);
    glass.position.y = h / 2; glass.renderOrder = 3;
    const edges = new THREE.LineSegments(own(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d))), own(new THREE.LineBasicMaterial({ color: 0xb8c0c4, transparent: true, opacity: 0.55 })));
    edges.position.y = h / 2;
    group.add(glass, edges);
  } else {
    const pts = prof.pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y));
    const glass = new THREE.Mesh(own(new THREE.LatheGeometry(pts, 40)), glassMat);
    glass.renderOrder = 3;
    const lip = new THREE.Mesh(own(new THREE.TorusGeometry(prof.neck, Math.max(0.0012, wall * 0.7), 6, 40)), rimMat);
    lip.rotation.x = Math.PI / 2; lip.position.y = prof.top; lip.renderOrder = 3;
    const base = new THREE.Mesh(own(new THREE.TorusGeometry(Math.max(0.002, radiusAt(prof.pts, h * 0.03) * 0.96), Math.max(0.001, wall * 0.6), 6, 40)), rimMat);
    base.rotation.x = Math.PI / 2; base.position.y = Math.min(h * 0.03, 0.003); base.renderOrder = 3;
    group.add(glass, lip);
    if (shape === 'beaker' || shape === 'jar') group.add(base);
  }

  /* --- lid or stopper --- */
  const lidMat = mats.labSteel || own(new THREE.MeshStandardMaterial({ color: 0x5a5d60, roughness: 0.45, metalness: 0.6 }));
  const stopMat = mats.rubber || own(new THREE.MeshStandardMaterial({ color: 0x3a302a, roughness: 0.85, metalness: 0 }));
  let lid;
  if (box) {
    lid = new THREE.Mesh(own(new THREE.BoxGeometry(w * 1.02, Math.max(0.003, h * 0.03), d * 1.02)), real ? glassMaterial(THREE, own) : glassMat);
    lid.position.y = h + Math.max(0.003, h * 0.03) / 2;
  } else if (shape === 'beaker' || shape === 'jar') {
    const th = Math.max(0.004, h * 0.05);
    lid = new THREE.Mesh(own(new THREE.CylinderGeometry(prof.neck * 1.06, prof.neck * 1.06, th, real ? 56 : 32)), real ? glassMaterial(THREE, own) : lidMat);
    lid.position.y = h + th / 2;
  } else {
    const th = Math.max(0.008, h * 0.1);
    lid = new THREE.Mesh(own(new THREE.CylinderGeometry(prof.neck * 1.12, prof.neck * 0.88, th, real ? 40 : 20)), real ? glassMaterial(THREE, own) : stopMat);
    lid.position.y = h + th * 0.25;
  }
  lid.visible = false;
  group.add(lid);
  const lidHome = lid.position.clone();
  // Where the poured contents leave their container: above the middle of the mouth (a gas jar stands mouth to mouth on the glass).
  const clear = Math.max(0.008, h * 0.16);
  const mouthY = kind => top + (kind === 'gas' ? 0.002 : clear);
  // A piston: a steel plate across the inside that a gas is held under (a share of the inside height).
  const piston = new THREE.Mesh(own(box ? new THREE.BoxGeometry(2 * hw * 0.99, Math.max(0.003, h * 0.025), 2 * hd * 0.99) : new THREE.CylinderGeometry(prof.neck * 0.97, prof.neck * 0.97, Math.max(0.003, h * 0.025), real ? 48 : 28)), real ? glassMaterial(THREE, own) : lidMat);
  // A real one is a clear plate, so the gas under it is seen, with a rubber ring round its edge.
  if (real && !box) { const seal = new THREE.Mesh(own(new THREE.TorusGeometry(prof.neck * 0.955, Math.max(0.0012, h * 0.011), 10, 56).rotateX(Math.PI / 2)), stopMat); piston.add(seal); piston.renderOrder = 3; }
  const rod = new THREE.Mesh(own(new THREE.CylinderGeometry(Math.max(0.002, innerMin * 0.03), Math.max(0.002, innerMin * 0.03), 1, 10)), lidMat);
  piston.visible = false; rod.visible = false;
  group.add(piston, rod);
  const setPiston = (k, held = false) => {
    const on = k != null && k < 0.999;
    piston.visible = on; rod.visible = on && !held;
    if (!on) return;
    const y = floor + clamp(k, 0.05, 1) * (top - floor);
    piston.position.y = y;
    const len = Math.max(0.002, top + h * 0.15 - y);
    rod.scale.set(1, len, 1); rod.position.y = y + len / 2;
  };
  // A ground-glass plunger (a gas syringe's) in place of the plate it was made with, so the gas under it is seen from above.
  const ownPlate = piston.material, ownOrder = piston.renderOrder; let clearPlate = null, plunged = false;
  const setPlunger = on => { if (on === plunged) return; plunged = on; if (on && !clearPlate) clearPlate = glassMaterial(THREE, own); piston.material = on ? clearPlate : ownPlate; piston.castShadow = !on; piston.renderOrder = on ? 3 : ownOrder; };
  // Slotted brass weights laid on the piston round its rod: they ride on it.
  const weights = new THREE.Group(); let weighed = 0; piston.add(weights);
  const setWeights = n => {
    if (n === weighed) return; weighed = n; weights.clear(); if (!n) return;
    const R = prof.neck * 0.46, slot = Math.max(0.003, innerMin * 0.045), tall = h * 0.055, lip = tall * 0.12, a = Math.asin(slot / R);
    const face = new THREE.Shape(); face.absarc(0, 0, R, a, Math.PI * 2 - a, false); face.lineTo(0, -slot); face.absarc(0, 0, slot, -Math.PI / 2, Math.PI / 2, true); face.lineTo(R * Math.cos(a), slot);
    const geo = own(new THREE.ExtrudeGeometry(face, { depth: tall - 2 * lip, bevelEnabled: true, bevelThickness: lip, bevelSize: lip, bevelOffset: -lip, bevelSegments: 3, curveSegments: 40 }));
    const brass = own(new THREE.MeshStandardMaterial({ color: 0xb08a48, roughness: 0.36, metalness: 0.85 }));
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, brass); m.rotation.set(-Math.PI / 2, 0, i * 2.3 + 0.5); m.position.y = Math.max(0.003, h * 0.025) / 2 + lip + i * tall; m.castShadow = m.receiveShadow = true; weights.add(m); }
  };

  /* --- liquid --- */
  const liquidMat = real ? liquidMaterial(THREE, own, { tint: WATER_TINT, opacity: 0.26 }) : own(new THREE.MeshStandardMaterial({ color: WATER_TINT, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }));
  const liquid = new THREE.Mesh(new THREE.BufferGeometry(), liquidMat);
  liquid.renderOrder = 2; liquid.visible = false;
  const surfaceMat = real ? liquidMaterial(THREE, own, { tint: WATER_TINT, opacity: 0.34 }) : own(new THREE.MeshStandardMaterial({ color: WATER_TINT, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }));
  const surface = new THREE.Mesh(new THREE.BufferGeometry(), surfaceMat);
  surface.renderOrder = 2; surface.visible = false;
  group.add(liquid, surface);
  let liquidLevelSig = '';
  let liquidLookSig = '';
  // `deep`: a strongly coloured solution (copper(II) with ammonia, pink indicator): denser, and lit faintly by its own colour so warm lamps do not wash it out.
  // Plain water and pale solutions stay clear so molecules inside read clearly.
  let liquidDeep = false;
  const setLiquid = (levelY, tint, cloudy) => {
    const levelSig = levelY.toFixed(4);
    const lookSig = `${tint}|${cloudy}|${liquidDeep}`;
    if (levelSig === liquidLevelSig && lookSig === liquidLookSig) return;
    const on = levelY > floor + 0.001;
    liquid.visible = on; surface.visible = on;
    liquidLookSig = lookSig;
    if (!on) { liquidLevelSig = levelSig; return; }
    liquidMat.color.set(tint); surfaceMat.color.set(tint);
    liquidMat.opacity = cloudy ? 0.55 : liquidDeep ? 0.62 : 0.2;
    surfaceMat.opacity = cloudy ? 0.62 : liquidDeep ? 0.7 : 0.26;
    liquidMat.emissive.set(liquidDeep ? tint : 0x000000); liquidMat.emissiveIntensity = liquidDeep ? 0.32 : 0;
    surfaceMat.emissive.set(liquidDeep ? tint : 0x000000); surfaceMat.emissiveIntensity = liquidDeep ? 0.32 : 0;
    if (levelSig === liquidLevelSig) return;
    liquidLevelSig = levelSig;
    liquid.geometry.dispose(); surface.geometry.dispose();
    if (box) {
      liquid.geometry = new THREE.BoxGeometry(2 * hw * 0.995, levelY - floor, 2 * hd * 0.995);
      liquid.geometry.translate(0, floor + (levelY - floor) / 2, 0);
      surface.geometry = new THREE.PlaneGeometry(2 * hw * 0.995, 2 * hd * 0.995);
      surface.geometry.rotateX(-Math.PI / 2); surface.geometry.translate(0, levelY, 0);
    } else {
      const lp = [];
      for (const [r, y] of prof.pts) { if (y >= levelY) break; lp.push(new THREE.Vector2(Math.max(0.0001, r - wall), Math.max(floor, y))); }
      lp.push(new THREE.Vector2(Math.max(0.0001, inner(levelY)), levelY));
      liquid.geometry = new THREE.LatheGeometry(lp, 40);
      if (real) {
        // The surface climbs the glass in the last few millimetres.
        const R = Math.max(0.0001, inner(levelY)); const up = Math.min(wall * 1.1, R * 0.08); const run = Math.min(R * 0.22, up * 3);
        surface.geometry = new THREE.LatheGeometry([[0.0001, 0], [R - run, 0], [R - run * 0.6, up * 0.12], [R - run * 0.3, up * 0.38], [R - run * 0.1, up * 0.75], [R, up]].map(([r, y]) => new THREE.Vector2(r, levelY + y)), 48);
      } else {
        surface.geometry = new THREE.CircleGeometry(Math.max(0.0001, inner(levelY)), 40);
        surface.geometry.rotateX(-Math.PI / 2); surface.geometry.translate(0, levelY, 0);
      }
    }
  };

  /* --- a colored gas over the liquid (`haze`): chlorine, bromine, nitrogen dioxide. Its color is what the eye sees; its molecules fly in it. --- */
  let hazeMesh = null; let hazeSig = '';
  const setHaze = (look, from) => {
    const on = Boolean(look) && !box;
    if (!on) { if (hazeMesh) hazeMesh.visible = false; return; }
    const to = Math.min(top * (look.to ?? 0.98), real && st.sealed ? Math.min(top, bodyTop) : top); const sig = `${from.toFixed(4)}|${to.toFixed(4)}`;
    if (!hazeMesh) { hazeMesh = new THREE.Mesh(new THREE.BufferGeometry(), gasMaterial(THREE, own, { tint: look.tint, opacity: look.k ?? 0.4 })); hazeMesh.renderOrder = 2; group.add(hazeMesh); }
    hazeMesh.visible = true; hazeMesh.material.color.set(look.tint); hazeMesh.material.opacity = look.k ?? 0.4; hazeMesh.material.emissive.set(look.tint); hazeMesh.material.emissiveIntensity = 0.22;
    if (sig === hazeSig) return;
    hazeSig = sig; hazeMesh.geometry.dispose();
    const lp = []; for (let i = 0; i <= 18; i++) { const y = from + (to - from) * (i / 18); lp.push(new THREE.Vector2(Math.max(0.0001, inner(y) * 0.985), y)); }
    hazeMesh.geometry = new THREE.LatheGeometry(lp, 40);
  };

  /* --- balls and sticks --- */
  const ballGeo = own(new THREE.SphereGeometry(1, 16, 12));
  const stickGeo = own(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true));
  const ballMat = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.08 }));
  ballMat.userData.noBake = true;
  ballMat.userData.noWorldCover = true;
  const stickMat = own(new THREE.MeshStandardMaterial({ color: 0xa49c8c, roughness: 0.5, metalness: 0.15 }));
  let balls = null; let sticks = null;
  // Rings round marked particles (a tracer): amber, lying level round the particle.
  const ringMat = own(new THREE.MeshStandardMaterial({ color: 0xe59b24, roughness: 0.4, metalness: 0.2, emissive: 0x3a2206, emissiveIntensity: 0.6 }));
  const rings = new THREE.InstancedMesh(own(new THREE.TorusGeometry(1, 0.09, 6, 24)), ringMat, 32);
  rings.frustumCulled = false; rings.count = 0;
  group.add(rings);
  const flatQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

  /* --- 3D crates (for mole-level displays, so moles never look like atoms) --- */
  const crateGeo = own(new THREE.BoxGeometry(1, 0.78, 0.86));
  const crateMat = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0.12 }));
  let crates = null;
  const ensureCrates = nc => {
    if (!crates || crates.instanceMatrix.count < nc) {
      if (crates) group.remove(crates);
      crates = new THREE.InstancedMesh(crateGeo, crateMat, Math.max(16, Math.ceil(nc * 1.4)));
      crates.frustumCulled = false; crates.castShadow = true; crates.count = 0;
      crates.setColorAt(0, new THREE.Color(0xc8a46e));
      group.add(crates);
    }
  };

  /* --- pouring stream (brief animated drop when a sample is dumped in) --- */
  const streamMat = own(new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.65, depthWrite: false }));
  const streamMesh = new THREE.Mesh(own(new THREE.CylinderGeometry(Math.max(0.002, innerMin * 0.05), Math.max(0.003, innerMin * 0.08), 1, 12)), streamMat);
  streamMesh.visible = false;
  streamMesh.renderOrder = 4;
  group.add(streamMesh);
  // A powder falls as grains, not as a rod: small pieces dropping from the container's mouth in a narrow stream.
  const GRAINS = 48;
  const grainMat = own(new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.85, metalness: 0.02 }));
  const grains = new THREE.InstancedMesh(own(new THREE.IcosahedronGeometry(1, 0)), grainMat, GRAINS);
  grains.frustumCulled = false; grains.count = 0; grains.renderOrder = 4;
  group.add(grains);
  const grainSeed = Array.from({ length: GRAINS }, (_, i) => { const r = rng(9001 + i); return [r(), r(), r(), r()]; });

  /* --- pale rising gas cloud (symbolizes gas rising out of an open vessel with gas molecules inside it) --- */
  const cloudGroup = new THREE.Group();
  cloudGroup.name = 'gas-cloud';
  cloudGroup.visible = false;
  const cloudMat = own(new THREE.MeshStandardMaterial({
    color: 0xe6e2d8, roughness: 0.95, metalness: 0, transparent: true, opacity: 0.24, depthWrite: false
  }));
  const cloudPuffs = [];
  const puffGeo = own(new THREE.SphereGeometry(1, 14, 10));
  const puffSeeds = [
    [0, 0, 0, 1.0], [-0.48, 0.16, 0.22, 0.78], [0.5, 0.12, -0.18, 0.82],
    [-0.22, 0.42, -0.32, 0.72], [0.28, 0.38, 0.3, 0.74], [0, -0.26, 0.24, 0.68],
    [-0.36, -0.14, -0.22, 0.66], [0.34, -0.18, 0.18, 0.64]
  ];
  for (const [px, py, pz, ps] of puffSeeds) {
    const m = new THREE.Mesh(puffGeo, cloudMat);
    m.userData.base = [px, py, pz, ps];
    m.renderOrder = 4;
    cloudGroup.add(m);
    cloudPuffs.push(m);
  }
  group.add(cloudGroup);

  /* --- floating readable labels on solute ions/molecules or crates --- */
  const labelGroup = new THREE.Group();
  labelGroup.name = 'vessel-labels';
  group.add(labelGroup);
  const labelTex = new Map();
  const labelPool = [];
  let lastLabelList = [];
  const texForLabel = (text, bg = 'rgba(16,14,11,0.94)', fg = '#f5f0e6', border = '#d8a24a') => {
    const key = `${text}|${bg}|${fg}|${border}`;
    if (labelTex.has(key)) return labelTex.get(key);
    if (typeof document === 'undefined') return null;
    const W = 384, H = 144;
    const cv = document.createElement('canvas');
    const x = sharpCanvas(cv, W, H);
    if (!x) return null;
    x.clearRect(0, 0, W, H);
    x.fillStyle = bg;
    x.fillRect(10, 10, W - 20, H - 20);
    x.strokeStyle = border;
    x.lineWidth = 7;
    x.strokeRect(10, 10, W - 20, H - 20);
    const fs = text.length > 8 ? 50 : text.length > 6 ? 58 : text.length > 4 ? 68 : 80;
    x.font = `700 ${fs}px Quantico, "JetBrains Mono", monospace`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = fg;
    x.fillText(text, W / 2, H / 2 + 2, W - 36);
    const tex = own(new THREE.CanvasTexture(cv));
    tex.anisotropy = TEXT_ANISO;
    tex.colorSpace = THREE.SRGBColorSpace;
    labelTex.set(key, tex);
    return tex;
  };
  const texForAtom = (text, hex) => {
    const m = /^#([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    const bright = m ? ((0.299 * (parseInt(m[1], 16) >> 16) + 0.587 * ((parseInt(m[1], 16) >> 8) & 255) + 0.114 * (parseInt(m[1], 16) & 255)) / 255) > 0.58 : false;
    const key = `atom|${text}|${bright ? 'd' : 'l'}`;
    if (labelTex.has(key)) return labelTex.get(key);
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    const x = sharpCanvas(cv, 128, 128);
    if (!x) return null;
    x.clearRect(0, 0, 128, 128);
    const fs = text.length >= 4 ? 42 : text.length === 3 ? 52 : text.length === 2 ? 64 : 76;
    x.font = `700 ${fs}px Quantico, "JetBrains Mono", monospace`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = Math.max(6, fs * 0.16);
    x.strokeStyle = bright ? 'rgba(255,255,255,0.55)' : 'rgba(12,10,8,0.85)';
    x.strokeText(text, 64, 66, 118);
    x.fillStyle = bright ? '#17140f' : '#f7f3ea';
    x.fillText(text, 64, 66, 118);
    const tex = own(new THREE.CanvasTexture(cv));
    tex.anisotropy = TEXT_ANISO;
    tex.colorSpace = THREE.SRGBColorSpace;
    labelTex.set(key, tex);
    return tex;
  };

  const ensure = (nb, ns) => {
    if (!balls || balls.instanceMatrix.count < nb) {
      if (balls) group.remove(balls);
      balls = new THREE.InstancedMesh(ballGeo, ballMat, Math.max(64, Math.ceil(nb * 1.3)));
      balls.frustumCulled = false; balls.castShadow = false; balls.count = 0;
      balls.setColorAt(0, new THREE.Color(0xffffff));
      group.add(balls);
    }
    if (!sticks || sticks.instanceMatrix.count < ns) {
      if (sticks) group.remove(sticks);
      sticks = new THREE.InstancedMesh(stickGeo, stickMat, Math.max(64, Math.ceil(ns * 1.3)));
      sticks.frustumCulled = false; sticks.castShadow = false; sticks.count = 0;
      group.add(sticks);
    }
  };

  /* --- state --- */
  const st = {
    parts: [], level: floor, sealed: false, sig: '', clock: 0, playing: 0, pourClock: 0, u: unit || innerMin * 0.05, rand: rng(1),
    gasFloor: floor, liquidTint: WATER_TINT, warm: 1, showLabels: false, atomLabels: false, style: 'molecules', scaleMul: 1, labelPrefix: '',
    // The pour and reaction being shown: its clock (Infinity when nothing is being shown), when it is over, the pours' timeline, the
    // level the liquid reaches, each pour's share of that level, and whether (and from when) the liquid turns cloudy.
    showClock: Infinity, showEnd: 0, tl: null, levelTarget: floor, levelShares: null, liquidFromProduct: false, cloudy: false, cloudyAt: 0,
    finiteEscape: false, gasCloud: false, escapeAt: 0, escapeDur: ESCAPE_DUR
  };
  const showing = () => Number.isFinite(st.showClock) && st.showClock < st.showEnd;

  const unitFor = (contents, specUnit = null, scaleMul = 1) => {
    let maxR = 1;
    for (const p of contents) maxR = Math.max(maxR, molecule(p.key).radius);
    const cap = (0.52 * innerMin) / (2 * maxR);
    if (specUnit) return Math.min(specUnit * scaleMul, cap);
    if (unit) return Math.min(unit * scaleMul, cap);
    return Math.min(innerMin * 0.115 * scaleMul, (0.48 * innerMin * scaleMul) / (2 * maxR), cap);
  };

  /* --- where particles stand --- */

  /** Lattice places for the solid particles, block by block, on the floor. */
  function layLattices(parts, u) {
    const solids = parts.filter(p => p.phase === 's');
    if (!solids.length) return floor;
    // One block per content entry, side by side along x.
    // Opposite-charge single-ion solid entries (e.g. cation + anion passed separately for a precipitate)
    // merge into one ionic crystal lattice block so ions alternate instead of clumping by color.
    const rawBlocks = [];
    for (const p of solids) { let b = rawBlocks.find(k => k.entry === p.entry); if (!b) { b = { entry: p.entry, list: [] }; rawBlocks.push(b); } b.list.push(p); }
    const blocks = [];
    let ionBlock = null;
    for (const b of rawBlocks) {
      const allCharged = b.list.every(p => p.mol.charge);
      if (allCharged) {
        if (!ionBlock) { ionBlock = { entry: b.entry, list: [] }; blocks.push(ionBlock); }
        ionBlock.list.push(...b.list);
      } else {
        blocks.push(b);
      }
    }
    const span = box ? 2 * hw : 2 * inner(solidFloor) * 0.72;
    const depth = box ? 2 * hd : span;
    let x0 = -span / 2; let topY = floor;
    const share = span / blocks.length;
    for (const b of blocks) {
      const rMax = b.list.reduce((a, p) => Math.max(a, p.mol.radius), 0.3);
      const metal = b.list.every(p => p.mol.single);
      const sp = rMax * 2 * u * (metal ? 0.96 : 0.92);
      const maxNx = Math.max(1, Math.floor(share / sp)); const maxNz = Math.max(1, Math.floor(depth / sp));
      const n = b.list.length;
      const layers = Math.max(1, Math.round(Math.cbrt(n) * 0.75));
      const per = Math.ceil(n / layers);
      const nx = clamp(Math.ceil(Math.sqrt(per * 1.3)), 1, maxNx);
      const nz = clamp(Math.ceil(per / nx), 1, maxNz);
      const cx = x0 + share / 2;
      // A 1:1 ionic solid alternates its ions (rock salt); any other solid fills its places in order.
      const ions = b.list.filter(p => p.mol.charge);
      const pos = ions.filter(p => p.mol.charge > 0); const neg = ions.filter(p => p.mol.charge < 0);
      const checker = ions.length === n && pos.length === neg.length;
      const slots = [];
      for (let k = 0; slots.length < n; k++) {
        const iy = Math.floor(k / (nx * nz)); const r = k % (nx * nz); const ix = r % nx; const iz = Math.floor(r / nx);
        const off = metal && iy % 2 ? sp / 2 : 0;
        const pt = [cx + (ix - (nx - 1) / 2) * sp + off * 0.5, solidFloor + rMax * u + iy * sp * (metal ? 0.86 : 1), (iz - (nz - 1) / 2) * sp + off * 0.5];
        if (!box) {
          // A place the curve of the glass cuts off is pulled in to the wall.
          const R = Math.max(0, inner(pt[1]) - rMax * u); const r = Math.hypot(pt[0], pt[2]);
          if (r > R) { pt[0] *= R / r; pt[2] *= R / r; }
        }
        slots.push({ ix, iy, iz, p: pt });
      }
      if (checker) {
        const even = slots.filter(s => (s.ix + s.iy + s.iz) % 2 === 0); const odd = slots.filter(s => (s.ix + s.iy + s.iz) % 2 === 1);
        const evenFirst = [...even, ...odd]; const oddFirst = [...odd, ...even];
        const used = new Set();
        const take = order => order.find(s => !used.has(s));
        pos.forEach(p => { const s = take(evenFirst); used.add(s); p.home = s.p; });
        neg.forEach(p => { const s = take(oddFirst); used.add(s); p.home = s.p; });
      } else {
        // Interleave kinds so a 2:3 solid mixes its ions through the block.
        const order = interleave(b.list);
        order.forEach((p, k) => { p.home = slots[k].p; });
      }
      for (const p of b.list) topY = Math.max(topY, p.home[1] + p.mol.radius * u);
      x0 += share;
    }
    return topY;
  }

  function interleave(list) {
    const kinds = new Map();
    for (const p of list) { if (!kinds.has(p.key)) kinds.set(p.key, []); kinds.get(p.key).push(p); }
    const queues = [...kinds.values()];
    const out = []; const total = list.length; const taken = queues.map(() => 0);
    for (let k = 0; k < total; k++) {
      let best = 0; let bestNeed = -Infinity;
      queues.forEach((q, i) => { const need = (q.length * (k + 1)) / total - taken[i]; if (taken[i] < q.length && need > bestNeed) { bestNeed = need; best = i; } });
      out.push(queues[best][taken[best]++]);
    }
    return out;
  }

  /** A random point inside the room between heights y0 and y1, kept `m` from the glass. */
  function pointIn(y0, y1, m, rand) {
    const y = y0 + rand() * Math.max(0, y1 - y0);
    if (box) return [(rand() * 2 - 1) * Math.max(0, hw - m), y, (rand() * 2 - 1) * Math.max(0, hd - m)];
    const R = Math.max(0, inner(y) - m); const a = rand() * TAU; const r = R * Math.sqrt(rand());
    return [r * Math.cos(a), y, r * Math.sin(a)];
  }

  const randQuat = rand => {
    const u1 = rand(); const u2 = rand(); const u3 = rand();
    return new THREE.Quaternion(Math.sqrt(1 - u1) * Math.sin(TAU * u2), Math.sqrt(1 - u1) * Math.cos(TAU * u2), Math.sqrt(u1) * Math.sin(TAU * u3), Math.sqrt(u1) * Math.cos(TAU * u3));
  };

  /* --- motion --- */

  const speedOf = phase => st.warm * (phase === 'g' ? innerMin * 1.1 : phase === 'aq' ? innerMin * 0.24 : innerMin * 0.08);
  const spinOf = phase => (phase === 'g' ? 2.6 : phase === 's' ? 0 : 0.65);

  function randomVel(phase, rand) {
    const s = speedOf(phase) * (0.6 + 0.8 * rand());
    const a = rand() * TAU; const z = rand() * 2 - 1; const r = Math.sqrt(1 - z * z);
    return [s * r * Math.cos(a), s * z, s * r * Math.sin(a)];
  }

  /** Keep a particle inside its room; bounce (gas) or slide (liquid) off the glass. */
  function confine(p, y0, y1, bounce) {
    const m = p.mol.radius * st.u * 0.8;
    const lo = y0 + m; const hi = Math.max(lo, y1 - m * (p.phase === 'g' ? 1 : 0.5));
    if (p.pos[1] < lo) { p.pos[1] = lo; if (p.vel[1] < 0) p.vel[1] = bounce ? -p.vel[1] : 0; }
    if (p.pos[1] > hi && !p.leaving) { p.pos[1] = hi; if (p.vel[1] > 0) p.vel[1] = bounce ? -p.vel[1] : 0; }
    if (box) {
      for (const [i, half] of [[0, hw], [2, hd]]) {
        const lim = Math.max(0, half - m);
        if (p.pos[i] > lim) { p.pos[i] = lim; if (p.vel[i] > 0) p.vel[i] = bounce ? -p.vel[i] : 0; }
        if (p.pos[i] < -lim) { p.pos[i] = -lim; if (p.vel[i] < 0) p.vel[i] = bounce ? -p.vel[i] : 0; }
      }
    } else {
      const R = Math.max(0, inner(clamp(p.pos[1], 0, h)) - m);
      const r = Math.hypot(p.pos[0], p.pos[2]);
      if (r > R) {
        const nx = p.pos[0] / (r || 1); const nz = p.pos[2] / (r || 1);
        p.pos[0] = nx * R; p.pos[2] = nz * R;
        const vn = p.vel[0] * nx + p.vel[2] * nz;
        if (vn > 0) { const k = bounce ? 2 : 1; p.vel[0] -= k * vn * nx; p.vel[2] -= k * vn * nz; }
      }
    }
  }

  /** The room each phase has: [bottom, top]. */
  const roomOf = p => {
    if (p.phase === 'l' || p.phase === 'aq') return [floor, st.level];
    // Heavy glass with a stopper in keeps its gas in the body: a molecule as wide as the neck would only jam there.
    if (p.phase === 'g' && st.piston != null) return [Math.max(floor, st.gasFloor), floor + clamp(st.piston, 0.05, 1) * (top - floor) - h * 0.02];
    if (p.phase === 'g') return [Math.max(floor, st.gasFloor), real && st.sealed && !box ? Math.min(top, bodyTop) : top];
    return [floor, top];
  };

  function step(dt) {
    const rand = st.rand;
    const parts = st.parts;
    for (const p of parts) {
      p.age += dt;
      if (p.fly) { if (p.fly.to) p.fly.t = Math.min(1, p.fly.t + dt / FLY); continue; }
      if (p.hold > 0) { p.hold = Math.max(0, p.hold - dt); continue; }
      if (p.dying) continue;
      // A poured particle waits in its container until its turn, then falls from the mouth into the vessel before swimming/meeting.
      if (p.dropT != null && p.dropT < 0) {
        if (st.playing < p.arriveAt) continue;
        p.dropT = 0;
      }
      if (p.dropT != null && p.dropT < 1) {
        p.dropT = Math.min(1, p.dropT + dt / (p.fallDur || POUR_DUR));
        const k = ease(p.dropT);
        for (let i = 0; i < 3; i++) p.pos[i] = p.dropFrom[i] + (p.dropTo[i] - p.dropFrom[i]) * k;
        spin(p, dt, 2);
        if (p.dropT >= 1 && p.meet) p.from = [...p.pos];
        continue;
      }
      // Reactants (or precipitating ions) on their way to meet and collide.
      if (p.meet) {
        const meetPhase = Math.max(0, st.playing - (st.pourTotal || 0));
        const k = ease(Math.min(1, meetPhase / MEET));
        for (let i = 0; i < 3; i++) p.pos[i] = p.from[i] + (p.meet[i] - p.from[i]) * k;
        spin(p, dt, 3);
        continue;
      }
      if (p.phase === 's') {
        if (!p.home) continue; // waiting for its place in a solid that is still forming
        if (p.settle < 1) {
          p.settle = Math.min(1, p.settle + dt / SETTLE);
          const k = ease(p.settle);
          for (let i = 0; i < 3; i++) p.pos[i] = p.from[i] + (p.home[i] - p.from[i]) * k;
          slerpTo(p, p.homeQ, k);
        } else {
          // Subtle tight vibration about fixed lattice place — clearly solid and stationary compared to swimming liquid/aq.
          const a = st.style === 'crates' ? 0 : st.u * 0.045 * st.warm;
          const t = st.clock * 16;
          p.pos[0] = p.home[0] + a * Math.sin(t + p.seed * 7.1);
          p.pos[1] = p.home[1] + a * Math.sin(t * 1.13 + p.seed * 3.7);
          p.pos[2] = p.home[2] + a * Math.sin(t * 0.91 + p.seed * 5.3);
          p.quat.copy(p.homeQ);
        }
        continue;
      }
      const [y0, y1] = roomOf(p);
      if (p.phase === 'g') {
        if (p.escape && !st.sealed) {
          if (st.finiteEscape) {
            // Finite gas evolution: rises gently inside the pale rising gas cloud without shrinking or looping infinitely.
            const prog = Number.isFinite(st.showClock) ? clamp((st.showClock - st.escapeAt) / st.escapeDur, 0, 1) : 1;
            const cloudY = top * 0.75 + prog * (h * 1.15);
            const spread = innerMin * (0.22 + 0.18 * prog);
            const ang = p.seed * TAU + st.clock * 0.9;
            const tx = Math.cos(ang) * spread * (0.45 + 0.5 * ((p.seed * 3.7) % 1));
            const tz = Math.sin(ang) * spread * (0.45 + 0.5 * ((p.seed * 5.3) % 1));
            const ty = cloudY + Math.sin(p.seed * 9.1 + st.clock * 1.5) * (innerMin * 0.14);
            const blend = Math.min(1, dt * 4.5);
            p.pos[0] += (tx - p.pos[0]) * blend;
            p.pos[1] += (ty - p.pos[1]) * blend;
            p.pos[2] += (tz - p.pos[2]) * blend;
            p.leaving = true;
            if (prog >= 1) p.dying = Math.max(p.dying, 0.0001);
          } else {
            // Continuous boiling in an open glass: rises through any liquid as a bubble, then flies out of the mouth.
            if (p.pos[1] < st.level) { p.vel[0] *= 0.9; p.vel[2] *= 0.9; p.vel[1] = speedOf('aq') * 4; }
            else if (p.vel[1] < speedOf('g') * 0.3) p.vel[1] += speedOf('g') * dt * 2;
            for (let i = 0; i < 3; i++) p.pos[i] += p.vel[i] * dt;
            p.leaving = true;
            confine(p, floor, top, true);
            if (p.pos[1] > top + h * 0.35) {
              const src = st.level > floor + 0.002 ? st.level * (0.2 + 0.6 * rand()) : floor + 0.004;
              const q = pointIn(src, src, p.mol.radius * st.u, rand);
              p.pos = q; p.vel = randomVel('g', rand); p.vel[1] = Math.abs(p.vel[1]);
            }
          }
        } else {
          p.leaving = false;
          for (let i = 0; i < 3; i++) p.pos[i] += p.vel[i] * dt;
          confine(p, y0, y1, true);
        }
        spin(p, dt, 1);
        continue;
      }
      // Liquid and dissolved: a slow wander, nudged at random, kept below the surface.
      const s = speedOf(p.phase);
      for (let i = 0; i < 3; i++) p.vel[i] += (rand() * 2 - 1) * s * dt * 6;
      const vm = Math.hypot(p.vel[0], p.vel[1], p.vel[2]);
      if (vm > s * 1.6) for (let i = 0; i < 3; i++) p.vel[i] *= (s * 1.6) / vm;
      for (let i = 0; i < 3; i++) p.pos[i] += p.vel[i] * dt;
      confine(p, y0, y1, false);
      spin(p, dt, 1);
    }
    // Neighbours in a liquid push apart and bounce softly off each other instead of passing through.
    const soft = parts.filter(p => (p.phase === 'l' || p.phase === 'aq') && !p.meet && !p.dying && !(p.dropT != null && p.dropT < 1));
    for (let a = 0; a < soft.length; a++) {
      for (let b = a + 1; b < soft.length; b++) {
        const A = soft[a]; const B = soft[b];
        const dx = B.pos[0] - A.pos[0]; const dy = B.pos[1] - A.pos[1]; const dz = B.pos[2] - A.pos[2];
        const dist = Math.hypot(dx, dy, dz) || 1e-6;
        const want = (A.mol.radius + B.mol.radius) * st.u * 0.95;
        if (dist < want) {
          const push = (want - dist) * 0.5;
          const nx = dx / dist; const ny = dy / dist; const nz = dz / dist;
          A.pos[0] -= nx * push; A.pos[1] -= ny * push; A.pos[2] -= nz * push;
          B.pos[0] += nx * push; B.pos[1] += ny * push; B.pos[2] += nz * push;
          const rvx = B.vel[0] - A.vel[0]; const rvy = B.vel[1] - A.vel[1]; const rvz = B.vel[2] - A.vel[2];
          const vn = rvx * nx + rvy * ny + rvz * nz;
          if (vn < 0) {
            A.vel[0] += nx * vn; A.vel[1] += ny * vn; A.vel[2] += nz * vn;
            B.vel[0] -= nx * vn; B.vel[1] -= ny * vn; B.vel[2] -= nz * vn;
          }
        }
      }
    }
    // Products grow in where their reactants met.
    for (const p of parts) if (p.grow < 1 && !(p.hold > 0)) p.grow = Math.min(1, p.grow + dt / GROW);
  }

  const tmpQ = new THREE.Quaternion(); const axis = new THREE.Vector3();
  function spin(p, dt, k) {
    const w = spinOf(p.phase) * k;
    if (!w) return;
    axis.set(p.spinAxis[0], p.spinAxis[1], p.spinAxis[2]);
    tmpQ.setFromAxisAngle(axis, w * dt);
    p.quat.premultiply(tmpQ);
  }
  function slerpTo(p, q, k) { p.quat.copy(p.fromQ).slerp(q, k); }

  /* --- drawing --- */

  const m4 = new THREE.Matrix4(); const v = new THREE.Vector3(); const sc = new THREE.Vector3(); const q0 = new THREE.Quaternion();
  const a3 = new THREE.Vector3(); const b3 = new THREE.Vector3(); const dir = new THREE.Vector3(); const off = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0);
  const ref = new THREE.Vector3(); const col = new THREE.Color(); const dark = new THREE.Color(0x14161a);
  const colours = new Map();
  const colourOfHex = hex => { let c = colours.get(hex); if (!c) { c = new THREE.Color(hex); colours.set(hex, c); } return c; };
  const world = [];
  const pool3 = [];

  function draw() {
    const u = st.u;
    const isCrates = st.style === 'crates';
    let nb = 0; let ns = 0; let nc = 0;
    if (isCrates) {
      for (const p of st.parts) if (!p.solvent) nc++;
      ensure(0, 0);
      ensureCrates(nc);
    } else {
      for (const p of st.parts) { nb += p.mol.atoms.length; ns += p.mol.bonds.reduce((a, b) => a + b[2], 0); }
      ensure(nb, ns);
      if (crates) crates.count = 0;
    }
    let bi = 0; let si = 0; let ci = 0; let li = 0;
    // Collect at most ONE label per distinct molecule/species type (the highest, frontmost live particle of each type).
    const perAtomLabels = st.atomLabels && nb <= 180;
    const labelByType = (st.showLabels || (st.atomLabels && !perAtomLabels)) ? new Map() : null;
    const atomLabelList = perAtomLabels ? [] : null;
    const considerLabel = (p, text, border, bg, fg, rWorld) => {
      const score = p.pos[1] * 1.4 + p.pos[2] * 0.8;
      const prev = labelByType.get(text);
      if (!prev || score > prev.score) {
        labelByType.set(text, { p, text, border, bg, fg, rWorld, score });
      }
    };
    for (const p of st.parts) {
      if (p.dropT != null && p.dropT < 0) continue; // still in its container
      if (p.fly) {
        if (isCrates || (p.fly.to && !(p.fly.to.hold > 0))) continue;
        // A loose atom: from where its bond broke to its place in the product, on an arc, taking the size it has there.
        let pos = p.fly.from; let size = p.fly.size;
        if (p.fly.to) {
          const goal = placeOf(p.fly.to, p.fly.j);
          const k = ease(p.fly.t);
          const lift = Math.sin(Math.PI * k) * st.u * 0.6;
          pos = [0, 1, 2].map(i => p.fly.from[i] + (goal.pos[i] - p.fly.from[i]) * k + (i === 1 ? lift : 0));
          size = p.fly.size + (goal.size - p.fly.size) * k;
        }
        const fade = p.dying ? Math.max(0, 1 - p.dying) : 1;
        if (fade <= 0.01) continue;
        v.set(pos[0], pos[1], pos[2]); sc.set(size * fade, size * fade, size * fade); m4.compose(v, q0, sc);
        balls.setMatrixAt(bi, m4);
        balls.setColorAt(bi, col.copy(colourOfHex(p.mol.atoms[0].colour)));
        bi++;
        continue;
      }
      if (p.hold > 0) continue; // its atoms are still on their way
      let g = p.grow < 1 ? 0.25 + 0.75 * ease(p.grow) : 1;
      if (p.dying) g *= Math.max(0, 1 - p.dying);
      if (p.leaving && !st.finiteEscape && p.pos[1] > top) g *= clamp(1 - (p.pos[1] - top) / (h * 0.35), 0, 1);
      if (g <= 0.01) continue;
      if (isCrates) {
        if (p.solvent) continue;
        const cs = Math.max(0.014, p.mol.radius * u * 1.9 * g);
        v.set(p.pos[0], p.pos[1], p.pos[2]);
        sc.set(cs, cs, cs);
        m4.compose(v, q0, sc);
        crates.setMatrixAt(ci, m4);
        const baseCol = p.entry?.tint || p.mol.atoms[0]?.colour || '#c8a46e';
        col.copy(colourOfHex(baseCol));
        crates.setColorAt(ci, col);
        ci++;
        if (labelByType && !p.dying) {
          const text = p.entry?.label || `${st.labelPrefix}${prettySpecies(p.key)}`;
          considerLabel(p, text, '#e59b24', 'rgba(24,20,14,0.94)', '#f7f1e3', cs * 0.65);
        }
        continue;
      }
      const k = u * g * (p.solvent ? 0.9 : (p.entry?.scale ?? 1));
      world.length = 0;
      for (const [ai, at] of p.mol.atoms.entries()) {
        v.set(at.x * k, at.y * k, at.z * k).applyQuaternion(p.quat);
        v.x += p.pos[0]; v.y += p.pos[1]; v.z += p.pos[2];
        if (!pool3[ai]) pool3[ai] = new THREE.Vector3();
        world.push(pool3[ai].copy(v));
        const r = at.r * k * (p.mol.single ? 1.15 : 1.05);
        sc.set(r, r, r); m4.compose(v, q0, sc);
        balls.setMatrixAt(bi, m4);
        col.copy(colourOfHex(at.colour));
        if (p.tint) col.lerp(colourOfHex(p.tint), 0.55);
        if (p.solvent) col.lerp(dark, 0.35);
        balls.setColorAt(bi, col);
        bi++;
        if (atomLabelList && !p.dying) {
          const elTxt = at.el || (p.label ? prettySpecies(p.label) : '');
          if (elTxt) atomLabelList.push({ text: elTxt, hex: at.colour, x: v.x, y: v.y, z: v.z, r });
        }
      }
      ref.set(0, 0, 1).applyQuaternion(p.quat);
      for (const [i, j, order] of p.mol.bonds) {
        a3.copy(world[i]); b3.copy(world[j]);
        dir.subVectors(b3, a3);
        const L = dir.length();
        if (L < 1e-6) continue;
        dir.divideScalar(L);
        const rr = 0.14 * k * (order > 1 ? 0.75 : 1);
        off.crossVectors(dir, ref);
        if (off.lengthSq() < 1e-6) off.crossVectors(dir, up);
        off.normalize().multiplyScalar(rr * 2.1);
        tmpQ.setFromUnitVectors(up, dir);
        for (let n = 0; n < order; n++) {
          const shift = order === 1 ? 0 : n - (order - 1) / 2;
          v.addVectors(a3, b3).multiplyScalar(0.5).addScaledVector(off, shift);
          sc.set(rr, L, rr); m4.compose(v, tmpQ, sc);
          sticks.setMatrixAt(si++, m4);
        }
      }
      if (labelByType && !p.solvent && !p.dying) {
        const text = p.entry?.label || (p.label ? prettySpecies(p.label) : `${st.labelPrefix}${prettySpecies(p.key)}`);
        if (text && !text.startsWith('@')) {
          const border = p.phase === 's' ? '#e59b24' : '#8fb0c8';
          considerLabel(p, text, border, 'rgba(16,14,11,0.94)', '#f5f0e6', p.mol.radius * u);
        }
      }
    }
    lastLabelList = [];
    if (labelByType && labelByType.size) {
      const placed = [];
      for (const item of labelByType.values()) {
        const lw = st.driven
          ? clamp(Math.max(innerMin * 0.62, item.rWorld * 3.4), 0.044, Math.max(0.085, innerMin * 0.95))
          : clamp(Math.max(innerMin * 0.54, item.rWorld * 2.9), 0.038, Math.max(0.06, innerMin * 0.82));
        const lh = lw * 0.375;
        placed.push({
          ...item,
          lw,
          lh,
          x: item.p.pos[0],
          y: item.p.pos[1] + item.rWorld * 1.25 + lh * 0.48,
          z: item.p.pos[2]
        });
      }
      placed.sort((a, b) => a.y - b.y);
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < placed.length; i++) {
          for (let j = i + 1; j < placed.length; j++) {
            const A = placed[i]; const B = placed[j];
            const minX = (A.lw + B.lw) * 0.44;
            const minY = (A.lh + B.lh) * 0.56;
            if (Math.abs(B.x - A.x) < minX && Math.abs(B.y - A.y) < minY) {
              B.y = A.y + minY;
            }
          }
        }
      }
      lastLabelList = placed.map(({ text, lw, lh, x, y, z }) => ({ text, lw, lh, x, y, z }));
      for (const item of placed) {
        const tex = texForLabel(item.text, item.bg, item.fg, item.border);
        if (!tex) continue;
        let sp = labelPool[li];
        if (!sp) {
          sp = new THREE.Sprite(own(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })));
          sp.renderOrder = 6;
          labelPool[li] = sp;
          labelGroup.add(sp);
        }
        if (sp.material.map !== tex) { sp.material.map = tex; sp.material.needsUpdate = true; }
        sp.scale.set(item.lw, item.lh, 1);
        sp.position.set(item.x, item.y, item.z);
        sp.visible = true;
        li++;
      }
    }
    if (atomLabelList && atomLabelList.length) {
      for (const item of atomLabelList) {
        const tex = texForAtom(item.text, item.hex);
        if (!tex) continue;
        let sp = labelPool[li];
        if (!sp) {
          sp = new THREE.Sprite(own(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })));
          sp.renderOrder = 8;
          labelPool[li] = sp;
          labelGroup.add(sp);
        }
        if (sp.material.map !== tex) { sp.material.map = tex; sp.material.needsUpdate = true; }
        const sz = clamp(item.r * 2.2, 0.015, 0.040);
        sp.scale.set(sz, sz, 1);
        sp.position.set(item.x, item.y + item.r * 0.12, item.z);
        sp.visible = true;
        li++;
      }
    }
    for (let k = li; k < labelPool.length; k++) labelPool[k].visible = false;
    if (crates) {
      crates.count = ci;
      crates.instanceMatrix.needsUpdate = true;
      if (crates.instanceColor) crates.instanceColor.needsUpdate = true;
    }
    // The stream from a container being poured: a liquid as a column, a powder as falling grains; a gas jar stands on the mouth.
    const flow = st.tl && Number.isFinite(st.showClock) ? st.tl.rows.find(r => st.showClock >= r.flowA && st.showClock < r.flowB) : null;
    let gi = 0;
    if (flow && flow.kind === 'powder') {
      const y0 = mouthY('powder'); const y1 = floor + 0.003;
      const gr = Math.max(0.0007, innerMin * 0.016);
      const spread = (box ? Math.min(hw, hd) : prof.neck) * 0.16;
      const taper = Math.min(1, (st.showClock - flow.flowA) / 0.4, (flow.flowB - st.showClock) / 0.4);
      grainMat.color.set(flow.tint);
      for (let i = 0; i < GRAINS; i++) {
        const [a, b, c2, d2] = grainSeed[i];
        if (d2 > taper) continue;
        const ph = (st.showClock * (1.1 + 0.5 * c2) + a) % 1;
        const fall = ph * ph;
        v.set(Math.cos(b * TAU) * spread * (0.3 + fall), y0 - fall * (y0 - y1), Math.sin(b * TAU) * spread * (0.3 + fall));
        const gs = gr * (0.6 + 0.8 * c2);
        sc.set(gs, gs, gs);
        tmpQ.setFromAxisAngle(up, a * TAU + st.showClock * 3);
        m4.compose(v, tmpQ, sc);
        grains.setMatrixAt(gi++, m4);
      }
    }
    grains.count = gi;
    if (gi) grains.instanceMatrix.needsUpdate = true;
    if (flow && flow.kind === 'liquid') {
      const k = Math.min(1, (st.showClock - flow.flowA) / 0.35, (flow.flowB - st.showClock) / 0.35);
      const sy0 = st.level > floor + 0.002 ? st.level : floor + 0.002;
      const sy1 = mouthY('liquid');
      const len = Math.max(0.01, sy1 - sy0);
      streamMesh.scale.set(0.35 + 0.45 * k, len, 0.35 + 0.45 * k);
      streamMesh.position.set(0, sy0 + len / 2, 0);
      streamMat.color.set(flow.tint);
      streamMat.opacity = 0.55 * k;
      streamMesh.visible = k > 0.02;
    } else if (st.pourClock > 0 && st.pourClock < POUR_DUR) {
      const k = 1 - st.pourClock / POUR_DUR;
      const sy0 = Math.max(floor + 0.005, st.level > floor + 0.002 ? st.level * 0.72 : floor + 0.005);
      const sy1 = top * 1.18;
      const len = Math.max(0.01, sy1 - sy0);
      streamMesh.scale.set(0.6 + 0.5 * k, len, 0.6 + 0.5 * k);
      streamMesh.position.set(0, sy0 + len / 2, 0);
      streamMat.opacity = 0.62 * Math.sin(Math.min(1, st.pourClock / POUR_DUR) * Math.PI);
      streamMesh.visible = true;
    } else {
      streamMesh.visible = false;
    }
    let ri = 0;
    for (const p of st.parts) {
      if (!p.mark || ri >= 32) continue;
      const rr = p.mol.radius * u * 1.5;
      v.set(p.pos[0], p.pos[1], p.pos[2]); sc.set(rr, rr, rr); m4.compose(v, flatQ, sc);
      rings.setMatrixAt(ri++, m4);
    }
    rings.count = ri; rings.instanceMatrix.needsUpdate = true;
    balls.count = bi; sticks.count = si;
    balls.instanceMatrix.needsUpdate = true; sticks.instanceMatrix.needsUpdate = true;
    if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    // Update the pale rising gas cloud when a finite gas-evolution reaction is releasing gas.
    if (st.gasCloud && !st.sealed && Number.isFinite(st.showClock) && st.showClock >= st.escapeAt) {
      const prog = clamp((st.showClock - st.escapeAt) / st.escapeDur, 0, 1);
      const fadeIn = clamp(prog / 0.14, 0, 1);
      const fadeOut = clamp((1 - prog) / 0.22, 0, 1);
      const alpha = fadeIn * fadeOut;
      cloudGroup.visible = alpha > 0.01;
      if (cloudGroup.visible) {
        const cloudY = top * 0.75 + prog * (h * 1.15);
        const rad = innerMin * (0.28 + 0.26 * prog);
        cloudGroup.position.set(0, cloudY, 0);
        cloudMat.opacity = 0.26 * alpha;
        for (const m of cloudPuffs) {
          const [px, py, pz, ps] = m.userData.base;
          m.position.set(px * rad, py * rad * 0.85, pz * rad);
          m.scale.setScalar(rad * ps * 0.62);
        }
      }
    } else {
      cloudGroup.visible = false;
    }
  }

  /* --- contents --- */

  function makeParticle(desc, rand, at = null) {
    const mol = molecule(desc.key);
    const p = {
      key: desc.key, phase: desc.phase, entry: desc.entry, mol, solvent: Boolean(desc.solvent), escape: Boolean(desc.entry?.escape),
      pos: at ? [...at] : [0, 0, 0], vel: randomVel(desc.phase, rand), quat: randQuat(rand), seed: rand() * 10,
      spinAxis: (() => { const a = rand() * TAU; const z = rand() * 2 - 1; const r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; })(),
      age: 0, grow: 1, settle: 1, home: null, homeQ: null, from: null, fromQ: null, meet: null, dying: 0, leaving: false
    };
    return p;
  }

  /** Expand a list of content entries into particle descriptions. */
  function describe(contents) {
    const out = [];
    for (const e of contents || []) for (const p of particlesOf(e)) out.push(p);
    return out;
  }

  /** Liquid level: the bench's, or enough to hold the liquid's own molecules packed loosely. */
  function levelFor(spec, descs, u) {
    if (spec.liquid?.level != null) return floor + clamp(spec.liquid.level, 0, 0.95) * (top - floor);
    const wet = descs.filter(d => d.phase === 'l' || d.phase === 'aq');
    if (!wet.length) return floor;
    if (descs.some(d => d.phase === 'aq')) return floor + 0.6 * (top - floor);
    const vol = wet.reduce((a, d) => a + (4 / 3) * Math.PI * (molecule(d.key).radius * u) ** 3, 0) / 0.42;
    const area = box ? 4 * hw * hd : Math.PI * prof.R * prof.R;
    return floor + clamp(vol / area, 0.22 * (top - floor), 0.8 * (top - floor));
  }

  /** Water molecules among a solution's solute, set by the room: a few, so the solute can still be seen. */
  function solventFor(spec, descs, u) {
    if (spec.solvent === false) return [];
    if (!descs.some(d => d.phase === 'aq')) return [];
    const n = spec.solvent?.n ?? clamp(Math.round(14 - descs.length * 0.5), 6, 14);
    return Array.from({ length: n }, () => ({ key: 'H2O', phase: 'l', solvent: true, entry: null }));
  }

  /** Lay every particle in a fresh place for its phase (no reaction to play). */
  function scatter(parts) {
    const rand = st.rand;
    for (const p of parts) {
      if (p.phase === 's') { p.pos = [...p.home]; p.settle = 1; continue; }
      const [y0, y1] = roomOf(p);
      p.pos = pointIn(y0 + p.mol.radius * st.u, Math.max(y0 + p.mol.radius * st.u, y1 - p.mol.radius * st.u), p.mol.radius * st.u, rand);
    }
  }

  function prepareHomes(parts) {
    const solidTop = layLattices(parts, st.u);
    for (const p of parts) if (p.phase === 's') {
      if (!p.homeQ) p.homeQ = p.mol.single ? new THREE.Quaternion() : randQuat(rng(hashText(p.key))).clone();
    }
    st.gasFloor = Math.max(st.level, parts.some(p => p.phase === 's') && st.level <= floor + 0.001 ? solidTop : floor);
  }

  /**
   * Show what the glass holds. `spec`:
   *   contents  [{ f, phase: 's'|'l'|'aq'|'g', n, escape? }]   what is in the glass now
   *   before    the same, for what it held before a reaction; with `play: true` the change from before to contents is played
   *   sig       a label for this set-up; a new label is a new set-up (scatter afresh), the same label keeps every particle where it is
   *   liquid    { tint, level (0..1 of the inside height), cloudy, deep }  or null; a pure liquid with no `level` fills to fit its molecules
   *   haze      { tint, k (0..1 how dense), to (a share of the height) }  a colored gas filling the room over the liquid, or null
   *   sealed    true puts on the lid or stopper
   *   piston    a share of the inside height: a plate at that height the gas is held under, in place of a lid
   *   rod       false: that plate is fixed where it stands, with no rod to move it
   *   solvent   false: no water molecules drawn in a solution
 *   tempC     the contents' temperature: warmer particles move faster (20 °C is the base pace)
   *   pours     [{ kind: 'powder'|'liquid'|'gas', tint, proxy?, liquidShare? }] what is poured in, in order (`pour-timeline.js`);
   *             a `before` entry with `via: k` arrives with pour k (one without `via` is in the glass from the start), and the
   *             solvent's water arrives with pour `solventVia`. A liquid pour raises the level by its share (all liquid pours share it
   *             equally when no share is given); with no liquid pour the liquid is there from the start.
   */
  function set(spec, still = false) {
    st.sealed = Boolean(spec.sealed);
    lid.visible = st.sealed;
    st.piston = spec.piston ?? null; setPiston(st.piston, spec.rod === false);
    st.showLabels = Boolean(spec.labels);
    st.atomLabels = Boolean(spec.atomLabels);
    st.style = spec.style || 'molecules';
    st.scaleMul = spec.scaleMul || 1;
    st.labelPrefix = spec.labelPrefix || '';
    st.finiteEscape = Boolean(spec.finiteEscape);
    st.gasCloud = Boolean(spec.gasCloud);
    // Warmer is faster: speed goes as the square root of the kelvin temperature (20 °C is 1), drawn larger than life.
    const warm = spec.tempC == null ? 1 : clamp(Math.sqrt((spec.tempC + 273.15) / 293.15) ** 2.2, 0.5, 2.2);
    if (Math.abs(warm - st.warm) > 1e-6) {
      const k = warm / st.warm;
      for (const p of st.parts) for (let i = 0; i < 3; i++) p.vel[i] *= k;
      st.warm = warm;
    }
    const sig = String(spec.sig ?? JSON.stringify([spec.contents, spec.before, spec.play]));
    const fresh = sig !== st.sig;
    const playing = fresh && spec.play && spec.before && !still;
    const nowDescs = describe(spec.contents);
    const allKeys = [...nowDescs, ...(spec.before ? describe(spec.before) : [])].map(d => ({ key: d.key }));
    st.u = unitFor(allKeys.length ? allKeys : [{ key: 'H2O' }], spec.unit ?? null, st.scaleMul);
    if (sig !== st.sig) st.rand = rng(hashText(sig));
    const lv = levelFor(spec, [...nowDescs, ...(spec.before ? describe(spec.before) : [])], st.u);
    st.liquidTint = spec.liquid?.tint || WATER_TINT;
    st.cloudy = Boolean(spec.liquid?.cloudy);
    liquidDeep = Boolean(spec.liquid?.deep);
    // A pour under way keeps its own level (it is rising); only a new set-up or a still glass takes the bench's level at once.
    if (fresh || !showing()) { st.level = lv; st.levelTarget = lv; setLiquid(st.level, st.liquidTint, st.cloudy); } else st.levelTarget = lv;
    setHaze(spec.haze, Math.max(solidFloor, lv));
    const contentSig = JSON.stringify([spec.contents, spec.solvent, st.style]);
    if (!fresh) {
      if (contentSig !== st.contentSig && !st.pending) reconcile(spec, nowDescs, still);
      st.contentSig = contentSig;
      draw();
      return;
    }
    st.sig = sig;
    st.contentSig = contentSig;
    const rand = st.rand;

    if (!playing) {
      const filteredNow = st.finiteEscape ? nowDescs.filter(d => !d.entry?.escape) : nowDescs;
      const descs = [...filteredNow, ...solventFor(spec, filteredNow, st.u)];
      st.parts = descs.map(d => makeParticle(d, rand));
      prepareHomes(st.parts);
      scatter(st.parts);
      st.playing = 0;
      st.pourClock = 0;
      st.pourTotal = 0;
      st.pending = null;
      st.showClock = Infinity; st.tl = null; st.levelShares = null; st.liquidFromProduct = false;
      resetLid();
      draw();
      return;
    }

    // A reaction: lay out "before", then match it to "after".
    const pours = Array.isArray(spec.pours) && spec.pours.length ? spec.pours : null;
    const beforeDescs = describe(spec.before);
    let beforeWater = solventFor(spec, beforeDescs, st.u);
    // Water poured in for the change (sugar into water): it is in the glass before the change, brought by its pour.
    if (pours && spec.solventVia != null && !beforeWater.length) beforeWater = solventFor(spec, nowDescs, st.u);
    const before = [...beforeDescs, ...beforeWater].map(d => makeParticle(d, rand));
    prepareHomes(before);
    scatter(before);
    const doPour = Boolean(spec.pour);
    st.tl = null; st.levelShares = null;
    if (pours) {
      const tl = pourTimeline(pours);
      st.tl = { ...tl, rows: tl.rows.map((r, k) => ({ ...r, tint: pours[k].tint || '#d8d2c4' })) };
      const mouthR = box ? Math.min(hw, hd) * 0.2 : prof.neck * 0.35;
      const byPour = pours.map(() => []);
      for (const p of before) {
        const k = p.solvent ? spec.solventVia : p.entry?.via;
        if (k != null && byPour[k]) byPour[k].push(p);
      }
      byPour.forEach((list, k) => {
        const row = st.tl.rows[k];
        // A solid fills from the floor up; anything else arrives in no particular order.
        for (const p of list) p.order = p.phase === 's' ? p.pos[1] + rand() * 1e-4 : rand();
        list.sort((a, b) => a.order - b.order);
        list.forEach((p, i) => {
          p.arriveAt = row.flowA + ((i + 0.5) / list.length) * (row.flowB - row.flowA) * 0.88;
          p.fallDur = row.kind === 'gas' ? FALL * 2.4 : FALL;
          const ang = rand() * TAU; const rr = rand() * mouthR;
          p.dropTo = [...p.pos];
          p.dropFrom = [rr * Math.cos(ang), mouthY(row.kind), rr * Math.sin(ang)];
          p.pos = [...p.dropFrom];
          p.dropT = -1;
        });
      });
      st.pourClock = 0;
      st.pourTotal = st.tl.reactAt;
      // The liquid comes in with the liquid pours: it starts at what was in the glass already.
      const share = pours.map(pp => (pp.kind === 'liquid' ? (pp.liquidShare ?? 1) : 0));
      const sum = share.reduce((a, b) => a + b, 0);
      st.liquidFromProduct = false;
      if (sum > 0 && st.levelTarget > floor + 0.001) {
        const given = pours.some(pp => pp.liquidShare != null);
        st.levelShares = share.map(v => (given ? v : v / sum));
        const startK = Math.max(0, 1 - st.levelShares.reduce((a, b) => a + b, 0));
        st.level = floor + startK * (st.levelTarget - floor);
        setLiquid(st.level, st.liquidTint, false);
      } else if (sum === 0 && st.levelTarget > floor + 0.001 && !beforeDescs.some(d => d.phase === 'l' || d.phase === 'aq') && !beforeWater.length) {
        // No liquid was poured or present before: the liquid is a reaction product (e.g. H2 + O2 -> H2O(l)), so keep empty until swap().
        st.liquidFromProduct = true;
        st.level = floor;
        setLiquid(floor, st.liquidTint, false);
      }
    } else if (doPour) {
      const mouthR = box ? Math.min(hw, hd) * 0.22 : prof.neck * 0.55;
      const nonSolvent = before.filter(p => !p.solvent);
      const poured = nonSolvent.some(p => p.entry?.poured) ? nonSolvent.filter(p => p.entry?.poured) : nonSolvent.slice(Math.floor(nonSolvent.length / 2));
      for (const p of poured) {
        const ang = rand() * TAU; const rr = rand() * mouthR;
        p.dropTo = [...p.pos];
        p.dropFrom = [rr * Math.cos(ang), top * (0.94 + rand() * 0.04), rr * Math.sin(ang)];
        p.pos = [...p.dropFrom];
        p.dropT = 0;
      }
      st.pourClock = 0.0001;
      st.pourTotal = POUR_DUR;
      if (spec.pourTint) streamMat.color.set(spec.pourTint);
      else streamMat.color.set(st.liquidTint || '#d8d2c4');
    } else {
      st.pourClock = 0;
      st.pourTotal = 0;
    }
    st.showClock = 0;
    const hasFiniteEsc = st.finiteEscape && nowDescs.some(d => d.entry?.escape);
    st.escapeAt = st.pourTotal + MEET + FLY;
    st.escapeDur = ESCAPE_DUR;
    st.showEnd = Math.max(st.tl ? st.tl.doneAt : 0, st.pourTotal + MEET + FLY + GROW + SETTLE, hasFiniteEsc ? st.escapeAt + st.escapeDur : 0);
    st.cloudyAt = st.pourTotal + MEET * 0.6;
    if (st.cloudy) setLiquid(st.level, st.liquidTint, false);
    const afterDescs = [...nowDescs, ...solventFor(spec, nowDescs, st.u)];
    const pool = new Map();
    for (const p of before) { const k = p.solvent ? '~water' : p.key; if (!pool.has(k)) pool.set(k, []); pool.get(k).push(p); }
    const next = []; const made = []; const precip = [];
    for (const d of afterDescs) {
      const k = d.solvent ? '~water' : d.key;
      const q = pool.get(k);
      if (q?.length) {
        const p = q.shift();
        if (p.phase !== d.phase) {
          const prevPhase = p.phase;
          p.phase = d.phase; p.entry = d.entry; p.vel = randomVel(d.phase, rand);
          if (d.phase === 's' && prevPhase !== 's') precip.push(p);
        } else p.entry = d.entry;
        next.push(p);
      } else made.push(d);
    }
    const used = [...pool.values()].flat();
    used.sort((a, b) => a.pos[0] - b.pos[0] || a.pos[2] - b.pos[2]);
    const startOf = p => p.dropTo || p.pos;
    let meets; let links = null;
    if (st.style !== 'crates') {
      // Products are built from the used particles' own atoms (water and crates are never taken apart).
      const donors = used.filter(p => !p.solvent);
      const builds = made.map(d => (d.solvent ? { atoms: [] } : molecule(d.key)));
      const plan = regroupLinks(donors.map(p => ({ atoms: p.mol.atoms, at: startOf(p) })), builds);
      links = plan.links.map(row => row.map(l => (l ? [donors[l[0]], l[1]] : null)));
      meets = plan.centres.map(c => c || pointIn(floor + 0.004, Math.max(floor + 0.004, (st.level > floor + 0.002 ? st.level : top) * 0.8), innerMin * 0.08, rand));
      // Each used particle swims towards the products it feeds, stopping short so the particles meeting there do not sit inside each other.
      const goals = new Map();
      links.forEach((row, i) => { for (const l of row) if (l) { if (!goals.has(l[0])) goals.set(l[0], []); goals.get(l[0]).push(meets[i]); } });
      for (const p of used) {
        const from = startOf(p);
        p.from = [...from];
        const g = goals.get(p);
        if (!g) { p.meet = [...from]; continue; }
        const c = [0, 1, 2].map(i => g.reduce((a, q) => a + q[i], 0) / g.length);
        const dx = from[0] - c[0]; const dy = from[1] - c[1]; const dz = from[2] - c[2];
        const dist = Math.hypot(dx, dy, dz) || 1;
        const stand = Math.min(dist, p.mol.radius * st.u * 1.15);
        p.meet = [c[0] + (dx / dist) * stand, c[1] + (dy / dist) * stand, c[2] + (dz / dist) * stand];
      }
    } else {
      // Crates stand for moles, not particles: they gather in groups and the products grow where they met.
      const groups = made.length ? Array.from({ length: made.length }, () => []) : [];
      used.forEach((p, i) => { if (groups.length) groups[Math.floor((i * groups.length) / used.length)].push(p); });
      meets = groups.map(g => {
        if (!g.length) return pointIn(floor + 0.004, Math.max(floor + 0.004, (st.level > floor + 0.002 ? st.level : top) * 0.8), innerMin * 0.08, rand);
        const c = [0, 0, 0]; for (const p of g) for (let i = 0; i < 3; i++) c[i] += startOf(p)[i] / g.length;
        return c;
      });
      for (const [gi, g] of groups.entries()) for (const p of g) { p.from = [...startOf(p)]; p.meet = meets[gi]; }
      for (const p of used) if (!p.meet) { p.from = [...startOf(p)]; p.meet = [...startOf(p)]; }
    }
    // Precipitating ions swim and collide in small clumps during MEET, then settle to the bottom lattice at swap().
    if (precip.length) {
      const nClumps = Math.max(1, Math.ceil(precip.length / 3));
      const clumps = Array.from({ length: nClumps }, () => []);
      precip.forEach((p, i) => clumps[i % nClumps].push(p));
      for (const cl of clumps) {
        const mid = [0, 0, 0];
        for (const p of cl) for (let i = 0; i < 3; i++) mid[i] += (p.dropTo || p.pos)[i] / cl.length;
        mid[1] = clamp(mid[1], floor + innerMin * 0.16, Math.max(floor + innerMin * 0.2, st.level * 0.72));
        for (const p of cl) { p.from = [...(p.dropTo || p.pos)]; p.meet = [...mid]; }
      }
    }
    st.pending = { made, meets, used, precip, links };
    st.parts = [...next, ...used];
    // Matched particles that change phase head for their new place after meeting.
    for (const p of next) if (p.phase === 's') { p.home = null; p.homeQ = null; }
    st.next = next;
    st.playing = 0.0001;
    draw();
  }

  /**
   * The same set-up with different contents (a burette press, a dial turned a step): particles of a kind that is still there stay where
   * they are; a kind with fewer loses some (they fade), a kind with more gains some (they grow in, in their phase's room).
   */
  function reconcile(spec, nowDescs, still) {
    const rand = st.rand;
    // A regrouping still under way ends where it was going: loose atoms go, the products they were building stand complete.
    st.parts = st.parts.filter(p => !p.fly);
    for (const p of st.parts) p.hold = 0;
    const want = [...nowDescs, ...solventFor(spec, nowDescs, st.u)];
    const pool = new Map();
    for (const p of st.parts) { if (p.dying) continue; const k = `${p.solvent ? '~' : ''}${p.key}|${p.phase}`; if (!pool.has(k)) pool.set(k, []); pool.get(k).push(p); }
    const keep = []; const born = []; const missing = [];
    for (const d of want) {
      const k = `${d.solvent ? '~' : ''}${d.key}|${d.phase}`;
      const q = pool.get(k);
      if (q?.length) { const p = q.shift(); p.entry = d.entry; keep.push(p); continue; }
      missing.push(d);
    }
    // A particle of the same kind in another phase changes phase where it stands (ice melting, water boiling) instead of fading out.
    const spare = [...pool.values()].flat();
    for (const d of missing) {
      const i = spare.findIndex(p => p.key === d.key && p.solvent === Boolean(d.solvent));
      if (i >= 0) {
        const [p] = spare.splice(i, 1);
        p.phase = d.phase; p.entry = d.entry; p.vel = randomVel(d.phase, rand); p.home = null; p.homeQ = null; p.leaving = false;
        p.escape = Boolean(d.entry?.escape);
        keep.push(p);
        continue;
      }
      const p = makeParticle(d, rand);
      if (!still) p.grow = 0;
      born.push(p);
    }
    const gone = spare;
    for (const p of gone) p.dying = still ? 1 : 0.0001;
    const all = [...keep, ...born];
    prepareHomes(all);
    for (const p of born) {
      if (p.phase === 's') { p.pos = [...p.home]; continue; }
      const [y0, y1] = roomOf(p);
      const m = p.mol.radius * st.u;
      p.pos = pointIn(y0 + m, Math.max(y0 + m, y1 - m), m, rand);
    }
    for (const p of keep) if (p.phase === 's' && p.home) { p.from = [...p.pos]; p.fromQ = p.quat.clone(); p.settle = still ? 1 : 0; if (still) p.pos = [...p.home]; }
    st.parts = still ? all : [...all, ...gone];
  }

  /** The moment reactants meet: they go, the products appear, and every solid particle is given its place. */
  function swap() {
    const rand = st.rand;
    const { made, meets, used, precip = [], links = null } = st.pending;
    const born = made.map((d, i) => { const p = makeParticle(d, rand, meets[i]); p.grow = 0; return p; });
    for (const p of precip) { p.meet = null; }
    const flyers = [];
    if (links) {
      // The bonds of each used particle break: its atoms become loose balls where they stood, each flying to its place in a product.
      const at = (p, ai, k) => { v.set(p.mol.atoms[ai].x * k, p.mol.atoms[ai].y * k, p.mol.atoms[ai].z * k).applyQuaternion(p.quat); return [p.pos[0] + v.x, p.pos[1] + v.y, p.pos[2] + v.z]; };
      const kOf = p => st.u * (p.entry?.scale ?? 1);
      const sizeOf = (p, ai) => p.mol.atoms[ai].r * (p.mol.single ? 1.15 : 1.05);
      const taken = new Set();
      born.forEach((b, i) => {
        const row = links[i] || [];
        const full = row.length > 0 && row.every(Boolean);
        if (full) { b.grow = 1; b.hold = FLY; } else if (row.some(Boolean)) b.hold = FLY;
        row.forEach((l, j) => {
          if (!l) return;
          const [src, ai] = l;
          taken.add(`${used.indexOf(src)}|${ai}`);
          flyers.push(loose(src.mol.atoms[ai], at(src, ai, kOf(src)), sizeOf(src, ai) * kOf(src), b, j));
        });
      });
      // An atom with no place in any product fades where it stood.
      used.forEach((p, ui) => {
        if (p.solvent) return;
        p.mol.atoms.forEach((a, ai) => {
          if (taken.has(`${ui}|${ai}`)) return;
          const f = loose(a, at(p, ai, kOf(p)), sizeOf(p, ai) * kOf(p), null, -1);
          f.dying = 0.0001;
          flyers.push(f);
        });
      });
      for (const p of used) { p.meet = null; p.dying = p.solvent ? 0.0001 : 1; }
    } else for (const p of used) { p.meet = null; p.dying = 0.0001; }
    const all = [...st.next, ...born];
    const homesBefore = new Map(all.filter(p => p.phase === 's' && p.home).map(p => [p, p.home]));
    prepareHomes(all);
    for (const p of all) if (p.phase === 's') {
      if (!homesBefore.has(p) || homesBefore.get(p) !== p.home) { p.from = [...p.pos]; p.fromQ = p.quat.clone(); p.settle = 0; }
    }
    st.parts = [...all, ...used.filter(p => p.dying < 1), ...flyers];
    st.pending = null;
  }

  /** A loose atom flying from where its bond broke to place `j` of product `to` (null: it has no place and only fades). */
  function loose(atom, pos, size, to, j) {
    const p = {
      key: `atom:${atom.el}`, phase: 'g', entry: null, solvent: false, escape: false, fly: { t: 0, from: [...pos], size, to, j },
      mol: { atoms: [{ ...atom, x: 0, y: 0, z: 0 }], bonds: [], radius: atom.r, charge: 0, single: false },
      pos: [...pos], vel: [0, 0, 0], quat: new THREE.Quaternion(), seed: 0, spinAxis: [0, 1, 0],
      age: 0, grow: 1, settle: 1, home: null, homeQ: null, from: null, fromQ: null, meet: null, dying: 0, leaving: false
    };
    return p;
  }

  /** Where place `j` of product `b` is now, and the size of the ball there. */
  function placeOf(b, j) {
    const a = b.mol.atoms[j]; const k = st.u * (b.entry?.scale ?? 1);
    v.set(a.x * k, a.y * k, a.z * k).applyQuaternion(b.quat);
    return { pos: [b.pos[0] + v.x, b.pos[1] + v.y, b.pos[2] + v.z], size: a.r * k * (b.mol.single ? 1.15 : 1.05) };
  }

  /** Where the lid stands while the glass is open for a pour: lifted, then set aside behind the glass. */
  function resetLid() { lid.position.copy(lidHome); }
  function placeLid() {
    if (!st.sealed || !st.tl || !st.tl.rows.length) { resetLid(); return; }
    const first = st.tl.rows[0]; const last = st.tl.rows[st.tl.rows.length - 1];
    const t = st.showClock;
    const k = Number.isFinite(t) ? ease((t - first.t0 - first.pre) / 0.35) * (1 - ease((t - last.flowB - 0.4) / 0.35)) : 0;
    lid.position.set(lidHome.x, lidHome.y + h * 0.3 * ease(k * 2), lidHome.z - (box ? d : prof.R * 2) * 0.9 * ease(k * 2 - 1));
  }

  /** The liquid during a pour: each liquid pour raises it by its share while it pours; it clouds once a solid has formed. */
  function placeLiquid() {
    let lv = st.level;
    if (st.levelShares && st.tl) {
      let k = Math.max(0, 1 - st.levelShares.reduce((a, b) => a + b, 0));
      st.tl.rows.forEach((r, i) => { k += st.levelShares[i] * clamp((st.showClock - r.flowA) / (r.flowB - r.flowA), 0, 1); });
      lv = floor + (Math.round(k * 200) / 200) * (st.levelTarget - floor);
      st.level = lv;
      st.gasFloor = Math.max(st.gasFloor, lv);
    } else if (st.liquidFromProduct) {
      const k = ease(clamp((st.showClock - (st.pourTotal + MEET + FLY)) / (GROW + 0.35), 0, 1));
      lv = floor + (Math.round(k * 200) / 200) * (st.levelTarget - floor);
      st.level = lv;
      st.gasFloor = Math.max(st.gasFloor, lv);
    }
    setLiquid(lv, st.liquidTint, st.cloudy && st.showClock >= st.cloudyAt);
  }

  function tick(dt, still) {
    if (st.driven) return;
    if (still) {
      if (st.pending) { swap(); finish(); }
      if (Number.isFinite(st.showClock)) finish();
      draw(); return;
    }
    dt = Math.min(0.05, Math.max(0, dt));
    st.clock += dt;
    if (st.pourClock > 0 && st.pourClock < POUR_DUR) st.pourClock += dt;
    if (Number.isFinite(st.showClock)) {
      st.showClock += dt;
      placeLiquid();
      placeLid();
      if (st.showClock >= st.showEnd + 1) { st.showClock = Infinity; st.levelShares = null; }
    }
    if (st.pending) {
      st.playing += dt;
      if (st.playing >= (st.pourTotal || 0) + MEET) swap();
    }
    if (st.finiteEscape && Number.isFinite(st.showClock) && st.showClock >= st.escapeAt + st.escapeDur) {
      for (const p of st.parts) if (p.escape && !st.sealed) p.dying = Math.max(p.dying, 0.0001);
    }
    for (const p of st.parts) if (p.dying) p.dying += dt / FADE;
    if (st.parts.some(p => p.dying >= 1 || (p.fly && p.fly.to && !(p.fly.to.hold > 0)))) st.parts = st.parts.filter(p => !(p.dying >= 1) && !(p.fly && p.fly.to && !(p.fly.to.hold > 0)));
    step(dt);
    draw();
  }

  /** Reduced motion: jump straight to the end of a reaction. */
  function finish() {
    st.pourClock = 0;
    st.showClock = Infinity;
    st.levelShares = null;
    st.liquidFromProduct = false;
    st.level = st.levelTarget;
    setLiquid(st.level, st.liquidTint, st.cloudy);
    resetLid();
    cloudGroup.visible = false;
    st.parts = st.parts.filter(p => !p.dying && !p.fly && !(st.finiteEscape && p.escape && !st.sealed));
    for (const p of st.parts) p.hold = 0;
    for (const p of st.parts) { if (p.dropTo && p.dropT != null && p.dropT < 1) p.pos = [...p.dropTo]; p.dropT = 1; p.meet = null; p.grow = 1; if (p.phase === 's' && p.home) { p.settle = 1; p.pos = [...p.home]; p.quat.copy(p.homeQ); } }
  }

  /* --- driven: a bench painter places every particle --- */

  const plain = new Map();
  /** A plain ball (a particle the bench draws as a dot of no particular species): its radius in ångström at the vessel's scale. */
  const plainMol = (colour, rA) => {
    const k = `${colour}|${rA.toFixed(3)}`;
    let m = plain.get(k);
    if (!m) { m = { key: `@${k}`, atoms: [{ el: '', x: 0, y: 0, z: 0, r: rA, colour }], bonds: [], radius: rA, charge: 0, single: true }; plain.set(k, m); }
    return m;
  };
  const euler = new THREE.Euler();

  /** Move a point inside the glass, `m` metres from the walls (for a painter's particle that falls on the glass). */
  function fit(pt, m) {
    pt[1] = clamp(pt[1], floor + m, top - m);
    if (box) { pt[0] = clamp(pt[0], -(hw - m), hw - m); pt[2] = clamp(pt[2], -(hd - m), hd - m); return pt; }
    const R = Math.max(0, inner(pt[1]) - m); const r = Math.hypot(pt[0], pt[2]);
    if (r > R) { pt[0] *= R / r; pt[2] *= R / r; }
    return pt;
  }

  /**
   * Show particles a bench painter has placed this frame, instead of the vessel's own motion (the counts and every move stay the
   * painter's). `list`: [{ key?, colour?, r?, pos: [x, y, z], spin?, solvent? }] — `key` a species drawn as its molecule, else a plain ball
   * of `colour` and radius `r` metres. `spin` is how fast it turns (radians a second; a solid's is 0); `quat` [x, y, z, w] holds it at
   * one turn instead. `look` sets liquid and lid.
   */
  function drive(list, clock = 0, look = {}) {
    st.driven = true;
    st.atomLabels = Boolean(look.atomLabels);
    if (look.showLabels != null) st.showLabels = Boolean(look.showLabels);
    st.pending = null;
    st.sealed = Boolean(look.sealed); lid.visible = st.sealed;
    setPiston(look.piston, look.rod === false); setWeights(look.weights || 0); if (look.piston != null) setPlunger(Boolean(look.clearPiston));
    if (look.unit) st.u = look.unit;
    const lv = look.liquid?.level != null ? floor + clamp(look.liquid.level, 0, 0.95) * (top - floor) : floor;
    st.level = lv;
    liquidDeep = Boolean(look.liquid?.deep);
    setLiquid(lv, look.liquid?.tint || WATER_TINT, Boolean(look.liquid?.cloudy));
    const parts = st.parts;
    parts.length = Math.min(parts.length, list.length);
    list.forEach((e, i) => {
      let p = parts[i];
      if (!p || !p.driven) { p = { driven: true, quat: new THREE.Quaternion(), grow: 1, dying: 0, leaving: false, phase: 'l' }; parts[i] = p; }
      p.mol = e.key ? molecule(e.key) : plainMol(e.colour || '#b8afa0', Math.max(0.05, (e.r || 0.004) / st.u));
      p.key = p.mol.key; p.label = e.label || ''; p.solvent = Boolean(e.solvent); p.phase = e.phase || 'l'; p.mark = Boolean(e.mark); p.tint = e.key && e.tint ? e.tint : null;
      p.pos = fit([...e.pos], p.mol.radius * st.u * 0.7);
      const a = ((e.id != null ? e.id : i) * 2.399963) % TAU; const w = e.spin ?? 0.6;
      // `quat`: a molecule the painter has turned to face a particular way (two molecules lined up to react) keeps that turn.
      if (e.quat) { p.quat.set(e.quat[0], e.quat[1], e.quat[2], e.quat[3]); return; }
      euler.set(a + clock * w * 0.7, a * 1.7 + clock * w, a * 0.6 + clock * w * 0.4);
      p.quat.setFromEuler(euler);
    });
    draw();
  }

  /** Every particle's place, radius and phase (for checks). */
  function snapshot() {
    // `inFlight`: still in its container or falling from it (above the mouth, not yet in the glass).
    return st.parts.map(p => ({ key: p.key, phase: p.phase, pos: [...p.pos], r: p.mol.radius * st.u, solvent: p.solvent, dying: p.dying > 0, inFlight: p.dropT != null && p.dropT < 1, waiting: p.dropT != null && p.dropT < 0 }));
  }

  return {
    group, set, tick, snapshot, drive,
    /** The inside of the glass: floor and mouth heights and the room across (metres), for a dress that places particles. */
    room: { floor, top, half: box ? [hw, hd] : null, radiusAt: y => (box ? Math.min(hw, hd) : inner(y)) },
    /** How many balls (atoms) and sticks are drawn now. */
    get drawn() { return { balls: balls?.count ?? 0, sticks: sticks?.count ?? 0, labels: labelPool.filter(sp => sp.visible).length }; },
    get labelSpecs() { return lastLabelList; },
    get unit() { return st.u; },
    get level() { return st.level; },
    /** The pour-and-reaction clock (seconds since Run; Infinity when nothing is being shown) and whether it is still under way. */
    get showClock() { return st.showClock; },
    get busy() { return showing(); },
    /** Progress (0..1) of a finite gas-evolution reaction (null when not a finite-escape glass). */
    get gasProgress() {
      if (!st.finiteEscape) return null;
      if (!Number.isFinite(st.showClock)) return 1;
      return clamp((st.showClock - st.escapeAt) / st.escapeDur, 0, 1);
    },
    /** The pours' timeline being shown, or null. */
    get timeline() { return st.tl; },
    /** Where a container of this kind holds its mouth to pour, in the glass's own frame. */
    mouth: kind => [0, mouthY(kind), 0],
    inside: (pt, margin = 0) => {
      if (pt[1] < -margin || pt[1] > top + margin) return false;
      if (box) return Math.abs(pt[0]) <= hw + margin && Math.abs(pt[2]) <= hd + margin;
      return Math.hypot(pt[0], pt[2]) <= inner(clamp(pt[1], 0, h)) + margin;
    },
    dims: { w, d, h, shape }
  };
}

/** The phase word a bench may use for a state symbol: `(s)`, `solid`, `aq`… → 's' | 'l' | 'aq' | 'g'. */
export function phaseOf(text) {
  const t = String(text || '').toLowerCase().replace(/[()]/g, '');
  if (t === 'aq' || t.startsWith('dis') || t === 'in water') return 'aq';
  if (t === 'g' || t.startsWith('gas') || t.startsWith('vap')) return 'g';
  if (t === 'l' || t.startsWith('liq')) return 'l';
  return 's';
}

export { splitCharge, isMetal };

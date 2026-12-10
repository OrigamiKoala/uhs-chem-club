/**
 * verify-vessels.mjs — the 3D reaction kit (`src/learn/engine/vessel3d.js`, `molecules3d.js`, `table/kits/vessel-dress.js`).
 *
 *   1. Every species the kit can be asked for has a sound shape: bonds 0.6–3.0 Å, no two atoms on top of each other, and the atoms the
 *      formula names (a fixed list, plus every species any live bench puts in glass).
 *   2. For every live stage whose fixtures stand glassware (a `vessels-3d` dress), headless THREE: the dress builds, syncs and ticks;
 *      every particle stays finite and inside its glass (a gas leaving an open glass is let go); a solid's particles stand still on
 *      their places once settled; the key is pressed where it can be and the reaction played to its end the same way.
 *      A glass that is poured into (`pours`) starts with none of the poured particles showing, has them all in by the time the
 *      reaction starts, and takes at least as long as its pours' timeline (a pour is slow enough to follow, and a powder with its
 *      water is poured within 8 s).
 *   3. Bellows' particle field draws each gas as its molecule; Lanternfall's cuvette holds one ion per drop and a sealed one none.
 * Prints how many glasses each world stands.
 */

import { installUiStub } from './lib/ui-stub.mjs';

installUiStub();
const THREE = await import('three');
const { allQuests } = await import('../src/learn/curriculum.js');
const MODEL = await import('../src/learn/table/model.js');
const { getKit } = await import('../src/learn/table/kits/index.js');
const { fixtureLayout } = await import('../src/learn/table/layout.js');
const M = await import('../src/learn/engine/molecules3d.js');

let failures = 0;
const fail = m => { console.log(`  FAIL ${m}`); failures++; };
const ok = m => console.log(`  ok   ${m}`);

console.log('\nVessels — glassware and molecules at 3D On\n');

/* 1. shapes */
const FIXED = ['H2', 'O2', 'N2', 'Cl2', 'H2O', 'CO2', 'CO', 'NH3', 'CH4', 'SO2', 'SO3', 'NO2', 'O3', 'HCl', 'H2O2', 'C2H4', 'C2H2', 'C2H6',
  'C3H8', 'C8H18', 'CH3OH', 'C2H5OH', 'CH3COOH', 'C6H12O6', 'C12H22O11', 'C6H10O5', 'H2SO4', 'HNO3', 'H3PO4', 'P4', 'S8', 'NO3-', 'SO4 2-',
  'CO3 2-', 'PO4 3-', 'OH-', 'NH4+', 'H3O+', 'CH3COO-', 'Na+', 'Cl-', 'Fe 3+', 'Fe', 'Ar'];
const species = new Set(FIXED);
const checkShapes = () => {
  let bad = 0;
  for (const s of species) {
    const probs = M.geometryProblems(s);
    if (probs.length) { fail(`${s}: ${probs.join('; ')}`); bad++; }
  }
  return bad;
};

/* 1b. A reaction is built from the reactants' own atoms: every product place is filled by an atom of the same element, and no atom is
   used twice, for the balanced reactions the benches play; and a played glass flies exactly that many loose atoms. */
{
  const { regroupLinks, createVessel } = await import('../src/learn/engine/vessel3d.js');
  const cases = [
    [['H2', 'H2', 'O2'], ['H2O', 'H2O']],
    [['CH4', 'O2', 'O2'], ['CO2', 'H2O', 'H2O']],
    [['N2', 'H2', 'H2', 'H2'], ['NH3', 'NH3']],
    [['H+', 'OH-'], ['H2O']],
    [['C3H8', 'O2', 'O2', 'O2', 'O2', 'O2'], ['CO2', 'CO2', 'CO2', 'H2O', 'H2O', 'H2O', 'H2O']]
  ];
  let bad = 0;
  for (const [lhs, rhs] of cases) {
    const used = lhs.map((f, i) => ({ atoms: M.molecule(f).atoms, at: [i, 0, 0] }));
    const made = rhs.map(f => M.molecule(f));
    const { links } = regroupLinks(used, made);
    const seen = new Set();
    links.forEach((row, i) => row.forEach((l, j) => {
      if (!l) { bad++; fail(`regroup ${lhs.join(' + ')}: ${rhs[i]} place ${j} has no atom`); return; }
      const k = l.join('|');
      if (seen.has(k)) { bad++; fail(`regroup ${lhs.join(' + ')}: atom ${k} used twice`); }
      seen.add(k);
      if (used[l[0]].atoms[l[1]].el !== made[i].atoms[j].el) { bad++; fail(`regroup ${lhs.join(' + ')}: element mismatch`); }
    }));
  }
  const v = createVessel(THREE, { shape: 'beaker', w: 0.08, d: 0.08, h: 0.1 });
  v.set({ before: [{ f: 'H2', phase: 'g', n: 2 }, { f: 'O2', phase: 'g', n: 1 }], contents: [{ f: 'H2O', phase: 'g', n: 2 }], play: true, sig: 'rg' });
  let peak = 0;
  for (let k = 0; k < 60 * 8; k++) {
    v.tick(1 / 60, false);
    let n = 0; v.group.traverse(o => { if (o.isInstancedMesh && o.geometry.type === 'SphereGeometry' && o.count > n) n = o.count; });
    peak = Math.max(peak, n);
  }
  if (peak > 6 + 1) { bad++; fail(`regroup play: ${peak} balls drawn at once for 6 atoms`); }
  if (!bad) ok(`${cases.length} reactions regroup atom for atom; a played glass never draws more balls than atoms`);
}

/* 2. benches */
const MAT = new THREE.MeshStandardMaterial();
const mockC = (f, scale = 0.012) => ({
  THREE, scale, mats: new Proxy({}, { get: () => MAT }), own: m => m, skin: 'unit07', box: fixtureLayout(f).box, ground: 0,
  toPlate: u => ({ x: u.x * scale, z: u.y * scale })
});

function audit(label, dress, still = false) {
  let n = 0;
  for (const [key, rec] of dress.userData.vessels) {
    if (!rec.v.group.visible) continue;
    n++;
    for (const p of rec.v.snapshot()) {
      if (p.dying || p.inFlight) continue;
      species.add(p.key);
      if (!p.pos.every(Number.isFinite)) { fail(`${label}: ${key} has a ${p.key} that is not a number`); return n; }
      const leaving = p.phase === 'g' && p.pos[1] > rec.v.dims.h;
      if (!leaving && !rec.v.inside(p.pos, p.r * 0.5)) { fail(`${label}: ${key} has a ${p.key} (${p.phase}) outside its glass at ${p.pos.map(x => x.toFixed(3))}`); return n; }
    }
    const specs = rec.v.labelSpecs || [];
    if (specs.length) {
      const unique = new Set(specs.map(s => s.text));
      if (unique.size !== specs.length) fail(`${label}: ${key} has duplicate molecule labels (${specs.map(s => s.text).join(', ')})`);
      const tiny = specs.find(s => s.lw < 0.036);
      if (tiny) fail(`${label}: ${key} label "${tiny.text}" is too small (${tiny.lw.toFixed(4)} m)`);
    }
    if (still) {
      const a = rec.v.snapshot().filter(p => p.phase === 's');
      rec.v.tick(1 / 60, true);
      const b = rec.v.snapshot().filter(p => p.phase === 's');
      if (a.some((p, i) => b[i] && Math.hypot(p.pos[0] - b[i].pos[0], p.pos[1] - b[i].pos[1], p.pos[2] - b[i].pos[2]) > 1e-9)) fail(`${label}: ${key}'s solid moves with reduced motion on`);
    }
  }
  return n;
}

/** Seat a jar from the table in each empty seat of a pot (sample jar, reagent jar or solution jar). True when one was seated. */
const SEAT_KINDS = { changepot: ['cjar'], reactor: ['jar'], ionpot: ['sol'] };
function seatEmpty(t, f) {
  const kinds = SEAT_KINDS[f.kind];
  if (!kinds) return false;
  const seats = [f.props.seat, ...(f.props.ins || [])].filter(Boolean);
  let any = false;
  for (const sid of seats) {
    if (Object.values(t.pieces).some(p => p.zone === `slot:${sid}`)) continue;
    const free = Object.values(t.pieces).find(p => kinds.includes(p.kind) && !p.hidden && !String(p.zone || '').startsWith('slot:') && !p.props?.catchFor && !p.props?.rxnJar);
    if (!free) continue;
    free.zone = `slot:${sid}`;
    any = true;
  }
  return any;
}

/** Play a pressed key's pours and reaction to their end, checking the pour's order and pace on the way. */
function checkPours(label, vg, g) {
  const recs = [...vg.userData.vessels.values()].filter(r => r.v.group.visible);
  const poured = recs.filter(r => r.v.timeline);
  for (const rec of poured) {
    const early = rec.v.snapshot().filter(p => p.inFlight && !p.waiting);
    if (early.length) fail(`${label}: ${early.length} poured particles are falling before any container has moved`);
  }
  const dt = 1 / 60;
  let t = 0;
  const reacted = new Set();
  while (t < 60 && recs.some(r => r.v.busy)) {
    g.userData.tick?.(dt, false);
    t += dt;
    for (const rec of poured) {
      const tl = rec.v.timeline;
      if (!tl || reacted.has(rec) || rec.v.showClock < tl.reactAt) continue;
      reacted.add(rec);
      const left = rec.v.snapshot().filter(p => p.waiting);
      if (left.length) fail(`${label}: ${left.length} particles are still in their container when the reaction starts`);
    }
  }
  for (const rec of poured) {
    const tl = rec.v.timeline;
    if (tl && t + 1e-6 < tl.reactAt) fail(`${label}: the glass finished in ${t.toFixed(1)} s, before its pours (${tl.reactAt.toFixed(1)} s)`);
    if (tl && tl.rows.some(r => r.flowB - r.flowA < 1.2)) fail(`${label}: a pour empties in under 1.2 s (too fast to follow)`);
    // A powder and its water: all poured within 8 s of the key.
    if (tl && tl.rows.length === 2 && tl.rows[0].kind === 'powder' && tl.rows[1].kind === 'liquid' && tl.rows[1].flowB > 8) fail(`${label}: the powder and the water take ${tl.rows[1].flowB.toFixed(1)} s to pour (8 s at most)`);
  }
  if (recs.some(r => r.v.busy)) fail(`${label}: the glass is still busy after 60 s`);
  // A few more frames: the containers finish going back.
  for (let k = 0; k < 120; k++) g.userData.tick?.(dt, false);
  if (poured.length) pouredGlasses++;
}
let pouredGlasses = 0;

const perWorld = new Map();
for (const q of allQuests().filter(x => x.status === 'live')) {
  const skin = q.key.match(/unit\d+/)?.[0];
  const mod = await q.module();
  for (const [i, stg] of (mod.STAGES || []).entries()) {
    if (!stg.table) continue;
    let t;
    try { t = MODEL.createTable(stg.table, stg.title); } catch { continue; }
    const kit = getKit(t.kit);
    if (!kit?.dress3d) continue;
    for (const f of Object.values(t.fixtures)) {
      let g;
      // Another kit's dress may need the live table's parts; only the glassware dresses are this check's business.
      try { g = kit.dress3d(f, t, mockC(f)); } catch { continue; }
      // The glass may be the whole dress or one part of it (a kit's own solids beside it).
      let vg = null;
      g?.traverse?.(o => { if (!vg && o.name === 'vessels-3d' && o.userData?.vessels) vg = o; });
      if (!vg) continue;
      const label = `${q.key} stage ${i + 1} ${f.kind}`;
      try {
        g.userData.sync?.(f, t);
        for (let k = 0; k < 90; k++) g.userData.tick?.(1 / 60, false);
        let n = audit(label, vg);
        // Press the key where the bench can be run as it stands, and play the reaction through. A seat left empty for the player is
        // given a jar from the table first, so the pour from it is played too.
        let row = f.noRun ? null : kit.run?.(t, f.id);
        if (row?.noop && seatEmpty(t, f)) { g.userData.sync?.(t.fixtures[f.id], t); row = kit.run?.(t, f.id); }
        if (row && !row.noop && row.label) {
          t.recorder.rows.push({ x: row.x ?? 0, y: row.y ?? 0, label: row.label });
          g.userData.sync?.(t.fixtures[f.id], t);
          checkPours(`${label} after its key`, vg, g);
          n = Math.max(n, audit(`${label} after its key`, vg, true));
        }
        const w = perWorld.get(skin) || { glasses: 0, kinds: new Set() };
        w.glasses += n; w.kinds.add(f.kind);
        perWorld.set(skin, w);
      } catch (e) { fail(`${label}: ${e.stack?.split('\n').slice(0, 3).join(' | ')}`); }
    }
  }
}

/* 2b. A container that pours never sinks below the glass's rim over the glass, tips well past level, and is back at rest after. */
{
  const { buildLabContainer3d } = await import('../src/learn/table/kits/pot-props3d.js');
  const { poseContainer } = await import('../src/learn/table/kits/pour-show.js');
  const { pourTimeline } = await import('../src/learn/engine/pour-timeline.js');
  const s = 0.012; const glassR = 0.096; const rim = 0.17;
  let bad = 0; let n = 0;
  for (const shape of ['jar', 'bottle', 'flask', 'gas']) for (const kind of ['powder', 'liquid', 'gas']) for (const title of ['', 'Label']) {
    const cont = buildLabContainer3d({ hw: 8.5 * s, hh: 6.6 * s, own: m => m, paint: () => new THREE.Mesh() }, { shape, fillKind: kind, title });
    const rig = cont.userData.pourRig;
    const row = pourTimeline([{ kind }]).rows[0];
    const anchor = new THREE.Vector3(0.4, rim + (kind === 'gas' ? 0.002 : 0.027), 0.05);
    const v = new THREE.Vector3();
    let low = Infinity; let maxTip = 0;
    for (let t = 0; t <= row.end + 0.2; t += 1 / 60) {
      poseContainer(rig, t, row, anchor, glassR);
      cont.updateMatrixWorld(true);
      maxTip = Math.max(maxTip, 2 * Math.acos(Math.min(1, Math.abs(rig.body.quaternion.w))));
      rig.body.traverse(o => {
        if (!o.isMesh || !o.visible) return;
        const pa = o.geometry.attributes.position;
        for (let i = 0; i < pa.count; i += 2) { v.fromBufferAttribute(pa, i); o.localToWorld(v); if (Math.hypot(v.x - 0.4, v.z - 0.05) < glassR) low = Math.min(low, v.y); }
      });
    }
    n++;
    const tag = `${shape} pouring ${kind}${title ? ' (labelled)' : ''}`;
    if (low < rim - 1e-4) { fail(`${tag}: dips ${((rim - low) * 1000).toFixed(1)} mm below the glass's rim`); bad++; }
    if (maxTip < 1.9) { fail(`${tag}: tips only ${(maxTip * 57.3).toFixed(0)}°`); bad++; }
    const p = rig.body.position; const q = rig.body.quaternion;
    if (Math.hypot(p.x, p.y, p.z - rig.bodyZ) > 1e-6 || Math.abs(Math.abs(q.w) - 1) > 1e-6) { fail(`${tag}: is not back at rest after its pour`); bad++; }
  }
  if (!bad) ok(`${n} containers pour clear of the glass's rim, tip past level and come back to rest`);
}

/* 3. Bellows' gases are their molecules: every gas the planner knows builds one ball per atom per particle, all finite. */
{
  const { ParticleField } = await import('../src/learn/engine/gas-particles.js');
  const { GASES } = await import('../src/learn/engine/gasdata.js');
  let bad = 0;
  for (const key of Object.keys(GASES)) {
    species.add(key);
    const field = new ParticleField({ own: m => m, kinds: [{ shape: 'circle', color: 0xffffff }], cap: 24 });
    field.set({ box: { x0: -0.05, x1: 0.05, y0: 0, y1: 0.05, z0: -0.03, z1: 0.03 }, radius: 0.005, groups: [{ count: 10, speeds: Array(10).fill(400), species: key }] });
    for (let k = 0; k < 30; k++) field.tick(1 / 60, false);
    const k0 = field.kinds[0];
    const want = 10 * M.molecule(key).atoms.length;
    const arr = k0.balls?.instanceMatrix.array || [];
    if (!k0.balls || k0.balls.count !== want) { fail(`Bellows ${key}: ${k0.balls?.count ?? 0} balls for 10 particles, want ${want}`); bad++; }
    else if (!Array.from(arr.slice(0, want * 16)).every(Number.isFinite)) { fail(`Bellows ${key}: a ball is not a number`); bad++; }
  }
  if (!bad) ok(`Bellows: ${Object.keys(GASES).length} gases stand as their molecules`);
}

/* 4. Lanternfall's cuvette holds one coloured ion per drop; a sealed one holds none. */
{
  const kit = getKit('cuvette');
  const mat = new THREE.MeshStandardMaterial();
  const c = { hw: 0.03, hh: 0.03, s: 0.003, mats: new Proxy({}, { get: () => mat }), own: m => m, paint: () => new THREE.Mesh(), label: () => new THREE.Group(), face: () => mat };
  const balls = p => { const g = kit.piece3d(p, {}, c); for (let k = 0; k < 30; k++) g.userData.tick?.(1 / 60, false); let n = 0; g.traverse(o => { if (o.isInstancedMesh && o.geometry.type === 'SphereGeometry') n += o.count; }); return n; };
  const per = M.molecule('Cu(H2O)6 2+').atoms.length;
  const four = balls({ id: 'a', kind: 'cuvette', label: 'A', props: { drops: 4, solute: 'cuso4' } });
  const sealed = balls({ id: 'b', kind: 'cuvette', label: 'B', props: { sealed: true, conc: 0.004, solute: 'cuso4' } });
  four === 4 * per && sealed === 0 ? ok(`cuvette: 4 drops stand ${four} balls (four copper ions); a sealed cuvette none`) : fail(`cuvette: 4 drops stand ${four} balls (want ${4 * per}); sealed stands ${sealed} (want 0)`);
}

/* 5. Kettle substance jars are 3D containers (not flat cards), and no fixture with visible dials collides via props.top. */
{
  const potKit = getKit('pot');
  const mat = new THREE.MeshStandardMaterial();
  const c = { hw: 0.03, hh: 0.03, s: 0.003, mats: new Proxy({}, { get: () => mat }), own: m => m, paint: () => new THREE.Mesh(), label: () => new THREE.Group(), face: () => mat };
  const samples = [
    { id: 's', kind: 'sol', label: 'KI', props: { cat: 'K', an: 'I' } },
    { id: 'j', kind: 'jar', label: 'H2', props: { species: 'H2', grams: 4 } },
    { id: 'c', kind: 'cjar', label: 'Ice', props: { case: 'ice' } },
    { id: 'g', kind: 'gjar', label: 'Gas A', props: { gas: ['CO2'], filled: true } },
    { id: 'i', kind: 'indicator', label: 'Litmus', props: { indicator: 'litmus' } }
  ];
  let badJars = 0;
  for (const p of samples) {
    const g = potKit.piece3d?.(p, { pieces: {}, fixtures: {} }, c);
    if (!g) { fail(`Kettle ${p.kind}: missing 3D container piece3d`); badJars++; continue; }
    const lay = g.userData?.containerLayout;
    if (!lay || lay.plaqueMinZ <= lay.bodyMaxZ) {
      fail(`Kettle ${p.kind}: container body overlaps its own nameplate (bodyMaxZ=${lay?.bodyMaxZ?.toFixed(4)}, plaqueMinZ=${lay?.plaqueMinZ?.toFixed(4)})`);
      badJars++;
    } else if (lay.plaqueMaxZ > lay.hh + 1e-6) {
      fail(`Kettle ${p.kind}: nameplate extends past piece footprint (plaqueMaxZ=${lay.plaqueMaxZ.toFixed(4)} > hh=${lay.hh.toFixed(4)})`);
      badJars++;
    }
  }
  if (!badJars) ok(`Kettle: all ${samples.length} substance container piece kinds build 3D containers with non-overlapping nameplates`);

  let badDials = 0;
  for (const q of allQuests().filter(x => x.status === 'live')) {
    const mod = await q.module();
    for (const [i, stg] of (mod.STAGES || []).entries()) {
      if (!stg.table) continue;
      let t;
      try { t = MODEL.createTable(stg.table, stg.title); } catch { continue; }
      for (const f of Object.values(t.fixtures || {})) {
        const visDials = Object.keys(f.dials || {}).filter(n => !f.props?.hidden?.includes(n));
        if (visDials.length && typeof f.props?.top === 'number' && f.props.top > 12 && f.props.top < 25 && !['kspform', 'wells'].includes(f.kind)) {
          fail(`${q.key} stage ${i + 1} ${f.kind}: props.top (${f.props.top}) shifts dial down over content — use props.ctop`);
          badDials++;
        }
      }
    }
  }
  if (!badDials) ok('dial layout: no fixture with visible dials collides via props.top');
}

const badShapes = checkShapes();
if (!badShapes) ok(`${species.size} species have sound shapes`);
for (const [skin, w] of [...perWorld].sort()) ok(`${skin}: ${w.glasses} glasses across stages — ${[...w.kinds].join(', ')}`);
if (pouredGlasses) ok(`${pouredGlasses} keys pour from containers before the reaction plays`);
else fail('no key pours from a container: the slow pour is not reached by any bench');
if (!perWorld.size) fail('no bench stands any glassware');

console.log(failures ? `\n${failures} failure(s)\n` : '\nAll vessel checks passed.\n');
process.exit(failures ? 1 : 0);

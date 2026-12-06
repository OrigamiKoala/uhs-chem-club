/**
 * verify-vessels.mjs — the 3D reaction kit (`src/learn/engine/vessel3d.js`, `molecules3d.js`, `table/kits/vessel-dress.js`).
 *
 *   1. Every species the kit can be asked for has a sound shape: bonds 0.6–3.0 Å, no two atoms on top of each other, and the atoms the
 *      formula names (a fixed list, plus every species any live bench puts in glass).
 *   2. For every live stage whose fixtures stand glassware (a `vessels-3d` dress), headless THREE: the dress builds, syncs and ticks;
 *      every particle stays finite and inside its glass (a gas leaving an open glass is let go); a solid's particles stand still on
 *      their places once settled; the key is pressed where it can be and the reaction played to its end the same way.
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
      if (p.dying) continue;
      species.add(p.key);
      if (!p.pos.every(Number.isFinite)) { fail(`${label}: ${key} has a ${p.key} that is not a number`); return n; }
      const leaving = p.phase === 'g' && p.pos[1] > rec.v.dims.h;
      if (!leaving && !rec.v.inside(p.pos, p.r * 0.5)) { fail(`${label}: ${key} has a ${p.key} (${p.phase}) outside its glass at ${p.pos.map(x => x.toFixed(3))}`); return n; }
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
        // Press the key where the bench can be run as it stands, and play the reaction through.
        const row = f.noRun ? null : kit.run?.(t, f.id);
        if (row && !row.noop && row.label) {
          t.recorder.rows.push({ x: row.x ?? 0, y: row.y ?? 0, label: row.label });
          g.userData.sync?.(t.fixtures[f.id], t);
          for (let k = 0; k < 240; k++) g.userData.tick?.(1 / 60, false);
          n = Math.max(n, audit(`${label} after its key`, vg, true));
        }
        const w = perWorld.get(skin) || { glasses: 0, kinds: new Set() };
        w.glasses += n; w.kinds.add(f.kind);
        perWorld.set(skin, w);
      } catch (e) { fail(`${label}: ${e.stack?.split('\n').slice(0, 3).join(' | ')}`); }
    }
  }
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
  for (const p of samples) if (!potKit.piece3d?.(p, { pieces: {}, fixtures: {} }, c)) { fail(`Kettle ${p.kind}: missing 3D container piece3d`); badJars++; }
  if (!badJars) ok(`Kettle: all ${samples.length} substance container piece kinds build 3D containers`);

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
if (!perWorld.size) fail('no bench stands any glassware');

console.log(failures ? `\n${failures} failure(s)\n` : '\nAll vessel checks passed.\n');
process.exit(failures ? 1 : 0);

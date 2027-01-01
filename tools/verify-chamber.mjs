#!/usr/bin/env node
/**
 * verify-chamber.mjs — Every stage of every chamber site is real chemistry, says why a wrong answer is wrong, and can be played to its end.
 *
 *   node tools/verify-chamber.mjs [site id]        one site, or every site with a module, the template and the demo
 *
 *   1. ENGINE   structures, shapes and arrows against values typed in here (bond angles, chairs and their flip, inversion, two molecules laid
 *               face to face, conserved charge, the energy graph's cold and hot ends, masses and isotope patterns, which atoms match, line counts)
 *   2. CHART    a live site's sections and stage counts match its entry in `worlds/unit13-organic.js`
 *   3. WORDS    prompt, hints, reward and lead cards keep to the limits; no banned word (`glossary/thornmere.js`)
 *   3b. RULES   each idea is practiced on different molecules and comes back later, no stage is a copy, and molecule names are few
 *               (`lib/site-rules.mjs`)
 *   4. STAGES   the answer is accepted, each slip is refused with a reason of its own, every scene is a possible molecule with no two atoms
 *               in one place, and each place the answer needs can be touched on a laptop and on a phone
 *   4b. SHEETS  every spectrum of every stage and card is one its molecule could give, each peak an answer needs can be tapped on a laptop and a
 *               phone, and every molecule to be drawn can be built with the drawing's own tools (`chamber/spectra.js`, `sketch.js`)
 *   5. 3D ON    the model is built for every scene, and each place falls on the same spot of the glass as at 3D Off
 *   6. PLAY     the real chamber is mounted on a small document and every stage is worked with real touches and real key presses
 */
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { installMiniDom, setBox } from './lib/mini-dom.mjs';

const { document, frame } = installMiniDom(); document.compatMode = 'CSS1Compat';
localStorage.setItem('avalon_fight_off', '1'); // this plays the chemistry; `verify:fights` plays the assaults that come between the phases
const root = fileURLToPath(new URL('..', import.meta.url));
const only = process.argv[2] || null;
const bad = []; let count = 0; let where = '';
const ok = (yes, msg) => { count++; if (!yes) bad.push(`${where}${msg}`); return yes; };

const chem = await import('../src/learn/chamber/chem.js');
const shape = await import('../src/learn/chamber/shape.js');
const sc = await import('../src/learn/chamber/scene.js');
const { grade, solutionOf, stepsOf, kindOf } = await import('../src/learn/chamber/grade.js');
const site = await import('../src/learn/chamber/site.js'); const ring = await import('../src/learn/chamber/ring.js');
const { Eye, freeBox } = await import('../src/learn/chamber/eye.js');
const { Touch, boxOf } = await import('../src/learn/chamber/touch.js');
const { smilesIn, smilesSvg } = await import('../src/ui/molecule-text.js'); const { renderMath, stripMath } = await import('../src/ui/math.js');
const { practiceFaults, nameFaults, namesIn, moleculeKey } = await import('./lib/site-rules.mjs');
const { TERMS, QUESTS, BANNED, BIG_NAMES } = await import('../src/learn/glossary/thornmere.js');
const { getWorld } = await import('../src/learn/curriculum.js');
const { isMathSpec, mathText } = await import('../src/ui/math-explainer.js');
const { mixAt, endMix, crossings } = await import('../src/learn/chamber/energy.js'); await import('../src/learn/chamber/twist.js');
const PH = await import('../src/learn/chamber/ph.js'); const chain = await import('../src/learn/chamber/chain.js');
await import('../src/learn/chamber/route.js'); const spectra = await import('../src/learn/chamber/spectra.js'); const { spread, enlarged } = await import('../src/learn/chamber/spectrum.js'); const sketch = await import('../src/learn/chamber/sketch.js'); const { shaker } = await import('../src/learn/chamber/vibrate.js');
const { View3D } = await import('../src/learn/chamber/view3d.js');
const THREE = await import('three');
const { tierManager } = await import('../src/three/tier.js');

const at = (p, n) => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]]; const sub = (a, b) => a.map((v, k) => v - b[k]); const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const dist = (p, a, b) => Math.hypot(...sub(at(p, a), at(p, b)));
const angle = (p, a, b, c) => { const u = sub(at(p, a), at(p, b)); const v = sub(at(p, c), at(p, b)); return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / Math.hypot(...u) / Math.hypot(...v)))) * 180 / Math.PI; };

/* ------------------------------------------------------------------ 1. engine */
{
  where = 'engine: ';
  const mol = s => sc.molecule(s); const id = (g, x) => chem.indexOf(g, x);
  for (const [s, f] of [['C', '\\ce{CH4}'], ['CC(=O)O', '\\ce{C2H4O2}'], ['C1=CC=CC=C1', '\\ce{C6H6}'], ['C[N+](C)(C)C', '\\ce{C4H12N^{+}}'], ['OS(=O)(=O)O', '\\ce{H2O4S}'], ['OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O', '\\ce{C6H12O6}']]) ok(chem.formulaTex(chem.parseSmiles(s)) === f, `${s} should be ${f}, got ${chem.formulaTex(chem.parseSmiles(s))}`);
  for (const [s, a, b, c, want] of [['C', 'C1h1', 'C1', 'C1h2', 109.5], ['C=C', 'C1h1', 'C1', 'C1h2', 120], ['C#C', 'C1h1', 'C1', 'C2', 180], ['C1CC1', 'C1', 'C2', 'C3', 60], ['O', 'O1h1', 'O1', 'O1h2', 109.5], ['CC(=O)N', 'C2', 'N1', 'N1h1', 120]]) { const { g, p } = mol(s); const got = angle(p, id(g, a), id(g, b), id(g, c)); ok(Math.abs(got - want) < 6, `${s}: angle ${a}-${b}-${c} is ${got.toFixed(0)}, expected about ${want}`); }
  { const { g, p } = mol('C1CCCCC1'); const r = shape.ringsOf(g)[0]; const n = r.map((k, i) => { const a = at(p, k); const b = at(p, r[(i + 1) % 6]); const c = at(p, r[(i + 2) % 6]); const d = at(p, r[(i + 3) % 6]); const X = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const n1 = X(sub(b, a), sub(c, b)); const n2 = X(sub(c, b), sub(d, c)); return Math.acos(dot(n1, n2) / Math.hypot(...n1) / Math.hypot(...n2)) * 180 / Math.PI; }); ok(n.every(t => t > 45 && t < 68), `cyclohexane is not a chair: turns ${n.map(t => t.toFixed(0))}`); }
  { const { g, p } = mol('C1=CC=CC=C1'); const flat = Math.max(...g.atoms.map((_, n) => Math.abs(p[n * 3 + 2]))); ok(flat < 0.15, `benzene is not flat: ${flat.toFixed(2)} angstrom out of its plane`); }
  for (const s of ['[C@](F)(Cl)(Br)[H]', '[C@@](F)(Cl)(Br)[H]', 'N[C@@H](C)C(=O)O', 'N[C@H](C)C(=O)O']) { const { g, p } = mol(s); g.atoms.forEach(A => { if (A.chir) ok((shape.volume(p, A.order) > 0) === (A.chir === '@'), `${s}: ${A.id} came out as the other mirror form`); }); }
  { // A group pushed from behind turns the center over; nothing scripts it.
    const s = sc.buildScene({ mols: { nu: '[OH-]', sub: '[C@](C)([H])(CC)Br' }, place: { nu: { atom: 'nu.O1', to: 'sub.C1', away: 'sub.Br1' } } }); const c = id(s.graph, 'sub.C1'); const br = id(s.graph, 'sub.Br1'); const o = id(s.graph, 'nu.O1'); const rest = chem.neighbours(s.graph, c).filter(k => k !== br);
    ok(angle(s.p, o, c, br) > 170, 'the pair does not come in line behind the bond that breaks'); const r = sc.react(s, [{ from: 'nu.O1:lp', to: 'sub.C1' }, { from: 'sub.C1-sub.Br1', to: 'sub.Br1' }]);
    ok(!r.error && Math.sign(shape.volume(s.p, [...rest, br])) === -Math.sign(shape.volume(r.p, [...rest, o])), 'substitution from behind does not turn the center over'); ok(r.graph.atoms.reduce((q, A) => q + A.q, 0) === -1, 'charge is not conserved'); }
  for (const [arrows, re] of [[[{ from: 'nu.O1:lp', to: 'sub.C1' }], /five|5 electron pairs/], [[{ from: 'nu.O1', to: 'sub.C1' }], /starts at an electron pair/], [[{ from: 'nu.O1:lp', to: 'sub.C1h1' }], /hydrogen with two bonds/]]) { const s = sc.buildScene({ mols: { nu: '[OH-]', sub: 'CBr' }, place: { nu: { atom: 'nu.O1', to: 'sub.C1' } } }); ok(re.test(chem.applyArrows(s.graph, arrows).error || ''), `impossible arrows ${JSON.stringify(arrows)} are allowed or explained wrongly`); }
  { const g = chem.parseSmiles('CC(C)Br'); const f = s => chem.fingerprint(g, { sites: [s] }); ok(f('C1h1') === f('C3h2') && f('C1h1') !== f('C2h1') && f('C1') === f('C3'), 'symmetric places are told apart, or different ones are not'); }
  for (const s of ['c1ccccc1', 'C(', 'C1CC', 'CX', 'C(C)(C)(C)(C)C']) { let threw = false; try { chem.parseSmiles(s); } catch (e) { threw = true; } ok(threw, `"${s}" should be refused`); }
  { // A drawing bends where the molecule does, and the two forms of a double bond look different.
    const spots = s => [...sc.buildDrawing({ mols: { m: s } }).place.values()]; const bend = (s, n) => { const q = spots(s).flat(); return angle(q, n - 1, n, n + 1); }; const ends = s => { const q = spots(s); return Math.hypot(q[0][0] - q[3][0], q[0][1] - q[3][1]); };
    for (const [s, n, want] of [['CC=O', 1, 120], ['CC=CC', 1, 120], ['C[CH+]C', 1, 120], ['CC=CC=C', 3, 120], ['CC#CC', 1, 180], ['C=C=C', 1, 180]]) ok(Math.abs(bend(s, n) - want) < 6, `${s} is drawn with a bend of ${bend(s, n).toFixed(0)} degrees, not ${want}`);
    ok(ends('C/C=C/C') - ends('C/C=C\\C') > 0.4, 'the two forms of a double bond are drawn alike'); }
  for (const s of ['C1CC2CC1C=C2', 'COC(=O)C1CC2CC1C=C2', 'O=C1OC(=O)C2C1C1CC2C=C1']) { // The one-carbon bridge is a corner that can be seen.
    const d = sc.buildDrawing({ mols: { m: s } }); const q = n => d.place.get(n); for (const n of d.place.keys()) { const k = d.bonds.filter(b => b.a === n || b.b === n).map(b => (b.a === n ? b.b : b.a)); if (k.length !== 2) continue; const t = angle([...q(k[0]), ...q(n), ...q(k[1])], 0, 1, 2); ok(t < 160, `${s} is drawn with ${d.graph.atoms[n].id} on a straight line (${t.toFixed(0)} degrees), so its corner cannot be seen`); } }
  { // One electron at a time: what a radical is, the ways of drawing one step that mean the same, and what cannot happen.
    const h = (from, to) => ({ from, to, half: true }); const s = site.openScene({ mols: { x: '[Br.]', a: 'CC(C)C' }, place: { x: { atom: 'x.Br1', to: 'a.C2h1' } } }); const e = s.sites.filter(k => k.kind === 'e'); ok(e.length === 1 && e[0].id === 'x.Br1:e' && s.sites.filter(k => k.kind === 'lp').length === 3, 'a bromine radical does not show three pairs and one electron'); ok(s.graph.atoms.every(A => !A.q), 'a radical has a charge');
    const H = 'a.C2-a.C2h1'; const step = [h('x.Br1:e', 'a.C2h1'), h(H, 'a.C2h1'), h(H, 'a.C2')]; const r = sc.react(s, step); ok(!r.error && r.graph.atoms.find(A => A.one)?.id === 'a.C2' && !chem.faultsOf(r.graph).length, `a radical cannot take a hydrogen: ${r.error}`); if (!r.error) ok(shape.stericNumber(r.graph, id(r.graph, 'a.C2')) === 3, 'a carbon radical does not lie flat');
    const S = { kind: 'arrows', half: true, answer: { steps: [step] } }; ok(grade(S, s, { arrows: [step[0], h(H, 'x.Br1'), step[2]] }).ok, 'the electron that meets another can be drawn in only one way'); ok(!grade(S, s, { arrows: [h('x.Br1:e', 'a.C1h1'), h('a.C1-a.C1h1', 'a.C1h1'), h('a.C1-a.C1h1', 'a.C1')] }).ok, 'another hydrogen is taken for the right one');
    for (const [arrows, re] of [[step.slice(0, 1), /one electron from each atom/], [step.slice(1, 2), /show where the other one goes/], [[h('x.Br1:lp', 'a.C2h1')], /lone pairs stay whole/], [[h('a.C2', 'a.C2h1')], /starts at a single electron/], [[step[0], { from: H, to: 'a.C2' }], /do not move in one step/]]) ok(re.test(chem.applyArrows(s.graph, arrows).error || ''), `impossible half arrows are allowed or explained wrongly: ${chem.applyArrows(s.graph, arrows).error}`);
    const b = site.openScene({ mols: { x: 'BrBr' } }); const two = sc.react(b, [h('x.Br1-x.Br2', 'x.Br1'), h('x.Br1-x.Br2', 'x.Br2')]); ok(!two.error && two.graph.atoms.every(A => A.one) && !two.graph.bonds.length, 'a bond does not break into two radicals'); if (!two.error) { const back = sc.react(two, [h('x.Br1:e', 'x.Br2:e'), h('x.Br2:e', 'x.Br1')]); ok(!back.error && back.graph.bonds.length === 1, `two radicals do not join: ${back.error}`); }
    const a = site.openScene({ mols: { a: '[CH2.]C=CC' }, view: 'drawing' }); const moved = site.advance(a, [h('a.C1:e', 'a.C1-a.C2'), h('a.C2-a.C3', 'a.C1-a.C2'), h('a.C2-a.C3', 'a.C3')]); ok(!moved.error && moved.graph.atoms.find(A => A.one)?.id === 'a.C3', `a single electron does not move along: ${moved.error}`);
    for (const bad of ['[CH3]', '[Br]', '[CH4.]']) { let threw = false; try { chem.parseSmiles(bad); } catch (x) { threw = true; } ok(threw, `"${bad}" should be refused`); } }
  { // A molecule drawn from its name: what is wrong is said without giving it away.
    const P = chem.parseSmiles; const want = P('CC(=O)CC(C)C'); for (const [s, re] of [['CC(=O)CC', /4 carbons/], ['CCCCCC', /no oxygens/], ['CC(O)CC(C)C', /too many hydrogens/], ['CC(=O)C(C)CC', /another order/]]) ok(re.test(sketch.unlike(P(s), want)), `${s} drawn for a name is told "${sketch.unlike(P(s), want)}"`); }
  for (const [name, s, sides] of [['glucose', 'O=C[C@H](O)[C@@H](O)[C@H](O)[C@H](O)CO', 'RLRR'], ['ribose', 'O=C[C@H](O)[C@H](O)[C@H](O)CO', 'RRR'], ['its mirror image', 'O=C[C@@H](O)[C@@H](O)[C@@H](O)CO', 'LLL'], ['xylose', 'O=C[C@H](O)[C@@H](O)[C@H](O)CO', 'RLR']]) { // the OH groups of sugars, as every textbook prints them
    const n = sides.length + 2; const d = sc.buildDrawing({ mols: { m: { smiles: s, fischer: Array.from({ length: n }, (_, k) => `C${k + 1}`) } } }); const x = k => d.place.get(id(d.graph, k))[0]; const got = Array.from({ length: n - 2 }, (_, k) => (x(`m.O${k + 2}`) > x(`m.C${k + 2}`) ? 'R' : 'L')).join(''); ok(got === sides && !d.wedges.length, `the Fischer projection of ${name} reads ${got}, not ${sides}`); }
  { const d = sc.buildDrawing({ mols: { m: 'C[C@H](O)CC' } }); ok(d.wedges.length === 1, 'a stereocenter is drawn without a wedge'); }
  { // What a scene can be told: things left off, molecules one under another, tags, pi bonds as they lie.
    const spec = { mols: { a: 'CC=O' }, hide: ['hydrogens', 'pairs'] }; const s = site.openScene(spec); ok(!s.sites.some(k => k.kind === 'lp' || s.graph.atoms[k.a].el === 'H') && !s.lone.length, 'something hidden can still be touched'); const f = site.answeredScene(spec); ok(f.lone.length === 2 && f.sites.length > s.sites.length && f.p.every((v, k) => v === s.p[k]), 'an answered stage does not bring back what it hid, in the same place');
    for (const view of ['model', 'drawing']) for (const mols of [{ a: 'CCCCC', b: 'CCC(C)C', c: 'CC(C)(C)C' }, { a: 'CCCC', b: 'OCCO' }]) { const k = site.openScene({ mols, view, stack: true }); const eye = new Eye(); eye.setGlass(390, 844, { x: 10, y: 170, w: 370, h: 330 }); eye.frame([k], { fixed: Boolean(k.drawing) }); const b = Object.keys(mols).map(m => boxOf(k, eye, k.graph.atoms.find(A => A.mol === m).id)); for (let i = 1; i < b.length; i++) ok(b[i].t > b[i - 1].b, `stacked ${view}s overlap or are out of order`); ok(b.every(x => x.r - x.l > 40), `a stacked ${view} is under 40 px wide on a phone`); }
    for (const [smiles, n] of [['C=C', 1], ['C#C', 2], ['C=C=C', 2], ['O=C=O', 2], ['C=CC#N', 3], ['C1=CC=CC=C1', 3]]) { const k = site.openScene({ mols: { a: smiles }, lobes: true }); ok(k.lobes.length === n, `${smiles} shows ${k.lobes.length} pi bonds, not ${n}`); for (const l of k.lobes) { const u = sub(at(k.p, l.b), at(k.p, l.a)); ok(Math.abs(dot(u, l.dir)) < 0.02, `${smiles}: a pi bond leans along its bond`); } for (const x of k.lobes) for (const y of k.lobes) if (x !== y && [x.a, x.b].some(q => (q === y.a || q === y.b) && shape.stericNumber(k.graph, q) === 2)) ok(Math.abs(dot(x.dir, y.dir)) < 0.15, `${smiles}: two pi bonds on one atom lie in one plane`); }
    { // A mirror's image is the same atoms in the other form, as far behind the glass as the molecule stands before it.
      const k = site.openScene({ mols: { a: 'C[C@H](Cl)Br' }, mirror: 'b', loose: true }); const N = k.graph.atoms.length / 2; const c = k.graph.atoms.findIndex(A => A.id === 'a.C2'); const of = chem.neighbours(k.graph, c); ok(k.graph.atoms.slice(0, N).every((_, n) => Math.abs(k.p[n * 3] + k.p[(n + N) * 3]) < 1e-6 && Math.abs(k.p[n * 3 + 1] - k.p[(n + N) * 3 + 1]) < 1e-6), 'a mirror image is not the reflection in the drawn mirror');
      ok(Math.sign(shape.volume(k.p, of)) === -Math.sign(shape.volume(k.p, of.map(n => n + N))), 'a mirror image has the hand of the molecule'); for (const A of k.graph.atoms) if (A.chir) ok((shape.volume(k.p, A.order) > 0) === (A.chir === '@'), `${A.id} is marked as the other form`);
      const was = Float64Array.from(k.p); sc.spinMolecule(k, 'b', 1.1, 0.4); ok(k.p.slice(0, N * 3).every((v, i) => v === was[i]) && Math.abs(k.p[N * 3] - was[N * 3]) > 0.01, 'turning one molecule turns the other, or nothing'); ok(k.sites.every(s => s.kind !== 'atom' || Math.hypot(...sub(s.at, at(k.p, s.a))) < 1e-9), 'the places to touch stay behind when a molecule is turned'); }
    { const T = { bond: ['a.C2', 'a.C3'], ends: ['a.C1', 'a.C4'] }; const k = site.openScene({ mols: { a: 'CCCC' }, aim: { down: T.bond, up: 'a.C1' } }); for (const d of [0, 60, 180, 300]) { sc.twistTo(k, T, d); const off = Math.abs(((sc.twistOf(k, T) - d) % 360 + 540) % 360 - 180); ok(off < 0.01, `a bond set to ${d} degrees stands at ${sc.twistOf(k, T).toFixed(1)}`); }
      const n = x => chem.indexOf(k.graph, x); const u = sub(at(k.p, n('a.C3')), at(k.p, n('a.C2'))); ok(u[2] < 0 && Math.hypot(u[0], u[1]) < 1e-6, 'aim does not look along the bond'); }
    for (const [why, spec2] of [['hide', { mols: { a: 'C' }, hide: ['dots'] }], ['tags', { mols: { a: 'C' }, tags: { b: 'x' } }]]) { let threw = false; try { site.openScene(spec2); } catch (e) { threw = true; } ok(threw, `a mistake in ${why} is let through`); } }
  // Chairs: held as asked, flipped without breaking or swapping anything.
  for (const [s, o, up] of [['ClC1CCCCC1', { axial: ['Cl1'] }, 'a.Cl1'], ['CC1CCCCC1', { equatorial: ['C1'] }, null], ['FC1(F)CCCCC1', { axial: ['F1'] }, 'a.F1'], ['C1CCOCC1', {}, null]]) {
    const a = ring.chairOf(s, o); const is = ring.placesOf(a); const own = s.includes('O') ? 1 : 0;
    ok(is.axial.length === 6 - own && is.equatorial.length === 6 - own, `${s}: a chair with ${is.axial.length} axial and ${is.equatorial.length} equatorial places`); if (up) ok(is.axial.includes(up), `${s}: ${up} was asked for axial and is not`); else if (o.equatorial) ok(is.equatorial.includes('a.C1'), `${s}: its group was asked for equatorial and is not`);
    const from = site.openScene({ mols: { a } }); const to = sc.become(from, { a: ring.flipped(a) }); if (!ok(!to.error, `${s}: ${to.error}`)) continue;
    const swap = [...is.axial].sort().join() === [...ring.placesOf(ring.flipped(a)).equatorial].sort().join(); ok(swap, `${s}: its axial places are not the equatorial ones after a flip`);
    ok(from.graph.atoms.every((_, k) => { const n = chem.neighbours(from.graph, k); return n.length !== 4 || Math.sign(shape.volume(from.p, n)) === Math.sign(shape.volume(to.p, n)); }), `${s}: a flip swaps two groups on one carbon`);
    for (const k of [0.25, 0.5, 0.75]) { const f = sc.between(from, to, k); const worst = Math.max(...from.graph.bonds.map(b => Math.abs(dist(f.p, b.a, b.b) / dist(from.p, b.a, b.b) - 1))); ok(worst < 0.16, `${s}: a bond changes length by ${(worst * 100).toFixed(0)}% on the way through a flip`); }
  }
  { let threw = false; try { ring.placesOf({ smiles: 'C1CCCCC1', folds: [['C1', 'C2', 'C3', 'C4', 0], ['C4', 'C5', 'C6', 'C1', 0]] }); } catch (e) { threw = true; } ok(threw, 'a ring that is not a chair is read as one'); const b = sc.buildScene({ mols: { a: ring.chairOf('CC1CCCCC1', { axial: ['C1'] }) } }); ok(Boolean(sc.become(b, { a: 'CCCCCCC' }).error), 'one molecule can become another by changing shape'); }
  { // Two molecules laid face to face: where the group starts is where the product has it, and nothing says which.
    const D = { smiles: 'C1=CCC=C1' }; const g = chem.parseSmiles(D.smiles); const ends = ['C1', 'C2', 'C4', 'C5'].map(x => chem.indexOf(g, x)); ok(ends.every(k => k >= 0), 'the diene has other names now');
    const made = o => { const s = sc.buildScene({ mols: { d: D, p: 'C=CC#N' }, place: { p: { atom: 'p.C1', to: 'd.C2', with: ['p.C2', 'd.C4'], ...o } } }); const r = sc.react(s, [{ from: 'd.C1-d.C2', to: 'd.C1-d.C5' }, { from: 'd.C4-d.C5', to: 'p.C2', via: 'd.C4' }, { from: 'p.C1-p.C2', to: 'd.C2', via: 'p.C1' }]); if (!ok(!r.error, `face to face: ${r.error}`)) return null; const n = x => chem.indexOf(r.graph, x); return dist(r.p, n('p.C3'), n('d.C1')) + dist(r.p, n('p.C3'), n('d.C5')); };
    const under = made({ under: 'p.C3' }); const clear = made({ clear: 'p.C3' }); ok(under < clear - 0.8, `a group folded in (${under?.toFixed(1)}) ends no nearer the new double bond than one pointing away (${clear?.toFixed(1)})`); }
  { // Water at a pH: half and half at a pKa, shares that add to one, the pH where charges cancel, and the drawing losing its protons in order.
    where = 'ph: '; const mols = { a: 'C[C@H]([NH3+])C(=O)O' }; const groups = [{ atom: 'a.O2', pka: 2.3 }, { atom: 'a.N1', pka: 9.7 }]; const full = PH.fullCharge({ mols }); ok(full === 1 && Math.abs(PH.lost(4, 4) - 0.5) < 1e-12 && Math.abs(PH.lost(4, 5) - 10 / 11) < 1e-9, 'a group at its pKa is not half gone');
    ok(Math.abs(PH.phFor(groups, full) - 6) < 0.01, 'the charges of a molecule with pKa 2.3 and 9.7 do not cancel at pH 6'); for (const x of [0, 2.3, 6, 11]) ok(Math.abs([...PH.chargesAt(groups, full, x).values()].reduce((a, b) => a + b, 0) - 1) < 1e-9, `the shares at pH ${x} do not add to one`);
    const s = site.openScene({ mols, view: 'drawing' }); const sum = k => k.graph.atoms.reduce((a, A) => a + A.q, 0); for (const [x, q] of [[1, 1], [6, 0], [11, -1]]) { const k = PH.formAt(s, groups, x); ok(sum(k) === q && !chem.faultsOf(k.graph).length && k.wedges.length === s.wedges.length && [...k.place.keys()].every(n => k.graph.atoms[n]), `the form at pH ${x} is wrong`); } ok(sum(s) === 1, 'reading a form changes the drawing it came from'); }
  { // Coils, strands and pairs: the hydrogen bonds are measured, never typed in.
    where = 'chain: '; const s = site.openScene({ mols: { a: chain.coil(8, chain.COIL) }, trim: true, links: 'holds' }); const n = x => chem.indexOf(s.graph, x); ok(Math.abs(shape.turnAt(s.p, n('a.C2'), n('a.N1'), n('a.C3'), n('a.C5')) + 57) < 0.01, 'a turn of a wound chain is not the one asked for');
    ok(s.links.length === 6 && s.links.every(([h, o], i) => h === `a.N${i + 4}h1` && o === `a.O${i + 1}`), `a coil holds ${JSON.stringify(s.links)}, not each N-H to the C=O four back`); for (const A of s.graph.atoms) if (A.chir) ok((shape.volume(s.p, A.order) > 0) === (A.chir === '@'), `${A.id} of a coil came out as the other mirror form`);
    ok(!s.sites.some(k => k.kind === 'atom' && sc.unseen(s, k.a)), 'a hydrogen that is trimmed can still be touched'); let rung = 0; for (let i = 0; i < 8; i++) rung = Math.max(rung, dist(s.p, n(`a.O${i + 1}`), n(`a.C${3 * (i + 1)}`))); ok(rung < 3.2, 'a coil has come apart');
    const pair = site.openScene({ mols: { g: 'CN1C=NC2=C1N=C(N)NC2=O', c: 'CN1C=CC(N)=NC1=O' }, place: { c: { holds: [['g.N5h1', 'c.N3'], ['c.N2h1', 'g.O1'], ['g.N4h2', 'c.O1']] } }, links: 'holds' }); ok(pair.links.length === 3, `two bases that hold by three hydrogen bonds show ${pair.links.length}`); }
  { // The energy graph (12-hour hold): shares add to one, the cold and hot ends come out as the two hills and the two depths say.
    const E = { hours: 12, paths: [{ id: 'fast', barrier: 86, product: -24 }, { id: 'low', barrier: 95, product: -34 }] }; const RT = t => 0.0083145 * (t + 273.15);
    for (const t of [-60, -20, 20, 60, 120, 200]) { const m = endMix(E, t); ok(Math.abs(m.start + m.fast + m.low - 1) < 1e-9 && Math.min(m.start, m.fast, m.low) >= 0, `the shares at ${t} degrees do not add to one`); }
    const cold = endMix(E, -20); ok(Math.abs(Math.log(cold.fast / cold.low) - 9 / RT(-20)) < 0.1, 'kept cold, the products are not in the ratio of their rates'); const hot = endMix(E, 200); ok(Math.abs(Math.log(hot.low / hot.fast) - 10 / RT(200)) < 0.05, 'kept hot, the products are not at equilibrium');
    const k = crossings(86, -20) + crossings(95, -20); ok(Math.abs(cold.start - Math.exp(-k * 12 * 3600)) < 0.01, `kept cold, ${cold.start.toFixed(3)} is left, not ${Math.exp(-k * 12 * 3600).toFixed(3)}`); }
}

{ // Two ways, two products: shares worked out here from the rates, not from the panel's own steps.
  where = 'energy: '; const E = { paths: [{ id: 'A', barrier: 58, product: -28 }, { id: 'B', barrier: 64, product: -38 }] }; const RT = c => 8.314e-3 * (c + 273.15);
  for (const c of [-80, -40, 0, 20, 40, 80]) for (const m of mixAt(E, c, 3600)) ok(Math.abs(m.start + m.A + m.B - 1) < 1e-9 && m.A >= 0 && m.B >= 0, `at ${c} degrees molecules are lost or made`);
  { const m = endMix(E, -60); ok(Math.abs(m.A / m.B / Math.exp(6 / RT(-60)) - 1) < 0.05, 'kept cold, the shares do not follow the two barriers'); } { const m = endMix(E, 80); ok(Math.abs(m.B / m.A / Math.exp(10 / RT(80)) - 1) < 0.05, 'warm, the shares do not follow the two products'); }
  ok(Math.abs(crossings(83, 25) / 0.0179 - 1) < 0.1, `a barrier of 83 kJ/mol at 25 degrees should be crossed about 0.018 times a second, not ${crossings(83, 25)}`); // k = (kB T / h) exp(-83 / RT) = 6.21e12 x 2.9e-15
}

{ // Spectra: masses, isotopes, matching atoms and line counts against values typed in here.
  where = 'spectra: '; const P = chem.parseSmiles; const near = (a, b, t) => Math.abs(a - b) <= t;
  for (const [s, m, x] of [['CCCCCC', 86, 86.1096], ['CNC(=O)NC', 88, 88.0637], ['CC(C)CCO', 88, 88.0888], ['CCOC(=O)C(C)Br', 180, 179.9786], ['ClC(Cl)Cl', 118, 117.9144]]) { const g = P(s); ok(spectra.nominalMass(g) === m && near(spectra.exactMass(g), x, 0.0002), `${s} weighs ${spectra.nominalMass(g)} and ${spectra.exactMass(g).toFixed(4)}, not ${m} and ${x}`); }
  for (const [s, m, pct] of [['CCCBr', 124, 97.3], ['CC(C)Cl', 80, 32], ['ClCCl', 86, 64], ['ClCCl', 88, 10.2], ['C1=CC=CC=C1', 79, 6.5]]) { const got = spectra.isotopePattern(P(s)).find(p => p[0] === m)?.[1] || 0; ok(near(got, pct, 1), `${s}: the peak at ${m} is ${got.toFixed(1)}% of the molecular ion, not ${pct}%`); }
  for (const [s, c, h] of [['CCCCCCC', 4, 4], ['CC1CCCCC1', 5, 5], ['COC1=CC=C(C)C=C1', 6, 4], ['CC1=CC(C)=CC=C1', 5, 4], ['CC1=C(C)C=CC=C1', 4, 3], ['CC1=CC=C(C)C=C1', 3, 2], ['CC1=CC(C)=CC(C)=C1', 3, 2], ['OCCC1=CC=CC=C1', 6, 6], ['CCOC(C)=O', 4, 3]]) { const g = P(s); ok(spectra.carbonSets(g).length === c && spectra.hydrogenSets(g).length === h, `${s} is given ${spectra.carbonSets(g).length} carbon and ${spectra.hydrogenSets(g).length} hydrogen signals, not ${c} and ${h}`); }
  { const g = P('CCCOC(=O)C(C)C'); const n = id => spectra.splittersOf(g, chem.neighbours(g, chem.indexOf(g, id)).find(k => g.atoms[k].el === 'H')) + 1; ok([['C1', 3], ['C2', 6], ['C3', 3], ['C5', 7], ['C6', 2]].every(([id, k]) => n(id) === k), 'n + 1 comes out wrong for a chain'); ok(spectra.linesOf([[2, 7]]).map(l => l[1]).join() === '0.25,0.5,0.25' && spectra.linesOf([[1, 10], [1, 4]]).length === 4, 'the lines of a split signal have the wrong heights or number'); }
  ok(spectra.alike(P('CC1=C(C)C=CC=C1'), P('CC1=CC=CC=C1C')) && !spectra.alike(P('CC1=CC(C)=CC=C1'), P('CC1=CC=CC=C1C')), 'the two ways to draw one benzene ring are two molecules, or two isomers are one');
  const E = { of: 'CCOC(C)=O', mass: { peaks: '43:100 88:5' }, c13: [[14, 'C1'], [60, 'C2'], [171, 'C3'], [21, 'C4']], h1: [[4.1, 'C2'], [2, 'C4'], [1.3, 'C1']] }; ok(!spectra.spectrumFaults(E).length, `a sound spectrum is refused: ${spectra.spectrumFaults(E)}`);
  for (const [what, S] of [['a molecular ion at the wrong mass', { ...E, mass: { peaks: '43:100 87:5' } }], ['a missing carbon', { ...E, c13: E.c13.slice(1) }], ['two carbons in one signal that do not match', { ...E, c13: [[14, 'C1 C4'], [60, 'C2'], [171, 'C3']] }], ['a hydrogen left out', { ...E, h1: E.h1.slice(1) }], ['a wrong number of neighbors', { ...E, h1: [[4.1, 'C2', { j: [[2, 7]] }], [2, 'C4'], [1.3, 'C1']] }], ['bromine with no partner peak', { of: 'CCCBr', mass: { peaks: '43:100 122:9' } }]]) ok(spectra.spectrumFaults(S).length > 0, `${what} is let through`);
  for (const [s, re] of [['CCCCO', /mass of 74/], ['CCCC(=O)O', /4 hydrogen signals|areas|carbon signals/], ['CCC(=O)OC', /counts all fit/]]) ok(re.test(spectra.disagree(P(s), s === 'CCC(=O)OC' || s === 'CCCCO' ? E : { of: E.of, h1: E.h1 })), `${s} drawn for an ester is told "${spectra.disagree(P(s), E)}"`);
  { const xs = spread([50, 51, 52, 200], 20, 0, 210); ok(xs.every((x, k) => x >= -0.01 && x <= 210.01 && (!k || xs[k] - xs[k - 1] > 19)), `labels are not spread apart: ${xs.map(x => x.toFixed(0))}`); }
  { const r = spectra.readSpectrum({ of: 'CCOC(C)=O', h1: E.h1 }); const e = enlarged(r.h1, v => 300 - v * 40, 0, 300); const bs = [...e.boxes].sort((a, b) => a.l - b.l); ok(bs.every((b, k) => b.l >= -0.01 && b.l + b.w <= 300.01 && (!k || b.l >= bs[k - 1].l + bs[k - 1].w)), 'the enlarged signals lie over each other or off the sheet'); }
  // A drawing: every tool does what it says, and nothing breaks an atom's limit of bonds.
  let d = sketch.fresh(); const act = (t, on, from) => { const n = sketch.change(d, t, on, from); if (!n.error) d = n; return n.error; }; act('O', 1); ok(!act('C', 2) && /all the bonds/.test(act('C', 2) || ''), 'oxygen takes a third bond'); ok(sketch.smilesOf(d).smiles === 'COC', `the drawing reads ${sketch.smilesOf(d).smiles}, not COC`); act('erase', 2); ok(sketch.smilesOf(d).smiles === 'C', 'erasing the middle atom leaves two pieces');
  d = sketch.fresh(); act('ring', 1); act('O', 5); ok(spectra.alike(P(sketch.smilesOf(d).smiles), P('CC1=CC=C(O)C=C1')), `a ring with a group across it reads ${sketch.smilesOf(d).smiles}`); ok(Boolean(act('join', 2, 3)), 'two atoms can be joined twice');
  { const { columnsFor } = await import('../src/learn/chamber/scene.js'); const four = { mols: { a: 'CCC(C)=O', b: 'CCNCC', c: 'CCOCC', d: 'NCCCN' }, view: 'drawing' }; const [wide, tall] = [columnsFor(four, 900, 160), columnsFor(four, 300, 700)];
    ok(wide === 4 && tall < 3 && 4 % tall === 0, `four molecules stand in ${wide} columns on a wide strip and ${tall} on a tall one`); }
  { const k = site.openScene({ mols: { a: 'FCCl' } }); const was = Float64Array.from(k.p); const s = shaker(k, [{ bond: 'a.C1-a.F1', wave: 1500 }]); const n = x => chem.indexOf(k.graph, x) * 3; s.step(0.25); const far = x => Math.hypot(...[0, 1, 2].map(i => k.p[n(x) + i] - was[n(x) + i])); ok(far('a.C1') > far('a.F1') && far('a.F1') > 0.01 && far('a.Cl1') === 0, 'the lighter atom of a bond does not move farther'); s.step(1); ok(k.p.every((v, i) => Math.abs(v - was[i]) < 1e-9), 'a wavenumber of 1500 is not one swing a second'); }
}

/* ------------------------------------------------------------------ molecules drawn in a line of text */
{
  where = 'inline drawing: '; const html = renderMath('Compare $\\smiles{CC(=O)[O-]}$ with $\\smiles{*C(=O)O*}$.'); ok((html.match(/<svg/g) || []).length === 2 && !/smiles|katex/.test(html), 'text prints the SMILES, not a drawing'); ok(stripMath('In $\\smiles{CO}$, which atom?') === 'In this molecule, which atom?', 'a screen reader is given the SMILES');
  // Every one in the project can be drawn, and none is in text a bench paints on a canvas.
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(js|json)$/.test(e.name) ? [`${d}/${e.name}`] : []));
  for (const f of walk(`${root}src`)) { if (/src\/ui\/(math|math-strip|molecule-text)\.js$/.test(f)) continue; const t = readFileSync(f, 'utf8'); if (!t.includes('\\smiles{')) continue; const short = f.slice(root.length); ok(/src\/learn\/(sites|chamber|glossary)\/|bank\/unit13/.test(short), `${short} uses \\smiles, which only Thornmere's text and practice can show`); for (const m of t.matchAll(/\\smiles\{([^{}]+)\}/g)) { const s = m[1].replace(/\\\\/g, '\\'); try { const svg = smilesSvg(s); ok(!/NaN|undefined/.test(svg), `${short}: "${s}" draws badly`); } catch (e) { ok(false, `${short}: ${e.message}`); } } }
}

/* ------------------------------------------------------------------ 3b. the rules catch what they are for */
{
  where = 'rules: ';
  for (const [a, b, same] of [['CCO', 'OCC', true], ['C[C@H](O)F', 'C[C@@H](O)F', false], ['C[C@H](O)F', 'F[C@@H](O)C', true], ['CCO', 'CCCO', false]]) ok((moleculeKey(a) === moleculeKey(b)) === same, `${a} and ${b} are taken for ${same ? 'different molecules' : 'one molecule'}`);
  for (const [t, n] of [['Which carbon in 2-methylpropan-1-ol is poorest?', 1], ['The benzyl cation forms.', 1], ['Acetone and butanoic acid', 2], ['Formal charge on a pyramidal center, method, together, cyclic, something', 0], ['The carbon beside oxygen loses the pair.', 0]]) ok(namesIn(t).length === n, `finds ${namesIn(t).length} names in "${t}", not ${n}: ${namesIn(t).join(', ')}`);
  const st = (idea, a, more = {}) => ({ idea, mols: { a }, prompt: 'Which atom has a lone pair?', ...more }); const make = (secs, more = {}) => ({ id: 'x', ideas: { p: 'one', q: 'two' }, sections: secs.map((stages, k) => ({ id: `s${k}`, stages })), ...more });
  const good = make([[st('p', 'CO'), st('p', 'CN'), st('p', 'CCO')], [st('q', 'CF'), st('p', 'CS'), st('q', 'CCl'), st('q', 'CBr')], [st('p', 'CCN'), st('q', 'CCF')]]); const run = S => practiceFaults(S, site.stagesOf(S));
  ok(run(good).length === 0, `a sound site is refused: ${run(good).join('; ')}`);
  for (const [what, re, S] of [
    ['a copy', /same idea and same molecules/, make([[st('p', 'CO'), st('p', 'CN'), st('p', 'OC')], [st('q', 'CF'), st('p', 'CS'), st('q', 'CCl')], [st('q', 'CCF')]])],
    ['an idea met twice', /"q" is worked in 2/, make([[st('p', 'CO'), st('p', 'CN'), st('p', 'CCO')], [st('q', 'CF'), st('p', 'CS')], [st('q', 'CCF')]])],
    ['a section that looks back at nothing', /brings back no idea/, make([[st('p', 'CO'), st('p', 'CN'), st('p', 'CCO')], [st('q', 'CF'), st('q', 'CCl')], [st('q', 'CCF')]])],
    ['a new idea in the boss', /boss brings in a new idea/, make([[st('p', 'CO'), st('p', 'CN'), st('p', 'CCO')], [st('p', 'CF')], [st('q', 'CCF'), st('q', 'CCl'), st('q', 'CBr')]])],
    ['two stages running on one molecule', /same molecules as the stage before/, make([[st('p', 'CO'), st('p', 'CN'), st('p', 'CCO')], [st('q', 'CS'), st('p', 'CS'), st('q', 'CCl')], [st('q', 'CCF')]])]
  ]) ok(run(S).some(f => re.test(f)), `${what} is let through`);
  const texts = s => [s.prompt, ...(s.lead || []).map(c => c.text)]; const named = (S, o) => nameFaults(S, site.stagesOf(S), texts, o); const say = w => ({ prompt: `Which atom of ${w} has a lone pair?` }); const card = { lead: [{ text: 'This is **acetone**.', mols: { m: 'CC(=O)C' } }] };
  ok(named(good).length === 0, 'a site with no names is refused'); ok(named(make([[st('p', 'CO', say('methanol'))]])).some(f => /never taught, "methanol"/.test(f)), 'a name nobody taught is let through');
  ok(named(make([[st('p', 'CO', { ...say('acetone'), ...card }), st('p', 'CN', say('acetone')), st('p', 'CS', say('acetone'))]], { names: ['acetone'] })).length === 0, 'a name taught on a card and used is refused');
  ok(named(make([[st('p', 'CO', say('acetone'))]], { names: ['acetone'] })).length === 2, 'a name taught off its card and used once is let through');
}

{ // The big names: each belongs to a real section, no more than three to one, and a site that leaves one out is caught.
  where = 'big names: '; const w13 = getWorld('unit13'); const all = Object.values(BIG_NAMES).flatMap(x => Object.values(x).flat()); ok(new Set(all).size === all.length, 'one is listed twice');
  for (const [id, secs] of Object.entries(BIG_NAMES)) for (const [sec, list] of Object.entries(secs)) { ok(w13.quests.find(x => x.id === id)?.sections?.some(s => s.id === sec), `${id} has no section "${sec}"`); ok(list.length <= 3, `${id} ${sec} has ${list.length}; three at the most`); }
  const S = { id: 'x', sections: [{ id: 'a', stages: [{}] }, { id: 'b', stages: [{}] }] }; const at = stage => [{ term: 'enolate', quest: 'x', stage, re: /enolates?/i }]; const n = terms => nameFaults(S, site.stagesOf(S), () => [], { terms, big: { a: ['enolate'] } }).length;
  ok(n(at(1)) === 0, 'a big name taught in its section is refused'); ok(n([]) === 1, 'a big name left out is let through'); ok(n(at(2)) === 1, 'a big name taught too late is let through');
}

/* ------------------------------------------------------------------ the sites */

const world = getWorld('unit13'); const jobs = [];
for (const quest of world.quests.filter(x => x.arena === 'chamber' || x.play === 'chamber')) {
  const finale = quest.arena === 'boss';
  const file = `${root}src/learn/sites/${quest.id}/index.js`; const built = existsSync(file); where = `${quest.id}: `;
  ok(quest.stageCount === quest.sections.reduce((n, s) => n + s.stages, 0), 'stageCount is not the sum of its sections'); if (finale) ok(quest.sections.length === 1 && quest.stageCount === 5, 'the finale is one section of five phases'); else ok(quest.stageCount >= 50 && quest.stageCount <= 78, `${quest.stageCount} stages; a site has 50 to 78`);
  ok(quest.sections[quest.sections.length - 1].boss, 'the last section is not the boss'); ok((quest.status === 'live') <= built, 'live in the chart with no src/learn/sites module');
  if (built) jobs.push({ mod: await import(file), chart: quest, draft: quest.status !== 'live', finale });
}
{ const t = await import('../src/learn/sites/_template/index.js'); jobs.push({ mod: t, chart: t.CHART, template: true }); }
if (existsSync(`${root}src/learn/chamber/demo-site.js`)) { const d = await import('../src/learn/chamber/demo-site.js'); jobs.push({ mod: d, chart: d.CHART, template: true }); }
for (const d of readdirSync(`${root}src/learn/sites`, { withFileTypes: true })) if (d.isDirectory() && d.name !== '_template') ok(world.quests.some(x => x.id === d.name), `src/learn/sites/${d.name} is in no chart`);

const plain = s => String(s || '').replace(/\*\*/g, '').replace(/\$[^$]*\$/g, 'x'); const words = s => plain(s).trim().split(/\s+/).filter(w => /\w/.test(w)).length;
const sentences = s => (plain(s).trim().match(/[.?!](?=\s|$)/g) || []).length;

// A phone is held either way: one row of keys on top, then the card on the right (sideways) or across the foot (upright). `styles/mobile-bench.css`.
const rect = (l, t, r, b) => ({ l, t, r, b, w: r - l }); const SIDEWAYS = { top: rect(46, 6, 440, 46), card: rect(467, 150, 838, 384) }; const UPRIGHT = { top: rect(46, 6, 384, 46), card: rect(6, 560, 384, 838) };
const GLASS = [['laptop', 1440, 900, { x: 460, y: 130, w: 960, h: 750 }], ['phone', 390, 844, freeBox(390, 844, UPRIGHT)], ['phone held sideways', 844, 390, freeBox(844, 390, SIDEWAYS)]];
for (const [name, W, H, on] of [['a laptop', 1440, 900, { top: rect(20, 70, 780, 120), card: rect(20, 560, 460, 880) }], ['an upright phone', 390, 844, UPRIGHT],
  ['a phone held sideways', 844, 390, SIDEWAYS], ['a boss on a phone held sideways', 844, 390, { top: rect(46, 6, 300, 46), card: rect(467, 150, 838, 384), plate: rect(446, 6, 838, 46) }], ['a boss on an upright phone', 390, 844, { ...UPRIGHT, plate: rect(6, 52, 384, 86) }], ['a boss on a laptop', 1440, 900, { top: rect(20, 70, 400, 120), card: rect(20, 560, 460, 880), plate: rect(440, 75, 1000, 155) }]]) {
  where = `chamber on ${name}: `; const f = freeBox(W, H, on);
  for (const [part, k] of Object.entries(on)) ok(f.x >= k.r || f.x + f.w <= k.l || f.y >= k.b || f.y + f.h <= k.t, `the molecules are drawn under the ${part}`);
  ok(f.w * f.h > W * H * 0.2, `only ${Math.round(100 * f.w * f.h / W / H)}% of the glass is left for the molecules`);
}
where = '';
/** Can the place be hit where it is drawn, at the opening view or after a turn a student would make? */
function touchable(scene, stage, id) {
  const s = scene.sites.find(k => k.id === chem.siteId(scene.graph, chem.siteOf(scene.graph, id))); if (!s) return 'is not in the scene';
  for (const [name, W, H, box] of GLASS) {
    const eye = new Eye(); eye.setGlass(W, H, box); eye.frame([scene], { fixed: Boolean(scene.drawing) }); let hit = false;
    for (const yaw of scene.drawing ? [0] : [0, 0.6, -0.6, 1.2, -1.2, 2.4, 3.1]) for (const pitch of scene.drawing ? [0] : [0, 0.6, -0.6, 1.2]) { eye.yaw = yaw; eye.pitch = pitch; const q = eye.project(s.at); if (Touch.prototype.hit.call({ scene, eye, mode: stage.kind, kinds: stage.touch }, q, 0) === s.id && q.x > 0 && q.x < W && q.y > 0 && q.y < H) { hit = true; break; } }
    if (!hit) return `cannot be touched on a ${name}`;
  }
  return null;
}
function soundScene(scene, name) {
  const g = scene.graph; for (const f of chem.faultsOf(g)) ok(false, `${name}: ${f}`); ok(!g.atoms.some(A => A.el === 'R'), `${name}: "*" is for drawings in text; the glass shows whole molecules`); if (scene.drawing) { const q = [...scene.place.values()]; for (let a = 0; a < q.length; a++) for (let b = a + 1; b < q.length; b++) ok(Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]) > 0.55, `${name}: two atoms of the drawing sit on each other`); return; }
  for (const b of g.bonds) { const e = Math.abs(dist(scene.p, b.a, b.b) - shape.bondLength(g.atoms[b.a].el, g.atoms[b.b].el, b.order)); ok(e < 0.2, `${name}: bond ${g.atoms[b.a].id}-${g.atoms[b.b].id} is off by ${e.toFixed(2)} angstrom`); }
  for (let a = 0; a < g.atoms.length; a++) for (let b = a + 1; b < g.atoms.length; b++) if (!chem.bondBetween(g, a, b)) { const near = dist(scene.p, a, b); ok(near > 1.35, `${name}: ${g.atoms[a].id} and ${g.atoms[b].id} are ${near.toFixed(2)} angstrom apart`); }
}

/* ------------------------------------------------------------------ 5. 3D on */

const eye3 = new Eye(); eye3.setGlass(...GLASS[0].slice(1)); const view3 = new View3D(eye3);
/** Build a scene at 3D On and compare where its atoms land with where the touch layer thinks they are. */
function builds(scene, name) {
  if (scene.drawing) return; eye3.home(); eye3.frame([scene]); eye3.yaw = 0.5; eye3.pitch = -0.4; view3.setScene(scene); view3.update(0); view3.scene.updateMatrixWorld(true); let off = 0;
  for (const s of scene.sites) { const v = new THREE.Vector3(...s.at).applyMatrix4(view3.root.matrixWorld).project(view3.camera); const q = eye3.project(s.at); off = Math.max(off, Math.hypot((v.x + 1) / 2 * eye3.W - q.x, (1 - v.y) / 2 * eye3.H - q.y)); }
  ok(off < 1.5, `${name}: 3D On and 3D Off differ by ${off.toFixed(1)} px`); ok(scene.graph.atoms.every((_, k) => view3.balls[k].visible === !sc.unseen(scene, k)), `${name}: a hidden hydrogen is drawn, or a shown one is not`); ok(view3.lobes.filter(m => m.visible).length === (scene.lobes || []).length * 2, `${name}: its pi bonds are not all drawn`); if (scene.off?.has('map')) return; const n = chem.pieces(scene.graph).count; for (let k = 0; k < n; k++) { const c = view3.clouds[k]; const N = c.geometry.attributes.position.count; ok(N > 200, `${name}: molecule ${k + 1} has no charge map`); ok(N < 59000 * 3, `${name}: the charge map of molecule ${k + 1} is cut off at its triangle limit`); ok((c.count ?? 1) === 1, `${name}: the charge map of molecule ${k + 1} has a "count", which the renderer takes for a number of copies to draw`); const p = c.geometry.attributes.position.array; let far = 0; for (let i = 0; i < N * 3; i++) far = Math.max(far, Math.abs(p[i])); ok(far < 0.96, `${name}: the charge map of molecule ${k + 1} is cut by its box`); }
}

/** Every string a stage prints. */
const textOf = s => [s.title, s.prompt, ...(s.hints || []), s.reward?.text, mathText(s.reward?.math), ...(s.lead || []).map(c => c.text), ...(s.options || []).map(o => o.label), ...(s.misses || []).map(m => m.msg), ...(s.route?.line || []).flatMap(p => [p.name, p.note, p.miss, ...(p.cards || []).flatMap(c => [c.label, c.miss])])].filter(Boolean);
const taught = []; const upTo = id => { const k = QUESTS.indexOf(id); return TERMS.filter(t => k < 0 || QUESTS.indexOf(t.quest) <= k); };

let played = 0;
for (const { mod, chart, template, finale } of jobs) {
  if (only && chart.id !== only) { taught.push(...(mod.SITE.names || [])); continue; }
  const S = mod.SITE; where = `${chart.id}: `;
  ok(typeof mod.mount === 'function', 'exports no mount'); if (!mod.CHART || mod.meta) ok(mod.meta?.stageCount === site.stagesOf(S).length, 'exports no meta.stageCount, or a wrong one'); ok(S.sections.length === chart.sections.length && S.sections.every((s, i) => s.id === chart.sections[i].id), 'sections are not the chart\'s, in its order');
  S.sections.forEach((s, i) => ok(s.stages.length === chart.sections[i]?.stages, `section ${s.id} has ${s.stages.length} stages; the chart says ${chart.sections[i]?.stages}`));
  const stages = site.stagesOf(S); const told = stages.filter(s => s.kind === 'choice' || s.kind === 'number').length; if (!template) ok(told <= stages.length * 0.35, `${told} of ${stages.length} stages are a choice or a number; at least two thirds are answered on the molecule`);
  if (!template && !finale) for (const f of practiceFaults(S, stages)) ok(false, f); if (finale) finaleRules(S, stages); for (const f of nameFaults(S, stages, textOf, { terms: upTo(chart.id), known: taught, big: BIG_NAMES[chart.id] })) ok(false, f); taught.push(...(S.names || []));
  for (const stage of stages) {
    where = `${chart.id} ${stage.sectionId} ${stage.inSection + 1} (${stage.title}): `;
    ok(kindOf(stage.kind), `no kind "${stage.kind}"`); if (!kindOf(stage.kind)) continue;
    ok(stage.title && words(stage.title) <= 6, 'title is over 6 words'); ok(words(stage.prompt) <= 25 && words(stage.prompt) > 2, `prompt is ${words(stage.prompt)} words (25 at most)`); if (stage.predict) ok(/^Predict:\s/.test(String(stage.prompt || '').trim()), 'predict stage prompt must start with "Predict: "'); ok((stage.hints || []).length === 3, 'needs three hints'); for (const h of stage.hints || []) ok(sentences(h) === 1 && words(h) <= 25, `hint is not one sentence of 25 words at most: "${h}"`);
    ok(stage.reward?.text && words(stage.reward.text) <= 40, `reward is ${words(stage.reward?.text)} words (40 at most)`); if (stage.reward?.math) ok(isMathSpec(stage.reward.math), 'reward.math is not a math explainer');
    for (const c of stage.lead || []) ok(c.text && words(c.text) <= 45, `a lead card is ${words(c.text)} words (45 at most)`);
    const text = textOf(stage); ok(!smilesIn(stage.title).length, 'its title holds a drawing');
    for (const t of text) for (const s of smilesIn(t)) try { smilesSvg(s); } catch (e) { ok(false, `"${s}": ${e.message}`); }
    { const right = stage.options?.find(o => o.id === stage.answer?.choice)?.mols; const key = right && Object.values(right).map(moleculeKey); if (key) for (const t of [stage.prompt, ...(stage.hints || [])]) ok(!smilesIn(t).some(s => key.includes(moleculeKey(s))), `the answer is drawn in "${t}"`); }
    for (const t of text) { ok(!/!/.test(plain(t)), `has an exclamation mark: "${t}"`); ok(!/[\u2014]/.test(t), `has a long dash: "${t}"`); for (const b of BANNED) if (b.re.test(plain(t)) && !(b.except || []).includes(chart.id)) ok(false, `"${plain(t).match(b.re)[0]}" (${b.why}; use ${b.use}): "${t}"`); }
    if (stage.touch?.includes('molecule')) ok((stage.answer.sites || []).concat(...(stage.answer.also || [])).every(s => { const g = site.openScene(stage).graph; const A = g.atoms.find(k => k.id === s); return A && g.atoms.find(k => k.mol === A.mol) === A; }), 'names a molecule by an atom that is not its first');
    if (stage.tagsAfter) ok(!stage.after, 'has both `after` and `tagsAfter`; put the tags on `after`');
    if (stage.kind === 'choice') { ok(stage.options?.length >= 2 && stage.options.some(o => o.id === stage.answer.choice), 'its answer is not one of its options'); const right = stage.options.find(o => o.id === stage.answer.choice)?.label?.toLowerCase(); for (const h of stage.hints || []) ok(!right || !h.toLowerCase().includes(right), `a hint says the answer: "${h}"`); }
    if (stage.options) {
      const drawn = stage.options.filter(o => o.mols).length; ok(drawn === 0 || drawn === stage.options.length, 'some options are drawn and some are words');
      ok(new Set(stage.options.map(o => (o.mols ? Object.values(o.mols).map(moleculeKey).sort().join('+') : o.label))).size === stage.options.length, 'two options are the same'); if (drawn) for (const o of stage.options) try { soundScene(sc.buildDrawing({ mols: o.mols }), `option ${o.id}`); } catch (e) { ok(false, `option ${o.id}: ${e.message}`); }
    }

    let scenes = [null];
    try {
      const open = site.openScene(stage); const after = stage.after ? (stage.after.mols ? site.openScene(stage.after) : open) : null;
      if (open) { const run = stage.kind === 'arrows' ? site.runSteps(open, stage.answer.steps) : [open]; if (!ok(!run.error, `its own arrows fail: ${run.error}`)) continue; scenes = run; }
      if (after) { const run = site.runSteps(after, stage.after.play || []); if (ok(!run.error, `after: ${run.error}`)) run.forEach((s, k) => soundScene(s, `after scene ${k + 1}`)); }
      for (const [k, c] of (stage.lead || []).entries()) { if (!site.hasScene(c)) { ok(!c.play, `lead card ${k + 1} plays arrows with no molecule`); continue; } const run = site.runSteps(site.openScene(c), c.play || []); if (ok(!run.error, `lead card ${k + 1}: ${run.error}`)) run.forEach((s, j) => soundScene(s, `lead card ${k + 1} scene ${j + 1}`)); if (c.play && stage.kind === 'arrows') ok(JSON.stringify(c.mols) !== JSON.stringify(stage.mols), `lead card ${k + 1} plays this stage's own answer`); }
    } catch (e) { ok(false, e.message); continue; }
    scenes.forEach((s, k) => { if (s) { soundScene(s, `scene ${k + 1}`); if (stage.cloud !== false) builds(s, `scene ${k + 1}`); } });
    for (let k = 0; k < stepsOf(stage); k++) {
      const v = grade(stage, scenes[k], solutionOf(stage, k), k); ok(v.ok, `its own answer is refused at step ${k + 1}: ${v.msg}`); const ids = stage.kind === 'arrows' ? stage.answer.steps[k].flatMap(a => [a.from, a.to]) : stage.answer.sites || [];
      if (scenes[k]) for (const s of ids) { const why = touchable(scenes[k], { ...stage, touch: stage.touch || (stage.half ? ['atom', 'e', 'bond'] : ['atom', 'lp', 'bond']) }, s); ok(!why, `${s} ${why}`); }
    }
    if (!stage.predict) { ok((stage.slips || []).length >= 2, 'needs two slips (likely wrong answers) or more'); for (const slip of stage.slips || []) { const v = grade(stage, scenes[slip.step || 0], slip.payload, slip.step || 0); ok(!v.ok && !v.notYet, `a slip is accepted or not graded: ${JSON.stringify(slip.payload)}`); ok(!v.generic, `a slip only gets the plain line; give it a miss of its own: ${JSON.stringify(slip.payload)}`); } }
  }
  sheets(stages, chart); play(mod, chart);
}

/** The finale practices nothing, so it is held to other rules: an idea to each phase, no molecule a site has shown in a stage, and a board whose every wrong card says why. */
function finaleRules(S, stages) {
  ok(new Set(stages.map(s => s.idea)).size === stages.length && stages.every(s => S.ideas[s.idea]), 'two phases work on one idea, or on none it lists'); ok(stages.every(s => !s.lead), 'a phase of the finale teaches with a lead card');
  const shown = new Set(jobs.filter(j => !j.template && j.mod.SITE !== S).flatMap(j => site.stagesOf(j.mod.SITE)).flatMap(s => Object.values(s.mols || {}).map(moleculeKey)));
  for (const s of stages) for (const id of new Set([...(s.answer.sites || []), ...(s.answer.steps || []).flat().map(a => a.from)].map(x => x.split('.')[0]))) { const m = s.mols[id]; if (chem.parseSmiles(m.smiles || m).atoms.filter(A => A.el !== 'H').length > 4) ok(!shown.has(moleculeKey(m)), `"${s.title}" is answered on a molecule a site has shown already, ${m.smiles || m}`); }
}
/** A plan's board: each place has one right card and a reason for every other, no reason draws the right card, and the flask can and can fail to give what is asked. */
function board(s) {
  const R = s.route; const A = s.answer; const heat = R.line.find(p => p.flask); const mols = [];
  for (const p of R.line) if (p.cards) { ok(p.cards.some(c => c.id === A.route[p.id]), `${p.name}: its answer is not one of its cards`); for (const c of p.cards) { ok((c.id === A.route[p.id]) === !c.miss, `${p.name}: "${c.id}" ${c.miss ? 'is right and says it is wrong' : 'is wrong and says nothing'}`); if (c.mol) mols.push(c.mol); else for (const m of smilesIn(c.label)) mols.push(m); if (c.miss) { ok(words(c.miss) <= 40, `${p.name}: "${c.id}" gives a reason of over 40 words`); const right = p.cards.find(k => k.id === A.route[p.id]); for (const m of smilesIn(c.miss)) ok(!right.mol || moleculeKey(m) !== moleculeKey(right.mol), `${p.name}: a reason draws the answer`); } } } else if (p.show) mols.push(p.show);
  for (const m of mols) try { soundScene(sc.buildDrawing({ mols: { a: m } }), m); } catch (e) { ok(false, `${m}: ${e.message}`); }
  const [lo, hi] = R.energy.range; const good = []; for (let t = lo; t <= hi; t += 5) if (endMix(R.energy, t)[A.most] >= A.share) good.push(t); ok(good.includes(A.temp), `its own temperature gives ${Math.round(100 * endMix(R.energy, A.temp)[A.most])}% of what it asks for`); ok(good.length >= 3 && good.length <= (hi - lo) / 10, `${good.length} settings of the thermometer work (${good.join(', ')})`); ok(heat?.miss, 'a flask that gives the wrong mixture says nothing');
}

/* ------------------------------------------------------------------ 4b. sheets */

function sheets(stages, chart) {
  for (const s of stages) {
    where = `${chart.id} ${s.sectionId} ${s.inSection + 1} (${s.title}): `;
    for (const [k, S] of [s.spectrum, ...(s.lead || []).map(c => c.spectrum)].entries()) if (S?.of) { for (const f of spectra.spectrumFaults(S)) ok(false, `${k ? `lead card ${k}: ` : ''}spectrum: ${f}`); const r = spectra.readSpectrum(S); for (const id of [...(S.ring || []), ...Object.keys(S.notes || {})]) ok(spectra.peakOf(r, id), `it rings a peak that is not there, "${id}"`); count++; }
    if (s.kind === 'spectrum' && s.answer.marks) { const r = spectra.readSpectrum(s.spectrum); for (const id of [...s.answer.marks, ...(s.slips || []).flatMap(x => x.payload.marks || [])]) ok(spectra.peakOf(r, id), `"${id}" is no peak of its spectrum`); }
    if ((s.panel || s.panelAfter) && s.spectrum?.of && !s.mols) ok(['sketch', 'choice', 'number'].includes(s.kind), 'a spectrum with no molecule beside it');
    if (s.kind === 'pick' && s.spectrum?.of && s.touch?.includes('molecule')) { const mol = s.answer.sites[0].split('.')[0]; ok(moleculeKey(s.mols[mol]) === moleculeKey(s.spectrum.of), 'its spectrum is not of the molecule that is the answer'); }
    if (s.kind === 'route') board(s);
    if (s.kind === 'sketch') try { if (s.spectrum) ok(spectra.alike(chem.parseSmiles(s.answer.smiles), chem.parseSmiles(s.spectrum.of)), 'its spectrum is not of the molecule that is the answer'); else for (const t of [s.prompt, ...s.hints, ...(s.misses || []).map(m => m.msg), ...(s.lead || []).map(c => c.text)]) ok(!smilesIn(t).some(m => !/\*/.test(m) && spectra.alike(chem.parseSmiles(m), chem.parseSmiles(s.answer.smiles))), `the answer is drawn in "${t}"`); const { end } = sketch.tapsFor(s.answer.smiles); ok(spectra.alike(chem.parseSmiles(sketch.smilesOf(end).smiles), chem.parseSmiles(s.answer.smiles)), 'its answer cannot be built with the tools'); } catch (e) { ok(false, e.message); }
  }
}

/* ------------------------------------------------------------------ 6. play */

/** Work the whole site in the real chamber: every stage by touch, a wrong answer first, and a boss lost once on the way. */
function play(mod, chart) {
  const S = mod.SITE; const stages = site.stagesOf(S); tierManager.currentTier = 'T1';
  for (const [name, W, H] of GLASS) {
    setBox(W, H); const host = document.createElement('div'); document.body.appendChild(host); const reported = []; let complete = 0; let drawn = 0; let left = 0; const done = new Set();
    const ctx = { quest: chart, stage: null, done, initialStage: 0, reportStage: n => reported.push(n), reportComplete: () => { complete++; }, exit: () => { left++; }, finish: null };
    where = `${chart.id} played on a ${name}: `; let game = mod.mount(host, ctx); const say = () => host.querySelector('[data-say]').textContent; const press = d => { const k = host.querySelector(`[data-do="${d}"]`); if (!k) throw new Error(`no "${d}" key`); k.click(); };
    const settle = () => { for (let k = 0; k < 600 && (k < 4 || host.querySelector('[data-do="go"]').disabled); k++) frame(1 / 30); };
    try {
      for (let n = 0; n < stages.length; n++) {
        const stage = stages[n]; where = `${chart.id} played on a ${name}, ${stage.sectionId} ${stage.inSection + 1}: `; settle();
        for (let k = 0; k < (stage.lead || []).length; k++) { ok(host.querySelector('[data-text]').textContent.length > 5, 'an empty lead card'); press('go'); settle(); }
        for (let h = 0; h < 3; h++) press('hint'); ok(host.querySelectorAll('.hint-rung').length === 3, 'three hints do not show'); press('go'); ok(say().length > 5, 'Submit with nothing marked says nothing');
        const enter = payload => { const g = game.test; const T = g.touch; if (payload.arrows) for (const a of payload.arrows) { T.armed = null; tap(T, a.from); tap(T, a.to); } else if (payload.sites) for (const s of payload.sites) tap(T, s); else if (payload.choice) host.querySelector(`[data-id="${payload.choice}"]`).click(); else if (payload.value !== undefined) { const i = host.querySelector('.ch-number input'); i.value = String(payload.value); i.fire('input'); } else if (payload.smiles && stage.kind === 'sketch' && payload.smiles === stage.answer.smiles) build(host, g, payload.smiles); else if (payload.marks && g.panel()?.spot) for (const id of payload.marks) mark(host, g.panel(), id); else if (payload.route) plan(host, payload); else g.panel()?.set?.(payload); };
        // Three misses lose a boss, so only its first two phases are answered wrong here.
        const spare = !chart.sections[stage.sectionIndex].boss || stage.inSection < 2; const slip = spare && (stage.slips || []).find(s => !s.step); if (slip) { enter(slip.payload); press('go'); ok(/bad|Not yet|Integrity/.test(say()) || say().length > 10, 'a wrong answer gets no reason'); press('clear'); }
        for (let k = 0; k < stepsOf(stage); k++) { enter(solutionOf(stage, k)); press('go'); settle(); ok(host.querySelector('[data-say]').querySelector('.stage-success-banner'), `the right answer is not taken at step ${k + 1}: "${say()}"`); }
        if (!stage.after && stage.kind !== 'arrows' && site.hasScene(stage)) { const s = game.test.touch.scene; ok(stage.linksAfter ? s.links.length && s.off.size === (stage.hide || []).length : !s.off?.size, 'what the stage hid is not shown once it is answered'); if (stage.tagsAfter) ok(s.tags === stage.tagsAfter, 'its tags do not change once it is answered'); if (stage.answer.sites) ok(game.test.touch.sites.length === stage.answer.sites.length, 'the marks are gone from the answered stage'); }
        if (stage.after?.play?.length || stage.kind === 'arrows') { press('replay'); settle(); } else ok(!host.querySelector('[data-do="replay"]'), 'offers to play again when nothing moved'); const last = stage.inSection === S.sections[stage.sectionIndex].stages.length - 1;
        if (last && n < stages.length - 1 && host.querySelector('[data-do="go"]').textContent === 'Leave station') { const was = left; press('go'); ok(left === was + 1, 'Leave station does not leave'); game.dispose(); game = mod.mount(host, { ...ctx, initialStage: n + 1 }); } else if (n < stages.length - 1) press('go');
        played++; drawn = Math.max(drawn, host.querySelector('.ch-glass')?.ctx?.stats?.calls || 0);
      }
      where = `${chart.id} played on a ${name}: `; ok(done.size === stages.length && new Set(reported).size === stages.length, `${reported.length} of ${stages.length} stages were saved`); ok(complete >= 1, 'the finished site was not saved as complete');
      // A boss: three misses send it back to its first phase and save nothing.
      const b = chart.sections.findIndex(s => s.boss); if (b >= 0) { game.dispose(); done.clear(); reported.length = 0; const first = stages.find(s => s.sectionIndex === b); game = mod.mount(host, { ...ctx, initialStage: first.n }); settle(); if (!first.lead) { const g = game.test; for (let k = 0; k < 3; k++) { press('clear'); const p = first.slips[0].payload; if (p.arrows) p.arrows.forEach(a => { tap(g.touch, a.from); tap(g.touch, a.to); }); else if (p.sites) p.sites.forEach(s => tap(g.touch, s)); else break; press('go'); if (k === 2) ok(/Integrity lost/.test(say()), 'three misses do not end the trial'); } ok(reported.length === 0, 'a lost trial saved a phase'); } }
      const c = host.querySelector('.ch-glass')?.ctx?.stats; ok(Math.max(drawn, c?.calls || 0) > 40, `the chamber draws nothing (${drawn} calls)`); ok(!c?.nan, 'the chamber draws at a place that is not a number');
    } catch (e) { ok(false, `${e.stack?.split('\n').slice(0, 3).join(' ')}`); }
    game.dispose(); host.remove(); ok(document.querySelectorAll('.boss-hud').length === 0, 'a boss plate is left behind');
  }
}
/** A finger on a peak of the sheet. Its place has to answer with this peak and no other. */
function mark(host, panel, id) {
  const s = panel.spot(id); if (!s) throw new Error(`no peak "${id}" on the sheet`); if (panel.hit(s.x, s.y) !== id) throw new Error(`a tap on peak "${id}" marks "${panel.hit(s.x, s.y)}"`);
  const e = { clientX: s.x, clientY: s.y, pointerId: 1, pointerType: 'touch', button: 0 }; const c = host.querySelector('.ch-sheet canvas'); c.fire('pointerdown', e); c.fire('pointerup', e);
}
/** Fill a plan as a student would: a place, then its card; and the flask's thermometer and its Run key. */
function plan(host, payload) {
  const press = (sel, what) => { const k = host.querySelector(sel); if (!k) throw new Error(`no ${what} on the board`); k.click(); };
  for (const b of host.querySelectorAll('[data-at]').map(k => k.dataset.at)) { press(`[data-at="${b}"]`, `place "${b}"`); if (payload.route[b]) { press(`[data-card="${payload.route[b]}"]`, `card "${payload.route[b]}"`); continue; } const t = host.querySelector('.ch-route-flask input'); t.value = String(payload.temp); t.fire('input'); press('.ch-route-flask [data-run]', 'Run key'); for (let k = 0; k < 400; k++) frame(1 / 30); }
}
/** Draw a molecule as a student would: a tool from the card, then a tap on the glass, for every atom and bond. */
function build(host, game, smiles) {
  let held = null; for (const { tool, on, from } of sketch.tapsFor(smiles).taps) { if (tool !== held) { host.querySelector(`[data-tool="${tool}"]`).click(); held = tool; } if (from !== undefined && from !== null) tap(game.touch, game.panel().idOf(from)); tap(game.touch, game.panel().idOf(on)); }
}
/** A finger down and up on a place, turning the model first if the place is hidden from here. */
function tap(T, id) {
  const E = T.eye; const s = T.scene.sites.find(k => k.id === chem.siteId(T.scene.graph, chem.siteOf(T.scene.graph, id))); if (!s) throw new Error(`no place "${id}" on the glass`);
  for (const yaw of T.scene.drawing ? [0] : [0, 0.6, -0.6, 1.2, -1.2, 2.4, 3.1]) for (const pitch of T.scene.drawing ? [0] : [0, 0.6, -0.6, 1.2]) { E.yaw = E.toYaw = yaw; E.pitch = E.toPitch = pitch; const q = E.project(s.at); if (T.hit(q) !== s.id) continue; const e = { clientX: q.x, clientY: q.y, pointerId: 1, pointerType: 'mouse', button: 0 }; T.canvas.fire('pointerdown', e); T.canvas.fire('pointerup', e); return; }
  throw new Error(`"${id}" cannot be touched`);
}

if (bad.length) { console.error(`verify:chamber: ${bad.length} of ${count} checks failed\n`); for (const b of bad.slice(0, 60)) console.error(`  ${b}`); if (bad.length > 60) console.error(`  and ${bad.length - 60} more`); process.exit(1); }
console.log(`verify:chamber: ${count} checks passed; ${played} stages played by touch (laptop, phone, phone held sideways).`);
process.exit(0);

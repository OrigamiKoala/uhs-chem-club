/**
 * verify-avalon.mjs — The outside of the Avalon is the same ship wherever it is drawn.
 *
 *   1. THE LANDING PAGE'S SHIP IS THE 3D ONE: the same outline from the side, from above and from ahead, to the width of a hand.
 *   2. THE PIXEL SHIP IS THE 3D ONE: `src/pixel/avalon.json` is what `tools/gen-avalon-sprites.mjs` draws from it today, and every world the
 *      game walks has its landing spot (`verify:voyage` holds the spots to the solver).
 *   3. THE SURVEY LANDER HAS NO RAMP: nothing hangs under its hull between the legs.
 *   4. THERE ARE TWO SHIPS: nothing else in `src/` builds or draws one, and the films fly only those two.
 *   5. THE NAME IS PAINTED ON THE LANDING PAGE'S SHIP ONLY.
 *
 * To look at them side by side: node tools/avalon-views.mjs <dir>.     npm run verify:avalon
 */
import { readFileSync, readdirSync } from 'node:fs';
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
const THREE = await import('three');
const { avalonPixels, shipTriangles, silhouette } = await import('./lib/avalon-pixels.mjs');
const { buildShip, SOLID_STRIDE, NAMEPLATE } = await import('../src/landing/build.js');
const { buildLander } = await import('../src/three/erebus/lander.js');
const { HULL_WINDOWS } = await import('../src/three/ship-rooms.js');
const { OUT_X } = await import('../src/shared/avalon-shape.js');
const { PLACES } = await import('../src/pixel/places.js');

let failed = 0;
const check = (ok, msg) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failed++; };
const src = p => new URL(`../src/${p}`, import.meta.url);

/* ---- 1 */
{
  const v = buildShip(), page = [];
  for (let i = 0; i < v.length; i += SOLID_STRIDE * 3) page.push([0, 1, 2].map(c => new THREE.Vector3(v[i + c * SOLID_STRIDE], v[i + c * SOLID_STRIDE + 1], v[i + c * SOLID_STRIDE + 2])));
  const world = shipTriangles().filter(t => !t.rig).map(t => t.p);
  for (const [name, view] of [['the side', p => [p.z, -p.y]], ['above', p => [p.x, p.z]], ['ahead', p => [p.x, -p.y]]]) {
    const a = silhouette(world, view), b = silhouette(page, view);
    let both = 0, one = 0, out = 0;
    for (const k of a) (b.has(k) ? both++ : one++);
    for (const k of b) if (!a.has(k)) { one++; out++; }
    check(both > 1000 && one / both < 0.01, `the landing page's ship has the 3D ship's outline from ${name} (${(100 * one / both).toFixed(2)} % apart)`);
    check(out / both < 0.0015, `nothing sticks out of it that the 3D ship does not have (${(100 * out / both).toFixed(2)} %)`);
  }
  // The inside, drawn only on the landing page, stays inside the skin.
  const poke = page.flat().filter(p => p.y > -1 && p.y < 4.9 && p.z > -10.4 && p.z < 1.1 && Math.abs(p.x) < OUT_X - 0.05 && Math.abs(p.x) > 5.2 && p.y > 4.3 + (OUT_X - Math.abs(p.x)) * 0.55 / 0.9 + 0.01);
  check(!poke.length, `its rooms do not come through the edge of the roof${poke.length ? ` (${poke.length} corners, such as ${poke[0].toArray().map(c => c.toFixed(2))})` : ''}`);
}

/* ---- 2 */
{
  const have = JSON.parse(readFileSync(src('pixel/avalon.json'), 'utf8')), now = JSON.parse(JSON.stringify(avalonPixels()));
  const old = Object.keys(now).filter(k => JSON.stringify(have[k]) !== JSON.stringify(now[k]));
  check(!old.length, `the pixel ship is drawn from the 3D ship as it is now${old.length ? ` (not ${old.join(', ')}: node tools/gen-avalon-sprites.mjs --ship)` : ''}`);
  const none = Object.entries(PLACES).filter(([k, p]) => p.kind === 'world' && !have.landings[k]).map(([k]) => k);
  check(!none.length, `it has a landing spot on every world${none.length ? `: not ${none.join(', ')} (node tools/gen-avalon-sprites.mjs)` : ''}`);
}

/* ---- 3 */
{
  const { group } = buildLander({}), low = [], p = new THREE.Vector3();
  group.updateMatrixWorld(true);
  group.traverse(o => {
    const at = o.isMesh && o.geometry.attributes.position; if (!at) return;
    for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld); if (p.y < 1.4 && Math.abs(p.x) < 1.35) low.push(p.toArray().map(c => +c.toFixed(2))); }
  });
  check(!low.length, `the survey lander has nothing under its hull but its legs${low.length ? ` (${low.length} points, such as ${low[0]})` : ''}`);
}

/* ---- 4 and 5 */
{
  const files = readdirSync(src(''), { recursive: true }).filter(f => f.endsWith('.js')).map(String), text = new Map(files.map(f => [f, readFileSync(src(f), 'utf8')]));
  // The worlds' own vessels: wrecks and work boats that are never the player's.
  const OTHERS = new Set(['three/bellows/yard-east.js buildFreighter', 'three/tallow/hauler.js buildHauler']);
  const SHIPS = new Set(['landing/build.js buildShip', 'three/ship-exterior.js buildShipExterior', 'three/erebus/lander.js buildLander']);
  const more = [];
  for (const [f, t] of text) for (const m of t.matchAll(/(?:function|const)\s+((?:build|make|paint)\w*(?:Ship|Avalon|Freighter|Shuttle|Lander|Hauler))\b/g)) { const k = `${f} ${m[1]}`; if (!SHIPS.has(k) && !OTHERS.has(k)) more.push(k); }
  check(!more.length, `the Avalon and its survey lander are the only ships built${more.length ? `: also ${more.join(', ')}` : ''}`);
  const users = (name, allowed) => [...text].filter(([f, t]) => new RegExp(`\\b${name}\\(`).test(t) && !allowed.includes(f)).map(([f]) => f);
  const stray = [...users('buildLander', ['three/erebus/lander.js', 'three/world.js']), ...users('buildShipExterior', ['three/ship-exterior.js', 'three/voyage.js'])];
  check(!stray.length, `each is stood up in one place${stray.length ? `: also ${stray.join(', ')}` : ''}`);
  const pixel = [...text].filter(([f, t]) => f.startsWith('pixel/') && /\b(SHIP|AVALON)\w*\s*=\s*\[/.test(t)).map(([f]) => f);
  check(!pixel.length, `no pixel ship is drawn by hand${pixel.length ? `: ${pixel.join(', ')}` : ''}`);

  const films = ['films', 'loops'].flatMap(d => readdirSync(new URL(`./briefing-films/${d}/`, import.meta.url)).filter(f => f.endsWith('.py')).map(f => [f, readFileSync(new URL(`./briefing-films/${d}/${f}`, import.meta.url), 'utf8')]));
  const odd = films.filter(([f, t]) => [...t.matchAll(/craft\('(\w+)'\)/g)].some(m => !(m[1] === 'LANDER' || (m[1] === 'AVALON' && f === 'intro.py')))).map(([f]) => f);
  check(!odd.length, `the films fly the lander, or the Avalon in flight (\`avalon(k)\` in intro.py)${odd.length ? `; not ${odd.join(', ')}` : ''}`);

  const painted = ['three/ship-exterior.js', 'three/erebus/lander.js', 'shared/avalon-shape.js', 'pixel/avalon.js'].filter(f => /fillText|drawText|['"`]AVALON['"`]/.test(text.get(f)));
  check(!painted.length, `no ship in the worlds, the films or the pixel game has a name on its side${painted.length ? `: ${painted.join(', ')}` : ''}`);
  const [x, foot, , em] = NAMEPLATE, top = Math.max(...HULL_WINDOWS.filter(w => w.side < 0).map(w => w.y + (w.r || w.h / 2) + 0.12));
  check(/letters\(\['AVALON'\]/.test(text.get('landing/journey.js')) && x < -OUT_X && foot > top && foot + 0.7 * em < 3.48, "the landing page's ship has AVALON on its port side, between the portholes and the pipe");
}

console.log(failed ? `\nAVALON FAILED: ${failed}` : '\nAVALON OK');
process.exit(failed ? 1 : 0);

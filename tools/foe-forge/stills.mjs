#!/usr/bin/env node
/**
 * stills.mjs — The pictures of the bosses' bodies for 3D Off, taken from the game's own 3D bodies: one of each body for every part it has lost.
 *
 *   npm run dev                                       (on :3000, or name the address with --url)
 *   node tools/foe-forge/stills.mjs [id ...] [--url http://localhost:3000]
 *
 * Writes `public/foes/<id>/still-0.webp` to `still-4.webp`. Run it after a body is baked again or `foe3d.js` lights one another way.
 */
import { createRequire } from 'node:module';
import { writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FOES } from '../../src/learn/chamber/foe.js';
import { STILL, SPAN } from '../../src/learn/chamber/foe3d-files.js';

const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const args = process.argv.slice(2); const u = args.indexOf('--url'); const url = u >= 0 ? args.splice(u, 2)[1] : 'http://localhost:3000';
const all = Object.values(FOES); const want = args.length ? all.filter(f => args.includes(f.id)) : all; const out = fileURLToPath(new URL('../../public/foes/', import.meta.url));
const bin = '/opt/pw-browsers/chromium'; const browser = await chromium.launch({ headless: true, ...(existsSync(bin) ? { executablePath: bin } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: STILL.w, height: STILL.h } }); let bad = 0; page.on('pageerror', e => { bad++; console.error(String(e)); });
await page.route('**/__still', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0;background:#000"><canvas></canvas></body>' })); await page.goto(`${url}/__still`);
await page.evaluate(async ({ STILL, SPAN }) => {
  const { createRenderer } = await import('/src/three/gpu/renderer.js'); const { loadFoe, Foe3D } = await import('/src/learn/chamber/foe3d.js'); const { View3D } = await import('/src/learn/chamber/view3d.js'); const { Eye } = await import('/src/learn/chamber/eye.js');
  const canvas = document.querySelector('canvas'); const r = await createRenderer({ canvas, forceWebGL: true, toneMapping: 4, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(STILL.w, STILL.h); r.toneMappingExposure = 1.28; // the ship's exposure, which the chamber is seen at
  // The free part of the glass that makes the still's height show STILL.metres of the body, with nothing else in the chamber.
  const eye = new Eye(); const h = STILL.h * SPAN.h / STILL.metres; const w = 1e4; eye.setGlass(STILL.w, STILL.h, { x: (STILL.w - w) / 2, y: (STILL.h - h) / 2, w, h }); eye.frame([]); const view = new View3D(eye);
  window.shoot = async (id, shed, gone) => {
    const foe = new Foe3D(await loadFoe(id), { shed, calm: true }); foe.motion.stand(gone); view.setFoe(foe); view.update(0.016); r.render(view.scene, view.camera); await new Promise(k => setTimeout(k, 60)); r.render(view.scene, view.camera);
    const c = document.createElement('canvas'); c.width = STILL.w; c.height = STILL.h; c.getContext('2d').drawImage(canvas, 0, 0); view.setFoe(null); foe.dispose(); return c.toDataURL('image/webp', 0.82).split(',')[1];
  };
}, { STILL, SPAN });
for (const { id, shed } of want) { let kb = 0; for (let k = 0; k <= shed.length; k++) { const b = Buffer.from(await page.evaluate(a => window.shoot(...a), [id, shed, k]), 'base64'); if (b.length < 9000) { bad++; console.error(`${id} ${k}: the still is nearly empty (${b.length} bytes)`); } writeFileSync(`${out}${id}/still-${k}.webp`, b); kb += b.length / 1024; } console.log(`${id}: ${shed.length + 1} stills, ${Math.round(kb)} KB`); }
await browser.close(); process.exit(bad ? 1 : 0);

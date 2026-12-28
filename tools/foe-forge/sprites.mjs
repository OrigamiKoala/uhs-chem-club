#!/usr/bin/env node
/**
 * sprites.mjs — The pixel bodies of the bosses for the fights at 3D Off, taken from the game's own 3D bodies (`src/learn/fight/lab/sprites.js`).
 *
 *   npm run dev                                         (on :3000, or name the address with --url)
 *   node tools/foe-forge/sprites.mjs [id ...] [--url http://localhost:3000]
 *
 * Writes `public/foes/<id>/sprite.png` and `sprite.json`. Run it after a body is baked again. Each part keeps its place and what it hangs on, so
 * the pixel body is moved by the same `Motion` as the built one.
 */
import { createRequire } from 'node:module';
import { writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url), { chromium } = require('playwright'); const args = process.argv.slice(2), u = args.indexOf('--url'), url = u >= 0 ? args.splice(u, 2)[1] : 'http://localhost:3000';
const out = fileURLToPath(new URL('../../public/foes/', import.meta.url)), want = args.length ? args : readdirSync(out).filter(d => d !== 'orb' && existsSync(`${out}${d}/body.json`)); const bin = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({ headless: true, ...(existsSync(bin) ? { executablePath: bin } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
const page = await browser.newPage(); page.on('pageerror', e => { bad++; console.error(String(e)); }); await page.route('**/__sprites', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })); await page.goto(`${url}/__sprites`);
for (const id of want) { const { png, meta } = await page.evaluate(i => import('/src/learn/fight/lab/sprites.js').then(m => m.makeSprites(i)), id); const b = Buffer.from(png, 'base64'); if (b.length < 4000) { bad++; console.error(`${id}: the sprite is nearly empty`); } writeFileSync(`${out}${id}/sprite.png`, b); writeFileSync(`${out}${id}/sprite.json`, `${JSON.stringify(meta)}\n`); console.log(`${id}: ${meta.parts.length} parts, ${(b.length / 1024).toFixed(0)} KB`); }
await browser.close(); process.exit(bad ? 1 : 0);

#!/usr/bin/env node
/**
 * verify-pictures.mjs — every photograph a world asks for is there, and is part of the built site.
 *
 * A picture that does not come leaves its plain stand-in, so a lost one shows as a flat grey wall and nothing else. Each world that takes its
 * pictures from a store (`scan/store.js`, `materials/pictures.js`, `materials/scan-pictures.js`, `verdigris/pictures.js`) is built headlessly
 * with the store telling which files it was asked for; each must lie under `public/`, with its half-size copy for a phone, and must not be on the
 * list of files left out of the build (`build/slim.mjs`).
 *
 *   node tools/verify-pictures.mjs [world ...]     (three worlds at a time, each in a process of its own)
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const self = fileURLToPath(import.meta.url), root = path.join(path.dirname(self), '..');
const WORLDS = {
  tallow: 'TallowWorld', lanternfall: 'LanternfallWorld', ligar: 'LigarWorld', bellows: 'BellowsWorld', ember: 'EmberReachWorld', mirrowen: 'MirrowenWorld',
  kettle: 'KettleWorld', teeter: 'TeeterWorld', verdigris: 'VerdigrisWorld', brinewire: 'BrinewireWorld', quicklight: 'QuicklightWorld',
  lodestone: 'LodestoneWorld', cinderhalo: 'CinderHaloWorld', touchstone: 'TouchstoneWorld'
};

if (process.argv[2] === '--ask') {
  const { registerHooks } = await import('node:module');
  const asked = globalThis.__asked = new Set();
  const PICTURE = 'function picture(name) {', LOADS = 'const loads = new Map();';
  // What each store calls the address of the picture `k`.
  const STORES = {
    '/three/scan/store.js': ['EARLY', k => `url(${k}, false)`], '/three/materials/pictures.js': ['EARLY', k => '`${real}/${' + k + '}.jpg`'],
    '/three/materials/scan-pictures.js': ['EARLY', k => '`${base}/${' + k + '}.jpg`'],
    '/three/verdigris/pictures.js': ['EARLY', k => "`${REAL}/${" + k + "}.${CUT.has(" + k + ") ? 'webp' : 'jpg'}`"]
  };
  registerHooks({ load(url, context, next) {
    const got = next(url, context), store = Object.keys(STORES).find(s => url.split('?')[0].endsWith(s));
    if (!store) return got;
    const [early, at] = STORES[store], was = got.source.toString();
    if (!was.includes(PICTURE) || !was.includes(LOADS)) throw new Error(`${store} has changed: teach tools/verify-pictures.mjs to listen to it`);
    return { ...got, source: was.replace(PICTURE, `${PICTURE} globalThis.__asked.add(${at('name')});`).replace(LOADS, `${LOADS} queueMicrotask(() => { for (const k of Object.keys(${early})) globalThis.__asked.add(${at('k')}); });`) };
  } });
  const { installDomShim } = await import('./lib/dom-shim.mjs');
  installDomShim({ tier: 'T1' });
  const world = process.argv[3];
  new (await import(`../src/three/${world}.js`))[WORLDS[world]](null);
  await new Promise(done => setTimeout(done, 20));
  fs.writeSync(1, `\n@@${JSON.stringify([...asked])}\n`);
  process.exit(0);
}

const { NOT_SERVED } = await import('../build/slim.mjs');
const left = new Set(NOT_SERVED), queue = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WORLDS);
let failures = 0;
const fail = m => { console.error(`  FAIL ${m}`); failures++; };
const ask = world => new Promise(done => {
  const child = spawn(process.execPath, [self, '--ask', world], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] }), out = [], err = [];
  child.stdout.on('data', d => out.push(d)); child.stderr.on('data', d => err.push(d));
  child.on('close', () => { const line = Buffer.concat(out).toString().split('\n').find(l => l.startsWith('@@')); done(line ? JSON.parse(line.slice(2)) : Buffer.concat(err).toString().trim().slice(-600)); });
});
await Promise.all([1, 2, 3].map(async () => {
  for (let world; (world = queue.shift());) {
    const asked = await ask(world);
    if (!Array.isArray(asked)) { fail(`${world} was not built: ${asked}`); continue; }
    if (asked.length < 10) fail(`${world} asked for only ${asked.length} pictures: is its store one this check listens to?`);
    for (const url of asked) {
      const small = url.replace(/\/([^/]+)$/, '/small/$1');
      for (const f of [url, small]) if (!fs.existsSync(path.join(root, 'public', f))) fail(`${world} asks for ${f}, which is not there`);
      if (left.has(url.slice(1))) fail(`${world} asks for ${url}, which build/slim.mjs leaves out of the site (NOT_SERVED)`);
    }
    console.log(`  ok   ${world}: ${asked.length} pictures`);
  }
}));
console.log(failures ? `\n${failures} PROBLEM(S) FOUND` : '\nEVERY PICTURE IS THERE');
process.exit(failures ? 1 : 0);

#!/usr/bin/env node
/**
 * verify-all.mjs — Runs every `verify:*` script in package.json in parallel, then runs `npm run build`. Buffers
 * per-task output and prints full logs on any failure.
 *
 * KEEPS THE MACHINE USABLE WHILE IT RUNS. It used to start one check per core at normal priority: on an 8-core
 * laptop that was every core busy, and the browser, its GPU process and the window server stalled behind it (the
 * game open in a tab froze while an agent ran the suite). Now it runs at most half the cores at once (VERIFY_JOBS to
 * change) and every check, the build included, runs at low priority (nice 10), so anything the person is doing
 * comes first.
 */

import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { cpus, setPriority, availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Nice value for every check: below the person's own apps. */
const LOW_PRIORITY = 10;
// Set on this process before anything is started: every check and the build inherit it.
try { setPriority(LOW_PRIORITY); } catch (e) { /* not permitted: runs at normal priority */ }
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const verbose = process.argv.includes('--verbose') || process.env.VERIFY_VERBOSE === '1';

// Too slow for every run, and only the laboratory can break them: run by name after an edit to `src/learn/lab/` or `src/learn/quests/unit15/`.
const BY_NAME = new Set(['verify:labs', 'verify:labview']);

const jobs = [];
for (const [name, cmd] of Object.entries(pkg.scripts)) {
  if (!name.startsWith('verify:') || BY_NAME.has(name)) continue;
  const parts = cmd.split('&&').map(s => s.trim()).filter(Boolean);
  if (parts.length === 1) {
    jobs.push({ name, cmd: parts[0] });
  } else {
    parts.forEach((p, i) => jobs.push({ name: `${name}#${i + 1}`, cmd: p }));
  }
}

// Start the slowest checks first so they overlap with the rest of the suite.
const PRIORITY = new Map([
  ['verify:bench', -2], ['verify:npc', -1], ['verify:walk', 0], ['verify:intros', 1],
  ['verify:run', 2], ['verify:arena', 3], ['verify:voyage', 4], ['verify:mirrowen', 5],
  ['verify:quicklight', 6], ['verify:thornmere', 7], ['verify:lodestone', 8],
  ['verify:table', 9], ['verify:learn', 10]
]);
const rank = job => PRIORITY.get(job.name) ?? PRIORITY.get(job.name.split('#')[0]) ?? 99;
jobs.sort((a, b) => rank(a) - rank(b));

// Checks that measure wall-clock frame step time must run without parallel workers competing for CPU.
const SOLO = new Set(['verify:thornmere#5']);
const parallelQueue = [];
const soloQueue = [];
jobs.forEach((job, idx) => (SOLO.has(job.name) ? soloQueue : parallelQueue).push(idx));

function runCommand(cmd) {
  return new Promise(resolve => {
    const t0 = performance.now();
    const child = spawn(cmd, { cwd: root, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    child.stdout.on('data', d => out.push(d));
    child.stderr.on('data', d => out.push(d));
    child.on('close', code => {
      resolve({
        code: code ?? 1,
        ms: performance.now() - t0,
        output: Buffer.concat(out).toString('utf8')
      });
    });
  });
}

const tStart = performance.now();
const cores = typeof availableParallelism === 'function' ? availableParallelism() : cpus().length;
const concurrency = Math.max(1, Number(process.env.VERIFY_JOBS) || Math.floor(cores / 2));
let next = 0;
const results = new Array(jobs.length);

async function runJob(idx) {
  const job = jobs[idx];
  const res = await runCommand(job.cmd);
  results[idx] = { ...job, ...res };
  const secs = (res.ms / 1000).toFixed(2);
  if (res.code === 0) {
    console.log(`  ok   ${job.name} (${secs}s)`);
    if (verbose && res.output.trim()) console.log(res.output);
    // A check may pass and still have something to say.
    else for (const line of res.output.split('\n')) if (/^\s*warn /.test(line)) console.log(`       ${line.trim()}`);
  } else {
    console.log(`  FAIL ${job.name} (${secs}s)`);
  }
}

async function worker() {
  while (true) {
    const q = next++;
    if (q >= parallelQueue.length) return;
    await runJob(parallelQueue[q]);
  }
}

console.log(`Running ${jobs.length} verification checks across ${concurrency} workers...\nNot run here, for an edit to the laboratory: ${[...BY_NAME].join(', ')}\n`);
await Promise.all(Array.from({ length: concurrency }, () => worker()));
for (const idx of soloQueue) {
  await runJob(idx);
}

const failed = results.filter(r => r.code !== 0);
if (failed.length) {
  console.log(`\n${failed.length} check(s) failed:\n`);
  for (const f of failed) {
    console.log(`=== ${f.name} (${f.cmd}) ===`);
    console.log(f.output);
  }
  process.exit(1);
}

console.log('\nRunning production build...');
const build = await runCommand(pkg.scripts.build);
console.log(`  ${build.code === 0 ? 'ok  ' : 'FAIL'} build (${(build.ms / 1000).toFixed(2)}s)`);
if (build.code !== 0) {
  console.log(build.output);
  process.exit(1);
}

const total = ((performance.now() - tStart) / 1000).toFixed(2);
console.log(`\nALL ${jobs.length} CHECKS + BUILD OK in ${total}s`);

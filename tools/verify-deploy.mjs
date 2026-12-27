#!/usr/bin/env node
/**
 * verify-deploy.mjs — Ensures the Vercel deployment and Vite build never load
 * or ship repository-only files (docs/, archive/, scratch/, tools/, apps-script/,
 * license markdown, .DS_Store) while keeping them tracked in git, and verifies
 * the custom 404 entry stays decoupled from the main app bundle.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
const ok = (m) => console.log(`  ok   ${m}`);
const fail = (m) => { console.error(`  FAIL ${m}`); failures++; };
const check = (name, cond, extra = '') => (cond ? ok(name) : fail(`${name}${extra ? ' — ' + extra : ''}`));

console.log('Deployment hygiene & 404 isolation checks\n');

/* ---- 1. .vercelignore ---- */
const ignorePath = path.join(root, '.vercelignore');
if (!fs.existsSync(ignorePath)) {
  fail('.vercelignore is missing');
} else {
  const lines = fs.readFileSync(ignorePath, 'utf8')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('#'));
  const required = [
    'docs/', 'archive/', 'scratch/', 'tools/', 'apps-script/', 'assets-src/',
    '.agents/', '.claude/', '.impeccable/',
    'PRODUCT.md', 'CLAUDE.md', 'DESIGN.md', 'AGENTS.md',
    'public/**/*.md', 'public/**/LICENSE*', '**/.DS_Store'
  ];
  const missing = required.filter(r => !lines.includes(r));
  check('.vercelignore excludes all non-site directories and docs', missing.length === 0, `missing: ${missing.join(', ')}`);
  check('.vercelignore keeps README.md (required by src/screens/info.js)', !lines.includes('README.md'));
}

/* ---- 2. vercel.json ---- */
{
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const rewrites = Array.isArray(cfg.rewrites) ? cfg.rewrites : [];
  const hasCatchAll = rewrites.some(r => r.source === '/(.*)' || r.destination === '/index.html');
  check('vercel.json has no catch-all /(.*) -> /index.html rewrite (enables real HTTP 404)', !hasCatchAll);
  const hasApiRewrite = rewrites.some(r => r.source === '/api/(.*)' && r.destination === '/api/[...route].js');
  check('vercel.json routes /api/(.*) to /api/[...route].js', hasApiRewrite);
  const fnExcludes = cfg.functions?.['api/[...route].js']?.excludeFiles || '';
  check('vercel.json excludes docs/ and archive/ from serverless function bundle',
    fnExcludes.includes('docs/**') && fnExcludes.includes('archive/**'));
}

/* ---- 3. Source & API import scan ---- */
{
  const BLOCKED = ['docs', 'archive', 'scratch', 'tools', 'apps-script', 'assets-src', '.agents', '.claude', '.impeccable'];
  const walk = (dir, out = []) => {
    if (!fs.existsSync(dir)) return out;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, out);
      else if (/\.(js|mjs|css|html)$/.test(e.name)) out.push(p);
    }
    return out;
  };
  const files = [...walk(path.join(root, 'src')), ...walk(path.join(root, 'api')), path.join(root, 'index.html'), path.join(root, '404.html')];
  const importRe = /(?:from|import)\s*(?:\(\s*)?['"]([^'"]+)['"]/g;
  const urlRe = /(?:fetch\s*\(\s*|(?:href|src)\s*=\s*)['"]\/([^'"]+)['"]/g;
  const violations = [];

  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:\\'"])\/\/[^\n]*/g, '$1');
    const relFile = path.relative(root, file);

    for (const m of raw.matchAll(importRe)) {
      const spec = m[1].split('?')[0];
      if (!spec.startsWith('.')) continue;
      const resolved = path.relative(root, path.resolve(path.dirname(file), spec)).split(path.sep).join('/');
      if (BLOCKED.some(d => resolved === d || resolved.startsWith(`${d}/`))) {
        violations.push(`${relFile} imports ${resolved}`);
      }
    }
    for (const m of raw.matchAll(urlRe)) {
      const seg = m[1].split('/')[0];
      if (BLOCKED.includes(seg)) {
        violations.push(`${relFile} references /${m[1]}`);
      }
    }
  }
  check('no website source or API file imports or fetches docs/archive/tools/scratch', violations.length === 0, violations.join('; '));
}

/* ---- 4. Custom 404 isolation ---- */
{
  const html404 = path.join(root, '404.html');
  const entry404 = path.join(root, 'src/not-found-entry.js');
  check('standalone 404.html exists', fs.existsSync(html404));
  check('src/not-found-entry.js exists', fs.existsSync(entry404));
  if (fs.existsSync(entry404)) {
    const src = fs.readFileSync(entry404, 'utf8');
    check('404 entry never pulls in three, katex, or main.js', !/['"](three|katex|\.\/main)/.test(src));
  }
}

/* ---- 5. Built dist/ check (when dist/ is present) ---- */
const distDir = path.join(root, 'dist');
if (fs.existsSync(distDir)) {
  const badFiles = [];
  const BLOCKED_TOP = new Set(['docs', 'archive', 'scratch', 'tools', 'apps-script', 'assets-src', '.agents', '.claude', '.impeccable']);
  const walkDist = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      const rel = path.relative(distDir, full).split(path.sep).join('/');
      if (e.isDirectory()) {
        if (BLOCKED_TOP.has(rel.split('/')[0])) badFiles.push(rel);
        else walkDist(full);
      } else {
        if (e.name === '.DS_Store' || /^LICENSE(\..+)?$/i.test(e.name) || /\.(md|pdf)$/i.test(e.name)) {
          badFiles.push(rel);
        }
      }
    }
  };
  walkDist(distDir);
  check('dist/ contains built 404.html and index.html',
    fs.existsSync(path.join(distDir, '404.html')) && fs.existsSync(path.join(distDir, 'index.html')));
  check('dist/ contains zero docs, archive, .DS_Store, .md, .pdf, or LICENSE files',
    badFiles.length === 0, badFiles.slice(0, 10).join(', '));
}

console.log(`\n${failures === 0 ? 'DEPLOY HYGIENE OK' : failures + ' PROBLEM(S) FOUND'}`);
process.exit(failures === 0 ? 0 : 1);

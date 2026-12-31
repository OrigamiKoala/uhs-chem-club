/**
 * pages.mjs — the pages a search engine can read: /topics, one page per unit at /topics/<slug>, /about, and sitemap.xml.
 *
 * The game is one address with `#` routes, and a search engine drops everything after the `#`, so on its own the whole
 * site is one page with a title and a tagline. These pages are plain HTML made at build time from what the game already
 * teaches: the glossary (definitions), the question bank (practice, answers folded away) and README.md (/about).
 * `topics.mjs` names each page and lists its questions; `page.html` is the frame; `src/styles/pages.css` the look.
 *
 * Loaded by vite.config.js through a real Node import, never bundled into the config: curriculum.js points at every bench.
 * Runs on Vercel, so it needs nothing from `tools/`. `npm run verify:seo` holds it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLDS } from '../src/learn/curriculum.js';
import { getBank } from '../src/learn/bank.js';
import { glossaryFor } from '../src/learn/glossary/index.js';
import { renderMath } from '../src/ui/math.js';
import { stripMath } from '../src/ui/math-strip.js';
import { renderMarkdown, slugify } from '../src/ui/markdown.js';
import { esc } from '../src/ui/escape.js';
import { TOPICS } from './topics.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
/** The site's one public address. The same build also answers on *.vercel.app; every page names this one as the original. */
export const SITE = 'https://chem.trscienceclub.org';
export const FRAME = 'page.html';

const TOKEN = /(?<!\\)\$\$[\s\S]+?(?<!\\)\$\$|(?<!\\)\$(?!\s)(?:[^$\n]|\\\$)+?(?<!\s)(?<!\\)\$/g;
/** renderMath, with each formula named for a screen reader (KaTeX hides its drawing from them). */
function math(text) {
  const names = (String(text).match(TOKEN) || []).filter(t => !t.includes('\\smiles{')).map(stripMath);
  let i = 0;
  const html = renderMath(text).replace(/<span class="katex">/g, () => `<span class="katex" role="math" aria-label="${esc(names[i++] ?? '')}">`);
  if (i !== names.length) throw new Error(`pages.mjs: ${names.length} formulas but ${i} drawn in "${text}"`);
  return html;
}
/** Some glossaries write a definition as a sentence, others as a phrase with no full stop. */
const sentence = s => (/[.!?]$/.test(s.trim()) ? cap(s.trim()) : `${cap(s.trim())}.`);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** The options in a fixed order of their own: in the bank the right one is often first, and the game shuffles them. */
function shuffled(problem) {
  let h = 2166136261;
  for (const c of problem.id + problem.question) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const out = problem.options.slice();
  for (let i = out.length - 1; i > 0; i--) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; const j = Math.floor(h / 4294967296 * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

function questionHtml(p) {
  const options = shuffled(p), right = options.findIndex(o => o.id === p.answer);
  return `<li>
  <p>${math(p.question)}</p>
  <ol>${options.map(o => `<li>${math(o.label)}</li>`).join('')}</ol>
  <details><summary>Show the answer</summary><p><strong>${'ABCDEFGH'[right]}.</strong> ${math(p.explanation)}</p></details>
</li>`;
}

const crumbs = list => ({
  '@type': 'BreadcrumbList',
  itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url }))
});

/** Every unit that can be played, with its page's facts. A unit with no entry in topics.mjs stops the build. */
export function topics() {
  return WORLDS.filter(w => w.status === 'live').map(world => {
    const t = TOPICS[world.id];
    if (!t) throw new Error(`build/topics.mjs has no page for ${world.id} (${world.title}): add a slug, a name, a description and questions.`);
    const bank = getBank(world.id);
    const all = new Map([...bank.end, ...Object.values(bank.bench).flatMap(b => b.problems || [])].map(p => [p.id, p]));
    const questions = t.questions.map(id => { if (!all.has(id)) throw new Error(`build/topics.mjs: ${world.id} has no question "${id}".`); return all.get(id); });
    const quests = world.quests.filter(q => q.status === 'live' && q.arena !== 'boss');
    const terms = glossaryFor(world.quests.at(-1).id)?.terms.filter(x => !t.leaveOut?.includes(x.term)) ?? [];
    const sections = quests.map(q => ({ id: slugify(stripMath(q.title)), title: q.title, terms: terms.filter(x => x.quest === q.id), questions: questions.filter(p => p.quest === q.id) }))
      .filter(s => s.terms.length || s.questions.length);
    return { ...t, line: t.line ?? world.line, world, sections, url: `/topics/${t.slug}`, image: `/briefings/${world.id}.jpg` };
  });
}

function topicPage(t, prev, next) {
  const body = `
<p class="pg-crumbs"><a href="/topics">Chemistry topics</a></p>
<h1>${esc(t.name)}</h1>
<p>${math(t.line)}</p>
<nav class="pg-contents" aria-label="On this page"><h2>On this page</h2><ul>${t.sections.map(s => `<li><a href="#${s.id}">${math(s.title)}</a></li>`).join('')}</ul></nav>
<figure class="pg-picture"><img src="${t.image}" width="1280" height="720" loading="lazy" alt="${esc(`${t.world.world}, the place in Avalon where ${t.name.toLowerCase()} is taught`)}"><figcaption>${esc(t.world.world)}, where you learn this in <a href="/">Avalon</a>, a video game to teach chemistry.</figcaption></figure>
${t.sections.map(s => `<section id="${s.id}">
<h2>${math(s.title)}</h2>
${s.terms.length ? `<dl class="pg-terms">${s.terms.map(x => `<dt>${math(cap(x.term))}</dt><dd>${math(sentence(x.gloss))}</dd>`).join('\n')}</dl>` : ''}
${s.questions.length ? `<h3>Practice</h3>\n<ul class="pg-questions">${s.questions.map(questionHtml).join('\n')}</ul>` : ''}
</section>`).join('\n')}
<nav class="pg-next" aria-label="Other topics">${prev ? `<a href="${prev.url}">Previous: ${esc(prev.name)}</a>` : ''}${next ? `<a href="${next.url}">Next: ${esc(next.name)}</a>` : ''}</nav>`;
  // A search result shows about 60 characters of a title, " | Avalon" included.
  const long = `${t.name}: Definitions and Practice Problems`;
  return {
    url: t.url, title: long.length > 56 ? `${t.name}: Practice Problems` : long, description: t.description, image: t.image, body,
    data: [crumbs([['Avalon', '/'], ['Chemistry topics', '/topics'], [t.name, t.url]]), {
      '@type': 'LearningResource', name: t.name, description: t.description, url: SITE + t.url, image: SITE + t.image, inLanguage: 'en',
      isAccessibleForFree: true, educationalLevel: 'High school', learningResourceType: ['Glossary', 'Practice problems'],
      about: { '@type': 'Thing', name: 'Chemistry' }, teaches: t.sections.map(s => stripMath(s.title)), isPartOf: { '@id': `${SITE}/#website` }
    }]
  };
}

export function pages() {
  const all = topics();
  const readme = renderMarkdown(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')).html;
  return [
    {
      url: '/topics', title: 'Chemistry Topics: Definitions and Practice Problems', image: '/art/landing-reel.jpg',
      description: 'High school and AP Chemistry by topic, from atomic structure and gas laws to equilibrium and organic chemistry, with definitions and practice problems.',
      body: `<h1>Chemistry topics</h1>\n<p>Each page has the definitions for one topic and practice problems with explained answers.</p>\n<ul class="pg-topics">${all.map(t => `<li><h2><a href="${t.url}">${esc(t.name)}</a></h2><p>${math(t.line)}</p></li>`).join('\n')}</ul>`,
      data: [crumbs([['Avalon', '/'], ['Chemistry topics', '/topics']])]
    },
    ...all.map((t, i) => topicPage(t, all[i - 1], all[i + 1])),
    {
      url: '/about', title: 'Advice for AP Chemistry and Chemistry Olympiads', image: '/art/landing-reel.jpg',
      description: 'About Avalon, with advice and resources for AP Chemistry, chemistry olympiads (USNCO) and Science Bowl: books, past exams, practice and videos.',
      body: `<article class="pg-about">${readme}</article>`,
      data: [crumbs([['Avalon', '/'], ['About', '/about']])]
    }
  ];
}

/** A page in the frame. */
export function fill(frame, p) {
  const title = `${p.title} | Avalon`;
  const head = `<title>${esc(title)}</title>
  <meta name="description" content="${esc(p.description)}">
  <link rel="canonical" href="${SITE}${p.url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Avalon">
  <meta property="og:title" content="${esc(p.title)}">
  <meta property="og:description" content="${esc(p.description)}">
  <meta property="og:url" content="${SITE}${p.url}">
  <meta property="og:image" content="${SITE}${p.image}">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="720">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': p.data }).replace(/</g, '\\u003c')}</script>`;
  for (const mark of ['PAGE_HEAD', 'PAGE_BODY']) if (!frame.includes(`<!--${mark}-->`)) throw new Error(`${FRAME} has lost its <!--${mark}--> mark.`);
  return frame.replace(/[ \t]*<!-- The frame of every page[\s\S]*?-->\n?/, '').replace('<!--PAGE_HEAD-->', () => head).replace('<!--PAGE_BODY-->', () => p.body);
}

export function sitemap(list = pages()) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...list.map(p => p.url)].map(u => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`;
}

/** Turn the built frame in `out` into every page, and take the frame away. */
export function writePages(out) {
  const at = path.join(out, FRAME), frame = fs.readFileSync(at, 'utf8'), list = pages();
  for (const p of list) {
    const dir = path.join(out, p.url);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), fill(frame, p));
  }
  fs.writeFileSync(path.join(out, 'sitemap.xml'), sitemap(list));
  fs.rmSync(at);
  return list.length;
}

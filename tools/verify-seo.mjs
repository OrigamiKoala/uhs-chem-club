#!/usr/bin/env node
/**
 * verify-seo.mjs — what search engines read stays whole.
 *
 * The game is one address with `#` routes, so without the pages build/pages.mjs makes (/topics, /topics/<slug>, /about) a
 * search engine has a title and a tagline to go on. This fails unless:
 *   1. index.html has a title, description, canonical address, link preview and structured data, and the words it holds for
 *      readers that run no scripts are the ones src/screens/landing.js draws;
 *   2. every playable unit has a page, and every page has one h1, its own title and description of a length a search result
 *      shows, and links and anchors that lead somewhere;
 *   3. every formula on them was drawn, no sentence ends in two full stops, and no question speaks of the game's places or of what "you saw";
 *   4. robots.txt lets crawlers in and names the sitemap, the sitemap lists every page, and one address is used throughout;
 *   5. the last build, if there is one, holds every page the sitemap lists, and the frame has not pulled the shared
 *      stylesheets out of the game's own (they would load after it and change how formulas look in the game).
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLDS } from '../src/learn/curriculum.js';
import { SITE, FRAME, fill, pages, sitemap, topics } from '../build/pages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, f), 'utf8');
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };
const one = (html, re) => re.exec(html)?.[1]?.trim() ?? '';
const plain = html => html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const unescaped = s => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const list = pages(), units = topics(), frame = read(FRAME);
const urls = new Set(['/', ...list.map(p => p.url)]);
const seen = { title: new Map(), description: new Map() };

/** What every page's head must hold, the home page included. */
function head(name, html, url) {
  const title = unescaped(one(html, /<title>([^<]*)<\/title>/)), description = unescaped(one(html, /<meta name="description" content="([^"]*)"/));
  check(title.length >= 20 && title.length <= 65, `${name}: the title is ${title.length} characters ("${title}"); a search result shows about 60.`);
  check(description.length >= 70 && description.length <= 160, `${name}: the description is ${description.length} characters; keep it between 70 and 160.`);
  for (const [kind, text] of [['title', title], ['description', description]]) {
    check(!seen[kind].has(text), `${name} and ${seen[kind].get(text)} have the same ${kind}.`);
    seen[kind].set(text, name);
  }
  check(one(html, /<link rel="canonical" href="([^"]*)"/) === SITE + url, `${name}: the canonical address must be ${SITE + url}.`);
  check(one(html, /<meta property="og:url" content="([^"]*)"/) === SITE + url, `${name}: og:url must be ${SITE + url}.`);
  const picture = one(html, /<meta property="og:image" content="([^"]*)"/);
  check(picture.startsWith(`${SITE}/`) && existsSync(join(root, 'public', picture.slice(SITE.length))), `${name}: its preview picture is not in public/ (${picture}).`);
  // Search engines draw a plain globe beside a result when they find no icon they can use.
  for (const icon of ['/favicon.ico', '/favicon.svg', '/icon-192.png']) {
    check(new RegExp(`<link rel="icon"[^>]*href="${icon}"`).test(html) && existsSync(join(root, 'public', icon)), `${name}: must link the icon ${icon}, and public/ must hold it.`);
  }
  check(!/<meta name="robots"[^>]*noindex/.test(html), `${name} tells search engines to leave it out.`);
  try { check(JSON.parse(one(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/))['@context'] === 'https://schema.org', `${name}: its structured data has no context.`); } catch (e) { fails.push(`${name}: its structured data does not parse (${e.message}).`); }
}

/* ---- 1. the home page */
const home = read('index.html'), app = one(home, /<main id="app"[^>]*>([\s\S]*?)<\/main>/), landing = read('src/screens/landing.js');
head('index.html', home, '/');
for (const [what, re] of [['h1', /<h1[^>]*>([^<]*)<\/h1>/], ['tagline', /landing-tagline">([^<]*)</]]) {
  const a = one(app, re).replace(/\s+/g, ' '), b = one(landing, re).replace(/\s+/g, ' ');
  check(a && a === b, `the ${what} in index.html's #app ("${a}") is not what src/screens/landing.js draws ("${b}").`);
}
check(/appContainer\.replaceChildren\(\)/.test(read('src/main.js')), "main.js must clear index.html's words before the first screen.");

/* ---- 2 and 3. the pages */
for (const w of WORLDS.filter(x => x.status === 'live')) check(units.some(t => t.world.id === w.id), `${w.id} has no page in build/topics.mjs.`);
const anchors = new Map(list.map(p => [p.url, [...p.body.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])]));
for (const p of list) {
  const html = fill(frame, p), text = plain(p.body);
  head(p.url, html, p.url);
  check((html.match(/<h1[\s>]/g) || []).length === 1, `${p.url} must have exactly one h1.`);
  check(new Set(anchors.get(p.url)).size === anchors.get(p.url).length, `${p.url} uses an id twice: ${anchors.get(p.url).filter((x, i, a) => a.indexOf(x) !== i)}.`);
  for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [to, at] = href.split('#');
    check(urls.has(to || p.url), `${p.url} links to ${href}, which is not a page.`);
    if (at) check(anchors.get(to || p.url)?.includes(at), `${p.url} links to #${at}, which is not on the page.`);
  }
  for (const [, src] of p.body.matchAll(/<img [^>]*src="([^"]+)"/g)) check(existsSync(join(root, 'public', src)), `${p.url} shows ${src}, which is not in public/.`);
  for (const [tag, src, poster] of p.body.matchAll(/<video [^>]*src="([^"]+)" poster="([^"]+)"[^>]*>/g)) {
    for (const f of [src, poster]) check(f.startsWith('/') && existsSync(join(root, 'public', f)), `${p.url} plays ${f}, which is not in public/.`);
    check(/aria-label="[^"]+"/.test(tag) && / controls /.test(tag) && / width="\d+" height="\d+"/.test(tag), `${p.url} has a video with no name, controls or size.`);
  }
  for (const img of p.body.match(/<img [^>]*>/g) || []) check(/alt="[^"]+"/.test(img) && /width=/.test(img) && /height=/.test(img), `${p.url} has a picture with no alt text or size.`);
  check(!/katex-error|undefined|\[object|NaN(?!O)/.test(p.body), `${p.url} has a formula or a value that did not come out.`);
  // Checked line by line: the end of one paragraph and the start of the next are not one sentence.
  const lines = unescaped(p.body.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<\/(?:p|li|dd|dt|h\d|summary|figcaption)>/g, '\n').replace(/<[^>]+>/g, ''));
  const doubled = lines.match(/[^\n]{0,40}(?:(?<!\.)\.\.(?!\.)|[?!:;,]\.|\.[,;:]|,,|;;)/g) || [];
  check(!doubled.length, `${p.url} doubles its punctuation in ${doubled.length} place(s), such as "${doubled[0]}".`);
  check(!/\\(?:ce|frac|text|times|smiles)\b|\$/.test(text), `${p.url} shows raw LaTeX: "${/.{0,40}(?:\\(?:ce|frac|text|times|smiles)\b|\$).{0,40}/.exec(text)?.[0]}".`);
}
// The README's film comes straight under its title, here as a video and on GitHub as a moving picture.
check(/<\/h1>\s*<video /.test(list.find(p => p.url === '/about')?.body || ''), '/about must show the film under its title (README.md, src/ui/markdown.js).');
check(existsSync(join(root, /\[!\[[^\]]*\]\(([^)\s]+)\)\]/.exec(read('README.md'))?.[1] || 'none')), "the moving picture under the README's title is not in the repository (node tools/landing-media/make-reel.mjs).");
const GAME = /\b(you (?:saw|copied|built|found|measured|made|just|did|worked|learned|watched)|bench|foundry|harbou?r|pylon|beacon|the Fifth|marsh|sluice|manifold|rig|definition used here|choice [a-h]|option [a-h])\b/i;
for (const t of units) {
  check(t.sections.length >= 5, `${t.url} has only ${t.sections.length} sections.`);
  check(!/\b(site|bench|world|stage)s?\b/i.test(t.line), `${t.url}: "${t.line}" speaks of the game. Give the page its own line in build/topics.mjs.`);
  for (const s of t.sections) for (const q of s.questions) {
    const hit = GAME.exec([q.question, q.explanation, ...q.options.map(o => o.label)].join(' '));
    check(!hit, `${t.url}: ${q.id} says "${hit?.[0]}", which means nothing outside the game. Pick another in build/topics.mjs.`);
    check(q.options.some(o => o.id === q.answer), `${t.url}: ${q.id} has no right answer among its options.`);
  }
  check(t.sections.reduce((n, s) => n + s.questions.length, 0) === t.questions.length, `${t.url}: a question in build/topics.mjs belongs to no section of the page.`);
}

/* ---- 4. robots, sitemap, one address */
const robots = read('public/robots.txt'), map = sitemap(list);
check(!/^Disallow:\s*\/\s*$/m.test(robots), 'robots.txt shuts every crawler out.');
for (const u of urls) check(![...robots.matchAll(/^Disallow:\s*(\S+)/gm)].some(m => u.startsWith(m[1])), `robots.txt shuts crawlers out of ${u}.`);
check(robots.includes(`Sitemap: ${SITE}/sitemap.xml`), `robots.txt must name ${SITE}/sitemap.xml.`);
for (const u of urls) check(map.includes(`<loc>${SITE}${u}</loc>`), `the sitemap leaves out ${u}.`);
check(JSON.parse(read('vercel.json')).trailingSlash === false, 'vercel.json must set trailingSlash to false, or every page answers at two addresses.');

/* ---- 5. the last build */
const dist = join(root, 'dist');
let built = 'no build to look at';
if (existsSync(join(dist, 'sitemap.xml'))) {
  for (const [, u] of readFileSync(join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const file = join(dist, u.slice(SITE.length), 'index.html');
    if (!existsSync(file)) { fails.push(`dist/ has no page for ${u}.`); continue; }
    const html = readFileSync(file, 'utf8');
    check(!/<!--PAGE_/.test(html), `dist/: ${u} was not filled in.`);
    const css = [...html.matchAll(/href="(\/assets\/[^"]+\.css)"/g)].map(m => m[1]);
    check(css.length && css.every(c => existsSync(join(dist, c))), `dist/: ${u} asks for a stylesheet that is not there.`);
  }
  const sheets = [...readFileSync(join(dist, 'index.html'), 'utf8').matchAll(/href="\/assets\/([^"]+?)-[^"-]*\.css"[^>]*data-app-css/g)].map(m => m[1]);
  check(sheets.at(-1) === 'main', `dist/index.html loads ${sheets.slice(sheets.indexOf('main') + 1).join(', ')} after main.css: link only pages.css in ${FRAME}, and import the shared files there.`);
  check(!existsSync(join(dist, FRAME)), `dist/ still holds the empty frame ${FRAME}.`);
  check(existsSync(join(dist, 'robots.txt')), 'dist/ has no robots.txt.');
  built = 'the last build holds them all';
}

if (fails.length) { console.error(`SEO: ${fails.length} problem(s)\n  - ${fails.join('\n  - ')}`); process.exit(1); }
console.log(`SEO OK: ${list.length + 1} pages, ${units.reduce((n, t) => n + t.questions.length, 0)} questions, ${units.reduce((n, t) => n + t.sections.reduce((k, s) => k + s.terms.length, 0), 0)} definitions; ${built}.`);

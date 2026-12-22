/**
 * verify-stages.mjs — Static integrity check for Quest 1.
 *
 * Catches the class of bug that makes a stage unwinnable: an expected anchor id
 * that the molecule never renders, a solution the grader rejects, or client and
 * server disagreeing about the answer. Run with `npm run verify:quest`.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STAGE_CONFIGS, evaluateStageLocally, diagnoseMiss, TOTAL_STAGES, TOTAL_QUEST_XP } from '../src/quest3d/evaluator.js';
import { MOLECULE_DATA } from '../src/quest3d/molecule.js';
import { QuestViewer2D } from '../src/quest3d/viewer2d.js';
import { CANONICAL_STAGES_20 } from '../api/[...route].js';
import { QUEST1_STORY } from '../src/story/quest1.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The vocabulary Quest 1 withholds until the epilogue. It is enforced against
 * every player-facing string EXCEPT `cfg.chem`, the chemistry card: that card is
 * drawn only after a stage is solved, and using the real words there is what
 * turns twenty puzzles into twenty lessons.
 */
const BANNED = ['electron', 'nucleophile', 'electrophile', 'carbonyl', 'carbocation',
  'alkyl', 'ester', 'epoxide', 'isopropyl'];

/**
 * Sentence count that survives chemistry. A naive split on [.!?] reads "H2O2."
 * and "mass 16.0" as sentence breaks and would fail a card well inside its
 * limit, so only a stop followed by whitespace or the end of the string counts.
 */
const sentenceCount = (str) => (String(str || '').match(/[.!?]+(?=\s|$)/g) || []).length;

let failures = 0;
const fail = (msg) => { console.log(`  FAIL ${msg}`); failures++; };
const ok = (msg) => console.log(`  ok   ${msg}`);

console.log(`Quest 1 — ${TOTAL_STAGES} stages, ${TOTAL_QUEST_XP} XP\n`);

if (STAGE_CONFIGS.length !== CANONICAL_STAGES_20.length) {
  fail(`client has ${STAGE_CONFIGS.length} stages, proxy has ${CANONICAL_STAGES_20.length}`);
}

STAGE_CONFIGS.forEach((cfg, i) => {
  const label = `stage ${i + 1}`;
  const mol = MOLECULE_DATA[cfg.moleculeId];
  const remote = CANONICAL_STAGES_20[i];

  if (!mol) { fail(`${label}: molecule "${cfg.moleculeId}" does not exist`); return; }

  const regionIds = (mol.regions || []).map(r => r.id);
  if (regionIds.length === 0) fail(`${label}: molecule has no pickable regions`);

  // Every anchor the grader expects must actually be rendered in the scene.
  const expected = cfg.multiArrow
    ? (cfg.steps || []).flatMap(s => [s.expectedFrom, s.expectedTo])
    : [cfg.expectedFrom, cfg.expectedTo];

  for (const a of expected) {
    if (!a) { fail(`${label}: missing expected anchor in config`); continue; }
    if (!regionIds.includes(a)) fail(`${label}: expects anchor "${a}" which ${cfg.moleculeId} never renders`);
  }

  // The intended solution must grade as correct.
  if (cfg.multiArrow) {
    const payload = {
      arrows: (cfg.steps || []).map(s => ({ from: s.expectedFrom, to: s.expectedTo, order: s.order }))
    };
    const res = evaluateStageLocally(i, payload);
    if (!res.correct) fail(`${label}: intended multi-arrow solution graded incorrect`);
    if (res.xpAwarded !== cfg.xp) fail(`${label}: awarded ${res.xpAwarded} XP, config says ${cfg.xp}`);

    // Shuffled order must be reported as wrong order, not as a generic miss.
    if ((cfg.steps || []).length > 1) {
      const reversed = {
        arrows: cfg.steps.map((s, idx) => ({
          from: s.expectedFrom,
          to: s.expectedTo,
          order: cfg.steps.length - idx
        }))
      };
      const rev = evaluateStageLocally(i, reversed);
      if (rev.correct) fail(`${label}: accepts the steps in the wrong order`);
      else if (!rev.wrongOrder) fail(`${label}: wrong order not reported as wrongOrder`);
    }
  } else {
    const res = evaluateStageLocally(i, { from: cfg.expectedFrom, to: cfg.expectedTo });
    if (!res.correct) fail(`${label}: intended solution graded incorrect`);
    if (res.xpAwarded !== cfg.xp) fail(`${label}: awarded ${res.xpAwarded} XP, config says ${cfg.xp}`);

    // Reversed arrow (blue to red) must never pass.
    const back = evaluateStageLocally(i, { from: cfg.expectedTo, to: cfg.expectedFrom });
    if (back.correct) fail(`${label}: accepts a backwards arrow`);

    // Proximity grading must accept the documented solution coordinates.
    if (cfg.sourcePos && cfg.targetPos) {
      const byPos = evaluateStageLocally(i, { startPos: cfg.sourcePos, endPos: cfg.targetPos });
      if (!byPos.correct) fail(`${label}: solution coordinates rejected by proximity check`);
    }

    // A blocked target must be reported as blocked so the player gets the real reason.
    if (cfg.blockedAnchor) {
      const blocked = evaluateStageLocally(i, { from: cfg.expectedFrom, to: cfg.blockedAnchor });
      if (!blocked.blocked) fail(`${label}: blocked anchor not flagged as blocked`);
    }
  }

  // Player-facing copy must exist and stay free of the vocabulary the quest withholds.
  if (!cfg.title) fail(`${label}: no title`);
  if (!cfg.prompt) fail(`${label}: no prompt`);
  if (!cfg.hint) fail(`${label}: no hint`);
  if (!cfg.shape) fail(`${label}: no stage shape kicker`);
  if (!cfg.reaction) fail(`${label}: no reaction animation config`);

  // The hint ladder: three rungs, free nudge first, solution last. A stage with
  // fewer rungs would strand a player who has missed twice.
  if (!Array.isArray(cfg.hints) || cfg.hints.length !== 3) {
    fail(`${label}: expected 3 hint rungs, found ${cfg.hints?.length ?? 0}`);
  } else {
    cfg.hints.forEach((h, r) => { if (!h || h.length < 20) fail(`${label}: hint rung ${r + 1} is empty or too terse`); });
    if (new Set(cfg.hints).size !== cfg.hints.length) fail(`${label}: hint rungs repeat themselves`);
    if (cfg.hint !== cfg.hints[0]) fail(`${label}: legacy hint field is out of sync with rung 1`);
  }

  // A miss has to say something more useful than "not quite".
  const redIds = regionIds.filter(id => id.startsWith('red'));
  if (redIds.length >= 2) {
    const bad = cfg.multiArrow
      ? { arrows: [{ from: redIds[0], to: redIds[1], order: 1 }, { from: redIds[0], to: redIds[1], order: 2 }] }
      : { from: redIds[0], to: redIds[1] };
    const d = diagnoseMiss(i, bad, evaluateStageLocally(i, bad));
    if (d.title !== 'TWO DONORS' && d.title !== 'TWO GIVERS') fail(`${label}: donor-to-donor miss diagnosed as "${d.title}"`);
  }

  // The gameplay copy stays in plain language. `cfg.chem` is deliberately NOT in
  // this list: it is the chemistry card, it is drawn only after the solve, and
  // real terminology there is the whole point of it (see below).
  const copy = [cfg.title, cfg.prompt, ...(cfg.hints || [cfg.hint]), cfg.reaction?.explanation,
    cfg.concept?.intro, cfg.concept?.action].filter(Boolean).join(' ').toLowerCase();
  for (const word of BANNED) {
    if (copy.includes(word)) fail(`${label}: player-facing copy contains "${word}"`);
  }

  // THE CHEMISTRY CARD. Every stage teaches something the moment it is cleared,
  // and it is held to a hard ceiling: a card that ran to a paragraph would be the
  // end-of-quest lecture moved earlier, which is the thing this replaces.
  if (!cfg.chem) {
    fail(`${label}: no chemistry card — every stage must explain what just happened`);
  } else {
    if (!cfg.chem.badge) fail(`${label}: chemistry card has no badge`);
    if (!cfg.chem.title) fail(`${label}: chemistry card has no title`);
    const body = cfg.chem.body || '';
    if (body.length < 40) fail(`${label}: chemistry card body is empty or too terse`);
    const n = sentenceCount(body);
    if (n > 3) fail(`${label}: chemistry card runs to ${n} sentences (max 3)`);
  }

  // An intro concept card teaches the CONTROLS and nothing else. The moment one
  // starts explaining chemistry it has become a briefing, which this quest does
  // not do — the card comes after the work, never before it.
  if (cfg.conceptTiming === 'intro' && cfg.concept) {
    const intro = `${cfg.concept.intro || ''} ${cfg.concept.action || ''}`.toLowerCase();
    for (const word of BANNED) {
      if (intro.includes(word)) fail(`${label}: intro concept card contains "${word}"`);
    }
  }

  // Client and proxy must describe the same stage.
  if (remote) {
    if (remote.xp !== cfg.xp) fail(`${label}: xp differs (client ${cfg.xp}, proxy ${remote.xp})`);
    if (remote.scene_config?.moleculeId !== cfg.moleculeId) {
      fail(`${label}: molecule differs (client ${cfg.moleculeId}, proxy ${remote.scene_config?.moleculeId})`);
    }
    if (remote.scene_config?.title !== cfg.title) fail(`${label}: title differs between client and proxy`);
  }
});

// Verify Campaign Story copy integrity (CLAUDE.md §7 story copy rules)
if (!QUEST1_STORY || !Array.isArray(QUEST1_STORY.pylons) || QUEST1_STORY.pylons.length !== TOTAL_STAGES) {
  fail(`story has ${QUEST1_STORY?.pylons?.length ?? 0} pylons, expected ${TOTAL_STAGES}`);
} else {
  const banned = BANNED;

  // Check guild openers
  ['earth', 'air', 'fire', 'water', 'neutral'].forEach(g => {
    const text = QUEST1_STORY.guildOpeners?.[g];
    if (!text || text.length < 10) fail(`story: missing or too short guildOpener for ${g}`);
    const n = sentenceCount(text);
    if (n > 2) fail(`story: guildOpener for ${g} exceeds 2 sentences (${n})`);
    banned.forEach(w => {
      if (text.toLowerCase().includes(w)) fail(`story: guildOpener for ${g} contains banned "${w}"`);
    });
  });

  QUEST1_STORY.pylons.forEach((p, idx) => {
    const pLabel = `pylon ${idx + 1}`;
    if (p.stage !== idx + 1) fail(`story: ${pLabel} has stage ${p.stage}`);
    if (!p.onClear || p.onClear.length < 5) fail(`story: ${pLabel} missing onClear`);

    const text = idx === 0 ? QUEST1_STORY.guildOpeners.neutral : p.transmission;
    if (!text || text.length < 10) fail(`story: ${pLabel} transmission missing or too short`);

    const n = sentenceCount(text);
    if (n > 2) fail(`story: ${pLabel} transmission exceeds 2 sentences (${n})`);

    const fullStoryCopy = [text, p.onClear].join(' ').toLowerCase();
    banned.forEach(w => {
      if (fullStoryCopy.includes(w)) fail(`story: ${pLabel} contains banned "${w}"`);
    });
  });

  // Milestones check
  [7, 10, 20].forEach(m => {
    if (!QUEST1_STORY.milestones?.[m]) fail(`story: missing milestone for stage ${m}`);
  });
}

// Verify 3D Off (2D) chamber parity: both quest.js and demo.js use QuestViewer2D
// (direct arrow drawing on live molecules, never dropdown inputs).
for (const rel of ['src/screens/quest.js', 'src/screens/demo.js']) {
  const src = readFileSync(join(ROOT, rel), 'utf8');
  if (src.includes('renderFallbackInputs')) fail(`${rel}: still references dropdown fallback renderFallbackInputs`);
  if (!src.includes('QuestViewer2D')) fail(`${rel}: does not wire QuestViewer2D for 2D mode`);
}

// Smoke-test QuestViewer2D across all 20 stages with a minimal DOM shim.
{
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;

  const noop = () => {};
  const fakeCanvas = {
    className: '',
    style: {},
    width: 0,
    height: 0,
    isConnected: true,
    parentElement: null,
    setAttribute: noop,
    addEventListener: noop,
    removeEventListener: noop,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
    getContext: () => null,
    remove() { this.isConnected = false; }
  };
  const fakeParent = {
    appendChild(el) { el.parentElement = this; },
    prepend(el) { el.parentElement = this; }
  };

  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    addEventListener: noop,
    removeEventListener: noop,
    matchMedia: () => ({ matches: false })
  };
  globalThis.document = {
    body: fakeParent,
    createElement: () => fakeCanvas,
    querySelectorAll: () => []
  };
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = noop;

  try {
    const v2d = new QuestViewer2D(fakeParent);
    STAGE_CONFIGS.forEach((cfg, i) => {
      const label = `2D stage ${i + 1}`;
      const mol = MOLECULE_DATA[cfg.moleculeId];
      const stageCfg = {
        ...cfg,
        regions: mol?.regions || [],
        anchors: (mol?.regions || []).map(r => r.id)
      };
      v2d.loadStage(stageCfg, cfg.multiArrow ? 'multi_arrow' : 'arrow', null);
      if (v2d.atoms.length === 0) fail(`${label}: loaded zero atoms`);
      const expectedIds = cfg.multiArrow
        ? (cfg.steps || []).flatMap(s => [s.expectedFrom, s.expectedTo])
        : [cfg.expectedFrom, cfg.expectedTo];
      for (const id of expectedIds) {
        const anchor = v2d.anchors.find(a => a.id === id);
        if (!anchor) {
          fail(`${label}: missing anchor "${id}" in QuestViewer2D`);
          continue;
        }
        const p = v2d.project(anchor.position);
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > 1280 || p.y < 0 || p.y > 720) {
          fail(`${label}: anchor "${id}" projected off-screen (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
        }
        const picked = v2d._pickAnchorAt(p.x, p.y);
        if (!picked) fail(`${label}: _pickAnchorAt missed projected anchor "${id}"`);
      }
    });
    v2d.dispose();
  } finally {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCaf;
  }
}

if (failures === 0) ok(`all ${TOTAL_STAGES} stages solvable, consistent, story-backed, jargon-free and 2D-ready`);

console.log(`\n${failures === 0 ? 'QUEST 1 OK' : failures + ' PROBLEM(S) FOUND'}`);
process.exit(failures === 0 ? 0 : 1);

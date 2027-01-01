/**
 * casefile.js — Briefing, the one case board: every clue, message, briefing, and bench
 * note the player has seen, organized around the 4 Fifth Guild Act questions.
 *
 * No separate Case Board / Notebook / Messages tabs: everything lives in one
 * chronological, act-by-act investigation view.
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { tierManager } from '../three/tier.js';
import { pageHeader, statRow, esc } from '../ui/layout.js';
import { ACTS, CLUES, SPINE_BEATS, isBeatUnlocked } from '../story/saga.js';
import { QUEST_STORY } from '../story/quest-story.js';
import { loreEntries, actTitle } from '../story/lore.js';
import { openCampaignStoryModal } from '../story/story-modal.js';
import { WORLDS } from '../learn/curriculum.js';
import { MANIFEST, THREADS, PIECES, piecesOf, heldPieces } from '../story/threads.js';
import { LEAD_FLAG } from '../npc/lead-state.js';
import { LEAD_WORLDS } from '../npc/leads.js';

/**
 * The Cut-Off Crews panel: the list drawn flat, one row per thread. A held piece stamps its line; a row with
 * pieces still out names the worlds that hold them (only worlds whose leads are built). Shown at 3D On once
 * the player holds a piece (side leads exist only at 3D On, and the name is earned by the lead that shows it).
 */
function manifestMarkup() {
  if (!tierManager.is3D()) return '';
  const held = new Set(heldPieces(id => session.getFlag(LEAD_FLAG(id)) === 'done'));
  if (!held.size) return '';
  const built = new Set(LEAD_WORLDS.filter(w => !w.stub).map(w => w.worldId));
  const worldName = id => WORLDS.find(w => w.id === id)?.world || id;
  const rows = THREADS.map(t => {
    const pieces = piecesOf(t.id);
    const have = pieces.filter(p => held.has(p));
    const out = [...new Set(pieces.filter(p => !held.has(p) && built.has(PIECES[p].world)).map(p => PIECES[p].world))];
    const complete = have.length === pieces.length;
    return `
      <li class="case-manifest-row${have.length ? ' has-piece' : ''}${complete ? ' is-complete' : ''}">
        <div class="case-manifest-line">${t.line ? `${t.line}.` : ''} ${esc(have.length ? t.title : t.row)}</div>
        ${have.map(p => `<p class="case-manifest-piece">${esc(PIECES[p].line)}</p>`).join('')}
        ${!complete && out.length ? `<p class="case-manifest-out">Still out: ${esc(out.map(worldName).join(', '))}</p>` : ''}
      </li>
    `;
  }).join('');
  return `
    <section class="case-manifest">
      <h2 class="case-manifest-title">${esc(MANIFEST.title)}</h2>
      <p class="case-manifest-struck">${esc(MANIFEST.struck)}</p>
      <ol class="case-manifest-rows">${rows}</ol>
    </section>
  `;
}

function fileUnlockedTransmissions(saga) {
  const bosses = Object.entries(session.learn || {})
    .filter(([k, v]) => k !== 'saga' && v && v.completedAt)
    .map(([k]) => k);
  const state = { bosses, clues: saga.clues || [] };
  for (const beat of SPINE_BEATS) {
    if (isBeatUnlocked(beat, state)) session.recordSagaBeat(beat.id);
  }
}

export function renderCaseFile(container) {
  if (stage.cameraRig && tierManager.currentTier !== 'T4') {
    stage.cameraRig.moveTo('comms');
  }

  const isT4 = tierManager.currentTier === 'T4';
  const saga = session.getSaga ? session.getSaga() : { beatsSeen: [], clues: [] };
  fileUnlockedTransmissions(saga);

  const collectedClueIds = new Set(saga.clues || []);
  const seenBeatIds = new Set(saga.beatsSeen || []);
  const learnMap = session.learn || {};
  const foundLoreIds = session.getNotebook();
  const foundLore = loreEntries(foundLoreIds);

  const allClues = Object.values(CLUES).filter(c => !c.retired || collectedClueIds.has(c.id));

  // Prologue lines the player has seen
  const prologueEntries = foundLore.filter(e => e.act === 'prologue');

  // Quest Case Pins earned from completed Learn quests, grouped by Act
  const earnedPinsByAct = new Map(ACTS.map(a => [a.id, []]));
  let totalPinsEarned = 0;
  for (const act of ACTS) {
    const list = earnedPinsByAct.get(act.id);
    for (const wid of act.worlds) {
      const w = WORLDS.find(x => x.id === wid);
      if (!w) continue;
      for (const q of w.quests) {
        if (q.id.startsWith('boss-')) continue;
        const key = `${wid}/${q.id}`;
        const st = QUEST_STORY[key];
        if (!st || !st.pin) continue;
        if (learnMap[key]?.completedAt) {
          list.push({ key, world: w.world, title: q.title, pin: st.pin, ask: st.mystery || '' });
          totalPinsEarned++;
        }
      }
    }
  }

  // World briefings and aftermath notes the player has seen, grouped by Act
  // (Exclude 'evidence' and 'transmission' spine beats since those render directly in their dedicated slots above.)
  const seenNotesByAct = new Map(ACTS.map(a => [a.id, []]));
  for (const entry of foundLore) {
    if (entry.act === 'prologue') continue;
    if (entry.kind === 'evidence' || entry.id.startsWith('spine:')) continue;
    const list = seenNotesByAct.get(entry.act);
    if (list) list.push(entry);
  }

  // Outside the case: what Touchstone's people have said (`aside`).
  const asideNotes = foundLore.filter(e => e.act === 'aside');
  const asideMarkup = asideNotes.length ? `
    <section class="holo-card case-act">
      <h2 class="case-act-question">${esc(actTitle('aside'))}</h2>
      ${asideNotes.map(e => `
        <div class="case-log-entry">
          <div class="case-log-title">${esc(e.title)} · ${esc(e.source)}</div>
          <p class="case-log-text">${esc(e.text)}</p>
        </div>
      `).join('')}
    </section>
  ` : '';

  const headerMarkup = isT4 ? `
    <div class="terminal-header case-terminal-head">
      <div class="case-terminal-title">
        <h2 class="section-title">Briefing</h2>
      </div>
      <div class="case-terminal-keys">
        <button type="button" id="caseboard-briefing-btn" class="btn-secondary quest-btn-sm m-tap">Prologue</button>
        <a href="#/bridge" class="terminal-close-btn">Close</a>
      </div>
    </div>
  ` : pageHeader({
    title: 'Briefing',
    actions: `
      ${statRow([
        { label: 'Bench Notes', value: `${totalPinsEarned}`, plain: true }
      ])}
      <button type="button" id="caseboard-briefing-btn" class="btn-secondary quest-btn-sm m-tap">Prologue</button>
    `
  });

  const prologueMarkup = prologueEntries.length ? `
    <section class="holo-card case-prologue">
      ${prologueEntries.map(e => `<p class="case-prologue-line">${esc(e.text)}</p>`).join('')}
    </section>
  ` : '';

  const actsMarkup = ACTS.map(act => {
    const actClues = allClues.filter(c => c.act === act.id);
    const actPins = earnedPinsByAct.get(act.id) || [];
    const actMessages = SPINE_BEATS.filter(b => b.act === act.id && seenBeatIds.has(b.id));
    const actSeenNotes = seenNotesByAct.get(act.id) || [];
    const actWorldClues = actClues.filter(c => !c.retired);
    const solved = actWorldClues.length > 0 && actWorldClues.every(c => collectedClueIds.has(c.id));

    return `
      <section class="holo-card case-act${solved ? ' is-solved' : ''}">
        <h2 class="case-act-question">${esc(act.question)}</h2>

        <div class="case-clues">
          ${actClues.map(clue => {
            const unlocked = collectedClueIds.has(clue.id);
            return `
              <article class="case-clue${unlocked ? ' is-found' : ''}">
                <div class="case-clue-source">${esc(String(clue.source).split('·')[0].trim())}</div>
                <div class="case-clue-name">${unlocked ? esc(clue.name) : 'Not found yet'}</div>
                ${unlocked ? `
                  <p class="case-clue-summary">${esc(clue.summary)}</p>
                  <p class="case-clue-note">${esc(clue.note)}</p>
                ` : ''}
              </article>
            `;
          }).join('')}
        </div>

        ${actMessages.length ? `
          <div class="case-block">
            <h3 class="case-section-label">Messages</h3>
            ${actMessages.map(beat => `
              <div class="case-message">
                <div class="case-message-from">${esc(beat.speaker)} · ${esc(beat.title)}</div>
                <p class="case-message-text">"${esc(beat.transmission)}"</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${actPins.length ? `
          <div class="case-block">
            <h3 class="case-section-label">Bench Notes (${actPins.length})</h3>
            ${actPins.map(p => `
              <div class="case-pin">
                ${p.ask ? `<div class="case-pin-ask">${esc(p.ask)}</div>` : ''}
                <span class="case-pin-world">${esc(p.world)}:</span> ${esc(p.pin)}
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${actSeenNotes.length ? `
          <details class="case-block case-log">
            <summary class="case-section-label">Field Log (${actSeenNotes.length})</summary>
            ${actSeenNotes.map(e => `
              <div class="case-log-entry">
                <div class="case-log-title">${esc(e.title)} · ${esc(e.source)}</div>
                <p class="case-log-text">${esc(e.text)}</p>
              </div>
            `).join('')}
          </details>
        ` : ''}

        <p class="case-answer${solved ? ' is-solved' : ''}">
          ${solved ? esc(act.answer) : 'Find every clue in this act to answer it.'}
        </p>
      </section>
    `;
  }).join('');

  container.innerHTML = `
    <div class="${isT4 ? 'in-world-terminal casefile-terminal' : 'screen-container case-screen'} m-screen m-casefile">
      ${headerMarkup}
      ${prologueMarkup}
      ${manifestMarkup()}
      <div class="case-board">
        ${actsMarkup}
        ${asideMarkup}
      </div>
      <div class="case-foot">
        <a href="#/bridge" class="btn-secondary quest-btn-sm m-tap">Bridge</a>
        <a href="#/starmap" class="btn-primary quest-btn-sm m-tap">Star Map</a>
      </div>
    </div>
  `;

  container.querySelector('#caseboard-briefing-btn')?.addEventListener('click', () => {
    openCampaignStoryModal();
  });

  session.setFlag('notebook_viewed', foundLoreIds.length);
}

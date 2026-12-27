/**
 * inbox.js — Crew Inbox (`#/inbox`).
 *
 * Shows heartfelt messages sent by crew members after the player clears quests
 * that help them. Message bodies live under `src/npc/messages/` and are fetched
 * on demand by the router when this screen opens.
 */

import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { tierManager } from '../three/tier.js';
import { pageHeader, emptyState, esc } from '../ui/layout.js';
import { unlockedInboxMeta } from '../npc/inbox-index.js';
import { INBOX_MESSAGES } from '../npc/messages/index.js';
import { crewWorld } from '../npc/crews.js';

function npcBio(worldId, npcId) {
  const cw = crewWorld(worldId);
  const npc = cw?.crew?.find(c => c.id === npcId);
  return npc?.bio || '';
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch (e) {
    return '';
  }
}

export function renderInbox(container) {
  if (stage.cameraRig && tierManager.currentTier !== 'T4') {
    stage.cameraRig.moveTo('comms');
  }

  const isT4 = tierManager.currentTier === 'T4';
  const isPhone = typeof window !== 'undefined' && window.innerWidth <= 760;

  let selectedId = null;

  const getUnlocked = () => unlockedInboxMeta(session.learn || {});
  const isRead = id => session.isInboxRead(id);

  function renderHeader() {
    if (isT4) {
      return `
        <div class="terminal-header inbox-terminal-head">
          <div class="inbox-terminal-title">
            <h2 class="section-title">Inbox</h2>
          </div>
          <div class="inbox-terminal-keys">
            <a href="#/bridge" class="terminal-close-btn">Close</a>
          </div>
        </div>
      `;
    }
    return pageHeader({
      art: '/art/comms.jpg',
      title: 'Inbox'
    });
  }

  function renderReaderHtml(meta) {
    if (!meta) {
      return `
        <div class="inbox-reader-empty">
          <p>Select a message to read it.</p>
        </div>
      `;
    }
    const full = INBOX_MESSAGES[meta.questKey];
    if (!full) {
      return `
        <div class="inbox-reader-empty">
          <p>Message could not be loaded.</p>
        </div>
      `;
    }
    const bio = npcBio(meta.worldId, meta.fromId);
    const dateLabel = formatDate(meta.completedAt);
    return `
      <div class="inbox-reader-top">
        <button type="button" class="btn-secondary quest-btn-sm inbox-back-btn m-tap" id="inbox-back-btn">Back</button>
        ${dateLabel ? `<span class="inbox-reader-date">${esc(dateLabel)}</span>` : ''}
      </div>
      <div class="inbox-reader-head">
        <h3 class="inbox-reader-subject">${esc(full.subject)}</h3>
        <div class="inbox-reader-from">
          <span class="inbox-sender-name">${esc(full.fromName)}</span>
          <span class="inbox-sender-meta">${esc(full.worldName)} · ${esc(full.fromRole)}</span>
        </div>
        ${bio ? `<p class="inbox-sender-bio">${esc(bio)}</p>` : ''}
        <div class="inbox-reader-context">After: ${esc(full.questTitle)}</div>
      </div>
      <div class="inbox-body">
        ${full.body.map(p => `<p class="inbox-para">${esc(p)}</p>`).join('')}
        ${full.signoff ? `<p class="inbox-signoff">${esc(full.signoff)}</p>` : ''}
      </div>
      <div class="inbox-reader-foot">
        <a href="#/learn/${esc(meta.worldId)}" class="btn-secondary quest-btn-sm m-tap">Visit ${esc(meta.worldName)}</a>
      </div>
    `;
  }

  function renderListRows(list) {
    return list.map(m => {
      const unread = !isRead(m.id);
      const selected = m.id === selectedId;
      return `
        <button type="button" class="inbox-row${unread ? ' is-unread' : ''}${selected ? ' is-selected' : ''}" data-msg-id="${esc(m.id)}">
          <span class="inbox-row-top">
            <span class="inbox-lamp${unread ? ' is-lit' : ''}" aria-hidden="true"></span>
            <span class="inbox-row-from">${esc(m.fromName)}</span>
            <span class="inbox-row-world">${esc(m.worldName)}</span>
          </span>
          <span class="inbox-row-subject">${esc(m.subject)}</span>
          <span class="inbox-row-role">${esc(m.fromRole)}</span>
        </button>
      `;
    }).join('');
  }

  function bindRows() {
    const unlocked = getUnlocked();
    const byId = new Map(unlocked.map(m => [m.id, m]));
    container.querySelectorAll('.inbox-row').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-msg-id');
        const meta = byId.get(id);
        if (!meta) return;
        selectedId = id;
        session.markInboxRead(id);
        container.querySelectorAll('.inbox-row').forEach(r => {
          const rid = r.getAttribute('data-msg-id');
          r.classList.toggle('is-selected', rid === selectedId);
          if (rid === id) {
            r.classList.remove('is-unread');
            r.querySelector('.inbox-lamp')?.classList.remove('is-lit');
          }
        });
        const reader = container.querySelector('#inbox-reader');
        if (reader) {
          reader.innerHTML = renderReaderHtml(meta);
          reader.querySelector('#inbox-back-btn')?.addEventListener('click', () => {
            selectedId = null;
            container.querySelector('.inbox-layout')?.classList.remove('has-open');
            refreshList();
          });
        }
        container.querySelector('.inbox-layout')?.classList.add('has-open');
      });
    });
  }

  function refreshList() {
    const unlocked = getUnlocked();
    const listEl = container.querySelector('#inbox-list');
    if (listEl) {
      const keepScroll = listEl.scrollTop;
      listEl.innerHTML = renderListRows(unlocked);
      listEl.scrollTop = keepScroll;
      bindRows();
    }
    const reader = container.querySelector('#inbox-reader');
    const selectedMeta = unlocked.find(m => m.id === selectedId) || null;
    if (reader) {
      reader.innerHTML = renderReaderHtml(selectedMeta);
      reader.querySelector('#inbox-back-btn')?.addEventListener('click', () => {
        selectedId = null;
        container.querySelector('.inbox-layout')?.classList.remove('has-open');
        refreshList();
      });
    }
    container.querySelector('.inbox-layout')?.classList.toggle('has-open', Boolean(selectedMeta));
  }

  const unlocked = getUnlocked();

  if (!unlocked.length) {
    container.innerHTML = `
      <div class="${isT4 ? 'in-world-terminal inbox-terminal' : 'screen-container inbox-screen'} m-screen m-inbox">
        ${renderHeader()}
        ${emptyState({
          title: 'No messages yet',
          body: 'Help crew members across any world. People you help will write to you here.',
          action: '<a href="#/starmap" class="btn-primary m-tap" style="text-decoration: none;">Star Map</a>'
        })}
      </div>
    `;
    return;
  }

  // On desktop, open the first unread (or newest) message immediately.
  if (!isPhone) {
    const first = unlocked.find(m => !isRead(m.id)) || unlocked[0];
    if (first) {
      selectedId = first.id;
      session.markInboxRead(first.id);
    }
  }

  const selectedMeta = unlocked.find(m => m.id === selectedId) || null;

  container.innerHTML = `
    <div class="${isT4 ? 'in-world-terminal inbox-terminal' : 'screen-container inbox-screen'} m-screen m-inbox">
      ${renderHeader()}
      <div class="inbox-layout${selectedMeta ? ' has-open' : ''}">
        <div class="inbox-list-wrap">
          <div id="inbox-list" class="inbox-list">
            ${renderListRows(unlocked)}
          </div>
        </div>
        <article id="inbox-reader" class="inbox-reader">
          ${renderReaderHtml(selectedMeta)}
        </article>
      </div>
    </div>
  `;

  container.querySelector('#inbox-back-btn')?.addEventListener('click', () => {
    selectedId = null;
    container.querySelector('.inbox-layout')?.classList.remove('has-open');
    refreshList();
  });

  bindRows();
}

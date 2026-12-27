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

  let filterMode = 'all'; // 'all' | 'unread'
  let filterWorld = 'all';
  let selectedId = null;

  const getUnlocked = () => unlockedInboxMeta(session.learn || {});
  const isRead = id => session.isInboxRead(id);

  function getFiltered(unlocked) {
    return unlocked.filter(m => {
      if (filterMode === 'unread' && isRead(m.id)) return false;
      if (filterWorld !== 'all' && m.worldId !== filterWorld) return false;
      return true;
    });
  }

  function renderHeader(unreadCount) {
    if (isT4) {
      return `
        <div class="terminal-header inbox-terminal-head">
          <div class="inbox-terminal-title">
            <h2 class="section-title">Inbox</h2>
            ${unreadCount > 0 ? `<span class="inbox-unread-label" id="inbox-unread-label">${unreadCount} unread</span>` : '<span class="inbox-unread-label" id="inbox-unread-label" hidden></span>'}
          </div>
          <div class="inbox-terminal-keys">
            <button type="button" id="inbox-mark-all" class="btn-secondary quest-btn-sm m-tap"${unreadCount > 0 ? '' : ' hidden'}>Mark all read</button>
            <a href="#/bridge" class="terminal-close-btn">Close</a>
          </div>
        </div>
      `;
    }
    return pageHeader({
      art: '/art/comms.jpg',
      title: 'Inbox',
      actions: `
        <span class="inbox-unread-label" id="inbox-unread-label"${unreadCount > 0 ? '' : ' hidden'}>${unreadCount > 0 ? `${unreadCount} unread` : ''}</span>
        <button type="button" id="inbox-mark-all" class="btn-secondary quest-btn-sm m-tap"${unreadCount > 0 ? '' : ' hidden'}>Mark all read</button>
      `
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
    if (!list.length) {
      return `<div class="inbox-list-empty">No messages match this filter.</div>`;
    }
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

  function syncUnreadUi(unlocked) {
    const unread = unlocked.filter(m => !isRead(m.id)).length;
    const label = container.querySelector('#inbox-unread-label');
    if (label) {
      label.textContent = unread > 0 ? `${unread} unread` : '';
      label.hidden = unread === 0;
    }
    const markAll = container.querySelector('#inbox-mark-all');
    if (markAll) markAll.hidden = unread === 0;
    const unreadTab = container.querySelector('[data-inbox-filter="unread"]');
    if (unreadTab) unreadTab.textContent = unread > 0 ? `Unread (${unread})` : 'Unread';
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
        syncUnreadUi(getUnlocked());
      });
    });
  }

  function refreshList() {
    const unlocked = getUnlocked();
    const filtered = getFiltered(unlocked);
    const listEl = container.querySelector('#inbox-list');
    if (listEl) {
      const keepScroll = listEl.scrollTop;
      listEl.innerHTML = renderListRows(filtered);
      listEl.scrollTop = keepScroll;
      bindRows();
    }
    const reader = container.querySelector('#inbox-reader');
    const selectedMeta = filtered.find(m => m.id === selectedId) || null;
    if (reader) {
      reader.innerHTML = renderReaderHtml(selectedMeta);
      reader.querySelector('#inbox-back-btn')?.addEventListener('click', () => {
        selectedId = null;
        container.querySelector('.inbox-layout')?.classList.remove('has-open');
        refreshList();
      });
    }
    container.querySelector('.inbox-layout')?.classList.toggle('has-open', Boolean(selectedMeta));
    syncUnreadUi(unlocked);
  }

  const unlocked = getUnlocked();
  const unreadCount = unlocked.filter(m => !isRead(m.id)).length;

  if (!unlocked.length) {
    container.innerHTML = `
      <div class="${isT4 ? 'in-world-terminal inbox-terminal' : 'screen-container inbox-screen'} m-screen m-inbox">
        ${renderHeader(0)}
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

  const worldOptions = [];
  const seenWorlds = new Set();
  for (const m of unlocked) {
    if (!seenWorlds.has(m.worldId)) {
      seenWorlds.add(m.worldId);
      worldOptions.push({ id: m.worldId, name: m.worldName });
    }
  }

  const filtered = getFiltered(unlocked);
  const currentUnread = unlocked.filter(m => !isRead(m.id)).length;
  const selectedMeta = filtered.find(m => m.id === selectedId) || null;

  container.innerHTML = `
    <div class="${isT4 ? 'in-world-terminal inbox-terminal' : 'screen-container inbox-screen'} m-screen m-inbox">
      ${renderHeader(currentUnread)}
      <div class="inbox-filter-bar">
        <div class="inbox-filter-tabs" role="tablist" aria-label="Filter messages">
          <button type="button" class="inbox-filter-btn is-active" data-inbox-filter="all">All (${unlocked.length})</button>
          <button type="button" class="inbox-filter-btn" data-inbox-filter="unread">${currentUnread > 0 ? `Unread (${currentUnread})` : 'Unread'}</button>
        </div>
        ${worldOptions.length > 1 ? `
          <select id="inbox-world-filter" class="form-select inbox-world-select" aria-label="Filter by world">
            <option value="all">All worlds</option>
            ${worldOptions.map(w => `<option value="${esc(w.id)}">${esc(w.name)}</option>`).join('')}
          </select>
        ` : ''}
      </div>
      <div class="inbox-layout${selectedMeta ? ' has-open' : ''}">
        <div class="inbox-list-wrap">
          <div id="inbox-list" class="inbox-list">
            ${renderListRows(filtered)}
          </div>
        </div>
        <article id="inbox-reader" class="inbox-reader">
          ${renderReaderHtml(selectedMeta)}
        </article>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-inbox-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      filterMode = btn.getAttribute('data-inbox-filter') || 'all';
      container.querySelectorAll('[data-inbox-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
      if (!isPhone) {
        const nextList = getFiltered(getUnlocked());
        if (!nextList.some(m => m.id === selectedId)) {
          selectedId = nextList[0]?.id || null;
          if (selectedId) session.markInboxRead(selectedId);
        }
      }
      refreshList();
    });
  });

  container.querySelector('#inbox-world-filter')?.addEventListener('change', e => {
    filterWorld = e.target.value || 'all';
    if (!isPhone) {
      const nextList = getFiltered(getUnlocked());
      if (!nextList.some(m => m.id === selectedId)) {
        selectedId = nextList[0]?.id || null;
        if (selectedId) session.markInboxRead(selectedId);
      }
    }
    refreshList();
  });

  container.querySelector('#inbox-mark-all')?.addEventListener('click', () => {
    const ids = getUnlocked().map(m => m.id);
    session.markAllInboxRead(ids);
    refreshList();
  });

  container.querySelector('#inbox-back-btn')?.addEventListener('click', () => {
    selectedId = null;
    container.querySelector('.inbox-layout')?.classList.remove('has-open');
    refreshList();
  });

  bindRows();
}

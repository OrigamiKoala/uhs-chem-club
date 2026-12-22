/**
 * starmap.js — Sector cartography & integrated 3D mission hub (T4)
 *
 * The chart of the fourteen Learn worlds. At T4 it is the in-world Star Map Holo-Terminal overlay.
 */

import { stage } from "../three/stage.js";
import { session } from "../session.js";
import { pageHeader } from "../ui/layout.js";
import { tierManager } from "../three/tier.js";
import { WORLDS } from "../learn/curriculum.js";
import { worldStatus, worldProgress, isQuestComplete, currentWorld } from "../learn/progress.js";
// The story modal (with its cutscene player) is fetched when a briefing is opened, so the star map stays light.
const storyModal = () => import("../story/story-modal.js");
import { mountGalaxyMap } from "../ui/galaxy-map.js";
import { mountPixelStarMap } from "../pixel/star-map.js";
import { ACTS, getEpisode } from "../story/saga.js";

/** The keys over the chart. */
function linkRow() {
  return `
    <div class="map-tabs-row">
      <div class="map-links">
        <a href="#/practice" class="btn-secondary quest-btn-sm m-tap">Practice</a>
        <a href="#/briefing" class="btn-secondary quest-btn-sm m-tap">Briefing</a>
        <a href="#/contracts" class="btn-secondary quest-btn-sm m-tap">Contracts</a>
        <button type="button" class="btn-secondary quest-btn-sm m-tap" id="campaign-story-briefing-btn">Prologue</button>
      </div>
    </div>
  `;
}

/** What the chart is told about each system. Everything is read, nothing is made up. */
function galaxyNodes() {
  return WORLDS.map(w => {
    const st = worldStatus(w);
    const prog = worldProgress(w);
    const enterable = st === "open" || st === "complete";
    const actions = [];
    if (enterable) {
      actions.push({
        label: "Enter",
        href: `#/learn/${w.id}`, primary: true, cls: "learn-enter-btn", worldId: w.id
      });
    }
    return {
      id: w.id,
      code: w.code,
      name: w.world,
      place: w.place,
      line: w.line,
      state: st,
      beyondAp: Boolean(w.beyondAp),
      act: getEpisode(w.id)?.act || "act1",
      quests: w.quests.map(q => ({
        done: q.status === "live" && isQuestComplete(q),
        live: q.status === "live",
        title: q.title,
        beyondAp: Boolean(q.beyondAp)
      })),
      progressText: prog.liveTotal
        ? `${prog.questsComplete} / ${prog.liveTotal} benches complete`
        : `${w.questCount} quests charted`,
      actions
    };
  });
}

let activeGalaxy = null;

function bindLinks(container) {
  container.querySelector('#campaign-story-briefing-btn')?.addEventListener('click', () => {
    storyModal().then(m => m.openCampaignStoryModal());
  });
}

let starmapHoloCloseListener = null;
let starmapHoloOpenListener = null;

export function renderStarMap(container) {
  if (activeGalaxy) { activeGalaxy.dispose(); activeGalaxy = null; }
  if (starmapHoloCloseListener) {
    window.removeEventListener("starmap-holo:close", starmapHoloCloseListener);
    starmapHoloCloseListener = null;
  }
  if (starmapHoloOpenListener) {
    window.removeEventListener("starmap-holo:open", starmapHoloOpenListener);
    starmapHoloOpenListener = null;
  }

  if (stage.cameraRig && tierManager.currentTier !== "T4") {
    stage.cameraRig.moveTo("starmap");
  }

  const canPlay = Boolean(session.token && session.player);
  const isT4 = tierManager.currentTier === "T4";

  if (isT4) {
    // The in-world Star Map terminal
    container.innerHTML = `
      <div class="in-world-terminal starmap-terminal m-screen m-starmap">
        <div class="terminal-header">
          <div>
            <h2 class="section-title" style="font-size: var(--fs-lead); margin-top: 2px;">STAR MAP</h2>
          </div>
          <button type="button" id="close-terminal-btn" class="terminal-close-btn">CLOSE</button>
        </div>

        ${linkRow()}

        <div data-map-panel="learn">
          <div data-galaxy-root></div>
        </div>
      </div>
    `;

    bindLinks(container);

    container.querySelector("#close-terminal-btn")?.addEventListener("click", () => {
      const term = container.querySelector(".in-world-terminal");
      if (term) term.style.display = "none";
      stage.closeStarmapHolo?.();
      stage.syncTouchControls?.(performance.now(), true);
    });

    starmapHoloCloseListener = () => {
      const term = container.querySelector(".in-world-terminal");
      if (term) term.style.display = "none";
      stage.syncTouchControls?.(performance.now(), true);
    };
    starmapHoloOpenListener = () => {
      const term = container.querySelector(".in-world-terminal");
      if (term) term.style.display = "";
      stage.syncTouchControls?.(performance.now(), true);
    };
    window.addEventListener("starmap-holo:close", starmapHoloCloseListener);
    window.addEventListener("starmap-holo:open", starmapHoloOpenListener);
  } else {
    // Lower Tiers (T1, T2, T3) Standard 2D Page
    container.innerHTML = `
      <div class="screen-container m-screen m-starmap">
        ${pageHeader({
          art: "/art/starmap.jpg",
          scene: "starmap_loop",
          artAlt: "",
          title: "Star Map",
          actions: canPlay
            ? ""
            : `<a href="#/register" class="btn-primary" style="text-decoration: none;">Create Account</a>`
        })}

        ${linkRow()}

        <div data-map-panel="learn">
          <div data-galaxy-root></div>
        </div>
      </div>
    `;

    bindLinks(container);
  }

  const galaxyRoot = container.querySelector("[data-galaxy-root]");
  if (galaxyRoot && !tierManager.is3D()) {
    // 3D Off: the same chart as pixel art, with the Avalon flying the lanes (`src/pixel/star-map.js`).
    activeGalaxy = mountPixelStarMap(galaxyRoot, {
      nodes: galaxyNodes(),
      currentId: currentWorld()?.id || null,
      reducedMotion: Boolean(session.reduceMotion)
    });
  } else if (galaxyRoot) {
    activeGalaxy = mountGalaxyMap(galaxyRoot, {
      nodes: galaxyNodes(),
      acts: ACTS.map(a => ({ id: a.id, label: a.title.split(":")[0] })),
      reducedMotion: Boolean(session.reduceMotion)
    });
  }
}

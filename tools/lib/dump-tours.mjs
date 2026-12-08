#!/usr/bin/env node
// Reading aid (not a check): prints every table stage's Tour steps in play order, so kit explanations can be read as a student meets them.
//   node tools/lib/dump-tours.mjs unit01 [q1-grain]
import { installUiStub } from './ui-stub.mjs';
installUiStub();
const { allQuests } = await import('../../src/learn/curriculum.js');
const MODEL = await import('../../src/learn/table/model.js');
const { tourSteps } = await import('../../src/learn/table/tour.js');
const [unit, quest] = process.argv.slice(2);
const seen = new Set();
for (const q of allQuests()) {
  if (unit && !q.key.startsWith(unit + '/')) continue;
  if (quest && !q.key.endsWith('/' + quest)) continue;
  if (typeof q.module !== 'function') continue;
  const mod = await q.module();
  if (!mod?.STAGES) continue;
  console.log(`\n# ${q.key}`);
  mod.STAGES.forEach((st, i) => {
    if (st.widget?.type !== 'table') return;
    let t; try { t = MODEL.createTable(st.table, st.title); } catch (e) { console.log(`## ${i + 1} (table error ${e.message})`); return; }
    const steps = tourSteps(t, { intro: st.briefing?.parts || st.briefing?.body || '' });
    console.log(`## ${i + 1}. ${st.title}`);
    for (const s of steps) {
      const k = s.name + '|' + s.desc;
      const rep = seen.has(k); seen.add(k);
      console.log(`- [${s.name}]${rep ? ' (repeat)' : ' ' + s.desc}`);
    }
  });
}

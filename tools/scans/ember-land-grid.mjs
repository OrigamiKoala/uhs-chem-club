/** Ember Reach's plan height over the 1800 m its ground covers, 1024 x 1024 floats, for prep_ember_land.py. */
import fs from 'node:fs';
import { makeCalderaPlan } from '../../src/three/ember/caldera-plan.js';
const plan = makeCalderaPlan(), N = 1024, W = 1800, f = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) f[j * N + i] = plan.height((i + 0.5) / N * W - W / 2, (j + 0.5) / N * W - W / 2);
fs.writeFileSync(process.argv[2], Buffer.from(f.buffer));

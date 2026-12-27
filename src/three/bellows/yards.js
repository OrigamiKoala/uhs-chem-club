/** bellows/yards.js — everything the works has grown round the walk, each a body of its own for the overlap check. */

import { buildLungs } from './lungs.js';
import { buildGuideHolder, buildTankFarm, buildSpheres, buildWestBridges } from './yard-west.js';
import { buildColumns, buildCoolers, buildControlTower, buildCrane, buildFreighter, buildDerrick, buildMooredTrim } from './yard-east.js';
import { buildWindEngines, buildRopeway } from './air-lines.js';
import { buildOutfit } from './outfit.js';

const BUILDERS = [
  buildLungs, buildGuideHolder, buildTankFarm, buildSpheres, buildWestBridges,
  buildColumns, buildCoolers, buildControlTower, buildCrane, buildFreighter, buildDerrick, buildMooredTrim,
  buildWindEngines, buildRopeway, buildOutfit
];

export const buildYards = ctx => BUILDERS.flatMap(make => make(ctx));

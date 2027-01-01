/**
 * kits/heat-registry.js — how a bench adds its own instrument to the heat kit: the same handler as `matter-registry.js`
 * ({ paint, run, dress3d, settle, live, tapZones }), registered on import. `heat.js` asks here before it looks at its own kinds.
 */

const FIXTURES = new Map();

export const registerFixture = (kind, handler) => { FIXTURES.set(kind, handler); };
export const fixtureHandler = kind => FIXTURES.get(kind) || null;
export const allFixtureHandlers = () => [...FIXTURES.values()];

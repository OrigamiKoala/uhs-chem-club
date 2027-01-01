/**
 * kits/form-registry.js — the fixtures of the `form` kit (the optional structure benches of Lanternfall, Ligar and Lodestone). Each bench's
 * instrument file registers its own kinds here.
 */

const FIXTURES = new Map();

export const registerFixture = (kind, handler) => { FIXTURES.set(kind, handler); };
export const fixtureHandler = kind => FIXTURES.get(kind) || null;
export const allFixtureHandlers = () => [...FIXTURES.values()];

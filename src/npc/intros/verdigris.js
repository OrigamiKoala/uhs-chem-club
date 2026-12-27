/** Verdigris: a radio fort dealing with acid runoff. The fort crew guide you over the wrist link. */
import { radio } from './scenes.js';

export const STYLE = 'Talked in over the radio: the fort crew can see the damage from their posts and guide you to it over the wrist link.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'pond', opts: { r: 1.4, liquid: 0x7d9a3a }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8d890 }, { kind: 'plume', at: 'centre', color: 0xb8c890, opacity: 0.12, rise: 0.3, spread: 0.8 }] },
    { kind: 'corrodedVat', opts: { liquid: 0x8ea844, level: 0.6 }, effects: [{ kind: 'drip', at: 'spout', color: 0xb0c860 }, { kind: 'bubbles', at: 'centre', color: 0xc8d890 }] }
  ]
};

export const INTROS = {
  'q1-handover': {
    prop: { kind: 'pond', opts: { r: 1.5, liquid: 0x7d9a3a }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8d890 }, { kind: 'plume', at: 'centre', color: 0xb8c890, opacity: 0.14, rise: 0.3, spread: 0.8 }] },
    steps: radio('voice:verdigris-radio', 'Fort to bench. That green runoff reached the steel pipes again.', 'Look where it pools. It is bubbling and eating the metal.')
  },
  'q2-scale': {
    prop: { kind: 'corrodedVat', opts: { liquid: 0x9cb448, level: 0.72 }, effects: [{ kind: 'drip', at: 'spout', color: 0xb8d068 }, { kind: 'bubbles', at: 'centre', color: 0xd0e090 }] },
    steps: radio('voice:verdigris-sentry', 'Two runoff troughs sit right outside the wall.', 'One barely stings your glove while the other smokes on contact.')
  },
  'q3-weak': {
    prop: { kind: 'tank', opts: { liquid: 0x9ab04a, level: 0.8 }, effects: [{ kind: 'drip', at: 'spout', color: 0xb0c860 }] },
    steps: radio('voice:verdigris-intake', 'Intake here. Both tanks list the exact same amount of acid on paper.', 'This one ate right through its drain valve in a single day.')
  },
  'q4-structure': {
    prop: { kind: 'corrodedVat', opts: { liquid: 0x7e9a3c, level: 0.52 }, effects: [{ kind: 'plume', at: 'centre', color: 0xc0d488, opacity: 0.18, rise: 0.35, spread: 0.5 }] },
    steps: radio('voice:verdigris-rigger', 'Check the pitted steel wall on the lower trough.', 'Each runoff tank damages iron at a totally different rate.')
  },
  'q5-salts': {
    prop: { kind: 'boilVat', opts: { liquid: 0x8aa892, level: 0.64, sediment: true }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8e0d0 }] },
    steps: radio('voice:verdigris-medic', 'Someone dumped base in to neutralize that tank and walked off.', 'Test it before anyone lets that water near the fort.')
  },
  'q9-titrate': {
    prop: { kind: 'boilVat', opts: { liquid: 0xbcd890, level: 0.68 }, effects: [{ kind: 'plume', at: 'top', color: 0xe0eecc, opacity: 0.15, rise: 0.35, spread: 0.25 }] },
    steps: radio('voice:verdigris-medic', 'A clear sample jar arrived from the north ditch with no label.', 'We need to know how strong the acid inside really is.')
  },
  'q6-titrate': {
    prop: { kind: 'corrodedVat', opts: { liquid: 0x8da436, level: 0.76 }, effects: [{ kind: 'drip', at: 'spout', color: 0xaec458 }, { kind: 'bubbles', at: 'centre', color: 0xcad888 }] },
    steps: radio('voice:verdigris-rigger', 'This is the worst tank left on the marsh.', 'We cannot overshoot when we neutralize it.')
  },
  'q7-buffer': {
    prop: { kind: 'tank', opts: { liquid: 0x8fb4c8, level: 0.45 }, effects: [{ kind: 'drip', at: 'spout', color: 0x9ab04a }] },
    steps: radio('voice:verdigris-intake', 'Intake again. Green splashes keep falling into the clean drinking tank.', 'Every single drop swings the water reading.')
  },
  'q8-capacity': {
    prop: { kind: 'tank', opts: { liquid: 0x6fa0b8, level: 0.85 }, effects: [{ kind: 'drip', at: 'spout', color: 0x9ab04a }, { kind: 'plume', at: 'spout', color: 0xc0d8c8, opacity: 0.14, rise: 0.25, spread: 0.3 }] },
    steps: radio('voice:verdigris-guide', 'The protected tank held steady all afternoon, then suddenly started swinging.', 'Find out how much more it can safely absorb.')
  }
};

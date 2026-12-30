/** Tour words for the pour window (Verdigris, q1-handover). Three beats; none of the words the bench is about to earn. */
import { addTourText } from '../tour.js';

addTourText({
  'ph:phpour': {
    title: 'Particle view', dials: false,
    text: f => (f.noRun
      ? 'This view shows the molecules before mixing.'
      : f.props?.scene === 'lewis'
        ? 'Press Mix and watch the gold lone pair on ammonia.'
        : 'Press Mix and watch where the hydrogens go.')
  }
});
// Formula cards get no step: dragging a card into a slot is taught in the first world.

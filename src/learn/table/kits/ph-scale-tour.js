/** Tour words for the scale flask and the two meters (Verdigris, q2-scale). The meters get no step of their own: the flask's says it. */
import { addTourText } from '../tour.js';

addTourText({
  'ph:phscale': {
    title: 'Flask', dials: false,
    text: f => (f.props.dilute
      ? 'Drag the meter into the seat. Each Dilute makes the acid a tenth as concentrated.'
      : 'Drag a meter into the seat under a flask to read it.')
  }
}, {});

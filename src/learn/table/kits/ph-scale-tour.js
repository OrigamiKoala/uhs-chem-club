/** Tour words for the scale flask and the two meters (Verdigris, q2-scale). The meters get no step of their own: the flask's says it. */
import { addTourText } from '../tour.js';

addTourText({
  'ph:phscale': {
    title: 'Flask', dials: false,
    text: f => (f.props.dilute
      ? 'Drag the meter under the flask. Each Dilute makes the acid a tenth as concentrated.'
      : 'Drag a meter under a flask to read it.')
  }
}, {});

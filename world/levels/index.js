// Every level in World mode, in family order.
import todd from './todd.js';
import sonya from './sonya.js';
import jordan from './jordan.js';
import jerod from './jerod.js';
import calls from './jacob-calls.js';
import pipe from './jacob-pipe.js';
import sewer from './jacob-sewer.js';
import king from './jacob-king.js';
import samantha from './samantha.js';
import cassandra from './cassandra.js';
import erika from './erika.js';
import levi from './levi.js';
import ronathon from './ronathon.js';
import tim from './tim.js';
import myah from './myah.js';
import isla from './isla.js';
import hayes from './hayes.js';
import addi from './addi.js';
import brooks from './brooks.js';
import dayne from './dayne.js';
import COOP from './coop.js';
import REUNION from './reunion.js';
import COLISEUM from './coliseum.js';

// Todd's second level is its own page, with its own engine and map.
const house = { id: 'todd', key: 'todd-house', title: "Todd's House", kind: 'Open-world monster brawl', page: 'house.html' };

export const LEVELS = [todd, house, sonya, jordan, jerod, calls, pipe, sewer, king, samantha, cassandra, erika, levi, ronathon, tim, myah, isla, hayes, addi, brooks, dayne];
// Entered from Horschville or the menu rather than from a person's pedestal.
export { COOP, REUNION, COLISEUM };
export const ALL = [...LEVELS, COOP, REUNION, COLISEUM];

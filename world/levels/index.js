// Every level in World mode, in family order.
import { SIDE } from '../help.js';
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
import toddSnack from './todd-snack.js';
import toddGrill from './todd-grill.js';
import sonyaShush from './sonya-shush.js';
import sonyaPopup from './sonya-popup.js';
import sonyaDomino from './sonya-domino.js';
import jordanNight from './jordan-night.js';
import jordanDrone from './jordan-drone.js';
import jordanKick from './jordan-kick.js';
import jerodShow from './jerod-show.js';
import jerodNozzle from './jerod-nozzle.js';
import jerodBenchy from './jerod-benchy.js';
import samanthaFling from './samantha-fling.js';
import samanthaSky from './samantha-sky.js';
import samanthaLego from './samantha-lego.js';
import cassandraStack from './cassandra-stack.js';
import cassandraMeatball from './cassandra-meatball.js';
import cassandraRiver from './cassandra-river.js';
import erikaLine from './erika-line.js';
import erikaGlide from './erika-glide.js';
import erikaSwat from './erika-swat.js';
import leviRamp from './levi-ramp.js';
import leviClub from './levi-club.js';
import leviDerby from './levi-derby.js';
import ronathonNames from './ronathon-names.js';
import ronathonTron from './ronathon-tron.js';
import ronathonChase from './ronathon-chase.js';
import timHeli from './tim-heli.js';
import timLadder from './tim-ladder.js';
import timSmoke from './tim-smoke.js';
import myahVac from './myah-vac.js';
import myahMop from './myah-mop.js';
import myahDryer from './myah-dryer.js';
import islaSwole from './isla-swole.js';
import islaBlocks from './isla-blocks.js';
import islaBath from './isla-bath.js';
import hayesDragon from './hayes-dragon.js';
import hayesDuel from './hayes-duel.js';
import hayesFort from './hayes-fort.js';
import addiFreeze from './addi-freeze.js';
import addiRink from './addi-rink.js';
import addiSnowball from './addi-snowball.js';
import brooksChomp from './brooks-chomp.js';
import brooksShark from './brooks-shark.js';
import brooksCart from './brooks-cart.js';
import dayneBounce from './dayne-bounce.js';
import daynePillow from './dayne-pillow.js';
import daynePack from './dayne-pack.js';
import COOP from './coop.js';
import REUNION from './reunion.js';
import COLISEUM from './coliseum.js';

// Todd's second level is its own page, with its own engine and map.
const house = { id: 'todd', key: 'todd-house', title: "Todd's House", kind: 'Open-world monster brawl', page: 'house.html' };

export const LEVELS = [
  todd, house, toddSnack, toddGrill,
  sonya, sonyaShush, sonyaPopup, sonyaDomino,
  jordan, jordanNight, jordanDrone, jordanKick,
  jerod, jerodShow, jerodNozzle, jerodBenchy,
  calls, pipe, sewer, king,
  samantha, samanthaFling, samanthaSky, samanthaLego,
  cassandra, cassandraStack, cassandraMeatball, cassandraRiver,
  erika, erikaLine, erikaGlide, erikaSwat,
  levi, leviRamp, leviClub, leviDerby,
  ronathon, ronathonNames, ronathonTron, ronathonChase,
  tim, timHeli, timLadder, timSmoke,
  myah, myahVac, myahMop, myahDryer,
  isla, islaSwole, islaBlocks, islaBath,
  hayes, hayesDragon, hayesDuel, hayesFort,
  addi, addiFreeze, addiRink, addiSnowball,
  brooks, brooksChomp, brooksShark, brooksCart,
  dayne, dayneBounce, daynePillow, daynePack,
].filter(L => L.build || L.page);
for (const L of LEVELS) if (L.coop) SIDE[L.key] = L.coop;
// Entered from Horschville or the menu rather than from a person's pedestal.
export { COOP, REUNION, COLISEUM };
export const ALL = [...LEVELS, COOP, REUNION, COLISEUM];

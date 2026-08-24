// ===== Campaign mode: one chapter per fighter, in family order =====
//
// A chapter locks you to its character, plays out in beats (cutscene / fight),
// and on completion unlocks that fighter for Arena mode.

// Campaign stages look like a WORLDS[] entry so the existing level machinery
// can consume them unchanged; stageArt points at window.STAGE_ART for interiors.
const CAMPAIGN_STAGES = {
  'home-day': {
    id: 'home-day', name: "TODD'S CHILDHOOD HOME", props: 'house', stageArt: 'home-day', interior: true,
    theme: { sky1: '#c9a86a', sky2: '#8a6a48', glow: '#ffd9a0', ground: '#8a6440', groundTop: '#a87c50', far: '#7a6250', near: '#5f4a38' },
    enemies: {
      grunt: { name: 'My Pet Monster', body: 'petmonster', color: '#6a6ad4', color2: '#3a3a7a' },
      stinger: { name: 'My Pet Monster', body: 'petmonster', color: '#6a6ad4', color2: '#3a3a7a', signature: 'lunge' },
      brute: { name: 'Big Pet Monster', body: 'petmonster', color: '#8a5ad4', color2: '#4a2a7a' },
      boss: { name: 'JOSH', color: '#4a8a5a', color2: '#243a28', bossKind: 'josh', bossBody: 'josh' },
    },
  },
  'home-night': {
    id: 'home-night', name: 'THE HALLWAY, 2 AM', props: 'house', stageArt: 'home-night', interior: true,
    theme: { sky1: '#2c3050', sky2: '#141830', glow: '#ffb04a', ground: '#3a3048', groundTop: '#4a3e58', far: '#252a44', near: '#1d2036' },
    enemies: {
      grunt: { name: 'My Pet Monster', body: 'petmonster', color: '#5a5ab4', color2: '#2a2a5a' },
      stinger: { name: 'My Pet Monster', body: 'petmonster', color: '#5a5ab4', color2: '#2a2a5a', signature: 'lunge' },
      brute: { name: 'Big Pet Monster', body: 'petmonster', color: '#7a4ab4', color2: '#3a1a5a' },
      boss: { name: 'DAMON HORSCH', color: '#c9563a', color2: '#5a1e14', bossKind: 'damon', bossBody: 'damon' },
    },
  },
};

// Chapter 2 stages — Collette's property. worldEnemyDef merges these defs over
// ENEMY_ROLES[key], which is undefined for custom keys, so every def is complete.
CAMPAIGN_STAGES['collette-yard'] = {
  id: 'collette-yard', name: "MOM'S FRONT YARD", props: 'house', stageArt: 'collette-yard', interior: true,
  theme: { sky1: '#b8664a', sky2: '#ffc76a', glow: '#ffca6a', ground: '#4a6a34', groundTop: '#78c850', far: '#8a6a58', near: '#44542f' },
  enemies: {
    suitor: { name: "Yvonne's Suitor", body: 'suitor', color: '#8a5a8e', color2: '#3a2440', hp: 26, dmg: 7, speed: 155, reach: 60, windup: 0.45, cooldown: 0.9, value: 14, size: 1.0 },
    heath: { name: 'HEATH', color: '#6a8a3a', color2: '#2c3a18', bossKind: 'heath', hp: 300, dmg: 16, speed: 120, reach: 82, windup: 0.8, cooldown: 1.3, value: 260, size: 1.55, boss: true },
    jrv: { name: "JR'S RV", color: '#c9b08a', color2: '#5a4632', bossKind: 'jrv', hp: 430, dmg: 20, speed: 100, reach: 95, windup: 0.9, cooldown: 1.5, value: 300, size: 1.85, hitW: 100, boss: true },
    yvonne: { name: 'YVONNE', color: '#c44a8e', color2: '#4d1440', bossKind: 'yvonne', hp: 360, dmg: 18, speed: 140, reach: 78, windup: 0.6, cooldown: 1.0, value: 300, size: 1.5, boss: true },
  },
};
CAMPAIGN_STAGES['collette-garage'] = {
  id: 'collette-garage', name: 'THE GARAGE', props: 'house', stageArt: 'collette-garage', interior: true,
  theme: { sky1: '#241c2c', sky2: '#141018', glow: '#ffca6a', ground: '#3a3230', groundTop: '#4a423e', far: '#2a2226', near: '#201a20' },
  enemies: {
    collette: {
      name: 'COLLETTE', color: '#9a9aa8', color2: '#3a3a48', bossKind: 'collette', signature: 'lunge',
      hp: 520, dmg: 22, speed: 135, reach: 85, windup: 0.7, cooldown: 1.1, value: 380, size: 1.6, boss: true,
    },
  },
};

const CAMPAIGN = [
  {
    id: 'ch1', char: 'todd', title: 'SUPER TODD', where: 'The Childhood Home',
    blurb: 'Before he was the Toddfather, he was a kid in a house with thin walls.',
    unlocks: 'todd',
    beats: [
      { type: 'cut', name: 'ch1-open' },
      { type: 'fight', stage: 'home-day', label: 'THE TOY BOX', spawnX: 620, waves: [['grunt', 'grunt'], ['grunt', 'stinger', 'grunt']] },
      { type: 'fight', stage: 'home-day', label: 'THE LIVING ROOM', waves: [['grunt', 'stinger'], ['brute', 'grunt', 'stinger']] },
      { type: 'cut', name: 'ch1-josh-in' },
      { type: 'fight', stage: 'home-day', label: 'BIG BROTHER', boss: true, waves: [['boss']] },
      { type: 'cut', name: 'ch1-josh-stairs' },
      { type: 'cut', name: 'ch1-night' },
      { type: 'fight', stage: 'home-night', label: 'DAMON HORSCH', boss: true, waves: [['boss']] },
      { type: 'cut', name: 'ch1-end' },
    ],
  },
  {
    id: 'ch2', char: 'sonya', title: 'SONYA', where: "Mom's House",
    blurb: 'Three siblings, one mother, and a garage nobody has seen the back of since 1987.',
    unlocks: 'sonya',
    beats: [
      { type: 'cut', name: 'ch2-open' },
      { type: 'fight', stage: 'collette-yard', label: 'HEATH', boss: true, spawnX: 400, waves: [['heath']] },
      { type: 'cut', name: 'ch2-jr' },
      { type: 'fight', stage: 'collette-yard', label: "JR'S RV", boss: true, waves: [['jrv']] },
      { type: 'cut', name: 'ch2-yvonne' },
      {
        type: 'fight', stage: 'collette-yard', label: 'YVONNE', boss: true,
        waves: [['suitor', 'suitor', 'suitor', 'suitor'], ['suitor', 'suitor', 'suitor', 'suitor', 'suitor'], ['yvonne']],
      },
      { type: 'cut', name: 'ch2-collette' },
      { type: 'fight', stage: 'collette-garage', label: 'COLLETTE', boss: true, waves: [['collette']] },
      { type: 'cut', name: 'ch2-end' },
    ],
  },
];

const GY = 468; // GROUND_Y

window.CUTSCENES = window.CUTSCENES || {};

// --- opening: Todd back in the house, and the toys are awake ---
window.CUTSCENES['ch1-open'] = {
  stage: 'home-day', camX: 120, zoom: 1,
  music: 'suburb-day', amb: 'day-room',
  // one soft source: the afternoon sun in the window glass (GL center ~x526)
  lights: [{ x: 526, y: 200, color: '#fff2c8', rim: 0.35, shadow: 'rgba(96,72,42,0.30)' }],
  actors: {
    todd: { char: 'todd', x: 200, y: GY, facing: 1 },
    // it waits under the window, a long way BEHIND where Todd ends his walk —
    // close enough to share the wide, far enough that the reveal has air
    pet: { char: 'petmonster', enemy: true, x: 500, y: GY, facing: -1, hide: true },
  },
  // MOVIE GRAMMAR: one tracked walk down the hallway, nostalgia typing over
  // the steps, fingertips on the photo frames — and the toy rises BEHIND him
  // mid-line where only the audience can see it.
  steps: [
    { shot: { size: 'wide', on: 'todd', x: 36, warm: '#c9a86a' } },
    { title: 'CHAPTER ONE', sub: 'SUPER TODD  ·  THE CHILDHOOD HOME', dur: 2.6 },
    { wait: 0.7 },
    // the camera creeps with him past the framed photos (x330, x664)
    { cam: { follow: 'todd', lead: 70, lag: 2.4, zoom: 1.3 } },
    { par: [
      // 'reach' is the touching-the-photographs verb — 'windup' made him throw
      // a punch at the wall, and cut off at 0.4s it read as a twitch. He also
      // stops SHORT of the houseplant (pot x334-392) so the gesture lands on
      // the wall photos instead of into a bush.
      [{ move: { who: 'todd', x: 300, dur: 1.6, gait: 'walk', sfxStep: true } },
       { anim: { who: 'todd', frames: [{ pose: 'reach', dur: 1.0 }, { pose: null, dur: 0.35 }] } },
       { move: { who: 'todd', x: 700, dur: 2.6, gait: 'walk', sfxStep: true } },
       { anim: { who: 'todd', frames: [{ pose: 'reach', dur: 1.0 }, { pose: null, dur: 0.35 }] } }],
      [{ say: 'todd', text: "Forty years and this place still smells the same.", dur: 3.3 },
       { wait: 0.4 },
       { say: 'todd', text: "Same carpet. Same stairs. Same everything.", dur: 3.0 }],
      // it stands up behind his back, mid-sentence: it RISES (reach) and then
      // breathes. Held on a one-shot it used to freeze mid-punch for 9 seconds.
      [{ wait: 5.2 },
       { set: { who: 'pet', hide: false, facing: 1 } },
       { sfx: 'creak' },
       { shake: 0.35 },
       { anim: { who: 'pet', frames: [{ pose: 'reach', dur: 1.05 }, { pose: null, dur: 0.4 }] } }],
    ] },
    // hold the wide: Todd at the frames, the thing upright behind him
    { shot: { size: 'wide', on: 'todd', x: 180, sway: 0.2, dutch: -0.02, warm: '#c9a86a' } },
    { sting: 'drama' },
    { wait: 1.0 },
    { shot: { on: 'todd', expr: 'surprised', size: 'mcu', cut: 'whip' } },
    // he whips round and recoils — then stands. A held 'hurt' left him curled
    // in a trembling ball for the rest of the scene, through his own jokes.
    { par: [
      [{ say: 'todd', text: "...Why is my Pet Monster standing up." }],
      [{ set: { who: 'todd', facing: -1 } },
       { anim: { who: 'todd', frames: [{ pose: 'flinch', dur: 0.7 }, { pose: null, dur: 0.45 }] } }],
    ] },
    { shot: { size: 'full', on: 'pet', x: 320, sway: 0.4, dutch: 0.03 } },
    { pose: { who: 'pet', pose: 'strike', ext: 1 } },
    { move: { who: 'pet', x: 585, dur: 0.4, gait: null } },
    { sfx: 'heavy' },
    { shake: 0.6 },
    { wait: 0.5 },
    // it settles into a coiled, hunched hold instead of freezing in the lunge
    { pose: { who: 'pet', pose: 'crouch' } },
    { shot: { on: 'todd', expr: 'determined', size: 'med', push: 0.08 } },
    { wait: 0.5 },
    // the line lands over the windup — rolling straight into the fight
    { shot: { size: 'med', on: 'todd', sway: 0.25 } },
    { music: 'boss' },
    { par: [
      [{ say: 'todd', text: "Alright. Fine. Let's do this.", dur: 2.4 }],
      [{ wait: 0.4 }, { pose: { who: 'todd', pose: 'windup', ext: 1 } }, { shake: 0.3 }],
    ] },
  ],
};

// --- Josh arrives ---
window.CUTSCENES['ch1-josh-in'] = {
  stage: 'home-day', camX: 200, zoom: 1.05,
  music: 'suburb-day', amb: 'day-room',
  lights: [{ x: 526, y: 200, color: '#fff2c8', rim: 0.35, shadow: 'rgba(96,72,42,0.30)' }],
  actors: {
    // Todd holds the near side of the room, clear of the houseplant (x302-426)
    // whose fronds otherwise fan out of his head in every close-up; Josh comes
    // down from the stairs and eats the distance between them.
    todd: { char: 'todd', x: 280, y: GY, facing: 1 },
    josh: { char: 'josh', boss: true, x: 1010, y: GY, facing: -1 },
  },
  // MOVIE GRAMMAR: Josh walks Todd down — a whip to his entrance, a tracked
  // approach, then he closes the gap step by step while Todd gives ground.
  // He never crosses Todd: in a side view that is a body walking THROUGH a body.
  steps: [
    { shot: { size: 'med', on: 'todd', focus: 0.3, warm: '#c9a86a' } },
    { par: [
      [{ say: 'todd', text: "That's the last of them.", expr: 'neutral', dur: 2.2 }],
      [{ wait: 0.25 },
       { anim: { who: 'todd', frames: [{ pose: 'shrug', dur: 1.2 }, { pose: null, dur: 0.4 }] } }],
    ] },
    // he arrives from off frame; the camera walks him in, Todd gives ground
    { shot: { size: 'full', on: 'josh', x: 480, cut: 'whip' } },
    { cam: { follow: 'josh', lead: 90, lag: 2.6, zoom: 1.2 } },
    { par: [
      [{ move: { who: 'josh', x: 680, dur: 1.9, gait: 'walk', sfxStep: true } }],
      // gait null: a walk cycle played while retreating is a moonwalk. The
      // flinch supplies the body motion so the retreat is not a foot-slide.
      [{ wait: 0.9 }, { move: { who: 'todd', x: 258, dur: 0.55, gait: null } }],
      [{ wait: 0.9 }, { anim: { who: 'todd', frames: [{ pose: 'flinch', dur: 0.65 }, { pose: null, dur: 0.35 }] } }],
    ] },
    { sfx: 'hit' },
    // period-comedy flourish: iris into the smug big-brother close-up
    { shot: { on: 'josh', expr: 'smug', size: 'med', push: 0.07, cut: 'iris' } },
    { say: 'josh', text: "Still playing with stuffed animals, Toddy?" },
    { shot: { on: 'todd', expr: 'angry', size: 'mcu' } },
    { say: 'todd', text: "Josh." },
    // the squeeze: Josh eats the room in two steps while the threat types,
    // Todd flinching back — a two-shot that holds both of them the whole time
    { shot: { size: 'full', on: 'todd', x: 0, sway: 0.25, dutch: 0.02 } },
    { sting: 'drama' },
    { par: [
      [{ move: { who: 'josh', x: 600, dur: 1.2, gait: 'walk', sfxStep: true } },
       { move: { who: 'josh', x: 570, dur: 0.8, gait: 'walk', sfxStep: true } }],
      [{ wait: 1.2 }, { move: { who: 'todd', x: 244, dur: 0.7, gait: null } }],
      [{ wait: 1.2 }, { anim: { who: 'todd', frames: [{ pose: 'flinch', dur: 0.7 }, { pose: null, dur: 0.4 }] } }],
      [{ say: 'josh', text: "Mom's not home. Nobody's coming to save you.", dur: 3.1, expr: 'angry' }],
    ] },
    // reaction before the windup — let Todd answer with his face
    { shot: { on: 'todd', expr: 'determined', size: 'mcu' } },
    { wait: 0.5 },
    // he stomps the last of the gap shut, and the fight is on
    { shot: { size: 'full', on: 'josh', x: 0, sway: 0.3 } },
    { music: 'boss' },
    { move: { who: 'josh', x: 460, dur: 1.2, gait: 'stomp' } },
    { pose: { who: 'josh', pose: 'windup', ext: 1 } },
    { shake: 0.4 },
    { wait: 0.9 },
  ],
};

// --- after Josh loses: the knife, and the stairs ---
window.CUTSCENES['ch1-josh-stairs'] = {
  stage: 'home-day', camX: 240, zoom: 1.1,
  music: 'dusk-comedy', amb: 'day-room',
  lights: [{ x: 526, y: 200, color: '#fff2c8', rim: 0.35, shadow: 'rgba(96,72,42,0.30)' }],
  actors: {
    // 360 apart: far enough that Josh's singles do not leave half a Todd stuck
    // to the frame edge, and clear of the houseplant (x302-426) that otherwise
    // sprouts out of Todd's head in his own close-up
    todd: { char: 'todd', x: 280, y: GY, facing: 1 },
    josh: { char: 'josh', boss: true, x: 640, y: GY, facing: -1, pose: 'hurt' },
  },
  // MOVIE GRAMMAR: the taunt types over the throw itself, the punch lunges,
  // and a chase cam rides Josh all the way down the stairs.
  steps: [
    // open on the pair, not on Josh alone — Todd is the other half of the beat
    { shot: { size: 'full', on: 'josh', x: 46, warm: '#c9a86a', cut: 'fade', sway: 0.2 } },
    { wait: 0.6 },
    { shot: { on: 'josh', expr: 'hurt', size: 'med', x: 190 } },
    { say: 'josh', text: "Lucky shot." },
    // he drags himself upright and paces it off while the line types
    { shot: { size: 'med', on: 'josh', x: 440, push: 0.05, sway: 0.2, warm: '#c9a86a' } },
    { par: [
      // straightening out of the beaten hunch, rather than a 0.35s twitch
      [{ set: { who: 'josh', pose: null } },
       { wait: 0.55 },
       { move: { who: 'josh', x: 730, dur: 1.0, gait: 'walk', facing: 1 } },
       { move: { who: 'josh', x: 660, dur: 0.9, gait: 'walk', facing: -1 } }],
      [{ say: 'josh', text: "You always did fight dirty.", dur: 2.3, expr: 'smug' }],
    ] },

    // the knife comes out — the comedy curdles for a beat
    { shot: { size: 'med', on: 'josh', x: 455, sway: 0.25, dutch: 0.025 } },
    { pose: { who: 'josh', pose: 'windup', ext: 1 } },
    { sfx: 'hit' },
    { sting: 'drama' },
    { wait: 0.5 },
    { shot: { on: 'josh', expr: 'angry', size: 'mcu', push: 0.08 } },
    { wait: 0.55 },

    // wide for the throw — and the taunt types DURING the blade's flight,
    // Todd ducking under it mid-word, then coming back UP
    { shot: { size: 'wide', on: 'todd', x: 150 } },
    { par: [
      [{ wait: 0.5 },
       { pose: { who: 'josh', pose: 'strike', ext: 1 } },
       { sfx: 'special' },
       { fx: 'knife', from: 'josh', to: 'todd', dur: 0.5, hold: 0.18 },
       { shake: 0.5 },
       { anim: { who: 'todd', frames: [{ pose: 'crouch', dur: 0.75 }, { pose: null, dur: 0.45 }] } },
       { pose: { who: 'josh', pose: null } }],
      [{ say: 'josh', text: "Let's see you dodge THIS.", dur: 2.2, expr: 'angry' }],
    ] },
    { wait: 0.4 },
    { sting: 'comedy' },
    { shot: { on: 'todd', expr: 'surprised', size: 'mcu' } },
    { say: 'todd', text: "...Seriously? A KNIFE?" },

    // the hit: the swing loads, he LUNGES the gap on the strike frame, and a
    // whip cut lands ON contact. ('kick' resolves to the two-handed THROW clip
    // — the limbs said something the script did not.)
    { shot: { size: 'med', on: 'todd', x: 260 } },
    { wait: 0.4 },
    { pose: { who: 'todd', pose: 'punch', ext: 1 } },
    { wait: 0.22 },
    { move: { who: 'todd', x: 545, dur: 0.32, gait: null } },
    { shot: { size: 'full', on: 'todd', x: 300, cut: 'whip' } },
    { sfx: 'heavy' },
    { impact: 0.14 },
    { shake: 0.9 },

    // DOWN THE STAIRS: the camera chases him into the tumble, beat for beat.
    // Every landing sits ON the tread line (y = 468 - (x-1232)*0.773), and the
    // three spins sum to a full turn so he comes to rest the right way up.
    // The bounces run on ONE track so no frame of dead air ever falls between
    // them — a gap there dropped him out of the tumble clip mid-flight.
    { cam: { follow: 'josh', lead: -120, lag: 5, zoom: 1.25 } },
    { par: [
      [{ move: { who: 'josh', x: 1300, y: 414, dur: 0.5, arc: 90, spin: 3.4, pose: 'hurt', facing: -1, gait: null } },
       { move: { who: 'josh', x: 1258, y: 448, dur: 0.32, arc: 34, spin: 1.9, gait: null } },
       { move: { who: 'josh', x: 1200, y: GY, dur: 0.36, arc: 24, spin: 1.12, gait: null } },
       // he stays down, a heap at the foot of the stairs — a quarter turn on
       // top of the crumple used to stand that heap on its head
       { set: { who: 'josh', rot: 0.14, y: GY } }],
      [{ wait: 0.5 }, { sfx: 'hit' }, { shake: 0.35 }, { fx: 'stars', x: 1300, y: 374, dur: 0.8 },
       { wait: 0.28 }, { sfx: 'hit' }, { shake: 0.35 },
       { wait: 0.3 }, { sfx: 'die' }, { shake: 0.7 }, { fx: 'dust', x: 1200, y: GY, n: 12, dur: 0.9 }],
      [{ wait: 0.6 }, { set: { who: 'todd', pose: null } }],
    ] },
    { wait: 0.9 },

    // the kiss-off lands over the walk to the body, camera drifting with him.
    // Cut back to Todd first: handing a 500-pixel catch-up to a lagged follow
    // parked him on the frame edge for a second and a half.
    { shot: { size: 'full', on: 'todd', x: 300 } },
    { cam: { follow: 'todd', lead: 80, lag: 2.6, zoom: 1.35 } },
    { par: [
      [{ move: { who: 'todd', x: 1040, dur: 3.4, gait: 'walk', sfxStep: true } }],
      [{ wait: 0.8 }, { say: 'todd', text: "Tell Mom I said hi.", dur: 2.0 }],
    ] },
    { wait: 0.5 },
  ],
};

// --- 2 AM: the glass of water ---
window.CUTSCENES['ch1-night'] = {
  stage: 'home-night', camX: 160, zoom: 1,
  music: 'dread-night', amb: 'night-room',
  // one hard warm source: the light under the bedroom door (slab 762-898)
  lights: [{ x: 830, y: 330, color: '#ffca6a', rim: 0.8, shadow: 'rgba(6,5,14,0.55)' }],
  actors: {
    todd: { char: 'todd', x: 250, y: GY, facing: 1, scale: 0.82 },
    damon: { char: 'damon', boss: true, x: 780, y: GY, facing: -1, hide: true },
  },
  // MOVIE GRAMMAR: this scene is choreography — tracking shots, action and
  // dialogue on parallel tracks, and nothing waits for a tap.
  steps: [
    { shot: { size: 'wide', on: 'todd', x: 58, warm: '#2c3a6a', cut: 'fade', sway: 0.15 } },
    { title: 'LATER THAT NIGHT', sub: '2:14 AM', dur: 2.4 },
    // one unbroken tracking shot: the camera creeps with him while he
    // whispers himself through it
    { cam: { follow: 'todd', lead: 90, lag: 2.2, zoom: 1.35 } },
    { par: [
      [{ move: { who: 'todd', x: 400, dur: 4.2, gait: 'sneak', sfxStep: true } },
       { move: { who: 'todd', x: 500, dur: 2.6, gait: 'sneak', sfxStep: true } }],
      [{ say: 'todd', text: "Just water. In and out.", dur: 2.4 },
       { wait: 0.5 },
       { say: 'todd', text: "Don't wake him up. Do not wake him up.", dur: 2.9 }],
    ] },
    // the creak stops the world
    { sfx: 'creak' },
    { fx: 'creak', x: 500, y: GY, dur: 1.1, hold: 0.3 },
    { set: { who: 'todd', pose: 'hurt' } },
    { shake: 0.3 },
    { shot: { on: 'todd', expr: 'scared', size: 'mcu', sway: 0.4 } },
    { say: 'todd', text: "...no. no no no.", expr: 'scared' },
    // hold on the door. then it comes off its hinges.
    { shot: { size: 'med', on: 'damon', x: 560, warm: '#2c3a6a', sway: 0.4, dutch: 0.03 } },
    { wait: 1.2 },
    { sting: 'shock' },
    { sfx: 'door' },
    { flash: '#ff4a3a' },
    { shake: 1 },
    { fx: 'doorburst', x: 762, x1: 898, y: 182 },
    { set: { who: 'damon', hide: false, x: 830, pose: null } },
    { fx: 'dust', x: 830, y: GY, n: 12, dur: 0.8 },
    // he comes for Todd in one continuous move, camera tracking, his line
    // typing OVER the stomps. He stops one arm's length short, so the grab
    // reaches for Todd instead of snapping him across the room.
    { cam: { follow: 'damon', lead: 70, lag: 3, zoom: 1.5 } },
    { par: [
      [{ move: { who: 'damon', x: 556, dur: 1.9, gait: 'stomp' } }],
      [{ say: 'damon', text: "WHAT DID I SAY ABOUT BEING UP.", expr: 'rage', dur: 2.2 }],
    ] },
    // the grab, the lift, the sentence
    { shot: { size: 'mcu', on: 'todd', x: 350, cut: 'whip', sway: 0.55, dutch: 0.04, warm: '#40182c' } },
    { impact: 0.1 },
    { sfx: 'heavy' },
    // dx is an ARM'S LENGTH, not a hug: at 36 the two bodies stood inside each
    // other and Todd's head came out of Damon's ear
    // the sentence lands ON the hoist, not after it — held apart, the hoist
    // clip ran out and Damon stood there as a statue for two seconds
    { par: [
      [{ grab: { who: 'damon', victim: 'todd', dx: 46, dy: -6, lift: 22, dur: 1.1 } }],
      [{ wait: 0.45 }, { say: 'damon', text: "I SAID GO TO BED.", expr: 'rage', dur: 1.6 }],
    ] },
    // the throw: the camera chases Todd across the room. The spin is a whole
    // turn, so he lands the way a body lands instead of at 40 degrees.
    { pose: { who: 'damon', pose: 'strike', ext: 1 } },
    { impact: 0.14 },
    { sfx: 'die' },
    { shake: 1 },
    { cam: { follow: 'todd', lead: -60, lag: 6, zoom: 1.3 } },
    { move: { who: 'todd', x: 330, y: GY, dur: 0.55, arc: 110, spin: -6.14, facing: -1, gait: null } },
    { fx: 'dust', x: 340, y: GY, n: 12, dur: 0.8 },
    { fx: 'stars', x: 330, y: GY - 45, dur: 1 },
    { shake: 0.6 },
    { wait: 0.7 },
    { pose: { who: 'damon', pose: null } },
    // he gets up. the fight is already here.
    { shot: { size: 'med', on: 'todd', x: 20, sway: 0.3, warm: '#2c3a6a' } },
    { say: 'todd', text: "...Okay.", expr: 'determined' },
    // the heap unfolds in two stages — floor, then a hunch, then upright.
    // One set() straight to idle popped him from crumple to standing statue.
    { par: [
      [{ set: { who: 'todd', rot: 0, pose: 'crouch', facing: 1 } },
       { wait: 0.55 },
       { pose: { who: 'todd', pose: null } },
       { wait: 0.45 }],
      // a scrape forward as he gets his feet under him, so the unfold carries
      // travel instead of happening on the spot
      [{ move: { who: 'todd', x: 352, dur: 0.95, gait: null } }],
    ] },
    { music: 'boss-final' },
    { par: [
      [{ say: 'todd', text: "I'm up now.", expr: 'determined', dur: 1.6 }],
      [{ set: { who: 'todd', scale: 1 } }, { sfx: 'ascend' }, { shake: 0.35 },
       { pose: { who: 'todd', pose: 'windup', ext: 1 } }],
    ] },
  ],
};

window.CUTSCENES['ch1-end'] = {
  stage: 'home-night', camX: 200, zoom: 1.1,
  music: 'dread-night', amb: 'night-room',
  // the house has gone quiet again; the only light left is the moon in the glass
  lights: [{ x: 470, y: 152, color: '#c8d8ff', rim: 0.45, shadow: 'rgba(6,5,14,0.5)' }],
  actors: { todd: { char: 'todd', x: 380, y: GY, facing: 1 } },
  // MOVIE GRAMMAR: the reflection plays over a slow walk through the wreck,
  // the camera drifting with him until he stops at the broken doorway.
  steps: [
    { shot: { size: 'med', on: 'todd', warm: '#2c3a6a', cut: 'fade', sway: 0.15, focus: 0.3 } },
    { wait: 1.0 },
    { cam: { follow: 'todd', lead: 70, lag: 2, zoom: 1.32 } },
    { par: [
      [{ move: { who: 'todd', x: 560, dur: 3.4, gait: 'walk', sfxStep: true } },
       { wait: 0.6 },
       { move: { who: 'todd', x: 668, dur: 2.2, gait: 'walk', sfxStep: true } }],
      [{ wait: 0.7 },
       { say: 'todd', text: "Nobody in this family ever just... asks for a glass of water.", dur: 3.9, expr: 'sad' }],
    ] },
    // he stops in front of the bedroom door and just looks at it
    { wait: 0.5 },
    // pull all the way out and leave him small in the room
    { shot: { size: 'wide', on: 'todd', push: 0.04, cut: 'fade' } },
    { wait: 1.2 },
    { music: 'victory' },
    { sting: 'triumph' },
    { title: 'CHAPTER ONE COMPLETE', sub: 'SUPER TODD UNLOCKED FOR ARENA', dur: 3 },
  ],
};

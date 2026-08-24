// ===== Campaign Chapter 2 — SONYA: Mom's House =====
// Scenes only; the chapter entry and stage defs live in campaign.js.
//
// CINEMATOGRAPHY PASS: story, dialogue and staging are locked — this file's
// scenes carry the presentation layer on top. Yard scenes key off the low
// dusk sun at stage-left (218,156) with long right-leaning shadows; garage
// scenes key off the single bare bulb at (875,142) with shadows falling into
// the boss-black left end. Comedy earns irises and rimshot stings; the horror
// earns handheld, a dutched reveal, and an inverted impact frame on contact.
//
// MOVIE-GRAMMAR PASS: nobody stands still to talk. Walks are tracked, lines
// type over the steps on parallel tracks, and every pre-fight scene ends with
// the energy already rolling into the fight (the ch1-night pattern).
//
// BLOCKING PASS — the "characters look weird" fixes. Five rules now hold
// across every scene in this chapter:
//
//   1. TWO-SHOTS, NOT SOLOS, AND NO AUTHORED CAMERA X ON DIALOGUE.
//      viewW is not a constant: it is SW/scale, so it runs from MIN_VW (640)
//      up past 1000 depending on the window. An absolute `x` composed against
//      one width throws the scene partner off the edge at another, which is
//      how whole exchanges ended up played to an empty lawn. Dialogue shots
//      therefore omit `x` and let the engine centre the subject, and the
//      partner is kept inside the safe radius for the chosen size, measured
//      at the NARROWEST possible frame (640):
//          wide 1.00 -> partner within ~280 units
//          full 1.16 -> ~240        med 1.45 -> ~190       mcu 1.80 -> ~155
//      Every mark below is placed to satisfy that, so the framing only ever
//      gets roomier on a wider screen.
//
//   2. NOBODY WALKS THROUGH ANYBODY. Where a character has to cross their
//      scene partner (Heath's saunter past Sonya, Mom's retreat, the ghast's
//      orbit) they step to an upstage lane (y = GY - 24ish) and the crosser is
//      DECLARED FIRST so the renderer draws them behind. Draw order here is
//      declaration order — that is why the actor lists look reordered.
//
//   3. NO HELD ONE-SHOTS. windup/point/punch map to one-shot clips that
//      freeze on their last frame forever; every one of them is now cleared
//      with a `pose: null` a beat later instead of being left on. Sonya used
//      to hold a punch-tell statue for nine straight seconds in ch2-open.
//
//   4. FEET MATCH TRAVEL. Nobody covers real ground facing the wrong way any
//      more — that reads as moonwalking. Retreats are two or three steps at
//      most; anything longer turns first and goes.
//
//   5. THE RV IS A VEHICLE. It rides at its gameplay scale and every move
//      carries a gait, because the gait clock is what spins its wheels.

(function () {
  const GY = 468;
  const C = (window.CUTSCENES = window.CUTSCENES || {});

  // golden-hour rig shared by the three yard scenes: sun low at stage-left,
  // warm rim on the sun side, long shadows raking right across the lawn
  const DUSK_SUN = { x: 218, y: 156, color: '#ffd9a0', rim: 0.55, shadow: 'rgba(42,28,22,0.34)', flat: 0.34 };
  // the garage's only source: one bare bulb, hard rim, shadows thrown left
  // into the dark end where the boss goes to vanish
  const BULB = { x: 875, y: 142, color: '#ffd9a0', rim: 0.8, shadow: 'rgba(4,4,12,0.6)', flat: 0.3 };

  // --- open: the yard, the car on the lawn, and Heath ---
  // DIRECTION: dusk comedy in motion. Sonya crosses the whole lawn to the
  // car under a tracking camera, both lines typing over her steps; Heath
  // arrives in one long unbroken follow shot WHILE the greeting plays, keeps
  // sauntering through her warning, then strolls right PAST her during the
  // stunned silent beat. The iris winks on the pivot, the whip snaps to her
  // panic, and she is already scrambling when the card cuts to the fight.
  C['ch2-open'] = {
    stage: 'collette-yard', camX: 60, zoom: 1,
    music: 'dusk-comedy', amb: 'crickets',
    lights: [DUSK_SUN],
    // heath is declared FIRST so he renders BEHIND sonya — he takes an
    // upstage lane around her on the pass-by instead of straight through her
    actors: {
      heath: { char: 'heath', boss: true, x: 1020, y: GY, facing: -1, hide: true },
      sonya: { char: 'sonya', x: 260, y: GY, facing: 1 },
    },
    steps: [
      { shot: { size: 'wide', on: 'sonya', warm: '#c98a4a', push: 0.05 } },
      { title: 'CHAPTER TWO', sub: "SONYA  ·  MOM'S HOUSE", dur: 2.6 },
      { wait: 0.7 },
      // one tracked crossing: she walks the yard calling for Mom, and the
      // second line lands with her arm flung at the car on the lawn
      { cam: { follow: 'sonya', lead: 70, lag: 2.4, zoom: 1.3 } },
      { par: [
        [{ move: { who: 'sonya', x: 360, dur: 1.8, gait: 'walk', sfxStep: true } },
         { move: { who: 'sonya', x: 470, dur: 2.6, gait: 'walk', sfxStep: true } },
         { pose: { who: 'sonya', pose: 'point' } }],
        [{ say: 'sonya', text: "Mom? It's Sonya.", dur: 1.8 },
         { wait: 0.4 },
         { say: 'sonya', text: "Your car is on the lawn again.", dur: 2.2 }],
      ] },
      { set: { who: 'sonya', pose: null } },
      // Heath saunters in from the driveway — one unbroken follow shot,
      // the greeting typing over the walk. The walk is still the joke.
      { set: { who: 'heath', hide: false } },
      { cam: { follow: 'heath', lead: 60, lag: 3, zoom: 1.25 } },
      { par: [
        [{ move: { who: 'heath', x: 620, dur: 3.2, gait: 'walk', sfxStep: true } }],
        [{ wait: 1.1 },
         { say: 'heath', text: "Heyyy. Little sister.", dur: 2.1, expr: 'smug' }],
      ] },
      // she squares up and warns him. he does not stop walking. the jabbed
      // finger comes out mid-line and drops again before it can set.
      { shot: { on: 'sonya', expr: 'angry', size: 'med' } },
      { par: [
        [{ say: 'sonya', text: "Heath. Whatever you're about to do — don't.", dur: 2.6 }],
        [{ move: { who: 'heath', x: 590, dur: 2.4, gait: 'walk' } }],
        [{ wait: 0.5 }, { pose: { who: 'sonya', pose: 'point' } },
         { wait: 1.4 }, { set: { who: 'sonya', pose: null } }],
      ] },
      { shot: { on: 'heath', expr: 'determined', size: 'med', push: 0.1 } },
      { say: 'heath', text: "I just ate three gas station burritos.", dur: 1.6 },
      // the silent beat: she does the math WHILE he strolls past her — he
      // steps to the upstage lane to get AROUND her and comes back down on
      // the far side, and her head turns as he clears
      { shot: { on: 'sonya', expr: 'surprised', size: 'med' } },
      { par: [
        // three legs, not two: he is already fully on the back lane BEFORE he
        // reaches her and only steps back down once he is clear. Lifting and
        // crossing in the same move left him barely upstage at the moment the
        // two bodies actually met.
        [{ move: { who: 'heath', x: 508, y: GY - 24, dur: 0.8, gait: 'walk', sfxStep: true } },
         { move: { who: 'heath', x: 424, y: GY - 24, dur: 0.7, gait: 'walk', sfxStep: true } },
         { move: { who: 'heath', x: 395, y: GY, dur: 0.35, gait: 'walk', sfxStep: true } }],
        [{ wait: 1.15 }, { set: { who: 'sonya', facing: -1 } }],
      ] },
      // the pivot. she knows what that means.
      { shot: { size: 'full', on: 'heath', warm: '#c98a4a', cut: 'iris' } },
      { sting: 'comedy' },
      { set: { who: 'heath', facing: 1 } },
      { pose: { who: 'heath', pose: 'windup', ext: 1 } },
      { shake: 0.4 },
      // hold the pivot. Every step in this beat is instantaneous, so without
      // a wait the next cut landed on the same frame — the iris never got to
      // wink and the turn everybody is waiting for was never actually shown.
      { wait: 0.9 },
      // she gives ground, then turns and BOLTS — no long backwards walk;
      // she is already scrambling when the card cuts to the fight
      { shot: { on: 'sonya', expr: 'scared', size: 'med', cut: 'whip', sway: 0.35, push: 0.08 } },
      { par: [
        [{ say: 'sonya', text: "HEATH. NO.", dur: 1.4 }],
        [{ move: { who: 'sonya', x: 522, dur: 0.45, facing: -1, gait: 'walk', pose: null } },
         { move: { who: 'sonya', x: 600, dur: 0.7, facing: 1, gait: 'run', sfxStep: true } }],
        [{ wait: 0.4 }, { move: { who: 'heath', x: 450, dur: 0.6, gait: 'stomp' } }],
      ] },
    ],
  };

  // --- JR arrives in the only way he knows ---
  // DIRECTION: monster movie in one continuous roll. Sonya struts off dusting
  // her hands, the whip goes handheld as the engine hits and she flinches at
  // it, then the RV rolls from offscreen all the way to its mark under a
  // follow cam — dust blooming in its wake, Sonya giving ground, and JR's
  // first line typing OVER the roll. The drama sting punctuates the parked
  // monster; it keeps creeping forward through his rage line, and the lurch
  // on the whip rolls into the fight.
  //
  // The RV is ~230 units long, so a shot framed on its CENTRE always shoves
  // Sonya out of frame. Its coverage is therefore framed on HER, with the
  // van's nose looming in from the right and closing on her shot by shot —
  // which is the better picture anyway.
  C['ch2-jr'] = {
    stage: 'collette-yard', camX: 200, zoom: 1,
    music: 'dusk-comedy', amb: 'crickets',
    lights: [DUSK_SUN],
    actors: {
      sonya: { char: 'sonya', x: 330, y: GY, facing: 1 },
      // A VEHICLE, not a person. It rides at its gameplay size (1.8) so it
      // towers over the sedan on the lawn instead of being dwarfed by it, and
      // every move carries a gait so the WHEEL CLOCK advances — without one
      // the whole van slid across the yard on frozen tyres and never chuffed
      // a single exhaust puff. jrv has no cinematic body, so the gait touches
      // nothing rig-driven; it only rolls the wheels and lights the pipe.
      rv: { char: 'jrv', voice: 'jr', boss: true, x: 1380, y: GY, facing: -1, scale: 1.8 },
    },
    steps: [
      { shot: { size: 'med', on: 'sonya', warm: '#c98a4a', push: 0.05, focus: 0.35 } },
      // she strolls off dusting her hands — one brother down
      { par: [
        [{ say: 'sonya', text: "That's one brother down.", expr: 'smug', dur: 2.2 }],
        [{ move: { who: 'sonya', x: 390, dur: 1.9, gait: 'walk', sfxStep: true } },
         { anim: { who: 'sonya', frames: [{ pose: 'punch', ext: 0.35, dur: 0.2 }, { pose: 'punch', ext: 0.05, dur: 0.2 }] } },
         { set: { who: 'sonya', pose: null } }],
      ] },
      // the engine shakes the frame before anything is on screen — and we
      // stay on her long enough to SEE it hit her
      { shot: { size: 'wide', on: 'sonya', warm: '#c98a4a', cut: 'whip', sway: 0.45, dutch: 0.02 } },
      { sfx: 'heavy' },
      { shake: 0.5 },
      { pose: { who: 'sonya', pose: 'flinch' } },
      { wait: 0.65 },
      { set: { who: 'sonya', pose: null } },
      // the RV rolls CONTINUOUSLY from offscreen to its mark: follow cam,
      // dust trailing the wheels, Sonya giving ground, JR's line over the roll
      { cam: { follow: 'rv', lead: 120, lag: 2.6, zoom: 1.15 } },
      { par: [
        [{ move: { who: 'rv', x: 660, dur: 3.2, gait: 'walk' } }],
        [{ wait: 0.6 }, { fx: 'dust', x: 1300, y: GY, n: 8, dur: 0.7 },
         { wait: 0.7 }, { fx: 'dust', x: 1120, y: GY, n: 8, dur: 0.7 },
         { wait: 0.7 }, { fx: 'dust', x: 940, y: GY, n: 8, dur: 0.7 },
         { wait: 0.9 }, { shake: 0.5 }, { fx: 'dust', x: 800, y: GY, n: 10, dur: 0.9 }],
        [{ wait: 0.5 },
         { say: 'jr', text: "You put Heath in the birdbath.", dur: 2.5, expr: 'angry' }],
        // she gives ground LATE, once the tracking camera has swung back far
        // enough to have her in frame again — the old cue spent her only
        // reaction 300px off the left edge
        [{ wait: 2.2 },
         { move: { who: 'sonya', x: 340, dur: 1.0, facing: 1, gait: 'walk' } }],
      ] },
      { sting: 'drama' },
      // she steps back IN to say it to the windshield — and the windshield is
      // actually in the frame with her now
      { shot: { on: 'sonya', expr: 'smug', size: 'full' } },
      { par: [
        [{ say: 'sonya', text: "He started it.", dur: 1.7 }],
        [{ move: { who: 'sonya', x: 380, dur: 1.0, gait: 'walk' } }],
      ] },
      // the RV creeps forward under his whole rage line, nose crowding into
      // frame from the right while she refuses to move
      { shot: { on: 'sonya', size: 'full', push: 0.08, sway: 0.3, dutch: 0.02 } },
      { par: [
        [{ say: 'jr', text: "Nobody disrespects this family except ME. And maybe Mom.", dur: 3.4 }],
        [{ move: { who: 'rv', x: 580, dur: 4.6, gait: 'walk' } }],
        [{ wait: 1.2 }, { fx: 'dust', x: 700, y: GY, n: 6, dur: 0.6 },
         { wait: 1.6 }, { fx: 'dust', x: 660, y: GY, n: 6, dur: 0.6 }],
      ] },
      { music: 'boss' },
      { shot: { on: 'sonya', size: 'full', warm: '#c98a4a', cut: 'whip', sway: 0.3, dutch: 0.03 } },
      { pose: { who: 'rv', pose: 'windup', ext: 1 } },
      { flash: '#ffdf8e' },
      { sfx: 'heavy' },
      { shake: 0.7 },
      // it LURCHES. she plants. the fight is already rolling. 'strike' is what
      // rocks the van back on its springs and triples the exhaust — leaving it
      // on 'windup' through the lunge suppressed the pipe entirely.
      { move: { who: 'rv', x: 545, dur: 0.35, gait: 'walk', pose: 'strike' } },
      { fx: 'dust', x: 620, y: GY, n: 10, dur: 0.7 },
      { shake: 0.5 },
      { pose: { who: 'sonya', pose: 'windup', ext: 0.6 } },
      // let the plant land before the card cuts to the fight
      { wait: 0.55 },
    ],
  };

  // --- Yvonne and the suitors ---
  // DIRECTION: romance parody in motion. Yvonne promenades the whole lawn
  // under a dreamy follow cam, hand-flip mid-line; she paces a regal little
  // arc through her refusal. The whistle whips wide and the suitors SPRINT in
  // a staggered cascade — the third one eats lawn (tumble, dust, rimshot) and
  // stays down until he peels himself off it. The pack is already surging at
  // Sonya under "Get her, my darlings."
  //
  // Both crowd shots are framed on YVONNE, because she is the middle of the
  // line-up: centring on Sonya put the three suitors 400 units off the right
  // edge, so she counted a pack nobody could see. Sonya's reaction rides on
  // the `say`'s own expr instead of the shot's.
  C['ch2-yvonne'] = {
    stage: 'collette-yard', camX: 200, zoom: 1,
    music: 'dusk-comedy', amb: 'crickets',
    lights: [{ x: 218, y: 156, color: '#ffc4b0', rim: 0.5, shadow: 'rgba(42,28,22,0.34)', flat: 0.34 }],
    actors: {
      sonya: { char: 'sonya', x: 380, y: GY, facing: 1 },
      yvonne: { char: 'yvonne', boss: true, x: 1050, y: GY, facing: -1, hide: true },
      s1: { char: 'suitor', x: 1150, y: GY, facing: -1, hide: true },
      s2: { char: 'suitor', x: 1250, y: GY, facing: -1, hide: true },
      s3: { char: 'suitor', x: 1350, y: GY, facing: -1, hide: true },
    },
    steps: [
      { shot: { size: 'wide', on: 'sonya', warm: '#b86a5a', push: 0.04 } },
      // a beat on Sonya BEFORE the camera runs off to meet Yvonne — the
      // follow used to fire on the same frame as the establishing shot, so
      // the establisher never actually existed
      { wait: 0.9 },
      { set: { who: 'yvonne', hide: false } },
      // the promenade: a slow tracked sashay in two beats, the greeting
      // typing over the walk, a dismissive little hand-flip mid-line
      { cam: { follow: 'yvonne', lead: 60, lag: 2.6, zoom: 1.3 } },
      { par: [
        [{ move: { who: 'yvonne', x: 780, dur: 2.4, gait: 'walk', sfxStep: true } },
         { move: { who: 'yvonne', x: 580, dur: 2.2, gait: 'walk' } }],
        [{ wait: 1.0 },
         { say: 'yvonne', text: "Sonya, sweetie. You look tired.", dur: 2.5, expr: 'smug' }],
        [{ wait: 2.6 },
         { anim: { who: 'yvonne', frames: [{ pose: 'punch', ext: 0.45, dur: 0.35 }, { pose: 'punch', ext: 0.1, dur: 0.35 }] } }],
      ] },
      { set: { who: 'yvonne', pose: null } },
      // one flat word, closing the distance the whole time
      { shot: { on: 'sonya', expr: 'angry', size: 'full' } },
      { par: [
        [{ say: 'sonya', text: "Yvonne.", dur: 1.4 }],
        [{ move: { who: 'sonya', x: 430, dur: 1.1, gait: 'walk' } }],
      ] },
      // she paces a regal little arc while she refuses — she TURNS on the
      // return leg rather than gliding backwards across the lawn
      { shot: { on: 'yvonne', expr: 'determined', size: 'full', push: 0.06, sway: 0.3 } },
      { par: [
        [{ say: 'yvonne', text: "You know I can't let you through. Boys?", dur: 2.6 }],
        [{ move: { who: 'yvonne', x: 520, dur: 1.3, gait: 'walk', facing: -1 } },
         { move: { who: 'yvonne', x: 580, dur: 1.3, gait: 'walk', facing: 1 } },
         { set: { who: 'yvonne', facing: -1 } }],
      ] },
      // she whistles and they ARRIVE — a staggered sprint, one casualty
      { sfx: 'coin' },
      { shot: { size: 'wide', on: 'yvonne', warm: '#b86a5a', cut: 'whip' } },
      { set: { who: 's1', hide: false } },
      { set: { who: 's2', hide: false } },
      { set: { who: 's3', hide: false } },
      { par: [
        [{ move: { who: 's1', x: 700, dur: 1.1, gait: 'run', sfxStep: true } }],
        [{ wait: 0.25 }, { move: { who: 's2', x: 770, dur: 1.15, gait: 'run', sfxStep: true } }],
        // the casualty: he over-runs, catches a foot and tumbles. The spin is
        // a whole turn so he lands upright-ish, and leaving rot NON-ZERO is
        // what selects the land-crumple clip — zeroing it made him "trip"
        // into a neat standing cower, which read as nothing at all.
        [{ wait: 0.5 }, { move: { who: 's3', x: 900, dur: 0.75, gait: 'run', sfxStep: true } },
         { move: { who: 's3', x: 840, dur: 0.55, arc: 22, spin: 6.28, gait: null } },
         { sfx: 'stomp' }, { fx: 'dust', x: 840, y: GY, n: 9, dur: 0.7 },
         { set: { who: 's3', pose: 'hurt' } }],
        [{ wait: 0.6 }, { shake: 0.3 }],
      ] },
      { sting: 'comedy' },
      // she backs off the pack while she counts — and the pack she is
      // counting is inside the frame with her
      { shot: { on: 'yvonne', size: 'wide', sway: 0.25 } },
      { par: [
        [{ say: 'sonya', text: "How many boyfriends do you HAVE?", dur: 2.2, expr: 'surprised' }],
        [{ move: { who: 'sonya', x: 385, dur: 0.9, facing: 1, gait: 'walk' } }],
        [{ wait: 1.3 }, { set: { who: 's3', pose: null } }],
      ] },
      // the arm comes up, the pack surges — into the fight. s1's old mark was
      // 640, which is Yvonne's mark: he finished the scene standing inside her.
      { shot: { on: 'yvonne', expr: 'smug', size: 'wide', push: 0.08, sway: 0.3, cut: 'iris' } },
      { par: [
        [{ say: 'yvonne', text: "Get her, my darlings.", dur: 2.1 }],
        [{ pose: { who: 'yvonne', pose: 'point' } },
         { wait: 0.3 }, { move: { who: 's1', x: 660, dur: 0.9, gait: 'run', sfxStep: true } }],
        [{ wait: 0.5 }, { move: { who: 's2', x: 730, dur: 0.9, gait: 'run' } }],
        [{ wait: 0.7 }, { move: { who: 's3', x: 800, dur: 0.9, gait: 'run' } }],
      ] },
    ],
  };

  // --- the garage: mom, and the thing that comes back out of the dark ---
  // DIRECTION: the horror centerpiece. Calm mom PACES the bulb's light pool
  // through the scolding, finger jabbing on "anymore!"; dread score under it,
  // heartbreak under "But I love him," which she now says straight at her
  // mother in the same frame. Mom's retreat into the dark plays UNDER Sonya's
  // worried line, going UPSTAGE and behind her rather than through her (the
  // bulb hum cut to dead room tone carries the bottom drop). The emergence is
  // a slow follow-cam creep on a crouched sneak gait — one floorboard creak,
  // Sonya giving ground — the reveal hits with 'shock', a 0.06 dutch and the
  // camera coming apart, her claws rising through the whole hoard line. The
  // lunge cuts fast — whip in, inverted impact frame on contact — and the
  // knockback throws Sonya AWAY from the claws instead of through them.
  C['ch2-collette'] = {
    stage: 'collette-garage', camX: 120, zoom: 1,
    music: 'dread-night', amb: 'garage-hum',
    lights: [BULB],
    // mom first (she retreats BEHIND sonya), ghast last (she lunges in FRONT)
    actors: {
      mom: { char: 'collettecalm', voice: 'collette', boss: true, x: 560, y: GY, facing: -1 },
      sonya: { char: 'sonya', x: 380, y: GY, facing: 1 },
      ghast: { char: 'collette', cine: 'colletteghast', voice: 'colletteghast', boss: true, x: 150, y: GY, facing: 1, hide: true },
    },
    steps: [
      { shot: { size: 'wide', on: 'sonya', warm: '#3a2a20', sway: 0.2, push: 0.04 } },
      { title: 'THE GARAGE', sub: 'SHE KNOWS YOU ARE HERE', dur: 2.4 },
      { wait: 0.6 },
      // she paces the light pool, turning on the return leg, and the finger
      // comes out on "anymore!" before dropping again
      { shot: { on: 'mom', expr: 'rage', size: 'full', push: 0.08 } },
      { par: [
        [{ say: 'collette', text: "I don't want you seeing that Catholic boy anymore!", dur: 3.0 }],
        [{ move: { who: 'mom', x: 640, dur: 1.7, gait: 'walk', facing: 1, sfxStep: true } },
         { move: { who: 'mom', x: 570, dur: 1.7, gait: 'walk', facing: -1, sfxStep: true } }],
        [{ wait: 2.6 },
         { pose: { who: 'mom', pose: 'point' } }],
      ] },
      { set: { who: 'mom', pose: null } },
      { sting: 'heartbreak' },
      // she says it stepping TOWARD her mother, who is in the frame for it
      { shot: { on: 'sonya', expr: 'determined', size: 'full', push: 0.08 } },
      { par: [
        [{ say: 'sonya', text: "But I love him.", dur: 1.8 }],
        [{ move: { who: 'sonya', x: 430, dur: 1.1, gait: 'walk', sfxStep: true } }],
      ] },
      // the screech, the recoil
      { shot: { on: 'mom', expr: 'hurt', size: 'full', sway: 0.3 } },
      { sfx: 'screech' },
      { shake: 0.6 },
      { anim: { who: 'mom', frames: [{ pose: 'hurt', ext: 1, dur: 0.35 }] } },
      { wait: 0.7 },
      // the hum dies with the argument: nothing left but the room — and the
      // retreat into the dark plays UNDER Sonya's worried line. She walks an
      // upstage lane past her daughter; on the ground line she used to cross
      // straight through her. Framed on Sonya so the retreat plays ACROSS the
      // frame instead of dragging the camera into the dark with her.
      { amb: 'night-room' },
      { shot: { size: 'wide', on: 'sonya', warm: '#241c30', sway: 0.3, push: 0.05 } },
      { par: [
        // she steps back onto the lane BEFORE she reaches Sonya, then walks
        // the long way out — lifting and crossing in one move had her only
        // nine pixels upstage at the moment the two bodies met
        [{ move: { who: 'mom', x: 486, y: GY - 24, dur: 1.1, gait: 'walk', facing: -1 } },
         { move: { who: 'mom', x: 210, y: GY - 24, dur: 2.5, gait: 'walk', facing: -1 } },
         { set: { who: 'mom', hide: true } }],
        [{ wait: 1.4 },
         { say: 'sonya', text: "Mom, are you okay?", dur: 1.9, expr: 'scared' }],
      ] },
      { wait: 0.9 },
      // hold on the dark. nothing. then it comes out — a slow tracked creep
      // on a crouched sneak gait, one floorboard giving her away
      { shot: { size: 'wide', on: 'sonya', warm: '#241c30', cut: 'fade', sway: 0.45, dutch: 0.03, push: 0.06 } },
      { wait: 1.4 },
      { set: { who: 'ghast', hide: false } },
      { music: 'garage-horror' },
      { cam: { follow: 'ghast', lead: 60, lag: 1.8, zoom: 1.3 } },
      { par: [
        [{ move: { who: 'ghast', x: 300, dur: 4.2, gait: 'sneak' } }],
        [{ wait: 1.6 }, { sfx: 'creak' }, { fx: 'creak', x: 240, y: GY, dur: 1.1 }],
        [{ wait: 2.6 }, { set: { who: 'sonya', facing: -1 } },
         { wait: 0.6 }, { move: { who: 'sonya', x: 470, dur: 1.0, facing: -1, gait: 'walk' } }],
      ] },
      { sting: 'shock' },
      { shot: { on: 'ghast', expr: 'rage', size: 'full', push: 0.12, warm: '#2c1440', sway: 0.7, dutch: 0.06 } },
      { sfx: 'screech' },
      { shake: 0.8 },
      // the claws rise through the whole line
      { par: [
        [{ say: 'colletteghast', text: "Hoard all of this stuff with me in my garage!!!", dur: 2.6 }],
        [{ anim: { who: 'ghast', frames: [{ pose: 'windup', ext: 0.35, dur: 1.8 }, { pose: 'windup', ext: 0.55, dur: 2.0 }] } }],
      ] },
      // the lunge: claws first. Wide shot so the knockback LANDS in frame —
      // framing 'full' on sonya cropped the impact and the stars out entirely.
      // The ghast comes from her LEFT, so the hit throws her RIGHT; the old
      // knockback fired her leftward straight through the thing that hit her,
      // off a lunge that had already stopped 30px inside her.
      { shot: { size: 'wide', on: 'sonya', warm: '#241c30', cut: 'whip', sway: 0.5, dutch: 0.04 } },
      { anim: { who: 'ghast', frames: [{ pose: 'windup', ext: 1, dur: 0.3 }] } },
      { move: { who: 'ghast', x: 380, dur: 0.24, gait: null, pose: 'strike' } },
      { impact: 0.12 },
      { flash: '#ffffff' },
      { sfx: 'heavy' },
      { shake: 1 },
      // spin is what buys the airborne 'thrown' clip on the way out and the
      // land-crumple heap on the way down — without it she just slid across
      // the floor in a standing cower. A full turn lands her the right way up.
      { move: { who: 'sonya', x: 580, y: GY, dur: 0.45, arc: 55, spin: 6.28, pose: 'hurt', facing: -1, gait: null } },
      { fx: 'stars', x: 580, y: GY - 50, dur: 0.9 },
      { set: { who: 'ghast', pose: null } },
      { wait: 0.5 },
      // she gets up already walking back in — into the fight
      { shot: { on: 'sonya', expr: 'determined', size: 'full', push: 0.08, sway: 0.25 } },
      { set: { who: 'sonya', pose: null } },
      { par: [
        [{ say: 'sonya', text: "Okay, Mom. Book club's over.", dur: 2.4 }],
        [{ move: { who: 'sonya', x: 500, dur: 0.9, facing: -1, gait: 'walk', sfxStep: true } },
         { pose: { who: 'sonya', pose: 'windup', ext: 0.6 } }],
        [{ wait: 0.8 }, { set: { who: 'ghast', pose: 'windup', ext: 0.5 } }],
      ] },
    ],
  };

  // --- after the fight: the confession, and the bats ---
  // DIRECTION: dead-air comedy in the wreckage — but the ghast CIRCLES.
  // She picks herself up and prowls a full orbit around Sonya through the
  // confession, going UPSTAGE behind her rather than through her, Sonya's
  // head tracking her; she is still stalking back down to her mark on
  // "WHAT.", then stops DEAD for the pillow-knife line. The stillness IS the
  // joke, so that shot now holds BOTH of them — playing it on Sonya alone
  // left nine seconds of one woman standing in a black room while the punch
  // line's only reaction shot sat off-camera. Then the transformation snaps
  // ('shock', flash, impact), the hum dies, and the ungraded wide plays the
  // room as just a room while Sonya wanders the wreckage; 'victory' carries
  // the title card.
  C['ch2-end'] = {
    stage: 'collette-garage', camX: 160, zoom: 1,
    music: 'dread-night', amb: 'garage-hum',
    lights: [{ x: 875, y: 142, color: '#ffd9a0', rim: 0.75, shadow: 'rgba(4,4,12,0.55)', flat: 0.3 }],
    // the ghast is declared FIRST so her prowl passes BEHIND sonya
    actors: {
      ghast: { char: 'collette', cine: 'colletteghast', voice: 'colletteghast', boss: true, x: 560, y: GY, facing: -1, pose: 'hurt' },
      sonya: { char: 'sonya', x: 380, y: GY, facing: 1 },
    },
    steps: [
      { shot: { size: 'full', on: 'sonya', warm: '#241c30', push: 0.05, focus: 0.35 } },
      { wait: 0.6 },
      // she picks herself up out of the wreckage
      { set: { who: 'ghast', pose: null } },
      { fx: 'dust', x: 560, y: GY, n: 6, dur: 0.6 },
      // the confession — the ghast prowls a slow orbit around Sonya on the
      // upstage lane while both lines play, and Sonya's head tracks her round
      { shot: { on: 'sonya', expr: 'neutral', size: 'full', push: 0.05 } },
      { par: [
        [{ say: 'sonya', text: "Mom. Those teenagers siphoning gas out of your car?", dur: 2.8 },
         { say: 'sonya', text: "I've been paying them.", dur: 2.1 }],
        // onto the lane first, THEN across — she is fully upstage before she
        // ever reaches Sonya, both on the way out and on the way back
        [{ move: { who: 'ghast', x: 462, y: GY - 26, dur: 0.9, gait: 'walk' } },
         { move: { who: 'ghast', x: 280, y: GY - 26, dur: 2.1, gait: 'walk' } },
         { set: { who: 'ghast', facing: 1 } },
         { wait: 0.4 },
         { move: { who: 'ghast', x: 500, y: GY - 26, dur: 2.6, gait: 'walk' } }],
        // her head turns on each crossing, not on a guess
        [{ wait: 1.9 }, { set: { who: 'sonya', facing: -1 } },
         { wait: 2.75 }, { set: { who: 'sonya', facing: 1 } }],
      ] },
      // still stalking back down to her mark on the word itself
      { shot: { on: 'ghast', expr: 'surprised', size: 'full', cut: 'whip' } },
      { par: [
        [{ say: 'colletteghast', text: "WHAT.", dur: 1.4 }],
        [{ move: { who: 'ghast', x: 560, y: GY, dur: 1.3, gait: 'walk' } }],
      ] },
      // and then she stops DEAD. nobody moves for the diagnosis — a two-shot,
      // because a frozen ghast you cannot see is not a joke, it is dead air.
      { shot: { on: 'sonya', expr: 'smug', size: 'full', push: 0.07 } },
      { say: 'sonya', text: "The only way to stop them is to park in the grass and sleep with a kitchen knife under your pillow.", dur: 1.9 },
      { sting: 'comedy' },
      { wait: 0.4 },
      // she takes the news poorly
      { shot: { size: 'full', on: 'ghast', warm: '#40182c', sway: 0.4, dutch: 0.03 } },
      { anim: { who: 'ghast', frames: [{ pose: 'windup', ext: 0.5, dur: 0.4 }, { pose: 'windup', ext: 1, dur: 0.4 }] } },
      { sfx: 'screech' },
      { shake: 0.8 },
      { sting: 'shock' },
      { flash: '#ffffff' },
      { impact: 0.1 },
      { sfx: 'die' },
      // she must vanish INSIDE the flash — hiding after the bats' hold left
      // her standing in plain view while her own bats flew away
      { set: { who: 'ghast', hide: true } },
      { fx: 'bats', x: 560, y: GY - 60, n: 16, dur: 2.8, hold: 1.6 },
      { shake: 0.6 },
      // and then the room is just a room again
      { amb: 'night-room' },
      { wait: 1.4 },
      // she wanders the wreckage toward the spot where Mom stood
      { shot: { size: 'wide', on: 'sonya', cut: 'fade', push: 0.04 } },
      { par: [
        [{ say: 'sonya', text: "...Thanksgiving is going to be so weird.", dur: 2.6 }],
        [{ wait: 0.5 }, { move: { who: 'sonya', x: 545, dur: 2.6, gait: 'walk', sfxStep: true } }],
      ] },
      { sting: 'comedy' },
      { music: 'victory' },
      { title: 'CHAPTER TWO COMPLETE', sub: 'SONYA UNLOCKED FOR ARENA', dur: 3 },
    ],
  };
})();

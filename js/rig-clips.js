// ===== rig-clips.js — the cutscene performance library =====
//
// Every clip here is authored against the Rig skeleton (see rig.js):
//   angles in radians, 0 = limb hanging straight down / spine straight up,
//   positive rotates toward +x (the facing direction). Knees only bend
//   backward (shin <= ~0), elbows only bend forward (foreArm >= ~0).
//   root offsets: dx positive = forward (scene code multiplies by facing),
//   dy positive = DOWN (canvas y). Standing pelvis sits ~43 units above the
//   ground, so a crouch is dy +5..8 and a floor crumple is dy +22..24.
//
// Loops keep first key == last key on every track so the wrap is invisible.
// Locomotion clips run dur 1 and rely on the engine driving phase from
// distance travelled, so stride timing is authored in cycle fractions.
//
// All helpers below run ONCE at registration — after load the clips are
// plain sorted data and the engine samples them allocation-free.
//
(() => {
  'use strict';

  // ---- build-time helpers ----
  const EASE = {
    lin: u => u,
    io: u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
    out: u => 1 - (1 - u) * (1 - u),
    in: u => u * u,
  };

  function sampleAt(keys, t) { // mirror of the engine's track sampler
    if (t <= keys[0][0]) return keys[0][1];
    const last = keys[keys.length - 1];
    if (t >= last[0]) return last[1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        const u = (t - a[0]) / (b[0] - a[0] || 1e-6);
        return a[1] + (b[1] - a[1]) * (EASE[b[2] || 'io'] || EASE.io)(u);
      }
    }
    return last[1];
  }

  // Opposite-limb track for symmetric gaits: identical motion half a cycle
  // out of phase, resampled densely so the eased shape survives the shift.
  function half(keys, dur) {
    const N = 16, h = dur / 2, out = [];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * dur;
      out.push([t, sampleAt(keys, (t + h) % dur), 'lin']);
    }
    out[N][1] = out[0][1];
    return out;
  }

  // Shiver: fast alternating micro-keys around a base value (n must be even
  // so the loop seam matches).
  function trem(v, amp, dur, n) {
    const out = [];
    for (let i = 0; i <= n; i++) out.push([(i / n) * dur, v + (i % 2 ? amp : -amp), 'io']);
    return out;
  }

  // Shiver riding a slow arc, so a trembling hold still DRIFTS. A pure trem()
  // around a constant reads as a frozen statue with jitter on it; sampling a
  // real track underneath gives the pose somewhere to go over the loop.
  function tremArc(keys, amp, dur, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * dur;
      out.push([t, sampleAt(keys, t) + (i % 2 ? amp : -amp), 'io']);
    }
    out[n][1] = out[0][1];
    return out;
  }

  const reg = window.Rig.registerClip;

  // =====================================================================
  // LOCOMOTION (loop, dur 1 — engine drives phase from distance)
  // =====================================================================

  // ---- walk: relaxed, arms counter-swinging, slight lean into direction ----
  const WALK_THIGH = [[0, .5], [.35, -.15], [.55, -.5], [.8, .4], [.93, .56, 'out'], [1, .5]];
  const WALK_SHIN = [[0, -.12], [.15, -.3], [.4, -.18], [.6, -.55], [.75, -1.05], [.92, -.25, 'out'], [1, -.12]];
  const WALK_FOOT = [[0, 1.37], [.15, 1.61], [.4, 1.94], [.6, 2.08], [.75, 1.87], [.92, 1.45], [1, 1.37]];
  const WALK_UARM = [[0, -.45], [.5, .65], [1, -.45]];
  // the extra bend at the pass keeps the swinging hand off the hip — at the
  // neutral crossing a straight forearm put the fist inside the pelvis
  const WALK_FARM = [[0, .2], [.18, .44], [.5, .55], [.82, .44], [1, .2]];
  reg('walk', {
    dur: 1, loop: true,
    tracks: {
      spine: [[0, .13], [.25, .09], [.5, .13], [.75, .09], [1, .13]],
      neck: [[0, .03]],
      head: [[0, -.14]],
      thighF: WALK_THIGH, shinF: WALK_SHIN, footF: WALK_FOOT,
      thighB: half(WALK_THIGH, 1), shinB: half(WALK_SHIN, 1), footB: half(WALK_FOOT, 1),
      upperArmF: WALK_UARM, foreArmF: WALK_FARM,
      upperArmB: half(WALK_UARM, 1), foreArmB: half(WALK_FARM, 1),
    },
    root: [[0, 0, 4], [.25, 0, .6], [.5, 0, 4], [.75, 0, .6], [1, 0, 4]],
  });

  // ---- sneak: crouched glide, high careful steps, arms tucked, head scanning ----
  // The old cycle folded both knees so hard that the ankle only travelled ~15
  // units over a whole stride — the feet skated instead of stepping and the
  // silhouette barely changed, which read as a frozen squat sliding along.
  // This one walks a real cycle: toe-first contact, the stance knee holding a
  // bend through the pass (THAT bend is the crouch — the engine plants the
  // feet, so a low root offset can't buy one), a high tucked-heel swing, and a
  // careful reach forward. Ankle travel is now ~41 units.
  const SNEAK_THIGH = [[0, .8], [.3, .3], [.52, -.45], [.72, 1.0], [.88, .95], [1, .8]];
  const SNEAK_SHIN = [[0, -.8], [.3, -.95], [.52, -.42], [.72, -1.85], [.88, -1.15], [1, -.8]];
  const SNEAK_FOOT = [[0, 1.1], [.3, 2.2], [.52, 1.72], [.72, 2.05], [.88, 1.55], [1, 1.1]];
  const SNEAK_UARM = [[0, .2], [.5, .72], [1, .2]];
  const SNEAK_FARM = [[0, 1.45], [.5, 1.2], [1, 1.45]];
  reg('sneak', {
    dur: 1, loop: true,
    tracks: {
      spine: [[0, .52], [.5, .46], [1, .52]],
      neck: [[0, -.12]],
      head: [[0, -.45], [.3, -.28], [.6, -.52], [1, -.45]],
      thighF: SNEAK_THIGH, shinF: SNEAK_SHIN, footF: SNEAK_FOOT,
      thighB: half(SNEAK_THIGH, 1), shinB: half(SNEAK_SHIN, 1), footB: half(SNEAK_FOOT, 1),
      upperArmF: SNEAK_UARM, foreArmF: SNEAK_FARM,
      upperArmB: half(SNEAK_UARM, 1), foreArmB: half(SNEAK_FARM, 1),
    },
    root: [[0, 0, 6.5], [.28, 0, 6.9], [.5, 0, 6.5], [.78, 0, 6.9], [1, 0, 6.5]],
  });

  // ---- stomp: heavy menace — big lift, hard slam, fists low, hunched glower ----
  // 'out' on the wrap key, not 'in': the seam segment must ARRIVE at zero
  // velocity to meet t=0's zero-velocity departure, or the loop hitches once
  // per stride.
  const STOMP_THIGH = [[0, .55], [.3, -.1], [.5, -.35], [.68, .55], [.9, .88], [1, .55, 'out']];
  const STOMP_SHIN = [[0, -.25], [.3, -.15], [.5, -.45], [.68, -1.2], [.9, -.85], [1, -.25, 'out']];
  const STOMP_FOOT = [[0, 1.27], [.3, 1.8], [.5, 2.1], [.9, 1.0], [1, 1.27, 'out']];
  const STOMP_UARM = [[0, .2], [.25, 0], [.5, .32], [.75, .1], [1, .2]];
  const STOMP_FARM = [[0, .75], [.25, .85], [.5, .7], [.75, .85], [1, .75]];
  reg('stomp', {
    dur: 1, loop: true,
    tracks: {
      spine: [[0, .32], [.08, .38, 'out'], [.3, .28], [.5, .32], [.58, .38, 'out'], [.8, .28], [1, .32]],
      neck: [[0, .08]],
      head: [[0, -.22]],
      thighF: STOMP_THIGH, shinF: STOMP_SHIN, footF: STOMP_FOOT,
      thighB: half(STOMP_THIGH, 1), shinB: half(STOMP_SHIN, 1), footB: half(STOMP_FOOT, 1),
      upperArmF: STOMP_UARM, foreArmF: STOMP_FARM,
      upperArmB: half(STOMP_UARM, 1), foreArmB: half(STOMP_FARM, 1),
    },
    root: [[0, 0, 4.2], [.25, 0, .5], [.45, 0, -1.2], [.5, 0, 4.2], [.75, 0, .5], [.95, 0, -1.2], [1, 0, 4.2]],
  });

  // ---- run: urgent lean, long stride, arms pumping ----
  const RUN_THIGH = [[0, .62], [.3, -.3], [.5, -.72], [.75, .5], [.9, .85, 'out'], [1, .62]];
  const RUN_SHIN = [[0, -.25], [.2, -.45], [.5, -.9], [.68, -1.7], [.85, -.7], [1, -.25, 'out']];
  const RUN_FOOT = [[0, 1.25], [.25, 1.95], [.5, 2.3], [.7, 2.0], [.9, 1.35], [1, 1.25]];
  const RUN_UARM = [[0, -.6], [.5, .9], [1, -.6]];
  const RUN_FARM = [[0, 1.15], [.5, 1.35], [1, 1.15]];
  reg('run', {
    dur: 1, loop: true,
    tracks: {
      spine: [[0, .32], [.25, .27], [.5, .32], [.75, .27], [1, .32]],
      neck: [[0, -.02]],
      head: [[0, -.2]],
      thighF: RUN_THIGH, shinF: RUN_SHIN, footF: RUN_FOOT,
      thighB: half(RUN_THIGH, 1), shinB: half(RUN_SHIN, 1), footB: half(RUN_FOOT, 1),
      upperArmF: RUN_UARM, foreArmF: RUN_FARM,
      upperArmB: half(RUN_UARM, 1), foreArmB: half(RUN_FARM, 1),
    },
    root: [[0, 0, 5.2], [.2, 0, .5], [.35, 0, -3], [.5, 0, 5.2], [.7, 0, .5], [.85, 0, -3], [1, 0, 5.2]],
  });

  // =====================================================================
  // IDLES (loop, dur 2.5–4)
  // =====================================================================

  // ---- idle: subtle weight shifts over the engine's breathing ----
  reg('idle', {
    dur: 3.5, loop: true,
    tracks: {
      spine: [[0, .06], [.9, .09], [1.8, .05], [2.6, .08], [3.5, .06]],
      neck: [[0, .04], [1.2, .01], [2.4, .06], [3.5, .04]],
      head: [[0, -.06], [.8, -.02], [1.6, -.1], [2.8, -.04], [3.5, -.06]],
      thighF: [[0, .12], [1.7, .06], [3.5, .12]],
      thighB: [[0, -.1], [1.7, -.04], [3.5, -.1]],
      shinF: [[0, -.06], [1.7, -.02], [3.5, -.06]],
      upperArmF: [[0, .34], [1.1, .28], [2.3, .4], [3.5, .34]],
      foreArmF: [[0, .42], [1.5, .5], [3.5, .42]],
      upperArmB: [[0, -.3], [1.4, -.24], [3.5, -.3]],
      foreArmB: [[0, .34], [1.8, .42], [3.5, .34]],
    },
    root: [[0, 0, 0], [.9, .7, .2], [1.8, -.5, 0], [2.7, .4, .2], [3.5, 0, 0]],
  });

  // ---- idle-tense: fists tightening, head lowered, micro-rocks ----
  reg('idle-tense', {
    dur: 2.8, loop: true,
    tracks: {
      spine: [[0, .14], [.7, .18], [1.4, .12], [2.1, .17], [2.8, .14]],
      neck: [[0, .1]],
      head: [[0, .14], [1.4, .2], [2.8, .14]],
      // the legs trade extension against the root rock, so the micro-rock
      // reads as weight moving between the feet instead of the whole body
      // sliding sideways over two pinned legs
      thighF: [[0, .16], [.5, .22], [1.0, .12], [1.6, .21], [2.2, .13], [2.8, .16]],
      shinF: [[0, -.12], [.5, -.19], [1.0, -.08], [1.6, -.18], [2.2, -.09], [2.8, -.12]],
      thighB: [[0, -.14], [.5, -.09], [1.0, -.19], [1.6, -.1], [2.2, -.18], [2.8, -.14]],
      shinB: [[0, -.08], [.5, -.04], [1.0, -.14], [1.6, -.05], [2.2, -.13], [2.8, -.08]],
      upperArmF: [[0, .2], [1.4, .28], [2.8, .2]],
      foreArmF: [[0, .55], [.35, .95, 'out'], [.55, .62], [1.15, .92, 'out'], [1.4, .65], [2.0, .95, 'out'], [2.3, .6], [2.8, .55]],
      upperArmB: [[0, -.45], [1.4, -.36], [2.8, -.45]],
      foreArmB: [[0, .5], [.6, .85, 'out'], [.85, .55], [1.5, .88, 'out'], [1.75, .55], [2.4, .82, 'out'], [2.8, .5]],
    },
    root: [[0, 0, .3], [.5, -.8, .5], [1.0, .5, .2], [1.6, -.6, .5], [2.2, .6, .3], [2.8, 0, .3]],
  });

  // ---- cower: braced half-crouch, hands warding the blow off IN FRONT of the
  //      face, ducking and re-bracing under the tremble ----
  // The old pose laid both forearms flat ACROSS the eyes (wrist ~6u from the
  // head centre) and every track was a trem() around a constant, so the shot
  // was a face-blocking statue with jitter on it. Now the guard is thrown out
  // in front — wrist ~22u forward of the shoulder, ~19u clear of the head, so
  // the face still reads and the actor can still deliver a line — and each
  // track rides a slow duck-and-brace arc underneath the shiver.
  const COWER_SPINE = [[0, .28], [.55, .53], [1.15, .3], [1.75, .55], [2.5, .28]];
  const COWER_HEAD = [[0, .02], [.55, .16], [1.15, -.02], [1.75, .17], [2.5, .02]];
  const COWER_UAF = [[0, .82], [.55, 1.0], [1.15, .78], [1.75, 1.02], [2.5, .82]];
  const COWER_FAF = [[0, 1.22], [.55, 1.02], [1.15, 1.26], [1.75, 1.0], [2.5, 1.22]];
  const COWER_UAB = [[0, .7], [.55, .9], [1.15, .66], [1.75, .92], [2.5, .7]];
  const COWER_FAB = [[0, 1.38], [.55, 1.16], [1.15, 1.42], [1.75, 1.14], [2.5, 1.38]];
  reg('cower', {
    dur: 2.5, loop: true,
    tracks: {
      spine: tremArc(COWER_SPINE, .022, 2.5, 12),
      neck: [[0, .18]],
      head: tremArc(COWER_HEAD, .03, 2.5, 12),
      thighF: [[0, .44], [.55, .66], [1.15, .46], [1.75, .67], [2.5, .44]],
      shinF: [[0, -.9], [.55, -1.26], [1.15, -.93], [1.75, -1.27], [2.5, -.9]],
      footF: [[0, 1.96], [.55, 2.1], [1.15, 1.97], [1.75, 2.11], [2.5, 1.96]],
      thighB: [[0, .34], [.55, .54], [1.15, .35], [1.75, .55], [2.5, .34]],
      shinB: [[0, -.82], [.55, -1.16], [1.15, -.84], [1.75, -1.17], [2.5, -.82]],
      footB: [[0, 1.98], [.55, 2.12], [1.15, 1.99], [1.75, 2.13], [2.5, 1.98]],
      upperArmF: tremArc(COWER_UAF, .05, 2.5, 12),
      foreArmF: tremArc(COWER_FAF, .06, 2.5, 12),
      upperArmB: tremArc(COWER_UAB, .05, 2.5, 12),
      foreArmB: tremArc(COWER_FAB, .06, 2.5, 12),
    },
    root: [[0, -.5, 0], [.4, .3, 0], [.8, -.4, 0], [1.3, .4, 0], [1.7, -.5, 0], [2.1, .3, 0], [2.5, -.5, 0]],
  });

  // =====================================================================
  // ONE-SHOTS
  // =====================================================================

  // ---- reach: one-arm reach forward with anticipation dip ----
  reg('reach', {
    dur: .95, loop: false,
    tracks: {
      spine: [[0, .06], [.22, .18], [.55, .28, 'out'], [.95, .24]],
      neck: [[0, .04], [.55, -.05], [.95, -.03]],
      head: [[0, -.06], [.2, .02], [.55, -.18, 'out'], [.95, -.15]],
      // the settle is a real settle: the arm overshoots the target, drifts
      // back, then creeps the last inch — not a hold on the peak frame
      upperArmF: [[0, .3], [.2, .05], [.55, 1.42, 'out'], [.72, 1.32], [.95, 1.36]],
      foreArmF: [[0, .45], [.2, .55], [.55, .1, 'out'], [.72, .19], [.95, .14]],
      upperArmB: [[0, -.3], [.55, -.55], [.95, -.48]],
      thighF: [[0, .12], [.55, .3], [.95, .28]],
      thighB: [[0, -.1], [.55, -.35], [.95, -.32]],
      shinB: [[0, -.04], [.55, -.25], [.95, -.22]],
      footB: [[0, 1.5], [.55, 1.9], [.95, 1.85]],
    },
    root: [[0, 0, 0], [.2, -.8, 1.2], [.55, 2.8, 1.6], [.72, 2.4, 1.5], [.95, 2.6, 1.4]],
  });

  // ---- grab-lift: two-hand seize then hoist (root rises at the lift) ----
  // The last 0.5s used to be two identical keys — a 29% dead hold at the top
  // of the hoist. Now the load sags on the lifter and gets re-set, so the
  // clip ends on an action instead of a statue.
  reg('grab-lift', {
    dur: 1.7, loop: false,
    tracks: {
      spine: [[0, .06], [.18, .22], [.45, .34, 'out'], [.7, .3], [1.15, -.1], [1.4, -.02], [1.7, -.09]],
      neck: [[0, .04], [.45, .1], [1.2, -.08], [1.42, -.03], [1.7, -.07]],
      head: [[0, -.06], [.45, .15], [1.2, -.3], [1.42, -.22], [1.7, -.29]],
      upperArmF: [[0, .34], [.15, .1], [.45, 1.25, 'out'], [.7, 1.2], [1.2, 1.98], [1.42, 1.84], [1.7, 1.94]],
      foreArmF: [[0, .42], [.45, .25, 'out'], [.7, .3], [1.2, .14], [1.42, .24], [1.7, .16]],
      upperArmB: [[0, -.3], [.15, -.45], [.45, 1.05, 'out'], [.7, 1.0], [1.2, 1.78], [1.42, 1.64], [1.7, 1.74]],
      foreArmB: [[0, .34], [.45, .3], [.7, .35], [1.2, .19], [1.42, .29], [1.7, .21]],
      thighF: [[0, .12], [.45, .5], [1.2, .1], [1.42, .19], [1.7, .13]],
      shinF: [[0, -.06], [.45, -.8], [1.2, -.08], [1.42, -.2], [1.7, -.09]],
      thighB: [[0, -.1], [.45, .15], [1.2, -.08], [1.42, .02], [1.7, -.07]],
      shinB: [[0, -.04], [.45, -.6], [1.2, -.03], [1.42, -.14], [1.7, -.05]],
      footF: [[0, 1.48], [.45, 1.9], [1.2, 1.5], [1.42, 1.6], [1.7, 1.5]],
    },
    root: [[0, 0, 0], [.45, 1.5, 4.5], [.7, 1.8, 4.2], [1.2, .5, -1.2], [1.42, .7, .4], [1.7, .55, -.9]],
  });

  // ---- struggle: suspended victim — legs kick, hands claw at the fist that
  //      is holding them up ----
  // The old arm angles (upperArm ~2.2, foreArm ~2.4 => ~4.6 rad total) folded
  // both forearms back over the victim's OWN skull: the wrists landed 0.2u
  // from the head centre and the front arm — which draws on top of the head —
  // covered the face in every single frame of the loop. Whoever is being
  // choked is usually the one with the line, so that was the worst pose in
  // the library. The claw now reaches UP and FORWARD at the captor's wrist
  // (hands ~21-25u forward of the shoulder, ~20u clear of the head).
  reg('struggle', {
    dur: .85, loop: true,
    tracks: {
      // arched back, chin up toward the hand at the throat, face to camera
      spine: [[0, -.18], [.3, -.29], [.6, -.11], [.85, -.18]],
      neck: [[0, -.1]],
      head: [[0, -.2], [.3, -.34], [.6, -.15], [.85, -.2]],
      // the two legs kick on DIFFERENT rhythms (.24/.55 vs .3/.62) — a clean
      // half-cycle antiphase read as a tidy jog in mid-air
      thighF: [[0, .72], [.24, .1], [.5, .42], [.85, .72]],
      shinF: [[0, -.3, 'out'], [.24, -1.45], [.55, -.5], [.85, -.3]],
      footF: [[0, .55], [.24, 1.7], [.55, .8], [.85, .55]],
      thighB: [[0, -.2], [.3, .58], [.62, -.35], [.85, -.2]],
      shinB: [[0, -1.0], [.3, -.42], [.62, -1.32], [.85, -1.0]],
      footB: [[0, 1.5], [.3, .8], [.62, 1.62], [.85, 1.5]],
      upperArmF: [[0, 1.75], [.22, 1.95], [.5, 1.62], [.85, 1.75]],
      foreArmF: [[0, .55], [.22, .35], [.5, .78], [.85, .55]],
      upperArmB: [[0, 1.92], [.3, 1.72], [.6, 2.02], [.85, 1.92]],
      foreArmB: [[0, .72], [.3, .95], [.6, .6], [.85, .72]],
    },
    root: [[0, 0, .5], [.28, .6, -.4], [.55, -.5, .4], [.85, 0, .5]],
  });

  // ---- throw: big wind back, violent release, follow-through past the body ----
  reg('throw', {
    dur: 1.15, loop: false,
    tracks: {
      spine: [[0, .06], [.4, -.28], [.58, .38, 'in'], [.8, .5, 'out'], [1.15, .4]],
      neck: [[0, .04], [.4, .12], [.8, -.05], [1.15, -.02]],
      head: [[0, -.06], [.4, .1], [.58, -.2, 'in'], [1.15, -.12]],
      // the .2 key straightens the forearm as the arm swings back, so the
      // fist arcs OUTSIDE the hip instead of scraping through it
      upperArmF: [[0, .34], [.2, -.35], [.4, -1.05], [.58, 1.7, 'in'], [.8, 2.0, 'out'], [1.15, 1.6]],
      foreArmF: [[0, .42], [.2, .15], [.4, .5], [.58, .1, 'in'], [.8, .2, 'out'], [1.15, .35]],
      upperArmB: [[0, -.3], [.2, -.6], [.4, -1.25], [.58, 1.5, 'in'], [.8, 1.75, 'out'], [1.15, 1.35]],
      foreArmB: [[0, .34], [.2, .2], [.4, .6], [.58, .15, 'in'], [.8, .25, 'out'], [1.15, .35]],
      thighF: [[0, .12], [.4, .35], [.58, .3, 'in'], [1.15, .3]],
      shinF: [[0, -.06], [.4, -.45], [.58, -.3, 'in'], [1.15, -.35]],
      thighB: [[0, -.1], [.4, -.5], [.58, -.65, 'in'], [1.15, -.55]],
      footB: [[0, 1.5], [.4, 1.3], [.58, 2.2, 'in'], [1.15, 2.1]],
    },
    root: [[0, 0, 0], [.4, -3.2, 1.5], [.58, 3.5, 1.8], [.8, 4.2, 2.2], [1.15, 3.8, 2]],
  });

  // ---- thrown: airborne flail, spine arched, limbs cycling (fast loop) ----
  // The legs used to be an exact half-cycle apart, which read as a tidy jog in
  // mid-air. Offsetting their peaks (.18/.3) and giving them different
  // amplitudes turns the cycle into a helpless windmill. The feet now get real
  // tracks too — footB was a constant .9 against a shin at -.9, which cocked
  // the toe up BEHIND the ankle at the top of every loop.
  reg('thrown', {
    dur: .5, loop: true,
    tracks: {
      spine: [[0, -.45], [.22, -.26], [.5, -.45]],
      neck: [[0, -.15]],
      head: [[0, -.4], [.25, -.55], [.5, -.4]],
      upperArmF: [[0, 2.4], [.25, 1.2], [.5, 2.4]],
      foreArmF: [[0, .5], [.25, 1.1], [.5, .5]],
      upperArmB: [[0, 1.0], [.28, 2.25], [.5, 1.0]],
      foreArmB: [[0, 1.2], [.28, .4], [.5, 1.2]],
      thighF: [[0, .95], [.18, -.15], [.5, .95]],
      shinF: [[0, -.35], [.18, -1.15], [.5, -.35]],
      footF: [[0, .95], [.18, 1.6], [.5, .95]],
      thighB: [[0, -.45], [.3, .62], [.5, -.45]],
      shinB: [[0, -1.05], [.3, -.25], [.5, -1.05]],
      footB: [[0, 1.4], [.3, 1.0], [.5, 1.4]],
    },
  });

  // ---- land-crumple: impact fold — knees buckle, knees hit, torso folds
  //      over them, arms go slack, settle to a still heap ----
  // The head used to fold to a world angle of ~1.53 rad — the face pointing
  // straight down at the floor — and then the last 0.7s (half the clip) was
  // two identical keys, so a downed actor was a face-hidden statue for the
  // whole back half of the beat. The chin now stops around .95 rad so the
  // face still reads to camera, and the heap sags and re-settles.
  reg('land-crumple', {
    dur: 1.4, loop: false,
    tracks: {
      spine: [[0, -.15], [.14, .3, 'in'], [.32, .5], [.7, .66, 'out'], [.95, .55], [1.18, .61], [1.4, .58]],
      neck: [[0, -.1], [.32, .1], [.7, .18], [1.0, .13], [1.4, .16]],
      head: [[0, -.35], [.14, -.1], [.32, .1], [.7, .27, 'out'], [1.0, .17], [1.4, .21]],
      upperArmF: [[0, 1.7], [.14, .9, 'in'], [.32, .55], [.7, .35], [1.0, .42], [1.4, .36]],
      foreArmF: [[0, .6], [.14, .25], [.32, .12], [.7, .1], [1.0, .17], [1.4, .11]],
      upperArmB: [[0, .9], [.14, .5], [.32, .3], [.7, .2], [1.0, .27], [1.4, .21]],
      foreArmB: [[0, .9], [.14, .3], [.32, .12], [.7, .1], [1.0, .16], [1.4, .11]],
      thighF: [[0, .35], [.14, .8, 'in'], [.32, .61], [.5, .61], [1.0, .64], [1.4, .61]],
      shinF: [[0, -.6], [.14, -1.5, 'in'], [.32, -1.9], [.5, -2.18], [1.0, -2.2], [1.4, -2.18]],
      footF: [[0, 1.2], [.32, .6], [.5, .05], [1.4, .05]],
      thighB: [[0, -.15], [.14, .35], [.32, .5], [.5, .55], [1.0, .58], [1.4, .55]],
      shinB: [[0, -.5], [.14, -1.5], [.32, -1.9], [.5, -2.25], [1.0, -2.27], [1.4, -2.25]],
      footB: [[0, 1.1], [.5, -.05], [1.4, -.05]],
    },
    root: [[0, 0, -2], [.14, 1.5, 10], [.32, 2.5, 20], [.5, 3, 25], [.7, 3, 24.6], [1.0, 3.2, 25.4], [1.4, 3, 25]],
  });

  // ---- get-up: rock forward, push off the floor, knee up, rise, stagger ----
  reg('get-up', {
    dur: 1.9, loop: false,
    tracks: {
      // t=0 matches land-crumple's settle exactly, so a downed actor rising
      // does not snap its head 0.4 rad on the first frame of the get-up
      spine: [[0, .58], [.3, .82], [.65, .6], [1.0, .45], [1.3, -.08], [1.55, .15], [1.9, .07]],
      neck: [[0, .16], [.65, .15], [1.3, .02], [1.9, .04]],
      head: [[0, .21], [.3, .3], [1.0, .05], [1.3, -.1], [1.9, -.06]],
      upperArmF: [[0, .35], [.3, .85], [.65, .6], [1.0, .45], [1.3, .55], [1.9, .34]],
      foreArmF: [[0, .1], [.3, .08], [.65, .15], [1.0, .25], [1.3, .3], [1.9, .42]],
      upperArmB: [[0, .2], [.3, .65], [.65, .35], [1.0, 0], [1.3, -.5], [1.9, -.3]],
      foreArmB: [[0, .1], [.3, .08], [.65, .2], [1.0, .3], [1.3, .3], [1.9, .34]],
      thighF: [[0, .61], [.3, .8], [.65, 1.0], [1.0, .55], [1.3, .18], [1.9, .12]],
      shinF: [[0, -2.18], [.3, -1.9], [.65, -1.25], [1.0, -.6], [1.3, -.12], [1.9, -.06]],
      footF: [[0, .05], [.3, 1.2], [.65, 1.82], [1.0, 1.62], [1.9, 1.48]],
      thighB: [[0, .55], [.3, .35], [.65, .1], [1.0, -.15], [1.3, -.05], [1.9, -.1]],
      shinB: [[0, -2.25], [.3, -1.9], [.65, -1.5], [1.0, -.35], [1.3, -.1], [1.9, -.04]],
      footB: [[0, -.05], [.65, 1.0], [1.0, 1.6], [1.9, 1.5]],
    },
    root: [[0, 0, 25], [.3, -.5, 22], [.65, 1, 10.5], [1.0, 1.5, 3.5], [1.3, .3, -.8], [1.55, -.8, .6], [1.9, 0, 0]],
  });

  // ---- punch-tell: shoulder-loaded windup, hip-driven strike, recover ----
  reg('punch-tell', {
    dur: 1.05, loop: false,
    tracks: {
      spine: [[0, .06], [.38, -.2], [.5, .35, 'in'], [.62, .3, 'out'], [1.05, .12]],
      neck: [[0, .04], [.38, .1], [.5, .05], [1.05, .04]],
      head: [[0, -.06], [.38, .05], [.5, -.1, 'in'], [1.05, -.06]],
      // The chamber used to be upperArm -.85 with the forearm folded to 1.6,
      // which put the fist at (-1.8, +20) from the shoulder — i.e. INSIDE the
      // stomach (0.1u from the torso centreline). Cocking the whole arm back
      // instead (-1.2 / .62) parks the fist behind the hip, outside the
      // silhouette, and reads as a far bigger tell.
      upperArmF: [[0, .34], [.18, -.3], [.38, -1.2], [.5, 1.55, 'in'], [.62, 1.45, 'out'], [1.05, .5]],
      foreArmF: [[0, .42], [.18, .1], [.38, .62], [.5, .05, 'in'], [.62, .1, 'out'], [1.05, .4]],
      upperArmB: [[0, -.3], [.38, .35], [.5, -.6, 'in'], [1.05, -.35]],
      foreArmB: [[0, .34], [.38, 1.3], [.5, .8, 'in'], [1.05, .5]],
      thighF: [[0, .12], [.38, .2], [.5, .3, 'in'], [1.05, .15]],
      shinF: [[0, -.06], [.38, -.25], [.5, -.2], [1.05, -.08]],
      thighB: [[0, -.1], [.38, -.25], [.5, -.55, 'in'], [1.05, -.15]],
      footB: [[0, 1.5], [.38, 1.45], [.5, 2.1, 'in'], [1.05, 1.55]],
    },
    root: [[0, 0, 0], [.38, -3, .8], [.5, 3.4, 1.4], [.62, 3.0, 1.2], [1.05, .5, .4]],
  });

  // ---- point: accusatory arm extend with a lean-in, then a second jab ----
  // A point SHOULD sustain, but holding one frame for the last 47% of the clip
  // read as a freeze. The second, smaller jab keeps the accusation alive.
  reg('point', {
    dur: .85, loop: false,
    tracks: {
      spine: [[0, .06], [.15, .02], [.45, .28, 'out'], [.6, .26], [.72, .33, 'out'], [.85, .31]],
      neck: [[0, .04], [.45, .1], [.85, .1]],
      head: [[0, -.06], [.15, -.02], [.45, .05, 'out'], [.6, .02], [.72, .07], [.85, .05]],
      upperArmF: [[0, .34], [.15, .15], [.45, 1.5, 'out'], [.6, 1.4], [.72, 1.58, 'out'], [.85, 1.54]],
      foreArmF: [[0, .42], [.15, .7], [.45, .05, 'out'], [.6, .16], [.72, .03], [.85, .05]],
      upperArmB: [[0, -.3], [.45, -.5], [.85, -.48]],
      thighF: [[0, .12], [.45, .25], [.85, .25]],
      thighB: [[0, -.1], [.45, -.3], [.85, -.3]],
      shinB: [[0, -.04], [.45, -.2], [.85, -.2]],
    },
    root: [[0, 0, 0], [.15, -.4, .3], [.45, 1.8, .6], [.6, 1.5, .5], [.72, 2.0, .7], [.85, 1.85, .6]],
  });

  // ---- flinch: sharp recoil, arms up, half-step back, then unclench ----
  // After the 0.1s snap the old clip ran one straight line to .65 and held —
  // 85% of the beat with no event in it. The secondary recoil at .26 and the
  // unclench at .48 give the recovery a shape.
  reg('flinch', {
    dur: .65, loop: false,
    tracks: {
      spine: [[0, .06], [.1, -.32, 'out'], [.26, -.3], [.48, -.17], [.65, -.21]],
      neck: [[0, .04], [.1, -.15, 'out'], [.32, -.17], [.65, -.1]],
      head: [[0, -.06], [.1, -.28, 'out'], [.26, -.31], [.48, -.17], [.65, -.21]],
      upperArmF: [[0, .34], [.1, 1.25, 'out'], [.26, 1.3], [.48, 1.02], [.65, 1.08]],
      foreArmF: [[0, .42], [.1, 1.75, 'out'], [.26, 1.8], [.48, 1.46], [.65, 1.54]],
      upperArmB: [[0, -.3], [.1, 1.05, 'out'], [.26, 1.1], [.48, .84], [.65, .9]],
      foreArmB: [[0, .34], [.1, 1.55, 'out'], [.26, 1.6], [.48, 1.26], [.65, 1.34]],
      thighF: [[0, .12], [.1, .35, 'out'], [.26, .37], [.65, .28]],
      shinF: [[0, -.06], [.1, -.5, 'out'], [.26, -.52], [.65, -.38]],
      thighB: [[0, -.1], [.1, -.3, 'out'], [.26, -.32], [.65, -.24]],
    },
    root: [[0, 0, 0], [.1, -3.8, 1.2], [.26, -4.4, 1.9], [.48, -3.0, 1.1], [.65, -3.4, 1.3]],
  });

  // ---- shrug: elbows pinned to the ribs, forearms rolling palms-up, chin
  //      pulled down into the shoulders ----
  // The old version swung the upper arms FORWARD (.7) and the back arm
  // BACKWARD (-.65), which read as presenting an object with one hand, not as
  // a shrug. A side-view rig has no shoulder joint to raise, so the whole
  // gesture has to be sold by the forearms rolling up and open together
  // (~1.9 rad) off tucked elbows, plus the neck compressing.
  reg('shrug', {
    dur: 1.15, loop: false,
    tracks: {
      spine: [[0, .06], [.14, .13], [.42, -.05, 'out'], [.82, -.03], [1.15, .06]],
      neck: [[0, .04], [.14, .1], [.42, .27, 'out'], [.82, .26], [1.15, .05]],
      head: [[0, -.06], [.14, .08], [.42, -.45, 'out'], [.82, -.42], [1.15, -.1]],
      upperArmF: [[0, .34], [.14, .16], [.42, .55, 'out'], [.82, .57], [1.15, .38]],
      foreArmF: [[0, .42], [.14, .6], [.42, 1.95, 'out'], [.82, 1.98], [1.15, .5]],
      upperArmB: [[0, -.3], [.14, -.14], [.42, .3, 'out'], [.82, .32], [1.15, -.26]],
      foreArmB: [[0, .34], [.14, .52], [.42, 1.85, 'out'], [.82, 1.88], [1.15, .4]],
      thighF: [[0, .12], [.42, .2], [1.15, .12]],
      thighB: [[0, -.1], [.42, -.18], [1.15, -.1]],
    },
    root: [[0, 0, 0], [.14, -.5, 0], [.42, .4, 0], [.82, .3, 0], [1.15, 0, 0]],
  });

  // =====================================================================
  // TALK OVERLAYS (channel 'talk' — arms + head only, layer over any body)
  // =====================================================================

  // All three used to live in the same narrow arc (upperArm ~.5-1.2, hand
  // hovering at the belt) with a back arm that barely moved, so calm, big and
  // angry were indistinguishable on screen. They are now separated by WHERE
  // the hand goes: calm stays low at the waist, big opens wide above shoulder
  // height, angry chops out straight and snaps back.
  //
  // All three are ONE-SHOTS, and that is load-bearing. The talk channel is
  // re-issued every frame while a line types and play() no-ops on the clip
  // already running, so a one-shot still reads as continuous gesture for the
  // whole line — it simply restarts when it runs out, and since first key ==
  // last key on every track below the seam is invisible.
  //   The difference is what happens AFTER the line. The only place rp.talk is
  // ever cleared is the end-of-clip branch in Rig.tick, and a looping clip
  // never reaches it. Flagged as loops, these overlays pinned themselves on at
  // full strength forever: every actor who had spoken once then carried a talk
  // pose blended 85% over everything else they did for the rest of the scene —
  // walking with an arm locked out horizontally, frozen mid-gesture while
  // somebody else held the floor. As one-shots they expire and hand the arms
  // back to the body clip.

  // ---- talk-calm: small hand beats at the waist, head nods ----
  reg('talk-calm', {
    dur: 2.4, loop: false,
    tracks: {
      upperArmF: [[0, .46], [.55, .66], [1.3, .44], [1.9, .62], [2.4, .46]],
      foreArmF: [[0, .95], [.3, 1.25, 'out'], [.55, .98], [1.0, 1.3, 'out'], [1.3, 1.0], [1.9, 1.22, 'out'], [2.4, .95]],
      upperArmB: [[0, -.28], [.6, -.04], [1.2, -.2], [1.8, 0], [2.4, -.28]],
      foreArmB: [[0, .5], [.7, .8], [1.5, .52], [2.1, .74], [2.4, .5]],
      neck: [[0, .04], [1.2, .08], [2.4, .04]],
      head: [[0, -.06], [.3, .04, 'out'], [.6, -.08], [1.05, .05, 'out'], [1.35, -.06], [1.95, .03], [2.4, -.06]],
    },
  });

  // ---- talk-big: wide open sweeps above the shoulder, both arms working ----
  reg('talk-big', {
    dur: 2.8, loop: false,
    tracks: {
      upperArmF: [[0, .5], [.45, 1.62, 'out'], [.95, .72], [1.5, 1.55, 'out'], [2.05, .6], [2.8, .5]],
      foreArmF: [[0, .9], [.45, .18], [.95, 1.05], [1.5, .22], [2.05, .95], [2.8, .9]],
      upperArmB: [[0, -.4], [.7, 1.15, 'out'], [1.25, -.1], [1.95, .95, 'out'], [2.8, -.4]],
      foreArmB: [[0, .6], [.7, .3], [1.25, .8], [1.95, .28], [2.8, .6]],
      neck: [[0, .02], [1.4, .1], [2.8, .02]],
      head: [[0, -.1], [.45, .12, 'out'], [.95, -.18], [1.5, .14, 'out'], [2.05, -.14], [2.8, -.1]],
    },
  });

  // ---- talk-angry: chopping hand jabbed out straight, jabbing head ----
  reg('talk-angry', {
    dur: 2.2, loop: false,
    tracks: {
      upperArmF: [[0, 1.05], [.26, 1.38, 'in'], [.46, 1.0], [.82, 1.42, 'in'], [1.06, 1.02], [1.58, 1.4, 'in'], [1.84, 1.05], [2.2, 1.05]],
      foreArmF: [[0, 1.4], [.26, .28, 'in'], [.46, 1.35, 'out'], [.82, .24, 'in'], [1.06, 1.3, 'out'], [1.58, .3, 'in'], [1.84, 1.36, 'out'], [2.2, 1.4]],
      upperArmB: [[0, -.22], [.5, .5], [1.1, -.1], [1.7, .42], [2.2, -.22]],
      foreArmB: [[0, .9], [.5, .55], [1.1, 1.05], [1.7, .6], [2.2, .9]],
      neck: [[0, .1], [.85, .16], [1.6, .12], [2.2, .1]],
      head: [[0, -.05], [.26, .16, 'in'], [.46, -.08, 'out'], [.82, .17, 'in'], [1.06, -.06], [1.58, .18, 'in'], [1.84, -.05], [2.2, -.05]],
    },
  });
})();

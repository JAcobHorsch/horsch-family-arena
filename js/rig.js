// ===== Skeletal rig + keyframe clip engine — the cutscene animation core =====
//
// Gameplay sprites pose-snap; film actors FLOW. This module gives cutscenes a
// real 2D skeleton with keyframed, eased, blendable animation clips, so scene
// actors move continuously through motions instead of teleporting between
// statues. Gameplay never touches this.
//
// THE SKELETON (side view, +x forward, feet at y=0, all angles radians,
// 0 = pointing straight down for limbs / straight up for the spine chain,
// positive = rotating toward +x):
//
//   root (pelvis position, world)
//     spine        pelvis -> chest       len 26
//     neck         chest -> head base    len 8
//     head         head base -> crown    len 14
//     shoulderF/B  chest anchor          (offsets, not bones)
//     upperArmF/B  shoulder -> elbow     len 15
//     foreArmF/B   elbow -> wrist        len 14
//     hip anchor at pelvis
//     thighF/B     hip -> knee           len 22
//     shinF/B      knee -> ankle         len 21
//     footF/B      ankle -> toe          len 9
//
// A CLIP is { dur, loop, tracks: { joint: [[t, angle, ease], ...] }, root?:
// [[t, dx, dy], ...] } — times in seconds, tracks sampled with the named ease
// ('lin'|'io'|'out'|'in'), missing joints hold the underlying pose. Root moves
// are RELATIVE offsets layered on the actor's scripted world position, so
// scene scripts keep owning where actors ARE; clips own how they carry
// themselves getting there.
//
// THE PLAYER (one per actor, allocation-free after creation):
//   rp = Rig.newPlayer()
//   Rig.play(rp, 'walk', { blend: 0.2, speed: 1, loop: true })
//   Rig.tick(rp, dt, phase)   // phase (0..1) overrides the clock for gait sync
//   Rig.sample(rp)            // -> rp.pose, a flat { joint: angle } snapshot
//
// Layered acting: play() on channel 'body' moves limbs; channel 'talk' blends
// gesture overlays on the arms/head only, so a character can walk AND talk.
//
window.Rig = (() => {
  const BONES = {
    spine: 26, neck: 8, head: 14,
    upperArmF: 15, foreArmF: 14, upperArmB: 15, foreArmB: 14,
    thighF: 22, shinF: 21, footF: 9, thighB: 22, shinB: 21, footB: 9,
  };
  const JOINTS = Object.keys(BONES);
  // where limbs hang off the spine chain
  const SHOULDER_DROP = 2;   // below the chest tip
  const HIP_SPREAD = 2.5;    // fore/back hip x offset

  const EASE = {
    lin: u => u,
    io: u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2,
    out: u => 1 - (1 - u) * (1 - u),
    in: u => u * u,
  };

  // the neutral standing pose every clip layers over
  const BASE_POSE = {
    spine: 0.06, neck: 0.04, head: -0.06,
    upperArmF: 0.34, foreArmF: 0.42, upperArmB: -0.3, foreArmB: 0.34,
    thighF: 0.12, shinF: -0.06, footF: 1.48, thighB: -0.1, shinB: -0.04, footB: 1.5,
  };

  const CLIPS = {}; // filled by rig-clips.js

  function registerClip(name, clip) {
    clip.name = name;
    // pre-sort tracks once so sampling is a forward scan
    for (const j in clip.tracks) clip.tracks[j].sort((a, b) => a[0] - b[0]);
    if (clip.root) clip.root.sort((a, b) => a[0] - b[0]);
    CLIPS[name] = clip;
  }

  function sampleTrack(keys, t) {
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

  const scratchA = {}; // reused crossfade buffer — never allocated per frame

  // root tracks are [t, dx, dy] triples; col picks dx (1) or dy (2)
  function sampleRoot(keys, t, col) {
    if (t <= keys[0][0]) return keys[0][col];
    const last = keys[keys.length - 1];
    if (t >= last[0]) return last[col];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        const u = (t - a[0]) / (b[0] - a[0] || 1e-6);
        return a[col] + (b[col] - a[col]) * EASE.io(u);
      }
    }
    return last[col];
  }

  // OVERLAP / FOLLOW-THROUGH. The single biggest tell between cheap animation
  // and expensive animation is that a body does not move as one rigid unit:
  // extremities lag their parent, then overshoot and settle when it stops.
  // Every joint here trails its driver with a damped spring, so all 21 clips
  // gain arcs and follow-through without a single new keyframe.
  const OVERLAP = {
    foreArmF: { from: 'upperArmF', lag: 0.42, k: 150, d: 15 },
    foreArmB: { from: 'upperArmB', lag: 0.42, k: 150, d: 15 },
    shinF: { from: 'thighF', lag: 0.3, k: 190, d: 17 },
    shinB: { from: 'thighB', lag: 0.3, k: 190, d: 17 },
    footF: { from: 'shinF', lag: 0.26, k: 210, d: 19 },
    footB: { from: 'shinB', lag: 0.26, k: 210, d: 19 },
    neck: { from: 'spine', lag: 0.36, k: 120, d: 13 },
    head: { from: 'neck', lag: 0.30, k: 130, d: 13 },
  };
  const OVERLAP_KEYS = Object.keys(OVERLAP);

  function newPlayer() {
    const pose = {};
    const drive = {}, off = {}, vel = {};
    for (const j of JOINTS) pose[j] = BASE_POSE[j];
    for (const j of OVERLAP_KEYS) { drive[j] = BASE_POSE[OVERLAP[j].from]; off[j] = 0; vel[j] = 0; }
    return {
      pose, drive, off, vel, rootDx: 0, rootDy: 0, footDrop: 43, grounded: true,
      cur: null, curT: 0, curSpeed: 1, curLoop: false,
      prev: null, prevT: 0, blend: 0, blendT: 0,
      talk: null, talkT: 0, talkAmt: 0,
      breathe: Math.random() * 6.28, // phase-offset so a crowd never syncs
    };
  }

  function play(rp, name, opt) {
    const clip = CLIPS[name];
    if (!clip) return false;
    opt = opt || {};
    if (opt.channel === 'talk') {
      // per-frame drivers re-issue the same talk clip every frame while a line
      // types; restarting it there froze every gesture on its first keyframe
      if (rp.talk === clip && !opt.restart) return true;
      rp.talk = clip; rp.talkT = 0;
      return true;
    }
    // Holding a pose re-issues play() every frame. Restarting on the same clip
    // pinned one-shots (throw, punch-tell, land-crumple) at t≈0 forever — the
    // statue bug the rig exists to kill. Same clip = let it keep playing.
    if (rp.cur === clip && !opt.restart) return true;
    rp.prev = rp.cur; rp.prevT = rp.curT;
    rp.cur = clip; rp.curT = 0;
    rp.curSpeed = opt.speed || 1;
    rp.curLoop = opt.loop == null ? !!clip.loop : opt.loop;
    rp.blend = opt.blend == null ? 0.18 : opt.blend;
    rp.blendT = 0;
    return true;
  }

  function stopTalk(rp) { rp.talk = null; }

  function tick(rp, dt, phase) {
    rp.breathe += dt;
    if (rp.cur) {
      if (phase != null && rp.cur.loop) rp.curT = phase * rp.cur.dur;
      else {
        rp.curT += dt * rp.curSpeed;
        if (rp.curLoop) rp.curT %= rp.cur.dur;
        else if (rp.curT > rp.cur.dur) rp.curT = rp.cur.dur;
      }
    }
    if (rp.blendT < rp.blend) {
      rp.blendT = Math.min(rp.blend, rp.blendT + dt);
      // the outgoing clip keeps running through the crossfade, so a walk
      // being blended out keeps striding instead of freezing mid-step
      if (rp.prev) {
        rp.prevT += dt;
        if (rp.prev.loop) rp.prevT %= rp.prev.dur;
        else if (rp.prevT > rp.prev.dur) rp.prevT = rp.prev.dur;
      }
    }
    if (rp.talk) {
      rp.talkT += dt;
      rp.talkAmt = Math.min(1, rp.talkAmt + dt * 6);
      if (rp.talkT > rp.talk.dur) { if (rp.talk.loop) rp.talkT %= rp.talk.dur; else rp.talk = null; }
    } else {
      rp.talkAmt = Math.max(0, rp.talkAmt - dt * 5);
    }
    rp.dt = dt;
  }

  // integrate the trailing springs against how fast each driver joint moved
  function overlap(rp, p, dt) {
    if (!(dt > 0)) return;
    const step = dt > 0.05 ? 0.05 : dt; // stay stable if a frame hitches
    for (let i = 0; i < OVERLAP_KEYS.length; i++) {
      const j = OVERLAP_KEYS[i], o = OVERLAP[j];
      const dv = p[o.from];
      const driverVel = (dv - rp.drive[j]) / step;
      rp.drive[j] = dv;
      // target lags behind by a share of the driver's angular velocity
      const target = -o.lag * driverVel * 0.06;
      const a = (target - rp.off[j]) * o.k - rp.vel[j] * o.d;
      rp.vel[j] += a * step;
      rp.off[j] += rp.vel[j] * step;
      if (rp.off[j] > 0.5) { rp.off[j] = 0.5; rp.vel[j] = 0; }
      else if (rp.off[j] < -0.5) { rp.off[j] = -0.5; rp.vel[j] = 0; }
      p[j] += rp.off[j];
    }
  }

  function samplePose(clip, t, out, mix) {
    for (const j in clip.tracks) {
      const v = sampleTrack(clip.tracks[j], t);
      out[j] = out[j] + (v - out[j]) * mix;
    }
  }

  function sample(rp) {
    const p = rp.pose;
    // start from base + breath (chest rise, shoulder sway — nobody is a statue)
    const br = Math.sin(rp.breathe * 1.9) * 0.02;
    for (const j of JOINTS) p[j] = BASE_POSE[j];
    p.spine += br; p.neck -= br * 0.6;
    p.upperArmF += br * 0.5; p.upperArmB -= br * 0.4;
    rp.rootDx = 0; rp.rootDy = Math.sin(rp.breathe * 1.9) * 0.35;

    const bl = rp.blend > 0 ? Math.min(1, rp.blendT / rp.blend) : 1;
    if (rp.prev && bl < 1) {
      // A true crossfade: build BOTH poses from the same base and lerp every
      // joint. Layering prev underneath instead left joints the incoming clip
      // doesn't animate stuck on the outgoing pose, then popping to base the
      // frame the blend completed.
      for (const j of JOINTS) scratchA[j] = p[j];
      samplePose(rp.prev, rp.prevT, scratchA, 1);
      samplePose(rp.cur, rp.curT, p, 1);
      for (const j of JOINTS) p[j] = scratchA[j] + (p[j] - scratchA[j]) * bl;
      if (rp.prev.root) {
        rp.rootDx += sampleRoot(rp.prev.root, rp.prevT, 1) * (1 - bl);
        rp.rootDy += sampleRoot(rp.prev.root, rp.prevT, 2) * (1 - bl);
      }
      if (rp.cur.root) {
        rp.rootDx += sampleRoot(rp.cur.root, rp.curT, 1) * bl;
        rp.rootDy += sampleRoot(rp.cur.root, rp.curT, 2) * bl;
      }
    } else if (rp.cur) {
      if (rp.prev) rp.prev = null; // blend finished; stop paying for it
      samplePose(rp.cur, rp.curT, p, 1);
      if (rp.cur.root) {
        // index the root keys directly — the old .map() built two throwaway
        // arrays per actor per frame
        rp.rootDx += sampleRoot(rp.cur.root, rp.curT, 1);
        rp.rootDy += sampleRoot(rp.cur.root, rp.curT, 2);
      }
    }
    if (rp.talk && rp.talkAmt > 0) samplePose(rp.talk, rp.talkT, p, rp.talkAmt * 0.85);

    // extremities arrive late and settle — applied before planting so the
    // trailing foot angles still resolve against the floor
    overlap(rp, p, rp.dt || 0);

    // FOOT PLANTING. Authored leg keys can't keep a foot exactly on the floor
    // across a whole cycle, and small errors read as moon-walking or sinking.
    // Measure the lowest foot and hand the caller the pelvis height that puts
    // it on the ground; gait bob then emerges from leg extension, as it should.
    rp.footDrop = lowestFoot(p);
    rp.grounded = !(rp.cur && AIRBORNE[rp.cur.name]);
    return p;
  }

  // pelvis-to-lowest-foot distance for a pose, in rig units
  function lowestFoot(p) {
    let drop = 0;
    for (const side of ['F', 'B']) {
      const t = p['thigh' + side], k = p['shin' + side], f = p['foot' + side];
      const ankle = Math.cos(t) * BONES.thighF + Math.cos(t + k) * BONES.shinF;
      const toe = ankle + Math.cos(t + k + f) * BONES.footF;
      if (ankle > drop) drop = ankle;
      if (toe > drop) drop = toe;
    }
    return drop;
  }

  // clips whose feet legitimately leave the floor
  const AIRBORNE = { thrown: 1, struggle: 1, 'land-crumple': 1 };

  // Forward kinematics: joint world positions for a sampled pose.
  // out receives {pelvis, chest, headBase, crown, shoulder, elbowF/B, wristF/B,
  // hipF/B, kneeF/B, ankleF/B, toeF/B} as flat x/y pairs. Reused object.
  function fk(p, rootX, rootY, facing, scale, out) {
    const s = scale, f = facing;
    const px = rootX, py = rootY;
    out.pelvisX = px; out.pelvisY = py;
    const sx = px + Math.sin(p.spine) * BONES.spine * s * f;
    const sy = py - Math.cos(p.spine) * BONES.spine * s;
    out.chestX = sx; out.chestY = sy;
    const nx = sx + Math.sin(p.spine + p.neck) * BONES.neck * s * f;
    const ny = sy - Math.cos(p.spine + p.neck) * BONES.neck * s;
    out.headBaseX = nx; out.headBaseY = ny;
    const ha = p.spine + p.neck + p.head;
    out.crownX = nx + Math.sin(ha) * BONES.head * s * f;
    out.crownY = ny - Math.cos(ha) * BONES.head * s;
    out.headAng = ha * f;
    // arms hang from just below the chest tip
    const shx = sx - Math.sin(p.spine) * SHOULDER_DROP * s * f;
    const shy = sy + Math.cos(p.spine) * SHOULDER_DROP * s;
    out.shoulderX = shx; out.shoulderY = shy;
    for (const side of ['F', 'B']) {
      const ua = p['upperArm' + side], fa = p['foreArm' + side];
      const ex = shx + Math.sin(ua) * BONES.upperArmF * s * f;
      const ey = shy + Math.cos(ua) * BONES.upperArmF * s;
      const wx = ex + Math.sin(ua + fa) * BONES.foreArmF * s * f;
      const wy = ey + Math.cos(ua + fa) * BONES.foreArmF * s;
      out['elbow' + side + 'X'] = ex; out['elbow' + side + 'Y'] = ey;
      out['wrist' + side + 'X'] = wx; out['wrist' + side + 'Y'] = wy;
      const hx = px + (side === 'F' ? HIP_SPREAD : -HIP_SPREAD) * s * f;
      const ta = p['thigh' + side], ka = p['shin' + side], oa = p['foot' + side];
      const kx = hx + Math.sin(ta) * BONES.thighF * s * f;
      const ky = py + Math.cos(ta) * BONES.thighF * s;
      const ax = kx + Math.sin(ta + ka) * BONES.shinF * s * f;
      const ay = ky + Math.cos(ta + ka) * BONES.shinF * s;
      out['hip' + side + 'X'] = hx; out['hip' + side + 'Y'] = py;
      out['knee' + side + 'X'] = kx; out['knee' + side + 'Y'] = ky;
      out['ankle' + side + 'X'] = ax; out['ankle' + side + 'Y'] = ay;
      out['toe' + side + 'X'] = ax + Math.sin(ta + ka + oa) * BONES.footF * s * f;
      out['toe' + side + 'Y'] = ay + Math.cos(ta + ka + oa) * BONES.footF * s;
    }
    return out;
  }

  return { registerClip, newPlayer, play, stopTalk, tick, sample, fk, BONES, BASE_POSE, CLIPS };
})();

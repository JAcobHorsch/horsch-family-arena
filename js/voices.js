// ===== Recorded voices: what everyone says out loud, and when =====
// The recordings are in voices/<who>/, made by tools/voices/record.py. Every voice is made up from a
// description; none of them copies a real person. A line without a recording is simply not heard.
const VOICE_LINES = {
  // pick: chosen or opening the shop. win, lose, ouch, power: what they sound like. form: final form unlocked.
  todd: {
    pick: ["Super Todd. Let's get this over with, I've got burgers on."], win: ["And that's how your father does it!", "Who wants to help me clean this up? Nobody? Figures."],
    lose: ["I'm not tired. I'm resting my eyes.", "Somebody get me a donut. It's medicinal."], ouch: ["Ow! My good knee!", "Hey! I felt that!"], power: ["SUGAR!"], form: ["You come to me, on the day of my barbecue, and you ask for seconds?"],
  },
  sonya: {
    pick: ["Fine. But I'm bringing a book."], win: ["Lovely. Now everyone use your inside voices.", "I told you so. I'll tell you again at dinner."],
    lose: ["I'm not mad. I'm just disappointed.", "That's it. Everybody goes to their room, including me."], ouch: ["Excuse me!", "Oh, you did not!"], power: ["That book is OVERDUE!"], form: ["Oh. Oh, that is so much better. Hello, clouds."],
  },
  jordan: {
    pick: ["Uncle Jordan's here! Get my good side. They're all good."], win: ["That one's going on the Christmas card!", "Did anybody get that? I got that."],
    lose: ["Delete that. Delete that one right now.", "Okay, the lighting was bad. That's on the lighting."], ouch: ["Not the camera!", "Ow! Whose kid is this?"], power: ["Say cheese!"], form: ["I said I'd babysit. I never said I'd be good at it."],
  },
  jerod: {
    pick: ["Jerod. Fueled by milk. Let's do science."], win: ["Zero percent warp. One hundred percent me.", "Perfect first layer. I may cry."],
    lose: ["It came off the bed. It always comes off the bed.", "Okay. That's eleven hours of plastic spaghetti."], ouch: ["Ow! Calcium, don't fail me now!", "You're lucky I drink milk!"], power: ["Time for a GALLON!"], form: ["Heating nozzle. Leveling bed. Printing... victory."],
  },
  jacob: {
    pick: ["Jacob, HM Plumbing. Who touched the thermostat? Wrong job. Let's go."], win: ["That'll be ninety-five dollars for the visit!", "All clear! Flush with confidence!"],
    lose: ["Okay. We're gonna need a bigger plunger.", "I'm putting this one down as a callback."], ouch: ["Ow! That's not up to code!", "Hey! Watch the tool belt!"], power: ["SPIKE!"], form: ["Righty tighty. Lefty... GOODNIGHT!"],
  },
  samantha: {
    pick: ["Samantha! I've got snacks, wipes and a live chicken."], win: ["Winner winner! Sorry, ladies. Just an expression.", "That's forty chickens and zero apologies!"],
    lose: ["This would not have happened with a new minivan.", "Nobody tell the chickens."], ouch: ["Ow! I JUST sat down!", "Hey! Watch the eggs!"], power: ["Go, Henrietta, GO!"], form: ["Buck. Buck. BUCKAAAW!"],
  },
  cassandra: {
    pick: ["Cassandra! Hungry, tired, and carrying a toddler. Let's go."], win: ["Now THAT is a sandwich!", "Good throw, Mommy! Good landing, Brooks!"],
    lose: ["I dropped it. Five-second rule!", "Everybody's just hungry. That's all this is."], ouch: ["Ow! Not the mustard hand!", "I am a MOTHER!"], power: ["Brooks! Arms out!"], form: ["Extra salami. Extra cheese. Extra ME."],
  },
  erika: {
    pick: ["Erika. On hard mode. My stomach picked the difficulty."], win: ["I made it! Nobody talk to me for twenty minutes!", "Hard mode! And dry pants! Mostly!"],
    lose: ["Don't look at me. Don't smell me either.", "It's fine. I brought other pants."], ouch: ["Don't make me laugh, don't make me jump!", "Ow! Careful, it's a delicate situation!"], power: ["Oh no. Oh no, no, no."], form: ["I maxed out everything, and I got SHORTER?"],
  },
  levi: {
    pick: ["Levi. Keys are in it. Let's break something."], win: ["Ha ha! Do it again! Bigger!", "Insurance is gonna LOVE that!"],
    lose: ["It'll buff out.", "Worth it. Totally worth it."], ouch: ["Oof! Good one!", "Ow! Okay, now it's a party!"], power: ["FULL SEND!"], form: ["LEVIATHAN SMASH! Leviathan also hungry."],
  },
  ronathon: {
    pick: ["Ronathon. Or Ronald. Or Ryan. Depends who's asking."], win: ["And the minivan stays on the lot! Ha!", "Put that win under a different name."],
    lose: ["How much a month? No. No! I'm leaving!", "Tell them Ronathon was never here."], ouch: ["Ow! That's coming out of the budget!", "Hey! Do you know what these glasses COST?"], power: ["I'm not buying you a new MINIVAN!"], form: ["The name's Dugan. Ryan Dugan. Nobody knows why."],
  },
  tim: {
    pick: ["Tim. Fire department. Yes, I brought the hose."], win: ["Fire's out. Hero's in. Who made chili?", "Everybody's safe! Somebody pet the dog!"],
    lose: ["I'm a little toasty. Just a little.", "Okay. New plan. More water."], ouch: ["Ow! Hot, hot, hot!", "Hey! I'm here to HELP!"], power: ["Let her rip!"], form: ["Wee-ooh, wee-ooh! Coming through! I'm a TRUCK!"],
  },
  myah: {
    pick: ["Myah. I slept two hours. Try me."], win: ["Clean. Folded. Put away. Somebody write this down.", "And now I'm going to bed. Nobody knock."],
    lose: ["I JUST washed that.", "I'm not crying. It's the dryer sheets."], ouch: ["Ow! I just cleaned here!", "You are SO grounded!"], power: ["Setting it UP!"], form: ["Eight hours. I slept EIGHT HOURS. I can see SOUND!"],
  },
  isla: {
    pick: ["Goo! Ga ga!"], win: ["Yay! Yay! Yay!", "Hee hee hee! Goo!"], lose: ["Waaah! Nooo!", "Uh oh."], ouch: ["Ow ow!", "Hey! No!"], power: ["Ptoo! Binky!"], form: ["Isla walk! Isla WALK! Uh oh."],
  },
  hayes: {
    pick: ["I'm Hayes, and I have LASER EYES!"], win: ["Yes! No more homework EVER!", "Did you see that? Did you SEE that?"], lose: ["That didn't count! My shoe was untied!", "I need a snack and a bigger robot."],
    ouch: ["Ow! No fair!", "Hey! Time out!"], power: ["PEW PEW PEW!"], form: ["Mecha Hayes, ONLINE! Mom, I'm staying up late!"],
  },
  addi: {
    pick: ["I'm Addi, and I'm an ice princess. In training."], win: ["Ta-da! Everybody bow! Okay, get up!", "I win, and I didn't even mess up my hair!"], lose: ["Princesses don't fall. They twirl low.", "I'm telling Mommy the snow started it."],
    ouch: ["Ow! That's not royal!", "Hey! I'm a PRINCESS!"], power: ["FREEZE!"], form: ["I have a crown now. You have to do what I say."],
  },
  brooks: {
    pick: ["Brooks go FAST!"], win: ["Again! Again! Again!", "I did it! I broke it ALL!"], lose: ["No nap! NO NAP!", "Brooks dizzy."], ouch: ["Ow! Do it again!", "Hey! I bite!"], power: ["WHEEEEE!"], form: ["Throw me, Mommy! THROW ME!"],
  },
  dayne: {
    pick: ["I'm Dayne. Wait, which button am I?"], win: ["I did it! What did I do?", "Kansas City, baby! Is this Kansas City?"], lose: ["Was I supposed to jump?", "I fell. Is that good?"],
    ouch: ["Ow! Right in the chest! Again!", "Oh! That was my face!"], power: ["I got it, I got it! I don't got it!"], form: ["So, have I told you guys I moved to Kansas City?"],
  },
  josh: {}, damon: {}, heath: {}, jr: {}, yvonne: {}, collette: {}, colletteghast: {},
};

// Jerod hosts Party Night. The screen says these with names in them; out loud he only says the name when he passes the phone.
const PARTY_LINES = {
  pass: n => `${n}! You're up!`,
  first: ["We have a score! I had a whole speech ready for zero.", "That is a number. I can confirm it is a number."],
  lead: ["New leader! I did not have that on my card.", "New high score! Sit down before you hurt yourself."],
  behind: ["Not quite. But you held the phone the right way up.", "I have seen worse. I print things for a living.", "Was the phone on?"],
  zero: ["Zero. That is almost harder to do."],
  champ: ["We have a champion! Please carry them around the room."],
};

// Lines that are written differently from how they're said.
const VOICE_SAID = {
  'Goo. (Translation: I run this galaxy.)': 'Goo! Ga goo. Goo!', 'PEW PEW. Those were real pews.': 'Pew pew! Those were REAL pews!',
  '...no. no no no.': 'No. No, no, no.', '...Okay.': 'Okay.', '...Seriously? A KNIFE?': 'Seriously? A knife?',
};

const voiceSlug = text => {
  let h = 5381; for (const c of text) h = (h * 33 ^ c.charCodeAt(0)) >>> 0;
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32).replace(/-$/, '') + '-' + h.toString(36).slice(-4);
};

const Voices = (() => {
  const base = typeof document === 'undefined' ? '' : new URL('../voices/', document.currentScript.src).href;
  const cache = {}, last = {}, now = () => performance.now() / 1000;
  let ac = null, out = null, src = null, cast = null, muted = false, turn = 0, until = 0, quiet = {};
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } out = ac.createGain(); out.gain.value = 1.5; out.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function load(who, text) {
    const key = who + '/' + voiceSlug(text);
    return cache[key] || (cache[key] = fetch(base + key + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && audio() && new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).catch(() => { delete cache[key]; return null; }));
  }
  function stop() { turn++; until = 0; if (src) { MUSIC.duck(false); try { src.stop(); } catch (e) { /* it had already ended */ } src = null; } }
  // Says one exact line. Somebody already talking gets cut off. A story scene keeps the music down by itself.
  function say(who, text, story) {
    if (muted || !text || !VOICE_LINES[who] || !audio()) return;
    stop(); const mine = turn;
    until = now() + 1.5;
    load(who, text).then(b => {
      if (!b) { if (mine === turn) until = 0; return; }
      if (mine !== turn || muted) return;
      src = ac.createBufferSource(); src.buffer = b; src.connect(out); src.start(); until = now() + b.duration;
      if (!story) { MUSIC.duck(true); src.onended = () => { if (mine === turn) MUSIC.duck(false); }; }
    });
  }
  // Says something of the given kind, never the same thing twice in a row.
  function react(who, kind) {
    const all = (VOICE_LINES[who] || {})[kind]; if (!all || !all.length) return;
    const k = who + kind, i = all.length > 1 && last[k] != null ? (last[k] + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length : Math.floor(Math.random() * all.length);
    last[k] = i; say(who, all[i]);
  }
  // In the middle of a fight: only when nobody is talking, and not too often.
  function grunt(kind, gap) { if (!cast || until > now() || (quiet[kind] || 0) > now()) return; quiet[kind] = now() + gap; react(cast, kind); }
  return {
    say, react, grunt, stop,
    /** Whose fight this is. Their reactions get loaded ahead, so an ouch comes right away. */
    cast(who) { cast = who; quiet = { ouch: now() + 2, power: 0 }; if (who && !muted && VOICE_LINES[who]) for (const k of ['ouch', 'power']) for (const t of VOICE_LINES[who][k] || []) load(who, t); },
    mute(m) { muted = m; if (m) stop(); },
    unlock() { audio(); },
    get who() { return cast; },
    get busy() { return until > now(); },
  };
})();
if (typeof window !== 'undefined') {
  window.Voices = Voices;
  const on = (k, f) => { const play = Sfx[k]; Sfx[k] = v => { play(v); f(); }; };
  on('hurt', () => Voices.grunt('ouch', 5)); on('special', () => Voices.grunt('power', 9)); on('unlock', () => Voices.unlock());
  on('fart', () => { if (Voices.who === 'erika') Voices.grunt('power', 9); });
}

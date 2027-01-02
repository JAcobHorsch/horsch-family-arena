# Writing a mission

One file in `world/levels/`, listed in `levels/index.js`. Everything is made in code: no images, no models, no build step.

```js
export default {
  id: 'sonya', key: 'sonya-popup', title, kind, music, line,   // who, save key, names on the card, opening quote
  goal: 'One or two short sentences: what to do.',
  tip: 'Touch controls in one sentence.', keysTip: 'Keyboard controls in one sentence.',
  coop: 'What a friend should know, under ten words',            // turns on side-by-side co-op
  expr: 'grin',                                                  // optional face on the card
  controls: { stick: true, look: true, a: 'Jump', b: 'Throw' },  // only what is used; taps / click for tap-anywhere games
  build() { /* scene */ return { state, update(dt, t), side, start?, over?, intro?, idle? }; },
};
```

* `G` (engine.js): `sky`, `add(mold)`, `inst(mold, n)` for many copies, `sign`, `tex`, `burst`, `pop`, `banner`, `shake`, `stat`, `bar`,
  `person(id)`, `in` (x, y, a/b/c held, aHit/bHit/cHit pressed, lookX/lookY), `win(stars, text)`, `lose(text)`, `out(stars, text)` (time or fuel
  ran out with a score), `up` ({w, a, r, s, form}: the character's upgrades, 0-7 each), `share(event)`.
* `Walker` runs and jumps on `solids` (boxes or `r` rounds: `y` is the TOP, `h` the height). `Plumber` and `Crew` (plumbing.js) fight; `Truck` drives.
* `Mold` merges coloured primitives into one draw call. `Sfx.*` are the sounds. Never use assets from elsewhere.

## Rules
1. **Side-by-side co-op is not optional.** Every phone runs the whole level with its own player; `side` (see side.js) says where you are and how to draw a
   friend, and `G.share([...numbers])` + `side.on(e)` copies what changed. Random numbers used in `build()` are the same on all phones; use `seeded(n)`
   for anything random later that has to match. A friend does exactly what the host does, never rides along. Shared targets: index them and share the kill.
   Creatures that react to players run on each phone separately, so share their damage/defeat, or put the host's numbers in `side.sync()`/`put()`.
   `on` must also work when replayed in one go for somebody who joins halfway. `rise(at)` puts a knocked-out player back next to a friend.
   `race: 45` for who-gets-there-first, `timed: true` when a clock ends it for all, `clock(v)` to share the clock.
2. Upgrades help a little (w: power, a: toughness, r: throw/range, s: speed/ability) but the mission can be finished with none.
3. One star for finishing, three for doing it well. Two to four minutes long. No soft locks: falling or failing returns you to a checkpoint or ends it.
4. Plays with thumbs on a 390 px wide upright phone and sideways, and with a keyboard. Text on screen is short.
5. 60 fps on a phone: merge with Mold, repeat with `G.inst`, no allocations of geometry or materials per frame, under ~150 draw calls and ~250k triangles.
6. The camera never goes through walls or loses the player. The first five seconds show what to do.
7. Family-friendly slapstick. Everybody in it is real family, so jokes are kind.

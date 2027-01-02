# Horsch Family Arena

*Fight. Earn. Ascend.* A Mortal Kombat-styled side-scrolling arena brawler that runs in any
browser — desktop or mobile. No build step, no dependencies: plain HTML5 canvas + vanilla JS.

## ▶ Play now

**<https://jacobhorsch.github.io/horsch-family-arena/>**

On a phone, open that link and use "Add to Home Screen" for a fullscreen, app-like experience.
Progress saves per device.

## Run it locally

Any static file server works. From this folder:

```bash
npx serve . -l 5199
```

Then open <http://localhost:5199>. On a phone, use your PC's LAN IP (e.g. `http://192.168.x.x:5199`)
and "Add to Home Screen" for a fullscreen app-like experience.

## How to play

| Input | Touch | Keyboard |
|---|---|---|
| Move | ◀ ▶ | A / D |
| Jump | ▲ | W or Space |
| Crouch (halves damage, ducks bolts) | ▼ | S |
| Light strike | **X** | J |
| Heavy kick | **Y** | K |
| Rising break (AoE launcher) | **B** | L |
| Special (costs energy) | **A** | I |

## The loop

1. **Pick a fighter** before each level — Blaze (fast, piercing fireball), Frost (tanky, freezing
   ice nova), or Volt (heavy hitter, lightning dash).
2. **Clear waves** of enemies — grunts, stingers, brutes, ranged shooters, and a Warlord boss every
   5th level. Kills drop coins.
3. **Spend in the marketplace** between levels: Weapons, Armor, and Abilities — five tiers each,
   tracked per character. Money is shared.
4. **Ascend**: max all three tracks on a character to unlock their **Final Form** (Inferno King,
   Glacier Titan, Storm God) — massive stat boosts and a doubled special.

Levels scale up faster than you do; when you fall, you keep every dollar you earned. Buy upgrades
and come back stronger.

Progress saves automatically in the browser (`localStorage`).

## 3D World

`world/` is a separate 3D game: a drivable town, party night, a co-op level, a 17-character finale and 21 levels starring the 17 family members, each a different kind of
game (Todd has two, Jacob has four). Open it from the title screen or at `/world/`. It has its own code and does not touch arena
saves. Stars (up to three per level) are kept in `localStorage['horsch-world']`.

| Character | Level | Kind |
|---|---|---|
| Super Todd | Sugar Rush | Giant smash-up of a candy city |
| Super Todd | Todd's House | Open-world monster brawl (`house.html`) |
| Sonya | The Library in the Sky | Floating platform climb |
| Jordan | Uncle Safari | First-person photo safari |
| Jerod | Zero Percent Warp | Tower stacker |
| Jacob | House Calls | Drive the HM truck to flooding houses, then hop out and plunge |
| Jacob | Down the Drain | 360-degree pipe surfing |
| Jacob | The Sewer Kingdom | Sewer monster brawl |
| Jacob | The Clog King | Giant boss fight, finished with the truck |
| Samantha | The Great Coop Escape | Giant chicken herding |
| Cassandra | Orbital Brooks | Free-flying ingredient run |
| Erika | Hard Mode | Obstacle course |
| Levi | Full Send | Camaro stunt demolition |
| Ronathon | Not Buying a Minivan | Floating parking lot sumo |
| Tim | Five-Alarm Street | Fire hose rescue |
| Myah | Laundry Day | Roll-up-everything |
| Isla | Crib Mobile Galaxy | Tiny planets with their own gravity |
| Hayes | Mecha Hayes | Flying mech shooter |
| Addi | Avalanche | Downhill ice racer |
| Brooks | Tornado Pinball | Pinball |
| Dayne | Get to Kansas City | Truck-top highway run |

- **Horschville** (`town.js`): opens first. Drive the HM truck to anyone's house to play their levels. Houses are boarded up until you earn a star there. 24 gold stars are hidden around town. `/world/#levels` opens the plain level list.
- **Upgrades** (`shop.js`): stars buy five tiers each of the arena's four tracks, then the final form (`forms.js`). Spending never lowers a level's best stars. Kept in `localStorage['horsch-world-bank']`.
- **Party night** (`party.js`): 2 to 8 players pass one device around for 60-second turns. Upgrades are switched off so turns are fair.
- **Co-op Fire Run** (`station.js`, `levels/coop.js`, `net.js`): up to four phones. The fire station shows a QR code (`/world/?join=CODE`); two players share a truck and a third or fourth brings a second one. Also playable on one device with two controllers, a shared keyboard, or both halves of a touchscreen.
  - Phones find each other through PeerJS's free public server, then talk directly over WebRTC. Only the chosen character and game moves are sent. Each driver's phone moves its own truck, each hose player's phone aims, and the host phone runs the fires.
- **Together** (`together.js`, `mirror.js`, `help.js`): from the same station, up to four phones roam Horschville or play any level, the reunion or the Coliseum. The host plays the level's own character; friends play whoever they like.
  - Most levels are played **side by side** (`side.js`): every phone runs the real level with its own player, built from the same random seed. Phones share where they are and what they changed. A level joins in by returning `side`.
  - The shared fights (Todd's House, House Calls, Sewer Kingdom, Clog King, Reunion, Five-Alarm Street, the minivans, the Coliseum) run on the host's phone and `mirror.js` streams what changed. `help.js` says what friends do in each: fight, drive, spray or shout.
  - Knocked out next to friends: back up beside them after five seconds, three times.
  - A level must use `Math.random` (never the clock) while building, and keep the order of `scene.add` the same, or the phones won't match. `levels/house-team.js` is Todd's House for groups; playing it alone still uses `house.html`.
- **Coliseum** (`levels/coliseum.js`, `gear.js`): endless waves, a champion every fifth, alone or together. Monsters drop coins that count for everybody. When the whole team is down, everybody buys gear on their own phone and the same wave starts again. Coins and gear are kept per device. Waves 5, 10 and 15 earn stars.
- **The Family Reunion** (`levels/reunion.js`): unlocks at 20 level stars.

Each level shows its touch or keyboard controls before it starts. Controllers work everywhere except Todd's House.

- `world/hub.js`: character select and menu
- `world/save.js`, `world/cast.js`: stars, upgrades and shared facts about the family
- `world/engine.js`: renderer, loop, input, effects, saves, and `Walker` (the shared third-person controller)
- `world/levels/`: one file per level; to add one, write a module like its neighbours and list it in `index.js`
- `world/house.js`, `world/place.js`: Todd's House and its map
- `world/plumbing.js`: shared by Jacob's levels: the HM truck, his moves and the sewer monsters
- `world/art.js`: 3D characters and the geometry builder
- `world/vendor/`: Three.js r170, PeerJS 1.5.5 and qrcode-generator 1.5.2 (all MIT), stored locally so there is still no build step

## Dev notes

- `js/data.js` — characters, enemies, upgrade tracks, level scaling & economy balance
- `js/game.js` — engine: combat, enemy AI, waves, physics, rendering, HUD (`Game.debug()` exposes
  live sim state for headless testing)
- `js/ui.js` — save data + DOM screens (title, select, marketplace, defeat, pause)
- `js/input.js` — multi-touch controls + keyboard fallback
- `js/audio.js` — tiny WebAudio synth for SFX
- `js/voices.js`, `voices/` — what everyone says, and the recordings. Both games use them. A line with no
  recording is just silent. To add or change lines, edit `voices.js`, then follow `tools/voices/record.py`
  (free VoxCPM2 model; the voices are invented from the descriptions in `cast.json`, nobody's real voice is copied)

### Pause menu and adding players

`world/pause.js` opens from the Menu button, Escape or Start. **Add player** opens a room (`Invite` in `station.js`) and shows its QR code; whoever scans it picks a face and drops into the level or town already on screen. To make that possible, solo levels run through `solo()` in `together.js`: the co-op code with nobody on the other end, until `adopt()` swaps in the real room. The host's menu pauses a level for everybody; a friend's menu, and town, keep going. Todd's House has its own page, so adding a player there starts the shared version from the beginning.

### Build number

Raise it with every release, in `world/version.js` and on the title screen in `index.html`. The fire station refuses to mix phones with different builds.

# Kids Zone

A cooperative arcade for young players (about ages 3 to 6) and a grown-up, played on a TV with real shots.

## Design rules

- Every contact is a win. No fail states, no timers, no losing. A miss is "Try again!", never a penalty.
- Rewards are relative to the player's own recent hits, never fixed yardage.
- Pre-reader first: big pictures and sound. Words drawn on the game canvas are short (4 words or fewer, no
  yardage). Spoken headlines carry no numbers with units; those go in the parent-facing subline.
- Coaching cues are imagery cues of 8 words or fewer, never body mechanics ("Stand like a goalie!").
- Game logic is pure and deterministic (testable in Node). Rendering only draws state.
- Strict CSP: no inline handlers or scripts, no network assets.
- Isolation: no Kids Zone shot, from a kid or a grown-up, reaches the swing database, calibration, GSPro
  auto-switch, the OBS overlays or the swing-replay pop-up, which also stays off the Kids Zone. A ball hit
  just before leaving (or within a few seconds after) still counts as a Kids Zone shot, and club data
  re-sent for a practice or course shot hit just before entering stays with that shot.

## Players and turns

- 1 to 4 players, each a **Kid** or a **Grown-up**.
- Turn order rotates among the kids. A fast shot (45 mph ball speed or more) is credited to a grown-up.
  A slower shot is credited to the kid whose turn it is.
- "Tap when you putt" makes a grown-up take the next shot at any speed.
- Space is a manual nice hit, Shift+Space a super hit, for when the launch monitor misses a foam ball.

## Scoring

- A kid's shot is compared with the median of their last 10 hits (an age-based floor until 3 hits exist):
  1 star for any contact, 2 at or above the median, 3 ("mega") for a new personal best or 1.25x the median.
- A grown-up is scored on straightness only (within 2 degrees: 3 stars; within 5: 2).

## Games

| Game | What a hit does | Skill |
| --- | --- | --- |
| Rocket Launch | Flies the rocket as high as the hit compares with your own best | Goalie feet |
| Giant T-Rex | Knocks 1 or 2 hearts off the dinosaur | Smiley spotter |
| Hungry Monster | Feeds the monster snacks | Tick tock |
| Bowling | Kid lane with bumpers, long lane for grown-ups | Belly button aim |
| Fireworks | Colour by direction, size by effort. A grown-up lights the fuse, a kid sets off the show | Statue finish |

Each game is one file under `renderer/kidsGames/` that registers itself with `ShotLabKids.registerGame`. Add it
to `renderer/kidsGames/index.js` and add a `<script>` tag to `renderer/index.html`.

## The 3D range

When WebGL 2 is available the Kids Zone is a full-screen Three.js scene: a night-time neon driving range seen
from an upper-deck bay, with one original character per game, a picture-first HUD and a "Pick a game!" screen.
Each game has its own sky, light, horizon, target shapes, dressing and camera angle (`places.js`). Without WebGL the SVG page above is used unchanged, and it is also the grown-up panel
that slides in from the gear button in 3D, where `kidsParent.js` puts the few things a parent needs on top and
the rest under "More".

- **View only.** `renderer/kids3d/` gets a model plus one event per shot (`events.js`). It has no scoring, IPC,
  storage or network access.
- **Timing.** A hit bursts on the same frame it arrives, the ball lands in about 1.5 s and the game's payoff
  follows. A grown-up's shot flies longer, with a ground shadow, a landing ring and a camera that follows it
  down. A new shot finishes the running animation at once and never drops it (fireworks overlap instead).
- **Keys.** `1`-`5` pick a game (or arrows and `Enter` on the picker), `Space` / `Shift+Space` are manual hits,
  `H` returns to the picker and from there to the Start screen, `Home` goes straight to it, `T` opens
  Show / hide (Sound and Voice), `Esc` closes the panel.
- **Leaving by accident.** The X buttons, `Esc` and `K` leave only when held for about a second, with a ring
  that fills on screen. A tap just says "Hold to leave".
- **Faces stay clear.** Sparks, confetti, reward stars and rings are kept off a character's face
  (`keepout.js`); give a new character a `faceSphere`.
- **Sounds.** Synth recipes in `renderer/kidsSounds.js`, all through one bus that stays below about -7.5 dBFS.
  One hit sound per shot and no grade chime. Turning off Impact sound in Settings also mutes the hit.
- **Comfort.** No full-screen flashes, and firework bursts are at least 0.45 s apart however fast the balls
  come: at most two shows run at once, and a hit beyond that, or while the window is hidden, only scores.
  With the system's reduced
  motion setting the camera does not chase the ball, characters move less and particle counts drop.
- **Performance.** At most 60 fps and about 1440p worth of pixels, 30 fps when idle, stopped when the window is
  hidden. If frames keep running late it lowers resolution, then also drops shadows, thins particles and caps
  at 30 fps (`quality.js`). Everything is freed on exit, and a lost WebGL context is rebuilt when it returns.
- **Adding a game.** Besides the rules module, add a scene in `renderer/kids3d/scenes/` that registers
  `ShotLabKids3DScenes[id]`, its state in `events.js`, and the `<script>` tag. It needs a scene before it can
  be shown in 3D: an unknown id falls back to the rocket.

## Coach Card and badges

The side panel shows one skill to practise, a cue to say out loud, and what not to say. Press `B` when a kid
does it. Three successes earn a badge.

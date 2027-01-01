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
  auto-switch or the OBS overlays.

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

## Coach Card and badges

The side panel shows one skill to practise, a cue to say out loud, and what not to say. Press `B` when a kid
does it. Three successes earn a badge.

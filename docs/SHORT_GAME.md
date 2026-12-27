# Chips, pitches and partial wedges

A short shot is not a small full swing, so ShotLab does not grade it against full-swing windows.

## Which shots count as short

| Type | Rule (first match wins) |
|---|---|
| Putt | putter selected, or a slow, low ball with low spin: under 28 mph launching under 8°. With a wedge selected, also under 35 mph under 8° or under 55 mph under 4° |
| Full | ball speed far above what the club can do ("club label looks wrong"), club speed at 86% or more of full for the selected club, unless it launched 8° above that club's normal and went a short way (a lob), a topped iron or wood |
| Chip | carry under 20 yd (under 30 yd for irons and woods) |
| Pitch | wedge, carry under 55 yd |
| Partial | wedge, carry under 80 yd and clearly slower than a full swing |
| Full | everything else |

The type is judged against the club selected in GSPro (or confirmed), not the auto-detected one. Without a club read a
chunked full swing cannot be told from a pitch: it stays short, and an unusual launch or spin adds **Meant as a full
swing? Tap to change**. Until ShotLab has learned a slow player's speed, their short wedges may be typed as pitches.

The badge under the club picker shows the decision. **Chip / Pitch / Partial / Full** overrides it for that shot and
is kept; **Auto** hands it back. **Short game mode: on** treats new shots under 80 yd as short. Foam-ball mode and Kids
Zone are unchanged.

A shot carrying under 3 yd is a tap: shown like a putt but not saved, unless a wedge is selected, reported or confirmed (an auto-detected one does not count), Short game mode is on, you set the shot type, or the club was read at 40% of its full speed or more (or the ball looks topped). Kids Zone and foam-ball shots are not affected.
Taps already in history are hidden once, after a backup (`swings.sqlite.pre-tap-hide.bak`); **Shots > Restore Deleted** brings them back for good.

## What is graded

| Value | Grade |
|---|---|
| Offline | green within max(1.5 yd, 7% of carry), yellow within max(3 yd, 12%), else red |
| Start line | green within 4°, else yellow. Shown, not scored |
| Carry | only with a distance target (the 20-100 yd combine). Chips are never red |
| Launch, backspin, descent, smash, roll/carry | after 20 of your own shots with the same club, loft tag and type: green inside your usual range (10th to 90th percentile of the last 40), else yellow. Never red, not scored |
| Attack angle, speeds, path, face, spin axis, shaft lean | shown, not graded |

Score and strokes gained use offline, plus carry when there is a target; without a target there is no strokes
gained or "yards left". A thin or heavy read is a yellow note. A high launch with low smash is read as a lob, which
is not a fault. Full-swing faults (flip, cast, over-hold, dig, fat) are off.

Short shots stay in history but are left out of full-swing averages, trends, gapping and best shot. Confirming a club
trains calibration from any full-speed shot, unless you set that shot to chip, pitch or partial yourself.

**Loft tag** (GW 52, SW 54/56, LW 58/60): pick it next to the club to record which wedge you are using. It is stored
with each shot, moves that shot's loft and full-swing windows along the wedge specs, and keeps the two wedges'
histories apart.

## Why

- Good short shots vary a lot. Among tour players hitting a 30 yd pitch, launch and spin span very wide ranges
  ([Epson Tour data](https://sports.yahoo.com/golf/articles/3-keys-hitting-better-pitch-220327964.html)).
- Lie, mat, ball and a damp or dirty face move launch and spin by thousands of rpm
  ([Andrew Rice](https://www.andrewricegolf.com/andrew-rice-golf/2012/07/the-science-behind-superb-wedges-part-ii)).
- Chip technique legitimately changes launch, spin and attack angle
  ([TrackMan, The Chip Shot Code](https://www.trackman.com/blog/the-chip-shot-code)).
- What scores is where the ball finishes
  ([Shot Scope proximity data](https://www.golfmonthly.com/features/short-game-2026-amateur-data),
  [Broadie, strokes gained](http://www.columbia.edu/~mnb2/broadie/Assets/strokes_gained_pga_broadie_20110408.pdf)).

The offline, carry and strike cut-offs are working choices, not published norms. A baseline describes what is usual
for you, not what is correct.

## Stored history

At the first start, older shots are classified from their raw data (`engine/shotTypeHistory.js`). The database is
copied to `swings.sqlite.pre-shot-types.bak` first. Full shots only gain a type; short shots also get their score
and verdicts regraded. A type you chose is never overwritten. Shots saved by an older ShotLab (after going back a
version) are brought up to date at the next start of the newer one.

`swings.sqlite.pre-roll-model.bak`, made before totals were first recomputed, is the true original
(`pre-shot-types.bak` already has the new totals). Neither is ever overwritten. To restore it:

1. Close ShotLab.
2. In its `data` folder, delete `swings.sqlite-wal` and `swings.sqlite-shm` if they are there.
3. Copy `swings.sqlite.pre-roll-model.bak` over `swings.sqlite`.

Shots hit after the backup was made are not in it. A current ShotLab updates the restored history again.

# ShotLab

**Golf launch monitor analytics on your desktop.** Every shot becomes plain-English red / yellow / green coaching:
shot shape, delivery faults, strike, strokes gained and dispersion. Add a 3D practice arcade, swing-video replay and
11 transparent OBS overlays for streaming. ShotLab runs offline, keeps your history in a local SQLite file, and takes
shots from any launch monitor connector.

<p align="center">
  <img src="docs/media/hero_chase_flight.webp" alt="ShotLab Game Lab: a drive followed by the chase camera on Bayshore Dogleg" width="900">
</p>

| **Practice cockpit** | **Session plan** |
| :---: | :---: |
| ![Practice cockpit: live metrics, shot shape, club detector, delivery coach, strike map](docs/media/practice_cockpit.webp) | ![Plan: readiness check, swing cues and a coached session plan](docs/media/plan.webp) |
| **Review: strokes gained & root causes** | **My Bag: 14-club gapping** |
| ![Review: cruise-speed frontier and causal root-cause attribution](docs/media/review.webp) | ![My Bag: carry ladder, gaps and overlaps per club](docs/media/my_bag.webp) |
| **Game Lab: 3D tee shot** | **Game Lab: family scramble** |
| ![Game Lab Track A: 3D tee view on Sawgrass Island](docs/media/gamelab_tee.webp) | ![Game Lab Track A: two-player family scramble with chase camera](docs/media/gamelab_scramble.webp) |
| **Game Lab: live bridge inspector** | **Game Lab: GSPro course prep** |
| ![Game Lab Track B: bridge, shot source and UE5 telemetry frame](docs/media/gamelab_track_b.webp) | ![Game Lab Track C: 66-course library, OPCD build checklist and wedge plan](docs/media/gamelab_track_c.webp) |
| **Kids Zone** | |
| ![Kids Zone: cooperative family games kept out of your stats](docs/media/kids_zone.webp) | |

*Screenshots use a demo session pushed through the ingest endpoint.*

---

## What it does

| | |
| --- | --- |
| **Every shot, explained** | Carry, start line and curve with a red / yellow / green grade, the shot shape by name, how you delivered the club (flip, cast, hold-off), where you struck the face, and how many yards that cost. |
| **What to fix next** | Spots repeat faults across shots and points you at a drill from the built-in Drills Hub. |
| **Know your bag** | Carry gaps and overlaps for all 14 clubs, plus a wedge yardage card you can print. |
| **Review a session** | Trends across sessions, strokes gained, where your shots land (with a recommended aim), warm-up and fatigue curves, and which swing feel actually worked. |
| **Learns your clubs** | Guesses the club from the ball flight, gets better as you confirm, and can switch GSPro's club for you. |
| **Quiet nights** | A foam-ball mode that grades only what foam balls measure honestly (start line, path, attack angle). |
| **Play** | A 3D nine-hole course, closest-to-the-pin, a family scramble, Kids Zone games and a short-game suite, all kept out of your practice stats when they should be. |
| **Swing video** | Down-the-line and face-on replays after each shot, with P1–P10 positions and tempo (needs a companion that records video). |
| **Stream it** | 11 transparent OBS overlays: tracer, metrics strip, dispersion, club, challenge scorebug and more. |

---

## Download

Get the latest build from **[Releases](https://github.com/JFinchy/shotlab/releases/latest)**. No Node.js or terminal needed.

The builds are not code-signed, so the first launch is blocked:

- **Windows:** if SmartScreen appears, click **More info**, then **Run anyway**.
- **macOS:** open ShotLab once, then go to **System Settings → Privacy & Security** and click **Open Anyway**.
- **Linux:** run `chmod +x ShotLab-*.AppImage`, then open it.

A downloaded build keeps your history in the `shotlab/data` folder of your application data (`%APPDATA%` on Windows,
`~/Library/Application Support` on macOS, `~/.config` on Linux). It does not update itself: download a newer release
and install over the old one. To run from source instead, follow Quick start.

---

## Quick start

You need [Node.js](https://nodejs.org/) 20 or newer (the tests are run on Node 22).

```bash
git clone https://github.com/JFinchy/shotlab.git
cd shotlab
npm install     # installs Electron
npm start
```

ShotLab was built for a Windows sim rig, but the Electron app runs on macOS and Linux too. GSPro club switching and
swing video need the optional companion bridge (below).

**No launch monitor handy?** Pick one of the 16 built-in shot archetypes in the top bar (Snap Hook, Push Slice,
Flipping Floater, Early Cast, Toe / Heel / Thin / Fat strikes, Tour Push Draw, Pure Compression, ...) and click
**Test Shot**. Demo shots are kept out of your stats.

## Start screen

ShotLab opens by asking what you are doing today: Practice, Work on my swing, Play the course, Family scramble,
Kids Zone or Short game. Your last choice is already selected, so **Enter** gets you going. If a ball is hit while the
screen is up, the highlighted activity starts and the shot is recorded as usual. Just looking through the tiles
changes nothing.

- The course and the scramble each keep their own round: switching tiles brings it back where it was. **New round** on
  the tile starts over, after asking once.
- A view picked in the big screen's **Playlist** drawer stays that activity's default.

- Each activity remembers what goes on the TV and its sound, voice, foam-ball and replay switches. A tile shows the six
  used most, with the rest behind **More**. Flip a chip to change it for today; **Save as my default** keeps it. What you
  set in **Settings** stays set.
- **Play the course** and **Family scramble** start on the big screen and stay on the course, with the last shot's card.
  The course names who is up and where they are aiming; the arrow keys aim, **Enter** goes to the next hole, **I**
  replays the last shot. **Short game** starts on the desktop view, where its target and grade are.
- **Z** takes back the last shot. On the course it takes back the stroke as well (turn, score and lie), and
  **Restore** on the notice puts it back.
- **H** (or **Home**, or the logo) brings the screen back. **T** opens **Show / hide**, the same switches while you play.
  Inside a Kids Zone game, **H** goes to its game picker first; **Home** always comes straight here.
- Arrow keys, **Enter** and the number keys do everything, with a mouse as an alternative.
- It stays out of the way if ShotLab restarts mid-session, and **Show when ShotLab opens** turns it off at launch.
- The big screen is made to be read from the mat: a few large numbers per view, with the control bars fading out until
  the mouse or a key is used.

## Getting shots in

Any one of these works:

- **Your connector pushes them.** POST each shot as JSON to `http://127.0.0.1:8766/api/ingest/shot`, in ShotLab's
  shot format or GSPro OpenConnect v1. Re-sending the same `ts` updates that shot, e.g. when club data arrives late.
  [`docs/SHOT_INGEST.md`](docs/SHOT_INGEST.md) has the fields, a curl example, the responses and the security rules
  (loopback only; web pages can't inject shots).
- **A companion bridge streams them.** ShotLab follows a local bridge's server-sent events at
  `http://127.0.0.1:8765/api/events` and reconnects on its own. The bridge can also report rig health, hotkeys,
  the selected GSPro club and swing-video replays. SimWatch, the author's sim-rig watchdog, is one; the contract is
  in the same doc.
- **CSV import.** **FSX CSV** in the top bar imports an FSX Pro / FSX 2020 session, or watches FSX 2020's last-shot
  CSV live.

### Ports, data and the companion folder

| What | Default | Change it with |
| --- | --- | --- |
| ShotLab's local server (ingest, OBS overlays, health) | `127.0.0.1:8766` | `SHOTLAB_OBS_PORT` |
| Companion bridge ShotLab connects to | `127.0.0.1:8765` | `SIMWATCH_PORT` |
| Your shot history and settings | `data/` (`swings.sqlite`, `state.json`; git-ignored) | |
| Drills Hub data and swing-video folders | `companion/` (ships with the Drills Hub data) | `SHOTLAB_COMPANION_ROOT` |

ShotLab reads the Drills Hub (`drills/drills_data.js`) and swing video (`Swings/`) from a companion folder: the one
`SHOTLAB_COMPANION_ROOT` points at, else the parent folder when ShotLab sits inside a SimWatch checkout, else the
bundled `companion/`. It never reads unrelated folders next to it.

### Windows Sim Rig Setup & One-Click Updates

On a dedicated sim rig where you never edit code, install once and update straight from inside the app:

```bat
git clone https://github.com/JFinchy/shotlab.git
cd shotlab
install_rig_shortcut.bat
```

- **Desktop & Start Menu launcher:** `install_rig_shortcut.bat` installs Electron once and creates a **ShotLab** shortcut (runs `launch_shotlab.bat` cleanly without leaving a black CMD window open; auto-detects a sibling `sim-watch` / `SimWatch` folder if present).
- **In-app 1-click updates:** On startup, ShotLab checks `origin/main` in the background. When new commits are available, click **`⬆ Update`** in the top bar (or open **Settings → Rig Updater**) to inspect incoming commits, run `git pull --ff-only`, refresh dependencies if needed, and restart ShotLab automatically. If a standalone SimWatch checkout sits beside ShotLab, the same modal updates both.
- **Data safety:** Your swing database (`data/swings.sqlite`) and settings (`data/state.json`) are git-ignored and untouched by updates, and tracked-file dirtiness guards prevent accidental overwrites.
- **Command-line option:** `launch_shotlab.bat --update` pulls `origin/main` before launch; `launch_shotlab.bat --console` keeps terminal output visible for troubleshooting.

### Tests

```bash
npm test        # node --test tests/*.test.js
```

### Total distance

When the monitor sends no total, ShotLab adds a modelled roll fitted to 71 Foresight Premier shots. Carry is never
changed; saved shot history is brought onto the current model. Details and limits:
[`docs/FLIGHT_MODEL.md`](docs/FLIGHT_MODEL.md#roll-after-carry).

### Chips and pitches

Short shots are typed automatically (chip, pitch, partial), graded on line (and distance when there is a target),
compared with your own usual launch and spin, and kept out of full-swing averages. Rules and sources:
[`docs/SHORT_GAME.md`](docs/SHORT_GAME.md).

## Streaming overlays for OBS

While ShotLab is open, it serves **100% transparent, real-time OBS Studio Browser Source widgets** at `http://127.0.0.1:8766` (no chroma-keying needed; no `backdrop-filter` artifacts in OBS CEF).

In OBS Studio: **Sources → + → Browser**, paste a URL below, and set the recommended dimensions:

| Widget | URL | Recommended Size | Best For |
|---|---|---|---|
| **Full Broadcast Lower-Third HUD** | `http://127.0.0.1:8766/obs/overlay.html?widget=hud` | `1280 × 156` | Full-width bottom broadcast HUD on stream |
| **Shot Shape & Flight Badge** | `http://127.0.0.1:8766/obs/overlay.html?widget=shape` | `320 × 170` | Corner curved-flight graphic + shot shape name |
| **R / Y / G Key Metrics Strip** | `http://127.0.0.1:8766/obs/overlay.html?widget=metrics` | `960 × 105` | Clean 8-tile color-coded metrics bar |
| **Coach Diagnosis & Miss-Hit Card** | `http://127.0.0.1:8766/obs/overlay.html?widget=diagnosis` | `440 × 190` | Release fault + clubface strike + max carry |
| **Compact Corner PiP Stack** | `http://127.0.0.1:8766/obs/overlay.html?widget=compact` | `330 × 420` | Stacking beside your Kinovea DTL+FO PiP |
| **Club Auto-Detector Pill** | `http://127.0.0.1:8766/obs/overlay.html?widget=club` | `280 × 92` | Minimal club + confidence badge |
| **3D-Perspective Broadcast Shot Tracer** | `http://127.0.0.1:8766/obs/overlay.html?widget=tracer` | `640 × 360` | Animated 3D shot tracer arc + floating Carry/Apex/Curve/Speed pill |
| **Live Dispersion Radar** | `http://127.0.0.1:8766/obs/overlay.html?widget=dispersion` | `360 × 310` | Live 2D dispersion scatter, 80% ellipse, width & Avg SG |
| **Session & Active Feel Broadcast Ticker** | `http://127.0.0.1:8766/obs/overlay.html?widget=ticker` | `1280 × 48` | Ultra-clean single-line session stats, active feel/mode & DB total |
| **Challenge Arena Live Bug** | `http://127.0.0.1:8766/obs/overlay.html?widget=challenge` | `360 × 160` | Live Start Line Gate / 3-Shot Window / Pressure 5 scorebug |
| **A/B Active Feel Verdict Card** | `http://127.0.0.1:8766/obs/overlay.html?widget=verdict` | `420 × 170` | Real-time Active Feel comparison & shot quality badge |

Add `&autohide=12` to any URL if you want the widget to fade out automatically 12 seconds after each shot.

---

## In depth

Click a heading to expand it.

<details>
<summary><b>Game Lab, Kids Zone and video replay</b></summary>

- **Track A (`ShotLab Links 3D Live`):** Nine-hole Three.js WebGL arcade + automatic 2.5D Canvas fallback, shot-axis Chase camera with 600ms landing hold & smooth polar orbital crane turn, 4-player Family Scramble with age-scaled tees, CTP-10, dry drop zones, and SQLite quarantine.
- **Track B (`Unreal 5.8/5.9 MCP Bridge`):** Live inspector for the companion bridge (`:8765` SSE, shot-source status, GSPro club, rig state) plus a UE5 telemetry frame. The Unreal plugin and course scripts it mentions live in the companion repo, not in ShotLab.
- **Track C (`GSPro Course OPCD Prep`):** 66-course / 8-category Drills Hub library, 5-stage OPCD v4 build tracker, 40–108y Wedge Matrix hole plan, and schema-validated course draft generator.
- **Kids Zone (`[K]`) & Short Game ≤100y Suite:** Cooperative *Rocket Launch / Giant T-Rex / Hungry Monster / Bowling / Fireworks* for kids and grown-ups, with personal scaling and skill badges ([docs/KIDS_ZONE.md](docs/KIDS_ZONE.md)), kept out of practice stats by a 4-layer SQLite firewall. Plus Putting Gate, Fiberbuilt Mat-Fat Detector, and calibrated 4-clock Wedge Matrix.
- **P1–P10 Swing Video Replay:** In-app H.264 proxy playback with P1–P10 phase scrubbing/editing and a non-activating `TopMost` Replay Overlay (`http://127.0.0.1:8766`).

</details>

<details>
<summary><b>Your shot history (local SQLite)</b></summary>

- Every real and quiet-mode swing is persisted locally in `data/swings.sqlite` (using Node's built-in `node:sqlite`, with automatic JSON fallback if unavailable).
- Powers **multi-session trend sparklines** (Score, Smash, Carry, Strokes Gained, Fault %), **Warmup & Fatigue Curves** (shots 1–10 vs 11–25 vs 26–45 vs 46–70 vs 71+), and a **14-Club Bag Gapping & Stopping-Power** audit (with overlap and dead-zone gap alerts).

</details>

<details>
<summary><b>How club detection works</b></summary>

- Combines your personal **Empirical Bayes Gaussian bag profile** (`data/state.json`) with **Markov session stickiness** (recognizing block practice on one club) and a **Partial-Swing / Knockdown Guard** so intentional 75% wedge shots or punch outs don't falsely misclassify as a different club or trigger erroneous GSPro club switches.
- **Confirm once, label the run:** confirming a club relabels nearby unconfirmed shots in the same session as *inferred* (earlier shots and the ones that follow). A hidden-Markov sequence model (`engine/clubSequence.js`) treats the same club as likely next and a one-club change as rare, since most golfers jump 2+ clubs. Inferred labels get a small *inferred* badge, **↶ Undo** on a confirmation reverts them, and they never train your profile: only clubs you confirm do.

</details>

<details>
<summary><b>Quiet / foam-ball mode</b></summary>

- Switch Practice Mode to **Quiet / Foam Ball (`almost`)** for late-night practice without waking the house.
- Automatically excludes invalid foam-ball carry, ball speed, spin, and smash from grading and Strokes Gained — coaching strictly on the **BLP 1-dot metrics that stay accurate**: **Start Line (HLA ±1.5° gate)**, **Club Path**, **Angle of Attack**, and **Estimated Face-to-Path**.

</details>

<details>
<summary><b>Swing feels and the Drills Hub</b></summary>

- Tag shots with your **Active Swing Feel** (from the Drills Hub data, synced with the companion bridge when one is running) and let ShotLab run an **A/B Feel Verdict** proving with real BLP data which feel produces the highest Score, Smash, Strokes Gained, and tightest 80% dispersion width.
- Automatically detects **fault streaks** (e.g., repeated Flipping Floaters or Over-Hold blocks) and surfaces targeted **Drills Hub** fixes inline.

</details>

<details>
<summary><b>Strokes gained and dispersion</b></summary>

- Computes per-shot **Strokes Gained: Off-the-Tee (OTT)** for woods and **Strokes Gained: Approach (APP)** for hybrids/irons/wedges against your selected tier (`Scratch`, `Low HCP`, `Mid HCP`) and PGA Tour baselines.
- Renders a **2D Bird's-Eye Dispersion Plot** with rotated **80% confidence ellipse**, score-coded shot dots, mean landing crosshair, **DECADE recommended aim offset** (when lateral bias ≥ 3 yds), and **root-cause stroke-leak rankings** by delivery fault.

</details>

<details>
<summary><b>Kinovea video compare and My Go-To swings</b></summary>

- Links incoming DTL & Face-On Kinovea clips to each shot record in SQLite (clips come from the companion's `Swings/Sessions/` folders).
- Side-by-side **Compare vs. Best** playback pairs your current swing against your highest-scoring club benchmark, and lets you promote any pure swing to **My Go-To** for permanent reference.

</details>

<details>
<summary><b>Audio caddie, tempo metronome and Mat Glance</b></summary>

- **Audio Caddie** (`renderer/audio.js`): Zero-dependency **Web Audio impact sound and R/Y/G grade chimes** (two separate switches) plus concise **Web Speech eyes-free callouts** (cancels stale utterances so callouts never back up; adapts automatically to Quiet Mode start-line/path readouts vs. full-flight carry/smash/cue readouts).
- **Tour Tempo 3-Tone Cadence Metronome**: Built-in Web Audio 3-beat trainer (Takeaway `440 Hz` → Top `660 Hz` → Impact `988 Hz`) with **`24/8` Tour (3:1)**, **`27/9` Smooth (3:1)**, **`21/7` Brisk (3:1)**, and **`18/9` Short Game (2:1)** presets.
- **Mat Glance**: High-contrast, large-type full-screen view designed to be read from the hitting mat without stepping back to the desk.

</details>

<details>
<summary><b>Getting club detection to 90%+ and GSPro auto-switch</b></summary>

1. Open **⚙ Settings** and enter your approximate **Baseline Driver Club Speed** (e.g., `98` mph).
2. Hit 3–5 shots per club in your bag. After each shot, click **✓ Confirm [Club]** if ShotLab guessed right, or click the actual club button in the **Actually hit:** strip.
3. ShotLab updates your personal **Empirical Bayes Gaussian profile** (`data/state.json`), combines it with **Markov Stickiness** and the **Partial-Swing Guard**, and tracks your rolling **Exact Accuracy**, **±1 Club Accuracy**, and **≥85% Confidence Accuracy**.
4. Once calibrated (3+ shots per club), click **⇄ Sync GSPro** to test club switching, or check **Auto-Switch** to automatically send GSPro's `I` (club up) / `K` (club down) keys through the companion bridge (`POST /api/gspro/club`; needs a bridge running on the GSPro PC) whenever confidence crosses your threshold (default **90%**). Auto-switch automatically pauses during Quiet Mode and partial/short-game swings.

</details>

<details>
<summary><b>Measured vs. estimated numbers</b></summary>

Every metric tile is explicitly badged so you always know what came directly off the Launch Pro cameras vs. what ShotLab calculated:

- **`BLP` (Measured):** Ball Speed, VLA, HLA, Backspin, Spin Axis, Club Speed, Smash Factor, Club Path, Angle of Attack.
- **`PHYS` (3D Aerodynamic Physics):** Carry (when LM omits it), Total Distance, Rollout, Apex, Descent Angle, Curve, Offline, 3D Tracer points, and Center-Strike / Speed-Ceiling counterfactuals.
- **`EST` (Inferred with Hover Rationale):** Face-to-Target & Face-to-Path (D-Plane ball flight laws), Dynamic Loft & Shaft Lean (vertical D-Plane), Flipping/Casting/Over-Hold diagnosis, and Toe/Heel/Thin/Fat strike map (Smash drop + D-Plane Gear Effect residual).

</details>

<details>
<summary><b>When the club isn't read</b></summary>

The Launch Pro reads club speed, smash, path and attack angle from the club sticker. When it misses, ShotLab never invents those numbers:

- **Shown as missing:** club speed, smash, path, AoA and face-to-path tiles show `—` (tagged `NO READ`), and a yellow **No club read** notice explains what's estimated. Zero placeholders some connectors send instead are treated as missing, so a fake `0.0°` path never grades green.
- **Still estimated from ball flight:** carry, apex, curve and shot shape (pure ball physics), face-to-target from start line (`EST`), and delivery faults from launch & spin with the club's typical attack angle assumed. These are labelled **"(ball-flight estimate)"** at reduced confidence.
- **Not claimed:** "Pure Compression"-style verdicts (shown instead as "Launch & Spin On Window") and a clean strike (shown as **Strike not measured**, with `?` on the clubface map).
- **Club:** graded against the club selected in GSPro, because guessing the club from ball flight alone can't tell a different club apart from a mishit with this one. GSPro Auto-Switch never fires on these shots.
- **Session:** the average score uses full reads only, and the session chip shows `Club read N/M`, a quick sign the sticker needs replacing.

</details>

<details>
<summary><b>Swing replay and video: how it works</b></summary>

This needs a companion bridge that records video (SimWatch does). Kinovea is capture-only; the companion files each swing, makes a browser-playable H.264 **proxy** with the slow
motion baked in (`Swings/Sessions/<date>/proxy/<same stem>.mp4`) and decides **when** to replay. ShotLab
**shows** it. Contract: SSE `proxy` / `replay` events on the bridge (`:8765/api/events`).

- **Replay overlay** (`replayOverlay.js`, `renderer/replay.*`): one frameless window created hidden at startup
  and reused. On `replay` `show` it plays DTL | FO proxies side by side (muted, started together once both can
  play, looped together), with a metrics strip (club, carry, ball speed, path, face-to-path, shot shape, top
  border in the shot's grade colour). `mode: "compare"` shows your proxy | the reference proxy for one angle.
  `hide` hides it; unpinned replays also auto-hide after `show_sec + 5 s` in case `hide` is lost; `pin` keeps it.
- **Never steals focus:** `focusable: false`, `skipTaskbar`, shown only with `showInactive()`, always-on-top
  (`screen-saver` level) only while visible, mouse pass-through unless *Overlay accepts mouse clicks* is on,
  hidden (never closed). The main window is never shown/focused by shots or bridge events; a second launch only
  focuses it when it is an explicit launch (not SimWatch's supervisor, `SHOTLAB_LAUNCHED_BY=simwatch`).
- **Settings → Swing Replay Overlay:** on/off, position (Top 80% over GSPro / Full screen / bottom-right PiP 40%),
  opacity, accept clicks, metrics strip, and **Test replay** (shows the selected shot's proxies for 6 s).
- **Shot video on Live Telemetry:** the *Shot Video* panel (collapsible, above the Session Shot Tape) follows the
  selected shot: click any tape entry to see its DTL | FO proxies with play/pause, ±1 frame, 0.25/0.5/1×, loop,
  *Open original in Kinovea* and *Show in folder*. It reads "Video processing…" until the proxy lands and falls
  back to the original clip (with a note) when only originals exist. The Review → Video Compare tab also prefers
  proxies.
- **Swing positions (P1-P10) + tempo:** the Shot Video panel reads the companion's
  `Swings/Sessions/<date>/phases/<stem>.json` (`swingPhases.js`): P-buttons seek each angle to its own frame
  (`frame / fps * slowmo` in the proxy), a stills strip and the P-sequence contact sheet (served from
  `/media/<date>/phases/<name>.jpg`, JPEG only), tempo in the panel and the replay metrics strip. *Set at this frame*
  posts the source frame to the bridge (`POST :8765/api/phases`), which re-saves the stills and logs a training label.
  SSE `phases` marks the shot so the panel refreshes in place (the videos keep their position).
- **Persistence:** proxy links are stored in a separate `shot_proxies` table (same `data/swings.sqlite`; or
  `data/proxies.json` without node:sqlite) and also discovered from `shots.jsonl` `proxies` or by the naming
  convention, so history works without the events.
- **Health:** `GET :8766/api/health` includes `"replay": {"visible", "ts", "since"}`, so a companion can check the overlay.
- **Media serving:** `/media/<date>/proxy/<name>` (basenames only) and `/refmedia/<pros|goto|sessions>/...` for
  compare references (absolute paths are accepted only inside `Swings/Pros`, `Swings/My-Go-To`, `Swings/Sessions`).

</details>

<details>
<summary><b>FSX Pro / FSX 2020 CSV import</b></summary>

Click **FSX CSV** in the top bar to:
- **Import** a saved FSX Pro / FSX 2020 CSV session, or
- **Watch** FSX 2020's `LastShot.csv` / `shots.csv` live for real-time analysis without GSPro running.

</details>

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), and come say hello in [Discussions](https://github.com/JFinchy/shotlab/discussions).

## Credits and licenses

- ShotLab: MIT, see [`LICENSE`](LICENSE).
- [three.js](https://threejs.org/) (bundled in `renderer/vendor/`): MIT, see `renderer/vendor/THREE.LICENSE.txt`.
- Windsor Golf Club course geometry (`renderer/courses/windsorGolfClub.js`): derived from OpenStreetMap data,
  © OpenStreetMap contributors, [Open Database License 1.0](https://www.openstreetmap.org/copyright).
- The flight model and how it was fitted: [`docs/FLIGHT_MODEL.md`](docs/FLIGHT_MODEL.md).

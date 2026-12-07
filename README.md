# ShotLab v5 Telemetry OS — Launch Monitor Analytics, 3D Game Lab, Video Replay & OBS Suite

ShotLab is a standalone **Electron desktop application** + **local OBS Studio Browser Source server** for golf launch monitor data. It doesn't care where the numbers come from: any connector can **push shots** to `POST http://127.0.0.1:8766/api/ingest/shot` (ShotLab shot JSON or GSPro OpenConnect v1), or ShotLab can follow a **companion bridge**'s event stream (`http://127.0.0.1:8765/api/events`, e.g. SimWatch), which adds rig health, hotkeys and swing-video replay. It was built and tuned on a **Bushnell Launch Pro** (1-dot club data) feeding **GSPro**. The full contract is in [`docs/SHOT_INGEST.md`](docs/SHOT_INGEST.md).

It spans five live workspaces (**`01 Plan` · `02 Practice` · `03 Review` · `04 My Bag` · `05 Game Lab`**) plus **Kids Zone (`[K]`)** and **P1–P10 Swing Video Replay**, transforming raw 1-dot launch monitor data into plain-English **Red / Yellow / Green** coaching visuals, **named shot shapes** with RK4 3D curves, **Flipping / Casting / Over-Hold** delivery diagnostics, **inferred face strike (Toe / Heel / Thin / Fat / Flush)** maps, **Distance Left on the Table** counterfactuals, **Strokes Gained & 2D DECADE Dispersion**, **A/B Active Feel Lab**, **Short Game ≤100y Suite**, **Nine-Hole Three.js 3D Links Arcade + UE5/OPCD Tracks**, **P1–P10 H.264 Swing Video Inspector + TopMost Replay Overlay**, and **Context-Aware Club Auto-Detection** (`90%+` accuracy + GSPro auto-switch).

---

## Quick Start

1. Install **Node.js 20+ LTS** once on your sim PC if not already installed (`https://nodejs.org/`).
2. Start ShotLab: double-click **`run_shotlab.bat`** in the repo root (Windows), or run `npm install && npm start` inside `shotlab/`.
   - First run automatically runs `npm install` inside `shotlab/` to install Electron.
   - Subsequent runs open the ShotLab desktop cockpit immediately.
3. Get shots in, any one of these:
   - **Your connector pushes them:** POST each shot to `http://127.0.0.1:8766/api/ingest/shot` (see [`docs/SHOT_INGEST.md`](docs/SHOT_INGEST.md) for the JSON, a curl example and the responses).
   - **A companion bridge** on `:8765` (SimWatch on the author's rig) streams them; ShotLab connects and reconnects on its own.
   - **CSV import** from the top bar.

> **No sim rig handy?** ShotLab works completely offline too — pick any of the **16 built-in Bushnell Launch Pro shot archetypes** in the top bar (Snap Hook, Pull Hook, Push Slice, Flipping Floater, Early Cast, Over-Hold Block, Toe/Heel/Thin/Fat strikes, Tour Push Draw, Pure Compression) and click **▶ Test Shot**.

---

## What's New in ShotLab v5 Telemetry OS

### 0. 05 Game Lab (3 Tracks), Kids Zone & P1–P10 Video Replay
- **Track A (`ShotLab Links 3D Live`):** Nine-hole Three.js WebGL arcade + automatic 2.5D Canvas fallback, shot-axis Chase camera with 600ms landing hold & smooth polar orbital crane turn, 4-player Family Scramble with age-scaled tees, CTP-10, dry drop zones, and SQLite quarantine.
- **Track B (`Unreal 5.8/5.9 MCP Bridge`):** Live SSE `:8765` + shot-source status inspector and `unreal/ShotLabSimWatch/` `< 0.001 cm` RK4 parity monitor.
- **Track C (`GSPro Course OPCD Prep`):** 66-course / 8-category Drills Hub library, 5-stage OPCD v4 build tracker, 40–108y Wedge Matrix hole plan, and schema-validated course draft generator.
- **Kids Zone (`[K]`) & Short Game ≤100y Suite:** Cooperative *Volcano Rocket Launch / Giant T-Rex / Hungry Monster / Strike Bowling* isolated by a 4-layer Dad-Stats SQLite firewall, plus Putting Gate, Fiberbuilt Mat-Fat Detector, and calibrated 4-clock Wedge Matrix.
- **P1–P10 Swing Video Replay:** In-app H.264 proxy playback with P1–P10 phase scrubbing/editing and a non-activating `TopMost` Replay Overlay (`http://127.0.0.1:8766`).

### 1. Local SQLite Swing Pattern Database (`shotlab/data/swings.sqlite`)
- Every real and quiet-mode swing is persisted locally in `shotlab/data/swings.sqlite` (using Node's built-in `node:sqlite`, with automatic JSON fallback if unavailable).
- Powers **multi-session trend sparklines** (Score, Smash, Carry, Strokes Gained, Fault %), **Warmup & Fatigue Curves** (shots 1–10 vs 11–25 vs 26–45 vs 46–70 vs 71+), and a **14-Club Bag Gapping & Stopping-Power** audit (with overlap and dead-zone gap alerts).

### 2. Context-Aware Club Brain (Markov Stickiness + Partial-Swing Guard)
- Combines your personal **Empirical Bayes Gaussian bag profile** (`shotlab/data/state.json`) with **Markov session stickiness** (recognizing block practice on one club) and a **Partial-Swing / Knockdown Guard** so intentional 75% wedge shots or punch outs don't falsely misclassify as a different club or trigger erroneous GSPro club switches.

### 3. Kids-Asleep / Quiet Mode (Almost Golf Balls)
- Switch Practice Mode to **Quiet / Foam Ball (`almost`)** for late-night practice without waking the house.
- Automatically excludes invalid foam-ball carry, ball speed, spin, and smash from grading and Strokes Gained — coaching strictly on the **BLP 1-dot metrics that stay accurate**: **Start Line (HLA ±1.5° gate)**, **Club Path**, **Angle of Attack**, and **Estimated Face-to-Path**.

### 4. Active Feel Lab & Drills Hub Bridge
- Tag shots with your **Active Swing Feel** (synced with SimWatch's Drills Hub) and let ShotLab run an **A/B Feel Verdict** proving with real BLP data which feel produces the highest Score, Smash, Strokes Gained, and tightest 80% dispersion width.
- Automatically detects **fault streaks** (e.g., repeated Flipping Floaters or Over-Hold blocks) and surfaces targeted **Drills Hub** fixes inline.

### 5. Strokes Gained (Broadie) & 2D DECADE Dispersion
- Computes per-shot **Strokes Gained: Off-the-Tee (OTT)** for woods and **Strokes Gained: Approach (APP)** for hybrids/irons/wedges against your selected tier (`Scratch`, `Low HCP`, `Mid HCP`) and PGA Tour baselines.
- Renders a **2D Bird's-Eye Dispersion Plot** with rotated **80% confidence ellipse**, score-coded shot dots, mean landing crosshair, **DECADE recommended aim offset** (when lateral bias ≥ 3 yds), and **root-cause stroke-leak rankings** by delivery fault.

### 6. Synced Kinovea Video Compare & My-Go-To Promotion
- Automatically links incoming DTL & Face-On Kinovea clips to each shot record in SQLite.
- Side-by-side **Compare vs. Best** playback pairs your current swing against your highest-scoring club benchmark, and lets you promote any pure swing to **My Go-To** for permanent reference.

### 7. Audio Caddie, Tour Tempo Metronome & Mat Glance
- **Audio Caddie** (`renderer/audio.js`): Zero-dependency **Web Audio R/Y/G grade chimes** plus concise **Web Speech eyes-free callouts** (cancels stale utterances so callouts never back up; adapts automatically to Quiet Mode start-line/path readouts vs. full-flight carry/smash/cue readouts).
- **Tour Tempo 3-Tone Cadence Metronome**: Built-in Web Audio 3-beat trainer (Takeaway `440 Hz` → Top `660 Hz` → Impact `988 Hz`) with **`24/8` Tour (3:1)**, **`27/9` Smooth (3:1)**, **`21/7` Brisk (3:1)**, and **`18/9` Short Game (2:1)** presets.
- **Mat Glance**: High-contrast, large-type full-screen view designed to be read from the hitting mat without stepping back to the desk.

---

## Swing replay & video

Kinovea is capture-only; SimWatch files each swing, makes a browser-playable H.264 **proxy** with the slow
motion baked in (`Swings/Sessions/<date>/proxy/<same stem>.mp4`) and decides **when** to replay. ShotLab
**shows** it. Contract: SSE `proxy` / `replay` events on the SimWatch bridge (`:8765/api/events`).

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
- **Swing positions (P1-P10) + tempo:** the Shot Video panel reads SimWatch's
  `Swings/Sessions/<date>/phases/<stem>.json` (`swingPhases.js`): P-buttons seek each angle to its own frame
  (`frame / fps * slowmo` in the proxy), a stills strip and the P-sequence contact sheet (served from
  `/media/<date>/phases/<name>.jpg`, JPEG only), tempo in the panel and the replay metrics strip. *Set at this frame*
  posts the source frame to SimWatch (`POST :8765/api/phases`), which re-saves the stills and logs a training label.
  SSE `phases` marks the shot so the panel refreshes in place (the videos keep their position).
- **Persistence:** proxy links are stored in a separate `shot_proxies` table (same `data/swings.sqlite`; or
  `data/proxies.json` without node:sqlite) and also discovered from `shots.jsonl` `proxies` or by the naming
  convention, so history works without the events.
- **Health:** `GET :8766/api/health` includes `"replay": {"visible", "ts", "since"}` for `simwatch.py selftest`.
- **Media serving:** `/media/<date>/proxy/<name>` (basenames only) and `/refmedia/<pros|goto|sessions>/...` for
  compare references (absolute paths are accepted only inside `Swings/Pros`, `Swings/My-Go-To`, `Swings/Sessions`).

## OBS Studio Transparent Overlays (11 Broadcast Widgets)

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

## Reaching 90%+ Club Auto-Detection & GSPro Auto-Switching

1. Open **⚙ Settings** and enter your approximate **Baseline Driver Club Speed** (e.g., `98` mph).
2. Hit 3–5 shots per club in your bag. After each shot, click **✓ Confirm [Club]** if ShotLab guessed right, or click the actual club button in the **Actually hit:** strip.
3. ShotLab updates your personal **Empirical Bayes Gaussian profile** (`shotlab/data/state.json`), combines it with **Markov Stickiness** and the **Partial-Swing Guard**, and tracks your rolling **Exact Accuracy**, **±1 Club Accuracy**, and **≥85% Confidence Accuracy**.
4. Once calibrated (3+ shots per club), click **⇄ Sync GSPro** to test club switching, or check **Auto-Switch** to automatically send GSPro's `I` (club up) / `K` (club down) keys via SimWatch (`POST /api/gspro/club`) whenever confidence crosses your threshold (default **90%**). Auto-switch automatically pauses during Quiet Mode and partial/short-game swings.

---

## Measured vs. Inferred Metrics (Bushnell Launch Pro 1-Dot)

Every metric tile is explicitly badged so you always know what came directly off the Launch Pro cameras vs. what ShotLab calculated:

- **`BLP` (Measured):** Ball Speed, VLA, HLA, Backspin, Spin Axis, Club Speed, Smash Factor, Club Path, Angle of Attack.
- **`PHYS` (3D Aerodynamic Physics):** Carry (when LM omits it), Total Distance, Rollout, Apex, Descent Angle, Curve, Offline, 3D Tracer points, and Center-Strike / Speed-Ceiling counterfactuals.
- **`EST` (Inferred with Hover Rationale):** Face-to-Target & Face-to-Path (D-Plane ball flight laws), Dynamic Loft & Shaft Lean (vertical D-Plane), Flipping/Casting/Over-Hold diagnosis, and Toe/Heel/Thin/Fat strike map (Smash drop + D-Plane Gear Effect residual).

---

## When the Club Isn't Read (Sticker Missed)

The Launch Pro reads club speed, smash, path and attack angle from the club sticker. When it misses, ShotLab never invents those numbers:

- **Shown as missing:** club speed, smash, path, AoA and face-to-path tiles show `—` (tagged `NO READ`), and a yellow **No club read** notice explains what's estimated. Zero placeholders some connectors send instead are treated as missing, so a fake `0.0°` path never grades green.
- **Still estimated from ball flight:** carry, apex, curve and shot shape (pure ball physics), face-to-target from start line (`EST`), and delivery faults from launch & spin with the club's typical attack angle assumed. These are labelled **"(ball-flight estimate)"** at reduced confidence.
- **Not claimed:** "Pure Compression"-style verdicts (shown instead as "Launch & Spin On Window") and a clean strike (shown as **Strike not measured**, with `?` on the clubface map).
- **Club:** graded against the club selected in GSPro, because guessing the club from ball flight alone can't tell a different club apart from a mishit with this one. GSPro Auto-Switch never fires on these shots.
- **Session:** the average score uses full reads only, and the session chip shows `Club read N/M`, a quick sign the sticker needs replacing.

## FSX Pro / FSX 2020 CSV Support

Click **FSX CSV** in the top bar to:
- **Import** a saved FSX Pro / FSX 2020 CSV session, or
- **Watch** FSX 2020's `LastShot.csv` / `shots.csv` live for real-time analysis without GSPro running.

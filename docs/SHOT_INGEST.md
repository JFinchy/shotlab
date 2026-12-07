# Getting shots into ShotLab

ShotLab doesn't care which launch monitor or connector your numbers come from. It takes shots in two ways:

1. **Direct push.** Your connector POSTs each shot to ShotLab's local server. Nothing else needs to be running.
2. **Companion bridge.** ShotLab subscribes to a local bridge's event stream. The bridge sends shots, plus rig
   extras like health, hotkeys and swing-video replay.

Both feed the same pipeline: a pushed shot and a bridge shot are analyzed, stored and shown in exactly the same way.

The demo shots (top bar, **▶ Test Shot**) and **CSV import** also work with no connector at all.

---

## 1. Direct push: `POST /api/ingest/shot`

```
POST http://127.0.0.1:8766/api/ingest/shot
Content-Type: application/json
```

The port is ShotLab's local server port: `8766` by default, or set the `SHOTLAB_OBS_PORT` environment variable
(the saved `obsPort` in `data/state.json` is used otherwise). Each request carries one shot.

```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"ts":"2026-12-07T18:30:12.345Z","ball":{"speed":120.4,"vla":16.2,"hla":-1.1,"spin":6400,"spin_axis":3.5},"club_data":{"speed":87.9,"path":2.1,"aoa":-4.0,"face":0.6},"club":"7I"}' \
  http://127.0.0.1:8766/api/ingest/shot
```

### Who can call it

- The server listens on `127.0.0.1` only, and checks the `Host` header so DNS rebinding can't get through.
- Any request with an `Origin` header gets **403**. Browsers always send `Origin`, so no web page can inject
  shots. Local tools (curl, Python `requests`, Node `http`, a C# `HttpClient`) don't send it.
- The body must be `application/json` and at most 64 KiB.

### Body: ShotLab shot v1

| Field | Type | Required | Meaning |
|---|---|---|---|
| `ts` | string (≤ 64 chars) | recommended | Unique shot id; ISO-8601 time works well. Missing → ShotLab uses the arrival time. |
| `ball.speed` | number, mph | **yes** | Ball speed. Must be > 0. |
| `ball.vla` | number, ° | | Vertical launch angle. |
| `ball.hla` | number, ° | | Horizontal launch angle. |
| `ball.spin` | number, rpm | | Total spin. |
| `ball.spin_axis` | number, ° | | Spin axis tilt. |
| `ball.back_spin`, `ball.side_spin` | number, rpm | | Spin components. Used to fill in missing `spin` / `spin_axis`. |
| `ball.carry`, `ball.total` | number, yd | | From your launch monitor. Missing or 0 → ShotLab's flight model estimates it. |
| `club_data.speed` | number, mph | | Club speed. |
| `club_data.path` | number, ° | | Club path. |
| `club_data.aoa` | number, ° | | Angle of attack. |
| `club_data.face` | number, ° | | Face to target. |
| `club` | string | | Club in use, as a GSPro code (`DR`, `3W`, `7I`, `PW`, `PT`, …). If missing, ShotLab's club detection picks one. |
| `source` | string (≤ 40 chars) | | Label for where the shot came from. `demo` and `manual` are reserved and get replaced with `ingest`. |

Sign conventions follow GSPro OpenConnect v1, for a right-handed golfer: positive HLA = right of target,
positive path = in-to-out, positive spin axis = tilting right (fade/slice). Set Handedness in Settings for a left-handed golfer.

**Club data comes all or nothing.** Send `club_data: null`, or leave it out, when the club wasn't read. Don't
send zeros. If `club_data.speed` is missing or 0, ShotLab drops path, AoA and face too, so a placeholder 0.0°
never gets graded as a perfect strike.

### Body: GSPro OpenConnect v1

A connector that already speaks to GSPro can send the same JSON here unchanged:

```json
{
  "DeviceID": "My LM", "ShotNumber": 12, "APIversion": "1",
  "BallData": { "Speed": 148.2, "SpinAxis": -4.1, "TotalSpin": 2650, "HLA": 0.8, "VLA": 12.1 },
  "ClubData": { "Speed": 101.3, "AngleOfAttack": 2.4, "FaceToTarget": 0.2, "Path": -1.0 },
  "ShotDataOptions": { "ContainsBallData": true, "ContainsClubData": true }
}
```

Heartbeats (`IsHeartBeat: true` or `ContainsBallData: false`) are acknowledged and ignored. OpenConnect has no
`ts`, so add one if you want updates to work (see below).

### Updating a shot

Send the same `ts` with the same ball speed again, and ShotLab updates that shot instead of adding a new one.
Use this when club data arrives after the ball data. An update re-renders the overlays but never repeats
one-time actions, such as a GSPro club switch or Kids Zone stars.

### Responses

| Status | Body | When |
|---|---|---|
| 200 | `{ "ok": true, "route": "analysis", "id": "...", "ts": "...", "updated": false }` | Shot accepted. `route` is `analysis`, `kids` (Kids Zone is open) or `gamelab` (a Game Lab arcade round is open). |
| 200 | `{ "ok": true, "heartbeat": true }` | OpenConnect heartbeat |
| 400 | `{ "ok": false, "error": "..." }` | Not JSON, no ball data, ball speed ≤ 0, bad `ts` / `club_data` |
| 403 | | Request had an `Origin` header |
| 405 | | Not a POST |
| 413 | | Body over 64 KiB |
| 415 | | Not `application/json` |
| 422 | | Shot couldn't be analyzed, or matches a shot you deleted |

---

## 2. Companion bridge (SSE)

ShotLab connects to `http://127.0.0.1:<bridge port>/api/events` (port `8765` by default, or the
`SIMWATCH_PORT` environment variable) and reconnects whenever it drops. Every part of the bridge is optional except `shot`. With no
bridge running, ShotLab simply shows the bridge as offline.

### Events ShotLab reads

| Event | Payload | Effect |
|---|---|---|
| `shot` | A shot (ShotLab v1 or OpenConnect v1, same as above) | Analyzed like a pushed shot |
| `status` | `{ source, health, hotkeys, current_club, context, pipeline }` | Top-bar pills, rig status, synced practice context |
| `context` | `{ session_id, drill_id, feel_id }` | Syncs the active drill / feel |
| `club` | `{ club }` | The club currently selected in GSPro |
| `health` | `{ state, all_ok, failing[] }` | Rig health pill |
| `clip` | `{ ts, clip }` | Links a swing video file to a shot |
| `proxy`, `replay`, `phases` | see the main README, *Swing replay & video* | Swing video replay |

`status.source` reports the launch monitor feed: `{ "ok": true, "label": "Launch monitor", "detail": "…" }`.
ShotLab shows `label: OK` or `label: Idle` in the top bar and on Game Lab Track B, with `detail` as the tooltip.

### Requests ShotLab makes to the bridge

`GET /api/status`, `GET /api/shots` (today's shots on connect), `POST /api/context`, `POST /api/replay`,
`POST /api/gspro/club` and `POST /api/simulate-shot`. A bridge that doesn't implement one just returns 404,
and that feature stays off.

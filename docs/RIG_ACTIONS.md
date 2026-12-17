# Rig controls: host actions in ShotLab

ShotLab can show a **Rig controls** panel with one-click maintenance actions (run a health check, restart a
service, and so on). ShotLab has no actions of its own: a companion host advertises them over the same local
bridge used for [shot ingest](SHOT_INGEST.md), and ShotLab renders whatever the host sends. Labels,
descriptions and groups all come from the host at runtime.

If no host advertises actions, nothing changes in the UI.

---

## Enabling it

Set two environment variables before starting ShotLab:

| Variable | Meaning |
| --- | --- |
| `SIMWATCH_PORT` | Port of the host bridge on `127.0.0.1` (default `8765`). |
| `SIMWATCH_ACTION_TOKEN_FILE` | Path of a file the host keeps up to date with the shared secret sent with every action request. Without it the panel stays hidden, even when the bridge is up. |

If `SIMWATCH_ACTION_TOKEN_FILE` is not set (for example ShotLab was opened from a desktop shortcut instead of being
launched by SimWatch) and a SimWatch companion is detected (`SHOTLAB_COMPANION_ROOT` or the parent folder holds
`simwatch.py`), ShotLab falls back to the default file SimWatch writes, but only if it exists:
`%LOCALAPPDATA%\SimWatch\action_token` on Windows, `~/.simwatch/SimWatch/action_token` elsewhere. With no
companion detected, or no such file, the panel stays hidden.

The host (not ShotLab) owns the file and rewrites it with a fresh token whenever the host restarts. ShotLab reads
it lazily, caches the token, and on a `401` re-reads the file once and retries with the new token before giving up.
This is what lets a ShotLab that keeps running across a host restart keep working without being relaunched. If the
file is missing, empty or unreadable there is simply no token: no actions, no errors. After a `401` that survives the
re-read ShotLab retries a few times, three seconds apart (the host may not have published the new token yet).

The token is read by ShotLab's main process only. It is never put in a state snapshot, sent to the renderer or
logged. (Anything running as the same OS user can read the file, exactly as it could read an environment variable;
the file only adds that it survives a host restart.)

## Where it shows up

- The **Rig** pill in the top bar becomes clickable (and keyboard-focusable) when the host offers actions.
- **Settings > General & Rig** gets a **Rig controls** row that opens the same dialog.
- Both are hidden when there are no actions, or while the bridge is offline.

The dialog shows the current rig health, then the actions grouped by `group`. Actions with `confirm: true` show an
in-app confirmation step first. Running actions show a spinner and a disabled button. Results (a message plus
PASS / WARN / FAIL / INFO rows) appear under the action. If the bridge drops while the dialog is open it shows
"Reconnecting to rig..." and disables the buttons.

---

## Host protocol

All requests go to `http://127.0.0.1:<SIMWATCH_PORT>` from ShotLab's main process (Node `http`), so **no `Origin`
header is sent**. Hosts should reject requests that carry one, as with `/api/ingest/shot`.

Every request carries `X-SimWatch-Token: <token from SIMWATCH_ACTION_TOKEN_FILE>`.

### `GET /api/actions`

```json
{
  "actions": [
    {
      "id": "check-rig",
      "label": "Check rig",
      "description": "Run every health check and report the result.",
      "group": "Diagnostics",
      "confirm": false,
      "danger": false,
      "running": false,
      "enabled": true,
      "disabledReason": "",
      "lastResult": { "ok": true, "message": "All checks passed", "ts": 1765800000 },
      "secondary": { "label": "Full report", "body": { "full": true } }
    }
  ]
}
```

| Field | Notes |
| --- | --- |
| `id` | Required. Must match `^[a-z0-9-]{1,40}$`. |
| `label` | Required. Button text (max 80 chars). |
| `description`, `group` | Shown under the button / used for grouping (max 400 / 40 chars). |
| `confirm` | `true` makes ShotLab show a confirm step, then send `{"confirmed":true}`. |
| `danger` | `true` styles the button red. |
| `running` | `true` shows a spinner and disables the button. |
| `enabled`, `disabledReason` | When `enabled` is false the button is disabled and the reason is shown. |
| `lastResult` | Optional `{ok, message, ts, details?}` shown until a newer result arrives. |
| `confirmText` | Optional, max 300 chars. Shown in the confirm step of an action with `confirm: true` instead of `description`. |
| `component` | Optional component id (same id syntax). Attaches the action to that component in the panel (see `/api/rig`). |
| `primary` | Optional boolean. `true` puts the action in the panel's top row of main buttons. |
| `secondary` | Optional `{label, body}`. Renders a second, smaller button that POSTs `body` (flat object of booleans, numbers or short strings, max 8 keys). |

ShotLab sanitizes the list: unknown fields are dropped, strings are length-capped, booleans must be literal `true`,
at most 40 actions and 200 detail rows are kept, and malformed or duplicate entries are discarded. A `401`, `404`,
or network error is treated as "no actions".

ShotLab fetches the list when the SSE stream connects, when a `status` event arrives (at most once every 2 s), and
after `action` events. A `404` (a host without this API) stops the polling until the bridge reconnects. The cache is cleared when the bridge disconnects.

### `POST /api/actions/{id}`

Headers: `X-SimWatch-Token`, `Content-Type: application/json`. Body is `{}`, or `{"confirmed":true}` for
`confirm` actions, plus any keys from a `secondary.body`.

| Status | Body | ShotLab shows |
| --- | --- | --- |
| `200` | `{ok, message, details:[{status,item,detail}]}` | message and detail rows |
| `202` | `{ok, started, message}` | message; progress then arrives as `action` events |
| `401` | | "Not authorized" |
| `404` | | "Action not available" |
| `409` | `{reason}` (or `{error}`) | the reason, inline |
| `428` | | "Confirmation required" |
| `429` | `{reason?, retry_after?}` | the reason, else "Too many requests" |

`details[].status` is one of `pass`, `warn`, `fail`, `info` (anything else is shown as `info`).

### SSE event: `action`

On the existing `/api/events` stream:

```
event: action
data: {"id":"check-rig","state":"running","message":"","details":[],"ts":1765800000}
```

`state` is `queued`, `running`, `done` or `error`. ShotLab marks the action running for `queued`/`running`, and
stores `lastResult` on `done`/`error`.

### `GET /api/rig` (optional component view)

Same auth as `/api/actions`. A host that serves it turns the panel into an integrated rig view; a `404` (older
host) keeps the flat, grouped actions list described above.

```json
{
  "components": [
    { "id": "display", "label": "Display", "state": "warn", "detail": "Not responding", "actions": ["restart-display"] }
  ],
  "help": [ { "title": "How it fits together", "body": "Plain text.\nLine breaks are kept." } ],
  "rigOp": { "id": "start-rig", "step": "Waiting for the display", "running": true }
}
```

| Field | Notes |
| --- | --- |
| `components[]` | At most 20, shown in host order. `id` matches the action id syntax; `label` max 80, `detail` max 300 chars. |
| `components[].state` | `ok`, `warn`, `down`, `starting` or `unknown` (anything else becomes `unknown`). Drawn as a green / amber / red / spinner / grey dot. |
| `components[].actions` | Action ids shown under that component, in that order. Ids that are not in `/api/actions` are ignored. Actions that carry a matching `component` field but are not listed are appended. |
| `help[]` | At most 20 `{title, body}` sections (body max 2000 chars), rendered as plain text (line breaks kept, never as markup) in a collapsible "How your rig works" section. |
| `rigOp` | `null`, or `{id, step, running}`. While `running`, the panel shows a progress line "Working... <step>". |

Panel layout when components are present: a top row of **primary** buttons, the progress line, the component list
(dot, label, detail, that component's action buttons with the usual danger styling, confirm step, spinner and inline
result), an **Other** group for actions no component claims, then the help section. Primary buttons are the actions
with `primary: true`; if the host flags none, the actions in the first two groups it lists that no component claims.
An action appears once. The Rig pill turns "warn" when any component is `warn` or `down`, and its tooltip lists the
components that are not `ok` (the `health`-based pill is the fallback when there are no components).

ShotLab fetches `/api/rig` when the bridge connects, after `rig` and `action` events, after running an action, and
(throttled to once per 2 s) on `status` events. A `404` stops the fetching until the bridge reconnects. The cache is
cleared when the bridge disconnects.

### SSE event: `rig`

Same payload as `GET /api/rig`, sent when it changes:

```
event: rig
data: {"components":[...],"help":[...],"rigOp":null}
```

An unusable payload triggers a re-fetch instead.

### Rig pill and `paused`

The Rig pill reads `Rig: <state>` from the host's `health` object (`status` snapshot and `health` events). When that
object has `"paused": true` the pill reads `Rig: paused` instead (a paused watchdog stops refreshing `state`, so it
would otherwise be stale). Labels can change between list fetches (a host may rename a toggle); ShotLab always shows
the latest `label` it was given.

---

## When SimWatch is not running

If a SimWatch companion is detected (see above) and the bridge has been down for more than 20 seconds, the
**Bridge Offline** pill becomes **SimWatch not running** (tooltip: "Shots won't reach ShotLab until SimWatch is
running."). Without a detected companion nothing changes.

Click the pill (or focus it and press Enter) to open a small panel. On Windows with a companion detected it has a
**Start SimWatch** button, which runs `schtasks.exe /Run /TN SimWatch` (fixed arguments, no shell, 15 s timeout, at
most once per 30 s) and then waits for the bridge to reconnect on its own. Before running it ShotLab deletes SimWatch's stop marker (`%LOCALAPPDATA%\SimWatch\stop_requested`, written by `simwatch.py stop`) so a watchdog that was stopped on purpose really starts; errors deleting it are ignored. If the task does not exist, the panel
says: "Start SimWatch from its folder: run_simwatch.bat".

| Variable | Meaning |
| --- | --- |
| `SIMWATCH_TASK_NAME` | Scheduled task to start (default `SimWatch`). Letters, digits, space, `.`, `_`, `-` only; anything else is ignored. |

If the bridge drops after having been connected for over a minute, a one-time toast ("SimWatch stopped — shots
won't be captured.") is shown, at most once per 10 minutes.

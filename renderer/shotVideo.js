/**
 * ShotLab — Live Telemetry swing video inspector + replay overlay settings.
 *
 * Self-contained: subscribes to state on its own (no app.js hooks). Follows the selected shot (click a
 * shot in the Session Shot Tape, or the newest shot), asks main for its media (proxy first, original
 * fallback) and plays DTL | FO in sync with frame step, speed and loop. Never touches window focus.
 */
(function () {
  'use strict';

  const api = window.shotlabAPI;
  const $ = (id) => document.getElementById(id);
  const root = $('shot-video-inspector');
  const settingsMount = $('replay-settings-mount');
  const COLLAPSE_KEY = 'shotlab.shotVideo.collapsed';
  const PROXY_FPS = 60; // contract: proxies are encoded on a 60 fps timeline
  const ORIGINAL_FPS = 30;

  let collapsed = false;
  try { collapsed = localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { /* storage unavailable */ }
  let lastKey = null;
  let info = null;
  let speed = 0.5;
  let loop = true;
  let reqSeq = 0;
  let phaseAngle = 'DTL';   // which angle's stills / "Set" the swing-position panel works on
  let setKey = 'P6';
  let seqOpen = false;
  let phaseMsg = '';
  const P_KEYS = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10'];
  const P_NAMES = {
    P1: 'Address', P2: 'Shaft parallel back', P3: 'Lead arm parallel back', P4: 'Top', P5: 'Lead arm parallel down',
    P6: 'Shaft parallel down', P7: 'Impact', P8: 'Shaft parallel through', P9: 'Trail arm parallel through', P10: 'Finish',
  };
  const SOURCE_LABEL = { motion: 'found from motion', ball: 'found from the ball strike', estimate: 'estimated - check it', user: 'set by you', other_angle: 'placed from the other camera' };

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function shotKey(s) {
    if (!s) return null;
    return [s.id, s.proxyDtl, s.proxyFo, s.clipDtl, s.clipFo, s.phasesRev].map((x) => x || '').join('|');
  }

  function players() {
    return root ? [...root.querySelectorAll('video[data-angle]')] : [];
  }

  function frameStep(dir) {
    const fps = info && info.status === 'proxy' ? PROXY_FPS : ORIGINAL_FPS;
    for (const v of players()) {
      v.pause();
      const d = Number.isFinite(v.duration) ? v.duration : Infinity;
      v.currentTime = Math.max(0, Math.min(d, v.currentTime + dir / fps));
    }
    syncPlayButton();
  }

  function togglePlay() {
    const vs = players();
    if (!vs.length) return;
    const anyPlaying = vs.some((v) => !v.paused && !v.ended);
    if (anyPlaying) {
      vs.forEach((v) => v.pause());
    } else {
      const lead = vs[0];
      const restart = vs.every((v) => v.ended);
      vs.forEach((v) => {
        if (restart) v.currentTime = 0;
        else if (v !== lead && Math.abs(v.currentTime - lead.currentTime) > 0.05) v.currentTime = lead.currentTime;
        v.playbackRate = speed;
        v.play().catch(() => {});
      });
    }
    syncPlayButton();
  }

  function syncPlayButton() {
    const btn = root && root.querySelector('[data-sv="play"]');
    if (!btn) return;
    const playing = players().some((v) => !v.paused && !v.ended);
    btn.textContent = playing ? '❚❚ Pause' : '▶ Play';
  }

  // ------------------------------------------------------------------ swing positions (P1-P10)

  function slowmoFor(angle, ph) {
    if (!info.angles[angle].isProxy) return 1;
    if (ph && Number(ph.slowmo) > 0) return Number(ph.slowmo); // exact, per angle (main side)
    return Number(info.slowmo) > 0 ? Number(info.slowmo) : (ph ? ph.fps / PROXY_FPS : 1);
  }

  function seekToPhase(key) {
    for (const v of players()) {
      const a = v.dataset.angle;
      const ph = info.phases && info.phases[a];
      const pos = ph && ph.positions.find((p) => p.key === key);
      if (!pos) continue;
      v.pause();
      // the frame's middle: its start can land on the frame before after float error
      const t = ((pos.frame + 0.5) / ph.fps) * slowmoFor(a, ph);
      const d = Number.isFinite(v.duration) ? v.duration : Infinity;
      v.currentTime = Math.max(0, Math.min(d, t));
    }
    setKey = key;
    syncPlayButton();
  }

  function phasesHtml() {
    const ph = info.phases || {};
    const angles = ['DTL', 'FO'].filter((a) => ph[a] && info.angles[a].url);
    if (!angles.length) {
      return info.status === 'proxy'
        ? '<div class="sv-note">Swing positions (P1-P10) and tempo show up here a few seconds after the proxy (SimWatch needs OpenCV on the sim PC).</div>'
        : '';
    }
    if (!angles.includes(phaseAngle)) phaseAngle = angles[0];
    const cur = ph[phaseAngle];
    const byKey = (a) => Object.fromEntries((ph[a]?.positions || []).map((p) => [p.key, p]));
    const own = byKey(phaseAngle);
    const other = byKey(angles.find((a) => a !== phaseAngle));
    const t = info.tempo;
    const chips = P_KEYS.filter((k) => own[k] || other[k]).map((k) => {
      const p = own[k] || other[k];
      return `<button type="button" class="sv-p sv-p-${esc(p.source)}${k === setKey ? ' active' : ''}" data-sv-p="${k}"
        title="${esc(`${k} ${P_NAMES[k]} - ${SOURCE_LABEL[p.source] || p.source}`)}">${k}${p.source === 'estimate' ? '<i>est</i>' : ''}</button>`;
    }).join('');
    const stills = cur.positions.filter((p) => p.still).map((p) => `<button type="button" class="sv-still sv-p-${esc(p.source)}" data-sv-p="${p.key}"
        title="${esc(`${p.key} ${p.name}`)}"><img src="${esc(p.still)}" alt="${esc(p.key)}" loading="lazy" /><span>${p.key}</span></button>`).join('');
    const angleSeg = angles.length > 1
      ? `<div class="seg">${angles.map((a) => `<button type="button" data-sv-pangle="${a}" class="${a === phaseAngle ? 'active' : ''}">${a}</button>`).join('')}</div>`
      : `<span class="kicker">${phaseAngle}</span>`;
    return `<div class="sv-phases">
        <div class="sv-phase-head">
          <span class="kicker">SWING POSITIONS</span>
          ${t ? `<span class="sv-tempo" title="Backswing (P1 to P4) : downswing (P4 to P7). Tour average is about 3 : 1."><b>${esc(t.label)}</b> tempo · back ${t.backswingS.toFixed(2)} s / down ${t.downswingS.toFixed(2)} s</span>` : ''}
          ${cur.confidence ? `<span class="muted sv-conf">${esc(cur.confidence)} confidence</span>` : ''}
        </div>
        <div class="sv-p-row">${chips}</div>
        ${stills ? `<div class="sv-stills">${stills}</div>` : ''}
        <div class="sv-phase-tools">
          ${angleSeg}
          <label>Set <select data-sv="set-key">${P_KEYS.map((k) => `<option value="${k}" ${k === setKey ? 'selected' : ''}>${k} ${P_NAMES[k]}</option>`).join('')}</select></label>
          <button type="button" class="btn btn-xs" data-sv="set-phase" title="Step to the right frame in the ${esc(phaseAngle)} video first">at this ${esc(phaseAngle)} frame</button>
          ${cur.sequence ? `<button type="button" class="btn btn-xs" data-sv="seq">${seqOpen ? 'Hide' : 'Show'} P-sequence</button>` : ''}
          <span class="muted sv-phase-msg">${esc(phaseMsg)}</span>
        </div>
        ${seqOpen && cur.sequence ? `<img class="sv-sequence" src="${esc(cur.sequence)}" alt="P1-P10 sequence (${esc(phaseAngle)})" />` : ''}
      </div>`;
  }

  /** Redraw only the swing-position panel: re-rendering the whole inspector would recreate the videos and
   * lose their playback position (which "Set at this frame" reads). */
  function renderPhases() {
    const mount = root && root.querySelector('.sv-phases-mount');
    if (!mount || !info) return;
    mount.innerHTML = phasesHtml();
    bindPhases();
  }

  function bindPhases() {
    const q = (sel) => root.querySelector(sel);
    root.querySelectorAll('[data-sv-p]').forEach((b) => {
      b.onclick = () => {
        seekToPhase(b.dataset.svP);
        root.querySelectorAll('.sv-p').forEach((x) => x.classList.toggle('active', x.dataset.svP === setKey));
        const sel = q('[data-sv="set-key"]');
        if (sel) sel.value = setKey;
      };
    });
    root.querySelectorAll('[data-sv-pangle]').forEach((b) => {
      b.onclick = () => { phaseAngle = b.dataset.svPangle; phaseMsg = ''; renderPhases(); };
    });
    const setSel = q('[data-sv="set-key"]');
    if (setSel) setSel.onchange = () => { setKey = setSel.value; };
    const setBtn = q('[data-sv="set-phase"]');
    if (setBtn) setBtn.onclick = setPhaseHere;
    const seq = q('[data-sv="seq"]');
    if (seq) seq.onclick = () => { seqOpen = !seqOpen; renderPhases(); };
  }

  async function setPhaseHere() {
    const v = players().find((x) => x.dataset.angle === phaseAngle);
    if (!v || !api || typeof api.setSwingPhase !== 'function') return;
    v.pause();
    const timeSec = v.currentTime;
    const phase = setKey;
    phaseMsg = 'Saving…';
    renderPhases();
    const res = await api.setSwingPhase({ shotId: info.shotId, angle: phaseAngle, phase, timeSec });
    if (res && res.ok) {
      phaseMsg = res.changes && res.changes.length
        ? `${phase} set to frame ${res.frame}${res.tempo ? ` · tempo ${res.tempo.label}` : ''}. Saved as a correction.`
        : `${phase} was already on that frame.`;
      refreshPhases();
    } else {
      phaseMsg = (res && res.error) || 'Could not save.';
      renderPhases();
    }
  }

  /** Re-fetch after a correction and update just the panel (same videos, same position). */
  async function refreshPhases() {
    if (!info || !api) return;
    let next = null;
    try { next = await api.getShotVideo(info.shotId); } catch { next = null; }
    if (next && next.ok && info && next.shotId === info.shotId) {
      info.phases = next.phases;
      info.tempo = next.tempo;
    }
    renderPhases();
  }

  function paneHtml(angle, a, status) {
    const label = angle === 'DTL' ? 'DTL' : 'FACE ON';
    if (a && a.url) {
      return `<div class="sv-pane"><video data-angle="${angle}" src="${esc(a.url)}" preload="metadata" playsinline muted></video>
        <span class="sv-pane-label">${label}${a.isProxy ? '' : ' · ORIGINAL'}</span></div>`;
    }
    const msg = status === 'processing' ? 'Video processing…' : `No ${label} clip`;
    return `<div class="sv-pane"><div class="sv-pane-empty">${msg}</div><span class="sv-pane-label">${label}</span></div>`;
  }

  function render() {
    if (!root) return;
    const head = `<div class="sv-head">
        <span class="kicker">SHOT VIDEO · DTL | FACE ON${info && info.club ? ` · ${esc(info.club)}` : ''}</span>
        <button type="button" class="sv-toggle" data-sv="collapse" aria-expanded="${!collapsed}">${collapsed ? '▸ Show' : '▾ Hide'}</button>
      </div>`;
    if (collapsed) {
      root.innerHTML = head;
      bind();
      return;
    }
    let body;
    if (!api) {
      body = '<div class="sv-status">Swing video is available in the ShotLab desktop app.</div>';
    } else if (!info) {
      body = '<div class="sv-status">Select a shot in the tape to see its swing video.</div>';
    } else if (info.status === 'none' || info.status === 'processing') {
      body = `<div class="sv-status">${info.status === 'processing' ? 'Video processing… (SimWatch is making the slow-motion proxy)' : 'No swing video linked to this shot.'}</div>`;
    } else {
      const both = info.angles.DTL.url && info.angles.FO.url;
      body = `<div class="sv-grid${both ? '' : ' single'}">
          ${info.angles.DTL.url || !info.angles.FO.url ? paneHtml('DTL', info.angles.DTL, info.status) : ''}
          ${info.angles.FO.url ? paneHtml('FO', info.angles.FO, info.status) : ''}
        </div>
        <div class="sv-controls">
          <button type="button" class="btn btn-xs btn-primary" data-sv="play">▶ Play</button>
          <button type="button" class="btn btn-xs" data-sv="prev" title="Back one frame">◀ -1f</button>
          <button type="button" class="btn btn-xs" data-sv="next" title="Forward one frame">+1f ▶</button>
          <div class="seg">
            ${[0.25, 0.5, 1].map((r) => `<button type="button" data-sv-speed="${r}" class="${r === speed ? 'active' : ''}">${r}×</button>`).join('')}
          </div>
          <label style="font-size:11px;display:inline-flex;align-items:center;gap:4px;"><input type="checkbox" data-sv="loop" ${loop ? 'checked' : ''} /> Loop</label>
          ${['DTL', 'FO'].filter((a) => info.angles[a].hasOriginal).map((a) => `<button type="button" class="btn btn-xs" data-sv-kinovea="${a}">Open ${a} original in Kinovea</button>`).join('')}
          <button type="button" class="btn btn-xs" data-sv="folder">Show in folder</button>
        </div>
        ${info.status === 'original'
          ? '<div class="sv-note warn">Showing the original Kinovea clip (no slow-motion proxy yet). It may not play here if the original is MJPEG; use "Open in Kinovea".</div>'
          : `<div class="sv-note">Slow motion baked in${info.slowmo ? ` (${Number(info.slowmo).toFixed(1)}× slower)` : ''}; 1× plays the proxy as encoded.</div>`}
        <div class="sv-phases-mount">${phasesHtml()}</div>`;
    }
    root.innerHTML = head + `<div class="sv-body">${body}</div>`;
    bind();
  }

  function bind() {
    const q = (sel) => root.querySelector(sel);
    q('[data-sv="collapse"]').onclick = () => {
      collapsed = !collapsed;
      try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); } catch { /* ignore */ }
      render();
    };
    if (collapsed || !info) return;
    const play = q('[data-sv="play"]');
    if (play) play.onclick = togglePlay;
    const prev = q('[data-sv="prev"]');
    if (prev) prev.onclick = () => frameStep(-1);
    const next = q('[data-sv="next"]');
    if (next) next.onclick = () => frameStep(1);
    root.querySelectorAll('[data-sv-speed]').forEach((b) => {
      b.onclick = () => {
        speed = Number(b.dataset.svSpeed);
        players().forEach((v) => { v.playbackRate = speed; });
        root.querySelectorAll('[data-sv-speed]').forEach((x) => x.classList.toggle('active', x === b));
      };
    });
    const loopEl = q('[data-sv="loop"]');
    if (loopEl) loopEl.onchange = () => { loop = loopEl.checked; };
    root.querySelectorAll('[data-sv-kinovea]').forEach((b) => {
      b.onclick = () => openVideo(b.dataset.svKinovea, 'kinovea');
    });
    bindPhases();
    const folder = q('[data-sv="folder"]');
    if (folder) folder.onclick = () => openVideo(info.angles.DTL.url ? 'DTL' : 'FO', 'folder');
    const vs = players();
    vs.forEach((v) => {
      v.playbackRate = speed;
      v.addEventListener('ended', () => {
        if (loop && players().every((x) => x.ended)) {
          players().forEach((x) => { x.currentTime = 0; x.play().catch(() => {}); });
        }
        syncPlayButton();
      });
      v.addEventListener('pause', syncPlayButton);
      v.addEventListener('play', syncPlayButton);
    });
  }

  async function openVideo(angle, action) {
    if (!api || !info) return;
    const res = await api.openShotVideo({ shotId: info.shotId, angle, action });
    if (res && !res.ok && res.error && root) {
      const note = document.createElement('div');
      note.className = 'sv-note warn';
      note.textContent = res.error;
      root.querySelector('.sv-body')?.appendChild(note);
    }
  }

  async function refresh(shot) {
    const seq = ++reqSeq;
    if (!shot || shot.isPreviewSeed || shot.isDemo || !api || typeof api.getShotVideo !== 'function') {
      info = null;
      render();
      return;
    }
    let next = null;
    try {
      next = await api.getShotVideo(shot.id);
    } catch {
      next = null;
    }
    if (seq !== reqSeq) return;
    const sameMedia = info && next && info.shotId === next.shotId && info.status === next.status
      && info.angles.DTL.url === next.angles.DTL.url && info.angles.FO.url === next.angles.FO.url;
    const samePhases = sameMedia && JSON.stringify(info.phases || null) === JSON.stringify(next.phases || null);
    if (!info || !next || info.shotId !== next.shotId) { phaseMsg = ''; seqOpen = false; }
    info = next && next.ok ? next : null;
    if (!sameMedia) render();
    else if (!samePhases) renderPhases(); // positions arrived / corrected: keep the videos where they are
  }

  // ------------------------------------------------------------------ replay overlay settings

  function renderSettings(replay) {
    if (!settingsMount || !replay) return;
    if (settingsMount.contains(document.activeElement)) return; // don't clobber an in-progress edit
    settingsMount.innerHTML = `
      <span class="kicker">Swing Replay Overlay (saved immediately)</span>
      <div class="sv-settings">
        <label class="sub-well"><input type="checkbox" id="rp-enabled" ${replay.enabled ? 'checked' : ''} /> Show replays over GSPro</label>
        <label class="sub-well"><input type="checkbox" id="rp-metrics" ${replay.showMetrics ? 'checked' : ''} /> Metrics strip</label>
        <label class="sub-well">Position / size
          <select id="rp-preset">
            <option value="top80" ${replay.preset === 'top80' ? 'selected' : ''}>Top 80% (over GSPro)</option>
            <option value="full" ${replay.preset === 'full' ? 'selected' : ''}>Full screen</option>
            <option value="pip40" ${replay.preset === 'pip40' ? 'selected' : ''}>Bottom-right PiP (40%)</option>
          </select></label>
        <label class="sub-well">Opacity <span class="mono" id="rp-opacity-val">${Math.round(replay.opacity * 100)}%</span>
          <input type="range" id="rp-opacity" min="30" max="100" step="5" value="${Math.round(replay.opacity * 100)}" /></label>
        <label class="sub-well"><input type="checkbox" id="rp-clicks" ${replay.allowClicks ? 'checked' : ''} /> Overlay accepts mouse clicks</label>
        <div class="sub-well flex-row">
          <button type="button" class="btn btn-xs" id="rp-test">▶ Test replay (selected shot)</button>
          <button type="button" class="btn btn-xs" id="rp-hide">Hide replay</button>
          <span id="rp-msg" class="muted" style="font-size:11px;"></span>
        </div>
      </div>`;
    const save = (patch) => api && api.updateSettings({ replay: patch });
    $('rp-enabled').onchange = (e) => save({ enabled: e.target.checked });
    $('rp-metrics').onchange = (e) => save({ showMetrics: e.target.checked });
    $('rp-preset').onchange = (e) => save({ preset: e.target.value });
    $('rp-clicks').onchange = (e) => save({ allowClicks: e.target.checked });
    $('rp-opacity').oninput = (e) => { $('rp-opacity-val').textContent = `${e.target.value}%`; };
    $('rp-opacity').onchange = (e) => save({ opacity: Number(e.target.value) / 100 });
    $('rp-test').onclick = async () => {
      const res = api ? await api.testReplay(info ? info.shotId : null) : null;
      $('rp-msg').textContent = res && res.ok ? 'Showing for 6 s…' : (res?.error || 'Unavailable');
    };
    $('rp-hide').onclick = () => api && api.hideReplay();
  }

  function onState(snap) {
    if (!snap) return;
    renderSettings(snap.settings && snap.settings.replay);
    const key = shotKey(snap.currentShot);
    // While a proxy is being made, re-check on every state event (status heartbeats arrive regularly).
    if (key === lastKey && !(info && info.status === 'processing')) return;
    lastKey = key;
    refresh(snap.currentShot);
  }

  render();
  if (api && typeof api.onState === 'function') {
    api.onState(onState);
    api.getState().then(onState).catch(() => {});
  }
})();

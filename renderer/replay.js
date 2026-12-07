/**
 * ShotLab replay overlay renderer: plays DTL | FO (or you | reference) proxies muted, started together
 * once every pane can play, and restarted together when all have ended (synced loop).
 */
(function () {
  'use strict';

  const api = window.replayAPI;
  const $ = (id) => document.getElementById(id);
  const panesEl = $('replay-panes');
  const stripEl = $('replay-strip');
  const pinEl = $('replay-pin');
  let videos = [];
  let startTimer = null;
  let generation = 0;

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v, digits = 1) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(digits) : '—');
  const signed = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${v >= 0 ? '+' : ''}${v.toFixed(1)}°` : '—');

  function teardown() {
    generation += 1;
    if (startTimer) clearTimeout(startTimer);
    startTimer = null;
    for (const v of videos) {
      try { v.pause(); v.removeAttribute('src'); v.load(); } catch { /* ignore */ }
    }
    videos = [];
    panesEl.innerHTML = '';
  }

  // Render report -> main (/api/health replay.render). requestAnimationFrame only fires when the page is
  // actually painting, so `painted` tells "overlay up and drawn" apart from "window up but blank".
  function report(gen, ts, extra) {
    if (gen !== generation || !api || typeof api.rendered !== 'function') return;
    const vids = videos.map((v) => ({
      readyState: v.readyState,
      w: v.videoWidth || 0,
      h: v.videoHeight || 0,
      playing: !v.paused && !v.ended,
      error: v.error ? v.error.code : null,
    }));
    try {
      api.rendered({ ts: ts ?? null, panes: panesEl.children.length, labels: panesEl.querySelectorAll('.pane-label').length,
        strip: !stripEl.classList.contains('hidden'), videos: vids, view: [window.innerWidth, window.innerHeight], ...extra });
    } catch { /* main went away */ }
  }

  function playAll(gen) {
    if (gen !== generation) return;
    if (startTimer) clearTimeout(startTimer);
    startTimer = null;
    for (const v of videos) {
      try { v.currentTime = 0; } catch { /* not seekable yet */ }
    }
    for (const v of videos) v.play().catch(() => {});
  }

  function renderStrip(metrics, show) {
    if (!show || !metrics) {
      stripEl.classList.add('hidden');
      return;
    }
    stripEl.className = `replay-strip${metrics.grade ? ` g-${metrics.grade}` : ''}`;
    stripEl.innerHTML = [
      `<span class="m club"><b>${esc(metrics.club || '—')}</b>${metrics.shotNum != null ? `<span>#${esc(metrics.shotNum)}</span>` : ''}</span>`,
      `<span class="m"><b>${fmt(metrics.carry, 0)}</b><span>carry y</span></span>`,
      `<span class="m"><b>${fmt(metrics.ballSpeed)}</b><span>ball mph</span></span>`,
      `<span class="m"><b>${signed(metrics.path)}</b><span>path</span></span>`,
      `<span class="m"><b>${signed(metrics.faceToPath)}</b><span>face-to-path</span></span>`,
      metrics.tempo ? `<span class="m"><b>${esc(metrics.tempo)}</b><span>tempo</span></span>` : '',
      metrics.shape ? `<span class="m shape">${esc(metrics.shape)}</span>` : '',
    ].join('');
  }

  function show(payload) {
    teardown();
    const gen = generation;
    const panes = Array.isArray(payload?.panes) ? payload.panes : [];
    if (!panes.length) {
      panesEl.innerHTML = '<div class="pane"><div class="pane-missing">No swing video for this shot</div></div>';
    }
    const playable = [];
    for (const p of panes) {
      const pane = document.createElement('div');
      pane.className = 'pane';
      const label = `<div class="pane-label${p.role === 'ref' ? ' ref' : ''}">${esc(p.label || p.angle)}</div>`;
      if (p.url) {
        const v = document.createElement('video');
        v.muted = true;
        v.playsInline = true;
        v.preload = 'auto';
        v.disablePictureInPicture = true;
        v.src = p.url;
        pane.appendChild(v);
        playable.push(v);
      } else {
        pane.insertAdjacentHTML('beforeend', '<div class="pane-missing">Video not ready</div>');
      }
      pane.insertAdjacentHTML('beforeend', label);
      panesEl.appendChild(pane);
    }
    videos = playable;

    // Synced start: wait until every pane can play (cap 4 s, then start whatever is ready).
    let ready = 0;
    for (const v of playable) {
      v.addEventListener('canplay', () => {
        ready += 1;
        if (ready === playable.length) playAll(gen);
      }, { once: true });
      v.addEventListener('error', () => {
        ready += 1;
        if (ready === playable.length) playAll(gen);
      }, { once: true });
      // Synced loop: restart all together once every pane has finished.
      v.addEventListener('ended', () => {
        if (videos.every((x) => x.ended || x.error)) playAll(gen);
      });
    }
    if (playable.length) startTimer = setTimeout(() => playAll(gen), 4000);

    renderStrip(payload?.metrics, payload?.showMetrics !== false);
    pinEl.classList.toggle('hidden', !payload?.pinned);

    const ts = payload?.ts ?? null;
    report(gen, ts, { painted: false, stage: 'built' });
    requestAnimationFrame(() => requestAnimationFrame(() => report(gen, ts, { painted: true, stage: 'painted' })));
    for (const v of playable) {
      v.addEventListener('playing', () => report(gen, ts, { painted: true, stage: 'playing' }), { once: true });
      v.addEventListener('error', () => report(gen, ts, { painted: true, stage: 'video-error' }), { once: true });
    }
  }

  if (api) {
    api.onShow(show);
    api.onHide(() => {
      teardown();
      stripEl.classList.add('hidden');
      pinEl.classList.add('hidden');
    });
    api.onPin((p) => pinEl.classList.toggle('hidden', !p?.pinned));
  }
})();

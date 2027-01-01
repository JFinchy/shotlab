/**
 * ShotLab — presentation mode read from across a room (UMD).
 *
 * Picks the three or four numbers each slide is about, draws them big, and fades the control bars until the
 * mouse or keyboard is used. Styles are in presentation10ft.css; desktop views are not touched.
 * The numbers come from the shot's scorecard, so they match the desktop tiles and stay hidden when the app
 * hides them (foam balls, no club read).
 */
(function (root) {
  'use strict';

  const IDLE_MS = 4000;

  // Per slide, most important first. What a shot can't show is skipped and the next one moves up.
  const WANTED = {
    range_3d: ['carry', 'offline', 'total', 'apex', 'ballSpeed', 'clubSpeed', 'path', 'hla'],
    clubface_3d: ['smash', 'carry', 'clubSpeed', 'ballSpeed', 'path', 'aoa', 'face'],
    delivery_3d: ['path', 'face', 'faceToPath', 'aoa', 'hla', 'clubSpeed'],
    swing_video: ['carry', 'offline', 'clubSpeed', 'ballSpeed', 'path', 'aoa', 'hla'],
    fault_coach: ['carry', 'offline', 'smash', 'clubSpeed', 'path', 'hla'],
    hero_kpis: ['carry', 'offline', 'ballSpeed', 'smash', 'total', 'clubSpeed', 'path', 'faceToPath', 'hla', 'aoa'],
  };
  const PUTT = ['total', 'hla', 'ballSpeed', 'face'];
  /** Slides that are a picture with the numbers in a bar under it; the others are numbers themselves. */
  const BAR_SLIDES = { range_3d: 4, clubface_3d: 4, delivery_3d: 4, swing_video: 4, fault_coach: 3 };
  const LABELS = {
    carry: 'Carry', total: 'Total', offline: 'Offline', apex: 'Height', smash: 'Smash', ballSpeed: 'Ball speed',
    clubSpeed: 'Club speed', path: 'Club path', face: 'Face angle', faceToPath: 'Face to path', aoa: 'Attack angle',
    hla: 'Start line',
  };

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gradeClass = (g) => (['green', 'yellow', 'red'].includes(g) ? ` grade-${g}` : '');

  /** Across a room, whole yards and miles per hour are enough, and they fit. */
  function roomValue(key, card) {
    const value = String(card.value);
    if (key === 'ballSpeed' || key === 'clubSpeed') {
      // Putting speeds are a few mph, where the decimal matters.
      return Number(value) >= 20 ? { value: String(Math.round(value)), unit: card.unit } : { value, unit: card.unit };
    }
    const side = key === 'offline' && /^([\d.]+)y\s*([LR])?$/.exec(value);
    if (!side) return { value, unit: card.unit || '' };
    const yards = Math.round(Number(side[1]));
    return { value: yards && side[2] ? `${yards}y ${side[2]}` : `${yards}y`, unit: '' };
  }

  /** Up to `max` numbers worth showing for this shot on this slide. */
  function pickStats(slideId, shot, max = 4) {
    if (!shot) return [];
    const cards = new Map((shot.scorecard?.cards || []).map((c) => [c.key, c]));
    const usable = (c) => Boolean(c) && c.source !== 'foam_na' && c.source !== 'missing' && c.value !== '—' && c.value != null;
    const m = shot.metrics || {};
    const flightShown = usable(cards.get('carry'));
    const read = (key) => {
      if (key === 'total') {
        const total = m.totalYds ?? shot.flight?.totalYds;
        if (!(flightShown || shot.isPutt) || !Number.isFinite(total)) return null;
        return { value: String(Math.round(total)), unit: 'yds', grade: 'neutral' };
      }
      if (key === 'apex') {
        const apex = shot.flight?.apexFt;
        return flightShown && Number.isFinite(apex) ? { value: String(Math.round(apex)), unit: 'ft', grade: 'neutral' } : null;
      }
      const c = cards.get(key);
      return usable(c) ? { ...roomValue(key, c), grade: c.grade } : null;
    };
    const out = [];
    for (const key of (shot.isPutt ? PUTT : WANTED[slideId] || WANTED.hero_kpis)) {
      const stat = read(key);
      if (stat) out.push({ key, label: shot.isPutt && key === 'total' ? 'Roll' : LABELS[key], ...stat });
      if (out.length >= max) break;
    }
    return out;
  }

  // The app fills an empty session with a made-up shot. At this size it must not pass for a real one.
  const SAMPLE = 'Sample shot';

  function headlineFor(slideId, shot) {
    if (shot.isPreviewSeed) return SAMPLE;
    if (slideId === 'clubface_3d') return shot.strike?.label || '';
    if (slideId === 'delivery_3d') return shot.delivery?.name || '';
    if (slideId === 'fault_coach') return '';
    return shot.shotShape?.name || '';
  }

  const statHtml = (s) => `
    <div class="ft-stat${gradeClass(s.grade)}">
      <span class="ft-label">${esc(s.label)}</span>
      <span class="ft-value${String(s.value).length > 5 ? ' is-long' : ''}">${esc(s.value)}${s.unit ? `<small>${esc(s.unit)}</small>` : ''}</span>
    </div>`;

  const statsHtml = (stats, extra = '') => `<div class="ft-stats${extra}" data-count="${stats.length}">${stats.map(statHtml).join('')}</div>`;

  function barHtml(slideId, shot) {
    if (!shot) return '<div class="ft-what"><span class="ft-headline">Hit a ball</span></div>';
    const headline = headlineFor(slideId, shot);
    return `
      <div class="ft-what"><span class="ft-club">${esc(shot.activeClub || '—')}</span>${headline ? `<span class="ft-headline">${esc(headline)}</span>` : ''}</div>
      ${statsHtml(pickStats(slideId, shot, BAR_SLIDES[slideId] || 4))}`;
  }

  /** The "Big numbers" slide. `shapeSvg` is the shot-shape drawing. */
  function heroHtml(shot, { shapeSvg = '' } = {}) {
    if (!shot) return '<div class="ft-empty">Hit a ball</div>';
    const score = shot.scorecard?.score;
    return `
      <div class="ft-hero">
        <div class="ft-hero-top">
          <span class="ft-club">${esc(shot.activeClub || '—')}</span>
          <span class="ft-headline">${esc(shot.isPreviewSeed ? SAMPLE : shot.shotShape?.name || 'Shot logged')}</span>
          <span class="ft-shape">${shapeSvg}</span>
          <span class="ft-score${gradeClass(shot.scorecard?.overallGrade)}"><span class="ft-label">Score</span><span class="ft-value">${esc(score ?? '—')}</span></span>
        </div>
        ${statsHtml(pickStats('hero_kpis', shot), ' ft-stats-hero')}
      </div>`;
  }

  /** Dispersion: the plot, with the session's three numbers beside it. */
  function dispersionHtml({ shots, sessionShots, avgScore, avgCarry }, plotSvg = '') {
    const num = (v) => (v != null && Number.isFinite(Number(v)) ? String(Math.round(v)) : '—');
    return `
      <div class="ft-disp">
        <div class="disp-svg-wrap ft-disp-plot">${plotSvg}</div>
        ${statsHtml([
          { label: 'Shots', value: num(sessionShots ?? shots) },
          { label: 'Avg carry', value: num(avgCarry), unit: avgCarry != null ? 'yds' : '' },
          { label: 'Avg score', value: num(avgScore) },
        ], ' ft-stats-col')}
      </div>`;
  }

  function challengeHtml(ch) {
    if (!ch) return '<div class="ft-empty">No challenge running<small>Start one in Practice, Challenge Arena</small></div>';
    return `
      <div class="ft-challenge">
        <span class="ft-headline">${esc(ch.name || 'Challenge')}</span>
        ${statsHtml([
          { label: 'Score', value: ch.score ?? '—' },
          { label: 'Streak', value: ch.streak ?? 0 },
          { label: 'Target', value: ch.target || '—' },
        ], ' ft-stats-challenge')}
        ${ch.status ? `<span class="ft-label">${esc(ch.status)}</span>` : ''}
      </div>`;
  }

  /** Put (or refresh, or remove) the number bar under a slide's picture. */
  function decorate(slotEl, slideId, snap) {
    slotEl.dataset.slide = slideId;
    let bar = [...slotEl.children].find((el) => el.classList.contains('ft-bar'));
    if (!BAR_SLIDES[slideId]) {
      bar?.remove();
      return;
    }
    if (!bar) {
      bar = slotEl.ownerDocument.createElement('div');
      bar.className = 'ft-bar';
      slotEl.appendChild(bar);
    }
    const html = barHtml(slideId, snap?.currentShot);
    if (bar.ftHtml !== html) {
      bar.ftHtml = html;
      bar.innerHTML = html;
    }
  }

  /**
   * Add `is-idle` to the presentation after a few quiet seconds, and take it off at the next mouse or key use.
   * Returns a function that removes every listener and timer.
   */
  function watchIdle(overlay, { win = root, delayMs = IDLE_MS } = {}) {
    const events = ['mousemove', 'pointerdown', 'keydown', 'wheel'];
    let timer = null;
    let at = '';
    const rest = () => {
      // The playlist drawer is being used: leave everything up.
      if (overlay.querySelector('#pres-setup-drawer:not(.hidden)')) timer = setTimeout(rest, delayMs);
      else overlay.classList.add('is-idle');
    };
    const wake = (ev) => {
      if (ev?.type === 'mousemove') {
        // A layout change under a still pointer is not someone moving the mouse.
        const here = `${ev.screenX},${ev.screenY}`;
        if (here === at) return;
        at = here;
      }
      overlay.classList.remove('is-idle');
      clearTimeout(timer);
      timer = setTimeout(rest, delayMs);
    };
    for (const name of events) win.addEventListener(name, wake, true);
    wake();
    return () => {
      clearTimeout(timer);
      for (const name of events) win.removeEventListener(name, wake, true);
      overlay.classList.remove('is-idle');
    };
  }

  const exported = { pickStats, barHtml, heroHtml, dispersionHtml, challengeHtml, decorate, watchIdle, BAR_SLIDES };

  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
  if (root) root.ShotLabPresent10ft = exported;
})(typeof window !== 'undefined' ? window : globalThis);

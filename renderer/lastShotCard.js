/**
 * ShotLab — the "Last shot" card that sits on the course view (and travels with it into presentation
 * mode). Text is set with textContent only; no inline handlers. Logic lives in lastShot.js.
 */
(function (root) {
  'use strict';

  function createLastShotCard({ container, onReplay = () => {}, env = {} } = {}) {
    const doc = container?.ownerDocument || root.document;
    const Logic = root.ShotLabLastShot;
    if (!container || !Logic || !doc?.createElement || typeof container.appendChild !== 'function') return null;

    const make = (tag, cls, parent) => {
      const el = doc.createElement(tag);
      el.className = cls;
      parent?.appendChild(el);
      return el;
    };

    const card = make('section', 'ls-card');
    card.setAttribute('aria-label', 'Last shot');
    card.hidden = true;
    const head = make('div', 'ls-head', card);
    make('span', 'ls-kicker', head).textContent = 'Last shot';
    const clubEl = make('span', 'ls-club', head);
    const titleEl = make('div', 'ls-title', card);
    const statsEl = make('div', 'ls-stats', card);
    const finishEl = make('div', 'ls-finish', card);
    const lieEl = make('span', 'ls-lie', finishEl);
    const pinEl = make('span', 'ls-pin', finishEl);
    const pictures = make('div', 'ls-pictures', card);
    const topCanvas = make('canvas', 'ls-map', pictures);
    const sideCanvas = make('canvas', 'ls-side', pictures);
    topCanvas.setAttribute('aria-label', 'Top view of the shot');
    sideCanvas.setAttribute('aria-label', 'Side view of the shot');
    const noteEl = make('div', 'ls-note', card);
    const nextEl = make('div', 'ls-next', card);
    const nextLabel = make('span', 'ls-next-label', nextEl);
    const nextValue = make('strong', 'ls-next-value', nextEl);
    const button = make('button', 'ls-replay', card);
    button.type = 'button';
    button.addEventListener('click', (ev) => {
      ev.stopPropagation?.();
      button.blur?.();
      onReplay();
    });
    const banner = make('div', 'ls-replay-banner');
    banner.hidden = true;
    container.appendChild(card);
    container.appendChild(banner);

    let shotRef = null;
    let drawnSig = '';
    let observer = null;

    function fitCanvas(canvas) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return null;
      const dpr = Math.max(1, Math.min(2, root.devicePixelRatio || 1));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext?.('2d');
      if (!ctx) return null;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, w, h };
    }

    function draw() {
      if (!shotRef || card.hidden) return;
      const sig = `${shotRef.seq}|${topCanvas.clientWidth}x${topCanvas.clientHeight}|${sideCanvas.clientWidth}x${sideCanvas.clientHeight}`;
      if (sig === drawnSig) return;
      const top = fitCanvas(topCanvas);
      const side = fitCanvas(sideCanvas);
      if (!top) return;
      const frame = Logic.drawTopView(top.ctx, top.w, top.h, shotRef);
      if (side && frame) Logic.drawSideView(side.ctx, side.w, side.h, shotRef, frame, env);
      drawnSig = sig;
    }

    if (typeof root.ResizeObserver === 'function') {
      observer = new root.ResizeObserver(() => draw());
      observer.observe(pictures);
    }

    function setText(el, text) {
      const t = String(text || '');
      if (el.textContent !== t) el.textContent = t;
    }

    function renderStats(stats) {
      const sig = stats.map((s) => `${s.label}:${s.value}${s.side}`).join('|');
      if (statsEl.dataset.sig === sig) return;
      statsEl.dataset.sig = sig;
      statsEl.textContent = '';
      for (const s of stats) {
        const box = make('div', s.hero ? 'ls-stat is-hero' : 'ls-stat', statsEl);
        const val = make('b', 'ls-val', box);
        val.textContent = s.value;
        if (s.side) make('i', 'ls-val-side', val).textContent = s.side;
        make('span', 'ls-lbl', box).textContent = s.label;
      }
    }

    /** `view` = `{ shot, model, phase, replaying }`; a null shot hides the card. */
    function render(view) {
      const shot = view?.shot || null;
      const model = view?.model || null;
      if (!shot || !model) {
        card.hidden = true;
        banner.hidden = true;
        shotRef = null;
        drawnSig = '';
        container.classList.remove('has-last-shot', 'is-replaying');
        return;
      }
      shotRef = shot;
      card.hidden = false;
      container.classList.add('has-last-shot');
      container.classList.toggle('is-replaying', Boolean(view.replaying));
      card.dataset.phase = view.phase || 'ready';
      setText(clubEl, model.club || model.speedText);
      setText(titleEl, model.title);
      titleEl.style.color = model.color || '';
      card.style.borderTopColor = model.color || '';
      renderStats(model.stats);
      setText(lieEl, model.finish.label);
      lieEl.className = `ls-lie lie-${String(model.finish.key).replace(/[^a-z]/g, '')}`;
      setText(pinEl, model.finish.detail);
      setText(noteEl, model.note);
      noteEl.hidden = !model.note;
      setText(nextLabel, model.next.label);
      setText(nextValue, model.next.value);
      nextValue.style.color = model.next.color || '';
      setText(button, view.replaying ? '■ Stop replay  [I]' : '⟲ Replay last shot  [I]');
      banner.hidden = !view.replaying;
      setText(banner, view.replaying ? `REPLAY · ${model.title}` : '');
      draw();
    }

    function dispose() {
      observer?.disconnect();
      card.remove?.();
      banner.remove?.();
      container.classList?.remove('has-last-shot', 'is-replaying');
    }

    return { render, dispose, element: card };
  }

  const api = { createLastShotCard };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabLastShotCard = api;
})(typeof window !== 'undefined' ? window : globalThis);

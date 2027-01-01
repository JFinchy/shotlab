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
    banner.textContent = 'REPLAY';
    container.appendChild(card);
    container.appendChild(banner);

    let shotRef = null;
    let drawnSig = '';
    let observer = null;
    let view = { replaying: false, phase: 'ready' };
    let seq = null;
    let userSize = null; // chosen by a click or [E]; lasts until the next shot
    let compacted = false;
    let compactTimer = null;
    let placement = null;

    function clearCompactTimer() {
      if (compactTimer !== null) clearTimeout(compactTimer);
      compactTimer = null;
    }

    /** Full until the next player has had a moment with it, then out of their way. */
    function wantedSize() {
      if (view.replaying) return 'strip';
      if (view.phase === 'flight') return 'compact';
      if (userSize) return userSize;
      return compacted ? 'compact' : 'full';
    }

    /** The course pills grow on the big screen: start the card below whatever is actually there. */
    function pillTops() {
      const below = (sel) => {
        const pill = container.querySelector?.(sel);
        return pill?.offsetHeight ? pill.offsetTop + pill.offsetHeight + 8 : 0;
      };
      return { left: Math.max(Logic.CARD_TOP.left, below('.gl-vp-hole')), right: Math.max(Logic.CARD_TOP.right, below('.gl-vp-tee')) };
    }

    function setPosition(size, side, vert) {
      const corner = size !== 'strip';
      card.style.left = corner && side === 'left' ? '10px' : '';
      card.style.right = corner && side === 'right' ? '10px' : '';
      card.style.top = corner && (size === 'full' || vert === 'top') ? `${pillTops()[side]}px` : '';
      card.style.bottom = corner && (size === 'full' || vert === 'bottom') ? '40px' : '';
      if (corner && size !== 'full' && vert === 'top') card.style.bottom = 'auto';
      if (corner && size !== 'full' && vert === 'bottom') card.style.top = 'auto';
    }

    /** Move the minimap across when the card would sit on it. */
    function clearMinimap(rect, height) {
      const map = container.querySelector?.('.gl-minimap');
      const hit = Boolean(rect && map?.offsetWidth && rect.x < 10 + map.offsetWidth && rect.y + rect.h > height - 10 - map.offsetHeight);
      container.classList.toggle('ls-minimap-right', hit);
    }

    function relayout() {
      if (card.hidden) return;
      const size = wantedSize();
      const width = container.clientWidth || 0;
      const height = container.clientHeight || 0;
      if (size === 'strip' || !width || !height) {
        card.dataset.size = size;
        setPosition(size, 'right', 'top');
        clearMinimap(null, height);
      } else if (view.phase !== 'flight' || !placement) {
        // (While a ball is in the air the camera is moving, so the card stays in the corner it had.)
        const sizes = size === 'full' ? (userSize ? ['full'] : ['full', 'compact', 'mini']) : ['compact', 'mini'];
        const boxes = sizes.map((s) => {
          card.dataset.size = s;
          setPosition(s, 'right', 'top');
          return { size: s, w: card.offsetWidth, h: card.offsetHeight };
        });
        placement = Logic.choosePlacement({ points: env.sightPoints?.() || [], width, height, boxes, current: placement, tops: pillTops() });
        card.dataset.size = placement.size;
        setPosition(placement.size, placement.side, placement.vert);
        clearMinimap(placement.rect, height);
      } else {
        card.dataset.size = size;
        setPosition(size, placement.side, placement.vert);
        clearMinimap(Logic.cardRect({ size, w: card.offsetWidth, h: card.offsetHeight }, placement.side, placement.vert, width, height, pillTops()), height);
      }
      card.dataset.expandable = String(!view.replaying && view.phase === 'ready');
      setText(button, view.replaying ? '■ Stop  [I]' : (card.dataset.size === 'full' ? '⟲ Replay last shot  [I]' : '⟲ Replay  [I]'));
      draw();
    }

    function toggleSize() {
      if (card.hidden || view.replaying || view.phase !== 'ready') return false;
      userSize = card.dataset.size === 'full' ? 'compact' : 'full';
      relayout();
      return true;
    }
    card.addEventListener('click', () => toggleSize());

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
      observer = new root.ResizeObserver(() => relayout());
      observer.observe(container);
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

    /** `next` = `{ shot, model, phase, replaying }`; a null shot hides the card. */
    function render(next) {
      const shot = next?.shot || null;
      const model = next?.model || null;
      if (!shot || !model) {
        clearCompactTimer();
        seq = null;
        placement = null;
        container.classList.remove('ls-minimap-right');
        card.hidden = true;
        banner.hidden = true;
        shotRef = null;
        drawnSig = '';
        container.classList.remove('has-last-shot', 'is-replaying');
        return;
      }
      view = { replaying: Boolean(next.replaying), phase: next.phase || 'ready' };
      if (shot.seq !== seq) {
        seq = shot.seq;
        userSize = null;
        compacted = false;
        clearCompactTimer();
      }
      if (view.phase !== 'ready' || view.replaying) clearCompactTimer();
      else if (!compacted && compactTimer === null) {
        compactTimer = setTimeout(() => {
          compactTimer = null;
          compacted = true;
          relayout();
        }, Logic.COMPACT_AFTER_MS);
      }
      shotRef = shot;
      card.hidden = false;
      container.classList.add('has-last-shot');
      container.classList.toggle('is-replaying', view.replaying);
      card.dataset.phase = view.phase;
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
      banner.hidden = !view.replaying;
      relayout();
    }

    function dispose() {
      clearCompactTimer();
      observer?.disconnect();
      card.remove?.();
      banner.remove?.();
      container.classList?.remove('has-last-shot', 'is-replaying', 'ls-minimap-right');
    }

    return { render, relayout, toggleSize, dispose, element: card };
  }

  const api = { createLastShotCard };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabLastShotCard = api;
})(typeof window !== 'undefined' ? window : globalThis);

/**
 * ShotLab — "Last shot" pure logic for course play: card text, turn keys and the mini flight pictures
 * (top view + side profile, drawn on a 2D canvas). No DOM; see lastShotCard.js for the card itself.
 * Exposes `window.ShotLabLastShot` in the renderer and `module.exports` in Node.js.
 */
(function (root) {
  'use strict';

  /** How long the result stays on screen before the view moves to the next turn. */
  const DWELL_MS = 3500;
  /** How far into the next turn the card shrinks to its compact form. */
  const COMPACT_AFTER_MS = 6000;

  /** Room left for the course pills above the card and the key hint below it (px). */
  const CARD_TOP = { left: 70, right: 52 };
  const CARD_BOTTOM = 40;
  const CARD_EDGE = 10;

  const CLUB_NAMES = {
    DR: 'Driver', PT: 'Putter', PW: 'Pitching Wedge', GW: 'Gap Wedge', AW: 'Gap Wedge', SW: 'Sand Wedge', LW: 'Lob Wedge',
  };

  const LIE_LABELS = {
    tee: 'Tee', fairway: 'Fairway', green: 'Green', rough: 'Rough', bunker: 'Bunker', water: 'Water', holed: 'Holed',
  };

  function num(v) {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function clubLabel(code) {
    const c = String(code || '').trim().toUpperCase();
    if (!c) return '';
    if (CLUB_NAMES[c]) return CLUB_NAMES[c];
    let m = c.match(/^([1-9])I$/);
    if (m) return `${m[1]} Iron`;
    m = c.match(/^([1-9])W$/);
    if (m) return `${m[1]} Wood`;
    m = c.match(/^([1-9])H$/);
    if (m) return `${m[1]} Hybrid`;
    return c;
  }

  /** `{ value, side }` for a lateral miss given in yards (positive = right). Putts read in feet. */
  function formatOffline(yds, isPutt = false) {
    const n = num(yds);
    if (n === null) return { value: '—', side: '' };
    const v = Math.round(Math.abs(n) * (isPutt ? 3 : 1));
    return { value: String(v), side: v === 0 ? '' : (n > 0 ? 'R' : 'L') };
  }

  function formatToPin(proxFt) {
    const ft = num(proxFt);
    if (ft === null) return '';
    if (ft < 10) return `${Math.round(ft * 10) / 10} ft`;
    if (ft <= 90) return `${Math.round(ft)} ft`;
    return `${Math.round(ft / 3)} yd`;
  }

  /** Where the ball finished: lie badge plus distance to the pin. */
  function finishInfo(flight) {
    const fl = flight || {};
    if (fl.stadiumHit) {
      return { key: fl.outcome === 'green' ? 'green' : 'rough', label: `+${num(fl.stadiumHit.points) || 0} pts`, detail: String(fl.stadiumHit.label || '') };
    }
    const dist = formatToPin(fl.proxFt);
    if (fl.outcome === 'holed') {
      const ft = num(fl.proxFt);
      return { key: 'holed', label: 'Holed', detail: ft !== null && ft > 1.5 ? `gimme from ${dist}` : 'in the cup' };
    }
    const key = fl.outcome === 'water' ? 'water' : String(fl.lie || fl.outcome || 'fairway').toLowerCase();
    return { key, label: LIE_LABELS[key] || key, detail: dist ? `${dist} to pin` : '' };
  }

  function statList(flight) {
    const fl = flight || {};
    const isPutt = Boolean(fl.isPutt);
    const off = formatOffline(fl.offlineYds, isPutt);
    const offline = { value: off.value, side: off.side, label: isPutt ? 'Offline ft' : 'Offline yd' };
    const total = num(fl.totalYds);
    if (isPutt) {
      return [{ value: total === null ? '—' : String(Math.round(total * 3)), side: '', label: 'Roll ft' }, offline];
    }
    const carry = num(fl.carryYds);
    return [
      { value: carry === null ? '—' : String(Math.round(carry)), side: '', label: 'Carry yd', hero: true },
      { value: total === null ? '—' : String(Math.round(total)), side: '', label: 'Total yd' },
      offline,
    ];
  }

  /**
   * Footer line: who or what comes next.
   * `turn` = { mode, lie, player: {name,color}, remainingYds, remainingFt, ctpAttempts, ctpMaxAttempts, ctpComplete }.
   * `phase` = 'flight' (a newer ball is in the air) | 'dwell' (result being read) | 'ready'.
   */
  function nextInfo(turn, phase = 'ready', flyingName = '') {
    const t = turn || {};
    if (phase === 'flight') return { label: 'In the air', value: flyingName || 'New shot', color: '' };
    if (t.mode === 'ctp') {
      if (t.ctpComplete) return { label: 'Closest to pin', value: 'Complete', color: '' };
      return { label: phase === 'ready' ? 'Now hitting' : 'Next up', value: `Shot ${(t.ctpAttempts || 0) + 1} of ${t.ctpMaxAttempts || 10}`, color: '' };
    }
    if (t.lie === 'holed') return { label: 'Hole', value: 'Complete', color: '' };
    if (t.mode === 'scramble' && t.player) {
      return { label: phase === 'ready' ? 'Now hitting' : 'Next up', value: String(t.player.name || ''), color: String(t.player.color || '') };
    }
    const onGreen = t.lie === 'green' || (num(t.remainingYds) !== null && t.remainingYds <= 15);
    const left = onGreen ? `${Math.round(num(t.remainingFt) || 0)} ft` : `${Math.round(num(t.remainingYds) || 0)} yd`;
    return { label: 'Next shot', value: `${left} to pin`, color: '' };
  }

  /** Text model of the card for a recorded shot (`state.lastShot`) and the turn now on screen. */
  function buildCard(shot, turn, phase = 'ready', flying = null) {
    if (!shot || !shot.flight) return null;
    const fl = shot.flight;
    const club = clubLabel(fl.club);
    const player = shot.player && shot.player.name ? shot.player : null;
    const apex = num(fl.apexFt);
    const speed = num(fl.ballSpeedMph ?? fl.ballSpeed);
    const notable = shot.cycleComplete || fl.outcome === 'water' || fl.outcome === 'holed' || Boolean(fl.collision);
    return {
      title: player ? player.name : (club || 'Your shot'),
      color: player ? String(player.color || '') : '',
      club: player ? club : '',
      stats: statList(fl),
      finish: finishInfo(fl),
      apexText: !fl.isPutt && apex !== null && apex > 0 ? `Apex ${Math.round(apex)} ft` : '',
      speedText: speed !== null && speed > 0 ? `${Math.round(speed)} mph ball` : '',
      note: notable && shot.verdict ? String(shot.verdict).replace(/ · Next up: .*$/, '') : '',
      next: nextInfo(turn, phase, flying?.player?.name || ''),
    };
  }

  /** Where the player is aiming, in words. Feet on the green, yards elsewhere. */
  function aimText(gs) {
    const s = gs || {};
    const t = s.aimTarget;
    if (t) {
      const onGreen = s.lie === 'green';
      const unit = onGreen ? 'ft' : 'yd';
      const per = onGreen ? 3 : 1;
      const side = Math.round(Math.abs(num(t.lateralYds) || 0) * per);
      const where = side ? `${side} ${unit} ${t.lateralYds < 0 ? 'left' : 'right'}` : 'straight';
      return `Aim ${where} · ${Math.round((num(t.carryYds) || 0) * per)} ${unit}`;
    }
    const deg = num(s.aimOffsetDeg) || 0;
    return deg ? `Aim ${Math.abs(deg)}° ${deg < 0 ? 'left' : 'right'}` : 'Aim straight';
  }

  /** What someone standing on the mat needs to know before swinging: who is up, which shot, where they aim. */
  function turnBanner(gs) {
    const s = gs || {};
    const done = (who, hint) => ({ who, color: '', shot: '', aim: '', hint });
    if (s.gameMode === 'ctp' && s.ctpComplete) return done('Closest to pin complete', '');
    if (s.gameMode !== 'ctp' && s.lie === 'holed') return done('Hole complete', 'Enter for the next hole');
    const turn = turnFromState(s);
    return {
      who: turn.player ? String(turn.player.name || '') : 'Your shot',
      color: turn.player ? String(turn.player.color || '') : '',
      shot: s.gameMode === 'ctp' ? `Shot ${(s.ctpAttempts || 0) + 1} of ${s.ctpMaxAttempts || 10}` : `Stroke ${(s.strokeNum || 0) + 1}`,
      aim: aimText(s),
      hint: 'Arrows aim',
    };
  }

  /** Read the current turn out of a golf store state. */
  function turnFromState(gs) {
    const s = gs || {};
    const player = s.gameMode === 'scramble' && Array.isArray(s.players) ? (s.players[s.activePlayerIdx] || s.players[0] || null) : null;
    return {
      mode: s.gameMode,
      lie: s.lie,
      player,
      remainingYds: s.remainingYds,
      remainingFt: s.remainingFt,
      ctpAttempts: s.ctpAttempts,
      ctpMaxAttempts: s.ctpMaxAttempts,
      ctpComplete: s.ctpComplete,
    };
  }

  /** Anything that changes what the current turn looks like; a replay stops when this moves. */
  function turnKey(gs) {
    const s = gs || {};
    return [
      s.courseId, s.gameMode, s.holeIdx, s.strokeNum, s.lie, s.activePlayerIdx,
      s.ballPos?.x, s.ballPos?.y, s.aimOffsetDeg, s.aimTarget?.x, s.aimTarget?.y,
      s.teePreset, s.pinPreset, s.windPreset, s.lastShot?.seq,
    ].join('|');
  }

  /* ---------------------------------------------------------------- where the card sits */

  /** `tops` = the room to leave for the course pills, when they are taller than usual. */
  function cardRect(box, side, vert, width, height, tops = CARD_TOP) {
    const w = box.w;
    const x = side === 'left' ? CARD_EDGE : width - CARD_EDGE - w;
    // The full card fills the side; smaller ones sit in a corner.
    if (box.size === 'full') return { x, y: tops[side], w, h: Math.max(0, height - tops[side] - CARD_BOTTOM) };
    return { x, y: vert === 'top' ? tops[side] : height - CARD_BOTTOM - box.h, w, h: box.h };
  }

  /** How much of what matters a rectangle hides: the ball counts most, then the flag, then the aim line. */
  function coverCost(rect, points, width, height) {
    const margin = width * 0.015;
    const weight = { ball: 1000, pin: 100, target: 100 };
    let cost = 0;
    for (const p of points || []) {
      const x = p.x * width;
      const y = p.y * height;
      if (x >= rect.x - margin && x <= rect.x + rect.w + margin && y >= rect.y - margin && y <= rect.y + rect.h + margin) {
        cost += weight[p.kind] || 1;
      }
    }
    return cost;
  }

  /**
   * Pick the card's size and corner so it hides none of the ball, flag or aim line. `boxes` lists the sizes
   * to try, biggest first, as `{ size, w, h }`; `points` are `{ kind, x, y }` in 0..1 of the view.
   * The side away from where the player is aiming is tried first.
   */
  function choosePlacement({ points = [], width, height, boxes = [], current = null, tops = CARD_TOP }) {
    const aim = points.find((p) => p.kind === 'target') || points.find((p) => p.kind === 'pin');
    let first = current?.side || 'right';
    if (aim && aim.x > 0.53) first = 'left';
    else if (aim && aim.x < 0.47) first = 'right';
    const sides = [first, first === 'left' ? 'right' : 'left'];
    let best = null;
    for (const box of boxes) {
      for (const side of sides) {
        for (const vert of box.size === 'full' ? ['top'] : ['top', 'bottom']) {
          const rect = cardRect(box, side, vert, width, height, tops);
          const cost = coverCost(rect, points, width, height);
          const pick = { size: box.size, side, vert, rect, cost };
          if (cost === 0) return pick;
          if (!best || cost < best.cost) best = pick;
        }
      }
    }
    return best;
  }

  /* ---------------------------------------------------------------- mini flight pictures */

  /** Flight points as `{ x: lateral yd, y: downrange yd, h: height ft }`. */
  function flightPoints(flight) {
    const fl = flight || {};
    if (Array.isArray(fl.points3d) && fl.points3d.length >= 2) {
      return fl.points3d.map((p) => ({ x: Number(p.z) || 0, y: Number(p.x) || 0, h: Number(p.y) || 0 }));
    }
    if (!fl.from || !fl.to) return [];
    return [{ x: fl.from.x, y: fl.from.y, h: 0 }, { x: fl.to.x, y: fl.to.y, h: 0 }];
  }

  /**
   * Shared frame for both pictures: `u` runs from where the shot started toward the pin, `v` is to the
   * right of that line. Both views use the same `u` scale so the profile lines up under the map.
   */
  function buildFrame(shot, width, height) {
    const fl = shot?.flight || {};
    const hole = shot?.hole || {};
    const from = fl.from || { x: 0, y: 0 };
    const pin = { x: num(hole.green?.cx) ?? 0, y: num(hole.green?.cy) ?? num(hole.yds) ?? 150 };
    let fx = pin.x - from.x;
    let fy = pin.y - from.y;
    if (Math.hypot(fx, fy) < 1) {
      fx = (fl.to?.x ?? from.x) - from.x;
      fy = (fl.to?.y ?? from.y + 1) - from.y;
    }
    const len = Math.hypot(fx, fy);
    fx = len > 0 ? fx / len : 0;
    fy = len > 0 ? fy / len : 1;
    const toUv = (p) => {
      const dx = p.x - from.x;
      const dy = p.y - from.y;
      return { u: dx * fx + dy * fy, v: dx * fy - dy * fx };
    };
    const pts = flightPoints(fl);
    const extent = [...pts, from, pin];
    if (fl.to) extent.push(fl.to);
    if (fl.carryPos) extent.push(fl.carryPos);
    const uv = extent.map(toUv);
    let uMin = Math.min(...uv.map((p) => p.u));
    let uMax = Math.max(...uv.map((p) => p.u));
    const vMin = Math.min(...uv.map((p) => p.v));
    const vMax = Math.max(...uv.map((p) => p.v));
    const minSpan = fl.isPutt ? 4 : 16;
    if (uMax - uMin < minSpan) {
      const mid = (uMax + uMin) / 2;
      uMin = mid - minSpan / 2;
      uMax = mid + minSpan / 2;
    }
    const pad = (uMax - uMin) * 0.07;
    uMin -= pad;
    uMax += pad;
    const vSpan = (vMax - vMin) + pad * 2;
    const scale = Math.min(width / (uMax - uMin), height / Math.max(1, vSpan));
    const uMid = (uMin + uMax) / 2;
    const vMid = (vMin + vMax) / 2;
    const X = (u) => width / 2 + (u - uMid) * scale;
    return {
      width,
      height,
      scale,
      from,
      pin,
      points: pts,
      toUv,
      X,
      project: (p) => {
        const q = toUv(p);
        return { x: X(q.u), y: height / 2 + (q.v - vMid) * scale };
      },
      worldAt: (u) => ({ x: from.x + fx * u, y: from.y + fy * u }),
      uRange: [uMid - width / (2 * scale), uMid + width / (2 * scale)],
    };
  }

  /** Index of the point where the ball first came down, so the roll can be drawn differently. */
  function carryIndex(points, flight) {
    const c = flight?.carryPos;
    if (!c || flight.isPutt || points.length < 3) return points.length - 1;
    let best = points.length - 1;
    let bestD = Infinity;
    for (let i = Math.floor(points.length * 0.25); i < points.length; i += 1) {
      const d = Math.hypot(points[i].x - c.x, points[i].y - c.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  function polygon(ctx, pts, fill) {
    if (!pts.length) return;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function polyline(ctx, pts, color, width, dash = []) {
    if (pts.length < 2) return;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.setLineDash?.(dash);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash?.([]);
  }

  function dot(ctx, p, r, fill, stroke = null, width = 2) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  function flag(ctx, base, height, s) {
    polyline(ctx, [base, { x: base.x, y: base.y - height }], '#ffffff', 2 * s);
    polygon(ctx, [
      { x: base.x, y: base.y - height },
      { x: base.x + 10 * s, y: base.y - height + 4 * s },
      { x: base.x, y: base.y - height + 8 * s },
    ], '#ff4d5e');
  }

  function accentColor(shot) {
    if (shot?.flight?.outcome === 'water') return '#fb7185';
    return shot?.player?.color || '#22d3ee';
  }

  function drawTopView(ctx, width, height, shot) {
    if (!ctx || !shot?.flight || !shot.hole || width <= 0 || height <= 0) return null;
    const frame = buildFrame(shot, width, height);
    const hole = shot.hole;
    const s = Math.max(0.6, Math.min(2.2, width / 320));
    const ellipse = (el, fill, cx = el.cx, cy = el.cy) => {
      const pts = [];
      for (let i = 0; i < 28; i += 1) {
        const a = (i / 28) * Math.PI * 2;
        pts.push(frame.project({ x: cx + Math.cos(a) * el.rx, y: cy + Math.sin(a) * el.ry }));
      }
      polygon(ctx, pts, fill);
    };
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#1d4a2a';
    ctx.fillRect(0, 0, width, height);
    const boxes = Array.isArray(hole.waterZones) && hole.waterZones.length ? hole.waterZones : (hole.waterZone ? [hole.waterZone] : []);
    for (const wz of boxes) {
      const x0 = wz.xMin ?? -600;
      const x1 = wz.xMax ?? 600;
      const y0 = wz.yMin ?? -200;
      const y1 = wz.yMax ?? 900;
      polygon(ctx, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => frame.project({ x, y })), '#1b5583');
    }
    if (hole.teeChute) ellipse(hole.teeChute, '#2c7a3f');
    for (const fw of hole.fairways || []) ellipse(fw, '#2c7a3f');
    const g = hole.green;
    if (g?.rx && g?.ry) ellipse(g, '#52b96b', g.surfaceCx ?? g.cx, g.surfaceCy ?? g.cy);
    for (const b of hole.bunkers || []) ellipse(b, '#dcc78c');
    for (const t of hole.trees || []) {
      dot(ctx, frame.project(t), Math.max(1.5, (t.r || 2.8) * frame.scale), 'rgba(8, 34, 18, 0.85)');
    }

    const start = frame.project(frame.from);
    const pin = frame.project(frame.pin);
    polyline(ctx, [start, pin], 'rgba(255,255,255,0.35)', 1.5 * s, [4 * s, 5 * s]);

    const line = frame.points.map(frame.project);
    const ci = carryIndex(frame.points, shot.flight);
    const accent = accentColor(shot);
    polyline(ctx, line.slice(0, ci + 1), 'rgba(3, 10, 20, 0.75)', 7 * s);
    polyline(ctx, line.slice(0, ci + 1), accent, 4 * s);
    polyline(ctx, line.slice(ci), '#ffffff', 2.5 * s, [3 * s, 5 * s]);
    flag(ctx, pin, 16 * s, s);
    dot(ctx, start, 3.5 * s, '#ffffff');
    if (ci < line.length - 1) dot(ctx, line[ci], 4 * s, null, '#ffffff', 2 * s);
    const end = line[line.length - 1];
    if (end) dot(ctx, end, 6 * s, accent, '#ffffff', 2.5 * s);
    return frame;
  }

  /** Side profile under the map. `env.heightFt(hole,x,y)` and `env.lieAt(hole,x,y)` come from golfGame.js. */
  function drawSideView(ctx, width, height, shot, frame, env = {}) {
    if (!ctx || !shot?.flight || !frame || width <= 0 || height <= 0) return false;
    const hole = shot.hole;
    const heightFt = typeof env.heightFt === 'function' ? env.heightFt : () => 0;
    const lieAt = typeof env.lieAt === 'function' ? env.lieAt : () => 'rough';
    const s = Math.max(0.6, Math.min(2.2, width / 320));
    const sx = width / frame.width;
    const X = (u) => frame.X(u) * sx;
    const [u0, u1] = frame.uRange;
    const steps = 48;
    const ground = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = u0 + ((u1 - u0) * i) / steps;
      const w = frame.worldAt(u);
      ground.push({ u, h: heightFt(hole, w.x, w.y), water: lieAt(hole, w.x, w.y) === 'water' });
    }
    const pinUv = frame.toUv(frame.pin);
    const pinH = heightFt(hole, frame.pin.x, frame.pin.y);
    const air = frame.points.map((p) => ({ u: frame.toUv(p).u, h: p.h }));
    const hMin = Math.min(...ground.map((p) => p.h), ...air.map((p) => p.h)) - 4;
    const hMax = Math.max(hMin + (shot.flight.isPutt ? 12 : 34), ...air.map((p) => p.h), ...ground.map((p) => p.h));
    const top = 16 * s;
    const Y = (h) => height - 3 - ((h - hMin) / (hMax - hMin)) * (height - 3 - top);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0a1a2e';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < ground.length - 1; i += 1) {
      const a = ground[i];
      const b = ground[i + 1];
      polygon(ctx, [
        { x: X(a.u), y: Y(a.h) },
        { x: X(b.u) + 0.6, y: Y(b.h) },
        { x: X(b.u) + 0.6, y: height },
        { x: X(a.u), y: height },
      ], a.water ? '#1b5583' : '#2c7a3f');
    }
    flag(ctx, { x: X(pinUv.u), y: Y(pinH) }, Math.min(18 * s, height * 0.4), s);

    const line = air.map((p) => ({ x: X(p.u), y: Y(p.h) }));
    const ci = carryIndex(frame.points, shot.flight);
    const accent = accentColor(shot);
    polyline(ctx, line.slice(0, ci + 1), accent, 3.5 * s);
    polyline(ctx, line.slice(ci), '#ffffff', 2 * s, [3 * s, 4 * s]);
    if (line.length) dot(ctx, line[line.length - 1], 4.5 * s, accent, '#ffffff', 2 * s);

    const apex = num(shot.flight.apexFt);
    if (apex !== null && apex > 0 && !shot.flight.isPutt && air.length > 2) {
      let peak = 0;
      for (let i = 1; i <= ci; i += 1) if (air[i].h > air[peak].h) peak = i;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `700 ${Math.round(12 * s)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`Apex ${Math.round(apex)} ft`, Math.max(38 * s, Math.min(width - 38 * s, line[peak].x)), Math.max(12 * s, line[peak].y - 4 * s));
    }
    return true;
  }

  const api = {
    DWELL_MS,
    COMPACT_AFTER_MS,
    CARD_TOP,
    aimText,
    turnBanner,
    cardRect,
    coverCost,
    choosePlacement,
    clubLabel,
    formatOffline,
    formatToPin,
    finishInfo,
    statList,
    nextInfo,
    buildCard,
    turnFromState,
    turnKey,
    flightPoints,
    buildFrame,
    carryIndex,
    drawTopView,
    drawSideView,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabLastShot = api;
})(typeof window !== 'undefined' ? window : globalThis);

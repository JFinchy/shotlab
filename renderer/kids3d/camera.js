/**
 * Kids Zone 3D camera director: bay view, follow the ball, hero shot of the reaction, back to the bay.
 * Every move is a spring, so interrupting one shot with the next never jumps. Reduced motion skips the
 * follow and moves slowly and less far.
 */
(function (root) {
  'use strict';

  const TL = (typeof module !== 'undefined' && module.exports) ? require('./timeline') : root.ShotLabKids3DTimeline;

  const vec = (a) => ({ x: a[0], y: a[1], z: a[2] });
  const BAY = { pos: [0, 11.2, 11.5], look: [0, 3.4, -18], fov: 46 };

  function createDirector({ reducedMotion = false } = {}) {
    const pos = vec(BAY.pos);
    const look = vec(BAY.look);
    const vPos = { x: 0, y: 0, z: 0 };
    const vLook = { x: 0, y: 0, z: 0 };
    let fov = BAY.fov;
    let vFov = 0;
    let mode = { name: 'bay', pose: BAY };
    let hold = 0;
    let follow = null;
    let target = null; // where a followed ball is heading
    let linger = 0; // how long to stay on the landing before a hero shot takes over
    let queued = null;
    let clock = 0;

    const director = {
      BAY,
      pos, look,
      reducedMotion,
      get fov() { return fov; },
      get mode() { return mode.name; },
      /** The resting view (a game may frame it a little differently). */
      bay(pose) {
        director.home = pose || BAY;
        if (mode.name === 'bay') mode = { name: 'bay', pose: director.home };
      },
      home: BAY,
      follow(getPoint, options) {
        if (director.reducedMotion) return;
        follow = getPoint;
        target = options?.target || null;
        linger = options?.linger || 0;
        queued = null;
        mode = { name: 'follow', pose: null };
        hold = 4;
      },
      /** Frame the payoff for `seconds`, then return to the bay. */
      hero(pose, seconds = 3) {
        if (mode.name === 'follow' && linger > 0) {
          queued = { pose, seconds, in: linger };
          linger = 0;
          return;
        }
        queued = null;
        follow = typeof pose.track === 'function' ? pose.track : null;
        mode = { name: 'hero', pose };
        hold = seconds;
      },
      release() {
        queued = null;
        linger = 0;
        follow = null;
        hold = 0;
        mode = { name: 'bay', pose: director.home };
      },
      /** Jump straight to a pose (first frame, thumbnails). */
      cut(pose) {
        Object.assign(pos, vec(pose.pos));
        Object.assign(look, vec(pose.look));
        fov = pose.fov || BAY.fov;
        [vPos, vLook].forEach((v) => { v.x = 0; v.y = 0; v.z = 0; });
        vFov = 0;
        mode = { name: 'bay', pose };
        director.home = pose;
      },
      update(dt) {
        clock += dt;
        if (queued) {
          queued.in -= dt;
          if (queued.in <= 0) { const q = queued; queued = null; director.hero(q.pose, q.seconds); }
        }
        if (mode.name !== 'bay') {
          hold -= dt;
          if (hold <= 0) director.release();
        }
        let tPos;
        let tLook;
        let tFov;
        let kPos = 16;
        let kLook = 30;
        if (mode.name === 'follow' && follow && target) {
          // A grown-up's shot: hang behind and above the ball, looking between it and where it will land.
          const p = follow();
          tPos = { x: p.x * 0.5 + target.x * 0.15, y: Math.max(12.5, p.y * 0.55 + 9.5), z: Math.min(9.5, Math.max(1, p.z + 21)) };
          tLook = { x: p.x * 0.55 + target.x * 0.45, y: p.y * 0.5 + target.y * 0.35 + 2.2, z: p.z * 0.45 + target.z * 0.55 };
          tFov = 48;
          kPos = 30; kLook = 60;
        } else if (mode.name === 'follow' && follow) {
          const p = follow();
          // Stay high and close to the deck edge, so the floor of the bay never hides a rolling ball.
          tPos = { x: p.x * 0.55, y: Math.max(12.5, p.y * 0.5 + 9), z: Math.min(9, Math.max(-2, p.z + 21)) };
          tLook = { x: p.x * 0.85, y: Math.max(1, p.y * 0.8), z: p.z - 5 };
          tFov = 48;
          kPos = 22; kLook = 45;
        } else {
          const pose = mode.pose || director.home;
          tPos = vec(pose.pos);
          tLook = vec(pose.look);
          tFov = pose.fov || BAY.fov;
          if (follow) {
            const p = follow();
            tLook = { x: tLook.x * 0.3 + p.x * 0.7, y: p.y, z: tLook.z * 0.3 + p.z * 0.7 };
          }
          if (mode.name === 'bay' && !director.reducedMotion) {
            // A very slow drift keeps the idle view alive.
            tPos.x += Math.sin(clock * 0.21) * 0.9;
            tPos.y += Math.sin(clock * 0.17) * 0.25;
          }
          if (director.reducedMotion) { kPos = 7; kLook = 7; } else if (mode.name === 'bay') { kPos = 9; kLook = 12; }
        }
        for (const axis of ['x', 'y', 'z']) {
          [pos[axis], vPos[axis]] = TL.spring(pos[axis], vPos[axis], tPos[axis], kPos, dt);
          [look[axis], vLook[axis]] = TL.spring(look[axis], vLook[axis], tLook[axis], kLook, dt);
        }
        [fov, vFov] = TL.spring(fov, vFov, tFov, 14, dt);
      },
    };
    return director;
  }

  const api = { createDirector, BAY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DCamera = api;
})(typeof window !== 'undefined' ? window : globalThis);

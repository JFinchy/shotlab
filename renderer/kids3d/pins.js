/**
 * Kids Zone 3D: which pin knocks which over (pure; no DOM, no Three.js, no chance).
 *
 * The game rules decide which pins fall. This only orders them so the crash reads right: the ball takes
 * the pins on its line, those topple into their neighbours, and so on back through the rack.
 * World units: the ball travels toward -z.
 */
(function (root) {
  'use strict';

  function unit(x, z) {
    const d = Math.hypot(x, z) || 1;
    return { x: x / d, z: z / d };
  }

  /**
   * @param {{x:number,z:number}[]} positions every pin's spot on the deck
   * @param {number[]} knocked indices the rules knocked down
   * @param {number} ballX where the ball crosses the head pin's row
   * @returns {{i:number,at:number,from:number,dirX:number,dirZ:number}[]} sorted by `at` (seconds after the
   *   ball reaches the front row); `from` is the pin that hit it, or -1 for the ball
   */
  function chain(positions, knocked, ballX, { reach = 1.8, ballReach = 1.5, ballSpeed = 17, pinSpeed = 13 } = {}) {
    const down = [...new Set(knocked)].filter((i) => positions[i]);
    if (!down.length) return [];
    const front = Math.max(...positions.map((p) => p.z));
    const spacing = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    let nearest = Infinity;
    positions.forEach((a, i) => positions.forEach((b, j) => { if (i < j) nearest = Math.min(nearest, spacing(a, b)); }));
    if (!Number.isFinite(nearest)) nearest = 1;

    const best = new Map(); // i -> { at, from, dir }
    const offer = (i, at, from, dir) => {
      const cur = best.get(i);
      if (!cur || at < cur.at) best.set(i, { at, from, dir });
    };
    const byBall = (i) => {
      const p = positions[i];
      offer(i, (front - p.z) / ballSpeed, -1, unit((p.x - ballX) * 1.4, -1));
    };
    down.filter((i) => Math.abs(positions[i].x - ballX) <= ballReach).forEach(byBall);
    // The rules are more generous than the geometry: if nothing is on the line, the closest pin gets it.
    if (!best.size) byBall(down.reduce((a, b) => (Math.abs(positions[b].x - ballX) < Math.abs(positions[a].x - ballX) ? b : a)));

    const done = new Map();
    while (done.size < down.length) {
      let pick = -1;
      best.forEach((v, i) => { if (!done.has(i) && (pick < 0 || v.at < best.get(pick).at)) pick = i; });
      if (pick < 0) {
        // A gap in the rack: the closest fallen pin reaches across to the closest one still waiting.
        let link = null;
        down.filter((i) => !done.has(i)).forEach((i) => done.forEach((v, j) => {
          const d = spacing(positions[i], positions[j]);
          if (!link || d < link.d) link = { i, j, d };
        }));
        offer(link.i, done.get(link.j).at + link.d / pinSpeed, link.j, unit(positions[link.i].x - positions[link.j].x, positions[link.i].z - positions[link.j].z));
        continue;
      }
      const hit = best.get(pick);
      done.set(pick, hit);
      down.forEach((i) => {
        if (done.has(i)) return;
        const d = spacing(positions[i], positions[pick]);
        if (d > nearest * reach) return;
        // Away from the pin that hit it, carrying a little of that pin's own direction.
        const away = unit(positions[i].x - positions[pick].x, positions[i].z - positions[pick].z);
        offer(i, hit.at + d / pinSpeed, pick, unit(away.x + hit.dir.x * 0.5, away.z + hit.dir.z * 0.5));
      });
    }
    return [...done].map(([i, v]) => ({ i, at: v.at, from: v.from, dirX: v.dir.x, dirZ: v.dir.z })).sort((a, b) => a.at - b.at || a.i - b.i);
  }

  const api = { chain };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DPins = api;
})(typeof window !== 'undefined' ? window : globalThis);

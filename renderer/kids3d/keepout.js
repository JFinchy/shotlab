/**
 * Kids Zone 3D: keeping effects off a character's face (pure; no DOM, no Three.js).
 *
 * Faces and particles are compared in camera space, as the camera sees them: (x / depth, y / depth) with
 * depth = -z. A particle further away than the face is left alone (the character hides it by itself).
 */
(function (root) {
  'use strict';

  /** A face sphere in camera space -> { x, y, r, depth } on screen, or null when behind the camera. */
  function project(view, radius) {
    const depth = -view.z;
    if (!(depth > 1) || !(radius > 0)) return null;
    // The far limit sits a little behind the front of the face.
    return { x: view.x / depth, y: view.y / depth, r: radius / depth, depth: depth + radius * 0.5 };
  }

  /**
   * If the camera-space point `p` (with screen half-size `size`) covers a face, move it sideways to the edge
   * of the face circle. Returns true when it moved.
   */
  function pushOut(p, faces, size = 0) {
    let moved = false;
    for (const f of faces) {
      const depth = -p.z;
      if (!f || depth <= 0.5 || depth > f.depth) continue;
      let dx = p.x / depth - f.x;
      let dy = p.y / depth - f.y;
      let d = Math.hypot(dx, dy);
      const need = f.r + size;
      if (d >= need) continue;
      if (d < 1e-6) { dx = 0; dy = 1; d = 1; }
      p.x = (f.x + (dx / d) * need) * depth;
      p.y = (f.y + (dy / d) * need) * depth;
      moved = true;
    }
    return moved;
  }

  /**
   * Would a ring or other open shape of world radius `radius`, centred on camera-space point `p`, draw across
   * a face? Looser than pushOut about depth: a little behind the face still counts.
   */
  function covers(p, faces, radius = 0) {
    const depth = -p.z;
    if (!(depth > 0.5)) return false;
    return faces.some((f) => f && depth <= f.depth + 4 && Math.hypot(p.x / depth - f.x, p.y / depth - f.y) < f.r + radius / depth);
  }

  const api = { project, pushOut, covers, MAX_FACES: 3 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DKeepout = api;
})(typeof window !== 'undefined' ? window : globalThis);

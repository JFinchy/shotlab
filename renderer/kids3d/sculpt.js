/**
 * Kids Zone 3D: tiny signed-distance "clay" modeller (pure; no DOM, no Three.js).
 * Smoothly joined spheres, ellipsoids and tapered capsules are meshed with surface nets, giving creatures
 * one continuous vinyl-toy surface instead of a stack of primitives. Colours are baked per vertex.
 *
 * Part: { s: 'sphere'|'ellipsoid'|'cone'|'plane', op: 'add'|'sub'|'clip'|'paint', color, k,
 *         c: [x,y,z], r (number or [rx,ry,rz]), rot: [rx,ry,rz], a, b, r1, r2, n: [x,y,z], d }
 */
(function (root) {
  'use strict';

  const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const linearRgb = (hex) => [
    srgbToLinear(((hex >> 16) & 255) / 255),
    srgbToLinear(((hex >> 8) & 255) / 255),
    srgbToLinear((hex & 255) / 255),
  ];

  function inverseRotation([rx = 0, ry = 0, rz = 0]) {
    // Transpose of Rz * Ry * Rx.
    const a = Math.cos(rx); const b = Math.sin(rx);
    const c = Math.cos(ry); const d = Math.sin(ry);
    const e = Math.cos(rz); const f = Math.sin(rz);
    return [
      c * e, c * f, -d,
      b * d * e - a * f, b * d * f + a * e, b * c,
      a * d * e + b * f, a * d * f - b * e, a * c,
    ];
  }

  function compile(part) {
    const p = { op: part.op || 'add', k: part.k ?? 0.25, rgb: linearRgb(part.color ?? 0xffffff) };
    if (part.s === 'plane') {
      const [nx, ny, nz] = part.n;
      const len = Math.hypot(nx, ny, nz) || 1;
      p.f = (x, y, z) => (x * nx + y * ny + z * nz) / len - part.d;
      return p;
    }
    if (part.s === 'cone') {
      const [ax, ay, az] = part.a;
      const bx = part.b[0] - ax; const by = part.b[1] - ay; const bz = part.b[2] - az;
      const l2 = bx * bx + by * by + bz * bz || 1e-6;
      const r1 = part.r1; const dr = (part.r2 ?? part.r1) - part.r1;
      p.f = (x, y, z) => {
        const px = x - ax; const py = y - ay; const pz = z - az;
        let h = (px * bx + py * by + pz * bz) / l2;
        h = h < 0 ? 0 : h > 1 ? 1 : h;
        const qx = px - bx * h; const qy = py - by * h; const qz = pz - bz * h;
        return Math.sqrt(qx * qx + qy * qy + qz * qz) - (r1 + dr * h);
      };
      p.box = [0, 1, 2].map((i) => {
        const r = Math.max(part.r1, part.r2 ?? part.r1);
        return [Math.min(part.a[i], part.b[i]) - r, Math.max(part.a[i], part.b[i]) + r];
      });
      return p;
    }
    const [cx, cy, cz] = part.c;
    const radii = Array.isArray(part.r) ? part.r : [part.r, part.r, part.r];
    const [rx, ry, rz] = radii;
    const m = part.rot ? inverseRotation(part.rot) : null;
    p.f = (x, y, z) => {
      let px = x - cx; let py = y - cy; let pz = z - cz;
      if (m) {
        const tx = m[0] * px + m[1] * py + m[2] * pz;
        const ty = m[3] * px + m[4] * py + m[5] * pz;
        pz = m[6] * px + m[7] * py + m[8] * pz;
        px = tx; py = ty;
      }
      const ex = px / rx; const ey = py / ry; const ez = pz / rz;
      const k0 = Math.sqrt(ex * ex + ey * ey + ez * ez);
      const fx = ex / rx; const fy = ey / ry; const fz = ez / rz;
      const k1 = Math.sqrt(fx * fx + fy * fy + fz * fz);
      return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
    };
    const big = part.rot ? Math.max(rx, ry, rz) : 0;
    p.box = [0, 1, 2].map((i) => [part.c[i] - (big || radii[i]), part.c[i] + (big || radii[i])]);
    return p;
  }

  function smin(a, b, k) {
    if (k <= 0) return Math.min(a, b);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  }

  function makeField(parts) {
    const list = parts.map(compile);
    const adds = list.filter((p) => p.op === 'add');
    const cuts = list.filter((p) => p.op === 'sub' || p.op === 'clip');
    const paints = list.filter((p) => p.op === 'paint');
    function distance(x, y, z) {
      let d = 1e9;
      for (let i = 0; i < adds.length; i += 1) d = smin(d, adds[i].f(x, y, z), adds[i].k);
      for (let i = 0; i < cuts.length; i += 1) {
        const c = cuts[i];
        const v = c.op === 'sub' ? -c.f(x, y, z) : c.f(x, y, z);
        d = -smin(-d, -v, c.op === 'sub' ? c.k : 0);
      }
      return d;
    }
    function color(x, y, z, out) {
      let dmin = 1e9;
      const ds = adds.map((p) => { const v = p.f(x, y, z); if (v < dmin) dmin = v; return v; });
      let r = 0; let g = 0; let b = 0; let w = 0;
      for (let i = 0; i < adds.length; i += 1) {
        const blend = Math.max(0.06, adds[i].k * 0.45);
        const t = 1 - (ds[i] - dmin) / blend;
        if (t <= 0) continue;
        const wi = t * t * t;
        r += adds[i].rgb[0] * wi; g += adds[i].rgb[1] * wi; b += adds[i].rgb[2] * wi; w += wi;
      }
      r /= w; g /= w; b /= w;
      for (const p of paints) {
        const v = p.f(x, y, z);
        const edge = 0.05;
        if (v >= edge) continue;
        const t = v <= -edge ? 1 : (edge - v) / (2 * edge);
        r += (p.rgb[0] - r) * t; g += (p.rgb[1] - g) * t; b += (p.rgb[2] - b) * t;
      }
      for (const c of cuts) {
        const v = c.op === 'sub' ? -c.f(x, y, z) : c.f(x, y, z);
        if (v > -0.07) { r = c.rgb[0]; g = c.rgb[1]; b = c.rgb[2]; }
      }
      out[0] = r; out[1] = g; out[2] = b;
      return out;
    }
    function bounds() {
      const b = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]];
      adds.forEach((p) => p.box.forEach((v, i) => {
        b[i][0] = Math.min(b[i][0], v[0]); b[i][1] = Math.max(b[i][1], v[1]);
      }));
      return b;
    }
    return { distance, color, bounds };
  }

  /**
   * Mesh the parts. `res` = cells along the longest side.
   * @returns {{ positions: Float32Array, normals: Float32Array, colors: Float32Array, indices: Uint32Array }}
   */
  function mesh(parts, res = 48) {
    const field = makeField(parts);
    const box = field.bounds();
    const span = Math.max(...box.map((v) => v[1] - v[0]));
    const h = span / res;
    const min = box.map((v) => v[0] - h * 2);
    const n = box.map((v, i) => Math.ceil((v[1] + h * 2 - min[i]) / h) + 1);
    const [nx, ny, nz] = n;
    const values = new Float32Array(nx * ny * nz);
    for (let k = 0; k < nz; k += 1) {
      for (let j = 0; j < ny; j += 1) {
        for (let i = 0; i < nx; i += 1) {
          values[i + nx * (j + ny * k)] = field.distance(min[0] + i * h, min[1] + j * h, min[2] + k * h);
        }
      }
    }
    const cx = nx - 1; const cy = ny - 1; const cz = nz - 1;
    const cellVert = new Int32Array(cx * cy * cz).fill(-1);
    const pos = [];
    const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const v = new Array(8);
    for (let k = 0; k < cz; k += 1) {
      for (let j = 0; j < cy; j += 1) {
        for (let i = 0; i < cx; i += 1) {
          const base = i + nx * (j + ny * k);
          let inside = 0;
          for (let c = 0; c < 8; c += 1) { v[c] = values[base + corner[c]]; if (v[c] < 0) inside += 1; }
          if (inside === 0 || inside === 8) continue;
          let sx = 0; let sy = 0; let sz = 0; let count = 0;
          for (let e = 0; e < 12; e += 1) {
            const a = edges[e][0]; const b = edges[e][1];
            if ((v[a] < 0) === (v[b] < 0)) continue;
            const t = v[a] / (v[a] - v[b]);
            sx += (a & 1) + ((b & 1) - (a & 1)) * t;
            sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
            sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
            count += 1;
          }
          cellVert[i + cx * (j + cy * k)] = pos.length / 3;
          pos.push(min[0] + (i + sx / count) * h, min[1] + (j + sy / count) * h, min[2] + (k + sz / count) * h);
        }
      }
    }
    const idx = [];
    const cell = (i, j, k) => cellVert[i + cx * (j + cy * k)];
    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) idx.push(a, c, b, a, d, c);
      else idx.push(a, b, c, a, c, d);
    };
    for (let k = 0; k < nz; k += 1) {
      for (let j = 0; j < ny; j += 1) {
        for (let i = 0; i < nx; i += 1) {
          const p = i + nx * (j + ny * k);
          const inside = values[p] < 0;
          if (i < cx && j > 0 && k > 0 && j < ny - 1 && k < nz - 1 && inside !== (values[p + 1] < 0)) {
            quad(cell(i, j - 1, k - 1), cell(i, j, k - 1), cell(i, j, k), cell(i, j - 1, k), !inside);
          }
          if (j < cy && i > 0 && k > 0 && i < nx - 1 && k < nz - 1 && inside !== (values[p + nx] < 0)) {
            quad(cell(i - 1, j, k - 1), cell(i - 1, j, k), cell(i, j, k), cell(i, j, k - 1), !inside);
          }
          if (k < cz && i > 0 && j > 0 && i < nx - 1 && j < ny - 1 && inside !== (values[p + nx * ny] < 0)) {
            quad(cell(i - 1, j - 1, k), cell(i, j - 1, k), cell(i, j, k), cell(i - 1, j, k), !inside);
          }
        }
      }
    }
    const count = pos.length / 3;
    const positions = new Float32Array(pos);
    const normals = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const rgb = [0, 0, 0];
    const e = h * 0.35;
    for (let i = 0; i < count; i += 1) {
      let x = positions[i * 3]; let y = positions[i * 3 + 1]; let z = positions[i * 3 + 2];
      let gx = 0; let gy = 0; let gz = 0;
      // Two passes: estimate the normal, snap the vertex onto the surface, estimate again.
      for (let pass = 0; pass < 2; pass += 1) {
        const a = field.distance(x + e, y - e, z - e);
        const b = field.distance(x - e, y - e, z + e);
        const c = field.distance(x - e, y + e, z - e);
        const d = field.distance(x + e, y + e, z + e);
        gx = a - b - c + d; gy = -a - b + c + d; gz = -a + b - c + d;
        const len = Math.hypot(gx, gy, gz) || 1;
        gx /= len; gy /= len; gz /= len;
        if (pass === 0) {
          const dist = Math.max(-h, Math.min(h, field.distance(x, y, z)));
          x -= gx * dist; y -= gy * dist; z -= gz * dist;
        }
      }
      positions[i * 3] = x; positions[i * 3 + 1] = y; positions[i * 3 + 2] = z;
      normals[i * 3] = gx; normals[i * 3 + 1] = gy; normals[i * 3 + 2] = gz;
      field.color(x, y, z, rgb);
      colors[i * 3] = rgb[0]; colors[i * 3 + 1] = rgb[1]; colors[i * 3 + 2] = rgb[2];
    }
    return { positions, normals, colors, indices: new Uint32Array(idx) };
  }

  const cache = new Map();
  /** Meshed data by key: a creature is sculpted once per app run, however often its game is reopened. */
  function cached(key, parts, res) {
    let m = cache.get(key);
    if (!m) { m = mesh(parts, res); cache.set(key, m); }
    return m;
  }

  function toGeometry(THREE, data) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
    g.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
    g.setIndex(new THREE.BufferAttribute(data.indices, 1));
    return g;
  }

  const api = { mesh, cached, toGeometry, makeField, linearRgb };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DSculpt = api;
})(typeof window !== 'undefined' ? window : globalThis);

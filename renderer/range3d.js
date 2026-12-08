/**
 * ShotLab — Practice Box 1 Interactive 3D TopTracer Driving Range Dome (UMD).
 * Displays animated 3D shot trajectory plasma ribbons, bounce/rollout tail, apex drop-line,
 * multi-shot 3D dispersion ribbons (last 8 session shots), and Tour/Goal reference 3D arcs
 * over a floodlit mowed driving range with 50y–300y yardage rings & target flags.
 *
 * Exposes `window.ShotLabRange3D` in Electron renderer and `module.exports` in Node.js.
 */
(function (root) {
  'use strict';

  function getTHREE() {
    if (root && root.THREE) return root.THREE;
    if (typeof window !== 'undefined' && window.THREE) return window.THREE;
    if (typeof globalThis !== 'undefined' && globalThis.THREE) return globalThis.THREE;
    return null;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  let cachedWebGL = { threeRef: null, docRef: null, result: null };

  function isWebGLAvailable() {
    try {
      const THREE = getTHREE();
      const doc = typeof document !== 'undefined' ? document : null;
      if (!THREE || !THREE.WebGLRenderer || !doc || typeof doc.createElement !== 'function') {
        return false;
      }
      if (cachedWebGL.threeRef === THREE && cachedWebGL.docRef === doc && cachedWebGL.result !== null) {
        return cachedWebGL.result;
      }
      const c = doc.createElement('canvas');
      if (!c || typeof c.getContext !== 'function') return false;
      const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) {
        cachedWebGL = { threeRef: THREE, docRef: doc, result: false };
        return false;
      }
      try {
        gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
      } catch (_) {}
      cachedWebGL = { threeRef: THREE, docRef: doc, result: true };
      return true;
    } catch (_) {
      return false;
    }
  }

  const TEXTURE_PROPS = [
    'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap',
    'alphaMap', 'aoMap', 'bumpMap', 'displacementMap', 'envMap',
    'lightMap', 'specularMap',
  ];

  function disposeMaterial(mat, seen) {
    if (!mat || (seen && seen.has(mat))) return;
    if (seen) seen.add(mat);
    for (const k of TEXTURE_PROPS) {
      const tex = mat[k];
      if (tex && typeof tex.dispose === 'function' && (!seen || !seen.has(tex))) {
        if (seen) seen.add(tex);
        tex.dispose();
      }
    }
    if (typeof mat.dispose === 'function') mat.dispose();
  }

  function disposeObjectTree(node, seen = new Set()) {
    if (!node) return;
    if (typeof node.traverse === 'function') {
      node.traverse((obj) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function' && !seen.has(obj.geometry)) {
          seen.add(obj.geometry);
          obj.geometry.dispose();
        }
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            for (const m of obj.material) disposeMaterial(m, seen);
          } else {
            disposeMaterial(obj.material, seen);
          }
        }
      });
    } else {
      if (node.geometry && typeof node.geometry.dispose === 'function' && !seen.has(node.geometry)) {
        seen.add(node.geometry);
        node.geometry.dispose();
      }
      if (node.material) disposeMaterial(node.material, seen);
    }
    if (typeof node.clear === 'function') node.clear();
  }

  function parseHexColor(val, fallback = 0x22d3ee) {
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string') {
      const s = val.trim().replace(/^#/, '');
      if (/^[0-9a-f]{6}$/i.test(s)) return parseInt(s, 16);
      if (/^[0-9a-f]{3}$/i.test(s)) return parseInt(s[0] + s[0] + s[1] + s[1] + s[2] + s[2], 16);
    }
    return fallback;
  }

  /**
   * Convert a shot flight into Three.js 3D world vectors:
   * x = lateralYds (+ right, - left)
   * y = heightFt / 3.0
   * z = -downrangeYds
   */
  function extractRangePoints(THREE, flight) {
    if (!flight || !THREE.Vector3) return [];
    const ptsIn = Array.isArray(flight.points) ? flight.points : [];
    const carryYds = Math.max(1, Number(flight.carryYds) || 120);
    const totalOff = Number(flight.offlineYds) || 0;
    const curveYds = Number(flight.curveYds) || 0;
    const startDirLat = totalOff - curveYds;
    const raw = [];

    if (ptsIn.length >= 2) {
      for (const p of ptsIn) {
        const down = Number(p.x) || 0;
        const hFt = Math.max(0, Number(p.y) || 0);
        let lat = (p.z != null && p.z !== '') ? Number(p.z) : NaN;
        if (!Number.isFinite(lat)) {
          const u = clamp(down / carryYds, 0, 1.3);
          lat = startDirLat * u + curveYds * (u * u);
        }
        raw.push(new THREE.Vector3(lat, hFt / 3.0, -down));
      }
    } else {
      const apexFt = Math.max(4, Number(flight.apexFt) || 40);
      const steps = 20;
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const down = carryYds * u;
        const hFt = 4 * apexFt * u * (1 - u);
        const lat = startDirLat * u + curveYds * (u * u);
        raw.push(new THREE.Vector3(lat, hFt / 3.0, -down));
      }
    }

    // Deduplicate coincident vertices
    const clean = [];
    for (const v of raw) {
      if (!clean.length) {
        clean.push(v);
        continue;
      }
      const prev = clean[clean.length - 1];
      const d2 = (v.x - prev.x) ** 2 + (v.y - prev.y) ** 2 + (v.z - prev.z) ** 2;
      if (d2 > 1e-5) clean.push(v);
    }
    return clean;
  }

  function buildRangeEnvironment(THREE) {
    const grp = new THREE.Group();
    grp.name = 'range3d_environment';

    // 1. Mowed Driving Range Turf Floor (160y wide x 350y deep)
    if (THREE.PlaneGeometry && THREE.Float32BufferAttribute) {
      const w = 160;
      const d = 350;
      const segX = 24;
      const segZ = 70;
      const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
      geo.rotateX?.(-Math.PI / 2);
      const pos = geo.attributes.position;
      const cols = new Float32Array(pos.count * 3);
      const c = typeof THREE.Color === 'function' ? new THREE.Color() : { r: 0.1, g: 0.3, b: 0.2, setHex() {} };

      for (let i = 0; i < pos.count; i += 1) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i) - 160; // range from +15y behind tee to -335y downrange
        pos.setZ(i, vz);
        const down = -vz;
        const stripe = Math.floor((down + 40) / 10) % 2 === 0;
        const inAisle = Math.abs(vx) <= 22;
        if (Math.abs(vx) > 48) {
          c.setHex(0x0b1f16);
        } else if (inAisle) {
          c.setHex(stripe ? 0x165336 : 0x12452d);
        } else {
          c.setHex(stripe ? 0x124029 : 0x0f3622);
        }
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      }
      pos.needsUpdate = true;
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      geo.computeVertexNormals?.();
      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.04,
      });
      const floor = new THREE.Mesh(geo, mat);
      floor.receiveShadow = true;
      grp.add(floor);
    }

    // 2. Crisp Centerline Target Guide + Glowing Yardage Arcs (50y .. 300y)
    if (THREE.BufferGeometry && THREE.Line && THREE.LineBasicMaterial && THREE.Float32BufferAttribute) {
      const centerGeo = new THREE.BufferGeometry();
      centerGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array([0, 0.06, 0, 0, 0.06, -320]), 3));
      const centerMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
      grp.add(new THREE.Line(centerGeo, centerMat));

      const arcMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.28 });
      const arcSegs = 28;
      for (const distYds of [50, 100, 150, 200, 250, 300]) {
        const pts = new Float32Array((arcSegs + 1) * 3);
        const spanRad = 0.42;
        for (let i = 0; i <= arcSegs; i += 1) {
          const a = ((i / arcSegs) - 0.5) * spanRad * 2;
          pts[i * 3] = Math.sin(a) * distYds;
          pts[i * 3 + 1] = 0.06;
          pts[i * 3 + 2] = -Math.cos(a) * distYds;
        }
        const aGeo = new THREE.BufferGeometry();
        aGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        grp.add(new THREE.Line(aGeo, arcMat));
      }
    }

    // 3. Target Green Pads & Illuminated Pin Flags at 100y, 150y, 200y, 250y
    if (THREE.CircleGeometry && THREE.CylinderGeometry) {
      const targetGreens = [
        { y: 100, r: 7, hex: 0x34d399 },
        { y: 150, r: 9, hex: 0x22d3ee },
        { y: 200, r: 11, hex: 0xfacc15 },
        { y: 250, r: 12, hex: 0xf472b6 },
      ];
      const padMat = new THREE.MeshBasicMaterial({ color: 0x1e7a48, transparent: true, opacity: 0.72 });
      const poleGeo = new THREE.CylinderGeometry(0.10, 0.12, 3.6, 8);
      const poleMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

      for (const tg of targetGreens) {
        const padGeo = new THREE.CircleGeometry(tg.r, 24);
        padGeo.rotateX?.(-Math.PI / 2);
        const pad = new THREE.Mesh(padGeo, padMat);
        pad.position?.set(0, 0.08, -tg.y);
        grp.add(pad);

        if (THREE.RingGeometry) {
          const ringGeo = new THREE.RingGeometry(tg.r - 0.35, tg.r + 0.15, 24);
          ringGeo.rotateX?.(-Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({ color: tg.hex, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.position?.set(0, 0.10, -tg.y);
          grp.add(ring);
        }

        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position?.set(0, 1.8, -tg.y);
        grp.add(pole);

        if (THREE.ConeGeometry) {
          const flagGeo = new THREE.ConeGeometry(0.45, 1.25, 4);
          flagGeo.rotateZ?.(-Math.PI / 2);
          const flagMat = new THREE.MeshBasicMaterial({ color: tg.hex });
          const flag = new THREE.Mesh(flagGeo, flagMat);
          flag.position?.set(0.65, 3.3, -tg.y);
          grp.add(flag);
        }
      }
    }

    // 4. Range Tee Mat at Origin
    if (THREE.BoxGeometry) {
      const matGeo = new THREE.BoxGeometry(3.6, 0.08, 2.6);
      const matMat = new THREE.MeshStandardMaterial({ color: 0x164e32, roughness: 0.7 });
      const teeMat = new THREE.Mesh(matGeo, matMat);
      teeMat.position?.set(0, 0.04, 0);
      grp.add(teeMat);
    }

    return grp;
  }

  function createRangeStage(container, opts = {}) {
    if (!container) return null;
    const THREE = getTHREE();
    if (!THREE || !THREE.WebGLRenderer) return null;
    const onToggle2D = typeof opts.onToggle2D === 'function' ? opts.onToggle2D : null;

    let disposed = false;
    let renderer = null;
    let scene = null;
    let camera = null;
    let envGroup = null;
    let shotGroup = null;
    let ballMesh = null;
    let resizeObs = null;
    let animRaf = null;
    let viewPreset = 'behind'; // 'behind' | 'side' | 'top'
    let orbitYaw = 0.24;
    let orbitPitch = 0.22;
    let orbitDist = 42;
    let curMidZ = -70;
    let curCarry = 140;
    let curApex = 22;
    let curTotalOff = 0;
    let dragging = false;
    let lastPtr = { x: 0, y: 0 };
    let ribbonMeta = null;

    container.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'range3d-canvas';
    canvas.setAttribute?.('aria-label', '3D TopTracer Driving Range');
    container.appendChild(canvas);

    // Compact TopTracer HUD pills
    const hudTop = document.createElement('div');
    hudTop.className = 'range3d-hud';
    const badgeEl = document.createElement('span');
    badgeEl.className = 'range3d-badge';
    badgeEl.textContent = '3D TOPTRACER';
    const pillsWrap = document.createElement('div');
    pillsWrap.className = 'range3d-pills';

    const viewBtns = new Map();
    const views = [
      ['behind', 'Behind'],
      ['side', 'Side'],
      ['top', 'Top'],
      ['2d', '2D'],
    ];
    for (const [id, lbl] of views) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `range3d-pill${id === viewPreset ? ' active' : ''}`;
      btn.textContent = lbl;
      btn.dataset.rangeView = id;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (id === '2d') {
          onToggle2D?.();
          return;
        }
        setView(id);
      });
      pillsWrap.appendChild(btn);
      viewBtns.set(id, btn);
    }
    hudTop.appendChild(badgeEl);
    hudTop.appendChild(pillsWrap);
    container.appendChild(hudTop);

    const rect = typeof container.getBoundingClientRect === 'function' ? container.getBoundingClientRect() : null;
    const initW = Math.max(220, Math.round(rect?.width || container.clientWidth || 320));
    const initH = Math.max(120, Math.round(rect?.height || container.clientHeight || 166));

    let contextLost = false;
    const onContextLost = (ev) => {
      ev?.preventDefault?.();
      contextLost = true;
      stopAnim();
    };
    const onContextRestored = () => {
      contextLost = false;
      renderFrame();
    };
    canvas.addEventListener?.('webglcontextlost', onContextLost, false);
    canvas.addEventListener?.('webglcontextrestored', onContextRestored, false);

    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (_) {
      canvas.removeEventListener?.('webglcontextlost', onContextLost, false);
      canvas.removeEventListener?.('webglcontextrestored', onContextRestored, false);
      container.innerHTML = '';
      return null;
    }

    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    renderer.setPixelRatio?.(dpr);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    if (THREE.ACESFilmicToneMapping && 'toneMapping' in renderer) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
    }
    renderer.setSize?.(initW, initH, false);

    scene = new THREE.Scene();
    if (typeof THREE.Color === 'function') {
      scene.background = new THREE.Color(0x060d1c);
    }
    if (typeof THREE.Fog === 'function') {
      scene.fog = new THREE.Fog(0x060d1c, 190, 460);
    }
    camera = new THREE.PerspectiveCamera(46, initW / Math.max(1, initH), 0.5, 900);

    if (typeof THREE.AmbientLight === 'function') {
      scene.add(new THREE.AmbientLight(0xcbe8ff, 0.55));
    }
    if (typeof THREE.HemisphereLight === 'function') {
      scene.add(new THREE.HemisphereLight(0x9bd3ff, 0x163822, 0.92));
    }
    if (typeof THREE.DirectionalLight === 'function') {
      const sun = new THREE.DirectionalLight(0xfef3c7, 1.45);
      sun.position?.set(40, 85, 30);
      scene.add(sun);
    }

    envGroup = buildRangeEnvironment(THREE);
    shotGroup = new THREE.Group();
    shotGroup.name = 'range3d_shots';
    scene.add(envGroup);
    scene.add(shotGroup);

    function applyCameraForPreset() {
      if (!camera) return;
      if (viewPreset === 'side') {
        const span = Math.max(40, curCarry);
        const sideDist = clamp(span * 0.72, 26, 155);
        const tgt = { x: curTotalOff * 0.4, y: Math.max(2.5, curApex * 0.38), z: -span * 0.52 };
        const pos = {
          x: tgt.x + Math.cos(orbitYaw) * sideDist,
          y: Math.max(4, curApex * 0.55 + Math.sin(orbitPitch) * 28),
          z: tgt.z + Math.sin(orbitYaw) * sideDist,
        };
        camera.position?.set(pos.x, pos.y, pos.z);
        camera.lookAt?.(tgt.x, tgt.y, tgt.z);
      } else if (viewPreset === 'top') {
        const span = Math.max(50, curCarry);
        const h = clamp(span * 1.12, 48, 260);
        const tgt = { x: curTotalOff * 0.35, y: 0, z: -span * 0.52 };
        camera.position?.set(tgt.x + Math.sin(orbitYaw) * 14, h, tgt.z + Math.cos(orbitYaw) * 14);
        camera.lookAt?.(tgt.x, tgt.y, tgt.z);
      } else {
        // Behind ball angled 3/4 TopTracer perspective so parabola, height & curve pop cleanly
        const span = Math.max(45, curCarry);
        const sideX = Math.sin(orbitYaw) * clamp(span * 0.22, 12, 48);
        const backZ = 18 + Math.cos(orbitYaw) * 8;
        const h = clamp(span * 0.06, 5.5, 14) + Math.max(0, orbitPitch) * 24;
        camera.position?.set(sideX, h, backZ);
        camera.lookAt?.(curTotalOff * 0.45, Math.max(4.5, curApex * 0.42), Math.min(-42, -curCarry * 0.52));
      }
    }

    function renderFrame() {
      if (disposed || !renderer || !scene || !camera) return;
      renderer.render(scene, camera);
    }

    function setView(nextView) {
      if (!['behind', 'side', 'top'].includes(nextView)) return;
      viewPreset = nextView;
      orbitYaw = nextView === 'behind' ? 0.24 : 0;
      orbitPitch = nextView === 'behind' ? 0.22 : 0.12;
      viewBtns.forEach((btn, k) => btn.classList.toggle('active', k === viewPreset));
      badgeEl.textContent = `3D TRACER · ${viewPreset.toUpperCase()}`;
      applyCameraForPreset();
      renderFrame();
    }

    function clearShots() {
      if (!shotGroup) return;
      while (shotGroup.children && shotGroup.children.length > 0) {
        const ch = shotGroup.children[shotGroup.children.length - 1];
        shotGroup.remove(ch);
        disposeObjectTree(ch);
      }
      ballMesh = null;
      ribbonMeta = null;
    }

    function stopAnim() {
      if (animRaf !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(animRaf);
      }
      animRaf = null;
    }

    function update(shot, options = {}) {
      if (disposed || !shotGroup) return;
      stopAnim();
      clearShots();

      if (!shot || !shot.flight) {
        curCarry = 140;
        curApex = 22;
        curTotalOff = 0;
        applyCameraForPreset();
        renderFrame();
        return;
      }

      const fl = shot.flight;
      const carry = Math.max(8, Number(fl.carryYds) || 140);
      curCarry = carry;
      curApex = Math.max(6, (Number(fl.apexFt) || 35) / 3.0);
      curTotalOff = Number(fl.offlineYds) || 0;
      curMidZ = -carry * 0.55;

      // 1. Multi-Shot 3D Dispersion Ribbons (up to 7 prior session shots)
      const hist = Array.isArray(options.historyShots) ? options.historyShots : [];
      let histShown = 0;
      for (const hs of hist) {
        if (!hs || hs.id === shot.id || !hs.flight) continue;
        if (histShown >= 7) break;
        const hPts = extractRangePoints(THREE, hs.flight);
        if (hPts.length >= 2 && THREE.CatmullRomCurve3 && THREE.TubeGeometry) {
          const hCurve = new THREE.CatmullRomCurve3(hPts);
          const hGeo = new THREE.TubeGeometry(hCurve, 24, 0.22, 5, false);
          const hMat = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          });
          shotGroup.add(new THREE.Mesh(hGeo, hMat));
          const last = hPts[hPts.length - 1];
          if (THREE.CircleGeometry) {
            const dGeo = new THREE.CircleGeometry(1.15, 14);
            dGeo.rotateX?.(-Math.PI / 2);
            const dMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
            const dMesh = new THREE.Mesh(dGeo, dMat);
            dMesh.position?.set(last.x, 0.14, last.z);
            shotGroup.add(dMesh);
          }
          histShown += 1;
        }
      }

      // 2. Active Reference / Goal Ghost 3D Arcs
      const refs = Array.isArray(options.references) ? options.references : [];
      const shownIds = new Set(Array.isArray(options.shownRefIds) ? options.shownRefIds : []);
      for (const r of refs) {
        if (!r || !shownIds.has(r.id) || !Array.isArray(r.points) || r.points.length < 2) continue;
        const rPts = extractRangePoints(THREE, { points: r.points, carryYds: r.carryYds, offlineYds: 0, curveYds: 0 });
        if (rPts.length >= 2 && THREE.CatmullRomCurve3 && THREE.TubeGeometry) {
          const rCurve = new THREE.CatmullRomCurve3(rPts);
          const rGeo = new THREE.TubeGeometry(rCurve, 28, 0.16, 5, false);
          const rMat = new THREE.MeshBasicMaterial({
            color: parseHexColor(r.color, 0xa855f7),
            transparent: true,
            opacity: 0.46,
            depthWrite: false,
          });
          shotGroup.add(new THREE.Mesh(rGeo, rMat));
        }
      }

      // 3. Primary Shot 3D Plasma Ribbon + Rollout Tail + Apex Drop-Line + Landing Beacon
      const pts = extractRangePoints(THREE, fl);
      if (pts.length >= 2 && THREE.CatmullRomCurve3 && THREE.TubeGeometry) {
        const sev = shot.shotShape?.severity || 'green';
        const tintHex = sev === 'green' ? 0x10f296 : sev === 'yellow' ? 0xf59e0b : sev === 'red' ? 0xef4444 : 0x22d3ee;

        const curve = new THREE.CatmullRomCurve3(pts);
        const segs = 44;
        const rad = 6;
        const coreGeo = new THREE.TubeGeometry(curve, segs, 0.24, rad, false);
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.96 });
        shotGroup.add(new THREE.Mesh(coreGeo, coreMat));

        const haloGeo = new THREE.TubeGeometry(curve, 36, 0.56, rad, false);
        const haloMat = new THREE.MeshBasicMaterial({
          color: tintHex,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        });
        shotGroup.add(new THREE.Mesh(haloGeo, haloMat));

        // Carry Landing Ring + Ball Mesh
        const endPt = pts[pts.length - 1];
        if (THREE.RingGeometry) {
          const lGeo = new THREE.RingGeometry(0.7, 1.45, 24);
          lGeo.rotateX?.(-Math.PI / 2);
          const lMat = new THREE.MeshBasicMaterial({ color: tintHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
          const lMesh = new THREE.Mesh(lGeo, lMat);
          lMesh.position?.set(endPt.x, 0.14, endPt.z);
          shotGroup.add(lMesh);
        }

        // Apex Vertical Measurement Drop Line
        let peakPt = pts[0];
        for (const p of pts) {
          if (p.y > peakPt.y) peakPt = p;
        }
        if (peakPt && peakPt.y > 2 && THREE.Line && THREE.BufferGeometry && THREE.Float32BufferAttribute) {
          const dropGeo = new THREE.BufferGeometry();
          dropGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array([
            peakPt.x, peakPt.y, peakPt.z,
            peakPt.x, 0.1, peakPt.z,
          ]), 3));
          const dropMat = new THREE.LineBasicMaterial({ color: tintHex, transparent: true, opacity: 0.38 });
          shotGroup.add(new THREE.Line(dropGeo, dropMat));
        }

        if (THREE.SphereGeometry) {
          const bGeo = new THREE.SphereGeometry(0.62, 12, 10);
          const bMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
          ballMesh = new THREE.Mesh(bGeo, bMat);
          ballMesh.position?.set(endPt.x, endPt.y + 0.35, endPt.z);
          shotGroup.add(ballMesh);
        }

        const coreTotal = coreGeo.index ? coreGeo.index.count : segs * rad * 6;
        const haloTotal = haloGeo.index ? haloGeo.index.count : 36 * rad * 6;
        ribbonMeta = { curve, coreGeo, haloGeo, coreTotal, haloTotal, segs, rad };
      }

      applyCameraForPreset();

      const shouldAnimate = Boolean(options.animate && typeof requestAnimationFrame === 'function' && ribbonMeta);
      if (!shouldAnimate) {
        renderFrame();
        return;
      }

      const startTs = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const durMs = 680;
      const step = (now) => {
        if (disposed || !ribbonMeta) {
          animRaf = null;
          return;
        }
        const u = clamp(((now || Date.now()) - startTs) / durMs, 0.05, 1.0);
        const cCount = Math.min(ribbonMeta.coreTotal, Math.max(1, Math.round(u * ribbonMeta.segs)) * ribbonMeta.rad * 6);
        const hCount = Math.min(ribbonMeta.haloTotal, Math.max(1, Math.round(u * 36)) * ribbonMeta.rad * 6);
        ribbonMeta.coreGeo.setDrawRange?.(0, cCount);
        ribbonMeta.haloGeo.setDrawRange?.(0, hCount);
        if (ballMesh && typeof ribbonMeta.curve.getPointAt === 'function') {
          const tip = ribbonMeta.curve.getPointAt(u);
          ballMesh.position?.set(tip.x, tip.y + 0.35, tip.z);
        }
        renderFrame();
        if (u < 1.0) {
          animRaf = requestAnimationFrame(step);
        } else {
          animRaf = null;
          ribbonMeta.coreGeo.setDrawRange?.(0, ribbonMeta.coreTotal);
          ribbonMeta.haloGeo.setDrawRange?.(0, ribbonMeta.haloTotal);
          renderFrame();
        }
      };
      animRaf = requestAnimationFrame(step);
    }

    // Pointer drag-to-orbit + double-click reset
    const onPointerDown = (e) => {
      if (e.target && e.target.closest?.('.range3d-pill')) return;
      dragging = true;
      lastPtr = { x: e.clientX || 0, y: e.clientY || 0 };
      canvas.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = (e.clientX || 0) - lastPtr.x;
      const dy = (e.clientY || 0) - lastPtr.y;
      lastPtr = { x: e.clientX || 0, y: e.clientY || 0 };
      orbitYaw = clamp(orbitYaw + dx * 0.009, -1.2, 1.2);
      orbitPitch = clamp(orbitPitch + dy * 0.007, 0.02, 0.85);
      applyCameraForPreset();
      renderFrame();
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onDblClick = () => {
      setView('behind');
    };

    canvas.addEventListener?.('pointerdown', onPointerDown);
    canvas.addEventListener?.('pointermove', onPointerMove);
    canvas.addEventListener?.('pointerup', onPointerUp);
    canvas.addEventListener?.('pointercancel', onPointerUp);
    canvas.addEventListener?.('dblclick', onDblClick);

    if (typeof ResizeObserver === 'function') {
      resizeObs = new ResizeObserver(() => {
        if (disposed || !renderer || !camera) return;
        const r = container.getBoundingClientRect?.();
        const w = Math.max(160, Math.round(r?.width || container.clientWidth || 320));
        const h = Math.max(100, Math.round(r?.height || container.clientHeight || 166));
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix?.();
        renderer.setSize?.(w, h, false);
        renderFrame();
      });
      resizeObs.observe(container);
    }

    renderFrame();

    function dispose() {
      if (disposed) return;
      disposed = true;
      stopAnim();
      resizeObs?.disconnect?.();
      resizeObs = null;
      canvas.removeEventListener?.('pointerdown', onPointerDown);
      canvas.removeEventListener?.('pointermove', onPointerMove);
      canvas.removeEventListener?.('pointerup', onPointerUp);
      canvas.removeEventListener?.('pointercancel', onPointerUp);
      canvas.removeEventListener?.('dblclick', onDblClick);
      canvas.removeEventListener?.('webglcontextlost', onContextLost, false);
      canvas.removeEventListener?.('webglcontextrestored', onContextRestored, false);
      if (scene) {
        disposeObjectTree(scene);
        scene = null;
      }
      if (renderer) {
        renderer.dispose?.();
        renderer = null;
      }
      envGroup = null;
      shotGroup = null;
      ballMesh = null;
      ribbonMeta = null;
      camera = null;
      container.innerHTML = '';
    }

    return {
      update,
      setView,
      getView: () => viewPreset,
      dispose,
      getState: () => ({ disposed, viewPreset }),
    };
  }

  const api = {
    isWebGLAvailable,
    extractRangePoints,
    createRangeStage,
    disposeObjectTree,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabRange3D = api;
})(typeof window !== 'undefined' ? window : globalThis);

/**
 * ShotLab — Real-Time 3D PBR Clubface & Clubhead Impact Studio (UMD: Node + Electron Renderer).
 * Renders photorealistic 3D forged irons, milled tour wedges, 460cc carbon-crown drivers,
 * and aerodynamic woods/hybrids with procedural studio HDRI lighting, CNC groove normal/bump maps,
 * realistic ball-contact urethane dimple imprints, gear-effect impact animation, and 3D overhead
 * D-Plane delivery geometry.
 *
 * Exposes `window.ShotLabClubhead3D` in Electron renderer and `module.exports` in Node.js.
 */
(function (root) {
  'use strict';

  const DEG = Math.PI / 180;

  const SEV_COLORS = {
    green: '#10f296',
    yellow: '#f59e0b',
    red: '#ef4444',
    neutral: '#38bdf8',
  };

  /**
   * Pixel-calibrated real studio product photography plates (760x424 transparent alpha WebPs).
   * Coordinates (cx, cy, rx, ry) are calibrated in 760x424 pixel-percent space directly against
   * each photograph's CNC hitting zone / scorelines so inferred ball contact lands millimeter-accurate.
   */
  const PHOTO_FACE_MAP = {
    driver: {
      src: '../assets/clubs/driver_face.webp',
      cx: 51.0,
      cy: 55.5,
      rx: 22.0,
      ry: 17.5,
      ballR: 76,
    },
    iron: {
      src: '../assets/clubs/iron_face.webp',
      cx: 58.0,
      cy: 58.5,
      rx: 18.0,
      ry: 16.0,
      ballR: 84,
    },
    wedge: {
      src: '../assets/clubs/wedge_face.webp',
      cx: 57.0,
      cy: 57.0,
      rx: 17.5,
      ry: 17.5,
      ballR: 84,
    },
    hybrid: {
      src: '../assets/clubs/hybrid_face.webp',
      cx: 56.5,
      cy: 57.5,
      rx: 19.5,
      ry: 14.5,
      ballR: 74,
    },
    wood: {
      src: '../assets/clubs/hybrid_face.webp',
      cx: 56.5,
      cy: 57.5,
      rx: 19.5,
      ry: 14.5,
      ballR: 74,
    },
  };

  const DRIVER_TOP_SRC = '../assets/clubs/driver_top.webp';

  function buildPhotoContactSvg(kind, strike, showBall, animate) {
    const cal = PHOTO_FACE_MAP[kind] || PHOTO_FACE_MAP.iron;
    const W = 760;
    const H = 424;
    const cx = (cal.cx / 100) * W;
    const cy = (cal.cy / 100) * H;
    const rx = (cal.rx / 100) * W;
    const ry = (cal.ry / 100) * H;

    const loc = strike && strike.location ? String(strike.location) : 'center';
    const noHotspot = loc === 'unknown' || loc === 'foam_na';
    const coords = (strike && strike.coords) || { x: 0, y: 0 };
    const nx = clamp(Number(coords.x) || 0, -0.95, 0.95);
    const ny = clamp(Number(coords.y) || 0, -0.92, 0.92);
    const hx = cx + nx * rx;
    const hy = cy - ny * ry;
    const color = SEV_COLORS[strike && strike.severity] || SEV_COLORS.green;
    const uid = `ps_${Math.random().toString(36).slice(2, 7)}`;

    // Hex-packed urethane dimple scuff dots inside compressed contact patch
    const dimpleRings = [
      { r: 0, count: 1, dr: 4.0 },
      { r: 12.5, count: 6, dr: 3.6 },
      { r: 24.5, count: 12, dr: 3.2 },
      { r: 34.5, count: 16, dr: 2.4 },
    ];
    let dimplesMarkup = '';
    if (!noHotspot) {
      for (const ring of dimpleRings) {
        for (let i = 0; i < ring.count; i++) {
          const a = (i / ring.count) * Math.PI * 2 + ring.r * 0.04;
          const dx = hx + Math.cos(a) * ring.r;
          const dy = hy + Math.sin(a) * ring.r;
          const op = clamp(0.76 - (ring.r / 42) * 0.45, 0.24, 0.76);
          dimplesMarkup += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${ring.dr}" fill="rgba(15,23,42,${(op * 0.35).toFixed(2)})" stroke="rgba(255,255,255,${op.toFixed(2)})" stroke-width="1.15"/>`;
        }
      }
    }

    const ballR = cal.ballR || 80;
    const animCls = animate ? 'is-animating' : '';

    return `
      <svg viewBox="0 0 ${W} ${H}" class="club3d-photo-overlay ${animCls}" aria-hidden="true">
        <defs>
          <radialGradient id="${uid}_halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.62"/>
            <stop offset="48%" stop-color="${color}" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="${uid}_scuff" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.64"/>
            <stop offset="68%" stop-color="#e2e8f0" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#e2e8f0" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="${uid}_ball" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.54"/>
            <stop offset="52%" stop-color="#cbd5e1" stop-opacity="0.22"/>
            <stop offset="88%" stop-color="#94a3b8" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.38"/>
          </radialGradient>
        </defs>

        <!-- Subtle laser-etched sweet spot reference crosshair -->
        <g opacity="0.46">
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="24" fill="none" stroke="#e2e8f0" stroke-width="1.3" stroke-dasharray="4 4"/>
          <line x1="${(cx - 17).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(cx + 17).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="#e2e8f0" stroke-width="1.3"/>
          <line x1="${cx.toFixed(1)}" y1="${(cy - 17).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(cy + 17).toFixed(1)}" stroke="#e2e8f0" stroke-width="1.3"/>
        </g>

        ${noHotspot ? '' : `
          <!-- Heat bloom + realistic chalky foot-spray dimple contact imprint -->
          <g class="club3d-impact-mark">
            <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="82" fill="url(#${uid}_halo)"/>
            <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="44" fill="url(#${uid}_scuff)"/>
            ${dimplesMarkup}
            <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="43" fill="none" stroke="${color}" stroke-width="3.2"/>
            <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="48" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.62"/>
            <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="6.5" fill="${color}" stroke="#ffffff" stroke-width="2.2"/>
          </g>
          ${animate ? `<circle class="club3d-impact-wave" cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="44" fill="none" stroke="${color}" stroke-width="3"/>` : ''}
          ${showBall ? `
            <!-- True-to-scale translucent Pro V1 golf ball contact silhouette -->
            <g class="club3d-ghost-ball" style="transform-origin:${hx.toFixed(1)}px ${hy.toFixed(1)}px;">
              <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="${ballR}" fill="url(#${uid}_ball)" stroke="rgba(248,250,252,0.52)" stroke-width="1.8"/>
              <ellipse cx="${(hx - ballR * 0.28).toFixed(1)}" cy="${(hy - ballR * 0.30).toFixed(1)}" rx="${(ballR * 0.22).toFixed(1)}" ry="${(ballR * 0.13).toFixed(1)}" transform="rotate(-28 ${(hx - ballR * 0.28).toFixed(1)} ${(hy - ballR * 0.30).toFixed(1)})" fill="rgba(255,255,255,0.42)"/>
            </g>
          ` : ''}
        `}
      </svg>
    `;
  }

  function getTHREE() {
    if (root && root.THREE) return root.THREE;
    if (typeof window !== 'undefined' && window.THREE) return window.THREE;
    if (typeof globalThis !== 'undefined' && globalThis.THREE) return globalThis.THREE;
    return null;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function isWebGLAvailable() {
    try {
      const THREE = getTHREE();
      if (!THREE || !THREE.WebGLRenderer) return false;
      if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function') {
        return false;
      }
      const tmp = document.createElement('canvas');
      if (!tmp || typeof tmp.getContext !== 'function') return false;
      const gl = tmp.getContext('webgl2') || tmp.getContext('webgl') || tmp.getContext('experimental-webgl');
      if (!gl) return false;
      try {
        gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
      } catch (_) {}
      return true;
    } catch (_) {
      return false;
    }
  }

  function resolveClubKind(clubSpec) {
    const cat = clubSpec && clubSpec.category ? String(clubSpec.category).toLowerCase() : 'mid_iron';
    if (cat === 'driver') return 'driver';
    if (cat === 'wood') return 'wood';
    if (cat === 'hybrid') return 'hybrid';
    if (cat === 'wedge') {
      const lib = (root && root.ShotLabSVG) || (typeof require === 'function' ? require('./svg') : null);
      return lib && !lib.usesWedgeDesign(clubSpec) ? 'iron' : 'wedge';
    }
    return 'iron';
  }

  function resolveClubBadge(clubSpec, kind) {
    const code = (clubSpec && clubSpec.code) ? String(clubSpec.code).toUpperCase() : '';
    const style = kind === 'driver' ? '460CC TI'
      : kind === 'wood' ? 'CARBON FW'
      : kind === 'hybrid' ? 'RESCUE TI'
      : kind === 'wedge' ? 'MILLED TOUR'
      : 'FORGED BLADE';
    const loft = clubSpec && clubSpec.loftTag;
    if (kind === 'wedge' && Number.isFinite(loft) && loft > 0) return `${loft}° · ${style}`;
    return code ? `${code} · ${style}` : style;
  }

  function makeCanvas(w, h) {
    if (typeof document !== 'undefined' && document && typeof document.createElement === 'function') {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    return null;
  }

  const TEXTURE_PROPS = [
    'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap',
    'alphaMap', 'aoMap', 'bumpMap', 'displacementMap', 'envMap',
    'lightMap', 'specularMap',
  ];

  function disposeMaterial(mat, seen, keepSet) {
    if (!mat || (seen && seen.has(mat))) return;
    if (seen) seen.add(mat);
    for (const k of TEXTURE_PROPS) {
      const t = mat[k];
      if (t && typeof t.dispose === 'function' && (!keepSet || !keepSet.has(t)) && (!seen || !seen.has(t))) {
        if (seen) seen.add(t);
        t.dispose();
      }
    }
    if (typeof mat.dispose === 'function') mat.dispose();
  }

  function disposeObjectTree(obj, keepSet) {
    if (!obj) return;
    const seen = new Set();
    obj.traverse((child) => {
      if (child.geometry && typeof child.geometry.dispose === 'function' && (!keepSet || !keepSet.has(child.geometry)) && !seen.has(child.geometry)) {
        seen.add(child.geometry);
        child.geometry.dispose();
      }
      if (child.material) {
        if (Array.isArray(child.material)) {
          for (const m of child.material) disposeMaterial(m, seen, keepSet);
        } else {
          disposeMaterial(child.material, seen, keepSet);
        }
      }
    });
  }

  /**
   * Procedural Photography Lightbox Environment Map (PMREM).
   * Gives forged chrome, satin nickel, brushed PVD titanium, and clearcoat carbon
   * crisp Tour-commercial specular bands instead of flat plastic shading.
   */
  function createStudioEnvironment(THREE, renderer) {
    if (!THREE.PMREMGenerator || !renderer || typeof renderer.getContext !== 'function') {
      return { envMap: null, renderTarget: null };
    }
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      if (typeof pmrem.compileEquirectangularShader === 'function') {
        pmrem.compileEquirectangularShader();
      }
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x0a101d);

      const panels = [
        // Main overhead softbox strip — creates razor-sharp chrome topline & crown reflections
        { pos: [0, 6.5, 2.2], rot: [Math.PI / 2.2, 0, 0], size: [12, 4.4], color: 0xffffff, intensity: 3.1 },
        // Broad front-camera beauty diffuser — lights forged satin steel & PVD titanium faces cleanly
        { pos: [0, 1.5, 9.2], rot: [0, Math.PI, 0], size: [14, 6.2], color: 0xe6eefc, intensity: 1.75 },
        // Secondary upper-front specular highlight bar
        { pos: [0.8, 4.2, 7.2], rot: [0.35, Math.PI, 0], size: [9, 2.2], color: 0xffffff, intensity: 2.3 },
        // Left warm studio rim light — wraps chrome hosel & heel curvature
        { pos: [-7.5, 2.2, 1.8], rot: [0, Math.PI / 2, 0], size: [7.5, 5.4], color: 0xffeeda, intensity: 2.0 },
        // Right cool broadcast cyan-white kicker — defines toe edge & carbon twill
        { pos: [7.6, 1.8, 2.5], rot: [0, -Math.PI / 2, 0], size: [7.0, 5.0], color: 0xa5ecff, intensity: 1.8 },
        // Rear rim strip — silhouettes carbon crown & cavity-back contours
        { pos: [0, 3.6, -7.2], rot: [0, 0, 0], size: [10, 3.2], color: 0xdbeafe, intensity: 1.55 },
        // Subtle lower bounce strip — illuminates sole bevel & leading edge
        { pos: [0, -5.8, 2.6], rot: [-Math.PI / 2, 0, 0], size: [10, 5.5], color: 0x334866, intensity: 1.15 },
      ];

      const tempGeo = [];
      const tempMat = [];
      for (const p of panels) {
        const g = new THREE.PlaneGeometry(p.size[0], p.size[1]);
        const c = new THREE.Color(p.color).multiplyScalar(p.intensity);
        const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(g, m);
        mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
        mesh.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
        envScene.add(mesh);
        tempGeo.push(g);
        tempMat.push(m);
      }

      const rt = pmrem.fromScene(envScene, 0.035);
      for (const g of tempGeo) g.dispose();
      for (const m of tempMat) m.dispose();
      pmrem.dispose();
      return { envMap: rt.texture, renderTarget: rt };
    } catch (_) {
      return { envMap: null, renderTarget: null };
    }
  }

  function makeCanvasTex(THREE, canvas, isSRGB) {
    if (!canvas || !THREE.CanvasTexture) return null;
    const tex = new THREE.CanvasTexture(canvas);
    if (isSRGB && 'colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Left end of a wedge scoreline (0..1 across the face texture) at height v (0 = top of the
   * toe), following the top line and heel of the blade outline.
   */
  function wedgeGrooveStart(v) {
    const table = [[0.08, 0.66], [0.18, 0.47], [0.28, 0.34], [0.38, 0.24], [0.5, 0.17], [0.7, 0.14], [0.9, 0.19]];
    if (v <= table[0][0]) return table[0][1];
    for (let i = 1; i < table.length; i++) {
      const [v0, u0] = table[i - 1];
      const [v1, u1] = table[i];
      if (v <= v1) return u0 + (u1 - u0) * ((v - v0) / (v1 - v0));
    }
    return table[table.length - 1][1];
  }

  /**
   * High-resolution CNC-milled Iron / Wedge hitting-zone textures (albedo + bump + roughness).
   * Features horizontal satin brushing, darker bead-blasted central zone, CNC U/V grooves with
   * top-lip highlight bevels, micro-milling laser crosshatch, and white tour alignment bottom groove.
   */
  function createIronFaceTextures(THREE, kind) {
    const W = 512;
    const H = 512;
    const cMap = makeCanvas(W, H);
    const cBump = makeCanvas(W, H);
    const cRough = makeCanvas(W, H);
    if (!cMap || !cBump || !cRough) return { map: null, bumpMap: null, roughnessMap: null };

    const isWedge = kind === 'wedge';
    const ctx = cMap.getContext('2d');
    const bCtx = cBump.getContext('2d');
    const rCtx = cRough.getContext('2d');

    // 1. Base brushed satin steel gradient
    const baseGrad = ctx.createLinearGradient(0, 0, W, H);
    if (isWedge) {
      baseGrad.addColorStop(0, '#b9bfc9');
      baseGrad.addColorStop(0.5, '#9ea5b0');
      baseGrad.addColorStop(1, '#848c98');
    } else {
      baseGrad.addColorStop(0, '#e6ecf5');
      baseGrad.addColorStop(0.45, '#d2dae6');
      baseGrad.addColorStop(1, '#b8c3d3');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    bCtx.fillStyle = '#868686';
    bCtx.fillRect(0, 0, W, H);

    // Chrome perimeter border roughness (polished low roughness outside scorelines)
    rCtx.fillStyle = '#2c2c2c';
    rCtx.fillRect(0, 0, W, H);

    // 2. Bead-blasted Tour hitting zone rectangle (bright satin contrast vs mirror chrome toe/heel)
    // Wedges mill the whole face (no inset rectangle), so the plate blends into the head
    const padX = isWedge ? 0 : 62;
    const padTop = isWedge ? 0 : 64;
    const padBot = isWedge ? 0 : 58;
    const zoneW = W - padX * 2;
    const zoneH = H - padTop - padBot;

    const hitGrad = ctx.createLinearGradient(0, padTop, 0, H - padBot);
    hitGrad.addColorStop(0, isWedge ? '#a6adb8' : '#c6d0de');
    hitGrad.addColorStop(0.5, isWedge ? '#8b929e' : '#b2bccb');
    hitGrad.addColorStop(1, isWedge ? '#767e8a' : '#a4afbe');
    ctx.fillStyle = hitGrad;
    ctx.fillRect(padX, padTop, zoneW, zoneH);

    // Higher roughness inside bead-blasted zone for authentic contrast vs chrome toe/heel
    rCtx.fillStyle = isWedge ? '#8c8c8c' : '#787878';
    rCtx.fillRect(padX, padTop, zoneW, zoneH);

    // 3. Horizontal brushed metal micro-grain
    for (let y = 0; y < H; y += 2) {
      const alpha = ((y * 37) % 13) / 13 * 0.045;
      ctx.fillStyle = (y % 4 === 0) ? `rgba(255,255,255,${alpha.toFixed(3)})` : `rgba(15,23,42,${(alpha * 0.8).toFixed(3)})`;
      ctx.fillRect(0, y, W, 1);
      bCtx.fillStyle = (y % 4 === 0) ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
      bCtx.fillRect(0, y, W, 1);
    }

    // 4. Laser micro-milling diagonal spin grooves between scorelines
    ctx.save();
    ctx.strokeStyle = isWedge ? 'rgba(24, 34, 48, 0.14)' : 'rgba(24, 34, 48, 0.09)';
    ctx.lineWidth = 1;
    bCtx.save();
    bCtx.strokeStyle = 'rgba(30, 30, 30, 0.16)';
    bCtx.lineWidth = 1;
    const step = isWedge ? 7 : 10;
    for (let x = padX - zoneH; x < padX + zoneW + zoneH; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x + zoneH * 0.35, padTop + zoneH);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(x, padTop);
      bCtx.lineTo(x + zoneH * 0.35, padTop + zoneH);
      bCtx.stroke();
    }
    ctx.restore();
    bCtx.restore();

    // 5. Crisp CNC-milled horizontal scorelines
    const numGrooves = isWedge ? 16 : 11;
    const grooveStartY = isWedge ? 58 : padTop + 18;
    const grooveEndY = isWedge ? H - 70 : H - padBot - 16;
    const gStep = (grooveEndY - grooveStartY) / (numGrooves - 1);

    for (let i = 0; i < numGrooves; i++) {
      const gy = grooveStartY + i * gStep;
      const isBottom = i === numGrooves - 1;
      // wedge scorelines start just inside the heel/top-line curve and stop short of the toe
      const gx1 = isWedge ? wedgeGrooveStart(gy / H) * W : padX + 10;
      const gx2 = isWedge ? W * 0.82 : W - padX - 10;

      // Top machined specular lip
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      ctx.fillRect(gx1, gy - 2.6, gx2 - gx1, 1.3);

      // Deep dark CNC trough (or white paint-fill alignment groove on bottom scoreline!)
      ctx.fillStyle = isBottom ? 'rgba(241, 245, 249, 0.88)' : (isWedge ? '#0b111c' : '#232c3a');
      // wedge grooves are cut deeper so all sixteen read at card size
      ctx.fillRect(gx1, gy - 1.2, gx2 - gx1, isWedge ? (isBottom ? 8 : 6.6) : (isBottom ? 3.2 : 3.0));

      // Subtle inner shadow at bottom edge of groove
      ctx.fillStyle = 'rgba(15,23,42,0.45)';
      ctx.fillRect(gx1, gy + 1.8, gx2 - gx1, 1.0);

      // Bump trough + bright ridge lips
      bCtx.fillStyle = '#d4d4d4';
      bCtx.fillRect(gx1, gy - 2.8, gx2 - gx1, 1.4);
      bCtx.fillStyle = '#141414';
      bCtx.fillRect(gx1, gy - 1.3, gx2 - gx1, 3.2);

      // Rough groove interior
      rCtx.fillStyle = '#d8d8d8';
      rCtx.fillRect(gx1, gy - 1.3, gx2 - gx1, 3.2);
    }

    // Subtle sweet-spot laser-etched micro dots framing center
    ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    return {
      map: makeCanvasTex(THREE, cMap, true),
      bumpMap: makeCanvasTex(THREE, cBump, false),
      roughnessMap: makeCanvasTex(THREE, cRough, false),
    };
  }

  /**
   * Dark-PVD Milled Titanium Face Textures for Driver / Fairway Wood / Hybrid.
   * Split toe & heel precision grooves, subtle CNC speed-ring contour, laser sweet-spot framing.
   */
  function createDriverFaceTextures(THREE, kind) {
    const W = 512;
    const H = 512;
    const cMap = makeCanvas(W, H);
    const cBump = makeCanvas(W, H);
    const cRough = makeCanvas(W, H);
    if (!cMap || !cBump || !cRough) return { map: null, bumpMap: null, roughnessMap: null };

    const isDriver = kind === 'driver';
    const ctx = cMap.getContext('2d');
    const bCtx = cBump.getContext('2d');
    const rCtx = cRough.getContext('2d');

    // Rich brushed PVD gunmetal-titanium base (clear CNC detail under studio lighting)
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.44, 18, W * 0.5, H * 0.5, W * 0.58);
    grad.addColorStop(0, '#5a6b84');
    grad.addColorStop(0.52, '#3c4a60');
    grad.addColorStop(1, '#232d3e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, W, H);

    rCtx.fillStyle = '#565656';
    rCtx.fillRect(0, 0, W, H);

    // Crisp concentric CNC titanium face-flex milling rings
    ctx.save();
    for (let r = 34; r <= 230; r += 16) {
      ctx.strokeStyle = 'rgba(216, 229, 245, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.5, r * 1.18, r * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();

      bCtx.strokeStyle = 'rgba(200, 200, 200, 0.14)';
      bCtx.lineWidth = 1.1;
      bCtx.beginPath();
      bCtx.ellipse(W * 0.5, H * 0.5, r * 1.18, r * 0.78, 0, 0, Math.PI * 2);
      bCtx.stroke();
    }
    ctx.restore();

    // Horizontal brushed titanium micro-sheen
    for (let y = 0; y < H; y += 2) {
      const a = ((y * 29) % 11) / 11 * 0.05;
      ctx.fillStyle = y % 4 === 0 ? `rgba(241,245,249,${a.toFixed(3)})` : `rgba(8,12,20,${a.toFixed(3)})`;
      ctx.fillRect(0, y, W, 1);
    }

    // Split toe & heel laser-milled scorelines framing clean center sweet-spot
    const numGrooves = isDriver ? 7 : 6;
    const startY = isDriver ? 132 : 148;
    const endY = isDriver ? 386 : 374;
    const gStep = (endY - startY) / (numGrooves - 1);

    for (let i = 0; i < numGrooves; i++) {
      const gy = startY + i * gStep;
      const inset = Math.abs(i - (numGrooves - 1) / 2) * 14;
      const leftX1 = 44 + inset;
      const leftX2 = 184;
      const rightX1 = 328;
      const rightX2 = W - 44 - inset;

      const drawSeg = (x1, x2) => {
        ctx.fillStyle = 'rgba(241,245,249,0.72)';
        ctx.fillRect(x1, gy - 2.6, x2 - x1, 1.4);
        ctx.fillStyle = '#0e1522';
        ctx.fillRect(x1, gy - 1.2, x2 - x1, 3.1);
        bCtx.fillStyle = '#141414';
        bCtx.fillRect(x1, gy - 1.2, x2 - x1, 3.1);
        rCtx.fillStyle = '#d0d0d0';
        rCtx.fillRect(x1, gy - 1.2, x2 - x1, 3.1);
      };
      drawSeg(leftX1, leftX2);
      drawSeg(rightX1, rightX2);
    }

    // Precision laser-etched central sweet-spot brackets (Tour driver detail)
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.54)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.5, 48, 34, 0, -0.42, 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.5, 48, 34, 0, Math.PI - 0.42, Math.PI + 0.42);
    ctx.stroke();

    // Subtle satin-gloss center pad roughness
    rCtx.fillStyle = '#484848';
    rCtx.beginPath();
    rCtx.ellipse(W * 0.5, H * 0.5, 68, 48, 0, 0, Math.PI * 2);
    rCtx.fill();

    return {
      map: makeCanvasTex(THREE, cMap, true),
      bumpMap: makeCanvasTex(THREE, cBump, false),
      roughnessMap: makeCanvasTex(THREE, cRough, false),
    };
  }

  /**
   * 3K Twill Carbon Fiber Crown Texture (Driver / Fairway Wood / Hybrid).
   */
  function createCarbonCrownTextures(THREE) {
    const S = 256;
    const cMap = makeCanvas(S, S);
    const cBump = makeCanvas(S, S);
    if (!cMap || !cBump) return { map: null, bumpMap: null };

    const ctx = cMap.getContext('2d');
    const bCtx = cBump.getContext('2d');
    ctx.fillStyle = '#0f141e';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, S, S);

    const cell = 8;
    for (let y = 0; y < S; y += cell) {
      for (let x = 0; x < S; x += cell) {
        const phase = ((x / cell) + (y / cell)) % 4;
        const bright = phase === 0 || phase === 1;
        const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
        if (bright) {
          g.addColorStop(0, '#2a3342');
          g.addColorStop(0.5, '#1e2531');
          g.addColorStop(1, '#121721');
        } else {
          g.addColorStop(0, '#141a24');
          g.addColorStop(0.5, '#1a212e');
          g.addColorStop(1, '#0e131b');
        }
        ctx.fillStyle = g;
        ctx.fillRect(x, y, cell - 0.5, cell - 0.5);

        bCtx.fillStyle = bright ? '#989898' : '#5c5c5c';
        bCtx.fillRect(x, y, cell - 1, cell - 1);
      }
    }

    const map = makeCanvasTex(THREE, cMap, true);
    const bumpMap = makeCanvasTex(THREE, cBump, false);
    if (map) {
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(3.2, 3.2);
    }
    if (bumpMap) {
      bumpMap.wrapS = THREE.RepeatWrapping;
      bumpMap.wrapT = THREE.RepeatWrapping;
      bumpMap.repeat.set(3.2, 3.2);
    }
    return { map, bumpMap };
  }

  /**
   * Procedural 332-Dimple Golf Ball Bump & Albedo Texture (Tour Urethane Cover).
   */
  function createGolfBallTextures(THREE) {
    const W = 512;
    const H = 256;
    const cMap = makeCanvas(W, H);
    const cBump = makeCanvas(W, H);
    if (!cMap || !cBump) return { map: null, bumpMap: null };

    const ctx = cMap.getContext('2d');
    const bCtx = cBump.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, H);
    bCtx.fillStyle = '#dcdcdc';
    bCtx.fillRect(0, 0, W, H);

    // Fibonacci spherical lattice of ~332 dimples mapped to equirectangular UV
    const N = 332;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const phi = Math.acos(clamp(y, -1, 1));
      const u = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
      const v = phi / Math.PI;

      const px = u * W;
      const py = v * H;
      const rY = 5.4;
      const rX = rY / Math.max(0.28, Math.sin(phi));

      const drawDimple = (ox) => {
        const bg = bCtx.createRadialGradient(px + ox, py, 0.5, px + ox, py, rY);
        bg.addColorStop(0, '#323232');
        bg.addColorStop(0.68, '#7a7a7a');
        bg.addColorStop(1, '#dcdcdc');
        bCtx.save();
        bCtx.translate(px + ox, py);
        bCtx.scale(rX / rY, 1);
        bCtx.fillStyle = bg;
        bCtx.beginPath();
        bCtx.arc(0, 0, rY, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.restore();

        // Subtle dimple AO shading on albedo
        ctx.save();
        ctx.translate(px + ox, py);
        ctx.scale(rX / rY, 1);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.arc(0, 0, rY * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      drawDimple(0);
      if (px - rX < 0) drawDimple(W);
      if (px + rX > W) drawDimple(-W);
    }

    // Subtle ShotLab alignment sidestamp
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(W * 0.44, H * 0.5);
    ctx.lineTo(W * 0.56, H * 0.5);
    ctx.stroke();

    return {
      map: makeCanvasTex(THREE, cMap, true),
      bumpMap: makeCanvasTex(THREE, cBump, false),
    };
  }

  /**
   * Realistic Ball-Contact Urethane Dimple Imprint Decal (Foot-Spray / Tour Impact Tape Style).
   */
  function createImpactImprintTexture(THREE, colorHex) {
    const S = 256;
    const c = makeCanvas(S, S);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const cx = S / 2;
    const cy = S / 2;

    ctx.clearRect(0, 0, S, S);

    // 1. Soft colored heat halo around the strike zone
    const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 120);
    halo.addColorStop(0, `${colorHex}99`);
    halo.addColorStop(0.42, `${colorHex}44`);
    halo.addColorStop(0.75, `${colorHex}14`);
    halo.addColorStop(1, `${colorHex}00`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.fill();

    // 2. Chalky urethane contact patch (compressed ball footprint)
    const patchR = 64;
    const patchGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, patchR);
    patchGrad.addColorStop(0, 'rgba(248, 250, 252, 0.72)');
    patchGrad.addColorStop(0.65, 'rgba(226, 232, 240, 0.42)');
    patchGrad.addColorStop(0.92, 'rgba(226, 232, 240, 0.14)');
    patchGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = patchGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, patchR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Realistic dimple-grid imprint dots inside the compressed contact zone
    const rings = [
      { r: 0, count: 1, dr: 6.5 },
      { r: 19, count: 6, dr: 6.0 },
      { r: 37, count: 12, dr: 5.4 },
      { r: 53, count: 16, dr: 4.2 },
    ];
    for (const ring of rings) {
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + (ring.r * 0.03);
        const dx = cx + Math.cos(a) * ring.r;
        const dy = cy + Math.sin(a) * ring.r;
        const fade = clamp(1 - (ring.r / 64) * 0.65, 0.25, 0.95);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.68 * fade).toFixed(2)})`;
        ctx.fillStyle = `rgba(15, 23, 42, ${(0.22 * fade).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(dx, dy, ring.dr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 4. Crisp telemetry target ring + center dot in severity color
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(cx, cy, patchR + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, patchR + 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    return makeCanvasTex(THREE, c, true);
  }

  /**
   * Dark Broadcast Telemetry Impact Grid for Overhead Delivery Stage (Box 3).
   */
  function createDeliveryFloorTexture(THREE) {
    const S = 512;
    const c = makeCanvas(S, S);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const cx = S / 2;
    const cy = S / 2;

    const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, S * 0.56);
    bg.addColorStop(0, '#101b2e');
    bg.addColorStop(0.55, '#09111e');
    bg.addColorStop(1, '#050911');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Subtle radar alignment grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 32; i < S; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i, S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i); ctx.lineTo(S, i);
      ctx.stroke();
    }

    // Concentric degree calibration arcs around impact point
    for (const r of [68, 128, 188]) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Degree tick marks along top target arc
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.4;
    for (let deg = -30; deg <= 30; deg += 5) {
      const a = -Math.PI / 2 + deg * DEG;
      const r1 = deg % 15 === 0 ? 176 : 182;
      const r2 = 192;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }

    return makeCanvasTex(THREE, c, true);
  }

  /**
   * Builds a curved parametric BufferGeometry shell + curved titanium face plate
   * for Driver (460cc), Fairway Wood, and Tour Hybrid.
   */
  function buildWoodHeadGeometry(THREE, cfg) {
    const { rx, ry, depth, bulgeX, rollY, toeBias, rearDrop, rearShiftX, crownScale } = cfg;
    const nU = 56;
    const nV = 22;

    function perimeterXY(u) {
      const c = Math.cos(u);
      const s = Math.sin(u);
      // Pear-shaped profile: taller toward toe (+X), subtly flattened grounded sole (-Y)
      const x = c * rx + 0.05 * s;
      let y = s * ry * (1 + toeBias * c);
      if (s < 0) {
        y += 0.10 * ry * Math.pow(-s, 2.2);
      }
      return { x, y };
    }

    function faceZ(x, y) {
      const nx = x / rx;
      const ny = y / ry;
      return 0.15 - bulgeX * nx * nx - rollY * ny * ny;
    }

    // Build Upper Crown Shell (u in [-0.08, PI + 0.08]) & Lower Skirt/Sole Shell (u in [PI - 0.08, 2*PI + 0.08])
    function buildShellBand(uStart, uEnd, segU) {
      const positions = [];
      const uvs = [];
      const indices = [];

      for (let iv = 0; iv <= nV; iv++) {
        const t = iv / nV;
        // Smooth aerodynamic loft curve: slight shoulder swell behind face, graceful rear taper
        const profile = t < 0.18
          ? 1.0 + 0.045 * Math.sin((t / 0.18) * Math.PI * 0.5)
          : Math.pow(Math.max(0.001, Math.cos(((t - 0.18) / 0.82) * Math.PI * 0.5)), 0.72) * 1.045;
        const ySwell = t < 0.24
          ? 1.0 + crownScale * Math.sin((t / 0.24) * Math.PI * 0.5)
          : profile;

        const zOff = -t * depth;
        const cxShift = rearShiftX * Math.sin(t * Math.PI * 0.78);
        const cyShift = -rearDrop * Math.pow(t, 1.38);

        for (let iu = 0; iu <= segU; iu++) {
          const fu = iu / segU;
          const u = uStart + (uEnd - uStart) * fu;
          const p = perimeterXY(u);
          const fz = faceZ(p.x, p.y);
          const taper = Math.max(0.03, profile);
          const vx = cxShift + p.x * taper;
          const vy = cyShift + p.y * (p.y >= 0 ? Math.max(0.03, ySwell) : taper);
          // Blend smoothly from curved faceZ at t=0 into streamlined rear Z
          const vz = fz * (1 - t * 0.65) + zOff;

          positions.push(vx, vy, vz);
          uvs.push(fu, t);
        }
      }

      const row = segU + 1;
      for (let iv = 0; iv < nV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = iv * row + iu;
          const b = a + 1;
          const c = a + row;
          const d = c + 1;
          // Outward-facing winding
          indices.push(a, c, b);
          indices.push(b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    // Build curved Face Bezel (full perimeter ring) + Curved Recessed Face Insert Plate
    function buildCurvedFacePlate(scaleFactor, zBias) {
      const rings = 10;
      const positions = [];
      const uvs = [];
      const indices = [];

      // Center vertex
      const cz = faceZ(0, 0) + zBias;
      positions.push(0, 0, cz);
      uvs.push(0.5, 0.5);

      for (let ir = 1; ir <= rings; ir++) {
        const fr = (ir / rings) * scaleFactor;
        for (let iu = 0; iu <= nU; iu++) {
          const u = (iu / nU) * Math.PI * 2;
          const p = perimeterXY(u);
          const vx = p.x * fr;
          const vy = p.y * fr;
          const vz = faceZ(vx, vy) + zBias;
          positions.push(vx, vy, vz);
          uvs.push(0.5 + vx / (rx * 2.04), 0.5 + vy / (ry * 2.12));
        }
      }

      const stride = nU + 1;
      // Inner fan
      for (let iu = 0; iu < nU; iu++) {
        indices.push(0, 1 + iu, 1 + iu + 1);
      }
      // Outer rings
      for (let ir = 1; ir < rings; ir++) {
        const baseA = 1 + (ir - 1) * stride;
        const baseB = 1 + ir * stride;
        for (let iu = 0; iu < nU; iu++) {
          const a = baseA + iu;
          const b = a + 1;
          const c = baseB + iu;
          const d = c + 1;
          indices.push(a, c, b);
          indices.push(b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    return {
      crownGeo: buildShellBand(-0.08, Math.PI + 0.08, 32),
      soleGeo: buildShellBand(Math.PI - 0.08, Math.PI * 2 + 0.08, 32),
      bezelGeo: buildCurvedFacePlate(1.005, 0.002),
      faceInsertGeo: buildCurvedFacePlate(0.915, 0.012),
      faceZ,
    };
  }

  /**
   * Builds a smooth hosel + black twin-ring ferrule + brushed shaft assembly.
   */
  function buildHoselAndShaft(THREE, opts) {
    const {
      basePos,
      lieDeg = 60,
      hoselLen = 0.72,
      hoselR = 0.135,
      isWood = false,
      chromeMat,
      anodizedMat,
      ferruleMat,
      accentMat,
      shaftMat,
    } = opts;

    const group = new THREE.Group();
    const tiltRad = (90 - lieDeg) * DEG; // lean toward heel (-X)

    // Smooth curved heel-to-hosel transition neck (forged irons/wedges)
    if (!isWood) {
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(basePos[0] + 0.16, basePos[1] - 0.18, basePos[2] - 0.04),
        new THREE.Vector3(basePos[0] + 0.02, basePos[1] - 0.02, basePos[2] - 0.02),
        new THREE.Vector3(basePos[0] - Math.sin(tiltRad) * 0.22, basePos[1] + Math.cos(tiltRad) * 0.22, basePos[2]),
      ]);
      const neckGeo = new THREE.TubeGeometry(neckCurve, 14, hoselR * 1.06, 16, false);
      const neckMesh = new THREE.Mesh(neckGeo, chromeMat);
      group.add(neckMesh);
    }

    const axisGroup = new THREE.Group();
    axisGroup.position.set(basePos[0], basePos[1], basePos[2]);
    // Lean outward toward heel (-X) and slightly back (-Z)
    axisGroup.rotation.z = tiltRad;
    axisGroup.rotation.x = isWood ? -0.06 : -0.04;

    if (isWood) {
      // Adjustable loft-sleeve anodized hosel with machined metallic cog collar
      const sleeveGeo = new THREE.CylinderGeometry(hoselR * 0.94, hoselR * 1.15, hoselLen * 0.62, 24);
      const sleeve = new THREE.Mesh(sleeveGeo, anodizedMat);
      sleeve.position.y = hoselLen * 0.31;
      axisGroup.add(sleeve);

      const cogGeo = new THREE.CylinderGeometry(hoselR * 1.08, hoselR * 1.08, 0.08, 24);
      const cog = new THREE.Mesh(cogGeo, chromeMat);
      cog.position.y = hoselLen * 0.56;
      axisGroup.add(cog);

      const ferrGeo = new THREE.CylinderGeometry(hoselR * 0.72, hoselR * 0.96, 0.34, 24);
      const ferr = new THREE.Mesh(ferrGeo, ferruleMat);
      ferr.position.y = hoselLen * 0.62 + 0.17;
      axisGroup.add(ferr);

      const ringGeo = new THREE.TorusGeometry(hoselR * 0.88, 0.016, 10, 24);
      const ring = new THREE.Mesh(ringGeo, accentMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = hoselLen * 0.62 + 0.07;
      axisGroup.add(ring);

      const shaftY0 = hoselLen * 0.62 + 0.34;
      const shaftGeo = new THREE.CylinderGeometry(hoselR * 0.60, hoselR * 0.71, 4.8, 20);
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      shaft.position.y = shaftY0 + 2.4;
      axisGroup.add(shaft);
    } else {
      // Tapered forged chrome hosel
      const hoselGeo = new THREE.CylinderGeometry(hoselR * 0.92, hoselR * 1.06, hoselLen, 24);
      const hosel = new THREE.Mesh(hoselGeo, chromeMat);
      hosel.position.y = hoselLen * 0.5;
      axisGroup.add(hosel);

      // Glossy jet-black tapered ferrule
      const ferrLen = 0.38;
      const ferrGeo = new THREE.CylinderGeometry(hoselR * 0.74, hoselR * 0.93, ferrLen, 24);
      const ferr = new THREE.Mesh(ferrGeo, ferruleMat);
      ferr.position.y = hoselLen + ferrLen * 0.5;
      axisGroup.add(ferr);

      // Twin metallic ferrule trim rings (silver + ShotLab cyan accent)
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(hoselR * 0.90, 0.014, 10, 24), chromeMat);
      r1.rotation.x = Math.PI / 2;
      r1.position.y = hoselLen + 0.055;
      axisGroup.add(r1);

      const r2 = new THREE.Mesh(new THREE.TorusGeometry(hoselR * 0.87, 0.013, 10, 24), accentMat);
      r2.rotation.x = Math.PI / 2;
      r2.position.y = hoselLen + 0.11;
      axisGroup.add(r2);

      // Brushed stepped steel shaft (extends cleanly out of frame in both Face & Overhead views)
      const shaftY0 = hoselLen + ferrLen;
      const shaftGeo = new THREE.CylinderGeometry(hoselR * 0.65, hoselR * 0.73, 4.8, 20);
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      shaft.position.y = shaftY0 + 2.4;
      axisGroup.add(shaft);
    }

    group.add(axisGroup);
    return group;
  }

  // Sand-wedge leading edge (heel to toe) as bezier control points, shared by blade outline and sole
  const WEDGE_LEADING_EDGE = [-0.70, -0.76, 0.50, -0.80, 0.98, -0.54];
  const WEDGE_LOFT_TILT = 0.08; // radians the wedge head leans back

  /**
   * Wide cambered wedge sole: a cross-section swept along the blade outline from low heel,
   * under the leading edge and up into the toe. It is widest mid-face and tapers to nothing
   * at both ends, so it flows out of the outline with no step; the trailing side hangs below
   * the leading edge (bounce).
   */
  function buildWedgeSoleGeometry(THREE) {
    const curves = [
      // [start, control, control, end], [t from, t to]
      [[-1.20, -0.14, -1.19, -0.30, -1.16, -0.40, -1.10, -0.46], 0, 1],
      [[-1.10, -0.46, ...WEDGE_LEADING_EDGE], 0, 1],
      [[0.98, -0.54, 1.30, -0.36, 1.44, 0.08, 1.38, 0.56], 0, 0.6],
    ];
    const path = [];
    for (const [c, from, to] of curves) {
      for (let i = path.length ? 1 : 0; i <= 16; i++) {
        const t = from + (to - from) * (i / 16);
        const m = 1 - t;
        const k = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
        path.push([
          k[0] * c[0] + k[1] * c[2] + k[2] * c[4] + k[3] * c[6],
          k[0] * c[1] + k[1] * c[3] + k[2] * c[5] + k[3] * c[7],
        ]);
      }
    }
    const lengths = [0];
    for (let i = 1; i < path.length; i++) {
      lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    }

    // [depth back from the face, drop outward from the outline], as fractions of width / bounce
    const profile = [[0, 0], [0.08, 0.50], [0.30, 0.90], [0.58, 1.00], [0.84, 0.80], [1.00, 0.30], [0.80, -0.20], [0.34, -0.30]];
    const n = profile.length;
    const positions = [];
    const uvs = [];
    const indices = [];
    path.forEach(([x, y], iu) => {
      const prev = path[Math.max(0, iu - 1)];
      const next = path[Math.min(path.length - 1, iu + 1)];
      const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
      const nx = (next[1] - prev[1]) / len; // outward normal of a heel-to-toe path
      const ny = -(next[0] - prev[0]) / len;
      const s = lengths[iu] / lengths[lengths.length - 1];
      const fill = Math.pow(Math.max(0, Math.sin(Math.PI * s)), 1.3);
      profile.forEach(([d, drop], iv) => {
        const out = 0.05 + drop * 0.3 * fill; // 0.05 sits flush on the extruded bevel
        positions.push(x + nx * out, y + ny * out, -0.03 - d * (0.04 + 0.72 * fill));
        uvs.push(s, iv / (n - 1));
      });
    });
    for (let iu = 0; iu < path.length - 1; iu++) {
      for (let iv = 0; iv < n - 1; iv++) {
        const a = iu * n + iv;
        const b = a + n;
        indices.push(a, b + 1, b, a, a + 1, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds a complete, anatomically accurate 3D PBR clubhead for any of the 4 club types:
   * 'driver' | 'wood' | 'hybrid' | 'iron' | 'wedge'.
   * Returns { group, faceBounds } where faceBounds maps normalized strike coords (nx, ny)
   * onto the exact 3D clubface surface.
   */
  function buildClubheadMesh(THREE, kind) {
    const group = new THREE.Group();

    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: kind === 'wedge' ? 0xd9dde3 : 0xe4eaf2,
      metalness: 0.94,
      roughness: kind === 'wedge' ? 0.24 : 0.15,
      clearcoat: 0.35,
      clearcoatRoughness: 0.14,
    });

    const satinTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0xb8c3d4,
      metalness: 0.90,
      roughness: 0.24,
      clearcoat: 0.25,
    });

    const darkAnodizedMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a2230,
      metalness: 0.84,
      roughness: 0.34,
      clearcoat: 0.22,
      clearcoatRoughness: 0.25,
    });

    const ferruleMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b0f17,
      metalness: 0.12,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.75,
      roughness: 0.22,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.18,
    });

    const graphiteShaftMat = new THREE.MeshPhysicalMaterial({
      color: 0x181f2c,
      metalness: 0.45,
      roughness: 0.32,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });

    const steelShaftMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbe3ee,
      metalness: 0.96,
      roughness: 0.14,
      clearcoat: 0.25,
    });

    if (kind === 'driver' || kind === 'wood' || kind === 'hybrid') {
      const cfg = kind === 'driver'
        ? { rx: 1.48, ry: 0.88, depth: 2.48, bulgeX: 0.11, rollY: 0.08, toeBias: 0.11, rearDrop: 0.34, rearShiftX: 0.24, crownScale: 0.08 }
        : kind === 'wood'
        ? { rx: 1.34, ry: 0.58, depth: 1.78, bulgeX: 0.09, rollY: 0.06, toeBias: 0.09, rearDrop: 0.18, rearShiftX: 0.18, crownScale: 0.06 }
        : { rx: 1.24, ry: 0.62, depth: 1.32, bulgeX: 0.075, rollY: 0.055, toeBias: 0.08, rearDrop: 0.14, rearShiftX: 0.12, crownScale: 0.05 };

      const woodGeo = buildWoodHeadGeometry(THREE, cfg);
      const carbonTex = createCarbonCrownTextures(THREE);
      const faceTex = createDriverFaceTextures(THREE, kind);

      const crownMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: carbonTex.map,
        bumpMap: carbonTex.bumpMap,
        bumpScale: 0.015,
        metalness: 0.24,
        roughness: 0.32,
        clearcoat: 1.0,
        clearcoatRoughness: 0.07,
      });

      const faceMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: faceTex.map,
        bumpMap: faceTex.bumpMap,
        bumpScale: 0.024,
        roughnessMap: faceTex.roughnessMap,
        metalness: 0.78,
        roughness: 0.30,
        clearcoat: 0.22,
        clearcoatRoughness: 0.22,
      });

      const crownMesh = new THREE.Mesh(woodGeo.crownGeo, crownMat);
      const soleMesh = new THREE.Mesh(woodGeo.soleGeo, darkAnodizedMat);
      const bezelMesh = new THREE.Mesh(woodGeo.bezelGeo, satinTitaniumMat);
      const faceMesh = new THREE.Mesh(woodGeo.faceInsertGeo, faceMat);

      group.add(crownMesh, soleMesh, bezelMesh, faceMesh);

      // Crown alignment sight dot/chevron (visible in 3/4 and Overhead views!)
      const dotGeo = new THREE.CircleGeometry(0.055, 16);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
      const sightDot = new THREE.Mesh(dotGeo, dotMat);
      sightDot.position.set(0.02, cfg.ry * 1.015, -0.22);
      sightDot.rotation.x = -Math.PI / 2 + 0.12;
      group.add(sightDot);

      // Rear tungsten perimeter MOI weight bar (gleams in 3/4 & Overhead views)
      const weightGeo = new THREE.BoxGeometry(0.68, 0.13, 0.20);
      const weightMesh = new THREE.Mesh(weightGeo, satinTitaniumMat);
      weightMesh.position.set(cfg.rearShiftX * 0.72, -cfg.rearDrop * 0.78 - 0.12, -cfg.depth * 0.82);
      weightMesh.rotation.y = 0.18;
      group.add(weightMesh);

      const trimGeo = new THREE.BoxGeometry(0.56, 0.032, 0.215);
      const trimMesh = new THREE.Mesh(trimGeo, accentMat);
      trimMesh.position.set(cfg.rearShiftX * 0.72, -cfg.rearDrop * 0.78 - 0.12, -cfg.depth * 0.82);
      trimMesh.rotation.y = 0.18;
      group.add(trimMesh);

      // Hosel + Graphite Shaft
      const hosel = buildHoselAndShaft(THREE, {
        basePos: [-cfg.rx * 0.82, cfg.ry * 0.32, -0.34],
        lieDeg: kind === 'driver' ? 58 : 60,
        hoselLen: 0.78,
        hoselR: 0.135,
        isWood: true,
        chromeMat: satinTitaniumMat,
        anodizedMat: darkAnodizedMat,
        ferruleMat,
        accentMat,
        shaftMat: graphiteShaftMat,
      });
      group.add(hosel);

      return {
        group,
        faceBounds: {
          xSpan: cfg.rx * 0.76,
          ySpan: cfg.ry * 0.74,
          centerX: 0.0,
          centerY: 0.0,
          faceZ: (x, y) => woodGeo.faceZ(x, y) + 0.015,
          normalAngleX: (y) => (y / cfg.ry) * 0.14,
          normalAngleY: (x) => (x / cfg.rx) * 0.16,
          ballRadius: kind === 'driver' ? 0.44 : 0.41,
        },
      };
    }

    // ==================== FORGED IRON OR MILLED TOUR WEDGE ====================
    const isWedge = kind === 'wedge';
    const bladeShape = new THREE.Shape();

    if (isWedge) {
      // Sand-wedge teardrop: tall round toe, high rounded top line, curved leading edge
      bladeShape.moveTo(-1.10, -0.46);
      bladeShape.bezierCurveTo(...WEDGE_LEADING_EDGE);
      bladeShape.bezierCurveTo(1.30, -0.36, 1.44, 0.08, 1.38, 0.56);
      bladeShape.bezierCurveTo(1.32, 0.98, 1.00, 1.17, 0.60, 1.09);
      bladeShape.bezierCurveTo(0.10, 0.98, -0.52, 0.66, -0.90, 0.44);
      bladeShape.bezierCurveTo(-1.12, 0.32, -1.22, 0.10, -1.20, -0.14);
      bladeShape.bezierCurveTo(-1.19, -0.30, -1.16, -0.40, -1.10, -0.46);
    } else {
      // Tour Players Forged Cavity/Blade Iron Silhouette
      bladeShape.moveTo(-1.18, -0.56);
      bladeShape.bezierCurveTo(-0.74, -0.70, 0.58, -0.70, 1.16, -0.56);
      bladeShape.bezierCurveTo(1.38, -0.48, 1.44, -0.08, 1.38, 0.38);
      bladeShape.bezierCurveTo(1.34, 0.72, 1.14, 0.84, 0.80, 0.80);
      bladeShape.bezierCurveTo(0.28, 0.73, -0.48, 0.57, -0.94, 0.44);
      bladeShape.bezierCurveTo(-1.15, 0.38, -1.24, 0.16, -1.24, -0.22);
      bladeShape.bezierCurveTo(-1.24, -0.40, -1.22, -0.50, -1.18, -0.56);
    }

    const bodyDepth = isWedge ? 0.32 : 0.28;
    const bevelThick = isWedge ? 0.072 : 0.064;
    const bodyGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: bodyDepth,
      bevelEnabled: true,
      bevelThickness: bevelThick,
      bevelSize: isWedge ? 0.062 : 0.056,
      bevelSegments: 6,
      curveSegments: 28,
    });
    // Shift so front bevel sits flush at z = 0 and body extends toward -Z
    bodyGeo.translate(0, 0, -(bodyDepth + bevelThick));
    bodyGeo.computeVertexNormals();

    // Wedges lean their head back to show loft; irons add straight into the club group
    const head = isWedge ? new THREE.Group() : group;
    if (isWedge) {
      head.rotation.x = -WEDGE_LOFT_TILT;
      group.add(head);
      head.add(new THREE.Mesh(buildWedgeSoleGeometry(THREE), chromeMat));
    }

    const bodyMesh = new THREE.Mesh(bodyGeo, chromeMat);
    head.add(bodyMesh);

    // Sculpted Forged Rear Muscleback / Cavity Back Contour (-Z side)
    const muscleShape = new THREE.Shape();
    muscleShape.moveTo(-0.96, -0.52);
    muscleShape.bezierCurveTo(-0.48, -0.64, 0.56, -0.64, 1.04, -0.50);
    muscleShape.bezierCurveTo(1.22, -0.42, 1.24, -0.10, 1.16, 0.12);
    muscleShape.bezierCurveTo(0.72, 0.06, -0.35, -0.02, -0.96, -0.12);
    muscleShape.closePath();

    const muscleGeo = new THREE.ExtrudeGeometry(muscleShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.042,
      bevelSegments: 4,
      curveSegments: 18,
    });
    muscleGeo.translate(0, 0, -(bodyDepth + bevelThick * 2 + 0.11));
    const muscleMesh = new THREE.Mesh(muscleGeo, isWedge ? chromeMat : satinTitaniumMat);
    head.add(muscleMesh);

    // Dark CNC cavity badge inset on irons
    if (!isWedge) {
      const badgeGeo = new THREE.BoxGeometry(1.12, 0.22, 0.05);
      const badgeMesh = new THREE.Mesh(badgeGeo, darkAnodizedMat);
      badgeMesh.position.set(0.10, 0.26, -(bodyDepth + bevelThick * 2 - 0.01));
      badgeMesh.rotation.z = 0.09;
      group.add(badgeMesh);

      const stripeGeo = new THREE.BoxGeometry(0.72, 0.036, 0.055);
      const stripeMesh = new THREE.Mesh(stripeGeo, accentMat);
      stripeMesh.position.set(0.12, 0.22, -(bodyDepth + bevelThick * 2 - 0.008));
      stripeMesh.rotation.z = 0.09;
      group.add(stripeMesh);
    }

    // Precision Milled Grooved Hitting-Zone Face Insert Plate (flush on +Z)
    const faceTex = createIronFaceTextures(THREE, kind);
    const faceGeo = new THREE.ShapeGeometry(bladeShape, 28);
    // Scale slightly inward so gleaming polished chrome frame surrounds the satin milled hitting zone
    faceGeo.scale(0.955, 0.945, 1);

    // Normalize UVs tightly to blade bounding box for crisp horizontal grooves
    faceGeo.computeBoundingBox();
    const bb = faceGeo.boundingBox;
    const posAttr = faceGeo.attributes.position;
    const uvAttr = faceGeo.attributes.uv;
    const spanX = Math.max(0.001, bb.max.x - bb.min.x);
    const spanY = Math.max(0.001, bb.max.y - bb.min.y);
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      uvAttr.setXY(i, (px - bb.min.x) / spanX, (py - bb.min.y) / spanY);
    }
    uvAttr.needsUpdate = true;

    const faceMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: faceTex.map,
      bumpMap: faceTex.bumpMap,
      bumpScale: 0.028,
      roughnessMap: faceTex.roughnessMap,
      metalness: 0.76,
      roughness: 0.35,
      clearcoat: 0.18,
      clearcoatRoughness: 0.26,
    });

    // the leaning wedge face would otherwise wash out under the studio key light
    if (isWedge) faceMat.envMapIntensity = 0.6;

    const facePlate = new THREE.Mesh(faceGeo, faceMat);
    facePlate.position.z = 0.006;
    head.add(facePlate);

    // Hosel + Twin-Ring Ferrule + Brushed Chrome Shaft
    const hosel = buildHoselAndShaft(THREE, {
      basePos: [-1.18, 0.18, -(bodyDepth * 0.55 + bevelThick)],
      lieDeg: isWedge ? 64 : 62,
      hoselLen: 0.72,
      hoselR: 0.132,
      isWood: false,
      chromeMat,
      anodizedMat: darkAnodizedMat,
      ferruleMat,
      accentMat,
      shaftMat: steelShaftMat,
    });
    group.add(hosel);

    return {
      group,
      faceBounds: {
        xSpan: isWedge ? 0.88 : 0.92,
        ySpan: isWedge ? 0.60 : 0.52,
        centerX: 0.10,
        centerY: isWedge ? 0.02 : -0.04,
        tiltX: isWedge ? WEDGE_LOFT_TILT : 0,
        faceZ: isWedge ? (x, y) => 0.014 - y * Math.tan(WEDGE_LOFT_TILT) : () => 0.014,
        normalAngleX: () => (isWedge ? WEDGE_LOFT_TILT : 0),
        normalAngleY: () => 0,
        ballRadius: 0.46,
      },
    };
  }

  /**
   * Builds a subtle etched sweet-spot crosshair directly on the clubface center.
   */
  function buildSweetSpotReticle(THREE, faceBounds) {
    const g = new THREE.Group();
    const z0 = faceBounds.faceZ(faceBounds.centerX, faceBounds.centerY) + 0.008;
    const mat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.21, 32), mat);
    ring.position.set(faceBounds.centerX, faceBounds.centerY, z0);
    g.add(ring);

    const hBar = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.016), mat);
    hBar.position.set(faceBounds.centerX, faceBounds.centerY, z0);
    g.add(hBar);

    const vBar = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.32), mat);
    vBar.position.set(faceBounds.centerX, faceBounds.centerY, z0);
    g.add(vBar);

    // Lay the reticle flat on a tilted (wedge) face
    if (faceBounds.tiltX) {
      for (const m of g.children) m.rotation.x = -faceBounds.tiltX;
    }

    return g;
  }

  /**
   * 1. BOX 4: 3D CLUBFACE STRIKE & BALL CONTACT STUDIO
   * Interactive PBR 3D clubhead with realistic ball-contact urethane dimple imprint,
   * translucent/animated 3D Pro V1 golf ball, gear-effect deflection, and drag-to-orbit.
   */
  function createClubfaceStage(container) {
    const THREE = getTHREE();
    if (!THREE || !container || !isWebGLAvailable()) return null;

    let disposed = false;
    let rafId = null;
    let currentKind = null;
    let currentHand = 'RH';
    let currentStrike = null;
    let currentClubSpec = null;
    let viewPreset = 'photo'; // 'photo' (real studio clubhead) | 'beauty' (3D 3/4 orbit) | 'face' (3D face-on)
    let showBall = true;

    // Camera orbit angles (smoothed)
    let targetYaw = -0.34;
    let targetPitch = 0.14;
    let targetDist = 4.55;
    let curYaw = targetYaw;
    let curPitch = targetPitch;
    let curDist = targetDist;

    // Impact animation state (0 -> 1 over ~0.68s)
    let impactAnim = 1;
    let animStartMs = 0;

    // Container DOM structure
    container.innerHTML = '';
    container.classList.add('club3d-host');

    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'club3d-canvas-wrap hidden';
    container.appendChild(canvasWrap);

    // Real-Club Photorealistic Studio Layer (default mode)
    const photoStage = document.createElement('div');
    photoStage.className = 'club3d-photo-stage';
    const photoTilt = document.createElement('div');
    photoTilt.className = 'club3d-photo-tilt';
    const photoMirror = document.createElement('div');
    photoMirror.className = 'club3d-photo-mirror';
    const photoImg = document.createElement('img');
    photoImg.className = 'club3d-photo-img';
    photoImg.alt = 'Photorealistic clubface strike studio';
    photoImg.draggable = false;
    const photoOverlayWrap = document.createElement('div');
    photoOverlayWrap.className = 'club3d-photo-overlay-wrap';
    const photoSheen = document.createElement('div');
    photoSheen.className = 'club3d-photo-sheen';
    photoMirror.appendChild(photoImg);
    photoMirror.appendChild(photoOverlayWrap);
    photoTilt.appendChild(photoMirror);
    photoTilt.appendChild(photoSheen);
    photoStage.appendChild(photoTilt);
    container.appendChild(photoStage);

    const hudTopLeft = document.createElement('div');
    hudTopLeft.className = 'club3d-badge-tl';
    container.appendChild(hudTopLeft);

    const hudBottomLeft = document.createElement('div');
    hudBottomLeft.className = 'club3d-heel-label';
    container.appendChild(hudBottomLeft);

    const hudBottomRight = document.createElement('div');
    hudBottomRight.className = 'club3d-toe-label';
    container.appendChild(hudBottomRight);

    const statusOverlay = document.createElement('div');
    statusOverlay.className = 'club3d-status-overlay hidden';
    container.appendChild(statusOverlay);

    const controlsBar = document.createElement('div');
    controlsBar.className = 'club3d-controls';
    controlsBar.innerHTML = `
      <button type="button" class="club3d-pill active" data-c3d-view="photo" title="Photorealistic real-club studio view">Studio</button>
      <button type="button" class="club3d-pill" data-c3d-view="beauty" title="Interactive 360° 3D orbit model">3D</button>
      <button type="button" class="club3d-pill active" data-c3d-ball="1" title="Toggle golf ball contact silhouette">Ball</button>
      <button type="button" class="club3d-pill" data-c3d-replay="1" title="Replay impact animation">↻</button>
    `;
    container.appendChild(controlsBar);

    // Three.js Renderer + Scene + Studio PMREM Lighting
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
    if (THREE.ACESFilmicToneMapping !== undefined) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
    }
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    renderer.domElement.className = 'club3d-canvas';
    canvasWrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const { envMap, renderTarget: envRT } = createStudioEnvironment(THREE, renderer);
    if (envMap) scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(34, 1.65, 0.1, 40);

    // Studio key, warm fill & cool rim lights
    const ambient = new THREE.AmbientLight(0xcbd5e1, 0.45);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    keyLight.position.set(2.8, 5.2, 5.5);
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.15);
    rimLight.position.set(-4.5, 2.4, -3.5);
    const fillLight = new THREE.DirectionalLight(0xfef3c7, 0.65);
    fillLight.position.set(4.0, -2.5, 3.2);
    scene.add(ambient, keyLight, rimLight, fillLight);

    // Subtle dark brushed studio floor reflector disc beneath clubhead
    const floorGeo = new THREE.CircleGeometry(3.2, 48);
    const floorMat = new THREE.MeshPhysicalMaterial({
      color: 0x070d19,
      metalness: 0.45,
      roughness: 0.55,
      transparent: true,
      opacity: 0.65,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -1.06, -0.3);
    scene.add(floorMesh);

    const stagePivot = new THREE.Group();
    scene.add(stagePivot);

    // Dynamic sub-groups (disposed cleanly on club switch or teardown)
    let clubGroup = null;
    let faceBounds = null;
    let impactGroup = null;
    let impactDecalMesh = null;
    let impactPulseRing = null;
    let ballMesh = null;
    let ballTexPair = null;

    let hitLocalPos = { x: 0, y: 0, z: 0.02 };
    let gearTwistY = 0;
    let gearTwistX = 0;

    function createBallMesh() {
      if (!ballTexPair) ballTexPair = createGolfBallTextures(THREE);
      const geo = new THREE.SphereGeometry(1, 32, 24);
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        map: ballTexPair.map,
        bumpMap: ballTexPair.bumpMap,
        bumpScale: 0.024,
        roughness: 0.22,
        metalness: 0.02,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        transparent: true,
        opacity: 0.30,
        depthWrite: false,
      });
      return new THREE.Mesh(geo, mat);
    }

    function applyPresetTargets() {
      const handSign = currentHand === 'LH' ? -1 : 1;
      const isWood = currentKind === 'driver' || currentKind === 'wood' || currentKind === 'hybrid';
      if (viewPreset === 'face') {
        targetYaw = -0.05 * handSign;
        targetPitch = 0.07;
        targetDist = currentKind === 'driver' ? 4.45 : 4.25;
      } else {
        // 3/4 Tour Broadcast Hero angle: showcases chrome topline, CNC grooves, glossy 3K carbon crown & hosel!
        targetYaw = (isWood ? -0.42 : -0.34) * handSign;
        targetPitch = isWood ? 0.28 : 0.18;
        targetDist = currentKind === 'driver' ? 4.95 : 4.55;
      }
      scheduleRender();
    }

    function rebuildClub(kind) {
      if (clubGroup) {
        const keep = ballTexPair ? new Set([ballTexPair.map, ballTexPair.bumpMap]) : null;
        stagePivot.remove(clubGroup);
        disposeObjectTree(clubGroup, keep);
        clubGroup = null;
        impactGroup = null;
        impactDecalMesh = null;
        impactPulseRing = null;
        ballMesh = null;
      }
      const built = buildClubheadMesh(THREE, kind);
      clubGroup = built.group;
      faceBounds = built.faceBounds;
      clubGroup.add(buildSweetSpotReticle(THREE, faceBounds));
      stagePivot.add(clubGroup);
      currentKind = kind;
    }

    function rebuildImpactVisuals(strike) {
      if (impactGroup && clubGroup) {
        const keep = ballTexPair ? new Set([ballTexPair.map, ballTexPair.bumpMap]) : null;
        clubGroup.remove(impactGroup);
        disposeObjectTree(impactGroup, keep);
      }
      impactGroup = null;
      impactDecalMesh = null;
      impactPulseRing = null;
      ballMesh = null;
      gearTwistY = 0;
      gearTwistX = 0;

      if (!clubGroup || !faceBounds) return;

      const loc = strike && strike.location ? String(strike.location) : 'center';
      const isUnknown = loc === 'unknown';
      const isFoam = loc === 'foam_na';
      const noHotspot = isUnknown || isFoam;

      if (isUnknown) {
        // short shots carry their own note (lob, no strike flag): say that instead of blaming the sticker
        statusOverlay.textContent = strike.note ? String(strike.label).toUpperCase() : 'NO CLUB READ · STRIKE NOT MEASURED';
        statusOverlay.className = 'club3d-status-overlay';
      } else if (isFoam) {
        statusOverlay.textContent = 'QUIET MODE · FOAM STRIKE PAUSED';
        statusOverlay.className = 'club3d-status-overlay quiet';
      } else {
        statusOverlay.className = 'club3d-status-overlay hidden';
      }

      // Dim key light slightly when strike data is absent
      keyLight.intensity = noHotspot ? 1.15 : 1.78;
      if (noHotspot) return;

      const coords = (strike && strike.coords) || { x: 0, y: 0 };
      const nx = clamp(Number(coords.x) || 0, -0.95, 0.95);
      const ny = clamp(Number(coords.y) || 0, -0.92, 0.92);

      const hx = faceBounds.centerX + nx * faceBounds.xSpan;
      const hy = faceBounds.centerY + ny * faceBounds.ySpan;
      const hz = faceBounds.faceZ(hx, hy);
      hitLocalPos = { x: hx, y: hy, z: hz };

      // Subtle physical gear-effect deflection amplitude on impact replay
      gearTwistY = -nx * 0.085; // toe (+x) opens face slightly; heel (-x) closes slightly
      gearTwistX = ny * 0.055;

      const colorHex = SEV_COLORS[strike && strike.severity] || SEV_COLORS.green;
      impactGroup = new THREE.Group();

      // 1. Realistic ball-contact urethane dimple imprint decal flush on face
      const decalTex = createImpactImprintTexture(THREE, colorHex);
      const decalSize = currentKind === 'driver' ? 0.96 : 0.86;
      const decalGeo = new THREE.PlaneGeometry(decalSize, decalSize);
      const decalMat = new THREE.MeshBasicMaterial({
        map: decalTex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      impactDecalMesh = new THREE.Mesh(decalGeo, decalMat);
      impactDecalMesh.position.set(hx, hy, hz + 0.012);
      impactDecalMesh.rotation.y = faceBounds.normalAngleY(hx);
      impactDecalMesh.rotation.x = -faceBounds.normalAngleX(hy);
      impactGroup.add(impactDecalMesh);

      // 2. Crisp expanding impact pulse ring
      const pulseGeo = new THREE.RingGeometry(0.24, 0.275, 36);
      const pulseMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      impactPulseRing = new THREE.Mesh(pulseGeo, pulseMat);
      impactPulseRing.position.set(hx, hy, hz + 0.022);
      impactPulseRing.rotation.copy(impactDecalMesh.rotation);
      impactGroup.add(impactPulseRing);

      // 3. 3D Dimpled Pro V1 Golf Ball positioned at the exact inferred contact spot
      ballMesh = createBallMesh();
      const r = faceBounds.ballRadius;
      ballMesh.scale.set(r, r, r);
      ballMesh.position.set(hx, hy, hz + r * 0.96);
      ballMesh.visible = showBall;
      impactGroup.add(ballMesh);

      clubGroup.add(impactGroup);
    }

    function updateSize() {
      if (disposed) return;
      const rect = canvasWrap.getBoundingClientRect();
      const w = Math.max(160, Math.round(rect.width || 290));
      const h = Math.max(130, Math.round(rect.height || 176));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      scheduleRender();
    }

    function renderFrame(nowMs) {
      if (disposed) return;
      rafId = null;

      let needsMore = false;

      // Smooth damped camera orbit
      const dYaw = targetYaw - curYaw;
      const dPitch = targetPitch - curPitch;
      const dDist = targetDist - curDist;
      if (Math.abs(dYaw) > 0.001 || Math.abs(dPitch) > 0.001 || Math.abs(dDist) > 0.002) {
        curYaw += dYaw * 0.16;
        curPitch += dPitch * 0.16;
        curDist += dDist * 0.16;
        needsMore = true;
      } else {
        curYaw = targetYaw;
        curPitch = targetPitch;
        curDist = targetDist;
      }

      const lookX = currentKind === 'driver' ? -0.10 : -0.06;
      const lookY = 0.06;
      camera.position.set(
        lookX + Math.sin(curYaw) * Math.cos(curPitch) * curDist,
        lookY + Math.sin(curPitch) * curDist,
        Math.cos(curYaw) * Math.cos(curPitch) * curDist
      );
      camera.lookAt(lookX, lookY, -0.14);

      // Impact compression & gear-effect recoil animation
      if (impactAnim < 1 && impactGroup && faceBounds) {
        const elapsed = Math.max(0, (nowMs || performance.now()) - animStartMs);
        const t = clamp(elapsed / 720, 0, 1);
        impactAnim = t;
        needsMore = t < 1;

        const r = faceBounds.ballRadius;
        if (ballMesh) {
          if (t < 0.28) {
            // Approach into impact: solid dimpled ball flies onto the exact contact point
            const p = t / 0.28;
            const ease = 1 - Math.pow(1 - p, 3);
            ballMesh.visible = true;
            ballMesh.material.opacity = 0.94;
            ballMesh.position.set(hitLocalPos.x, hitLocalPos.y, hitLocalPos.z + r * 0.96 + (1 - ease) * 1.45);
            ballMesh.scale.set(r, r, r);
          } else if (t < 0.42) {
            // Ball compression flash against the grooves!
            const p = (t - 0.28) / 0.14;
            const squash = Math.sin(p * Math.PI);
            ballMesh.visible = true;
            ballMesh.material.opacity = 0.94 - p * 0.25;
            ballMesh.position.set(hitLocalPos.x, hitLocalPos.y, hitLocalPos.z + r * (0.94 - squash * 0.14));
            ballMesh.scale.set(r * (1 + squash * 0.09), r * (1 + squash * 0.09), r * (1 - squash * 0.16));
          } else {
            // Settle into clean translucent glass-ghost impact ball (or hide if Ball pill toggled off)
            const p = (t - 0.42) / 0.58;
            const ease = 1 - Math.pow(1 - p, 2);
            ballMesh.visible = showBall || p < 0.45;
            ballMesh.material.opacity = showBall ? (0.69 - ease * 0.41) : Math.max(0, 0.69 * (1 - p * 2.2));
            ballMesh.position.set(hitLocalPos.x, hitLocalPos.y, hitLocalPos.z + r * 0.98);
            ballMesh.scale.set(r, r, r);
          }
        }

        // Gear-effect clubhead deflection + damped return
        if (t >= 0.26) {
          const dt = (t - 0.26) / 0.74;
          const decay = Math.exp(-dt * 4.5) * Math.sin(dt * Math.PI * 1.4);
          stagePivot.rotation.y = gearTwistY * decay * (currentHand === 'LH' ? -1 : 1);
          stagePivot.rotation.x = gearTwistX * decay;
        } else {
          stagePivot.rotation.set(0, 0, 0);
        }

        // Expanding impact telemetry ring
        if (impactPulseRing) {
          if (t < 0.26) {
            impactPulseRing.visible = false;
          } else {
            const dt = (t - 0.26) / 0.74;
            impactPulseRing.visible = true;
            const s = 0.75 + dt * 1.35;
            impactPulseRing.scale.set(s, s, 1);
            impactPulseRing.material.opacity = Math.max(0, (1 - dt) * 0.78);
          }
        }
        if (impactDecalMesh) {
          const dt = clamp((t - 0.24) / 0.18, 0, 1);
          impactDecalMesh.material.opacity = dt * 0.96;
        }
      } else {
        stagePivot.rotation.set(0, 0, 0);
        if (impactPulseRing) {
          impactPulseRing.visible = false;
        }
        if (impactDecalMesh) {
          impactDecalMesh.material.opacity = 0.96;
        }
        if (ballMesh) {
          ballMesh.visible = showBall;
          ballMesh.material.opacity = 0.28;
          const r = faceBounds ? faceBounds.ballRadius : 0.44;
          ballMesh.scale.set(r, r, r);
        }
      }

      renderer.render(scene, camera);

      if (needsMore && typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    function scheduleRender() {
      if (disposed) return;
      if (rafId !== null) return;
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        renderFrame(Date.now());
      }
    }

    let photoRecoilTimer = null;

    function syncViewModeVisibility() {
      const isPhoto = viewPreset === 'photo';
      photoStage.classList.toggle('hidden', !isPhoto);
      canvasWrap.classList.toggle('hidden', isPhoto);
      if (!isPhoto) {
        updateSize();
        scheduleRender();
      }
    }

    function updatePhotoStage(animate) {
      const kind = currentKind || 'iron';
      const cal = PHOTO_FACE_MAP[kind] || PHOTO_FACE_MAP.iron;
      if (photoImg.getAttribute?.('src') !== cal.src) {
        photoImg.src = cal.src;
      }
      photoMirror.classList.toggle('is-lh', currentHand === 'LH');

      const loc = currentStrike && currentStrike.location ? String(currentStrike.location) : 'center';
      const noHotspot = loc === 'unknown' || loc === 'foam_na';
      photoStage.classList.toggle('is-dimmed', noHotspot);

      photoOverlayWrap.innerHTML = buildPhotoContactSvg(kind, currentStrike, showBall, Boolean(animate));

      // Subtle physical gear-effect recoil kick on impact!
      if (animate && !noHotspot) {
        const coords = (currentStrike && currentStrike.coords) || { x: 0, y: 0 };
        const nx = clamp(Number(coords.x) || 0, -1, 1);
        const ny = clamp(Number(coords.y) || 0, -1, 1);
        const handSign = currentHand === 'LH' ? -1 : 1;
        const recoilY = (-nx * 9.5 * handSign).toFixed(1);
        const recoilX = (ny * 6.0).toFixed(1);
        photoTilt.style.transition = 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)';
        photoTilt.style.transform = `perspective(760px) rotateY(${recoilY}deg) rotateX(${recoilX}deg) scale(1.015)`;
        if (photoRecoilTimer) clearTimeout(photoRecoilTimer);
        photoRecoilTimer = setTimeout(() => {
          photoTilt.style.transition = 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)';
          photoTilt.style.transform = 'perspective(760px) rotateY(0deg) rotateX(0deg) scale(1)';
        }, 125);
      }
    }

    // Smooth 3D hover parallax tilt + moving specular sheen in Photo Studio mode
    function onPhotoPointerMove(e) {
      if (viewPreset !== 'photo') return;
      const rect = photoStage.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      const rx = clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
      const ry = clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
      photoTilt.style.transition = 'transform 120ms ease-out';
      photoTilt.style.transform = `perspective(760px) rotateY(${(rx * 16).toFixed(2)}deg) rotateX(${(-ry * 12).toFixed(2)}deg) scale(1.02)`;
      photoSheen.style.opacity = '1';
      photoSheen.style.background = `radial-gradient(circle at ${((rx + 0.5) * 100).toFixed(1)}% ${((ry + 0.5) * 100).toFixed(1)}%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 58%)`;
    }

    function onPhotoPointerLeave() {
      if (viewPreset !== 'photo') return;
      photoTilt.style.transition = 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)';
      photoTilt.style.transform = 'perspective(760px) rotateY(0deg) rotateX(0deg) scale(1)';
      photoSheen.style.opacity = '0';
    }

    function triggerImpactReplay() {
      if (viewPreset === 'photo') {
        updatePhotoStage(true);
        return;
      }
      impactAnim = 0;
      animStartMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      scheduleRender();
    }

    // Pointer drag-to-orbit interaction
    let dragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;

    function onPointerDown(e) {
      if (e.target && e.target.closest && e.target.closest('.club3d-controls')) return;
      dragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    }

    function onPointerMove(e) {
      if (!dragging) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      targetYaw = clamp(targetYaw - dx * 0.011, -1.65, 1.65);
      targetPitch = clamp(targetPitch + dy * 0.009, -0.55, 1.15);
      scheduleRender();
    }

    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    }

    function onDblClick() {
      applyPresetTargets();
    }

    function onControlsClick(e) {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      if (btn.dataset.c3dView) {
        viewPreset = btn.dataset.c3dView;
        controlsBar.querySelectorAll('[data-c3d-view]').forEach((b) => b.classList.toggle('active', b.dataset.c3dView === viewPreset));
        syncViewModeVisibility();
        if (viewPreset !== 'photo') {
          applyPresetTargets();
        } else {
          updatePhotoStage(false);
        }
      } else if (btn.dataset.c3dBall) {
        showBall = !showBall;
        btn.classList.toggle('active', showBall);
        if (ballMesh) ballMesh.visible = showBall;
        if (viewPreset === 'photo') updatePhotoStage(false);
        else scheduleRender();
      } else if (btn.dataset.c3dReplay) {
        triggerImpactReplay();
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDblClick);
    photoStage.addEventListener('pointermove', onPhotoPointerMove);
    photoStage.addEventListener('pointerleave', onPhotoPointerLeave);
    controlsBar.addEventListener('click', onControlsClick);

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => updateSize());
      ro.observe(canvasWrap);
    }

    updateSize();

    return {
      update(strike, clubSpec, handedness = 'RH', opts = {}) {
        if (disposed) return;
        const kind = resolveClubKind(clubSpec);
        const hand = handedness === 'LH' ? 'LH' : 'RH';
        const kindChanged = kind !== currentKind;
        const handChanged = hand !== currentHand;

        currentStrike = strike || null;
        currentClubSpec = clubSpec || null;
        currentHand = hand;

        if (kindChanged || !clubGroup) {
          rebuildClub(kind);
        }
        if (clubGroup) {
          clubGroup.scale.x = hand === 'LH' ? -1 : 1;
        }

        hudTopLeft.textContent = resolveClubBadge(clubSpec, kind);
        hudBottomLeft.textContent = hand === 'LH' ? 'TOE' : 'HEEL';
        hudBottomRight.textContent = hand === 'LH' ? 'HEEL' : 'TOE';

        rebuildImpactVisuals(strike);
        if (kindChanged || handChanged) {
          applyPresetTargets();
        }
        updatePhotoStage(opts.animate !== false);
        if (viewPreset !== 'photo') {
          if (opts.animate !== false) {
            triggerImpactReplay();
          } else {
            impactAnim = 1;
            scheduleRender();
          }
        } else {
          // Still render 1 clean 3D frame when called in headless/unit tests
          impactAnim = 1;
          scheduleRender();
        }
      },

      setView(preset) {
        viewPreset = (preset === 'face' || preset === 'beauty' || preset === 'photo') ? preset : 'photo';
        controlsBar.querySelectorAll('[data-c3d-view]').forEach((b) => b.classList.toggle('active', b.dataset.c3dView === viewPreset));
        syncViewModeVisibility();
        if (viewPreset === 'photo') {
          updatePhotoStage(false);
        } else {
          applyPresetTargets();
        }
      },

      setShowBall(flag) {
        showBall = Boolean(flag);
        const btn = controlsBar.querySelector('[data-c3d-ball]');
        if (btn) btn.classList.toggle('active', showBall);
        if (ballMesh) ballMesh.visible = showBall;
        if (viewPreset === 'photo') updatePhotoStage(false);
        else scheduleRender();
      },

      replay: triggerImpactReplay,

      getState() {
        return { kind: currentKind, handedness: currentHand, viewPreset, showBall, disposed };
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        if (photoRecoilTimer) {
          clearTimeout(photoRecoilTimer);
          photoRecoilTimer = null;
        }
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (ro) {
          ro.disconnect();
          ro = null;
        }
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerUp);
        renderer.domElement.removeEventListener('dblclick', onDblClick);
        photoStage.removeEventListener('pointermove', onPhotoPointerMove);
        photoStage.removeEventListener('pointerleave', onPhotoPointerLeave);
        controlsBar.removeEventListener('click', onControlsClick);

        disposeObjectTree(scene);
        if (ballTexPair) {
          ballTexPair.map?.dispose?.();
          ballTexPair.bumpMap?.dispose?.();
          ballTexPair = null;
        }
        if (envRT && typeof envRT.dispose === 'function') envRT.dispose();
        renderer.dispose();
        try {
          renderer.getContext?.()?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
        } catch (_) {}
        container.innerHTML = '';
        container.classList.remove('club3d-host');
      },
    };
  }

  /**
   * 2. BOX 3: 3D OVERHEAD CLUBHEAD & D-PLANE DELIVERY STUDIO
   * Renders the real 3D PBR clubhead from an elevated Broadcast Overhead angle at impact,
   * oriented to true Face-to-Target, sweeping along Club Path, with a 3D dimpled golf ball
   * and luminous Path (Cyan), Face Normal (Amber), and Ball Start HLA (Emerald) lasers.
   */
  function createDeliveryStage(container) {
    const THREE = getTHREE();
    if (!THREE || !container || !isWebGLAvailable()) return null;

    let disposed = false;
    let rafId = null;
    let currentKind = null;
    let currentHand = 'RH';
    let sweepAnim = 1;
    let animStartMs = 0;

    let pathDeg = 0;
    let faceDeg = 0;
    let hlaDeg = 0;
    let hasPath = false;

    container.innerHTML = '';
    container.classList.add('club3d-host', 'delivery3d-host');

    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'club3d-canvas-wrap';
    container.appendChild(canvasWrap);

    const targetLbl = document.createElement('div');
    targetLbl.className = 'delivery3d-target';
    targetLbl.textContent = '▲ TARGET';
    container.appendChild(targetLbl);

    const legendBar = document.createElement('div');
    legendBar.className = 'delivery3d-legend';
    container.appendChild(legendBar);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
    if (THREE.ACESFilmicToneMapping !== undefined) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
    }
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    renderer.domElement.className = 'club3d-canvas';
    canvasWrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const { envMap, renderTarget: envRT } = createStudioEnvironment(THREE, renderer);
    if (envMap) scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(34, 1.65, 0.1, 50);
    // Elevated Tour Broadcast overhead angle (slight perspective tilt shows 3D crown/topline/hosel depth!)
    let targetYaw = 0;
    let targetTilt = 0.38; // radians behind vertical
    let curYaw = 0;
    let curTilt = 0.38;

    const ambient = new THREE.AmbientLight(0xcbd5e1, 0.5);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    keyLight.position.set(2.5, 8.5, 3.5);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
    rimLight.position.set(-4.5, 4.0, -3.5);
    scene.add(ambient, keyLight, rimLight);

    // Broadcast telemetry impact floor
    const floorTex = createDeliveryFloorTexture(THREE);
    const floorGeo = new THREE.PlaneGeometry(11, 11);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.78;
    scene.add(floorMesh);

    // Target reference line (-Z = up-screen)
    const targetDashGroup = new THREE.Group();
    const dashMat = new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.72 });
    for (let z = -3.6; z <= 3.2; z += 0.44) {
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.22), dashMat);
      seg.rotation.x = -Math.PI / 2;
      seg.position.set(0, -0.76, z);
      targetDashGroup.add(seg);
    }
    scene.add(targetDashGroup);

    // 3D Dimpled Pro V1 Golf Ball at impact origin (0, -0.32, -0.44)
    const ballTex = createGolfBallTextures(THREE);
    const ballGeo = new THREE.SphereGeometry(0.42, 32, 24);
    const ballMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: ballTex.map,
      bumpMap: ballTex.bumpMap,
      bumpScale: 0.024,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballMesh.position.set(0, -0.34, -0.46);
    scene.add(ballMesh);

    // Dynamic clubhead + laser vectors
    const clubAnchor = new THREE.Group();
    scene.add(clubAnchor);
    let clubMeshGroup = null;
    let vectorsGroup = null;
    let driverTopTex = null;

    function rebuildClub(kind) {
      if (clubMeshGroup) {
        const keep = driverTopTex ? new Set([driverTopTex]) : null;
        clubAnchor.remove(clubMeshGroup);
        disposeObjectTree(clubMeshGroup, keep);
        clubMeshGroup = null;
      }

      // Use real photorealistic overhead Cobra carbon-crown driver plate when in browser!
      if (kind === 'driver' && typeof Image !== 'undefined' && THREE.TextureLoader) {
        const g = new THREE.Group();
        if (!driverTopTex) {
          const loader = new THREE.TextureLoader();
          driverTopTex = loader.load(DRIVER_TOP_SRC, () => {
            if (driverTopTex && 'colorSpace' in driverTopTex && THREE.SRGBColorSpace) {
              driverTopTex.colorSpace = THREE.SRGBColorSpace;
            }
            scheduleRender();
          });
        }
        const planeGeo = new THREE.PlaneGeometry(4.45, 4.45);
        const planeMat = new THREE.MeshBasicMaterial({
          map: driverTopTex,
          transparent: true,
          alphaTest: 0.04,
          depthWrite: false,
        });
        const card = new THREE.Mesh(planeGeo, planeMat);
        card.rotation.x = -Math.PI / 2;
        // Millimeter-exact alignment: white crown sight dot (u=0.56, v=0.304) sits right behind the 3D ball!
        card.position.set(-0.27, -0.34, 0.86);
        g.add(card);
        g.scale.set(currentHand === 'LH' ? -1 : 1, 1, 1);
        clubMeshGroup = g;
        clubAnchor.add(clubMeshGroup);
        currentKind = kind;
        return;
      }

      const built = buildClubheadMesh(THREE, kind);
      clubMeshGroup = built.group;
      // Scale nicely for overhead framing; Z=-1 points clubface toward TARGET (-Z) while keeping Heel at -X (RH)!
      const s = kind === 'driver' ? 0.68 : 0.76;
      clubMeshGroup.scale.set(currentHand === 'LH' ? -s : s, s, -s);
      clubMeshGroup.position.set(0, -0.14, 0.10);
      clubAnchor.add(clubMeshGroup);
      currentKind = kind;
    }

    function buildVectorRay(colorHex, angleDeg, lenFwd, lenBack, width, dashed, yLevel) {
      const g = new THREE.Group();
      const rad = angleDeg * DEG;
      const dx = Math.sin(rad);
      const dz = -Math.cos(rad);
      const yPos = typeof yLevel === 'number' ? yLevel : -0.73;
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0.95,
      });

      if (dashed) {
        for (let d = 0.36; d < lenFwd; d += 0.36) {
          const segLen = Math.min(0.22, lenFwd - d);
          const seg = new THREE.Mesh(new THREE.PlaneGeometry(width, segLen), mat);
          seg.rotation.x = -Math.PI / 2;
          seg.rotation.z = -rad;
          seg.position.set(dx * (d + segLen * 0.5), yPos, -0.46 + dz * (d + segLen * 0.5));
          g.add(seg);
        }
      } else {
        const total = lenFwd + lenBack;
        const mid = (lenFwd - lenBack) * 0.5;
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(width, total), mat);
        bar.rotation.x = -Math.PI / 2;
        bar.rotation.z = -rad;
        bar.position.set(dx * mid, yPos, -0.18 + dz * mid);
        g.add(bar);
      }

      // Arrowhead cone at forward tip
      const originZ = dashed ? -0.46 : -0.18;
      const headGeo = new THREE.ConeGeometry(width * 2.1, width * 4.4, 12);
      const head = new THREE.Mesh(headGeo, mat);
      head.position.set(dx * lenFwd, yPos + 0.02, originZ + dz * lenFwd);
      head.rotation.x = -Math.PI / 2;
      head.rotation.z = -rad;
      g.add(head);

      return g;
    }

    function rebuildVectors() {
      if (vectorsGroup) {
        scene.remove(vectorsGroup);
        disposeObjectTree(vectorsGroup);
      }
      vectorsGroup = new THREE.Group();

      // Amplify small real-world angles (x2.2) so 2-5 deg differences read unmistakably on screen
      const amp = 2.2;
      const pAng = clamp(pathDeg, -14, 14) * amp;
      const fAng = clamp(faceDeg, -14, 14) * amp;
      const hAng = clamp(hlaDeg, -14, 14) * amp;

      if (hasPath) {
        // Club Path sweeps cleanly along the turf plane
        vectorsGroup.add(buildVectorRay('#38bdf8', pAng, 2.75, 1.85, 0.075, false, -0.74));
      }
      // Face aim normal ray projects slightly elevated from face plane
      vectorsGroup.add(buildVectorRay('#f59e0b', fAng, 2.38, 0.0, 0.058, false, -0.58));
      // Ball start HLA laser shoots cleanly from golf ball center height
      vectorsGroup.add(buildVectorRay('#10f296', hAng, 2.95, 0.0, 0.068, true, -0.34));

      scene.add(vectorsGroup);

      // Update clubhead orientation to match Face-to-Target
      clubAnchor.rotation.y = -fAng * DEG;

      // Numeric legend bar
      const fmtD = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : `${v >= 0 ? '+' : ''}${v.toFixed(1)}°`);
      legendBar.innerHTML = `
        <span class="d3d-chip d3d-path">Path <strong>${hasPath ? fmtD(pathDeg) : '—'}</strong></span>
        <span class="d3d-chip d3d-face">Face <strong>${fmtD(faceDeg)}</strong></span>
        <span class="d3d-chip d3d-start">Start <strong>${fmtD(hlaDeg)}</strong></span>
      `;
    }

    function updateSize() {
      if (disposed) return;
      const rect = canvasWrap.getBoundingClientRect();
      const w = Math.max(160, Math.round(rect.width || 290));
      const h = Math.max(130, Math.round(rect.height || 176));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      scheduleRender();
    }

    function renderFrame(nowMs) {
      if (disposed) return;
      rafId = null;

      let needsMore = false;
      const dYaw = targetYaw - curYaw;
      const dTilt = targetTilt - curTilt;
      if (Math.abs(dYaw) > 0.001 || Math.abs(dTilt) > 0.001) {
        curYaw += dYaw * 0.16;
        curTilt += dTilt * 0.16;
        needsMore = true;
      } else {
        curYaw = targetYaw;
        curTilt = targetTilt;
      }

      const camDist = 7.4;
      camera.position.set(
        Math.sin(curYaw) * Math.sin(curTilt) * camDist,
        Math.cos(curTilt) * camDist,
        Math.cos(curYaw) * Math.sin(curTilt) * camDist - 0.35
      );
      camera.lookAt(0, -0.32, -0.58);

      // Clubhead delivery sweep into impact animation
      if (sweepAnim < 1) {
        const elapsed = Math.max(0, (nowMs || performance.now()) - animStartMs);
        const t = clamp(elapsed / 520, 0, 1);
        sweepAnim = t;
        needsMore = t < 1;

        const ease = 1 - Math.pow(1 - t, 3);
        const pRad = clamp(pathDeg, -14, 14) * 2.2 * DEG;
        const offset = (1 - ease) * 1.45;
        clubAnchor.position.set(-Math.sin(pRad) * offset, 0, Math.cos(pRad) * offset);
      } else {
        clubAnchor.position.set(0, 0, 0);
      }

      renderer.render(scene, camera);

      if (needsMore && typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    function scheduleRender() {
      if (disposed) return;
      if (rafId !== null) return;
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        renderFrame(Date.now());
      }
    }

    // Gentle pointer orbit + click replay
    let dragging = false;
    let moved = false;
    let lx = 0;
    let ly = 0;

    function onPointerDown(e) {
      dragging = true;
      moved = false;
      lx = e.clientX;
      ly = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    }

    function onPointerMove(e) {
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      lx = e.clientX;
      ly = e.clientY;
      targetYaw = clamp(targetYaw - dx * 0.01, -0.95, 0.95);
      targetTilt = clamp(targetTilt + dy * 0.008, 0.06, 0.95);
      scheduleRender();
    }

    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
      if (!moved) {
        sweepAnim = 0;
        animStartMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        scheduleRender();
      }
    }

    function onDblClick() {
      targetYaw = 0;
      targetTilt = 0.38;
      scheduleRender();
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDblClick);

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => updateSize());
      ro.observe(canvasWrap);
    }

    updateSize();

    return {
      update(metrics, dplane, clubSpec, handedness = 'RH', opts = {}) {
        if (disposed) return;
        const kind = resolveClubKind(clubSpec);
        const hand = handedness === 'LH' ? 'LH' : 'RH';
        const kindChanged = kind !== currentKind;
        const handChanged = hand !== currentHand;
        currentHand = hand;

        if (kindChanged || !clubMeshGroup) {
          rebuildClub(kind);
        } else if (handChanged && clubMeshGroup) {
          if (kind === 'driver' && driverTopTex) {
            clubMeshGroup.scale.set(hand === 'LH' ? -1 : 1, 1, 1);
          } else {
            const s = kind === 'driver' ? 0.68 : 0.76;
            clubMeshGroup.scale.set(hand === 'LH' ? -s : s, s, -s);
          }
        }

        const rawPath = metrics && typeof metrics.path === 'number' && Number.isFinite(metrics.path) ? metrics.path : null;
        const rawFace = dplane && typeof dplane.faceToTarget === 'number' && Number.isFinite(dplane.faceToTarget) ? dplane.faceToTarget : 0;
        const rawHla = metrics && typeof metrics.hla === 'number' && Number.isFinite(metrics.hla) ? metrics.hla : 0;

        hasPath = rawPath !== null;
        pathDeg = hasPath ? rawPath : 0;
        faceDeg = rawFace;
        hlaDeg = rawHla;

        rebuildVectors();
        if (opts.animate !== false) {
          sweepAnim = 0;
          animStartMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        } else {
          sweepAnim = 1;
        }
        scheduleRender();
      },

      getState() {
        return { kind: currentKind, handedness: currentHand, hasPath, pathDeg, faceDeg, hlaDeg, disposed };
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (ro) {
          ro.disconnect();
          ro = null;
        }
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerUp);
        renderer.domElement.removeEventListener('dblclick', onDblClick);

        disposeObjectTree(scene);
        if (driverTopTex && typeof driverTopTex.dispose === 'function') {
          driverTopTex.dispose();
          driverTopTex = null;
        }
        if (envRT && typeof envRT.dispose === 'function') envRT.dispose();
        renderer.dispose();
        try {
          renderer.getContext?.()?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
        } catch (_) {}
        container.innerHTML = '';
        container.classList.remove('club3d-host', 'delivery3d-host');
      },
    };
  }

  const api = {
    isWebGLAvailable,
    resolveClubKind,
    resolveClubBadge,
    PHOTO_FACE_MAP,
    buildPhotoContactSvg,
    buildClubheadMesh,
    createClubfaceStage,
    createDeliveryStage,
    disposeObjectTree,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined' && root) {
    root.ShotLabClubhead3D = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

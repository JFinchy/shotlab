/**
 * ShotLab Links 3D WebGL Arcade Renderer (UMD: Node + Electron Renderer).
 * Pure Three.js renderer (never mutates golfGameStore state).
 * Exposes `window.ShotLabLinks3D` in Electron renderer and `module.exports` in Node.js.
 */
(function (root) {
  'use strict';

  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;
  const VALID_CAMERAS = new Set(['tee', 'chase', 'pin', 'broadcast']);

  let _cachedEffects = null;
  function getEffects() {
    if (root && root.ShotLabLinks3DEffects) return root.ShotLabLinks3DEffects;
    if (typeof window !== 'undefined' && window.ShotLabLinks3DEffects) return window.ShotLabLinks3DEffects;
    if (typeof globalThis !== 'undefined' && globalThis.ShotLabLinks3DEffects) return globalThis.ShotLabLinks3DEffects;
    if (_cachedEffects) return _cachedEffects;
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedEffects = require('./links3dEffects');
        return _cachedEffects;
      } catch (_) {
        _cachedEffects = null;
      }
    }
    return null;
  }

  function getTHREE() {
    if (root && root.THREE) return root.THREE;
    if (typeof window !== 'undefined' && window.THREE) return window.THREE;
    if (typeof globalThis !== 'undefined' && globalThis.THREE) return globalThis.THREE;
    return null;
  }

  let _cachedPhysics = null;
  function getPhysics() {
    if (root && root.ShotLabPhysics) return root.ShotLabPhysics;
    if (typeof window !== 'undefined' && window.ShotLabPhysics) return window.ShotLabPhysics;
    if (typeof globalThis !== 'undefined' && globalThis.ShotLabPhysics) return globalThis.ShotLabPhysics;
    if (_cachedPhysics) return _cachedPhysics;
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedPhysics = require('../engine/physics');
        return _cachedPhysics;
      } catch (_) {
        _cachedPhysics = null;
      }
    }
    return null;
  }

  let _cachedGolfGame = null;
  function getGolfGame() {
    if (root && root.ShotLabGolfGame) return root.ShotLabGolfGame;
    if (typeof window !== 'undefined' && window.ShotLabGolfGame) return window.ShotLabGolfGame;
    if (typeof globalThis !== 'undefined' && globalThis.ShotLabGolfGame) return globalThis.ShotLabGolfGame;
    if (_cachedGolfGame) return _cachedGolfGame;
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedGolfGame = require('./golfGame');
        return _cachedGolfGame;
      } catch (_) {
        _cachedGolfGame = null;
      }
    }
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

  function toThreeSceneCoords(downrangeYds, heightFt, lateralYds) {
    const Physics = getPhysics();
    if (Physics && typeof Physics.toThreeVec === 'function') {
      return Physics.toThreeVec({
        x: downrangeYds,
        y: heightFt,
        z: lateralYds,
      });
    }
    return {
      x: Number(lateralYds) || 0,
      y: (Number(heightFt) || 0) / 3.0,
      z: -(Number(downrangeYds) || 0),
    };
  }

  function getWaterBoxes(hole) {
    if (!hole) return [];
    if (Array.isArray(hole.waterZones) && hole.waterZones.length) return hole.waterZones;
    if (hole.waterZone) return [hole.waterZone];
    return [];
  }

  function ellipseRadiusRatio(x, y, el) {
    if (!el || !el.rx || !el.ry) return Infinity;
    return Math.hypot((x - el.cx) / el.rx, (y - el.cy) / el.ry);
  }

  const TEXTURE_PROPS = [
    'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap',
    'alphaMap', 'aoMap', 'bumpMap', 'displacementMap', 'envMap',
    'lightMap', 'specularMap',
  ];

  function disposeMaterial(mat, seen) {
    if (!mat || (seen && seen.has(mat))) return;
    if (seen) seen.add(mat);
    for (const key of TEXTURE_PROPS) {
      const tex = mat[key];
      if (tex && typeof tex.dispose === 'function' && (!seen || !seen.has(tex))) {
        if (seen) seen.add(tex);
        tex.dispose();
      }
    }
    if (typeof mat.dispose === 'function') {
      mat.dispose();
    }
  }

  function disposeObjectResources(obj, seen) {
    if (!obj) return;
    if (!obj.isSprite && obj.geometry && typeof obj.geometry.dispose === 'function' && (!seen || !seen.has(obj.geometry))) {
      if (seen) seen.add(obj.geometry);
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) disposeMaterial(m, seen);
      } else {
        disposeMaterial(obj.material, seen);
      }
    }
    if (typeof obj.dispose === 'function' && !obj.isScene && (!seen || !seen.has(obj))) {
      if (seen) seen.add(obj);
      obj.dispose();
    }
  }

  function removeAndDisposeNode(parent, node) {
    if (!node) return;
    if (parent && typeof parent.remove === 'function') {
      parent.remove(node);
    }
    const seen = new Set();
    if (typeof node.traverse === 'function') {
      node.traverse((child) => disposeObjectResources(child, seen));
    } else {
      disposeObjectResources(node, seen);
    }
    if (typeof node.clear === 'function') {
      node.clear();
    }
  }

  function prefersReducedMotion() {
    try {
      const mm = (typeof window !== 'undefined' && window.matchMedia) || (root && root.matchMedia);
      return Boolean(mm && mm('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function createLinks3DRenderer(initialCanvas) {
    let targetCanvas = initialCanvas || null;
    let renderer = null;
    let scene = null;
    let camera = null;
    let controls = null;
    let mounted = false;
    let disposed = false;
    let contextLost = false;
    let cameraMode = 'tee';

    let holeGroup = null;
    let skyGroup = null;
    let skyDomeObj = null;
    let dynamicGroup = null;
    let ghostGroup = null;
    let flightGroup = null;
    let fxGroup = null;
    let fxManager = null;
    let floodlightsGroup = null;
    let windMotes = null;
    let flagClothObj = null;
    let breakBeadsMeta = null;
    let terrainMeshRef = null;
    let waterMeshesRef = [];
    let aimReticleGroup = null;
    let lastReticleSig = null;
    let lastAimFramingSig = null;
    let stadiumRefs = null;
    let waterMats = [];
    let ballMesh = null;
    let shadowMesh = null;
    let aimLine = null;
    let gimmeMesh = null;
    let greenGridGroup = null;
    let greenGridUserOverride = null;
    let greenGridAutoVisible = false;
    let teeMarkers = [];
    let currentGimmeFt = null;

    let currentHole = null;
    let currentHoleIdx = -1;
    let currentCourseId = 'shotlab_links';
    let currentWaterSurfaceFt = -0.8;
    let lastGameState = null;
    let lastFramedBallSig = null;
    let renderedFlightRef = null;
    let renderedGhostRef = null;
    let sunLight = null;
    let ambientLight = null;
    let hemiLight = null;
    let userAtmosphere = 'daylight';
    let activeAtmosphere = 'daylight';
    let userTouchedAtmosphere = false;
    let onFlightEventCb = null;
    let onCourseClickCb = null;
    let currentDpr = 1;
    let hasSizedRenderer = false;
    let lastLogicalW = 640;
    let lastLogicalH = 360;

    let flightRafId = null;
    let splashRafId = null;
    let camTransRafId = null;
    let flyoverRafId = null;
    let renderRafId = null;
    let ambientRafId = null;
    let ambientStartMs = 0;
    let ambientLastMs = 0;
    let flightAnimActive = false;
    let flyoverActive = false;
    let flyoverDoneCb = null;
    let suppressControlsChange = false;
    let activeFlightRef = null;
    let activeFlightCb = null;

    // Last shot: hold on the result before the next turn, and replay it on request.
    let dwellTimer = null;
    let dwellFlightRef = null;
    let dwellSettleCb = null;
    let replay = null; // saved view while a replay is on screen
    let replayRafId = null;
    let replayTimer = null;
    let camTransDest = null;
    let dwellSig = null; // the turn as it stood when the hold began
    let replayTubes = null; // replay tracer tubes, slimmed near the camera each frame
    let onViewChangeCb = null;
    let lastViewSig = '';

    let onContextLost = null;
    let onContextRestored = null;
    let onControlsChange = null;
    let onControlsStart = null;
    let onPointerDown = null;
    let onPointerUp = null;
    let onPointerCancel = null;
    let ptrDownPos = null;

    function cancelRaf(id) {
      if (id !== null && id !== undefined && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(id);
      }
      return null;
    }

    function cancelFlyover(notify = true) {
      flyoverRafId = cancelRaf(flyoverRafId);
      const wasActive = flyoverActive;
      flyoverActive = false;
      const cb = flyoverDoneCb;
      flyoverDoneCb = null;
      if (notify && wasActive && cb) {
        cb({ completed: false });
      }
    }

    function clearDwell() {
      if (dwellTimer !== null) clearTimeout(dwellTimer);
      dwellTimer = null;
      dwellFlightRef = null;
      dwellSettleCb = null;
      dwellSig = null;
    }

    function cancelAllAnimations() {
      clearDwell();
      replayRafId = cancelRaf(replayRafId);
      if (replayTimer !== null) clearTimeout(replayTimer);
      replayTimer = null;
      flightRafId = cancelRaf(flightRafId);
      splashRafId = cancelRaf(splashRafId);
      camTransRafId = cancelRaf(camTransRafId);
      renderRafId = cancelRaf(renderRafId);
      cancelFlyover(true);
      flightAnimActive = false;
      activeFlightRef = null;
      activeFlightCb = null;
    }

    function renderFrame() {
      if (!mounted || disposed || contextLost || !renderer || !scene || !camera) return false;
      // The Kids Zone covers the course and draws its own 3D scene: one at a time on the GPU.
      if (typeof document !== 'undefined' && document.getElementById?.('kids-zone-overlay')?.classList?.contains('hidden') === false) return false;
      if (controls && typeof controls.update === 'function') {
        controls.update();
      }
      fitReplayTracer();
      renderer.render(scene, camera);
      notifyViewChange();
      return true;
    }

    /** Tell the overlay when the resting view (camera, ball, aim) has changed, so it can stay out of the way. */
    function notifyViewChange() {
      if (!onViewChangeCb || replay || flightAnimActive || camTransRafId !== null || flyoverActive) return;
      const c = camera.position || {};
      const t = controls?.target || {};
      const b = ballMesh?.position || {};
      const sig = [c.x, c.y, c.z, t.x, t.y, t.z, b.x, b.z, camera.aspect].map((n) => Math.round((Number(n) || 0) * 10)).join()
        + (aimLine?.geometry?.uuid || '');
      if (sig === lastViewSig) return;
      lastViewSig = sig;
      onViewChangeCb();
    }

    /**
     * Screen positions (0..1 of the canvas) of what an overlay must not cover: the ball, the flag, the aim
     * line and the aim target. Uses the destination view while the camera is still turning.
     */
    function getSightPoints() {
      const THREE = getTHREE();
      if (!mounted || disposed || !camera || !currentHole || !THREE?.Vector3) return [];
      let cam = camera;
      if (camTransRafId !== null && camTransDest && typeof camera.clone === 'function') {
        cam = camera.clone();
        cam.position.set(camTransDest.camPos.x, camTransDest.camPos.y, camTransDest.camPos.z);
        cam.lookAt(camTransDest.targetPos.x, camTransDest.targetPos.y, camTransDest.targetPos.z);
      }
      cam.updateMatrixWorld?.();
      const out = [];
      const add = (kind, x, y, z) => {
        const v = new THREE.Vector3(x, y, z);
        if (v.clone().applyMatrix4(cam.matrixWorldInverse).z > -0.1) return; // behind the camera
        v.project(cam);
        if (Number.isFinite(v.x) && Number.isFinite(v.y)) out.push({ kind, x: (v.x + 1) / 2, y: (1 - v.y) / 2 });
      };
      const ball = ballMesh?.visible ? ballMesh.position : null;
      if (ball) add('ball', ball.x, ball.y, ball.z);
      const pinX = currentHole.green?.cx ?? 0;
      const pinY = currentHole.green?.cy ?? currentHole.yds ?? 137;
      const pin = toThreeSceneCoords(pinY, sampleHeightFt(currentHole, pinX, pinY), pinX);
      for (const lift of [0, 1.7, 3.4]) add('pin', pin.x, pin.y + lift, pin.z);
      const line = aimLine?.visible ? aimLine.geometry?.attributes?.position : null;
      for (let i = 0; line && i < line.count - 1; i += 1) {
        for (let k = 0; k < 4; k += 1) {
          const u = k / 4;
          add('aim', line.getX(i) + (line.getX(i + 1) - line.getX(i)) * u, line.getY(i) + (line.getY(i + 1) - line.getY(i)) * u, line.getZ(i) + (line.getZ(i + 1) - line.getZ(i)) * u);
        }
      }
      const end = line ? line.count - 1 : -1;
      const target = aimReticleGroup?.position || (end >= 0 ? { x: line.getX(end), y: line.getY(end), z: line.getZ(end) } : null);
      if (target) add('target', target.x, target.y, target.z);
      if (aimReticleGroup) for (const lift of [3, 6]) add('aim', target.x, target.y + lift, target.z);
      return out;
    }

    /** Keep the replay tracer a steady, slim width on screen however close the camera passes. */
    function fitReplayTracer() {
      if (!replayTubes || !camera?.position) return;
      const spread = 2 * Math.tan(((Number(camera.fov) || 45) * Math.PI) / 360);
      const c = camera.position;
      for (const tube of replayTubes) {
        const { attr, centers, offsets, radius, frac, radial } = tube;
        for (let i = 0; i < centers.length; i += 1) {
          const p = centers[i];
          const r = Math.min(radius, frac * spread * Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z));
          for (let j = 0; j <= radial; j += 1) {
            const v = i * (radial + 1) + j;
            attr.setXYZ(v, p.x + offsets[v * 3] * r, p.y + offsets[v * 3 + 1] * r, p.z + offsets[v * 3 + 2] * r);
          }
        }
        attr.needsUpdate = true;
      }
    }

    /** `frac` is the largest half-width allowed, as a share of the viewport height. */
    function slimmableTubes(ribbon) {
      if (!ribbon) return null;
      const out = [];
      const add = (geo, curve, segs, radius, frac) => {
        const attr = geo?.attributes?.position;
        const radial = ribbon.radialSegs;
        if (!attr?.setXYZ || !curve?.getPointAt || attr.count !== (segs + 1) * (radial + 1)) return;
        const centers = [];
        const offsets = new Float32Array(attr.count * 3);
        for (let i = 0; i <= segs; i += 1) {
          const p = curve.getPointAt(i / segs);
          centers.push(p);
          for (let j = 0; j <= radial; j += 1) {
            const v = i * (radial + 1) + j;
            offsets[v * 3] = (attr.getX(v) - p.x) / radius;
            offsets[v * 3 + 1] = (attr.getY(v) - p.y) / radius;
            offsets[v * 3 + 2] = (attr.getZ(v) - p.z) / radius;
          }
        }
        geo.boundingSphere = null;
        out.push({ attr, centers, offsets, radius, frac, radial });
      };
      const radiusOf = (geo, fallback) => geo?.parameters?.radius || fallback;
      add(ribbon.coreGeo, ribbon.airCurve, ribbon.coreSegs, radiusOf(ribbon.coreGeo, 0.115), 0.0028);
      add(ribbon.haloGeo, ribbon.airCurve, ribbon.haloSegs, radiusOf(ribbon.haloGeo, 0.27), 0.006);
      add(ribbon.tailCoreGeo, ribbon.tailCurve, ribbon.tailCoreSegs, radiusOf(ribbon.tailCoreGeo, 0.045), 0.002);
      add(ribbon.tailHaloGeo, ribbon.tailCurve, ribbon.tailHaloSegs, radiusOf(ribbon.tailHaloGeo, 0.095), 0.004);
      return out.length ? out : null;
    }

    function requestRender() {
      if (!mounted || disposed || contextLost) return;
      if (typeof requestAnimationFrame !== 'function') {
        renderFrame();
        return;
      }
      if (renderRafId !== null) return;
      renderRafId = requestAnimationFrame(() => {
        renderRafId = null;
        renderFrame();
      });
    }

    function sampleHeightFt(hole, xYds, yYds) {
      const GG = getGolfGame();
      if (GG && typeof GG.getHoleTerrainHeightFt === 'function') {
        return GG.getHoleTerrainHeightFt(hole, xYds, yYds);
      }
      return 0;
    }

    function classifyLie(hole, xYds, yYds) {
      const GG = getGolfGame();
      if (GG && typeof GG.classifyLandingLie === 'function') {
        return GG.classifyLandingLie(hole, xYds, yYds);
      }
      return 'rough';
    }

    function getHolesForState(gameState) {
      const GG = getGolfGame();
      if (!GG) return [];
      if (typeof GG.getCourseHoles === 'function') {
        return GG.getCourseHoles(gameState?.courseId || currentCourseId);
      }
      return Array.isArray(GG.LINKS_HOLES) ? GG.LINKS_HOLES : [];
    }

    function resolveHole(holeOrIdx, gameState = null) {
      const holes = getHolesForState(gameState);
      if (typeof holeOrIdx === 'number' && holes.length) {
        return holes[holeOrIdx] || holes[0] || null;
      }
      if (holeOrIdx && typeof holeOrIdx === 'object') return holeOrIdx;
      if (holes.length) return holes[0] || null;
      return null;
    }

    function setCameraPose(camPos, targetPos) {
      if (!camera || !camPos || !targetPos) return;
      if (controls && controls.target && typeof controls.target.set === 'function') {
        const prevDamping = controls.enableDamping;
        controls.enableDamping = false;
        suppressControlsChange = true;
        try {
          controls.update?.();
          controls.target.set(targetPos.x, targetPos.y, targetPos.z);
          if (camera.position && typeof camera.position.set === 'function') {
            camera.position.set(camPos.x, camPos.y, camPos.z);
          }
          controls.update?.();
        } finally {
          suppressControlsChange = false;
          controls.enableDamping = prevDamping;
        }
      } else {
        if (camera.position && typeof camera.position.set === 'function') {
          camera.position.set(camPos.x, camPos.y, camPos.z);
        }
        if (typeof camera.lookAt === 'function') {
          camera.lookAt(targetPos.x, targetPos.y, targetPos.z);
        }
      }
    }

    function computeCameraFraming(mode = cameraMode, ballPosOverride = null) {
      if (!mounted || disposed || !camera || !currentHole) return null;
      const hole = currentHole;
      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      const ball = ballPosOverride || (lastGameState && lastGameState.ballPos) || { x: 0, y: 0 };

      const dx = pinX - ball.x;
      const dy = pinY - ball.y;
      const rawDist = Math.hypot(dx, dy);
      const ux = rawDist > 1e-3 ? (dx / rawDist) : 0;
      const uy = rawDist > 1e-3 ? (dy / rawDist) : 1;
      const dist = Math.max(12, rawDist);

      const ballElev = sampleHeightFt(hole, ball.x, ball.y);
      const pinElev = sampleHeightFt(hole, pinX, pinY);

      if (mode === 'pin') {
        const behindPinDist = clamp(dist * 0.24, 22, 46);
        const camYdsX = pinX + ux * behindPinDist + 8;
        const camYdsY = pinY + uy * behindPinDist;
        const camH = Math.max(pinElev, ballElev) + clamp(dist * 0.26, 28, 74);
        const camV = toThreeSceneCoords(camYdsY, camH, camYdsX);
        const lookY = pinY - uy * Math.min(28, dist * 0.25);
        const lookX = pinX - ux * Math.min(28, dist * 0.25);
        const tgtV = toThreeSceneCoords(lookY, pinElev + 2.0, lookX);
        return { camPos: camV, targetPos: tgtV };
      }

      if (mode === 'chase') {
        if (rawDist < 30) {
          const chaseBehind = clamp(rawDist * 0.65 + 7.5, 8.5, 22);
          const sideMag = clamp(rawDist * 0.08 + 1.1, 1.1, 3.0);
          const sideX = uy * sideMag;
          const sideY = -ux * sideMag;
          const camYdsX = ball.x - ux * chaseBehind + sideX;
          const camYdsY = ball.y - uy * chaseBehind + sideY;
          const camH = Math.max(ballElev, pinElev) + clamp(rawDist * 0.25 + 4.8, 5.5, 16);
          const camV = toThreeSceneCoords(camYdsY, camH, camYdsX);
          const midX = ball.x * 0.35 + pinX * 0.65;
          const midY = ball.y * 0.35 + pinY * 0.65;
          const tgtV = toThreeSceneCoords(midY, pinElev + 1.0, midX);
          return { camPos: camV, targetPos: tgtV };
        }
        const chaseBehind = clamp(dist * 0.16, 16, 26);
        const sideX = uy * 4.2;
        const sideY = -ux * 4.2;
        const camYdsX = ball.x - ux * chaseBehind + sideX;
        const camYdsY = ball.y - uy * chaseBehind + sideY;
        const camH = Math.max(ballElev, pinElev) + clamp(dist * 0.16, 14, 40);
        const camV = toThreeSceneCoords(camYdsY, camH, camYdsX);
        const tgtV = toThreeSceneCoords(ball.y + uy * (dist * 0.58), (ballElev + pinElev) * 0.5 + 2.8, ball.x + ux * (dist * 0.58));
        return { camPos: camV, targetPos: tgtV };
      }

      if (mode === 'broadcast') {
        const aimYaw = (Number(lastGameState?.aimOffsetDeg) || 0) * 0.72 * DEG_TO_RAD;
        const ax = ux * Math.cos(aimYaw) + uy * Math.sin(aimYaw);
        const ay = uy * Math.cos(aimYaw) - ux * Math.sin(aimYaw);
        const backDist = clamp(dist * 0.13, 12, 26);
        const sideShift = clamp(dist * 0.04, 2.2, 7.5);
        const camYdsX = ball.x - ax * backDist + ay * sideShift;
        const camYdsY = ball.y - ay * backDist - ax * sideShift;
        const camH = ballElev + clamp(dist * 0.11, 10, 32);
        const camV = toThreeSceneCoords(camYdsY, camH, camYdsX);
        const lookFrac = dist > 200 ? 0.54 : 0.68;
        const tgtV = toThreeSceneCoords(
          ball.y + ay * (dist * lookFrac),
          ballElev * 0.35 + pinElev * 0.65 + 2.6,
          ball.x + ax * (dist * lookFrac)
        );
        return { camPos: camV, targetPos: tgtV };
      }

      // Default 'tee' mode: low behind ball looking toward aim target / pin
      const hasCanopy = Array.isArray(hole.landmarks) && hole.landmarks.some((l) => l && l.type === 'canopy_arch');
      const aimYaw = (Number(lastGameState?.aimOffsetDeg) || 0) * 0.72 * DEG_TO_RAD;
      const ax = ux * Math.cos(aimYaw) + uy * Math.sin(aimYaw);
      const ay = uy * Math.cos(aimYaw) - ux * Math.sin(aimYaw);

      if (hole.shapeChallenge && rawDist <= 55) {
        // Greenside ShotTracer framing for short-sided chips & bump-and-runs
        const shortBack = clamp(rawDist * 0.44, 8.0, 14.5);
        const sideShift = rawDist <= 26 ? 3.2 : 4.2;
        const camYdsX = ball.x - ax * shortBack + ay * sideShift;
        const camYdsY = ball.y - ay * shortBack - ax * sideShift;
        const camH = ballElev + clamp(rawDist * 0.28, 8.0, 14.0);
        const camV = toThreeSceneCoords(camYdsY, camH, camYdsX);
        const tgtV = toThreeSceneCoords(
          ball.y + ay * (rawDist * 0.58),
          ballElev * 0.4 + pinElev * 0.6 + 2.2,
          ball.x + ax * (rawDist * 0.58)
        );
        return { camPos: camV, targetPos: tgtV };
      }
      const backDist = hasCanopy ? 12.5 : clamp(dist * 0.14, 13, 30);
      const camYdsX = ball.x - ax * backDist;
      const camYdsY = ball.y - ay * backDist;
      const camH = hasCanopy ? (ballElev + 11.5) : (ballElev + clamp(dist * 0.14, 16, 48));
      const camV = toThreeSceneCoords(camYdsY, camH, camYdsX);
      const lookDist = Math.max(6, rawDist);
      const lookFrac = rawDist > 200 ? 0.52 : 0.65;
      const tgtV = toThreeSceneCoords(
        ball.y + ay * (lookDist * lookFrac),
        ballElev * 0.35 + pinElev * 0.65 + (hasCanopy ? 4.0 : 2.5),
        ball.x + ax * (lookDist * lookFrac)
      );
      return { camPos: camV, targetPos: tgtV };
    }

    function applyCameraFraming(mode = cameraMode, ballPosOverride = null) {
      const pose = computeCameraFraming(mode, ballPosOverride);
      if (pose) setCameraPose(pose.camPos, pose.targetPos);
    }

    function animateCameraOrbitTransition(destPose, opts = {}) {
      camTransRafId = cancelRaf(camTransRafId);
      camTransDest = destPose;
      if (!mounted || disposed || contextLost || !camera || !destPose) return;

      const destCam = destPose.camPos;
      const destTgt = destPose.targetPos;
      if (typeof requestAnimationFrame !== 'function' || prefersReducedMotion() || !camera.position) {
        setCameraPose(destCam, destTgt);
        renderFrame();
        return;
      }

      const startCam = {
        x: Number(camera.position.x) || 0,
        y: Number(camera.position.y) || 0,
        z: Number(camera.position.z) || 0,
      };
      const startTgt = (controls && controls.target)
        ? {
            x: Number(controls.target.x) || 0,
            y: Number(controls.target.y) || 0,
            z: Number(controls.target.z) || 0,
          }
        : { ...destTgt };

      const sDx = startCam.x - startTgt.x;
      const sDz = startCam.z - startTgt.z;
      const dDx = destCam.x - destTgt.x;
      const dDz = destCam.z - destTgt.z;

      const r0 = Math.max(0.5, Math.hypot(sDx, sDz));
      const az0 = Math.atan2(sDx, sDz);
      const dy0 = startCam.y - startTgt.y;
      const r1 = Math.max(0.5, Math.hypot(dDx, dDz));
      const az1 = Math.atan2(dDx, dDz);
      const dy1 = destCam.y - destTgt.y;
      const dAz = Math.atan2(Math.sin(az1 - az0), Math.cos(az1 - az0));
      const posDelta = Math.hypot(destCam.x - startCam.x, destCam.y - startCam.y, destCam.z - startCam.z);

      if (posDelta < 0.7 && Math.abs(dAz) < 0.05) {
        setCameraPose(destCam, destTgt);
        renderFrame();
        return;
      }

      const holdMs = opts.holdMs != null ? Math.max(0, Number(opts.holdMs)) : 520;
      const autoTurnMs = Math.round(clamp(580 + (Math.abs(dAz) / Math.PI) * 620, 580, 1200));
      const turnMs = opts.turnMs != null ? Math.max(200, Number(opts.turnMs)) : autoTurnMs;
      const startTs = (typeof performance !== 'undefined' && typeof performance.now === 'function')
        ? performance.now()
        : Date.now();

      const stepTrans = (now) => {
        if (!mounted || disposed || contextLost || flightAnimActive) {
          camTransRafId = null;
          return;
        }
        const elapsed = (now || Date.now()) - startTs;
        if (elapsed < holdMs) {
          camTransRafId = requestAnimationFrame(stepTrans);
          return;
        }
        const p = clamp((elapsed - holdMs) / turnMs, 0, 1);
        const e = p < 0.5 ? (4 * p * p * p) : (1 - Math.pow(-2 * p + 2, 3) / 2);

        const tx = startTgt.x + (destTgt.x - startTgt.x) * e;
        const ty = startTgt.y + (destTgt.y - startTgt.y) * e;
        const tz = startTgt.z + (destTgt.z - startTgt.z) * e;
        const r = r0 + (r1 - r0) * e;
        const az = az0 + dAz * e;
        const arcLift = Math.abs(dAz) > 0.55
          ? Math.sin(Math.PI * e) * clamp(Math.abs(dAz) * 1.35, 0, 3.0)
          : 0;
        const dy = dy0 + (dy1 - dy0) * e + arcLift;

        setCameraPose(
          { x: tx + Math.sin(az) * r, y: ty + dy, z: tz + Math.cos(az) * r },
          { x: tx, y: ty, z: tz }
        );
        renderFrame();

        if (p < 1) {
          camTransRafId = requestAnimationFrame(stepTrans);
        } else {
          camTransRafId = null;
          setCameraPose(destCam, destTgt);
          renderFrame();
        }
      };

      camTransRafId = requestAnimationFrame(stepTrans);
    }

    function computeTerrainBounds(hole) {
      let maxAbsX = 72;
      let minY = -28;
      let maxDownY = (hole.yds || 137) + 46;
      const expandEllipse = (el) => {
        if (!el) return;
        maxAbsX = Math.max(maxAbsX, Math.abs(el.cx || 0) + (el.rx || 0) + 26);
        maxDownY = Math.max(maxDownY, (el.cy || 0) + (el.ry || 0) + 32);
      };
      expandEllipse(hole.green);
      for (const fw of hole.fairways || []) expandEllipse(fw);
      for (const b of hole.bunkers || []) expandEllipse(b);
      for (const wz of getWaterBoxes(hole)) {
        if (Number.isFinite(Number(wz.xMin))) maxAbsX = Math.max(maxAbsX, Math.abs(Number(wz.xMin)) + 20);
        if (Number.isFinite(Number(wz.xMax))) maxAbsX = Math.max(maxAbsX, Math.abs(Number(wz.xMax)) + 20);
        if (Number.isFinite(Number(wz.yMax))) maxDownY = Math.max(maxDownY, Number(wz.yMax) + 24);
      }
      for (const t of hole.trees || []) {
        maxAbsX = Math.max(maxAbsX, Math.abs(t.x || 0) + (t.r || 3) + 20);
        maxDownY = Math.max(maxDownY, (t.y || 0) + (t.r || 3) + 22);
      }
      for (const lm of hole.landmarks || []) {
        if (!lm) continue;
        const padX = Math.max(Number(lm.r) || 0, (Number(lm.w) || 0) * 0.6) + 18;
        const padY = Math.max(Number(lm.r) || 0, (Number(lm.d) || 0) * 0.6) + 18;
        if (lm.x != null && Number.isFinite(Number(lm.x))) {
          maxAbsX = Math.max(maxAbsX, Math.abs(Number(lm.x)) + padX);
        }
        if (lm.y != null && Number.isFinite(Number(lm.y))) {
          maxDownY = Math.max(maxDownY, Number(lm.y) + padY);
          minY = Math.min(minY, Number(lm.y) - padY);
        }
        if (lm.x1 != null && Number.isFinite(Number(lm.x1))) {
          maxAbsX = Math.max(maxAbsX, Math.abs(Number(lm.x1)) + 14);
        }
        if (lm.x2 != null && Number.isFinite(Number(lm.x2))) {
          maxAbsX = Math.max(maxAbsX, Math.abs(Number(lm.x2)) + 14);
        }
        if (lm.y1 != null && Number.isFinite(Number(lm.y1))) {
          maxDownY = Math.max(maxDownY, Number(lm.y1) + 14);
          minY = Math.min(minY, Number(lm.y1) - 14);
        }
        if (lm.y2 != null && Number.isFinite(Number(lm.y2))) {
          maxDownY = Math.max(maxDownY, Number(lm.y2) + 14);
          minY = Math.min(minY, Number(lm.y2) - 14);
        }
      }
      maxAbsX = Math.min(185, Math.ceil(maxAbsX));
      minY = Math.max(-95, Math.floor(minY));
      maxDownY = Math.min((hole.yds || 350) + 160, Math.ceil(maxDownY));
      return { minX: -maxAbsX, maxX: maxAbsX, minY, maxY: maxDownY };
    }

    function findNativeZone(hole, xYds, yYds) {
      const zones = Array.isArray(hole?.nativeZones) ? hole.nativeZones : [];
      let matched = null;
      for (const nz of zones) {
        if (!nz) continue;
        if (nz.xMin != null && xYds < Number(nz.xMin)) continue;
        if (nz.xMax != null && xYds > Number(nz.xMax)) continue;
        if (nz.yMin != null && yYds < Number(nz.yMin)) continue;
        if (nz.yMax != null && yYds > Number(nz.yMax)) continue;
        if (nz.kind === 'riparian_creek') return nz;
        if (!matched) matched = nz;
      }
      return matched;
    }

    function buildTerrainMesh(THREE, hole, bounds) {
      const spanX = bounds.maxX - bounds.minX;
      const spanY = bounds.maxY - bounds.minY;
      const midY = (bounds.minY + bounds.maxY) * 0.5;
      const segX = clamp(Math.round(spanX / 2.2), 88, 128);
      const segY = clamp(Math.round(spanY / 2.8), 72, 220);
      const isSonoma = hole.theme === 'sonoma_oak';

      const geo = new THREE.PlaneGeometry(spanX, spanY, segX, segY);
      if (typeof geo.rotateX === 'function') {
        geo.rotateX(-Math.PI / 2);
      }

      const posAttr = geo.attributes && geo.attributes.position;
      const count = posAttr ? posAttr.count : 0;
      const colors = new Float32Array(count * 3);
      const col = typeof THREE.Color === 'function' ? new THREE.Color() : { r: 0.2, g: 0.5, b: 0.3, setHex() {} };
      const bunkers = Array.isArray(hole.bunkers) ? hole.bunkers : [];
      const hasNativeZones = Array.isArray(hole.nativeZones) && hole.nativeZones.length > 0;

      for (let i = 0; i < count; i += 1) {
        const xYds = posAttr.getX(i);
        const py = -posAttr.getZ(i);
        const yYds = midY + py;
        const hFt = sampleHeightFt(hole, xYds, yYds);
        const tv = toThreeSceneCoords(yYds, hFt, xYds);
        posAttr.setXYZ(i, tv.x, tv.y, tv.z);

        const lie = classifyLie(hole, xYds, yYds);
        const rGreen = ellipseRadiusRatio(xYds, yYds, hole.green);
        if (lie === 'green') {
          const band = Math.floor((yYds + 200) / 3.5) % 2 === 0;
          col.setHex(isSonoma ? (band ? 0x39c972 : 0x2fb664) : (band ? 0x36c26e : 0x2db061));
        } else if (lie === 'bunker') {
          let maxBr = 0;
          for (const b of bunkers) {
            const rb = ellipseRadiusRatio(xYds, yYds, b);
            if (rb <= 1.02 && rb > maxBr) maxBr = rb;
          }
          col.setHex(isSonoma
            ? (maxBr > 0.78 ? 0xc6ae78 : 0xe6d3a0)
            : (maxBr > 0.78 ? 0xcbb47f : 0xe9d7a7));
        } else if (lie === 'water') {
          col.setHex(isSonoma ? 0x11495c : 0x0e445e);
        } else if (rGreen < 1.15) {
          col.setHex(isSonoma ? 0x269252 : 0x22894d);
        } else if (lie === 'fairway') {
          const stripe = Math.floor((yYds + 200) / 7.5) % 2 === 0;
          col.setHex(isSonoma ? (stripe ? 0x2f9856 : 0x27854a) : (stripe ? 0x2b8f51 : 0x247d46));
        } else {
          const nz = hasNativeZones ? findNativeZone(hole, xYds, yYds) : null;
          if (nz) {
            const wave = Math.sin(xYds * 0.24 + yYds * 0.16);
            if (nz.kind === 'riparian_creek') {
              col.setHex(wave > 0.15 ? 0x2d4627 : 0x233820);
            } else if (nz.kind === 'oak_brush') {
              col.setHex(wave > 0.0 ? 0x4b5f31 : 0x3c4f28);
            } else {
              col.setHex(wave > 0.1 ? 0x72743c : 0x5d6734);
            }
          } else if (isSonoma) {
            const absX = Math.abs(xYds);
            if (absX > 46 && hFt > 8) col.setHex(0x7c7a45);
            else if (hFt > 7.5 || absX > 34) col.setHex(0x5b6e3a);
            else col.setHex(0x3b5c32);
          } else {
            col.setHex(hFt > 7 ? 0x206139 : 0x1a502f);
          }
        }
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }

      if (posAttr) posAttr.needsUpdate = true;
      if (typeof geo.setAttribute === 'function' && THREE.Float32BufferAttribute) {
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      }
      geo.computeVertexNormals?.();
      geo.computeBoundingSphere?.();

      const Effects = getEffects();
      const turfTex = Effects ? Effects.createTurfDetailTextures(THREE) : null;
      const matOpts = {
        vertexColors: true,
        roughness: 0.84,
        metalness: 0.03,
      };
      if (turfTex && turfTex.bumpMap) {
        matOpts.bumpMap = turfTex.bumpMap;
        matOpts.bumpScale = 0.14;
      }
      if (turfTex && turfTex.roughnessMap) {
        matOpts.roughnessMap = turfTex.roughnessMap;
      }
      const mat = new THREE.MeshStandardMaterial(matOpts);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      return mesh;
    }

    function parseHexColor(val, fallback) {
      if (typeof val === 'number' && Number.isFinite(val)) return val;
      if (typeof val === 'string') {
        const s = val.trim().replace(/^#/, '');
        if (/^[0-9a-f]{6}$/i.test(s)) return parseInt(s, 16);
        if (/^[0-9a-f]{3}$/i.test(s)) {
          return parseInt(s[0] + s[0] + s[1] + s[1] + s[2] + s[2], 16);
        }
      }
      return fallback;
    }

    function buildSonomaFoothills(THREE, hole) {
      if (hole.theme !== 'sonoma_oak' || !THREE.CylinderGeometry || !THREE.Group) return null;
      const grp = new THREE.Group();
      grp.name = 'sonoma_foothills';

      const midY = hole.yds ? hole.yds * 0.5 : 180;
      const centerV = toThreeSceneCoords(midY, currentWaterSurfaceFt - 1.5, 0);
      const layers = [
        { radiusTop: 760, radiusBot: 790, segs: 96, baseH: 42, amp1: 26, amp2: 17, amp3: 10, phase: 0.4, botHex: 0x394b34, topHex: 0x4c646d },
        { radiusTop: 650, radiusBot: 685, segs: 72, baseH: 22, amp1: 14, amp2: 9, amp3: 6, phase: 2.1, botHex: 0x32452b, topHex: 0x44593c },
      ];

      for (const lyr of layers) {
        const geo = new THREE.CylinderGeometry(lyr.radiusTop, lyr.radiusBot, 1, lyr.segs, 1, true);
        const posAttr = geo.attributes && geo.attributes.position;
        const count = posAttr ? posAttr.count : 0;
        const colors = new Float32Array(count * 3);
        const cBot = typeof THREE.Color === 'function' ? new THREE.Color(lyr.botHex) : { r: 0.22, g: 0.29, b: 0.20 };
        const cTop = typeof THREE.Color === 'function' ? new THREE.Color(lyr.topHex) : { r: 0.30, g: 0.39, b: 0.43 };

        for (let i = 0; i < count; i += 1) {
          const vx = posAttr.getX(i);
          const vy = posAttr.getY(i);
          const vz = posAttr.getZ(i);
          const theta = Math.atan2(vz, vx);
          if (vy > 0) {
            const ridgeH = Math.max(
              10,
              lyr.baseH
                + lyr.amp1 * Math.sin(2 * theta + lyr.phase)
                + lyr.amp2 * Math.cos(5 * theta - lyr.phase * 1.3)
                + lyr.amp3 * Math.sin(9 * theta + lyr.phase * 2.1)
                + 4.5 * Math.cos(14 * theta + lyr.phase)
            );
            posAttr.setY(i, ridgeH);
            colors[i * 3] = cTop.r;
            colors[i * 3 + 1] = cTop.g;
            colors[i * 3 + 2] = cTop.b;
          } else {
            posAttr.setY(i, -16);
            colors[i * 3] = cBot.r;
            colors[i * 3 + 1] = cBot.g;
            colors[i * 3 + 2] = cBot.b;
          }
        }
        if (posAttr) posAttr.needsUpdate = true;
        if (typeof geo.setAttribute === 'function' && THREE.Float32BufferAttribute) {
          geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        }
        geo.computeBoundingSphere?.();

        const mat = new THREE.MeshBasicMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
          fog: false,
        });
        const ring = new THREE.Mesh(geo, mat);
        ring.position?.set(centerV.x, centerV.y, centerV.z);
        grp.add(ring);
      }

      return grp;
    }

    function buildHorizonSkirt(THREE, hole) {
      if (!THREE.CircleGeometry) return null;
      const geo = new THREE.CircleGeometry(1050, 48);
      geo.rotateX?.(-Math.PI / 2);
      const isSonoma = hole.theme === 'sonoma_oak';
      const isCoastal = !isSonoma && (hole.waterType === 'island'
        || hole.waterType === 'coastal_left'
        || hole.waterType === 'cape_left'
        || hole.waterType === 'front_right_water'
        || hole.waterType === 'front_carry');
      const mat = new THREE.MeshStandardMaterial({
        color: isCoastal ? 0x114f6e : (isSonoma ? 0x3b4d2b : 0x143e26),
        emissive: isCoastal ? 0x072638 : (isSonoma ? 0x1a2412 : 0x091d12),
        roughness: isCoastal ? 0.28 : 0.93,
        metalness: isCoastal ? 0.18 : 0.0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const tv = toThreeSceneCoords(hole.yds ? hole.yds * 0.5 : 100, currentWaterSurfaceFt - 0.35, 0);
      mesh.position?.set(tv.x, tv.y, tv.z);
      return mesh;
    }

    function createWaterBumpTexture(THREE) {
      if (typeof document === 'undefined' || !document || typeof document.createElement !== 'function' || !THREE.CanvasTexture) {
        return null;
      }
      try {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext?.('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, 128, 128);
        for (let y = 0; y < 128; y += 8) {
          for (let x = 0; x < 128; x += 16) {
            const v = Math.round(128 + 38 * Math.sin(x * 0.24 + y * 0.14) * Math.cos(y * 0.18));
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(x, y, 14, 5);
          }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.flipY = false;
        if (THREE.RepeatWrapping) {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
        }
        tex.repeat?.set?.(18, 18);
        return tex;
      } catch (_) {
        return null;
      }
    }

    function buildWaterMeshes(THREE, hole, bounds) {
      const prof = hole.terrainProfile || {};
      const waterLevelFt = Number.isFinite(Number(prof.waterLevelFt)) ? Number(prof.waterLevelFt) : -2.2;
      const teeElev = Number.isFinite(Number(prof.teeElevFt)) ? Number(prof.teeElevFt) : 4.0;
      const greenElev = Number.isFinite(Number(prof.greenElevFt)) ? Number(prof.greenElevFt) : 4.0;
      currentWaterSurfaceFt = Math.min(teeElev - 0.8, greenElev - 0.8, waterLevelFt + 1.3);

      const isIsland = hole.waterType === 'island';
      const boxes = getWaterBoxes(hole);
      if (!isIsland && !boxes.length) {
        return [];
      }

      const validRects = [];
      if (!isIsland) {
        for (const wz of boxes) {
          const x0 = wz.xMin !== undefined && wz.xMin !== null ? Math.max(bounds.minX, wz.xMin - 2) : (bounds.minX - 180);
          const x1 = wz.xMax !== undefined && wz.xMax !== null ? Math.min(bounds.maxX, wz.xMax + 2) : (bounds.maxX + 180);
          const y0 = wz.yMin !== undefined && wz.yMin !== null ? Math.max(bounds.minY, wz.yMin - 2) : (bounds.minY - 80);
          const y1 = wz.yMax !== undefined && wz.yMax !== null ? Math.min(bounds.maxY, wz.yMax + 2) : (bounds.maxY + 260);
          if (x1 > x0 && y1 > y0) {
            validRects.push({ x0, x1, y0, y1 });
          }
        }
        if (!validRects.length) {
          return [];
        }
      }

      const isSonoma = hole.theme === 'sonoma_oak';
      const bumpMap = createWaterBumpTexture(THREE);
      const Effects = getEffects();
      let mat = null;
      if (Effects && typeof Effects.createAnimatedWaterMaterial === 'function') {
        mat = Effects.createAnimatedWaterMaterial(THREE, activeAtmosphere, isSonoma, bumpMap);
        waterMats.push(mat);
      } else {
        const matOpts = {
          color: isSonoma ? 0x1b7f96 : 0x1688aa,
          emissive: isSonoma ? 0x0a3444 : 0x093b52,
          roughness: 0.14,
          metalness: 0.30,
          transparent: true,
          opacity: 0.84,
          side: THREE.DoubleSide,
        };
        if (bumpMap) {
          matOpts.bumpMap = bumpMap;
          matOpts.bumpScale = 0.09;
        }
        mat = new THREE.MeshStandardMaterial(matOpts);
      }

      const meshes = [];
      if (isIsland) {
        const w = (bounds.maxX - bounds.minX) + 520;
        const d = (bounds.maxY - bounds.minY) + 520;
        const geo = new THREE.PlaneGeometry(w, d, 1, 1);
        geo.rotateX?.(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, mat);
        const tv = toThreeSceneCoords((bounds.minY + bounds.maxY) * 0.5, currentWaterSurfaceFt, 0);
        mesh.position?.set(tv.x, tv.y, tv.z);
        meshes.push(mesh);
        return meshes;
      }

      for (const rect of validRects) {
        const geo = new THREE.PlaneGeometry(rect.x1 - rect.x0, rect.y1 - rect.y0, 1, 1);
        geo.rotateX?.(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, mat);
        const tv = toThreeSceneCoords((rect.y0 + rect.y1) * 0.5, currentWaterSurfaceFt, (rect.x0 + rect.x1) * 0.5);
        mesh.position?.set(tv.x, tv.y, tv.z);
        meshes.push(mesh);
      }
      return meshes;
    }

    function buildSkyGroup(THREE) {
      const Effects = getEffects();
      if (Effects && typeof Effects.createSkyDome === 'function') {
        skyDomeObj = Effects.createSkyDome(THREE, activeAtmosphere);
        return skyDomeObj.group;
      }
      const grp = new THREE.Group();
      if (!THREE.SphereGeometry || !THREE.BufferGeometry) return grp;

      const geo = new THREE.SphereGeometry(920, 28, 18);
      const posAttr = geo.attributes && geo.attributes.position;
      const count = posAttr ? posAttr.count : 0;
      const colors = new Float32Array(count * 3);
      const cZen = typeof THREE.Color === 'function' ? new THREE.Color(0x0d2140) : { r: 0.05, g: 0.13, b: 0.25 };
      const cMid = typeof THREE.Color === 'function' ? new THREE.Color(0x1e4c78) : { r: 0.12, g: 0.30, b: 0.47 };
      const cHor = typeof THREE.Color === 'function' ? new THREE.Color(0x3e7396) : { r: 0.24, g: 0.45, b: 0.59 };
      const cSun = typeof THREE.Color === 'function' ? new THREE.Color(0xd8a878) : { r: 0.85, g: 0.66, b: 0.47 };

      const sunDirX = 0.62;
      const sunDirY = 0.44;
      const sunDirZ = 0.65;
      for (let i = 0; i < count; i += 1) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const vz = posAttr.getZ(i);
        const len = Math.max(1e-4, Math.hypot(vx, vy, vz));
        const ny = vy / len;
        const elevU = clamp(ny, 0, 1);
        let r; let g; let b;
        if (elevU < 0.26) {
          const u = elevU / 0.26;
          r = cHor.r + (cMid.r - cHor.r) * u;
          g = cHor.g + (cMid.g - cHor.g) * u;
          b = cHor.b + (cMid.b - cHor.b) * u;
        } else {
          const u = (elevU - 0.26) / 0.74;
          r = cMid.r + (cZen.r - cMid.r) * u;
          g = cMid.g + (cZen.g - cMid.g) * u;
          b = cMid.b + (cZen.b - cMid.b) * u;
        }
        const dotSun = Math.max(0, (vx / len) * sunDirX + ny * sunDirY + (vz / len) * sunDirZ);
        const glow = Math.pow(dotSun, 5) * (1 - elevU * 0.5) * 0.48;
        r = Math.min(1, r + (cSun.r - r) * glow);
        g = Math.min(1, g + (cSun.g - g) * glow);
        b = Math.min(1, b + (cSun.b - b) * glow);
        colors[i * 3] = r;
        colors[i * 3 + 1] = g;
        colors[i * 3 + 2] = b;
      }
      if (typeof geo.setAttribute === 'function' && THREE.Float32BufferAttribute) {
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      }
      const mat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.BackSide || 1,
        fog: false,
        depthWrite: false,
      });
      grp.add(new THREE.Mesh(geo, mat));

      if (THREE.CircleGeometry) {
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xfde6b8,
          transparent: true,
          opacity: 0.22,
          fog: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const halo = new THREE.Mesh(new THREE.CircleGeometry(78, 24), haloMat);
        halo.position?.set(520, 360, 480);
        halo.lookAt?.(0, 0, 0);
        grp.add(halo);

        const coreMat = new THREE.MeshBasicMaterial({
          color: 0xfff5d6,
          transparent: true,
          opacity: 0.75,
          fog: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const core = new THREE.Mesh(new THREE.CircleGeometry(28, 24), coreMat);
        core.position?.set(530, 365, 490);
        core.lookAt?.(0, 0, 0);
        grp.add(core);
      }
      return grp;
    }

    function buildGreenAndPin(THREE, hole) {
      const grp = new THREE.Group();
      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      const pinElevFt = sampleHeightFt(hole, pinX, pinY);
      const pinV = toThreeSceneCoords(pinY, pinElevFt, pinX);

      // Subtle green fringe collar ring (anchored on green ellipse surface, not shifted cup)
      if (THREE.TorusGeometry && hole.green) {
        const surfX = hole.green.surfaceCx ?? pinX;
        const surfY = hole.green.surfaceCy ?? pinY;
        const surfElevFt = sampleHeightFt(hole, surfX, surfY);
        const surfV = toThreeSceneCoords(surfY, surfElevFt, surfX);
        const collarGeo = new THREE.TorusGeometry(1, 0.018, 8, 56);
        collarGeo.rotateX?.(Math.PI / 2);
        const collarMat = new THREE.MeshBasicMaterial({ color: 0x1b6e3f, transparent: true, opacity: 0.28 });
        const collarMesh = new THREE.Mesh(collarGeo, collarMat);
        collarMesh.position?.set(surfV.x, surfV.y + 0.04, surfV.z);
        collarMesh.scale?.set(hole.green.rx || 14, 1, hole.green.ry || 14);
        grp.add(collarMesh);
      }

      // Cup disc & crisp white hole liner
      const cupGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16);
      const cupMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      const cupMesh = new THREE.Mesh(cupGeo, cupMat);
      cupMesh.position?.set(pinV.x, pinV.y + 0.03, pinV.z);
      grp.add(cupMesh);
      if (THREE.RingGeometry) {
        const linerGeo = new THREE.RingGeometry(0.16, 0.24, 18);
        linerGeo.rotateX?.(-Math.PI / 2);
        const linerMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
        const linerMesh = new THREE.Mesh(linerGeo, linerMat);
        linerMesh.position?.set(pinV.x, pinV.y + 0.058, pinV.z);
        grp.add(linerMesh);
      }

      // Pin flagstick (taller for long tee sightlines)
      const stickGeo = new THREE.CylinderGeometry(0.055, 0.07, 3.35, 10);
      const stickMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
      const stickMesh = new THREE.Mesh(stickGeo, stickMat);
      stickMesh.position?.set(pinV.x, pinV.y + 1.67, pinV.z);
      stickMesh.castShadow = true;
      grp.add(stickMesh);

      // Wind-oriented animated cloth pennant
      const windDeg = Number.isFinite(Number(hole.windDirDeg))
        ? Number(hole.windDirDeg)
        : Math.atan2(hole.windVecX || 0, hole.windVecY || 0) * RAD_TO_DEG;
      const windRad = windDeg * DEG_TO_RAD;

      const pennantPivot = new THREE.Group();
      pennantPivot.position?.set(pinV.x, pinV.y + 3.02, pinV.z);
      if (pennantPivot.rotation) {
        pennantPivot.rotation.y = Math.PI / 2 - windRad;
      }
      if (THREE.PlaneGeometry) {
        const flagGeo = new THREE.PlaneGeometry(1.42, 0.74, 8, 3);
        const fPos = flagGeo.attributes && flagGeo.attributes.position;
        if (fPos) {
          const baseZ = new Float32Array(fPos.count);
          const baseY = new Float32Array(fPos.count);
          const baseX = new Float32Array(fPos.count);
          for (let i = 0; i < fPos.count; i += 1) {
            const lx = fPos.getX(i) + 0.71;
            const ly = fPos.getY(i);
            const taper = 1.0 - (lx / 1.42) * 0.34;
            const ty = ly * taper;
            fPos.setXYZ(i, lx, ty, 0);
            baseX[i] = lx;
            baseY[i] = ty;
            baseZ[i] = 0;
          }
          fPos.needsUpdate = true;
          flagClothObj = { geo: flagGeo, baseX, baseY, baseZ, windMph: Math.max(2, Number(hole.windMph) || 6) };
        }
        const flagMat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0x7f1d1d,
          roughness: 0.42,
          side: THREE.DoubleSide,
        });
        const flagMesh = new THREE.Mesh(flagGeo, flagMat);
        flagMesh.castShadow = true;
        pennantPivot.add(flagMesh);
      } else {
        const flagGeo = THREE.ConeGeometry
          ? new THREE.ConeGeometry(0.36, 1.35, 4)
          : new THREE.CylinderGeometry(0, 0.36, 1.35, 4);
        flagGeo.rotateZ?.(-Math.PI / 2);
        const flagMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x6b0f22, roughness: 0.35 });
        const flagMesh = new THREE.Mesh(flagGeo, flagMat);
        flagMesh.position?.set(0.66, 0, 0);
        pennantPivot.add(flagMesh);
      }
      grp.add(pennantPivot);

      // Fairway yardage stakes (100y / 150y / 200y) on longer holes
      const holeYds = Number(hole.yds) || 0;
      if (holeYds >= 280) {
        const markers = [
          { dist: 100, color: 0xef4444 },
          { dist: 150, color: 0xf8fafc },
          { dist: 200, color: 0xfacc15 },
        ];
        const sideSign = (hole.waterType === 'cape_left' || hole.waterType === 'coastal_left' || hole.waterType === 'left_water') ? 1 : -1;
        const fairways = Array.isArray(hole.fairways) ? hole.fairways : [];
        for (const mk of markers) {
          const wy = pinY - mk.dist;
          if (wy <= 25 || wy >= holeYds - 25) continue;
          let fwCenter = 0;
          let fwHalfW = 16;
          for (const fw of fairways) {
            if (Math.abs(wy - (fw.cy || 0)) <= (fw.ry || 0)) {
              fwCenter = Number(fw.cx) || 0;
              fwHalfW = clamp((Number(fw.rx) || 16) + 1.5, 14, 22);
              break;
            }
          }
          let wx = fwCenter + sideSign * fwHalfW;
          if (classifyLie(hole, wx, wy) === 'water') {
            wx = fwCenter - sideSign * fwHalfW;
          }
          if (classifyLie(hole, wx, wy) === 'water') continue;
          const stakeFt = sampleHeightFt(hole, wx, wy);
          const sv = toThreeSceneCoords(wy, stakeFt, wx);
          const stakeGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.95, 8);
          const stakeMat = new THREE.MeshStandardMaterial({ color: mk.color, roughness: 0.4 });
          const stake = new THREE.Mesh(stakeGeo, stakeMat);
          stake.position?.set(sv.x, sv.y + 0.47, sv.z);
          stake.castShadow = true;
          grp.add(stake);
        }
      }

      return grp;
    }

    function rebuildGimmeTorus(gimmeFt) {
      const THREE = getTHREE();
      if (!THREE || !dynamicGroup || !currentHole) return;
      const safeFt = Math.max(0, Number(gimmeFt) || 0);
      if (currentGimmeFt === safeFt && gimmeMesh) return;
      currentGimmeFt = safeFt;

      if (gimmeMesh) {
        removeAndDisposeNode(dynamicGroup, gimmeMesh);
        gimmeMesh = null;
      }
      if (safeFt <= 0 || !THREE.TorusGeometry) return;

      const pinX = currentHole.green?.cx ?? 0;
      const pinY = currentHole.green?.cy ?? currentHole.yds ?? 137;
      const pinElevFt = sampleHeightFt(currentHole, pinX, pinY);
      const pinV = toThreeSceneCoords(pinY, pinElevFt, pinX);

      const radius = safeFt / 3.0;
      const geo = new THREE.TorusGeometry(radius, 0.055, 8, 48);
      geo.rotateX?.(Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.78,
      });
      gimmeMesh = new THREE.Mesh(geo, mat);
      gimmeMesh.position?.set(pinV.x, pinV.y + 0.07, pinV.z);
      dynamicGroup.add(gimmeMesh);
    }

    function buildTreeInstancedMeshes(THREE, hole) {
      const trees = Array.isArray(hole.trees) ? hole.trees : [];
      if (!trees.length || !THREE.InstancedMesh || !THREE.Matrix4) return [];

      const isSonoma = hole.theme === 'sonoma_oak';
      const oakTrees = [];
      const pineTrees = [];
      for (const t of trees) {
        if (!t) continue;
        if (t.species === 'valley_oak' || (!t.species && isSonoma)) {
          oakTrees.push(t);
        } else {
          pineTrees.push(t);
        }
      }

      const out = [];
      const supportsInstanceColor = typeof THREE.InstancedMesh.prototype?.setColorAt === 'function';
      const mat4 = new THREE.Matrix4();
      const pos = new THREE.Vector3();
      const quat = typeof THREE.Quaternion === 'function' ? new THREE.Quaternion() : null;
      const yAxis = typeof THREE.Vector3 === 'function' ? new THREE.Vector3(0, 1, 0) : null;
      const scl = new THREE.Vector3();
      const tierCol = typeof THREE.Color === 'function' ? new THREE.Color() : null;

      // 1. California Valley Oaks: sturdy flared trunk + 5 organic flattened/rounded foliage puffs
      if (oakTrees.length > 0) {
        const trunkGeo = new THREE.CylinderGeometry(0.30, 0.56, 1, 8);
        const trunkMat = THREE.MeshLambertMaterial
          ? new THREE.MeshLambertMaterial({ color: 0x4a3525 })
          : new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 });
        const canopyGeo = THREE.IcosahedronGeometry
          ? new THREE.IcosahedronGeometry(1, 1)
          : new THREE.SphereGeometry(1, 8, 6);
        const canopyMat = THREE.MeshLambertMaterial
          ? new THREE.MeshLambertMaterial({ color: supportsInstanceColor ? 0xffffff : 0x3f6e33 })
          : new THREE.MeshStandardMaterial({ color: supportsInstanceColor ? 0xffffff : 0x3f6e33, roughness: 0.88 });

        const oakTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, oakTrees.length);
        const oakCanopies = new THREE.InstancedMesh(canopyGeo, canopyMat, oakTrees.length * 5);
        oakTrunks.name = 'valley_oak_trunks';
        oakCanopies.name = 'valley_oak_canopies';
        oakTrunks.castShadow = true;
        oakCanopies.castShadow = true;

        const shadeHexes = [0x2a5328, 0x325e2c, 0x3a6932];
        const midHexes = [0x417135, 0x4d7e3a, 0x3b6830];
        const sunHexes = [0x598940, 0x679547, 0x749f4f];

        for (let i = 0; i < oakTrees.length; i += 1) {
          const t = oakTrees[i];
          const x = Number(t.x) || 0;
          const y = Number(t.y) || 0;
          const r = Math.max(1.2, Number(t.r) || 3.0);
          const h = Math.max(4.5, Number(t.h) || 10.0);
          const trunkH = h * 0.34;
          const oakSpread = (t.hero ? 1.38 : 1.24) * (0.94 + ((i * 29) % 13) * 0.01);
          const baseFt = sampleHeightFt(hole, x, y);
          const baseV = toThreeSceneCoords(y, baseFt, x);
          const baseAng = ((i * 137.5) % 360) * DEG_TO_RAD;

          if (quat && yAxis && typeof quat.setFromAxisAngle === 'function') {
            quat.setFromAxisAngle(yAxis, baseAng);
          }
          pos.set(baseV.x, baseV.y + trunkH * 0.5, baseV.z);
          scl.set(r * 0.36, trunkH, r * 0.36);
          if (quat && typeof mat4.compose === 'function') {
            mat4.compose(pos, quat, scl);
          }
          oakTrunks.setMatrixAt(i, mat4);

          const puffs = [
            { ang: 0, radOff: 0.0, yFrac: 0.44, sx: 0.88, sy: 0.25, sz: 0.86, palette: midHexes },
            { ang: baseAng, radOff: 0.52, yFrac: 0.30, sx: 0.68, sy: 0.20, sz: 0.64, palette: shadeHexes },
            { ang: baseAng + 2.05, radOff: 0.54, yFrac: 0.28, sx: 0.66, sy: 0.19, sz: 0.68, palette: shadeHexes },
            { ang: baseAng + 4.15, radOff: 0.48, yFrac: 0.34, sx: 0.62, sy: 0.21, sz: 0.60, palette: midHexes },
            { ang: baseAng + 0.95, radOff: 0.22, yFrac: 0.54, sx: 0.58, sy: 0.18, sz: 0.56, palette: sunHexes },
          ];
          for (let k = 0; k < 5; k += 1) {
            const pf = puffs[k];
            const offR = r * pf.radOff * oakSpread;
            const px = baseV.x + Math.cos(pf.ang) * offR;
            const py = baseV.y + trunkH + h * pf.yFrac;
            const pz = baseV.z + Math.sin(pf.ang) * offR;
            if (quat && yAxis && typeof quat.setFromAxisAngle === 'function') {
              quat.setFromAxisAngle(yAxis, pf.ang + k * 0.7);
            }
            pos.set(px, py, pz);
            scl.set(r * pf.sx * oakSpread, h * pf.sy, r * pf.sz * oakSpread);
            if (quat && typeof mat4.compose === 'function') {
              mat4.compose(pos, quat, scl);
            }
            const idx = i * 5 + k;
            oakCanopies.setMatrixAt(idx, mat4);
            if (supportsInstanceColor && typeof oakCanopies.setColorAt === 'function' && tierCol) {
              tierCol.setHex(pf.palette[(i + k) % pf.palette.length]);
              oakCanopies.setColorAt(idx, tierCol);
            }
          }
        }

        if (oakTrunks.instanceMatrix) oakTrunks.instanceMatrix.needsUpdate = true;
        if (oakCanopies.instanceMatrix) oakCanopies.instanceMatrix.needsUpdate = true;
        if (oakCanopies.instanceColor) oakCanopies.instanceColor.needsUpdate = true;
        out.push(oakTrunks, oakCanopies);
      }

      // 2. Layered Conifers (ShotLab Links pines & explicit pine trees)
      if (pineTrees.length > 0) {
        const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 1, 7);
        const trunkMat = THREE.MeshLambertMaterial
          ? new THREE.MeshLambertMaterial({ color: 0x543822 })
          : new THREE.MeshStandardMaterial({ color: 0x543822, roughness: 0.9 });
        const canopyGeo = THREE.ConeGeometry
          ? new THREE.ConeGeometry(1, 1, 8)
          : new THREE.CylinderGeometry(0, 1, 1, 8);
        const canopyMat = THREE.MeshLambertMaterial
          ? new THREE.MeshLambertMaterial({ color: supportsInstanceColor ? 0xffffff : 0x1f6236 })
          : new THREE.MeshStandardMaterial({ color: supportsInstanceColor ? 0xffffff : 0x1f6236, roughness: 0.86 });

        const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineTrees.length);
        const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, pineTrees.length * 3);
        trunks.name = 'pine_trunks';
        canopies.name = 'pine_canopies';
        trunks.castShadow = true;
        canopies.castShadow = true;

        const tierHexes = [0x174b2b, 0x206639, 0x2c7d46];
        const tintHexes = [0x1b5732, 0x1e6037, 0x267241];
        if (quat && typeof quat.identity === 'function') quat.identity();

        for (let i = 0; i < pineTrees.length; i += 1) {
          const t = pineTrees[i];
          const x = Number(t.x) || 0;
          const y = Number(t.y) || 0;
          const r = Math.max(1.2, Number(t.r) || 2.8);
          const h = Math.max(4.0, Number(t.h) || 9.0);
          const trunkH = h * 0.28;
          const baseFt = sampleHeightFt(hole, x, y);
          const baseV = toThreeSceneCoords(y, baseFt, x);

          pos.set(baseV.x, baseV.y + trunkH * 0.5, baseV.z);
          scl.set(r * 0.30, trunkH, r * 0.30);
          if (quat && typeof mat4.compose === 'function') {
            mat4.compose(pos, quat, scl);
          }
          trunks.setMatrixAt(i, mat4);

          const jitter = 0.94 + ((i * 37) % 13) * 0.01;
          const tiers = [
            { hFrac: 0.44, rMult: 1.04 * jitter, centerFrac: 0.42 },
            { hFrac: 0.38, rMult: 0.78 * jitter, centerFrac: 0.66 },
            { hFrac: 0.34, rMult: 0.50 * jitter, centerFrac: 0.88 },
          ];
          for (let k = 0; k < 3; k += 1) {
            const td = tiers[k];
            const coneH = h * td.hFrac;
            pos.set(baseV.x, baseV.y + trunkH + h * td.centerFrac - coneH * 0.15, baseV.z);
            scl.set(r * td.rMult, coneH, r * td.rMult);
            if (quat && typeof mat4.compose === 'function') {
              mat4.compose(pos, quat, scl);
            }
            const idx = i * 3 + k;
            canopies.setMatrixAt(idx, mat4);
            if (supportsInstanceColor && typeof canopies.setColorAt === 'function' && tierCol) {
              tierCol.setHex(k === 1 && (i % 3 === 0) ? tintHexes[i % tintHexes.length] : tierHexes[k]);
              canopies.setColorAt(idx, tierCol);
            }
          }
        }

        if (trunks.instanceMatrix) trunks.instanceMatrix.needsUpdate = true;
        if (canopies.instanceMatrix) canopies.instanceMatrix.needsUpdate = true;
        if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
        out.push(trunks, canopies);
      }

      return out;
    }

    function buildLandmarks(THREE, hole) {
      const landmarks = Array.isArray(hole.landmarks) ? hole.landmarks : [];
      if (!landmarks.length || !THREE.Group) return null;

      const grp = new THREE.Group();
      grp.name = 'landmarks';

      for (const lm of landmarks) {
        if (!lm || !lm.type) continue;

        if (lm.type === 'silo' && THREE.CylinderGeometry) {
          const x = Number(lm.x) || 0;
          const y = Number(lm.y) || 0;
          const r = Math.max(1.5, Number(lm.r) || 4.0);
          const h = Math.max(6.0, Number(lm.h) || 18.0);
          const rotRad = (Number(lm.rotDeg) || 0) * DEG_TO_RAD;
          const baseFt = sampleHeightFt(hole, x, y);
          const baseV = toThreeSceneCoords(y, baseFt, x);

          const siloGrp = new THREE.Group();
          siloGrp.name = `landmark_silo_${lm.id || 'silo'}`;
          siloGrp.position?.set(baseV.x, baseV.y, baseV.z);
          if (siloGrp.rotation) siloGrp.rotation.y = rotRad;

          // Concrete foundation plinth with grounded slope skirt (-1.5 yd below base)
          const baseMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9, metalness: 0.05 });
          const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.07, r * 1.14, 2.0, 18), baseMat);
          baseMesh.position?.set(0, -0.5, 0);
          baseMesh.receiveShadow = true;
          siloGrp.add(baseMesh);

          // Main cylindrical galvanized/concrete silo body
          const bodyMat = new THREE.MeshStandardMaterial({
            color: parseHexColor(lm.color, 0xcbd5e1),
            roughness: 0.52,
            metalness: 0.28,
          });
          const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, h, 18), bodyMat);
          bodyMesh.position?.set(0, h * 0.5 + 0.35, 0);
          bodyMesh.castShadow = true;
          bodyMesh.receiveShadow = true;
          siloGrp.add(bodyMesh);

          // Metallic conical/domed roof cap
          const roofH = Math.max(2.0, r * 0.88);
          const roofMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.58 });
          const roofGeo = THREE.ConeGeometry
            ? new THREE.ConeGeometry(r * 1.07, roofH, 18)
            : new THREE.CylinderGeometry(0.15, r * 1.07, roofH, 18);
          const roofMesh = new THREE.Mesh(roofGeo, roofMat);
          roofMesh.position?.set(0, h + 0.35 + roofH * 0.5, 0);
          roofMesh.castShadow = true;
          siloGrp.add(roofMesh);

          // 3 darker horizontal steel reinforcement hoop rings
          const hoopMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.62 });
          const hoopGeo = new THREE.CylinderGeometry(r * 1.04, r * 1.04, Math.max(0.18, h * 0.024), 18);
          for (const hf of [0.26, 0.54, 0.82]) {
            const hoop = new THREE.Mesh(hoopGeo, hoopMat);
            hoop.position?.set(0, h * hf + 0.35, 0);
            siloGrp.add(hoop);
          }

          // Side unloading chute bar
          if (THREE.BoxGeometry) {
            const chuteW = Math.max(0.55, r * 0.32);
            const chuteH = h * 0.86;
            const chuteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.48, metalness: 0.42 });
            const chute = new THREE.Mesh(new THREE.BoxGeometry(chuteW, chuteH, chuteW), chuteMat);
            chute.position?.set(r * 1.03, chuteH * 0.5 + 0.4, 0);
            chute.castShadow = true;
            siloGrp.add(chute);
          }

          grp.add(siloGrp);
        } else if (lm.type === 'barn' && THREE.BoxGeometry) {
          const x = Number(lm.x) || 0;
          const y = Number(lm.y) || 0;
          const w = Math.max(4.0, Number(lm.w) || 12.0);
          const d = Math.max(4.0, Number(lm.d) || 16.0);
          const h = Math.max(4.0, Number(lm.h) || 8.5);
          const rotRad = (Number(lm.rotDeg) || 0) * DEG_TO_RAD;
          const baseFt = sampleHeightFt(hole, x, y);
          const baseV = toThreeSceneCoords(y, baseFt, x);

          const barnGrp = new THREE.Group();
          barnGrp.name = `landmark_barn_${lm.id || 'barn'}`;
          barnGrp.position?.set(baseV.x, baseV.y, baseV.z);
          if (barnGrp.rotation) barnGrp.rotation.y = rotRad;

          const wallH = h * 0.62;
          const roofH = h * 0.42;
          // Grounded stone foundation skirt for sloped terrain
          const barnPlinthMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92, metalness: 0.02 });
          const barnPlinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 1.8, d + 0.4), barnPlinthMat);
          barnPlinth.position?.set(0, -0.82, 0);
          barnPlinth.receiveShadow = true;
          barnGrp.add(barnPlinth);

          const wallMat = new THREE.MeshStandardMaterial({
            color: parseHexColor(lm.color, 0x8b3a2b),
            roughness: 0.86,
            metalness: 0.04,
          });
          const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
          walls.position?.set(0, wallH * 0.5, 0);
          walls.castShadow = true;
          walls.receiveShadow = true;
          barnGrp.add(walls);

          // Pitched gable roof prism
          const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.16 });
          if (THREE.Shape && THREE.ExtrudeGeometry) {
            const shape = new THREE.Shape();
            const halfW = w * 0.54;
            shape.moveTo(-halfW, 0);
            shape.lineTo(halfW, 0);
            shape.lineTo(0, roofH);
            shape.closePath();
            const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: d + 1.1, bevelEnabled: false });
            const roof = new THREE.Mesh(roofGeo, roofMat);
            roof.position?.set(0, wallH - 0.05, -(d + 1.1) * 0.5);
            roof.castShadow = true;
            roof.receiveShadow = true;
            barnGrp.add(roof);
          } else {
            const slopeLen = Math.hypot(w * 0.54, roofH);
            const slopeAng = Math.atan2(roofH, w * 0.54);
            const slopeGeo = new THREE.BoxGeometry(slopeLen, 0.28, d + 1.1);
            for (const side of [-1, 1]) {
              const panel = new THREE.Mesh(slopeGeo, roofMat);
              panel.position?.set(side * w * 0.27, wallH + roofH * 0.48, 0);
              if (panel.rotation) panel.rotation.z = -side * slopeAng;
              panel.castShadow = true;
              barnGrp.add(panel);
            }
          }

          // Contrasting white/cream trim & double barn doors
          const trimMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.8 });
          const doorMat = new THREE.MeshStandardMaterial({ color: 0x6f2d21, roughness: 0.85 });
          const doorW = w * 0.38;
          const doorH = wallH * 0.68;
          const door = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.22), doorMat);
          door.position?.set(0, doorH * 0.5, d * 0.5 + 0.08);
          barnGrp.add(door);

          const frameGeo = new THREE.BoxGeometry(doorW + 0.5, 0.28, 0.28);
          const topTrim = new THREE.Mesh(frameGeo, trimMat);
          topTrim.position?.set(0, doorH + 0.12, d * 0.5 + 0.12);
          barnGrp.add(topTrim);

          const cornerGeo = new THREE.BoxGeometry(0.32, wallH, 0.32);
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const post = new THREE.Mesh(cornerGeo, trimMat);
              post.position?.set(sx * (w * 0.5 - 0.05), wallH * 0.5, sz * (d * 0.5 - 0.05));
              barnGrp.add(post);
            }
          }

          grp.add(barnGrp);
        } else if (lm.type === 'clubhouse' && THREE.BoxGeometry) {
          const x = Number(lm.x) || 0;
          const y = Number(lm.y) || 0;
          const w = Math.max(8.0, Number(lm.w) || 24.0);
          const d = Math.max(6.0, Number(lm.d) || 16.0);
          const h = Math.max(4.5, Number(lm.h) || 8.5);
          const rotRad = (Number(lm.rotDeg) || 0) * DEG_TO_RAD;
          const baseFt = sampleHeightFt(hole, x, y);
          const baseV = toThreeSceneCoords(y, baseFt, x);

          const chGrp = new THREE.Group();
          chGrp.name = `landmark_clubhouse_${lm.id || 'clubhouse'}`;
          chGrp.position?.set(baseV.x, baseV.y, baseV.z);
          if (chGrp.rotation) chGrp.rotation.y = rotRad;

          const wallH = h * 0.62;
          const roofH = h * 0.42;

          // Grounded stucco/stone foundation skirt for sloped terrain
          const chPlinthMat = new THREE.MeshStandardMaterial({ color: 0x6b6258, roughness: 0.9, metalness: 0.02 });
          const chPlinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 1.8, d + 0.4), chPlinthMat);
          chPlinth.position?.set(0, -0.82, 0);
          chPlinth.receiveShadow = true;
          chGrp.add(chPlinth);

          // Wine-country stucco pavilion walls
          const stuccoMat = new THREE.MeshStandardMaterial({
            color: parseHexColor(lm.color, 0xe8dcc4),
            roughness: 0.82,
            metalness: 0.02,
          });
          const mainWing = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), stuccoMat);
          mainWing.position?.set(0, wallH * 0.5, 0);
          mainWing.castShadow = true;
          mainWing.receiveShadow = true;
          chGrp.add(mainWing);

          // Terracotta hipped roof
          const tileMat = new THREE.MeshStandardMaterial({ color: 0x9c4a32, roughness: 0.72, metalness: 0.08 });
          if (THREE.CylinderGeometry) {
            const hipGeo = new THREE.CylinderGeometry(0.42, 1.0, roofH, 4);
            hipGeo.rotateY?.(Math.PI / 4);
            const hipRoof = new THREE.Mesh(hipGeo, tileMat);
            hipRoof.position?.set(0, wallH + roofH * 0.48, 0);
            hipRoof.scale?.set(w * 0.78, 1, d * 0.78);
            hipRoof.castShadow = true;
            hipRoof.receiveShadow = true;
            chGrp.add(hipRoof);
          }

          // Warm lit panoramic windows
          const winMat = new THREE.MeshStandardMaterial({
            color: 0xfef3c7,
            emissive: 0xd97706,
            emissiveIntensity: 0.55,
            roughness: 0.22,
          });
          const winGeo = new THREE.BoxGeometry(w * 0.76, wallH * 0.36, 0.16);
          const frontWin = new THREE.Mesh(winGeo, winMat);
          frontWin.position?.set(0, wallH * 0.56, d * 0.5 + 0.06);
          chGrp.add(frontWin);
          const backWin = new THREE.Mesh(winGeo, winMat);
          backWin.position?.set(0, wallH * 0.56, -d * 0.5 - 0.06);
          chGrp.add(backWin);

          // Veranda overhang & timber posts (with grounded skirt underneath)
          const deckMat = new THREE.MeshStandardMaterial({ color: 0x78593c, roughness: 0.88 });
          const porchD = Math.min(4.2, d * 0.28);
          const deck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 1.6, porchD), deckMat);
          deck.position?.set(0, -0.45, d * 0.5 + porchD * 0.5);
          deck.receiveShadow = true;
          chGrp.add(deck);

          const eave = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.24, porchD + 0.4), tileMat);
          eave.position?.set(0, wallH * 0.86, d * 0.5 + porchD * 0.5);
          eave.castShadow = true;
          chGrp.add(eave);

          const postMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.88 });
          const postGeo = new THREE.BoxGeometry(0.32, wallH * 0.84, 0.32);
          const numPosts = 5;
          for (let p = 0; p < numPosts; p += 1) {
            const u = numPosts > 1 ? (p / (numPosts - 1) - 0.5) : 0;
            const post = new THREE.Mesh(postGeo, postMat);
            post.position?.set(u * w * 0.88, wallH * 0.42, d * 0.5 + porchD - 0.25);
            post.castShadow = true;
            chGrp.add(post);
          }

          grp.add(chGrp);
        } else if (lm.type === 'bridge' && THREE.BoxGeometry) {
          let cx = Number(lm.x) || 0;
          let cy = Number(lm.y) || 0;
          let length = Math.max(4.5, Number(lm.d) || 12.0);
          let rotRad = (Number(lm.rotDeg) || 0) * DEG_TO_RAD;
          if (Number.isFinite(Number(lm.x1)) && Number.isFinite(Number(lm.x2))
            && Number.isFinite(Number(lm.y1)) && Number.isFinite(Number(lm.y2))) {
            const x1 = Number(lm.x1);
            const y1 = Number(lm.y1);
            const x2 = Number(lm.x2);
            const y2 = Number(lm.y2);
            cx = (x1 + x2) * 0.5;
            cy = (y1 + y2) * 0.5;
            length = Math.max(4.5, Math.hypot(x2 - x1, y2 - y1));
            rotRad = Math.atan2(x2 - x1, -(y2 - y1));
          }
          const w = Math.max(2.2, Number(lm.w) || 3.4);
          const h = Math.max(1.0, Number(lm.h) || 1.6);
          const groundFt = sampleHeightFt(hole, cx, cy);
          const deckBaseFt = Math.max(groundFt, currentWaterSurfaceFt + 1.5);
          const baseV = toThreeSceneCoords(cy, deckBaseFt, cx);

          const brGrp = new THREE.Group();
          brGrp.name = `landmark_bridge_${lm.id || 'bridge'}`;
          brGrp.position?.set(baseV.x, baseV.y, baseV.z);
          if (brGrp.rotation) brGrp.rotation.y = rotRad;

          const deckMat = new THREE.MeshStandardMaterial({
            color: parseHexColor(lm.color, 0x8c6239),
            roughness: 0.88,
          });
          const railMat = new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.9 });
          const segs = 5;
          const segLen = length / segs;
          const archRise = Math.min(1.4, h * 0.45);
          const deckGeo = new THREE.BoxGeometry(w, 0.24, segLen * 1.04);

          for (let s = 0; s < segs; s += 1) {
            const u = (s + 0.5) / segs;
            const zOff = (u - 0.5) * length;
            const archY = Math.sin(u * Math.PI) * archRise;
            const slopeAng = Math.cos(u * Math.PI) * (archRise * Math.PI / length);
            const plank = new THREE.Mesh(deckGeo, deckMat);
            plank.position?.set(0, archY, zOff);
            if (plank.rotation) plank.rotation.x = -slopeAng;
            plank.castShadow = true;
            plank.receiveShadow = true;
            brGrp.add(plank);
          }

          // Left & right timber rail posts and rails
          const postCount = 5;
          const postH = Math.max(0.85, h * 0.68);
          const postGeo = new THREE.BoxGeometry(0.22, postH, 0.22);
          const railGeo = new THREE.BoxGeometry(0.16, 0.14, length * 0.98);
          for (const side of [-1, 1]) {
            const xEdge = side * (w * 0.5 - 0.14);
            for (let p = 0; p < postCount; p += 1) {
              const u = p / (postCount - 1);
              const zOff = (u - 0.5) * (length * 0.92);
              const archY = Math.sin(u * Math.PI) * archRise;
              const post = new THREE.Mesh(postGeo, railMat);
              post.position?.set(xEdge, archY + postH * 0.5, zOff);
              post.castShadow = true;
              brGrp.add(post);
            }
            for (const rf of [0.52, 0.92]) {
              const rail = new THREE.Mesh(railGeo, railMat);
              rail.position?.set(xEdge, archRise * 0.55 + postH * rf, 0);
              rail.castShadow = true;
              brGrp.add(rail);
            }
          }

          grp.add(brGrp);
        } else if (lm.type === 'fence' && THREE.BoxGeometry) {
          const x1 = Number(lm.x1 ?? lm.x) || 0;
          const y1 = Number(lm.y1 ?? lm.y) || 0;
          const x2 = Number(lm.x2 ?? (x1 + (Number(lm.w) || 20))) || 0;
          const y2 = Number(lm.y2 ?? y1) || 0;
          const h = Math.max(0.8, Number(lm.h) || 1.4);
          const totalLen = Math.hypot(x2 - x1, y2 - y1);
          if (totalLen < 1.0) continue;

          const fenceGrp = new THREE.Group();
          fenceGrp.name = `landmark_fence_${lm.id || 'fence'}`;

          const fenceMat = new THREE.MeshStandardMaterial({
            color: parseHexColor(lm.color, 0x7c5c3e),
            roughness: 0.92,
          });
          const spans = clamp(Math.round(totalLen / 4.5), 1, 26);
          const postGeo = new THREE.BoxGeometry(0.22, h, 0.22);
          const postPts = [];

          for (let p = 0; p <= spans; p += 1) {
            const u = p / spans;
            const wx = x1 + (x2 - x1) * u;
            const wy = y1 + (y2 - y1) * u;
            const gFt = sampleHeightFt(hole, wx, wy);
            const pv = toThreeSceneCoords(wy, gFt, wx);
            postPts.push(pv);

            const post = new THREE.Mesh(postGeo, fenceMat);
            post.position?.set(pv.x, pv.y + h * 0.5, pv.z);
            post.castShadow = true;
            fenceGrp.add(post);
          }

          // 2 horizontal rails connecting consecutive posts
          for (let p = 0; p < postPts.length - 1; p += 1) {
            const a = postPts[p];
            const b = postPts[p + 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dz = b.z - a.z;
            const segDist = Math.max(0.2, Math.hypot(dx, dy, dz));
            const horizDist = Math.max(1e-4, Math.hypot(dx, dz));
            const yaw = Math.atan2(dx, dz);
            const pitch = -Math.atan2(dy, horizDist);
            const railGeo = new THREE.BoxGeometry(0.12, 0.14, segDist);
            for (const rf of [0.42, 0.80]) {
              const rail = new THREE.Mesh(railGeo, fenceMat);
              rail.position?.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + h * rf, (a.z + b.z) * 0.5);
              if (rail.rotation) {
                rail.rotation.order = 'YXZ';
                rail.rotation.y = yaw;
                rail.rotation.x = pitch;
              }
              fenceGrp.add(rail);
            }
          }

          grp.add(fenceGrp);
        } else if (lm.type === 'house' && THREE.BoxGeometry) {
          const x = Number(lm.x) || 0;
          const y = Number(lm.y) || 0;
          const w = Math.max(6.0, Number(lm.w) || 12.5);
          const d = Math.max(5.0, Number(lm.d) || 10.0);
          const h = Math.max(3.8, Number(lm.h) || 5.8);
          const rotRad = (Number(lm.rotDeg) || 0) * DEG_TO_RAD;
          const baseFt = sampleHeightFt(hole, x, y);
          const baseV = toThreeSceneCoords(y, baseFt, x);

          const hGrp = new THREE.Group();
          hGrp.name = `landmark_house_${lm.id || 'house'}`;
          hGrp.position?.set(baseV.x, baseV.y, baseV.z);
          if (hGrp.rotation) hGrp.rotation.y = rotRad;

          const wallH = h * 0.64;
          const roofH = h * 0.38;

          // Grounded foundation skirt (-1.5y below baseV.y)
          const plinthMat = new THREE.MeshStandardMaterial({ color: 0x6b645c, roughness: 0.92, metalness: 0.02 });
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 1.7, d + 0.35), plinthMat);
          plinth.position?.set(0, -0.78, 0);
          plinth.receiveShadow = true;
          hGrp.add(plinth);

          // Muted California sandstone / warm-tan stucco walls
          const wallMat = new THREE.MeshStandardMaterial({
            color: parseHexColor(lm.color, 0xd4c7b0),
            roughness: 0.86,
            metalness: 0.02,
          });
          const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
          walls.position?.set(0, wallH * 0.5, 0);
          walls.castShadow = true;
          walls.receiveShadow = true;
          hGrp.add(walls);

          // Muted brown/terracotta hipped roof
          const roofMat = new THREE.MeshStandardMaterial({ color: 0x7c533c, roughness: 0.78, metalness: 0.06 });
          if (THREE.CylinderGeometry) {
            const hipGeo = new THREE.CylinderGeometry(0.38, 1.0, roofH, 4);
            hipGeo.rotateY?.(Math.PI / 4);
            const roof = new THREE.Mesh(hipGeo, roofMat);
            roof.position?.set(0, wallH + roofH * 0.48, 0);
            roof.scale?.set(w * 0.78, 1, d * 0.78);
            roof.castShadow = true;
            roof.receiveShadow = true;
            hGrp.add(roof);
          }

          // Subtle dark window panes (zero cartoon saturation)
          const winMat = new THREE.MeshStandardMaterial({ color: 0x283548, roughness: 0.32, metalness: 0.25 });
          const winW = Math.max(1.2, w * 0.16);
          const winH = Math.max(0.85, wallH * 0.32);
          const winGeo = new THREE.BoxGeometry(winW, winH, 0.14);
          for (const zSign of [-1, 1]) {
            for (const xFrac of [-0.26, 0.26]) {
              const pane = new THREE.Mesh(winGeo, winMat);
              pane.position?.set(xFrac * w, wallH * 0.56, zSign * (d * 0.5 + 0.04));
              hGrp.add(pane);
            }
          }

          grp.add(hGrp);
        } else if (lm.type === 'canopy_arch' && THREE.BoxGeometry && THREE.CylinderGeometry) {
          // Low overhanging oak branch canopy at exact clearanceFt (e.g., 20 ft punch-out window)
          const cx = Number(lm.x) || 0;
          const cy = Number(lm.y) || 28;
          const gapW = Math.max(8, Number(lm.gapW) || 12);
          const clearY = Math.max(4.0, (Number(lm.clearanceFt) || 20) / 3.0);
          const depth = Math.max(8, Number(lm.depth) || 16);
          const baseFt = sampleHeightFt(hole, cx, cy);
          const baseV = toThreeSceneCoords(cy, baseFt, cx);

          const archGrp = new THREE.Group();
          archGrp.name = `landmark_canopy_${lm.id || 'arch'}`;
          archGrp.position?.set(baseV.x, baseV.y, baseV.z);

          const barkMat = new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.92, metalness: 0.02 });
          const leafMat = new THREE.MeshStandardMaterial({ color: 0x204b27, roughness: 0.86, metalness: 0.02 });
          const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x2d6634, roughness: 0.84, metalness: 0.02 });
          const glowBarMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.65 });

          // Flanking trunks
          const trunkGeo = new THREE.CylinderGeometry(0.65, 1.05, clearY + 4.5, 8);
          for (const sx of [-1, 1]) {
            for (const sz of [-depth * 0.32, depth * 0.32]) {
              const tr = new THREE.Mesh(trunkGeo, barkMat);
              tr.position?.set(sx * (gapW * 0.5 + 1.2), (clearY + 4.5) * 0.5 - 0.5, sz);
              tr.castShadow = true;
              archGrp.add(tr);
            }
          }
          // Heavy horizontal branch beam sitting right at clearanceFt
          const beamGeo = new THREE.BoxGeometry(gapW + 4.0, 0.95, 1.4);
          for (const sz of [-depth * 0.28, 0, depth * 0.28]) {
            const beam = new THREE.Mesh(beamGeo, barkMat);
            beam.position?.set(0, clearY + 0.55, sz);
            beam.castShadow = true;
            archGrp.add(beam);
          }
          // Leafy canopy ceiling directly above the beam
          if (THREE.DodecahedronGeometry) {
            const canopyGeo = new THREE.DodecahedronGeometry(3.8, 1);
            for (let ix = -2; ix <= 2; ix += 1) {
              for (let iz = -1; iz <= 1; iz += 1) {
                const puff = new THREE.Mesh(canopyGeo, (ix + iz) % 2 === 0 ? leafMat : leafLightMat);
                puff.position?.set(ix * (gapW * 0.24), clearY + 2.8 + ((ix * iz) % 2) * 0.5, iz * (depth * 0.34));
                puff.scale?.set(1.25, 0.62, 1.15);
                puff.castShadow = true;
                archGrp.add(puff);
              }
            }
          }
          // Subtle cyan clearance line right at 20 ft underside
          const clearBar = new THREE.Mesh(new THREE.BoxGeometry(gapW, 0.14, 0.14), glowBarMat);
          clearBar.position?.set(0, clearY, depth * 0.42);
          archGrp.add(clearBar);

          grp.add(archGrp);
        } else if (lm.type === 'tree_gate' && THREE.CylinderGeometry) {
          // Flanking massive oak gate forming a tight 6-yard start-line window at y=60y
          const cx = Number(lm.x) || 0;
          const cy = Number(lm.y) || 60;
          const gapW = Math.max(4, Number(lm.gapW) || 6);
          const treeH = Math.max(12, Number(lm.treeH) || 17);
          const baseFt = sampleHeightFt(hole, cx, cy);
          const baseV = toThreeSceneCoords(cy, baseFt, cx);

          const gateGrp = new THREE.Group();
          gateGrp.name = `landmark_gate_${lm.id || 'gate'}`;
          gateGrp.position?.set(baseV.x, baseV.y, baseV.z);

          const barkMat = new THREE.MeshStandardMaterial({ color: 0x4f3624, roughness: 0.92 });
          const crownMat = new THREE.MeshStandardMaterial({ color: 0x1d4d27, roughness: 0.85 });
          const postMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.82 });

          const trunkGeo = new THREE.CylinderGeometry(0.7, 1.1, treeH * 0.55, 8);
          const crownGeo = THREE.DodecahedronGeometry ? new THREE.DodecahedronGeometry(4.4, 1) : new THREE.BoxGeometry(6, 6, 6);
          const markerGeo = new THREE.CylinderGeometry(0.16, 0.16, 2.2, 8);

          for (const sx of [-1, 1]) {
            const tx = sx * (gapW * 0.5 + 4.3);
            const trunk = new THREE.Mesh(trunkGeo, barkMat);
            trunk.position?.set(tx, treeH * 0.275 - 0.5, 0);
            trunk.castShadow = true;
            gateGrp.add(trunk);

            const crown = new THREE.Mesh(crownGeo, crownMat);
            crown.position?.set(tx, treeH * 0.62, 0);
            crown.scale?.set(1.0, 1.08, 1.0);
            crown.castShadow = true;
            gateGrp.add(crown);

            const marker = new THREE.Mesh(markerGeo, postMat);
            marker.position?.set(sx * (gapW * 0.5), 1.1, 0);
            gateGrp.add(marker);
          }

          grp.add(gateGrp);
        } else if (lm.type === 'pine_wall' && THREE.ConeGeometry && THREE.CylinderGeometry) {
          // Towering 48 ft Sierra pine wall blocking direct low approaches
          const cx = Number(lm.x) || 0;
          const cy = Number(lm.y) || 44;
          const spanW = Math.max(16, Number(lm.width) || 34);
          const wallY = Math.max(10, (Number(lm.heightFt) || 48) / 3.0);
          const baseFt = sampleHeightFt(hole, cx, cy);
          const baseV = toThreeSceneCoords(cy, baseFt, cx);

          const wallGrp = new THREE.Group();
          wallGrp.name = `landmark_pine_wall_${lm.id || 'pines'}`;
          wallGrp.position?.set(baseV.x, baseV.y, baseV.z);

          const barkMat = new THREE.MeshStandardMaterial({ color: 0x523726, roughness: 0.92 });
          const pineMat = new THREE.MeshStandardMaterial({ color: 0x1a4728, roughness: 0.84 });
          const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x225832, roughness: 0.84 });
          const trunkGeo = new THREE.CylinderGeometry(0.32, 0.52, wallY * 0.45, 6);
          const coneGeo = new THREE.ConeGeometry(2.8, wallY * 0.78, 7);

          const count = 9;
          for (let i = 0; i < count; i += 1) {
            const u = (i / (count - 1)) - 0.5;
            const px = u * spanW;
            const pz = ((i % 2) - 0.5) * 3.4;
            const hScale = 0.92 + ((i * 37) % 17) / 100;
            const tr = new THREE.Mesh(trunkGeo, barkMat);
            tr.position?.set(px, wallY * 0.22 - 0.5, pz);
            wallGrp.add(tr);

            const cn = new THREE.Mesh(coneGeo, i % 2 === 0 ? pineMat : pineMat2);
            cn.position?.set(px, wallY * 0.62 * hScale, pz);
            cn.scale?.set(1, hScale, 1);
            cn.castShadow = true;
            wallGrp.add(cn);
          }

          grp.add(wallGrp);
        }
      }

      return grp.children && grp.children.length > 0 ? grp : null;
    }

    function buildShapeGuide(THREE, hole, handedness = 'RH') {
      const sc = hole && hole.shapeChallenge;
      if (!sc || !Array.isArray(sc.guideArc) || sc.guideArc.length < 2 || !THREE.Group || !THREE.Vector3) {
        return null;
      }
      const handSign = handedness === 'LH' ? -1 : 1;
      const pts = sc.guideArc.map((wp) => {
        const wx = (Number(wp[0]) || 0) * handSign;
        const wy = Number(wp[1]) || 0;
        const groundFt = sampleHeightFt(hole, wx, wy);
        const hFt = groundFt + Math.max(0.3, Number(wp[2]) || 0.5);
        const v = toThreeSceneCoords(wy, hFt, wx);
        return new THREE.Vector3(v.x, v.y, v.z);
      });

      const grp = new THREE.Group();
      grp.name = 'shot_shape_guide';

      if (THREE.CatmullRomCurve3 && THREE.TubeGeometry) {
        const curve = new THREE.CatmullRomCurve3(pts);
        const segs = clamp(pts.length * 10, 28, 72);
        const isShort = (hole.yds || 0) <= 55;
        const coreGeo = new THREE.TubeGeometry(curve, segs, isShort ? 0.045 : 0.14, 6, false);
        const coreMat = new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        });
        grp.add(new THREE.Mesh(coreGeo, coreMat));

        const haloGeo = new THREE.TubeGeometry(curve, Math.floor(segs * 0.7), isShort ? 0.11 : 0.34, 6, false);
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        });
        grp.add(new THREE.Mesh(haloGeo, haloMat));

        // Glowing directional chevron beads spaced along the ideal shape curve
        if (THREE.SphereGeometry) {
          const beadGeo = new THREE.SphereGeometry(isShort ? 0.10 : 0.30, 8, 8);
          const beadMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.9 });
          for (let k = 1; k <= 5; k += 1) {
            const p = curve.getPoint(k / 6);
            const bead = new THREE.Mesh(beadGeo, beadMat);
            bead.position?.set(p.x, p.y, p.z);
            grp.add(bead);
          }
        }
      }

      // Subtle emerald target landing ring at final waypoint
      const endPt = pts[pts.length - 1];
      if (THREE.RingGeometry && endPt) {
        const isShort = (hole.yds || 0) <= 55;
        const ringGeo = new THREE.RingGeometry(isShort ? 0.45 : 1.8, isShort ? 0.75 : 2.6, 24);
        ringGeo.rotateX?.(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position?.set(endPt.x, endPt.y + 0.08, endPt.z);
        grp.add(ring);
      }

      return grp;
    }

    function buildNativeUnderstory(THREE, hole) {
      const nativeZones = Array.isArray(hole?.nativeZones) ? hole.nativeZones : [];
      if (!nativeZones.length || !THREE.Group) return null;

      const grp = new THREE.Group();
      grp.name = 'native_understory';

      const GG = getGolfGame();
      const teeOrigins = GG && typeof GG.getAllTeeOrigins === 'function'
        ? (GG.getAllTeeOrigins(hole) || [])
        : [{ x: 0, y: 0 }];

      const isClearForUnderstory = (x, y) => {
        const lie = classifyLie(hole, x, y);
        if (lie === 'fairway' || lie === 'green' || lie === 'bunker' || lie === 'water') return false;
        if (ellipseRadiusRatio(x, y, hole.green) < 1.18) return false;
        for (const t of teeOrigins) {
          if (t && Math.hypot(x - (Number(t.x) || 0), y - (Number(t.y) || 0)) < 5.5) return false;
        }
        return true;
      };

      // Deterministic PRNG seeded by hole number so clump scatter is identical across reloads
      let seed = ((Number(hole.num) || 1) * 9973 + 1337) >>> 0;
      const nextRand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      // 1. Tall native grass / riparian brush clumps in ONE single InstancedMesh draw call
      if (THREE.InstancedMesh && THREE.Matrix4) {
        const validZones = [];
        let totalArea = 0;
        for (const nz of nativeZones) {
          if (!nz) continue;
          const x0 = Number.isFinite(Number(nz.xMin)) ? Number(nz.xMin) : -70;
          const x1 = Number.isFinite(Number(nz.xMax)) ? Number(nz.xMax) : 70;
          const y0 = Number.isFinite(Number(nz.yMin)) ? Number(nz.yMin) : 0;
          const y1 = Number.isFinite(Number(nz.yMax)) ? Number(nz.yMax) : (Number(hole.yds) || 350);
          const area = Math.max(10, Math.abs(x1 - x0) * Math.abs(y1 - y0));
          validZones.push({ nz, x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), area });
          totalArea += area;
        }

        const targetTotal = clamp(validZones.length * 75, 130, 220);
        const placements = [];
        for (const vz of validZones) {
          const share = Math.max(24, Math.round((vz.area / Math.max(1, totalArea)) * targetTotal));
          const maxAttempts = share * 4;
          let added = 0;
          for (let a = 0; a < maxAttempts && added < share && placements.length < 240; a += 1) {
            const wx = vz.x0 + nextRand() * Math.max(1, vz.x1 - vz.x0);
            const wy = vz.y0 + nextRand() * Math.max(1, vz.y1 - vz.y0);
            if (!isClearForUnderstory(wx, wy)) continue;
            placements.push({ x: wx, y: wy, kind: vz.nz.kind || 'dense_grass', r0: nextRand(), r1: nextRand(), r2: nextRand() });
            added += 1;
          }
        }

        if (placements.length > 0) {
          const clumpGeo = THREE.IcosahedronGeometry
            ? new THREE.IcosahedronGeometry(0.72, 0)
            : new THREE.ConeGeometry(0.72, 1.35, 5);
          const supportsInstanceColor = typeof THREE.InstancedMesh.prototype?.setColorAt === 'function';
          const clumpMat = THREE.MeshLambertMaterial
            ? new THREE.MeshLambertMaterial({ color: supportsInstanceColor ? 0xffffff : 0x5c6d36 })
            : new THREE.MeshStandardMaterial({ color: supportsInstanceColor ? 0xffffff : 0x5c6d36, roughness: 0.92 });
          const clumps = new THREE.InstancedMesh(clumpGeo, clumpMat, placements.length);
          clumps.name = 'native_understory_clumps';
          clumps.receiveShadow = true;

          const mat4 = new THREE.Matrix4();
          const pos = new THREE.Vector3();
          const quat = typeof THREE.Quaternion === 'function' ? new THREE.Quaternion() : null;
          const yAxis = typeof THREE.Vector3 === 'function' ? new THREE.Vector3(0, 1, 0) : null;
          const scl = new THREE.Vector3();
          const col = typeof THREE.Color === 'function' ? new THREE.Color() : null;

          const fescueHexes = [0x898643, 0x747a39, 0x627034, 0x99904b];
          const brushHexes = [0x455c2e, 0x536735, 0x395027];
          const riparianHexes = [0x264b27, 0x2f592c, 0x396631, 0x4c6b34];

          for (let i = 0; i < placements.length; i += 1) {
            const p = placements[i];
            const hFt = sampleHeightFt(hole, p.x, p.y);
            const v = toThreeSceneCoords(p.y, hFt, p.x);
            const isRiparian = p.kind === 'riparian_creek';
            const isBrush = p.kind === 'oak_brush';
            const sx = isRiparian ? (1.25 + p.r0 * 1.1) : (isBrush ? (1.1 + p.r0 * 0.9) : (0.85 + p.r0 * 0.75));
            const sy = isRiparian ? (0.85 + p.r1 * 0.95) : (isBrush ? (0.8 + p.r1 * 0.75) : (1.05 + p.r1 * 0.95));
            const sz = sx * (0.82 + p.r2 * 0.36);

            if (quat && yAxis && typeof quat.setFromAxisAngle === 'function') {
              quat.setFromAxisAngle(yAxis, p.r2 * Math.PI * 2);
            }
            pos.set(v.x, v.y + sy * 0.32, v.z);
            scl.set(sx, sy, sz);
            if (quat && typeof mat4.compose === 'function') {
              mat4.compose(pos, quat, scl);
            }
            clumps.setMatrixAt(i, mat4);

            if (supportsInstanceColor && typeof clumps.setColorAt === 'function' && col) {
              const pal = isRiparian ? riparianHexes : (isBrush ? brushHexes : fescueHexes);
              col.setHex(pal[i % pal.length]);
              clumps.setColorAt(i, col);
            }
          }

          if (clumps.instanceMatrix) clumps.instanceMatrix.needsUpdate = true;
          if (clumps.instanceColor) clumps.instanceColor.needsUpdate = true;
          grp.add(clumps);
        }
      }

      // 2. Narrow winding sunken creek trickle (~2.4y wide) tucked inside riparian_creek ravines
      if (THREE.PlaneGeometry) {
        let creekIdx = 0;
        for (const nz of nativeZones) {
          if (!nz || nz.kind !== 'riparian_creek') continue;
          const x0 = Number.isFinite(Number(nz.xMin)) ? Number(nz.xMin) : -45;
          const x1 = Number.isFinite(Number(nz.xMax)) ? Number(nz.xMax) : -25;
          const y0 = Number.isFinite(Number(nz.yMin)) ? Number(nz.yMin) : 20;
          const y1 = Number.isFinite(Number(nz.yMax)) ? Number(nz.yMax) : Math.max(40, (Number(hole.yds) || 350) - 20);
          const spanX = Math.abs(x1 - x0);
          const spanY = Math.abs(y1 - y0);
          const alongY = spanY >= spanX;
          const length = Math.max(8, alongY ? spanY : spanX);
          const segs = clamp(Math.round(length / 5), 10, 48);
          const creekW = 2.4;
          const meanderAmp = Math.min(3.5, Math.max(0.8, (alongY ? spanX : spanY) * 0.22));
          const midX = (x0 + x1) * 0.5;
          const midY = (y0 + y1) * 0.5;

          const geo = new THREE.PlaneGeometry(creekW, length, 2, segs);
          geo.rotateX?.(-Math.PI / 2);
          const posAttr = geo.attributes && geo.attributes.position;
          if (posAttr) {
            for (let i = 0; i < posAttr.count; i += 1) {
              const lx = posAttr.getX(i);
              const lz = posAttr.getZ(i);
              const u = clamp(0.5 - lz / Math.max(1, length), 0, 1);
              const meander = Math.sin(u * Math.PI * 3.5 + creekIdx * 1.4) * meanderAmp;
              const wx = alongY ? (midX + meander + lx) : (Math.min(x0, x1) + u * length);
              const wy = alongY ? (Math.min(y0, y1) + u * length) : (midY + meander + lx);
              const hFt = sampleHeightFt(hole, wx, wy) + 0.08;
              const tv = toThreeSceneCoords(wy, hFt, wx);
              posAttr.setXYZ(i, tv.x, tv.y, tv.z);
            }
            posAttr.needsUpdate = true;
            geo.computeVertexNormals?.();
            geo.computeBoundingSphere?.();
          }

          // Opacity 0.78 (distinct from main lake opacity 0.84) and zero CanvasTexture alloc
          const mat = new THREE.MeshStandardMaterial({
            color: 0x165e73,
            emissive: 0x082633,
            roughness: 0.18,
            metalness: 0.34,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
          });
          const creekMesh = new THREE.Mesh(geo, mat);
          creekMesh.name = `riparian_creek_${creekIdx}`;
          grp.add(creekMesh);
          creekIdx += 1;
        }
      }

      return grp.children && grp.children.length > 0 ? grp : null;
    }

    function getEffectiveGreenGridVisible() {
      return Boolean(greenGridUserOverride !== null ? greenGridUserOverride : greenGridAutoVisible);
    }

    function updateGreenGridVisibility() {
      if (greenGridGroup) {
        greenGridGroup.visible = getEffectiveGreenGridVisible();
      }
    }

    function setGreenGridVisible(visible) {
      if (visible === null || visible === undefined) {
        greenGridUserOverride = null;
      } else {
        const want = Boolean(visible);
        greenGridUserOverride = want === greenGridAutoVisible ? null : want;
      }
      updateGreenGridVisibility();
      renderFrame();
      return getEffectiveGreenGridVisible();
    }

    function buildGreenSlopeGrid(THREE, hole) {
      if (!hole?.green || !THREE.Group || !THREE.LineSegments || !THREE.BufferGeometry || !THREE.LineBasicMaterial) {
        return null;
      }
      const g = hole.green;
      const cx = Number(g.surfaceCx ?? g.cx) || 0;
      const cy = Number(g.surfaceCy ?? g.cy) || Number(hole.yds) || 137;
      const rx = Math.max(4, Number(g.rx) || 14);
      const ry = Math.max(4, Number(g.ry) || 14);
      const step = 1.5;
      const GG = getGolfGame();

      const sampleSlope = (x, y) => {
        if (GG && typeof GG.getHoleTerrainSlope === 'function') {
          return GG.getHoleTerrainSlope(hole, x, y);
        }
        const eps = 0.5;
        const dhdx = (sampleHeightFt(hole, x + eps, y) - sampleHeightFt(hole, x - eps, y)) / (2 * eps * 3.0);
        const dhdy = (sampleHeightFt(hole, x, y + eps) - sampleHeightFt(hole, x, y - eps)) / (2 * eps * 3.0);
        return { slopeX: dhdy, slopeZ: dhdx, gradePct: Math.hypot(dhdx, dhdy) * 100 };
      };

      const colObj = typeof THREE.Color === 'function' ? new THREE.Color() : { r: 0.13, g: 0.83, b: 0.93, setHex() {} };
      const colorForGrade = (gradePct) => {
        if (gradePct > 2.8) colObj.setHex(0xf43f5e); // coral = steep
        else if (gradePct >= 1.5) colObj.setHex(0xf59e0b); // amber = moderate
        else colObj.setHex(0x22d3ee); // cyan = flat
        return [colObj.r, colObj.g, colObj.b];
      };

      const positions = [];
      const colors = [];
      const beadSegs = [];
      const pushSeg = (ax, ay, bx, by, rgb) => {
        const ah = sampleHeightFt(hole, ax, ay) + 0.08;
        const bh = sampleHeightFt(hole, bx, by) + 0.08;
        const av = toThreeSceneCoords(ay, ah, ax);
        const bv = toThreeSceneCoords(by, bh, bx);
        positions.push(av.x, av.y, av.z, bv.x, bv.y, bv.z);
        colors.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
      };

      const startX = Math.ceil((cx - rx) / step) * step;
      const endX = cx + rx;
      const startY = Math.ceil((cy - ry) / step) * step;
      const endY = cy + ry;

      for (let x = startX; x <= endX; x += step) {
        for (let y = startY; y <= endY; y += step) {
          const r0 = ellipseRadiusRatio(x, y, g);
          if (r0 > 0.98) continue;
          const sl = sampleSlope(x, y);
          const gradePct = Number.isFinite(sl?.gradePct) ? sl.gradePct : 0;
          const rgb = colorForGrade(gradePct);

          if (x + step <= endX && ellipseRadiusRatio(x + step, y, g) <= 0.98) {
            pushSeg(x, y, x + step, y, rgb);
          }
          if (y + step <= endY && ellipseRadiusRatio(x, y + step, g) <= 0.98) {
            pushSeg(x, y, x, y + step, rgb);
          }
          // Downhill break tick + flowing luminous break bead trajectory
          if (r0 <= 0.90 && gradePct >= 0.45) {
            const gx = Number(sl.slopeZ) || 0; // lateral dH/dx
            const gy = Number(sl.slopeX) || 0; // downrange dH/dy
            const gLen = Math.hypot(gx, gy);
            if (gLen > 1e-4) {
              const tickLen = 0.42;
              const tx = x - (gx / gLen) * tickLen;
              const ty = y - (gy / gLen) * tickLen;
              if (ellipseRadiusRatio(tx, ty, g) <= 0.98) {
                pushSeg(x, y, tx, ty, rgb);
              }
              const flowLen = 1.35;
              const fx = x - (gx / gLen) * flowLen;
              const fy = y - (gy / gLen) * flowLen;
              if (ellipseRadiusRatio(fx, fy, g) <= 0.95) {
                const av = toThreeSceneCoords(y, sampleHeightFt(hole, x, y) + 0.14, x);
                const bv = toThreeSceneCoords(fy, sampleHeightFt(hole, fx, fy) + 0.14, fx);
                beadSegs.push({
                  ax: av.x, ay: av.y, az: av.z,
                  bx: bv.x, by: bv.y, bz: bv.z,
                  rgb,
                  speed: clamp(0.32 + gradePct * 0.16, 0.30, 1.35),
                  phase: ((Math.abs(x * 7 + y * 13)) % 100) / 100,
                });
              }
            }
          }
        }
      }

      if (!positions.length) return null;

      const geo = new THREE.BufferGeometry();
      if (typeof geo.setAttribute === 'function' && THREE.Float32BufferAttribute) {
        geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(positions), 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(colors), 3));
      }
      geo.computeBoundingSphere?.();

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
      });

      const grp = new THREE.Group();
      grp.name = 'green_slope_grid';
      const segMesh = new THREE.LineSegments(geo, mat);
      segMesh.name = 'green_slope_lines';
      grp.add(segMesh);

      if (beadSegs.length > 0 && THREE.Points && THREE.PointsMaterial && THREE.Float32BufferAttribute) {
        const bPos = new Float32Array(beadSegs.length * 3);
        const bCol = new Float32Array(beadSegs.length * 3);
        for (let i = 0; i < beadSegs.length; i += 1) {
          const s = beadSegs[i];
          const u = s.phase;
          bPos[i * 3] = s.ax + (s.bx - s.ax) * u;
          bPos[i * 3 + 1] = s.ay + (s.by - s.ay) * u;
          bPos[i * 3 + 2] = s.az + (s.bz - s.az) * u;
          bCol[i * 3] = s.rgb[0];
          bCol[i * 3 + 1] = s.rgb[1];
          bCol[i * 3 + 2] = s.rgb[2];
        }
        const bGeo = new THREE.BufferGeometry();
        bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
        bGeo.setAttribute('color', new THREE.Float32BufferAttribute(bCol, 3));
        bGeo.computeBoundingSphere?.();
        const bMatOpts = {
          size: 0.28,
          vertexColors: true,
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
        };
        if (THREE.AdditiveBlending !== undefined) bMatOpts.blending = THREE.AdditiveBlending;
        const bMat = new THREE.PointsMaterial(bMatOpts);
        const beadsPts = new THREE.Points(bGeo, bMat);
        beadsPts.name = 'green_slope_beads';
        grp.add(beadsPts);
        breakBeadsMeta = { attr: bGeo.attributes.position, segs: beadSegs };
      } else {
        breakBeadsMeta = null;
      }

      return grp;
    }

    function startFlyover(onDone) {
      const cb = typeof onDone === 'function' ? onDone : null;
      if (!mounted || disposed || contextLost || !currentHole || !camera) {
        cb?.({ completed: false });
        return false;
      }
      const THREE = getTHREE();
      if (!THREE) {
        cb?.({ completed: false });
        return false;
      }

      settleDwell(false); // a result still being held moves on first, ball and tracer included
      cancelAllAnimations();
      const hole = currentHole;
      const ball = (lastGameState && lastGameState.ballPos) || { x: 0, y: 0 };
      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      const teeElev = sampleHeightFt(hole, ball.x, ball.y);
      const pinElev = sampleHeightFt(hole, pinX, pinY);
      const dist = Math.max(40, Math.hypot(pinX - ball.x, pinY - ball.y));
      const ux = (pinX - ball.x) / dist;
      const uy = (pinY - ball.y) / dist;
      const perpX = uy;
      const perpY = -ux;

      // Bias gentle aerial sweep slightly toward notable landmark (e.g., Hole #3 twin silos) if present
      let sideSign = 1;
      const primaryLm = (hole.landmarks || []).find((l) => l && (l.type === 'silo' || l.type === 'clubhouse' || l.type === 'barn'));
      if (primaryLm && Number.isFinite(Number(primaryLm.x))) {
        sideSign = Number(primaryLm.x) < 0 ? -1 : 1;
      }

      const endPose = computeCameraFraming(cameraMode, ball) || {
        camPos: toThreeSceneCoords(ball.y - uy * 18, teeElev + 18, ball.x - ux * 18),
        targetPos: toThreeSceneCoords(ball.y + uy * (dist * 0.55), (teeElev + pinElev) * 0.5 + 2, ball.x + ux * (dist * 0.55)),
      };

      if (typeof requestAnimationFrame !== 'function' || prefersReducedMotion()) {
        setCameraPose(endPose.camPos, endPose.targetPos);
        renderFrame();
        cb?.({ completed: true });
        return true;
      }

      const wpCam = [
        endPose.camPos,
        toThreeSceneCoords(
          ball.y + uy * (dist * 0.28) + perpY * sideSign * Math.min(26, dist * 0.08),
          Math.max(teeElev, pinElev) + clamp(dist * 0.14, 34, 62),
          ball.x + ux * (dist * 0.28) + perpX * sideSign * Math.min(26, dist * 0.08)
        ),
        toThreeSceneCoords(
          ball.y + uy * (dist * 0.66) - perpY * sideSign * Math.min(22, dist * 0.07),
          Math.max(teeElev, pinElev) + clamp(dist * 0.15, 38, 68),
          ball.x + ux * (dist * 0.66) - perpX * sideSign * Math.min(22, dist * 0.07)
        ),
        toThreeSceneCoords(
          pinY + uy * 24 + perpY * sideSign * 22,
          pinElev + clamp(dist * 0.10, 26, 44),
          pinX + ux * 24 + perpX * sideSign * 22
        ),
        toThreeSceneCoords(
          pinY - uy * 18 - perpY * sideSign * 24,
          pinElev + clamp(dist * 0.11, 28, 46),
          pinX - ux * 18 - perpX * sideSign * 24
        ),
        endPose.camPos,
      ];

      const wpTgt = [
        endPose.targetPos,
        toThreeSceneCoords(ball.y + uy * (dist * 0.58), (teeElev + pinElev) * 0.5 + 3, ball.x + ux * (dist * 0.58)),
        toThreeSceneCoords(ball.y + uy * (dist * 0.88), pinElev + 3, ball.x + ux * (dist * 0.88)),
        toThreeSceneCoords(pinY, pinElev + 2.5, pinX),
        toThreeSceneCoords(pinY, pinElev + 2.5, pinX),
        endPose.targetPos,
      ];

      const useSpline = Boolean(THREE.CatmullRomCurve3 && THREE.Vector3);
      const camCurve = useSpline ? new THREE.CatmullRomCurve3(wpCam.map((p) => new THREE.Vector3(p.x, p.y, p.z))) : null;
      const tgtCurve = useSpline ? new THREE.CatmullRomCurve3(wpTgt.map((p) => new THREE.Vector3(p.x, p.y, p.z))) : null;

      const sampleLinear = (pts, u) => {
        const scaled = clamp(u, 0, 1) * (pts.length - 1);
        const idx = Math.floor(scaled);
        const frac = scaled - idx;
        const a = pts[idx];
        const b = pts[Math.min(pts.length - 1, idx + 1)];
        return {
          x: a.x + (b.x - a.x) * frac,
          y: a.y + (b.y - a.y) * frac,
          z: a.z + (b.z - a.z) * frac,
        };
      };

      const durMs = 4200;
      const startTs = (typeof performance !== 'undefined' && typeof performance.now === 'function')
        ? performance.now()
        : Date.now();
      flyoverActive = true;
      flyoverDoneCb = cb;

      const stepFlyover = (now) => {
        if (!mounted || disposed || contextLost || !flyoverActive) {
          flyoverRafId = null;
          return;
        }
        const elapsed = (now || Date.now()) - startTs;
        const p = clamp(elapsed / durMs, 0, 1);
        const e = p < 0.5 ? (4 * p * p * p) : (1 - Math.pow(-2 * p + 2, 3) / 2);

        const camPt = camCurve ? camCurve.getPoint(e) : sampleLinear(wpCam, e);
        const tgtPt = tgtCurve ? tgtCurve.getPoint(e) : sampleLinear(wpTgt, e);
        setCameraPose(camPt, tgtPt);
        renderFrame();

        if (p < 1) {
          flyoverRafId = requestAnimationFrame(stepFlyover);
        } else {
          flyoverRafId = null;
          flyoverActive = false;
          const done = flyoverDoneCb;
          flyoverDoneCb = null;
          setCameraPose(endPose.camPos, endPose.targetPos);
          renderFrame();
          done?.({ completed: true });
        }
      };

      flyoverRafId = requestAnimationFrame(stepFlyover);
      return true;
    }

    const TEE_MARKER_COLORS = {
      black: 0x1e293b,
      copper: 0xd97706,
      gold: 0xf59e0b,
      blue: 0x3b82f6,
      white: 0xf8fafc,
      green: 0x22c55e,
      jade: 0x14b8a6,
      red: 0xef4444,
      back: 0x1e293b,
      middle: 0xf8fafc,
      forward: 0xef4444,
      kid: 0x00e5ff,
    };

    function buildTeeBoxes(THREE, hole) {
      if (!THREE.Group || !THREE.BoxGeometry) return null;
      const GG = getGolfGame();
      let origins = [];
      if (GG && typeof GG.getAllTeeOrigins === 'function') {
        const raw = GG.getAllTeeOrigins(hole);
        if (Array.isArray(raw)) origins = raw;
      } else if (hole.theme === 'sonoma_oak' && GG && typeof GG.computeTeeOrigin === 'function') {
        origins = [
          { id: 'black', label: 'Black', color: '#1e293b', ...GG.computeTeeOrigin(hole, 'back') },
          { id: 'white', label: 'White', color: '#f8fafc', ...GG.computeTeeOrigin(hole, 'middle') },
          { id: 'red', label: 'Red', color: '#ef4444', ...GG.computeTeeOrigin(hole, 'forward') },
        ];
      }
      if (!origins.length) return null;

      const grp = new THREE.Group();
      grp.name = 'tee_boxes';

      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      const padGeo = new THREE.BoxGeometry(7.0, 0.10, 4.2);
      const trimGeo = new THREE.BoxGeometry(7.45, 1.35, 4.65);
      const padMat = new THREE.MeshStandardMaterial({ color: 0x34b86a, roughness: 0.85, metalness: 0.02 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e6b3d, roughness: 0.9, metalness: 0.0 });
      const markerGeo = THREE.SphereGeometry ? new THREE.SphereGeometry(0.21, 10, 8) : null;

      for (const tee of origins) {
        if (!tee) continue;
        const tx = Number(tee.x) || 0;
        const ty = Number(tee.y) || 0;
        const hFt = sampleHeightFt(hole, tx, ty);
        const tv = toThreeSceneCoords(ty, hFt, tx);
        const dx = pinX - tx;
        const dy = pinY - ty;
        const yaw = Math.atan2(dx, dy);

        const tGrp = new THREE.Group();
        tGrp.name = `tee_box_${tee.id || 'tee'}`;
        tGrp.position?.set(tv.x, tv.y + 0.03, tv.z);
        if (tGrp.rotation) tGrp.rotation.y = -yaw;

        // Grounded foundation skirt so downhill corners on sloped tee terrain never hover
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position?.set(0, -0.64, 0);
        trim.receiveShadow = true;
        tGrp.add(trim);

        const pad = new THREE.Mesh(padGeo, padMat);
        pad.position?.set(0, 0.05, 0);
        pad.receiveShadow = true;
        tGrp.add(pad);

        if (markerGeo) {
          const hex = parseHexColor(tee.color ?? GG?.TEE_PRESETS?.[tee.id]?.color, TEE_MARKER_COLORS[tee.id] ?? 0xf8fafc);
          const mkMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, metalness: 0.1 });
          for (const side of [-1, 1]) {
            const mk = new THREE.Mesh(markerGeo, mkMat);
            mk.position?.set(side * 2.65, 0.24, 0);
            mk.castShadow = true;
            tGrp.add(mk);
          }
        }

        grp.add(tGrp);
      }

      return grp.children && grp.children.length > 0 ? grp : null;
    }

    function ensureDynamicMarkers(THREE) {
      if (!dynamicGroup) return;
      if (!ballMesh) {
        const ballGeo = new THREE.SphereGeometry(0.24, 16, 12);
        const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.05 });
        ballMesh = new THREE.Mesh(ballGeo, ballMat);
        ballMesh.castShadow = true;
        dynamicGroup.add(ballMesh);
      }
      if (!shadowMesh) {
        const shGeo = THREE.CircleGeometry
          ? new THREE.CircleGeometry(0.46, 16)
          : new THREE.CylinderGeometry(0.46, 0.46, 0.02, 16);
        if (THREE.CircleGeometry) shGeo.rotateX?.(-Math.PI / 2);
        const shMat = new THREE.MeshBasicMaterial({
          color: 0x020617,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        });
        shadowMesh = new THREE.Mesh(shGeo, shMat);
        dynamicGroup.add(shadowMesh);
      }
      if (!aimLine && THREE.Line && THREE.BufferGeometry && THREE.LineBasicMaterial) {
        const aimGeo = new THREE.BufferGeometry();
        const aimMat = new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.78 });
        aimLine = new THREE.Line(aimGeo, aimMat);
        dynamicGroup.add(aimLine);
      }
      if (teeMarkers.length === 0) {
        const tmGeo = new THREE.SphereGeometry(0.32, 12, 8);
        const tmMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });
        for (let k = 0; k < 2; k += 1) {
          const tm = new THREE.Mesh(tmGeo, tmMat);
          tm.castShadow = true;
          dynamicGroup.add(tm);
          teeMarkers.push(tm);
        }
      }
    }

    function updateBallAndAim(hole, gameState) {
      const THREE = getTHREE();
      if (!THREE || !hole) return;
      ensureDynamicMarkers(THREE);

      const lie = gameState?.lie || 'tee';
      const ball = gameState?.ballPos || { x: 0, y: 0 };
      const elevFt = sampleHeightFt(hole, ball.x, ball.y);
      const ballV = toThreeSceneCoords(ball.y, elevFt, ball.x);

      const hideBall = lie === 'holed';
      if (ballMesh) {
        ballMesh.visible = !hideBall;
        ballMesh.position?.set(ballV.x, ballV.y + 0.24, ballV.z);
      }
      if (shadowMesh) {
        shadowMesh.visible = !hideBall;
        shadowMesh.position?.set(ballV.x, ballV.y + 0.05, ballV.z);
      }
      if (teeMarkers.length === 2) {
        const showTees = lie === 'tee';
        const pinX = hole.green?.cx ?? 0;
        const pinY = hole.green?.cy ?? hole.yds ?? 137;
        const dist = Math.max(1, Math.hypot(pinX - ball.x, pinY - ball.y));
        const perpX = (pinY - ball.y) / dist;
        const perpY = -(pinX - ball.x) / dist;
        const activePreset = gameState?.gameMode === 'scramble'
          ? ((gameState.players || [])[gameState.activePlayerIdx]?.teePreset || gameState?.teePreset || 'back')
          : (gameState?.teePreset || 'back');
        const GG = getGolfGame();
        const hex = parseHexColor(GG?.TEE_PRESETS?.[activePreset]?.color, TEE_MARKER_COLORS[activePreset] ?? TEE_MARKER_COLORS.back);
        if (teeMarkers[0].material?.color?.setHex) teeMarkers[0].material.color.setHex(hex);
        for (let k = 0; k < 2; k += 1) {
          const sign = k === 0 ? -1 : 1;
          const tx = ball.x + perpX * sign * 2.1;
          const ty = ball.y + perpY * sign * 2.1;
          const th = sampleHeightFt(hole, tx, ty);
          const tv = toThreeSceneCoords(ty, th, tx);
          teeMarkers[k].visible = showTees;
          teeMarkers[k].position?.set(tv.x, tv.y + 0.24, tv.z);
        }
      }

      if (aimLine) {
        aimLine.visible = !hideBall;
        if (!hideBall) {
          const aimTgt = gameState?.aimTarget;
          const pinX = hole.green?.cx ?? 0;
          const pinY = hole.green?.cy ?? hole.yds ?? 137;
          const endX = (aimTgt && Number.isFinite(Number(aimTgt.x))) ? Number(aimTgt.x) : null;
          const endY = (aimTgt && Number.isFinite(Number(aimTgt.y))) ? Number(aimTgt.y) : null;
          const steps = 16;
          const coords = new Float32Array((steps + 1) * 3);
          if (endX !== null && endY !== null) {
            for (let i = 0; i <= steps; i += 1) {
              const u = i / steps;
              const px = ball.x + (endX - ball.x) * u;
              const py = ball.y + (endY - ball.y) * u;
              const hFt = sampleHeightFt(hole, px, py);
              const tv = toThreeSceneCoords(py, hFt + 0.45, px);
              coords[i * 3] = tv.x;
              coords[i * 3 + 1] = tv.y;
              coords[i * 3 + 2] = tv.z;
            }
          } else {
            const rem = Math.max(1, Math.hypot(pinX - ball.x, pinY - ball.y));
            const baseB = (hole?.shapeChallenge && lie === 'tee') ? 0 : Math.atan2(pinX - ball.x, pinY - ball.y);
            const aimRad = baseB + ((Number(gameState?.aimOffsetDeg) || 0) * DEG_TO_RAD);
            for (let i = 0; i <= steps; i += 1) {
              const u = i / steps;
              const px = ball.x + Math.sin(aimRad) * rem * u;
              const py = ball.y + Math.cos(aimRad) * rem * u;
              const hFt = sampleHeightFt(hole, px, py);
              const tv = toThreeSceneCoords(py, hFt + 0.4, px);
              coords[i * 3] = tv.x;
              coords[i * 3 + 1] = tv.y;
              coords[i * 3 + 2] = tv.z;
            }
          }
          const newGeo = new THREE.BufferGeometry();
          if (typeof newGeo.setAttribute === 'function' && THREE.Float32BufferAttribute) {
            newGeo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
          }
          if (aimLine.geometry && typeof aimLine.geometry.dispose === 'function') {
            aimLine.geometry.dispose();
          }
          aimLine.geometry = newGeo;
        }
      }

      updateAimReticle(THREE, hole, gameState);
    }

    function updateAimReticle(THREE, hole, gameState) {
      if (!dynamicGroup || !hole) return;
      const aimTgt = (gameState && gameState.lie !== 'holed') ? gameState.aimTarget : null;
      const isGreenLike = (gameState?.lie === 'green');
      const nextSig = aimTgt
        ? `${aimTgt.x}|${aimTgt.y}|${aimTgt.carryYds}|${aimTgt.lateralYds}|${aimTgt.playsLikeYds}|${hole.id}|${isGreenLike ? 'g' : 'f'}`
        : 'none';
      if (nextSig === lastReticleSig) return;
      lastReticleSig = nextSig;

      if (aimReticleGroup) {
        removeAndDisposeNode(dynamicGroup, aimReticleGroup);
        aimReticleGroup = null;
      }
      if (!aimTgt || !THREE.Group) return;

      const tX = Number(aimTgt.x) || 0;
      const tY = Number(aimTgt.y) || 0;
      const gFt = sampleHeightFt(hole, tX, tY);
      const tv = toThreeSceneCoords(tY, gFt, tX);
      const grp = new THREE.Group();
      grp.name = 'aim_target_reticle';
      grp.position?.set(tv.x, tv.y + 0.12, tv.z);

      const rIn = isGreenLike ? 0.35 : 0.9;
      const rOut = isGreenLike ? 0.72 : 2.3;
      if (THREE.RingGeometry) {
        const innerGeo = new THREE.RingGeometry(rIn * 0.75, rIn * 1.1, 24);
        innerGeo.rotateX?.(-Math.PI / 2);
        const innerMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
        grp.add(new THREE.Mesh(innerGeo, innerMat));

        const outerGeo = new THREE.RingGeometry(rOut * 0.85, rOut * 1.05, 32);
        outerGeo.rotateX?.(-Math.PI / 2);
        const outerMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
        grp.add(new THREE.Mesh(outerGeo, outerMat));
      }
      if (THREE.BoxGeometry) {
        const barLen = rOut * 2.35;
        const barMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.78 });
        const barX = new THREE.Mesh(new THREE.BoxGeometry(barLen, 0.04, 0.14), barMat);
        const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, barLen), barMat);
        grp.add(barX);
        grp.add(barZ);
      }
      if (THREE.CylinderGeometry) {
        const poleH = isGreenLike ? 1.8 : 4.2;
        const poleMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72 });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, poleH, 8), poleMat);
        pole.position?.set(0, poleH * 0.5, 0);
        grp.add(pole);
        if (THREE.SphereGeometry) {
          const orbMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
          const orb = new THREE.Mesh(new THREE.SphereGeometry(isGreenLike ? 0.12 : 0.24, 10, 8), orbMat);
          orb.position?.set(0, poleH, 0);
          grp.add(orb);
        }
      }

      const Effects = getEffects();
      if (Effects && typeof Effects.createFloatingTagSprite === 'function') {
        const lat = Number(aimTgt.lateralYds) || 0;
        const latTxt = isGreenLike
          ? (Math.abs(lat) < 0.15 ? 'ON LINE' : `${(Math.abs(lat) * 3).toFixed(1)}FT ${lat > 0 ? 'R' : 'L'}`)
          : (Math.abs(lat) < 0.4 ? 'ON LINE' : `${Math.abs(lat).toFixed(0)}Y ${lat > 0 ? 'R' : 'L'}`);
        const distTxt = isGreenLike
          ? `${Math.round((Number(aimTgt.carryYds) || 0) * 3)}FT`
          : `${aimTgt.carryYds}Y`;
        const playsTxt = isGreenLike
          ? `PLAYS ${Math.round((Number(aimTgt.playsLikeYds) || 0) * 3)}FT`
          : `PLAYS ${aimTgt.playsLikeYds}Y`;
        const elev = Number(aimTgt.elevDeltaFt) || 0;
        const elevTxt = elev === 0 ? 'LEVEL' : (elev > 0 ? `UP ${elev}FT` : `DN ${Math.abs(elev)}FT`);
        const sp = Effects.createFloatingTagSprite(THREE, `${distTxt} · ${latTxt}`, `${elevTxt} · ${playsTxt}`, '#00e5ff');
        if (sp) {
          const sc = clamp((Number(aimTgt.carryYds) || 120) / 145, 0.55, 1.25);
          sp.scale?.set(13.5 * sc, 3.8 * sc, 1);
          sp.position?.set(0, (isGreenLike ? 3.2 : 6.6) * sc, 0);
          grp.add(sp);
        }
      }

      dynamicGroup.add(grp);
      aimReticleGroup = grp;
    }

    function pickWorldPoint(ndcX, ndcY) {
      const THREE = getTHREE();
      if (!mounted || disposed || !THREE || !THREE.Raycaster || !THREE.Vector2 || !camera || !currentHole) {
        return null;
      }
      const targets = [terrainMeshRef, ...(Array.isArray(waterMeshesRef) ? waterMeshesRef : [])].filter(Boolean);
      if (!targets.length) return null;
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(Number(ndcX) || 0, Number(ndcY) || 0), camera);
      const hits = raycaster.intersectObjects(targets, false);
      if (!hits || !hits.length || !hits[0].point) return null;
      const pt = hits[0].point;
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.z)) return null;
      return { x: pt.x, y: -pt.z };
    }

    function extractCurvePoints(THREE, flight) {
      const hole = currentHole;
      const ptsIn = Array.isArray(flight) ? flight : (flight && Array.isArray(flight.points3d) ? flight.points3d : null);
      const rawVecs = [];

      if (ptsIn && ptsIn.length >= 2) {
        for (const p of ptsIn) {
          const tv = toThreeSceneCoords(p.x, p.y, p.z);
          rawVecs.push(new THREE.Vector3(tv.x, tv.y, tv.z));
        }
      } else if (flight && flight.from && flight.to && hole) {
        const apexFt = Number(flight.apexFt) || 0;
        const steps = 20;
        for (let i = 0; i <= steps; i += 1) {
          const u = i / steps;
          const wx = flight.from.x + (flight.to.x - flight.from.x) * u;
          const wy = flight.from.y + (flight.to.y - flight.from.y) * u;
          const gFt = sampleHeightFt(hole, wx, wy);
          const hFt = gFt + (apexFt > 0 ? 4 * apexFt * u * (1 - u) : 0.25);
          const tv = toThreeSceneCoords(wy, hFt, wx);
          rawVecs.push(new THREE.Vector3(tv.x, tv.y, tv.z));
        }
      }

      // Deduplicate consecutive coincident points so CatmullRomCurve3 never hits NaN tangents
      const clean = [];
      for (const v of rawVecs) {
        if (!clean.length) {
          clean.push(v);
          continue;
        }
        const prev = clean[clean.length - 1];
        const d2 = (v.x - prev.x) * (v.x - prev.x) + (v.y - prev.y) * (v.y - prev.y) + (v.z - prev.z) * (v.z - prev.z);
        if (d2 > 1e-6) clean.push(v);
      }
      return clean;
    }

    function clearFlightMeshes() {
      replayTubes = null;
      if (!flightGroup) return;
      while (flightGroup.children && flightGroup.children.length > 0) {
        const ch = flightGroup.children[flightGroup.children.length - 1];
        removeAndDisposeNode(flightGroup, ch);
      }
    }

    function findCarrySplitIndex(pts, flight) {
      if (!flight || !flight.carryPos || !pts || pts.length < 5) return pts.length - 1;
      const hole = currentHole;
      const carryElev = hole ? sampleHeightFt(hole, flight.carryPos.x, flight.carryPos.y) : 0;
      const carryVec = toThreeSceneCoords(flight.carryPos.y, carryElev, flight.carryPos.x);
      let bestIdx = pts.length - 1;
      let bestD2 = Infinity;
      const minIdx = Math.max(2, Math.floor(pts.length * 0.25));
      for (let i = minIdx; i < pts.length - 1; i += 1) {
        const dx = pts[i].x - carryVec.x;
        const dz = pts[i].z - carryVec.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    function buildStadiumProps(THREE, hole, gameState) {
      const sa = hole && hole.stadiumArena;
      if (!sa || !THREE.Group) return null;
      const grp = new THREE.Group();
      grp.name = 'stadium_arena_props';
      const refs = { bonusBeacon: null, glassPanes: new Map(), bullseyeList: sa.bullseyes || [] };
      const stState = (gameState && gameState.stadium) || {};
      const shatteredSet = new Set(Array.isArray(stState.shatteredIds) ? stState.shatteredIds : []);

      // 1. Covered Illuminated Hitting Bay Deck around Tee (x=0, y=0)
      if (THREE.BoxGeometry) {
        const deckMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6, metalness: 0.4 });
        const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
        const neonEmMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
        const gFt = sampleHeightFt(hole, 0, 0);
        const teeV = toThreeSceneCoords(0, gFt, 0);

        const deck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.25, 7.5), deckMat);
        deck.position?.set(teeV.x, teeV.y - 0.10, teeV.z + 1.2);
        deck.receiveShadow = true;
        grp.add(deck);

        // Side LED neon bay divider rails
        const railGeo = new THREE.BoxGeometry(0.18, 0.14, 7.6);
        for (const side of [-1, 1]) {
          const rail = new THREE.Mesh(railGeo, neonCyanMat);
          rail.position?.set(teeV.x + side * 5.65, teeV.y + 0.12, teeV.z + 1.2);
          grp.add(rail);
        }
        // Forward bay launch line
        const frontBar = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.12, 0.18), neonEmMat);
        frontBar.position?.set(teeV.x, teeV.y + 0.12, teeV.z - 2.55);
        grp.add(frontBar);
      }

      // 2. Concentric Glowing Topgolf-Style Bullseye Targets
      if (Array.isArray(sa.bullseyes) && THREE.RingGeometry) {
        const activeBonusIdx = Number.isInteger(stState.bonusTargetIdx) ? stState.bonusTargetIdx : 0;
        sa.bullseyes.forEach((b, idx) => {
          const gFt = sampleHeightFt(hole, b.x, b.y);
          const tv = toThreeSceneCoords(b.y, gFt + 0.18, b.x);
          const outerR = Math.max(4, Number(b.outerR) || 12);
          const midR = Math.max(2, Number(b.midR) || outerR * 0.58);
          const innerR = Math.max(0.9, Number(b.innerR) || outerR * 0.26);
          const ringColors = [0x38bdf8, 0x34d399, 0xfacc15];
          const ringRadii = [
            [outerR - 0.45, outerR],
            [midR - 0.42, midR],
            [0.05, innerR],
          ];
          const tGrp = new THREE.Group();
          tGrp.name = `stadium_bullseye_${b.id || idx}`;
          tGrp.position?.set(tv.x, tv.y, tv.z);

          // Dark recessed pit disc
          if (THREE.CircleGeometry) {
            const discGeo = new THREE.CircleGeometry(outerR, 32);
            discGeo.rotateX?.(-Math.PI / 2);
            const discMat = new THREE.MeshBasicMaterial({
              color: 0x071224,
              transparent: true,
              opacity: 0.72,
              depthWrite: false,
            });
            tGrp.add(new THREE.Mesh(discGeo, discMat));
          }

          ringRadii.forEach(([rIn, rOut], k) => {
            const rGeo = new THREE.RingGeometry(rIn, rOut, 32);
            rGeo.rotateX?.(-Math.PI / 2);
            const rMat = new THREE.MeshBasicMaterial({
              color: b.colorHex ? parseHexColor(b.colorHex, ringColors[k]) : ringColors[k],
              transparent: true,
              opacity: k === 2 ? 0.92 : 0.78,
              side: THREE.DoubleSide,
              depthWrite: false,
            });
            const m = new THREE.Mesh(rGeo, rMat);
            m.position?.set(0, 0.04 * (k + 1), 0);
            tGrp.add(m);
          });

          // Target distance flag pole at edge
          if (THREE.CylinderGeometry) {
            const pMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 });
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 3.2, 8), pMat);
            post.position?.set(0, 1.6, 0);
            tGrp.add(post);
          }

          grp.add(tGrp);

          if (idx === activeBonusIdx && THREE.TorusGeometry) {
            const bGeo = new THREE.TorusGeometry(outerR * 0.42, 0.18, 8, 32);
            bGeo.rotateX?.(Math.PI / 2);
            const bMat = new THREE.MeshBasicMaterial({
              color: 0xfacc15,
              transparent: true,
              opacity: 0.88,
            });
            const beacon = new THREE.Mesh(bGeo, bMat);
            beacon.position?.set(tv.x, tv.y + 1.8, tv.z);
            beacon.userData = { baseY: tv.y + 1.8 };
            grp.add(beacon);
            refs.bonusBeacon = beacon;
          }
        });
      }

      // 3. Floating Illuminated 3D Glass Break Windows
      if (Array.isArray(sa.glassWindows) && THREE.BoxGeometry) {
        const frameMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: 0x0e7490,
          emissiveIntensity: 0.7,
          roughness: 0.35,
          metalness: 0.7,
        });
        for (const gw of sa.glassWindows) {
          const wYds = Math.max(2.5, Number(gw.wYds) || 8);
          const hFt = Math.max(4, Number(gw.hFt) || 12);
          const hYds = hFt / 3.0;
          const baseFt = sampleHeightFt(hole, gw.x, gw.y);
          const tv = toThreeSceneCoords(gw.y, baseFt + Number(gw.elevFt || 18), gw.x);

          const paneGrp = new THREE.Group();
          paneGrp.name = `stadium_glass_${gw.id}`;
          paneGrp.position?.set(tv.x, tv.y, tv.z);
          paneGrp.visible = !shatteredSet.has(gw.id);

          const glassColor = parseHexColor(gw.colorHex, 0x38bdf8);
          const glassMat = new THREE.MeshStandardMaterial({
            color: glassColor,
            emissive: glassColor,
            emissiveIntensity: 0.35,
            roughness: 0.12,
            metalness: 0.15,
            transparent: true,
            opacity: 0.44,
            side: THREE.DoubleSide,
          });
          const pane = new THREE.Mesh(new THREE.BoxGeometry(wYds, hYds, 0.24), glassMat);
          paneGrp.add(pane);

          // Glowing neon frame edges
          const rimMat = new THREE.MeshBasicMaterial({ color: glassColor });
          const topBar = new THREE.Mesh(new THREE.BoxGeometry(wYds + 0.4, 0.28, 0.36), rimMat);
          topBar.position?.set(0, hYds * 0.5, 0);
          paneGrp.add(topBar);
          const botBar = new THREE.Mesh(new THREE.BoxGeometry(wYds + 0.4, 0.28, 0.36), rimMat);
          botBar.position?.set(0, -hYds * 0.5, 0);
          paneGrp.add(botBar);
          for (const sx of [-1, 1]) {
            const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, hYds + 0.3, 0.36), frameMat);
            sideBar.position?.set(sx * (wYds * 0.5), 0, 0);
            paneGrp.add(sideBar);
          }

          grp.add(paneGrp);
          refs.glassPanes.set(gw.id, paneGrp);
        }
      }

      // 4. Floodlit Long Drive Grid Boundary Rails & Yardage Bars
      if (sa.longDriveGrid && THREE.BoxGeometry) {
        const halfW = Number(sa.longDriveGrid.halfWidthYds) || 25;
        const maxLen = Number(sa.longDriveGrid.lengthYds) || 350;
        const railMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 });
        const lineMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62 });

        // Left & Right white boundary glow lines segmented along terrain height
        const step = 25;
        for (const side of [-1, 1]) {
          const sx = side * halfW;
          for (let y0 = 25; y0 < maxLen; y0 += step) {
            const y1 = Math.min(maxLen, y0 + step);
            const midY = (y0 + y1) * 0.5;
            const hFt = sampleHeightFt(hole, sx, midY) + 0.25;
            const mv = toThreeSceneCoords(midY, hFt, sx);
            const seg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, y1 - y0), railMat);
            seg.position?.set(mv.x, mv.y, mv.z);
            grp.add(seg);
          }
        }
        // Lit cross-yardage lines every 50y from 150y to maxLen
        for (let wy = 150; wy <= maxLen; wy += 50) {
          const hFt = sampleHeightFt(hole, 0, wy) + 0.22;
          const cv = toThreeSceneCoords(wy, hFt, 0);
          const bar = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.16, 0.28), lineMat);
          bar.position?.set(cv.x, cv.y, cv.z);
          grp.add(bar);
        }
        // Personal Best Stake if set
        if (stState.bestDriveYds > 0 && THREE.CylinderGeometry) {
          const pbY = clamp(Number(stState.bestDriveYds), 20, maxLen + 25);
          const pbFt = sampleHeightFt(hole, 0, pbY);
          const pbV = toThreeSceneCoords(pbY, pbFt, 0);
          const stakeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
          const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.5, 10), stakeMat);
          stake.position?.set(pbV.x, pbV.y + 2.25, pbV.z);
          grp.add(stake);
        }
      }

      stadiumRefs = refs;
      return grp;
    }

    function updateGhostFlight(THREE, gameState) {
      if (!ghostGroup) return;
      const gf = gameState && gameState.ghostFlight;
      if (gf === renderedGhostRef) return;
      renderedGhostRef = gf || null;
      while (ghostGroup.children && ghostGroup.children.length > 0) {
        removeAndDisposeNode(ghostGroup, ghostGroup.children[ghostGroup.children.length - 1]);
      }
      if (!gf || !THREE.TubeGeometry || !THREE.CatmullRomCurve3) return;
      const gPts = extractCurvePoints(THREE, gf);
      if (gPts.length < 2) return;
      const gCurve = new THREE.CatmullRomCurve3(gPts);
      const segs = clamp(gPts.length * 2, 12, 72);
      const gGeo = new THREE.TubeGeometry(gCurve, segs, 0.085, 5, false);
      const gMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      ghostGroup.add(new THREE.Mesh(gGeo, gMat));

      const endP = gPts[gPts.length - 1];
      if (THREE.SphereGeometry && endP) {
        const bGeo = new THREE.SphereGeometry(0.24, 10, 8);
        const bMat = new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.56,
        });
        const gBall = new THREE.Mesh(bGeo, bMat);
        gBall.position?.set(endP.x, endP.y + 0.24, endP.z);
        ghostGroup.add(gBall);
      }
    }

    function buildTrajectoryRibbon(THREE, pts, isWater, isPutt, flight = null) {
      if (!flightGroup || !pts || pts.length < 2 || !THREE.TubeGeometry || !THREE.CatmullRomCurve3) return null;
      clearFlightMeshes();

      const stHit = flight && flight.stadiumHit;
      let colorHex = 0x22d3ee;
      if (isWater) colorHex = 0xfb7185;
      else if (flight && flight.collision) colorHex = 0xf97316;
      else if (flight && (flight.outcome === 'holed' || stHit?.rackClear || (stHit?.multiplier || 1) >= 2)) colorHex = 0xfacc15;
      else if (flight && (flight.lie === 'green' || flight.shapeEval?.passed || stHit?.kind === 'bullseye' || stHit?.kind === 'glass')) colorHex = 0x10f296;

      const radialSegs = 6;
      const carryIdx = (!isPutt && !isWater) ? findCarrySplitIndex(pts, flight) : (pts.length - 1);
      const hasRollTail = !isPutt && !isWater && carryIdx >= 2 && carryIdx <= pts.length - 3;

      const airPts = hasRollTail ? pts.slice(0, carryIdx + 1) : pts;
      const airCurve = new THREE.CatmullRomCurve3(airPts);
      const coreSegs = clamp(airPts.length * 2, 12, 96);
      const haloSegs = Math.max(10, Math.floor(coreSegs * 0.7));

      const coreGeo = new THREE.TubeGeometry(airCurve, coreSegs, isPutt ? 0.055 : 0.115, radialSegs, false);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.96 });
      flightGroup.add(new THREE.Mesh(coreGeo, coreMat));

      const haloGeo = new THREE.TubeGeometry(airCurve, haloSegs, isPutt ? 0.12 : 0.27, radialSegs, false);
      const haloMatOpts = {
        color: colorHex,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      };
      if (THREE.AdditiveBlending !== undefined) haloMatOpts.blending = THREE.AdditiveBlending;
      const haloMat = new THREE.MeshBasicMaterial(haloMatOpts);
      flightGroup.add(new THREE.Mesh(haloGeo, haloMat));

      const coreTotal = coreGeo.index ? coreGeo.index.count : (coreSegs * radialSegs * 6);
      const haloTotal = haloGeo.index ? haloGeo.index.count : (haloSegs * radialSegs * 6);

      // 3D Apex / Shot Outcome Callout Tag at peak of flight arc
      const Effects = getEffects();
      if (Effects && !isPutt && flight && (flight.carryYds > 12 || stHit)) {
        let peakPt = airPts[0];
        for (const p of airPts) {
          if (p.y > peakPt.y) peakPt = p;
        }
        const tagTitle = stHit?.points > 0
          ? `+${stHit.points} PTS`
          : flight.collision
            ? flight.collision.label || 'TREE HIT'
            : `${Math.round(flight.carryYds || 0)}Y CARRY`;
        const tagSub = stHit?.label
          ? stHit.label
          : (flight.apexFt > 0 ? `APEX ${Math.round(flight.apexFt)} FT` : '');
        const accentCss = isWater ? '#fb7185' : colorHex === 0xfacc15 ? '#facc15' : colorHex === 0x10f296 ? '#34d399' : '#22d3ee';
        const sprite = Effects.createFloatingTagSprite(THREE, tagTitle, tagSub, accentCss);
        if (sprite && peakPt) {
          const distScale = clamp((Number(flight.carryYds) || 120) / 145, 0.65, 1.35);
          sprite.scale?.set(15.5 * distScale, 4.4 * distScale, 1);
          sprite.position?.set(peakPt.x, peakPt.y + 4.8 * distScale, peakPt.z);
          flightGroup.add(sprite);
        }
      }

      let tailCurve = null;
      let tailCoreGeo = null;
      let tailHaloGeo = null;
      let tailCoreTotal = 0;
      let tailHaloTotal = 0;
      let tailCoreSegs = 0;
      let tailHaloSegs = 0;
      let pitchMark = null;
      const carryFrac = hasRollTail ? clamp(carryIdx / Math.max(1, pts.length - 1), 0.35, 0.94) : 1.0;

      if (hasRollTail) {
        const tailPts = pts.slice(carryIdx);
        tailCurve = new THREE.CatmullRomCurve3(tailPts);
        tailCoreSegs = clamp(tailPts.length * 2, 8, 48);
        tailHaloSegs = Math.max(6, Math.floor(tailCoreSegs * 0.75));
        tailCoreGeo = new THREE.TubeGeometry(tailCurve, tailCoreSegs, 0.045, radialSegs, false);
        const tailCoreMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });
        flightGroup.add(new THREE.Mesh(tailCoreGeo, tailCoreMat));

        tailHaloGeo = new THREE.TubeGeometry(tailCurve, tailHaloSegs, 0.095, radialSegs, false);
        const tailHaloMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        });
        flightGroup.add(new THREE.Mesh(tailHaloGeo, tailHaloMat));

        tailCoreTotal = tailCoreGeo.index ? tailCoreGeo.index.count : (tailCoreSegs * radialSegs * 6);
        tailHaloTotal = tailHaloGeo.index ? tailHaloGeo.index.count : (tailHaloSegs * radialSegs * 6);

        if (THREE.RingGeometry) {
          const pmGeo = new THREE.RingGeometry(0.18, 0.36, 24);
          pmGeo.rotateX?.(-Math.PI / 2);
          const pmMat = new THREE.MeshBasicMaterial({
            color: 0xa5f3fc,
            transparent: true,
            opacity: 0.88,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          pitchMark = new THREE.Mesh(pmGeo, pmMat);
          const cp = pts[carryIdx];
          pitchMark.position?.set(cp.x, cp.y + 0.06, cp.z);
          flightGroup.add(pitchMark);
        }
      }

      return {
        airCurve,
        tailCurve,
        coreGeo,
        haloGeo,
        coreTotal,
        haloTotal,
        coreSegs,
        haloSegs,
        radialSegs,
        carryFrac,
        tailCoreGeo,
        tailHaloGeo,
        tailCoreTotal,
        tailHaloTotal,
        tailCoreSegs,
        tailHaloSegs,
        pitchMark,
      };
    }

    function createSplashRing(THREE, impactVec) {
      if (!flightGroup || !impactVec || !THREE.RingGeometry) return null;
      const geo = new THREE.RingGeometry(0.35, 0.95, 28);
      geo.rotateX?.(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(geo, mat);
      const surfaceY = currentWaterSurfaceFt / 3.0;
      ring.position?.set(impactVec.x, Math.max(surfaceY, impactVec.y) + 0.08, impactVec.z);
      flightGroup.add(ring);
      return ring;
    }

    function sampleTipAtProgress(fullPts, u) {
      const n = fullPts.length;
      if (u >= 0.999) {
        return { tip: fullPts[n - 1], prev: fullPts[Math.max(0, n - 2)] };
      }
      const scaled = clamp(u, 0.02, 1.0) * (n - 1);
      const idx = Math.floor(scaled);
      const frac = scaled - idx;
      const p0 = fullPts[idx];
      const p1 = fullPts[Math.min(n - 1, idx + 1)];
      if (p0 && p1 && frac > 1e-4) {
        return {
          tip: {
            x: p0.x + (p1.x - p0.x) * frac,
            y: p0.y + (p1.y - p0.y) * frac,
            z: p0.z + (p1.z - p0.z) * frac,
          },
          prev: p0,
        };
      }
      return { tip: p0 || fullPts[0], prev: fullPts[Math.max(0, idx - 1)] };
    }

    function applyAtmosphere(THREE, presetId = activeAtmosphere, hole = currentHole, bounds = null) {
      const Effects = getEffects();
      const preset = Effects ? Effects.resolvePreset(presetId) : {
        id: 'daylight', fogHex: 0x285073, fogNearMin: 185, fogFarBonus: 480,
        sunColorHex: 0xfff1d0, sunIntensity: 1.95, sunDir: [0.58, 0.56, 0.59],
        hemiSkyHex: 0x9bd3ff, hemiGroundHex: 0x264e32, hemiIntensity: 0.95,
        ambientHex: 0xdbeafe, ambientIntensity: 0.36, exposure: 1.15, isNight: false,
      };
      activeAtmosphere = preset.id;

      if (skyDomeObj && typeof skyDomeObj.setPreset === 'function') {
        skyDomeObj.setPreset(preset.id);
      }
      if (scene) {
        if (typeof THREE.Color === 'function' && scene.background && typeof scene.background.setHex === 'function') {
          scene.background.setHex(preset.fogHex);
        }
        if (scene.fog) {
          if (scene.fog.color && typeof scene.fog.color.setHex === 'function') scene.fog.color.setHex(preset.fogHex);
          const holeYds = Number(hole?.yds) || 150;
          scene.fog.near = Math.max(preset.fogNearMin || 185, Math.round(holeYds * 0.42));
          scene.fog.far = Math.max(640, holeYds + (preset.fogFarBonus || 480));
        }
      }
      if (ambientLight) {
        ambientLight.color?.setHex?.(preset.ambientHex);
        ambientLight.intensity = preset.ambientIntensity;
      }
      if (hemiLight) {
        hemiLight.color?.setHex?.(preset.hemiSkyHex);
        hemiLight.groundColor?.setHex?.(preset.hemiGroundHex);
        hemiLight.intensity = preset.hemiIntensity;
      }
      if (sunLight) {
        sunLight.color?.setHex?.(preset.sunColorHex);
        sunLight.intensity = preset.sunIntensity;
        if (Array.isArray(preset.sunDir) && sunLight.position?.set) {
          sunLight.position.set(preset.sunDir[0] * 180, Math.max(25, preset.sunDir[1] * 180), preset.sunDir[2] * 180);
        }
      }
      if (renderer && 'toneMappingExposure' in renderer) {
        renderer.toneMappingExposure = preset.exposure;
      }
      if (Effects && waterMats.length) {
        const curNow = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
        const tSecNow = ambientStartMs ? Math.max(0, (curNow - ambientStartMs) * 0.001) : 0;
        for (const wm of waterMats) {
          Effects.updateAnimatedWaterUniforms(THREE, wm, tSecNow, preset.id);
        }
      }
      if (holeGroup && hole && Effects) {
        const needFlood = Boolean(preset.isNight || hole.theme === 'neon_stadium');
        if (needFlood && !floodlightsGroup) {
          const b = bounds || computeTerrainBounds(hole);
          floodlightsGroup = Effects.createStadiumFloodlights(THREE, hole, b, sampleHeightFt, toThreeSceneCoords);
          if (floodlightsGroup) holeGroup.add(floodlightsGroup);
        } else if (!needFlood && floodlightsGroup) {
          removeAndDisposeNode(holeGroup, floodlightsGroup);
          floodlightsGroup = null;
        }
      }
      return activeAtmosphere;
    }

    function updateSceneAnimations(nowMs) {
      const THREE = getTHREE();
      if (!THREE || !mounted || disposed || contextLost) return;
      if (!ambientStartMs) {
        ambientStartMs = nowMs;
        ambientLastMs = nowMs;
      }
      const tSec = Math.max(0, (nowMs - ambientStartMs) * 0.001);
      const dtSec = clamp((nowMs - ambientLastMs) * 0.001, 0, 0.08);
      ambientLastMs = nowMs;

      if (skyDomeObj) skyDomeObj.update(tSec);
      const Effects = getEffects();
      if (Effects && waterMats.length) {
        for (const wm of waterMats) Effects.updateAnimatedWaterUniforms(THREE, wm, tSec);
      }
      if (windMotes) windMotes.update(dtSec, tSec);
      if (flagClothObj && flagClothObj.geo && flagClothObj.geo.attributes?.position) {
        const pos = flagClothObj.geo.attributes.position;
        const { baseX, baseY, baseZ, windMph } = flagClothObj;
        const amp = clamp(windMph / 18, 0.08, 0.28);
        const freq = clamp(2.8 + windMph * 0.35, 3.0, 9.0);
        for (let i = 0; i < pos.count; i += 1) {
          const u = clamp(baseX[i] / 1.42, 0, 1);
          const wave = Math.sin(u * 6.2 - tSec * freq) * amp * u;
          const flutter = Math.cos(u * 9.0 - tSec * (freq * 1.4) + baseY[i] * 3.0) * (amp * 0.25) * u;
          pos.setZ(i, baseZ[i] + wave + flutter);
        }
        pos.needsUpdate = true;
      }
      if (breakBeadsMeta && greenGridGroup && greenGridGroup.visible && breakBeadsMeta.attr) {
        const { attr, segs } = breakBeadsMeta;
        const arr = attr.array;
        for (let i = 0; i < segs.length; i += 1) {
          const s = segs[i];
          const u = (s.phase + tSec * s.speed) % 1.0;
          arr[i * 3] = s.ax + (s.bx - s.ax) * u;
          arr[i * 3 + 1] = s.ay + (s.by - s.ay) * u;
          arr[i * 3 + 2] = s.az + (s.bz - s.az) * u;
        }
        attr.needsUpdate = true;
      }
      if (stadiumRefs && stadiumRefs.bonusBeacon) {
        const b = stadiumRefs.bonusBeacon;
        const baseY = b.userData?.baseY ?? (b.position?.y || 1.8);
        if (b.position) b.position.y = baseY + Math.sin(tSec * 3.2) * 0.45;
        if (b.material) b.material.opacity = 0.65 + 0.30 * Math.sin(tSec * 4.5);
      }
      if (fxManager) fxManager.update(dtSec);
    }

    function stopAmbientLoop() {
      ambientRafId = cancelRaf(ambientRafId);
    }

    function startAmbientLoop() {
      if (
        ambientRafId !== null
        || !mounted
        || disposed
        || contextLost
        || typeof requestAnimationFrame !== 'function'
        || typeof document === 'undefined'
        || prefersReducedMotion()
      ) {
        return;
      }
      ambientStartMs = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      ambientLastMs = ambientStartMs;
      const tick = (now) => {
        ambientRafId = null;
        if (!mounted || disposed || contextLost) return;
        const hidden = typeof document !== 'undefined' && document.hidden;
        if (!hidden) {
          updateSceneAnimations(now || Date.now());
          if (!flightAnimActive && !flyoverActive && camTransRafId === null) {
            renderFrame();
          }
        } else {
          ambientLastMs = now || Date.now();
        }
        ambientRafId = requestAnimationFrame(tick);
      };
      ambientRafId = requestAnimationFrame(tick);
    }

    function mount(canvasArg) {
      if (disposed) return false;
      if (mounted) return true;
      const THREE = getTHREE();
      const cvs = canvasArg || targetCanvas;
      if (!THREE || !THREE.WebGLRenderer || !cvs) return false;
      if (typeof document !== 'undefined' && !isWebGLAvailable()) return false;

      targetCanvas = cvs;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas: targetCanvas,
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        });
      } catch (_) {
        renderer = null;
        return false;
      }

      currentDpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
      if (typeof renderer.setPixelRatio === 'function') {
        renderer.setPixelRatio(currentDpr);
      }
      if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      }
      if (THREE.ACESFilmicToneMapping && 'toneMapping' in renderer) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
      }
      if (renderer.shadowMap) {
        renderer.shadowMap.enabled = true;
        if (THREE.PCFSoftShadowMap) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }

      scene = new THREE.Scene();
      if (typeof THREE.Color === 'function') {
        scene.background = new THREE.Color(0x285073);
      }
      if (typeof THREE.Fog === 'function') {
        scene.fog = new THREE.Fog(0x285073, 185, 620);
      }
      skyGroup = buildSkyGroup(THREE);
      scene.add(skyGroup);

      const w = targetCanvas.clientWidth > 0 ? targetCanvas.clientWidth : (targetCanvas.width || 640);
      const h = targetCanvas.clientHeight > 0 ? targetCanvas.clientHeight : (targetCanvas.height || 360);
      lastLogicalW = w;
      lastLogicalH = h;
      hasSizedRenderer = true;
      camera = new THREE.PerspectiveCamera(48, w / Math.max(1, h), 0.5, 1600);
      if (typeof renderer.setSize === 'function') {
        renderer.setSize(w, h, false);
      }

      if (typeof THREE.AmbientLight === 'function') {
        ambientLight = new THREE.AmbientLight(0xdbeafe, 0.36);
        scene.add(ambientLight);
      }
      if (typeof THREE.HemisphereLight === 'function') {
        hemiLight = new THREE.HemisphereLight(0x9bd3ff, 0x264e32, 0.95);
        scene.add(hemiLight);
      }
      if (typeof THREE.DirectionalLight === 'function') {
        const sun = new THREE.DirectionalLight(0xfff1d0, 1.95);
        sun.position?.set(110, 135, 75);
        sun.castShadow = true;
        if (sun.shadow) {
          if (sun.shadow.mapSize && typeof sun.shadow.mapSize.set === 'function') {
            sun.shadow.mapSize.set(2048, 2048);
          }
          if ('bias' in sun.shadow) sun.shadow.bias = -0.0005;
        }
        scene.add(sun);
        if (sun.target) scene.add(sun.target);
        sunLight = sun;
      }

      if (typeof THREE.OrbitControls === 'function') {
        try {
          controls = new THREE.OrbitControls(camera, renderer.domElement || targetCanvas);
          controls.enableDamping = true;
          controls.dampingFactor = 0.08;
          controls.maxPolarAngle = Math.PI * 0.47;
          controls.minDistance = 4;
          controls.maxDistance = 680;
          if (typeof controls.addEventListener === 'function') {
            onControlsChange = () => {
              if (!flightAnimActive && !flyoverActive && !suppressControlsChange && camTransRafId === null) requestRender();
            };
            onControlsStart = () => {
              camTransRafId = cancelRaf(camTransRafId);
              cancelFlyover(true);
            };
            controls.addEventListener('change', onControlsChange);
            controls.addEventListener('start', onControlsStart);
          }
        } catch (_) {
          controls = null;
        }
      }

      if (typeof targetCanvas.addEventListener === 'function') {
        onContextLost = (e) => {
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          contextLost = true;
          cancelReplay();
          const pendingFlight = activeFlightRef;
          const pendingCb = activeFlightCb;
          stopAmbientLoop();
          cancelAllAnimations();
          pendingCb?.(pendingFlight);
        };
        onContextRestored = () => {
          contextLost = false;
          if (currentHole) {
            const holeToReload = currentHole;
            currentHole = null;
            loadHole(holeToReload, lastGameState);
          } else {
            startAmbientLoop();
          }
          if (lastGameState) {
            syncState(lastGameState);
          } else {
            renderFrame();
          }
        };
        targetCanvas.addEventListener('webglcontextlost', onContextLost, false);
        targetCanvas.addEventListener('webglcontextrestored', onContextRestored, false);

        onPointerDown = (ev) => {
          if (!ev || (ev.button !== undefined && ev.button !== 0)) return;
          ptrDownPos = { x: Number(ev.clientX) || 0, y: Number(ev.clientY) || 0, pointerId: ev.pointerId };
        };
        onPointerUp = (ev) => {
          if (!ptrDownPos || !ev || (ev.button !== undefined && ev.button !== 0)) {
            if (!ev || ev.pointerId === undefined || ptrDownPos?.pointerId === ev.pointerId) ptrDownPos = null;
            return;
          }
          if (ptrDownPos.pointerId !== undefined && ev.pointerId !== undefined && ev.pointerId !== ptrDownPos.pointerId) {
            return;
          }
          if (!onCourseClickCb || !currentHole || flightAnimActive) {
            ptrDownPos = null;
            return;
          }
          const dx = (Number(ev.clientX) || 0) - ptrDownPos.x;
          const dy = (Number(ev.clientY) || 0) - ptrDownPos.y;
          ptrDownPos = null;
          if (Math.hypot(dx, dy) > 5.5) return; // Dragged camera (OrbitControls), not a click-to-aim tap
          const rect = typeof targetCanvas.getBoundingClientRect === 'function' ? targetCanvas.getBoundingClientRect() : null;
          const w = Math.max(1, Number(rect?.width) || targetCanvas.clientWidth || lastLogicalW || 640);
          const h = Math.max(1, Number(rect?.height) || targetCanvas.clientHeight || lastLogicalH || 360);
          const left = Number(rect?.left) || 0;
          const top = Number(rect?.top) || 0;
          const ndcX = (((Number(ev.clientX) || 0) - left) / w) * 2 - 1;
          const ndcY = -(((Number(ev.clientY) || 0) - top) / h) * 2 + 1;
          const hit = pickWorldPoint(ndcX, ndcY);
          if (hit) {
            try { onCourseClickCb(hit); } catch (_) {}
          }
        };
        onPointerCancel = () => {
          ptrDownPos = null;
        };
        targetCanvas.addEventListener('pointerdown', onPointerDown, false);
        targetCanvas.addEventListener('pointerup', onPointerUp, false);
        targetCanvas.addEventListener('pointercancel', onPointerCancel, false);
      }

      mounted = true;
      if (currentHole) {
        const pending = currentHole;
        currentHole = null;
        loadHole(pending, lastGameState);
      }
      startAmbientLoop();
      return true;
    }

    function loadHole(holeOrIdx, gameState = null) {
      if (replay && !replay.switching) abandonReplay();
      const prevCourseId = currentCourseId;
      if (gameState && gameState.courseId) {
        currentCourseId = gameState.courseId;
      }
      if (currentCourseId !== prevCourseId) {
        userTouchedAtmosphere = false;
      }
      const hole = resolveHole(holeOrIdx, gameState);
      if (!hole) return false;
      currentHole = hole;
      if (gameState) lastGameState = gameState;

      if (!mounted || disposed || !scene) return false;
      const THREE = getTHREE();
      if (!THREE) return false;

      cancelAllAnimations();
      if (fxManager) fxManager.clear();
      removeAndDisposeNode(scene, holeGroup);
      removeAndDisposeNode(scene, dynamicGroup);
      removeAndDisposeNode(scene, flightGroup);
      removeAndDisposeNode(scene, fxGroup);
      ballMesh = null;
      shadowMesh = null;
      aimLine = null;
      aimReticleGroup = null;
      lastReticleSig = null;
      lastAimFramingSig = null;
      terrainMeshRef = null;
      waterMeshesRef = [];
      gimmeMesh = null;
      greenGridGroup = null;
      ghostGroup = null;
      floodlightsGroup = null;
      windMotes = null;
      flagClothObj = null;
      breakBeadsMeta = null;
      stadiumRefs = null;
      waterMats = [];
      teeMarkers = [];
      currentGimmeFt = null;
      renderedFlightRef = null;
      renderedGhostRef = null;

      const holes = getHolesForState(gameState);
      const foundIdx = holes.findIndex((h) => h.id === hole.id);
      currentHoleIdx = foundIdx >= 0
        ? foundIdx
        : (typeof gameState?.holeIdx === 'number' ? gameState.holeIdx : (typeof holeOrIdx === 'number' ? holeOrIdx : -1));

      if (controls) {
        controls.maxDistance = Math.max(680, (hole.yds || 150) + 280);
      }

      holeGroup = new THREE.Group();
      dynamicGroup = new THREE.Group();
      ghostGroup = new THREE.Group();
      flightGroup = new THREE.Group();
      fxGroup = new THREE.Group();
      scene.add(holeGroup);
      scene.add(dynamicGroup);
      dynamicGroup.add(ghostGroup);
      scene.add(flightGroup);
      scene.add(fxGroup);

      const Effects = getEffects();
      fxManager = Effects ? Effects.createParticleFxManager(THREE, fxGroup) : null;

      const bounds = computeTerrainBounds(hole);
      const targetAtmo = userTouchedAtmosphere
        ? userAtmosphere
        : (hole.defaultAtmosphere || (hole.theme === 'neon_stadium' ? 'night' : userAtmosphere));

      if (sunLight) {
        const halfW = Math.max(80, Math.max(Math.abs(bounds.minX), Math.abs(bounds.maxX)) + 20);
        const halfD = Math.max(80, (bounds.maxY - bounds.minY) * 0.55 + 20);
        const midZ = -(bounds.minY + bounds.maxY) * 0.5;
        sunLight.position?.set(110, 145, midZ + 75);
        if (sunLight.target?.position) {
          sunLight.target.position.set(0, 0, midZ);
          sunLight.target.updateMatrixWorld?.();
        }
        if (sunLight.shadow && sunLight.shadow.camera) {
          const cam = sunLight.shadow.camera;
          cam.left = -halfW;
          cam.right = halfW;
          cam.top = halfD;
          cam.bottom = -halfD;
          cam.near = 10;
          cam.far = Math.max(450, halfD * 2 + 260);
          cam.updateProjectionMatrix?.();
        }
      }
      applyAtmosphere(THREE, targetAtmo, hole, bounds);

      terrainMeshRef = buildTerrainMesh(THREE, hole, bounds);
      holeGroup.add(terrainMeshRef);
      waterMeshesRef = [];
      for (const wm of buildWaterMeshes(THREE, hole, bounds)) {
        waterMeshesRef.push(wm);
        holeGroup.add(wm);
      }
      const skirtMesh = buildHorizonSkirt(THREE, hole);
      if (skirtMesh) holeGroup.add(skirtMesh);
      const foothills = buildSonomaFoothills(THREE, hole);
      if (foothills) holeGroup.add(foothills);
      holeGroup.add(buildGreenAndPin(THREE, hole));
      greenGridGroup = buildGreenSlopeGrid(THREE, hole);
      if (greenGridGroup) holeGroup.add(greenGridGroup);
      const teeBoxes = buildTeeBoxes(THREE, hole);
      if (teeBoxes) holeGroup.add(teeBoxes);
      const landmarks = buildLandmarks(THREE, hole);
      if (landmarks) holeGroup.add(landmarks);
      const stadiumProps = buildStadiumProps(THREE, hole, gameState || lastGameState);
      if (stadiumProps) holeGroup.add(stadiumProps);
      const shapeGuide = buildShapeGuide(THREE, hole, (gameState || lastGameState)?.handedness || 'RH');
      if (shapeGuide) holeGroup.add(shapeGuide);
      const nativeUnderstory = buildNativeUnderstory(THREE, hole);
      if (nativeUnderstory) holeGroup.add(nativeUnderstory);
      for (const tm of buildTreeInstancedMeshes(THREE, hole)) {
        holeGroup.add(tm);
      }
      if (Effects && !hole.stadiumArena) {
        windMotes = Effects.createWindParticles(
          THREE,
          bounds,
          hole.windVecX || 0.5,
          hole.windVecY || 0.5,
          hole.windMph || 6,
          activeAtmosphere === 'night'
        );
        if (windMotes && windMotes.mesh) holeGroup.add(windMotes.mesh);
      }

      const stateForHole = gameState || lastGameState;
      greenGridUserOverride = null;
      greenGridAutoVisible = Boolean(cameraMode === 'pin' || stateForHole?.lie === 'green');
      updateGreenGridVisibility();
      const gimmeFt = stateForHole && typeof stateForHole.gimmeFt === 'number' ? stateForHole.gimmeFt : 8;
      rebuildGimmeTorus(gimmeFt);
      updateGhostFlight(THREE, stateForHole);
      updateBallAndAim(hole, stateForHole);
      applyCameraFraming(cameraMode, stateForHole?.ballPos);
      lastFramedBallSig = stateForHole?.ballPos ? `${stateForHole.ballPos.x},${stateForHole.ballPos.y}` : '0,0';
      lastAimFramingSig = `${Number(stateForHole?.aimOffsetDeg) || 0}|${stateForHole?.aimTarget?.x ?? ''}|${stateForHole?.aimTarget?.y ?? ''}`;
      startAmbientLoop();
      renderFrame();
      return true;
    }

    function syncState(gameState) {
      if (!gameState || typeof gameState !== 'object') return false;
      if (replay && !replay.switching) {
        replay.pendingState = gameState;
        return true;
      }
      lastGameState = gameState;
      if (!mounted || disposed || !scene) return false;
      const THREE = getTHREE();

      const holes = getHolesForState(gameState);
      const hasIdx = typeof gameState.holeIdx === 'number';
      const courseSwitched = Boolean(gameState.courseId && currentCourseId && gameState.courseId !== currentCourseId);
      if (!currentHole || courseSwitched || (hasIdx && holes.length && currentHoleIdx >= 0 && gameState.holeIdx !== currentHoleIdx)) {
        loadHole(hasIdx ? gameState.holeIdx : 0, gameState);
      }

      if (typeof gameState.gimmeFt === 'number') {
        rebuildGimmeTorus(gameState.gimmeFt);
      }
      // While the result is on screen, leave the ball where it landed. Anything the player does next
      // (a new aim, a drop, a tee or player change) moves on at once.
      if (dwellTimer !== null) {
        if (gameState.lastFlight !== dwellFlightRef) clearDwell();
        else {
          if (dwellSig === null) dwellSig = turnSig(gameState);
          if (dwellSig === turnSig(gameState)) {
            renderFrame();
            return true;
          }
          settleDwell(true);
        }
      }
      greenGridAutoVisible = Boolean(cameraMode === 'pin' || gameState.lie === 'green');
      updateGreenGridVisibility();

      const hasStaleClearedFlight = !gameState.lastFlight && (flightAnimActive || renderedFlightRef !== null);
      const switchedActiveFlight = Boolean(flightAnimActive && activeFlightRef && gameState.lastFlight !== activeFlightRef);
      if (hasStaleClearedFlight || switchedActiveFlight) {
        const hadActiveAnim = flightAnimActive || camTransRafId !== null;
        flightRafId = cancelRaf(flightRafId);
        splashRafId = cancelRaf(splashRafId);
        camTransRafId = cancelRaf(camTransRafId);
        flightAnimActive = false;
        activeFlightRef = null;
        activeFlightCb = null;
        if (!gameState.lastFlight) {
          clearFlightMeshes();
          renderedFlightRef = null;
          if ((hadActiveAnim || !lastFramedBallSig) && !flyoverActive) {
            applyCameraFraming(cameraMode, gameState.ballPos);
            lastFramedBallSig = gameState.ballPos ? `${gameState.ballPos.x},${gameState.ballPos.y}` : '0,0';
          }
        }
      }

      if (!flightAnimActive) {
        updateBallAndAim(currentHole, gameState);
        if (THREE) updateGhostFlight(THREE, gameState);
      }
      if (stadiumRefs && gameState.stadium) {
        const shSet = new Set(Array.isArray(gameState.stadium.shatteredIds) ? gameState.stadium.shatteredIds : []);
        stadiumRefs.glassPanes.forEach((paneGrp, winId) => {
          paneGrp.visible = !shSet.has(winId);
        });
        if (stadiumRefs.bonusBeacon && Array.isArray(stadiumRefs.bullseyeList)) {
          const b = stadiumRefs.bullseyeList[gameState.stadium.bonusTargetIdx];
          if (b && currentHole) {
            const gFt = sampleHeightFt(currentHole, b.x, b.y);
            const tv = toThreeSceneCoords(b.y, gFt + 0.18, b.x);
            stadiumRefs.bonusBeacon.position?.set(tv.x, tv.y + 1.8, tv.z);
            if (stadiumRefs.bonusBeacon.userData) {
              stadiumRefs.bonusBeacon.userData.baseY = tv.y + 1.8;
            }
          }
        }
      }

      const keepShapeTeeView = Boolean(currentHole?.shapeChallenge && gameState.lastFlight?.shapeEval && cameraMode === 'tee');
      const ballSig = gameState.ballPos ? `${gameState.ballPos.x},${gameState.ballPos.y}` : '0,0';
      const aimFramingSig = `${Number(gameState.aimOffsetDeg) || 0}|${gameState.aimTarget?.x ?? ''}|${gameState.aimTarget?.y ?? ''}`;
      const ballChanged = ballSig !== lastFramedBallSig;
      const aimChanged = aimFramingSig !== lastAimFramingSig;
      if ((ballChanged || (aimChanged && (cameraMode === 'tee' || cameraMode === 'broadcast'))) && !flightAnimActive && !flyoverActive && !keepShapeTeeView) {
        camTransRafId = cancelRaf(camTransRafId);
        lastFramedBallSig = ballSig;
        lastAimFramingSig = aimFramingSig;
        applyCameraFraming(cameraMode, gameState.ballPos);
      } else {
        lastAimFramingSig = aimFramingSig;
      }

      const fl = gameState.lastFlight;
      if (fl && !flightAnimActive && fl !== renderedFlightRef && (fl.holeIdx === undefined || fl.holeIdx === currentHoleIdx)) {
        const pts = THREE ? extractCurvePoints(THREE, fl) : [];
        if (THREE && pts.length >= 2) {
          // A flight drawn here (not animated) belongs to an earlier turn: show it faded.
          if (gameState.lie === 'holed' || (currentHole.shapeChallenge && fl.shapeEval)) buildTrajectoryRibbon(THREE, pts, fl.outcome === 'water', Boolean(fl.isPutt), fl);
          else buildFadedTrail(THREE, pts, fl, gameState);
          renderedFlightRef = fl;
        }
      } else if (!fl && !flightAnimActive && renderedFlightRef) {
        clearFlightMeshes();
        renderedFlightRef = null;
      }

      renderFrame();
      return true;
    }

    /** Thin, translucent tracer plus a landing ring: context for the next turn that stays out of the way. */
    function buildFadedTrail(THREE, pts, flight, gameState) {
      if (!flightGroup || !pts || pts.length < 2 || !THREE.TubeGeometry || !THREE.CatmullRomCurve3) return false;
      clearFlightMeshes();
      const color = flight.outcome === 'water'
        ? 0xfb7185
        : (/^#[0-9a-f]{6}$/i.test(String(flight.playerColor || '')) ? parseInt(flight.playerColor.slice(1), 16) : 0x22d3ee);
      const ball = gameState?.lie === 'holed' ? null : gameState?.ballPos;
      const pose = ball && currentHole ? computeCameraFraming(cameraMode, ball) : null;
      // Drop whatever part of the old tracer would pass close to the new camera and fill the screen.
      let seen = pts;
      if (pose) {
        const c = pose.camPos;
        const far = pts[pts.length - 1];
        const clear = Math.min(44, 0.6 * Math.hypot(far.x - c.x, far.y - c.y, far.z - c.z));
        seen = pts.filter((p) => Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) > clear);
      }
      const material = (opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
      if (seen.length >= 2) {
        const segs = clamp(seen.length * 2, 10, 96);
        const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seen), segs, flight.isPutt ? 0.04 : 0.09, 5, false);
        flightGroup.add(new THREE.Mesh(geo, material(0.55)));
      }
      const end = pts[pts.length - 1];
      const ballV = ball ? toThreeSceneCoords(ball.y, 0, ball.x) : null;
      const underBall = ballV && Math.hypot(end.x - ballV.x, end.z - ballV.z) < 2.5;
      if (THREE.RingGeometry && !underBall) {
        // Sized by distance from the new camera, so the marker still reads at the far end of a hole.
        const far = pose ? Math.hypot(end.x - pose.camPos.x, end.z - pose.camPos.z) : 0;
        const outer = flight.isPutt ? 0.34 : clamp(far * 0.03, 1.25, 4);
        const geo = new THREE.RingGeometry(outer * 0.62, outer, 32);
        geo.rotateX?.(-Math.PI / 2);
        const mat = material(0.8);
        if (THREE.DoubleSide !== undefined) mat.side = THREE.DoubleSide;
        const ring = new THREE.Mesh(geo, mat);
        ring.position?.set(end.x, end.y + 0.25, end.z);
        flightGroup.add(ring);
      }
      return true;
    }

    /** The result has been read: move the ball, aim and camera on to the next turn. */
    function settleDwell(moveCamera = true) {
      if (dwellTimer === null) return false;
      const flight = dwellFlightRef;
      const done = dwellSettleCb;
      clearDwell();
      if (!mounted || disposed) return false;
      const THREE = getTHREE();
      const gs = lastGameState;
      if (gs && currentHole) {
        updateBallAndAim(currentHole, gs);
        if (gs.ballPos) lastFramedBallSig = `${gs.ballPos.x},${gs.ballPos.y}`;
        if (THREE) updateGhostFlight(THREE, gs);
        const skipTurn = gs.gameMode === 'ctp' || gs.lie === 'holed' || Boolean(currentHole.shapeChallenge && flight?.shapeEval);
        const pts = THREE && flight && !skipTurn ? extractCurvePoints(THREE, flight) : [];
        if (pts.length >= 2) buildFadedTrail(THREE, pts, flight, gs);
        if (moveCamera && !skipTurn && cameraMode !== 'pin' && gs.ballPos && !flyoverActive) {
          const dest = computeCameraFraming(cameraMode, gs.ballPos);
          if (dest) animateCameraOrbitTransition(dest, { holdMs: 0 });
        }
      }
      renderFrame();
      done?.(flight);
      return true;
    }

    function turnSig(gs) {
      return [gs.holeIdx, gs.strokeNum, gs.lie, gs.activePlayerIdx, gs.ballPos?.x, gs.ballPos?.y, gs.teePreset,
        gs.aimOffsetDeg, gs.aimTarget?.x, gs.aimTarget?.y].join('|');
    }

    function startDwell(flight, ms, done) {
      clearDwell();
      // Under reduced motion the new turn may not have been synced yet; it is then read on the first sync.
      if (lastGameState?.lastFlight === flight) dwellSig = turnSig(lastGameState);
      dwellFlightRef = flight;
      dwellSettleCb = done;
      dwellTimer = setTimeout(() => settleDwell(true), ms);
    }

    function readPose() {
      const c = camera?.position;
      const t = controls?.target;
      if (!c) return null;
      return {
        camPos: { x: Number(c.x) || 0, y: Number(c.y) || 0, z: Number(c.z) || 0 },
        targetPos: t ? { x: Number(t.x) || 0, y: Number(t.y) || 0, z: Number(t.z) || 0 } : null,
      };
    }

    function setLiveExtrasVisible(visible) {
      if (ghostGroup) ghostGroup.visible = visible;
      if (aimReticleGroup) aimReticleGroup.visible = visible;
      if (aimLine && !visible) aimLine.visible = false;
    }

    function abandonReplay() {
      const s = replay;
      if (!s) return null;
      replay = null;
      cameraMode = s.mode;
      replayRafId = cancelRaf(replayRafId);
      if (replayTimer !== null) clearTimeout(replayTimer);
      replayTimer = null;
      setLiveExtrasVisible(true);
      return s;
    }

    /** Put the current turn back exactly as it was before the replay. */
    function restoreReplay() {
      const s = replay;
      if (!s) return false;
      cancelAllAnimations();
      abandonReplay();
      const gs = s.pendingState || s.gameState;
      if (!mounted || disposed) return false;
      if (s.switched && s.hole) {
        currentCourseId = s.courseId;
        loadHole(s.hole, gs);
      } else {
        clearFlightMeshes();
        renderedFlightRef = null;
      }
      lastGameState = gs;
      lastReticleSig = null;
      lastFramedBallSig = s.ballSig;
      lastAimFramingSig = s.aimSig;
      greenGridUserOverride = s.gridOverride;
      if (gs) {
        updateBallAndAim(currentHole, gs);
        syncState(gs);
      }
      camTransRafId = cancelRaf(camTransRafId);
      if (s.pose?.targetPos) setCameraPose(s.pose.camPos, s.pose.targetPos);
      updateGreenGridVisibility();
      renderFrame();
      return true;
    }

    function cancelReplay() {
      const done = replay?.done;
      if (!restoreReplay()) return false;
      done?.(false);
      return true;
    }

    /** After the flight: circle the landing spot, then hand the screen back. */
    function replayLandingView(flight, pts) {
      if (!replay) return;
      const end = pts[pts.length - 1];
      const start = pts[0];
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      const len = Math.max(0.5, Math.hypot(dx, dz));
      const radius = flight.isPutt ? 5 : clamp(len * 0.14, 11, 20);
      const lift = flight.isPutt ? 2.6 : radius * 0.52;
      const az0 = Math.atan2(-dx / len, -dz / len) + 0.35;
      const pose = (u) => {
        const az = az0 + u * 1.15;
        setCameraPose(
          { x: end.x + Math.sin(az) * radius, y: end.y + lift, z: end.z + Math.cos(az) * radius },
          { x: end.x, y: end.y + 0.4, z: end.z },
        );
        renderFrame();
      };
      const finish = () => {
        const done = replay?.done;
        if (restoreReplay()) done?.(true);
      };
      if (typeof requestAnimationFrame !== 'function' || prefersReducedMotion()) {
        pose(0.5);
        replayTimer = setTimeout(finish, 2800);
        return;
      }
      const now = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
      const t0 = now();
      const step = (ts) => {
        if (!replay || !mounted || disposed || contextLost) return;
        const u = clamp(((ts || now()) - t0) / 2600, 0, 1);
        pose(u);
        if (u < 1) replayRafId = requestAnimationFrame(step);
        else {
          replayRafId = null;
          replayTimer = setTimeout(finish, 700);
        }
      };
      replayRafId = requestAnimationFrame(step);
    }

    /**
     * Play the recorded shot again (chase camera, then a look at where it finished), whatever hole is on
     * screen now. `record` = `state.lastShot`. The live view is restored afterwards; `onDone` then fires.
     */
    function replayFlight(record, onDone) {
      const flight = record?.flight;
      const hole = record?.hole;
      const THREE = getTHREE();
      if (!mounted || disposed || !scene || !THREE || !flight || !hole || !currentHole) return false;
      cancelReplay();
      // Skipping the hold: the view to come back to is the next turn's, not the result's.
      settleDwell(true);
      const pose = camTransRafId !== null && camTransDest ? camTransDest : readPose();
      cancelAllAnimations();
      const sameHole = currentHole.id === hole.id && currentCourseId === record.courseId
        && currentHole.green?.cx === hole.green?.cx && currentHole.green?.cy === hole.green?.cy;
      replay = {
        done: typeof onDone === 'function' ? onDone : null,
        gameState: lastGameState,
        pendingState: null,
        hole: currentHole,
        courseId: currentCourseId,
        mode: cameraMode,
        pose,
        ballSig: lastFramedBallSig,
        aimSig: lastAimFramingSig,
        gridOverride: greenGridUserOverride,
        switched: !sameHole,
        switching: true,
      };
      const view = {
        courseId: record.courseId,
        holeIdx: record.holeIdx,
        ballPos: flight.from,
        lie: Math.hypot(flight.from?.x || 0, flight.from?.y || 0) < 40 ? 'tee' : 'fairway',
        gimmeFt: record.gimmeFt,
        gameMode: record.mode,
        aimOffsetDeg: 0,
        aimTarget: null,
        ghostFlight: null,
        lastFlight: null,
        stadium: replay.gameState?.stadium,
      };
      cameraMode = 'chase';
      if (!sameHole) {
        currentCourseId = record.courseId;
        loadHole(hole, view);
      } else {
        clearFlightMeshes();
        renderedFlightRef = null;
        lastGameState = view;
        updateBallAndAim(currentHole, view);
      }
      replay.switching = false;
      setLiveExtrasVisible(false);
      const pts = extractCurvePoints(THREE, flight);
      if (pts.length < 2) {
        cancelReplay();
        return false;
      }
      applyCameraFraming('chase', flight.from);
      lastFramedBallSig = `${flight.from?.x},${flight.from?.y}`;
      animateFlight(flight, () => replayLandingView(flight, pts), { replay: true });
      return true;
    }

    function animateFlight(flight, onDone, opts = {}) {
      const isReplay = Boolean(opts.replay);
      const dwellMs = isReplay ? 0 : Math.max(0, Number(opts.dwellMs) || 0);
      const onSettle = typeof opts.onSettle === 'function' ? opts.onSettle : null;
      // A real shot always wins over a replay.
      if (replay && !isReplay) cancelReplay();
      const cb = typeof onDone === 'function' ? onDone : null;
      if (!mounted || disposed || !scene || !flight) {
        cb?.(flight);
        return false;
      }
      if (typeof flight.holeIdx === 'number' && currentHoleIdx >= 0 && flight.holeIdx !== currentHoleIdx) {
        cb?.(flight);
        return false;
      }
      const THREE = getTHREE();
      if (!THREE) {
        cb?.(flight);
        return false;
      }

      const fullPts = extractCurvePoints(THREE, flight);
      if (fullPts.length < 2) {
        cb?.(flight);
        return false;
      }

      const skippedDwell = dwellTimer !== null;
      const wasBusy = flightAnimActive || camTransRafId !== null || skippedDwell;
      cancelAllAnimations();
      // Skipped ahead mid-hold: the aim line still belongs to the shot before; move it to this one.
      if (skippedDwell && lastGameState && flight.from) updateBallAndAim(currentHole, { ...lastGameState, ballPos: flight.from });
      if (flight.from && Number.isFinite(flight.from.x) && Number.isFinite(flight.from.y)) {
        const fromSig = `${flight.from.x},${flight.from.y}`;
        if (wasBusy || lastFramedBallSig !== fromSig) {
          applyCameraFraming(cameraMode, flight.from);
          lastFramedBallSig = fromSig;
        }
      }
      flightAnimActive = true;
      renderedFlightRef = flight;
      activeFlightRef = flight;
      activeFlightCb = cb;
      const isWater = flight.outcome === 'water';
      const isPutt = Boolean(flight.isPutt);
      ensureDynamicMarkers(THREE);
      const ribbon = buildTrajectoryRibbon(THREE, fullPts, isWater, isPutt, flight);
      if (isReplay) replayTubes = slimmableTubes(ribbon);
      const startPt0 = fullPts[0];
      const noMotion = prefersReducedMotion();
      if (fxManager && startPt0 && !isPutt && !noMotion) {
        fxManager.emitDivot(startPt0, lastGameState?.lie || 'fairway');
      }
      try {
        if (!isReplay) onFlightEventCb?.({
          type: 'impact',
          shotId: flight.shotId,
          club: flight.club,
          ballSpeed: flight.ballSpeed,
          strikeLocation: flight.strikeLocation,
        });
      } catch (_) {}

      const emitLandingEffects = () => {
        const endPt = fullPts[fullPts.length - 1];
        if (fxManager && endPt && !noMotion) {
          if (isWater) {
            fxManager.emitWaterPlume(endPt, currentWaterSurfaceFt / 3.0);
          } else if (flight.lie === 'bunker') {
            fxManager.emitSandBurst(endPt);
          } else if (
            flight.outcome === 'holed'
            || flight.stadiumHit?.bullseye
            || flight.stadiumHit?.rackClear
            || flight.shapeEval?.passed
          ) {
            fxManager.emitCelebration(endPt);
          }
        }
        try {
          onFlightEventCb?.({
            type: 'landing',
            outcome: flight.outcome,
            lie: flight.lie,
            stadiumHit: flight.stadiumHit,
            isWater,
            isPutt,
          });
        } catch (_) {}
      };

      const finishFlight = () => {
        if (ribbon) {
          ribbon.coreGeo?.setDrawRange?.(0, ribbon.coreTotal);
          ribbon.haloGeo?.setDrawRange?.(0, ribbon.haloTotal);
          ribbon.tailCoreGeo?.setDrawRange?.(0, ribbon.tailCoreTotal);
          ribbon.tailHaloGeo?.setDrawRange?.(0, ribbon.tailHaloTotal);
          if (ribbon.pitchMark) ribbon.pitchMark.visible = true;
        }
        if (isWater) {
          createSplashRing(THREE, fullPts[fullPts.length - 1]);
        }
        emitLandingEffects();
        const hold = dwellMs > 0 && Boolean(lastGameState);
        if (lastGameState && !hold && !isReplay) {
          updateBallAndAim(currentHole, lastGameState);
        }
        flightAnimActive = false;
        const skipPostTurn = hold || isReplay || lastGameState?.gameMode === 'ctp' || lastGameState?.lie === 'holed' || flight.outcome === 'holed';
        if (!skipPostTurn && cameraMode !== 'pin' && lastGameState?.ballPos) {
          applyCameraFraming(cameraMode, lastGameState.ballPos);
        }
        // While holding, leave the frame marked as the shot's start so any later sync moves to the next ball.
        const framedBall = hold ? flight.from : (flight.to || lastGameState?.ballPos);
        if (framedBall) {
          lastFramedBallSig = `${framedBall.x},${framedBall.y}`;
        }
        activeFlightRef = null;
        activeFlightCb = null;
        if (hold) startDwell(flight, dwellMs, onSettle);
        renderFrame();
        cb?.(flight);
      };

      if (typeof requestAnimationFrame !== 'function' || prefersReducedMotion()) {
        finishFlight();
        return true;
      }

      // Replays run slower so the flight can be followed.
      const durMs = (isPutt ? 620 : clamp((fullPts.length * 14), 780, 1450)) * (isReplay ? 2 : 1);
      const startTs = typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
      let prevTs = startTs;
      let weightedMs = 0;
      let collFired = false;
      let glassFired = false;
      const isExcitingBroadcast = Boolean(
        cameraMode === 'broadcast' && !isPutt && (
          flight.outcome === 'holed'
          || (flight.proxFt != null && flight.proxFt !== '' && Number.isFinite(Number(flight.proxFt)) && Number(flight.proxFt) <= 12)
          || flight.collision
          || flight.stadiumHit?.kind === 'glass'
          || flight.stadiumHit?.bullseye
        )
      );
      const hole = currentHole;
      const startPt = fullPts[0];
      const endPt = fullPts[fullPts.length - 1];
      const chordDx = endPt.x - startPt.x;
      const chordDz = endPt.z - startPt.z;
      const chordLen = Math.max(0.5, Math.hypot(chordDx, chordDz));
      const chordUx = chordDx / chordLen;
      const chordUz = chordDz / chordLen;
      const initCam = (camera && camera.position)
        ? { x: Number(camera.position.x) || 0, y: Number(camera.position.y) || 0, z: Number(camera.position.z) || 0 }
        : null;
      const initTgt = (controls && controls.target)
        ? { x: Number(controls.target.x) || 0, y: Number(controls.target.y) || 0, z: Number(controls.target.z) || 0 }
        : null;

      const step = (now) => {
        if (!mounted || disposed || contextLost) {
          flightRafId = null;
          flightAnimActive = false;
          return;
        }
        const curNow = now || Date.now();
        const rawDt = Math.max(0, Math.min(2000, curNow - prevTs));
        prevTs = curNow;
        const preU = clamp(weightedMs / durMs, 0, 1);
        const timeScale = (isExcitingBroadcast && preU >= 0.62) ? 0.45 : 1.0;
        weightedMs += rawDt * timeScale;
        const u = clamp(weightedMs / durMs, 0.04, 1.0);
        const cf = ribbon && ribbon.carryFrac > 0 ? ribbon.carryFrac : 1;
        const airU = clamp(u / cf, 0, 1);
        const tailU = cf < 1 ? clamp((u - cf) / Math.max(1e-4, 1 - cf), 0, 1) : 0;

        if (ambientRafId === null) updateSceneAnimations(curNow);

        if (ribbon) {
          const coreSegDrawn = Math.max(1, Math.round(airU * ribbon.coreSegs));
          const haloSegDrawn = Math.max(1, Math.round(airU * ribbon.haloSegs));
          const coreCount = Math.min(ribbon.coreTotal, coreSegDrawn * ribbon.radialSegs * 6);
          const haloCount = Math.min(ribbon.haloTotal, haloSegDrawn * ribbon.radialSegs * 6);
          ribbon.coreGeo?.setDrawRange?.(0, coreCount);
          ribbon.haloGeo?.setDrawRange?.(0, haloCount);
          if (ribbon.tailCoreGeo) {
            if (u >= cf) {
              const tcCount = Math.min(ribbon.tailCoreTotal, Math.max(1, Math.round(tailU * ribbon.tailCoreSegs)) * ribbon.radialSegs * 6);
              const thCount = Math.min(ribbon.tailHaloTotal, Math.max(1, Math.round(tailU * ribbon.tailHaloSegs)) * ribbon.radialSegs * 6);
              ribbon.tailCoreGeo.setDrawRange?.(0, tcCount);
              ribbon.tailHaloGeo?.setDrawRange?.(0, thCount);
              if (ribbon.pitchMark) ribbon.pitchMark.visible = true;
            } else {
              ribbon.tailCoreGeo.setDrawRange?.(0, 0);
              ribbon.tailHaloGeo?.setDrawRange?.(0, 0);
              if (ribbon.pitchMark) ribbon.pitchMark.visible = false;
            }
          }
        }

        let tip;
        if (ribbon && ribbon.airCurve && typeof ribbon.airCurve.getPointAt === 'function') {
          if (!ribbon.tailCurve || u <= cf) {
            const exactAirU = clamp(Math.round(airU * ribbon.coreSegs) / Math.max(1, ribbon.coreSegs), 0, 1);
            tip = ribbon.airCurve.getPointAt(exactAirU);
          } else {
            const exactTailU = clamp(Math.round(tailU * ribbon.tailCoreSegs) / Math.max(1, ribbon.tailCoreSegs), 0, 1);
            tip = ribbon.tailCurve.getPointAt(exactTailU);
          }
        } else {
          const sampled = sampleTipAtProgress(fullPts, u);
          tip = sampled.tip;
        }
        if (ballMesh && tip) {
          ballMesh.visible = true;
          ballMesh.position?.set(tip.x, tip.y + 0.24, tip.z);
        }
        if (shadowMesh && tip && hole) {
          const groundFt = sampleHeightFt(hole, tip.x, -tip.z);
          shadowMesh.visible = true;
          shadowMesh.position?.set(tip.x, groundFt / 3.0 + 0.05, tip.z);
        }

        if (!collFired && flight.collision && u >= (flight.collision.progressFrac || 0.35) && tip) {
          collFired = true;
          fxManager?.emitLeafBurst(tip, flight.collision.kind === 'trunk');
          try {
            onFlightEventCb?.({ type: 'collision', kind: flight.collision.kind, label: flight.collision.label });
          } catch (_) {}
        }

        if (!glassFired && flight.stadiumHit?.kind === 'glass' && u >= (flight.stadiumHit.progressFrac || 0.40) && tip) {
          glassFired = true;
          const pane = stadiumRefs?.glassPanes?.get(flight.stadiumHit.windowId);
          if (pane) pane.visible = false;
          fxManager?.emitGlassShatter(tip);
          try {
            onFlightEventCb?.({ type: 'glass_shatter', points: flight.stadiumHit.points, windowId: flight.stadiumHit.windowId });
          } catch (_) {}
        }

        if (cameraMode === 'chase' && tip && endPt) {
          const sideX = -chordUz;
          const sideZ = chordUx;
          const groundY = hole ? (sampleHeightFt(hole, tip.x, -tip.z) / 3.0) : 0;
          const shortScale = isPutt ? 0.45 : clamp(chordLen / 30, 0.45, 1.0);
          const behind = (20 - 6.5 * u) * shortScale;
          const side = (4.2 - 1.4 * u) * shortScale;
          const hLift = (4.5 - 0.8 * u) * Math.max(0.55, shortScale);
          const desiredCam = {
            x: tip.x - chordUx * behind + sideX * side,
            y: Math.max(groundY + (isPutt ? 1.6 : 2.8), tip.y + hLift),
            z: tip.z - chordUz * behind + sideZ * side,
          };
          const lookAhead = (9 - 5.5 * u) * shortScale;
          const desiredTgt = {
            x: tip.x + chordUx * lookAhead,
            y: Math.max(endPt.y + 0.4, tip.y * (0.68 - 0.25 * u)),
            z: tip.z + chordUz * lookAhead,
          };
          if (initCam && initTgt && u < 0.22) {
            const b = clamp(u / 0.22, 0, 1);
            const eb = 1 - Math.pow(1 - b, 3);
            setCameraPose(
              {
                x: initCam.x + (desiredCam.x - initCam.x) * eb,
                y: initCam.y + (desiredCam.y - initCam.y) * eb,
                z: initCam.z + (desiredCam.z - initCam.z) * eb,
              },
              {
                x: initTgt.x + (desiredTgt.x - initTgt.x) * eb,
                y: initTgt.y + (desiredTgt.y - initTgt.y) * eb,
                z: initTgt.z + (desiredTgt.z - initTgt.z) * eb,
              }
            );
          } else {
            setCameraPose(desiredCam, desiredTgt);
          }
        } else if (cameraMode === 'broadcast' && tip && endPt) {
          // Multi-angle PGA TV Director: Launch ShotTracer -> Side Drone Apex -> Hero Greenside Lookback
          const sideX = -chordUz;
          const sideZ = chordUx;
          const shortScale = isPutt ? 0.45 : clamp(chordLen / 35, 0.45, 1.0);
          let bCam;
          let bTgt;
          if (u < 0.28) {
            const behind = 15 * shortScale;
            bCam = {
              x: startPt.x - chordUx * behind + sideX * (2.6 * shortScale),
              y: startPt.y + 3.2 * shortScale,
              z: startPt.z - chordUz * behind + sideZ * (2.6 * shortScale),
            };
            bTgt = { x: tip.x, y: Math.max(startPt.y + 1.0, tip.y * 0.88), z: tip.z };
          } else if (u < 0.66) {
            const sideDist = clamp(chordLen * 0.24, 14, 34) * shortScale;
            bCam = {
              x: tip.x - chordUx * (7 * shortScale) + sideX * sideDist,
              y: Math.max(tip.y + 5.5, endPt.y + 8.5),
              z: tip.z - chordUz * (7 * shortScale) + sideZ * sideDist,
            };
            bTgt = { x: tip.x + chordUx * (4 * shortScale), y: tip.y * 0.78 + endPt.y * 0.22, z: tip.z + chordUz * (4 * shortScale) };
          } else {
            const greenOff = clamp(chordLen * 0.16, 8, 22) * shortScale;
            bCam = {
              x: endPt.x + chordUx * greenOff + sideX * (greenOff * 0.65),
              y: endPt.y + clamp(chordLen * 0.08, 4.5, 12.0),
              z: endPt.z + chordUz * greenOff + sideZ * (greenOff * 0.65),
            };
            bTgt = {
              x: tip.x * 0.45 + endPt.x * 0.55,
              y: Math.max(endPt.y + 0.6, tip.y * 0.4 + endPt.y * 0.6),
              z: tip.z * 0.45 + endPt.z * 0.55,
            };
          }
          setCameraPose(bCam, bTgt);
        }

        renderFrame();

        if (u < 1.0) {
          flightRafId = requestAnimationFrame(step);
          return;
        }

        flightRafId = null;
        if (ribbon) {
          ribbon.coreGeo?.setDrawRange?.(0, ribbon.coreTotal);
          ribbon.haloGeo?.setDrawRange?.(0, ribbon.haloTotal);
          ribbon.tailCoreGeo?.setDrawRange?.(0, ribbon.tailCoreTotal);
          ribbon.tailHaloGeo?.setDrawRange?.(0, ribbon.tailHaloTotal);
          if (ribbon.pitchMark) ribbon.pitchMark.visible = true;
        }
        emitLandingEffects();
        const hold = dwellMs > 0 && Boolean(lastGameState);
        if (lastGameState && !hold && !isReplay) {
          updateBallAndAim(currentHole, lastGameState);
        }
        flightAnimActive = false;
        const framed = hold ? flight.from : lastGameState?.ballPos;
        if (framed) {
          lastFramedBallSig = `${framed.x},${framed.y}`;
        }

        const skipPostTurn = hold
          || isReplay
          || lastGameState?.gameMode === 'ctp'
          || lastGameState?.lie === 'holed'
          || Boolean(currentHole?.shapeChallenge && flight?.shapeEval);
        if (!skipPostTurn && cameraMode !== 'pin' && lastGameState?.ballPos) {
          const destPose = computeCameraFraming(cameraMode, lastGameState.ballPos);
          if (destPose) {
            animateCameraOrbitTransition(destPose, isWater
              ? { holdMs: 550, turnMs: 850 }
              : { holdMs: 600 });
          }
        }

        if (isWater) {
          const ring = createSplashRing(THREE, endPt);
          const splashStart = typeof performance !== 'undefined' && typeof performance.now === 'function'
            ? performance.now()
            : Date.now();
          const splashDur = 520;
          const stepSplash = (sNow) => {
            if (!mounted || disposed || contextLost || !ring) {
              splashRafId = null;
              return;
            }
            const su = clamp(((sNow || Date.now()) - splashStart) / splashDur, 0, 1);
            const sc = 1.0 + su * 2.8;
            ring.scale?.set(sc, 1, sc);
            if (ring.material) ring.material.opacity = 0.88 * (1 - su);
            renderFrame();
            if (su < 1) {
              splashRafId = requestAnimationFrame(stepSplash);
            } else {
              splashRafId = null;
              removeAndDisposeNode(flightGroup, ring);
              renderFrame();
            }
          };
          splashRafId = requestAnimationFrame(stepSplash);
        }

        activeFlightRef = null;
        activeFlightCb = null;
        if (hold) startDwell(flight, dwellMs, onSettle);
        renderFrame();
        cb?.(flight);
      };

      flightRafId = requestAnimationFrame(step);
      return true;
    }

    function setCameraMode(mode) {
      if (!VALID_CAMERAS.has(mode)) return cameraMode;
      if (replay) cancelReplay();
      settleDwell(false);
      cameraMode = mode;
      greenGridAutoVisible = Boolean(cameraMode === 'pin' || lastGameState?.lie === 'green');
      updateGreenGridVisibility();
      if (mounted && !disposed) {
        camTransRafId = cancelRaf(camTransRafId);
        cancelFlyover(true);
        applyCameraFraming(cameraMode, lastGameState?.ballPos);
        renderFrame();
      }
      return cameraMode;
    }

    function resetCamera() {
      if (!mounted || disposed) return false;
      cancelReplay();
      settleDwell(false);
      camTransRafId = cancelRaf(camTransRafId);
      cancelFlyover(true);
      applyCameraFraming(cameraMode, lastGameState?.ballPos);
      renderFrame();
      return true;
    }

    function resize(width, height) {
      if (!mounted || disposed || !renderer || !camera) return false;
      const cw = targetCanvas?.clientWidth || 0;
      const ch = targetCanvas?.clientHeight || 0;
      const fallbackW = (hasSizedRenderer && targetCanvas?.width > 0 && currentDpr > 0)
        ? Math.round(targetCanvas.width / currentDpr)
        : (lastLogicalW || 640);
      const fallbackH = (hasSizedRenderer && targetCanvas?.height > 0 && currentDpr > 0)
        ? Math.round(targetCanvas.height / currentDpr)
        : (lastLogicalH || 360);
      const w = Number(width) > 0 ? Math.round(Number(width)) : (cw > 0 ? cw : fallbackW);
      const h = Number(height) > 0 ? Math.round(Number(height)) : (ch > 0 ? ch : fallbackH);
      lastLogicalW = w;
      lastLogicalH = h;
      hasSizedRenderer = true;
      if ('aspect' in camera) {
        camera.aspect = w / Math.max(1, h);
      }
      camera.updateProjectionMatrix?.();
      renderer.setSize?.(w, h, false);
      renderFrame();
      return true;
    }

    function dispose() {
      if (disposed) return;
      replay = null;
      disposed = true;
      mounted = false;
      contextLost = false;
      stopAmbientLoop();
      cancelAllAnimations();
      if (fxManager) fxManager.clear();

      if (targetCanvas && typeof targetCanvas.removeEventListener === 'function') {
        if (onContextLost) targetCanvas.removeEventListener('webglcontextlost', onContextLost, false);
        if (onContextRestored) targetCanvas.removeEventListener('webglcontextrestored', onContextRestored, false);
        if (onPointerDown) targetCanvas.removeEventListener('pointerdown', onPointerDown, false);
        if (onPointerUp) targetCanvas.removeEventListener('pointerup', onPointerUp, false);
        if (onPointerCancel) targetCanvas.removeEventListener('pointercancel', onPointerCancel, false);
      }
      onContextLost = null;
      onContextRestored = null;
      onPointerDown = null;
      onPointerUp = null;
      onPointerCancel = null;
      ptrDownPos = null;
      onCourseClickCb = null;
      onViewChangeCb = null;
      replayTubes = null;

      if (controls) {
        if (onControlsChange && typeof controls.removeEventListener === 'function') {
          controls.removeEventListener('change', onControlsChange);
        }
        if (onControlsStart && typeof controls.removeEventListener === 'function') {
          controls.removeEventListener('start', onControlsStart);
        }
        controls.dispose?.();
        controls = null;
      }
      onControlsChange = null;
      onControlsStart = null;

      if (scene) {
        const seen = new Set();
        if (typeof scene.traverse === 'function') {
          scene.traverse((obj) => disposeObjectResources(obj, seen));
        }
        scene.clear?.();
        scene = null;
      }

      if (renderer) {
        renderer.dispose?.();
        renderer = null;
      }

      holeGroup = null;
      skyGroup = null;
      skyDomeObj = null;
      dynamicGroup = null;
      ghostGroup = null;
      flightGroup = null;
      fxGroup = null;
      fxManager = null;
      floodlightsGroup = null;
      windMotes = null;
      flagClothObj = null;
      breakBeadsMeta = null;
      stadiumRefs = null;
      waterMats = [];
      waterMeshesRef = [];
      terrainMeshRef = null;
      aimReticleGroup = null;
      lastReticleSig = null;
      lastAimFramingSig = null;
      ballMesh = null;
      shadowMesh = null;
      aimLine = null;
      gimmeMesh = null;
      greenGridGroup = null;
      teeMarkers = [];
      currentGimmeFt = null;
      currentHole = null;
      lastGameState = null;
      renderedFlightRef = null;
      renderedGhostRef = null;
      sunLight = null;
      ambientLight = null;
      hemiLight = null;
      onFlightEventCb = null;
      hasSizedRenderer = false;
      camera = null;
      targetCanvas = null;
    }

    function setAtmosphere(presetId) {
      userTouchedAtmosphere = true;
      userAtmosphere = String(presetId || 'daylight');
      const THREE = getTHREE();
      if (mounted && !disposed && THREE) {
        applyAtmosphere(THREE, userAtmosphere, currentHole);
        renderFrame();
      }
      return activeAtmosphere;
    }

    return {
      mount,
      loadHole,
      syncState,
      animateFlight,
      replayFlight,
      cancelReplay,
      isReplaying: () => replay !== null,
      isDwelling: () => dwellTimer !== null,
      isFlightActive: () => flightAnimActive,
      getSightPoints,
      setOnViewChange(fn) {
        onViewChangeCb = typeof fn === 'function' ? fn : null;
      },
      startFlyover,
      isFlyoverActive: () => flyoverActive,
      setGreenGridVisible,
      isGreenGridVisible: () => getEffectiveGreenGridVisible(),
      isGreenGridRendered: () => Boolean(greenGridGroup && greenGridGroup.visible),
      setAtmosphere,
      getAtmosphere: () => activeAtmosphere,
      setOnFlightEvent(fn) {
        onFlightEventCb = typeof fn === 'function' ? fn : null;
      },
      setOnCourseClick(fn) {
        onCourseClickCb = typeof fn === 'function' ? fn : null;
      },
      pickWorldPoint,
      cancelAnimations() {
        cancelAllAnimations();
      },
      setCameraMode,
      resetCamera,
      resize,
      dispose,
      isMounted: () => mounted && !disposed,
      getCameraMode: () => (replay ? replay.mode : cameraMode),
    };
  }

  const api = {
    isWebGLAvailable,
    createLinks3DRenderer,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabLinks3D = api;
})(typeof window !== 'undefined' ? window : globalThis);

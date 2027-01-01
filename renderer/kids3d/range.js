/**
 * Kids Zone 3D: the night-time neon driving range every game is played on, seen from an upper-deck
 * hitting bay: giant dartboard target greens with chasing LED rings, glossy mowed turf, net poles,
 * floodlights, a city skyline and a sky full of stars.
 */
(function (root) {
  'use strict';

  const DECK_Y = 6;
  const TEE = { x: 0, y: DECK_Y + 0.55, z: -0.6 };

  /** Giant targets: [x, z, radius, colour A, colour B]. The middle is kept clear for the game's set piece. */
  const TARGETS = [
    [-23, -27, 8.5, 0x12cfe6, 0x0b5a8f],
    [24, -31, 9.5, 0xff3fa4, 0x8a1565],
    [-14, -62, 11, 0x8dff4a, 0x1d7a3a],
    [17, -70, 12, 0xffb21f, 0xb03a12],
    [0, -100, 14, 0x9d6bff, 0x3b1d8f],
    [-42, -55, 10, 0xff5a5a, 0x8c1830],
    [44, -58, 10, 0x22e4ff, 0x14418f],
  ];

  function createRange(kit, scene, { reducedMotion = false, lights = null } = {}) {
    const { THREE } = kit;
    const Places = root.ShotLabKids3DPlaces;
    const group = new THREE.Group();
    scene.add(group);
    const owned = [];
    const own = (r) => { owned.push(r); return r; };
    const updaters = [];

    scene.fog = new THREE.Fog(0x1a1250, 80, 250);

    // ---- sky
    const skyMat = own(new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uZenith: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uLow: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 uZenith; uniform vec3 uMid; uniform vec3 uLow; uniform vec3 uGlow;
        void main() {
          float h = clamp(vDir.y, -0.1, 1.0);
          vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.13, h));
          c = mix(c, uZenith, smoothstep(0.1, 0.55, h));
          float glow = exp(-abs(h - 0.015) * 22.0);
          c += uGlow * glow * (0.5 + 0.5 * exp(-vDir.x * vDir.x * 3.0));
          float bx = (vDir.y - 0.28 - vDir.x * 0.35) * 5.0;
          float band = exp(-bx * bx);
          c += vec3(0.020, 0.012, 0.055) * band;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    const sky = new THREE.Mesh(own(new THREE.SphereGeometry(320, 32, 20)), skyMat);
    sky.renderOrder = -10;
    group.add(sky);

    // Stars that twinkle slowly.
    const starCount = 700;
    const starPos = new Float32Array(starCount * 3);
    const starPhase = new Float32Array(starCount);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < starCount; i += 1) {
      const a = rnd() * Math.PI * 2;
      const y = 0.05 + rnd() * rnd() * 0.9;
      const r = Math.sqrt(1 - y * y);
      starPos.set([Math.cos(a) * r * 300, y * 300, Math.sin(a) * r * 300], i * 3);
      starPhase[i] = rnd();
    }
    const starGeo = own(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('phase', new THREE.BufferAttribute(starPhase, 1));
    const starMat = own(new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 } }, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float phase; uniform float uTime; uniform float uPx; varying float vA; void main(){ vA = 0.55 + 0.45 * sin(uTime * (0.5 + phase) + phase * 40.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_PointSize = (1.6 + phase * phase * 4.0) * uPx; }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = clamp(1.0 - d, 0.0, 1.0); gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * a * a * vA * 1.6, 1.0); }',
    }));
    const stars = new THREE.Points(starGeo, starMat);
    stars.frustumCulled = false;
    group.add(stars);
    updaters.push((t) => { starMat.uniforms.uTime.value = t; });

    // A friendly big moon.
    const moonTex = kit.canvasTexture('moon', 256, 256, (g) => {
      g.fillStyle = '#fff3c4';
      g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
      [[80, 88, 26], [168, 150, 34], [142, 62, 16], [96, 176, 18], [190, 92, 12]].forEach(([x, y, r]) => {
        g.fillStyle = 'rgba(214,176,110,0.5)';
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      });
    });
    const moon = new THREE.Group();
    const moonDisc = new THREE.Mesh(own(new THREE.CircleGeometry(8, 48)), own(new THREE.MeshBasicMaterial({ map: moonTex, fog: false, color: 0xe8e4d8 })));
    moon.add(moonDisc);
    const moonHalo = kit.halo(0x8a7cff, 48, 0.5);
    moonHalo.material.fog = false;
    moonHalo.position.z = -1;
    moon.add(moonHalo);
    moon.position.set(62, 40, -230);
    group.add(moon);

    // ---- skyline
    const winTex = kit.canvasTexture('windows', 64, 128, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const cols = ['#ffd98a', '#8fe6ff', '#ff9ed0', '#ffe9b8'];
      let s = 11;
      for (let y = 6; y < h - 4; y += 10) {
        for (let x = 6; x < w - 4; x += 11) {
          s = (s * 48271) % 2147483647;
          if (s % 100 < 46) { g.fillStyle = cols[s % cols.length]; g.fillRect(x, y, 5, 5); }
        }
      }
    });
    const wMat = own(new THREE.MeshBasicMaterial({ map: winTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: 0x8a8a9a }));
    const wFar = own(new THREE.MeshBasicMaterial({ map: winTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: 0x34344a }));
    const box = own(new THREE.BoxGeometry(1, 1, 1));
    box.translate(0, 0.5, 0);
    const plane = own(new THREE.PlaneGeometry(1, 1));
    plane.translate(0, 0.5, 0);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const city = new THREE.Group();
    group.add(city);
    // Three depths of city: a hazy far one, the main one, and low dark roofs in front.
    const towerMats = [0, 1, 2].map(() => own(new THREE.MeshBasicMaterial({ color: 0x120d38, fog: false })));
    [
      { count: 56, z: -236, depth: 10, tall: 44, base: 16, width: 9, windows: wFar },
      { count: 64, z: -190, depth: 16, tall: 30, base: 8, width: 5, windows: wMat },
      { count: 40, z: -164, depth: 8, tall: 9, base: 2.5, width: 7, windows: wMat },
    ].forEach((layer, li) => {
      const towers = new THREE.InstancedMesh(box, towerMats[li], layer.count);
      const windows = new THREE.InstancedMesh(plane, layer.windows, layer.count);
      for (let i = 0; i < layer.count; i += 1) {
        const x = -230 + (i / layer.count) * 460 + rnd() * 6;
        const h = layer.base + rnd() * rnd() * layer.tall * (Math.abs(x) > 40 ? 1 : 0.55);
        const w = layer.width + rnd() * layer.width;
        const z = layer.z - rnd() * layer.depth;
        towers.setMatrixAt(i, m4.compose(new THREE.Vector3(x, -2, z), q, new THREE.Vector3(w, h, 2)));
        windows.setMatrixAt(i, m4.compose(new THREE.Vector3(x, -2, z + 1.1), q, new THREE.Vector3(w * 0.86, h * 0.94, 1)));
      }
      city.add(towers, windows);
    });

    // ---- turf
    const turfTex = kit.canvasTexture('turf', 512, 512, (g) => {
      g.fillStyle = '#0f6b4a'; g.fillRect(0, 0, 512, 512);
      g.fillStyle = '#128055';
      for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 64, 512);
      let s = 3;
      for (let i = 0; i < 9000; i += 1) {
        s = (s * 48271) % 2147483647;
        const x = s % 512;
        s = (s * 48271) % 2147483647;
        const y = s % 512;
        g.fillStyle = s % 2 ? 'rgba(150,255,190,0.10)' : 'rgba(0,20,30,0.16)';
        g.fillRect(x, y, 2, 4);
      }
    }, { repeat: [10, 10] });
    const turfMat = own(new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.62, metalness: 0.05, envMapIntensity: 0.35, color: 0x9fb4c8 }));
    const turf = new THREE.Mesh(own(new THREE.PlaneGeometry(220, 220)), turfMat);
    turf.rotation.x = -Math.PI / 2;
    turf.position.z = -90;
    turf.receiveShadow = true;
    group.add(turf);

    // ---- giant target greens, in the shape of the place
    const ledGeo = own(new THREE.SphereGeometry(0.26, 10, 8));
    const leds = [];
    const targets = new THREE.Group();
    group.add(targets);
    let targetOwned = [];
    let targetShape = '';
    function buildTargets(shapeName) {
      if (shapeName === targetShape) return;
      targetShape = shapeName;
      targets.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
      targetOwned.forEach((r) => r.dispose());
      targetOwned = [];
      targets.clear();
      leds.length = 0;
      const keep = (r) => { targetOwned.push(r); return r; };
      const radius = Places.SHAPES[shapeName] || Places.SHAPES.round;
      const outline = (R, n = 120) => Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return new THREE.Vector2(Math.cos(a) * R * radius(a), Math.sin(a) * R * radius(a));
      });
      TARGETS.forEach(([x, z, R, a, b], ti) => {
        const t = new THREE.Group();
        t.position.set(x, 0, z);
        t.rotation.y = ti * 0.7;
        targets.add(t);
        const radii = [R, R * 0.78, R * 0.56, R * 0.34, R * 0.14];
        radii.forEach((r, i) => {
          const colour = i === radii.length - 1 ? 0xfff6d8 : i % 2 ? b : a;
          const mat = keep(new THREE.MeshStandardMaterial({ color: colour, roughness: 0.45, emissive: colour, emissiveIntensity: i === radii.length - 1 ? 0.7 : 0.08, envMapIntensity: 0.5 }));
          const disc = new THREE.Mesh(keep(new THREE.ShapeGeometry(new THREE.Shape(outline(r)))), mat);
          disc.rotation.x = -Math.PI / 2;
          disc.position.y = 0.04 + i * 0.035;
          disc.receiveShadow = true;
          t.add(disc);
          if (i % 2 === 0 && i < radii.length - 1) {
            const curve = new THREE.CatmullRomCurve3(outline(r, 60).map((p) => new THREE.Vector3(p.x, 0, -p.y)), true);
            const lip = new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 120, 0.16, 8, true)), kit.neon(a, 1.25));
            lip.position.y = 0.2 + i * 0.035;
            t.add(lip);
          }
        });
        const glow = kit.halo(a, R * 3.4, 0.24, { flat: true });
        glow.position.y = 0.25;
        t.add(glow);
        const count = Math.round(R * 4.5);
        const mesh = new THREE.InstancedMesh(ledGeo, keep(new THREE.MeshBasicMaterial()), count);
        const base = new THREE.Color(a);
        for (let i = 0; i < count; i += 1) {
          const ang = (i / count) * Math.PI * 2;
          const rr = (R + 0.75) * radius(ang);
          mesh.setMatrixAt(i, m4.makeTranslation(Math.cos(ang) * rr, 0.3, -Math.sin(ang) * rr));
          mesh.setColorAt(i, base);
        }
        t.add(mesh);
        leds.push({ mesh, count, base, speed: (ti % 2 ? -1 : 1) * 9 });
      });
    }

    // LED chase: a soft comet of light circling each target; `excite` makes every ring ripple after a hit.
    const ledColor = new THREE.Color();
    let excite = 0;
    updaters.push((t, dt) => {
      excite = Math.max(0, excite - dt * 0.55);
      leds.forEach((l) => {
        const head = reducedMotion ? 0 : t * l.speed;
        for (let i = 0; i < l.count; i += 1) {
          const d = (((i - head) % 12) + 12) % 12;
          const chase = reducedMotion ? 0.9 : Math.max(0, 1 - d / 7);
          ledColor.copy(l.base).multiplyScalar(0.35 + chase * 2.1 + excite * (1.2 + Math.sin(i * 0.8 - t * 7)));
          l.mesh.setColorAt(i, ledColor);
        }
        l.mesh.instanceColor.needsUpdate = true;
      });
    });

    // ---- poles, nets, floodlights
    const poleGeo = own(new THREE.CylinderGeometry(0.28, 0.4, 30, 10));
    poleGeo.translate(0, 15, 0);
    const poleMat = kit.toy(0x2a3570, { rough: 0.35, metal: 0.6 });
    const posts = [];
    for (let z = -8; z >= -128; z -= 30) posts.push([-58, z], [58, z]);
    for (let x = -34; x <= 34; x += 34) posts.push([x, -130]);
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, posts.length);
    posts.forEach(([x, z], i) => poles.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
    group.add(poles);

    const net = [];
    const span = (ax, az, bx, bz) => {
      for (let y = 3; y <= 27; y += 3) net.push(ax, y, az, bx, y, bz);
      const len = Math.hypot(bx - ax, bz - az);
      const steps = Math.round(len / 4);
      for (let i = 0; i <= steps; i += 1) {
        const x = ax + ((bx - ax) * i) / steps;
        const z = az + ((bz - az) * i) / steps;
        net.push(x, 0, z, x, 27, z);
      }
    };
    span(-58, -8, -58, -128);
    span(58, -8, 58, -128);
    span(-58, -130, 58, -130);
    const netGeo = own(new THREE.BufferGeometry());
    netGeo.setAttribute('position', new THREE.Float32BufferAttribute(net, 3));
    const netMat = own(new THREE.LineBasicMaterial({ color: 0x8aa0ff, transparent: true, opacity: 0.085, depthWrite: false }));
    group.add(new THREE.LineSegments(netGeo, netMat));

    const coneMat = own(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying float vH; varying vec3 vN; varying vec3 vV; void main(){ vH = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vH; varying vec3 vN; varying vec3 vV; void main(){ float edge = abs(dot(normalize(vN), normalize(vV))); float a = pow(max(vH, 0.0), 1.6) * edge * edge * 0.13; gl_FragColor = vec4(vec3(0.62, 0.75, 1.0) * a, 1.0); }',
    }));
    const coneGeo = own(new THREE.ConeGeometry(9, 28, 24, 1, true));
    coneGeo.translate(0, -14, 0);
    const lampGeo = own(new THREE.BoxGeometry(4.4, 2.2, 0.6));
    const bulbGeo = own(new THREE.CircleGeometry(0.42, 16));
    [[-58, -38], [58, -38], [-58, -98], [58, -98], [-34, -130], [34, -130]].forEach(([x, z]) => {
      const lamp = new THREE.Group();
      lamp.position.set(x, 31, z);
      lamp.lookAt(x * 0.2, 0, z + 20);
      lamp.add(new THREE.Mesh(lampGeo, poleMat));
      for (let i = 0; i < 8; i += 1) {
        const bulb = new THREE.Mesh(bulbGeo, kit.neon(0xeaf2ff, 3.2));
        bulb.position.set(-1.5 + (i % 4), i < 4 ? 0.5 : -0.5, 0.32);
        lamp.add(bulb);
      }
      const halo = kit.halo(0x9fc0ff, 16, 0.55);
      halo.position.z = 1.5;
      lamp.add(halo);
      group.add(lamp);
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(x, 31, z);
      cone.lookAt(x * 0.35, 0, z + 8);
      cone.rotateX(-Math.PI / 2);
      group.add(cone);
    });

    // Neon rails running down both sides of the range.
    const railGeo = own(new THREE.BoxGeometry(0.5, 0.5, 122));
    [[-56, 0x22e4ff], [56, 0xff3fa4]].forEach(([x, c]) => {
      const rail = new THREE.Mesh(railGeo, kit.neon(c, 2));
      rail.position.set(x, 1, -69);
      group.add(rail);
    });
    const back = new THREE.Mesh(own(new THREE.BoxGeometry(112, 0.6, 0.6)), kit.neon(0x9d6bff, 2.2));
    back.position.set(0, 1.2, -128);
    group.add(back);

    // ---- the upper-deck hitting bay
    const bay = new THREE.Group();
    group.add(bay);
    // Arcade carpet: little stars, dots and squiggles on deep navy.
    const carpet = kit.canvasTexture('carpet', 256, 256, (g) => {
      g.fillStyle = '#191345'; g.fillRect(0, 0, 256, 256);
      const colours = ['rgba(34,228,255,0.34)', 'rgba(255,63,164,0.34)', 'rgba(255,200,46,0.34)', 'rgba(157,107,255,0.4)'];
      [[34, 30], [150, 58], [92, 120], [214, 150], [40, 190], [158, 220], [226, 30], [120, 12]].forEach(([x, y], i) => {
        g.fillStyle = g.strokeStyle = colours[i % colours.length];
        g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath();
        if (i % 3 === 0) {
          for (let k = 0; k < 10; k += 1) {
            const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
            const r = k % 2 ? 5 : 12;
            g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          }
          g.fill();
        } else if (i % 3 === 1) {
          g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
        } else {
          g.moveTo(x - 14, y); g.quadraticCurveTo(x - 7, y - 11, x, y); g.quadraticCurveTo(x + 7, y + 11, x + 14, y); g.stroke();
        }
      });
    }, { repeat: [6, 2] });
    const floor = new THREE.Mesh(own(new THREE.BoxGeometry(26, 0.7, 9)), own(new THREE.MeshStandardMaterial({ map: carpet, roughness: 0.7 })));
    floor.position.set(0, DECK_Y - 0.35, 2.6);
    floor.receiveShadow = true;
    bay.add(floor);
    const edge = new THREE.Mesh(own(new THREE.BoxGeometry(26, 0.22, 0.22)), kit.neon(0x22e4ff, 2.4));
    edge.position.set(0, DECK_Y - 0.55, -1.95);
    bay.add(edge);
    const matTex = kit.canvasTexture('teemat', 256, 128, (g) => {
      g.fillStyle = '#17a15a'; g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#1fbd6b';
      for (let x = 8; x < 256; x += 12) g.fillRect(x, 6, 5, 116);
      g.strokeStyle = '#ffe26a'; g.lineWidth = 10; g.strokeRect(6, 6, 244, 116);
    });
    const mat = new THREE.Mesh(own(new THREE.BoxGeometry(5.6, 0.18, 2.6)), own(new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.6 })));
    mat.position.set(0, DECK_Y + 0.1, -0.4);
    mat.receiveShadow = true;
    bay.add(mat);
    const peg = new THREE.Mesh(own(new THREE.CylinderGeometry(0.1, 0.16, 0.3, 14)), kit.toy(0xff3fa4, { rough: 0.3 }));
    peg.position.set(TEE.x, DECK_Y + 0.33, TEE.z);
    bay.add(peg);
    // Bay posts with light strips and a chunky ball basket.
    const postGeo = own(new THREE.BoxGeometry(0.5, 3.2, 0.5));
    [[-12.7, 0x22e4ff], [12.7, 0xff3fa4]].forEach(([x, c]) => {
      const p = new THREE.Mesh(postGeo, kit.toy(0x2b2568, { rough: 0.35, metal: 0.4 }));
      p.position.set(x, DECK_Y + 1.6, -1.2);
      bay.add(p);
      const strip = new THREE.Mesh(own(new THREE.BoxGeometry(0.12, 3.0, 0.12)), kit.neon(c, 1.25));
      strip.position.set(x - Math.sign(x) * 0.3, DECK_Y + 1.6, -0.94);
      bay.add(strip);
      const cap = new THREE.Mesh(kit.sphere(0.42), kit.neon(c, 1.15));
      cap.position.set(x, DECK_Y + 3.45, -1.2);
      bay.add(cap);
      const rail = new THREE.Mesh(own(new THREE.CylinderGeometry(0.13, 0.13, 3.6, 10)), kit.neon(c, 0.8));
      rail.rotation.z = Math.PI / 2;
      rail.position.set(x + Math.sign(x) * 2.0, DECK_Y + 1.4, -1.2);
      bay.add(rail);
    });
    const basket = new THREE.Mesh(own(new THREE.CylinderGeometry(0.85, 0.65, 0.9, 20, 1, true)), own(new THREE.MeshStandardMaterial({ color: 0xff7a1f, roughness: 0.35, side: THREE.DoubleSide })));
    basket.position.set(-4.9, DECK_Y + 0.45, -0.5);
    bay.add(basket);
    const ballMat = kit.toy(0xffffff, { rough: 0.25, emissive: 0x404868, glow: 0.6 });
    for (let i = 0; i < 14; i += 1) {
      const a = i * 2.4;
      const r = i < 9 ? 0.55 : 0.25;
      kit.ball(0.24, ballMat, { parent: bay, x: -4.9 + Math.cos(a) * r, y: DECK_Y + (i < 9 ? 0.75 : 1.0), z: -0.5 + Math.sin(a) * r });
    }

    // ---- the place: colours ease over, dressing swaps
    const sceneries = new Map();
    let scenery = null;
    let place = null;
    let blend = 1;
    const goal = new THREE.Color();
    const skyGoal = [0, 1, 2, 3].map(() => new THREE.Vector3());
    const skyNow = ['uZenith', 'uMid', 'uLow', 'uGlow'].map((k) => skyMat.uniforms[k].value);
    function applyPlace(k) {
      const p = Places.PLACES[place];
      skyNow.forEach((v, i) => v.lerp(skyGoal[i].fromArray(p.sky[i]), k));
      const ease = (color, hex) => color.lerp(goal.set(hex), k);
      ease(scene.fog.color, p.fog);
      ease(turfMat.color, p.turf);
      towerMats.forEach((m, i) => ease(m.color, p.towers[i]));
      if (!lights) return;
      const light = (l, [hex, intensity]) => { ease(l.color, hex); l.intensity += (intensity - l.intensity) * k; };
      ease(lights.hemi.color, p.hemi[0]);
      ease(lights.hemi.groundColor, p.hemi[1]);
      lights.hemi.intensity += (p.hemi[2] - lights.hemi.intensity) * k;
      light(lights.key, p.key);
      light(lights.rimL, p.rimL);
      light(lights.rimR, p.rimR);
    }
    /** Move the range to a game's place (`picker` or a game id). `instant` skips the colour fade. */
    function setPlace(id, { instant = false } = {}) {
      const next = Places.PLACES[id] ? id : 'picker';
      if (next !== place) {
        place = next;
        const p = Places.PLACES[place];
        buildTargets(p.shape);
        city.visible = p.city;
        moon.visible = p.moon;
        if (scenery) scenery.group.visible = false;
        if (!sceneries.has(place)) {
          const made = Places.createScenery(kit, place, { reducedMotion });
          sceneries.set(place, made);
          group.add(made.group);
        }
        scenery = sceneries.get(place);
        scenery.group.visible = true;
        blend = 0;
      }
      if (instant) { applyPlace(1); blend = 1; }
    }
    setPlace('picker', { instant: true });

    return {
      group, bay, moon, setPlace,
      get place() { return place; },
      update(t, dt) {
        if (blend < 1) {
          blend = Math.min(1, blend + dt * 1.6);
          applyPlace(blend >= 1 ? 1 : Math.min(1, dt * 6));
        }
        scenery?.update(t, dt);
        updaters.forEach((u) => u(t, dt));
      },
      /** Ripple the LED rings (a few gentle pulses, never a full-screen flash). */
      celebrate(amount = 1) { excite = Math.min(1, Math.max(excite, amount * (reducedMotion ? 0.3 : 1))); },
      setPixelScale(px) { starMat.uniforms.uPx.value = px; },
      dispose() {
        sceneries.forEach((x) => x.dispose());
        sceneries.clear();
        group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        targetOwned.forEach((r) => r.dispose());
        owned.forEach((r) => r.dispose());
        group.removeFromParent();
      },
    };
  }

  const api = { createRange, DECK_Y, TEE, TARGETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShotLabKids3DRange = api;
})(typeof window !== 'undefined' ? window : globalThis);

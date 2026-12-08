'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const physics = require('../engine/physics');
const golfMod = require('../renderer/golfGame');
const links3d = require('../renderer/links3d');

function makeMock2DCanvas() {
  const fillTextCalls = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    setTransform: () => {},
    clearRect: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    arc: () => {},
    stroke: () => {},
    fill: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    ellipse: () => {},
    save: () => {},
    restore: () => {},
    setLineDash: () => {},
    fillText: (...args) => fillTextCalls.push(args),
  };
  return {
    width: 640,
    height: 340,
    clientWidth: 640,
    clientHeight: 340,
    getContext: (kind) => (kind === '2d' ? ctx : null),
    fillTextCalls,
  };
}

test('UMD physics.js: browser VM global, wind, terrainHeightFn, unroundedPoints, rollout surfaces & transforms', () => {
  const physSrc = fs.readFileSync(path.join(__dirname, '..', 'engine', 'physics.js'), 'utf8');
  const ctx = vm.createContext({ Math, Object, Array, Number, Boolean, String });
  ctx.window = ctx;
  vm.runInContext(physSrc, ctx);
  assert.ok(ctx.ShotLabPhysics && typeof ctx.ShotLabPhysics.simulateBallFlight === 'function', 'UMD must expose window.ShotLabPhysics');

  // 1. Headwind vs calm vs tailwind carry delta
  const baseParams = { ballSpeedMph: 150, vlaDeg: 12.5, hlaDeg: 0, totalSpinRpm: 2700, spinAxisDeg: 0 };
  const calm = physics.simulateBallFlight(baseParams);
  const headwind = physics.simulateBallFlight({ ...baseParams, windMph: 15, windDirDeg: 180 });
  const tailwind = physics.simulateBallFlight({ ...baseParams, windMph: 15, windDirDeg: 0 });
  assert.ok(headwind.carryYds < calm.carryYds - 12, `headwind (${headwind.carryYds}) must carry shorter than calm (${calm.carryYds})`);
  assert.ok(tailwind.carryYds > calm.carryYds + 8, `tailwind (${tailwind.carryYds}) must carry longer than calm (${calm.carryYds})`);

  // 2. L->R (+90) vs R->L (-90) crosswind drift
  const crossLR = physics.simulateBallFlight({ ...baseParams, windMph: 14, windDirDeg: 90 });
  const crossRL = physics.simulateBallFlight({ ...baseParams, windMph: 14, windDirDeg: -90 });
  assert.ok(crossLR.offlineYds > 6, `L->R crosswind must drift +right, got ${crossLR.offlineYds}`);
  assert.ok(crossRL.offlineYds < -6, `R->L crosswind must drift -left, got ${crossRL.offlineYds}`);
  assert.ok(Math.abs(crossLR.offlineYds + crossRL.offlineYds) < 1.0, 'Symmetric crosswinds should mirror offline drift');

  // 3. terrainHeightFn uphill vs downhill landing
  const flat = physics.simulateBallFlight({ ...baseParams, terrainHeightFn: () => 0, startElevationM: 0 });
  const uphill = physics.simulateBallFlight({ ...baseParams, terrainHeightFn: () => 12.0, startElevationM: 0 }); // +12m higher green
  const downhill = physics.simulateBallFlight({ ...baseParams, terrainHeightFn: () => -12.0, startElevationM: 0 }); // -12m lower green
  assert.ok(uphill.carryYds > 150, `uphill (${uphill.carryYds}) must not terminate early during ascent`);
  assert.ok(uphill.carryYds < flat.carryYds - 8, `uphill (${uphill.carryYds}) < flat (${flat.carryYds})`);
  assert.ok(downhill.carryYds > flat.carryYds + 8, `downhill (${downhill.carryYds}) > flat (${flat.carryYds})`);
  assert.ok(downhill.hangTimeSec > uphill.hangTimeSec, 'downhill hangTime > uphill hangTime');

  // 4. unroundedPoints: true + landingState
  const exact = physics.simulateBallFlight({
    ballSpeedMph: 120,
    vlaDeg: 16.3,
    totalSpinRpm: 7097,
    unroundedPoints: true,
    includePoints: true,
  });
  assert.ok(exact.points.length > 100, 'unroundedPoints emits full RK4 step resolution');
  assert.ok(Number.isFinite(exact.points[1].xM) && Number.isFinite(exact.points[1].yM) && Number.isFinite(exact.points[1].zM));
  assert.ok(exact.points[1].x !== Math.round(exact.points[1].x * 10) / 10 || exact.points[2].x !== Math.round(exact.points[2].x * 10) / 10, 'unroundedPoints must not quantize to 0.1 yd');
  assert.ok(exact.landingState && Number.isFinite(exact.landingState.speedMps));
  assert.ok(exact.landingState.vyMps < 0);
  assert.ok(exact.landingState.backSpinRpm > 0);

  // 5. simulateBounceAndRollout across surfaces + Stimp 9 vs 12 + high-backspin check + water
  const driverFlight = physics.simulateBallFlight({ ballSpeedMph: 155, vlaDeg: 12, totalSpinRpm: 2500 });
  const fwRoll = physics.simulateBounceAndRollout(driverFlight.landingState, { surface: 'fairway', slopeX: 0, slopeZ: 0 });
  const roughRoll = physics.simulateBounceAndRollout(driverFlight.landingState, { surface: 'rough', slopeX: 0, slopeZ: 0 });
  const bunkerRoll = physics.simulateBounceAndRollout(driverFlight.landingState, { surface: 'bunker', slopeX: 0, slopeZ: 0 });
  const waterRoll = physics.simulateBounceAndRollout(driverFlight.landingState, { surface: 'water' });

  assert.ok(fwRoll.rollYds > roughRoll.rollYds, `fairway (${fwRoll.rollYds}) > rough (${roughRoll.rollYds})`);
  assert.ok(roughRoll.rollYds > bunkerRoll.rollYds, `rough (${roughRoll.rollYds}) > bunker (${bunkerRoll.rollYds})`);
  assert.ok(bunkerRoll.rollYds <= 3.0, `bunker roll (${bunkerRoll.rollYds}) must stop quickly`);
  assert.deepEqual(waterRoll, { rollYds: 0, endOffsetX: 0, endOffsetZ: 0, bouncePoints: [] });

  const lowSpinIron = physics.simulateBallFlight({ ballSpeedMph: 135, vlaDeg: 13, totalSpinRpm: 3400 });
  const stimp9 = physics.simulateBounceAndRollout(lowSpinIron.landingState, { surface: 'green', stimp: 9 });
  const stimp12 = physics.simulateBounceAndRollout(lowSpinIron.landingState, { surface: 'green', stimp: 12 });
  assert.ok(stimp12.rollYds > stimp9.rollYds, `Stimp 12 (${stimp12.rollYds}) must roll farther than Stimp 9 (${stimp9.rollYds})`);

  const highSpinWedge = physics.simulateBallFlight({ ballSpeedMph: 95, vlaDeg: 32, totalSpinRpm: 10500 });
  const wedgeCheck = physics.simulateBounceAndRollout(highSpinWedge.landingState, { surface: 'green', stimp: 11 });
  assert.ok(wedgeCheck.endOffsetX < 0, `High-backspin wedge must spin backward (got endOffsetX=${wedgeCheck.endOffsetX})`);

  const midIron = physics.simulateBallFlight({ ballSpeedMph: 120, vlaDeg: 18, totalSpinRpm: 7000 });
  const midIronRoll = physics.simulateBounceAndRollout(midIron.landingState, { surface: 'green', stimp: 11 });
  const fiveIron = physics.simulateBallFlight({ ballSpeedMph: 132, vlaDeg: 14, totalSpinRpm: 5000 });
  const fiveIronRoll = physics.simulateBounceAndRollout(fiveIron.landingState, { surface: 'green', stimp: 11 });
  assert.ok(fiveIronRoll.endOffsetX > 0, `5-iron (~5000 rpm) must roll forward (got ${fiveIronRoll.endOffsetX})`);
  assert.ok(wedgeCheck.endOffsetX < midIronRoll.endOffsetX, `SW (${wedgeCheck.endOffsetX}) must bite more than 7I (${midIronRoll.endOffsetX})`);
  assert.ok(fwRoll.bouncePoints.length > 0 && fwRoll.bouncePoints.every((bp) => Number.isFinite(bp.hopFt) && bp.hopFt >= 0));
  assert.ok(fwRoll.bouncePoints.some((bp) => bp.hopFt > 0), 'bouncePoints must emit positive mid-hop hopFt AGL');
  assert.ok(fwRoll.bouncePoints.some((bp) => bp.hopFt === 0), 'bouncePoints must emit hopFt === 0 on ground contacts/roll');

  // 6. toThreeVec & toUnrealCm coordinate transforms
  const pt = { x: 137, y: 15, z: -4.5 };
  assert.deepEqual(physics.toThreeVec(pt), { x: -4.5, y: 5, z: -137 });
  const ue = physics.toUnrealCm(pt);
  assert.ok(Math.abs(ue.x - 137 * 91.44) < 1e-6);
  assert.ok(Math.abs(ue.y - (-4.5 * 91.44)) < 1e-6);
  assert.ok(Math.abs(ue.z - 15 * 30.48) < 1e-6);
});

test('golfGame.js: 9 holes, terrain, TEE_PRESETS, CTP 10-shot, Scramble 2-4p, test swings & 2.5D canvas', () => {
  // 1. 9 holes & terrain validation
  assert.equal(golfMod.LINKS_HOLES.length, 9);
  const seenIds = new Set();
  for (let i = 0; i < golfMod.LINKS_HOLES.length; i += 1) {
    const hole = golfMod.LINKS_HOLES[i];
    assert.equal(hole.num, i + 1);
    assert.ok(!seenIds.has(hole.id), `Duplicate hole id ${hole.id}`);
    seenIds.add(hole.id);
    assert.ok(hole.yds >= 50 && hole.par >= 3 && hole.par <= 5);

    // Terrain heights & slopes finite across the hole
    for (const [x, y] of [[0, 0], [hole.green.cx, hole.green.cy], [-25, hole.yds * 0.5], [25, hole.yds * 0.5]]) {
      const h = golfMod.getHoleTerrainHeightFt(hole, x, y);
      const sl = golfMod.getHoleTerrainSlope(hole, x, y);
      assert.ok(Number.isFinite(h), `Non-finite height on hole ${hole.id}`);
      assert.ok(Number.isFinite(sl.slopeX) && Number.isFinite(sl.slopeZ) && Number.isFinite(sl.gradePct));
    }

    // All 4 tee presets never spawn in water, bunker, or on green
    let prevDist = Infinity;
    for (const presetId of ['back', 'middle', 'forward', 'kid']) {
      const origin = golfMod.computeTeeOrigin(hole, presetId);
      const lie = golfMod.classifyLandingLie(hole, origin.x, origin.y);
      assert.notEqual(lie, 'water', `Hole #${hole.num} preset ${presetId} spawned in water`);
      assert.notEqual(lie, 'bunker', `Hole #${hole.num} preset ${presetId} spawned in bunker`);
      assert.notEqual(lie, 'green', `Hole #${hole.num} preset ${presetId} spawned on green`);
      const dist = Math.hypot(hole.green.cx - origin.x, hole.green.cy - origin.y);
      assert.ok(dist <= prevDist + 1.5, `Tee preset ${presetId} distance (${dist}) expected <= previous (${prevDist}) on #${hole.num}`);
      prevDist = dist;
    }

    // simulateTestSwing('good'|'slice'|'water') + renderGolfHoleCanvas across all 9 holes
    const gGood = golfMod.createGolfGameStore();
    gGood.loadHole(i);
    const resGood = gGood.simulateTestSwing('good');
    assert.equal(resGood.recorded, true);
    assert.notEqual(resGood.outcome, 'water', `Good swing on #${hole.num} must stay dry`);
    assert.ok(resGood.flight.points3d.length >= 10);
    assert.equal(golfMod.renderGolfHoleCanvas(makeMock2DCanvas(), gGood.state, 1.0), true);

    const gSlice = golfMod.createGolfGameStore();
    gSlice.loadHole(i);
    const resSlice = gSlice.simulateTestSwing('slice');
    assert.equal(resSlice.recorded, true);
    assert.ok(resSlice.flight.to.x > 0, `Slice on #${hole.num} must go right (+x), got ${resSlice.flight.to.x}`);
    assert.equal(golfMod.renderGolfHoleCanvas(makeMock2DCanvas(), gSlice.state, 0.7), true);

    const gWater = golfMod.createGolfGameStore();
    gWater.loadHole(i);
    const resWater = gWater.simulateTestSwing('water');
    assert.equal(resWater.recorded, true);
    assert.equal(resWater.outcome, 'water', `Water swing on #${hole.num} must hit water`);
    assert.equal(golfMod.renderGolfHoleCanvas(makeMock2DCanvas(), gWater.state, 1.0), true);
  }

  // High-backspin real Launch Pro shot on green checks back properly (carry > total)
  const spinStore = golfMod.createGolfGameStore();
  spinStore.loadHole(0);
  const spinShot = spinStore.applyShot({ club: 'PW', ball: { speed: 102, vla: 26, hla: 0, spin: 10200, spin_axis: 0 } });
  assert.equal(spinShot.recorded, true);
  assert.ok(spinShot.flight.totalYds < spinShot.flight.carryYds, `High-spin wedge must check back (${spinShot.flight.totalYds} < ${spinShot.flight.carryYds})`);

  // 2. CTP 10-shot challenge completion & summary stats
  const ctpStore = golfMod.createGolfGameStore();
  assert.equal(ctpStore.setGameMode('ctp'), 'ctp');
  const seenCtpHoles = new Set();
  for (let shot = 1; shot <= 10; shot += 1) {
    seenCtpHoles.add(ctpStore.currentHole().id);
    const r = ctpStore.simulateTestSwing(shot === 1 ? 'water' : 'good');
    assert.equal(r.recorded, true);
    assert.equal(r.attempt, shot);
    assert.equal(r.ctpComplete, shot === 10);
  }
  assert.equal(seenCtpHoles.size, golfMod.CTP_HOLE_IDS.length, 'CTP must rotate across all CTP_HOLE_IDS');
  assert.equal(ctpStore.applyShot({ club: '9I', flight: { carryYds: 130, totalYds: 130 } }).reason, 'ctp_complete');
  const ctpSummary = ctpStore.getScorecardSummary();
  assert.equal(ctpSummary.ctp.attempts, 10);
  assert.equal(ctpSummary.ctp.complete, true);
  assert.equal(ctpSummary.ctp.girCount, 9);
  assert.ok(Number.isFinite(ctpSummary.ctp.bestFt) && Number.isFinite(ctpSummary.ctp.avgFt));

  // 3. Family Scramble (2-4 players): handicap tees, turn rotation, best-ball & all-water penalty
  const scrStore = golfMod.createGolfGameStore();
  scrStore.setPlayers([
    { id: 'dad', name: 'Dad', teePreset: 'back' },
    { id: 'mom', name: 'Mom', teePreset: 'forward' },
    { id: 'sis', name: 'Sis', teePreset: 'middle' },
    { id: 'kid', name: 'Kid', teePreset: 'kid' },
  ]);
  assert.equal(scrStore.setGameMode('scramble'), 'scramble');
  scrStore.loadHole(2); // #3 Cape Par 4 (385y)
  assert.equal(scrStore.state.players.length, 4);
  assert.equal(scrStore.state.ballPos.y, 0, 'Player 1 starts at Back tee (y=0)');

  // All 4 hit tee shots: Dad in rough (180y, 22y right), Mom in water, Sis fairway (60ft from pin? no, 150y out), Kid closer fairway (95y out)
  const t1 = scrStore.applyShot({ club: 'DR', flight: { carryYds: 200, totalYds: 215, offlineYds: 25 } });
  assert.equal(t1.scrambleCycleComplete, false);
  assert.equal(scrStore.state.activePlayerIdx, 1);
  assert.ok(scrStore.state.ballPos.y > 100, 'Player 2 (Forward tee) moves up to Forward tee origin');

  const t2 = scrStore.applyShot({ club: '7I', flight: { carryYds: 100, totalYds: 100, offlineYds: -35 } }); // water left
  assert.equal(t2.candidateOutcome, 'water');
  assert.equal(scrStore.state.activePlayerIdx, 2);

  const t3 = scrStore.applyShot({ club: 'DR', flight: { carryYds: 185, totalYds: 195, offlineYds: 0 } });
  assert.equal(t3.scrambleCycleComplete, false);
  assert.equal(scrStore.state.activePlayerIdx, 3);

  const t4 = scrStore.applyShot({ club: 'SW', flight: { carryYds: 95, totalYds: 100, offlineYds: 0 } }); // Kid from ~231y hits to ~331y (54y from pin -> closest!)
  assert.equal(t4.scrambleCycleComplete, true);
  assert.equal(t4.strokeNum, 1);
  assert.equal(scrStore.state.activePlayerIdx, 0);
  assert.ok(t4.verdict.includes('Kid'), `Expected Kid's closest shot to win best ball, got: ${t4.verdict}`);
  assert.ok(scrStore.state.remainingYds < 70, `Expected <70y left from Kid best ball, got ${scrStore.state.remainingYds}`);

  // All-water penalty on Island Par 3 in 2-player scramble + nextHole uses Player 1 teePreset
  const scr2 = golfMod.createGolfGameStore();
  scr2.setPlayers([
    { id: 'p1', name: 'P1', teePreset: 'forward' },
    { id: 'p2', name: 'P2', teePreset: 'kid' },
  ]);
  scr2.setGameMode('scramble');
  scr2.loadHole(0); // Island Par 3
  const w1 = scr2.simulateTestSwing('water');
  assert.equal(w1.scrambleCycleComplete, false);
  const w2 = scr2.simulateTestSwing('water');
  assert.equal(w2.scrambleCycleComplete, true);
  assert.equal(w2.outcome, 'water');
  assert.equal(scr2.state.strokeNum, 2, 'All-water scramble cycle must incur +1 penalty (2 strokes)');

  // Complete hole in gimme & advance to Hole 2 -> verify Player 1 forward tee applied even after 'holed'
  scr2.applyShot({ club: '9I', flight: { carryYds: 99, totalYds: 99, offlineYds: 1 } });
  scr2.applyShot({ club: '9I', flight: { carryYds: 99, totalYds: 99, offlineYds: 1 } });
  assert.equal(scr2.state.lie, 'holed');
  scr2.nextHole();
  assert.equal(scr2.state.holeIdx, 1);
  assert.deepEqual(
    scr2.state.ballPos,
    golfMod.computeTeeOrigin(golfMod.LINKS_HOLES[1], 'forward'),
    'nextHole in scramble must place ball at Player 1 teePreset origin'
  );

  // 4. P0/P1 regressions: live RK4 launch-pro override, slow off-green roller, deferred CTP, drop zone, Scramble & geometry
  // Live Launch Pro payload without useExplicitDistance runs RK4 wind/terrain instead of trusting inflated metrics.effectiveCarry
  const lpStore = golfMod.createGolfGameStore();
  lpStore.loadHole(0); // Hole #1 has 6 mph R->L wind (windVecX: -1.0)
  const lpShot = lpStore.applyShot({
    club: '7I',
    ball: { speed: 105, vla: 18, hla: 0, spin: 6500, spin_axis: 0 },
    metrics: { effectiveCarry: 230, totalYds: 245 },
    flight: { carryYds: 230, totalYds: 245, offlineYds: 0 },
  });
  assert.equal(lpShot.recorded, true);
  assert.ok(lpShot.flight.carryYds < 160, `Live Launch Pro payload must use RK4 physics (~120y) rather than inflated explicit carry (${lpShot.flight.carryYds})`);
  assert.ok(lpShot.flight.to.x < -1.0, `Live Launch Pro RK4 flight must drift with R->L crosswind, got to.x=${lpShot.flight.to.x}`);

  // Slow off-green roller (vla <= 0 topped iron or chip/putt from fairway/tee) advances cleanly instead of no_distance
  const rollerStore = golfMod.createGolfGameStore();
  rollerStore.loadHole(2); // #3 Cape fairway ahead
  const toppedRoller = rollerStore.applyShot({ club: '7I', ball: { speed: 32, vla: 0, hla: 0 } });
  assert.equal(toppedRoller.recorded, true);
  assert.equal(toppedRoller.flight.carryYds, 0);
  assert.ok(toppedRoller.flight.totalYds > 10 && rollerStore.state.ballPos.y > 10, 'Topped vla=0 off-green roller must advance downrange');
  const offGreenPutt = rollerStore.applyShot({ club: 'PT', isPutt: true, ball: { speed: 18, vla: 0, hla: 0 } });
  assert.equal(offGreenPutt.recorded, true);
  assert.ok(offGreenPutt.flight.totalYds > 2, 'Slow off-green putter roller must also advance cleanly');

  // CTP deferred advance + ctpBestFt monotonicity (only improved by closer non-water shot)
  const ctpDeferred = golfMod.createGolfGameStore();
  ctpDeferred.setGameMode('ctp');
  const startCtpHoleIdx = ctpDeferred.state.holeIdx;
  const d1 = ctpDeferred.applyShot({ club: '8I', useExplicitDistance: true, flight: { carryYds: 130, totalYds: 132, offlineYds: 2 } });
  assert.equal(d1.recorded, true);
  assert.equal(ctpDeferred.state.holeIdx, startCtpHoleIdx, 'applyShot in CTP must defer holeIdx advance until animation completes');
  assert.notEqual(ctpDeferred.state.ctpPendingNextHole, null);
  const firstBest = ctpDeferred.state.ctpBestFt;
  assert.equal(ctpDeferred.advanceCtpHole(), true);
  assert.notEqual(ctpDeferred.state.holeIdx, startCtpHoleIdx);
  assert.equal(ctpDeferred.state.ctpPendingNextHole, null);
  // Second shot much farther away -> ctpBestFt must stay equal to firstBest
  ctpDeferred.applyShot({ club: '8I', useExplicitDistance: true, flight: { carryYds: 40, totalYds: 45, offlineYds: 20 } });
  assert.equal(ctpDeferred.state.ctpBestFt, firstBest, 'ctpBestFt must not be overwritten by a worse attempt');

  // Water shot preserves lastFlight.outcome === 'water' + holeIdx for drop-zone UI even though ball resets to dry tee
  const dzStore = golfMod.createGolfGameStore();
  dzStore.loadHole(0);
  const dzWater = dzStore.simulateTestSwing('water');
  assert.equal(dzWater.outcome, 'water');
  assert.equal(dzStore.state.lie, 'tee');
  assert.equal(dzStore.state.lastFlight.outcome, 'water');
  assert.equal(dzStore.state.lastFlight.holeIdx, 0);
  const dzMoved = dzStore.useDropZone();
  assert.equal(dzMoved.ok, true);
  assert.equal(dzStore.state.lastFlight.dropZoneUsed, true);
  assert.deepEqual(dzStore.state.ballPos, golfMod.LINKS_HOLES[0].dropZone);

  // Scramble setPlayers preserves surviving candidates + shotLog uses integer strokes
  const scrPres = golfMod.createGolfGameStore();
  scrPres.setPlayers([
    { id: 'dad', name: 'Dad', teePreset: 'back' },
    { id: 'kid', name: 'Kid', teePreset: 'kid' },
  ]);
  scrPres.setGameMode('scramble');
  scrPres.loadHole(2);
  scrPres.applyShot({ club: 'DR', flight: { carryYds: 210, totalYds: 225, offlineYds: 0 } });
  assert.equal(scrPres.state.shotLog[0].stroke, 1, 'Scramble shotLog stroke must be integer 1 on Stroke 1');
  scrPres.setPlayers([
    { id: 'mom', name: 'Mom', teePreset: 'forward' },
    { id: 'dad', name: 'Dad', teePreset: 'back' },
  ]);
  assert.equal(scrPres.state.scrambleCandidates.length, 1, 'setPlayers must preserve surviving scramble candidates');
  assert.equal(scrPres.state.scrambleCandidates[0].playerIndex, 1);

  // Hole #1 bunker elevation dry shield & kid <= forward yardage; Hole #9 non-overlapping waterZones
  const h1 = golfMod.LINKS_HOLES[0];
  for (const b of h1.bunkers) {
    assert.ok(golfMod.getHoleTerrainHeightFt(h1, b.cx, b.cy) > -0.7, 'Hole #1 bunker must sit above water level');
  }
  const h1Kid = golfMod.computeTeeOrigin(h1, 'kid');
  const h1Fwd = golfMod.computeTeeOrigin(h1, 'forward');
  assert.ok(
    Math.hypot(h1.green.cx - h1Kid.x, h1.green.cy - h1Kid.y) <= Math.hypot(h1.green.cx - h1Fwd.x, h1.green.cy - h1Fwd.y) + 1e-6,
    'Hole #1 kid tee must be <= forward tee yardage'
  );
  const h9Boxes = golfMod.LINKS_HOLES[8].waterZones;
  assert.equal(h9Boxes.length, 2);
  const [bA, bB] = h9Boxes;
  const xOverlap = Math.min(bA.xMax ?? Infinity, bB.xMax ?? Infinity) - Math.max(bA.xMin ?? -Infinity, bB.xMin ?? -Infinity);
  const yOverlap = Math.min(bA.yMax ?? Infinity, bB.yMax ?? Infinity) - Math.max(bA.yMin ?? -Infinity, bB.yMin ?? -Infinity);
  assert.ok(xOverlap <= 0 || yOverlap <= 0, 'Hole #9 waterZones must not overlap');
});

test('links3d.js: syntax, strict CSP, Node WebGL safety, real Three.js & mocked WebGLRenderer lifecycle + full disposal', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'links3d.js'), 'utf8');
  new vm.Script(src);
  assert.ok(!/onclick=|onchange=|https?:\/\/|blob:/i.test(src), 'links3d.js must adhere strictly to Electron CSP');

  // 1. Safe in Node without WebGL / THREE
  assert.equal(links3d.isWebGLAvailable(), false);
  const noopRenderer = links3d.createLinks3DRenderer(null);
  assert.equal(noopRenderer.mount(), false);
  assert.equal(noopRenderer.isMounted(), false);
  assert.equal(noopRenderer.loadHole(golfMod.LINKS_HOLES[0]), false);
  assert.equal(noopRenderer.syncState(golfMod.createGolfGameStore().state), false);
  assert.equal(noopRenderer.animateFlight({ from: { x: 0, y: 0 }, to: { x: 0, y: 100 } }), false);
  assert.equal(noopRenderer.resize(800, 450), false);
  assert.equal(noopRenderer.resetCamera(), false);
  noopRenderer.dispose();
  noopRenderer.dispose();

  // UMD window.ShotLabLinks3D + isWebGLAvailable browser detection
  const prevDoc = globalThis.document;
  const prevWinThree = globalThis.THREE;
  try {
    const umdCtx = vm.createContext({ Math, Object, Array, Number, Boolean, String, Set, Float32Array });
    umdCtx.window = umdCtx;
    vm.runInContext(src, umdCtx);
    assert.ok(umdCtx.ShotLabLinks3D && typeof umdCtx.ShotLabLinks3D.createLinks3DRenderer === 'function');
    umdCtx.THREE = { WebGLRenderer: function () {} };
    let loseContextCalled = 0;
    umdCtx.document = {
      createElement: () => ({
        getContext: (k) => (k === 'webgl2' ? { getExtension: (ext) => (ext === 'WEBGL_lose_context' ? { loseContext() { loseContextCalled += 1; } } : null) } : null),
      }),
    };
    assert.equal(umdCtx.ShotLabLinks3D.isWebGLAvailable(), true);
    assert.equal(loseContextCalled, 1, 'isWebGLAvailable must immediately release probe context via WEBGL_lose_context');
    umdCtx.document = { createElement: () => ({ getContext: () => null }) };
    assert.equal(umdCtx.ShotLabLinks3D.isWebGLAvailable(), false);
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevWinThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevWinThree;
  }

  // 2. Full lifecycle test with REAL Three.js geometry/scene classes + spy WebGLRenderer/OrbitControls
  const threeSrc = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'vendor', 'three.bundle.min.js'), 'utf8');
  const vmCtx = vm.createContext({
    window: {},
    self: {},
    document: undefined,
    navigator: {},
    console,
    performance,
    Math,
    Float32Array,
    Set,
    Array,
    Number,
    Object,
  });
  vmCtx.window = vmCtx;
  vmCtx.self = vmCtx;
  vm.runInContext(threeSrc, vmCtx);
  const RealTHREE = vmCtx.THREE;

  const stats = {
    renderCalls: 0,
    resizeCalls: [],
    rendererDisposed: 0,
    controlsDisposed: 0,
    lastScene: null,
    injectedTextures: 0,
    geoDisposed: new Set(),
    matDisposed: new Set(),
    texDisposed: new Set(),
    addedListeners: {},
    removedListeners: {},
    rafScheduled: [],
    rafCancelled: [],
  };

  // Spy prototype .dispose() on BufferGeometry & Material without altering behavior
  const origGeoDispose = RealTHREE.BufferGeometry.prototype.dispose;
  const origMatDispose = RealTHREE.Material.prototype.dispose;
  RealTHREE.BufferGeometry.prototype.dispose = function spyGeoDispose() {
    stats.geoDisposed.add(this);
    return origGeoDispose.call(this);
  };
  RealTHREE.Material.prototype.dispose = function spyMatDispose() {
    stats.matDisposed.add(this);
    return origMatDispose.call(this);
  };

  const SpyTHREE = Object.assign({}, RealTHREE, {
    WebGLRenderer: class {
      constructor(opts) {
        this.domElement = opts.canvas;
        this.shadowMap = { enabled: false, type: null };
      }
      setPixelRatio() {}
      setSize(w, h) {
        stats.resizeCalls.push([w, h]);
      }
      render(scene, cam) {
        stats.renderCalls += 1;
        stats.lastScene = scene;
        // Inject synthetic Textures once to verify Scene traversal texture disposal
        if (stats.renderCalls === 1 && scene && typeof scene.traverse === 'function') {
          scene.traverse((obj) => {
            if (obj.material && !obj.material.map && stats.injectedTextures === 0) {
              stats.injectedTextures += 1;
              obj.material.map = {
                dispose() { stats.texDisposed.add(this); },
              };
            }
          });
        }
        assert.ok(scene && cam);
      }
      dispose() {
        stats.rendererDisposed += 1;
      }
    },
    OrbitControls: class {
      constructor() {
        this.target = new RealTHREE.Vector3();
        this.listeners = {};
      }
      addEventListener(evt, fn) {
        this.listeners[evt] = fn;
      }
      removeEventListener(evt, fn) {
        if (this.listeners[evt] === fn) delete this.listeners[evt];
      }
      update() {}
      dispose() {
        stats.controlsDisposed += 1;
      }
    },
  });

  const mockCanvas = {
    width: 640,
    height: 340,
    clientWidth: 640,
    clientHeight: 340,
    addEventListener(evt, fn) {
      stats.addedListeners[evt] = fn;
    },
    removeEventListener(evt, fn) {
      stats.removedListeners[evt] = fn;
    },
  };

  let nextRafId = 1;
  const rafCallbacks = new Map();
  const prevThree = globalThis.THREE;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;

  globalThis.THREE = SpyTHREE;
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextRafId;
    nextRafId += 1;
    rafCallbacks.set(id, fn);
    stats.rafScheduled.push(id);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    rafCallbacks.delete(id);
    stats.rafCancelled.push(id);
  };

  try {
    const r = links3d.createLinks3DRenderer(mockCanvas);
    assert.equal(r.mount(), true);
    assert.equal(r.isMounted(), true);
    assert.ok(typeof stats.addedListeners.webglcontextlost === 'function');
    assert.ok(typeof stats.addedListeners.webglcontextrestored === 'function');

    const store = golfMod.createGolfGameStore();
    store.loadHole(0);
    const snapshotBefore = JSON.stringify(store.state);

    assert.equal(r.loadHole(golfMod.LINKS_HOLES[0], store.state), true);
    assert.equal(r.syncState(store.state), true);
    assert.equal(JSON.stringify(store.state), snapshotBefore, 'links3d must never mutate golfGameStore.state');

    // Update gimme & aim and re-sync, verify gimme torus radius === gimmeFt / 3 & InstancedMesh trees & terrain coords
    store.setGimmeFt(12);
    store.setAim(8);
    assert.equal(r.syncState(store.state), true);

    const found = { torusRadii: [], instancedTrees: 0, terrainChecked: false };
    stats.lastScene.traverse((obj) => {
      if (obj.isInstancedMesh) found.instancedTrees += 1;
      if (obj.geometry && obj.geometry.type === 'TorusGeometry') {
        found.torusRadii.push(obj.geometry.parameters.radius);
      }
      if (!found.terrainChecked && obj.geometry && obj.geometry.type === 'PlaneGeometry' && obj.geometry.attributes.color) {
        found.terrainChecked = true;
        const pos = obj.geometry.attributes.position;
        const vx = pos.getX(0);
        const vy = pos.getY(0);
        const vz = pos.getZ(0);
        const expectedY = golfMod.getHoleTerrainHeightFt(golfMod.LINKS_HOLES[0], vx, -vz) / 3.0;
        assert.ok(Math.abs(vy - expectedY) < 1e-4, `Terrain vertex Y (${vy}) must match toThreeVec terrainHeightFt/3 (${expectedY})`);
      }
    });
    assert.ok(found.terrainChecked, 'Procedural vertex-colored terrain PlaneGeometry must exist');
    assert.equal(found.instancedTrees, 2, 'Trees should render via 2 InstancedMeshes (trunks + canopies)');
    assert.ok(found.torusRadii.includes(4), `Dynamic gimme torus radius must equal gimmeFt/3 (4), got ${found.torusRadii}`);

    // Load Hole #9 (multiple waterZones) and back to #1
    assert.equal(r.loadHole(golfMod.LINKS_HOLES[8], store.state), true);
    assert.equal(r.loadHole(golfMod.LINKS_HOLES[0], store.state), true);
    assert.equal(r.animateFlight({ holeIdx: 8, points3d: [], from: { x: 0, y: 0 }, to: { x: 0, y: 100 } }), false, 'animateFlight must reject mismatched flight.holeIdx');

    // Camera modes + reset + resize
    assert.equal(r.setCameraMode('chase'), 'chase');
    assert.equal(r.getCameraMode(), 'chase');
    assert.equal(r.setCameraMode('pin'), 'pin');
    assert.equal(r.getCameraMode(), 'pin');
    assert.equal(r.setCameraMode('bogus'), 'pin');
    assert.equal(r.resetCamera(), true);
    assert.equal(r.resize(960, 540), true);
    assert.deepEqual(stats.resizeCalls[stats.resizeCalls.length - 1], [960, 540]);

    // Trigger animateFlight with water splash and drive RAF frames to completion
    const waterShot = store.simulateTestSwing('water');
    let flightDone = false;
    assert.equal(r.animateFlight(waterShot.flight, () => { flightDone = true; }), true);
    assert.ok(stats.rafScheduled.length >= 1, 'animateFlight should schedule RAF');

    // Drive RAF frames forward using synthetic timestamps until flightDone fires (and splash RAF is active!)
    let simTime = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 100;
    let safety = 0;
    while (!flightDone && rafCallbacks.size > 0 && safety < 20) {
      const entries = [...rafCallbacks.entries()];
      rafCallbacks.clear();
      simTime += 400;
      for (const [, fn] of entries) fn(simTime);
      safety += 1;
    }
    assert.equal(flightDone, true, 'animateFlight must invoke onDone upon completion');

    // Simulate webglcontextlost mid-flight and webglcontextrestored -> triggers deferred callback
    store.loadHole(0);
    let lostCbFired = false;
    assert.equal(r.animateFlight(store.simulateTestSwing('good').flight, () => { lostCbFired = true; }), true);
    let prevented = false;
    stats.addedListeners.webglcontextlost({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(lostCbFired, true, 'webglcontextlost must invoke pending animateFlight callback');
    const rendersWhileLost = stats.renderCalls;
    r.resize(640, 340);
    assert.equal(stats.renderCalls, rendersWhileLost, 'must not render while WebGL context is lost');
    stats.addedListeners.webglcontextrestored();
    assert.ok(stats.renderCalls > rendersWhileLost, 'restoring WebGL context resumes rendering');

    // Start another flight and call dispose() MID-FLIGHT to verify active RAF cancellation + full resource disposal
    store.loadHole(0);
    const goodShot = store.simulateTestSwing('good');
    assert.equal(r.animateFlight(goodShot.flight), true);
    assert.ok(rafCallbacks.size > 0, 'mid-flight RAF should be active before dispose()');

    r.dispose();
    r.dispose(); // idempotent second call

    assert.equal(r.isMounted(), false);
    assert.equal(stats.rendererDisposed, 1, 'WebGLRenderer.dispose() must be called exactly once');
    assert.equal(stats.controlsDisposed, 1, 'OrbitControls.dispose() must be called exactly once');
    assert.ok(stats.geoDisposed.size >= 5, `Expected geometries disposed (got ${stats.geoDisposed.size})`);
    assert.ok(stats.matDisposed.size >= 4, `Expected materials disposed (got ${stats.matDisposed.size})`);
    assert.equal(stats.texDisposed.size, 1, 'Expected texture disposed');
    assert.ok(stats.rafCancelled.length >= 1, 'Expected active RAF cancelled on dispose()');
    assert.equal(stats.removedListeners.webglcontextlost, stats.addedListeners.webglcontextlost);
    assert.equal(stats.removedListeners.webglcontextrestored, stats.addedListeners.webglcontextrestored);
    assert.equal(r.syncState(store.state), false, 'syncState after dispose is a safe no-op');
  } finally {
    RealTHREE.BufferGeometry.prototype.dispose = origGeoDispose;
    RealTHREE.Material.prototype.dispose = origMatDispose;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
    if (prevCancelRaf === undefined) delete globalThis.cancelAnimationFrame;
    else globalThis.cancelAnimationFrame = prevCancelRaf;
  }
});

test('Game Lab P0-P2 guards: quarantine DB/IPC, Kids Zone focus preservation, Save Round guard & draft par max=180', async () => {
  const { SwingDatabase, isQuarantinedGameLabShot } = require('../engine/swingDb');
  const gameLabMod = require('../renderer/gameLabController');

  // 1. Persisted timestamp quarantine set + explicit session_id quarantine
  const qTs = '2026-12-01T10:15:30.000Z';
  const qSet = new Set([qTs]);
  assert.equal(isQuarantinedGameLabShot({ session_id: 'gamelab_arcade' }), true);
  assert.equal(isQuarantinedGameLabShot({ ts: qTs }, qSet), true);
  assert.equal(isQuarantinedGameLabShot({ ts: '2026-12-01T10:15:31.000Z', session_id: 'practice' }, qSet), false);

  const db = new SwingDatabase(':memory:');
  db.setGameLabQuarantineIds([qTs]);
  assert.equal(
    db.upsertShot({ id: 's_q', ts: qTs, raw: { ts: qTs }, metrics: { ballSpeed: 120 }, flight: { carryYds: 150 } }, { source: 'live' }),
    null,
    'SwingDatabase.upsertShot must skip shots matching persisted gameLabQuarantineIds'
  );

  // 2. main.js, app.js, links3d.js & index.html static invariant checks
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.ok(mainSrc.includes('preKidsRoutingMode'), 'main.js must preserve preKidsRoutingMode across Kids Zone');
  assert.ok(mainSrc.includes('pendingContextCleanupPromise'), 'main.js must track pendingContextCleanupPromise across window close & quit');
  assert.ok(mainSrc.includes('quarantineIds'), 'main.js must persist gameLab quarantineIds');
  assert.ok(mainSrc.includes('analyzeKidsShot'), 'main.js must fall back to analyzeKidsShot for low-speed kid shots');
  assert.ok(mainSrc.includes('gameLabHandledTs'), 'main.js must deduplicate delayed club-data re-sends in handleGameLabArcadeShot');
  assert.ok(/isQuarantined:[\s\S]{0,160}runtime\.shotRoutingMode === 'gamelab_arcade'/.test(mainSrc), 'shotVideo isQuarantined must exclude gamelab_arcade shots');

  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  assert.ok(/activeMode === 'gamelab' && !kidsZoneOpen/.test(appSrc), 'app.js must skip Game Lab shot/render handling while Kids Zone is open');
  assert.ok(/closeKidsZone[\s\S]+gameLabCtrl\?\.render\(state\)/.test(appSrc), 'closeKidsZone must re-render Game Lab if returning to 05 Game Lab');

  const linksSrc = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'links3d.js'), 'utf8');
  assert.ok(linksSrc.includes('WEBGL_lose_context'), 'links3d.js must lose probe WebGL context');
  assert.ok(linksSrc.includes('setDrawRange'), 'links3d.js must animate flight ribbon via setDrawRange');

  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  assert.ok(/<input[^>]*id="gl-gs-draft-par"[^>]*max="180"/.test(html), 'index.html #gl-gs-draft-par must allow max=180 for 36-hole courses');
  assert.ok(/img-src 'self' data: http:\/\/127\.0\.0\.1:\*/.test(html), 'index.html CSP img-src must allow http://127.0.0.1:* for P1-P10 phase thumbnails');

  // 3. gameLabController: tee selector disabled in Scramble, empty Save Round blocked, Synced 36-hole par scaling
  const makeEl = (id, value = '') => ({
    id,
    value,
    disabled: false,
    dataset: {},
    style: {},
    innerHTML: '',
    textContent: '',
    width: 640,
    height: 360,
    clientWidth: 640,
    clientHeight: 360,
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      toggle(c, f) { if (f === undefined) f = !this._s.has(c); if (f) this._s.add(c); else this._s.delete(c); },
      contains(c) { return this._s.has(c); },
    },
    getContext: () => null,
    querySelectorAll: () => [],
  });
  const ids = [
    'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro', 'links-canvas', 'links-3d-canvas',
    'gl-routing-badge', 'gl-mode-select', 'gl-tee-select', 'gl-links-title', 'gl-links-holes',
    'gl-links-hud', 'gl-links-players', 'gl-links-aim', 'gl-links-log', 'gl-links-leaderboard',
    'gl-btn-save-round', 'gl-gs-draft-name', 'gl-gs-draft-loc', 'gl-gs-draft-designer',
    'gl-gs-draft-par', 'gl-gs-draft-holes', 'gl-gs-draft-diff', 'gl-gs-draft-cats', 'gl-gs-draft-preview',
  ];
  const domMap = new Map(ids.map((id) => [id, makeEl(id)]));
  domMap.get('gl-gs-draft-name').value = 'Big Park';
  domMap.get('gl-gs-draft-designer').value = 'ShotLab-OPCD';
  domMap.get('gl-gs-draft-holes').value = '36';
  domMap.get('gl-gs-draft-par').value = '144';
  const saveCalls = [];
  const toasts = [];
  const store = golfMod.createGolfGameStore();
  const snap = {
    shotRoutingMode: 'practice',
    settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'scramble', rendererMode: '2d' }, wedgeMatrix: [] } },
  };
  const prevDoc = globalThis.document;
  globalThis.document = { querySelectorAll: () => [] };
  try {
    const ctrl = gameLabMod.createGameLabController({
      $: (id) => domMap.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async () => snap,
        setShotRoutingMode: async (m) => ({ ok: true, shotRoutingMode: m }),
        getGameLabRounds: async () => ({ rounds: [] }),
        saveGameLabRound: async (p) => { saveCalls.push(p); return { ok: true, rounds: [p] }; },
      },
      getState: () => snap,
      openDrawerWithDrill: () => {},
      showToast: (m) => toasts.push(m),
      golfGameStore: store,
    });
    ctrl.init();
    ctrl.render(snap);
    assert.equal(domMap.get('gl-tee-select').disabled, true, '#gl-tee-select must be disabled in Scramble mode');
    await domMap.get('gl-btn-save-round').onclick();
    assert.equal(saveCalls.length, 0, 'Save Round must block empty rounds before calling IPC');
    assert.ok(toasts.some((t) => /Complete at least 1 hole/i.test(t)));
    assert.ok(ctrl.buildCourseDraftSnippet().includes('"par": 144'), '36-hole draft par 144 must not clamp down to 74');
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('links3d Chase camera framing, polar crane orbital turn, double-render guard & 3D controller lifecycle', async () => {
  const vm = require('node:vm');
  const golfMod = require('../renderer/golfGame');
  const links3d = require('../renderer/links3d');
  const gameLabMod = require('../renderer/gameLabController');

  const threePath = path.join(__dirname, '..', 'renderer', 'vendor', 'three.bundle.min.js');
  const threeSrc = fs.readFileSync(threePath, 'utf8');
  const vmCtx = vm.createContext({ Math, Object, Array, Number, String, Boolean, JSON, console, setTimeout, clearTimeout });
  vm.runInContext(threeSrc, vmCtx);
  const RealTHREE = vmCtx.THREE;

  let simNow = 1000;
  let lastCam = null;
  let lastControls = null;
  let renderCalls = 0;
  let nextRafId = 1;
  const rafCallbacks = new Map();
  let reducedMotion = false;

  const SpyTHREE = Object.assign({}, RealTHREE, {
    WebGLRenderer: class {
      constructor(opts) {
        this.domElement = opts.canvas;
        this.shadowMap = { enabled: false, type: null };
      }
      setPixelRatio() {}
      setSize() {}
      render(scene, cam) {
        renderCalls += 1;
        lastCam = cam;
        if (lastControls) lastControls.cam = cam;
      }
      dispose() {}
    },
    OrbitControls: class {
      constructor(cam) {
        this.cam = cam || null;
        this.target = new RealTHREE.Vector3();
        this.listeners = {};
        this._prevSig = '';
        lastControls = this;
      }
      addEventListener(evt, fn) {
        this.listeners[evt] = fn;
      }
      removeEventListener(evt, fn) {
        if (this.listeners[evt] === fn) delete this.listeners[evt];
      }
      update() {
        const p = this.cam?.position;
        const sig = `${p ? `${p.x},${p.y},${p.z}` : ''}|${this.target.x},${this.target.y},${this.target.z}`;
        if (sig !== this._prevSig) {
          this._prevSig = sig;
          this.listeners.change?.();
        }
      }
      dispose() {}
    },
  });

  const makeEl = (id, value = '') => ({
    id,
    value,
    disabled: false,
    dataset: {},
    style: {},
    innerHTML: '',
    textContent: '',
    width: 640,
    height: 360,
    clientWidth: 640,
    clientHeight: 360,
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      toggle(c, f) { if (f === undefined) f = !this._s.has(c); if (f) this._s.add(c); else this._s.delete(c); },
      contains(c) { return this._s.has(c); },
    },
    getContext: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
    querySelectorAll: () => [],
  });

  const prevThree = globalThis.THREE;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;
  const prevWindow = globalThis.window;
  const prevPerf = globalThis.performance;
  const prevDoc = globalThis.document;

  globalThis.THREE = SpyTHREE;
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextRafId;
    nextRafId += 1;
    rafCallbacks.set(id, fn);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    rafCallbacks.delete(id);
  };
  globalThis.window = {
    matchMedia: () => ({ matches: reducedMotion }),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  globalThis.performance = { now: () => simNow };

  const stepAllRaf = (dtMs) => {
    simNow += dtMs;
    const entries = [...rafCallbacks.entries()];
    rafCallbacks.clear();
    for (const [, fn] of entries) {
      fn(simNow);
    }
    return entries.length;
  };

  try {
    // 1. computeCameraFraming checks: >= 30y, < 30y short putt, and degenerate ball===pin (rawDist===0)
    const canvas = makeEl('links-3d-canvas');
    const r = links3d.createLinks3DRenderer(canvas);
    assert.equal(r.mount(), true);
    r.setCameraMode('chase');
    const store = golfMod.createGolfGameStore();
    store.loadHole(0);
    r.loadHole(golfMod.LINKS_HOLES[0], store.state);

    // Long tee shot framing (> 30y from pin at y=137)
    store.state.ballPos = { x: 0, y: 0 };
    r.syncState(store.state);
    const distFromBallLong = Math.hypot(lastCam.position.x, lastCam.position.z);
    assert.ok(distFromBallLong > 15 && distFromBallLong < 30, `Expected Chase behind ~22y, got ${distFromBallLong}`);

    // Short putt (< 30y -> e.g. 4y short of pin y=133 -> rawDist=4)
    store.state.ballPos = { x: 0, y: 133 };
    r.syncState(store.state);
    assert.ok(Math.abs(lastControls.target.x) < 1e-6 && lastControls.target.z < -133, `Short putt target should align past ball toward pin, got z=${lastControls.target.z}`);
    const distFromBallShort = Math.hypot(lastCam.position.x, lastCam.position.z - (-133));
    assert.ok(distFromBallShort < 14, `Short putt camera should sit close behind ball (<14y), got ${distFromBallShort}`);

    // Degenerate ballPos === pinPos (rawDist === 0): finite pose, zero NaN
    store.state.ballPos = { x: 0, y: 137 };
    r.syncState(store.state);
    assert.ok(Number.isFinite(lastCam.position.x) && Number.isFinite(lastCam.position.y) && Number.isFinite(lastCam.position.z));

    // 2. Overshoot shot -> midflight shot-axis lock, syncState non-snap during flight, 600ms landing hold & smooth polar crane orbit
    store.loadHole(0);
    store.state.ballPos = { x: 0, y: 0 };
    r.loadHole(golfMod.LINKS_HOLES[0], store.state);
    const overshootShot = store.simulateTestSwing('good');

    let doneCount = 0;
    assert.equal(r.animateFlight(overshootShot.flight, () => { doneCount += 1; }), true);
    const camAtFlightStart = { x: lastCam.position.x, y: lastCam.position.y, z: lastCam.position.z };

    // Calling syncState right after animateFlight must NOT snap camera to landing spot while flight is active
    r.syncState(store.state);
    assert.equal(lastCam.position.x, camAtFlightStart.x);
    assert.equal(lastCam.position.z, camAtFlightStart.z);

    let guard = 0;
    while (doneCount === 0 && guard < 40) {
      stepAllRaf(60);
      guard += 1;
    }
    assert.equal(doneCount, 1);
    const landingPose = {
      pos: { x: lastCam.position.x, y: lastCam.position.y, z: lastCam.position.z },
      tgt: { x: lastControls.target.x, y: lastControls.target.y, z: lastControls.target.z },
    };
    const landingAz = Math.atan2(landingPose.pos.x - landingPose.tgt.x, landingPose.pos.z - landingPose.tgt.z);

    // During first 600ms hold, camera keeps exact downrange shot orientation without snapping
    assert.equal(rafCallbacks.size, 1, 'animateCameraOrbitTransition should schedule orbit RAF');
    stepAllRaf(250);
    assert.ok(Math.hypot(lastCam.position.x - landingPose.pos.x, lastCam.position.z - landingPose.pos.z) < 0.05, '600ms landing hold must keep shot orientation');

    // Step across hold boundary into middle of angle-scaled crane turn and verify zero double renders
    stepAllRaf(350);
    const rendersBeforeTurnStep = renderCalls;
    stepAllRaf(520);
    assert.equal(renderCalls - rendersBeforeTurnStep, 1, 'stepTrans must render once per RAF without OrbitControls change double-render');
    assert.equal(rafCallbacks.size, 1, 'No redundant requestRender RAF should be queued during polar orbit');

    const midTurnAz = Math.atan2(lastCam.position.x - lastControls.target.x, lastCam.position.z - lastControls.target.z);
    const midDelta = Math.abs(Math.atan2(Math.sin(midTurnAz - landingAz), Math.cos(midTurnAz - landingAz)));
    assert.ok(midDelta > 0.4, `Camera should visibly rotate mid-orbit (delta=${midDelta} rad)`);
    assert.ok((lastCam.position.y - lastControls.target.y) > (landingPose.pos.y - landingPose.tgt.y) - 0.5, 'Crane arc elevation should stay elevated mid-orbit');

    let orbSteps = 0;
    while (rafCallbacks.size > 0 && orbSteps < 20) {
      stepAllRaf(120);
      orbSteps += 1;
    }
    assert.equal(rafCallbacks.size, 0, 'Completed orbit should leave no dangling RAFs');
    const finalAz = Math.atan2(lastCam.position.x - lastControls.target.x, lastCam.position.z - lastControls.target.z);
    const totalTurnRad = Math.abs(Math.atan2(Math.sin(finalAz - landingAz), Math.cos(finalAz - landingAz)));
    assert.ok(totalTurnRad > 1.8, `Overshoot shot on Hole #1 must complete large orbital swing (>1.8 rad), got ${totalTurnRad}`);

    // 3. Cancellation paths: OrbitControls 'start', syncState(lastFlight:null), cancelAnimations(), setCameraMode, resetCamera, loadHole
    store.loadHole(0);
    r.loadHole(golfMod.LINKS_HOLES[0], store.state);
    const shotB = store.simulateTestSwing('good');
    let shotBDone = false;
    r.animateFlight(shotB.flight, () => { shotBDone = true; });
    r.syncState(store.state);
    for (let k = 0; !shotBDone && k < 40; k += 1) stepAllRaf(100);
    assert.equal(shotBDone, true, 'shotB flight should finish');
    assert.equal(rafCallbacks.size, 1, 'Orbit RAF active after shotB');
    lastControls.listeners.start?.();
    assert.equal(rafCallbacks.size, 0, 'OrbitControls start must cancel post-flight orbit RAF immediately');

    // Reset via syncState(lastFlight: null)
    store.loadHole(0);
    const shotC = store.simulateTestSwing('good');
    r.animateFlight(shotC.flight);
    r.syncState(store.state);
    stepAllRaf(80);
    assert.ok(rafCallbacks.size > 0);
    store.resetRound();
    r.syncState(store.state);
    assert.equal(rafCallbacks.size, 0, 'syncState with lastFlight: null must cancel active 3D flight RAF');

    // Cancel via cancelAnimations(), setCameraMode, resetCamera, loadHole
    const shotD = store.simulateTestSwing('good');
    r.animateFlight(shotD.flight);
    r.syncState(store.state);
    assert.ok(rafCallbacks.size > 0);
    r.cancelAnimations();
    assert.equal(rafCallbacks.size, 0, 'cancelAnimations() must cancel active flight RAF');

    const startOrbitForCancel = (nextFn) => {
      store.loadHole(0);
      r.loadHole(golfMod.LINKS_HOLES[0], store.state);
      const s = store.simulateTestSwing('good');
      let d = false;
      r.animateFlight(s.flight, () => { d = true; });
      r.syncState(store.state);
      for (let k = 0; !d && k < 40; k += 1) stepAllRaf(100);
      assert.equal(d, true);
      assert.equal(rafCallbacks.size, 1);
      nextFn();
      assert.equal(rafCallbacks.size, 0);
    };
    startOrbitForCancel(() => r.setCameraMode('tee'));
    r.setCameraMode('chase');
    startOrbitForCancel(() => r.resetCamera());
    startOrbitForCancel(() => r.loadHole(golfMod.LINKS_HOLES[0], store.state));

    // 4. Short putt Chase Cam scaling during animateFlight & skipPostTurn on holed / reducedMotion
    store.loadHole(0);
    const puttFlight = {
      holeIdx: 0,
      isPutt: true,
      from: { x: 0, y: 130 },
      to: { x: 0, y: 132 },
      points3d: [
        { x: 130, y: golfMod.getHoleTerrainHeightFt(golfMod.LINKS_HOLES[0], 0, 130), z: 0 },
        { x: 132, y: golfMod.getHoleTerrainHeightFt(golfMod.LINKS_HOLES[0], 0, 132), z: 0 },
      ],
    };
    store.state.ballPos = { x: 0, y: 132 };
    store.state.lie = 'holed';
    store.state.lastFlight = puttFlight;
    r.loadHole(golfMod.LINKS_HOLES[0], { ...store.state, ballPos: { x: 0, y: 130 } });
    let puttDone = false;
    r.animateFlight(puttFlight, () => { puttDone = true; });
    r.syncState(store.state);
    stepAllRaf(200);
    const puttCamDist = Math.hypot(lastCam.position.x, lastCam.position.z - (-131));
    assert.ok(puttCamDist < 12, `Short putt flight Chase Cam must stay scaled in close (<12y), got ${puttCamDist}`);
    for (let k = 0; !puttDone && k < 40; k += 1) stepAllRaf(120);
    assert.equal(puttDone, true, 'puttFlight should complete cleanly');
    assert.equal(rafCallbacks.size, 0, 'lie === holed must skip post-flight orbital turn');

    // Reduced motion skipPostTurn parity
    reducedMotion = true;
    store.loadHole(0);
    r.loadHole(golfMod.LINKS_HOLES[0], store.state);
    const rmShot = store.simulateTestSwing('good');
    r.syncState({ ...store.state, ballPos: { x: 0, y: 0 }, lastFlight: null });
    const prevCamX = lastCam.position.x;
    const prevCamZ = lastCam.position.z;
    rmShot.flight.outcome = 'holed';
    store.state.lie = 'holed';
    store.state.ballPos = { ...rmShot.flight.to };
    store.state.lastFlight = rmShot.flight;
    r.animateFlight(rmShot.flight);
    r.syncState(store.state);
    assert.equal(rafCallbacks.size, 0);
    assert.ok(Math.hypot(lastCam.position.x - prevCamX, lastCam.position.z - prevCamZ) < 1e-6);
    reducedMotion = false;
    r.dispose();

    // 5. gameLabController in 3D mode: Reset Round cancels Hole #1 flight & rapid CTP double-click frames flight.from
    const ctrlIds = [
      'mode-gamelab', 'gl-track-links', 'gl-track-unreal', 'gl-track-gspro', 'links-canvas', 'links-3d-canvas',
      'gl-routing-badge', 'gl-mode-select', 'gl-tee-select', 'gl-links-title', 'gl-links-holes',
      'gl-links-hud', 'gl-links-players', 'gl-links-aim', 'gl-links-log', 'gl-links-leaderboard',
      'gl-btn-save-round', 'mg-btn-sim', 'mg-btn-reset',
    ];
    const ctrlDom = new Map(ctrlIds.map((id) => [id, makeEl(id)]));
    globalThis.document = {
      querySelectorAll: () => [],
      createElement: () => ({
        getContext: () => ({ getExtension: () => ({ loseContext() {} }) }),
      }),
    };
    const ctrlStore = golfMod.createGolfGameStore();
    const ctrlSnap = {
      shotRoutingMode: 'practice',
      settings: { studio: { gameLab: { activeTrack: 'links', gameMode: 'solo', rendererMode: '3d', cameraMode: 'chase' }, wedgeMatrix: [] } },
    };
    globalThis.window.ShotLabGolfGame = golfMod;
    globalThis.window.ShotLabLinks3D = links3d;
    globalThis.window.THREE = SpyTHREE;
    globalThis.window.WebGLRenderingContext = function WebGLRenderingContext() {};
    const ctrl = gameLabMod.createGameLabController({
      $: (id) => ctrlDom.get(id) || null,
      esc: (s) => String(s ?? ''),
      api: {
        updateStudioState: async () => ctrlSnap,
        setShotRoutingMode: async (m) => ({ ok: true, shotRoutingMode: m }),
        getGameLabRounds: async () => ({ rounds: [] }),
        saveGameLabRound: async () => ({ ok: true, rounds: [] }),
      },
      getState: () => ctrlSnap,
      openDrawerWithDrill: () => {},
      showToast: () => {},
      golfGameStore: ctrlStore,
    });
    ctrl.init();
    ctrl.render(ctrlSnap);
    const baselineRafs = rafCallbacks.size;
    ctrlDom.get('mg-btn-sim').onclick();
    stepAllRaf(80);
    assert.ok(rafCallbacks.size > baselineRafs, '3D Test Shot should schedule flight RAF');
    ctrl.render(ctrlSnap, false);
    assert.ok(rafCallbacks.size > baselineRafs, 'Background render in 3D mode must not abort active flight');
    ctrlDom.get('mg-btn-reset').onclick();
    assert.equal(rafCallbacks.size, baselineRafs, 'Reset Round on Hole #1 must cancel active 3D flight RAF');

    // CTP rapid double-click frames new hole tee (flight.from), not landing green
    ctrlDom.get('gl-mode-select').onchange({ target: { value: 'ctp' } });
    ctrlDom.get('mg-btn-sim').onclick();
    ctrlDom.get('mg-btn-sim').onclick();
    assert.ok(lastCam.position.z > -40, `Rapid CTP double-click must frame new hole tee, got z=${lastCam.position.z}`);
    ctrl.destroy();
    assert.equal(rafCallbacks.size, 0, 'Controller destroy must cancel all RAF handles including ambient loop');
  } finally {
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
    if (prevCancelRaf === undefined) delete globalThis.cancelAnimationFrame;
    else globalThis.cancelAnimationFrame = prevCancelRaf;
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevPerf === undefined) delete globalThis.performance;
    else globalThis.performance = prevPerf;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

/**
 * Shot Shapes Course (9H Challenge) for ShotLab Links Track A.
 * Nine holes engineered so only one kind of shot works — checked directly against
 * real Launch Pro telemetry (start line / HLA, spin axis, launch / VLA, apex height,
 * carry, rollout ratio, landing lie & proximity), with automatic LH mirroring and
 * Foam-Ball Night fallback rules.
 *
 * UMD module: exposes `window.ShotLabCourses.shot_shapes_course` and `module.exports`.
 */
(function (root) {
  'use strict';

  const COURSE_META = {
    id: 'shot_shapes_course',
    name: 'Shot Shapes Course',
    location: 'ShotLab Training Grounds',
    designer: 'ShotLab Game Lab',
    altitudeFt: 0,
    theme: 'sonoma_oak',
    par: 33,
    yds: 1712,
    stimp: 11.0,
    isShotShapesCourse: true,
    description: 'Nine holes, each built so only one kind of shot works. See the hole, call the shot, hit it.',
  };

  const HOLES = [
    // =========================================================================
    // HOLE 1 — DOGLEG LEFT (DRAW)
    // =========================================================================
    {
      id: 'ss_h01',
      num: 1,
      name: 'Dogleg Left',
      par: 4,
      yds: 345,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 4,
      windDirDeg: 35,
      windLabel: '4 mph Helping',
      windVecX: 0.45,
      windVecY: 0.72,
      stimp: 10.5,
      dropZone: { x: 4, y: 150 },
      subtitle: '345y · Start it right of the trees, turn it left around the corner',
      green: { cx: -24, cy: 345, rx: 15, ry: 14 },
      bunkers: [
        { cx: 24, cy: 235, rx: 7.5, ry: 9.0 },
        { cx: -6, cy: 332, rx: 6.5, ry: 5.5 },
      ],
      fairways: [
        { cx: 5, cy: 145, rx: 17, ry: 68 },
        { cx: -4, cy: 240, rx: 22, ry: 54 },
        { cx: -20, cy: 306, rx: 18, ry: 34 },
      ],
      waterType: 'none',
      waterZone: null,
      waterZones: [],
      nativeZones: [
        { xMin: -72, xMax: -24, yMin: 60, yMax: 215, kind: 'riparian_creek' },
      ],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 8, greenElevFt: 8, waterLevelFt: -2.4, fairwayMoundFt: 2.5 },
      landmarks: [],
      trees: [
        // Dense inside-left dogleg corner oak wall blocking straight/fade lines
        { x: -16, y: 95, r: 4.0, h: 14.5, species: 'valley_oak' },
        { x: -18, y: 120, r: 4.3, h: 15.2, species: 'valley_oak' },
        { x: -18, y: 145, r: 4.4, h: 16.0, species: 'valley_oak' },
        { x: -20, y: 170, r: 4.5, h: 16.2, species: 'valley_oak' },
        { x: -26, y: 192, r: 4.2, h: 15.5, species: 'valley_oak' },
        { x: -34, y: 112, r: 4.1, h: 14.8, species: 'valley_oak' },
        { x: -34, y: 148, r: 4.3, h: 15.6, species: 'valley_oak' },
        { x: -38, y: 182, r: 4.2, h: 15.0, species: 'valley_oak' },
        { x: -48, y: 132, r: 4.0, h: 14.2, species: 'valley_oak' },
        { x: -50, y: 168, r: 4.4, h: 15.4, species: 'valley_oak' },
        { x: -52, y: 205, r: 4.1, h: 14.8, species: 'valley_oak' },
        // Right framing trees
        { x: 30, y: 110, r: 3.6, h: 12.2, species: 'valley_oak' },
        { x: 34, y: 165, r: 3.8, h: 12.8, species: 'valley_oak' },
        { x: 38, y: 220, r: 3.9, h: 13.4, species: 'valley_oak' },
        { x: 34, y: 278, r: 3.7, h: 12.5, species: 'valley_oak' },
        // Backdrop behind green
        { x: -44, y: 356, r: 3.9, h: 13.0, species: 'valley_oak' },
        { x: -24, y: 372, r: 4.0, h: 13.5, species: 'valley_oak' },
        { x: -4, y: 368, r: 3.8, h: 12.8, species: 'valley_oak' },
      ],
      shapeChallenge: {
        tag: 'Draw',
        category: 'curve',
        curveDependent: true,
        diagram: 'dogleg_left',
        desc: 'Start it right of the trees, turn it left to the corner.',
        passText: 'start +1° to +4° R · spin axis -3° to -10° · carry past 180',
        foamPassText: 'Foam night: start +1° to +4° R · launch 9°–17° (curve ignored)',
        guideArc: [
          [0, 0, 1],
          [6, 65, 42],
          [11, 130, 88],
          [6, 195, 62],
          [-6, 245, 16],
          [-12, 262, 1],
        ],
        demoShot: { club: '3W', ballSpeed: 146, vla: 13.0, hla: 2.5, backSpin: 2900, spinAxis: -6.5 },
        missDemoShot: { club: '3W', ballSpeed: 145, vla: 13.0, hla: -2.0, backSpin: 3100, spinAxis: 5.5 },
        rules: {
          hlaMin: 1.0,
          hlaMax: 4.0,
          spinAxisMin: -10.0,
          spinAxisMax: -3.0,
          carryMin: 180,
          foamVlaMin: 9.0,
          foamVlaMax: 17.0,
        },
      },
    },

    // =========================================================================
    // HOLE 2 — PUNCH OUT OF THE WOODS (LOW PUNCH)
    // =========================================================================
    {
      id: 'ss_h02',
      num: 2,
      name: 'Punch Out of the Woods',
      par: 4,
      yds: 165,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 3,
      windDirDeg: 0,
      windLabel: '3 mph Calm',
      windVecX: 0,
      windVecY: 0.5,
      stimp: 10.5,
      dropZone: { x: 0, y: 78 },
      subtitle: '165y · Branches at 20 ft — keep it under the canopy and run it out',
      green: { cx: 0, cy: 165, rx: 15, ry: 14 },
      bunkers: [
        { cx: -18, cy: 154, rx: 5.5, ry: 5.0 },
        { cx: 18, cy: 158, rx: 5.5, ry: 5.0 },
      ],
      fairways: [
        { cx: 0, cy: 108, rx: 22, ry: 48 },
      ],
      waterType: 'none',
      waterZone: null,
      waterZones: [],
      nativeZones: [
        { xMin: -54, xMax: -14, yMin: -6, yMax: 58, kind: 'riparian_creek' },
        { xMin: 14, xMax: 54, yMin: -6, yMax: 58, kind: 'riparian_creek' },
      ],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 6, greenElevFt: 6, waterLevelFt: -2.4, fairwayMoundFt: 1.6 },
      landmarks: [
        {
          id: 'ss_h02_canopy_arch',
          type: 'canopy_arch',
          x: 0,
          y: 28,
          gapW: 12,
          clearanceFt: 20,
          depth: 18,
          label: '20 ft Branch Ceiling',
        },
      ],
      trees: [
        // Dense wooded chute around tee box (leaving clean 12y tunnel through canopy arch)
        { x: -16, y: 12, r: 4.0, h: 14.5, species: 'valley_oak' },
        { x: 16, y: 12, r: 4.0, h: 14.5, species: 'valley_oak' },
        { x: -19, y: 26, r: 4.4, h: 15.5, species: 'valley_oak' },
        { x: 19, y: 26, r: 4.4, h: 15.5, species: 'valley_oak' },
        { x: -18, y: 42, r: 4.2, h: 15.0, species: 'valley_oak' },
        { x: 18, y: 42, r: 4.2, h: 15.0, species: 'valley_oak' },
        { x: -30, y: 18, r: 4.3, h: 15.0, species: 'valley_oak' },
        { x: 30, y: 18, r: 4.3, h: 15.0, species: 'valley_oak' },
        { x: -32, y: 38, r: 4.2, h: 14.8, species: 'valley_oak' },
        { x: 32, y: 38, r: 4.2, h: 14.8, species: 'valley_oak' },
        // Open fairway framing beyond woods
        { x: -34, y: 95, r: 3.6, h: 12.2, species: 'valley_oak' },
        { x: 34, y: 95, r: 3.6, h: 12.2, species: 'valley_oak' },
        { x: -32, y: 140, r: 3.8, h: 12.5, species: 'valley_oak' },
        { x: 32, y: 140, r: 3.8, h: 12.5, species: 'valley_oak' },
        { x: -18, y: 188, r: 3.8, h: 13.0, species: 'valley_oak' },
        { x: 0, y: 192, r: 4.0, h: 13.2, species: 'valley_oak' },
        { x: 18, y: 188, r: 3.8, h: 13.0, species: 'valley_oak' },
      ],
      shapeChallenge: {
        tag: 'Low Punch',
        category: 'trajectory',
        curveDependent: false,
        diagram: 'punch_woods',
        desc: 'Branches at 20 ft. Keep it under them and run it out.',
        passText: 'apex ≤ 20 ft · launch ≤ 12° · start inside the gap ±3°',
        foamPassText: 'Foam night: launch ≤ 12° · apex ≤ 20 ft · start ±3° (full score)',
        guideArc: [
          [0, 0, 1],
          [0, 28, 10],
          [0.3, 62, 15],
          [0.6, 105, 11],
          [0.8, 128, 1.5],
          [1.0, 152, 0.5],
        ],
        demoShot: { club: '5i', ballSpeed: 108, vla: 6.8, hla: 0.3, backSpin: 2300, spinAxis: 0.3 },
        missDemoShot: { club: '7i', ballSpeed: 112, vla: 18.5, hla: 0.2, backSpin: 6200, spinAxis: 0.0 },
        rules: {
          apexMaxFt: 20.0,
          vlaMax: 12.0,
          hlaAbsMax: 3.0,
          carryMin: 70,
        },
      },
    },

    // =========================================================================
    // HOLE 3 — BETWEEN THE TREES (START LINE)
    // =========================================================================
    {
      id: 'ss_h03',
      num: 3,
      name: 'Between the Trees',
      par: 4,
      yds: 285,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 4,
      windDirDeg: 90,
      windLabel: '4 mph L→R',
      windVecX: 0.6,
      windVecY: 0,
      stimp: 10.5,
      dropZone: { x: 0, y: 140 },
      subtitle: '285y · 6-yard tree window at 60 yds — curve is fine once you are through',
      green: { cx: 0, cy: 285, rx: 15, ry: 14 },
      bunkers: [
        { cx: -18, cy: 274, rx: 6.0, ry: 5.5 },
        { cx: 18, cy: 278, rx: 6.0, ry: 5.5 },
      ],
      fairways: [
        { cx: 0, cy: 145, rx: 21, ry: 68 },
        { cx: 0, cy: 232, rx: 19, ry: 44 },
      ],
      waterType: 'none',
      waterZone: null,
      waterZones: [],
      nativeZones: [],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 7, greenElevFt: 8, waterLevelFt: -2.4, fairwayMoundFt: 2.0 },
      landmarks: [
        {
          id: 'ss_h03_tree_gate',
          type: 'tree_gate',
          x: 0,
          y: 60,
          gapW: 6,
          treeH: 17,
          label: '6-yd Window @ 60y',
        },
      ],
      trees: [
        // Outer corridor oak walls flanking the 60y gate
        { x: -16, y: 58, r: 4.5, h: 16.0, species: 'valley_oak' },
        { x: 16, y: 58, r: 4.5, h: 16.0, species: 'valley_oak' },
        { x: -24, y: 42, r: 4.0, h: 14.2, species: 'valley_oak' },
        { x: 24, y: 42, r: 4.0, h: 14.2, species: 'valley_oak' },
        { x: -26, y: 80, r: 4.2, h: 14.8, species: 'valley_oak' },
        { x: 26, y: 80, r: 4.2, h: 14.8, species: 'valley_oak' },
        { x: -32, y: 135, r: 3.8, h: 13.0, species: 'valley_oak' },
        { x: 32, y: 135, r: 3.8, h: 13.0, species: 'valley_oak' },
        { x: -30, y: 195, r: 3.8, h: 13.2, species: 'valley_oak' },
        { x: 30, y: 195, r: 3.8, h: 13.2, species: 'valley_oak' },
        { x: -28, y: 248, r: 3.7, h: 12.6, species: 'valley_oak' },
        { x: 28, y: 248, r: 3.7, h: 12.6, species: 'valley_oak' },
        { x: -18, y: 308, r: 3.8, h: 12.8, species: 'valley_oak' },
        { x: 0, y: 312, r: 4.0, h: 13.5, species: 'valley_oak' },
        { x: 18, y: 308, r: 3.8, h: 12.8, species: 'valley_oak' },
      ],
      shapeChallenge: {
        tag: 'Start Line',
        category: 'start_line',
        curveDependent: false,
        diagram: 'tree_gate',
        desc: 'A 6-yard window at 60 yds. Curve is fine once you are through.',
        passText: 'start ±1.5° · ends in the fairway',
        foamPassText: 'Foam night: start ±1.5° · ends in the fairway (full score)',
        guideArc: [
          [0, 0, 1],
          [0, 60, 42],
          [0, 125, 86],
          [-1, 185, 52],
          [-2, 224, 1],
        ],
        demoShot: { club: '4H', ballSpeed: 138, vla: 13.5, hla: 0.2, backSpin: 3800, spinAxis: -1.2 },
        missDemoShot: { club: '4H', ballSpeed: 138, vla: 13.5, hla: 4.2, backSpin: 3800, spinAxis: -2.0 },
        rules: {
          hlaAbsMax: 1.5,
          requireFairwayOrGreen: true,
          carryMin: 110,
        },
      },
    },

    // =========================================================================
    // HOLE 4 — SHORT-SIDED CHIP (HIGH & SOFT)
    // =========================================================================
    {
      id: 'ss_h04',
      num: 4,
      name: 'Short-Sided Chip',
      par: 3,
      yds: 18,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 2,
      windDirDeg: 0,
      windLabel: '2 mph Calm',
      windVecX: 0,
      windVecY: 0.3,
      stimp: 10.5,
      dropZone: { x: -12, y: 8 },
      subtitle: '18y · Deep bunker in front, only 5 yds of green to the pin — land it soft',
      green: { cx: 0, cy: 18, rx: 11, ry: 5.2 },
      bunkers: [
        { cx: 0, cy: 9.0, rx: 7.5, ry: 3.0 },
      ],
      fairways: [],
      waterType: 'none',
      waterZone: null,
      waterZones: [],
      nativeZones: [],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 6.5, greenElevFt: 7.2, waterLevelFt: -2.4, fairwayMoundFt: 1.0 },
      landmarks: [],
      trees: [
        { x: -24, y: 12, r: 3.5, h: 11.5, species: 'valley_oak' },
        { x: 24, y: 12, r: 3.5, h: 11.5, species: 'valley_oak' },
        { x: -22, y: 34, r: 3.8, h: 12.2, species: 'valley_oak' },
        { x: 0, y: 42, r: 4.0, h: 13.0, species: 'valley_oak' },
        { x: 22, y: 34, r: 3.8, h: 12.2, species: 'valley_oak' },
      ],
      shapeChallenge: {
        tag: 'High & Soft',
        category: 'short_game',
        curveDependent: false,
        diagram: 'short_chip',
        desc: 'Bunker, then 5 yds of green to the pin. Land it soft.',
        passText: 'launch ≥ 30° · carry 15–18y · roll ≤ 3 yds',
        foamPassText: 'Foam night: launch ≥ 30° · carry 15–18y · roll ≤ 3 yds (full score)',
        guideArc: [
          [0, 0, 0.5],
          [0, 4.5, 9],
          [0, 9.5, 14],
          [0, 14, 9],
          [0, 16.8, 0.4],
          [0, 18.0, 0.2],
        ],
        demoShot: { club: 'LW', ballSpeed: 28.5, vla: 44.0, hla: 0.0, backSpin: 6800, spinAxis: 0.0 },
        missDemoShot: { club: 'PW', ballSpeed: 34.0, vla: 18.0, hla: 0.0, backSpin: 2500, spinAxis: 0.0 },
        rules: {
          vlaMin: 30.0,
          carryMin: 15.0,
          carryMax: 18.0,
          rollMax: 3.0,
        },
      },
    },

    // =========================================================================
    // HOLE 5 — BUMP AND RUN (LOW RUNNER)
    // =========================================================================
    {
      id: 'ss_h05',
      num: 5,
      name: 'Bump and Run',
      par: 3,
      yds: 38,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 2,
      windDirDeg: 0,
      windLabel: '2 mph Calm',
      windVecX: 0,
      windVecY: 0.3,
      stimp: 12.0,
      dropZone: { x: 0, y: 4 },
      subtitle: '38y · 30 yds of open green to a back pin — land it early, let it roll',
      green: { cx: 0, cy: 38, rx: 13, ry: 29.5 },
      bunkers: [
        { cx: -18, cy: 32, rx: 4.5, ry: 5.5 },
        { cx: 18, cy: 32, rx: 4.5, ry: 5.5 },
      ],
      fairways: [
        { cx: 0, cy: 5, rx: 10, ry: 4 },
      ],
      waterType: 'none',
      waterZone: null,
      waterZones: [],
      nativeZones: [],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 6.5, greenElevFt: 6.5, waterLevelFt: -2.4, fairwayMoundFt: 0.2 },
      landmarks: [],
      trees: [
        { x: -26, y: 18, r: 3.6, h: 11.8, species: 'valley_oak' },
        { x: 26, y: 18, r: 3.6, h: 11.8, species: 'valley_oak' },
        { x: -24, y: 58, r: 3.9, h: 12.6, species: 'valley_oak' },
        { x: 0, y: 72, r: 4.0, h: 13.0, species: 'valley_oak' },
        { x: 24, y: 58, r: 3.9, h: 12.6, species: 'valley_oak' },
      ],
      shapeChallenge: {
        tag: 'Low Runner',
        category: 'short_game',
        curveDependent: false,
        diagram: 'bump_run',
        desc: '30 yds of green to a back pin. Land it early, let it roll.',
        passText: 'launch ≤ 15° · carry ≤ 40% of total · within 6 ft',
        foamPassText: 'Foam night: launch ≤ 15° · carry ≤ 40% of total · within 6 ft (full score)',
        guideArc: [
          [0, 0, 0.4],
          [0, 5.0, 2.0],
          [0, 9.7, 0.3],
          [0, 19, 0.2],
          [0, 29, 0.2],
          [0, 38, 0.2],
        ],
        demoShot: { club: '8i', ballSpeed: 40.2, vla: 6.5, hla: 0.0, backSpin: 900, spinAxis: 0.0 },
        missDemoShot: { club: 'SW', ballSpeed: 42.0, vla: 34.0, hla: 0.0, backSpin: 6800, spinAxis: 0.0 },
        rules: {
          vlaMax: 15.0,
          carryRatioMax: 0.40,
          proxMaxFt: 6.0,
        },
      },
    },

    // =========================================================================
    // HOLE 6 — DOGLEG RIGHT, WATER LONG (FADE)
    // =========================================================================
    {
      id: 'ss_h06',
      num: 6,
      name: 'Dogleg Right, Water Long',
      par: 4,
      yds: 350,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 5,
      windDirDeg: 320,
      windLabel: '5 mph L→R Help',
      windVecX: 0.55,
      windVecY: 0.5,
      stimp: 10.5,
      dropZone: { x: -4, y: 155 },
      subtitle: '350y · Start it at the left bunker, let it fall right — straight finds the water',
      green: { cx: 24, cy: 350, rx: 15, ry: 14 },
      bunkers: [
        { cx: -22, cy: 205, rx: 7.0, ry: 9.0 },
        { cx: 8, cy: 336, rx: 6.5, ry: 5.5 },
      ],
      fairways: [
        { cx: -5, cy: 145, rx: 17, ry: 68 },
        { cx: 5, cy: 240, rx: 22, ry: 52 },
        { cx: 20, cy: 308, rx: 18, ry: 34 },
      ],
      waterType: 'left_water',
      waterZone: { xMin: -66, xMax: -14, yMin: 226, yMax: 320 },
      waterZones: [
        { xMin: -66, xMax: -14, yMin: 226, yMax: 320 },
      ],
      nativeZones: [],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 8, greenElevFt: 7, waterLevelFt: -2.4, fairwayMoundFt: 2.4 },
      landmarks: [],
      trees: [
        // Inside-right corner oak wall protecting dogleg right
        { x: 18, y: 105, r: 4.1, h: 14.5, species: 'valley_oak' },
        { x: 20, y: 138, r: 4.4, h: 15.6, species: 'valley_oak' },
        { x: 22, y: 170, r: 4.5, h: 16.0, species: 'valley_oak' },
        { x: 34, y: 120, r: 4.2, h: 15.0, species: 'valley_oak' },
        { x: 38, y: 162, r: 4.3, h: 15.2, species: 'valley_oak' },
        { x: 46, y: 200, r: 4.2, h: 14.8, species: 'valley_oak' },
        // Left framing before pond
        { x: -34, y: 105, r: 3.7, h: 12.5, species: 'valley_oak' },
        { x: -38, y: 165, r: 3.9, h: 13.0, species: 'valley_oak' },
        // Backdrop behind green
        { x: 4, y: 372, r: 3.8, h: 12.8, species: 'valley_oak' },
        { x: 24, y: 376, r: 4.0, h: 13.4, species: 'valley_oak' },
        { x: 44, y: 364, r: 3.9, h: 13.0, species: 'valley_oak' },
      ],
      shapeChallenge: {
        tag: 'Fade',
        category: 'curve',
        curveDependent: true,
        diagram: 'dogleg_right',
        desc: 'Start it at the left bunker, let it fall right. Straight finds the water.',
        passText: 'start -1° to -4° L · spin axis +3° to +10° · stay dry',
        foamPassText: 'Foam night: start -1° to -4° L · launch 9°–17° (curve ignored)',
        guideArc: [
          [0, 0, 1],
          [-6, 65, 44],
          [-11, 130, 92],
          [-4, 195, 64],
          [8, 244, 16],
          [14, 260, 1],
        ],
        demoShot: { club: '3W', ballSpeed: 145, vla: 13.5, hla: -2.6, backSpin: 3200, spinAxis: 6.5 },
        missDemoShot: { club: '3W', ballSpeed: 148, vla: 13.0, hla: -2.8, backSpin: 2600, spinAxis: -5.5 },
        rules: {
          hlaMin: -4.0,
          hlaMax: -1.0,
          spinAxisMin: 3.0,
          spinAxisMax: 10.0,
          carryMin: 180,
          requireDry: true,
          foamVlaMin: 9.0,
          foamVlaMax: 17.0,
        },
      },
    },

    // =========================================================================
    // HOLE 7 — UP & OVER THE PINES (HIGH TOWER)
    // =========================================================================
    {
      id: 'ss_h07',
      num: 7,
      name: 'Up & Over the Pines',
      par: 3,
      yds: 135,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 3,
      windDirDeg: 0,
      windLabel: '3 mph Calm',
      windVecX: 0,
      windVecY: 0.4,
      stimp: 10.5,
      dropZone: { x: 0, y: 80 },
      subtitle: '135y · 48 ft Sierra pines block the front — launch it sky-high to carry the green',
      green: { cx: 0, cy: 135, rx: 15, ry: 14 },
      bunkers: [
        { cx: -16, cy: 126, rx: 5.5, ry: 5.0 },
        { cx: 16, cy: 126, rx: 5.5, ry: 5.0 },
      ],
      fairways: [
        { cx: 0, cy: 102, rx: 16, ry: 18 },
      ],
      waterType: 'none',
      waterZone: null,
      waterZones: [],
      nativeZones: [
        { xMin: -42, xMax: 42, yMin: 32, yMax: 58, kind: 'riparian_creek' },
      ],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 6, greenElevFt: 8, waterLevelFt: -2.4, fairwayMoundFt: 1.8 },
      landmarks: [
        {
          id: 'ss_h07_pine_wall',
          type: 'pine_wall',
          x: 0,
          y: 44,
          width: 34,
          heightFt: 48,
          label: '48 ft Pine Wall',
        },
      ],
      trees: [
        { x: -24, y: 44, r: 3.0, h: 16.5, species: 'pine' },
        { x: 24, y: 44, r: 3.0, h: 16.5, species: 'pine' },
        { x: -30, y: 88, r: 3.2, h: 15.5, species: 'pine' },
        { x: 30, y: 88, r: 3.2, h: 15.5, species: 'pine' },
        { x: -24, y: 156, r: 3.4, h: 16.0, species: 'pine' },
        { x: 0, y: 162, r: 3.5, h: 17.0, species: 'pine' },
        { x: 24, y: 156, r: 3.4, h: 16.0, species: 'pine' },
      ],
      shapeChallenge: {
        tag: 'High Tower',
        category: 'trajectory',
        curveDependent: false,
        diagram: 'over_pines',
        desc: '48 ft pine wall at 44 yds. Launch high and land soft on the green.',
        passText: 'launch ≥ 22° · apex ≥ 85 ft · carry 125–145y',
        foamPassText: 'Foam night: launch ≥ 22° · apex ≥ 85 ft · start ±3°',
        guideArc: [
          [0, 0, 1],
          [0, 44, 68],
          [0, 82, 106],
          [0, 118, 52],
          [0, 135, 1],
        ],
        demoShot: { club: '8i', ballSpeed: 106, vla: 25.5, hla: 0.2, backSpin: 7800, spinAxis: 0.0 },
        missDemoShot: { club: '8i', ballSpeed: 108, vla: 14.0, hla: 0.2, backSpin: 5200, spinAxis: 0.0 },
        rules: {
          vlaMin: 22.0,
          apexMinFt: 85.0,
          carryMin: 125.0,
          carryMax: 145.0,
          hlaAbsMax: 3.5,
        },
      },
    },

    // =========================================================================
    // HOLE 8 — INTO-THE-WIND STINGER (FAIRWAY FINDER)
    // =========================================================================
    {
      id: 'ss_h08',
      num: 8,
      name: 'Into-the-Wind Stinger',
      par: 4,
      yds: 288,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 18,
      windDirDeg: 180,
      windLabel: '18 mph Into',
      windVecX: 0,
      windVecY: -1.0,
      stimp: 10.5,
      dropZone: { x: 0, y: 145 },
      subtitle: '288y · 18 mph gale in your face — pierce a low stinger down the narrow corridor',
      green: { cx: 0, cy: 288, rx: 14, ry: 13 },
      bunkers: [
        { cx: -16, cy: 192, rx: 5.5, ry: 7.5 },
        { cx: 16, cy: 210, rx: 5.5, ry: 7.5 },
      ],
      fairways: [
        { cx: 0, cy: 148, rx: 14.5, ry: 72 },
        { cx: 0, cy: 238, rx: 14.5, ry: 42 },
      ],
      waterType: 'none',
      waterZone: null,
      waterZones: [],
      nativeZones: [
        { xMin: -66, xMax: -20, yMin: 55, yMax: 270, kind: 'native_grass' },
        { xMin: 20, xMax: 66, yMin: 55, yMax: 270, kind: 'native_grass' },
      ],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 8, greenElevFt: 8, waterLevelFt: -2.4, fairwayMoundFt: 2.2 },
      landmarks: [],
      trees: [
        { x: -34, y: 95, r: 3.4, h: 12.0, species: 'pine' },
        { x: 34, y: 95, r: 3.4, h: 12.0, species: 'pine' },
        { x: -36, y: 165, r: 3.5, h: 13.0, species: 'pine' },
        { x: 36, y: 165, r: 3.5, h: 13.0, species: 'pine' },
        { x: -34, y: 235, r: 3.4, h: 12.5, species: 'pine' },
        { x: 34, y: 235, r: 3.4, h: 12.5, species: 'pine' },
        { x: -16, y: 312, r: 3.6, h: 13.5, species: 'pine' },
        { x: 16, y: 312, r: 3.6, h: 13.5, species: 'pine' },
      ],
      shapeChallenge: {
        tag: 'Stinger',
        category: 'trajectory',
        curveDependent: false,
        diagram: 'wind_stinger',
        desc: '18 mph headwind down a narrow chute. Keep flight low and piercing.',
        passText: 'launch 7°–12° · apex ≤ 68 ft · start ±2° · carry ≥ 175y',
        foamPassText: 'Foam night: launch 7°–12° · apex ≤ 68 ft · start ±2° (full score)',
        guideArc: [
          [0, 0, 1],
          [0, 65, 32],
          [0, 130, 60],
          [0, 182, 14],
          [0, 198, 0.5],
        ],
        demoShot: { club: '2i', ballSpeed: 132, vla: 7.0, hla: 0.2, backSpin: 1400, spinAxis: -0.6 },
        missDemoShot: { club: '3W', ballSpeed: 146, vla: 16.5, hla: 0.4, backSpin: 4200, spinAxis: 2.0 },
        rules: {
          vlaMin: 7.0,
          vlaMax: 12.0,
          apexMaxFt: 68.0,
          hlaAbsMax: 2.0,
          carryMin: 175.0,
        },
      },
    },

    // =========================================================================
    // HOLE 9 — FLIGHTED WEDGE TO TUCKED PIN (KNOCKDOWN WEDGE)
    // =========================================================================
    {
      id: 'ss_h09',
      num: 9,
      name: 'Flighted Wedge to Tucked Pin',
      par: 3,
      yds: 95,
      altitudeFt: 0,
      theme: 'sonoma_oak',
      windMph: 14,
      windDirDeg: 180,
      windLabel: '14 mph Into',
      windVecX: 0,
      windVecY: -1.0,
      stimp: 10.5,
      dropZone: { x: -12, y: 60 },
      subtitle: '95y · 14 mph wind into a tucked pin — flight a 3/4 knockdown wedge under the breeze',
      green: { cx: 0, cy: 95, rx: 14, ry: 12 },
      bunkers: [
        { cx: -16, cy: 92, rx: 5.5, ry: 6.0 },
      ],
      fairways: [
        { cx: -6, cy: 64, rx: 13, ry: 18 },
      ],
      waterType: 'right_water',
      waterZone: { xMin: 15, xMax: 52, yMin: 58, yMax: 112 },
      waterZones: [
        { xMin: 15, xMax: 52, yMin: 58, yMax: 112 },
      ],
      nativeZones: [],
      terrainProfile: { type: 'sonoma_oak', teeElevFt: 7, greenElevFt: 7, waterLevelFt: -2.4, fairwayMoundFt: 1.4 },
      landmarks: [],
      trees: [
        { x: -30, y: 55, r: 3.6, h: 12.2, species: 'valley_oak' },
        { x: -32, y: 92, r: 3.8, h: 12.8, species: 'valley_oak' },
        { x: -20, y: 118, r: 3.9, h: 13.0, species: 'valley_oak' },
        { x: 0, y: 122, r: 4.0, h: 13.5, species: 'valley_oak' },
        { x: 20, y: 122, r: 3.8, h: 12.8, species: 'valley_oak' },
      ],
      shapeChallenge: {
        tag: 'Knockdown Wedge',
        category: 'scoring',
        curveDependent: false,
        diagram: 'knockdown_wedge',
        desc: '95y into a 14 mph wind with water right. Flight a controlled 3/4 wedge.',
        passText: 'launch 20°–29° · apex ≤ 65 ft · start ±2.5° · within 18 ft',
        foamPassText: 'Foam night: launch 20°–29° · apex ≤ 65 ft · start ±2.5° (full score)',
        guideArc: [
          [0, 0, 1],
          [0, 32, 38],
          [0, 60, 58],
          [0, 84, 24],
          [0, 95, 0.5],
        ],
        demoShot: { club: 'PW', ballSpeed: 86.0, vla: 20.5, hla: 0.2, backSpin: 6500, spinAxis: 0.0 },
        missDemoShot: { club: 'SW', ballSpeed: 88.0, vla: 34.0, hla: 0.2, backSpin: 9200, spinAxis: 0.0 },
        rules: {
          vlaMin: 20.0,
          vlaMax: 29.0,
          apexMaxFt: 65.0,
          hlaAbsMax: 2.5,
          proxMaxFt: 18.0,
          requireDry: true,
        },
      },
    },
  ];

  function round1(v) {
    return Math.round(Number(v) * 10) / 10;
  }

  function fmtDeg(v, showDir) {
    const n = round1(v);
    if (!showDir) return `${n > 0 ? '+' : ''}${n}°`;
    if (Math.abs(n) < 0.05) return '0.0°';
    return `${n > 0 ? '+' : ''}${n}° ${n > 0 ? 'R' : 'L'}`;
  }

  /**
   * Evaluate a Launch Pro shot result against a Shot Shapes hole's pass rules.
   * Automatically mirrors directional rules for LH players and relaxes curve checks
   * when foamMode is active (Foam-Ball Nights).
   */
  function evaluateShotShape(hole, flight, opts = {}) {
    const sc = hole && hole.shapeChallenge;
    if (!sc || !sc.rules || !flight) return null;

    const foamMode = Boolean(opts.foamMode);
    const isLH = opts.handedness === 'LH';
    const handSign = isLH ? -1 : 1;
    const r = sc.rules;
    const foamRelaxed = Boolean(foamMode && sc.curveDependent);

    // Normalize directional values into RH canonical frame for rule comparison
    const rawHla = Number.isFinite(Number(flight.hlaDeg)) ? Number(flight.hlaDeg) : 0;
    const rawSpinAxis = Number.isFinite(Number(flight.spinAxisDeg)) ? Number(flight.spinAxisDeg) : 0;
    const canonHla = rawHla * handSign;
    const canonSpin = rawSpinAxis * handSign;
    const vla = Number.isFinite(Number(flight.vlaDeg)) ? Number(flight.vlaDeg) : null;
    const apexFt = Number.isFinite(Number(flight.apexFt)) ? Number(flight.apexFt) : null;
    const carryYds = Number.isFinite(Number(flight.carryYds)) ? Number(flight.carryYds) : 0;
    const totalYds = Number.isFinite(Number(flight.totalYds)) ? Number(flight.totalYds) : carryYds;
    const rollYds = Number.isFinite(Number(flight.rollYds))
      ? Number(flight.rollYds)
      : Math.max(0, round1(totalYds - carryYds));
    const proxFt = Number.isFinite(Number(flight.proxFt)) ? Number(flight.proxFt) : null;
    const outcome = String(flight.outcome || flight.lie || '');

    const checks = [];

    // 1. Directional Start Line (HLA) range
    if (Number.isFinite(r.hlaMin) && Number.isFinite(r.hlaMax)) {
      const dispLo = isLH ? -r.hlaMax : r.hlaMin;
      const dispHi = isLH ? -r.hlaMin : r.hlaMax;
      const ok = canonHla >= r.hlaMin && canonHla <= r.hlaMax;
      checks.push({
        label: 'Start line',
        target: `${fmtDeg(dispLo, true)} to ${fmtDeg(dispHi, true)}`,
        actual: fmtDeg(rawHla, true),
        passed: ok,
      });
    } else if (Number.isFinite(r.hlaAbsMax)) {
      const ok = Math.abs(rawHla) <= r.hlaAbsMax;
      checks.push({
        label: 'Start line',
        target: `±${r.hlaAbsMax}°`,
        actual: fmtDeg(rawHla, true),
        passed: ok,
      });
    }

    // 2. Spin Axis / Curve (skipped on Foam-Ball Nights for curve-dependent holes)
    if (Number.isFinite(r.spinAxisMin) && Number.isFinite(r.spinAxisMax)) {
      if (foamRelaxed) {
        checks.push({
          label: 'Spin axis',
          target: 'Foam-ball mode (skipped)',
          actual: 'ignored',
          passed: true,
          skipped: true,
        });
      } else {
        const dispLo = isLH ? -r.spinAxisMax : r.spinAxisMin;
        const dispHi = isLH ? -r.spinAxisMin : r.spinAxisMax;
        const ok = canonSpin >= r.spinAxisMin && canonSpin <= r.spinAxisMax;
        checks.push({
          label: 'Spin axis',
          target: `${fmtDeg(dispLo, false)} to ${fmtDeg(dispHi, false)}`,
          actual: fmtDeg(rawSpinAxis, false),
          passed: ok,
        });
      }
    }

    // 3. Launch Angle (VLA)
    const vlaMin = foamRelaxed && Number.isFinite(r.foamVlaMin) ? r.foamVlaMin : r.vlaMin;
    const vlaMax = foamRelaxed && Number.isFinite(r.foamVlaMax) ? r.foamVlaMax : r.vlaMax;
    if (Number.isFinite(vlaMin) || Number.isFinite(vlaMax)) {
      const ok = vla !== null
        && (!Number.isFinite(vlaMin) || vla >= vlaMin)
        && (!Number.isFinite(vlaMax) || vla <= vlaMax);
      const targetStr = Number.isFinite(vlaMin) && Number.isFinite(vlaMax)
        ? `${vlaMin}°–${vlaMax}°`
        : (Number.isFinite(vlaMin) ? `≥ ${vlaMin}°` : `≤ ${vlaMax}°`);
      checks.push({
        label: 'Launch',
        target: targetStr,
        actual: vla !== null ? `${round1(vla)}°` : '—',
        passed: ok,
      });
    }

    // 4. Apex Height (ft)
    if (Number.isFinite(r.apexMinFt) || Number.isFinite(r.apexMaxFt)) {
      const ok = apexFt !== null
        && (!Number.isFinite(r.apexMinFt) || apexFt >= r.apexMinFt)
        && (!Number.isFinite(r.apexMaxFt) || apexFt <= r.apexMaxFt);
      const targetStr = Number.isFinite(r.apexMinFt) && Number.isFinite(r.apexMaxFt)
        ? `${r.apexMinFt}–${r.apexMaxFt} ft`
        : (Number.isFinite(r.apexMinFt) ? `≥ ${r.apexMinFt} ft` : `≤ ${r.apexMaxFt} ft`);
      checks.push({
        label: 'Apex',
        target: targetStr,
        actual: apexFt !== null ? `${round1(apexFt)} ft` : '—',
        passed: ok,
      });
    }

    // 5. Carry Distance (relaxed on foam curve-dependent holes)
    if (!foamRelaxed && (Number.isFinite(r.carryMin) || Number.isFinite(r.carryMax))) {
      const ok = (!Number.isFinite(r.carryMin) || carryYds >= r.carryMin)
        && (!Number.isFinite(r.carryMax) || carryYds <= r.carryMax);
      const targetStr = Number.isFinite(r.carryMin) && Number.isFinite(r.carryMax)
        ? `${r.carryMin}–${r.carryMax}y`
        : (Number.isFinite(r.carryMin) ? `≥ ${r.carryMin}y` : `≤ ${r.carryMax}y`);
      checks.push({
        label: 'Carry',
        target: targetStr,
        actual: `${round1(carryYds)}y`,
        passed: ok,
      });
    }

    // 6. Rollout Max (Short-Sided Chip)
    if (Number.isFinite(r.rollMax)) {
      const ok = rollYds <= r.rollMax;
      checks.push({
        label: 'Roll',
        target: `≤ ${r.rollMax}y`,
        actual: `${round1(rollYds)}y`,
        passed: ok,
      });
    }

    // 7. Carry / Total Ratio (Bump and Run)
    if (Number.isFinite(r.carryRatioMax)) {
      const ratio = totalYds > 0 ? carryYds / totalYds : 1;
      const pct = Math.round(ratio * 100);
      const maxPct = Math.round(r.carryRatioMax * 100);
      checks.push({
        label: 'Carry %',
        target: `≤ ${maxPct}%`,
        actual: `${pct}%`,
        passed: ratio <= r.carryRatioMax,
      });
    }

    // 8. Proximity (ft)
    if (!foamRelaxed && Number.isFinite(r.proxMaxFt)) {
      const ok = proxFt !== null && proxFt <= r.proxMaxFt;
      checks.push({
        label: 'Proximity',
        target: `≤ ${r.proxMaxFt} ft`,
        actual: proxFt !== null ? `${round1(proxFt)} ft` : '—',
        passed: ok,
      });
    }

    // 9. Surface / Dry Finish
    if (r.requireFairwayOrGreen) {
      const ok = outcome === 'fairway' || outcome === 'green' || outcome === 'holed' || outcome === 'gimme';
      checks.push({
        label: 'Finish',
        target: 'Fairway / Green',
        actual: outcome ? outcome.toUpperCase() : '—',
        passed: ok,
      });
    } else if (r.requireDry && !foamRelaxed) {
      const ok = outcome !== 'water';
      checks.push({
        label: 'Hazard',
        target: 'Dry',
        actual: outcome === 'water' ? 'WATER' : 'DRY',
        passed: ok,
      });
    }

    const passed = checks.length > 0 && checks.every((c) => c.passed);
    const failedLabels = checks.filter((c) => !c.passed).map((c) => c.label);
    const summary = passed
      ? `PASS · ${sc.tag}${proxFt !== null ? ` (${round1(proxFt)} ft)` : ''}`
      : `MISS · ${sc.tag} (Fix: ${failedLabels.join(', ')})`;

    return {
      holeId: hole.id,
      holeNum: hole.num,
      tag: sc.tag,
      passed,
      foamRelaxed,
      handedness: isLH ? 'LH' : 'RH',
      proxFt,
      summary,
      checks,
    };
  }

  const courseData = {
    meta: COURSE_META,
    holes: HOLES,
    ctpHoleIds: HOLES.filter((h) => h.par === 3).map((h) => h.id),
    evaluateShotShape,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = courseData;
  }
  if (typeof root !== 'undefined' && root) {
    root.ShotLabCourses = root.ShotLabCourses || {};
    root.ShotLabCourses.shot_shapes_course = courseData;
  }
})(typeof window !== 'undefined' ? window : globalThis);

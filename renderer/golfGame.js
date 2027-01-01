/**
 * ShotLab Links (3D / 2.5D Live Launch-Pro Golf Game Engine).
 * Exposes `window.ShotLabGolfGame` in Electron renderer and `module.exports` in Node.js.
 *
 * Drives 9 procedural holes across Solo Stroke Play, Closest-to-Pin (10 shots),
 * and Family Scramble (2-4 players with handicap tees), powered by ShotLabPhysics
 * 3D aerodynamics + slope-aware bounce/rollout and an instant `simulateTestSwing()`.
 */
(function (root) {
  'use strict';

  const M_TO_YD = 1.0936133;
  const FT_TO_M = 0.3048;
  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;
  const CUP_MAKE_FT = 1.5;

  let _cachedPhysics = null;
  // Air temperature for course flights (ShotLab Settings > Air Temp, pushed in by app.js); null = the
  // physics module's calibration temperature, i.e. the air the flight model was fitted in.
  let _airTempF = null;
  function setAirTempF(t) {
    const n = (t === null || t === undefined || t === '') ? NaN : Number(t);
    _airTempF = Number.isFinite(n) ? n : null;
  }
  // Roll preset for course play (physics.js GROUND_PRESETS); null = the physics default.
  let _rollGround = null;
  function setRollGround(name) {
    _rollGround = typeof name === 'string' && name ? name : null;
  }
  function courseAirTempF(Physics) {
    if (_airTempF !== null) return _airTempF;
    const cal = Physics && Physics.AERO_CALIBRATION;
    return cal && Number.isFinite(cal.airTempF) ? cal.airTempF : 59;
  }
  function getPhysics() {
    if (_cachedPhysics) return _cachedPhysics;
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedPhysics = require('../engine/physics');
        return _cachedPhysics;
      } catch (_) {
        _cachedPhysics = null;
      }
    }
    if (typeof root !== 'undefined' && root && root.ShotLabPhysics) {
      return root.ShotLabPhysics;
    }
    return null;
  }

  const TEE_PRESETS = {
    back: { id: 'back', label: 'Back (100%)', shortLabel: 'Back', color: '#1e293b', scale: 1.0 },
    middle: { id: 'middle', label: 'Middle (85%)', shortLabel: 'Middle', color: '#f8fafc', scale: 0.85 },
    forward: { id: 'forward', label: 'Forward (65%)', shortLabel: 'Forward', color: '#ef4444', scale: 0.65 },
    black: { id: 'black', label: 'Black (Pro)', shortLabel: 'Black', color: '#1e293b', rating: 72.8, slope: 139, scale: 1.0 },
    copper: { id: 'copper', label: 'Copper (Tour)', shortLabel: 'Copper', color: '#d97706', scale: 0.95 },
    gold: { id: 'gold', label: 'Gold (Champ)', shortLabel: 'Gold', color: '#f59e0b', scale: 0.96 },
    blue: { id: 'blue', label: 'Blue (Champ)', shortLabel: 'Blue', color: '#3b82f6', rating: 70.6, slope: 131, scale: 0.93 },
    white: { id: 'white', label: "White (Men's)", shortLabel: 'White', color: '#f8fafc', rating: 68.0, slope: 125, scale: 0.85 },
    green: { id: 'green', label: 'Green (Forward)', shortLabel: 'Green', color: '#22c55e', scale: 0.77 },
    jade: { id: 'jade', label: 'Jade (Forward)', shortLabel: 'Jade', color: '#14b8a6', scale: 0.71 },
    red: { id: 'red', label: 'Red (Forward)', shortLabel: 'Red', color: '#ef4444', rating: 65.8, slope: 111, scale: 0.76 },
    kid: { id: 'kid', label: 'Kid 4–5 (40%)', shortLabel: 'Kid', color: '#00e5ff', scale: 0.40 },
  };

  const LINKS_TEE_ORDER = ['back', 'middle', 'forward', 'kid'];
  const WINDSOR_TEE_ORDER = ['black', 'blue', 'white', 'red', 'kid'];
  const WOODCREEK_TEE_ORDER = ['gold', 'blue', 'white', 'red', 'kid'];
  const MORGAN_CREEK_TEE_ORDER = ['black', 'gold', 'blue', 'white', 'green', 'kid'];
  const TIMBER_CREEK_TEE_ORDER = ['black', 'blue', 'gold', 'red', 'white', 'kid'];
  const SIERRA_PINES_TEE_ORDER = ['black', 'blue', 'gold', 'red', 'kid'];
  const DARKHORSE_TEE_ORDER = ['black', 'copper', 'blue', 'white', 'jade', 'kid'];

  const GAME_MODES = {
    solo: { id: 'solo', label: '9-Hole Solo Stroke Play' },
    ctp: { id: 'ctp', label: 'Closest-to-Pin (10 Shots)' },
    scramble: { id: 'scramble', label: 'Family Scramble (2–4 Players)' },
    match: { id: 'match', label: 'Match Play vs Ghost' },
    skins: { id: 'skins', label: 'Skins vs Ghost' },
  };

  const CTP_HOLE_IDS = ['island_par3', 'canyon_wedge', 'pine_valley', 'meadow_pitch'];

  const DEFAULT_SCRAMBLE_PLAYERS = [
    { id: 'p1', name: 'Player 1', teePreset: 'back', color: '#00e5ff' },
    { id: 'p2', name: 'Kid', teePreset: 'kid', color: '#fbbf24' },
  ];

  const PLAYER_PALETTE = ['#00e5ff', '#fbbf24', '#34d399', '#f472b6'];

  const LINKS_HOLES = [
    {
      id: 'island_par3',
      num: 1,
      name: 'Sawgrass Island',
      par: 3,
      yds: 137,
      windMph: 6,
      windDirDeg: -101,
      windLabel: '6 mph R→L Breeze',
      windVecX: -1.0,
      windVecY: -0.2,
      stimp: 11,
      dropZone: { x: 0, y: 24 },
      subtitle: '137y · All-Carry Island Green · Hold Spin',
      teeChute: { cx: 0, cy: 12, rx: 16, ry: 26 },
      waterZone: { yMin: 38, yMax: 185 },
      green: { cx: 0, cy: 137, rx: 17, ry: 15 },
      bunkers: [{ cx: -11, cy: 124, rx: 6, ry: 4.5 }],
      fairways: [],
      waterType: 'island',
      terrainProfile: { type: 'island', teeElevFt: 2.5, greenElevFt: 3.0, waterLevelFt: -2.0, fairwayMoundFt: 0.5 },
      trees: [
        { x: -24, y: 12, r: 2.8, h: 9.0 },
        { x: 24, y: 14, r: 2.9, h: 9.5 },
        { x: -28, y: -4, r: 3.1, h: 10.5 },
        { x: 27, y: -2, r: 3.0, h: 10.0 },
        { x: -22, y: 194, r: 3.2, h: 11.0 },
        { x: -6, y: 198, r: 2.8, h: 9.5 },
        { x: 10, y: 196, r: 3.0, h: 10.5 },
        { x: 24, y: 193, r: 3.1, h: 10.0 },
      ],
    },
    {
      id: 'canyon_wedge',
      num: 2,
      name: 'Canyon Wedge Drop',
      par: 3,
      yds: 92,
      windMph: 4,
      windDirDeg: 16,
      windLabel: '4 mph Helping',
      windVecX: 0.25,
      windVecY: 0.9,
      stimp: 10,
      dropZone: { x: 8, y: 60 },
      subtitle: '92y · Narrow Canyon Shelf · Dial Your 9:00 Wedge',
      waterZone: { xMax: -11, yMin: 48, yMax: 130 },
      green: { cx: 0, cy: 92, rx: 14, ry: 13 },
      bunkers: [{ cx: 10, cy: 81, rx: 6.5, ry: 4.5 }],
      fairways: [{ cx: 16, cy: 92, rx: 13, ry: 15 }],
      waterType: 'left_canyon',
      terrainProfile: { type: 'canyon_drop', teeElevFt: 14.0, greenElevFt: 2.0, waterLevelFt: -4.0, fairwayMoundFt: 1.5 },
      trees: [
        { x: 25, y: 22, r: 2.8, h: 9.5 },
        { x: 30, y: 48, r: 3.1, h: 11.0 },
        { x: 34, y: 74, r: 3.3, h: 12.0 },
        { x: 35, y: 102, r: 3.0, h: 10.5 },
        { x: 24, y: 122, r: 2.9, h: 9.5 },
        { x: 6, y: 120, r: 2.7, h: 9.0 },
        { x: -24, y: 16, r: 2.6, h: 8.5 },
      ],
    },
    {
      id: 'cape_par4',
      num: 3,
      name: 'Cape Risk-Reward',
      par: 4,
      yds: 385,
      windMph: 8,
      windDirDeg: 84,
      windLabel: '8 mph L→R Cross',
      windVecX: 1.0,
      windVecY: 0.1,
      stimp: 11,
      dropZone: { x: 10, y: 210 },
      subtitle: '385y · Hug Left Water for Short Wedge Approach',
      waterZone: { xMax: -18, yMin: 140, yMax: 355 },
      green: { cx: 0, cy: 385, rx: 16, ry: 16 },
      bunkers: [
        { cx: -14, cy: 374, rx: 6, ry: 5 },
        { cx: 14, cy: 376, rx: 6, ry: 5 },
      ],
      fairways: [
        { cx: 5, cy: 235, rx: 21, ry: 58 },
        { cx: 0, cy: 325, rx: 18, ry: 46 },
      ],
      waterType: 'cape_left',
      terrainProfile: { type: 'cape', teeElevFt: 6.0, greenElevFt: 5.5, waterLevelFt: -2.4, fairwayMoundFt: 3.0 },
      trees: [
        { x: -28, y: 45, r: 3.0, h: 10.0 },
        { x: -30, y: 95, r: 3.2, h: 11.5 },
        { x: 34, y: 90, r: 3.0, h: 10.5 },
        { x: 38, y: 155, r: 3.4, h: 12.0 },
        { x: 40, y: 225, r: 3.3, h: 11.5 },
        { x: 38, y: 295, r: 3.2, h: 11.0 },
        { x: 34, y: 365, r: 3.0, h: 10.5 },
        { x: -28, y: 405, r: 3.1, h: 10.5 },
        { x: 0, y: 422, r: 3.4, h: 12.0 },
        { x: 24, y: 416, r: 3.0, h: 10.0 },
      ],
    },
    {
      id: 'cypress_ridge',
      num: 4,
      name: 'Cypress Ridge',
      par: 4,
      yds: 342,
      windMph: 7,
      windDirDeg: 90,
      windLabel: '7 mph L→R Cross',
      windVecX: 1.0,
      windVecY: 0.0,
      stimp: 10,
      dropZone: { x: 0, y: 200 },
      subtitle: '342y · Elevated Tee to Uphill Ridge Green · Guard Right Ravine',
      waterZone: { xMin: 20, yMin: 165, yMax: 315 },
      green: { cx: 0, cy: 342, rx: 16, ry: 15 },
      bunkers: [
        { cx: -15, cy: 332, rx: 6, ry: 5 },
        { cx: 14, cy: 336, rx: 5.5, ry: 4.5 },
      ],
      fairways: [
        { cx: -2, cy: 205, rx: 19, ry: 56 },
        { cx: 0, cy: 288, rx: 16, ry: 40 },
      ],
      waterType: 'right_water',
      terrainProfile: { type: 'ridge_uphill', teeElevFt: 12.0, greenElevFt: 18.0, waterLevelFt: -2.6, fairwayMoundFt: 4.5 },
      trees: [
        { x: -30, y: 55, r: 3.2, h: 11.5 },
        { x: -32, y: 135, r: 3.4, h: 12.5 },
        { x: -34, y: 210, r: 3.5, h: 13.0 },
        { x: -32, y: 285, r: 3.2, h: 11.5 },
        { x: -26, y: 358, r: 3.0, h: 10.5 },
        { x: 28, y: 65, r: 3.1, h: 11.0 },
        { x: 30, y: 125, r: 3.0, h: 10.5 },
        { x: -6, y: 378, r: 3.3, h: 12.0 },
        { x: 18, y: 374, r: 3.1, h: 11.0 },
      ],
    },
    {
      id: 'pine_valley',
      num: 5,
      name: 'Pine Valley Carry',
      par: 3,
      yds: 164,
      windMph: 9,
      windDirDeg: 180,
      windLabel: '9 mph Headwind',
      windVecX: 0.0,
      windVecY: -1.0,
      stimp: 11,
      dropZone: { x: 0, y: 124 },
      subtitle: '164y · Headwind Forced Carry · Twin Front Bunkers',
      teeChute: { cx: 0, cy: 14, rx: 18, ry: 26 },
      waterZone: { yMin: 40, yMax: 94 },
      green: { cx: 0, cy: 164, rx: 16, ry: 14 },
      bunkers: [
        { cx: -12, cy: 148, rx: 6.5, ry: 4.5 },
        { cx: 12, cy: 148, rx: 6.5, ry: 4.5 },
      ],
      fairways: [{ cx: 0, cy: 124, rx: 22, ry: 28 }],
      waterType: 'front_carry',
      terrainProfile: { type: 'pine_carry', teeElevFt: 5.5, greenElevFt: 7.0, waterLevelFt: -2.4, fairwayMoundFt: 2.0 },
      trees: [
        { x: -28, y: 12, r: 2.9, h: 10.5 },
        { x: 28, y: 14, r: 3.0, h: 11.0 },
        { x: -32, y: 122, r: 3.3, h: 12.0 },
        { x: 32, y: 124, r: 3.2, h: 11.5 },
        { x: -28, y: 174, r: 3.4, h: 12.5 },
        { x: 28, y: 176, r: 3.1, h: 11.5 },
        { x: -8, y: 194, r: 3.2, h: 12.0 },
        { x: 10, y: 192, r: 3.0, h: 11.0 },
      ],
    },
    {
      id: 'bayshore_dogleg',
      num: 6,
      name: 'Bayshore Dogleg',
      par: 4,
      yds: 412,
      windMph: 10,
      windDirDeg: -90,
      windLabel: '10 mph R→L Cross',
      windVecX: -1.0,
      windVecY: 0.0,
      stimp: 10,
      dropZone: { x: -8, y: 215 },
      subtitle: '412y · Right Coastal Cove Hazard · Favor Left Fairway',
      waterZone: { xMin: 18, yMin: 115, yMax: 375 },
      green: { cx: 0, cy: 412, rx: 16, ry: 16 },
      bunkers: [
        { cx: -15, cy: 398, rx: 6, ry: 5 },
        { cx: 14, cy: 402, rx: 6, ry: 4.5 },
      ],
      fairways: [
        { cx: -6, cy: 215, rx: 22, ry: 72 },
        { cx: -2, cy: 335, rx: 19, ry: 52 },
      ],
      waterType: 'right_water',
      terrainProfile: { type: 'coastal_dogleg', teeElevFt: 8.0, greenElevFt: 4.0, waterLevelFt: -2.5, fairwayMoundFt: 3.5 },
      trees: [
        { x: -36, y: 75, r: 3.2, h: 11.0 },
        { x: -38, y: 155, r: 3.4, h: 12.0 },
        { x: -40, y: 235, r: 3.5, h: 12.5 },
        { x: -38, y: 315, r: 3.2, h: 11.5 },
        { x: -32, y: 395, r: 3.1, h: 11.0 },
        { x: 28, y: 60, r: 2.9, h: 10.0 },
        { x: -12, y: 444, r: 3.3, h: 11.5 },
        { x: 14, y: 442, r: 3.2, h: 11.0 },
      ],
    },
    {
      id: 'pebble_cliffs',
      num: 7,
      name: 'Pebble Cliffs',
      par: 5,
      yds: 515,
      windMph: 8,
      windDirDeg: 15,
      windLabel: '8 mph Helping',
      windVecX: 0.26,
      windVecY: 0.97,
      stimp: 11,
      dropZone: { x: 4, y: 245 },
      subtitle: '515y · Ocean Cliff Drop Left · Three-Shot Coastal Par 5',
      waterZone: { xMax: -24, yMin: 90, yMax: 535 },
      green: { cx: 0, cy: 515, rx: 17, ry: 16 },
      bunkers: [
        { cx: -16, cy: 500, rx: 6, ry: 5 },
        { cx: 15, cy: 504, rx: 6.5, ry: 5 },
      ],
      fairways: [
        { cx: 2, cy: 235, rx: 23, ry: 85 },
        { cx: 0, cy: 395, rx: 21, ry: 72 },
      ],
      waterType: 'left_water',
      terrainProfile: { type: 'cliffside', teeElevFt: 16.0, greenElevFt: 10.0, waterLevelFt: -8.0, fairwayMoundFt: 4.0 },
      trees: [
        { x: 34, y: 80, r: 3.2, h: 11.0 },
        { x: 38, y: 175, r: 3.5, h: 12.5 },
        { x: 40, y: 270, r: 3.4, h: 12.0 },
        { x: 38, y: 365, r: 3.5, h: 12.5 },
        { x: 34, y: 455, r: 3.2, h: 11.5 },
        { x: 26, y: 536, r: 3.1, h: 10.5 },
        { x: 2, y: 548, r: 3.3, h: 11.5 },
      ],
    },
    {
      id: 'meadow_pitch',
      num: 8,
      name: 'Meadow Pitch',
      par: 3,
      yds: 68,
      windMph: 3,
      windDirDeg: -45,
      windLabel: '3 mph Breeze',
      windVecX: -0.71,
      windVecY: 0.71,
      stimp: 11,
      dropZone: { x: -6, y: 42 },
      subtitle: '68y · Wedge Clock Calibration Pin · Stimp 11',
      waterZone: { xMin: 11, yMin: 30, yMax: 84 },
      green: { cx: 0, cy: 68, rx: 13, ry: 12 },
      bunkers: [{ cx: -11, cy: 57, rx: 5.5, ry: 4 }],
      fairways: [{ cx: -3, cy: 36, rx: 13, ry: 22 }],
      waterType: 'right_water',
      terrainProfile: { type: 'meadow_pitch', teeElevFt: 3.0, greenElevFt: 4.5, waterLevelFt: -1.8, fairwayMoundFt: 1.0 },
      trees: [
        { x: -24, y: 12, r: 2.6, h: 8.5 },
        { x: -26, y: 38, r: 2.8, h: 9.5 },
        { x: -24, y: 68, r: 2.9, h: 10.0 },
        { x: -12, y: 90, r: 2.7, h: 9.0 },
        { x: 6, y: 92, r: 2.8, h: 9.5 },
        { x: 22, y: 14, r: 2.6, h: 8.5 },
      ],
    },
    {
      id: 'championship_finish',
      num: 9,
      name: 'Championship Finisher',
      par: 4,
      yds: 428,
      windMph: 6,
      windDirDeg: 75,
      windLabel: '6 mph Crosswind',
      windVecX: 0.97,
      windVecY: 0.26,
      stimp: 12,
      dropZone: { x: -10, y: 345 },
      subtitle: '428y · Front-Right Water Guard · Peninsula Finishing Green',
      waterZone: { xMin: 12, yMin: 240, yMax: 450 },
      waterZones: [
        { xMin: 12, yMin: 240, yMax: 450 },
        { xMin: 3, xMax: 12, yMin: 378, yMax: 416 },
      ],
      green: { cx: 0, cy: 428, rx: 16, ry: 15 },
      bunkers: [{ cx: -15, cy: 416, rx: 6, ry: 5 }],
      fairways: [
        { cx: -6, cy: 235, rx: 18, ry: 72 },
        { cx: -8, cy: 345, rx: 15, ry: 55 },
      ],
      waterType: 'front_right_water',
      terrainProfile: { type: 'peninsula_finish', teeElevFt: 7.0, greenElevFt: 5.0, waterLevelFt: -2.2, fairwayMoundFt: 3.0 },
      trees: [
        { x: -34, y: 75, r: 3.1, h: 11.0 },
        { x: -36, y: 155, r: 3.3, h: 12.0 },
        { x: -36, y: 245, r: 3.4, h: 12.0 },
        { x: -34, y: 335, r: 3.2, h: 11.5 },
        { x: -30, y: 418, r: 3.1, h: 11.0 },
        { x: 30, y: 85, r: 3.0, h: 10.5 },
        { x: 32, y: 165, r: 3.2, h: 11.5 },
        { x: -12, y: 458, r: 3.3, h: 12.0 },
        { x: 10, y: 460, r: 3.1, h: 11.0 },
      ],
    },
  ];

  let _cachedWindsor = null;
  function getWindsorCourseData() {
    if (_cachedWindsor) return _cachedWindsor;
    if (typeof root !== 'undefined' && root && root.ShotLabCourses && root.ShotLabCourses.windsor_golf_club) {
      return root.ShotLabCourses.windsor_golf_club;
    }
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedWindsor = require('./courses/windsorGolfClub');
        return _cachedWindsor;
      } catch (_) {
        _cachedWindsor = null;
      }
    }
    return null;
  }

  let _cachedWoodcreek = null;
  function getWoodcreekCourseData() {
    if (_cachedWoodcreek) return _cachedWoodcreek;
    if (typeof root !== 'undefined' && root && root.ShotLabCourses && root.ShotLabCourses.woodcreek_golf_club) {
      return root.ShotLabCourses.woodcreek_golf_club;
    }
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedWoodcreek = require('./courses/woodcreekGolfClub');
        return _cachedWoodcreek;
      } catch (_) {
        _cachedWoodcreek = null;
      }
    }
    return null;
  }

  let _cachedMorganCreek = null;
  function getMorganCreekCourseData() {
    if (_cachedMorganCreek) return _cachedMorganCreek;
    if (typeof root !== 'undefined' && root && root.ShotLabCourses && root.ShotLabCourses.morgan_creek_golf_club) {
      return root.ShotLabCourses.morgan_creek_golf_club;
    }
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedMorganCreek = require('./courses/morganCreekGolfClub');
        return _cachedMorganCreek;
      } catch (_) {
        _cachedMorganCreek = null;
      }
    }
    return null;
  }

  let _cachedTimberCreek = null;
  function getTimberCreekCourseData() {
    if (_cachedTimberCreek) return _cachedTimberCreek;
    if (typeof root !== 'undefined' && root && root.ShotLabCourses && root.ShotLabCourses.timber_creek_golf_course) {
      return root.ShotLabCourses.timber_creek_golf_course;
    }
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedTimberCreek = require('./courses/timberCreekGolfCourse');
        return _cachedTimberCreek;
      } catch (_) {
        _cachedTimberCreek = null;
      }
    }
    return null;
  }

  let _cachedDarkHorse = null;
  function getDarkHorseCourseData() {
    if (_cachedDarkHorse) return _cachedDarkHorse;
    if (typeof root !== 'undefined' && root && root.ShotLabCourses && root.ShotLabCourses.darkhorse_golf_club) {
      return root.ShotLabCourses.darkhorse_golf_club;
    }
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedDarkHorse = require('./courses/darkHorseGolfClub');
        return _cachedDarkHorse;
      } catch (_) {
        _cachedDarkHorse = null;
      }
    }
    return null;
  }

  let _cachedShotShapes = null;
  function getShotShapesCourseData() {
    if (_cachedShotShapes) return _cachedShotShapes;
    if (typeof root !== 'undefined' && root && root.ShotLabCourses && root.ShotLabCourses.shot_shapes_course) {
      return root.ShotLabCourses.shot_shapes_course;
    }
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedShotShapes = require('./courses/shotShapesCourse');
        return _cachedShotShapes;
      } catch (_) {
        _cachedShotShapes = null;
      }
    }
    return null;
  }

  let _cachedStadiumArena = null;
  function getStadiumArenaData() {
    if (_cachedStadiumArena) return _cachedStadiumArena;
    if (typeof root !== 'undefined' && root && root.ShotLabStadiumArena) {
      return root.ShotLabStadiumArena;
    }
    if (typeof root !== 'undefined' && root && root.ShotLabCourses && root.ShotLabCourses.stadium_arena) {
      return root.ShotLabCourses.stadium_arena;
    }
    if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
      try {
        _cachedStadiumArena = require('./courses/stadiumArena');
        return _cachedStadiumArena;
      } catch (_) {
        _cachedStadiumArena = null;
      }
    }
    return null;
  }

  const DEFAULT_COURSE_ID = 'shotlab_links';

  function register18HoleCourse(catalog, data, cfg) {
    if (!data || !Array.isArray(data.holes) || data.holes.length !== 18) return;
    const f9 = Array.isArray(data.front9) && data.front9.length === 9
      ? data.front9
      : data.holes.slice(0, 9);
    const b9 = Array.isArray(data.back9) && data.back9.length === 9
      ? data.back9
      : data.holes.slice(9, 18);
    const f9Par = f9.reduce((a, h) => a + h.par, 0);
    const f9Yds = f9.reduce((a, h) => a + h.yds, 0);
    const b9Par = b9.reduce((a, h) => a + h.par, 0);
    const b9Yds = b9.reduce((a, h) => a + h.yds, 0);
    const allPar = f9Par + b9Par;
    const allYds = f9Yds + b9Yds;
    const altFt = (data.meta && Number.isFinite(Number(data.meta.altitudeFt)))
      ? Number(data.meta.altitudeFt)
      : cfg.defaultAltitudeFt;
    const teeMeta = (data.meta && data.meta.teeMeta) ? data.meta.teeMeta : null;
    const theme = (data.meta && data.meta.theme) ? data.meta.theme : cfg.defaultTheme;
    const location = (data.meta && data.meta.location) ? data.meta.location : cfg.location;
    const defaultTee = cfg.defaultTee || 'black';

    catalog[cfg.frontId] = {
      id: cfg.frontId,
      name: `${cfg.shortPrefix} — Front 9`,
      shortLabel: `${cfg.shortPrefix} — Front 9 (H1–9 · Par ${f9Par} · ${f9Yds.toLocaleString()}y)`,
      location,
      holes: f9,
      holeCount: f9.length,
      par: f9Par,
      yds: f9Yds,
      altitudeFt: altFt,
      theme,
      defaultTee,
      teeMeta,
      ctpHoleIds: f9.filter((h) => h.par === 3).map((h) => h.id),
    };
    catalog[cfg.backId] = {
      id: cfg.backId,
      name: `${cfg.shortPrefix} — Back 9`,
      shortLabel: `${cfg.shortPrefix} — Back 9 (H10–18 · Par ${b9Par} · ${b9Yds.toLocaleString()}y)`,
      location,
      holes: b9,
      holeCount: b9.length,
      par: b9Par,
      yds: b9Yds,
      altitudeFt: altFt,
      theme,
      defaultTee,
      teeMeta,
      ctpHoleIds: b9.filter((h) => h.par === 3).map((h) => h.id),
    };
    catalog[cfg.fullId] = {
      id: cfg.fullId,
      name: `${cfg.shortPrefix} — Full 18`,
      shortLabel: `${cfg.shortPrefix} — Full 18 (H1–18 · Par ${allPar} · ${allYds.toLocaleString()}y)`,
      location,
      holes: data.holes,
      holeCount: data.holes.length,
      par: allPar,
      yds: allYds,
      altitudeFt: altFt,
      theme,
      defaultTee,
      teeMeta,
      ctpHoleIds: data.holes.filter((h) => h.par === 3).map((h) => h.id),
    };
  }

  function buildCoursesCatalog() {
    const linksPar = LINKS_HOLES.reduce((acc, h) => acc + h.par, 0);
    const linksYds = LINKS_HOLES.reduce((acc, h) => acc + h.yds, 0);
    const catalog = {
      shotlab_links: {
        id: 'shotlab_links',
        name: 'ShotLab Links',
        shortLabel: `ShotLab Links (9H Showcase · Par ${linksPar})`,
        location: 'ShotLab Showcase',
        holes: LINKS_HOLES,
        holeCount: LINKS_HOLES.length,
        par: linksPar,
        yds: linksYds,
        altitudeFt: 0,
        theme: 'links',
        defaultTee: 'back',
        ctpHoleIds: CTP_HOLE_IDS.slice(),
      },
    };
    register18HoleCourse(catalog, getWindsorCourseData(), {
      frontId: 'windsor_front9',
      backId: 'windsor_back9',
      fullId: 'windsor_18',
      shortPrefix: 'Windsor GC',
      location: 'Windsor, CA',
      defaultAltitudeFt: 105,
      defaultTheme: 'sonoma_oak',
      defaultTee: 'black',
    });
    register18HoleCourse(catalog, getWoodcreekCourseData(), {
      frontId: 'woodcreek_front9',
      backId: 'woodcreek_back9',
      fullId: 'woodcreek_18',
      shortPrefix: 'Woodcreek GC',
      location: 'Roseville, CA',
      defaultAltitudeFt: 125,
      defaultTheme: 'sonoma_oak',
      defaultTee: 'gold',
    });
    register18HoleCourse(catalog, getMorganCreekCourseData(), {
      frontId: 'morgan_creek_front9',
      backId: 'morgan_creek_back9',
      fullId: 'morgan_creek_18',
      shortPrefix: 'Morgan Creek GC',
      location: 'Roseville, CA',
      defaultAltitudeFt: 165,
      defaultTheme: 'sonoma_oak',
      defaultTee: 'black',
    });
    const tcData = getTimberCreekCourseData();
    register18HoleCourse(catalog, tcData, {
      frontId: 'timber_creek_front9',
      backId: 'timber_creek_back9',
      fullId: 'timber_creek_18',
      shortPrefix: 'Timber Creek GC',
      location: 'Roseville, CA (Sun City)',
      defaultAltitudeFt: 180,
      defaultTheme: 'sonoma_oak',
      defaultTee: 'black',
    });
    if (tcData && Array.isArray(tcData.sierraPines) && tcData.sierraPines.length === 9) {
      const spHoles = tcData.sierraPines;
      const spPar = spHoles.reduce((a, h) => a + h.par, 0);
      const spYds = spHoles.reduce((a, h) => a + h.yds, 0);
      const spMeta = tcData.sierraPinesMeta || {};
      catalog.sierra_pines_9 = {
        id: 'sierra_pines_9',
        name: 'Sierra Pines GC',
        shortLabel: `Sierra Pines GC (9H · Par ${spPar} · ${spYds.toLocaleString()}y)`,
        location: spMeta.location || 'Roseville, CA (Sun City)',
        holes: spHoles,
        holeCount: 9,
        par: spPar,
        yds: spYds,
        altitudeFt: Number.isFinite(Number(spMeta.altitudeFt)) ? Number(spMeta.altitudeFt) : 180,
        theme: spMeta.theme || 'sonoma_oak',
        defaultTee: 'black',
        teeMeta: spMeta.teeMeta || null,
        ctpHoleIds: spHoles.filter((h) => h.par === 3).map((h) => h.id),
      };
    }
    register18HoleCourse(catalog, getDarkHorseCourseData(), {
      frontId: 'darkhorse_front9',
      backId: 'darkhorse_back9',
      fullId: 'darkhorse_18',
      shortPrefix: 'DarkHorse GC',
      location: 'Auburn, CA (Sierra Foothills)',
      defaultAltitudeFt: 1788,
      defaultTheme: 'sonoma_oak',
      defaultTee: 'black',
    });
    const ssData = getShotShapesCourseData();
    if (ssData && Array.isArray(ssData.holes) && ssData.holes.length === 9) {
      const ssPar = ssData.holes.reduce((a, h) => a + h.par, 0);
      const ssYds = ssData.holes.reduce((a, h) => a + h.yds, 0);
      catalog.shot_shapes_9 = {
        id: 'shot_shapes_9',
        name: 'Shot Shapes Course',
        shortLabel: `Shot Shapes Course (9H Challenge · Par ${ssPar})`,
        location: 'ShotLab Training Grounds',
        holes: ssData.holes,
        holeCount: ssData.holes.length,
        par: ssPar,
        yds: ssYds,
        altitudeFt: 0,
        theme: 'sonoma_oak',
        defaultTee: 'back',
        isShotShapesCourse: true,
        ctpHoleIds: ssData.holes.filter((h) => h.par === 3).map((h) => h.id),
      };
    }
    const stData = getStadiumArenaData();
    if (stData && Array.isArray(stData.holes) && stData.holes.length > 0) {
      const stPar = stData.holes.reduce((a, h) => a + h.par, 0);
      const stYds = stData.holes.reduce((a, h) => a + h.yds, 0);
      catalog.shotlab_stadium = {
        id: 'shotlab_stadium',
        name: 'ShotLab Neon Stadium',
        shortLabel: 'ShotLab Neon Stadium (3 Arcade Games)',
        location: 'Floodlit Topgolf & Long Drive Arena',
        holes: stData.holes,
        holeCount: stData.holes.length,
        par: stPar,
        yds: stYds,
        altitudeFt: 0,
        theme: 'neon_stadium',
        defaultTee: 'back',
        isStadiumCourse: true,
        ctpHoleIds: stData.holes.map((h) => h.id),
      };
    }
    return catalog;
  }

  const COURSES = buildCoursesCatalog();

  function getCourse(courseId) {
    if (courseId && Object.prototype.hasOwnProperty.call(COURSES, courseId)) {
      return COURSES[courseId];
    }
    return COURSES[DEFAULT_COURSE_ID];
  }

  function getCourses() {
    return Object.keys(COURSES).map((id) => {
      const c = COURSES[id];
      return {
        id: c.id,
        name: c.name,
        shortLabel: c.shortLabel,
        location: c.location,
        holeCount: c.holeCount,
        par: c.par,
        yds: c.yds,
        altitudeFt: c.altitudeFt,
        theme: c.theme,
        ctpHoleIds: c.ctpHoleIds.slice(),
      };
    });
  }

  function getCourseHoles(courseId) {
    return getCourse(courseId).holes;
  }

  function isMultiTeeCourse(courseId) {
    const course = getCourse(courseId);
    return Boolean(course && Array.isArray(course.holes) && course.holes[0] && course.holes[0].teeYardages);
  }

  function getCourseRealTeeIds(course) {
    if (!course) return [];
    if (course.teeMeta && typeof course.teeMeta === 'object') {
      const keys = Object.keys(course.teeMeta).filter((k) => k !== 'kid');
      if (keys.length) return keys;
    }
    const h0 = Array.isArray(course.holes) ? course.holes[0] : null;
    if (h0 && h0.teeYardages && typeof h0.teeYardages === 'object') {
      const keys = Object.keys(h0.teeYardages).filter((k) => k !== 'kid');
      if (keys.length) return keys;
    }
    if (course.id && course.id.startsWith('woodcreek_')) {
      return WOODCREEK_TEE_ORDER.filter((k) => k !== 'kid');
    }
    if (course.id && course.id.startsWith('morgan_creek_')) {
      return MORGAN_CREEK_TEE_ORDER.filter((k) => k !== 'kid');
    }
    if (course.id && course.id.startsWith('timber_creek_')) {
      return TIMBER_CREEK_TEE_ORDER.filter((k) => k !== 'kid');
    }
    if (course.id === 'sierra_pines_9') {
      return SIERRA_PINES_TEE_ORDER.filter((k) => k !== 'kid');
    }
    if (course.id && course.id.startsWith('darkhorse_')) {
      return DARKHORSE_TEE_ORDER.filter((k) => k !== 'kid');
    }
    return WINDSOR_TEE_ORDER.filter((k) => k !== 'kid');
  }

  function findCourseForHole(hole) {
    if (!hole) return null;
    const ids = Object.keys(COURSES);
    for (let i = 0; i < ids.length; i += 1) {
      const c = COURSES[ids[i]];
      if (c && Array.isArray(c.holes) && c.holes.includes(hole)) return c;
    }
    if (hole.id) {
      for (let i = 0; i < ids.length; i += 1) {
        const c = COURSES[ids[i]];
        if (c && Array.isArray(c.holes) && c.holes.some((h) => h && h.id === hole.id)) return c;
      }
    }
    return null;
  }

  function getHoleRealTeeIds(hole) {
    const course = findCourseForHole(hole);
    if (course && isMultiTeeCourse(course.id)) {
      const courseKeys = getCourseRealTeeIds(course);
      if (courseKeys.length) return courseKeys;
    }
    if (hole && hole.teeYardages && typeof hole.teeYardages === 'object') {
      const keys = Object.keys(hole.teeYardages).filter((k) => k !== 'kid');
      if (keys.length) return keys;
    }
    return [];
  }

  function resolveTeeFromAvailable(available, raw) {
    if (raw === 'kid') return 'kid';
    if (!Array.isArray(available) || !available.length) return 'black';
    if (available.includes(raw)) return raw;
    if (raw === 'back' || raw === 'black' || raw === 'gold' || raw === 'copper') return available[0];
    if (raw === 'middle' || raw === 'white') {
      return available.includes('white') ? 'white' : available[Math.min(1, available.length - 1)];
    }
    if (raw === 'forward' || raw === 'red' || raw === 'green' || raw === 'jade') {
      if (available.includes('red')) return 'red';
      if (available.includes('green')) return 'green';
      if (available.includes('jade')) return 'jade';
      return available[available.length - 1];
    }
    if (raw === 'blue') {
      return available[Math.min(1, available.length - 1)];
    }
    return available[0];
  }

  function resolveTeePreset(courseId, teePresetId) {
    const raw = typeof teePresetId === 'string' ? teePresetId.trim().toLowerCase() : '';
    if (isMultiTeeCourse(courseId)) {
      const course = getCourse(courseId);
      return resolveTeeFromAvailable(getCourseRealTeeIds(course), raw);
    }
    if (raw === 'back' || raw === 'middle' || raw === 'forward' || raw === 'kid') return raw;
    if (raw === 'black' || raw === 'gold' || raw === 'copper' || raw === 'blue') return 'back';
    if (raw === 'white') return 'middle';
    if (raw === 'red' || raw === 'green' || raw === 'jade') return 'forward';
    return 'back';
  }

  function resolveHoleTeeId(hole, teePresetId) {
    const raw = typeof teePresetId === 'string' ? teePresetId.trim().toLowerCase() : '';
    if (hole && hole.teeYardages && typeof hole.teeYardages === 'object') {
      return resolveTeeFromAvailable(getHoleRealTeeIds(hole), raw);
    }
    if (raw === 'back' || raw === 'middle' || raw === 'forward' || raw === 'kid') return raw;
    if (raw === 'black' || raw === 'gold' || raw === 'copper' || raw === 'blue') return 'back';
    if (raw === 'white') return 'middle';
    if (raw === 'red' || raw === 'green' || raw === 'jade') return 'forward';
    return 'back';
  }

  function getHoleYardage(hole, teePresetId = 'back') {
    if (!hole) return 0;
    const resolvedId = resolveHoleTeeId(hole, teePresetId);
    if (hole.teeYardages && typeof hole.teeYardages === 'object') {
      const explicit = toNum(hole.teeYardages[resolvedId]);
      if (explicit !== null && explicit > 0) {
        return Math.round(explicit);
      }
    }
    const preset = TEE_PRESETS[resolvedId] || TEE_PRESETS.back;
    const scale = toNum(preset.scale) ?? 1.0;
    return Math.round((hole.yds || 0) * scale);
  }

  function getTeePresets(courseId = DEFAULT_COURSE_ID) {
    const course = getCourse(courseId);
    const holes = course.holes || [];
    if (isMultiTeeCourse(course.id)) {
      const metaMap = course.teeMeta || {};
      const realIds = getCourseRealTeeIds(course);
      const order = realIds.length ? [...realIds, 'kid'] : WINDSOR_TEE_ORDER;
      return order.map((id) => {
        const base = metaMap[id] || TEE_PRESETS[id] || TEE_PRESETS.black;
        const totalYds = holes.reduce((acc, h) => acc + getHoleYardage(h, id), 0);
        const out = {
          id,
          label: base.label || id,
          shortLabel: base.shortLabel || id,
          color: base.color || TEE_PRESETS[id]?.color || '#1e293b',
          totalYds,
          yds: totalYds,
        };
        if (base.rating !== undefined) out.rating = base.rating;
        if (base.slope !== undefined) out.slope = base.slope;
        if (base.scale !== undefined) out.scale = base.scale;
        return out;
      });
    }
    return LINKS_TEE_ORDER.map((id) => {
      const base = TEE_PRESETS[id];
      const totalYds = holes.reduce((acc, h) => acc + getHoleYardage(h, id), 0);
      return {
        id,
        label: base.label,
        shortLabel: base.shortLabel,
        color: base.color,
        scale: base.scale,
        totalYds,
        yds: totalYds,
      };
    });
  }

  function toNum(v) {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function inEllipse(x, y, el) {
    if (!el || !el.rx || !el.ry) return false;
    const dx = (x - el.cx) / el.rx;
    const dy = (y - el.cy) / el.ry;
    return (dx * dx + dy * dy) <= 1.0;
  }

  function ellipseRadiusRatio(x, y, el) {
    if (!el || !el.rx || !el.ry) return Infinity;
    const dx = (x - el.cx) / el.rx;
    const dy = (y - el.cy) / el.ry;
    return Math.hypot(dx, dy);
  }

  function inWaterBox(wz, x, y) {
    if (!wz || typeof wz !== 'object') return false;
    if (wz.xMax !== undefined && wz.xMax !== null && !(x <= wz.xMax)) return false;
    if (wz.xMin !== undefined && wz.xMin !== null && !(x > wz.xMin)) return false;
    if (wz.yMin !== undefined && wz.yMin !== null && !(y >= wz.yMin)) return false;
    if (wz.yMax !== undefined && wz.yMax !== null && !(y <= wz.yMax)) return false;
    return true;
  }

  function getWaterBoxes(hole) {
    if (!hole) return [];
    if (Array.isArray(hole.waterZones) && hole.waterZones.length) return hole.waterZones;
    if (hole.waterZone) return [hole.waterZone];
    return [];
  }

  function inNativeZone(hole, x, y) {
    if (!hole || !Array.isArray(hole.nativeZones) || !hole.nativeZones.length) return null;
    for (let i = 0; i < hole.nativeZones.length; i += 1) {
      const nz = hole.nativeZones[i];
      if (inWaterBox(nz, x, y)) return nz;
    }
    return null;
  }

  function getGreenSurfaceEllipse(hole) {
    const g = hole?.green;
    if (!g) return null;
    if (g.surfaceCx !== undefined || g.surfaceCy !== undefined) {
      return { cx: g.surfaceCx ?? g.cx, cy: g.surfaceCy ?? g.cy, rx: g.rx, ry: g.ry };
    }
    return g;
  }

  function classifyLandingLie(hole, x, y) {
    if (!hole) return 'rough';
    if (inEllipse(x, y, getGreenSurfaceEllipse(hole))) return 'green';
    if (Array.isArray(hole.bunkers) && hole.bunkers.some((b) => inEllipse(x, y, b))) return 'bunker';
    const boxes = getWaterBoxes(hole);
    if (hole.waterType === 'island' || hole.waterType === 'front_carry') {
      const chute = hole.teeChute || { cx: 0, cy: 12, rx: 16, ry: 26 };
      if (inEllipse(x, y, chute)) return 'fairway';
      if (boxes.some((wz) => inWaterBox(wz, x, y))) return 'water';
      if (Array.isArray(hole.fairways) && hole.fairways.some((fw) => inEllipse(x, y, fw))) return 'fairway';
      return 'rough';
    }
    if (boxes.some((wz) => inWaterBox(wz, x, y))) return 'water';
    if (Array.isArray(hole.fairways) && hole.fairways.some((fw) => inEllipse(x, y, fw))) return 'fairway';
    return 'rough';
  }

  function waterBoxPenetration(wz, x, y) {
    if (!wz) return -Infinity;
    const margins = [];
    if (wz.xMax !== undefined && wz.xMax !== null) margins.push(wz.xMax - x);
    if (wz.xMin !== undefined && wz.xMin !== null) margins.push(x - wz.xMin);
    if (wz.yMin !== undefined && wz.yMin !== null) margins.push(y - wz.yMin);
    if (wz.yMax !== undefined && wz.yMax !== null) margins.push(wz.yMax - y);
    return margins.length ? Math.min(...margins) : -Infinity;
  }

  /**
   * Deterministic terrain elevation in feet for any (xYds lateral, yYds downrange) on a hole.
   */
  function getHoleTerrainHeightFt(hole, xYds, yYds) {
    if (!hole) return 0;
    const x = Number.isFinite(Number(xYds)) ? Number(xYds) : 0;
    const y = Number.isFinite(Number(yYds)) ? Number(yYds) : 0;
    const prof = hole.terrainProfile || {};
    const teeElev = toNum(prof.teeElevFt) ?? 4.0;
    const greenElev = toNum(prof.greenElevFt) ?? 4.0;
    const waterLevel = toNum(prof.waterLevelFt) ?? -2.2;
    const moundAmp = toNum(prof.fairwayMoundFt) ?? 2.0;

    const holeLen = Math.max(20, hole.yds || 100);
    const u = clamp(y / holeLen, 0, 1);
    const smoothU = u * u * (3 - 2 * u);
    let elev = teeElev + (greenElev - teeElev) * smoothU;

    const teeMask = clamp((y - 6) / 20, 0, 1);
    const surfGreen = getGreenSurfaceEllipse(hole);
    const rGreen = ellipseRadiusRatio(x, y, surfGreen);
    const greenFlatMask = clamp((rGreen - 0.9) / 0.65, 0, 1);

    // Gentle fairway swells
    const swell = moundAmp * teeMask * greenFlatMask
      * Math.sin(y * 0.032 + (hole.num || 1) * 0.9)
      * Math.cos(x * 0.05);
    elev += swell;

    // Green crown & gentle putting contour (<3% pin slope)
    if (rGreen < 1.25 && surfGreen) {
      const dxG = x - surfGreen.cx;
      const dyG = y - surfGreen.cy;
      const crownFalloff = 1 - clamp((rGreen - 0.85) / 0.4, 0, 1);
      const contour = 0.42 * Math.sin(dxG * 0.13) + 0.32 * Math.cos(dyG * 0.13) - 0.3;
      elev += (0.85 + contour * 0.6) * crownFalloff;
    }

    // Perimeter rough framing hills (measured from fairway corridor so dogleg fairways stay level)
    let minFwRatio = Infinity;
    let corridorCenterX = 0;
    let bestFwDy = Infinity;
    for (const fw of hole.fairways || []) {
      const rFw = ellipseRadiusRatio(x, y, fw);
      if (rFw < minFwRatio) minFwRatio = rFw;
      const dyFw = Math.abs(y - (fw.cy || 0));
      if (dyFw <= (fw.ry || 0) + 28 && dyFw < bestFwDy) {
        bestFwDy = dyFw;
        corridorCenterX = Number(fw.cx) || 0;
      }
    }
    const fairwayHillMask = minFwRatio < 1.35 ? clamp((minFwRatio - 0.95) / 0.4, 0, 1) : 1;
    const refLatDist = Math.min(Math.abs(x), Math.abs(x - corridorCenterX));
    const latExcess = Math.max(0, refLatDist - 24);
    if (latExcess > 0 && fairwayHillMask > 0) {
      elev += Math.min(6.0, latExcess * 0.14)
        * (0.65 + 0.35 * Math.sin(y * 0.04 + x * 0.06))
        * teeMask
        * fairwayHillMask;
    }

    // Bunker bowl depressions
    for (const b of hole.bunkers || []) {
      const rb = ellipseRadiusRatio(x, y, b);
      if (rb < 1.2) {
        const bowl = Math.max(0, 1 - (rb / 1.2) * (rb / 1.2));
        elev -= 2.4 * Math.pow(bowl, 1.3);
      }
    }

    // Depressed water bed blended smoothly at shorelines, keeping green/teeChute dry
    const boxes = getWaterBoxes(hole);
    if (boxes.length) {
      let maxPen = -Infinity;
      for (const wz of boxes) {
        const pen = waterBoxPenetration(wz, x, y);
        if (pen > maxPen) maxPen = pen;
      }
      if (maxPen > -3.0) {
        let dryShield = 0;
        if (rGreen < 1.22) dryShield = Math.max(dryShield, 1 - clamp((rGreen - 0.96) / 0.26, 0, 1));
        if ((hole.waterType === 'island' || hole.waterType === 'front_carry') && hole.teeChute) {
          const rChute = ellipseRadiusRatio(x, y, hole.teeChute);
          if (rChute < 1.2) dryShield = Math.max(dryShield, 1 - clamp((rChute - 0.96) / 0.24, 0, 1));
        }
        for (const b of hole.bunkers || []) {
          const rb = ellipseRadiusRatio(x, y, b);
          if (rb < 1.22) dryShield = Math.max(dryShield, 1 - clamp((rb - 0.96) / 0.26, 0, 1));
        }
        const waterWeight = clamp((maxPen + 2.5) / 6.0, 0, 1) * (1 - dryShield);
        if (waterWeight > 0) {
          elev = elev * (1 - waterWeight) + waterLevel * waterWeight;
        }
      }
    }

    // Natural wooded creek gully depression inside riparian_creek nativeZones (~2.2 ft, smoothly blended & dry-shielded)
    if (Array.isArray(hole.nativeZones) && hole.nativeZones.length) {
      let maxGullyPen = -Infinity;
      for (const nz of hole.nativeZones) {
        if (!nz || nz.kind !== 'riparian_creek') continue;
        const pen = waterBoxPenetration(nz, x, y);
        if (pen > maxGullyPen) maxGullyPen = pen;
      }
      if (maxGullyPen > -2.0) {
        let dryShield = 0;
        if (rGreen < 1.25) dryShield = Math.max(dryShield, 1 - clamp((rGreen - 0.95) / 0.3, 0, 1));
        if (minFwRatio < 1.25) dryShield = Math.max(dryShield, 1 - clamp((minFwRatio - 0.95) / 0.3, 0, 1));
        const gullyWeight = clamp((maxGullyPen + 2.0) / 5.5, 0, 1) * (1 - dryShield) * teeMask;
        if (gullyWeight > 0) {
          elev -= 2.2 * gullyWeight;
        }
      }
    }

    return Math.round(elev * 1000) / 1000;
  }

  /**
   * Compute dimensionless terrain slope (rise/run) at (xYds, yYds):
   * slopeX = downrange grade (+ uphill toward green)
   * slopeZ = lateral grade (+ uphill toward +x right)
   */
  function getHoleTerrainSlope(hole, xYds, yYds) {
    if (!hole) return { slopeX: 0, slopeZ: 0, gradePct: 0 };
    const eps = 0.5; // yards (= 1.5 ft)
    const spanFt = 2 * eps * 3.0;
    const hUp = getHoleTerrainHeightFt(hole, xYds, yYds + eps);
    const hDn = getHoleTerrainHeightFt(hole, xYds, yYds - eps);
    const hRt = getHoleTerrainHeightFt(hole, xYds + eps, yYds);
    const hLt = getHoleTerrainHeightFt(hole, xYds - eps, yYds);
    const slopeX = Math.round(((hUp - hDn) / spanFt) * 10000) / 10000;
    const slopeZ = Math.round(((hRt - hLt) / spanFt) * 10000) / 10000;
    const gradePct = Math.round(Math.hypot(slopeX, slopeZ) * 1000) / 10;
    return { slopeX, slopeZ, gradePct };
  }

  const TEE_PAD_FOOTPRINT_OFFSETS = [
    [-3, 0], [3, 0], [0, -2], [0, 2],
    [-3, -2], [3, -2], [-3, 2], [3, 2],
  ];

  function isDryTeePoint(hole, x, y) {
    const lie = classifyLandingLie(hole, x, y);
    return lie !== 'water' && lie !== 'bunker' && lie !== 'green';
  }

  function isSafeTeeSpot(hole, x, y, checkFootprint = true) {
    if (!isDryTeePoint(hole, x, y)) return false;
    const distToPin = Math.hypot(hole.green.cx - x, hole.green.cy - y);
    const minPinDist = Math.max(16, (hole.green.ry || 14) + 3);
    if (distToPin < minPinDist) return false;
    if (checkFootprint) {
      for (let i = 0; i < TEE_PAD_FOOTPRINT_OFFSETS.length; i += 1) {
        const [ox, oy] = TEE_PAD_FOOTPRINT_OFFSETS[i];
        const fl = classifyLandingLie(hole, x + ox, y + oy);
        if (fl === 'water' || fl === 'bunker' || fl === 'green') return false;
      }
    }
    return true;
  }

  /**
   * Compute starting ball position { x, y } along the tee-to-pin axis for a handicap or official tee box,
   * using exact `getHoleYardage(hole, teePresetId)` and clamping safely outside water, bunkers, and green
   * with a ~3.0y tee-pad shoreline footprint clearance (falling back to single-point only if needed).
   */
  function computeTeeOrigin(hole, teePresetId = 'back') {
    if (!hole) return { x: 0, y: 0 };
    if (hole.stadiumArena) return { x: 0, y: 0 };
    const holeYds = Math.max(20, hole.yds || 100);
    const targetYds = getHoleYardage(hole, teePresetId);
    if (targetYds >= holeYds - 0.1) {
      return { x: 0, y: 0 };
    }
    const pinX = hole.green.cx;
    const pinY = hole.green.cy;
    const totalDist = Math.max(20, Math.hypot(pinX, pinY) || holeYds);
    const ux = pinX / totalDist;
    const uy = pinY / totalDist;
    const targetDist = Math.max(18, targetYds);
    const idealS = clamp(totalDist - targetDist, 0, totalDist - 16);

    const idealX = round1(ux * idealS);
    const idealY = round1(uy * idealS);

    const searchOrigin = (checkFootprint) => {
      if (isSafeTeeSpot(hole, idealX, idealY, checkFootprint)) {
        return { x: idealX, y: idealY };
      }

      // 1. Short forward/backward search (<= 10y) along tee-to-pin ray for local obstacle edges (bunker/shoreline)
      const stepSize = 0.2;
      const shortIters = Math.ceil(10.0 / stepSize);
      for (let i = 1; i <= shortIters; i += 1) {
        const d = i * stepSize;
        const fwdS = idealS + d;
        if (fwdS <= totalDist - 16) {
          const fx = round1(ux * fwdS);
          const fy = round1(uy * fwdS);
          if (isSafeTeeSpot(hole, fx, fy, checkFootprint)) {
            return { x: fx, y: fy };
          }
        }
        const bwdS = idealS - d;
        if (bwdS >= 0) {
          const bx = round1(ux * bwdS);
          const by = round1(uy * bwdS);
          if (isSafeTeeSpot(hole, bx, by, checkFootprint)) {
            return { x: bx, y: by };
          }
        }
      }

      // 2. Gentle lateral nudge at exact official tee yardage before jumping far downrange/back
      for (const latOff of [-4, 4, -6, 6, -8, 8]) {
        const lx = round1(idealX + latOff);
        const ly = round1(idealY);
        if (isSafeTeeSpot(hole, lx, ly, checkFootprint)) {
          return { x: lx, y: ly };
        }
      }

      // 3. Full outward search along tee-to-pin ray for nearest non-water, non-bunker, non-green dry spot
      const maxSteps = Math.ceil(totalDist) + 10;
      const totalIters = Math.ceil(maxSteps / stepSize);
      for (let i = shortIters + 1; i <= totalIters; i += 1) {
        const d = i * stepSize;
        const fwdS = idealS + d;
        if (fwdS <= totalDist - 16) {
          const fx = round1(ux * fwdS);
          const fy = round1(uy * fwdS);
          if (isSafeTeeSpot(hole, fx, fy, checkFootprint)) {
            return { x: fx, y: fy };
          }
        }
        const bwdS = idealS - d;
        if (bwdS >= 0) {
          const bx = round1(ux * bwdS);
          const by = round1(uy * bwdS);
          if (isSafeTeeSpot(hole, bx, by, checkFootprint)) {
            return { x: bx, y: by };
          }
        }
      }

      // 4. Wider lateral fallback around idealY
      for (const latOff of [12, -12, 18, -18]) {
        const lx = round1(idealX + latOff);
        const ly = round1(idealY);
        if (isSafeTeeSpot(hole, lx, ly, checkFootprint)) {
          return { x: lx, y: ly };
        }
      }
      if (hole.dropZone && isSafeTeeSpot(hole, hole.dropZone.x, hole.dropZone.y, checkFootprint)) {
        return { x: hole.dropZone.x, y: hole.dropZone.y };
      }
      return null;
    };

    return searchOrigin(true) || searchOrigin(false) || { x: 0, y: 0 };
  }

  /**
   * Yards the hole plays from a tee box. Normally the card yardage; where that spot would be in a hazard
   * (an island green's short tees) the tee is moved to dry ground, and this is the distance from there.
   */
  function getPlayedYardage(hole, teePresetId = 'back') {
    if (!hole) return 0;
    if (hole.stadiumArena) return getHoleYardage(hole, 'back'); // every player hits from the same bay
    const nominal = getHoleYardage(hole, teePresetId);
    const pinX = hole.green?.cx ?? 0;
    const pinY = hole.green?.cy ?? hole.yds ?? 0;
    if (nominal >= Math.max(20, hole.yds || 100) - 0.1) return nominal;
    const total = Math.max(20, Math.hypot(pinX, pinY) || hole.yds);
    const ideal = clamp(total - Math.max(18, nominal), 0, total - 16) / total;
    const origin = computeTeeOrigin(hole, teePresetId);
    if (Math.hypot(origin.x - pinX * ideal, origin.y - pinY * ideal) <= 5) return nominal;
    return Math.round(Math.hypot(pinX - origin.x, pinY - origin.y));
  }

  function getAllTeeOrigins(hole) {
    if (!hole) return [];
    const isMultiTee = Boolean(hole.teeYardages && typeof hole.teeYardages === 'object');
    const course = isMultiTee ? findCourseForHole(hole) : null;
    const metaMap = (course && course.teeMeta) ? course.teeMeta : {};
    const realIds = isMultiTee ? getHoleRealTeeIds(hole) : [];
    const order = isMultiTee
      ? (realIds.length ? [...realIds, 'kid'] : WINDSOR_TEE_ORDER)
      : LINKS_TEE_ORDER;
    return order.map((id) => {
      const meta = metaMap[id] || TEE_PRESETS[id] || TEE_PRESETS.back;
      const origin = computeTeeOrigin(hole, id);
      const yds = getHoleYardage(hole, id);
      return {
        id,
        label: meta.label || id,
        shortLabel: meta.shortLabel || id,
        color: meta.color || TEE_PRESETS[id]?.color || '#1e293b',
        yds,
        x: origin.x,
        y: origin.y,
      };
    });
  }

  function extractGameShot(shotOrRaw = {}) {
    const s = shotOrRaw && typeof shotOrRaw === 'object' ? shotOrRaw : {};
    const m = s.metrics || {};
    const f = s.flight || {};
    const b = s.ball || {};
    const ocb = s.BallData || {};

    const ballSpeed = toNum(m.ballSpeed ?? b.speed ?? ocb.Speed ?? s.ballSpeed);
    const vlaRaw = toNum(m.vla ?? b.vla ?? ocb.VLA ?? s.vla);
    const vla = vlaRaw ?? 0;
    const vlaForApex = vlaRaw ?? 20;
    const hla = toNum(m.hla ?? b.hla ?? ocb.HLA ?? s.hla) ?? 0;
    const totalSpin = toNum(m.totalSpin ?? m.spin ?? b.spin ?? ocb.TotalSpin ?? s.totalSpin);
    const spinAxis = toNum(m.spinAxis ?? m.spin_axis ?? b.spin_axis ?? b.spinAxis ?? ocb.SpinAxis ?? s.spinAxis) ?? 0;
    const backSpin = toNum(m.backSpin ?? b.back_spin ?? ocb.BackSpin ?? s.backSpin);
    const sideSpin = toNum(m.sideSpin ?? b.side_spin ?? ocb.SideSpin ?? s.sideSpin);

    const carryRaw = toNum(m.effectiveCarry ?? f.carryYds ?? b.carry ?? ocb.CarryDistance ?? s.carryYds);
    const totalRaw = toNum(m.totalYds ?? f.totalYds ?? b.total ?? ocb.TotalDistance ?? s.totalYds);
    const hasExplicitDistance = (carryRaw !== null && carryRaw > 0) || (totalRaw !== null && totalRaw > 0);
    const useExplicitDistance = Boolean(s.useExplicitDistance);
    const hasLaunchVector = ballSpeed !== null && ballSpeed > 5 && vlaRaw !== null && vlaRaw > 0;
    const carryYds = carryRaw !== null ? Math.max(0, carryRaw) : (totalRaw !== null ? Math.max(0, totalRaw * 0.9) : 0);
    const totalYds = totalRaw !== null ? Math.max(0, totalRaw) : carryYds;
    const offlineRaw = toNum(f.offlineYds ?? s.offlineYds);
    const offlineYds = offlineRaw !== null
      ? offlineRaw
      : Math.round(totalYds * Math.sin((hla * Math.PI) / 180) * 10) / 10;
    const isPutt = Boolean(s.isPutt || s.activeClub === 'PT' || s.club === 'PT' || (ballSpeed !== null && ballSpeed < 28 && vla < 5));
    const apexFt = isPutt
      ? 0
      : (toNum(f.apexFt ?? m.apexFt) ?? Math.max(4, Math.round(carryYds * 3 * Math.tan((Math.max(4, Math.min(45, vlaForApex)) * Math.PI) / 180) * 0.35)));

    return {
      id: s.id || `mg_${Date.now()}`,
      club: s.activeClub || s.club || (isPutt ? 'PT' : '7I'),
      ballSpeed: ballSpeed ?? 0,
      vla,
      hla,
      totalSpin,
      spinAxis,
      backSpin,
      sideSpin,
      hasExplicitDistance,
      useExplicitDistance,
      hasLaunchVector,
      carryYds: round1(carryYds),
      totalYds: round1(totalYds),
      offlineYds: round1(offlineYds),
      apexFt: Math.round(apexFt),
      isPutt,
    };
  }

  function estimateSpinRpm(ballSpeedMph, vlaDeg) {
    if (ballSpeedMph >= 145 && vlaDeg <= 16) return 2750;
    return clamp(Math.round(1400 + vlaDeg * 240), 2200, 10500);
  }

  /**
   * Build 3D trajectory points `{ x: downrangeYds, y: heightFt, z: lateralYds, t }`
   * in world hole coordinates so ShotLabPhysics.toThreeVec(pt) maps cleanly to Three.js scene.
   */
  function buildWorldPoints3D(hole, startPos, carryPos, landingPos, apexFt, isPutt, simPoints = null, bouncePoints = null) {
    const startElevFt = getHoleTerrainHeightFt(hole, startPos.x, startPos.y);
    const carryElevFt = getHoleTerrainHeightFt(hole, carryPos.x, carryPos.y);
    const endElevFt = getHoleTerrainHeightFt(hole, landingPos.x, landingPos.y);

    if (Array.isArray(simPoints) && simPoints.length >= 2) {
      const airLast = simPoints[simPoints.length - 1];
      const hasBounce = Array.isArray(bouncePoints) && bouncePoints.length > 0;
      const bounceLast = hasBounce ? bouncePoints[bouncePoints.length - 1] : airLast;

      const simCarryDx = airLast.x || 1;
      const simCarryDz = airLast.z || 0;
      const simCarryLen = Math.max(0.1, Math.hypot(simCarryDx, simCarryDz));
      const simCarryAng = Math.atan2(simCarryDz, simCarryDx);

      const tgtCarryDx = carryPos.y - startPos.y;
      const tgtCarryDz = carryPos.x - startPos.x;
      const tgtCarryLen = Math.hypot(tgtCarryDx, tgtCarryDz);
      const tgtCarryAng = tgtCarryLen > 0.05 ? Math.atan2(tgtCarryDz, tgtCarryDx) : 0;
      const scaleAir = tgtCarryLen > 0.05 ? (tgtCarryLen / simCarryLen) : 1;
      const rotAir = tgtCarryAng - simCarryAng;
      const cosA = Math.cos(rotAir);
      const sinA = Math.sin(rotAir);

      const pts = [];
      const y0Ref = simPoints[0].y || 0;
      const yEndRef = airLast.y || 0;
      const airApexRef = Math.max(1, ...simPoints.map((p) => (p.y || 0) - y0Ref));
      const targetPeakOffset = apexFt > 0 ? apexFt : airApexRef;
      const scaleH = targetPeakOffset / airApexRef;

      for (let i = 0; i < simPoints.length; i += 1) {
        const sp = simPoints[i];
        const rx = (sp.x * cosA - sp.z * sinA) * scaleAir;
        const rz = (sp.x * sinA + sp.z * cosA) * scaleAir;
        const wx = startPos.x + rz;
        const wy = startPos.y + rx;
        const groundFt = getHoleTerrainHeightFt(hole, wx, wy);
        const u = i / Math.max(1, simPoints.length - 1);
        const chordRef = y0Ref + (yEndRef - y0Ref) * u;
        const relAirFt = ((sp.y || 0) - chordRef) * scaleH;
        const baseFt = startElevFt + (carryElevFt - startElevFt) * u;
        const hFt = i === 0 ? startElevFt : (i === simPoints.length - 1 ? carryElevFt : Math.max(groundFt, baseFt + relAirFt));
        pts.push({
          x: Math.round(wy * 100) / 100,
          y: Math.round(hFt * 100) / 100,
          z: Math.round(wx * 100) / 100,
          t: Math.round((sp.t || 0) * 100) / 100,
        });
      }

      const tgtRollDx = landingPos.y - carryPos.y;
      const tgtRollDz = landingPos.x - carryPos.x;
      const tgtRollLen = Math.hypot(tgtRollDx, tgtRollDz);
      if (hasBounce && tgtRollLen > 0.25) {
        const simRollDx = bounceLast.x - airLast.x;
        const simRollDz = bounceLast.z - airLast.z;
        const rawSimRollLen = Math.hypot(simRollDx, simRollDz);
        if (rawSimRollLen >= 0.25) {
          const simRollAng = Math.atan2(simRollDz, simRollDx);
          const tgtRollAng = Math.atan2(tgtRollDz, tgtRollDx);
          const scaleRoll = tgtRollLen / rawSimRollLen;
          const rotRoll = tgtRollAng - simRollAng;
          const cosR = Math.cos(rotRoll);
          const sinR = Math.sin(rotRoll);

          let prevRollPt = pts.length ? pts[pts.length - 1] : null;
          let prevHop = 0;
          for (let i = 0; i < bouncePoints.length; i += 1) {
            const bp = bouncePoints[i];
            const lx = bp.x - airLast.x;
            const lz = bp.z - airLast.z;
            const rx = (lx * cosR - lz * sinR) * scaleRoll;
            const rz = (lx * sinR + lz * cosR) * scaleRoll;
            const wx = carryPos.x + rz;
            const wy = carryPos.y + rx;
            const groundFt = getHoleTerrainHeightFt(hole, wx, wy);
            const hopCap = classifyLandingLie(hole, wx, wy) === 'green' ? 2.6 : 5.0;
            const hopLiftFt = Math.min(hopCap, Math.max(0, bp.hopFt ?? 0));
            const curT = bp.t || ((airLast.t || 2) + (i + 1) * 0.08);
            const curY = groundFt + hopLiftFt;
            if (prevRollPt && (hopLiftFt > 0.25 || prevHop > 0.25)) {
              const midWx = (prevRollPt.z + wx) * 0.5;
              const midWy = (prevRollPt.x + wy) * 0.5;
              const midGround = getHoleTerrainHeightFt(hole, midWx, midWy);
              const midLift = Math.max(prevHop, hopLiftFt) * 0.72;
              pts.push({
                x: Math.round(midWy * 100) / 100,
                y: Math.round((midGround + midLift) * 100) / 100,
                z: Math.round(midWx * 100) / 100,
                t: Math.round((((prevRollPt.t || curT) + curT) * 0.5) * 100) / 100,
              });
            }
            const nextPt = {
              x: Math.round(wy * 100) / 100,
              y: Math.round(curY * 100) / 100,
              z: Math.round(wx * 100) / 100,
              t: Math.round(curT * 100) / 100,
            };
            pts.push(nextPt);
            prevRollPt = nextPt;
            prevHop = hopLiftFt;
          }
        } else {
          const rollSteps = 6;
          const baseT = airLast.t || 2;
          for (let i = 1; i <= rollSteps; i += 1) {
            const u = i / rollSteps;
            const wx = carryPos.x + (landingPos.x - carryPos.x) * u;
            const wy = carryPos.y + (landingPos.y - carryPos.y) * u;
            const groundFt = getHoleTerrainHeightFt(hole, wx, wy);
            pts.push({
              x: Math.round(wy * 100) / 100,
              y: Math.round(groundFt * 100) / 100,
              z: Math.round(wx * 100) / 100,
              t: Math.round((baseT + u * 0.8) * 100) / 100,
            });
          }
        }
      }
      return pts;
    }

    // Synthetic smooth arc + optional rollout when physics points aren't available
    const isGroundRoll = isPutt || (apexFt <= 0 && Math.hypot(carryPos.x - startPos.x, carryPos.y - startPos.y) < 0.25);
    const pts = [];
    const airSteps = isGroundRoll ? 18 : 24;
    const airDur = isGroundRoll ? clamp(Math.hypot(landingPos.x - startPos.x, landingPos.y - startPos.y) * 0.14, 0.6, 3.2) : clamp(Math.sqrt(Math.max(1, apexFt)) * 0.42, 1.0, 6.2);
    const targetAirEnd = isGroundRoll ? landingPos : carryPos;

    for (let i = 0; i <= airSteps; i += 1) {
      const u = i / airSteps;
      const wx = startPos.x + (targetAirEnd.x - startPos.x) * u;
      const wy = startPos.y + (targetAirEnd.y - startPos.y) * u;
      const groundFt = getHoleTerrainHeightFt(hole, wx, wy);
      const baseFt = startElevFt + ((isGroundRoll ? endElevFt : carryElevFt) - startElevFt) * u;
      const arcFt = (!isGroundRoll && apexFt > 0) ? (4 * apexFt * u * (1 - u)) : 0;
      const hFt = i === 0 ? startElevFt : (i === airSteps ? (isGroundRoll ? endElevFt : carryElevFt) : Math.max(groundFt, baseFt + arcFt));
      pts.push({
        x: Math.round(wy * 100) / 100,
        y: Math.round(hFt * 100) / 100,
        z: Math.round(wx * 100) / 100,
        t: Math.round(airDur * u * 100) / 100,
      });
    }

    if (!isGroundRoll && Math.hypot(landingPos.x - carryPos.x, landingPos.y - carryPos.y) > 0.3) {
      const rollSteps = 8;
      const rollDur = 1.1;
      for (let i = 1; i <= rollSteps; i += 1) {
        const u = i / rollSteps;
        const wx = carryPos.x + (landingPos.x - carryPos.x) * u;
        const wy = carryPos.y + (landingPos.y - carryPos.y) * u;
        const groundFt = getHoleTerrainHeightFt(hole, wx, wy);
        const hopFt = i <= 3 ? Math.sin((i / 3) * Math.PI) * 2.2 : 0;
        pts.push({
          x: Math.round(wy * 100) / 100,
          y: Math.round((groundFt + hopFt) * 100) / 100,
          z: Math.round(wx * 100) / 100,
          t: Math.round((airDur + rollDur * u) * 100) / 100,
        });
      }
    }
    return pts;
  }

  function scoreName(strokes, par) {
    const diff = strokes - par;
    if (strokes === 1) return 'Hole-in-One!';
    if (diff <= -2) return 'Eagle';
    if (diff === -1) return 'Birdie';
    if (diff === 0) return 'Par';
    if (diff === 1) return 'Bogey';
    if (diff === 2) return 'Double Bogey';
    return `+${diff}`;
  }

  function normalizePlayers(players, courseId = DEFAULT_COURSE_ID) {
    const src = Array.isArray(players) && players.length ? players : DEFAULT_SCRAMBLE_PLAYERS;
    const clamped = src.slice(0, 4).map((p, idx) => {
      const obj = p && typeof p === 'object' ? p : {};
      const fallbackTee = idx === 1 ? 'kid' : resolveTeePreset(courseId, 'back');
      const teePreset = obj.teePreset
        ? resolveTeePreset(courseId, obj.teePreset)
        : fallbackTee;
      return {
        id: String(obj.id || `p${idx + 1}`),
        name: String(obj.name || `Player ${idx + 1}`).slice(0, 28),
        teePreset,
        color: String(obj.color || PLAYER_PALETTE[idx % PLAYER_PALETTE.length]),
      };
    });
    while (clamped.length < 2) {
      const idx = clamped.length;
      clamped.push({
        id: `p${idx + 1}`,
        name: idx === 1 ? 'Kid' : `Player ${idx + 1}`,
        teePreset: idx === 1 ? 'kid' : resolveTeePreset(courseId, 'back'),
        color: PLAYER_PALETTE[idx % PLAYER_PALETTE.length],
      });
    }
    return clamped;
  }

  function ctpHoleIndices(courseId = DEFAULT_COURSE_ID) {
    const course = getCourse(courseId);
    const holes = course.holes;
    const pool = Array.isArray(course.ctpHoleIds) && course.ctpHoleIds.length
      ? course.ctpHoleIds
      : holes.filter((h) => h.par === 3).map((h) => h.id);
    const indices = [];
    for (const id of pool) {
      const idx = holes.findIndex((h) => h.id === id);
      if (idx >= 0) indices.push(idx);
    }
    return indices.length ? indices : [0];
  }

  function createGolfGameStore(initialCourseId = DEFAULT_COURSE_ID) {
    const startCourse = getCourse(initialCourseId);
    const startHoles = startCourse.holes;
    const startTeePreset = resolveTeePreset(startCourse.id, startCourse.defaultTee || 'back');
    const state = {
      courseId: startCourse.id,
      gameMode: 'solo',
      teePreset: startTeePreset,
      holeIdx: 0,
      strokeNum: 0,
      ballPos: { x: 0, y: 0 },
      remainingYds: startHoles[0].yds,
      remainingFt: startHoles[0].yds * 3,
      lie: 'tee',
      aimOffsetDeg: 0,
      aimTarget: null,
      gimmeFt: 8,
      holeScores: startHoles.map(() => null),
      shotLog: [],
      lastFlight: null,
      // The most recent recorded shot with everything needed to show or replay it. Unlike lastFlight it
      // survives hole changes; a new round clears it.
      lastShot: null,
      shotSeq: 0,
      statusMessage: startCourse.id === DEFAULT_COURSE_ID
        ? 'Tee it up on #1 Sawgrass Island (137y) — hit Launch Pro shot or click Test Swing.'
        : `Tee it up at ${startCourse.name} · #${startHoles[0].num} ${startHoles[0].name} (${startHoles[0].yds}y)`,
      // CTP 10-shot challenge state
      ctpMaxAttempts: 10,
      ctpAttempts: 0,
      ctpBestFt: null,
      ctpAvgFt: null,
      ctpGirCount: 0,
      ctpComplete: false,
      ctpPendingNextHole: null,
      ctpResults: [],
      // Family Scramble state (2-4 players)
      players: normalizePlayers(DEFAULT_SCRAMBLE_PLAYERS, startCourse.id),
      activePlayerIdx: 0,
      scrambleTeamPos: { x: 0, y: 0 },
      scrambleTeamLie: 'tee',
      scrambleCandidates: [],
      // Shot Shapes Challenge state (per-hole pass/fail & best proximity)
      foamMode: false,
      handedness: 'RH',
      shapeResults: {},
      // Pro Gameplay: Ghost Rival, Match Play / Skins, Dynamic Wind & Sunday Pins
      ghostMode: 'off',
      ghostFlight: null,
      match: {
        holesUp: 0,
        holesPlayed: 0,
        statusText: 'AS',
        skinsWon: 0,
        ghostSkins: 0,
        carryover: 0,
        lastGhostHoleScore: null,
        holeResults: {},
      },
      windPreset: 'course',
      pinPreset: 'standard',
      // Floodlit Topgolf-Style Stadium Arena state
      stadium: getStadiumArenaData()?.createInitialStadiumState?.() || {
        score: 0,
        streak: 0,
        multiplier: 1,
        hits: 0,
        shotsTaken: 0,
        bestDriveYds: 0,
        bonusTargetIdx: 3,
        shatteredIds: [],
        racksCleared: 0,
        lastEvent: null,
        playerScores: {},
      },
    };

    const WIND_PRESET_MPH = { calm: 0, breezy: 12, gale: 20 };

    function getEffectiveHole(rawHole) {
      if (!rawHole) return rawHole;
      if (state.windPreset === 'course' && state.pinPreset === 'standard') {
        return rawHole;
      }
      const next = { ...rawHole };
      if (state.windPreset !== 'course' && Object.prototype.hasOwnProperty.call(WIND_PRESET_MPH, state.windPreset)) {
        const wMph = WIND_PRESET_MPH[state.windPreset];
        next.windMph = wMph;
        const dirDesc = wMph === 0 ? 'Dead Calm' : `${wMph} mph ${state.windPreset === 'gale' ? 'Gale' : 'Breeze'}`;
        next.windLabel = dirDesc;
      }
      if (state.pinPreset === 'sunday' && rawHole.green && !rawHole.stadiumArena && !rawHole.shapeChallenge) {
        const g = rawHole.green;
        const seedSignX = ((Number(rawHole.num) || 1) % 2 === 0 ? 1 : -1);
        const seedSignY = ((Number(rawHole.num) || 1) % 3 === 0 ? -1 : 1);
        const shiftX = (g.rx || 12) * 0.44 * seedSignX;
        const shiftY = (g.ry || 12) * 0.40 * seedSignY;
        const candX = round1((g.cx || 0) + shiftX);
        const candY = round1((g.cy || rawHole.yds || 137) + shiftY);
        if (classifyLandingLie(rawHole, candX, candY) === 'green') {
          next.green = {
            ...g,
            cx: candX,
            cy: candY,
            surfaceCx: g.surfaceCx ?? g.cx,
            surfaceCy: g.surfaceCy ?? g.cy,
          };
        }
      }
      return next;
    }

    function buildGhostForHole(hole) {
      if (!hole || hole.stadiumArena) return null;
      const effMode = (state.gameMode === 'match' || state.gameMode === 'skins') && state.ghostMode === 'off'
        ? 'scratch'
        : state.ghostMode;
      if (effMode === 'off') return null;

      const start = computeTeeOrigin(hole, state.teePreset);
      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      const isTour = effMode === 'tour';
      const num = Number(hole.num) || 1;
      const errLat = (isTour ? 1.8 : 4.2) * (num % 2 === 0 ? 1 : -1);
      const errDepth = isTour ? -1.2 : 2.8;
      const distToPin = Math.hypot(pinX - start.x, pinY - start.y);
      const targetPos = distToPin > 255
        ? {
            x: round1((hole.fairways?.[0]?.cx ?? start.x) + errLat),
            y: round1(start.y + Math.min(255, distToPin * 0.62)),
          }
        : {
            x: round1(pinX + errLat),
            y: round1(pinY + errDepth),
          };
      const apexFt = distToPin > 220 ? 94 : distToPin > 140 ? 82 : 68;
      const points3d = buildWorldPoints3D(hole, start, targetPos, targetPos, apexFt, false, null, null);
      // Deterministic realistic par/birdie score for Ghost Rival
      let ghostScore = hole.par || 4;
      if (isTour) {
        ghostScore = (num % 5 <= 1) ? Math.max(2, (hole.par || 4) - 1) : (hole.par || 4);
      } else {
        ghostScore = (num % 5 === 0) ? Math.max(2, (hole.par || 4) - 1) : (num % 7 === 0 ? (hole.par || 4) + 1 : (hole.par || 4));
      }
      return {
        mode: effMode,
        label: isTour ? 'Tour Pro Ghost' : 'Scratch Ghost',
        holeIdx: state.holeIdx,
        from: start,
        to: targetPos,
        apexFt,
        points3d,
        ghostScore,
      };
    }

    function updateMatchScore(hole, playerStrokes) {
      if (state.gameMode !== 'match' && state.gameMode !== 'skins') return null;
      const ghostScore = state.ghostFlight?.ghostScore || (hole.par || 4);
      const results = state.match.holeResults && typeof state.match.holeResults === 'object'
        ? state.match.holeResults
        : {};
      results[state.holeIdx] = { playerStrokes, ghostScore };
      state.match.holeResults = results;

      let holesPlayed = 0;
      let holesUp = 0;
      let skinsWon = 0;
      let ghostSkins = 0;
      let carryover = 0;
      const keys = Object.keys(results).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
      for (const k of keys) {
        const res = results[k];
        if (!res) continue;
        holesPlayed += 1;
        if (res.playerStrokes < res.ghostScore) {
          holesUp += 1;
          skinsWon += 1 + carryover;
          carryover = 0;
        } else if (res.playerStrokes > res.ghostScore) {
          holesUp -= 1;
          ghostSkins += 1 + carryover;
          carryover = 0;
        } else {
          carryover += 1;
        }
      }

      state.match.holesPlayed = holesPlayed;
      state.match.holesUp = holesUp;
      state.match.skinsWon = skinsWon;
      state.match.ghostSkins = ghostSkins;
      state.match.carryover = carryover;
      state.match.lastGhostHoleScore = ghostScore;
      state.match.statusText = holesUp === 0 ? 'ALL SQUARE' : (holesUp > 0 ? `${holesUp} UP` : `${Math.abs(holesUp)} DN`);
      return { ghostScore, ...state.match };
    }

    function activeCourse() {
      return getCourse(state.courseId);
    }

    function activeHoles() {
      return activeCourse().holes;
    }

    function currentHole() {
      const holes = activeHoles();
      return getEffectiveHole(holes[state.holeIdx] || holes[0]);
    }

    function activeTeeForCurrentTurn() {
      if (state.gameMode === 'scramble' && state.lie === 'tee') {
        const p = state.players[state.activePlayerIdx] || state.players[0];
        return p ? p.teePreset : state.teePreset;
      }
      return state.teePreset;
    }

    function loadHole(idx, preserveLastFlight = false) {
      const holes = activeHoles();
      const safeIdx = ((Number(idx) || 0) % holes.length + holes.length) % holes.length;
      const hole = getEffectiveHole(holes[safeIdx]);
      state.holeIdx = safeIdx;
      state.strokeNum = 0;
      state.activePlayerIdx = 0;
      state.scrambleCandidates = [];
      state.scrambleTeamLie = 'tee';
      state.lie = 'tee';
      state.ctpPendingNextHole = null;

      const startOrigin = computeTeeOrigin(hole, activeTeeForCurrentTurn());
      state.ballPos = { x: startOrigin.x, y: startOrigin.y };
      state.scrambleTeamPos = { x: startOrigin.x, y: startOrigin.y };

      const dist = Math.hypot(hole.green.cx - startOrigin.x, hole.green.cy - startOrigin.y);
      state.remainingYds = Math.round(dist);
      state.remainingFt = Math.round(dist * 3 * 10) / 10;
      state.aimOffsetDeg = 0;
      state.aimTarget = null;
      state.ghostFlight = buildGhostForHole(hole);
      if (!preserveLastFlight) state.lastFlight = null;
      state.statusMessage = `Hole ${hole.num}: ${hole.name} (Par ${hole.par}, ${state.remainingYds}y) — ${hole.windLabel}`;
    }

    function resetRound() {
      const holes = activeHoles();
      state.holeScores = holes.map(() => null);
      state.shotLog = [];
      state.lastShot = null;
      state.ctpAttempts = 0;
      state.ctpBestFt = null;
      state.ctpAvgFt = null;
      state.ctpGirCount = 0;
      state.ctpComplete = false;
      state.ctpPendingNextHole = null;
      state.ctpResults = [];
      state.activePlayerIdx = 0;
      state.scrambleCandidates = [];
      state.scrambleTeamLie = 'tee';
      state.match = {
        holesUp: 0,
        holesPlayed: 0,
        statusText: 'AS',
        skinsWon: 0,
        ghostSkins: 0,
        carryover: 0,
        lastGhostHoleScore: null,
        holeResults: {},
      };
      const stMod = getStadiumArenaData();
      if (stMod) state.stadium = stMod.createInitialStadiumState();
      if (state.gameMode === 'ctp') {
        const ctpIds = ctpHoleIndices(state.courseId);
        loadHole(ctpIds[0]);
        state.statusMessage = `CTP Challenge (1/10): #${currentHole().num} ${currentHole().name} (${state.remainingYds}y)`;
      } else {
        loadHole(0);
      }
    }

    function setCourse(courseId) {
      if (!courseId || !Object.prototype.hasOwnProperty.call(COURSES, courseId)) {
        return state.courseId;
      }
      state.courseId = courseId;
      state.teePreset = resolveTeePreset(courseId, state.teePreset);
      state.players = normalizePlayers(state.players, courseId);
      resetRound();
      return state.courseId;
    }

    function getAimBaseBearing(hole, ball, lie) {
      const pinX = hole?.green?.cx ?? 0;
      const pinY = hole?.green?.cy ?? hole?.yds ?? 137;
      if (hole && hole.shapeChallenge && lie === 'tee') return 0;
      return Math.atan2(pinX - ball.x, pinY - ball.y);
    }

    function setAim(deg) {
      const n = Number(deg) || 0;
      state.aimOffsetDeg = Math.max(-35, Math.min(35, Math.round(n * 10) / 10));
      state.aimTarget = null;
      return state.aimOffsetDeg;
    }

    function setAimTarget(wx, wy) {
      const hole = currentHole();
      const ball = state.ballPos || { x: 0, y: 0 };
      const rawTx = Number(wx);
      const rawTy = Number(wy);
      if (!hole || !Number.isFinite(rawTx) || !Number.isFinite(rawTy)) return null;

      const baseBearing = getAimBaseBearing(hole, ball, state.lie);
      const ux = Math.sin(baseBearing);
      const uy = Math.cos(baseBearing);
      const rx = uy;
      const ry = -ux;

      const rawDx = rawTx - ball.x;
      const rawDy = rawTy - ball.y;
      const rawDist = Math.hypot(rawDx, rawDy);
      if (rawDist < 0.2) return null;

      const tgtBearing = Math.atan2(rawDx, rawDy);
      const rawDeg = Math.atan2(Math.sin(tgtBearing - baseBearing), Math.cos(tgtBearing - baseBearing)) * RAD_TO_DEG;
      // Reject clicks behind the player/tee so target reticle never flips backward
      if (Math.abs(rawDeg) > 85) return null;

      const aimDeg = Math.max(-35, Math.min(35, Math.round(rawDeg * 10) / 10));
      let tx = rawTx;
      let ty = rawTy;
      if (Math.abs(rawDeg) > 35) {
        const clampedBearing = baseBearing + aimDeg * DEG_TO_RAD;
        tx = ball.x + Math.sin(clampedBearing) * rawDist;
        ty = ball.y + Math.cos(clampedBearing) * rawDist;
      }

      const dx = tx - ball.x;
      const dy = ty - ball.y;
      const carryYds = Math.max(0.5, round1(Math.hypot(dx, dy)));
      const forwardYds = round1(dx * ux + dy * uy);
      const lateralYds = round1(dx * rx + dy * ry);

      const ballElev = getHoleTerrainHeightFt(hole, ball.x, ball.y);
      const tgtElev = getHoleTerrainHeightFt(hole, tx, ty);
      const elevDeltaFt = Math.round(tgtElev - ballElev);
      const playsLikeYds = Math.max(1, Math.round(carryYds + elevDeltaFt / 3));
      const lie = classifyLandingLie(hole, tx, ty);

      state.aimOffsetDeg = aimDeg;
      state.aimTarget = {
        x: round1(tx),
        y: round1(ty),
        carryYds: state.lie === 'green' ? carryYds : Math.max(1, Math.round(carryYds)),
        forwardYds,
        lateralYds,
        elevDeltaFt,
        playsLikeYds,
        aimDeg,
        lie,
      };
      return state.aimTarget;
    }

    function setAimLateralYards(latYds, distOverride = null) {
      const lat = Number(latYds) || 0;
      if (lat === 0 && (distOverride === null || distOverride === undefined)) {
        state.aimOffsetDeg = 0;
        state.aimTarget = null;
        return null;
      }
      const hole = currentHole();
      const ball = state.ballPos || { x: 0, y: 0 };
      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      const distToPin = Math.hypot(pinX - ball.x, pinY - ball.y);
      const baseBearing = getAimBaseBearing(hole, ball, state.lie);
      const ux = Math.sin(baseBearing);
      const uy = Math.cos(baseBearing);
      const rx = uy;
      const ry = -ux;

      const defaultDist = distToPin > 260 ? 225 : Math.max(0.5, distToPin);
      const prevFwd = state.aimTarget?.forwardYds ?? state.aimTarget?.carryYds;
      const refDist = (distOverride !== null && distOverride !== undefined)
        ? Math.max(0.5, Number(distOverride) || defaultDist)
        : (prevFwd || defaultDist);
      return setAimTarget(ball.x + ux * refDist + rx * lat, ball.y + uy * refDist + ry * lat);
    }

    function nudgeAimTarget(dLatYds = 0, dDistYds = 0) {
      const hole = currentHole();
      const ball = state.ballPos || { x: 0, y: 0 };
      const pinX = hole.green?.cx ?? 0;
      const pinY = hole.green?.cy ?? hole.yds ?? 137;
      const distToPin = Math.hypot(pinX - ball.x, pinY - ball.y);
      const baseBearing = getAimBaseBearing(hole, ball, state.lie);
      const ux = Math.sin(baseBearing);
      const uy = Math.cos(baseBearing);
      const rx = uy;
      const ry = -ux;

      const curLat = state.aimTarget ? Number(state.aimTarget.lateralYds) : 0;
      const curDist = state.aimTarget
        ? Number(state.aimTarget.forwardYds ?? state.aimTarget.carryYds)
        : (distToPin > 260 ? 225 : Math.max(0.5, distToPin));
      const nextLat = round1(clamp(curLat + (Number(dLatYds) || 0), -90, 90));
      const minD = state.lie === 'green' ? 0.5 : 8;
      const maxD = state.lie === 'green' ? Math.max(20, distToPin + 15) : Math.max(40, (hole.yds || 400) + 45);
      const rawNextDist = clamp(curDist + (Number(dDistYds) || 0), minD, maxD);
      const nextDist = state.lie === 'green' ? round1(rawNextDist) : Math.round(rawNextDist);
      return setAimTarget(ball.x + ux * nextDist + rx * nextLat, ball.y + uy * nextDist + ry * nextLat);
    }

    function setGimmeFt(ft) {
      const n = toNum(ft);
      if (n === null) return state.gimmeFt;
      state.gimmeFt = Math.max(0, Math.min(20, Math.round(n)));
      return state.gimmeFt;
    }

    function setTeePreset(presetId) {
      const validId = resolveTeePreset(state.courseId, presetId);
      state.teePreset = validId;
      if (state.gameMode !== 'scramble' && state.strokeNum === 0 && state.lie === 'tee') {
        const hole = currentHole();
        const origin = computeTeeOrigin(hole, validId);
        state.ballPos = { x: origin.x, y: origin.y };
        state.aimOffsetDeg = 0;
        state.aimTarget = null;
        const dist = Math.hypot(hole.green.cx - origin.x, hole.green.cy - origin.y);
        state.remainingYds = Math.round(dist);
        state.remainingFt = round1(dist * 3);
        const presetInfo = getTeePresets(state.courseId).find((t) => t.id === validId) || TEE_PRESETS[validId] || TEE_PRESETS.back;
        state.ghostFlight = buildGhostForHole(hole);
        state.statusMessage = `Tee set to ${presetInfo.label} · ${state.remainingYds}y to #${hole.num} pin`;
      }
      return state.teePreset;
    }

    function setPlayers(players) {
      const nextPlayers = normalizePlayers(players, state.courseId);
      const playerById = new Map(nextPlayers.map((p, idx) => [p.id, { p, idx }]));
      const surviving = [];
      const seenIds = new Set();
      for (const cand of state.scrambleCandidates) {
        const match = playerById.get(cand.playerId);
        if (!match || seenIds.has(cand.playerId)) continue;
        seenIds.add(cand.playerId);
        surviving.push({
          ...cand,
          playerIndex: match.idx,
          playerName: match.p.name,
          color: match.p.color,
        });
      }
      state.players = nextPlayers;
      state.scrambleCandidates = surviving;

      const nextUnhitIdx = nextPlayers.findIndex((p) => !seenIds.has(p.id));
      state.activePlayerIdx = nextUnhitIdx >= 0 ? nextUnhitIdx : Math.max(0, Math.min(state.activePlayerIdx, nextPlayers.length - 1));

      if (state.gameMode === 'scramble' && state.scrambleTeamLie === 'tee') {
        const hole = currentHole();
        const curPlayer = state.players[state.activePlayerIdx] || state.players[0];
        const origin = computeTeeOrigin(hole, curPlayer.teePreset);
        if (state.ballPos.x !== origin.x || state.ballPos.y !== origin.y) {
          state.aimOffsetDeg = 0;
          state.aimTarget = null;
        }
        state.ballPos = { x: origin.x, y: origin.y };
        if (surviving.length === 0) {
          state.scrambleTeamPos = { x: origin.x, y: origin.y };
        }
        const dist = Math.hypot(hole.green.cx - origin.x, hole.green.cy - origin.y);
        state.remainingYds = Math.round(dist);
        state.remainingFt = round1(dist * 3);
        if (state.strokeNum === 0 && surviving.length === 0) {
          state.statusMessage = `Hole ${hole.num}: ${hole.name} (Par ${hole.par}, ${state.remainingYds}y) — ${hole.windLabel}`;
        }
      }
      return state.players.map((p) => ({ ...p }));
    }

    function advanceCtpHole() {
      if (state.gameMode !== 'ctp' || state.ctpPendingNextHole === null || state.ctpPendingNextHole === undefined) {
        return false;
      }
      const nextIdx = state.ctpPendingNextHole;
      state.ctpPendingNextHole = null;
      loadHole(nextIdx, false);
      state.statusMessage = `CTP (${state.ctpAttempts + 1}/${state.ctpMaxAttempts}): #${currentHole().num} ${currentHole().name} (${state.remainingYds}y)`;
      return true;
    }

    /* Each game keeps its own round: changing game puts one away and brings the other back as it was left.
       Choosing the game already on screen starts it again. */
    const parked = new Map();
    let lastCourseMode = 'solo';
    const hasPlay = (s) => s.strokeNum > 0 || s.shotLog.length > 0 || s.ctpAttempts > 0
      || s.holeScores.some((v) => v !== null && v !== undefined);
    const roundOf = (mode) => (mode === state.gameMode ? state : parked.get(mode)?.copy) || null;
    const roundInProgress = (mode) => Boolean(roundOf(mode) && hasPlay(roundOf(mode)));

    /** The game (and course) the course activity would show: a scramble does not replace it. */
    function courseRound() {
      let mode = state.gameMode === 'scramble' ? lastCourseMode : state.gameMode;
      // Closest-to-Pin with nothing hit is not a round to come back to: the course is a round of golf.
      if (mode === 'ctp' && state.gameMode === 'scramble' && !roundInProgress(mode)) mode = 'solo';
      return { gameMode: mode, courseId: roundOf(mode)?.courseId || state.courseId };
    }

    function setGameMode(mode) {
      if (!GAME_MODES[mode]) return state.gameMode;
      const from = state.gameMode;
      let kept = null;
      if (mode !== from) {
        if (from !== 'scramble') lastCourseMode = from;
        if (hasPlay(state)) parked.set(from, { copy: snapshot(), undo: [...undoStack], redo: [...redoStack] });
        else parked.delete(from);
        kept = parked.get(mode) || null;
        parked.delete(mode);
      }
      forgetHistory();
      if (kept) {
        restore(kept.copy);
        undoStack.push(...kept.undo);
        redoStack.push(...kept.redo);
        return state.gameMode;
      }
      state.gameMode = mode;
      if ((mode === 'match' || mode === 'skins') && state.ghostMode === 'off') {
        state.ghostMode = 'scratch';
      }
      resetRound();
      return state.gameMode;
    }

    function setGhostMode(mode) {
      const m = String(mode || 'off').toLowerCase();
      if (m !== 'off' && m !== 'scratch' && m !== 'tour') return state.ghostMode;
      state.ghostMode = (m === 'off' && (state.gameMode === 'match' || state.gameMode === 'skins'))
        ? 'scratch'
        : m;
      state.ghostFlight = buildGhostForHole(currentHole());
      return state.ghostMode;
    }

    function setConditions(opts = {}) {
      if (opts.windPreset && ['course', 'calm', 'breezy', 'gale'].includes(opts.windPreset)) {
        state.windPreset = opts.windPreset;
      }
      const prevPinPreset = state.pinPreset;
      if (opts.pinPreset && ['standard', 'sunday'].includes(opts.pinPreset)) {
        state.pinPreset = opts.pinPreset;
      }
      if (state.pinPreset !== prevPinPreset) {
        state.aimOffsetDeg = 0;
        state.aimTarget = null;
      }
      const hole = currentHole();
      const dist = Math.hypot(hole.green.cx - state.ballPos.x, hole.green.cy - state.ballPos.y);
      state.remainingYds = Math.round(dist);
      state.remainingFt = round1(dist * 3);
      state.ghostFlight = buildGhostForHole(hole);
      return { windPreset: state.windPreset, pinPreset: state.pinPreset, hole };
    }

    function resetStadiumRack() {
      const stMod = getStadiumArenaData();
      if (stMod) {
        state.stadium = stMod.createInitialStadiumState();
      }
      state.lastFlight = null;
      state.statusMessage = `${currentHole().name}: Fresh Rack Ready — Swing Away!`;
      return state.stadium;
    }

    function useDropZone() {
      if (state.gameMode === 'ctp' && state.ctpPendingNextHole !== null) advanceCtpHole();
      const hole = currentHole();
      const dz = (hole.dropZone && classifyLandingLie(hole, hole.dropZone.x, hole.dropZone.y) !== 'water')
        ? hole.dropZone
        : computeTeeOrigin(hole, state.teePreset);
      const lie = classifyLandingLie(hole, dz.x, dz.y);
      const safeLie = lie === 'water' ? 'rough' : lie;
      state.ballPos = { x: dz.x, y: dz.y };
      state.lie = safeLie;
      state.aimOffsetDeg = 0;
      state.aimTarget = null;
      const dist = Math.hypot(hole.green.cx - dz.x, hole.green.cy - dz.y);
      state.remainingYds = Math.round(dist);
      state.remainingFt = round1(dist * 3);
      if (state.lastFlight && state.lastFlight.outcome === 'water') {
        state.lastFlight = { ...state.lastFlight, dropZoneUsed: true };
      }
      if (state.gameMode === 'scramble') {
        state.scrambleTeamPos = { x: dz.x, y: dz.y };
        state.scrambleTeamLie = safeLie;
        state.scrambleCandidates = [];
        state.activePlayerIdx = 0;
      }
      state.statusMessage = `Moved to Drop Zone (${state.remainingYds}y left, ${safeLie})`;
      return {
        ok: true,
        pos: { ...state.ballPos },
        lie: state.lie,
        remainingYds: state.remainingYds,
        remainingFt: state.remainingFt,
      };
    }

    function getScorecardSummary() {
      const course = activeCourse();
      const holes = course.holes;
      const scores = holes.map((h, i) => ({
        holeNum: h.num,
        id: h.id,
        name: h.name,
        par: h.par,
        yds: getHoleYardage(h, state.teePreset),
        strokes: state.holeScores[i],
        toPar: typeof state.holeScores[i] === 'number' ? state.holeScores[i] - h.par : null,
      }));
      const completed = scores.filter((s) => typeof s.strokes === 'number');
      const totalStrokes = completed.reduce((acc, s) => acc + s.strokes, 0);
      const completedPar = completed.reduce((acc, s) => acc + s.par, 0);
      const coursePar = holes.reduce((acc, h) => acc + h.par, 0);

      return {
        courseId: course.id,
        courseName: course.name,
        courseLocation: course.location,
        mode: state.gameMode,
        teePreset: state.teePreset,
        holesPlayed: completed.length,
        totalHoles: holes.length,
        totalStrokes,
        completedPar,
        coursePar,
        toPar: totalStrokes - completedPar,
        scores,
        ctp: {
          attempts: state.ctpAttempts,
          maxAttempts: state.ctpMaxAttempts,
          bestFt: state.ctpBestFt,
          avgFt: state.ctpAvgFt,
          girCount: state.ctpGirCount,
          complete: state.ctpComplete,
          results: state.ctpResults.map((r) => ({ ...r })),
        },
        scramble: {
          players: state.players.map((p) => ({ ...p })),
          activePlayerIdx: state.activePlayerIdx,
          activePlayer: state.players[state.activePlayerIdx] ? { ...state.players[state.activePlayerIdx] } : null,
          candidates: state.scrambleCandidates.map((c) => ({
            playerId: c.playerId,
            playerName: c.playerName,
            proxFt: c.proxFt,
            lie: c.lie,
          })),
        },
      };
    }

    /**
     * Evaluate a shot's trajectory & landing relative to (startPos, startLie) without mutating hole score yet.
     */
    function evaluateShotTrajectory(hole, parsed, startPos, startLie) {
      const pinX = hole.green.cx;
      const pinY = hole.green.cy;
      const dxPin = pinX - startPos.x;
      const dyPin = pinY - startPos.y;
      const distToPin = Math.max(0.5, Math.hypot(dxPin, dyPin));
      // On Shot Shapes tee shots, 0° aligns straight down the tee corridor (+Y) so draw/fade HLA matches real aiming
      const baseBearing = getAimBaseBearing(hole, startPos, startLie);
      const aimRad = baseBearing + (state.aimOffsetDeg * DEG_TO_RAD);

      const Physics = getPhysics();
      let travelYds = parsed.totalYds;
      let carryYdsBase = parsed.carryYds;
      let offlineShiftYds = parsed.offlineYds;
      let carryOfflineBaseYds = parsed.offlineYds;
      let apexFt = parsed.apexFt;
      let simFlightPoints = null;
      let simBouncePoints = null;
      let usedFullPhysics = false;

      if (startLie === 'green' && parsed.isPutt) {
        const puttFt = parsed.ballSpeed > 0 ? (0.29 * parsed.ballSpeed * parsed.ballSpeed) : (parsed.totalYds * 3);
        travelYds = round1(puttFt / 3);
        carryYdsBase = travelYds;
        offlineShiftYds = round1(travelYds * Math.sin(parsed.hla * DEG_TO_RAD));
        carryOfflineBaseYds = offlineShiftYds;
        apexFt = 0;
      } else if (!parsed.useExplicitDistance && parsed.ballSpeed > 0 && (parsed.vla <= 0 || parsed.isPutt) && startLie !== 'green') {
        const baseRollYds = Math.min(130, 0.042 * parsed.ballSpeed * parsed.ballSpeed + 0.15 * parsed.ballSpeed);
        const turfScale = startLie === 'bunker' ? 0.20 : startLie === 'rough' ? 0.48 : 1.0;
        travelYds = Math.max(0.5, round1(baseRollYds * turfScale));
        carryYdsBase = 0;
        offlineShiftYds = round1(travelYds * Math.sin(parsed.hla * DEG_TO_RAD));
        carryOfflineBaseYds = 0;
        apexFt = 0;
      } else if (Physics && !parsed.isPutt && parsed.ballSpeed > 5 && parsed.vla > 0) {
        const runFullRk4 = !parsed.useExplicitDistance && parsed.hasLaunchVector;
        const holeWindDirDeg = toNum(hole.windDirDeg) ?? Math.round(Math.atan2(hole.windVecX || 0, hole.windVecY || 0) * RAD_TO_DEG);
        const relWindDirDeg = holeWindDirDeg - (aimRad * RAD_TO_DEG);
        const sinAim = Math.sin(aimRad);
        const cosAim = Math.cos(aimRad);
        const startElevM = getHoleTerrainHeightFt(hole, startPos.x, startPos.y) * FT_TO_M;
        const terrainHeightFn = (xM, zM) => {
          const wx = startPos.x + sinAim * (xM * M_TO_YD) + cosAim * (zM * M_TO_YD);
          const wy = startPos.y + cosAim * (xM * M_TO_YD) - sinAim * (zM * M_TO_YD);
          return getHoleTerrainHeightFt(hole, wx, wy) * FT_TO_M;
        };

        const spinRpm = (parsed.totalSpin !== null && parsed.totalSpin > 0)
          ? parsed.totalSpin
          : estimateSpinRpm(parsed.ballSpeed, parsed.vla);
        const simFlight = Physics.simulateBallFlight({
          ballSpeedMph: parsed.ballSpeed,
          vlaDeg: parsed.vla,
          hlaDeg: parsed.hla,
          totalSpinRpm: spinRpm,
          spinAxisDeg: parsed.spinAxis || 0,
          backSpinRpm: parsed.backSpin,
          sideSpinRpm: parsed.sideSpin,
          altitudeFt: toNum(hole.altitudeFt) ?? 0,
          airTempF: courseAirTempF(Physics),
          ground: _rollGround,
          windMph: runFullRk4 ? (hole.windMph || 0) : 0,
          windDirDeg: relWindDirDeg,
          terrainHeightFn,
          startElevationM: startElevM,
          unroundedPoints: true,
          includePoints: true,
        });

        if (simFlight && simFlight.points && simFlight.points.length >= 2) {
          simFlightPoints = simFlight.points;
          if (runFullRk4 && simFlight.carryYds > 0) {
            usedFullPhysics = true;
            const simDownrangeYds = (simFlight.landingState && Number.isFinite(simFlight.landingState.xM))
              ? (simFlight.landingState.xM * M_TO_YD)
              : simFlight.carryYds;
            const simOfflineYds = (simFlight.landingState && Number.isFinite(simFlight.landingState.zM))
              ? (simFlight.landingState.zM * M_TO_YD)
              : simFlight.offlineYds;
            const landWorldX = startPos.x + sinAim * simDownrangeYds + cosAim * simOfflineYds;
            const landWorldY = startPos.y + cosAim * simDownrangeYds - sinAim * simOfflineYds;
            const carrySurf = classifyLandingLie(hole, landWorldX, landWorldY);
            const worldSlope = getHoleTerrainSlope(hole, landWorldX, landWorldY);
            const shotSlopeX = worldSlope.slopeX * cosAim + worldSlope.slopeZ * sinAim;
            const shotSlopeZ = worldSlope.slopeZ * cosAim - worldSlope.slopeX * sinAim;

            const bounce = Physics.simulateBounceAndRollout(simFlight.landingState, {
              surface: carrySurf,
              stimp: hole.stimp || 10,
              ground: _rollGround,
              slopeX: shotSlopeX,
              slopeZ: shotSlopeZ,
            });
            simBouncePoints = bounce.bouncePoints;
            carryYdsBase = simDownrangeYds;
            carryOfflineBaseYds = simOfflineYds;
            travelYds = round1(Math.max(0.5, simDownrangeYds + bounce.endOffsetX));
            offlineShiftYds = round1(simOfflineYds + bounce.endOffsetZ);
            apexFt = Math.round(simFlight.apexFt);
          } else {
            const bSurf = classifyLandingLie(hole, startPos.x + sinAim * parsed.carryYds, startPos.y + cosAim * parsed.carryYds);
            const bRes = Physics.simulateBounceAndRollout(simFlight.landingState, {
              surface: bSurf === 'water' ? 'fairway' : bSurf,
              stimp: hole.stimp || 10,
              ground: _rollGround,
            });
            simBouncePoints = bRes.bouncePoints;
          }
        }
      }

      if (travelYds <= 0) {
        return { valid: false, reason: 'no_distance' };
      }

      const lieMult = startLie === 'bunker' ? 0.84 : startLie === 'rough' ? 0.92 : 1.0;
      let forwardYds = travelYds * lieMult;
      const carryForwardYds = carryYdsBase * lieMult;
      const scaledOfflineYds = offlineShiftYds * lieMult;

      // Preserve calibrated wind drift when explicit distance was given; full RK4 already includes wind
      const windFactor = (startLie === 'green' || usedFullPhysics)
        ? 0
        : (Math.min(280, carryForwardYds || forwardYds) / 150) * 0.22;
      const windX = (hole.windVecX || 0) * (hole.windMph || 0) * windFactor;
      const windY = (hole.windVecY || 0) * (hole.windMph || 0) * windFactor;

      const fwdX = Math.sin(aimRad) * forwardYds;
      const fwdY = Math.cos(aimRad) * forwardYds;
      const rightX = Math.cos(aimRad) * scaledOfflineYds;
      const rightY = -Math.sin(aimRad) * scaledOfflineYds;

      let endX = round1(startPos.x + fwdX + rightX + windX);
      let endY = round1(startPos.y + fwdY + rightY + windY);

      let carryX;
      let carryY;
      let recordedCarryYds;
      if (usedFullPhysics) {
        const carryOfflineYds = carryOfflineBaseYds * lieMult;
        const cFwdX = Math.sin(aimRad) * carryForwardYds;
        const cFwdY = Math.cos(aimRad) * carryForwardYds;
        const cRightX = Math.cos(aimRad) * carryOfflineYds;
        const cRightY = -Math.sin(aimRad) * carryOfflineYds;
        carryX = round1(startPos.x + cFwdX + cRightX);
        carryY = round1(startPos.y + cFwdY + cRightY);
        recordedCarryYds = round1(Math.hypot(carryForwardYds, carryOfflineYds));
      } else if (carryForwardYds <= 0) {
        carryX = round1(startPos.x);
        carryY = round1(startPos.y);
        recordedCarryYds = parsed.isPutt ? round1(forwardYds) : 0;
      } else {
        const carryRatio = forwardYds > 0 ? Math.max(0, Math.min(2.0, carryForwardYds / forwardYds)) : 1;
        carryX = round1(startPos.x + (fwdX + rightX + windX) * carryRatio);
        carryY = round1(startPos.y + (fwdY + rightY + windY) * carryRatio);
        recordedCarryYds = parsed.isPutt ? round1(forwardYds) : round1(carryForwardYds);
      }
      const carryLie = (startLie === 'green' && parsed.isPutt) ? null : classifyLandingLie(hole, carryX, carryY);
      let finalLie = classifyLandingLie(hole, endX, endY);
      const isWaterCarry = carryLie === 'water';

      // Heavier turf rollout drag (* 0.58) when ball lands in dense native grass / riparian creek brush
      let nativeZone = null;
      if (!isWaterCarry && !parsed.isPutt && finalLie === 'rough') {
        const nzHit = inNativeZone(hole, carryX, carryY) || inNativeZone(hole, endX, endY);
        if (nzHit) {
          if (forwardYds > carryForwardYds + 0.5) {
            const rollDelta = (forwardYds - carryForwardYds) * 0.58;
            forwardYds = carryForwardYds + rollDelta;
            const dFwdX = Math.sin(aimRad) * forwardYds;
            const dFwdY = Math.cos(aimRad) * forwardYds;
            endX = round1(startPos.x + dFwdX + rightX + windX);
            endY = round1(startPos.y + dFwdY + rightY + windY);
            finalLie = classifyLandingLie(hole, endX, endY);
          }
          nativeZone = inNativeZone(hole, endX, endY) || nzHit;
        }
      }

      const landLie = (isWaterCarry || finalLie === 'water') ? 'water' : finalLie;
      const splashPos = isWaterCarry ? { x: carryX, y: carryY } : { x: endX, y: endY };
      const landingPos = landLie === 'water' ? splashPos : { x: endX, y: endY };

      const rawProxYds = Math.hypot(landingPos.x - pinX, landingPos.y - pinY);
      const proxFt = round1(rawProxYds * 3);
      let carryPos = isWaterCarry ? splashPos : { x: carryX, y: carryY };
      let points3d = buildWorldPoints3D(
        hole,
        startPos,
        carryPos,
        landingPos,
        parsed.isPutt ? 0 : apexFt,
        parsed.isPutt,
        isWaterCarry ? null : simFlightPoints,
        isWaterCarry ? null : simBouncePoints
      );

      let collision = null;
      if (!parsed.isPutt && !hole.stadiumArena && Array.isArray(points3d) && points3d.length >= 4 && !isWaterCarry) {
        const totalAirDist = Math.hypot(carryPos.x - startPos.x, carryPos.y - startPos.y);
        if (totalAirDist >= 12) {
          const carryCutoff = Math.max(2, Math.floor(points3d.length * 0.85));
          const trees = Array.isArray(hole.trees) ? hole.trees : [];
          const landmarks = Array.isArray(hole.landmarks) ? hole.landmarks : [];

          let hitInfo = null;
          for (let i = 1; i < carryCutoff && !hitInfo; i += 1) {
            const p0 = points3d[i - 1];
            const p = points3d[i];
            const wx = Number(p.z) || 0;
            const wy = Number(p.x) || 0;
            const pFt = Number(p.y) || 0;
            if (Math.hypot(wx - startPos.x, wy - startPos.y) < 7.5) continue;

            // Check custom obstacle landmarks first with segment-crossing interpolation
            for (const lm of landmarks) {
              if (!lm) continue;
              if (lm.type === 'canopy_arch') {
                const depth = Number(lm.depth) || 16;
                const gapW = Number(lm.gapW) || 12;
                const clr = Number(lm.clearanceFt) || 20;
                const gFt = getHoleTerrainHeightFt(hole, wx, wy);
                if (Math.abs(wy - (lm.y || 28)) <= depth * 0.45 && Math.abs(wx - (lm.x || 0)) <= gapW * 0.6 && pFt > gFt + clr && pFt <= gFt + clr + 16) {
                  hitInfo = { i, kind: 'canopy', label: 'Clipped Canopy Branch', cx: lm.x || 0, cy: lm.y || 28, wx, wy, pFt };
                  break;
                }
              } else if (lm.type === 'tree_gate') {
                const gy = Number(lm.y) || 60;
                const y0 = Number(p0.x) || 0;
                const dy = wy - y0;
                if (Math.abs(dy) > 1e-4) {
                  const crossU = (gy - y0) / dy;
                  if (crossU >= -0.05 && crossU <= 1.05) {
                    const u = clamp(crossU, 0, 1);
                    const cWx = (Number(p0.z) || 0) + (wx - (Number(p0.z) || 0)) * u;
                    const cFt = (Number(p0.y) || 0) + (pFt - (Number(p0.y) || 0)) * u;
                    const gapW = Number(lm.gapW) || 6;
                    const gFt = getHoleTerrainHeightFt(hole, cWx, gy);
                    const wallH = gFt + (Number(lm.treeH) || 17) * 3.5;
                    const latDist = Math.abs(cWx - (lm.x || 0));
                    if (latDist > gapW * 0.5 && latDist <= gapW * 0.5 + 10.0 && cFt <= wallH) {
                      const gateX = Number(lm.x) || 0;
                      hitInfo = { i, u, kind: 'trunk', label: 'Clipped Gate Oak', cx: cWx >= gateX ? (gateX + gapW * 0.5 + 4) : (gateX - gapW * 0.5 - 4), cy: gy, wx: cWx, wy: gy, pFt: cFt };
                      break;
                    }
                  }
                }
              } else if (lm.type === 'pine_wall') {
                const pwY = Number(lm.y) || 44;
                const y0 = Number(p0.x) || 0;
                const dy = wy - y0;
                if (Math.abs(dy) > 1e-4) {
                  const crossU = (pwY - y0) / dy;
                  if (crossU >= -0.05 && crossU <= 1.05) {
                    const u = clamp(crossU, 0, 1);
                    const cWx = (Number(p0.z) || 0) + (wx - (Number(p0.z) || 0)) * u;
                    const cFt = (Number(p0.y) || 0) + (pFt - (Number(p0.y) || 0)) * u;
                    const spanW = Number(lm.width) || 34;
                    const gFt = getHoleTerrainHeightFt(hole, cWx, pwY);
                    const wallH = gFt + (Number(lm.heightFt) || 48);
                    if (Math.abs(cWx - (lm.x || 0)) <= spanW * 0.5 && cFt <= wallH) {
                      hitInfo = { i, u, kind: 'canopy', label: 'Blocked by Pine Wall', cx: lm.x || 0, cy: pwY, wx: cWx, wy: pwY, pFt: cFt };
                      break;
                    }
                  }
                }
              }
            }
            if (hitInfo) break;

            // Check 3D trees (trunk + crown in Three.js yard heights converted to ft * 3)
            for (const t of trees) {
              if (!t) continue;
              const tx = Number(t.x) || 0;
              const ty = Number(t.y) || 0;
              const d = Math.hypot(wx - tx, wy - ty);
              const tR = Math.max(1.2, Number(t.r) || 2.8);
              if (d > tR * 0.65) continue;
              const gFt = getHoleTerrainHeightFt(hole, tx, ty);
              const hFt = Math.max(4.0, Number(t.h) || 9.0) * 3.0;
              if (d <= Math.max(0.45, tR * 0.22) && pFt >= gFt && pFt <= gFt + hFt * 0.44) {
                hitInfo = { i, u: 1, kind: 'trunk', label: 'Clipped Tree Trunk', cx: tx, cy: ty, wx, wy, pFt };
                break;
              }
              if (d <= tR * 0.56 && pFt > gFt + hFt * 0.36 && pFt <= gFt + hFt * 1.05) {
                hitInfo = { i, u: 1, kind: 'canopy', label: 'Clipped Tree Canopy', cx: tx, cy: ty, wx, wy, pFt };
                break;
              }
            }
          }

          if (hitInfo) {
            const isTrunk = hitInfo.kind === 'trunk';
            const segP0 = points3d[Math.max(0, hitInfo.i - 1)];
            const segP1 = points3d[hitInfo.i];
            const hDx = hitInfo.wx - (Number(segP0.z) || 0);
            const hDy = hitInfo.wy - (Number(segP0.x) || 0);
            const hLen = Math.hypot(hDx, hDy);
            const dirX = hLen > 1e-4 ? hDx / hLen : 0;
            const dirY = hLen > 1e-4 ? hDy / hLen : 1;
            const kickSide = hitInfo.wx >= hitInfo.cx ? 1 : -1;
            const landX = round1(hitInfo.wx + kickSide * (isTrunk ? 6.0 : 2.8) + dirX * (isTrunk ? -2.8 : 5.5));
            const landY = round1(hitInfo.wy + dirY * (isTrunk ? -2.8 : 5.5));
            const dropPts = [];
            const dropSteps = 6;
            const t0 = Number(segP0.t) || 0;
            const t1 = Number(segP1.t) || 1.0;
            const impactT = t0 + (t1 - t0) * (Number.isFinite(hitInfo.u) ? hitInfo.u : 1);
            const impactPt = {
              x: Math.round(hitInfo.wy * 100) / 100,
              y: Math.round(hitInfo.pFt * 100) / 100,
              z: Math.round(hitInfo.wx * 100) / 100,
              t: Math.round(impactT * 100) / 100,
            };
            for (let k = 1; k <= dropSteps; k += 1) {
              const u = k / dropSteps;
              const px = hitInfo.wx + (landX - hitInfo.wx) * u;
              const py = hitInfo.wy + (landY - hitInfo.wy) * u;
              const gFt = getHoleTerrainHeightFt(hole, px, py);
              const arcY = hitInfo.pFt * (1 - u * u) + gFt * (u * u);
              dropPts.push({
                x: Math.round(py * 100) / 100,
                y: Math.round(Math.max(gFt, arcY) * 100) / 100,
                z: Math.round(px * 100) / 100,
                t: Math.round((impactT + u * 0.7) * 100) / 100,
              });
            }
            const trunc = points3d.slice(0, hitInfo.i).concat([impactPt], dropPts);
            collision = {
              kind: hitInfo.kind,
              label: hitInfo.label,
              progressFrac: clamp(hitInfo.i / Math.max(1, trunc.length - 1), 0.12, 0.88),
            };
            points3d = trunc;
            carryPos = { x: round1(hitInfo.wx), y: round1(hitInfo.wy) };
            landingPos.x = landX;
            landingPos.y = landY;
            finalLie = classifyLandingLie(hole, landX, landY);
            forwardYds = round1(Math.hypot(landX - startPos.x, landY - startPos.y));
            recordedCarryYds = round1(Math.hypot(carryPos.x - startPos.x, carryPos.y - startPos.y));
          }
        }
      }

      const effLandLie = (collision ? finalLie : landLie);
      const effLandingPos = (effLandLie === 'water' && !collision) ? splashPos : landingPos;
      const effProxYds = Math.hypot(effLandingPos.x - pinX, effLandingPos.y - pinY);
      const effProxFt = round1(effProxYds * 3);

      return {
        valid: true,
        distToPin,
        startPos,
        carryPos,
        landingPos: effLandingPos,
        landLie: effLandLie,
        nativeZone,
        isWaterCarry,
        collision,
        proxFt: effProxFt,
        rawProxYds: effProxYds,
        apexFt: parsed.isPutt ? 0 : apexFt,
        recordedCarryYds,
        totalYds: round1(forwardYds),
        offlineYds: round1(scaledOfflineYds),
        points3d,
      };
    }

    /* Undo: the game as it was before each scored shot. Only good while nothing else has moved the round on,
       so changing the hole, mode, players, tee or conditions empties it. */
    const UNDO_LIMIT = 30;
    const MUTATED_IN_PLACE = ['holeScores', 'shotLog', 'scrambleCandidates', 'ctpResults', 'match', 'stadium', 'shapeResults'];
    const undoStack = [];
    const redoStack = [];

    function snapshot() {
      const copy = { ...state };
      for (const key of MUTATED_IN_PLACE) copy[key] = structuredClone(state[key]);
      return copy;
    }

    function restore(copy) {
      // The shot counter only goes up, so a redrawn card never takes a new shot for an old one. Gimme, foam
      // balls and handedness are choices made since, not part of the stroke.
      const { shotSeq, gimmeFt, foamMode, handedness } = state;
      Object.assign(state, copy, { shotSeq, gimmeFt, foamMode, handedness });
      for (const key of MUTATED_IN_PLACE) state[key] = structuredClone(copy[key]);
    }

    function forgetHistory() {
      undoStack.length = 0;
      redoStack.length = 0;
    }

    /** What Undo would take back: the last scored shot, or null. */
    function lastUndoable() {
      const top = undoStack[undoStack.length - 1];
      return top ? { ...top.shot } : null;
    }

    const canRedo = () => redoStack.length > 0;

    /** Take the last scored shot back: turn, score, lie, ball and aim return to how they were before it. */
    function undoShot() {
      const entry = undoStack.pop();
      if (!entry) return null;
      redoStack.push({ ...entry, after: snapshot() });
      restore(entry.before);
      return { ...entry.shot };
    }

    /** Put back the shot just undone (the toast's Restore). */
    function redoShot() {
      const entry = redoStack.pop();
      if (!entry) return null;
      undoStack.push({ shot: entry.shot, before: snapshot() });
      restore(entry.after);
      return { ...entry.shot };
    }

    /**
     * Score a shot for whoever is up right now (synchronously: nothing on screen can delay or re-assign it),
     * then remember it for the "Last shot" card and replay.
     */
    function applyShot(shotOrRaw) {
      const up = state.gameMode === 'scramble' ? (state.players[state.activePlayerIdx] || state.players[0]) : null;
      const player = up ? { id: up.id, name: up.name, color: up.color } : null;
      // Closest-to-Pin still waiting on the last hole: move on first, so Undo comes back to this one.
      if (state.gameMode === 'ctp' && !state.ctpComplete && state.ctpPendingNextHole !== null) advanceCtpHole();
      const before = snapshot();
      const res = scoreShot(shotOrRaw);
      if (res?.recorded && res.flight) {
        const flight = res.flight;
        state.shotSeq += 1;
        flight.seq = state.shotSeq;
        flight.shotId = shotOrRaw?.id == null ? null : String(shotOrRaw.id);
        const rawHole = activeHoles()[flight.holeIdx];
        state.lastShot = {
          seq: state.shotSeq,
          flight,
          hole: getEffectiveHole(rawHole),
          courseId: state.courseId,
          holeIdx: flight.holeIdx,
          gimmeFt: state.gimmeFt,
          mode: state.gameMode,
          player,
          verdict: res.verdict || '',
          cycleComplete: Boolean(res.scrambleCycleComplete),
        };
        undoStack.push({
          before,
          shot: { shotId: flight.shotId, player: player?.name || '', club: flight.club, carryYds: flight.carryYds },
        });
        if (undoStack.length > UNDO_LIMIT) undoStack.shift();
        redoStack.length = 0;
      }
      return res;
    }

    function scoreShot(shotOrRaw) {
      if (state.gameMode === 'ctp' && state.ctpComplete) {
        return { recorded: false, reason: 'ctp_complete', summary: getScorecardSummary() };
      }
      if (state.gameMode === 'ctp' && state.ctpPendingNextHole !== null) {
        advanceCtpHole();
      }
      if (state.gameMode !== 'ctp' && state.lie === 'holed') {
        return { recorded: false, reason: 'hole_complete', holeScore: state.holeScores[state.holeIdx] };
      }

      const hole = currentHole();
      const holeIdxAtShot = state.holeIdx;
      const parsed = extractGameShot(shotOrRaw);
      const pinX = hole.green.cx;
      const pinY = hole.green.cy;

      // Determine starting spot & lie for active mode
      let startPos = { x: state.ballPos.x, y: state.ballPos.y };
      let startLie = state.lie;
      let activePlayer = null;
      if (state.gameMode === 'scramble') {
        activePlayer = state.players[state.activePlayerIdx] || state.players[0];
        if (state.scrambleTeamLie === 'tee') {
          startPos = computeTeeOrigin(hole, activePlayer.teePreset);
          startLie = 'tee';
        } else {
          startPos = { x: state.scrambleTeamPos.x, y: state.scrambleTeamPos.y };
          startLie = state.scrambleTeamLie;
        }
      }

      const ev = evaluateShotTrajectory(hole, parsed, startPos, startLie);
      if (!ev.valid) {
        return { recorded: false, reason: ev.reason };
      }

      state.aimOffsetDeg = 0;
      state.aimTarget = null;

      // === MODE 0: STADIUM ARENA (Topgolf Bullseye / Glass Break / Long Drive) ===
      if (hole && hole.stadiumArena) {
        const stMod = getStadiumArenaData();
        const evRes = stMod ? stMod.evaluateStadiumShot(hole, ev, ev.totalYds, state.stadium) : { hit: null, nextState: state.stadium };
        state.stadium = evRes.nextState;
        const hit = evRes.hit;

        let activeP = null;
        if (state.gameMode === 'scramble' && Array.isArray(state.players) && state.players.length) {
          activeP = state.players[state.activePlayerIdx] || state.players[0];
          state.stadium.playerScores = { ...(state.stadium.playerScores || {}) };
          state.stadium.playerScores[activeP.id] = (state.stadium.playerScores[activeP.id] || 0) + (hit?.points || 0);
          state.activePlayerIdx = (state.activePlayerIdx + 1) % state.players.length;
        }

        // Continuous bay play from tee
        state.ballPos = { x: 0, y: 0 };
        state.lie = 'tee';
        state.strokeNum += 1;
        state.remainingYds = hole.yds;
        state.remainingFt = hole.yds * 3;

        const flight = {
          holeIdx: holeIdxAtShot,
          from: ev.startPos,
          to: ev.landingPos,
          carryPos: ev.carryPos,
          points3d: ev.points3d,
          apexFt: ev.apexFt,
          outcome: hit?.kind === 'miss' ? 'rough' : 'green',
          lie: ev.landLie,
          proxFt: ev.proxFt,
          club: parsed.club,
          ballSpeed: parsed.ballSpeed,
          vlaDeg: parsed.vla,
          hlaDeg: parsed.hla,
          spinAxisDeg: parsed.spinAxis,
          carryYds: ev.recordedCarryYds,
          rollYds: round1(Math.max(0, ev.totalYds - ev.recordedCarryYds)),
          totalYds: ev.totalYds,
          offlineYds: ev.offlineYds,
          isPutt: parsed.isPutt,
          collision: null,
          stadiumHit: hit,
        };
        const prefix = activeP ? `${activeP.name}: ` : '';
        const verdict = `${prefix}${hit ? hit.label : 'Shot recorded'} (+${hit?.points || 0} pts · Total ${state.stadium.score})`;
        state.lastFlight = flight;
        state.statusMessage = verdict;
        state.shotLog.unshift({
          holeNum: hole.num,
          stroke: state.strokeNum,
          player: activeP?.name,
          club: parsed.club,
          carryYds: flight.carryYds,
          outcome: hit?.kind || 'stadium',
          proxFt: ev.proxFt,
          verdict,
        });
        if (state.shotLog.length > 24) state.shotLog = state.shotLog.slice(0, 24);
        return {
          recorded: true,
          mode: 'stadium',
          outcome: flight.outcome,
          verdict,
          stadiumHit: hit,
          stadium: state.stadium,
          flight,
        };
      }

      // === MODE 1: CLOSEST TO PIN (10-shot rotating challenge) ===
      if (state.gameMode === 'ctp') {
        const isAce = ev.landLie === 'green' && ev.proxFt <= CUP_MAKE_FT;
        const outcome = ev.landLie === 'water' ? 'water' : (isAce ? 'holed' : ev.landLie);
        const onGreen = ev.landLie === 'green' || outcome === 'holed';
        state.ctpAttempts += 1;
        if (onGreen) state.ctpGirCount += 1;

        const rec = {
          attempt: state.ctpAttempts,
          holeId: hole.id,
          holeNum: hole.num,
          proxFt: ev.proxFt,
          outcome,
          onGreen,
          club: parsed.club,
          carryYds: ev.recordedCarryYds,
        };
        state.ctpResults.push(rec);

        const nonWater = state.ctpResults.filter((r) => r.outcome !== 'water');
        state.ctpBestFt = nonWater.length ? Math.min(...nonWater.map((r) => r.proxFt)) : null;
        state.ctpAvgFt = round1(state.ctpResults.reduce((a, r) => a + r.proxFt, 0) / state.ctpResults.length);

        if (outcome !== 'water') {
          state.ballPos = { x: ev.landingPos.x, y: ev.landingPos.y };
        }
        state.lie = outcome === 'holed' ? 'holed' : ev.landLie;
        state.remainingYds = Math.round(ev.rawProxYds);
        state.remainingFt = ev.proxFt;

        const flight = {
          holeIdx: holeIdxAtShot,
          from: ev.startPos,
          to: ev.landingPos,
          carryPos: ev.carryPos,
          points3d: ev.points3d,
          apexFt: ev.apexFt,
          outcome,
          lie: ev.landLie,
          proxFt: ev.proxFt,
          club: parsed.club,
          ballSpeed: parsed.ballSpeed,
          carryYds: ev.recordedCarryYds,
          totalYds: ev.totalYds,
          offlineYds: ev.offlineYds,
          isPutt: parsed.isPutt,
        };
        state.lastFlight = flight;

        const verdict = outcome === 'water'
          ? `CTP ${state.ctpAttempts}/10 (#${hole.num}): Splash! (${ev.proxFt} ft)`
          : isAce
            ? `CTP ${state.ctpAttempts}/10 (#${hole.num}): ACE! (${ev.proxFt} ft)`
            : `CTP ${state.ctpAttempts}/10 (#${hole.num}): ${ev.proxFt} ft (${outcome})`;

        state.shotLog.unshift({
          holeNum: hole.num,
          stroke: state.ctpAttempts,
          club: parsed.club,
          carryYds: flight.carryYds,
          outcome,
          proxFt: ev.proxFt,
          verdict,
        });
        if (state.shotLog.length > 24) state.shotLog = state.shotLog.slice(0, 24);

        if (state.ctpAttempts >= state.ctpMaxAttempts) {
          state.ctpComplete = true;
          state.ctpPendingNextHole = null;
          state.statusMessage = `CTP Complete! Best ${state.ctpBestFt !== null ? `${state.ctpBestFt} ft` : '—'} · Avg ${state.ctpAvgFt} ft · ${state.ctpGirCount}/10 GIR`;
        } else {
          const holes = activeHoles();
          const ctpIds = ctpHoleIndices(state.courseId);
          const nextIdx = ctpIds[state.ctpAttempts % ctpIds.length];
          const nextHoleObj = holes[nextIdx] || hole;
          state.ctpPendingNextHole = nextIdx;
          state.statusMessage = `${verdict} → Next (${state.ctpAttempts + 1}/10): #${nextHoleObj.num} ${nextHoleObj.name}`;
        }

        return {
          recorded: true,
          mode: 'ctp',
          outcome,
          verdict,
          proxFt: ev.proxFt,
          attempt: state.ctpAttempts,
          ctpComplete: state.ctpComplete,
          remainingYds: state.remainingYds,
          remainingFt: state.remainingFt,
          strokeNum: state.ctpAttempts,
          holeScore: null,
          flight,
        };
      }

      // === MODE 2: FAMILY SCRAMBLE (2-4 players) ===
      if (state.gameMode === 'scramble') {
        const isCupMake = ev.landLie === 'green' && ev.proxFt <= CUP_MAKE_FT;
        const candOutcome = ev.landLie === 'water' ? 'water' : (isCupMake ? 'holed' : ev.landLie);
        const flight = {
          holeIdx: holeIdxAtShot,
          playerId: activePlayer.id,
          playerName: activePlayer.name,
          playerColor: activePlayer.color,
          from: ev.startPos,
          to: ev.landingPos,
          carryPos: ev.carryPos,
          points3d: ev.points3d,
          apexFt: ev.apexFt,
          outcome: candOutcome,
          lie: ev.landLie,
          proxFt: ev.proxFt,
          club: parsed.club,
          ballSpeed: parsed.ballSpeed,
          carryYds: ev.recordedCarryYds,
          totalYds: ev.totalYds,
          offlineYds: ev.offlineYds,
          isPutt: parsed.isPutt,
        };
        state.lastFlight = flight;

        state.scrambleCandidates.push({
          playerId: activePlayer.id,
          playerName: activePlayer.name,
          playerIndex: state.activePlayerIdx,
          color: activePlayer.color,
          startPos: ev.startPos,
          to: ev.landingPos,
          lie: ev.landLie,
          proxFt: ev.proxFt,
          isCupMake,
          flight,
        });

        state.activePlayerIdx += 1;
        const cycleComplete = state.activePlayerIdx >= state.players.length;
        let finalOutcome = candOutcome;
        let verdict = `${activePlayer.name}: ${candOutcome === 'water' ? 'Splash!' : `${ev.proxFt} ft (${ev.landLie})`}`;

        if (!cycleComplete) {
          const nextPlayer = state.players[state.activePlayerIdx];
          if (state.scrambleTeamLie === 'tee') {
            const nextTee = computeTeeOrigin(hole, nextPlayer.teePreset);
            state.ballPos = { x: nextTee.x, y: nextTee.y };
            const rem = Math.hypot(pinX - nextTee.x, pinY - nextTee.y);
            state.remainingYds = Math.round(rem);
            state.remainingFt = round1(rem * 3);
          } else {
            state.ballPos = { x: state.scrambleTeamPos.x, y: state.scrambleTeamPos.y };
          }
          verdict += ` · Next up: ${nextPlayer.name}`;
        } else {
          // Resolve team best ball across all players in rotation
          state.strokeNum += 1;
          const dry = state.scrambleCandidates.filter((c) => c.lie !== 'water');
          if (dry.length === 0) {
            state.strokeNum += 1; // +1 team water penalty
            state.ballPos = { x: state.scrambleTeamPos.x, y: state.scrambleTeamPos.y };
            state.lie = state.scrambleTeamLie;
            const rem = Math.hypot(pinX - state.ballPos.x, pinY - state.ballPos.y);
            state.remainingYds = Math.round(rem);
            state.remainingFt = round1(rem * 3);
            finalOutcome = 'water';
            verdict = `All Scramble players found water! +1 penalty (Stroke ${state.strokeNum}) · Replay from ${state.remainingYds}y`;
          } else {
            dry.sort((a, b) => {
              if (a.proxFt !== b.proxFt) return a.proxFt - b.proxFt;
              if (a.lie === 'green' && b.lie !== 'green') return -1;
              if (b.lie === 'green' && a.lie !== 'green') return 1;
              return a.playerIndex - b.playerIndex;
            });
            const best = dry[0];
            if (best.lie === 'green' && best.proxFt <= Math.max(CUP_MAKE_FT, state.gimmeFt)) {
              const addedGimme = best.proxFt > CUP_MAKE_FT ? 1 : 0;
              const totalHoleStrokes = state.strokeNum + addedGimme;
              state.strokeNum = totalHoleStrokes;
              state.ballPos = { x: pinX, y: pinY };
              state.scrambleTeamPos = { x: pinX, y: pinY };
              state.lie = 'holed';
              state.scrambleTeamLie = 'holed';
              state.remainingYds = 0;
              state.remainingFt = 0;
              state.holeScores[state.holeIdx] = totalHoleStrokes;
              finalOutcome = 'holed';
              const label = scoreName(totalHoleStrokes, hole.par);
              verdict = addedGimme
                ? `${best.playerName} (${best.proxFt} ft gimme) — Team ${label} (${totalHoleStrokes})!`
                : `${best.playerName} DRAINED it — Team ${label} (${totalHoleStrokes})!`;
            } else {
              state.ballPos = { x: best.to.x, y: best.to.y };
              state.scrambleTeamPos = { x: best.to.x, y: best.to.y };
              state.lie = best.lie;
              state.scrambleTeamLie = best.lie;
              state.remainingYds = Math.round(best.proxFt / 3);
              state.remainingFt = best.proxFt;
              finalOutcome = best.lie;
              verdict = `Best ball: ${best.playerName} (${best.proxFt} ft, ${best.lie}) · ${state.remainingYds}y left`;
            }
          }
          state.scrambleCandidates = [];
          state.activePlayerIdx = 0;
          if (state.lie === 'tee') {
            const p0Tee = computeTeeOrigin(hole, state.players[0].teePreset);
            state.ballPos = { x: p0Tee.x, y: p0Tee.y };
            state.scrambleTeamPos = { x: p0Tee.x, y: p0Tee.y };
          }
        }

        state.statusMessage = verdict;
        state.shotLog.unshift({
          holeNum: hole.num,
          stroke: cycleComplete ? state.strokeNum : (state.strokeNum + 1),
          player: activePlayer.name,
          club: parsed.club,
          carryYds: flight.carryYds,
          outcome: finalOutcome,
          proxFt: ev.proxFt,
          verdict,
        });
        if (state.shotLog.length > 24) state.shotLog = state.shotLog.slice(0, 24);

        return {
          recorded: true,
          mode: 'scramble',
          outcome: finalOutcome,
          candidateOutcome: candOutcome,
          scrambleCycleComplete: cycleComplete,
          player: { ...activePlayer },
          verdict,
          proxFt: ev.proxFt,
          remainingYds: state.remainingYds,
          remainingFt: state.remainingFt,
          strokeNum: state.strokeNum,
          holeScore: state.holeScores[state.holeIdx],
          flight,
        };
      }

      // === MODE 3: SOLO STROKE PLAY ===
      state.strokeNum += 1;
      let outcome = ev.landLie;
      let verdict = '';
      if (ev.landLie === 'water') {
        state.strokeNum += 1;
        state.remainingYds = Math.round(ev.distToPin);
        state.remainingFt = round1(ev.distToPin * 3);
        verdict = `Splash! +1 water penalty · Still ${state.remainingYds}y from ${state.lie}`;
        outcome = 'water';
      } else if (ev.landLie === 'green' && ev.proxFt <= Math.max(CUP_MAKE_FT, state.gimmeFt)) {
        const addedGimme = ev.proxFt > CUP_MAKE_FT ? 1 : 0;
        const totalHoleStrokes = state.strokeNum + addedGimme;
        state.strokeNum = totalHoleStrokes;
        state.ballPos = { x: pinX, y: pinY };
        state.remainingYds = 0;
        state.remainingFt = 0;
        state.lie = 'holed';
        state.holeScores[state.holeIdx] = totalHoleStrokes;
        const mInfo = updateMatchScore(hole, totalHoleStrokes);
        const label = scoreName(totalHoleStrokes, hole.par);
        verdict = addedGimme
          ? `${ev.proxFt} ft inside ${state.gimmeFt}ft gimme — ${label} (${totalHoleStrokes})!`
          : `DRAINED from ${Math.round(ev.distToPin)}y — ${label} (${totalHoleStrokes})!`;
        if (mInfo) {
          verdict += ` · Ghost ${mInfo.ghostScore} · ${mInfo.statusText}`;
        }
        outcome = 'holed';
      } else {
        state.ballPos = ev.landingPos;
        state.lie = ev.landLie;
        state.remainingYds = Math.round(ev.rawProxYds);
        state.remainingFt = ev.proxFt;
        if (ev.collision) {
          verdict = `${ev.collision.label}! Dropped in ${ev.landLie} · ${state.remainingYds}y remaining`;
        } else {
          verdict = ev.landLie === 'green'
            ? `On the green! ${ev.proxFt} ft (${state.remainingYds}y) for ${scoreName(state.strokeNum + 1, hole.par)}`
            : (ev.nativeZone
              ? `Thick native grass & oaks (${ev.nativeZone.label || 'native rough'}) · ${state.remainingYds}y remaining`
              : `Landed in ${ev.landLie} · ${state.remainingYds}y remaining`);
        }
      }

      const rollYds = round1(Math.max(0, ev.totalYds - ev.recordedCarryYds));
      const flight = {
        holeIdx: holeIdxAtShot,
        from: ev.startPos,
        to: ev.landingPos,
        carryPos: ev.carryPos,
        points3d: ev.points3d,
        apexFt: ev.apexFt,
        outcome,
        lie: ev.landLie,
        collision: ev.collision || null,
        nativeZoneLabel: ev.nativeZone ? (ev.nativeZone.label || ev.nativeZone.kind) : null,
        proxFt: ev.proxFt,
        club: parsed.club,
        ballSpeed: parsed.ballSpeed,
        vlaDeg: parsed.vla,
        hlaDeg: parsed.hla,
        spinAxisDeg: parsed.spinAxis,
        carryYds: ev.recordedCarryYds,
        rollYds,
        totalYds: ev.totalYds,
        offlineYds: ev.offlineYds,
        isPutt: parsed.isPutt,
        shapeEval: null,
      };
      if (hole && hole.shapeChallenge && startLie === 'tee') {
        const ssMod = getShotShapesCourseData();
        if (ssMod && typeof ssMod.evaluateShotShape === 'function') {
          const shapeEval = ssMod.evaluateShotShape(hole, flight, {
            foamMode: Boolean(state.foamMode),
            handedness: state.handedness === 'LH' ? 'LH' : 'RH',
          });
          if (shapeEval) {
            flight.shapeEval = shapeEval;
            const prevRec = state.shapeResults[hole.id] || {
              holeId: hole.id,
              holeNum: hole.num,
              passed: false,
              attempts: 0,
              passes: 0,
              bestProxFt: null,
              lastEval: null,
            };
            const nextPassed = prevRec.passed || shapeEval.passed;
            const nextBest = (shapeEval.passed && Number.isFinite(shapeEval.proxFt))
              ? (prevRec.bestProxFt === null ? shapeEval.proxFt : Math.min(prevRec.bestProxFt, shapeEval.proxFt))
              : prevRec.bestProxFt;
            state.shapeResults[hole.id] = {
              holeId: hole.id,
              holeNum: hole.num,
              passed: nextPassed,
              attempts: prevRec.attempts + 1,
              passes: prevRec.passes + (shapeEval.passed ? 1 : 0),
              bestProxFt: nextBest,
              lastEval: shapeEval,
            };
            verdict = `${shapeEval.summary} · ${verdict}`;
          }
        }
      }
      state.lastFlight = flight;
      state.statusMessage = verdict;
      state.shotLog.unshift({
        holeNum: hole.num,
        stroke: state.strokeNum,
        club: parsed.club,
        carryYds: flight.carryYds,
        outcome,
        proxFt: ev.proxFt,
        verdict,
      });
      if (state.shotLog.length > 24) state.shotLog = state.shotLog.slice(0, 24);

      return {
        recorded: true,
        outcome,
        verdict,
        proxFt: ev.proxFt,
        remainingYds: state.remainingYds,
        remainingFt: state.remainingFt,
        strokeNum: state.strokeNum,
        holeScore: state.holeScores[state.holeIdx],
        flight,
      };
    }

    function simulateWaterTarget(hole, startPos, lieComp) {
      if (hole.waterType === 'island') {
        const wz = hole.waterZone || { yMin: 38, yMax: 185 };
        const tgtY = clamp((wz.yMin + Math.min(wz.yMax, hole.green.cy - 22)) * 0.5, wz.yMin + 10, wz.yMax - 12);
        return { carry: Math.max(12, Math.hypot(-4 - startPos.x, tgtY - startPos.y)) * lieComp, offline: -4 };
      }
      const boxes = getWaterBoxes(hole);
      const wz = boxes[0] || {};
      let tgtX = startPos.x;
      let tgtY = startPos.y + 45;
      if (wz.yMin !== undefined && wz.yMin !== null && wz.yMax !== undefined && wz.yMax !== null) {
        if ((wz.yMax - wz.yMin) <= 20) {
          tgtY = (wz.yMin + wz.yMax) * 0.5;
        } else {
          tgtY = clamp(startPos.y + 50, wz.yMin + 8, wz.yMax - 8);
          if (tgtY < wz.yMin + 4 || tgtY > wz.yMax - 4) {
            tgtY = (wz.yMin + wz.yMax) * 0.5;
          }
        }
      }
      const hasXMin = wz.xMin !== undefined && wz.xMin !== null;
      const hasXMax = wz.xMax !== undefined && wz.xMax !== null;
      if (hasXMin && hasXMax) {
        tgtX = (wz.xMin + wz.xMax) * 0.5;
      } else if (hasXMax) {
        tgtX = wz.xMax - 10;
      } else if (hasXMin) {
        tgtX = wz.xMin + 10;
      }
      // Project (tgtX - startPos.x, tgtY - startPos.y) onto pin bearing frame
      const dxPin = hole.green.cx - startPos.x;
      const dyPin = hole.green.cy - startPos.y;
      const baseBearing = Math.atan2(dxPin, dyPin);
      const tx = tgtX - startPos.x;
      const ty = tgtY - startPos.y;
      const along = Math.sin(baseBearing) * tx + Math.cos(baseBearing) * ty;
      const right = Math.cos(baseBearing) * tx - Math.sin(baseBearing) * ty;
      const carry = Math.max(12, along * lieComp);
      const offline = right * lieComp;
      return { carry, offline };
    }

    function simulateTestSwing(quality = 'good') {
      if (state.gameMode === 'ctp' && !state.ctpComplete && state.ctpPendingNextHole !== null) {
        advanceCtpHole();
      }
      const hole = currentHole();
      if (hole && hole.stadiumArena) {
        const stMod = getStadiumArenaData();
        const sDemo = stMod ? stMod.buildStadiumDemoShot(hole, state.stadium, quality) : null;
        if (sDemo) {
          return applyShot(sDemo);
        }
      }
      if (hole && hole.shapeChallenge && hole.shapeChallenge.demoShot && quality === 'good' && state.lie === 'tee') {
        return simulateShapeDemo('pass');
      }
      let startPos = state.ballPos;
      let startLie = state.lie;
      if (state.gameMode === 'scramble') {
        const activePlayer = state.players[state.activePlayerIdx] || state.players[0];
        if (state.scrambleTeamLie === 'tee') {
          startPos = computeTeeOrigin(hole, activePlayer.teePreset);
          startLie = 'tee';
        } else {
          startPos = state.scrambleTeamPos;
          startLie = state.scrambleTeamLie;
        }
      }

      const dxPin = hole.green.cx - startPos.x;
      const dyPin = hole.green.cy - startPos.y;
      const rawRem = Math.hypot(dxPin, dyPin);

      if (startLie === 'green') {
        const tgtFt = Math.max(0.2, round1(rawRem * 3));
        const speedMph = round1(Math.sqrt(tgtFt / 0.29));
        const isMiss = quality !== 'good' && quality !== 'putt_make';
        return applyShot({
          isPutt: true,
          club: 'PT',
          useExplicitDistance: true,
          ball: { speed: isMiss ? speedMph * 1.35 : speedMph, vla: 1.0, hla: isMiss ? 3.5 : 0.3 },
        });
      }

      const rem = Math.max(3, rawRem);
      const lieComp = startLie === 'bunker' ? 1.18 : startLie === 'rough' ? 1.08 : 1.0;
      const isDriverTee = rem > 205;
      const goodCarry = isDriverTee
        ? Math.min(245, Math.max(195, rem - 125))
        : rem * lieComp;

      let targetCarry = goodCarry;
      let offlineYds = (Math.random() * 4 - 2);
      if (quality === 'good' && isDriverTee && startLie === 'tee' && Array.isArray(hole.fairways) && hole.fairways.length > 0) {
        const landingFw = hole.fairways[0];
        if (landingFw && Math.abs(landingFw.cx || 0) >= 12 && (landingFw.cy || 0) > startPos.y + 80) {
          const baseBearing = Math.atan2(dxPin, dyPin);
          const tgtX = Number(landingFw.cx) || 0;
          const tgtY = clamp(landingFw.cy, startPos.y + 175, Math.min(startPos.y + 258, (landingFw.cy || 220) + (landingFw.ry || 40) * 0.25));
          const tx = tgtX - startPos.x;
          const ty = tgtY - startPos.y;
          const along = Math.sin(baseBearing) * tx + Math.cos(baseBearing) * ty;
          const right = Math.cos(baseBearing) * tx - Math.sin(baseBearing) * ty;
          const candCarry = clamp(along - 16, 165, 245);
          const candOff = clamp(right, -64, 64);
          const carryX = startPos.x + Math.sin(baseBearing) * candCarry + Math.cos(baseBearing) * candOff;
          const carryY = startPos.y + Math.cos(baseBearing) * candCarry - Math.sin(baseBearing) * candOff;
          const endX = startPos.x + Math.sin(baseBearing) * (candCarry + 18) + Math.cos(baseBearing) * candOff;
          const endY = startPos.y + Math.cos(baseBearing) * (candCarry + 18) - Math.sin(baseBearing) * candOff;
          if (classifyLandingLie(hole, carryX, carryY) !== 'water' && classifyLandingLie(hole, endX, endY) !== 'water') {
            targetCarry = candCarry;
            offlineYds = candOff + (Math.random() * 4 - 2);
          }
        }
      }
      if (quality === 'water') {
        if (hole.waterType === 'island' && startPos.y === 0) {
          targetCarry = Math.min(rem * 0.72, 95);
          offlineYds = -4;
        } else if (hole.waterType === 'left_canyon' && startPos.y === 0) {
          targetCarry = Math.min(rem * 0.85, 82);
          offlineYds = -20;
        } else if (hole.waterType === 'cape_left' && startPos.y === 0) {
          targetCarry = Math.min(220, rem * 0.6);
          offlineYds = -26;
        } else {
          const wt = simulateWaterTarget(hole, startPos, lieComp);
          targetCarry = wt.carry;
          offlineYds = wt.offline;
        }
      } else if (quality === 'slice') {
        targetCarry = goodCarry * 0.94;
        offlineYds = 24;
      }

      const rollYds = quality === 'water' ? 2 : (isDriverTee ? 18 : 3);
      const vla = targetCarry <= 105 ? 30 : targetCarry <= 155 ? 21 : 13;
      return applyShot({
        club: isDriverTee ? 'DR' : targetCarry > 125 ? '9I' : 'SW',
        useExplicitDistance: true,
        metrics: {
          effectiveCarry: targetCarry,
          totalYds: targetCarry + rollYds,
          vla,
          ballSpeed: isDriverTee ? 154 : 102,
          totalSpin: isDriverTee ? 2700 : 7200,
          spinAxis: quality === 'slice' ? 16 : 0,
        },
        flight: {
          carryYds: targetCarry,
          totalYds: targetCarry + rollYds,
          offlineYds,
          apexFt: isDriverTee ? 92 : 68,
        },
      });
    }

    function setShapeOptions(opts = {}) {
      if (typeof opts.foamMode === 'boolean') state.foamMode = opts.foamMode;
      if (opts.handedness === 'LH' || opts.handedness === 'RH') state.handedness = opts.handedness;
      if (opts.shapeResults && typeof opts.shapeResults === 'object') {
        state.shapeResults = { ...state.shapeResults, ...opts.shapeResults };
      }
    }

    function simulateShapeDemo(kind = 'pass') {
      const hole = currentHole();
      const sc = hole && hole.shapeChallenge;
      if (!sc || !sc.demoShot) return simulateTestSwing('good');
      // Always re-tee on the current Shot Shapes hole so the demo showcases the exact required shape
      loadHole(state.holeIdx, false);
      const src = (kind === 'miss' && sc.missDemoShot) ? sc.missDemoShot : sc.demoShot;
      const handSign = state.handedness === 'LH' ? -1 : 1;
      return applyShot({
        club: src.club || '7i',
        ballSpeed: src.ballSpeed,
        vla: src.vla,
        hla: (src.hla || 0) * handSign,
        backSpin: src.backSpin,
        spinAxis: (src.spinAxis || 0) * handSign,
      });
    }

    function nextHole() {
      const holes = activeHoles();
      loadHole((state.holeIdx + 1) % holes.length);
    }

    /** For the ways a player moves the round on by hand: what was scored before can no longer be undone. */
    const movingOn = (fn) => (...args) => {
      forgetHistory();
      return fn(...args);
    };

    return {
      state,
      currentHole,
      lastUndoable,
      canRedo,
      courseRound,
      roundInProgress,
      undoShot,
      redoShot,
      loadHole: movingOn(loadHole),
      selectHole: movingOn(loadHole),
      resetRound: movingOn(resetRound),
      setCourse: movingOn(setCourse),
      getCourse: () => activeCourse(),
      getCourses,
      getCourseHoles: (cid) => getCourseHoles(cid || state.courseId),
      getTeePresets: (cid) => getTeePresets(cid || state.courseId),
      getAllTeeOrigins: (h) => getAllTeeOrigins(h || currentHole()),
      setAim,
      setAimOffset: setAim,
      setAimTarget,
      setAimLateralYards,
      nudgeAimTarget,
      setGimmeFt,
      setTeePreset: movingOn(setTeePreset),
      setGameMode,
      setMode: setGameMode,
      setGhostMode: movingOn(setGhostMode),
      setConditions: movingOn(setConditions),
      resetStadiumRack: movingOn(resetStadiumRack),
      getEffectiveHole: () => currentHole(),
      setPlayers: movingOn(setPlayers),
      setShapeOptions,
      useDropZone: movingOn(useDropZone),
      getScorecardSummary,
      applyShot,
      advanceCtpHole,
      simulateTestSwing,
      simulateShapeDemo,
      nextHole: movingOn(nextHole),
      advanceHole: movingOn(nextHole),
    };
  }

  /** World yards to 2.5D canvas pixels, shared by the drawing and the overlay's keep-clear points. */
  function holeCanvasProjector(hole, w, h) {
    const maxY = hole.yds + 38;
    const maxLat = Math.max(46, Math.round(hole.yds * 0.28));
    const proj = (xYds, yYds, zFt = 0) => {
      const t = Math.max(-0.08, Math.min(1.12, yYds / maxY));
      const sy = Math.round(h - 26 - t * (h - 76));
      const perspScale = 1.0 - t * 0.42;
      const sx = Math.round(w / 2 + (xYds / maxLat) * (w * 0.43) * perspScale);
      const liftPx = Math.round((zFt / 110) * (h * 0.28) * (0.65 + 0.35 * (1 - t)));
      return { x: sx, y: sy - liftPx, groundY: sy, scale: perspScale };
    };
    return { proj, maxY, maxLat };
  }

  /** Ball, flag and aim line on the 2.5D canvas, in 0..1 of its size. */
  function getHoleSightPoints(gameState, w = 640, h = 360) {
    const holes = getCourseHoles(gameState?.courseId);
    const hole = holes[gameState?.holeIdx] || holes[0];
    if (!hole || !(w > 0) || !(h > 0)) return [];
    const { proj } = holeCanvasProjector(hole, w, h);
    const ball = gameState.ballPos || { x: 0, y: 0 };
    const pin = { x: hole.green?.cx ?? 0, y: hole.green?.cy ?? hole.yds };
    const target = gameState.aimTarget || pin;
    const at = (kind, x, y, zFt = 0) => {
      const p = proj(x, y, zFt);
      return { kind, x: p.x / w, y: p.y / h };
    };
    const out = [at('ball', ball.x, ball.y), at('pin', pin.x, pin.y), at('pin', pin.x, pin.y, 24), at('target', target.x, target.y)];
    for (let i = 1; i < 24; i += 1) out.push(at('aim', ball.x + (target.x - ball.x) * (i / 24), ball.y + (target.y - ball.y) * (i / 24)));
    return out;
  }

  /**
   * Draw an angled 2.5D top-down perspective canvas for the current Links hole
   * (used as fallback when WebGL2 is unavailable).
   */
  function renderGolfHoleCanvas(canvas, gameState, animProgress = 1) {
    if (!canvas || typeof canvas.getContext !== 'function' || !gameState) return false;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const cssW = canvas.clientWidth > 0 ? canvas.clientWidth : (canvas.width || 640);
    const cssH = canvas.clientHeight > 0 ? canvas.clientHeight : (canvas.height || 340);
    const dpr = (typeof window !== 'undefined' && canvas.clientWidth > 0)
      ? Math.max(1, Math.min(2, window.devicePixelRatio || 1))
      : 1;
    if (canvas.clientWidth > 0 && canvas.clientHeight > 0) {
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    }
    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const w = cssW || 640;
    const h = cssH || 340;
    const holes = getCourseHoles(gameState.courseId);
    const hole = holes[gameState.holeIdx] || holes[0];
    const { proj, maxY, maxLat } = holeCanvasProjector(hole, w, h);

    const drawEllipseProj = (cx, cy, rx, ry, fill, stroke = null) => {
      ctx.beginPath();
      for (let i = 0; i <= 32; i += 1) {
        const ang = (i / 32) * Math.PI * 2;
        const p = proj(cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry, 0);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
    };

    ctx.clearRect(0, 0, w, h);

    // Sky horizon strip
    const sky = ctx.createLinearGradient(0, 0, 0, 58);
    sky.addColorStop(0, '#0e2444');
    sky.addColorStop(1, '#1e4a76');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 58);

    // Terrain base
    const ground = ctx.createLinearGradient(0, 54, 0, h);
    if (hole.waterType === 'island') {
      ground.addColorStop(0, '#0e476e');
      ground.addColorStop(0.78, '#135c86');
      ground.addColorStop(1, '#173b2b');
    } else if (hole.theme === 'sonoma_oak') {
      ground.addColorStop(0, '#3a4d28');
      ground.addColorStop(1, '#2a4526');
    } else {
      ground.addColorStop(0, '#133723');
      ground.addColorStop(1, '#1a492f');
    }
    ctx.fillStyle = ground;
    ctx.fillRect(0, 54, w, h - 54);

    // Non-island water hazard polygons driven directly by hole waterBoxes
    if (hole.waterType !== 'island') {
      const boxes = getWaterBoxes(hole);
      for (const wz of boxes) {
        const x0 = (wz.xMax !== undefined && wz.xMax !== null && (wz.xMin === undefined || wz.xMin === null))
          ? -maxLat * 2.5
          : (wz.xMin ?? -maxLat * 2.5);
        const x1 = (wz.xMin !== undefined && wz.xMin !== null && (wz.xMax === undefined || wz.xMax === null))
          ? maxLat * 2.5
          : (wz.xMax ?? maxLat * 2.5);
        const y0 = wz.yMin ?? 0;
        const y1 = wz.yMax ?? maxY;
        const p1 = proj(x0, y0);
        const p2 = proj(x1, y0);
        const p3 = proj(x1, y1);
        const p4 = proj(x0, y1);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.fillStyle = 'rgba(18, 130, 162, 0.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Subtle water shimmer lines
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
        ctx.lineWidth = 1;
        for (let f = 0.25; f <= 0.75; f += 0.25) {
          const wy = y0 + (y1 - y0) * f;
          const r1 = proj(x0 + 4, wy);
          const r2 = proj(x1 - 4, wy);
          ctx.beginPath(); ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.stroke();
        }
      }
    }

    // Dense native grass / riparian creek ravines (drawn subtly beneath fairways/bunkers)
    if (Array.isArray(hole.nativeZones) && hole.nativeZones.length) {
      for (const nz of hole.nativeZones) {
        if (!nz || typeof nz !== 'object') continue;
        const p1 = proj(nz.xMin, nz.yMin);
        const p2 = proj(nz.xMax, nz.yMin);
        const p3 = proj(nz.xMax, nz.yMax);
        const p4 = proj(nz.xMin, nz.yMax);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.fillStyle = nz.kind === 'riparian_creek'
          ? 'rgba(34, 52, 24, 0.72)'
          : nz.kind === 'dense_grass'
            ? 'rgba(72, 74, 34, 0.52)'
            : 'rgba(42, 58, 28, 0.58)';
        ctx.fill();
        if (nz.kind === 'riparian_creek') {
          const midX = (nz.xMin + nz.xMax) * 0.5;
          const cStart = proj(midX, nz.yMin + 4);
          const cEnd = proj(midX, nz.yMax - 4);
          ctx.save();
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(cStart.x, cStart.y); ctx.lineTo(cEnd.x, cEnd.y); ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Tee chute (island / front_carry)
    if (hole.waterType === 'island' || hole.waterType === 'front_carry') {
      const chute = hole.teeChute || { cx: 0, cy: 12, rx: 16, ry: 26 };
      drawEllipseProj(chute.cx, chute.cy, chute.rx, chute.ry, '#226540', '#38915f');
    }

    // Fairways + mowing stripes
    for (const fw of hole.fairways || []) {
      drawEllipseProj(fw.cx, fw.cy, fw.rx, fw.ry, '#267849', '#3aa469');
      drawEllipseProj(fw.cx, fw.cy, fw.rx * 0.72, fw.ry * 0.72, 'rgba(52, 211, 153, 0.08)', null);
    }

    // 100y / 150y / 200y fairway yardage dots on longer holes
    if ((hole.yds || 0) >= 280) {
      for (const mk of [
        { dist: 100, col: '#f87171' },
        { dist: 150, col: '#f8fafc' },
        { dist: 200, col: '#facc15' },
      ]) {
        const my = hole.green.cy - mk.dist;
        if (my > 25 && my < hole.yds - 25) {
          const mp = proj(0, my, 0);
          ctx.fillStyle = mk.col;
          ctx.beginPath(); ctx.arc(mp.x, mp.y, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Bunkers
    for (const b of hole.bunkers || []) {
      drawEllipseProj(b.cx, b.cy, b.rx, b.ry, '#e7d3a2', '#b59a60');
    }

    // Real OSM landmarks (fences, bridges, ranch barns, clubhouses & twin farm silos)
    if (Array.isArray(hole.landmarks) && hole.landmarks.length > 0) {
      const drawOrientedBox25D = (cx, cy, bw, bd, rotDeg, fill, stroke) => {
        const rad = ((Number(rotDeg) || 0) * Math.PI) / 180;
        const c = Math.cos(rad);
        const s = Math.sin(rad);
        const hw = (bw || 8) * 0.5;
        const hd = (bd || 8) * 0.5;
        const corners = [
          [-hw, -hd],
          [hw, -hd],
          [hw, hd],
          [-hw, hd],
        ].map(([lx, ly]) => proj(cx + lx * c - ly * s, cy + lx * s + ly * c, 0));
        ctx.beginPath();
        for (let i = 0; i < corners.length; i += 1) {
          if (i === 0) ctx.moveTo(corners[i].x, corners[i].y);
          else ctx.lineTo(corners[i].x, corners[i].y);
        }
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
        return corners;
      };

      for (const lm of hole.landmarks) {
        if (!lm || typeof lm !== 'object') continue;
        if (lm.type === 'fence' && Number.isFinite(lm.x1) && Number.isFinite(lm.y1) && Number.isFinite(lm.x2) && Number.isFinite(lm.y2)) {
          const pA = proj(lm.x1, lm.y1, 0);
          const pB = proj(lm.x2, lm.y2, 0);
          ctx.strokeStyle = lm.color || '#a17c56';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
          // Fence post ticks
          const segs = 6;
          for (let i = 0; i <= segs; i += 1) {
            const u = i / segs;
            const post = proj(lm.x1 + (lm.x2 - lm.x1) * u, lm.y1 + (lm.y2 - lm.y1) * u, 0);
            ctx.beginPath(); ctx.moveTo(post.x, post.y); ctx.lineTo(post.x, post.y - 4); ctx.stroke();
          }
        } else if (lm.type === 'bridge') {
          const corners = drawOrientedBox25D(lm.x, lm.y, lm.w || 4, lm.d || 10, lm.rotDeg || 0, lm.color || '#8b5e3c', '#d6b286');
          // Bridge guardrails along the long deck sides (0->3 and 1->2)
          ctx.strokeStyle = '#e6ccb2';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(corners[0].x, corners[0].y); ctx.lineTo(corners[3].x, corners[3].y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(corners[1].x, corners[1].y); ctx.lineTo(corners[2].x, corners[2].y); ctx.stroke();
        } else if (lm.type === 'barn') {
          drawOrientedBox25D(lm.x, lm.y, lm.w || 12, lm.d || 16, lm.rotDeg || 0, lm.color || '#8f3a2e', '#e2c5b8');
          const rad = ((Number(lm.rotDeg) || 0) * Math.PI) / 180;
          const hd = ((lm.d || 16) * 0.45);
          const rA = proj(lm.x - Math.sin(rad) * hd, lm.y + Math.cos(rad) * hd, (lm.h || 7.5) * 3);
          const rB = proj(lm.x + Math.sin(rad) * hd, lm.y - Math.cos(rad) * hd, (lm.h || 7.5) * 3);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(rA.x, rA.y); ctx.lineTo(rB.x, rB.y); ctx.stroke();
        } else if (lm.type === 'house') {
          drawOrientedBox25D(lm.x, lm.y, lm.w || 12, lm.d || 10, lm.rotDeg || 0, lm.color || '#d6cfc2', '#94a3b8');
          const rad = ((Number(lm.rotDeg) || 0) * Math.PI) / 180;
          const hw = ((lm.w || 12) * 0.42);
          const rA = proj(lm.x - Math.cos(rad) * hw, lm.y - Math.sin(rad) * hw, (lm.h || 5.3) * 2.4);
          const rB = proj(lm.x + Math.cos(rad) * hw, lm.y + Math.sin(rad) * hw, (lm.h || 5.3) * 2.4);
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(rA.x, rA.y); ctx.lineTo(rB.x, rB.y); ctx.stroke();
        } else if (lm.type === 'clubhouse') {
          drawOrientedBox25D(lm.x, lm.y, lm.w || 26, lm.d || 16, lm.rotDeg || 0, '#b45309', '#fef3c7');
          drawOrientedBox25D(lm.x, lm.y, (lm.w || 26) * 0.78, (lm.d || 16) * 0.72, lm.rotDeg || 0, '#9a3412', '#fde68a');
          const cPt = proj(lm.x, lm.y, (lm.h || 8.5) * 3);
          ctx.fillStyle = '#fef3c7';
          ctx.font = 'bold 9px system-ui, sans-serif';
          ctx.fillText(lm.label || 'Clubhouse', cPt.x - 24, cPt.y - 4, 90);
        } else if (lm.type === 'silo') {
          const base = proj(lm.x, lm.y, 0);
          const top = proj(lm.x, lm.y, (lm.h || 16) * 3.2);
          const bodyW = Math.max(5, Math.round((lm.r || 3.1) * 2.4 * base.scale));
          const halfW = bodyW * 0.5;
          const towerH = Math.max(12, base.y - top.y);
          // Ground shadow
          ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.beginPath();
          ctx.ellipse(base.x + halfW * 0.5, base.y + 1, halfW + 2, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
          // Cylindrical galvanized steel tower
          ctx.fillStyle = lm.color || '#cbd5e1';
          ctx.fillRect(base.x - halfW, base.y - towerH, bodyW, towerH);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1;
          ctx.strokeRect(base.x - halfW, base.y - towerH, bodyW, towerH);
          // Crisp metallic horizontal banding rings
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 0.9;
          for (let rf = 0.25; rf <= 0.75; rf += 0.25) {
            const ry = Math.round(base.y - towerH * rf);
            ctx.beginPath(); ctx.moveTo(base.x - halfW, ry); ctx.lineTo(base.x + halfW, ry); ctx.stroke();
          }
          // Silo dome cap
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.ellipse(base.x, base.y - towerH, halfW, Math.max(2.2, halfW * 0.55), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          if (lm.label && /Silo S|Farm Silos/i.test(lm.label)) {
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 8.5px system-ui, sans-serif';
            ctx.fillText(lm.label, base.x - 18, base.y - towerH - 5, 72);
          }
        }
      }
    }

    // Tee box marker dots across all tees for this hole (follows active Scramble player's tee)
    const teeOrigins = getAllTeeOrigins(hole);
    const activeTeeKey = (gameState.gameMode === 'scramble' && Array.isArray(gameState.players) && gameState.players.length)
      ? ((gameState.players[gameState.activePlayerIdx] || gameState.players[0])?.teePreset || gameState.teePreset)
      : gameState.teePreset;
    const activeResolvedTee = resolveTeePreset(gameState.courseId, activeTeeKey);
    for (const tee of teeOrigins) {
      const tp = proj(tee.x, tee.y, 0);
      const isAct = tee.id === activeResolvedTee;
      ctx.fillStyle = tee.color || '#f8fafc';
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, isAct ? 4.0 : 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isAct ? '#00e5ff' : 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = isAct ? 1.6 : 1.0;
      ctx.stroke();
    }

    // Green & gimme rings
    const gSurf = getGreenSurfaceEllipse(hole) || hole.green;
    drawEllipseProj(gSurf.cx, gSurf.cy, gSurf.rx, gSurf.ry, '#2ea463', '#86efac');
    drawEllipseProj(hole.green.cx, hole.green.cy, 8.3, 7.5, null, 'rgba(255,255,255,0.22)');
    if ((gameState.gimmeFt || 0) > 0) {
      const gimmeYds = gameState.gimmeFt / 3;
      drawEllipseProj(hole.green.cx, hole.green.cy, gimmeYds, gimmeYds * 0.92, 'rgba(16,185,129,0.24)', 'rgba(250,204,21,0.45)');
    }

    // Pin flagstick
    const pinPt = proj(hole.green.cx, hole.green.cy, 0);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.ellipse(pinPt.x, pinPt.y, 4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pinPt.x, pinPt.y); ctx.lineTo(pinPt.x, pinPt.y - 24); ctx.stroke();
    ctx.fillStyle = '#ef233c';
    ctx.beginPath();
    ctx.moveTo(pinPt.x, pinPt.y - 24);
    ctx.lineTo(pinPt.x + (hole.windVecX >= 0 ? 12 : -12), pinPt.y - 19);
    ctx.lineTo(pinPt.x, pinPt.y - 15);
    ctx.closePath();
    ctx.fill();

    // Aim sightline
    const ball = gameState.ballPos || { x: 0, y: 0 };
    const bPt = proj(ball.x, ball.y, 0);
    if (gameState.lie !== 'holed') {
      const rem = Math.hypot(hole.green.cx - ball.x, hole.green.cy - ball.y);
      const baseB = (hole.shapeChallenge && gameState.lie === 'tee') ? 0 : Math.atan2(hole.green.cx - ball.x, hole.green.cy - ball.y);
      const aimRad = baseB + ((gameState.aimOffsetDeg || 0) * Math.PI) / 180;
      const aimEnd = proj(ball.x + Math.sin(aimRad) * rem, ball.y + Math.cos(aimRad) * rem, 0);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bPt.x, bPt.y); ctx.lineTo(aimEnd.x, aimEnd.y); ctx.stroke();
      ctx.restore();
    }

    // Animated last flight arc on current hole
    const fl = gameState.lastFlight;
    if (fl && fl.from && fl.to && (fl.holeIdx === undefined || fl.holeIdx === gameState.holeIdx)) {
      const tMax = Math.max(0.05, Math.min(1, Number(animProgress) || 1));
      const steps = 28;
      const apexFt = fl.apexFt !== null && fl.apexFt !== undefined ? Number(fl.apexFt) : 45;

      ctx.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const u = (i / steps) * tMax;
        const sx = fl.from.x + (fl.to.x - fl.from.x) * u;
        const sy = fl.from.y + (fl.to.y - fl.from.y) * u;
        const p = proj(sx, sy, 0);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      let tipPt = bPt;
      for (let i = 0; i <= steps; i += 1) {
        const u = (i / steps) * tMax;
        const sx = fl.from.x + (fl.to.x - fl.from.x) * u;
        const sy = fl.from.y + (fl.to.y - fl.from.y) * u;
        const sz = apexFt > 0 ? (4 * apexFt * u * (1 - u)) : 0;
        const p = proj(sx, sy, sz);
        tipPt = p;
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = fl.outcome === 'water' ? '#fb7185' : '#00e5ff';
      ctx.lineWidth = 3;
      ctx.stroke();

      if (fl.outcome === 'water' && tMax >= 0.96) {
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(tipPt.x, tipPt.y, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(tipPt.x, tipPt.y, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bPt.x, bPt.y, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (fl.outcome === 'water') {
        ctx.fillStyle = '#fda4af';
        ctx.beginPath(); ctx.arc(tipPt.x, tipPt.y, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bPt.x, bPt.y, 4.0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(tipPt.x, tipPt.y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (gameState.lie !== 'holed') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(bPt.x, bPt.y, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // Broadcast HUD badge with wind vector arrow
    ctx.fillStyle = 'rgba(7, 13, 25, 0.80)';
    ctx.fillRect(10, 10, 266, 40);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 266, 40);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    ctx.fillText(`#${hole.num} ${hole.name} · Par ${hole.par}`, 18, 25, 212);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '10.5px monospace';
    const remTxt = gameState.lie === 'green' || gameState.remainingYds <= 15
      ? `${gameState.remainingFt ?? Math.round(gameState.remainingYds * 3)} ft`
      : `${gameState.remainingYds}y`;
    ctx.fillText(`${remTxt} left · ${hole.windLabel}`, 18, 41, 212);

    // Compact wind compass inside badge
    const wCx = 256;
    const wCy = 30;
    const wAng = Math.atan2(hole.windVecX || 0, -(hole.windVecY || 0));
    const wx2 = wCx + Math.sin(wAng) * 8;
    const wy2 = wCy - Math.cos(wAng) * 8;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(wCx, wCy, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(wCx - Math.sin(wAng) * 6, wCy + Math.cos(wAng) * 6); ctx.lineTo(wx2, wy2); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(wx2, wy2, 2.2, 0, Math.PI * 2); ctx.fill();

    return true;
  }

  const api = {
    LINKS_HOLES,
    COURSES,
    DEFAULT_COURSE_ID,
    TEE_PRESETS,
    GAME_MODES,
    CTP_HOLE_IDS,
    getCourses,
    getCourse,
    getCourseHoles,
    resolveTeePreset,
    getTeePresets,
    getHoleYardage,
    getPlayedYardage,
    getHoleSightPoints,
    getAllTeeOrigins,
    inNativeZone,
    classifyLandingLie,
    extractGameShot,
    getHoleTerrainHeightFt,
    getHoleTerrainSlope,
    computeTeeOrigin,
    createGolfGameStore,
    renderGolfHoleCanvas,
    setAirTempF,
    setRollGround,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined' && root) root.ShotLabGolfGame = api;
})(typeof window !== 'undefined' ? window : globalThis);

/**
 * Timber Creek Golf Course (18H Lakes/Oaks, Par 72) & Sun City Sierra Pines (9H, Par 36)
 * Sun City Roseville, CA — All 27 Real Holes for ShotLab Links Track A.
 * Aerial-verified against USGS orthophotos + OpenStreetMap Overpass geometry (EPSG:26910),
 * Lakes Nine ponds (H2,3,5,6,8,9), Oaks Nine dense Valley Oak woodlands (H10-18),
 * golden central preserve nativeZones, Timber Creek & Sierra Pines Clubhouses, and Sun City homes,
 * calibrated to the official 5-tee Timber Creek (6,488y) & 4-tee Sierra Pines (3,175y) Scorecards.
 *
 * UMD module: exposes `window.ShotLabCourses.timber_creek_golf_course` and `module.exports`.
 */
(function (root) {
  'use strict';

  const COURSE_META = {
  "id": "timber_creek_golf_course",
  "name": "Timber Creek Golf Course",
  "location": "Roseville, CA (Sun City)",
  "designer": "Billy Casper & Greg Nash (1995)",
  "altitudeFt": 180,
  "theme": "sonoma_oak",
  "par": 72,
  "frontPar": 36,
  "backPar": 36,
  "yds": 6488,
  "frontYds": 3240,
  "backYds": 3248,
  "tees": {
    "black": 6488,
    "blue": 6051,
    "gold": 5653,
    "red": 5204,
    "white": 4278
  },
  "teeMeta": {
    "black": {
      "id": "black",
      "label": "Black (Tips)",
      "shortLabel": "Black",
      "color": "#1e293b",
      "rating": 71.4,
      "slope": 129,
      "totalYds": 6488,
      "frontYds": 3240,
      "backYds": 3248
    },
    "blue": {
      "id": "blue",
      "label": "Blue (Champ)",
      "shortLabel": "Blue",
      "color": "#3b82f6",
      "rating": 69.7,
      "slope": 124,
      "totalYds": 6051,
      "frontYds": 2976,
      "backYds": 3075
    },
    "gold": {
      "id": "gold",
      "label": "Gold (Resort)",
      "shortLabel": "Gold",
      "color": "#f59e0b",
      "rating": 68.0,
      "slope": 118,
      "totalYds": 5653,
      "frontYds": 2763,
      "backYds": 2890
    },
    "red": {
      "id": "red",
      "label": "Red (Forward)",
      "shortLabel": "Red",
      "color": "#ef4444",
      "rating": 65.9,
      "slope": 114,
      "totalYds": 5204,
      "frontYds": 2556,
      "backYds": 2648
    },
    "white": {
      "id": "white",
      "label": "White (Short)",
      "shortLabel": "White",
      "color": "#f8fafc",
      "rating": 62.6,
      "slope": 106,
      "totalYds": 4278,
      "frontYds": 2094,
      "backYds": 2184
    },
    "kid": {
      "id": "kid",
      "label": "Kid 4\u20135 (40%)",
      "shortLabel": "Kid",
      "color": "#00e5ff",
      "scale": 0.4
    }
  },
  "stimp": 10.5,
  "projection": "EPSG:26910 (UTM Zone 10N)"
};

  const SIERRA_PINES_META = {
  "id": "sierra_pines_golf_course",
  "name": "Sierra Pines Golf Course",
  "location": "Roseville, CA (Sun City)",
  "designer": "Billy Casper & Greg Nash (1995)",
  "altitudeFt": 180,
  "theme": "sonoma_oak",
  "par": 36,
  "yds": 3175,
  "tees": {
    "black": 3175,
    "blue": 3010,
    "gold": 2825,
    "red": 2610
  },
  "teeMeta": {
    "black": {
      "id": "black",
      "label": "Black (Back)",
      "shortLabel": "Black",
      "color": "#1e293b",
      "rating": 35.0,
      "slope": 118,
      "totalYds": 3175
    },
    "blue": {
      "id": "blue",
      "label": "Blue (Club)",
      "shortLabel": "Blue",
      "color": "#3b82f6",
      "rating": 34.4,
      "slope": 115,
      "totalYds": 3010
    },
    "gold": {
      "id": "gold",
      "label": "Gold (Middle)",
      "shortLabel": "Gold",
      "color": "#f59e0b",
      "rating": 33.5,
      "slope": 111,
      "totalYds": 2825
    },
    "red": {
      "id": "red",
      "label": "Red (Forward)",
      "shortLabel": "Red",
      "color": "#ef4444",
      "rating": 34.5,
      "slope": 112,
      "totalYds": 2610
    },
    "kid": {
      "id": "kid",
      "label": "Kid 4\u20135 (40%)",
      "shortLabel": "Kid",
      "color": "#00e5ff",
      "scale": 0.4
    }
  },
  "stimp": 10.0,
  "projection": "EPSG:26910 (UTM Zone 10N)"
};

  const HOLES = [
  {
    "id": "tc_h01",
    "num": 1,
    "name": "Del Webb Opener",
    "par": 4,
    "yds": 360,
    "teeYardages": {
      "black": 360,
      "blue": 333,
      "gold": 317,
      "red": 279,
      "white": 257
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 78,
    "windLabel": "6 mph L\u2192R",
    "windVecX": 0.98,
    "windVecY": 0.2,
    "stimp": 10.5,
    "dropZone": {
      "x": 14.5,
      "y": 167.0
    },
    "subtitle": "360y \u00b7 Dry Lakes-Nine Opener \u00b7 Golden Native Preserve Right \u00b7 Sun City Homes Left",
    "green": {
      "cx": 0,
      "cy": 360,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -17.8,
        "cy": 362.8,
        "rx": 5.1,
        "ry": 7.3
      },
      {
        "cx": 19.9,
        "cy": 370.5,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 6.4,
        "cy": 259.8,
        "rx": 7.1,
        "ry": 7.8
      },
      {
        "cx": -1.1,
        "cy": 196.8,
        "rx": 5.1,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 14.5,
        "cy": 167.0,
        "rx": 15.5,
        "ry": 79.0
      },
      {
        "cx": 18.2,
        "cy": 282.0,
        "rx": 15.5,
        "ry": 74.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 35.2,
        "xMax": 78.0,
        "yMin": 60.0,
        "yMax": 340.0,
        "kind": "native_grass"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [
      {
        "id": "tc_h01_clubhouse",
        "type": "clubhouse",
        "x": 42.0,
        "y": -20.0,
        "w": 24.0,
        "d": 14.0,
        "h": 9.0,
        "rotDeg": -20,
        "label": "Timber Creek Clubhouse"
      },
      {
        "id": "tc_h01_fence_l",
        "type": "fence",
        "x1": -42.0,
        "y1": 55.0,
        "x2": -42.0,
        "y2": 325.0,
        "h": 1.8
      },
      {
        "id": "tc_h01_home_1",
        "type": "house",
        "x": -56.0,
        "y": 110.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e7e0d2",
        "roofColor": "#7c5840"
      },
      {
        "id": "tc_h01_home_2",
        "type": "house",
        "x": -56.0,
        "y": 215.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#dcd5c8",
        "roofColor": "#6b4c39"
      },
      {
        "id": "tc_h01_home_3",
        "type": "house",
        "x": -56.0,
        "y": 300.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e6ddd0",
        "roofColor": "#75523b"
      }
    ],
    "trees": [
      {
        "x": -33.8,
        "y": 27.1,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 42.9,
        "y": 27.7,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -37.6,
        "y": 48.3,
        "r": 4.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 34.7,
        "y": 44.8,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 31.6,
        "y": 65.1,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -24.7,
        "y": 85.1,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 45.8,
        "y": 93.6,
        "r": 4.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -28.2,
        "y": 112.0,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 50.3,
        "y": 109.3,
        "r": 3.4,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -25.9,
        "y": 138.8,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 52.5,
        "y": 137.1,
        "r": 4.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -18.0,
        "y": 154.4,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 55.1,
        "y": 159.5,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -21.0,
        "y": 175.8,
        "r": 3.6,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 55.6,
        "y": 180.9,
        "r": 3.8,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -16.8,
        "y": 200.7,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 57.0,
        "y": 200.2,
        "r": 3.9,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -25.8,
        "y": 224.4,
        "r": 3.9,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 48.9,
        "y": 224.4,
        "r": 3.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -23.6,
        "y": 249.7,
        "r": 3.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 57.0,
        "y": 238.1,
        "r": 4.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -21.4,
        "y": 264.3,
        "r": 3.6,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 54.4,
        "y": 261.8,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -22.2,
        "y": 283.8,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 48.6,
        "y": 282.6,
        "r": 4.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -23.0,
        "y": 314.7,
        "r": 3.9,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 49.8,
        "y": 309.8,
        "r": 3.8,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -23.3,
        "y": 333.7,
        "r": 3.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 56.7,
        "y": 326.3,
        "r": 3.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 61.5,
        "y": 350.7,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -35.8,
        "y": 374.9,
        "r": 3.0,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 36.5,
        "y": 375.1,
        "r": 4.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -42.2,
        "y": 37.1,
        "r": 3.5,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 47.0,
        "y": 38.2,
        "r": 3.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -52.5,
        "y": 60.6,
        "r": 3.5,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 54.1,
        "y": 55.4,
        "r": 4.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -47.7,
        "y": 75.5,
        "r": 3.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 46.0,
        "y": 72.7,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -24.7,
        "y": 375.4,
        "r": 3.6,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -18.0,
        "y": 386.7,
        "r": 3.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -7.2,
        "y": 393.8,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 6.9,
        "y": 399.2,
        "r": 3.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 17.3,
        "y": 387.6,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 33.1,
        "y": 382.3,
        "r": 3.6,
        "h": 10.2,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h02",
    "num": 2,
    "name": "Kaseberg Reach",
    "par": 5,
    "yds": 477,
    "teeYardages": {
      "black": 477,
      "blue": 439,
      "gold": 423,
      "red": 409,
      "white": 369
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 89,
    "windLabel": "7 mph L\u2192R",
    "windVecX": 1.0,
    "windVecY": 0.02,
    "stimp": 10.5,
    "dropZone": {
      "x": 9.1,
      "y": 147.0
    },
    "subtitle": "477y \u00b7 Reachable Par 5 \u00b7 Golden Preserve Right \u00b7 Pond Guarding Approach Left",
    "green": {
      "cx": 0,
      "cy": 477,
      "rx": 15.2,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 11.8,
        "cy": 466.6,
        "rx": 8.1,
        "ry": 6.7
      },
      {
        "cx": -5.0,
        "cy": 419.7,
        "rx": 5.9,
        "ry": 6.3
      }
    ],
    "fairways": [
      {
        "cx": 9.1,
        "cy": 147.0,
        "rx": 15.5,
        "ry": 69.0
      },
      {
        "cx": 1.7,
        "cy": 277.0,
        "rx": 18.2,
        "ry": 92.0
      },
      {
        "cx": -14.9,
        "cy": 407.0,
        "rx": 16.0,
        "ry": 69.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 35.5,
      "xMax": 61.5,
      "yMin": 304.5,
      "yMax": 372.3
    },
    "waterZones": [
      {
        "xMin": 35.5,
        "xMax": 61.5,
        "yMin": 304.5,
        "yMax": 372.3
      },
      {
        "xMin": 2.9,
        "xMax": 22.3,
        "yMin": 370.8,
        "yMax": 457.9
      }
    ],
    "nativeZones": [
      {
        "xMin": 30.0,
        "xMax": 82.0,
        "yMin": 80.0,
        "yMax": 303.0,
        "kind": "native_grass"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [
      {
        "id": "tc_h02_home_1",
        "type": "house",
        "x": -56.0,
        "y": 145.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e4dcd0",
        "roofColor": "#75523c"
      },
      {
        "id": "tc_h02_home_2",
        "type": "house",
        "x": -56.0,
        "y": 285.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#dbd4c7",
        "roofColor": "#6b4c39"
      }
    ],
    "trees": [
      {
        "x": -30.6,
        "y": 24.9,
        "r": 4.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 41.4,
        "y": 26.9,
        "r": 4.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -35.0,
        "y": 49.4,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 38.0,
        "y": 41.1,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -35.2,
        "y": 70.2,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 29.9,
        "y": 71.3,
        "r": 4.0,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -31.3,
        "y": 89.4,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 52.5,
        "y": 91.1,
        "r": 3.5,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -28.6,
        "y": 111.8,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 52.6,
        "y": 117.3,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -34.4,
        "y": 135.8,
        "r": 3.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 52.6,
        "y": 133.7,
        "r": 3.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -25.9,
        "y": 154.3,
        "r": 4.3,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 48.1,
        "y": 158.0,
        "r": 4.0,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -30.8,
        "y": 178.4,
        "r": 4.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 40.1,
        "y": 173.9,
        "r": 3.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -27.5,
        "y": 199.3,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 48.6,
        "y": 195.0,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -31.3,
        "y": 221.0,
        "r": 3.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 48.7,
        "y": 218.2,
        "r": 3.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 243.4,
        "r": 3.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 44.6,
        "y": 248.4,
        "r": 3.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -33.7,
        "y": 267.6,
        "r": 4.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 261.1,
        "r": 4.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -30.8,
        "y": 288.6,
        "r": 3.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 38.0,
        "y": 283.8,
        "r": 3.6,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -35.5,
        "y": 309.1,
        "r": 4.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -32.9,
        "y": 333.9,
        "r": 4.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -35.0,
        "y": 352.3,
        "r": 3.9,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -53.3,
        "y": 378.0,
        "r": 3.8,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -45.1,
        "y": 396.1,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -53.1,
        "y": 414.9,
        "r": 3.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -58.4,
        "y": 447.1,
        "r": 3.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -51.6,
        "y": 468.5,
        "r": 3.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 27.8,
        "y": 461.6,
        "r": 3.5,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -36.7,
        "y": 485.0,
        "r": 3.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 30.8,
        "y": 491.6,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -49.4,
        "y": 38.8,
        "r": 3.7,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 42.8,
        "y": 34.9,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -24.7,
        "y": 492.4,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -16.5,
        "y": 501.4,
        "r": 4.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -7.4,
        "y": 511.9,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 6.9,
        "y": 516.3,
        "r": 3.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 15.5,
        "y": 501.9,
        "r": 3.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 33.1,
        "y": 499.3,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h03",
    "num": 3,
    "name": "Twin Lakes Turn",
    "par": 4,
    "yds": 367,
    "teeYardages": {
      "black": 367,
      "blue": 326,
      "gold": 305,
      "red": 282,
      "white": 236
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 25,
    "windLabel": "7 mph Helping",
    "windVecX": 0.42,
    "windVecY": 0.91,
    "stimp": 10.5,
    "dropZone": {
      "x": 19.8,
      "y": 187.0
    },
    "subtitle": "367y \u00b7 Northbound Dogleg Right \u00b7 Twin Ponds Pinching Approach Right",
    "green": {
      "cx": 0,
      "cy": 367,
      "rx": 18.0,
      "ry": 16.4
    },
    "bunkers": [
      {
        "cx": 1.4,
        "cy": 388.4,
        "rx": 5.9,
        "ry": 6.4
      },
      {
        "cx": 20.1,
        "cy": 377.4,
        "rx": 6.2,
        "ry": 6.8
      },
      {
        "cx": -9.5,
        "cy": 260.1,
        "rx": 5.0,
        "ry": 4.9
      },
      {
        "cx": -14.3,
        "cy": 242.8,
        "rx": 6.5,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 19.8,
        "cy": 187.0,
        "rx": 17.8,
        "ry": 69.0
      },
      {
        "cx": 8.2,
        "cy": 292.0,
        "rx": 15.5,
        "ry": 74.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 25.5,
      "xMax": 36.2,
      "yMin": 300.7,
      "yMax": 350.5
    },
    "waterZones": [
      {
        "xMin": 25.5,
        "xMax": 36.2,
        "yMin": 300.7,
        "yMax": 350.5
      },
      {
        "xMin": -42.9,
        "xMax": -20.6,
        "yMin": 312.4,
        "yMax": 364.9
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -41.3,
        "y": 22.7,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 39.8,
        "y": 26.0,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -32.4,
        "y": 50.6,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 41.3,
        "y": 49.4,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -31.0,
        "y": 72.4,
        "r": 3.6,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 33.4,
        "y": 71.9,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -39.2,
        "y": 88.7,
        "r": 3.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 87.5,
        "r": 4.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -17.3,
        "y": 109.3,
        "r": 4.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 59.7,
        "y": 116.9,
        "r": 3.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -20.4,
        "y": 130.0,
        "r": 4.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 53.4,
        "y": 132.9,
        "r": 3.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -17.8,
        "y": 161.4,
        "r": 3.0,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 59.8,
        "y": 157.4,
        "r": 3.0,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -11.8,
        "y": 178.9,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 58.8,
        "y": 183.1,
        "r": 3.4,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -18.3,
        "y": 196.1,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 60.9,
        "y": 196.1,
        "r": 4.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -22.9,
        "y": 223.8,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 54.5,
        "y": 226.3,
        "r": 4.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 51.7,
        "y": 249.6,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -27.0,
        "y": 270.0,
        "r": 3.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 43.9,
        "y": 266.9,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -30.6,
        "y": 286.3,
        "r": 3.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 40.1,
        "y": 292.3,
        "r": 3.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -21.8,
        "y": 306.5,
        "r": 3.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 42.7,
        "y": 309.3,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 49.1,
        "y": 351.1,
        "r": 3.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -42.2,
        "y": 374.7,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 38.6,
        "y": 376.9,
        "r": 3.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -49.4,
        "y": 31.1,
        "r": 4.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 48.5,
        "y": 33.4,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -52.7,
        "y": 50.8,
        "r": 3.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 43.5,
        "y": 61.7,
        "r": 3.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -42.8,
        "y": 81.1,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 49.0,
        "y": 82.2,
        "r": 4.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -45.4,
        "y": 95.2,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 41.9,
        "y": 98.5,
        "r": 4.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -25.7,
        "y": 383.1,
        "r": 3.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -20.4,
        "y": 397.2,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -6.3,
        "y": 396.9,
        "r": 4.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 5.5,
        "y": 398.5,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 20.5,
        "y": 399.8,
        "r": 3.0,
        "h": 11.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h04",
    "num": 4,
    "name": "Preserve Short",
    "par": 3,
    "yds": 151,
    "teeYardages": {
      "black": 151,
      "blue": 137,
      "gold": 111,
      "red": 93,
      "white": 93
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 286,
    "windLabel": "6 mph R\u2192L",
    "windVecX": -0.96,
    "windVecY": 0.28,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 118.5
    },
    "subtitle": "151y \u00b7 Dry Parkland Par 3 \u00b7 Mature Valley Oaks & Greenside Bunkers",
    "green": {
      "cx": 0,
      "cy": 151,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -11.4,
        "cy": 169.9,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 22.9,
        "cy": 159.3,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 15.2,
        "cy": 123.3,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 118.5,
        "rx": 14.0,
        "ry": 18.8
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -38.1,
        "y": 20.5,
        "r": 3.5,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 38.3,
        "y": 25.2,
        "r": 3.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -29.9,
        "y": 45.7,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 39.7,
        "r": 3.6,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -40.9,
        "y": 50.6,
        "r": 3.1,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 36.9,
        "y": 60.6,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 70.1,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 35.9,
        "y": 77.9,
        "r": 3.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -34.9,
        "y": 82.9,
        "r": 4.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 34.7,
        "y": 92.6,
        "r": 4.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -35.3,
        "y": 106.1,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 36.2,
        "y": 102.1,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -38.6,
        "y": 120.5,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 39.3,
        "y": 120.8,
        "r": 3.4,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -35.6,
        "y": 137.3,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 31.5,
        "y": 138.3,
        "r": 3.5,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 156.9,
        "r": 3.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 41.0,
        "y": 149.2,
        "r": 4.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -43.4,
        "y": 172.5,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 42.1,
        "y": 168.4,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -44.7,
        "y": 35.9,
        "r": 3.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 43.4,
        "y": 35.2,
        "r": 4.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 53.9,
        "y": 47.5,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -49.4,
        "y": 65.5,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 44.1,
        "y": 69.1,
        "r": 4.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -30.7,
        "y": 170.2,
        "r": 3.5,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -8.3,
        "y": 190.2,
        "r": 3.6,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 6.0,
        "y": 185.2,
        "r": 3.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 16.6,
        "y": 177.5,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h05",
    "num": 5,
    "name": "Lakeside Long",
    "par": 5,
    "yds": 523,
    "teeYardages": {
      "black": 523,
      "blue": 505,
      "gold": 473,
      "red": 441,
      "white": 302
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 322,
    "windLabel": "8 mph Helping",
    "windVecX": -0.62,
    "windVecY": 0.78,
    "stimp": 10.5,
    "dropZone": {
      "x": 2.0,
      "y": 187.0
    },
    "subtitle": "523y \u00b7 Long Eastbound Par 5 \u00b7 Pond Guarding Layup Left \u00b7 Native Grasslands Right",
    "green": {
      "cx": 0,
      "cy": 523,
      "rx": 13.4,
      "ry": 14.8
    },
    "bunkers": [
      {
        "cx": -9.3,
        "cy": 540.1,
        "rx": 4.6,
        "ry": 5.1
      },
      {
        "cx": -23.4,
        "cy": 525.2,
        "rx": 4.5,
        "ry": 5.6
      },
      {
        "cx": 21.2,
        "cy": 538.6,
        "rx": 8.0,
        "ry": 6.6
      },
      {
        "cx": 29.6,
        "cy": 526.0,
        "rx": 5.4,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 2.0,
        "cy": 187.0,
        "rx": 15.5,
        "ry": 79.0
      },
      {
        "cx": 11.8,
        "cy": 312.0,
        "rx": 16.0,
        "ry": 84.0
      },
      {
        "cx": -12.1,
        "cy": 437.0,
        "rx": 21.2,
        "ry": 79.0
      }
    ],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -40.0,
      "xMax": -12.7,
      "yMin": 267.8,
      "yMax": 356.2
    },
    "waterZones": [
      {
        "xMin": -40.0,
        "xMax": -12.7,
        "yMin": 267.8,
        "yMax": 356.2
      }
    ],
    "nativeZones": [
      {
        "xMin": 30.0,
        "xMax": 82.0,
        "yMin": 90.0,
        "yMax": 470.0,
        "kind": "native_grass"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [],
    "trees": [
      {
        "x": -34.9,
        "y": 18.3,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 36.8,
        "y": 24.3,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -41.3,
        "y": 40.8,
        "r": 4.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 34.0,
        "y": 42.0,
        "r": 3.4,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -36.7,
        "y": 64.8,
        "r": 4.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 40.5,
        "y": 73.2,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -36.8,
        "y": 87.5,
        "r": 3.3,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 92.3,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -31.5,
        "y": 116.4,
        "r": 3.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 32.3,
        "y": 116.3,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -29.3,
        "y": 130.3,
        "r": 3.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 131.3,
        "r": 4.4,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 151.6,
        "r": 3.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 156.2,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -38.4,
        "y": 179.8,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 40.7,
        "y": 177.5,
        "r": 3.6,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -36.6,
        "y": 201.6,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 43.8,
        "y": 198.4,
        "r": 4.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -28.9,
        "y": 217.2,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 38.3,
        "y": 218.5,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -40.8,
        "y": 247.1,
        "r": 3.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 36.0,
        "y": 243.6,
        "r": 3.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 37.1,
        "y": 260.1,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 41.8,
        "y": 282.3,
        "r": 3.4,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 44.7,
        "y": 310.2,
        "r": 4.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 47.3,
        "y": 333.5,
        "r": 3.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": 357.0,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 52.9,
        "y": 376.7,
        "r": 3.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 44.9,
        "y": 393.7,
        "r": 4.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -57.7,
        "y": 423.2,
        "r": 4.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 27.0,
        "y": 419.9,
        "r": 3.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -46.8,
        "y": 446.8,
        "r": 3.7,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 438.1,
        "r": 3.5,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -48.4,
        "y": 467.5,
        "r": 3.9,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 30.0,
        "y": 461.3,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -59.1,
        "y": 480.2,
        "r": 3.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 33.6,
        "y": 491.2,
        "r": 3.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -58.4,
        "y": 511.6,
        "r": 3.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 503.4,
        "r": 4.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -28.2,
        "y": 540.6,
        "r": 3.6,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -20.9,
        "y": 554.0,
        "r": 3.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -6.8,
        "y": 555.1,
        "r": 3.7,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 6.7,
        "y": 561.1,
        "r": 4.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 19.4,
        "y": 554.0,
        "r": 4.3,
        "h": 10.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h06",
    "num": 6,
    "name": "Water's Edge",
    "par": 3,
    "yds": 123,
    "teeYardages": {
      "black": 123,
      "blue": 106,
      "gold": 99,
      "red": 84,
      "white": 84
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 336,
    "windLabel": "7 mph Helping",
    "windVecX": -0.4,
    "windVecY": 0.91,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 68.0
    },
    "subtitle": "123y \u00b7 Signature Wedge Par 3 \u00b7 Lake Hugging Right Edge & Guarded Green",
    "green": {
      "cx": 0,
      "cy": 123,
      "rx": 18.0,
      "ry": 11.8
    },
    "bunkers": [
      {
        "cx": -34.3,
        "cy": 117.0,
        "rx": 4.5,
        "ry": 5.3
      }
    ],
    "fairways": [],
    "waterType": "creek",
    "waterZone": {
      "xMin": -22.4,
      "xMax": 33.6,
      "yMin": 84.7,
      "yMax": 108.6
    },
    "waterZones": [
      {
        "xMin": -22.4,
        "xMax": 33.6,
        "yMin": 84.7,
        "yMax": 108.6
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -31.6,
        "y": 28.1,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 35.3,
        "y": 23.5,
        "r": 3.7,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 36.0,
        "r": 4.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 37.3,
        "y": 44.3,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -32.6,
        "y": 55.0,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 30.0,
        "y": 61.8,
        "r": 4.0,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -35.7,
        "y": 68.8,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 42.4,
        "y": 70.7,
        "r": 3.3,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -32.1,
        "y": 90.0,
        "r": 3.5,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 39.9,
        "y": 91.9,
        "r": 3.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -41.2,
        "y": 106.5,
        "r": 4.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 42.8,
        "y": 100.5,
        "r": 4.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 122.7,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 39.6,
        "y": 119.6,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -31.2,
        "y": 138.2,
        "r": 3.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 32.0,
        "y": 132.7,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -50.8,
        "y": 32.4,
        "r": 4.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 54.0,
        "y": 33.5,
        "r": 4.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -43.9,
        "y": 48.0,
        "r": 4.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 42.1,
        "y": 54.5,
        "r": 4.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -50.0,
        "y": 70.3,
        "r": 3.5,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 47.6,
        "y": 64.1,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -54.6,
        "y": 84.8,
        "r": 4.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -47.8,
        "y": 100.0,
        "r": 3.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -35.4,
        "y": 145.1,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -21.3,
        "y": 154.5,
        "r": 3.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -6.7,
        "y": 154.4,
        "r": 3.5,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 6.7,
        "y": 161.2,
        "r": 4.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 19.8,
        "y": 154.8,
        "r": 3.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 26.6,
        "y": 141.0,
        "r": 4.3,
        "h": 13.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h07",
    "num": 7,
    "name": "Sun City Stretch",
    "par": 4,
    "yds": 464,
    "teeYardages": {
      "black": 464,
      "blue": 411,
      "gold": 380,
      "red": 362,
      "white": 256
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 264,
    "windLabel": "7 mph R\u2192L",
    "windVecX": -1.0,
    "windVecY": -0.1,
    "stimp": 10.5,
    "dropZone": {
      "x": -31.7,
      "y": 237.0
    },
    "subtitle": "464y \u00b7 Dry Challenging Par 4 \u00b7 Longest Two-Shotter on Front Nine \u00b7 Oak-Lined Corridor",
    "green": {
      "cx": 0,
      "cy": 464,
      "rx": 16.4,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -23.0,
        "cy": 465.5,
        "rx": 4.5,
        "ry": 7.8
      },
      {
        "cx": 13.7,
        "cy": 372.7,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": -2.3,
        "cy": 362.4,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": 6.4,
        "cy": 355.1,
        "rx": 4.5,
        "ry": 4.0
      }
    ],
    "fairways": [
      {
        "cx": -31.7,
        "cy": 237.0,
        "rx": 16.4,
        "ry": 89.0
      },
      {
        "cx": -27.9,
        "cy": 372.0,
        "rx": 15.5,
        "ry": 84.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [
      {
        "id": "tc_h07_fence_l",
        "type": "fence",
        "x1": -50.0,
        "y1": 75.0,
        "x2": -50.0,
        "y2": 420.0,
        "h": 1.8
      },
      {
        "id": "tc_h07_home_1",
        "type": "house",
        "x": -62.0,
        "y": 140.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e6dfd1",
        "roofColor": "#77543e"
      },
      {
        "id": "tc_h07_home_2",
        "type": "house",
        "x": -62.0,
        "y": 270.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#ded6c9",
        "roofColor": "#6a4c38"
      },
      {
        "id": "tc_h07_home_3",
        "type": "house",
        "x": -62.0,
        "y": 385.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e8e1d5",
        "roofColor": "#7d5941"
      }
    ],
    "trees": [
      {
        "x": -42.4,
        "y": 25.9,
        "r": 3.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 22.6,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -36.2,
        "y": 43.1,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 40.6,
        "y": 46.6,
        "r": 3.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -42.4,
        "y": 69.2,
        "r": 4.4,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 33.6,
        "y": 62.4,
        "r": 4.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -34.5,
        "y": 86.2,
        "r": 3.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 31.7,
        "y": 85.1,
        "r": 3.9,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -30.7,
        "y": 111.5,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 35.6,
        "y": 115.6,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -37.1,
        "y": 130.7,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 32.2,
        "y": 129.7,
        "r": 4.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -61.9,
        "y": 153.8,
        "r": 3.7,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 8.1,
        "y": 155.0,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -67.8,
        "y": 180.7,
        "r": 3.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 7.5,
        "y": 184.0,
        "r": 3.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -71.7,
        "y": 195.1,
        "r": 3.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 11.6,
        "y": 200.6,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -65.6,
        "y": 222.7,
        "r": 3.6,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 7.1,
        "y": 222.6,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -65.8,
        "y": 249.6,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 6.5,
        "y": 240.5,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -73.5,
        "y": 266.1,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -67.1,
        "y": 291.2,
        "r": 4.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -69.8,
        "y": 304.7,
        "r": 3.6,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 4.3,
        "y": 311.8,
        "r": 4.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -66.2,
        "y": 336.0,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 9.2,
        "y": 337.8,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -62.2,
        "y": 358.4,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 2.3,
        "y": 381.0,
        "r": 3.5,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -68.5,
        "y": 403.3,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 7.9,
        "y": 402.0,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -66.6,
        "y": 420.0,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 14.0,
        "y": 415.8,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -64.8,
        "y": 440.4,
        "r": 3.4,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -34.7,
        "y": 465.0,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 32.9,
        "y": 467.1,
        "r": 3.1,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -29.9,
        "y": 482.9,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 30.9,
        "y": 480.7,
        "r": 3.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -19.1,
        "y": 492.4,
        "r": 3.7,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -7.3,
        "y": 498.2,
        "r": 3.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 6.5,
        "y": 501.0,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 18.0,
        "y": 492.7,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h08",
    "num": 8,
    "name": "Creekside Bend",
    "par": 4,
    "yds": 388,
    "teeYardages": {
      "black": 388,
      "blue": 354,
      "gold": 328,
      "red": 309,
      "white": 257
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 152,
    "windLabel": "7 mph Into",
    "windVecX": 0.48,
    "windVecY": -0.88,
    "stimp": 10.5,
    "dropZone": {
      "x": -25.5,
      "y": 177.0
    },
    "subtitle": "388y \u00b7 Westbound Dogleg Right \u00b7 Pond Framing Right Green Approach",
    "green": {
      "cx": 0,
      "cy": 388,
      "rx": 18.0,
      "ry": 15.9
    },
    "bunkers": [
      {
        "cx": -47.5,
        "cy": 249.2,
        "rx": 4.9,
        "ry": 5.0
      },
      {
        "cx": -51.9,
        "cy": 234.1,
        "rx": 4.5,
        "ry": 4.6
      }
    ],
    "fairways": [
      {
        "cx": -25.5,
        "cy": 177.0,
        "rx": 16.8,
        "ry": 79.0
      },
      {
        "cx": -30.2,
        "cy": 302.0,
        "rx": 16.6,
        "ry": 84.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -11.8,
      "xMax": 37.5,
      "yMin": 319.7,
      "yMax": 369.5
    },
    "waterZones": [
      {
        "xMin": -11.8,
        "xMax": 37.5,
        "yMin": 319.7,
        "yMax": 369.5
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -39.1,
        "y": 23.7,
        "r": 3.6,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 32.2,
        "y": 21.8,
        "r": 3.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -33.6,
        "y": 44.3,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 29.9,
        "y": 42.9,
        "r": 4.4,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -38.3,
        "y": 71.4,
        "r": 3.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 37.1,
        "y": 63.0,
        "r": 4.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -33.3,
        "y": 85.6,
        "r": 3.4,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 93.5,
        "r": 3.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -68.8,
        "y": 109.1,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 5.7,
        "y": 115.3,
        "r": 3.7,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -58.5,
        "y": 136.9,
        "r": 3.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -66.6,
        "y": 153.8,
        "r": 3.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 12.9,
        "y": 150.4,
        "r": 4.0,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -61.5,
        "y": 183.0,
        "r": 4.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 17.0,
        "y": 173.7,
        "r": 3.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -64.8,
        "y": 199.4,
        "r": 4.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 12.7,
        "y": 194.5,
        "r": 3.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -67.1,
        "y": 224.9,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 6.0,
        "y": 218.3,
        "r": 3.4,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -67.6,
        "y": 264.4,
        "r": 4.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 1.2,
        "y": 260.4,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -71.4,
        "y": 283.8,
        "r": 4.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 4.4,
        "y": 292.5,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -65.8,
        "y": 308.4,
        "r": 3.4,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -63.4,
        "y": 332.0,
        "r": 3.5,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -70.9,
        "y": 357.2,
        "r": 3.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -69.9,
        "y": 379.3,
        "r": 3.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -40.3,
        "y": 393.6,
        "r": 3.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 35.5,
        "y": 397.8,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -45.2,
        "y": 38.4,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 43.1,
        "y": 38.9,
        "r": 3.5,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -54.9,
        "y": 60.2,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 50.2,
        "y": 56.9,
        "r": 3.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -53.0,
        "y": 80.6,
        "r": 3.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 44.6,
        "y": 74.9,
        "r": 3.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -71.9,
        "y": 101.5,
        "r": 3.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 24.1,
        "y": 104.8,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -69.3,
        "y": 124.3,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 23.9,
        "y": 123.9,
        "r": 3.5,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -25.8,
        "y": 404.2,
        "r": 3.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -21.4,
        "y": 419.7,
        "r": 3.7,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -7.3,
        "y": 422.3,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 5.3,
        "y": 418.0,
        "r": 4.1,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 19.5,
        "y": 419.2,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 29.5,
        "y": 407.9,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h09",
    "num": 9,
    "name": "Clubhouse Lakes",
    "par": 4,
    "yds": 387,
    "teeYardages": {
      "black": 387,
      "blue": 365,
      "gold": 327,
      "red": 297,
      "white": 240
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 179,
    "windLabel": "8 mph Into",
    "windVecX": 0.02,
    "windVecY": -1.0,
    "stimp": 10.5,
    "dropZone": {
      "x": -12.1,
      "y": 207.0
    },
    "subtitle": "387y \u00b7 Signature Lakes-Nine Finisher \u00b7 Dual Lakes Guarding Green & Timber Creek Clubhouse",
    "green": {
      "cx": 0,
      "cy": 387,
      "rx": 14.7,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -19.7,
        "cy": 346.4,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -40.4,
        "cy": 353.0,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -12.1,
        "cy": 207.0,
        "rx": 18.5,
        "ry": 59.0
      },
      {
        "cx": -28.1,
        "cy": 307.0,
        "rx": 16.8,
        "ry": 79.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -40.7,
      "xMax": 8.5,
      "yMin": 100.7,
      "yMax": 136.3
    },
    "waterZones": [
      {
        "xMin": -40.7,
        "xMax": 8.5,
        "yMin": 100.7,
        "yMax": 136.3
      },
      {
        "xMin": -9.5,
        "xMax": 29.1,
        "yMin": 267.8,
        "yMax": 367.9
      }
    ],
    "nativeZones": [
      {
        "xMin": 32.0,
        "xMax": 82.0,
        "yMin": 65.0,
        "yMax": 335.0,
        "kind": "native_grass"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [
      {
        "id": "tc_h09_clubhouse",
        "type": "clubhouse",
        "x": -34.0,
        "y": 422.0,
        "w": 26.0,
        "d": 15.0,
        "h": 9.5,
        "rotDeg": 15,
        "label": "Timber Creek Clubhouse"
      }
    ],
    "trees": [
      {
        "x": -35.9,
        "y": 21.5,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 20.9,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -31.0,
        "y": 45.4,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 33.3,
        "y": 51.2,
        "r": 4.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -34.1,
        "y": 73.6,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 40.7,
        "y": 63.6,
        "r": 4.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -32.1,
        "y": 84.9,
        "r": 3.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 38.2,
        "y": 89.8,
        "r": 3.7,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 42.1,
        "y": 110.2,
        "r": 4.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 42.9,
        "y": 131.1,
        "r": 4.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -52.5,
        "y": 150.1,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 23.2,
        "y": 155.9,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -53.7,
        "y": 175.8,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 21.1,
        "y": 181.6,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -53.3,
        "y": 200.4,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 200.7,
        "r": 3.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -44.4,
        "y": 224.9,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 26.2,
        "y": 216.1,
        "r": 4.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -54.9,
        "y": 248.8,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 28.8,
        "y": 240.1,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -56.0,
        "y": 271.3,
        "r": 3.7,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 28.6,
        "y": 260.7,
        "r": 3.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -66.7,
        "y": 284.3,
        "r": 3.4,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -64.4,
        "y": 307.2,
        "r": 4.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -58.5,
        "y": 330.1,
        "r": 4.4,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -60.7,
        "y": 357.4,
        "r": 3.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -59.1,
        "y": 378.1,
        "r": 3.8,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -38.3,
        "y": 396.5,
        "r": 3.3,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 36.3,
        "y": 403.1,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -52.0,
        "y": 30.8,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 46.6,
        "y": 28.6,
        "r": 3.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -54.6,
        "y": 56.0,
        "r": 3.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 48.9,
        "y": 54.6,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -46.8,
        "y": 72.2,
        "r": 4.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 82.8,
        "r": 3.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -48.4,
        "y": 99.9,
        "r": 3.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 43.8,
        "y": 100.6,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -45.2,
        "y": 119.9,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -26.4,
        "y": 403.5,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -7.5,
        "y": 422.5,
        "r": 3.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 6.4,
        "y": 423.2,
        "r": 3.5,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 15.6,
        "y": 412.0,
        "r": 3.1,
        "h": 11.2,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h10",
    "num": 10,
    "name": "Oaks Nine Turn",
    "par": 4,
    "yds": 401,
    "teeYardages": {
      "black": 401,
      "blue": 383,
      "gold": 362,
      "red": 328,
      "white": 268
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 302,
    "windLabel": "6 mph R\u2192L",
    "windVecX": -0.84,
    "windVecY": 0.54,
    "stimp": 10.5,
    "dropZone": {
      "x": -31.4,
      "y": 182.0
    },
    "subtitle": "401y \u00b7 Dry Oaks-Nine Opener \u00b7 Driving Range Left \u00b7 Mature Oak Canopy Right",
    "green": {
      "cx": 0,
      "cy": 401,
      "rx": 14.5,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 12.3,
        "cy": 385.5,
        "rx": 5.7,
        "ry": 7.0
      },
      {
        "cx": -17.5,
        "cy": 410.9,
        "rx": 7.7,
        "ry": 7.8
      },
      {
        "cx": -3.7,
        "cy": 331.4,
        "rx": 7.4,
        "ry": 7.8
      },
      {
        "cx": -21.2,
        "cy": 283.2,
        "rx": 7.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -31.4,
        "cy": 182.0,
        "rx": 15.5,
        "ry": 84.0
      },
      {
        "cx": -34.5,
        "cy": 312.0,
        "rx": 15.5,
        "ry": 84.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [
      {
        "id": "tc_h10_clubhouse",
        "type": "clubhouse",
        "x": -40.0,
        "y": -18.0,
        "w": 24.0,
        "d": 14.0,
        "h": 9.0,
        "rotDeg": 12,
        "label": "Timber Creek Clubhouse"
      }
    ],
    "trees": [
      {
        "x": -32.7,
        "y": 19.3,
        "r": 4.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 43.2,
        "y": 20.1,
        "r": 3.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -42.5,
        "y": 44.5,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 36.6,
        "y": 45.5,
        "r": 4.0,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -30.0,
        "y": 59.8,
        "r": 4.3,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 30.2,
        "y": 60.3,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -30.9,
        "y": 78.3,
        "r": 3.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 41.4,
        "y": 80.2,
        "r": 4.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -71.9,
        "y": 108.2,
        "r": 3.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -73.4,
        "y": 120.3,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 2.7,
        "y": 120.3,
        "r": 4.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -70.9,
        "y": 148.5,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 10.4,
        "y": 142.6,
        "r": 4.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -61.5,
        "y": 164.2,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 7.5,
        "y": 168.0,
        "r": 3.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -73.0,
        "y": 183.0,
        "r": 4.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 3.5,
        "y": 182.0,
        "r": 3.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -73.4,
        "y": 205.4,
        "r": 3.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 5.3,
        "y": 208.8,
        "r": 3.6,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -65.1,
        "y": 224.6,
        "r": 3.5,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 8.5,
        "y": 221.9,
        "r": 3.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -72.4,
        "y": 244.2,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -66.1,
        "y": 269.0,
        "r": 3.3,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 10.5,
        "y": 260.0,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -71.7,
        "y": 287.7,
        "r": 3.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 7.1,
        "y": 280.3,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -74.6,
        "y": 299.8,
        "r": 3.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 0.6,
        "y": 300.5,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -70.9,
        "y": 324.9,
        "r": 4.4,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -70.8,
        "y": 345.4,
        "r": 3.5,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 2.6,
        "y": 342.5,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -67.8,
        "y": 365.2,
        "r": 3.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 4.2,
        "y": 360.2,
        "r": 4.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -77.2,
        "y": 379.8,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -34.1,
        "y": 408.0,
        "r": 4.4,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 401.7,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 426.7,
        "r": 3.9,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 31.1,
        "y": 419.7,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -49.3,
        "y": 34.9,
        "r": 3.6,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 43.9,
        "y": 31.0,
        "r": 3.6,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -42.1,
        "y": 58.1,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 52.2,
        "y": 54.7,
        "r": 3.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -46.1,
        "y": 74.8,
        "r": 4.4,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 54.6,
        "y": 76.3,
        "r": 3.1,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -73.6,
        "y": 99.7,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 16.2,
        "y": 99.0,
        "r": 3.9,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -82.4,
        "y": 119.4,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 22.0,
        "y": 109.4,
        "r": 3.6,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -18.4,
        "y": 428.3,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -6.2,
        "y": 430.2,
        "r": 3.7,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 5.0,
        "y": 429.6,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 16.2,
        "y": 426.9,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h11",
    "num": 11,
    "name": "Valley Oak Corridor",
    "par": 4,
    "yds": 430,
    "teeYardages": {
      "black": 430,
      "blue": 412,
      "gold": 361,
      "red": 329,
      "white": 303
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 140,
    "windLabel": "6 mph Into",
    "windVecX": 0.65,
    "windVecY": -0.76,
    "stimp": 10.5,
    "dropZone": {
      "x": -37.9,
      "y": 242.0
    },
    "subtitle": "430y \u00b7 Dry Westbound Par 4 \u00b7 Tight Valley Oak Avenue \u00b7 Bunkered Green",
    "green": {
      "cx": 0,
      "cy": 430,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -39.2,
        "cy": 406.8,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -58.8,
        "cy": 270.8,
        "rx": 5.0,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -37.9,
        "cy": 242.0,
        "rx": 15.5,
        "ry": 74.0
      },
      {
        "cx": -26.0,
        "cy": 352.0,
        "rx": 15.5,
        "ry": 74.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [
      {
        "id": "tc_h11_fence_l",
        "type": "fence",
        "x1": -56.0,
        "y1": 70.0,
        "x2": -56.0,
        "y2": 395.0,
        "h": 1.8
      },
      {
        "id": "tc_h11_home_1",
        "type": "house",
        "x": -68.0,
        "y": 155.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e5ddd0",
        "roofColor": "#77553e"
      },
      {
        "id": "tc_h11_home_2",
        "type": "house",
        "x": -68.0,
        "y": 310.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#ddd6c9",
        "roofColor": "#6c4d39"
      }
    ],
    "trees": [
      {
        "x": -43.4,
        "y": 29.1,
        "r": 3.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 41.7,
        "y": 19.2,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -39.9,
        "y": 45.7,
        "r": 4.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 39.9,
        "y": 41.8,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -39.8,
        "y": 62.1,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 60.9,
        "r": 4.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -29.8,
        "y": 89.6,
        "r": 3.4,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 88.6,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -39.2,
        "y": 105.8,
        "r": 3.4,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 32.0,
        "y": 106.2,
        "r": 3.8,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -34.8,
        "y": 121.4,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 31.5,
        "y": 128.6,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -37.5,
        "y": 146.1,
        "r": 3.0,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 140.5,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -79.2,
        "y": 168.5,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 2.3,
        "y": 158.8,
        "r": 4.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -80.6,
        "y": 178.2,
        "r": 4.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -5.6,
        "y": 189.1,
        "r": 4.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -77.7,
        "y": 203.6,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -8.2,
        "y": 201.0,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -68.5,
        "y": 222.6,
        "r": 4.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 226.1,
        "r": 3.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -74.6,
        "y": 245.3,
        "r": 3.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -7.0,
        "y": 245.7,
        "r": 3.3,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -79.3,
        "y": 269.9,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -79.3,
        "y": 283.3,
        "r": 3.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -5.6,
        "y": 281.2,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -0.0,
        "y": 309.4,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -67.7,
        "y": 323.8,
        "r": 3.6,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 11.8,
        "y": 318.8,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -61.7,
        "y": 341.0,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 17.3,
        "y": 345.4,
        "r": 4.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -60.6,
        "y": 360.6,
        "r": 4.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 10.1,
        "y": 369.3,
        "r": 4.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -63.9,
        "y": 382.0,
        "r": 3.5,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 16.4,
        "y": 389.8,
        "r": 3.7,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -68.6,
        "y": 399.0,
        "r": 4.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 5.4,
        "y": 400.9,
        "r": 4.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -57.2,
        "y": 419.4,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 445.1,
        "r": 4.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 34.3,
        "y": 440.4,
        "r": 4.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 54.4,
        "y": 34.0,
        "r": 4.3,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 53.3,
        "y": 48.9,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -45.4,
        "y": 70.6,
        "r": 3.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 54.9,
        "y": 74.8,
        "r": 3.6,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -47.0,
        "y": 90.2,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 45.0,
        "y": 96.5,
        "r": 4.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -42.4,
        "y": 118.9,
        "r": 3.4,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 47.2,
        "y": 111.5,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -28.6,
        "y": 447.9,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -17.9,
        "y": 456.5,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -8.3,
        "y": 468.9,
        "r": 3.7,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 7.0,
        "y": 469.7,
        "r": 3.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 17.4,
        "y": 457.8,
        "r": 4.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 28.3,
        "y": 449.1,
        "r": 3.5,
        "h": 9.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h12",
    "num": 12,
    "name": "Oak Grove Par 5",
    "par": 5,
    "yds": 471,
    "teeYardages": {
      "black": 471,
      "blue": 456,
      "gold": 435,
      "red": 420,
      "white": 314
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 206,
    "windLabel": "7 mph Into",
    "windVecX": -0.44,
    "windVecY": -0.9,
    "stimp": 10.5,
    "dropZone": {
      "x": -50.8,
      "y": 172.0
    },
    "subtitle": "471y \u00b7 Dry Dogleg Right Par 5 \u00b7 Dense Heritage Oak Woodlands Framing Both Sides",
    "green": {
      "cx": 0,
      "cy": 471,
      "rx": 12.0,
      "ry": 15.0
    },
    "bunkers": [
      {
        "cx": 17.5,
        "cy": 464.5,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": 6.5,
        "cy": 450.2,
        "rx": 5.2,
        "ry": 4.9
      },
      {
        "cx": -17.8,
        "cy": 457.6,
        "rx": 5.1,
        "ry": 5.3
      },
      {
        "cx": 21.6,
        "cy": 478.2,
        "rx": 4.5,
        "ry": 4.0
      }
    ],
    "fairways": [
      {
        "cx": -50.8,
        "cy": 172.0,
        "rx": 15.5,
        "ry": 74.0
      },
      {
        "cx": -56.0,
        "cy": 282.0,
        "rx": 15.5,
        "ry": 74.0
      },
      {
        "cx": -45.7,
        "cy": 392.0,
        "rx": 15.5,
        "ry": 74.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -78.0,
        "xMax": -62.7,
        "yMin": 357.5,
        "yMax": 420.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.0
    },
    "landmarks": [],
    "trees": [
      {
        "x": -67.4,
        "y": 402.8,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -67.4,
        "y": 361.4,
        "r": 4.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -67.4,
        "y": 381.2,
        "r": 4.4,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -70.2,
        "y": 391.6,
        "r": 3.6,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -73.9,
        "y": 407.6,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -71.0,
        "y": 374.2,
        "r": 4.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -30.7,
        "y": 27.6,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 27.8,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -39.3,
        "y": 41.2,
        "r": 3.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 40.6,
        "y": 39.9,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 69.0,
        "r": 3.6,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 33.4,
        "y": 68.0,
        "r": 3.0,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -43.4,
        "y": 87.0,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 33.1,
        "y": 78.3,
        "r": 4.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -92.1,
        "y": 106.3,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -88.2,
        "y": 123.4,
        "r": 4.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -8.3,
        "y": 121.4,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -87.5,
        "y": 149.9,
        "r": 3.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -10.8,
        "y": 138.1,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -82.1,
        "y": 161.4,
        "r": 4.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -12.2,
        "y": 169.7,
        "r": 4.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -86.6,
        "y": 185.1,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -10.1,
        "y": 181.0,
        "r": 4.0,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -87.1,
        "y": 208.1,
        "r": 4.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -10.8,
        "y": 207.0,
        "r": 3.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -91.8,
        "y": 229.7,
        "r": 3.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -18.5,
        "y": 219.3,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -89.5,
        "y": 241.2,
        "r": 3.8,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -18.0,
        "y": 242.0,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -87.8,
        "y": 263.5,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -14.0,
        "y": 263.4,
        "r": 4.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -89.4,
        "y": 287.4,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -25.3,
        "y": 289.3,
        "r": 3.7,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -96.8,
        "y": 308.4,
        "r": 3.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -13.0,
        "y": 299.2,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -99.0,
        "y": 324.2,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -18.1,
        "y": 320.6,
        "r": 3.9,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -89.0,
        "y": 342.6,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -26.0,
        "y": 346.7,
        "r": 3.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -85.1,
        "y": 363.2,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 359.1,
        "r": 3.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -83.1,
        "y": 383.3,
        "r": 3.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -7.7,
        "y": 386.5,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -78.6,
        "y": 400.1,
        "r": 3.6,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -5.9,
        "y": 405.4,
        "r": 3.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -85.5,
        "y": 425.3,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -9.9,
        "y": 418.5,
        "r": 3.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -80.8,
        "y": 449.2,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -28.7,
        "y": 488.9,
        "r": 3.8,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -18.1,
        "y": 497.8,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -5.6,
        "y": 497.4,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 5.6,
        "y": 502.6,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 16.9,
        "y": 498.1,
        "r": 3.3,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 32.1,
        "y": 492.6,
        "r": 3.4,
        "h": 10.4,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h13",
    "num": 13,
    "name": "Acorn Ridge",
    "par": 4,
    "yds": 338,
    "teeYardages": {
      "black": 338,
      "blue": 320,
      "gold": 300,
      "red": 286,
      "white": 235
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 296,
    "windLabel": "6 mph R\u2192L",
    "windVecX": -0.9,
    "windVecY": 0.45,
    "stimp": 10.5,
    "dropZone": {
      "x": 18.7,
      "y": 157.0
    },
    "subtitle": "338y \u00b7 Dry Tactical Short Par 4 \u00b7 Ancient Valley Oaks Pinching Landing Zone",
    "green": {
      "cx": 0,
      "cy": 338,
      "rx": 17.0,
      "ry": 14.1
    },
    "bunkers": [
      {
        "cx": 0.5,
        "cy": 312.3,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 18.7,
        "cy": 157.0,
        "rx": 15.5,
        "ry": 69.0
      },
      {
        "cx": 21.7,
        "cy": 262.0,
        "rx": 15.5,
        "ry": 74.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 38.7,
        "xMax": 76.0,
        "yMin": 55.0,
        "yMax": 305.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [],
    "trees": [
      {
        "x": 58.5,
        "y": 193.8,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 62.4,
        "y": 293.5,
        "r": 4.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 53.3,
        "y": 261.5,
        "r": 4.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 48.0,
        "y": 228.3,
        "r": 3.6,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 68.2,
        "y": 227.0,
        "r": 4.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 65.4,
        "y": 145.0,
        "r": 4.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": 221.4,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 51.2,
        "y": 167.0,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 61.4,
        "y": 274.6,
        "r": 3.8,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 71.7,
        "y": 210.6,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 61.5,
        "y": 240.6,
        "r": 3.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 68.5,
        "y": 268.3,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 67.4,
        "y": 84.4,
        "r": 4.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 50.3,
        "y": 269.3,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 44.4,
        "y": 147.4,
        "r": 3.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 58.7,
        "y": 124.1,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 71.9,
        "y": 283.1,
        "r": 4.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 47.1,
        "y": 203.9,
        "r": 3.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 55.9,
        "y": 201.7,
        "r": 3.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 58.2,
        "y": 157.3,
        "r": 4.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 51.7,
        "y": 95.5,
        "r": 3.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 59.1,
        "y": 81.7,
        "r": 3.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 42.3,
        "y": 240.8,
        "r": 3.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 54.2,
        "y": 112.5,
        "r": 3.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 73.6,
        "y": 164.2,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 48.7,
        "y": 58.7,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 64.4,
        "y": 233.4,
        "r": 3.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 70.0,
        "y": 96.3,
        "r": 4.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 44.8,
        "y": 128.3,
        "r": 3.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 215.7,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -30.7,
        "y": 21.3,
        "r": 3.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 31.4,
        "y": 18.6,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -43.2,
        "y": 49.7,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 34.1,
        "y": 38.2,
        "r": 3.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 69.9,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 33.2,
        "y": 62.4,
        "r": 3.7,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -14.7,
        "y": 82.6,
        "r": 4.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -22.2,
        "y": 105.9,
        "r": 4.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -15.0,
        "y": 121.7,
        "r": 3.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -13.4,
        "y": 144.4,
        "r": 3.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 53.4,
        "y": 141.7,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -17.2,
        "y": 167.5,
        "r": 4.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -18.9,
        "y": 181.4,
        "r": 3.6,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 51.1,
        "y": 185.5,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -19.7,
        "y": 222.6,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -10.8,
        "y": 238.3,
        "r": 4.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 52.7,
        "y": 239.4,
        "r": 4.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -10.1,
        "y": 262.8,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -33.6,
        "y": 359.0,
        "r": 4.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -17.9,
        "y": 364.6,
        "r": 4.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -6.9,
        "y": 370.4,
        "r": 3.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 5.8,
        "y": 370.9,
        "r": 3.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 20.8,
        "y": 371.3,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 27.3,
        "y": 356.4,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h14",
    "num": 14,
    "name": "Woodland Short",
    "par": 3,
    "yds": 159,
    "teeYardages": {
      "black": 159,
      "blue": 137,
      "gold": 124,
      "red": 93,
      "white": 93
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 354,
    "windLabel": "6 mph Helping",
    "windVecX": -0.1,
    "windVecY": 0.99,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 87.0
    },
    "subtitle": "159y \u00b7 Dry Oaks-Nine Par 3 \u00b7 Dense Valley Oak Canopy & Deep Greenside Sand",
    "green": {
      "cx": 0,
      "cy": 159,
      "rx": 16.4,
      "ry": 14.5
    },
    "bunkers": [],
    "fairways": [],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -33.7,
        "y": 22.5,
        "r": 3.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 37.1,
        "y": 28.7,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 45.1,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 35.9,
        "y": 38.7,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 60.7,
        "r": 3.6,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 30.4,
        "y": 54.7,
        "r": 4.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -40.2,
        "y": 75.7,
        "r": 3.5,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 77.8,
        "r": 4.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -35.0,
        "y": 82.4,
        "r": 4.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 32.8,
        "y": 89.2,
        "r": 3.9,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 108.0,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 41.6,
        "y": 106.2,
        "r": 3.7,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -43.0,
        "y": 119.4,
        "r": 3.5,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 40.9,
        "y": 114.7,
        "r": 3.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -41.8,
        "y": 141.9,
        "r": 3.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 134.4,
        "r": 3.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -30.7,
        "y": 148.5,
        "r": 4.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 34.6,
        "y": 148.5,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 163.8,
        "r": 3.4,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 165.3,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -43.0,
        "y": 36.3,
        "r": 3.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 50.5,
        "y": 31.3,
        "r": 3.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 51.0,
        "y": 49.2,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 51.7,
        "y": 65.7,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 50.1,
        "y": 86.8,
        "r": 3.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -41.2,
        "y": 94.4,
        "r": 3.9,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 50.2,
        "y": 124.5,
        "r": 4.4,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -53.8,
        "y": 147.2,
        "r": 4.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 51.8,
        "y": 142.0,
        "r": 3.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -43.9,
        "y": 156.8,
        "r": 3.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 50.4,
        "y": 164.9,
        "r": 3.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -52.8,
        "y": 181.0,
        "r": 3.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 42.2,
        "y": 176.6,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -26.2,
        "y": 175.4,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -18.8,
        "y": 186.8,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -6.1,
        "y": 187.6,
        "r": 4.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 6.7,
        "y": 196.8,
        "r": 3.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 16.0,
        "y": 184.5,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 27.9,
        "y": 177.8,
        "r": 4.1,
        "h": 11.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h15",
    "num": 15,
    "name": "Canopy Approach",
    "par": 4,
    "yds": 381,
    "teeYardages": {
      "black": 381,
      "blue": 361,
      "gold": 349,
      "red": 314,
      "white": 259
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 150,
    "windLabel": "7 mph Into",
    "windVecX": 0.5,
    "windVecY": -0.87,
    "stimp": 10.5,
    "dropZone": {
      "x": -45.3,
      "y": 167.0
    },
    "subtitle": "381y \u00b7 Dry Parkland Par 4 \u00b7 Dense Oak Preserve Right \u00b7 Sun City Homes Left",
    "green": {
      "cx": 0,
      "cy": 381,
      "rx": 17.8,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 19.2,
        "cy": 364.7,
        "rx": 8.2,
        "ry": 7.3
      },
      {
        "cx": 25.6,
        "cy": 378.5,
        "rx": 4.5,
        "ry": 4.3
      },
      {
        "cx": -4.0,
        "cy": 340.8,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -45.3,
        "cy": 167.0,
        "rx": 15.5,
        "ry": 79.0
      },
      {
        "cx": -33.3,
        "cy": 292.0,
        "rx": 15.5,
        "ry": 84.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 30.0,
        "xMax": 78.0,
        "yMin": 65.0,
        "yMax": 345.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [
      {
        "id": "tc_h15_fence_l",
        "type": "fence",
        "x1": -68.0,
        "y1": 65.0,
        "x2": -68.0,
        "y2": 345.0,
        "h": 1.8
      },
      {
        "id": "tc_h15_home_1",
        "type": "house",
        "x": -80.0,
        "y": 145.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e6dfd2",
        "roofColor": "#795640"
      },
      {
        "id": "tc_h15_home_2",
        "type": "house",
        "x": -80.0,
        "y": 285.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#dcd5c8",
        "roofColor": "#6b4d39"
      }
    ],
    "trees": [
      {
        "x": 35.2,
        "y": 119.3,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 51.1,
        "y": 293.3,
        "r": 3.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 32.5,
        "y": 73.0,
        "r": 4.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 62.4,
        "y": 89.0,
        "r": 3.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 36.5,
        "y": 185.6,
        "r": 3.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 62.0,
        "y": 276.2,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 32.5,
        "y": 254.6,
        "r": 3.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 75.2,
        "y": 109.0,
        "r": 4.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 44.8,
        "y": 134.7,
        "r": 3.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 54.3,
        "y": 339.9,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 51.3,
        "y": 139.4,
        "r": 3.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 68.3,
        "y": 70.0,
        "r": 3.7,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 41.9,
        "y": 74.8,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 68.7,
        "y": 104.6,
        "r": 3.4,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 38.0,
        "y": 325.8,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 50.4,
        "y": 151.1,
        "r": 4.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 39.1,
        "y": 171.3,
        "r": 4.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 48.2,
        "y": 327.8,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 68.6,
        "y": 286.6,
        "r": 3.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 56.2,
        "y": 263.9,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 108.2,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 73.6,
        "y": 229.9,
        "r": 4.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 67.5,
        "y": 254.1,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 82.3,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 59.1,
        "y": 117.4,
        "r": 3.1,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 64.7,
        "y": 313.8,
        "r": 3.5,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 58.2,
        "y": 78.9,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 35.4,
        "y": 86.2,
        "r": 3.6,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 65.9,
        "y": 299.2,
        "r": 4.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 68.3,
        "y": 235.7,
        "r": 3.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 62.4,
        "y": 186.3,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 72.8,
        "y": 308.8,
        "r": 3.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 67.9,
        "y": 176.3,
        "r": 3.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 75.4,
        "y": 118.0,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 153.0,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 38.6,
        "y": 338.3,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 57.1,
        "y": 316.8,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -43.3,
        "y": 29.1,
        "r": 3.5,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 36.9,
        "y": 24.8,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 40.3,
        "r": 3.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 36.3,
        "y": 39.5,
        "r": 4.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -33.9,
        "y": 59.2,
        "r": 4.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 35.7,
        "y": 59.8,
        "r": 3.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -84.4,
        "y": 79.7,
        "r": 4.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -14.7,
        "y": 82.2,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -83.9,
        "y": 106.5,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -87.0,
        "y": 126.9,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -9.2,
        "y": 147.3,
        "r": 3.6,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -34.3,
        "y": 402.4,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -23.0,
        "y": 415.1,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -8.6,
        "y": 421.3,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 6.9,
        "y": 420.1,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 16.1,
        "y": 406.7,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 401.7,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h16",
    "num": 16,
    "name": "Heritage Short",
    "par": 3,
    "yds": 132,
    "teeYardages": {
      "black": 132,
      "blue": 121,
      "gold": 112,
      "red": 105,
      "white": 79
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 186,
    "windLabel": "6 mph Into",
    "windVecX": -0.1,
    "windVecY": -0.99,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 102.0
    },
    "subtitle": "132y \u00b7 Dry Precision Par 3 \u00b7 Surrounded by Heritage Oaks & Deep Sand",
    "green": {
      "cx": 0,
      "cy": 132,
      "rx": 14.0,
      "ry": 14.0
    },
    "bunkers": [
      {
        "cx": 4.6,
        "cy": 112.8,
        "rx": 6.7,
        "ry": 7.1
      },
      {
        "cx": -14.9,
        "cy": 145.6,
        "rx": 6.2,
        "ry": 7.0
      },
      {
        "cx": -22.8,
        "cy": 128.1,
        "rx": 6.9,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 102.0,
        "rx": 16.0,
        "ry": 17.4
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.5
    },
    "landmarks": [],
    "trees": [
      {
        "x": -41.3,
        "y": 18.1,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 34.0,
        "y": 27.0,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -41.1,
        "y": 35.4,
        "r": 4.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 42.5,
        "y": 43.3,
        "r": 3.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -33.1,
        "y": 53.1,
        "r": 4.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 37.5,
        "y": 55.9,
        "r": 4.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -37.9,
        "y": 74.5,
        "r": 3.6,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 32.9,
        "y": 70.5,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 89.5,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 38.1,
        "y": 88.6,
        "r": 4.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -42.4,
        "y": 108.4,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 34.3,
        "y": 104.6,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -32.7,
        "y": 121.6,
        "r": 3.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 41.2,
        "y": 125.5,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -37.5,
        "y": 130.8,
        "r": 4.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 34.4,
        "y": 140.8,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -32.1,
        "y": 154.0,
        "r": 4.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 36.1,
        "y": 150.8,
        "r": 4.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 49.7,
        "y": 28.4,
        "r": 4.3,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 47.1,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -54.7,
        "y": 60.1,
        "r": 4.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 41.8,
        "y": 65.8,
        "r": 3.9,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -51.2,
        "y": 79.4,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 50.8,
        "y": 77.5,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -46.7,
        "y": 95.5,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 50.3,
        "y": 95.2,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -48.7,
        "y": 117.4,
        "r": 3.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 49.0,
        "y": 116.0,
        "r": 4.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -52.0,
        "y": 135.9,
        "r": 3.7,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 53.5,
        "y": 135.8,
        "r": 3.9,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -5.8,
        "y": 159.5,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 6.5,
        "y": 168.8,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 20.1,
        "y": 164.1,
        "r": 4.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 22.0,
        "y": 146.8,
        "r": 3.7,
        "h": 11.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h17",
    "num": 17,
    "name": "Timber Creek Sweep",
    "par": 4,
    "yds": 414,
    "teeYardages": {
      "black": 414,
      "blue": 393,
      "gold": 373,
      "red": 318,
      "white": 254
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 77,
    "windLabel": "7 mph L\u2192R",
    "windVecX": 0.97,
    "windVecY": 0.23,
    "stimp": 10.5,
    "dropZone": {
      "x": -31.2,
      "y": 192.0
    },
    "subtitle": "414y \u00b7 Dry Penultimate Par 4 \u00b7 Sweeping Dogleg Right Along Kaseberg Oak Grove",
    "green": {
      "cx": 0,
      "cy": 414,
      "rx": 12.7,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -17.7,
        "cy": 400.3,
        "rx": 4.5,
        "ry": 4.9
      },
      {
        "cx": -18.4,
        "cy": 428.5,
        "rx": 5.9,
        "ry": 6.9
      },
      {
        "cx": -25.0,
        "cy": 413.4,
        "rx": 4.5,
        "ry": 5.3
      },
      {
        "cx": -33.6,
        "cy": 392.8,
        "rx": 4.9,
        "ry": 6.0
      }
    ],
    "fairways": [
      {
        "cx": -31.2,
        "cy": 192.0,
        "rx": 17.3,
        "ry": 84.0
      },
      {
        "cx": -35.7,
        "cy": 322.0,
        "rx": 15.5,
        "ry": 84.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 30.0,
        "xMax": 78.0,
        "yMin": 75.0,
        "yMax": 385.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [
      {
        "id": "tc_h17_fence_l",
        "type": "fence",
        "x1": -58.0,
        "y1": 70.0,
        "x2": -58.0,
        "y2": 375.0,
        "h": 1.8
      },
      {
        "id": "tc_h17_home_1",
        "type": "house",
        "x": -70.0,
        "y": 160.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e7e0d3",
        "roofColor": "#7a5740"
      },
      {
        "id": "tc_h17_home_2",
        "type": "house",
        "x": -70.0,
        "y": 310.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#ded6ca",
        "roofColor": "#6c4e3a"
      }
    ],
    "trees": [
      {
        "x": 58.8,
        "y": 328.8,
        "r": 4.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 284.5,
        "r": 3.7,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 60.4,
        "y": 141.9,
        "r": 4.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 39.3,
        "y": 218.8,
        "r": 4.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.2,
        "y": 211.2,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 68.1,
        "y": 244.4,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 54.6,
        "y": 276.4,
        "r": 3.6,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 52.9,
        "y": 100.7,
        "r": 3.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 36.2,
        "y": 206.3,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 45.1,
        "y": 235.9,
        "r": 3.9,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 59.6,
        "y": 193.3,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 57.4,
        "y": 224.1,
        "r": 3.5,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 47.8,
        "y": 145.0,
        "r": 4.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 69.2,
        "y": 355.5,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 72.2,
        "y": 108.8,
        "r": 4.1,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 70.3,
        "y": 282.4,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 42.2,
        "y": 198.8,
        "r": 3.1,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 48.5,
        "y": 331.9,
        "r": 3.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 55.9,
        "y": 166.7,
        "r": 4.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 41.1,
        "y": 77.9,
        "r": 3.5,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 37.6,
        "y": 345.2,
        "r": 3.3,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 74.4,
        "y": 155.2,
        "r": 3.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": 80.5,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 61.5,
        "y": 368.7,
        "r": 4.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 51.9,
        "y": 188.4,
        "r": 3.6,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 68.3,
        "y": 119.6,
        "r": 3.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 57.7,
        "y": 361.8,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 39.1,
        "y": 353.2,
        "r": 3.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 47.7,
        "y": 250.9,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 309.3,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 44.5,
        "y": 118.5,
        "r": 3.9,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 64.2,
        "y": 167.0,
        "r": 3.6,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 62.7,
        "y": 259.9,
        "r": 4.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 66.9,
        "y": 317.7,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 70.5,
        "y": 222.0,
        "r": 3.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 76.0,
        "y": 183.4,
        "r": 4.0,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 39.0,
        "y": 333.0,
        "r": 3.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 293.8,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -30.8,
        "y": 24.2,
        "r": 3.7,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 41.8,
        "y": 19.3,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 47.7,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 31.9,
        "y": 45.4,
        "r": 4.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -29.8,
        "y": 66.9,
        "r": 3.9,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 30.4,
        "y": 68.1,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 87.5,
        "r": 4.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 99.3,
        "r": 4.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -71.9,
        "y": 123.1,
        "r": 3.3,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 7.1,
        "y": 121.2,
        "r": 3.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 433.8,
        "r": 4.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -20.8,
        "y": 444.9,
        "r": 4.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -6.5,
        "y": 444.8,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 5.4,
        "y": 444.5,
        "r": 3.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 16.1,
        "y": 439.7,
        "r": 3.8,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 25.8,
        "y": 431.4,
        "r": 3.3,
        "h": 10.1,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "tc_h18",
    "num": 18,
    "name": "Timber Creek Home",
    "par": 5,
    "yds": 522,
    "teeYardages": {
      "black": 522,
      "blue": 492,
      "gold": 474,
      "red": 455,
      "white": 379
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 18,
    "windLabel": "7 mph Helping",
    "windVecX": 0.31,
    "windVecY": 0.95,
    "stimp": 10.5,
    "dropZone": {
      "x": -30.2,
      "y": 197.0
    },
    "subtitle": "522y \u00b7 Signature Finishing Par 5 \u00b7 Kaseberg Creek Ponds Left \u00b7 Dense Oak Wall Right to Clubhouse",
    "green": {
      "cx": 0,
      "cy": 522,
      "rx": 12.0,
      "ry": 15.9
    },
    "bunkers": [
      {
        "cx": 17.9,
        "cy": 509.9,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 11.5,
        "cy": 492.9,
        "rx": 7.3,
        "ry": 5.8
      },
      {
        "cx": 16.1,
        "cy": 480.9,
        "rx": 7.2,
        "ry": 6.5
      },
      {
        "cx": -21.2,
        "cy": 263.0,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -30.2,
        "cy": 197.0,
        "rx": 16.2,
        "ry": 69.0
      },
      {
        "cx": -43.0,
        "cy": 297.0,
        "rx": 15.5,
        "ry": 69.0
      },
      {
        "cx": -32.6,
        "cy": 422.0,
        "rx": 15.5,
        "ry": 92.0
      }
    ],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -78.5,
      "xMax": -60.3,
      "yMin": 263.1,
      "yMax": 281.1
    },
    "waterZones": [
      {
        "xMin": -78.5,
        "xMax": -60.3,
        "yMin": 263.1,
        "yMax": 281.1
      }
    ],
    "nativeZones": [
      {
        "xMin": 32.0,
        "xMax": 82.0,
        "yMin": 85.0,
        "yMax": 475.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 8.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.0
    },
    "landmarks": [
      {
        "id": "tc_h18_clubhouse",
        "type": "clubhouse",
        "x": 36.0,
        "y": 556.0,
        "w": 26.0,
        "d": 15.0,
        "h": 9.5,
        "rotDeg": -16,
        "label": "Timber Creek Clubhouse"
      }
    ],
    "trees": [
      {
        "x": -94.4,
        "y": 104.0,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -90.8,
        "y": 39.6,
        "r": 4.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -95.7,
        "y": 10.2,
        "r": 3.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -89.3,
        "y": 14.3,
        "r": 4.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -90.7,
        "y": 117.4,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -92.5,
        "y": 25.1,
        "r": 3.7,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -90.0,
        "y": 126.9,
        "r": 3.8,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -84.5,
        "y": 27.5,
        "r": 3.7,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -88.5,
        "y": 109.0,
        "r": 4.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -90.3,
        "y": 84.0,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -91.6,
        "y": 144.6,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -94.2,
        "y": 134.1,
        "r": 4.3,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 74.1,
        "y": 330.7,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 77.9,
        "y": 435.3,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 35.6,
        "y": 103.3,
        "r": 3.7,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 40.0,
        "y": 245.5,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 69.5,
        "y": 265.4,
        "r": 3.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 61.0,
        "y": 471.4,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 34.4,
        "y": 461.2,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 54.7,
        "y": 218.2,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 68.7,
        "y": 435.9,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 49.0,
        "y": 320.0,
        "r": 3.7,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 67.4,
        "y": 190.9,
        "r": 3.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 39.3,
        "y": 189.5,
        "r": 3.8,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 51.0,
        "y": 91.1,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 44.0,
        "y": 410.3,
        "r": 4.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 45.2,
        "y": 151.3,
        "r": 3.5,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 38.7,
        "y": 262.5,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 46.1,
        "y": 218.0,
        "r": 3.6,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 53.5,
        "y": 235.3,
        "r": 4.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 58.4,
        "y": 141.7,
        "r": 3.7,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 40.5,
        "y": 323.3,
        "r": 4.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 70.4,
        "y": 146.6,
        "r": 3.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 78.5,
        "y": 93.9,
        "r": 3.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 73.2,
        "y": 321.6,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 56.1,
        "y": 245.9,
        "r": 3.8,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 42.2,
        "y": 98.4,
        "r": 4.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 58.0,
        "y": 341.5,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 60.3,
        "y": 155.9,
        "r": 3.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 55.6,
        "y": 99.7,
        "r": 3.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 68.3,
        "y": 244.3,
        "r": 3.8,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 42.0,
        "y": 335.5,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 48.0,
        "y": 307.1,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 62.8,
        "y": 409.5,
        "r": 3.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 43.8,
        "y": 130.5,
        "r": 4.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 48.3,
        "y": 194.7,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 66.8,
        "y": 378.6,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 60.5,
        "y": 446.0,
        "r": 3.0,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 305.6,
        "r": 3.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -26.9,
        "y": 538.8,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -16.6,
        "y": 546.6,
        "r": 3.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -6.0,
        "y": 550.4,
        "r": 3.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 6.6,
        "y": 559.7,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 17.5,
        "y": 549.9,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      }
    ]
  }
];

  const SIERRA_PINES_HOLES = [
  {
    "id": "sp_h01",
    "num": 1,
    "name": "Whistlestop Opener",
    "par": 4,
    "yds": 390,
    "teeYardages": {
      "black": 390,
      "blue": 370,
      "gold": 345,
      "red": 350
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 105,
    "windLabel": "6 mph L\u2192R",
    "windVecX": 0.97,
    "windVecY": -0.26,
    "stimp": 10.0,
    "dropZone": {
      "x": 39.1,
      "y": 172.0
    },
    "subtitle": "390y \u00b7 Dry Opener from Sierra Pines Clubhouse \u00b7 Gentle Dogleg Left \u00b7 Sun City Homes",
    "green": {
      "cx": 0,
      "cy": 390,
      "rx": 13.2,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 9.8,
        "cy": 409.5,
        "rx": 5.2,
        "ry": 5.3
      },
      {
        "cx": 19.7,
        "cy": 378.5,
        "rx": 4.5,
        "ry": 5.0
      },
      {
        "cx": 25.3,
        "cy": 365.3,
        "rx": 6.7,
        "ry": 5.1
      },
      {
        "cx": 37.4,
        "cy": 369.4,
        "rx": 4.5,
        "ry": 4.0
      }
    ],
    "fairways": [
      {
        "cx": 39.1,
        "cy": 172.0,
        "rx": 15.5,
        "ry": 84.0
      },
      {
        "cx": 33.6,
        "cy": 302.0,
        "rx": 15.5,
        "ry": 84.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [
      {
        "id": "sp_h01_clubhouse",
        "type": "clubhouse",
        "x": 38.0,
        "y": -18.0,
        "w": 22.0,
        "d": 13.0,
        "h": 8.5,
        "rotDeg": -15,
        "label": "Sierra Pines Clubhouse"
      },
      {
        "id": "sp_h01_home_1",
        "type": "house",
        "x": 68.0,
        "y": 145.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": -90,
        "wallColor": "#e6dfd2",
        "roofColor": "#77543d"
      },
      {
        "id": "sp_h01_home_2",
        "type": "house",
        "x": 62.0,
        "y": 295.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": -90,
        "wallColor": "#dcd5c8",
        "roofColor": "#6b4c39"
      }
    ],
    "trees": [
      {
        "x": -37.0,
        "y": 23.2,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 30.2,
        "y": 23.9,
        "r": 3.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -39.0,
        "y": 49.7,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 29.8,
        "y": 43.7,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -40.4,
        "y": 70.2,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 39.5,
        "y": 65.6,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 95.2,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 71.3,
        "y": 107.5,
        "r": 4.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 5.7,
        "y": 129.2,
        "r": 3.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 79.4,
        "y": 135.0,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 9.3,
        "y": 161.3,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.2,
        "y": 159.1,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 0.3,
        "y": 182.5,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 80.1,
        "y": 172.9,
        "r": 3.7,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 2.5,
        "y": 195.2,
        "r": 3.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 72.9,
        "y": 194.5,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 8.9,
        "y": 223.9,
        "r": 3.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 75.1,
        "y": 226.1,
        "r": 4.2,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 6.0,
        "y": 245.9,
        "r": 3.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 82.3,
        "y": 240.7,
        "r": 3.4,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -6.1,
        "y": 270.6,
        "r": 3.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 65.4,
        "y": 269.8,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -5.8,
        "y": 291.2,
        "r": 3.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -4.6,
        "y": 315.8,
        "r": 4.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 69.3,
        "y": 311.8,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -7.8,
        "y": 335.1,
        "r": 4.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 72.3,
        "y": 337.9,
        "r": 4.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 1.2,
        "y": 355.6,
        "r": 3.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 64.1,
        "y": 359.0,
        "r": 4.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 69.9,
        "y": 370.2,
        "r": 4.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -40.5,
        "y": 392.4,
        "r": 3.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 399.1,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -47.6,
        "y": 39.0,
        "r": 3.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 46.1,
        "y": 32.2,
        "r": 3.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -51.7,
        "y": 50.1,
        "r": 3.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 49.2,
        "y": 53.4,
        "r": 3.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -47.6,
        "y": 76.9,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 52.0,
        "y": 76.4,
        "r": 3.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -31.6,
        "y": 409.7,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -22.3,
        "y": 423.0,
        "r": 4.0,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -7.3,
        "y": 424.4,
        "r": 3.4,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 6.0,
        "y": 424.3,
        "r": 3.6,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 26.9,
        "y": 408.2,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "sp_h02",
    "num": 2,
    "name": "Pond View",
    "par": 4,
    "yds": 345,
    "teeYardages": {
      "black": 345,
      "blue": 335,
      "gold": 320,
      "red": 300
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 134,
    "windLabel": "6 mph L\u2192R",
    "windVecX": 0.72,
    "windVecY": -0.69,
    "stimp": 10.0,
    "dropZone": {
      "x": 2.0,
      "y": 187.0
    },
    "subtitle": "345y \u00b7 Strategic Short Par 4 \u00b7 Pond Along Left Side & Bunkered Green",
    "green": {
      "cx": 0,
      "cy": 345,
      "rx": 12.8,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 9.4,
        "cy": 334.1,
        "rx": 4.5,
        "ry": 4.0
      }
    ],
    "fairways": [
      {
        "cx": 2.0,
        "cy": 187.0,
        "rx": 17.4,
        "ry": 59.0
      },
      {
        "cx": -3.5,
        "cy": 272.0,
        "rx": 17.3,
        "ry": 64.0
      }
    ],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -52.2,
      "xMax": -23.1,
      "yMin": 268.4,
      "yMax": 360.4
    },
    "waterZones": [
      {
        "xMin": -52.2,
        "xMax": -23.1,
        "yMin": 268.4,
        "yMax": 360.4
      }
    ],
    "nativeZones": [
      {
        "xMin": 30.0,
        "xMax": 74.0,
        "yMin": 60.0,
        "yMax": 310.0,
        "kind": "native_grass"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.0
    },
    "landmarks": [],
    "trees": [
      {
        "x": -33.8,
        "y": 21.0,
        "r": 4.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 42.7,
        "y": 23.1,
        "r": 3.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -36.4,
        "y": 50.9,
        "r": 3.8,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 33.1,
        "y": 52.0,
        "r": 4.3,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -36.2,
        "y": 72.4,
        "r": 3.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 66.2,
        "r": 3.3,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -34.5,
        "y": 94.5,
        "r": 3.5,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 31.6,
        "y": 93.8,
        "r": 3.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -30.8,
        "y": 117.1,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 106.8,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -34.6,
        "y": 129.2,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 35.5,
        "y": 138.5,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -35.3,
        "y": 154.2,
        "r": 4.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 41.4,
        "y": 159.9,
        "r": 3.6,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 173.3,
        "r": 3.5,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 32.3,
        "y": 182.4,
        "r": 3.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -32.9,
        "y": 203.2,
        "r": 4.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 33.4,
        "y": 203.0,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -35.9,
        "y": 216.8,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 43.8,
        "y": 220.0,
        "r": 3.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -37.2,
        "y": 241.9,
        "r": 3.6,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 44.2,
        "y": 247.0,
        "r": 3.6,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 29.2,
        "y": 261.9,
        "r": 3.6,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 289.3,
        "r": 3.9,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 26.9,
        "y": 313.7,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 28.9,
        "y": 328.0,
        "r": 3.1,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 36.4,
        "y": 348.7,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -47.8,
        "y": 39.4,
        "r": 3.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 51.0,
        "y": 28.7,
        "r": 3.8,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -53.8,
        "y": 59.4,
        "r": 3.5,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -53.9,
        "y": 83.2,
        "r": 3.9,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 43.4,
        "y": 78.3,
        "r": 3.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -48.6,
        "y": 98.8,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 46.1,
        "y": 95.9,
        "r": 3.9,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -41.2,
        "y": 116.8,
        "r": 3.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 49.7,
        "y": 127.1,
        "r": 3.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -50.6,
        "y": 142.0,
        "r": 4.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 50.8,
        "y": 138.9,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -21.5,
        "y": 376.9,
        "r": 3.7,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -6.4,
        "y": 375.3,
        "r": 4.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 6.2,
        "y": 380.1,
        "r": 3.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 15.7,
        "y": 370.1,
        "r": 3.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 28.7,
        "y": 364.4,
        "r": 4.3,
        "h": 12.3,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "sp_h03",
    "num": 3,
    "name": "Kaseberg North",
    "par": 4,
    "yds": 365,
    "teeYardages": {
      "black": 365,
      "blue": 350,
      "gold": 330,
      "red": 295
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 48,
    "windLabel": "7 mph L\u2192R",
    "windVecX": 0.75,
    "windVecY": 0.67,
    "stimp": 10.0,
    "dropZone": {
      "x": -30.0,
      "y": 182.0
    },
    "subtitle": "365y \u00b7 Northbound Dogleg Right \u00b7 Creekside Pond Near Green \u00b7 Open Oaks Left",
    "green": {
      "cx": 0,
      "cy": 365,
      "rx": 15.5,
      "ry": 13.8
    },
    "bunkers": [
      {
        "cx": 16.1,
        "cy": 384.0,
        "rx": 5.8,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -30.0,
        "cy": 182.0,
        "rx": 15.5,
        "ry": 74.0
      },
      {
        "cx": -46.5,
        "cy": 292.0,
        "rx": 15.5,
        "ry": 74.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -29.2,
      "xMax": 20.3,
      "yMin": 257.8,
      "yMax": 337.1
    },
    "waterZones": [
      {
        "xMin": -29.2,
        "xMax": 20.3,
        "yMin": 257.8,
        "yMax": 337.1
      }
    ],
    "nativeZones": [
      {
        "xMin": -76.0,
        "xMax": -47.0,
        "yMin": 65.0,
        "yMax": 216.5,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [],
    "trees": [
      {
        "x": -72.1,
        "y": 76.6,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -53.1,
        "y": 118.7,
        "r": 4.3,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -66.2,
        "y": 67.4,
        "r": 3.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -61.6,
        "y": 168.7,
        "r": 4.2,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -54.9,
        "y": 126.1,
        "r": 3.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -69.3,
        "y": 141.9,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -65.2,
        "y": 151.9,
        "r": 3.5,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -71.4,
        "y": 88.4,
        "r": 3.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -63.8,
        "y": 82.4,
        "r": 3.3,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -61.5,
        "y": 186.3,
        "r": 4.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -57.5,
        "y": 206.2,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -60.4,
        "y": 160.9,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -70.0,
        "y": 191.9,
        "r": 3.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -57.0,
        "y": 110.4,
        "r": 3.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -65.2,
        "y": 130.8,
        "r": 3.7,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -73.3,
        "y": 157.7,
        "r": 4.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -56.8,
        "y": 195.7,
        "r": 3.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -39.7,
        "y": 27.5,
        "r": 3.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 38.6,
        "y": 29.5,
        "r": 3.6,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 48.6,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 36.5,
        "y": 40.4,
        "r": 3.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -40.3,
        "y": 67.9,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 42.2,
        "y": 73.8,
        "r": 4.0,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -37.5,
        "y": 87.6,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 43.1,
        "y": 86.8,
        "r": 4.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -67.8,
        "y": 108.3,
        "r": 3.2,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 1.3,
        "y": 128.2,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 13.0,
        "y": 153.7,
        "r": 3.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -68.9,
        "y": 182.2,
        "r": 4.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 5.5,
        "y": 177.3,
        "r": 3.2,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 6.2,
        "y": 203.8,
        "r": 3.4,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -69.3,
        "y": 218.5,
        "r": 3.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 5.9,
        "y": 240.5,
        "r": 3.6,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -88.6,
        "y": 263.4,
        "r": 4.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -85.6,
        "y": 293.1,
        "r": 3.6,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -78.4,
        "y": 309.0,
        "r": 3.6,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -76.1,
        "y": 331.8,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -87.9,
        "y": 349.1,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 384.4,
        "r": 3.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -15.5,
        "y": 388.0,
        "r": 3.5,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -6.1,
        "y": 393.7,
        "r": 3.2,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 6.6,
        "y": 402.2,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 26.7,
        "y": 383.0,
        "r": 4.2,
        "h": 11.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "sp_h04",
    "num": 4,
    "name": "Sierra Long",
    "par": 5,
    "yds": 540,
    "teeYardages": {
      "black": 540,
      "blue": 515,
      "gold": 490,
      "red": 455
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 317,
    "windLabel": "7 mph Helping",
    "windVecX": -0.68,
    "windVecY": 0.74,
    "stimp": 10.0,
    "dropZone": {
      "x": -1.3,
      "y": 202.0
    },
    "subtitle": "540y \u00b7 Signature Par 5 \u00b7 Sweeping Eastbound Fairway \u00b7 Pond Guarding Turn Right",
    "green": {
      "cx": 0,
      "cy": 540,
      "rx": 12.8,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 34.5,
        "cy": 506.0,
        "rx": 7.0,
        "ry": 6.1
      },
      {
        "cx": 35.6,
        "cy": 450.9,
        "rx": 5.2,
        "ry": 4.5
      },
      {
        "cx": 30.1,
        "cy": 265.9,
        "rx": 7.6,
        "ry": 7.3
      },
      {
        "cx": 35.8,
        "cy": 253.4,
        "rx": 4.5,
        "ry": 4.0
      }
    ],
    "fairways": [
      {
        "cx": -1.3,
        "cy": 202.0,
        "rx": 16.3,
        "ry": 84.0
      },
      {
        "cx": 14.0,
        "cy": 327.0,
        "rx": 15.5,
        "ry": 79.0
      },
      {
        "cx": 10.8,
        "cy": 452.0,
        "rx": 17.9,
        "ry": 84.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 12.7,
      "xMax": 40.8,
      "yMin": 64.7,
      "yMax": 116.2
    },
    "waterZones": [
      {
        "xMin": 12.7,
        "xMax": 40.8,
        "yMin": 64.7,
        "yMax": 116.2
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [
      {
        "id": "sp_h04_fence_l",
        "type": "fence",
        "x1": -44.0,
        "y1": 80.0,
        "x2": -44.0,
        "y2": 480.0,
        "h": 1.8
      },
      {
        "id": "sp_h04_home_1",
        "type": "house",
        "x": -58.0,
        "y": 165.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e7e0d3",
        "roofColor": "#78553f"
      },
      {
        "id": "sp_h04_home_2",
        "type": "house",
        "x": -58.0,
        "y": 335.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#ddd6c9",
        "roofColor": "#6c4d39"
      }
    ],
    "trees": [
      {
        "x": -41.3,
        "y": 28.6,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 39.7,
        "y": 21.4,
        "r": 4.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -31.3,
        "y": 41.2,
        "r": 3.8,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 39.8,
        "y": 44.6,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -41.9,
        "y": 64.8,
        "r": 3.6,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 88.4,
        "r": 3.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -39.4,
        "y": 108.6,
        "r": 3.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -34.8,
        "y": 137.4,
        "r": 3.5,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 29.4,
        "y": 139.0,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 38.5,
        "y": 158.9,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 41.7,
        "y": 179.4,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -31.4,
        "y": 200.1,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 29.5,
        "y": 199.5,
        "r": 3.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -37.2,
        "y": 218.9,
        "r": 3.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 38.2,
        "y": 221.4,
        "r": 3.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -31.9,
        "y": 242.9,
        "r": 4.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 41.0,
        "y": 238.8,
        "r": 3.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -35.6,
        "y": 262.9,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -33.3,
        "y": 287.8,
        "r": 3.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 40.7,
        "y": 283.7,
        "r": 3.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -27.9,
        "y": 315.4,
        "r": 4.4,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 49.1,
        "y": 307.1,
        "r": 4.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -28.4,
        "y": 332.1,
        "r": 3.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 47.0,
        "y": 330.5,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -17.2,
        "y": 352.5,
        "r": 4.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 49.4,
        "y": 359.4,
        "r": 3.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -17.7,
        "y": 374.8,
        "r": 3.5,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 45.9,
        "y": 378.6,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -26.5,
        "y": 401.3,
        "r": 3.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 49.6,
        "y": 401.5,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -24.9,
        "y": 421.5,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 49.3,
        "y": 422.9,
        "r": 3.1,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 441.9,
        "r": 4.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 49.1,
        "y": 441.6,
        "r": 4.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -22.7,
        "y": 465.5,
        "r": 4.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 46.9,
        "y": 469.5,
        "r": 3.4,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -31.0,
        "y": 483.2,
        "r": 3.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 42.8,
        "y": 480.1,
        "r": 4.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -32.7,
        "y": 560.4,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -21.7,
        "y": 572.2,
        "r": 4.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -8.3,
        "y": 579.1,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 5.2,
        "y": 569.7,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 21.1,
        "y": 573.8,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 30.2,
        "y": 560.4,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "sp_h05",
    "num": 5,
    "name": "Pine Meadow",
    "par": 3,
    "yds": 185,
    "teeYardages": {
      "black": 185,
      "blue": 170,
      "gold": 145,
      "red": 155
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 326,
    "windLabel": "6 mph Helping",
    "windVecX": -0.56,
    "windVecY": 0.83,
    "stimp": 10.0,
    "dropZone": {
      "x": 0.0,
      "y": 156.4
    },
    "subtitle": "185y \u00b7 Dry Mid-Iron Par 3 \u00b7 Framed by Valley Oaks & Greenside Sand",
    "green": {
      "cx": 0,
      "cy": 185,
      "rx": 14.8,
      "ry": 12.6
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": 0,
        "cy": 156.4,
        "rx": 16.8,
        "ry": 16.6
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -38.1,
        "y": 26.4,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 38.1,
        "y": 20.5,
        "r": 4.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -42.7,
        "y": 36.3,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 43.1,
        "y": 34.9,
        "r": 3.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -37.8,
        "y": 55.0,
        "r": 3.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 39.7,
        "y": 56.0,
        "r": 3.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -31.0,
        "y": 74.6,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 41.4,
        "y": 77.0,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -40.6,
        "y": 85.7,
        "r": 3.6,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 29.8,
        "y": 93.8,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 105.7,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 43.2,
        "y": 106.1,
        "r": 3.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -42.4,
        "y": 115.5,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 39.4,
        "y": 122.1,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -32.3,
        "y": 132.7,
        "r": 4.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 37.6,
        "y": 132.1,
        "r": 3.8,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 157.5,
        "r": 3.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 33.2,
        "y": 146.4,
        "r": 3.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -42.0,
        "y": 171.0,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 38.1,
        "y": 166.2,
        "r": 4.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -39.7,
        "y": 185.7,
        "r": 3.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 34.1,
        "y": 182.2,
        "r": 3.6,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -40.7,
        "y": 205.0,
        "r": 3.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 38.0,
        "y": 202.1,
        "r": 4.3,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -26.4,
        "y": 201.5,
        "r": 3.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -18.9,
        "y": 213.1,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -7.7,
        "y": 221.1,
        "r": 3.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 5.1,
        "y": 213.9,
        "r": 3.4,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 17.9,
        "y": 213.7,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 22.9,
        "y": 200.4,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "sp_h06",
    "num": 6,
    "name": "Vista Reach",
    "par": 5,
    "yds": 480,
    "teeYardages": {
      "black": 480,
      "blue": 460,
      "gold": 445,
      "red": 395
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 276,
    "windLabel": "7 mph R\u2192L",
    "windVecX": -0.99,
    "windVecY": 0.11,
    "stimp": 10.0,
    "dropZone": {
      "x": 39.5,
      "y": 182.0
    },
    "subtitle": "480y \u00b7 Risk-Reward Par 5 \u00b7 Small Pond Off Right Tee \u00b7 Sun City Corridor",
    "green": {
      "cx": 0,
      "cy": 480,
      "rx": 12.0,
      "ry": 16.2
    },
    "bunkers": [
      {
        "cx": -6.7,
        "cy": 493.8,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": -17.8,
        "cy": 472.4,
        "rx": 4.5,
        "ry": 7.8
      },
      {
        "cx": 2.3,
        "cy": 501.9,
        "rx": 5.0,
        "ry": 4.0
      },
      {
        "cx": -17.4,
        "cy": 454.4,
        "rx": 4.5,
        "ry": 4.6
      }
    ],
    "fairways": [
      {
        "cx": 39.5,
        "cy": 182.0,
        "rx": 15.5,
        "ry": 74.0
      },
      {
        "cx": 34.5,
        "cy": 287.0,
        "rx": 15.5,
        "ry": 69.0
      },
      {
        "cx": 23.3,
        "cy": 392.0,
        "rx": 15.5,
        "ry": 74.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -3.4,
      "xMax": 22.2,
      "yMin": 95.7,
      "yMax": 131.9
    },
    "waterZones": [
      {
        "xMin": -3.4,
        "xMax": 22.2,
        "yMin": 95.7,
        "yMax": 131.9
      }
    ],
    "nativeZones": [
      {
        "xMin": -78.0,
        "xMax": -32.0,
        "yMin": 90.0,
        "yMax": 430.0,
        "kind": "native_grass"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -34.8,
        "y": 24.2,
        "r": 3.0,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 36.6,
        "y": 19.7,
        "r": 3.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -40.2,
        "y": 43.5,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 32.4,
        "y": 49.2,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -33.6,
        "y": 69.2,
        "r": 4.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 43.2,
        "y": 68.6,
        "r": 3.3,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -29.8,
        "y": 92.0,
        "r": 3.6,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 30.6,
        "y": 91.4,
        "r": 4.4,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 78.0,
        "y": 106.6,
        "r": 4.0,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 73.4,
        "y": 129.9,
        "r": 3.0,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 7.0,
        "y": 157.3,
        "r": 3.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 69.8,
        "y": 158.6,
        "r": 3.3,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -0.1,
        "y": 179.5,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 76.7,
        "y": 175.2,
        "r": 4.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 8.6,
        "y": 205.3,
        "r": 3.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 76.7,
        "y": 202.3,
        "r": 3.7,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 5.5,
        "y": 217.6,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 83.0,
        "y": 227.7,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 7.2,
        "y": 238.3,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 74.8,
        "y": 246.9,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -1.7,
        "y": 262.6,
        "r": 4.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 73.9,
        "y": 268.3,
        "r": 3.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 76.0,
        "y": 284.4,
        "r": 3.5,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -7.4,
        "y": 309.9,
        "r": 3.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 70.3,
        "y": 309.1,
        "r": 4.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -7.2,
        "y": 333.8,
        "r": 3.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 74.6,
        "y": 327.0,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -3.7,
        "y": 357.4,
        "r": 4.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 66.3,
        "y": 348.9,
        "r": 3.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -8.2,
        "y": 370.4,
        "r": 4.4,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 54.8,
        "y": 376.9,
        "r": 3.7,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -6.8,
        "y": 395.5,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 61.5,
        "y": 397.1,
        "r": 4.4,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -7.0,
        "y": 425.6,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 62.3,
        "y": 417.9,
        "r": 4.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -18.8,
        "y": 443.4,
        "r": 3.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 60.8,
        "y": 447.1,
        "r": 3.5,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 64.4,
        "y": 460.4,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 499.4,
        "r": 4.3,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -16.4,
        "y": 504.4,
        "r": 3.4,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -6.2,
        "y": 509.0,
        "r": 3.3,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 5.8,
        "y": 513.0,
        "r": 4.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 20.6,
        "y": 512.9,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 23.7,
        "y": 496.0,
        "r": 4.2,
        "h": 13.5,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "sp_h07",
    "num": 7,
    "name": "Oak Hollow",
    "par": 4,
    "yds": 340,
    "teeYardages": {
      "black": 340,
      "blue": 320,
      "gold": 300,
      "red": 265
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 216,
    "windLabel": "6 mph Into",
    "windVecX": -0.59,
    "windVecY": -0.81,
    "stimp": 10.0,
    "dropZone": {
      "x": 7.8,
      "y": 182.0
    },
    "subtitle": "340y \u00b7 Dry Southbound Short Par 4 \u00b7 Mature Oaks & Target Landing Zone",
    "green": {
      "cx": 0,
      "cy": 340,
      "rx": 14.3,
      "ry": 14.7
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": 7.8,
        "cy": 182.0,
        "rx": 15.5,
        "ry": 64.0
      },
      {
        "cx": -0.9,
        "cy": 272.0,
        "rx": 15.5,
        "ry": 64.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.0
    },
    "landmarks": [
      {
        "id": "sp_h07_home_1",
        "type": "house",
        "x": -56.0,
        "y": 125.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#e5ddd0",
        "roofColor": "#76533c"
      },
      {
        "id": "sp_h07_home_2",
        "type": "house",
        "x": -56.0,
        "y": 255.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.5,
        "rotDeg": 90,
        "wallColor": "#dcd5c8",
        "roofColor": "#6b4c39"
      }
    ],
    "trees": [
      {
        "x": -31.6,
        "y": 22.0,
        "r": 3.4,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 35.1,
        "y": 18.8,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -37.6,
        "y": 44.6,
        "r": 3.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 35.7,
        "y": 45.5,
        "r": 3.6,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -43.5,
        "y": 71.4,
        "r": 3.5,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 69.3,
        "r": 3.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -42.6,
        "y": 91.3,
        "r": 3.6,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 87.8,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -30.0,
        "y": 116.8,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 42.8,
        "y": 117.1,
        "r": 3.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -22.0,
        "y": 136.1,
        "r": 3.9,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 43.6,
        "y": 134.5,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -24.3,
        "y": 153.7,
        "r": 3.5,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 47.5,
        "y": 156.9,
        "r": 4.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -34.2,
        "y": 175.6,
        "r": 4.0,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 45.9,
        "y": 180.5,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -30.1,
        "y": 199.1,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 42.5,
        "y": 196.7,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -23.2,
        "y": 218.5,
        "r": 4.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 48.3,
        "y": 224.4,
        "r": 3.3,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -23.2,
        "y": 248.2,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 46.1,
        "y": 239.0,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -39.1,
        "y": 265.6,
        "r": 3.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 29.5,
        "y": 261.6,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -34.7,
        "y": 290.9,
        "r": 4.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 40.5,
        "y": 285.0,
        "r": 3.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -39.5,
        "y": 314.9,
        "r": 3.7,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 35.8,
        "y": 312.3,
        "r": 3.3,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -30.5,
        "y": 328.2,
        "r": 4.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 32.9,
        "y": 327.3,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -37.2,
        "y": 353.6,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 354.3,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -42.1,
        "y": 34.7,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 41.9,
        "y": 36.0,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -50.7,
        "y": 56.9,
        "r": 3.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 47.1,
        "y": 57.5,
        "r": 3.8,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -46.0,
        "y": 83.1,
        "r": 3.6,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 53.0,
        "y": 83.6,
        "r": 3.6,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -26.1,
        "y": 356.3,
        "r": 3.7,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -17.7,
        "y": 366.2,
        "r": 4.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -7.6,
        "y": 375.8,
        "r": 3.6,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 5.5,
        "y": 371.1,
        "r": 3.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 20.3,
        "y": 372.4,
        "r": 3.6,
        "h": 9.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "sp_h08",
    "num": 8,
    "name": "Sun City Iron",
    "par": 3,
    "yds": 205,
    "teeYardages": {
      "black": 205,
      "blue": 180,
      "gold": 160,
      "red": 135
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 199,
    "windLabel": "7 mph Into",
    "windVecX": -0.33,
    "windVecY": -0.94,
    "stimp": 10.0,
    "dropZone": {
      "x": 0.0,
      "y": 172.5
    },
    "subtitle": "205y \u00b7 Dry Long Par 3 \u00b7 Demands Confident Hybrid or Long Iron",
    "green": {
      "cx": 0,
      "cy": 205,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 18.0,
        "cy": 197.1,
        "rx": 6.6,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 172.5,
        "rx": 14.0,
        "ry": 18.8
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -42.4,
        "y": 19.8,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 33.6,
        "y": 30.0,
        "r": 3.7,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -35.1,
        "y": 39.7,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 39.0,
        "y": 35.8,
        "r": 3.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -39.3,
        "y": 61.6,
        "r": 4.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 36.3,
        "y": 57.9,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 72.7,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 37.1,
        "y": 66.2,
        "r": 4.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -36.4,
        "y": 90.4,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 30.6,
        "y": 92.8,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -39.7,
        "y": 100.3,
        "r": 3.4,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 103.7,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -33.9,
        "y": 124.8,
        "r": 3.6,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 39.9,
        "y": 120.3,
        "r": 3.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -32.8,
        "y": 134.1,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 31.4,
        "y": 135.7,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 147.8,
        "r": 3.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 35.5,
        "y": 149.8,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -32.5,
        "y": 167.2,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 34.7,
        "y": 166.5,
        "r": 4.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -40.6,
        "y": 189.4,
        "r": 4.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 189.4,
        "r": 3.7,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -36.9,
        "y": 196.9,
        "r": 3.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 40.5,
        "y": 204.3,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -27.0,
        "y": 221.9,
        "r": 3.8,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -17.9,
        "y": 231.6,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -7.6,
        "y": 240.5,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 6.5,
        "y": 242.0,
        "r": 3.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 21.4,
        "y": 239.2,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 24.8,
        "y": 221.8,
        "r": 3.3,
        "h": 13.5,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "sp_h09",
    "num": 9,
    "name": "Whistlestop Finish",
    "par": 4,
    "yds": 325,
    "teeYardages": {
      "black": 325,
      "blue": 310,
      "gold": 290,
      "red": 260
    },
    "altitudeFt": 180,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 104,
    "windLabel": "6 mph L\u2192R",
    "windVecX": 0.97,
    "windVecY": -0.24,
    "stimp": 10.0,
    "dropZone": {
      "x": 18.0,
      "y": 147.0
    },
    "subtitle": "325y \u00b7 Dry Birdie Finisher \u00b7 Short Par 4 Returning to Sierra Pines Clubhouse",
    "green": {
      "cx": 0,
      "cy": 325,
      "rx": 18.0,
      "ry": 11.5
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": 18.0,
        "cy": 147.0,
        "rx": 15.5,
        "ry": 69.0
      },
      {
        "cx": 22.5,
        "cy": 252.0,
        "rx": 15.6,
        "ry": 74.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [
      {
        "id": "sp_h09_clubhouse",
        "type": "clubhouse",
        "x": -34.0,
        "y": 358.0,
        "w": 22.0,
        "d": 13.0,
        "h": 8.5,
        "rotDeg": 18,
        "label": "Sierra Pines Clubhouse"
      }
    ],
    "trees": [
      {
        "x": -39.1,
        "y": 29.6,
        "r": 4.1,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 32.0,
        "y": 29.1,
        "r": 3.6,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -32.5,
        "y": 46.9,
        "r": 3.9,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 42.4,
        "y": 50.1,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -35.2,
        "y": 63.8,
        "r": 3.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 39.8,
        "y": 70.5,
        "r": 3.3,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -22.3,
        "y": 90.1,
        "r": 3.6,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 58.4,
        "y": 92.5,
        "r": 3.5,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -17.0,
        "y": 111.9,
        "r": 3.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 58.3,
        "y": 116.5,
        "r": 3.7,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -17.7,
        "y": 136.5,
        "r": 4.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 60.5,
        "y": 132.9,
        "r": 3.6,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -17.8,
        "y": 155.9,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 58.0,
        "y": 155.7,
        "r": 3.7,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -19.6,
        "y": 176.5,
        "r": 3.6,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 56.6,
        "y": 174.9,
        "r": 4.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -21.2,
        "y": 204.6,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 54.3,
        "y": 198.9,
        "r": 3.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -15.9,
        "y": 223.9,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 61.0,
        "y": 216.6,
        "r": 3.7,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -13.7,
        "y": 238.7,
        "r": 3.0,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 65.1,
        "y": 247.8,
        "r": 4.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -13.1,
        "y": 260.2,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 59.2,
        "y": 267.1,
        "r": 4.0,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -10.4,
        "y": 286.7,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 53.9,
        "y": 287.0,
        "r": 3.4,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 61.6,
        "y": 311.0,
        "r": 3.6,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 57.5,
        "y": 334.0,
        "r": 3.7,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -42.0,
        "y": 39.0,
        "r": 3.6,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 47.6,
        "y": 35.7,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -45.0,
        "y": 58.4,
        "r": 3.4,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -29.9,
        "y": 76.7,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 64.4,
        "y": 82.1,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -36.7,
        "y": 104.9,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 64.4,
        "y": 102.7,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 122.5,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -27.1,
        "y": 144.6,
        "r": 3.0,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 70.9,
        "y": 139.2,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -26.4,
        "y": 341.5,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -7.2,
        "y": 358.8,
        "r": 3.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 6.8,
        "y": 363.5,
        "r": 3.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 18.8,
        "y": 355.1,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 33.0,
        "y": 347.2,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      }
    ]
  }
];

  const FRONT_9 = HOLES.slice(0, 9);
  const BACK_9 = HOLES.slice(9, 18);
  const CTP_HOLE_IDS = HOLES.filter((h) => h.par === 3).map((h) => h.id);
  const SIERRA_PINES_CTP_IDS = SIERRA_PINES_HOLES.filter((h) => h.par === 3).map((h) => h.id);

  const courseData = {
    meta: COURSE_META,
    holes: HOLES,
    front9: FRONT_9,
    back9: BACK_9,
    ctpHoleIds: CTP_HOLE_IDS,
    sierraPinesMeta: SIERRA_PINES_META,
    sierraPines: SIERRA_PINES_HOLES,
    sierraPinesCtpHoleIds: SIERRA_PINES_CTP_IDS,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = courseData;
  }
  if (typeof root !== 'undefined' && root) {
    root.ShotLabCourses = root.ShotLabCourses || {};
    root.ShotLabCourses.timber_creek_golf_course = courseData;
  }
})(typeof window !== 'undefined' ? window : globalThis);

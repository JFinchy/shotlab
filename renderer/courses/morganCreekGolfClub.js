/**
 * Morgan Creek Golf Club (Roseville, CA) — All 18 Real Holes for ShotLab Links Track A.
 * Aerial-verified against USGS orthophotos + OpenStreetMap Overpass geometry (EPSG:26910),
 * Dry Creek riparian Valley Oak walls (141 real OSM trees + oak woodlots), Golden Placer
 * foothill grasslands (H14-H15), Morgan Creek Clubhouse (H9/H10/H18) & gated estate homes,
 * calibrated to the official 5-tee Morgan Creek Golf Club Scorecard
 * (Black 6,893y · Gold 6,557y · Blue 6,163y · White 5,441y · Green 5,309y · Par 72 · Elev 165 ft).
 *
 * UMD module: exposes `window.ShotLabCourses.morgan_creek_golf_club` and `module.exports`.
 */
(function (root) {
  'use strict';

  const COURSE_META = {
  "id": "morgan_creek_golf_club",
  "name": "Morgan Creek Golf Club",
  "location": "Roseville, CA",
  "designer": "Kyle Phillips (2002)",
  "altitudeFt": 165,
  "theme": "sonoma_oak",
  "par": 72,
  "frontPar": 36,
  "backPar": 36,
  "yds": 6893,
  "frontYds": 3421,
  "backYds": 3472,
  "tees": {
    "black": 6893,
    "gold": 6557,
    "blue": 6163,
    "white": 5441,
    "green": 5309
  },
  "teeMeta": {
    "black": {
      "id": "black",
      "label": "Black (Tips)",
      "shortLabel": "Black",
      "color": "#1e293b",
      "rating": 73.4,
      "slope": 135,
      "totalYds": 6893,
      "frontYds": 3421,
      "backYds": 3472
    },
    "gold": {
      "id": "gold",
      "label": "Gold (Champ)",
      "shortLabel": "Gold",
      "color": "#f59e0b",
      "rating": 71.9,
      "slope": 132,
      "totalYds": 6557,
      "frontYds": 3292,
      "backYds": 3265
    },
    "blue": {
      "id": "blue",
      "label": "Blue (Club)",
      "shortLabel": "Blue",
      "color": "#3b82f6",
      "rating": 70.0,
      "slope": 128,
      "totalYds": 6163,
      "frontYds": 3077,
      "backYds": 3086
    },
    "white": {
      "id": "white",
      "label": "White (Men's)",
      "shortLabel": "White",
      "color": "#f8fafc",
      "rating": 66.6,
      "slope": 123,
      "totalYds": 5441,
      "frontYds": 2739,
      "backYds": 2702
    },
    "green": {
      "id": "green",
      "label": "Green (Forward)",
      "shortLabel": "Green",
      "color": "#22c55e",
      "rating": 66.0,
      "slope": 121,
      "totalYds": 5309,
      "frontYds": 2670,
      "backYds": 2639
    },
    "kid": {
      "id": "kid",
      "label": "Kid 4\u20135 (40%)",
      "shortLabel": "Kid",
      "color": "#00e5ff",
      "scale": 0.4
    }
  },
  "stimp": 11.0,
  "projection": "EPSG:26910 (UTM Zone 10N)"
};

  const HOLES = [
  {
    "id": "mc_h01",
    "num": 1,
    "name": "Dry Creek Opener",
    "par": 4,
    "yds": 372,
    "teeYardages": {
      "black": 372,
      "gold": 362,
      "blue": 332,
      "white": 270,
      "green": 261
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 143,
    "windLabel": "6 mph L\u2192R Quartering",
    "windVecX": 0.6,
    "windVecY": -0.8,
    "stimp": 11.0,
    "dropZone": {
      "x": 7.1,
      "y": 200.0
    },
    "subtitle": "372y \u00b7 Dry Opener \u00b7 Dense Dry Creek Riparian Oak Wall Left \u00b7 Two Fairway & Greenside Bunkers",
    "green": {
      "cx": 0,
      "cy": 372,
      "rx": 15.2,
      "ry": 15.0
    },
    "bunkers": [
      {
        "cx": 18.9,
        "cy": 359.0,
        "rx": 6.5,
        "ry": 7.8
      },
      {
        "cx": -12.0,
        "cy": 252.7,
        "rx": 4.5,
        "ry": 6.6
      }
    ],
    "fairways": [
      {
        "cx": 7.1,
        "cy": 200.0,
        "rx": 15.5,
        "ry": 70.0
      },
      {
        "cx": 6.9,
        "cy": 300.0,
        "rx": 15.5,
        "ry": 70.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -66.0,
        "xMax": -30.0,
        "yMin": 55.0,
        "yMax": 340.0,
        "kind": "riparian_creek",
        "label": "Dry Creek Riparian Oak Wall"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": 74.0,
        "y": 335.2,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 81.4,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 5.3,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 14.2,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 384.3,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 334.5,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 397.6,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 112.3,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 324.4,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 171.0,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 218.3,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 411.1,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -66.1,
        "y": 341.4,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -45.2,
        "y": 105.7,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -44.9,
        "y": 292.0,
        "r": 4.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -41.5,
        "y": 83.3,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -57.4,
        "y": 310.2,
        "r": 4.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -41.9,
        "y": 211.1,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -58.4,
        "y": 268.1,
        "r": 3.4,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -70.8,
        "y": 58.9,
        "r": 3.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -52.4,
        "y": 120.9,
        "r": 3.7,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -46.8,
        "y": 195.7,
        "r": 3.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -59.2,
        "y": 145.6,
        "r": 4.1,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 114.4,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -53.8,
        "y": 4.5,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -45.4,
        "y": 388.6,
        "r": 3.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -42.4,
        "y": 264.2,
        "r": 3.5,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -37.4,
        "y": 95.3,
        "r": 4.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -48.4,
        "y": 353.2,
        "r": 3.6,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -64.4,
        "y": 293.5,
        "r": 3.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -63.5,
        "y": 35.5,
        "r": 3.6,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -65.2,
        "y": 195.0,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -48.4,
        "y": 174.8,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -51.7,
        "y": 212.3,
        "r": 4.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -52.9,
        "y": 298.0,
        "r": 4.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -29.5,
        "y": 291.6,
        "r": 4.1,
        "h": 14.2,
        "species": "valley_oak"
      },
      {
        "x": -53.1,
        "y": 362.0,
        "r": 3.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -38.2,
        "y": 132.8,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -49.2,
        "y": 163.9,
        "r": 3.8,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -40.1,
        "y": 302.5,
        "r": 3.3,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -56.5,
        "y": 100.8,
        "r": 4.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -45.9,
        "y": 153.3,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -46.2,
        "y": 44.8,
        "r": 3.7,
        "h": 14.2,
        "species": "valley_oak"
      },
      {
        "x": -34.8,
        "y": 281.4,
        "r": 4.5,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -47.4,
        "y": 92.4,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -55.1,
        "y": 238.4,
        "r": 4.4,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -35.4,
        "y": 70.4,
        "r": 4.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -57.8,
        "y": 202.0,
        "r": 4.1,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": -37.2,
        "y": 338.1,
        "r": 3.4,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -30.6,
        "y": 366.7,
        "r": 3.8,
        "h": 14.0,
        "species": "valley_oak"
      },
      {
        "x": -41.7,
        "y": 318.6,
        "r": 3.6,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -34.3,
        "y": 80.1,
        "r": 3.5,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -43.7,
        "y": 379.5,
        "r": 3.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -54.7,
        "y": 188.2,
        "r": 3.6,
        "h": 14.0,
        "species": "valley_oak"
      },
      {
        "x": -46.7,
        "y": 371.8,
        "r": 3.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -51.3,
        "y": 252.8,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 255.5,
        "r": 4.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -38.3,
        "y": 184.9,
        "r": 3.5,
        "h": 14.0,
        "species": "valley_oak"
      },
      {
        "x": -34.5,
        "y": 196.5,
        "r": 3.7,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -64.5,
        "y": 329.1,
        "r": 3.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -33.7,
        "y": 384.8,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -47.1,
        "y": 142.7,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h02",
    "num": 2,
    "name": "Riparian Bend",
    "par": 4,
    "yds": 440,
    "teeYardages": {
      "black": 440,
      "gold": 409,
      "blue": 365,
      "white": 330,
      "green": 321
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 153,
    "windLabel": "7 mph Headwind",
    "windVecX": 0.45,
    "windVecY": -0.89,
    "stimp": 11.0,
    "dropZone": {
      "x": -13.2,
      "y": 240.0
    },
    "subtitle": "440y \u00b7 Official Par 4 \u00b7 Pond Short-Left & Dry Creek Oak Wall Framing Left Side",
    "green": {
      "cx": 0,
      "cy": 440,
      "rx": 12.1,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -15.4,
        "cy": 431.0,
        "rx": 4.7,
        "ry": 7.8
      },
      {
        "cx": 18.5,
        "cy": 435.8,
        "rx": 4.5,
        "ry": 6.3
      },
      {
        "cx": 3.7,
        "cy": 287.3,
        "rx": 5.9,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -13.2,
        "cy": 240.0,
        "rx": 15.7,
        "ry": 80.0
      },
      {
        "cx": -9.3,
        "cy": 360.0,
        "rx": 15.5,
        "ry": 80.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -27.4,
      "xMax": -9.0,
      "yMin": 83.0,
      "yMax": 124.2
    },
    "waterZones": [
      {
        "xMin": -27.4,
        "xMax": -9.0,
        "yMin": 83.0,
        "yMax": 124.2
      }
    ],
    "nativeZones": [
      {
        "xMin": -72.0,
        "xMax": -38.0,
        "yMin": 145.0,
        "yMax": 395.0,
        "kind": "riparian_creek",
        "label": "Dry Creek Riparian Oak Wall"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [],
    "trees": [
      {
        "x": 23.8,
        "y": 134.7,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -24.5,
        "y": 429.7,
        "r": 3.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -40.1,
        "y": 402.8,
        "r": 3.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 41.0,
        "y": 368.0,
        "r": 4.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -13.4,
        "y": 150.0,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 288.4,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 308.1,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 189.3,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 324.6,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 88.7,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 78.3,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 54.9,
        "r": 3.9,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 47.9,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 19.3,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 2.1,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": -4.6,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": -8.6,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 14.4,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 409.7,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 45.9,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 64.3,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 81.8,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 127.5,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 143.7,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 346.9,
        "r": 3.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 332.2,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 316.4,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -60.0,
        "y": 96.1,
        "r": 3.7,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -40.5,
        "y": 193.3,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -69.9,
        "y": 335.8,
        "r": 4.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -66.5,
        "y": 448.6,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -61.3,
        "y": 123.3,
        "r": 3.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -67.7,
        "y": 429.5,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -62.5,
        "y": 329.1,
        "r": 4.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -40.9,
        "y": 184.3,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -58.9,
        "y": 423.9,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -65.6,
        "y": 321.6,
        "r": 4.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -51.7,
        "y": 176.5,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -47.8,
        "y": 138.0,
        "r": 4.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -69.2,
        "y": 8.1,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -60.9,
        "y": 138.5,
        "r": 4.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -64.3,
        "y": 224.3,
        "r": 3.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -49.2,
        "y": 188.0,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -64.1,
        "y": 155.6,
        "r": 3.6,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -62.5,
        "y": 185.9,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -58.3,
        "y": 74.9,
        "r": 3.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -52.5,
        "y": 118.9,
        "r": 3.4,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -68.4,
        "y": 213.9,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -49.6,
        "y": 83.6,
        "r": 3.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -64.8,
        "y": 107.3,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -58.2,
        "y": 30.6,
        "r": 3.9,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -46.0,
        "y": 224.6,
        "r": 3.8,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -43.4,
        "y": 214.1,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -52.5,
        "y": 161.2,
        "r": 4.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -52.8,
        "y": 43.9,
        "r": 4.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -64.5,
        "y": 238.2,
        "r": 3.6,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -62.2,
        "y": 163.3,
        "r": 4.4,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -57.2,
        "y": 208.1,
        "r": 3.9,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -57.0,
        "y": 1.3,
        "r": 3.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -62.4,
        "y": 65.6,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -51.1,
        "y": 111.5,
        "r": 4.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -58.5,
        "y": 84.3,
        "r": 3.4,
        "h": 11.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h03",
    "num": 3,
    "name": "Creek Canyon Reach",
    "par": 5,
    "yds": 481,
    "teeYardages": {
      "black": 481,
      "gold": 476,
      "blue": 467,
      "white": 432,
      "green": 427
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 129,
    "windLabel": "7 mph L\u2192R Quartering",
    "windVecX": 0.78,
    "windVecY": -0.63,
    "stimp": 11.0,
    "dropZone": {
      "x": -33.6,
      "y": 195.0
    },
    "subtitle": "481y \u00b7 Dry Double-Dogleg Par 5 \u00b7 Dry Creek Riparian Oak Walls & Five Strategic Bunkers",
    "green": {
      "cx": 0,
      "cy": 481,
      "rx": 12.0,
      "ry": 14.9
    },
    "bunkers": [
      {
        "cx": 16.8,
        "cy": 468.5,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": 0.9,
        "cy": 455.8,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": 2.5,
        "cy": 446.3,
        "rx": 4.5,
        "ry": 5.5
      },
      {
        "cx": 5.8,
        "cy": 411.9,
        "rx": 7.9,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -33.6,
        "cy": 195.0,
        "rx": 16.7,
        "ry": 75.0
      },
      {
        "cx": -27.4,
        "cy": 300.0,
        "rx": 21.6,
        "ry": 70.0
      },
      {
        "cx": 15.6,
        "cy": 405.0,
        "rx": 15.9,
        "ry": 75.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -86.0,
        "xMax": -56.0,
        "yMin": 75.0,
        "yMax": 415.0,
        "kind": "riparian_creek",
        "label": "Dry Creek Riparian Left"
      },
      {
        "xMin": 46.0,
        "xMax": 78.0,
        "yMin": 95.0,
        "yMax": 360.0,
        "kind": "riparian_creek",
        "label": "Dry Creek Oak Slope Right"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 9.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -16.3,
        "y": 396.5,
        "r": 4.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -8.7,
        "y": 414.9,
        "r": 2.9,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -37.6,
        "y": 113.8,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -29.5,
        "y": 96.1,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 10.8,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 19.3,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 28.8,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 48.8,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 56.8,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -72.1,
        "y": 387.0,
        "r": 3.1,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -59.8,
        "y": 494.6,
        "r": 3.8,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -73.2,
        "y": 119.5,
        "r": 3.5,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -67.6,
        "y": 23.0,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -47.1,
        "y": 437.4,
        "r": 3.9,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -41.1,
        "y": 424.8,
        "r": 3.6,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": -37.6,
        "y": 9.7,
        "r": 3.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -63.9,
        "y": 119.2,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -63.2,
        "y": 64.0,
        "r": 4.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -57.1,
        "y": 51.5,
        "r": 3.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -51.0,
        "y": 497.1,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -41.7,
        "y": 403.1,
        "r": 3.3,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -61.7,
        "y": 2.5,
        "r": 4.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -81.5,
        "y": 240.2,
        "r": 3.7,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -68.9,
        "y": 227.2,
        "r": 4.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -76.5,
        "y": 138.4,
        "r": 3.7,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -63.2,
        "y": 327.1,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -74.4,
        "y": 402.6,
        "r": 4.0,
        "h": 14.0,
        "species": "valley_oak"
      },
      {
        "x": -77.6,
        "y": 272.7,
        "r": 4.4,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -64.3,
        "y": 358.1,
        "r": 4.5,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -68.6,
        "y": 339.5,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -76.9,
        "y": 331.1,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -76.0,
        "y": 146.6,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -60.2,
        "y": 214.1,
        "r": 4.2,
        "h": 14.4,
        "species": "valley_oak"
      },
      {
        "x": -60.9,
        "y": 141.8,
        "r": 4.0,
        "h": 14.2,
        "species": "valley_oak"
      },
      {
        "x": -71.0,
        "y": 173.3,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -59.8,
        "y": 187.3,
        "r": 4.5,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -78.4,
        "y": 230.3,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -58.4,
        "y": 89.3,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -83.8,
        "y": 105.2,
        "r": 4.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -63.5,
        "y": 134.4,
        "r": 3.4,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -62.4,
        "y": 266.0,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -63.6,
        "y": 377.5,
        "r": 3.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -83.8,
        "y": 116.7,
        "r": 4.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -67.1,
        "y": 296.0,
        "r": 4.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -58.9,
        "y": 257.1,
        "r": 4.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -61.0,
        "y": 398.0,
        "r": 4.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -83.4,
        "y": 313.7,
        "r": 4.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -66.5,
        "y": 319.6,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -60.1,
        "y": 203.4,
        "r": 3.8,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -77.2,
        "y": 167.4,
        "r": 4.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -59.9,
        "y": 96.7,
        "r": 4.4,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -72.7,
        "y": 282.3,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -82.6,
        "y": 259.5,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -60.3,
        "y": 178.3,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -83.6,
        "y": 300.1,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -58.0,
        "y": 278.0,
        "r": 4.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -69.4,
        "y": 77.4,
        "r": 4.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -74.8,
        "y": 299.0,
        "r": 4.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 71.9,
        "y": 354.4,
        "r": 3.9,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 65.6,
        "y": 208.7,
        "r": 4.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 67.3,
        "y": 226.1,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 58.0,
        "y": 218.3,
        "r": 3.9,
        "h": 13.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h04",
    "num": 4,
    "name": "Oak Meadow Par 3",
    "par": 3,
    "yds": 182,
    "teeYardages": {
      "black": 182,
      "gold": 172,
      "blue": 149,
      "white": 134,
      "green": 123
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": -44,
    "windLabel": "7 mph R\u2192L Helping",
    "windVecX": -0.69,
    "windVecY": 0.72,
    "stimp": 11.0,
    "dropZone": {
      "x": 0.0,
      "y": 153.4
    },
    "subtitle": "182y \u00b7 Dry Parkland Par 3 \u00b7 Framed by Valley Oaks & Three Deep Bunkers",
    "green": {
      "cx": 0,
      "cy": 182,
      "rx": 12.0,
      "ry": 12.6
    },
    "bunkers": [
      {
        "cx": 8.7,
        "cy": 171.7,
        "rx": 4.5,
        "ry": 4.2
      },
      {
        "cx": -11.3,
        "cy": 190.1,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": -12.3,
        "cy": 164.1,
        "rx": 5.8,
        "ry": 5.9
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 153.4,
        "rx": 14.5,
        "ry": 17.7
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 9.0,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.8
    },
    "landmarks": [],
    "trees": [
      {
        "x": 58.5,
        "y": 87.6,
        "r": 3.5,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 68.2,
        "y": 45.1,
        "r": 2.9,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 70.0,
        "y": 61.2,
        "r": 4.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 71.4,
        "y": 82.3,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 72.9,
        "y": 28.6,
        "r": 3.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 72.0,
        "y": 18.1,
        "r": 4.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -39.0,
        "y": 20.1,
        "r": 3.6,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 39.0,
        "y": 28.4,
        "r": 3.8,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -37.5,
        "y": 44.9,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 42.6,
        "y": 40.4,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 59.1,
        "r": 3.8,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 56.8,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -33.7,
        "y": 76.0,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 36.2,
        "y": 69.9,
        "r": 3.9,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -37.0,
        "y": 92.3,
        "r": 3.5,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 38.2,
        "y": 82.9,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -37.1,
        "y": 107.0,
        "r": 3.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 35.2,
        "y": 99.4,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -38.2,
        "y": 116.7,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 36.3,
        "y": 122.7,
        "r": 4.2,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -33.6,
        "y": 131.6,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 141.7,
        "r": 3.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -33.7,
        "y": 155.4,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 151.9,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -43.4,
        "y": 162.9,
        "r": 3.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 36.5,
        "y": 162.3,
        "r": 3.7,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -31.0,
        "y": 184.3,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 35.7,
        "y": 188.8,
        "r": 4.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -28.5,
        "y": 201.9,
        "r": 3.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -14.1,
        "y": 206.4,
        "r": 3.7,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -6.3,
        "y": 217.5,
        "r": 4.0,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 6.1,
        "y": 210.6,
        "r": 3.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 17.8,
        "y": 208.3,
        "r": 4.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 21.2,
        "y": 195.2,
        "r": 3.5,
        "h": 11.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h05",
    "num": 5,
    "name": "Estate Ridge",
    "par": 4,
    "yds": 429,
    "teeYardages": {
      "black": 429,
      "gold": 416,
      "blue": 390,
      "white": 336,
      "green": 328
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 9,
    "windLabel": "8 mph Helping Breeze",
    "windVecX": 0.16,
    "windVecY": 0.99,
    "stimp": 11.0,
    "dropZone": {
      "x": 1.0,
      "y": 230.0
    },
    "subtitle": "429y \u00b7 Dry Championship Par 4 \u00b7 Gated Estate Homes & Fencing Right \u00b7 Elevated Green",
    "green": {
      "cx": 0,
      "cy": 429,
      "rx": 12.0,
      "ry": 15.0
    },
    "bunkers": [
      {
        "cx": -9.8,
        "cy": 303.4,
        "rx": 8.2,
        "ry": 5.9
      },
      {
        "cx": 19.0,
        "cy": 268.6,
        "rx": 6.2,
        "ry": 7.1
      }
    ],
    "fairways": [
      {
        "cx": 1.0,
        "cy": 230.0,
        "rx": 18.9,
        "ry": 80.0
      },
      {
        "cx": 3.2,
        "cy": 350.0,
        "rx": 15.5,
        "ry": 80.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 10.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.0
    },
    "landmarks": [
      {
        "id": "mc_h5_fence",
        "type": "fence",
        "label": "Estate Perimeter Fence",
        "x1": 42.0,
        "y1": 90.0,
        "x2": 42.0,
        "y2": 375.0,
        "h": 1.5,
        "color": "#8c6d4d"
      },
      {
        "id": "mc_h5_house_1",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 56.0,
        "y": 122.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.2,
        "rotDeg": -2,
        "color": "#e2d8c7"
      },
      {
        "id": "mc_h5_house_2",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 57.0,
        "y": 205.0,
        "w": 15.0,
        "d": 12.0,
        "h": 6.4,
        "rotDeg": 1,
        "color": "#d8ccb8"
      },
      {
        "id": "mc_h5_house_3",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 56.0,
        "y": 288.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.1,
        "rotDeg": -3,
        "color": "#e5dccb"
      },
      {
        "id": "mc_h5_house_4",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 56.0,
        "y": 356.0,
        "w": 14.0,
        "d": 11.0,
        "h": 6.0,
        "rotDeg": 2,
        "color": "#dcd1be"
      }
    ],
    "trees": [
      {
        "x": 18.6,
        "y": 450.4,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 23.8,
        "y": 361.2,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 8.5,
        "y": 462.4,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 36.4,
        "y": 394.8,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 36.6,
        "y": 262.1,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 421.4,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 46.2,
        "y": 369.3,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 56.5,
        "y": 459.6,
        "r": 2.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 65.3,
        "y": 425.6,
        "r": 3.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 136.4,
        "r": 3.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 129.1,
        "r": 4.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 122.3,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 114.9,
        "r": 3.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 106.2,
        "r": 3.0,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 98.3,
        "r": 3.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 91.5,
        "r": 3.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 84.5,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 77.6,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 402.1,
        "r": 3.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 410.2,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 417.5,
        "r": 4.2,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 424.9,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 73.7,
        "y": 13.3,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 0.9,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 432.3,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 73.8,
        "y": 28.8,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 436.9,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 45.5,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 440.3,
        "r": 2.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 59.0,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 394.3,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 78.4,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 108.5,
        "r": 3.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 120.6,
        "r": 3.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 361.6,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 145.5,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 447.3,
        "r": 4.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 191.8,
        "r": 4.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 329.4,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 454.8,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 467.2,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -34.9,
        "y": 22.6,
        "r": 4.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 35.0,
        "y": 19.2,
        "r": 3.5,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -27.1,
        "y": 448.0,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -18.1,
        "y": 460.3,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -5.9,
        "y": 462.5,
        "r": 3.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 28.4,
        "y": 446.7,
        "r": 4.0,
        "h": 12.3,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h06",
    "num": 6,
    "name": "Foothill Sweep",
    "par": 5,
    "yds": 524,
    "teeYardages": {
      "black": 524,
      "gold": 497,
      "blue": 481,
      "white": 442,
      "green": 437
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -27,
    "windLabel": "8 mph Helping Breeze",
    "windVecX": -0.45,
    "windVecY": 0.89,
    "stimp": 11.0,
    "dropZone": {
      "x": 18.7,
      "y": 160.0
    },
    "subtitle": "524y \u00b7 Dry Sweeping Dogleg-Right Par 5 \u00b7 Gated Estate Homes Left \u00b7 Five Bunkers",
    "green": {
      "cx": 0,
      "cy": 524,
      "rx": 18.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 10.6,
        "cy": 487.7,
        "rx": 6.0,
        "ry": 4.7
      },
      {
        "cx": -5.9,
        "cy": 481.2,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": 21.8,
        "cy": 408.3,
        "rx": 5.8,
        "ry": 5.2
      },
      {
        "cx": 56.2,
        "cy": 317.2,
        "rx": 8.1,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 18.7,
        "cy": 160.0,
        "rx": 15.6,
        "ry": 90.0
      },
      {
        "cx": 25.0,
        "cy": 295.0,
        "rx": 21.3,
        "ry": 85.0
      },
      {
        "cx": 30.4,
        "cy": 430.0,
        "rx": 23.8,
        "ry": 90.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 10.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.4
    },
    "landmarks": [
      {
        "id": "mc_h6_fence",
        "type": "fence",
        "label": "Estate Perimeter Fence",
        "x1": -42.0,
        "y1": 95.0,
        "x2": -42.0,
        "y2": 445.0,
        "h": 1.5,
        "color": "#8c6d4d"
      },
      {
        "id": "mc_h6_house_1",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": -56.0,
        "y": 130.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.2,
        "rotDeg": 2,
        "color": "#e2d8c7"
      },
      {
        "id": "mc_h6_house_2",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": -57.0,
        "y": 220.0,
        "w": 15.0,
        "d": 12.0,
        "h": 6.4,
        "rotDeg": -1,
        "color": "#d8ccb8"
      },
      {
        "id": "mc_h6_house_3",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": -56.0,
        "y": 312.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.1,
        "rotDeg": 2,
        "color": "#e5dccb"
      },
      {
        "id": "mc_h6_house_4",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": -56.0,
        "y": 405.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.3,
        "rotDeg": -2,
        "color": "#dcd1be"
      }
    ],
    "trees": [
      {
        "x": 60.7,
        "y": 283.1,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -32.1,
        "y": 38.4,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 426.6,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 359.4,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 63.8,
        "y": 208.8,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 22.4,
        "y": 56.6,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 214.3,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 72.9,
        "y": 197.0,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 207.4,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 183.2,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 72.5,
        "y": 148.0,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 69.2,
        "y": 107.9,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 71.5,
        "y": 127.5,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 114.3,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 103.0,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 526.7,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 49.4,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 32.4,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 538.6,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 73.9,
        "y": 556.9,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -32.0,
        "y": 28.2,
        "r": 3.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 30.9,
        "y": 18.3,
        "r": 3.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -35.1,
        "y": 47.6,
        "r": 3.8,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 41.8,
        "y": 49.4,
        "r": 3.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -23.0,
        "y": 71.0,
        "r": 3.7,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 52.6,
        "y": 67.4,
        "r": 3.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -16.7,
        "y": 84.9,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 50.8,
        "y": 85.2,
        "r": 2.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -13.1,
        "y": 111.1,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 58.7,
        "y": 115.6,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -17.6,
        "y": 132.6,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 54.4,
        "y": 133.3,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -16.7,
        "y": 151.3,
        "r": 2.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 60.6,
        "y": 154.5,
        "r": 4.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -16.0,
        "y": 182.8,
        "r": 3.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 52.9,
        "y": 172.6,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -13.5,
        "y": 202.7,
        "r": 3.6,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 54.6,
        "y": 198.2,
        "r": 3.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -20.8,
        "y": 222.9,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 55.1,
        "y": 228.0,
        "r": 4.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -18.6,
        "y": 246.6,
        "r": 3.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 59.7,
        "y": 246.0,
        "r": 4.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -28.0,
        "y": 543.6,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -15.6,
        "y": 551.0,
        "r": 4.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -5.9,
        "y": 557.6,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 8.6,
        "y": 564.5,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 18.9,
        "y": 552.1,
        "r": 4.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 543.0,
        "r": 4.2,
        "h": 11.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h07",
    "num": 7,
    "name": "Peninsula Pond",
    "par": 3,
    "yds": 167,
    "teeYardages": {
      "black": 167,
      "gold": 161,
      "blue": 150,
      "white": 117,
      "green": 109
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -117,
    "windLabel": "8 mph R\u2192L Cross",
    "windVecX": -0.89,
    "windVecY": -0.45,
    "stimp": 11.0,
    "dropZone": {
      "x": 0.0,
      "y": 96.0
    },
    "subtitle": "167y \u00b7 Signature Water-Carry Par 3 \u00b7 Lake Left & Front Cove Guarding Peninsula Green",
    "green": {
      "cx": 0,
      "cy": 167,
      "rx": 15.0,
      "ry": 15.0
    },
    "bunkers": [
      {
        "cx": -12.0,
        "cy": 187.6,
        "rx": 6.0,
        "ry": 5.6
      }
    ],
    "fairways": [],
    "waterType": "front_carry",
    "waterZone": {
      "xMin": -52.0,
      "xMax": -10.5,
      "yMin": 24.0,
      "yMax": 149.4
    },
    "waterZones": [
      {
        "xMin": -52.0,
        "xMax": -10.5,
        "yMin": 24.0,
        "yMax": 149.4
      },
      {
        "xMin": -10.5,
        "xMax": 22.0,
        "yMin": 112.0,
        "yMax": 147.0
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.5,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": 74.0,
        "y": 166.6,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 125.5,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 72.9,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 95.3,
        "r": 2.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 139.6,
        "r": 3.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 48.5,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 66.0,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 106.9,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 146.5,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 115.5,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 175.4,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 195.8,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 32.3,
        "y": 22.6,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 33.1,
        "y": 34.2,
        "r": 3.1,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 32.6,
        "y": 56.6,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 42.3,
        "y": 69.5,
        "r": 3.4,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 37.6,
        "y": 82.8,
        "r": 3.0,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 43.6,
        "y": 109.6,
        "r": 3.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 120.6,
        "r": 4.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 35.0,
        "y": 133.4,
        "r": 3.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 36.3,
        "y": 147.8,
        "r": 3.6,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -31.8,
        "y": 169.3,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 42.1,
        "y": 171.5,
        "r": 4.1,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -42.5,
        "y": 184.8,
        "r": 3.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 40.2,
        "y": 185.3,
        "r": 2.9,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 47.5,
        "y": 30.3,
        "r": 3.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 46.5,
        "y": 52.6,
        "r": 3.0,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 51.0,
        "y": 69.9,
        "r": 3.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -25.3,
        "y": 184.7,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 197.3,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 8.0,
        "y": 204.5,
        "r": 4.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 18.0,
        "y": 193.7,
        "r": 3.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 24.7,
        "y": 182.5,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      }
    ],
    "teeChute": {
      "cx": 0,
      "cy": 16,
      "rx": 16,
      "ry": 30
    }
  },
  {
    "id": "mc_h08",
    "num": 8,
    "name": "Morgan Ridge",
    "par": 4,
    "yds": 429,
    "teeYardages": {
      "black": 429,
      "gold": 415,
      "blue": 380,
      "white": 355,
      "green": 348
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 148,
    "windLabel": "7 mph L\u2192R Quartering",
    "windVecX": 0.53,
    "windVecY": -0.85,
    "stimp": 11.0,
    "dropZone": {
      "x": 9.2,
      "y": 210.0
    },
    "subtitle": "429y \u00b7 Official Par 4 \u00b7 Dry Driving Hole Framed by Gated Estate Homes & Valley Oaks",
    "green": {
      "cx": 0,
      "cy": 429,
      "rx": 12.0,
      "ry": 15.4
    },
    "bunkers": [
      {
        "cx": -12.6,
        "cy": 403.8,
        "rx": 4.5,
        "ry": 5.7
      },
      {
        "cx": 38.8,
        "cy": 272.9,
        "rx": 7.5,
        "ry": 7.8
      },
      {
        "cx": -18.2,
        "cy": 240.5,
        "rx": 4.5,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 9.2,
        "cy": 210.0,
        "rx": 18.2,
        "ry": 90.0
      },
      {
        "cx": -4.0,
        "cy": 345.0,
        "rx": 15.5,
        "ry": 85.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [
      {
        "id": "mc_h8_fence",
        "type": "fence",
        "label": "Estate Perimeter Fence",
        "x1": 46.0,
        "y1": 95.0,
        "x2": 46.0,
        "y2": 370.0,
        "h": 1.5,
        "color": "#8c6d4d"
      },
      {
        "id": "mc_h8_house_1",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 60.0,
        "y": 132.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.2,
        "rotDeg": -2,
        "color": "#e2d8c7"
      },
      {
        "id": "mc_h8_house_2",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 61.0,
        "y": 225.0,
        "w": 15.0,
        "d": 12.0,
        "h": 6.4,
        "rotDeg": 2,
        "color": "#d8ccb8"
      },
      {
        "id": "mc_h8_house_3",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 60.0,
        "y": 318.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.1,
        "rotDeg": -1,
        "color": "#e5dccb"
      }
    ],
    "trees": [
      {
        "x": -31.1,
        "y": 415.4,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -11.3,
        "y": 452.4,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -33.2,
        "y": 372.2,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -33.6,
        "y": 356.9,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -23.1,
        "y": 434.2,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -35.5,
        "y": 384.1,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 26.9,
        "y": 301.8,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -56.5,
        "y": 53.9,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 25.1,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 34.8,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 378.2,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 128.0,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 187.1,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 311.2,
        "r": 3.9,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 302.6,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 281.8,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -40.3,
        "y": 27.4,
        "r": 3.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 36.7,
        "y": 28.4,
        "r": 3.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -31.2,
        "y": 44.8,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 32.1,
        "y": 47.8,
        "r": 4.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -40.9,
        "y": 73.5,
        "r": 3.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 36.7,
        "y": 63.7,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -37.2,
        "y": 91.0,
        "r": 3.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 30.5,
        "y": 88.4,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -41.3,
        "y": 112.2,
        "r": 3.6,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -35.9,
        "y": 131.0,
        "r": 3.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -26.4,
        "y": 151.5,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -34.3,
        "y": 174.7,
        "r": 3.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -25.1,
        "y": 195.0,
        "r": 3.6,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -22.5,
        "y": 226.8,
        "r": 3.0,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -30.1,
        "y": 249.1,
        "r": 4.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 41.8,
        "y": 245.8,
        "r": 4.0,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -35.4,
        "y": 271.1,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -22.1,
        "y": 287.4,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -38.1,
        "y": 312.8,
        "r": 4.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 37.3,
        "y": 315.7,
        "r": 3.7,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -40.5,
        "y": 332.1,
        "r": 3.7,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 27.5,
        "y": 331.3,
        "r": 3.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 30.8,
        "y": 354.7,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 29.4,
        "y": 372.3,
        "r": 3.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -47.9,
        "y": 395.4,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 36.3,
        "y": 394.8,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -24.7,
        "y": 446.3,
        "r": 4.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -18.1,
        "y": 460.3,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 458.9,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 7.8,
        "y": 465.9,
        "r": 4.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 18.7,
        "y": 456.8,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 23.7,
        "y": 443.8,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h09",
    "num": 9,
    "name": "Clubhouse Lagoon",
    "par": 4,
    "yds": 397,
    "teeYardages": {
      "black": 397,
      "gold": 384,
      "blue": 363,
      "white": 323,
      "green": 316
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -57,
    "windLabel": "8 mph R\u2192L Helping",
    "windVecX": -0.84,
    "windVecY": 0.54,
    "stimp": 11.0,
    "dropZone": {
      "x": 32.0,
      "y": 190.0
    },
    "subtitle": "397y \u00b7 Dogleg Right \u00b7 Large Lake Guarding Approach Left \u00b7 Finishes at Morgan Creek Clubhouse",
    "green": {
      "cx": 0,
      "cy": 397,
      "rx": 12.0,
      "ry": 16.3
    },
    "bunkers": [
      {
        "cx": -9.4,
        "cy": 413.2,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 43.4,
        "cy": 272.1,
        "rx": 4.5,
        "ry": 4.4
      },
      {
        "cx": 9.0,
        "cy": 248.2,
        "rx": 5.1,
        "ry": 4.9
      }
    ],
    "fairways": [
      {
        "cx": 32.0,
        "cy": 190.0,
        "rx": 17.3,
        "ry": 80.0
      },
      {
        "cx": 24.8,
        "cy": 310.0,
        "rx": 15.5,
        "ry": 80.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 66.0,
      "xMax": 94.0,
      "yMin": 175.6,
      "yMax": 197.8
    },
    "waterZones": [
      {
        "xMin": 66.0,
        "xMax": 94.0,
        "yMin": 175.6,
        "yMax": 197.8
      },
      {
        "xMin": -51.4,
        "xMax": 6.2,
        "yMin": 280.5,
        "yMax": 378.1
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [
      {
        "id": "mc_h9_clubhouse",
        "type": "clubhouse",
        "label": "Morgan Creek Clubhouse",
        "x": 38.0,
        "y": 424.0,
        "w": 28.0,
        "d": 17.0,
        "h": 9.0,
        "rotDeg": -14,
        "color": "#e7dfd0"
      }
    ],
    "trees": [
      {
        "x": -43.9,
        "y": -4.7,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -51.1,
        "y": 5.1,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -56.6,
        "y": 19.1,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 114.6,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 328.6,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 74.8,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 58.7,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 46.7,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 376.3,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -69.4,
        "y": -9.5,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 10.1,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 0.8,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -73.2,
        "y": 43.1,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 340.0,
        "r": 4.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 435.3,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -37.4,
        "y": 21.0,
        "r": 3.4,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 32.6,
        "y": 27.5,
        "r": 3.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -43.2,
        "y": 49.3,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 34.3,
        "y": 47.0,
        "r": 4.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -40.5,
        "y": 68.8,
        "r": 3.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 31.1,
        "y": 73.9,
        "r": 4.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 94.0,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 43.7,
        "y": 89.9,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 1.1,
        "y": 130.7,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 72.7,
        "y": 132.2,
        "r": 3.5,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -2.0,
        "y": 161.6,
        "r": 2.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 75.0,
        "y": 151.2,
        "r": 3.3,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -8.8,
        "y": 179.3,
        "r": 3.5,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -0.6,
        "y": 197.8,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 1.6,
        "y": 220.2,
        "r": 3.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 64.5,
        "y": 224.5,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 65.2,
        "y": 244.9,
        "r": 3.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 1.4,
        "y": 269.5,
        "r": 3.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 67.5,
        "y": 261.3,
        "r": 3.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 58.5,
        "y": 290.3,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 64.4,
        "y": 308.5,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 61.7,
        "y": 334.5,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 58.4,
        "y": 356.2,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 64.9,
        "y": 375.8,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -38.4,
        "y": 396.0,
        "r": 3.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 35.1,
        "y": 399.7,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -43.3,
        "y": 416.3,
        "r": 3.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -28.1,
        "y": 416.6,
        "r": 4.4,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -19.0,
        "y": 430.0,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -6.3,
        "y": 432.8,
        "r": 3.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 6.6,
        "y": 428.2,
        "r": 3.6,
        "h": 13.5,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h10",
    "num": 10,
    "name": "Double Lake Reach",
    "par": 5,
    "yds": 569,
    "teeYardages": {
      "black": 569,
      "gold": 522,
      "blue": 508,
      "white": 474,
      "green": 466
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 148,
    "windLabel": "8 mph L\u2192R Quartering",
    "windVecX": 0.53,
    "windVecY": -0.85,
    "stimp": 11.0,
    "dropZone": {
      "x": -10.5,
      "y": 240.0
    },
    "subtitle": "569y \u00b7 Long Par 5 Leaving Clubhouse \u00b7 Twin Lakes Left & Dry Creek Riparian Oak Corridor",
    "green": {
      "cx": 0,
      "cy": 569,
      "rx": 12.0,
      "ry": 14.8
    },
    "bunkers": [
      {
        "cx": -16.6,
        "cy": 572.7,
        "rx": 4.5,
        "ry": 7.8
      },
      {
        "cx": 18.5,
        "cy": 550.6,
        "rx": 5.6,
        "ry": 7.8
      },
      {
        "cx": -31.0,
        "cy": 257.9,
        "rx": 5.0,
        "ry": 7.7
      },
      {
        "cx": 11.1,
        "cy": 233.6,
        "rx": 4.5,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -10.5,
        "cy": 240.0,
        "rx": 17.6,
        "ry": 80.0
      },
      {
        "cx": 10.9,
        "cy": 365.0,
        "rx": 17.2,
        "ry": 85.0
      },
      {
        "cx": 12.5,
        "cy": 490.0,
        "rx": 19.7,
        "ry": 80.0
      }
    ],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -53.1,
      "xMax": -26.7,
      "yMin": 67.8,
      "yMax": 151.5
    },
    "waterZones": [
      {
        "xMin": -53.1,
        "xMax": -26.7,
        "yMin": 67.8,
        "yMax": 151.5
      },
      {
        "xMin": -51.1,
        "xMax": -18.3,
        "yMin": 321.8,
        "yMax": 561.1
      }
    ],
    "nativeZones": [
      {
        "xMin": 36.0,
        "xMax": 72.0,
        "yMin": 90.0,
        "yMax": 485.0,
        "kind": "riparian_creek",
        "label": "Dry Creek Riparian Oak Corridor"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.4
    },
    "landmarks": [
      {
        "id": "mc_h10_clubhouse",
        "type": "clubhouse",
        "label": "Morgan Creek Clubhouse",
        "x": 34.0,
        "y": 24.0,
        "w": 28.0,
        "d": 17.0,
        "h": 9.0,
        "rotDeg": 16,
        "color": "#e7dfd0"
      }
    ],
    "trees": [
      {
        "x": -13.1,
        "y": 20.0,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 428.4,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 509.9,
        "r": 2.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 407.6,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 400.4,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 521.2,
        "r": 3.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 388.5,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 541.6,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 355.6,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 205.3,
        "r": 3.9,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 275.7,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 197.6,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 551.5,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 176.4,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 336.8,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 317.5,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 576.5,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 285.3,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 590.1,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 273.1,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 200.9,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -73.9,
        "y": 536.5,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 257.3,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 597.7,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -73.8,
        "y": 520.3,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -73.9,
        "y": 398.5,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -73.8,
        "y": 500.7,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 47.6,
        "y": 75.1,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 45.9,
        "y": 124.5,
        "r": 3.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 49.9,
        "y": 12.5,
        "r": 4.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 65.5,
        "y": 217.0,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 66.6,
        "y": 361.5,
        "r": 4.3,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 69.5,
        "y": 177.1,
        "r": 4.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 52.7,
        "y": 295.2,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 61.1,
        "y": 158.4,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 59.7,
        "y": 418.9,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 58.4,
        "y": 125.7,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 47.0,
        "y": 240.0,
        "r": 3.9,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 51.7,
        "y": 314.2,
        "r": 3.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 46.5,
        "y": 345.5,
        "r": 3.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 51.2,
        "y": 175.8,
        "r": 3.5,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 69.0,
        "y": 162.1,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 61.1,
        "y": 241.7,
        "r": 3.7,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 55.2,
        "y": 474.9,
        "r": 3.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 64.0,
        "y": 316.9,
        "r": 3.7,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": 48.7,
        "y": 386.7,
        "r": 4.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 54.5,
        "y": 377.7,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 52.6,
        "y": 423.6,
        "r": 3.7,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": 61.4,
        "y": 389.7,
        "r": 3.5,
        "h": 14.2,
        "species": "valley_oak"
      },
      {
        "x": 43.2,
        "y": 355.1,
        "r": 3.5,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 50.1,
        "y": 166.3,
        "r": 4.3,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": 67.4,
        "y": 379.0,
        "r": 4.4,
        "h": 14.3,
        "species": "valley_oak"
      },
      {
        "x": 39.3,
        "y": 237.7,
        "r": 3.5,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 43.3,
        "y": 412.4,
        "r": 3.8,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 51.6,
        "y": 275.1,
        "r": 3.5,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 64.9,
        "y": 140.1,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 65.1,
        "y": 327.5,
        "r": 4.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 48.0,
        "y": 325.8,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 54.1,
        "y": 187.5,
        "r": 4.4,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": 52.2,
        "y": 394.3,
        "r": 3.5,
        "h": 14.2,
        "species": "valley_oak"
      },
      {
        "x": 57.3,
        "y": 307.9,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 42.0,
        "y": 312.8,
        "r": 3.2,
        "h": 10.5,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h11",
    "num": 11,
    "name": "Lakeside Corner",
    "par": 4,
    "yds": 435,
    "teeYardages": {
      "black": 435,
      "gold": 425,
      "blue": 406,
      "white": 333,
      "green": 325
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": -36,
    "windLabel": "7 mph R\u2192L Helping",
    "windVecX": -0.59,
    "windVecY": 0.81,
    "stimp": 11.0,
    "dropZone": {
      "x": 34.1,
      "y": 200.0
    },
    "subtitle": "435y \u00b7 Dramatic Dogleg Right \u00b7 Large Lake Hugging Inside Left & Riparian Oak Corridor",
    "green": {
      "cx": 0,
      "cy": 435,
      "rx": 12.0,
      "ry": 15.1
    },
    "bunkers": [
      {
        "cx": 18.0,
        "cy": 418.8,
        "rx": 6.7,
        "ry": 7.4
      },
      {
        "cx": -8.0,
        "cy": 403.9,
        "rx": 7.8,
        "ry": 7.8
      },
      {
        "cx": 44.8,
        "cy": 292.3,
        "rx": 6.8,
        "ry": 7.8
      },
      {
        "cx": -19.6,
        "cy": 69.2,
        "rx": 4.5,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 34.1,
        "cy": 200.0,
        "rx": 16.3,
        "ry": 80.0
      },
      {
        "cx": 14.9,
        "cy": 335.0,
        "rx": 15.5,
        "ry": 92.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 66.0,
      "xMax": 94.0,
      "yMin": 311.1,
      "yMax": 328.4
    },
    "waterZones": [
      {
        "xMin": 66.0,
        "xMax": 94.0,
        "yMin": 311.1,
        "yMax": 328.4
      },
      {
        "xMin": -28.4,
        "xMax": -9.0,
        "yMin": 118.0,
        "yMax": 327.2
      }
    ],
    "nativeZones": [
      {
        "xMin": 56.0,
        "xMax": 88.0,
        "yMin": 110.0,
        "yMax": 309.6,
        "kind": "riparian_creek",
        "label": "Dry Creek Oak Bank"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [],
    "trees": [
      {
        "x": 73.1,
        "y": 248.7,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 72.3,
        "y": 149.2,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 130.6,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 374.0,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 115.6,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 382.6,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": -1.6,
        "r": 4.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": -8.6,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": -10.0,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 12.0,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 23.2,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 46.0,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 463.6,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 77.1,
        "r": 3.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 84.8,
        "r": 2.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 383.4,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -69.4,
        "y": 30.3,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 73.9,
        "y": 289.8,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 82.7,
        "y": 206.1,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 61.5,
        "y": 200.8,
        "r": 4.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 69.1,
        "y": 220.3,
        "r": 4.2,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 60.0,
        "y": 232.5,
        "r": 3.6,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 68.5,
        "y": 237.9,
        "r": 3.5,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 85.7,
        "y": 238.5,
        "r": 4.4,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 60.7,
        "y": 184.1,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 65.3,
        "y": 145.7,
        "r": 4.5,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 69.7,
        "y": 300.5,
        "r": 3.4,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 84.0,
        "y": 135.8,
        "r": 4.5,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 58.5,
        "y": 262.0,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 73.4,
        "y": 181.7,
        "r": 3.8,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 83.5,
        "y": 274.7,
        "r": 3.9,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": 73.1,
        "y": 269.1,
        "r": 3.6,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 64.3,
        "y": 165.0,
        "r": 3.3,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 77.8,
        "y": 172.7,
        "r": 4.2,
        "h": 14.2,
        "species": "valley_oak"
      },
      {
        "x": 62.8,
        "y": 294.9,
        "r": 3.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 60.1,
        "y": 116.9,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 62.2,
        "y": 153.5,
        "r": 3.6,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 67.7,
        "y": 173.8,
        "r": 3.3,
        "h": 14.2,
        "species": "valley_oak"
      },
      {
        "x": 81.0,
        "y": 196.4,
        "r": 3.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 85.8,
        "y": 260.6,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 58.3,
        "y": 224.8,
        "r": 3.5,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -40.7,
        "y": 22.5,
        "r": 3.5,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 43.3,
        "y": 19.7,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -25.6,
        "y": 453.0,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -14.9,
        "y": 460.7,
        "r": 3.6,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -6.1,
        "y": 469.5,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 7.2,
        "y": 468.9,
        "r": 3.5,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 16.6,
        "y": 459.7,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 32.2,
        "y": 455.1,
        "r": 3.9,
        "h": 12.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h12",
    "num": 12,
    "name": "Creek Pond Par 3",
    "par": 3,
    "yds": 173,
    "teeYardages": {
      "black": 173,
      "gold": 158,
      "blue": 145,
      "white": 128,
      "green": 119
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 161,
    "windLabel": "7 mph Headwind",
    "windVecX": 0.33,
    "windVecY": -0.95,
    "stimp": 11.0,
    "dropZone": {
      "x": 0.0,
      "y": 142.4
    },
    "subtitle": "173y \u00b7 Scenic Par 3 \u00b7 Pond Guarding Left Flank & Valley Oak Backdrop",
    "green": {
      "cx": 0,
      "cy": 173,
      "rx": 13.8,
      "ry": 14.6
    },
    "bunkers": [
      {
        "cx": 11.2,
        "cy": 150.4,
        "rx": 7.6,
        "ry": 7.7
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 142.4,
        "rx": 16.3,
        "ry": 19.0
      }
    ],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -51.0,
      "xMax": -12.1,
      "yMin": 34.0,
      "yMax": 84.2
    },
    "waterZones": [
      {
        "xMin": -51.0,
        "xMax": -12.1,
        "yMin": 34.0,
        "yMax": 84.2
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -74.0,
        "y": 142.5,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 170.6,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 1.8,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 17.2,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 29.8,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 60.6,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 77.7,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 93.5,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 130.6,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 140.1,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 176.4,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 197.0,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -73.7,
        "y": 201.8,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -42.8,
        "y": 25.7,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 34.4,
        "y": 24.7,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 38.7,
        "y": 34.8,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 39.3,
        "y": 54.6,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 38.8,
        "y": 76.4,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -38.4,
        "y": 91.5,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 42.7,
        "y": 86.3,
        "r": 3.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -34.5,
        "y": 102.7,
        "r": 3.4,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 37.6,
        "y": 98.6,
        "r": 3.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -35.9,
        "y": 122.6,
        "r": 3.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 42.5,
        "y": 114.8,
        "r": 3.5,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 136.5,
        "r": 3.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 41.3,
        "y": 140.7,
        "r": 4.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -31.5,
        "y": 147.1,
        "r": 3.5,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 38.7,
        "y": 149.1,
        "r": 4.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -29.1,
        "y": 193.4,
        "r": 4.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -13.7,
        "y": 196.7,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -6.6,
        "y": 210.3,
        "r": 4.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 6.1,
        "y": 201.6,
        "r": 4.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 15.3,
        "y": 195.7,
        "r": 3.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 30.5,
        "y": 192.1,
        "r": 3.7,
        "h": 10.3,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h13",
    "num": 13,
    "name": "Bunker Alley",
    "par": 4,
    "yds": 337,
    "teeYardages": {
      "black": 337,
      "gold": 331,
      "blue": 311,
      "white": 296,
      "green": 290
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 136,
    "windLabel": "6 mph L\u2192R Quartering",
    "windVecX": 0.69,
    "windVecY": -0.72,
    "stimp": 11.0,
    "dropZone": {
      "x": 13.3,
      "y": 200.0
    },
    "subtitle": "337y \u00b7 Dry Risk-Reward Short Par 4 \u00b7 Gated Estate Homes Left & Six Bunkers",
    "green": {
      "cx": 0,
      "cy": 337,
      "rx": 14.6,
      "ry": 15.5
    },
    "bunkers": [
      {
        "cx": -7.0,
        "cy": 348.0,
        "rx": 4.8,
        "ry": 4.7
      },
      {
        "cx": 15.9,
        "cy": 322.5,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": 3.0,
        "cy": 314.6,
        "rx": 7.2,
        "ry": 7.3
      },
      {
        "cx": 21.8,
        "cy": 351.1,
        "rx": 4.5,
        "ry": 5.5
      }
    ],
    "fairways": [
      {
        "cx": 13.3,
        "cy": 200.0,
        "rx": 15.5,
        "ry": 50.0
      },
      {
        "cx": 2.4,
        "cy": 270.0,
        "rx": 15.5,
        "ry": 60.0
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
      "fairwayMoundFt": 2.6
    },
    "landmarks": [
      {
        "id": "mc_h13_fence",
        "type": "fence",
        "label": "Estate Perimeter Fence",
        "x1": -42.0,
        "y1": 80.0,
        "x2": -42.0,
        "y2": 295.0,
        "h": 1.5,
        "color": "#8c6d4d"
      },
      {
        "id": "mc_h13_house_1",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": -56.0,
        "y": 112.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.2,
        "rotDeg": 2,
        "color": "#e2d8c7"
      },
      {
        "id": "mc_h13_house_2",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": -57.0,
        "y": 188.0,
        "w": 15.0,
        "d": 11.5,
        "h": 6.3,
        "rotDeg": -2,
        "color": "#d8ccb8"
      },
      {
        "id": "mc_h13_house_3",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": -56.0,
        "y": 264.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.1,
        "rotDeg": 1,
        "color": "#e5dccb"
      }
    ],
    "trees": [
      {
        "x": -27.8,
        "y": 236.2,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -23.4,
        "y": 118.1,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -21.2,
        "y": 218.4,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -35.8,
        "y": 250.3,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 273.1,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 212.6,
        "r": 3.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 205.0,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 192.7,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 173.0,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 142.0,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 301.8,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 134.5,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 116.2,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 75.4,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 348.9,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 310.9,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 365.1,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 372.8,
        "r": 2.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 375.6,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -40.0,
        "y": 19.3,
        "r": 4.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 23.8,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -35.3,
        "y": 43.7,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 42.9,
        "y": 43.9,
        "r": 2.9,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -38.9,
        "y": 73.9,
        "r": 4.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 36.7,
        "y": 66.5,
        "r": 4.1,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -34.6,
        "y": 94.1,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 84.3,
        "r": 3.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 109.1,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 36.7,
        "y": 107.4,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 139.6,
        "r": 3.5,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 30.9,
        "y": 132.1,
        "r": 4.1,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -29.8,
        "y": 151.0,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 47.3,
        "y": 161.1,
        "r": 4.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -22.8,
        "y": 178.5,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 56.7,
        "y": 181.0,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -27.9,
        "y": 204.3,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 49.9,
        "y": 204.1,
        "r": 3.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 43.4,
        "y": 225.1,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 46.5,
        "y": 245.5,
        "r": 4.0,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 33.0,
        "y": 270.0,
        "r": 3.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -37.3,
        "y": 285.1,
        "r": 3.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 34.3,
        "y": 284.8,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -26.4,
        "y": 355.5,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -18.4,
        "y": 368.9,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -5.9,
        "y": 370.7,
        "r": 4.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 6.2,
        "y": 366.4,
        "r": 3.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 19.4,
        "y": 365.8,
        "r": 4.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 30.1,
        "y": 355.8,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h14",
    "num": 14,
    "name": "Placer Foothills",
    "par": 5,
    "yds": 556,
    "teeYardages": {
      "black": 556,
      "gold": 525,
      "blue": 515,
      "white": 438,
      "green": 428
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -134,
    "windLabel": "8 mph R\u2192L Quartering",
    "windVecX": -0.72,
    "windVecY": -0.69,
    "stimp": 11.0,
    "dropZone": {
      "x": -6.0,
      "y": 240.0
    },
    "subtitle": "556y \u00b7 Dry Championship Par 5 \u00b7 Sweeping Golden Placer Foothill Grasslands",
    "green": {
      "cx": 0,
      "cy": 556,
      "rx": 16.9,
      "ry": 11.7
    },
    "bunkers": [
      {
        "cx": 2.1,
        "cy": 570.8,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": -11.8,
        "cy": 526.8,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 10.4,
        "cy": 468.9,
        "rx": 4.7,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -6.0,
        "cy": 240.0,
        "rx": 15.5,
        "ry": 80.0
      },
      {
        "cx": 6.0,
        "cy": 360.0,
        "rx": 15.5,
        "ry": 80.0
      },
      {
        "cx": 1.1,
        "cy": 480.0,
        "rx": 15.5,
        "ry": 80.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 38.0,
        "xMax": 76.0,
        "yMin": 80.0,
        "yMax": 495.0,
        "kind": "dense_grass",
        "label": "Golden Placer Foothill Grasslands"
      },
      {
        "xMin": -74.0,
        "xMax": -40.0,
        "yMin": 120.0,
        "yMax": 470.0,
        "kind": "dense_grass",
        "label": "Placer Foothill Meadow"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 10.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -24.9,
        "y": 406.7,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 28.7,
        "y": 474.6,
        "r": 3.6,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -30.8,
        "y": 420.6,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -46.1,
        "y": 305.1,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 165.4,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 270.7,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -73.4,
        "y": 101.3,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -73.7,
        "y": 93.3,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 300.9,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 333.6,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -37.1,
        "y": 24.9,
        "r": 4.1,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 40.2,
        "y": 22.9,
        "r": 3.8,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -33.4,
        "y": 48.3,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 31.1,
        "y": 43.1,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 69.1,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 31.1,
        "y": 64.7,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -42.4,
        "y": 85.2,
        "r": 4.1,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 39.6,
        "y": 85.9,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -42.1,
        "y": 115.7,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 38.2,
        "y": 113.1,
        "r": 4.0,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -42.6,
        "y": 135.5,
        "r": 3.5,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 130.2,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -42.2,
        "y": 151.0,
        "r": 3.5,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 36.9,
        "y": 162.0,
        "r": 3.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -48.3,
        "y": 179.5,
        "r": 3.5,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 180.4,
        "r": 4.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -46.4,
        "y": 202.8,
        "r": 3.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 24.7,
        "y": 201.5,
        "r": 3.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -40.9,
        "y": 226.7,
        "r": 3.5,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 30.4,
        "y": 224.4,
        "r": 4.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -46.6,
        "y": 243.6,
        "r": 3.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 33.1,
        "y": 240.9,
        "r": 3.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -37.7,
        "y": 265.8,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 34.4,
        "y": 268.0,
        "r": 3.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 284.4,
        "r": 3.7,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 282.5,
        "r": 3.9,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 35.4,
        "y": 308.2,
        "r": 4.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -33.3,
        "y": 330.6,
        "r": 3.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 37.7,
        "y": 328.4,
        "r": 3.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -27.4,
        "y": 354.9,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 47.2,
        "y": 348.7,
        "r": 3.6,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 373.2,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 46.2,
        "y": 380.9,
        "r": 3.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -25.1,
        "y": 573.6,
        "r": 4.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -19.1,
        "y": 589.1,
        "r": 4.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -6.8,
        "y": 594.6,
        "r": 3.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 8.4,
        "y": 595.6,
        "r": 4.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 21.0,
        "y": 587.1,
        "r": 3.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 577.0,
        "r": 3.1,
        "h": 13.3,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h15",
    "num": 15,
    "name": "Golden Meadow Bend",
    "par": 4,
    "yds": 414,
    "teeYardages": {
      "black": 414,
      "gold": 380,
      "blue": 347,
      "white": 310,
      "green": 310
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -42,
    "windLabel": "8 mph R\u2192L Helping",
    "windVecX": -0.67,
    "windVecY": 0.74,
    "stimp": 11.0,
    "dropZone": {
      "x": -22.6,
      "y": 220.0
    },
    "subtitle": "414y \u00b7 Dogleg Left \u00b7 Pond Left & Golden Placer Foothill Grasslands Right",
    "green": {
      "cx": 0,
      "cy": 414,
      "rx": 14.1,
      "ry": 15.5
    },
    "bunkers": [
      {
        "cx": -12.1,
        "cy": 398.4,
        "rx": 5.0,
        "ry": 7.8
      },
      {
        "cx": -20.5,
        "cy": 413.8,
        "rx": 5.4,
        "ry": 7.8
      },
      {
        "cx": 8.4,
        "cy": 376.1,
        "rx": 4.5,
        "ry": 4.7
      },
      {
        "cx": -37.1,
        "cy": 282.5,
        "rx": 8.1,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -22.6,
        "cy": 220.0,
        "rx": 18.4,
        "ry": 80.0
      },
      {
        "cx": -15.6,
        "cy": 335.0,
        "rx": 15.5,
        "ry": 75.0
      }
    ],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -58.8,
      "xMax": -31.3,
      "yMin": 101.4,
      "yMax": 126.0
    },
    "waterZones": [
      {
        "xMin": -58.8,
        "xMax": -31.3,
        "yMin": 101.4,
        "yMax": 126.0
      }
    ],
    "nativeZones": [
      {
        "xMin": 32.0,
        "xMax": 72.0,
        "yMin": 75.0,
        "yMax": 365.0,
        "kind": "dense_grass",
        "label": "Golden Placer Foothill Grasslands"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 10.5,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.0
    },
    "landmarks": [],
    "trees": [
      {
        "x": 13.4,
        "y": 138.7,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 293.9,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 311.0,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 258.3,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 239.2,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 227.8,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 331.7,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 199.0,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 364.7,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 121.9,
        "r": 2.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 111.2,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 374.7,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 89.5,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 82.6,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 74.2,
        "r": 4.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 392.4,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 60.1,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 50.7,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 38.4,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -73.7,
        "y": 22.9,
        "r": 3.6,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 15.6,
        "r": 3.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 438.4,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 18.9,
        "r": 4.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 31.9,
        "y": 26.2,
        "r": 4.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -41.7,
        "y": 40.1,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 37.2,
        "y": 44.8,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -31.0,
        "y": 71.4,
        "r": 4.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 37.2,
        "y": 63.0,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -43.1,
        "y": 84.2,
        "r": 3.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 36.5,
        "y": 87.7,
        "r": 3.4,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 43.7,
        "y": 107.6,
        "r": 3.7,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -58.9,
        "y": 139.3,
        "r": 3.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -54.3,
        "y": 158.4,
        "r": 3.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 9.8,
        "y": 152.2,
        "r": 3.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -56.5,
        "y": 177.4,
        "r": 3.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 12.8,
        "y": 173.1,
        "r": 3.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -59.5,
        "y": 194.6,
        "r": 3.7,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 17.2,
        "y": 194.1,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 16.4,
        "y": 217.6,
        "r": 3.4,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -67.2,
        "y": 244.2,
        "r": 3.4,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 16.5,
        "y": 241.1,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -66.0,
        "y": 271.2,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 16.7,
        "y": 269.7,
        "r": 3.7,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -28.1,
        "y": 433.7,
        "r": 3.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -18.4,
        "y": 445.8,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -5.1,
        "y": 442.7,
        "r": 3.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 6.1,
        "y": 442.5,
        "r": 3.9,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 18.0,
        "y": 440.8,
        "r": 3.6,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 30.0,
        "y": 432.7,
        "r": 3.6,
        "h": 11.3,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h16",
    "num": 16,
    "name": "Water's Edge Par 3",
    "par": 3,
    "yds": 174,
    "teeYardages": {
      "black": 174,
      "gold": 163,
      "blue": 154,
      "white": 101,
      "green": 93
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -20,
    "windLabel": "8 mph Helping Breeze",
    "windVecX": -0.34,
    "windVecY": 0.94,
    "stimp": 11.0,
    "dropZone": {
      "x": 0.0,
      "y": 96.0
    },
    "subtitle": "174y \u00b7 Signature Par 3 \u00b7 Expansive Pond Wrapping Right Flank from Tee to Green",
    "green": {
      "cx": 0,
      "cy": 174,
      "rx": 18.0,
      "ry": 16.5
    },
    "bunkers": [],
    "fairways": [],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 21.0,
      "xMax": 60.0,
      "yMin": 68.0,
      "yMax": 184.0
    },
    "waterZones": [
      {
        "xMin": 21.0,
        "xMax": 60.0,
        "yMin": 68.0,
        "yMax": 184.0
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -74.0,
        "y": 79.6,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 34.2,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 55.1,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 12.1,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 44.8,
        "r": 4.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 19.0,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 107.1,
        "r": 3.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 124.8,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 146.4,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 171.5,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": -9.5,
        "r": 3.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 197.6,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 205.4,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -35.3,
        "y": 28.7,
        "r": 3.0,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 30.4,
        "y": 25.4,
        "r": 4.1,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 32.0,
        "y": 42.4,
        "r": 4.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -32.0,
        "y": 60.9,
        "r": 4.0,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 35.7,
        "y": 53.0,
        "r": 4.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -39.1,
        "y": 67.9,
        "r": 4.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -39.8,
        "y": 82.1,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 107.2,
        "r": 3.2,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -35.2,
        "y": 118.6,
        "r": 3.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -33.9,
        "y": 140.0,
        "r": 3.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -32.6,
        "y": 150.8,
        "r": 3.5,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -30.2,
        "y": 168.7,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -39.0,
        "y": 186.8,
        "r": 4.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -49.8,
        "y": 35.9,
        "r": 3.5,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 50.8,
        "y": 39.5,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -26.4,
        "y": 192.5,
        "r": 3.4,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -17.5,
        "y": 204.3,
        "r": 4.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -6.7,
        "y": 212.2,
        "r": 3.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 6.4,
        "y": 203.9,
        "r": 3.8,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 17.1,
        "y": 199.3,
        "r": 4.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 30.5,
        "y": 193.0,
        "r": 3.6,
        "h": 13.2,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h17",
    "num": 17,
    "name": "Estate Approach",
    "par": 4,
    "yds": 407,
    "teeYardages": {
      "black": 407,
      "gold": 388,
      "blue": 366,
      "white": 296,
      "green": 296
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 70,
    "windLabel": "7 mph L\u2192R Cross",
    "windVecX": 0.94,
    "windVecY": 0.34,
    "stimp": 11.0,
    "dropZone": {
      "x": -16.0,
      "y": 225.0
    },
    "subtitle": "407y \u00b7 Dry Dogleg Left \u00b7 Gated Estate Homes & Fencing Right \u00b7 Valley Oak Approach",
    "green": {
      "cx": 0,
      "cy": 407,
      "rx": 13.5,
      "ry": 12.2
    },
    "bunkers": [
      {
        "cx": -12.4,
        "cy": 414.7,
        "rx": 4.5,
        "ry": 4.6
      }
    ],
    "fairways": [
      {
        "cx": -16.0,
        "cy": 225.0,
        "rx": 20.8,
        "ry": 75.0
      },
      {
        "cx": -11.3,
        "cy": 335.0,
        "rx": 17.8,
        "ry": 75.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [
      {
        "id": "mc_h17_fence",
        "type": "fence",
        "label": "Estate Perimeter Fence",
        "x1": 40.0,
        "y1": 85.0,
        "x2": 40.0,
        "y2": 360.0,
        "h": 1.5,
        "color": "#8c6d4d"
      },
      {
        "id": "mc_h17_house_1",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 54.0,
        "y": 118.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.2,
        "rotDeg": -2,
        "color": "#e2d8c7"
      },
      {
        "id": "mc_h17_house_2",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 55.0,
        "y": 198.0,
        "w": 15.0,
        "d": 12.0,
        "h": 6.4,
        "rotDeg": 2,
        "color": "#d8ccb8"
      },
      {
        "id": "mc_h17_house_3",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 54.0,
        "y": 278.0,
        "w": 14.5,
        "d": 11.5,
        "h": 6.1,
        "rotDeg": -1,
        "color": "#e5dccb"
      },
      {
        "id": "mc_h17_house_4",
        "type": "house",
        "label": "Morgan Creek Estate",
        "x": 54.0,
        "y": 344.0,
        "w": 14.0,
        "d": 11.0,
        "h": 6.0,
        "rotDeg": 1,
        "color": "#dcd1be"
      }
    ],
    "trees": [
      {
        "x": -51.1,
        "y": 275.7,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 8.6,
        "y": 175.1,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 36.1,
        "y": 201.5,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 275.0,
        "r": 3.6,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 302.2,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 318.5,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 72.6,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 409.1,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 439.2,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -32.1,
        "y": 26.5,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 42.8,
        "y": 24.5,
        "r": 3.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 42.4,
        "r": 3.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 43.9,
        "y": 49.4,
        "r": 2.9,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -36.7,
        "y": 63.8,
        "r": 3.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 64.2,
        "r": 3.8,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -40.7,
        "y": 94.9,
        "r": 3.1,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -33.8,
        "y": 110.2,
        "r": 4.2,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 34.8,
        "y": 110.8,
        "r": 4.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -39.9,
        "y": 134.8,
        "r": 3.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -56.7,
        "y": 156.9,
        "r": 3.2,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 22.4,
        "y": 154.4,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -52.6,
        "y": 176.2,
        "r": 3.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 31.4,
        "y": 174.0,
        "r": 4.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -55.8,
        "y": 201.0,
        "r": 3.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 27.5,
        "y": 199.6,
        "r": 3.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -63.5,
        "y": 217.6,
        "r": 3.7,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 25.8,
        "y": 225.7,
        "r": 3.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -56.9,
        "y": 239.8,
        "r": 4.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 31.6,
        "y": 244.2,
        "r": 3.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -62.2,
        "y": 261.2,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 23.7,
        "y": 264.8,
        "r": 3.6,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -55.5,
        "y": 284.7,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 18.8,
        "y": 292.1,
        "r": 3.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -54.4,
        "y": 307.2,
        "r": 3.7,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 25.1,
        "y": 308.1,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -50.3,
        "y": 334.6,
        "r": 2.9,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 27.1,
        "y": 329.6,
        "r": 2.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -44.0,
        "y": 351.4,
        "r": 3.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 27.3,
        "y": 351.5,
        "r": 3.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -44.3,
        "y": 380.2,
        "r": 3.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 28.2,
        "y": 377.9,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -55.0,
        "y": 401.4,
        "r": 3.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 19.7,
        "y": 397.8,
        "r": 3.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -28.4,
        "y": 426.9,
        "r": 3.8,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -14.0,
        "y": 431.2,
        "r": 3.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -4.8,
        "y": 434.1,
        "r": 3.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 7.3,
        "y": 441.6,
        "r": 3.9,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 19.7,
        "y": 436.2,
        "r": 3.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 29.4,
        "y": 425.4,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "mc_h18",
    "num": 18,
    "name": "Morgan Creek Finale",
    "par": 4,
    "yds": 407,
    "teeYardages": {
      "black": 407,
      "gold": 373,
      "blue": 334,
      "white": 326,
      "green": 312
    },
    "altitudeFt": 165,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -6,
    "windLabel": "8 mph Helping Breeze",
    "windVecX": -0.1,
    "windVecY": 0.99,
    "stimp": 11.0,
    "dropZone": {
      "x": 47.2,
      "y": 240.0
    },
    "subtitle": "407y \u00b7 Iconic Dogleg Right Wrapping Huge Lake Left \u00b7 Signature Morgan Creek Clubhouse Green",
    "green": {
      "cx": 0,
      "cy": 407,
      "rx": 12.0,
      "ry": 12.1
    },
    "bunkers": [
      {
        "cx": 18.2,
        "cy": 407.4,
        "rx": 5.2,
        "ry": 7.8
      },
      {
        "cx": 13.4,
        "cy": 366.2,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": 36.7,
        "cy": 329.2,
        "rx": 4.5,
        "ry": 5.0
      },
      {
        "cx": 26.3,
        "cy": 285.3,
        "rx": 4.5,
        "ry": 4.0
      }
    ],
    "fairways": [
      {
        "cx": 47.2,
        "cy": 240.0,
        "rx": 15.5,
        "ry": 70.0
      },
      {
        "cx": 31.4,
        "cy": 340.0,
        "rx": 18.4,
        "ry": 70.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -30.4,
      "xMax": -9.0,
      "yMin": 116.6,
      "yMax": 384.9
    },
    "waterZones": [
      {
        "xMin": -30.4,
        "xMax": -9.0,
        "yMin": 116.6,
        "yMax": 384.9
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 9.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.0
    },
    "landmarks": [
      {
        "id": "mc_h18_clubhouse",
        "type": "clubhouse",
        "label": "Morgan Creek Clubhouse & 19th Hole",
        "x": 38.0,
        "y": 432.0,
        "w": 28.0,
        "d": 17.0,
        "h": 9.0,
        "rotDeg": -14,
        "color": "#e7dfd0"
      }
    ],
    "trees": [
      {
        "x": -74.0,
        "y": 415.4,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 31.7,
        "r": 3.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 44.5,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -59.8,
        "y": 331.7,
        "r": 3.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -71.2,
        "y": 433.7,
        "r": 3.9,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -63.8,
        "y": 424.3,
        "r": 3.5,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -71.0,
        "y": 297.4,
        "r": 3.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -58.9,
        "y": 394.5,
        "r": 3.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -69.9,
        "y": 365.1,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -72.4,
        "y": 390.0,
        "r": 3.1,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -72.8,
        "y": 265.5,
        "r": 3.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -30.2,
        "y": 21.7,
        "r": 3.6,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 35.3,
        "y": 26.5,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 42.3,
        "r": 3.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 33.8,
        "y": 48.0,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -41.2,
        "y": 65.6,
        "r": 3.2,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 30.2,
        "y": 72.4,
        "r": 2.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -35.2,
        "y": 87.0,
        "r": 3.8,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 36.4,
        "y": 86.5,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -39.1,
        "y": 114.6,
        "r": 3.6,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 31.5,
        "y": 106.1,
        "r": 3.5,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 135.6,
        "r": 3.8,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 44.0,
        "y": 135.8,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -36.9,
        "y": 153.5,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 43.4,
        "y": 151.8,
        "r": 3.4,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 14.5,
        "y": 175.8,
        "r": 3.2,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 80.8,
        "y": 178.0,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 15.1,
        "y": 199.7,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 85.7,
        "y": 205.9,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 10.1,
        "y": 221.2,
        "r": 2.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 84.8,
        "y": 220.4,
        "r": 3.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 83.3,
        "y": 242.0,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 16.9,
        "y": 261.3,
        "r": 3.5,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 78.6,
        "y": 269.1,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 89.8,
        "y": 285.6,
        "r": 3.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 78.4,
        "y": 313.4,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 66.8,
        "y": 332.3,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 74.8,
        "y": 356.1,
        "r": 3.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -0.3,
        "y": 375.0,
        "r": 3.0,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 65.3,
        "y": 378.4,
        "r": 3.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 71.8,
        "y": 396.2,
        "r": 3.6,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 419.4,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -24.3,
        "y": 424.0,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -17.0,
        "y": 436.5,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -4.8,
        "y": 434.0,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 7.2,
        "y": 441.0,
        "r": 3.5,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 13.5,
        "y": 427.0,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      }
    ]
  }
];

  const FRONT_9 = HOLES.slice(0, 9);
  const BACK_9 = HOLES.slice(9, 18);
  const CTP_HOLE_IDS = HOLES.filter((h) => h.par === 3).map((h) => h.id);

  const courseData = {
    meta: COURSE_META,
    holes: HOLES,
    front9: FRONT_9,
    back9: BACK_9,
    ctpHoleIds: CTP_HOLE_IDS,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = courseData;
  }
  if (typeof root !== 'undefined' && root) {
    root.ShotLabCourses = root.ShotLabCourses || {};
    root.ShotLabCourses.morgan_creek_golf_club = courseData;
  }
})(typeof window !== 'undefined' ? window : globalThis);

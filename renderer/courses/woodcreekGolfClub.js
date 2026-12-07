/**
 * Woodcreek Golf Club (Roseville, CA) — All 18 Real Holes for ShotLab Links Track A.
 * Aerial-verified against USGS orthophotos + OpenStreetMap Overpass geometry (EPSG:26910,
 * strictly filtered lon >= -121.3345), Pleasant Grove Creek oak walls & riparian nativeZones,
 * iconic municipal water tank (H1/H2), Woodcreek Clubhouse (H9/H10/H18) & Roseville homes (H11-H18),
 * calibrated to the official 4-tee Woodcreek Golf Club Scorecard
 * (Gold 6,518y · Blue 6,041y · White 5,483y · Red 4,739y · Par 72 · Elev 125 ft).
 *
 * UMD module: exposes `window.ShotLabCourses.woodcreek_golf_club` and `module.exports`.
 */
(function (root) {
  'use strict';

  const COURSE_META = {
  "id": "woodcreek_golf_club",
  "name": "Woodcreek Golf Club",
  "location": "Roseville, CA",
  "designer": "Robert Muir Graves (1995)",
  "altitudeFt": 125,
  "theme": "sonoma_oak",
  "par": 72,
  "frontPar": 36,
  "backPar": 36,
  "yds": 6518,
  "frontYds": 3318,
  "backYds": 3200,
  "tees": {
    "gold": 6518,
    "blue": 6041,
    "white": 5483,
    "red": 4739
  },
  "teeMeta": {
    "gold": {
      "id": "gold",
      "label": "Gold (Back)",
      "shortLabel": "Gold",
      "color": "#f59e0b",
      "rating": 72.0,
      "slope": 132,
      "totalYds": 6518,
      "frontYds": 3318,
      "backYds": 3200
    },
    "blue": {
      "id": "blue",
      "label": "Blue (Champ)",
      "shortLabel": "Blue",
      "color": "#3b82f6",
      "rating": 70.0,
      "slope": 122,
      "totalYds": 6041,
      "frontYds": 3010,
      "backYds": 3031
    },
    "white": {
      "id": "white",
      "label": "White (Men's)",
      "shortLabel": "White",
      "color": "#f8fafc",
      "rating": 67.1,
      "slope": 117,
      "totalYds": 5483,
      "frontYds": 2738,
      "backYds": 2745
    },
    "red": {
      "id": "red",
      "label": "Red (Forward)",
      "shortLabel": "Red",
      "color": "#ef4444",
      "rating": 65.2,
      "slope": 110,
      "totalYds": 4739,
      "frontYds": 2299,
      "backYds": 2440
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

  const HOLES = [
  {
    "id": "wc_h01",
    "num": 1,
    "name": "Water Tank Opener",
    "par": 4,
    "yds": 398,
    "teeYardages": {
      "gold": 398,
      "blue": 376,
      "white": 337,
      "red": 294
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 24,
    "windLabel": "6 mph Helping Breeze",
    "windVecX": 0.41,
    "windVecY": 0.91,
    "stimp": 10.5,
    "dropZone": {
      "x": -46.7,
      "y": 200.0
    },
    "subtitle": "398y \u00b7 Sweeping Dogleg Left \u00b7 Pleasant Grove Creek Oaks Left \u00b7 Municipal Water Tank Skyline Right",
    "green": {
      "cx": 0,
      "cy": 398,
      "rx": 12.0,
      "ry": 14.9
    },
    "bunkers": [
      {
        "cx": -64.6,
        "cy": 289.3,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -31.1,
        "cy": 273.7,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -25.7,
        "cy": 245.6,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -46.7,
        "cy": 200.0,
        "rx": 16.0,
        "ry": 80.0
      },
      {
        "cx": -36.2,
        "cy": 320.0,
        "rx": 15.5,
        "ry": 80.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -92.0,
        "xMax": -68.0,
        "yMin": 60.0,
        "yMax": 280.1,
        "kind": "riparian_creek",
        "label": "Pleasant Grove Creek Riparian Oaks"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [
      {
        "id": "wc_h1_water_tank",
        "type": "silo",
        "label": "Water Tank",
        "x": 46.0,
        "y": 438.0,
        "r": 5.8,
        "h": 18.0,
        "color": "#f1f5f9"
      }
    ],
    "trees": [
      {
        "x": -73.4,
        "y": 111.1,
        "r": 3.4,
        "h": 14.0,
        "species": "valley_oak"
      },
      {
        "x": -86.3,
        "y": 97.8,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -85.2,
        "y": 157.3,
        "r": 4.6,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -73.3,
        "y": 89.7,
        "r": 4.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -88.8,
        "y": 273.7,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -84.8,
        "y": 132.1,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -75.9,
        "y": 253.6,
        "r": 4.5,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -89.6,
        "y": 146.0,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -71.5,
        "y": 67.5,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -80.8,
        "y": 106.1,
        "r": 3.7,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -85.6,
        "y": 211.9,
        "r": 4.5,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -71.4,
        "y": 127.4,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -85.4,
        "y": 240.0,
        "r": 3.6,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -86.3,
        "y": 90.2,
        "r": 4.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -83.2,
        "y": 185.8,
        "r": 4.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -85.5,
        "y": 69.5,
        "r": 4.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -80.8,
        "y": 246.1,
        "r": 3.5,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -73.5,
        "y": 161.7,
        "r": 4.4,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -80.6,
        "y": 232.3,
        "r": 4.0,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -37.7,
        "y": 26.9,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 35.8,
        "y": 26.9,
        "r": 3.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -36.1,
        "y": 47.4,
        "r": 3.9,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 34.1,
        "y": 40.7,
        "r": 3.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 72.2,
        "r": 3.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 37.2,
        "y": 68.0,
        "r": 3.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -33.9,
        "y": 86.6,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 84.3,
        "r": 4.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -33.2,
        "y": 112.0,
        "r": 4.3,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 32.0,
        "y": 114.8,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -5.1,
        "y": 137.8,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -7.4,
        "y": 150.3,
        "r": 3.4,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -15.8,
        "y": 177.7,
        "r": 3.7,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -77.9,
        "y": 202.4,
        "r": 3.8,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -9.1,
        "y": 204.9,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -89.0,
        "y": 226.2,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 227.4,
        "r": 3.6,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -6.8,
        "y": 265.8,
        "r": 3.9,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -76.4,
        "y": 283.7,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -6.0,
        "y": 283.4,
        "r": 3.7,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -67.6,
        "y": 309.1,
        "r": 3.9,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 313.0,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -69.7,
        "y": 326.2,
        "r": 3.5,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 2.6,
        "y": 329.3,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -31.5,
        "y": 420.0,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -15.6,
        "y": 425.0,
        "r": 3.7,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -5.6,
        "y": 429.9,
        "r": 3.7,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 6.7,
        "y": 429.3,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 16.5,
        "y": 422.4,
        "r": 3.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 32.9,
        "y": 418.6,
        "r": 3.7,
        "h": 10.0,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h02",
    "num": 2,
    "name": "Creekside Pond",
    "par": 4,
    "yds": 348,
    "teeYardages": {
      "gold": 348,
      "blue": 311,
      "white": 290,
      "red": 257
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": -142,
    "windLabel": "6 mph R\u2192L Quartering",
    "windVecX": -0.62,
    "windVecY": -0.79,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.6,
      "y": 180.0
    },
    "subtitle": "348y \u00b7 White Water Tank Left of Tee \u00b7 Oak Corridor Left \u00b7 Pond Guarding Right Green",
    "green": {
      "cx": 0,
      "cy": 348,
      "rx": 16.5,
      "ry": 11.5
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": 0.6,
        "cy": 180.0,
        "rx": 15.9,
        "ry": 60.0
      },
      {
        "cx": -8.3,
        "cy": 260.0,
        "rx": 17.6,
        "ry": 60.0
      },
      {
        "cx": -3.7,
        "cy": 302.5,
        "rx": 17.5,
        "ry": 40.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 19.1,
      "xMax": 44.5,
      "yMin": 286.5,
      "yMax": 362.0
    },
    "waterZones": [
      {
        "xMin": 19.1,
        "xMax": 44.5,
        "yMin": 286.5,
        "yMax": 362.0
      }
    ],
    "nativeZones": [
      {
        "xMin": -68.0,
        "xMax": -34.0,
        "yMin": 60.0,
        "yMax": 310.0,
        "kind": "riparian_creek",
        "label": "Pleasant Grove Creek Corridor"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [
      {
        "id": "wc_h2_water_tank",
        "type": "silo",
        "label": "Water Tank",
        "x": -48.0,
        "y": 14.0,
        "r": 5.8,
        "h": 18.0,
        "color": "#f1f5f9"
      }
    ],
    "trees": [
      {
        "x": -48.1,
        "y": 72.8,
        "r": 3.7,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -63.8,
        "y": 85.3,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -64.3,
        "y": 193.9,
        "r": 4.6,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -49.4,
        "y": 272.3,
        "r": 4.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -56.4,
        "y": 154.1,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -56.6,
        "y": 69.6,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -57.7,
        "y": 98.1,
        "r": 4.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -61.4,
        "y": 299.6,
        "r": 4.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -54.8,
        "y": 203.0,
        "r": 4.0,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -48.7,
        "y": 289.9,
        "r": 3.7,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -44.8,
        "y": 125.2,
        "r": 3.8,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -38.8,
        "y": 72.8,
        "r": 4.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -57.8,
        "y": 145.8,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -43.6,
        "y": 207.4,
        "r": 3.7,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -59.0,
        "y": 273.8,
        "r": 3.3,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -54.2,
        "y": 226.1,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 179.5,
        "r": 4.5,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -51.7,
        "y": 121.3,
        "r": 3.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 286.4,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -50.1,
        "y": 172.2,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -55.5,
        "y": 192.5,
        "r": 4.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -53.6,
        "y": 281.1,
        "r": 4.0,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 114.1,
        "r": 3.4,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -64.3,
        "y": 126.3,
        "r": 4.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -40.5,
        "y": 146.0,
        "r": 4.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -49.6,
        "y": 254.5,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -60.8,
        "y": 251.5,
        "r": 4.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -46.9,
        "y": 219.2,
        "r": 4.6,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -49.4,
        "y": 162.4,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 219.1,
        "r": 4.6,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 25.2,
        "r": 3.7,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 36.4,
        "y": 23.8,
        "r": 3.6,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -44.0,
        "y": 48.2,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 35.8,
        "y": 45.0,
        "r": 3.7,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 63.9,
        "r": 4.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -40.9,
        "y": 94.3,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 30.9,
        "y": 86.0,
        "r": 3.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 30.4,
        "y": 107.5,
        "r": 3.6,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -37.1,
        "y": 128.4,
        "r": 3.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 42.3,
        "y": 135.4,
        "r": 3.5,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -35.7,
        "y": 159.2,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 31.4,
        "y": 153.2,
        "r": 3.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -29.0,
        "y": 368.3,
        "r": 4.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -18.6,
        "y": 380.3,
        "r": 4.3,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -6.1,
        "y": 382.8,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 6.8,
        "y": 380.2,
        "r": 3.7,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 19.2,
        "y": 376.4,
        "r": 3.8,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 31.2,
        "y": 367.5,
        "r": 3.7,
        "h": 10.5,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h03",
    "num": 3,
    "name": "Pleasant Grove Bend",
    "par": 4,
    "yds": 375,
    "teeYardages": {
      "gold": 375,
      "blue": 345,
      "white": 317,
      "red": 258
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": -9,
    "windLabel": "7 mph Helping Breeze",
    "windVecX": -0.16,
    "windVecY": 0.99,
    "stimp": 10.5,
    "dropZone": {
      "x": 35.8,
      "y": 240.0
    },
    "subtitle": "375y \u00b7 Dogleg Right Around Creek & Pond Left \u00b7 Riparian Oak Corridor \u00b7 Guarded Green",
    "green": {
      "cx": 0,
      "cy": 375,
      "rx": 14.0,
      "ry": 12.9
    },
    "bunkers": [
      {
        "cx": 21.4,
        "cy": 356.0,
        "rx": 4.5,
        "ry": 7.0
      },
      {
        "cx": 20.0,
        "cy": 337.5,
        "rx": 6.1,
        "ry": 7.8
      },
      {
        "cx": 34.0,
        "cy": 340.4,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 36.8,
        "cy": 324.4,
        "rx": 8.2,
        "ry": 5.3
      }
    ],
    "fairways": [
      {
        "cx": 35.8,
        "cy": 240.0,
        "rx": 15.5,
        "ry": 60.0
      },
      {
        "cx": 16.6,
        "cy": 315.0,
        "rx": 15.5,
        "ry": 55.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -40.4,
      "xMax": -9.0,
      "yMin": 53.3,
      "yMax": 127.3
    },
    "waterZones": [
      {
        "xMin": -40.4,
        "xMax": -9.0,
        "yMin": 53.3,
        "yMax": 127.3
      },
      {
        "xMin": 66.0,
        "xMax": 94.0,
        "yMin": 251.0,
        "yMax": 291.1
      }
    ],
    "nativeZones": [
      {
        "xMin": -66.0,
        "xMax": -28.0,
        "yMin": 145.0,
        "yMax": 320.0,
        "kind": "riparian_creek",
        "label": "Pleasant Grove Creek Wetlands"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.0,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [
      {
        "id": "wc_h3_bridge",
        "type": "bridge",
        "label": "Pleasant Grove Bridge",
        "x": -18.0,
        "y": 178.0,
        "w": 4.2,
        "d": 11.0,
        "h": 1.4,
        "rotDeg": 74,
        "color": "#8b5e3c"
      }
    ],
    "trees": [
      {
        "x": -51.5,
        "y": 294.2,
        "r": 4.1,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -31.2,
        "y": 151.1,
        "r": 3.8,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -34.3,
        "y": 255.0,
        "r": 4.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -37.1,
        "y": 240.5,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -63.2,
        "y": 242.4,
        "r": 4.4,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": -44.8,
        "y": 161.0,
        "r": 3.6,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -62.4,
        "y": 152.3,
        "r": 3.6,
        "h": 14.3,
        "species": "valley_oak"
      },
      {
        "x": -62.4,
        "y": 306.3,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -40.3,
        "y": 300.6,
        "r": 3.7,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -54.3,
        "y": 257.5,
        "r": 3.6,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -31.3,
        "y": 209.5,
        "r": 4.5,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -52.1,
        "y": 277.0,
        "r": 4.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -32.8,
        "y": 316.9,
        "r": 4.4,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -42.9,
        "y": 211.7,
        "r": 3.9,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": -55.0,
        "y": 208.3,
        "r": 3.8,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -54.4,
        "y": 248.1,
        "r": 3.8,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -39.4,
        "y": 263.6,
        "r": 4.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -43.7,
        "y": 274.6,
        "r": 3.3,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -43.5,
        "y": 149.7,
        "r": 4.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -40.9,
        "y": 200.9,
        "r": 4.5,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -35.8,
        "y": 188.9,
        "r": 4.0,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -52.0,
        "y": 316.8,
        "r": 3.9,
        "h": 14.3,
        "species": "valley_oak"
      },
      {
        "x": -40.4,
        "y": 171.1,
        "r": 4.6,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -47.7,
        "y": 194.8,
        "r": 4.5,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -59.5,
        "y": 278.9,
        "r": 3.5,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -47.2,
        "y": 185.9,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -56.9,
        "y": 235.6,
        "r": 4.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -33.7,
        "y": 279.9,
        "r": 4.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -63.5,
        "y": 167.1,
        "r": 4.0,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -49.4,
        "y": 285.3,
        "r": 3.4,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -56.1,
        "y": 197.6,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -31.3,
        "y": 173.8,
        "r": 3.4,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 21.6,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 38.2,
        "y": 26.2,
        "r": 3.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 33.8,
        "y": 49.6,
        "r": 3.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 32.1,
        "y": 66.9,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 31.4,
        "y": 86.9,
        "r": 3.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 38.0,
        "y": 112.0,
        "r": 4.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -34.5,
        "y": 139.4,
        "r": 3.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 38.4,
        "y": 131.5,
        "r": 4.2,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 42.3,
        "y": 155.1,
        "r": 3.7,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 5.7,
        "y": 173.4,
        "r": 3.8,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 66.9,
        "y": 180.9,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -26.4,
        "y": 393.5,
        "r": 3.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -17.3,
        "y": 405.0,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -4.7,
        "y": 401.7,
        "r": 4.2,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 6.6,
        "y": 406.2,
        "r": 3.5,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 17.2,
        "y": 400.5,
        "r": 4.4,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 27.9,
        "y": 392.4,
        "r": 4.0,
        "h": 13.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h04",
    "num": 4,
    "name": "Valley Oak Short",
    "par": 3,
    "yds": 174,
    "teeYardages": {
      "gold": 174,
      "blue": 148,
      "white": 122,
      "red": 100
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": -3,
    "windLabel": "6 mph Helping Breeze",
    "windVecX": -0.05,
    "windVecY": 1.0,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 144.2
    },
    "subtitle": "174y \u00b7 Dry Parkland Par 3 \u00b7 Mature Valley Oaks & Twin Greenside Bunkers",
    "green": {
      "cx": 0,
      "cy": 174,
      "rx": 12.0,
      "ry": 13.8
    },
    "bunkers": [
      {
        "cx": 22.0,
        "cy": 175.7,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -9.5,
        "cy": 149.1,
        "rx": 5.9,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 144.2,
        "rx": 14.5,
        "ry": 18.4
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
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -31.9,
        "y": 26.1,
        "r": 4.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 42.0,
        "y": 29.4,
        "r": 3.4,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -39.7,
        "y": 42.7,
        "r": 4.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 30.4,
        "y": 36.9,
        "r": 3.6,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -40.2,
        "y": 58.9,
        "r": 3.6,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 51.6,
        "r": 3.3,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -43.5,
        "y": 77.7,
        "r": 3.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 73.6,
        "r": 3.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -38.4,
        "y": 90.3,
        "r": 3.7,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 40.5,
        "y": 88.2,
        "r": 4.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -43.9,
        "y": 109.5,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 32.6,
        "y": 99.5,
        "r": 3.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -40.1,
        "y": 117.9,
        "r": 3.7,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 125.3,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -43.5,
        "y": 135.0,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -37.1,
        "y": 155.7,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 41.4,
        "y": 146.2,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -40.3,
        "y": 163.4,
        "r": 2.9,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 163.2,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -35.0,
        "y": 186.5,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 40.9,
        "y": 181.8,
        "r": 4.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -45.7,
        "y": 31.1,
        "r": 3.7,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 46.3,
        "y": 40.5,
        "r": 3.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -50.5,
        "y": 71.0,
        "r": 4.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 44.6,
        "y": 67.2,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 48.3,
        "y": 85.2,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 47.8,
        "y": 95.4,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 53.4,
        "y": 113.4,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -26.9,
        "y": 192.9,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -15.8,
        "y": 201.3,
        "r": 3.5,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -5.9,
        "y": 207.5,
        "r": 4.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 6.7,
        "y": 205.5,
        "r": 3.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 17.0,
        "y": 199.2,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 25.4,
        "y": 189.9,
        "r": 3.4,
        "h": 10.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h05",
    "num": 5,
    "name": "Wetland Reach",
    "par": 5,
    "yds": 533,
    "teeYardages": {
      "gold": 533,
      "blue": 499,
      "white": 453,
      "red": 417
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -37,
    "windLabel": "8 mph R\u2192L Helping",
    "windVecX": -0.6,
    "windVecY": 0.8,
    "stimp": 10.5,
    "dropZone": {
      "x": 20.0,
      "y": 205.0
    },
    "subtitle": "533y \u00b7 Double-Dogleg Par 5 \u00b7 Pleasant Grove Creek Wetlands & Pond Guarding Layup Left",
    "green": {
      "cx": 0,
      "cy": 533,
      "rx": 14.5,
      "ry": 11.5
    },
    "bunkers": [
      {
        "cx": -5.9,
        "cy": 554.7,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -25.6,
        "cy": 539.0,
        "rx": 6.9,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 20.0,
        "cy": 205.0,
        "rx": 17.4,
        "ry": 65.0
      },
      {
        "cx": 22.7,
        "cy": 295.0,
        "rx": 15.7,
        "ry": 65.0
      },
      {
        "cx": -19.9,
        "cy": 425.0,
        "rx": 15.5,
        "ry": 92.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 66.0,
      "xMax": 94.0,
      "yMin": 214.8,
      "yMax": 272.1
    },
    "waterZones": [
      {
        "xMin": 66.0,
        "xMax": 94.0,
        "yMin": 214.8,
        "yMax": 272.1
      }
    ],
    "nativeZones": [
      {
        "xMin": -76.0,
        "xMax": -44.0,
        "yMin": 90.0,
        "yMax": 365.0,
        "kind": "riparian_creek",
        "label": "Pleasant Grove Creek Riparian"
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
        "x": -48.7,
        "y": 225.9,
        "r": 3.5,
        "h": 14.3,
        "species": "valley_oak"
      },
      {
        "x": -53.1,
        "y": 331.1,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -59.8,
        "y": 314.7,
        "r": 4.6,
        "h": 14.3,
        "species": "valley_oak"
      },
      {
        "x": -66.6,
        "y": 344.0,
        "r": 3.7,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -70.7,
        "y": 260.6,
        "r": 3.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -49.4,
        "y": 342.6,
        "r": 3.7,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -59.6,
        "y": 181.2,
        "r": 3.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -60.0,
        "y": 224.9,
        "r": 4.2,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -56.0,
        "y": 164.5,
        "r": 4.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -67.5,
        "y": 277.3,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -67.3,
        "y": 177.9,
        "r": 4.4,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -54.3,
        "y": 200.8,
        "r": 4.5,
        "h": 14.0,
        "species": "valley_oak"
      },
      {
        "x": -61.9,
        "y": 203.9,
        "r": 3.6,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -66.8,
        "y": 247.4,
        "r": 3.6,
        "h": 14.0,
        "species": "valley_oak"
      },
      {
        "x": -57.5,
        "y": 307.4,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -58.4,
        "y": 349.3,
        "r": 4.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -71.0,
        "y": 135.5,
        "r": 4.6,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -67.3,
        "y": 163.3,
        "r": 4.6,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -46.6,
        "y": 152.5,
        "r": 4.4,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -46.6,
        "y": 105.5,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -51.9,
        "y": 274.7,
        "r": 3.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -67.5,
        "y": 145.7,
        "r": 3.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -55.6,
        "y": 290.2,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -48.7,
        "y": 118.5,
        "r": 4.5,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -64.8,
        "y": 286.0,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -47.4,
        "y": 188.4,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -70.8,
        "y": 231.8,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -51.0,
        "y": 235.4,
        "r": 3.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -62.1,
        "y": 332.0,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -71.4,
        "y": 268.3,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -56.4,
        "y": 123.3,
        "r": 3.5,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -65.0,
        "y": 323.7,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -48.3,
        "y": 144.2,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -41.0,
        "y": 29.3,
        "r": 3.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 40.0,
        "y": 20.4,
        "r": 4.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -31.2,
        "y": 41.9,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 40.6,
        "y": 50.9,
        "r": 4.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -36.7,
        "y": 72.8,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 41.4,
        "y": 72.0,
        "r": 4.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -41.2,
        "y": 93.5,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 43.3,
        "y": 95.2,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -36.9,
        "y": 107.4,
        "r": 3.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 34.5,
        "y": 114.6,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -27.6,
        "y": 552.3,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -18.1,
        "y": 564.3,
        "r": 3.8,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 7.3,
        "y": 567.5,
        "r": 3.7,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 20.1,
        "y": 562.8,
        "r": 3.5,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 28.9,
        "y": 551.1,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h06",
    "num": 6,
    "name": "Kaseberg Return",
    "par": 4,
    "yds": 427,
    "teeYardages": {
      "gold": 427,
      "blue": 399,
      "white": 376,
      "red": 293
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 147,
    "windLabel": "7 mph L\u2192R Quartering",
    "windVecX": 0.54,
    "windVecY": -0.84,
    "stimp": 10.5,
    "dropZone": {
      "x": -23.7,
      "y": 230.0
    },
    "subtitle": "427y \u00b7 Demanding Dogleg Left \u00b7 Pond Short-Left & Creekside Oak Wall",
    "green": {
      "cx": 0,
      "cy": 427,
      "rx": 18.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -22.1,
        "cy": 437.2,
        "rx": 7.5,
        "ry": 6.9
      }
    ],
    "fairways": [
      {
        "cx": -23.7,
        "cy": 230.0,
        "rx": 16.1,
        "ry": 80.0
      },
      {
        "cx": -16.0,
        "cy": 345.0,
        "rx": 16.8,
        "ry": 75.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -44.2,
      "xMax": -8.1,
      "yMin": 62.4,
      "yMax": 111.0
    },
    "waterZones": [
      {
        "xMin": -44.2,
        "xMax": -8.1,
        "yMin": 62.4,
        "yMax": 111.0
      },
      {
        "xMin": -94.0,
        "xMax": -66.0,
        "yMin": 220.0,
        "yMax": 279.5
      }
    ],
    "nativeZones": [
      {
        "xMin": -64.5,
        "xMax": -46.0,
        "yMin": 130.0,
        "yMax": 370.0,
        "kind": "riparian_creek",
        "label": "Kaseberg Creek Oak Ravine"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -52.7,
        "y": 205.3,
        "r": 3.8,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -53.2,
        "y": 323.5,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -57.8,
        "y": 348.4,
        "r": 4.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -55.2,
        "y": 278.7,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -60.5,
        "y": 157.5,
        "r": 4.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -57.8,
        "y": 187.7,
        "r": 3.6,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -51.0,
        "y": 337.7,
        "r": 3.7,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -51.7,
        "y": 138.7,
        "r": 4.5,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -49.1,
        "y": 263.7,
        "r": 3.4,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -57.8,
        "y": 150.4,
        "r": 3.8,
        "h": 14.4,
        "species": "valley_oak"
      },
      {
        "x": -52.9,
        "y": 365.9,
        "r": 3.5,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -48.3,
        "y": 252.1,
        "r": 4.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -52.0,
        "y": 182.2,
        "r": 4.1,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -50.6,
        "y": 288.0,
        "r": 4.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -56.3,
        "y": 316.5,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -59.4,
        "y": 223.6,
        "r": 4.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -50.5,
        "y": 353.1,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -48.6,
        "y": 196.8,
        "r": 3.4,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -60.0,
        "y": 203.0,
        "r": 3.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 22.5,
        "r": 3.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 35.0,
        "y": 24.3,
        "r": 3.6,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -35.3,
        "y": 50.7,
        "r": 3.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 37.3,
        "y": 45.5,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 32.0,
        "y": 66.3,
        "r": 3.9,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 41.1,
        "y": 95.8,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 113.4,
        "r": 3.8,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -39.1,
        "y": 130.3,
        "r": 4.0,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 39.8,
        "y": 135.8,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 9.5,
        "y": 153.2,
        "r": 4.0,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -65.9,
        "y": 179.6,
        "r": 3.0,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 18.8,
        "y": 180.5,
        "r": 3.7,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 18.7,
        "y": 197.2,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 18.0,
        "y": 220.5,
        "r": 3.8,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 14.4,
        "y": 247.3,
        "r": 3.5,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -61.5,
        "y": 261.9,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 11.7,
        "y": 271.0,
        "r": 4.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 10.8,
        "y": 293.1,
        "r": 3.5,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -64.8,
        "y": 311.9,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 19.1,
        "y": 306.8,
        "r": 4.2,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 27.4,
        "y": 331.0,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 26.0,
        "y": 355.7,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -54.4,
        "y": 378.7,
        "r": 4.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 19.9,
        "y": 374.8,
        "r": 3.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -32.9,
        "y": 450.0,
        "r": 4.0,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -18.9,
        "y": 459.8,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -6.8,
        "y": 465.5,
        "r": 3.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 7.8,
        "y": 463.7,
        "r": 3.7,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 19.5,
        "y": 455.9,
        "r": 3.5,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 25.9,
        "y": 443.2,
        "r": 4.1,
        "h": 13.3,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h07",
    "num": 7,
    "name": "Roseville Gamble",
    "par": 4,
    "yds": 319,
    "teeYardages": {
      "gold": 319,
      "blue": 300,
      "white": 267,
      "red": 255
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": -141,
    "windLabel": "6 mph R\u2192L Quartering",
    "windVecX": -0.63,
    "windVecY": -0.78,
    "stimp": 10.5,
    "dropZone": {
      "x": 36.4,
      "y": 170.0
    },
    "subtitle": "319y \u00b7 Dry Risk-Reward Short Par 4 \u00b7 Sharp Dogleg Right Through Oak Corridor",
    "green": {
      "cx": 0,
      "cy": 319,
      "rx": 18.0,
      "ry": 11.5
    },
    "bunkers": [
      {
        "cx": -0.8,
        "cy": 292.3,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 36.4,
        "cy": 170.0,
        "rx": 15.5,
        "ry": 50.0
      },
      {
        "cx": 42.6,
        "cy": 235.0,
        "rx": 15.5,
        "ry": 55.0
      },
      {
        "cx": 19.2,
        "cy": 273.5,
        "rx": 17.5,
        "ry": 40.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [],
    "trees": [
      {
        "x": -36.2,
        "y": 19.5,
        "r": 3.9,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 37.4,
        "y": 26.9,
        "r": 3.0,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -32.0,
        "y": 40.1,
        "r": 4.3,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 43.8,
        "r": 3.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -41.8,
        "y": 65.5,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 38.1,
        "y": 65.4,
        "r": 3.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -40.0,
        "y": 93.8,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 43.7,
        "y": 92.7,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -34.2,
        "y": 107.0,
        "r": 3.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 41.3,
        "y": 111.2,
        "r": 2.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 4.7,
        "y": 134.0,
        "r": 3.6,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 79.0,
        "y": 139.1,
        "r": 3.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 4.8,
        "y": 151.2,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 79.9,
        "y": 159.5,
        "r": 2.9,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -7.6,
        "y": 178.4,
        "r": 2.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 71.1,
        "y": 177.1,
        "r": 4.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 80.0,
        "y": 205.5,
        "r": 3.8,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -4.5,
        "y": 221.0,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 71.1,
        "y": 218.0,
        "r": 3.5,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 77.6,
        "y": 243.2,
        "r": 3.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 76.8,
        "y": 270.7,
        "r": 3.3,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 79.0,
        "y": 282.8,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 60.4,
        "y": 310.4,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -43.8,
        "y": 337.8,
        "r": 3.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 31.6,
        "y": 326.7,
        "r": 4.1,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -44.2,
        "y": 33.2,
        "r": 3.9,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 45.7,
        "y": 34.9,
        "r": 3.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -49.9,
        "y": 55.7,
        "r": 3.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 53.6,
        "y": 51.1,
        "r": 4.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -48.4,
        "y": 82.9,
        "r": 4.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -54.3,
        "y": 101.9,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 49.0,
        "y": 105.4,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -15.8,
        "y": 120.6,
        "r": 3.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 90.0,
        "y": 122.1,
        "r": 3.4,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -11.4,
        "y": 144.0,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 90.6,
        "y": 141.7,
        "r": 3.9,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -7.8,
        "y": 166.2,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 84.5,
        "y": 170.8,
        "r": 4.3,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -13.2,
        "y": 186.5,
        "r": 3.7,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 88.4,
        "y": 186.9,
        "r": 3.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -13.4,
        "y": 208.9,
        "r": 3.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 89.2,
        "y": 207.4,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -29.5,
        "y": 339.6,
        "r": 3.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -16.6,
        "y": 347.8,
        "r": 4.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 348.8,
        "r": 3.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 8.2,
        "y": 357.6,
        "r": 3.9,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 21.9,
        "y": 351.4,
        "r": 4.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 35.0,
        "y": 340.9,
        "r": 3.6,
        "h": 13.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h08",
    "num": 8,
    "name": "Creek Carry",
    "par": 3,
    "yds": 219,
    "teeYardages": {
      "gold": 219,
      "blue": 128,
      "white": 109,
      "red": 89
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 122,
    "windLabel": "8 mph L\u2192R Quartering",
    "windVecX": 0.85,
    "windVecY": -0.53,
    "stimp": 10.5,
    "dropZone": {
      "x": -10.0,
      "y": 145.0
    },
    "subtitle": "219y \u00b7 Signature Long Par 3 \u00b7 Pond Guarding Right Approach & Pleasant Grove Creek Oaks",
    "green": {
      "cx": 0,
      "cy": 219,
      "rx": 14.2,
      "ry": 16.5
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": 0,
        "cy": 186.5,
        "rx": 16.7,
        "ry": 20.1
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 18.5,
      "xMax": 46.0,
      "yMin": 130.0,
      "yMax": 184.0
    },
    "waterZones": [
      {
        "xMin": 18.5,
        "xMax": 46.0,
        "yMin": 130.0,
        "yMax": 184.0
      }
    ],
    "nativeZones": [
      {
        "xMin": -62.0,
        "xMax": -26.0,
        "yMin": 45.0,
        "yMax": 195.0,
        "kind": "riparian_creek",
        "label": "Pleasant Grove Creek Ravine"
      }
    ],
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
        "x": -53.2,
        "y": 184.9,
        "r": 4.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -46.5,
        "y": 144.8,
        "r": 3.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -29.4,
        "y": 62.7,
        "r": 4.6,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -28.7,
        "y": 47.7,
        "r": 3.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -42.6,
        "y": 116.4,
        "r": 3.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -33.4,
        "y": 96.5,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -39.9,
        "y": 158.7,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -53.3,
        "y": 109.2,
        "r": 4.4,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -53.6,
        "y": 175.3,
        "r": 3.6,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -44.2,
        "y": 106.2,
        "r": 4.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -55.5,
        "y": 70.5,
        "r": 3.4,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -28.8,
        "y": 155.3,
        "r": 3.6,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -49.0,
        "y": 129.9,
        "r": 4.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -32.7,
        "y": 75.7,
        "r": 4.4,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -43.3,
        "y": 82.4,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -34.6,
        "y": 171.9,
        "r": 3.8,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -59.3,
        "y": 123.6,
        "r": 3.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -31.6,
        "y": 122.8,
        "r": 3.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -55.4,
        "y": 81.0,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -39.4,
        "y": 66.4,
        "r": 3.5,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": -52.8,
        "y": 166.4,
        "r": 3.5,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -48.7,
        "y": 63.5,
        "r": 4.3,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -37.0,
        "y": 51.8,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -30.8,
        "y": 184.8,
        "r": 4.0,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -56.9,
        "y": 56.3,
        "r": 4.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -38.9,
        "y": 150.2,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 21.5,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 31.5,
        "y": 29.1,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -25.4,
        "y": 236.8,
        "r": 3.7,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -20.0,
        "y": 253.6,
        "r": 4.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -5.1,
        "y": 248.0,
        "r": 4.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 7.4,
        "y": 253.6,
        "r": 4.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 22.4,
        "y": 252.2,
        "r": 3.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 30.1,
        "y": 237.8,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h09",
    "num": 9,
    "name": "Clubhouse S-Curve",
    "par": 5,
    "yds": 525,
    "teeYardages": {
      "gold": 525,
      "blue": 504,
      "white": 467,
      "red": 336
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 134,
    "windLabel": "7 mph L\u2192R Quartering",
    "windVecX": 0.72,
    "windVecY": -0.69,
    "stimp": 10.5,
    "dropZone": {
      "x": -43.2,
      "y": 235.0
    },
    "subtitle": "525y \u00b7 Official Par 5 \u00b7 Flanking Ponds & Riparian Oaks Back to Woodcreek Clubhouse",
    "green": {
      "cx": 0,
      "cy": 525,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 20.5,
        "cy": 517.2,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 23.3,
        "cy": 536.4,
        "rx": 8.0,
        "ry": 7.8
      },
      {
        "cx": -57.3,
        "cy": 307.5,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -12.2,
        "cy": 256.2,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -43.2,
        "cy": 235.0,
        "rx": 15.5,
        "ry": 65.0
      },
      {
        "cx": -18.4,
        "cy": 325.0,
        "rx": 18.0,
        "ry": 65.0
      },
      {
        "cx": 12.2,
        "cy": 435.0,
        "rx": 18.1,
        "ry": 85.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 10.9,
      "xMax": 55.1,
      "yMin": 300.4,
      "yMax": 348.2
    },
    "waterZones": [
      {
        "xMin": 10.9,
        "xMax": 55.1,
        "yMin": 300.4,
        "yMax": 348.2
      },
      {
        "xMin": -39.8,
        "xMax": -7.7,
        "yMin": 391.8,
        "yMax": 480.7
      }
    ],
    "nativeZones": [
      {
        "xMin": -86.0,
        "xMax": -60.2,
        "yMin": 90.0,
        "yMax": 298.3,
        "kind": "riparian_creek",
        "label": "Pleasant Grove Creek Wetlands"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.0
    },
    "landmarks": [
      {
        "id": "wc_h9_clubhouse",
        "type": "clubhouse",
        "label": "Woodcreek Clubhouse",
        "x": 44.0,
        "y": 548.0,
        "w": 26.0,
        "d": 16.0,
        "h": 8.5,
        "rotDeg": -12,
        "color": "#e2d9c8"
      }
    ],
    "trees": [
      {
        "x": -78.4,
        "y": 108.4,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -64.2,
        "y": 184.2,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -83.9,
        "y": 202.3,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -63.6,
        "y": 192.7,
        "r": 3.5,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -69.3,
        "y": 112.3,
        "r": 3.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -77.5,
        "y": 168.6,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -75.3,
        "y": 276.3,
        "r": 3.8,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -81.8,
        "y": 229.8,
        "r": 3.9,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -76.1,
        "y": 196.1,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -67.1,
        "y": 157.4,
        "r": 3.7,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -83.6,
        "y": 179.9,
        "r": 3.7,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -71.0,
        "y": 217.1,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -67.8,
        "y": 285.6,
        "r": 3.7,
        "h": 14.3,
        "species": "valley_oak"
      },
      {
        "x": -64.0,
        "y": 241.5,
        "r": 4.0,
        "h": 14.3,
        "species": "valley_oak"
      },
      {
        "x": -67.8,
        "y": 142.8,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -68.6,
        "y": 271.8,
        "r": 4.0,
        "h": 14.2,
        "species": "valley_oak"
      },
      {
        "x": -72.7,
        "y": 188.3,
        "r": 4.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -78.9,
        "y": 237.5,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -62.4,
        "y": 168.2,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -68.6,
        "y": 200.7,
        "r": 4.5,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -77.0,
        "y": 284.1,
        "r": 4.4,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -82.1,
        "y": 116.1,
        "r": 3.5,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -67.6,
        "y": 104.0,
        "r": 3.7,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -67.1,
        "y": 134.2,
        "r": 3.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -81.4,
        "y": 151.5,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 26.6,
        "r": 2.9,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 31.6,
        "y": 26.6,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -35.8,
        "y": 47.3,
        "r": 4.2,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 38.7,
        "y": 47.2,
        "r": 3.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -43.8,
        "y": 68.6,
        "r": 2.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 36.4,
        "y": 68.7,
        "r": 3.6,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -40.1,
        "y": 86.9,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 43.8,
        "y": 93.2,
        "r": 3.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -39.1,
        "y": 108.8,
        "r": 2.9,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 32.6,
        "y": 111.6,
        "r": 4.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -35.1,
        "y": 139.1,
        "r": 3.5,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 31.1,
        "y": 135.5,
        "r": 4.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -43.5,
        "y": 160.9,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 31.2,
        "y": 161.5,
        "r": 3.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -13.1,
        "y": 180.2,
        "r": 3.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -10.3,
        "y": 204.7,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -4.8,
        "y": 227.2,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -27.9,
        "y": 544.5,
        "r": 3.6,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -15.2,
        "y": 551.3,
        "r": 4.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -5.8,
        "y": 557.8,
        "r": 3.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 7.7,
        "y": 561.3,
        "r": 3.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 18.1,
        "y": 551.8,
        "r": 3.9,
        "h": 11.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h10",
    "num": 10,
    "name": "Woodcreek Turn",
    "par": 5,
    "yds": 552,
    "teeYardages": {
      "gold": 552,
      "blue": 523,
      "white": 477,
      "red": 406
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": -53,
    "windLabel": "7 mph R\u2192L Helping",
    "windVecX": -0.8,
    "windVecY": 0.6,
    "stimp": 10.5,
    "dropZone": {
      "x": 11.8,
      "y": 235.0
    },
    "subtitle": "552y \u00b7 Long Par 5 Leaving Clubhouse \u00b7 Ponds Left & Short-Right \u00b7 Sweeping Dogleg Right",
    "green": {
      "cx": 0,
      "cy": 552,
      "rx": 16.0,
      "ry": 13.9
    },
    "bunkers": [
      {
        "cx": 6.3,
        "cy": 567.4,
        "rx": 7.0,
        "ry": 7.8
      },
      {
        "cx": 1.2,
        "cy": 282.0,
        "rx": 7.4,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 11.8,
        "cy": 235.0,
        "rx": 18.8,
        "ry": 65.0
      },
      {
        "cx": 22.4,
        "cy": 330.0,
        "rx": 17.0,
        "ry": 70.0
      },
      {
        "cx": 12.3,
        "cy": 425.0,
        "rx": 16.1,
        "ry": 65.0
      },
      {
        "cx": 5.5,
        "cy": 504.1,
        "rx": 17.5,
        "ry": 40.0
      }
    ],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -41.2,
      "xMax": -13.2,
      "yMin": 143.1,
      "yMax": 221.6
    },
    "waterZones": [
      {
        "xMin": -41.2,
        "xMax": -13.2,
        "yMin": 143.1,
        "yMax": 221.6
      },
      {
        "xMin": -43.5,
        "xMax": -13.4,
        "yMin": 50.4,
        "yMax": 112.2
      }
    ],
    "nativeZones": [
      {
        "xMin": -74.0,
        "xMax": -42.0,
        "yMin": 255.0,
        "yMax": 490.0,
        "kind": "riparian_creek",
        "label": "Pleasant Grove Creek Oaks"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.2
    },
    "landmarks": [
      {
        "id": "wc_h10_clubhouse",
        "type": "clubhouse",
        "label": "Woodcreek Clubhouse",
        "x": -28.0,
        "y": 28.0,
        "w": 26.0,
        "d": 16.0,
        "h": 8.5,
        "rotDeg": 16,
        "color": "#e2d9c8"
      }
    ],
    "trees": [
      {
        "x": -51.0,
        "y": 390.4,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -66.3,
        "y": 379.0,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -55.5,
        "y": 325.8,
        "r": 3.2,
        "h": 14.1,
        "species": "valley_oak"
      },
      {
        "x": -59.4,
        "y": 346.7,
        "r": 4.4,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -45.4,
        "y": 451.5,
        "r": 3.6,
        "h": 14.3,
        "species": "valley_oak"
      },
      {
        "x": -62.6,
        "y": 359.0,
        "r": 3.6,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -59.2,
        "y": 409.3,
        "r": 3.8,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -53.2,
        "y": 447.3,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -71.9,
        "y": 365.8,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -47.7,
        "y": 337.7,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -65.1,
        "y": 268.6,
        "r": 3.8,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -54.7,
        "y": 424.6,
        "r": 4.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -57.8,
        "y": 458.5,
        "r": 3.6,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -44.1,
        "y": 405.0,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -71.1,
        "y": 405.7,
        "r": 4.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -47.1,
        "y": 425.9,
        "r": 4.6,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -68.5,
        "y": 463.7,
        "r": 4.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -61.1,
        "y": 311.5,
        "r": 3.5,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -62.9,
        "y": 301.2,
        "r": 4.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -62.6,
        "y": 398.5,
        "r": 3.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -54.2,
        "y": 315.1,
        "r": 4.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -63.8,
        "y": 434.2,
        "r": 4.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -49.8,
        "y": 360.0,
        "r": 4.0,
        "h": 14.0,
        "species": "valley_oak"
      },
      {
        "x": -46.0,
        "y": 485.6,
        "r": 3.5,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -49.1,
        "y": 368.6,
        "r": 4.0,
        "h": 13.9,
        "species": "valley_oak"
      },
      {
        "x": -66.6,
        "y": 330.7,
        "r": 4.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -56.2,
        "y": 286.3,
        "r": 4.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -71.6,
        "y": 456.0,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 31.9,
        "y": 25.6,
        "r": 3.1,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 42.6,
        "r": 3.3,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 33.8,
        "y": 63.2,
        "r": 3.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 85.6,
        "r": 4.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 43.8,
        "y": 117.6,
        "r": 3.3,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 38.0,
        "y": 139.3,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 160.6,
        "r": 3.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 53.5,
        "y": 176.9,
        "r": 3.6,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 52.3,
        "y": 204.9,
        "r": 3.8,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -25.1,
        "y": 227.6,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 51.5,
        "y": 220.2,
        "r": 4.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -29.0,
        "y": 249.0,
        "r": 3.8,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 52.4,
        "y": 246.4,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -24.8,
        "y": 264.8,
        "r": 2.9,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 47.6,
        "y": 271.0,
        "r": 3.9,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -26.7,
        "y": 570.7,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -14.2,
        "y": 576.5,
        "r": 3.2,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -6.3,
        "y": 587.5,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 6.1,
        "y": 580.8,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 21.5,
        "y": 583.9,
        "r": 4.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 28.4,
        "y": 569.7,
        "r": 4.3,
        "h": 11.4,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h11",
    "num": 11,
    "name": "Neighborhood Corner",
    "par": 4,
    "yds": 306,
    "teeYardages": {
      "gold": 306,
      "blue": 292,
      "white": 275,
      "red": 246
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": -146,
    "windLabel": "6 mph R\u2192L Quartering",
    "windVecX": -0.56,
    "windVecY": -0.83,
    "stimp": 10.5,
    "dropZone": {
      "x": 49.0,
      "y": 185.0
    },
    "subtitle": "306y \u00b7 Dry Short Dogleg Right \u00b7 Roseville Homes & Fence Left \u00b7 Five Bunkers Guarding Turn",
    "green": {
      "cx": 0,
      "cy": 306,
      "rx": 12.4,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 23.4,
        "cy": 299.2,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -24.1,
        "cy": 314.0,
        "rx": 8.2,
        "ry": 6.8
      },
      {
        "cx": -24.8,
        "cy": 297.4,
        "rx": 8.2,
        "ry": 5.5
      },
      {
        "cx": 29.9,
        "cy": 314.8,
        "rx": 4.5,
        "ry": 7.6
      }
    ],
    "fairways": [
      {
        "cx": 49.0,
        "cy": 185.0,
        "rx": 15.5,
        "ry": 45.0
      },
      {
        "cx": 53.2,
        "cy": 235.0,
        "rx": 15.5,
        "ry": 45.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [
      {
        "id": "wc_h11_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -36.0,
        "y1": 75.0,
        "x2": -36.0,
        "y2": 265.0,
        "h": 1.5,
        "color": "#9a7b58"
      },
      {
        "id": "wc_h11_house_1",
        "type": "house",
        "label": "Roseville Home",
        "x": -48.0,
        "y": 98.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.4,
        "rotDeg": 2,
        "color": "#d6cfc2"
      },
      {
        "id": "wc_h11_house_2",
        "type": "house",
        "label": "Roseville Home",
        "x": -49.0,
        "y": 156.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.6,
        "rotDeg": -1,
        "color": "#cfc5b4"
      },
      {
        "id": "wc_h11_house_3",
        "type": "house",
        "label": "Roseville Home",
        "x": -48.0,
        "y": 216.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.3,
        "rotDeg": 3,
        "color": "#ddd5c7"
      }
    ],
    "trees": [
      {
        "x": -37.3,
        "y": 22.7,
        "r": 4.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 31.3,
        "y": 23.5,
        "r": 3.9,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -35.7,
        "y": 44.7,
        "r": 2.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 39.6,
        "y": 41.0,
        "r": 3.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -39.2,
        "y": 62.3,
        "r": 4.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 38.3,
        "y": 67.9,
        "r": 3.3,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 36.1,
        "y": 90.6,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 42.6,
        "y": 109.2,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 11.3,
        "y": 131.9,
        "r": 3.9,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 92.4,
        "y": 134.8,
        "r": 3.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 7.0,
        "y": 157.9,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 87.9,
        "y": 155.6,
        "r": 3.5,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 18.9,
        "y": 179.1,
        "r": 3.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 84.3,
        "y": 180.2,
        "r": 3.6,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 13.3,
        "y": 200.0,
        "r": 3.0,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 88.3,
        "y": 199.2,
        "r": 3.6,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 6.7,
        "y": 222.2,
        "r": 4.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 89.4,
        "y": 222.3,
        "r": 3.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 12.5,
        "y": 241.7,
        "r": 4.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 84.7,
        "y": 248.1,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 10.8,
        "y": 263.0,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 96.0,
        "y": 262.5,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 42.3,
        "y": 291.8,
        "r": 3.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -43.7,
        "y": 305.7,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -46.9,
        "y": 38.0,
        "r": 3.6,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 51.9,
        "y": 34.0,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -49.0,
        "y": 53.1,
        "r": 3.4,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 45.4,
        "y": 60.3,
        "r": 3.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -42.6,
        "y": 78.5,
        "r": 3.3,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 46.1,
        "y": 83.8,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 43.1,
        "y": 100.4,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -54.9,
        "y": 127.6,
        "r": 3.3,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 50.0,
        "y": 127.8,
        "r": 3.5,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -4.1,
        "y": 140.8,
        "r": 3.2,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 99.0,
        "y": 141.0,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 0.1,
        "y": 167.6,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 94.9,
        "y": 167.0,
        "r": 3.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 99.6,
        "y": 191.1,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 93.6,
        "y": 208.4,
        "r": 3.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 3.3,
        "y": 253.9,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -1.3,
        "y": 271.2,
        "r": 3.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 97.1,
        "y": 273.3,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -28.3,
        "y": 325.8,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -19.5,
        "y": 339.8,
        "r": 3.3,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 336.3,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 8.1,
        "y": 344.2,
        "r": 3.3,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 18.1,
        "y": 332.9,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h12",
    "num": 12,
    "name": "Oak Lane Approach",
    "par": 4,
    "yds": 321,
    "teeYardages": {
      "gold": 321,
      "blue": 293,
      "white": 264,
      "red": 238
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": -80,
    "windLabel": "6 mph R\u2192L Cross",
    "windVecX": -0.98,
    "windVecY": 0.17,
    "stimp": 10.5,
    "dropZone": {
      "x": 9.7,
      "y": 150.0
    },
    "subtitle": "321y \u00b7 Dry Positional Par 4 \u00b7 Residential Fencing Outer Left \u00b7 Well-Bunkered Green",
    "green": {
      "cx": 0,
      "cy": 321,
      "rx": 15.0,
      "ry": 13.7
    },
    "bunkers": [
      {
        "cx": 13.1,
        "cy": 303.1,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 28.7,
        "cy": 317.7,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -1.7,
        "cy": 253.3,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 28.3,
        "cy": 187.9,
        "rx": 8.0,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 9.7,
        "cy": 150.0,
        "rx": 17.2,
        "ry": 50.0
      },
      {
        "cx": 13.6,
        "cy": 210.0,
        "rx": 15.5,
        "ry": 50.0
      },
      {
        "cx": 6.1,
        "cy": 273.3,
        "rx": 17.5,
        "ry": 40.0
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
      "fairwayMoundFt": 2.4
    },
    "landmarks": [
      {
        "id": "wc_h12_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -38.0,
        "y1": 80.0,
        "x2": -38.0,
        "y2": 280.0,
        "h": 1.5,
        "color": "#9a7b58"
      },
      {
        "id": "wc_h12_house_1",
        "type": "house",
        "label": "Roseville Home",
        "x": -50.0,
        "y": 105.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.4,
        "rotDeg": 1,
        "color": "#d6cfc2"
      },
      {
        "id": "wc_h12_house_2",
        "type": "house",
        "label": "Roseville Home",
        "x": -51.0,
        "y": 168.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.5,
        "rotDeg": -2,
        "color": "#cfc5b4"
      },
      {
        "id": "wc_h12_house_3",
        "type": "house",
        "label": "Roseville Home",
        "x": -49.0,
        "y": 232.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.3,
        "rotDeg": 2,
        "color": "#dfd8ca"
      }
    ],
    "trees": [
      {
        "x": -34.0,
        "y": 20.5,
        "r": 3.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 43.8,
        "y": 22.6,
        "r": 3.8,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -33.1,
        "y": 45.9,
        "r": 2.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 49.3,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -35.0,
        "y": 64.5,
        "r": 3.7,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 41.8,
        "y": 68.5,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -34.1,
        "y": 90.6,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 31.9,
        "y": 86.7,
        "r": 3.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -31.8,
        "y": 106.8,
        "r": 2.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 43.3,
        "y": 109.5,
        "r": 3.5,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -29.8,
        "y": 129.0,
        "r": 3.9,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 41.2,
        "y": 135.1,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -31.3,
        "y": 150.6,
        "r": 3.7,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 40.2,
        "y": 156.5,
        "r": 3.6,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -30.6,
        "y": 180.6,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 52.8,
        "y": 175.2,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -30.5,
        "y": 196.0,
        "r": 4.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 53.0,
        "y": 201.3,
        "r": 4.1,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -28.3,
        "y": 225.0,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 48.6,
        "y": 227.8,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -27.5,
        "y": 249.4,
        "r": 3.6,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 44.1,
        "y": 239.4,
        "r": 2.9,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -27.9,
        "y": 271.8,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 44.8,
        "y": 268.5,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -27.7,
        "y": 287.1,
        "r": 2.9,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 36.8,
        "y": 292.4,
        "r": 4.3,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -26.5,
        "y": 311.2,
        "r": 3.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 39.0,
        "y": 310.3,
        "r": 3.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -39.7,
        "y": 337.0,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 38.8,
        "y": 334.1,
        "r": 3.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -49.0,
        "y": 29.5,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 47.5,
        "y": 34.9,
        "r": 3.9,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -51.3,
        "y": 62.6,
        "r": 3.7,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -44.5,
        "y": 73.3,
        "r": 2.9,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 49.7,
        "y": 79.6,
        "r": 3.8,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 63.4,
        "y": 97.3,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 57.2,
        "y": 119.5,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 54.6,
        "y": 142.3,
        "r": 3.5,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 58.7,
        "y": 165.4,
        "r": 3.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 52.0,
        "y": 185.9,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -33.0,
        "y": 205.0,
        "r": 3.4,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 64.3,
        "y": 207.7,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -27.0,
        "y": 339.9,
        "r": 4.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -15.7,
        "y": 348.3,
        "r": 4.0,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -4.8,
        "y": 348.5,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 6.7,
        "y": 352.6,
        "r": 3.9,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 21.6,
        "y": 353.0,
        "r": 3.8,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 27.9,
        "y": 338.5,
        "r": 4.3,
        "h": 11.4,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h13",
    "num": 13,
    "name": "Placer Bend",
    "par": 4,
    "yds": 367,
    "teeYardages": {
      "gold": 367,
      "blue": 341,
      "white": 305,
      "red": 262
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": -118,
    "windLabel": "7 mph R\u2192L Cross",
    "windVecX": -0.88,
    "windVecY": -0.47,
    "stimp": 10.5,
    "dropZone": {
      "x": 40.8,
      "y": 170.0
    },
    "subtitle": "367y \u00b7 Dry Dogleg Right \u00b7 Neighborhood Homes & Fencing Left \u00b7 Rolling Oak Fairway",
    "green": {
      "cx": 0,
      "cy": 367,
      "rx": 12.0,
      "ry": 15.6
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": 40.8,
        "cy": 170.0,
        "rx": 15.5,
        "ry": 50.0
      },
      {
        "cx": 45.8,
        "cy": 225.0,
        "rx": 15.5,
        "ry": 45.0
      },
      {
        "cx": 20.6,
        "cy": 317.4,
        "rx": 17.5,
        "ry": 40.0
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
      "fairwayMoundFt": 2.6
    },
    "landmarks": [
      {
        "id": "wc_h13_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -36.0,
        "y1": 85.0,
        "x2": -36.0,
        "y2": 325.0,
        "h": 1.5,
        "color": "#9a7b58"
      },
      {
        "id": "wc_h13_house_1",
        "type": "house",
        "label": "Roseville Home",
        "x": -48.0,
        "y": 110.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.5,
        "rotDeg": -1,
        "color": "#d4cab8"
      },
      {
        "id": "wc_h13_house_2",
        "type": "house",
        "label": "Roseville Home",
        "x": -49.0,
        "y": 175.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.3,
        "rotDeg": 2,
        "color": "#ddd5c7"
      },
      {
        "id": "wc_h13_house_3",
        "type": "house",
        "label": "Roseville Home",
        "x": -48.0,
        "y": 240.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.6,
        "rotDeg": -2,
        "color": "#cfc5b4"
      },
      {
        "id": "wc_h13_house_4",
        "type": "house",
        "label": "Roseville Home",
        "x": -48.0,
        "y": 302.0,
        "w": 12.0,
        "d": 9.5,
        "h": 5.2,
        "rotDeg": 1,
        "color": "#d6cfc2"
      }
    ],
    "trees": [
      {
        "x": -30.8,
        "y": 18.3,
        "r": 3.4,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 42.3,
        "y": 21.8,
        "r": 3.7,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -30.6,
        "y": 47.0,
        "r": 2.9,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 32.3,
        "y": 45.6,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -30.9,
        "y": 66.7,
        "r": 3.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 31.3,
        "y": 69.1,
        "r": 3.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 36.6,
        "y": 86.3,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 116.1,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 32.6,
        "y": 117.9,
        "r": 4.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 9.7,
        "y": 137.0,
        "r": 3.4,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 75.3,
        "y": 139.5,
        "r": 3.4,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -0.3,
        "y": 156.5,
        "r": 4.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 80.2,
        "y": 159.8,
        "r": 2.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 0.2,
        "y": 181.7,
        "r": 3.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 74.1,
        "y": 175.9,
        "r": 3.5,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 7.4,
        "y": 202.0,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 74.7,
        "y": 204.0,
        "r": 4.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 84.2,
        "y": 227.8,
        "r": 3.5,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 2.6,
        "y": 245.9,
        "r": 3.0,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 82.6,
        "y": 238.6,
        "r": 3.7,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 13.2,
        "y": 271.8,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 86.0,
        "y": 269.1,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -21.3,
        "y": 287.2,
        "r": 4.0,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 53.9,
        "y": 285.0,
        "r": 3.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -19.1,
        "y": 309.3,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 64.4,
        "y": 309.3,
        "r": 3.9,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -18.9,
        "y": 333.5,
        "r": 3.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 63.5,
        "y": 333.9,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": 354.9,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -43.5,
        "y": 375.7,
        "r": 3.6,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 41.1,
        "y": 376.1,
        "r": 3.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -42.7,
        "y": 31.2,
        "r": 3.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 48.1,
        "y": 30.9,
        "r": 3.9,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -49.3,
        "y": 53.4,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 50.4,
        "y": 60.0,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -51.6,
        "y": 82.4,
        "r": 3.9,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 45.7,
        "y": 83.4,
        "r": 3.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -50.0,
        "y": 97.9,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 55.9,
        "y": 105.2,
        "r": 3.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -9.4,
        "y": 128.9,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 82.9,
        "y": 124.7,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -2.2,
        "y": 140.0,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 85.2,
        "y": 149.9,
        "r": 3.7,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -29.4,
        "y": 387.6,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -18.1,
        "y": 398.3,
        "r": 4.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 397.3,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 8.1,
        "y": 405.2,
        "r": 3.6,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 18.5,
        "y": 394.5,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 24.1,
        "y": 382.1,
        "r": 3.2,
        "h": 11.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h14",
    "num": 14,
    "name": "South Pines Par 3",
    "par": 3,
    "yds": 197,
    "teeYardages": {
      "gold": 197,
      "blue": 183,
      "white": 175,
      "red": 164
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 77,
    "windLabel": "7 mph L\u2192R Cross",
    "windVecX": 0.97,
    "windVecY": 0.22,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 165.9
    },
    "subtitle": "197y \u00b7 Dry Mid-Long Par 3 \u00b7 Framed by Oaks, Twin Bunkers & Roseville Homes Behind",
    "green": {
      "cx": 0,
      "cy": 197,
      "rx": 12.2,
      "ry": 15.1
    },
    "bunkers": [
      {
        "cx": -22.7,
        "cy": 203.9,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 165.9,
        "rx": 14.7,
        "ry": 19.3
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [
      {
        "id": "wc_h14_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -38.0,
        "y1": 225.0,
        "x2": 38.0,
        "y2": 225.0,
        "h": 1.4,
        "color": "#9a7b58"
      },
      {
        "id": "wc_h14_house_1",
        "type": "house",
        "label": "Roseville Home",
        "x": -22.0,
        "y": 238.0,
        "w": 12.0,
        "d": 9.5,
        "h": 5.3,
        "rotDeg": 2,
        "color": "#d6cfc2"
      },
      {
        "id": "wc_h14_house_2",
        "type": "house",
        "label": "Roseville Home",
        "x": 18.0,
        "y": 238.0,
        "w": 12.5,
        "d": 9.5,
        "h": 5.5,
        "rotDeg": -2,
        "color": "#cfc5b4"
      }
    ],
    "trees": [
      {
        "x": -41.6,
        "y": 28.1,
        "r": 3.7,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 40.8,
        "y": 20.9,
        "r": 3.5,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -42.0,
        "y": 42.1,
        "r": 2.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 35.6,
        "y": 35.9,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -40.7,
        "y": 56.9,
        "r": 4.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 57.8,
        "r": 3.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 71.4,
        "r": 3.6,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 38.4,
        "y": 73.4,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 89.9,
        "r": 3.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 38.6,
        "y": 84.8,
        "r": 4.0,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 99.3,
        "r": 4.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 38.0,
        "y": 103.5,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -30.4,
        "y": 116.8,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 30.6,
        "y": 119.3,
        "r": 3.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -35.7,
        "y": 139.5,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 43.4,
        "y": 139.6,
        "r": 3.4,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 153.5,
        "r": 3.8,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 30.6,
        "y": 155.6,
        "r": 4.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -30.9,
        "y": 164.5,
        "r": 3.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 37.4,
        "y": 165.9,
        "r": 3.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -32.4,
        "y": 179.9,
        "r": 3.9,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 34.7,
        "y": 188.3,
        "r": 3.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -38.9,
        "y": 200.4,
        "r": 3.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -39.8,
        "y": 211.5,
        "r": 3.1,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 31.9,
        "y": 220.2,
        "r": 3.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 52.5,
        "y": 32.5,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 43.4,
        "y": 50.8,
        "r": 3.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -45.3,
        "y": 67.0,
        "r": 3.5,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 48.9,
        "y": 68.3,
        "r": 3.5,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 218.2,
        "r": 4.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -6.5,
        "y": 233.8,
        "r": 4.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 7.6,
        "y": 233.0,
        "r": 3.8,
        "h": 12.1,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h15",
    "num": 15,
    "name": "Roseville Corridor",
    "par": 4,
    "yds": 426,
    "teeYardages": {
      "gold": 426,
      "blue": 408,
      "white": 359,
      "red": 329
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 118,
    "windLabel": "8 mph L\u2192R Cross",
    "windVecX": 0.88,
    "windVecY": -0.47,
    "stimp": 10.5,
    "dropZone": {
      "x": -22.2,
      "y": 220.0
    },
    "subtitle": "426y \u00b7 Dry Long Par 4 \u00b7 Subtle Dogleg Left Lined by Backyard Fences & Valley Oaks",
    "green": {
      "cx": 0,
      "cy": 426,
      "rx": 12.6,
      "ry": 16.5
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": -22.2,
        "cy": 220.0,
        "rx": 15.5,
        "ry": 80.0
      },
      {
        "cx": -11.3,
        "cy": 340.0,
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
      "teeElevFt": 8.0,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [
      {
        "id": "wc_h15_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -58.0,
        "y1": 90.0,
        "x2": -58.0,
        "y2": 365.0,
        "h": 1.5,
        "color": "#9a7b58"
      },
      {
        "id": "wc_h15_house_1",
        "type": "house",
        "label": "Roseville Home",
        "x": -70.0,
        "y": 118.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.4,
        "rotDeg": 1,
        "color": "#ddd5c7"
      },
      {
        "id": "wc_h15_house_2",
        "type": "house",
        "label": "Roseville Home",
        "x": -71.0,
        "y": 186.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.5,
        "rotDeg": -2,
        "color": "#d6cfc2"
      },
      {
        "id": "wc_h15_house_3",
        "type": "house",
        "label": "Roseville Home",
        "x": -70.0,
        "y": 256.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.3,
        "rotDeg": 2,
        "color": "#cfc5b4"
      },
      {
        "id": "wc_h15_house_4",
        "type": "house",
        "label": "Roseville Home",
        "x": -70.0,
        "y": 328.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.4,
        "rotDeg": -1,
        "color": "#dfd8ca"
      }
    ],
    "trees": [
      {
        "x": -38.3,
        "y": 25.9,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 20.1,
        "r": 3.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -39.4,
        "y": 49.3,
        "r": 2.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 38.9,
        "y": 50.2,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -36.6,
        "y": 71.1,
        "r": 3.6,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 38.4,
        "y": 70.4,
        "r": 3.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -30.5,
        "y": 88.7,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 41.7,
        "y": 87.8,
        "r": 4.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -37.1,
        "y": 111.4,
        "r": 3.7,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 34.2,
        "y": 108.5,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -63.2,
        "y": 135.5,
        "r": 3.7,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 19.1,
        "y": 132.7,
        "r": 3.9,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 20.6,
        "y": 152.0,
        "r": 3.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 18.4,
        "y": 182.0,
        "r": 4.3,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 13.5,
        "y": 201.6,
        "r": 4.1,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -52.9,
        "y": 217.5,
        "r": 3.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 20.3,
        "y": 226.8,
        "r": 3.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -63.6,
        "y": 238.2,
        "r": 3.1,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 12.2,
        "y": 240.2,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -63.1,
        "y": 267.1,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 8.6,
        "y": 269.7,
        "r": 3.7,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 11.5,
        "y": 292.7,
        "r": 3.8,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -43.3,
        "y": 314.8,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 31.9,
        "y": 311.3,
        "r": 4.0,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -49.0,
        "y": 327.6,
        "r": 4.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 26.7,
        "y": 336.1,
        "r": 3.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -45.2,
        "y": 349.7,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 29.6,
        "y": 352.6,
        "r": 4.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -53.6,
        "y": 379.6,
        "r": 3.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 28.4,
        "y": 372.9,
        "r": 4.2,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -45.7,
        "y": 400.7,
        "r": 2.9,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 28.6,
        "y": 396.1,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -43.2,
        "y": 422.9,
        "r": 3.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 20.8,
        "y": 421.9,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 443.8,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 40.9,
        "y": 443.8,
        "r": 3.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -51.7,
        "y": 33.5,
        "r": 4.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 45.0,
        "y": 31.1,
        "r": 3.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -53.2,
        "y": 57.5,
        "r": 4.0,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 44.9,
        "y": 59.1,
        "r": 4.1,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -50.2,
        "y": 77.7,
        "r": 3.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 53.1,
        "y": 82.7,
        "r": 4.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -28.6,
        "y": 446.0,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -14.5,
        "y": 451.0,
        "r": 3.5,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -5.6,
        "y": 457.8,
        "r": 3.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 6.4,
        "y": 456.2,
        "r": 4.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 17.8,
        "y": 452.3,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 446.4,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h16",
    "num": 16,
    "name": "Woodcreek Oaks",
    "par": 5,
    "yds": 486,
    "teeYardages": {
      "gold": 486,
      "blue": 474,
      "white": 428,
      "red": 389
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 24,
    "windLabel": "7 mph Helping Breeze",
    "windVecX": 0.41,
    "windVecY": 0.91,
    "stimp": 10.5,
    "dropZone": {
      "x": -22.7,
      "y": 230.0
    },
    "subtitle": "486y \u00b7 Official Par 5 \u00b7 Reachable Dogleg Left \u00b7 Roseville Homes Outer Left & 4 Bunkers",
    "green": {
      "cx": 0,
      "cy": 486,
      "rx": 14.6,
      "ry": 15.1
    },
    "bunkers": [
      {
        "cx": 27.2,
        "cy": 462.6,
        "rx": 5.7,
        "ry": 7.8
      },
      {
        "cx": 17.1,
        "cy": 450.7,
        "rx": 8.0,
        "ry": 7.8
      },
      {
        "cx": -44.1,
        "cy": 283.4,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -51.9,
        "cy": 251.1,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -22.7,
        "cy": 230.0,
        "rx": 17.9,
        "ry": 60.0
      },
      {
        "cx": -15.2,
        "cy": 315.0,
        "rx": 15.5,
        "ry": 65.0
      },
      {
        "cx": 6.7,
        "cy": 410.0,
        "rx": 15.5,
        "ry": 70.0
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
      "fairwayMoundFt": 3.0
    },
    "landmarks": [
      {
        "id": "wc_h16_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -58.0,
        "y1": 100.0,
        "x2": -58.0,
        "y2": 420.0,
        "h": 1.5,
        "color": "#9a7b58"
      },
      {
        "id": "wc_h16_house_1",
        "type": "house",
        "label": "Roseville Home",
        "x": -70.0,
        "y": 135.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.4,
        "rotDeg": 2,
        "color": "#d6cfc2"
      },
      {
        "id": "wc_h16_house_2",
        "type": "house",
        "label": "Roseville Home",
        "x": -71.0,
        "y": 215.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.6,
        "rotDeg": -1,
        "color": "#cfc5b4"
      },
      {
        "id": "wc_h16_house_3",
        "type": "house",
        "label": "Roseville Home",
        "x": -70.0,
        "y": 298.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.3,
        "rotDeg": 1,
        "color": "#ddd5c7"
      },
      {
        "id": "wc_h16_house_4",
        "type": "house",
        "label": "Roseville Home",
        "x": -70.0,
        "y": 382.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.5,
        "rotDeg": -2,
        "color": "#d4cab8"
      }
    ],
    "trees": [
      {
        "x": -35.1,
        "y": 23.7,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 37.7,
        "y": 19.2,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -36.9,
        "y": 50.4,
        "r": 2.9,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 42.2,
        "y": 46.5,
        "r": 3.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -32.4,
        "y": 73.3,
        "r": 3.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 42.0,
        "y": 71.0,
        "r": 3.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -43.3,
        "y": 88.1,
        "r": 3.6,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 30.9,
        "y": 84.2,
        "r": 3.5,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -35.7,
        "y": 109.0,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 43.8,
        "y": 108.2,
        "r": 3.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -36.9,
        "y": 129.7,
        "r": 3.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 131.9,
        "r": 3.8,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -34.1,
        "y": 155.0,
        "r": 3.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 30.9,
        "y": 154.1,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 20.1,
        "y": 176.2,
        "r": 4.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 20.9,
        "y": 195.0,
        "r": 3.5,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 20.9,
        "y": 220.0,
        "r": 3.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 18.1,
        "y": 246.1,
        "r": 4.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 20.3,
        "y": 260.8,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 14.6,
        "y": 283.0,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 22.9,
        "y": 307.9,
        "r": 3.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -48.6,
        "y": 333.8,
        "r": 3.7,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 20.4,
        "y": 330.5,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -53.0,
        "y": 358.3,
        "r": 3.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 28.0,
        "y": 354.2,
        "r": 3.6,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -27.9,
        "y": 400.1,
        "r": 3.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 44.2,
        "y": 394.5,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -36.8,
        "y": 424.2,
        "r": 4.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 43.7,
        "y": 417.4,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -26.0,
        "y": 442.9,
        "r": 4.1,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 437.7,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -27.6,
        "y": 459.9,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 41.7,
        "y": 466.4,
        "r": 3.4,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -36.3,
        "y": 490.0,
        "r": 3.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 36.8,
        "y": 490.1,
        "r": 3.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -40.6,
        "y": 511.8,
        "r": 3.7,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 42.4,
        "y": 512.7,
        "r": 4.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -52.4,
        "y": 31.3,
        "r": 3.5,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 50.0,
        "y": 40.2,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -50.1,
        "y": 59.0,
        "r": 3.6,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -54.5,
        "y": 76.0,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 55.3,
        "y": 78.5,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -24.3,
        "y": 503.0,
        "r": 4.4,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -18.5,
        "y": 518.1,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -5.6,
        "y": 517.8,
        "r": 3.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 6.3,
        "y": 515.5,
        "r": 3.5,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 18.4,
        "y": 513.3,
        "r": 4.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 27.1,
        "y": 502.9,
        "r": 3.6,
        "h": 10.3,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h17",
    "num": 17,
    "name": "Short Wedge Test",
    "par": 3,
    "yds": 133,
    "teeYardages": {
      "gold": 133,
      "blue": 119,
      "white": 103,
      "red": 82
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": -11,
    "windLabel": "6 mph Helping Breeze",
    "windVecX": -0.19,
    "windVecY": 0.98,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 73.0
    },
    "subtitle": "133y \u00b7 Dry Precision Wedge Par 3 \u00b7 Guarded by Deep Bunkers & Mature Oaks",
    "green": {
      "cx": 0,
      "cy": 133,
      "rx": 13.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 13.4,
        "cy": 115.8,
        "rx": 5.6,
        "ry": 5.5
      },
      {
        "cx": 2.6,
        "cy": 94.0,
        "rx": 6.1,
        "ry": 7.2
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 100.5,
        "rx": 15.5,
        "ry": 20.1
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
      "fairwayMoundFt": 1.4
    },
    "landmarks": [
      {
        "id": "wc_h17_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": 34.0,
        "y1": 40.0,
        "x2": 34.0,
        "y2": 158.0,
        "h": 1.4,
        "color": "#9a7b58"
      },
      {
        "id": "wc_h17_house_1",
        "type": "house",
        "label": "Roseville Home",
        "x": 46.0,
        "y": 68.0,
        "w": 12.0,
        "d": 9.5,
        "h": 5.3,
        "rotDeg": -2,
        "color": "#ddd5c7"
      },
      {
        "id": "wc_h17_house_2",
        "type": "house",
        "label": "Roseville Home",
        "x": 46.0,
        "y": 126.0,
        "w": 12.0,
        "d": 9.5,
        "h": 5.4,
        "rotDeg": 2,
        "color": "#d6cfc2"
      }
    ],
    "trees": [
      {
        "x": -31.8,
        "y": 21.5,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 36.2,
        "y": 18.4,
        "r": 3.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -34.3,
        "y": 45.6,
        "r": 2.9,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 31.6,
        "y": 36.8,
        "r": 3.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 51.5,
        "r": 4.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -34.6,
        "y": 68.6,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -34.2,
        "y": 90.6,
        "r": 4.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -42.8,
        "y": 104.4,
        "r": 3.8,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 41.1,
        "y": 109.9,
        "r": 3.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -42.1,
        "y": 121.1,
        "r": 3.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -36.0,
        "y": 130.1,
        "r": 3.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -42.9,
        "y": 146.1,
        "r": 3.5,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 40.1,
        "y": 154.4,
        "r": 3.6,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -50.0,
        "y": 36.3,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 53.5,
        "y": 34.0,
        "r": 3.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -54.9,
        "y": 54.2,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 44.6,
        "y": 53.7,
        "r": 3.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -50.1,
        "y": 62.1,
        "r": 3.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -53.0,
        "y": 82.5,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 47.1,
        "y": 87.3,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -52.0,
        "y": 97.2,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 43.1,
        "y": 99.7,
        "r": 3.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 56.0,
        "y": 115.3,
        "r": 3.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -44.2,
        "y": 135.1,
        "r": 3.6,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -51.4,
        "y": 148.5,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 49.6,
        "y": 143.3,
        "r": 3.9,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -31.2,
        "y": 154.9,
        "r": 4.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -17.0,
        "y": 162.4,
        "r": 4.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -5.0,
        "y": 161.3,
        "r": 3.5,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 7.3,
        "y": 167.5,
        "r": 4.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 17.0,
        "y": 158.3,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "wc_h18",
    "num": 18,
    "name": "Clubhouse Lake Finisher",
    "par": 4,
    "yds": 412,
    "teeYardages": {
      "gold": 412,
      "blue": 398,
      "white": 359,
      "red": 324
    },
    "altitudeFt": 125,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 121,
    "windLabel": "8 mph L\u2192R Quartering",
    "windVecX": 0.86,
    "windVecY": -0.52,
    "stimp": 10.5,
    "dropZone": {
      "x": -8.3,
      "y": 210.0
    },
    "subtitle": "412y \u00b7 Signature Finisher \u00b7 Homes Left \u00b7 Large Lake Right \u00b7 Approach to Woodcreek Clubhouse",
    "green": {
      "cx": 0,
      "cy": 412,
      "rx": 13.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -22.2,
        "cy": 419.9,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 7.4,
        "cy": 383.4,
        "rx": 5.4,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -8.3,
        "cy": 210.0,
        "rx": 16.6,
        "ry": 80.0
      },
      {
        "cx": -9.5,
        "cy": 330.0,
        "rx": 15.9,
        "ry": 80.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 15.6,
      "xMax": 49.0,
      "yMin": 296.5,
      "yMax": 426.0
    },
    "waterZones": [
      {
        "xMin": 15.6,
        "xMax": 49.0,
        "yMin": 296.5,
        "yMax": 426.0
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [
      {
        "id": "wc_h18_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -48.0,
        "y1": 85.0,
        "x2": -48.0,
        "y2": 345.0,
        "h": 1.5,
        "color": "#9a7b58"
      },
      {
        "id": "wc_h18_house_1",
        "type": "house",
        "label": "Roseville Home",
        "x": -60.0,
        "y": 112.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.4,
        "rotDeg": 2,
        "color": "#d6cfc2"
      },
      {
        "id": "wc_h18_house_2",
        "type": "house",
        "label": "Roseville Home",
        "x": -61.0,
        "y": 182.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.5,
        "rotDeg": -1,
        "color": "#cfc5b4"
      },
      {
        "id": "wc_h18_house_3",
        "type": "house",
        "label": "Roseville Home",
        "x": -60.0,
        "y": 252.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.3,
        "rotDeg": 2,
        "color": "#ddd5c7"
      },
      {
        "id": "wc_h18_house_4",
        "type": "house",
        "label": "Roseville Home",
        "x": -60.0,
        "y": 318.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.4,
        "rotDeg": -2,
        "color": "#dfd8ca"
      },
      {
        "id": "wc_h18_clubhouse",
        "type": "clubhouse",
        "label": "Woodcreek Clubhouse",
        "x": -40.0,
        "y": 438.0,
        "w": 26.0,
        "d": 16.0,
        "h": 8.5,
        "rotDeg": 12,
        "color": "#e2d9c8"
      }
    ],
    "trees": [
      {
        "x": -42.6,
        "y": 19.3,
        "r": 3.8,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 34.7,
        "y": 29.5,
        "r": 3.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 40.7,
        "r": 3.0,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 51.1,
        "r": 4.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -38.1,
        "y": 65.7,
        "r": 3.5,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 35.1,
        "y": 72.2,
        "r": 3.4,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -41.0,
        "y": 86.8,
        "r": 3.7,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 37.4,
        "y": 89.0,
        "r": 3.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -32.9,
        "y": 116.1,
        "r": 3.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 35.0,
        "y": 107.5,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 28.7,
        "y": 137.0,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 29.5,
        "y": 157.2,
        "r": 3.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -39.5,
        "y": 174.9,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 183.4,
        "r": 3.7,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 204.5,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 21.8,
        "y": 200.5,
        "r": 3.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -41.9,
        "y": 218.1,
        "r": 4.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 28.5,
        "y": 217.4,
        "r": 4.1,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 24.6,
        "y": 238.5,
        "r": 4.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -39.0,
        "y": 260.3,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 23.0,
        "y": 266.4,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -38.6,
        "y": 293.6,
        "r": 3.5,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 28.1,
        "y": 288.4,
        "r": 3.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -50.2,
        "y": 357.8,
        "r": 4.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -51.6,
        "y": 374.5,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -41.8,
        "y": 400.8,
        "r": 3.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -55.4,
        "y": 34.8,
        "r": 3.6,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 47.5,
        "y": 33.6,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -45.5,
        "y": 57.9,
        "r": 3.5,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 51.5,
        "y": 60.5,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -47.8,
        "y": 74.3,
        "r": 3.6,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 47.8,
        "y": 84.9,
        "r": 3.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 46.1,
        "y": 102.0,
        "r": 3.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 44.6,
        "y": 128.3,
        "r": 3.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -55.0,
        "y": 144.4,
        "r": 3.7,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 36.1,
        "y": 145.5,
        "r": 3.7,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -53.9,
        "y": 168.3,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 40.0,
        "y": 171.3,
        "r": 3.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 34.6,
        "y": 191.5,
        "r": 3.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -60.8,
        "y": 213.2,
        "r": 3.0,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 41.2,
        "y": 214.7,
        "r": 2.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -54.8,
        "y": 238.7,
        "r": 3.7,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 42.3,
        "y": 236.9,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -19.7,
        "y": 446.0,
        "r": 3.5,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -5.0,
        "y": 440.6,
        "r": 3.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 7.6,
        "y": 447.9,
        "r": 4.3,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 16.1,
        "y": 435.8,
        "r": 3.5,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 30.0,
        "y": 430.7,
        "r": 3.3,
        "h": 13.1,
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
    root.ShotLabCourses.woodcreek_golf_club = courseData;
  }
})(typeof window !== 'undefined' ? window : globalThis);

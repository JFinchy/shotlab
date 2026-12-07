/**
 * Windsor Golf Club (Windsor, CA) — All 18 Real Holes for ShotLab Links Track A.
 * Aerial-verified against USGS orthophotos + OpenStreetMap Overpass geometry (EPSG:26910),
 * dense real OSM Valley Oak walls (1,139 mapped nodes), riparian nativeZones & Sonoma landmarks,
 * calibrated to the official 4-tee Windsor Golf Club Scorecard
 * (Black 6,599y · Blue 6,125y · White 5,595y · Red 5,026y · Par 72 · Elev 105 ft).
 *
 * UMD module: exposes `window.ShotLabCourses.windsor_golf_club` and `module.exports`.
 */
(function (root) {
  'use strict';

  const COURSE_META = {
  "id": "windsor_golf_club",
  "name": "Windsor Golf Club",
  "location": "Windsor, CA",
  "designer": "Fred Bliss (1989)",
  "altitudeFt": 105,
  "theme": "sonoma_oak",
  "par": 72,
  "frontPar": 36,
  "backPar": 36,
  "yds": 6599,
  "frontYds": 3359,
  "backYds": 3240,
  "tees": {
    "black": 6599,
    "blue": 6125,
    "white": 5595,
    "red": 5026
  },
  "teeMeta": {
    "black": {
      "id": "black",
      "label": "Black (Pro)",
      "shortLabel": "Black",
      "color": "#1e293b",
      "rating": 72.8,
      "slope": 139,
      "totalYds": 6599,
      "frontYds": 3359,
      "backYds": 3240
    },
    "blue": {
      "id": "blue",
      "label": "Blue (Champ)",
      "shortLabel": "Blue",
      "color": "#3b82f6",
      "rating": 70.6,
      "slope": 131,
      "totalYds": 6125,
      "frontYds": 3128,
      "backYds": 2997
    },
    "white": {
      "id": "white",
      "label": "White (Men's)",
      "shortLabel": "White",
      "color": "#f8fafc",
      "rating": 68.0,
      "slope": 125,
      "totalYds": 5595,
      "frontYds": 2870,
      "backYds": 2725
    },
    "red": {
      "id": "red",
      "label": "Red (Forward)",
      "shortLabel": "Red",
      "color": "#ef4444",
      "rating": 65.8,
      "slope": 111,
      "totalYds": 5026,
      "frontYds": 2574,
      "backYds": 2452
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
    "id": "windsor_h1",
    "num": 1,
    "name": "Creekside Opener",
    "par": 4,
    "yds": 386,
    "teeYardages": {
      "black": 386,
      "blue": 362,
      "white": 329,
      "red": 300
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 160,
    "windLabel": "6 mph Headwind",
    "windVecX": 0.34,
    "windVecY": -0.94,
    "stimp": 10.5,
    "dropZone": {
      "x": -15.3,
      "y": 210.0
    },
    "subtitle": "386y \u00b7 Dense Oak & Creek Wall Left \u00b7 Aim Right Toward Twin Silos \u00b7 Tiered Green",
    "green": {
      "cx": 0,
      "cy": 386,
      "rx": 15.9,
      "ry": 17.5
    },
    "bunkers": [
      {
        "cx": 14.2,
        "cy": 366.7,
        "rx": 6.3,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": -15.3,
        "cy": 210.0,
        "rx": 18.0,
        "ry": 71.0
      },
      {
        "cx": -2.9,
        "cy": 310.0,
        "rx": 18.3,
        "ry": 71.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -64.0,
        "xMax": -34.5,
        "yMin": 48.0,
        "yMax": 358.0,
        "kind": "riparian_creek",
        "label": "Oak & Creek Ravine"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 5.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [
      {
        "id": "h1_silo_e",
        "type": "silo",
        "label": "Farm Silos",
        "x": 92.0,
        "y": 455.0,
        "r": 3.4,
        "h": 17.0,
        "color": "#cbd5e1"
      },
      {
        "id": "h1_silo_w",
        "type": "silo",
        "label": "Farm Silo W",
        "x": 84.0,
        "y": 457.0,
        "r": 3.4,
        "h": 16.0,
        "color": "#cbd5e1"
      }
    ],
    "trees": [
      {
        "x": -26.5,
        "y": 20.0,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 25.5,
        "y": 39.0,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -68.5,
        "y": 49.7,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 22.8,
        "y": 62.1,
        "r": 3.7,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -29.7,
        "y": 117.1,
        "r": 3.6,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 24.2,
        "y": 140.0,
        "r": 3.9,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -39.9,
        "y": 158.2,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 27.0,
        "y": 206.5,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -36.0,
        "y": 249.7,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 19.9,
        "y": 237.1,
        "r": 4.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -35.2,
        "y": 298.2,
        "r": 3.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 70.2,
        "y": 266.3,
        "r": 3.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -36.7,
        "y": 374.9,
        "r": 3.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 41.9,
        "y": 351.2,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -29.4,
        "y": 394.5,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 46.8,
        "y": 376.9,
        "r": 3.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -44.4,
        "y": 13.7,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 16.5,
        "y": 18.9,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -69.0,
        "y": 58.0,
        "r": 2.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 21.5,
        "y": 53.8,
        "r": 2.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -35.6,
        "y": 109.1,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 19.4,
        "y": 104.2,
        "r": 3.0,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -51.3,
        "y": 210.1,
        "r": 2.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 28.7,
        "y": 175.7,
        "r": 3.0,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -37.9,
        "y": 260.1,
        "r": 3.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 27.8,
        "y": 265.7,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -35.0,
        "y": 279.5,
        "r": 3.5,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 69.8,
        "y": 301.9,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 366.7,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 40.9,
        "y": 333.0,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -22.8,
        "y": 407.8,
        "r": 4.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 50.3,
        "y": 383.2,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 269.3,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 287.6,
        "r": 3.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -15.6,
        "y": 416.0,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -42.6,
        "y": 292.8,
        "r": 4.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -42.6,
        "y": 307.5,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -42.9,
        "y": 275.6,
        "r": 3.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -37.3,
        "y": 385.7,
        "r": 3.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -45.3,
        "y": 300.7,
        "r": 3.3,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -44.7,
        "y": 245.7,
        "r": 3.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -42.0,
        "y": 359.7,
        "r": 3.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -42.9,
        "y": 146.8,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -47.3,
        "y": 253.6,
        "r": 3.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -47.3,
        "y": 234.9,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -15.9,
        "y": 425.5,
        "r": 4.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 17.2,
        "y": 94.3,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -48.1,
        "y": 221.9,
        "r": 3.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -43.3,
        "y": 391.7,
        "r": 4.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 13.2,
        "y": 192.0,
        "r": 3.4,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 13.2,
        "y": 176.1,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -46.2,
        "y": 365.5,
        "r": 3.6,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -49.9,
        "y": 322.0,
        "r": 3.6,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -50.6,
        "y": 242.1,
        "r": 3.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 41.7,
        "y": 341.4,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 14.3,
        "y": 77.7,
        "r": 2.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 45.5,
        "y": 24.0,
        "r": 3.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -49.1,
        "y": 353.1,
        "r": 4.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -44.9,
        "y": 399.8,
        "r": 3.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 10.0,
        "y": 148.7,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -54.6,
        "y": 284.1,
        "r": 3.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -53.1,
        "y": 197.2,
        "r": 2.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -55.1,
        "y": 334.2,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -56.8,
        "y": 257.4,
        "r": 4.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -43.9,
        "y": 412.1,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -58.6,
        "y": 293.7,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -55.8,
        "y": 343.1,
        "r": 3.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -59.6,
        "y": 303.6,
        "r": 2.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -58.4,
        "y": 245.5,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -58.4,
        "y": 237.0,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h2",
    "num": 2,
    "name": "Valley Oak Corridor",
    "par": 4,
    "yds": 433,
    "teeYardages": {
      "black": 433,
      "blue": 404,
      "white": 376,
      "red": 325
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 179,
    "windLabel": "7 mph Headwind",
    "windVecX": 0.02,
    "windVecY": -1.0,
    "stimp": 10.5,
    "dropZone": {
      "x": -25.1,
      "y": 220.0
    },
    "subtitle": "433y \u00b7 Tight Driving Hole \u00b7 Heritage Valley Oak & Oak Grove Guarding Green",
    "green": {
      "cx": 0,
      "cy": 433,
      "rx": 12.0,
      "ry": 17.5
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": -25.1,
        "cy": 220.0,
        "rx": 16.0,
        "ry": 81.0
      },
      {
        "cx": -14.5,
        "cy": 345.0,
        "rx": 16.0,
        "ry": 86.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -72.0,
        "xMax": -42.5,
        "yMin": 50.0,
        "yMax": 395.0,
        "kind": "riparian_creek",
        "label": "Valley Oak Creek Ravine"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [
      {
        "id": "h2_bridge",
        "type": "bridge",
        "label": "Creek Bridge",
        "x": -44.0,
        "y": 56.0,
        "w": 4.0,
        "d": 10.5,
        "h": 1.4,
        "rotDeg": 78,
        "color": "#8b5e3c"
      }
    ],
    "trees": [
      {
        "x": 8.5,
        "y": 276.0,
        "r": 4.8,
        "h": 14.5,
        "species": "valley_oak",
        "hero": true
      },
      {
        "x": -29.1,
        "y": 8.6,
        "r": 3.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 24.4,
        "y": 28.4,
        "r": 3.6,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -27.5,
        "y": 106.1,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 35.3,
        "y": 69.6,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -40.8,
        "y": 152.3,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 15.2,
        "y": 147.9,
        "r": 3.7,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -45.7,
        "y": 186.3,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 6.1,
        "y": 232.2,
        "r": 3.7,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -52.4,
        "y": 256.4,
        "r": 3.5,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 9.3,
        "y": 290.8,
        "r": 3.0,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -53.2,
        "y": 302.0,
        "r": 3.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 11.4,
        "y": 343.5,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -41.0,
        "y": 377.1,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 32.1,
        "y": 402.8,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -30.0,
        "y": 445.4,
        "r": 3.8,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 22.2,
        "y": 451.9,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -30.6,
        "y": 21.8,
        "r": 3.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 21.4,
        "y": 6.8,
        "r": 2.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -25.7,
        "y": 98.5,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 40.3,
        "y": 86.4,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -45.3,
        "y": 166.6,
        "r": 2.9,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 15.6,
        "y": 162.1,
        "r": 3.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -50.3,
        "y": 196.8,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 7.4,
        "y": 181.9,
        "r": 3.9,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -53.2,
        "y": 267.8,
        "r": 3.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 14.6,
        "y": 237.7,
        "r": 3.7,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -46.8,
        "y": 343.4,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 6.3,
        "y": 302.5,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -34.3,
        "y": 413.8,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 405.8,
        "r": 3.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -24.3,
        "y": 456.5,
        "r": 3.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 27.5,
        "y": 418.5,
        "r": 4.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -51.8,
        "y": 203.5,
        "r": 4.3,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 29.6,
        "y": 443.7,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -53.4,
        "y": 219.8,
        "r": 3.5,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -55.5,
        "y": 242.0,
        "r": 2.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 11.5,
        "y": 225.5,
        "r": 4.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -45.7,
        "y": 357.1,
        "r": 3.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -56.6,
        "y": 249.6,
        "r": 3.4,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 12.3,
        "y": 196.8,
        "r": 4.0,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 16.6,
        "y": 174.8,
        "r": 3.5,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -54.0,
        "y": 323.6,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -52.9,
        "y": 235.6,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -56.7,
        "y": 292.2,
        "r": 4.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -35.9,
        "y": 17.4,
        "r": 4.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -29.4,
        "y": 0.7,
        "r": 2.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -32.1,
        "y": 31.7,
        "r": 3.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -56.0,
        "y": 226.2,
        "r": 4.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -54.7,
        "y": 274.6,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -62.4,
        "y": 287.4,
        "r": 3.6,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 27.3,
        "r": 4.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 18.7,
        "y": 183.4,
        "r": 3.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 22.8,
        "y": 149.1,
        "r": 3.8,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -52.7,
        "y": 283.6,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -61.5,
        "y": 305.7,
        "r": 4.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -44.0,
        "y": 69.9,
        "r": 3.9,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -27.1,
        "y": 15.8,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -50.5,
        "y": 366.0,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -39.3,
        "y": 145.5,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -45.4,
        "y": 327.8,
        "r": 2.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -40.3,
        "y": 159.9,
        "r": 3.3,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -48.3,
        "y": 308.7,
        "r": 3.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -43.0,
        "y": 335.9,
        "r": 3.6,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -37.4,
        "y": 137.8,
        "r": 2.9,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -61.1,
        "y": 314.2,
        "r": 4.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -40.0,
        "y": 350.3,
        "r": 4.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -64.6,
        "y": 274.5,
        "r": 3.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -46.9,
        "y": 87.1,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -49.9,
        "y": 116.4,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h3",
    "num": 3,
    "name": "Short Creek Gamble",
    "par": 4,
    "yds": 325,
    "teeYardages": {
      "black": 325,
      "blue": 294,
      "white": 258,
      "red": 231
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 5,
    "windDirDeg": 68,
    "windLabel": "5 mph L\u2192R Cross",
    "windVecX": 0.93,
    "windVecY": 0.37,
    "stimp": 10.5,
    "dropZone": {
      "x": 22.8,
      "y": 175.0
    },
    "subtitle": "325y \u00b7 Risk-Reward Short Par 4 \u00b7 Standalone Twin Silos Left \u00b7 Creek Gulch & Wide Green",
    "green": {
      "cx": 0,
      "cy": 325,
      "rx": 15.2,
      "ry": 11.7
    },
    "bunkers": [
      {
        "cx": -8.2,
        "cy": 335.5,
        "rx": 5.0,
        "ry": 4.0
      },
      {
        "cx": 12.8,
        "cy": 299.6,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": 34.4,
        "cy": 231.6,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": -0.9,
        "cy": 191.8,
        "rx": 8.3,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 22.8,
        "cy": 175.0,
        "rx": 17.0,
        "ry": 66.0
      },
      {
        "cx": -0.9,
        "cy": 265.0,
        "rx": 16.0,
        "ry": 66.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -46.0,
        "xMax": -21.0,
        "yMin": 224.0,
        "yMax": 292.0,
        "kind": "dense_grass",
        "label": "Short-Left Creek Gulch"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.0,
      "greenElevFt": 5.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [
      {
        "id": "h3_silo_s",
        "type": "silo",
        "label": "Farm Silo S",
        "x": -21.2,
        "y": 208.5,
        "r": 3.1,
        "h": 15.5,
        "color": "#cbd5e1"
      },
      {
        "id": "h3_silo_n",
        "type": "silo",
        "label": "Farm Silo N",
        "x": -25.2,
        "y": 221.2,
        "r": 3.1,
        "h": 16.5,
        "color": "#cbd5e1"
      },
      {
        "id": "h3_fence",
        "type": "fence",
        "label": "Farm Property Fence",
        "x1": -20.0,
        "y1": 145.0,
        "x2": -20.0,
        "y2": 222.0,
        "h": 1.1,
        "color": "#a17c56"
      },
      {
        "id": "h3_rear_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -34.0,
        "y1": 348.0,
        "x2": 34.0,
        "y2": 348.0,
        "h": 1.3,
        "color": "#9a7b58"
      },
      {
        "id": "h3_house_1",
        "type": "house",
        "label": "Sonoma Home",
        "x": -22.0,
        "y": 358.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.2,
        "rotDeg": 4,
        "color": "#d6cfc2"
      },
      {
        "id": "h3_house_2",
        "type": "house",
        "label": "Sonoma Home",
        "x": 2.0,
        "y": 360.0,
        "w": 12.0,
        "d": 9.5,
        "h": 5.4,
        "rotDeg": -2,
        "color": "#cfc5b4"
      },
      {
        "id": "h3_house_3",
        "type": "house",
        "label": "Sonoma Home",
        "x": 24.0,
        "y": 357.0,
        "w": 11.0,
        "d": 9.0,
        "h": 5.1,
        "rotDeg": -5,
        "color": "#ddd5c7"
      }
    ],
    "trees": [
      {
        "x": -30.0,
        "y": 21.2,
        "r": 3.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 26.0,
        "y": -3.0,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -26.9,
        "y": 39.9,
        "r": 3.0,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 22.2,
        "y": 49.1,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -27.6,
        "y": 89.4,
        "r": 3.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 59.2,
        "y": 122.9,
        "r": 2.8,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -68.4,
        "y": 153.3,
        "r": 3.5,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 69.9,
        "y": 133.5,
        "r": 3.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 186.3,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 67.1,
        "y": 209.3,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -72.5,
        "y": 269.6,
        "r": 3.8,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 34.7,
        "y": 268.9,
        "r": 4.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -29.8,
        "y": 320.3,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 28.4,
        "y": 296.4,
        "r": 3.5,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -9.7,
        "y": 347.9,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 19.3,
        "y": 341.6,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -71.7,
        "y": 25.2,
        "r": 3.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 20.3,
        "y": 16.4,
        "r": 3.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -40.5,
        "y": 58.0,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 15.6,
        "y": 39.5,
        "r": 2.9,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -16.7,
        "y": 91.2,
        "r": 3.7,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 61.0,
        "y": 94.7,
        "r": 4.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -69.6,
        "y": 166.1,
        "r": 4.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 175.2,
        "r": 2.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -49.9,
        "y": 222.7,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 226.7,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -72.7,
        "y": 255.0,
        "r": 4.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 53.3,
        "y": 249.8,
        "r": 4.3,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -57.5,
        "y": 314.2,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 34.4,
        "y": 314.6,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -28.4,
        "y": 337.0,
        "r": 2.9,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 31.4,
        "y": 328.2,
        "r": 3.9,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 343.8,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 38.5,
        "y": 333.8,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 9.0,
        "y": 342.3,
        "r": 3.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 19.3,
        "y": 6.1,
        "r": 3.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -38.8,
        "y": 343.4,
        "r": 3.5,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -42.7,
        "y": 46.3,
        "r": 4.1,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -44.8,
        "y": 67.8,
        "r": 2.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 52.9,
        "y": 260.1,
        "r": 3.6,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -49.2,
        "y": 329.0,
        "r": 3.3,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 53.7,
        "y": 336.4,
        "r": 2.8,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -54.4,
        "y": 72.5,
        "r": 3.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -58.7,
        "y": 324.8,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -58.7,
        "y": 337.2,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 62.3,
        "y": 44.2,
        "r": 4.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 69.4,
        "y": 77.8,
        "r": 3.6,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 67.7,
        "y": -1.2,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 72.5,
        "y": 191.2,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 70.1,
        "y": 50.4,
        "r": 4.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 70.3,
        "y": 17.0,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -69.1,
        "y": 335.6,
        "r": 3.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 164.9,
        "r": 3.1,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 157.9,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 150.1,
        "r": 3.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 142.3,
        "r": 4.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 71.8,
        "y": 41.2,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 127.3,
        "r": 2.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 118.7,
        "r": 3.8,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 111.5,
        "r": 3.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -70.1,
        "y": 55.4,
        "r": 3.7,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 62.6,
        "r": 3.7,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 102.8,
        "r": 3.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 94.8,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -70.1,
        "y": 68.8,
        "r": 3.6,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 87.8,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 72.4,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -72.2,
        "y": 15.9,
        "r": 4.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 72.9,
        "y": 8.6,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -72.8,
        "y": 325.3,
        "r": 3.3,
        "h": 11.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h4",
    "num": 4,
    "name": "Sonoma Sweep",
    "par": 5,
    "yds": 501,
    "teeYardages": {
      "black": 501,
      "blue": 479,
      "white": 439,
      "red": 404
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": -116,
    "windLabel": "7 mph R\u2192L Cross",
    "windVecX": -0.9,
    "windVecY": -0.44,
    "stimp": 10.5,
    "dropZone": {
      "x": -54.9,
      "y": 230.0
    },
    "subtitle": "501y \u00b7 Sweeping Dogleg \u00b7 Generous Fairway \u00b7 Split Mound Green",
    "green": {
      "cx": 0,
      "cy": 501,
      "rx": 12.7,
      "ry": 13.2
    },
    "bunkers": [
      {
        "cx": -9.3,
        "cy": 482.0,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": -25.6,
        "cy": 510.8,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": -65.7,
        "cy": 493.0,
        "rx": 8.5,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": -54.9,
        "cy": 230.0,
        "rx": 16.0,
        "ry": 71.0
      },
      {
        "cx": -52.0,
        "cy": 330.0,
        "rx": 16.0,
        "ry": 71.0
      },
      {
        "cx": -53.6,
        "cy": 430.0,
        "rx": 16.0,
        "ry": 71.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -96.0,
        "xMax": -72.5,
        "yMin": 70.0,
        "yMax": 420.0,
        "kind": "dense_grass",
        "label": "Sonoma Golden Meadow"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.4
    },
    "landmarks": [
      {
        "id": "h4_silo_s",
        "type": "silo",
        "label": "Farm Silo S",
        "x": -88.0,
        "y": 102.0,
        "r": 3.2,
        "h": 15.5,
        "color": "#cbd5e1"
      },
      {
        "id": "h4_silo_n",
        "type": "silo",
        "label": "Farm Silo N",
        "x": -89.0,
        "y": 114.0,
        "r": 3.2,
        "h": 16.5,
        "color": "#cbd5e1"
      },
      {
        "id": "h4_fence",
        "type": "fence",
        "label": "Split-Rail Fence",
        "x1": -76.0,
        "y1": 75.0,
        "x2": -76.0,
        "y2": 205.0,
        "h": 1.1,
        "color": "#a17c56"
      }
    ],
    "trees": [
      {
        "x": -18.6,
        "y": -8.7,
        "r": 3.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 21.1,
        "y": 25.5,
        "r": 3.4,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -2.9,
        "y": 123.5,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 18.6,
        "y": 104.1,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -12.4,
        "y": 180.4,
        "r": 3.9,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 3.1,
        "y": 135.6,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -22.0,
        "y": 266.6,
        "r": 3.2,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -24.6,
        "y": 282.1,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 6.5,
        "y": 292.2,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -32.8,
        "y": 405.6,
        "r": 3.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -12.7,
        "y": 460.7,
        "r": 3.8,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 28.4,
        "y": 475.8,
        "r": 3.9,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -21.4,
        "y": 523.4,
        "r": 4.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 25.5,
        "y": 496.9,
        "r": 3.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -55.0,
        "y": 0.4,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 23.7,
        "y": 11.9,
        "r": 4.2,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -64.3,
        "y": 110.4,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 26.0,
        "y": 102.5,
        "r": 3.6,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -5.7,
        "y": 142.9,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 28.5,
        "y": 145.3,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -19.4,
        "y": 244.6,
        "r": 3.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -30.2,
        "y": 303.8,
        "r": 4.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -20.4,
        "y": 341.1,
        "r": 4.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -21.8,
        "y": 455.5,
        "r": 3.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 44.5,
        "y": 472.2,
        "r": 3.5,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -9.0,
        "y": 522.8,
        "r": 3.5,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 1.8,
        "y": 523.3,
        "r": 4.4,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -26.0,
        "y": 330.5,
        "r": 3.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -21.9,
        "y": 293.6,
        "r": 3.6,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 3.4,
        "y": 534.4,
        "r": 3.7,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -28.3,
        "y": 429.6,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -27.6,
        "y": 451.9,
        "r": 3.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": -2.9,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -22.2,
        "y": 305.1,
        "r": 3.5,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 196.0,
        "r": 4.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -8.8,
        "y": 536.5,
        "r": 2.9,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -20.9,
        "y": 251.6,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -18.3,
        "y": 236.2,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -21.1,
        "y": 440.3,
        "r": 3.5,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 188.8,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -20.4,
        "y": 416.3,
        "r": 4.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -2.7,
        "y": 471.7,
        "r": 3.1,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 262.4,
        "r": 2.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -67.9,
        "y": 149.3,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 176.6,
        "r": 2.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 269.4,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 483.5,
        "r": 3.7,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 277.4,
        "r": 3.0,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -10.5,
        "y": 166.7,
        "r": 3.4,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -4.2,
        "y": 131.7,
        "r": 3.5,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 166.2,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 38.4,
        "y": 484.9,
        "r": 3.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -9.5,
        "y": 156.9,
        "r": 4.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -15.1,
        "y": 307.3,
        "r": 4.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 285.0,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -34.8,
        "y": 282.2,
        "r": 3.6,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 292.0,
        "r": 2.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 156.2,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -23.4,
        "y": 538.5,
        "r": 3.6,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 299.6,
        "r": 3.9,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 306.4,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 313.2,
        "r": 3.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 320.1,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 327.5,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 334.7,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 475.6,
        "r": 3.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 14.0,
        "y": 15.6,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 341.8,
        "r": 3.4,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 348.8,
        "r": 3.5,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 355.9,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h5",
    "num": 5,
    "name": "Signature Bunkers",
    "par": 3,
    "yds": 160,
    "teeYardages": {
      "black": 160,
      "blue": 144,
      "white": 134,
      "red": 96
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": -112,
    "windLabel": "6 mph R\u2192L Cross",
    "windVecX": -0.93,
    "windVecY": -0.37,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 128.2
    },
    "subtitle": "160y \u00b7 Signature Par 3 \u00b7 3 Large Greenside Bunkers \u00b7 Elevated Green",
    "green": {
      "cx": 0,
      "cy": 160,
      "rx": 13.7,
      "ry": 15.8
    },
    "bunkers": [
      {
        "cx": -15.5,
        "cy": 150.0,
        "rx": 6.5,
        "ry": 5.5
      },
      {
        "cx": 15.0,
        "cy": 151.5,
        "rx": 6.5,
        "ry": 5.5
      },
      {
        "cx": -12.0,
        "cy": 174.5,
        "rx": 6.0,
        "ry": 4.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 128.2,
        "rx": 16.7,
        "ry": 20.7
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 5.0,
      "greenElevFt": 10.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -56.6,
        "y": -2.4,
        "r": 3.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 19.0,
        "r": 4.1,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -45.2,
        "y": 67.1,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 25.5,
        "y": 45.7,
        "r": 3.7,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -43.9,
        "y": 96.0,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 27.4,
        "y": 111.9,
        "r": 4.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -43.7,
        "y": 142.8,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 28.5,
        "y": 139.1,
        "r": 4.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -35.1,
        "y": 178.5,
        "r": 2.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 30.3,
        "y": 170.5,
        "r": 4.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -58.5,
        "y": 10.6,
        "r": 3.8,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 39.3,
        "y": 29.9,
        "r": 2.8,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -51.8,
        "y": 62.3,
        "r": 3.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 24.1,
        "y": 64.6,
        "r": 3.0,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -45.8,
        "y": 77.1,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 26.9,
        "y": 84.2,
        "r": 3.8,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -54.3,
        "y": 134.1,
        "r": 4.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 32.5,
        "y": 153.3,
        "r": 3.5,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -24.5,
        "y": 193.1,
        "r": 3.7,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 19.8,
        "y": 192.4,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 33.6,
        "y": 43.0,
        "r": 3.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 34.3,
        "y": 68.2,
        "r": 4.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 36.5,
        "y": 95.8,
        "r": 2.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 23.3,
        "y": 54.7,
        "r": 4.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 22.3,
        "y": 74.3,
        "r": 3.8,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 41.8,
        "y": 13.0,
        "r": 3.2,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 19.7,
        "y": 102.4,
        "r": 3.4,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 19.2,
        "y": 85.7,
        "r": 2.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -42.1,
        "y": 167.3,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 188.0,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -47.2,
        "y": 87.8,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 47.8,
        "y": 164.7,
        "r": 4.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 49.4,
        "y": 144.3,
        "r": 3.4,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 33.1,
        "y": 197.1,
        "r": 3.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 49.9,
        "y": 126.9,
        "r": 3.6,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 51.3,
        "y": 110.0,
        "r": 4.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 51.4,
        "y": 53.2,
        "r": 4.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 45.8,
        "y": 184.4,
        "r": 4.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 52.2,
        "y": 28.7,
        "r": 3.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 52.4,
        "y": 38.0,
        "r": 3.3,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 52.8,
        "y": 10.3,
        "r": 3.1,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 53.0,
        "y": -3.1,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -56.2,
        "y": 51.0,
        "r": 3.9,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -56.4,
        "y": 79.2,
        "r": 3.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -59.2,
        "y": 63.5,
        "r": 3.8,
        "h": 11.5,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h6",
    "num": 6,
    "name": "Lakeside Bend",
    "par": 4,
    "yds": 426,
    "teeYardages": {
      "black": 426,
      "blue": 398,
      "white": 369,
      "red": 343
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 28,
    "windLabel": "8 mph Helping Breeze",
    "windVecX": 0.47,
    "windVecY": 0.88,
    "stimp": 10.5,
    "dropZone": {
      "x": 38.2,
      "y": 230.0
    },
    "subtitle": "426y \u00b7 Tree-Lined Parkland Bend \u00b7 Oak Corridors & Bunkers",
    "green": {
      "cx": 0,
      "cy": 426,
      "rx": 13.4,
      "ry": 15.3
    },
    "bunkers": [
      {
        "cx": 21.7,
        "cy": 428.6,
        "rx": 4.6,
        "ry": 4.2
      },
      {
        "cx": -9.1,
        "cy": 399.6,
        "rx": 8.5,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 38.2,
        "cy": 230.0,
        "rx": 17.0,
        "ry": 81.0
      },
      {
        "cx": 24.7,
        "cy": 345.0,
        "rx": 19.2,
        "ry": 76.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -42.0,
        "xMax": -14.0,
        "yMin": 110.0,
        "yMax": 375.0,
        "kind": "oak_brush",
        "label": "West Parkland Oak Brush"
      },
      {
        "xMin": 58.0,
        "xMax": 84.0,
        "yMin": 145.0,
        "yMax": 380.0,
        "kind": "oak_brush",
        "label": "East Oak Grove"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 5.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -25.4,
        "y": 30.9,
        "r": 3.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 34.5,
        "y": 15.3,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -22.9,
        "y": 57.3,
        "r": 2.8,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 41.0,
        "y": 85.0,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -1.9,
        "y": 164.0,
        "r": 3.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": 134.6,
        "r": 3.0,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -0.9,
        "y": 212.2,
        "r": 4.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 0.9,
        "y": 173.5,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 63.7,
        "y": 273.3,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -14.4,
        "y": 326.9,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 70.8,
        "y": 311.6,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -26.3,
        "y": 410.8,
        "r": 3.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 47.2,
        "y": 379.6,
        "r": 2.9,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -25.5,
        "y": 435.7,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 446.7,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -30.5,
        "y": 45.1,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 48.3,
        "y": 13.9,
        "r": 3.3,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -47.3,
        "y": 93.0,
        "r": 3.7,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 63.9,
        "y": 61.1,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -50.2,
        "y": 121.8,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 160.6,
        "r": 3.7,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -5.2,
        "y": 200.1,
        "r": 3.5,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 61.7,
        "y": 214.8,
        "r": 4.1,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 61.0,
        "y": 280.8,
        "r": 3.6,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -19.8,
        "y": 342.0,
        "r": 2.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 70.9,
        "y": 296.3,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -31.2,
        "y": 400.3,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 351.6,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -18.8,
        "y": 439.3,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 10.0,
        "y": 467.1,
        "r": 4.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -12.6,
        "y": 455.6,
        "r": 3.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 65.2,
        "y": 266.5,
        "r": 4.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 4.4,
        "y": 287.2,
        "r": 3.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 58.7,
        "y": 186.0,
        "r": 3.8,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 66.5,
        "y": 243.1,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 317.6,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 283.7,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 325.8,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 272.8,
        "r": 4.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 64.5,
        "y": 193.2,
        "r": 3.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 264.7,
        "r": 3.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 11.3,
        "y": 261.3,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 333.0,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 254.8,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 20.1,
        "y": 464.1,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 243.2,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 343.0,
        "r": 2.9,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 29.8,
        "y": 459.3,
        "r": 3.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 230.8,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -42.2,
        "y": 441.6,
        "r": 3.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -44.3,
        "y": 434.8,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 222.5,
        "r": 3.8,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 16.6,
        "y": 253.1,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 212.9,
        "r": 3.4,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 203.1,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 73.8,
        "y": 359.4,
        "r": 3.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 186.1,
        "r": 3.2,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -50.6,
        "y": 427.9,
        "r": 3.8,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 177.0,
        "r": 4.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 369.0,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 376.4,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 151.9,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 61.0,
        "y": 42.8,
        "r": 3.6,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -52.4,
        "y": 407.9,
        "r": 3.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -50.8,
        "y": 42.6,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -55.3,
        "y": 434.8,
        "r": 3.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 73.7,
        "y": 135.8,
        "r": 3.5,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -57.0,
        "y": 424.4,
        "r": 3.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -56.4,
        "y": 414.8,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 386.5,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h7",
    "num": 7,
    "name": "Long Oak Test",
    "par": 3,
    "yds": 214,
    "teeYardages": {
      "black": 214,
      "blue": 192,
      "white": 164,
      "red": 139
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -108,
    "windLabel": "8 mph R\u2192L Cross",
    "windVecX": -0.95,
    "windVecY": -0.31,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 186.5
    },
    "subtitle": "214y \u00b7 Long Par 3 Test \u00b7 Greenside Bunkers & Bailout Left",
    "green": {
      "cx": 0,
      "cy": 214,
      "rx": 14.2,
      "ry": 11.5
    },
    "bunkers": [
      {
        "cx": 14.7,
        "cy": 200.8,
        "rx": 7.2,
        "ry": 7.2
      },
      {
        "cx": -15.0,
        "cy": 197.4,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": -16.9,
        "cy": 178.3,
        "rx": 6.9,
        "ry": 7.9
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 186.5,
        "rx": 17.2,
        "ry": 17.9
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 9.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.8
    },
    "landmarks": [],
    "trees": [
      {
        "x": -74.0,
        "y": 42.5,
        "r": 4.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 37.9,
        "y": 28.5,
        "r": 2.9,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -23.6,
        "y": 84.4,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 72.5,
        "y": 81.7,
        "r": 3.0,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -29.7,
        "y": 118.5,
        "r": 3.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 41.9,
        "y": 114.4,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -33.1,
        "y": 166.0,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 61.1,
        "y": 188.0,
        "r": 4.0,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -21.0,
        "y": 230.9,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 32.1,
        "y": 218.8,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 12.2,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 71.4,
        "y": 10.9,
        "r": 2.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -23.2,
        "y": 47.8,
        "r": 4.4,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 72.9,
        "y": 65.2,
        "r": 3.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -70.5,
        "y": 109.5,
        "r": 4.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 47.6,
        "y": 145.8,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -37.6,
        "y": 183.3,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 63.7,
        "y": 174.7,
        "r": 3.1,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -6.5,
        "y": 238.5,
        "r": 3.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 32.5,
        "y": 206.4,
        "r": 2.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 12.0,
        "y": 248.9,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -29.8,
        "y": 235.8,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 214.1,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -15.1,
        "y": 257.9,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 51.6,
        "y": 125.5,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -66.5,
        "y": 206.3,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -67.3,
        "y": 182.5,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 67.6,
        "y": 121.6,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 67.6,
        "y": 111.5,
        "r": 3.6,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 67.9,
        "y": 129.4,
        "r": 4.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -67.4,
        "y": 227.6,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -69.4,
        "y": 213.6,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 70.4,
        "y": 148.5,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -70.7,
        "y": 120.3,
        "r": 3.7,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -64.3,
        "y": 244.3,
        "r": 4.0,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 72.0,
        "y": 25.0,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -72.2,
        "y": 102.3,
        "r": 3.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 159.1,
        "r": 4.1,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 73.1,
        "y": 98.2,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 73.3,
        "y": 179.4,
        "r": 3.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 73.5,
        "y": 106.6,
        "r": 3.5,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -73.7,
        "y": 194.5,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -73.8,
        "y": 148.6,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 73.9,
        "y": 114.4,
        "r": 4.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -73.9,
        "y": 51.7,
        "r": 3.3,
        "h": 11.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h8",
    "num": 8,
    "name": "Positional Oaks",
    "par": 4,
    "yds": 367,
    "teeYardages": {
      "black": 367,
      "blue": 336,
      "white": 320,
      "red": 298
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 57,
    "windLabel": "6 mph L\u2192R Helping",
    "windVecX": 0.84,
    "windVecY": 0.54,
    "stimp": 10.5,
    "dropZone": {
      "x": -52.2,
      "y": 210.0
    },
    "subtitle": "367y \u00b7 Positional Dogleg \u00b7 Oak-Lined Corridor & Creek Hazard",
    "green": {
      "cx": 0,
      "cy": 367,
      "rx": 12.8,
      "ry": 11.5
    },
    "bunkers": [
      {
        "cx": 1.3,
        "cy": 383.8,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": -11.5,
        "cy": 374.3,
        "rx": 5.5,
        "ry": 5.1
      }
    ],
    "fairways": [
      {
        "cx": -52.2,
        "cy": 210.0,
        "rx": 16.0,
        "ry": 71.0
      },
      {
        "cx": -51.9,
        "cy": 305.0,
        "rx": 16.0,
        "ry": 66.0
      }
    ],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -96.0,
      "xMax": -69.8,
      "yMin": 128.5,
      "yMax": 329.1
    },
    "waterZones": [
      {
        "xMin": -96.0,
        "xMax": -69.8,
        "yMin": 128.5,
        "yMax": 329.1
      },
      {
        "xMin": -34.3,
        "xMax": -18.8,
        "yMin": 210.6,
        "yMax": 371.7
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -40.2,
        "y": 3.1,
        "r": 2.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 63.1,
        "y": -3.9,
        "r": 4.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -44.2,
        "y": 42.9,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 17.2,
        "y": 52.9,
        "r": 3.4,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -49.9,
        "y": 100.3,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -1.0,
        "y": 195.2,
        "r": 4.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 3.0,
        "y": 184.2,
        "r": 3.7,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 13.1,
        "y": 206.8,
        "r": 3.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -73.6,
        "y": 333.5,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 66.9,
        "y": 347.2,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -11.4,
        "y": 388.3,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 9.0,
        "y": 396.2,
        "r": 3.6,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -53.7,
        "y": 15.9,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 62.3,
        "y": 41.6,
        "r": 3.1,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -36.8,
        "y": 69.1,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 14.1,
        "y": 67.0,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -57.4,
        "y": 117.2,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 9.9,
        "y": 197.8,
        "r": 2.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -73.8,
        "y": 341.3,
        "r": 4.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 73.6,
        "y": 359.9,
        "r": 4.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -7.2,
        "y": 402.4,
        "r": 2.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 16.0,
        "y": 404.3,
        "r": 3.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 20.0,
        "y": 84.1,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -26.6,
        "y": 396.6,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -34.2,
        "y": 389.6,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -12.7,
        "y": 407.4,
        "r": 3.6,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -54.6,
        "y": 45.7,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -20.7,
        "y": 405.9,
        "r": 3.2,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 34.8,
        "y": 394.9,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 124.1,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -73.6,
        "y": 116.9,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -45.5,
        "y": 382.7,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 109.3,
        "r": 2.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 46.9,
        "y": 384.6,
        "r": 2.9,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 99.6,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 393.6,
        "r": 3.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -68.8,
        "y": 353.1,
        "r": 4.2,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -60.9,
        "y": 33.9,
        "r": 3.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 89.9,
        "r": 4.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 348.3,
        "r": 3.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 80.8,
        "r": 4.1,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 70.5,
        "r": 3.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -72.2,
        "y": 57.2,
        "r": 2.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 359.2,
        "r": 3.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -71.8,
        "y": 44.3,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 54.7,
        "y": 393.7,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -66.6,
        "y": 18.1,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 50.5,
        "y": 58.3,
        "r": 3.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 366.4,
        "r": 2.9,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 53.5,
        "y": 49.4,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 28.6,
        "r": 3.7,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 374.8,
        "r": 2.9,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 20.9,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 54.6,
        "y": 69.0,
        "r": 2.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 14.0,
        "r": 3.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 5.7,
        "r": 3.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -73.9,
        "y": 383.1,
        "r": 3.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 71.7,
        "y": -8.6,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": -3.0,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 73.2,
        "y": 1.2,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 73.7,
        "y": 367.7,
        "r": 3.4,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 57.8,
        "y": 79.2,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 73.7,
        "y": 9.1,
        "r": 4.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 61.7,
        "y": 66.5,
        "r": 2.9,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 390.7,
        "r": 4.4,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 73.7,
        "y": 383.3,
        "r": 4.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 351.7,
        "r": 4.0,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 70.4,
        "y": 36.9,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -73.8,
        "y": 398.3,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 73.9,
        "y": 397.8,
        "r": 4.4,
        "h": 10.5,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h9",
    "num": 9,
    "name": "Clubhouse Creek",
    "par": 5,
    "yds": 547,
    "teeYardages": {
      "black": 547,
      "blue": 519,
      "white": 481,
      "red": 438
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -15,
    "windLabel": "8 mph Helping Breeze",
    "windVecX": -0.26,
    "windVecY": 0.97,
    "stimp": 10.5,
    "dropZone": {
      "x": 3.4,
      "y": 230.0
    },
    "subtitle": "547y \u00b7 Winding Creek & Big Greenside Bunker Back Toward Clubhouse",
    "green": {
      "cx": 0,
      "cy": 547,
      "rx": 12.0,
      "ry": 14.9
    },
    "bunkers": [
      {
        "cx": -16.9,
        "cy": 528.8,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": 26.5,
        "cy": 254.7,
        "rx": 7.5,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 3.4,
        "cy": 230.0,
        "rx": 19.7,
        "ry": 71.0
      },
      {
        "cx": -3.2,
        "cy": 350.0,
        "rx": 16.4,
        "ry": 91.0
      },
      {
        "cx": -10.3,
        "cy": 470.0,
        "rx": 17.3,
        "ry": 71.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -40.6,
      "xMax": 23.4,
      "yMin": 36.0,
      "yMax": 157.4
    },
    "waterZones": [
      {
        "xMin": -40.6,
        "xMax": 23.4,
        "yMin": 36.0,
        "yMax": 157.4
      },
      {
        "xMin": 34.9,
        "xMax": 62.9,
        "yMin": 60.8,
        "yMax": 78.4
      }
    ],
    "nativeZones": [
      {
        "xMin": -60.0,
        "xMax": -30.0,
        "yMin": 175.0,
        "yMax": 495.0,
        "kind": "riparian_creek",
        "label": "Clubhouse Creek Ravine"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.2
    },
    "landmarks": [
      {
        "id": "h9_clubhouse",
        "type": "clubhouse",
        "label": "Windsor Clubhouse",
        "x": 42.0,
        "y": 556.0,
        "w": 26.0,
        "d": 16.0,
        "h": 8.5,
        "rotDeg": -14,
        "color": "#e2d9c8"
      }
    ],
    "trees": [
      {
        "x": -66.7,
        "y": -7.7,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 27.8,
        "y": 23.2,
        "r": 3.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -47.7,
        "y": 136.4,
        "r": 4.1,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 57.7,
        "y": 138.5,
        "r": 4.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -28.8,
        "y": 199.6,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 56.0,
        "y": 148.2,
        "r": 3.6,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -29.5,
        "y": 266.1,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 28.3,
        "y": 290.0,
        "r": 4.4,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -33.4,
        "y": 349.3,
        "r": 2.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 34.0,
        "y": 330.8,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -36.6,
        "y": 412.3,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 20.9,
        "y": 367.9,
        "r": 4.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -40.8,
        "y": 450.0,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 16.8,
        "y": 451.3,
        "r": 4.0,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -10.5,
        "y": 573.2,
        "r": 3.1,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 26.5,
        "y": 534.4,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -67.4,
        "y": 0.3,
        "r": 3.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 24.3,
        "y": 16.2,
        "r": 4.2,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -52.6,
        "y": 128.8,
        "r": 3.4,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 61.5,
        "y": 122.9,
        "r": 4.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -26.5,
        "y": 213.5,
        "r": 3.3,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 144.2,
        "r": 2.8,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -28.8,
        "y": 245.4,
        "r": 3.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 38.5,
        "y": 285.9,
        "r": 3.7,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -30.8,
        "y": 302.2,
        "r": 4.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 33.6,
        "y": 354.1,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -40.5,
        "y": 401.3,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 20.7,
        "y": 402.4,
        "r": 3.0,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -47.3,
        "y": 442.5,
        "r": 3.6,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 22.6,
        "y": 507.4,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -24.5,
        "y": 543.2,
        "r": 4.2,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 22.9,
        "y": 518.4,
        "r": 3.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 8.0,
        "y": 578.0,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -35.9,
        "y": 329.5,
        "r": 4.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 22.9,
        "y": 424.0,
        "r": 3.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 22.9,
        "y": 490.1,
        "r": 3.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -32.2,
        "y": 187.8,
        "r": 2.8,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 24.2,
        "y": 499.1,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 31.0,
        "y": 33.6,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 25.7,
        "y": 386.9,
        "r": 2.8,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -37.6,
        "y": 338.0,
        "r": 3.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 26.4,
        "y": 376.1,
        "r": 3.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -36.7,
        "y": 317.8,
        "r": 3.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 21.2,
        "y": 410.6,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -29.7,
        "y": 235.8,
        "r": 4.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -36.1,
        "y": 276.2,
        "r": 3.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 27.2,
        "y": 400.1,
        "r": 2.9,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -38.3,
        "y": 300.9,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -27.9,
        "y": 256.2,
        "r": 2.9,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 18.8,
        "y": 391.8,
        "r": 3.7,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 27.1,
        "y": 481.9,
        "r": 3.5,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 16.1,
        "y": 436.1,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 36.9,
        "y": 24.1,
        "r": 2.9,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 16.3,
        "y": 566.4,
        "r": 3.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -26.3,
        "y": 227.0,
        "r": 4.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 223.1,
        "r": 3.4,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -30.7,
        "y": 361.9,
        "r": 2.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 28.9,
        "y": 432.2,
        "r": 3.5,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -40.3,
        "y": 284.6,
        "r": 2.9,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 36.3,
        "y": 524.5,
        "r": 3.6,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -26.0,
        "y": 313.6,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -42.8,
        "y": 314.7,
        "r": 3.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 30.1,
        "y": 572.8,
        "r": 3.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 33.0,
        "y": 386.7,
        "r": 3.0,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -41.2,
        "y": 171.7,
        "r": 2.8,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -25.4,
        "y": 321.9,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 184.2,
        "r": 3.6,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 39.4,
        "y": 231.3,
        "r": 3.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 35.9,
        "y": 513.5,
        "r": 3.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 29.7,
        "y": 473.1,
        "r": 3.1,
        "h": 9.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h10",
    "num": 10,
    "name": "Dry Creek Reach",
    "par": 5,
    "yds": 539,
    "teeYardages": {
      "black": 539,
      "blue": 509,
      "white": 470,
      "red": 426
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": -178,
    "windLabel": "7 mph Headwind",
    "windVecX": -0.03,
    "windVecY": -1.0,
    "stimp": 10.5,
    "dropZone": {
      "x": 62.0,
      "y": 230.0
    },
    "subtitle": "539y \u00b7 Long Three-Shot Par 5 \u00b7 Sweeping Fairway & Creek Framing",
    "green": {
      "cx": 0,
      "cy": 539,
      "rx": 16.5,
      "ry": 12.4
    },
    "bunkers": [
      {
        "cx": 23.3,
        "cy": 538.8,
        "rx": 8.3,
        "ry": 8.0
      },
      {
        "cx": 13.8,
        "cy": 515.9,
        "rx": 6.2,
        "ry": 4.6
      },
      {
        "cx": 59.7,
        "cy": 437.6,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": 63.6,
        "cy": 282.7,
        "rx": 8.5,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 62.0,
        "cy": 230.0,
        "rx": 16.0,
        "ry": 41.0
      },
      {
        "cx": 62.0,
        "cy": 440.0,
        "rx": 16.0,
        "ry": 61.0
      },
      {
        "cx": 42.8,
        "cy": 500.0,
        "rx": 21.4,
        "ry": 41.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 79.6,
      "xMax": 96.0,
      "yMin": 132.3,
      "yMax": 454.0
    },
    "waterZones": [
      {
        "xMin": 79.6,
        "xMax": 96.0,
        "yMin": 132.3,
        "yMax": 454.0
      },
      {
        "xMin": 14.0,
        "xMax": 44.0,
        "yMin": 68.1,
        "yMax": 182.0
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.5
    },
    "landmarks": [
      {
        "id": "h10_clubhouse",
        "type": "clubhouse",
        "label": "Windsor Clubhouse",
        "x": -22.0,
        "y": 55.0,
        "w": 26.0,
        "d": 16.0,
        "h": 8.5,
        "rotDeg": 18,
        "color": "#e2d9c8"
      }
    ],
    "trees": [
      {
        "x": -19.9,
        "y": -2.4,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 26.5,
        "y": 13.7,
        "r": 3.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -11.8,
        "y": 125.3,
        "r": 3.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 66.1,
        "y": 134.4,
        "r": 3.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 72.4,
        "y": 187.3,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 36.8,
        "y": 253.5,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 52.3,
        "y": 340.6,
        "r": 3.2,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 35.1,
        "y": 412.5,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -17.8,
        "y": 478.0,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 36.1,
        "y": 442.6,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -37.1,
        "y": 537.3,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 515.4,
        "r": 3.9,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -17.4,
        "y": 12.1,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 29.8,
        "y": -4.8,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -25.2,
        "y": 106.3,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 64.5,
        "y": 126.8,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 71.7,
        "y": 174.4,
        "r": 3.3,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 40.6,
        "y": 240.6,
        "r": 3.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 59.4,
        "y": 324.3,
        "r": 3.8,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 374.6,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -17.2,
        "y": 448.7,
        "r": 2.9,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 508.1,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -2.5,
        "y": 582.4,
        "r": 3.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 30.4,
        "y": 555.3,
        "r": 3.7,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 71.6,
        "y": 166.4,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 4.6,
        "y": 161.1,
        "r": 3.9,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 34.7,
        "y": 35.6,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 31.6,
        "y": 19.4,
        "r": 3.6,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 69.5,
        "y": 154.3,
        "r": 4.4,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 522.3,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 67.0,
        "y": 144.7,
        "r": 3.5,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 13.1,
        "y": 208.2,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 39.4,
        "y": 551.5,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 62.9,
        "y": 532.5,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 37.2,
        "y": 24.0,
        "r": 3.6,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 70.2,
        "y": 528.5,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 159.5,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 25.6,
        "y": 464.9,
        "r": 4.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 65.6,
        "y": 117.1,
        "r": 4.2,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 148.6,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 62.5,
        "y": 104.3,
        "r": 3.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 11.1,
        "y": 478.4,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 57.8,
        "y": 543.4,
        "r": 2.9,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 22.5,
        "y": 3.8,
        "r": 2.9,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 40.3,
        "y": 0.2,
        "r": 2.8,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 72.5,
        "y": 140.1,
        "r": 3.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 60.9,
        "y": 94.2,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 47.5,
        "y": 36.8,
        "r": 3.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 61.4,
        "y": 86.8,
        "r": 3.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 534.7,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 132.2,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 72.1,
        "y": 124.7,
        "r": 4.0,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 500.4,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 69.4,
        "y": 106.6,
        "r": 3.1,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 67.9,
        "y": 96.8,
        "r": 3.5,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 55.0,
        "y": 371.5,
        "r": 4.0,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 115.0,
        "r": 3.9,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 49.4,
        "y": 19.3,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 63.4,
        "y": 72.1,
        "r": 3.0,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 542.7,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 68.9,
        "y": 88.9,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 62.9,
        "y": 63.3,
        "r": 4.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 269.1,
        "r": 3.7,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -47.0,
        "y": 517.3,
        "r": 3.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 58.1,
        "y": 40.7,
        "r": 3.3,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 61.4,
        "y": 52.1,
        "r": 4.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -52.1,
        "y": 535.5,
        "r": 2.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 63.4,
        "y": 300.0,
        "r": 2.8,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": -5.7,
        "r": 3.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 68.9,
        "y": 78.3,
        "r": 3.4,
        "h": 10.2,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h11",
    "num": 11,
    "name": "Sonoma Breeze",
    "par": 3,
    "yds": 185,
    "teeYardages": {
      "black": 185,
      "blue": 161,
      "white": 132,
      "red": 110
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 9,
    "windDirDeg": -41,
    "windLabel": "9 mph R\u2192L Helping",
    "windVecX": -0.66,
    "windVecY": 0.75,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 153.5
    },
    "subtitle": "185y \u00b7 Swirling Sonoma Breeze \u00b7 Three-Bunker Guarded Green",
    "green": {
      "cx": 0,
      "cy": 185,
      "rx": 12.0,
      "ry": 15.5
    },
    "bunkers": [
      {
        "cx": -14.5,
        "cy": 173.6,
        "rx": 4.5,
        "ry": 4.8
      },
      {
        "cx": 19.1,
        "cy": 180.3,
        "rx": 6.6,
        "ry": 7.6
      },
      {
        "cx": 7.1,
        "cy": 160.5,
        "rx": 6.1,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 153.5,
        "rx": 15.0,
        "ry": 20.5
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.0,
      "greenElevFt": 8.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.5
    },
    "landmarks": [],
    "trees": [
      {
        "x": -27.6,
        "y": 31.7,
        "r": 3.8,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 47.0,
        "y": 20.8,
        "r": 3.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -29.0,
        "y": 40.1,
        "r": 3.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 28.2,
        "y": 85.4,
        "r": 3.4,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -27.8,
        "y": 106.2,
        "r": 3.5,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 22.1,
        "y": 97.0,
        "r": 4.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -31.7,
        "y": 163.0,
        "r": 3.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 25.8,
        "y": 144.9,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -3.5,
        "y": 211.4,
        "r": 4.3,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 23.2,
        "y": 202.1,
        "r": 4.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -23.2,
        "y": 5.6,
        "r": 2.9,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 73.7,
        "y": 33.3,
        "r": 2.8,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 47.7,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 32.9,
        "y": 59.8,
        "r": 4.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -23.2,
        "y": 88.0,
        "r": 3.5,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 134.4,
        "r": 3.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -37.4,
        "y": 140.2,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 23.6,
        "y": 153.8,
        "r": 4.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -35.1,
        "y": 198.9,
        "r": 3.0,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 7.2,
        "y": 210.2,
        "r": 4.4,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 18.9,
        "y": 211.3,
        "r": 3.6,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 79.1,
        "r": 4.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -33.9,
        "y": 57.0,
        "r": 3.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -37.8,
        "y": 128.2,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 167.5,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -40.0,
        "y": 175.3,
        "r": 2.8,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -40.0,
        "y": 112.8,
        "r": 2.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 40.8,
        "y": 56.4,
        "r": 3.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 183.9,
        "r": 3.6,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -41.8,
        "y": 71.6,
        "r": 3.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -16.6,
        "y": 97.3,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -45.6,
        "y": 189.7,
        "r": 4.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 13.4,
        "y": 68.1,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -47.6,
        "y": 126.0,
        "r": 4.4,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 23.7,
        "y": 228.1,
        "r": 3.9,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -52.1,
        "y": 147.6,
        "r": 2.9,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 53.3,
        "y": 207.7,
        "r": 3.9,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -58.8,
        "y": 112.8,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 60.0,
        "y": 179.3,
        "r": 3.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 60.5,
        "y": 198.7,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 53.0,
        "y": 221.7,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 64.7,
        "y": 168.7,
        "r": 4.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 65.1,
        "y": 157.0,
        "r": 3.4,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 65.3,
        "y": 139.4,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -65.9,
        "y": -3.3,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h12",
    "num": 12,
    "name": "Wine Country Bend",
    "par": 4,
    "yds": 367,
    "teeYardages": {
      "black": 367,
      "blue": 340,
      "white": 311,
      "red": 281
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 159,
    "windLabel": "7 mph Headwind",
    "windVecX": 0.36,
    "windVecY": -0.93,
    "stimp": 10.5,
    "dropZone": {
      "x": 39.8,
      "y": 190.0
    },
    "subtitle": "367y \u00b7 Wine Country Dogleg with Creek Hazard & Mature Oaks",
    "green": {
      "cx": 0,
      "cy": 367,
      "rx": 13.3,
      "ry": 11.8
    },
    "bunkers": [
      {
        "cx": 11.3,
        "cy": 353.5,
        "rx": 4.5,
        "ry": 6.4
      },
      {
        "cx": -11.2,
        "cy": 350.1,
        "rx": 8.4,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 39.8,
        "cy": 190.0,
        "rx": 16.0,
        "ry": 71.0
      },
      {
        "cx": 21.4,
        "cy": 295.0,
        "rx": 21.5,
        "ry": 76.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -28.1,
      "xMax": -5.0,
      "yMin": 115.0,
      "yMax": 245.0
    },
    "waterZones": [
      {
        "xMin": -28.1,
        "xMax": -5.0,
        "yMin": 115.0,
        "yMax": 245.0
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.5
    },
    "landmarks": [
      {
        "id": "h12_bridge",
        "type": "bridge",
        "label": "Creek Bridge",
        "x": -12.0,
        "y": 185.0,
        "w": 4.2,
        "d": 11.5,
        "h": 1.4,
        "rotDeg": 82,
        "color": "#8b5e3c"
      }
    ],
    "trees": [
      {
        "x": -15.2,
        "y": 39.6,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 30.6,
        "y": 6.8,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -15.3,
        "y": 72.3,
        "r": 4.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 39.3,
        "y": 89.3,
        "r": 3.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -19.3,
        "y": 108.1,
        "r": 3.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 58.7,
        "y": 134.1,
        "r": 3.4,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 60.6,
        "y": 160.3,
        "r": 4.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -33.8,
        "y": 220.3,
        "r": 3.5,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": 60.8,
        "y": 202.7,
        "r": 3.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -11.7,
        "y": 277.0,
        "r": 3.7,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 60.7,
        "y": 286.1,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -17.6,
        "y": 309.8,
        "r": 3.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 40.6,
        "y": 355.3,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -29.1,
        "y": 377.6,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 27.1,
        "y": 379.5,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 25.4,
        "y": 20.7,
        "r": 4.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -15.7,
        "y": 55.6,
        "r": 3.4,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 42.3,
        "y": 67.0,
        "r": 4.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 59.4,
        "y": 120.8,
        "r": 4.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 71.2,
        "y": 190.6,
        "r": 4.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -41.6,
        "y": 229.9,
        "r": 2.8,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 67.7,
        "y": 241.7,
        "r": 3.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -19.7,
        "y": 265.0,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 62.9,
        "y": 298.5,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -38.3,
        "y": 345.0,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 64.7,
        "y": 309.9,
        "r": 3.0,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -21.2,
        "y": 404.9,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 33.6,
        "y": 384.3,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -29.0,
        "y": 72.9,
        "r": 4.2,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 43.4,
        "y": 76.3,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 37.8,
        "y": 7.1,
        "r": 4.4,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 64.4,
        "y": 255.9,
        "r": 2.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 68.1,
        "y": 263.0,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -36.0,
        "y": 332.9,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 47.7,
        "y": 2.2,
        "r": 4.3,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 282.5,
        "r": 4.1,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 289.4,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 273.0,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 259.5,
        "r": 3.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 73.8,
        "y": 297.7,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 251.1,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 234.6,
        "r": 3.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 304.6,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 70.7,
        "y": 315.5,
        "r": 3.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 66.1,
        "y": 145.4,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 72.9,
        "y": 217.8,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 227.5,
        "r": 3.6,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 70.5,
        "y": 178.2,
        "r": 3.4,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 209.9,
        "r": 4.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 201.9,
        "r": 3.3,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -41.5,
        "y": 315.3,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 321.6,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -56.8,
        "y": 359.4,
        "r": 4.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 73.2,
        "y": 165.5,
        "r": 3.8,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 73.1,
        "y": 157.0,
        "r": 3.1,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 73.1,
        "y": 149.2,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 329.8,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 73.1,
        "y": 139.1,
        "r": 3.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -58.1,
        "y": 381.7,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 70.2,
        "y": 106.7,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 72.5,
        "y": 118.9,
        "r": 4.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 131.0,
        "r": 2.9,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 336.8,
        "r": 4.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 71.3,
        "y": 94.1,
        "r": 3.5,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -56.6,
        "y": 333.7,
        "r": 4.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 72.2,
        "y": 83.4,
        "r": 2.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 345.5,
        "r": 2.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 100.6,
        "r": 3.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 68.5,
        "y": 38.3,
        "r": 3.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 71.5,
        "y": 69.5,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h13",
    "num": 13,
    "name": "Lake Carry",
    "par": 3,
    "yds": 192,
    "teeYardages": {
      "black": 192,
      "blue": 162,
      "white": 133,
      "red": 111
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 50,
    "windLabel": "8 mph L\u2192R Helping",
    "windVecX": 0.77,
    "windVecY": 0.64,
    "stimp": 10.5,
    "dropZone": {
      "x": 0.0,
      "y": 102.0
    },
    "subtitle": "192y \u00b7 Forced Carry Over Water Short & Right \u00b7 Hold the Green",
    "green": {
      "cx": 0,
      "cy": 192,
      "rx": 17.4,
      "ry": 15.4
    },
    "bunkers": [
      {
        "cx": 17.1,
        "cy": 200.3,
        "rx": 8.1,
        "ry": 7.3
      }
    ],
    "fairways": [],
    "waterType": "front_carry",
    "waterZone": {
      "xMin": -46.0,
      "xMax": 34.0,
      "yMin": 112.0,
      "yMax": 162.6
    },
    "waterZones": [
      {
        "xMin": -46.0,
        "xMax": 34.0,
        "yMin": 112.0,
        "yMax": 162.6
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 5.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -29.3,
        "y": 1.8,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 23.0,
        "y": 20.3,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -16.3,
        "y": 42.7,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 41.4,
        "y": 40.5,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -21.7,
        "y": 90.8,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 57.0,
        "y": 112.3,
        "r": 3.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 174.2,
        "r": 4.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 46.8,
        "y": 181.1,
        "r": 2.9,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -37.4,
        "y": 190.9,
        "r": 3.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 2.9,
        "y": 216.6,
        "r": 4.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -18.9,
        "y": -8.9,
        "r": 2.9,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 16.4,
        "y": 24.8,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -73.8,
        "y": 67.9,
        "r": 3.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 66.5,
        "y": 88.9,
        "r": 3.8,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -67.5,
        "y": 115.9,
        "r": 3.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 71.7,
        "y": 116.1,
        "r": 3.8,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 184.0,
        "r": 3.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 54.1,
        "y": 161.4,
        "r": 3.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 193.1,
        "r": 3.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 7.5,
        "y": 223.4,
        "r": 4.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -33.5,
        "y": -8.3,
        "r": 2.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 32.0,
        "y": 219.2,
        "r": 4.2,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 46.6,
        "y": 197.0,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 48.7,
        "y": 210.2,
        "r": 3.5,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 56.0,
        "y": 173.8,
        "r": 3.7,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 56.4,
        "y": 152.6,
        "r": 3.7,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -60.8,
        "y": 1.9,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -67.6,
        "y": 28.0,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -68.0,
        "y": 107.1,
        "r": 2.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -69.1,
        "y": 93.6,
        "r": 3.7,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 70.4,
        "y": 0.6,
        "r": 3.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 106.5,
        "r": 2.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 187.0,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 16.5,
        "r": 3.7,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -73.2,
        "y": 9.1,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 73.4,
        "y": 166.8,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -73.5,
        "y": 23.8,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 73.9,
        "y": 155.6,
        "r": 4.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 205.7,
        "r": 4.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 132.8,
        "r": 4.4,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 127.2,
        "r": 4.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 146.7,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 45.3,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 36.3,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -74.0,
        "y": 31.2,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      }
    ],
    "teeChute": {
      "cx": 0,
      "cy": 16,
      "rx": 18,
      "ry": 30
    }
  },
  {
    "id": "windsor_h14",
    "num": 14,
    "name": "Oak Corner Cut",
    "par": 4,
    "yds": 336,
    "teeYardages": {
      "black": 336,
      "blue": 317,
      "white": 295,
      "red": 275
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": -125,
    "windLabel": "6 mph R\u2192L Quartering",
    "windVecX": -0.82,
    "windVecY": -0.57,
    "stimp": 10.5,
    "dropZone": {
      "x": 9.8,
      "y": 165.0
    },
    "subtitle": "336y \u00b7 Short Dogleg \u00b7 Cut Corner Over Oaks or Hybrid Layup",
    "green": {
      "cx": 0,
      "cy": 336,
      "rx": 12.0,
      "ry": 16.7
    },
    "bunkers": [
      {
        "cx": 29.2,
        "cy": 245.7,
        "rx": 7.5,
        "ry": 8.0
      },
      {
        "cx": 11.7,
        "cy": 232.5,
        "rx": 4.6,
        "ry": 4.9
      },
      {
        "cx": 6.6,
        "cy": 215.2,
        "rx": 6.0,
        "ry": 5.9
      },
      {
        "cx": -17.0,
        "cy": 207.5,
        "rx": 8.5,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 9.8,
        "cy": 165.0,
        "rx": 19.1,
        "ry": 46.0
      },
      {
        "cx": 18.2,
        "cy": 250.0,
        "rx": 16.6,
        "ry": 81.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -2.2,
      "xMax": 58.2,
      "yMin": 36.0,
      "yMax": 117.4
    },
    "waterZones": [
      {
        "xMin": -2.2,
        "xMax": 58.2,
        "yMin": 36.0,
        "yMax": 117.4
      },
      {
        "xMin": -44.2,
        "xMax": -16.2,
        "yMin": 97.9,
        "yMax": 167.8
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -29.6,
        "y": 26.5,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 58.9,
        "y": -8.6,
        "r": 3.8,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -59.9,
        "y": 68.2,
        "r": 4.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 87.7,
        "r": 3.8,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -23.1,
        "y": 90.5,
        "r": 3.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 73.4,
        "y": 135.0,
        "r": 4.4,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 46.1,
        "y": 172.3,
        "r": 4.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -30.6,
        "y": 191.2,
        "r": 3.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 72.0,
        "y": 202.2,
        "r": 3.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -15.7,
        "y": 279.0,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 40.5,
        "y": 248.2,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -27.4,
        "y": 313.9,
        "r": 3.1,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 30.5,
        "y": 322.4,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -11.7,
        "y": 369.7,
        "r": 3.0,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 27.2,
        "y": 354.6,
        "r": 3.7,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -68.6,
        "y": 12.1,
        "r": 4.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 66.5,
        "y": -9.0,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -64.2,
        "y": 59.7,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 80.2,
        "r": 2.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -71.1,
        "y": 91.3,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 127.3,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 41.9,
        "y": 182.5,
        "r": 3.7,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 193.6,
        "r": 4.2,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -32.0,
        "y": 239.5,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 69.7,
        "y": 247.7,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -25.2,
        "y": 290.6,
        "r": 2.9,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 63.7,
        "y": 292.0,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 356.5,
        "r": 4.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 37.5,
        "y": 336.0,
        "r": 4.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -36.5,
        "y": 292.0,
        "r": 3.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 35.9,
        "y": 169.5,
        "r": 2.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 8.3,
        "y": 377.7,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -10.7,
        "y": 288.7,
        "r": 2.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -10.5,
        "y": 307.2,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -7.3,
        "y": 299.0,
        "r": 3.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -36.2,
        "y": 376.3,
        "r": 4.0,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 186.4,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 73.0,
        "y": 170.7,
        "r": 4.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 210.0,
        "r": 3.0,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 179.3,
        "r": 2.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 67.7,
        "y": 263.2,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 73.9,
        "y": 218.9,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 164.0,
        "r": 3.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -56.2,
        "y": 317.2,
        "r": 3.8,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 157.2,
        "r": 2.9,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 227.8,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 146.6,
        "r": 4.4,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": -50.0,
        "y": 368.7,
        "r": 3.5,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 235.8,
        "r": 4.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 253.5,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 65.6,
        "y": 316.8,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 116.7,
        "r": 3.2,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 107.1,
        "r": 3.9,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 268.0,
        "r": 3.5,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 99.1,
        "r": 3.1,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -60.8,
        "y": 359.5,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 282.5,
        "r": 4.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 63.9,
        "y": 354.0,
        "r": 2.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 72.4,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 65.3,
        "r": 3.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 73.1,
        "y": 54.5,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 293.9,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 67.8,
        "y": 342.6,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -66.6,
        "y": 318.1,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 72.8,
        "y": 41.9,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 69.7,
        "y": 9.2,
        "r": 3.4,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 70.5,
        "y": 326.1,
        "r": 3.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 301.1,
        "r": 3.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -59.0,
        "y": 259.9,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 69.1,
        "y": -2.1,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h15",
    "num": 15,
    "name": "Sidehill Oaks",
    "par": 4,
    "yds": 358,
    "teeYardages": {
      "black": 358,
      "blue": 335,
      "white": 306,
      "red": 274
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 153,
    "windLabel": "7 mph Headwind",
    "windVecX": 0.45,
    "windVecY": -0.89,
    "stimp": 10.5,
    "dropZone": {
      "x": 50.6,
      "y": 200.0
    },
    "subtitle": "358y \u00b7 Gently Rolling Sidehill Approach into Oak-Framed Green",
    "green": {
      "cx": 0,
      "cy": 358,
      "rx": 12.0,
      "ry": 14.1
    },
    "bunkers": [
      {
        "cx": 19.0,
        "cy": 349.7,
        "rx": 4.7,
        "ry": 7.1
      }
    ],
    "fairways": [
      {
        "cx": 50.6,
        "cy": 200.0,
        "rx": 17.0,
        "ry": 71.0
      },
      {
        "cx": 40.3,
        "cy": 295.0,
        "rx": 17.4,
        "ry": 66.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 9.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.2
    },
    "landmarks": [],
    "trees": [
      {
        "x": -21.2,
        "y": 30.5,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 3.6,
        "r": 3.7,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -26.9,
        "y": 53.4,
        "r": 3.2,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 54.6,
        "r": 2.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -33.4,
        "y": 106.6,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 57.6,
        "y": 97.1,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 189.5,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -7.6,
        "y": 225.7,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 197.5,
        "r": 4.0,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -12.2,
        "y": 264.6,
        "r": 4.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 287.3,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -22.7,
        "y": 326.0,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 64.8,
        "y": 300.5,
        "r": 3.0,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -22.7,
        "y": 374.9,
        "r": 3.3,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 352.8,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -18.4,
        "y": 16.7,
        "r": 3.4,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 53.7,
        "y": 11.7,
        "r": 4.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -28.8,
        "y": 67.3,
        "r": 4.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 54.4,
        "y": 66.7,
        "r": 3.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 10.2,
        "y": 125.4,
        "r": 4.1,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 181.6,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 24.7,
        "y": 230.5,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 14.0,
        "y": 276.3,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -53.5,
        "y": 330.3,
        "r": 3.1,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 302.4,
        "r": 2.9,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -13.3,
        "y": 385.9,
        "r": 4.1,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 360.5,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 171.9,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 10.0,
        "y": 179.0,
        "r": 2.8,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 295.3,
        "r": 3.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 18.6,
        "y": 211.6,
        "r": 3.5,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 163.5,
        "r": 3.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 156.3,
        "r": 4.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 67.7,
        "y": 123.4,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 147.8,
        "r": 4.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 204.9,
        "r": 3.0,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 280.0,
        "r": 3.8,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 140.5,
        "r": 4.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 14.7,
        "y": 160.4,
        "r": 3.7,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 73.8,
        "y": 311.0,
        "r": 3.5,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 213.7,
        "r": 4.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 25.2,
        "y": 200.1,
        "r": 2.9,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 133.6,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 221.2,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 228.8,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 63.2,
        "y": 79.0,
        "r": 3.8,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 268.4,
        "r": 2.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 27.4,
        "y": 190.6,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 319.1,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 119.1,
        "r": 3.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 237.9,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 1.4,
        "y": 323.5,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 244.8,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 261.0,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 108.8,
        "r": 4.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 251.9,
        "r": 4.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 326.4,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 99.9,
        "r": 3.4,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 66.5,
        "y": 64.7,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 91.9,
        "r": 4.4,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 65.4,
        "y": 54.6,
        "r": 4.3,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 334.2,
        "r": 2.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 85.0,
        "r": 4.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 78.1,
        "r": 4.3,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 341.5,
        "r": 3.7,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 70.1,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 73.7,
        "y": 62.2,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 60.6,
        "y": 2.3,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 70.9,
        "y": 44.7,
        "r": 3.5,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 73.3,
        "y": 54.6,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h16",
    "num": 16,
    "name": "Shallow Slope",
    "par": 4,
    "yds": 355,
    "teeYardages": {
      "black": 355,
      "blue": 328,
      "white": 301,
      "red": 278
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 6,
    "windDirDeg": 41,
    "windLabel": "6 mph L\u2192R Helping",
    "windVecX": 0.66,
    "windVecY": 0.75,
    "stimp": 10.5,
    "dropZone": {
      "x": 53.5,
      "y": 180.0
    },
    "subtitle": "355y \u00b7 Strategic Dogleg \u00b7 Shallow Sloping Green Guarded Right",
    "green": {
      "cx": 0,
      "cy": 355,
      "rx": 13.8,
      "ry": 14.0
    },
    "bunkers": [
      {
        "cx": -1.8,
        "cy": 369.1,
        "rx": 4.5,
        "ry": 4.0
      },
      {
        "cx": 17.9,
        "cy": 341.9,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": 68.8,
        "cy": 284.2,
        "rx": 8.5,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 53.5,
        "cy": 180.0,
        "rx": 16.0,
        "ry": 61.0
      },
      {
        "cx": 58.0,
        "cy": 260.0,
        "rx": 16.0,
        "ry": 61.0
      },
      {
        "cx": 26.1,
        "cy": 307.0,
        "rx": 18.0,
        "ry": 42.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 75.6,
      "xMax": 96.0,
      "yMin": 308.4,
      "yMax": 325.5
    },
    "waterZones": [
      {
        "xMin": 75.6,
        "xMax": 96.0,
        "yMin": 308.4,
        "yMax": 325.5
      },
      {
        "xMin": 75.6,
        "xMax": 96.0,
        "yMin": 125.6,
        "yMax": 258.9
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "landmarks": [],
    "trees": [
      {
        "x": -14.4,
        "y": 14.8,
        "r": 4.0,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 29.0,
        "y": 23.5,
        "r": 2.8,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -27.2,
        "y": 47.1,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 14.8,
        "y": 84.2,
        "r": 2.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -53.0,
        "y": 101.2,
        "r": 3.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 6.3,
        "y": 119.4,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -3.5,
        "y": 191.9,
        "r": 4.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -11.9,
        "y": 198.1,
        "r": 3.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 13.0,
        "y": 240.6,
        "r": 3.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -5.0,
        "y": 294.9,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 28.6,
        "y": 257.9,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -28.9,
        "y": 328.5,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 1.6,
        "y": 304.0,
        "r": 2.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -12.6,
        "y": 400.4,
        "r": 3.1,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": 45.7,
        "y": 354.5,
        "r": 2.8,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -36.8,
        "y": 37.0,
        "r": 3.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 20.1,
        "y": -3.3,
        "r": 3.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -40.5,
        "y": 45.2,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 72.7,
        "y": 86.2,
        "r": 3.0,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 11.7,
        "y": 131.8,
        "r": 4.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -14.6,
        "y": 160.7,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -10.8,
        "y": 238.5,
        "r": 3.4,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 9.2,
        "y": 226.8,
        "r": 4.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -8.7,
        "y": 282.8,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 8.2,
        "y": 277.2,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -38.9,
        "y": 329.0,
        "r": 3.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 52.8,
        "y": 334.3,
        "r": 2.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -49.8,
        "y": 374.8,
        "r": 3.4,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 30.4,
        "y": 382.2,
        "r": 3.8,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 48.8,
        "y": 347.5,
        "r": 3.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 38.1,
        "y": 3.4,
        "r": 3.6,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 70.1,
        "y": 319.4,
        "r": 2.9,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 17.1,
        "y": 252.1,
        "r": 2.9,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 120.8,
        "r": 3.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 18.2,
        "y": 12.6,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 329.9,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 110.1,
        "r": 3.8,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 53.0,
        "y": 362.9,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 8.6,
        "y": 254.0,
        "r": 4.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 101.7,
        "r": 3.4,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 45.6,
        "y": 376.3,
        "r": 2.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 93.7,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 338.2,
        "r": 2.9,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -10.7,
        "y": 181.3,
        "r": 3.2,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 44.1,
        "y": 382.9,
        "r": 3.5,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 1.3,
        "y": 238.0,
        "r": 3.5,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 60.8,
        "y": 359.6,
        "r": 4.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -47.1,
        "y": 30.1,
        "r": 3.5,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 15.9,
        "y": 97.2,
        "r": 4.1,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -15.5,
        "y": 169.4,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 79.3,
        "r": 3.7,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -37.4,
        "y": 313.7,
        "r": 4.1,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 59.5,
        "y": 367.9,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 67.1,
        "r": 2.8,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -30.5,
        "y": 298.6,
        "r": 4.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 349.1,
        "r": 3.3,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 57.6,
        "y": 375.3,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -10.8,
        "y": 267.7,
        "r": 4.0,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -46.3,
        "y": 61.7,
        "r": 4.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -40.9,
        "y": 398.9,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 53.2,
        "r": 4.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 70.4,
        "y": 37.2,
        "r": 3.9,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 52.9,
        "y": 384.7,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -21.5,
        "y": 178.2,
        "r": 3.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 74.0,
        "y": 356.0,
        "r": 4.1,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -53.7,
        "y": 42.5,
        "r": 4.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 49.7,
        "y": 393.0,
        "r": 3.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 65.1,
        "y": 371.9,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -9.4,
        "y": 246.1,
        "r": 3.3,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -22.9,
        "y": 193.8,
        "r": 3.0,
        "h": 13.2,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h17",
    "num": 17,
    "name": "Reachable Pines",
    "par": 5,
    "yds": 493,
    "teeYardages": {
      "black": 493,
      "blue": 461,
      "white": 432,
      "red": 379
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": -5,
    "windLabel": "7 mph Helping Breeze",
    "windVecX": -0.09,
    "windVecY": 1.0,
    "stimp": 10.5,
    "dropZone": {
      "x": 51.8,
      "y": 210.0
    },
    "subtitle": "493y \u00b7 Reachable Par 5 \u00b7 Tight Tee Chute & Lateral Water Right",
    "green": {
      "cx": 0,
      "cy": 493,
      "rx": 18.5,
      "ry": 17.5
    },
    "bunkers": [],
    "fairways": [
      {
        "cx": 51.8,
        "cy": 210.0,
        "rx": 16.0,
        "ry": 61.0
      },
      {
        "cx": 36.9,
        "cy": 295.0,
        "rx": 16.6,
        "ry": 66.0
      },
      {
        "cx": 18.2,
        "cy": 405.0,
        "rx": 16.9,
        "ry": 86.0
      }
    ],
    "waterType": "right_water",
    "waterZone": {
      "xMin": 69.4,
      "xMax": 96.0,
      "yMin": 131.6,
      "yMax": 360.4
    },
    "waterZones": [
      {
        "xMin": 69.4,
        "xMax": 96.0,
        "yMin": 131.6,
        "yMax": 360.4
      },
      {
        "xMin": 40.1,
        "xMax": 71.8,
        "yMin": 362.6,
        "yMax": 449.1
      }
    ],
    "nativeZones": [
      {
        "xMin": -48.0,
        "xMax": -16.0,
        "yMin": 120.0,
        "yMax": 445.0,
        "kind": "oak_brush",
        "label": "Pine & Oak Ravine"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.0
    },
    "landmarks": [
      {
        "id": "h17_bridge",
        "type": "bridge",
        "label": "Cartpath Creek Bridge",
        "x": -14.0,
        "y": 398.0,
        "w": 4.2,
        "d": 12.0,
        "h": 1.4,
        "rotDeg": 76,
        "color": "#8b5e3c"
      }
    ],
    "trees": [
      {
        "x": -57.3,
        "y": 0.8,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 41.0,
        "y": 49.2,
        "r": 2.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -10.3,
        "y": 125.4,
        "r": 3.3,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 43.3,
        "y": 77.2,
        "r": 3.8,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -41.0,
        "y": 156.9,
        "r": 3.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": 1.5,
        "y": 131.5,
        "r": 2.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -0.0,
        "y": 261.0,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 28.3,
        "y": 224.2,
        "r": 3.6,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -0.3,
        "y": 325.9,
        "r": 4.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 61.3,
        "y": 319.1,
        "r": 3.0,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -9.0,
        "y": 387.4,
        "r": 3.3,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -11.8,
        "y": 423.6,
        "r": 2.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 37.7,
        "y": 455.4,
        "r": 4.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -39.6,
        "y": 490.0,
        "r": 3.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 29.3,
        "y": 487.5,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -60.7,
        "y": 8.6,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 36.3,
        "r": 3.4,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -55.3,
        "y": 111.7,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 57.7,
        "y": 121.2,
        "r": 3.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 7.7,
        "y": 158.2,
        "r": 3.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -39.4,
        "y": 201.3,
        "r": 3.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 10.5,
        "y": 204.9,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -4.5,
        "y": 272.7,
        "r": 3.9,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 7.8,
        "y": 308.0,
        "r": 2.8,
        "h": 9.4,
        "species": "valley_oak"
      },
      {
        "x": -9.3,
        "y": 372.8,
        "r": 3.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -8.2,
        "y": 411.2,
        "r": 3.5,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 45.2,
        "y": 467.5,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -39.2,
        "y": 518.8,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 32.7,
        "y": 475.0,
        "r": 3.9,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 6.0,
        "y": 176.9,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 7.5,
        "y": 186.2,
        "r": 3.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 45.1,
        "y": 62.8,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 37.0,
        "y": 26.0,
        "r": 3.5,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 5.3,
        "y": 165.9,
        "r": 3.2,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 62.8,
        "y": 143.2,
        "r": 4.0,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 33.1,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 5.9,
        "y": 314.8,
        "r": 3.7,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 3.2,
        "y": 151.0,
        "r": 3.9,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -11.3,
        "y": 379.7,
        "r": 4.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -0.6,
        "y": 337.3,
        "r": 3.1,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -5.3,
        "y": 355.5,
        "r": 3.0,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -2.5,
        "y": 344.1,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -7.2,
        "y": 362.3,
        "r": 3.8,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 11.3,
        "y": 289.5,
        "r": 4.1,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 57.7,
        "y": 97.5,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 59.3,
        "y": 104.2,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 17.3,
        "y": 261.9,
        "r": 3.7,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -25.1,
        "y": 436.6,
        "r": 4.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 15.4,
        "y": 268.7,
        "r": 2.9,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -30.1,
        "y": 460.4,
        "r": 3.7,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 5.5,
        "y": 193.0,
        "r": 3.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 13.0,
        "y": 276.3,
        "r": 3.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -28.4,
        "y": 446.5,
        "r": 4.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 8.5,
        "y": 211.7,
        "r": 3.4,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 44.8,
        "y": 86.5,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 9.9,
        "y": 282.6,
        "r": 3.1,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 11.6,
        "y": 168.5,
        "r": 4.0,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 10.0,
        "y": 221.0,
        "r": 3.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 38.6,
        "y": 493.7,
        "r": 4.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 28.6,
        "y": 16.3,
        "r": 3.8,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 52.8,
        "y": 59.6,
        "r": 3.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 38.8,
        "y": 70.1,
        "r": 3.4,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 42.8,
        "y": 93.3,
        "r": 3.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 8.0,
        "y": 227.8,
        "r": 3.9,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 32.2,
        "y": 51.5,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 62.1,
        "y": 312.1,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 60.7,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 63.4,
        "y": 305.1,
        "r": 4.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 10.0,
        "y": 136.2,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 48.6,
        "y": 22.2,
        "r": 2.9,
        "h": 11.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "windsor_h18",
    "num": 18,
    "name": "Clubhouse Finisher",
    "par": 4,
    "yds": 415,
    "teeYardages": {
      "black": 415,
      "blue": 384,
      "white": 345,
      "red": 318
    },
    "altitudeFt": 105,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": -26,
    "windLabel": "8 mph Helping Breeze",
    "windVecX": -0.44,
    "windVecY": 0.9,
    "stimp": 10.5,
    "dropZone": {
      "x": 32.4,
      "y": 200.0
    },
    "subtitle": "415y \u00b7 Homes & Fence Left \u00b7 Valley Oaks & Bunkers Right \u00b7 Clubhouse Finisher",
    "green": {
      "cx": 0,
      "cy": 415,
      "rx": 12.0,
      "ry": 16.8
    },
    "bunkers": [
      {
        "cx": 20.4,
        "cy": 410.7,
        "rx": 8.5,
        "ry": 8.0
      },
      {
        "cx": -11.1,
        "cy": 393.2,
        "rx": 6.9,
        "ry": 7.0
      },
      {
        "cx": 15.6,
        "cy": 377.3,
        "rx": 7.5,
        "ry": 7.6
      },
      {
        "cx": -7.4,
        "cy": 256.5,
        "rx": 7.4,
        "ry": 8.0
      }
    ],
    "fairways": [
      {
        "cx": 32.4,
        "cy": 200.0,
        "rx": 19.4,
        "ry": 81.0
      },
      {
        "cx": 16.9,
        "cy": 325.0,
        "rx": 17.5,
        "ry": 86.0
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
        "id": "h18_fence",
        "type": "fence",
        "label": "Backyard Fence",
        "x1": -28.0,
        "y1": 78.0,
        "x2": -28.0,
        "y2": 348.0,
        "h": 1.5,
        "color": "#9a7b58"
      },
      {
        "id": "h18_house_1",
        "type": "house",
        "label": "Sonoma Home",
        "x": -38.0,
        "y": 96.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.4,
        "rotDeg": 2,
        "color": "#d6cfc2"
      },
      {
        "id": "h18_house_2",
        "type": "house",
        "label": "Sonoma Home",
        "x": -40.0,
        "y": 152.0,
        "w": 13.0,
        "d": 10.5,
        "h": 5.6,
        "rotDeg": -1,
        "color": "#cfc5b4"
      },
      {
        "id": "h18_house_3",
        "type": "house",
        "label": "Sonoma Home",
        "x": -39.0,
        "y": 210.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.3,
        "rotDeg": 3,
        "color": "#ddd5c7"
      },
      {
        "id": "h18_house_4",
        "type": "house",
        "label": "Sonoma Home",
        "x": -41.0,
        "y": 268.0,
        "w": 12.5,
        "d": 10.0,
        "h": 5.5,
        "rotDeg": -2,
        "color": "#d4cab8"
      },
      {
        "id": "h18_house_5",
        "type": "house",
        "label": "Sonoma Home",
        "x": -38.0,
        "y": 326.0,
        "w": 12.0,
        "d": 10.0,
        "h": 5.2,
        "rotDeg": 1,
        "color": "#dfd8ca"
      },
      {
        "id": "h18_clubhouse",
        "type": "clubhouse",
        "label": "Windsor Clubhouse & 19th Hole",
        "x": 34.0,
        "y": 434.0,
        "w": 26.0,
        "d": 16.0,
        "h": 8.5,
        "rotDeg": -12,
        "color": "#e2d9c8"
      }
    ],
    "trees": [
      {
        "x": -28.3,
        "y": 19.4,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 37.7,
        "y": 32.1,
        "r": 4.4,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 34.7,
        "y": 62.0,
        "r": 2.8,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 53.6,
        "y": 142.1,
        "r": 4.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -26.3,
        "y": 209.2,
        "r": 3.4,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 57.4,
        "y": 214.8,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -25.8,
        "y": 257.6,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 8.6,
        "y": 230.6,
        "r": 4.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -28.0,
        "y": 318.0,
        "r": 3.0,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 47.4,
        "y": 309.7,
        "r": 3.0,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -27.0,
        "y": 359.1,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 47.8,
        "y": 348.0,
        "r": 3.9,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -28.0,
        "y": 403.8,
        "r": 3.3,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 28.6,
        "y": 453.4,
        "r": 3.3,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 50.9,
        "y": 27.8,
        "r": 3.7,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 36.8,
        "y": 70.6,
        "r": 3.5,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 53.8,
        "y": 133.1,
        "r": 3.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -25.6,
        "y": 191.3,
        "r": 3.7,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 62.3,
        "y": 183.6,
        "r": 3.9,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -25.1,
        "y": 238.3,
        "r": 4.2,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 52.9,
        "y": 277.4,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 301.8,
        "r": 3.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 59.3,
        "y": 311.2,
        "r": 4.2,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 351.1,
        "r": 4.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 48.5,
        "y": 386.4,
        "r": 3.0,
        "h": 9.2,
        "species": "valley_oak"
      },
      {
        "x": -9.7,
        "y": 449.2,
        "r": 3.5,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 50.7,
        "y": 415.0,
        "r": 2.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -30.3,
        "y": 369.4,
        "r": 2.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -36.4,
        "y": 363.5,
        "r": 2.9,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -39.1,
        "y": 352.5,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -39.6,
        "y": 281.3,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -4.8,
        "y": 454.5,
        "r": 4.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -19.9,
        "y": 245.4,
        "r": 2.9,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -17.7,
        "y": 205.2,
        "r": 3.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -17.3,
        "y": 269.1,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 44.4,
        "y": 65.1,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 46.7,
        "y": 77.6,
        "r": 3.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -12.7,
        "y": 302.6,
        "r": 3.5,
        "h": 9.5,
        "species": "valley_oak"
      },
      {
        "x": -12.0,
        "y": 233.3,
        "r": 3.0,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -11.0,
        "y": 167.9,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -10.9,
        "y": 287.3,
        "r": 3.3,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 49.6,
        "y": 397.1,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 49.7,
        "y": 87.9,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 52.6,
        "y": 94.9,
        "r": 3.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 54.7,
        "y": 122.7,
        "r": 3.9,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 55.2,
        "y": 36.9,
        "r": 3.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -2.8,
        "y": 233.0,
        "r": 3.6,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 59.3,
        "y": 340.5,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 59.4,
        "y": 246.0,
        "r": 4.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 60.1,
        "y": 294.4,
        "r": 3.4,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 61.4,
        "y": 12.0,
        "r": 2.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 62.7,
        "y": 4.2,
        "r": 3.3,
        "h": 9.3,
        "species": "valley_oak"
      },
      {
        "x": 63.2,
        "y": -3.7,
        "r": 4.1,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 63.4,
        "y": 200.1,
        "r": 4.3,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 63.5,
        "y": 255.1,
        "r": 3.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 63.6,
        "y": 225.7,
        "r": 3.6,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 68.1,
        "y": -9.5,
        "r": 4.3,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 70.4,
        "y": 378.7,
        "r": 3.6,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 71.1,
        "y": 388.0,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 72.2,
        "y": 336.5,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 72.3,
        "y": 348.9,
        "r": 3.7,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 72.4,
        "y": 33.1,
        "r": 4.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 72.5,
        "y": 204.6,
        "r": 2.8,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 61.2,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 72.7,
        "y": 239.4,
        "r": 4.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 72.7,
        "y": 51.2,
        "r": 4.1,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 72.7,
        "y": 23.4,
        "r": 3.5,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 72.7,
        "y": 213.7,
        "r": 3.7,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 72.8,
        "y": 43.9,
        "r": 3.7,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 72.9,
        "y": 228.6,
        "r": 3.3,
        "h": 12.5,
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
    root.ShotLabCourses.windsor_golf_club = courseData;
  }
})(typeof window !== 'undefined' ? window : globalThis);

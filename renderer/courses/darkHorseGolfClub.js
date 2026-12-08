/**
 * DarkHorse Golf Club (Auburn, CA — Sierra Foothills) — All 18 Real Holes for ShotLab Links Track A.
 * Aerial-verified against USGS orthophotos + OpenStreetMap Overpass geometry (EPSG:26910,
 * strictly excluding Lake of the Pines & Lake Combie), Keith Foster bunkering, dramatic
 * Sierra elevation drops/climbs at 1,788 ft thin-air altitude, mixed Ponderosa Pine + Valley Oak
 * corridors, wooded canyon creek nativeZones, and DarkHorse Clubhouse (H1/H9/H10/H18),
 * calibrated to the official 5-tee DarkHorse Golf Club Scorecard
 * (Black 7,005y · Copper 6,631y · Blue 6,338y · White 5,871y · Jade 4,944y · Par 72 · Elev 1,788 ft).
 *
 * UMD module: exposes `window.ShotLabCourses.darkhorse_golf_club` and `module.exports`.
 */
(function (root) {
  'use strict';

  const COURSE_META = {
  "id": "darkhorse_golf_club",
  "name": "DarkHorse Golf Club",
  "location": "Auburn, CA (Sierra Foothills)",
  "designer": "Keith Foster (2002)",
  "altitudeFt": 1788,
  "theme": "sonoma_oak",
  "par": 72,
  "frontPar": 36,
  "backPar": 36,
  "yds": 7005,
  "frontYds": 3601,
  "backYds": 3404,
  "tees": {
    "black": 7005,
    "copper": 6631,
    "blue": 6338,
    "white": 5871,
    "jade": 4944
  },
  "teeMeta": {
    "black": {
      "id": "black",
      "label": "Black (Tips)",
      "shortLabel": "Black",
      "color": "#1e293b",
      "rating": 74.6,
      "slope": 139,
      "totalYds": 7005,
      "frontYds": 3601,
      "backYds": 3404
    },
    "copper": {
      "id": "copper",
      "label": "Copper (Tour)",
      "shortLabel": "Copper",
      "color": "#d97706",
      "rating": 72.9,
      "slope": 136,
      "totalYds": 6631,
      "frontYds": 3381,
      "backYds": 3250
    },
    "blue": {
      "id": "blue",
      "label": "Blue (Champ)",
      "shortLabel": "Blue",
      "color": "#3b82f6",
      "rating": 71.5,
      "slope": 131,
      "totalYds": 6338,
      "frontYds": 3220,
      "backYds": 3118
    },
    "white": {
      "id": "white",
      "label": "White (Club)",
      "shortLabel": "White",
      "color": "#f8fafc",
      "rating": 69.3,
      "slope": 125,
      "totalYds": 5871,
      "frontYds": 2910,
      "backYds": 2961
    },
    "jade": {
      "id": "jade",
      "label": "Jade (Forward)",
      "shortLabel": "Jade",
      "color": "#14b8a6",
      "rating": 68.8,
      "slope": 123,
      "totalYds": 4944,
      "frontYds": 2525,
      "backYds": 2419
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
    "id": "dh_h01",
    "num": 1,
    "name": "Foothill Plunge",
    "par": 4,
    "yds": 448,
    "teeYardages": {
      "black": 448,
      "copper": 428,
      "blue": 392,
      "white": 353,
      "jade": 313
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 74,
    "windLabel": "7 mph L\u2192R",
    "windVecX": 0.96,
    "windVecY": 0.28,
    "stimp": 11.0,
    "dropZone": {
      "x": -41.4,
      "y": 227.0
    },
    "subtitle": "448y \u00b7 Iconic Downhill Opener (-24 ft) \u00b7 Keith Foster Fairway Bunkers \u00b7 Sierra Oaks & Pines",
    "green": {
      "cx": 0,
      "cy": 448,
      "rx": 12.2,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -17.0,
        "cy": 431.9,
        "rx": 7.5,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -41.4,
        "cy": 227.0,
        "rx": 15.5,
        "ry": 79.0
      },
      {
        "cx": -17.2,
        "cy": 357.0,
        "rx": 15.5,
        "ry": 89.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 32.0,
        "xMax": 82.0,
        "yMin": 80.0,
        "yMax": 395.0,
        "kind": "native_grass"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 30.0,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.2
    },
    "landmarks": [
      {
        "id": "dh_h01_clubhouse",
        "type": "clubhouse",
        "x": 40.0,
        "y": -20.0,
        "w": 26.0,
        "d": 15.0,
        "h": 9.8,
        "rotDeg": -22,
        "label": "DarkHorse Clubhouse"
      },
      {
        "id": "dh_h01_fence_l",
        "type": "fence",
        "x1": -64.0,
        "y1": 70.0,
        "x2": -64.0,
        "y2": 395.0,
        "h": 1.6
      }
    ],
    "trees": [
      {
        "x": -39.2,
        "y": 22.0,
        "r": 3.5,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 35.7,
        "y": 27.6,
        "r": 3.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -39.5,
        "y": 41.9,
        "r": 2.9,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": 30.1,
        "y": 47.8,
        "r": 2.8,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": -33.0,
        "y": 65.2,
        "r": 3.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 41.3,
        "y": 58.6,
        "r": 3.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -32.7,
        "y": 87.8,
        "r": 2.6,
        "h": 13.7,
        "species": "pine"
      },
      {
        "x": 36.8,
        "y": 89.7,
        "r": 2.5,
        "h": 17.2,
        "species": "pine"
      },
      {
        "x": -34.4,
        "y": 109.9,
        "r": 3.0,
        "h": 16.0,
        "species": "pine"
      },
      {
        "x": 31.7,
        "y": 107.4,
        "r": 3.8,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -30.4,
        "y": 127.3,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 43.2,
        "y": 119.5,
        "r": 3.3,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": -75.3,
        "y": 149.8,
        "r": 3.6,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -8.7,
        "y": 146.1,
        "r": 3.7,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -73.0,
        "y": 167.7,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -3.2,
        "y": 163.4,
        "r": 2.4,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": -73.6,
        "y": 178.9,
        "r": 2.5,
        "h": 14.7,
        "species": "pine"
      },
      {
        "x": -7.6,
        "y": 182.5,
        "r": 4.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -74.1,
        "y": 207.7,
        "r": 4.0,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 1.2,
        "y": 198.2,
        "r": 3.3,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": -78.8,
        "y": 220.1,
        "r": 3.9,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -3.1,
        "y": 229.6,
        "r": 4.0,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -78.9,
        "y": 240.0,
        "r": 2.5,
        "h": 13.7,
        "species": "pine"
      },
      {
        "x": -1.6,
        "y": 238.6,
        "r": 2.7,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": -73.4,
        "y": 261.2,
        "r": 4.1,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -75.8,
        "y": 282.7,
        "r": 4.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 1.1,
        "y": 283.2,
        "r": 3.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -73.8,
        "y": 303.1,
        "r": 3.1,
        "h": 18.5,
        "species": "pine"
      },
      {
        "x": -54.4,
        "y": 323.0,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 14.7,
        "y": 323.3,
        "r": 4.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -51.4,
        "y": 340.4,
        "r": 3.7,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 24.8,
        "y": 344.7,
        "r": 3.5,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -49.6,
        "y": 369.3,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 12.5,
        "y": 360.4,
        "r": 2.9,
        "h": 16.8,
        "species": "pine"
      },
      {
        "x": -56.8,
        "y": 379.7,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 15.4,
        "y": 389.8,
        "r": 3.3,
        "h": 13.9,
        "species": "pine"
      },
      {
        "x": -58.4,
        "y": 402.0,
        "r": 3.4,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": 21.0,
        "y": 407.7,
        "r": 4.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -58.0,
        "y": 423.3,
        "r": 3.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 20.8,
        "y": 422.4,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -60.3,
        "y": 441.1,
        "r": 2.8,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": 23.2,
        "y": 439.7,
        "r": 4.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -36.6,
        "y": 463.1,
        "r": 3.2,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 39.9,
        "y": 459.2,
        "r": 4.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -43.8,
        "y": 34.4,
        "r": 2.5,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 53.2,
        "y": 35.6,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -45.8,
        "y": 53.3,
        "r": 3.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -49.1,
        "y": 68.1,
        "r": 2.4,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": 47.5,
        "y": 75.5,
        "r": 3.7,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -20.7,
        "y": 478.8,
        "r": 3.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -6.4,
        "y": 477.9,
        "r": 2.5,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": 5.0,
        "y": 476.6,
        "r": 3.1,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": 15.5,
        "y": 472.8,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 32.9,
        "y": 470.2,
        "r": 3.6,
        "h": 13.0,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h02",
    "num": 2,
    "name": "Meadow Gamble",
    "par": 4,
    "yds": 344,
    "teeYardages": {
      "black": 344,
      "copper": 319,
      "blue": 308,
      "white": 274,
      "jade": 223
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 218,
    "windLabel": "7 mph Into",
    "windVecX": -0.61,
    "windVecY": -0.79,
    "stimp": 11.0,
    "dropZone": {
      "x": 11.2,
      "y": 167.0
    },
    "subtitle": "344y \u00b7 Dry Risk-Reward Short Par 4 \u00b7 Elevated Green (+12 ft) \u00b7 Deep Foster Bunkers",
    "green": {
      "cx": 0,
      "cy": 344,
      "rx": 14.9,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -10.6,
        "cy": 328.8,
        "rx": 7.6,
        "ry": 7.3
      },
      {
        "cx": 2.8,
        "cy": 302.2,
        "rx": 7.3,
        "ry": 7.3
      },
      {
        "cx": 13.2,
        "cy": 244.9,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 11.2,
        "cy": 167.0,
        "rx": 16.4,
        "ry": 69.0
      },
      {
        "cx": 4.3,
        "cy": 267.0,
        "rx": 22.4,
        "ry": 69.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 20.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -36.0,
        "y": 19.8,
        "r": 3.3,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": 34.7,
        "y": 26.5,
        "r": 3.4,
        "h": 13.8,
        "species": "pine"
      },
      {
        "x": -39.6,
        "y": 46.6,
        "r": 2.6,
        "h": 14.2,
        "species": "pine"
      },
      {
        "x": 34.3,
        "y": 44.2,
        "r": 3.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": -36.6,
        "y": 65.8,
        "r": 4.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 40.6,
        "y": 58.8,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -39.0,
        "y": 88.8,
        "r": 3.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 31.6,
        "y": 85.9,
        "r": 3.3,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": -19.1,
        "y": 104.1,
        "r": 4.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 42.0,
        "y": 106.7,
        "r": 3.1,
        "h": 13.8,
        "species": "pine"
      },
      {
        "x": -20.9,
        "y": 129.4,
        "r": 3.1,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 51.6,
        "y": 123.6,
        "r": 4.1,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -29.9,
        "y": 147.0,
        "r": 3.6,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 54.1,
        "y": 138.8,
        "r": 2.9,
        "h": 14.3,
        "species": "pine"
      },
      {
        "x": -20.6,
        "y": 160.9,
        "r": 4.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 54.4,
        "y": 158.5,
        "r": 4.0,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -30.6,
        "y": 180.1,
        "r": 3.1,
        "h": 15.5,
        "species": "pine"
      },
      {
        "x": 43.1,
        "y": 186.6,
        "r": 3.3,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": -28.2,
        "y": 204.3,
        "r": 2.8,
        "h": 16.1,
        "species": "pine"
      },
      {
        "x": 41.3,
        "y": 209.9,
        "r": 4.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -21.2,
        "y": 227.1,
        "r": 3.2,
        "h": 18.8,
        "species": "pine"
      },
      {
        "x": 47.4,
        "y": 224.8,
        "r": 3.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -44.5,
        "y": 240.2,
        "r": 4.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 41.5,
        "y": 243.2,
        "r": 3.2,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": -39.5,
        "y": 268.2,
        "r": 2.4,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 39.6,
        "y": 269.3,
        "r": 4.3,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -33.7,
        "y": 281.4,
        "r": 3.2,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": 41.3,
        "y": 284.9,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -43.0,
        "y": 309.5,
        "r": 3.9,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 47.2,
        "y": 300.9,
        "r": 4.0,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -35.2,
        "y": 325.8,
        "r": 3.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 40.2,
        "y": 329.6,
        "r": 3.3,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": -34.5,
        "y": 338.3,
        "r": 3.0,
        "h": 18.5,
        "species": "pine"
      },
      {
        "x": 41.6,
        "y": 346.7,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -39.3,
        "y": 369.1,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 35.0,
        "y": 366.4,
        "r": 3.2,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": -49.1,
        "y": 39.4,
        "r": 2.6,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 49.2,
        "y": 35.6,
        "r": 2.4,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": -49.7,
        "y": 58.3,
        "r": 4.4,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -49.8,
        "y": 73.4,
        "r": 3.2,
        "h": 15.1,
        "species": "pine"
      },
      {
        "x": 51.0,
        "y": 74.7,
        "r": 3.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 63.1,
        "y": 94.8,
        "r": 3.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 118.6,
        "r": 4.3,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 52.2,
        "y": 115.5,
        "r": 3.1,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -31.8,
        "y": 132.9,
        "r": 2.6,
        "h": 18.8,
        "species": "pine"
      },
      {
        "x": 61.4,
        "y": 131.1,
        "r": 3.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -40.9,
        "y": 159.9,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -35.7,
        "y": 172.4,
        "r": 3.4,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": 62.8,
        "y": 172.1,
        "r": 3.6,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -31.2,
        "y": 363.5,
        "r": 3.2,
        "h": 17.1,
        "species": "pine"
      },
      {
        "x": -22.3,
        "y": 377.1,
        "r": 4.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -6.5,
        "y": 374.4,
        "r": 2.9,
        "h": 18.5,
        "species": "pine"
      },
      {
        "x": 5.9,
        "y": 377.5,
        "r": 3.1,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 20.3,
        "y": 376.4,
        "r": 4.4,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 26.4,
        "y": 361.8,
        "r": 3.4,
        "h": 9.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h03",
    "num": 3,
    "name": "Sierra Drop",
    "par": 3,
    "yds": 235,
    "teeYardages": {
      "black": 235,
      "copper": 218,
      "blue": 204,
      "white": 175,
      "jade": 156
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 192,
    "windLabel": "8 mph Into",
    "windVecX": -0.2,
    "windVecY": -0.98,
    "stimp": 11.0,
    "dropZone": {
      "x": 0.0,
      "y": 202.5
    },
    "subtitle": "235y \u00b7 Dramatic Downhill Par 3 (-22 ft) \u00b7 Pine-Framed Amphitheater Green",
    "green": {
      "cx": 0,
      "cy": 235,
      "rx": 13.8,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -22.2,
        "cy": 227.0,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 202.5,
        "rx": 15.8,
        "ry": 18.8
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 28.0,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -32.7,
        "y": 29.6,
        "r": 2.7,
        "h": 16.4,
        "species": "pine"
      },
      {
        "x": 33.7,
        "y": 25.4,
        "r": 3.2,
        "h": 14.3,
        "species": "pine"
      },
      {
        "x": -39.6,
        "y": 35.3,
        "r": 3.4,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 38.4,
        "y": 36.7,
        "r": 4.1,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -40.1,
        "y": 58.4,
        "r": 4.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 39.9,
        "y": 51.0,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -31.3,
        "y": 77.7,
        "r": 4.3,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 40.5,
        "y": 70.2,
        "r": 2.9,
        "h": 15.1,
        "species": "pine"
      },
      {
        "x": -40.2,
        "y": 82.3,
        "r": 3.4,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": 29.9,
        "y": 90.0,
        "r": 3.2,
        "h": 17.1,
        "species": "pine"
      },
      {
        "x": -33.8,
        "y": 99.6,
        "r": 3.1,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 37.6,
        "y": 107.8,
        "r": 3.9,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -34.4,
        "y": 120.2,
        "r": 3.6,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 39.1,
        "y": 119.4,
        "r": 3.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -32.0,
        "y": 138.1,
        "r": 3.4,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": 34.2,
        "y": 137.6,
        "r": 2.7,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": -37.4,
        "y": 149.4,
        "r": 3.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 30.1,
        "y": 146.7,
        "r": 3.2,
        "h": 13.7,
        "species": "pine"
      },
      {
        "x": -32.1,
        "y": 164.8,
        "r": 2.5,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": 31.5,
        "y": 173.5,
        "r": 4.4,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 182.1,
        "r": 4.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -38.9,
        "y": 202.0,
        "r": 2.8,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": 41.6,
        "y": 201.5,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -43.1,
        "y": 212.3,
        "r": 3.1,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 33.2,
        "y": 213.6,
        "r": 3.0,
        "h": 19.0,
        "species": "pine"
      },
      {
        "x": 35.8,
        "y": 234.5,
        "r": 3.5,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -31.5,
        "y": 245.5,
        "r": 2.8,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 34.2,
        "y": 242.8,
        "r": 4.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -51.5,
        "y": 36.7,
        "r": 4.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 51.2,
        "y": 30.5,
        "r": 3.3,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": -49.8,
        "y": 55.2,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -47.9,
        "y": 66.8,
        "r": 3.0,
        "h": 17.8,
        "species": "pine"
      },
      {
        "x": 49.9,
        "y": 60.4,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -29.7,
        "y": 253.5,
        "r": 3.7,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -20.3,
        "y": 265.0,
        "r": 4.0,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -6.6,
        "y": 265.8,
        "r": 3.2,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 6.0,
        "y": 269.2,
        "r": 4.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 16.8,
        "y": 261.9,
        "r": 3.3,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": 32.1,
        "y": 256.6,
        "r": 3.7,
        "h": 12.6,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h04",
    "num": 4,
    "name": "Canyon Gauntlet",
    "par": 5,
    "yds": 559,
    "teeYardages": {
      "black": 559,
      "copper": 544,
      "blue": 526,
      "white": 460,
      "jade": 419
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 236,
    "windLabel": "8 mph R\u2192L",
    "windVecX": -0.83,
    "windVecY": -0.56,
    "stimp": 11.0,
    "dropZone": {
      "x": -20.1,
      "y": 247.0
    },
    "subtitle": "559y \u00b7 Rugged Sierra Par 5 \u00b7 Wooded Creek Ravine Right \u00b7 Rolling Foothill Fairway",
    "green": {
      "cx": 0,
      "cy": 559,
      "rx": 12.7,
      "ry": 13.7
    },
    "bunkers": [
      {
        "cx": 15.9,
        "cy": 547.4,
        "rx": 8.1,
        "ry": 7.8
      },
      {
        "cx": 9.3,
        "cy": 527.6,
        "rx": 8.2,
        "ry": 6.1
      },
      {
        "cx": -8.1,
        "cy": 442.7,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -27.4,
        "cy": 278.2,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -20.1,
        "cy": 247.0,
        "rx": 15.5,
        "ry": 79.0
      },
      {
        "cx": -0.6,
        "cy": 362.0,
        "rx": 21.4,
        "ry": 74.0
      },
      {
        "cx": 5.3,
        "cy": 477.0,
        "rx": 17.5,
        "ry": 79.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 30.0,
        "xMax": 82.0,
        "yMin": 85.0,
        "yMax": 505.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 16.0,
      "greenElevFt": 10.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.8
    },
    "landmarks": [],
    "trees": [
      {
        "x": 79.9,
        "y": 411.5,
        "r": 4.3,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 307.0,
        "r": 3.8,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 66.9,
        "y": 294.6,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 76.8,
        "y": 471.6,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 32.5,
        "y": 399.9,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 65.0,
        "y": 130.2,
        "r": 3.3,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": 59.5,
        "y": 110.9,
        "r": 4.0,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": 100.8,
        "r": 2.6,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": 54.7,
        "y": 311.2,
        "r": 2.5,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": 78.1,
        "y": 342.6,
        "r": 4.4,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 52.5,
        "y": 214.6,
        "r": 4.4,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 50.0,
        "y": 153.2,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 73.5,
        "y": 204.3,
        "r": 3.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": 433.2,
        "r": 3.1,
        "h": 15.3,
        "species": "pine"
      },
      {
        "x": 41.1,
        "y": 134.3,
        "r": 2.5,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 65.2,
        "y": 177.3,
        "r": 2.3,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": 44.2,
        "y": 246.7,
        "r": 3.9,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 75.5,
        "y": 256.3,
        "r": 3.1,
        "h": 18.0,
        "species": "pine"
      },
      {
        "x": 64.0,
        "y": 482.6,
        "r": 4.3,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 43.7,
        "y": 473.5,
        "r": 2.3,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": 55.8,
        "y": 469.5,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 40.1,
        "y": 410.2,
        "r": 3.2,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 35.0,
        "y": 240.0,
        "r": 3.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 70.1,
        "y": 319.5,
        "r": 2.4,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": 60.4,
        "y": 170.0,
        "r": 3.1,
        "h": 13.7,
        "species": "pine"
      },
      {
        "x": 49.7,
        "y": 165.6,
        "r": 3.0,
        "h": 16.1,
        "species": "pine"
      },
      {
        "x": 51.2,
        "y": 264.3,
        "r": 3.1,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 79.4,
        "y": 187.0,
        "r": 3.1,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": 48.7,
        "y": 450.9,
        "r": 2.5,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": 56.4,
        "y": 127.8,
        "r": 4.3,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 69.0,
        "y": 421.7,
        "r": 3.5,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 73.4,
        "y": 480.5,
        "r": 3.9,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 47.8,
        "y": 383.2,
        "r": 2.5,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": 39.8,
        "y": 378.0,
        "r": 3.4,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 38.3,
        "y": 459.6,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 63.0,
        "y": 358.3,
        "r": 3.7,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 79.2,
        "y": 93.9,
        "r": 3.2,
        "h": 16.1,
        "species": "pine"
      },
      {
        "x": 35.2,
        "y": 151.5,
        "r": 2.3,
        "h": 16.7,
        "species": "pine"
      },
      {
        "x": 67.0,
        "y": 380.4,
        "r": 3.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 430.2,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 51.9,
        "y": 485.9,
        "r": 3.5,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -40.6,
        "y": 28.2,
        "r": 3.4,
        "h": 16.4,
        "species": "pine"
      },
      {
        "x": 38.8,
        "y": 27.6,
        "r": 3.0,
        "h": 13.7,
        "species": "pine"
      },
      {
        "x": -31.8,
        "y": 46.5,
        "r": 2.4,
        "h": 14.7,
        "species": "pine"
      },
      {
        "x": 36.4,
        "y": 38.7,
        "r": 3.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -30.7,
        "y": 63.2,
        "r": 2.9,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 34.3,
        "y": 59.3,
        "r": 2.7,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": -41.4,
        "y": 82.1,
        "r": 4.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 29.5,
        "y": 86.9,
        "r": 3.1,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": -25.6,
        "y": 575.0,
        "r": 3.6,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -15.9,
        "y": 582.6,
        "r": 2.3,
        "h": 14.9,
        "species": "pine"
      },
      {
        "x": -6.3,
        "y": 588.8,
        "r": 2.6,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": 4.6,
        "y": 585.2,
        "r": 2.5,
        "h": 16.8,
        "species": "pine"
      },
      {
        "x": 15.1,
        "y": 583.2,
        "r": 4.2,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 22.4,
        "y": 574.1,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h05",
    "num": 5,
    "name": "Ravine Climb",
    "par": 4,
    "yds": 465,
    "teeYardages": {
      "black": 465,
      "copper": 447,
      "blue": 437,
      "white": 398,
      "jade": 368
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 59,
    "windLabel": "8 mph L\u2192R",
    "windVecX": 0.85,
    "windVecY": 0.52,
    "stimp": 11.0,
    "dropZone": {
      "x": -17.8,
      "y": 207.0
    },
    "subtitle": "465y \u00b7 Demanding Uphill Par 4 (+16 ft) \u00b7 Sierra Creek Ravine Right \u00b7 Tall Ponderosa Pines",
    "green": {
      "cx": 0,
      "cy": 465,
      "rx": 13.7,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -25.7,
        "cy": 451.6,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -8.8,
        "cy": 430.9,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -26.1,
        "cy": 276.5,
        "rx": 7.2,
        "ry": 7.8
      },
      {
        "cx": -35.3,
        "cy": 259.3,
        "rx": 6.4,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -17.8,
        "cy": 207.0,
        "rx": 15.5,
        "ry": 92.0
      },
      {
        "cx": 3.0,
        "cy": 362.0,
        "rx": 23.0,
        "ry": 92.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 30.0,
        "xMax": 82.0,
        "yMin": 80.0,
        "yMax": 420.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 24.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.2
    },
    "landmarks": [],
    "trees": [
      {
        "x": 68.8,
        "y": 282.5,
        "r": 3.6,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 39.6,
        "y": 229.1,
        "r": 3.6,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 67.1,
        "y": 381.3,
        "r": 3.5,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 293.1,
        "r": 2.4,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": 44.7,
        "y": 352.0,
        "r": 3.6,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 62.4,
        "y": 122.8,
        "r": 2.4,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": 33.0,
        "y": 128.0,
        "r": 3.7,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 34.6,
        "y": 323.9,
        "r": 3.3,
        "h": 18.5,
        "species": "pine"
      },
      {
        "x": 40.8,
        "y": 100.3,
        "r": 3.4,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 74.9,
        "y": 269.8,
        "r": 3.2,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 58.3,
        "y": 244.5,
        "r": 4.3,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 251.3,
        "r": 3.5,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 50.4,
        "y": 98.7,
        "r": 2.7,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": 39.1,
        "y": 154.9,
        "r": 3.1,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": 41.8,
        "y": 266.2,
        "r": 2.8,
        "h": 14.0,
        "species": "pine"
      },
      {
        "x": 34.2,
        "y": 352.5,
        "r": 3.9,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 77.3,
        "y": 245.8,
        "r": 3.2,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 69.1,
        "y": 334.7,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 39.0,
        "y": 305.6,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 48.7,
        "y": 384.0,
        "r": 2.4,
        "h": 16.9,
        "species": "pine"
      },
      {
        "x": 40.2,
        "y": 179.0,
        "r": 2.3,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 64.9,
        "y": 168.2,
        "r": 2.6,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": 59.8,
        "y": 342.4,
        "r": 3.2,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 60.8,
        "y": 410.4,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 60.3,
        "y": 178.7,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 71.4,
        "y": 301.9,
        "r": 4.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 52.1,
        "y": 112.1,
        "r": 3.0,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 33.4,
        "y": 390.0,
        "r": 2.7,
        "h": 15.1,
        "species": "pine"
      },
      {
        "x": 79.2,
        "y": 290.8,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 49.3,
        "y": 300.1,
        "r": 3.1,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": 68.7,
        "y": 249.0,
        "r": 3.0,
        "h": 16.0,
        "species": "pine"
      },
      {
        "x": 51.1,
        "y": 199.0,
        "r": 2.5,
        "h": 17.7,
        "species": "pine"
      },
      {
        "x": 37.7,
        "y": 196.9,
        "r": 3.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 45.3,
        "y": 209.7,
        "r": 3.3,
        "h": 18.8,
        "species": "pine"
      },
      {
        "x": 54.4,
        "y": 270.5,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 71.9,
        "y": 187.7,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 49.6,
        "y": 218.4,
        "r": 2.6,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": -40.8,
        "y": 27.3,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 37.6,
        "y": 27.2,
        "r": 3.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -35.3,
        "y": 38.5,
        "r": 2.6,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": 38.0,
        "y": 47.4,
        "r": 3.1,
        "h": 16.1,
        "species": "pine"
      },
      {
        "x": -29.7,
        "y": 69.9,
        "r": 3.3,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 39.3,
        "y": 58.1,
        "r": 3.2,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": -39.0,
        "y": 79.8,
        "r": 4.0,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 41.4,
        "y": 83.5,
        "r": 4.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -30.0,
        "y": 104.7,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -58.1,
        "y": 127.1,
        "r": 3.9,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": 20.0,
        "y": 120.0,
        "r": 3.3,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": -30.4,
        "y": 484.0,
        "r": 2.8,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": -19.3,
        "y": 493.5,
        "r": 2.4,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": -6.8,
        "y": 496.9,
        "r": 3.0,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": 5.5,
        "y": 496.2,
        "r": 2.6,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": 17.4,
        "y": 492.8,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 31.2,
        "y": 486.0,
        "r": 4.2,
        "h": 9.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h06",
    "num": 6,
    "name": "Pond Hollow",
    "par": 3,
    "yds": 156,
    "teeYardages": {
      "black": 156,
      "copper": 143,
      "blue": 118,
      "white": 101,
      "jade": 68
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 183,
    "windLabel": "7 mph Into",
    "windVecX": -0.05,
    "windVecY": -1.0,
    "stimp": 11.0,
    "dropZone": {
      "x": 0.0,
      "y": 86.0
    },
    "subtitle": "156y \u00b7 Downhill Sierra Par 3 (-16 ft) \u00b7 Pond Guarding Right Approach \u00b7 Pine Backdrop",
    "green": {
      "cx": 0,
      "cy": 156,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -17.4,
        "cy": 160.7,
        "rx": 5.0,
        "ry": 7.8
      },
      {
        "cx": 17.0,
        "cy": 145.2,
        "rx": 5.8,
        "ry": 7.8
      },
      {
        "cx": -0.8,
        "cy": 177.3,
        "rx": 8.2,
        "ry": 6.4
      }
    ],
    "fairways": [],
    "waterType": "left_water",
    "waterZone": {
      "xMin": -44.3,
      "xMax": -12.7,
      "yMin": 65.7,
      "yMax": 116.1
    },
    "waterZones": [
      {
        "xMin": -44.3,
        "xMax": -12.7,
        "yMin": 65.7,
        "yMax": 116.1
      },
      {
        "xMin": 59.7,
        "xMax": 85.7,
        "yMin": 28.0,
        "yMax": 78.2
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 22.0,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "landmarks": [],
    "trees": [
      {
        "x": -37.0,
        "y": 23.0,
        "r": 3.4,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": 30.7,
        "y": 22.2,
        "r": 2.5,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": -39.8,
        "y": 37.4,
        "r": 2.3,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": 36.8,
        "y": 38.0,
        "r": 3.1,
        "h": 16.3,
        "species": "pine"
      },
      {
        "x": -36.7,
        "y": 60.3,
        "r": 3.4,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 37.6,
        "y": 51.7,
        "r": 2.7,
        "h": 16.7,
        "species": "pine"
      },
      {
        "x": 37.2,
        "y": 69.5,
        "r": 4.0,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 39.7,
        "y": 92.7,
        "r": 3.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 36.6,
        "y": 101.2,
        "r": 2.8,
        "h": 17.2,
        "species": "pine"
      },
      {
        "x": 42.1,
        "y": 115.4,
        "r": 4.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -33.1,
        "y": 136.1,
        "r": 4.1,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 34.9,
        "y": 135.7,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -40.8,
        "y": 152.2,
        "r": 3.4,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 38.8,
        "y": 155.3,
        "r": 2.7,
        "h": 16.0,
        "species": "pine"
      },
      {
        "x": -33.2,
        "y": 169.9,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 37.9,
        "y": 173.7,
        "r": 3.1,
        "h": 13.8,
        "species": "valley_oak"
      },
      {
        "x": -48.5,
        "y": 32.4,
        "r": 3.5,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 46.4,
        "y": 30.8,
        "r": 3.3,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": -42.9,
        "y": 50.2,
        "r": 3.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 47.2,
        "y": 45.9,
        "r": 4.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 50.5,
        "y": 63.1,
        "r": 3.2,
        "h": 16.0,
        "species": "pine"
      },
      {
        "x": -53.4,
        "y": 87.5,
        "r": 3.6,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 47.7,
        "y": 78.2,
        "r": 3.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 49.2,
        "y": 93.7,
        "r": 2.5,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": 53.7,
        "y": 116.4,
        "r": 2.6,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": -45.0,
        "y": 131.1,
        "r": 2.9,
        "h": 18.1,
        "species": "pine"
      },
      {
        "x": 48.6,
        "y": 126.2,
        "r": 3.2,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": 44.9,
        "y": 150.2,
        "r": 3.1,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -54.9,
        "y": 159.9,
        "r": 2.5,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": 53.5,
        "y": 166.4,
        "r": 3.1,
        "h": 16.6,
        "species": "pine"
      },
      {
        "x": -46.2,
        "y": 178.9,
        "r": 3.3,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": 46.4,
        "y": 175.3,
        "r": 3.1,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": -19.4,
        "y": 184.8,
        "r": 2.6,
        "h": 18.9,
        "species": "pine"
      },
      {
        "x": -6.8,
        "y": 187.9,
        "r": 2.5,
        "h": 17.1,
        "species": "pine"
      },
      {
        "x": 6.2,
        "y": 191.1,
        "r": 3.1,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": 16.9,
        "y": 183.0,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 25.3,
        "y": 173.0,
        "r": 2.3,
        "h": 14.8,
        "species": "pine"
      }
    ]
  },
  {
    "id": "dh_h07",
    "num": 7,
    "name": "Bear Creek Sweep",
    "par": 5,
    "yds": 541,
    "teeYardages": {
      "black": 541,
      "copper": 517,
      "blue": 500,
      "white": 469,
      "jade": 354
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 12,
    "windLabel": "8 mph Helping",
    "windVecX": 0.21,
    "windVecY": 0.98,
    "stimp": 11.0,
    "dropZone": {
      "x": 37.8,
      "y": 182.0
    },
    "subtitle": "541y \u00b7 Sweeping Uphill Par 5 (+14 ft) \u00b7 Pond Guarding Left of Green \u00b7 Oak & Pine Ridges",
    "green": {
      "cx": 0,
      "cy": 541,
      "rx": 17.8,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 5.5,
        "cy": 558.4,
        "rx": 8.1,
        "ry": 7.8
      },
      {
        "cx": 37.1,
        "cy": 526.8,
        "rx": 6.1,
        "ry": 7.8
      },
      {
        "cx": 58.3,
        "cy": 437.5,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 75.3,
        "cy": 286.9,
        "rx": 7.6,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 37.8,
        "cy": 182.0,
        "rx": 18.5,
        "ry": 84.0
      },
      {
        "cx": 56.0,
        "cy": 317.0,
        "rx": 15.5,
        "ry": 89.0
      },
      {
        "cx": 52.8,
        "cy": 452.0,
        "rx": 16.0,
        "ry": 84.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -38.9,
      "xMax": 17.1,
      "yMin": 437.5,
      "yMax": 521.9
    },
    "waterZones": [
      {
        "xMin": -38.9,
        "xMax": 17.1,
        "yMin": 437.5,
        "yMax": 521.9
      },
      {
        "xMin": 58.9,
        "xMax": 96.0,
        "yMin": 28.0,
        "yMax": 226.2
      }
    ],
    "nativeZones": [
      {
        "xMin": 70.3,
        "xMax": 82.0,
        "yMin": 407.5,
        "yMax": 480.0,
        "kind": "native_grass"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 22.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.6
    },
    "landmarks": [],
    "trees": [
      {
        "x": -33.8,
        "y": 20.8,
        "r": 2.9,
        "h": 14.0,
        "species": "pine"
      },
      {
        "x": 29.7,
        "y": 21.1,
        "r": 2.3,
        "h": 16.4,
        "species": "pine"
      },
      {
        "x": -39.8,
        "y": 46.1,
        "r": 3.1,
        "h": 16.6,
        "species": "pine"
      },
      {
        "x": 41.0,
        "y": 38.4,
        "r": 2.7,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": -40.3,
        "y": 68.9,
        "r": 3.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 36.9,
        "y": 59.9,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 81.5,
        "r": 2.4,
        "h": 14.2,
        "species": "pine"
      },
      {
        "x": 34.0,
        "y": 79.1,
        "r": 2.6,
        "h": 16.4,
        "species": "pine"
      },
      {
        "x": -5.5,
        "y": 127.1,
        "r": 2.9,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": -4.9,
        "y": 138.3,
        "r": 3.6,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 5.0,
        "y": 168.2,
        "r": 2.9,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": -1.7,
        "y": 200.8,
        "r": 2.9,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": -6.9,
        "y": 219.6,
        "r": 3.9,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 5.7,
        "y": 239.5,
        "r": 2.8,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": 75.0,
        "y": 239.7,
        "r": 2.4,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 5.3,
        "y": 260.1,
        "r": 4.2,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 20.6,
        "y": 286.0,
        "r": 3.0,
        "h": 18.8,
        "species": "pine"
      },
      {
        "x": 95.4,
        "y": 285.1,
        "r": 3.7,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 25.1,
        "y": 301.3,
        "r": 3.8,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 89.9,
        "y": 302.1,
        "r": 4.2,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 13.3,
        "y": 327.2,
        "r": 3.4,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 98.8,
        "y": 320.7,
        "r": 3.1,
        "h": 14.2,
        "species": "pine"
      },
      {
        "x": 17.5,
        "y": 339.4,
        "r": 2.9,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": 97.3,
        "y": 339.2,
        "r": 3.4,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 15.7,
        "y": 360.2,
        "r": 3.0,
        "h": 14.3,
        "species": "pine"
      },
      {
        "x": 90.2,
        "y": 358.4,
        "r": 2.8,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": 15.9,
        "y": 389.2,
        "r": 3.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 91.2,
        "y": 378.0,
        "r": 3.2,
        "h": 18.1,
        "species": "pine"
      },
      {
        "x": 21.9,
        "y": 402.3,
        "r": 4.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 92.2,
        "y": 401.4,
        "r": 3.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 20.6,
        "y": 418.0,
        "r": 2.5,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": 91.4,
        "y": 424.7,
        "r": 2.6,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": 87.9,
        "y": 442.8,
        "r": 3.2,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": 88.1,
        "y": 466.3,
        "r": 4.4,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 87.0,
        "y": 490.0,
        "r": 4.1,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 86.6,
        "y": 506.1,
        "r": 2.5,
        "h": 14.0,
        "species": "pine"
      },
      {
        "x": 91.9,
        "y": 520.3,
        "r": 2.9,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": -31.8,
        "y": 540.1,
        "r": 3.3,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": 32.7,
        "y": 546.1,
        "r": 4.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -40.6,
        "y": 561.8,
        "r": 3.2,
        "h": 16.7,
        "species": "pine"
      },
      {
        "x": 34.5,
        "y": 561.4,
        "r": 4.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -51.2,
        "y": 30.2,
        "r": 3.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 54.1,
        "y": 35.7,
        "r": 2.7,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": 54.2,
        "y": 57.3,
        "r": 2.6,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": -50.2,
        "y": 74.6,
        "r": 2.3,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": 52.1,
        "y": 70.3,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -15.4,
        "y": 91.8,
        "r": 3.8,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -11.9,
        "y": 117.4,
        "r": 3.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 560.5,
        "r": 3.1,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -16.7,
        "y": 565.8,
        "r": 2.4,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": -8.5,
        "y": 581.2,
        "r": 3.6,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 7.2,
        "y": 581.6,
        "r": 3.0,
        "h": 15.1,
        "species": "pine"
      },
      {
        "x": 20.8,
        "y": 574.3,
        "r": 2.8,
        "h": 18.5,
        "species": "pine"
      }
    ]
  },
  {
    "id": "dh_h08",
    "num": 8,
    "name": "Auburn Ridge",
    "par": 4,
    "yds": 448,
    "teeYardages": {
      "black": 448,
      "copper": 389,
      "blue": 370,
      "white": 335,
      "jade": 322
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 6,
    "windLabel": "8 mph Helping",
    "windVecX": 0.11,
    "windVecY": 0.99,
    "stimp": 11.0,
    "dropZone": {
      "x": -6.7,
      "y": 227.0
    },
    "subtitle": "448y \u00b7 Rolling Dogleg Left \u00b7 Foothill Pond Left of Landing Zone \u00b7 Elevated Tee (-14 ft)",
    "green": {
      "cx": 0,
      "cy": 448,
      "rx": 18.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -20.1,
        "cy": 454.6,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -32.1,
        "cy": 413.9,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -6.7,
        "cy": 227.0,
        "rx": 20.0,
        "ry": 89.0
      },
      {
        "cx": -13.6,
        "cy": 362.0,
        "rx": 18.1,
        "ry": 84.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": 7.2,
      "xMax": 36.6,
      "yMin": 300.4,
      "yMax": 329.8
    },
    "waterZones": [
      {
        "xMin": 7.2,
        "xMax": 36.6,
        "yMin": 300.4,
        "yMax": 329.8
      },
      {
        "xMin": -66.1,
        "xMax": -40.1,
        "yMin": 246.2,
        "yMax": 285.2
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 22.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.2
    },
    "landmarks": [],
    "trees": [
      {
        "x": -30.5,
        "y": 18.6,
        "r": 3.0,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 42.7,
        "y": 20.0,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -39.9,
        "y": 38.8,
        "r": 3.6,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 31.1,
        "y": 46.9,
        "r": 4.4,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -29.8,
        "y": 69.5,
        "r": 3.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 36.1,
        "y": 60.1,
        "r": 4.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -34.6,
        "y": 82.5,
        "r": 3.3,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": 42.9,
        "y": 87.4,
        "r": 3.3,
        "h": 15.4,
        "species": "pine"
      },
      {
        "x": -33.8,
        "y": 105.2,
        "r": 4.1,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 102.7,
        "r": 3.7,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -42.3,
        "y": 118.2,
        "r": 3.2,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": 37.5,
        "y": 124.5,
        "r": 4.4,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -52.3,
        "y": 142.2,
        "r": 2.7,
        "h": 16.6,
        "species": "pine"
      },
      {
        "x": 30.5,
        "y": 142.5,
        "r": 3.3,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": -42.6,
        "y": 168.2,
        "r": 3.2,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 27.4,
        "y": 164.8,
        "r": 3.7,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -39.3,
        "y": 187.6,
        "r": 2.9,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": 31.1,
        "y": 187.4,
        "r": 2.7,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": -47.4,
        "y": 207.7,
        "r": 4.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 35.0,
        "y": 207.7,
        "r": 3.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -40.2,
        "y": 221.0,
        "r": 4.1,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 33.5,
        "y": 220.4,
        "r": 4.4,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -46.4,
        "y": 241.5,
        "r": 3.5,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 36.2,
        "y": 246.7,
        "r": 2.6,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": 33.5,
        "y": 264.2,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 26.5,
        "y": 279.5,
        "r": 2.9,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": -45.0,
        "y": 309.8,
        "r": 3.7,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -47.3,
        "y": 322.1,
        "r": 3.1,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": -57.8,
        "y": 345.5,
        "r": 3.8,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 27.9,
        "y": 342.2,
        "r": 2.3,
        "h": 14.9,
        "species": "pine"
      },
      {
        "x": -49.9,
        "y": 363.8,
        "r": 3.2,
        "h": 13.8,
        "species": "pine"
      },
      {
        "x": 22.5,
        "y": 360.0,
        "r": 2.5,
        "h": 18.7,
        "species": "pine"
      },
      {
        "x": -57.2,
        "y": 386.3,
        "r": 3.9,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 19.1,
        "y": 382.1,
        "r": 3.7,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -46.7,
        "y": 401.8,
        "r": 2.3,
        "h": 17.1,
        "species": "pine"
      },
      {
        "x": 25.7,
        "y": 407.3,
        "r": 2.6,
        "h": 19.0,
        "species": "pine"
      },
      {
        "x": -54.7,
        "y": 424.5,
        "r": 3.2,
        "h": 18.1,
        "species": "pine"
      },
      {
        "x": 20.7,
        "y": 429.4,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -48.1,
        "y": 444.1,
        "r": 2.5,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": -31.8,
        "y": 460.2,
        "r": 2.4,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": 31.0,
        "y": 461.3,
        "r": 3.0,
        "h": 16.0,
        "species": "pine"
      },
      {
        "x": -49.7,
        "y": 35.4,
        "r": 2.9,
        "h": 16.6,
        "species": "pine"
      },
      {
        "x": 51.5,
        "y": 35.6,
        "r": 3.0,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -50.4,
        "y": 54.2,
        "r": 2.8,
        "h": 15.5,
        "species": "pine"
      },
      {
        "x": 54.7,
        "y": 48.3,
        "r": 2.6,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": -44.8,
        "y": 73.2,
        "r": 3.3,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": 47.5,
        "y": 73.9,
        "r": 3.4,
        "h": 14.2,
        "species": "pine"
      },
      {
        "x": -42.9,
        "y": 94.2,
        "r": 4.0,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -20.1,
        "y": 477.8,
        "r": 2.6,
        "h": 17.1,
        "species": "pine"
      },
      {
        "x": -7.7,
        "y": 484.1,
        "r": 2.6,
        "h": 17.8,
        "species": "pine"
      },
      {
        "x": 5.4,
        "y": 478.7,
        "r": 3.4,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 18.3,
        "y": 477.4,
        "r": 3.8,
        "h": 13.4,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h09",
    "num": 9,
    "name": "Clubhouse Ascent",
    "par": 4,
    "yds": 405,
    "teeYardages": {
      "black": 405,
      "copper": 376,
      "blue": 365,
      "white": 345,
      "jade": 302
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 253,
    "windLabel": "7 mph R\u2192L",
    "windVecX": -0.96,
    "windVecY": -0.29,
    "stimp": 11.0,
    "dropZone": {
      "x": -22.3,
      "y": 182.0
    },
    "subtitle": "405y \u00b7 Dry Uphill Front-Nine Finisher (+18 ft) \u00b7 Strategic Bunkers to DarkHorse Clubhouse",
    "green": {
      "cx": 0,
      "cy": 405,
      "rx": 17.6,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 16.7,
        "cy": 388.2,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -13.3,
        "cy": 368.6,
        "rx": 5.3,
        "ry": 5.7
      }
    ],
    "fairways": [
      {
        "cx": -22.3,
        "cy": 182.0,
        "rx": 15.5,
        "ry": 84.0
      },
      {
        "cx": -20.4,
        "cy": 312.0,
        "rx": 18.5,
        "ry": 84.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 26.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.0
    },
    "landmarks": [
      {
        "id": "dh_h09_clubhouse",
        "type": "clubhouse",
        "x": -34.0,
        "y": 438.0,
        "w": 26.0,
        "d": 15.0,
        "h": 9.8,
        "rotDeg": 16,
        "label": "DarkHorse Clubhouse"
      }
    ],
    "trees": [
      {
        "x": -41.3,
        "y": 28.4,
        "r": 3.8,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 41.7,
        "y": 18.9,
        "r": 3.0,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": -39.9,
        "y": 43.5,
        "r": 3.2,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 35.3,
        "y": 43.3,
        "r": 3.8,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -33.4,
        "y": 58.1,
        "r": 4.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 35.4,
        "y": 60.3,
        "r": 2.3,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": -40.9,
        "y": 83.4,
        "r": 3.0,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": 37.7,
        "y": 83.6,
        "r": 3.0,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": -52.0,
        "y": 99.4,
        "r": 3.3,
        "h": 15.5,
        "species": "pine"
      },
      {
        "x": 16.0,
        "y": 102.1,
        "r": 3.0,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": -52.3,
        "y": 120.3,
        "r": 3.1,
        "h": 18.9,
        "species": "pine"
      },
      {
        "x": 12.4,
        "y": 128.6,
        "r": 4.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -58.2,
        "y": 139.4,
        "r": 2.7,
        "h": 16.9,
        "species": "pine"
      },
      {
        "x": 8.2,
        "y": 147.1,
        "r": 4.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -55.4,
        "y": 161.4,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 13.8,
        "y": 159.9,
        "r": 2.5,
        "h": 16.3,
        "species": "pine"
      },
      {
        "x": -61.5,
        "y": 188.8,
        "r": 2.3,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": 10.6,
        "y": 179.6,
        "r": 3.4,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -52.7,
        "y": 204.3,
        "r": 2.9,
        "h": 13.8,
        "species": "pine"
      },
      {
        "x": 17.8,
        "y": 207.3,
        "r": 3.4,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -61.8,
        "y": 227.9,
        "r": 4.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 12.8,
        "y": 227.6,
        "r": 2.8,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": -64.9,
        "y": 241.7,
        "r": 2.4,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": -57.2,
        "y": 266.5,
        "r": 4.2,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 12.8,
        "y": 267.2,
        "r": 2.4,
        "h": 15.4,
        "species": "pine"
      },
      {
        "x": -64.4,
        "y": 287.4,
        "r": 3.9,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 21.2,
        "y": 280.4,
        "r": 3.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -52.6,
        "y": 300.7,
        "r": 2.4,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": 14.1,
        "y": 300.9,
        "r": 3.0,
        "h": 14.3,
        "species": "pine"
      },
      {
        "x": -61.3,
        "y": 324.2,
        "r": 2.9,
        "h": 14.9,
        "species": "pine"
      },
      {
        "x": 21.5,
        "y": 321.6,
        "r": 2.5,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": -54.6,
        "y": 350.0,
        "r": 3.3,
        "h": 15.1,
        "species": "pine"
      },
      {
        "x": 12.9,
        "y": 338.3,
        "r": 3.5,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -53.1,
        "y": 367.4,
        "r": 2.5,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": 20.9,
        "y": 359.0,
        "r": 2.5,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": -56.1,
        "y": 379.0,
        "r": 3.2,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": -34.2,
        "y": 402.3,
        "r": 3.2,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 39.0,
        "y": 401.8,
        "r": 4.0,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 37.3,
        "y": 429.3,
        "r": 3.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": -53.3,
        "y": 37.1,
        "r": 3.8,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 39.7,
        "r": 4.1,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -45.9,
        "y": 57.0,
        "r": 3.8,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 41.9,
        "y": 54.6,
        "r": 3.2,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": -49.2,
        "y": 68.8,
        "r": 3.2,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": 51.1,
        "y": 75.2,
        "r": 2.5,
        "h": 16.8,
        "species": "pine"
      },
      {
        "x": -74.0,
        "y": 90.9,
        "r": 4.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 28.2,
        "y": 98.1,
        "r": 3.1,
        "h": 19.0,
        "species": "pine"
      },
      {
        "x": -68.0,
        "y": 118.7,
        "r": 4.4,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 30.1,
        "y": 112.6,
        "r": 3.2,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -7.3,
        "y": 439.2,
        "r": 2.8,
        "h": 14.3,
        "species": "pine"
      },
      {
        "x": 5.9,
        "y": 438.4,
        "r": 3.2,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": 18.0,
        "y": 433.9,
        "r": 2.6,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": 26.2,
        "y": 422.7,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h10",
    "num": 10,
    "name": "Gold Country Turn",
    "par": 4,
    "yds": 388,
    "teeYardages": {
      "black": 388,
      "copper": 375,
      "blue": 374,
      "white": 340,
      "jade": 244
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 83,
    "windLabel": "7 mph L\u2192R",
    "windVecX": 0.99,
    "windVecY": 0.12,
    "stimp": 11.0,
    "dropZone": {
      "x": 14.3,
      "y": 217.0
    },
    "subtitle": "388y \u00b7 Downhill Back-Nine Opener (-18 ft) \u00b7 Pond Right \u00b7 Sweeping Foothill Views",
    "green": {
      "cx": 0,
      "cy": 388,
      "rx": 13.8,
      "ry": 16.1
    },
    "bunkers": [
      {
        "cx": -14.4,
        "cy": 373.7,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -5.5,
        "cy": 259.8,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -10.2,
        "cy": 242.3,
        "rx": 7.8,
        "ry": 7.8
      },
      {
        "cx": -10.8,
        "cy": 226.2,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 14.3,
        "cy": 217.0,
        "rx": 17.6,
        "ry": 69.0
      },
      {
        "cx": 9.3,
        "cy": 317.0,
        "rx": 15.7,
        "ry": 69.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": -33.9,
      "xMax": 22.1,
      "yMin": 83.4,
      "yMax": 132.0
    },
    "waterZones": [
      {
        "xMin": -33.9,
        "xMax": 22.1,
        "yMin": 83.4,
        "yMax": 132.0
      },
      {
        "xMin": -96.4,
        "xMax": -70.4,
        "yMin": 179.5,
        "yMax": 197.0
      }
    ],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 26.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.0
    },
    "landmarks": [
      {
        "id": "dh_h10_clubhouse",
        "type": "clubhouse",
        "x": -40.0,
        "y": -18.0,
        "w": 26.0,
        "d": 15.0,
        "h": 9.8,
        "rotDeg": 14,
        "label": "DarkHorse Clubhouse"
      }
    ],
    "trees": [
      {
        "x": -38.1,
        "y": 26.2,
        "r": 2.4,
        "h": 17.7,
        "species": "pine"
      },
      {
        "x": 40.8,
        "y": 29.8,
        "r": 2.8,
        "h": 18.0,
        "species": "pine"
      },
      {
        "x": -40.0,
        "y": 48.2,
        "r": 3.2,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": 39.4,
        "y": 39.8,
        "r": 2.6,
        "h": 18.9,
        "species": "pine"
      },
      {
        "x": -36.9,
        "y": 58.7,
        "r": 4.0,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 34.6,
        "y": 60.5,
        "r": 2.6,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 31.7,
        "y": 83.7,
        "r": 3.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 106.7,
        "r": 4.2,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 33.5,
        "y": 122.6,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -21.0,
        "y": 138.7,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 47.6,
        "y": 148.3,
        "r": 4.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -28.2,
        "y": 162.9,
        "r": 3.0,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": 46.4,
        "y": 162.7,
        "r": 3.3,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": -25.9,
        "y": 187.9,
        "r": 3.7,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 54.8,
        "y": 179.9,
        "r": 3.7,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -15.9,
        "y": 200.2,
        "r": 2.9,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": 51.1,
        "y": 209.4,
        "r": 2.8,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": 48.5,
        "y": 229.9,
        "r": 4.0,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 49.4,
        "y": 242.9,
        "r": 2.4,
        "h": 15.5,
        "species": "pine"
      },
      {
        "x": -19.2,
        "y": 262.9,
        "r": 3.3,
        "h": 14.7,
        "species": "pine"
      },
      {
        "x": 49.4,
        "y": 261.9,
        "r": 3.2,
        "h": 16.7,
        "species": "pine"
      },
      {
        "x": -24.3,
        "y": 283.9,
        "r": 2.4,
        "h": 18.9,
        "species": "pine"
      },
      {
        "x": 48.9,
        "y": 284.3,
        "r": 2.3,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": -30.1,
        "y": 302.7,
        "r": 2.7,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": 40.1,
        "y": 300.6,
        "r": 3.8,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -23.8,
        "y": 320.6,
        "r": 3.3,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 43.1,
        "y": 321.8,
        "r": 2.3,
        "h": 18.7,
        "species": "pine"
      },
      {
        "x": -31.3,
        "y": 346.5,
        "r": 2.4,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": 44.6,
        "y": 348.8,
        "r": 4.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -20.4,
        "y": 358.3,
        "r": 2.9,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": 48.8,
        "y": 367.1,
        "r": 3.0,
        "h": 16.7,
        "species": "pine"
      },
      {
        "x": 43.0,
        "y": 385.8,
        "r": 3.1,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": -42.0,
        "y": 398.2,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 42.6,
        "y": 409.8,
        "r": 2.7,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": 53.6,
        "y": 35.3,
        "r": 2.6,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": -52.3,
        "y": 49.6,
        "r": 3.7,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 52.8,
        "y": 55.8,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -53.7,
        "y": 71.0,
        "r": 3.1,
        "h": 16.6,
        "species": "pine"
      },
      {
        "x": 48.5,
        "y": 78.2,
        "r": 3.3,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": -51.5,
        "y": 99.5,
        "r": 2.7,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": 51.1,
        "y": 94.4,
        "r": 3.0,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": -42.1,
        "y": 117.5,
        "r": 2.5,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": 51.2,
        "y": 113.1,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -54.0,
        "y": 130.6,
        "r": 3.3,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 46.6,
        "y": 132.4,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -39.1,
        "y": 154.2,
        "r": 2.6,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": 67.7,
        "y": 151.3,
        "r": 2.4,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": -28.7,
        "y": 175.5,
        "r": 3.2,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 63.8,
        "y": 176.0,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -26.8,
        "y": 404.7,
        "r": 3.9,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -17.3,
        "y": 413.7,
        "r": 3.3,
        "h": 17.2,
        "species": "pine"
      },
      {
        "x": -8.0,
        "y": 425.7,
        "r": 4.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 5.1,
        "y": 417.0,
        "r": 3.9,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 16.4,
        "y": 414.3,
        "r": 3.4,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": 26.2,
        "y": 405.6,
        "r": 3.9,
        "h": 13.7,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h11",
    "num": 11,
    "name": "DarkHorse Canyon",
    "par": 5,
    "yds": 577,
    "teeYardages": {
      "black": 577,
      "copper": 554,
      "blue": 546,
      "white": 537,
      "jade": 493
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 9,
    "windDirDeg": 18,
    "windLabel": "9 mph Helping",
    "windVecX": 0.31,
    "windVecY": 0.95,
    "stimp": 11.0,
    "dropZone": {
      "x": 56.0,
      "y": 182.0
    },
    "subtitle": "577y \u00b7 Signature #1 Handicap Par 5 \u00b7 Wooded Canyon Creek Ravine Left \u00b7 Towering Sierra Pines",
    "green": {
      "cx": 0,
      "cy": 577,
      "rx": 17.4,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -7.4,
        "cy": 561.5,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 27.5,
        "cy": 429.4,
        "rx": 7.5,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 56.0,
        "cy": 182.0,
        "rx": 15.5,
        "ry": 92.0
      },
      {
        "cx": 47.5,
        "cy": 332.0,
        "rx": 15.5,
        "ry": 92.0
      },
      {
        "cx": 12.4,
        "cy": 482.0,
        "rx": 20.0,
        "ry": 92.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -84.0,
        "xMax": -32.0,
        "yMin": 85.0,
        "yMax": 520.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 14.0,
      "greenElevFt": 22.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 5.0
    },
    "landmarks": [],
    "trees": [
      {
        "x": -63.7,
        "y": 301.2,
        "r": 3.0,
        "h": 17.1,
        "species": "pine"
      },
      {
        "x": -46.8,
        "y": 471.4,
        "r": 3.4,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -45.9,
        "y": 190.9,
        "r": 2.8,
        "h": 14.2,
        "species": "pine"
      },
      {
        "x": -81.9,
        "y": 453.4,
        "r": 3.3,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": -44.4,
        "y": 135.1,
        "r": 3.8,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -66.9,
        "y": 185.1,
        "r": 2.8,
        "h": 14.0,
        "species": "pine"
      },
      {
        "x": -48.0,
        "y": 350.9,
        "r": 2.6,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": -40.9,
        "y": 448.7,
        "r": 4.4,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -61.2,
        "y": 150.4,
        "r": 2.6,
        "h": 18.1,
        "species": "pine"
      },
      {
        "x": -58.2,
        "y": 184.8,
        "r": 4.3,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -68.7,
        "y": 321.9,
        "r": 3.0,
        "h": 16.6,
        "species": "pine"
      },
      {
        "x": -35.2,
        "y": 333.2,
        "r": 3.9,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -58.5,
        "y": 369.2,
        "r": 2.6,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": -56.6,
        "y": 313.4,
        "r": 2.4,
        "h": 18.9,
        "species": "pine"
      },
      {
        "x": -68.2,
        "y": 154.3,
        "r": 4.1,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -73.3,
        "y": 230.5,
        "r": 3.6,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -78.6,
        "y": 134.3,
        "r": 3.4,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": -35.1,
        "y": 441.6,
        "r": 2.4,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": -81.0,
        "y": 497.6,
        "r": 3.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -35.8,
        "y": 395.9,
        "r": 2.7,
        "h": 13.7,
        "species": "pine"
      },
      {
        "x": -34.1,
        "y": 514.5,
        "r": 3.3,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -77.7,
        "y": 91.4,
        "r": 2.7,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": -44.6,
        "y": 236.4,
        "r": 2.9,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": -80.4,
        "y": 464.3,
        "r": 2.9,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": -76.4,
        "y": 196.4,
        "r": 2.6,
        "h": 16.0,
        "species": "pine"
      },
      {
        "x": -43.3,
        "y": 335.2,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -73.4,
        "y": 257.1,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -56.4,
        "y": 295.5,
        "r": 2.4,
        "h": 18.1,
        "species": "pine"
      },
      {
        "x": -56.0,
        "y": 495.5,
        "r": 2.6,
        "h": 16.8,
        "species": "pine"
      },
      {
        "x": -35.6,
        "y": 217.0,
        "r": 4.0,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -80.5,
        "y": 158.1,
        "r": 2.8,
        "h": 16.3,
        "species": "pine"
      },
      {
        "x": -71.4,
        "y": 242.8,
        "r": 2.6,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": -37.2,
        "y": 295.2,
        "r": 3.2,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": -59.7,
        "y": 106.3,
        "r": 4.0,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -60.9,
        "y": 321.7,
        "r": 3.5,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -54.4,
        "y": 259.9,
        "r": 2.8,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": -75.3,
        "y": 273.1,
        "r": 4.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": -44.9,
        "y": 245.1,
        "r": 3.4,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -72.6,
        "y": 349.6,
        "r": 3.3,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -48.8,
        "y": 114.9,
        "r": 3.9,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": -29.7,
        "y": 28.6,
        "r": 4.4,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 39.7,
        "y": 23.9,
        "r": 2.6,
        "h": 16.3,
        "species": "pine"
      },
      {
        "x": -34.5,
        "y": 38.6,
        "r": 3.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 39.2,
        "y": 40.0,
        "r": 4.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -38.7,
        "y": 69.0,
        "r": 4.3,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 40.2,
        "y": 69.3,
        "r": 3.1,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 18.0,
        "y": 89.5,
        "r": 3.5,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 97.1,
        "y": 85.9,
        "r": 2.7,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": -31.1,
        "y": 596.5,
        "r": 3.0,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": -17.4,
        "y": 602.8,
        "r": 4.2,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -8.5,
        "y": 616.9,
        "r": 3.6,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 5.4,
        "y": 607.6,
        "r": 3.8,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 18.6,
        "y": 606.7,
        "r": 3.0,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 26.0,
        "y": 594.5,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h12",
    "num": 12,
    "name": "Pine Crest",
    "par": 4,
    "yds": 373,
    "teeYardages": {
      "black": 373,
      "copper": 373,
      "blue": 359,
      "white": 337,
      "jade": 258
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 45,
    "windLabel": "8 mph L\u2192R Help",
    "windVecX": 0.7,
    "windVecY": 0.71,
    "stimp": 11.0,
    "dropZone": {
      "x": -2.5,
      "y": 152.0
    },
    "subtitle": "373y \u00b7 Dry Uphill Ridge Par 4 (+16 ft) \u00b7 Surrounded by Ponderosa Pines & Heritage Oaks",
    "green": {
      "cx": 0,
      "cy": 373,
      "rx": 15.4,
      "ry": 14.3
    },
    "bunkers": [
      {
        "cx": -18.2,
        "cy": 356.8,
        "rx": 6.8,
        "ry": 7.8
      },
      {
        "cx": 14.6,
        "cy": 350.2,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -26.4,
        "cy": 235.5,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -2.5,
        "cy": 152.0,
        "rx": 22.4,
        "ry": 84.0
      },
      {
        "cx": 0.3,
        "cy": 282.0,
        "rx": 17.0,
        "ry": 84.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 10.0,
      "greenElevFt": 26.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.8
    },
    "landmarks": [],
    "trees": [
      {
        "x": -31.6,
        "y": 21.8,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": 38.8,
        "y": 27.6,
        "r": 3.2,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": -40.1,
        "y": 45.6,
        "r": 3.3,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 33.7,
        "y": 44.6,
        "r": 2.9,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": -37.9,
        "y": 60.0,
        "r": 3.6,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": 36.1,
        "y": 60.9,
        "r": 4.0,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -39.6,
        "y": 86.3,
        "r": 3.1,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 39.3,
        "y": 84.3,
        "r": 3.9,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -39.4,
        "y": 106.0,
        "r": 2.8,
        "h": 13.9,
        "species": "pine"
      },
      {
        "x": 38.4,
        "y": 100.1,
        "r": 3.1,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -43.0,
        "y": 126.7,
        "r": 3.0,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": 43.2,
        "y": 129.0,
        "r": 3.7,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": -37.5,
        "y": 143.1,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 36.0,
        "y": 148.9,
        "r": 3.2,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": -41.6,
        "y": 165.1,
        "r": 2.3,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": 39.9,
        "y": 169.1,
        "r": 2.4,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": -48.0,
        "y": 180.6,
        "r": 2.8,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": 44.2,
        "y": 180.0,
        "r": 3.4,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": -44.4,
        "y": 206.0,
        "r": 4.0,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 33.3,
        "y": 206.2,
        "r": 2.8,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": -46.4,
        "y": 224.9,
        "r": 2.7,
        "h": 18.8,
        "species": "pine"
      },
      {
        "x": 45.5,
        "y": 225.4,
        "r": 3.2,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": 38.5,
        "y": 241.7,
        "r": 2.8,
        "h": 14.9,
        "species": "pine"
      },
      {
        "x": -30.5,
        "y": 269.5,
        "r": 2.6,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": 43.4,
        "y": 264.0,
        "r": 3.3,
        "h": 16.3,
        "species": "pine"
      },
      {
        "x": -32.9,
        "y": 283.2,
        "r": 3.1,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 36.0,
        "y": 280.9,
        "r": 2.9,
        "h": 16.9,
        "species": "pine"
      },
      {
        "x": -42.0,
        "y": 299.8,
        "r": 3.0,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 43.2,
        "y": 305.7,
        "r": 2.4,
        "h": 18.0,
        "species": "pine"
      },
      {
        "x": -37.9,
        "y": 319.8,
        "r": 3.3,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 39.8,
        "y": 328.2,
        "r": 4.1,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -31.1,
        "y": 347.1,
        "r": 2.6,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": 36.3,
        "y": 349.0,
        "r": 3.1,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": -38.5,
        "y": 362.4,
        "r": 3.1,
        "h": 13.9,
        "species": "pine"
      },
      {
        "x": 32.6,
        "y": 368.7,
        "r": 3.3,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": -31.6,
        "y": 387.4,
        "r": 2.9,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": 38.6,
        "y": 384.1,
        "r": 2.4,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": -49.1,
        "y": 34.2,
        "r": 3.1,
        "h": 17.7,
        "species": "pine"
      },
      {
        "x": 43.9,
        "y": 33.5,
        "r": 3.7,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": -46.1,
        "y": 58.0,
        "r": 2.4,
        "h": 18.1,
        "species": "pine"
      },
      {
        "x": 51.9,
        "y": 48.6,
        "r": 2.9,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": -60.2,
        "y": 69.5,
        "r": 4.1,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 52.9,
        "y": 79.5,
        "r": 3.6,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -60.4,
        "y": 89.7,
        "r": 4.2,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 50.9,
        "y": 92.7,
        "r": 3.2,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -59.3,
        "y": 117.0,
        "r": 2.8,
        "h": 18.9,
        "species": "pine"
      },
      {
        "x": 49.0,
        "y": 113.5,
        "r": 2.8,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": -52.1,
        "y": 131.4,
        "r": 3.8,
        "h": 13.2,
        "species": "valley_oak"
      },
      {
        "x": 57.4,
        "y": 135.3,
        "r": 3.6,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -19.6,
        "y": 402.0,
        "r": 2.5,
        "h": 18.5,
        "species": "pine"
      },
      {
        "x": -6.0,
        "y": 401.0,
        "r": 3.2,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": 6.1,
        "y": 407.6,
        "r": 4.4,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 16.7,
        "y": 399.8,
        "r": 3.0,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": 25.2,
        "y": 390.0,
        "r": 2.8,
        "h": 14.2,
        "species": "pine"
      }
    ]
  },
  {
    "id": "dh_h13",
    "num": 13,
    "name": "Foothill Needle",
    "par": 3,
    "yds": 184,
    "teeYardages": {
      "black": 184,
      "copper": 163,
      "blue": 142,
      "white": 137,
      "jade": 109
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 73,
    "windLabel": "8 mph L\u2192R",
    "windVecX": 0.96,
    "windVecY": 0.3,
    "stimp": 11.0,
    "dropZone": {
      "x": 0.0,
      "y": 151.5
    },
    "subtitle": "184y \u00b7 Dry Elevated Tee Par 3 (-14 ft) \u00b7 Deep Foster Bunkers & Pine Skyline",
    "green": {
      "cx": 0,
      "cy": 184,
      "rx": 14.2,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -11.0,
        "cy": 168.0,
        "rx": 6.2,
        "ry": 7.8
      },
      {
        "cx": 18.1,
        "cy": 173.9,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 151.5,
        "rx": 16.2,
        "ry": 18.8
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 22.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -42.4,
        "y": 19.6,
        "r": 3.0,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": 37.8,
        "y": 26.5,
        "r": 3.3,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": -40.1,
        "y": 34.3,
        "r": 4.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 37.8,
        "y": 37.1,
        "r": 3.2,
        "h": 12.1,
        "species": "valley_oak"
      },
      {
        "x": -33.5,
        "y": 52.6,
        "r": 3.4,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": 32.4,
        "y": 53.2,
        "r": 4.3,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": -38.0,
        "y": 75.2,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 31.2,
        "y": 68.5,
        "r": 3.5,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": -41.4,
        "y": 84.1,
        "r": 3.8,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 34.6,
        "y": 83.4,
        "r": 2.5,
        "h": 16.6,
        "species": "pine"
      },
      {
        "x": -36.8,
        "y": 108.8,
        "r": 2.9,
        "h": 14.3,
        "species": "pine"
      },
      {
        "x": 37.5,
        "y": 101.1,
        "r": 3.5,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 38.7,
        "y": 117.3,
        "r": 4.4,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": -34.1,
        "y": 132.2,
        "r": 2.6,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 31.5,
        "y": 133.1,
        "r": 4.2,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -32.0,
        "y": 154.3,
        "r": 2.8,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": 35.9,
        "y": 157.5,
        "r": 3.1,
        "h": 16.3,
        "species": "pine"
      },
      {
        "x": -38.9,
        "y": 172.7,
        "r": 4.4,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 34.8,
        "y": 167.7,
        "r": 3.2,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -43.2,
        "y": 184.1,
        "r": 3.4,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 43.2,
        "y": 184.3,
        "r": 4.1,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -35.8,
        "y": 197.9,
        "r": 3.0,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 41.0,
        "y": 194.6,
        "r": 3.3,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": -54.9,
        "y": 32.5,
        "r": 3.1,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": 52.6,
        "y": 36.9,
        "r": 2.8,
        "h": 16.6,
        "species": "pine"
      },
      {
        "x": -51.0,
        "y": 55.8,
        "r": 3.8,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 50.4,
        "y": 51.1,
        "r": 3.9,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 52.6,
        "y": 70.1,
        "r": 3.2,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": -51.4,
        "y": 79.1,
        "r": 3.3,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": 48.4,
        "y": 76.9,
        "r": 4.0,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": -42.1,
        "y": 99.4,
        "r": 2.4,
        "h": 15.4,
        "species": "pine"
      },
      {
        "x": 51.7,
        "y": 93.2,
        "r": 2.9,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": -16.1,
        "y": 207.8,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -7.4,
        "y": 219.0,
        "r": 3.1,
        "h": 15.4,
        "species": "pine"
      },
      {
        "x": 6.7,
        "y": 221.8,
        "r": 2.5,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 19.9,
        "y": 215.9,
        "r": 3.5,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": 26.3,
        "y": 201.7,
        "r": 4.0,
        "h": 12.1,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h14",
    "num": 14,
    "name": "Drivable Bluff",
    "par": 4,
    "yds": 304,
    "teeYardages": {
      "black": 304,
      "copper": 287,
      "blue": 277,
      "white": 264,
      "jade": 216
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 7,
    "windDirDeg": 306,
    "windLabel": "7 mph R\u2192L",
    "windVecX": -0.81,
    "windVecY": 0.58,
    "stimp": 11.0,
    "dropZone": {
      "x": -13.8,
      "y": 147.0
    },
    "subtitle": "304y \u00b7 Signature Risk-Reward Short Par 4 \u00b7 Wooded Canyon Ravine Left \u00b7 Bunkered Green",
    "green": {
      "cx": 0,
      "cy": 304,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -14.8,
        "cy": 304.7,
        "rx": 5.4,
        "ry": 7.8
      },
      {
        "cx": -6.9,
        "cy": 231.5,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -13.8,
        "cy": 147.0,
        "rx": 17.0,
        "ry": 59.0
      },
      {
        "cx": -9.3,
        "cy": 232.0,
        "rx": 23.0,
        "ry": 64.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": -78.0,
        "xMax": -33.8,
        "yMin": 55.0,
        "yMax": 270.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 18.0,
      "greenElevFt": 12.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.4
    },
    "landmarks": [
      {
        "id": "dh_h14_home_1",
        "type": "house",
        "x": 58.0,
        "y": 140.0,
        "w": 12.0,
        "d": 10.0,
        "h": 6.2,
        "rotDeg": -90,
        "wallColor": "#d9ccb8",
        "roofColor": "#594132"
      },
      {
        "id": "dh_h14_home_2",
        "type": "house",
        "x": 58.0,
        "y": 245.0,
        "w": 12.0,
        "d": 10.0,
        "h": 6.2,
        "rotDeg": -90,
        "wallColor": "#cfc2ad",
        "roofColor": "#4f3a2c"
      }
    ],
    "trees": [
      {
        "x": -48.3,
        "y": 256.8,
        "r": 2.5,
        "h": 15.3,
        "species": "pine"
      },
      {
        "x": -55.1,
        "y": 187.6,
        "r": 3.1,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": -45.3,
        "y": 144.9,
        "r": 2.9,
        "h": 17.8,
        "species": "pine"
      },
      {
        "x": -40.3,
        "y": 259.8,
        "r": 4.1,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": -54.2,
        "y": 113.0,
        "r": 3.2,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -69.8,
        "y": 116.2,
        "r": 3.3,
        "h": 10.4,
        "species": "valley_oak"
      },
      {
        "x": -73.9,
        "y": 236.4,
        "r": 3.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -45.5,
        "y": 246.6,
        "r": 3.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -53.5,
        "y": 203.3,
        "r": 3.1,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": -64.1,
        "y": 69.8,
        "r": 2.6,
        "h": 14.3,
        "species": "pine"
      },
      {
        "x": -50.3,
        "y": 73.0,
        "r": 2.8,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": -75.6,
        "y": 105.3,
        "r": 2.3,
        "h": 18.8,
        "species": "pine"
      },
      {
        "x": -46.4,
        "y": 111.2,
        "r": 4.0,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": -36.8,
        "y": 106.8,
        "r": 2.7,
        "h": 16.0,
        "species": "pine"
      },
      {
        "x": -65.9,
        "y": 159.7,
        "r": 2.6,
        "h": 14.0,
        "species": "pine"
      },
      {
        "x": -41.7,
        "y": 125.4,
        "r": 2.4,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": -54.1,
        "y": 148.9,
        "r": 2.9,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": -39.4,
        "y": 226.5,
        "r": 3.6,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": -50.9,
        "y": 226.7,
        "r": 4.0,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -46.4,
        "y": 179.3,
        "r": 3.8,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": -44.2,
        "y": 190.8,
        "r": 2.7,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": -44.1,
        "y": 207.8,
        "r": 2.3,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": -44.0,
        "y": 79.8,
        "r": 3.2,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": -36.3,
        "y": 181.1,
        "r": 3.0,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": -54.6,
        "y": 176.0,
        "r": 3.1,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": -43.5,
        "y": 63.3,
        "r": 2.4,
        "h": 16.1,
        "species": "pine"
      },
      {
        "x": -75.3,
        "y": 161.1,
        "r": 3.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": -59.6,
        "y": 254.3,
        "r": 2.6,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": -37.4,
        "y": 168.5,
        "r": 4.2,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -56.4,
        "y": 68.1,
        "r": 3.3,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": -49.5,
        "y": 95.3,
        "r": 3.3,
        "h": 17.2,
        "species": "pine"
      },
      {
        "x": -75.0,
        "y": 75.0,
        "r": 4.0,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -55.6,
        "y": 217.0,
        "r": 2.7,
        "h": 15.4,
        "species": "pine"
      },
      {
        "x": -61.4,
        "y": 181.1,
        "r": 3.2,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": -69.9,
        "y": 257.1,
        "r": 3.0,
        "h": 18.9,
        "species": "pine"
      },
      {
        "x": -62.5,
        "y": 140.0,
        "r": 4.3,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -50.3,
        "y": 120.7,
        "r": 2.6,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": -70.0,
        "y": 223.7,
        "r": 3.5,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": -42.7,
        "y": 26.3,
        "r": 3.1,
        "h": 17.1,
        "species": "pine"
      },
      {
        "x": 39.8,
        "y": 28.9,
        "r": 2.6,
        "h": 15.5,
        "species": "pine"
      },
      {
        "x": -33.4,
        "y": 38.0,
        "r": 2.4,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": 34.8,
        "y": 47.5,
        "r": 2.9,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": 42.1,
        "y": 58.8,
        "r": 3.7,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": 23.5,
        "y": 89.1,
        "r": 3.4,
        "h": 14.3,
        "species": "pine"
      },
      {
        "x": -52.2,
        "y": 104.7,
        "r": 4.3,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 23.6,
        "y": 101.3,
        "r": 3.8,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": -53.2,
        "y": 129.5,
        "r": 2.5,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 23.1,
        "y": 125.7,
        "r": 2.7,
        "h": 15.3,
        "species": "pine"
      },
      {
        "x": -25.5,
        "y": 319.9,
        "r": 4.4,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -19.0,
        "y": 332.2,
        "r": 2.6,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": -6.0,
        "y": 332.3,
        "r": 2.5,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 6.2,
        "y": 339.3,
        "r": 4.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 20.4,
        "y": 336.7,
        "r": 2.6,
        "h": 14.9,
        "species": "pine"
      },
      {
        "x": 27.5,
        "y": 322.5,
        "r": 2.8,
        "h": 18.0,
        "species": "pine"
      }
    ]
  },
  {
    "id": "dh_h15",
    "num": 15,
    "name": "Ponderosa Alley",
    "par": 4,
    "yds": 446,
    "teeYardages": {
      "black": 446,
      "copper": 417,
      "blue": 383,
      "white": 361,
      "jade": 322
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 221,
    "windLabel": "8 mph Into",
    "windVecX": -0.65,
    "windVecY": -0.76,
    "stimp": 11.0,
    "dropZone": {
      "x": -31.3,
      "y": 187.0
    },
    "subtitle": "446y \u00b7 Rugged Sierra Par 4 \u00b7 Wooded Ravine Right \u00b7 Dense Oak & Pine Corridor",
    "green": {
      "cx": 0,
      "cy": 446,
      "rx": 14.2,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": -18.5,
        "cy": 432.8,
        "rx": 6.8,
        "ry": 7.8
      },
      {
        "cx": -35.2,
        "cy": 398.0,
        "rx": 6.5,
        "ry": 6.6
      },
      {
        "cx": -20.7,
        "cy": 275.0,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": -31.3,
        "cy": 187.0,
        "rx": 17.8,
        "ry": 92.0
      },
      {
        "cx": -28.9,
        "cy": 342.0,
        "rx": 15.9,
        "ry": 92.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [
      {
        "xMin": 30.0,
        "xMax": 80.0,
        "yMin": 75.0,
        "yMax": 405.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 20.0,
      "greenElevFt": 10.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": 53.0,
        "y": 326.0,
        "r": 4.0,
        "h": 10.5,
        "species": "valley_oak"
      },
      {
        "x": 52.7,
        "y": 249.2,
        "r": 3.8,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 67.3,
        "y": 340.4,
        "r": 2.6,
        "h": 17.2,
        "species": "pine"
      },
      {
        "x": 40.5,
        "y": 293.7,
        "r": 2.8,
        "h": 15.3,
        "species": "pine"
      },
      {
        "x": 68.6,
        "y": 180.3,
        "r": 3.0,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 36.7,
        "y": 174.2,
        "r": 2.8,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": 55.0,
        "y": 379.9,
        "r": 3.6,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 50.1,
        "y": 267.8,
        "r": 4.0,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 44.3,
        "y": 145.1,
        "r": 3.3,
        "h": 17.8,
        "species": "pine"
      },
      {
        "x": 42.6,
        "y": 78.7,
        "r": 3.6,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 67.0,
        "y": 159.3,
        "r": 2.8,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": 40.0,
        "y": 386.5,
        "r": 2.4,
        "h": 16.8,
        "species": "pine"
      },
      {
        "x": 57.8,
        "y": 313.3,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 52.7,
        "y": 98.0,
        "r": 3.4,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 47.7,
        "y": 368.7,
        "r": 3.1,
        "h": 18.7,
        "species": "pine"
      },
      {
        "x": 59.7,
        "y": 300.3,
        "r": 3.4,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": 69.8,
        "y": 248.0,
        "r": 4.3,
        "h": 11.0,
        "species": "valley_oak"
      },
      {
        "x": 52.5,
        "y": 143.3,
        "r": 3.1,
        "h": 15.4,
        "species": "pine"
      },
      {
        "x": 75.1,
        "y": 341.3,
        "r": 4.3,
        "h": 12.5,
        "species": "valley_oak"
      },
      {
        "x": 61.0,
        "y": 277.5,
        "r": 3.8,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": 40.3,
        "y": 348.0,
        "r": 2.8,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": 50.8,
        "y": 160.4,
        "r": 3.6,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 41.6,
        "y": 252.2,
        "r": 4.1,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 68.9,
        "y": 146.9,
        "r": 3.0,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": 56.9,
        "y": 152.6,
        "r": 3.9,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 60.0,
        "y": 103.2,
        "r": 2.9,
        "h": 13.8,
        "species": "pine"
      },
      {
        "x": 65.8,
        "y": 318.8,
        "r": 2.4,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": 57.8,
        "y": 237.6,
        "r": 3.2,
        "h": 14.0,
        "species": "pine"
      },
      {
        "x": 70.9,
        "y": 137.3,
        "r": 3.6,
        "h": 11.1,
        "species": "valley_oak"
      },
      {
        "x": 33.6,
        "y": 246.8,
        "r": 3.1,
        "h": 14.0,
        "species": "pine"
      },
      {
        "x": 37.7,
        "y": 358.7,
        "r": 3.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 74.6,
        "y": 292.8,
        "r": 4.3,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 46.9,
        "y": 392.7,
        "r": 2.8,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 76.2,
        "y": 207.5,
        "r": 3.1,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": 59.0,
        "y": 81.0,
        "r": 2.8,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": 36.7,
        "y": 105.7,
        "r": 2.5,
        "h": 17.8,
        "species": "pine"
      },
      {
        "x": 66.4,
        "y": 211.1,
        "r": 3.2,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": -33.7,
        "y": 21.5,
        "r": 3.3,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": 38.6,
        "y": 26.7,
        "r": 3.2,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": -32.2,
        "y": 42.7,
        "r": 4.0,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 30.7,
        "y": 42.6,
        "r": 2.7,
        "h": 18.7,
        "species": "pine"
      },
      {
        "x": -35.2,
        "y": 63.6,
        "r": 4.3,
        "h": 13.3,
        "species": "valley_oak"
      },
      {
        "x": 36.2,
        "y": 68.2,
        "r": 2.5,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": -30.6,
        "y": 85.8,
        "r": 2.5,
        "h": 16.9,
        "species": "pine"
      },
      {
        "x": 34.1,
        "y": 80.7,
        "r": 2.7,
        "h": 13.8,
        "species": "pine"
      },
      {
        "x": -69.6,
        "y": 99.6,
        "r": 3.8,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": -68.3,
        "y": 129.8,
        "r": 3.2,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": -62.3,
        "y": 143.8,
        "r": 3.7,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 1.1,
        "y": 139.2,
        "r": 4.2,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": -29.6,
        "y": 464.5,
        "r": 3.5,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -19.3,
        "y": 474.6,
        "r": 2.5,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": -8.0,
        "y": 483.7,
        "r": 2.6,
        "h": 18.3,
        "species": "pine"
      },
      {
        "x": 5.5,
        "y": 477.0,
        "r": 3.1,
        "h": 14.0,
        "species": "pine"
      },
      {
        "x": 19.4,
        "y": 477.0,
        "r": 3.7,
        "h": 11.3,
        "species": "valley_oak"
      },
      {
        "x": 26.2,
        "y": 463.7,
        "r": 3.4,
        "h": 12.1,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h16",
    "num": 16,
    "name": "High Sierra Drop",
    "par": 3,
    "yds": 175,
    "teeYardages": {
      "black": 175,
      "copper": 172,
      "blue": 160,
      "white": 148,
      "jade": 110
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 281,
    "windLabel": "8 mph R\u2192L",
    "windVecX": -0.98,
    "windVecY": 0.19,
    "stimp": 11.0,
    "dropZone": {
      "x": 0.0,
      "y": 142.5
    },
    "subtitle": "175y \u00b7 Dry Downhill Par 3 (-20 ft) \u00b7 Framed by Giant Pines & Valley Oaks",
    "green": {
      "cx": 0,
      "cy": 175,
      "rx": 12.4,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 17.2,
        "cy": 175.6,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": -10.3,
        "cy": 131.2,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 0,
        "cy": 142.5,
        "rx": 14.4,
        "ry": 18.8
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 26.0,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "landmarks": [],
    "trees": [
      {
        "x": -32.7,
        "y": 25.0,
        "r": 3.3,
        "h": 10.1,
        "species": "valley_oak"
      },
      {
        "x": 34.8,
        "y": 23.2,
        "r": 3.5,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": -40.3,
        "y": 36.4,
        "r": 4.3,
        "h": 12.0,
        "species": "valley_oak"
      },
      {
        "x": 36.2,
        "y": 38.4,
        "r": 2.4,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": -30.2,
        "y": 54.4,
        "r": 4.2,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": 30.2,
        "y": 53.8,
        "r": 3.0,
        "h": 16.7,
        "species": "pine"
      },
      {
        "x": -42.8,
        "y": 66.1,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 29.9,
        "y": 69.3,
        "r": 3.5,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -43.2,
        "y": 90.7,
        "r": 3.1,
        "h": 9.7,
        "species": "valley_oak"
      },
      {
        "x": 31.8,
        "y": 93.4,
        "r": 2.9,
        "h": 15.3,
        "species": "pine"
      },
      {
        "x": -41.9,
        "y": 103.2,
        "r": 2.7,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 43.1,
        "y": 101.5,
        "r": 3.4,
        "h": 18.7,
        "species": "pine"
      },
      {
        "x": -30.6,
        "y": 119.9,
        "r": 3.3,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 32.0,
        "y": 119.4,
        "r": 2.7,
        "h": 16.0,
        "species": "pine"
      },
      {
        "x": -34.5,
        "y": 134.0,
        "r": 3.3,
        "h": 16.9,
        "species": "pine"
      },
      {
        "x": 42.9,
        "y": 133.3,
        "r": 2.9,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": -36.6,
        "y": 153.5,
        "r": 3.6,
        "h": 11.6,
        "species": "valley_oak"
      },
      {
        "x": 33.9,
        "y": 152.6,
        "r": 3.0,
        "h": 14.1,
        "species": "pine"
      },
      {
        "x": -35.3,
        "y": 168.3,
        "r": 3.9,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": 36.2,
        "y": 168.8,
        "r": 3.0,
        "h": 16.5,
        "species": "pine"
      },
      {
        "x": -32.5,
        "y": 188.8,
        "r": 4.4,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 34.0,
        "y": 178.4,
        "r": 3.1,
        "h": 18.1,
        "species": "pine"
      },
      {
        "x": -53.3,
        "y": 33.3,
        "r": 2.6,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": -50.9,
        "y": 51.6,
        "r": 2.4,
        "h": 13.6,
        "species": "pine"
      },
      {
        "x": 46.6,
        "y": 49.7,
        "r": 3.3,
        "h": 12.7,
        "species": "valley_oak"
      },
      {
        "x": 46.6,
        "y": 71.9,
        "r": 2.7,
        "h": 16.9,
        "species": "pine"
      },
      {
        "x": -47.3,
        "y": 77.0,
        "r": 2.7,
        "h": 13.8,
        "species": "pine"
      },
      {
        "x": 51.9,
        "y": 80.5,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -45.7,
        "y": 118.4,
        "r": 4.2,
        "h": 12.2,
        "species": "valley_oak"
      },
      {
        "x": 53.9,
        "y": 114.2,
        "r": 2.4,
        "h": 13.5,
        "species": "pine"
      },
      {
        "x": -42.5,
        "y": 132.7,
        "r": 2.9,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": -52.0,
        "y": 145.9,
        "r": 3.2,
        "h": 17.6,
        "species": "pine"
      },
      {
        "x": 50.6,
        "y": 146.5,
        "r": 3.9,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -17.9,
        "y": 201.6,
        "r": 3.5,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": -8.4,
        "y": 214.4,
        "r": 3.9,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 5.5,
        "y": 206.3,
        "r": 2.5,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": 16.9,
        "y": 202.1,
        "r": 3.0,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 29.4,
        "y": 194.8,
        "r": 3.8,
        "h": 10.1,
        "species": "valley_oak"
      }
    ]
  },
  {
    "id": "dh_h17",
    "num": 17,
    "name": "Saddleback",
    "par": 4,
    "yds": 440,
    "teeYardages": {
      "black": 440,
      "copper": 420,
      "blue": 409,
      "white": 393,
      "jade": 291
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 248,
    "windLabel": "8 mph R\u2192L",
    "windVecX": -0.92,
    "windVecY": -0.38,
    "stimp": 11.0,
    "dropZone": {
      "x": 25.2,
      "y": 227.0
    },
    "subtitle": "440y \u00b7 Dry Penultimate Par 4 \u00b7 Rolling Sierra Saddle \u00b7 Strategic Cross-Bunkers",
    "green": {
      "cx": 0,
      "cy": 440,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 16.9,
        "cy": 435.7,
        "rx": 6.6,
        "ry": 7.8
      },
      {
        "cx": -14.5,
        "cy": 429.9,
        "rx": 5.0,
        "ry": 7.8
      },
      {
        "cx": 7.4,
        "cy": 401.1,
        "rx": 8.2,
        "ry": 7.8
      },
      {
        "cx": 16.7,
        "cy": 239.2,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 25.2,
        "cy": 227.0,
        "rx": 21.9,
        "ry": 79.0
      },
      {
        "cx": 14.3,
        "cy": 352.0,
        "rx": 22.1,
        "ry": 84.0
      }
    ],
    "waterType": "none",
    "waterZone": null,
    "waterZones": [],
    "nativeZones": [],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 18.0,
      "greenElevFt": 14.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.4
    },
    "landmarks": [
      {
        "id": "dh_h17_fence_r",
        "type": "fence",
        "x1": 52.0,
        "y1": 80.0,
        "x2": 52.0,
        "y2": 395.0,
        "h": 1.6
      },
      {
        "id": "dh_h17_home_1",
        "type": "house",
        "x": 62.0,
        "y": 175.0,
        "w": 12.0,
        "d": 10.0,
        "h": 6.2,
        "rotDeg": -90,
        "wallColor": "#d8cbb7",
        "roofColor": "#584031"
      },
      {
        "id": "dh_h17_home_2",
        "type": "house",
        "x": 62.0,
        "y": 325.0,
        "w": 12.0,
        "d": 10.0,
        "h": 6.2,
        "rotDeg": -90,
        "wallColor": "#cebfa9",
        "roofColor": "#4e392b"
      }
    ],
    "trees": [
      {
        "x": -43.4,
        "y": 22.8,
        "r": 3.1,
        "h": 13.5,
        "species": "pine"
      },
      {
        "x": 33.8,
        "y": 22.2,
        "r": 2.5,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": -40.3,
        "y": 45.1,
        "r": 3.9,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 40.4,
        "y": 38.9,
        "r": 3.1,
        "h": 13.9,
        "species": "pine"
      },
      {
        "x": -33.7,
        "y": 63.0,
        "r": 4.0,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": 43.4,
        "y": 62.0,
        "r": 3.3,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": -35.0,
        "y": 79.1,
        "r": 2.4,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": 38.7,
        "y": 89.5,
        "r": 3.1,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -39.1,
        "y": 100.9,
        "r": 2.5,
        "h": 15.0,
        "species": "pine"
      },
      {
        "x": 30.9,
        "y": 108.7,
        "r": 3.1,
        "h": 18.6,
        "species": "pine"
      },
      {
        "x": -29.5,
        "y": 125.3,
        "r": 2.7,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": 40.3,
        "y": 125.7,
        "r": 3.2,
        "h": 15.1,
        "species": "pine"
      },
      {
        "x": -17.5,
        "y": 141.1,
        "r": 3.3,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 72.4,
        "y": 148.0,
        "r": 3.6,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -14.4,
        "y": 167.2,
        "r": 3.2,
        "h": 10.9,
        "species": "valley_oak"
      },
      {
        "x": -21.5,
        "y": 180.6,
        "r": 2.5,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": 71.0,
        "y": 188.5,
        "r": 3.3,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -18.0,
        "y": 204.3,
        "r": 4.3,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 63.5,
        "y": 202.7,
        "r": 3.8,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -13.2,
        "y": 226.7,
        "r": 3.2,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": 65.0,
        "y": 219.7,
        "r": 3.2,
        "h": 12.3,
        "species": "valley_oak"
      },
      {
        "x": -14.3,
        "y": 240.2,
        "r": 3.4,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 68.0,
        "y": 238.3,
        "r": 3.9,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -17.7,
        "y": 258.6,
        "r": 2.9,
        "h": 16.9,
        "species": "pine"
      },
      {
        "x": 63.2,
        "y": 266.7,
        "r": 4.1,
        "h": 12.9,
        "species": "valley_oak"
      },
      {
        "x": -16.2,
        "y": 280.1,
        "r": 2.8,
        "h": 17.8,
        "species": "pine"
      },
      {
        "x": 67.7,
        "y": 289.7,
        "r": 3.3,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": -22.7,
        "y": 298.3,
        "r": 2.9,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": 66.3,
        "y": 305.8,
        "r": 3.3,
        "h": 16.8,
        "species": "pine"
      },
      {
        "x": -22.5,
        "y": 328.6,
        "r": 3.9,
        "h": 11.7,
        "species": "valley_oak"
      },
      {
        "x": -29.5,
        "y": 339.1,
        "r": 3.4,
        "h": 17.3,
        "species": "pine"
      },
      {
        "x": -20.5,
        "y": 369.5,
        "r": 2.9,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": -29.6,
        "y": 379.6,
        "r": 2.5,
        "h": 18.8,
        "species": "pine"
      },
      {
        "x": 56.8,
        "y": 384.7,
        "r": 2.6,
        "h": 14.5,
        "species": "pine"
      },
      {
        "x": -24.4,
        "y": 403.2,
        "r": 3.9,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": 57.5,
        "y": 408.1,
        "r": 3.2,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": -23.5,
        "y": 426.8,
        "r": 4.0,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 51.7,
        "y": 429.8,
        "r": 2.8,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": -29.8,
        "y": 447.8,
        "r": 2.4,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": 40.7,
        "y": 440.3,
        "r": 4.2,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": -38.8,
        "y": 466.6,
        "r": 4.4,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 34.4,
        "y": 466.0,
        "r": 3.9,
        "h": 10.7,
        "species": "valley_oak"
      },
      {
        "x": -46.4,
        "y": 38.8,
        "r": 2.6,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": -48.8,
        "y": 52.2,
        "r": 3.9,
        "h": 11.4,
        "species": "valley_oak"
      },
      {
        "x": 48.8,
        "y": 56.4,
        "r": 3.2,
        "h": 11.9,
        "species": "valley_oak"
      },
      {
        "x": -43.8,
        "y": 76.1,
        "r": 2.3,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": -51.7,
        "y": 98.6,
        "r": 4.1,
        "h": 10.3,
        "species": "valley_oak"
      },
      {
        "x": -52.3,
        "y": 108.3,
        "r": 2.9,
        "h": 13.7,
        "species": "pine"
      },
      {
        "x": 45.9,
        "y": 110.1,
        "r": 3.0,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": -32.8,
        "y": 460.5,
        "r": 2.8,
        "h": 16.2,
        "species": "pine"
      },
      {
        "x": -16.3,
        "y": 464.1,
        "r": 3.5,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": -7.9,
        "y": 477.2,
        "r": 3.8,
        "h": 11.2,
        "species": "valley_oak"
      },
      {
        "x": 5.9,
        "y": 473.5,
        "r": 3.1,
        "h": 13.9,
        "species": "pine"
      },
      {
        "x": 20.7,
        "y": 473.1,
        "r": 3.5,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 26.0,
        "y": 457.5,
        "r": 2.9,
        "h": 15.4,
        "species": "pine"
      }
    ]
  },
  {
    "id": "dh_h18",
    "num": 18,
    "name": "DarkHorse Home",
    "par": 5,
    "yds": 517,
    "teeYardages": {
      "black": 517,
      "copper": 489,
      "blue": 468,
      "white": 444,
      "jade": 376
    },
    "altitudeFt": 1788,
    "theme": "sonoma_oak",
    "windMph": 8,
    "windDirDeg": 168,
    "windLabel": "8 mph Into",
    "windVecX": 0.21,
    "windVecY": -0.98,
    "stimp": 11.0,
    "dropZone": {
      "x": 56.0,
      "y": 187.0
    },
    "subtitle": "517y \u00b7 Dramatic Finishing Par 5 \u00b7 Creek Ravine & Pond Right \u00b7 Uphill Finish to DarkHorse Clubhouse",
    "green": {
      "cx": 0,
      "cy": 517,
      "rx": 12.0,
      "ry": 16.5
    },
    "bunkers": [
      {
        "cx": 13.8,
        "cy": 506.0,
        "rx": 5.6,
        "ry": 7.8
      },
      {
        "cx": -15.4,
        "cy": 513.2,
        "rx": 6.7,
        "ry": 7.8
      },
      {
        "cx": -4.1,
        "cy": 464.3,
        "rx": 7.4,
        "ry": 7.8
      },
      {
        "cx": 46.7,
        "cy": 416.1,
        "rx": 8.2,
        "ry": 7.8
      }
    ],
    "fairways": [
      {
        "cx": 56.0,
        "cy": 187.0,
        "rx": 15.5,
        "ry": 69.0
      },
      {
        "cx": 56.0,
        "cy": 292.0,
        "rx": 15.5,
        "ry": 74.0
      },
      {
        "cx": 29.5,
        "cy": 422.0,
        "rx": 15.5,
        "ry": 92.0
      }
    ],
    "waterType": "creek",
    "waterZone": {
      "xMin": 2.6,
      "xMax": 12.2,
      "yMin": 377.5,
      "yMax": 453.4
    },
    "waterZones": [
      {
        "xMin": 2.6,
        "xMax": 12.2,
        "yMin": 377.5,
        "yMax": 453.4
      },
      {
        "xMin": 14.6,
        "xMax": 24.3,
        "yMin": 515.8,
        "yMax": 533.0
      }
    ],
    "nativeZones": [
      {
        "xMin": 56.3,
        "xMax": 84.0,
        "yMin": 367.5,
        "yMax": 465.0,
        "kind": "riparian_creek"
      }
    ],
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 12.0,
      "greenElevFt": 26.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 4.8
    },
    "landmarks": [
      {
        "id": "dh_h18_clubhouse",
        "type": "clubhouse",
        "x": -36.0,
        "y": 552.0,
        "w": 26.0,
        "d": 15.0,
        "h": 9.8,
        "rotDeg": 18,
        "label": "DarkHorse Clubhouse"
      },
      {
        "id": "dh_h18_fence_l",
        "type": "fence",
        "x1": -48.0,
        "y1": 85.0,
        "x2": -48.0,
        "y2": 465.0,
        "h": 1.6
      }
    ],
    "trees": [
      {
        "x": 76.4,
        "y": 389.5,
        "r": 2.6,
        "h": 18.4,
        "species": "pine"
      },
      {
        "x": 63.9,
        "y": 393.4,
        "r": 2.3,
        "h": 16.7,
        "species": "pine"
      },
      {
        "x": 76.7,
        "y": 461.4,
        "r": 2.7,
        "h": 15.4,
        "species": "pine"
      },
      {
        "x": 60.0,
        "y": 442.0,
        "r": 3.5,
        "h": 13.5,
        "species": "valley_oak"
      },
      {
        "x": 71.4,
        "y": 413.5,
        "r": 3.8,
        "h": 10.0,
        "species": "valley_oak"
      },
      {
        "x": 80.6,
        "y": 402.4,
        "r": 3.2,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": 66.9,
        "y": 448.6,
        "r": 2.6,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": 77.2,
        "y": 439.4,
        "r": 2.7,
        "h": 17.7,
        "species": "pine"
      },
      {
        "x": 70.3,
        "y": 372.3,
        "r": 3.8,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": 70.5,
        "y": 381.2,
        "r": 3.2,
        "h": 10.8,
        "species": "valley_oak"
      },
      {
        "x": 72.6,
        "y": 423.2,
        "r": 3.2,
        "h": 12.6,
        "species": "valley_oak"
      },
      {
        "x": 59.0,
        "y": 375.4,
        "r": 2.4,
        "h": 17.0,
        "species": "pine"
      },
      {
        "x": 63.5,
        "y": 421.8,
        "r": 3.0,
        "h": 15.6,
        "species": "pine"
      },
      {
        "x": 63.0,
        "y": 432.7,
        "r": 3.4,
        "h": 17.2,
        "species": "pine"
      },
      {
        "x": 78.5,
        "y": 377.7,
        "r": 4.2,
        "h": 13.4,
        "species": "valley_oak"
      },
      {
        "x": -30.2,
        "y": 20.9,
        "r": 3.6,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": 34.8,
        "y": 29.5,
        "r": 2.4,
        "h": 16.4,
        "species": "pine"
      },
      {
        "x": -39.0,
        "y": 44.1,
        "r": 3.2,
        "h": 15.4,
        "species": "pine"
      },
      {
        "x": 36.5,
        "y": 38.8,
        "r": 3.4,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": -29.7,
        "y": 60.9,
        "r": 3.0,
        "h": 13.8,
        "species": "pine"
      },
      {
        "x": 39.6,
        "y": 63.7,
        "r": 4.1,
        "h": 13.1,
        "species": "valley_oak"
      },
      {
        "x": -30.1,
        "y": 84.7,
        "r": 2.8,
        "h": 14.8,
        "species": "pine"
      },
      {
        "x": 29.6,
        "y": 80.3,
        "r": 3.4,
        "h": 18.9,
        "species": "pine"
      },
      {
        "x": -34.9,
        "y": 108.2,
        "r": 4.0,
        "h": 10.6,
        "species": "valley_oak"
      },
      {
        "x": 43.0,
        "y": 99.8,
        "r": 3.4,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 21.4,
        "y": 128.2,
        "r": 4.4,
        "h": 9.9,
        "species": "valley_oak"
      },
      {
        "x": 95.7,
        "y": 126.1,
        "r": 2.8,
        "h": 17.5,
        "species": "pine"
      },
      {
        "x": 26.2,
        "y": 140.0,
        "r": 2.8,
        "h": 15.8,
        "species": "pine"
      },
      {
        "x": 92.6,
        "y": 139.8,
        "r": 4.3,
        "h": 13.0,
        "species": "valley_oak"
      },
      {
        "x": 13.1,
        "y": 159.0,
        "r": 3.4,
        "h": 9.8,
        "species": "valley_oak"
      },
      {
        "x": 86.6,
        "y": 163.8,
        "r": 3.1,
        "h": 14.9,
        "species": "pine"
      },
      {
        "x": 17.6,
        "y": 181.8,
        "r": 3.7,
        "h": 11.8,
        "species": "valley_oak"
      },
      {
        "x": 95.1,
        "y": 187.3,
        "r": 2.8,
        "h": 15.5,
        "species": "pine"
      },
      {
        "x": 20.9,
        "y": 200.8,
        "r": 3.3,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 88.0,
        "y": 204.0,
        "r": 3.2,
        "h": 15.7,
        "species": "pine"
      },
      {
        "x": 17.7,
        "y": 223.1,
        "r": 2.5,
        "h": 18.2,
        "species": "pine"
      },
      {
        "x": 94.6,
        "y": 226.4,
        "r": 3.1,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": 13.2,
        "y": 244.4,
        "r": 3.0,
        "h": 16.3,
        "species": "pine"
      },
      {
        "x": 95.3,
        "y": 247.2,
        "r": 3.8,
        "h": 10.2,
        "species": "valley_oak"
      },
      {
        "x": 18.2,
        "y": 267.4,
        "r": 2.5,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": 90.3,
        "y": 258.6,
        "r": 2.8,
        "h": 17.9,
        "species": "pine"
      },
      {
        "x": 23.8,
        "y": 278.6,
        "r": 2.3,
        "h": 14.4,
        "species": "pine"
      },
      {
        "x": 99.0,
        "y": 280.4,
        "r": 2.8,
        "h": 15.2,
        "species": "pine"
      },
      {
        "x": 20.4,
        "y": 304.6,
        "r": 2.5,
        "h": 14.6,
        "species": "pine"
      },
      {
        "x": 88.0,
        "y": 303.3,
        "r": 4.0,
        "h": 9.6,
        "species": "valley_oak"
      },
      {
        "x": 16.0,
        "y": 329.1,
        "r": 3.5,
        "h": 11.5,
        "species": "valley_oak"
      },
      {
        "x": 96.0,
        "y": 329.2,
        "r": 2.9,
        "h": 17.4,
        "species": "pine"
      },
      {
        "x": 14.7,
        "y": 343.4,
        "r": 3.6,
        "h": 12.8,
        "species": "valley_oak"
      },
      {
        "x": 96.6,
        "y": 338.6,
        "r": 3.4,
        "h": 16.1,
        "species": "pine"
      },
      {
        "x": -28.2,
        "y": 534.6,
        "r": 3.6,
        "h": 13.7,
        "species": "valley_oak"
      },
      {
        "x": -18.3,
        "y": 544.2,
        "r": 4.1,
        "h": 12.4,
        "species": "valley_oak"
      },
      {
        "x": -6.0,
        "y": 545.1,
        "r": 3.2,
        "h": 13.6,
        "species": "valley_oak"
      },
      {
        "x": 6.9,
        "y": 556.0,
        "r": 3.1,
        "h": 15.9,
        "species": "pine"
      },
      {
        "x": 21.1,
        "y": 550.7,
        "r": 2.3,
        "h": 14.3,
        "species": "pine"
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
    root.ShotLabCourses.darkhorse_golf_club = courseData;
  }
})(typeof window !== 'undefined' ? window : globalThis);

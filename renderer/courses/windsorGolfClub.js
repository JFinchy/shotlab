/**
 * Windsor Golf Club (Windsor, CA) — All 18 Real Holes for ShotLab Links Track A.
 * Projected from real OpenStreetMap Overpass geometry (EPSG:26910 UTM Zone 10N)
 * Map data © OpenStreetMap contributors, available under the Open Database License (ODbL 1.0):
 * https://www.openstreetmap.org/copyright. This derived course geometry is shared under the same terms.
 * and calibrated to the official Windsor Golf Club Black Tee Scorecard
 * (Front 9: Par 36 / 3,359y · Back 9: Par 36 / 3,240y · Total: Par 72 / 6,599y · Elev 105 ft).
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
  "attribution": "Map data © OpenStreetMap contributors (ODbL 1.0)",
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
    "white": 5595,
    "red": 5026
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
    "subtitle": "386y \u00b7 Creek Left \u00b7 Greenside Bunker Short-Right \u00b7 Tiered Green",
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
    "waterType": "left_water",
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 5.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "trees": [
      {
        "x": -34.2,
        "y": 36.7,
        "r": 2.9,
        "h": 11.9
      },
      {
        "x": 35.1,
        "y": 30.4,
        "r": 3.1,
        "h": 9.1
      },
      {
        "x": -40.5,
        "y": 71.1,
        "r": 3.3,
        "h": 9.2
      },
      {
        "x": 34.4,
        "y": 73.1,
        "r": 2.9,
        "h": 11.8
      },
      {
        "x": 43.9,
        "y": 114.2,
        "r": 3.8,
        "h": 10.5
      },
      {
        "x": 18.0,
        "y": 163.2,
        "r": 3.1,
        "h": 9.9
      },
      {
        "x": 23.8,
        "y": 206.9,
        "r": 2.9,
        "h": 10.7
      },
      {
        "x": 27.5,
        "y": 260.3,
        "r": 3.0,
        "h": 9.4
      },
      {
        "x": 39.0,
        "y": 293.7,
        "r": 3.3,
        "h": 12.1
      },
      {
        "x": 43.6,
        "y": 348.3,
        "r": 4.0,
        "h": 9.8
      },
      {
        "x": -40.9,
        "y": 389.3,
        "r": 2.8,
        "h": 9.9
      },
      {
        "x": 44.0,
        "y": 385.1,
        "r": 3.5,
        "h": 11.2
      },
      {
        "x": -21.5,
        "y": 420.5,
        "r": 4.1,
        "h": 12.5
      },
      {
        "x": -5.6,
        "y": 421.8,
        "r": 3.9,
        "h": 11.9
      },
      {
        "x": 10.3,
        "y": 421.7,
        "r": 3.3,
        "h": 10.6
      },
      {
        "x": 23.5,
        "y": 421.9,
        "r": 3.5,
        "h": 12.5
      }
    ],
    "waterZone": {
      "xMax": -35.3,
      "yMin": 115.0,
      "yMax": 345.0
    }
  },
  {
    "id": "windsor_h2",
    "num": 2,
    "name": "Valley Oak Corridor",
    "par": 4,
    "yds": 433,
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
    "subtitle": "433y \u00b7 Tight Driving Hole \u00b7 Center Oak & Oak Grove Guarding Green",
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "trees": [
      {
        "x": -45.0,
        "y": 33.8,
        "r": 3.2,
        "h": 10.0
      },
      {
        "x": 33.6,
        "y": 29.2,
        "r": 3.0,
        "h": 11.9
      },
      {
        "x": -38.0,
        "y": 72.6,
        "r": 3.3,
        "h": 10.7
      },
      {
        "x": 37.7,
        "y": 84.2,
        "r": 4.0,
        "h": 9.1
      },
      {
        "x": -37.1,
        "y": 129.7,
        "r": 3.3,
        "h": 12.1
      },
      {
        "x": 47.0,
        "y": 122.1,
        "r": 3.4,
        "h": 11.9
      },
      {
        "x": -71.2,
        "y": 162.4,
        "r": 3.1,
        "h": 9.2
      },
      {
        "x": 18.6,
        "y": 171.2,
        "r": 3.9,
        "h": 10.3
      },
      {
        "x": -71.5,
        "y": 206.6,
        "r": 3.8,
        "h": 9.4
      },
      {
        "x": 13.3,
        "y": 215.8,
        "r": 3.9,
        "h": 12.5
      },
      {
        "x": -68.6,
        "y": 247.8,
        "r": 3.1,
        "h": 10.3
      },
      {
        "x": 16.6,
        "y": 258.7,
        "r": 3.0,
        "h": 9.3
      },
      {
        "x": -59.2,
        "y": 297.7,
        "r": 2.9,
        "h": 10.5
      },
      {
        "x": 15.9,
        "y": 300.5,
        "r": 3.2,
        "h": 9.1
      },
      {
        "x": -49.4,
        "y": 341.7,
        "r": 3.4,
        "h": 12.5
      },
      {
        "x": 24.7,
        "y": 334.3,
        "r": 4.1,
        "h": 12.3
      },
      {
        "x": -60.8,
        "y": 379.4,
        "r": 3.0,
        "h": 10.3
      },
      {
        "x": 26.9,
        "y": 385.1,
        "r": 3.2,
        "h": 11.8
      },
      {
        "x": -50.2,
        "y": 431.5,
        "r": 2.9,
        "h": 9.9
      },
      {
        "x": 19.9,
        "y": 435.7,
        "r": 3.0,
        "h": 11.3
      },
      {
        "x": -25.1,
        "y": 475.9,
        "r": 3.6,
        "h": 12.4
      },
      {
        "x": -7.8,
        "y": 474.4,
        "r": 3.2,
        "h": 10.9
      }
    ]
  },
  {
    "id": "windsor_h3",
    "num": 3,
    "name": "Short Creek Gamble",
    "par": 4,
    "yds": 325,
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
    "subtitle": "325y \u00b7 Risk-Reward Short Par 4 \u00b7 Creek & Grass Bunker Short of Wide Green",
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
    "waterType": "creek",
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.0,
      "greenElevFt": 5.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.2
    },
    "trees": [
      {
        "x": -41.7,
        "y": 30.8,
        "r": 3.6,
        "h": 12.0
      },
      {
        "x": 46.1,
        "y": 28.1,
        "r": 2.9,
        "h": 10.9
      },
      {
        "x": -35.4,
        "y": 74.1,
        "r": 3.3,
        "h": 12.2
      },
      {
        "x": 41.0,
        "y": 79.2,
        "r": 3.9,
        "h": 10.2
      },
      {
        "x": -24.2,
        "y": 116.6,
        "r": 2.9,
        "h": 11.6
      },
      {
        "x": 59.3,
        "y": 122.9,
        "r": 3.4,
        "h": 11.4
      },
      {
        "x": -22.2,
        "y": 161.5,
        "r": 3.1,
        "h": 12.3
      },
      {
        "x": 69.7,
        "y": 166.4,
        "r": 3.2,
        "h": 10.6
      },
      {
        "x": -22.2,
        "y": 203.3,
        "r": 4.0,
        "h": 11.8
      },
      {
        "x": 56.8,
        "y": 215.4,
        "r": 3.5,
        "h": 11.8
      },
      {
        "x": 44.5,
        "y": 254.8,
        "r": 3.9,
        "h": 11.6
      },
      {
        "x": 35.0,
        "y": 291.2,
        "r": 3.0,
        "h": 11.1
      },
      {
        "x": -23.5,
        "y": 358.0,
        "r": 3.7,
        "h": 12.3
      },
      {
        "x": -8.1,
        "y": 357.0,
        "r": 3.4,
        "h": 10.5
      },
      {
        "x": 12.7,
        "y": 360.2,
        "r": 3.1,
        "h": 12.4
      },
      {
        "x": 29.0,
        "y": 360.5,
        "r": 3.7,
        "h": 9.6
      }
    ],
    "waterZone": {
      "xMin": -48.9,
      "xMax": -18.9,
      "yMin": 225.0,
      "yMax": 295.0
    }
  },
  {
    "id": "windsor_h4",
    "num": 4,
    "name": "Sonoma Sweep",
    "par": 5,
    "yds": 501,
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
    "waterType": "left_water",
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.5,
      "greenElevFt": 7.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.4
    },
    "trees": [
      {
        "x": -38.5,
        "y": 27.9,
        "r": 3.9,
        "h": 10.2
      },
      {
        "x": 44.5,
        "y": 27.0,
        "r": 4.1,
        "h": 9.9
      },
      {
        "x": -46.8,
        "y": 75.6,
        "r": 3.3,
        "h": 9.9
      },
      {
        "x": 44.4,
        "y": 74.3,
        "r": 3.7,
        "h": 11.3
      },
      {
        "x": -42.8,
        "y": 119.6,
        "r": 3.7,
        "h": 11.2
      },
      {
        "x": 40.1,
        "y": 123.8,
        "r": 3.4,
        "h": 10.8
      },
      {
        "x": -98.7,
        "y": 160.7,
        "r": 3.1,
        "h": 11.6
      },
      {
        "x": -18.7,
        "y": 161.6,
        "r": 3.8,
        "h": 10.9
      },
      {
        "x": -98.6,
        "y": 216.1,
        "r": 3.0,
        "h": 10.4
      },
      {
        "x": -11.3,
        "y": 214.9,
        "r": 3.1,
        "h": 11.1
      },
      {
        "x": -90.2,
        "y": 248.3,
        "r": 3.5,
        "h": 11.5
      },
      {
        "x": -20.5,
        "y": 256.5,
        "r": 2.9,
        "h": 11.4
      },
      {
        "x": -92.7,
        "y": 300.6,
        "r": 3.2,
        "h": 11.8
      },
      {
        "x": -13.5,
        "y": 298.9,
        "r": 4.0,
        "h": 11.4
      },
      {
        "x": -16.6,
        "y": 344.7,
        "r": 3.4,
        "h": 10.9
      },
      {
        "x": -18.3,
        "y": 386.7,
        "r": 4.0,
        "h": 11.4
      },
      {
        "x": -96.5,
        "y": 432.1,
        "r": 3.2,
        "h": 11.3
      },
      {
        "x": -14.9,
        "y": 422.8,
        "r": 3.4,
        "h": 8.8
      },
      {
        "x": -22.8,
        "y": 530.1,
        "r": 3.8,
        "h": 12.3
      },
      {
        "x": -6.0,
        "y": 534.9,
        "r": 4.0,
        "h": 12.4
      },
      {
        "x": 12.8,
        "y": 533.8,
        "r": 3.3,
        "h": 12.3
      },
      {
        "x": 27.0,
        "y": 529.2,
        "r": 3.6,
        "h": 11.4
      }
    ],
    "waterZone": {
      "yMin": 447.9,
      "yMax": 510.5,
      "xMax": -71.2
    },
    "waterZones": [
      {
        "yMin": 447.9,
        "yMax": 510.5,
        "xMax": -71.2
      },
      {
        "yMin": 310.6,
        "yMax": 411.3,
        "xMax": -71.2
      }
    ]
  },
  {
    "id": "windsor_h5",
    "num": 5,
    "name": "Signature Bunkers",
    "par": 3,
    "yds": 160,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 5.0,
      "greenElevFt": 10.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.6
    },
    "trees": [
      {
        "x": -35.3,
        "y": 41.0,
        "r": 3.0,
        "h": 12.2
      },
      {
        "x": 43.0,
        "y": 41.8,
        "r": 3.9,
        "h": 8.9
      },
      {
        "x": -44.3,
        "y": 65.2,
        "r": 3.3,
        "h": 11.4
      },
      {
        "x": 33.7,
        "y": 73.4,
        "r": 3.6,
        "h": 12.4
      },
      {
        "x": -38.7,
        "y": 98.5,
        "r": 3.2,
        "h": 10.7
      },
      {
        "x": 43.6,
        "y": 100.6,
        "r": 3.4,
        "h": 10.3
      },
      {
        "x": -42.6,
        "y": 123.8,
        "r": 3.1,
        "h": 11.0
      },
      {
        "x": 39.4,
        "y": 136.7,
        "r": 3.1,
        "h": 11.2
      },
      {
        "x": -42.3,
        "y": 164.8,
        "r": 3.2,
        "h": 9.0
      },
      {
        "x": 39.2,
        "y": 166.5,
        "r": 4.0,
        "h": 10.3
      },
      {
        "x": -21.7,
        "y": 197.7,
        "r": 3.2,
        "h": 12.3
      },
      {
        "x": -9.0,
        "y": 196.9,
        "r": 3.0,
        "h": 12.6
      },
      {
        "x": 9.8,
        "y": 192.9,
        "r": 3.5,
        "h": 12.6
      },
      {
        "x": 26.6,
        "y": 195.9,
        "r": 3.2,
        "h": 11.0
      }
    ]
  },
  {
    "id": "windsor_h6",
    "num": 6,
    "name": "Lakeside Bend",
    "par": 4,
    "yds": 426,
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
    "subtitle": "426y \u00b7 Scenic Lake Hugging Right Side \u00b7 Fairway Bunkers Left",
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
    "waterType": "right_water",
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 5.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "trees": [
      {
        "x": -46.0,
        "y": 38.0,
        "r": 3.3,
        "h": 10.4
      },
      {
        "x": 41.5,
        "y": 40.7,
        "r": 3.8,
        "h": 11.7
      },
      {
        "x": -41.7,
        "y": 78.7,
        "r": 3.3,
        "h": 9.1
      },
      {
        "x": 37.0,
        "y": 80.4,
        "r": 3.4,
        "h": 9.8
      },
      {
        "x": -34.6,
        "y": 125.4,
        "r": 4.1,
        "h": 10.2
      },
      {
        "x": 33.2,
        "y": 125.4,
        "r": 3.4,
        "h": 9.7
      },
      {
        "x": -3.2,
        "y": 159.0,
        "r": 3.2,
        "h": 10.3
      },
      {
        "x": 80.9,
        "y": 167.9,
        "r": 3.7,
        "h": 11.5
      },
      {
        "x": -2.7,
        "y": 209.6,
        "r": 3.4,
        "h": 11.4
      },
      {
        "x": 73.1,
        "y": 214.0,
        "r": 3.5,
        "h": 9.6
      },
      {
        "x": -3.0,
        "y": 248.7,
        "r": 3.8,
        "h": 8.9
      },
      {
        "x": 79.3,
        "y": 254.4,
        "r": 4.0,
        "h": 9.7
      },
      {
        "x": -3.2,
        "y": 303.5,
        "r": 3.5,
        "h": 9.4
      },
      {
        "x": -16.2,
        "y": 338.5,
        "r": 3.5,
        "h": 11.2
      },
      {
        "x": -16.7,
        "y": 379.5,
        "r": 3.2,
        "h": 12.1
      },
      {
        "x": 60.9,
        "y": 378.1,
        "r": 3.7,
        "h": 12.5
      },
      {
        "x": -44.4,
        "y": 435.1,
        "r": 3.2,
        "h": 10.8
      },
      {
        "x": 41.6,
        "y": 430.1,
        "r": 3.9,
        "h": 11.5
      },
      {
        "x": -24.3,
        "y": 461.9,
        "r": 3.8,
        "h": 11.0
      },
      {
        "x": -10.5,
        "y": 459.7,
        "r": 4.0,
        "h": 12.2
      },
      {
        "x": 7.8,
        "y": 458.8,
        "r": 3.6,
        "h": 10.7
      },
      {
        "x": 27.7,
        "y": 455.5,
        "r": 3.2,
        "h": 10.4
      }
    ],
    "waterZone": {
      "yMin": 278.4,
      "yMax": 342.4,
      "xMin": 68.0
    }
  },
  {
    "id": "windsor_h7",
    "num": 7,
    "name": "Long Oak Test",
    "par": 3,
    "yds": 214,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 9.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.8
    },
    "trees": [
      {
        "x": -42.8,
        "y": 35.1,
        "r": 3.7,
        "h": 12.4
      },
      {
        "x": 40.0,
        "y": 39.6,
        "r": 3.7,
        "h": 10.7
      },
      {
        "x": -39.1,
        "y": 68.2,
        "r": 3.3,
        "h": 10.5
      },
      {
        "x": 40.3,
        "y": 63.5,
        "r": 3.3,
        "h": 10.9
      },
      {
        "x": -44.4,
        "y": 104.4,
        "r": 3.6,
        "h": 9.7
      },
      {
        "x": 36.7,
        "y": 102.2,
        "r": 3.4,
        "h": 9.2
      },
      {
        "x": -40.2,
        "y": 122.1,
        "r": 3.2,
        "h": 9.6
      },
      {
        "x": 45.9,
        "y": 127.1,
        "r": 3.0,
        "h": 11.8
      },
      {
        "x": -39.5,
        "y": 158.3,
        "r": 3.7,
        "h": 10.0
      },
      {
        "x": 44.5,
        "y": 165.6,
        "r": 3.1,
        "h": 8.9
      },
      {
        "x": -37.1,
        "y": 197.0,
        "r": 3.4,
        "h": 9.5
      },
      {
        "x": 44.4,
        "y": 193.3,
        "r": 4.0,
        "h": 10.8
      },
      {
        "x": -43.3,
        "y": 225.0,
        "r": 3.7,
        "h": 10.0
      },
      {
        "x": 41.8,
        "y": 224.5,
        "r": 3.8,
        "h": 9.1
      },
      {
        "x": -21.9,
        "y": 247.6,
        "r": 3.9,
        "h": 11.7
      },
      {
        "x": 9.3,
        "y": 249.7,
        "r": 3.2,
        "h": 11.9
      },
      {
        "x": 23.6,
        "y": 247.0,
        "r": 4.0,
        "h": 12.4
      }
    ]
  },
  {
    "id": "windsor_h8",
    "num": 8,
    "name": "Positional Oaks",
    "par": 4,
    "yds": 367,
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
        "cx": -17.0,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "trees": [
      {
        "x": -39.6,
        "y": 32.2,
        "r": 4.0,
        "h": 10.6
      },
      {
        "x": 38.4,
        "y": 38.4,
        "r": 3.6,
        "h": 9.7
      },
      {
        "x": -36.6,
        "y": 81.7,
        "r": 3.3,
        "h": 12.0
      },
      {
        "x": 43.6,
        "y": 70.6,
        "r": 3.2,
        "h": 12.0
      },
      {
        "x": -40.3,
        "y": 115.3,
        "r": 3.1,
        "h": 9.2
      },
      {
        "x": 40.2,
        "y": 127.0,
        "r": 3.4,
        "h": 12.4
      },
      {
        "x": -14.7,
        "y": 158.6,
        "r": 3.0,
        "h": 8.9
      },
      {
        "x": -14.1,
        "y": 203.0,
        "r": 3.9,
        "h": 12.4
      },
      {
        "x": -6.2,
        "y": 259.4,
        "r": 2.8,
        "h": 9.6
      },
      {
        "x": -18.2,
        "y": 296.3,
        "r": 3.9,
        "h": 11.9
      },
      {
        "x": -97.0,
        "y": 334.4,
        "r": 3.8,
        "h": 10.7
      },
      {
        "x": -9.9,
        "y": 339.7,
        "r": 2.9,
        "h": 12.2
      },
      {
        "x": -25.8,
        "y": 401.0,
        "r": 3.8,
        "h": 9.6
      },
      {
        "x": -7.7,
        "y": 400.0,
        "r": 3.6,
        "h": 12.2
      },
      {
        "x": 8.4,
        "y": 398.1,
        "r": 3.6,
        "h": 10.4
      },
      {
        "x": 28.5,
        "y": 392.6,
        "r": 3.4,
        "h": 10.7
      }
    ],
    "waterZone": {
      "yMin": 128.5,
      "yMax": 329.1,
      "xMax": -69.8
    }
  },
  {
    "id": "windsor_h9",
    "num": 9,
    "name": "Clubhouse Creek",
    "par": 5,
    "yds": 547,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.2
    },
    "trees": [
      {
        "x": -36.3,
        "y": 29.2,
        "r": 3.1,
        "h": 12.6
      },
      {
        "x": 36.9,
        "y": 37.3,
        "r": 3.5,
        "h": 12.5
      },
      {
        "x": 35.3,
        "y": 116.3,
        "r": 3.1,
        "h": 9.8
      },
      {
        "x": -43.8,
        "y": 173.4,
        "r": 3.8,
        "h": 12.1
      },
      {
        "x": 44.7,
        "y": 170.9,
        "r": 3.3,
        "h": 12.2
      },
      {
        "x": -36.0,
        "y": 215.7,
        "r": 3.3,
        "h": 11.5
      },
      {
        "x": 38.4,
        "y": 217.0,
        "r": 3.1,
        "h": 12.1
      },
      {
        "x": -31.8,
        "y": 255.5,
        "r": 3.0,
        "h": 11.3
      },
      {
        "x": 46.6,
        "y": 256.4,
        "r": 3.7,
        "h": 11.5
      },
      {
        "x": -41.1,
        "y": 298.1,
        "r": 3.2,
        "h": 10.0
      },
      {
        "x": 49.2,
        "y": 291.3,
        "r": 4.1,
        "h": 11.1
      },
      {
        "x": -49.1,
        "y": 344.9,
        "r": 3.6,
        "h": 10.0
      },
      {
        "x": 34.7,
        "y": 344.9,
        "r": 3.5,
        "h": 11.6
      },
      {
        "x": -43.6,
        "y": 384.2,
        "r": 2.9,
        "h": 10.3
      },
      {
        "x": 37.6,
        "y": 391.2,
        "r": 3.2,
        "h": 9.6
      },
      {
        "x": -48.3,
        "y": 436.7,
        "r": 4.1,
        "h": 9.2
      },
      {
        "x": 35.2,
        "y": 435.2,
        "r": 4.0,
        "h": 9.5
      },
      {
        "x": -55.5,
        "y": 478.5,
        "r": 3.1,
        "h": 11.0
      },
      {
        "x": 30.8,
        "y": 471.4,
        "r": 3.0,
        "h": 11.4
      },
      {
        "x": -44.8,
        "y": 514.4,
        "r": 3.6,
        "h": 12.2
      },
      {
        "x": 30.3,
        "y": 511.6,
        "r": 3.5,
        "h": 10.1
      },
      {
        "x": -23.3,
        "y": 581.1,
        "r": 3.3,
        "h": 11.8
      }
    ],
    "waterZone": {
      "yMin": 36.0,
      "yMax": 157.4,
      "xMin": -43.7,
      "xMax": 26.5
    },
    "waterZones": [
      {
        "yMin": 36.0,
        "yMax": 157.4,
        "xMin": -43.7,
        "xMax": 26.5
      },
      {
        "yMin": 60.8,
        "yMax": 78.4,
        "xMin": 34.9
      }
    ]
  },
  {
    "id": "windsor_h10",
    "num": 10,
    "name": "Dry Creek Reach",
    "par": 5,
    "yds": 539,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.5
    },
    "trees": [
      {
        "x": -33.1,
        "y": 26.3,
        "r": 3.4,
        "h": 10.8
      },
      {
        "x": 35.4,
        "y": 36.2,
        "r": 3.4,
        "h": 11.5
      },
      {
        "x": -45.4,
        "y": 84.8,
        "r": 3.3,
        "h": 11.2
      },
      {
        "x": -33.7,
        "y": 121.0,
        "r": 4.0,
        "h": 10.5
      },
      {
        "x": -33.3,
        "y": 172.7,
        "r": 3.4,
        "h": 11.3
      },
      {
        "x": 24.0,
        "y": 212.9,
        "r": 3.6,
        "h": 10.4
      },
      {
        "x": 26.7,
        "y": 256.5,
        "r": 3.1,
        "h": 9.7
      },
      {
        "x": -37.0,
        "y": 297.3,
        "r": 3.3,
        "h": 9.7
      },
      {
        "x": 37.7,
        "y": 300.6,
        "r": 3.5,
        "h": 9.8
      },
      {
        "x": -43.3,
        "y": 339.8,
        "r": 3.0,
        "h": 9.6
      },
      {
        "x": 33.6,
        "y": 347.7,
        "r": 3.7,
        "h": 9.8
      },
      {
        "x": 20.0,
        "y": 385.7,
        "r": 4.0,
        "h": 11.8
      },
      {
        "x": 20.9,
        "y": 424.6,
        "r": 3.6,
        "h": 11.9
      },
      {
        "x": 95.4,
        "y": 469.1,
        "r": 3.3,
        "h": 9.8
      },
      {
        "x": 87.0,
        "y": 512.2,
        "r": 3.8,
        "h": 9.8
      },
      {
        "x": -25.8,
        "y": 568.8,
        "r": 4.0,
        "h": 12.0
      },
      {
        "x": -9.8,
        "y": 574.4,
        "r": 3.9,
        "h": 11.9
      },
      {
        "x": 12.3,
        "y": 569.5,
        "r": 3.5,
        "h": 9.9
      }
    ],
    "waterZone": {
      "yMin": 132.3,
      "yMax": 454.0,
      "xMin": 79.6
    },
    "waterZones": [
      {
        "yMin": 132.3,
        "yMax": 454.0,
        "xMin": 79.6
      },
      {
        "yMin": 68.1,
        "yMax": 182.0,
        "xMin": 14.0,
        "xMax": 44.0
      }
    ]
  },
  {
    "id": "windsor_h11",
    "num": 11,
    "name": "Sonoma Breeze",
    "par": 3,
    "yds": 185,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.0,
      "greenElevFt": 8.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.5
    },
    "trees": [
      {
        "x": -43.8,
        "y": 39.4,
        "r": 3.8,
        "h": 9.0
      },
      {
        "x": 33.9,
        "y": 35.0,
        "r": 3.2,
        "h": 10.5
      },
      {
        "x": -42.9,
        "y": 58.3,
        "r": 3.3,
        "h": 8.9
      },
      {
        "x": 39.6,
        "y": 59.8,
        "r": 4.0,
        "h": 11.6
      },
      {
        "x": -41.8,
        "y": 100.1,
        "r": 3.0,
        "h": 11.5
      },
      {
        "x": 36.9,
        "y": 105.5,
        "r": 3.4,
        "h": 10.8
      },
      {
        "x": -35.5,
        "y": 134.7,
        "r": 3.3,
        "h": 10.7
      },
      {
        "x": 44.9,
        "y": 123.8,
        "r": 4.0,
        "h": 9.2
      },
      {
        "x": -33.9,
        "y": 161.3,
        "r": 3.3,
        "h": 12.1
      },
      {
        "x": 40.9,
        "y": 163.8,
        "r": 4.1,
        "h": 9.8
      },
      {
        "x": -34.8,
        "y": 198.0,
        "r": 4.1,
        "h": 11.9
      },
      {
        "x": 43.8,
        "y": 189.1,
        "r": 3.7,
        "h": 11.2
      },
      {
        "x": -25.4,
        "y": 224.1,
        "r": 3.2,
        "h": 9.6
      },
      {
        "x": -7.0,
        "y": 217.0,
        "r": 4.1,
        "h": 10.4
      },
      {
        "x": 8.4,
        "y": 224.4,
        "r": 3.3,
        "h": 9.7
      },
      {
        "x": 23.6,
        "y": 225.7,
        "r": 3.9,
        "h": 12.0
      }
    ]
  },
  {
    "id": "windsor_h12",
    "num": 12,
    "name": "Wine Country Bend",
    "par": 4,
    "yds": 367,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.5,
      "greenElevFt": 6.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.5
    },
    "trees": [
      {
        "x": -40.6,
        "y": 36.4,
        "r": 2.8,
        "h": 11.0
      },
      {
        "x": 46.4,
        "y": 33.9,
        "r": 3.1,
        "h": 9.5
      },
      {
        "x": -40.3,
        "y": 71.8,
        "r": 3.3,
        "h": 10.4
      },
      {
        "x": 42.9,
        "y": 82.8,
        "r": 3.9,
        "h": 8.9
      },
      {
        "x": 2.1,
        "y": 127.0,
        "r": 3.9,
        "h": 11.0
      },
      {
        "x": 80.2,
        "y": 114.3,
        "r": 3.4,
        "h": 10.2
      },
      {
        "x": 5.5,
        "y": 169.9,
        "r": 3.3,
        "h": 10.0
      },
      {
        "x": 74.0,
        "y": 171.0,
        "r": 3.3,
        "h": 9.5
      },
      {
        "x": 80.9,
        "y": 209.9,
        "r": 3.1,
        "h": 11.0
      },
      {
        "x": 84.5,
        "y": 250.2,
        "r": 3.6,
        "h": 12.5
      },
      {
        "x": -15.2,
        "y": 292.0,
        "r": 3.6,
        "h": 12.3
      },
      {
        "x": 63.4,
        "y": 296.2,
        "r": 3.2,
        "h": 9.6
      },
      {
        "x": -24.7,
        "y": 336.5,
        "r": 3.1,
        "h": 9.1
      },
      {
        "x": 66.0,
        "y": 347.8,
        "r": 3.0,
        "h": 10.4
      },
      {
        "x": -23.3,
        "y": 401.2,
        "r": 4.0,
        "h": 12.0
      },
      {
        "x": -8.4,
        "y": 397.5,
        "r": 3.0,
        "h": 12.2
      },
      {
        "x": 7.8,
        "y": 397.4,
        "r": 3.5,
        "h": 9.9
      },
      {
        "x": 24.5,
        "y": 403.3,
        "r": 4.1,
        "h": 12.2
      }
    ],
    "waterZone": {
      "xMin": -28.1,
      "xMax": -5.0,
      "yMin": 115.0,
      "yMax": 245.0
    }
  },
  {
    "id": "windsor_h13",
    "num": 13,
    "name": "Lake Carry",
    "par": 3,
    "yds": 192,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 5.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 1.4
    },
    "trees": [
      {
        "x": -37.4,
        "y": 33.5,
        "r": 3.2,
        "h": 9.1
      },
      {
        "x": 44.8,
        "y": 32.8,
        "r": 3.0,
        "h": 12.4
      },
      {
        "x": -37.8,
        "y": 61.3,
        "r": 3.3,
        "h": 11.9
      },
      {
        "x": 46.2,
        "y": 65.9,
        "r": 3.7,
        "h": 10.0
      },
      {
        "x": -33.5,
        "y": 106.0,
        "r": 3.4,
        "h": 10.5
      },
      {
        "x": 44.0,
        "y": 91.1,
        "r": 3.4,
        "h": 9.7
      },
      {
        "x": 44.3,
        "y": 158.1,
        "r": 3.9,
        "h": 9.0
      },
      {
        "x": -43.6,
        "y": 188.1,
        "r": 4.0,
        "h": 10.9
      },
      {
        "x": 37.5,
        "y": 200.2,
        "r": 3.5,
        "h": 11.8
      },
      {
        "x": -25.5,
        "y": 223.2,
        "r": 3.3,
        "h": 9.7
      },
      {
        "x": -7.6,
        "y": 223.8,
        "r": 3.6,
        "h": 12.6
      },
      {
        "x": 9.4,
        "y": 226.1,
        "r": 3.8,
        "h": 9.8
      },
      {
        "x": 26.1,
        "y": 232.0,
        "r": 4.1,
        "h": 12.4
      }
    ],
    "teeChute": {
      "cx": 0,
      "cy": 16,
      "rx": 18,
      "ry": 30
    },
    "waterZone": {
      "xMin": -46,
      "xMax": 34,
      "yMin": 112.0,
      "yMax": 162.6
    }
  },
  {
    "id": "windsor_h14",
    "num": 14,
    "name": "Oak Corner Cut",
    "par": 4,
    "yds": 336,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.4
    },
    "trees": [
      {
        "x": -34.1,
        "y": 30.6,
        "r": 3.5,
        "h": 11.1
      },
      {
        "x": -33.9,
        "y": 80.8,
        "r": 3.0,
        "h": 10.0
      },
      {
        "x": 52.3,
        "y": 123.9,
        "r": 3.8,
        "h": 9.5
      },
      {
        "x": 44.4,
        "y": 160.0,
        "r": 3.4,
        "h": 9.1
      },
      {
        "x": -37.3,
        "y": 212.2,
        "r": 3.4,
        "h": 12.5
      },
      {
        "x": 51.6,
        "y": 205.4,
        "r": 3.1,
        "h": 10.1
      },
      {
        "x": -25.6,
        "y": 259.5,
        "r": 4.0,
        "h": 11.7
      },
      {
        "x": 59.9,
        "y": 254.4,
        "r": 2.8,
        "h": 11.5
      },
      {
        "x": -18.3,
        "y": 294.7,
        "r": 3.9,
        "h": 9.9
      },
      {
        "x": 58.0,
        "y": 305.9,
        "r": 3.5,
        "h": 10.6
      },
      {
        "x": -42.1,
        "y": 343.1,
        "r": 3.5,
        "h": 10.9
      },
      {
        "x": 42.9,
        "y": 334.8,
        "r": 3.8,
        "h": 11.4
      },
      {
        "x": -25.4,
        "y": 377.9,
        "r": 4.1,
        "h": 9.8
      },
      {
        "x": -7.1,
        "y": 369.4,
        "r": 4.2,
        "h": 11.9
      },
      {
        "x": 10.2,
        "y": 376.8,
        "r": 3.9,
        "h": 10.0
      },
      {
        "x": 24.5,
        "y": 373.5,
        "r": 3.5,
        "h": 12.7
      }
    ],
    "waterZone": {
      "yMin": 36.0,
      "yMax": 117.4,
      "xMin": -2.2,
      "xMax": 58.2
    },
    "waterZones": [
      {
        "yMin": 36.0,
        "yMax": 117.4,
        "xMin": -2.2,
        "xMax": 58.2
      },
      {
        "yMin": 97.9,
        "yMax": 167.8,
        "xMax": -16.2,
        "xMin": -33.2
      }
    ]
  },
  {
    "id": "windsor_h15",
    "num": 15,
    "name": "Sidehill Oaks",
    "par": 4,
    "yds": 358,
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
    "waterType": "right_water",
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 9.5,
      "greenElevFt": 7.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.2
    },
    "trees": [
      {
        "x": -44.9,
        "y": 27.6,
        "r": 3.9,
        "h": 9.3
      },
      {
        "x": 41.8,
        "y": 30.5,
        "r": 4.1,
        "h": 10.4
      },
      {
        "x": -46.6,
        "y": 76.4,
        "r": 3.3,
        "h": 11.1
      },
      {
        "x": 38.9,
        "y": 84.0,
        "r": 3.4,
        "h": 12.3
      },
      {
        "x": -39.2,
        "y": 119.9,
        "r": 3.8,
        "h": 9.5
      },
      {
        "x": 37.0,
        "y": 116.8,
        "r": 3.4,
        "h": 12.4
      },
      {
        "x": 5.8,
        "y": 167.3,
        "r": 3.4,
        "h": 11.8
      },
      {
        "x": 7.7,
        "y": 208.6,
        "r": 3.7,
        "h": 11.2
      },
      {
        "x": 13.2,
        "y": 254.0,
        "r": 3.7,
        "h": 10.7
      },
      {
        "x": 0.1,
        "y": 297.4,
        "r": 3.7,
        "h": 12.3
      },
      {
        "x": -3.7,
        "y": 336.6,
        "r": 3.6,
        "h": 11.6
      },
      {
        "x": 83.4,
        "y": 334.0,
        "r": 2.9,
        "h": 10.6
      },
      {
        "x": -23.3,
        "y": 397.8,
        "r": 3.9,
        "h": 10.9
      },
      {
        "x": -10.0,
        "y": 398.1,
        "r": 3.1,
        "h": 11.8
      },
      {
        "x": 10.5,
        "y": 393.0,
        "r": 3.2,
        "h": 12.0
      },
      {
        "x": 24.8,
        "y": 394.1,
        "r": 3.6,
        "h": 10.9
      }
    ],
    "waterZone": {
      "yMin": 122.6,
      "yMax": 315.7,
      "xMin": 69.2
    }
  },
  {
    "id": "windsor_h16",
    "num": 16,
    "name": "Shallow Slope",
    "par": 4,
    "yds": 355,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 6.5,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.8
    },
    "trees": [
      {
        "x": -41.7,
        "y": 40.7,
        "r": 2.9,
        "h": 11.3
      },
      {
        "x": 40.3,
        "y": 29.4,
        "r": 3.9,
        "h": 9.4
      },
      {
        "x": -44.1,
        "y": 77.9,
        "r": 3.3,
        "h": 12.5
      },
      {
        "x": 42.2,
        "y": 79.1,
        "r": 3.3,
        "h": 9.6
      },
      {
        "x": 18.4,
        "y": 122.8,
        "r": 3.3,
        "h": 9.0
      },
      {
        "x": 94.1,
        "y": 117.6,
        "r": 3.4,
        "h": 11.8
      },
      {
        "x": 9.9,
        "y": 166.5,
        "r": 3.4,
        "h": 11.1
      },
      {
        "x": 18.4,
        "y": 209.9,
        "r": 3.5,
        "h": 10.4
      },
      {
        "x": 11.0,
        "y": 253.5,
        "r": 3.3,
        "h": 10.0
      },
      {
        "x": -12.6,
        "y": 334.5,
        "r": 4.0,
        "h": 11.7
      },
      {
        "x": 69.8,
        "y": 348.7,
        "r": 3.7,
        "h": 12.4
      },
      {
        "x": -24.7,
        "y": 386.4,
        "r": 4.1,
        "h": 9.5
      },
      {
        "x": -7.2,
        "y": 392.5,
        "r": 3.8,
        "h": 12.0
      },
      {
        "x": 7.8,
        "y": 391.6,
        "r": 3.7,
        "h": 10.5
      },
      {
        "x": 26.3,
        "y": 388.3,
        "r": 3.4,
        "h": 11.9
      }
    ],
    "waterZone": {
      "yMin": 308.4,
      "yMax": 325.5,
      "xMin": 75.6
    },
    "waterZones": [
      {
        "yMin": 308.4,
        "yMax": 325.5,
        "xMin": 75.6
      },
      {
        "yMin": 125.6,
        "yMax": 258.9,
        "xMin": 75.6
      }
    ]
  },
  {
    "id": "windsor_h17",
    "num": 17,
    "name": "Reachable Pines",
    "par": 5,
    "yds": 493,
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
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 8.0,
      "greenElevFt": 6.5,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 3.0
    },
    "trees": [
      {
        "x": -38.4,
        "y": 37.8,
        "r": 3.3,
        "h": 9.5
      },
      {
        "x": 38.7,
        "y": 28.2,
        "r": 3.8,
        "h": 12.2
      },
      {
        "x": -41.5,
        "y": 79.4,
        "r": 3.3,
        "h": 10.2
      },
      {
        "x": 45.5,
        "y": 74.2,
        "r": 3.1,
        "h": 10.7
      },
      {
        "x": -44.9,
        "y": 125.7,
        "r": 2.8,
        "h": 12.3
      },
      {
        "x": 44.1,
        "y": 118.4,
        "r": 3.5,
        "h": 11.3
      },
      {
        "x": 9.3,
        "y": 165.6,
        "r": 3.4,
        "h": 10.5
      },
      {
        "x": 10.4,
        "y": 211.1,
        "r": 3.4,
        "h": 9.7
      },
      {
        "x": 9.2,
        "y": 253.1,
        "r": 2.9,
        "h": 9.3
      },
      {
        "x": -7.1,
        "y": 302.5,
        "r": 3.1,
        "h": 11.8
      },
      {
        "x": -25.2,
        "y": 392.4,
        "r": 3.7,
        "h": 9.1
      },
      {
        "x": -21.9,
        "y": 424.1,
        "r": 3.1,
        "h": 10.8
      },
      {
        "x": 54.1,
        "y": 433.1,
        "r": 3.7,
        "h": 8.9
      },
      {
        "x": -28.0,
        "y": 467.4,
        "r": 3.3,
        "h": 12.1
      },
      {
        "x": 58.2,
        "y": 470.8,
        "r": 3.8,
        "h": 8.8
      },
      {
        "x": -24.9,
        "y": 532.0,
        "r": 4.1,
        "h": 12.6
      },
      {
        "x": -7.2,
        "y": 536.0,
        "r": 3.8,
        "h": 11.1
      },
      {
        "x": 12.0,
        "y": 525.8,
        "r": 3.9,
        "h": 12.2
      },
      {
        "x": 24.8,
        "y": 524.7,
        "r": 3.9,
        "h": 11.2
      }
    ],
    "waterZone": {
      "yMin": 131.6,
      "yMax": 360.4,
      "xMin": 69.4
    },
    "waterZones": [
      {
        "yMin": 131.6,
        "yMax": 360.4,
        "xMin": 69.4
      },
      {
        "yMin": 383.1,
        "yMax": 399.1,
        "xMin": 59.6
      }
    ]
  },
  {
    "id": "windsor_h18",
    "num": 18,
    "name": "Clubhouse Finisher",
    "par": 4,
    "yds": 415,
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
    "subtitle": "415y \u00b7 Classic Clubhouse Finisher \u00b7 Water & Bunkers Guarding Right",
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
    "waterType": "right_water",
    "terrainProfile": {
      "type": "sonoma_oak",
      "teeElevFt": 7.0,
      "greenElevFt": 8.0,
      "waterLevelFt": -2.4,
      "fairwayMoundFt": 2.6
    },
    "trees": [
      {
        "x": -35.2,
        "y": 34.8,
        "r": 3.6,
        "h": 11.5
      },
      {
        "x": 37.2,
        "y": 27.1,
        "r": 3.7,
        "h": 11.2
      },
      {
        "x": -38.9,
        "y": 81.0,
        "r": 3.3,
        "h": 11.7
      },
      {
        "x": 34.8,
        "y": 85.2,
        "r": 3.0,
        "h": 11.9
      },
      {
        "x": -9.8,
        "y": 128.7,
        "r": 3.6,
        "h": 11.8
      },
      {
        "x": 67.5,
        "y": 119.3,
        "r": 3.5,
        "h": 10.7
      },
      {
        "x": -10.3,
        "y": 164.8,
        "r": 3.4,
        "h": 9.8
      },
      {
        "x": 73.5,
        "y": 158.1,
        "r": 2.9,
        "h": 11.3
      },
      {
        "x": -7.2,
        "y": 202.4,
        "r": 3.7,
        "h": 9.9
      },
      {
        "x": 72.0,
        "y": 208.7,
        "r": 3.7,
        "h": 12.4
      },
      {
        "x": 72.7,
        "y": 261.0,
        "r": 3.4,
        "h": 11.6
      },
      {
        "x": -20.2,
        "y": 299.4,
        "r": 3.0,
        "h": 12.4
      },
      {
        "x": -26.6,
        "y": 347.6,
        "r": 4.1,
        "h": 12.1
      },
      {
        "x": -21.4,
        "y": 385.6,
        "r": 3.7,
        "h": 9.9
      },
      {
        "x": -22.7,
        "y": 455.1,
        "r": 3.4,
        "h": 11.8
      },
      {
        "x": -8.2,
        "y": 457.2,
        "r": 3.6,
        "h": 11.9
      },
      {
        "x": 12.3,
        "y": 448.7,
        "r": 3.0,
        "h": 12.6
      },
      {
        "x": 26.1,
        "y": 453.5,
        "r": 3.3,
        "h": 12.4
      }
    ],
    "waterZone": {
      "xMin": 36.4,
      "yMin": 283.0,
      "yMax": 405.0
    }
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

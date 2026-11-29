/* Minimalist Dot-Matrix World Visitor Heatmap (assets/js/visitors-map.js)
   - Matches homepage light/dark design tokens (--vmap-t0 .. --vmap-t4).
   - Displays relative visitor presence across 4 qualitative cobalt-blue tiers
     (Occasional, Moderate, Active, Frequent) with STRICTLY ZERO raw numbers.
   - Instant offline multi-polygon world grid + progressive Natural Earth 1:110m
     TopoJSON coastline refinement + client timezone auto-presence + optional
     privacy-preserving Cloudflare Worker endpoint. */
(function () {
  "use strict";

  var root = document.querySelector("[data-visitors-root]");
  if (!root) {
    return;
  }

  var stage = root.querySelector("[data-visitors-stage]");
  var canvas = root.querySelector("[data-visitors-canvas]");
  var tooltip = root.querySelector("[data-visitors-tooltip]");
  var tipPlace = root.querySelector("[data-visitors-place]");
  var tipTier = root.querySelector("[data-visitors-tier]");
  var hubNodes = Array.prototype.slice.call(root.querySelectorAll("[data-visitor-hub]"));

  if (!stage || !canvas) {
    return;
  }

  var COLS = 116;
  var ROWS = 55;
  var LON_MIN = -168;
  var LON_MAX = 179;
  var LAT_MIN = -56;
  var LAT_MAX = 78;

  var TIER_LABELS = ["Quiet", "Occasional", "Moderate", "Active", "Frequent"];

  var colToLon = function (c) {
    return LON_MIN + ((c + 0.5) / COLS) * (LON_MAX - LON_MIN);
  };
  var rowToLat = function (r) {
    return LAT_MAX - ((r + 0.5) / ROWS) * (LAT_MAX - LAT_MIN);
  };
  var lonToCol = function (lon) {
    return Math.max(0, Math.min(COLS - 1, Math.floor(((lon - LON_MIN) / (LON_MAX - LON_MIN)) * COLS)));
  };
  var latToRow = function (lat) {
    return Math.max(0, Math.min(ROWS - 1, Math.floor(((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * ROWS)));
  };

  /* ---- 1. Built-in Offline World Continent & Major Island Polygons ([lon, lat]) ---- */
  var FALLBACK_POLYS = [
    /* North America & Central America */
    [
      [-166, 65], [-161, 59], [-151, 60], [-140, 60], [-131, 54], [-125, 49], [-124, 40],
      [-120, 34], [-117, 32], [-110, 24], [-105, 20], [-96, 16], [-88, 14], [-83, 10],
      [-78, 8], [-82, 11], [-83, 15], [-88, 18], [-87, 21], [-90, 21], [-97, 20], [-97, 26],
      [-90, 29], [-83, 29], [-81, 25], [-80, 27], [-81, 31], [-76, 35], [-74, 40], [-70, 42],
      [-66, 45], [-60, 47], [-65, 50], [-56, 52], [-62, 58], [-65, 60], [-76, 62], [-79, 54],
      [-83, 55], [-89, 57], [-94, 60], [-94, 66], [-84, 68], [-82, 73], [-96, 72], [-115, 70],
      [-132, 70], [-146, 70], [-160, 71], [-166, 68]
    ],
    /* Canadian Arctic Islands & Baffin */
    [[-80, 70], [-64, 66], [-62, 63], [-72, 65], [-77, 69], [-86, 74], [-78, 76], [-68, 73]],
    [[-118, 73], [-102, 73], [-98, 77], [-114, 77]],
    /* Greenland */
    [
      [-52, 60], [-43, 60], [-36, 65], [-22, 70], [-18, 76], [-26, 81], [-46, 81],
      [-60, 78], [-68, 76], [-56, 70], [-52, 64]
    ],
    /* Cuba & Hispaniola */
    [[-85, 22], [-79, 23], [-74, 20], [-78, 20], [-84, 21]],
    [[-74, 19], [-68, 19], [-69, 18], [-74, 18]],
    /* South America */
    [
      [-78, 9], [-74, 11], [-67, 10], [-60, 8], [-51, 2], [-42, -3], [-35, -6], [-38, -14],
      [-40, -21], [-48, -26], [-53, -33], [-58, -38], [-63, -42], [-66, -48], [-68, -54],
      [-73, -53], [-75, -46], [-73, -38], [-71, -30], [-70, -18], [-77, -12], [-81, -5], [-79, 2]
    ],
    /* Iceland, Ireland & Great Britain */
    [[-24, 64], [-14, 64], [-14, 66.5], [-23, 66]],
    [[-10.5, 51.5], [-6, 52], [-6, 55], [-10, 54.5]],
    [[-5.5, 50], [1.5, 51], [1.5, 53], [-1, 55], [-2, 58.5], [-5.5, 58], [-5, 55], [-3.5, 52]],
    /* Continental Europe & Scandinavia */
    [
      [-9.5, 37], [-9, 43], [-2, 43.5], [-4.5, 48], [2, 51], [6, 53.5], [9, 57], [11, 55],
      [14, 54], [19, 54.5], [24, 57], [28, 60], [21, 61], [21, 65], [25, 66], [20, 69],
      [29, 71], [32, 69], [40, 67], [44, 66], [60, 69], [60, 52], [47, 46], [39, 45],
      [35, 45], [30, 46], [28, 41], [23, 40], [23, 37], [20, 39], [19, 42], [14, 45],
      [16, 41], [18, 40], [15, 38], [12, 42], [9, 44], [5, 43.5], [3, 42], [-1, 37.5], [-5.5, 36]
    ],
    /* Scandinavian Peninsula (Norway / Sweden) */
    [[5, 59], [5, 62], [11, 65], [17, 69], [25, 71], [24, 66], [19, 63], [17, 59], [14, 55.5], [11, 58]],
    /* Africa */
    [
      [-17, 15], [-16, 21], [-10, 29], [-6, 35.8], [3, 36.8], [10, 37], [11, 33], [20, 32],
      [25, 31.5], [32, 31.5], [34, 28], [38, 21], [43, 12], [51, 11.8], [49, 6], [41, -2],
      [40, -11], [36, -18], [33, -26], [28, -33], [19, -34.5], [17, -28], [14, -22], [12, -14],
      [9, -4], [9, 4], [3, 6], [-4, 5], [-8, 4.5], [-13, 9]
    ],
    /* Madagascar */
    [[44, -25], [47, -25], [50, -15], [49, -12], [46, -16], [43.5, -21]],
    /* Eurasia (Middle East, Russia, Central/South/East Asia) */
    [
      [27, 41], [36, 42], [42, 42], [50, 45], [60, 52], [60, 69], [72, 72], [88, 75],
      [106, 77], [125, 73], [145, 71], [164, 69], [178, 66], [172, 60], [162, 58], [157, 51],
      [162, 55], [142, 54], [140, 48], [135, 44], [131, 42], [129, 35], [126, 35], [126, 39],
      [122, 40], [118, 39], [122, 37], [120, 34], [122, 31], [121, 27], [117, 23], [110, 20],
      [108, 21.5], [106, 17], [109, 13], [105, 9], [102, 13], [100, 13], [103.8, 1.3],
      [100, 5], [98, 15], [94, 16], [91, 22], [87, 21], [80, 13], [77, 8], [73, 18],
      [68, 23], [61, 25], [56, 26], [51, 24], [48, 29], [56, 22], [60, 21], [54, 16],
      [44, 12.5], [41, 18], [36, 27], [34.5, 31.5], [36, 36], [27, 37]
    ],
    /* Sri Lanka, Hainan, Taiwan */
    [[79.6, 6], [81.8, 7], [80.5, 9.5], [79.8, 8]],
    [[108.7, 18.2], [111, 19.8], [109.5, 20]],
    [[120.2, 22], [121.9, 25.1], [121.4, 22.8]],
    /* Japan (Hokkaido, Honshu, Kyushu) */
    [[140, 42], [145, 43.3], [144.5, 44.3], [141.5, 45.4], [140.2, 43]],
    [[130.8, 34], [135, 34.5], [139.8, 35.4], [141, 38.5], [141.4, 41.2], [139.5, 39.5], [136.8, 37], [132, 35]],
    [[129.6, 31.2], [131.6, 32.5], [131, 33.8], [129.8, 33.3]],
    /* Philippines */
    [[120, 14], [122.4, 15], [122, 18.4], [120.2, 17.8]],
    [[122, 6.5], [126.4, 7.2], [125.6, 9.8], [122.5, 8.5]],
    /* Maritime Southeast Asia (Sumatra, Java, Borneo, Sulawesi, New Guinea) */
    [[95.4, 5.5], [99.5, 3], [104.5, -2.5], [105.8, -5.8], [102, -4], [97, 2]],
    [[105.5, -6.5], [114.4, -7.8], [114, -8.6], [106, -7.4]],
    [[109, 1.5], [112, 3.5], [117.5, 6.8], [118.8, 4.5], [117, -1.5], [114, -3.5], [110.5, -2.8]],
    [[119, -5], [121.5, -4], [123, -1], [125, 1.5], [120, 1], [119, -2]],
    [[131, -1.5], [136, -2], [141, -3], [147, -6], [150, -10], [146, -9.5], [141, -8.5], [136, -5], [132, -3.5]],
    /* Australia & Tasmania */
    [
      [114, -22], [122, -17], [126, -14], [131, -12], [136, -12.5], [136, -15], [141, -16],
      [142.5, -11], [146, -17], [150, -22], [153.5, -28], [151, -34], [148, -38], [141, -38],
      [137, -35], [134, -33], [128, -32], [122, -34], [115, -34], [114, -27]
    ],
    [[144.8, -40.8], [148.3, -41], [147.6, -43.4], [145.4, -42.8]],
    /* New Zealand */
    [[173, -35], [178, -37.8], [175, -41.4], [174, -39]],
    [[172.8, -41], [174, -42.5], [170.5, -45.8], [167, -46.4], [168, -44]]
  ];

  var buildPolyBounds = function (rings) {
    return rings.map(function (pts) {
      var minLon = 999;
      var maxLon = -999;
      var minLat = 999;
      var maxLat = -999;
      for (var i = 0; i < pts.length; i += 1) {
        var x = pts[i][0];
        var y = pts[i][1];
        if (x < minLon) minLon = x;
        if (x > maxLon) maxLon = x;
        if (y < minLat) minLat = y;
        if (y > maxLat) maxLat = y;
      }
      return { pts: pts, minLon: minLon, maxLon: maxLon, minLat: minLat, maxLat: maxLat };
    });
  };

  var pointInRing = function (lon, lat, ringObj) {
    if (lon < ringObj.minLon || lon > ringObj.maxLon || lat < ringObj.minLat || lat > ringObj.maxLat) {
      return false;
    }
    var pts = ringObj.pts;
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
      var xi = pts[i][0];
      var yi = pts[i][1];
      var xj = pts[j][0];
      var yj = pts[j][1];
      if (Math.abs(xi - xj) > 170) {
        continue;
      }
      var intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
      if (intersect) {
        inside = !inside;
      }
    }
    return inside;
  };

  /* Each polygon is an array of rings: [exteriorRing, ...holeRings] */
  var landPolygons = FALLBACK_POLYS.map(function (pts) {
    return buildPolyBounds([pts]);
  });

  /* ---- 2. Gentle Visited/Lived Baseline + Global Timezone + Live KV Overlay ---- */
  var baselineHubs = hubNodes
    .map(function (el) {
      return {
        name: el.getAttribute("data-name") || "Footprint",
        lat: parseFloat(el.getAttribute("data-lat")) || 0,
        lon: parseFloat(el.getAttribute("data-lon")) || 0,
        tier: Math.max(1, Math.min(4, parseInt(el.getAttribute("data-tier"), 10) || 1)),
        spread: parseFloat(el.getAttribute("data-spread")) || 7.5
      };
    })
    .filter(function (h) { return !isNaN(h.lat) && !isNaN(h.lon); });

  var tzCoords = {
    "Asia/Hong_Kong": { name: "Hong Kong", lat: 22.32, lon: 114.17, spread: 6.5 },
    "Asia/Macau": { name: "Macau", lat: 22.20, lon: 113.54, spread: 5.8 },
    "Asia/Shanghai": { name: "China", lat: 31.23, lon: 121.47, spread: 8.8 },
    "Asia/Chongqing": { name: "Chongqing & Chengdu", lat: 30.57, lon: 104.07, spread: 8.5 },
    "Asia/Urumqi": { name: "Western China", lat: 43.82, lon: 87.62, spread: 9.0 },
    "Asia/Taipei": { name: "Taipei", lat: 25.03, lon: 121.56, spread: 6.0 },
    "Asia/Singapore": { name: "Singapore", lat: 1.35, lon: 103.82, spread: 6.0 },
    "Asia/Tokyo": { name: "Tokyo", lat: 35.68, lon: 139.69, spread: 7.8 },
    "Asia/Seoul": { name: "Seoul", lat: 37.57, lon: 126.98, spread: 6.8 },
    "Asia/Bangkok": { name: "Bangkok", lat: 13.76, lon: 100.50, spread: 7.5 },
    "Asia/Ho_Chi_Minh": { name: "Vietnam", lat: 10.82, lon: 106.63, spread: 7.5 },
    "Asia/Kuala_Lumpur": { name: "Malaysia", lat: 3.14, lon: 101.69, spread: 7.0 },
    "Asia/Jakarta": { name: "Indonesia", lat: -6.21, lon: 106.85, spread: 8.2 },
    "Asia/Manila": { name: "Philippines", lat: 14.60, lon: 120.98, spread: 7.5 },
    "Asia/Kolkata": { name: "India", lat: 19.08, lon: 72.88, spread: 8.8 },
    "Asia/Dubai": { name: "Dubai", lat: 25.20, lon: 55.27, spread: 7.0 },
    "Asia/Jerusalem": { name: "Israel", lat: 32.09, lon: 34.78, spread: 6.5 },
    "Europe/London": { name: "United Kingdom", lat: 51.51, lon: -0.13, spread: 8.0 },
    "Europe/Dublin": { name: "Ireland", lat: 53.35, lon: -6.26, spread: 6.8 },
    "Europe/Zurich": { name: "Switzerland", lat: 47.37, lon: 8.54, spread: 7.0 },
    "Europe/Berlin": { name: "Germany", lat: 50.11, lon: 8.68, spread: 8.0 },
    "Europe/Paris": { name: "France", lat: 48.86, lon: 2.35, spread: 7.8 },
    "Europe/Rome": { name: "Italy", lat: 45.46, lon: 9.19, spread: 7.6 },
    "Europe/Madrid": { name: "Spain", lat: 40.42, lon: -3.70, spread: 7.8 },
    "Europe/Amsterdam": { name: "Netherlands", lat: 52.37, lon: 4.90, spread: 6.8 },
    "Europe/Brussels": { name: "Belgium", lat: 50.85, lon: 4.35, spread: 6.5 },
    "Europe/Vienna": { name: "Austria", lat: 48.21, lon: 16.37, spread: 7.0 },
    "Europe/Stockholm": { name: "Sweden", lat: 59.33, lon: 18.07, spread: 8.2 },
    "Europe/Oslo": { name: "Norway", lat: 59.91, lon: 10.75, spread: 8.2 },
    "Europe/Copenhagen": { name: "Denmark", lat: 55.68, lon: 12.57, spread: 6.8 },
    "Europe/Helsinki": { name: "Finland", lat: 60.17, lon: 24.94, spread: 8.0 },
    "Europe/Warsaw": { name: "Poland", lat: 52.23, lon: 21.01, spread: 7.6 },
    "Europe/Moscow": { name: "Moscow", lat: 55.76, lon: 37.62, spread: 8.8 },
    "America/Los_Angeles": { name: "San Francisco Bay Area", lat: 37.62, lon: -122.25, spread: 9.0 },
    "America/Vancouver": { name: "Vancouver", lat: 49.28, lon: -123.12, spread: 8.0 },
    "America/Denver": { name: "Mountain US", lat: 39.74, lon: -104.99, spread: 8.5 },
    "America/Chicago": { name: "Chicago & Midwest", lat: 41.88, lon: -87.63, spread: 8.8 },
    "America/New_York": { name: "New York & Boston", lat: 41.40, lon: -73.20, spread: 9.0 },
    "America/Toronto": { name: "Toronto & Montreal", lat: 44.50, lon: -77.50, spread: 8.5 },
    "America/Mexico_City": { name: "Mexico", lat: 19.43, lon: -99.13, spread: 8.2 },
    "America/Sao_Paulo": { name: "Brazil", lat: -23.55, lon: -46.63, spread: 8.8 },
    "Australia/Sydney": { name: "Sydney & Melbourne", lat: -35.50, lon: 148.00, spread: 8.5 },
    "Pacific/Auckland": { name: "New Zealand", lat: -36.85, lon: 174.76, spread: 7.5 }
  };

  var viewerTzHub = null;
  try {
    var userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (userTz && tzCoords[userTz]) {
      viewerTzHub = tzCoords[userTz];
    }
  } catch (e) {}

  /* Overlay real visitor hubs ON TOP OF gentle lived/visited baseline without erasing baseline */
  var mergeFootprintLayers = function (liveList) {
    var merged = baselineHubs.map(function (b) {
      return { name: b.name, lat: b.lat, lon: b.lon, tier: b.tier, spread: b.spread, isBase: true };
    });

    if (Array.isArray(liveList)) {
      for (var i = 0; i < liveList.length; i += 1) {
        var lv = liveList[i];
        var lat = Number(lv.lat);
        var lon = Number(lv.lon);
        var tier = Math.max(1, Math.min(4, Number(lv.tier) || 1));
        var spread = Math.max(5.2, Math.min(13.0, Number(lv.spread) || 7.8));
        if (isNaN(lat) || isNaN(lon)) { continue; }

        var matchIdx = -1;
        var bestDist = 4.2;
        for (var j = 0; j < merged.length; j += 1) {
          var d = Math.hypot(merged[j].lat - lat, merged[j].lon - lon);
          if (d < bestDist) { bestDist = d; matchIdx = j; }
        }
        if (matchIdx >= 0) {
          var cur = merged[matchIdx];
          var boosted = Math.max(cur.tier, tier) + (tier >= cur.tier ? 1 : 0);
          cur.tier = Math.min(4, boosted);
          cur.spread = Math.max(cur.spread, spread);
        } else {
          merged.push({ name: String(lv.name || "Visitor"), lat: lat, lon: lon, tier: tier, spread: spread, isBase: false });
        }
      }
    }

    if (viewerTzHub) {
      var foundTz = -1;
      for (var t = 0; t < merged.length; t += 1) {
        if (Math.hypot(merged[t].lat - viewerTzHub.lat, merged[t].lon - viewerTzHub.lon) < 4.2) {
          foundTz = t; break;
        }
      }
      if (foundTz >= 0) {
        merged[foundTz].tier = Math.max(merged[foundTz].tier, 2);
      } else {
        merged.push({ name: viewerTzHub.name, lat: viewerTzHub.lat, lon: viewerTzHub.lon, tier: 2, spread: viewerTzHub.spread || 7.5, isBase: false });
      }
    }
    return merged;
  };

  var hubs = mergeFootprintLayers([]);

  /* ---- 3. Build Land Mask + 4-Tier Relative Intensity Grid ---- */
  var gridLand = new Uint8Array(COLS * ROWS);
  var gridTier = new Uint8Array(COLS * ROWS);
  var gridOwner = new Int16Array(COLS * ROWS);

  var recomputeGrid = function () {
    var r;
    var c;
    var idx = 0;

    for (r = 0; r < ROWS; r += 1) {
      var lat = rowToLat(r);
      for (c = 0; c < COLS; c += 1, idx += 1) {
        var lon = colToLon(c);
        var onLand = 0;
        for (var p = 0; p < landPolygons.length; p += 1) {
          var rings = landPolygons[p];
          if (pointInRing(lon, lat, rings[0])) {
            var inHole = false;
            for (var h = 1; h < rings.length; h += 1) {
              if (pointInRing(lon, lat, rings[h])) {
                inHole = true;
                break;
              }
            }
            if (!inHole) {
              onLand = 1;
              break;
            }
          }
        }
        gridLand[idx] = onLand;
        gridTier[idx] = 0;
        gridOwner[idx] = -1;
      }
    }

    /* Guarantee tiny island city-states (e.g. Singapore, Hong Kong) always have a crisp land dot */
    for (var hi = 0; hi < hubs.length; hi += 1) {
      var hc = lonToCol(hubs[hi].lon);
      var hr = latToRow(hubs[hi].lat);
      gridLand[hr * COLS + hc] = 1;
    }

    /* Compute smooth radial relative heat tier (1..4) across land dots */
    idx = 0;
    for (r = 0; r < ROWS; r += 1) {
      var dLat = rowToLat(r);
      for (c = 0; c < COLS; c += 1, idx += 1) {
        if (!gridLand[idx]) {
          continue;
        }
        var dLon = colToLon(c);
        var bestVal = 0;
        var secondVal = 0;
        var bestHub = -1;
        var nearestDist = 9999;

        for (var k = 0; k < hubs.length; k += 1) {
          var hub = hubs[k];
          var cosScale = Math.cos((hub.lat * Math.PI) / 180);
          var dist = Math.hypot((dLon - hub.lon) * cosScale, (dLat - hub.lat) * 1.12);
          var sigma = (hub.spread || 8.5) * 0.56;
          if (dist > sigma * 2.85) {
            continue;
          }
          var contrib = (hub.tier / 4) * Math.exp(-(dist * dist) / (2 * sigma * sigma));
          if (contrib > bestVal) {
            secondVal = bestVal;
            bestVal = contrib;
          } else if (contrib > secondVal) {
            secondVal = contrib;
          }
          if (contrib > 0.08 && dist < nearestDist) {
            nearestDist = dist;
            bestHub = k;
          }
        }

        var combined = Math.min(1.05, bestVal + secondVal * 0.16);
        var qTier = 0;
        if (combined >= 0.72) {
          qTier = 4;
        } else if (combined >= 0.45) {
          qTier = 3;
        } else if (combined >= 0.23) {
          qTier = 2;
        } else if (combined >= 0.09) {
          qTier = 1;
        }
        gridTier[idx] = qTier;
        gridOwner[idx] = qTier > 0 ? bestHub : -1;
      }
    }

    /* Ensure each hub's anchor dot displays at least its configured tier */
    for (var m = 0; m < hubs.length; m += 1) {
      var mc = lonToCol(hubs[m].lon);
      var mr = latToRow(hubs[m].lat);
      var midx = mr * COLS + mc;
      if (hubs[m].tier > gridTier[midx]) {
        gridTier[midx] = hubs[m].tier;
      }
      gridOwner[midx] = m;
    }
  };

  /* ---- 4. Crisp High-DPI 2D Canvas Renderer (Theme-Reactive) ---- */
  var hoveredHubIdx = -1;
  var hoverBoost = 0;
  var rafId = 0;

  var readThemeColors = function () {
    var cs = window.getComputedStyle(document.documentElement);
    return [
      (cs.getPropertyValue("--vmap-t0") || "").trim() || "#dfe3eb",
      (cs.getPropertyValue("--vmap-t1") || "").trim() || "#c6dbff",
      (cs.getPropertyValue("--vmap-t2") || "").trim() || "#84adff",
      (cs.getPropertyValue("--vmap-t3") || "").trim() || "#4778e0",
      (cs.getPropertyValue("--vmap-t4") || "").trim() || "#2456c9"
    ];
  };

  var drawMap = function () {
    var rectW = stage.clientWidth || 896;
    var rectH = Math.round((rectW * ROWS) / COLS);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.round(rectW * dpr) || canvas.height !== Math.round(rectH * dpr)) {
      canvas.width = Math.round(rectW * dpr);
      canvas.height = Math.round(rectH * dpr);
    }

    var ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rectW, rectH);

    var colors = readThemeColors();
    var stepX = rectW / COLS;
    var stepY = rectH / ROWS;
    var baseR = Math.max(1.15, Math.min(stepX, stepY) * 0.34);
    var tierRadii = [
      baseR * 0.94,
      baseR * 1.02,
      baseR * 1.09,
      baseR * 1.17,
      baseR * 1.25
    ];

    /* Batch draw by tier for crisp, ultra-fast rendering */
    for (var t = 0; t <= 4; t += 1) {
      ctx.fillStyle = colors[t];
      ctx.beginPath();
      var rDot = tierRadii[t];
      var idx = 0;
      for (var row = 0; row < ROWS; row += 1) {
        var py = (row + 0.5) * stepY;
        for (var col = 0; col < COLS; col += 1, idx += 1) {
          if (!gridLand[idx] || gridTier[idx] !== t) {
            continue;
          }
          var isHovOwner = hoveredHubIdx >= 0 && gridOwner[idx] === hoveredHubIdx;
          var rad = isHovOwner ? rDot * (1 + 0.18 * hoverBoost) : rDot;
          var px = (col + 0.5) * stepX;
          ctx.moveTo(px + rad, py);
          ctx.arc(px, py, rad, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
  };

  var animateHoverStep = function () {
    rafId = 0;
    var goal = hoveredHubIdx >= 0 ? 1 : 0;
    hoverBoost += (goal - hoverBoost) * 0.26;
    drawMap();
    if (Math.abs(goal - hoverBoost) > 0.02) {
      rafId = window.requestAnimationFrame(animateHoverStep);
    }
  };

  var triggerRedraw = function () {
    if (!rafId) {
      rafId = window.requestAnimationFrame(animateHoverStep);
    }
  };

  /* ---- 5. Hover Tooltip Interaction (Zero Numbers) ---- */
  var updateTooltipPosition = function (hubIdx) {
    if (!tooltip || !tipPlace || !tipTier || hubIdx < 0 || !hubs[hubIdx]) {
      if (tooltip) {
        tooltip.hidden = true;
      }
      return;
    }
    var hub = hubs[hubIdx];
    tipPlace.textContent = hub.name;
    tipTier.textContent = TIER_LABELS[hub.tier] || "Active";
    tooltip.hidden = false;

    var sw = stage.clientWidth || 896;
    var sh = canvas.clientHeight || Math.round((sw * ROWS) / COLS);
    var hx = ((lonToCol(hub.lon) + 0.5) / COLS) * sw;
    var hy = ((latToRow(hub.lat) + 0.5) / ROWS) * sh;
    var tipW = tooltip.offsetWidth || 150;
    var tipH = tooltip.offsetHeight || 30;

    var tx = hx + 12;
    if (tx + tipW > sw - 8) {
      tx = hx - tipW - 12;
    }
    tx = Math.max(8, Math.min(sw - tipW - 8, tx));
    var ty = Math.max(6, Math.min(sh - tipH - 6, hy - tipH * 0.5));

    tooltip.style.setProperty("--vt-x", Math.round(tx) + "px");
    tooltip.style.setProperty("--vt-y", Math.round(ty) + "px");
  };

  canvas.addEventListener("mousemove", function (e) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    var col = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    var row = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
      return;
    }

    /* Search exact cell or 1-cell neighborhood for comfortable touch/hover feel */
    var foundOwner = -1;
    var bestTier = 0;
    for (var dr = -1; dr <= 1; dr += 1) {
      for (var dc = -1; dc <= 1; dc += 1) {
        var nr = row + dr;
        var nc = col + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
          var cellIdx = nr * COLS + nc;
          if (gridTier[cellIdx] > bestTier && gridOwner[cellIdx] >= 0) {
            bestTier = gridTier[cellIdx];
            foundOwner = gridOwner[cellIdx];
          }
        }
      }
    }

    if (foundOwner !== hoveredHubIdx) {
      hoveredHubIdx = foundOwner;
      canvas.style.cursor = foundOwner >= 0 ? "pointer" : "default";
      updateTooltipPosition(foundOwner);
      triggerRedraw();
    }
  });

  canvas.addEventListener("mouseleave", function () {
    if (hoveredHubIdx !== -1) {
      hoveredHubIdx = -1;
      canvas.style.cursor = "default";
      if (tooltip) {
        tooltip.hidden = true;
      }
      triggerRedraw();
    }
  });

  /* ---- 6. Progressive Natural Earth 1:110m TopoJSON Coastline Upgrade ---- */
  var decodeTopoJsonLand = function (topo) {
    if (!topo || !topo.arcs || !topo.transform || !topo.objects || !topo.objects.land) {
      return null;
    }
    var sx = topo.transform.scale[0];
    var sy = topo.transform.scale[1];
    var tx = topo.transform.translate[0];
    var ty = topo.transform.translate[1];

    var decodedArcs = topo.arcs.map(function (arc) {
      var x = 0;
      var y = 0;
      var out = new Array(arc.length);
      for (var i = 0; i < arc.length; i += 1) {
        x += arc[i][0];
        y += arc[i][1];
        out[i] = [x * sx + tx, y * sy + ty];
      }
      return out;
    });

    var stitchRing = function (arcIndexes) {
      var ring = [];
      for (var i = 0; i < arcIndexes.length; i += 1) {
        var aIdx = arcIndexes[i];
        var seg = aIdx >= 0 ? decodedArcs[aIdx] : decodedArcs[~aIdx].slice().reverse();
        for (var j = i === 0 ? 0 : 1; j < seg.length; j += 1) {
          ring.push(seg[j]);
        }
      }
      return ring;
    };

    var polys = [];
    var extractGeom = function (geom) {
      if (!geom) {
        return;
      }
      if (geom.type === "Polygon" && geom.arcs) {
        polys.push(buildPolyBounds(geom.arcs.map(stitchRing)));
      } else if (geom.type === "MultiPolygon" && geom.arcs) {
        for (var i = 0; i < geom.arcs.length; i += 1) {
          polys.push(buildPolyBounds(geom.arcs[i].map(stitchRing)));
        }
      } else if (geom.type === "GeometryCollection" && geom.geometries) {
        for (var g = 0; g < geom.geometries.length; g += 1) {
          extractGeom(geom.geometries[g]);
        }
      }
    };

    extractGeom(topo.objects.land);
    return polys.length ? polys : null;
  };

  /* Initial instant offline render */
  recomputeGrid();
  drawMap();

  /* Upgrade to exact Natural Earth 1:110m coastlines when network is reachable */
  if (window.fetch) {
    window
      .fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json", { mode: "cors" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (topo) {
        var nePolys = decodeTopoJsonLand(topo);
        if (nePolys) {
          landPolygons = nePolys;
          recomputeGrid();
          drawMap();
        }
      })
      .catch(function () {});
  }

  /* Live Privacy-Preserving Cloudflare Worker + KV Overlay (session-deduplicated) */
  var liveEndpoint = ((window.VISITOR_FOOTPRINTS_ENDPOINT || root.getAttribute("data-endpoint")) || "").trim();
  var applyLiveHubs = function (liveHubs) {
    if (!Array.isArray(liveHubs) || !liveHubs.length) { return; }
    hubs = mergeFootprintLayers(liveHubs);
    recomputeGrid();
    drawMap();
  };

  /* Optional ?vmap_demo=1 preview parameter to inspect live global overlay locally */
  try {
    if (window.location && String(window.location.search || "").indexOf("vmap_demo=1") !== -1) {
      applyLiveHubs([
        { name: "Hong Kong", lat: 22.32, lon: 114.17, tier: 4, spread: 7.5 },
        { name: "San Francisco Bay Area", lat: 37.62, lon: -122.25, tier: 4, spread: 9.2 },
        { name: "New York & Boston", lat: 41.40, lon: -73.20, tier: 3, spread: 9.0 },
        { name: "Beijing", lat: 39.90, lon: 116.40, tier: 3, spread: 9.5 },
        { name: "Tokyo", lat: 35.68, lon: 139.69, tier: 3, spread: 7.8 },
        { name: "United Kingdom", lat: 51.51, lon: -0.13, tier: 2, spread: 8.0 },
        { name: "Germany", lat: 50.11, lon: 8.68, tier: 2, spread: 8.0 },
        { name: "Seoul", lat: 37.57, lon: 126.98, tier: 2, spread: 6.5 },
        { name: "Sydney", lat: -33.87, lon: 151.21, tier: 1, spread: 8.2 }
      ]);
    }
  } catch (e) {}

  if (liveEndpoint && window.fetch) {
    var isFileProto = Boolean(window.location && window.location.protocol === "file:");
    var checkedIn = false;
    try {
      var cachedJson = sessionStorage.getItem("vmap_live_hubs_v1");
      if (cachedJson) { applyLiveHubs(JSON.parse(cachedJson)); }
      checkedIn = sessionStorage.getItem("vmap_checked_in_v1") === "1";
    } catch (e) {}

    var reqMethod = (isFileProto || checkedIn) ? "GET" : "POST";
    window
      .fetch(liveEndpoint, { method: reqMethod, mode: "cors", credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (payload) {
        if (payload && Array.isArray(payload.hubs)) {
          try {
            sessionStorage.setItem("vmap_checked_in_v1", "1");
            sessionStorage.setItem("vmap_live_hubs_v1", JSON.stringify(payload.hubs));
          } catch (e) {}
          applyLiveHubs(payload.hubs);
        }
      })
      .catch(function () {});
  }

  /* Re-render automatically on window resize or light/dark theme toggle */
  window.addEventListener("resize", function () {
    drawMap();
    if (hoveredHubIdx >= 0) {
      updateTooltipPosition(hoveredHubIdx);
    }
  });

  if (window.MutationObserver) {
    var themeObs = new window.MutationObserver(function () {
      drawMap();
    });
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });
  }
})();

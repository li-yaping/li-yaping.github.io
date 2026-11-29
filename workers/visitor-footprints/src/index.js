/**
 * Cloudflare Worker + KV: Privacy-Preserving Global Visitor Footprints
 * Binding required: FOOTPRINTS_KV (Cloudflare KV Namespace)
 */
const STORE_KEY = "footprints:v1";
const DEDUP_TTL = 86400;
const MAX_HUBS = 72;
const GRID_DEG = 3.5;
const DEFAULT_HOSTS = ["li-yaping.github.io", "localhost", "127.0.0.1"];
const BOT_RE = /bot|crawl|spider|slurp|curl|wget|python|headless|lighthouse|pagespeed|uptimerobot|pingdom|preview|facebookexternalhit|discordbot|slackbot/i;

const COUNTRIES = {
  HK: ["Hong Kong", 22.32, 114.17, 6.5], MO: ["Macau", 22.20, 113.54, 5.8],
  TW: ["Taiwan", 25.03, 121.56, 6.2], SG: ["Singapore", 1.35, 103.82, 6.0],
  CN: ["China", 31.23, 121.47, 9.0], JP: ["Japan", 35.68, 139.69, 7.8],
  KR: ["South Korea", 37.57, 126.98, 6.8], US: ["United States", 37.77, -122.42, 9.2],
  CA: ["Canada", 43.65, -79.38, 9.2], GB: ["United Kingdom", 51.51, -0.13, 8.0],
  IE: ["Ireland", 53.35, -6.26, 6.8], CH: ["Switzerland", 47.37, 8.54, 7.0],
  DE: ["Germany", 50.11, 8.68, 8.2], FR: ["France", 48.86, 2.35, 8.0],
  IT: ["Italy", 45.46, 9.19, 7.8], ES: ["Spain", 40.42, -3.70, 8.0],
  PT: ["Portugal", 38.72, -9.14, 7.0], NL: ["Netherlands", 52.37, 4.90, 6.8],
  BE: ["Belgium", 50.85, 4.35, 6.5], AT: ["Austria", 48.21, 16.37, 7.0],
  SE: ["Sweden", 59.33, 18.07, 8.5], NO: ["Norway", 59.91, 10.75, 8.5],
  DK: ["Denmark", 55.68, 12.57, 7.0], FI: ["Finland", 60.17, 24.94, 8.2],
  IS: ["Iceland", 64.15, -21.94, 7.0], PL: ["Poland", 52.23, 21.01, 7.8],
  CZ: ["Czechia", 50.08, 14.44, 7.0], HU: ["Hungary", 47.50, 19.04, 7.0],
  RO: ["Romania", 44.43, 26.10, 7.5], GR: ["Greece", 37.98, 23.73, 7.2],
  TR: ["Turkey", 41.01, 28.98, 8.2], IL: ["Israel", 32.09, 34.78, 6.5],
  AE: ["United Arab Emirates", 25.20, 55.27, 7.2], SA: ["Saudi Arabia", 24.71, 46.68, 8.5],
  IN: ["India", 19.08, 72.88, 9.2], PK: ["Pakistan", 31.52, 74.36, 8.2],
  TH: ["Thailand", 13.76, 100.50, 7.8], VN: ["Vietnam", 21.03, 105.85, 7.8],
  MY: ["Malaysia", 3.14, 101.69, 7.2], ID: ["Indonesia", -6.21, 106.85, 8.8],
  PH: ["Philippines", 14.60, 120.98, 7.8], AU: ["Australia", -33.87, 151.21, 9.0],
  NZ: ["New Zealand", -36.85, 174.76, 7.5], RU: ["Russia", 55.76, 37.62, 9.5],
  MX: ["Mexico", 19.43, -99.13, 8.5], BR: ["Brazil", -23.55, -46.63, 9.2],
  AR: ["Argentina", -34.60, -58.38, 8.8], CL: ["Chile", -33.45, -70.67, 8.2],
  EG: ["Egypt", 30.04, 31.24, 8.0], ZA: ["South Africa", -33.92, 18.42, 8.2]
};
const SINGLE_HUB = { HK: 1, SG: 1, MO: 1 };

function parseHost(val) {
  if (!val) return "";
  try { return new URL(val).hostname.toLowerCase(); } catch (_) { return ""; }
}

function isAllowed(req, env) {
  const list = env && env.ALLOWED_ORIGINS
    ? String(env.ALLOWED_ORIGINS).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
    : DEFAULT_HOSTS;
  if (list.includes("*")) return true;
  const h = parseHost(req.headers.get("Origin")) || parseHost(req.headers.get("Referer"));
  return Boolean(h) && list.some((a) => h === a || h.endsWith("." + a));
}

function corsHeaders(req, env) {
  const orig = req.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": isAllowed(req, env) && orig ? orig : "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

async function sha256Short(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf).slice(0, 12)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cleanStr(s) {
  return String(s || "").replace(/[^\w\s.,'&()-]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
}

function resolveBucket(cf) {
  if (!cf || typeof cf !== "object") return null;
  const code = String(cf.country || "").toUpperCase();
  if (!code || code === "XX" || code === "T1") return null;
  const m = COUNTRIES[code];
  if (SINGLE_HUB[code] && m) {
    return { key: "reg:" + code, name: m[0], lat: m[1], lon: m[2], spread: m[3] };
  }
  let lat = parseFloat(cf.latitude), lon = parseFloat(cf.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (Math.abs(lat) < 0.05 && Math.abs(lon) < 0.05)) {
    if (!m) return null;
    lat = m[1]; lon = m[2];
  }
  const lb = (Math.round(lat / GRID_DEG) * GRID_DEG).toFixed(1);
  const ob = (Math.round(lon / GRID_DEG) * GRID_DEG).toFixed(1);
  const city = cleanStr(cf.city), region = cleanStr(cf.region), cname = m ? m[0] : code;
  let name = cname;
  if (city && city.toLowerCase() !== cname.toLowerCase()) {
    name = ["US", "CA", "CN", "AU"].includes(code) ? city : `${city}, ${cname}`;
  } else if (region && region.toLowerCase() !== cname.toLowerCase()) {
    name = `${region}, ${cname}`;
  }
  return { key: `cell:${code}:${lb}:${ob}`, name, lat: Number(lat.toFixed(2)), lon: Number(lon.toFixed(2)), spread: m ? m[3] : 7.8 };
}

function toNormalizedHubs(store) {
  const list = Object.values((store && store.cells) || {}).filter(
    (c) => c && c.hits > 0 && Number.isFinite(c.lat) && Number.isFinite(c.lon)
  );
  if (!list.length) return [];
  list.sort((a, b) => b.hits - a.hits);
  const top = list.slice(0, MAX_HUBS);
  const maxH = top[0].hits;
  return top.map((c) => {
    let tier = 1;
    if (maxH === 2) tier = c.hits >= 2 ? 2 : 1;
    else if (maxH === 3) tier = c.hits >= 3 ? 3 : c.hits === 2 ? 2 : 1;
    else if (maxH >= 4) {
      const r = Math.log1p(c.hits) / Math.log1p(maxH);
      tier = r >= 0.78 ? 4 : r >= 0.52 ? 3 : r >= 0.26 ? 2 : 1;
    }
    return { name: c.name, lat: c.lat, lon: c.lon, tier, spread: c.spread || 7.8 };
  });
}

async function loadStore(env) {
  if (env && env.FOOTPRINTS_KV) {
    try {
      const d = await env.FOOTPRINTS_KV.get(STORE_KEY, "json");
      if (d && d.cells) return d;
    } catch (_) {}
  }
  return { cells: {}, updatedAt: new Date().toISOString() };
}

export default {
  async fetch(request, env, ctx) {
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const path = new URL(request.url).pathname;
    if (path !== "/" && path !== "/footprints" && path !== "/api/footprints") {
      return new Response(JSON.stringify({ ok: false }), { status: 404, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const store = await loadStore(env);
    if (request.method === "POST") {
      const ua = request.headers.get("User-Agent") || "";
      const bucket = resolveBucket(request.cf);
      if (isAllowed(request, env) && ua && !BOT_RE.test(ua) && bucket && env && env.FOOTPRINTS_KV) {
        const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
        const day = new Date().toISOString().slice(0, 10);
        const salt = (env && env.HASH_SALT) || "yaping-footprints-v1";
        const dKey = "dedup:" + (await sha256Short(`${ip}|${day}|${bucket.key}|${salt}`));
        if (!(await env.FOOTPRINTS_KV.get(dKey))) {
          const cur = store.cells[bucket.key];
          if (cur) {
            cur.hits = (cur.hits || 0) + 1;
            cur.lat = Number((cur.lat * 0.8 + bucket.lat * 0.2).toFixed(2));
            cur.lon = Number((cur.lon * 0.8 + bucket.lon * 0.2).toFixed(2));
            if (bucket.name.length > (cur.name || "").length) cur.name = bucket.name;
          } else {
            store.cells[bucket.key] = { name: bucket.name, lat: bucket.lat, lon: bucket.lon, spread: bucket.spread, hits: 1 };
          }
          store.updatedAt = new Date().toISOString();
          const p = Promise.all([
            env.FOOTPRINTS_KV.put(dKey, "1", { expirationTtl: DEDUP_TTL }),
            env.FOOTPRINTS_KV.put(STORE_KEY, JSON.stringify(store))
          ]);
          if (ctx && ctx.waitUntil) ctx.waitUntil(p); else await p;
        }
      }
      return new Response(JSON.stringify({ ok: true, updatedAt: store.updatedAt, hubs: toNormalizedHubs(store) }), {
        status: 200, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
      });
    }

    if (request.method === "GET") {
      return new Response(JSON.stringify({ ok: true, updatedAt: store.updatedAt, hubs: toNormalizedHubs(store) }), {
        status: 200, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=45" }
      });
    }

    return new Response(JSON.stringify({ ok: false }), { status: 405, headers: { ...cors, "Content-Type": "application/json" } });
  }
};

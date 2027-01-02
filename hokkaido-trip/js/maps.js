// =====================================================================
//  100% 免費互動地圖模組（Leaflet + 多圖源自動備援 + OSRM 實際道路路線 + 北海道地點庫/OSM 搜尋）
//  無需任何 Google Maps API Key 或信用卡！
//  同時保留一鍵開啟手機 Google Maps App 查實時電車/巴士/步行/的士路線。
// =====================================================================
import { HOKKAIDO_PLACES } from './seed.js';

let lMap, lTileLayer, lLayerGroup, lPopup, resizeObs;
let osrmFails = 0;

export const TILE_STYLES = [
  {
    id: 'osm',
    label: '🗺️ 標準街道',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    opts: { attribution: '&copy; OpenStreetMap', maxZoom: 19 },
  },
  {
    id: 'gsi',
    label: '🇯🇵 日本詳細',
    url: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',
    opts: { attribution: '&copy; 日本國土地理院 (GSI)', maxZoom: 18 },
  },
  {
    id: 'carto',
    label: '✨ 清爽風格',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
    opts: { attribution: '&copy; OpenStreetMap &copy; CARTO', subdomains: 'abcd', maxZoom: 19 },
  },
  {
    id: 'esri',
    label: '🌐 Esri 街道',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    opts: { attribution: '&copy; Esri', maxZoom: 18 },
  },
  {
    id: 'sat',
    label: '🛰️ 衛星實景',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    opts: { attribution: '&copy; Esri', maxZoom: 18 },
  },
];

const STYLE_KEY = 'hk-map-style-v1';
let curStyleId = localStorage.getItem(STYLE_KEY) || 'osm';
if (!TILE_STYLES.some((s) => s.id === curStyleId)) curStyleId = 'osm';

export const state = { ready: false, engine: 'leaflet', error: null };
export const isReady = () => state.ready;
export const getEngine = () => state.engine;
export const getTileStyle = () => TILE_STYLES.find((s) => s.id === curStyleId) || TILE_STYLES[0];

// ---------------- Multi-CDN Leaflet Loader ----------------
const LEAFLET_JS_CDNS = [
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
];

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = src;
    sc.async = true;
    sc.onload = () => (window.L ? resolve(window.L) : reject(new Error('Leaflet global missing')));
    sc.onerror = () => { sc.remove(); reject(new Error('Failed to load ' + src)); };
    document.head.append(sc);
  });
}

async function loadLeafletAssets() {
  if (window.L) return window.L;
  let lastErr;
  for (const url of LEAFLET_JS_CDNS) {
    try { return await loadScript(url); }
    catch (e) { lastErr = e; console.warn('Leaflet CDN failed, trying next:', url); }
  }
  throw lastErr || new Error('未能載入免費地圖引擎');
}

export async function initFreeMap(el, { onMapClick, onStyleChange }) {
  const L = await loadLeafletAssets();
  if (lMap) { lMap.remove(); lMap = null; }
  el.innerHTML = '';

  lMap = L.map(el, {
    center: [42.85, 141.25],
    zoom: 8,
    zoomControl: true,
    tap: true,
  });

  applyTileLayer(curStyleId, { autoFallback: true, onStyleChange });
  lLayerGroup = L.layerGroup().addTo(lMap);
  lPopup = L.popup({ maxWidth: 290, autoPanPadding: [24, 52] });

  lMap.on('click', (e) => {
    onMapClick?.({ lat: e.latlng.lat, lng: e.latlng.lng });
  });

  if (typeof ResizeObserver !== 'undefined') {
    resizeObs?.disconnect();
    resizeObs = new ResizeObserver(() => {
      if (lMap) lMap.invalidateSize({ animate: false });
    });
    resizeObs.observe(el);
  }
  window.addEventListener('resize', resize);

  state.ready = true;
  state.engine = 'leaflet';
  setTimeout(() => lMap?.invalidateSize(), 120);
  setTimeout(() => lMap?.invalidateSize(), 500);
  return lMap;
}

function applyTileLayer(styleId, { autoFallback = false, onStyleChange, tried = new Set() } = {}) {
  if (!lMap || !window.L) return;
  const spec = TILE_STYLES.find((s) => s.id === styleId) || TILE_STYLES[0];
  curStyleId = spec.id;
  localStorage.setItem(STYLE_KEY, curStyleId);
  if (lTileLayer) lMap.removeLayer(lTileLayer);

  let errCount = 0;
  let loadedCount = 0;
  tried.add(spec.id);

  const layer = window.L.tileLayer(spec.url, spec.opts);
  layer.on('tileload', () => { loadedCount++; });
  layer.on('tileerror', () => {
    errCount++;
    // 如果呢個圖源連續載入失敗且完全冇成功圖塊，自動切換去下一個可用嘅免費圖源
    if (autoFallback && loadedCount === 0 && errCount >= 3) {
      const next = TILE_STYLES.find((s) => !tried.has(s.id) && s.id !== 'sat');
      if (next) {
        console.warn(`圖源 ${spec.id} 載入失敗，自動切換去 ${next.id}`);
        applyTileLayer(next.id, { autoFallback: true, onStyleChange, tried });
      }
    }
  });

  layer.addTo(lMap);
  lTileLayer = layer;
  onStyleChange?.(spec);
}

export function setTileStyle(styleId, onStyleChange) {
  applyTileLayer(styleId, { autoFallback: false, onStyleChange });
}

export function cycleTileStyle(onStyleChange) {
  const idx = TILE_STYLES.findIndex((s) => s.id === curStyleId);
  const next = TILE_STYLES[(idx + 1) % TILE_STYLES.length];
  applyTileLayer(next.id, { autoFallback: false, onStyleChange });
  return next;
}

export function resize() {
  if (lMap) {
    setTimeout(() => lMap?.invalidateSize(), 60);
    setTimeout(() => lMap?.invalidateSize(), 300);
  }
}

export function setDropMode(on) {
  const el = lMap?.getContainer?.();
  if (el) el.classList.toggle('drop-mode', !!on);
}

// ---------------- 免費道路路線計算與快取 (OSRM) ----------------
const CACHE_KEY = 'hk-route-cache-v2';
let cache = {};
try { cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch { cache = {}; }
const pending = new Map();
let saveTimer;

function saveCache() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const keys = Object.keys(cache);
    if (keys.length > 500) keys.slice(0, keys.length - 500).forEach((k) => delete cache[k]);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch { /* quota */ }
  }, 500);
}

const keyOf = (a, b, api) => `leaflet|${api}|${(+a.lat).toFixed(4)},${(+a.lng).toFixed(4)}|${(+b.lat).toFixed(4)},${(+b.lng).toFixed(4)}`;

function encode(path) {
  const step = Math.max(1, Math.floor(path.length / 120));
  return { p: path.filter((_, i) => i % step === 0 || i === path.length - 1).map((x) => [+x.lat.toFixed(5), +x.lng.toFixed(5)]) };
}

function decode(c) {
  if (Array.isArray(c.p)) return c.p.map((x) => (Array.isArray(x) ? { lat: x[0], lng: x[1] } : x));
  return null;
}

export function peekRoute(a, b, api, onDone) {
  if (!state.ready) return null;
  const k = keyOf(a, b, api);
  const c = cache[k];
  if (c) return c.none ? { none: true } : { min: c.min, km: c.km, path: decode(c) };
  if (osrmFails >= 3) return null;

  if (!pending.has(k)) {
    const job = queue(() => fetchOsrmRoute(a, b, api))
      .then((r) => {
        if (r) {
          cache[k] = r.none ? { none: true } : { min: r.min, km: r.km, ...encode(r.path || []) };
          saveCache();
        }
        pending.delete(k);
        onDone?.();
      })
      .catch((e) => { console.warn('route failed', e); pending.delete(k); });
    pending.set(k, job);
  }
  return null;
}

let chain = Promise.resolve();
function queue(fn) {
  const p = chain.then(fn, fn);
  chain = p.catch(() => { }).then(() => new Promise((r) => setTimeout(r, 180)));
  return p;
}

async function fetchOsrmRoute(a, b, api) {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${(+a.lng).toFixed(5)},${(+a.lat).toFixed(5)};${(+b.lng).toFixed(5)},${(+b.lat).toFixed(5)}?overview=simplified&geometries=geojson`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) { osrmFails++; return null; }
    const j = await res.json();
    if (!j.routes?.length) return { none: true };
    osrmFails = 0;
    const r = j.routes[0];
    const km = (r.distance || 0) / 1000;
    const min = api === 'walk'
      ? Math.max(1, Math.round(km / 4.5 * 60))
      : Math.max(1, Math.round((r.duration || 0) / 60));
    const path = (r.geometry?.coordinates || []).map(([lng, lat]) => ({ lat, lng }));
    return { min, km, path };
  } catch {
    osrmFails++;
    return null;
  }
}

// ---------------- 繪製標記與路線 ----------------
let lastSig = '';
export function draw({ points, segments, fit, sig }) {
  if (!state.ready || !lMap || !window.L) return;
  if (sig && sig === lastSig && !fit) return;
  lastSig = sig || '';

  const L = window.L;
  lLayerGroup.clearLayers();

  for (const s of segments) {
    const raw = s.path && s.path.length > 1 ? s.path : [s.from, s.to];
    const latlngs = raw.map((x) => [+x.lat, +x.lng]);
    const dashed = s.dashed || !(s.path && s.path.length > 1);
    // 白色外框令路線喺任何地圖底圖都超清晰
    L.polyline(latlngs, {
      color: '#ffffff',
      weight: (s.weight || 4.5) + 3,
      opacity: 0.75,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(lLayerGroup);
    L.polyline(latlngs, {
      color: s.color,
      weight: s.weight || 4.5,
      opacity: 0.92,
      dashArray: dashed ? '8, 9' : null,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(lLayerGroup);
  }

  for (const p of points) {
    const isFav = p.kind === 'fav';
    const sz = p.small ? 24 : isFav ? 32 : 30;
    const cls = 'pin' + (p.small ? ' small' : '') + (p.highlight ? ' hl' : '') + (isFav ? ' fav' : '');
    const icon = L.divIcon({
      className: 'l-pin-wrap',
      html: `<div class="${cls}" style="--c:${p.color}"><span>${p.label}</span></div>`,
      iconSize: [sz, sz],
      iconAnchor: [sz / 2, sz + 4],
    });
    const marker = L.marker([+p.lat, +p.lng], { icon, title: p.title, zIndexOffset: p.highlight ? 900 : isFav ? 500 : 100 }).addTo(lLayerGroup);
    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      p.onClick?.(marker);
    });
  }
  if (fit) fitTo(points);
}

export function fitTo(points) {
  if (!state.ready || !lMap || !points.length) return;
  if (points.length === 1) { lMap.setView([+points[0].lat, +points[0].lng], 14); return; }
  const b = window.L.latLngBounds(points.map((p) => [+p.lat, +p.lng]));
  lMap.fitBounds(b, { paddingTopLeft: [42, 58], paddingBottomRight: [60, 40], maxZoom: 15 });
}

export function focus(lat, lng, zoom = 15) {
  if (!state.ready || !lMap) return;
  lMap.setView([+lat, +lng], Math.max(lMap.getZoom(), zoom), { animate: true });
}

export function openInfo(anchorOrPos, contentEl) {
  if (!state.ready || !lMap) return;
  const pos = anchorOrPos?.getLatLng ? anchorOrPos.getLatLng() : [anchorOrPos.lat, anchorOrPos.lng];
  lPopup.setLatLng(pos).setContent(contentEl).openOn(lMap);
}

export const closeInfo = () => {
  if (lMap && lPopup) lMap.closePopup(lPopup);
};

// ---------------- 免費地點搜尋（北海道內置庫 + Photon + Nominatim） ----------------
export const newSession = () => undefined;

function searchCurated(q) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return HOKKAIDO_PLACES
    .filter((p) => `${p.name} ${p.kw} ${p.address}`.toLowerCase().includes(s))
    .slice(0, 6)
    .map((p) => ({
      main: p.name,
      secondary: p.address,
      resolved: { name: p.name, address: p.address, lat: p.lat, lng: p.lng, category: p.category, types: [] },
    }));
}

async function searchOsm(q) {
  const out = [];
  const pushUnique = (item) => {
    if (!out.some((o) => o.main === item.main && Math.abs((o.resolved?.lat || 0) - (item.resolved?.lat || 0)) < 0.01)) out.push(item);
  };
  const globalHint = /香港|澳門|台灣|台北|深圳|廣州|東京|大阪|京都|成田|羽田|關西|hong kong|hkg|tokyo|osaka/i.test(q);
  // 1. 先搵北海道（除非明顯係海外地點）
  if (!globalHint) {
    try {
      const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=43.06&lon=141.35&limit=5`);
      if (r.ok) {
        const j = await r.json();
        for (const f of (j.features || [])) {
          const [lng, lat] = f.geometry?.coordinates || [];
          if (lat < 41.0 || lat > 46.0 || lng < 139.0 || lng > 146.5) continue;
          const pr = f.properties || {};
          const name = pr.name || pr.street || q;
          const addr = [pr.state, pr.city || pr.county, pr.district, pr.street].filter(Boolean).join(' ');
          pushUnique({ main: name, secondary: addr || '北海道', resolved: { name, address: addr || '北海道', lat, lng, types: pr.osm_value ? [pr.osm_value] : [] } });
        }
      }
    } catch { /* ignore */ }
    if (out.length < 2) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=jp&viewbox=139.3,45.6,146.0,41.3&bounded=1&accept-language=zh-TW,ja,en&limit=5&q=${encodeURIComponent(q)}`;
        const r = await fetch(url);
        if (r.ok) {
          for (const x of (await r.json())) {
            const name = x.name || (x.display_name || '').split(',')[0] || q;
            pushUnique({ main: name, secondary: x.display_name || '北海道', resolved: { name, address: x.display_name || '', lat: +x.lat, lng: +x.lon, types: x.type ? [x.type] : [] } });
          }
        }
      } catch { /* ignore */ }
    }
  }
  // 2. 如果北海道搵唔到（例如香港赤鱲角機場、東京、其他地方），自動擴大到全球搜尋
  if (!out.length) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=zh-TW,zh-HK,ja,en&limit=5&q=${encodeURIComponent(q)}`;
      const r = await fetch(url);
      if (r.ok) {
        for (const x of (await r.json())) {
          const name = x.name || (x.display_name || '').split(',')[0] || q;
          pushUnique({ main: name, secondary: x.display_name || '', resolved: { name, address: x.display_name || '', lat: +x.lat, lng: +x.lon, types: x.type ? [x.type] : [] } });
        }
      }
    } catch { /* ignore */ }
  }
  return out;
}

export async function suggest(input) {
  const local = searchCurated(input);
  const remote = await searchOsm(input);
  const merged = [...local];
  for (const r of remote) {
    if (!merged.some((m) => m.main === r.main)) merged.push(r);
  }
  return merged.slice(0, 6);
}

export async function resolveSuggestion(item) {
  if (item.resolved) return item.resolved;
  return { name: item.main, address: item.secondary || '' };
}

export async function searchText(q) {
  const local = searchCurated(q).map((x) => x.resolved);
  if (local.length) return local;
  return (await searchOsm(q)).map((x) => x.resolved);
}

export async function reverseGeocode(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=zh-TW,ja,en`;
    const r = await fetch(url);
    if (r.ok) {
      const j = await r.json();
      const name = j.name || j.address?.tourism || j.address?.amenity || j.address?.shop || j.address?.road || `地圖位置 (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      return { name, address: j.display_name || '', lat, lng, types: j.type ? [j.type] : [] };
    }
  } catch { /* ignore */ }
  return { name: `地圖位置 (${lat.toFixed(4)}, ${lng.toFixed(4)})`, address: '', lat, lng, types: [] };
}

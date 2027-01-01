// =====================================================================
//  雙引擎地圖模組：
//  ① 有 Google Maps API Key → 使用完整 Google Maps JS API + Places (New) + Routes API
//  ② 未設 API Key（或金鑰失效）→ 自動切換免費互動地圖（Leaflet + OSRM 實際道路路線 + 北海道地點庫/OSM 搜尋）
//  ※ Google Maps API 唔提供日本公共交通（電車/巴士）班次，所以電車/巴士會按車程估算，並提供一鍵開 Google Maps 睇班次。
// =====================================================================
import { HOKKAIDO_PLACES } from './seed.js';

let gMap, AdvMarker, infoWindow, placesLib, RouteCls, dirSvc, geometry;
let lMap, lLayerGroup, lPopup;
let overlays = [];
let routeClsBroken = false, dirBroken = false, osrmFails = 0;

const HOKKAIDO_BOUNDS = { north: 45.6, south: 41.3, east: 146.0, west: 139.3 };
const PLACE_FIELDS = ['id', 'displayName', 'formattedAddress', 'location', 'types'];

export const state = { ready: false, engine: null, error: null };
export const isReady = () => state.ready;
export const getEngine = () => state.engine;

// ---------------- Google Maps Loader ----------------
function bootstrapGoogle(key) {
  if (window.google?.maps?.importLibrary) return;
  ((g) => {
    var h, a, k, p = 'The Google Maps JavaScript API', c = 'google', l = 'importLibrary', q = '__ib__', m = document, b = window;
    b = b[c] || (b[c] = {}); var d = b.maps || (b.maps = {}), r = new Set(), e = new URLSearchParams(),
      u = () => h || (h = new Promise(async (f, n) => {
        await (a = m.createElement('script')); e.set('libraries', [...r] + '');
        for (k in g) e.set(k.replace(/[A-Z]/g, (t) => '_' + t[0].toLowerCase()), g[k]);
        e.set('callback', c + '.maps.' + q); a.src = `https://maps.${c}apis.com/maps/api/js?` + e; d[q] = f;
        a.onerror = () => (h = n(Error(p + ' could not load.'))); a.nonce = m.querySelector('script[nonce]')?.nonce || ''; m.head.append(a);
      }));
    d[l] ? console.warn(p + ' only loads once. Ignoring:', g) : (d[l] = (f, ...n) => r.add(f) && u().then(() => d[l](f, ...n)));
  })({ key, v: 'weekly', language: 'zh-TW', region: 'JP' });
}

export async function initGoogleMap(el, { key, mapId, onPoiClick }) {
  bootstrapGoogle(key);
  const { Map, InfoWindow } = await google.maps.importLibrary('maps');
  try { ({ AdvancedMarkerElement: AdvMarker } = await google.maps.importLibrary('marker')); } catch (e) { console.warn('marker lib', e); }
  try { placesLib = await google.maps.importLibrary('places'); } catch (e) { console.warn('places lib', e); }
  try { geometry = await google.maps.importLibrary('geometry'); } catch (e) { console.warn('geometry lib', e); }
  try {
    const r = await google.maps.importLibrary('routes');
    RouteCls = r.Route;
    if (r.DirectionsService) dirSvc = new r.DirectionsService();
  } catch (e) { console.warn('routes lib', e); }

  gMap = new Map(el, {
    center: { lat: 43.0, lng: 141.2 }, zoom: 8,
    mapId: mapId || undefined,
    gestureHandling: 'greedy',
    mapTypeControl: false, streetViewControl: false, fullscreenControl: true,
    clickableIcons: true,
  });
  if (!mapId) AdvMarker = null;
  infoWindow = new InfoWindow({ maxWidth: 280 });
  gMap.addListener('click', (e) => {
    if (e.placeId) { e.stop(); onPoiClick?.(e.placeId); }
    else infoWindow.close();
  });
  state.ready = true;
  state.engine = 'google';
  return gMap;
}

// ---------------- Leaflet 免費互動地圖 Loader ----------------
function loadLeafletAssets() {
  if (window.L) return Promise.resolve(window.L);
  return new Promise((resolve, reject) => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';
      document.head.append(link);
    }
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';
    sc.onload = () => (window.L ? resolve(window.L) : reject(new Error('Leaflet failed')));
    sc.onerror = () => reject(new Error('未能載入 Leaflet 地圖資源'));
    document.head.append(sc);
  });
}

export async function initFreeMap(el, { onMapClick }) {
  const L = await loadLeafletAssets();
  if (lMap) { lMap.remove(); lMap = null; }
  el.innerHTML = '';
  lMap = L.map(el, { center: [42.85, 141.25], zoom: 8, zoomControl: true });
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 19,
  }).addTo(lMap);
  lLayerGroup = L.layerGroup().addTo(lMap);
  lPopup = L.popup({ maxWidth: 280 });
  lMap.on('click', (e) => {
    onMapClick?.({ lat: e.latlng.lat, lng: e.latlng.lng });
  });
  state.ready = true;
  state.engine = 'leaflet';
  setTimeout(() => lMap?.invalidateSize(), 150);
  return lMap;
}

export function resize() {
  if (state.engine === 'leaflet' && lMap) {
    setTimeout(() => lMap.invalidateSize(), 280);
  }
}

// ---------------- 路線快取與計算 ----------------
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

const ll = (p) => ({ lat: typeof p.lat === 'function' ? p.lat() : +p.lat, lng: typeof p.lng === 'function' ? p.lng() : +p.lng });
const keyOf = (a, b, api) => `${state.engine || 'x'}|${api}|${(+a.lat).toFixed(4)},${(+a.lng).toFixed(4)}|${(+b.lat).toFixed(4)},${(+b.lng).toFixed(4)}`;

function encode(path) {
  try { if (geometry?.encoding) return { e: geometry.encoding.encodePath(path) }; } catch { }
  const step = Math.max(1, Math.floor(path.length / 120));
  return { p: path.filter((_, i) => i % step === 0 || i === path.length - 1).map((x) => [+x.lat.toFixed(5), +x.lng.toFixed(5)]) };
}

function decode(c) {
  if (c.e && geometry?.encoding) return geometry.encoding.decodePath(c.e).map(ll);
  if (Array.isArray(c.p)) return c.p.map((x) => (Array.isArray(x) ? { lat: x[0], lng: x[1] } : x));
  return null;
}

export function peekRoute(a, b, api, onDone) {
  if (!state.ready) return null;
  const k = keyOf(a, b, api);
  const c = cache[k];
  if (c) return c.none ? { none: true } : { min: c.min, km: c.km, path: decode(c) };
  if (state.engine === 'google' && (routeClsBroken || !RouteCls) && (dirBroken || !dirSvc)) return null;
  if (state.engine === 'leaflet' && osrmFails >= 3) return null;

  if (!pending.has(k)) {
    const fn = state.engine === 'google' ? () => fetchGoogleRoute(a, b, api) : () => fetchOsrmRoute(a, b, api);
    const job = queue(fn)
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
  chain = p.catch(() => { }).then(() => new Promise((r) => setTimeout(r, 150)));
  return p;
}

async function fetchGoogleRoute(a, b, api) {
  const o = { lat: +a.lat, lng: +a.lng }, d = { lat: +b.lat, lng: +b.lng };
  const walking = api === 'walk';
  if (RouteCls && !routeClsBroken) {
    try {
      const { routes } = await RouteCls.computeRoutes({
        origin: o, destination: d, travelMode: walking ? 'WALKING' : 'DRIVING',
        fields: ['durationMillis', 'distanceMeters', 'path'],
      });
      if (!routes?.length) return { none: true };
      const r = routes[0];
      const ms = Number(r.durationMillis);
      if (Number.isFinite(ms)) {
        return { min: Math.max(1, Math.round(ms / 60000)), km: (r.distanceMeters || 0) / 1000, path: (r.path || []).map(ll) };
      }
      routeClsBroken = true;
    } catch (e) {
      console.warn('Routes API（新）失敗，改用 DirectionsService', e);
      routeClsBroken = true;
    }
  }
  if (dirSvc && !dirBroken) {
    try {
      const res = await dirSvc.route({ origin: o, destination: d, travelMode: walking ? 'WALKING' : 'DRIVING' });
      const leg = res.routes[0].legs[0];
      return { min: Math.max(1, Math.round(leg.duration.value / 60)), km: leg.distance.value / 1000, path: res.routes[0].overview_path.map(ll) };
    } catch (e) {
      if (String(e?.code || e?.message).includes('ZERO_RESULTS')) return { none: true };
      console.warn('DirectionsService 失敗', e);
      dirBroken = true;
    }
  }
  return null;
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
    // OSRM 公共伺服器只支援車行速度，所以步行用實際道路距離 ÷ 4.5km/h 計算（適合雪地步行速度）
    const min = api === 'walk'
      ? Math.max(1, Math.round(km / 4.5 * 60))
      : Math.max(1, Math.round((r.duration || 0) / 60));
    const path = (r.geometry?.coordinates || []).map(([lng, lat]) => ({ lat, lng }));
    return { min, km, path };
  } catch (e) {
    osrmFails++;
    return null;
  }
}

// ---------------- 繪圖 ----------------
let lastSig = '';
export function draw({ points, segments, fit, sig }) {
  if (!state.ready) return;
  if (sig && sig === lastSig && !fit) return;
  lastSig = sig || '';

  if (state.engine === 'google') drawGoogle({ points, segments, fit });
  else if (state.engine === 'leaflet') drawLeaflet({ points, segments, fit });
}

function drawGoogle({ points, segments, fit }) {
  overlays.forEach((o) => (o.setMap ? o.setMap(null) : (o.map = null)));
  overlays = [];

  for (const s of segments) {
    const path = s.path && s.path.length > 1 ? s.path : [s.from, s.to];
    const dashed = s.dashed || !(s.path && s.path.length > 1);
    const line = new google.maps.Polyline({
      map: gMap, path, geodesic: true,
      strokeColor: s.color, strokeOpacity: dashed ? 0 : 0.85, strokeWeight: s.weight || 5,
      icons: [
        ...(dashed ? [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.9, strokeColor: s.color, scale: 3 }, offset: '0', repeat: '14px' }] : []),
        { icon: { path: google.maps.SymbolPath.FORWARD_OPEN_ARROW, scale: 2.5, strokeColor: s.color, strokeOpacity: 1 }, offset: '55%' },
      ],
      zIndex: 1,
    });
    overlays.push(line);
  }

  for (const p of points) {
    let marker;
    if (AdvMarker) {
      const el = document.createElement('div');
      el.className = 'pin' + (p.small ? ' small' : '') + (p.highlight ? ' hl' : '');
      el.style.setProperty('--c', p.color);
      el.innerHTML = `<span>${p.label}</span>`;
      marker = new AdvMarker({ map: gMap, position: { lat: +p.lat, lng: +p.lng }, content: el, title: p.title, zIndex: p.highlight ? 999 : 10 });
      marker.addListener('click', () => p.onClick?.(marker));
    } else {
      marker = new google.maps.Marker({
        map: gMap, position: { lat: +p.lat, lng: +p.lng }, title: p.title,
        label: { text: String(p.label), color: '#fff', fontWeight: '700', fontSize: '12px' },
        icon: { path: google.maps.SymbolPath.CIRCLE, scale: p.small ? 9 : 13, fillColor: p.color, fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 },
      });
      marker.addListener('click', () => p.onClick?.(marker));
    }
    overlays.push(marker);
  }
  if (fit) fitTo(points);
}

function drawLeaflet({ points, segments, fit }) {
  const L = window.L;
  lLayerGroup.clearLayers();

  for (const s of segments) {
    const raw = s.path && s.path.length > 1 ? s.path : [s.from, s.to];
    const latlngs = raw.map((x) => [+x.lat, +x.lng]);
    const dashed = s.dashed || !(s.path && s.path.length > 1);
    L.polyline(latlngs, {
      color: s.color,
      weight: s.weight || 4.5,
      opacity: dashed ? 0.85 : 0.88,
      dashArray: dashed ? '7, 8' : null,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(lLayerGroup);
  }

  for (const p of points) {
    const sz = p.small ? 24 : 30;
    const icon = L.divIcon({
      className: 'l-pin-wrap',
      html: `<div class="pin${p.small ? ' small' : ''}${p.highlight ? ' hl' : ''}" style="--c:${p.color}"><span>${p.label}</span></div>`,
      iconSize: [sz, sz],
      iconAnchor: [sz / 2, sz + 4],
    });
    const marker = L.marker([+p.lat, +p.lng], { icon, title: p.title, zIndexOffset: p.highlight ? 900 : 100 }).addTo(lLayerGroup);
    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      p.onClick?.(marker);
    });
  }
  if (fit) fitTo(points);
}

export function fitTo(points) {
  if (!state.ready || !points.length) return;
  if (state.engine === 'google') {
    if (points.length === 1) { gMap.setCenter({ lat: +points[0].lat, lng: +points[0].lng }); gMap.setZoom(14); return; }
    const b = new google.maps.LatLngBounds();
    points.forEach((p) => b.extend({ lat: +p.lat, lng: +p.lng }));
    gMap.fitBounds(b, { top: 60, bottom: 30, left: 30, right: 30 });
  } else if (state.engine === 'leaflet') {
    if (points.length === 1) { lMap.setView([+points[0].lat, +points[0].lng], 14); return; }
    const b = window.L.latLngBounds(points.map((p) => [+p.lat, +p.lng]));
    lMap.fitBounds(b, { paddingTopLeft: [36, 56], paddingBottomRight: [56, 36], maxZoom: 15 });
  }
}

export function focus(lat, lng, zoom = 15) {
  if (!state.ready) return;
  if (state.engine === 'google') {
    gMap.panTo({ lat: +lat, lng: +lng });
    if (gMap.getZoom() < zoom) gMap.setZoom(zoom);
  } else if (state.engine === 'leaflet') {
    lMap.setView([+lat, +lng], Math.max(lMap.getZoom(), zoom), { animate: true });
  }
}

export function openInfo(anchorOrPos, contentEl) {
  if (!state.ready) return;
  if (state.engine === 'google') {
    infoWindow.setContent(contentEl);
    if (anchorOrPos && typeof anchorOrPos.lat === 'number') {
      infoWindow.setPosition(anchorOrPos);
      infoWindow.open({ map: gMap });
    } else {
      infoWindow.open({ map: gMap, anchor: anchorOrPos });
    }
  } else if (state.engine === 'leaflet') {
    const pos = anchorOrPos?.getLatLng ? anchorOrPos.getLatLng() : [anchorOrPos.lat, anchorOrPos.lng];
    lPopup.setLatLng(pos).setContent(contentEl).openOn(lMap);
  }
}

export const closeInfo = () => {
  infoWindow?.close();
  if (lMap && lPopup) lMap.closePopup(lPopup);
};

// ---------------- 地點搜尋（Google Places New + 北海道內置庫 / OSM 免費搜尋） ----------------
export function newSession() {
  try { return state.engine === 'google' && placesLib ? new placesLib.AutocompleteSessionToken() : undefined; } catch { return undefined; }
}

function searchCurated(q) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return HOKKAIDO_PLACES
    .filter((p) => `${p.name} ${p.kw} ${p.address}`.toLowerCase().includes(s))
    .slice(0, 5)
    .map((p) => ({
      main: p.name,
      secondary: p.address,
      resolved: { name: p.name, address: p.address, lat: p.lat, lng: p.lng, category: p.category, types: [] },
    }));
}

async function searchOsm(q) {
  const out = [];
  try {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=43.06&lon=141.35&limit=5`);
    if (r.ok) {
      const j = await r.json();
      for (const f of (j.features || [])) {
        const [lng, lat] = f.geometry?.coordinates || [];
        if (lat < 41.0 || lat > 46.0 || lng < 139.0 || lng > 146.5) continue; // 優先北海道範圍
        const pr = f.properties || {};
        const name = pr.name || pr.street || q;
        const addr = [pr.state, pr.city || pr.county, pr.district, pr.street].filter(Boolean).join(' ');
        out.push({ main: name, secondary: addr || '北海道', resolved: { name, address: addr || '北海道', lat, lng, types: pr.osm_value ? [pr.osm_value] : [] } });
      }
    }
  } catch { /* ignore */ }
  if (out.length >= 2) return out;
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=jp&viewbox=139.3,45.6,146.0,41.3&bounded=1&accept-language=zh-TW,ja,en&limit=5&q=${encodeURIComponent(q)}`;
    const r = await fetch(url);
    if (r.ok) {
      const arr = await r.json();
      for (const x of arr) {
        const name = x.name || (x.display_name || '').split(',')[0] || q;
        if (out.some((o) => o.main === name)) continue;
        out.push({
          main: name,
          secondary: x.display_name || '北海道',
          resolved: { name, address: x.display_name || '', lat: +x.lat, lng: +x.lon, types: x.type ? [x.type] : [] },
        });
      }
    }
  } catch { /* ignore */ }
  return out;
}

export async function suggest(input, sessionToken) {
  if (state.engine === 'google' && placesLib?.AutocompleteSuggestion) {
    const req = { input, sessionToken, includedRegionCodes: ['jp'], language: 'zh-TW', region: 'jp', locationBias: HOKKAIDO_BOUNDS };
    let res;
    try { res = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(req); }
    catch { delete req.locationBias; res = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(req); }
    return (res.suggestions || []).filter((s) => s.placePrediction).slice(0, 6).map((s) => {
      const p = s.placePrediction;
      return { main: p.mainText?.toString() || p.text?.toString() || '', secondary: p.secondaryText?.toString() || '', pred: p };
    });
  }
  const local = searchCurated(input);
  const remote = await searchOsm(input);
  const merged = [...local];
  for (const r of remote) {
    if (!merged.some((m) => m.main === r.main)) merged.push(r);
  }
  return merged.slice(0, 6);
}

function placeToObj(p) {
  const loc = p.location;
  return {
    placeId: p.id || '', name: p.displayName || '', address: p.formattedAddress || '',
    lat: loc ? ll(loc).lat : null, lng: loc ? ll(loc).lng : null, types: p.types || [],
  };
}

export async function resolveSuggestion(item) {
  if (item.resolved) return item.resolved;
  if (item.pred) {
    const place = item.pred.toPlace();
    await place.fetchFields({ fields: PLACE_FIELDS });
    return placeToObj(place);
  }
  return { name: item.main, address: item.secondary || '' };
}

export async function searchText(q) {
  if (state.engine === 'google' && placesLib?.Place?.searchByText) {
    const req = { textQuery: q, fields: PLACE_FIELDS, language: 'zh-TW', region: 'jp', maxResultCount: 5, locationBias: { lat: 43.0, lng: 141.6 } };
    let res;
    try { res = await placesLib.Place.searchByText(req); }
    catch { delete req.locationBias; res = await placesLib.Place.searchByText(req); }
    return (res.places || []).map(placeToObj);
  }
  const local = searchCurated(q).map((x) => x.resolved);
  if (local.length) return local;
  return (await searchOsm(q)).map((x) => x.resolved);
}

export async function placeById(id) {
  const place = new placesLib.Place({ id, requestedLanguage: 'zh-TW' });
  await place.fetchFields({ fields: PLACE_FIELDS });
  return placeToObj(place);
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

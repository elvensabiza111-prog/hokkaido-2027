// =====================================================================
//  ❄️ 北海道之旅 — 主程式
// =====================================================================
import { CONFIG, hasOverride, saveConfigOverride, clearConfigOverride, buildConfigFileText } from './config.js';
import { createStore, COLLECTIONS, uid } from './store.js';
import * as Maps from './maps.js';
import { buildSeed, HOKKAIDO_PLACES } from './seed.js';

// ---------------- 常數 ----------------
const CATS = {
  sight: { label: '景點', icon: '🏔️', color: '#0284c7' },
  food: { label: '美食', icon: '🍜', color: '#dc2626' },
  cafe: { label: '咖啡甜品', icon: '🍰', color: '#db2777' },
  shop: { label: '購物', icon: '🛍️', color: '#d97706' },
  onsen: { label: '溫泉', icon: '♨️', color: '#ea580c' },
  hotel: { label: '住宿', icon: '🏨', color: '#4f46e5' },
  transport: { label: '交通', icon: '🚉', color: '#475569' },
  other: { label: '其他', icon: '📌', color: '#0d9488' },
};
const MODES = {
  walk: { label: '步行', icon: '🚶', color: '#16a34a', api: 'walk', gm: 'walking' },
  transit: { label: '電車/巴士', icon: '🚇', color: '#2563eb', api: 'drive', gm: 'transit' },
  taxi: { label: '的士/自駕', icon: '🚕', color: '#d97706', api: 'drive', gm: 'driving' },
  bus: { label: '已訂巴士/JR', icon: '🚌', color: '#7c3aed', api: 'drive', gm: 'transit' },
  flight: { label: '航班', icon: '✈️', color: '#64748b', api: null, gm: 'driving' },
};
const BOOK_TYPES = {
  flight: { label: '機票', icon: '✈️' }, hotel: { label: '住宿', icon: '🏨' }, bus: { label: '巴士', icon: '🚌' },
  train: { label: '火車/JR', icon: '🚆' }, activity: { label: '活動/門票', icon: '🎟️' }, restaurant: { label: '餐廳', icon: '🍽️' }, other: { label: '其他', icon: '📎' },
};
const EXP_CATS = {
  food: '🍜 餐飲', transport: '🚌 交通', hotel: '🏨 住宿', ticket: '🎟️ 門票/體驗', shop: '🛍️ 購物/共同', other: '📎 其他',
};
const FAV_TAGS = {
  love: { label: '必去喜愛', icon: '❤️', color: '#e11d48', cat: 'sight' },
  wish: { label: '想去備選', icon: '⭐', color: '#eab308', cat: 'sight' },
  food: { label: '必食美食', icon: '🍜', color: '#dc2626', cat: 'food' },
  cafe: { label: '甜品咖啡', icon: '🍰', color: '#db2777', cat: 'cafe' },
  shop: { label: '購物手信', icon: '🛍️', color: '#d97706', cat: 'shop' },
  photo: { label: '打卡靚景', icon: '📸', color: '#0284c7', cat: 'sight' },
  onsen: { label: '溫泉放鬆', icon: '♨️', color: '#ea580c', cat: 'onsen' },
};
const DAY_COLORS = ['#0ea5e9', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#f97316', '#14b8a6'];
const WX_LOCS = {
  sapporo: { name: '札幌', lat: 43.06, lng: 141.35, clim: [-1, -7] },
  toya: { name: '洞爺湖', lat: 42.565, lng: 140.82, clim: [-1, -8] },
  noboribetsu: { name: '登別', lat: 42.496, lng: 141.148, clim: [-2, -9] },
  chitose: { name: '千歲', lat: 42.79, lng: 141.68, clim: [-2, -11] },
};
const STAY_OPTS = [0, 15, 30, 45, 60, 90, 120, 150, 180, 240];
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

// ---------------- 工具 ----------------
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">連結↗</a>').replace(/\n/g, '<br>');
const enc = encodeURIComponent;
const toMin = (t) => { if (!t || !/^\d{1,2}:\d{2}/.test(t)) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fmtT = (m, html = true) => {
  if (m == null || isNaN(m)) return '--:--';
  m = Math.round(m); const d = Math.floor(m / 1440); const x = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}${d > 0 ? (html ? '<sup>+1</sup>' : '(+1)') : ''}`;
};
const fmtDur = (m) => { m = Math.round(m || 0); if (m < 60) return `${m}分`; const h = Math.floor(m / 60), r = m % 60; return r ? `${h}小時${r}分` : `${h}小時`; };
const num = (v) => { const n = parseFloat(String(v ?? '').replace(/[,¥\s]/g, '')); return isNaN(n) ? 0 : n; };
const yen = (n) => '¥' + Math.round(n).toLocaleString();
const hkd = (n) => (S.rate ? `≈ HK$${Math.round(n * S.rate).toLocaleString()}` : '');
const parseD = (d) => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd); };
const md = (d) => { const x = parseD(d); return `${x.getMonth() + 1}/${x.getDate()}`; };
const wd = (d) => WEEK[parseD(d).getDay()];
const hasLL = (s) => s && s.lat !== null && s.lat !== '' && s.lat !== undefined && !isNaN(+s.lat) && !isNaN(+s.lng);
const haversine = (a, b) => {
  const R = 6371, t = Math.PI / 180, dLat = (b.lat - a.lat) * t, dLng = (b.lng - a.lng) * t;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const hashColor = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 62% 45%)`; };
const initial = (n) => (n || '?').trim().slice(0, 1).toUpperCase();
const shortDate = (ts) => { if (!ts) return ''; const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function tokyoNow() {
  const o = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).forEach((p) => (o[p.type] = p.value));
  return { date: `${o.year}-${o.month}-${o.day}`, min: (+o.hour % 24) * 60 + +o.minute, hm: `${o.hour}:${o.minute}` };
}
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), ms);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('📋 已複製'); }
  catch { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('📋 已複製'); }
}

// Google Maps 手機 App 一鍵搜尋 / 路線導航連結（無需任何 API Key，手機會自動打開 Google Maps App！）
const pt = (s) => (hasLL(s) ? `${s.lat},${s.lng}` : enc(/香港|HKG|赤鱲角|澳門|台灣|台北|東京|大阪|京都|成田|羽田/i.test(s.name || '') ? s.name : `${s.name} 北海道`));
const gPlace = (s) => {
  if (hasLL(s) && /airbnb|民宿|地圖位置/i.test(s.name || '')) {
    return `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}`;
  }
  const q = /北海道|札幌|小樽|洞爺|登別|千歲|函館|旭川|富良野|香港|HKG|赤鱲角|澳門|台灣|台北|東京|大阪|京都|成田|羽田/i.test(s.name || '') ? s.name : `${s.name} 北海道`;
  return `https://www.google.com/maps/search/?api=1&query=${enc(q)}`;
};
const gDir = (a, b, mode = 'transit') =>
  `https://www.google.com/maps/dir/?api=1&origin=${pt(a)}&destination=${pt(b)}&travelmode=${(MODES[mode] || MODES.transit).gm}`;
const gFromHere = (s, mode = 'transit') =>
  `https://www.google.com/maps/dir/?api=1&destination=${pt(s)}&travelmode=${(MODES[mode] || MODES.transit).gm}`;
function gDay(list) {
  const l = list.filter((s) => hasLL(s) || s.name);
  if (l.length < 2) return l[0] ? gPlace(l[0]) : 'https://www.google.com/maps/@43.0,141.2,8z';
  const mid = l.slice(1, -1).slice(0, 9).map(pt).join('|');
  return `https://www.google.com/maps/dir/?api=1&origin=${pt(l[0])}&destination=${pt(l[l.length - 1])}${mid ? `&waypoints=${mid}` : ''}`;
}

// ---------------- 狀態 ----------------
const tripId = new URLSearchParams(location.search).get('trip') || CONFIG.TRIP_ID;
const S = {
  tab: 'plan', dayId: null, mapAll: false, showFavsOnMap: true, dropPinMode: false, fitNext: true, insertAfterId: null,
  days: [], stops: [], items: [], bookings: [], expenses: [], checklist: [], pins: [], presence: [], meta: [], loaded: {},
  wx: {}, rate: null, shopFilter: 'todo', shopMember: '__ALL__', shopGroupBy: 'member', ideaFilter: 'all', favFilter: 'all', favWho: 'all',
};
let store;
let dragging = false, renderQueued = false, sortable = null, warnedPlaces = false;
const me = (() => {
  let m = {}; try { m = JSON.parse(localStorage.getItem('hk-me')) || {}; } catch { }
  if (!m.id) m.id = uid();
  localStorage.setItem('hk-me', JSON.stringify(m));
  return m;
})();
const saveMe = () => localStorage.setItem('hk-me', JSON.stringify(me));

const sortedDays = () => [...S.days].sort((a, b) => a.date.localeCompare(b.date));
const dayIndex = (id) => sortedDays().findIndex((d) => d.id === id);
const dayLabel = (id) => { const i = dayIndex(id); const d = S.days.find((x) => x.id === id); return d ? `D${i + 1} ${md(d.date)}(${wd(d.date)})` : '💡 想去清單'; };
const dayStops = (dayId) => S.stops.filter((s) => s.dayId === dayId)
  .sort((a, b) => (a.order - b.order) || ((a.createdAt || 0) - (b.createdAt || 0)));
const curDay = () => S.days.find((d) => d.id === S.dayId);
const getMembers = () => {
  const m = S.meta.find((x) => x.id === 'members');
  if (m && Array.isArray(m.list) && m.list.length) return m.list;
  return CONFIG.MEMBERS || ['成員A', '成員B', '成員C'];
};

// =====================================================================
//  啟動
// =====================================================================
async function main() {
  const start = CONFIG.TRIP_START;
  const end = new Date(parseD(start).getTime() + (CONFIG.TRIP_DAYS - 1) * 86400000);
  $('#tripTitle').textContent = CONFIG.TRIP_NAME;
  $('#tripDates').textContent = `${start.replace(/-/g, '/')} – ${end.getMonth() + 1}/${end.getDate()} · ${CONFIG.TRAVELERS}人`;
  document.title = `❄️ ${CONFIG.TRIP_NAME}`;

  const size = localStorage.getItem('hk-map-size'); if (size) setMapSize(size);
  bindEvents();
  renderMe();
  mountPlaceAdder($('#addStopBox'), { placeholder: '搜尋地點，例如：二條市場、湯咖哩、小樽運河、香港機場', onAdd: addStopToDay });
  mountPlaceAdder($('#addFavBox'), { placeholder: '搜尋想標記喺地圖嘅喜愛地點，例如：湯咖哩 GARAKU、六花亭', onAdd: addFavFromSearch });
  mountPlaceAdder($('#addIdeaBox'), { placeholder: '想去邊？例如：白色戀人公園、成吉思汗達摩', onAdd: addIdea });
  initShopDropZones();
  initLightbox();
  renderInfo();
  renderAll();
  initMapSafe();
  loadRate();

  store = await createStore(tripId);
  updateSync();
  if (store.error) toast('⚠️ 雲端連線失敗，暫用本機模式：' + store.error, 7000);
  try { await store.ensureSeed(buildSeed); } catch (e) { console.error(e); toast('初始化資料失敗：' + e.message, 6000); }
  for (const c of COLLECTIONS) {
    store.subscribe(c, (docs) => {
      S[c] = docs; S.loaded[c] = true;
      if (c === 'days') { pickInitialDay(); loadWeather(); }
      schedule();
    }, (e) => toast('同步錯誤：' + (e.code || e.message || e), 7000));
  }
  startPresence();
  if (!me.name) setTimeout(askName, 500);
  setInterval(() => { if (S.tab === 'plan') schedule(); }, 60000);
}

function pickInitialDay() {
  if (S.dayId && S.days.some((d) => d.id === S.dayId)) return;
  const days = sortedDays(); if (!days.length) return;
  const h = location.hash.replace('#', '');
  const today = tokyoNow().date;
  S.dayId = (days.find((d) => d.id === h) || days.find((d) => d.date === today) || days[0]).id;
  S.fitNext = true;
}

function schedule() {
  if (dragging) return;
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; renderAll(); });
}

function renderAll() {
  renderPresence();
  if (S.tab === 'plan') renderPlan();
  else if (S.tab === 'favs') renderFavs();
  else if (S.tab === 'ideas') renderIdeas();
  else if (S.tab === 'shop') renderShop();
  else if (S.tab === 'book') renderBookings();
  else if (S.tab === 'split') renderSplit();
  else if (S.tab === 'pack') renderPack();
  else if (S.tab === 'info') updateInfo();
  renderMapLayer();
}

function updateSync() {
  const b = $('#syncBadge');
  if (!store) { b.textContent = '連線中…'; return; }
  if (store.mode === 'local') { b.textContent = '💾 本機模式'; b.className = 'sync-badge warn'; b.title = '點擊設定 Firebase，開啟朋友即時同步'; return; }
  if (navigator.onLine) { b.textContent = '☁️ 即時同步'; b.className = 'sync-badge ok'; b.title = '所有人嘅修改會即時同步'; }
  else { b.textContent = '📴 離線'; b.className = 'sync-badge off'; b.title = '離線中，修改會喺恢復網絡後自動同步'; }
}

// =====================================================================
//  行程計算
// =====================================================================
function roughMin(mode, km) {
  const road = km * 1.3;
  const drive = road / 35 * 60 + 4;
  if (mode === 'walk') return Math.max(1, Math.round(road / 4.5 * 60));
  if (mode === 'taxi') return Math.round(drive);
  if (mode === 'bus') return Math.round(drive * 1.2);
  if (mode === 'transit') return Math.round(drive * 1.5 + 10);
  return 0;
}

function segmentFor(a, b) {
  const mode = MODES[b.mode] ? b.mode : 'walk';
  const M = MODES[mode];
  const manual = b.manualMin !== '' && b.manualMin != null && !isNaN(+b.manualMin) ? +b.manualMin : null;
  const geo = hasLL(a) && hasLL(b);
  const same = geo && haversine({ lat: +a.lat, lng: +a.lng }, { lat: +b.lat, lng: +b.lng }) < 0.03;
  let r = null;
  if (geo && !same && M.api) r = Maps.peekRoute(a, b, M.api, schedule);
  if (r?.none) r = null;
  const straight = geo ? haversine({ lat: +a.lat, lng: +a.lng }, { lat: +b.lat, lng: +b.lng }) : null;
  const km = same ? 0 : (r?.km ?? (geo ? straight * 1.3 : null));
  let min = 0, source = 'none';
  if (manual != null) { min = manual; source = 'manual'; }
  else if (same) { min = 0; source = 'same'; }
  else if (r) {
    if (mode === 'walk' || mode === 'taxi') { min = r.min; source = 'api'; }
    else if (mode === 'transit') { min = Math.round(r.min * 1.5 + 10); source = 'est'; }
    else if (mode === 'bus') { min = Math.round(r.min * 1.15); source = 'est'; }
  } else if (geo) { min = roughMin(mode, straight); source = 'rough'; }
  const solidPath = r && (mode === 'walk' || mode === 'taxi' || mode === 'bus') ? r.path : null;
  return { mode, M, min, km, source, path: solidPath, same, from: a, to: b, geo };
}

function computeRows(day, list) {
  let t = toMin(day?.startTime) ?? 540;
  return list.map((s, i) => {
    let seg = null;
    if (i > 0) { seg = segmentFor(list[i - 1], s); t += seg.min || 0; }
    let arrive = t, wait = 0, late = 0;
    const f = toMin(s.fixedTime);
    if (f != null) {
      if (i === 0 || arrive <= f) { wait = i === 0 ? 0 : f - arrive; arrive = f; }
      else late = arrive - f;
    }
    const stay = +s.stayMin || 0;
    const row = { s, i, seg, arrive, depart: arrive + stay, wait, late, stay };
    t = row.depart;
    return row;
  });
}

function appendInfo(dayId, afterId = null) {
  const list = dayStops(dayId);
  if (!list.length) return { order: 1000, prev: null };
  if (afterId) {
    const idx = list.findIndex((s) => s.id === afterId);
    if (idx >= 0) {
      const cur = list[idx], next = list[idx + 1];
      return { order: next ? (cur.order + next.order) / 2 : cur.order + 1000, prev: cur };
    }
  }
  const last = list[list.length - 1];
  if (last.anchorEnd) {
    const before = list[list.length - 2];
    return { order: before ? (before.order + last.order) / 2 : last.order - 1000, prev: before || null };
  }
  return { order: last.order + 1000, prev: last };
}

function defaultMode(a, b) {
  if (!hasLL(a) || !hasLL(b)) return 'transit';
  const km = haversine({ lat: +a.lat, lng: +a.lng }, { lat: +b.lat, lng: +b.lng });
  return km < 1.3 ? 'walk' : 'transit';
}

function wxFor(day) {
  if (!day) return null;
  const loc = WX_LOCS[day.wx] || WX_LOCS.sapporo;
  const f = S.wx[day.wx]?.[day.date];
  if (f) return { ...f, forecast: true, loc: loc.name };
  return { icon: '❄️', text: '1月平均', max: loc.clim[0], min: loc.clim[1], sunrise: '07:05', sunset: '16:20', clim: true, loc: loc.name };
}

// =====================================================================
//  渲染：行程
// =====================================================================
function renderPlan() {
  renderDayStrip();
  const day = curDay();
  if (!day) {
    $('#dayHeader').innerHTML = `<div class="empty">⏳ 載入行程中…</div>`;
    $('#stopList').innerHTML = ''; $('#daySummary').innerHTML = ''; $('#quickPicks').innerHTML = '';
    return;
  }
  const di = dayIndex(day.id);
  const w = wxFor(day);
  const dc = DAY_COLORS[di % DAY_COLORS.length];
  $('#dayHeader').innerHTML = `
    <div class="day-head" style="--dc:${dc}">
      <div class="dh-top">
        <div>
          <div class="dh-date">Day ${di + 1} · ${day.date.replace(/-/g, '/')}（${wd(day.date)}）${day.date === tokyoNow().date ? '<span class="today-tag">今日</span>' : ''}</div>
          <h2>${esc(day.title || '未命名')}</h2>
        </div>
        <button class="btn ghost sm" data-action="edit-day">✏️ 編輯</button>
      </div>
      <div class="dh-info">
        <button class="pill" data-action="edit-day">🕘 出發 <b>${esc(day.startTime || '09:00')}</b></button>
        ${day.stay ? `<span class="pill">🏨 ${esc(day.stay)}</span>` : ''}
        <span class="pill" title="${w.clim ? '未有 16 日預報，顯示一月平均氣溫' : '天氣預報 (Open-Meteo)'}">${w.icon} ${w.loc} ${w.max}° / ${w.min}°${w.snow ? ` · 🌨️ ${w.snow}cm` : ''}${w.pop != null ? ` · ☔ ${w.pop}%` : ''}${w.clim ? ' <small>(平均)</small>' : ''}</span>
        <span class="pill">🌅 ${w.sunrise} · 🌇 ${w.sunset}</span>
      </div>
      ${day.memo ? `<div class="dh-memo">${linkify(day.memo)}</div>` : ''}
    </div>`;

  const list = dayStops(day.id);
  const rows = computeRows(day, list);
  S._rows = rows;
  const now = tokyoNow();
  const isToday = day.date === now.date;
  let nowId = null, nextId = null;
  if (isToday) {
    const cur = rows.find((r) => r.arrive <= now.min && now.min < Math.max(r.depart, r.arrive + 1));
    nowId = cur?.s.id;
    nextId = rows.find((r) => r.arrive > now.min)?.s.id;
  }
  const sunset = toMin(w.sunset);

  if (!rows.length) {
    $('#stopList').innerHTML = `<div class="empty">今日仲未有行程 ✨<br>喺下面搜尋地點加入，或者去「💡 想去」揀返大家收藏嘅地方。</div>`;
  } else {
    $('#stopList').innerHTML = rows.map((r) => `
      <div class="row" data-id="${r.s.id}">
        ${r.seg ? segHtml(r) : ''}
        ${stopHtml(r, rows, { nowId, nextId, sunset })}
      </div>`).join('');
  }
  renderInsertPill(rows);
  renderQuickPicks(day, list);
  initSortable();
  renderDaySummary(day, rows);
}

function renderInsertPill(rows) {
  const el = $('#insertTarget');
  if (!S.insertAfterId) { el.classList.add('hidden'); return; }
  const r = rows.find((x) => x.s.id === S.insertAfterId);
  if (!r) { S.insertAfterId = null; el.classList.add('hidden'); return; }
  el.innerHTML = `📌 插入喺 <b>#${r.i + 1} ${esc(r.s.name)}</b> 後面 <button type="button" data-action="clear-insert">✕</button>`;
  el.classList.remove('hidden');
}

function renderQuickPicks(day, list) {
  const el = $('#quickPicks');
  const loc = WX_LOCS[day.wx] || WX_LOCS.sapporo;
  const existing = new Set(list.map((s) => s.name));
  const picks = HOKKAIDO_PLACES
    .filter((p) => !existing.has(p.name))
    .map((p) => ({ p, d: haversine(loc, p) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 6)
    .map((x) => x.p);
  if (!picks.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<span class="qp-label">⚡ 附近熱門：</span>` + picks.map((p) => {
    const idx = HOKKAIDO_PLACES.indexOf(p);
    return `<button type="button" class="qp-chip" data-action="quick-add" data-idx="${idx}">＋ ${(CATS[p.category] || CATS.sight).icon} ${esc(p.name)}</button>`;
  }).join('');
}

function renderDayStrip() {
  const today = tokyoNow().date;
  const el = $('#dayStrip');
  el.innerHTML = sortedDays().map((d, i) => {
    const w = wxFor(d); const n = dayStops(d.id).length;
    return `<button class="day-chip ${d.id === S.dayId ? 'active' : ''} ${d.date === today ? 'today' : ''}" data-action="select-day" data-day="${d.id}" style="--dc:${DAY_COLORS[i % 8]}">
      <b>D${i + 1}</b><span>${md(d.date)}（${wd(d.date)}）</span><small>${w.icon} ${w.max}°/${w.min}° · ${n}站</small></button>`;
  }).join('');
  const a = el.querySelector('.active');
  if (a && el._last !== S.dayId) { el._last = S.dayId; a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }
}

function segHtml(r) {
  const g = r.seg, s = r.s;
  const src = { api: '', est: '<em title="按車程估算；撳右邊用手機 Google Maps 睇實時交通同班次">估算</em>', rough: '<em title="按距離估算">約</em>', manual: '<em class="man" title="手動輸入">手動</em>', same: '', none: '' }[g.source];
  return `<div class="seg" style="--m:${g.M.color}">
    <div class="seg-line"></div>
    <div class="seg-body">
      <select class="seg-mode" data-action="seg-mode" data-id="${s.id}" aria-label="交通方式">
        ${Object.entries(MODES).map(([k, m]) => `<option value="${k}" ${k === g.mode ? 'selected' : ''}>${m.icon} ${m.label}</option>`).join('')}
      </select>
      <button class="seg-time" data-action="seg-time" data-id="${s.id}" title="撳一下手動設定交通時間">
        🕒 <b>${g.same ? '同一地點' : g.source === 'none' ? '未知' : fmtDur(g.min)}</b>${g.km ? ` · ${g.km < 1 ? Math.round(g.km * 1000) + 'm' : g.km.toFixed(1) + 'km'}` : ''} ${src}
      </button>
      ${!g.same ? `<a class="seg-gmap" href="${gDir(g.from, s, g.mode)}" target="_blank" rel="noopener" title="自動打開手機 Google Maps 查路線及選擇交通工具">🗺️ Google Maps 查路線↗</a>` : ''}
      ${r.wait >= 1 ? `<span class="wait">⏳ 等 ${fmtDur(r.wait)}</span>` : ''}
    </div>
  </div>`;
}

function commentsHtml(s) {
  const list = Array.isArray(s.comments) ? s.comments : [];
  if (!list.length) return '';
  return `<div class="comments">${list.map((c, idx) => `
    <div class="cmt">
      <span class="avatar xs" style="background:${hashColor(c.by || '?')}">${esc(initial(c.by))}</span>
      <div class="cmt-txt"><b>${esc(c.by || '朋友')}</b> ${linkify(c.text || '')} <small>${shortDate(c.at)}</small></div>
      <button class="cmt-del" data-action="del-comment" data-id="${s.id}" data-idx="${idx}" title="刪除留言">×</button>
    </div>`).join('')}</div>`;
}

function stopHtml(r, rows, { nowId, nextId, sunset }) {
  const s = r.s, c = CATS[s.category] || CATS.other;
  const first = r.i === 0, last = r.i === rows.length - 1;
  let time;
  if (r.stay > 0) time = `${fmtT(r.arrive)}<small>– ${fmtT(r.depart)}</small>`;
  else if (first) time = `${fmtT(r.depart)}<small>出發</small>`;
  else time = `${fmtT(r.arrive)}<small>${last ? '抵達' : '經過'}</small>`;
  const items = S.items.filter((it) => it.stopId === s.id);
  const warn = [];
  if (r.late > 0) warn.push(`<div class="warn">⚠️ 預計 ${fmtT(r.arrive)} 先到，比指定時間 ${esc(s.fixedTime)} 遲 ${fmtDur(r.late)}！</div>`);
  if (['sight'].includes(s.category) && sunset && r.arrive >= sunset && r.stay > 0) warn.push(`<div class="hint">🌙 日落後到達（${fmtT(sunset)} 日落），戶外景色可能天黑</div>`);
  if (!hasLL(s)) warn.push(`<div class="hint">📍 未有地圖位置 — 撳 ✏️ 用「重新定位」搜尋</div>`);
  const liked = (s.likes || []).includes(me.name);
  const status = s.id === nowId ? '<span class="badge now">● 進行中</span>' : s.id === nextId ? '<span class="badge next">➜ 下一站</span>' : '';
  return `<article class="stop ${s.id === nowId ? 'is-now' : ''}" id="stop-${s.id}" style="--c:${c.color}">
    <div class="stop-rail"><span class="drag-handle" title="拖動調整次序">⋮⋮</span><span class="num">${r.i + 1}</span></div>
    <div class="stop-body">
      <div class="stop-top">
        <div class="stop-time">${time}</div>
        <span class="cat-chip">${c.icon} ${c.label}</span>
        ${s.booked ? '<span class="badge booked">🎫 已預訂</span>' : ''}
        ${s.fixedTime ? `<span class="badge fixed" title="固定時間">📌 ${esc(s.fixedTime)}</span>` : ''}
        ${status}
      </div>
      <h3 class="stop-name" data-action="focus-stop" data-id="${s.id}">${esc(s.name)}</h3>
      ${s.address ? `<div class="stop-addr">${esc(s.address)}</div>` : ''}
      ${warn.join('')}
      ${s.note ? `<div class="stop-note">${linkify(s.note)}</div>` : ''}
      ${s.url ? `<a class="stop-url" href="${esc(s.url)}" target="_blank" rel="noopener">🔗 相關連結</a>` : ''}
      ${items.length ? `<div class="stop-items">${items.map(itemChip).join('')}</div>` : ''}
      ${commentsHtml(s)}
      <div class="stop-meta">
        ${r.stay ? `<span>⏱ 停留 ${fmtDur(r.stay)}</span>` : ''}
        ${num(s.cost) ? `<span>💴 ${yen(num(s.cost))}/人</span>` : ''}
        ${s.addedBy ? `<span>✍️ ${esc(s.addedBy)}</span>` : ''}
        <button class="like mini ${liked ? 'on' : ''}" data-action="like" data-id="${s.id}" title="${esc((s.likes || []).join('、'))}">👍 ${(s.likes || []).length || ''}</button>
      </div>
      <div class="stop-actions">
        <a class="act-go" href="${gFromHere(s, 'transit')}" target="_blank" rel="noopener" title="從手機目前位置開 Google Maps 導航過去">🚀<span>現在去</span></a>
        <a href="${gPlace(s)}" target="_blank" rel="noopener" title="喺 Google Maps 睇評分、相片同營業時間">🔍<span>GMap</span></a>
        <button data-action="edit-stop" data-id="${s.id}" title="編輯">✏️<span>編輯</span></button>
        <button data-action="add-comment" data-id="${s.id}" title="加朋友想法 / 留言">💬<span>留言</span></button>
        <button data-action="add-item" data-stop="${s.id}" title="加想買嘅嘢">🛍️<span>想買</span></button>
        <button data-action="insert-after" data-id="${s.id}" title="喺呢站後面插入新地點">➕<span>插入</span></button>
        <button data-action="stop-up" data-id="${s.id}" title="上移" ${first ? 'disabled' : ''}>↑</button>
        <button data-action="stop-down" data-id="${s.id}" title="下移" ${last ? 'disabled' : ''}>↓</button>
        <button data-action="to-pool" data-id="${s.id}" title="移去想去清單">💡</button>
        <button data-action="del-stop" data-id="${s.id}" title="刪除" class="del">🗑️</button>
      </div>
    </div>
  </article>`;
}

const itemChip = (it) => `<label class="chip-item ${it.done ? 'done' : ''}" title="${esc(it.who || '')}">
  <input type="checkbox" data-action="toggle-item" data-id="${it.id}" ${it.done ? 'checked' : ''}>
  ${esc(it.text)}${num(it.qty) > 1 ? ` ×${num(it.qty)}` : ''}${it.who ? ` <small>(${esc(it.who)})</small>` : ''}</label>`;

function renderDaySummary(day, rows) {
  if (!rows.length) { $('#daySummary').innerHTML = ''; return; }
  const segRows = rows.filter((r) => r.seg && !r.seg.same);
  const segs = rows.filter((r) => r.seg).map((r) => r.seg);
  const travel = segs.reduce((a, g) => a + (g.min || 0), 0);
  const km = segs.reduce((a, g) => a + (g.km || 0), 0);
  const cost = rows.reduce((a, r) => a + num(r.s.cost), 0);
  const byMode = {};
  segs.forEach((g) => { if (g.min) byMode[g.mode] = (byMode[g.mode] || 0) + g.min; });
  const startT = rows[0].stay > 0 || rows.length === 1 ? rows[0].arrive : rows[0].depart;
  const endT = rows[rows.length - 1].depart;
  const lates = rows.filter((r) => r.late > 0).length;
  const di = dayIndex(day.id);
  const stopOpts = rows.map((r) => `<option value="${r.s.id}">#${r.i + 1} ${esc(r.s.name)}</option>`).join('');
  $('#daySummary').innerHTML = `
  <div class="summary">
    <h3>📊 Day ${di + 1} 行程路線總結</h3>
    ${lates ? `<div class="warn">⚠️ 有 ${lates} 個地點趕唔切指定時間，請調整停留時間或交通方式。</div>` : ''}
    <div class="stats">
      <div><b>${rows.length}</b><span>個地點</span></div>
      <div><b>${fmtT(startT)}–${fmtT(endT)}</b><span>行程時間</span></div>
      <div><b>${fmtDur(travel)}</b><span>總交通時間</span></div>
      <div><b>${km.toFixed(1)} km</b><span>總距離</span></div>
      <div><b>${cost ? yen(cost) : '—'}</b><span>每人預算 ${cost ? hkd(cost) : ''}</span></div>
    </div>
    ${travel ? `<div class="mode-bar">${Object.entries(byMode).map(([m, v]) => `<div style="flex:${v};--m:${MODES[m].color}" title="${MODES[m].label} ${fmtDur(v)}">${MODES[m].icon} ${fmtDur(v)}</div>`).join('')}</div>` : ''}
    <ol class="route-text">
      ${rows.map((r) => `${r.seg ? `<li class="rt-seg">${r.seg.M.icon} ${r.seg.same ? '—' : fmtDur(r.seg.min)}</li>` : ''}<li><b>${fmtT(r.arrive)}</b> ${(CATS[r.s.category] || CATS.other).icon} ${esc(r.s.name)}</li>`).join('')}
    </ol>

    <div class="gmap-hub">
      <div class="gmap-hub-head">
        <h4>📱 一鍵手機開 Google Maps 查路線 / 選交通工具</h4>
        <small>撳掣即自動打開手機 Google Maps App，即睇實時 JR、地鐵、巴士班次、步行同的士路線！</small>
      </div>
      ${segRows.length ? `<div class="gmap-legs">${segRows.map((r) => `
        <div class="gmap-leg">
          <div class="gmap-leg-name"><span class="leg-badge">${r.i}→${r.i + 1}</span> ${esc(r.seg.from.name)} <b>→</b> ${esc(r.s.name)}</div>
          <div class="gmap-leg-btns">
            <a class="gm-btn transit" href="${gDir(r.seg.from, r.s, 'transit')}" target="_blank" rel="noopener">🚇 電車/巴士</a>
            <a class="gm-btn walk" href="${gDir(r.seg.from, r.s, 'walk')}" target="_blank" rel="noopener">🚶 步行</a>
            <a class="gm-btn drive" href="${gDir(r.seg.from, r.s, 'taxi')}" target="_blank" rel="noopener">🚕 駕車</a>
          </div>
        </div>`).join('')}</div>` : ''}
      <div class="gmap-custom">
        <div class="gmap-custom-title">🔎 自訂查詢（支援由你而家手機位置出發）</div>
        <div class="gmap-custom-row">
          <select id="gmFrom" aria-label="出發地"><option value="__HERE__">📍 我目前位置 (手機 GPS)</option>${stopOpts}</select>
          <span class="gm-arrow">→</span>
          <select id="gmTo" aria-label="目的地">${stopOpts}</select>
        </div>
        <div class="gmap-custom-btns">
          <a id="gmGoTransit" class="gm-btn transit big" href="#" target="_blank" rel="noopener">🚇 Google Maps 查電車/巴士</a>
          <a id="gmGoWalk" class="gm-btn walk big" href="#" target="_blank" rel="noopener">🚶 步行</a>
          <a id="gmGoDrive" class="gm-btn drive big" href="#" target="_blank" rel="noopener">🚕 駕車</a>
        </div>
      </div>
    </div>

    <div class="sum-actions">
      <a class="btn primary" href="${gDay(rows.map((r) => r.s))}" target="_blank" rel="noopener">🗺️ Google Maps 開整日多站路線</a>
      <button class="btn" data-action="copy-day">📋 複製行程（WhatsApp 用）</button>
    </div>
    <p class="fine">※ 上方免費地圖已即時顯示各地點順序與道路路線；想查準確日本電車/巴士班次時，直接撳任何「Google Maps 查路線」即可喺手機 Google Maps App 打開。</p>
  </div>`;
  wireCustomGMap(rows);
}

function wireCustomGMap(rows) {
  const fromEl = $('#gmFrom'), toEl = $('#gmTo');
  if (!fromEl || !toEl || !rows.length) return;
  if (rows.length > 1) toEl.value = rows[1].s.id;
  const syncLinks = () => {
    const fId = fromEl.value, tId = toEl.value;
    const to = rows.find((r) => r.s.id === tId)?.s || rows[0].s;
    const from = fId === '__HERE__' ? null : rows.find((r) => r.s.id === fId)?.s;
    $('#gmGoTransit').href = from ? gDir(from, to, 'transit') : gFromHere(to, 'transit');
    $('#gmGoWalk').href = from ? gDir(from, to, 'walk') : gFromHere(to, 'walk');
    $('#gmGoDrive').href = from ? gDir(from, to, 'taxi') : gFromHere(to, 'taxi');
  };
  fromEl.addEventListener('change', syncLinks);
  toEl.addEventListener('change', syncLinks);
  syncLinks();
}

function copyDayText() {
  const day = curDay(); const rows = S._rows || []; if (!day) return;
  const lines = [`📅 ${dayLabel(day.id)} ${day.title || ''}`];
  rows.forEach((r) => {
    if (r.seg) lines.push(`   ↓ ${r.seg.M.icon} ${r.seg.M.label} ${r.seg.same ? '' : fmtDur(r.seg.min)}`);
    const c = CATS[r.s.category] || CATS.other;
    lines.push(`${fmtT(r.arrive, false)}${r.stay ? '–' + fmtT(r.depart, false) : ''} ${c.icon} ${r.s.name}${r.s.fixedTime ? ` 📌${r.s.fixedTime}` : ''}`);
  });
  lines.push('', location.href.split('#')[0]);
  copyText(lines.join('\n'));
}

function initSortable() {
  const el = $('#stopList');
  if (!window.Sortable || !el.querySelector('.row')) return;
  if (sortable && sortable.el === el) return;
  sortable?.destroy();
  sortable = window.Sortable.create(el, {
    handle: '.drag-handle', draggable: '.row', animation: 160, ghostClass: 'drag-ghost',
    delay: 100, delayOnTouchOnly: true,
    onStart: () => { dragging = true; },
    onEnd: (e) => {
      dragging = false;
      if (e.oldIndex !== e.newIndex) {
        const ids = [...el.querySelectorAll('.row')].map((x) => x.dataset.id);
        renormalize(ids.map((id) => S.stops.find((s) => s.id === id)).filter(Boolean));
      }
      schedule();
    },
  });
}

function renormalize(list) {
  const updates = list.map((s, i) => ({ id: s.id, patch: { order: (i + 1) * 1000 } })).filter((u, i) => list[i].order !== u.patch.order);
  if (updates.length) store.batchUpdate('stops', updates);
}

// =====================================================================
//  渲染：想去清單
// =====================================================================
function renderIdeas() {
  const f = S.ideaFilter;
  const pool = S.stops.filter((s) => s.dayId === 'pool');
  const cats = [...new Set(pool.map((s) => s.category))];
  $('#ideaFilter').innerHTML = [['all', '全部', pool.length], ...cats.map((k) => [k, `${(CATS[k] || CATS.other).icon} ${(CATS[k] || CATS.other).label}`, pool.filter((s) => s.category === k).length])]
    .map(([k, l, n]) => `<button class="fchip ${f === k ? 'on' : ''}" data-action="idea-filter" data-v="${k}">${l} <small>${n}</small></button>`).join('');
  const list = pool.filter((s) => f === 'all' || s.category === f)
    .sort((a, b) => ((b.likes || []).length - (a.likes || []).length) || ((b.createdAt || 0) - (a.createdAt || 0)));
  const dayOpts = sortedDays().map((d) => `<option value="${d.id}">${dayLabel(d.id)} ${esc(d.title || '')}</option>`).join('');
  $('#ideaList').innerHTML = list.length ? list.map((s, i) => {
    const c = CATS[s.category] || CATS.other;
    const liked = (s.likes || []).includes(me.name);
    return `<article class="idea" style="--c:${c.color}">
      <div class="idea-top"><span class="idea-num">${i + 1}</span><span class="cat-chip">${c.icon} ${c.label}</span>
        <button class="like ${liked ? 'on' : ''}" data-action="like" data-id="${s.id}">👍 ${(s.likes || []).length}</button></div>
      <h3 data-action="focus-stop" data-id="${s.id}">${esc(s.name)}</h3>
      ${s.address ? `<div class="stop-addr">${esc(s.address)}</div>` : ''}
      ${s.note ? `<div class="stop-note">${linkify(s.note)}</div>` : ''}
      ${commentsHtml(s)}
      <div class="stop-meta"><span>✍️ ${esc(s.addedBy || '?')}</span>${(s.likes || []).length ? `<span>❤️ ${esc(s.likes.join('、'))}</span>` : ''}${s.stayMin ? `<span>⏱ ${fmtDur(s.stayMin)}</span>` : ''}</div>
      <div class="idea-actions">
        <select data-action="move-idea" data-id="${s.id}"><option value="">📅 排入邊日…</option>${dayOpts}</select>
        <a class="icon" href="${gFromHere(s, 'transit')}" target="_blank" rel="noopener" title="開 Google Maps 導航去呢度">🚀</a>
        <a class="icon" href="${gPlace(s)}" target="_blank" rel="noopener" title="Google Maps 睇詳情">🔍</a>
        <button class="icon" data-action="add-comment" data-id="${s.id}" title="留言">💬</button>
        <button class="icon" data-action="edit-stop" data-id="${s.id}" title="編輯">✏️</button>
        <button class="icon del" data-action="del-stop" data-id="${s.id}" title="刪除">🗑️</button>
      </div>
    </article>`;
  }).join('') : `<div class="empty">仲未有地點，喺上面搜尋加入啦！</div>`;
}

// =====================================================================
//  渲染：⭐ 地圖喜愛 / 想去標記
// =====================================================================
function filteredFavs() {
  return S.pins.filter((p) => {
    if (S.favFilter !== 'all' && p.tag !== S.favFilter) return false;
    if (S.favWho === '__MINE__' && p.addedBy !== me.name) return false;
    if (S.favWho !== 'all' && S.favWho !== '__MINE__' && p.addedBy !== S.favWho) return false;
    return true;
  }).sort((a, b) => ((b.likes || []).length - (a.likes || []).length) || ((b.createdAt || 0) - (a.createdAt || 0)));
}

function renderFavs() {
  const all = S.pins;
  const f = S.favFilter;
  const tagCounts = {};
  all.forEach((p) => (tagCounts[p.tag || 'love'] = (tagCounts[p.tag || 'love'] || 0) + 1));
  $('#favFilter').innerHTML = [
    ['all', '全部', all.length],
    ...Object.entries(FAV_TAGS).filter(([k]) => tagCounts[k]).map(([k, t]) => [k, `${t.icon} ${t.label}`, tagCounts[k]]),
  ].map(([k, l, n]) => `<button class="fchip ${f === k ? 'on' : ''}" data-action="fav-filter" data-v="${k}">${l} <small>${n}</small></button>`).join('');

  const authors = [...new Set(all.map((p) => p.addedBy).filter(Boolean))];
  $('#favWhoFilter').innerHTML = authors.length > 1 ? [
    ['all', '👥 所有人'],
    ...(me.name ? [['__MINE__', `🙋 我標註 (${all.filter((p) => p.addedBy === me.name).length})`]] : []),
    ...authors.filter((a) => a !== me.name).map((a) => [a, `✍️ ${a} (${all.filter((p) => p.addedBy === a).length})`]),
  ].map(([k, l]) => `<button class="fchip sm ${S.favWho === k ? 'on' : ''}" data-action="fav-who" data-v="${esc(k)}">${esc(l)}</button>`).join('') : '';

  const list = filteredFavs();
  const dayOpts = sortedDays().map((d) => `<option value="${d.id}">${dayLabel(d.id)} ${esc(d.title || '')}</option>`).join('');
  $('#favList').innerHTML = list.length ? list.map((p) => {
    const t = FAV_TAGS[p.tag] || FAV_TAGS.love;
    const liked = (p.likes || []).includes(me.name);
    return `<article class="idea fav-card" style="--c:${t.color}">
      <div class="idea-top">
        <span class="fav-badge" style="background:${t.color}">${t.icon}</span>
        <span class="cat-chip">${t.icon} ${t.label}</span>
        <button class="like ${liked ? 'on' : ''}" data-action="like-fav" data-id="${p.id}">👍 ${(p.likes || []).length}</button>
      </div>
      <h3 data-action="focus-fav" data-id="${p.id}">${esc(p.name)}</h3>
      ${p.address ? `<div class="stop-addr">${esc(p.address)}</div>` : ''}
      ${!hasLL(p) ? `<div class="hint">📍 未有座標，撳 ✏️ 搜尋重新定位</div>` : ''}
      ${p.note ? `<div class="stop-note">${linkify(p.note)}</div>` : ''}
      <div class="stop-meta">
        <span>✍️ ${esc(p.addedBy || '朋友')}</span>
        ${(p.likes || []).length ? `<span>❤️ ${esc(p.likes.join('、'))}</span>` : ''}
      </div>
      <div class="idea-actions">
        <select data-action="copy-fav-day" data-id="${p.id}"><option value="">📅 加入行程…</option>${dayOpts}</select>
        <a class="icon" href="${gFromHere(p, 'transit')}" target="_blank" rel="noopener" title="從目前位置 Google Maps 導航">🚀</a>
        <a class="icon" href="${gPlace(p)}" target="_blank" rel="noopener" title="Google Maps 睇詳情">🔍</a>
        <button class="icon" data-action="edit-fav" data-id="${p.id}" title="編輯">✏️</button>
        <button class="icon del" data-action="del-fav" data-id="${p.id}" title="刪除">🗑️</button>
      </div>
    </article>`;
  }).join('') : `<div class="empty">仲未喺地圖標記喜愛地點 ⭐<br>撳右上角 <b>「📍 點擊地圖插針」</b> 直接喺地圖上揀位置，或者喺上面搜尋地點收藏！</div>`;
}

// =====================================================================
//  渲染：購物清單（按成員分區 + 圖片拖曳上傳 / 預覽）
// =====================================================================
function getShopMembers() {
  const set = new Set();
  if (me.name) set.add(me.name);
  getMembers().forEach((m) => { if (m && m.trim()) set.add(m.trim()); });
  S.items.forEach((it) => { if (it.who && it.who.trim()) set.add(it.who.trim()); });
  return [...set];
}

function itemMatchesMember(it, member) {
  if (member === '__ALL__') return true;
  if (member === '__UNASSIGNED__') return !(it.who || '').trim();
  const w = (it.who || '').trim();
  return w === member || w.split(/[,，、/&+]+/).map((x) => x.trim()).includes(member);
}

function renderShopItemRow(it, showStore = false) {
  const st = showStore ? S.stops.find((s) => s.id === it.stopId) : null;
  return `<div class="item-row shop-row ${it.done ? 'done' : ''}" data-drop-item="${it.id}">
    <input type="checkbox" data-action="toggle-item" data-id="${it.id}" ${it.done ? 'checked' : ''}>
    ${it.img
      ? `<button type="button" class="item-thumb" data-action="preview-img" data-id="${it.id}" title="點擊放大圖片（可於店內展示給店員）"><img src="${it.img}" alt="${esc(it.text)}" loading="lazy"></button>`
      : `<button type="button" class="item-thumb empty-thumb" data-action="edit-item" data-id="${it.id}" title="拖曳圖片到呢行，或撳呢度加入商品相">📷</button>`}
    <div class="item-main" data-action="edit-item" data-id="${it.id}">
      <div class="item-text">${esc(it.text)}${num(it.qty) > 1 ? ` <b>×${num(it.qty)}</b>` : ''}</div>
      <div class="item-sub">
        ${it.who ? `🙋 ${esc(it.who)}` : '🤝 未指定'}
        ${st ? ` · 📍 ${esc(st.name)}` : ''}
        ${num(it.price) ? ` · ${yen(num(it.price))}` : ''}
        ${it.note ? ` · ${esc(it.note)}` : ''}
        ${it.done && it.doneBy ? ` · ✅ ${esc(it.doneBy)} 買咗` : ''}
      </div>
    </div>
    ${it.url ? `<a class="icon" href="${esc(it.url)}" target="_blank" rel="noopener" title="參考連結">🔗</a>` : ''}
    <button class="icon del" data-action="del-item" data-id="${it.id}" title="刪除">🗑️</button>
  </div>`;
}

function renderShop() {
  const members = getShopMembers();
  if (S.shopMember !== '__ALL__' && S.shopMember !== '__UNASSIGNED__' && !members.includes(S.shopMember)) {
    S.shopMember = '__ALL__';
  }
  const unassignedCount = S.items.filter((it) => !(it.who || '').trim()).length;
  $('#shopMembers').innerHTML = `
    <button class="mchip ${S.shopMember === '__ALL__' ? 'on' : ''}" data-action="shop-member" data-v="__ALL__">
      👥 <b>所有人</b> <small>${S.items.length}</small>
    </button>
    ${members.map((m) => {
      const cnt = S.items.filter((it) => itemMatchesMember(it, m)).length;
      const isMe = m === me.name;
      return `<button class="mchip ${S.shopMember === m ? 'on' : ''}" data-action="shop-member" data-v="${esc(m)}">
        <span class="avatar xs" style="background:${hashColor(m)}">${esc(initial(m))}</span>
        <b>${esc(m)}${isMe ? ' (我)' : ''}</b> <small>${cnt}</small>
      </button>`;
    }).join('')}
    ${unassignedCount ? `<button class="mchip ${S.shopMember === '__UNASSIGNED__' ? 'on' : ''}" data-action="shop-member" data-v="__UNASSIGNED__">🤝 未指定 <small>${unassignedCount}</small></button>` : ''}
    <button class="mchip add-m" data-action="add-shop-member" title="新開一個成員嘅購物分區">＋ 新成員清單</button>`;

  const scoped = S.items.filter((it) => itemMatchesMember(it, S.shopMember));
  const f = S.shopFilter === 'mine' ? 'all' : S.shopFilter;
  const total = scoped.reduce((a, it) => a + num(it.price) * (num(it.qty) || 1), 0);
  const done = scoped.filter((it) => it.done).length;
  const groupToggle = S.shopMember === '__ALL__' ? `
    <span class="v-sep"></span>
    <button class="fchip ${S.shopGroupBy === 'member' ? 'on' : ''}" data-action="shop-groupby" data-v="member">👤 按成員分區</button>
    <button class="fchip ${S.shopGroupBy === 'store' ? 'on' : ''}" data-action="shop-groupby" data-v="store">📍 按地點分區</button>` : '';
  $('#shopFilter').innerHTML = [['todo', `未買 ${scoped.length - done}`], ['all', `全部 ${scoped.length}`], ['done', `已買 ${done}`]]
    .map(([k, l]) => `<button class="fchip ${f === k ? 'on' : ''}" data-action="shop-filter" data-v="${k}">${l}</button>`).join('')
    + groupToggle
    + `<span class="shop-total">${S.shopMember === '__ALL__' ? '全員' : esc(S.shopMember) + ' '}預算 <b>${yen(total)}</b> ${hkd(total)}</span>`;

  const list = scoped.filter((it) => f === 'all' || (f === 'todo' && !it.done) || (f === 'done' && it.done));

  if (S.shopMember === '__ALL__' && S.shopGroupBy === 'member') {
    const sections = [];
    const seen = new Set();
    members.forEach((m) => {
      const mItems = list.filter((it) => (it.who || '').trim() === m);
      mItems.forEach((it) => seen.add(it.id));
      if (mItems.length || f === 'all' || f === 'todo') sections.push({ name: m, items: mItems });
    });
    const rest = list.filter((it) => !seen.has(it.id));
    if (rest.length) sections.push({ name: '', items: rest });
    const nonEmpty = sections.filter((sec) => sec.items.length > 0);
    const displaySecs = nonEmpty.length ? sections : sections.slice(0, members.length);

    $('#shopList').innerHTML = displaySecs.length ? displaySecs.map((sec) => {
      const sub = sec.items.reduce((a, it) => a + num(it.price) * (num(it.qty) || 1), 0);
      const label = sec.name ? `<span class="avatar xs" style="background:${hashColor(sec.name)}">${esc(initial(sec.name))}</span> <b>${esc(sec.name)}${sec.name === me.name ? ' (我)' : ''}</b> 嘅購物清單` : '🤝 <b>共同 / 其他</b>';
      return `<div class="group">
        <div class="group-head row-head">
          <div class="gh-title">${label} <small>${sec.items.length}件${sub ? ` · ${yen(sub)} ${hkd(sub)}` : ''}</small></div>
          <button class="btn sm ghost" data-action="add-item" data-who="${esc(sec.name)}">＋ 加俾${sec.name ? esc(sec.name) : '共同'}</button>
        </div>
        ${sec.items.length
          ? sec.items.sort((a, b) => (a.done - b.done) || ((a.createdAt || 0) - (b.createdAt || 0))).map((it) => renderShopItemRow(it, true)).join('')
          : `<div class="empty-mini">仲未有想買嘅嘢，撳右邊「＋」或者拖圖片入上面就加到！</div>`}
      </div>`;
    }).join('') : `<div class="empty">冇嘢喺度 🛒</div>`;
    return;
  }

  // 指定單一成員 或 按地點分區
  const groups = new Map();
  for (const it of list) {
    const st = S.stops.find((s) => s.id === it.stopId);
    const key = st ? st.id : '_';
    if (!groups.has(key)) groups.set(key, { st, items: [] });
    groups.get(key).items.push(it);
  }
  const sortKey = (g) => (g.st ? (g.st.dayId === 'pool' ? 'z' : String(dayIndex(g.st.dayId)).padStart(2, '0')) + String(g.st.order).padStart(10, '0') : 'zz');
  const arr = [...groups.values()].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const memberBanner = S.shopMember !== '__ALL__' && S.shopMember !== '__UNASSIGNED__'
    ? `<div class="member-banner"><span><span class="avatar xs" style="background:${hashColor(S.shopMember)}">${esc(initial(S.shopMember))}</span> <b>${esc(S.shopMember)}</b> 嘅專屬購物清單</span><button class="btn sm primary" data-action="add-item" data-who="${esc(S.shopMember)}">＋ 新增俾 ${esc(S.shopMember)}</button></div>`
    : '';
  $('#shopList').innerHTML = memberBanner + (arr.length ? arr.map((g) => `
    <div class="group">
      <div class="group-head">${g.st ? `${(CATS[g.st.category] || CATS.other).icon} <b>${esc(g.st.name)}</b> <small>${dayLabel(g.st.dayId)}</small>` : '📝 <b>未指定購買地點</b>'}</div>
      ${g.items.sort((a, b) => (a.done - b.done) || ((a.createdAt || 0) - (b.createdAt || 0))).map((it) => renderShopItemRow(it, false)).join('')}
    </div>`).join('') : `<div class="empty">呢個清單暫時未有項目 🛒<br>拖圖片入上面，或者撳「＋ 新增」加入想買嘅嘢！</div>`);
}

// =====================================================================
//  渲染：預訂
// =====================================================================
function renderBookings() {
  const today = parseD(tokyoNow().date);
  const list = [...S.bookings].sort((a, b) => ((a.date || '9') + (a.time || '')).localeCompare((b.date || '9') + (b.time || '')));
  $('#bookList').innerHTML = list.length ? list.map((b) => {
    const t = BOOK_TYPES[b.type] || BOOK_TYPES.other;
    const days = b.date ? Math.round((parseD(b.date) - today) / 86400000) : null;
    const nights = b.endDate && b.date ? Math.round((parseD(b.endDate) - parseD(b.date)) / 86400000) : 0;
    return `<article class="book type-${esc(b.type)}">
      <div class="book-icon">${t.icon}</div>
      <div class="book-body">
        <div class="book-top"><span class="book-date">${b.date ? `${b.date.replace(/-/g, '/')}（${wd(b.date)}）` : '日期未定'}${b.time ? ` ${esc(b.time)}` : ''}${nights ? ` → ${md(b.endDate)} · ${nights}晚` : ''}</span>
          ${days != null && days >= 0 ? `<span class="countdown">${days === 0 ? '今日' : `${days}日後`}</span>` : ''}</div>
        <h3>${esc(b.title)}</h3>
        ${b.from || b.to ? `<div class="book-route">${esc(b.from || '')} ${b.from && b.to ? '<span>→</span>' : ''} ${esc(b.to || '')}</div>` : ''}
        ${b.note ? `<div class="stop-note">${linkify(b.note)}</div>` : ''}
        <div class="book-foot">
          ${b.ref ? `<button class="ref" data-action="copy" data-text="${esc(b.ref)}">🎫 ${esc(b.ref)} <small>複製</small></button>` : ''}
          ${num(b.price) ? `<span class="price">${yen(num(b.price))} <small>${hkd(num(b.price))}</small></span>` : ''}
          <span class="sp"></span>
          <button class="icon" data-action="edit-booking" data-id="${b.id}">✏️</button>
          <button class="icon del" data-action="del-booking" data-id="${b.id}">🗑️</button>
        </div>
      </div>
    </article>`;
  }).join('') : `<div class="empty">未有預訂資料</div>`;
}

// =====================================================================
//  渲染：💸 分帳 (AA 結算)
// =====================================================================
function computeSettlement(expenses, members) {
  const bal = {};
  members.forEach((m) => (bal[m] = 0));
  let total = 0, unAssigned = 0;
  for (const e of expenses) {
    const amt = num(e.amount);
    if (amt <= 0) continue;
    total += amt;
    if (!e.paidBy || e.paidBy.startsWith('待填')) { unAssigned++; continue; }
    const split = Array.isArray(e.splitBy) && e.splitBy.length ? e.splitBy : members;
    bal[e.paidBy] = (bal[e.paidBy] || 0) + amt;
    const share = amt / split.length;
    split.forEach((m) => (bal[m] = (bal[m] || 0) - share));
  }
  const creditors = Object.entries(bal).filter(([, v]) => v > 1).map(([n, v]) => ({ n, v })).sort((a, b) => b.v - a.v);
  const debtors = Object.entries(bal).filter(([, v]) => v < -1).map(([n, v]) => ({ n, v: -v })).sort((a, b) => b.v - a.v);
  const transfers = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amt = Math.min(debtors[i].v, creditors[j].v);
    if (amt > 1) transfers.push({ from: debtors[i].n, to: creditors[j].n, amount: amt });
    debtors[i].v -= amt; creditors[j].v -= amt;
    if (debtors[i].v <= 1) i++;
    if (creditors[j].v <= 1) j++;
  }
  return { total, bal, transfers, unAssigned };
}

function renderSplit() {
  const members = getMembers();
  const list = [...S.expenses].sort((a, b) => (b.date || '').localeCompare(a.date || '') || ((b.createdAt || 0) - (a.createdAt || 0)));
  const { total, bal, transfers, unAssigned } = computeSettlement(list, members);
  const per = members.length ? total / members.length : 0;

  $('#splitSummary').innerHTML = `
    <div class="summary split-sum">
      ${unAssigned ? `<div class="warn" style="margin-bottom:10px">💡 有 ${unAssigned} 筆已匯入嘅巴士費用仲未揀「邊個俾錢」，請先撳「👥 成員」改返你哋 3 位嘅名，再撳下面嘅項目設定付款人。</div>` : ''}
      <div class="stats">
        <div><b>${yen(total)}</b><span>共同總開支 ${hkd(total)}</span></div>
        <div><b>${yen(per)}</b><span>平均每人（${members.length}人）${hkd(per)}</span></div>
        <div><b>${list.length}</b><span>筆帳目</span></div>
      </div>
      <div class="bal-row">
        ${Object.entries(bal).map(([m, v]) => `
          <span class="bal-chip ${v > 1 ? 'pos' : v < -1 ? 'neg' : ''}">
            <span class="avatar xs" style="background:${hashColor(m)}">${esc(initial(m))}</span>
            <b>${esc(m)}</b> ${v > 1 ? '+' + yen(v) : v < -1 ? '-' + yen(-v) : '已平帳'}
          </span>`).join('')}
      </div>
      <div class="settle-box">
        <h4>💰 結算建議</h4>
        ${transfers.length ? transfers.map((t) => `
          <div class="transfer">
            <b>${esc(t.from)}</b> <span>→ 轉俾 →</span> <b>${esc(t.to)}</b>
            <strong class="t-amt">${yen(t.amount)} <small>${hkd(t.amount)}</small></strong>
          </div>`).join('') : `<p class="fine" style="margin:0">${list.length && !unAssigned ? '🎉 大家已經平帳！' : '輸入付款人後會自動計算最少轉帳次數。'}</p>`}
      </div>
    </div>`;

  $('#expenseList').innerHTML = list.length ? `<div class="group" style="margin-top:12px">
    <div class="group-head"><b>🧾 帳目明細</b></div>
    ${list.map((e) => `
      <div class="item-row">
        <div class="item-main" data-action="edit-expense" data-id="${e.id}">
          <div class="item-text">${esc(EXP_CATS[e.category] || '📎')} <b>${esc(e.title)}</b></div>
          <div class="item-sub">${e.date ? `${e.date.replace(/-/g, '/')} · ` : ''}💳 <b>${esc(e.paidBy || '未指定')}</b> 俾錢 · 平分：${esc((e.splitBy || []).join('、'))}${e.note ? ` · ${esc(e.note)}` : ''}</div>
        </div>
        <div class="exp-amt"><b>${yen(num(e.amount))}</b><small>${hkd(num(e.amount))}</small></div>
        <button class="icon del" data-action="del-expense" data-id="${e.id}">🗑️</button>
      </div>`).join('')}
  </div>` : `<div class="empty" style="margin-top:12px">未有帳目記錄，撳「＋ 記帳」開始記錄！</div>`;
}

// =====================================================================
//  渲染：準備清單
// =====================================================================
function renderPack() {
  const groups = {};
  S.checklist.forEach((c) => (groups[c.group || '其他'] ||= []).push(c));
  const mine = S.checklist.filter((c) => (c.doneBy || []).includes(me.name)).length;
  const pct = S.checklist.length ? Math.round(mine / S.checklist.length * 100) : 0;
  $('#packList').innerHTML = `
    <div class="progress"><div style="width:${pct}%"></div><span>${me.name ? esc(me.name) + ' ' : ''}已準備 ${mine}/${S.checklist.length}（${pct}%）</span></div>
    ${Object.entries(groups).map(([g, arr]) => `
      <div class="group"><div class="group-head"><b>${esc(g)}</b></div>
        ${arr.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).map((c) => {
          const by = c.doneBy || []; const mineDone = by.includes(me.name);
          return `<div class="item-row ${mineDone ? 'done' : ''}">
            <input type="checkbox" data-action="toggle-check" data-id="${c.id}" ${mineDone ? 'checked' : ''}>
            <div class="item-main"><div class="item-text">${esc(c.text)}</div></div>
            <div class="who-dots">${by.map((n) => `<span class="avatar xs" style="background:${hashColor(n)}" title="${esc(n)} ✅">${esc(initial(n))}</span>`).join('')}</div>
            <button class="icon del" data-action="del-check" data-id="${c.id}">🗑️</button>
          </div>`;
        }).join('')}
      </div>`).join('')}`;
}

// =====================================================================
//  渲染：實用資訊
// =====================================================================
function renderInfo() {
  $('#infoPanel').innerHTML = `
  <div class="info-grid">
    <div class="info-card wide eq-card">
      <h3>🌋 遇到地震 / 災害點算？（北海道冬季必讀急救包）</h3>
      <div class="eq-grid">
        <div class="eq-box">
          <h4>🏠 室內 / 民宿 / 酒店</h4>
          <ul>
            <li><b>伏低・掩護・抓緊</b>：即刻躲入堅固枱底，用枕頭或袋保護頭頸。</li>
            <li>遠離玻璃窗、電視、衣櫃同吊燈；<b>切勿急住搭𨋢或衝出街</b>。</li>
            <li>搖晃停止後先微微打開房門（防門框變形被困），再確認酒店職員指示。</li>
          </ul>
        </div>
        <div class="eq-box">
          <h4>♨️ 浸溫泉中（洞爺湖 / 登別注意）</h4>
          <ul>
            <li>地板好滑，<b>千祈唔好急跑</b>！先蹲低用毛巾護住頭部，遠離大片玻璃幕牆。</li>
            <li>停震後先著好鞋/拖鞋同厚衫（出面零下極易失溫），跟酒店職員疏散。</li>
          </ul>
        </div>
        <div class="eq-box">
          <h4>❄️ 戶外雪地 / 沿海地區</h4>
          <ul>
            <li>遠離招牌、電線桿同建築物外牆，特別提防<b>屋頂積雪與冰柱震落</b>！</li>
            <li>若喺沿海（小樽、登別/室蘭海邊）收到<b>海嘯警報（津波警報）</b>，即刻往高地或堅固高層撤離。</li>
          </ul>
        </div>
        <div class="eq-box">
          <h4>🚆 搭 JR / 地鐵 / 巴士 & 震後通訊</h4>
          <ul>
            <li>車廂內緊握扶手護頭，<b>切勿強行開門跳落路軌</b>，跟從車長廣播。</li>
            <li>震後電話語音易塞車，優先用 <b>WhatsApp / 文字訊息</b> 報平安；若啟動免費災害 Wi-Fi 可連 <code>00000JAPAN</code>（免密碼，勿登入銀行）。</li>
            <li>停電時只收現金，隨身帶齊<b>護照 + 保暖外套 + 充電寶 + 日元現金</b>。</li>
          </ul>
        </div>
      </div>
      <div class="eq-phrases">
        <b>🗣️ 緊急日文短句：</b>
        <span><code>助けて！(Tasukete!)</code> 救命</span>
        <span><code>避難所はどこですか？(Hinanjo wa doko desu ka?)</code> 避難所喺邊？</span>
        <span><code>病院に行きたいです (Byouin ni ikitai desu)</code> 我想去醫院</span>
      </div>
      <div class="eq-links">
        <a class="btn danger-solid" href="https://www.data.jma.go.jp/multi/" target="_blank" rel="noopener">🌊 日本氣象廳：即時地震・海嘯警報 (繁中)</a>
        <a class="btn primary" href="https://www.google.com/maps/search/?api=1&query=%E9%81%BF%E9%9B%A3%E5%A0%B4%E6%89%80" target="_blank" rel="noopener">🏃 Google Maps 搜附近避難場所</a>
        <a class="btn" href="https://www.jnto.go.jp/safety-tips/eng/app.html" target="_blank" rel="noopener">📲 下載官方「Safety tips」地震速報 App</a>
        <a class="btn" href="https://www3.nhk.or.jp/nhkworld/" target="_blank" rel="noopener">📺 NHK WORLD 即時新聞</a>
      </div>
      <p class="fine">💡 強烈建議出發前全員手機安裝免費官方 App：<b>Safety tips</b>（支援繁中，地震速報/海嘯/撤離指南）及 <b>特務機關 NERV 防災</b>。</p>
    </div>

    <div class="info-card wide">
      <h3>🔗 北海道旅遊實用官方連結（交通停駛・航班・入境必查）</h3>
      <div class="link-grid">
        <a class="ulink" href="https://www3.jrhokkaido.co.jp/webunkou/index_en.html" target="_blank" rel="noopener">
          <span>🚆</span><div><b>JR 北海道 即時運行狀態</b><small>大雪最易停駛/延誤，出門前必 Check</small></div>
        </a>
        <a class="ulink" href="https://www.jrhokkaido.co.jp/global/" target="_blank" rel="noopener">
          <span>🎫</span><div><b>JR 北海道 官網（繁中）</b><small>路線圖、快速 Airport 與周遊券資訊</small></div>
        </a>
        <a class="ulink" href="https://www.donanbus.co.jp/" target="_blank" rel="noopener">
          <span>🚌</span><div><b>道南巴士 官網</b><small>洞爺湖・登別溫泉・新千歲機場巴士動態</small></div>
        </a>
        <a class="ulink" href="https://www.new-chitose-airport.jp/tw/" target="_blank" rel="noopener">
          <span>✈️</span><div><b>新千歲機場 官網（繁中）</b><small>即時航班起降、國內線美食手信地圖</small></div>
        </a>
        <a class="ulink" href="https://www.road-info-prvs.mlit.go.jp/" target="_blank" rel="noopener">
          <span>🛣️</span><div><b>北海道道路與積雪實況 (MLIT)</b><small>查看封路、暴風雪與即時路面影像</small></div>
        </a>
        <a class="ulink" href="https://www.jma.go.jp/bosai/" target="_blank" rel="noopener">
          <span>🌨️</span><div><b>日本氣象廳 防災氣象警報</b><small>暴風雪警報、降雪量與氣溫預報</small></div>
        </a>
        <a class="ulink" href="https://vjw.digital.go.jp/" target="_blank" rel="noopener">
          <span>🛂</span><div><b>Visit Japan Web 入境登記</b><small>入境審查・海關申報・免稅 QR Code</small></div>
        </a>
        <a class="ulink" href="https://www.jnto.go.jp/safety-tips/eng/index.html" target="_blank" rel="noopener">
          <span>🏥</span><div><b>JNTO 日本旅客緊急安全與就醫指南</b><small>24小時支援資訊、多語醫療機構查詢</small></div>
        </a>
      </div>
    </div>

    <div class="info-card">
      <h3>🚨 緊急求助電話（手機點擊直撥）</h3>
      <ul class="plain">
        <li><a href="tel:110"><b>110</b></a> 警察（報案）</li>
        <li><a href="tel:119"><b>119</b></a> 救護車 / 消防</li>
        <li><a href="tel:05038162787"><b>050-3816-2787</b></a> JNTO 24小時旅客熱線（中/英）</li>
        <li><a href="tel:+8521868"><b>+852 1868</b></a> 香港入境處「在外香港居民求助熱線」</li>
        <li><a href="tel:+81570026571"><b>+81-570026571</b></a> 洞爺湖乃之風酒店</li>
      </ul>
    </div>
    <div class="info-card">
      <h3>💴 日元 ⇄ 港幣</h3>
      <div class="conv">
        <label>¥ 日元<input id="cvJpy" type="number" inputmode="decimal" value="1000"></label>
        <span>⇄</span>
        <label>HK$ 港幣<input id="cvHkd" type="number" inputmode="decimal"></label>
      </div>
      <div class="conv-quick">${[500, 1000, 3000, 5000, 10000, 30000].map((v) => `<button class="fchip" data-action="cv" data-v="${v}">¥${v.toLocaleString()}</button>`).join('')}</div>
      <p class="fine" id="rateInfo">匯率載入中…</p>
    </div>
    <div class="info-card">
      <h3>🕐 日本當地時間</h3>
      <p class="big" id="jpTime">--:--</p>
      <p class="fine">日本時間比香港快 1 小時。一月北海道大約 07:05 日出、16:20 日落，戶外景點建議安排喺日落前！</p>
    </div>
    <div class="info-card">
      <h3>👫 同朋友 Online 一起編輯</h3>
      <p>將條 Link Send 俾朋友即可即時一齊改行程、插針標記、傳購物圖片同分帳：</p>
      <div class="share"><input id="shareUrl" readonly><button class="btn primary" data-action="copy-link">複製</button></div>
      <p class="fine" id="modeInfo"></p>
      <button class="btn primary" data-action="open-settings">⚙️ 雲端同步與地圖設定</button>
      <button class="btn" data-action="ask-name">👤 更改名稱</button>
    </div>
    <div class="info-card wide">
      <h3>❄️ 冬天北海道遊客小貼士</h3>
      <ul class="tips">
        <li>🥾 行路要「企鵝步」：細步、重心放前；路面結黑冰超滑，建議到便利店 / 藥妝買鞋底冰爪（約 ¥1,000）。</li>
        <li>🚌 大雪可能令巴士 / JR 延誤或停駛，已訂班次出發前一晚再 check，去機場記得預留緩衝時間。</li>
        <li>🔋 低溫令手機電量跌得好快，充電寶放貼身口袋保暖。</li>
        <li>♨️ 溫泉禮儀：先坐低沖洗乾淨先落池、毛巾唔好浸入水、紋身一般唔准入大浴場（可用防水貼紙遮）。</li>
        <li>🧾 免稅購物：同一間店買滿 ¥5,000（未含稅）即可免稅，記得隨身帶護照正本！</li>
        <li>🚕 的士起錶約 ¥670–¥700，3 位朋友短途平分有時同搭地鐵差唔多，仲唔使拎行李行雪地。</li>
        <li>🌙 一月約 16:20 就天黑，藻岩山夜景、小樽運河煤氣燈 16:30–17:30 已經好靚，唔使等到好夜。</li>
      </ul>
    </div>
    <div class="info-card">
      <h3>💾 備份與還原</h3>
      <p class="fine">行程 ID：<code>${esc(tripId)}</code></p>
      <button class="btn" data-action="backup">⬇️ 下載備份 (JSON)</button>
      <button class="btn" data-action="restore">⬆️ 匯入還原</button>
      <button class="btn ghost" data-action="clear-cache">🧹 清除路線快取</button>
    </div>
  </div>`;
  const jpy = $('#cvJpy'), hk = $('#cvHkd');
  jpy.addEventListener('input', () => { if (S.rate) hk.value = (num(jpy.value) * S.rate).toFixed(1); });
  hk.addEventListener('input', () => { if (S.rate) jpy.value = Math.round(num(hk.value) / S.rate); });
  $('#shareUrl').value = location.origin + location.pathname + (new URLSearchParams(location.search).get('trip') ? `?trip=${enc(tripId)}` : '');
  setInterval(updateClock, 20000); updateClock();
}
function updateClock() { const el = $('#jpTime'); if (el) el.textContent = `🇯🇵 ${tokyoNow().hm}`; }
function updateInfo() {
  const r = $('#rateInfo');
  if (r) r.textContent = S.rate ? `匯率：¥1,000 ≈ HK$${(S.rate * 1000).toFixed(1)}（${S.rateLive ? '即時匯率' : '參考匯率'}）` : '匯率載入中…';
  const jpy = $('#cvJpy'), hk = $('#cvHkd');
  if (jpy && hk && S.rate && document.activeElement !== hk) hk.value = (num(jpy.value) * S.rate).toFixed(1);
  const m = $('#modeInfo');
  if (m && store) m.textContent = store.mode === 'cloud'
    ? '☁️ 已連接 Firebase 雲端，所有人嘅修改會即時同步。'
    : '💾 目前係本機模式（未填 Firebase），撳下面「⚙️ 設定」即可開啟多人即時編輯。';
}

// =====================================================================
//  在線人數 / 名稱
// =====================================================================
function renderMe() {
  $('#meName').textContent = me.name || '設定名稱';
  $('#meAvatar').textContent = initial(me.name);
  $('#meAvatar').style.background = me.name ? hashColor(me.name) : '#94a3b8';
}
function renderPresence() {
  const now = Date.now();
  const online = S.presence.filter((p) => now - (p.lastSeen || 0) < 100000 && p.id !== me.id && p.name);
  const uniq = [...new Map(online.map((p) => [p.name, p])).values()];
  $('#presence').innerHTML = uniq.length
    ? uniq.slice(0, 5).map((p) => `<span class="avatar" style="background:${hashColor(p.name)}" title="${esc(p.name)} 在線">${esc(initial(p.name))}</span>`).join('') + `<span class="online-txt">${uniq.length}人在線</span>`
    : '';
}
function startPresence() {
  const beat = () => { if (me.name && store) store.set('presence', me.id, { name: me.name, lastSeen: Date.now() }); };
  beat();
  setInterval(beat, 40000);
  setInterval(renderPresence, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });
}
function askName() {
  openForm({
    title: '👋 你係邊位？',
    intro: '輸入你嘅名稱，朋友就知邊個加咗邊個地點、留言同想買乜。',
    fields: [{ name: 'name', label: '名稱', value: me.name || '', placeholder: '例如：Ken', required: true }],
    submitText: '確定',
    onSubmit: (v) => {
      const old = me.name; me.name = v.name.trim().slice(0, 20); saveMe(); renderMe();
      if (store) store.set('presence', me.id, { name: me.name, lastSeen: Date.now() });
      if (old && old !== me.name) toast('已更改名稱（之前嘅投票 / 剔選仍然保留舊名）', 3500);
      schedule();
    },
  });
}

// =====================================================================
//  地圖（100% 免費互動地圖：OpenStreetMap / 日本國土地理院 / CARTO / 衛星圖）
// =====================================================================
function updateMapStyleBtn(spec) {
  const b = $('#mapStyleBtn');
  if (b && spec) b.textContent = spec.label;
}

async function initMapSafe() {
  const fb = $('#mapFallback');
  updateMapStyleBtn(Maps.getTileStyle());
  try {
    await Maps.initFreeMap($('#map'), {
      onMapClick: onFreeMapClick,
      onStyleChange: updateMapStyleBtn,
    });
    fb.classList.add('hidden');
    S.fitNext = true;
    schedule();
  } catch (e) {
    console.error(e);
    fb.innerHTML = `<div><div class="fb-icon">🗺️</div><b>免費地圖暫時未能載入（請檢查網絡）</b><p>行程、投票、清單、分帳同「Google Maps 查路線」按鈕仍然正常可用。</p></div>`;
    fb.classList.remove('hidden');
  }
}

function renderMapLayer() {
  renderMapSummary();
  if (!Maps.isReady()) return;
  let points = [], segments = [];
  const merge = (p) => {
    const ex = points.find((q) => q.kind !== 'fav' && Math.abs(q.lat - p.lat) < 0.00025 && Math.abs(q.lng - p.lng) < 0.00025);
    if (ex) {
      ex.label = `${ex.label}·${p.label}`.replace(/^(.{0,9}).*$/, '$1');
      ex.title = `${ex.title} / ${p.title}`;
      ex.highlight ||= p.highlight;
      return;
    }
    points.push(p);
  };
  const pushFavPins = (list) => {
    list.filter(hasLL).forEach((p) => {
      const t = FAV_TAGS[p.tag] || FAV_TAGS.love;
      points.push({
        kind: 'fav', lat: +p.lat, lng: +p.lng, label: t.icon, color: t.color,
        title: `${t.icon} ${p.name}`, onClick: (m) => showFavInfo(p, m),
      });
    });
  };
  if (S.tab === 'favs' && !S.mapAll) {
    pushFavPins(filteredFavs());
  } else if (S.mapAll) {
    sortedDays().forEach((d, di) => {
      const list = dayStops(d.id).filter(hasLL);
      const col = DAY_COLORS[di % 8];
      list.forEach((s, i) => {
        merge({ lat: +s.lat, lng: +s.lng, label: `${di + 1}`, color: col, small: true, title: `D${di + 1} ${s.name}`, onClick: (m) => showStopInfo(s, m) });
        if (i > 0) segments.push({ from: { lat: +list[i - 1].lat, lng: +list[i - 1].lng }, to: { lat: +s.lat, lng: +s.lng }, color: col, dashed: true, weight: 3 });
      });
    });
    if (S.showFavsOnMap) pushFavPins(S.pins);
  } else if (S.tab === 'ideas') {
    const pool = S.stops.filter((s) => s.dayId === 'pool' && hasLL(s))
      .sort((a, b) => ((b.likes || []).length - (a.likes || []).length) || ((b.createdAt || 0) - (a.createdAt || 0)));
    pool.forEach((s, i) => merge({ lat: +s.lat, lng: +s.lng, label: `${i + 1}`, color: (CATS[s.category] || CATS.other).color, title: s.name, onClick: (m) => showStopInfo(s, m) }));
    if (S.showFavsOnMap) pushFavPins(S.pins);
  } else {
    const day = curDay();
    const rows = day ? computeRows(day, dayStops(day.id)) : [];
    const now = tokyoNow();
    const isToday = day && day.date === now.date;
    rows.forEach((r) => {
      const s = r.s;
      if (hasLL(s)) merge({ lat: +s.lat, lng: +s.lng, label: `${r.i + 1}`, color: (CATS[s.category] || CATS.other).color, title: `${r.i + 1}. ${s.name}`, highlight: isToday && r.arrive <= now.min && now.min < r.depart, onClick: (m) => showStopInfo(s, m, r) });
      const g = r.seg;
      if (g && g.geo && !g.same) segments.push({ from: { lat: +g.from.lat, lng: +g.from.lng }, to: { lat: +s.lat, lng: +s.lng }, path: g.path, color: g.M.color, dashed: !g.path });
    });
    if (S.showFavsOnMap) pushFavPins(S.pins);
  }
  const sig = JSON.stringify([Maps.getEngine(), S.mapAll, S.tab, S.dayId, S.showFavsOnMap, points.map((p) => [p.kind || '', p.lat, p.lng, p.label, p.color, !!p.highlight]), segments.map((s) => [s.color, s.path?.length || 0, s.from.lat, s.to.lat])]);
  Maps.draw({ points, segments, fit: S.fitNext, sig });
  S.fitNext = false;
  S._points = points;
}

function renderMapSummary() {
  const el = $('#mapSummary');
  const nav = $('#mapNavBtn');
  if (S.tab === 'favs' && !S.mapAll) {
    const list = filteredFavs();
    el.innerHTML = `⭐ 喜愛標記地圖 · ${list.length} 個地點`;
    if (nav) nav.href = list[0] ? gPlace(list[0]) : 'https://www.google.com/maps/@42.85,141.25,8z';
    return;
  }
  if (S.mapAll) { el.innerHTML = `🗾 全部 8 日路線${S.showFavsOnMap && S.pins.length ? ` + ⭐${S.pins.length}` : ''}`; if (nav) nav.href = 'https://www.google.com/maps/@42.85,141.25,8z'; return; }
  if (S.tab === 'ideas') { el.innerHTML = `💡 想去清單 · ${S.stops.filter((s) => s.dayId === 'pool').length} 個地點`; return; }
  const day = curDay(); if (!day) { el.innerHTML = ''; return; }
  const list = dayStops(day.id);
  const rows = S._rows || computeRows(day, list);
  const travel = rows.reduce((a, r) => a + (r.seg?.min || 0), 0);
  el.innerHTML = `<b>D${dayIndex(day.id) + 1}</b> ${md(day.date)}（${wd(day.date)}）· ${rows.length}站${travel ? ` · 🚏 ${fmtDur(travel)}` : ''}${S.showFavsOnMap && S.pins.length ? ` · ⭐${S.pins.length}` : ''}`;
  if (nav) nav.href = gDay(list);
}

function showFavInfo(p, marker) {
  const t = FAV_TAGS[p.tag] || FAV_TAGS.love;
  const day = curDay();
  const el = document.createElement('div');
  el.className = 'iw';
  el.innerHTML = `<div class="iw-title">${t.icon} ${esc(p.name)}</div>
    <div class="iw-time">${t.label}${p.addedBy ? ` · ✍️ ${esc(p.addedBy)}` : ''}${(p.likes || []).length ? ` · 👍 ${p.likes.length}` : ''}</div>
    ${p.address ? `<div class="iw-addr">${esc(p.address)}</div>` : ''}
    ${p.note ? `<div class="iw-addr" style="color:var(--text)">${esc(p.note)}</div>` : ''}
    <div class="iw-actions col">
      <a class="iw-primary" href="${gFromHere(p, 'transit')}" target="_blank" rel="noopener">🚀 從我目前位置出發 (Google Maps)</a>
      ${day ? `<button type="button" data-k="addday">📅 加入 ${esc(dayLabel(day.id))}</button>` : ''}
      <div class="iw-row">
        <a href="${gPlace(p)}" target="_blank" rel="noopener">🔍 睇評分/時間</a>
        <button type="button" data-k="edit">✏️ 編輯</button>
      </div>
    </div>`;
  el.querySelector('[data-k="addday"]')?.addEventListener('click', () => { Maps.closeInfo(); if (day) copyFavToDay(p.id, day.id); });
  el.querySelector('[data-k="edit"]')?.addEventListener('click', () => { Maps.closeInfo(); editFavPin(p.id); });
  Maps.openInfo(marker, el);
}

function showStopInfo(s, marker, row) {
  const c = CATS[s.category] || CATS.other;
  const prev = row?.seg && !row.seg.same ? row.seg.from : null;
  const el = document.createElement('div');
  el.className = 'iw';
  el.innerHTML = `<div class="iw-title">${c.icon} ${esc(s.name)}</div>
    ${row ? `<div class="iw-time">🕘 ${fmtT(row.arrive)}${row.stay ? ' – ' + fmtT(row.depart) : ''}</div>` : `<div class="iw-time">${esc(dayLabel(s.dayId))}</div>`}
    ${s.address ? `<div class="iw-addr">${esc(s.address)}</div>` : ''}
    <div class="iw-actions col">
      <a class="iw-primary" href="${gFromHere(s, 'transit')}" target="_blank" rel="noopener">🚀 從我目前位置出發 (Google Maps)</a>
      ${prev ? `<a href="${gDir(prev, s, s.mode || 'transit')}" target="_blank" rel="noopener">🗺️ 由上一站過去 (Google Maps)</a>` : ''}
      <div class="iw-row">
        <a href="${gPlace(s)}" target="_blank" rel="noopener">🔍 睇評分/時間</a>
        <button type="button">📝 跳去行程</button>
      </div>
    </div>`;
  el.querySelector('button').onclick = () => {
    Maps.closeInfo();
    if (s.dayId === 'pool') { switchTab('ideas'); editStop(s.id); return; }
    if (S.tab !== 'plan') switchTab('plan');
    if (S.dayId !== s.dayId) selectDay(s.dayId);
    setTimeout(() => {
      const card = document.getElementById('stop-' + s.id);
      if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.classList.add('flash'); setTimeout(() => card.classList.remove('flash'), 1600); }
    }, 80);
  };
  Maps.openInfo(marker, el);
}

function showAddLocationPopup(p) {
  const day = curDay();
  const el = document.createElement('div');
  el.className = 'iw';
  el.innerHTML = `<div class="iw-title">📍 ${esc(p.name)}</div>${p.address ? `<div class="iw-addr">${esc(p.address)}</div>` : ''}
    <div class="iw-actions col">
      <button type="button" data-k="fav">⭐ 標註為地圖喜愛地點</button>
      ${day ? `<button type="button" data-k="day">➕ 加入 ${esc(dayLabel(day.id))}</button>` : ''}
      <button type="button" data-k="pool">💡 加入想去清單</button>
      <div class="iw-row">
        <a href="${gFromHere(p, 'transit')}" target="_blank" rel="noopener">🚀 導航去</a>
        <a href="${gPlace(p)}" target="_blank" rel="noopener">🔍 GMap 搜尋</a>
      </div>
    </div>`;
  el.querySelectorAll('button').forEach((b) => b.onclick = async () => {
    Maps.closeInfo();
    const data = { ...p, category: guessCat(p.types, p.name), stayMin: 60 };
    if (b.dataset.k === 'fav') editFavPin(null, p);
    else if (b.dataset.k === 'day') { if (S.tab !== 'plan') switchTab('plan'); await addStopToDay(data); }
    else await addIdea(data);
  });
  Maps.openInfo({ lat: p.lat, lng: p.lng }, el);
}

function toggleDropPin(force) {
  S.dropPinMode = force !== undefined ? !!force : !S.dropPinMode;
  $('#mapDropBanner')?.classList.toggle('hidden', !S.dropPinMode);
  const btn = $('#dropPinBtn');
  if (btn) {
    btn.classList.toggle('active-drop', S.dropPinMode);
    btn.textContent = S.dropPinMode ? '✕ 取消插針模式' : '📍 點擊地圖插針';
  }
  Maps.setDropMode(S.dropPinMode);
  if (S.dropPinMode) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast('📍 請直接點擊上方地圖任何位置標註喜愛地點！', 3500);
  }
}

async function onFreeMapClick({ lat, lng }) {
  if (S.dropPinMode) {
    toggleDropPin(false);
    toast('📍 正在讀取位置…', 1500);
    const p = await Maps.reverseGeocode(lat, lng);
    editFavPin(null, p);
    return;
  }
  const loading = document.createElement('div');
  loading.className = 'iw';
  loading.innerHTML = '<div class="iw-title">📍 查詢呢個位置…</div>';
  Maps.openInfo({ lat, lng }, loading);
  const p = await Maps.reverseGeocode(lat, lng);
  showAddLocationPopup(p);
}

function setMapSize(sz) {
  const w = $('#mapWrap');
  w.classList.remove('size-s', 'size-m', 'size-l');
  w.classList.add('size-' + sz);
  localStorage.setItem('hk-map-size', sz);
  Maps.resize();
}

// =====================================================================
//  地點輸入元件（Google Places / 北海道地點庫 + OSM 自動完成）
// =====================================================================
function guessCat(types = [], text = '') {
  const t = new Set(types || []);
  const has = (...a) => a.some((x) => t.has(x));
  if (has('lodging', 'hotel', 'resort_hotel', 'japanese_inn')) return 'hotel';
  if (has('airport', 'train_station', 'bus_station', 'transit_station', 'subway_station', 'light_rail_station', 'bus_stop', 'station')) return 'transport';
  if (has('cafe', 'bakery', 'coffee_shop', 'dessert_shop', 'ice_cream_shop', 'confectionery', 'dessert_restaurant', 'tea_house')) return 'cafe';
  if (has('restaurant', 'meal_takeaway', 'bar', 'ramen_restaurant', 'sushi_restaurant', 'japanese_restaurant', 'seafood_restaurant', 'barbecue_restaurant', 'food')) return 'food';
  if (has('spa', 'public_bath', 'hot_spring', 'sauna')) return 'onsen';
  if (has('shopping_mall', 'store', 'department_store', 'supermarket', 'drugstore', 'convenience_store', 'clothing_store', 'gift_shop', 'market', 'electronics_store', 'mall')) return 'shop';
  if (/拉麵|ラーメン|ramen|壽司|寿司|sushi|食堂|居酒屋|燒肉|焼肉|成吉思汗|ジンギスカン|湯咖哩|スープカレー|蟹|かに|海鮮|丼|市場/i.test(text)) return 'food';
  if (/café|cafe|咖啡|カフェ|甜品|スイーツ|LeTAO|六花亭|蛋糕|パフェ|雪糕/i.test(text)) return 'cafe';
  if (/溫泉|温泉|湯|足湯|onsen/i.test(text)) return 'onsen';
  if (/站|駅|機場|空港|巴士|バス|station|airport/i.test(text)) return 'transport';
  if (/酒店|ホテル|hotel|旅館|民宿|airbnb/i.test(text)) return 'hotel';
  if (/商店|百貨|唐吉訶德|ドン・キホーテ|藥妝|薬|outlet|mall|PARCO|大丸|BIC|Loft|AEON/i.test(text)) return 'shop';
  return 'sight';
}

function mountPlaceAdder(box, { placeholder, onAdd }) {
  box.innerHTML = `<div class="adder">
    <div class="adder-search">
      <input type="text" class="a-input" placeholder="🔍 ${esc(placeholder)}" autocomplete="off" enterkeyhint="search">
      <div class="suggest hidden"></div>
    </div>
    <div class="adder-picked hidden"></div>
    <div class="adder-row">
      <select class="a-cat" title="分類"><option value="auto">🪄 自動分類</option>${Object.entries(CATS).map(([k, c]) => `<option value="${k}">${c.icon} ${c.label}</option>`).join('')}</select>
      <select class="a-stay" title="停留時間">${STAY_OPTS.map((m) => `<option value="${m}" ${m === 60 ? 'selected' : ''}>⏱ 停留 ${m ? fmtDur(m) : '0分'}</option>`).join('')}</select>
      <button type="button" class="btn primary a-add">＋ 加入</button>
    </div>
  </div>`;
  const input = box.querySelector('.a-input'), sug = box.querySelector('.suggest'), picked = box.querySelector('.adder-picked');
  const cat = box.querySelector('.a-cat'), stay = box.querySelector('.a-stay'), btn = box.querySelector('.a-add');
  let chosen = null, token = null, timer = null, seq = 0, results = [], active = -1;
  const hide = () => { sug.classList.add('hidden'); active = -1; };
  const showPicked = () => {
    if (!chosen) { picked.classList.add('hidden'); return; }
    picked.innerHTML = `📍 <b>${esc(chosen.name)}</b> <span>${esc(chosen.address || '')}</span> <a href="${gPlace(chosen)}" target="_blank" rel="noopener">🔍 Google Maps↗</a>`;
    picked.classList.remove('hidden');
  };
  const paint = () => sug.querySelectorAll('.sg').forEach((el, i) => el.classList.toggle('active', i === active));
  input.addEventListener('input', () => {
    chosen = null; showPicked(); clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 1) { hide(); return; }
    timer = setTimeout(async () => {
      const my = ++seq;
      token ||= Maps.newSession();
      try {
        const list = await Maps.suggest(q, token);
        if (my !== seq) return;
        results = list; active = -1;
        if (!list.length) { hide(); return; }
        sug.innerHTML = list.map((r, i) => `<div class="sg" data-i="${i}"><b>${esc(r.main)}</b><small>${esc(r.secondary)}</small></div>`).join('');
        sug.classList.remove('hidden');
      } catch (e) {
        console.warn(e); hide();
      }
    }, 240);
  });
  const choose = async (i) => {
    const r = results[i]; if (!r) return;
    hide(); input.value = r.main;
    try { chosen = await Maps.resolveSuggestion(r); chosen.name = chosen.name || r.main; }
    catch (e) { console.warn(e); chosen = { name: r.main, address: r.secondary }; }
    token = null; showPicked();
    if (hasLL(chosen)) Maps.focus(chosen.lat, chosen.lng, 14);
  };
  sug.addEventListener('click', (e) => { const el = e.target.closest('.sg'); if (el) choose(+el.dataset.i); });
  input.addEventListener('keydown', (e) => {
    const open = !sug.classList.contains('hidden');
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault(); const n = results.length;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; paint();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && results.length && active >= 0) choose(active);
      else if (open && results.length && !chosen) choose(0).then(add);
      else add();
    } else if (e.key === 'Escape') hide();
  });
  input.addEventListener('blur', () => setTimeout(hide, 250));
  const add = async () => {
    const q = input.value.trim();
    if (!q) { input.focus(); return; }
    btn.disabled = true; btn.textContent = '加入中…';
    try {
      let place = chosen;
      if (!place) { try { const r = await Maps.searchText(q); if (r[0]) place = r[0]; } catch (e) { console.warn(e); } }
      if (!place) place = { name: q };
      const category = cat.value === 'auto' ? (place.category || guessCat(place.types, `${place.name} ${q}`)) : cat.value;
      await onAdd({ name: place.name || q, address: place.address || '', lat: place.lat ?? null, lng: place.lng ?? null, placeId: place.placeId || '', category, stayMin: +stay.value });
      input.value = ''; chosen = null; showPicked(); cat.value = 'auto';
    } finally { btn.disabled = false; btn.textContent = '＋ 加入'; }
  };
  btn.addEventListener('click', add);
}

function requireName() {
  if (me.name) return true;
  askName(); return false;
}

async function addStopToDay(p) {
  const day = curDay(); if (!day) return;
  const { order, prev } = appendInfo(day.id, S.insertAfterId);
  S.insertAfterId = null;
  store.add('stops', {
    dayId: day.id, order, name: p.name, address: p.address || '', lat: p.lat ?? null, lng: p.lng ?? null, placeId: p.placeId || '',
    category: p.category || 'sight', stayMin: p.stayMin ?? 60, mode: prev ? defaultMode(prev, p) : 'walk', manualMin: '', fixedTime: '',
    note: '', cost: '', url: '', addedBy: me.name || '匿名', likes: [], comments: [],
  });
  toast(`✅ 已加入 ${dayLabel(day.id)}：${p.name}${hasLL(p) ? '' : '（未有地圖位置）'}`);
  S.fitNext = true;
}

async function addIdea(p) {
  store.add('stops', {
    dayId: 'pool', order: Date.now(), name: p.name, address: p.address || '', lat: p.lat ?? null, lng: p.lng ?? null, placeId: p.placeId || '',
    category: p.category || 'sight', stayMin: p.stayMin ?? 60, mode: 'transit', manualMin: '', fixedTime: '',
    note: '', cost: '', url: '', addedBy: me.name || '匿名', likes: me.name ? [me.name] : [], comments: [],
  });
  toast(`💡 已加入想去清單：${p.name}`);
  S.fitNext = true;
}

function guessFavTag(cat) {
  if (cat === 'food') return 'food';
  if (cat === 'cafe') return 'cafe';
  if (cat === 'shop') return 'shop';
  if (cat === 'onsen') return 'onsen';
  return 'love';
}

async function addFavFromSearch(p) {
  const tag = guessFavTag(p.category);
  store.add('pins', {
    name: p.name, address: p.address || '', lat: p.lat ?? null, lng: p.lng ?? null,
    tag, note: '', addedBy: me.name || '匿名', likes: me.name ? [me.name] : [],
  });
  toast(`⭐ 已標記喺地圖：${p.name}`);
  S.fitNext = true;
  if (hasLL(p)) Maps.focus(p.lat, p.lng, 14);
}

function editFavPin(id, prePlace = null) {
  const p = id ? S.pins.find((x) => x.id === id) : null;
  const initTag = p?.tag || (prePlace ? guessFavTag(guessCat(prePlace.types, prePlace.name)) : 'love');
  openForm({
    title: p ? `✏️ 編輯標記：${p.name}` : '⭐ 標註喜愛 / 想去地點上地圖',
    fields: [
      { name: 'name', label: '地點名稱', value: p?.name ?? prePlace?.name ?? '', required: true, placeholder: '例如：湯咖哩 Suage+、秘境打卡位' },
      { name: 'tag', label: '標記分類', type: 'select', value: initTag, options: Object.entries(FAV_TAGS).map(([k, t]) => ({ value: k, label: `${t.icon} ${t.label}` })), half: true },
      { name: 'address', label: '地址 / 備註位置', value: p?.address ?? prePlace?.address ?? '', half: true },
      { name: 'note', label: '📝 點解想去 / 必食推介', type: 'textarea', rows: 3, value: p?.note ?? '', placeholder: '營業時間、必點菜式、預約提示…' },
      { name: 'relocate', label: '📍 重新搜尋定位（留空 = 保留目前位置）', value: '', placeholder: hasLL(p || prePlace) ? '座標已設定' : '輸入地點名搜尋座標' },
    ],
    danger: p ? { text: '🗑️ 刪除標記', onClick: () => { if (!confirm(`確定刪除標記「${p.name}」？`)) return false; store.remove('pins', id); toast('🗑️ 已刪除標記'); return true; } } : null,
    onSubmit: async (v) => {
      const data = { name: v.name.trim(), tag: v.tag, address: v.address.trim(), note: v.note };
      if (!p && prePlace) { data.lat = prePlace.lat ?? null; data.lng = prePlace.lng ?? null; }
      if (v.relocate.trim()) {
        try {
          const r = await Maps.searchText(v.relocate.trim());
          if (r[0]) { data.lat = r[0].lat; data.lng = r[0].lng; if (!data.address) data.address = r[0].address; toast('📍 已更新位置：' + r[0].name); }
          else toast('搵唔到呢個地點');
        } catch (e) { toast('搜尋失敗：' + e.message); }
      }
      if (p) { store.update('pins', id, data); toast('✅ 已更新地圖標記'); }
      else {
        store.add('pins', { ...data, addedBy: me.name || '匿名', likes: me.name ? [me.name] : [] });
        toast(`⭐ 已成功插針喺地圖：${data.name}`);
        if (hasLL(data)) Maps.focus(data.lat, data.lng, 14);
      }
    },
  });
}

function copyFavToDay(pinId, dayId) {
  const p = S.pins.find((x) => x.id === pinId); if (!p) return;
  const { order, prev } = appendInfo(dayId);
  const t = FAV_TAGS[p.tag] || FAV_TAGS.love;
  store.add('stops', {
    dayId, order, name: p.name, address: p.address || '', lat: p.lat ?? null, lng: p.lng ?? null, placeId: '',
    category: t.cat || 'sight', stayMin: 60, mode: prev ? defaultMode(prev, p) : 'walk', manualMin: '', fixedTime: '',
    note: p.note || '', cost: '', url: '', addedBy: me.name || p.addedBy || '朋友', likes: [], comments: [],
  });
  toast(`📅 已將「${p.name}」加入 ${dayLabel(dayId)}（地圖收藏會繼續保留）`);
}

// =====================================================================
//  圖片自動壓縮（免 Firebase Storage，直接同步到所有朋友手機）+ 燈箱預覽
// =====================================================================
function compressImageFile(file, maxSide = 720, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) { reject(new Error('請選擇圖片檔案')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('無法解析呢張圖片'));
      img.onload = () => {
        const encodeAt = (side, q) => {
          let w = img.width, h = img.height;
          if (w > side || h > side) {
            if (w >= h) { h = Math.round(h * side / w); w = side; }
            else { w = Math.round(w * side / h); h = side; }
          }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          return c.toDataURL('image/jpeg', q);
        };
        let out = encodeAt(maxSide, quality);
        if (out.length > 220000) out = encodeAt(560, 0.56);
        if (out.length > 350000) out = encodeAt(440, 0.45);
        resolve(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function getDroppedImage(dt) {
  if (!dt) return null;
  if (dt.files?.length) {
    const f = [...dt.files].find((x) => x.type.startsWith('image/'));
    if (f) return f;
  }
  if (dt.items?.length) {
    for (const it of dt.items) {
      if (it.kind === 'file' && it.type.startsWith('image/')) return it.getAsFile();
    }
  }
  return null;
}

function initShopDropZones() {
  const dz = $('#shopDropZone'), fi = $('#shopQuickFile'), shopList = $('#shopList');
  if (!dz || !fi) return;
  const openWithImage = async (file) => {
    try {
      toast('🖼️ 壓縮圖片中…', 1500);
      const dataUrl = await compressImageFile(file);
      const baseName = (file.name || '').replace(/\.[^.]+$/, '').replace(/^(image|screenshot|img|pxl|dsc)[-_ \d]*$/i, '').trim();
      const who = S.shopMember !== '__ALL__' && S.shopMember !== '__UNASSIGNED__' ? S.shopMember : (me.name || '');
      editItem(null, '', { preImg: dataUrl, preName: baseName, preWho: who });
    } catch (e) { toast('圖片處理失敗：' + e.message, 4000); }
  };
  dz.addEventListener('click', () => fi.click());
  fi.addEventListener('change', (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) openWithImage(f); });
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('drag-over'); }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, () => dz.classList.remove('drag-over')));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    const f = getDroppedImage(e.dataTransfer);
    if (f) openWithImage(f);
    else toast('請拖曳圖片檔案（JPG / PNG / WebP）');
  });

  // 直接將圖片拖落任何現有購物項目行，即時配圖！
  shopList.addEventListener('dragover', (e) => {
    const row = e.target.closest('[data-drop-item]');
    if (!row) return;
    e.preventDefault();
    shopList.querySelectorAll('.row-drag-over').forEach((x) => { if (x !== row) x.classList.remove('row-drag-over'); });
    row.classList.add('row-drag-over');
  });
  shopList.addEventListener('dragleave', (e) => {
    const row = e.target.closest('[data-drop-item]');
    if (row && !row.contains(e.relatedTarget)) row.classList.remove('row-drag-over');
  });
  shopList.addEventListener('drop', async (e) => {
    const row = e.target.closest('[data-drop-item]');
    shopList.querySelectorAll('.row-drag-over').forEach((x) => x.classList.remove('row-drag-over'));
    if (!row) return;
    e.preventDefault();
    const f = getDroppedImage(e.dataTransfer);
    if (!f) return;
    try {
      const dataUrl = await compressImageFile(f);
      store.update('items', row.dataset.dropItem, { img: dataUrl });
      toast('🖼️ 已加入商品圖片並即時同步！');
    } catch (err) { toast('圖片處理失敗：' + err.message, 4000); }
  });

  // 喺購物分頁直接按 Ctrl+V 貼上截圖亦會即時開啟新增！
  document.addEventListener('paste', (e) => {
    if (S.tab !== 'shop' || $('#modalRoot').children.length) return;
    const f = getDroppedImage(e.clipboardData);
    if (f) { e.preventDefault(); openWithImage(f); }
  });
}

function initLightbox() {
  const lb = $('#lightbox');
  if (!lb) return;
  const close = () => lb.classList.add('hidden');
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('.lb-close')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.classList.contains('hidden')) close(); });
}

function openLightbox(src, caption = '') {
  const lb = $('#lightbox');
  $('#lbImg').src = src;
  $('#lbCap').textContent = caption;
  lb.classList.remove('hidden');
}

// =====================================================================
//  表單 / Modal
// =====================================================================
function fieldHtml(f) {
  const id = 'f_' + f.name;
  const req = f.required ? 'required' : '';
  let input;
  if (f.type === 'select') input = `<select id="${id}" name="${f.name}">${f.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(f.value ?? '') ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
  else if (f.type === 'textarea') input = `<textarea id="${id}" name="${f.name}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}">${esc(f.value ?? '')}</textarea>`;
  else if (f.type === 'checks') input = `<div class="checks">${f.options.map((o) => `<label class="chk"><input type="checkbox" name="${f.name}" value="${esc(o.value)}" ${(f.value || []).includes(o.value) ? 'checked' : ''}><span>${esc(o.label)}</span></label>`).join('')}</div>`;
  else if (f.type === 'image') input = `<div class="img-drop" data-img-field="${f.name}">
    <input type="hidden" name="${f.name}" value="${esc(f.value ?? '')}">
    <input type="file" accept="image/*" class="img-file hidden">
    <div class="img-prev ${f.value ? '' : 'hidden'}">
      <img src="${esc(f.value ?? '')}" alt="預覽">
      <div class="img-prev-act"><span class="img-kb">${f.value ? '已附圖片' : ''}</span><button type="button" class="btn sm danger img-rm">🗑️ 移除</button></div>
    </div>
    <div class="img-empty ${f.value ? 'hidden' : ''}">
      <span>🖼️ 將圖片直接拖入嚟、按 <code>Ctrl+V</code> 貼上截圖，或點擊揀相</span>
    </div>
  </div>`;
  else if (f.type === 'member-input') input = `<div class="mem-input-wrap">
    <input id="${id}" name="${f.name}" type="text" value="${esc(f.value ?? '')}" placeholder="${esc(f.placeholder || '')}" ${req}>
    <div class="mem-quick">${(f.members || []).map((m) => `<button type="button" class="fchip sm" data-pick-member="${esc(m)}">${esc(m)}</button>`).join('')}</div>
  </div>`;
  else input = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}" placeholder="${esc(f.placeholder || '')}" ${f.type === 'number' ? 'inputmode="decimal" step="any"' : ''} ${req}>`;
  return `<div class="field ${f.half ? 'half' : ''}"><label for="${id}">${esc(f.label)}</label>${input}${f.help ? `<small>${esc(f.help)}</small>` : ''}</div>`;
}

function openForm({ title, intro, fields, submitText = '儲存', onSubmit, danger, extraBtn }) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<form class="modal" novalidate>
    <div class="modal-head"><h3>${esc(title)}</h3><button type="button" class="x" data-close aria-label="關閉">✕</button></div>
    <div class="modal-body">${intro ? `<p class="intro">${esc(intro)}</p>` : ''}<div class="fields">${fields.map(fieldHtml).join('')}</div></div>
    <div class="modal-foot">
      ${danger ? `<button type="button" class="btn danger" data-danger>${esc(danger.text)}</button>` : ''}
      ${extraBtn ? `<button type="button" class="btn" data-extra>${esc(extraBtn.text)}</button>` : ''}
      <span class="sp"></span>
      <button type="button" class="btn ghost" data-close>取消</button>
      <button type="submit" class="btn primary">${esc(submitText)}</button>
    </div></form>`;
  const close = () => {
    back.classList.add('out'); setTimeout(() => back.remove(), 150);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('paste', onPaste);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  // 綁定成員快捷按鈕
  back.querySelectorAll('[data-pick-member]').forEach((b) => b.addEventListener('click', () => {
    const inp = b.closest('.mem-input-wrap')?.querySelector('input');
    if (inp) inp.value = b.dataset.pickMember;
  }));

  // 綁定圖片拖曳 / 點擊揀相 / Ctrl+V 貼上
  const imgDrops = [...back.querySelectorAll('.img-drop')];
  const applyFile = async (box, file) => {
    const hid = box.querySelector('input[type=hidden]');
    const prev = box.querySelector('.img-prev'), emp = box.querySelector('.img-empty');
    const kb = box.querySelector('.img-kb');
    try {
      const dataUrl = await compressImageFile(file);
      hid.value = dataUrl;
      prev.querySelector('img').src = dataUrl;
      kb.textContent = `✅ 約 ${Math.round(dataUrl.length * 0.75 / 1024)} KB（自動壓縮）`;
      prev.classList.remove('hidden'); emp.classList.add('hidden');
    } catch (err) { toast('圖片處理失敗：' + err.message, 4000); }
  };
  imgDrops.forEach((box) => {
    const fi = box.querySelector('.img-file');
    const hid = box.querySelector('input[type=hidden]');
    const prev = box.querySelector('.img-prev'), emp = box.querySelector('.img-empty');
    emp.addEventListener('click', () => fi.click());
    prev.querySelector('img').addEventListener('click', () => fi.click());
    box.querySelector('.img-rm').addEventListener('click', (e) => {
      e.stopPropagation(); hid.value = ''; prev.querySelector('img').src = '';
      prev.classList.add('hidden'); emp.classList.remove('hidden');
    });
    fi.addEventListener('change', (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) applyFile(box, f); });
    ['dragenter', 'dragover'].forEach((ev) => box.addEventListener(ev, (e) => { e.preventDefault(); box.classList.add('drag-over'); }));
    ['dragleave', 'drop'].forEach((ev) => box.addEventListener(ev, () => box.classList.remove('drag-over')));
    box.addEventListener('drop', (e) => { e.preventDefault(); const f = getDroppedImage(e.dataTransfer); if (f) applyFile(box, f); });
  });
  const onPaste = (e) => {
    if (!imgDrops.length) return;
    const f = getDroppedImage(e.clipboardData);
    if (f) { e.preventDefault(); applyFile(imgDrops[0], f); }
  };
  document.addEventListener('paste', onPaste);

  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
  back.querySelector('[data-danger]')?.addEventListener('click', async () => { if (await danger.onClick()) close(); });
  const collect = () => {
    const fd = new FormData(back.querySelector('form')); const v = {};
    fields.forEach((f) => (v[f.name] = f.type === 'checks' ? fd.getAll(f.name).map(String) : (fd.get(f.name) ?? '').toString()));
    return v;
  };
  back.querySelector('[data-extra]')?.addEventListener('click', () => extraBtn.onClick(collect(), close));
  back.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = collect();
    const miss = fields.find((f) => f.required && (Array.isArray(v[f.name]) ? !v[f.name].length : !v[f.name].trim()));
    if (miss) { back.querySelector(`[name="${miss.name}"]`)?.focus(); toast(`請填寫「${miss.label}」`); return; }
    const btn = back.querySelector('[type=submit]'); btn.disabled = true;
    try { const r = await onSubmit(v); if (r !== false) close(); } finally { btn.disabled = false; }
  });
  $('#modalRoot').append(back);
  setTimeout(() => back.querySelector('input:not([type=checkbox]):not([type=hidden]):not([type=file]),textarea,select')?.focus(), 50);
}

const catOptions = () => Object.entries(CATS).map(([k, c]) => ({ value: k, label: `${c.icon} ${c.label}` }));
const dayOptions = (withPool = true) => [...(withPool ? [{ value: 'pool', label: '💡 想去清單（未排日子）' }] : []), ...sortedDays().map((d) => ({ value: d.id, label: `${dayLabel(d.id)} ${d.title || ''}` }))];

function editStop(id) {
  const s = S.stops.find((x) => x.id === id); if (!s) return;
  openForm({
    title: `✏️ ${s.name}`,
    fields: [
      { name: 'name', label: '名稱', value: s.name, required: true },
      { name: 'category', label: '分類', type: 'select', options: catOptions(), value: s.category, half: true },
      { name: 'dayId', label: '日子', type: 'select', options: dayOptions(), value: s.dayId, half: true },
      { name: 'fixedTime', label: '📌 固定時間（例如巴士開車）', type: 'time', value: s.fixedTime, half: true, help: '留空 = 按順序自動計' },
      { name: 'stayMin', label: '⏱ 停留（分鐘）', type: 'number', value: s.stayMin, half: true },
      { name: 'mode', label: '點樣去呢度（由上一站）', type: 'select', options: Object.entries(MODES).map(([k, m]) => ({ value: k, label: `${m.icon} ${m.label}` })), value: s.mode || 'walk', half: true },
      { name: 'manualMin', label: '交通時間（分鐘）', type: 'number', value: s.manualMin, half: true, help: '留空 = 自動計算' },
      { name: 'cost', label: '💴 預算（每人 ¥）', type: 'number', value: s.cost, half: true },
      { name: 'url', label: '🔗 連結（食評 / 官網 / 訂位）', value: s.url, half: true, placeholder: 'https://' },
      { name: 'note', label: '📝 備註', type: 'textarea', value: s.note, placeholder: '營業時間、必食、要訂位…' },
      { name: 'relocate', label: '📍 重新定位（輸入名稱搜尋，留空 = 不變）', value: '', placeholder: hasLL(s) ? '位置已設定' : '例如：札幌站' },
    ],
    danger: { text: '🗑️ 刪除', onClick: () => delStop(id) },
    onSubmit: async (v) => {
      const patch = {
        name: v.name.trim(), category: v.category, fixedTime: v.fixedTime, stayMin: num(v.stayMin),
        mode: v.mode, manualMin: v.manualMin === '' ? '' : num(v.manualMin), cost: v.cost, url: v.url.trim(), note: v.note, updatedBy: me.name || '',
      };
      if (v.dayId !== s.dayId) {
        patch.dayId = v.dayId;
        patch.order = v.dayId === 'pool' ? Date.now() : appendInfo(v.dayId).order;
      }
      if (v.relocate.trim()) {
        try {
          const r = await Maps.searchText(v.relocate.trim());
          if (r[0]) { Object.assign(patch, { lat: r[0].lat, lng: r[0].lng, address: r[0].address, placeId: r[0].placeId || '' }); toast('📍 已更新位置：' + r[0].name); }
          else toast('搵唔到呢個地點');
        } catch (e) { toast('搜尋失敗：' + e.message); }
      }
      store.update('stops', id, patch);
    },
  });
}

function addComment(id) {
  if (!requireName()) return;
  const s = S.stops.find((x) => x.id === id); if (!s) return;
  openForm({
    title: `💬 留言給「${s.name}」`,
    fields: [{ name: 'text', label: `${me.name} 嘅想法 / 建議`, type: 'textarea', rows: 3, placeholder: '例如：呢間要早半小時排隊 / 我想試海膽丼！', required: true }],
    submitText: '發佈',
    onSubmit: (v) => {
      store.arrayToggle('stops', id, 'comments', { id: uid(), by: me.name, text: v.text.trim(), at: Date.now() }, true);
      toast('💬 已發佈留言');
    },
  });
}

function delComment(stopId, idx) {
  const s = S.stops.find((x) => x.id === stopId);
  const c = s?.comments?.[idx];
  if (!c) return;
  if (!confirm(`刪除 ${c.by || ''} 嘅留言？`)) return;
  store.arrayToggle('stops', stopId, 'comments', c, false);
}

function delStop(id) {
  const s = S.stops.find((x) => x.id === id); if (!s) return false;
  if (!confirm(`確定刪除「${s.name}」？`)) return false;
  if (S.insertAfterId === id) S.insertAfterId = null;
  store.remove('stops', id);
  S.items.filter((it) => it.stopId === id).forEach((it) => store.update('items', it.id, { stopId: '' }));
  toast('🗑️ 已刪除');
  return true;
}

function moveStop(id, dir) {
  const s = S.stops.find((x) => x.id === id); if (!s) return;
  const list = dayStops(s.dayId);
  const i = list.findIndex((x) => x.id === id), j = i + dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  renormalize(list);
}

function moveToDay(id, dayId) {
  const s = S.stops.find((x) => x.id === id); if (!s) return;
  const { order, prev } = appendInfo(dayId);
  store.update('stops', id, { dayId, order, mode: prev ? defaultMode(prev, s) : 'walk', manualMin: '' });
  toast(`📅 已排入 ${dayLabel(dayId)}`);
}

function editDay() {
  const d = curDay(); if (!d) return;
  openForm({
    title: `✏️ ${dayLabel(d.id)}`,
    fields: [
      { name: 'title', label: '標題', value: d.title },
      { name: 'startTime', label: '🕘 出發時間', type: 'time', value: d.startTime || '09:00', half: true },
      { name: 'stay', label: '🏨 今晚住宿', value: d.stay, half: true },
      { name: 'wx', label: '🌤 天氣地區', type: 'select', value: d.wx, options: Object.entries(WX_LOCS).map(([k, l]) => ({ value: k, label: l.name })), half: true },
      { name: 'memo', label: '📝 當日備忘', type: 'textarea', rows: 4, value: d.memo },
    ],
    onSubmit: (v) => { store.update('days', d.id, v); if (v.wx !== d.wx) setTimeout(loadWeather, 300); },
  });
}

function editSegTime(id) {
  const s = S.stops.find((x) => x.id === id); if (!s) return;
  openForm({
    title: `🕒 去「${s.name}」嘅交通`,
    fields: [
      { name: 'mode', label: '交通方式', type: 'select', options: Object.entries(MODES).map(([k, m]) => ({ value: k, label: `${m.icon} ${m.label}` })), value: s.mode || 'walk' },
      { name: 'manualMin', label: '交通時間（分鐘）', type: 'number', value: s.manualMin, help: '留空 = 自動計算（步行 / 的士按實際道路；電車 / 巴士按車程估算）' },
    ],
    onSubmit: (v) => store.update('stops', id, { mode: v.mode, manualMin: v.manualMin === '' ? '' : num(v.manualMin) }),
  });
}

function stopOptions() {
  const opts = [{ value: '', label: '📝 未指定地點' }];
  sortedDays().forEach((d) => dayStops(d.id).forEach((s) => opts.push({ value: s.id, label: `${dayLabel(d.id)} · ${s.name}` })));
  S.stops.filter((s) => s.dayId === 'pool').forEach((s) => opts.push({ value: s.id, label: `💡 ${s.name}` }));
  return opts;
}

function editItem(id, stopId, opts = {}) {
  if (!requireName()) return;
  const it = id ? S.items.find((x) => x.id === id) : null;
  const defaultWho = it ? it.who : (opts.preWho !== undefined ? opts.preWho : (S.shopMember !== '__ALL__' && S.shopMember !== '__UNASSIGNED__' ? S.shopMember : me.name));
  openForm({
    title: it ? '✏️ 編輯想買' : '🛍️ 新增想買',
    fields: [
      { name: 'text', label: '物品名稱', value: it?.text ?? opts.preName ?? '', required: true, placeholder: '例如：白色戀人 36枚、Royce 生朱古力、EVE 止痛藥' },
      { name: 'img', label: '🖼️ 商品參考圖片（可拖曳 / Ctrl+V 貼上 / 揀相）', type: 'image', value: it?.img ?? opts.preImg ?? '' },
      { name: 'who', label: '🙋 邊個想要（屬於邊位成員嘅清單）', type: 'member-input', value: defaultWho, members: getShopMembers(), placeholder: '輸入名或撳下面快捷揀' },
      { name: 'qty', label: '數量', type: 'number', value: it?.qty ?? 1, half: true },
      { name: 'price', label: '單價 ¥（大約）', type: 'number', value: it?.price, half: true },
      { name: 'stopId', label: '📍 喺邊度買', type: 'select', options: stopOptions(), value: it?.stopId ?? stopId ?? '', half: true },
      { name: 'url', label: '🔗 參考網頁連結', value: it?.url, half: true, placeholder: 'https://' },
      { name: 'note', label: '📝 備註（顏色 / 尺碼 / 口味）', value: it?.note },
    ],
    danger: it ? { text: '🗑️ 刪除', onClick: () => { store.remove('items', id); return true; } } : null,
    onSubmit: (v) => {
      const data = { ...v, who: v.who.trim(), qty: num(v.qty) || 1, price: v.price };
      if (it) store.update('items', id, data);
      else { store.add('items', { ...data, done: false, addedBy: me.name }); toast('🛍️ 已加入購物清單'); }
    },
  });
}

function addShopMember() {
  openForm({
    title: '➕ 新開成員購物清單',
    intro: '輸入成員名稱後，就會喺「🛍️ 購物」同「💸 分帳」同步多一個獨立分區！',
    fields: [{ name: 'name', label: '成員名稱', placeholder: '例如：阿明、咩咩咩', required: true }],
    submitText: '建立',
    onSubmit: (v) => {
      const name = v.name.trim();
      if (!name) return false;
      const cur = getMembers();
      if (!cur.includes(name)) store.set('meta', 'members', { list: [...cur, name] });
      S.shopMember = name;
      toast(`✅ 已建立「${name}」嘅購物分區`);
      renderShop();
    },
  });
}

function editBooking(id) {
  const b = id ? S.bookings.find((x) => x.id === id) : null;
  openForm({
    title: b ? '✏️ 編輯預訂' : '🎫 新增預訂',
    fields: [
      { name: 'type', label: '類型', type: 'select', options: Object.entries(BOOK_TYPES).map(([k, t]) => ({ value: k, label: `${t.icon} ${t.label}` })), value: b?.type || 'other', half: true },
      { name: 'title', label: '名稱', value: b?.title, required: true, half: true },
      { name: 'date', label: '日期', type: 'date', value: b?.date || CONFIG.TRIP_START, half: true },
      { name: 'time', label: '時間', type: 'time', value: b?.time, half: true },
      { name: 'endDate', label: '結束日期（住宿退房）', type: 'date', value: b?.endDate, half: true },
      { name: 'ref', label: '預約號碼', value: b?.ref, half: true },
      { name: 'from', label: '出發 / 由', value: b?.from, half: true },
      { name: 'to', label: '到達 / 去', value: b?.to, half: true },
      { name: 'price', label: '價錢 ¥（總數）', type: 'number', value: b?.price, half: true },
      { name: 'note', label: '備註', type: 'textarea', value: b?.note },
    ],
    danger: b ? { text: '🗑️ 刪除', onClick: () => { if (!confirm('確定刪除？')) return false; store.remove('bookings', id); return true; } } : null,
    onSubmit: (v) => { b ? store.update('bookings', id, v) : store.add('bookings', v); },
  });
}

function editMembers() {
  openForm({
    title: '👥 修改同行成員（分帳用）',
    intro: '每行一個名，或者用逗號隔開。修改後所有人即時同步。',
    fields: [{ name: 'list', label: '成員名稱', type: 'textarea', rows: 4, value: getMembers().join('\n'), required: true }],
    onSubmit: (v) => {
      const list = [...new Set(v.list.split(/[\n,，、]+/).map((x) => x.trim()).filter(Boolean))];
      if (!list.length) return false;
      store.set('meta', 'members', { list });
      toast('👥 已更新成員名單');
    },
  });
}

function editExpense(id) {
  const e = id ? S.expenses.find((x) => x.id === id) : null;
  const members = getMembers();
  const payerOpts = members.map((m) => ({ value: m, label: m }));
  if (e?.paidBy && !members.includes(e.paidBy)) payerOpts.unshift({ value: e.paidBy, label: e.paidBy });
  const defaultPayer = e?.paidBy || (members.includes(me.name) ? me.name : members[0]);
  openForm({
    title: e ? '✏️ 編輯帳目' : '💸 新增共同開支',
    fields: [
      { name: 'title', label: '項目', value: e?.title, required: true, placeholder: '例如：二條市場海鮮丼、的士、門票' },
      { name: 'amount', label: '金額（日元 ¥）', type: 'number', value: e?.amount, required: true, half: true },
      { name: 'category', label: '分類', type: 'select', options: Object.entries(EXP_CATS).map(([k, l]) => ({ value: k, label: l })), value: e?.category || 'food', half: true },
      { name: 'paidBy', label: '💳 邊個俾錢', type: 'select', options: payerOpts, value: defaultPayer, half: true },
      { name: 'date', label: '日期', type: 'date', value: e?.date || curDay()?.date || CONFIG.TRIP_START, half: true },
      { name: 'splitBy', label: '👥 邊幾位平分', type: 'checks', options: members.map((m) => ({ value: m, label: m })), value: e?.splitBy?.length ? e.splitBy : members, required: true },
      { name: 'note', label: '📝 備註', value: e?.note },
    ],
    danger: e ? { text: '🗑️ 刪除', onClick: () => { if (!confirm('確定刪除呢筆帳目？')) return false; store.remove('expenses', id); return true; } } : null,
    onSubmit: (v) => {
      const data = { title: v.title.trim(), amount: num(v.amount), category: v.category, paidBy: v.paidBy, date: v.date, splitBy: v.splitBy, note: v.note };
      if (e) store.update('expenses', id, data);
      else { store.add('expenses', data); toast('💸 已記錄帳目'); }
    },
  });
}

function addCheck() {
  const groups = [...new Set(S.checklist.map((c) => c.group))];
  openForm({
    title: '🧳 新增準備項目',
    fields: [
      { name: 'text', label: '項目', required: true },
      { name: 'group', label: '分類', value: groups[0] || '其他', help: `現有：${groups.join('、')}` },
    ],
    onSubmit: (v) => store.add('checklist', { text: v.text, group: v.group.trim() || '其他', doneBy: [] }),
  });
}

// ---------------- ⚙️ 設定精靈（Google Maps & Firebase） ----------------
function parseFirebaseSnippet(raw) {
  const text = (raw || '').trim();
  if (!text) return {};
  try { const j = JSON.parse(text); if (j && typeof j === 'object') return j; } catch { }
  const out = {};
  for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) {
    const m = text.match(new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`));
    if (m) out[k] = m[1];
  }
  return out;
}

function openSettingsModal() {
  const fbText = CONFIG.FIREBASE?.projectId ? JSON.stringify(CONFIG.FIREBASE, null, 2) : '';
  const buildCfg = (v) => ({
    ...CONFIG,
    GOOGLE_MAPS_API_KEY: '',
    TRIP_ID: v.tripId.trim() || CONFIG.TRIP_ID,
    FIREBASE: v.firebase.trim() ? parseFirebaseSnippet(v.firebase) : { apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' },
  });
  openForm({
    title: '⚙️ 地圖與多人同步設定',
    intro: '頂部地圖已全面使用 100% 免費地圖（無需 Google Maps API Key），查交通路線直接一鍵打開手機 Google Maps App！',
    fields: [
      { name: 'mapStyle', label: '🗺️ 頂部免費地圖樣式', type: 'select', value: Maps.getTileStyle().id, options: Maps.TILE_STYLES.map((s) => ({ value: s.id, label: s.label })), half: true, help: '如某個圖層較慢，隨時可切換' },
      { name: 'tripId', label: '🔑 行程 ID（私人密碼）', value: tripId, half: true, help: '同一個 ID = 同一份行程' },
      { name: 'firebase', label: '☁️ Firebase 設定（貼上 firebaseConfig）', type: 'textarea', rows: 6, value: fbText, placeholder: '{\n  apiKey: "AIza...",\n  authDomain: "xxx.firebaseapp.com",\n  projectId: "xxx",\n  ...\n}', help: '已設定好並可同步時無需改動' },
    ],
    submitText: '💾 套用並儲存',
    extraBtn: {
      text: '⬇️ 下載 config.js',
      onClick: (v) => {
        const cfg = buildCfg(v);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([buildConfigFileText(cfg)], { type: 'text/javascript' }));
        a.download = 'config.js';
        a.click();
        toast('⬇️ 已下載 config.js，覆蓋 js/config.js 再推上 GitHub 即可！', 4500);
      },
    },
    danger: hasOverride() ? {
      text: '🔄 重設本機覆蓋',
      onClick: () => { clearConfigOverride(); location.reload(); return true; },
    } : null,
    onSubmit: (v) => {
      Maps.setTileStyle(v.mapStyle, updateMapStyleBtn);
      const cfg = buildCfg(v);
      const fbChanged = JSON.stringify(cfg.FIREBASE) !== JSON.stringify(CONFIG.FIREBASE) || cfg.TRIP_ID !== tripId;
      if (fbChanged) {
        saveConfigOverride({ GOOGLE_MAPS_API_KEY: '', TRIP_ID: cfg.TRIP_ID, FIREBASE: cfg.FIREBASE });
        location.reload();
        return false;
      }
      toast('✅ 已更新地圖樣式');
    },
  });
}

// =====================================================================
//  事件
// =====================================================================
function switchTab(tab) {
  S.tab = tab;
  if (tab !== 'favs' && S.dropPinMode) toggleDropPin(false);
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + tab));
  S.fitNext = true;
  if (tab === 'ideas' || tab === 'plan' || tab === 'favs') S.mapAll = false;
  $('#mapAllBtn').classList.toggle('on', S.mapAll);
  renderAll();
}

function selectDay(id) {
  S.dayId = id; S.fitNext = true; S.mapAll = false; S.insertAfterId = null;
  $('#mapAllBtn').classList.remove('on');
  history.replaceState(null, '', '#' + id);
  renderAll();
}

function bindEvents() {
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) switchTab(b.dataset.tab); });
  $('#meBtn').addEventListener('click', askName);
  $('#mapFavBtn').addEventListener('click', () => {
    S.showFavsOnMap = !S.showFavsOnMap;
    $('#mapFavBtn').classList.toggle('on', S.showFavsOnMap);
    toast(S.showFavsOnMap ? '⭐ 已於地圖顯示喜愛標記' : '已暫時隱藏地圖喜愛標記');
    renderMapLayer();
  });
  $('#mapAllBtn').addEventListener('click', () => { S.mapAll = !S.mapAll; S.fitNext = true; $('#mapAllBtn').classList.toggle('on', S.mapAll); renderMapLayer(); });
  $('#mapFitBtn').addEventListener('click', () => Maps.fitTo(S._points || []));
  $('#mapSizeBtn').addEventListener('click', () => {
    const w = $('#mapWrap'); const cur = w.classList.contains('size-s') ? 's' : w.classList.contains('size-l') ? 'l' : 'm';
    setMapSize({ s: 'm', m: 'l', l: 's' }[cur]);
  });
  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (!Array.isArray(payload.days) || !Array.isArray(payload.stops)) throw new Error('備份格式唔正確');
      if (!confirm('匯入備份會覆蓋目前所有行程同清單，確定繼續？')) return;
      await store.importAll(payload);
      toast('✅ 已成功匯入還原！');
    } catch (err) { toast('匯入失敗：' + err.message, 5000); }
  });
  window.addEventListener('online', updateSync);
  window.addEventListener('offline', updateSync);
  window.addEventListener('store-error', (e) => toast('⚠️ 儲存失敗：' + (e.detail?.code || e.detail?.message || e.detail), 6000));

  const clicks = {
    'select-day': (el) => selectDay(el.dataset.day),
    'edit-day': () => editDay(),
    'edit-stop': (el) => editStop(el.dataset.id),
    'del-stop': (el) => delStop(el.dataset.id),
    'stop-up': (el) => moveStop(el.dataset.id, -1),
    'stop-down': (el) => moveStop(el.dataset.id, +1),
    'to-pool': (el) => { store.update('stops', el.dataset.id, { dayId: 'pool', order: Date.now() }); toast('💡 已移去想去清單'); },
    'insert-after': (el) => {
      S.insertAfterId = el.dataset.id;
      renderInsertPill(S._rows || []);
      $('#planAddCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => $('#addStopBox .a-input')?.focus(), 350);
    },
    'clear-insert': () => { S.insertAfterId = null; renderInsertPill(S._rows || []); },
    'quick-add': (el) => {
      const p = HOKKAIDO_PLACES[+el.dataset.idx];
      if (p) addStopToDay({ ...p, stayMin: 60 });
    },
    'add-comment': (el) => addComment(el.dataset.id),
    'del-comment': (el) => delComment(el.dataset.id, +el.dataset.idx),
    'focus-stop': (el) => {
      const s = S.stops.find((x) => x.id === el.dataset.id);
      if (s && hasLL(s)) { Maps.focus(s.lat, s.lng); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    },
    'seg-time': (el) => editSegTime(el.dataset.id),
    'add-item': (el) => editItem(null, el.dataset.stop || '', el.dataset.who !== undefined ? { preWho: el.dataset.who } : {}),
    'edit-item': (el) => editItem(el.dataset.id),
    'del-item': (el) => { if (confirm('刪除呢件？')) store.remove('items', el.dataset.id); },
    'preview-img': (el) => {
      const it = S.items.find((x) => x.id === el.dataset.id);
      if (it?.img) openLightbox(it.img, `${it.text}${num(it.price) ? ' · ' + yen(num(it.price)) : ''}${it.note ? ' · ' + it.note : ''}`);
    },
    'shop-member': (el) => { S.shopMember = el.dataset.v; renderShop(); },
    'shop-groupby': (el) => { S.shopGroupBy = el.dataset.v; renderShop(); },
    'add-shop-member': () => addShopMember(),
    'toggle-drop-pin': () => toggleDropPin(),
    'fav-filter': (el) => { S.favFilter = el.dataset.v; S.fitNext = true; renderFavs(); renderMapLayer(); },
    'fav-who': (el) => { S.favWho = el.dataset.v; S.fitNext = true; renderFavs(); renderMapLayer(); },
    'focus-fav': (el) => {
      const p = S.pins.find((x) => x.id === el.dataset.id);
      if (p && hasLL(p)) { Maps.focus(p.lat, p.lng, 15); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    },
    'edit-fav': (el) => editFavPin(el.dataset.id),
    'del-fav': (el) => { const p = S.pins.find((x) => x.id === el.dataset.id); if (p && confirm(`確定刪除標記「${p.name}」？`)) { store.remove('pins', p.id); toast('🗑️ 已刪除標記'); } },
    'like-fav': (el) => {
      if (!requireName()) return;
      const p = S.pins.find((x) => x.id === el.dataset.id); if (!p) return;
      store.arrayToggle('pins', p.id, 'likes', me.name, !(p.likes || []).includes(me.name));
    },
    'like': (el) => {
      if (!requireName()) return;
      const s = S.stops.find((x) => x.id === el.dataset.id); if (!s) return;
      store.arrayToggle('stops', s.id, 'likes', me.name, !(s.likes || []).includes(me.name));
    },
    'add-booking': () => editBooking(null),
    'edit-booking': (el) => editBooking(el.dataset.id),
    'del-booking': (el) => { if (confirm('確定刪除？')) store.remove('bookings', el.dataset.id); },
    'add-expense': () => editExpense(null),
    'edit-expense': (el) => editExpense(el.dataset.id),
    'del-expense': (el) => { if (confirm('確定刪除呢筆帳目？')) store.remove('expenses', el.dataset.id); },
    'edit-members': () => editMembers(),
    'add-check': () => addCheck(),
    'del-check': (el) => { if (confirm('刪除呢項？')) store.remove('checklist', el.dataset.id); },
    'copy': (el) => copyText(el.dataset.text),
    'copy-day': () => copyDayText(),
    'copy-link': () => copyText($('#shareUrl').value),
    'ask-name': () => askName(),
    'open-settings': () => openSettingsModal(),
    'cycle-map-style': () => {
      const next = Maps.cycleTileStyle(updateMapStyleBtn);
      toast(`地圖已切換：${next.label}`);
    },
    'shop-filter': (el) => { S.shopFilter = el.dataset.v; renderShop(); },
    'idea-filter': (el) => { S.ideaFilter = el.dataset.v; renderIdeas(); },
    'cv': (el) => { $('#cvJpy').value = el.dataset.v; $('#cvJpy').dispatchEvent(new Event('input')); },
    'backup': () => {
      const data = { tripId, exportedAt: new Date().toISOString() };
      ['days', 'stops', 'items', 'bookings', 'expenses', 'checklist', 'pins', 'meta'].forEach((c) => (data[c] = S[c]));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = `hokkaido-trip-backup-${tokyoNow().date}.json`; a.click();
    },
    'restore': () => $('#importFile').click(),
    'clear-cache': () => { localStorage.removeItem('hk-route-cache-v2'); localStorage.removeItem('hk-route-cache-v1'); toast('已清除路線快取，重新載入後會重新計算'); },
  };
  const changes = {
    'seg-mode': (el) => store.update('stops', el.dataset.id, { mode: el.value, manualMin: '' }),
    'move-idea': (el) => { if (el.value) moveToDay(el.dataset.id, el.value); },
    'copy-fav-day': (el) => { if (el.value) { copyFavToDay(el.dataset.id, el.value); el.value = ''; } },
    'toggle-item': (el) => store.update('items', el.dataset.id, { done: el.checked, doneBy: el.checked ? (me.name || '') : '' }),
    'toggle-check': (el) => {
      if (!me.name) { el.checked = !el.checked; askName(); return; }
      store.arrayToggle('checklist', el.dataset.id, 'doneBy', me.name, el.checked);
    },
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'SELECT' || el.type === 'checkbox') return;
    const fn = clicks[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const fn = changes[el.dataset.action];
    if (fn) fn(el);
  });
}

// =====================================================================
//  天氣 (Open-Meteo，免費免 Key) / 匯率
// =====================================================================
const WMO = (c) => c === 0 ? '☀️' : c <= 2 ? '🌤️' : c === 3 ? '☁️' : c <= 48 ? '🌫️' : c <= 57 ? '🌦️' : c <= 67 ? '🌧️' : c <= 77 ? '🌨️' : c <= 82 ? '🌧️' : c <= 86 ? '🌨️' : '⛈️';
async function loadWeather() {
  const keys = [...new Set(S.days.map((d) => d.wx).filter((k) => WX_LOCS[k]))];
  for (const k of keys) {
    if (S.wx[k]) continue;
    S.wx[k] = {};
    const ck = 'hk-wx-' + k;
    try {
      const c = JSON.parse(sessionStorage.getItem(ck) || 'null');
      if (c && Date.now() - c.t < 3 * 3600e3) { S.wx[k] = c.d; schedule(); continue; }
    } catch { }
    const L = WX_LOCS[k];
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${L.lat}&longitude=${L.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,precipitation_probability_max,sunrise,sunset&timezone=Asia%2FTokyo&forecast_days=16`;
      const j = await (await fetch(url)).json();
      const d = {};
      (j.daily?.time || []).forEach((date, i) => {
        d[date] = {
          icon: WMO(j.daily.weather_code[i]), max: Math.round(j.daily.temperature_2m_max[i]), min: Math.round(j.daily.temperature_2m_min[i]),
          snow: j.daily.snowfall_sum[i] ? Math.round(j.daily.snowfall_sum[i]) : 0, pop: j.daily.precipitation_probability_max?.[i] ?? null,
          sunrise: (j.daily.sunrise[i] || '').slice(11, 16), sunset: (j.daily.sunset[i] || '').slice(11, 16),
        };
      });
      S.wx[k] = d;
      sessionStorage.setItem(ck, JSON.stringify({ t: Date.now(), d }));
      schedule();
    } catch (e) { console.warn('天氣載入失敗', e); }
  }
}

async function loadRate() {
  S.rate = 0.05; S.rateLive = false;
  try {
    const c = JSON.parse(localStorage.getItem('hk-rate') || 'null');
    if (c && Date.now() - c.t < 12 * 3600e3) { S.rate = c.r; S.rateLive = true; updateInfo(); return; }
    const j = await (await fetch('https://open.er-api.com/v6/latest/JPY')).json();
    if (j?.rates?.HKD) { S.rate = j.rates.HKD; S.rateLive = true; localStorage.setItem('hk-rate', JSON.stringify({ t: Date.now(), r: S.rate })); }
  } catch (e) { console.warn('匯率載入失敗', e); }
  updateInfo(); schedule();
}

main().catch((e) => { console.error(e); toast('啟動失敗：' + e.message, 8000); });

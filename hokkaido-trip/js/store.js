// =====================================================================
//  資料層：Firebase Firestore（多人即時同步）或 localStorage（本機模式）
//  每個地點 / 物品 / 帳目都係獨立文件 → 幾個人同時編輯都唔會互相覆蓋
// =====================================================================
import { CONFIG } from './config.js';

export const COLLECTIONS = ['days', 'stops', 'items', 'bookings', 'expenses', 'checklist', 'pins', 'presence', 'meta'];
const FB_VER = '10.12.2';

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));

export async function createStore(tripId) {
  const fb = CONFIG.FIREBASE || {};
  if (fb.apiKey && fb.projectId) {
    try {
      return await createFirebaseStore(tripId, fb);
    } catch (e) {
      console.error('Firebase 初始化失敗，改用本機模式', e);
      const s = createLocalStore(tripId);
      s.error = e.message || String(e);
      return s;
    }
  }
  return createLocalStore(tripId);
}

// ---------------------------------------------------------------------
async function createFirebaseStore(tripId, fbConfig) {
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}`;
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  const fs = await import(`${base}/firebase-firestore.js`);
  const app = initializeApp(fbConfig);

  let db;
  try {
    // 離線快取：喺山區冇網都睇到行程，有網後自動同步
    db = fs.initializeFirestore(app, {
      localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
    });
  } catch (e) {
    console.warn('離線快取不可用', e);
    db = fs.getFirestore(app);
  }

  const col = (c) => fs.collection(db, 'trips', tripId, c);
  const ref = (c, id) => fs.doc(db, 'trips', tripId, c, id);
  const onErr = (e) => window.dispatchEvent(new CustomEvent('store-error', { detail: e }));

  async function commitChunks(ops) {
    for (let i = 0; i < ops.length; i += 400) {
      const b = fs.writeBatch(db);
      ops.slice(i, i + 400).forEach((fn) => fn(b));
      await b.commit();
    }
  }

  return {
    mode: 'cloud',
    subscribe(c, cb, errCb) {
      return fs.onSnapshot(col(c), { includeMetadataChanges: false },
        (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (e) => { console.error(c, e); errCb?.(e); });
    },
    add(c, data) {
      const id = uid();
      fs.setDoc(ref(c, id), { ...data, createdAt: Date.now(), updatedAt: Date.now() }).catch(onErr);
      return id;
    },
    set(c, id, data) {
      fs.setDoc(ref(c, id), data, { merge: true }).catch(onErr);
    },
    update(c, id, patch) {
      fs.updateDoc(ref(c, id), { ...patch, updatedAt: Date.now() }).catch(onErr);
    },
    remove(c, id) {
      fs.deleteDoc(ref(c, id)).catch(onErr);
    },
    batchUpdate(c, list) {
      commitChunks(list.map(({ id, patch }) => (b) => b.update(ref(c, id), patch))).catch(onErr);
    },
    arrayToggle(c, id, field, value, on) {
      fs.updateDoc(ref(c, id), { [field]: on ? fs.arrayUnion(value) : fs.arrayRemove(value) }).catch(onErr);
    },
    async importAll(payload) {
      const ops = [];
      for (const c of ['days', 'stops', 'items', 'bookings', 'expenses', 'checklist', 'pins', 'meta']) {
        if (!Array.isArray(payload[c])) continue;
        const existing = await fs.getDocs(col(c));
        existing.forEach((d) => ops.push((b) => b.delete(d.ref)));
        payload[c].forEach((doc) => {
          const { id, ...rest } = doc;
          ops.push((b) => b.set(ref(c, id || uid()), { ...rest, updatedAt: Date.now() }));
        });
      }
      await commitChunks(ops);
    },
    async ensureSeed(buildSeed) {
      const tripRef = fs.doc(db, 'trips', tripId);
      let claimed = false;
      try {
        claimed = await fs.runTransaction(db, async (tx) => {
          const snap = await tx.get(tripRef);
          if (snap.exists()) return false;
          tx.set(tripRef, { seeded: true, createdAt: Date.now(), name: CONFIG.TRIP_NAME });
          return true;
        });
      } catch (e) {
        console.warn('未能檢查初始資料（可能離線或權限規則未包含 /trips/{tripId}）', e);
        return;
      }
      if (!claimed) return;
      const seed = buildSeed();
      const ops = [];
      for (const c of Object.keys(seed)) {
        for (const d of seed[c]) {
          const { id, ...rest } = d;
          ops.push((b) => b.set(ref(c, id || uid()), { ...rest, createdAt: Date.now(), updatedAt: Date.now() }));
        }
      }
      await commitChunks(ops);
    },
  };
}

// ---------------------------------------------------------------------
function createLocalStore(tripId) {
  const KEY = `hokkaido-trip:${tripId}`;
  const listeners = {};
  let data = load();

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(data));
    emitAll();
  }
  function list(c) { return Object.entries(data?.[c] || {}).map(([id, d]) => ({ id, ...d })); }
  function emit(c) { (listeners[c] || []).forEach((cb) => cb(list(c))); }
  function emitAll() { COLLECTIONS.forEach(emit); }
  function ensure(c) { data ||= {}; data[c] ||= {}; }

  // 同一部機開多個分頁都會同步
  window.addEventListener('storage', (e) => { if (e.key === KEY) { data = load(); emitAll(); } });

  return {
    mode: 'local',
    subscribe(c, cb) {
      (listeners[c] ||= []).push(cb);
      setTimeout(() => cb(list(c)), 0);
      return () => { listeners[c] = listeners[c].filter((x) => x !== cb); };
    },
    add(c, d) { ensure(c); const id = uid(); data[c][id] = { ...d, createdAt: Date.now(), updatedAt: Date.now() }; save(); return id; },
    set(c, id, d) { ensure(c); data[c][id] = { ...(data[c][id] || {}), ...d }; save(); },
    update(c, id, patch) { ensure(c); if (!data[c][id]) return; data[c][id] = { ...data[c][id], ...patch, updatedAt: Date.now() }; save(); },
    remove(c, id) { ensure(c); delete data[c][id]; save(); },
    batchUpdate(c, arr) { ensure(c); arr.forEach(({ id, patch }) => { if (data[c][id]) Object.assign(data[c][id], patch); }); save(); },
    arrayToggle(c, id, field, value, on) {
      ensure(c); const d = data[c][id]; if (!d) return;
      const arr = Array.isArray(d[field]) ? [...d[field]] : [];
      const keyOf = (v) => (typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v));
      const vk = keyOf(value);
      const filtered = arr.filter((x) => keyOf(x) !== vk);
      if (on) filtered.push(value);
      d[field] = filtered;
      save();
    },
    async importAll(payload) {
      data ||= { __seeded: true };
      for (const c of ['days', 'stops', 'items', 'bookings', 'expenses', 'checklist', 'pins', 'meta']) {
        if (!Array.isArray(payload[c])) continue;
        data[c] = {};
        payload[c].forEach((doc) => {
          const { id, ...rest } = doc;
          data[c][id || uid()] = { ...rest, updatedAt: Date.now() };
        });
      }
      data.__seeded = true;
      save();
    },
    async ensureSeed(buildSeed) {
      if (data && data.__seeded) {
        // 補齊新版本增加嘅預設集合（例如 expenses）
        if (!data.expenses) {
          const seed = buildSeed();
          data.expenses = {};
          for (const d of (seed.expenses || [])) { const { id, ...rest } = d; data.expenses[id || uid()] = { ...rest, createdAt: Date.now() }; }
          save();
        }
        return;
      }
      const seed = buildSeed();
      data = { __seeded: true };
      for (const c of Object.keys(seed)) {
        data[c] = {};
        for (const d of seed[c]) { const { id, ...rest } = d; data[c][id || uid()] = { ...rest, createdAt: Date.now() }; }
      }
      save();
    },
  };
}

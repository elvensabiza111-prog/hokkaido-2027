// =====================================================================
//  ❄️ 北海道之旅 — 設定檔（由網站設定精靈產生）
//  將此檔案覆蓋 js/config.js 並重新部署，所有朋友打開就會自動連線！
// =====================================================================
export const DEFAULT_CONFIG = {
  "GOOGLE_MAPS_API_KEY": "",
  "GOOGLE_MAP_ID": "DEMO_MAP_ID",
  "FIREBASE": {
    "apiKey": "AIzaSyBUT_niITjO9QwtU47aEwEqqTDg7FZvWK0",
    "authDomain": "sapporo-62fbd.firebaseapp.com",
    "projectId": "sapporo-62fbd",
    "storageBucket": "sapporo-62fbd.firebasestorage.app",
    "messagingSenderId": "287542595224",
    "appId": "1:287542595224:web:ac63bf7f3b9896e5234aed"
  },
  "TRIP_ID": "hokkaido-2027-snow-7k3q",
  "TRIP_NAME": "北海道 8日遊",
  "TRIP_START": "2027-01-08",
  "TRIP_DAYS": 8,
  "TRAVELERS": 3,
  "MEMBERS": [
    "成員A",
    "成員B",
    "成員C"
  ]
};

const OVERRIDE_KEY = "hk-config-override-v1";
function loadOverride() {
  try { return JSON.parse(localStorage.getItem(OVERRIDE_KEY) || "null") || {}; } catch { return {}; }
}
const ov = loadOverride();
export const CONFIG = {
  ...DEFAULT_CONFIG, ...ov,
  FIREBASE: { ...DEFAULT_CONFIG.FIREBASE, ...(ov.FIREBASE || {}) },
  MEMBERS: Array.isArray(ov.MEMBERS) && ov.MEMBERS.length ? ov.MEMBERS : DEFAULT_CONFIG.MEMBERS,
};
export const hasOverride = () => Object.keys(loadOverride()).length > 0;
export function saveConfigOverride(patch) {
  const cur = loadOverride();
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify({ ...cur, ...patch, FIREBASE: { ...(cur.FIREBASE || {}), ...(patch.FIREBASE || {}) } }));
}
export function clearConfigOverride() { localStorage.removeItem(OVERRIDE_KEY); }
export function buildConfigFileText(cfg) {
  const clean = {
    GOOGLE_MAPS_API_KEY: cfg.GOOGLE_MAPS_API_KEY || "",
    GOOGLE_MAP_ID: cfg.GOOGLE_MAP_ID || "DEMO_MAP_ID",
    FIREBASE: {
      apiKey: cfg.FIREBASE?.apiKey || "",
      authDomain: cfg.FIREBASE?.authDomain || "",
      projectId: cfg.FIREBASE?.projectId || "",
      storageBucket: cfg.FIREBASE?.storageBucket || "",
      messagingSenderId: cfg.FIREBASE?.messagingSenderId || "",
      appId: cfg.FIREBASE?.appId || "",
    },
    TRIP_ID: cfg.TRIP_ID || DEFAULT_CONFIG.TRIP_ID,
    TRIP_NAME: cfg.TRIP_NAME || DEFAULT_CONFIG.TRIP_NAME,
    TRIP_START: cfg.TRIP_START || DEFAULT_CONFIG.TRIP_START,
    TRIP_DAYS: Number(cfg.TRIP_DAYS) || DEFAULT_CONFIG.TRIP_DAYS,
    TRAVELERS: Number(cfg.TRAVELERS) || DEFAULT_CONFIG.TRAVELERS,
    MEMBERS: Array.isArray(cfg.MEMBERS) && cfg.MEMBERS.length ? cfg.MEMBERS : DEFAULT_CONFIG.MEMBERS,
  };
  return [
    "// =====================================================================",
    "//  ❄️ 北海道之旅 — 設定檔（由網站設定精靈產生）",
    "//  將此檔案覆蓋 js/config.js 並重新部署，所有朋友打開就會自動連線！",
    "// =====================================================================",
    "export const DEFAULT_CONFIG = " + JSON.stringify(clean, null, 2) + ";",
    "",
    'const OVERRIDE_KEY = "hk-config-override-v1";',
    "function loadOverride() {",
    '  try { return JSON.parse(localStorage.getItem(OVERRIDE_KEY) || "null") || {}; } catch { return {}; }',
    "}",
    "const ov = loadOverride();",
    "export const CONFIG = {",
    "  ...DEFAULT_CONFIG, ...ov,",
    "  FIREBASE: { ...DEFAULT_CONFIG.FIREBASE, ...(ov.FIREBASE || {}) },",
    "  MEMBERS: Array.isArray(ov.MEMBERS) && ov.MEMBERS.length ? ov.MEMBERS : DEFAULT_CONFIG.MEMBERS,",
    "};",
    "export const hasOverride = () => Object.keys(loadOverride()).length > 0;",
    "export function saveConfigOverride(patch) {",
    "  const cur = loadOverride();",
    "  localStorage.setItem(OVERRIDE_KEY, JSON.stringify({ ...cur, ...patch, FIREBASE: { ...(cur.FIREBASE || {}), ...(patch.FIREBASE || {}) } }));",
    "}",
    "export function clearConfigOverride() { localStorage.removeItem(OVERRIDE_KEY); }",
    "export " + buildConfigFileText.toString(),
    "",
  ].join("\n");
}

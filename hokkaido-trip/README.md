# ❄️ 北海道 8日遊行程規劃網站（2027/01/08 – 01/15）

專為你哋 **3 位朋友** 嘅冬季北海道 8 日之旅打造，支援 **頂置雙引擎地圖（Google Maps + 免 Key 免費互動地圖）**、**每日路線與交通時間計算**、**多人 Online 即時共同編輯**、**想去投票**、**購物清單**、**預訂管理** 及 **AA 分帳計算機**！

---

## 🚀 1. 立即在本機預覽（免安裝任何軟件）

雙擊資料夾入面嘅 **`start.bat`**（會自動開 `http://localhost:8080`）。
> ⚠️ 唔好直接雙擊 `index.html`，因為瀏覽器會封鎖 `file://` 載入 ES 模組。

就算未填任何 API Key，網站都會**即刻運作**：
- 頂置地圖自動使用免費互動地圖（OpenStreetMap + OSRM 實際道路路線）
- 內置 50 個北海道熱門景點/餐廳/商場繁中搜尋 + OSM 地圖搜尋
- 所有已確認嘅國泰航班（CX586 / CX583）、3 間住宿及 2 程已付款巴士（預約號碼 `45364722` / `45441203`）已經預先填入！

---

## ☁️ 2. 開啟「朋友 Online 一起即時編輯」（Firebase 免費方案，約 3 分鐘）

要俾幾位朋友用手機 / 電腦同步修改、留言、投票、記帳，只需要設定免費嘅 **Firebase Firestore**：

1. 去 [Firebase Console](https://console.firebase.google.com/)，按 **「新增專案」**（例如改名 `hokkaido-2027`）。
2. 左側選單按 **「建置 (Build)」→「Firestore Database」→「建立資料庫」**：
   - 地區揀 `asia-northeast1`（東京，日本同香港連線都超快）。
   - 先揀 **「測試模式」** 建立。
3. 建立後按上方 **「規則 (Rules)」** 分頁，貼入以下規則並按 **「發佈」**：
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /trips/{tripId} {
         allow read, write: if true;
         match /{document=**} {
           allow read, write: if true;
         }
       }
     }
   }
   ```
   > 💡 建議同時改一個只有你哋知嘅 `TRIP_ID`（喺網站 `⚙️ 設定` 入面改，例如 `hokkaido-2027-mysecret99`），知道條連結先入到你哋份行程。
4. 按左上角 ⚙️ **「專案設定」→ 捲落「你的應用程式」→ 點擊 Web 圖示 `</>`** 註冊應用程式。
5. 複製畫面顯示嘅 `firebaseConfig = { ... }`。
6. 打開你嘅網站，按右上角 **⚙️ 設定**：
   - 貼入剛才複製嘅 `firebaseConfig`
   - （選填）順便填入下面嘅 Google Maps API Key
   - 按 **「⬇️ 下載 config.js」**，用下載返嚟嘅檔案覆蓋 `js/config.js`！

--


## 🗺️ 3. 升級成完整版 Google Maps（選填，約 3 分鐘）

Google Cloud 每月提供免費額度，3 個朋友一齊計劃一次 8 日旅行完全唔會超額（但 Google Cloud 需要綁定信用卡作驗證）：

1. 去 [Google Cloud Console](https://console.cloud.google.com/) 建立新專案並啟用帳單。
2. 在 **「API 和服務 → 程式庫」** 啟用以下 3 個 API：
   - **Maps JavaScript API**
   - **Places API (New)**
   - **Routes API**
3. 在 **「憑證 → 建立憑證 → API 金鑰」** 取得 Key。
4. **安全必做**：編輯該 API Key → 「應用程式限制」揀 **「網站 (HTTP 參照網址)」**，加入你嘅網址（例如 `https://xxx.netlify.app/*`、`http://localhost:8080/*`）；「API 限制」只勾選上面 3 個 API。
5. 將 Key 填入網站 **⚙️ 設定**（或直接貼入 `js/config.js` 嘅 `GOOGLE_MAPS_API_KEY`）。

> ℹ️ **關於日本電車/巴士班次**：Google 官方因為日本鐵路授權條款，唔會向任何第三方網站嘅 API 開放日本公共交通路線。本網站會先按車程 + 等車時間幫你估算，並喺每一段路線提供 **「路線↗」** 及地圖頂部 **「🧭 導航」** 按鈕，一撳即直接打開 Google Maps App 睇最準確嘅 JR / 地鐵 / 巴士實時班次！

---

## 🌐 4. 免費部署上網，Send 條 Link 俾朋友！（約 1 分鐘）

呢個網站係純靜態網頁（無需任何伺服器），以下任何一個平台都**永久免費**：

### 最簡單方法：Netlify Drop（唔使識 Git！）
1. 確保已經放好設定好 Firebase 嘅 `js/config.js`。
2. 打開 [https://app.netlify.com/drop](https://app.netlify.com/drop)。
3. 直接將成個 **`hokkaido-trip`** 資料夾拖入網頁！
4. 10 秒後就會得到一條 `https://xxxxx.netlify.app` 網址 — 直接 WhatsApp Send 俾朋友即刻一齊編輯！🎉

### 其他免費選擇
- **Cloudflare Pages**：登入 Cloudflare → Workers & Pages → Upload assets → 上傳 `hokkaido-trip` 資料夾。
- **GitHub Pages**：Push 上 GitHub repo → Settings → Pages → 選擇 `main` branch。
- **Vercel**：登入 Vercel → Import repo 或用 `vercel` 指令部署。

---

## ✨ 功能一覽

- **🗺️ 頂置互動地圖**：隨頁面固定於頂部，支援大/中/小 3 種高度切換、顯示全部 8 日總覽、按交通方式顯示不同顏色路線（步行綠、電車藍、的士橙、已訂巴士紫）、直接點擊地圖任何地點加入行程。
- **📅 8 日時間軸 + 路線總結**：可自由增加、於任意站點後方插入、上下移動、拖曳排序或刪除地點；自動按次序計算到達/離開時間、距離、交通耗時、日落提醒（北海道一月約 16:20 日落）、趕唔切已訂巴士嘅遲到警告，並可一鍵複製 WhatsApp 文字版行程或開 Google Maps 整日路線。
- **💬 朋友想法留言 & 💡 想去清單投票**：每個地點都可以留言討論；未定邊日去嘅地方先丟入「想去清單」，大家 👍 投票再一鍵排入某一日。
- **🛍️ 購物清單**：可綁定喺特定地點 / 商場底下，記低想買乜、數量、誰想要、預算（¥ / HK$）。
- **🎫 預訂資料夾**：已預載國泰航班、3 間住宿、2 程已付巴士（一撳複製預約號碼 `45364722` / `45441203`）。
- **💸 AA 費用分帳**：已預載 2 程巴士費用（¥11,100 + ¥7,200），隨時記低大家代俾嘅餐費/車費，自動計算最少轉帳結算方案（JPY + HKD）。
- **🧳 出發前行李準備清單**：已預載北海道冬季裝備（冰爪、暖包、Visit Japan Web 等），每位朋友各自剔選，一目了然邊個仲未執好。
- **ℹ️ 遊客實用工具**：即時日元 ⇄ 港幣換算、日本當地時間、北海道16日天氣與降雪預報、緊急電話、JSON 備份與還原、支援離線瀏覽。

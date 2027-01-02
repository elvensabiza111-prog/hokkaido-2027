// =====================================================================
//  初始資料：已確認嘅機票 / 酒店 / 巴士 / 費用，以及北海道熱門地點資料庫
// =====================================================================
import { uid } from './store.js';

const P = {
  airportDom: { name: '新千歲機場（國內線航廈）', address: '北海道千歲市美美', lat: 42.7869, lng: 141.6806 },
  airportIntl: { name: '新千歲機場（國際線航廈）', address: '北海道千歲市美美', lat: 42.7905, lng: 141.6790 },
  airbnb: { name: '札幌中央區公寓民宿 (Airbnb)', address: '札幌市中央區（鄰近豐平川 / 二條市場 / 豐水薄野站）', lat: 43.0548, lng: 141.3603 },
  susukinoBus: { name: '薄野 巴士站（すすきの）', address: '札幌市中央區南4条西4丁目附近', lat: 43.0554, lng: 141.3533 },
  toyaBus: { name: '洞爺湖溫泉 巴士總站', address: '北海道虻田郡洞爺湖町洞爺湖溫泉', lat: 42.5652, lng: 140.8197 },
  nonokaze: { name: '洞爺湖景乃之風度假酒店 (The Lake View Toya Nonokaze)', address: '29-1 Toyakoonsen, Toyako-cho', lat: 42.5680, lng: 140.8135 },
  takimotokan: { name: '登別溫泉 第一瀧本館', address: '北海道登別市登別溫泉町55', lat: 42.4960, lng: 141.1482 },
  takimotokanBus: { name: '第一瀧本館前 巴士站', address: '北海道登別市登別溫泉町', lat: 42.4958, lng: 141.1486 },
};

// 內置北海道熱門地點庫（就算未設 Google API Key 都可以即時用繁體中文搜尋到精準座標！）
export const HOKKAIDO_PLACES = [
  { name: '二條市場', kw: '二条市場 nijo market 海鮮丼 早餐', address: '北海道札幌市中央區南3条東1〜2丁目', lat: 43.0577, lng: 141.3568, category: 'food' },
  { name: '狸小路商店街', kw: 'tanukikoji 唐吉訶德 藥妝 購物 手信', address: '北海道札幌市中央區南2〜3条西1〜7丁目', lat: 43.0573, lng: 141.3515, category: 'shop' },
  { name: '札幌電視塔', kw: 'sapporo tv tower テレビ塔 大通公園', address: '北海道札幌市中央區大通西1丁目', lat: 43.0611, lng: 141.3564, category: 'sight' },
  { name: '大通公園', kw: 'odori park 燈飾 雪祭', address: '北海道札幌市中央區大通西1〜12丁目', lat: 43.0601, lng: 141.3504, category: 'sight' },
  { name: 'JR 札幌站 / 札幌ステラプレイス', kw: 'sapporo station 札幌駅 大丸 百貨', address: '北海道札幌市北區北6条西4丁目', lat: 43.0686, lng: 141.3508, category: 'transport' },
  { name: '薄野十字路口（Nikka 霓虹招牌）', kw: 'susukino すすきの 紅燈區 宵夜', address: '北海道札幌市中央區南4条西3丁目', lat: 43.0555, lng: 141.3534, category: 'sight' },
  { name: '白色戀人公園', kw: 'shiroi koibito park 白い恋人パーク 曲奇', address: '北海道札幌市西區宮之澤2条2丁目11-36', lat: 43.0888, lng: 141.2718, category: 'sight' },
  { name: '藻岩山纜車', kw: 'mt moiwa ropeway もいわ山 夜景', address: '北海道札幌市中央區伏見5丁目3-7', lat: 43.0425, lng: 141.3215, category: 'sight' },
  { name: '北海道神宮', kw: 'hokkaido jingu 神社 圓山公園', address: '北海道札幌市中央區宮之丘474', lat: 43.0542, lng: 141.3076, category: 'sight' },
  { name: '札幌啤酒博物館 / 啤酒園', kw: 'sapporo beer museum サッポロビール園 成吉思汗', address: '北海道札幌市東區北7条東9丁目1-1', lat: 43.0714, lng: 141.3688, category: 'sight' },
  { name: '北海道大學（銀杏並木 / 校園雪景）', kw: 'hokkaido university 北大', address: '北海道札幌市北區北8条西5丁目', lat: 43.0748, lng: 141.3418, category: 'sight' },
  { name: '札幌市鐘樓（時計台）', kw: 'clock tower 時計台', address: '北海道札幌市中央區北1条西2丁目', lat: 43.0626, lng: 141.3536, category: 'sight' },
  { name: '札幌場外市場', kw: 'jogai market 帝王蟹 海鮮丼', address: '北海道札幌市中央區北11条西21丁目', lat: 43.0650, lng: 141.3320, category: 'food' },
  { name: '成吉思汗 だるま 本店（達摩烤羊肉）', kw: 'daruma jingisukan 烤羊肉 燒肉 薄野', address: '北海道札幌市中央區南5条西4丁目', lat: 43.0545, lng: 141.3531, category: 'food' },
  { name: '湯咖哩 Suage+ 本店', kw: 'soup curry スープカレー 湯咖哩', address: '北海道札幌市中央區南4条西5丁目', lat: 43.0558, lng: 141.3516, category: 'food' },
  { name: '湯咖哩 GARAKU', kw: 'soup curry ガラク 湯咖哩', address: '北海道札幌市中央區南2条西2丁目', lat: 43.0584, lng: 141.3547, category: 'food' },
  { name: '根室花丸迴轉壽司（JR Tower Stella Place）', kw: 'nemuro hanamaru sushi 壽司 札幌站', address: '北海道札幌市中央區北5条西2丁目 6F', lat: 43.0680, lng: 141.3519, category: 'food' },
  { name: 'トリトン迴轉壽司 Toriton（豐平店）', kw: 'triton sushi 壽司', address: '北海道札幌市豐平區豐平4条6丁目', lat: 43.0510, lng: 141.3738, category: 'food' },
  { name: '元祖札幌拉麵橫丁', kw: 'ramen yokocho 味噌拉麵 ラーメン', address: '北海道札幌市中央區南5条西3丁目', lat: 43.0553, lng: 141.3538, category: 'food' },
  { name: '麵屋雪風 薄野本店', kw: 'yukikaze ramen 濃厚味噌拉麵', address: '北海道札幌市中央區南7条西4丁目', lat: 43.0522, lng: 141.3534, category: 'food' },
  { name: '六花亭 札幌本店', kw: 'rokkatei 甜品 手信 牛油提子餅', address: '北海道札幌市中央區北4条西6丁目3-3', lat: 43.0660, lng: 141.3474, category: 'cafe' },
  { name: '夜帕菲専門店 Parfaiteria PaL', kw: 'shime parfait 締めのパフェ 宵夜甜品', address: '北海道札幌市中央區南4条西2丁目', lat: 43.0556, lng: 141.3554, category: 'cafe' },
  { name: '三井 OUTLET PARK 札幌北廣島', kw: 'mitsui outlet park kitahiroshima 購物', address: '北海道北廣島市大曲幸町3丁目7-6', lat: 42.9760, lng: 141.4547, category: 'shop' },
  { name: '札幌 PARCO / 大丸札幌 / BIC CAMERA', kw: 'parco daimaru bic camera 購物 電器', address: '北海道札幌市中央區南1条西3丁目', lat: 43.0593, lng: 141.3534, category: 'shop' },
  { name: '羊之丘展望台', kw: 'hitsujigaoka 克拉克博士 雪景', address: '北海道札幌市豐平區羊丘1', lat: 43.0056, lng: 141.3941, category: 'sight' },
  { name: '手稻滑雪場（Sapporo Teine）', kw: 'teine ski 滑雪', address: '北海道札幌市手稻區手稻本町593', lat: 43.0772, lng: 141.1961, category: 'sight' },
  { name: '札幌國際滑雪場', kw: 'sapporo kokusai ski 滑雪 粉雪', address: '北海道札幌市南區定山溪937', lat: 43.0725, lng: 141.0775, category: 'sight' },
  { name: '定山溪溫泉', kw: 'jozankei onsen 溫泉', address: '北海道札幌市南區定山溪溫泉', lat: 42.9675, lng: 141.1645, category: 'onsen' },
  { name: 'JR 小樽站', kw: 'otaru station 小樽駅', address: '北海道小樽市稻穗2丁目22-15', lat: 43.1977, lng: 140.9937, category: 'transport' },
  { name: '小樽運河', kw: 'otaru canal 煤氣燈 散步', address: '北海道小樽市港町', lat: 43.1994, lng: 141.0005, category: 'sight' },
  { name: '小樽三角市場', kw: 'sankaku market 海鮮丼 帝王蟹 瀧波食堂', address: '北海道小樽市稻穗3丁目10-16', lat: 43.1984, lng: 140.9927, category: 'food' },
  { name: '小樽洋菓子舖 LeTAO 本店', kw: 'letao 雙層芝士蛋糕 堺町通 甜品', address: '北海道小樽市堺町7-16', lat: 43.1906, lng: 141.0088, category: 'cafe' },
  { name: '北一硝子 三號館', kw: 'kitaichi glass 玻璃 煤油燈咖啡', address: '北海道小樽市堺町7-26', lat: 43.1917, lng: 141.0066, category: 'shop' },
  { name: '小樽音樂盒堂 本館', kw: 'otaru music box museum オルゴール堂', address: '北海道小樽市住吉町4-1', lat: 43.1901, lng: 141.0082, category: 'shop' },
  { name: '小樽天狗山纜車', kw: 'tenguyama ropeway 夜景 First Love 滑雪', address: '北海道小樽市最上2丁目16-15', lat: 43.1840, lng: 140.9742, category: 'sight' },
  { name: '洞爺湖展望台（筒倉展望台 Silo）', kw: 'silo observatory サイロ展望台 洞爺湖', address: '北海道虻田郡洞爺湖町成香3-5', lat: 42.6075, lng: 140.7850, category: 'sight' },
  { name: '有珠山纜車 / 昭和新山', kw: 'usuzan ropeway showa shinzan 熊牧場', address: '北海道有珠郡壯瞥町昭和新山184-5', lat: 42.5443, lng: 140.8435, category: 'sight' },
  { name: '洞爺湖汽船（中島遊覽船）', kw: 'toya lake cruise 遊覽船', address: '北海道虻田郡洞爺湖町洞爺湖溫泉29', lat: 42.5646, lng: 140.8226, category: 'sight' },
  { name: '岡田屋 白色紅豆湯 / 洞爺湖甜品', kw: 'okadaya 洞爺湖美食', address: '北海道虻田郡洞爺湖町洞爺湖溫泉36', lat: 42.5653, lng: 140.8211, category: 'cafe' },
  { name: 'JR 洞爺站', kw: 'toya station 洞爺駅', address: '北海道虻田郡洞爺湖町旭町', lat: 42.5425, lng: 140.7640, category: 'transport' },
  { name: 'JR 登別站', kw: 'noboribetsu station 登別駅', address: '北海道登別市登別港町1丁目', lat: 42.4526, lng: 141.1795, category: 'transport' },
  { name: '登別地獄谷', kw: 'jigokudani hell valley 硫磺 雪景', address: '北海道登別市登別溫泉町無番地', lat: 42.4975, lng: 141.1505, category: 'sight' },
  { name: '大湯沼川天然足湯', kw: 'oyunuma river natural footbath 足湯 溫泉', address: '北海道登別市登別溫泉町', lat: 42.5003, lng: 141.1545, category: 'onsen' },
  { name: '登別熊牧場', kw: 'noboribetsu bear park クマ牧場 纜車', address: '北海道登別市登別溫泉町224', lat: 42.4939, lng: 141.1461, category: 'sight' },
  { name: '登別溫泉極樂通商店街（閻魔堂）', kw: 'gokuraku dori 溫泉街 拉麵 手信', address: '北海道登別市登別溫泉町', lat: 42.4944, lng: 141.1450, category: 'shop' },
  { name: '登別伊達時代村', kw: 'date jidaimura 忍者 武士', address: '北海道登別市中登別町53-1', lat: 42.4590, lng: 141.1520, category: 'sight' },
  { name: '登別尼克斯海洋公園', kw: 'nixe marine park 企鵝遊行 水族館', address: '北海道登別市登別東町1丁目22', lat: 42.4557, lng: 141.1818, category: 'sight' },
  { name: '支笏湖', kw: 'lake shikotsu 冰濤祭', address: '北海道千歲市支笏湖溫泉', lat: 42.7689, lng: 141.4046, category: 'sight' },
  { name: '新千歲機場（國內線 · 拉麵道場 / 手信街）', kw: 'new chitose airport 新千歳空港 royce 一幻拉麵', address: '北海道千歲市美美987-22', lat: 42.7869, lng: 141.6806, category: 'transport' },
  { name: '新千歲機場（國際線航廈）', kw: 'new chitose international terminal 出境 入境', address: '北海道千歲市美美987-22', lat: 42.7905, lng: 141.6790, category: 'transport' },
  { name: '香港國際機場（赤鱲角機場 HKG）', kw: 'hong kong international airport hkg 赤鱲角 機場 出發', address: '香港大嶼山赤鱲角翔天路1號', lat: 22.3080, lng: 113.9185, category: 'transport' },
];

const stop = (dayId, order, place, extra = {}) => ({
  id: uid(), dayId, order, ...place,
  category: 'sight', stayMin: 60, mode: 'walk', manualMin: '', fixedTime: '',
  note: '', cost: '', url: '', addedBy: '系統', likes: [], comments: [], ...extra,
});

const idea = (name, lat, lng, category, note, stayMin = 60, address = '') =>
  stop('pool', Date.now() + Math.floor(Math.random() * 1000), { name, lat, lng, address }, { category, note, stayMin, addedBy: '💡推介' });

export function buildSeed() {
  const days = [
    { id: 'd1', date: '2027-01-08', title: '✈️ 抵達北海道 · 札幌', startTime: '14:00', stay: '札幌中央區公寓民宿 (Airbnb)', wx: 'sapporo',
      memo: '⚠️ 請將「出發時間」改成 CX586 實際抵達時間。\n入境 + 取行李大約 45–60 分鐘。Airbnb 15:00 後入住（鄰近豐平川 / 二條市場 / 豐水薄野站）。' },
    { id: 'd2', date: '2027-01-09', title: '札幌 · 市區漫遊', startTime: '09:00', stay: '札幌中央區公寓民宿 (Airbnb)', wx: 'sapporo',
      memo: '建議：朝早行二條市場食海鮮丼，再去大通公園 / 狸小路 / 藻岩山夜景（約 16:20 日落）。' },
    { id: 'd3', date: '2027-01-10', title: '小樽一日遊？', startTime: '09:00', stay: '札幌中央區公寓民宿 (Airbnb)', wx: 'sapporo',
      memo: 'JR 札幌 → 小樽約 35–45 分鐘。三角市場 → 小樽運河 → 堺町通 LeTAO / 北一硝子。' },
    { id: 'd4', date: '2027-01-11', title: '札幌 · 自由行 / 滑雪 / Shopping', startTime: '09:00', stay: '札幌中央區公寓民宿 (Airbnb)', wx: 'sapporo',
      memo: '⚠️ 聽朝 07:45 喺薄野搭巴士去洞爺湖，今晚記得執好行李早啲瞓！' },
    { id: 'd5', date: '2027-01-12', title: '🚌 札幌 → 洞爺湖溫泉', startTime: '07:05', stay: '洞爺湖景乃之風度假酒店', wx: 'toya',
      memo: 'Airbnb 11:00 前退房（今朝一早出發，記得交還鎖匙）。\n已訂巴士 07:45 薄野開出 → 10:20 到洞爺湖溫泉（預約號 45364722）。\n乃之風 15:00–19:00 入住，到達後可以先去酒店寄存行李！' },
    { id: 'd6', date: '2027-01-13', title: '洞爺湖 → 登別溫泉', startTime: '09:30', stay: '登別溫泉 第一瀧本館', wx: 'noboribetsu',
      memo: '🚩 洞爺 → 登別交通尚未預訂！\n參考路線：道南巴士（洞爺湖溫泉 → JR洞爺站，約20分）→ JR 特急北斗（洞爺 → 登別，約40分）→ 道南巴士（登別站 → 登別溫泉，約15分）。\n第一瀧本館 14:00 起入住。' },
    { id: 'd7', date: '2027-01-14', title: '♨️ 登別溫泉 · 地獄谷', startTime: '09:30', stay: '登別溫泉 第一瀧本館', wx: 'noboribetsu',
      memo: '第一瀧本館直對地獄谷！行完地獄谷 / 大湯沼足湯 / 熊牧場返酒店歎 1,500 坪 7 種泉質雪景溫泉。' },
    { id: 'd8', date: '2027-01-15', title: '✈️ 登別 → 新千歲 → 香港', startTime: '09:50', stay: '—', wx: 'chitose',
      memo: '第一瀧本館 10:00 前退房。\n已訂 10:24 巴士直達新千歲機場（國內線 29 號乘車處 11:35 到，預約號 45441203），記得預留時間行國內線手信街再行去國際線 Check-in！' },
  ];

  const stops = [
    // Day 1
    stop('d1', 1000, P.airportIntl, { category: 'transport', stayMin: 55, booked: true,
      note: '✈️ 國泰航空 CX586：HKG 香港 → CTS 札幌新千歲（直飛約 4.5 小時，已確認訂位）\n入境 + 取行李後步行往國內線 B1F 搭 JR 快速 Airport。' }),
    stop('d1', 2000, P.airbnb, { category: 'hotel', stayMin: 45, mode: 'transit', manualMin: 65, booked: true,
      note: 'JR 快速 Airport（新千歲 → 札幌約 37 分，¥1,150）再轉地下鐵東豐線去豐水薄野站 / 搭的士。\n入住：15:00 後 · Hosted by As Travelers Co Ltd（連住 4 晚）' }),

    // Day 2–4（以住宿為起點 / 終點，新加地點會自動插入中間）
    ...['d2', 'd3', 'd4'].flatMap((d) => [
      stop(d, 1000, P.airbnb, { category: 'hotel', stayMin: 0, note: '由民宿出發 🏁' }),
      stop(d, 9000, P.airbnb, { category: 'hotel', stayMin: 0, anchorEnd: true, mode: 'transit', note: '返民宿休息 🛌' }),
    ]),

    // Day 5
    stop('d5', 1000, P.airbnb, { category: 'hotel', stayMin: 0, note: '⚠️ 退房 + 帶齊行李，建議 07:10 前出門步行/搭的士去薄野巴士站' }),
    stop('d5', 2000, P.susukinoBus, { category: 'transport', stayMin: 0, mode: 'walk', fixedTime: '07:45', booked: true,
      note: '🎫 預約號碼：45364722 · 直達 2001 班次 · 4 row seats（有洗手間）\n成人男性 3 位 · ¥11,100 已付款（微信支付 2026-12-25）\n建議 07:30 前到乘車處。' }),
    stop('d5', 3000, P.toyaBus, { category: 'transport', stayMin: 15, mode: 'bus', manualMin: 155, fixedTime: '10:20', booked: true,
      note: '10:20 抵達洞爺湖溫泉巴士站。' }),
    stop('d5', 9000, P.nonokaze, { category: 'hotel', stayMin: 0, anchorEnd: true, mode: 'walk', booked: true,
      note: '奢華湖景溫泉 · 入住 15:00–19:00 · 退房 01/13 11:00 前\n地址：29-1 Toyakoonsen, Toyako-cho · ☎ +81-570026571\n💡 酒店提供札幌往返免費/優惠接駁車（需提前預約；目前去程已訂 07:45 巴士）。' }),

    // Day 6
    stop('d6', 1000, P.nonokaze, { category: 'hotel', stayMin: 0, note: '11:00 前退房 · 欣賞洞爺湖晨景' }),
    stop('d6', 9000, P.takimotokan, { category: 'hotel', stayMin: 0, anchorEnd: true, mode: 'transit', booked: true,
      note: '百年名湯巨作 · 14:00 起入住（連住 2 晚）· 退房 01/15 10:00 前\n擁有 1,500 坪超大溫泉大浴場、多達 7 種溫泉泉質，直對地獄谷雪景泡湯 ♨️' }),

    // Day 7
    stop('d7', 1000, P.takimotokan, { category: 'hotel', stayMin: 0, note: '由酒店出發 🏁' }),
    stop('d7', 9000, P.takimotokan, { category: 'hotel', stayMin: 0, anchorEnd: true, mode: 'walk', note: '返第一瀧本館浸雪景溫泉 ♨️' }),

    // Day 8
    stop('d8', 1000, P.takimotokan, { category: 'hotel', stayMin: 0, note: '⚠️ 10:00 前退房，行去門口巴士站' }),
    stop('d8', 2000, P.takimotokanBus, { category: 'transport', stayMin: 0, mode: 'walk', manualMin: 3, fixedTime: '10:24', booked: true,
      note: '🎫 預約號碼：45441203 · 室蘭/登別溫泉→新千歲機場 · 1003 班次 · 4 row seats\n成人男性 3 位 · ¥7,200 已付款（微信支付 2027-01-01）' }),
    stop('d8', 3000, { ...P.airportDom, name: '新千歲機場 國內線 29號乘車處' }, { category: 'transport', stayMin: 45, mode: 'bus', manualMin: 71, fixedTime: '11:35', booked: true,
      note: '11:35 抵達。國內線有 Royce 巧克力世界、白色戀人、一幻拉麵 / 拉麵道場，最後衝刺買手信！' }),
    stop('d8', 4000, P.airportIntl, { category: 'transport', stayMin: 0, mode: 'walk', manualMin: 10, booked: true,
      note: '✈️ 國泰航空 CX583：CTS 札幌新千歲 → HKG 香港（直飛約 5 小時）\n⚠️ 請補充起飛時間，建議起飛前 2.5 小時到達辦理登機。' }),

    // 💡 想去清單（北海道精選推介）
    idea('二條市場', 43.0577, 141.3568, 'food', '海鮮丼早餐，由 Airbnb 步行可達，朝早 7 點左右開。', 60, '札幌市中央區南3条東1〜2丁目'),
    idea('狸小路商店街', 43.0573, 141.3515, 'shop', '藥妝、唐吉訶德、手信；有上蓋，落雪都好行。', 90, '札幌市中央區南2〜3条西1〜7丁目'),
    idea('札幌電視塔 / 大通公園', 43.0611, 141.3564, 'sight', '夜晚上塔睇大通公園燈飾。', 60, '札幌市中央區大通西1丁目'),
    idea('白色戀人公園', 43.0888, 141.2718, 'sight', '歐式雪景建築，可以 DIY 曲奇（建議網上預約）。', 90, '札幌市西區宮之澤2条2丁目'),
    idea('小樽運河', 43.1994, 141.0005, 'sight', 'JR 札幌 → 小樽約 35–45 分。傍晚煤氣燈開燈最靚。', 60, '北海道小樽市港町'),
    idea('小樽三角市場', 43.1984, 140.9927, 'food', '小樽站隔籬，瀧波食堂海膽三文魚籽丼 / 帝王蟹。', 60, '北海道小樽市稻穗3丁目'),
    idea('小樽洋菓子舖 LeTAO 本店', 43.1906, 141.0088, 'cafe', '雙層芝士蛋糕，堺町通一帶順路行。', 45, '北海道小樽市堺町7-16'),
    idea('北一硝子 三號館', 43.1917, 141.0066, 'shop', '玻璃工藝 + 167盞煤油燈 Café。', 45, '北海道小樽市堺町7-26'),
    idea('藻岩山纜車（夜景）', 43.0425, 141.3215, 'sight', '日本新三大夜景。一月日落約 16:20，建議日落前後上山。', 120, '札幌市中央區伏見5丁目'),
    idea('北海道神宮', 43.0542, 141.3076, 'sight', '雪中神社超有氣氛，參拜完去六花亭茶屋食判官餅。', 60, '札幌市中央區宮之丘474'),
    idea('札幌啤酒博物館', 43.0714, 141.3688, 'sight', '紅磚建築打卡，隔籬啤酒園食成吉思汗（建議訂位）。', 90, '札幌市東區北7条東9丁目'),
    idea('成吉思汗 だるま 本店', 43.0545, 141.3531, 'food', '薄野排隊名店，炭火成吉思汗烤羊肉。', 60, '札幌市中央區南5条西4丁目'),
    idea('湯咖哩 Suage+ 本店', 43.0558, 141.3516, 'food', '札幌必食湯咖哩！知床雞腿配炙燒芝士飯。', 60, '札幌市中央區南4条西5丁目'),
    idea('元祖札幌拉麵橫丁', 43.0553, 141.3538, 'food', '凍冰冰食碗濃厚味噌拉麵最正！', 45, '札幌市中央區南5条西3丁目'),
    idea('札幌場外市場', 43.0650, 141.3320, 'food', '帝王蟹、毛蟹、海鮮丼。', 60, '札幌市中央區北11条西21丁目'),
    idea('有珠山纜車 / 昭和新山', 42.5443, 140.8435, 'sight', '俯瞰洞爺湖全景 + 昭和新山，洞爺湖溫泉搭巴士約 15 分。', 90, '北海道壯瞥町昭和新山'),
    idea('登別地獄谷', 42.4975, 141.1505, 'sight', '由第一瀧本館步行 3 分鐘即到，冬天白煙 + 雪景超震撼。', 60, '北海道登別市登別溫泉町'),
    idea('大湯沼川天然足湯', 42.5003, 141.1545, 'onsen', '由地獄谷沿森林步道行過去浸天然足湯（帶毛巾、冬季路滑注意）。', 60, '北海道登別市登別溫泉町'),
    idea('登別熊牧場', 42.4939, 141.1461, 'sight', '坐纜車上山睇棕熊 + 俯瞰俱多樂湖。', 90, '北海道登別市登別溫泉町224'),
  ];

  const bookings = [
    { id: uid(), type: 'flight', title: 'CX586 香港 → 札幌新千歲', date: '2027-01-08', time: '', from: 'HKG 香港國際機場', to: 'CTS 札幌新千歲', ref: '', price: '', note: '國泰航空 · 直飛約 4.5 小時 · 已確認訂位' },
    { id: uid(), type: 'hotel', title: '札幌中央區公寓民宿 (Airbnb)', date: '2027-01-08', time: '15:00', endDate: '2027-01-12', from: '', to: '', ref: '', price: '', note: '第 1–4 晚（連住 4 晚）· 退房 01/12 11:00 前\n位置：札幌中央區（鄰近豐平川 / 二條市場 / 豐水薄野站）\nHosted by As Travelers Co Ltd' },
    { id: uid(), type: 'bus', title: '巴士 札幌站前 → 洞爺湖溫泉（2001班次）', date: '2027-01-12', time: '07:45', from: '薄野 07:45 出發', to: '洞爺湖溫泉 10:20 抵達', ref: '45364722', price: '11100', note: '日班車 · 4 row seats（有洗手間）· 成人男性 3 位 · 已付款（微信支付 2026-12-25）' },
    { id: uid(), type: 'hotel', title: '洞爺湖景乃之風度假酒店 (TOYA乃の風リゾート)', date: '2027-01-12', time: '15:00', endDate: '2027-01-13', from: '', to: '', ref: '', price: '', note: '第 5 晚（1 晚）· 奢華湖景溫泉 · 入住 15:00–19:00 · 退房 11:00 前\n地址：29-1 Toyakoonsen, Toyako-cho · ☎ +81-570026571\n⚠️ 重要提醒：酒店提供札幌往返免費/優惠接駁車（需提前預約座位）' },
    { id: uid(), type: 'hotel', title: '登別溫泉 第一瀧本館 (Dai-ichi Takimotokan)', date: '2027-01-13', time: '14:00', endDate: '2027-01-15', from: '', to: '', ref: '', price: '', note: '第 6–7 晚（連住 2 晚）· 百年名湯巨作 · 退房 01/15 10:00 前\n位置：登別溫泉街（直對地獄谷）· 1,500 坪大浴場、7 種泉質' },
    { id: uid(), type: 'bus', title: '巴士 室蘭/登別溫泉 → 新千歲機場（1003班次）', date: '2027-01-15', time: '10:24', from: '第一瀧本前 10:24 出發', to: '新千歲機場國內線 29號乘車處 11:35 抵達', ref: '45441203', price: '7200', note: '日班車 · 4 row seats · 成人男性 3 位 · 已付款（微信支付 2027-01-01）' },
    { id: uid(), type: 'flight', title: 'CX583 札幌新千歲 → 香港', date: '2027-01-15', time: '', from: 'CTS 札幌新千歲', to: 'HKG 香港國際機場', ref: '', price: '', note: '國泰航空 · 直飛約 5 小時 · 已確認訂位' },
  ];

  const expenses = [
    { id: uid(), title: '巴士：札幌薄野 → 洞爺湖溫泉（3人）', amount: 11100, category: 'transport', date: '2027-01-12', paidBy: '待填（點此修改）', splitBy: ['成員A', '成員B', '成員C'], note: '預約號碼 45364722 · 微信支付已付' },
    { id: uid(), title: '巴士：登別第一瀧本前 → 新千歲機場（3人）', amount: 7200, category: 'transport', date: '2027-01-15', paidBy: '待填（點此修改）', splitBy: ['成員A', '成員B', '成員C'], note: '預約號碼 45441203 · 微信支付已付' },
  ];

  const ck = (group, text) => ({ id: uid(), group, text, doneBy: [] });
  const checklist = [
    ck('證件', '護照（有效期 6 個月以上）'), ck('證件', '機票 / 酒店 / 巴士確認（截圖離線存）'), ck('證件', 'Visit Japan Web 入境登記'),
    ck('證件', '旅遊保險'), ck('錢', '日元現金（好多細店 / 巴士只收現金）'), ck('錢', '信用卡 / 扣賬卡'), ck('錢', 'Suica / Kitaca / ICOCA 交通卡'),
    ck('衣物', '發熱內衣 (Heattech) ×2–3 套'), ck('衣物', '防風防水羽絨'), ck('衣物', '防水防滑雪靴 / 鞋底冰爪'),
    ck('衣物', '手套、頸巾、冷帽、厚襪'), ck('衣物', '暖包（貼身 + 腳底）'),
    ck('電子', '上網卡 / eSIM'), ck('電子', '充電寶（低溫好耗電）'), ck('電子', '轉插（日本 A 型雙扁腳，100V）'),
    ck('護理', '潤唇膏、保濕乳液、護手霜（好乾燥）'), ck('護理', '太陽眼鏡（雪地反光）'), ck('護理', '常用藥 / 暈車藥 / 感冒藥'),
  ];

  return { days, stops, bookings, expenses, checklist, items: [], pins: [] };
}

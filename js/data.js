/* 阿默大富翁・羊年新春版 — 遊戲資料 */
'use strict';

const WORLD = { w: 1600, h: 2360, k: 1.1 };

// 台灣本島外形(遊戲化比例:北部放大,方便容納門市)
const ISLAND = [
  [900,55],[1060,60],[1200,35],[1270,120],[1310,240],[1310,420],[1275,600],[1215,760],[1140,900],[1085,1060],
  [1040,1230],[975,1410],[890,1570],[815,1710],[735,1850],[670,1995],[612,2095],[535,2040],[465,1945],
  [370,1895],[275,1815],[190,1700],[140,1545],[165,1330],[175,1180],[195,1060],[172,920],[245,780],
  [255,640],[268,500],[295,360],[380,235],[500,150],[650,112],[770,85]
];

// 商圈
const CITIES = {
  tpe: { name: '台北', color: '#d9372c' },
  ntp: { name: '新北', color: '#e87d1e' },
  tyn: { name: '桃園', color: '#c9a514' },
  hsz: { name: '新竹', color: '#4a9d3a' },
  txg: { name: '台中', color: '#1d9a9a' },
  khh: { name: '高雄', color: '#3d6fc4' },
  iln: { name: '宜蘭', color: '#8a4fb5' },
  kl:    { name: '基隆', color: '#6b6f7a' },
  mid:   { name: '中部', color: '#8a7a1f' },
  south: { name: '南部', color: '#b0571f' },
  east:  { name: '東部', color: '#2d7a63' },
  isle:  { name: '離島', color: '#2274a5' }
};

// 棋盤:沿台灣繞一圈。門市清單取自阿默官網「店面位置」(2026-12-29);價格為遊戲虛構數值
// 沒有門市的縣市是空地(land),可自行蓋房;isle 代表要搭船的離島
const P = (x, y, name, city, price) => ({ x, y, type: 'prop', name, city, price });
const L = (x, y, name, city, price, isle) => ({ x, y, type: 'prop', land: true, name, city, price, isle: !!isle });
const S = (x, y, type, name, extra) => Object.assign({ x, y, type, name }, extra || {});

const TILES = [
  S(760, 205, 'start', '起點・台北車站'),
  P(880, 300, '捷運誠品店', 'tpe', 6000),
  P(1010, 365, '站前新光店', 'tpe', 6500),
  S(1083, 503, 'chance', '坪林・機會'),
  P(975, 495, '萬華創始店', 'tpe', 5500),
  P(845, 520, '板橋大遠百', 'ntp', 4500),
  P(715, 500, '板橋環球店', 'ntp', 4000),
  P(595, 450, 'Cafe土城店', 'ntp', 3800),
  P(635, 315, '土城總店', 'ntp', 4800),
  P(510, 245, '臺北大學店', 'ntp', 3000),
  L(170, 190, '連江馬祖', 'isle', 2000, true),
  P(400, 335, '林口環球店', 'tyn', 3600),
  S(385, 465, 'news', '桃園・新聞'),
  P(355, 590, '新竹水田店', 'hsz', 3600),
  S(525, 580, 'fate', '大溪・命運'),
  P(440, 690, '新竹巨城店', 'hsz', 4200),
  L(85, 745, '金門縣', 'isle', 2200, true),
  L(360, 800, '苗栗縣', 'mid', 2400),
  S(490, 860, 'items', '三義・道具屋'),
  P(290, 900, '台中文心店', 'txg', 4200),
  P(395, 985, '台中新光店', 'txg', 4800),
  S(185, 1055, 'cards', '台中港・卡片屋'),
  L(300, 1095, '彰化縣', 'mid', 2600),
  L(455, 1170, '南投縣', 'mid', 2400),
  L(280, 1240, '雲林縣', 'mid', 2200),
  S(160, 1290, 'temple', '北港・財神廟'),
  L(290, 1365, '嘉義縣市', 'south', 2600),
  L(75, 1400, '澎湖縣', 'isle', 2400, true),
  L(285, 1490, '台南市', 'south', 3400),
  S(175, 1580, 'bank', '岡山・銀行'),
  P(320, 1640, '高雄立文店', 'khh', 3600),
  P(440, 1710, '漢神巨蛋店', 'khh', 4500),
  P(380, 1825, '夢時代店', 'khh', 4500),
  S(190, 1885, 'fate', '小琉球・命運', { isle: true }),
  L(500, 1895, '屏東縣', 'south', 2600),
  S(610, 1995, 'hospital', '恆春・醫院'),
  L(660, 1775, '台東縣', 'east', 2400),
  S(920, 1750, 'chance', '綠島・機會', { isle: true }),
  S(720, 1635, 'police', '池上・派出所'),
  S(770, 1505, 'lotto', '瑞穗・樂透'),
  L(850, 1375, '花蓮縣', 'east', 2800),
  S(900, 1240, 'temple', '太魯閣・福德祠'),
  S(945, 1105, 'items', '清水・道具屋'),
  S(990, 970, 'bank', '南澳・銀行'),
  S(1035, 840, 'fate', '蘇澳・命運'),
  S(1095, 725, 'points', '羅東・點券', { pts: 50 }),
  P(1155, 610, '宜蘭金東店', 'iln', 3400),
  S(1370, 540, 'chance', '龜山島・機會', { isle: true }),
  S(1195, 475, 'cards', '礁溪・卡片屋'),
  P(1165, 250, '統一時代店', 'tpe', 7000),
  L(1185, 100, '基隆市', 'kl', 3000),
  P(1040, 185, '復興分店', 'tpe', 6000),
  P(905, 150, '南西新光店', 'tpe', 6500)
];
TILES.forEach(t => { t.x = Math.round(t.x * WORLD.k); t.y = Math.round(t.y * WORLD.k); });

const HOSPITAL_POS = TILES.findIndex(t => t.type === 'hospital');
const HOTSPRING_POS = TILES.findIndex(t => t.name.startsWith('礁溪'));

// 行銷部同仁角色(皆穿阿默制服)
const CHARS = {
  yaya: { name: '雅雅', title: '愛玩樂的小主角', color: '#e0467a', motto: '好玩的事,算我一個!',   ai: { reserve: 2000, greed: 1.0 } },
  xing: { name: '星星', title: '樸實富二代',     color: '#d99a0b', motto: '低調低調,夠用就好~',   ai: { reserve: 4000, greed: 0.9 } },
  mama: { name: '馬馬', title: '馬來西亞好夥伴', color: '#12968c', motto: '可以啦,沒問題的啦!',   ai: { reserve: 3500, greed: 0.85 } },
  yuyu: { name: '喻喻', title: '務實處女座',     color: '#7656b8', motto: '先算清楚,再決定。',     ai: { reserve: 7000, greed: 0.65 } },
  fen:  { name: '芬芬', title: '運動眼鏡健將',   color: '#2f8f3a', motto: '熱身完畢,開跑!',       ai: { reserve: 3000, greed: 0.95 } }
};

const MAX_PLAYERS = 4;

const LEVEL_NAMES =['招租小舖', '快閃攤', '門市', '大門市', '咖啡館', '旗艦館'];
const RENT_RATE = [0.12, 0.3, 0.55, 0.95, 1.45, 2.1];
const UPGRADE_RATE = 0.6;

// 無門市縣市:買地後,每次再停到自己的地就往上蓋一級
const LAND_LEVELS = ['空地', '小櫃', '一樓店', '整棟樓'];
const LAND_RENT = [0.15, 0.45, 1.0, 2.2];

const CARDS = {
  dice:  { name: '如意骰',   cost: 30, desc: '這回合自己決定要走幾步。' },
  stop:  { name: '歇一歇',   cost: 30, desc: '指定一位對手,下回合原地休息。' },
  turn:  { name: '回頭是岸', cost: 20, desc: '讓任一玩家(含自己)掉頭反向走。' },
  split: { name: '平分紅包', cost: 60, desc: '與指定對手的現金平均分配。' },
  free:  { name: '招待券',   cost: 30, desc: '付過路費時自動使用,本次免費。' },
  buy:   { name: '頂讓合約', cost: 60, desc: '照市價買下你腳下那間對手的店。' },
  up:    { name: '裝修大吉', cost: 50, desc: '自己任一間店免費升一級。' },
  down:  { name: '招牌歪了', cost: 40, desc: '對手任一間店降一級。' },
  spa:   { name: '泡湯招待', cost: 50, desc: '送一位對手去礁溪泡湯,休息兩回合。' }
};

const ITEMS = {
  scooter: { name: '外送機車', cost: 80,  desc: '可擲 2 顆骰子。' },
  car:     { name: '阿默餐車', cost: 180, desc: '可擲 3 顆骰子。' },
  block:   { name: '路障',     cost: 30,  desc: '放在前後 6 格內,經過的人會停下。' },
  cracker: { name: '鞭炮',     cost: 40,  desc: '放在前後 6 格內,停在上面的人送醫 2 回合。' }
};

// 虛構股票
const STOCKS = [
  { name: '金磚鳳梨', base: 40 },
  { name: '蜂蜜千層', base: 55 },
  { name: '騎士餅乾', base: 30 },
  { name: '羊年金控', base: 80 }
];

const GODS = {
  wealth: { name: '財神', desc: '免付過路費,每回合進帳 $800。' },
  luck:   { name: '福神', desc: '停在自家店免費升級,偶爾送卡片。' },
  poor:   { name: '窮神', desc: '每回合掉 $600,過路費多付五成。' },
  gloom:  { name: '衰神', desc: '不能買地或升級,過路費多付五成。' }
};

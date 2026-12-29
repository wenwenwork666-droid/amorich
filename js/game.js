/* 規則引擎:回合、土地、銀行、股票、卡片、道具、神明、事件 */
'use strict';

const Game = (() => {
  const SAVE_KEY = 'amo-richman-save-v2';   // v2:棋盤加入縣市空地,舊存檔格子對不上
  const N = TILES.length;
  let S = null;

  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const r100 = v => Math.round(v / 100) * 100;
  const fmt = v => '$' + Math.round(v).toLocaleString('en-US');

  const nameOf = p => CHARS[p.id].name;
  const alive = () => S.players.filter(p => !p.out);
  const others = p => alive().filter(o => o !== p);
  const owned = p => Object.keys(S.props).map(Number).filter(i => S.props[i].owner === p.id);
  const byId = id => S.players.find(p => p.id === id);

  const price = i => TILES[i].price * S.index;
  const maxLevel = i => TILES[i].land ? LAND_LEVELS.length - 1 : LEVEL_NAMES.length - 1;
  const levelName = (i, lv = S.props[i].level) => (TILES[i].land ? LAND_LEVELS : LEVEL_NAMES)[lv];
  const rates = i => TILES[i].land ? LAND_RENT : RENT_RATE;
  const value = i => r100(TILES[i].price * (1 + UPGRADE_RATE * S.props[i].level) * S.index);
  const upCost = i => r100(TILES[i].price * UPGRADE_RATE * S.index);
  const rentOf = i => r100(TILES[i].price * rates(i)[S.props[i].level] * S.index);
  const tollOf = i => {
    const own = S.props[i].owner, city = TILES[i].city;
    return owned(byId(own)).filter(j => TILES[j].city === city).reduce((sum, j) => sum + rentOf(j), 0);
  };
  const stockValue = p => p.stocks.reduce((s, n, i) => s + n * S.stocks[i].price, 0);
  const netWorth = p => p.out ? 0 : p.cash + p.dep + stockValue(p) + owned(p).reduce((s, i) => s + value(i), 0);
  const dateText = () => {
    const d = new Date(2027, 1, 6 + S.day - 1);   // 丁未羊年大年初一起算
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  };

  /* ---------- 開局 / 存讀檔 ---------- */
  function create(cfg) {
    const players = Object.keys(CHARS).filter(id => cfg.roles[id] === 'human' || cfg.roles[id] === 'ai').slice(0, MAX_PLAYERS).map(id => ({
      id, ai: cfg.roles[id] === 'ai', cash: cfg.money / 2, dep: cfg.money / 2, pts: 60,
      pos: 0, dir: 1, stay: 0, why: '', out: false, vehicle: 1, dice: 1, god: null,
      cards: [pick(['dice', 'stop', 'turn', 'free', 'up'])], items: { block: 1, cracker: 0 },
      stocks: STOCKS.map(() => 0)
    }));
    S = {
      players, turn: 0, day: 1, maxDays: cfg.days, index: 1, props: {}, traps: {}, gods: [],
      stocks: STOCKS.map(s => ({ price: s.base, diff: 0 })), lotto: { pot: 6000, tickets: {} },
      hadHuman: players.some(p => !p.ai), over: false, log: [],
      custom: Object.fromEntries(players.filter(p => Roster.isCustom(p.id)).map(p => [p.id, CHARS[p.id]]))   // 存檔帶著自創角色
    };
    TILES.forEach((t, i) => { if (t.type === 'prop') S.props[i] = { owner: null, level: 0 }; });
    spawnGod(); spawnGod();
  }

  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 無痕模式等情況忽略 */ } }
  // 舊版 5 人存檔超過上限,不再讀取
  function hasSave() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      return !!d && d.players.length <= MAX_PLAYERS;
    } catch (e) { return false; }
  }
  function load() { S = JSON.parse(localStorage.getItem(SAVE_KEY)); Roster.register(S.custom); }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 忽略 */ } }

  /* ---------- 訊息 ---------- */
  function log(msg) { S.log.push(msg); S.log = S.log.slice(-6); UI.ticker(S.log); }

  // 玩家角色跳視窗,電腦角色顯示浮動通知
  async function say(p, title, msg, mood = 'happy') {
    log(`${nameOf(p)}:${msg.replace(/<[^>]+>/g, ' ')}`);
    if (p.ai) await UI.notice(p, title, msg, mood);
    else await UI.dialog({ title, char: p.id, mood, html: msg, buttons: [{ t: '好的', v: 1, primary: true }] });
    UI.refresh();
  }
  const ask = (p, title, html, yes, no = '先不要') =>
    UI.dialog({ title, char: p.id, html, buttons: [{ t: yes, v: 1, primary: true }, { t: no, v: 0 }] }).then(Number);

  /* ---------- 金錢 ---------- */
  async function pay(p, amt, to) {
    let need = amt;
    const take = key => { const t = Math.min(p[key], need); p[key] -= t; need -= t; };
    take('cash'); take('dep');
    if (need > 0) {
      p.stocks.forEach((n, i) => { p.dep += n * S.stocks[i].price; p.stocks[i] = 0; });
      take('dep');
    }
    const sold = [];
    while (need > 0 && owned(p).length) {
      const i = owned(p).sort((a, b) => value(a) - value(b))[0];
      p.dep += Math.round(value(i) * 0.7);
      S.props[i] = { owner: null, level: 0 };
      sold.push(TILES[i].name);
      take('dep');
    }
    if (to) to.cash += amt - need;
    UI.refresh();
    if (sold.length) await say(p, '週轉不靈', `錢不夠,忍痛以七折賣掉:${sold.join('、')}`, 'sad');
    if (need > 0) await bankrupt(p);
  }

  async function bankrupt(p) {
    owned(p).forEach(i => { S.props[i] = { owner: null, level: 0 }; });
    Object.assign(p, { out: true, cash: 0, dep: 0, god: null, cards: [] });
    Sound.sfx('bad');
    await say(p, '破產', `${nameOf(p)}資金見底,宣告破產,退出這場商戰!`, 'sad');
  }

  function gain(p, amt) { p.cash += amt; UI.float(p.pos, '+' + fmt(amt), '#1a8f2a'); Sound.sfx('coin'); UI.refresh(); }

  /* ---------- 神明 ---------- */
  function spawnGod() {
    const free = TILES.map((t, i) => i).filter(i => i && !S.gods.some(g => g.pos === i) && !S.players.some(p => p.pos === i));
    S.gods.push({ type: pick(Object.keys(GODS)), pos: pick(free) });
  }
  async function attach(p, type) {
    p.god = { type, turns: 5 };
    const good = type === 'wealth' || type === 'luck';
    Sound.sfx(good ? 'good' : 'bad');
    await say(p, `${GODS[type].name}附身`, `${GODS[type].name}跟上來了!${GODS[type].desc}(5 回合)`, good ? 'joy' : 'sad');
  }
  async function godStart(p) {
    if (!p.god) return;
    if (p.god.type === 'wealth') gain(p, 800 * S.index);
    if (p.god.type === 'poor') { UI.float(p.pos, '-' + fmt(600 * S.index), '#c0272d'); await pay(p, 600 * S.index); }
    if (p.god && p.god.type === 'luck' && Math.random() < 0.3 && p.cards.length < 6) {
      const k = pick(Object.keys(CARDS)); p.cards.push(k);
      await say(p, '福神送禮', `得到一張「${CARDS[k].name}」!`, 'joy');
    }
  }
  function godTick(p) { if (p.god && --p.god.turns <= 0) p.god = null; }

  /* ---------- 移動與落點 ---------- */
  function hospitalize(p, turns, why) { p.pos = HOSPITAL_POS; p.stay = turns; p.why = why; UI.focus(p.pos); }

  async function move(p, steps) {
    for (let s = 0; s < steps; s++) {
      const next = (p.pos + p.dir + N) % N;
      await UI.hop(p, p.pos, next);
      p.pos = next;
      if (next === 0) { gain(p, 2000 * S.index); log(`${nameOf(p)}經過起點,領薪水 ${fmt(2000 * S.index)}`); }
      const gi = S.gods.findIndex(g => g.pos === next);
      if (gi >= 0) { const g = S.gods.splice(gi, 1)[0]; await attach(p, g.type); spawnGod(); }
      if (TILES[next].type === 'bank') await bank(p);
      if (S.traps[next] === 'block') {
        delete S.traps[next]; Sound.sfx('bad');
        await say(p, '路障', `在${TILES[next].name}被路障攔下來了!`, 'sad');
        break;
      }
      if (p.out) return;
      if (s < steps - 1) await passLand(p, next);   // 最後一格交給 land()
    }
    if (S.traps[p.pos] === 'cracker') {
      delete S.traps[p.pos]; Sound.sfx('bang'); UI.fireworks(1);
      hospitalize(p, 2, '恆春醫院休養');
      await say(p, '鞭炮炸開', '踩到鞭炮嚇壞了,送恆春醫院休息 2 回合。', 'sad');
      return;
    }
    await land(p);
  }

  async function land(p) {
    const i = p.pos, t = TILES[i];
    UI.refresh();
    switch (t.type) {
      case 'prop': return landProp(p, i);
      case 'start': gain(p, 1000 * S.index); return say(p, '回到起點', `老闆加發開工紅包 ${fmt(1000 * S.index)}!`, 'joy');
      case 'cards': return shop(p, 'card');
      case 'items': return shop(p, 'item');
      case 'points': p.pts += t.pts; Sound.sfx('coin'); return say(p, '集點', `獲得 ${t.pts} 點券!`, 'joy');
      case 'fate': return drawEvent(p, '命運', FATE_EVENTS);
      case 'chance': return drawEvent(p, '機會', CHANCE_EVENTS);
      case 'news': return news(p);
      case 'temple': return temple(p, i);
      case 'lotto': return lottery(p);
      case 'police':
        p.stay = 1; p.why = '池上協助春節交通';
        return say(p, '池上派出所', '熱心協助指揮返鄉車潮,停留 1 回合。');
      case 'hospital':
        p.stay = 1; p.why = '恆春醫院健檢';
        return say(p, '恆春醫院', '順道做個健康檢查,休息 1 回合。');
    }
  }

  async function upgrade(p, i, free) {
    const prop = S.props[i];
    prop.level++;
    Sound.sfx('good'); UI.float(i, levelName(i) + '!', '#b3262b'); UI.refresh();
    log(`${nameOf(p)}的${TILES[i].name}升級為「${levelName(i)}」${free ? '(免費)' : ''}`);
  }

  // 自己的店或地往上蓋一級;passing 代表只是路過(僅限縣市地)
  async function build(p, i, passing) {
    const t = TILES[i], prop = S.props[i], cost = upCost(i);
    if (p.cash < cost) return;
    const yes = p.ai
      ? p.cash - cost >= CHARS[p.id].ai.reserve && Math.random() < CHARS[p.id].ai.greed
      : await ask(p, passing ? `路過${t.name}` : t.name, `要把「${levelName(i)}」${t.land ? '蓋成' : '升級為'}「<b>${levelName(i, prop.level + 1)}</b>」嗎?<br>${t.land ? '建築費' : '裝修費'} <b>${fmt(cost)}</b>(現金 ${fmt(p.cash)})`, t.land ? '蓋下去!' : '升級!');
    if (!yes) return;
    p.cash -= cost; await upgrade(p, i);
    if (p.ai) await say(p, t.land ? '蓋房' : '裝修', `${t.name}${t.land ? '蓋成' : '升級為'}「${levelName(i)}」`, 'joy');
  }

  // 縣市地:經過就能蓋(衰神附身時不行)
  async function passLand(p, i) {
    const prop = S.props[i];
    if (!TILES[i].land || prop.owner !== p.id || prop.level >= maxLevel(i)) return;
    if (p.god && p.god.type === 'gloom') return;
    await build(p, i, true);
  }

  async function landProp(p, i) {
    const t = TILES[i], prop = S.props[i];
    const gloom = p.god && p.god.type === 'gloom';

    if (!prop.owner) {
      const cost = price(i);
      if (gloom) return say(p, '衰神纏身', '衰神擋路,這回合簽不成。', 'sad');
      if (p.cash < cost) return say(p, t.name, `${t.land ? '買下這塊地' : '頂下店面'}要 ${fmt(cost)},現金不夠。`, 'sad');
      const yes = p.ai
        ? p.cash - cost >= CHARS[p.id].ai.reserve * 0.5 && Math.random() < CHARS[p.id].ai.greed
        : await ask(p, t.name, t.land
          ? `【${CITIES[t.city].name}】空地出售中<br>地價 <b>${fmt(cost)}</b>,過路費 <b>${fmt(r100(cost * LAND_RENT[0]))}</b> 起<br>之後經過或停在這裡,都能往上蓋一級:小櫃 → 一樓店 → 整棟樓<br>你的現金 ${fmt(p.cash)}`
          : `【${CITIES[t.city].name}商圈】店面招租中<br>簽約金 <b>${fmt(cost)}</b>,過路費 <b>${fmt(r100(cost * RENT_RATE[0]))}</b> 起<br>你的現金 ${fmt(p.cash)}`, t.land ? '買地!' : '簽下來!');
      if (yes) {
        p.cash -= cost; prop.owner = p.id;
        Sound.sfx('coin'); UI.float(i, '成交!', CHARS[p.id].color); UI.refresh();
        if (p.ai) await say(p, t.land ? '買地' : '展店', `${t.land ? '買下' : '簽下'}${t.name}(${fmt(cost)})`, 'joy');
        else log(`${nameOf(p)}${t.land ? '買下' : '簽下'}${t.name}`);
      }
      return;
    }

    if (prop.owner === p.id) {
      if (prop.level >= maxLevel(i)) return say(p, t.name, `${levelName(i)}生意興隆,巡店完畢!`, 'joy');
      if (gloom) return;
      if (p.god && p.god.type === 'luck') { await upgrade(p, i, true); return say(p, '福神幫忙', `${t.name}免費升級為「${levelName(i)}」!`, 'joy'); }
      return build(p, i);
    }

    const owner = byId(prop.owner);
    let amt = tollOf(i);
    if (owner.stay > 0) return say(p, t.name, `${nameOf(owner)}不在店裡(${owner.why}),這次免付過路費。`, 'joy');
    if (p.god && p.god.type === 'wealth') return say(p, '財神保佑', `財神幫你擋下 ${fmt(amt)} 過路費!`, 'joy');
    if (p.god && (p.god.type === 'poor' || gloom)) amt = r100(amt * 1.5);
    const fi = p.cards.indexOf('free');
    if (fi >= 0) { p.cards.splice(fi, 1); Sound.sfx('good'); return say(p, '招待券', `出示招待券,免付 ${fmt(amt)}!`, 'joy'); }
    Sound.sfx('bad'); UI.float(i, '-' + fmt(amt), '#c0272d');
    await say(p, '過路費', `光臨 ${nameOf(owner)} 的${t.name}<br>支付${CITIES[t.city].name}商圈過路費 <b>${fmt(amt)}</b>`, 'sad');
    await pay(p, amt, owner);
  }

  /* ---------- 銀行 / 商店 / 股市 / 樂透 ---------- */
  async function bank(p) {
    if (p.ai) {
      const target = CHARS[p.id].ai.reserve + 6000;
      const move_ = p.cash < target ? -Math.min(p.dep, target - p.cash) : p.cash > target + 6000 ? p.cash - target : 0;
      p.cash -= move_; p.dep += move_;
      return;
    }
    for (;;) {
      const v = await UI.dialog({
        title: `${TILES[(p.pos) % N].name.split('・')[0]}阿默銀行`, char: p.id,
        html: `<table class="grid"><tr><th>現金</th><td>${fmt(p.cash)}</td></tr><tr><th>存款</th><td>${fmt(p.dep)}</td></tr></table><small>每 10 天結算,存款加發 8% 利息。</small>`,
        buttons: [
          { t: '存 $5,000', v: 'd5', off: p.cash < 5000 }, { t: '領 $5,000', v: 'w5', off: p.dep < 5000 },
          { t: '全部存入', v: 'da', off: !p.cash }, { t: '全部領出', v: 'wa', off: !p.dep },
          { t: '離開銀行', v: 'x', primary: true }
        ]
      });
      if (v === 'x') break;
      const amt = v === 'd5' ? 5000 : v === 'w5' ? -5000 : v === 'da' ? p.cash : -p.dep;
      p.cash -= amt; p.dep += amt; Sound.sfx('coin'); UI.refresh();
    }
  }

  function addItem(p, key) {
    if (key === 'scooter') p.vehicle = p.dice = Math.max(p.vehicle, 2);
    else if (key === 'car') p.vehicle = p.dice = 3;
    else p.items[key]++;
  }

  async function shop(p, kind) {
    const table = kind === 'card' ? CARDS : ITEMS;
    const title = kind === 'card' ? '阿默卡片屋' : '阿默道具屋';
    const blocked = key => p.pts < table[key].cost
      || (kind === 'card' && p.cards.length >= 6)
      || (key === 'scooter' && p.vehicle >= 2) || (key === 'car' && p.vehicle >= 3)
      || ((key === 'block' || key === 'cracker') && p.items[key] >= 5);
    const buy = key => { p.pts -= table[key].cost; kind === 'card' ? p.cards.push(key) : addItem(p, key); };

    if (p.ai) {
      const can = Object.keys(table).filter(k => !blocked(k));
      if (!can.length) return;
      const key = can.includes('car') ? 'car' : can.includes('scooter') ? 'scooter' : pick(can);
      buy(key);
      return say(p, title, `用點券換了「${table[key].name}」`);
    }
    for (;;) {
      const rows = Object.entries(table).map(([k, c]) =>
        `<button class="row" data-v="${k}" ${blocked(k) ? 'disabled' : ''}><b>${c.name}</b><span>${c.desc}</span><em>${c.cost} 點</em></button>`).join('');
      const v = await UI.dialog({
        title, char: p.id, wide: true,
        html: `<p>持有點券 <b>${p.pts}</b>${kind === 'card' ? `,手牌 ${p.cards.length}/6` : ''}</p><div class="list">${rows}</div>`,
        buttons: [{ t: '逛完了', v: 'x', primary: true }]
      });
      if (v === 'x') break;
      buy(v); Sound.sfx('coin'); UI.refresh();
    }
  }

  async function stockMarket(p) {
    for (;;) {
      const rows = STOCKS.map((s, i) => {
        const q = S.stocks[i], up = q.diff >= 0;
        return `<tr><td>${s.name}</td><td>$${q.price}</td><td class="${up ? 'up' : 'dn'}">${up ? '▲' : '▼'}${Math.abs(q.diff)}</td><td>${p.stocks[i]} 股</td>
          <td><button data-v="b${i}" ${p.dep < q.price * 100 ? 'disabled' : ''}>買100</button> <button data-v="s${i}" ${p.stocks[i] ? '' : 'disabled'}>賣100</button></td></tr>`;
      }).join('');
      const v = await UI.dialog({
        title: '阿默證券・股市看板', wide: true,
        html: `<p>用<b>存款</b>交易。存款 ${fmt(p.dep)}</p><table class="grid stock"><tr><th>股票</th><th>股價</th><th>漲跌</th><th>持股</th><th>交易</th></tr>${rows}</table><small>公司與股價皆為遊戲虛構。</small>`,
        buttons: [{ t: '離開股市', v: 'x', primary: true }]
      });
      if (v === 'x') break;
      const i = +v.slice(1), cost = S.stocks[i].price * 100;
      if (v[0] === 'b') { p.dep -= cost; p.stocks[i] += 100; } else { p.dep += cost; p.stocks[i] -= 100; }
      Sound.sfx('coin'); UI.refresh();
    }
  }

  async function lottery(p) {
    const cost = 500;
    if (S.lotto.tickets[p.id]) return say(p, '阿默樂透', `你已經買了 ${S.lotto.tickets[p.id]} 號,等開獎吧!`);
    if (p.cash < cost) return say(p, '阿默樂透', '現金不足 $500,下次再來。', 'sad');
    let num = 0;
    if (p.ai) num = rand(1, 12);
    else {
      const balls = Array.from({ length: 12 }, (_, i) => `<button class="ball" data-v="${i + 1}">${i + 1}</button>`).join('');
      num = +await UI.dialog({
        title: '阿默樂透', char: p.id,
        html: `<p>目前獎金 <b>${fmt(S.lotto.pot)}</b>,每 5 天開獎。<br>選一個號碼(每注 $500):</p><div class="balls">${balls}</div>`,
        buttons: [{ t: '不買', v: 0 }]
      });
    }
    if (!num) return;
    p.cash -= cost; S.lotto.pot += cost; S.lotto.tickets[p.id] = num;
    Sound.sfx('coin');
    await say(p, '阿默樂透', `買了 ${num} 號,祝中獎!`, 'joy');
  }

  /* ---------- 事件 ---------- */
  async function temple(p, i) {
    const type = TILES[i].name.includes('財神') ? 'wealth' : 'luck';
    if (Math.random() < 0.65) return attach(p, type);
    p.pts += 20; Sound.sfx('good');
    return say(p, TILES[i].name.split('・')[1], '虔誠祈福,求得 20 點券。', 'joy');
  }

  // 命運 / 機會:依事件資料逐項結算
  async function drawEvent(p, deck, events) {
    const k = S.index;
    const foes = others(p);
    const usable = events.filter(e => foes.length || !(e.each || e.collect || e.richest || e.poorest));
    const e = pick(usable);
    const rival = foes.length ? pick(foes) : p;
    const text = e.m.replace(/\{me\}/g, nameOf(p)).replace(/\{rival\}/g, nameOf(rival));
    const title = `${deck}・${e.t}`;

    if (e.bet) return gamble(p, title, text, e.bet);

    const notes = [];
    let mood = 'happy', fee = 0;
    if (e.cash > 0) { gain(p, e.cash * k); notes.push(`獲得 ${fmt(e.cash * k)}`); mood = 'joy'; }
    if (e.cash < 0) { fee = -e.cash * k; notes.push(`支出 ${fmt(fee)}`); mood = 'sad'; }
    if (e.pts) { p.pts += e.pts; notes.push(`點券 +${e.pts}`); mood = 'joy'; }
    if (e.card) {
      if (p.cards.length >= 6) { p.pts += 20; notes.push('手牌滿了,改領點券 +20'); }
      else { const c = pick(Object.keys(CARDS)); p.cards.push(c); notes.push(`得到「${CARDS[c].name}」`); }
      mood = 'joy';
    }
    if (e.lose) {
      if (p.cards.length) { const [c] = p.cards.splice(rand(0, p.cards.length - 1), 1); notes.push(`弄丟了「${CARDS[c].name}」`); mood = 'sad'; }
      else notes.push('還好手上本來就沒有卡片');
    }
    if (e.item) { p.items[e.item]++; notes.push(`得到「${ITEMS[e.item].name}」`); mood = 'joy'; }
    if (e.scooter) {
      if (p.vehicle >= 2) { p.pts += 30; notes.push('已經有車了,改領點券 +30'); }
      else { addItem(p, 'scooter'); notes.push('可以擲 2 顆骰子了'); }
      mood = 'joy';
    }
    if (e.stay) { p.stay = e.stay; p.why = e.t; notes.push(`休息 ${e.stay} 回合`); }
    if (e.each) { notes.push(`付給每位對手 ${fmt(e.each * k)}`); mood = 'sad'; }
    if (e.collect) { notes.push(`向每位對手收 ${fmt(e.collect * k)}`); mood = 'joy'; }
    const top = e.richest ? [...foes].sort((a, b) => netWorth(b) - netWorth(a))[0] : null;
    const low = e.poorest ? [...foes].sort((a, b) => netWorth(a) - netWorth(b))[0] : null;
    if (top) { notes.push(`${nameOf(top)}贊助 ${fmt(e.richest * k)}`); mood = 'joy'; }
    if (low) notes.push(`送給${nameOf(low)} ${fmt(e.poorest * k)}`);

    Sound.sfx(mood === 'sad' ? 'bad' : 'good');
    UI.refresh();
    await say(p, title, notes.length ? `${text}<br><b>${notes.join('、')}</b>` : text, mood);

    if (fee) await pay(p, fee);
    if (e.each) for (const o of foes) { if (p.out) break; await pay(p, e.each * k, o); }
    if (e.collect) for (const o of foes) await pay(o, e.collect * k, p);
    if (top) await pay(top, e.richest * k, p);
    if (low) await pay(p, e.poorest * k, low);
    if (p.out) return;
    if (e.god) await attach(p, e.god);
    if (e.go) await travel(p, e.go);
    if (e.move) await shift(p, e.move);
  }

  async function gamble(p, title, text, b) {
    const k = S.index, cost = b.cost * k;
    let yes = false;
    if (p.cash >= cost) {
      yes = p.ai ? Math.random() < CHARS[p.id].ai.greed * 0.75
        : await ask(p, title, `${text}${cost ? `<br>參加費 <b>${fmt(cost)}</b>` : ''}`, b.yes, b.no);
    }
    if (!yes) return say(p, title, p.ai ? `${text}<br>選擇「${b.no}」` : '好,這次先保守一點。');
    p.cash -= cost;
    if (Math.random() < b.p) { gain(p, b.win * k); return say(p, title, `${b.winMsg}<br><b>獲得 ${fmt(b.win * k)}</b>`, 'joy'); }
    Sound.sfx('bad'); UI.refresh();
    const loss = b.lose ? -b.lose * k : 0;
    await say(p, title, loss ? `${b.loseMsg}<br><b>支出 ${fmt(loss)}</b>` : b.loseMsg, 'sad');
    if (loss) await pay(p, loss);
  }

  async function travel(p, where) {
    const all = Object.keys(S.props).map(Number);
    const list = where === 'start' ? [0]
      : where === 'mine' ? owned(p)
      : where === 'land' ? all.filter(i => TILES[i].land && !S.props[i].owner)
      : all.filter(i => !TILES[i].land);
    if (!list.length) { p.pts += 30; return say(p, '白跑一趟', '沒有地方可去,領點券 +30 安慰自己。'); }
    p.pos = pick(list); UI.focus(p.pos); UI.refresh();
    if (where !== 'start') await land(p);
  }

  // 事件造成的前進 / 後退:不經過銀行、路障與起點薪水
  async function shift(p, n) {
    const step = (n > 0 ? 1 : -1) * p.dir;
    for (let s = 0; s < Math.abs(n); s++) {
      const next = (p.pos + step + N) % N;
      await UI.hop(p, p.pos, next);
      p.pos = next;
      if (s < Math.abs(n) - 1) await passLand(p, next);
    }
    await land(p);
  }

  async function news(p) {
    const k = S.index;
    const everyone = async (title, msg, fn, mood = 'happy') => {
      log(`【新聞】${msg}`); UI.refresh();
      await UI.dialog({ title: '📺 阿默新聞台', html: `<h3>${title}</h3><p>${msg}</p>`, buttons: [{ t: '知道了', v: 1, primary: true }], auto: p.ai ? 2600 : 0 });
      await fn(); UI.refresh();
    };
    await pick([
      () => everyone('春節禮盒熱賣', `每間門市進帳 ${fmt(800 * k)}!`, () => alive().forEach(o => { o.cash += owned(o).filter(i => !TILES[i].land || S.props[i].level > 0).length * 800 * k; })),
      () => everyone('政府發放紅包', `每人領到 ${fmt(1000 * k)}。`, () => alive().forEach(o => { o.cash += 1000 * k; })),
      () => everyone('銀行加碼', '所有存款加發 5% 利息。', () => alive().forEach(o => { o.dep = Math.round(o.dep * 1.05); })),
      () => everyone('股市開紅盤', '所有股票大漲一成五!', () => S.stocks.forEach(q => { const n = Math.round(q.price * 1.15); q.diff = n - q.price; q.price = n; })),
      () => everyone('股市回檔', '獲利了結賣壓出籠,股價下跌一成二。', () => S.stocks.forEach(q => { const n = Math.max(5, Math.round(q.price * 0.88)); q.diff = n - q.price; q.price = n; })),
      () => everyone('房屋稅開徵', '依門市總值課徵 5%。', async () => {
        for (const o of alive()) {
          const tax = r100(owned(o).reduce((s, i) => s + value(i), 0) * 0.05);
          if (tax) await pay(o, tax);
        }
      }, 'sad')
    ])();
  }

  /* ---------- 卡片與道具 ---------- */
  function chooseTarget(p, title, includeSelf) {
    const list = (includeSelf ? alive() : others(p)).map(o =>
      `<button class="row" data-v="${o.id}"><b style="color:${CHARS[o.id].color}">${CHARS[o.id].name}</b><span>${TILES[o.pos].name}・現金 ${fmt(o.cash)}</span></button>`).join('');
    return UI.dialog({ title, html: `<div class="list">${list}</div>`, buttons: [{ t: '取消', v: '' }] });
  }
  async function chooseStore(title, list) {
    const rows = list.map(i => `<button class="row" data-v="${i}"><b>${TILES[i].name}</b><span>${byId(S.props[i].owner) ? nameOf(byId(S.props[i].owner)) : ''}・${levelName(i)}</span></button>`).join('');
    const v = await UI.dialog({ title, html: `<div class="list">${rows}</div>`, buttons: [{ t: '取消', v: '' }] });
    return v === '' ? -1 : +v;
  }

  // 可否使用;回傳原因字串代表不可用
  function cardBlock(p, key) {
    if (key === 'free') return '付過路費時自動使用';
    if (key === 'buy') {
      const prop = S.props[p.pos];
      if (!prop || !prop.owner || prop.owner === p.id) return '腳下不是對手的店';
      if (p.cash < value(p.pos)) return '現金不足';
    }
    if (key === 'up' && !owned(p).some(i => S.props[i].level < maxLevel(i))) return '沒有可升級的店';
    if (key === 'down' && !others(p).some(o => owned(o).some(i => S.props[i].level > 0))) return '對手沒有可降級的店';
    return '';
  }

  // 執行卡片效果;target 由玩家選擇或 AI 決定。回傳 {steps} 代表指定步數
  async function applyCard(p, key, target) {
    const done = async msg => { p.cards.splice(p.cards.indexOf(key), 1); Sound.sfx('good'); await say(p, `使用「${CARDS[key].name}」`, msg, 'joy'); };
    if (key === 'dice') { await done(`指定前進 ${target} 步!`); return { steps: +target }; }
    if (key === 'buy') {
      const v = value(p.pos), owner = byId(S.props[p.pos].owner);
      p.cash -= v; owner.cash += v; S.props[p.pos].owner = p.id;
      await done(`以 ${fmt(v)} 頂下${nameOf(owner)}的${TILES[p.pos].name}!`);
    } else if (key === 'up') { await upgrade(p, target, true); await done(`${TILES[target].name}免費升級!`); }
    else if (key === 'down') { S.props[target].level--; await done(`${TILES[target].name}招牌歪了,降一級!`); }
    else {
      const o = byId(target);
      if (key === 'stop') { o.stay = Math.max(o.stay, 1); o.why = '歇一歇'; await done(`請${nameOf(o)}下回合休息一下。`); }
      if (key === 'spa') { o.pos = HOTSPRING_POS; o.stay = 2; o.why = '礁溪泡湯'; await done(`招待${nameOf(o)}去礁溪泡湯 2 回合。`); }
      if (key === 'turn') { o.dir *= -1; await done(`${nameOf(o)}掉頭往回走!`); }
      if (key === 'split') { const sum = p.cash + o.cash; p.cash = Math.ceil(sum / 2); o.cash = Math.floor(sum / 2); await done(`與${nameOf(o)}平分現金。`); }
    }
    UI.refresh();
    return {};
  }

  async function cardMenu(p) {
    if (!p.cards.length) return UI.dialog({ title: '卡片', char: p.id, html: '手上沒有卡片。到卡片屋用點券購買吧!', buttons: [{ t: '好的', v: 1, primary: true }] }).then(() => ({}));
    const rows = p.cards.map((k, n) => {
      const why = cardBlock(p, k);
      return `<button class="row" data-v="${n}" ${why ? 'disabled' : ''}><b>${CARDS[k].name}</b><span>${CARDS[k].desc}${why ? `(${why})` : ''}</span></button>`;
    }).join('');
    const v = await UI.dialog({ title: '我的卡片', char: p.id, wide: true, html: `<div class="list">${rows}</div>`, buttons: [{ t: '取消', v: '' }] });
    if (v === '') return {};
    const key = p.cards[+v];
    let target = null;
    if (key === 'dice') {
      const max = 6 * p.vehicle;
      const balls = Array.from({ length: max }, (_, i) => `<button class="ball" data-v="${i + 1}">${i + 1}</button>`).join('');
      target = await UI.dialog({ title: '要走幾步?', html: `<div class="balls">${balls}</div>`, buttons: [{ t: '取消', v: '' }] });
    } else if (key === 'up') target = await chooseStore('升級哪一間?', owned(p).filter(i => S.props[i].level < maxLevel(i)));
    else if (key === 'down') target = await chooseStore('哪一間招牌歪了?', others(p).flatMap(o => owned(o)).filter(i => S.props[i].level > 0));
    else if (key !== 'buy') target = await chooseTarget(p, `「${CARDS[key].name}」要對誰使用?`, key === 'turn');
    if (target === '' || target === -1) return {};
    return applyCard(p, key, target);
  }

  const around = p => [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map(d => ({ d, i: (p.pos + d * p.dir + N) % N }));

  async function placeTrap(p, key, i) {
    p.items[key]--; S.traps[i] = key; Sound.sfx('click');
    UI.focus(i); UI.refresh();
    await say(p, ITEMS[key].name, `在${TILES[i].name}放了${ITEMS[key].name}!`);
    UI.focus(p.pos);
  }

  async function itemMenu(p) {
    const rows = ['block', 'cracker'].map(k =>
      `<button class="row" data-v="${k}" ${p.items[k] ? '' : 'disabled'}><b>${ITEMS[k].name} × ${p.items[k]}</b><span>${ITEMS[k].desc}</span></button>`).join('');
    const key = await UI.dialog({
      title: '我的道具', char: p.id, wide: true,
      html: `<p>交通工具:${['走路', '外送機車', '阿默餐車'][p.vehicle - 1]}</p><div class="list">${rows}</div>`,
      buttons: [{ t: '關閉', v: '' }]
    });
    if (!key) return;
    const spots = around(p).map(({ d, i }) =>
      `<button class="row" data-v="${i}" ${S.traps[i] ? 'disabled' : ''}><b>${d > 0 ? '前方' : '後方'} ${Math.abs(d)} 格</b><span>${TILES[i].name}</span></button>`).join('');
    const v = await UI.dialog({ title: `${ITEMS[key].name}放哪裡?`, html: `<div class="list two">${spots}</div>`, buttons: [{ t: '取消', v: '' }] });
    if (v !== '') await placeTrap(p, key, +v);
  }

  /* ---------- 電腦 AI ---------- */
  async function aiTurnPrep(p) {
    p.dice = p.vehicle;
    const cfg = CHARS[p.id].ai;

    // 股票:高賣低買
    S.stocks.forEach((q, i) => {
      if (p.stocks[i] && q.price > STOCKS[i].base * 1.25) { p.dep += p.stocks[i] * q.price; p.stocks[i] = 0; }
      else if (q.price < STOCKS[i].base * 0.85 && p.dep > q.price * 100 + cfg.reserve * 2) { p.dep -= q.price * 100; p.stocks[i] += 100; }
    });

    const rivals = others(p).sort((a, b) => netWorth(b) - netWorth(a));
    if (!rivals.length) return 0;
    const lead = rivals[0];

    if (p.items.block + p.items.cracker > 0 && Math.random() < 0.35) {
      const key = p.items.cracker ? 'cracker' : 'block';
      const spot = around(p).map(s => s.i).find(i => !S.traps[i] && (key === 'cracker'
        ? rivals.some(o => { const gap = ((i - o.pos) * o.dir + N) % N; return gap >= 2 && gap <= 6; })
        : S.props[i] && S.props[i].owner === p.id && S.props[i].level > 0));
      if (spot !== undefined) await placeTrap(p, key, spot);
    }

    for (const key of [...p.cards]) {
      if (cardBlock(p, key) || Math.random() > 0.6) continue;
      let target = null;
      if (key === 'up') target = owned(p).filter(i => S.props[i].level < maxLevel(i)).sort((a, b) => TILES[b].price - TILES[a].price)[0];
      else if (key === 'down') target = rivals.flatMap(o => owned(o)).filter(i => S.props[i].level > 0).sort((a, b) => S.props[b].level - S.props[a].level)[0];
      else if (key === 'buy') { if (p.cash - value(p.pos) < cfg.reserve) continue; }
      else if (key === 'dice') {
        target = Array.from({ length: 6 * p.vehicle }, (_, n) => n + 1).find(n => {
          const i = (p.pos + n * p.dir + N) % N;
          return S.props[i] && !S.props[i].owner && p.cash - price(i) >= cfg.reserve * 0.5;
        });
        if (!target) continue;
      } else if (key === 'split') { if (lead.cash < p.cash * 1.8) continue; target = lead.id; }
      else if (key === 'turn') { if (Math.random() > 0.3) continue; target = lead.id; }
      else target = lead.id;
      const res = await applyCard(p, key, target);
      return res.steps || 0;
    }
    return 0;
  }

  /* ---------- 回合流程 ---------- */
  async function playTurn(p) {
    UI.focus(p.pos); UI.refresh();
    if (p.stay > 0) {
      p.stay--;
      await say(p, '休息中', `${nameOf(p)}還在「${p.why}」,本回合休息。`);
      godTick(p);
      return;
    }
    await godStart(p);
    if (p.out) return;

    let forced = 0;
    if (p.ai) { await UI.sleep(450); forced = await aiTurnPrep(p); }
    else {
      while (!forced) {
        const act = await UI.waitAction(p);
        if (act === 'roll') break;
        if (act === 'cards') forced = (await cardMenu(p)).steps || 0;
        if (act === 'items') await itemMenu(p);
        if (act === 'stock') await stockMarket(p);
        UI.refresh();
      }
    }

    let steps = forced;
    if (!steps) {
      const dice = Array.from({ length: Math.min(p.dice, p.vehicle) }, () => rand(1, 6));
      await UI.rollDice(dice);
      steps = dice.reduce((a, b) => a + b, 0);
    }
    await move(p, steps);
    godTick(p);
    UI.refresh();
    await UI.sleep(350);
  }

  async function newDay() {
    S.day++;
    S.stocks.forEach(q => {
      const n = Math.max(5, Math.round(q.price * (1 + (Math.random() * 0.19 - 0.09))));
      q.diff = n - q.price; q.price = n;
    });
    const bulletin = [];
    const idx = 1 + Math.floor((S.day - 1) / 15) * 0.5;
    if (idx !== S.index) { S.index = idx; bulletin.push(`物價指數調升為 ${idx},地價與過路費一起漲!`); }
    if ((S.day - 1) % 10 === 0) { alive().forEach(p => { p.dep = Math.round(p.dep * 1.08); }); bulletin.push('結算日:存款加發 8% 利息。'); }
    if ((S.day - 1) % 5 === 0 && Object.keys(S.lotto.tickets).length) {
      const win = rand(1, 12);
      const winners = alive().filter(p => S.lotto.tickets[p.id] === win);
      if (winners.length) {
        const share = Math.round(S.lotto.pot / winners.length);
        winners.forEach(p => { p.cash += share; });
        bulletin.push(`樂透開出 ${win} 號!${winners.map(nameOf).join('、')}獨得 ${fmt(share)}!`);
        S.lotto.pot = 6000;
      } else bulletin.push(`樂透開出 ${win} 號,無人中獎,獎金累積到 ${fmt(S.lotto.pot)}。`);
      S.lotto.tickets = {};
    }
    if (S.day === 15) { alive().forEach(p => { p.cash += 2000; }); UI.fireworks(6); bulletin.push('元宵節快樂!每人領 $2,000 紅包。'); }
    while (S.gods.length < 2) spawnGod();
    UI.refresh();
    if (bulletin.length) {
      bulletin.forEach(log);
      await UI.dialog({ title: `📰 ${dateText()} 晨間快報`, html: bulletin.map(b => `<p>${b}</p>`).join(''), buttons: [{ t: '知道了', v: 1, primary: true }], auto: alive().some(p => !p.ai) ? 0 : 2400 });
    }
  }

  function finished() {
    const a = alive();
    return a.length <= 1 || (S.hadHuman && a.every(p => p.ai)) || (S.maxDays && S.day > S.maxDays);
  }

  async function run() {
    UI.ticker(S.log.length ? S.log : ['羊年行大運!阿默大富翁開張囉~']);
    while (!finished()) {
      const p = S.players[S.turn];
      if (!p.out) { save(); await playTurn(p); }
      if (finished()) break;
      if (++S.turn >= S.players.length) { S.turn = 0; await newDay(); }
    }
    S.over = true; clearSave(); UI.refresh();
    await UI.gameOver([...S.players].sort((a, b) => netWorth(b) - netWorth(a)));
  }

  return {
    create, load, run, hasSave, get state() { return S; },
    netWorth, stockValue, owned, tollOf, price, fmt, dateText, nameOf, levelName
  };
})();

/* 畫面:地圖繪製、視窗、側欄、動畫、標題畫面 */
'use strict';

const UI = (() => {
  const $ = id => document.getElementById(id);
  const MW = WORLD.w * WORLD.k, MH = WORLD.h * WORLD.k;
  let VW = 760, VH = 702, scale = 1, baseZoom = 1, userZoom = 1;
  const esc = Game.fmt;

  let canvas, g, bg, ratio = 1, speed = 1, overview = false, manual = false;
  const cam = { x: MW / 2, y: 300 }, target = { x: MW / 2, y: 300 };
  let particles = [], floats = [], waiting = null, rolling = false;

  const sleep = ms => (speed ? new Promise(r => setTimeout(r, ms * speed)) : Promise.resolve());

  /* ---------- 靜態地圖 ---------- */
  function buildBackground() {
    bg = document.createElement('canvas'); bg.width = MW; bg.height = MH;
    const c = bg.getContext('2d'), k = WORLD.k;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const sea = c.createLinearGradient(0, 0, 0, MH);
    sea.addColorStop(0, '#8fd6e8'); sea.addColorStop(1, '#3d93c4');
    c.fillStyle = sea; c.fillRect(0, 0, MW, MH);
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3;
    for (let i = 0; i < 420; i++) {
      const x = rnd() * MW, y = rnd() * MH;
      c.beginPath(); c.arc(x, y, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.arc(x + 18, y, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }

    const shore = () => {
      c.beginPath();
      const pts = ISLAND.map(p => [p[0] * k, p[1] * k]), n = pts.length;
      const mid = i => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
      c.moveTo(...mid(n - 1));
      pts.forEach((p, i) => c.quadraticCurveTo(p[0], p[1], ...mid(i)));
      c.closePath();
    };
    c.lineJoin = 'round';
    shore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 46; c.stroke();
    shore(); c.strokeStyle = '#f4dfa4'; c.lineWidth = 24; c.stroke();
    shore(); c.fillStyle = '#a9d86e'; c.fill();
    c.save(); shore(); c.clip();
    for (let i = 0; i < 900; i++) Art.ellipse(c, rnd() * MW, rnd() * MH, 8 + rnd() * 26, 5 + rnd() * 12, rnd() < .5 ? 'rgba(130,190,70,.35)' : 'rgba(205,235,130,.4)');
    c.restore();

    // 中央山脈
    const peak = (x, y, s) => {
      Art.poly(c, [[x - 70 * s, y], [x, y - 95 * s], [x + 70 * s, y]], '#5f9b52', '#3c6b35', 2);
      Art.poly(c, [[x, y - 95 * s], [x + 70 * s, y], [x + 14 * s, y]], 'rgba(0,0,0,.14)');
      Art.poly(c, [[x - 18 * s, y - 70 * s], [x, y - 95 * s], [x + 18 * s, y - 70 * s], [x + 6 * s, y - 74 * s], [x - 5 * s, y - 66 * s]], '#fff');
    };
    [[780,800,1],[690,880,1.1],[830,920,.9],[740,985,1.25],[640,1045,1],[800,1080,1.1],[560,1270,.9],[700,1290,1.35],
     [600,1345,1],[660,1440,1.2],[540,1480,.9],[610,1560,1.05],[520,1625,.85],[870,780,.8]].forEach(([x, y, s]) => peak(x * k, y * k, s));
    Art.text(c, '中央山脈', 660 * k, 1145 * k, 40, '#2f5a2a', '#e6f4c8', 8);

    // 日月潭
    Art.ellipse(c, 520 * k, 1100 * k, 70, 40, '#5cb8e0', '#f4dfa4', 8);
    Art.text(c, '日月潭', 520 * k, 1100 * k, 24, '#fff', '#1d5f86', 5);

    // 春節看板
    const bx = 665 * k, by = 690 * k;
    Art.box(c, bx - 190, by - 62, 380, 124, 18, '#c0272d', '#ffd35a', 8);
    Art.text(c, '阿默大富翁', bx, by - 17, 54, '#ffe680', '#7a0e10', 9);
    Art.text(c, '丁未羊年・新春行大運', bx, by + 33, 25, '#fff4e2');
    [-215, 215].forEach(dx => { Art.lantern(c, bx + dx, by - 18); Art.lantern(c, bx + dx, by + 12); });
    Art.drawSheep(c, 600 * k, 770 * k, 1.5); Art.drawSheep(c, 850 * k, 700 * k, 1.3);

    // 花叢
    for (let i = 0; i < 70; i++) {
      const x = (420 + rnd() * 440) * k, y = (1680 - rnd() * 1050) * k;
      Art.blossom(c, x, y, 7 + rnd() * 9, ['#ff8f9d', '#e8453c', '#ffc2cf', '#fff1d6'][i % 4]);
    }

    // 海上裝飾
    const boat = (x, y) => {
      Art.poly(c, [[x - 40, y], [x + 40, y], [x + 24, y + 20], [x - 24, y + 20]], '#c0272d', '#5a1010', 2);
      Art.poly(c, [[x, y - 50], [x, y - 4], [x + 34, y - 4]], '#fff4e2', '#5a1010', 2);
    };
    boat(130, 620); boat(1500, 1800); boat(260, 2290);
    Art.text(c, '台灣海峽', 130, 1070, 34, '#e8faff', '#1d5f86', 6);
    Art.text(c, '太平洋', 1520, 1500, 40, '#e8faff', '#1d5f86', 6);

    // 道路;往返離島的路段畫成航線
    const legs = TILES.map((t, i) => [t, TILES[(i + 1) % TILES.length]]);
    const draw1 = (list, w, color, dash) => {
      c.beginPath(); list.forEach(([p, q]) => { c.moveTo(p.x, p.y + 18); c.lineTo(q.x, q.y + 18); });
      c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
    };
    const roads = legs.filter(([p, q]) => !p.isle && !q.isle), ships = legs.filter(([p, q]) => p.isle || q.isle);
    draw1(ships, 7, 'rgba(255,255,255,.9)', [4, 18]);
    draw1(roads, 46, '#8a6a48'); draw1(roads, 36, '#f7e3b5'); draw1(roads, 4, '#d9a441', [14, 16]);
    TILES.filter(t => t.isle).forEach(t => Art.ellipse(c, t.x, t.y + 16, 82, 62, '#a9d86e', '#f4dfa4', 9));
  }

  /* ---------- 地圖動態層 ---------- */
  const SPECIAL = {
    start: ['#c0272d', '起'], bank: ['#2f72c2', '銀'], cards: ['#7656b8', '卡'], items: ['#12968c', '具'],
    points: ['#d99a0b', '點'], fate: ['#e0467a', '運'], chance: ['#e87d1e', '機'], news: ['#4a5568', '報'], temple: ['#d9531e', '福'],
    lotto: ['#2f8f3a', '樂'], police: ['#27457a', '警'], hospital: ['#3aa0a8', '醫']
  };

  function drawTile(t, i, S) {
    const prop = S && S.props[i];
    const owner = prop && prop.owner ? CHARS[prop.owner].color : null;
    const color = t.type === 'prop' ? CITIES[t.city].color : SPECIAL[t.type][0];
    Art.box(g, t.x - 56, t.y - 22, 112, 62, 12, owner || (t.land ? '#eaf6d0' : '#fff8e8'), color, 5);
    if (owner) Art.box(g, t.x - 50, t.y - 16, 100, 50, 8, 'rgba(255,255,255,.62)');
    if (t.type !== 'prop') {
      Art.ellipse(g, t.x, t.y - 6, 22, 22, color, '#fff', 3);
      Art.text(g, SPECIAL[t.type][1], t.x, t.y - 5, 24, '#fff');
    }
  }

  function drawLabel(t, i, S) {
    const short = t.type === 'prop' ? t.name : t.name.split('・').join(' ');
    g.font = 'bold 15px "PingFang TC","Microsoft JhengHei",sans-serif';
    const w = g.measureText(short).width + 14;
    Art.box(g, t.x - w / 2, t.y + 32, w, 21, 6, '#fff', '#6b3a1a', 1.5);
    Art.text(g, short, t.x, t.y + 43, 15, '#4a1c10');
    if (t.type === 'prop' && S) {
      const p = S.props[i];
      const info = p.owner ? `過路費 ${esc(Game.tollOf(i))}` : `${t.land ? '地' : '售'} ${esc(Game.price(i))}`;
      Art.text(g, info, t.x, t.y + 63, 13, p.owner ? '#b0151b' : '#5a3a10', '#fff', 4);
    }
  }

  function playerXY(p, now) {
    if (p.anim) {
      const t = Math.min(1, (now - p.anim.t0) / p.anim.dur), a = TILES[p.anim.from], b = TILES[p.anim.to];
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * 38 };
    }
    return { x: TILES[p.pos].x, y: TILES[p.pos].y };
  }

  function draw() {
    const S = Game.state, now = performance.now();
    const zoom = overview ? Math.min(VW / MW, VH / MH) : baseZoom * userZoom;
    const act = S && S.players[S.turn];
    if (overview) { cam.x = MW / 2; cam.y = MH / 2; }
    else {
      if (act && !manual) {
        const p = act.anim ? playerXY(act, now) : { x: target.x, y: target.y };
        target.x = p.x; target.y = p.y;
      }
      cam.x += (target.x - cam.x) * 0.14; cam.y += (target.y - cam.y) * 0.14;
      const halfW = VW / 2 / zoom, halfH = VH / 2 / zoom;
      cam.x = Math.max(halfW, Math.min(MW - halfW, cam.x));
      cam.y = Math.max(halfH, Math.min(MH - halfH, cam.y));
    }

    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, '#8fd6e8'); sky.addColorStop(1, '#3d93c4');
    g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
    g.save();
    g.translate(VW / 2, VH / 2); g.scale(zoom, zoom); g.translate(-cam.x, -cam.y);
    g.drawImage(bg, 0, 0);
    TILES.forEach((t, i) => drawTile(t, i, S));

    // 依 y 座標排序,讓下方物件蓋住上方
    const things = [];
    TILES.forEach((t, i) => {
      if (t.type === 'prop') {
        const p = S && S.props[i];
        things.push({ y: t.y, f: () => Art.drawBuilding(g, t.x, t.y + 14, p ? p.level : 0, p && p.owner ? CHARS[p.owner].color : null, t.land) });
      }
    });
    if (S) {
      Object.entries(S.traps).forEach(([i, key]) => {
        const t = TILES[i];
        things.push({ y: t.y + 20, f: () => {
          if (key === 'block') { Art.box(g, t.x - 46, t.y + 2, 40, 14, 3, '#ffd21f', '#222', 2); Art.text(g, '路障', t.x - 26, t.y + 10, 11, '#222'); }
          else { for (let n = 0; n < 4; n++) Art.box(g, t.x + 18 + n * 7, t.y - 4, 6, 22, 2, '#e3261f', '#7a0e10', 1); Art.text(g, '炮', t.x + 32, t.y + 8, 12, '#ffe680'); }
        } });
      });
      S.gods.forEach(gd => { const t = TILES[gd.pos]; things.push({ y: t.y + 24, f: () => Art.drawGod(g, gd.type, t.x + 40, t.y + 12 + Math.sin(now / 300) * 4, 0.9) }); });
    }
    things.sort((a, b) => a.y - b.y).forEach(o => o.f());
    TILES.forEach((t, i) => drawLabel(t, i, S));

    if (S) {
      const live = S.players.filter(p => !p.out);
      live.map(p => {
        const mates = live.filter(o => o.pos === p.pos && !o.anim), n = mates.indexOf(p);
        const pos = playerXY(p, now), off = n >= 0 ? (n - (mates.length - 1) / 2) * 26 : 0;
        return { p, x: pos.x + off, y: pos.y + 30 };
      }).sort((a, b) => (a.p === act) - (b.p === act) || a.y - b.y).forEach(({ p, x, y }) => {
        const s = overview ? 1.9 : 0.85;
        Art.drawChar(g, p.id, x, y, s, p.stay ? 'sad' : 'happy');
        if (p.god) Art.drawGod(g, p.god.type, x - 34 * s, y - 34 * s, 0.55 * s);
        if (p === act) {
          const ay = y - 92 * s - 14 + Math.sin(now / 180) * 6;
          Art.poly(g, [[x - 13, ay], [x + 13, ay], [x, ay + 17]], '#ffe23a', '#7a2a00', 3);
        }
      });
    }

    floats = floats.filter(f => now - f.t0 < 1500);
    floats.forEach(f => {
      const t = TILES[f.pos], k = (now - f.t0) / 1500;
      Art.text(g, f.text, t.x, t.y - 80 - k * 60, overview ? 60 : 28, f.color, '#fff', overview ? 10 : 6);
    });
    g.restore();

    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life--;
      g.globalAlpha = Math.min(1, p.life / 30);
      Art.ellipse(g, p.x, p.y, 3, 3, p.color);
    });
    g.globalAlpha = 1;
  }

  function loop() { draw(); requestAnimationFrame(loop); }

  /* ---------- 對外:地圖操作 ---------- */
  function focus(pos) { manual = false; target.x = TILES[pos].x; target.y = TILES[pos].y; }

  async function hop(p, from, to) {
    manual = false;
    if (!speed) { focus(to); return; }
    p.anim = { from, to, t0: performance.now(), dur: 230 * speed };
    await sleep(230);
    delete p.anim;
    target.x = TILES[to].x; target.y = TILES[to].y;
    Sound.sfx('step');
  }

  function float(pos, text, color) { floats.push({ pos, text, color, t0: performance.now() }); }

  function fireworks(n = 3) {
    for (let i = 0; i < n; i++) {
      setTimeout(() => {
        const x = 90 + Math.random() * (VW - 180), y = 90 + Math.random() * 260;
        const color = ['#ffe23a', '#ff4d5a', '#ff9ad0', '#8ef0ff', '#b6ff6a'][i % 5];
        for (let k = 0; k < 46; k++) {
          const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 3.6;
          particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 40 + Math.random() * 40, color });
        }
        Sound.sfx('bang');
      }, i * 320);
    }
  }

  /* ---------- 骰子 ---------- */
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const dieHtml = n => `<div class="die">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`;

  async function rollDice(values) {
    if (!speed) return;
    const box = $('diceBox');
    box.hidden = false; rolling = true; Sound.sfx('dice');
    for (let i = 0; i < 9; i++) {
      box.innerHTML = values.map(() => dieHtml(1 + (Math.random() * 6 | 0))).join('');
      await sleep(65);
    }
    box.innerHTML = values.map(dieHtml).join('') + `<b>${values.reduce((a, b) => a + b, 0)} 步</b>`;
    await sleep(650);
    box.hidden = true; rolling = false;
  }

  /* ---------- 視窗與通知 ---------- */
  function portrait(el, id, mood, size) {
    const cv = document.createElement('canvas');
    cv.width = size * 2; cv.height = size * 2.2; cv.style.width = size + 'px'; cv.style.height = size * 1.1 + 'px';
    const c = cv.getContext('2d');
    Art.drawChar(c, id, size, size * 2.13, size / 50, mood);
    el.appendChild(cv);
  }

  // buttons: {t 文字, v 回傳值, primary, off};html 內任何帶 data-v 的元素也會回傳
  function dialog({ title, html, buttons = [], char, mood = 'happy', wide, auto }) {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'veil';
      wrap.innerHTML = `<div class="win${wide ? ' wide' : ''}" role="dialog" aria-label="${title.replace(/"/g, '')}">
        <div class="bar"><span>${title}</span><i>_ □ ×</i></div>
        <div class="body">${char ? '<div class="face"></div>' : ''}<div class="content">${html}</div></div>
        <div class="btns">${buttons.map(b => `<button class="btn${b.primary ? ' primary' : ''}" data-v="${b.v}" ${b.off ? 'disabled' : ''}>${b.t}</button>`).join('')}</div></div>`;
      if (char) portrait(wrap.querySelector('.face'), char, mood, 96);
      let done = false;
      const close = v => { if (done) return; done = true; wrap.remove(); resolve(v); };
      wrap.addEventListener('click', e => {
        const el = e.target.closest('[data-v]');
        if (el && !el.disabled) { Sound.sfx('click'); close(el.dataset.v); }
      });
      $('modals').appendChild(wrap);
      const first = wrap.querySelector('.btn.primary');
      if (first) first.focus();
      if (auto) sleep(auto).then(() => close(buttons[0] ? buttons[0].v : ''));
    });
  }

  async function notice(p, title, msg, mood) {
    if (!speed) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<div class="face"></div><div><b style="color:${CHARS[p.id].color}">${CHARS[p.id].name}・${title}</b><p>${msg}</p></div>`;
    portrait(el.querySelector('.face'), p.id, mood, 52);
    $('toasts').appendChild(el);
    await sleep(1500);
    el.remove();
  }

  function ticker(lines) {
    const el = $('tickerText');
    el.textContent = '★ ' + lines.slice(-4).reverse().join('　　★ ');
  }

  /* ---------- 側欄 ---------- */
  function refresh() {
    const S = Game.state; if (!S) return;
    const p = S.players[S.turn], c = CHARS[p.id];
    $('date').innerHTML = `<b>${Game.dateText()}</b><span>第 ${S.day}${S.maxDays ? ' / ' + S.maxDays : ''} 天・物價指數 ${S.index}</span>`;
    const face = $('nowFace');
    const key = p.id + (p.stay || p.out ? 'sad' : 'happy');
    if (face.dataset.key !== key) { face.dataset.key = key; face.innerHTML = ''; portrait(face, p.id, p.stay || p.out ? 'sad' : 'happy', 74); }
    $('nowName').innerHTML = `<b style="color:${c.color}">${c.name}</b><span>${c.title}</span><em>${p.ai ? '電腦' : '玩家'}</em>`;
    $('stats').innerHTML = [
      ['現金', esc(p.cash)], ['存款', esc(p.dep)], ['總資產', esc(Game.netWorth(p))], ['點券', p.pts + ' 點'],
      ['交通', ['走路', '機車', '餐車'][p.vehicle - 1]], ['神明', p.god ? `${GODS[p.god.type].name}(${p.god.turns})` : '無']
    ].map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');

    $('rank').innerHTML = S.players.map(o =>
      `<li class="${o === p ? 'now' : ''}${o.out ? ' out' : ''}"><i style="background:${CHARS[o.id].color}"></i><b>${CHARS[o.id].name}</b><span>${o.out ? '破產' : esc(Game.netWorth(o))}</span><em>${Game.owned(o).length} 店</em></li>`).join('');

    const on = !!waiting && !p.ai;
    $('btnRoll').disabled = !on;
    $('btnRoll').textContent = p.ai ? '電腦行動中…' : '🎲 擲骰子';
    $('btnCards').disabled = !on; $('btnItems').disabled = !on; $('btnStock').disabled = !on;
    $('btnCards').textContent = `卡片 ${p.cards.length}`;
    $('diceSel').innerHTML = p.vehicle > 1
      ? '骰子數 ' + Array.from({ length: p.vehicle }, (_, i) => `<button data-n="${i + 1}" class="${p.dice === i + 1 ? 'sel' : ''}" ${on ? '' : 'disabled'}>${i + 1}</button>`).join('')
      : '走路中:1 顆骰子';
  }

  function waitAction() {
    return new Promise(resolve => { waiting = resolve; refresh(); });
  }
  function act(name) {
    if (!waiting || $('modals').children.length || rolling) return;
    const r = waiting; waiting = null; Sound.sfx('click'); refresh(); r(name);
  }

  /* ---------- 結算 ---------- */
  async function gameOver(ranking) {
    const win = ranking[0];
    Sound.sfx('win'); fireworks(12);
    const rows = ranking.map((p, i) => `<tr><td>第 ${i + 1} 名</td><td style="color:${CHARS[p.id].color}"><b>${CHARS[p.id].name}</b></td><td>${p.out ? '破產' : esc(Game.netWorth(p))}</td></tr>`).join('');
    await dialog({
      title: '🏆 新春大富翁揭曉', char: win.id, mood: 'joy', wide: true,
      html: `<h2>${CHARS[win.id].name} 榮登阿默大富翁!</h2><p>「${CHARS[win.id].motto}」</p><table class="grid">${rows}</table>`,
      buttons: [{ t: '回主選單', v: 1, primary: true }]
    });
    location.reload();
  }

  /* ---------- 說明 ---------- */
  function help() {
    return dialog({
      title: '遊戲說明', wide: true,
      html: `<div class="help">
        <h4>人數</h4><p>每局 2 到 4 人,可選行銷部同仁或自創角色(最多儲存 8 位,存在這台裝置的瀏覽器裡)。</p>
        <h4>目標</h4><p>在全台阿默門市據點展店收過路費。讓對手破產,或在期限結束時總資產最高者獲勝。</p>
        <h4>回合</h4><p>擲骰前可使用卡片、道具、進股市。擲骰後沿著環島路線前進。</p>
        <h4>店面</h4><p>停在無人店面可簽約;再次停在自己的店可升級:招租小舖 → 快閃攤 → 門市 → 大門市 → 咖啡館 → 旗艦館。</p>
        <h4>縣市空地</h4><p>沒有門市的縣市(含離島)是空地:停留才能買地,之後<b>經過或停在</b>自己的地,每次可往上蓋一級:<b>小櫃 → 一樓店 → 整棟樓</b>。</p>
        <h4>商圈</h4><p>同一商圈(同顏色)的店與地屬於同一人時,過路費<b>全部加總</b>。</p>
        <h4>地圖格</h4><p>起點領薪水;銀行(經過即可辦理)存提款;卡片屋、道具屋用點券購物;命運(躲不掉)、機會(有得選);另有點券、新聞、財神廟、福德祠、樂透、派出所、醫院。</p>
        <h4>神明</h4><p>碰到地圖上的財神、福神、窮神、衰神會附身 5 回合。</p>
        <h4>結算</h4><p>每 10 天存款加發 8% 利息;每 15 天物價指數上漲;樂透每 5 天開獎。</p>
        <h4>操作</h4><p>按「擲骰子」或空白鍵;單指拖曳地圖、雙指縮放;「全島地圖」看整個台灣。進度每回合自動存檔。</p></div>`,
      buttons: [{ t: '知道了', v: 1, primary: true }]
    });
  }

  /* ---------- 標題畫面 ---------- */
  const ROLE_TEXT = { human: '玩家操作', ai: '電腦操作', off: '不參加' };
  const roles = { yaya: 'human', xing: 'ai', mama: 'ai', yuyu: 'ai', fen: 'off' };
  const playing = () => Object.keys(CHARS).filter(id => roles[id] && roles[id] !== 'off').length;
  const tell = html => dialog({ title: '提醒', html, buttons: [{ t: '好的', v: 1, primary: true }] });

  function updateCount() {
    $('castCount').textContent = `本局 ${playing()} / ${MAX_PLAYERS} 人`;
  }

  async function openEditor(id) {
    const res = await Roster.edit(id);
    if (!res) return;
    if (res.action === 'delete') delete roles[res.id];
    if (res.action === 'create') roles[res.id] = playing() < MAX_PLAYERS ? 'human' : 'off';
    renderCast();
    if (res.action === 'create' && roles[res.id] === 'off') await tell(`角色已建立。本局已滿 ${MAX_PLAYERS} 人,想讓新角色上場,請先把一位改成「不參加」。`);
  }

  function renderCast() {
    const cards = Object.entries(CHARS).map(([id, c]) => {
      roles[id] = roles[id] || 'off';
      return `<div class="card${roles[id] === 'off' ? ' off' : ''}" data-id="${id}" style="--c:${c.color}">
        ${Roster.isCustom(id) ? `<button type="button" class="edit" aria-label="編輯${c.name}">✎</button>` : ''}
        <div class="face"></div><b>${c.name}</b><span>${c.title}</span>
        <button type="button" class="role" aria-label="切換${c.name}的操作方式">${ROLE_TEXT[roles[id]]}</button></div>`;
    }).join('');
    const add = Roster.count() < Roster.LIMIT ? '<button type="button" class="card add" id="btnNewChar"><i>＋</i><b>自創角色</b><span>打造你自己</span></button>' : '';
    $('cast').innerHTML = cards + add;

    document.querySelectorAll('#cast .card[data-id]').forEach(card => {
      const id = card.dataset.id, btn = card.querySelector('.role'), edit = card.querySelector('.edit');
      portrait(card.querySelector('.face'), id, 'happy', 96);
      if (edit) edit.onclick = e => { e.stopPropagation(); Sound.sfx('click'); openEditor(id); };
      card.onclick = () => {
        Sound.sfx('click'); Sound.startMusic();
        if (roles[id] === 'off' && playing() >= MAX_PLAYERS) return tell(`一局最多 ${MAX_PLAYERS} 人,請先把一位改成「不參加」。`);
        roles[id] = { human: 'ai', ai: 'off', off: 'human' }[roles[id]];
        btn.textContent = ROLE_TEXT[roles[id]];
        card.classList.toggle('off', roles[id] === 'off');
        updateCount();
      };
    });
    if ($('btnNewChar')) $('btnNewChar').onclick = () => { Sound.sfx('click'); Sound.startMusic(); openEditor(); };
    updateCount();
  }

  async function begin(loadSave) {
    if (loadSave) Game.load();
    else {
      if (playing() < 2) return tell('至少要 2 位角色參加喔!');
      Game.create({ roles, money: +$('optMoney').value, days: +$('optDays').value });
    }
    $('title').hidden = true;
    Sound.startMusic();
    const S = Game.state, p = S.players[S.turn];
    layout();
    cam.x = TILES[p.pos].x; cam.y = TILES[p.pos].y; focus(p.pos);
    refresh();
    Game.run();
  }

  /* ---------- 版面 ---------- */
  // 大螢幕:固定 1024×768 等比縮放;手機與直向螢幕:改用流動版面
  function layout() {
    const w = innerWidth, h = innerHeight, s = Math.min(w / 1024, h / 768);
    const fluid = h > w || s < 0.8;
    const cls = document.body.classList;
    cls.toggle('fluid', fluid);
    cls.toggle('portrait', fluid && h >= w);
    cls.toggle('landscape', fluid && w > h);
    $('stage').style.transform = fluid ? '' : `translate(-50%,-50%) scale(${s})`;
    scale = fluid ? 1 : s;
    sizeCanvas();
  }

  function sizeCanvas() {
    const wrap = $('mapWrap');
    VW = wrap.clientWidth || 760; VH = wrap.clientHeight || 702;
    ratio = Math.min(2, (devicePixelRatio || 1) * scale) || 1;
    canvas.width = Math.round(VW * ratio); canvas.height = Math.round(VH * ratio);
    if (document.body.classList.contains('fluid')) baseZoom = Math.max(0.55, Math.min(1, VW / 580, VH / 460));
    else baseZoom = 1;
  }

  /* ---------- 觸控與滑鼠:單指拖曳、雙指縮放 ---------- */
  function bindMap() {
    const pts = new Map();
    let pinch = 0;
    const span = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    canvas.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
      if (pts.size === 2) pinch = span();
    });
    const release = e => { pts.delete(e.pointerId); pinch = 0; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointermove', e => {
      const last = pts.get(e.pointerId);
      if (!last || overview) return;
      const next = { x: e.clientX, y: e.clientY };
      pts.set(e.pointerId, next);
      if (pts.size === 2) {
        const d = span();
        if (pinch) userZoom = Math.max(0.6, Math.min(1.8, userZoom * d / pinch));
        pinch = d;
        return;
      }
      const k = VW / canvas.getBoundingClientRect().width / (baseZoom * userZoom);
      manual = true;
      target.x = cam.x = cam.x - (next.x - last.x) * k;
      target.y = cam.y = cam.y - (next.y - last.y) * k;
    });
  }

  /* ---------- 啟動 ---------- */
  function init() {
    canvas = $('map'); g = canvas.getContext('2d');
    addEventListener('resize', layout); layout();
    if (window.ResizeObserver) new ResizeObserver(sizeCanvas).observe($('mapWrap'));
    buildBackground(); renderCast(); $('btnContinue').disabled = !Game.hasSave(); loop();
    bindMap();

    $('btnRoll').onclick = () => act('roll');
    $('btnCards').onclick = () => act('cards');
    $('btnItems').onclick = () => act('items');
    $('btnStock').onclick = () => act('stock');
    $('diceSel').onclick = e => {
      const n = +e.target.dataset.n;
      if (n) { Game.state.players[Game.state.turn].dice = n; refresh(); }
    };
    addEventListener('keydown', e => {
      if (e.code === 'Space' && $('title').hidden && !$('modals').children.length) { e.preventDefault(); act('roll'); }
    });

    const menu = $('menu');
    $('mMenu').onclick = () => menu.classList.toggle('open');
    menu.addEventListener('click', () => menu.classList.remove('open'));
    $('mView').onclick = e => {
      overview = !overview; manual = false;
      if (!overview && Game.state) focus(Game.state.players[Game.state.turn].pos);
      e.target.textContent = overview ? '返回近景' : '全島地圖';
    };
    $('mMusic').onclick = e => { e.target.textContent = Sound.toggleMusic() ? '音樂:開' : '音樂:關'; };
    $('mSfx').onclick = e => { e.target.textContent = Sound.toggleSfx() ? '音效:開' : '音效:關'; };
    $('mSpeed').onclick = e => { speed = speed === 1 ? 0.4 : 1; e.target.textContent = speed === 1 ? '速度:正常' : '速度:快速'; };
    $('mHelp').onclick = help;
    $('mHome').onclick = async () => {
      if (!$('title').hidden) return;
      const v = await dialog({ title: '回主選單', html: '目前進度已在本回合開始時自動存檔,確定要離開嗎?', buttons: [{ t: '離開', v: 1 }, { t: '繼續玩', v: 0, primary: true }] });
      if (+v) location.reload();
    };
    $('btnStart').onclick = () => begin(false);
    $('btnContinue').onclick = () => begin(true);
    $('btnHelp').onclick = help;
  }

  return {
    init, sleep, dialog, notice, ticker, refresh, waitAction, rollDice, hop, focus, float, fireworks, gameOver,
    setSpeed(v) { speed = v; }
  };
})();

UI.init();

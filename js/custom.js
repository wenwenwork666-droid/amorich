/* 自創角色:資料清理、儲存、編輯器 */
'use strict';

const Roster = (() => {
  const KEY = 'amo-richman-custom';
  const LIMIT = 8;

  const STYLES = { short: '清爽短髮', bob: '妹妹頭', wavy: '及肩捲', pony: '高馬尾', buns: '雙丸子', curly: '蓬蓬捲' };
  const ACCS = { none: '無', blossom: '梅花髮夾', star: '星星', flower: '大紅花', ribbon: '蝴蝶結', band: '運動髮帶' };
  const COLORS = ['#e0467a', '#d99a0b', '#12968c', '#7656b8', '#2f8f3a', '#2f72c2', '#d9531e', '#5a5f6b'];
  const HAIRS = ['#231a16', '#4a2a1a', '#7a3b22', '#c28a3a', '#8a8f99', '#b0455a', '#3b5a86'];
  const SKINS = ['#ffe6cf', '#ffd9b8', '#eebb8e', '#c98f63', '#95603f'];
  const STYLE_AI = { bold: ['敢衝', 2000, 1.0], even: ['均衡', 3500, 0.85], safe: ['穩健', 6500, 0.65] };

  const isCustom = id => /^c_[a-z0-9]+$/.test(id);
  // 名字等文字會放進畫面,先去掉 HTML 特殊字元
  const clean = (v, max) => String(v || '').replace(/[<>&"'`\\]/g, '').trim().slice(0, max);
  const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);

  // 不論來源(編輯器、localStorage、存檔)都重新整理成合法格式
  function sanitize(d = {}) {
    const look = d.look || {};
    const style = oneOf(d.play, Object.keys(STYLE_AI), 'even');
    return {
      name: clean(d.name, 6) || '新同仁',
      title: clean(d.title, 10) || '阿默新夥伴',
      motto: clean(d.motto, 20) || '請多指教!',
      color: oneOf(d.color, COLORS, COLORS[5]),
      play: style,
      ai: { reserve: STYLE_AI[style][1], greed: STYLE_AI[style][2] },
      look: {
        style: oneOf(look.style, Object.keys(STYLES), 'short'),
        hair: oneOf(look.hair, HAIRS, HAIRS[0]),
        skin: oneOf(look.skin, SKINS, SKINS[1]),
        acc: oneOf(look.acc, Object.keys(ACCS), 'none'),
        glasses: !!look.glasses
      }
    };
  }

  function register(map) {
    Object.entries(map || {}).forEach(([id, def]) => { if (isCustom(id)) CHARS[id] = sanitize(def); });
  }
  const all = () => Object.fromEntries(Object.entries(CHARS).filter(([id]) => isCustom(id)));
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(all())); } catch (e) { /* 無痕模式:只保留到關閉頁面 */ } }
  function load() { try { register(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* 資料損毀就略過 */ } }

  const count = () => Object.keys(all()).length;
  const newId = () => 'c_' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
  function save(id, def) { CHARS[id] = sanitize(def); persist(); }
  function remove(id) { if (isCustom(id)) { delete CHARS[id]; persist(); } }

  /* ---------- 編輯器 ---------- */
  function edit(id) {
    const editing = !!id;
    const key = id || newId();
    const draft = sanitize(editing ? CHARS[key] : {
      name: '', title: '', motto: '', color: COLORS[5],
      look: { style: 'short', hair: HAIRS[1], skin: SKINS[1], acc: 'none' }
    });
    const previous = CHARS[key];

    const chips = (group, table, current) => Object.entries(table).map(([v, label]) =>
      `<button type="button" class="chip${v === current ? ' sel' : ''}" data-group="${group}" data-val="${v}">${Array.isArray(label) ? label[0] : label}</button>`).join('');
    const swatches = (group, list, current, label) => list.map((v, i) =>
      `<button type="button" class="swatch${v === current ? ' sel' : ''}" data-group="${group}" data-val="${v}" style="background:${v}" aria-label="${label}${i + 1}"></button>`).join('');

    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'veil';
      wrap.innerHTML = `<div class="win editor-win" role="dialog" aria-label="自創角色">
        <div class="bar"><span>${editing ? '編輯角色' : '自創角色'}</span><i>_ □ ×</i></div>
        <div class="body editor">
          <div class="preview"><canvas width="240" height="264"></canvas></div>
          <div class="form">
            <label>名字<input id="edName" maxlength="6" placeholder="最多 6 個字" autocomplete="off"></label>
            <label>稱號<input id="edTitle" maxlength="10" placeholder="例如:團購王" autocomplete="off"></label>
            <label>口頭禪<input id="edMotto" maxlength="20" placeholder="獲勝時會說的話" autocomplete="off"></label>
            <div class="field"><b>代表色</b>${swatches('color', COLORS, draft.color, '代表色')}</div>
            <div class="field"><b>髮型</b>${chips('style', STYLES, draft.look.style)}</div>
            <div class="field"><b>髮色</b>${swatches('hair', HAIRS, draft.look.hair, '髮色')}</div>
            <div class="field"><b>膚色</b>${swatches('skin', SKINS, draft.look.skin, '膚色')}</div>
            <div class="field"><b>配件</b>${chips('acc', ACCS, draft.look.acc)}</div>
            <div class="field"><b>穿戴</b><label class="check"><input type="checkbox" id="edGlasses">眼鏡</label></div>
            <div class="field"><b>電腦打法</b>${chips('play', STYLE_AI, draft.play)}</div>
          </div>
        </div>
        <div class="btns">
          <button type="button" class="btn primary" data-act="save">儲存角色</button>
          ${editing ? '<button type="button" class="btn" data-act="delete">刪除</button>' : ''}
          <button type="button" class="btn" data-act="cancel">取消</button>
        </div></div>`;

      const q = s => wrap.querySelector(s);
      const canvas = q('canvas'), c = canvas.getContext('2d');
      // 預覽時暫時把草稿放進角色表
      const preview = () => {
        CHARS[key] = draft;
        c.clearRect(0, 0, canvas.width, canvas.height);
        Art.drawChar(c, key, 120, 250, 2.45, 'happy');
        if (previous) CHARS[key] = previous; else delete CHARS[key];
      };
      const fields = { edName: 'name', edTitle: 'title', edMotto: 'motto' };
      Object.entries(fields).forEach(([elId, prop]) => { if (editing) q('#' + elId).value = draft[prop]; });
      q('#edGlasses').checked = draft.look.glasses;
      q('#edGlasses').onchange = e => { draft.look.glasses = e.target.checked; preview(); };

      const close = result => { wrap.remove(); resolve(result); };
      wrap.addEventListener('click', e => {
        const pickEl = e.target.closest('[data-group]');
        if (pickEl) {
          const { group, val } = pickEl.dataset;
          if (group === 'color' || group === 'play') draft[group] = val; else draft.look[group] = val;
          wrap.querySelectorAll(`[data-group="${group}"]`).forEach(el => el.classList.toggle('sel', el === pickEl));
          Sound.sfx('click'); preview();
          return;
        }
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        Sound.sfx('click');
        const act = btn.dataset.act;
        if (act === 'cancel') return close(null);
        if (act === 'delete') {
          if (!btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = '再按一次確定刪除'; return; }
          remove(key); return close({ action: 'delete', id: key });
        }
        const name = clean(q('#edName').value, 6);
        if (!name) { q('#edName').focus(); q('#edName').placeholder = '請先幫角色取名字'; return; }
        save(key, { ...draft, name, title: q('#edTitle').value, motto: q('#edMotto').value });
        close({ action: editing ? 'update' : 'create', id: key });
      });

      document.getElementById('modals').appendChild(wrap);
      preview();
    });
  }

  load();
  return { LIMIT, isCustom, register, count, edit };
})();

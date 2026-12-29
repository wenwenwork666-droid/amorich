/* 所有美術皆以 Canvas 程式繪製(原創) */
'use strict';

const Art = (() => {
  const TAU = Math.PI * 2;

  function ellipse(c, x, y, rx, ry, fill, stroke, lw) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.5; c.stroke(); }
  }
  function box(c, x, y, w, h, r, fill, stroke, lw) {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.5; c.stroke(); }
  }
  function poly(c, pts, fill, stroke, lw) {
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.5; c.stroke(); }
  }
  function text(c, str, x, y, size, fill, stroke, lw) {
    c.font = `bold ${size}px "PingFang TC","Microsoft JhengHei",sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (stroke) { c.lineJoin = 'round'; c.strokeStyle = stroke; c.lineWidth = lw || 3; c.strokeText(str, x, y); }
    c.fillStyle = fill; c.fillText(str, x, y);
  }

  function blossom(c, x, y, r, color, center) {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * TAU / 5;
      ellipse(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.48, r * 0.48, color);
    }
    ellipse(c, x, y, r * 0.3, r * 0.3, center || '#ffd35a');
  }

  /* ---------- 共用色 ---------- */
  const OUTLINE = '#4a2418';
  const SKIN = '#ffd9b8';
  const UNIFORM = '#8e2430';   // 酒紅圍裙
  const SHIRT = '#fff4e2';     // 米白襯衫

  /* ---------- 神明與羊 ---------- */
  function drawGod(c, type, x, y, s = 1) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const robe = { wealth: '#d9261c', luck: '#2f8f5b', poor: '#85807a', gloom: '#6a3d99' }[type];
    ellipse(c, 0, 0, 18, 5, 'rgba(0,0,0,.22)');
    poly(c, [[-18, -2], [-10, -34], [10, -34], [18, -2]], robe, OUTLINE);
    ellipse(c, 0, -42, 14, 14, type === 'gloom' ? '#cfc3e0' : SKIN, OUTLINE);
    ellipse(c, -5, -44, 2, 2.5, '#222'); ellipse(c, 5, -44, 2, 2.5, '#222');
    c.strokeStyle = OUTLINE; c.lineWidth = 1.5; c.beginPath();
    if (type === 'wealth' || type === 'luck') c.arc(0, -40, 5, 0.2, Math.PI - 0.2);
    else c.arc(0, -34, 5, Math.PI + 0.5, TAU - 0.5);
    c.stroke();
    if (type === 'wealth') {
      box(c, -15, -62, 30, 10, 3, '#ffcc22', OUTLINE); box(c, -8, -68, 16, 8, 3, '#ffcc22', OUTLINE);
      ellipse(c, -19, -56, 6, 3, '#ffcc22', OUTLINE, 1); ellipse(c, 19, -56, 6, 3, '#ffcc22', OUTLINE, 1);
      ellipse(c, 0, -16, 10, 6, '#ffd94a', OUTLINE, 1);
    } else if (type === 'luck') {
      poly(c, [[-8, -37], [0, -20], [8, -37]], '#fff', OUTLINE, 1);
      ellipse(c, 0, -56, 11, 7, '#2f8f5b', OUTLINE);
    } else if (type === 'poor') {
      poly(c, [[-18, -50], [0, -66], [18, -50]], '#a58a55', OUTLINE);
      box(c, -6, -20, 9, 8, 1, '#5d5750');
    } else {
      [[-9, -60], [1, -64], [10, -59]].forEach(p => ellipse(c, p[0], p[1], 8, 6, '#43305f'));
    }
    c.restore();
    text(c, GODS[type].name, x, y + 9 * s, 12 * s, '#fff', '#5a1010');
  }

  function drawSheep(c, x, y, s = 1) {
    c.save(); c.translate(x, y); c.scale(s, s);
    ellipse(c, 0, 26, 30, 6, 'rgba(0,0,0,.2)');
    [-14, -4, 8, 18].forEach(dx => box(c, dx - 3, 10, 6, 16, 2, '#6b4a3a'));
    [[-18, 0], [-8, -10], [7, -12], [19, -3], [12, 9], [-4, 10], [-16, 9], [0, 0]]
      .forEach(p => ellipse(c, p[0], p[1], 13, 12, '#fffaf0', '#c9a98a', 1));
    ellipse(c, 0, 0, 17, 13, '#fffaf0');
    ellipse(c, 24, -12, 12, 13, '#f1c9a5', OUTLINE);
    ellipse(c, 13, -19, 6, 4, '#f1c9a5', OUTLINE, 1); ellipse(c, 35, -19, 6, 4, '#f1c9a5', OUTLINE, 1);
    ellipse(c, 24, -23, 10, 7, '#fffaf0');
    ellipse(c, 20, -13, 2, 2.5, '#222'); ellipse(c, 29, -13, 2, 2.5, '#222');
    ellipse(c, 25, -6, 3, 2, '#c5665e');
    box(c, 13, -2, 22, 6, 3, '#c0272d');
    c.restore();
  }

  /* ---------- 建築 ---------- */
  function lantern(c, x, y) {
    c.strokeStyle = '#6b3a10'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x, y - 5); c.stroke();
    ellipse(c, x, y, 5, 6, '#e8271f', '#8d0f0a', 1);
    box(c, x - 3, y - 7, 6, 2, 0, '#ffcc33'); box(c, x - 3, y + 5, 6, 2, 0, '#ffcc33');
  }

  function awning(c, x, y, w, color) {
    const n = 6, sw = w / n;
    for (let i = 0; i < n; i++) {
      const fill = i % 2 ? '#fff4e2' : color;
      box(c, x + i * sw, y, sw, 8, 0, fill);
      ellipse(c, x + i * sw + sw / 2, y + 8, sw / 2, 3.5, fill);
    }
  }

  // (x,y) = 建築底部中央
  function drawBuilding(c, x, y, level, color, land) {
    c.save(); c.translate(x, y);
    if (land && !(color && level === 1)) { drawLand(c, level, color); }
    else if (!color) {
      box(c, -22, -26, 44, 26, 3, '#e9d9bd', '#8a6a48');
      box(c, -16, -21, 32, 14, 2, '#fff', '#8a6a48', 1);
      text(c, '招租', 0, -13, 11, '#a22');
    } else if (level === 0) {
      box(c, -2, -40, 4, 40, 1, '#6b4a3a');
      poly(c, [[2, -40], [32, -33], [2, -22]], color, OUTLINE);
      blossom(c, 11, -32, 5, '#fff');
    } else if (level === 1) {
      box(c, -22, -28, 4, 28, 1, '#7a5230'); box(c, 18, -28, 4, 28, 1, '#7a5230');
      box(c, -24, -14, 48, 14, 2, '#d9a05b', OUTLINE);
      awning(c, -27, -36, 54, color);
    } else {
      const w = [0, 0, 54, 62, 62, 66][level];
      const h = [0, 0, 42, 58, 62, 84][level];
      box(c, -w / 2, -h, w, h, 3, level === 5 ? '#b3262b' : '#fff1d6', OUTLINE);
      box(c, -w / 2 - 4, -h - 8, w + 8, 10, 3, color, OUTLINE);
      box(c, -w / 2 + 4, -h + 4, w - 8, 11, 2, '#8e2430');
      text(c, 'Amo 阿默', 0, -h + 10, 9, '#fff4e2');
      for (let f = 1; f < Math.floor(h / 22); f++) {
        for (let i = -1; i <= 1; i++) box(c, i * (w / 3.4) - 6, -h + f * 20 - 2, 12, 11, 2, '#ffe68a', OUTLINE, 1);
      }
      awning(c, -w / 2, -24, w, color);
      box(c, -8, -16, 16, 16, 2, '#7a4a2a', OUTLINE, 1);
      box(c, -w / 2 + 5, -13, 13, 9, 1, '#bfe6ff', OUTLINE, 1); box(c, w / 2 - 18, -13, 13, 9, 1, '#bfe6ff', OUTLINE, 1);
      if (level === 4) {
        box(c, w / 2 + 9, -18, 2, 18, 0, '#6b4a3a');
        poly(c, [[w / 2 - 3, -16], [w / 2 + 10, -28], [w / 2 + 23, -16]], color, OUTLINE, 1);
      }
      if (level === 5) {
        poly(c, [[-w / 2 - 8, -h - 8], [0, -h - 30], [w / 2 + 8, -h - 8]], '#ffc928', OUTLINE);
        blossom(c, 0, -h - 17, 7, '#fff', '#c0272d');
        lantern(c, -w / 2 - 7, -h + 14); lantern(c, w / 2 + 7, -h + 14);
      }
    }
    c.restore();
  }

  // 縣市空地:未售 → 空地(圍籬) → 小櫃(同快閃攤) → 一樓店 → 整棟樓
  function drawLand(c, level, color) {
    if (!color || level === 0) {
      ellipse(c, 0, -5, 30, 9, '#c9a46a', '#8a6a48', 1);
      for (let i = -28; i <= 24; i += 13) box(c, i, -20, 4, 17, 1, '#f3e2bd', '#8a6a48', 1);
      box(c, -29, -15, 58, 3, 1, '#f3e2bd', '#8a6a48', 1);
      if (color) {
        box(c, -2, -46, 4, 40, 1, '#6b4a3a');
        poly(c, [[2, -46], [30, -39], [2, -29]], color, OUTLINE);
        text(c, '地', 11, -38, 10, '#fff');
      } else {
        box(c, -18, -34, 36, 16, 2, '#fff', '#8a6a48', 1);
        text(c, '空地', 0, -26, 11, '#2f6b2a');
      }
      return;
    }
    const w = 58, h = level === 2 ? 40 : 92;
    box(c, -w / 2, -h, w, h, 3, level === 2 ? '#fff1d6' : '#f7d9a8', OUTLINE);
    box(c, -w / 2 - 4, -h - 8, w + 8, 10, 3, color, OUTLINE);
    if (level === 3) {
      for (let f = 0; f < 3; f++) for (let i = -1; i <= 1; i++) box(c, i * 17 - 6, -h + 19 + f * 17, 12, 11, 2, '#ffe68a', OUTLINE, 1);
      box(c, -12, -h - 18, 24, 11, 2, '#fff', OUTLINE, 1);
      text(c, 'Amo', 0, -h - 12, 9, '#c0272d');
    }
    if (level === 2) { box(c, -w / 2 + 4, -h + 4, w - 8, 11, 2, '#8e2430'); text(c, 'Amo 阿默', 0, -h + 10, 9, '#fff4e2'); }
    awning(c, -w / 2, -23, w, color);
    box(c, -8, -15, 16, 15, 2, '#7a4a2a', OUTLINE, 1);
    box(c, -w / 2 + 5, -12, 13, 9, 1, '#bfe6ff', OUTLINE, 1); box(c, w / 2 - 18, -12, 13, 9, 1, '#bfe6ff', OUTLINE, 1);
  }

  return { ellipse, box, poly, text, blossom, drawGod, drawSheep, drawBuilding, lantern };
})();

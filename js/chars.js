/* 角色繪製:阿默門市制服 + 可組合的外型部件 */
'use strict';

// 行銷部 5 位同仁的外型;自創角色使用同一套部件
const LOOKS = {
  yaya: { style: 'buns',  hair: '#7a3b22', acc: 'bobble', wink: true },
  xing: { style: 'short', hair: '#3a2a20', acc: 'star', watch: true },
  mama: { style: 'wavy',  hair: '#231a16', acc: 'flower' },
  yuyu: { style: 'bob',   hair: '#2b2030', acc: 'virgo', clipboard: true },
  fen:  { style: 'pony',  hair: '#4a2a1a', acc: 'band', glasses: true }
};
Object.entries(LOOKS).forEach(([id, look]) => { CHARS[id].look = look; });

(() => {
  // 舊版手機瀏覽器沒有 roundRect
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(r || 0, w / 2, h / 2);
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r);
      this.closePath();
    };
  }

  const { ellipse, box, poly, text, blossom } = Art;
  const TAU = Math.PI * 2;
  const OUTLINE = '#3a2a26', SKIN = '#ffd9b8';
  const SHIRT = '#929496', SHIRT_LINE = '#66686a', APRON = '#5b5d60', SASH = '#7c1f30', PANTS = '#222023';
  const STYLE_KEYS = ['buns', 'short', 'wavy', 'bob', 'pony', 'curly'];

  function star(c, x, y, r, fill) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    poly(c, pts, fill, OUTLINE, 1);
  }

  // 門市制服(依實際穿著照片):灰色短袖襯衫、黑色內領、深灰短圍裙、酒紅綁帶、黑長褲黑鞋
  function uniform(c, skin, badgeColor) {
    // 黑長褲與黑鞋
    box(c, -11, -16, 10, 14, 2, PANTS, OUTLINE); box(c, 1, -16, 10, 14, 2, PANTS, OUTLINE);
    ellipse(c, -7, -2, 8, 4, '#141214', OUTLINE, 1); ellipse(c, 7, -2, 8, 4, '#141214', OUTLINE, 1);

    // 手臂:前臂露出、上面是短袖
    [-1, 1].forEach(side => {
      box(c, side * 17 - 3.5, -28, 7, 15, 3.5, skin, OUTLINE, 1);
      ellipse(c, side * 17, -13, 4.5, 4.5, skin, OUTLINE, 1);
      box(c, side * 17 - 5.5, -35, 11, 12, 4, SHIRT, OUTLINE);
    });

    // 灰襯衫、門襟與釦子
    box(c, -15, -38, 30, 22, 7, SHIRT, OUTLINE);
    c.strokeStyle = SHIRT_LINE; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -21); c.stroke();
    [-28, -24].forEach(y => ellipse(c, 1.8, y, 0.9, 0.9, '#3a3739'));

    // 黑色內領與灰領片
    poly(c, [[-7, -38], [7, -38], [0, -29]], PANTS, OUTLINE, 1);
    poly(c, [[-11, -38], [-6, -38], [0, -29], [-7, -31]], SHIRT, OUTLINE, 1);
    poly(c, [[11, -38], [6, -38], [0, -29], [7, -31]], SHIRT, OUTLINE, 1);

    // 左胸圓形名牌(外圈是玩家代表色)
    ellipse(c, 9, -28, 4, 4, '#f4f1e4', badgeColor, 1.8);
    ellipse(c, 9, -28, 1.4, 1.1, '#7a9a4a');

    // 深灰短圍裙、口袋與筆
    poly(c, [[-14.5, -21], [14.5, -21], [15.5, -11], [-15.5, -11]], APRON, OUTLINE);
    c.strokeStyle = '#3f4042'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-12, -14.5); c.lineTo(-3, -14.5); c.stroke();
    box(c, -10, -18, 1.6, 4, 0.5, '#f2efe8'); box(c, -7, -18, 1.6, 4, 0.5, '#c23a3a');

    // 酒紅腰帶與垂下的綁結
    box(c, -15, -22.5, 30, 4, 1, SASH, OUTLINE, 1);
    poly(c, [[5, -20], [3, -10], [7, -11], [8, -20]], SASH, OUTLINE, 0.8);
    poly(c, [[8, -20], [10, -8.5], [13, -10], [11, -20]], SASH, OUTLINE, 0.8);
    ellipse(c, 8, -20.5, 3, 2.6, SASH, OUTLINE, 0.8);
  }

  function backHair(c, style, hair) {
    if (style === 'buns') { ellipse(c, -23, -70, 10, 11, hair, OUTLINE); ellipse(c, 23, -70, 10, 11, hair, OUTLINE); }
    if (style === 'wavy') box(c, -25, -74, 50, 38, 18, hair, OUTLINE);
    if (style === 'bob') box(c, -25, -76, 50, 36, 10, hair, OUTLINE);
    if (style === 'pony') ellipse(c, 27, -58, 9, 19, hair, OUTLINE);
    if (style === 'curly') [[-21, -66], [21, -66], [-23, -54], [23, -54], [-19, -44], [19, -44]]
      .forEach(p => ellipse(c, p[0], p[1], 9, 9, hair, OUTLINE));
  }

  function frontHair(c, style, hair) {
    c.fillStyle = hair;
    c.beginPath(); c.arc(0, -60, 23, Math.PI, TAU);
    if (style === 'buns') [[15, -63], [7, -69], [-1, -61], [-9, -69], [-17, -60]].forEach(p => c.lineTo(p[0], p[1]));
    else if (style === 'short') c.quadraticCurveTo(2, -72, -23, -60);
    else if (style === 'wavy') { c.quadraticCurveTo(12, -66, -2, -70); c.quadraticCurveTo(-12, -62, -23, -54); }
    else if (style === 'bob') { c.lineTo(23, -63); c.lineTo(-23, -63); }
    else if (style === 'pony') c.quadraticCurveTo(-4, -70, -23, -56);
    else c.quadraticCurveTo(0, -74, -23, -60);
    c.fill();
    if (style === 'curly') [[-18, -70], [-7, -76], [7, -76], [18, -70]].forEach(p => ellipse(c, p[0], p[1], 8, 8, hair));
  }

  function accessory(c, look) {
    switch (look.acc) {
      case 'bobble':
        ellipse(c, 0, -87, 4, 4, '#ffd35a', OUTLINE, 1);
        blossom(c, 0, -80, 5, '#fff', '#e0467a'); break;
      case 'star': star(c, 14, -72, 8, '#ffd21f'); break;
      case 'flower': blossom(c, -19, -66, 9, '#e3263a', '#ffd35a'); break;
      case 'virgo': text(c, '♍\uFE0E', 13, -75, 13, '#ffd35a', OUTLINE); break;
      case 'ribbon':
        poly(c, [[16, -74], [5, -82], [5, -67]], '#ff5c8a', OUTLINE, 1);
        poly(c, [[16, -74], [27, -82], [27, -67]], '#ff5c8a', OUTLINE, 1);
        ellipse(c, 16, -74, 3.5, 3.5, '#ffd35a', OUTLINE, 1); break;
      case 'blossom': blossom(c, -14, -76, 7, '#ffd35a', '#c0272d'); break;
    }
  }

  // (x,y)=腳底中央;mood: happy / joy / sad
  Art.drawChar = function (c, key, x, y, s = 1, mood = 'happy') {
    const ch = CHARS[key], look = ch.look;
    const col = ch.color, hair = look.hair, skin = look.skin || SKIN;
    const style = STYLE_KEYS.includes(look.style) ? look.style : 'short';
    c.save(); c.translate(x, y); c.scale(s, s);
    ellipse(c, 0, 0, 20, 6, 'rgba(0,0,0,.25)');

    backHair(c, style, hair);

    uniform(c, skin, col);

    // 頭與前髮
    ellipse(c, 0, -57, 22, 21, skin, OUTLINE);
    frontHair(c, style, hair);

    // 五官
    const eye = (ex, wink) => {
      if (mood === 'joy' || wink) {
        c.strokeStyle = OUTLINE; c.lineWidth = 2;
        c.beginPath(); c.arc(ex, -52, 4, Math.PI, TAU); c.stroke();
      } else {
        ellipse(c, ex, -53, 3.2, 4.4, '#35180f');
        ellipse(c, ex + 1, -55, 1.2, 1.5, '#fff');
      }
    };
    eye(-8); eye(8, look.wink && mood === 'happy');
    ellipse(c, -13, -46, 4, 2.6, 'rgba(240,90,90,.45)'); ellipse(c, 13, -46, 4, 2.6, 'rgba(240,90,90,.45)');
    c.strokeStyle = OUTLINE; c.lineWidth = 1.8; c.beginPath();
    if (mood === 'sad') c.arc(0, -40, 5, Math.PI * 1.15, Math.PI * 1.85);
    else c.arc(0, -47, 5, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    if (mood === 'sad') ellipse(c, 16, -50, 2.5, 4, '#7cc7ff', OUTLINE, 0.8);

    // 配件
    if (look.acc === 'band') box(c, -22, -73, 44, 7, 3, col, OUTLINE, 1);
    accessory(c, look);
    if (look.watch) ellipse(c, 17, -18, 4, 2.5, '#ffd21f', OUTLINE, 1);
    if (look.clipboard) {
      box(c, 14, -30, 14, 18, 2, '#c99a5b', OUTLINE, 1);
      box(c, 16, -27, 10, 13, 1, '#fff');
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
      [-24, -21, -18].forEach(yy => { c.moveTo(18, yy); c.lineTo(24, yy); }); c.stroke();
    }
    if (look.glasses) {
      c.strokeStyle = '#1d1d28'; c.lineWidth = 1.8;
      c.beginPath(); c.roundRect(-15, -59, 13, 12, 4); c.roundRect(2, -59, 13, 12, 4);
      c.moveTo(-2, -54); c.lineTo(2, -54); c.stroke();
    }
    c.restore();
  };
})();

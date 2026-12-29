/* 行銷部角色:阿默制服(米白襯衫、酒紅圍裙、梅花徽章),皆為程式繪製 */
'use strict';

(() => {
  const { ellipse, box, poly, text, blossom } = Art;
  const TAU = Math.PI * 2;
  const OUTLINE = '#4a2418', SKIN = '#ffd9b8', UNIFORM = '#8e2430', SHIRT = '#fff4e2';
  const HAIR = { yaya: '#7a3b22', xing: '#3a2a20', mama: '#231a16', yuyu: '#2b2030', fen: '#4a2a1a' };

  function star(c, x, y, r, fill) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    poly(c, pts, fill, OUTLINE, 1);
  }

  function cap(c, cx, cy, r) {
    c.beginPath(); c.arc(cx, cy, r, Math.PI, TAU); c.closePath();
    c.fillStyle = UNIFORM; c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.5; c.stroke();
  }

  // (x,y)=腳底中央;mood: happy / joy / sad
  Art.drawChar = function (c, key, x, y, s = 1, mood = 'happy') {
    const col = CHARS[key].color, hair = HAIR[key];
    c.save(); c.translate(x, y); c.scale(s, s);
    ellipse(c, 0, 0, 20, 6, 'rgba(0,0,0,.25)');

    // 後髮
    if (key === 'yaya') { ellipse(c, -23, -70, 10, 11, hair, OUTLINE); ellipse(c, 23, -70, 10, 11, hair, OUTLINE); }
    if (key === 'mama') box(c, -25, -74, 50, 38, 18, hair, OUTLINE);
    if (key === 'yuyu') box(c, -25, -76, 50, 36, 10, hair, OUTLINE);
    if (key === 'fen') ellipse(c, 27, -58, 9, 19, hair, OUTLINE);

    // 腿與鞋
    box(c, -11, -14, 9, 12, 2, '#5a3a32', OUTLINE); box(c, 2, -14, 9, 12, 2, '#5a3a32', OUTLINE);
    const shoe = key === 'fen' ? '#fff' : '#3a211c';
    ellipse(c, -7, -2, 8, 4, shoe, OUTLINE, 1); ellipse(c, 7, -2, 8, 4, shoe, OUTLINE, 1);

    // 手臂
    box(c, -22, -34, 10, 20, 5, SHIRT, OUTLINE); box(c, 12, -34, 10, 20, 5, SHIRT, OUTLINE);
    ellipse(c, -17, -13, 4.5, 4.5, SKIN, OUTLINE, 1); ellipse(c, 17, -13, 4.5, 4.5, SKIN, OUTLINE, 1);

    // 制服
    box(c, -15, -38, 30, 28, 8, SHIRT, OUTLINE);
    poly(c, [[-9, -31], [9, -31], [14, -9], [-14, -9]], UNIFORM, OUTLINE);
    c.strokeStyle = UNIFORM; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(-9, -31); c.lineTo(-7, -38); c.moveTo(9, -31); c.lineTo(7, -38); c.stroke();
    blossom(c, 0, -24, 5, '#ffd35a', '#c0272d');
    text(c, 'Amo', 0, -15, 7, '#fff4e2');
    poly(c, [[-9, -38], [9, -38], [0, -30]], col, OUTLINE, 1);   // 領巾(代表色)

    // 頭與前髮
    ellipse(c, 0, -57, 22, 21, SKIN, OUTLINE);
    c.fillStyle = hair;
    c.beginPath(); c.arc(0, -60, 23, Math.PI, TAU);
    if (key === 'yaya') { [[15, -63], [7, -69], [-1, -61], [-9, -69], [-17, -60]].forEach(p => c.lineTo(p[0], p[1])); }
    else if (key === 'xing') c.quadraticCurveTo(2, -72, -23, -60);
    else if (key === 'mama') { c.quadraticCurveTo(12, -66, -2, -70); c.quadraticCurveTo(-12, -62, -23, -54); }
    else if (key === 'yuyu') { c.lineTo(23, -63); c.lineTo(-23, -63); }
    else c.quadraticCurveTo(-4, -70, -23, -56);
    c.fill();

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
    eye(-8); eye(8, key === 'yaya' && mood === 'happy');
    ellipse(c, -13, -46, 4, 2.6, 'rgba(240,90,90,.45)'); ellipse(c, 13, -46, 4, 2.6, 'rgba(240,90,90,.45)');
    c.strokeStyle = OUTLINE; c.lineWidth = 1.8; c.beginPath();
    if (mood === 'sad') c.arc(0, -40, 5, Math.PI * 1.15, Math.PI * 1.85);
    else c.arc(0, -47, 5, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    if (mood === 'sad') ellipse(c, 16, -50, 2.5, 4, '#7cc7ff', OUTLINE, 0.8);

    // 個人特徵與帽子
    if (key === 'yaya') {
      cap(c, 0, -73, 15);
      ellipse(c, 0, -89, 4, 4, '#ffd35a', OUTLINE, 1);
      blossom(c, 0, -80, 5, '#fff', '#e0467a');
    } else if (key === 'xing') {
      cap(c, -1, -73, 18);
      star(c, 14, -72, 8, '#ffd21f');
      ellipse(c, 17, -18, 4, 2.5, '#ffd21f', OUTLINE, 1);       // 低調的金錶
    } else if (key === 'mama') {
      cap(c, 0, -73, 17);
      blossom(c, -19, -66, 9, '#e3263a', '#ffd35a');            // 大紅花髮飾
    } else if (key === 'yuyu') {
      cap(c, 0, -73, 17);
      text(c, '♍', 0, -81, 12, '#ffd35a');
      box(c, 14, -30, 14, 18, 2, '#c99a5b', OUTLINE, 1);        // 記事板
      box(c, 16, -27, 10, 13, 1, '#fff');
      c.strokeStyle = '#7656b8'; c.lineWidth = 1; c.beginPath();
      [-24, -21, -18].forEach(yy => { c.moveTo(18, yy); c.lineTo(24, yy); }); c.stroke();
    } else {
      box(c, -22, -73, 44, 7, 3, '#2f8f3a', OUTLINE, 1);        // 運動髮帶
      cap(c, 0, -74, 15);
      c.strokeStyle = '#1d1d28'; c.lineWidth = 1.8;
      c.beginPath(); c.roundRect(-15, -59, 13, 12, 4); c.roundRect(2, -59, 13, 12, 4);
      c.moveTo(-2, -54); c.lineTo(2, -54); c.stroke();
    }
    c.restore();
  };
})();

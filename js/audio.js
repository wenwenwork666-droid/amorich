/* Web Audio 合成:原創晶片音樂與音效,不需任何音檔 */
'use strict';

const Sound = (() => {
  let ac = null, musicTimer = null, step = 0, nextTime = 0;
  let musicOn = true, sfxOn = true;

  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function tone(freq, when, dur, type = 'square', vol = 0.06) {
    const a = ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    o.connect(g); g.connect(a.destination);
    o.start(when); o.stop(when + dur + 0.02);
  }

  function noise(when, dur, vol) {
    const a = ctx(); if (!a) return;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = a.createBufferSource(), g = a.createGain();
    g.gain.value = vol; src.buffer = buf; src.connect(g); g.connect(a.destination); src.start(when);
  }

  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  // 五聲音階原創旋律(0 = 休止)
  const LEAD = [
    74,0,76,79, 81,0,79,76, 74,76,74,71, 69,0,0,0,
    79,0,81,83, 86,0,83,81, 79,81,79,76, 74,0,0,0,
    83,83,81,0, 79,81,83,0, 86,83,81,79, 81,0,0,0,
    76,79,76,74, 71,74,76,0, 79,76,74,71, 74,0,0,0
  ];
  const BASS = [50,57,50,57, 47,54,47,54, 55,62,55,62, 57,64,57,64];

  function schedule() {
    const a = ctx(); if (!a) return;
    while (nextTime < a.currentTime + 0.4) {
      const n = LEAD[step % LEAD.length];
      if (n) tone(midi(n), nextTime, 0.17, 'square', 0.025);
      if (step % 2 === 0) tone(midi(BASS[(step / 4 | 0) % BASS.length] - (step % 4 ? 0 : 12)), nextTime, 0.2, 'triangle', 0.07);
      if (step % 4 === 2) noise(nextTime, 0.04, 0.03);
      nextTime += 0.19; step++;
    }
  }

  function startMusic() {
    if (!musicOn || musicTimer || !ctx()) return;
    nextTime = ac.currentTime + 0.05;
    musicTimer = setInterval(schedule, 120);
  }
  function stopMusic() { clearInterval(musicTimer); musicTimer = null; }

  function sfx(name) {
    if (!sfxOn) return;
    const a = ctx(); if (!a) return;
    const t = a.currentTime;
    const seq = (notes, gap, type, vol) => notes.forEach((n, i) => tone(midi(n), t + i * gap, gap * 1.6, type, vol));
    if (name === 'click') tone(900, t, 0.05, 'square', 0.05);
    else if (name === 'dice') for (let i = 0; i < 8; i++) noise(t + i * 0.07, 0.04, 0.12);
    else if (name === 'step') tone(420, t, 0.05, 'triangle', 0.09);
    else if (name === 'coin') seq([83, 88], 0.08, 'square', 0.06);
    else if (name === 'bad') seq([64, 60, 55], 0.14, 'sawtooth', 0.05);
    else if (name === 'good') seq([72, 76, 79, 84], 0.09, 'square', 0.05);
    else if (name === 'win') seq([72, 76, 79, 84, 79, 84, 88, 91], 0.15, 'square', 0.07);
    else if (name === 'bang') for (let i = 0; i < 6; i++) noise(t + i * 0.09 + Math.random() * 0.04, 0.08, 0.3);
  }

  return {
    sfx, startMusic, stopMusic,
    toggleMusic() { musicOn = !musicOn; musicOn ? startMusic() : stopMusic(); return musicOn; },
    toggleSfx() { sfxOn = !sfxOn; return sfxOn; }
  };
})();

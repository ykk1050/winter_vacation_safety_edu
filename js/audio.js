// 소리: 효과음은 mp3(Kenney, CC0), 배경음악은 코드로 만든 짧은 반복 가락.
const Store = {
  get(k, d) { try { const v = localStorage.getItem('winterSafety.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('winterSafety.' + k, JSON.stringify(v)); } catch { /* 저장이 막혀도 게임은 계속 */ } },
};
const Sound = (() => {
  const names = ['click', 'good', 'think', 'door', 'step', 'finish', 'book', 'pop'];
  const els = {};
  let ctx = null, musicGain = null, timer = 0, at = 0, step = 0;
  const vol = { music: Store.get('music', 35), sfx: Store.get('sfx', 80) };
  const tune = [72, 0, 76, 79, 0, 76, 74, 0, 69, 0, 72, 76, 0, 74, 72, 0];
  const bass = [48, 45, 41, 43];
  function note(midi, t, len, gain, type) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + len + 0.05);
  }
  function schedule() {
    while (at < ctx.currentTime + 0.4) {
      if (tune[step % 16]) note(tune[step % 16], at, 0.7, 0.12, 'sine');
      if (step % 4 === 0) note(bass[(step >> 2) % 4], at, 1.4, 0.14, 'triangle');
      at += 0.36; step++;
    }
  }
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      for (const n of names) { els[n] = new Audio(`sounds/${n}.mp3`); els[n].preload = 'auto';
        // 아이패드: 첫 터치 안에서 소리마다 한 번 조용히 틀어 두어야 나중에 저절로 나는 소리도 들린다
        const a = els[n]; a.muted = true; const pr = a.play(); if (pr) pr.then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); }
      if (AC) {
        ctx = new AC(); musicGain = ctx.createGain(); musicGain.connect(ctx.destination);
        musicGain.gain.value = vol.music / 100; at = ctx.currentTime + 0.1; timer = setInterval(schedule, 100);
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }
  function play(n) {
    const a = els[n];
    if (!a || !vol.sfx) return;
    a.muted = false; a.volume = vol.sfx / 100; a.currentTime = 0;
    a.play().catch(() => {});
  }
  // 되감기 소리: 올라가는 휘이잉과 빠른 똑딱
  function rewind() {
    if (!ctx || !vol.sfx) return;
    const t = ctx.currentTime, v = vol.sfx / 100;
    const beep = (from, to, at, len, gain, type) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
      o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
      g.gain.setValueAtTime(gain * v, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
      o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + len);
    };
    beep(180, 1400, t, 1.4, 0.12, 'sawtooth');
    for (let i = 0; i < 14; i++) beep(1600 - i * 40, 900, t + i * 0.1, 0.05, 0.14, 'square');
  }
  function ring() {
    if (!ctx || !vol.sfx) return;
    for (const start of [0, 1.1]) for (const f of [440, 480]) {
      const t = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; g.gain.setValueAtTime(0.08 * vol.sfx / 100, t); g.gain.setValueAtTime(0.001, t + 0.7);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.75);
    }
  }
  function set(kind, v) {
    vol[kind] = v; Store.set(kind, v);
    if (kind === 'music' && musicGain) musicGain.gain.value = v / 100;
  }
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  return { unlock, play, ring, rewind, set, vol };
})();

async () => {
  // 처음부터 끝까지 진행. 고르기마다 위험한 쪽을 먼저 한 번 고르고 되감기를 확인한다.
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (id) => document.getElementById(id);
  const tried = new Set();
  const log = { chapters: [], wrong: 0, stick: null };
  localStorage.clear(); localStorage.setItem('winterSafety.lowFx', 'true'); // 점검은 되감기를 짧게
  $('startBtn').click();
  const btn = $('actBtn');
  const ptr = (el, type, x = 0, y = 0) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  const end = Date.now() + 560000;
  log.stuck = []; log.wrongSpot = []; log.walked = 0;
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  // 순간이동하지 않고 실제 충돌 판정(World.move)으로 걸어간다
  function route(tx, tz) {
    const m = World.maps[World.current], [a, b, c, d] = m.bounds, S = 0.25, R = 0.36;
    const free = (x, z) => x >= a && x <= b && z >= c && z <= d && !m.walls.some(([x0, x1, z0, z1]) => x > x0 - R && x < x1 + R && z > z0 - R && z < z1 + R);
    const p = World.player.position, key = (i, j) => i + ',' + j, at = (i, j) => [p.x + i * S, p.z + j * S];
    const prev = new Map([['0,0', null]]), q = [[0, 0]];
    while (q.length && prev.size < 200000) {
      const [i, j] = q.shift(), [x, z] = at(i, j);
      if (Math.hypot(x - tx, z - tz) < 0.3) { const path = []; let k = key(i, j); while (k) { path.unshift(at(...k.split(',').map(Number))); k = prev.get(k); } return path; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const k = key(i + di, j + dj);
        if (!prev.has(k) && free(...at(i + di, j + dj))) { prev.set(k, key(i, j)); q.push([i + di, j + dj]); }
      }
    }
    return null;
  }
  async function walkTo(pend, tx, tz, straight) {
    const p = World.player.position;
    const path = straight ? [[tx, tz]] : route(tx, tz);
    if (!path) { log.stuck.push(`${World.current} ${tx},${tz} (길 없음)`); p.set(tx, 0, tz); return; }
    for (const [x, z] of path) {
      let guard = 0;
      while (G.pending === pend && Math.hypot(x - p.x, z - p.z) > 0.12) {
        const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), s = Math.min(0.22, d), x0 = p.x, z0 = p.z;
        World.move(dx / d * s, dz / d * s); log.walked += Math.hypot(p.x - x0, p.z - z0);
        await frame();
        if (Math.hypot(p.x - x0, p.z - z0) < 0.01 || ++guard > 400) { log.stuck.push(`${World.current} ${tx},${tz} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); p.set(tx, 0, tz); return; }
      }
      if (G.pending !== pend) return;
    }
  }
  let holding = false;
  while (!G.done && Date.now() < end) {
    await sleep(120);
    if (log.chapters[log.chapters.length - 1] !== G.chapter) log.chapters.push(G.chapter);
    if (!$('note').classList.contains('hidden')) { await sleep(500); log.note = $('note').innerText.includes('엄마가'); $('noteOk').click(); continue; }
    if (!$('peek').classList.contains('hidden')) { await sleep(550); log.peek = (log.peek || 0) + 1; $('peekOk').click(); continue; }
    if (!$('phone').classList.contains('hidden')) {
      const k = (v) => $('phone').querySelector(`[data-k="${v}"]`);
      if (!$('phone').querySelector('.keys').classList.contains('hidden')) { k('1').click(); k('1').click(); k('2').click(); k('call').click(); log.dial = 1; }
      await sleep(500); continue;
    }
    const dlg = !$('dialog').classList.contains('hidden');
    if (dlg) {
      holding = false;
      const opts = [...$('choices').children];
      if (opts.length) {
        await sleep(300);
        const key = $('line').textContent;
        const bad = opts.find((b) => b.dataset.ok === '0' && !tried.has(key + b.textContent));
        if (bad) { tried.add(key + bad.textContent); log.wrong++; bad.click(); } else opts.find((b) => b.dataset.ok === '1').click();
      } else { await sleep(180); $('next').click(); }
      continue;
    }
    const p = G.pending;
    if (!p) continue;
    const pos = World.player.position;
    if (['act', 'reach', 'walk'].includes(p.type) && World.zoomed) (log.stuckCamera ||= new Set()).add($('goalText').textContent);
    if (p.type === 'walk' && World.current === 'town' && !log.road && pos.x < 19) {
      const z0 = pos.z; for (let i = 0; i < 40; i++) World.move(0, 0.2); await sleep(150);
      log.road = { stopped: pos.z < 3, bubble: G.warnUntil > performance.now() }; pos.z = z0;
    }
    if (p.type === 'walk') {
      const s = p.spots.find((x) => !x.ok && !tried.has(x.label)) || p.spots.find((x) => x.ok);
      if (!s.ok) { tried.add(s.label); log.wrong++; }
      await walkTo(p, s.at[0], s.at[1], true);
      const hit = p.spots.find((q) => (q.zone ? q.zone(pos.x, pos.z) : Math.hypot(pos.x - q.at[0], pos.z - q.at[1]) < (q.r || 1)));
      if (hit && hit !== s) log.wrongSpot.push(`${s.label} 가려다 ${hit.label}`);
    } else if (p.type === 'reach') {
      await walkTo(p, p.at[0], p.at[1]);
    } else if (p.type === 'act') {
      // 첫 번째 행동은 조이스틱으로 실제 걸어 본다
      if (!log.stick) {
        const zone = $('stickZone'), x0 = pos.x, z0 = pos.z;
        ptr(zone, 'pointerdown', 150, 500); ptr(zone, 'pointermove', 150, 440); await sleep(500); ptr(zone, 'pointerup', 150, 440);
        const z1 = pos.z; await sleep(300);
        log.stick = { moved: +(z0 - z1).toFixed(2), stopped: Math.abs(pos.z - z1) < 0.05, x0 };
      }
      await walkTo(p, p.at[0], p.at[1]);
      await sleep(80); ptr(btn, 'pointerdown'); ptr(btn, 'pointerup');
    } else if (p.type === 'gesture') {
      // 첫 끌기는 실제 손가락처럼 끌어 본다
      if (!log.drag) {
        const g = $('grab'); ptr(g, 'pointerdown', 400, 300); for (let i = 1; i <= 6; i++) ptr(g, 'pointermove', 400 - i * 20, 300);
        await sleep(500); log.drag = G.pending === p ? '실패' : '성공'; if (G.pending === p) p.finish();
      } else p.finish();
      log.gestures = (log.gestures || 0) + 1; await sleep(350);
    } else if (p.type === 'rub') {
      // 손가락으로 문지르듯 좌우로 끈다
      const g = $('rub'); ptr(g, 'pointerdown', 400, 300);
      for (let i = 1; i <= 120 && G.pending === p; i++) { ptr(g, 'pointermove', i % 2 ? 460 : 400, 300); if (i % 10 === 0) await sleep(60); }
      if (G.pending === p) { log.rubFail = (log.rubFail || 0) + 1; p.finish(); }
      log.rubs = (log.rubs || 0) + 1; await sleep(350);
    }
  }
  const missing = Object.keys(RULES).filter((k) => !G.met.has(k));
  log.walked = Math.round(log.walked);
  log.stuckCamera = [...(log.stuckCamera || [])];
  return { done: !!G.done, chapter: G.chapter, ...log, met: G.met.size, total: Object.keys(RULES).length, missing, journal: G.journal.length, pending: G.pending && G.pending.type, goal: $('goalText').textContent };
}

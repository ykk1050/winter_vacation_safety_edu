(() => {
  const labels = $('labels'), arrow = $('arrow');
  const pool = [];
  let playing = false, lowFx = Store.get('lowFx', false), stepT = 0, last = performance.now();
  document.querySelectorAll('.ver').forEach((e) => { e.textContent = VERSION; });

  const show = (id, on) => $(id).classList.toggle('hidden', !on);
  const saved = () => Store.get('save', null);
  show('contBtn', !!(saved() && saved().ch > 0));
  show('certBtn', Cert.earned());
  $('certBtn').onclick = $('bookCert').onclick = () => Cert.open();

  async function start(from) {
    Story.abort();
    const run = G.run, data = from > 0 ? saved() : null;
    G.met = new Set(data ? data.met : []); G.journal = data ? data.journal : [];
    $('count').textContent = G.met.size;
    World.player.userData.mask.visible = false;
    Sound.unlock();
    show('title', false); show('hud', true); show('stickZone', true); show('actBtn', true);
    playing = true; G.paused = false;
    try {
      for (let i = from; i < CHAPTERS.length; i++) {
        G.chapter = i;
        Store.set('save', { ch: i, met: [...G.met], journal: G.journal });
        $('chapter').textContent = CHAPTERS[i].name;
        CHAPTERS[i].setup();
        Story.setGoal('');
        await CHAPTERS[i].run();
        Story.guard(run);
      }
      Store.set('save', null);
      Cert.earn(G.met.size);
      G.done = true;
      openBook(true);
    } catch (e) { if (!(e instanceof Abort)) throw e; }
  }

  function toTitle() {
    Story.abort(); playing = false; G.paused = false; G.done = false;
    ['pause', 'book', 'cert', 'hud', 'stickZone', 'actBtn', 'arrow', 'toast'].forEach((i) => show(i, false));
    show('title', true); show('contBtn', !!(saved() && saved().ch > 0)); show('certBtn', Cert.earned());
  }

  function openBook(end) {
    G.paused = true; Input.reset();
    const body = $('bookBody'); body.textContent = '';
    const add = (tag, text, cls, parent = body) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; parent.appendChild(e); return e; };
    if (end) add('p', `🎉 안전하게 하루를 마쳤어요! 안전 수칙 ${G.met.size} / ${Object.keys(RULES).length}개를 만났어요.`);
    if (end && G.journal.length) {
      const hard = G.journal.filter((j) => j.tries > 1);
      const box = add('div', '', 'think');
      add('p', hard.length ? `다시 생각해 본 장면: ${[...new Set(hard.map((j) => j.title))].join(', ')}` : '모든 장면에서 처음부터 안전한 선택을 했어요!', '', box);
      add('p', '💬 함께 이야기해 봐요 ① 오늘 가장 흔들렸던 순간은 언제였나요? 왜 흔들렸을까요?', '', box);
      add('p', '💬 ② 이번 방학에 내가 꼭 지킬 약속 한 가지를 골라 짝에게 말해 봐요.', '', box);
    }
    for (const [n, title] of CATEGORIES) {
      add('h3', `${n}. ${title}`);
      const ul = add('ul', '');
      for (const [id, text] of Object.entries(RULES)) if (id[0] === n) add('li', G.met.has(id) ? `✅ ${text}` : '⬜ 아직 만나지 못했어요', G.met.has(id) ? '' : 'no', ul);
    }
    $('bookClose').textContent = end ? '처음 화면으로' : '닫기';
    $('bookClose').onclick = () => { if (end) toTitle(); else { show('book', false); G.paused = false; } };
    show('bookCert', !!end);
    show('book', true); $('book').scrollTop = 0;
  }

  $('startBtn').onclick = () => start(0);
  $('contBtn').onclick = () => start(saved() ? saved().ch : 0);
  $('bookBtn').onclick = () => openBook(false);
  $('pauseBtn').onclick = () => { G.paused = true; Input.reset(); show('pause', true); };
  $('resumeBtn').onclick = () => { G.paused = false; show('pause', false); };
  $('homeBtn').onclick = toTitle;
  $('musicVol').value = Sound.vol.music; $('sfxVol').value = Sound.vol.sfx; $('lowFx').checked = lowFx;
  $('musicVol').oninput = (e) => Sound.set('music', +e.target.value);
  $('sfxVol').oninput = (e) => { Sound.set('sfx', +e.target.value); Sound.play('click'); };
  $('lowFx').onchange = (e) => { lowFx = e.target.checked; Store.set('lowFx', lowFx); };

  // 머리 위 이름표와 갈 곳 표시
  function drawLabels() {
    const list = [];
    if (playing && !G.paused && $('dialog').classList.contains('hidden')) {
      const p = G.pending;
      if (performance.now() < G.warnUntil) { const q = World.player.position; list.push([q.x, 2.7, q.z, '✋ 위험해! 이리로 가면 안 돼!', 'label warn']); }
      if (p && p.type === 'walk') p.spots.forEach((s) => list.push([s.at[0], 1.4, s.at[1], s.label, 'label']));
      if (p && p.type === 'act') list.push([p.at[0], 2, p.at[1], p.label, 'label']);
      for (const [name, n] of Object.entries(World.npcs)) if (n.visible) list.push([n.position.x, 2.3 * n.scale.y, n.position.z, ({ 낯선사람: '낯선 어른', 동생: '콩이', 어른: '도윤 아빠', 아저씨: '가게 아저씨' })[name] || name, 'label name']);
    }
    while (pool.length < list.length) pool.push(labels.appendChild(document.createElement('div')));
    pool.forEach((el, i) => {
      const it = list[i];
      if (!it) { el.style.display = 'none'; return; }
      const s = World.project(it[0], it[1], it[2]);
      const out = it[4] !== 'label' && (s.x < 0 || s.x > innerWidth || s.y < 0 || s.y > innerHeight);
      el.style.display = s.front && !out ? '' : 'none'; el.className = it[4]; el.textContent = it[3];
      const half = el.offsetWidth / 2 + 6;
      el.style.left = `${Math.max(half, Math.min(innerWidth - half, s.x))}px`; el.style.top = `${Math.max(110, Math.min(innerHeight - 20, s.y))}px`;
    });
    // 화면 밖의 목표는 가장자리 화살표로
    const p = G.pending;
    let on = false;
    if (playing && !G.paused && p && (p.type === 'act' || p.type === 'reach') && $('dialog').classList.contains('hidden')) {
      const s = World.project(p.at[0], 0.5, p.at[1]);
      if (!s.front || s.x < 30 || s.x > innerWidth - 30 || s.y < 100 || s.y > innerHeight - 30) {
        on = true;
        const x = Math.max(50, Math.min(innerWidth - 50, s.x)), y = Math.max(130, Math.min(innerHeight - 190, s.y));
        arrow.style.left = `${x}px`; arrow.style.top = `${y}px`;
        arrow.style.transform = `rotate(${Math.atan2(s.y - innerHeight / 2, s.x - innerWidth / 2)}rad)`;
      }
    }
    show('arrow', on);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let moving = false;
    if (playing && !G.paused) {
      if ($('dialog').classList.contains('hidden') && G.pending && G.pending.type !== 'rub' && G.pending.type !== 'gesture') {
        const m = Input.move(), len = Math.hypot(m.x, m.y);
        if (len > 0) {
          const k = 4.6 * dt / Math.max(1, len);
          World.move(m.x * k, m.y * k);
          World.player.rotation.y = Math.atan2(m.x, m.y);
          moving = true;
          stepT += dt; if (stepT > 0.36) { stepT = 0; Sound.play('step'); }
        }
      }
      Story.tick(dt);
    }
    World.walk(World.player, moving, dt);
    if (!G.paused) World.update(dt, lowFx, G.pending && G.pending.type === 'walk' ? G.pending.spots : null);
    drawLabels();
    requestAnimationFrame(loop);
  }

  G.start = start;
  World.setTime('noon'); World.setMap('town', 4, 1);
  requestAnimationFrame(loop);
})();

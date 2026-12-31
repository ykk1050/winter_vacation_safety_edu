// 이야기 진행 도구: 대화, 고르기, 걸어서 고르기, 다가가서 행동하기, 안전 수첩.
const $ = (id) => document.getElementById(id);
const G = { met: new Set(), journal: [], pending: null, run: 0, paused: false, warnUntil: 0, blocked: 0 };
class Abort extends Error {}

const Input = (() => {
  const zone = $('stickZone'), base = $('stickBase'), knob = $('stickKnob'), btn = $('actBtn');
  const v = { x: 0, y: 0 }, keys = new Set();
  let id = null, origin = null, held = false, pressed = false;
  function reset() { id = null; v.x = v.y = 0; held = false; keys.clear(); base.style.left = base.style.top = ''; knob.style.transform = ''; }
  function drag(e) {
    if (e.pointerId !== id) return;
    let dx = e.clientX - origin.x, dy = e.clientY - origin.y;
    const len = Math.hypot(dx, dy);
    if (len > 55) { dx *= 55 / len; dy *= 55 / len; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    v.x = len < 9 ? 0 : dx / 55; v.y = len < 9 ? 0 : dy / 55;
  }
  zone.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    e.preventDefault(); id = e.pointerId; origin = { x: e.clientX, y: e.clientY };
    const r = zone.getBoundingClientRect();
    base.style.left = `${e.clientX - r.left}px`; base.style.top = `${e.clientY - r.top}px`;
  });
  addEventListener('pointermove', drag);
  const up = (e) => { if (e.pointerId === id) { id = null; v.x = v.y = 0; base.style.left = base.style.top = ''; knob.style.transform = ''; } held = e.target === zone ? held : false; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); held = true; pressed = true; });
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return; // 이름 쓰는 중
    keys.add(e.code);
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
      if (!$('dialog').classList.contains('hidden')) { if (!$('next').classList.contains('hidden')) { e.preventDefault(); $('next').click(); } }
      else if (!$('note').classList.contains('hidden')) { e.preventDefault(); $('noteOk').click(); }
      else if (!$('peek').classList.contains('hidden')) { e.preventDefault(); $('peekOk').click(); }
      else { e.preventDefault(); pressed = true; }
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', reset);
  addEventListener('contextmenu', (e) => { if (e.target.id !== 'certImg') e.preventDefault(); }); // 인증서는 길게 눌러 저장
  return {
    reset,
    move() {
      const kx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const ky = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      return kx || ky ? { x: kx, y: ky } : v;
    },
    holding: () => held || keys.has('Space') || keys.has('Enter'),
    take() { const p = pressed; pressed = false; return p; },
  };
})();

const UI = (() => {
  const dialog = $('dialog'), who = $('who'), line = $('line'), choices = $('choices'), next = $('next');
  let toastT = 0;
  function open() {
    Input.reset(); dialog.classList.remove('hidden');
    $('stickZone').classList.add('hidden'); $('actBtn').classList.add('hidden');
    requestAnimationFrame(() => World.setShift(Math.min(0.24, dialog.offsetHeight / innerHeight / 2)));
  }
  function close() {
    dialog.classList.add('hidden'); World.setShift(0);
    $('stickZone').classList.remove('hidden'); $('actBtn').classList.remove('hidden');
  }
  function toast(text) {
    const t = $('toast'); t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 2600);
  }
  return { open, close, toast, who, line, choices, next, dialog };
})();

const Story = (() => {
  // 게임을 처음 화면으로 돌리면 예전 진행은 여기서 멈춘다.
  function guard(run) { if (run !== G.run) throw new Abort(); }

  function say(name, text) {
    const run = G.run;
    return new Promise((res, rej) => {
      UI.who.textContent = name; UI.line.textContent = text; UI.choices.textContent = '';
      UI.next.classList.remove('hidden'); UI.open(); UI.dialog.scrollTop = 0;
      const fairy = name === FAIRY;
      UI.dialog.classList.toggle('fairy', fairy); $('fairy').classList.toggle('hidden', !fairy);
      UI.next.textContent = fairy ? '⏪ 시간 되감기' : '다음 ▶';
      if (fairy) requestAnimationFrame(() => { $('fairy').style.top = `${Math.max(70, innerHeight - UI.dialog.offsetHeight - 118)}px`; });
      const speaker = World.npcs[WHO[name]];
      const was = speaker ? speaker.userData.pose : null;
      if (speaker && !was) speaker.userData.pose = 'talk';
      let ready = false; setTimeout(() => { ready = true; }, 250);
      UI.next.onclick = () => { if (!ready) return; Sound.play('click'); UI.next.onclick = null; $('fairy').classList.add('hidden'); UI.dialog.classList.remove('fairy'); if (speaker && !was && speaker.userData.pose === 'talk') speaker.userData.pose = null; UI.close(); run === G.run ? res() : rej(new Abort()); };
    });
  }
  // 손에 든 종이 쪽지
  function note({ to, lines, from }) {
    const run = G.run, el = $('note'), ok = $('noteOk');
    return new Promise((res, rej) => {
      Input.reset();
      el.querySelector('.to').textContent = to; el.querySelector('.from').textContent = from;
      const body = el.querySelector('.body'); body.textContent = '';
      lines.forEach((t) => { body.appendChild(document.createElement('p')).textContent = t; });
      el.classList.remove('hidden'); el.scrollTop = 0;
      $('stickZone').classList.add('hidden'); $('actBtn').classList.add('hidden');
      Sound.play('book');
      let ready = false; setTimeout(() => { ready = true; }, 450);
      ok.onclick = () => { if (!ready) return; ok.onclick = null; Sound.play('click'); closeNote(); run === G.run ? res() : rej(new Abort()); };
    });
  }
  // 물건을 크게 보여 주기
  function peek({ title, picture, caption }) {
    const run = G.run, el = $('peek'), ok = $('peekOk');
    return new Promise((res, rej) => {
      Input.reset();
      el.querySelector('h3').textContent = title; el.querySelector('.pic').innerHTML = picture; el.querySelector('p').textContent = caption;
      el.classList.remove('hidden'); el.scrollTop = 0;
      $('stickZone').classList.add('hidden'); $('actBtn').classList.add('hidden');
      Sound.play('pop');
      let ready = false; setTimeout(() => { ready = true; }, 450);
      ok.onclick = () => {
        if (!ready) return; ok.onclick = null; Sound.play('click');
        el.classList.add('hidden'); $('stickZone').classList.remove('hidden'); $('actBtn').classList.remove('hidden');
        run === G.run ? res() : rej(new Abort());
      };
    });
  }
  // 게임 속 전화: 번호를 직접 누르고 통화 버튼 누르기
  function dial(number) {
    const run = G.run, el = $('phone'), num = el.querySelector('.screen-num'), hint = el.querySelector('.hint');
    const keys = el.querySelector('.keys'), calling = el.querySelector('.calling');
    return new Promise((res, rej) => {
      Input.reset(); setGoal(`전화기에 ${number}를 누르고 통화 버튼`);
      let typed = '';
      num.textContent = ''; hint.textContent = '경찰에 신고하는 번호를 눌러요';
      keys.classList.remove('hidden'); num.classList.remove('hidden'); calling.classList.add('hidden'); el.classList.remove('hidden');
      $('stickZone').classList.add('hidden'); $('actBtn').classList.add('hidden');
      keys.onclick = (ev) => {
        const b = ev.target.closest('button'); if (!b) return;
        const k = b.dataset.k;
        if (k === 'del') typed = typed.slice(0, -1);
        else if (k !== 'call') { if (typed.length < 11) typed += k; }
        else if (typed !== number) { typed = ''; Sound.play('think'); hint.textContent = '경찰 신고는 112! 다시 눌러 봐요'; }
        else {
          keys.onclick = null; hint.textContent = '';
          keys.classList.add('hidden'); num.classList.add('hidden'); calling.classList.remove('hidden');
          calling.querySelector('em').textContent = '전화 거는 중…'; Sound.ring();
          World.tween(2.2, () => {}).then(() => {
            calling.querySelector('em').textContent = '연결됐어요'; Sound.play('good');
            return World.tween(0.8, () => {});
          }).then(() => { el.classList.add('hidden'); $('stickZone').classList.remove('hidden'); $('actBtn').classList.remove('hidden'); setGoal(''); run === G.run ? res() : rej(new Abort()); }, rej);
          return;
        }
        Sound.play('click'); num.textContent = typed;
      };
    });
  }
  function closeNote() {
    $('note').classList.add('hidden');
    $('stickZone').classList.remove('hidden'); $('actBtn').classList.remove('hidden');
  }
  // 손가락으로 끌거나 눌러서 직접 하기. at: 3D 위치, dir: 끄는 방향(화면), move(0~1): 물건 움직임
  function gesture({ label, at, dir = null, move = () => {}, pose = 'reach' }) {
    const run = G.run, el = $('grab');
    setGoal(dir ? `${label} — 동그라미를 ${dir[0] > 0.5 ? '오른쪽' : dir[0] < -0.5 ? '왼쪽' : dir[1] > 0 ? '아래' : '위'}으로 끌어요` : `${label} — 동그라미를 눌러요`);
    return new Promise((res, rej) => {
      Input.reset(); $('stickZone').classList.add('hidden'); $('actBtn').classList.add('hidden');
      World.player.userData.pose = pose;
      let id = null, x0 = 0, y0 = 0, k = 0, done = false;
      const set = (v) => { k = Math.max(0, Math.min(1, v)); move(k); el.style.setProperty('--dx', dir ? `${dir[0] * k * 90}px` : '0px'); el.style.setProperty('--dy', dir ? `${dir[1] * k * 90}px` : '0px'); };
      const off = () => { el.classList.add('hidden'); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = null; };
      const finish = () => {
        if (done) return; done = true; off(); G.pending = null;
        const from = k; Sound.play('pop');
        World.tween(0.25, (t) => move(from + (1 - from) * t)).then(() => {
          World.player.userData.pose = null; setGoal(''); $('stickZone').classList.remove('hidden'); $('actBtn').classList.remove('hidden');
          run === G.run ? res() : rej(new Abort());
        }, rej);
      };
      el.onpointerdown = (ev) => { ev.preventDefault(); id = ev.pointerId; x0 = ev.clientX; y0 = ev.clientY; try { el.setPointerCapture(id); } catch { /* 가짜 터치 */ } if (!dir) finish(); };
      el.onpointermove = (ev) => { if (ev.pointerId !== id || !dir) return; set(((ev.clientX - x0) * dir[0] + (ev.clientY - y0) * dir[1]) / 90); if (k >= 1) finish(); };
      el.onpointerup = el.onpointercancel = () => { id = null; if (!done) set(0); };
      set(0);
      el.style.setProperty('--ax', dir ? `${dir[0] * 40}px` : '0px'); el.style.setProperty('--ay', dir ? `${dir[1] * 40}px` : '0px');
      el.querySelector('b').textContent = label;
      el.querySelector('i').textContent = dir ? (dir[0] > 0.5 ? '➜' : dir[0] < -0.5 ? '⬅' : dir[1] > 0 ? '⬇' : '⬆') : '';
      el.classList.remove('hidden');
      G.pending = { type: 'gesture', at, label, run, finish, off, el, rej };
    });
  }
  const WHO = { 콩이: '동생', 도윤: '도윤', 하린: '하린', 서준: '서준', '동네 형 서준': '서준', '낯선 어른': '낯선사람', '도윤 아빠': '어른', 할머니: '할머니', 엄마: '엄마' };
  async function talk(...lines) { for (const [n, t] of lines) await say(n, t); }

  function pick(name, question, opts) {
    const run = G.run;
    return new Promise((res, rej) => {
      UI.who.textContent = name; UI.line.textContent = question; UI.choices.textContent = '';
      UI.next.classList.add('hidden');
      let ready = false; setTimeout(() => { ready = true; }, 350);
      opts.map((o) => [Math.random(), o]).sort((a, b) => a[0] - b[0]).forEach(([, o]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = o.t; b.dataset.ok = o.ok ? '1' : '0';
        b.onclick = () => { if (!ready) return; Sound.play('click'); UI.close(); run === G.run ? res(o) : rej(new Abort()); };
        UI.choices.appendChild(b);
      });
      UI.open(); UI.dialog.scrollTop = 0;
    });
  }

  function meet(...ids) {
    const fresh = ids.filter((i) => !G.met.has(i));
    if (!fresh.length) return;
    fresh.forEach((i) => G.met.add(i));
    $('count').textContent = G.met.size;
    Sound.play('book');
    UI.toast(`📒 수첩에 적었어요: ${RULES[fresh[0]]}${fresh.length > 1 ? ` 외 ${fresh.length - 1}개` : ''}`);
  }

  const FAIRY = '❄ 눈꽃 요정 포롱이';
  const calls = ['멈춰! 내가 시간을 꽁꽁 얼렸어.', '앗, 잠깐만! 이대로 두면 안 되겠어.', '똑딱, 시간 정지! 같이 생각해 보자.', '휴, 큰일 날 뻔했네!'];
  let called = 0;
  // 잘못된 선택 뒤: 흔들림 → 무슨 일인지 → 요정의 질문 → 거꾸로 재생
  async function goBack(result, hint) {
    const view = $('view'), calm = Store.get('lowFx', false);
    if (!calm) { view.classList.remove('shake'); void view.offsetWidth; view.classList.add('shake'); }
    await say('✋ 그랬더니…', result);
    $('frost').classList.remove('hidden');
    await say(FAIRY, `${calls[called++ % calls.length]}\n${hint}`);
    $('stickZone').classList.add('hidden'); $('actBtn').classList.add('hidden');
    $('rewind').classList.remove('hidden'); view.classList.add('rewinding'); Sound.rewind();
    await World.rewind(calm ? 0.5 : 1.5);
    clearBack(); $('stickZone').classList.remove('hidden'); $('actBtn').classList.remove('hidden');
  }
  function clearBack() { $('rewind').classList.add('hidden'); $('frost').classList.add('hidden'); $('fairy').classList.add('hidden'); UI.dialog.classList.remove('fairy'); $('view').classList.remove('rewinding', 'shake'); }

  // 위험한 선택 → 이어지는 이야기 → 생각할 질문 → 고르기 직전으로 되감기
  async function decide({ title, who = '나', q, opts, rules = [] }) {
    let tries = 0;
    for (;;) {
      const o = await pick(who, q, opts);
      tries++;
      if (o.ok) {
        Sound.play('good');
        if (o.run) await o.run();
        if (o.then) await say(o.who || '나', o.then);
        G.journal.push({ title, choice: o.t, tries }); meet(...rules);
        return;
      }
      Sound.play('think');
      World.record();
      if (o.run) await o.run();
      await goBack(o.then, o.hint);
      if (o.undo) o.undo();
    }
  }

  function setGoal(text) { $('goalText').textContent = text; }

  // 표시한 곳까지 걸어가서 버튼 누르기
  function act({ at, label, goal, r = 1.5 }) {
    World.closeup();
    setGoal(goal || label);
    return new Promise((res, rej) => {
      World.clearRings(); World.ring(at[0], at[1], 0.8, 0xff9d2e);
      Input.take();
      G.pending = { type: 'act', at, r, label, run: G.run, res: () => { G.pending = null; World.clearRings(); Sound.play('pop'); res(); }, rej };
    });
  }
  // 걸어서 어떤 곳에 닿기 (버튼 없음)
  function reach({ at, goal, r = 1.3 }) {
    World.closeup();
    setGoal(goal);
    return new Promise((res, rej) => {
      World.clearRings(); World.ring(at[0], at[1], r * 0.8, 0xff9d2e);
      G.pending = { type: 'reach', at, r, run: G.run, res: () => { G.pending = null; World.clearRings(); res(); }, rej };
    });
  }
  // 버튼을 누르고 있기 (손 씻기 30초, 환기 10분 등)
  // 문지르기: 동그라미 안에서 손가락을 이리저리 움직인 거리만큼 진행된다
  function rub({ label, goal, at, length = 1500, total = 0, unit = '', stages = [], onRub }) {
    const run = G.run, el = $('rub'), name = el.querySelector('b'), me = World.player.userData;
    setGoal(goal);
    return new Promise((res, rej) => {
      Input.reset(); $('stickZone').classList.add('hidden'); $('actBtn').classList.add('hidden');
      let id = null, x = 0, y = 0, moved = 0, beat = 0, done = false, rest = 0;
      const show = () => {
        const k = Math.min(1, moved / length);
        el.style.setProperty('--p', `${k * 360}deg`);
        name.textContent = stages.length ? stages[Math.min(stages.length - 1, Math.floor(k * stages.length))] : label;
        if (total) setGoal(`${goal} — ${Math.floor(k * total)}${unit} / ${total}${unit}`);
      };
      const off = () => { clearTimeout(rest); el.classList.add('hidden'); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = null; };
      const finish = () => {
        if (done) return; done = true; off(); G.pending = null; me.pose = null; Sound.play('good'); setGoal('');
        $('stickZone').classList.remove('hidden'); $('actBtn').classList.remove('hidden');
        run === G.run ? res() : rej(new Abort());
      };
      el.onpointerdown = (ev) => { ev.preventDefault(); id = ev.pointerId; x = ev.clientX; y = ev.clientY; try { el.setPointerCapture(id); } catch { /* 가짜 터치 */ } };
      el.onpointermove = (ev) => {
        if (ev.pointerId !== id) return;
        const d = Math.min(80, Math.hypot(ev.clientX - x, ev.clientY - y)); x = ev.clientX; y = ev.clientY;
        if (!d) return;
        moved += d; beat += d; me.pose = 'scrub'; me.rub = (me.rub || 0) + d * 0.05;
        clearTimeout(rest); rest = setTimeout(() => { me.pose = 'reach'; }, 250);
        if (beat > 60) { beat = 0; if (onRub) onRub(); }
        show(); if (moved >= length) finish();
      };
      el.onpointerup = el.onpointercancel = () => { id = null; };
      me.pose = 'reach'; show(); el.classList.remove('hidden');
      G.pending = { type: 'rub', at, label, run, finish, off, el, rej };
    });
  }
  // 직접 걸어서 고르기: 갈 곳 여러 개, 또는 가면 안 되는 구역(zone)
  async function walkPick({ title, goal, spots, rules = [] }) {
    World.closeup();
    let tries = 0;
    const before = G.blocked;
    for (;;) {
      setGoal(goal);
      World.record();
      const o = await new Promise((res, rej) => {
        World.clearRings();
        spots.forEach((s) => World.ring(s.at[0], s.at[1], s.r || 1, 0x3b8cff));
        G.pending = { type: 'walk', spots, run: G.run, res: (s) => { G.pending = null; World.clearRings(); res(s); }, rej };
      });
      tries++;
      if (o.ok) {
        Sound.play('good');
        if (o.then) await say(o.who || '나', o.then);
        G.journal.push({ title, choice: o.label, tries: tries + (G.blocked > before ? 1 : 0) }); meet(...rules);
        return;
      }
      Sound.play('think');
      await goBack(o.then, o.hint);
    }
  }

  let roadSeen = 0;
  function tick(dt) {
    // 찻길로 가려 할 때: 말풍선과 소리
    const at = World.warnedAt;
    if (at && performance.now() - at < 150) {
      if (performance.now() > G.warnUntil) { Sound.play('think'); G.blocked++; }
      G.warnUntil = performance.now() + 1500;
    }
    const p = G.pending;
    const btn = $('actBtn'), fill = $('actFill'), text = $('actText');
    const pressed = Input.take();
    let near = false;
    fill.style.height = '0';
    if (p && UI.dialog.classList.contains('hidden')) {
      const pos = World.player.position;
      const d = (a) => Math.hypot(pos.x - a[0], pos.z - a[1]);
      if (p.type === 'act') {
        near = d(p.at) < p.r;
        if (near && pressed) p.res();
      } else if (p.type === 'reach') {
        if (d(p.at) < p.r) p.res();
      } else if (p.type === 'walk') {
        const s = p.spots.find((s) => (s.zone ? s.zone(pos.x, pos.z) : d(s.at) < (s.r || 1)));
        if (s) p.res(s);
      }
    }
    const cur = G.pending;
    if (cur && (cur.type === 'gesture' || cur.type === 'rub')) {
      const s = World.project(...cur.at), m = 80;
      cur.el.style.left = `${Math.max(m, Math.min(innerWidth - m, s.x))}px`;
      cur.el.style.top = `${Math.max(160, Math.min(innerHeight - m, s.y))}px`;
    }
    text.textContent = cur && cur.type === 'act' ? cur.label : '행동';
    btn.classList.toggle('off', !near);
  }

  function abort() {
    G.run++;
    const p = G.pending; G.pending = null;
    if (p) { if (p.off) p.off(); p.rej(new Abort()); }
    World.cancel(new Abort()); World.clearRings(); UI.close(); clearBack(); $('phone').classList.add('hidden'); $('note').classList.add('hidden'); $('peek').classList.add('hidden');
  }

  return { dial, say, peek, note, gesture, talk, pick, decide, act, reach, rub, walkPick, meet, tick, abort, setGoal, guard };
})();

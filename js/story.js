// 하루의 이야기. 각 장은 setup(무대 놓기)과 run(진행)으로 되어 있다.
const CHAPTERS = (() => {
  const { dial, say, peek, note, gesture, talk, decide, act, reach, rub, walkPick, meet, setGoal } = Story;
  const W = World;
  const P = () => W.player.position;
  const follow = (n) => { n.userData.follow = true; };
  const pondZone = (x, z) => ((x - 63) / 4.2) ** 2 + ((z - 2.4) / 3.2) ** 2 < 1;

  // ───── 인물과 물건 움직이기 ─────
  const pose = (name, p) => { const n = name === '나' ? W.player : W.npcs[name]; if (n) n.userData.pose = p; };
  const turn = (name, rad) => { (name === '나' ? W.player : W.npcs[name]).rotation.y = rad; };
  const stand = (x, z, face) => W.glide(W.player, [x, 0, z], 0.45).then(() => { W.player.rotation.y = face; });
  const kidGo = (...pts) => W.go('동생', pts);
  const item = (build) => { const g = new THREE.Group(); build(g); return g; };
  const phone = () => item((g) => { Props.rbox(g, 0x222831, 0.2, 0.34, 0.05, 0, 0, 0, 0.02); Props.box(g, 0x7fd0ff, 0.16, 0.25, 0.01, 0, 0.01, 0.031); });
  const sticks = () => item((g) => { for (let i = -1; i <= 1; i++) { const a = Props.cyl(g, 0xb9bec7, 0.014, 0.5, i * 0.07, 0.14, 0); a.rotation.z = -i * 0.2; Props.cyl(g, 0xe2b23b, 0.04, 0.24, i * 0.1, 0.36, 0).rotation.z = -i * 0.2; } });
  const bread = () => item((g) => { Props.rbox(g, 0xd89a4e, 0.3, 0.2, 0.18, 0, 0, 0, 0.08); });
  const ball = () => item((g) => { Props.ball(g, 0xffffff, 0.23, 0, 0, 0); for (const [x, y, z] of [[0, 0, 0.22], [0.16, 0.13, 0.1], [-0.16, 0.1, 0.11], [0.04, -0.18, 0.13], [0, 0.22, -0.02]]) Props.ball(g, 0x222831, 0.065, x, y, z); });
  const drop = (name, obj) => { obj.removeFromParent(); };
  // 오른손에 전화기를 들고 귀에 댄 채로 통화한다
  const holdPhone = () => { const ph = W.give(W.player, phone(), 0); ph.position.set(-0.05, -0.47, 0.02); ph.scale.setScalar(1.15); return ph; };
  const call = async (label, ...lines) => {
    W.closeup(P().x, P().z + 0.2, 5.4); W.player.rotation.y = 0.25;
    const ph = holdPhone(); pose('나', 'phone');
    await gesture({ label, at: [P().x, 0.9, P().z], pose: 'phone' });
    pose('나', 'phone'); await W.tween(0.8, () => {});
    await talk(...lines);
    pose('나', null); drop('나', ph); W.closeup();
  };
  // 끌어서 옮기기: obj를 to까지 (좌표는 obj의 부모 기준, at은 화면 손 모양 위치)
  const carry = (label, obj, to, dir, at, lift = 0.5) => {
    const from = obj.position.clone();
    return gesture({ label, at, dir, move: (k) => obj.position.set(from.x + (to[0] - from.x) * k, from.y + (to[1] - from.y) * k + Math.sin(k * Math.PI) * lift, from.z + (to[2] - from.z) * k) });
  };
  let homeSpots = null, basket = null, band = null;
  const RACK = [-3.45, -3.95], SAFE = [-5.05, -3.95]; // 빨래걸이: 난로 옆 → 안전한 자리
  // 환기: 탁한 공기는 창밖으로 빠지고 찬 새 공기가 들어오며 커튼이 살랑인다
  async function airOut(win) {
    const room = W.maps.home.g, curtains = win.children.slice(-2);
    const wisp = (color, from, to) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }));
      m.position.set(...from); room.add(m);
      const gone = () => { room.remove(m); m.geometry.dispose(); m.material.dispose(); };
      W.glide(m, to, 1.6, 0.4).then(gone, gone);
    };
    const r = (a) => (Math.random() - 0.5) * a;
    let next = 0;
    pose('나', 'cheer');
    await W.tween(6, (k) => {
      if (k > 0.2) pose('나', null);
      setGoal(k < 1 ? `환기 중… ${Math.max(1, Math.round(k * 10))}분` : '환기 끝!');
      curtains.forEach((c, i) => { c.rotation.z = k < 1 ? Math.sin(k * 40 + i * 2) * 0.09 : 0; });
      if (k * 36 < next || k >= 1) return;
      next++;
      wisp(0x9a9486, [1.4 + r(2.4), 0.6 + Math.random() * 1.2, -2.2 + r(1.6)], [1.7 + r(1.2), 1.7 + r(0.6), -4.9]);
      wisp(0x8fd8ff, [1.7 + r(1.2), 1.6 + r(0.6), -4.7], [1.4 + r(3), 0.5 + Math.random() * 1.0, -2.0 + r(1.8)]);
    });
    Sound.play('good'); setGoal('');
  }
  // 세면대 손 씻기: 거품은 흰 방울, 물은 파란 방울
  const BASIN = [-3.8, 0.95, 4];
  const foam = () => W.puff(-3.8, 0.95, 4, 0xffffff, 2, 0.7, 0.05);
  const water = () => W.puff(-3.8, 1.0, 4, 0x6fc4ff, 3, -0.3, 0.04);
  async function washHands(goal, total) {
    await gesture({ label: '수도꼭지 틀기', at: [-3.8, 1.15, 3.8] });
    water();
    await rub({ label: '비누 칠', goal, at: BASIN, length: total ? 4200 : 1800, total, unit: '초', stages: total ? ['손바닥 문지르기', '손등 문지르기', '손가락 사이', '손톱 밑까지'] : [], onRub: foam });
    await rub({ label: '물로 헹구기', goal: '문질러서 거품을 씻어 내요', at: BASIN, length: 900, onRub: water });
    await gesture({ label: '수도꼭지 잠그기', at: [-3.8, 1.15, 3.8] });
  }
  // 직접 들고 걸어가서 내려놓기: 물건을 누르면 다가가 들고, 놓을 곳을 누르면 안고 걸어간다
  async function haul(label, obj, dest, height) {
    const me = W.player, home = obj.parent, at = obj.getWorldPosition(new THREE.Vector3());
    await gesture({ label: `${label} 들기`, at: [at.x, at.y + 0.4, at.z], pose: null });
    await W.go('me', [[at.x - 0.85, at.z]], 3.5);
    me.rotation.y = Math.PI / 2; me.userData.pose = 'bend'; await W.tween(0.35, () => {});
    me.attach(obj); me.userData.pose = 'carry';
    obj.rotation.set(0, 0, 0);
    await W.glide(obj, [0, 0.78, 0.68], 0.45);
    W.ring(dest[0], dest[1], 0.6, 0xff9d2e);
    await gesture({ label: '여기에 내려놓기', at: [dest[0], 0.4, dest[1]], pose: 'carry' });
    me.userData.pose = 'carry';
    await W.go('me', [[dest[0], dest[1] - 0.95]], 2.6);
    me.rotation.y = 0; W.clearRings();
    me.userData.pose = 'bend'; home.attach(obj);
    await W.glide(obj, [dest[0] - home.position.x, height, dest[1] - home.position.z], 0.45);
    obj.rotation.set(0, 0, 0); Sound.play('pop');
    await W.tween(0.2, () => {}); me.userData.pose = null;
  }

  return [
    { // 1장
      name: '1장 · 방학 첫날 아침, 우리 집',
      setup() {
        W.clearNpcs(); W.setTime('morning'); W.setMap('home', -4, -1);
        W.npc('동생', -0.6, 2, -0.8);
        const p = W.maps.home.props; p.mat.userData.set(true); if (band) band.removeFromParent();
        p.heater(0); p.rack.visible = true; p.rack.position.set(RACK[0], 0, RACK[1]); p.boxes.visible = true; p.sparkler.visible = true; p.mess.visible = true; p.window.userData.set(false); p.tv.userData.power(true);
        if (!homeSpots) {
          homeSpots = [...p.boxes.children, ...p.mess.children].map((o) => [o, o.position.clone(), o.parent, o.rotation.clone()]);
          basket = Props.group(W.maps.home.g, 3.7, 0, 2.0); Props.cyl(basket, 0xc08a50, 0.42, 0.4, 0, 0.2, 0, 0.34); Props.cyl(basket, 0x6b4a2a, 0.36, 0.02, 0, 0.41, 0);
        }
        homeSpots.forEach(([o, v, parent, r]) => { parent.add(o); o.position.copy(v); o.rotation.copy(r); o.visible = true; });
      },
      async run() {
        const props = W.maps.home.props;
        await talk(
          ['나', '드디어 겨울방학 첫날! 오늘 저녁엔 할머니 생신 잔치가 있어.'],
          ['나', '어? 쪽지가 있네.'],
        );
        await note({
          to: '우리 강아지에게',
          lines: ['마트에 다녀올게.', '콩이랑 집 좀 살피고 있어 줘.', '다녀오면 케이크 심부름을 부탁할게.'],
          from: '엄마가 ♥',
        });
        await say('나', '좋아. 엄마 오시기 전에 집을 한번 둘러보자. 먼저 밤새 켜 둔 전기장판부터!');
        await act({ at: [-4.2, -1.8], label: '살펴보기', goal: '켜져 있는 전기장판 살피기' });
        W.closeup(-4.8, -2.0, 5.2);
        await stand(-3.6, -1.3, -Math.PI / 2);
        const smoke = () => { W.puff(-5, 0.3, -2.6, 0x777777, 18, 1.8, 0.2); return W.tween(1.4, () => {}); };
        await decide({
          title: '난방 기구', q: '전기장판이 아직 뜨끈뜨끈해. 곧 외출도 할 텐데 어떻게 할까?', rules: ['1a', '1b'],
          opts: [
            { t: '전원을 끄고 코드까지 뽑는다', ok: true, run: async () => {
              await gesture({ label: '전원 끄기', at: [-4.45, 0.35, -1.4], dir: [-1, 0], move: props.mat.userData.dial });
              await gesture({ label: '코드 뽑기', at: [-5.45, 0.35, -1.2], dir: [0, 1], move: props.mat.userData.pull });
              // 난로 옆으로 가서 손잡이를 돌려 끈다
              W.closeup(-2.9, -3.3, 5.4);
              await W.go('me', [[-1.4, -2.8], [-1.45, -3.95]], 3.5); W.player.rotation.y = -Math.PI / 2; W.player.userData.pose = 'reach';
              await gesture({ label: '난로 끄기', at: [-2.0, 1.12, -4.08], dir: [0, 1], move: props.heater });
              await W.tween(0.6, () => {});
              // 빨래걸이 끝을 두 손으로 잡고 뒷걸음질로 끌어 난로에서 멀리 옮긴다
              W.closeup(-4.6, -3.0, 5.6);
              await W.go('me', [[-1.4, -2.8], [-3.9, -3.0], [RACK[0] - 0.88, RACK[1]]], 3.8); W.player.rotation.y = Math.PI / 2; W.player.userData.pose = 'carry';
              await gesture({ label: '빨래걸이 끌어 옮기기', at: [RACK[0] - 0.43, 1.0, RACK[1]], dir: [-1, 0], pose: 'carry', move: (k) => {
                const x = RACK[0] + (SAFE[0] - RACK[0]) * k;
                if (props.rack.position.x !== x) W.player.userData.pushing = 0.15;
                props.rack.position.x = x; W.player.position.x = x - 0.88;
                props.rack.children.slice(3).forEach((cloth, n) => { cloth.rotation.x = Math.sin(k * 22 + n * 2) * 0.22 * (k < 1 ? 1 : 0); });
              } });
            }, then: '딸깍! 빨간 불이 꺼지고 코드도 뽑았어. 난로도 끄고, 옆에 있던 빨래걸이는 멀리 옮겼어.' },
            { t: '이불을 덮어 둔다. 이따 따뜻하게 눕게!', run: smoke, then: '한참 뒤… 이불 속에서 타는 냄새가 솔솔 나기 시작했어!', hint: '뜨거운 열이 이불 속에 갇히면 어디로 갈까요?' },
            { t: '온도만 조금 낮추고 둔다', run: smoke, then: '아무도 없는 방에서 장판은 계속 데워졌고, 바닥이 누렇게 그을렸어.', hint: '온도가 낮아도 "켜져 있는 것"은 같아요. 지켜볼 사람이 있나요?' },
          ],
        });
        await say('나', '전기장판 빨간 불이 꺼졌고, 콘센트에서 코드도 빠졌어.');
        W.closeup();
        await act({ at: [4.2, -2.9], label: '살펴보기', goal: '책상 위에 있는 것 살피기' });
        W.closeup(3.9, -3.5, 5);
        await kidGo([2.2, 0.7], [3.0, -2.4]);
        const stick = W.give(W.npcs['동생'], sticks());
        W.closeup(3.6, -2.4, 5.2); turn('나', -Math.PI / 2); pose('동생', 'offer');
        await talk(['콩이', '있잖아, 이거 불꽃 막대야! 성냥도 찾았어. 방 안에서 한 번만 켜 보자!']);
        await peek({ title: '콩이가 손에 든 것', picture: Pictures.fire, caption: '성냥불은 아주 뜨겁고, 불꽃 막대에서는 불똥이 사방으로 튀어요.' });
        await decide({
          title: '불 장난감', q: '콩이가 눈을 반짝이며 불꽃 막대와 성냥을 내밀어.', rules: ['1c'],
          opts: [
            { t: '"불이 날 수 있어." 받아서 어른께 드리기로 한다', ok: true, run: async () => {
              W.maps.home.g.attach(stick);
              await carry('받아 두기', stick, [4.2, 0.85, -3.7], [1, 0], [3.4, 1.0, -2.3]);
              stick.visible = false;
              const k = W.npcs['동생'].position;
              await gesture({ label: '야광 팔찌 채워 주기', at: [k.x, 0.9, k.z] });
              band = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 20), new THREE.MeshBasicMaterial({ color: 0x39ff88 }));
              band.rotation.x = Math.PI / 2; band.position.set(0, -0.32, 0); W.npcs['동생'].userData.arms[1].add(band);
              pose('동생', 'cheer'); W.puff(k.x, 1.0, k.z, 0x7dffb0, 8, 0.8, 0.08); await W.tween(1.2, () => {});
            }, then: '대신 콩이에게 야광 팔찌를 채워 줬더니 더 좋아하네!' },
            { t: '"딱 하나만이야." 같이 켠다', run: async () => { W.puff(3.4, 1.3, -2.5, 0xffb020, 26, 1.6, 0.08); W.puff(3.4, 1.0, -2.5, 0x777777, 10); pose('동생', 'sad'); await W.tween(1.4, () => {}); }, undo: () => pose('동생', 'offer'), then: '불똥이 커튼 쪽으로 튀었어! 간신히 껐지만 콩이가 깜짝 놀라 울음을 터뜨렸어.', hint: '방 안에는 불이 옮겨붙을 수 있는 것이 얼마나 있을까요?' },
          ],
        });
        W.closeup(); drop('동생', stick); stick.removeFromParent(); pose('동생', null);
        props.sparkler.visible = false;
        kidGo([2.2, 0.7], [1.6, 2.2]);
        await act({ at: [5.9, 1.6], label: '살펴보기', goal: '비상 탈출구 쪽 살피기' });
        W.closeup(6.6, 1.7, 5.5);
        await stand(5.6, 0.5, Math.PI / 2 - 0.5);
        await decide({
          title: '비상 탈출구', q: '택배 상자가 비상 탈출구 앞에 쌓여 있어. 불이 나면 우리 집은 어디로 나가지?', rules: ['1d'],
          opts: [
            { t: '상자를 옮기고, 콩이와 탈출하는 길을 함께 확인한다', ok: true, run: async () => {
              const [low, top, front] = props.boxes.children;
              W.closeup(5.9, 2.4, 7.5);
              await haul('위 상자', top, [6.4, 4.0], 0.3);
              await haul('앞 상자', front, [5.2, 4.0], 0.3);
              await haul('마지막 상자', low, [6.4, 3.0], 0.36);
              W.closeup();
              await kidGo([4.5, 2], [5.6, 1.7]); pose('동생', 'cheer');
            }, then: '"불이 나면 이 문! 현관! 몸을 낮추고 밖으로!" 콩이도 따라 말했어.' },
            { t: '비상구는 쓸 일이 없으니 창고처럼 써도 된다', then: '상상해 봤어. 연기 때문에 앞이 안 보이는데, 문 앞에 상자가 가득하다면…', hint: '급할 때 상자를 치울 시간이 있을까요?' },
          ],
        });
        W.closeup();
        pose('동생', null); kidGo([3.3, 3.2]);
        await act({ at: [2.3, 2.6], label: '정리하기', goal: '흩어진 물건 정리하기' });
        await stand(1.0, 2.7, Math.PI / 2 + 0.3); W.closeup(2.4, 2.1, 6);
        const toys = [...props.mess.children];
        for (let i = 0; i < 3; i++) {
          const pair = toys.slice(i * 2, i * 2 + 2), v = pair[0].position;
          const tx = props.mess.position.x + v.x, tz = props.mess.position.z + v.z;
          await gesture({ label: '바구니에 담기', at: [tx, 0.4, tz], pose: null });
          await W.go('me', [[tx - 0.75, tz]], 3.2); W.player.rotation.y = Math.PI / 2; W.player.userData.pose = 'bend';
          await W.tween(0.3, () => {});
          await Promise.all(pair.map((o) => W.glide(o, [1.4, 0.3, -0.3], 0.5, 1).then(() => { o.visible = false; })));
          W.player.userData.pose = null;
        }
        W.closeup();
        meet('3c');
        await say('나', '어지러운 물건을 치우니 걸려 넘어질 일도 없겠다. 집 안팎은 깨끗하게!');
        await act({ at: [1.5, -3.6], label: '창문 열기', goal: '창문 열어 환기하기' });
        await stand(3.0, -3.5, -Math.PI / 2 - 0.6); W.closeup(1.8, -4.0, 6.5);
        await gesture({ label: '창문 열기', at: [2.3, 1.6, -4.6], dir: [-1, 0], move: props.window.userData.slide });
        await airOut(props.window);
        await gesture({ label: '창문 닫기', at: [1.6, 1.6, -4.6], dir: [1, 0], move: (k) => props.window.userData.slide(1 - k) });
        W.closeup(); meet('8d');
        await say('나', '하루에 세 번, 한 번에 10분. 추워도 공기는 바꿔 줘야지.');
        await kidGo([1.6, -2.4]); pose('동생', 'cough');
        await say('콩이', '콜록, 콜록…');
        pose('동생', 'beg');
        await say('콩이', '배고파! 라면 끓여 줘! 응? 응?');
        pose('동생', null); W.npcs['동생'].userData.follow = true;
        await act({ at: [-5.9, 2], label: '주방 가기', goal: '주방으로 가기' });
        W.closeup(-6.0, 1.3, 6);
        W.npcs['동생'].userData.follow = false; await kidGo([-4.5, 2.0]); pose('동생', 'beg');
        await stand(-6.0, 2.2, Math.PI / 2);
        await decide({
          title: '혼자 있을 때 불', q: '어른은 안 계시고, 콩이는 배고프다고 졸라.', rules: ['5d', '3d'],
          opts: [
            { t: '불은 쓰지 않고, 빵과 미지근한 우유를 챙겨 준다', ok: true, run: async () => {
              const b = W.give(W.player, bread()); pose('나', 'reach');
              await gesture({ label: '빵 건네기', at: [-5.25, 1.1, 2.1] });
              b.removeFromParent(); W.give(W.npcs['동생'], b); pose('나', null); pose('동생', 'cheer'); await W.tween(1.2, () => {}); b.removeFromParent();
            }, then: '"아이스크림도!" "감기 기운 있는데 찬 걸 많이 먹으면 배도 목도 힘들어."' },
            { t: '나는 다 컸으니 가스레인지를 켠다', run: async () => { pose('동생', 'sad'); W.puff(-7.25, 1.2, 1.25, 0xff7a1f, 16, 1, 0.1); W.puff(-7.25, 1.4, 1.25, 0xffffff, 10); await W.tween(1.3, () => {}); }, undo: () => pose('동생', 'beg'), then: '냄비 손잡이에 소매가 걸려 뜨거운 물이 출렁! 다칠 뻔했어.', hint: '지금 사고가 나면 도와줄 어른이 있나요?' },
            { t: '불 안 써도 되는 아이스크림을 잔뜩 준다', run: async () => { pose('동생', 'cough'); await W.tween(1.6, () => {}); }, undo: () => pose('동생', 'beg'), then: '콩이가 배를 움켜쥐고 기침도 더 심해졌어.', hint: '불만 안 쓰면 다 괜찮을까요? 콩이의 몸 상태를 떠올려 봐요.' },
          ],
        });
        W.closeup(); pose('동생', null); kidGo([-3, 1.2], [0.7, -3.3]).then(() => pose('동생', 'beg'), () => {});
        await act({ at: [-0.6, -3.2], label: 'TV 보기', goal: '밥 먹는 동안 TV 살피기' });
        W.closeup(-0.3, -3.9, 5);
        await stand(-2.0, -3.2, Math.PI / 2 + 0.4);
        await decide({
          title: '영상 보기', q: 'TV에서 무서운 장면이 나오는 "19세" 영상이 추천에 떴어. 콩이는 "게임 영상 밤까지 보자!" 해.', rules: ['5b', '5c'],
          opts: [
            { t: '끄고, 게임은 30분만 정하기. 남는 시간엔 책 읽어 주기', ok: true, run: async () => {
              await gesture({ label: '리모컨으로 끄기', at: [0.4, 0.8, -4.3] });
              props.tv.userData.power(false); pose('동생', 'cheer'); await W.tween(1, () => {}); pose('동생', null);
            }, then: '타이머를 맞췄어. 그림책을 읽어 주니 콩이가 조용해졌어.' },
            { t: '궁금하니까 잠깐만 본다', then: '콩이가 무섭다며 눈을 감고 떨었어. 밤에 악몽을 꿀 것 같아.', hint: '"어린이 관람 불가" 표시는 왜 있을까요?' },
            { t: '방학이니까 게임을 하루 종일 한다', then: '눈이 따갑고 머리가 지끈… 어느새 점심도 잊었어.', hint: '시간을 정하지 않으면 무엇을 놓치게 될까요?' },
          ],
        });
        pose('동생', null); await kidGo([2.4, -2.6], [5.3, -2.5]); pose('동생', 'cough');
        await talk(['콩이', '콜록콜록… 머리도 뜨거워. 저 서랍에 작년에 먹던 감기약 있잖아.']);
        await act({ at: [6.5, -3], label: '약 서랍', goal: '약 서랍 살피기' });
        W.closeup(6.5, -3.9, 4.6);
        await stand(5.3, -3.2, Math.PI / 2 + 0.4); kidGo([4.2, -2.6]);
        W.closeup(5.6, -3.2, 5.6);
        await peek({ title: '서랍 속에 있던 것', picture: Pictures.medicine, caption: '봉투에 적힌 날짜를 잘 살펴봐요.' });
        await decide({
          title: '약 먹기', q: '서랍에 작년에 먹다 남은 감기약이 있어. 콩이에게 줄까?', rules: ['1f', '1g'],
          opts: [
            { t: '주지 않는다. 엄마께 전화해 증상을 알린다', ok: true, run: () => call('엄마께 전화하기', ['나', '엄마, 콩이가 콜록거려요. 서랍에 작년 감기약이 있는데 먹여도 돼요?'], ['엄마', '(전화) 먹이지 않고 먼저 알려 줘서 잘했어! 진료는 의사 선생님께, 약은 약사님께. 처방받은 대로 먹어야 해.']), then: '엄마가 돌아오시면 콩이랑 병원에 가기로 했어. 남은 약은 함부로 먹지 않기!' },
            { t: '빨리 나으라고 두 배로 먹인다', then: '콩이가 어지럽고 속이 메스껍다고 해. 약이 너무 많았어!', hint: '약은 많이 먹을수록 빨리 낫는 걸까요?' },
            { t: '작년에도 감기였으니 그대로 먹인다', then: '유통 기한이 지난 약이었어. 게다가 이번 증상은 작년과 달라.', hint: '약 봉지에는 누구의, 언제, 어떤 증상용이라고 적혀 있을까요?' },
          ],
        });
        W.closeup();
        pose('동생', null); const mom = W.npc('엄마', 4, 4.4, Math.PI);
        Sound.play('door'); await W.go('엄마', [[4, 2], [5.2, -1.4]]);
        await talk(['엄마', '다녀왔어! 콩이 열이 있구나. 마스크 쓰고 병원에 다녀올게.'], ['엄마', '열이 나거나 기침이 나면 참지 말고 의료 기관에 가야 해.']);
        W.npcs['동생'].userData.mask.visible = true; meet('8e', '8a');
        await say('엄마', '그동안 케이크를 찾아와 줄래? 할머니 선물도 만들고 싶댔지?');
        await decide({
          title: '외출 알리기', q: '친구 도윤이도 같이 가기로 했어. 엄마께 뭐라고 말할까?', rules: ['5a', '7c'],
          opts: [
            { t: '"도윤이, 하린이랑 빵집과 눈꽃 공원에 갔다가 해 지기 전에 올게요. 가도 돼요?"', ok: true, then: '엄마: "그래, 허락! 친구들과 꼭 붙어 다니고, 장소가 바뀌면 전화해. 엄마도 중간에 전화로 어디 있는지 확인할게."' },
            { t: '"나갔다 올게요!" 하고 후다닥 뛰어나간다', then: '저녁이 되자 엄마는 온 동네를 찾아다녔어. 어디 있는지 아무도 몰랐거든.', hint: '내게 무슨 일이 생기면 가족은 어디부터 찾아야 할까요?' },
          ],
        });
        await act({ at: [4, 3.4], label: '현관 나서기', goal: '현관으로 가기' });
        mom.visible = false; Sound.play('door');
      },
    },
    { // 2장
      name: '2장 · 빵집 가는 길',
      setup() {
        W.clearNpcs(); W.setTime('noon'); W.setMap('town', 0, 0.6);
        W.npc('도윤', 2.2, 1.6, -1.4);
        W.maps.town.props.car.visible = true;
      },
      async run() {
        const friend = W.npcs['도윤'];
        await talk(['도윤', '왔구나! 빵집은 건널목 건너야 해. 차도로 가면 눈이 없어서 걷기 편해!'], ['나', '흠… 어느 쪽으로 걸을까? (직접 걸어가 봐요)']);
        follow(friend);
        await walkPick({
          title: '걷는 길', goal: '빵집 쪽(동쪽)으로 안전한 길을 골라 걸어가요', rules: ['2a'],
          spots: [
            { at: [8, 1.2], label: '눈 쌓인 인도', ok: true, zone: (x, z) => x > 6.5 && z < 2.7, then: '눈이 조금 있어도 인도가 내 길! 천천히 걸으면 미끄럽지 않아.' },
          ],
        });
        const soccer = W.give(friend, ball()); pose('도윤', 'offer');
        await talk(['도윤', '짠! 축구공 가져왔지. 패스하면서 가자!']);
        await decide({
          title: '길에서 공', q: '도윤이가 길에서 공을 차려고 해.', rules: ['2b'],
          opts: [
            { t: '"공은 봉지에 넣고, 공원에 가서 하자!"', ok: true, run: async () => {
              pose('도윤', null); friend.userData.follow = false; W.maps.town.g.attach(soccer);
              const at = soccer.position, bag = Props.group(W.maps.town.g, at.x + 0.2, 0, at.z + 0.7);
              Props.cyl(bag, 0xeeeeee, 0.34, 0.5, 0, 0.25, 0, 0.26); Props.cyl(bag, 0x9aa3b2, 0.29, 0.02, 0, 0.51, 0);
              await carry('공 봉지에 넣기', soccer, [bag.position.x, 0.4, bag.position.z], [0, 1], [at.x, at.y, at.z], 0.7);
              await W.tween(0.6, () => {}); soccer.removeFromParent(); bag.removeFromParent(); friend.userData.follow = true;
            }, then: '도윤이가 공을 봉지에 쏙 넣었어. 이제 굴러갈 일 없지!' },
            { t: '차가 없을 때만 살살 찬다', then: '공이 차도로 데굴데굴! 도윤이가 따라 뛰어나가려 했어.', hint: '공이 굴러가면 우리 눈은 어디만 보게 될까요?' },
          ],
        });
        pose('도윤', null); soccer.removeFromParent();
        await talk(['도윤', '그럼 이건? 형 자전거랑 내 바퀴 달린 신발! 이거 타면 금방이야.']);
        await decide({
          title: '바퀴 타기', q: '눈 녹은 길이 반질반질해. 탈까?', rules: ['2c', '2d'],
          opts: [
            { t: '길에서는 타지 않고 걷는다. 탈 땐 안전한 곳에서 보호 장구를!', ok: true, then: '"헬멧이랑 무릎 보호대도 없잖아. 다음에 운동장에서 타자."' },
            { t: '바퀴 신발을 신고 달린다', then: '얼음을 밟고 미끄덩! 엉덩방아를 찧고 차도 쪽으로 쭉 밀려갔어.', hint: '바퀴가 달리면 내가 멈추고 싶을 때 멈출 수 있을까요?' },
            { t: '자전거에 둘이 타고 간다', then: '비틀비틀하다가 가로등에 쿵! 케이크를 들고는 어쩌려고?', hint: '겨울 길과 두 사람, 균형을 잡기 쉬울까요?' },
          ],
        });
        await reach({ at: [11.2, 1.2], goal: '건널목 쪽으로 계속 걸어요' });
        const s = W.npc('낯선사람', 14.6, 3.2, -Math.PI / 2);
        await talk(['낯선 어른', '(차에서 내려) 얘들아, 눈꽃 병원이 어디니? 지도 좀 같이 보게 이리 가까이 와 볼래?']);
        await walkPick({
          title: '길 묻는 사람', goal: '어디에 서서 대답할까요? 직접 움직여요', rules: ['7a'],
          spots: [
            { at: [13.6, 2.4], label: '차 옆으로 가서 알려 준다', then: '차 문이 스르륵 열려 있었어. 팔을 뻗으면 닿을 만큼 가까워…!', hint: '친절하게 돕는 것과 가까이 가는 것은 꼭 같아야 할까요?' },
            { at: [8.8, 0], label: '떨어져서 "어른께 물어보세요"', ok: true, then: '"어른은 어른에게 도움을 청해요. 저는 잘 몰라요!" 거리를 두고 말했어.' },
          ],
        });
        await talk(['낯선 어른', '추운데 빵집까지 태워 줄게. 엄마 친구야. 어서 타!']);
        await decide({
          title: '차에 타기', q: '"엄마 친구"라는데, 처음 보는 얼굴이야.', rules: ['7d'],
          opts: [
            { t: '"안 타요!" 하고 거절한다', ok: true, then: '"엄마가 말씀하신 적 없어요. 안 타요!"' },
            { t: '엄마 친구라니까 탄다', then: '차 문이 닫히자 차는 빵집과 반대쪽으로 향했어…', hint: '"엄마 친구야"라는 말이 진짜인지 어떻게 확인할 수 있을까요?' },
          ],
        });
        s.position.set(11.8, 0, 2.2);
        await say('낯선 어른', '(다가오며) 잠깐이면 돼. 같이 가자니까!');
        await decide({
          title: '데려가려 할 때', q: '어른이 자꾸 다가와! 어떻게 할까?', rules: ['7e'],
          opts: [
            { t: '"안 돼요! 도와주세요!" 크게 외치며 사람 많은 곳으로 달린다', ok: true, run: async () => {
              pose('나', 'cheer'); await W.tween(0.6, () => {}); pose('나', null);
              const man = W.npc('아저씨', 19, 0.2, -Math.PI / 2);
              await W.go('me', [[17.4, 1.0]], 6);
              man.userData.pose = 'reach'; const car = W.maps.town.props.car, from = car.position.x, sx = s.position.x;
              s.rotation.y = Math.PI / 2;
              await W.tween(1.2, (k) => { s.position.x = sx + k * 2.4; });
              s.visible = false; await W.tween(1.1, (k) => { car.position.x = from - k * k * 14; });
              car.visible = false; car.position.x = from; man.userData.pose = null; W.hideNpc('아저씨');
            }, then: '"도와주세요!!" 가게 아저씨가 뛰어나왔고, 낯선 차는 급히 가 버렸어.' },
            { t: '무서워서 가만히 서 있는다', then: '어른이 손목을 잡으려 했어!', hint: '내가 조용히 있으면 주위 사람이 위험한 걸 알 수 있을까요?' },
            { t: '조용한 골목으로 숨는다', then: '골목에는 아무도 없었고, 발소리가 따라왔어.', hint: '도와줄 사람은 어디에 많을까요?' },
          ],
        });
        s.visible = false; W.maps.town.props.car.visible = false;
        await decide({
          title: '신고하기', q: '심장이 두근두근해. 이제 어떻게 할까?', rules: ['7f'],
          opts: [
            { t: '바로 112에 신고하고 엄마께도 알린다', ok: true, run: async () => {
              W.player.rotation.y = 0.25; W.closeup(P().x, P().z + 0.2, 5.4);
              await dial('112');
              const ph = holdPhone(); pose('나', 'phone');
              await talk(['경찰관', '네, 112입니다. 무슨 일이 있었나요?'], ['나', '모르는 어른이 차에 타라고 하면서 자꾸 따라오라고 했어요.'], ['경찰관', '지금은 안전한 곳에 있나요? 어디인지, 어떻게 생긴 사람인지도 말해 줄래요?'], ['나', '네, 가게 앞이에요. 우리 집 근처 길이고, 회색 옷에 검은 차였어요.']);
              pose('나', null); ph.removeFromParent(); W.closeup();
            }, then: '경찰관: "알려 줘서 고마워. 정말 잘했어. 엄마께도 꼭 말씀드리렴."' },
            { t: '아무 일도 없었으니 비밀로 한다', then: '다음 날, 그 차가 다른 동네 아이에게 또 말을 걸었다는 소문이…', hint: '내가 알리면 나 말고 누구를 더 지킬 수 있을까요?' },
          ],
        });
        await reach({ at: [20.2, 1.2], goal: '건널목 앞까지 가요' });
        await decide({
          title: '건널목', q: '초록불이다! 그런데 깜빡깜빡… 도윤이가 "뛰어!" 해.', rules: ['2e'],
          opts: [
            { t: '멈춰서 다음 초록불을 기다리고, 좌우를 살핀 뒤 건넌다', ok: true, run: async () => {
              const head = W.player.userData.head; W.player.rotation.y = Math.PI / 2;
              await gesture({ label: '왼쪽 살피기', at: [P().x, 1.9, P().z], dir: [-1, 0], pose: null, move: (k) => { head.rotation.y = k * 1.25; } });
              await gesture({ label: '오른쪽 살피기', at: [P().x, 1.9, P().z], dir: [1, 0], pose: null, move: (k) => { head.rotation.y = 1.25 - k * 2.5; } });
              await W.tween(0.4, (k) => { head.rotation.y = -1.25 * (1 - k); });
            }, then: '왼쪽… 오른쪽… 다시 왼쪽. 눈길에서 늦게 선 차 한 대를 먼저 보냈어.' },
            { t: '초록불이니까 앞만 보고 뛴다', then: '끼익! 눈길에 못 선 차가 코앞에서 멈췄어.', hint: '초록불은 "차가 꼭 멈췄다"는 뜻일까요?' },
          ],
        });
        await reach({ at: [28.5, 1.2], goal: '좌우를 살폈으니 건너요' });
      },
    },
    { // 3장
      name: '3장 · 가게 거리',
      setup() {
        W.clearNpcs(); W.setTime('noon'); W.setMap('town', 28.5, 1.2);
        follow(W.npc('도윤', 27, 1.4, 1.5)); follow(W.npc('하린', 30.5, 0.4, -1.5));
      },
      async run() {
        await talk(['하린', '안녕! 기다렸어. 저기 알록달록한 사탕 가게 봤어? 100원이래!']);
        await act({ at: [35.5, 2.2], label: '구경하기', goal: '길거리 가게 구경하기' });
        W.closeup(35.5, 3.4, 5.5);
        await decide({
          title: '길거리 음식', q: '이름도 날짜도 없는 형광색 사탕, 그리고 김도 안 나는 덜 익은 꼬치가 있어.', rules: ['3a', '3e'],
          opts: [
            { t: '사지 않는다. 음식은 표시가 있고 푹 익은 것으로!', ok: true, then: '"만든 곳도 날짜도 없으면 뭘로 만든 건지 모르잖아."' },
            { t: '싸고 예쁘니까 사탕을 사 먹는다', then: '혀가 새파래지고 배가 살살 아파 왔어.', hint: '봉지에 꼭 적혀 있어야 할 것은 무엇일까요?' },
            { t: '배고프니 덜 익은 꼬치를 먹는다', then: '속이 울렁울렁… 잔치 음식을 하나도 못 먹게 생겼어.', hint: '덜 익은 음식 속에는 무엇이 살아 있을 수 있을까요?' },
          ],
        });
        W.closeup();
        await act({ at: [32, -3], label: '케이크 찾기', goal: '행복 빵집에서 케이크 찾기' });
        await talk(['빵집 사장님', '예약한 생신 케이크 여기 있다. 공원에 들를 거면 이따 찾아가렴. 냉장고에 맡아 줄게.'], ['하린', '좋아! 시간이 남네. 어디서 몸 좀 녹일까?']);
        await reach({ at: [37, 1.2], goal: '거리로 나와서 주위를 둘러봐요' });
        await walkPick({
          title: '몸 녹일 곳', goal: '몸을 녹일 곳을 골라 걸어가요', rules: ['6a'],
          spots: [
            { at: [39, -3], label: 'PC방', r: 1, then: '입구에 "청소년 출입 제한 시간" 안내가 있고, 안은 담배 냄새와 큰 소리로 가득했어.', hint: '어린이가 들어가면 안 되는 곳에는 왜 그런 규칙이 있을까요?' },
            { at: [46, -3], label: '어린이 도서관', r: 1.3, ok: true, then: '따뜻하고 조용해! 할머니께 드릴 카드에 쓸 시도 한 편 골랐어.' },
          ],
        });
        const sj = W.npc('서준', 48, 0.8, -1.3);
        await reach({ at: [47.4, 0.6], goal: '도서관을 나와 공원 쪽으로' });
        await talk(['동네 형 서준', '야, 너희 이거 해 봤어? (담배와 술 캔) 추울 때 이거면 몸이 뜨끈해져. 한 번만 해 봐. 겁쟁이냐?']);
        await decide({
          title: '담배·술 권유', q: '"겁쟁이"라는 말에 도윤이가 머뭇거려.', rules: ['6b'],
          opts: [
            { t: '"싫어. 우린 안 해." 친구 손을 잡고 자리를 뜬 뒤 어른께 알린다', ok: true, run: async () => {
              await gesture({ label: '친구 손 잡고 자리 뜨기', at: [P().x, 1.1, P().z] });
              await W.go('me', [[50.2, 1.2]], 4.5);
            }, then: '"거절하는 게 진짜 용기야." 도윤이도 고개를 끄덕였어.' },
            { t: '한 모금만 해 보고 끝낸다', then: '도윤이가 콜록거리며 어지러워 주저앉았어.', hint: '"한 번만"이 두 번, 세 번이 되지 않으려면 언제 말해야 할까요?' },
          ],
        });
        sj.visible = false;
        await reach({ at: [52, 1.2], goal: '눈꽃 공원으로 가요' });
      },
    },
    { // 4장
      name: '4장 · 눈꽃 공원',
      setup() {
        W.maps.town.props.cones.forEach((c, i) => { c.visible = true; c.position.y = 0; c.position.x = [53.1, 54.9, 54.1, 52.9, 55.4, 53.6][i]; c.position.z = [-0.6, -0.4, 0.3, -1.6, -1.7, -1.0][i]; });
        W.clearNpcs(); W.setTime('noon'); W.setMap('town', 52, 1.2);
        follow(W.npc('도윤', 50.6, 1.6, 1.5)); follow(W.npc('하린', 50.8, 0.2, 1.5));
      },
      async run() {
        await talk(['나', '할머니 선물은 솔방울 액자! 큰 소나무 아래로 가 보자.']);
        await act({ at: [54, -0.8], label: '솔방울 줍기', goal: '큰 소나무 아래에서 솔방울 줍기' });
        await decide({
          title: '나무와 시설물', q: '도윤: "가지째 꺾으면 더 멋질걸? 벤치에 올라가면 닿아!"', rules: ['4d'],
          opts: [
            { t: '떨어진 솔방울만 줍는다', ok: true, run: async () => {
              W.closeup(54, -0.6, 6);
              for (const c of W.maps.town.props.cones.slice(0, 3)) {
                await gesture({ label: '솔방울 줍기', at: [c.position.x, 0.35, c.position.z], pose: null });
                await W.go('me', [[c.position.x - 0.6, c.position.z]], 3); W.player.rotation.y = Math.PI / 2; W.player.userData.pose = 'bend';
                await W.tween(0.3, () => {}); await W.glide(c, [P().x + 0.3, 0.7, P().z], 0.35, 0.3); c.visible = false; W.player.userData.pose = null;
              }
              await W.go('me', [[54.8, -1.2]], 3.5); // 산책로 쪽으로 돌아온다 (곧장 걸어도 연못을 밟지 않게)
              W.closeup();
            }, then: '바닥에 예쁜 솔방울이 한가득! 나무도 안 아프고.' },
            { t: '벤치에 올라가 가지를 꺾는다', then: '우지끈! 가지가 부러지고 벤치 널도 빠졌어. 다음에 앉을 사람은 어쩌지?', hint: '공원의 나무와 벤치는 누구의 것일까요?' },
          ],
        });
        await talk(['도윤', '연못이 꽁꽁 얼었어! 가로질러 가면 엄청 빨라. 내가 먼저 간다?'], ['나', '연못 건너편 정자까지 가야 하는데…']);
        await walkPick({
          title: '언 연못', goal: '연못 건너편(동쪽)으로! 어떻게 갈까요?', rules: ['1e'],
          spots: [
            { at: [63, 2.4], label: '얼음 위로 지름길', zone: pondZone, then: '쩌저적—! 발밑에 금이 갔어. 얼른 뒤로 물러났지만 다리가 후들후들.', hint: '겉으로 단단해 보이는 얼음, 속 두께도 눈으로 알 수 있을까요?' },
            { at: [68.6, -1], label: '산책로로 돌아가기', ok: true, zone: (x, z) => x > 67.6, then: '조금 돌아왔지만 안전해! 도윤이도 따라왔어.' },
          ],
        });
        const sj = W.npc('서준', 69.8, 1.8, -1.8); pose('하린', 'sad');
        await talk(['서준', '야, 하린이는 눈싸움 끼워 주지 말자. 너희도 같이 하린이한테만 던져! 안 하면 너희도 왕따야.']);
        await decide({
          title: '따돌림', q: '하린이가 고개를 푹 숙였어.', rules: ['6c', '6d'],
          opts: [
            { t: '"난 안 해. 하린아, 우리랑 같이 하자." 그리고 어른께 알린다', ok: true, then: '도윤이도 "나도 안 해!" 셋이 뭉치자 서준이 형이 머쓱해졌어.' },
            { t: '나만 안 당하게 살짝 던지는 척한다', then: '하린이가 울먹였어. "너까지 그럴 줄은 몰랐어…"', hint: '"척"만 해도 하린이 눈에는 어떻게 보일까요?' },
            { t: '"너 진짜 못됐다, 바보야!" 하고 더 심하게 욕한다', then: '말싸움이 몸싸움이 될 뻔했어. 하린이는 더 겁을 먹었고.', hint: '싫다는 뜻을 나쁜 말 없이도 전할 수 있을까요?' },
          ],
        });
        sj.visible = false; pose('하린', null);
        await talk(['도윤', '(휴대폰) 누가 단체방에 하린이 넘어진 사진 올리고 "눈사람 돼지"래. 다들 ㅋㅋㅋ 하는 중.']);
        await decide({
          title: '단체 대화방', q: '내 차례야. 무엇을 보낼까?', rules: ['6e'],
          opts: [
            { t: '"이건 사이버 폭력이야. 지워 줘." 화면을 저장해 어른께 알린다', ok: true, run: async () => {
              const ph = W.give(W.player, phone()); pose('나', 'reach');
              await gesture({ label: '화면 저장하기', at: [P().x, 1.3, P().z] });
              Sound.play('pop'); W.puff(P().x, 1.4, P().z, 0xffffff, 16, 0.4, 0.12); await W.tween(0.9, () => {});
              pose('나', null); ph.removeFromParent();
            }, then: '사진이 내려갔고, 선생님과 부모님이 도와주시기로 했어.' },
            { t: 'ㅋㅋㅋ만 짧게 보낸다', then: '"너도 웃었잖아." 하린이가 화면을 보고 말을 잃었어.', hint: '짧은 ㅋㅋ 하나가 받는 사람에게는 몇 개처럼 느껴질까요?' },
            { t: '올린 친구의 못생긴 사진을 올려 복수한다', then: '단체방은 서로 헐뜯는 싸움터가 됐어.', hint: '복수하면 사이버 폭력이 멈출까요, 늘어날까요?' },
          ],
        });
        await reach({ at: [69.2, -1.6], goal: '벤치 쪽으로 걸어가요' });
        pose('하린', 'sad');
        await talk(
          ['하린', '…아까 편들어 줘서 고마워. 사실 말 못 한 게 있어. 어떤 어른이 내 몸을 만지려고 했어. 너무 싫었는데 비밀이래.'],
        );
        await decide({
          title: '친구의 비밀', q: '하린이가 떨리는 목소리로 털어놓았어. 뭐라고 할까?', rules: ['7f'],
          opts: [
            { t: '"네 잘못이 아니야. 믿는 어른께 같이 말하고 112에 신고하자."', ok: true, then: '하린이가 고개를 끄덕였어. "혼자가 아니라서 다행이야."' },
            { t: '"알았어, 우리 둘만의 비밀로 하자."', then: '하린이는 그 어른을 또 마주칠까 봐 계속 무서워했어.', hint: '"지켜야 하는 비밀"과 "꼭 알려야 하는 비밀"은 어떻게 다를까요?' },
            { t: '"왜 거기 갔어? 네가 조심했어야지."', then: '하린이는 입을 꾹 닫아 버렸어. 자기 탓이라고 생각하게 된 거야.', hint: '잘못한 사람은 누구일까요?' },
          ],
        });
        const ad = W.npc('어른', 69.6, -4.2, 0.5);
        await talk(['도윤 아빠', '얘들아, 무슨 일이니? …말해 줘서 정말 고맙다. 바로 하린이 부모님과 112에 연락할게.'], ['나', '(잠시 뒤) 하린이 부모님이 바로 데리러 오셨어.'], ['하린', '말하길 잘했어. 고마워. 오늘은 엄마 아빠랑 먼저 갈게.']);
        pose('하린', null); W.hideNpc('하린');
        await talk(['나', '하린이가 혼자가 아니라 다행이야. …우리는 할머니 선물을 마저 준비하자.'], ['도윤', '솔방울이 몇 개 더 필요하지? 계곡 너머랑 저 언덕에 큰 게 있대!']);
        await walkPick({
          title: '계곡과 언덕', goal: '어디로 갈까요? 직접 움직여요', rules: ['4a', '4b', '4c'],
          spots: [
            { at: [74, 2], label: '계곡에서 놀며 줍기', zone: (x, z) => x > 72.6 && x < 75.4 && z > -1.8, then: '갑자기 위쪽 눈이 녹은 물이 콸콸! 신발이 흠뻑 젖고 떠내려갈 뻔했어.', hint: '지금 얕아 보이는 계곡물은 계속 얕을까요?' },
            { at: [70.6, 4.2], label: '가파른 언덕 오르기', r: 1.1, then: '"위험" 표지판 너머 빙판에서 돌이 우르르… 미끄러질 뻔했어!', hint: '"위험" 표지판을 세운 사람은 무엇을 본 걸까요?' },
            { at: [70, -3], label: '어른께 "같이 가 주세요"', r: 1.1, ok: true, then: '도윤 아빠: "계곡과 언덕은 안 돼. 저쪽 안전한 솔숲을 같이 가자." 솔방울을 가득 채웠어!' },
          ],
        });
        ad.visible = false;
      },
    },
    { // 5장
      name: '5장 · 해 질 녘 집으로',
      setup() {
        W.clearNpcs(); W.setTime('evening'); W.setMap('town', 11, 1.2);
        follow(W.npc('도윤', 12.4, 1.6, -1.5));
      },
      async run() {
        await talk(['나', '빵집에서 케이크를 찾았고 건널목도 살펴 건넜어. 해가 지고 있네.'], ['도윤', '하린이는 부모님이랑 잘 들어갔대. 집 앞 공터에서 눈싸움 딱 한 판만 더! 너 혼자 남아서 눈사람 마저 만들어도 되고.']);
        await decide({
          title: '늦은 시간', q: '가로등이 하나둘 켜지고 있어.', rules: ['7b'],
          opts: [
            { t: '"오늘은 여기까지! 내일 낮에 여럿이 하자."', ok: true, then: '약속한 "해 지기 전"을 지켰어.' },
            { t: '혼자 남아 눈사람을 마저 만든다', then: '금세 캄캄해졌어. 길에는 아무도 없고 발소리만…', hint: '어두운 길에 혼자 있으면 도움이 필요할 때 누가 볼 수 있을까요?' },
          ],
        });
        await reach({ at: [1, -2.6], goal: '우리 집 문 앞까지 가요' });
        Sound.play('door');
      },
    },
    { // 6장
      name: '6장 · 할머니 생신 저녁',
      setup() {
        W.clearNpcs(); W.setTime('night'); W.setMap('home', 4, 2.8);
        W.npc('할머니', 1.8, 1.8, 0.6); W.npc('엄마', -1.8, 1.8, -0.4);
        W.npc('동생', -0.2, 2.2, 0).userData.mask.visible = true;
        const p = W.maps.home.props; p.boxes.visible = false; p.mess.visible = false; p.sparkler.visible = false; p.heater(1); p.rack.position.set(SAFE[0], 0, SAFE[1]); p.mat.userData.set(false); p.window.userData.set(false);
      },
      async run() {
        await talk(['할머니', '아이고 우리 강아지, 추운데 다녀왔구나!'], ['나', '콜록! 밖에서 놀았더니 눈이 간지럽고 코가 맹맹해.']);
        await decide({
          title: '눈·코·입', q: '손은 아직 씻지 않았어.', rules: ['8c'],
          opts: [
            { t: '만지지 않고 손부터 씻으러 간다', ok: true, then: '문손잡이, 공, 솔방울… 손에 묻은 게 많았겠지?' },
            { t: '눈을 벅벅 비빈다', then: '눈이 빨갛게 부어올랐어.', hint: '오늘 내 손이 만진 것들을 떠올려 볼까요?' },
          ],
        });
        await act({ at: [-3.8, 3], label: '손 씻기', goal: '세면대에서 손 씻기' });
        W.closeup(-3.8, 3.4, 4.8); W.player.rotation.y = 0;
        await washHands('흐르는 물에 비누로 문질러요', 30);
        W.closeup();
        meet('3f', '8b');
        await say('나', '30초 넘게 손바닥, 손등, 손가락 사이, 손톱 밑까지! 밥 먹기 전과 먹은 뒤, 코 푼 뒤, 기침·재채기한 뒤에도 씻어야지.');
        pose('나', 'cough');
        await decide({
          title: '기침 예절', q: '에취—! 할머니와 콩이가 바로 앞에 있는데 재채기가 나오려 해.', rules: ['8a'],
          opts: [
            { t: '휴지나 옷소매로 입과 코를 가리고, 마스크를 쓴 뒤 손을 씻는다', ok: true, run: async () => {
              const mask = W.player.userData.mask;
              W.closeup(-2.9, 2.5, 4); await W.go('me', [[-2.9, 2.5]], 3); W.player.rotation.y = 0;
              await gesture({ label: '옷소매로 가리기', at: [P().x, 1.5, P().z], pose: 'cough' });
              pose('나', 'cough'); await W.tween(1, () => {});
              await gesture({ label: '마스크 쓰기', at: [P().x, 1.5, P().z], dir: [0, -1], pose: 'reach', move: (k) => { mask.visible = k > 0.5; } });
              mask.visible = true; pose('나', null);
              await W.go('me', [[-3.8, 3]], 3); W.player.rotation.y = 0; W.closeup(-3.8, 3.4, 4.5);
              await washHands('기침한 뒤에는 손 씻기!');
              W.closeup();
            }, then: '"우리 손주 다 컸네." 마스크를 쓰니 할머니도 안심이야.' },
            { t: '손바닥으로 막고 그 손으로 케이크를 나른다', then: '케이크 접시에 손자국이… 할머니께 감기를 선물할 뻔했어.', hint: '손바닥에 묻은 침방울은 그다음에 어디로 갈까요?' },
          ],
        });
        pose('나', null); W.player.userData.mask.visible = true;
        await decide({
          title: '물 마시기', q: '목이 말라. 마당의 눈을 녹인 물과, 끓여 식힌 보리차가 있어.', rules: ['3e'],
          opts: [
            { t: '끓여 식힌 보리차를 마신다', ok: true, run: async () => {
              const cup = W.give(W.player, item((g) => { Props.cyl(g, 0xf4f4f0, 0.11, 0.22, 0, 0, 0); Props.cyl(g, 0xb8742a, 0.09, 0.02, 0, 0.11, 0); }));
              const arm = W.player.userData.arms[1], mask = W.player.userData.mask; mask.visible = false;
              W.closeup(-2.9, 2.5, 4); await W.go('me', [[-2.9, 2.5]], 3); W.player.rotation.y = 0;
              await gesture({ label: '보리차 마시기', at: [P().x, 1.2, P().z], dir: [0, -1], pose: 'reach', move: (k) => { if (k > 0.6) pose('나', 'drink'); } });
              pose('나', 'drink'); await W.tween(1.2, () => {}); pose('나', null); cup.removeFromParent(); mask.visible = true; W.closeup();
            }, then: '따뜻하고 구수해!' },
            { t: '깨끗해 보이는 눈 녹인 물을 마신다', then: '병 바닥에 흙과 작은 찌꺼기가 가라앉아 있었어.', hint: '눈에 안 보이는 균은 어떻게 없앨 수 있을까요?' },
          ],
        });
        await act({ at: [-5.6, 3], label: '씻기', goal: '욕실에서 씻고 옷 갈아입기' });
        W.player.userData.mask.visible = false; W.closeup(-5.5, 3.4, 5);
        await gesture({ label: '물 받기', at: [-5.0, 1.0, 4] });
        W.puff(-5.2, 0.8, 4, 0x6fc4ff, 14, 0.4, 0.08);
        await rub({ label: '몸 씻기', goal: '문질러서 깨끗이 씻어요', at: [-5.6, 1.0, 3.4], length: 2400, onRub: () => { W.puff(-5.6, 0.9, 3.2, 0xffffff, 3, 1.1, 0.07); W.puff(-5.6, 1.7, 3.2, 0x6fc4ff, 3, -0.8, 0.05); } });
        await gesture({ label: '옷 갈아입기', at: [-5.6, 1.1, 3] });
        W.puff(-5.6, 1.1, 3, 0xffe08a, 18, 0.8, 0.1); W.closeup();
        meet('3b');
        await say('나', '개운해! 젖고 더러워진 옷은 빨래 바구니에.');
        W.player.userData.mask.visible = false;
        await talk(
          ['할머니', '솔방울 액자에 카드까지! 세상에서 제일 좋은 선물이구나.'],
          ['엄마', '콩이는 병원 다녀와서 처방받은 약을 시간 맞춰 먹고 열이 내렸어.'],
          ['할머니', '그래, 오늘 하루는 어땠니? 무슨 일이 있었는지 들려주렴.'],
        );
        Sound.play('finish');
      },
    },
  ];
})();

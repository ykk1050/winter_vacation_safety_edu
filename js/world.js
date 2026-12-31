// 3D 세상: 모든 모양은 코드로 직접 만든다(외부 모델 없음).
const World = (() => {
  const T = THREE;
  const canvas = document.getElementById('view');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.5, 200);
  const hemi = new T.HemisphereLight(0xffffff, 0x8ea2c8, 2.0);
  const sun = new T.DirectionalLight(0xfff2d8, 1.4);
  sun.position.set(6, 12, 8);
  scene.add(hemi, sun);

  const mats = {};
  const mat = (c) => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
  const geo = { box: new T.BoxGeometry(1, 1, 1), ball: new T.SphereGeometry(1, 16, 12), cyl: new T.CylinderGeometry(1, 1, 1, 14), cone: new T.ConeGeometry(1, 1, 8) };
  function part(parent, g, color, sx, sy, sz, x, y, z) {
    const m = new T.Mesh(geo[g], mat(color));
    m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); return m;
  }
  const box = (p, c, w, h, d, x, y, z) => part(p, 'box', c, w, h, d, x, y, z);
  const ball = (p, c, r, x, y, z, sy = r, sz = r) => part(p, 'ball', c, r, sy, sz, x, y, z);
  const cyl = (p, c, r, h, x, y, z) => part(p, 'cyl', c, r, h, r, x, y, z);
  const cone = (p, c, r, h, x, y, z) => part(p, 'cone', c, r, h, r, x, y, z);
  const rbox = (p, c, w, h, d, x, y, z) => Props.rbox(p, c, w, h, d, x, y, z, 0.05);
  const house = Props.house;
  const group = (p, x = 0, z = 0) => { const g = new T.Group(); g.position.set(x, 0, z); p.add(g); return g; };

  function textSprite(parent, text, x, y, z, w = 2.4, bg = '#fff', fg = '#233') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(4, 4, 504, 120);
    g.fillStyle = fg; g.font = 'bold 66px "Noto Sans KR","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 68, 480);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshBasicMaterial({ map: tex }));
    m.position.set(x, y, z); parent.add(m); return m;
  }

  function person(o) {
    const g = new T.Group(), body = new T.Group();
    g.add(body);
    const s = o.size || 1;
    const legs = [-0.17, 0.17].map((x) => { const l = new T.Group(); l.position.set(x, 0.42, 0); body.add(l); cyl(l, o.pants || 0x3b4a6b, 0.11, 0.4, 0, -0.18, 0); ball(l, 0x6b4030, 0.14, 0, -0.37, 0.05, 0.09, 0.18); return l; });
    ball(body, o.coat, 0.36, 0, 0.72, 0, 0.42, 0.3);
    const arms = [-1, 1].map((k) => { const a = new T.Group(); a.position.set(k * 0.36, 0.95, 0); a.rotation.z = k * 0.25; body.add(a); cyl(a, o.coat, 0.09, 0.42, 0, -0.2, 0); ball(a, o.mitten || 0xd84b4b, 0.11, 0, -0.45, 0); return a; });
    cyl(body, o.scarf || 0xffd23e, 0.26, 0.14, 0, 1.06, 0);
    const head = new T.Group(); head.position.y = 1.5; body.add(head);
    ball(head, 0xffdcc0, 0.45, 0, 0, 0);
    ball(head, o.hair || 0x4a3020, 0.47, 0, 0.08, -0.07, 0.43, 0.45);
    for (const x of [-0.16, 0.16]) { ball(head, 0x22262e, 0.055, x, -0.02, 0.425, 0.075, 0.03); ball(head, 0xff9c9c, 0.07, x * 1.7, -0.15, 0.37, 0.045, 0.04); }
    ball(head, 0xb85a5a, 0.06, 0, -0.19, 0.415, 0.025, 0.02);
    if (o.hat) { ball(head, o.hat, 0.47, 0, 0.2, -0.02, 0.34, 0.47); cyl(head, 0xffffff, 0.465, 0.1, 0, 0.24, -0.02); ball(head, 0xffffff, 0.13, 0, 0.58, -0.02); }
    const mask = box(head, 0xffffff, 0.34, 0.2, 0.06, 0, -0.18, 0.43); mask.visible = !!o.mask;
    const shadow = new T.Mesh(new T.CircleGeometry(0.45, 18), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.05; g.add(shadow);
    g.scale.setScalar(s);
    g.userData = { legs, arms, body, mask, head, t: 0, pose: null, path: null };
    return g;
  }
  function walk(p, moving, dt) {
    const u = p.userData;
    u.t += dt * (moving ? 11 : 2);
    const sw = moving ? Math.sin(u.t) * 0.7 : 0;
    u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
    u.arms[0].rotation.x = -sw * 0.8; u.arms[1].rotation.x = sw * 0.8;
    u.body.position.y = moving ? Math.abs(Math.cos(u.t)) * 0.06 : Math.sin(u.t) * 0.012;
    u.body.rotation.x = 0; u.head.rotation.z = 0; u.head.rotation.x = 0;
    u.arms[0].rotation.z = -0.25; u.arms[1].rotation.z = 0.25; u.arms[0].position.set(-0.36, 0.95, 0); u.arms[1].position.set(0.36, 0.95, 0);
    if (!u.pose) return;
    const s = performance.now() / 1000, [a, b] = u.arms;
    if (u.pose === 'talk') { b.rotation.x = -0.7 + Math.sin(s * 7) * 0.45; u.body.position.y = Math.abs(Math.sin(s * 5)) * 0.04; }
    else if (u.pose === 'offer') { a.rotation.x = b.rotation.x = -1.5 + Math.sin(s * 6) * 0.12; u.body.position.y = Math.abs(Math.sin(s * 6)) * 0.09; }
    else if (u.pose === 'beg') { a.rotation.x = b.rotation.x = -2.2 + Math.sin(s * 12) * 0.5; u.body.position.y = Math.abs(Math.sin(s * 8)) * 0.24; }
    else if (u.pose === 'cough') { const k = Math.max(0, Math.sin(s * 9)) * (Math.sin(s * 1.8) > -0.2 ? 1 : 0); b.rotation.x = -2.0; b.rotation.z = -0.55; u.body.rotation.x = 0.12 + k * 0.28; }
    else if (u.pose === 'cheer') { a.rotation.x = b.rotation.x = -2.8; u.body.position.y = Math.abs(Math.sin(s * 9)) * 0.3; }
    else if (u.pose === 'reach') { b.rotation.x = -1.45; a.rotation.x = -1.0; u.body.rotation.x = 0.16; }
    else if (u.pose === 'phone') { a.position.set(-0.5, 1.02, 0.14); a.rotation.x = -2.75; a.rotation.z = 0.08; u.head.rotation.z = -0.09; } // 오른손의 전화기를 귀에
    else if (u.pose === 'drink') { b.position.set(0.3, 1.04, 0.24); b.rotation.x = -2.15; b.rotation.z = -0.5; u.head.rotation.x = -0.14; }
    else if (u.pose === 'scrub') { const q = Math.sin(u.rub || 0); a.rotation.x = -1.15 + q * 0.3; b.rotation.x = -1.15 - q * 0.3; a.rotation.z = 0.4 + q * 0.2; b.rotation.z = -0.4 + q * 0.2; u.body.rotation.x = 0.2; }
    else if (u.pose === 'sad') { u.body.rotation.x = 0.25; }
    else if (u.pose === 'carry') { a.rotation.x = b.rotation.x = -1.35; a.rotation.z = 0.12; b.rotation.z = -0.12; }
    else if (u.pose === 'bend') { a.rotation.x = b.rotation.x = -1.0; u.body.rotation.x = 0.75; }
  }

  function tree(p, x, z, s = 1) {
    const g = group(p, x, z); g.scale.setScalar(s);
    cyl(g, 0x7a5230, 0.18, 0.8, 0, 0.4, 0);
    [[1.0, 1.1, 1.2], [0.78, 0.9, 1.9], [0.52, 0.75, 2.5]].forEach(([r, h, y]) => { cone(g, 0x3f7f62, r, h, 0, y, 0); cone(g, 0xffffff, r * 0.55, h * 0.45, 0, y + h * 0.3, 0); });
    return g;
  }
  // ───────── 지도 두 개 ─────────
  const maps = {};
  function newMap(name, bounds) {
    const g = new T.Group(); scene.add(g); g.visible = false;
    return (maps[name] = { g, bounds, walls: [], props: {} });
  }
  const wall = (m, x, z, w, d) => m.walls.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);

  // 집 안
  (() => {
    const m = newMap('home', [-7.4, 7.4, -4.4, 4.4]), g = m.g;
    box(g, 0xd9b98c, 16, 0.2, 10, 0, -0.1, 0);
    box(g, 0xfff0d6, 16, 2.6, 0.3, 0, 1.3, -5);
    for (const x of [-8, 8]) box(g, 0xf3dfc0, 0.3, 1.2, 10, x, 0.6, 0);
    const P = Props;
    m.props.window = P.windowUnit(g, 1.7, -4.8);
    m.props.mat = P.electricMat(g, -5, -2.6);
    const h = P.heater(g, -2.3, -4); m.props.heater = h.set; m.props.rack = h.rack; wall(m, -2.3, -4, 1, 0.6);
    P.desk(g, 4.3, -4); wall(m, 4.3, -4, 1.7, 0.85);
    m.props.sparkler = P.sparklers(g, 4.1, -4);
    P.medicine(g, 6.6, -4.2); wall(m, 6.6, -4.2, 1.35, 0.7);
    P.kitchen(g, -7.2, 2); wall(m, -7.2, 2, 1.15, 2.7); wall(m, -7.25, -0.15, 1.05, 0.95);
    m.props.tv = P.tv(g, -0.3, -4.45); wall(m, -0.3, -4.45, 2.3, 0.7);
    P.sofa(g, 0, 0.3); wall(m, 0, 0.3, 2.8, 1.0);
    P.words(g, '비상 탈출구 →', 1.6, 0.4, 7.78, 1.95, 1.5, '#1f9d55', '#fff').rotation.y = -Math.PI / 2;
    rbox(g, 0xf4f4f0, 0.14, 2.0, 1.2, 7.85, 1.0, 1.5); rbox(g, 0x1f9d55, 0.16, 0.08, 0.5, 7.78, 1.0, 1.5);
    m.props.boxes = P.parcels(g, 7, 1.5);
    box(g, 0x7a9ad0, 1.8, 0.06, 0.9, 4, 0.05, 4.2); P.words(g, '현관', 0.9, 0.35, 4, 0.09, 4.2, '#7a9ad0', '#fff', true);
    for (const [sx, c] of [[3.55, 0xd84b4b], [4.45, 0x3b4a6b]]) for (const dx of [-0.11, 0.11]) rbox(g, c, 0.18, 0.13, 0.34, sx + dx, 0.14, 4.45);
    P.bathtub(g, -5.8, 4); wall(m, -5.8, 4, 1.8, 0.95);
    P.washstand(g, -3.8, 4); wall(m, -3.8, 4, 1.0, 0.75);
    m.props.mess = P.toys(g, 2.3, 2.3);
  })();

  // 마을
  (() => {
    const m = newMap('town', [-3, 87, -6, 6.6]), g = m.g;
    box(g, 0xdde8f5, 110, 0.2, 40, 42, -0.1, -3);
    box(g, 0xc9c2b8, 23, 0.04, 2.8, 8.5, 0.03, 1.2);          // 인도
    box(g, 0x596273, 23, 0.05, 3.6, 8.5, 0.03, 4.8);           // 차도
    for (let x = -2; x < 19; x += 2.4) box(g, 0xffd23e, 1.1, 0.02, 0.14, x, 0.07, 4.8);
    box(g, 0x596273, 4.4, 0.06, 24, 23.5, 0.04, -3);           // 건널목 차도
    for (let z = -0.4; z <= 2.8; z += 0.64) box(g, 0xffffff, 4.2, 0.02, 0.36, 23.5, 0.08, z);
    for (const x of [20.9, 26.1]) Props.signal(g, x, -1);
    wall(m, 8.5, -5.2, 24, 2.4);
    house(g, 1, -5.2, 0xffd9b0, 0xc4583f, '우리 집'); house(g, 7, -5.2, 0xcfe3ff, 0x4a6fb0); house(g, 14, -5.2, 0xe4d4ff, 0x7a5aa8);
    m.props.car = Props.car(g, 14.5, 4.2, 0x3a4152);
    house(g, 32, -5.2, 0xfff0c2, 0xe07a2f, '행복 빵집'); house(g, 39, -5.2, 0xbfc4d6, 0x2f3346, 'PC방 24시'); house(g, 46, -5.2, 0xd4f3dc, 0x2f9a6a, '어린이 도서관');
    wall(m, 39, -5.2, 19, 2.6);
    m.props.stall = Props.stall(g, 35.5, 3.6); wall(m, 35.5, 3.6, 2.2, 0.95);
    // 공원
    m.props.tree = tree(g, 54, -2.2, 1.25); wall(m, 54, -2.2, 0.6, 0.6);
    // 처음 셋은 주울 것, 나머지는 주변 풍경
    m.props.cones = [[53.1, -0.6], [54.9, -0.4], [54.1, 0.3], [52.9, -1.6], [55.4, -1.7], [53.6, -1.0]].map(([x, z], i) => {
      const c = Props.group(g, x, 0, z, i * 1.3), tilt = Props.group(c, 0, 0.14, 0); tilt.rotation.z = 1.15;
      [[0.16, -0.14], [0.14, -0.05], [0.115, 0.04], [0.085, 0.12]].forEach(([r, y], k) => Props.cyl(tilt, k % 2 ? 0x9a6a38 : 0x7a4f26, r * 0.55, 0.1, 0, y, 0, r, 7));
      return c;
    });
    Props.bench(g, 57, -3.8); wall(m, 57, -3.8, 2.1, 0.65);
    const pond = new T.Mesh(new T.CircleGeometry(1, 36), mat(0x9fdcf5)); pond.rotation.x = -Math.PI / 2; pond.scale.set(4.2, 3.2, 1); pond.position.set(63, 0.06, 2.4); g.add(pond);
    [[61.5, 1.6, 0.6], [64, 3, -0.4], [63, 1, 1.2]].forEach(([x, z, r]) => { box(g, 0xffffff, 1.4, 0.02, 0.05, x, 0.08, z).rotation.y = r; });
    Props.warning(g, '⚠ 얼음 위험', 59.2, -0.7);
    // 산길과 계곡
    const stream = box(g, 0x6cc4ee, 2.2, 0.05, 13, 74, 0.06, 0.4); m.props.stream = stream;
    box(g, 0x9b7048, 3, 0.18, 1.8, 74, 0.12, -3);
    for (const z of [-3.95, -2.05]) box(g, 0x7a5230, 3, 0.5, 0.1, 74, 0.45, z);
    for (const [x, z] of [[72.6, 0], [75.4, 1.5], [72.7, 3.4], [75.3, 5]]) ball(g, 0x8a929c, 0.45, x, 0.2, z, 0.3);
    const hill = group(g, 81, -7.5); cone(hill, 0xdde8f6, 7, 6.5, 0, 3.2, 0); cone(hill, 0xbfd0e8, 5, 4.5, 5, 2.2, -1);
    Props.warning(g, '⚠ 낙석·빙판', 79.6, -1.6);
    cone(g, 0xbfd0e8, 1.9, 1.6, 70.6, 0.8, 6.4); ball(g, 0x8a929c, 0.4, 71.6, 0.2, 5.2, 0.3);
    Props.warning(g, '⚠ 위험! 가파름', 69.2, 4.6);
    textSprite(g, '눈꽃 공원', 51, 2.2, -3.5, 2.4, '#2f9a6a', '#fff');
    // 나무, 눈사람, 가로등
    for (const [x, z, s] of [[-2, -3, 1], [4.5, -3, 0.7], [10.5, -3.4, 0.8], [18, -5, 1.2], [28.5, -5, 1], [29, 5.5, 0.8], [50, -5.5, 1.3], [52, 5.5, 1], [60, -5.6, 1.1], [68, -5.2, 1.4], [78, 4.5, 1.2], [82, 2, 1], [84, -2, 1.4], [45, 6, 0.9], [8, 7.8, 1], [31, 7.5, 1.1], [57, 7, 1.2], [66, 7.5, 1]]) tree(g, x, z, s);
    const snowman = group(g, 56, 4.3); ball(snowman, 0xffffff, 0.6, 0, 0.55, 0); ball(snowman, 0xffffff, 0.4, 0, 1.35, 0); cone(snowman, 0xff8a1f, 0.08, 0.4, 0, 1.35, 0.5).rotation.x = Math.PI / 2; for (const x of [-0.14, 0.14]) ball(snowman, 0x222, 0.05, x, 1.46, 0.36); wall(m, 56, 4.3, 1, 1);
    for (const x of [5, 17, 30, 43, 50]) { Props.lamp(g, x, -0.6); wall(m, x, -0.6, 0.25, 0.25); }
  })();

  // ───────── 눈 ─────────
  const N = 500, snowPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) snowPos.set([Math.random() * 30 - 15, Math.random() * 12, Math.random() * 24 - 12], i * 3);
  const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
  const snow = new T.Points(snowGeo, new T.PointsMaterial({ color: 0xffffff, size: 0.09 }));
  scene.add(snow);

  // ───────── 인물 ─────────
  const player = person({ coat: 0x2f7de0, hat: 0xe2483d, scarf: 0xffd23e });
  scene.add(player);
  const npcs = {};
  const NPC_STYLE = {
    동생: { coat: 0xffa8c8, hair: 0x5a3a26, scarf: 0x9be0c0, size: 0.72 },
    도윤: { coat: 0x3fa86a, hat: 0xf2a31e, scarf: 0xffffff },
    하린: { coat: 0x9a6ad8, hair: 0x2c1c14, scarf: 0xffc6d9 },
    서준: { coat: 0x8c95a6, hair: 0x241810, scarf: 0x555d6e, size: 1.05 },
    낯선사람: { coat: 0x555049, hat: 0x34302c, scarf: 0x6b645c, pants: 0x2b2926, size: 1.35 },
    어른: { coat: 0x2d5f7c, hair: 0x2c1c14, scarf: 0xd8d8d8, size: 1.35 },
    할머니: { coat: 0xb5546a, hair: 0xd8d8de, scarf: 0xfff0c2, size: 1.1 },
    아저씨: { coat: 0x8a6a3a, hair: 0x241810, scarf: 0x3fa86a, size: 1.35 },
    엄마: { coat: 0xe58a5a, hair: 0x3a2418, scarf: 0xffffff, size: 1.3 },
  };
  function npc(name, x, z, face = 0) {
    let n = npcs[name];
    if (!n) n = npcs[name] = person(NPC_STYLE[name]);
    maps[current].g.add(n); n.userData.mask.visible = false; n.position.set(x, 0, z); n.rotation.y = face; n.visible = true; n.userData.follow = false;
    return n;
  }
  function hideNpc(name) { if (npcs[name]) npcs[name].visible = false; }
  function clearNpcs() { Object.keys(npcs).forEach(hideNpc); }

  // ───────── 바닥 표시 고리 ─────────
  const rings = [];
  function ring(x, z, r, color) {
    const m = new T.Mesh(new T.RingGeometry(r * 0.72, r, 32), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: T.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.14, z); scene.add(m); rings.push(m); return m;
  }
  function clearRings() { rings.splice(0).forEach((r) => { scene.remove(r); r.geometry.dispose(); r.material.dispose(); }); }

  let current = 'home';
  function setMap(name, x, z) {
    current = name; near = null;
    for (const k in maps) maps[k].g.visible = k === name;
    player.position.set(x, 0, z); player.rotation.y = 0; snap = true;
  }
  const TIMES = {
    morning: [0xcfe9ff, 2.0, 1.4, 0xfff2d8],
    noon: [0xbfe0ff, 1.8, 1.4, 0xffffff],
    evening: [0xf4b58c, 1.5, 1.2, 0xffa860],
    night: [0x34406e, 1.2, 0.6, 0x9fb4ff],
  };
  function setTime(t) {
    const [bg, h, s, c] = TIMES[t];
    scene.background = new T.Color(bg); hemi.intensity = h; sun.intensity = s; sun.color.set(c);
  }

  const R = 0.34;
  function blocked(x, z) {
    return maps[current].walls.some(([a, b, c, d]) => x > a - R && x < b + R && z > c - R && z < d + R);
  }
  // 찻길: 건널목 말고는 들어갈 수 없다
  const road = (x, z) => current === 'town' && ((x < 19.9 && z > 2.95) || (x > 21.3 && x < 25.7 && (z < -0.45 || z > 2.85)));
  let warned = 0;
  function move(dx, dz) {
    const [a, b, c, d] = maps[current].bounds, p = player.position;
    const nx = Math.min(b, Math.max(a, p.x + dx)), nz = Math.min(d, Math.max(c, p.z + dz));
    if (road(nx, nz)) warned = performance.now();
    if (!blocked(nx, p.z) && !road(nx, p.z)) p.x = nx;
    if (!blocked(p.x, nz) && !road(p.x, nz)) p.z = nz;
  }

  let snap = true, shift = 0, shiftNow = 0, dist = 0;
  const look = new T.Vector3();
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; applyView();
  }
  function applyView() {
    const w = innerWidth, h = innerHeight;
    camera.setViewOffset(w, h, 0, shiftNow * h, w, h);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ───────── 움직임 ─────────
  const anims = [], waiting = new Set();
  function promise(start) {
    return new Promise((res, rej) => {
      const w = { rej }; waiting.add(w);
      start(() => { waiting.delete(w); res(); });
    });
  }
  const tween = (dur, fn) => promise((done) => anims.push({ t: 0, dur, fn, done }));
  const go = (name, pts, speed = 3.2) => promise((done) => { const n = name === 'me' ? player : npcs[name]; if (n) n.userData.path = { pts: pts.map((p) => [...p]), speed, done }; else done(); });
  function glide(obj, to, dur = 0.5, arc = 0) {
    const from = obj.position.clone();
    return tween(dur, (k) => { obj.position.set(from.x + (to[0] - from.x) * k, from.y + (to[1] - from.y) * k + Math.sin(k * Math.PI) * arc, from.z + (to[2] - from.z) * k); });
  }
  // 작은 알갱이가 피어오르는 효과 (연기, 불똥, 거품, 물방울)
  function puff(x, y, z, color, n = 10, rise = 1.4, size = 0.12) {
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(geo.ball, new T.MeshBasicMaterial({ color, transparent: true }));
      m.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.4); m.scale.setScalar(size * (0.5 + Math.random())); scene.add(m);
      const vx = (Math.random() - 0.5) * 0.8, vy = rise * (0.5 + Math.random()), y0 = m.position.y;
      anims.push({ t: 0, dur: 0.9 + Math.random() * 0.8, fn: (k, dt) => { m.position.x += vx * dt; m.position.y = y0 + vy * k; m.material.opacity = 1 - k; }, done: () => { scene.remove(m); m.material.dispose(); } });
    }
  }
  function cancel(err) {
    reel = null;
    anims.splice(0).forEach((a) => { if (a.t > 0) a.fn(1, 0); });
    Object.values(npcs).forEach((n) => { n.userData.path = null; n.userData.pose = null; });
    player.userData.pose = null; player.userData.path = null; player.userData.head.rotation.y = 0;
    for (const n of [player, ...Object.values(npcs)]) { (n.userData.held || []).forEach((o) => o.removeFromParent()); n.userData.held = []; }
    const list = [...waiting]; waiting.clear(); list.forEach((w) => w.rej(err));
  }
  // 손에 물건 들기
  function give(person, obj, hand = 1) {
    person.userData.arms[hand].add(obj); obj.position.set(0, -0.5, 0.08); (person.userData.held ||= []).push(obj); return obj;
  }

  let reel = null;
  const actors = () => [player, ...Object.values(npcs).filter((n) => n.visible)];
  const record = () => { reel = []; snapshot(); };
  let lastShot = '';
  function snapshot() { // 누가 움직인 장면만 담는다 (가만히 있던 시간은 되감지 않음)
    if (!reel) return;
    const now = actors().map((o) => [o, o.position.x, o.position.y, o.position.z, o.rotation.y]);
    const key = now.map((a) => `${a[1].toFixed(2)},${a[3].toFixed(2)}`).join();
    if (key === lastShot && reel.length) return;
    lastShot = key; reel.push(now);
    if (reel.length > 900) reel = reel.filter((_, i) => i % 2 === 0);
  }
  function rewind(dur) {
    const frames = reel || []; reel = null;
    if (!frames.length) return Promise.resolve();
    return tween(dur, (k) => {
      const now = frames[Math.round((1 - k) * (frames.length - 1))];
      for (const [o, x, y, z, r] of now) {
        const moved = Math.hypot(o.position.x - x, o.position.z - z) > 0.01;
        o.position.set(x, y, z); o.rotation.y = r;
        if (moved) walk(o, true, -0.03);
      }
    });
  }

  // 따라오는 친구는 나·다른 사람과 겹치지 않게 옆으로 비켜선다
  // 비스듬히 내려다보는 화면에서는 앞뒤 간격이 좁아 보이므로 z는 줄여서 잰다
  const GAP = 1.35, DEPTH = 0.7;
  function spread(dt) {
    const people = actors();
    people.forEach((n, i) => {
      if (!n.userData.follow || n.userData.path) return;
      for (const o of people) {
        if (o === n) continue;
        let dx = n.position.x - o.position.x, dz = (n.position.z - o.position.z) * DEPTH, d = Math.hypot(dx, dz);
        if (d >= GAP) continue;
        if (d < 0.01) { dx = Math.cos(i * 2.4); dz = Math.sin(i * 2.4); d = 0; } else { dx /= d; dz /= d; }
        const s = Math.min(GAP - d, dt * 5);
        n.position.x += dx * s; n.position.z += dz * s;
      }
    });
  }

  let near = null;
  function update(dt, lowFx, focus) {
    const k = camera.aspect < 1.4 ? Math.min(1.7, 1.4 / camera.aspect) : 1;
    const home = current === 'home';
    let tx = home ? player.position.x * (camera.aspect < 1 ? 0.85 : 0.5) : player.position.x + 1;
    let tz = home ? player.position.z * 0.35 : player.position.z * 0.45;
    let need = 0;
    if (focus) { // 갈 곳을 고를 때는 나와 모든 갈 곳이 한 화면에 보이게
      const xs = [player.position.x, ...focus.map((s) => s.at[0])], zs = [player.position.z, ...focus.map((s) => s.at[1])];
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      tx = (x0 + x1) / 2; tz = (z0 + z1) / 2 + 0.6;
      need = Math.min(34, Math.max(((x1 - x0) / 2 + 2.2) / (0.38 * camera.aspect), ((z1 - z0) / 2 + 2.5) / 0.34));
    }
    if (near) { tx = near[0]; tz = near[1]; }
    if (snap) { look.set(tx, 0.8, tz); snap = false; } else { const a = 1 - Math.exp(-dt * 6); look.x += (tx - look.x) * a; look.z += (tz - look.z) * a; }
    const want = near ? near[2] * Math.max(1, 1 / camera.aspect) : Math.max((home ? 12.5 : 11.5) * k, need);
    dist = dist ? dist + (want - dist) * Math.min(1, dt * 4) : want;
    camera.position.set(look.x, look.y + dist * 0.68, look.z + dist * 0.74);
    camera.lookAt(look);
    if (Math.abs(shift - shiftNow) > 0.001) { shiftNow += (shift - shiftNow) * Math.min(1, dt * 7); applyView(); }
    snow.visible = !lowFx && !home;
    if (snow.visible) {
      const a = snowGeo.attributes.position;
      for (let i = 0; i < N; i++) { let y = a.getY(i) - dt * 1.1; if (y < 0) y += 12; a.setY(i, y); }
      a.needsUpdate = true; snow.position.x = look.x;
    }
    const t = performance.now() / 1000;
    rings.forEach((r) => r.scale.setScalar(1 + Math.sin(t * 4) * 0.08));
    for (const n of Object.values(npcs)) {
      if (!n.visible) continue;
      let moving = false;
      const path = n.userData.path;
      if (path) {
        const [px, pz] = path.pts[0], dx = px - n.position.x, dz = pz - n.position.z, d = Math.hypot(dx, dz), st = path.speed * dt;
        if (d <= st) { n.position.set(px, 0, pz); path.pts.shift(); if (!path.pts.length) { n.userData.path = null; path.done(); } }
        else { n.position.x += dx / d * st; n.position.z += dz / d * st; n.rotation.y = Math.atan2(dx, dz); }
        moving = true;
      } else if (n.userData.follow) {
        const dx = player.position.x - n.position.x, dz = player.position.z - n.position.z, d = Math.hypot(dx, dz), seen = Math.hypot(dx, dz * DEPTH);
        if (seen > 1.5) { const s = Math.min(seen - 1.5, dt * 4); n.position.x += dx / d * s; n.position.z += dz / d * s; n.rotation.y = Math.atan2(dx, dz); moving = s > dt; }
      }
      else {
        const dx = player.position.x - n.position.x, dz = player.position.z - n.position.z;
        if (Math.hypot(dx, dz) < 7) { let t = Math.atan2(dx, dz) - n.rotation.y; t = Math.atan2(Math.sin(t), Math.cos(t)); n.rotation.y += t * Math.min(1, dt * 4); }
      }
      walk(n, moving, dt);
    }
    spread(dt);
    const mine = player.userData.path;
    if (mine) {
      const [px, pz] = mine.pts[0], dx = px - player.position.x, dz = pz - player.position.z, d = Math.hypot(dx, dz), st = mine.speed * dt;
      if (d <= st) { player.position.set(px, 0, pz); mine.pts.shift(); if (!mine.pts.length) { player.userData.path = null; mine.done(); } }
      else { player.position.x += dx / d * st; player.position.z += dz / d * st; player.rotation.y = Math.atan2(dx, dz); }
      walk(player, true, dt);
    } else if (player.userData.pushing > 0) { player.userData.pushing -= dt; walk(player, true, dt); }
    for (let i = anims.length - 1; i >= 0; i--) {
      const an = anims[i]; an.t += dt;
      const k = Math.min(1, an.t / an.dur); an.fn(k * k * (3 - 2 * k), dt);
      if (k >= 1) { anims.splice(i, 1); an.done(); }
    }
    snapshot();
    renderer.render(scene, camera);
  }

  const v = new T.Vector3();
  function project(x, y, z) {
    v.set(x, y, z).project(camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, front: v.z < 1 };
  }

  return { record, rewind, tween, go, glide, puff, cancel, give, player, npcs, maps, npc, hideNpc, clearNpcs, ring, clearRings, setMap, setTime, move, update, walk, project, setShift: (s) => { shift = s; }, closeup: (x, z, d = 5.5) => { near = x === undefined ? null : [x, z, d]; }, get current() { return current; }, get zoomed() { return !!near; }, get warnedAt() { return warned; } };
})();

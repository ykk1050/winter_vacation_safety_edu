// 물건 만들기: 둥근 상자, 무늬 그림, 전선 같은 도구와 집 안·마을의 물건들. 모두 코드로 직접 만든다.
const Props = (() => {
  const T = THREE;
  const mats = {};
  const mat = (c) => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
  const glowMat = (c) => mats['g' + c] || (mats['g' + c] = new T.MeshBasicMaterial({ color: c }));
  const glassMat = new T.MeshLambertMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.55 });

  function mesh(p, geo, c, x, y, z) {
    const m = new T.Mesh(geo, typeof c === 'number' ? mat(c) : c);
    m.position.set(x, y, z); p.add(m); return m;
  }
  const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };

  // 모서리가 둥근 상자
  const cache = {};
  function roundGeo(w, h, d, r) {
    const key = [w, h, d, r].join();
    if (cache[key]) return cache[key];
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const s = new T.Shape(), x = w / 2 - r, y = d / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    const bevel = Math.min(r * 0.6, h / 2.2);
    const g = new T.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 5 });
    g.rotateX(-Math.PI / 2); g.translate(0, -(h - bevel * 2) / 2, 0);
    return (cache[key] = g);
  }
  const rbox = (p, c, w, h, d, x, y, z, r = 0.08) => mesh(p, roundGeo(w, h, d, r), c, x, y, z);
  const box = (p, c, w, h, d, x, y, z) => mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z);
  const cyl = (p, c, r, h, x, y, z, r2 = r, seg = 16) => mesh(p, new T.CylinderGeometry(r, r2, h, seg), c, x, y, z);
  const ball = (p, c, r, x, y, z) => mesh(p, new T.SphereGeometry(r, 14, 10), c, x, y, z);
  const tube = (p, c, pts, r = 0.035) => mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))), 40, r, 6), c, 0, 0, 0);

  function texture(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  // 그림 한 장 붙인 납작한 판 (flat: 바닥에 눕히기)
  function decal(p, tex, w, h, x, y, z, flat) {
    const m = mesh(p, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true }), x, y, z);
    if (flat) m.rotation.x = -Math.PI / 2;
    return m;
  }
  function words(p, text, w, h, x, y, z, bg, fg, flat) {
    const tex = texture(512, Math.round(512 * h / w), (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      g.fillStyle = fg; g.font = `bold ${Math.min(ch * 0.66, cw / Math.max(3, text.length) * 1.15)}px "Noto Sans KR","Malgun Gothic",sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2 + 3, cw * 0.94);
    });
    return decal(p, tex, w, h, x, y, z, flat);
  }

  // ───── 집 안 ─────
  function electricMat(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0x9c6b4a, 2.5, 0.07, 1.8, 0, 0.04, 0, 0.14);                       // 가장자리 천
    const cloth = texture(512, 360, (c, w, h) => {
      c.fillStyle = '#e8c9a0'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#b98a5e'; c.lineWidth = 3; c.setLineDash([10, 8]);        // 누빔 바느질
      for (let i = -h; i < w; i += 62) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); }
      c.setLineDash([]); c.strokeStyle = '#a85b3c'; c.lineWidth = 9; c.strokeRect(24, 24, w - 48, h - 48);
      c.fillStyle = '#a85b3c'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('♨ 전기장판', w / 2, h - 44);
    });
    decal(g, cloth, 2.26, 1.58, 0, 0.082, 0, true);
    const warm = group(g);                                                       // 켜져 있을 때 올라오는 열기
    const waves = texture(128, 128, (c) => { c.strokeStyle = 'rgba(255,90,30,.85)'; c.lineWidth = 9; c.lineCap = 'round'; for (const ox of [30, 64, 98]) { c.beginPath(); c.moveTo(ox, 112); c.bezierCurveTo(ox - 24, 84, ox + 24, 56, ox, 18); c.stroke(); } });
    for (const [wx, wz] of [[-0.3, 0.15], [0.55, -0.25]]) decal(warm, waves, 0.55, 0.6, wx, 0.5, wz);
    // 베개와 개어 둔 이불
    rbox(g, 0xffffff, 0.45, 0.2, 0.95, -0.92, 0.18, 0, 0.1);
    for (let i = 0; i < 3; i++) rbox(g, [0x6f95d8, 0x8fb0e8, 0x6f95d8][i], 0.62, 0.09, 1.3, 0.82, 0.13 + i * 0.085, -0.06, 0.05);
    // 온도 조절기: 다이얼, 눈금, 빨간 불
    const c = group(g, 0.55, 0, 1.2, -0.15);
    rbox(c, 0xf2f2ee, 0.62, 0.17, 0.34, 0, 0.09, 0, 0.08);
    const knob = group(c, -0.13, 0.2, 0); cyl(knob, 0x3a3f4a, 0.12, 0.08, 0, 0, 0); box(knob, 0xffffff, 0.03, 0.01, 0.11, 0, 0.045, -0.05);
    words(c, '온도 1·2·3·4·5', 0.3, 0.09, 0.12, 0.177, 0.09, '#f2f2ee', '#333', true);
    const led = ball(c, glowMat(0xff2a1f), 0.05, 0.17, 0.19, -0.06);
    tube(g, 0x2f3440, [[0.55, 0.08, 0.8], [0.5, 0.06, 1.0], [0.5, 0.09, 1.1]]);
    // 콘센트까지 가는 전선
    const socket = group(g, -0.55, 0, 1.35);
    rbox(socket, 0xffffff, 0.3, 0.1, 0.3, 0, 0.06, 0, 0.06);
    for (const s of [-0.05, 0.05]) cyl(socket, 0x555555, 0.022, 0.02, s, 0.115, 0);
    const plug = rbox(g, 0x2f3440, 0.2, 0.16, 0.17, -0.55, 0.19, 1.35, 0.04);
    let cord = null, pulled = -1;
    const pull = (k) => {
      if (k === pulled) return; pulled = k;
      plug.position.set(-0.55 + k * 0.75, 0.19 - k * 0.08 + Math.sin(k * Math.PI) * 0.35, 1.35 + k * 0.45);
      if (cord) { cord.removeFromParent(); cord.geometry.dispose(); }
      const q = plug.position;
      cord = tube(g, 0x2f3440, [[0.24, 0.08, 1.22], [(0.24 + q.x) / 2, 0.05, (1.22 + q.z) / 2 + 0.3], [q.x, q.y, q.z]]);
    };
    const power = (on) => { warm.visible = on; led.material = glowMat(on ? 0xff2a1f : 0x6b7078); };
    g.userData.pull = pull;
    g.userData.dial = (k) => { knob.rotation.y = k * 2.4; power(k < 1); };
    g.userData.set = (on) => { power(on); knob.rotation.y = on ? 0 : 2.4; pull(on ? 0 : 1); };
    g.userData.set(true);
    return g;
  }

  // 전기난로와 옆에 널어 둔 빨래
  function heater(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0x4a505c, 0.95, 0.12, 0.5, 0, 0.07, 0, 0.05);
    rbox(g, 0xd9dde4, 0.95, 0.85, 0.28, 0, 0.55, -0.08, 0.12);
    rbox(g, 0x3a3f4a, 0.78, 0.6, 0.04, 0, 0.56, 0.07, 0.04);
    const coil = group(g);
    for (let i = 0; i < 3; i++) { const b = cyl(coil, glowMat(0xff7a1f), 0.035, 0.68, 0, 0.38 + i * 0.18, 0.11); b.rotation.z = Math.PI / 2; }
    for (let i = 0; i < 7; i++) box(g, 0xc4c9d2, 0.016, 0.62, 0.016, -0.33 + i * 0.11, 0.56, 0.17);
    cyl(g, 0x3a3f4a, 0.06, 0.05, 0.3, 1.0, -0.08);
    // 윗면의 큰 전원 손잡이와 빨간 표시등: set(1)이면 꺼진다
    const knob = group(g, 0.3, 1.05, -0.08); cyl(knob, 0x2b303a, 0.13, 0.1, 0, 0, 0); box(knob, 0xffffff, 0.04, 0.02, 0.2, 0, 0.06, 0.03);
    const lamp = ball(g, glowMat(0xff2a1f), 0.055, -0.3, 1.02, -0.02);
    const set = (k) => {
      knob.rotation.y = k * 1.9; lamp.visible = k < 0.95;
      coil.children.forEach((bar, i) => { bar.visible = k < 0.4 + (coil.children.length - 1 - i) * 0.25; });
    };
    const rack = group(p, x - 1.15, 0, z + 0.05);
    for (const sx of [-0.4, 0.4]) cyl(rack, 0xb8bec8, 0.03, 1.0, sx, 0.5, 0);
    const bar = cyl(rack, 0xb8bec8, 0.03, 0.86, 0, 1.0, 0); bar.rotation.z = Math.PI / 2;
    rbox(rack, 0xe2584d, 0.34, 0.6, 0.07, -0.19, 0.72, 0, 0.03); rbox(rack, 0x57b98a, 0.3, 0.44, 0.07, 0.2, 0.8, 0, 0.03);
    return { g, coil, rack, set };
  }

  // 약장: 서랍, 구급상자, 약병, 알약
  function medicine(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0xb98a58, 1.35, 1.0, 0.7, 0, 0.5, 0, 0.05);
    for (const y of [0.3, 0.72]) { rbox(g, 0xd0a472, 1.18, 0.34, 0.05, 0, y, 0.36, 0.02); rbox(g, 0x5d4126, 0.3, 0.05, 0.06, 0, y, 0.4, 0.02); }
    rbox(g, 0xffffff, 0.56, 0.36, 0.32, -0.33, 1.2, -0.05, 0.06); rbox(g, 0x444c5c, 0.2, 0.05, 0.05, -0.33, 1.42, -0.05, 0.02);
    box(g, 0xe23b3b, 0.22, 0.07, 0.02, -0.33, 1.2, 0.12); box(g, 0xe23b3b, 0.07, 0.22, 0.02, -0.33, 1.2, 0.12);
    cyl(g, 0x8a4b1f, 0.11, 0.3, 0.18, 1.15, 0.05); cyl(g, 0xffffff, 0.065, 0.09, 0.18, 1.35, 0.05); words(g, '감기약', 0.2, 0.11, 0.18, 1.15, 0.168, '#fff', '#333');
    const pack = group(g, 0.48, 1.02, 0.16, -0.4);
    rbox(pack, 0xd8dde6, 0.3, 0.03, 0.2, 0, 0, 0, 0.012);
    for (let i = 0; i < 6; i++) ball(pack, 0xffffff, 0.033, -0.09 + (i % 3) * 0.09, 0.025, i < 3 ? -0.045 : 0.045);
    words(g, '약 봉투  작년 12월', 0.55, 0.14, 0, 0.93, 0.392, '#fffbe8', '#8a3b1f');
    return g;
  }

  function tv(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0x8a6a4a, 2.3, 0.42, 0.6, 0, 0.3, 0, 0.04);
    for (const sx of [-1.0, 1.0]) box(g, 0x5d4126, 0.1, 0.12, 0.45, sx, 0.06, 0);
    for (const sx of [-0.55, 0.55]) { rbox(g, 0xa3805c, 0.95, 0.26, 0.03, sx, 0.3, 0.31, 0.01); ball(g, 0x3a2a1a, 0.035, sx, 0.3, 0.34); }
    rbox(g, 0x22262e, 0.55, 0.05, 0.3, 0, 0.54, -0.05, 0.02); box(g, 0x22262e, 0.12, 0.2, 0.06, 0, 0.64, -0.08);
    rbox(g, 0x1b1e25, 2.0, 1.15, 0.1, 0, 1.3, -0.08, 0.03);
    const screen = texture(384, 216, (c, w, h) => {
      c.fillStyle = '#15132a'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#5b2f6e'; c.beginPath(); c.moveTo(0, h); c.lineTo(110, 80); c.lineTo(200, 170); c.lineTo(270, 60); c.lineTo(w, h); c.fill();
      c.fillStyle = '#ffe14a'; for (const ex of [165, 225]) { c.beginPath(); c.arc(ex, 100, 10, 0, 7); c.fill(); }
      c.fillStyle = '#e02b2b'; c.beginPath(); c.arc(336, 42, 30, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('19', 336, 52); c.fillText('▶ 추천 영상', 100, 40);
    });
    const face = decal(g, screen, 1.86, 1.02, 0, 1.3, -0.02);
    g.userData.power = (on) => { face.visible = on; };
    rbox(g, 0x22262e, 0.13, 0.04, 0.36, 0.7, 0.53, 0.14, 0.015); ball(g, 0xe23b3b, 0.025, 0.7, 0.56, 0.02);
    return g;
  }

  function sofa(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0x4f7fc4, 2.7, 0.32, 1.0, 0, 0.26, 0, 0.1);
    for (const sx of [-0.56, 0.56]) rbox(g, 0x6c9ce0, 1.08, 0.2, 0.74, sx, 0.5, -0.07, 0.09);
    for (const sx of [-0.56, 0.56]) rbox(g, 0x6c9ce0, 1.08, 0.55, 0.24, sx, 0.78, 0.36, 0.11);
    for (const sx of [-1.24, 1.24]) rbox(g, 0x4f7fc4, 0.3, 0.55, 1.0, sx, 0.52, 0, 0.14);
    rbox(g, 0xffd05c, 0.36, 0.3, 0.14, -0.78, 0.74, 0.18, 0.07).rotation.z = 0.2;
    return g;
  }

  function desk(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0xc4935f, 1.7, 0.1, 0.85, 0, 0.72, 0, 0.03);
    for (const sx of [-0.75, 0.75]) for (const sz of [-0.33, 0.33]) box(g, 0x7f5a37, 0.09, 0.68, 0.09, sx, 0.34, sz);
    rbox(g, 0xb3834f, 0.55, 0.4, 0.75, 0.52, 0.47, 0, 0.02);
    return g;
  }
  // 불꽃 막대 한 묶음과 성냥갑
  function sparklers(p, x, z) {
    const g = group(p, x, 0.79, z);
    const pack = group(g, -0.25, 0, 0.05, 0.25);
    rbox(pack, 0xd93a3a, 0.62, 0.06, 0.46, 0, 0, 0, 0.02); words(pack, '★ 불꽃 막대 ★', 0.56, 0.16, 0, 0.034, 0.1, '#ffe14a', '#b01818', true);
    for (let i = 0; i < 4; i++) { const s = group(pack, -0.2 + i * 0.13, 0.07, -0.08); const stick = cyl(s, 0xb9bec7, 0.012, 0.5, 0, 0, 0); stick.rotation.x = Math.PI / 2; const tip = cyl(s, [0xe2b23b, 0x8a8f99][i % 2], 0.035, 0.28, 0, 0, -0.09); tip.rotation.x = Math.PI / 2; }
    rbox(g, 0x2f7de0, 0.28, 0.09, 0.19, 0.3, 0.02, 0.16, 0.015); words(g, '성냥', 0.2, 0.1, 0.3, 0.071, 0.16, '#fff', '#c22', true);
    return g;
  }

  function parcels(p, x, z) {
    const g = group(p, x, 0, z);
    [[0, 0.36, 0, 0.08, 0.8, 0.72, 0.75], [0.06, 1.0, 0.05, -0.18, 0.62, 0.56, 0.6], [-0.08, 0.3, 0.85, 0.22, 0.66, 0.6, 0.62]].forEach(([bx, y, bz, ry, w, h, d]) => {
      const b = group(g, bx, y, bz, ry);
      rbox(b, 0xc8995f, w, h, d, 0, 0, 0, 0.025);
      box(b, 0xe7cf9c, 0.14, 0.012, d + 0.01, 0, h / 2, 0); box(b, 0xe7cf9c, 0.14, 0.2, 0.012, 0, h / 2 - 0.1, d / 2);
      words(b, '택배 · 취급주의', w * 0.6, h * 0.28, 0.05, -0.05, d / 2 + 0.008, '#fff', '#333');
    });
    return g;
  }

  // 부엌: 조리대, 가스레인지(화구·손잡이), 냄비, 라면, 냉장고
  function kitchen(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0x8fbfae, 1.05, 0.82, 2.7, 0, 0.41, 0, 0.04);
    rbox(g, 0xf1ede4, 1.14, 0.1, 2.8, 0.02, 0.87, 0, 0.03);
    for (const dz of [-0.9, 0, 0.9]) { rbox(g, 0xa9d3c3, 0.04, 0.62, 0.82, 0.54, 0.4, dz, 0.01); rbox(g, 0x5b6470, 0.05, 0.05, 0.28, 0.58, 0.62, dz, 0.02); }
    rbox(g, 0x2b2f38, 0.8, 0.07, 1.6, 0, 0.95, -0.35, 0.03);
    for (const dz of [-0.75, 0.05]) {
      const ring = mesh(g, new T.TorusGeometry(0.22, 0.03, 8, 22), 0x8a909c, -0.06, 1.02, dz); ring.rotation.x = Math.PI / 2;
      cyl(g, 0x555b66, 0.1, 0.05, -0.06, 1.0, dz);
      for (let a = 0; a < 4; a++) box(g, 0x15171c, 0.04, 0.04, 0.2, -0.06 + Math.sin(a * Math.PI / 2) * 0.23, 1.04, dz + Math.cos(a * Math.PI / 2) * 0.23).rotation.y = a * Math.PI / 2;
      const knob = cyl(g, 0xe8e8e8, 0.065, 0.07, 0.43, 0.99, dz + 0.1); knob.rotation.x = 0.15;
    }
    const pot = group(g, -0.06, 1.2, -0.75, -0.5);
    cyl(pot, 0xe8b53a, 0.24, 0.26, 0, 0, 0, 0.21); cyl(pot, 0xd9a52c, 0.255, 0.04, 0, 0.14, 0); ball(pot, 0x333333, 0.05, 0, 0.2, 0);
    rbox(pot, 0x2b2b2b, 0.36, 0.06, 0.09, 0.4, 0.06, 0, 0.025);
    const ramen = group(g, 0.05, 1.0, 0.95, 0.5);
    rbox(ramen, 0xd8302a, 0.42, 0.13, 0.4, 0, 0, 0, 0.05); words(ramen, '라면', 0.32, 0.18, 0, 0.068, 0, '#ffd83d', '#b01818', true);
    const fridge = group(p, x - 0.05, 0, z - 2.15);
    rbox(fridge, 0xeef2f6, 1.05, 1.85, 0.95, 0, 0.93, 0, 0.1);
    box(fridge, 0xb8c0cc, 0.02, 0.03, 0.9, 0.53, 1.22, 0);
    for (const [y, h] of [[1.5, 0.35], [0.85, 0.5]]) rbox(fridge, 0x8b93a1, 0.06, h, 0.06, 0.56, y, 0.3, 0.025);
    box(fridge, 0xffd23e, 0.02, 0.22, 0.2, 0.535, 1.55, -0.18);
    return g;
  }

  function bathtub(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0xffffff, 1.8, 0.55, 0.95, 0, 0.32, 0, 0.3);
    rbox(g, 0x8fd2f5, 1.5, 0.06, 0.68, 0, 0.6, 0, 0.25);
    for (const [bx, bz, r] of [[-0.5, 0.1, 0.13], [-0.35, -0.12, 0.1], [-0.58, -0.14, 0.08], [0.2, 0.18, 0.09]]) ball(g, 0xffffff, r, bx, 0.64, bz);
    const duck = group(g, 0.4, 0.68, 0, 0.6); ball(duck, 0xffd83d, 0.12, 0, 0, 0); ball(duck, 0xffd83d, 0.08, 0.08, 0.12, 0); ball(duck, 0xff8a1f, 0.035, 0.16, 0.11, 0);
    cyl(g, 0xaab2bd, 0.04, 0.32, 0.82, 0.72, 0); box(g, 0xaab2bd, 0.24, 0.05, 0.07, 0.72, 0.87, 0);
    words(g, '욕실', 0.6, 0.2, 0, 0.3, 0.485, '#dff3ff', '#2a6b96');
    return g;
  }
  function washstand(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0xc9d8e6, 0.9, 0.62, 0.65, 0, 0.31, 0, 0.05);
    rbox(g, 0xffffff, 1.0, 0.2, 0.75, 0, 0.72, 0, 0.09);
    rbox(g, 0x9fd6ff, 0.62, 0.04, 0.42, 0, 0.83, 0.04, 0.02);
    cyl(g, 0xaab2bd, 0.035, 0.28, 0, 0.95, -0.27); box(g, 0xaab2bd, 0.06, 0.05, 0.22, 0, 1.07, -0.18);
    rbox(g, 0xff9fb8, 0.19, 0.09, 0.13, 0.38, 0.87, -0.2, 0.04);
    cyl(g, 0x58c08a, 0.07, 0.24, -0.38, 0.94, -0.2); box(g, 0xffffff, 0.11, 0.04, 0.04, -0.34, 1.09, -0.2);
    return g;
  }

  // 벽 창문. set(true)면 오른쪽 창이 열린다.
  function windowUnit(p, x, z) {
    const g = group(p, x, 1.6, z);
    const outside = texture(256, 128, (c, w, h) => { c.fillStyle = '#aedcff'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(0, 96, w, 32); c.fillStyle = '#3f7f62'; for (const tx of [50, 200]) { c.beginPath(); c.moveTo(tx - 28, 100); c.lineTo(tx, 36); c.lineTo(tx + 28, 100); c.fill(); } });
    decal(g, outside, 2.4, 1.2, 0, 0, 0);
    for (const y of [-0.66, 0.66]) rbox(g, 0xffffff, 2.6, 0.1, 0.14, 0, y, 0.03, 0.03);
    for (const sx of [-1.25, 1.25]) rbox(g, 0xffffff, 0.1, 1.4, 0.14, sx, 0, 0.03, 0.03);
    const pane = (px, pz) => { const s = group(g, px, 0, pz); box(s, glassMat, 1.16, 1.18, 0.02, 0, 0, 0); for (const sx of [-0.58, 0.58]) box(s, 0xe6ebf2, 0.07, 1.22, 0.06, sx, 0, 0); for (const y of [-0.59, 0.59]) box(s, 0xe6ebf2, 1.2, 0.07, 0.06, 0, y, 0); return s; };
    pane(-0.6, 0.05); const moving = pane(0.6, 0.11);
    for (const sx of [-1.55, 1.55]) rbox(g, 0xffb36b, 0.42, 1.55, 0.16, sx, -0.05, 0.08, 0.07);
    g.userData.slide = (k) => { moving.position.x = 0.6 - 1.05 * k; };
    g.userData.set = (open) => g.userData.slide(open ? 1 : 0);
    return g;
  }

  function toys(p, x, z) {
    const g = group(p, x, 0, z);
    for (const [bx, bz, c, ry] of [[0, 0, 0xe27b7b, 0.4], [0.55, 0.3, 0x6fbd6f, 0.9], [0.15, -0.5, 0xf0c75a, 0.1]]) rbox(g, c, 0.24, 0.24, 0.24, bx, 0.12, bz, 0.04).rotation.y = ry;
    ball(g, 0xef5b9c, 0.2, -0.45, 0.2, 0.45);
    const book = group(g, -0.2, 0.03, -0.15, 0.7); rbox(book, 0x5a6fd8, 0.55, 0.05, 0.4, 0, 0, 0, 0.015); words(book, '그림책', 0.4, 0.14, 0, 0.028, -0.06, '#fff', '#334', true);
    const car = group(g, 0.55, 0.12, -0.2, -0.6); rbox(car, 0x2fb5c9, 0.42, 0.12, 0.2, 0, 0, 0, 0.05); rbox(car, 0x2fb5c9, 0.2, 0.1, 0.18, -0.02, 0.1, 0, 0.04); for (const a of [-0.14, 0.14]) for (const b of [-0.11, 0.11]) { const w = cyl(car, 0x222222, 0.055, 0.04, a, -0.06, b); w.rotation.x = Math.PI / 2; }
    return g;
  }

  // ───── 마을 ─────
  function house(p, x, z, wall, roof, sign) {
    const g = group(p, x, 0, z);
    rbox(g, 0xaab0bb, 4.15, 0.25, 2.75, 0, 0.12, 0, 0.04);
    rbox(g, wall, 4, 2.5, 2.6, 0, 1.45, 0, 0.08);
    rbox(g, roof, 4.5, 0.3, 3.15, 0, 2.8, 0, 0.1);
    rbox(g, roof, 3.6, 0.3, 2.4, 0, 3.08, 0, 0.1);
    rbox(g, 0xffffff, 3.7, 0.22, 2.45, 0, 3.3, 0, 0.11);
    for (let i = 0; i < 9; i++) { const ice = cyl(g, 0xe4f4ff, 0.05, 0.14 + (i % 3) * 0.08, -2.0 + i * 0.5, 2.55 - (i % 3) * 0.04, 1.52, 0.004, 6); ice.castShadow = false; }
    rbox(g, 0xffffff, 0.98, 1.66, 0.08, -0.95, 0.95, 1.3, 0.03); rbox(g, 0x8a5a3a, 0.82, 1.54, 0.08, -0.95, 0.9, 1.34, 0.03); ball(g, 0xf2c14e, 0.06, -0.68, 0.9, 1.4);
    rbox(g, 0xffffff, 1.42, 1.08, 0.08, 0.95, 1.2, 1.3, 0.03); box(g, glowMat(0xffe9a0), 1.24, 0.9, 0.04, 0.95, 1.2, 1.34);
    box(g, 0xffffff, 0.06, 0.92, 0.04, 0.95, 1.2, 1.37); box(g, 0xffffff, 1.26, 0.06, 0.04, 0.95, 1.2, 1.37);
    rbox(g, 0xffffff, 1.5, 0.12, 0.2, 0.95, 0.64, 1.4, 0.05);
    if (sign) {
      for (let i = 0; i < 9; i++) rbox(g, i % 2 ? 0xffffff : roof, 0.42, 0.1, 0.5, -1.68 + i * 0.42, 1.88, 1.5, 0.04).rotation.x = 0.4;
      rbox(g, roof, 3.16, 0.66, 0.1, 0, 2.3, 1.36, 0.04); words(g, sign, 3.0, 0.54, 0, 2.3, 1.42, '#fffdf5', '#2b3550');
    } else { rbox(g, 0x8a5a3a, 0.4, 0.8, 0.4, 1.3, 3.4, -0.4, 0.04); rbox(g, 0xffffff, 0.48, 0.12, 0.48, 1.3, 3.83, -0.4, 0.05); }
    return g;
  }

  function car(p, x, z, color) {
    const g = group(p, x, 0, z);
    rbox(g, color, 2.5, 0.5, 1.3, 0, 0.55, 0, 0.22);
    rbox(g, color, 1.4, 0.5, 1.18, -0.18, 1.0, 0, 0.24);
    for (const sz of [-0.6, 0.6]) for (const sx of [-0.5, 0.14]) rbox(g, 0xbfe6ff, 0.56, 0.3, 0.02, sx, 1.03, sz, 0.008);
    rbox(g, 0xbfe6ff, 0.03, 0.3, 0.96, 0.53, 1.02, 0, 0.012); rbox(g, 0xbfe6ff, 0.03, 0.3, 0.96, -0.89, 1.02, 0, 0.012);
    for (const sz of [-0.42, 0.42]) { rbox(g, glowMat(0xfff2b0), 0.04, 0.14, 0.24, 1.25, 0.6, sz, 0.015); rbox(g, glowMat(0xd93030), 0.04, 0.14, 0.2, -1.25, 0.62, sz, 0.015); }
    for (const sz of [-0.74, 0.74]) rbox(g, color, 0.14, 0.14, 0.18, 0.55, 0.86, sz, 0.05);
    rbox(g, 0x8b93a1, 0.12, 0.14, 1.2, 1.24, 0.36, 0, 0.05); rbox(g, 0x8b93a1, 0.12, 0.14, 1.2, -1.24, 0.36, 0, 0.05);
    for (const a of [-0.78, 0.78]) for (const b of [-0.64, 0.64]) { const w = cyl(g, 0x1f232b, 0.31, 0.22, a, 0.31, b); w.rotation.x = Math.PI / 2; const h = cyl(g, 0xc9ced8, 0.15, 0.24, a, 0.31, b); h.rotation.x = Math.PI / 2; }
    for (const sz of [-0.655, 0.655]) box(g, 0xe8ecf2, 0.16, 0.04, 0.02, -0.1, 0.72, sz);
    return g;
  }

  // 길거리 가게: 줄무늬 천막, 이름 없는 형광 사탕, 덜 익은 꼬치
  function stall(p, x, z) {
    const g = group(p, x, 0, z);
    rbox(g, 0xa87445, 2.2, 0.75, 0.95, 0, 0.39, 0, 0.04);
    rbox(g, 0xf3e2c4, 2.3, 0.08, 1.05, 0, 0.8, 0, 0.02);
    for (const sx of [-1.08, 1.08]) cyl(g, 0x6b7078, 0.04, 1.4, sx, 1.5, -0.42);
    for (let i = 0; i < 8; i++) rbox(g, i % 2 ? 0xffffff : 0xff5f8d, 0.3, 0.07, 0.62, -1.05 + i * 0.3, 2.22, -0.28, 0.025).rotation.x = 0.25;
    [0xff2e63, 0x2ee6a6, 0xffe22e, 0x8a2eff].forEach((c, i) => {
      const jx = -0.85 + i * 0.32;
      for (let n = 0; n < 7; n++) ball(g, c, 0.07, jx + Math.cos(n * 2.1) * 0.07, 0.9 + n * 0.028, 0.14 + Math.sin(n * 2.1) * 0.07);
      cyl(g, glassMat, 0.14, 0.32, jx, 1.0, 0.14); cyl(g, 0xd9534f, 0.15, 0.05, jx, 1.18, 0.14);
    });
    rbox(g, 0x555b66, 0.6, 0.08, 0.5, 0.68, 0.88, 0.14, 0.02);
    for (let i = 0; i < 4; i++) { const sx = 0.47 + i * 0.14; box(g, 0xd9b98c, 0.02, 0.02, 0.56, sx, 0.95, 0.14); for (let n = 0; n < 3; n++) ball(g, 0xf3c9b8, 0.05, sx, 0.97, -0.02 + n * 0.12); }
    words(g, '무조건 100원!', 1.5, 0.3, 0, 0.45, 0.485, '#fff27a', '#d0214f');
    return g;
  }

  function bench(p, x, z) {
    const g = group(p, x, 0, z);
    for (let i = 0; i < 3; i++) rbox(g, 0xb57f4c, 2.1, 0.08, 0.19, 0, 0.5, -0.22 + i * 0.22, 0.025);
    for (const y of [0.78, 1.02]) rbox(g, 0xb57f4c, 2.1, 0.18, 0.07, 0, y, -0.36, 0.025);
    for (const sx of [-0.9, 0.9]) { box(g, 0x3c4656, 0.1, 0.5, 0.55, sx, 0.25, 0); box(g, 0x3c4656, 0.08, 0.65, 0.08, sx, 0.8, -0.4); }
    rbox(g, 0xffffff, 0.5, 0.06, 0.18, 0.7, 0.57, -0.2, 0.03);
    return g;
  }
  function lamp(p, x, z) {
    const g = group(p, x, 0, z);
    cyl(g, 0x3c4656, 0.14, 0.2, 0, 0.1, 0, 0.18); cyl(g, 0x3c4656, 0.06, 2.4, 0, 1.3, 0);
    cyl(g, glowMat(0xffe9a0), 0.17, 0.3, 0, 2.62, 0, 0.12, 8); cyl(g, 0x3c4656, 0.02, 0.18, 0, 2.86, 0, 0.26, 8);
    return g;
  }
  function signal(p, x, z) {
    const g = group(p, x, 0, z);
    cyl(g, 0x5b6470, 0.08, 2.5, 0, 1.25, 0);
    rbox(g, 0x242a33, 0.46, 0.95, 0.28, 0, 2.85, 0, 0.1);
    ball(g, 0x5a2b2b, 0.14, 0, 3.08, 0.13); ball(g, glowMat(0x35e06a), 0.14, 0, 2.64, 0.13);
    return g;
  }
  function warning(p, text, x, z) {
    const g = group(p, x, 0, z);
    for (const sx of [-0.6, 0.6]) cyl(g, 0x6b7078, 0.045, 0.85, sx, 0.42, 0);
    rbox(g, 0x22262e, 2.06, 0.62, 0.08, 0, 1.05, 0, 0.03);
    words(g, text, 1.94, 0.5, 0, 1.05, 0.05, '#ffe14a', '#b00000');
    return g;
  }

  return { group, box, rbox, cyl, ball, words, electricMat, heater, medicine, tv, sofa, desk, sparklers, parcels, kitchen, bathtub, washstand, windowUnit, toys, house, car, stall, bench, lamp, signal, warning };
})();

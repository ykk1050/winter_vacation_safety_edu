// 작아서 잘 안 보이는 물건을 크게 보여 주는 그림 (코드로 직접 그린 SVG)
const Pictures = (() => {
  const svg = (body) => `<svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" role="img">${body}</svg>`;
  const tag = (x, y, t) => `<g><rect x="${x - 70}" y="${y - 24}" width="140" height="44" rx="14" fill="#243250"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="24" font-weight="800" fill="#fff">${t}</text></g>`;
  const match = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-5" y="-4" width="10" height="112" rx="3" fill="#e8c48a" stroke="#a97f45" stroke-width="2"/><ellipse cx="0" cy="-8" rx="10" ry="15" fill="#d92d20" stroke="#8d150c" stroke-width="2"/></g>`;
  const stick = (x, a) => `<g transform="translate(${x} 250) rotate(${a})"><rect x="-3" y="-60" width="6" height="110" fill="#aab1bd"/><rect x="-10" y="-190" width="20" height="135" rx="10" fill="#8b7355" stroke="#5c4a34" stroke-width="3"/><g fill="#d9c08a"><circle cx="-3" cy="-170" r="3"/><circle cx="4" cy="-140" r="3"/><circle cx="-2" cy="-105" r="3"/><circle cx="3" cy="-80" r="3"/></g></g>`;
  return {
    fire: svg(`<rect width="640" height="360" rx="18" fill="#fff3df"/>
      ${stick(105, -14)}${stick(150, -2)}${stick(195, 11)}
      <path d="M80 215 H222 L208 320 H96 Z" fill="#d93a3a" stroke="#8d1f1f" stroke-width="4"/>
      <text x="151" y="262" text-anchor="middle" font-size="24" font-weight="800" fill="#ffe14a">★ 불꽃 ★</text>
      <rect x="330" y="205" width="230" height="95" rx="10" fill="#2f7de0" stroke="#1b4f96" stroke-width="4"/>
      <rect x="352" y="150" width="186" height="80" rx="6" fill="#caa06a" stroke="#8a6436" stroke-width="4"/>
      ${match(385, 150, -8)}${match(418, 144, 3)}${match(450, 150, -3)}${match(483, 143, 7)}${match(514, 150, 12)}
      <rect x="330" y="225" width="230" height="75" rx="8" fill="#2f7de0" stroke="#1b4f96" stroke-width="4"/>
      <rect x="348" y="240" width="194" height="44" rx="8" fill="#fff"/><text x="445" y="271" text-anchor="middle" font-size="28" font-weight="800" fill="#c22">성 냥</text>
      <g transform="translate(585 110) rotate(28)">${match(0, 10, 0)}<path d="M0 -62 C30 -30 26 2 0 4 C-26 2 -30 -28 0 -62Z" fill="#ff8a1f"/><path d="M0 -36 C13 -18 12 -3 0 -2 C-12 -3 -13 -18 0 -36Z" fill="#ffe14a"/></g>
      ${tag(150, 40, '불꽃 막대')}${tag(440, 40, '성냥')}`),
    medicine: svg(`<rect width="640" height="360" rx="18" fill="#e9f4ff"/>
      <g transform="rotate(-4 220 180)"><rect x="70" y="40" width="300" height="285" rx="10" fill="#fffdf4" stroke="#c9bfa0" stroke-width="4"/>
      <rect x="70" y="40" width="300" height="56" rx="10" fill="#4c9f70"/><text x="220" y="78" text-anchor="middle" font-size="28" font-weight="800" fill="#fff">○○약국 약 봉투</text>
      <g font-size="25" fill="#243250"><text x="95" y="138">이름 : 콩이</text><text x="95" y="184">증상 : 감기</text><text x="95" y="230" fill="#c22" font-weight="800">지은 날 : 2025년 12월</text><text x="95" y="276">3일 동안 드세요</text></g></g>
      <rect x="455" y="90" width="70" height="40" rx="8" fill="#fff" stroke="#aaa" stroke-width="3"/><rect x="425" y="126" width="130" height="190" rx="22" fill="#8a4b1f"/><rect x="437" y="180" width="106" height="90" rx="8" fill="#fff"/><text x="490" y="217" text-anchor="middle" font-size="24" font-weight="800" fill="#243250">감기</text><text x="490" y="250" text-anchor="middle" font-size="24" font-weight="800" fill="#243250">시럽</text>`),
  };
})();

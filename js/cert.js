// 끝까지 마치면 받는 '안전한 겨울방학 확인 인증서'. 이름은 이 기기(localStorage)에만 저장한다.
const Cert = (() => {
  const show = (id, on) => $(id).classList.toggle('hidden', !on);
  const FONT = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const record = () => Store.get('cert', null);
  const earned = () => !!record();
  function earn(met) {
    const d = new Date();
    Store.set('cert', { ...record(), met, date: `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일` });
    memory = Store.get('cert', { met, date: `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일` });
  }
  let memory = null; // 저장이 막힌 기기에서도 이번에는 받을 수 있게

  function draw(name, { met, date }) {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1130;
    const g = c.getContext('2d');
    const text = (t, y, size, color = '#243250', weight = 500, max = 1340, x = 800) => {
      let s = size;
      do { g.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (g.measureText(t).width > max && s > 12);
      g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y);
    };
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 1600, 1130);
    g.strokeStyle = '#2f6fd0'; g.lineWidth = 18; g.strokeRect(30, 30, 1540, 1070);
    g.strokeStyle = '#ffb23e'; g.lineWidth = 6; g.strokeRect(62, 62, 1476, 1006);
    for (const [x, y] of [[145, 145], [1455, 145], [145, 985], [1455, 985]]) {
      g.strokeStyle = '#8fd4ff'; g.lineWidth = 9; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(a) * 46, y - Math.sin(a) * 46); g.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); g.stroke(); }
    }
    text('❄ 눈꽃마을 ❄', 160, 40, '#e06a3c', 800);
    text('안전한 겨울방학 확인 인증서', 270, 92, '#2f6fd0', 900);
    text(`${name} 어린이`, 425, 66, '#243250', 800);
    g.fillStyle = '#ffb23e'; g.fillRect(350, 478, 900, 5);
    text('위 어린이는 눈꽃마을의 겨울방학 첫날을 끝까지 안전하게 마치고', 570, 40);
    text(`안전 수칙 ${met}개를 확인하였기에 이 인증서를 드립니다.`, 635, 40);
    text('겨울방학에도 안전 수칙을 꼭 지키기로 약속해요!', 725, 36, '#2e7d5b', 800);
    text(date, 840, 36);
    text('눈꽃 요정 포롱이', 930, 48, '#243250', 900, 600, 760);
    // 도장
    g.save(); g.translate(1110, 930); g.rotate(-0.18);
    g.strokeStyle = '#d94436'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 82, 0, Math.PI * 2); g.stroke();
    text('안전', -24, 42, '#d94436', 900, 130, 0); text('지킴이', 28, 40, '#d94436', 900, 130, 0);
    g.restore();
    text(`Created by gamtudyssam using AI · ${VERSION}`, 1040, 24, '#667');
    return c.toDataURL('image/png');
  }

  function preview(name) {
    const url = draw(name, record() || memory);
    $('certImg').src = url; $('certSave').href = url;
    show('certPick', false); show('certShow', true); $('cert').scrollTop = 0;
  }
  function ask() {
    show('certPick', true); show('certShow', false); $('cert').scrollTop = 0;
    $('certName').value = (record() || memory).name || '';
  }

  function open() {
    const data = record() || memory;
    if (!data) return;
    show('cert', true);
    if (data.name) preview(data.name); else ask();
  }

  $('certPick').onsubmit = (e) => {
    e.preventDefault();
    const name = $('certName').value.trim();
    if (!name) { $('certName').focus(); return; }
    $('certName').blur(); Sound.play('finish');
    memory = { ...(record() || memory), name };
    Store.set('cert', memory);
    preview(name);
  };
  $('certRedo').onclick = ask;
  document.querySelectorAll('.certClose').forEach((b) => { b.onclick = () => show('cert', false); });

  return { earn, earned: () => earned() || !!memory, open };
})();

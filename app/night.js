// 🌙 메이드 화면 「밤바다 한 판」 (2027-01-02 소장님, 허브 새 첫 화면과 같은 결) — 그림 · 시간 줄 · 객실 줄 · 아래 메뉴
//   관리자 화면은 app.js 의 예전 카드 그대로. 모양은 night.css, 누르기(data-…)는 전부 app.js 가 받던 것 그대로
const P = {
  clean: '<path d="M4 20h16M6 20l2-8h8l2 8M12 12V3"/>',
  bag: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5h6v2M9 11v5M15 11v5"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  work: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 15l2 2 4-4M9 3v4M15 3v4"/>',
  bowl: '<path d="M3 12h18a9 9 0 01-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>',
  bed: '<path d="M3 18V7M3 13h18v5M21 18v-5a3 3 0 00-3-3h-7v3M7 11.5a1.5 1.5 0 100-.01"/>',
  bell: '<path d="M6 17h12l-1.500-2.500V10a4.500 4.500 0 00-9 0v4.500zM10.500 20h3"/>',
  belloff: '<path d="M6 17h12l-1.500-2.500V10a4.500 4.500 0 00-9 0v4.500zM10.500 20h3M4 4l16 16"/>',
  snd: '<path d="M4 10v4h3l5 4V6L7 10zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>',
  mute: '<path d="M4 10v4h3l5 4V6L7 10zM16 9.500l5 5M21 9.500l-5 5"/>',
  ck: '<circle cx="12" cy="12" r="9"/><path d="M8 12.300l2.800 2.700L16 9.500"/>'
};
export const ic = k => '<svg class="n-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[k] + '</svg>';
// 다른 파일(더티 요청 · 출퇴근)이 만든 글의 이모지를 남색 판 위에서는 선 그림으로
export const plain = h => String(h).replace(/🛏\s*/g, ic('bed')).replace(/🔔\s*/g, ic('bell')).replace(/🕘\s*/g, '');

// ---------- 시간 줄: 8시 ~ 18시. G = [{ k: 색, name, items: [{ t: 'HH:MM' | '', rooms: [호실] }] }]
const A0 = 8 * 60, A1 = 18 * 60;
const mins = t => { const p = String(t).split(':'); return Number(p[0]) * 60 + Number(p[1]); };
const pos = t => Math.min(100, Math.max(0, (mins(t) - A0) / (A1 - A0) * 100));
const hourTxt = t => Number(t.slice(0, 2)) + '시' + (t.slice(3) === '00' ? '' : ' ' + Number(t.slice(3)) + '분');
export function axis(now, G, esc) {
  G = G.filter(g => g.items.length);
  const ev = {}; G.forEach(g => g.items.forEach(i => { if (i.t && !ev[i.t]) ev[i.t] = g.k; }));
  const ts = Object.keys(ev).sort();
  return '<div class="n-ax"><div class="n-l"><i style="width:' + pos(now).toFixed(1) + '%"></i>' + ts.map(t => '<u class="' + ev[t] + '" style="left:' + pos(t).toFixed(1) + '%"></u>').join('') + '<em style="left:' + pos(now).toFixed(1) + '%"></em></div>' +
    '<div class="n-tk"><span class="now" data-p="' + pos(now).toFixed(1) + '">지금 ' + esc(now) + '</span>' + ts.map(t => '<span data-t="' + esc(t) + '" data-p="' + pos(t).toFixed(1) + '">' + hourTxt(t) + '</span>').join('') +
    (ev['08:00'] ? '' : '<span data-p="0">8시</span>') + (ev['18:00'] ? '' : '<span data-p="100">18시</span>') + '</div>' +
    G.map(g => '<div class="n-tr ' + g.k + '"><span>' + g.name + '</span>' + g.items.map(i => '<em data-t="' + esc(i.t) + '"' + (i.t ? ' data-p="' + pos(i.t).toFixed(1) + '"' : '') + '>' + (i.t ? '<small>' + esc(i.t) + '</small>' : '') +
      i.rooms.map(r => '<button data-jump="' + esc(r) + '">' + esc(r) + '</button>').join('') + '</em>').join('') + '</div>').join('') + '</div>';
}
// 호실을 그 시각 바로 아래에 놓음. 겹치거나 넘치면 그 줄은 「시각 호실」을 차례로 (여러 방 · 좁은 휴대폰)
export function fit() {
  const ax = document.querySelector('.n-ax'); if (!ax || !ax.clientWidth) return;
  const W = ax.clientWidth, put = (w, p, lo, hi) => Math.min(hi - w, Math.max(lo, p / 100 * W - w / 2)), used = [], seen = {};
  ax.querySelectorAll('.n-tk span').forEach(s => {
    s.hidden = false; const w = s.offsetWidth, x = put(w, Number(s.dataset.p), 0, W), ok = !used.some(u => x < u[1] + 8 && x + w > u[0] - 8);
    s.hidden = !ok; if (ok) { used.push([x, x + w]); s.style.left = x + 'px'; if (s.dataset.t) seen[s.dataset.t] = 1; }
  });
  ax.querySelectorAll('.n-tr').forEach(r => {
    r.classList.remove('abs'); const L = [...r.querySelectorAll('em')]; L.forEach(e => { e.style.left = ''; });
    if (L.some(e => !e.dataset.p)) return;
    r.classList.add('abs'); L.forEach(e => e.classList.toggle('tm', !seen[e.dataset.t]));
    let end = r.firstElementChild.offsetWidth + 10, ok = true;
    const X = L.map(e => { const w = e.offsetWidth, x = put(w, Number(e.dataset.p), end, W); if (w > W - end || Math.abs(x + w / 2 - Number(e.dataset.p) / 100 * W) > w / 2 + 26) ok = false; end = x + w + 10; return x; });
    if (ok) L.forEach((e, i) => { e.style.left = X[i] + 'px'; }); else r.classList.remove('abs');
  });
}

// ---------- 아래 메뉴
export const PAGE = { mywork: 'work', myoff: 'off', lost: 'lost', lunch: 'lunch' };
export function tabsHtml(offNew) {
  const b = (id, k, name, at, cls) => '<button data-tab="' + id + '"' + (cls ? ' class="' + cls + '"' : '') + at + '>' + ic(k) + '<span>' + name + '</span>' + (id === 'off' && offNew ? '<span class="dot" aria-label="새로 나온 휴무가 있어요"></span>' : '') + '</button>';
  return b('home', 'clean', '오늘 정비', '') + b('lost', 'bag', '습득물', ' data-lostbtn="1"') + b('off', 'cal', '내 휴무', ' data-off="open"') + b('work', 'work', '내 근무', ' data-mw="open"', 'mw-btn') + b('lunch', 'bowl', '점심', ' data-lunch="1"');
}

// ---------- 휴대폰 위아래 표시줄 (1/2 소장님 「가려지거나 하진 않겠지?」)
//   홈 화면에 설치한 안드로이드 크롬은 화면을 표시줄 밑까지 그려 놓고 자리 크기를 0 으로 알려 줄 때가 있음 (11/22 습득물 화면이 이렇게 가려졌음)
//   화면이 휴대폰 전체 높이인데 자리가 0 이면 직접 비움: 위 34px · 아래 48px(단추 세 개 줄). 제대로 알려 주면 그 값을 그대로 씀
export function bars() {
  if (!/Android/i.test(navigator.userAgent) || window.top !== window) return;
  const root = document.documentElement, pr = document.createElement('i');
  pr.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';
  document.body.appendChild(pr);
  const look = () => {
    const gap = screen.height - innerHeight; if (gap > 120) return;   // 자판이 올라온 동안은 그대로 (주소 줄이 있는 인터넷 창도 여기)
    const c = getComputedStyle(pr), full = gap < 44 && matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
    root.style.setProperty('--satx', full && !parseFloat(c.paddingTop) ? '34px' : '0px');
    root.style.setProperty('--sabx', full && !parseFloat(c.paddingBottom) ? '48px' : '0px');
  };
  look(); [500, 2000].forEach(t => setTimeout(look, t));
  addEventListener('resize', () => setTimeout(look, 100)); document.addEventListener('visibilitychange', look);
}

// 🛏 층별 담당 현황 (2026-12-09) — 허브 hub/floors/ 와 같은 문서 floors/current 를 메이드 휴대폰에서 보기만
// 읽기 규칙은 v39 부터 이미 등록 휴대폰(메이드) 허용 → 규칙 변경 없음. 고치기 · 카톡 이미지는 허브(소장 · 부소장)에서만.
// 내 이름이 들어간 칸 · 줄은 노란색으로 저절로 표시 (검색 안 해도 됨)

const norm = s => String(s == null ? '' : s).replace(/\s+/g, '');
const same = (a, b) => !!a && !!b && norm(a) === norm(b);

// 내 층: { a:[층], b:[층], l:[층] }
export function mine(doc, me) {
  const o = { a: [], b: [], l: [] };
  if (!doc || !me) return o;
  (doc.rows || []).forEach(r => {
    if (same(r.a, me)) o.a.push(r.f);
    if (same(r.b, me)) o.b.push(r.f);
    if ((r.linen || []).some(n => same(n, me))) o.l.push(r.f);
  });
  return o;
}
const fl = a => a.map(f => f + '층').join(' · ');
function mineText(m) {
  const t = [];
  if (m.a.length) t.push('A키 ' + fl(m.a));
  if (m.b.length) t.push('B키 ' + fl(m.b));
  if (m.l.length) t.push('린넨실 ' + fl(m.l));
  return t.join('  ·  ');
}

// 오늘 화면 맨 아래 한 줄 카드 (누르면 전체 표)
export function card(doc, me, esc) {
  if (!doc || !(doc.rows || []).length) return '';
  const t = mineText(mine(doc, me));
  return '<button class="flcard" data-floors="1"><span class="flic" aria-hidden="true">🛏</span><span class="fltx"><b>층별 담당 현황</b><small>' +
    (t ? '내 층 · ' + esc(t) : 'A키 · B키 · 린넨실 사용자') + '</small></span><span class="flgo" aria-hidden="true">›</span></button>';
}

// 공지 글 모양 (허브와 같은 약속): ※ 빨강 · ! 빨강(! 는 숨김) · == 노란 형광 · 1. / 2) 굵게 · 빈 줄 간격
function fmt(t, esc) {
  return String(t || '').split('\n').map(L => {
    if (!L.trim()) return '<p class="gap"></p>';
    if (/^==/.test(L)) return '<p class="hl"><span>' + esc(L.replace(/^==/, '')) + '</span></p>';
    let c = '', x = L;
    if (/^!/.test(x)) { c = 'rd'; x = x.slice(1); } else if (/^\s*※/.test(x)) c = 'rd'; else if (/^\s*\d+[.)]/.test(x)) c = 'bo';
    return '<p class="' + c + '">' + esc(x) + '</p>';
  }).join('');
}

// 전체 표 (아래에서 올라오는 창)
export function sheet(doc, me, esc) {
  if (!doc) return '<h3>🛏 층별 담당 현황</h3><p>표를 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.</p><div class="acts"><button data-x="1">닫기</button></div>';
  const m = mine(doc, me), t = mineText(m), fx = doc.fixed || [], nb = doc.noB || [];
  const nm = n => n ? (same(n, me) ? '<mark>' + esc(n) + '</mark>' : esc(n)) : '';
  const rows = (doc.rows || []).map(r => {
    const my = m.a.indexOf(r.f) >= 0 || m.b.indexOf(r.f) >= 0 || m.l.indexOf(r.f) >= 0;
    const ln = r.use ? '<span class="fluse">' + esc(r.use) + '</span>' : (r.linen || []).map(nm).join(', ');
    return '<div class="flr' + (my ? ' me' : '') + '"><span class="flf">' + esc(r.f) + '층' + (fx.indexOf(r.f) >= 0 ? '<small>고정</small>' : '') + '</span>' +
      '<span class="flk">' + nm(r.a) + '</span><span class="flk">' + (nb.indexOf(r.f) >= 0 ? '<span class="flno">—</span>' : nm(r.b)) + '</span><span class="fll">' + ln + '</span></div>';
  }).join('');
  const notes = (doc.notes || []).map(n => '<p>※ ' + esc(n) + '</p>').join('');
  const nt = [['층 변경 공지', doc.notice], ['고정층 · 키 배정 기준', doc.notice2]].filter(x => x[1]);
  return '<h3>🛏 층별 담당 현황</h3>' +
    (doc.period ? '<p class="flper">적용기간 ' + esc(doc.period) + '</p>' : '') +
    (t ? '<div class="flme"><b>' + esc(me) + ' 님</b>' + esc(t) + '</div>' : (me ? '<div class="flme none">' + esc(me) + ' 님 이름은 표에 없어요. 다르면 사무실에 말씀해 주세요.</div>' : '')) +
    '<div class="fltab"><div class="flr flh"><span>층</span><span>A키</span><span>B키</span><span>린넨실 사용자</span></div>' + rows + '</div>' +
    (notes ? '<div class="flnote">' + notes + '</div>' : '') +
    nt.map(x => '<details class="flnt"><summary>' + esc(x[0]) + '</summary><div class="flntb">' + fmt(x[1], esc) + '</div></details>').join('') +
    (doc.updated ? '<p class="flupd">최종 수정 ' + esc(String(doc.updated).replace(/:\d\d$/, '')) + '</p>' : '') +
    '<div class="acts"><button data-x="1">닫기</button></div>';
}

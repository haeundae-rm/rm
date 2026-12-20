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
// 🔑 A키 · B키 담당 객실 (2026-12-20 소장님, 「A키·B키 층 담당 제도 안내」 11/8): 한 층 17실 — A키(정) 12실 · B키(부) 5실. B키 없는 층(noB)은 A키가 층 전체
export const A_ROOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14], B_ROOMS = [10, 11, 15, 16, 17];
const A_TXT = '1~9 · 12 · 13 · 14호', B_TXT = '10 · 11 · 15 · 16 · 17호';
const flA = (a, nb) => { const w = a.filter(f => nb.indexOf(f) >= 0), p = a.filter(f => nb.indexOf(f) < 0);
  return [p.length ? fl(p) + ' (' + A_TXT + ')' : '', w.length ? fl(w) + ' (층 전체)' : ''].filter(Boolean).join(' · '); };
function mineRooms(m, nb) {
  const t = [];
  if (m.a.length) t.push('A키 ' + flA(m.a, nb));
  if (m.b.length) t.push('B키 ' + fl(m.b) + ' (' + B_TXT + ')');
  if (m.l.length) t.push('린넨실 ' + fl(m.l));
  return t;
}
// 담당 객실 띠: 1~17호 칸마다 A · B (내 키는 진하게)
function keyBox(m, nb) {
  const my = { A: m.a.some(f => nb.indexOf(f) < 0), B: m.b.length > 0 };
  const cell = n => { const k = B_ROOMS.indexOf(n) >= 0 ? 'B' : 'A'; return '<span class="flc ' + k.toLowerCase() + (my[k] ? ' my' : '') + '"><b>' + n + '</b><i>' + k + '</i></span>'; };
  const nbTxt = nb.length ? [...nb].sort((x, y) => x - y) : [];
  return '<div class="flkey"><div class="flkh"><span><b class="ka">A키 (정)</b> 12실 · ' + A_TXT + '</span><span><b class="kb">B키 (부)</b> 5실 · ' + B_TXT + '</span></div>' +
    '<div class="flstrip" aria-label="한 층 1~17호 담당 키">' + Array.from({ length: 17 }, (_, i) => cell(i + 1)).join('') + '</div>' +
    '<p>모든 층이 같은 기준이에요.' + (nbTxt.length ? ' ' + nbTxt[0] + (nbTxt.length > 1 ? '~' + nbTxt[nbTxt.length - 1] : '') + '층은 B키 없이 A키가 층 전체를 맡아요.' : '') + ' 실제 정비 객실은 그날 퇴실 · 연박에 따라 달라질 수 있어요.</p></div>';
}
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
  const fx = doc.fixed || [], nb = (doc.noB || []).map(Number), m = mine(doc, me), t = mineRooms(m, nb);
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
    (t.length ? '<div class="flme"><b>' + esc(me) + ' 님</b>' + t.map(x => '<span>' + esc(x) + '</span>').join('') + '</div>' : (me ? '<div class="flme none">' + esc(me) + ' 님 이름은 표에 없어요. 다르면 사무실에 말씀해 주세요.</div>' : '')) +
    keyBox(m, nb) + '<div class="fltab"><div class="flr flh"><span>층</span><span>A키 (정)</span><span>B키 (부)</span><span>린넨실 사용자</span></div>' + rows + '</div>' +
    (notes ? '<div class="flnote">' + notes + '</div>' : '') +
    nt.map(x => '<details class="flnt"><summary>' + esc(x[0]) + '</summary><div class="flntb">' + fmt(x[1], esc) + '</div></details>').join('') +
    (doc.updated ? '<p class="flupd">최종 수정 ' + esc(String(doc.updated).replace(/:\d\d$/, '')) + '</p>' : '') +
    '<div class="acts"><button data-x="1">닫기</button></div>';
}

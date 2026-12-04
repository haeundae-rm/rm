// 🌱 신입 메이드 모드 (2026-12-04 소장님 「할 일에 넣자」 → 「폰으로 지금 가능한 거 진행」)
//   입사 후 처음 2주: 방을 누르면 그 방 타입에 맞는 정비 체크리스트가 자가인스펙션 위에 나옴 (누르면 ✓ · 휴대폰에만 기억 · 완료를 막지 않음)
//   데이터: meta/rookie = { people: { 이름: { from:'YYYY-MM-DD', to:'YYYY-MM-DD' } }, lists: { 그룹키: '한 줄에 한 항목' }, at, by }
//     meta 는 이미 「로그인하면 읽기 · 관리자만 쓰기」 규칙이라 Firestore 규칙은 안 바꿈
//   켜고 끄기 · 체크리스트 고치기 = 관리자 「설정」 탭 (허브 ?hub=set 창에서도 같은 화면)
//   체크리스트 첫 초안 = 10월 인스펙션 지적 많은 순 (hub/insp_items.js: 주방 184 > 욕실 143 > 안방 131 > 거실 96 > 현관 56)

export const DAYS = 14;

// 객실 타입 (hub/assignui.js typeOf 와 같은 기준, 417실)
export function typeOf(room) {
  const r = String(room), n = +r, f = Math.floor(n / 100), s = n % 100;
  if (r === '2901') return 'PLT'; if (r === '3001' || r === '3101') return 'RYH'; if (r === '3002' || r === '3102') return 'RYL';
  if (r === '2909' || r === '2910') return 'HTT'; if (f === 18 && s >= 7 && s <= 11) return 'FAK'; if (r === '1707' || r === '1708') return 'FAW';
  if (f === 23 || f === 24) { if (f === 24 && s <= 4) return 'FQJ'; if (s <= 6) return 'HTJ'; if (s <= 10) return 'HTP'; return 'FOB'; }
  if (f >= 4 && f <= 28 && s <= 4) return 'FAQ';
  if (((f >= 5 && f <= 22) || f === 25 || f === 26) && s >= 12) return 'FOR';
  return 'HTL';
}
// 체크리스트 묶음 (메이드에게 보이는 이름). 특화 4종(FOB·HTP·HTJ·FQJ)은 한 묶음, 로얄 2종도 한 묶음
export const GROUPS = [
  ['ALL', '모든 방 공통'], ['HTL', '호텔형'], ['FAQ', '아쿠아'], ['FOR', '취사형 (오륙도)'], ['SP', '특화 (23·24층)'],
  ['FAK', '키즈'], ['FAW', '워케이션'], ['HTT', 'OTT'], ['RY', '로얄'], ['PLT', 'PLT (2901)']
];
export function groupOf(room) {
  const t = typeOf(room);
  return ({ FOB: 'SP', HTP: 'SP', HTJ: 'SP', FQJ: 'SP', RYH: 'RY', RYL: 'RY' })[t] || t;
}
export const groupName = g => (GROUPS.filter(x => x[0] === g)[0] || [g, g])[1];

// 첫 초안 — 관리자가 「설정 → 🌱 신입 메이드 모드 → 체크리스트 고치기」에서 바꾸면 그 글이 우선
// 한 줄 = 한 항목. 「구역: 내용」으로 쓰면 구역이 굵게. 💡 로 시작하면 팁(체크 없음)
export const DEFAULT_LISTS = {
  ALL: [
    '💡 인스펙션에서 자주 지적받는 순서예요. 하나씩 눌러 ✓ 하면서 보세요.',
    '욕실: 바닥·배수구 머리카락',
    '욕실: 샤워부스 유리·벽 물때, 곰팡이',
    '욕실: 세면대·수전·거울 물자국',
    '욕실: 변기 안쪽·뒤쪽·바닥 닿는 곳',
    '욕실: 디스펜서 보충, 수건·어메니티 개수',
    '침실: 침구 머리카락·얼룩, 시트 각 맞추기',
    '침실: 침대 밑·협탁 아래 바닥',
    '거실: 소파·쿠션 머리카락, 티테이블 얼룩',
    '냉장고: 전 손님 음식·생수 없는지, 냉기 정상',
    '커피포트·컵: 물때, 세척 후 물기',
    '쓰레기통: 안쪽 얼룩, 새 봉투',
    '현관: 문 안쪽·손잡이·소화기 먼지',
    '마지막: 문 앞에서 방 전체 한 번 둘러보기 (빠진 비품)'
  ].join('\n'),
  HTL: [
    '💡 호텔형: 주방이 없어요. 욕실과 침구에 시간을 더 쓰세요.',
    '침실: 베드 스로우·쿠션 자리 맞추기',
    '책상·TV장: 먼지, 리모컨 자리'
  ].join('\n'),
  FAQ: [
    '💡 아쿠아: 이 타입만의 순서·주의할 곳은 관리자에게 꼭 물어보세요.',
    '창가·바닥: 머리카락·부스러기',
    '식탁: 얼룩, 의자 자리'
  ].join('\n'),
  FOR: [
    '💡 취사형(오륙도): 주방 지적이 가장 많아요. 주방부터 꼼꼼히.',
    '주방: 식기류·컵 세척 불량, 물기',
    '주방: 수저통·칼 오염',
    '주방: 싱크대 상·하부장 문 얼룩·먼지',
    '주방: 수전·하수구 물때, 찌꺼기',
    '주방: 벽면·바닥 얼룩, 머리카락',
    '주방: 냉장고 정리, 전 손님 흔적',
    '주방: 식기 개수 맞는지'
  ].join('\n'),
  SP: [
    '💡 특화(23·24층): 방마다 구성이 달라요. 처음엔 관리자와 같이 한 번 보세요.',
    '특화 비품: 자리·개수 확인'
  ].join('\n'),
  FAK: [
    '💡 키즈: 아이들이 손으로 만지는 곳이 많아요.',
    '키즈 시설·장난감: 먼지·얼룩, 부서진 것 없는지',
    '바닥: 작은 장난감·부스러기',
    '낮은 곳: 손자국 (벽·문·유리)'
  ].join('\n'),
  FAW: [
    '💡 워케이션: 일하는 책상이 중요해요.',
    '책상·의자: 먼지, 자리',
    '모니터·충전기 등 업무 비품: 자리·작동'
  ].join('\n'),
  HTT: [
    '💡 OTT: TV 로 영화·드라마를 보는 방이에요.',
    'TV·리모컨: 먼지, 작동',
    'TV 앱: 전 손님 로그인 남았는지 (확인 방법은 관리자에게)'
  ].join('\n'),
  RY: [
    '💡 로얄: 넓고 손님 기대가 커요. 끝나고 한 번 더 둘러보세요.',
    '거실·식탁: 얼룩, 의자 줄 맞추기',
    '욕실 2곳 모두 확인',
    '어메니티·세팅: 빠진 것 없는지'
  ].join('\n'),
  PLT: [
    '💡 PLT(2901): 가장 넓은 방이에요. 방 순서를 정해 빠짐없이.',
    '방·욕실 개수만큼 모두 확인',
    '어메니티·세팅: 빠진 것 없는지'
  ].join('\n')
};

export function listText(cfg, g) {
  const L = cfg && cfg.lists;
  return L && typeof L[g] === 'string' ? L[g] : (DEFAULT_LISTS[g] || '');
}
export function linesOf(text) {
  return String(text || '').split(/\n/).map(s => s.trim()).filter(Boolean).slice(0, 40).map(s => {
    if (/^💡/.test(s)) return { tip: true, t: s.replace(/^💡\s*/, '') };
    const m = s.match(/^([^:：]{1,12})[:：]\s*(.+)$/);
    return m ? { z: m[1].trim(), t: m[2].trim() } : { z: '', t: s };
  });
}
// 그 방 체크리스트 = 공통 + 타입별 (타입 줄을 먼저: 그 방만의 것)
export function roomList(cfg, room) {
  const g = groupOf(room), a = linesOf(listText(cfg, g)), b = linesOf(listText(cfg, 'ALL'));
  return { g, name: groupName(g), items: a.filter(x => !x.tip).concat(b.filter(x => !x.tip)), tips: a.filter(x => x.tip).concat(b.filter(x => x.tip)) };
}

// 그 이름이 오늘 신입 모드인지 → { from, to, left(남은 날, 오늘 포함) } | null
export function activeFor(cfg, name, today) {
  const p = cfg && cfg.people && name ? cfg.people[name] : null;
  if (!p || !p.from || !p.to || today < p.from || today > p.to) return null;
  const left = Math.round((Date.parse(p.to + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z')) / 864e5) + 1;
  return { from: p.from, to: p.to, left };
}
export function addDays(d, n) { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
export const md = d => (d ? Number(d.slice(5, 7)) + '/' + Number(d.slice(8, 10)) : '');
// 명단(staff)에서 입사 2주가 안 된 분 → 켜기 제안
export function hireSuggest(staff, cfg, today) {
  return (staff || []).filter(p => p.hired && p.status !== '퇴사' && !p.left && p.hired <= today && addDays(p.hired, DAYS - 1) >= today && !(cfg && cfg.people && cfg.people[p.name]))
    .map(p => ({ name: p.name, from: p.hired, to: addDays(p.hired, DAYS - 1) }));
}

// ---------- 화면 조각 (esc 는 app.js 것을 받음)
// 방 창: 체크리스트 (done = { 줄 번호: 1 } · 휴대폰 기억)
export function sheetHtml(esc, cfg, room, done) {
  const L = roomList(cfg, room), n = L.items.filter((x, i) => done[i]).length;
  return '<div class="rk"><div class="rk-h"><b>🌱 ' + esc(L.name) + ' 체크리스트</b><span>' + n + ' / ' + L.items.length + '</span></div>' +
    L.tips.map(x => '<p class="rk-tip">💡 ' + esc(x.t) + '</p>').join('') +
    '<div class="rk-l">' + L.items.map((x, i) => '<button class="rk-i' + (done[i] ? ' on' : '') + '" data-rk="' + i + '" aria-pressed="' + !!done[i] + '"><i>' + (done[i] ? '✓' : '') + '</i>' +
      (x.z ? '<b>' + esc(x.z) + '</b>' : '') + '<span>' + esc(x.t) + '</span></button>').join('') + '</div>' +
    '<p class="rk-f">신입 2주 동안만 보여요. 다 안 눌러도 완료할 수 있어요.</p></div>';
}
// 방 카드에 붙는 작은 칩
export function chipHtml(esc, room) { return '<span class="rk-chip">🌱 ' + esc(groupName(groupOf(room))) + '</span>'; }
// 맨 위 띠
export function bandHtml(esc, a) {
  return '<div class="rk-band"><span class="rk-bi">🌱</span><span><b>신입 2주 모드 · ' + md(a.to) + '까지 (' + a.left + '일 남음)</b>방을 누르면 그 방 타입에 맞는 체크리스트가 나와요.</span></div>';
}

// 관리자 「설정」 카드
export function adminCard(esc, cfg, today, sug, staffMsg) {
  const ppl = Object.keys((cfg && cfg.people) || {}).map(n => Object.assign({ name: n }, cfg.people[n])).sort((a, b) => (a.from < b.from ? 1 : -1));
  const cur = ppl.filter(p => p.to >= today), old = ppl.filter(p => p.to < today);
  return '<div class="card"><h3>🌱 신입 메이드 모드</h3><p class="rec" style="margin:0 0 6px">켜 둔 분은 ' + DAYS + '일 동안 방을 누르면 그 방 타입별 체크리스트가 나와요. 완료를 막지 않고, 체크는 그 휴대폰에만 남아요.</p>' +
    '<div class="list">' + (cur.length ? cur.map(p => {
      const a = activeFor(cfg, p.name, today);
      return '<div class="r"><span><b>' + esc(p.name) + '</b> <small style="color:var(--muted)">' + md(p.from) + ' ~ ' + md(p.to) + (a ? ' · ' + a.left + '일 남음' : ' · 시작 전') + '</small></span><span><button class="ghost" data-rkoff="' + esc(p.name) + '">끄기</button></span></div>';
    }).join('') : '<div class="r"><span>지금 켜진 분 없음</span><span></span></div>') + '</div>' +
    (sug && sug.length ? '<p class="rec" style="margin:8px 0 4px"><b>입사 2주 안 된 분</b> (룸메이드 명단 입사일 기준)</p><div class="list">' + sug.map(p =>
      '<div class="r"><span><b>' + esc(p.name) + '</b> <small style="color:var(--muted)">' + md(p.from) + ' 입사 → ' + md(p.to) + '까지</small></span><span><button class="ghost rk-on" data-rksug="' + esc(p.name) + '" data-from="' + esc(p.from) + '">켜기</button></span></div>').join('') + '</div>' : '') +
    (staffMsg ? '<p class="rec" style="margin:6px 0 0">' + esc(staffMsg) + '</p>' : '') +
    '<div class="acts" style="margin-top:8px"><button class="go" data-rkadd="1">+ 오늘 명단에서 켜기</button><button data-rkedit="1">체크리스트 고치기</button></div>' +
    (old.length ? '<p class="rec" style="margin:8px 0 0">끝난 분: ' + esc(old.slice(0, 8).map(p => p.name + ' (' + md(p.to) + ')').join(', ')) + '</p>' : '') +
    '</div>';
}
// 켜기 창
export function addDlg(esc, d, maidNames, cfg, today) {
  const names = (maidNames || []).filter(n => !(cfg && cfg.people && cfg.people[n] && cfg.people[n].to >= today));
  return '<h3>🌱 신입 모드 켜기</h3><p>오늘 배정 명단에서 고르세요. 시작일부터 ' + DAYS + '일 동안 켜져요.</p>' +
    '<div class="rk-pick">' + (names.length ? names.map(n => '<button data-rkname="' + esc(n) + '" aria-pressed="' + (d.name === n) + '">' + esc(n) + '</button>').join('') : '<p class="rec">오늘 명단에 켤 분이 없어요.</p>') + '</div>' +
    '<label class="field">시작일 (보통 입사일)<input id="rkfrom" type="date" value="' + esc(d.from || today) + '"></label>' +
    (d.name ? '<p class="rec">' + esc(d.name) + ' 님 · ' + md(d.from || today) + ' ~ ' + md(addDays(d.from || today, DAYS - 1)) + '</p>' : '');
}
// 체크리스트 고치기 창
export function editDlg(esc, d, cfg) {
  const g = d.g || 'ALL', txt = d.txt != null ? d.txt : listText(cfg, g), custom = cfg && cfg.lists && typeof cfg.lists[g] === 'string';
  return '<h3>🌱 체크리스트 고치기</h3><div class="rk-pick">' + GROUPS.map(x => '<button data-rkg="' + x[0] + '" aria-pressed="' + (g === x[0]) + '">' + esc(x[1]) + '</button>').join('') + '</div>' +
    '<p class="rec" style="margin:6px 0">한 줄에 한 항목. <b>구역: 내용</b>으로 쓰면 구역이 굵게 나와요. 💡 로 시작하면 체크 없는 안내 줄. 「모든 방 공통」은 모든 방에 같이 나와요.' + (custom ? '' : ' <b>지금은 첫 초안</b>이에요.') + '</p>' +
    '<textarea id="rktxt" rows="12" style="width:100%;font:500 15px var(--f-body);padding:10px;border-radius:10px;border:1.5px solid var(--line)">' + esc(txt) + '</textarea>' +
    (custom ? '<div class="acts" style="margin-top:4px"><button class="ghost" data-rkreset="1">첫 초안으로 되돌리기</button></div>' : '');
}

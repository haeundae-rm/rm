// 고객만족도 VOC (관리자 'VOC' 메뉴) — 2026-11-07
// 매일 카톡으로 오는 '고객만족도 특이건 공유' 글을 붙여넣기 → 건별로 나눔 → 책임 분류 제안(정비·시설·프런트) → 마지막 정비자 찾기 → 확정
// 저장: Firestore voc/{id} (관리자만). 실적·누계는 확정된 건만. 2026년 건은 '시범'(연습 기간) — 2027-01-01 부터 공식 누계
// 마지막 정비자 = 입실일 당일(없으면 그 전날부터 7일 안) 그 객실을 마지막으로 '완료' 누른 사람 (레포트 앱 기록 = 교환·추가 반영)
//   완료 기록이 없으면 그날 배정(plans) 기준으로 표시

const RESP = ['정비', '시설', '프런트', '기타'];
// 내용 → 유형(통계용) · 책임 제안. 순서 = 먼저 맞는 것
const TYPES = [
  ['머리카락', /머리카락|털/, '정비'], ['욕실', /욕실|화장실|세면대|변기|샤워|배수구|물때/, '정비'], ['냄새', /냄새|악취|담배|환기/, '정비'],
  ['먼지·얼룩', /먼지|얼룩|오염|때\b|끈적/, '정비'], ['침구', /침구|이불|시트|베개|침대/, '정비'], ['비품', /비품|어메니티|수건|타월|휴지|컵|슬리퍼|칫솔|생수|커피/, '정비'],
  ['청소 전반', /청소|청결|정비|지저분|더러/, '정비'],
  ['냉난방', /난방|냉방|에어컨|보일러|온수|춥|더워|온도/, '시설'], ['고장·시설', /고장|누수|소음|방음|전등|TV|티비|와이파이|wifi|문이|도어|열쇠|키\b|엘리베이터|주차/i, '시설'],
  ['응대', /응대|불친절|친절|카운터|프런트|프론트|체크인|체크아웃|직원|전화|안내/, '프런트']
];
export function typesOf(text) { const t = String(text || ''); return TYPES.filter(x => x[1].test(t)).map(x => x[0]); }
export function respOf(text, cat, kind) {
  const t = String(text || ''), r = [];
  TYPES.forEach(x => { if (x[1].test(t) && r.indexOf(x[2]) < 0) r.push(x[2]); });
  if (/직원|서비스|프런트|프론트/.test(cat || '') && r.indexOf('프런트') < 0 && r.indexOf('정비') < 0) r.unshift('프런트');
  if (!r.length) r.push(/객실|하우스|청소/.test(cat || '') || (kind === '칭찬' && /깨끗|청결|정돈|쾌적/.test(t)) ? '정비' : '기타');
  if (kind === '칭찬' && /깨끗|청결|정돈|쾌적|침구|정리/.test(t) && r.indexOf('정비') < 0) r.unshift('정비');
  return r;
}
// 'M/D' → YYYY-MM-DD (기준 날짜와 가까운 해)
function ymd(base, m, d) {
  const by = Number(base.slice(0, 4)), bm = Number(base.slice(5, 7));
  let y = by; if (m - bm > 6) y--; else if (bm - m > 6) y++;
  return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
}
// 카톡 글 → 건 목록
export function parseVoc(text, today) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.trim());
  let date = today, kind = '개선', cat = '', cur = null;
  const items = [], head = lines.find(l => /\d{1,2}\s*\/\s*\d{1,2}/.test(l) && /고객|만족|특이|공유|VOC/i.test(l));
  if (head) { const m = /(\d{1,2})\s*\/\s*(\d{1,2})/.exec(head); date = ymd(today, Number(m[1]), Number(m[2])); }
  const push = () => { if (cur && cur.text.trim()) items.push(cur); cur = null; };
  lines.forEach(l => {
    if (!l || l === head) return;
    if (/^\[.*(개선|불만|불편).*\]$|^[\[【].*(개선|불만).*[\]】]/.test(l)) { push(); kind = '개선'; cat = ''; return; }
    if (/^\[.*칭찬.*\]$|^[\[【].*칭찬.*[\]】]/.test(l)) { push(); kind = '칭찬'; cat = ''; return; }
    // 11/26 새 글 모양: '✔️ 내용(3010호, 11/24~25)' 처럼 ✔ 줄 자체가 한 건 (호수 · 날짜가 들어 있으면 분류 제목이 아니라 건으로 봄)
    const mark = /^(✔️|✔|☑️|✅|▶|■|◆|●)/.test(l), markItem = mark && (/\d{3,4}\s*호/.test(l) || /\d{1,2}\s*\/\s*\d{1,2}\s*[~\-]/.test(l) || l.length > 40);
    const isItem = /^[-·•▪*]|^👏|^\d+[.)]\s/.test(l) || markItem;
    if (!isItem && mark) { push(); cat = l.replace(/^(✔️|✔|☑️|✅|▶|■|◆|●)\s*/, '').trim(); return; }
    if (isItem) { push(); cur = { kind, cat: markItem ? '' : cat, text: l.replace(/^([-·•▪*]|👏|\d+[.)]|✔️|✔|☑️|✅|▶|■|◆|●)\s*/, '') }; return; }
    if (cur) cur.text += ' ' + l; else cur = { kind, cat, text: l };
  });
  push();
  return items.map(it => {
    const t = it.text, rm = /(\d{3,4})\s*호/.exec(t);
    const dm = /(\d{1,2})\s*\/\s*(\d{1,2})\s*[~\-]\s*(?:(\d{1,2})\s*\/\s*)?(\d{1,2})/.exec(t);
    let ci = '', co = '';
    if (dm) { const m1 = Number(dm[1]), d1 = Number(dm[2]), m2 = dm[3] ? Number(dm[3]) : m1, d2 = Number(dm[4]); ci = ymd(date, m1, d1); co = ymd(date, d2 < d1 && !dm[3] ? m1 % 12 + 1 : m2, d2); }   // 12/27: 12/31~1 이 13월이 되던 것
    const body = t.replace(/\s*\(\s*\d{3,4}\s*호[^)]*\)\s*$/, '').trim();
    return { date, kind: it.kind, cat: it.cat, text: body, raw: t, room: rm ? rm[1] : '', ci, co, resp: respOf(body, it.cat, it.kind), types: typesOf(body) };
  });
}
// 중복 막기 (2026-11-20): 같은 건 = 객실·입실일·내용이 같음 (호수 없으면 공유일·분류·내용). 띄어쓰기·문장부호는 무시
export function vocKey(x) {
  const t = String(x.text || '').replace(/[\s.,!?~·…'"“”‘’()\[\]-]/g, '').toLowerCase();
  return x.room ? 'r|' + x.room + '|' + (x.ci || '') + '|' + t : 'd|' + (x.date || '') + '|' + (x.cat || '') + '|' + t;
}
// 같은 건은 늘 같은 문서 이름 → 휴대폰·PC 에서 동시에 저장해도 한 건만 남음
export function vocId(x) {
  const k = vocKey(x); let a = 0x811c9dc5, b = 0x9747b28c;
  for (let i = 0; i < k.length; i++) { const c = k.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x5bd1e995) >>> 0; }
  return 'k' + a.toString(36) + b.toString(36);
}
// 나눈 건마다 이미 저장됐는지 표시: x.dup = '저장됨'(이미 저장) | '글안'(붙여넣은 글 안에서 두 번) | ''
export function markDups(items, saved) {
  const have = {}; (saved || []).forEach(d => { have[vocKey(d)] = 1; });
  const seen = {};
  items.forEach(x => { const k = vocKey(x); x.dup = have[k] ? '저장됨' : seen[k] ? '글안' : ''; seen[k] = 1; });
  return items;
}
function addDays(d, n) { const x = new Date(d + 'T12:00:00+09:00'); x.setTime(x.getTime() + n * 864e5); return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(x); }
// 마지막 정비자: 입실일부터 7일 거슬러 '완료' 기록 → 없으면 입실일 배정
export async function findCleaner(S, room, ci) {
  if (!room || !ci) return null;
  for (let i = 0; i <= 7; i++) {
    const d = addDays(ci, -i);
    let docs = [];
    try { docs = await S.getQuery('days/' + d + '/recs', [['room', '==', room]]); } catch (e) { docs = []; }
    const ok = docs.map(x => x.data).filter(x => x.status === '완료' || x.status === '이상').sort((a, b) => (b.clientAt || b.at || 0) - (a.clientAt || a.at || 0));
    if (ok.length) return { maid: ok[0].maid, day: d, at: ok[0].clientAt || ok[0].at || 0, how: i === 0 ? '입실일 완료' : i + '일 전 완료', more: ok.length > 1 ? ok.slice(1).map(x => x.maid) : [] };
  }
  try {
    const ps = await S.getQuery('days/' + ci + '/plans', []);
    const hit = ps.filter(p => (p.data.rooms || []).some(x => String(x.room) === room)).map(p => p.id);
    if (hit.length) return { maid: hit[0], day: ci, at: 0, how: '배정 기준 (완료 기록 없음)', more: hit.slice(1) };
  } catch (e) {}
  return { maid: '', day: ci, at: 0, how: '기록 없음', more: [] };
}

// 연박 중 정비 (12/24): 투숙 중간(입실 다음 날 ~ 퇴실 전날)에 그 방을 정비한 다른 사람 → 누구 책임인지 확실하지 않음
export const nightsOf = x => (x.ci && x.co ? Math.round((Date.parse(x.co + 'T00:00:00Z') - Date.parse(x.ci + 'T00:00:00Z')) / 864e5) : 0);
export async function findMid(S, x, maid) {
  const n = Math.min(nightsOf(x), 31), out = [];
  if (!x.room || n < 2) return out;
  const days = []; for (let i = 1; i < n; i++) days.push(addDays(x.ci, i));
  const L = await Promise.all(days.map(d => S.getQuery('days/' + d + '/recs', [['room', '==', x.room]])));
  L.forEach(ds => ds.forEach(d => { const r = d.data; if ((r.status === '완료' || r.status === '이상') && r.maid && r.maid !== maid && out.indexOf(r.maid) < 0) out.push(r.maid); }));
  return out;
}

// ---------- 👩 룸메이드별 정비 약점 (2026-12-24 소장님) — 저장된 글을 볼 때마다 다시 읽어 나눔 (예전에 저장한 건도 그대로 됨)
const LINEN = /침구|이불|시트|베개|베갯|린넨|타올|타월|수건|요\s?커버/, GOODS = /비품|어메니티|수건|타월|타올|휴지|컵|슬리퍼|칫솔|치약|생수|커피|샴푸|린스|바디워시|비누|드라이기|수저|식기|쓰레기봉투/;
export const WEAK = [   // [이름, 표 머리글, 맞는지, 확인할 곳]
  ['머리카락', '머리<br>카락', t => /머리카락|머리칼|체모|음모|털(?!어|었|털)/.test(t), '욕실 배수구·바닥 구석, 침대 밑, 베개·이불 위를 마지막에 한 번 더 보기'],
  ['먼지', '먼지', t => /먼지|거미줄/.test(t), '침대와 벽 사이, 가구 위·뒤, TV 뒤, 창틀을 마른걸레로 닦기'],
  ['얼룩·물때', '얼룩<br>물때', t => /얼룩|물때|곰팡이|오염|자국|끈적|찌꺼기|이물질|음식물|세척|설거지|(찌든|묵은|손|기름)\s?때|때가\s?(끼|낀|껴|많|묻)/.test(t), '세면대·수전·샤워부스·거울 물기, 식기 세척 상태, 바닥 끈적임 확인하기'],
  ['냄새', '냄새', t => /냄새|악취|퀴퀴|꿉꿉|찌린내|쩐내|담배/.test(t), '들어가자마자 환기, 배수구·쓰레기통·냉장고 확인. 계속 나면 시설에 알리기'],
  ['침구·수건 청결', '침구<br>수건', t => LINEN.test(t) && /청결|더럽|더러|얼룩|오염|냄새|위생|지저분|찝찝|누렇|누런|교체|안\s?갈|구겨|자국/.test(t), '시트·이불·수건을 펼쳐 얼룩을 보고, 재사용 없이 모두 교체했는지 확인하기'],
  ['비품 빠짐', '비품', t => GOODS.test(t) && /없(?!이)|부족|누락|모자라|모자란|빠져|빠졌|빠진|미비|보충|안\s?채/.test(t), '나오기 전에 비품 목록대로 개수를 세고 나오기'],
  ['청소 전반', '전반', null, '나오기 전에 문 앞에서 방 전체를 한 번 둘러보기']
];
const PLACES = [['욕실', /욕실|화장실|세면|변기|샤워|욕조|배수구|수전/], ['침실', /침대|침구|이불|시트|베개|매트리스|침실|안방/], ['주방', /주방|싱크|식기|그릇|컵|냄비|수저|냉장고|밥솥|포트|전자레인지|인덕션/],
  ['거실·바닥', /거실|소파|쇼파|바닥|식탁|테이블|카펫/], ['현관·창가', /현관|신발장|창틀|창문|베란다|발코니/]];
export function weakOf(text) {
  const t = String(text || ''), k = WEAK.filter(w => w[2] && w[2](t)).map(w => w[0]);
  if (!k.length) k.push(/청소|청결|정비|지저분|더럽|더러|위생|정돈|정리|깨끗/.test(t) ? '청소 전반' : '기타');
  return k;
}
export function placesOf(text) { return PLACES.filter(p => p[1].test(String(text || ''))).map(p => p[0]); }
// 이 건을 그분 책임으로 셀 수 있나: '' = 셈 · 글자 = 「참고」 까닭 (판단에서 뺌)
//   mid = 연박 중간에 정비한 다른 사람들 (undefined = 아직 모름 · null = 못 읽음)
export function doubtOf(x, mid) {
  if (x.maidHow === '관리자 지정') return '';
  if (/배정 기준/.test(x.maidHow || '')) return '완료 기록 없이 배정만 있음';
  if (nightsOf(x) < 2) return '';
  if (mid === undefined) return '연박 — 확인 중';
  if (mid === null) return '연박 — 중간 정비 기록을 못 읽음';
  return mid.length ? '연박 중 ' + mid.join(', ') + ' 님도 정비' : '';
}
export const WEAK_MIN = 3, WATCH_MIN = 2, CMP_MIN = 5;   // 같은 유형 3건 = 반복 약점 · 2건 = 지켜보기 · 비교할 다른 분들 불만이 5건은 있어야 견줌
/** list = 기간 안 VOC, midOf(x) = 연박 확인 결과 → { rows: 사람마다, lost: 정비 불만인데 룸메이드를 못 찾은 건, all: 유형별 전체 건수, n } */
export function analyzeMaids(list, midOf) {
  const by = {}, lost = [];
  (list || []).forEach(x => {
    if ((x.resp || []).indexOf('정비') < 0) return;
    const nm = String(x.maid || '').trim();
    if (!nm) { if (x.kind !== '칭찬') lost.push(x); return; }
    const m = by[nm] = by[nm] || { name: nm, good: [], bad: [], ref: [], cnt: {}, seen: {} };
    if (x.kind === '칭찬') { m.good.push(x); return; }
    const why = doubtOf(x, midOf ? midOf(x) : []); if (why) { m.ref.push({ x, why }); return; }
    // 같은 투숙(객실·입실일)에서 온 여러 건은 유형마다 한 번만 셈 → 손님 한 분이 여러 줄 적어도 「반복」 아님
    m.bad.push(x);
    weakOf(x.text).forEach(k => { const s = k + '|' + (x.room || '') + '|' + (x.ci || x.id || ''); if (m.seen[s]) return; m.seen[s] = 1; m.cnt[k] = (m.cnt[k] || 0) + 1; });
  });
  const rows = Object.values(by), all = {};
  rows.forEach(m => { m.n = new Set(m.bad.map(x => (x.room || '') + '|' + (x.ci || x.id || ''))).size; Object.keys(m.cnt).forEach(k => { all[k] = (all[k] || 0) + m.cnt[k]; }); });
  const n = rows.reduce((a, m) => a + m.n, 0);
  rows.forEach(m => {
    m.weak = WEAK.map(w => w[0]).filter(k => (m.cnt[k] || 0) >= WATCH_MIN).map(k => {
      const c = m.cnt[k], on = n - m.n, share = c / m.n, others = on >= CMP_MIN ? ((all[k] || 0) - c) / on : null;
      const pl = {}; m.bad.forEach(x => { if (weakOf(x.text).indexOf(k) >= 0) placesOf(x.text).forEach(p => { pl[p] = (pl[p] || 0) + 1; }); });
      return { k, c, share, others, common: others !== null && share <= others, places: Object.keys(pl).sort((a, b) => pl[b] - pl[a]).map(p => [p, pl[p]]) };
    }).sort((a, b) => (a.common - b.common) || b.c - a.c);
    const own = m.weak.filter(w => !w.common);
    m.lv = own.some(w => w.c >= WEAK_MIN) ? 'weak' : own.length ? 'watch' : m.n >= WEAK_MIN ? 'mixed' : m.n || m.ref.length ? 'few' : 'good';
    delete m.seen;
  });
  const O = { weak: 0, watch: 1, mixed: 2, few: 3, good: 4 };
  rows.sort((a, b) => O[a.lv] - O[b.lv] || b.n - a.n || b.ref.length - a.ref.length || b.good.length - a.good.length || (a.name < b.name ? -1 : 1));
  return { rows, lost, all, n };
}
export const LV = { weak: '반복 약점', watch: '지켜보기', mixed: '뚜렷한 약점 없음', few: '판단 보류', good: '칭찬만' };
const MCSS = '<style>.vm-t{width:100%;border-collapse:collapse;font-size:14px;table-layout:fixed}.vm-t th{font-size:12px;font-weight:700;color:var(--muted);padding:4px 0;line-height:1.25;border-bottom:1px solid var(--line);word-break:keep-all}.vm-t th:first-child,.vm-t td:first-child{width:27%;text-align:left}' +
  '.vm-t td{text-align:center;padding:8px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums;color:var(--muted)}.vm-t tr.vm-r{cursor:pointer}.vm-t tr.vm-r button{all:unset;cursor:pointer;font-weight:800;font-size:15px;color:var(--ink);display:block}.vm-t tr.vm-r button:focus-visible{outline:2px solid var(--navy);outline-offset:2px}' +
  '.vm-t td.c1{color:var(--ink);font-weight:700}.vm-t td.c2{background:#fff1d6;color:#7a4a00;font-weight:800}.vm-t td.c3{background:var(--warn-red);color:#fff;font-weight:800}.vm-t td small{display:block;font-size:11px;font-weight:600;color:var(--muted)}' +
  '.vm-lv{display:inline-block;margin-top:3px;font-size:12px;font-weight:700;border-radius:6px;padding:1px 6px;background:color-mix(in srgb,var(--muted) 12%,transparent);color:var(--muted)}.vm-lv.weak{background:var(--warn-red);color:#fff}.vm-lv.watch{background:#fff1d6;color:#7a4a00}.vm-lv.good{background:#1f8a4c;color:#fff}' +
  '.vm-t td.vm-d{text-align:left;padding:4px 0 14px;border-top:0;color:var(--ink)}.vm-w{border-radius:10px;padding:10px 12px;margin:6px 0;background:color-mix(in srgb,var(--navy) 6%,var(--surface));line-height:1.55}.vm-w p{margin:2px 0 0}.vm-l{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;border-top:1px solid var(--line);padding:8px 0;line-height:1.5}.vm-l small{color:var(--muted);display:block}' +
  '.vm-l button{flex:none;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:99px;padding:5px 12px;font:700 13px var(--f-body);cursor:pointer}.vm-h{font-weight:800;margin:12px 0 2px}.vm-per{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}</style>';
const PER = [['3', '최근 3개월'], ['6', '최근 6개월'], ['y', '올해'], ['all', '전체']];

export function setupVoc(ctx) {
  const { S, esc, say } = ctx;
  let docs = [], sub = null, draft = null, busy = false, view = { tab: 'list', ym: '', year: '', who: '', per: '6' };
  const mids = {};   // 연박 확인 결과 (문서 이름|객실|날짜|정비자 → 다른 사람들 · null = 못 읽음)
  let midBusy = false;
  const year0 = () => ctx.today().slice(0, 4);
  function start() {
    if (sub) return;
    sub = S.listenQuery('voc', [], d => { docs = d.map(x => Object.assign({ id: x.id }, x.data)); ctx.update(); }, e => { console.warn('VOC 읽기', e); docs = null; ctx.update(); });
  }
  function stop() { if (sub) { try { sub(); } catch (e) {} sub = null; } docs = []; }
  const trial = d => String(d || '') < '2027-01-01';
  const hm = ms => { if (!ms) return ''; const d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
  const md = d => (d ? Number(d.slice(5, 7)) + '/' + Number(d.slice(8, 10)) : '');
  const chip = (on, label, attrs) => '<button class="vchip' + (on ? ' on' : '') + '" ' + attrs + '>' + esc(label) + '</button>';
  function itemCard(x, i, isDraft) {
    const c = x.cleaner || (isDraft ? null : { maid: x.maid || '', day: x.maidDay || '', at: x.maidAt || 0, how: x.maidHow || '기록 없음', more: [] }), maidRow = x.resp.indexOf('정비') >= 0 && x.room
      ? '<div class="vwho">' + (c ? (c.maid ? '마지막 정비자 <b>' + esc(c.maid) + '</b> · ' + esc(md(c.day)) + (c.at ? ' ' + hm(c.at) : '') + ' · <small>' + esc(c.how) + (c.more && c.more.length ? ' · 같은 날 ' + esc(c.more.join(', ')) : '') + '</small>' : '<span class="vwarn">정비자를 찾지 못했어요 (' + esc(c.how) + ')</span>') : '찾는 중…') + '</div>' : '';
    const key = isDraft ? 'data-di="' + i + '"' : 'data-vid="' + esc(x.id) + '"';
    const skip = isDraft && x.dup && !x.force, twin = !isDraft && dupCount[vocKey(x)] > 1;
    const dupRow = isDraft && x.dup ? '<div class="vdup">' + (x.dup === '저장됨' ? '이미 저장된 건이에요' : '붙여넣은 글 안에 같은 건이 또 있어요') + ' — ' + (x.force ? '<b>그래도 저장해요</b>' : '저장에서 빠져요') +
      ' <button ' + key + ' data-vforce="1">' + (x.force ? '빼기' : '그래도 저장') + '</button></div>' : twin ? '<div class="vdup">같은 건이 ' + dupCount[vocKey(x)] + '번 저장돼 있어요. 하나만 남기고 지워 주세요.</div>' : '';
    return '<div class="vitem ' + (x.kind === '칭찬' ? 'good' : 'bad') + (skip ? ' vskip' : '') + '"><div class="vtop"><span class="vk">' + esc(x.kind) + '</span>' + (x.cat ? '<span class="vcat">' + esc(x.cat) + '</span>' : '') +
      (x.room ? '<b class="vroom">' + esc(x.room) + '호</b>' : '<span class="vcat">호수 없음</span>') + (x.ci ? '<span class="vcat">' + md(x.ci) + (x.co ? '~' + md(x.co) : '') + ' 투숙</span>' : '') +
      (isDraft ? '' : '<span class="vdate">' + md(x.date) + ' 공유' + (trial(x.date) ? ' · 시범' : '') + '</span>') + (skip ? '<span class="vdupb">이미 저장됨</span>' : '') + '</div>' + dupRow +
      '<p class="vtext">' + esc(x.text) + '</p>' +
      '<div class="vresp">' + RESP.map(r => chip(x.resp.indexOf(r) >= 0, r, key + ' data-resp="' + r + '"')).join('') + (x.types && x.types.length ? '<span class="vtypes">' + esc(x.types.join(' · ')) + '</span>' : '') + '</div>' + maidRow +
      (isDraft ? '' : '<div class="vacts">' + (x.resp.indexOf('정비') >= 0 && x.room ? '<button ' + key + ' data-vmaid="1">정비자 고치기</button>' : '') + '<button ' + key + ' data-vdel="1" class="dangerl">' + (view.del === x.id ? '한 번 더 누르면 지워져요' : '지우기') + '</button></div>') + '</div>';
  }
  function perFrom() { const t = ctx.today(); return view.per === 'all' ? '' : view.per === 'y' ? t.slice(0, 4) + '-01-01' : shiftYm(t.slice(0, 7), -Number(view.per)) + t.slice(7); }
  const midKey = x => [x.id, x.room, x.ci, x.co, x.maid].join('|');
  const midOf = x => (Array.isArray(x.mid) && x.midFor === x.maid ? x.mid : mids[midKey(x)]);
  // 예전에 저장한 연박 건: 이 화면을 열 때 한 번만 중간 정비 기록을 읽음 (문서는 안 고침)
  function loadMids(list) {
    if (midBusy) return;
    const need = list.filter(x => x.maid && x.kind !== '칭찬' && (x.resp || []).indexOf('정비') >= 0 && doubtOf(x, midOf(x)) === '연박 — 확인 중');
    if (!need.length) return;
    midBusy = true;
    Promise.all(need.map(x => findMid(S, x, x.maid).then(v => { mids[midKey(x)] = v; }, e => { console.warn('연박 정비 기록', e); mids[midKey(x)] = null; }))).then(() => { midBusy = false; ctx.render(); });
  }
  const pct = v => Math.round(v * 100) + '%';
  function maidLine(x, why) {
    return '<div class="vm-l"><span>' + esc(x.text) + '<small>' + (x.room ? esc(x.room) + '호' : '호수 없음') + (x.ci ? ' · ' + md(x.ci) + (x.co ? '~' + md(x.co) : '') + ' 투숙' : '') + (x.maidDay ? ' · ' + md(x.maidDay) + ' 정비' : '') + (x.kind === '칭찬' ? '' : ' · ' + esc(weakOf(x.text).join(', '))) + (why ? '<br><b>' + esc(why) + '</b>' : '') + '</small></span>' +
      (x.room ? '<button data-vid="' + esc(x.id) + '" data-vmaid="1">정비자 고치기</button>' : '') + '</div>';
  }
  function maidDetail(m) {
    let h = m.weak.map(w => '<div class="vm-w"><b>' + esc(w.k) + ' ' + w.c + '건</b> · 불만 ' + m.n + '건 중 ' + pct(w.share) + (w.others === null ? '' : ' (다른 분들 ' + pct(w.others) + ')') +
      (w.common ? '<p>다른 분들에게도 비슷하게 많은 문제예요. 개인 약점보다 모두에게 같이 알릴 내용이에요.</p>' : '') + (w.places.length ? '<p>글에 나온 곳: ' + esc(w.places.map(p => p[0] + ' ' + p[1]).join(', ')) + '</p>' : '') +
      '<p>확인할 점: ' + esc(WEAK.filter(z => z[0] === w.k)[0][3]) + '</p></div>').join('');
    if (m.lv === 'few' && !m.weak.length) h += '<div class="vm-w">건수가 적어서 약점이라고 보기 어려워요.</div>';
    if (m.lv === 'mixed' && !m.weak.length) h += '<div class="vm-w">같은 유형이 되풀이되지 않았어요.</div>';
    if (m.bad.length) h += '<p class="vm-h">불만 ' + m.bad.length + '건</p>' + m.bad.map(x => maidLine(x)).join('');
    if (m.ref.length) h += '<p class="vm-h">참고 ' + m.ref.length + '건 (판단에 넣지 않음)</p>' + m.ref.map(o => maidLine(o.x, o.why)).join('');
    if (m.good.length) h += '<p class="vm-h">칭찬 ' + m.good.length + '건</p>' + m.good.map(x => maidLine(x)).join('');
    return h;
  }
  function maidHtml(list) {
    loadMids(list);
    const A = analyzeMaids(list, midOf), W = WEAK.map(w => w[0]), top = W.filter(k => A.all[k]).sort((a, b) => A.all[b] - A.all[a]).slice(0, 3);
    let h = MCSS + '<div class="card"><h3>룸메이드별 정비 약점</h3><p class="rec" style="margin:0 0 8px">이름을 누르면 내용과 확인할 점이 나와요. 같은 유형 ' + WATCH_MIN + '건이면 지켜보기, ' + WEAK_MIN + '건부터 반복 약점이에요.' + (top.length ? ' 전체에서 많은 유형은 <b>' + esc(top.map(k => k + ' ' + A.all[k]).join(', ')) + '</b>이에요.' : '') + '</p>' + (midBusy ? '<p class="rec">연박 방의 정비 기록을 확인하고 있어요…</p>' : '');
    if (!A.rows.length) h += '<p class="rec" style="margin:0">이 기간에 룸메이드와 이어진 건이 없어요.</p>';
    else h += '<table class="vm-t"><thead><tr><th>이름</th><th>불만</th>' + WEAK.map(w => '<th>' + w[1] + '</th>').join('') + '<th>칭찬</th></tr></thead><tbody>' + A.rows.map(m => {
      const on = view.who === m.name, com = {}; m.weak.forEach(w => { com[w.k] = w.common; });
      return '<tr class="vm-r" data-vwho="' + esc(m.name) + '"><td><button aria-expanded="' + on + '">' + esc(m.name) + '</button><span class="vm-lv ' + m.lv + '">' + LV[m.lv] + '</span></td><td class="c1">' + m.n + (m.ref.length ? '<small>참고 ' + m.ref.length + '</small>' : '') + '</td>' +
        W.map(k => { const c = m.cnt[k] || 0; return '<td class="' + (!c ? '' : com[k] || c < WATCH_MIN ? 'c1' : c >= WEAK_MIN ? 'c3' : 'c2') + '">' + (c || '·') + '</td>'; }).join('') + '<td>' + (m.good.length || '·') + '</td></tr>' +
        (on ? '<tr><td class="vm-d" colspan="' + (W.length + 3) + '">' + maidDetail(m) + '</td></tr>' : '');
    }).join('') + '</tbody></table><p class="rec" style="margin:10px 0 0">한 건에 유형이 여러 개일 수 있어요. 정비한 방 수는 반영하지 않아서, 방을 많이 맡은 분은 불만 건수도 많을 수 있어요. 관리자만 보는 화면이에요.</p>';
    h += '</div>';
    if (A.lost.length) h += '<div class="card"><h3>룸메이드를 못 찾은 정비 불만 ' + A.lost.length + '건</h3><p class="rec" style="margin:0">누구에게도 세지 않았어요. 아는 건은 「정비자 고치기」로 넣어 주세요.</p>' + A.lost.map(x => maidLine(x, x.room ? x.ci ? '정비 기록 없음' : '투숙 날짜 없음' : '')).join('') + '</div>';
    return h;
  }
  function inRange(x) { if (view.tab === 'maid') return x.date >= perFrom(); const y = view.year || year0(); if (view.tab === 'year') return x.date.slice(0, 4) === y; return x.date.slice(0, 7) === (view.ym || ctx.today().slice(0, 7)); }
  function stats(list) {
    const maid = {}, room = {}, type = {}; let good = 0, bad = 0, goodAll = 0;
    list.forEach(x => {
      if (x.kind === '칭찬') { goodAll++; } else bad++;
      if (x.kind === '칭찬' && x.room) good++;
      (x.types || []).forEach(t => { if (x.kind !== '칭찬') type[t] = (type[t] || 0) + 1; });
      if (x.room && x.kind !== '칭찬') (room[x.room] = room[x.room] || []).push(x);
      const who = x.resp.indexOf('정비') >= 0 && x.maid;
      if (who) { const m = maid[who] = maid[who] || { good: 0, bad: 0 }; if (x.kind === '칭찬') m.good++; else m.bad++; }
    });
    return { maid, room, type, good, bad, goodAll };
  }
  let dupCount = {};
  const toSave = () => (draft && draft.items ? draft.items.filter(x => !x.dup || x.force) : []);
  function html() {
    start();
    dupCount = {}; (docs || []).forEach(d => { const k = vocKey(d); dupCount[k] = (dupCount[k] || 0) + 1; });
    if (draft && draft.items) markDups(draft.items, docs);   // 다른 기기에서 막 저장한 것도 바로 반영 (구독 중)
    if (docs === null) return '<div class="card"><h3>고객만족도 VOC</h3><p class="rec vwarn">VOC 자료를 읽지 못했어요. Firebase 보안 규칙 v7 이 게시됐는지 확인해 주세요.</p></div>';
    let h = '<div class="card"><h3>VOC 넣기</h3><p class="rec" style="margin:0 0 8px">카톡으로 받은 고객만족도 공유 글을 그대로 붙여넣고 <b>나누기</b>를 누르세요. 확인 후 저장한 건만 실적에 들어가요.' + (trial(ctx.today()) ? ' <b>2026년은 시범 기간</b> — 2027년 1월부터 공식 누계예요.' : '') + '</p>' +
      '<textarea id="voctxt" rows="6" class="vtxt" placeholder="예) 11/4 고객만족도 특이건 공유드립니다&#10;[개선 건]&#10;✔️객실&#10;-욕실 청소 미흡 (1407호, 11/3~4)">' + esc(draft ? draft.txt : '') + '</textarea>' +
      '<div class="acts"><button class="go" data-vparse="1"' + (busy ? ' disabled' : '') + '>나누기</button></div>';
    if (draft && draft.items) {
      h += '<p class="sec" style="margin:12px 0 6px">' + md(draft.items[0] ? draft.items[0].date : '') + ' 공유 · ' + draft.items.length + '건 — 분류를 확인하고 저장하세요</p>' +
        (draft.items.length ? draft.items.map((x, i) => itemCard(x, i, true)).join('') : '<p class="rec vwarn">건을 찾지 못했어요. 글 모양을 확인해 주세요.</p>') +
        (function () {
          const ns = toSave().length, nd = draft.items.length - ns;
          return (draft.items.length && !ns ? '<p class="rec vwarn">이 글은 이미 다 저장돼 있어요. 다시 저장하지 않아도 돼요.</p>' : nd ? '<p class="rec vwarn">이미 저장된 ' + nd + '건은 빼고 새 ' + ns + '건만 저장해요.</p>' : '') +
            '<div class="acts"><button data-vcancel="1">취소</button><button class="go" data-vsave="1"' + (busy || !ns || toSave().some(x => x.room && x.resp.indexOf('정비') >= 0 && !x.cleaner) ? ' disabled' : '') + '>' +
            (busy ? '저장 중…' : !ns ? '모두 이미 저장됨' : '새 ' + ns + '건 저장' + (nd ? ' (중복 ' + nd + '건 제외)' : '')) + '</button></div>';
        })();
    }
    h += '</div>';
    const all = docs || [], ym = view.ym || ctx.today().slice(0, 7), y = view.year || year0();
    const list = all.filter(inRange).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.room || '') < (b.room || '') ? -1 : 1));
    const st = stats(list);
    h += '<nav class="vtabs">' + [['list', '이번 달 목록'], ['maid', '룸메이드별 약점'], ['year', '연간 누계']].map(t => '<button data-vtab="' + t[0] + '" aria-pressed="' + (view.tab === t[0]) + '">' + t[1] + '</button>').join('') +
      (view.tab === 'maid' ? '<span class="vper"></span>' : '<span class="vper">' + (view.tab === 'year' ? '<button data-vy="-1">‹</button><b>' + y + '년' + (y < '2027' ? ' (시범)' : '') + '</b><button data-vy="1">›</button>'
        : '<button data-vm="-1">‹</button><b>' + Number(ym.slice(0, 4)) + '년 ' + Number(ym.slice(5)) + '월</b><button data-vm="1">›</button>') + '</span>') +
      '<button class="vcsv" data-vcsv="1">엑셀 내려받기</button></nav>';
    if (view.tab !== 'maid') h += '<div class="kpis"><div class="kpi"><b>' + st.bad + '</b><span>개선(불만)</span></div><div class="kpi vgood"><b>' + st.goodAll + '</b><span>칭찬</span></div><div class="kpi"><b>' + Object.keys(st.maid).length + '</b><span>관련 메이드</span></div></div>';
    if (view.tab === 'maid') {
      h += '<div class="vm-per">' + PER.map(t => chip(view.per === t[0], t[1], 'data-vper="' + t[0] + '"')).join('') + '</div>' + maidHtml(list);
    } else if (view.tab === 'list') {
      h += list.length ? list.map(x => itemCard(x, 0, false)).join('') : '<div class="card"><p class="rec" style="margin:0">이 달에 저장된 VOC가 없어요.</p></div>';
    } else {
      const ms = Object.keys(st.maid).sort((a, b) => st.maid[b].bad - st.maid[a].bad || st.maid[b].good - st.maid[a].good || (a < b ? -1 : 1));
      h += '<div class="card"><h3>메이드별 (정비 책임 건)</h3><div class="list">' + (ms.length ? ms.map(n => '<div class="r"><span><b>' + esc(n) + '</b></span><span>칭찬 ' + st.maid[n].good + ' · 불만 <b' + (st.maid[n].bad ? ' style="color:var(--warn-red)"' : '') + '>' + st.maid[n].bad + '</b></span></div>').join('') : '<div class="r"><span>아직 없어요.</span><span></span></div>') + '</div><p class="rec" style="margin:6px 0 0">관리자만 보는 화면이에요. 메이드끼리 비교해 공개하지 않아요.</p></div>';
      const rr = Object.keys(st.room).filter(r => st.room[r].length >= 2).sort((a, b) => st.room[b].length - st.room[a].length);
      h += '<div class="card"><h3>같은 객실 반복 불만 (2건 이상)</h3><p class="rec" style="margin:0 0 6px">사람보다 시설·구조 문제일 수 있어요.</p><div class="list">' + (rr.length ? rr.map(r => '<div class="r"><span><b>' + esc(r) + '호</b><br><small>' + esc(st.room[r].map(x => md(x.date) + ' ' + (x.types || []).join('·')).join(' / ')) + '</small></span><span>' + st.room[r].length + '건</span></div>').join('') : '<div class="r"><span>없어요.</span><span></span></div>') + '</div></div>';
      const ts = Object.keys(st.type).sort((a, b) => st.type[b] - st.type[a]);
      h += '<div class="card"><h3>불만 유형</h3><div class="list">' + (ts.length ? ts.map(t => '<div class="r"><span>' + esc(t) + '</span><span>' + st.type[t] + '건</span></div>').join('') : '<div class="r"><span>없어요.</span><span></span></div>') + '</div></div>';
      const byM = {}; list.forEach(x => { const k = x.date.slice(5, 7); const o = byM[k] = byM[k] || { g: 0, b: 0 }; if (x.kind === '칭찬') o.g++; else o.b++; });
      h += '<div class="card"><h3>월별</h3><div class="list">' + Object.keys(byM).sort().map(k => '<div class="r"><span>' + Number(k) + '월</span><span>칭찬 ' + byM[k].g + ' · 불만 ' + byM[k].b + '</span></div>').join('') + (Object.keys(byM).length ? '' : '<div class="r"><span>없어요.</span><span></span></div>') + '</div></div>';
    }
    return h;
  }
  // ---------- 동작
  async function match(items) {
    await Promise.all(items.map(async x => { if (x.room && x.ci) { x.cleaner = await findCleaner(S, x.room, x.ci); if (x.cleaner.maid) { try { x.cleaner.mid = await findMid(S, x, x.cleaner.maid); } catch (e) { /* 볼 때 다시 확인 */ } } } else x.cleaner = { maid: '', how: x.room ? '투숙 날짜 없음' : '호수 없음', day: '', at: 0, more: [] }; }));
  }
  function parse() {
    const t = (document.getElementById('voctxt') || {}).value || '';
    const items = parseVoc(t, ctx.today());
    markDups(items, docs);
    draft = { txt: t, items }; ctx.render();
    match(items).then(() => ctx.render());
  }
  function save() {
    if (!draft || busy) return;
    markDups(draft.items, docs);
    const list = toSave(); if (!list.length) { ctx.render(); return; }
    busy = true; ctx.render();
    const jobs = list.map(x => {
      const c = x.cleaner || {}, maid = x.resp.indexOf('정비') >= 0 ? c.maid || '' : '';
      const data = { date: x.date, kind: x.kind, cat: x.cat, text: x.text, raw: x.raw, room: x.room, ci: x.ci, co: x.co, resp: x.resp, types: x.types,
        maid, maidDay: maid ? c.day || '' : '', maidAt: maid ? c.at || 0 : 0, maidHow: maid ? c.how || '' : '', trial: trial(x.date), by: ctx.who(), at: S.SERVER_TIME };
      if (maid && Array.isArray(c.mid)) { data.mid = c.mid; data.midFor = maid; }   // 연박 중 정비한 다른 사람
      return x.force ? S.add('voc', data).done : S.set('voc/' + vocId(x), data);   // '그래도 저장'은 새 이름으로 (같은 이름이면 덮어써짐)
    });
    Promise.all(jobs).then(() => { busy = false; const n = list.length; draft = null; say('VOC ' + n + '건을 저장했어요.'); ctx.render(); })
      .catch(e => { busy = false; say('저장하지 못했어요: ' + (e && e.message || e)); ctx.render(); });
  }
  function shiftYm(ym, n) { let y = Number(ym.slice(0, 4)), m = Number(ym.slice(5)) + n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return y + '-' + ('0' + m).slice(-2); }
  function csv() {
    const list = (docs || []).filter(inRange).sort((a, b) => (a.date < b.date ? -1 : 1));
    const q = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = [['공유일', '구분', '분류(원문)', '객실', '입실', '퇴실', '책임', '유형', '마지막 정비자', '정비일', '근거', '내용', '시범', '정비 약점', '나온 곳', '참고(판단에서 뺀 까닭)']].concat(list.map(x =>
      [x.date, x.kind, x.cat, x.room, x.ci, x.co, (x.resp || []).join('·'), (x.types || []).join('·'), x.maid || '', x.maidDay || '', x.maidHow || '', x.text, x.trial ? '시범' : ''].concat((x.resp || []).indexOf('정비') >= 0 && x.kind !== '칭찬' ? [weakOf(x.text).join(', '), placesOf(x.text).join(', '), x.maid ? doubtOf(x, midOf(x)) : '룸메이드 못 찾음'] : ['', '', ''])));
    const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'VOC_' + (view.tab === 'maid' ? '룸메이드별_' + PER.filter(t => t[0] === view.per)[0][1].replace(/ /g, '') + '_' + ctx.today() : view.tab === 'year' ? (view.year || year0()) : (view.ym || ctx.today().slice(0, 7))) + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function setRespDoc(id, r) {
    const x = (docs || []).filter(d => d.id === id)[0]; if (!x) return;
    const resp = x.resp.indexOf(r) >= 0 ? x.resp.filter(z => z !== r) : x.resp.concat([r]);
    if (!resp.length) return;
    const upd = Object.assign({}, x, { resp }); delete upd.id;
    const fin = async () => {
      if (resp.indexOf('정비') >= 0 && !x.maid && x.room && x.ci) { const c = await findCleaner(S, x.room, x.ci); Object.assign(upd, { maid: c.maid || '', maidDay: c.day || '', maidAt: c.at || 0, maidHow: c.how || '' }); }
      if (resp.indexOf('정비') < 0) Object.assign(upd, { maid: '', maidDay: '', maidAt: 0, maidHow: '' });
      return S.set('voc/' + id, upd);
    };
    fin().catch(e => say('저장하지 못했어요: ' + (e && e.message || e)));
  }
  document.addEventListener('click', async e => {
    if (!ctx.isAdm()) return;
    const b = e.target.closest && e.target.closest('[data-vparse],[data-vsave],[data-vforce],[data-vcancel],[data-vtab],[data-vm],[data-vy],[data-vcsv],[data-resp],[data-vdel],[data-vmaid],[data-vper],[data-vwho]');
    if (!b) return;
    if (b.hasAttribute('data-vparse')) { parse(); return; }
    if (b.hasAttribute('data-vsave')) { save(); return; }
    if (b.hasAttribute('data-vcancel')) { draft = null; ctx.render(); return; }
    if (b.hasAttribute('data-vtab')) { view.tab = b.getAttribute('data-vtab'); ctx.render(); return; }
    if (b.hasAttribute('data-vper')) { view.per = b.getAttribute('data-vper'); ctx.render(); return; }
    if (b.hasAttribute('data-vwho')) { const n = b.getAttribute('data-vwho'); view.who = view.who === n ? '' : n; ctx.render(); return; }
    if (b.hasAttribute('data-vm')) { view.ym = shiftYm(view.ym || ctx.today().slice(0, 7), Number(b.getAttribute('data-vm'))); ctx.render(); return; }
    if (b.hasAttribute('data-vy')) { view.year = String(Number(view.year || year0()) + Number(b.getAttribute('data-vy'))); ctx.render(); return; }
    if (b.hasAttribute('data-vcsv')) { csv(); return; }
    const di = b.getAttribute('data-di'), vid = b.getAttribute('data-vid');
    if (b.hasAttribute('data-vforce') && di !== null && draft) { const x = draft.items[Number(di)]; x.force = !x.force; ctx.render(); return; }
    if (b.hasAttribute('data-resp')) {
      const r = b.getAttribute('data-resp');
      if (di !== null && draft) { const x = draft.items[Number(di)]; if (x.resp.indexOf(r) >= 0) { if (x.resp.length > 1) x.resp = x.resp.filter(z => z !== r); } else x.resp.push(r); ctx.render(); }
      else if (vid) setRespDoc(vid, r);
      return;
    }
    if (b.hasAttribute('data-vdel') && vid) {
      if (view.del !== vid) { view.del = vid; ctx.render(); return; }
      view.del = ''; S.del('voc/' + vid).then(() => say('지웠어요.')).catch(err => say('지우지 못했어요: ' + (err && err.message || err))); return;
    }
    if (b.hasAttribute('data-vmaid') && vid) {
      const x = (docs || []).filter(d => d.id === vid)[0]; if (!x) return;
      const n = await UI.input(x.room + '호 정비자 이름 (비우면 정비자 없음)', x.maid || '');
      if (n === null) return;
      const upd = Object.assign({}, x, { maid: n.trim(), maidHow: n.trim() ? '관리자 지정' : '', maidDay: x.maidDay || x.ci || '', maidAt: 0 }); delete upd.id;
      S.set('voc/' + vid, upd).catch(err => say('저장하지 못했어요: ' + (err && err.message || err)));
    }
  });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'voctxt') { draft = draft || {}; draft.txt = e.target.value; } });
  return { html, stop };
}

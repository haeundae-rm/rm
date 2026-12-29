// 🛏 더티 요청 버튼 시험 (2026-12-29) — node test/dreq_test.mjs · 이름은 모두 예시
//   버튼 자리는 늘 있고(내 방이 다 끝났을 때만 없음), 낮에 바뀐 수량 · 담당까지 셈
const DAY = '2026-12-29'; let now = Date.parse(DAY + 'T12:30:00+09:00'); Date.now = () => now;
process.env.TZ = 'Asia/Seoul';
globalThis.document = { createElement: () => ({ addEventListener() {} }), body: { appendChild() {} }, visibilityState: 'visible' };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.setInterval = () => 1; const timers = []; globalThis.setTimeout = f => { timers.push(f); return 1; };
const { setupDreq } = await import('../app/dreq.js');
let fail = 0; const ok = (c, l, x) => { if (!c) fail++; console.log((c ? '✅ ' : '❌ ') + l + (c ? '' : ' → ' + x)); };
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), lit = h => /data-dreq/.test(h);
const rooms = n => Array.from({ length: n }, (_, i) => String(1201 + i)), T = h => Date.parse(DAY + 'T' + h + ':00+09:00');
const row = (h, kind, m, w, n, from = '자동') => ({ id: 'r' + h + kind + m, data: { tab: '변경', at: T(h), clientAt: T(h), row: [null, DAY, kind, m, w, '', n, '', from] } });
const plan = (w, n, m = '메이드A') => ({ src: 'app', issued: T('10:05'), plan: [{ d: DAY, m, w, n, r: rooms(10).join(', ') }] });
function make(o) {
  const L = {}; let dead = !!o.err;
  const S = { listenDoc: (p, cb, e) => { L[p] = cb; if (/\/req\//.test(p)) cb(o.req || null, {}); else if (dead) e(new Error('x')); else if (!o.wait) cb(o.plan === undefined ? null : o.plan, { fromCache: false }); return () => {}; },
    listenQuery: (p, w, cb) => { ok2(w); cb(o.chg || [], {}); return () => {}; } };
  const D = setupDreq({ S, esc: x => x, toast() {}, update() {}, today: () => DAY, me: () => '메이드A', uid: () => 'u', ver: 't', isDirty: r => (o.dirty || []).includes(r), done: (m, x) => (o.done || []).includes(x.room) });
  D.listen(DAY, '메이드A', ''); D.revive = () => { dead = false; timers.splice(0).forEach(f => f()); };
  D.html = () => D.band({ name: '메이드A', team: o.team, rooms: rooms(10).map(room => ({ room })) }); return D;
}
function ok2(w) { if (JSON.stringify(w) !== '[["tab","==","변경"]]') { fail++; console.log('❌ 변경 줄만 구독해야 함'); } }
const t = (label, o, on, re) => { const h = make(o).html(); ok(/dq-btn/.test(h) && lit(h) === on && re.test(text(h)), label, text(h) || '(버튼 없음)'); };
t('배분 대상 → 켜짐', { plan: plan('보조', 4) }, true, /지금 요청/);
t('아침 6실 받음 · 낮에 8실로 늘면 계속 켜짐', { plan: plan('보조', 6), chg: [row('10:29', '수정', '메이드A', '보조', 8)], dirty: rooms(6) }, true, /지금 요청/);
t('8실 다 받으면 꺼짐 · 바뀐 수량으로 적음', { plan: plan('보조', 6), chg: [row('10:29', '수정', '메이드A', '보조', 8)], dirty: rooms(8) }, false, /8실을 다/);
t('수량이 줄면 준 수량에서 꺼짐', { plan: plan('보조', 8), chg: [row('11:33', '수정', '메이드A', '보조', 4)], dirty: rooms(4) }, false, /4실을 다/);
t('확정(10:05) 전 변경 줄은 안 셈', { plan: plan('보조', 4), chg: [row('09:39', '수정', '메이드A', '보조', 9)], dirty: rooms(4) }, false, /4실을 다/);
t('아침 0실 → 낮에 배정(가져옴), 첫 더티 전에도 켜짐', { plan: plan('', 0), chg: [row('11:00', '가져옴', '메이드A', '보조', 4)] }, true, /지금 요청/);
t('대상 아님 → 회색 · 이유', { plan: plan('', 0) }, false, /대상이 아니에요/);
t('배분 전 → 회색 · 이유', {}, false, /아직 안 올라왔어요/);
t('받는 중 → 회색 · 이유', { wait: 1 }, false, /불러오는 중/);
t('요청 5분 뒤 더티가 끝나도 버튼 자리 있음', { plan: plan('보조', 4), dirty: ['1201'], req: { at: T('12:25'), rooms: ['1201'] } }, false, /12:45 ?부터/);
t('요청 25분 뒤 → 다시 켜짐', { plan: plan('보조', 4), dirty: ['1201'], req: { at: T('12:05'), rooms: ['1201'] } }, true, /지금 요청/);
{ const D = make({ err: 1, plan: plan('보조', 4) }), a = D.html(); D.revive(); const b = D.html(); ok(/읽지 못했어요/.test(a) && lit(b), '못 읽으면 이유 → 저절로 다시 읽어 켜짐', text(a) + ' / ' + text(b)); }
{ const p = plan('보조', 2); p.plan.push({ d: DAY, m: '메이드B', w: '보조2', n: 3, r: '1301' }); t('2인 1조는 둘을 합쳐서', { plan: p, team: ['메이드A', '메이드B'], dirty: rooms(4) }, true, /지금 요청/); }
ok(make({ plan: plan('보조', 4), done: rooms(10) }).html() === '', '내 방이 다 끝나면 없음');
now = T('10:29'); t('10:29 → 회색', { plan: plan('보조', 4) }, false, /10시 30분/); now = T('10:30'); t('10:30 → 켜짐', { plan: plan('보조', 4) }, true, /지금 요청/);
console.log(fail ? '❌ 실패 ' + fail : '✅ 모두 통과'); process.exit(fail ? 1 : 0);

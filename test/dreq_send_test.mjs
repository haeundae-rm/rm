// 🛏 더티 요청 누르기 · 보내기 시험 (2026-12-30) — node test/dreq_send_test.mjs [dreq.js 경로] · 이름은 모두 예시
//   가짜 저장소가 규칙(validReq: maid 가 names 안에, n 은 1 또는 앞 + 1)처럼 거절함
const DAY = '2026-12-30', now = Date.parse(DAY + 'T12:30:00+09:00'); Date.now = () => now; process.env.TZ = 'Asia/Seoul';
let click = null; const el = { innerHTML: '', addEventListener: (k, f) => { click = f; } };
globalThis.document = { createElement: () => el, body: { appendChild() {} }, visibilityState: 'visible' };
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.setInterval = () => 1; globalThis.window = { SupAuto: { rmRows: () => ({ rows: [] }) } };
const real = globalThis.setTimeout; globalThis.setTimeout = (f, ms) => real(f, Math.min(ms, 20));   // 기다림은 짧게
const { setupDreq } = await import(process.argv[2] || '../app/dreq.js');
let fail = 0; const ok = (c, l, x) => { if (!c) fail++; console.log((c ? '✅ ' : '❌ ') + l + (c ? '' : ' → ' + x)); };
const wait = ms => new Promise(r => real(r, ms)), T = h => Date.parse(DAY + 'T' + h + ':00+09:00');
async function run(o) {
  el.innerHTML = ''; const P = 'sup/' + DAY, sent = [], said = [], me = '메이드A';
  const plan = { src: 'app', issued: T('10:05'), plan: [{ d: DAY, m: o.on || me, w: '보조', n: 4, r: '1201, 1202, 1203, 1204, 1205' }] };
  const S = { SERVER_TIME: 'T', listenDoc: (p, cb) => { if (p === P) cb(plan, {}); else if (!o.lateReq) cb(o.req || null, {}); return () => {}; }, listenQuery: (p, w, cb) => { cb([], {}); return () => {}; },
    get: p => o.hang ? new Promise(() => {}) : Promise.resolve(p === P ? plan : o.req || null), getQuery: () => Promise.resolve([]),
    set: (p, d) => { const no = !d.names.includes(d.maid) || d.names.length > 2 || d.n !== (o.req ? o.req.n + 1 : 1) || o.deny; if (no) return Promise.reject(Object.assign(new Error('거절'), { code: 'permission-denied' })); sent.push(d); return Promise.resolve(); } };
  const D = setupDreq({ S, esc: x => x, toast() {}, update() {}, vibe() {}, report: w => said.push(w), withTimeout: (p, ms, m) => Promise.race([p, new Promise((_, j) => globalThis.setTimeout(() => j(new Error(m)), ms))]),
    today: () => DAY, me: () => me, uid: () => 'u', ver: 't', isDirty: () => false, done: () => false });
  D.listen(DAY, me, o.team ? '메이드B' : ''); const m = { name: o.on || me, team: o.team, rooms: ['1201', '1202', '1203', '1204', '1205'].map(room => ({ room })) };
  D.check(m); await wait(80); const box = el.innerHTML, btn = D.band(m);
  if (/data-dqsend/.test(box)) { click({ target: { classList: { contains: () => false }, closest: s => s === '[data-dqsend]' ? {} : null } }); await wait(40); }
  return { sent, said, box, btn, end: el.innerHTML };
}
let r = await run({}); ok(r.sent.length === 1 && r.sent[0].n === 1 && r.sent[0].names.join() === '메이드A', '보통: 보내짐', r.end);
r = await run({ hang: 1 }); ok(!/확인하는 중/.test(r.btn) && /읽지 못했어요/.test(r.box), '읽기가 안 끝나도 멈추지 않고 안내 · 다시 누를 수 있음', r.btn);
r = await run({ team: ['메이드B'], on: '메이드B' }); ok(r.sent.length === 1 && r.sent[0].names.join() === '메이드A,메이드B', '2인 1조 · 짝 배정만 있는 날도 보내짐', r.end);
r = await run({ team: ['메이드B', '메이드A'] }); ok(r.sent.length === 1 && r.sent[0].names.length === 2, '2인 1조 둘 다 출근', r.end);
r = await run({ lateReq: 1, req: { maid: '메이드A', names: ['메이드A'], n: 1, at: T('11:00'), rooms: [] } }); ok(r.sent.length === 1 && r.sent[0].n === 2, '지난 요청을 늦게 받아도 2번째로 보내짐', r.end);
r = await run({ deny: 1 }); ok(/받아들여지지 않았어요/.test(r.end) && r.said.length === 1, '거절이면 이유가 다름 · 오류 기록 남김', r.end);
console.log(fail ? '❌ 실패 ' + fail : '✅ 모두 통과'); process.exit(fail ? 1 : 0);

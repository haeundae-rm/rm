// 🔔 서버 알림 연결 확인 · 다시 연결 시험 (2026-12-30) — node test/push_test.mjs   (Firebase 없이, 이름은 예시)
import fs from 'fs'; import vm from 'vm';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));
const src = fs.readFileSync(new URL('../app/push.js', import.meta.url), 'utf8');
const { setupPush } = await import('data:text/javascript,' + encodeURIComponent(src));
const NAME = '김하나';
let store, db, sub, seq, tokOf, now0 = Date.now(), skew = 0; Date.now = () => now0 + skew + Math.round(performance.now());
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'test', onLine: true, serviceWorker: {} } });
globalThis.window = globalThis; globalThis.Notification = { permission: 'granted' }; globalThis.PushManager = function () {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
console.warn = () => {};
const mk = () => { seq++; const s = { id: seq, unsubscribe: async () => { if (sub === s) sub = null; return true; } }; return s; };
navigator.serviceWorker.ready = Promise.resolve({ pushManager: { getSubscription: async () => sub } });
function boot(o = {}) {
  let err = []; const S = { SERVER_TIME: 'T', onUser: f => f({ uid: 'u1' }),
    pushToken: async () => { if (o.tokFail && o.tokFail()) throw new Error('push service error'); if (!sub) sub = mk(); return 'token-0000000000000000000-' + sub.id; },   // 구독이 그대로면 옛 토큰 그대로 (진짜 Firebase 처럼)
    set: async (p, d) => { if (o.deny) throw Object.assign(new Error('거절'), { code: 'permission-denied' }); db[p] = JSON.parse(JSON.stringify(d)); if (o.onSet) o.onSet(db[p], p); },
    get: async p => { if (o.offline) throw new Error('offline'); return db[p] || null; } };
  const P = setupPush(S, { onErr: m => err.push(m), waits: [30, 30] }); return { P, err };
}
const reset = () => { store = {}; db = {}; sub = null; seq = 0; skew = 0; };

console.log('① 처음 등록'); reset(); let { P } = boot(); ok(P.state(NAME) === 'wait', '등록 전에는 「연결 중」 (켜짐 아님)');
P.sync(NAME); await tick(); ok(P.state(NAME) === 'on' && !!db['push_rm/u1'], '등록 뒤 「켜짐」');
const old = db['push_rm/u1'].token;
console.log('② 서버가 죽은 등록을 지움 → 앱을 다시 열면'); delete db['push_rm/u1']; ({ P } = boot()); P.sync(NAME); await tick();
ok(db['push_rm/u1'] && db['push_rm/u1'].token !== old, '바로 새 토큰으로 다시 등록 (옛 토큰 그대로 X)'); ok(/\+r1$/.test(db['push_rm/u1'].ver), '다시 연결 횟수 남김'); ok(P.state(NAME) === 'on', '「켜짐」');
console.log('③ 아이폰이 구독을 끊음 (서버 기록은 남음)'); const t3 = db['push_rm/u1'].token; sub = null; ({ P } = boot()); P.sync(NAME); await tick(); ok(db['push_rm/u1'].token !== t3 && !!sub, '새 구독으로 다시 등록');
console.log('④ 멀쩡하면 다시 쓰지 않음'); const b4 = JSON.stringify(db); let sets = 0; ({ P } = boot({ onSet: () => sets++ })); P.sync(NAME); await tick(); P.sync(NAME); await tick(); ok(sets === 0 && JSON.stringify(db) === b4, '쓰기 0');
console.log('⑤ 켜 둔 채 30분 뒤 끊김'); delete db['push_rm/u1']; P.sync(NAME); await tick(); ok(!db['push_rm/u1'], '30분 전에는 확인 안 함'); skew += 31 * 60e3; P.sync(NAME); await tick(); ok(!!db['push_rm/u1'], '30분 뒤 확인해서 다시 등록');
console.log('⑥ 인터넷 끊김'); ({ P } = boot({ offline: true })); const k6 = JSON.stringify(db); P.sync(NAME); await tick(); ok(P.state(NAME) === 'on' && JSON.stringify(db) === k6, '확인 못 하면 건드리지 않음');
console.log('⑦ 등록 거절'); reset(); let r7 = boot({ deny: true }); r7.P.sync(NAME); await tick(); ok(r7.P.state(NAME) === 'bad' && !r7.P.on(NAME), '「켜짐」 아님 → 다시 연결'); ok(/permission-denied/.test(r7.err[0] || ''), '오류를 관리자에게 남김');
console.log('⑧ 토큰을 못 받음 → 1분 뒤 새 구독으로'); reset(); sub = mk(); let bad = true; ({ P } = boot({ tokFail: () => bad })); P.sync(NAME); await tick(); ok(P.state(NAME) === 'bad', '다시 연결'); bad = false; P.sync(NAME); await tick(); ok(!db['push_rm/u1'], '1분 안에는 안 함'); skew += 61e3; P.sync(NAME); await tick(); ok(P.state(NAME) === 'on' && sub.id === 2, '새 구독');
console.log('⑨ 시험 알림: 죽은 등록이면 서버가 지움 → 새로 연결하고 한 번 더'); reset(); let first = true; ({ P } = boot({ onSet: (d, p) => { if (d.test && first) { first = false; setTimeout(() => { delete db[p]; }, 5); } } })); P.sync(NAME); await tick(); let fx = null; const r9 = await P.test(NAME, y => { fx = y; }); ok(r9 === true, '시험 부탁'); await tick(150); ok(fx === true && db['push_rm/u1'] && db['push_rm/u1'].test && sub.id === 2, '새로 연결 + 다시 시험');

console.log('⑩ 못 받은 알림 찾기'); reset(); let got = [], mark = null, msg = null;
globalThis.caches = { open: async k => ({ keys: async () => got.map(x => ({ url: 'https://x/rm/__got/' + x })), match: async () => (k === 'rm-push-sw' && mark ? { text: async () => String(mark) } : undefined) }) };
navigator.serviceWorker.ready = Promise.resolve({ scope: 'https://x/rm/', pushManager: { getSubscription: async () => sub } }); navigator.serviceWorker.addEventListener = (k, f) => { msg = f; };
const again = async o => { ({ P } = boot(o)); P.sync(NAME); await tick(); }, sid = (min, i = 0) => (Date.now() + min * 60e3) + '-' + i, miss = () => (db['push_miss/u1'] || {}).miss, sent = (...L) => { db['push_sent/u1'] = { sids: L }; };
await again(); skew += 600 * 60e3;
sent(sid(-60), sid(-40), sid(-20)); await again(); skew += 4 * 60e3; await again(); ok(miss() === undefined, '받은 표시를 못 남기는 옛 sw (아이폰) → 안 셈');
store.rm_push_miss = '{"since":1,"n":12}'; db['push_miss/u1'] = { miss: 12 }; await again(); ok(miss() === 0, '전에 잘못 뜬 경고는 앱을 열면 지움');
mark = Date.now() - 30 * 60e3; sent(sid(-60), sid(-40)); await again(); skew += 4 * 60e3; await again(); ok(miss() === 0, 'sw 가 바뀌기 전 알림은 안 셈');
sent(sid(-10, 0), sid(-10, 1), sid(-9.5), sid(-9)); await again(); skew += 4 * 60e3; await again(); ok(miss() === 1, '1분 안에 몰려 온 4건은 한 번 → 경고 아님');
got = []; skew += 60 * 60e3; const s1 = sid(-50), s2 = sid(-30), s3 = sid(-10); sent(s1, s2, s3); await again(); ok(miss() < 2, '3번 못 받아도 바로는 안 알림');
await again(); ok(miss() < 2, '3분 안에 다시 봐도 아직'); skew += 4 * 60e3; await again(); ok(miss() === 3, '3분 뒤에도 그대로 → 경고 (진짜 끊긴 휴대폰은 찾음)');
let w11 = 0; await again({ onSet: () => w11++ }); ok(w11 === 0, '수가 그대로면 다시 쓰지 않음');
msg({ data: { rmGot: 1 } }); await tick(); ok(miss() === 0, '앱이 열린 채 하나 받으면(시험 알림도) 바로 지움');
await again(); skew += 4 * 60e3; await again(); ok(miss() === 3, '(다시 경고)'); const s4 = sid(-0.5); sent(s1, s2, s3, s4); got = [s4]; await again(); ok(miss() === 0, '앱이 닫힌 사이 방금 받은 것도 → 열면 바로 지움');
sent(s1, s2, s3); got = []; await again(); got = [s3]; skew += 4 * 60e3; await again(); ok(miss() === 0, '늦게라도 도착했으면 경고 안 함');
got = []; await again({ deny: true }); ok(P.state(NAME) === 'on', '저장이 막혀도 「켜짐」 그대로 (알림에는 영향 없음)');
const V = f => (/20\d\d\.\d\d\.\d\d-\d+/.exec(fs.readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').filter(x => !/^\/\//.test(x)).join('\n')) || [''])[0];
ok(V('../sw.js') && V('../sw.js') === V('../app/version.json'), '바깥 sw.js 버전 = 앱 버전 (아이폰이 새 sw 를 받게)');

// ---- 서비스 워커: 앱이 보일 때
console.log('⑪ 휴대폰 알림 (sw.js)');
async function push(ua, visible, tag) {
  const h = {}, shown = []; const self = { navigator: { userAgent: ua }, location: { origin: 'https://x' }, registration: { scope: 'https://x/rm/app/', showNotification: async (t, o) => { shown.push(o); } }, addEventListener: (k, f) => { h[k] = f; }, clients: { matchAll: async () => (visible ? [{ visibilityState: 'visible', url: 'https://x/rm/app/' }] : []) } };
  vm.runInNewContext(fs.readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8'), { self, URL, caches: {}, fetch: null, Response: null });
  let w; h.push({ data: { json: () => ({ data: { title: 't', body: 'b', tag } }) }, waitUntil: p => { w = p; } }); await w; return shown;
}
const IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', AN = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
let x = await push(IP, true, 'xwn-1203'); ok(x.length === 1 && x[0].silent === true, '아이폰 · 앱 보임 → 소리 없이 띄움 (구독 안 끊기게)');
x = await push(IP, false, 'xwn-1203'); ok(x.length === 1 && !x[0].silent && x[0].renotify, '아이폰 · 앱 닫힘 → 소리');
x = await push(AN, true, 'xwn-1203'); ok(x.length === 0, '안드로이드 · 앱 보임 → 예전처럼 안 띄움');
x = await push(AN, false, 'xwn-1203'); ok(x.length === 1 && x[0].requireInteraction, '안드로이드 · 앱 닫힘 → 예전과 같음');
console.log(fail ? '❌ 실패 ' + fail : '✅ 모두 통과 ' + pass); process.exit(fail ? 1 : 0);

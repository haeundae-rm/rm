// 📱 메이드 화면으로 보기 시험 (2026-12-30) — NODE_PATH=…/node_modules node test/view_test.mjs [사진 넣을 폴더] · 이름은 모두 예시
//   ① 메이드 휴대폰(/rm/)과 화면 글자 · 모양이 똑같은지 ② 창 안에서 무엇을 눌러도 진짜 저장소에 쓰기가 0건인지 ③ 관리자 기기 기록을 안 건드리는지
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), SHOT = process.argv[2] || '';
let fail = 0; const ok = (c, l, x) => { if (!c) fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l + (c ? '' : ' → ' + String(x).slice(0, 600))); };
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---------- 파일 확인
{ const vs = rd('view/store.js'), im = [...vs.matchAll(/import\s*\{([^}]*)\}\s*from/g)].map(m => m[1].split(',').map(x => x.trim().split(' ')[0])).flat();
  ok(im.sort().join() === 'SERVER_TIME,get,getQuery,listenDoc,listenQuery,onUser' && !/import\s*\*|import\(/.test(vs), '보기 저장소는 읽는 함수만 가져옴', im);
  const body = f => rd(f).replace(/^[\s\S]*<body>/, '').replace(/src="(\.\.\/)?app\//g, 'src="app/');
  ok(body('view/index.html') === body('index.html'), '보기 화면의 뼈대 = 메이드 주소(/rm/) 뼈대', '다름'); }

// ---------- 가짜 서버: 진짜 store.js 자리에 끼움. 쓰기는 맨 바깥 창 __W 에 적힘
const DAY = '2026-12-30', FAKE = `
const T = window.top; const DB = T.__DB || (T.__DB = JSON.parse(T.name)); const W = T.__W || (T.__W = []); const LS = T.__LS || (T.__LS = []);
export const SERVER_TIME = { __server: 1 }; export const kind = 'firebase'; export const keep = { on: true };
const c = x => JSON.parse(JSON.stringify(x === undefined ? null : x));
const hit = (d, w) => (w || []).every(([k, op, v]) => op === '==' ? d[k] === v : op === 'in' ? v.includes(d[k]) : op === 'array-contains' ? (d[k] || []).includes(v) : true);
const kids = (p, w) => Object.keys(DB).filter(k => k.startsWith(p + '/') && k.split('/').length === p.split('/').length + 1 && hit(DB[k], w)).map(k => ({ id: k.split('/').pop(), data: c(DB[k]), pending: false }));
T.__put = (p, d) => { DB[p] = d; LS.forEach(f => f()); };
const wr = (k, p, d) => { if (!/^errors/.test(p)) W.push(k + ' ' + p); DB[p] = c(d); LS.forEach(f => f()); return Promise.resolve(); };
export function onUser(cb) { setTimeout(() => cb(T.__USER), 0); return () => {}; }
export const signInAnon = async () => {}, signInEmail = async () => { W.push('signIn'); }, signOut = async () => { W.push('signOut'); }, idToken = async () => 'x', pushToken = async () => { W.push('pushToken'); return ''; };
export const get = async p => c(DB[p]), getQuery = async (p, w) => kids(p, w), count = async (p, w) => kids(p, w).length;
export const restHas = async () => false, settled = async () => true, reset = async () => {};
export const set = (p, d) => wr('set', p, d), merge = (p, d) => wr('merge', p, d), del = p => wr('del', p, null), batch = o => { W.push('batch'); }, add = (p, d) => ({ id: 'x', done: wr('add', p + '/x' + Math.random(), d) });
const sub = f => { LS.push(f); setTimeout(f, 0); return () => { const i = LS.indexOf(f); if (i >= 0) LS.splice(i, 1); }; };
export const listenDoc = (p, cb) => sub(() => cb(c(DB[p]), { fromCache: false, pending: false }));
export const listenQuery = (p, w, cb) => sub(() => cb(kids(p, w), { fromCache: false, pending: 0 }));`;
const at = h => Date.parse(DAY + 'T' + h + ':00+09:00'), R = (room, o) => Object.assign({ room: String(room), tags: [], note: '', due: '', after: '', memo: '' }, o);
const D = 'days/' + DAY, DB = {
  [D]: { maids: ['김가람', '이나래', '박다솜', '최라온'], label: '12월 30일 (수)', at: at('08:30') },
  [D + '/plans/김가람']: { rooms: [R(1201), R(1202, { tags: ['VIP'], note: '입실 17:00' }), R(1205, { tags: ['단체:예시단체'], due: '14:00' }), R(1206, { tags: ['주의'], note: '시설 샤워기' }), R(1301), R(1303), R(1304)] },
  [D + '/plans/이나래']: { rooms: [R(1401), R(1402), R(1403)] }, [D + '/plans/박다솜']: { rooms: [R(1501), R(1502)] }, [D + '/plans/최라온']: { rooms: [R(1601), R(1602), R(3001)] },
  [D + '/recs/1201_김가람']: { room: '1201', maid: '김가람', status: '완료', issues: [], memo: '', at: at('10:20'), clientAt: at('10:20'), uid: 'phoneA', proxy: false },
  [D + '/changes/c1']: { kind: '교환', maid: '김가람', room: '1305', to: '이나래', toRoom: '1403', by: '본인', at: at('10:30'), clientAt: at('10:30'), uid: 'phoneA', parties: ['김가람', '이나래'] },
  [D + '/keys/k1']: { floor: 12, maid: '김가람', key: 'A', reason: '', by: '본인', at: at('08:40'), clientAt: at('08:40'), uid: 'phoneA' },
  ['devices/phoneA']: { name: '김가람', at: at('08:00') }, ['devices/old']: { name: '김가람', at: at('08:00') - 9e9 }, ['devices/phoneC']: { name: '박다솜', at: at('08:00') }, ['devices/phoneE']: { name: '정마루', at: at('08:00') - 864e5 },
  'meta/teams': { mate: { 박다솜: '최라온', 최라온: '박다솜' }, pairs: ['박다솜,최라온'] }, 'meta/keys': { from: '2026-12-01', on: true },
  ['meta/xwn_' + DAY]: { date: DAY, rooms: { 1301: { hm: '10:41', at: at('10:41') } } }, ['meta/prio_' + DAY]: { date: DAY, list: [{ id: 'p', name: '우선정비', rooms: ['1303'], until: '13:00', rank: 1, at: at('10:00') }] },
  ['push_rm/phoneA']: { name: '김가람', token: 'tok-0123456789abcdef', at: at('08:00') }, ['leave_dev/phoneA']: { name: '김가람', pids: ['pA'] }, 'leave_people/pA': { name: '김가람', hired: '2020-01-01', job: '룸메이드' },
  ['sup/' + DAY]: { date: DAY, src: 'app', issued: at('10:05'), plan: [{ d: DAY, m: '김가람', w: '예시보조', n: 4, r: '1201,1202,1205,1206' }] },
  'notices/n1': { id: 'n1', title: '예시 공지', body: '안내', popup: true, from: DAY, to: DAY }, 'notices/n0': { id: 'n0', title: '지난 공지', body: '예전', popup: true, from: '2026-11-01' }
};
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, u.replace(/^\/rm\//, '') + (/\/$/.test(u) ? 'index.html' : ''));
  if (!u.startsWith('/rm/') || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', { js: 'application/javascript', html: 'text/html', css: 'text/css', json: 'application/json', png: 'image/png' }[f.split('.').pop()] || 'text/plain');
  r.end(u === '/rm/app/store.js' ? FAKE : fs.readFileSync(f));
}).listen(0); await new Promise(z => srv.on('listening', z));
const base = 'http://localhost:' + srv.address().port, b = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined) });
async function page(user, w, h, url, ls) {
  const c = await b.newContext({ viewport: { width: w, height: h }, timezoneId: 'Asia/Seoul', locale: 'ko-KR', serviceWorkers: 'block' }), p = await c.newPage(); p.errs = []; await c.grantPermissions(['notifications'], { origin: base });
  await c.route(x => !x.href.startsWith(base), x => x.abort());
  p.on('pageerror', e => p.errs.push(e.message));
  await p.addInitScript(([db, user, now, ls]) => { const N = Date, d0 = now - N.now(); class X extends N { constructor(...a) { a.length ? super(...a) : super(N.now() + d0); } static now() { return N.now() + d0; } } window.Date = X;
    if (window.top === window) { window.name = db; window.__USER = user; Object.entries(ls || {}).forEach(([k, v]) => localStorage.setItem(k, v)); } }, [JSON.stringify(DB), user, at('11:05'), ls]);
  await p.goto(base + url); await p.waitForTimeout(1500); return p;
}
const ADMIN = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: '' };
const openView = async (p, name) => { if (name) { await p.click('[data-view="' + name + '"]'); await p.click('.amode [data-mview]'); } else await p.click('.mghead [data-mview]'); await p.waitForSelector('#mview iframe'); await p.waitForTimeout(1500); return p.frames().find(f => /\/view\//.test(f.url())); };
const norm = f => f.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('script,#sync,.toast').forEach(x => x.remove()); c.querySelectorAll('.sum-ch').forEach(x => { x.classList.remove('go'); x.removeAttribute('style'); }); /* 하루 한 번 꽃 피는 움직임의 순간 차이 */ return c.innerHTML.replace(/\s+/g, ' '); });
const shot = async (p, n) => { if (SHOT) await p.screenshot({ path: path.join(SHOT, n + '.png') }); };

// ---------- ① 똑같은지: 진짜 메이드 휴대폰 화면 ↔ 관리자의 보기 창
const same = async () => { const m = await page({ uid: 'phoneA', anon: true, email: '' }, 360, 780, '/rm/', { rm_inst_hide: '9999999999999', rm2_acks_김가람: '{"n0":1}', rm_push: JSON.stringify({ uid: 'phoneA', name: '김가람', at: at('08:00'), tok: '0123456789abcdef' }) });
  const a = await page(ADMIN, 1440, 900, '/rm/', { rm_sound: 'off', rm_push: 'mine' });
  await shot(a, '1_단추_1440'); let v = await openView(a, '김가람');
  const x = await norm(m), y = await norm(v); let i = 0; while (i < x.length && x[i] === y[i]) i++;
  ok(x === y && /김가람/.test(x) && x.length > 3000, '메이드 휴대폰 화면과 똑같음 (공지 창 포함, ' + x.length + '글자)', '폰: ' + x.slice(i - 60, i + 160) + ' || 보기: ' + y.slice(i - 60, i + 160));
  await v.evaluate(() => document.querySelector('.npanel') && 0); await shot(a, '2_보기_공지창_1440');
  // ② 눌러 보기: 공지 확인 → 출근 → 객실 완료 → 추가 → 키 → 더티 요청 → 알림 → 관리자 로그인
  const click = async s => { const e = v.locator(s).first(); if (await e.count()) { await e.click({ timeout: 3000 }); await a.waitForTimeout(350); return true; } console.log('     (없음) ' + s); return false; };
  const act = async t => { const e = v.locator('#sheet button', { hasText: t }).last(); if (await e.count()) { await e.click({ timeout: 3000 }); await a.waitForTimeout(500); return true; } console.log('     (없음) 단추 ' + t + ' / ' + (await v.locator('#sheet').innerText()).slice(0, 200)); return false; };
  await act('확인'); ok(!(await v.locator('.npanel').count()), '공지 확인을 누르면 창 안에서 닫힘');
  const y2 = await norm(v); if (SHOT) { await shot(a, '3_보기_1440'); await m.locator('#sheet button', { hasText: '확인' }).last().click(); await m.waitForTimeout(500); await shot(m, '비교_메이드휴대폰_360'); }
  await click('[data-room="1206"]'); await shot(a, '4_객실창_1440');
  const before = await v.evaluate(() => window.__rm.state().recs); await act(/정비 완료|완료/); await a.waitForTimeout(500);
  const after = await v.evaluate(() => Object.keys(window.__rm.state().recs)); ok(after.includes('1206') && !before['1206'], '객실 완료 → 창 안에서는 도장이 찍힘', after);
  await shot(a, '5_연습표시_1440'); ok(/연습으로 누른 것/.test(await a.innerText('.mvn')), '위 띠에 「연습으로 누른 것 · 저장되지 않음」', await a.innerText('.mvn'));
  await click('[data-addroom]'); await v.locator('#roomno').fill('1210'); await act('추가'); await a.waitForTimeout(400); ok(await v.locator('[data-room="1210"]').count(), '객실 추가도 창 안에서만');
  await click('[data-dreq]'); await v.waitForSelector('[data-dqsend]', { timeout: 9000 }).then(() => click('[data-dqsend]'), () => ok(false, '더티 요청 창', '안 열림'));
  await v.evaluate(() => { const d = document.querySelector('#dreqsheet'); if (d) d.innerHTML = ''; });
  await click('[data-notifbtn]'); await click('.mw-btn'); await a.waitForTimeout(600); await shot(a, '6_내근무_1440'); ok(await v.locator('.mw').count(), '내 근무 창도 열림');
  // 저장소 쓰기 함수 직접 부르기 (화면에 없는 길까지)
  await v.evaluate(async () => { const S = await import(new URL('../app/store.js', location.href).href); await S.set('days/x', { a: 1 }); await S.merge('leave_apps/x', { a: 1 }); await S.add('errors', { a: 1 }).done; await S.del('devices/phoneA'); await S.signOut(); await S.signInEmail('a', 'b').catch(() => {}); });
  const W = await a.evaluate(() => window.__W); ok(W.length === 0, '진짜 저장소에 쓰기 0건 · 로그아웃 0건', W.join(' / '));
  ok(await a.evaluate(() => localStorage.getItem('rm_sound') === 'off' && localStorage.getItem('rm_push') === 'mine' && !Object.keys(localStorage).some(k => /김가람/.test(k))), '관리자 기기의 기록(소리 · 알림 · 확인함)은 그대로');
  // 실시간 · 처음으로
  await a.evaluate(([p, d]) => window.__put(p, d), [D + '/recs/1301_김가람', { room: '1301', maid: '김가람', status: '완료', issues: [], memo: '', at: at('11:06'), clientAt: at('11:06'), uid: 'phoneA', proxy: false }]); await a.waitForTimeout(500);
  ok(await v.evaluate(() => !!window.__rm.state().recs['1301']), '메이드가 실제로 완료하면 보기 창에도 바로');
  await a.click('[data-mvr]'); await a.waitForTimeout(1500); v = a.frames().find(f => /\/view\//.test(f.url()));
  ok(await v.evaluate(() => !window.__rm.state().recs['1206'] && !!window.__rm.state().recs['1301']) && /보기 전용/.test(await a.innerText('.mvn')), '「처음으로」 → 연습한 것이 사라지고 진짜 화면');
  // 사람 바꾸기: 2인 1조(휴대폰은 짝 이름으로 등록) · 오늘 배정 없는 분 · 등록 휴대폰 없는 분
  const pick = async n => { await a.selectOption('#mview select', n); await a.waitForTimeout(1500); v = a.frames().find(f => /\/view\//.test(f.url())); return v.evaluate(() => [window.__rm.state().me, document.body.innerText]); };
  const opts = await a.$$eval('#mview option', L => L.map(o => o.textContent)); ok(opts.join() === '김가람,이나래,박다솜·최라온,정마루', '고르기 목록 (조는 한 줄, 배정 없는 분은 아래)', opts);
  let r = await pick('박다솜'); ok(r[0] === '박다솜' && /3001/.test(r[1]) && /1501/.test(r[1]), '2인 1조는 합친 화면', r[1]);
  r = await pick('이나래'); ok(r[0] === '이나래' && /등록된 휴대폰이 없는/.test(await a.innerText('.mvn')), '등록 휴대폰 없는 분도 보임 + 안내', r[0]);
  r = await pick('정마루'); ok(/배정 객실이 없어요/.test(r[1]), '오늘 배정 없는 분 = 그분이 보는 안내 화면', r[1]);
  await a.goBack(); await a.waitForTimeout(400); ok(!(await a.locator('#mview').count()) && /\/rm\/$/.test(a.url()), '뒤로가기 = 보기 창만 닫힘');
  ok(!a.errs.length && !m.errs.length, '화면 오류 0건', a.errs.concat(m.errs).join(' / ')); await a.context().close(); await m.context().close(); };
// ---------- ③ 폭마다 · 휴대폰 · 로그인 안 됨 · 주소로 바로
const wide = async w => { const a = await page(ADMIN, w, w === 390 ? 800 : 720, '/rm/'); await shot(a, '7_관리자_' + w); const v = await openView(a, '');
  const o = await a.evaluate(() => { const B = document.querySelector('.mvb').getBoundingClientRect(), f = document.querySelector('#mview iframe').getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('.mvb button,.mvb select')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < 0); }).length, rows: Math.round(B.height), bottom: f.bottom <= innerHeight + 1 }; });
  ok(o.over <= 0 && !o.cut && o.bottom && o.rows < 80, w + 'px: 넘침 · 잘림 없음', JSON.stringify(o)); await shot(a, '8_보기_' + w); await a.click('[data-mvx]'); await a.context().close(); };
const alone = async () => { const p = await page({ uid: 'z', anon: true, email: '' }, 800, 700, '/rm/view/#' + encodeURIComponent('김가람')); ok(/\/rm\/app\//.test(p.url()), '보기 주소를 따로 열면 앱으로 넘어감', p.url()); await p.context().close(); };
await Promise.all([same(), alone(), ...[1000, 1093, 1288, 390].map(wide)]);   // 서로 상관없는 것은 한꺼번에
await b.close(); srv.close(); console.log(fail ? '❌ 실패 ' + fail : '✅ 모두 통과'); process.exit(fail ? 1 : 0);

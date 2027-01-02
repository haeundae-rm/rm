// 🔔 진짜 크롬에 푸시를 넣어 보는 시험 (2026-12-30) — NODE_PATH=…/node_modules node test/sw_push_test.mjs [sw.js 를 바꿔 볼 파일]
//   두 주소(/rm/ · /rm/app/) 모두 휴대폰 알림이 떠야 함. 12/18~12/30 에는 /rm/ 쪽 sw.js 에 받는 부분이 없어 안 떴음
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), ALT = process.argv[2];
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (/\/$/.test(u)) { r.setHeader('content-type', 'text/html'); return r.end('<title>t</title>'); }
  const f = u === '/rm/sw.js' && ALT ? ALT : path.join(ROOT, u.replace(/^\/rm\//, ''));
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', /\.js$/.test(f) ? 'application/javascript' : 'image/png'); r.end(fs.readFileSync(f));
}).listen(0); await new Promise(z => srv.on('listening', z));
const base = 'http://localhost:' + srv.address().port; let fail = 0;
const b = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined) });
for (const at of ['/rm/', '/rm/app/']) {
  const c = await b.newContext(); await c.grantPermissions(['notifications'], { origin: base });
  const p = await c.newPage(); await p.goto(base + at); await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; window.got = 0; navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.rmGot) window.got++; }); navigator.serviceWorker.startMessages(); });
  const cdp = await c.newCDPSession(p); let id = null; cdp.on('ServiceWorker.workerRegistrationUpdated', e => e.registrations.forEach(x => { if (x.scopeURL === base + at) id = x.registrationId; }));
  await cdp.send('ServiceWorker.enable'); await p.waitForTimeout(500);
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: base, registrationId: id, data: JSON.stringify({ data: { title: '🔔 시험 알림', body: '가명', tag: 'rm-test', sid: '1700000000000-0' } }) });
  await p.waitForTimeout(1200);
  const n = await p.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map(x => [x.title, x.tag, x.icon]));
  const got = await p.evaluate(async () => (await (await caches.open('rm-push')).keys()).some(r => r.url.endsWith('/__got/1700000000000-0')));
  const live = await p.evaluate(async sc => window.got === 1 && !!(await (await caches.open('rm-push-sw')).match(sc + '__sw/2')), base + at);   // 2027-01-02 앱에 「받았다」 알림 + 받은 표시를 남기는 sw 라는 표시
  const ic = n[0] ? await p.evaluate(u => fetch(u).then(r => r.status), n[0][2]) : 0, good = n.length === 1 && n[0][1] === 'rm-test' && ic === 200 && got && live;
  if (!good) fail++; console.log((good ? '  ✅ ' : '  ❌ ') + at + ' 알림 ' + n.length + '건 ' + JSON.stringify(n) + ' 받은 표시 ' + (got ? 'O' : 'X') + ' 앱에 전달 ' + (live ? 'O' : 'X')); await c.close();
}
await b.close(); srv.close(); console.log(fail ? '❌ 실패 ' + fail : '✅ 두 주소 모두 알림이 뜸'); process.exit(fail ? 1 : 0);

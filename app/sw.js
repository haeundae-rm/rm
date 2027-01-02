// 정비 레포트 서비스 워커 (⑤ 오프라인 열기, 2026-11-05 · 11/25 딸린 파일 매번 확인)
// - 앱 화면 파일(index.html·app.js·style.css …)은 '인터넷 먼저': 연결되면 늘 새 파일을 받고(예전 화면이 남지 않게) 사본을 휴대폰에 저장
//   인터넷이 끊겼거나 4초 넘게 응답이 없으면 저장해 둔 사본으로 열기 → 지하·엘리베이터에서도 앱이 열림
// - Firebase 프로그램·글꼴(주소에 버전이 들어 있어 안 바뀜)은 '저장본 먼저'
// - version.json(새 버전 확인)과 Firestore 자료는 건드리지 않음 (자료는 Firestore 가 휴대폰에 따로 보관)
const CACHE = 'rm-shell-v1';
const WAIT = 4000;
const SCOPE = new URL(self.registration.scope).pathname;   // /rm/ (밖의 sw.js 가 이 파일을 불러 씀) 또는 /rm/app/
const ICON = SCOPE.replace(/app\/$/, '') + 'icon-192.png';
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.indexOf('rm-shell-') === 0 && k !== CACHE).map(k => caches.delete(k)));
  // 2027-01-02: 「이 sw 는 받은 표시를 남긴다」 + 언제부터 → 앱(push.js)은 이때부터 온 알림만 「못 받음」으로 셈
  try { const c = await caches.open('rm-push-sw'), k = new URL('__sw/2', self.registration.scope).href; if (!(await c.match(k))) await c.put(k, new Response(String(Date.now()))); } catch (_) {}
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin && u.pathname.indexOf(SCOPE) === 0) {
    if (/version\.json$/.test(u.pathname)) return;
    e.respondWith(netFirst(e, req));
  } else if ((u.origin === 'https://www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0) || u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com' || (u.origin === 'https://cdn.jsdelivr.net' && u.pathname.indexOf('/pretendard') > 0)) {
    e.respondWith(cacheFirst(e, req));
  }
});
function keep(e, req, res) {
  if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put(req, c)).catch(() => {})); }
  return res;
}
async function fromCache(req) {
  const c = await caches.open(CACHE);
  return (await c.match(req)) || (await c.match(req, { ignoreSearch: true })) ||
    (req.mode === 'navigate' ? (await c.match(SCOPE)) || (await c.match(SCOPE + 'index.html', { ignoreSearch: true })) : undefined);
}
function netFirst(e, req) {
  return new Promise(resolve => {
    let done = false;
    const fin = r => { if (!done && r) { done = true; resolve(r); } };
    // 11/25 안정화: 버전 표시(?v=) 없이 불리는 딸린 파일(store · keys · rsync …)도 매번 '바뀌었나'만 확인 (안 바뀌면 304 로 거의 데이터 안 씀)
    //   → 업데이트 직후 10분 동안 새 app.js + 옛 딸린 파일이 섞여 도는 일 막음. 첫 화면(navigate) 요청은 옵션을 붙일 수 없어 그대로
    const net = (req.mode === 'navigate' ? fetch(req) : fetch(req, { cache: 'no-cache' })).then(res => keep(e, req, res));
    e.waitUntil(net.catch(() => {}));
    const fallback = async () => { const c = await fromCache(req); if (c) fin(c); return c; };
    const t = setTimeout(fallback, WAIT);
    net.then(res => { clearTimeout(t); fin(res); })
      .catch(async () => { clearTimeout(t); if (!(await fallback())) fin(Response.error()); });
  });
}
async function cacheFirst(e, req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  return keep(e, req, await fetch(req));
}
// 🔔 서버 푸시 (12/18): 서버 함수 rmPush 가 데이터만 보냄 { title, body, tag, url } → 여기서 휴대폰 알림을 띄움
//   앱 화면이 지금 보이면 띄우지 않음 (앱이 직접 소리 · 진동 · 띠를 냄 → 두 번 울리지 않게). 「시험 알림」(rm-test)은 늘 띄움
//   12/30: 아이폰은 푸시를 받고 알림을 안 띄우는 일이 세 번 쌓이면 그 휴대폰 구독을 끊어 버림 (「켜짐」인데 알림이 안 옴) → 아이폰은 앱이 보여도 소리 없이 띄움
const APPLE = /iPhone|iPad|iPod/.test(self.navigator.userAgent) || (/Safari/.test(self.navigator.userAgent) && !/Chrome|Chromium|Android/.test(self.navigator.userAgent));
self.addEventListener('push', e => {
  let d = {};
  try { const j = e.data ? e.data.json() : {}; d = j.data || j.notification || j || {}; } catch (_) { try { d = { body: e.data ? e.data.text() : '' }; } catch (__) {} }
  e.waitUntil((async () => {
    let quiet = false;
    // 12/30 받은 표시: 서버가 붙인 번호(sid)를 휴대폰에 적어 둠 → 앱(push.js)이 서버 「보낸 목록」과 견줘 못 받은 것을 찾음
    if (d.sid) try { const c = await caches.open('rm-push'); await c.put(new URL('__got/' + d.sid, self.registration.scope).href, new Response('1')); const k = await c.keys(); await Promise.all(k.slice(0, -40).map(x => c.delete(x))); (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(x => x.postMessage({ rmGot: 1 })); } catch (_) {}   // rmGot: 열려 있는 앱이 경고를 바로 지움
    if (d.tag !== 'rm-test') {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (all.some(c => c.visibilityState === 'visible' && new URL(c.url).pathname.indexOf(SCOPE) === 0)) { if (!APPLE) return; quiet = true; }
    }
    await self.registration.showNotification(d.title || '🔔 정비 레포트', {
      body: d.body || '앱을 열어 확인해 주세요', tag: d.tag || 'rm', renotify: !quiet, silent: quiet, requireInteraction: !quiet && /^(xwn|late|prio)-/.test(d.tag || ''),
      icon: ICON, badge: ICON, vibrate: quiet ? undefined : [400, 150, 400, 150, 400], data: { url: d.url || SCOPE }
    });
    if (d.tag === 'rm-test') (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(c => c.postMessage({ rmTest: 1 }));   // 점검 창에 「휴대폰까지 왔다」고 알림 (12/30)
  })());
});
// 🟣 늦은 퇴실 알림 (11/27): 알림을 누르면 열려 있는 레포트 화면으로 (없으면 새로 열기)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = all.find(x => new URL(x.url).pathname.indexOf(SCOPE) === 0);
    if (c) return c.focus();
    return self.clients.openWindow(SCOPE);
  })());
});

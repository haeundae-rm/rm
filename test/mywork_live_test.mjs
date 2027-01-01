// 📊 「내 근무」 실시간 (2027-01-01) — node test/mywork_live_test.mjs (가명): 열어 둔 채로 정비보고서에서 방이 바뀌면 달력 · OT 가 같이 바뀜, 닫으면 그만 받음
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright'), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), B = 'https://t.test/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '✓ ' : '❌ ') + l); };
const HTML = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="app/style.css"><div id="sheet" style="position:fixed;inset:0;overflow:auto;background:#F4F5FA"></div><script type="module">
import { setupMyWork } from './app/mywork.js'; import { makeLeaveApi } from './app/leave_my.js';
const D = window.D = { 'leave_dev/u1': { name: '가람', pids: ['p1'] }, 'leave_people/p1': { name: '가람', target: false }, 'leave_work/ot_p1_2026-12': { v: 2, at: 1, upto: '2026-12-31', days: { '2026-12-30': { u: 10, ot: 1, a: 10 }, '2026-12-31': { u: 12, ot: 3, a: 12 } } } };
const plan = (d, n) => { D['days/' + d + '/plans/가람'] = { rooms: Array.from({ length: n }, (_, i) => String(401 + i)) }; }; plan('2026-12-30', 10); plan('2026-12-31', 12);
const subs = window.subs = new Set(); window.fire = () => subs.forEach(f => f());
const S = { get: async p => D[p] ? JSON.parse(JSON.stringify(D[p])) : null, getQuery: async () => [], listenDoc: (p, cb) => { const f = () => cb(D[p] || null); subs.add(f); setTimeout(f, 0); return () => subs.delete(f); } };
const api = makeLeaveApi(S, () => 'u1'); let dlg = null;
window.MW = setupMyWork({ esc: s => String(s), lsGet: k => localStorage.getItem(k), lsSet: (k, v) => {}, toast() {}, vibe() {}, call: (f, a, as) => api(f, a, as, '가람'), watchOt: api.watchOt, me: () => '가람', mate: () => '', isAdm: () => false, dlg: () => dlg, setDlg: d => { dlg = d; }, closeDlg() {} });
</script><button data-mw="open" id="o" style="position:fixed;z-index:9">열기</button></html>`;
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 1500 }, timezoneId: 'Asia/Seoul' }); await c.clock.install({ time: new Date('2026-12-31T16:00:00+09:00') });
await c.route('**/*', r => { const u = new URL(r.request().url()); if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: HTML }); const f = path.join(ROOT, u.pathname); if (!u.href.startsWith(B) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: f.endsWith('.css') ? 'text/css' : 'application/javascript; charset=utf-8', body: fs.readFileSync(f) }); });
const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); await p.goto(B); await p.evaluate(() => document.getElementById('o').click()); await p.waitForSelector('#mw-stat');
const see = () => p.evaluate(() => ({ day: [...document.querySelectorAll('.mw-cal .c')].find(x => x.querySelector('.d')?.textContent === '31').innerText.replace(/\s+/g, ' '), ot: [...document.querySelectorAll('.mw-wk')].find(x => x.innerText.startsWith('OT')).innerText.replace(/\s+/g, ' '), sum: document.querySelector('.mw-sub').innerText }));
let s = await see(); ok(/배정 12/.test(s.day) && /^OT 4개/.test(s.ot) && /배정 22실/.test(s.sum), '처음: 31일 12실 · OT 4 · ' + s.ot);
await p.evaluate(() => { D['leave_work/ot_p1_2026-12'] = { v: 2, at: 2, upto: '2026-12-31', days: { '2026-12-30': { u: 10, ot: 1, a: 10 }, '2026-12-31': { u: 13, ot: 4, a: 13 } } }; fire(); }); await p.waitForTimeout(400);
s = await see(); ok(/배정 13/.test(s.day) && /^OT 5개/.test(s.ot) && /배정 23실/.test(s.sum), '방이 넘어오면 그대로 두어도 31일 13실 · OT 5');
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
await p.evaluate(() => { D['leave_work/ot_p1_2026-12'] = { v: 2, at: 3, aw: 7, upto: '2026-12-31', days: { '2026-12-30': { u: 12, ot: 3, a: 10, r: 2 }, '2026-12-31': { u: 16, ot: 7, a: 13, r: 3 } } }; fire(); }); await p.waitForTimeout(400);
s = await see(); ok(/^OT 12개 정비한 OT\s*5개\s*🏆 시상으로 받은 유닛\s*7개/.test(s.ot) && /배정 13/.test(s.day), '시상을 적으면 바로: 합계 12 = 정비 5 + 시상 7 (날짜에 든 5 + 따로 지급 2), 달력은 그대로');
if (process.env.SHOT2) await p.locator('#mw-stat').screenshot({ path: process.env.SHOT2 });
await p.evaluate(() => MW.closed()); ok(await p.evaluate(() => subs.size) === 0, '닫으면 그만 받음'); ok(!errs.length, '오류 없음 ' + errs.join());
await b.close(); console.log(pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);

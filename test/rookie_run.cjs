// 🌱 신입 메이드 모드 시험 — node rk_run.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const RM = path.join(__dirname, '..'), SHOT = process.env.SHOT || '', FAKE = path.join(__dirname, 'rookie_fake.js');
const DAY = '2026-12-04', D = 'days/' + DAY;
const R = (r, tags) => ({ room: r, tags: tags || [], note: '', due: '', after: '', memo: '' });
const base = () => ({
  [D]: { label: '시험', maids: ['가나다', '라마바', '사아자'] },
  [D + '/plans/가나다']: { rooms: [R('1212'), R('1401'), R('1808'), R('2305'), R('3001')] },
  [D + '/plans/라마바']: { rooms: [R('1501')] },
  [D + '/plans/사아자']: { rooms: [R('1601')] },
  'devices/maid1': { name: '가나다', date: DAY },
  'meta/rookie': { people: { '가나다': { from: '2026-11-28', to: '2026-12-11' } }, lists: {} },
  'staff/s1': { name: '사아자', job: '룸메이드', hired: '2026-12-01', status: '재직' },
  'staff/s2': { name: '라마바', job: '룸메이드', hired: '2019-03-04', status: '재직' }
});
let ok = 0, bad = 0; const T = (c, m) => { if (c) ok++; else bad++; console.log((c ? '  ✅ ' : '  ❌ ') + m); };
async function open(b, seed, user, vw) {
  const ctx = await b.newContext({ viewport: vw || { width: 390, height: 844 }, deviceScaleFactor: vw ? 1 : 2, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await ctx.route('**/*', r => { const u = r.request().url();
    if (!u.startsWith('https://haeundae-rm.github.io/rm/')) return r.fulfill({ status: 200, body: '' });
    let f = u.slice('https://haeundae-rm.github.io/rm/'.length).split('?')[0] || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = f === 'app/store.js' ? FAKE : path.join(RM, f);
    if (!fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.json$/.test(f) ? 'application/json' : 'text/html', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.clock.install({ time: new Date(DAY + 'T09:10:00+09:00') });
  await p.addInitScript(([s, u]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); }, [seed, user]);
  await p.goto('https://haeundae-rm.github.io/rm/app/' + (user.anon ? '' : '?hub=set')); await p.waitForTimeout(1500);
  for (const s of ['[data-x="1"]', '[data-act="ack"]']) { const x = p.locator('#sheet ' + s); if (await x.count()) await x.first().click().catch(() => {}); }
  return p;
}
const shot = async (p, f, full) => { if (SHOT) { await p.waitForTimeout(250); await p.screenshot({ path: path.join(SHOT, f), fullPage: !!full }); } };
(async () => {
  const b = await chromium.launch();
  console.log('① 메이드 (신입 기간 안)');
  let p = await open(b, base(), { uid: 'maid1', anon: true });
  const band = await p.locator('.rk-band').innerText().catch(() => '');
  T(/12\/11까지/.test(band) && /8일 남음/.test(band), '맨 위 띠: 12/11까지 · 8일 남음 → ' + band.replace(/\n/g, ' '));
  T(await p.locator('[data-room="1212"] .rk-chip').innerText() === '🌱 취사형 (오륙도)', '1212 칩 = 취사형');
  T(await p.locator('[data-room="2305"] .rk-chip').innerText() === '🌱 특화 (23·24층)', '2305 칩 = 특화');
  T(await p.locator('[data-room="3001"] .rk-chip').innerText() === '🌱 로얄', '3001 칩 = 로얄');
  await shot(p, '1_메이드_띠_칩.png');
  await p.click('[data-room="1212"]'); await p.waitForTimeout(400);
  const nItems = await p.locator('.rk-i').count();
  T(nItems === 20, '1212 체크리스트 = 취사 7 + 공통 13 = ' + nItems);
  await p.click('.rk-i[data-rk="0"]'); await p.click('.rk-i[data-rk="1"]'); await p.waitForTimeout(150);
  T(/2 \/ 20/.test(await p.locator('.rk-h').innerText()), '두 개 누르면 2 / 20');
  T(await p.locator('[data-act="allok"]').count() === 1, '완료 단추 그대로 (막지 않음)');
  await shot(p, '2_메이드_방창_체크리스트.png');
  await p.locator('#sheet button[data-x="1"]').first().click();
  await p.waitForTimeout(300); T(await p.locator('#sheet .rk').count() === 0, '닫힘'); await p.click('[data-room="1212"]'); await p.waitForTimeout(300);
  const hh = await p.locator('.rk-h').innerText().catch(e => 'ERR ' + e.message.slice(0, 80));
  T(/2 \/ 20/.test(hh), '닫았다 다시 열어도 ✓ 남음 (휴대폰 기억) ' + hh);
  await p.locator('#sheet button[data-x="1"]').first().click().catch(() => {}); await p.waitForTimeout(200);
  await p.click('[data-room="3001"]'); await p.waitForTimeout(300);
  await shot(p, '3_메이드_로얄.png');
  T(p.errs.length === 0, '오류 없음 ' + p.errs.join(' | '));
  await p.context().close();

  console.log('② 기간 끝난 날');
  const s2 = base(); s2['meta/rookie'].people['가나다'] = { from: '2026-11-10', to: '2026-11-23' };
  p = await open(b, s2, { uid: 'maid1', anon: true });
  T(await p.locator('.rk-band').count() === 0 && await p.locator('.rk-chip').count() === 0, '띠 · 칩 없음');
  await p.click('[data-room="1212"]'); await p.waitForTimeout(300);
  T(await p.locator('.rk').count() === 0 && await p.locator('.chk .it').count() === 4, '방 창은 예전 그대로 (자가인스펙션 4개)');
  await p.context().close();

  console.log('③ 관리자 설정 (허브 창)');
  for (const w of [1000, 1093, 1288, 1440]) {
    p = await open(b, base(), { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' }, { width: w, height: 900 });
    await p.click('[data-atab="set"]'); await p.waitForTimeout(400);
    const card = p.locator('.card', { hasText: '신입 메이드 모드' });
    await card.scrollIntoViewIfNeeded();
    const t = await card.innerText();
    if (w === 1000) { T(/가나다/.test(t) && /11\/28 ~ 12\/11/.test(t), '켜진 분: 가나다 11/28~12/11'); T(/사아자/.test(t) && /12\/1 입사/.test(t) && !/라마바/.test(t), '입사 2주 안 된 분 제안: 사아자만'); }
    await card.screenshot({ path: SHOT ? path.join(SHOT, '4_관리자_' + w + '.png') : '/dev/null' }).catch(() => {});
    if (w === 1440) {
      await p.click('[data-rksug="사아자"]'); await p.waitForTimeout(300);
      let doc = await p.evaluate(() => window.__seed['meta/rookie']);
      T(doc.people['사아자'] && doc.people['사아자'].from === '2026-12-01' && doc.people['사아자'].to === '2026-12-14', '제안 켜기 → 12/1~12/14 저장');
      await p.click('[data-rkoff="가나다"]'); await p.waitForTimeout(300);
      doc = await p.evaluate(() => window.__seed['meta/rookie']);
      T(!doc.people['가나다'] && doc.people['사아자'], '끄기 → 가나다 빠짐');
      await p.click('[data-rkadd]'); await p.waitForTimeout(200);
      await p.click('[data-rkname="라마바"]'); await p.fill('#rkfrom', '2026-12-04'); await p.waitForTimeout(100);
      await shot(p, '5_관리자_켜기창.png');
      await p.click('#sheet [data-do="ok"]'); await p.waitForTimeout(300);
      doc = await p.evaluate(() => window.__seed['meta/rookie']);
      T(doc.people['라마바'] && doc.people['라마바'].to === '2026-12-17', '오늘 명단에서 켜기 → 라마바 12/4~12/17');
      await p.click('[data-rkedit]'); await p.waitForTimeout(200);
      await p.click('[data-rkg="FOR"]'); await p.waitForTimeout(200);
      await shot(p, '6_관리자_체크리스트고치기.png');
      await p.fill('#rktxt', '💡 시험 안내\n주방: 시험 항목 하나'); await p.click('#sheet [data-do="ok"]'); await p.waitForTimeout(300);
      doc = await p.evaluate(() => window.__seed['meta/rookie']);
      T(doc.lists.FOR === '💡 시험 안내\n주방: 시험 항목 하나' && doc.people['라마바'], '체크리스트 저장 (명단은 그대로)');
      T(p.errs.length === 0, '오류 없음 ' + p.errs.join(' | '));
      
    }
    await p.context().close();
  }
  console.log('④ 고친 체크리스트가 메이드에게');
  const s4 = base(); s4['meta/rookie'].lists = { FOR: '💡 시험 안내\n주방: 시험 항목 하나' };
  p = await open(b, s4, { uid: 'maid1', anon: true });
  await p.click('[data-room="1212"]'); await p.waitForTimeout(300);
  T(await p.locator('.rk-i').count() === 14 && /시험 안내/.test(await p.locator('.rk').innerText()), '취사 1 + 공통 13 = 14, 안내 줄 보임');
  await p.context().close();
  await b.close();
  console.log('\n' + ok + ' 통과 · ' + bad + ' 실패'); process.exit(bad ? 1 : 0);
})();

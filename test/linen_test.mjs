// 🧺 「린넨 회수」 메모 → 메이드 휴대폰 「VIP 린넨 별도 회수」 (2027-01-02): node test/linen_test.mjs
import { _test } from '../app/engine.js';
const R = (room, m1, m2) => ({ room, name: '가명', m1, m2, st: '1' });
const row = (m1, m2) => { const r = _test.makeRows({ rooms: [R('401', m1, m2)], cards: [], groups: [], themes: [] }, 'd').rows[0]; return { tags: r[3], note: r[4], memo: r[7] }; };
let bad = 0; const ok = (c, m, x) => { console.log((c ? '✅ ' : '❌ ') + m, c ? '' : JSON.stringify(x)); if (!c) bad++; };
for (const m of ['린넨 회수', '린넨회수', 'VIP 린넨 회수', 'VIP린넨회수', '회수(VIP린넨)', '린넨 회수 2세트', '*린넨 회수']) { const r = row(m); ok(r.note === '회수 VIP린넨', '「' + m + '」 → 회수 VIP린넨', r); ok(!/VIP|14시|학단/.test(r.tags), '  우선정비 · VIP 표시는 안 붙음', r); }
let r = row('린넨회수 완료'); ok(!r.note, '「린넨회수 완료」는 안 뜸', r);
r = row('린넨 교체'); ok(!r.note, '「린넨 교체」는 안 뜸', r);
r = row('과도', '린넨 회수'); ok(/^학단$|학단\|/.test(r.tags) && !/학단 회수/.test(r.tags) && /회수 VIP린넨/.test(r.note), '「과도」 + 「린넨 회수」 = 학단 회수로 잘못 읽지 않음', r);
r = row('과도 회수'); ok(/학단 회수/.test(r.tags), '「과도 회수」는 그대로 학단 회수', r);
r = row('르씨엘', '린넨회수'); ok(/VIP/.test(r.tags) && /회수 VIP린넨/.test(r.note), '르씨엘 방은 VIP 그대로 + 린넨', r);
r = row('악취(담배)\n린넨 회수'); ok(r.note === '악취 담배 · 회수 VIP린넨', '악취와 같이', r);
r = row('*엑스트라 베드 추가'); ok(r.note === '❗엑스트라 베드 추가', '❗ 중요 메모는 그대로', r);
console.log(bad ? '❌ ' + bad + '개 실패' : '✅ 모두 통과'); process.exit(bad ? 1 : 0);

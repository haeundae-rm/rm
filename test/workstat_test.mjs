// node test/workstat_test.mjs — 📊 특근 · 공휴일 근무 · OT (소장님 예시 그대로)
import assert from 'assert';
import { workStat, HOL, mergePub } from '../app/workstat.js';
const mk = (ym, list) => { const d = {}; list.forEach(([k, a]) => d[ym + '-' + String(k).padStart(2, '0')] = { a, d: a }); return d; };
let ok = 0; const t = (n, f) => { f(); ok++; console.log('✓', n); };
// 2026-11: 30일, 토·일 9개
const full = n => Array.from({ length: n }, (_, i) => [i + 1, 9]);
t('11월 보유 휴무 9', () => assert.strictEqual(workStat({}, '2026-11', '2026-12-05').weekend, 9));
t('7일 쉼 → 특근 2 (지난달)', () => { const s = workStat(mk('2026-11', full(23)), '2026-11', '2026-12-05'); assert.strictEqual(s.rest, 7); assert.strictEqual(s.extra, 2); assert.strictEqual(s.fill, 0); });
t('11일 쉼 → 특근 0, 연차로 채울 날 2', () => { const s = workStat(mk('2026-11', full(19)), '2026-11', '2026-12-05'); assert.strictEqual(s.extra, 0); assert.strictEqual(s.fill, 2); });
t('OT: 11·10 → 3', () => assert.strictEqual(workStat(mk('2026-11', [[2, 11], [3, 10]]), '2026-11', '2026-12-05').ot, 3));
t('OT: 8 인 날은 빼지 않음 (결산 규칙) → 11·10·8 = 3', () => assert.strictEqual(workStat(mk('2026-11', [[2, 11], [3, 10], [4, 8]]), '2026-11', '2026-12-05').ot, 3));
t('OT: 9.5 이상만 (9 → 0, 9.5 → 0.5)', () => assert.strictEqual(workStat(mk('2026-11', [[2, 9], [3, 9.5]]), '2026-11', '2026-12-05').ot, 0.5));
t('OT: 결산이 올린 날은 결산 숫자 (간단 · VOC 차감 반영) + 그 뒤는 예상', () => {
  const days = mk('2026-11', [[2, 11], [3, 11], [20, 12]]);
  const pub = { upto: '2026-11-10', days: { '2026-11-02': { u: 10.5, ot: 1.5 }, '2026-11-03': { u: 10, ot: 1 } } };
  const s = workStat(days, '2026-11', '2026-12-05', pub);
  assert.strictEqual(s.otPub, 2.5); assert.strictEqual(s.otEst, 3); assert.strictEqual(s.ot, 5.5);
});
t('OT: 결산 기간 안인데 결산엔 없는 날 = 0 (결산이 VOC로 깎은 날 등)', () => {
  const s = workStat(mk('2026-11', [[2, 10]]), '2026-11', '2026-12-05', { upto: '2026-11-30', days: {} });
  assert.strictEqual(s.ot, 0);
});
t('OT: 결산 나눔 유닛은 쉬는 날에도 셈', () => {
  const s = workStat({}, '2026-11', '2026-12-05', { upto: '2026-11-30', days: { '2026-11-07': { u: 1, ot: 0.5 } } });
  assert.strictEqual(s.ot, 0.5); assert.strictEqual(s.work, 0);
});
t('이번 달(22일까지): 쉰 날 · 남은 휴무, 특근은 아직 0', () => {
  const s = workStat(mk('2026-11', full(16)), '2026-11', '2026-11-22');   // 1~16 출근, 17~21 쉼, 22 오늘 배정 없음
  assert.strictEqual(s.rest, 5); assert.strictEqual(s.left, 4); assert.strictEqual(s.extra, 0);
});
t('공휴일 근무 (2026-10-05 대체 · 10-09 한글날)', () => { const s = workStat(mk('2026-10', [[5, 9], [9, 9], [6, 9]]), '2026-10', '2026-11-01'); assert.deepStrictEqual(s.hol.map(h => h.day), ['2026-10-05', '2026-10-09']); });
t('공휴일 목록 요일 점검 (대체공휴일은 월 · 화)', () => Object.keys(HOL).filter(k => HOL[k] === '대체공휴일').forEach(k => assert.ok([1, 2].includes(new Date(k + 'T00:00:00Z').getUTCDay()), k)));
// 1/1 소장님 「실시간」: 서버가 올린 자료(v:2)로 달력 배정도 맞춤
const V2 = { v: 2, upto: '2027-01-02', days: { '2026-12-30': { u: 10, ot: 1, a: 10 }, '2026-12-31': { u: 12, ot: 3, a: 13 }, '2027-01-01': { u: 11, ot: 2, a: 11 }, '2027-01-02': { u: 10, ot: 1, a: 10 } } };
t('달력: 지난 날은 정비보고서 그대로 (받은 방 · 넘긴 방 · 다 넘긴 날 · 새로 생긴 날)', () => {
  const d = mergePub({ '2026-12-29': { a: 9, d: 9 }, '2026-12-31': { a: 14, d: 14 } }, Object.assign({}, V2, { upto: '2026-12-31' }), '2026-12', '2027-01-01');
  assert.deepStrictEqual(d, { '2026-12-30': { a: 10, d: 0 }, '2026-12-31': { a: 13, d: 13 } });
});
t('오늘: 배정을 받기 전(보내기 전 초안)엔 달력 · OT 둘 다 안 보임, 받은 뒤 같이 보임 · 내일 초안은 안 셈', () => {
  assert.deepStrictEqual(mergePub({}, V2, '2027-01', '2027-01-01'), {}); assert.strictEqual(workStat({}, '2027-01', '2027-01-01', V2).ot, 0);
  const d = mergePub({ '2027-01-01': { a: 10, d: 2 } }, V2, '2027-01', '2027-01-01'), s = workStat(d, '2027-01', '2027-01-01', V2);
  assert.deepStrictEqual(d, { '2027-01-01': { a: 11, d: 2 } }); assert.strictEqual(s.ot, 2); assert.strictEqual(s.work, 1); assert.strictEqual(s.pubUpto, '2027-01-01');
});
t('옛 자료(v 없음)면 달력은 예전 그대로', () => { const x = { '2026-12-31': { a: 14, d: 14 } }; assert.strictEqual(mergePub(x, { upto: '2026-12-31', days: {} }, '2026-12', '2027-01-01'), x); });
console.log(ok + '개 통과');

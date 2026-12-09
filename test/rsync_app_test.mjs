// 📋 앱 정비보고서 → 메이드 휴대폰 연결 시험 (2026-11-27) — node test/rsync_app_test.mjs  (가명)
//   appData(jbr 한 날) → engine makeRows → planSync: 엑셀 때와 같은 결과 · 바뀐 방만 · 손으로 바꾼 방 · 완료 방 보호
import { appData, planSync, THEME_ROOMS, srvLiveOf, ginOf, opLines, impOfNote, careOfNote } from '../app/rsync.js';
import { _test } from '../app/engine.js';
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✅ ' : '  ❌ ') + m); c ? pass++ : fail++; };
const DAY = '2026-11-28';
const r = {}; ['401', '402', '403', '404', '501', '502', '3001', '1707', '601'].forEach(k => { r[k] = ['1', '', '', '', 0, 0]; });
r['401'][1] = '가람'; r['402'][1] = '가람'; r['403'][1] = '나래'; r['404'][1] = '나래'; r['501'][1] = '나래'; r['3001'][1] = '가람'; r['1707'][1] = '나래';
r['502'] = ['', '', '', '', 0, 1];   // 연박
r['601'] = ['1', '', '미정비', '', 0, 0];
r['403'][2] = 'VIP'; r['404'][0] = '2';
const doc = { date: DAY, src: 'app', rooms: Object.keys(r), r, cards: [{ n: '가람', u: 4 }, { n: '나래', u: 4 }], groups: [{ name: '시험단', time: '15:00', rooms: '501' }] };
const rows0 = _test.makeRows(appData(doc), DAY).rows;
ok(rows0.length === 7 && rows0.every(x => x[0] === DAY), '배정 줄 7개 (연박 · 미정비 방 없음)');
const tg = room => (rows0.find(x => x[2] === room) || [])[3] || '';
ok(/VIP/.test(tg('403')) && /재실/.test(tg('404')) && /단체/.test(tg('501')) && /테마/.test(tg('1707')), '꼬리표: VIP · 재실 · 단체 · 테마(고정 ' + THEME_ROOMS.length + '실)');
// 메이드 앱 상태 = 아침 올린 배정 그대로
const maidsOf = rows => { const m = {}; rows.forEach(x => { (m[x[1]] = m[x[1]] || []).push({ room: x[2], tags: String(x[3]).split('|').filter(Boolean), note: x[4], due: x[5], after: x[6] }); }); return Object.keys(m).map(n => ({ name: n, rooms: m[n] })); };
const st = (extra = {}) => Object.assign({ maids: maidsOf(rows0), info: {}, chg: [], mine: {}, done: {}, pick: ['재실', '단체', '테마', '룸체', 'VIP', '연박·재입', '주의', '당직', '학단 복구'], ign: {} }, extra);
let p = planSync(rows0, st());
ok(p.ops.length === 0, '바뀐 것 없으면 넘길 것 없음 (' + p.ops.length + ')');
// 오더테이커가 앱에서 402 를 가람 → 나래로, 601 미정비 풀고 가람에게
const d2 = JSON.parse(JSON.stringify(doc)); d2.r['402'][1] = '나래'; d2.r['601'] = ['1', '가람', '', '', 0, 0];
p = planSync(_test.makeRows(appData(d2), DAY).rows, st());
const k = p.ops.map(o => o.k + ' ' + o.maid + ' ' + o.room).sort();
ok(k.join(' / ') === ['제외 가람 402', '추가 가람 601', '추가 나래 402'].sort().join(' / '), '바뀐 방만: ' + k.join(' / '));
// 완료된 방은 빼지 않음 · 메이드/관리자가 손으로 바꾼 방은 안 건드림
p = planSync(_test.makeRows(appData(d2), DAY).rows, st({ done: { '402': ['가람'] }, chg: [{ id: 'x1', data: { room: '601' } }] }));
const k2 = p.ops.map(o => o.k + ' ' + o.maid + ' ' + o.room).sort();
ok(!k2.includes('제외 가람 402') && !k2.some(x => x.endsWith('601')) && p.diff.length === 2, '완료 방(402) · 손으로 바꾼 방(601) 보호: ' + k2.join(' / ') + ' · 다른 점 ' + p.diff.map(x => x.room + ' ' + x.why).join(', '));
// 재실로 바뀜 → 표시만
const d3 = JSON.parse(JSON.stringify(doc)); d3.r['401'][0] = '2';
p = planSync(_test.makeRows(appData(d3), DAY).rows, st());
ok(p.ops.length === 1 && p.ops[0].k === '표시' && p.ops[0].room === '401' && p.ops[0].to.tags.includes('재실'), '재실 표시만 넘김');
// 12/3: 단체 입실 시간만 바꿔도 넘김 (전엔 표시 · 정비 시간만 비교 → 안 넘어갔음)
const d4 = JSON.parse(JSON.stringify(doc)); d4.groups[0].time = '17시';
p = planSync(_test.makeRows(appData(d4), DAY).rows, st());
ok(p.ops.length === 1 && p.ops[0].k === '표시' && p.ops[0].room === '501' && p.ops[0].to.gin === '17시' && /입실 17시/.test(p.ops[0].note), '단체 시간 15:00 → 17시: 501 표시 넘김 (' + opLines(p.ops).map(x => x.room + ' ' + x.s).join(', ') + ')');
// 넘긴 뒤(info 저장됨 · 메이드 화면 안내 줄 바뀜) → 다시 비교하면 같음
const after4 = st({ info: { '501': { tags: p.ops[0].to.tags, after: '', due: '', note: p.ops[0].note, by: '보고서' } } });
after4.maids.forEach(m => m.rooms.forEach(x => { if (x.room === '501') x.note = p.ops[0].note; }));
ok(planSync(_test.makeRows(appData(d4), DAY).rows, after4).ops.length === 0, '넘긴 뒤엔 또 안 넘김');
// 시간 지움 → 「입실 시간 추후 공지」 로 넘김
const d5 = JSON.parse(JSON.stringify(doc)); d5.groups[0].time = '';
p = planSync(_test.makeRows(appData(d5), DAY).rows, st());
ok(p.ops.length === 1 && p.ops[0].room === '501' && p.ops[0].to.gin === '' && /추후 공지/.test(p.ops[0].note), '시간 지우면 「추후 공지」로 넘김');
// 담당 없는 단체 방은 넘길 사람 없음 · 관리자가 표시 고친 방은 다른 점으로만
const d6 = JSON.parse(JSON.stringify(doc)); d6.groups[0].time = '17시'; d6.groups[0].rooms = '501,601';
p = planSync(_test.makeRows(appData(d6), DAY).rows, st({ info: { '501': { tags: ['단체'], note: '입실 15:00', by: '관리자' } } }));
ok(p.ops.length === 0 && p.diff.some(x => x.room === '501' && /관리자/.test(x.why)), '담당 없는 방(601) 안 넘김 · 관리자가 고친 방(501)은 다른 점으로');
// 안내 줄이 60자 넘어도 「입실」은 남음
ok(ginOf('입실 17시 · ' + 'x'.repeat(80)) === '17시' && ginOf('입실 시간 추후 공지') === '' && ginOf('고객 외출 시 정비 · 입실 16:30') === '16:30', 'ginOf: 입실 시각 읽기');
// ❗ 중요 메모 (12/5): 정비보고서 「*」 메모 → 안내 줄 맨 앞 「❗…」 · 넣고 빼면 메이드 휴대폰으로 넘어감 · 없는 방은 그대로
{ const d3 = JSON.parse(JSON.stringify(doc)); d3.r['401'][2] = '*손님 알레르기 · 베개 교체'; d3.r['402'][3] = '일반 메모\n＊ 수건 4장 추가';
  const rows3 = _test.makeRows(appData(d3), DAY).rows, nt = room => (rows3.find(x => x[2] === room) || [])[4] || '';
  ok(/^❗손님 알레르기, 베개 교체/.test(nt('401')) && /^❗수건 4장 추가/.test(nt('402')) && !/❗/.test(nt('403')), '안내 줄 맨 앞 ❗: ' + nt('401') + ' / ' + nt('402'));
  p = planSync(rows3, st()); const sh = p.ops.filter(o => o.k === '표시').map(o => o.room).sort();
  ok(sh.join(',') === '401,402' && p.ops.every(o => o.k === '표시') && /^❗/.test(p.ops[0].note), '❗ 넣은 방만 넘김: ' + sh.join(','));
  const st3 = st({ maids: maidsOf(rows3) }); ok(planSync(rows3, st3).ops.length === 0, '넘긴 뒤엔 같음 (다시 안 넘김)');
  const p4 = planSync(rows0, st3); ok(p4.ops.filter(o => o.k === '표시').map(o => o.room).sort().join(',') === '401,402' && !/❗/.test(p4.ops[0].note), '「*」 지우면 ❗ 빼서 넘김');
  const long = '입실 17시 · 고객 외출 시 정비 · VIP 우선 정비 · ' + 'x'.repeat(30) + ' · ❗' + 'y'.repeat(50);
  ok(impOfNote(long) === impOfNote(impOfNote(long) ? '입실 17시 · ' + impOfNote(long) : '') && /^❗y/.test(impOfNote(long)), '60자 넘어도 ❗ 는 입실 다음 맨 앞 · 잘린 글자로 비교'); }
// ☁ 서버 반영 (11/28): 서버가 live 로 5분 안에 소식 → PC 연결 창은 쉼
const T = Date.parse('2026-11-28T10:00:00+09:00');
ok(srvLiveOf({ runMode: 'live', state: 'ok', at: T - 60e3 }, T) && !srvLiveOf({ runMode: 'shadow', state: 'ok', at: T - 60e3 }, T) && !srvLiveOf({ runMode: 'live', state: 'ok', at: T - 6 * 60e3 }, T) && !srvLiveOf({ runMode: 'live', state: 'off', at: T }, T) && srvLiveOf({ runMode: 'live', state: 'hold', at: { toMillis: () => T } }, T) && !srvLiveOf(null, T),
  '서버 live · 5분 안 → PC 쉼 / 그림자 · 5분 넘음 · off → PC 가 반영');
// 🏷 주의 내용 칩 (12/9): 악취(담배) · 시설(샤워기·비데) · 회수(다리미) · 직접 쓴 고장 글 → 안내 줄에 내용 · 끝난 일은 뺌 · 내용만 바꿔도 넘김
{ const d7 = JSON.parse(JSON.stringify(doc)); d7.r['401'][2] = '악취(담배)'; d7.r['402'][2] = '시설(샤워기·비데)'; d7.r['403'][3] = '회수(다리미)'; d7.r['404'][2] = '에어컨 고장'; d7.r['3001'][2] = '악취해제'; d7.r['1707'][2] = '시설작업완료';
  const rows7 = _test.makeRows(appData(d7), DAY).rows, nt = room => (rows7.find(x => x[2] === room) || [])[4] || '', tg7 = room => (rows7.find(x => x[2] === room) || [])[3] || '';
  ok(careOfNote(nt('401')) === '악취 담배' && careOfNote(nt('402')) === '시설 샤워기·비데' && careOfNote(nt('403')) === '회수 다리미' && careOfNote(nt('404')) === '주의 에어컨 고장', '내용: ' + ['401', '402', '403', '404'].map(nt).join(' / '));
  ok(['401', '402', '403', '404'].every(k => /주의/.test(tg7(k))) && !/주의/.test(tg7('3001')) && !careOfNote(nt('3001')) && !careOfNote(nt('1707')), '꼬리표 「주의」는 그대로(회수도) · 끝난 일은 내용도 주의도 없음');
  p = planSync(rows7, st()); ok(p.ops.filter(o => o.k === '표시').map(o => o.room).sort().join(',') === '401,402,403,404', '내용 생긴 방만 넘김');
  const st7 = st({ maids: maidsOf(rows7) }); ok(planSync(rows7, st7).ops.length === 0, '넘긴 뒤엔 같음');
  const d8 = JSON.parse(JSON.stringify(d7)); d8.r['401'][2] = '악취(하수구)'; p = planSync(_test.makeRows(appData(d8), DAY).rows, st7);
  ok(p.ops.length === 1 && p.ops[0].room === '401' && /악취 하수구/.test(p.ops[0].note), '냄새만 바꿔도 넘김: ' + opLines(p.ops).map(x => x.s).join(''));
  const d9 = JSON.parse(JSON.stringify(d7)); d9.r['401'][2] = '*악취(담배)'; const n9 = (_test.makeRows(appData(d9), DAY).rows.find(x => x[2] === '401') || [])[4];
  ok(/^❗악취\(담배\)/.test(n9) && !careOfNote(n9), '「*」 줄은 ❗로만 (겹치지 않음): ' + n9);
  const long = '입실 17시 · 고객 외출 시 정비 · VIP 우선 정비 · ' + 'x'.repeat(30) + ' · 악취 담배';
  ok(careOfNote(long) === '악취 담배', '60자 넘어도 내용 칩은 앞쪽으로'); }
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);

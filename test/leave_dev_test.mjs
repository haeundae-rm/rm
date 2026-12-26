// node test/leave_dev_test.mjs — 「내 근무」·「내 휴무」 휴대폰 승인 안내 (가명)
import assert from 'assert';
import { makeLeaveApi } from '../app/leave_my.js';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const PEOPLE = { 'leave_people/p1': { name: '가나다', target: true } };
const api = (uid, docs, fail) => makeLeaveApi({ get: async p => { if (fail && fail(p)) throw Object.assign(new Error('offline'), { code: 'unavailable' }); return docs[p] || null; }, getQuery: async () => [] }, () => uid);
const OLD = Object.assign({ 'leave_dev/OLDPHONE1': { name: '가나다', pids: ['p1'] } }, PEOPLE);
const both = async (c, re) => { for (const f of ['myWorkHello', 'myPerson']) await assert.rejects(c(f, [], '', '가나다'), re); };
let ok = 0; const t = async (n, f) => { await f(); ok++; console.log('✓', n); };
await t('승인된 휴대폰은 둘 다 열림', async () => { const c = api('OLDPHONE1', OLD); assert.strictEqual((await c('myWorkHello', [], '', '가나다')).approved, true); assert.strictEqual((await c('myPerson', [], '', '가나다')).pid, 'p1'); });
await t('같은 이름이라도 새 휴대폰(다시 깐 앱)은 승인 전 + 휴대폰 표시', () => both(api('NEWPHONE2', OLD), /승인 전.*이 휴대폰: NEWPH/));
await t('승인됐어도 신호가 약하면 「승인 전」이 아니라 연결 안내', () => both(api('OLDPHONE1', OLD, p => p.startsWith('leave_dev/')), /^Error: 인터넷 연결이 약해서/));
await t('명단을 못 읽어도 연결 안내', () => assert.rejects(api('OLDPHONE1', OLD, p => p.startsWith('leave_people/'))('myPerson', [], '', '가나다'), /^Error: 인터넷 연결이 약해서/));
console.log(ok + '개 통과');

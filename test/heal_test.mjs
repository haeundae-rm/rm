// 🩹 배정 못 받은 휴대폰 스스로 고치기 시험 (2026-12-30) — node test/heal_test.mjs
import { setupHeal } from '../app/heal.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-30', P = ['days/' + D]; let ls = {}; globalThis.localStorage = { getItem: k => ls[k] ?? null, setItem: (k, v) => { ls[k] = v; } };
function mk(o = {}) { const c = { t: 0, asked: 0, resets: [], reloads: 0, rep: [] };
  c.h = setupHeal({ restHas: async () => { c.asked++; if (o.err) throw new Error('x'); return !!o.has; }, settled: async () => !o.pending, reset: async d => { c.resets.push(d); } },
    { now: () => c.t, report: (w, m) => c.rep.push(m), cache: () => false, done() {}, still: () => !o.came, serverDay: async () => o.sd || D, reload: () => c.reloads++ });
  c.go = async (t, p = P) => { c.t = t; return c.h.tick(D, p); }; return c; }
let c = mk({ has: true }); await c.go(1); await c.go(9000); ok(!c.asked, '처음 12초는 안 물어봄');
ok(await c.go(13000) === 'reset' && c.resets[0] === '' && c.reloads === 1 && c.rep.length === 1, '서버엔 있음 → 보관함 비우고 다시 열기 + 오류 기록');
c = mk({ has: true }); await c.go(1); ok(await c.go(13000) === 'reset' && c.resets[0] === D, '같은 날 두 번째 → 보관함 없이 열기');
c = mk({ has: true }); await c.go(1); ok(await c.go(13000) === 'gaveup' && !c.reloads, '세 번째부터는 다시 열지 않음 (끝없는 새로고침 방지)');
ls = {}; c = mk({ has: false }); await c.go(1); ok(await c.go(13000) === 'none' && !c.reloads, '서버에도 없음 = 진짜 준비 중 → 그대로');
await c.go(20000); ok(c.asked === 1, '1분에 한 번만 물어봄'); await c.go(80000); ok(c.asked === 2, '1분 뒤 다시');
c = mk({ has: true, pending: true }); await c.go(1); ok(await c.go(13000) === 'pending' && !c.resets.length, '안 보낸 기록이 있으면 비우지 않음');
c = mk({ has: true, came: true }); await c.go(1); ok(await c.go(13000) === 'came' && !c.reloads, '묻는 사이 들어오면 그대로');
c = mk({ has: true, sd: '2026-12-31' }); await c.go(1); ok(await c.go(13000) === 'date' && c.h.badDay() === '2026-12-31' && !c.reloads, '휴대폰 날짜가 다르면 날짜 안내');
c = mk({ err: true }); await c.go(1); ok(await c.go(13000) === 'err' && !c.reloads, '못 물어보면 그대로');
c = mk({ has: true }); await c.go(1); await c.go(5000, []); await c.go(13000); ok(!c.asked, '배정이 보이면 처음부터 다시 셈');
console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);

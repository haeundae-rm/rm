// heal.js — 배정은 올라왔는데 이 휴대폰만 「아직 준비 중」으로 보일 때 스스로 확인하고 고침 (2026-12-30)
//   소장님: 배정됐는데 한 분만 「배정 준비 중」, 이름을 다시 고르면 잠깐 보였다가 10초 안에 되돌아감
//   화면이 「배정 없음」이면 실시간 연결 · 휴대폰 보관함을 거치지 않는 다른 길(REST)로 서버에 한 번 더 물어봄
//     서버에도 없음 → 진짜 준비 중 (그대로)
//     서버엔 있음   → 휴대폰 보관함이 꼬인 것 → 보관함을 비우고 다시 엶. 그래도 또 그러면 그날은 보관함 없이 엶 (S.reset(true))
//     휴대폰 날짜가 서버와 다름 → 날짜 안내
//   1/1: 자다 깬 휴대폰(화면 꺼짐 · 앱 뒤로)은 깬 순간부터 다시 셈 — 자는 동안 흐른 시간이 12초로 쳐져, 연결이 살아나기도 전에 보관함을 비우고 오류로 남겼음
//        아직 서버와 연결 전(o.cache)이면 30초까지 기다림
//   아직 안 보낸 완료 기록이 있으면 절대 비우지 않음 (S.settled)
const KEY = 'rm_heal';
export function setupHeal(S, o) {
  let next = 0, busy = false, bad = '', since = 0, last = 0;
  const now = o.now || (() => Date.now());
  const hidden = o.hidden || (() => typeof document !== 'undefined' && document.visibilityState === 'hidden');
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } };
  async function run(day, paths) {
    const sd = await o.serverDay().catch(() => '');
    if (sd && sd !== day) { if (bad !== sd) { bad = sd; o.report('배정 확인', '휴대폰 날짜 ' + day + ' · 서버 날짜 ' + sd); } return 'date'; }
    bad = '';
    let hit = '';
    for (const p of paths) if (await S.restHas(p)) { hit = p; break; }
    if (!hit) return 'none';
    if (!o.still(hit)) return 'came';                      // 묻는 사이에 화면에 들어옴
    const L = load(), n = L.day === day ? L.n || 0 : 0;
    const clean = n < 2 && await S.settled(5000);          // 오류 기록도 저장이라, 안 보낸 기록 확인을 먼저
    if (clean && !o.still(hit)) return 'came';
    o.report('배정 확인', '서버엔 있는데 휴대폰이 못 받음 (' + hit.split('/').slice(0, 3).join('/') + ') · ' + (o.cache() ? '연결 안 됨' : '연결됨') + ' · ' + (n + 1) + '번째');
    if (n >= 2) return 'gaveup';
    if (!clean) return 'pending';
    await S.settled(5000);                                 // 방금 남긴 오류 기록이 올라갈 시간 (안 올라가도 진행)
    if (!save({ day, n: n + 1 })) return 'nosave';         // 횟수를 못 적는 휴대폰은 끝없이 다시 열릴 수 있어 안 함
    await S.reset(n >= 1 ? day : '');
    o.reload(); return 'reset';
  }
  return {
    badDay: () => bad,
    // 화면을 그릴 때마다 불러도 됨. paths = 지금 비어 있는 문서들 ([] = 잘 보임)
    async tick(day, paths) {
      const t = now(), slept = last && t - last > 10000; last = t;   // 화면이 켜져 있으면 3초마다 불림 → 10초 넘게 비었으면 자다 깬 것
      if (!paths.length) { since = 0; bad = ''; return; }
      if (!S.restHas || busy) return;
      if (hidden()) { since = 0; return; }
      if (!since || slept) since = t;
      if (t - since < (o.cache() ? 30000 : 12000) || t < next) return;   // 처음 12초(연결 전이면 30초)는 그냥 기다림 (느린 인터넷)
      busy = true; next = t + 60e3;
      try { return await run(day, paths); } catch (e) { return 'err'; } finally { busy = false; o.done(); }
    }
  };
}

// 🔔 서버 푸시 (2026-12-18, 소장님 「시작합시다」) — 앱을 꺼 두거나 폰이 잠겨 있어도 퇴실 · 늦은 퇴실 · 우선정비 알림
// 메이드가 따로 할 일 없음: 알림이 「허용」인 휴대폰은 앱을 열 때 저절로 등록 → push_rm/{uid} { name, token, at, ua, ver }
// 서버 함수 rmPush 가 허브 정비보고서의 meta/xwn · late · prio 변화를 보고 그 방 담당 메이드(+짝) 휴대폰에 보냄
// 이름 · 로그인 · 토큰이 바뀌었거나 사흘이 지나면 다시 등록 (서버는 3주 넘게 안 연 휴대폰은 안 보냄)
// 「시험 알림」 = test 칸을 찍으면 서버가 이 휴대폰에만 진짜 푸시를 보냄 (앱을 닫아 놓고도 확인 가능)
const VER = '2026.12.18-1';
const KEY = 'rm_push', AGAIN = 3 * 24 * 3600e3;

export function setupPush(S) {
  let uid = '', busy = false, err = '', tried = 0;
  const ls = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } };
  const save = v => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} };
  const ua = navigator.userAgent || '';
  const can = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
  const perm = () => (can() ? Notification.permission : 'none');
  const late = (p, ms, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(msg)), ms))]);

  async function register(name, test) {
    const reg = await navigator.serviceWorker.ready;
    const tok = await late(S.pushToken(reg), 20000, '알림 등록이 늦어요. 인터넷 연결을 확인해 주세요');
    if (!tok) throw new Error('이 브라우저는 서버 알림을 지원하지 않아요');
    const doc = { name, token: tok, at: S.SERVER_TIME, ua: ua.slice(0, 200), ver: VER };
    if (test) doc.test = S.SERVER_TIME;
    await late(S.set('push_rm/' + uid, doc), 15000, '저장이 늦어요. 인터넷 연결을 확인해 주세요');
    save({ uid, name, at: Date.now(), tok: tok.slice(-16) });
  }

  const P = {
    // 서버 알림이 이 휴대폰 · 이 이름으로 켜져 있나 (켜져 있으면 앱이 직접 띄우던 휴대폰 알림은 안 띄움 — 두 번 울리지 않게)
    on(name) { const L = ls(); return perm() === 'granted' && !!uid && L.uid === uid && L.name === name && Date.now() - (L.at || 0) < 21 * 24 * 3600e3; },
    // 허용된 휴대폰: 조용히 등록 · 갱신 (화면 그릴 때마다 불러도 됨)
    sync(name) {
      if (busy || !uid || !name || perm() !== 'granted') return;
      const L = ls();
      if (L.uid === uid && L.name === name && Date.now() - (L.at || 0) < AGAIN) return;
      if (Date.now() - tried < 60e3) return;   // 실패하면 1분 뒤에 다시
      tried = Date.now(); busy = true;
      register(name, false).then(() => { err = ''; }, e => { err = (e && e.message) || ''; console.warn('서버 알림 등록 실패', e); }).then(() => { busy = false; });
    },
    // 「시험 알림」: 등록(또는 갱신)하면서 서버에 시험을 부탁 → 성공이면 true, 안 되면 오류 글
    test(name) {
      if (!uid || !name || perm() !== 'granted') return Promise.resolve('알림이 허용되지 않았어요');
      busy = true;
      return register(name, true).then(() => { err = ''; return true; }, e => { err = (e && e.message) || '시험 알림을 보내지 못했어요'; return err; }).then(r => { busy = false; return r; });
    },
    forget() { save(null); },
    err: () => err,
    _state: () => ({ uid, busy, err, perm: perm(), local: ls() })
  };
  S.onUser(u => { const n = u ? u.uid : ''; if (n !== uid) { uid = n; tried = 0; } });
  return P;
}

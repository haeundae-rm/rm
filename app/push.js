// 🔔 서버 푸시 (2026-12-18, 소장님 「시작합시다」) — 앱을 꺼 두거나 폰이 잠겨 있어도 퇴실 · 늦은 퇴실 · 우선정비 알림
// 메이드가 따로 할 일 없음: 알림이 「허용」인 휴대폰은 앱을 열 때 저절로 등록 → push_rm/{uid} { name, token, at, ua, ver }
// 서버 함수 rmPush 가 허브 정비보고서의 meta/xwn · late · prio 변화를 보고 그 방 담당 메이드(+짝) 휴대폰에 보냄
// 이름 · 로그인 · 토큰이 바뀌었거나 사흘이 지나면 다시 등록 (서버는 3주 넘게 안 연 휴대폰은 안 보냄)
// 「시험 알림」 = test 칸을 찍으면 서버가 이 휴대폰에만 진짜 푸시를 보냄 (앱을 닫아 놓고도 확인 가능)
// 12/30 소장님 「켜짐인데 알림이 안 가는 메이드가 있다」:
//   전엔 휴대폰 「허용」만 보고 「켜짐」이라 했음 → 서버 연결이 끊겨도(등록 실패 · 아이폰이 구독을 끊음 · 서버가 죽은 등록을 지움) 켜짐으로 보이고, 사흘 뒤에야 다시 등록
//   이제 앱을 열 때와 30분마다 서버에 등록이 그대로 있는지 보고, 없거나 다르면 바로 새로 연결. 단추(app.js notifBtn)는 진짜 연결된 때만 「켜짐」
const VER = '2027.01.02-3';
const KEY = 'rm_push', AGAIN = 3 * 24 * 3600e3, CHECK = 30 * 60e3, MISS = 'rm_push_miss', LAG = 2 * 60e3, BURST = 5 * 60e3, SURE = 3 * 60e3;

export function setupPush(S, opt) {
  opt = opt || {};
  let uid = '', busy = false, err = '', tried = 0, checked = 0;
  const ls = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } };
  const save = v => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} };
  const ua = navigator.userAgent || '';
  const can = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
  const perm = () => (can() ? Notification.permission : 'none');
  const late = (p, ms, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(msg)), ms))]);

  // fresh = 죽은 구독을 버리고 새로 (그냥 부르면 Firebase 가 휴대폰에 적어 둔 옛 토큰을 일주일 동안 그대로 돌려줌)
  async function register(name, test, fresh) {
    const id = uid, L0 = ls(), reg = await late(navigator.serviceWorker.ready, 20000, '알림 준비가 늦어요. 앱을 닫았다 다시 열어 주세요');
    if (fresh) { const sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe().catch(() => {}); }
    let tok;
    try { tok = await late(S.pushToken(reg), 20000, '알림 등록이 늦어요. 인터넷 연결을 확인해 주세요'); }
    catch (e) { if (navigator.onLine !== false && !fresh) save(Object.assign(ls(), { dead: 1 })); throw e; }   // 인터넷은 되는데 토큰을 못 받음 → 다음엔 새 구독으로
    if (!tok) throw new Error('이 브라우저는 서버 알림을 지원하지 않아요');
    const n = (L0.n || 0) + (fresh ? 1 : 0);   // 다시 연결한 횟수 (ver 뒤에 +r3 처럼 → 자주 끊기는 휴대폰 찾기)
    const doc = { name, token: tok, at: S.SERVER_TIME, ua: ua.slice(0, 200), ver: VER + (n ? '+r' + Math.min(n, 999) : '') };
    if (test) doc.test = S.SERVER_TIME;
    await late(S.set('push_rm/' + id, doc), 15000, '저장이 늦어요. 인터넷 연결을 확인해 주세요');
    save({ uid: id, name, at: Date.now(), tok: tok.slice(-16), n }); checked = Date.now();
  }
  const drop = dead => { const L = ls(); save({ n: L.n || 0, dead: dead ? 1 : 0 }); };   // 연결 끊김 표시 (횟수는 남김). dead = 서버가 지운 등록 → 새 구독으로만 다시 연결
  const fail = e => { err = (e && e.message) || '알림 연결 실패'; console.warn('서버 알림 등록 실패', e); if (opt.onErr) opt.onErr(((e && e.code) || '') + ' ' + err); return err; };
  const run = f => { busy = true; return f().then(() => { err = ''; return true; }, fail).then(r => { busy = false; if (opt.onChange) opt.onChange(); return r; }); };
  // 서버에 이 휴대폰 등록이 그대로 있나: 'ok' / 'gone'(서버가 지움 = 죽은 등록) / 'diff'(휴대폰 구독이 없거나 이름 · 토큰이 다름)
  async function look(name) {
    const d = await late(S.get('push_rm/' + uid, true), 15000, '확인이 늦어요');
    if (!d || !d.token) return 'gone';
    const reg = await late(navigator.serviceWorker.ready, 15000, '확인이 늦어요'), sub = await reg.pushManager.getSubscription();
    return sub && d.name === name && d.token.slice(-16) === ls().tok ? 'ok' : 'diff';
  }

  // 📭 못 받은 알림 찾기 (12/30 소장님 「재발하지 않으려면」): 서버가 보낸 번호(push_sent/{uid}.sids) 중 이 휴대폰 sw.js 가 못 받은 것을 최근 것부터 이어서 셈
  //   → push_miss/{uid} { name, miss } (수가 바뀔 때만 씀). 2번 이상이면 허브 첫 화면 「알림을 못 받는 휴대폰」. 하나라도 받으면 0
  //   보낸 지 2분 지난 것만. 규칙 v63 전이면 읽기 거절 → 조용히 넘어감
  //   2027-01-02 소장님 「알림이 잘 온다는데 경고에 뜬다」:
  //     ① 받은 표시를 남기는 sw.js 가 이 휴대폰에서 정말 돌기 시작한 때(sw 가 적어 둔 __sw/2)부터만 셈. 옛 sw 로 도는 휴대폰은 알 수 없으니 안 셈
  //     ② 5분 안에 몰려 온 것은 한 번으로 셈  ③ 2번 이상이어도 3분 넘게 지나 다시 봐도 그대로일 때만 알림  ④ 하나라도 받으면(시험 알림도) 그 자리에서 0
  let who = '', gen = 0;
  const mGet = () => { let M = {}; try { M = JSON.parse(localStorage.getItem(MISS) || '{}') || {}; } catch (e) {} return { n: M.n || 0, sus: M.sus || 0 }; };
  const mPut = M => { try { localStorage.setItem(MISS, JSON.stringify(M)); } catch (e) {} };
  const mSend = async (name, n) => { await S.set('push_miss/' + uid, { name, miss: n, at: S.SERVER_TIME, ua: ua.slice(0, 200), ver: VER }); mPut({ n, sus: 0 }); };
  async function missed(name) {
    const g0 = gen, M = mGet(), reg = await late(navigator.serviceWorker.ready, 15000, '확인이 늦어요'), c = await caches.open('rm-push');
    const mark = await (await caches.open('rm-push-sw')).match(new URL('__sw/2', reg.scope).href), since = mark ? Number(await mark.text()) || 0 : 0;
    let n = 0;
    if (since) {
      const d = await S.get('push_sent/' + uid, true), L = (d && Array.isArray(d.sids) ? d.sids : []).map(String).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
      const got = {}; (await c.keys()).forEach(r => { got[r.url.split('/').pop()] = 1; });
      for (let i = L.length - 1, head = 0; i >= 0; i--) {
        const t = parseInt(L[i], 10);
        if (got[L[i]] || t < since) break;
        if (t >= Date.now() - LAG) continue;   // 방금 보낸 것은 아직 모름
        if (!head || head - t > BURST) { n++; head = t; }
      }
    }
    if (g0 !== gen) return;   // 세는 사이에 알림이 도착함
    if (n >= 2 && M.n < 2) {
      if (!M.sus) { mPut({ n: M.n, sus: Date.now() }); setTimeout(() => missed(name).catch(() => {}), (opt.sure || SURE) + 1000); return; }
      if (Date.now() - M.sus < (opt.sure || SURE)) return;
    } else if (M.sus && n < 2) mPut({ n: M.n, sus: 0 });
    if (n !== M.n) await mSend(name, n);
  }
  // sw.js 가 알림을 받았다고 알려 주면 (앱이 열려 있을 때) 바로 경고를 지움
  function gotOne() { gen++; const M = mGet(); if (M.sus) mPut({ n: M.n, sus: 0 }); if (M.n && uid && who) mSend(who, 0).catch(e => console.warn('못 받은 알림 지우기 실패', e)); }
  if (can() && navigator.serviceWorker.addEventListener) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.rmGot) gotOne(); });

  const P = {
    // 서버 알림이 이 휴대폰 · 이 이름으로 켜져 있나 (켜져 있으면 앱이 직접 띄우던 휴대폰 알림은 안 띄움 — 두 번 울리지 않게)
    on(name) { const L = ls(); return perm() === 'granted' && !!uid && L.uid === uid && L.name === name && Date.now() - (L.at || 0) < 21 * 24 * 3600e3; },
    // 단추에 보일 상태: on 연결됨 / wait 연결하는 중 / bad 연결 안 됨
    state(name) { return P.on(name) ? 'on' : perm() === 'none' || (err && !busy) ? 'bad' : 'wait'; },
    // 허용된 휴대폰: 조용히 등록 · 갱신 · 확인 (화면 그릴 때마다 불러도 됨)
    sync(name) {
      if (busy || !uid || !name || perm() !== 'granted') return;
      who = name;
      const L = ls(), now = Date.now();
      if (L.uid === uid && L.name === name) {
        if (now - checked < CHECK) return;
        checked = now; busy = true;
        look(name).then(r => {
          busy = false;
          missed(name).catch(e => console.warn('못 받은 알림 확인 실패', e));
          if (r === 'ok' && now - (L.at || 0) < AGAIN) return;
          if (r !== 'ok') drop(r === 'gone');
          tried = Date.now(); return run(() => register(name, false, r === 'gone'));
        }, () => { busy = false; checked = now - CHECK + 60e3; });   // 인터넷이 안 되면 1분 뒤 다시 확인
        return;
      }
      if (now - tried < 60e3) return;   // 실패하면 1분 뒤에 다시
      tried = now; run(() => register(name, false, !!L.dead));
    },
    // 「시험 알림」: 등록(또는 갱신)하면서 서버에 시험을 부탁 → 성공이면 true, 안 되면 오류 글
    //   죽은 등록이면 서버가 보내다 실패하고 등록을 지움 → 잠시 뒤 확인해서 지워졌으면 새로 연결하고 한 번 더 시험 (fixed(true | 오류 글))
    test(name, fixed, force) {   // force = 구독을 버리고 새로 (점검 창 「다시 시험하기」)
      if (!uid || !name || perm() !== 'granted') return Promise.resolve('알림이 허용되지 않았어요');
      if (busy) return Promise.resolve('알림을 연결하는 중이에요. 잠시 뒤 다시 눌러 주세요');
      return run(() => register(name, true, !!force || !!ls().dead)).then(r => {
        if (r === true) (opt.waits || [5000, 7000]).reduce((p, ms) => p.then(done => done || new Promise(z => setTimeout(z, ms)).then(() => busy || look(name).then(x => {
          if (x !== 'gone') return false;
          drop(true); return run(() => register(name, true, true)).then(y => { if (fixed) fixed(y); return true; });
        }, () => false))), Promise.resolve(false));
        return r;
      });
    },
    forget() { save(null); },
    err: () => err,
    _state: () => ({ uid, busy, err, perm: perm(), local: ls() })
  };
  S.onUser(u => { const n = u ? u.uid : ''; if (n !== uid) { uid = n; tried = 0; } });
  return P;
}

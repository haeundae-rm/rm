// store.js — 정비 레포트 새 앱의 데이터 읽기·쓰기는 전부 여기 한 곳 (Firebase Firestore)
// 화면(app.js)은 Firebase 를 직접 모름 → 시험 때 이 파일만 메모리 가짜로 바꿔 끼움
// 2026-10-31 Firebase 이전 4단계
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut as fbSignOut, updateCurrentUser, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager,
  doc, collection, onSnapshot, getDoc, getDocs, getDocFromServer, getCountFromServer, setDoc, deleteDoc, query, where, writeBatch,
  serverTimestamp, Timestamp, waitForPendingWrites, connectFirestoreEmulator, terminate, clearIndexedDbPersistence
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';

const CFG = {
  apiKey: 'AIzaSyCyESLB9lGONuwXQUWBz6hPw09u9Zq9yFQ',
  authDomain: 'haeundae-rm.firebaseapp.com',
  projectId: 'haeundae-rm',
  storageBucket: 'haeundae-rm.firebasestorage.app',
  messagingSenderId: '468580994597',
  appId: '1:468580994597:web:b2c841463ec39b577679cc'
};
// 📴 정비보고서 오프라인 모드 (12/19): 정비보고서 창(hub/jbr/)은 자기 저장소(브라우저 보관함)를 따로 씀
//   12/12 고침 뒤엔 허브를 먼저 연 PC 에서 정비보고서 창이 「둘째 창 = 메모리 보관」이 돼서, 인터넷이 끊긴 동안 창을 닫거나 새로고침하면 대기분이 사라졌음
//   → 이름 붙은 앱('jbr')으로 열면 저장소가 허브와 따로라 정비보고서 창도 늘 PC 에 보관 (여러 창 나눠 쓰기는 여전히 안 씀 = b815 안 남)
//   로그인은 허브(기본 앱) 로그인을 그대로 옮겨 받음 (같은 프로젝트라 updateCurrentUser 로 복사)
const JBR = typeof location !== 'undefined' && /\/hub\/jbr\//.test(location.pathname);
const base = initializeApp(CFG);
const app = JBR ? initializeApp(CFG, 'jbr') : base;
const auth = getAuth(app);
const auth0 = JBR ? getAuth(base) : null;
// 오프라인 보관: 누른 기록은 휴대폰(브라우저 저장소)에 먼저 남고, 연결되면 자동으로 보냄. 앱을 껐다 켜도 남아 있음
// 12/12: 여러 창이 저장소를 나눠 쓰는 방식(MultipleTab)을 그만 씀 — 허브 + 정비보고서 따로 창처럼 창이 여럿 열리면
//   Firestore 안쪽이 꼬여 「INTERNAL ASSERTION FAILED (b815) … reading 'view'」 로 그 창의 저장이 전부 막혔음.
//   이제 저장소는 먼저 연 창 하나만 쓰고, 뒤에 연 창은 저절로 메모리(창 안)에 보관하며 서버와 바로 주고받음 (Firestore 가 알아서 넘어감)
let db;
// 📱 메이드 화면으로 보기(rm/view/, 12/30): 관리자 화면 안에 한 번 더 열리는 창 → 저장소를 안 쓰고 메모리만 (관리자 창의 보관함을 건드리지 않게)
const VIEW = typeof location !== 'undefined' && /\/rm\/view\//.test(location.pathname);
// 🩹 12/30 (heal.js): 보관함을 비워도 배정을 또 놓친 휴대폰은 그날만 보관함 없이(메모리) + 긴 연결 대신 짧게 묻는 방식으로. 허브 · 정비보고서는 해당 없음
const MEM = 'rm_fs_mem', memDay = (() => { try { return !/\/hub\//.test(location.pathname) && localStorage.getItem(MEM) === new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); } catch (e) { return false; } })();
try { db = VIEW ? initializeFirestore(app, {}) : memDay ? initializeFirestore(app, { experimentalForceLongPolling: true }) : initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentSingleTabManager() }) }); }
catch (e) { console.warn('오프라인 보관을 켜지 못했어요 (사생활 보호 모드 등)', e); db = initializeFirestore(app, {}); }
// 시험용: 가짜 서버(에뮬레이터)에 붙기 — 시험 페이지가 window.__FS_EMU 를 넣었을 때만
if (globalThis.__FS_EMU) { connectFirestoreEmulator(db, '127.0.0.1', globalThis.__FS_EMU.fs); connectAuthEmulator(auth, 'http://127.0.0.1:' + globalThis.__FS_EMU.auth, { disableWarnings: true }); if (auth0) connectAuthEmulator(auth0, 'http://127.0.0.1:' + globalThis.__FS_EMU.auth, { disableWarnings: true }); }
// 이 창이 PC 에 보관하는 창인지 (true = 창을 닫거나 새로고침해도 대기분이 남음 · false = 같은 저장소를 먼저 연 창이 있어 이 창은 메모리 보관)
//   Firestore 는 먼저 연 창 하나만 저장소를 씀 → 같은 이름의 잠금을 먼저 잡은 창 = 저장소를 쓰는 창 (창을 닫으면 잠금도 풀림)
export const keep = { on: null };
if (!VIEW) try { navigator.locks.request('fs-keep:' + app.name, { ifAvailable: true }, l => { keep.on = !!l; return l ? new Promise(() => {}) : null; }); } catch (e) { keep.on = true; }
// 이 창에 쌓인 「아직 서버에 안 간」 저장이 전부 올라가면 끝나는 약속 (새로고침 전에 쌓인 것 포함 — 오프라인이면 연결될 때까지 기다림)
export function waitPending() { return waitForPendingWrites(db); }

// 🩹 배정 다시 확인 (heal.js): 실시간 연결 · 보관함을 안 거치고 서버에 직접 「이 문서가 있나」. 없으면 false, 못 물어보면 오류
export async function restHas(path) {
  const r = await fetch('https://firestore.googleapis.com/v1/projects/' + CFG.projectId + '/databases/(default)/documents/' + path.split('/').map(encodeURIComponent).join('/') + '?mask.fieldPaths=at', { headers: { Authorization: 'Bearer ' + await idToken() }, cache: 'no-store' });
  if (r.status === 404) return false;
  if (!r.ok) throw new Error('rest ' + r.status);
  return true;
}
// 안 보낸 기록이 하나도 없으면 true (ms 안에 다 안 올라가면 false)
export function settled(ms) { return Promise.race([waitForPendingWrites(db).then(() => true, () => false), new Promise(z => setTimeout(() => z(false), ms))]); }
// 보관함 비우기 (다시 열기 직전에만). day 를 주면 그날은 보관함 없이 엶
export async function reset(day) {
  try { if (day) localStorage.setItem(MEM, day); } catch (e) {}
  await terminate(db); await clearIndexedDbPersistence(db).catch(e => console.warn('보관함 비우기', e));
}

export const SERVER_TIME = { __server: 1 };
export const kind = 'firebase';

// ---------- 값 바꾸기: 앱 ↔ Firestore
// 쓰기: Date → Timestamp, SERVER_TIME → 서버 시각 / 읽기: Timestamp → 밀리초 숫자
function enc(v) {
  if (v === SERVER_TIME) return serverTimestamp();
  if (v instanceof Date) return Timestamp.fromDate(v);
  if (Array.isArray(v)) return v.map(enc);
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { if (v[k] !== undefined) o[k] = enc(v[k]); }); return o; }
  return v;
}
function dec(v) {
  if (v instanceof Timestamp) return v.toMillis();
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[k] = dec(v[k]); }); return o; }
  return v;
}
const ref = p => doc(db, ...p.split('/'));
const col = p => collection(db, ...p.split('/'));
const q = (c, w) => (w && w.length ? query(col(c), ...w.map(x => where(x[0], x[1], x[2]))) : col(c));
const snapData = s => dec(s.data({ serverTimestamps: 'estimate' }));

// ---------- 로그인
// 정비보고서 창: 허브 로그인을 먼저 옮겨 받고 나서 알려 줌 (로그인 화면이 잠깐 보이지 않게)
const authReady = !auth0 ? Promise.resolve() : (async () => {
  try {
    await Promise.all([auth.authStateReady(), auth0.authStateReady()]);
    const u = auth0.currentUser;   // 허브 로그인을 그대로 따라감 (허브에서 로그아웃했으면 정비보고서 창도 로그아웃)
    if (u && (!auth.currentUser || auth.currentUser.uid !== u.uid)) await updateCurrentUser(auth, u);
    else if (!u && auth.currentUser) await fbSignOut(auth);
  } catch (e) { console.warn('허브 로그인 옮기기', e); }
})();
export function onUser(cb) {
  let off = null, stop = false;
  authReady.then(() => { if (!stop) off = onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, anon: u.isAnonymous, email: u.email || '' } : null)); });
  return () => { stop = true; if (off) off(); };
}
export function signInAnon() { return signInAnonymously(auth); }
export async function signInEmail(email, pw) {
  if (!auth0) return signInWithEmailAndPassword(auth, email, pw);
  const r = await signInWithEmailAndPassword(auth0, email, pw);   // 정비보고서 창에서 로그인해도 허브와 같은 로그인 (둘 다)
  await updateCurrentUser(auth, auth0.currentUser); return r;
}
export function signOut() { return auth0 ? Promise.all([fbSignOut(auth), fbSignOut(auth0)]) : fbSignOut(auth); }
// 로그인 표 (Apps Script '내 근무' 연결에서 본인 확인용). 만료됐으면 새로 받음
export async function idToken() { const u = auth.currentUser; if (!u) throw new Error('로그인 안 됨'); return u.getIdToken(); }

// 🔔 서버 푸시 토큰 (2026-12-18, push.js): reg = 이 앱 sw.js 등록 (FCM 전용 서비스 워커 없이 sw.js 가 직접 알림을 띄움). VAPID 는 Firebase 기본 키 (정비 지원 앱과 같음)
export async function pushToken(reg) {
  const m = await import('https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging.js');
  if (!(await m.isSupported())) return '';
  return m.getToken(m.getMessaging(app), { serviceWorkerRegistration: reg });
}
// ---------- 읽기 (실시간)
// cb(data|null, { pending: 휴대폰에만 있고 아직 서버에 안 간 것, fromCache: 서버와 연결 안 된 상태의 값 })
export function listenDoc(path, cb, onErr) {
  return onSnapshot(ref(path), { includeMetadataChanges: true },
    s => cb(s.exists() ? snapData(s) : null, { pending: s.metadata.hasPendingWrites, fromCache: s.metadata.fromCache }),
    e => onErr && onErr(e));
}
// where: [['maid','==','김가'], ...]  → cb([{ id, data, pending }], { fromCache, pending: 대기 수 })
export function listenQuery(c, w, cb, onErr) {
  return onSnapshot(q(c, w), { includeMetadataChanges: true }, s => {
    const docs = s.docs.map(d => ({ id: d.id, data: snapData(d), pending: d.metadata.hasPendingWrites }));
    cb(docs, { fromCache: s.metadata.fromCache, pending: docs.filter(d => d.pending).length });
  }, e => onErr && onErr(e));
}
// ---------- 읽기 (한 번) — 서버 먼저, 안 되면 휴대폰에 보관된 값
export async function get(path, serverOnly) {
  const s = serverOnly ? await getDocFromServer(ref(path)) : await getDoc(ref(path));
  return s.exists() ? snapData(s) : null;
}
export async function getQuery(c, w) {
  const s = await getDocs(q(c, w));
  return s.docs.map(d => ({ id: d.id, data: snapData(d) }));
}

// 개수만 세기 (2026-11-12, 관리자 허브 활동 진도율) — 문서를 받지 않아 읽기 1건(1000개당)으로 끝남
export async function count(c, w) { const s = await getCountFromServer(q(c, w)); return s.data().count; }

// ---------- 쓰기: 화면엔 바로 반영(휴대폰 보관), 돌려주는 약속(promise)은 서버가 받아야 끝남
export function set(path, data) { return setDoc(ref(path), enc(data)); }
// 일부 칸만 바꾸기 (2026-11-18 연차: 메이드는 규칙상 정해진 칸만 고칠 수 있음)
export function merge(path, data) { return setDoc(ref(path), enc(data), { merge: true }); }
export function add(c, data) { const r = doc(col(c)); return { id: r.id, done: setDoc(r, enc(data)) }; }
// 한 묶음으로 (2026-11-27 정비보고서: 방 저장 + 변경 기록이 같이 되거나 같이 안 되게). 오프라인이면 묶음째 보관했다가 보냄
//   ops: [{ op: 'set'|'merge'|'add', path, data }] — add 는 path 가 모음(예: jbr/2026-12-01/log). 돌려줌: 서버가 받으면 끝나는 약속
export function batch(ops) {
  const b = writeBatch(db);
  ops.forEach(o => { if (o.op === 'add') b.set(doc(col(o.path)), enc(o.data)); else b.set(ref(o.path), enc(o.data), o.op === 'merge' ? { merge: true } : {}); });
  return b.commit();
}
export function del(path) { return deleteDoc(ref(path)); }

// 정비 레포트 새 앱 (Firebase) — 화면·동작은 지금 앱(Apps Script Index.html + 효과음)과 같게, 저장만 Firestore
// 2026-10-31 Firebase 이전 4단계. 데이터 읽기·쓰기는 store.js 한 곳
import * as S from './store.js';
import { setupMyWork } from './mywork.js?v=2027.01.02-9';
import { makeLeaveApi } from './leave_my.js?v=2027.01.02-9';   // 12/25: ?v 붙임 (내 휴무가 새 칸을 부름)
import { setupMyOff } from './myoff.js?v=2027.01.02-9';   // 📅 내 휴무 · 전체 휴무 (2026-12-25) — 허브 스케줄에서 게시한 것
import * as NT from './night.js?v=2027.01.02-9';   // 🌙 1/2 메이드 화면 「밤바다 한 판」
import * as FN from './fin.js?v=2027.01.02-9';   // 🎆 오늘 정비 끝 「밤바다 불꽃」 + 키 반납 (1/2)
import { finSound } from './finsnd.js?v=2027.01.02-9';   // 🎆 불꽃 소리 「먼바다 불꽃」 (1/2)
import { mountWeather } from './weather.js?v=1';
import { setupVoc } from './voc.js?v=2027.01.02-9';   // 11/26: ?v 붙임 (안 붙이면 고친 voc.js 대신 옛 파일을 계속 씀)
import * as K from './keys.js';   // 🔑 플로어키 서명 (2026-11-19)
import { setupDreq } from './dreq.js?v=2027.01.02-9';   // 🔔 더티 요청 (2026-11-21)
import { setupLost } from './lost.js?v=2027.01.02-9';   // 🧳 습득물 접수 (2026-11-22)
import { setupSync } from './rsync.js?v=2027.01.02-9';   // 11/27: ?v 붙임 (앱 정비보고서 연결)   // 📄 정비보고서 연결 (2026-11-21): 오더테이커 PC 엑셀 → 바뀐 방만 앱에
import * as BD from './bday.js?v=2027.01.02-9';   // 🎂 생일 축하 화면 (2026-12-04)
import * as FL from './floors.js?v=2027.01.02-9';
import { setupClock } from './clockui.js?v=2027.01.02-9';   // 🕘 출퇴근 (2026-12-09) — 출근해야 객실 완료 · 퇴근 · 기록은 허브 「출퇴근 이력」   // 🛏 층별 담당 현황 보기 (2026-12-09) — 허브 floors/current 를 읽기만
import { setupHeal } from './heal.js?v=2027.01.02-9';   // 🩹 배정을 못 받은 휴대폰 스스로 고치기 (2026-12-30)
import { setupPush } from './push.js?v=2027.01.02-9';   // 🔔 서버 푸시 (2026-12-18) — 앱이 꺼져 있어도 퇴실 · 늦은 퇴실 · 우선정비 알림
import './autoreload.js?v=2027.01.02-9';   // 🔄 쉬는 순간 자동 새로고침 (2026-11-26) — window.AutoReload

NT.bars();   // 휴대폰 위아래 표시줄 자리
const APP_VER = '2027.01.02-9';
// 관리자 = 보안 규칙 isAdmin 과 같은 목록 (UID 는 공개돼도 되는 값)
const ADMINS = [
  { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', label: '소장', email: 'unieshaeundae+admin@gmail.com' },
  { uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', label: '부소장', email: 'unieshaeundae+sub@gmail.com' },
  // 하우스키퍼 공용 계정 (2026-11-18, 야간 방배정 · 오더테이커): 관리자 화면은 같고 '명단'(직원 명단 고치기) 탭만 없음. uid = 11/18 만든 공용 계정
  { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', hk: true }
];
const isAdmUser = (a, u) => !!u && !u.anon && ((a.uid && a.uid === u.uid) || (!a.uid && a.email === u.email));
const isHk = () => ADMINS.some(a => a.hk && isAdmUser(a, user));
const BOT_UID = 'wytSL9o4vvN4U2G3z6R64hafC9t2';
const ITEMS = [
  { key: '이불장', detail: '내부 먼지 · 침구류 겉면 머리카락' },
  { key: '화장실', detail: '바닥 머리카락 · 변기 이물질 · 배수구 머리카락' },
  { key: '냉장고', detail: '전 투숙객 흔적 · 먹다 남은 생수 · 냉기 정상 유무' },
  { key: '쓰레기통', detail: '전 투숙객 흔적' }
];
// 실제 객실 417실 (정비보고서 매핑표 기준) — 없는 호수 오타 막기
const ALL_ROOMS = new Set(('401 402 403 404 405 406 407 408 409 ' + range2(5, 22, 17) + ' ' +
  [23, 24, 25, 26].map(f => [1, 2, 3, 4, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17].map(l => f * 100 + l).join(' ')).join(' ') + ' ' +
  [27, 28].map(f => [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12].map(l => f * 100 + l).join(' ')).join(' ') +
  ' 2901 2907 2908 2909 2910 2911 3001 3002 3007 3008 3009 3010 3011 3101 3102 3107 3108 3109 3110 3111').split(' '));
function range2(a, b, n) { const o = []; for (let f = a; f <= b; f++) for (let l = 1; l <= n; l++) o.push(f * 100 + l); return o.join(' '); }
const ROYAL = { '3001': 1, '3002': 1, '3101': 1, '3102': 1 };
const TAGC = { '14시까지': '--t-due', '마감': '--t-due', '테마': '--t-theme', '재실': '--t-stay', '연박·재입': '--t-ext', '룸체': '--t-pink', 'VIP': '--t-vip', '단체': '--t-grp', '당직': '--t-duty', '학단 복구': '--t-set', '주의': '--t-care', '추가': '--t-room', '로얄': '--t-royal' };
const DARKTXT = { '테마': 1, '당직': 1 }, LIGHT = { '학단 복구': 1 };
const VENT_FROM = '12:00', VENT_TO = '13:30';

// ---------- 상태
// 허브 안에서 열기 (2026-11-18): 허브가 ?hub=today|assign|set 로 이 화면을 창(iframe) 안에 띄움 → 관리자 그 탭만, 머리·탭 줄·'관리자 모드 끄기' 숨김
// 주소에 ?hub= 가 없거나 창 안이 아니면 아무것도 안 함 (메이드 휴대폰 영향 없음)
const HUB = (() => { const m = /[?&]hub=(today|assign|set)\b/.exec(location.search); return m && window.parent !== window ? m[1] : ''; })();
if (HUB) document.documentElement.classList.add('inhub');
// 📄 정비보고서 연결 창 (2026-11-21): 허브에서 새 탭 ?link=1 로 엶 → 관리자 '보고서 연결' 탭부터
const LINK = /[?&]link\b/.test(location.search);
let user = null, isAdm = false, me = null, devState = 'wait';   // devState: wait / none / ok
let today = seoulDate(), dayDoc = undefined, dayCache = false, cacheSince = 0;
let meals = null;
let myPlan = null, plans = {}, chgDocs = [], recDocs = [], ackDocs = [], notices = [], devices = [], relay = null;
let roomInfo = {}, infoAsked = {}, infoDocs = {}, pastAcks = {}, dirtyDoc = null, acksReady = false, errDocs = [], cmp = null, upDoc = null;
let data = null, recs = {}, pend = {}, dlg = null, busy = false, viewMaid = null;
let subs = [], meSubs = [], newVer = '';
// 🔑 플로어키 (2026-11-19): meta/keys = 시작 날짜 · 끄기 스위치 · 안내 문구, keyDocs = 오늘 키 줄 (같은 날 모든 메이드 것 — 종이 대장처럼 서로 보임)
let floorsDoc = null;   // 🛏 층별 담당 현황 (허브에서 소장 · 부소장이 고친 표)
let keyCfg = null, keyDocs = [], keyChk = [], keyRet = [];   // keyRet = 메이드 '반납했어요' 표시 (v18, 선택)   // keyChk = 하우스키퍼 대조 줄 (전체 키 현황의 '사무실에 있음')
// 2인 1조 (부부 메이드): meta/teams.mate = {이름: 짝 이름}. 보고서·실적은 각자 이름 그대로, 휴대폰 화면만 한 조로 합침
let teams = {}, teamPairs = [], teamsLoaded = false, matePlan = null, mateRecDocs = [], mateChgDocs = [];
const TEAM_DEFAULT = [['최태자', '성락욱'], ['김태성', '조유경']];
function mateOf(n) { return (n && teams && teams[n]) || ''; }
function shortName(n) { n = String(n || ''); return n.length === 3 ? n.slice(1) : n; }
const W = room => (ROYAL[room] ? 2 : 1);

// ---------- 도구
const $ = s => document.querySelector(s);
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
function lsJson(k, d) { try { return JSON.parse(lsGet(k) || 'null') || d; } catch (e) { return d; } }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function seoulDate(t) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t ? new Date(t) : new Date()); }
function addDays(d, n) { const x = new Date(d + 'T12:00:00+09:00'); x.setTime(x.getTime() + n * 864e5); return seoulDate(x); }
function hm(ms) { if (!ms) return ''; const d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function nowHM() { return hm(Date.now()); }
function labelOf(d) { const x = new Date(d + 'T00:00:00+09:00'); return (x.getMonth() + 1) + '월 ' + x.getDate() + '일 (' + '일월화수목금토'[x.getDay()] + ')'; }
function maidOf(n) { return data ? data.maids.filter(m => m.name === n || (m.team && m.team.indexOf(n) >= 0))[0] || null : null; }
// 이 객실의 배정 주인 (조 화면에서 누가 받은 객실인지) — 기록은 이 이름으로 저장 → 실적 각자 그대로
let shownM = null;   // 지금 그려진 메이드 화면 (조면 합친 것)
// 🟣 늦은 퇴실 (11/27): 허브 정비보고서가 meta/late_{날}에 씀 { rooms: { 호실: { at, out, outAt, outHm } } } (규칙 그대로: meta 읽기 = 로그인한 누구나)
//   내 방이 늦은 퇴실이면 보라 테두리 + '13:00 퇴실 예정 · 손님 계세요', 프런트가 퇴실을 누르면 소리 · 진동 · 알림 + 보라 띠 '늦은 퇴실 손님이 퇴실하셨어요 — 정비 가능해요' (11/27 소장님: 바로 할 필요는 없어서 '가능'으로)
let lateDoc = null;
// 🟠 우선정비 (11/27 15:34): 허브 정비보고서 「우선정비로 지정」 → meta/prio_{날} { list: [{ id, name, rooms, until, rank, at, upd }] }
//   내 방이면 주황 테두리 + '15:00까지 우선정비 · 이름', 지정 · 시간 바뀜 때 소리 · 진동 · 알림 + 주황 띠
let prioDoc = null;
// 🟢 하비스 퇴실 알림 (12/17 소장님): 회사 PC 판독 프로그램이 하비스 인디게이터 녹색(퇴실)을 2분 넘게 본 방 → 허브 정비보고서가 meta/xwn_{날}에 씀
//   { date, rooms: { 호실: { hm, at, first } } } (규칙 그대로: meta 읽기 = 로그인한 누구나). 내 방이면 카드에 「HH:MM 퇴실」 + 소리 · 진동 · 알림 (한 방 한 번)
//   first = 감시 켤 때 이미 퇴실이던 방 → 카드 표시만 (소리 없음). 다시 재실로 바뀌면 허브가 그 방을 지움(null)
let xwnDoc = null;
function recWho(m, x) { return x.own || m.name; }
function ownerOf(room) { const m = (isAdm ? shownM : null) || (data && data.maids[0]); if (!m) return me; const x = m.rooms.filter(y => y.room === room)[0] || (m.removed || []).filter(y => y.room === room)[0]; return (x && x.own) || m.name || me; }
// 조 휴대폰에서 객실 추가는 오늘 배정이 있는 쪽으로 (배정 없는 이름은 기록이 규칙에 막힘)
function meLabel() { const mt = mateOf(me); if (!mt) return me; const p = teamPairs.filter(x => x.indexOf(me) >= 0)[0]; return (p || [me, mt]).join(' · '); }
function isMine(n) { return !!n && (n === me || n === mateOf(me)); }
function addTarget() { const m = data && data.maids[0]; return m && m.team ? (myPlan ? me : m.team.filter(n => n !== me)[0] || me) : me; }
function roomOf(m, r) { return m.rooms.filter(x => x.room === r)[0] || null; }
function RK(name, room) { return isAdm ? room + '|' + name : room; }
function recOf(name, room) { return recs[RK(name, room)]; }
function totalUnits(m) { return m.rooms.reduce((s, x) => s + W(x.room), 0); }
function doneCount(m) { return m.rooms.reduce((s, x) => s + (recOf(recWho(m, x), x.room) ? W(x.room) : 0), 0); }
function tagKey(t) { return String(t).split(':')[0]; }
function tagHtml(t, label) {
  const k = tagKey(t), nm = String(t).indexOf(':') > 0 ? String(t).slice(String(t).indexOf(':') + 1) : '';
  return '<span class="tag' + (LIGHT[k] ? ' light' : '') + (DARKTXT[k] ? ' dk' : '') + '" style="--c:var(' + (TAGC[k] || '--t-set') + ')">' + esc(label || (nm ? k + ' · ' + nm : k)) + '</span>';
}
// 🏷 주의 내용 칩 (12/9 소장님 「주의라는 칩을 언급한 내용으로」): 안내 줄의 「악취 담배」 「시설 샤워기·비데」 「회수 다리미」 「주의 에어컨 고장」 → 옅은 색 칩
//   내용 칩이 있거나 ❗ 중요 메모가 있으면 빈 「주의」 칩은 숨김 (관리자가 「주의」만 고른 방은 그대로)
const CARE_RX = /^(악취|시설|회수|주의)(?: |$)/, CAREC = { 악취: '--t-smell', 시설: '--t-fac', 회수: '--t-pick', 주의: '--t-care' };
function careItems(x) { return String(x.note || '').split(' · ').filter(t => CARE_RX.test(t)); }
function careHtml(t) { const k = t.split(' ')[0], b = t.slice(k.length).trim(); return '<span class="tag care" style="--c:var(' + CAREC[k] + ')">' + esc(b ? k + ' · ' + b : k) + '</span>'; }
// 🧺 VIP 린넨 별도 회수 (1/2 소장님): 메모 「린넨 회수」나 단추 「회수(VIP린넨)」 → 목록은 옅은 딱지, 객실을 누르면 옅은 청록 띠. 작은 메모 글에서는 그 말만 뺌 (같은 말 두 번 X)
const LINEN = /(?:VIP\s*)?린넨\s*회수(?!\s*(?:완료|끝|했|됨|함|안\s|없))/i, LINBTN = /회수\(([^)]*)\)/, isLin = t => /^VIP\s*린넨$/i.test(t.trim());
const LINTXT = '<svg class="lin-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h18l-2 10H5L3 10zM8 10l3-6M16 10l-3-6M9 14v3M15 14v3M12 14v3"/></svg>VIP 린넨 별도 회수';
const srvInfo = x => (infoDocs[x.room] || {}).by === '보고서';   // 보낸 뒤 정비보고서에서 바뀐 방은 새 안내 줄이 기준 (아침에 받은 메모는 옛 글)
function linenOf(x) { const b = LINBTN.exec(x.memo || ''); return careItems(x).some(t => /^회수 /.test(t) && t.slice(3).split('·').some(isLin)) || (!srvInfo(x) && (LINEN.test(x.memo || '') || (!!b && b[1].split(/[·,]/).some(isLin)))); }
function careRest(x) { return careItems(x).map(t => { if (!/^회수 /.test(t)) return t; const L = t.slice(3).split('·').filter(y => !isLin(y)); return L.length ? '회수 ' + L.join('·') : ''; }).filter(Boolean); }
function memoLin(x) { if (!linenOf(x)) return String(x.memo || '').trim(); return String(x.memo || '').replace(LINEN, ' ').replace(LINBTN, (a, b) => { const L = b.split(/[·,]/); return L.some(isLin) ? (L.some(y => !isLin(y)) ? '회수(' + L.filter(y => !isLin(y)).join('·') + ')' : ' ') : a; }).replace(/\s{2,}/g, ' ').replace(/^[\s,·*＊]+|[\s,·]+$/g, ''); }
function tagsHtml(x, noLin) { const cr = careItems(x), hide = cr.length || String(x.note || '').split(' · ').some(t => /^❗/.test(t));
  return (ROYAL[x.room] ? tagHtml('로얄', '로얄 · 2실') : '') + x.tags.filter(t => t !== '14시까지' && t !== '마감' && !(hide && tagKey(t) === '주의')).map(t => tagHtml(t, '')).join('') + careRest(x).map(careHtml).join('') + (!noLin && linenOf(x) ? '<span class="tag lin">' + LINTXT + '</span>' : ''); }
function sortRooms(m) { return m.rooms.slice().sort((a, b) => Number(a.room) - Number(b.room)); }
function errText(e) {
  const c = String(e && e.code || '');
  if (c === 'permission-denied') return '권한이 없어서 저장하지 못했어요.';
  if (c === 'unavailable' || c === 'auth/network-request-failed') return '인터넷 연결을 확인해 주세요.';
  if (c === 'auth/invalid-credential' || c === 'auth/wrong-password' || c === 'auth/invalid-login-credentials') return '비밀번호가 맞지 않아요.';
  if (c === 'auth/too-many-requests') return '여러 번 틀려서 잠시 막혔어요. 몇 분 뒤 다시 해 주세요.';
  return String(e && e.message || e || '오류').replace(/^Firebase:\s*/, '');
}
function withTimeout(p, ms, msg) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]); }

// =====================================================================
// 로그인 · 구독
// =====================================================================
S.onUser(u => {
  user = u;
  if (!u) { S.signInAnon().catch(e => { $('#main').innerHTML = '<div class="notice"><strong>처음 연결하지 못했어요.</strong><br>인터넷을 켜고 앱을 다시 열어 주세요.<br><small>' + esc(errText(e)) + '</small></div>'; }); return; }
  start();
});
function stopAll() { subs.concat(meSubs).forEach(f => { try { f(); } catch (e) {} }); subs = []; meSubs = []; try { CK.stop(); } catch (e) {} try { VOC.stop(); } catch (e) {} try { DR.stop(); } catch (e) {} try { RS.stop(); } catch (e) {} }
function start() {
  stopAll();
  isAdm = ADMINS.some(a => isAdmUser(a, user));
  if (HUB && !isAdm) try { window.parent.postMessage({ hub: 'noadmin' }, location.origin); } catch (e) {}
  today = seoulDate(); me = null; devState = isAdm ? 'ok' : 'wait';
  dayDoc = undefined; myPlan = null; plans = {}; infoDocs = {}; chgDocs = []; recDocs = []; ackDocs = []; devices = []; relay = null; pastAcks = {};
  data = null; viewMaid = null; dlg = null; drawDlg();
  const D = 'days/' + today;
  subs.push(S.listenDoc(D, (d, meta) => {
    dayDoc = d; dayCache = meta.fromCache; if (!meta.fromCache) cacheSince = 0; else if (!cacheSince) cacheSince = Date.now();
    update();
  }, e => console.warn('날짜 읽기 실패', e)));
  subs.push(S.listenQuery('notices', [], docs => { notices = docs.map(x => x.data); update(); }, e => console.warn('공지 읽기 실패', e)));
  subs.push(S.listenDoc('meta/dirty', d => { dirtyDoc = d; update(); }, () => {}));
  subs.push(S.listenDoc('meta/late_' + today, d => { lateDoc = d; update(); setTimeout(lateCheck, 0); }, () => {}));   // 🟣 늦은 퇴실
  subs.push(S.listenDoc('meta/xwn_' + today, d => { xwnDoc = d; update(); setTimeout(xwnCheck, 0); }, () => {}));   // 🟢 하비스 퇴실 알림 (12/17)
  subs.push(S.listenDoc('meta/prio_' + today, d => { prioDoc = d; update(); setTimeout(prioCheck, 0); }, () => {}));   // 화면이 꺼져 있으면 그리기 예약이 미뤄져서 알림은 바로 (11/27)   // 🟠 우선정비
  subs.push(S.listenDoc('meta/keys', d => { keyCfg = d; update(); }, () => {}));
  subs.push(CK.watch());   // 🕘 출퇴근 설정 (meta/clock)
  if (!isAdm) subs.push(S.listenDoc('floors/current', d => { floorsDoc = d; update(); if (dlg && dlg.kind === 'floors') drawDlg(); }, () => {}));   // 🛏 층별 담당 (규칙 v39: 등록 휴대폰 읽기)
  if (!isAdm) subs.push(S.listenDoc('meta/meals', d => { meals = d; update(); }, () => {}));   // 🍚 오늘 점심 (2026-11-21, 허브에서 올린 주간 식단)
  subs.push(S.listenDoc('meta/teams', d => {
    const old = mateOf(me);
    teams = (d && d.mate) || {}; teamPairs = ((d && d.pairs) || []).map(x => String(x).split(',')); teamsLoaded = true;
    if (!isAdm && me && mateOf(me) !== old) listenMine();   // 짝이 바뀌면 다시 구독
    update();
  }, () => { teamsLoaded = true; update(); }));   // 정비 지원 '더티 완료' 객실 (중계가 올림)
  if (isAdm) {
    subs.push(S.listenQuery(D + '/plans', [], docs => { plans = {}; docs.forEach(x => { plans[x.id] = x.data.rooms || []; }); update(); }));
    subs.push(S.listenQuery(D + '/changes', [], docs => { chgDocs = docs; update(); }));
    subs.push(S.listenQuery(D + '/recs', [], docs => { recDocs = docs; update(); }));
    subs.push(S.listenQuery(D + '/acks', [], docs => { ackDocs = docs; update(); }));
    subs.push(S.listenQuery(D + '/info', [], docs => { infoDocs = {}; docs.forEach(x => { infoDocs[x.id] = x.data; }); update(); }, e => console.warn('객실 표시 읽기 실패 (규칙 v21 전?)', e)));
    subs.push(S.listenQuery('devices', [], docs => { devices = docs.map(x => Object.assign({ uid: x.id }, x.data)); update(); }));
    subs.push(S.listenDoc('meta/relay', d => { relay = d; update(); }));
    subs.push(S.listenDoc('meta/compare', d => { cmp = d; update(); }, () => {}));
    subs.push(S.listenDoc('uploads/latest', d => { upDoc = d; update(); }, () => {}));   // 정비보고서 올림 상태 (⑦)
    subs.push(S.listenQuery('errors', [['day', '==', today]], docs => { errDocs = docs.map(x => x.data).sort((a, b) => (b.at || 0) - (a.at || 0)); update(); }, () => {}));
    loadPastAcksAdmin();
    if (!HUB) RS.start(today);   // 📄 정비보고서 연결 (폴더를 골라 둔 PC에서만 파일을 읽음)
  } else {
    subs.push(S.listenDoc('devices/' + user.uid, (d, meta) => {
      if (meta.pending) return;   // 서버가 등록을 받은 뒤에 본인 자료를 읽음 (먼저 읽으면 규칙에 막힘)
      const name = d && d.name || null;
      if (name !== me || devState === 'wait') { me = name; devState = name ? 'ok' : 'none'; MW.reset(); listenMine(); }
      update();
      if (me) resendFailed();
    }, e => { console.warn('등록 확인 실패', e); devState = 'none'; update(); }));
  }
  update();
}
// 메이드 본인 것만 (규칙상 반드시 이름 조건을 붙여야 읽힘)
function listenMine() {
  meSubs.forEach(f => { try { f(); } catch (e) {} }); meSubs = [];
  myPlan = null; chgDocs = []; recDocs = []; ackDocs = []; roomInfo = {}; infoAsked = {}; acksReady = false; keyDocs = []; keyChk = []; keyRet = [];
  matePlan = null; mateRecDocs = []; mateChgDocs = [];
  CK.stop();
  if (!me) return;
  CK.listen(keyMine());   // 🕘 오늘 출퇴근 (본인 + 짝)
  const D = 'days/' + today, nm = me;
  const lost = e => { console.warn('읽기 거절 (등록 해제?)', e); report('읽기', (e && e.code || '') + ' ' + (e && e.message || e)); };
  meSubs.push(S.listenDoc(D + '/plans/' + nm, d => { myPlan = d ? d.rooms || [] : null; update(); }, lost));
  meSubs.push(S.listenQuery(D + '/recs', [['maid', '==', nm]], docs => { recDocs = docs; update(); }, lost));
  meSubs.push(S.listenQuery(D + '/changes', [['parties', 'array-contains', nm]], docs => { chgDocs = docs; update(); }, lost));
  meSubs.push(S.listenQuery(D + '/acks', [['maid', '==', nm]], (docs, meta) => { ackDocs = docs; if (!meta.fromCache) acksReady = true; update(); }, lost));
  const mt = mateOf(nm);
  if (mt) {   // 2인 1조: 짝 배정·기록·변경도 같이 (규칙 v6)
    meSubs.push(S.listenDoc(D + '/plans/' + mt, d => { matePlan = d ? d.rooms || [] : null; update(); }, lost));
    meSubs.push(S.listenQuery(D + '/recs', [['maid', '==', mt]], docs => { mateRecDocs = docs; update(); }, lost));
    meSubs.push(S.listenQuery(D + '/changes', [['parties', 'array-contains', mt]], docs => { mateChgDocs = docs; update(); }, lost));
  }
  // 🔑 오늘 키 줄 (시작 날짜 전엔 줄이 없어 읽기 1건). 규칙 v17 전이면 거절 → 조용히 무시 (키 띠도 안 나옴)
  meSubs.push(S.listenQuery(D + '/keys', [], docs => { keyDocs = docs; update(); }, e => console.warn('키 기록 읽기 실패', e)));
  // 관리자가 고친 객실 표시 (재실·시간·안내). 규칙 v21 전이면 거절 → 조용히 무시
  meSubs.push(S.listenQuery(D + '/info', [], docs => { infoDocs = {}; docs.forEach(x => { infoDocs[x.id] = x.data; }); update(); }, () => {}));
  meSubs.push(S.listenQuery(D + '/keychk', [], docs => { keyChk = docs; if (dlg && dlg.kind === 'keylist') drawDlg(); }, () => {}));
  meSubs.push(S.listenQuery(D + '/keyret', [['maid', 'in', keyMine()]], docs => { keyRet = docs; update(); }, () => {}));
  scanPastAcks(nm);
  DR.listen(today, nm, mt);   // 🔔 더티 요청: 내 요청 문서 + 오늘 더티 배분 (문서 2개)
}

// =====================================================================
// 계산: Firestore 문서 → 지금 앱(state_)과 같은 모양
// =====================================================================
function sortChg(list) {
  return list.slice().sort((a, b) => (a.data.clientAt || a.data.at || 0) - (b.data.clientAt || b.data.at || 0) || (a.data.at || 0) - (b.data.at || 0) || (a.id < b.id ? -1 : 1));
}
function steps(c) {   // 교환 문서 하나 = 예전 '넘김' 두 줄
  const d = c.data, base = { at: d.clientAt || d.at, by: d.by, id: c.id, uid: d.uid };
  if (d.kind !== '교환') return [Object.assign({}, base, { kind: d.kind, maid: d.maid, room: d.room })];
  return [Object.assign({}, base, { kind: '넘김', maid: d.maid, room: d.room, to: d.to }), Object.assign({}, base, { kind: '넘김', maid: d.to, room: d.toRoom, to: d.maid })];
}
// 관리자가 고친 객실 표시 (days/{날}/info/{객실}: tags 표시(재실·단체 등), after~due 시간, note 안내) — 있으면 배정표 값 대신
function applyInfo(x) {
  const i = infoDocs[x.room]; if (!i) return x;
  const pick = infoTags(i), keep = x.tags.filter(t => PICK.indexOf(tagKey(t)) < 0 || pick.indexOf(tagKey(t)) >= 0);   // 단체:이름 처럼 붙은 이름은 그대로
  pick.forEach(k => { if (!keep.some(t => tagKey(t) === k)) keep.push(k); });
  x.tags = keep;
  x.after = i.after || ''; x.due = i.due || ''; x.note = i.note || '';
  return x;
}
const PICK = ['재실', '단체', '테마', '룸체', 'VIP', '연박·재입', '주의', '당직', '학단 복구'];   // 관리자가 고를 수 있는 표시
function infoTags(i) { return Array.isArray(i.tags) ? i.tags.filter(t => PICK.indexOf(t) >= 0) : (i.stay ? ['재실'] : []); }
const TIMES = (() => { const a = []; for (let h = 8; h <= 18; h++) { a.push(('0' + h).slice(-2) + ':00'); if (h < 18) a.push(('0' + h).slice(-2) + ':30'); } return a; })();
function infoForm(f) {
  const sel = (id, v, ph) => '<select id="' + id + '"><option value="">' + ph + '</option>' + TIMES.map(t => '<option value="' + t + '"' + (t === v ? ' selected' : '') + '>' + hmK(t) + '</option>').join('') + '</select>';
  const on = f.tags || [];
  return '<div class="iform"><div class="chips">' + PICK.map(t => '<button' + (DARKTXT[t] ? ' class="dk"' : '') + ' data-tag="' + esc(t) + '" aria-pressed="' + (on.indexOf(t) >= 0) + '" style="--c:var(' + (TAGC[t] || '--t-set') + ')">' + esc(t) + '</button>').join('') + '</div>' +
    '<p class="hint">필요한 표시를 눌러 주세요 (여러 개 가능, 안 누르면 표시 없음).</p>' +
    '<div class="tsel">' + sel('iafter', f.after, '시작 없음') + '<span>~</span>' + sel('idue', f.due, '끝 없음') + '</div>' +
    '<input id="inote" type="text" maxlength="60" placeholder="안내 (선택) · 예: 고객 외출 후 정비" value="' + esc(f.note || '') + '">' +
    '<p class="hint">시간·안내는 비워도 돼요. 시간을 고르면 메이드 화면에 "13시~14시 사이 정비"처럼 나와요.</p></div>';
}
function infoOfForm(f) { return { tags: PICK.filter(t => (f.tags || []).indexOf(t) >= 0), after: f.after || '', due: f.due || '', note: String(f.note || '').trim().slice(0, 60) }; }
function infoEmpty(i) { return !i.tags.length && !i.after && !i.due && !i.note; }
function infoBad(i) { return i.after && i.due && i.after >= i.due ? '시작 시각이 끝 시각보다 빨라야 해요.' : ''; }
function saveInfo(room, i) {
  // 비워도 지우지 않고 빈 값으로 저장 (배정표에 있던 재실·시간을 끈 것도 남도록)
  return S.set('days/' + today + '/info/' + room, Object.assign({}, i, { by: '관리자', at: S.SERVER_TIME }));
}
function cloneRoom(x) { return { room: String(x.room), tags: (x.tags || []).slice(), note: x.note || '', due: x.due || '', after: x.after || '', memo: x.memo || '' }; }
function floorsOf(m) {
  const fl = []; m.rooms.forEach(x => { const f = Math.floor(Number(x.room) / 100); if (fl.indexOf(f) < 0) fl.push(f); });
  return fl.sort((a, b) => a - b).map(f => f + '층').join(' / ');
}
// 관리자: 모든 메이드 (state_ 그대로)
function buildAll() {
  const order = (dayDoc && dayDoc.maids || []).slice();
  Object.keys(plans).forEach(n => { if (order.indexOf(n) < 0) order.push(n); });
  const maids = [], byName = {};
  order.forEach(n => { if (!plans[n]) return; byName[n] = { name: n, rooms: plans[n].map(cloneRoom), removed: [] }; maids.push(byName[n]); });
  const changes = [];
  sortChg(chgDocs).forEach(cd => steps(cd).forEach(c => {
    const m = byName[c.maid], room = c.room;
    if (!m || !room) return;
    changes.push(c);
    const i = m.rooms.findIndex(x => x.room === room), j = m.removed.findIndex(x => x.room === room);
    if (c.kind === '넘김') {
      const to = byName[c.to];
      if (!to || i < 0) return;
      const x = m.rooms.splice(i, 1)[0];
      if (to.rooms.some(y => y.room === room)) return;
      if (!x.orig) x.orig = m.name;
      if (x.orig === to.name) { delete x.orig; delete x.from; } else x.from = m.name;
      to.rooms.push(x); return;
    }
    if (c.kind === '제외' && i >= 0) c.assigned = !m.rooms[i].added;
    if (c.kind === '추가') {
      if (j >= 0) { const x = m.removed.splice(j, 1)[0]; delete x.removedBy; m.rooms.push(x); }
      else if (i < 0) m.rooms.push({ room: room, tags: ['추가'], note: '', due: '', after: '', memo: '', added: true, by: c.by });
    } else if (c.kind === '제외' && i >= 0) { const x = m.rooms.splice(i, 1)[0]; x.removedBy = c.by; m.removed.push(x); }
  }));
  maids.forEach(m => { m.rooms.forEach(applyInfo); m.removed.forEach(applyInfo); m.floors = floorsOf(m); });
  return { maids, changes };
}
// 메이드: 본인 배정 + 나와 관련된 변경만으로 내 목록 (다른 메이드 배정은 못 봄 → 교환으로 받은 객실 정보는 owners 문서에서)
function buildMine(me, myPlan, chgDocs) {
  const m = { name: me, rooms: (myPlan || []).map(x => Object.assign(cloneRoom(x), { orig: me })), removed: [] };
  const origOf = {}, swaps = [];
  sortChg(chgDocs).forEach(cd => steps(cd).forEach(c => {
    if (c.kind === '넘김') {
      if (c.maid !== me && c.to !== me) return;
      swaps.push(c);
      const i = m.rooms.findIndex(x => x.room === c.room);
      if (c.maid === me) { if (i >= 0) { const x = m.rooms.splice(i, 1)[0]; origOf[c.room] = x.orig || me; } return; }
      if (i >= 0) return;
      const x = Object.assign(infoOf(c.room), { orig: origOf[c.room] || c.maid });
      if (x.orig === me) delete x.from; else x.from = c.maid;
      m.rooms.push(x); return;
    }
    if (c.maid !== me) return;
    const i = m.rooms.findIndex(x => x.room === c.room), j = m.removed.findIndex(x => x.room === c.room);
    if (c.kind === '추가') {
      if (j >= 0) { const x = m.removed.splice(j, 1)[0]; delete x.removedBy; m.rooms.push(x); }
      else if (i < 0) m.rooms.push({ room: c.room, tags: ['추가'], note: '', due: '', after: '', memo: '', added: true, by: c.by });
    } else if (c.kind === '제외' && i >= 0) { const x = m.rooms.splice(i, 1)[0]; x.removedBy = c.by; m.removed.push(x); }
  }));
  m.rooms.forEach(applyInfo); m.removed.forEach(applyInfo);
  m.floors = floorsOf(m);
  // 메이드 화면: 본인이 추가했다가 뺀 객실은 숨김
  m.removed = m.removed.filter(x => !(x.added && x.removedBy === '본인'));
  return { m, swaps };
}
// 메이드 휴대폰: 본인 + (2인 1조면) 짝 배정을 한 화면으로. 객실마다 own = 배정 주인 (기록·실적은 그 이름)
function allChg() { const seen = {}; return chgDocs.concat(mateChgDocs).filter(c => (seen[c.id] ? false : (seen[c.id] = 1))); }
function buildTeam() {
  const mt = mateOf(me), cs = allChg(), parts = [];
  const has = n => cs.some(c => c.data.maid === n || c.data.to === n);
  if (myPlan || has(me)) parts.push(buildMine(me, myPlan, cs));
  if (mt && (matePlan || has(mt))) parts.push(buildMine(mt, matePlan, cs));
  if (!parts.length) return null;
  const tag = b => { b.m.rooms.forEach(x => { x.own = b.m.name; }); b.m.removed.forEach(x => { x.own = b.m.name; }); };
  parts.forEach(tag);
  if (parts.length === 1) { const b = parts[0]; if (mt) { b.m.team = [b.m.name]; b.m.mateOff = b.m.name === me ? mt : me; } return b; }   // 짝이 휴무 → 혼자 화면
  const seen = {}, rooms = [];
  parts.forEach(b => b.m.rooms.forEach(x => { if (!seen[x.room]) { seen[x.room] = 1; rooms.push(x); } }));
  const m = { name: me, team: parts.map(b => b.m.name), rooms, removed: parts[0].m.removed.concat(parts[1].m.removed),
    each: parts.map(b => ({ name: b.m.name, units: b.m.rooms.reduce((s, x) => s + W(x.room), 0) })) };
  m.floors = floorsOf(m);
  const sw = {}, swaps = [];
  parts.forEach(b => b.swaps.forEach(c => { if (!sw[c.id + c.room]) { sw[c.id + c.room] = 1; swaps.push(c); } }));
  return { m, swaps };
}
function infoOf(room) {
  const r = roomInfo[room];
  if (!r && !infoAsked[room]) {
    infoAsked[room] = 1;
    S.get('days/' + today + '/owners/' + room).then(o => { roomInfo[room] = (o && o.info) || { tags: [] }; update(); }).catch(() => { delete infoAsked[room]; });
  }
  return Object.assign({ room: room, tags: [], note: '', due: '', after: '', memo: '' }, r ? cloneRoom(Object.assign({ room: room }, r)) : {});
}
function activeNotices() { return notices.filter(n => (!n.from || n.from <= today) && (!n.to || n.to >= today)).sort((a, b) => (a.id < b.id ? -1 : 1)); }
function myNotices(name) { return (data && data.notices || []).filter(n => !(n.targets && n.targets.length) || n.targets.indexOf(name) >= 0); }
function ackAt(n, name) {
  const t = ackDocs.filter(a => a.data.notice === n.id && a.data.maid === name)[0];
  if (t) return t.data.at || 1;
  if (n.daily) return 0;
  if (isAdm) return pastAcks[n.id + '_' + name] || 0;
  const loc = lsJson('rm2_acks_' + name, {});
  return loc[n.id] || 0;
}
function acked(n, name) { return !!ackAt(n, name); }
// 지난 날 공지 확인 (매일 확인이 아닌 공지는 한 번만 확인하면 끝) — 하루 한 번 최근 14일 훑어서 휴대폰에 기억
function scanPastAcks(nm) {
  const k = 'rm2_ackscan_' + nm; if (lsGet(k) === today) return;
  const loc = lsJson('rm2_acks_' + nm, {}), jobs = [];
  for (let i = 1; i <= 13; i++) jobs.push(S.getQuery('days/' + addDays(today, -i) + '/acks', [['maid', '==', nm]]).then(ds => ds.forEach(d => { if (!loc[d.data.notice]) loc[d.data.notice] = d.data.at || 1; })).catch(() => {}));
  Promise.all(jobs).then(() => { if (me !== nm) return; lsSet('rm2_acks_' + nm, JSON.stringify(loc)); lsSet(k, today); update(); });
}
function loadPastAcksAdmin() {
  for (let i = 1; i <= 13; i++) S.getQuery('days/' + addDays(today, -i) + '/acks', []).then(ds => { ds.forEach(d => { const k = d.data.notice + '_' + d.data.maid; if (!pastAcks[k]) pastAcks[k] = d.data.at || 1; }); update(); }).catch(() => {});
}

let rT = 0;
function update() { if (rT) return; rT = requestAnimationFrame(() => { rT = 0; compute(); render(); closeAckedPopup(); maybePopup(); lateCheck(); prioCheck(); xwnCheck(); if (!isAdm && me && devState === 'ok') PS.sync(me); if (!dlg && !busy) HL.tick(today, missing()); }); }
// 늦게 들어온 확인 기록으로 이미 확인한 공지가 떠 있으면 닫음
function closeAckedPopup() { if (dlg && dlg.kind === 'notice' && dlg.must && me && !isAdm && acked(dlg.n, me)) { seenPopup[dlg.n.id] = 1; dlg = null; drawDlg(); } }
function compute() {
  pend = {}; recs = {};
  const allRecs = isAdm ? recDocs : recDocs.concat(mateRecDocs);
  allRecs.forEach(x => {
    const d = x.data; if (d.status === '취소' || !d.room || !d.maid) return;
    const k = RK(d.maid, d.room);
    if (!isAdm && d.maid !== me && d.maid !== mateOf(me)) return;
    recs[k] = { room: d.room, maid: d.maid, status: d.status, at: d.clientAt || d.at, issues: d.issues || [], memo: d.memo || '', proxy: !!d.proxy };
    if (x.pending) pend[k] = 1;
  });
  allRecs.forEach(x => { if (x.pending && x.data.status === '취소') pend[RK(x.data.maid, x.data.room)] = 1; });
  const base = { date: today, label: dayDoc ? dayDoc.label || labelOf(today) : labelOf(today), items: ITEMS, noPlan: !dayDoc, notices: activeNotices(),
    dirty: dirtyDoc && dirtyDoc.date === today ? dirtyDoc.rooms || [] : [] };
  if (isAdm) { const b = buildAll(); data = Object.assign(base, { maids: b.maids, changes: b.changes, devices: devices }); }
  else if (me) { const b = buildTeam(); data = Object.assign(base, { maids: b ? [b.m] : [], swaps: b ? b.swaps : [] }); }
  else data = Object.assign(base, { maids: (dayDoc && dayDoc.maids || []).map(n => ({ name: n, rooms: [] })) });
}
function pendingCount() { return Object.keys(pend).length + allChg().filter(c => c.pending).length + ackDocs.filter(a => a.pending).length; }
function offline() { return !navigator.onLine || (dayCache && cacheSince && Date.now() - cacheSince > 6000); }

// =====================================================================
// 화면
// =====================================================================
const vibe = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const PS = setupPush(S, { onErr: m => report('알림 연결', m), onChange: () => { if (!isAdm) update(); } });   // 🔔 서버 푸시: 알림 허용된 휴대폰은 저절로 등록 (push_rm/{uid})
// 🩹 배정이 비어 보이면 서버에 직접 다시 확인 (heal.js)
const HL = setupHeal(S, { report: (w, m) => report(w, m), cache: () => dayCache, done: () => update(), still: p => missing().indexOf(p) >= 0,
  serverDay: async () => { const r = await fetch(new URL('version.json', import.meta.url).href + '?d=' + Date.now(), { cache: 'no-store' }), d = Date.parse(r.headers.get('date') || ''); return d ? seoulDate(d) : ''; },
  reload: () => { const u = new URL(location.href); u.searchParams.set('r', 'h' + Date.now()); location.replace(u.href); } });
function missing() {   // 지금 비어 있는 배정 문서 (하루 문서 · 명단에 있는데 내 배정이 없을 때 내 배정)
  if (isAdm || !user || devState === 'wait' || S.kind === 'demo') return [];
  if (!dayDoc) return ['days/' + today];
  return me && myPlan === null && (dayDoc.maids || []).indexOf(me) >= 0 ? ['days/' + today + '/plans/' + me] : [];
}
const DR = setupDreq({ S, esc, toast: m => toast(m), update: () => update(), vibe: ms => vibe(ms), withTimeout: (p, ms, m) => withTimeout(p, ms, m), report: (w, m) => report(w, m),
  today: () => today, me: () => me, uid: () => user && user.uid, ver: APP_VER, isDirty: r => isDirty(r), shut: x => dutyShut(x), done: (m, x) => !!recOf(recWho(m, x), x.room) });
// 🕘 출퇴근 (2026-12-09): 화면 · 창 · 누르기는 clockui.js, 셈은 clock.js (허브 출퇴근 이력과 같이 씀)
const CK = setupClock({ S, esc, toast: m => toast(m), say: m => say(m), vibe: ms => vibe(ms), play: k => play(k), report: (w, m) => report(w, m), errText: e => errText(e),
  today: () => today, me: () => me, uid: () => user && user.uid, isAdm: () => isAdm, update: () => update(), addDays: (d, n) => addDays(d, n),
  dlg: () => dlg, setDlg: d => { dlg = d; }, drawDlg: () => drawDlg(), openRoom: room => openRoom(room), dayMaids: () => (dayDoc && dayDoc.maids) || [] });
let clkLast = null;
function clkInfo(m, allDone) {
  const names = m ? (m.team && m.team.length ? m.team.slice() : [m.name]) : keyMine(), rem = {};
  if (m) m.rooms.forEach(x => { const n = x.own || m.name; if (!recOf(n, x.room)) rem[n] = (rem[n] || 0) + W(x.room); });
  const nr = keyOn() ? keyNotRet() : [];
  return (clkLast = { names, rem, allDone: !!allDone, keys: n => nr.filter(d => d.maid === n).map(d => d.floor + '층 ' + (K.KEY_LABEL[d.key] || d.key)) });
}
// 메이드가 객실을 열 때 (출근 → 키 → 객실 창 순서)
function openRoom(room) {
  const f = K.floorOf(room), ow = ownerOf(room);
  if (keyOn() && !recOf(ow, room) && !keyAns(f)) dlg = { kind: 'keyneed', floor: f, room };
  else dlg = { kind: 'room', maid: ow, room };
  drawDlg();
}
const IC = {
  clock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  bed: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/></svg>',
  snd: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
  mute: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'
};
function toast(msg) { const o = document.querySelector('.toast'); if (o) o.remove(); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2700); }
function confetti() {
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#1E8E3E', '#D93025', '#E8710A', '#D6338A', '#F4C20D', '#3BA7E0', '#1B3A6B'];
  for (let i = 0; i < 36; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = cols[i % cols.length]; p.style.animationDelay = (Math.random() * .5) + 's'; p.style.animationDuration = (1.3 + Math.random() * .8) + 's'; box.appendChild(p); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 2800);
  setTimeout(() => play('fin'), 300);
}
function finCard(m, t) { FN.party({ n: t, name: esc(m.name), html: keyOn() && keyNotRet().length ? gateHtml() : '', done: update, sound: () => { const c = soundOn() && A(); try { return c ? finSound(c, FN.pops(t)) : null; } catch (e) { return null; } } }); }   // 1/2 소장님: 색종이 · 카드 대신 밤바다 불꽃
let note = '', noteUntil = 0;
function say(msg) { note = msg; noteUntil = Date.now() + 8000; drawSync(); }
function drawSync() {
  const el = $('#sync'); if (!el) return;
  if (Date.now() < noteUntil) { el.textContent = note; return; }
  const n = pendingCount();
  el.textContent = offline() ? '연결 끊김 · 누른 기록은 휴대폰에 보관 중' : n ? '저장 중… (' + n + '건)' : '실시간 연결됨 · ' + nowHM();
}
function bands() {
  let h = '';
  if (newVer) h += '<div class="band ver"><span>새 버전이 나왔어요.</span><button data-reload="1">새로 고침</button></div>';
  const fails = myFails();
  if (fails.length) h += '<div class="band fail"><b>⚠ 저장되지 않은 기록 ' + fails.length + '건</b>' + esc(fails.map(f => f.room + '호').join(', ')) + ' — ' +
    (me ? '다시 보내는 중이에요. 계속 남아 있으면 관리자에게 말씀해 주세요.' : '이 휴대폰 등록이 해제됐어요. 본인 이름을 다시 고르면 자동으로 다시 보내요.') +
    '<div class="acts" style="margin-top:8px"><button data-failx="1">이 안내 지우기</button></div></div>';
  if (offline()) h += '<div class="band off"><b>인터넷 연결이 끊겼어요</b>누른 기록은 휴대폰에 안전하게 보관돼요. 연결되면 자동으로 보내요.</div>';
  else { const n = pendingCount(); if (n && pendLong()) h += '<div class="band wait"><b>저장 대기 ' + n + '건</b>휴대폰에 안전하게 보관돼 있어요. 보내는 중이에요.</div>'; }
  return h;
}
let pendSince = 0;
function pendLong() { const n = pendingCount(); if (!n) { pendSince = 0; return false; } if (!pendSince) pendSince = Date.now(); return Date.now() - pendSince > 3000; }

// 12/30: 배정이 비어 보이는 이유가 휴대폰 쪽이면(날짜가 다름 · 서버와 연결 안 됨) 「준비 중」 대신 그 이유를
function connHtml() {
  if (HL.badDay()) return '<div class="notice"><strong>휴대폰 날짜가 오늘과 달라요.</strong><br>휴대폰은 ' + esc(labelOf(today)) + ', 실제는 ' + esc(labelOf(HL.badDay())) + '이에요.<br>휴대폰 <b>설정 → 날짜 및 시간 → 자동 설정</b>을 켜고 앱을 다시 열어 주세요.</div>';
  return dayCache ? '<div class="notice"><strong>오늘 배정을 아직 못 받아 왔어요.</strong><br>휴대폰이 서버와 연결되면 객실이 자동으로 나타나요.<br>1분이 지나도 그대로면 와이파이를 껐다 켜고 앱을 닫았다 다시 열어 주세요.</div>' : '';
}
function render() {
  drawSync();
  if (!user || (!isAdm && devState === 'wait') || dayDoc === undefined) { $('#main').innerHTML = '<div class="notice"><strong>오늘 배정을 불러오고 있어요.</strong></div>'; return; }
  if (!data) compute();   // 화면이 꺼져 있으면 휴대폰이 그리기 예약(requestAnimationFrame)을 미뤄서, 30초 시계가 계산보다 먼저 올 수 있음 (11/5 오류 기록)
  $('#date').textContent = data.label;
  const y = window.scrollY;
  document.body.classList.toggle('adm', !!isAdm); document.body.classList.toggle('nb-me', !isAdm && !!me); document.body.classList.remove('nb-hero');
  { const h = document.querySelector('.top h1'), t = isAdm ? '객실 통합 관리 시스템' : '룸메이드 정비 레포트';   // 관리자 화면만 시스템 이름 (메이드 화면은 그대로)
    if (h && h.textContent !== t) h.textContent = t;
    const dt = isAdm ? '객실 통합 관리 시스템' : '정비 레포트'; if (document.title !== dt) document.title = dt; }
  if (isAdm) {
    $('#bar').innerHTML = '<div class="mebar"><span class="mechip">관리자 · ' + esc((ADMINS.filter(a => isAdmUser(a, user))[0] || {}).label || '') + '</span>' + noticeBtn(null) + sndBtn() + '</div>';
    if (viewMaid && maidOf(viewMaid)) renderMaid(adminView(viewMaid), true); else { viewMaid = null; renderAdmin(); }
  } else if (!me) { $('#bar').innerHTML = ''; renderPicker(); }
  else if (data.noPlan) {
    $('#bar').innerHTML = meBar();
    $('#main').innerHTML = bands() + CK.band(clkInfo(null, false)) + instHtml() + (connHtml() || '<div class="notice"><strong>오늘 배정은 아직 준비 중이에요.</strong><br>' + esc(data.label) + ' 배정은 오전 8시 30분에 올라와요.<br>화면을 켜 두면 올라오는 대로 객실이 자동으로 나타나요.</div>') + footHtml(false);
  } else {
    const m = data.maids[0] || null;
    $('#bar').innerHTML = meBar();
    if (m) renderMaid(m, false);
    else $('#main').innerHTML = bands() + CK.band(clkInfo(null, false)) + (connHtml() || '<div class="notice"><strong>오늘 ' + esc(meLabel()) + ' 님 배정 객실이 없어요.</strong><br>휴무이거나 배정이 아직 올라오지 않았어요.</div>') + footHtml(false);
  }
  if (isAdm || !me || data.noPlan || !data.maids[0]) keyGate(false);
  try { MW.inject(); } catch (e) { console.warn('내 근무 버튼', e); }
  drawTabs(); NT.fit();
  window.scrollTo(0, y);
}
// 🌙 1/2 소장님 「밤바다 한 판」: 위에는 이름 · 공지 · 알림 · 소리만, 습득물 · 내 휴무 · 내 근무 · 점심은 아래 고정 메뉴(drawTabs)로
let wxTxt = '', wxOn = false;
function meBar() {
  if (!wxOn) { wxOn = true; try { mountWeather(document.createElement('div'), v => { wxTxt = v.t; const e = document.getElementById('n-wx'); if (e) e.textContent = ', ' + wxTxt; return ''; }); } catch (e) {} }
  return '<div class="mebar n-bar"><span class="n-me"><b>' + esc(meLabel()) + ' 님</b><small>' + esc(data.label) + '<i id="n-wx">' + (wxTxt ? ', ' + esc(wxTxt) : '') + '</i></small></span><span class="n-bt">' + noticeBtn(me) + notifBtn() + sndBtn() + '</span></div>';
}
// 아래 고정 메뉴: 메뉴로 들어간 화면에서도 그대로 보이고, 다른 칸을 누르면 바로 그 화면으로. 작은 창 · 신청서 쓰는 중 · 글자 치는 중에는 숨김
let tabsWas = '', typing = false;
const pageOf = () => (dlg && NT.PAGE[dlg.kind]) || '';
function drawTabs() {
  let el = document.getElementById('tabs');
  if (isAdm || !me || !data) { if (el) el.remove(); tabsWas = ''; document.body.classList.remove('n-tabs', 'n-page'); return; }
  if (!el) { el = document.createElement('nav'); el.id = 'tabs'; el.setAttribute('aria-label', '메뉴'); document.getElementById('sheet').after(el); tabsWas = ''; }
  const h = NT.tabsHtml(/class="dot"/.test(OFF.btn())); if (h !== tabsWas) { el.innerHTML = tabsWas = h; MW.inject(); }   // 바뀔 때만 다시 그림 (누르는 중에 단추가 사라지지 않게)
  const pg = pageOf(), cur = pg || 'home'; el.querySelectorAll('button').forEach(b => { if (b.dataset.tab === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.body.classList.toggle('n-page', !!pg); document.body.classList.toggle('n-tabs', !typing && !(pg === 'work' && MW.forming()));
}
new MutationObserver(drawTabs).observe(document.getElementById('sheet'), { childList: true });
const typ = e => e && e.matches && e.matches('textarea,input:not([type=checkbox]):not([type=date])') && !!e.closest('#sheet');
document.addEventListener('focusin', e => { if (typ(e.target)) { typing = true; drawTabs(); } });
document.addEventListener('focusout', () => setTimeout(() => { const t = typ(document.activeElement); if (t !== typing) { typing = t; drawTabs(); } }, 60));
// 지금 열린 메뉴 화면을 닫음 (습득물은 접수 전이면 물어봄 → 안 닫으면 false)
async function leavePage() {
  const k = dlg && dlg.kind;
  if (k === 'lost') return LF.leave();
  if (k === 'mywork') { dlg = null; drawDlg(); MW.closed(); } else if (k === 'myoff') { dlg = null; drawDlg(); OFF.closed(); } else if (k === 'lunch') { dlg = null; drawDlg(); }
  return true;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#tabs button'); if (!b) return;
  const to = b.dataset.tab, now = pageOf() || 'home';
  if (to === now) { e.stopImmediatePropagation(); if (to === 'home') window.scrollTo({ top: 0, behavior: 'smooth' }); else if (to === 'off') OFF.back(); return; }
  if (now === 'home') return;   // 여는 것은 각 화면이 받던 대로
  e.stopImmediatePropagation(); leavePage().then(ok => { if (ok && to !== 'home') { const t = document.querySelector('#tabs [data-tab="' + to + '"]'); if (t) t.click(); } });
}, true);
function noticeBtn(name) {
  const list = name ? myNotices(name) : (data.notices || []);
  if (!list.length) return '';
  const unread = name ? list.some(n => !acked(n, name)) : false;
  return '<button class="tbtn" data-nlist="1">공지 ' + list.length + (unread ? '<span class="dot"></span>' : '') + '</button>';
}
// 이름 고르기 목록: 2인 1조는 한 버튼 (오늘 배정 있는 쪽 이름으로 등록 → 짝 배정도 같이 보임)
function pickList() {
  const names = data.maids.map(m => m.name), out = [], used = {};
  names.forEach(n => {
    if (used[n]) return; used[n] = 1;
    const mt = mateOf(n);
    if (!mt) { out.push({ pick: n, label: n }); return; }
    used[mt] = 1;
    const pair = teamPairs.filter(p => p.indexOf(n) >= 0)[0] || [n, mt];
    out.push({ pick: n, label: pair.join('·'), team: true });
  });
  return out;
}
function renderPicker() {
  { const c = connHtml(); if (c && (HL.badDay() || data.noPlan)) { $('#main').innerHTML = bands() + instHtml() + c + '<button class="adminin" data-admin-in="1">관리자로 보기</button>'; return; } }
  if (data.noPlan || !data.maids.length) { $('#main').innerHTML = bands() + instHtml() + '<div class="notice"><strong>오늘 배정은 아직 준비 중이에요.</strong><br>' + esc(data.label) + ' 배정이 올라오면 이름을 고를 수 있어요.</div><button class="adminin" data-admin-in="1">관리자로 보기</button>'; return; }
  $('#main').innerHTML = bands() + instHtml() + '<section class="pick"><h2>본인 이름을 골라 주세요</h2><p><b style="color:var(--ink)">꼭 본인 이름</b>을 눌러 주세요. 한 번 고르면 다음부터는 바로 본인 화면으로 열려요.</p>' +
    '<div class="names">' + pickList().map(p => '<button data-pick="' + esc(p.pick) + '" data-label="' + esc(p.label) + '"' + (p.team ? ' class="teampick"' : '') + '>' + esc(p.label) + (p.team ? '<small>2인 1조</small>' : '') + '</button>').join('') + '</div>' +
    '<button class="adminin" data-admin-in="1">관리자로 보기</button></section>';
}
function minsOf(t) { const p = String(t).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
function hmK(t) { const p = String(t).split(':'); return Number(p[0]) + '시' + (p[1] === '00' ? '' : ' ' + Number(p[1]) + '분'); }
function addMin(t, n) { const p = t.split(':'), v = Number(p[0]) * 60 + Number(p[1]) + n; return ('0' + Math.floor(v / 60)).slice(-2) + ':' + ('0' + (v % 60)).slice(-2); }
function timeLine(x, done) {
  if (!x.due && !x.after) return '';
  const txt = x.due && x.after ? hmK(x.after) + '~' + hmK(x.due) + ' 사이 정비' : x.due ? hmK(x.due) + '까지 우선정비' : hmK(x.after) + ' 이후 정비';
  // 11/25 소장님: 관리자는 빨간 시간 글자를 바로 눌러 고침 (정비보고서 고쳐 다시 올리지 않게) — 글자 모양은 그대로
  return '<span class="tl' + (done ? ' off' : '') + '"' + (isAdm ? ' data-tinfo="1"' : '') + '>' + IC.clock + txt + '</span>';
}
function leftChip(x) {
  if (!x.due) return '';
  const now = minsOf(nowHM()), d = minsOf(x.due) - now;
  if (x.after && minsOf(x.after) > now) return '';
  if (d < 0) return '<span class="left late">시간<br>지남</span>';
  if (d > 180) return '';
  return '<span class="left">' + (d >= 60 ? Math.floor(d / 60) + '시간' + (d % 60 ? '<br>' + d % 60 + '분' : '') : d + '분') + '<br><small>남음</small></span>';
}
function memoRest(x) { return memoLin(x).replace(/(무재실\s*)?\d{1,2}\s*시(\s*\d{1,2}\s*분|\s*반)?(\s*[~\-]\s*\d{1,2}\s*시(\s*반)?)?\s*(까지)?\s*(우선\s*정비)?/g, '').replace(/\s{2,}/g, ' ').trim(); }
// 12/3 소장님: 단체 입실 시간(「입실 17시」)을 눈에 띄게 — 허브 격자 검정 테두리와 같은 검정 테두리 칩 · 맨 앞 (소리 · 알림은 없음)
function ntHtml(s) {
  const L = String(s || '').split(' · ').filter(Boolean), g = L.filter(t => /^입실 /.test(t) && !/^입실 시간 추후/.test(t));
  const im = L.filter(t => /^❗/.test(t));   // 12/5 소장님: 정비보고서 「*」 중요 메모 = 붉은 굵은 글씨 · 맨 앞 줄
  return g.map(t => '<b class="gin">' + esc(t.slice(3)) + ' 입실</b>').join('') + im.map(t => '<b class="imp">❗ ' + esc(t.slice(1)) + '</b>').join('') + esc(L.filter(t => g.indexOf(t) < 0 && im.indexOf(t) < 0 && !CARE_RX.test(t)).join(' · '));   // 12/9 주의 내용은 칩으로
}
// 🛏 직원 투숙 방 (12/31 소장님 401호): 당직 · 하우스유즈는 전산 없이 써서 하비스 퇴실을 못 믿음 → 오더테이커가 정비보고서에서 「퇴실했어요」를 누를 때까지 「들어가지 마세요」 하나만
//   meta/late_{날}.rooms.{호실} = { duty: '당직'|'하우스유즈', out } (정비보고서가 메모를 보고 씀). 그 소식이 없어도 표시 · 메모에 있으면 막음 (빠뜨리는 것보다 안전)
//   ⚠ 판정 글자는 hub jbr/index.html · jbr/draftfill.js · cloud/functions/exitsrv.js 와 같게
const DUTY_RX = /당직|하우스\s*유즈|house\s*use|(^|[^A-Za-z])H\s*[\/.\\]?\s*U(?![A-Za-z])/i;
function dutyOf(x) {
  const l = lateOf(x.room), t = x.tags.map(tagKey).join('\n') + '\n' + (x.memo || '') + '\n' + (x.note || '');
  const k = l && l.duty ? l.duty : DUTY_RX.test(t) ? (/당직/.test(t) ? '당직' : '하우스유즈') : ''; if (!k) return null;
  const out = !!(l && l.out && (l.duty || !l.auto)); return { k, out, hm: out ? l.outHm || '' : '', at: out ? l.outAt || 0 : 0 };
}
const dutyShut = x => { const d = dutyOf(x); return !!d && !d.out; };
function dutyWait(m) { return (m ? m.rooms : []).filter(x => !recOf(recWho(m, x), x.room) && dutyShut(x)); }
function dutyBand(m) {
  const L = dutyWait(m); if (!L.length) return '';
  return '<div class="dutyb"><span class="vi">⛔</span><span class="vt"><b>' + L.map(x => esc(x.room) + '호').join(', ') + ' 직원 투숙 중</b>들어가지 마세요. 퇴실이 확인되면 휴대폰이 울려요</span></div>';
}
function noteRest(x) { return String(x.note || '').split(' · ').filter(s => !/(까지 우선 정비|사이 정비|이후 정비|퇴실 유무 문의 요망)$/.test(s)).join(' · '); }
const justDone = {}, lastRem = {}, shown = {}, finArmed = {};
function isDirty(room) { return (data.dirty || []).indexOf(room) >= 0; }
function roomCard(m, x, isTeam) {
  const r = recOf(recWho(m, x), x.room), cls = r ? ' done' : (isDirty(x.room) ? ' dirty' : '');
  const du = r ? null : dutyOf(x);
  if (du && !du.out) return '<button class="room dutyno" data-room="' + esc(x.room) + '"><span class="no">' + esc(x.room) + (isTeam && x.own ? '<span class="own">' + esc(shortName(x.own)) + '</span>' : '') + '</span><span class="mid"><span class="dnl"><b>들어가지 마세요</b>직원 투숙 중 (' + esc(du.k) + ')</span></span></button>';
  const hot = !r && x.due && x.due <= addMin(nowHM(), 60) ? ' duehot' : '';
  const pri = !r && (x.due || x.after) ? ' pri' : '', nt = noteRest(x).split(' · ').filter(t => !CARE_RX.test(t)).join(' · '), mm = memoRest(x);
  const po = !r ? prioOf(x.room) : null, poCls = po ? ' prio2' : '';
  const xn = !r && !du ? xwnOf(x.room) : null, cy = !r && !du && !xn && carryOf(x.room), xnCls = xn || cy || du ? ' xwout' : '';   // 12/24 소장님: 녹색 = 퇴실 (전날 퇴실한 이월 방도 같은 녹색)
  const lt = !r && !du ? lateOf(x.room) : null, ltCls = lt ? (lt.out ? (Date.now() - (lt.outAt || 0) < 90 * 60000 ? ' lateout' : '') : ' late') : '';
  const key = RK(recWho(m, x), x.room), pop = r && justDone[key] === 1;
  if (pop) justDone[key] = 2;
  const seal = r ? '<span class="seal"><i>CHECK</i><b>정비완료</b>' + (isAdm ? '<span>' + hm(r.at) + '</span>' : '<span class="ck">✔</span>') + '</span>' : '';
  return '<button class="room' + cls + pri + hot + poCls + (ltCls ? ltCls : xnCls) + (pop ? ' pop' : '') + '" data-room="' + esc(x.room) + '"><span class="no">' + esc(x.room) + (isTeam && x.own ? '<span class="own">' + esc(shortName(x.own)) + '</span>' : '') + '</span><span class="mid">' +
    (po ? '<span class="pol">🟠 ' + esc(po.until) + '까지 우선정비' + (po.name && po.name !== '우선정비' ? ' · <i>' + esc(po.name) + '</i>' : '') + '</span>' : '') +
    (du ? '<span class="xnl"><b>' + (du.hm ? esc(du.hm) + ' ' : '') + '퇴실 확인</b> <i>정비 가능, 벨과 노크</i></span>' : '') +
    (ltCls === ' late' ? '<span class="ltl">🟣 ' + (lt.at ? esc(lt.at) + ' 퇴실 예정' : '늦은 퇴실') + ' · <i>손님 계세요</i></span>' : ltCls ? '<span class="ltl go">🔔 ' + esc(lt.outHm || '') + ' 퇴실 · 정비 가능</span>' : xn ? '<span class="xnl"><b>' + esc(xn.hm || '') + ' 퇴실</b> <i>입실 전 벨, 노크</i></span>' : cy ? '<span class="xnl"><b>전날 퇴실</b> <i>미정비 이월</i></span>' : '') +
    (!r && isDirty(x.room) ? '<span class="dt">' + IC.bed + '더티 완료</span>' : '') + timeLine(x, !!r) + (tagsHtml(x) ? '<span class="tags">' + tagsHtml(x) + '</span>' : '') +
    (nt ? '<span class="nt">' + ntHtml(nt) + '</span>' : '') + (mm ? '<span class="mm">메모 · ' + esc(mm) + '</span>' : '') +
    (x.from ? '<span class="sw">↔ ' + esc(x.from) + ' 님과 교환한 객실</span>' : '') +
    (r && r.memo ? '<span class="memo-mk">✎ 내 메모 있음</span>' : '') +
    (pend[key] && (offline() || pendLong()) ? '<span class="pend">⏳ 휴대폰에 보관됨 · 보내는 중</span>' : '') +
    '</span><span class="st">' + (r ? '' : leftChip(x)) + '</span>' + seal + '</button>';
}
// ---------- 🟠 우선정비 (11/27)
function prioOf(room) { if (!prioDoc || prioDoc.date !== today) return null; let o = null; (prioDoc.list || []).forEach(p => { if ((p.rooms || []).indexOf(room) >= 0 && (!o || (p.rank || 9) < (o.rank || 9))) o = p; }); return o; }
const prioKey = (room, p) => 'rm_po_' + today + '_' + room + '_' + (p.until || '');
function prioMine(m) { return (m ? m.rooms : []).filter(x => !recOf(recWho(m, x), x.room) && !dutyShut(x)).map(x => [x.room, prioOf(x.room)]).filter(y => y[1]); }
function prioBand(m) {
  const L = prioMine(m); if (!L.length) return '';
  const go = L.filter(y => lsGet(prioKey(y[0], y[1]) + '_ok') !== '1'), by = {};
  L.forEach(y => { const k = y[1].until; (by[k] = by[k] || []).push(y[0]); });
  const list = Object.keys(by).sort().map(k => '<b class="pt">' + esc(k) + '까지</b> ' + by[k].map(esc).join(', ')).join('<br>');
  if (!go.length) return '';   // 확인한 뒤에는 위 시간 줄에 늘 보임 (1/2)
  return '<div class="priob' + (go.length ? ' go' : '') + '"><span class="vi">🟠</span><span class="vt"><b>우선정비 ' + L.length + '실, 먼저 해 주세요</b>' + list +
    (go.some(y => lsGet('rm_po_chg_' + today + '_' + y[0]) === y[1].until) ? '<br><small>⏰ 시간이 바뀐 방이 있어요</small>' : '') + (('Notification' in window) && Notification.permission === 'default' ? '<br><button class="ln" data-latenotif="1">🔔 화면이 꺼져 있어도 알림 받기</button>' : '') + '</span>' + (go.length ? '<button data-priook="1">확인</button>' : '') + '</div>';
}
// 지정되거나 시간이 바뀐 순간: 소리 · 진동 · (허락했으면) 휴대폰 알림. 같은 방 · 같은 시각은 한 번만
function prioCheck() {
  if (isAdm || !shownM || !prioDoc) return;
  const fresh = prioMine(shownM).filter(y => lsGet(prioKey(y[0], y[1])) !== '1' && Date.now() - Math.max(y[1].at || 0, y[1].upd || 0) < 6 * 3600e3);
  if (!fresh.length) return;
  const chg = fresh.filter(y => lsGet('rm_po_seen_' + today + '_' + y[0]));
  chg.forEach(y => lsSet('rm_po_chg_' + today + '_' + y[0], y[1].until));   // 12/9: 「시간이 바뀐 방」은 정말 바뀐 방만 (전엔 첫 지정 알림 뒤에도 떴음)
  fresh.forEach(y => { lsSet(prioKey(y[0], y[1]), '1'); lsSet('rm_po_seen_' + today + '_' + y[0], y[1].until); });
  const rooms = fresh.map(y => y[0]).join(' · '), u = fresh[0][1].until;
  const msg = chg.length ? rooms + '호 우선정비 시간이 ' + u + '까지로 바뀌었어요' : rooms + '호 우선정비 — ' + u + '까지 먼저 해 주세요';
  if (soundOn()) try { [0, 0.4].forEach(t => { tone(660, t, 0.2, 'triangle', 0.2); tone(990, t + 0.15, 0.25, 'triangle', 0.16); }); } catch (e) {}
  vibe([300, 120, 300]);
  say('🟠 ' + msg);
  try { if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker && !PS.on(me)) navigator.serviceWorker.ready.then(r => r.showNotification('🟠 ' + (chg.length ? '우선정비 시간 변경' : '우선정비'), { body: msg, tag: 'prio-' + rooms, renotify: true, vibrate: [300, 120, 300], icon: new URL('../icon-192.png', import.meta.url).href })).catch(() => {}); } catch (e) {}
  render();
}
// ---------- 🟣 늦은 퇴실 (11/27)
function lateOf(room) { const r = lateDoc && lateDoc.date === today && lateDoc.rooms; return r && r[room] ? r[room] : null; }
const lateKey = (room, l) => 'rm_lo_' + today + '_' + room + '_' + (l.outAt || 0);
function lateMine(m) { return (m ? m.rooms : []).filter(x => !recOf(recWho(m, x), x.room)).map(x => [x.room, lateOf(x.room)]).filter(y => y[1]); }
function lateBand(m) {
  const L = lateMine(m), go = L.filter(y => y[1].out && lsGet(lateKey(y[0], y[1]) + '_ok') !== '1' && Date.now() - (y[1].outAt || 0) < 90 * 60000);
  let h = ''; const gd = go.filter(y => y[1].duty), gl = go.filter(y => !y[1].duty);
  if (gd.length) h += '<div class="xwnb"><span class="vi">🔔</span><span class="vt"><b>' + gd.map(y => esc(y[0]) + '호').join(', ') + ' 정비 가능</b>직원 퇴실을 확인했어요. 입실 전 벨, 노크 해 주세요</span><button data-lateok="1">확인</button></div>';
  if (gl.length) h += '<div class="lateb go"><span class="vi">🔔</span><span class="vt"><b>' + gl.map(y => esc(y[0])).join(', ') + '호 늦은 퇴실 손님이 퇴실하셨어요</b>정비 가능해요</span><button data-lateok="1">확인</button></div>';
  return h;
}
// ---------- 🟢 하비스 퇴실 알림 (12/17)
function xwnOf(room) { const r = xwnDoc && xwnDoc.date === today && xwnDoc.rooms; return r && r[room] && r[room].hm ? r[room] : null; }
// ⏩ 12/24 소장님: 전날 퇴실한 채 미정비로 이월된 방 (정비보고서 「3 이월」, 허브가 carry 로 씀) → 카드 표시만, 소리 · 알림 없음. 오늘 퇴실 감지(hm)가 있으면 그쪽
function carryOf(room) { const r = xwnDoc && xwnDoc.date === today && xwnDoc.rooms, e = r && r[room]; return !!(e && e.carry && !e.hm); }
const xwnKey = (room, e) => 'rm_xw_' + today + '_' + room + '_' + (e.at || 0);
function xwnMine(m) { return (m ? m.rooms : []).filter(x => !recOf(recWho(m, x), x.room) && !lateOf(x.room) && !dutyOf(x)).map(x => [x.room, xwnOf(x.room)]).filter(y => y[1]); }
function xwnBand(m) {
  const go = xwnMine(m).filter(y => !y[1].first && lsGet(xwnKey(y[0], y[1]) + '_ok') !== '1' && Date.now() - (y[1].at || 0) < 90 * 60000);
  if (!go.length) return '';
  return '<div class="xwnb"><span class="vi">🟢</span><span class="vt"><b>' + go.map(y => esc(y[0])).join(', ') + '호 퇴실</b>입실 전 벨, 노크 해 주세요' +
    (('Notification' in window) && Notification.permission === 'default' ? '<br><button class="ln" data-latenotif="1">🔔 화면이 꺼져 있어도 알림 받기</button>' : '') + '</span><button data-xwnok="1">확인</button></div>';
}
function xwnCheck() {
  if (isAdm || !shownM || !xwnDoc) return;
  const fresh = xwnMine(shownM).filter(y => !y[1].first && Date.now() - (y[1].at || 0) < 30 * 60000 && lsGet(xwnKey(y[0], y[1])) !== '1');
  if (!fresh.length) return;
  fresh.forEach(y => lsSet(xwnKey(y[0], y[1]), '1'));
  const rooms = fresh.map(y => y[0]).join(' · '), msg = rooms + '호 퇴실 — 입실 전 벨, 노크 해 주세요';
  if (soundOn()) try { [0, 0.5].forEach(t => { tone(784, t, 0.22, 'sine', 0.22); tone(1175, t + 0.18, 0.3, 'sine', 0.18); }); } catch (e) {}
  vibe([400, 150, 400]);
  say('🟢 ' + msg);
  try { if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker && !PS.on(me)) navigator.serviceWorker.ready.then(r => r.showNotification('🟢 ' + rooms + '호 퇴실', { body: '입실 전 벨, 노크 해 주세요', tag: 'xwn-' + rooms, renotify: true, vibrate: [400, 150, 400], icon: new URL('../icon-192.png', import.meta.url).href })).catch(() => {}); } catch (e) {}
  render();
}
// 퇴실 순간: 소리 · 진동 · (허락했으면) 휴대폰 알림. 한 방 한 번만 (이 휴대폰에 표시)
function lateCheck() {
  if (isAdm || !shownM || !lateDoc) return;
  const fresh = lateMine(shownM).filter(y => y[1].out && Date.now() - (y[1].outAt || 0) < 30 * 60000 && lsGet(lateKey(y[0], y[1])) !== '1');
  if (!fresh.length) return;
  fresh.forEach(y => lsSet(lateKey(y[0], y[1]), '1'));
  const rooms = fresh.map(y => y[0]).join(' · '), du = fresh.every(y => y[1].duty), msg = du ? rooms + '호 정비 가능해요. 직원 퇴실을 확인했어요' : rooms + '호 늦은 퇴실 손님이 퇴실하셨어요 — 정비 가능해요';
  if (soundOn()) try { [0, 0.5, 1.0].forEach(t => { tone(880, t, 0.22, 'sine', 0.22); tone(1320, t + 0.18, 0.28, 'sine', 0.18); }); } catch (e) {}
  vibe([400, 150, 400, 150, 700]);
  say('🔔 ' + msg);
  try { if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker && !PS.on(me)) navigator.serviceWorker.ready.then(r => r.showNotification('🔔 ' + rooms + (du ? '호 정비 가능' : '호 퇴실'), { body: du ? '직원 퇴실을 확인했어요. 입실 전 벨, 노크 해 주세요' : '늦은 퇴실 손님이 퇴실하셨어요 — 정비 가능해요', tag: 'late-' + rooms, renotify: true, vibrate: [400, 150, 400, 150, 700], icon: new URL('../icon-192.png', import.meta.url).href })).catch(() => {}); } catch (e) {}
  render();
}
function ventKey() { return 'rm_vent_' + today; }
const ventHidden = {};
function ventHtml() { const t = nowHM(); if (t < VENT_FROM || t >= VENT_TO || lsGet(ventKey()) === '1' || ventHidden[ventKey()]) return ''; return '<div class="vent"><span class="vi">🪟</span><span class="vt"><b>12시 환기 알림제</b>점심 식사 맛있게 드시고, 드신 후 환기 부탁드립니다.</span><button data-vent="1">확인</button></div>'; }
// 🍚 오늘 점심 (2026-11-21): 허브에서 올린 주간 식단표(meta/meals)의 오늘 중식 — 하루 종일 (11/21 사용자: 14시 제한 없앰), 누르면 원산지까지
function mealSplit(x) { const m = String(x || '').match(/^(.*?)\s*\((.*)\)\s*$/); return m && m[1] ? { n: m[1].trim(), o: m[2].trim() } : { n: String(x || '').trim(), o: '' }; }
function lunchOf(d) { const x = meals && meals.days && meals.days[d || today]; return x && Array.isArray(x.l) && x.l.length ? x.l : null; }
// 11/21 사용자: 오늘 · 내일 점심을 같이 (오늘 = 금색 테두리)
function nextDay(d) { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); }
const LDOW = ['일', '월', '화', '수', '목', '금', '토'];
function lunchLab(d) { const t = new Date(d + 'T12:00:00Z'); return (t.getUTCMonth() + 1) + '/' + t.getUTCDate() + ' (' + LDOW[t.getUTCDay()] + ')'; }
function lunchBox(d, on) {
  const L = lunchOf(d);
  return '<div class="lbox' + (on ? ' on' : '') + '"><h4>' + (on ? '오늘 점심' : '내일 점심') + '<small>' + lunchLab(d) + '</small>' + (on ? '<i>오늘</i>' : '') + '</h4>' +
    (L ? '<ul class="lunchl">' + L.map(x => { const y = mealSplit(x); return '<li><b>' + esc(y.n) + '</b>' + (y.o ? '<small>' + esc(y.o) + '</small>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="lnone">아직 식단이 안 올라왔어요</p>') + '</div>';
}
function lunchPage() {
  return '<div class="mw n-lunch"><div class="mw-top"><b>점심 메뉴</b><button data-x="1">← 오늘 정비</button></div><div class="mw-body">' + lunchBox(today, true) + lunchBox(nextDay(today), false) +
    (meals && (meals.notes || []).length ? '<p class="mw-note">' + meals.notes.map(esc).join('<br>') + '</p>' : '') + '</div></div>';
}
let offOpen = null;   // 제외된 객실 펼침 (null = 기본: 메이드 접힘 · 관리자 펼침)
// 📱 메이드 화면으로 보기 (2026-12-30 소장님): 그 메이드 휴대폰 화면 그대로 · 보기 전용 (maidview.js + ../view/). 파일은 누를 때만 받음
let MV = null;
function mvBtn(n) { return '<button class="ghost mvgo" data-mview="' + esc(n) + '">📱 메이드 화면으로 보기</button>'; }
function openMaidView(name) {
  const list = pickList(), has = {}; list.forEach(p => { has[p.pick] = 1; if (mateOf(p.pick)) has[mateOf(p.pick)] = 1; });
  const rest = []; devices.map(d => d.name).filter(Boolean).sort().forEach(n => { if (!has[n]) { has[n] = 1; if (mateOf(n)) has[mateOf(n)] = 1; rest.push(n); } });   // 2인 1조는 한 줄
  import(new URL('maidview.js?v=' + APP_VER, import.meta.url).href).then(m => { MV = m; if (!m.open({ list, rest, name, ver: APP_VER, esc })) toast('아직 볼 수 있는 메이드가 없어요'); })
    .catch(e => { console.warn('메이드 화면 보기', e); toast('화면을 못 불러왔어요. 인터넷을 확인해 주세요'); });
}
function renderMaid(m, asAdmin) {
  const d = doneCount(m), t = totalUnits(m), rem = t - d;
  shownM = m;
  const myPend = m.rooms.some(x => pend[RK(recWho(m, x), x.room)]);
  const allDone = rem === 0 && t > 0 && !myPend;   // '끝'은 서버가 받은 뒤에
  const prev = lastRem[m.name], bump = prev !== undefined && rem < prev;
  lastRem[m.name] = rem;
  if (!asAdmin) cheer(m, d, t, rem, bump, myPend, prev);
  const dueLeft = m.rooms.filter(x => x.due && !dutyShut(x) && !recOf(recWho(m, x), x.room)).sort((a, b) => (a.due < b.due ? -1 : 1));
  const dirtyLeft = m.rooms.filter(x => isDirty(x.room) && !recOf(recWho(m, x), x.room));
  if (!asAdmin) { nightMain(m, { d, t, rem, bump, myPend, allDone, dueLeft, dirtyLeft }); return; }
  let html = dutyBand(m);   // 여기부터는 관리자가 보는 화면 (예전 카드 그대로)
  html += '<div class="amode"><button class="ghost back" data-back="1">← 전체 현황</button><span>' + (m.team && m.team.length > 1 ? esc(m.team.join('·')) + ' 조 화면 (조 휴대폰과 같음 · 객실을 누르면 배정받은 분 이름으로 대신 처리)' : esc(m.name) + ' 님 화면' + (m.mateOff ? ' · 2인 1조 (짝 ' + esc(m.mateOff) + ' 님 오늘 배정 없음)' : '') + ' (객실을 누르면 대신 처리)') + '</span>' + mvBtn(m.name) + '</div>';
  const tile = (cls, n, lbl, jump) => (jump ? '<button class="stat ' + cls + '" data-jump="' + esc(jump) + '">' : '<div class="stat ' + cls + '">') + '<b>' + n + '</b><span>' + lbl + '</span>' + (jump ? '</button>' : '</div>');
  const isTeam = !!(m.team && m.team.length > 1), teamName = isTeam ? m.team.join(' · ') : m.name;
  html += '<section class="sum' + (allDone ? ' alldone' : '') + '"><div class="who">' + (m.team ? '<span class="teamb">2인 1조' + (m.mateOff ? ' · ' + esc(shortName(m.mateOff)) + ' 휴무' : '') + '</span>' : '') + esc(m.floors) + ' · 오늘 객실 ' + t + '실' +
    (isTeam ? ' <small class="each">(' + m.each.map(e => esc(shortName(e.name)) + ' ' + e.units).join(' · ') + ')</small>' : '') + '</div>' +
    '<div class="greet">' + esc(teamName) + ' 님, ' + (allDone ? '<em>오늘 정비 끝!</em>' : '남은 객실 <em class="n' + (bump ? ' bump' : '') + '">' + rem + '</em>실') + '</div>' +
    '<div class="stats"><div class="stat done"><b class="of" aria-label="완료 ' + d + ' / ' + t + '">' + d + '<small> / ' + t + '</small></b><span>완료</span></div>' +
    tile('due' + (dueLeft.length ? '' : ' zero'), dueLeft.length, '시간 정해짐', dueLeft.length ? dueLeft[0].room : '') +
    tile('dirty' + (dirtyLeft.length ? '' : ' zero'), dirtyLeft.length, '더티 끝남', dirtyLeft.length ? dirtyLeft[0].room : '') + '</div>' +
    '<div class="meter"><i style="width:' + (t ? d / t * 100 : 0) + '%"></i></div>' +
    (rem === 0 && t > 0 && myPend ? '<div class="saving">마지막 기록을 저장하는 중이에요…</div>' : '') +
    (dueLeft.length ? '<div class="alert">' + IC.clock + '<span>시간 정해진 객실 ' + dueLeft.length + '실 남음 · ' + dueLeft.map(x => '<button class="jump" data-jump="' + esc(x.room) + '">' + esc(x.room) + ' (' + hmK(x.due) + ')</button>').join(' ') + '</span></div>' : '') +
    (dirtyLeft.length ? '<div class="dirtyline">' + IC.bed + '<span>더티 끝난 방 ' + dirtyLeft.length + '실 · ' + dirtyLeft.map(x => '<button class="jump" data-jump="' + esc(x.room) + '">' + esc(x.room) + '</button>').join(' ') + '</span></div>' : '') +
    '</section>';
  html += '<p class="sec">오늘 객실 · 번호 순' + (isTeam ? ' · 객실 옆 이름 = 배정받은 분 (누가 눌러도 돼요)' : '') + '</p>' + sortRooms(m).map(x => roomCard(m, x, isTeam)).join('');
  html += '<button class="addbtn" data-addroom="1">+ 객실 추가</button>';
  html += offHtml(m, asAdmin);
  html += '<p class="sec" style="font-weight:500">객실을 누르면 자가인스펙션 4개 항목을 확인하고 완료할 수 있어요.</p>';
  $('#main').innerHTML = html;
}
// 제외된 객실: 정비할 객실과 헷갈리지 않게 기본은 접힌 작은 한 줄 (11/29 소장님) — 누르면 펼쳐서 '다시 넣기'
function offHtml(m, asAdmin) {
  if (!(m.removed || []).length) return '';
  const open = offOpen === null ? !!asAdmin : offOpen;
  return '<div class="offbox' + (open ? ' open' : '') + '"><button class="offtog" data-offtog="1" aria-expanded="' + open + '">' +
    '<span>정비 안 하는 객실 ' + m.removed.length + '실</span><small>' + (open ? '접기 ▴' : '보기 ▾') + '</small></button>' +
    (open ? m.removed.map(x => {
      const self = x.removedBy === '본인';
      return '<div class="offrow"><s class="no">' + esc(x.room) + '</s><span class="nt">' + (self ? '직접 뺀 객실' : '관리자가 뺀 객실') + '</span>' +
        (self || asAdmin ? '<button class="restore" data-restore="' + esc(x.room) + '">다시 넣기</button>' : '') + '</div>';
    }).join('') : '') + '</div>';
}
// ---------- 🌙 메이드 화면 (1/2 소장님 「밤바다 한 판」): 남색 한 판(응원 한마디 · 남은 객실 · 시간 줄 · 더티 요청) → 출근, 키 → 알림 → 객실 줄 → 아래 메뉴
function footHtml(add) {
  const fl = FL.card(floorsDoc, me, esc) ? '<button data-floors="1">층별 담당 현황</button>' : '';
  return (add || fl ? '<div class="n-ft">' + (add ? '<button data-addroom="1">객실 추가</button>' : '') + fl + '</div>' : '') + '<button class="foot" data-admin-in="1">관리자 메뉴</button>';
}
// 시간 줄에 놓을 방: 우선정비 · 시간 정해진 방 · 늦은 퇴실(손님 계심) · 더티 끝난 방. 한 방은 한 줄에만 (더티는 따로)
function axisRows(m, o) {
  const by = L => { const g = {}; L.forEach(y => { (g[y[1]] = g[y[1]] || []).push(y[0]); }); return Object.keys(g).sort((a, b) => (a || '99') < (b || '99') ? -1 : 1).map(t => ({ t, rooms: g[t] })); };
  const hm5 = t => (/^\d{1,2}:\d{2}$/.test(t || '') ? ('0' + t).slice(-5) : ''), po = prioMine(m), has = {}; po.forEach(y => { has[y[0]] = 1; });
  return [{ k: 'pr', name: '우선정비', items: by(po.map(y => [y[0], hm5(y[1].until)])) },
    { k: 'gr', name: '시간 정해짐', items: by(o.dueLeft.filter(x => !has[x.room]).map(x => [x.room, hm5(x.due)])) },
    { k: 'la', name: '늦은 퇴실', items: by(lateMine(m).filter(y => !y[1].out && !y[1].duty).map(y => [y[0], hm5(y[1].at)])) },
    { k: 'dt', name: '더티 완료', items: o.dirtyLeft.length ? [{ t: '', rooms: o.dirtyLeft.map(x => x.room) }] : [] }];
}
function nightMain(m, o) {
  const isTeam = !!(m.team && m.team.length > 1), ck = CK.band(clkInfo(m, o.allDone)), cut = ck.indexOf('<section class="clkband'), past = cut < 0 ? ck : ck.slice(0, cut), clk = cut < 0 ? '' : ck.slice(cut);
  const need = /clkband need/.test(clk), clkUp = need || /clkout big/.test(clk), dr = DR.band(m), key = keyBand(m, o.allDone), row = h => /class="n-key"/.test(h);
  const acts = (clkUp ? clk : '') + (need && /class="dreq off"/.test(dr) ? '' : dr);   // 출근 전에는 「출근하기」가 금색 단추 자리
  const duo = (clkUp ? '' : clk) + (row(key) ? key : ''), two = !clkUp && row(key) && (clk.match(/class="clkr/g) || []).length === 1 && !/clkr off|clklate/.test(clk);
  document.body.classList.add('nb-hero');
  $('#main').innerHTML = '<section class="n-hero' + (o.allDone ? ' alldone' : '') + '">' + bands() + OFF.line(isTeam ? m.team : [m.name], o.t > 0, o.allDone) +   // 🌸 응원 한마디 (12/29)
    '<div class="n-in"><div><span class="n-lb">' + (o.allDone ? '오늘 정비' : '남은 객실') + '</span>' + (o.allDone ? '<b class="n-num end">모두 끝!</b>' : '<b class="n-num"><span class="' + (o.bump ? 'bump' : '') + '">' + o.rem + '</span><small>실</small></b>') + '</div>' +
    '<div class="n-dn">' + (m.team ? '<span class="n-tm">2인 1조' + (m.mateOff ? ', ' + esc(shortName(m.mateOff)) + ' 휴무' : '') + '</span>' : '') + '<b aria-label="완료 ' + o.d + ' / ' + o.t + '">' + o.d + '<i> / ' + o.t + '</i></b>완료</div></div>' +
    (o.rem === 0 && o.t > 0 && o.myPend ? '<p class="n-say">마지막 기록을 저장하는 중이에요…</p>' : '') +
    (o.allDone ? (keyOn() ? '<div class="n-ret">' + retLines().map(l => '<p>' + esc(String(l).replace(/^(🔑|🧳)\s*/u, '')) + '</p>').join('') + '</div>' : '') : NT.axis(nowHM(), axisRows(m, o), esc)) +
    (acts ? '<div class="n-act' + ((clk.match(/class="clkr/g) || []).length === 1 ? ' solo' : '') + '">' + NT.plain(acts) + '</div>' : '') + '</section>' +
    past + (duo ? '<div class="n-duo' + (two ? ' two' : '') + '">' + duo + '</div>' : '') + (row(key) ? '' : key) + keyPastHtml() + dutyBand(m) + prioBand(m) + lateBand(m) + xwnBand(m) + swapBanner(m) + ventHtml() + instHtml() +
    '<h2 class="n-h">오늘 객실<small>' + (isTeam ? m.each.map(e => esc(shortName(e.name)) + ' ' + e.units).join(', ') : esc(String(m.floors || '').replace(/ \/ /g, ', '))) + '</small></h2>' +
    '<div class="n-li">' + sortRooms(m).map(x => [recOf(recWho(m, x), x.room) ? 1 : 0, x]).sort((a, b) => a[0] - b[0]).map(y => nightRow(m, y[1], isTeam)).join('') + '</div>' +   // 끝낸 방은 맨 아래로
    '<p class="n-tip">객실을 누르면 자가인스펙션 4개 항목을 확인하고 완료할 수 있어요.' + (isTeam ? ' 호수 아래 이름은 배정받은 분이고, 누가 눌러도 돼요.' : '') + '</p>' + offHtml(m, false) + footHtml(true);
  keyGate(o.allDone);
}
function leftOf(t) { const d = minsOf(t) - minsOf(nowHM()); return d < 0 ? '<span class="n-e late"><b>시간 지남</b></span>' : d > 180 ? '' : '<span class="n-e"><b>' + (d >= 60 ? Math.floor(d / 60) + '시간' + (d % 60 ? ' ' + d % 60 + '분' : '') : d + '분') + '</b>남음</span>'; }
function nightRow(m, x, isTeam) {
  const r = recOf(recWho(m, x), x.room), no = '<span class="n-no">' + esc(x.room) + (isTeam && x.own ? '<small>' + esc(shortName(x.own)) + '</small>' : '') + '</span>', bt = (c, h) => '<button class="n-r' + c + '" data-room="' + esc(x.room) + '">' + no + h + '</button>';
  const key = RK(recWho(m, x), x.room), keep = pend[key] && (offline() || pendLong()) ? '<small class="n-pd">휴대폰에 보관됨, 보내는 중</small>' : '';
  const nt = noteRest(x).split(' · ').filter(t => !CARE_RX.test(t)).join(' · '), mm = memoRest(x), tg = tagsHtml(x);
  const info = (tg ? '<span class="tags">' + tg + '</span>' : '') + (nt ? '<span class="nt">' + ntHtml(nt) + '</span>' : '') + (mm ? '<small>메모: ' + esc(mm) + '</small>' : '') + (x.from ? '<small class="n-sw">' + esc(x.from) + ' 님과 교환한 객실</small>' : '');
  if (r) {
    const pop = justDone[key] === 1; if (pop) justDone[key] = 2;
    return bt(' ok' + (pop ? ' pop' : ''), '<span class="n-m"><b>정비 완료</b>' + (/class="imp"/.test(info) ? info : '') + (r.memo ? '<small>내 메모 있음</small>' : '') + keep + '</span>' + NT.ic('ck'));   // ❗ 중요 메모는 완료 뒤에도 (12/5)
  }
  const du = dutyOf(x); if (du && !du.out) return bt(' stop', '<span class="n-m"><b class="gr">들어가지 마세요</b><small>직원 투숙 중 (' + esc(du.k) + ')</small></span>');
  const po = prioOf(x.room), xn = !du ? xwnOf(x.room) : null, lt = !du ? lateOf(x.room) : null, fresh = lt && lt.out && Date.now() - (lt.outAt || 0) < 90 * 60000, late = lt && !lt.out;
  let h = '', go = '';
  if (po) h += '<b class="pr">' + esc(po.until) + '까지 우선정비' + (po.name && po.name !== '우선정비' ? ', ' + esc(po.name) : '') + '</b>';
  if ((x.due || x.after) && !(po && po.until === x.due)) h += '<b class="gr">' + (x.due && x.after ? hmK(x.after) + '~' + hmK(x.due) + ' 사이 정비' : x.due ? hmK(x.due) + '까지 우선정비' : hmK(x.after) + ' 이후 정비') + '</b>';
  if (du) go = '<b class="go">' + (du.hm ? esc(du.hm) + ' ' : '') + '퇴실 확인</b><small>정비 가능, 벨과 노크</small>';
  else if (late) go = '<b class="la">' + (lt.at ? esc(lt.at) + ' 퇴실 예정' : '늦은 퇴실') + '</b><small>손님이 계세요</small>';
  else if (fresh) go = '<b class="go">' + esc(lt.outHm || '') + ' 퇴실, 정비 가능</b>';
  else if (xn && !(lt && lt.out)) go = '<b class="go">' + esc(xn.hm || '') + ' 퇴실</b><small>입실 전 벨, 노크</small>';
  else if (!lt && carryOf(x.room)) go = '<b class="go">전날 퇴실</b><small>미정비 이월</small>';
  h += go + (isDirty(x.room) ? '<b class="dt">더티 완료</b>' : '');
  const by = x.due && !(x.after && minsOf(x.after) > minsOf(nowHM())) ? x.due : '', tm = [by, po && po.until].filter(Boolean).sort()[0];
  return bt(fresh || (du && du.at && Date.now() - du.at < 90 * 60000) ? ' new' : '', '<span class="n-m">' + h + info + keep + '</span>' + (tm ? leftOf(tm) : ''));
}
// 절반 응원은 바로, 마지막 폭죽은 서버 저장 확인 뒤
function cheer(m, d, t, rem, bump, myPend, prev) {
  const k = today + '|' + m.name;
  // 완료를 취소해서 다시 내려가면 (11/19 사용자 요청) 다시 올라갈 때 절반 · 폭죽을 또 보여 줌
  // (처음 열 때 기록이 늦게 들어와 숫자가 줄어드는 건 '내려감'이 아니라서 다시 안 터짐)
  if (prev !== undefined && rem > prev) {
    if (prev === 0) { delete shown['fin' + k]; lsSet('rm_fin_' + k, null); }
    if (t >= 4 && d * 2 < t) { delete shown['half' + k]; lsSet('rm_half_' + k, null); }
  }
  if (bump && rem === 0) finArmed[k] = 1;
  if (rem !== 0) delete finArmed[k];
  if (finArmed[k] && !myPend) {
    delete finArmed[k];
    if (!shown['fin' + k] && lsGet('rm_fin_' + k) !== '1') { shown['fin' + k] = 1; lsSet('rm_fin_' + k, '1'); finCard(m, t); }
    return;
  }
  if (bump && rem > 0 && t >= 4 && d * 2 >= t && !shown['half' + k] && lsGet('rm_half_' + k) !== '1') { shown['half' + k] = 1; lsSet('rm_half_' + k, '1'); toast('절반 왔어요! 힘내세요'); setTimeout(() => play('half'), 350); }
}
// 교환 알림: 내가 직접 한 교환은 빼고, '확인' 누른 교환은 다시 안 보임 (휴대폰에 기억)
function swapKey() { return 'rm2_swapseen_' + today + '_' + (me || ''); }
function swapNew() { const seen = lsJson(swapKey(), []); return (data.swaps || []).filter(c => c.uid !== user.uid && seen.indexOf(c.id) < 0); }
function swapBanner(m) {
  const lines = swapNew().map(c => (c.to === m.name ? '<b>' + esc(c.room) + '호</b>를 ' + esc(c.maid) + ' 님에게서 받았어요' : '<b>' + esc(c.room) + '호</b>는 ' + esc(c.to) + ' 님에게 넘겼어요'));
  if (!lines.length) return '';
  return '<div class="swapban">🔄 <b>객실이 교환됐어요</b><br>' + lines.join('<br>') + '<div class="acts"><button class="go" data-swapok="1">확인</button></div></div>';
}
function relayLine() {
  if (!relay || !relay.at) return '<span class="relay bad">중계 상태를 아직 못 받았어요</span>';
  const min = Math.max(0, Math.round((Date.now() - relay.at) / 60000)), bad = !relay.ok || min > 12;
  return '<span class="relay' + (bad ? ' bad' : '') + '">시트 중계 ' + (min ? min + '분 전' : '방금') + ' · ' + (relay.ok ? '정상' : '오류: ' + esc(String(relay.err || '').slice(0, 80))) + (min > 12 ? ' · 오래 멈춤' : '') + '</span>';
}
// 매일 대조 (중계가 12·15·18·21시에 앱 기록 vs 시트 정비기록 비교 → meta/compare)
function cmpLine() {
  if (!cmp || cmp.day !== today) return '<div class="relay">오늘 대조: 12시에 처음 해요</div>';
  const when = cmp.slot === '수동' ? hm(cmp.at) + ' 수동' : cmp.slot + '시';
  if (cmp.ok) return '<div class="relay">오늘 대조 ' + esc(when) + ' · 앱 ' + cmp.app + ' = 시트 ' + cmp.sheet + ' · 차이 0건 ✅</div>';
  return '<div class="relay bad">오늘 대조 ' + esc(when) + ' · 차이 ' + cmp.n + '건 ⚠ ' + (cmp.diffs || []).slice(0, 5).map(x => esc(x.room + ' ' + x.maid + ' (앱 ' + (x.app || '없음') + ' / 시트 ' + (x.sheet || '없음') + ')')).join(', ') + (cmp.n > 5 ? ' …' : '') + '</div>';
}
// ---------- 정비보고서 올리기 (⑦ 2026-11-05): 엑셀을 이 기기에서 읽어 배정표를 만들고 → uploads/latest → 중계가 드라이브·배정 탭 → 앱
function upLine() {
  const u = upDoc; if (!u || !u.date) return '';
  const d = u.date.slice(5).replace('-', '/'), when = hm(u.at);
  if (u.state === 'wait') { const late = u.at && Date.now() - u.at > 4 * 60000;
    return '<div class="relay' + (late ? ' bad' : '') + '">⏳ ' + esc(d) + ' 배정표 올림 ' + esc(when) + ' · ' + (late ? '중계가 늦어요 — 위 시트 중계 상태를 확인해 주세요' : '시트에 넣는 중 (1~2분)') + '</div>'; }
  if (u.state === 'done') return '<div class="relay">✅ ' + esc(d) + ' 배정표 반영 완료 ' + esc(hm(u.doneAt)) + ' · ' + esc(u.msg || '') + (u.who ? ' · ' + esc(u.who) : '') + '</div>';
  return '<div class="relay bad">❌ ' + esc(d) + ' 배정표 반영 실패 · ' + esc(u.msg || '') + ' — 다시 올려 주세요</div>';
}
function upCard() {
  return '<div class="card upcard"><h3>📥 정비보고서 올리기</h3><p class="rec" style="margin:0 0 8px">정비보고서 엑셀(.xlsx)을 고르면 이 기기에서 바로 배정표를 만들어 확인 화면을 보여 줘요. <b>올리기</b>를 누르면 1~2분 안에 메이드 휴대폰에 들어가요.</p>' +
    '<button class="go upbtn" data-upload="1">정비보고서 파일 고르기</button>' + upLine() + '</div>';
}
function upDefaultDate() { return nowHM() >= '15:00' ? addDays(seoulDate(), 1) : seoulDate(); }
function pickXlsx() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; inp.style.display = 'none';
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0]; inp.remove();
    if (!f) return;
    dlg = { kind: 'upload', file: f.name, date: upDefaultDate(), res: null, err: '' }; busy = true; drawDlg();
    f.arrayBuffer().then(buf => { if (dlg && dlg.kind === 'upload') { dlg.buf = buf; return upBuild(); } }).catch(e => { busy = false; if (dlg) { dlg.err = '파일을 읽지 못했어요: ' + (e && e.message || e); drawDlg(); } });
  });
  document.body.appendChild(inp); inp.click();
}
let engine = null;
async function upBuild() {
  const d0 = dlg; busy = true; d0.res = null; d0.err = ''; drawDlg();
  try {
    if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저는 엑셀 읽기를 지원하지 않아요. PC 크롬이나 최신 휴대폰에서 해 주세요.');
    if (!engine) engine = await import(new URL('engine.js?v=' + APP_VER, import.meta.url).href);
    const res = await engine.buildFromXlsx(d0.buf, d0.date);
    if (dlg === d0) d0.res = res;
  } catch (e) { if (dlg === d0) d0.err = String(e && e.message || e); report('정비보고서', String(e && e.message || e)); }
  busy = false; if (dlg === d0) drawDlg();
}
function upBody() {
  const d0 = dlg, r = d0.res, s = r && r.summary, t0 = seoulDate(), t1 = addDays(t0, 1);
  const dbtn = (d, l) => '<button data-update="' + d + '" aria-pressed="' + (d0.date === d) + '">' + l + ' ' + d.slice(5).replace('-', '/') + '</button>';
  let b = '<h3>정비보고서 → 배정표 확인</h3><p class="rec" style="margin:0 0 8px">📄 ' + esc(d0.file) + '</p>' +
    '<div class="seg2">' + dbtn(t0, '오늘') + dbtn(t1, '내일') + '</div>';
  if (busy && !r) b += '<p class="rec">엑셀을 읽는 중…</p>';
  if (d0.err) b += '<p class="err">' + esc(d0.err) + '</p>';
  if (s) {
    b += '<div class="upsum"><p><b>' + esc(r.sheet) + '일 시트</b> · 메이드 <b>' + s.maids + '명</b> · 객실 <b>' + s.rooms + '개</b> = ' + s.units + '실 (로얄 2실)</p>' +
      '<ul class="upchk">' + s.checks.map(c => '<li class="' + (c.ok ? 'ok' : 'no') + '">' + (c.ok ? '✅ ' : '❌ ') + esc(c.msg) + '</li>').join('') + '</ul>' +
      '<p class="rec">' + Object.keys(s.tags).sort((a, b) => s.tags[b] - s.tags[a]).map(k => esc(k) + ' ' + s.tags[k]).join(' · ') + '</p>' +
      (s.groups.length ? '<p class="rec">단체: ' + s.groups.map(g => esc(g.name) + '(' + g.rooms + '실' + (g.time ? ', 입실 ' + esc(g.time) : '') + ')').join(' / ') + '</p>' : '') +
      (s.due.length ? '<p class="rec">시간 지정: ' + s.due.map(x => esc(x.room) + '(' + esc(x.maid) + ') ' + esc(x.due)).join(', ') + '</p>' : '') +
      '<details><summary>메이드별 객실 수</summary><p class="rec">' + upPerMaid(r.rows) + '</p></details></div>';
    if (!s.ok) b += '<div class="warnbox"><b>검증에서 다른 점이 있어요.</b> 정비보고서를 확인하고 고친 뒤 다시 올리는 게 좋아요.</div>';
    if (d0.date === today && recDocs.length) b += '<div class="warnbox">오늘 이미 완료 기록이 ' + recDocs.length + '건 있어요. 배정이 바뀌어도 <b>완료 기록은 그대로</b> 남아요.</div>';
    if (upDoc && upDoc.date === d0.date && upDoc.state === 'done') b += '<p class="hint">' + esc(d0.date.slice(5).replace('-', '/')) + ' 배정표는 ' + esc(hm(upDoc.doneAt)) + '에 이미 올렸어요. 올리면 새 파일로 바뀌어요.</p>';
  }
  return b + btns('취소', s && !s.ok ? '그래도 올리기' : '앱에 올리기', !!s, s && !s.ok ? 'danger' : 'go');
}
function upPerMaid(rows) {
  const c = {}, o = []; rows.forEach(r => { if (!(r[1] in c)) { c[r[1]] = 0; o.push(r[1]); } c[r[1]] += W(r[2]); });
  return o.map(n => esc(n) + ' ' + c[n]).join(' · ');
}
function repDoc(d0, r, who) {
  const v = x => (x === null || x === undefined ? '' : x);
  return { date: d0.date, csv: '', kind: 'report', sheet: r.sheet, file: String(d0.file).slice(0, 80), at: S.SERVER_TIME, by: user.uid, who,
    cards: (r.data.cards || []).map(c => ({ label: String(v(c.label)), name: String(v(c.name)), unit: v(c.unit), actual: v(c.actual) })),
    rooms: (r.data.rooms || []).map(x => { const o = { room: String(x.room), st: v(x.st) }; if (x.name) o.name = String(x.name); return o; }) };
}
function upSend(d0) {
  const r = d0.res, s = r.summary, who = (ADMINS.filter(a => isAdmUser(a, user))[0] || {}).label || '';
  busy = true; drawDlg();
  // 2026-11-12: 정비 지원 '더티 배분 만들기'가 파일 없이 그날 것을 불러오게 카드(메이드·배정수량)·객실(담당·상태)도 날짜별로 남김.
  //   uploads/rep_{날짜} — 관리자만 읽음(규칙 v3 그대로). 중계는 uploads/latest 만 보니 영향 없음. 실패해도 배정 올리기는 그대로 진행
  if (r.data) S.set('uploads/rep_' + d0.date, repDoc(d0, r, who)).catch(e => report('정비보고서 저장', String(e && e.message || e)));
  withTimeout(S.set('uploads/latest', { date: d0.date, csv: r.csv, state: 'wait', at: S.SERVER_TIME, by: user.uid, who, file: String(d0.file).slice(0, 80),
    sheet: r.sheet, maids: s.maids, rooms: s.rooms, units: s.units, ok: s.ok }), 20000, '인터넷 연결을 확인하고 다시 눌러 주세요.')
    .then(() => { busy = false; dlg = null; drawDlg(); say(d0.date.slice(5).replace('-', '/') + ' 배정표를 올렸어요. 1~2분 안에 메이드 휴대폰에 들어가요.'); })
    .catch(failDlg);
}
// ---------- 마감 대조 (2026-11-06): 마감 무렵 정비보고서(오더테이커가 하루 동안 고친 것) ↔ 앱 최종 담당·완료 — 이 기기에서만, 아무것도 안 올림
function verifyRows(rows, maids, recOfFn) {
  const rep = {}, app = {}, done = {}, gone = {};
  rows.forEach(r => { (rep[r[2]] = rep[r[2]] || []).push(r[1]); });
  maids.forEach(m => {
    m.rooms.forEach(x => { (app[x.room] = app[x.room] || []).push(m.name); });
    (m.removed || []).forEach(x => { (gone[x.room] = gone[x.room] || []).push(m.name); });
  });
  Object.keys(recs).forEach(k => { const r = recs[k]; if (r.status === '완료' || r.status === '이상') (done[r.room] = done[r.room] || []).push(r.maid); });
  const all = {}; [rep, app, done].forEach(o => Object.keys(o).forEach(k => { all[k] = 1; }));
  const out = { ok: [], miss: [], diff: [], extra: [], only: [], total: Object.keys(rep).length };
  const same = (a, b) => a.length === b.length && a.every(x => b.indexOf(x) >= 0);
  Object.keys(all).sort((a, b) => Number(a) - Number(b)).forEach(room => {
    const R = (rep[room] || []).filter((x, i, a) => a.indexOf(x) === i), D = (done[room] || []).filter((x, i, a) => a.indexOf(x) === i), A = app[room] || [];
    const o = { room, rep: R, done: D, app: A, gone: gone[room] || [] };
    if (R.length && !D.length) out.miss.push(o);          // 보고서엔 정비 대상인데 완료 체크가 없음 = 정비 누락 의심
    else if (R.length && !same(R, D)) out.diff.push(o);   // 완료는 됐는데 담당이 다름 (교환·대신·공동 일부)
    else if (R.length) out.ok.push(o);
    else if (D.length) out.extra.push(o);                  // 보고서엔 없는데 앱에서 완료 = 취소된 방을 정비했거나 보고서 빠짐
    else if (A.length) out.only.push(o);                   // 앱에만 남은 미완료 (보고서에선 빠진 방)
  });
  return out;
}
// 12/20 소장님 「옛 흔적 정리」: 「마감 대조 (정비보고서 엑셀 ↔ 앱)」 카드 뺌 — 11/28부터 앱 정비보고서가 원본이라 맞춰 볼 엑셀이 없음
function pickVerify() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; inp.style.display = 'none';
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
    dlg = { kind: 'verify', file: f.name, res: null, err: '' }; busy = true; drawDlg();
    f.arrayBuffer().then(async buf => {
      const d0 = dlg; if (!d0 || d0.kind !== 'verify') return;
      try {
        if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저는 엑셀 읽기를 지원하지 않아요. PC 크롬이나 최신 휴대폰에서 해 주세요.');
        if (!engine) engine = await import(new URL('engine.js?v=' + APP_VER, import.meta.url).href);
        const r = await engine.buildFromXlsx(buf, today);
        d0.sheet = r.sheet; d0.at = Date.now(); d0.res = verifyRows(r.rows, data.maids, recOf);
      } catch (e) { d0.err = String(e && e.message || e); report('마감 대조', d0.err); }
      busy = false; if (dlg === d0) drawDlg();
    }).catch(e => { busy = false; if (dlg) { dlg.err = '파일을 읽지 못했어요: ' + (e && e.message || e); drawDlg(); } });
  });
  document.body.appendChild(inp); inp.click();
}
function vfBody() {
  const d0 = dlg, v = d0.res, nm = a => a.length ? a.map(esc).join('·') : '없음';
  let b = '<h3>마감 대조 · 정비보고서 ↔ 앱</h3><p class="rec" style="margin:0">📄 ' + esc(d0.file) + (d0.sheet ? ' · ' + esc(d0.sheet) + '일 시트' : '') + (d0.at ? ' · ' + hm(d0.at) + ' 기준' : '') + '</p>';
  if (busy && !v) return b + '<p class="rec">엑셀을 읽고 맞춰 보는 중…</p>';
  if (d0.err) return b + '<p class="err">' + esc(d0.err) + '</p><div class="acts"><button data-x="1">닫기</button></div>';
  if (!v) return b;
  const bad = v.miss.length + v.diff.length + v.extra.length;
  b += '<div class="vf-sum' + (bad ? ' bad' : '') + '"><b>' + (bad ? '확인 필요 ' + bad + '실' : '이상 없음') + '</b><span>보고서 정비 대상 ' + v.total + '실 · 일치 ' + v.ok.length + '실' + (v.miss.length ? ' · 미완료 ' + v.miss.length : '') + '</span></div>';
  const sec = (cls, title, hint, list, line) => list.length ? '<div class="vf-sec ' + cls + '"><h4>' + title + ' <small>' + list.length + '실</small></h4><p class="hint">' + hint + '</p>' + list.map(o => '<div class="vf-r"><b>' + esc(o.room) + '</b><span>' + line(o) + '</span></div>').join('') + '</div>' : '';
  b += sec('miss', '정비 완료 체크 없음', '보고서에는 정비 대상인데 앱에 완료가 없어요. 정비 누락인지 확인해 주세요.', v.miss,
    o => '보고서 ' + nm(o.rep) + (o.app.length ? ' · 앱 담당 ' + nm(o.app) : o.gone.length ? ' · 앱에서 제외됨(' + nm(o.gone) + ')' : ' · 앱 담당 없음'));
  b += sec('diff', '담당이 달라요', '완료는 됐지만 보고서 담당과 완료한 사람이 달라요. 교환·대신 처리였는지 확인해 주세요.', v.diff,
    o => '보고서 ' + nm(o.rep) + ' → 완료 ' + nm(o.done));
  b += sec('extra', '보고서에 없는 완료', '앱에서 완료했지만 마감 보고서에는 정비 대상이 아니에요. 취소된 방인지, 보고서 누락인지 확인해 주세요.', v.extra,
    o => '완료 ' + nm(o.done));
  b += sec('only', '앱에만 남은 객실 (참고)', '보고서에서 빠졌는데 앱 목록에 남아 있는 미완료 객실이에요. 대부분 취소된 방이라 문제 없어요.', v.only,
    o => '앱 담당 ' + nm(o.app));
  if (!bad) b += '<p class="rec">보고서의 모든 객실이 앱에서 담당 그대로 완료됐어요.</p>';
  return b + '<div class="acts"><button data-x="1">닫기</button><button class="go" data-verify="1">다시 대조</button></div>';
}
// 관리자: 2인 1조인 분을 누르면 조 휴대폰과 같은 합친 화면 (짝이 오늘 배정 없으면 한 분 화면)
function adminView(n) {
  const a = maidOf(n), mt = mateOf(n), b = mt ? maidOf(mt) : null;
  if (!a) return a;
  if (!b) return mt ? Object.assign({}, a, { team: [a.name], mateOff: mt }) : a;   // 짝이 오늘 배정 없음 → 한 분 화면 + 2인 1조 표시
  const pair = (teamPairs.filter(p => p.indexOf(n) >= 0)[0] || [n, mt]), ms = pair.map(x => (x === a.name ? a : b));
  const own = (m, x) => Object.assign({}, x, { own: m.name });
  const seen = {}, rooms = [];
  ms.forEach(m => m.rooms.forEach(x => { if (!seen[x.room]) { seen[x.room] = 1; rooms.push(own(m, x)); } }));
  const t = { name: n, team: ms.map(m => m.name), rooms, removed: ms.reduce((r, m) => r.concat((m.removed || []).map(x => own(m, x))), []),
    each: ms.map(m => ({ name: m.name, units: totalUnits(m) })) };
  t.floors = floorsOf(t);
  return t;
}
// 관리자 화면 = 메뉴(탭) 4개: 오늘 현황 · 배정 · VOC · 설정 (2026-11-07). 문제는 맨 위 빨간 띠로만
let admTab = (() => { try { return localStorage.getItem('rm_admtab') || 'today'; } catch (e) { return 'today'; } })(), mgSort = 'order';
const ADM_TABS = [['today', '오늘 현황'], ['assign', '배정'], ['link', '보고서 연결'], ['voc', 'VOC'], ['staff', '명단'], ['set', '설정']];
if (LINK) admTab = 'link';
const admTabs = () => ADM_TABS.filter(t => !(t[0] === 'staff' && isHk()));
function admAlerts() {
  const out = [];
  if (data.noPlan) out.push('<button class="aal" data-atab="assign">⚠ 오늘 배정이 아직 앱에 없어요 · <b>허브 정비보고서 → 📱 메이드 휴대폰 보내기</b></button>');
  if (!relay || !relay.at || !relay.ok || Date.now() - relay.at > 12 * 60000) out.push('<button class="aal" data-atab="assign">⚠ ' + relayLine().replace(/<[^>]+>/g, '') + '</button>');
  if (cmp && cmp.day === today && !cmp.ok) out.push('<button class="aal" data-atab="assign">⚠ 오늘 대조 차이 ' + cmp.n + '건 · <b>배정</b>에서 보기</button>');
  const rsa = RS.alert(); if (rsa && admTab !== 'link') out.push('<button class="aal" data-atab="link">' + esc(rsa) + '</button>');
  if (errDocs.length) out.push('<button class="aal" data-atab="set">📵 휴대폰 오류 오늘 ' + errDocs.length + '건 · <b>설정</b>에서 보기</button>');
  return out.length ? '<div class="aals">' + out.join('') + '</div>' : '';
}
function sortedMaids() {
  const list = data.maids.slice(), pos = n => list.findIndex(m => m.name === n);
  const ratio = m => { const t = totalUnits(m); return t ? doneCount(m) / t : 1; };
  const floor = m => Math.min.apply(null, m.rooms.map(x => Math.floor(Number(x.room) / 100)).concat([99]));
  if (mgSort === 'low') list.sort((a, b) => ratio(a) - ratio(b) || pos(a.name) - pos(b.name));
  else if (mgSort === 'floor') list.sort((a, b) => floor(a) - floor(b) || pos(a.name) - pos(b.name));
  const out = [], used = {};   // 2인 1조는 나란히
  list.forEach(m => { if (used[m.name]) return; used[m.name] = 1; out.push(m); const mt = mateOf(m.name), y = mt && list.filter(z => z.name === mt)[0]; if (y && !used[mt]) { used[mt] = 1; out.push(y); } });
  return out;
}
function renderAdmin() {
  shownM = null;
  if (HUB) admTab = HUB;
  if (!admTabs().some(t => t[0] === admTab)) admTab = 'today';
  let all = 0, done = 0; const issues = [], dueRows = [];
  data.maids.forEach(m => m.rooms.forEach(x => {
    all += W(x.room); const r = recOf(m.name, x.room); if (r) done += W(x.room);
    if (r && (r.memo || r.status === '이상')) issues.push({ m, x, r });
    if (x.due && !r) dueRows.push({ m, x });
  }));
  dueRows.sort((a, b) => (a.x.due < b.x.due ? -1 : a.x.due > b.x.due ? 1 : Number(a.x.room) - Number(b.x.room)));
  const now = nowHM(), nts = data.notices || [];
  const badge = { assign: data.noPlan || (cmp && cmp.day === today && !cmp.ok) ? '!' : '', set: errDocs.length ? String(errDocs.length) : '', today: dueRows.filter(o => o.x.due <= now).length ? '!' : '' };
  let html = HUB ? bands() : bands() + '<div class="amode"><b>관리자 모드</b><span>' + esc(data.label || '') + '</span>' +
    '<button class="ghost" data-admin-off="1">관리자 모드 끄기</button></div>' + admAlerts() +
    '<nav class="atabs">' + admTabs().map(t => '<button data-atab="' + t[0] + '" aria-pressed="' + (admTab === t[0]) + '">' + t[1] + (badge[t[0]] ? '<i>' + badge[t[0]] + '</i>' : '') + '</button>').join('') + '</nav>';
  if (admTab === 'today') {
    html += '<div class="adt"><div class="kpis"><div class="kpi"><b>' + done + '<small style="font-size:14px">/' + all + '</small></b><span>완료 객실</span></div><div class="kpi"><b>' + dueRows.length + '</b><span>시간 정해진 미완료</span></div><div class="kpi"><b>' + issues.length + '</b><span>메모 남긴 객실</span></div></div>';
    html += '<div class="mghead"><p class="sec" style="margin:0">메이드별 진행 (' + data.maids.length + '명)</p>' + mvBtn('') + '<div class="mgsort">' + [['order', '배정순'], ['low', '진행 낮은 순'], ['floor', '층별']].map(o => '<button data-mgsort="' + o[0] + '" aria-pressed="' + (mgSort === o[0]) + '">' + o[1] + '</button>').join('') + '</div></div>';
  html += '<div class="mgrid">' + sortedMaids().map(m => {
    const d = doneCount(m), t = totalUnits(m), ic = m.rooms.filter(x => { const r = recOf(m.name, x.room); return r && r.memo; }).length;
    return '<button class="mg' + (d === t ? ' full' : '') + (ic ? ' memo' : '') + '" data-view="' + esc(m.name) + '"><b>' + esc(m.name) + (mateOf(m.name) ? ' <span class="teamb" title="2인 1조 · ' + esc(mateOf(m.name)) + '">조</span>' : '') + '</b><div class="bar"><i style="width:' + (t ? d / t * 100 : 0) + '%"></i></div><small><span>' + d + '/' + t + '</span>' + (ic ? '<span class="mm"><i> · </i>메모 ' + ic + '</span>' : '') + '</small></button>';
  }).join('') + '</div><div class="adt-side">';   // 12/27: 넓은 화면(노트북)은 왼쪽 메이드 카드 + 오른쪽 시간·단체·메모, 휴대폰은 그대로 한 줄 (style.css .adt)
  html += '<div class="card"><h3>' + IC.clock + '시간 정해진 객실 (미완료)</h3><div class="list">' + (dueRows.length ? dueRows.map(o => {
    const late = o.x.due <= now;
    return '<div class="r' + (late || o.x.due <= addMin(now, 60) ? ' hot' : '') + '"><span><b>' + esc(o.x.room) + '</b> · ' + esc(o.m.name) + '</span><span>' + esc(o.x.due) + '까지' + (late ? ' · 지남' : '') + '</span></div>';
  }).join('') : '<div class="r"><span>모두 끝났어요.</span><span></span></div>') + '</div></div>';
  const gp = {}, gorder = [];
  data.maids.forEach(m => m.rooms.forEach(x => x.tags.forEach(t => {
    if (tagKey(t) !== '단체') return;
    const g = String(t).indexOf(':') > 0 ? String(t).slice(String(t).indexOf(':') + 1) : '단체';
    if (!gp[g]) { gp[g] = { all: {}, done: {} }; gorder.push(g); }
    gp[g].all[x.room] = 1; if (recOf(m.name, x.room)) gp[g].done[x.room] = 1;
  })));
  if (gorder.length) html += '<div class="card"><h3>단체 진행</h3><div class="list">' + gorder.map(g => {
    const a = Object.keys(gp[g].all).length, d = Object.keys(gp[g].done).length;
    return '<div class="r"><span>' + tagHtml('단체:' + g, g) + '</span><span>' + d + ' / ' + a + '실' + (d >= a ? ' ✓' : ' · 남음 ' + (a - d)) + '</span></div>';
  }).join('') + '</div></div>';
  html += '<div class="card"><h3>객실 메모</h3><p class="rec" style="margin:0 0 6px">하자·악취 등 접수는 카톡·전화로 받아요. 여기는 메이드가 남긴 참고 메모예요.</p><div class="list">' + (issues.length ? issues.map(o =>
    '<div class="r"><span><b>' + esc(o.x.room) + '</b> · ' + esc(o.m.name) + (o.r.issues.length ? ' · ' + esc(o.r.issues.join(', ')) : '') + (o.r.memo ? '<br><small>' + esc(o.r.memo) + '</small>' : '') + '</span><span>' + hm(o.r.at) + '</span></div>').join('') : '<div class="r"><span>아직 없어요.</span><span></span></div>') + '</div></div></div></div>';
  } else if (admTab === 'assign') {
    html += '<div class="card"><h3>연결 상태</h3><div>' + relayLine() + '</div>' + cmpLine() + '</div>' + (HUB ? '' : upCard());   // 허브 안에선 정비보고서 올리기는 허브 쪽에 있음
  const chg = data.changes || [];
    if (chg.length) {
      const owner = {}; data.maids.forEach(m => m.rooms.forEach(x => { (owner[x.room] = owner[x.room] || []).push(m.name); }));
      html += '<div class="card"><h3>오늘 추가·제외·교환된 객실</h3><div class="list">' + chg.slice().reverse().map(c => {
        const dupN = c.kind === '추가' ? (owner[c.room] || []).filter(n => n !== c.maid) : [];
        const selfRm = c.kind === '제외' && c.assigned && c.by !== '관리자';
        const what = c.kind === '넘김' ? esc(c.maid) + ' → ' + esc(c.to) + ' (교환)' : esc(c.maid) + ' · ' + (selfRm ? '직접 제외' : esc(c.kind));
        return '<div class="r' + (dupN.length || selfRm ? ' hot' : '') + '"><span><b>' + esc(c.room) + '</b> · ' + what + (c.by === '관리자' ? ' (관리자)' : '') + (dupN.length ? '<br><small>겹침: ' + esc(dupN.join(', ')) + ' 님 배정</small>' : '') + (selfRm ? '<br><small>정비하는 사람이 없어요 · 필요하면 메이드 화면에서 다시 추가</small>' : '') + '</span><span>' + hm(c.at) + '</span></div>';
      }).join('') + '</div></div>';
    }
  } else if (admTab === 'link') {
    html += RS.html();
  } else if (admTab === 'voc') {
    html += vocHtml();
  } else if (admTab === 'staff') {
    html += '<div class="card"><h3>👥 룸메이드 명단</h3><p class="rec" style="margin:0 0 8px">입사일 · 근속 · 등급 · 재직/퇴사를 관리해요. 룸메이드로 새로 입사하는 분은 입퇴사 서류 앱에서 자동으로 들어와요 (1시간마다). ' +
      '기존 직원과 본사 입사일 자료는 「엑셀 붙여넣기」로 한 번에 넣을 수 있어요.</p><div class="acts"><button class="go" data-staffopen="1">명단 열기</button></div>' +
      '<p class="rec" style="margin:8px 0 0">정비보조 명단은 정비 지원 앱 관리자 화면에서 관리해요. 명단은 열 때 한 번만 읽어요.</p></div>';
  } else {
    if (!HUB) html += '<div class="card"><h3>공지 · 연차 관리</h3><p class="rec" style="margin:0 0 6px">공지 올리기 · 연차 승인 · 휴대폰 승인은 허브에서 해요.</p><div class="acts"><a class="go" style="text-decoration:none;text-align:center" href="/hub/#field" target="_blank" rel="noopener">📢 공지 올리기</a><a class="go" style="text-decoration:none;text-align:center" href="/hub/leave/" target="_blank" rel="noopener">📋 연차 관리 열기</a></div></div>';   // 11/19: 옛 앱 공지 링크 뺌 (공지는 허브 notice.js) · 허브 안 창에선 안 보임 (허브에 이미 있음)
  if (nts.length) html += '<div class="card"><h3>공지 확인</h3><div class="list">' + nts.map(n => {
    const tg = data.maids.filter(m => !(n.targets && n.targets.length) || n.targets.indexOf(m.name) >= 0).map(m => m.name);
    const ok = tg.filter(nm => acked(n, nm)), no = tg.filter(nm => !acked(n, nm));
    return '<div class="r"><span><b>' + esc(n.title) + '</b>' + (no.length ? '<br><small>미확인: ' + esc(no.join(', ')) + '</small>' : '') + '</span><span>' + ok.length + ' / ' + tg.length + '명</span></div>';
  }).join('') + '</div><p class="rec" style="margin:6px 0 0">최근 14일 안의 확인 기준이에요.</p></div>';
  const devs = data.devices || [], regNames = devs.map(d => d.name);
  const unreg = data.maids.filter(m => regNames.indexOf(m.name) < 0).map(m => m.name);
  loadPush();
  // 🔔 12/30: 누구 휴대폰이 서버 알림에 연결돼 있나 (「켜짐」인데 안 오는 분 찾기) — 3주 넘게 안 연 휴대폰은 서버가 안 보냄
  const pushTag = n => { if (!pushDocs) return ''; const L = pushDocs.filter(x => x.name === n && Date.now() - (x.at || 0) < 21 * 864e5);
    return L.length ? '<br><small style="color:#2E7D32">🔔 알림 연결됨' + (L.some(x => /iPhone|iPad/.test(x.ua || '')) ? ' · 아이폰' : '') + '</small>' : '<br><small style="color:#B23A48">🔕 알림 연결 안 됨</small>'; };
  const byN = {}; devs.forEach(d => { (byN[d.name] = byN[d.name] || []).push(d); });
  const tp = teamPairs.length ? teamPairs : null;
  html += '<div class="card"><h3>2인 1조 (부부 메이드)</h3><p class="rec" style="margin:0 0 6px">정비보고서·실적은 각자 이름 그대로, 휴대폰 하나에서 두 분 객실을 함께 보고 체크해요. 이름 고르기에서 두 분이 한 버튼으로 나와요.</p><div class="list">' +
    (tp ? tp.map(p => '<div class="r"><span><b>' + esc(p.join(' · ')) + '</b></span><span>' + p.map(n => (devices.some(d => d.name === n) ? esc(shortName(n)) + ' 등록' : '')).filter(x => x).join(', ') + '</span></div>').join('')
      : '<div class="r"><span>아직 설정 안 됨</span><span></span></div>') + '</div><div class="acts"><button class="go" data-teams="1">' + (tp ? '고치기' : '설정하기') + '</button></div></div>';
  html += '<div class="card"><h3>휴대폰 등록 관리 (새 앱)</h3><p class="rec" style="margin:0 0 6px">잘못 등록했으면 해제하세요. 해제하면 그 휴대폰은 이름 고르기 화면으로 돌아가요.</p><div class="list">' +
    (devs.length ? Object.keys(byN).sort().map(n => { const last = byN[n].reduce((a, d) => Math.max(a, d.at || 0), 0);
      return '<div class="r"><span><b>' + esc(n) + '</b> <small style="color:var(--muted)">' + (byN[n].length > 1 ? byN[n].length + '대 · ' : '') + esc(last ? seoulDate(last).slice(5).replace('-', '/') + ' ' + hm(last) : '') + '</small>' + pushTag(n) + '</span><span><button class="ghost" data-release="' + esc(n) + '">해제</button></span></div>'; }).join('')
      : '<div class="r"><span>아직 등록된 휴대폰이 없어요.</span><span></span></div>') + '</div>' +
    (unreg.length ? '<p class="rec" style="margin:8px 0 0">새 앱 미등록 ' + unreg.length + '명: ' + esc(unreg.join(', ')) + '</p>' : '') +
    (devs.length ? '<div class="acts" style="margin-top:8px"><button class="danger" data-release-all="1">등록 전체 해제 (' + devs.length + '대)</button></div>' : '') + '</div>';
  if (errDocs.length) html += '<div class="card"><h3>📵 휴대폰 오류 (오늘 ' + errDocs.length + '건)</h3><p class="rec" style="margin:0 0 6px">메이드 휴대폰에서 생긴 문제예요. 같은 오류가 여러 번 보이면 Claude 에게 이 화면을 보여 주세요.</p><div class="list">' +
    errDocs.slice(0, 10).map(x => '<div class="r"><span><b>' + esc(x.name || '이름 없음') + '</b> · ' + esc(x.where || '') + '<br><small>' + esc(String(x.msg || '').slice(0, 160)) + '</small></span><span>' + hm(x.at) + '</span></div>').join('') + '</div></div>';
  }
  html += '<p class="rec" style="text-align:center">새 앱 ' + APP_VER + '</p>';
  const ae = document.activeElement, keep = ae && ae.id === 'voctxt' ? { id: ae.id, a: ae.selectionStart, b: ae.selectionEnd, st: ae.scrollTop } : null;   // 글 붙여넣는 중에 화면이 다시 그려져도 커서 유지
  const scr = () => [...document.querySelectorAll('.adt .mgrid,.adt-side,.adt-side .list')], key = (el, i) => el.className + (el.parentNode.querySelector('h3') || { textContent: i }).textContent;   // 칸 안에서 내려 보던 자리 유지
  const pos = {}; scr().forEach((el, i) => { if (el.scrollTop) pos[key(el, i)] = el.scrollTop; });
  $('#main').innerHTML = html;
  scr().forEach((el, i) => { const y = pos[key(el, i)]; if (y) el.scrollTop = y; });
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.a, keep.b); } catch (e) {} el.scrollTop = keep.st; } }
}
function vocHtml() { return VOC.html(); }

// =====================================================================
// 저장 (누르는 즉시 휴대폰에 보관 → 서버로. 실패해도 휴대폰에 기억했다가 다시)
// =====================================================================
function failKey() { return 'rm2_failed'; }
function myFails() { return isAdm ? [] : lsJson(failKey(), []).filter(f => f.date === today && (!me || isMine(f.maid))); }
function onWriteFail(item, e) {
  report('저장', item.room + '호 ' + (e && e.code || '') + ' ' + (e && e.message || e));
  console.warn('저장 거절', item, e);
  if (String(e && e.code) !== 'permission-denied') { say(errText(e)); return; }
  const list = lsJson(failKey(), []).filter(f => !(f.date === item.date && f.room === item.room && f.maid === item.maid));
  list.push(item); lsSet(failKey(), JSON.stringify(list)); update();
}
let resending = false;
function resendFailed() {
  if (resending || !me || isAdm) return;
  const list = lsJson(failKey(), []), mine = list.filter(f => f.date === today && isMine(f.maid));
  if (!mine.length) return;
  resending = true;
  setTimeout(() => {   // 내 목록이 다 들어온 다음에
    resending = false;
    const rest = lsJson(failKey(), []).filter(f => !(f.date === today && isMine(f.maid)));
    lsSet(failKey(), JSON.stringify(rest));
    mine.forEach(f => { const m = data && data.maids[0]; if (m && roomOf(m, f.room)) save(f.maid, f.room, f.rec, false, true); });
    say(mine.length + '건을 다시 보냈어요.');
    update();
  }, 1500);
}
function save(maid, room, rec, viaAdmin, quiet) {
  const key = RK(maid, room), cur = recOf(maid, room);
  if (!rec.done && !cur) return;
  const issues = (rec.issues || []).filter(x => ITEMS.some(i => i.key === x) || x === '기타').slice(0, 5);
  const memo = String(rec.memo || '').slice(0, 300), status = rec.done ? (issues.length ? '이상' : '완료') : '취소';
  if (cur && rec.done && cur.status === status && cur.memo === memo && cur.issues.join(',') === issues.join(',')) return;
  if (rec.done && !cur && !quiet) { justDone[key] = 1; vibe(35); play('stamp'); }
  if (!rec.done) delete justDone[key];
  const item = { date: today, room, maid, rec: { done: rec.done, issues, memo } };
  S.set('days/' + today + '/recs/' + room + '_' + maid, {
    room, maid, status, issues: rec.done ? issues : [], memo: rec.done ? memo : '',
    at: S.SERVER_TIME, clientAt: new Date(), uid: user.uid, proxy: !!viaAdmin
  }).catch(e => onWriteFail(item, e));
}
function change(kind, maid, room, extra, viaAdmin) {
  const d = Object.assign({ kind, maid, room, by: viaAdmin ? '관리자' : '본인', at: S.SERVER_TIME, clientAt: new Date(), uid: user.uid, parties: [maid] }, extra || {});
  if (extra && extra.to) d.parties = [maid, extra.to];
  const r = S.add('days/' + today + '/changes', d);
  r.done.catch(e => { console.warn('변경 거절', e); say(room + '호 ' + kind + '이(가) 저장되지 않았어요. ' + errText(e)); });
  // 2026-11-21: 정비 지원(더티) 앱에도 같은 변경을 남김 → 그 메이드 객실에 자동으로 붙고 빠짐, 유닛이 늘면 자동 배정 (규칙 v22, 거절돼도 레포트 기록은 그대로)
  S.set('sup/' + today + '/rm/' + r.id, d).catch(e => console.warn('정비 지원 반영 거절 (규칙 v22 전?)', e));
  return r;
}
async function owners(room) { try { return await withTimeout(S.get('days/' + today + '/owners/' + room), 8000, '연결이 느려요. 잠시 후 다시 해 주세요.'); } catch (e) { if (/느려요/.test(e.message)) throw e; return null; } }
function validRoom(v) { const r = String(v || '').trim(); return ALL_ROOMS.has(r) ? r : ''; }
async function doAdd(maid, no, viaAdmin) {
  const r = validRoom(no), m = maidOf(maid);
  if (!r) throw new Error('객실 번호를 다시 확인해 주세요. (예: 1612)');
  if (!m) throw new Error(maid + ' 님은 오늘 배정 명단에 없어요.');
  if (m.rooms.some(x => x.room === r)) throw new Error(r + '호는 이미 목록에 있어요.');
  const rm = (m.removed || []).filter(x => x.room === r)[0];
  if (!viaAdmin && rm && rm.removedBy === '관리자') throw new Error(r + '호는 관리자가 정비 대상에서 제외한 객실이에요. 관리자에게 문의해 주세요.');
  let others = [];
  if (isAdm) others = data.maids.filter(x => x.name !== maid && x.rooms.some(y => y.room === r)).map(x => x.name);
  else { const o = await owners(r); others = (o && o.maids || []).filter(n => n !== maid); }
  change('추가', maid, r, null, viaAdmin);
  return { room: r, dup: others.length ? (viaAdmin ? others.join(', ') : '1') : '' };
}
async function swapCheck(maid, mine, otherNo) {
  const m = maidOf(maid), other = validRoom(otherNo);
  if (!m || !m.rooms.some(x => x.room === mine)) throw new Error(mine + '호는 지금 내 객실이 아니에요.');
  if (!other) throw new Error('객실 번호를 다시 확인해 주세요. (예: 1612)');
  if (other === mine) throw new Error('같은 객실이에요. 바꿀 상대 객실 번호를 입력해 주세요.');
  if (m.rooms.some(x => x.room === other)) throw new Error(other + '호는 이미 내 객실이에요.');
  if (recOf(maid, mine)) throw new Error(mine + '호는 이미 정비 완료라 교환할 수 없어요.');
  let ownersOther, doneBy = [], ownersMine;
  if (isAdm) {
    ownersOther = data.maids.filter(x => x.name !== maid && x.rooms.some(y => y.room === other)).map(x => x.name);
    doneBy = ownersOther.filter(n => recs[other + '|' + n]);
    ownersMine = data.maids.filter(x => x.rooms.some(y => y.room === mine)).map(x => x.name);
  } else {
    const [o1, o2] = await Promise.all([owners(other), owners(mine)]);
    ownersOther = (o1 && o1.maids || []).filter(n => n !== maid); doneBy = o1 && o1.done || []; ownersMine = o2 && o2.maids || [];
  }
  if (!ownersOther.length) throw new Error(other + '호는 오늘 다른 분께 배정된 객실이 아니에요. 그냥 가져오려면 "+ 객실 추가"를 써 주세요.');
  if (ownersOther.length > 1) throw new Error(other + '호는 두 분 이상이 같이 맡은 객실이라 교환할 수 없어요. 관리자에게 말씀해 주세요.');
  const owner = ownersOther[0];
  if (doneBy.indexOf(owner) >= 0) throw new Error(other + '호는 ' + owner + ' 님이 이미 정비 완료한 객실이에요.');
  if (ownersMine.indexOf(owner) >= 0) throw new Error(mine + '호는 ' + owner + ' 님에게도 배정되어 있어요. 관리자에게 말씀해 주세요.');
  return { mine, other, owner };
}

// =====================================================================
// 공지
// =====================================================================
const seenPopup = {};
function maybePopup() {
  if (dlg || isAdm || !data || !me) return;
  // 내 확인 기록(오늘 + 지난 13일 훑기)을 서버에서 다 받은 뒤에만 띄움 — 앱을 다시 열 때 이미 확인한 공지가 또 뜨지 않게
  if (!offline() && (!acksReady || lsGet('rm2_ackscan_' + me) !== today)) return;
  const n = myNotices(me).filter(x => x.popup && !acked(x, me) && !seenPopup[x.id])[0];
  if (n) openNotice(n, true);
}
function openNotice(n, must) {
  const bd = String(n.id || '').indexOf('hub-bday-') === 0;
  // 🎂 12/4: 생일 공지를 처음 열 땐 화면 전체 축하(밤바다 촛불 → 불꽃이 이름을 씀, 1/2) 뒤에 공지 창. 두 번째부터는 공지 창 + 폭죽 (2026-11-22)
  if (bd && lsGet('rm_bday_' + n.id) !== '1') {
    lsSet('rm_bday_' + n.id, '1'); dlg = { kind: 'bdayfx', n }; drawDlg();
    BD.showBday({ name: me || '', msg: '늘 객실을 깨끗하게 지켜 주셔서 고맙습니다.', audio: () => (soundOn() ? A() : null), done: () => { dlg = { kind: 'notice', n, must }; drawDlg(); } });
    return;
  }
  dlg = { kind: 'notice', n, must }; drawDlg(); if (bd) setTimeout(() => { try { confetti(); } catch (e) {} }, 250);
}
function posterHtml(n) {
  const L = n.imgs && n.imgs.length ? n.imgs : n.img ? [n.img] : [];   // 11/21: 허브 공지 사진 여러 장 (imgs[], img = 첫 장)
  if (L.length) return L.map((u, i) => '<img class="poster" alt="' + esc(n.title) + (L.length > 1 ? ' ' + (i + 1) : '') + '" src="' + esc(u) + '">').join('');
  if (n.imgName) return '<p>사진이 커서 앱에 싣지 못했어요. 관리자에게 물어봐 주세요.</p>';
  return '';
}
function ack(n) {
  const at = Date.now(), loc = lsJson('rm2_acks_' + me, {});
  if (!n.daily) { loc[n.id] = at; lsSet('rm2_acks_' + me, JSON.stringify(loc)); }
  if (ackDocs.some(a => a.data.notice === n.id)) return;
  S.set('days/' + today + '/acks/' + n.id + '_' + me, { notice: n.id, maid: me, at: S.SERVER_TIME }).catch(e => console.warn('공지 확인 저장 실패', e));
  const mt = mateOf(me);
  if (mt && (!(n.targets && n.targets.length) || n.targets.indexOf(mt) >= 0)) S.set('days/' + today + '/acks/' + n.id + '_' + mt, { notice: n.id, maid: mt, at: S.SERVER_TIME }).catch(e => console.warn('짝 공지 확인 저장 실패', e));
}

// =====================================================================
// 앱 설치 안내 (홈 화면 아이콘으로 열지 않은 분에게만)
// =====================================================================
const OS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'ios' : /Android/i.test(navigator.userAgent) ? 'android' : '';
const KAKAO = /KAKAOTALK/i.test(navigator.userAgent);
function standalone() { try { return navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia('(display-mode: ' + m + ')').matches); } catch (e) { return false; } }
let instClosed = false;
function instHtml() {
  const t = Number(lsGet('rm_inst_hide') || 0);
  if (isAdm || !OS || standalone() || (t && Date.now() < t) || instClosed) return '';
  return '<div class="inst"><span style="flex:1"><b>앱으로 설치하면 더 편해요</b>' + (KAKAO ? '지금은 카톡 안에서 열려 있어요.' : '홈 화면 아이콘으로 열면 더 빠르고 편해요.') + '</span><button class="go" data-inst="1">설치하기</button><button class="x" data-inst-x="1" aria-label="안내 닫기">×</button></div>';
}
// 12/26: 앱 안 순서 안내(「무시하고 설치」 포함) 대신 설치 페이지 rm/install/ 로 — 갤럭시는 크롬으로 넘겨 경고 없이, 아이폰은 그림 순서
const INSTALL_URL = new URL('../install/', import.meta.url).href;

// =====================================================================
// 효과음: 도장 쿵 · 절반 띵 · 생일 빠밤! (기본 켜짐, 🔊 버튼) — 정비 끝은 finsnd.js
// =====================================================================
let actx = null;
function soundOn() { return lsGet('rm_sound') !== 'off'; }
function A() { try { if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); } if (actx && actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } return actx; }
function tone(f, t0, dur, type, vol, to) {
  const c = A(); if (!c) return;
  try { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0; o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02); } catch (e) {}
}
function thump(t0, vol) {
  const c = A(); if (!c) return;
  try { const len = Math.floor(c.sampleRate * 0.08), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(c.currentTime + t0); } catch (e) {}
}
const SND = {
  stamp: () => { thump(0, 0.6); tone(150, 0, 0.18, 'sine', 0.35, 60); },
  half: () => { tone(1568, 0, 0.6, 'sine', 0.16); tone(3136, 0, 0.3, 'sine', 0.04); },
  fin: () => { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.14, 'square', 0.06)); tone(1047, 0.3, 0.6, 'square', 0.07); tone(784, 0.3, 0.6, 'triangle', 0.08); thump(0.3, 0.3); }
};
function play(k) { if (!soundOn()) return; try { SND[k](); } catch (e) {} }
// 🔔 알림 단추 (12/17 소장님): 퇴실 알림을 휴대폰 위(알림창)로도 받기 — 상태를 늘 보여 줌
//   default(아직 안 물음) = 금색 「🔔 알림 허용」 → 누르면 휴대폰이 묻기 · denied(차단) = 「🔕 알림 꺼짐」 → 켜는 법 창
//   none(카톡 안 · 알림 못 쓰는 브라우저) = 「🔕 알림 안 됨」 → 크롬·앱으로 여는 법 · granted = 「🔔 켜짐」 → 누르면 시험 알림
//   (12/17 메이드님 「알림 허용 단추가 없다」: 예전엔 default 일 때만 보여, 차단 · 카톡 안이면 단추가 아예 없었음)
function notifState() { try { if (KAKAO || !('Notification' in window) || !navigator.serviceWorker) return 'none'; return Notification.permission; } catch (e) { return 'none'; } }
function notifBtn() {
  if (isAdm) return '';
  const st = notifState();
  const ps = st === 'granted' && me && devState === 'ok' && S.kind !== 'demo' ? PS.state(me) : 'on';   // 12/30: 「허용」만이 아니라 서버와 진짜 연결됐는지
  const B = (cls, t, ic, lab) => '<button class="tbtn nbtn' + cls + '" data-notifbtn="1"' + (lab ? ' aria-label="' + lab + '"' : '') + '>' + NT.ic(ic) + t + '</button>';   // 켜져 있으면 종만, 할 일이 있을 때만 글자
  if (ps === 'bad') return B(' off', '다시 연결', 'belloff', '알림이 서버와 연결되지 않음, 누르면 다시 연결');
  if (ps === 'wait') return B('', '연결 중', 'bell');
  if (st === 'granted') return B(' ok', '', 'bell', '알림 켜짐, 누르면 시험 알림');
  if (st === 'default') return B(' ask', '알림 허용', 'bell');
  return B(' off', '알림 ' + (st === 'denied' ? '꺼짐' : '안 됨'), 'belloff');
}
function notifTest() {
  // 12/18: 등록된 메이드 휴대폰이면 서버에서 진짜 푸시를 보냄 (앱을 꺼 둬도 오는 길 그대로 확인). 안 되면 예전처럼 이 휴대폰이 직접
  const local = () => { try { navigator.serviceWorker.ready.then(r => r.showNotification('🔔 시험 알림', { body: '퇴실 알림이 이렇게 와요. 잘 보이면 준비 끝!', tag: 'xwn-test', renotify: true, vibrate: [300, 120, 300], icon: new URL('../icon-192.png', import.meta.url).href })).catch(() => {}); } catch (e) {} };
  if (isAdm || !me || devState !== 'ok') { local(); toast('시험 알림을 보냈어요. 휴대폰 위에 떴는지 봐 주세요.'); return; }
  pushCheck(false);
}
// 🔎 알림 점검 창 (12/30 소장님: 「켜짐」인데 눌러도 반응이 없고 알림도 안 옴) — 잠깐 뜨는 띠 대신 어디서 막혔는지 큰 창으로
//   ① 휴대폰 허용 ② 서버 연결 ③ 서버가 보낸 알림이 이 휴대폰에 도착 (sw 가 알려 주거나 알림 목록에 있으면) → 25초 안에 안 오면 휴대폰 설정 안내
const PUSH_WAIT = 25e3;
let pushGot = null;
if (navigator.serviceWorker && navigator.serviceWorker.addEventListener) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.rmTest && pushGot) pushGot(); });
async function pushCheck(force) {
  const d = dlg = { kind: 'pushchk', srv: 'wait', got: 'wait', err: '' }, draw = () => { if (dlg === d) drawDlg(); };
  draw();
  let reg = null, sent = 0;
  const list = async () => { try { return reg ? await reg.getNotifications({ tag: 'rm-test' }) : []; } catch (e) { return []; } };
  pushGot = () => { if (d.srv === 'ok' && d.got !== 'ok') { d.got = 'ok'; draw(); } else if (d.srv === 'wait') d.early = 1; };
  try { reg = await Promise.race([navigator.serviceWorker.ready, new Promise(z => setTimeout(() => z(null), 5000))]); } catch (e) {}
  (await list()).forEach(n => n.close());   // 지난 시험 알림은 치우고 새로 온 것만 봄
  const r = await PS.test(me, y => { if (y === true) sent = Date.now(); else { d.srv = 'bad'; d.err = y; draw(); } }, force);
  if (r !== true) { d.srv = 'bad'; d.err = r; draw(); return; }
  d.srv = 'ok'; if (d.early) d.got = 'ok'; sent = Date.now(); draw();
  while (d.got === 'wait' && d.srv === 'ok' && Date.now() - sent < PUSH_WAIT) { await new Promise(z => setTimeout(z, 1000)); if ((await list()).length) pushGot(); }
  if (d.got === 'wait' && d.srv === 'ok') { d.got = 'bad'; report('알림 시험', '서버는 보냈는데 25초 안에 휴대폰에 안 옴'); draw(); }
}
function pushChkHtml() {
  const d = dlg, ic = { ok: '✅', wait: '⏳', bad: '❌' }, li = (k, t) => '<li><i>' + ic[k] + '</i><span>' + t + '</span></li>';
  const steps = L => '<ol class="isteps">' + L.map(t => '<li><span style="flex:1;min-width:0">' + t + '</span></li>').join('') + '</ol>';
  let h = '<h3>알림 점검</h3><ul class="pchk">' + li('ok', '휴대폰에서 알림 허용') + li(d.srv, d.srv === 'ok' ? '서버와 연결됨' : d.srv === 'bad' ? '서버와 연결 안 됨<br><small>' + esc(d.err) + '</small>' : '서버와 연결하는 중…') +
    (d.srv === 'bad' ? '' : li(d.got, d.got === 'ok' ? '시험 알림이 휴대폰에 도착' : d.got === 'bad' ? '시험 알림이 휴대폰에 안 옴' : '시험 알림 기다리는 중… <small>(25초까지)</small>')) + '</ul>';
  if (d.got === 'ok') h += '<p><b>휴대폰 위에 「🔔 시험 알림」이 보이면 끝이에요.</b> 안 보이거나 소리가 없으면 휴대폰 설정이 가리고 있어요.</p>' + (OS === 'ios' ? '' : steps(['위에서 내리는 메뉴 → <b class="em">방해 금지</b> 끄기', '휴대폰 <b>설정</b> → <b>알림</b> → <b>앱 알림</b> → <b>정비 레포트</b>와 <b>크롬</b>(또는 삼성 인터넷) <b class="em">켜기</b>']));
  else if (d.got === 'bad') h += '<p><b>서버는 보냈는데 휴대폰이 받지 못했어요.</b> 아래를 해 보세요.</p>' + steps(OS === 'ios' ? ['와이파이나 데이터가 되는지 보기', '아래 <b class="em">다시 시험하기</b> 누르기'] : ['아래 <b class="em">다시 시험하기</b> 누르기', '그래도 안 오면 휴대폰 <b>설정</b> → <b>배터리</b> → <b>절전 앱</b> 목록에서 <b>정비 레포트</b>와 <b>크롬</b>(또는 삼성 인터넷) <b class="em">빼기</b>', '휴대폰을 <b>껐다 켜기</b>']);
  const again = d.got === 'bad' || d.srv === 'bad';
  return h + '<div class="acts">' + (again ? '<button class="go" data-pushagain="1">다시 시험하기</button>' : '') + '<button data-x="1">닫기</button></div>';
}
function notifClick() {
  if (S.kind === 'view') { toast('알림 점검은 메이드 휴대폰에서만 돼요'); return; }   // 📱 메이드 화면으로 보기
  const st = notifState();
  if (st === 'granted') { notifTest(); return; }
  if (st === 'default') { try { Notification.requestPermission().then(p => { render(); if (p === 'granted') notifTest(); else if (p === 'denied') { dlg = { kind: 'notifguide' }; drawDlg(); } }); } catch (e) { dlg = { kind: 'notifguide' }; drawDlg(); } return; }
  dlg = { kind: 'notifguide' }; drawDlg();
}
function notifGuideHtml() {
  const st = notifState(), ios = OS === 'ios', app = standalone(), steps = [];
  let lead;
  if (st === 'none') {
    lead = KAKAO ? '지금은 <b>카톡 안</b>에서 열려 있어서 알림을 받을 수 없어요.' : '지금 이 화면에서는 알림을 받을 수 없어요.';
    if (KAKAO) steps.push(ios ? '카톡 화면 오른쪽 아래 <b>공유(□↑)</b> 또는 <b>⋯</b> → <b class="em">Safari로 열기</b>' : '카톡 화면 오른쪽 아래 <b>⋮ (점 3개)</b> → <b class="em">다른 브라우저로 열기</b> (크롬)');
    if (ios) steps.push('아이폰은 <b class="em">홈 화면 앱</b>으로 열어야 알림이 와요<br><small>사파리 공유(□↑) → 홈 화면에 추가 → 그 아이콘으로 열기</small>');
    else steps.push('<b>크롬</b>에서 열리면 위 줄 <b class="em">🔔 알림 허용</b> → <b class="em">허용</b>');
  } else if (ios) {
    lead = '알림이 <b>꺼져</b> 있어요. 아이폰 설정에서 켜 주세요.';
    steps.push('아이폰 <b>설정</b> → <b>알림</b>');
    steps.push('목록에서 <b class="em">정비 레포트</b>(홈 화면 앱 이름) → <b class="em">알림 허용</b> 켜기');
  } else {
    lead = '알림이 <b>꺼져(차단)</b> 있어요. 아래처럼 한 번만 켜 주세요.';
    if (app) {
      steps.push('홈 화면의 <b>정비 레포트 아이콘</b>을 <b class="em">길게 누르기</b> → <b>ⓘ 앱 정보</b>');
      steps.push('<b>알림</b> 누르기 → <b class="em">알림 허용</b> 켜기<br><small>안 보이면: 휴대폰 <b>설정</b> → <b>애플리케이션</b> → <b>정비 레포트</b> → <b>알림</b></small>');
    } else {
      steps.push('화면 맨 위 <b>주소창 왼쪽 동그라미 단추</b>(<b>ⓘ</b> 또는 <b>⚙</b> 모양) 누르기<br><small>주소창이 안 보이면 화면을 살짝 아래로 끌어 내리세요.</small>');
      steps.push('<b>권한</b> 또는 <b>알림</b> → <b class="em">허용</b><br><small>삼성 인터넷: 메뉴 <b>≡</b> → <b>설정</b> → <b>사이트 및 다운로드</b> → <b>알림</b></small>');
    }
    steps.push('그래도 안 오면: 휴대폰 <b>설정</b> → <b>애플리케이션</b> → <b>Chrome</b>(또는 삼성 인터넷) → <b>알림</b> 켜기');
  }
  steps.push('이 화면으로 돌아와 위 줄이 <b class="em">🔔 켜짐</b>이면 끝<br><small>🔔 켜짐을 누르면 시험 알림이 와요.</small>');
  return '<h3>퇴실 알림 켜기</h3><p>' + lead + '</p><ol class="isteps">' + steps.map(t => '<li><span style="flex:1;min-width:0">' + t + '</span></li>').join('') + '</ol>' +
    '<p style="font-size:13px">알림을 못 켜도 앱 화면을 켜 두면 퇴실 카드와 소리는 그대로 나와요.</p><div class="acts"><button data-x="1">닫기</button></div>';
}
try { navigator.permissions && navigator.permissions.query({ name: 'notifications' }).then(p => { p.onchange = () => render(); }).catch(() => {}); } catch (e) {}
function sndBtn() { const on = soundOn(); return '<button class="snd-btn" data-snd="1" aria-pressed="' + on + '" aria-label="' + (on ? '소리 끄기' : '소리 켜기') + '">' + (isAdm ? (on ? IC.snd : IC.mute) : NT.ic(on ? 'snd' : 'mute')) + '</button>'; }
document.addEventListener('touchstart', () => { if (soundOn()) A(); }, { passive: true, once: true });

// =====================================================================
// 창
// =====================================================================
function btns(cancel, ok, enabled, cls) { return '<div class="acts"><button data-x="1">' + cancel + '</button><button class="' + (cls || 'go') + '" data-do="ok"' + (busy || !enabled ? ' disabled' : '') + '>' + (busy ? '확인 중…' : ok) + '</button></div>'; }
function errP() { return dlg.err ? '<p class="err">' + esc(dlg.err) + '</p>' : ''; }
function drawDlg() {
  const el = $('#sheet');
  if (dlg && dlg.kind === 'mywork') { MW.draw(); return; }
  if (dlg && dlg.kind === 'myoff') { if (!document.querySelector('#sheet .mw')) OFF.draw(); return; }   // 📅 내 휴무도 스스로 그림
  if (dlg && dlg.kind === 'lost') { if (!document.querySelector('#sheet .lf')) LF.draw(); return; }   // 🧳 습득물 창은 스스로 그림 (적는 중에 다시 그려 지워지지 않게)
  if (!dlg || !data || dlg.kind === 'bdayfx') { el.innerHTML = ''; return; }   // 생일 화면 중엔 아래 창 비움 (dlg 가 있어 다른 공지가 겹쳐 안 뜸)
  const k = dlg.kind; let body = '', cls = 'panel';
  if (k === 'lunch') { const o = el.querySelector('.n-lunch'), y = o ? o.scrollTop : 0; el.innerHTML = lunchPage(); el.firstChild.scrollTop = y; return; }
  if (k === 'room') {
    const m = maidOf(dlg.maid), x = m && roomOf(m, dlg.room);
    if (!x) { dlg = null; el.innerHTML = ''; return; }
    const r = recOf(m.name, x.room);
    body = '<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><span class="rno">' + esc(x.room) + '</span>' + (dlg.proxy ? '<span class="rec">' + esc(m.name) + ' 님 객실 · 관리자 대신 처리</span>' : '') + '</div>' +
      (linenOf(x) ? '<div class="linb">' + LINTXT + '</div>' : '') +
      (h => h ? '<div class="info">' + h + '</div>' : '')((tg => tg ? '<div class="tags">' + tg + '</div>' : '')(tagsHtml(x, true)) + (nt => nt ? '<div class="nt">' + nt + '</div>' : '')(ntHtml(String(x.note || '').replace(/( · )?퇴실 유무 문의 요망/, ''))) + (memoLin(x) ? '<div class="mm">메모 · ' + esc(memoLin(x)) + '</div>' : ''));
    const memoBox = '<textarea id="memo" maxlength="300" placeholder="객실 특이사항 메모 (선택) · 본인 메모나 관리자에게 전달할 내용">' + esc(dlg.memo || '') + '</textarea><p class="hint">' + (r ? '' : '메모는 아래 완료 버튼을 누를 때 같이 저장돼요. ') + '객실 하자·악취 등 접수는 지금처럼 카톡·전화로 해 주세요.</p>';
    if (r && !dlg.edit) {
      body += '<h3>자가인스펙션 확인 · 정비 완료</h3><p class="rec">' + (isAdm ? '<b>' + hm(r.at) + '</b> · ' : '') + esc(r.maid) + (r.proxy ? ' (관리자 대신)' : '') + (r.issues.length ? ' · 이상: <b>' + esc(r.issues.join(', ')) + '</b>' : ' · 4개 항목 모두 확인') + (r.memo ? '<br>메모: ' + esc(r.memo) : '') + '</p>' +
        '<div class="acts"><button data-x="1">닫기</button><button data-act="redo">' + (r.memo ? '메모 수정' : '메모 남기기') + '</button><button class="danger" data-act="undo">완료 취소</button></div>' +
        (isAdm ? '<button class="sub rinfo" data-act="rinfo">표시·시간 바꾸기</button>' : '');
    } else if (r) {
      body += '<h3>객실 메모</h3>' + memoBox + '<button class="big" data-act="memosave">메모 저장</button><div class="acts"><button data-act="back">← 돌아가기</button></div>';
    } else if (dutyShut(x) && !dlg.dutyOk) {   // 🛏 완료 단추를 바로 안 줌. 사무실이 단추를 잊었을 때를 위해 한 번 더 묻고 엶
      body = '<div style="display:flex"><span class="rno">' + esc(x.room) + '</span></div><div class="dutyb big"><span class="vi">⛔</span><span class="vt"><b>들어가지 마세요</b>직원 투숙 중 (' + esc(dutyOf(x).k) + '). 사무실에서 퇴실을 확인하면 휴대폰이 울려요</span></div>' +
        '<div class="acts"><button data-x="1">닫기</button><button class="sub" data-act="dutyok">퇴실 확인받음</button></div>' + (isAdm ? '<button class="sub rinfo" data-act="rinfo">표시·시간 바꾸기</button>' : '');
    } else {
      body += '<h3>자가인스펙션</h3><div class="chk">' + ITEMS.map(i => '<div class="it"><b>' + esc(i.key) + '</b><span>' + esc(i.detail) + '</span></div>').join('') + '</div>' + memoBox +
        '<button class="big" data-act="allok">4개 항목 모두 확인 · 정비 완료</button>' +
        '<div class="acts"><button data-x="1">닫기</button><button class="sub" data-act="swap">객실 교환</button><button class="sub red" data-act="rm">객실 제거</button></div>' +
        (isAdm ? '<button class="sub rinfo" data-act="rinfo">표시·시간 바꾸기</button>' : '');
    }
  } else if (k === 'notice') {
    const n = dlg.n; cls = 'panel npanel';
    body = (dlg.must ? '<span class="badge">오늘 꼭 확인할 공지</span>' : '') + '<h3>' + esc(n.title) + '</h3>' + (n.body ? '<div class="body">' + esc(n.body) + '</div>' : '') + posterHtml(n) +
      (isAdm ? '<div class="ackbar"><div class="acts"><button data-x="1">닫기</button></div></div>'
        : acked(n, me) ? '<div class="ackbar"><p class="rec">' + (ackAt(n, me) > 1 ? hm(ackAt(n, me)) + '에 ' : '') + (n.sign ? '서명했어요.' : '확인했어요.') + '</p><div class="acts"><button data-x="1">닫기</button></div></div>'
        // ✍️ 12/13 허브 「서명 받기」 알림 (공지 'hub-sign-…', sign = 요청 id): 확인 대신 서명 화면으로 — 서명하면 그 화면이 이 휴대폰 확인 표시를 남김 → 다시 안 뜸
        : n.sign ? '<div class="ackbar"><a class="big" href="/hub/sign/go.html?id=' + encodeURIComponent(n.sign) + '&n=' + encodeURIComponent(me || '') + '&from=rm" style="background:var(--navy);display:flex;align-items:center;justify-content:center;text-decoration:none;color:#fff">✍️ 서명하러 가기</a><div class="acts"><button data-x="1">나중에</button></div></div>'
        : '<div class="ackbar"><button class="big" data-act="ack" style="background:var(--navy)">확인했어요</button>' + (dlg.must ? '' : '<div class="acts"><button data-x="1">나중에</button></div>') + '</div>');
  }
  else if (k === 'notifguide') body = notifGuideHtml();
  else if (k === 'pushchk') body = pushChkHtml();
  else if (k === 'floors') { body = FL.sheet(floorsDoc, me, esc); cls = 'panel flpanel'; }
  else if (k === 'nlist') {
    const list = isAdm ? (data.notices || []) : myNotices(me);
    body = '<h3>공지</h3><div class="nlist" style="display:flex;flex-direction:column;gap:8px">' + list.map((n, i) => '<button class="n" data-open="' + i + '"><span><b>' + esc(n.title) + '</b><br><small>' + esc(n.from || '') + (n.to && n.to !== n.from ? ' ~ ' + esc(n.to) : '') + '</small></span>' +
      (isAdm ? '' : acked(n, me) ? '<span class="ok">확인함</span>' : '<span class="no">미확인</span>') + '</button>').join('') + '</div><div class="acts"><button data-x="1">닫기</button></div>';
  } else if (k === 'claim') {
    const lb = dlg.label || dlg.name, tm = lb !== dlg.name;
    body = '<h3>' + esc(lb) + ' 님이 맞나요?</h3><p>이 휴대폰에서는 다음부터 <b style="color:var(--ink)">' + esc(lb) + '</b> 님 화면으로 바로 열려요.' + (tm ? ' 두 분 객실이 한 화면에 함께 나오고, 어느 분이 눌러도 돼요.' : '') + ' 잘못 고르면 관리자에게 말씀해 주세요.</p>' + errP() + btns('아니요', '네, 맞아요', true);
  } else if (k === 'login') {
    const sel = dlg.who || 0;
    body = '<h3>관리자 로그인</h3>' + (!isAdm && me ? '<p>관리자 모드를 끄면 이 휴대폰은 이름을 다시 골라야 해요. (메이드 휴대폰 등록 해제와 같아요)</p>' : '<p>처음 한 번만 로그인하면 이 기기에서는 계속 관리자로 열려요.</p>') +
      '<div class="seg2">' + ADMINS.map((a, i) => '<button data-who="' + i + '" aria-pressed="' + (sel === i) + '">' + esc(a.label) + '</button>').join('') + '</div>' +
      '<label class="field">비밀번호<input id="apw" type="password" autocomplete="current-password" value="' + esc(dlg.pw || '') + '"></label>' + errP() + btns('취소', '로그인', !!dlg.pw);
  } else if (k === 'releaseall') {
    body = '<h3>휴대폰 등록을 모두 해제할까요?</h3><p>새 앱에 등록된 휴대폰 ' + (data.devices || []).length + '대가 모두 해제돼요. 메이드분들은 다음에 열 때 본인 이름을 다시 골라요. 정비 기록은 그대로 남아요.</p>' + btns('취소', '전체 해제', true, 'danger');
  } else if (k === 'teams') {
    body = '<h3>2인 1조 설정</h3><p>한 줄에 한 조, 두 분 이름을 띄어 쓰거나 쉼표로 적어 주세요. 오늘 배정 명단의 이름과 똑같아야 해요. 비우고 저장하면 조가 없어져요.</p>' +
      '<textarea id="teamstxt" rows="4" style="width:100%;font:600 16px var(--f-body);padding:10px;border-radius:10px;border:1.5px solid var(--line)">' + esc(dlg.txt) + '</textarea>' + errP() + btns('취소', '저장', true);
  } else if (k === 'release') {
    body = '<h3>' + esc(dlg.name) + ' 님 휴대폰 등록을 해제할까요?</h3><p>그 휴대폰은 다음에 열 때 이름 고르기 화면이 나와요. 기록은 그대로 남아요.</p>' + btns('취소', '해제', true, 'danger');
  } else if (k === 'addroom') {
    const ok = /^\d{3,4}$/.test(dlg.no || '');
    body = '<h3>' + (dlg.proxy ? esc(dlg.maid) + ' 님 ' : '') + '추가할 객실 호수를 입력해 주세요</h3><input id="roomno" class="roomin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" value="' + esc(dlg.no || '') + '">' +
      (dlg.proxy ? '<h4 class="ih">표시·시간 (필요할 때만)</h4>' + infoForm(dlg) : '') + errP() + btns('취소', ok ? esc(dlg.no) + '호 추가' : '추가', ok);
  } else if (k === 'rinfo') {
    body = '<h3>' + esc(dlg.room) + '호 표시 바꾸기</h3><p>표시·시간·안내를 고르면 ' + esc(dlg.maid) + ' 님 화면에도 바로 바뀌어요.</p>' + infoForm(dlg) + errP() + btns('취소', '저장', true);
  } else if (k === 'rmroom') {
    if (dlg.proxy) body = '<h3>해당 객실을 제거하시겠습니까?</h3><p>' + esc(dlg.room) + '호 · 정비 대상에 제외됩니다.</p>' + errP() + btns('취소', '제거', true, 'danger');
    else body = '<h3>' + esc(dlg.room) + '호를 제외할까요?</h3><div class="warnbox"><b>' + esc(dlg.room) + ' 객실을 제외하면 아무도 정비하지 않습니다.</b><br>프런트나 관리자 지시가 있었나요?</div><p>맞으면 아래에 <b>' + esc(dlg.room) + '</b>을(를) 직접 입력해 주세요.</p>' +
      '<input id="rmtyped" class="roomin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" value="' + esc(dlg.typed || '') + '">' + errP() + btns('취소', '제외', String(dlg.typed || '') === dlg.room, 'danger');
  } else if (k === 'swap') {
    if (!dlg.pv) body = '<h3>' + (dlg.proxy ? esc(dlg.maid) + ' 님 ' : '내 ') + esc(dlg.room) + '호와 바꿀 객실</h3><p>상대 메이드분과 이야기한 뒤, 받아 올 객실 번호를 입력해 주세요.</p>' +
      '<input id="swapno" class="roomin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" value="' + esc(dlg.no || '') + '">' + errP() + btns('취소', '다음', /^\d{3,4}$/.test(dlg.no || ''));
    else { const pv = dlg.pv, dw = W(pv.mine) !== W(pv.other);
      body = '<h3>' + esc(pv.owner) + ' 님과 객실을 바꿀까요?</h3><div class="swapline"><span>' + esc(pv.mine) + '<small>' + (dlg.proxy ? esc(dlg.maid) + ' 님' : '내 객실') + '</small></span><span>↔</span><span>' + esc(pv.other) + '<small>' + esc(pv.owner) + ' 님</small></span></div>' +
        (dw ? '<div class="warnbox"><b>실 수가 달라져요.</b> 로얄 객실(3001·3002·3101·3102)은 2실로 계산돼요.</div>' : '') +
        '<p class="hint">바꾸면 두 분 화면이 바로 바뀌고, ' + esc(pv.owner) + ' 님 화면에도 알림이 떠요. 시간·단체 표시는 객실을 따라가요.</p>' + errP() + btns('취소', '교환하기', true); }
  } else if (k === 'upload') body = upBody();
  else if (k === 'verify') body = vfBody();
  else if (/^key/.test(k)) { body = keyDlgBody(); if (!body) { dlg = null; el.innerHTML = ''; return; } }
  else if (/^clk/.test(k)) { body = CK.dlgBody(); if (!body) { dlg = null; el.innerHTML = ''; return; } }
  else if (k === 'proxyask') body = '<h3>' + esc(dlg.maid) + ' 님 대신 처리할까요?</h3><p>' + esc(dlg.room) + '호 · 기록에 "관리자 대신"이 표시돼요.</p>' + btns('취소', '대신 처리', true) +
    '<button class="sub rinfo" data-act="rinfo">표시·시간 바꾸기</button>';
  el.innerHTML = '<div class="scrim"' + (k === 'notice' && dlg.must ? '' : ' data-x="1"') + '><div class="' + cls + '">' + body + '</div></div>';
}
function closeDlg() {
  if (dlg && dlg.kind === 'mywork') { if (MW.back()) return; dlg = null; drawDlg(); MW.closed(); return; }
  if (dlg && dlg.kind === 'myoff') { if (OFF.back()) return; dlg = null; drawDlg(); OFF.closed(); return; }
  if (dlg && dlg.kind === 'lost') { if (LF.back()) return; LF.closed(); dlg = null; drawDlg(); return; }
  const wasN = dlg && dlg.kind === 'notice'; if (wasN) seenPopup[dlg.n.id] = 1; dlg = null; drawDlg(); if (wasN) maybePopup(); }
function failDlg(e) { busy = false; if (dlg) { dlg.err = e && e.message ? e.message.replace(/^Error:\s*/, '') : errText(e); drawDlg(); } }

// ---------- 입력
document.addEventListener('input', e => {
  if (!dlg) return;
  const id = e.target.id, digits = v => v.replace(/[^0-9]/g, '').slice(0, 4);
  if (id === 'memo') dlg.memo = e.target.value;
  if (id === 'inote') dlg.note = e.target.value;
  if (id === 'keyetc') dlg.etc = e.target.value;
  if (id === 'apw') { dlg.pw = e.target.value; const g = document.querySelector('.panel [data-do]'); if (g && !busy) g.disabled = !dlg.pw; }
  if (id === 'roomno' || id === 'rmtyped' || id === 'swapno') {
    const v = digits(e.target.value); if (v !== e.target.value) e.target.value = v; dlg.err = '';
    const g = document.querySelector('.panel [data-do]');
    if (id === 'roomno') { dlg.no = v; if (g && !busy) { g.disabled = !/^\d{3,4}$/.test(v); g.textContent = /^\d{3,4}$/.test(v) ? v + '호 추가' : '추가'; } }
    if (id === 'rmtyped') { dlg.typed = v; if (g && !busy) g.disabled = v !== dlg.room; }
    if (id === 'swapno') { dlg.no = v; if (g && !busy) g.disabled = !/^\d{3,4}$/.test(v); }
    if (id === 'teamstxt') dlg.txt = v;
  }
});
document.addEventListener('change', e => { if (!dlg) return; const id = e.target.id; if (id === 'iafter') dlg.after = e.target.value; if (id === 'idue') dlg.due = e.target.value; if (id === 'iafter' || id === 'idue') { dlg.err = ''; } });
document.addEventListener('keydown', e => { if (dlg && e.key === 'Enter' && /^(login|addroom|rmroom|swap)$/.test(dlg.kind)) { e.preventDefault(); const g = document.querySelector('.panel [data-do]'); if (g && !g.disabled) g.click(); } });

// ---------- 누르기
let armed = false;
function arm() { if (HUB) return; if (!armed) { try { history.pushState({ rm: 1, n: ((history.state && history.state.n) || 0) + 1 }, ''); armed = true; } catch (e) {} } }
// 1/2 소장님 「전부 한 칸만 뒤로가기로」: 관리자가 허브에서 눌러 들어왔을 때만 왼쪽 위 「‹ 뒤로」, 휴대폰 뒤로도 허브로 한 칸. 메이드가 앱으로 바로 연 것은 그대로
const HUBIN = (() => { try { if (window.parent !== window) return false; const r = document.referrer ? new URL(document.referrer) : null, same = r && r.origin === location.origin;
  if (same && /\/hub\//.test(r.pathname) && history.length > 1) sessionStorage.setItem('rm_hubin', '1'); else if (!same || r.pathname !== location.pathname) sessionStorage.removeItem('rm_hubin');
  return sessionStorage.getItem('rm_hubin') === '1'; } catch (e) { return false; } })();
if (HUB) {   // 허브 안에 끼운 화면: 허브 띠의 「‹ 뒤로」와 휴대폰 뒤로가 이 안의 작은 창 → 메이드 화면 → 허브 순서로 한 칸씩
  window.hubDepth = () => (dlg ? 1 : 0) + (isAdm && viewMaid ? 1 : 0);
  window.hubStep = () => { if (dlg) { if (!busy) closeDlg(); } else if (viewMaid) { viewMaid = null; render(); window.scrollTo(0, 0); } };
  try { new MutationObserver(() => { if (window.parent.Back) window.parent.Back.sync(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
}
function toHub(more) { let gone = false; window.addEventListener('pagehide', () => { gone = true; }, { once: true }); history.go(-(((history.state && history.state.n) || 0) + 1 + (more || 0))); setTimeout(() => { if (!gone && document.visibilityState === 'visible') location.replace('../hub/'); }, 1500); }
if (HUBIN) { const b = document.createElement('button'); b.className = 'hubin'; b.textContent = '‹ 뒤로'; b.onclick = e => { e.stopPropagation(); if (isAdm && viewMaid) { viewMaid = null; render(); window.scrollTo(0, 0); return; } toHub(); };
  b.style.cssText = 'flex:none;align-self:center;min-height:36px;padding:2px 14px 3px 10px;border:1px solid #D5DDE8;border-radius:99px;background:#fff;color:#1D3A6E;font:700 14px/1 inherit;font-family:inherit;cursor:pointer'; const t = document.querySelector('.top-row'); if (t) { t.prepend(b);
  // 🏠 허브 첫 화면으로 한 번에 (1/2): 허브가 나갈 때 적어 둔 칸 수(bk_out)만큼. 바로 전 화면이 첫 화면이면 안 보임
  let o = null; try { if (!history.state) sessionStorage.setItem('rm_home', sessionStorage.getItem('bk_out') || ''); o = JSON.parse(sessionStorage.getItem('rm_home')); } catch (e) {}
  if (o && o.lv > 0) { const m = document.createElement('button'); m.className = 'hubin'; m.title = '첫 화면으로'; m.setAttribute('aria-label', '첫 화면으로'); m.style.cssText = 'flex:none;align-self:center;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:1px solid #D5DDE8;border-radius:99px;background:#fff;color:#1D3A6E;cursor:pointer'; m.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.2 12 4.5l8 6.7"/><path d="M6.3 9.6V19h11.4V9.6"/><path d="M10 19v-5h4v5"/></svg>';
    m.onclick = e => { e.stopPropagation(); if (o.d === null) { location.replace('../hub/'); return; } toHub(o.d); }; b.after(m); }
  const h = t.querySelector('h1'); if (h) h.style.marginRight = 'auto'; } }
window.addEventListener('popstate', () => {   // 휴대폰 뒤로가기: 앱 안에서만 처리
  armed = false; arm();
  if (MV && MV.close()) return;   // 📱 메이드 화면 보기 창부터 닫음
  if (dlg) { if ((dlg.kind === 'notice' && dlg.must) || dlg.kind === 'bdayfx') return; if (!busy) closeDlg(); return; }
  if (isAdm && viewMaid) { viewMaid = null; render(); window.scrollTo(0, 0); return; }
  if (HUBIN) { toHub(); return; }
  toast('나가실 땐 휴대폰 홈 버튼(○)을 눌러 주세요');
});
document.addEventListener('click', e => {
  arm();
  const t = e.target, at = s => t.closest(s);
  if (at('[data-snd]')) { const on = !soundOn(); lsSet('rm_sound', on ? 'on' : 'off'); render(); toast(on ? '소리를 켰어요 🔊' : '소리를 껐어요 · 진동만 울려요'); if (on) play('stamp'); return; }
  if (at('[data-reload]')) { const u = new URL(location.href); u.searchParams.set('r', newVer || Date.now()); location.replace(u.href); return; }   // 11/18: 주소를 바꿔 열어야 휴대폰에 남은 옛 화면(10분 캐시)을 건너뜀
  if (at('[data-failx]')) { lsSet(failKey(), JSON.stringify(lsJson(failKey(), []).filter(f => f.date !== today))); update(); return; }
  const lfb = at('[data-lf]'); if (lfb) { LF.click(lfb.getAttribute('data-lf'), lfb); return; }   // 🧳 습득물 창
  if (at('[data-lostbtn]') && !isAdm && me) { LF.pick(); return; }
  if (at('#sheet')) { onSheet(t, at); return; }
  if (!data) return;
  if (!isAdm && me && CK.click(at, clkLast)) return;   // 🕘 출근 · 퇴근 버튼
  const pk = at('[data-pick]'); if (pk) { dlg = { kind: 'claim', name: pk.getAttribute('data-pick'), label: pk.getAttribute('data-label') || pk.getAttribute('data-pick') }; drawDlg(); return; }
  if (at('[data-floors]')) { dlg = { kind: 'floors' }; drawDlg(); const r = document.querySelector('.flpanel .flr.me'); if (r) r.scrollIntoView({ block: 'center' }); return; }   // 내 줄이 보이게
  if (at('[data-admin-in]')) { dlg = { kind: 'login', who: 0, pw: '' }; drawDlg(); return; }
  if (at('[data-admin-off]')) { S.signOut(); return; }
  const mv = at('[data-mview]'); if (mv && isAdm) { openMaidView(mv.getAttribute('data-mview')); return; }
  if (at('[data-staffopen]') && isAdm) { openStaff(); return; }
  const atb = at('[data-atab]'); if (atb && isAdm) { admTab = atb.getAttribute('data-atab'); try { localStorage.setItem('rm_admtab', admTab); } catch (e) {} viewMaid = null; render(); window.scrollTo(0, 0); return; }
  const mgs = at('[data-mgsort]'); if (mgs && isAdm) { mgSort = mgs.getAttribute('data-mgsort'); render(); return; }
  if (isAdm && RS.click(t)) return;
  if (at('[data-upload]')) { pickXlsx(); return; }
  if (at('[data-verify]')) { pickVerify(); return; }
  if (at('[data-release-all]')) { dlg = { kind: 'releaseall' }; drawDlg(); return; }
  if (at('[data-teams]')) { dlg = { kind: 'teams', txt: (teamPairs.length ? teamPairs : TEAM_DEFAULT).map(p => p.join(' ')).join('\n') }; drawDlg(); return; }
  const rl = at('[data-release]'); if (rl) { dlg = { kind: 'release', name: rl.getAttribute('data-release') }; drawDlg(); return; }
  const jp = at('[data-jump]'); if (jp) { const el = document.querySelector('[data-room="' + jp.getAttribute('data-jump') + '"]'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } return; }
  if (at('[data-swapok]')) { const seen = lsJson(swapKey(), []); swapNew().forEach(c => { if (seen.indexOf(c.id) < 0) seen.push(c.id); }); lsSet(swapKey(), JSON.stringify(seen.slice(-200))); render(); return; }
  if (at('[data-offtog]')) { offOpen = !document.querySelector('.offbox.open'); render(); return; }
  const rs = at('[data-restore]');
  if (rs && !busy) { const who = ownerOf(rs.getAttribute('data-restore')); if (!who) return; change('추가', who, rs.getAttribute('data-restore'), null, isAdm); say(rs.getAttribute('data-restore') + '호를 다시 넣었어요.'); return; }
  if (at('[data-inst-x]')) { instClosed = true; lsSet('rm_inst_hide', String(Date.now() + 7 * 864e5)); render(); return; }
  if (at('[data-inst]')) { location.href = INSTALL_URL; return; }
  if (at('[data-vent]')) { ventHidden[ventKey()] = 1; lsSet(ventKey(), '1'); render(); return; }
  if (at('[data-priook]')) { prioMine(shownM).forEach(y => lsSet(prioKey(y[0], y[1]) + '_ok', '1')); render(); return; }
  if (at('[data-lateok]')) { lateMine(shownM).filter(y => y[1].out).forEach(y => lsSet(lateKey(y[0], y[1]) + '_ok', '1')); render(); return; }
  if (at('[data-xwnok]')) { xwnMine(shownM).forEach(y => lsSet(xwnKey(y[0], y[1]) + '_ok', '1')); render(); return; }
  if (at('[data-notifbtn]')) { notifClick(); return; }
  if (at('[data-latenotif]')) { try { Notification.requestPermission().then(() => render()); } catch (e) {} return; }
  if (at('[data-dreq]') && !isAdm && me) { const m = data.maids[0]; if (m) DR.check(m); return; }
  if (at('[data-addroom]')) { if (isAdm && viewMaid) dlg = { kind: 'addroom', maid: viewMaid, proxy: true, no: '' }; else if (!isAdm && me) dlg = { kind: 'addroom', maid: addTarget(), no: '' }; drawDlg(); const f = $('#roomno'); if (f) f.focus(); return; }
  if (at('[data-nlist]')) { dlg = { kind: 'nlist' }; drawDlg(); return; }
  if (at('[data-lunch]')) { dlg = { kind: 'lunch' }; drawDlg(); return; }
  if (at('[data-back]')) { viewMaid = null; render(); window.scrollTo(0, 0); return; }
  const vw = at('[data-view]'); if (vw) { viewMaid = vw.getAttribute('data-view'); render(); window.scrollTo(0, 0); return; }
  if (keyClick(at)) return;
  const rm = at('[data-room]');
  if (rm && isAdm && viewMaid && at('[data-tinfo]')) {   // 11/25: 시간 글자 → 바로 '표시·시간 바꾸기'
    const room = rm.getAttribute('data-room'), ow = ownerOf(room), m = maidOf(ow), x = m && roomOf(m, room);
    if (x) { dlg = { kind: 'rinfo', maid: ow, room, tags: PICK.filter(k => x.tags.some(t => tagKey(t) === k)), after: x.after || '', due: x.due || '', note: infoDocs[x.room] ? x.note : noteRest(x) }; drawDlg(); return; }
  }
  if (rm) {
    const room = rm.getAttribute('data-room');
    if (isAdm && viewMaid) { const ow = ownerOf(room); dlg = recOf(ow, room) ? { kind: 'room', maid: ow, room, proxy: true } : { kind: 'proxyask', maid: ow, room }; drawDlg(); return; }
    if (!isAdm && me) {
      // 🕘 출근 전이면 「출근부터」 (12/9) → 🔑 이 층 키를 아직 안 알렸으면 먼저 묻고, 답하면 바로 객실 창으로
      if (!recOf(ownerOf(room), room) && CK.blocks(ownerOf(room))) { CK.need(ownerOf(room), room); return; }
      openRoom(room);
    }
  }
});
// 11/26 오류 보고: 입력칸에서 글자를 드래그하다 바깥(어두운 배경)에서 손을 떼면 click 이 배경으로 가서 창이 닫혔음
//   → 배경(scrim)은 누르기 시작한 곳도 배경일 때만 닫음
let downOnScrim = false;
document.addEventListener('pointerdown', e => { downOnScrim = !!(e.target && e.target.classList && e.target.classList.contains('scrim')); }, true);
function onSheet(t, at) {
  if (busy) return;
  if (t.getAttribute('data-x') === '1') { if (t.classList.contains('scrim') && !downOnScrim) return; closeDlg(); return; }
  if (at('[data-pushagain]')) { pushCheck(true); return; }   // 🔎 알림 점검 창
  if (!isAdm && me && CK.click(at, clkLast)) return;   // 🕘 출퇴근 창
  const wh = at('[data-who]'); if (wh && dlg && dlg.kind === 'login') { const pw = $('#apw'); dlg.pw = pw ? pw.value : ''; dlg.who = Number(wh.getAttribute('data-who')); drawDlg(); return; }
  const ud = at('[data-update]'); if (ud && dlg && dlg.kind === 'upload') { dlg.date = ud.getAttribute('data-update'); if (dlg.buf) upBuild(); else drawDlg(); return; }
  const op = at('[data-open]'); if (op) { const list = isAdm ? (data.notices || []) : myNotices(me); openNotice(list[Number(op.getAttribute('data-open'))], false); return; }
  const sy = at('[data-tag]'); if (sy && dlg) { const nt = $('#inote'); if (nt) dlg.note = nt.value; const t = sy.getAttribute('data-tag'), l = (dlg.tags || []).slice(), j = l.indexOf(t); if (j >= 0) l.splice(j, 1); else l.push(t); dlg.tags = l; drawDlg(); return; }
  const a = at('[data-act]'), act = a && a.getAttribute('data-act');
  if (dlg && act === 'rinfo' && isAdm && (dlg.kind === 'room' || dlg.kind === 'proxyask')) {
    const m = maidOf(dlg.maid), x = m && roomOf(m, dlg.room); if (!x) return;
    dlg = { kind: 'rinfo', maid: dlg.maid, room: dlg.room, tags: PICK.filter(k => x.tags.some(t => tagKey(t) === k)), after: x.after || '', due: x.due || '', note: infoDocs[x.room] ? x.note : noteRest(x) };
    drawDlg(); return;
  }
  if (dlg && dlg.kind === 'room' && act) {
    const who = dlg.maid, room = dlg.room, px = !!dlg.proxy, mm = $('#memo'); if (mm) dlg.memo = mm.value;
    const memo = String(dlg.memo || '').trim();
    if (act === 'dutyok') { dlg.dutyOk = true; drawDlg(); return; }
    if (act === 'allok') { dlg = null; drawDlg(); save(who, room, { done: true, issues: [], memo }, px); return; }
    if (act === 'back') { dlg.edit = false; drawDlg(); return; }
    if (act === 'redo') { dlg.edit = true; dlg.memo = recOf(who, room) && recOf(who, room).memo || ''; drawDlg(); const ta = $('#memo'); if (ta) ta.focus(); return; }
    if (act === 'memosave') { const keep = (recOf(who, room) && recOf(who, room).issues || []).slice(); dlg = null; drawDlg(); save(who, room, { done: true, issues: keep, memo }, px); return; }
    if (act === 'undo') { dlg = null; drawDlg(); save(who, room, { done: false, issues: [], memo: '' }, px); return; }
    if (act === 'rm') { dlg = { kind: 'rmroom', maid: who, room, proxy: px, typed: '' }; drawDlg(); const f = $('#rmtyped'); if (f) f.focus(); return; }
    if (act === 'swap') { dlg = { kind: 'swap', maid: who, room, proxy: px, no: '' }; drawDlg(); const f = $('#swapno'); if (f) f.focus(); return; }
  }
  if (dlg && /^key/.test(dlg.kind) && keyClick(at)) return;
  if (dlg && dlg.kind === 'notice' && act === 'ack') { const n = dlg.n; ack(n); closeDlg(); render(); return; }
  const go = at('[data-do]'); if (!go || go.disabled || !dlg) return;
  const d0 = dlg;
  if (d0.kind === 'claim') {
    busy = true; drawDlg();
    withTimeout(S.set('devices/' + user.uid, { name: d0.name, date: today, at: S.SERVER_TIME }), 15000, '인터넷 연결을 확인하고 다시 눌러 주세요.')
      .then(() => { busy = false; dlg = null; drawDlg(); window.scrollTo(0, 0); })
      .catch(e => failDlg(String(e && e.code) === 'permission-denied' ? new Error('등록하지 못했어요. 오늘 배정 명단에 있는 이름인지 확인해 주세요.') : e));
    return;
  }
  if (d0.kind === 'login') {
    const pw = $('#apw') ? $('#apw').value : d0.pw; busy = true; drawDlg();
    S.signInEmail(ADMINS[d0.who || 0].email, pw).then(() => { busy = false; dlg = null; drawDlg(); window.scrollTo(0, 0); }).catch(e => { busy = false; d0.pw = ''; d0.err = errText(e); drawDlg(); });
    return;
  }
  if (d0.kind === 'upload') { if (d0.res) upSend(d0); return; }
  if (d0.kind === 'releaseall') { const list = (data.devices || []).slice(); dlg = null; drawDlg(); Promise.all(list.map(x => S.del('devices/' + x.uid))).then(() => say('휴대폰 등록을 모두 해제했어요.')).catch(e => say(errText(e))); return; }
  if (d0.kind === 'teams') {
    const t = $('#teamstxt') ? $('#teamstxt').value : d0.txt, pairs = [], mate = {}, bad = [];
    String(t).split(/\n/).map(l => l.trim()).filter(l => l).forEach(l => {
      const ns = l.split(/[\s,·/]+/).filter(x => x);
      if (ns.length !== 2 || ns[0] === ns[1] || mate[ns[0]] || mate[ns[1]] || ns.some(n => n.length > 20)) { bad.push(l); return; }
      pairs.push(ns); mate[ns[0]] = ns[1]; mate[ns[1]] = ns[0];
    });
    if (bad.length) { d0.txt = t; d0.err = '이 줄을 확인해 주세요: ' + bad.join(' / '); drawDlg(); return; }
    busy = true; drawDlg();
    withTimeout(S.set('meta/teams', { pairs: pairs.map(p => p.join(',')), mate, at: S.SERVER_TIME }), 15000, '인터넷 연결을 확인하고 다시 눌러 주세요.')
      .then(() => { busy = false; dlg = null; drawDlg(); say('2인 1조를 저장했어요.'); }).catch(e => { busy = false; d0.txt = t; d0.err = errText(e); drawDlg(); });
    return;
  }
  if (d0.kind === 'release') { const list = (data.devices || []).filter(x => x.name === d0.name); dlg = null; drawDlg(); Promise.all(list.map(x => S.del('devices/' + x.uid))).then(() => say(d0.name + ' 님 휴대폰 등록을 해제했어요.')).catch(e => say(errText(e))); return; }
  if (d0.kind === 'rinfo') {
    const nt = $('#inote'); if (nt) d0.note = nt.value;
    const i = infoOfForm(d0), bad = infoBad(i); if (bad) { d0.err = bad; drawDlg(); return; }
    busy = true; drawDlg();
    withTimeout(saveInfo(d0.room, i), 15000, '인터넷 연결을 확인하고 다시 눌러 주세요.').then(() => { busy = false; dlg = null; drawDlg(); say(d0.room + '호 표시를 바꿨어요.'); }).catch(failDlg);
    return;
  }
  if (d0.kind === 'addroom') {
    const nt = $('#inote'); if (nt) d0.note = nt.value;
    const ai = d0.proxy ? infoOfForm(d0) : null, abad = ai && infoBad(ai); if (abad) { d0.err = abad; drawDlg(); return; }
    busy = true; drawDlg();
    doAdd(d0.maid, d0.no, !!d0.proxy).then(res => Promise.resolve(ai && !infoEmpty(ai) ? withTimeout(saveInfo(res.room, ai), 15000, res.room + '호는 추가됐지만 표시·시간이 저장되지 않았어요. 객실을 눌러 다시 해 주세요.') : null).then(() => res)).then(res => { busy = false; dlg = null; drawDlg(); say(res.room + '호를 추가했어요.' + (res.dup ? (d0.proxy ? ' (' + res.dup + ' 님 배정과 겹침)' : ' 다른 분 배정과 겹치는 객실이라 관리자가 확인해요.') : '')); }).catch(failDlg);
    return;
  }
  if (d0.kind === 'rmroom') {
    if (!d0.proxy && String(d0.typed || '') !== d0.room) { d0.err = '객실 번호가 맞지 않아요. ' + d0.room + '을(를) 그대로 입력해 주세요.'; drawDlg(); return; }
    if (recOf(d0.maid, d0.room)) { d0.err = '완료된 객실이에요. 먼저 완료 취소를 해 주세요.'; drawDlg(); return; }
    dlg = null; drawDlg(); change('제외', d0.maid, d0.room, null, !!d0.proxy); say(d0.room + '호를 정비 대상에서 제외했어요.');
    return;
  }
  if (d0.kind === 'swap') {
    busy = true; drawDlg();
    if (!d0.pv) { swapCheck(d0.maid, d0.room, d0.no).then(pv => { busy = false; if (dlg === d0) { d0.pv = pv; drawDlg(); } }).catch(failDlg); return; }
    swapCheck(d0.maid, d0.room, d0.pv.other).then(c => {
      busy = false;
      if (c.owner !== d0.pv.owner) { d0.err = c.other + '호 담당이 ' + c.owner + ' 님으로 바뀌었어요. 다시 확인해 주세요.'; d0.pv = null; drawDlg(); return; }
      dlg = null; drawDlg();
      change('교환', d0.maid, c.mine, { to: c.owner, toRoom: c.other }, !!d0.proxy);
      vibe(40); say(c.mine + '호 ↔ ' + c.other + '호 (' + c.owner + ' 님) 교환했어요.');
      setTimeout(() => { const el = document.querySelector('[data-room="' + c.other + '"]'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); } }, 120);
    }).catch(failDlg);
    return;
  }
  if (d0.kind === 'proxyask') { dlg = { kind: 'room', maid: d0.maid, room: d0.room, proxy: true }; drawDlg(); }
}

// =====================================================================
// 🔑 플로어키 서명 (2026-11-19) — 종이 「플로어 키 불출 대장」 대신
// 배정 층마다 한 줄 [A키][B키][안 가져가요]. 그 층 키를 알려야 그 층 객실 완료가 됨 (서명 누락 막기)
// 잘못 누르면 [바꾸기] (처음 · 바꾼 기록 둘 다 남음, 지우기 없음). 같은 층 같은 키를 다른 분이 이미 눌렀으면 경고
// 반납은 마지막 객실 완료 때 안내 문구만 (누를 것 없음) — 실제 반납 확인은 하우스키퍼 오후 대조(허브)
// 시작 날짜(meta/keys.from) 전이거나 꺼짐(on:false)이면 아무것도 안 보임
// =====================================================================
function keyOn() { return !isAdm && !!me && K.enabled(keyCfg, today); }
function keyLat() { return K.latest(keyDocs); }
function keyMine() { const mt = mateOf(me); return mt ? [me, mt] : [me]; }
function keyAns(f, lat) { lat = lat || keyLat(); const mt = mateOf(me); return lat[me + '|' + f] || (mt && lat[mt + '|' + f]) || null; }
function keyFloors() { const m = data && data.maids[0]; return m ? K.floorsOfRooms(m.rooms) : []; }
function keyMiss() { const lat = keyLat(); return keyFloors().filter(f => !keyAns(f, lat)); }
function keyOthers(f, lat) {
  const mine = keyMine();
  return ['A', 'B'].map(k => { const n = K.takenBy(lat, f, k, mine); return n.length ? k + '키 ' + n.join('·') + ' 님' : ''; }).filter(x => x).join(' / ');
}
// 11/20 사용자: 이미 다른 분이 가져간 키는 버튼 안에 이름 (보관함에서 빈 고리 찾는 일 줄이기). 누를 수는 있음 (짝과 같이 쓰는 경우)
function keyBtn(f, k, lat, big) {
  const n = K.takenBy(lat, f, k, keyMine()), lb = k + '키' + (big ? ' 가져감' : '');
  return n.length ? '<button class="ktaken" data-key="' + f + ':' + k + '">' + k + '키<small>' + esc(n.join('·')) + ' 님이 가져감</small></button>' : '<button data-key="' + f + ':' + k + '">' + lb + '</button>';
}
function keyBoth(f, lat) {
  const m = keyMine(); return K.takenBy(lat, f, 'A', m).length && K.takenBy(lat, f, 'B', m).length ? '<small class="kboth">A·B키 모두 나갔어요 · 가져간 분께 받으세요</small>' : '';
}
function keyTime(a) { return hm(a.clientAt || a.at); }
function keyBand(m, allDone) {   // 레포트가 주인공 → 키는 작게: 다 알리면 한 줄, 안 알린 층만 버튼 줄
  if (!keyOn()) return '';
  const fl = K.floorsOfRooms(m.rooms); if (!fl.length) return '';
  const lat = keyLat(), miss = fl.filter(f => !keyAns(f, lat));
  const view = '<button class="kview" data-keylist="1">현황</button>';
  const R = K.latestRet(keyRet);
  const chips = fl.filter(f => keyAns(f, lat)).map(f => { const a = keyAns(f, lat);
    // 정비 끝나면 받은 키 칸이 [반납했어요] 버튼으로 (누르는 건 선택 · 다시 누르면 취소). 실제 반납 확인은 하우스키퍼 대조
    if (allDone && a.key !== '없음') { const r = R[a.maid + '|' + f];
      return '<button class="kchip ret' + (r ? ' on' : '') + '" data-keyret="' + f + '">' + f + '층 ' + esc(K.KEY_LABEL[a.key] || a.key) + (r ? ' ✔ 반납 ' + keyTime(r) : ' · 반납했어요') + '</button>'; }
    return '<button class="kchip' + (a.key === '없음' ? ' no' : '') + '" data-keychg="' + f + '" aria-label="' + f + '층 키 바꾸기">' + f + '층 ' + esc(K.KEY_LABEL[a.key] || a.key) + '</button>'; }).join('');
  if (!miss.length && !allDone) return '<section class="n-key"><div><p>가져간 키</p><span>' + fl.map(f => { const a = keyAns(f, lat), no = a.key === '없음'; return '<button' + (no ? ' class="no"' : '') + ' data-keychg="' + f + '" aria-label="' + f + '층 ' + esc(K.KEY_LABEL[a.key] || a.key) + ', 누르면 바꾸기">' + f + (no ? '층 없음' : esc(a.key)) + '</button>'; }).join('') + '</span></div>' + view + '</section>';
  if (!miss.length) return '<section class="keyband done"><span class="kic">🔑</span><span class="kchips">' + chips + '</span>' + view + '</section>';
  const rows = miss.map(f => { const oth = keyOthers(f, lat);
    return '<div class="krow"><b class="kf">' + f + '층</b><span class="kbtns">' + keyBtn(f, 'A', lat) + keyBtn(f, 'B', lat) + '<button class="kno" data-keynone="' + f + '">안 가져가요</button></span>' +
      keyBoth(f, lat) + '</div>'; }).join('');
  return '<section class="keyband need"><div class="kh"><b>🔑 키 가져가셨나요?</b><small>눌러야 그 층 객실 완료돼요</small>' + view + '</div>' + rows +
    (chips ? '<div class="kchips">' + chips + '</div>' : '') + '</section>';
}
// 반납 안내 (마지막 객실 완료 때) — 받은 키만 적음, 키가 없으면 유실물 줄만. 문구는 허브에서 바꿀 수 있음 ({키} 자리에 '12층 A키')
const RET_KEY = '🔑 {키} 챙겨서 사무실에 반납해 주세요.', RET_LOST = '🧳 고객 유실물이 있으면 사무실에 같이 반납해 주세요.';
function keyGot() {   // 오늘 내가(짝 포함) 가져간 키 줄들 (층 순)
  const lat = keyLat(), mine = keyMine(), got = [];
  Object.keys(lat).forEach(k => { const d = lat[k]; if (mine.indexOf(d.maid) >= 0 && d.key !== '없음') got.push(d); });
  return got.sort((a, b) => a.floor - b.floor);
}
function retLines() {
  const got = keyGot();
  const c = keyCfg || {}, out = [];
  if (got.length) out.push(String(c.retText || RET_KEY).replace('{키}', got.map(d => d.floor + '층 ' + K.KEY_LABEL[d.key]).join(', ')));
  const lost = c.lostText == null ? RET_LOST : String(c.lostText);
  if (lost.trim()) out.push(lost);
  return out;
}
// ---------- 반납 블라인드 (2026-11-19 사용자 안): 마지막 객실 완료 → 정비 끝 카드 뒤 약 5초에 점점 흐려지며, 받은 키가 있으면 레포트를 흐리게 가리고 [키 반납했어요]를 크게
// [아직 일이 남았어요] = 30분 동안 걷음 (앱을 다시 열면 다시 뜸). 객실이 새로 생기면(남은 객실 > 0) 저절로 사라짐
let gatePeek = 0, gateT = 0;
function keyNotRet() { const R = K.latestRet(keyRet); return keyGot().filter(d => !R[d.maid + '|' + d.floor]); }
function gateHtml() {
  const c = keyCfg || {}, lost = (c.lostText == null ? RET_LOST : String(c.lostText)).replace(/^🧳\s*/u, ''), R = K.latestRet(keyRet), all = !keyNotRet().length;
  return '<h3>' + (all ? '키를 모두 반납했어요' : '키를 사무실에 반납해 주세요') + '</h3><p>' + (all ? '조심히 들어가세요.' : '실제로 반납한 뒤 눌러 주세요.') + '</p><div class="fin-ks">' +
    keyGot().map(d => { const r = R[d.maid + '|' + d.floor]; return '<div class="fin-k' + (r ? ' ok' : '') + '"><b>' + d.floor + '층 ' + esc(K.KEY_LABEL[d.key] || d.key) + '</b>' + (r ? '<em>' + NT.ic('ck') + '반납 ' + keyTime(r) + '</em>' : '<button data-gateone="' + d.floor + '">반납</button>') + '</div>'; }).join('') + '</div>' +
    (lost.trim() ? '<p class="fin-l">' + esc(lost) + '</p>' : '') + (all ? '<button class="fin-x" data-gateclose="1">레포트 보기</button>' : '<button class="fin-x" data-gatepeek="1">아직 일이 남았어요</button>');
}
function keyGate(allDone) {
  const need = keyOn() && allDone && keyNotRet().length > 0;
  const k = 'rm_alldone_' + today + '|' + me, gone = () => { FN.close(); document.body.classList.remove('gated'); };
  if (keyOn() && !allDone && me) { gatePeek = 0; lsSet(k, null); }   // 객실이 다시 남으면(완료 취소 · 추가) 처음으로 → 다시 다 끝내면 또 뜸
  if (!need) {
    if (allDone && (FN.busy() || FN.ending())) { document.body.classList.remove('gated'); return; }   // 불꽃 · 마지막 인사 중
    if (allDone && FN.sheetOn() && keyGot().length) { FN.finish(gateHtml(), 4000); document.body.classList.remove('gated'); return; }   // 마지막 키 반납 → 인사 뒤 닫힘
    gone(); return;
  }
  let since = Number(lsGet(k) || 0); if (!since) { since = Date.now(); lsSet(k, String(since)); }
  // 불꽃이 끝나면(누르면 바로) 같은 화면 아래에서 반납 칸이 올라옴. 불꽃이 없으면(앱을 다시 열었을 때) 1.2초 뒤
  if (FN.busy()) return;
  const wait = since + 1200 - Date.now();
  if (wait > 0) { clearTimeout(gateT); gateT = setTimeout(update, wait + 100); }
  if (!(wait <= 0 || FN.sheetOn()) || gatePeek >= Date.now() || (dlg && dlg.kind !== 'keyret')) { gone(); return; }
  const m = data.maids[0];
  FN.sheet({ n: totalUnits(m), name: esc(m.name), html: gateHtml() });
  document.body.classList.add('gated');
}
function keyRetOne(f) {
  const L = keyNotRet().filter(d => d.floor === f); if (!L.length) return;
  L.forEach(d => { S.add('days/' + today + '/keyret', { floor: d.floor, maid: d.maid, on: true, at: S.SERVER_TIME, clientAt: new Date(), uid: user.uid }).done
    .catch(e => { report('키 반납', d.floor + '층 ' + (e && e.code || '') + ' ' + (e && e.message || e)); say(d.floor + '층 반납 표시가 저장되지 않았어요. ' + errText(e)); }); });
  vibe(40); play('stamp'); update();
}
// ---------- 다음 근무 날 안내: 지난번(최근 7일 중 키를 가져간 마지막 날) [키 반납했어요]를 안 눌렀으면 맨 위에 한 번
let keyPast = null, keyPastAsked = '';
function keyPastKey() { return 'rm_keypast_' + today + '|' + me; }
async function scanKeyPast() {
  const nm = me, mine = keyMine(), from = (keyCfg && keyCfg.from) || today;
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, -i); if (d < from) break;
    let ks; try { ks = await S.getQuery('days/' + d + '/keys', [['maid', 'in', mine]]); } catch (e) { return; }
    const lat = K.latest(ks), got = Object.keys(lat).map(k => lat[k]).filter(x => x.key !== '없음');
    if (!ks.length) continue;
    if (!got.length) break;   // 그날은 키를 안 가져감 → 확인할 것 없음
    let rt = [], ck = [];
    try { [rt, ck] = await Promise.all([S.getQuery('days/' + d + '/keyret', [['maid', 'in', mine]]), S.getQuery('days/' + d + '/keychk', [])]); } catch (e) { return; }
    const R = K.latestRet(rt), C = K.latestChk(ck);
    const miss = got.filter(x => !R[x.maid + '|' + x.floor]);
    if (me !== nm) return;
    if (miss.length) {
      const inOffice = miss.every(x => (x.key === 'AB' ? ['A', 'B'] : [x.key]).every(k => C[x.floor] && C[x.floor][k] && C[x.floor][k].st === 'in'));
      keyPast = { day: d, keys: miss.map(x => x.floor + '층 ' + K.KEY_LABEL[x.key]).join(', '), soft: inOffice };
      update();
    }
    return;
  }
}
function keyPastHtml() {
  if (!keyOn()) return '';
  if (keyPastAsked !== today + me) { keyPastAsked = today + me; keyPast = null; scanKeyPast(); }
  if (!keyPast || lsGet(keyPastKey()) === '1') return '';
  const md = Number(keyPast.day.slice(5, 7)) + '/' + Number(keyPast.day.slice(8));
  return '<div class="band keypast"><b>🔑 ' + esc(me) + ' 님, 지난번(' + md + ') 키 반납 확인이 되지 않았어요</b>' +
    (keyPast.soft ? esc(keyPast.keys) + '는 사무실에 잘 들어왔는데 [키 반납했어요]를 안 누르셨어요. 오늘 퇴근할 때는 꼭 눌러 주세요.' : esc(keyPast.keys) + ' · 퇴근할 때 꼭 반납하고 [키 반납했어요]를 눌러 주세요.') +
    '<div class="acts" style="margin-top:8px"><button data-keypastx="1">확인했어요</button></div></div>';
}
function keyWrite(f, key, reason) {
  const r = S.add('days/' + today + '/keys', { floor: Number(f), maid: me, key, reason: String(reason || '').slice(0, 40), by: '본인', who: '', at: S.SERVER_TIME, clientAt: new Date(), uid: user.uid });
  r.done.catch(e => { report('키', f + '층 ' + (e && e.code || '') + ' ' + (e && e.message || e)); say(f + '층 키 기록이 저장되지 않았어요. ' + errText(e)); });
}
// 고른 키 저장 (여러 층 한 번에도). 다른 분이 같은 키를 이미 눌렀으면 먼저 확인 창
function keyPick(floors, key, reason, room, force) {
  const lat = keyLat(), mine = keyMine();
  const dups = key === '없음' ? [] : floors.map(f => ({ f, k: key, n: K.takenBy(lat, f, key, mine) })).filter(x => x.n.length);
  if (dups.length && !force) { dlg = { kind: 'keydup', floors, key, reason, room, dups }; drawDlg(); return; }
  floors.forEach(f => keyWrite(f, key, reason));
  vibe(25); play('stamp');
  say(floors.map(f => f + '층').join(' · ') + ' ' + K.KEY_LABEL[key] + (reason ? ' (' + reason + ')' : '') + ' 기록했어요.');
  if (room && !keyAns(K.floorOf(room)) && floors.indexOf(K.floorOf(room)) < 0) { dlg = { kind: 'keyneed', floor: K.floorOf(room), room }; drawDlg(); return; }
  dlg = room ? { kind: 'room', maid: ownerOf(room), room } : null; drawDlg(); update();
}
function keyReason(d) { return d.reason === '기타' ? ('기타' + (String(d.etc || '').trim() ? ': ' + String(d.etc).trim() : '')).slice(0, 40) : d.reason; }
function keyClick(at) {
  if (!keyOn()) return false;
  const g1 = at('[data-gateone]'); if (g1) { keyRetOne(Number(g1.getAttribute('data-gateone'))); return true; }
  if (at('[data-gateclose]')) { FN.close(); return true; }
  if (at('[data-gatepeek]')) { gatePeek = Date.now() + 30 * 60000; setTimeout(update, 30 * 60000 + 500); update(); toast('30분 뒤에 다시 알려 드릴게요'); return true; }
  if (at('[data-keypastx]')) { lsSet(keyPastKey(), '1'); update(); return true; }
  const room = dlg && dlg.room;
  const kb = at('[data-key]'); if (kb) { const [f, k] = kb.getAttribute('data-key').split(':'); keyPick([Number(f)], k, '', room); return true; }
  // 11/19 사용자: 안 가져가요는 이유 안 물음 → 바로 저장 (잘못 누르면 [바꾸기])
  const kn = at('[data-keynone]'); if (kn) { keyPick([Number(kn.getAttribute('data-keynone'))], '없음', '', room); return true; }
  const kc = at('[data-keychg]'); if (kc) { const f = Number(kc.getAttribute('data-keychg')), a = keyAns(f); if (!a) return true; dlg = { kind: 'keychg', floor: f, cur: a, pick: '', reason: '', etc: '' }; drawDlg(); return true; }
  const kr = at('[data-kreason]'); if (kr && dlg) { const e = $('#keyetc'); if (e) dlg.etc = e.value; dlg.reason = kr.getAttribute('data-kreason'); dlg.err = ''; drawDlg(); if (dlg.reason === '기타') { const t = $('#keyetc'); if (t) t.focus(); } return true; }
  const kp = at('[data-kpick]'); if (kp && dlg && dlg.kind === 'keychg') { dlg.pick = kp.getAttribute('data-kpick'); dlg.err = ''; drawDlg(); return true; }
  if (at('[data-kret]')) { dlg = null; drawDlg(); return true; }
  const kt = at('[data-keyret]'); if (kt) {
    const f = Number(kt.getAttribute('data-keyret')), a = keyAns(f); if (!a) return true;
    const r = K.latestRet(keyRet)[a.maid + '|' + f];
    const w = S.add('days/' + today + '/keyret', { floor: f, maid: a.maid, on: !r, at: S.SERVER_TIME, clientAt: new Date(), uid: user.uid });
    w.done.catch(e => { report('키 반납', f + '층 ' + (e && e.code || '') + ' ' + (e && e.message || e)); say(f + '층 반납 표시가 저장되지 않았어요. ' + errText(e)); });
    vibe(25); say(r ? f + '층 반납 표시를 취소했어요.' : f + '층 키 반납했어요. 수고하셨어요!'); return true;
  }
  if (at('[data-keylist]')) { dlg = { kind: 'keylist' }; drawDlg(); return true; }
  if (at('[data-kdo]') && dlg) {
    const d = dlg, e = $('#keyetc'); if (e) d.etc = e.value;
    if (d.kind === 'keynone') { if (!d.reason) { d.err = '이유를 하나 골라 주세요.'; drawDlg(); return true; } keyPick(d.floors, '없음', keyReason(d), d.room); return true; }
    if (d.kind === 'keychg') {
      if (!d.pick) { d.err = '바꿀 것을 골라 주세요.'; drawDlg(); return true; }
      keyPick([d.floor], d.pick, '', null); return true;
    }
    if (d.kind === 'keydup') { keyPick(d.floors, d.key, d.reason, d.room, true); return true; }
  }
  return false;
}
function keyReasonHtml(d) {
  return '<div class="kreasons">' + K.REASONS.map(r => '<button data-kreason="' + esc(r) + '" aria-pressed="' + (d.reason === r) + '">' + esc(r) + '</button>').join('') + '</div>' +
    (d.reason === '기타' ? '<input id="keyetc" class="kin" maxlength="30" placeholder="짧게 적어 주세요 (안 적어도 돼요)" value="' + esc(d.etc || '') + '">' : '');
}
function keyDlgBody() {
  const d = dlg, k = d.kind, lat = keyLat();
  const kbtn = '<button class="kok" data-kdo="1"' + '>';
  if (k === 'keyneed') {
    if (keyAns(d.floor, lat)) return '';
    const oth = keyOthers(d.floor, lat);
    return '<h3>🔑 ' + d.floor + '층 키를 먼저 알려 주세요</h3><p>' + esc(d.room) + '호를 완료하기 전에, 오늘 ' + d.floor + '층 키를 가져가셨는지 눌러 주세요.</p>' +
      keyBoth(d.floor, lat) +
      '<div class="kbig">' + keyBtn(d.floor, 'A', lat, 1) + keyBtn(d.floor, 'B', lat, 1) + '<button class="kno" data-keynone="' + d.floor + '">안 가져가요</button></div>' +
      '<div class="acts"><button data-x="1">닫기</button></div>';
  }
  if (k === 'keynone') return '<h3>' + d.floors.map(f => f + '층').join(' · ') + ' 키를 안 가져가셨나요?</h3><p>이유를 골라 주세요.</p>' + keyReasonHtml(d) +
    (d.reason === '다른 분 키' ? '<div class="kwho">' + d.floors.map(f => { const o = keyOthers(f, lat); return '<b>' + f + '층 키</b> ' + (o ? esc(o) + '이 가지고 있어요' : '아직 가져간 분이 없어요 (사무실에 있을 수 있어요)'); }).join('<br>') + '</div>' : '') + errP() +
    '<div class="acts"><button data-x="1">취소</button>' + kbtn.replace('kok', 'go') + '안 가져감으로 저장</button></div>';
  if (k === 'keychg') {
    const opts = [['A', 'A키'], ['B', 'B키'], ['AB', 'A·B 둘 다'], ['없음', '안 가져가요']];
    return '<h3>' + d.floor + '층 키 바꾸기</h3><p>지금 기록: <b style="color:var(--ink)">' + esc(K.KEY_LABEL[d.cur.key] || d.cur.key) + '</b>' + (d.cur.reason ? ' (' + esc(d.cur.reason) + ')' : '') + ' · ' + keyTime(d.cur) +
      '<br>바꾸면 처음 기록과 바꾼 기록이 둘 다 남아요.</p><div class="kbig k4">' + opts.map(o => '<button data-kpick="' + o[0] + '" aria-pressed="' + (d.pick === o[0]) + '"' + (d.cur.key === o[0] ? ' disabled' : '') + '>' + o[1] + '</button>').join('') + '</div>' +
      errP() + '<div class="acts"><button data-x="1">취소</button>' + kbtn.replace('kok', 'go') + '이렇게 바꾸기</button></div>';
  }
  if (k === 'keydup') return '<h3>잠깐요, 한 번 더 확인해 주세요</h3><div class="warnbox">' + d.dups.map(x => '<b>' + x.f + '층 ' + esc(K.KEY_LABEL[d.key]) + '</b>는 <b>' + esc(x.n.join(', ')) + '</b> 님이 이미 가져갔다고 했어요.').join('<br>') + '</div>' +
    '<p>손에 든 키 꼬리표를 다시 봐 주세요. 맞으면 그대로 저장해도 돼요 (관리자가 확인해요).</p><div class="acts"><button data-x="1">다시 고르기</button>' + kbtn.replace('kok', 'danger') + '그래도 저장</button></div>';
  if (k === 'keylist') {
    const L = K.ledger(lat, keyChk, keyRet), mf = keyFloors();
    const cell = x => x.st === 'in' || x.st === 'ret' ? '<span class="kin-o">사무실에 있음' + (x.st === 'ret' ? ' (반납 표시)' : '') + '</span>' : x.takers.length ? x.takers.map(t => '<b>' + esc(t.maid) + '</b> <small>' + keyTime(t) + '</small>').join('<br>') + (x.st === 'late' || x.st === 'nosign' ? ' <small class="kred">대조 때 없음</small>' : '') : '<span class="kno-o">—</span>';
    return '<h3>🔑 전체 키 현황</h3><p>지금 누가 어느 층 키를 가졌는지예요. 키를 잠시 빌릴 때 보세요. (내 층은 노란색)</p><div class="klist"><div class="kl kh2"><span>층</span><span>A키</span><span>B키</span></div>' +
      L.map(r => '<div class="kl' + (mf.indexOf(r.floor) >= 0 ? ' me' : '') + '"><span class="kf">' + r.floor + '층</span><span>' + cell(r.A) + '</span><span>' + cell(r.B) + '</span></div>').join('') +
      '</div><div class="acts"><button data-x="1">닫기</button></div>';
  }
  if (k === 'keyret') { const L = retLines(), got = keyGot().length;
    return '<h3>오늘 정비 끝! 퇴근 전에 확인해 주세요</h3><div class="kret">' + L.map(l => '<p>' + esc(l) + '</p>').join('') + '</div>' + (got ? '<p class="hint">반납하신 뒤 맨 위 키 칸의 <b>[반납했어요]</b>를 눌러 주시면 더 좋아요.</p>' : '') + '<button class="big" data-kret="1">확인</button>'; }
  return '';
}

// ---------- 룸메이드 명단 (2026-11-12, 직원 명단 staff — 관리자만): 화면 파일은 처음 열 때만 받음 (메이드 휴대폰은 안 받음)
function openStaff() {
  const go = () => window.StaffBook.open({ job: '룸메이드', title: '👥 룸메이드 명단', gradeHint: '예: S+20, S, A, B, 신규',
    api: { list: () => S.getQuery('staff', [['job', '==', '룸메이드']]).then(xs => xs.map(x => Object.assign({}, x.data, { id: x.id }))),
      save: (id, d) => { const o = {}; Object.keys(d).forEach(k => { if (k !== 'id' && d[k] !== undefined) o[k] = d[k]; }); o.at = S.SERVER_TIME; o.uid = user.uid; return S.set('staff/' + id, o); },
      del: id => S.del('staff/' + id),
      newId: () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) } });
  if (window.StaffBook) { go(); return; }
  const sc = document.createElement('script');
  sc.src = new URL('staff.js?v=' + APP_VER, import.meta.url).href;
  sc.onload = go; sc.onerror = () => say('명단 화면을 못 불러왔어요. 인터넷을 확인하고 다시 눌러 주세요.');
  document.head.appendChild(sc);
}
const VOC = setupVoc({ S, esc, say, today: () => today, update: () => update(), render: () => { if (isAdm && admTab === 'voc' && !viewMaid && !dlg) { const y = window.scrollY; render(); window.scrollTo(0, y); } }, isAdm: () => isAdm, who: () => (ADMINS.filter(a => isAdmUser(a, user))[0] || {}).label || '' });
const RS = setupSync({ S, esc, say, pick: PICK, report: (w, m) => report(w, m),
  data: () => data, info: () => infoDocs, chg: () => chgDocs,
  recs: () => Object.keys(recs).map(k => recs[k]).filter(r => r.status === '완료' || r.status === '이상'),
  change: (kind, maid, room) => change(kind, maid, room, null, true),
  engine: async () => { if (!engine) engine = await import(new URL('engine.js?v=' + APP_VER, import.meta.url).href); return engine; },
  isAdm: () => isAdm, who: () => (ADMINS.filter(a => isAdmUser(a, user))[0] || {}).label || '',
  render: () => { if (isAdm && data && admTab === 'link' && !viewMaid && !dlg) { const y = window.scrollY; render(); window.scrollTo(0, y); } } });
const leaveCall = makeLeaveApi(S, () => user && user.uid);   // 2026-11-18 연차 Firebase 전환 · 12/3 옛 Apps Script 연결(callOld) 지움
const LF = setupLost({ S, esc, me: () => me, uid: () => (user && user.uid) || '', today: () => today, dlg: () => dlg, setDlg: d => { dlg = d; }, closeDlg: () => { dlg = null; drawDlg(); },
  myRooms: () => { const m = data && data.maids && data.maids[0]; if (!m || isAdm) return []; return m.rooms.map((x, i) => { const r = recOf(x.own || m.name, x.room); return { room: x.room, i, at: r && (r.status === '완료' || r.status === '이상') ? Number(r.at) || 1 : 0 }; }); } });
const OFF = setupMyOff({ S, esc, lsGet, lsSet, me: () => me, mate: () => mateOf(me), pair: () => { const mt = mateOf(me); return (teamPairs.filter(p => p.indexOf(me) >= 0)[0] || [me, mt]).slice(); }, isAdm: () => isAdm, uid: () => (user && user.uid) || '',
  person: n => leaveCall('myPerson', [], n === me ? '' : n, me), dlg: () => dlg, setDlg: d => { dlg = d; arm(); }, redrawBar: () => update() });
const MW = setupMyWork({ esc, lsGet, lsSet, toast, vibe, call: (fn, a, as) => leaveCall(fn, a, as, me), watchOt: (pid, m, cb) => leaveCall.watchOt(pid, m, cb), me: () => me, mate: () => mateOf(me), pair: () => { const mt = mateOf(me); return (teamPairs.filter(p => p.indexOf(me) >= 0)[0] || [me, mt]).slice(); }, isAdm: () => isAdm, dlg: () => dlg, setDlg: d => { dlg = d; }, closeDlg: () => closeDlg() });

// =====================================================================
// 휴대폰 오류 자동 기록 → Firestore errors (관리자 화면 '📵 휴대폰 오류'). 같은 오류는 한 번, 한 번 열 때 최대 5건
// =====================================================================
const errSent = {};
let errCount = 0;
// 🔔 관리자 「휴대폰 등록 관리」에 보일 알림 연결 상태 (5분에 한 번만 읽음)
let pushDocs = null, pushAt = 0;
function loadPush() {
  if (!isAdm || Date.now() - pushAt < 5 * 60e3) return; pushAt = Date.now();
  S.getQuery('push_rm', []).then(L => { pushDocs = L.map(x => x.data); update(); }, e => console.warn('알림 등록 읽기 실패', e));
}
function report(where, msg) {
  try {
    const m = String(msg || '').slice(0, 500), k = where + '|' + m;
    if (!user || errSent[k] || errCount >= 5) return;
    errSent[k] = 1; errCount++;
    S.add('errors', { at: S.SERVER_TIME, day: today, uid: user.uid, name: me || (isAdm ? '관리자' : ''), ver: APP_VER, where: String(where).slice(0, 40), msg: m, ua: navigator.userAgent.slice(0, 200) })
      .done.catch(() => {});
  } catch (e) {}
}
window.addEventListener('error', e => report('화면', (e.message || '') + ' @' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || '')));
window.addEventListener('unhandledrejection', e => report('화면', 'promise: ' + (e.reason && (e.reason.message || e.reason) || '')));

// =====================================================================
// 시계: 날짜 바뀜 · 남은 시간 · 연결 상태 · 새 버전
// =====================================================================
setInterval(() => {
  if (user && seoulDate() !== today) { start(); return; }
  if (!dlg) render(); else drawSync();
  if (!dlg && !busy) HL.tick(today, missing());
}, 30000);
setInterval(() => { if (pendingCount() || dayCache) render(); if (user && !dlg && !busy) HL.tick(today, missing()); }, 3000);
window.addEventListener('online', update); window.addEventListener('offline', update);
// 새 버전 (11/26): 띠만 보여 주던 것 → 쉬는 순간 자동으로 새로 고침 (autoreload.js). 띠 · '새로 고침' 버튼은 그대로
// 안 바꾸는 때: 창(dlg) 열림 · 작업 중(busy) · 저장 대기 · 정비보고서 연결 창(?link — 폴더 허락이 풀릴 수 있음)
window.AutoReload.start({
  key: 'rm', cur: APP_VER, url: new URL('version.json', import.meta.url).href,
  safe: () => !LINK && !document.getElementById('mview') && !dlg && !busy && pendingCount() === 0,
  onNew: v => { if (v !== newVer) { newVer = v; update(); } }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (user && seoulDate() !== today) start(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.__rm = { ver: APP_VER, state: () => ({ me, isAdm, today, data, recs, pend, devState }) };   // 시험·점검용

// 체험용 가짜 store (2026-11-19, 🔑 플로어키 체험) — rm/app/store.js 와 같은 함수 이름. 진짜 Firebase 에 연결하지 않음
// 누른 기록은 이 휴대폰 창(sessionStorage)에만 남고, 실제 정비 레포트 · 허브에는 아무것도 안 감. 이름은 모두 예시
export const SERVER_TIME = { __server: 1 };
export const kind = 'demo';
const seoul = (t = Date.now()) => new Date(t + 9 * 3600e3);
const DAY = seoul().toISOString().slice(0, 10), YDAY = seoul(Date.now() - 864e5).toISOString().slice(0, 10);
const at = (h, m) => Date.parse(DAY + 'T' + ('0' + h).slice(-2) + ':' + ('0' + m).slice(-2) + ':00+09:00');
const room = r => ({ room: String(r), tags: [], note: '', due: '', after: '', memo: '' });
function seed() {
  const s = {};
  s['days/' + DAY] = { maids: ['체험 메이드', '예시 동료', '예시 메이드'] };
  s['days/' + DAY + '/plans/체험 메이드'] = { rooms: [1201, 1202, 1205, 1301, 1303].map(room) };
  s['days/' + DAY + '/plans/예시 동료'] = { rooms: [1203, 1204, 1206].map(room) };
  s['days/' + DAY + '/plans/예시 메이드'] = { rooms: [2501, 2502].map(room) };
  s['devices/demo'] = { name: '체험 메이드', date: DAY };
  // 11/25 🛏 더티 요청 체험: 아침 더티 배분에서 '예시 보조'가 체험 메이드 더티 3실 담당 → 10시 30분부터 버튼 켜짐
  s['sup/' + DAY] = { date: DAY, src: 'demo', plan: [{ d: DAY, m: '체험 메이드', w: '예시 보조', n: 3, r: '1201,1202,1205' }] };
  s['meta/keys'] = { from: YDAY, on: true };
  // 12/9 🛏 층별 담당 현황 체험: 허브 floors/current 모양 그대로 · 이름은 모두 예시 (체험 메이드 = 12층 A키)
  s['floors/current'] = {"period": "26.10.01 ~ 27.03.30", "fixed": [31, 30, 24, 23, 18, 4], "noB": [31, 30, 29, 28, 27], "rows": [{"f": 31, "a": "김서윤", "b": "", "linen": [], "use": ""}, {"f": 30, "a": "이하은", "b": "", "linen": [], "use": ""}, {"f": 29, "a": "박지민", "b": "", "linen": [], "use": ""}, {"f": 28, "a": "최수아", "b": "", "linen": [], "use": ""}, {"f": 27, "a": "정예린", "b": "", "linen": [], "use": ""}, {"f": 26, "a": "강다은", "b": "조소율", "linen": ["강다은", "조소율", "최수아"], "use": ""}, {"f": 25, "a": "예시 메이드", "b": "장민서", "linen": ["예시 메이드", "이하은", "임유나"], "use": ""}, {"f": 24, "a": "한가은", "b": "오나연", "linen": ["한가은", "오나연", "서지아"], "use": ""}, {"f": 23, "a": "신하린", "b": "권시은", "linen": ["신하린", "권시은"], "use": ""}, {"f": 22, "a": "황연우", "b": "안수빈", "linen": ["황연우", "안수빈", "김서윤"], "use": ""}, {"f": 21, "a": "송윤아", "b": "류서현", "linen": ["송윤아", "박지민", "류서현"], "use": ""}, {"f": 20, "a": "홍다인", "b": "김은채", "linen": ["홍다인", "김은채", "이도연"], "use": ""}, {"f": 19, "a": "박혜인", "b": "최아린", "linen": ["박혜인", "정보미", "최아린"], "use": ""}, {"f": 18, "a": "강세아", "b": "조지우", "linen": ["강세아", "조지우", "장민서"], "use": ""}, {"f": 17, "a": "임유나", "b": "최아린", "linen": [], "use": "남부지사"}, {"f": 16, "a": "윤예서", "b": "이도연", "linen": [], "use": "유니에스 사무실"}, {"f": 15, "a": "정보미", "b": "서지아", "linen": [], "use": "창고"}, {"f": 14, "a": "장미소", "b": "임은솔", "linen": [], "use": "창고"}, {"f": 13, "a": "한하율", "b": "오라희", "linen": ["한하율", "윤예서", "정예린", "오라희"], "use": ""}, {"f": 12, "a": "체험 메이드", "b": "예시 동료", "linen": ["체험 메이드", "예시 동료", "권가온"], "use": ""}, {"f": 11, "a": "황다솜", "b": "안해나", "linen": ["황다솜", "안해나", "임은솔"], "use": ""}, {"f": 10, "a": "송초롱", "b": "류새봄", "linen": ["송초롱", "홍이슬", "류새봄"], "use": ""}, {"f": 9, "a": "홍이슬", "b": "류새봄", "linen": [], "use": "린넨 배분 층"}, {"f": 8, "a": "김누리", "b": "권가온", "linen": ["김누리", "장미소", "이한별"], "use": ""}, {"f": 7, "a": "이한별", "b": "권시은", "linen": [], "use": "약품 창고"}, {"f": 6, "a": "박고운", "b": "최단비", "linen": ["박고운", "정봄이", "강하늘", "최단비"], "use": ""}, {"f": 5, "a": "정봄이", "b": "강하늘", "linen": [], "use": "아워홈"}, {"f": 4, "a": "김서윤", "b": "", "linen": [], "use": "사우나"}], "notes": ["린넨 배분장소는 9층 동일하게 적용 (린넨 배분장소는 변경 불가, 9층 고정)", "린넨실 관리는 실제 사용자가 관리 책임"], "notice": "1. 층 담당 (정) - 3개층 Down\n==   층 담당 (부) - 3개층 Up   = 일부 미적용\n※ 고정층이 있을 경우 건너뛰어서 4개층 이동\n\n2. 린넨실 배정 기준\n - 해당층 (정),(부)를 우선으로 구성\n - 각층 거주자는 3명을 넘지 않도록 함", "notice2": "· 고정층 31 · 30 · 24 · 23 · 18 · 4층 — 룸메이드 이동 없음\n· 27~31층은 객실 수가 적어 B키 미배정\n· 층 이동은 6개월 단위로 시행", "updated": "2026. 12. 7. 오후 3:20:00", "by": "소장"};
  // 어제 12층 A키를 가져가고 [키 반납 완료]를 안 누른 것으로 → 맨 위 '지난번 반납 확인' 안내 체험
  s['days/' + YDAY + '/keys/y1'] = { floor: 12, maid: '체험 메이드', key: 'A', reason: '', by: '본인', who: '', at: at(8, 30) - 864e5, clientAt: at(8, 30) - 864e5, uid: 'demo' };
  s['days/' + DAY + '/keys/d1'] = { floor: 12, maid: '예시 동료', key: 'A', reason: '', by: '본인', who: '', at: at(8, 31), clientAt: at(8, 31), uid: 'x' };
  s['days/' + DAY + '/keys/d2'] = { floor: 25, maid: '예시 메이드', key: 'AB', reason: '', by: '본인', who: '', at: at(8, 35), clientAt: at(8, 35), uid: 'y' };
  s['days/' + DAY + '/keychk/c1'] = { floor: 25, key: 'A', st: 'in', by: '하우스키퍼', at: at(12, 50), clientAt: at(12, 50) };
  return s;
}
const KEY = 'rm_demo3_' + DAY;   // 12/9: 층별 담당 체험 자료 추가 → 새 이름으로   // 11/25: 더티 요청 체험 자료 추가 → 새 이름으로 (예전 창 기록은 무시)
let D; try { D = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { D = null; }
if (!D) D = seed();
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
window.__demoReset = () => { try { sessionStorage.removeItem(KEY); Object.keys(localStorage).filter(k => k.indexOf('체험 메이드') >= 0).forEach(k => localStorage.removeItem(k)); } catch (e) {} location.reload(); };
const user = { uid: 'demo', anon: true, email: '' };
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const val = v => (v === SERVER_TIME ? Date.now() : v instanceof Date ? v.getTime() : Array.isArray(v) ? v.map(val) : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) : v);
const deep = (a, b) => { const o = isObj(a) ? Object.assign({}, a) : {}; Object.keys(b).forEach(k => { o[k] = isObj(b[k]) && isObj(o[k]) ? deep(o[k], b[k]) : b[k]; }); return o; };
const LS = [];
const fire = () => { keep(); setTimeout(() => LS.forEach(f => f()), 0); };
const match = (d, w) => w.every(([k, op, v]) => { const x = d[k]; return op === '==' ? x === v : op === '>=' ? x >= v : op === '>' ? x > v : op === 'in' ? v.includes(x) : op === 'array-contains' ? (x || []).includes(v) : true; });
const kids = c => Object.keys(D).filter(p => p.startsWith(c + '/') && p.split('/').length === c.split('/').length + 1);
const copy = x => JSON.parse(JSON.stringify(x));
export function onUser(cb) { setTimeout(() => cb(user), 0); return () => {}; }
export async function signInEmail() { throw Object.assign(new Error('체험 화면에서는 관리자 로그인이 안 돼요'), { code: 'demo' }); }
export async function signOut() {}
export async function signInAnon() {}
export async function idToken() { throw new Error('체험 화면에서는 안 돼요'); }
export async function pushToken() { return ''; }   // 🔔 서버 푸시 (12/18): 체험 화면은 등록 안 함
export async function get(p) { return D[p] ? copy(D[p]) : null; }
export async function getQuery(c, w) { return kids(c).filter(p => match(D[p], w || [])).map(p => ({ id: p.split('/').pop(), data: copy(D[p]) })); }
export async function count(c, w) { return kids(c).filter(p => match(D[p], w || [])).length; }
export async function set(p, d) { if (/^errors\//.test(p)) return; D[p] = val(d); fire(); }
export async function merge(p, d) { D[p] = deep(D[p], val(d)); fire(); }
export function add(c, d) { const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); set(c + '/' + id, d); return { id, done: Promise.resolve() }; }
export async function del(p) { delete D[p]; fire(); }
export function listenDoc(p, cb) { const f = () => cb(D[p] ? copy(D[p]) : null, { fromCache: false, pending: false }); setTimeout(f, 0); LS.push(f); return () => { const i = LS.indexOf(f); if (i >= 0) LS.splice(i, 1); }; }
export function listenQuery(c, w, cb) { const f = () => getQuery(c, w).then(r => cb(r.map(x => Object.assign(x, { pending: false })), { fromCache: false, pending: 0 })); f(); LS.push(f); return () => { const i = LS.indexOf(f); if (i >= 0) LS.splice(i, 1); }; }

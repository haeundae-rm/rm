// view/store.js — 📱 메이드 화면으로 보기 (2026-12-30 소장님 「메이드가 보는 그대로 보고 싶다」) 전용 저장소
//   화면은 메이드와 똑같은 app/app.js 를 그대로 쓰고, 저장소만 이 파일로 바꿔 끼움 (view/index.html 의 importmap — demo/ 와 같은 방식)
//   읽기 = 관리자 로그인으로 진짜 서버 값(실시간) · 쓰기 = 서버에 절대 안 감. 누른 것은 이 창 안(LOC)에서만 바뀐 것처럼 보이고, 닫으면 사라짐
//   ❗ 진짜 저장소에서 읽는 함수만 이름을 적어 가져옴. set · add · merge · batch · del · signOut 등을 여기서 import 하지 말 것 (test/view_test.mjs 가 확인)
import { onUser as realUser, listenDoc as rDoc, listenQuery as rQuery, get as rGet, getQuery as rGetQuery, SERVER_TIME as ST } from '../app/store.js?ro=1';
export const SERVER_TIME = ST;
export const kind = 'view';
const AS = (() => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } })();
const tell = o => { try { window.parent.postMessage(Object.assign({ rmview: 1 }, o), location.origin); } catch (e) {} };
const stop = (h, p) => { document.getElementById('main').innerHTML = '<div class="notice"><strong>' + h + '</strong><br>' + p + '</div>'; };

// ---------- 누구 화면인가: 그분이 등록한 휴대폰(devices)의 uid 를 그대로 씀 → 내 근무 승인 · 교환 알림 · 알림 연결 표시가 그 휴대폰과 같게 나옴
let ME = AS, UID = 'view';
async function setup() {
  const [devs, teams, notices] = await Promise.all([rGetQuery('devices', []), rGet('meta/teams').catch(() => null), rGetQuery('notices', []).catch(() => [])]);
  const last = n => devs.filter(d => d.data.name === n).sort((a, b) => (b.data.at || 0) - (a.data.at || 0))[0];
  const mate = (teams && teams.mate && teams.mate[AS]) || '';
  let d = last(AS); if (!d && mate) d = last(mate);   // 2인 1조는 휴대폰 한 대를 짝 이름으로 등록했을 수 있음
  if (d) { ME = d.data.name; UID = d.id; }
  // 휴대폰 안에만 있는 기록은 서버에서 알 수 없음 → 알 수 있는 것만 채움
  const ls = window.localStorage, old = Date.now() - 14 * 864e5, seen = {};
  notices.forEach(x => { const f = Date.parse((x.data.from || '') + 'T00:00:00+09:00'); if (!x.data.daily && f && f < old) seen[x.data.id || x.id] = 1; });   // 2주 넘은 공지는 벌써 확인했을 것 (앱도 서버 기록은 14일만 봄)
  ls.setItem('rm2_acks_' + ME, JSON.stringify(seen));
  ls.setItem('rm_inst_hide', String(Date.now() + 9e10));
  const p = d ? await rGet('push_rm/' + UID).catch(() => null) : null;
  if (p && p.token && Date.now() - (p.at || 0) < 21 * 864e5) { window.__viewPerm = 'granted'; ls.setItem('rm_push', JSON.stringify({ uid: UID, name: p.name, at: p.at, tok: p.token.slice(-16) })); }
  tell({ reg: !!d });
}

// ---------- 로그인: 관리자 로그인을 빌려 읽되, 앱에는 메이드 휴대폰으로 알림. 로그아웃 · 다른 로그인은 막음
export function onUser(cb) { ready.then(u => { if (u) cb({ uid: UID, anon: true, email: '' }); }); return () => {}; }
const ready = new Promise(done => { let once = false; realUser(u => {
  if (once) { if (!u || u.anon) location.reload(); return; }
  once = true;
  if (!AS) { stop('메이드 이름이 없어요.', '관리자 화면에서 「메이드 화면으로 보기」로 열어 주세요.'); return; }
  if (!u || u.anon) { stop('관리자 로그인이 필요해요.', '관리자 화면에서 로그인한 뒤 다시 열어 주세요.'); return; }
  setup().then(() => done(u), e => { console.warn('보기 준비 실패', e); stop('화면을 불러오지 못했어요.', '인터넷 연결을 확인하고 「처음으로」를 눌러 주세요.'); });
}); });
const no = m => Promise.reject(Object.assign(new Error(m), { code: 'view' }));
export function signInAnon() { return Promise.resolve(); }
export function signInEmail() { return no('보기 화면이라 로그인은 할 수 없어요.'); }
export function signOut() { return Promise.resolve(); }
export function idToken() { return no('보기 화면에서는 쓸 수 없어요.'); }
export async function pushToken() { return ''; }

// ---------- 창 안에서만 바뀐 것
const LOC = new Map(), SEEN = new Map(), W = new Set();   // LOC: 경로 → 값(null = 지움) · SEEN: 마지막으로 읽은 서버 값(merge 바탕)
const obj = v => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);
const val = v => (v === ST ? Date.now() : v instanceof Date ? v.getTime() : Array.isArray(v) ? v.map(val) : obj(v) ? Object.fromEntries(Object.entries(v).filter(e => e[1] !== undefined).map(([k, x]) => [k, val(x)])) : v);
const deep = (a, b) => { const o = obj(a) ? Object.assign({}, a) : {}; Object.keys(b).forEach(k => { o[k] = obj(b[k]) && obj(o[k]) ? deep(o[k], b[k]) : b[k]; }); return o; };
const copy = v => (v == null ? null : structuredClone(v));
let n = 0;
function put(p, d) {
  if (/^errors\//.test(p)) return;   // 오류 기록은 버림
  LOC.set(p, d);
  if (!/^push_|\/seen\//.test(p)) tell({ n: ++n });   // 사람이 누른 것만 셈 (열기만 해도 남는 표시는 뺌)
  setTimeout(() => W.forEach(f => f()), 0);
}
export async function set(p, d) { put(p, val(d)); }
export async function merge(p, d) { put(p, deep(LOC.has(p) ? LOC.get(p) : SEEN.get(p), val(d))); }
export async function del(p) { put(p, null); }
export function add(c, d) { const id = 'view' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); put(c + '/' + id, val(d)); return { id, done: Promise.resolve() }; }

// ---------- 읽기: 서버 값 위에 창 안에서 바뀐 것을 덮음
const hit = (d, w) => (w || []).every(([k, op, v]) => { const x = d[k]; switch (op) { case '==': return x === v; case 'in': return v.includes(x); case 'array-contains': return Array.isArray(x) && x.includes(v); case '>=': return x >= v; case '>': return x > v; case '<=': return x <= v; case '<': return x < v; default: throw new Error('보기 화면이 모르는 조건 ' + op); } });
function over(c, w, rows) {
  rows.forEach(r => SEEN.set(c + '/' + r.id, r.data));
  const out = rows.filter(r => !LOC.has(c + '/' + r.id)).map(r => ({ id: r.id, data: r.data, pending: false })), pre = c + '/';
  LOC.forEach((d, p) => { if (d && p.startsWith(pre) && p.indexOf('/', pre.length) < 0 && hit(d, w)) out.push({ id: p.slice(pre.length), data: copy(d), pending: false }); });
  return out;
}
const mine = p => (p === 'devices/' + UID ? { name: ME } : null);
export async function get(p, srv) { if (mine(p)) return mine(p); if (LOC.has(p)) return copy(LOC.get(p)); const d = await rGet(p, srv); SEEN.set(p, d); return d; }
export async function getQuery(c, w) { return over(c, w, await rGetQuery(c, w)); }
export async function count(c, w) { return (await getQuery(c, w)).length; }
export function listenDoc(p, cb, onErr) {
  if (mine(p)) { const t = setTimeout(() => cb(mine(p), { pending: false, fromCache: false }), 0); return () => clearTimeout(t); }
  let d, m = null; const out = () => { if (m || LOC.has(p)) cb(LOC.has(p) ? copy(LOC.get(p)) : d, { pending: false, fromCache: !!(m && m.fromCache) }); };
  const f = () => { if (LOC.has(p)) out(); }; W.add(f);
  const off = rDoc(p, (x, y) => { d = x; m = y; SEEN.set(p, x); out(); }, onErr);
  return () => { W.delete(f); off(); };
}
export function listenQuery(c, w, cb, onErr) {
  let rows = null, m = null; const out = () => { if (rows) cb(over(c, w, rows), { fromCache: m.fromCache, pending: 0 }); };
  W.add(out);
  const off = rQuery(c, w, (x, y) => { rows = x; m = y; out(); }, onErr);
  return () => { W.delete(out); off(); };
}

// clock.js — 🕘 룸메이드 출퇴근 (2026-12-09 소장님: 가치업 대신 정비 레포트로 출퇴근). 계산만 하는 부품 (화면 · 저장 없음)
// 정비 레포트(메이드 화면)와 허브 출퇴근 이력(hub/clock/)이 같이 씀 → 두 곳의 셈이 늘 같음
//
// 저장 모양
//   meta/clock              { on, from: '2026-12-10', lock: true, strict: false, outT: '17:30' }
//                           켜기 · 시작 날짜 · 출근 전 레포트 잠금 · 승인 휴대폰만 출근 · 정해진 퇴근 시각 (허브에서 소장 · 부소장이 고침)
//   12/9 소장님: 근무 08:30~17:30 이지만 엄격하게 하지 말 것 (일찍 · 늦게 찍어도 무관, 급여는 근태현황으로) → 지각 · 조퇴 표시 · 사유 강제 없음.
//                정해진 퇴근 시각은 「깜빡했을 때」 안내(30분 뒤)에만 씀
//   days/{날짜}/clock/{id}  { maid, kind, set, by, who, reason, apv, at, clientAt, uid }
//       kind: 'in' 출근 · 'out' 퇴근 · 'inx' 출근 취소(그날 기록 비움) · 'outx' 퇴근 취소 · 'ok' 관리자 확인(본인 나중 입력 등)
//       set : '' = 누른 시각(서버 시각 at) / 'HH:MM' = 정한 시각 (관리자 고침 · 본인 다음 날 입력)
//       by  : '본인' | '관리자' · who = 관리자 이름(소장 · 부소장) · apv = 소장님이 승인한 휴대폰에서 눌렀나 (규칙이 확인)
//   쌓기만 함 (고치기 · 지우기 없음, 관리자도). 같은 사람 · 같은 날은 '뒤 줄이 앞 줄을 덮음' → 처음 기록 · 고친 기록이 모두 남음
export const OUT_REASONS = ['다른 업무로 이동', '남은 방은 다른 분이', '먼저 들어가요', '기타'];
export const KIND_LABEL = { in: '출근', out: '퇴근', inx: '출근 취소', outx: '퇴근 취소', ok: '관리자 확인' };

// 켜져 있나: 스위치가 켜져 있고 시작 날짜가 오늘이거나 지났을 때만 (키 서명과 같은 방식)
export function enabled(cfg, day) { return !!(cfg && cfg.on !== false && typeof cfg.from === 'string' && cfg.from && cfg.from <= day); }
export const locks = cfg => !!cfg && cfg.lock !== false;   // 기본 = 출근해야 레포트 완료
export const isHM = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const num = v => (typeof v === 'number' ? v : v instanceof Date ? v.getTime() : (v && typeof v.toMillis === 'function') ? v.toMillis() : Date.parse(v) || 0);
export const tOf = d => num(d.at) || num(d.clientAt);   // 서버 시각 먼저 (휴대폰 시계는 틀릴 수 있음)
export function hmOf(ms) { if (!ms) return ''; const d = new Date(Number(ms) + 9 * 3600e3); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); }
// 한 줄의 '시각' = 정한 시각이 있으면 그것, 없으면 누른 시각
export const timeOf = d => (isHM(d.set) ? d.set : hmOf(tOf(d)));
export const mins = h => (isHM(h) ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : NaN);

// 줄들 → 사람마다 그날 상태 { 이름: { in, out, inRow, outRow, his: [...], fixed, late(본인 나중 입력), ok, unapv } }
export function reduce(docs) {
  const out = {};
  (docs || []).map(x => Object.assign({ id: x.id, pending: !!x.pending }, x.data || x)).filter(d => d.maid && KIND_LABEL[d.kind])
    .sort((a, b) => tOf(a) - tOf(b) || (a.id < b.id ? -1 : 1))
    .forEach(d => {
      const s = out[d.maid] || (out[d.maid] = { in: '', out: '', inRow: null, outRow: null, his: [], fixed: 0, later: false, ok: false, unapv: false });
      s.his.push(d);
      if (d.by === '관리자' && d.kind !== 'ok') s.fixed++;
      if (d.by === '본인' && d.apv === false && (d.kind === 'in' || d.kind === 'out')) s.unapv = true;
      if (d.kind === 'in') { s.in = timeOf(d); s.inRow = d; s.ok = false; }
      else if (d.kind === 'out') { s.out = timeOf(d); s.outRow = d; if (d.by === '본인' && isHM(d.set)) { s.later = true; s.ok = false; } else if (d.by === '관리자') s.later = false; }
      else if (d.kind === 'outx') { s.out = ''; s.outRow = null; s.later = false; }
      else if (d.kind === 'inx') { s.in = ''; s.out = ''; s.inRow = null; s.outRow = null; s.later = false; }
      else if (d.kind === 'ok') s.ok = true;
    });
  return out;
}
// 근무 시간 (분) — 출근 · 퇴근이 다 있을 때만
export function workMin(s) { const a = mins(s.in), b = mins(s.out); return isNaN(a) || isNaN(b) || b < a ? null : b - a; }
export function durText(m) { return m == null ? '' : Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : ''); }
// 표시할 것 (허브 · 엑셀): 퇴근 없음 · 본인 나중 입력(확인 필요) · 관리자 고침 · 승인 안 된 휴대폰
export function flags(s, cfg, day, today) {
  const f = [], c = cfg || {};
  if (!s || !s.in) return s && s.out ? ['출근 없음'] : f;
  if (!s.out && day < today) f.push('퇴근 없음');
  if (s.later && !s.ok) f.push('본인 나중 입력');
  if (s.fixed) f.push('관리자 고침');
  if (s.unapv) f.push('미승인 휴대폰');
  return f;
}
// 퇴근 전에 한 번 짚어 줄 것 (메이드 화면, 막지 않음): 남은 방 · 반납 표시 안 한 키. 시각은 안 봄 (12/9 소장님)
export function outWarn({ rem, keys }) {
  const w = [];
  if (rem > 0) w.push('아직 남은 객실이 ' + rem + '실 있어요.');
  if (keys && keys.length) w.push('반납 표시 안 한 키: ' + keys.join(', '));
  return w;
}
export const OUT_DEFAULT = '17:30';
// 출근 대상자인가 (12/9): 정비보고서 출근 카드 명단(meta/clk_{날}.names) ∪ 보낸 배정 명단(days/{날}.maids). 둘 다 비면 막지 않음
export function onRoster(name, names, maids) {
  const L = (names || []).concat(maids || []);
  return !L.length || L.indexOf(name) >= 0;
}
// 지난 근무 날 퇴근을 안 눌렀나 (그날 줄들) → [{ name, in }]
export function missedOut(docs) { const r = reduce(docs); return Object.keys(r).filter(n => r[n].in && !r[n].out).map(n => ({ name: n, in: r[n].in })); }

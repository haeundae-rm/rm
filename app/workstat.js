// 📊 내 근무 숫자: 특근 · 공휴일 근무 · OT (2026-11-22, 소장님 기준) — 금액은 안 보여 줌 (1원만 달라도 오해 → 숫자만)
//   보유 휴무 = 그 달 토 · 일 수 (예: 2026년 11월 = 9)
//   쉰 날 = 그 달 날 수 − 출근한 날. 휴무를 먼저 쓰고, 보유 휴무보다 더 쉬면 모자란 날은 연차로 채움 (특근 있는 달은 연차 안 씀)
//   특근 = 보유 휴무 − 쉰 날 (0보다 작으면 0)   예) 보유 9 · 7일 쉼 → 특근 2 / 11일 쉼 → 연차 2개로 만근
//   공휴일 근무 = 공휴일(대체 · 임시 포함)에 출근한 날 — 따로 표시
//   OT (12/11 소장님 「결산을 따라가게」) = 허브 결산 「연장근로」와 같은 숫자
//     결산이 올려 둔 날(leave_work/ot_{pid}_{YYYY-MM}.days) = 그날 결산 OT 그대로 (간단 0.5 · VOC 차감 · 시상으로 옮긴 유닛 포함)
//     아직 안 올라온 날 = 예상: 그날 배정 유닛이 9.5 이상이면 (유닛 − 9), 아니면 0 (빼지 않음 — 결산과 같은 규칙)
//     1/1 소장님 「실시간」: 정비보고서가 바뀌면 서버(hub otLive)가 바로 다시 올림 (v:2). 달력 「배정」도 같은 자료(a)를 씀 → 방이 다른 분께 넘어가면 달력과 OT 가 같이 바뀜
//   (11/22~12/10 옛 규칙: 날마다 (유닛 − 9) 를 더하고 빼서 합침 → 결산과 달라 오해 소지)

// 관공서 공휴일 (일요일 겹침은 빼지 않고 모두 적음 — 근무 표시용). 출처: 인사혁신처 · 우주항공청 월력요항
export const HOL = {
  '2026-01-01': '신정', '2026-02-16': '설날 연휴', '2026-02-17': '설날', '2026-02-18': '설날 연휴', '2026-03-01': '삼일절', '2026-03-02': '대체공휴일',
  '2026-05-01': '노동절', '2026-05-05': '어린이날', '2026-05-24': '부처님오신날', '2026-05-25': '대체공휴일', '2026-06-03': '지방선거', '2026-06-06': '현충일',
  '2026-07-17': '제헌절', '2026-08-15': '광복절', '2026-08-17': '대체공휴일', '2026-09-24': '추석 연휴', '2026-09-25': '추석', '2026-09-26': '추석 연휴',
  '2026-10-03': '개천절', '2026-10-05': '대체공휴일', '2026-10-09': '한글날', '2026-12-25': '성탄절',
  '2027-01-01': '신정', '2027-02-06': '설날 연휴', '2027-02-07': '설날', '2027-02-08': '설날 연휴', '2027-02-09': '대체공휴일', '2027-03-01': '삼일절',
  '2027-05-01': '노동절', '2027-05-03': '대체공휴일', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-06-06': '현충일',
  '2027-07-17': '제헌절', '2027-07-19': '대체공휴일', '2027-08-15': '광복절', '2027-08-16': '대체공휴일', '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴',
  '2027-10-03': '개천절', '2027-10-04': '대체공휴일', '2027-10-09': '한글날', '2027-10-11': '대체공휴일', '2027-12-25': '성탄절', '2027-12-27': '대체공휴일'
};
export const HOL_UPTO = '2027-12-31';   // 이 뒤 해는 목록을 더해야 함 (월력요항 6월 발표)

const pad = n => ('0' + n).slice(-2);
const dowOf = s => new Date(s + 'T00:00:00Z').getUTCDay();

export const OT_MIN = 9.5, OT_BASE = 9;   // 허브 jbr OPT.otMin · otBase 와 같음
const otv = u => (u >= OT_MIN ? u - OT_BASE : 0);
/** 서버가 올린 자료(v:2)로 달력 배정 수를 맞춤. 지난 날 = 정비보고서 그대로 (없던 날은 넣고, 다 넘어간 날은 뺌) · 오늘 = 배정을 받은 뒤에만 숫자만 맞춤 (보내기 전 초안은 안 보임) */
export function mergePub(days, pub, ym, today) {
  if (!pub || pub.v !== 2 || !pub.days) return days;
  const o = Object.assign({}, days);
  const fix = (ds, a) => { const d = Number((o[ds] || {}).d) || 0; o[ds] = { a, d: Math.min(d, a) }; };
  Object.keys(pub.days).forEach(ds => { const a = Number(pub.days[ds].a) || 0; if (ds.slice(0, 7) !== ym || ds > today || a <= 0) return; if (ds < today || o[ds]) fix(ds, a); });
  Object.keys(o).forEach(ds => { if (ds < today && ds <= (pub.upto || '') && !(pub.days[ds] && Number(pub.days[ds].a) > 0)) delete o[ds]; });
  return o;
}
/** days = {날짜: {a: 배정 유닛, d: 완료 유닛}}, ym = 'YYYY-MM', today = 'YYYY-MM-DD'
 *  pub = 허브 결산이 올린 OT { days: {날짜: {u, ot}}, upto, at } (없으면 null) */
export function workStat(days, ym, today, pub) {
  const P = (pub && pub.days) || {}; let aw = Number(pub && pub.v === 2 && pub.aw) || 0, awIn = 0;   // 🏆 1/1 소장님: 그 달 시상 유닛 · 그 중 날짜 OT 에 이미 든 몫
  const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)), last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cur = today.slice(0, 7) === ym;
  let weekend = 0, passed = 0, work = 0, ot = 0, plus = 0, otPub = 0, otEst = 0, estDays = 0, pubDays = 0;
  const hol = [];
  for (let k = 1; k <= last; k++) {
    const ds = ym + '-' + pad(k), w = dowOf(ds), o = days[ds], wait = cur && ds === today && !(o && Number(o.a) > 0), pb = wait ? null : P[ds];   // 오늘 배정을 아직 안 받았으면 결산 숫자도 아직 (보내기 전 초안)
    if (w === 0 || w === 6) weekend++;
    if (pb && Number(pb.ot) > 0 && !(cur && ds > today)) { const x = Number(pb.ot); otPub += x; pubDays++; plus++; if (aw) awIn += Number(pb.r) || 0; }   // 결산 OT 는 출근 판단과 따로 (나눔 유닛은 쉬는 날에도 들어갈 수 있음)
    const worked = !!(o && Number(o.a) > 0);
    if (cur && ds > today) continue;
    if (cur && ds === today && !worked) continue;   // 오늘 아직 배정이 없으면 쉰 날로 세지 않음
    passed++;
    if (!worked) continue;
    work++;
    if (HOL[ds]) hol.push({ day: ds, name: HOL[ds] });
    if (pb || (pub && pub.upto && ds <= pub.upto)) continue;   // 결산이 이미 센 날
    const x = otv(Math.round(Number(o.a) * 10) / 10);
    if (x > 0) { otEst += x; estDays++; plus++; }
  }
  const rest = passed - work, r1 = v => Math.round(v * 10) / 10;
  otPub = r1(otPub); otEst = r1(otEst); ot = r1(otPub + otEst);
  const own = r1(ot - awIn); if (aw) ot = r1(own + aw);   // 합계 = 정비한 OT + 시상 (결산 「시상」 칸으로 따로 지급되는 몫까지)
  return {
    ym, cur, weekend, work, rest,
    left: weekend - rest,                                   // 남은 휴무 (이번 달: 이만큼 더 쉬어도 연차 안 씀 · 지난달: 특근)
    extra: cur ? 0 : Math.max(0, weekend - rest),           // 특근 (달이 끝나야 정해짐)
    fill: Math.max(0, rest - weekend),                      // 보유 휴무보다 더 쉰 날 = 연차로 채울 날
    hol, ot, own, aw, otPub, otEst, estDays, pubDays, plus, pubUpto: pub && pub.upto ? (cur && pub.upto > today ? today : pub.upto) : '', live: !!(pub && pub.v === 2), pubAt: (pub && pub.at) || 0,
    known: ym <= HOL_UPTO.slice(0, 7)
  };
}

// clockui.js — 🕘 룸메이드 출퇴근 메이드 화면 (2026-12-09 소장님: 가치업 대신 정비 레포트로 출퇴근)
// ① 출근을 눌러야 객실 완료가 됨 (meta/clock.lock, 기본 켬) — 객실을 누르면 「출근부터」 창 → 출근하면 바로 그 객실 창
// ② 퇴근: 남은 객실 0 · 키 반납 표시까지 하면 [퇴근하기]가 크게. 남은 방 · 미반납 키가 있으면 한 번 짚어 주고 이유는 골라도 되고 안 골라도 됨
//    (12/9 소장님: 일찍 · 늦게 찍어도 무관, 엄격하게 하지 말 것) · 정해진 퇴근 시각(기본 17:30) 30분 뒤에도 안 눌렀으면 노란 안내 · 다음 날 열면 「어제 몇 시에 끝나셨어요?」 (본인 나중 입력 → 허브에서 관리자 확인)
// ③ 시각은 서버 시각 (휴대폰 시계 아님) · 쌓기만 (고친 기록 남음) · 소장님 승인 휴대폰인지(apv)는 규칙이 확인
// 2인 1조는 한 휴대폰에서 두 분이 각자 출근 · 퇴근
// ④ (12/9 소장님) 출근 대상자만: 정비보고서 출근 카드(meta/clk_{날}, 인원 추가 포함) + 보낸 배정 명단(days/{날}.maids)에 있는 이름만 [출근하기]
//    둘 다 비어 있으면(명단이 아직 없음) 막지 않음 — 허브 이력엔 「명단 밖」으로 보임
import * as C from './clock.js?v=2027.01.02-4';

export function setupClock(x) {
  const { S, esc } = x;
  let cfg = null, docs = [], apv = null, past = [], pastKey = '', unsub = null, roster = null;
  const day = () => x.today();
  const on = () => !x.isAdm() && !!x.me() && C.enabled(cfg, day());
  const allowed = n => C.onRoster(n, roster && roster.names, x.dayMaids());
  const R = () => C.reduce(docs);
  const st = n => R()[n] || { in: '', out: '' };
  const nowHM = () => C.hmOf(Date.now());
  const dlg = () => x.dlg();
  const setDlg = d => { x.setDlg(d); x.drawDlg(); };
  const short = n => { n = String(n || ''); return n.length === 3 ? n.slice(1) : n; };

  async function myApv() {
    if (apv !== null) return apv;
    try { const d = await S.get('leave_dev/' + x.uid()); apv = !!d; } catch (e) { apv = false; }
    return apv;
  }
  async function write(d, name, kind, extra) {
    const a = await myApv();
    const row = Object.assign({ maid: name, kind, set: '', by: '본인', who: '', reason: '', apv: a, at: S.SERVER_TIME, clientAt: new Date(), uid: x.uid() }, extra || {});
    const w = S.add('days/' + d + '/clock', row);
    w.done.catch(e => { x.report('출퇴근', kind + ' ' + (e && e.code || '') + ' ' + (e && e.message || e)); x.say(C.KIND_LABEL[kind] + ' 기록이 저장되지 않았어요. ' + x.errText(e)); });
    return w;
  }
  async function clockIn(name, room) {
    if (!allowed(name)) { x.toast('오늘 출근 명단에 없어요. 소장님 · 하우스키퍼께 말씀해 주세요.'); return; }
    if (cfg && cfg.strict && !(await myApv())) { setDlg({ kind: 'clkapv', name }); return; }
    await write(day(), name, 'in');
    x.vibe(40); x.play('stamp'); x.toast(short(name) + ' 님 출근 ' + nowHM() + ' · 오늘도 화이팅!');
    if (room) x.openRoom(room); else setDlg(null);
    x.update();
  }

  function listen(names) {
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    docs = []; past = []; pastKey = '';
    if (!names || !names.length) return;
    unsub = S.listenQuery('days/' + day() + '/clock', [['maid', 'in', names]], d => { docs = d; x.update(); }, e => console.warn('출퇴근 읽기 실패 (규칙 v41 전?)', e));
  }
  function stop() { if (unsub) { try { unsub(); } catch (e) {} unsub = null; } docs = []; }

  // 지난 근무 날(최근 7일 중 기록이 있는 마지막 날) 퇴근을 안 눌렀으면 한 번 묻기
  async function scanPast(names) {
    const k = day() + '|' + names.join(','); if (pastKey === k) return; pastKey = k; past = [];
    const from = (cfg && cfg.from) || day();
    for (let i = 1; i <= 7; i++) {
      const d = x.addDays(day(), -i); if (d < from) break;
      let rows; try { rows = await S.getQuery('days/' + d + '/clock', [['maid', 'in', names]]); } catch (e) { return; }
      if (!rows.length) continue;
      if (pastKey !== k) return;
      past = C.missedOut(rows).map(m => Object.assign({ day: d }, m)); x.update(); return;
    }
  }

  // ---------- 띠 (메이드 화면 맨 위). info = { names, rem: {이름: 남은 실}, keys: 이름 → 반납 표시 안 한 키 목록, allDone }
  function band(info) {
    if (!on()) return '';
    const names = (info.names || []).filter(Boolean); if (!names.length) return '';
    scanPast(names);
    let h = '';
    past.forEach(p => {
      h += '<div class="band clkpast"><b>🕘 ' + esc(short(p.name)) + ' 님, ' + esc(md(p.day)) + ' 퇴근을 안 누르셨어요</b>출근 ' + esc(p.in) + ' 기록만 있어요. 몇 시에 끝나셨는지 알려 주세요.' +
        '<div class="acts" style="margin-top:8px"><button class="go" data-clkpast="' + esc(p.day + '|' + p.name) + '">끝난 시각 알려 주기</button></div></div>';
    });
    const rows = names.map(n => {
      const s = st(n), pend = s.inRow && s.inRow.pending;
      if (!s.in && !allowed(n)) return '<div class="clkr off"><span class="clkn">' + esc(short(n)) + (names.length > 1 ? ' 님' : '') + ' · 오늘 출근 명단에 없어요</span></div>';
      if (!s.in) return '<div class="clkr need"><span class="clkn">' + esc(short(n)) + (names.length > 1 ? ' 님' : '') + '</span><button class="clkin" data-clkin="' + esc(n) + '">출근하기</button></div>';
      const outBtn = s.out ? '<span class="clkdone">퇴근 ' + esc(s.out) + ' ✔</span>' + (Date.now() - C.tOf(s.outRow) < 60 * 60000 && s.outRow.by === '본인' ? '<button class="clkx" data-clkoutx="' + esc(n) + '">퇴근 취소</button>' : '')
        : '<button class="clkout' + (info.allDone && !(info.keys(n) || []).length ? ' big' : '') + '" data-clkout="' + esc(n) + '">' + (info.allDone && !(info.keys(n) || []).length ? '오늘 끝! 퇴근하기' : '퇴근') + '</button>';
      return '<div class="clkr' + (s.out ? ' off' : ' in') + '"><span class="clkn">' + (names.length > 1 ? esc(short(n)) + ' ' : '') + '출근 <b>' + esc(s.in) + '</b>' + (pend ? ' <small>저장 중</small>' : '') + '</span>' + outBtn + '</div>';
    });
    if (names.every(n => !st(n).in && !allowed(n))) return h + '<section class="clkband"><div class="clkr off"><span class="clkn">오늘 출근 명단에 없어요. 출근하는 날이면 소장님이나 하우스키퍼께 말씀해 주세요</span></div></section>';
    const anyNeed = names.some(n => !st(n).in && allowed(n));
    const oT = C.isHM(cfg.outT) ? cfg.outT : C.OUT_DEFAULT, late = C.mins(nowHM()) >= C.mins(oT) + 30 && names.some(n => st(n).in && !st(n).out);
    h += '<section class="clkband' + (anyNeed ? ' need' : '') + '">' + (anyNeed ? '<div class="clkh"><b>🕘 출근부터 눌러 주세요</b>' + (C.locks(cfg) ? '<small>출근을 눌러야 객실 완료를 할 수 있어요</small>' : '') + '</div>' : '') +
      rows.join('') + (late ? '<p class="clklate">일이 끝나셨으면 [퇴근]을 눌러 주세요. 깜빡하기 쉬워요!</p>' : '') + '</section>';
    return h;
  }
  const md = d => Number(d.slice(5, 7)) + '/' + Number(d.slice(8)) + '(' + '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()] + ')';

  // 객실을 눌렀을 때: 출근 전이면 막기 (true = 막음)
  function blocks(name) { return on() && C.locks(cfg) && !st(name).in && allowed(name); }
  function need(name, room) { setDlg({ kind: 'clkneed', name, room }); }

  // ---------- 창
  function dlgBody() {
    const d = dlg(); if (!d) return '';
    const err = d.err ? '<p class="err">' + esc(d.err) + '</p>' : '';
    if (d.kind === 'clkneed') {
      if (st(d.name).in) return '';
      return '<h3>🕘 출근부터 눌러 주세요</h3><p>' + esc(d.name) + ' 님, 오늘 출근을 아직 안 누르셨어요.<br>출근을 누르면 바로 ' + esc(d.room) + '호 창이 열려요.</p>' +
        '<button class="big" data-clkdo="in">지금 출근하기 (' + esc(nowHM()) + ')</button><div class="acts"><button data-x="1">닫기</button></div>';
    }
    if (d.kind === 'clkapv') return '<h3>이 휴대폰은 아직 승인 전이에요</h3><p>출퇴근은 소장님이 승인한 휴대폰에서만 누를 수 있어요.<br>소장님께 <b>"내 근무 휴대폰 승인해 주세요"</b>라고 말씀해 주세요.</p><div class="acts"><button data-x="1">닫기</button></div>';
    if (d.kind === 'clkout') {
      const w = d.warn || [];
      return '<h3>' + esc(d.name) + ' 님 퇴근할까요?</h3><p>지금 시각 <b style="color:var(--ink)">' + esc(nowHM()) + '</b>으로 기록돼요.</p>' +
        (w.length ? '<div class="warnbox">' + w.map(esc).join('<br>') + '</div><p>이유가 있으면 골라 주세요. <small>(안 골라도 돼요)</small></p><div class="kreasons">' +
          C.OUT_REASONS.map(r => '<button data-clkr="' + esc(r) + '" aria-pressed="' + (d.reason === r) + '">' + esc(r) + '</button>').join('') + '</div>' +
          (d.reason === '기타' ? '<input id="clketc" class="kin" maxlength="40" placeholder="짧게 적어 주세요" value="' + esc(d.etc || '') + '">' : '') : '') +
        err + '<div class="acts"><button data-x="1">취소</button><button class="go" data-clkdo="out">퇴근하기</button></div>';
    }
    if (d.kind === 'clkpast') {
      const opts = []; for (let t = 12 * 60; t <= 21 * 60; t += 10) opts.push(('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2));
      return '<h3>' + esc(md(d.day)) + ' 몇 시에 끝나셨어요?</h3><p>' + esc(d.name) + ' 님 · 출근 ' + esc(d.in) + '<br>고른 시각은 「본인 나중 입력」으로 남고, 소장님이 확인해요.</p>' +
        '<select id="clkpastt" class="kin">' + opts.map(t => '<option' + (t === d.t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' + err +
        '<div class="acts"><button data-x="1">나중에</button><button class="go" data-clkdo="past">이 시각으로 저장</button></div>';
    }
    return '';
  }

  // ---------- 누르기 (true = 처리함). info 는 band 와 같은 것 (퇴근 경고 계산용)
  function click(at, info) {
    const ci = at('[data-clkin]'); if (ci) { clockIn(ci.getAttribute('data-clkin')); return true; }
    const co = at('[data-clkout]');
    if (co) { const n = co.getAttribute('data-clkout'); setDlg({ kind: 'clkout', name: n, warn: C.outWarn({ rem: info ? info.rem[n] || 0 : 0, keys: info ? info.keys(n) : [] }), reason: '', etc: '' }); return true; }
    const cx = at('[data-clkoutx]'); if (cx) { const n = cx.getAttribute('data-clkoutx'); write(day(), n, 'outx'); x.toast('퇴근을 취소했어요'); x.update(); return true; }
    const cp = at('[data-clkpast]'); if (cp) { const [d, n] = cp.getAttribute('data-clkpast').split('|'), p = past.filter(y => y.day === d && y.name === n)[0]; if (p) setDlg({ kind: 'clkpast', day: d, name: n, in: p.in, t: (cfg && C.isHM(cfg.outT)) ? cfg.outT : C.OUT_DEFAULT }); return true; }
    const d = dlg(); if (!d || !/^clk/.test(d.kind)) return false;
    const r = at('[data-clkr]'); if (r) { const e = document.getElementById('clketc'); if (e) d.etc = e.value; d.reason = r.getAttribute('data-clkr'); d.err = ''; x.drawDlg(); if (d.reason === '기타') { const t = document.getElementById('clketc'); if (t) t.focus(); } return true; }
    const go = at('[data-clkdo]'); if (!go) return false;
    const what = go.getAttribute('data-clkdo');
    if (what === 'in') { clockIn(d.name, d.room); return true; }
    if (what === 'out') {
      const e = document.getElementById('clketc'); if (e) d.etc = e.value;
      const why = d.reason === '기타' ? ('기타' + (String(d.etc || '').trim() ? ': ' + String(d.etc).trim() : '')).slice(0, 60) : d.reason || '';
      write(day(), d.name, 'out', { reason: why });
      x.vibe(40); x.play('stamp'); x.toast(short(d.name) + ' 님 퇴근 ' + nowHM() + ' · 오늘도 수고하셨어요!'); setDlg(null); x.update(); return true;
    }
    if (what === 'past') {
      const s = document.getElementById('clkpastt'), t = s ? s.value : d.t;
      if (!C.isHM(t) || C.mins(t) <= C.mins(d.in)) { d.err = '출근(' + d.in + ')보다 늦은 시각을 골라 주세요.'; x.drawDlg(); return true; }
      write(d.day, d.name, 'out', { set: t, reason: '다음 날 본인 입력' });
      past = past.filter(y => !(y.day === d.day && y.name === d.name));
      x.toast(md(d.day) + ' 퇴근 ' + t + '로 남겼어요'); setDlg(null); x.update(); return true;
    }
    return false;
  }
  document.addEventListener('input', e => { const d = dlg(); if (d && d.kind === 'clkout' && e.target.id === 'clketc') d.etc = e.target.value; });

  return {
    watch: () => { const a = S.listenDoc('meta/clock', d => { cfg = d; x.update(); }, () => {}), b = S.listenDoc('meta/clk_' + day(), d => { roster = d; x.update(); }, () => {});
      return () => { try { a(); } catch (e) {} try { b(); } catch (e) {} }; },
    listen, stop, band, blocks, need, dlgBody, click, on,
    state: n => st(n), cfg: () => cfg
  };
}

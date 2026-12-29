// 📅 내 휴무 · 전체 휴무 (2026-12-25, 부소장님 요청 · 소장님 확인) — 허브 룸메이드 스케줄에서 게시한 주간 휴무를 메이드 휴대폰에서 봄
// 읽기: rmsched_pub/{월요일} = { mon, title, at, by, rows: [{ id, n 이름, o 신청순, fx 고정, st[7] }] }  (규칙 v58: 소장 · 부소장 · 승인된 휴대폰만)
//   게시본만 있음 — 특이사항 메모 · 유닛은 게시본에 아예 없음. 12/26: 출근일수용 c(지난 누적) · k(요일별 출근 1 · 0) — 화면엔 본인 것만 나옴. 지켜보고 있어 스케줄이 바뀌면 열어 둔 화면도 바로 바뀜
// 쓰기: rmsched_pub/{월요일}/seen/{uid}_{pid} = { uid, pid, h, at } — 내 휴무를 봤다는 표시 (h = 그때 본 휴무). 이미 본 것과 같으면 다시 안 씀
// 휴대폰 승인은 「내 근무」와 같음 (leave_dev). 2인 1조는 짝 휴무도 이름 단추로 바꿔 봄 (확인 표시는 본 사람 것만)
export function setupMyOff(ctx) {
  const { S, esc, lsGet, lsSet } = ctx;
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'], OFFS = ['신청', '사유', '휴'];
  const clean = s => String(s || '').replace(/\s+/g, '');
  const addD = (s, n) => { const t = new Date(s + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const monOf = s => addD(s, -((new Date(s + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const md = s => Number(s.slice(5, 7)) + '/' + Number(s.slice(8));
  const hm = t => { const d = new Date(Number(t) + 9 * 36e5).toISOString(); return md(d.slice(0, 10)) + ' ' + d.slice(11, 16); };
  const sig = x => x.st.join('|');
  // 12/26 부소장님: 월 만근일수 = 그 달 날수 − 토 · 일 (공휴일은 안 뺌 — 정비보고서 근태 결산과 같은 기준). 달이 걸친 주는 두 달 다 보임
  const manOf = ym => { const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)), n = new Date(Date.UTC(y, m, 0)).getUTCDate(); let c = 0; for (let d = 1; d <= n; d++) if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() % 6) c++; return c; };
  // 오늘까지 출근일수: 이번 주 게시본의 누적 + 월요일(이번 주에 1일이 끼어 지났으면 1일)부터 오늘까지. 옛 게시본(c · k 없음)이면 안 보임 — 허브 pub.js 의 workTo 와 같게
  const workTo = (p, x, t) => { if (!p || !x || typeof x.c !== 'number' || typeof x.k !== 'string') return null; const n = Math.min(6, Math.round((Date.parse(t) - Date.parse(p.mon)) / 864e5)); if (n < 0) return null; const same = p.mon.slice(0, 7) === t.slice(0, 7); let v = same ? x.c : 0; for (let d = 0; d <= n; d++) if (addD(p.mon, d).slice(0, 7) === t.slice(0, 7) && x.k[d] === '1') v++; return v; };
  const manTxt = mon => { const t = today(), m0 = monOf(t), n = workTo(pubs[m0], rowOf(pubs[m0], V.who), t);
    return [mon.slice(0, 7), addD(mon, 6).slice(0, 7)].filter((v, i, a) => a.indexOf(v) === i).map(v => '<span>' + Number(v.slice(5)) + '월 만근 <b>' + manOf(v) + '일</b></span>' + (n != null && v === t.slice(0, 7) ? '<span>오늘까지 출근 <b>' + n + '일</b></span>' : '')).join(''); };
  let key = '', subs = [], pubs = {}, who = {}, state = 'none', msg = '', V = null, tries = 0, busyKey = '';
  const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  const people = () => { const m = ctx.me(), t = ctx.mate(); return !m ? [] : t ? ctx.pair() : [m]; };
  const rowOf = (p, n) => { const W = who[n]; if (!p || !W) return null; return p.rows.find(x => W.names.indexOf(clean(x.n)) >= 0) || null; };
  const seenKey = (mon, n) => 'rm_off_' + mon + '_' + (who[n] ? who[n].pid : n);
  // 12/26: 오늘부터 남은 날만 견줌 (지난 날이 나중에 바뀐 것으로 새 소식 점이 다시 안 켜지게) · '추가출근' = 쉬는 날인데 나오게 된 날
  const PLUS = '추가출근';
  //   '휴' → '신청'처럼 쉬는 날이 그대로면 같은 것으로 봄 (신청 · 사유 · 휴 = 같은 휴무) — 허브 pub.js 의 sameLeft 와 같게
  const kind = s => (OFFS.indexOf(s) >= 0 ? '휴' : s || '');
  const same = (mon, h, x) => { const a = String(h || '').split('|'); return a.length === 7 && x.st.every((s, i) => addD(mon, i) < today() || kind(a[i]) === kind(s)); };
  const isNew = (mon, n) => { const x = rowOf(pubs[mon], n); return !!x && !same(mon, lsGet(seenKey(mon, n)), x); };
  // ---------- 🌸 응원 한마디 (2026-12-28 부소장님) — 「내 휴무」 이번 주 칸 맨 위 한 줄. 휴무 요일 · 날짜만 보고 고름 (출근일수 · 만근은 일부러 안 씀)
  //   꽃은 하루 한 번만 피고 문구는 남아 있음. 「방금 휴무가 바뀌었어요」가 뜨면 안 보임. 사유 휴무는 경조사일 수 있어 담담하게
  const BLUE = ['성락욱', '전영신', '김태성'];   // 파란 네잎클로버로 보일 분 (나머지는 분홍 꽃) — 이름만 더하면 됨
  // 평소 문구 30가지 (12/29 부소장님) — 하루 하나씩 차례로, 2026-12-28 이 첫째. rm app/myoff.js 와 hub rmsched/pub.js 를 늘 같게
  const CHEER = ['오늘도 참 고마워요', '오늘도 좋은 하루 되세요', '당신 덕분에 방이 빛나요', '천천히, 다치지 않게 하세요', '오늘도 함께해서 든든해요',
    '오늘도 웃을 일이 많기를 바라요', '늘 애써 주셔서 고마워요', '잠깐 쉬어 가도 괜찮아요', '당신의 손길이 참 따뜻해요', '건강이 언제나 제일 먼저예요',
    '물 한 잔 마시고 천천히 해요', '정성스러운 손길, 늘 고마워요', '함께라서 오늘도 힘이 나요', '허리 한 번 쭉 펴고 가요', '당신은 우리 팀의 자랑이에요',
    '오늘은 좋은 일이 생길 거예요', '수고한 나에게도 칭찬 한마디', '따뜻한 차 한 잔 어떠세요', '손님의 미소는 당신 덕분이에요', '오늘도 안전하게, 건강하게',
    '있어 주셔서 참 든든해요', '혼자 말고 같이 해요, 우리', '작은 정성이 큰 기쁨이 돼요', '오늘 하루도 응원할게요', '어깨 힘 빼고, 천천히 가요',
    '밥은 꼭 챙겨 드세요', '당신의 하루가 늘 빛나길 바라요', '서로 웃으며 인사해요', '오늘도 무사히, 함께 퇴근해요', '고마운 마음, 오늘도 전해요'];
  const prevMon = () => (monOf(today()) === today() ? addD(today(), -7) : '');   // 월요일에만 지난주 일요일 휴무를 봄
  const stOn = (ds, n) => { const m = monOf(ds), x = rowOf(pubs[m], n); return x ? x.st[Math.round((Date.parse(ds) - Date.parse(m)) / 864e5)] || '' : ''; };
  const isOff = s => OFFS.indexOf(s) >= 0;
  //   work = 정비 레포트에 오늘 객실이 있는 분 — 휴무표가 아직 휴무여도 나오신 것이므로 쉬는 날 문구 대신 고마움 문구
  function cheerTxt(n, work) {
    const t = today(), s = stOn(t, n), nx = stOn(addD(t, 1), n);
    if (s === '사유' && !work) return '편안한 하루 보내세요';
    if (t.slice(5) === '12-31') return '올 한 해 정말 고마웠어요';
    if (t.slice(5) === '01-01') return '새해 복 많이 받으세요';
    if (s === PLUS || (work && isOff(s))) return '나와 주셔서 정말 고마워요';
    if (isOff(s)) return '오늘은 나를 위한 하루';
    if (isOff(nx) && nx !== '사유') return '내일은 쉬는 날이에요';
    if (isOff(stOn(addD(t, -1), n))) return '다시 만나 반가워요';
    return usual(t);
  }
  const usual = t => CHEER[Math.max(0, Math.round((Date.parse(t) - Date.parse('2026-12-28')) / 864e5)) % CHEER.length];
  const svg = p => '<svg width="20" height="20" viewBox="-20 -20 40 40" aria-hidden="true">' + p + '</svg>';
  const FLOWER = svg([0, 72, 144, 216, 288].map(a => '<ellipse cy="-10" rx="7" ry="9" fill="#ED93B1" transform="rotate(' + a + ')"/>').join('') + '<circle r="4.5" fill="#FAC775"/>');
  const CLOVER = svg([45, 135, 225, 315].map(a => '<path d="M0 0C-13 -7 -10 -19 -4 -18C-1.5 -18 0 -16 0 -14C0 -16 1.5 -18 4 -18C10 -19 13 -7 0 0Z" fill="#378ADD" transform="rotate(' + a + ') translate(0 -1.5) scale(.8 .95)"/>').join(''));
  function cheer() {
    if (V.mon !== weeks()[0]) return '';
    const pm = prevMon(); if (pm && !(pm in pubs)) return '<div class="off-ch"></div>';   // 지난주를 읽는 동안 자리만 (글이 바뀌어 보이지 않게)
    return chHtml('off-ch', 'rm_off_ch_' + (who[V.who] ? who[V.who].pid : V.who), isBlue(V.who), cheerTxt(V.who));
  }
  const isBlue = n => [clean(n)].concat((who[n] || {}).names || []).some(x => BLUE.indexOf(x) >= 0);
  const bloom = {};   // 꽃은 열쇠(k)마다 하루 한 번. 피는 중에 화면을 다시 그려도 이어서 핌
  function chHtml(cls, k, blue, txt) {
    const t = today(), b = bloom[k + t] === undefined ? (bloom[k + t] = lsGet(k) === t ? 0 : Date.now()) : bloom[k + t]; if (b && lsGet(k) !== t) lsSet(k, t);
    const el = Date.now() - b;
    return '<div class="' + cls + (blue ? ' b' : '') + (el < 1500 ? ' go" style="--el:-' + el + 'ms' : '') + '">' + (blue ? CLOVER : FLOWER) + '<span>' + txt + '</span></div>';
  }
  // 정비 레포트 첫 화면 남색 칸, 이름 바로 아래 한 줄 (12/29 부소장님) — names = 화면에 나온 분들, work = 오늘 객실 있음, done = 모두 끝냄
  //   2인 1조는 휴무가 서로 달라 평소 · 날짜 문구만. 휴무표를 읽는 동안은 자리만 비워 두고, 4초가 지나거나 못 읽으면 평소 문구
  let waitFrom = 0;
  function line(names, work, done) {
    const t = today(), solo = names.length === 1, n = names[0], k = 'rm_sum_ch_' + names.map(clean).join('_'), blue = names.every(isBlue);
    if (done) return chHtml('sum-ch', k + '_d', blue, '오늘도 정말 수고 많으셨어요');
    if (solo && state !== 'no') {
      const need = [monOf(t), monOf(addD(t, 1)), monOf(addD(t, -1))];
      if (state !== 'ok' || need.some(m => !(m in pubs))) {
        if (!waitFrom) { waitFrom = Date.now(); setTimeout(() => ctx.redrawBar(), 4100); }
        if (Date.now() - waitFrom < 4000) return '<div class="sum-ch"></div>';
      }
    }
    const day = t.slice(5) === '12-31' || t.slice(5) === '01-01';
    return chHtml('sum-ch', k, blue, solo || day ? cheerTxt(solo ? n : '', work) : usual(t));
  }
  const weeks = () => { const m = monOf(today()); return [m, addD(m, 7)]; };

  // ---------- 지켜보기 — 이름이 등록된 휴대폰에서 한 번 (주가 바뀌거나 짝이 바뀌면 다시)
  function stop() { subs.forEach(f => { try { f(); } catch (e) {} }); subs = []; }
  async function start(force) {
    const P = people(); if (!P.length || ctx.isAdm()) { if (key) { stop(); key = ''; pubs = {}; state = 'none'; } return; }
    const k = P.join(',') + '@' + weeks()[0]; if (k === key && !force) return;
    key = k; stop(); pubs = {}; who = {}; state = 'load'; msg = '';
    try {
      const got = await Promise.all(P.map(n => ctx.person(n).catch(e => { if (n === ctx.me()) throw e; return null; })));
      if (key !== k) return;
      P.forEach((n, i) => { if (got[i]) who[n] = { pid: got[i].pid, names: [n].concat(got[i].names).map(clean) }; });
      state = 'ok'; tries = 0;
    } catch (e) { if (key === k) { state = 'no'; msg = String(e && e.message || e); draw(); ctx.redrawBar(); } return; }
    weeks().forEach(mon => {
      try {
        subs.push(S.listenDoc('rmsched_pub/' + mon, d => {
          if (key !== k) return; const old = pubs[mon]; pubs[mon] = d && Array.isArray(d.rows) ? d : null;
          if (V && old && JSON.stringify(old.rows) === JSON.stringify((d || {}).rows)) return ctx.redrawBar();
          ctx.redrawBar(); if (V) { if (V.wait) pickWeek(); draw(); }
        }, e => { if (key === k) { console.warn('휴무 읽기', e); state = 'no'; msg = '휴무표를 아직 불러올 수 없어요. 객실팀 사무실에 말씀해 주세요.'; draw(); } }));
      } catch (e) { state = 'no'; }
    });
    // 응원 한마디용 지난주 (월요일만) — 못 읽어도 휴무 화면에는 영향 없음
    const pm = prevMon(), put = d => { if (key !== k) return; const first = !(pm in pubs); pubs[pm] = d && Array.isArray(d.rows) ? d : null; if (first) ctx.redrawBar(); if (first && V && V.page === 'my') draw(); };
    if (pm) try { subs.push(S.listenDoc('rmsched_pub/' + pm, put, () => put(null))); } catch (e) { put(null); }
    draw();
  }

  // ---------- 첫 화면 단추 (점심 메뉴 옆)
  // 새로고침해도 보던 휴무 화면으로 (이 창에서 열어 둔 채 새로고침한 것만 · 30분 안). 닫으면 기억을 지움
  const OK = 'rm_off_open', ss = v => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(OK) || 'null'); if (v) sessionStorage.setItem(OK, JSON.stringify(v)); else sessionStorage.removeItem(OK); } catch (e) {} return null; };
  let restored = false;
  function restore() {
    if (V || ctx.dlg()) return; const s = ss(); if (!s) return;
    if (Date.now() - s.t > 30 * 60e3 || people().indexOf(s.who) < 0 || weeks().indexOf(s.mon) < 0) return ss(null);
    V = { who: s.who, page: s.page === 'all' ? 'all' : 'my', big: !!s.big, mon: s.mon, wait: false, shown: {} };
    ctx.setDlg({ kind: 'myoff' }); draw();
  }
  function btn() {
    if (!ctx.me() || ctx.isAdm()) return '';
    start(); if (!restored) { restored = true; setTimeout(restore, 0); }
    const dot = state === 'ok' && weeks().some(m => people().some(n => isNew(m, n)));
    return '<button class="tbtn" data-off="open">📅 내 휴무' + (dot ? '<span class="dot" aria-label="새로 나온 휴무가 있어요"></span>' : '') + '</button>';
  }

  // ---------- 열기 · 닫기
  function pickWeek() { const w = weeks(), n = V.who; const nw = w.filter(m => isNew(m, n)); V.mon = nw.length ? nw[nw.length - 1] : V.mon || w[0]; V.wait = !w.some(m => pubs[m]); }
  function open() {
    if (!ctx.me()) return;
    V = { who: ctx.me(), page: 'my', big: false, mon: weeks()[0], wait: true, shown: {} };
    ctx.setDlg({ kind: 'myoff' });
    if (state === 'no') start(true); else start();
    pickWeek(); draw();
  }
  function back() { if (V && V.page === 'all') { V.page = 'my'; draw(); return true; } return false; }
  function closed() { V = null; ss(null); ctx.redrawBar(); }
  // 봤다는 표시: 내 휴무가 화면에 보일 때. 열어 둔 채로 바뀐 것은 「확인했어요」를 눌러야
  function seen() {
    const x = V && rowOf(pubs[V.mon], V.who); if (!x || V.page !== 'my' || document.visibilityState !== 'visible') return;
    const id = V.mon + '|' + V.who, h = sig(x);
    if (V.shown[id] === undefined) V.shown[id] = h;
    if (!same(V.mon, V.shown[id], x) || !isNew(V.mon, V.who)) return;
    const mon = V.mon, n = V.who, W = who[n], uid = ctx.uid(), bk = id + h; if (!uid || busyKey === bk) return; busyKey = bk;
    lsSet(seenKey(mon, n), h);   // 이 휴대폰의 새 소식 점은 바로 끔
    Promise.resolve(S.set('rmsched_pub/' + mon + '/seen/' + uid + '_' + W.pid, { uid, pid: W.pid, h, at: S.SERVER_TIME }))
      .catch(e => { console.warn('휴무 확인 표시', e); if (lsGet(seenKey(mon, n)) === h) lsSet(seenKey(mon, n), ''); })
      .then(() => { if (busyKey === bk) busyKey = ''; });
  }

  // ---------- 그리기
  function draw() {
    const d = ctx.dlg(), el = document.getElementById('sheet'); if (!d || d.kind !== 'myoff' || !V || !el) return;
    const old = el.querySelector('.mw'), y = old && V.last === V.page + V.big + V.mon + V.who ? old.scrollTop : 0; V.last = V.page + V.big + V.mon + V.who;
    seen(); ss({ who: V.who, page: V.page, big: V.big, mon: V.mon, t: Date.now() });
    el.innerHTML = '<div class="mw' + (V.page === 'all' && !V.big ? ' off-fit' : '') + '">' + (V.page === 'all' && pubs[V.mon] ? allHtml() : myHtml()) + '</div>';
    if (y) el.querySelector('.mw').scrollTop = y;
    if (V.page === 'all') fit();
  }
  const none = (a, b) => '<div class="mw-card off-none"><b>' + a + '</b><p>' + b + '</p></div>';
  function myHtml() {
    const pp = people(), w = weeks(), p = pubs[V.mon], x = rowOf(p, V.who), lab = V.mon === w[0] ? '이번 주' : '다음 주';
    let h = '<div class="mw-top"><b>' + esc(V.who) + ' 님 휴무</b><button data-x="1">← 오늘 정비</button></div>' +
      (pp.length > 1 ? '<div class="mw-who">' + pp.map(n => '<button data-off="who" data-v="' + esc(n) + '" aria-pressed="' + (n === V.who) + '">' + esc(n) + '</button>').join('') + '</div>' : '') + '<div class="mw-body">';
    if (state === 'no') return h + none('아직 볼 수 없어요', esc(msg)) + '</div>';
    if (state !== 'ok' || !w.some(m => m in pubs)) return h + '<div class="mw-load">불러오는 중…</div></div>';
    h += '<div class="off-wk">' + w.map((m, i) => '<button data-off="wk" data-v="' + m + '" aria-pressed="' + (m === V.mon) + '">' + (i ? '다음 주' : '이번 주') + '<small>' + md(m) + ' ~ ' + md(addD(m, 6)) + '</small>' + (m !== V.mon && isNew(m, V.who) ? '<span class="dot"></span>' : '') + '</button>').join('') + '</div>';
    if (!p) return h + none(lab + ' 휴무는<br>아직 나오지 않았어요', '나오면 여기에 바로 보여요.') + '</div>';
    if (!x) return h + none(who[V.who] ? '이 주 명단에 이름이 없어요' : '이 휴대폰에서는 볼 수 없어요', '객실팀 사무실에 말씀해 주세요.') + '<button class="mw-back" data-off="all">전체 휴무 보기</button></div>';
    const ch = V.shown[V.mon + '|' + V.who] !== undefined && !same(V.mon, V.shown[V.mon + '|' + V.who], x), off = x.st.map((s, i) => (OFFS.indexOf(s) >= 0 ? DAYS[i] : '')).filter(Boolean);
    if (ch) h += '<div class="off-chg"><b>방금 휴무가 바뀌었어요</b><button data-off="ok">확인했어요</button></div>';
    return h + '<div class="mw-card">' + (ch ? '' : cheer()) + '<div class="off-t"><span>' + lab + ' 내 휴무</span><button data-off="all">전체 휴무 보기</button></div><div class="mw-big">' +
      (off.length === 7 ? '일주일 모두 휴무' : !off.length ? '휴무 없음' : off.length > 3 ? off.join(' · ') : off.map(d => d + '요일').join(' · ')) + '</div><div class="off-man">' + manTxt(V.mon) + '</div>' +
      x.st.map((s, i) => { const o = OFFS.indexOf(s) >= 0, ds = addD(V.mon, i); return '<div class="off-d' + (o ? ' o' : s === PLUS ? ' p' : '') + (ds === today() ? ' t' : '') + '"><span>' + DAYS[i] + '요일 ' + md(ds) + (ds === today() ? '<i>오늘</i>' : '') + '</span><em>' + (o ? '휴무' : s === '교육' ? '교육' : s === PLUS ? '추가 출근' : '출근') + '</em></div>'; }).join('') +
      '<p class="mw-note">' + hm(p.at) + ' 기준 · 바뀌면 여기에 바로 보여요</p></div></div>';
  }
  // 전체 휴무 = 카톡으로 보내던 공지 표와 같은 내용 · 색. 처음엔 모두 한 화면에, '크게' = 넘겨 보기
  function allHtml() {
    const p = pubs[V.mon], names = [].concat(...people().map(n => (who[n] ? who[n].names : [])));
    const oc = o => (o == null ? 'nd' : o < 10 ? 'o1' : o < 20 ? 'o2' : o < 30 ? 'o3' : 'o4'), sc = { '신청': 's1', '사유': 's2', '휴': 's3', '교육': 's4', '추가출근': 's5' };
    return '<div class="mw-top off-top"><b>전체 휴무</b><button data-off="big">' + (V.big ? '한눈에' : '크게') + '</button><button data-off="my">← 내 휴무</button></div>' +
      '<div class="off-all' + (V.big ? ' bg' : '') + '"><div class="off-ti"><b>' + esc(p.title || '') + ' 룸메이드 휴무</b><span>' + md(p.mon) + ' ~ ' + md(addD(p.mon, 6)) + ' · 빈칸 = 출근</span></div>' +
      '<table><colgroup><col style="width:11.5%"><col style="width:15%">' + '<col>'.repeat(7) + '</colgroup><thead><tr><th>신청순</th><th>직원성명</th>' + DAYS.map((d, i) => '<th>' + d + '<br>' + md(addD(p.mon, i)) + '</th>').join('') + '</tr></thead><tbody>' +
      p.rows.map(x => '<tr class="' + (x.fx ? 'fx' : '') + (names.indexOf(clean(x.n)) >= 0 ? ' me' : '') + '"><td class="' + oc(x.o) + '">' + (x.o == null ? '미신청' : esc(x.o)) + '</td><td class="nm">' + esc(x.n) + '</td>' + x.st.map(s => '<td class="' + (sc[s] || '') + '">' + esc(s === PLUS ? '추가' : s) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  function fit() {
    const box = document.querySelector('#sheet .mw'), a = box && box.querySelector('.off-all'), tb = a && a.querySelector('tbody'); if (!tb) return;
    const n = tb.rows.length || 1, top = tb.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    const rh = V.big ? 30 : Math.max(9, (box.clientHeight - top - 5) / n);
    a.style.setProperty('--rh', rh.toFixed(2) + 'px'); a.style.setProperty('--fs', (V.big ? 15 : Math.min(15, rh * .8)).toFixed(1) + 'px');
  }
  window.addEventListener('resize', () => { if (V && V.page === 'all') fit(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; start(); if (V) draw(); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-off]'); if (!b) return; const k = b.getAttribute('data-off'), v = b.getAttribute('data-v');
    if (k === 'open') return open();
    if (!V) return;
    if (k === 'who') { V.who = v; pickWeek(); }
    else if (k === 'wk') V.mon = v;
    else if (k === 'all') { V.page = 'all'; V.big = false; }
    else if (k === 'my') V.page = 'my';
    else if (k === 'big') V.big = !V.big;
    else if (k === 'ok') { const x = rowOf(pubs[V.mon], V.who); if (x) V.shown[V.mon + '|' + V.who] = sig(x); }
    draw();
  });
  return { btn, draw, back, closed, line };
}

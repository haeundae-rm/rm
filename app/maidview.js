// 📱 메이드 화면으로 보기 (2026-12-30 소장님) — 관리자 화면 위에 휴대폰 크기 창을 띄워 그 메이드의 화면을 그대로 보여 줌
//   창 안 = ../view/ (메이드가 쓰는 app.js 그대로 + 읽기만 하는 저장소). 누른 것은 창 안에서만 바뀌고 저장 · 알림이 안 나감
//   이 파일은 관리자가 단추를 누를 때만 받음 (app.js openMaidView)
const CSS = `
#mview{position:fixed;inset:0;z-index:90;background:#E7ECF3;color:#111827;display:flex;flex-direction:column;font-family:var(--f-body)}
#mview .mvb{flex:none;background:var(--navy);color:#fff;padding:calc(8px + env(safe-area-inset-top)) 14px 8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#mview .mvb>b{font-size:16px;margin-right:4px}
#mview button,#mview select{font:700 14px var(--f-body);min-height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#fff;padding:0 12px;cursor:pointer}
#mview select{background:#fff;color:#111827;min-width:150px}
#mview button:disabled{opacity:.4;cursor:default}
#mview .mvs{display:flex}#mview .mvs button{border-radius:0}#mview .mvs button:first-child{border-radius:10px 0 0 10px}#mview .mvs button:last-child{border-radius:0 10px 10px 0;border-left:0}
#mview .mvs button[aria-pressed="true"]{background:#fff;color:var(--navy)}
#mview .mvx{margin-left:auto;background:#fff;color:var(--navy)}
#mview .mvn{flex:none;background:#FFF4D6;color:#5A4300;font-size:14px;font-weight:700;line-height:1.4;padding:8px 14px;text-align:center;word-break:keep-all}
#mview .mvn.on{background:#FFD98A}
#mview .mvw{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:14px}
#mview iframe{display:block;border:0;background:var(--bg);width:var(--w);height:min(100%,var(--h));border-radius:22px;box-shadow:0 0 0 9px #1B2433,0 14px 34px rgba(15,23,42,.35)}
@media (max-width:560px){#mview .mvs,#mview .mvb>b{display:none}#mview .mvb{flex-wrap:nowrap;padding-left:8px;padding-right:8px;gap:6px}#mview select{flex:1;min-width:0}#mview button{padding:0 10px;white-space:nowrap}
 #mview .mvn{font-size:13px;padding:6px 10px}#mview .mvw{padding:0}#mview iframe{width:100%;height:100%;border-radius:0;box-shadow:none}}`;
const SIZE = [['갤럭시', 360, 780], ['아이폰', 390, 844]];
const NOTE = '보기 전용이에요. 여기서 누른 것은 저장되지 않고 메이드 휴대폰에도 안 가요.';
let el = null, L = [], cur = '', size = 0, noReg = false, n = 0, frame = null, o = null;

// opt: { list: [{ pick, label }] 오늘 배정된 분, rest: [이름] 오늘 배정 없는 등록 휴대폰, name: 처음 볼 분, ver, esc }
export function open(opt) {
  o = opt; L = opt.list.concat(opt.rest.map(x => ({ pick: x, label: x })));
  if (!L.length) return false;
  const f = L.filter(x => x.pick === opt.name || x.label.split('·').indexOf(opt.name) >= 0)[0] || L[0]; cur = f.pick;
  if (!document.getElementById('mvcss')) { const s = document.createElement('style'); s.id = 'mvcss'; s.textContent = CSS; document.head.appendChild(s); }
  close();
  const op = (a, t) => (a.length ? '<optgroup label="' + t + '">' + a.map(x => '<option value="' + o.esc(x.pick) + '">' + o.esc(x.label) + '</option>').join('') + '</optgroup>' : '');
  el = document.createElement('div'); el.id = 'mview'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '메이드 화면으로 보기');
  el.innerHTML = '<div class="mvb"><b>📱 메이드 화면으로 보기</b><button data-mv="-1" aria-label="앞 사람">◀</button><select aria-label="메이드 고르기">' + op(L.slice(0, opt.list.length), '오늘 배정') + op(L.slice(opt.list.length), '오늘 배정 없음') + '</select><button data-mv="1" aria-label="다음 사람">▶</button>' +
    '<span class="mvs">' + SIZE.map((s, i) => '<button data-mvs="' + i + '">' + s[0] + '</button>').join('') + '</span><button data-mvr="1">↺ 처음으로</button><button class="mvx" data-mvx="1">✕ 닫기</button></div><div class="mvn" role="status"></div><div class="mvw"></div>';
  el.addEventListener('click', e => {
    e.stopPropagation();   // 뒤의 관리자 화면이 눌림으로 받지 않게
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mvx) close();
    else if (b.dataset.mvr) load();
    else if (b.dataset.mvs) { size = Number(b.dataset.mvs); fit(); }
    else if (b.dataset.mv) { cur = L[(L.findIndex(x => x.pick === cur) + Number(b.dataset.mv) + L.length) % L.length].pick; load(); }
  });
  el.querySelector('select').addEventListener('change', e => { cur = e.target.value; load(); });
  document.body.appendChild(el); document.documentElement.style.overflow = 'hidden';
  fit(); load(); return true;
}
export function close() { if (!el) return false; el.remove(); el = frame = null; document.documentElement.style.overflow = ''; return true; }
function fit() { el.style.setProperty('--w', SIZE[size][1] + 'px'); el.style.setProperty('--h', SIZE[size][2] + 'px'); el.querySelectorAll('[data-mvs]').forEach((b, i) => b.setAttribute('aria-pressed', i === size)); }
function load() {   // 사람을 바꾸거나 「처음으로」 = 창을 새로 (누른 것이 모두 사라짐)
  n = 0; noReg = false; el.querySelector('select').value = cur;
  frame = document.createElement('iframe'); frame.title = '메이드 화면'; frame.src = new URL('../view/index.html?v=' + encodeURIComponent(o.ver), import.meta.url).href + '#' + encodeURIComponent(cur);   // 이름은 # 뒤 = 서버로 안 나감
  el.querySelector('.mvw').replaceChildren(frame); note();
}
function note() {
  const b = el.querySelector('.mvn'); b.classList.toggle('on', n > 0);
  b.textContent = n ? '연습으로 누른 것 ' + n + '번 · 실제로는 저장되지 않았어요. 「처음으로」를 누르면 지금 진짜 화면으로 돌아가요.' : NOTE + (noReg ? ' (등록된 휴대폰이 없는 분이라 이름으로만 보여 드려요)' : '');
}
window.addEventListener('message', e => {
  if (!el || !frame || e.source !== frame.contentWindow || e.origin !== location.origin || !e.data || !e.data.rmview) return;
  if (e.data.n) n = e.data.n; if ('reg' in e.data) noReg = !e.data.reg;
  note();
});
window.addEventListener('keydown', e => { if (el && e.key === 'Escape') close(); });

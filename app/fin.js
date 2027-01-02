// 🎆 오늘 정비 끝 화면 「밤바다 불꽃」 + 키 반납 (2027-01-02 소장님) — 예전 색종이 · 「오늘 끝」 카드 · 키 반납 창 세 가지를 한 화면으로
//   마지막 객실 완료 → 끝낸 실 수만큼 불꽃(최대 12발) → 받은 키가 있으면 같은 화면 아래에서 반납 칸이 올라옴 → 모두 반납하면 인사 뒤 닫힘
//   언제 띄우고 닫을지는 app.js(finCard · keyGate)가 정함. 여기는 그림과 창만. 모양은 night.css 「.fin」
//   안내 글자가 늘 반납 칸 바로 위에 오게 하고, 수평선은 그 글자 위에 맞춤 → 키가 많거나 휴대폰이 작아도 안 겹침
let el = null, busyEnd = 0, endT = 0, busyT = 0, raf = 0, onEnd = null, last = '', ro = null, N = 0, t0 = 0, sky = null, snd = null;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
// 불꽃 자리 [가로 %, 높이 %, 크기] · 마지막 한 발은 늘 가운데 크게
const SPOT = [[.27, .5, 96], [.74, .36, 104], [.5, .63, 78], [.2, .28, 86], [.8, .6, 84], [.42, .34, 100], [.64, .52, 88], [.14, .58, 74], [.58, .26, 92], [.34, .64, 80], [.86, .4, 82]], BIG = [.54, .42, 150];
const COL = ['245,200,112', '255,226,168', '244,172,104', '198,216,246'];
export const shots = n => { const k = Math.max(1, Math.min(12, Math.round(n) || 1)), gap = Math.min(.45, 3 / k); return Array.from({ length: k }, (_, i) => ({ s: i === k - 1 ? BIG : SPOT[i % SPOT.length], t: i * gap, c: i === k - 1 ? COL[0] : COL[i % COL.length], i })); };
export const pops = n => (calm() ? [.3] : shots(n).map(s => s.t + .55));   // 터지는 시각(초) — 소리를 여기에 맞춤
const hush = () => { if (snd) snd.stop(); snd = null; };
const lastShot = n => { const L = shots(n); return L[L.length - 1].t; };

export function burst(c, W, H, b, t) {
  const u = t - b.t; if (u < 0 || u > 3.7) return;
  const z = Math.max(.42, Math.min(1, H / 296)), x = W / 2 + (b.s[0] - .5) * Math.min(W, 760), y0 = H * b.s[1], R = b.s[2] * z, rise = .55, rgba = a => 'rgba(' + b.c + ',' + a.toFixed(3) + ')';
  if (u < rise) {
    const p = 1 - (1 - u / rise) * (1 - u / rise), y = H + (y0 - H) * p, y2 = Math.min(H, y + 54), g = c.createLinearGradient(0, y, 0, y + 54);
    g.addColorStop(0, rgba(.9)); g.addColorStop(1, rgba(0)); c.strokeStyle = g; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y2); c.stroke(); return;
  }
  const v = u - rise, life = Math.max(0, 1 - v / 3.1); if (!life) return;
  if (v < .5) { const r = R * 1.5, g = c.createRadialGradient(x, y0, 0, x, y0, r); g.addColorStop(0, rgba(.32 * (1 - v / .5))); g.addColorStop(1, rgba(0)); c.fillStyle = g; c.fillRect(x - r, y0 - r, r * 2, r * 2); }
  const far = q => 1 - Math.exp(-2.9 * Math.max(0, q)), q1 = Math.max(0, v * .42 - .02), a = far(v), e = far(q1), ga = 9 * v * v * z, ge = 9 * q1 * q1 * z, f = Math.pow(life, 1.15), M = 96;
  for (let k = 0; k < 3; k++) {   // 밝기 세 묶음 × (꼬리 · 가운데 · 앞) — 한 번에 그어 오래된 휴대폰에서도 가볍게
    const al = f * (.62 + k * .19), L = [];
    for (let j = k; j < M; j += 3) { const th = j * 2.39996, r = R * Math.sqrt(rnd(j + b.i * 97) * .94 + .06), cs = Math.cos(th) * r, sn = Math.sin(th) * r; L.push([x + cs * e, y0 + sn * e + ge, x + cs * a, y0 + sn * a + ga]); }
    [[0, .4, .16], [.4, .75, .48], [.75, 1, 1]].forEach(s => { c.strokeStyle = rgba(al * s[2]); c.lineWidth = 1.3; c.beginPath(); L.forEach(p => { c.moveTo(p[0] + (p[2] - p[0]) * s[0], p[1] + (p[3] - p[1]) * s[0]); c.lineTo(p[0] + (p[2] - p[0]) * s[1], p[1] + (p[3] - p[1]) * s[1]); }); c.stroke(); });
    c.fillStyle = rgba(al); c.beginPath(); L.forEach(p => { c.moveTo(p[2] + 1.15, p[3]); c.arc(p[2], p[3], 1.15, 0, 7); }); c.fill();
  }
}
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
function layout() {   // 밤하늘 · 바다 바탕은 한 번만 그려 둠
  if (!el) return;
  const cv = el.querySelector('canvas'), W = el.clientWidth, A = el.clientHeight; if (!W || !A) return;
  const d = Math.min(W > 700 ? 1.5 : 2, window.devicePixelRatio || 1), H = Math.max(50, Math.round(el.querySelector('.fin-say').offsetTop - 14));
  if (sky && sky.W === W && sky.A === A && sky.H === H) return;
  cv.width = Math.round(W * d); cv.height = Math.round(A * d);
  const bg = mk(W * d, A * d), c = bg.getContext('2d'); c.scale(d, d);
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#071226'); g.addColorStop(1, '#1B3763'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createLinearGradient(0, H, 0, A); g.addColorStop(0, '#132A4D'); g.addColorStop(.5, '#0A1830'); c.fillStyle = g; c.fillRect(0, H, W, A - H);
  for (let i = 0; i < 46; i++) { c.fillStyle = 'rgba(255,255,255,' + (.1 + .28 * rnd(i + 5)) + ')'; c.beginPath(); c.arc(rnd(i) * W, rnd(i + 50) * H * .8, .4 + .5 * rnd(i + 9), 0, 7); c.fill(); }
  c.fillStyle = '#0B1A33'; for (let i = 0; i * 9 < W * .3; i++) { const w = 8 + rnd(i + 70) * 13, h = 6 + rnd(i + 30) * 26; c.fillRect(W * .74 + i * 9, H - h, w, h); }
  sky = { W, A, H, d, bg, fx: mk(W * d, H * d) };
  if (!raf) frame(calm() ? 99 : (performance.now() - t0) / 1000);
}
function frame(t) {
  if (!sky || !el) return;
  const { W, A, H, d, bg, fx } = sky, c = el.querySelector('canvas').getContext('2d'), f = fx.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.drawImage(bg, 0, 0);
  if (N && t < lastShot(N) + 3.8) {
    f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, fx.width, fx.height); f.scale(d, d); f.globalCompositeOperation = 'lighter';
    shots(N).forEach(b => burst(f, W, H, b, t));
    c.globalCompositeOperation = 'lighter'; c.drawImage(fx, 0, 0);
    c.setTransform(1, 0, 0, -.5, 0, H * d * 1.5); c.globalAlpha = .3; c.drawImage(fx, 0, 0);   // 바다에 비친 불꽃
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  c.setTransform(d, 0, 0, d, 0, 0);
  for (let i = 0; i < 70; i++) { const y = H + 2 + Math.pow(i / 70, 1.5) * (A - H) * .55, w = (14 + rnd(i) * 60) * (1 + i / 40), x = (((rnd(i + 11) * W + Math.sin(Math.min(t, 20) * .7 + i) * 7) % W) + W) % W; c.fillStyle = 'rgba(10,24,48,' + (.34 + .3 * rnd(i + 4)) + ')'; c.fillRect(x - w / 2, y, w, 1 + i / 38); }
  c.fillStyle = 'rgba(221,185,112,.5)'; c.fillRect(0, H - .5, W, 1);
}
function run() { cancelAnimationFrame(raf); raf = 0; const stop = lastShot(N) + 3.9, step = () => { const t = (performance.now() - t0) / 1000; frame(t); raf = t < stop && el ? requestAnimationFrame(step) : 0; }; step(); }

function build(o) {
  drop();
  el = document.createElement('div'); el.id = 'fin'; el.className = 'fin'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '오늘 정비 끝');
  el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="fin-sky"><div class="fin-say"><p class="fin-n">' + o.n + '<small>실</small></p><b>오늘 정비를 모두 마쳤어요</b><span>' + o.name + ' 님, 수고하셨습니다</span></div></div><div class="fin-sh"></div>';
  el.addEventListener('click', e => { if (e.target.closest('.fin-sh') || Date.now() - el._at < 700) return; if (endT) close(); else if (busyEnd) { hush(); skip(); } });
  el._at = Date.now(); document.body.appendChild(el);
  put(o.html || '');
  ro = window.ResizeObserver ? new ResizeObserver(layout) : null; if (ro) { ro.observe(el); ro.observe(el.querySelector('.fin-sh')); }
}
function put(html) { if (html === last && el.querySelector('.fin-sh').innerHTML) return; last = html; el.querySelector('.fin-sh').innerHTML = html; el.classList.toggle('bare', !html); layout(); }
function skip() { clearTimeout(busyT); busyEnd = 0; if (onEnd) onEnd(); }
function drop() { hush(); clearTimeout(busyT); clearTimeout(endT); cancelAnimationFrame(raf); busyEnd = endT = raf = 0; if (ro) ro.disconnect(); ro = null; if (el) el.remove(); el = null; sky = null; last = ''; }

// 축하 시작. o = { n: 실 수, name: 이름(안전한 글), html: 미리 자리 잡을 반납 칸 ('' = 키 없음), done: 불꽃이 끝나면 부를 것, sound: 소리를 내고 { stop } 을 돌려주는 것 }
export function party(o) {
  N = calm() ? 0 : o.n; t0 = performance.now(); build(o); onEnd = o.done;
  const ms = N ? Math.round((lastShot(N) + (o.html ? 2.4 : 3.6)) * 1000) : 2500;
  busyEnd = Date.now() + ms; busyT = setTimeout(skip, ms);
  requestAnimationFrame(() => { if (el) el.classList.add('on'); }); if (N) run(); snd = (o.sound && o.sound()) || null;
}
export const busy = () => !!el && busyEnd > 0;
export const ending = () => !!el && !!endT;
export const sheetOn = () => !!el && el.classList.contains('keys');
// 반납 칸 보이기. 앱을 다시 열었을 때는 불꽃 없이 잔잔한 밤바다로
export function sheet(o) {
  if (!el) { N = 0; t0 = performance.now(); build(o); requestAnimationFrame(() => { if (el) el.classList.add('on', 'keys'); }); }
  else { put(o.html); el.classList.add('keys'); }
}
export function finish(html, ms) { if (!el || endT) return; put(html); endT = setTimeout(close, ms); }
export function close() { if (!el) return; hush(); const o = el; el = null; clearTimeout(busyT); clearTimeout(endT); cancelAnimationFrame(raf); busyEnd = endT = raf = 0; if (ro) ro.disconnect(); ro = null; sky = null; last = ''; o.classList.add('out'); o.removeAttribute('id'); setTimeout(() => o.remove(), 300); }

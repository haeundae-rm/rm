// 🎂 생일 축하 화면 「이름을 쓰는 불꽃」 (2027-01-02 소장님 고름, 예전 보라색 하늘 · 하트 · 색종이 대신)
//   생일 공지(서버 함수 bdayNotice, id 'hub-bday-…')를 처음 열 때 화면 전체로:
//   ① 밤바다 수평선 위 케이크와 촛불 하나 ② 「촛불 끄기」 → 불꽃 한 발이 터지고 흩어진 빛이 모여 이름을 씀 (생일 축하 노래, 소리 켠 휴대폰만)
//   ③ 「축하 카드 보기」 → 원래 공지 창. 바탕과 둘레 불꽃은 fin.js 「밤바다 불꽃」과 같은 것. 움직임 줄이기 설정 휴대폰은 다 써진 이름만 조용히
import { burst } from './fin.js?v=2027.01.02-9';
const CSS = `
.bd{position:fixed;inset:0;z-index:80;overflow:hidden;color:#fff;text-align:center;background:#0A1830;opacity:0;transition:opacity .6s;word-break:keep-all}
.bd.on{opacity:1}.bd.out{opacity:0;transition:opacity .45s;pointer-events:none}
.bd canvas{position:absolute;inset:0;width:100%;height:100%}
.bd button{cursor:pointer;border:0}
.bd-x{position:absolute;top:calc(8px + var(--sat));right:10px;z-index:2;height:44px;padding:0 12px;background:none;color:rgba(255,255,255,.76);font:500 15px var(--f-body)}
.bd-a,.bd-z{position:absolute;left:0;right:0;top:64%;bottom:calc(24px + var(--sab));max-width:420px;margin:0 auto;padding:0 20px;display:flex;flex-direction:column;align-items:center;transition:opacity .7s,transform .7s,visibility .7s}
.bd b{font-size:23px;line-height:1.3;font-weight:600;letter-spacing:-.02em;overflow-wrap:anywhere}.bd span{margin-top:6px;font-size:17px;line-height:1.5;color:rgba(255,255,255,.84);max-width:290px}
.bd-go{margin-top:auto;flex:none;height:56px;padding:0 32px;border-radius:16px;background:#E3BE74;color:#10233F;font:700 18px var(--f-body)}.bd-go:active{opacity:.85}
.bd-z{opacity:0;visibility:hidden;transform:translateY(12px)}.bd-z b{font-size:28px;font-weight:700}
.bd.go .bd-a{opacity:0;visibility:hidden;transform:translateY(-8px)}.bd.end .bd-z{opacity:1;visibility:visible;transform:none}
@media (max-height:640px){.bd b{font-size:19px}.bd-z b{font-size:23px}.bd span{font-size:15px;margin-top:3px}.bd-go{height:50px}.bd-a,.bd-z{top:62.5%;bottom:calc(14px + var(--sab))}}
@media (prefers-reduced-motion:reduce){.bd,.bd *{transition:none!important}}
`;
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calmQ = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
const cl = x => Math.max(0, Math.min(1, x)), ease = x => { x = cl(x); return x * x * (3 - 2 * x); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const FONT = '"Pretendard Variable",Pretendard,"Noto Sans KR","Apple SD Gothic Neo",sans-serif';

const BOOM = 2.0;        // 이름 불꽃이 터지는 때 (촛불 끈 뒤 초)
const TEXT = 3.6;        // 축하 글이 나오는 때
// 둘레 불꽃 [가로, 높이, 크기, 터지는 때] — 이름을 가리지 않는 위와 아래 자리만
const SIDE = [[.2, .15, 56, 4.9], [.82, .17, 62, 5.6], [.17, .76, 54, 6.8], [.84, .74, 58, 7.5], [.5, .12, 62, 8.7], [.3, .8, 56, 10.2], [.8, .14, 64, 11], [.52, .78, 58, 12.2]]
  .map((b, i) => ({ s: b, t: b[3] - .55, c: ['198,216,246', '245,200,112', '244,172,104', '255,226,168'][i % 4], i: i + 3 }));

// 긴 이름(외국인)은 띄어쓰기에서 두세 줄로
function lines(n) { const L = []; n.trim().split(/\s+/).forEach(w => { const l = L.length - 1; if (l >= 0 && ((L[l] + ' ' + w).length <= 8 || l >= 2)) L[l] += ' ' + w; else L.push(w); }); return L; }
// 이름 글자를 빛 알갱이 자리로
function namePts(name, W, top, bot) {
  const L = lines(name), c = mk(W, bot - top), x = c.getContext('2d'); let s = 92; x.textAlign = 'center'; x.textBaseline = 'middle';
  const f = () => { x.font = '700 ' + s + 'px ' + FONT; }; f(); while (s > 22 && (Math.max(...L.map(l => x.measureText(l).width)) > W * .8 || L.length * s * 1.15 > c.height)) { s -= 2; f(); }
  const y0 = c.height / 2 - (L.length - 1) * s * .57, put = (g, col) => { g.fillStyle = col; L.forEach((l, i) => g.fillText(l, W / 2, y0 + i * s * 1.14)); }; put(x, '#fff');
  const d = x.getImageData(0, 0, c.width, c.height).data, P = []; let area = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) area++;
  const st = Math.max(1.7, Math.sqrt(area / 1150));
  for (let y = 0; y < c.height; y += st) for (let X = 0; X < c.width; X += st) if (d[((y | 0) * c.width + (X | 0)) * 4 + 3] > 128) P.push([X + (rnd(P.length + 1) - .5) * st * .9, y + top + (rnd(P.length + 777) - .5) * st * .9]);
  const gl = mk(W * 2, c.height * 2), g = gl.getContext('2d'); g.scale(2, 2); g.font = x.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(255,190,90,.9)'; g.shadowBlur = 44; put(g, 'rgba(255,206,120,.34)');
  return { P, gl, st, top, h: c.height };
}
function glow(f, x, y, r, a) { const g = f.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,200,112,' + a + ')'); g.addColorStop(1, 'rgba(255,200,112,0)'); f.fillStyle = g; f.fillRect(x - r, y - r, r * 2, r * 2); }
function flame(f, x, y, h, t, k) {
  const b = (Math.sin(t * 5.2) * .6 + Math.sin(t * 8.7) * .4) * 2.4 * (h / 26), g = f.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, '#FFD98A'); g.addColorStop(.55, '#FFF3D2'); g.addColorStop(1, '#FFB458');
  f.globalAlpha = k; f.fillStyle = g; f.beginPath(); f.moveTo(x + b, y - h); f.bezierCurveTo(x + h * .2 + b * .5, y - h * .62, x + h * .5, y - h * .02, x, y); f.bezierCurveTo(x - h * .5, y - h * .02, x - h * .2 + b * .5, y - h * .62, x + b, y - h); f.fill(); f.globalAlpha = 1;
}
// 케이크와 촛불 하나. u = 촛불 끈 뒤 초 (끄기 전 -1)
function cake(f, W, H, t, u) {
  const x = W / 2, k = Math.min(1, H / 440), on = u < 0 ? 1 : 1 - ease(u / .35), fade = u < 0 ? 1 : 1 - ease((u - .5) / 1.1); if (fade <= 0) return;
  const top = H - 132 * k; f.save(); f.globalAlpha = fade;
  if (on > .01) glow(f, x, top - 58 * k, 190 * k, .3 * on * (1 + .06 * Math.sin(t * 6)));
  const l = .25 + .75 * on, m = (a, b) => Math.round(a + (b - a) * l), rr = [9 * k, 9 * k, 3 * k, 3 * k];
  const box = (w, y, h) => { f.beginPath(); if (f.roundRect) f.roundRect(x - w / 2, y, w, h, rr); else f.rect(x - w / 2, y, w, h); f.fill(); };   // 오래된 휴대폰은 roundRect 가 없음
  const tier = (w, y, h) => {
    const g = f.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgb(' + m(52, 255) + ',' + m(70, 236) + ',' + m(106, 206) + ')'); g.addColorStop(1, 'rgb(' + m(30, 128) + ',' + m(48, 104) + ',' + m(82, 112) + ')'); f.fillStyle = g; box(w, y, h);
    f.strokeStyle = 'rgba(221,185,112,' + (.3 + .6 * on) + ')'; f.lineWidth = 1.2; f.beginPath(); f.moveTo(x - w / 2 + 1, y + h - 7 * k); f.lineTo(x + w / 2 - 1, y + h - 7 * k); f.stroke();
    const s = f.createLinearGradient(x - w / 2, 0, x + w / 2, 0); [[0, .55], [.35, 0], [.65, 0], [1, .55]].forEach(a => s.addColorStop(a[0], 'rgba(7,18,38,' + a[1] + ')')); f.fillStyle = s; box(w, y, h);
  };
  tier(170 * k, H - 66 * k, 62 * k); tier(112 * k, top + 14 * k, 53 * k);
  f.strokeStyle = 'rgba(221,185,112,' + (.45 + .5 * on) + ')'; f.lineWidth = 1.6; f.beginPath(); f.moveTo(x - 104 * k, H - 3); f.lineTo(x + 104 * k, H - 3); f.stroke();
  const g = f.createLinearGradient(0, top - 42 * k, 0, top + 14 * k); g.addColorStop(0, on > .5 ? '#FFF4DC' : '#8A93A8'); g.addColorStop(1, '#C9A25C'); f.fillStyle = g; f.fillRect(x - 2.6 * k, top - 42 * k, 5.2 * k, 56 * k); f.restore();
  if (on > .01) flame(f, x + (u > 0 ? u * 18 : 0), top - 44 * k, 27 * k * (.4 + .6 * on), t, on);
  if (u > 0) for (let i = 0; i < 14; i++) { const a = u - i * .06; if (a < .1 || a > 1.7) continue; f.fillStyle = 'rgba(200,212,235,' + (.16 * (1 - a / 1.7) * fade + .03) + ')'; f.beginPath(); f.arc(x + Math.sin(a * 4 + i * .2) * 7 * a, top - 48 * k - a * 52, 1.5 + a * 4, 0, 7); f.fill(); }   // 연기
}
function nameFx(f, W, H, n, t, u) {
  cake(f, W, H, t, u); if (u < .9) return;
  const x = W / 2, y = H * .39, k = Math.min(1, W / 380);
  if (u < BOOM) { const p = cl((u - .9) / (BOOM - .9)), e = 1 - (1 - p) * (1 - p), Y = H - 120 + (y - H + 120) * e, g = f.createLinearGradient(0, Y, 0, Y + 80); g.addColorStop(0, 'rgba(255,226,168,.95)'); g.addColorStop(1, 'rgba(255,226,168,0)'); f.strokeStyle = g; f.lineWidth = 1.8; f.beginPath(); f.moveTo(x, Y); f.lineTo(x, Math.min(H, Y + 80)); f.stroke(); return; }
  const v = u - BOOM; if (v < .7) glow(f, x, y, 260 * k, .5 * (1 - v / .7));
  f.globalAlpha = .75; SIDE.forEach(b => burst(f, W, H, b, u)); f.globalAlpha = 1;
  const done = ease((v - 1.6) / 1.4); if (done > 0) { f.globalAlpha = done * (.86 + .14 * Math.sin(t * 1.6)); f.drawImage(n.gl, 0, n.top, W, n.h); f.globalAlpha = 1; }
  const far = 1 - Math.exp(-2.6 * v), B = [[], [], []], z = Math.max(1.5, Math.min(2.2, n.st * .62));
  n.P.forEach((p, i) => {   // 터져 퍼졌다가(ex, ey) 제 글자 자리(p)로 모임
    const th = i * 2.39996, r = 165 * k * Math.sqrt(rnd(i) * .95 + .05), ex = x + Math.cos(th) * r * far, ey = y + Math.sin(th) * r * far + 7 * v * v, m = ease((v - .75 - rnd(i + 400) * .7) / 1.35), sw = Math.sin(m * Math.PI) * 12 * (rnd(i + 90) - .5) * 2;
    const tw = m < 1 ? .75 : .55 + .45 * Math.sin(t * (1.4 + rnd(i + 7) * 2.2) + i); B[tw > .82 ? 2 : tw > .5 ? 1 : 0].push(ex + (p[0] - ex) * m + sw, ey + (p[1] - ey) * m - Math.abs(sw) * .5);
  });
  B.forEach((L, i) => { f.fillStyle = ['rgba(244,182,98,.72)', 'rgba(255,214,140,.92)', 'rgba(255,246,222,1)'][i]; for (let j = 0; j < L.length; j += 2) f.fillRect(L[j] - z / 2, L[j + 1] - z / 2, z, z); });
  if (v < 1) { f.strokeStyle = 'rgba(255,220,150,' + (.5 * (1 - v)) + ')'; f.lineWidth = 1.1; f.beginPath(); const q = 1 - Math.exp(-2.6 * v * .55); n.P.forEach((p, i) => { if (i % 5) return; const th = i * 2.39996, r = 165 * k * Math.sqrt(rnd(i) * .95 + .05), c = Math.cos(th) * r, s = Math.sin(th) * r; f.moveTo(x + c * q, y + s * q); f.lineTo(x + c * far, y + s * far + 7 * v * v); }); f.stroke(); }
}

// 🎵 생일 축하 노래(전래 곡조)를 피아노 왈츠로 + 먼 불꽃 소리 — 녹음 파일 없이 그 자리에서 만듦. 돌려준 stop() = 부드럽게 끝
function song(c) {
  const out = c.createGain(), lim = c.createDynamicsCompressor(), sr = c.sampleRate; lim.threshold.value = -14; lim.ratio.value = 5; out.connect(lim); lim.connect(c.destination);
  const n = sr * 2.6 | 0, b = c.createBuffer(2, n, sr); for (let h = 0; h < 2; h++) { const d = b.getChannelData(h); let y = 0; for (let i = 0; i < n; i++) { const k = 1 - i / n; y += ((Math.random() * 2 - 1) - y) * (.15 + .8 * k * k); d[i] = y * Math.pow(k, 2.6); } }
  const rev = c.createConvolver(), wet = c.createGain(); rev.buffer = b; wet.gain.value = .45; rev.connect(wet); wet.connect(out);
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), osc = (f, t, dur, v, a) => { const s = c.createOscillator(), g = c.createGain(); s.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(g); g.connect(out); g.connect(rev); s.start(t); s.stop(t + dur + .05); };
  const bell = (m, t, v) => { const f = hz(m); osc(f, t, 2.2, v, .005); osc(f * 2.001, t, 1.1, v * .28, .005); osc(f * 3.99, t, .4, v * .12, .004); };
  const piano = (m, t, v) => { const f = hz(m); [[1, 1, 2.4], [2, .4, 1.6], [3, .16, 1], [4, .07, .7]].forEach(h => osc(f * h[0], t, h[2], v * h[1], .012)); osc(f * 1.0015, t, 2.1, v * .4, .014); };
  const B = .52, T0 = c.currentTime, T = T0 + 1.1;
  const M = [[67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2], [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2], [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1.1], [72, 3]];
  let t = 0; M.forEach(x => { piano(x[0], T + t * B, .15); t += x[1]; });
  [[48, 64, 67], [43, 62, 65], [43, 62, 65], [48, 64, 67], [48, 64, 70], [53, 60, 65], [48, 64, 67], [48, 64, 67]].forEach((h, i) => { const s = T + (1 + i * 3) * B; piano(h[0], s, .1); if (i < 7) [1, 2].forEach(j => h.slice(1).forEach(m => piano(m, s + j * B, .032))); });
  [72, 76, 79, 84].forEach((m, i) => bell(m, T + (t - 3) * B + .35 + i * .16, .05));
  const nb = c.createBuffer(1, sr, sr), d = nb.getChannelData(0); for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1;
  [BOOM, ...SIDE.map(b => b.t + .55)].forEach((x, i) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), t = T0 + x; s.buffer = nb; q.type = 'lowpass'; q.frequency.setValueAtTime(1300, t); q.frequency.exponentialRampToValueAtTime(180, t + .7); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(i ? .13 : .5, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .8); s.connect(q); q.connect(g); g.connect(out); g.connect(rev); s.start(t); s.stop(t + .9); });
  return { stop() { try { const t = c.currentTime; out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + .4); setTimeout(() => out.disconnect(), 600); } catch (e) {} } };
}

/**
 * 생일 화면 띄우기. opt = { name, msg(축하 글 아래 한 줄), audio: () => 소리 켠 휴대폰이면 AudioContext, 껐으면 null, done: () => {} (닫힌 뒤 원래 공지 창) }
 */
export function showBday(opt) {
  if (!document.getElementById('bdcss')) { const s = document.createElement('style'); s.id = 'bdcss'; s.textContent = CSS; document.head.appendChild(s); }
  const old = document.querySelector('.bd'); if (old) old.remove();
  const name = String(opt.name || '').trim().slice(0, 24) || '축하해요', calm = calmQ();
  const el = document.createElement('div'); el.className = 'bd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', name + ' 님 생일 축하');
  el.innerHTML = '<canvas aria-hidden="true"></canvas><button class="bd-x" data-bd="skip">건너뛰기</button>' +
    '<div class="bd-a"><b>오늘은 ' + esc(name) + ' 님의 생일이에요</b><span>마음속으로 소원을 빌어 주세요</span><button class="bd-go" data-bd="blow">촛불 끄기</button></div>' +
    '<div class="bd-z"><b>생일 축하합니다</b><span>' + esc(opt.msg || '늘 고맙습니다. 오늘 하루 가장 행복하세요!') + '</span><button class="bd-go" data-bd="card">축하 카드 보기</button></div>';
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  const cv = el.querySelector('canvas'), t0 = performance.now(); let S = null, raf = 0, tap = 0, snd = null, closed = false, endT = 0;
  function layout() {   // 밤하늘 · 바다 바탕과 이름 자리는 크기가 바뀔 때만 다시
    const W = el.clientWidth, A = el.clientHeight; if (closed || !W || !A || (S && S.W === W && S.A === A)) return;
    const d = Math.min(W > 700 ? 1.5 : 2, window.devicePixelRatio || 1), H = Math.round(A * .6); cv.width = W * d; cv.height = A * d;
    const bg = mk(W * d, A * d), c = bg.getContext('2d'); c.scale(d, d);
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#071226'); g.addColorStop(1, '#1B3763'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createLinearGradient(0, H, 0, A); g.addColorStop(0, '#132A4D'); g.addColorStop(.5, '#0A1830'); c.fillStyle = g; c.fillRect(0, H, W, A - H);
    for (let i = 0; i < 54; i++) { c.fillStyle = 'rgba(255,255,255,' + (.1 + .32 * rnd(i + 5)) + ')'; c.beginPath(); c.arc(rnd(i) * W, rnd(i + 50) * H * .9, .4 + .5 * rnd(i + 9), 0, 7); c.fill(); }
    c.fillStyle = '#0B1A33'; for (let i = 0; i * 9 < W * .3; i++) { const w = 8 + rnd(i + 70) * 13, h = 6 + rnd(i + 30) * 26; c.fillRect(W * .74 + i * 9, H - h, w, h); }
    S = { W, A, H, d, bg, fx: mk(W * d, H * d), nm: namePts(name, Math.round(W), Math.round(H * .16), Math.round(H * .62)) }; if (calm) frame();
  }
  function frame() {
    if (!S || closed) return; const { W, A, H, d, bg, fx, nm } = S, now = performance.now(), t = calm ? 2 : (now - t0) / 1000, u = tap ? (calm ? 40 : (now - tap) / 1000) : -1, c = cv.getContext('2d'), f = fx.getContext('2d');
    f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fx.width, fx.height); f.setTransform(d, 0, 0, d, 0, 0); nameFx(f, W, H, nm, t, u);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(bg, 0, 0); c.drawImage(fx, 0, 0);
    c.setTransform(1, 0, 0, -.55, 0, H * d * 1.55); c.globalAlpha = .34; c.drawImage(fx, 0, 0); c.globalAlpha = 1; c.setTransform(d, 0, 0, d, 0, 0);   // 바다에 비친 빛
    for (let i = 0; i < 70; i++) { const y = H + 2 + Math.pow(i / 70, 1.5) * (A - H) * .7, w = (14 + rnd(i) * 60) * (1 + i / 40), x = (((rnd(i + 11) * W + Math.sin(t * .7 + i) * 7) % W) + W) % W; c.fillStyle = 'rgba(10,24,48,' + (.34 + .3 * rnd(i + 4)) + ')'; c.fillRect(x - w / 2, y, w, 1 + i / 38); }
    const g = c.createLinearGradient(0, H + 2, 0, A); g.addColorStop(0, 'rgba(10,24,48,0)'); g.addColorStop(.16, 'rgba(10,24,48,.74)'); g.addColorStop(1, 'rgba(10,24,48,.95)'); c.fillStyle = g; c.fillRect(0, H, W, A - H);   // 글자 잘 보이게
    c.fillStyle = 'rgba(221,185,112,.5)'; c.fillRect(0, H - .5, W, 1);
  }
  const loop = () => { if (closed) return; frame(); raf = requestAnimationFrame(loop); };
  const ro = window.ResizeObserver ? new ResizeObserver(layout) : null, fit = () => layout();
  const close = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); clearTimeout(endT); if (ro) ro.disconnect(); else removeEventListener('resize', fit); if (snd) snd.stop(); el.classList.add('out'); setTimeout(() => { el.remove(); try { opt.done && opt.done(); } catch (e) {} }, 480); };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-bd]'); if (!b) return; const k = b.getAttribute('data-bd');
    if (k === 'skip' || k === 'card') { close(); return; }
    if (k === 'blow' && !tap) {
      tap = performance.now(); el.classList.add('go');
      try { if (navigator.vibrate) navigator.vibrate([40, 60, 40]); } catch (er) {}
      try { const c = opt.audio && opt.audio(); if (c) snd = song(c); } catch (er) {}
      if (calm) { frame(); el.classList.add('end'); } else endT = setTimeout(() => el.classList.add('end'), TEXT * 1000);
    }
  });
  // 이름 글꼴이 온 다음 시작 (느리면 1.5초만 기다리고 휴대폰 글꼴로)
  const ready = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('700 80px "Pretendard Variable"', name), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  ready.catch(() => {}).then(() => { if (closed) return; layout(); if (ro) ro.observe(el); else addEventListener('resize', fit); if (!calm) loop(); });
  return { close };
}

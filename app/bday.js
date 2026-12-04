// 🎂 생일 축하 화면 (2026-12-04 소장님 「감동이다 할 만큼 멋진 이펙트」)
//   생일 공지(서버 함수 bdayNotice, id 'hub-bday-…')를 처음 열 때 화면 전체로:
//   ① 밤하늘 별빛 + 이름이 한 글자씩 ② 촛불 흔들리는 케이크 → 「촛불 끄기」 누르면 촛불이 꺼지고
//   ③ 불꽃놀이 · 하트 · 색종이 + 생일 축하 멜로디(소리 켠 휴대폰만, 누른 순간이라 아이폰도 남) ④ 「축하 카드 보기」 → 원래 공지 창
//   다른 파일 없이 이 파일 하나(모양 · 그림 · 소리 다 여기서). 움직임 줄이기 설정 휴대폰은 불꽃 없이 조용히
const CSS = `
.bd{position:fixed;inset:0;z-index:80;overflow:hidden;color:#fff;text-align:center;font-family:inherit;
  background:radial-gradient(120% 80% at 50% 0%,#3a2a6b 0%,#1a1640 45%,#0b0b22 100%);opacity:0;transition:opacity .6s}
.bd.on{opacity:1}.bd.out{opacity:0;transition:opacity .5s}
.bd canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bd .bd-st{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;animation:bdtw 2.4s ease-in-out infinite}
@keyframes bdtw{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1.4)}}
.bd .bd-in{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%;padding:28px 20px calc(28px + env(safe-area-inset-bottom));box-sizing:border-box;gap:6px}
.bd .bd-hb{font-size:15px;letter-spacing:.32em;color:#FFD86B;font-weight:700;opacity:0;animation:bdup .9s .3s forwards}
.bd .bd-nm{font-size:40px;font-weight:900;line-height:1.25;margin:4px 0 0;min-height:50px;text-shadow:0 0 18px rgba(255,214,107,.55)}
.bd .bd-nm span{display:inline-block;opacity:0;transform:translateY(14px) scale(.7);animation:bdch .55s cubic-bezier(.2,1.6,.4,1) forwards}
.bd .bd-sub{font-size:17px;color:#E9E3FF;opacity:0;animation:bdup .9s forwards;min-height:24px}
@keyframes bdup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes bdch{to{opacity:1;transform:none}}
.bd .bd-cake{position:relative;width:210px;height:190px;margin:22px 0 8px;opacity:0;animation:bdup 1s forwards}
.bd .bd-cake svg{width:100%;height:100%;overflow:visible}
.bd .bd-fl{transform-origin:50% 100%;animation:bdfl .35s ease-in-out infinite alternate}
@keyframes bdfl{from{transform:scale(1,1) skewX(-3deg)}to{transform:scale(.88,1.12) skewX(4deg)}}
.bd .bd-glow{animation:bdgl 1.2s ease-in-out infinite alternate}@keyframes bdgl{from{opacity:.45}to{opacity:.85}}
.bd.blown .bd-fl,.bd.blown .bd-glow{animation:bdout .4s forwards}@keyframes bdout{to{opacity:0;transform:scale(.2,.1)}}
.bd button{font:inherit;border:0;border-radius:999px;cursor:pointer}
.bd .bd-go{margin-top:14px;padding:16px 30px;font-size:19px;font-weight:800;color:#3a1d00;background:linear-gradient(180deg,#FFE58F,#FFB547);box-shadow:0 6px 24px rgba(255,181,71,.45);opacity:0;animation:bdup .8s forwards,bdpu 1.6s 2s ease-in-out infinite}
@keyframes bdpu{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
.bd .bd-skip{position:absolute;top:calc(12px + env(safe-area-inset-top));right:14px;padding:8px 12px;font-size:13px;color:#CFC8F5;background:rgba(255,255,255,.08)}
.bd .bd-msg{font-size:17px;line-height:1.6;word-break:keep-all;color:#fff;max-width:330px;opacity:0;animation:bdup 1s forwards}
.bd .bd-hide{display:none}
@media (prefers-reduced-motion:reduce){.bd .bd-st,.bd .bd-fl,.bd .bd-glow,.bd .bd-go{animation:none}.bd .bd-nm span,.bd .bd-hb,.bd .bd-sub,.bd .bd-cake,.bd .bd-msg,.bd .bd-go{opacity:1;animation:none;transform:none}}
`;
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

// 케이크 그림 (3단 · 딸기 · 초 3개)
const CAKE = `<svg viewBox="0 0 210 190" aria-hidden="true">
 <defs><linearGradient id="bdc1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3EC"/><stop offset="1" stop-color="#F7B6CB"/></linearGradient>
 <linearGradient id="bdc2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E5"/><stop offset="1" stop-color="#F3D9AE"/></linearGradient>
 <radialGradient id="bdg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD86B" stop-opacity=".9"/><stop offset="1" stop-color="#FFD86B" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="105" cy="178" rx="96" ry="10" fill="#000" opacity=".25"/>
 <rect x="18" y="118" width="174" height="56" rx="10" fill="url(#bdc1)"/>
 <path d="M18 128q14 14 29 0t29 0t29 0t29 0t29 0t29 0v-6H18z" fill="#fff"/>
 <rect x="40" y="76" width="130" height="48" rx="9" fill="url(#bdc2)"/>
 <path d="M40 86q11 11 22 0t22 0t22 0t22 0t21 0t21 0v-6H40z" fill="#fff"/>
 ${[56, 84, 112, 140, 160].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 150 : 152}" r="5" fill="#E53950"/>`).join('')}
 ${[60, 105, 150].map(x => `<g><rect x="${x - 4}" y="44" width="8" height="34" rx="2" fill="#8FC9FF"/><path d="M${x - 4} 52l8-5M${x - 4} 62l8-5M${x - 4} 72l8-5" stroke="#fff" stroke-width="2"/>
   <circle class="bd-glow" cx="${x}" cy="30" r="18" fill="url(#bdg)"/>
   <path class="bd-fl" style="transform-box:fill-box" d="M${x} 16c6 8 7 13 7 17a7 7 0 0 1-14 0c0-4 1-9 7-17z" fill="#FFB020"/>
   <path class="bd-fl" style="transform-box:fill-box" d="M${x} 24c3 5 4 7 4 9a4 4 0 0 1-8 0c0-2 1-4 4-9z" fill="#FFF3B0"/></g>`).join('')}
</svg>`;

// 🎵 생일 축하 노래 멜로디 (전래 곡조, 짧게 · 오르골 소리)
const NOTES = [[392, .3], [392, .15], [440, .45], [392, .45], [523, .45], [494, .9], [392, .3], [392, .15], [440, .45], [392, .45], [587, .45], [523, .9],
  [392, .3], [392, .15], [784, .45], [659, .45], [523, .45], [494, .45], [440, .9], [698, .3], [698, .15], [659, .45], [523, .45], [587, .45], [523, 1.2]];
function melody() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const a = new C(); if (a.state === 'suspended') a.resume();
    let t = a.currentTime + .05; const out = a.createGain(); out.gain.value = .22; out.connect(a.destination);
    NOTES.forEach(([f, d]) => {
      [1, 2].forEach((h, j) => { const o = a.createOscillator(), g = a.createGain(); o.type = j ? 'sine' : 'triangle'; o.frequency.value = f * h;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(j ? .25 : 1, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d * 1.6 + .2);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + d * 1.6 + .25); });
      t += d * 1.05;
    });
    setTimeout(() => { try { a.close(); } catch (e) {} }, (t - a.currentTime + 2) * 1000);
  } catch (e) {}
}

// 🎆 불꽃놀이 · 하트 · 색종이 (canvas 하나)
function fireworks(cv, ms) {
  const x = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = () => cv.clientWidth, H = () => cv.clientHeight;
  const fit = () => { cv.width = W() * dpr; cv.height = H() * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }; fit();
  const COLS = ['#FFD86B', '#FF6B8B', '#7FD8FF', '#B98CFF', '#7CFFB2', '#FFA65C', '#FFFFFF'];
  const P = [], R = [], end = performance.now() + ms; let last = performance.now(), nextR = 0, stop = false;
  const heart = (cx, cy, s, c, a) => { x.save(); x.globalAlpha = a; x.fillStyle = c; x.translate(cx, cy); x.scale(s, s); x.beginPath(); x.moveTo(0, 3);
    x.bezierCurveTo(0, 0, -5, 0, -5, -3); x.bezierCurveTo(-5, -6, -1, -7, 0, -4); x.bezierCurveTo(1, -7, 5, -6, 5, -3); x.bezierCurveTo(5, 0, 0, 0, 0, 3); x.fill(); x.restore(); };
  const burst = (bx, by) => { const c = COLS[Math.random() * COLS.length | 0], c2 = COLS[Math.random() * COLS.length | 0], n = 55 + (Math.random() * 30 | 0), hearts = Math.random() < .35;
    for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n + Math.random() * .1, sp = 2.2 + Math.random() * 3.2;
      P.push({ x: bx, y: by, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, dec: .011 + Math.random() * .01, c: i % 3 ? c : c2, k: hearts && i % 4 === 0 ? 'h' : 'd', s: 1.6 + Math.random() * 1.4 }); } };
  const confetti = () => { for (let i = 0; i < 2; i++) P.push({ x: Math.random() * W(), y: -10, vx: (Math.random() - .5) * 1.2, vy: 1.6 + Math.random() * 1.8, life: 1, dec: .0035, c: COLS[Math.random() * COLS.length | 0], k: Math.random() < .25 ? 'h' : 'c', s: 2 + Math.random() * 2, r: Math.random() * 6, vr: (Math.random() - .5) * .3 }); };
  const tick = now => {
    if (stop) return; const dt = Math.min(2, (now - last) / 16.7); last = now;
    if (now < end && now > nextR) { R.push({ x: W() * (.15 + Math.random() * .7), y: H() + 10, vy: -(9 + Math.random() * 3.5), ty: H() * (.12 + Math.random() * .3), c: '#FFE9B0' }); nextR = now + 380 + Math.random() * 420; }
    if (now < end && P.length < 700 && Math.random() < .35) confetti();
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W(), H());
    for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; r.y += r.vy * dt; r.vy *= .985; x.fillStyle = r.c; x.beginPath(); x.arc(r.x, r.y, 2.4, 0, 7); x.fill();
      if (r.y <= r.ty || r.vy > -2) { burst(r.x, r.y); R.splice(i, 1); } }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.dec * dt;
      if (p.k === 'c' || (p.k === 'h' && p.dec < .005)) { p.r += p.vr * dt; } else { p.vx *= .975; p.vy = p.vy * .975 + .045 * dt; }
      if (p.life <= 0 || p.y > H() + 20) { P.splice(i, 1); continue; }
      if (p.k === 'h') heart(p.x, p.y, p.s * .9, p.c, Math.max(0, p.life));
      else if (p.k === 'c') { x.save(); x.globalAlpha = Math.min(1, p.life * 1.5); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s, -p.s * 1.6, p.s * 2, p.s * 3.2); x.restore(); }
      else { const a = Math.max(0, p.life); x.globalAlpha = a * .25; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.s * 2.6, 0, 7); x.fill(); x.globalAlpha = a; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 7); x.fill(); x.globalAlpha = 1; } }
    if (now < end || P.length || R.length) requestAnimationFrame(tick); else x.clearRect(0, 0, W(), H());
  };
  addEventListener('resize', fit); requestAnimationFrame(tick);
  return () => { stop = true; removeEventListener('resize', fit); };
}

/**
 * 생일 화면 띄우기. opt = { name, msg(카드 아래 한 줄), sound: () => bool, done: () => {} (닫힌 뒤 원래 공지 창) }
 */
export function showBday(opt) {
  if (!document.getElementById('bdcss')) { const s = document.createElement('style'); s.id = 'bdcss'; s.textContent = CSS; document.head.appendChild(s); }
  const old = document.querySelector('.bd'); if (old) old.remove();
  const name = String(opt.name || '').slice(0, 20), q = calm();
  const box = document.createElement('div'); box.className = 'bd'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', name + ' 님 생일 축하');
  let stars = ''; for (let i = 0; i < 60; i++) stars += '<i class="bd-st" style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 70).toFixed(1) + '%;animation-delay:' + (Math.random() * 2.4).toFixed(2) + 's;' + (i % 7 ? '' : 'width:3px;height:3px') + '"></i>';
  const letters = [...(name + ' 님')].map((c, i) => '<span style="animation-delay:' + (0.7 + i * 0.12).toFixed(2) + 's">' + (c === ' ' ? '&nbsp;' : esc(c)) + '</span>').join('');
  const t0 = 0.7 + (name.length + 2) * 0.12;
  box.innerHTML = stars + '<canvas></canvas><button class="bd-skip" data-bd="skip">건너뛰기</button><div class="bd-in">' +
    '<div class="bd-hb">HAPPY BIRTHDAY</div><div class="bd-nm">' + letters + '</div>' +
    '<div class="bd-sub" style="animation-delay:' + (t0 + .2).toFixed(2) + 's">오늘은 특별한 날이에요</div>' +
    '<div class="bd-cake" style="animation-delay:' + (t0 + .6).toFixed(2) + 's">' + CAKE + '</div>' +
    '<button class="bd-go" data-bd="blow" style="animation-delay:' + (t0 + 1.2).toFixed(2) + 's,' + (t0 + 2.2).toFixed(2) + 's">🕯 소원 빌고 촛불 끄기</button>' +
    '<div class="bd-msg bd-hide"></div><button class="bd-go bd-hide" data-bd="card">💌 축하 카드 보기</button></div>';
  document.body.appendChild(box); requestAnimationFrame(() => box.classList.add('on'));
  let stopFw = null, closed = false;
  const close = () => { if (closed) return; closed = true; if (stopFw) stopFw(); box.classList.add('out'); setTimeout(() => { box.remove(); try { opt.done && opt.done(); } catch (e) {} }, 480); };
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-bd]'); if (!b) return; const k = b.getAttribute('data-bd');
    if (k === 'skip' || k === 'card') { close(); return; }
    if (k === 'blow') {
      b.classList.add('bd-hide'); box.classList.add('blown');
      try { if (navigator.vibrate) navigator.vibrate([40, 60, 40]); } catch (er) {}
      if (!opt.sound || opt.sound()) melody();
      if (!q) setTimeout(() => { stopFw = fireworks(box.querySelector('canvas'), 9000); }, 350);
      const sub = box.querySelector('.bd-sub'); sub.style.animation = 'none'; sub.style.opacity = '1'; sub.textContent = '생일 축하해요! 🎉'; sub.style.fontSize = '24px'; sub.style.fontWeight = '800'; sub.style.color = '#FFD86B';
      const m = box.querySelector('.bd-msg'); m.textContent = opt.msg || '늘 고맙습니다. 오늘 하루 가장 행복하세요!'; m.classList.remove('bd-hide'); m.style.animationDelay = '.9s';
      const c = box.querySelector('[data-bd="card"]'); c.classList.remove('bd-hide'); c.style.animationDelay = '2.6s,3.6s';
    }
  });
  return { close };
}

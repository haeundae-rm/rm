// 🎆 불꽃 소리 「먼바다 불꽃」 (2027-01-02 소장님 선택) — 녹음 파일 없이 휴대폰이 그 자리에서 만드는 소리 (데이터 안 씀)
//   at = 불꽃이 터지는 시각들(초), 마지막이 가장 큰 불꽃. 돌려준 stop() 을 부르면 부드럽게 잦아듦 (눌러서 넘길 때)
export function finSound(c, at) {
  const T = c.currentTime + .05, end = at[at.length - 1], out = c.createGain(), lim = c.createDynamicsCompressor();
  lim.threshold.value = -12; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .25; out.connect(lim); lim.connect(c.destination);
  // 울림 (넓은 바닷가에서 나는 것처럼)
  const sr = c.sampleRate, room = (sec, pow, dark) => { const n = Math.floor(sr * sec), b = c.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const k = 1 - i / n; y += ((Math.random() * 2 - 1) - y) * (dark + (1 - dark) * k * k); d[i] = y * Math.pow(k, pow); } } const v = c.createConvolver(); v.buffer = b; return v; };
  const rev = room(2.8, 2.6, .12), wet = c.createGain(); wet.gain.value = .5; rev.connect(wet); wet.connect(out);
  const nb = c.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const put = (g, pan, send) => { let o = g; if (c.createStereoPanner && pan) { o = c.createStereoPanner(); o.pan.value = pan; g.connect(o); } o.connect(out); if (send) { const s = c.createGain(); s.gain.value = send; o.connect(s); s.connect(rev); } };
  const env = (g, t, pts) => { g.gain.setValueAtTime(.0001, t); pts.forEach(p => g.gain.exponentialRampToValueAtTime(Math.max(.0001, p[1]), t + p[0])); };
  const osc = (f, t, dur, vol, o) => { o = o || {}; const s = c.createOscillator(), g = c.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.drop || dur)); env(g, t, [[o.a || .006, vol], [dur, .0001]]); s.connect(g); put(g, o.pan, o.send); s.start(t); s.stop(t + dur + .05); };
  const noise = (t, dur, vol, type, f, o) => { o = o || {}; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + dur); q.Q.value = o.q || .7; env(g, t, [[o.a || .008, vol], [dur, .0001]]); s.connect(q); q.connect(g); put(g, o.pan, o.send); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05); };
  const m = n => 440 * Math.pow(2, (n - 69) / 12);
  // 맑은 종 (유리 실로폰 느낌)
  const bell = (n, t, v, pan) => { const f = m(n); osc(f, t, 2.6, v, { pan, send: .5 }); osc(f * 2.001, t, 1.3, v * .28, { pan, send: .4 }); osc(f * 3.99, t, .45, v * .12, { pan, send: .3 }); };
  const P = [-.35, .35, 0, -.45, .4, -.15, .2];
  // 멀리서 퍼지는 불꽃 소리, 잔 불씨, 마지막에 맑은 종
  at.forEach((b, i) => {
    const t = T + b, big = i === at.length - 1, v = big ? 1 : .5, p = big ? 0 : P[i % 7];
    noise(Math.max(T, t - .5), .5, .012 * (big ? 1.5 : 1), 'bandpass', 900, { to: 2100, q: 5, a: .3, pan: p, send: .5 });
    osc(big ? 250 : 290, t, big ? .8 : .5, .24 * v, { to: big ? 85 : 110, drop: .22, pan: p, send: .6 });
    noise(t, big ? 1.2 : .7, .95 * v, 'lowpass', big ? 1700 : 1400, { to: 220, a: .005, pan: p, send: .9 });
    const k = big ? 46 : 12; for (let j = 0; j < k; j++) { const q = Math.random(); noise(t + .28 + q * (big ? 1.9 : .9), .03, (big ? .05 : .032) * (1 - q * .8), 'bandpass', 3200 + Math.random() * 3600, { q: 2.5, a: .002, pan: (Math.random() - .5) * 1.4, send: .35 }); }
  });
  [74, 78, 81, 85, 88].forEach((n, i) => bell(n, T + end + .5 + i * .17, .1 - i * .008, (i - 2) * .2));
  const gone = setTimeout(() => out.disconnect(), (end + 6) * 1000);   // 다 울리면 정리
  return { stop() { clearTimeout(gone); try { const t = c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + .45); setTimeout(() => out.disconnect(), 600); } catch (e) {} } };
}

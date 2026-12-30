// Sound for the journey, made on the spot with no recordings: water, birds, crickets, rain, fire and a temple bell. Silent until asked.
(() => {
  const b = document.querySelector('[data-sound]'); const AC = window.AudioContext || window.webkitAudioContext; if (!b) return; if (!AC || !window.journey) { b.hidden = true; return; }
  let ac, out, on = false, timer, next = {}, beds = {};
  const rnd = (a, z) => a + Math.random() * (z - a);
  function begin() {
    ac = new AC(); out = ac.createGain(); out.gain.value = 0; const lim = ac.createDynamicsCompressor(); out.connect(lim).connect(ac.destination);
    const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; begin.noise = n;
    const bed = (type, f, q, wob) => { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; if (wob) { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = wob; a.gain.value = f * .3; l.connect(a).connect(k.frequency); l.start(); } s.connect(k).connect(g).connect(out); s.start(0, Math.random() * 3); return g.gain; };
    beds = { water: bed('bandpass', 520, .8, .23), wind: bed('lowpass', 240, .5, .09), rain: bed('highpass', 2600, .3), roof: bed('bandpass', 900, .4), fire: bed('lowpass', 420, .7, 1.7) };
  }
  const tone = (f0, f1, at, len, vol, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(.02, len / 3)); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + .05); };
  const crack = (at, vol) => { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = begin.noise; k.type = 'bandpass'; k.frequency.value = rnd(900, 3800); k.Q.value = 3; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + rnd(.02, .07)); s.connect(k).connect(g).connect(out); s.start(at, rnd(0, 3), .1); };
  const due = (k, lo, hi) => { const t = ac.currentTime; if ((next[k] ??= t + rnd(lo, hi) * .4) > t) return false; next[k] = t + rnd(lo, hi); return true; };
  function tick() {
    const m = window.journey.mood(), t = ac.currentTime, set = (k, v) => beds[k].setTargetAtTime(v, t, .7), day = 1 - m.night;
    set('water', .10); set('wind', .16 + m.rain * .2); set('rain', m.rain * .10); set('roof', m.rain * .07); set('fire', m.fire * m.fire * .5);
    if (day > .5 && m.rain < .4 && due('bird', 1.2, 5)) { const f = rnd(2100, 3700), n = 1 + Math.floor(rnd(0, 5)); for (let i = 0; i < n; i++) tone(f * rnd(.94, 1.06), f * rnd(.8, 1.35), t + i * rnd(.11, .17), rnd(.06, .13), .035); }
    if (day > .5 && m.rain < .3 && due('koel', 11, 26)) for (let i = 0; i < 4; i++) tone(760 + i * 45, 1180 + i * 60, t + i * .62, .42, .035); // the koel's rising call
    if (m.night > .4 && due('cricket', .5, 1.1)) for (let i = 0; i < 5; i++) tone(4350, 4300, t + i * .045, .03, .014, 'triangle');
    if (m.temple > .1 && due('bell', 9, 19)) for (const [r, v, l] of [[1, 1, 5], [2.01, .55, 3.6], [2.98, .34, 2.4], [4.16, .2, 1.5], [5.4, .12, .9]]) tone(396 * r, 395 * r, t, l, .11 * v * m.temple);
    if (m.fire > .1) for (let i = 0; i < 3; i++) if (Math.random() < .5) crack(t + rnd(0, .25), .32 * m.fire * Math.random());
  }
  const quiet = () => { clearInterval(timer); out && out.gain.setTargetAtTime(0, ac.currentTime, .15); };
  const loud = () => { ac.resume(); out.gain.setTargetAtTime(.8, ac.currentTime, .5); clearInterval(timer); timer = setInterval(tick, 250); };
  window.journey.sfx = (kind, who) => { // small sounds for conversations, only when sound is on
    if (!on || !ac) return; const t = ac.currentTime;
    if (kind === 'voice') { const f = who === 1 ? 150 : who === 3 ? 390 : 270; tone(f * rnd(.9, 1.15), f * rnd(.8, 1.1), t, .07, .05, 'triangle'); }
    if (kind === 'bell') for (const [r, v, l] of [[1, 1, 5], [2.01, .55, 3.6], [2.98, .34, 2.4], [4.16, .2, 1.5], [5.4, .12, .9]]) tone(396 * r, 395 * r, t, l, .2 * v);
    if (kind === 'moo') { tone(128, 168, t, .35, .12, 'sawtooth'); tone(168, 104, t + .3, .95, .13, 'sawtooth'); }
    if (kind === 'chirp') tone(700, 1300, t, .18, .06);
  };
  b.addEventListener('click', () => { on = !on; if (on) { if (!ac) begin(); loud(); } else { quiet(); setTimeout(() => !on && ac.suspend(), 700); } b.setAttribute('aria-pressed', on); });
  document.addEventListener('visibilitychange', () => { if (!on) return; document.hidden ? (quiet(), ac.suspend()) : loud(); });
})();

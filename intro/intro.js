// First-visit entrance cartoon for the homepage, drawn on a 2D canvas: no images, no libraries.
// One unbroken shot through the homepage's own world: lift off from the Contact meadow, up through the
// clouds, a loop among the stars, and the rocket becomes the twinkling star beside the homepage moon.
// index.html owns the clock, progress bar and skip button. Every frame is worked out from the time alone,
// so nothing jumps if frames are dropped.
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const back = t => { const c = 1.9; t = clamp(t) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };
const rand = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// Smooth curve through [time, value] points that never overshoots them.
function curve(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

const INK = '#1b2145';
const THEMES = {
  dark: { sky: ['#2c5f8f', '#1f4a78', '#16345a', '#0f2942', '#0a1e33', '#0b0d12'], cloud: '#7fa6cf', cloudLow: '#5a82ae', front: '#a9c8e8', frontLow: '#7fa6cf', star: 1 },
  light: { sky: ['#a9ddf5', '#6fc0f0', '#8fcdf3', '#cfe8fb', '#eef8ff', '#ffffff'], cloud: '#ffffff', cloudLow: '#d5eafa', front: '#ffffff', frontLow: '#dcecf8', star: 0 }
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/* ---------- timing, in seconds ---------- */
const LIFT = 1.35, LOOP0 = 3.7, LOOP1 = 4.95, LAND = 6.55;
export const LENGTH = 6.75;   // when the page may start to appear; drawing carries on underneath the fade
const TOP = 6;                // height of the climb, in screens
const camera = curve([[0, 0], [LIFT + .2, 0], [2.1, .55], [2.9, 2.35], [3.7, 4.0], [4.95, 4.75], [6.1, 5.8], [6.75, TOP]]);
const climb = curve([[LIFT, .765], [1.75, .66], [2.3, .5], [2.9, .47], [LOOP0, .55]]);

// moonTarget() returns the homepage moon's box in CSS pixels: {left, top, size}.
export function createIntro(canvas, { moonTarget, dark = true }) {
  const g = canvas.getContext('2d', { alpha: false });
  if (!g) throw new Error('no 2d canvas');
  const C = dark ? THEMES.dark : THEMES.light, sky = C.sky.map(rgb);
  const moonPath = new Path2D('M20.5 14.5A9 9 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z');
  let W = 1, H = 1, ratio = Math.min(window.devicePixelRatio || 1, 2), U = 1, R = 1;

  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    U = Math.min(H, W * 1.5); R = U * .25;  // U sizes the props, R is the rocket's height
  }

  /* ---------- where the rocket is ---------- */
  function star() { const m = moonTarget(W, H), k = m.size / 24; return { x: m.left + 21 * k, y: m.top + 9 * k }; }
  const loopR = () => Math.min(H * .15, W * .2);
  function rocket(t) {
    const cx = W / 2;
    if (t <= LIFT) return { x: cx, y: H * .765, a: 0, s: 1 };
    const sway = Math.min(W * .13, H * .13);
    const w = u => Math.sin((u - LIFT) * 3.3) * sway * smooth(LIFT, LIFT + .9, u) * (1 - smooth(LOOP0 - .7, LOOP0, u));
    if (t < LOOP0) return { x: cx + w(t), y: H * climb(t), a: Math.atan((w(t + .03) - w(t - .03)) / .06 / H * 1.5), s: 1 };
    const r = loopR(), y0 = H * .55;
    if (t < LOOP1) {
      const q = (t - LOOP0) / (LOOP1 - LOOP0), th = TAU * mix(q, q * q * (3 - 2 * q), .75);
      return { x: cx + r * (1 - Math.cos(th)), y: y0 - r * Math.sin(th), a: th, s: 1 - .12 * Math.sin(th / 2) };
    }
    // one long arc from the loop into the star's place, shrinking into the distance
    const e = star(), q = clamp((t - LOOP1) / (LAND - LOOP1)), k = mix(q, q * q * (3 - 2 * q), .6), i = 1 - k;
    const a = [cx, y0], b = [cx, y0 - H * .34], c = [mix(cx, e.x, .55), e.y - H * .1], d = [e.x, e.y];
    const at = j => i * i * i * a[j] + 3 * i * i * k * b[j] + 3 * i * k * k * c[j] + k * k * k * d[j];
    const dv = j => 3 * i * i * (b[j] - a[j]) + 6 * i * k * (c[j] - b[j]) + 3 * k * k * (d[j] - c[j]);
    return { x: at(0), y: at(1), a: Math.atan2(dv(0), -dv(1)), s: mix(1, .035, Math.pow(k, .8)) };
  }

  /* ---------- small drawing helpers ---------- */
  const circle = (x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); };
  function sparkle(x, y, r, rot = 0) {
    if (r <= 0) return;
    g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.moveTo(0, -r);
    for (let i = 1; i <= 4; i++) { const a = i * TAU / 4, m = a - TAU / 8; g.quadraticCurveTo(Math.sin(m) * r * .16, -Math.cos(m) * r * .16, Math.sin(a) * r, -Math.cos(a) * r); }
    g.fill(); g.restore();
  }
  // the homepage's cloud: a pill with two bumps, plus a soft underside
  function cloud(x, y, s, top, low) {
    const shape = () => { g.beginPath(); g.roundRect(-45, 0, 90, 30, 15); g.moveTo(17, 3); g.arc(-8, 3, 25, 0, TAU); g.moveTo(39, 3); g.arc(20, 3, 19, 0, TAU); };
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = low; shape(); g.fill(); g.clip();
    g.translate(-3, -8); g.fillStyle = top; shape(); g.fill(); g.restore();
  }
  // a clump of smoke drawn as one shape: every outline first, then every fill, then highlights
  function puffs(list, line) {
    list = list.filter(p => p.r > 1);
    g.fillStyle = INK; for (const p of list) { circle(p.x, p.y, p.r + line); g.fill(); }
    for (const p of list) { g.fillStyle = p.low; circle(p.x, p.y, p.r); g.fill(); }
    for (const p of list) { g.fillStyle = p.top; circle(p.x - p.r * .14, p.y - p.r * .18, p.r * .78); g.fill(); }
  }

  /* ---------- scenery ---------- */
  function drawSky(cam) {
    const n = 8, grad = g.createLinearGradient(0, 0, 0, H);
    for (let i = 0; i <= n; i++) {
      const alt = clamp((cam + 1 - i / n) / (TOP - .15), 0, 1) * (sky.length - 1), k = Math.min(sky.length - 2, Math.floor(alt)), f = alt - k;
      grad.addColorStop(i / n, `rgb(${sky[k].map((v, j) => Math.round(mix(v, sky[k + 1][j], f)))})`);
    }
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
  }
  function drawStars(cam, t) {
    if (!C.star) return;
    const n = Math.round(clamp(W * H / 9000, 50, 150)), show = mix(.35, 1, smooth(.8, 3.6, cam));
    for (let i = 0; i < n; i++) {
      const depth = mix(.12, .4, rand(i + 5)), span = 1.12, y = ((rand(i) + cam * depth) % span - .06) * H, x = rand(i + 900) * W;
      const tw = .55 + .45 * Math.sin(t * mix(2, 5, rand(i + 40)) + i), big = i % 9 === 0;
      g.globalAlpha = show * tw * (big ? .95 : .7); g.fillStyle = i % 4 === 0 ? '#ffe3a1' : i % 4 === 1 ? '#a9b0ff' : '#ffffff';
      if (big) sparkle(x, y, U * .011 * (.75 + .35 * tw), .2 * Math.sin(t + i)); else { circle(x, y, 1 + rand(i + 77) * 1.1); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  // height is in screens above the meadow; depth below 1 is farther away and slides past more slowly
  const place = (alt, cam, depth) => H * (.5 - (alt - cam) * depth);
  function drawPlanets(cam, t) {
    if (!C.star) return;
    let y = place(4.85, cam, .75), x = W * .17, r = U * .062;
    if (y > -r * 3 && y < H + r * 3) {
      const bob = Math.sin(t * 1.6) * r * .1, line = r * .09;
      g.save(); g.translate(x, y + bob); g.rotate(-.35 + .05 * Math.sin(t * 1.2)); g.lineCap = 'round';
      const ring = (a, b) => { for (const [w, c] of [[r * .34, INK], [r * .2, '#ffcf7a']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(0, 0, r * 1.75, r * .46, 0, a, b); g.stroke(); } };
      ring(Math.PI, TAU);
      circle(0, 0, r + line); g.fillStyle = INK; g.fill(); circle(0, 0, r); g.fillStyle = '#6a63f0'; g.fill();
      g.save(); circle(0, 0, r); g.clip(); g.fillStyle = '#8d88ff'; circle(-r * .3, -r * .34, r * .95); g.fill();
      g.fillStyle = '#b5b1ff'; g.beginPath(); g.ellipse(-r * .3, -r * .45, r * .3, r * .15, -.5, 0, TAU); g.fill(); g.restore();
      ring(0, Math.PI); g.restore();
    }
    y = place(5.05, cam, .64); x = W * .82; r = U * .03;
    if (y > -r * 3 && y < H + r * 3) {
      circle(x, y, r * 1.1); g.fillStyle = INK; g.fill(); circle(x, y, r); g.fillStyle = '#ff9a7a'; g.fill();
      g.fillStyle = '#e4775c'; for (const [a, b, c] of [[.3, .2, .26], [-.35, .35, .17], [-.1, -.45, .2]]) { circle(x + a * r, y + b * r, c * r); g.fill(); }
    }
    // a shooting star while the rocket loops
    const q = (t - 4.15) / .7;
    if (q > 0 && q < 1) {
      const sx = mix(W * .72, W * .3, q), sy = mix(H * .06, H * .25, q), l = U * .16 * Math.sin(q * Math.PI);
      const gr = g.createLinearGradient(sx, sy, sx + l, sy - l * .45); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(143,205,243,0)');
      g.strokeStyle = gr; g.lineWidth = U * .006; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + l, sy - l * .45); g.stroke(); g.fillStyle = '#fff'; sparkle(sx, sy, U * .016, q * 3);
    }
  }
  function drawMoon(cam) {
    if (!C.star) return;
    const m = moonTarget(W, H), dy = -(TOP - cam) * H * .5;
    if (m.top + dy + m.size * 2 < 0) return;
    g.save(); g.translate(m.left, m.top + dy); g.scale(m.size / 24, m.size / 24);
    g.shadowColor = 'rgba(210,220,255,.55)'; g.shadowBlur = 12 * ratio; g.fillStyle = '#e8ecf7'; g.fill(moonPath); g.shadowBlur = 0;
    g.fillStyle = '#c7cef0'; for (const [x, y, r] of [[9, 8, .8], [13, 14, .6], [8, 14, 1]]) { circle(x, y, r); g.fill(); }
    g.restore();
  }
  // [across, height, size, depth]
  const CLOUDS = [[.16, 1.15, 1.5, .8], [.86, 1.35, 1.8, .85], [.62, 1.75, 1.2, .7], [.08, 2.05, 2.1, .95], [.93, 2.35, 1.5, .8], [.36, 2.6, 1.1, .65], [.75, 2.95, 1.9, .9], [.2, 3.2, 1.4, .75], [.55, 3.6, 1, .6]];
  const FRONT = [[.02, 1.5, 3.6, 1.35], [.98, 2.0, 4.0, 1.45], [.1, 2.65, 4.2, 1.5], [.9, 3.15, 3.4, 1.4]];
  function drawClouds(set, cam, t, top, low, alpha) {
    const s = U / 620;
    set.forEach(([x, alt, size, depth], i) => {
      const y = place(alt, cam, depth); if (y < -90 * size * s || y > H + 90 * size * s) return;
      g.globalAlpha = alpha * (1 - smooth(3.4, 4.4, cam)); cloud(x * W + Math.sin(t * .8 + i * 2) * 10 * s + t * 6 * s * (i % 2 ? -1 : 1), y, size * s, top, low);
    });
    g.globalAlpha = 1;
  }
  function hill(top, amp, col) {
    g.beginPath(); g.moveTo(-20, H * 1.6); g.lineTo(-20, H * top); g.bezierCurveTo(W * .25, H * (top - amp), W * .4, H * (top + amp * .5), W * .5, H * (top + amp * .1));
    g.bezierCurveTo(W * .7, H * (top - amp), W * .85, H * (top - amp * .6), W + 20, H * (top - amp * .4)); g.lineTo(W + 20, H * 1.6); g.closePath();
    if (col) { g.fillStyle = col; g.fill(); }
  }
  function drawMeadow(cam, t, fire) {
    const oy = cam * H; if (oy > H * .6) return;
    g.save(); g.translate(0, oy);
    hill(.74, .06, dark ? '#4f8f63' : '#7cbf72');
    // round cartoon trees that lean away from the blast
    [[.09, .735, 1], [.17, .725, .75], [.83, .705, .85], [.92, .7, 1.1]].forEach(([x, y, s], i) => {
      const X = x * W, Y = y * H, k = U * .075 * s, side = x < .5 ? -1 : 1, lean = side * fire * .16 + Math.sin(t * 2.2 + i) * .03;
      g.save(); g.translate(X, Y + k * .3); g.rotate(lean); g.lineWidth = k * .1; g.strokeStyle = INK; g.lineJoin = 'round';
      g.fillStyle = '#8a5a34'; g.beginPath(); g.roundRect(-k * .11, -k * .7, k * .22, k * .8, k * .08); g.fill(); g.stroke();
      const leaf = [[-.36, -.95, .4], [.36, -.95, .4], [0, -1.3, .48]];
      g.fillStyle = INK; leaf.forEach(([a, b, r]) => { circle(a * k, b * k, r * k + k * .05); g.fill(); });
      g.fillStyle = dark ? '#5fae74' : '#6fc46a'; leaf.forEach(([a, b, r]) => { circle(a * k, b * k, r * k); g.fill(); });
      g.fillStyle = dark ? '#86cd8f' : '#98dd8b'; leaf.forEach(([a, b, r]) => { circle((a - .08) * k, (b - .1) * k, r * k * .62); g.fill(); }); g.restore();
    });
    hill(.845, .035, dark ? '#79bd77' : '#a9e29b');
    if (fire > 0) { // firelight on the grass
      const l = g.createRadialGradient(W / 2, H * .88, 0, W / 2, H * .88, U * .5); l.addColorStop(0, `rgba(255,214,110,${.6 * fire})`); l.addColorStop(1, 'rgba(255,190,90,0)');
      g.save(); hill(.845, .035); g.clip(); g.fillStyle = l; g.fillRect(0, H * .6, W, H); g.restore();
    }
    // grass and flowers
    g.lineCap = 'round';
    for (let i = 0; i < Math.round(W / 34); i++) {
      const x = rand(i + 300) * W, y = H * mix(.885, .99, rand(i + 400)), away = clamp((x - W / 2) / (U * .4), -1, 1), h = U * mix(.018, .034, rand(i + 500));
      const b = Math.sin(t * 3 + x * .02) * .25 + Math.sign(away) * fire * 1.1 * (1 - Math.abs(away) * .5);
      g.strokeStyle = dark ? '#3d7d4c' : '#4c9a4a'; g.lineWidth = U * .0045;
      for (const o of [-.35, .05, .45]) { g.beginPath(); g.moveTo(x + o * h, y); g.quadraticCurveTo(x + o * h * 1.4, y - h * .6, x + o * h * 2 + b * h, y - h); g.stroke(); }
      if (i % 4 === 0) { const fx = x + h * 1.6, fy = y - h * .4; g.fillStyle = i % 8 ? '#fff' : '#ffc4e1'; for (let k = 0; k < 5; k++) { circle(fx + Math.cos(k * TAU / 5) * h * .2, fy + Math.sin(k * TAU / 5) * h * .2, h * .16); g.fill(); } g.fillStyle = '#ffcf4d'; circle(fx, fy, h * .14); g.fill(); }
    }
    // launch pad
    const px = W / 2, py = H * .765 + R * .5, w = R * .72; g.lineWidth = R * .022; g.strokeStyle = INK; g.lineJoin = 'round';
    g.fillStyle = '#5b6390'; g.beginPath(); g.moveTo(px - w * .8, py); g.lineTo(px + w * .8, py); g.lineTo(px + w, py + R * .16); g.lineTo(px - w, py + R * .16); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#aeb7e6'; g.beginPath(); g.roundRect(px - w * .86, py - R * .045, w * 1.72, R * .08, R * .03); g.fill(); g.stroke();
    g.save(); g.beginPath(); g.moveTo(px - w * .84, py + R * .05); g.lineTo(px + w * .84, py + R * .05); g.lineTo(px + w * .93, py + R * .12); g.lineTo(px - w * .93, py + R * .12); g.closePath(); g.clip(); g.fillStyle = '#ffcf4d';
    for (let i = -8; i < 9; i++) { g.beginPath(); g.moveTo(px + i * w * .24, py + R * .02); g.lineTo(px + (i + .5) * w * .24, py + R * .02); g.lineTo(px + (i + .1) * w * .24, py + R * .15); g.lineTo(px + (i - .4) * w * .24, py + R * .15); g.fill(); } g.restore();
    // tower whose arm swings clear just before lift-off
    const tx = px - w * .74, swing = back((t - .55) / .5) * 1.25; g.strokeStyle = INK;
    g.fillStyle = '#ff7f6e'; g.beginPath(); g.roundRect(tx - R * .05, py - R * .98, R * .1, R * .94, R * .02); g.fill(); g.stroke();
    g.lineWidth = R * .014; for (let i = 0; i < 6; i++) { const y = py - R * (.12 + i * .145); g.beginPath(); g.moveTo(tx - R * .045, y); g.lineTo(tx + R * .045, y - R * .1); g.stroke(); }
    g.save(); g.translate(tx, py - R * .72); g.rotate(-swing); g.lineWidth = R * .02; g.fillStyle = '#ffcf4d'; g.beginPath(); g.roundRect(-R * .02, -R * .03, R * .4, R * .06, R * .03); g.fill(); g.stroke(); g.restore();
    circle(tx, py - R * 1.02, R * .035); g.fillStyle = Math.sin(t * 9) > 0 ? '#ffe08a' : '#ff5d5d'; g.fill(); g.lineWidth = R * .016; g.stroke();
    g.restore();
  }

  /* ---------- rocket: one unit tall, nose up, centred on its middle ---------- */
  function drawRocket(p, t, squash, power) {
    const s = R * p.s; if (s < 1) return;
    g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.translate(0, s * .5); g.scale(s * (1 + squash * .55), s * (1 - squash)); g.translate(0, -.5);
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .026;
    if (power > 0) {
      const f = power * (1 + .13 * Math.sin(t * 47) + .08 * Math.sin(t * 31)), lick = Math.sin(t * 24) * .05;
      const flame = (w, l, c, o) => { g.beginPath(); g.moveTo(-w, .4); g.bezierCurveTo(-w * 1.5, .4 + l * .5, -w * .25 + lick, .4 + l * .72, lick * 1.5, .4 + l); g.bezierCurveTo(w * .25 + lick, .4 + l * .72, w * 1.5, .4 + l * .5, w, .4); g.closePath(); g.fillStyle = c; g.fill(); if (o) g.stroke(); };
      flame(.125, .5 * f, '#ff8a4c', true); flame(.09, .36 * f, '#ffcf4d'); flame(.05, .21 * f, '#fffbe6');
    }
    const fin = m => { g.beginPath(); g.moveTo(m * .15, .1); g.bezierCurveTo(m * .33, .16, m * .36, .33, m * .33, .47); g.quadraticCurveTo(m * .25, .36, m * .14, .35); g.closePath(); g.fillStyle = m < 0 ? '#8388ff' : '#5a54e0'; g.fill(); g.stroke(); };
    fin(-1); fin(1);
    g.beginPath(); g.moveTo(-.1, .34); g.lineTo(.1, .34); g.lineTo(.125, .425); g.lineTo(-.125, .425); g.closePath(); g.fillStyle = '#5b6390'; g.fill(); g.stroke();
    const body = () => { g.beginPath(); g.moveTo(0, -.5); g.bezierCurveTo(.2, -.36, .27, -.06, .15, .355); g.quadraticCurveTo(0, .385, -.15, .355); g.bezierCurveTo(-.27, -.06, -.2, -.36, 0, -.5); g.closePath(); };
    body(); g.fillStyle = '#fbfbff'; g.fill();
    g.save(); body(); g.clip();
    g.fillStyle = '#cdd4f5'; g.beginPath(); g.moveTo(.06, -.52); g.bezierCurveTo(.19, -.3, .15, .1, .05, .4); g.lineTo(.4, .4); g.lineTo(.4, -.52); g.fill();
    g.fillStyle = '#ff7f6e'; g.fillRect(-.4, -.52, .8, .235); g.fillStyle = '#e2604f'; g.beginPath(); g.moveTo(.05, -.52); g.quadraticCurveTo(.12, -.4, .115, -.285); g.lineTo(.4, -.285); g.lineTo(.4, -.52); g.fill();
    g.beginPath(); g.moveTo(-.4, -.285); g.quadraticCurveTo(0, -.255, .4, -.285); g.stroke();
    g.fillStyle = '#8fcdf3'; g.fillRect(-.4, .205, .8, .06); g.fillStyle = '#5fa8e0'; g.fillRect(.1, .205, .3, .06);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-.115, -.36, .017, .05, .5, 0, TAU); g.fill(); g.restore();
    body(); g.stroke();
    // porthole with a small pilot who blinks, and looks where the rocket is heading
    circle(0, -.06, .125); g.fillStyle = '#ffcf4d'; g.fill(); g.stroke(); circle(0, -.06, .09); g.fillStyle = '#23305e'; g.fill();
    g.save(); circle(0, -.06, .09); g.clip();
    const lookX = clamp(Math.sin(p.a) * .02 + Math.sin(t * 1.7) * .007, -.02, .02), blink = (t * .8 + .35) % 1 > .93 ? .15 : 1;
    g.fillStyle = '#8fcdf3'; g.beginPath(); g.ellipse(lookX * .4, .02, .078, .092, 0, 0, TAU); g.fill();
    g.fillStyle = '#17204a'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * .028 + lookX, -.052, .012, .019 * blink, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#fff'; if (blink === 1) for (const m of [-1, 1]) { circle(m * .028 + lookX + .004, -.059, .0045); g.fill(); }
    g.fillStyle = 'rgba(255,127,110,.7)'; for (const m of [-1, 1]) { circle(m * .049 + lookX, -.028, .01); g.fill(); }
    g.beginPath(); g.arc(lookX, -.03, .016, 0, Math.PI); if (power > .3) { g.fillStyle = '#17204a'; g.fill(); } else { g.lineWidth = .008; g.stroke(); } g.restore();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .013; g.beginPath(); g.arc(0, -.06, .073, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
    // middle fin, seen edge-on
    g.strokeStyle = INK; g.lineWidth = .026; g.beginPath(); g.moveTo(0, .14); g.quadraticCurveTo(.035, .3, .022, .46); g.quadraticCurveTo(0, .485, -.022, .46); g.quadraticCurveTo(-.035, .3, 0, .14); g.closePath(); g.fillStyle = '#6f6cf2'; g.fill(); g.stroke();
    g.restore();
  }

  function drawTrail(cam, t) {
    const gap = .014, life = 1.25, list = [], glitter = [], end = LAND - .15, first = Math.max(LIFT, t - life);
    for (let i = Math.ceil(first / gap); i * gap < Math.min(t, end); i++) {
      const b = i * gap, age = (t - b) / life, p = rocket(b), high = smooth(2.9, 4.1, b), s = R * p.s;
      const nx = p.x - Math.sin(p.a) * s * .72, ny = p.y + Math.cos(p.a) * s * .72 + (cam - camera(b)) * H * mix(1, .8, high);
      const x = nx + (rand(i) - .5) * s * .22, y = ny + (rand(i + 50) - .5) * s * .12;
      if (high < 1) list.push({ x, y, r: s * mix(.07, .2, Math.sqrt(age)) * (1 - smooth(.55, 1, age)) * mix(.8, 1.2, rand(i + 7)) * (1 - high), top: '#ffffff', low: '#c9d6f2' });
      if (high > .2 && i % 3 === 0) {
        glitter.push([x, y, s * mix(.1, .035, age) * mix(.7, 1.5, rand(i + 3)) * (1 - age * age), i, age]);
        glitter.push([x + (rand(i + 21) - .5) * s * .5 * (.4 + age), y + (rand(i + 22) - .5) * s * .5 * (.4 + age), s * .045 * (1 - age), i + 1, age]);
      }
    }
    puffs(list, U * .004);
    glitter.forEach(([x, y, r, i, a]) => { g.globalAlpha = (1 - a) * .95; g.fillStyle = ['#ffcf4d', '#a9b0ff', '#8fcdf3', dark ? '#ffffff' : '#8388ff'][i % 4]; sparkle(x, y, r, i + t * 2); }); g.globalAlpha = 1;
  }
  function drawBlast(cam, t) {
    const list = [], gy = H * .765 + R * .56 + cam * H, t0 = LIFT - .5;
    if (t < t0 || gy > H * 1.7) return;
    for (let i = 0; i < 46; i++) {
      const b = t0 + i * .024, age = (t - b) / 1.9; if (age <= 0 || age >= 1) continue;
      const side = i % 2 ? 1 : -1, out = 1 - Math.pow(1 - age, 3), reach = U * mix(.12, .62, rand(i + 60)), r = U * mix(.035, .082, rand(i + 70)) * back(age * 3.2) * (1 - smooth(.55, 1, age));
      list.push({ x: W / 2 + side * (R * .15 + reach * out), y: gy - U * .11 * rand(i + 80) * out - r * .35 + Math.sin(t * 3 + i) * 2, r, top: age < .16 ? '#ffe7ae' : '#ffffff', low: age < .16 ? '#ffb765' : '#c9d6f2' });
    }
    puffs(list, U * .005);
  }
  function drawSpeed(cam, t) {
    const v = (camera(t + .02) - camera(t - .02)) / .04, a = smooth(1.2, 2.3, v); if (a <= 0) return;
    g.lineCap = 'round'; g.strokeStyle = dark ? '#dcebff' : '#ffffff';
    for (let i = 0; i < 22; i++) {
      const x = rand(i + 700) * W, y = ((rand(i + 710) + cam * 1.9) % 1.4 - .2) * H, l = H * mix(.05, .15, rand(i + 720)) * a;
      g.globalAlpha = a * mix(.12, .4, rand(i + 730)); g.lineWidth = U * mix(.002, .005, rand(i + 740)); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke();
    }
    g.globalAlpha = 1;
  }

  function render(t) {
    const cam = camera(t), p = rocket(t);
    const fire = smooth(LIFT - .5, LIFT - .1, t) * (1 - smooth(LIFT + .5, LIFT + 1, t));
    // crouch, rattle, then spring up: the classic cartoon take-off
    const crouch = smooth(.35, .95, t) * .17 * (1 - smooth(LIFT - .08, LIFT + .1, t)), spring = Math.sin(clamp((t - LIFT + .05) / .55) * Math.PI) * .17;
    const breathe = Math.sin(t * 6) * .012 * (1 - smooth(.3, .5, t)), jig = Math.sin(t * 9) * .02 * smooth(LIFT + .5, LIFT + .9, t);
    const rattle = fire * (t < LIFT ? 1 : .4), shake = rattle * U * .0055;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawSky(cam); drawStars(cam, t); drawPlanets(cam, t); drawMoon(cam);
    g.save(); g.translate(Math.sin(t * 71) * shake, Math.cos(t * 83) * shake);
    drawClouds(CLOUDS, cam, t, C.cloud, C.cloudLow, .95); drawMeadow(cam, t, fire);
    drawSpeed(cam, t); drawTrail(cam, t);
    if (t < LAND) drawRocket({ ...p, x: p.x + Math.sin(t * 97) * rattle * R * .012 }, t, crouch - spring + breathe + jig, smooth(LIFT - .5, LIFT - .15, t) * mix(1, 1.25, smooth(LIFT, LIFT + .5, t)));
    drawBlast(cam, t); drawClouds(FRONT, cam, t, C.front, C.frontLow, .96); g.restore();
    // the rocket's last twinkle: a pop of sparkles that settles into the homepage star
    const q = (t - LAND + .06) / .75;
    if (q > 0) {
      const e = star(), k = Math.sin(clamp(q) * Math.PI);
      if (q < 1) {
        g.fillStyle = '#ffe9b0'; g.globalAlpha = k; sparkle(e.x, e.y, R * .2 * back(q * 2.2) * (1 - q * .6), q * 1.4);
        for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + .3, d = R * .26 * (1 - Math.pow(1 - q, 3)); g.fillStyle = ['#ffcf4d', '#a9b0ff', '#8fcdf3'][i % 3]; g.globalAlpha = 1 - q; sparkle(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, R * .045 * (1 - q), a); }
        g.globalAlpha = 1;
      }
      if (C.star) { g.fillStyle = '#f0f3ff'; circle(e.x, e.y, moonTarget(W, H).size / 24 * .55); g.fill(); }
    }
  }

  resize();
  return {
    render, resize,
    // lets a slow device trade sharpness for smoothness
    lighten() { if (ratio > .75) { ratio = Math.max(.75, ratio * .7); resize(); return true; } return false; },
    dispose() { canvas.width = canvas.height = 1; }
  };
}

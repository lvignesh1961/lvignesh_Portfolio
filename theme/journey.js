// The journey: scrolling walks a traveller through one long painted landscape, from sunrise to a night camp.
(() => {
  const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  let cv = $('#world'); const track = $('.track'), main = $('main');
  if (!cv || !track) return;
  let G = null, g = null; const W = 14600, H = 1080, TILE = 1460, FEET = 862, FIRE = 13450;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const here = new URL('.', document.currentScript.src).href + 'art/';
  const img = {}, want = {}; let water = [];
  // lit by WebGL where possible; anything going wrong drops back to the flat painting
  try { G = window.JourneyLight && location.protocol !== 'file:' && window.createImageBitmap ? JourneyLight(cv) : null; } catch { G = null; }
  const flat = () => { G = null; const c = cv.cloneNode(); cv.replaceWith(c); cv = c; g = cv.getContext('2d', { alpha: false }); };
  if (!G) flat(); else cv.addEventListener('webglcontextlost', e => { e.preventDefault(); const names = Object.keys(want).filter(n => !n.endsWith('-map')); for (const n in want) delete want[n]; for (const n in img) delete img[n]; flat(); layout(); [...names, 'cloud1', 'cloud2'].forEach(load); });
  const load = n => want[n] ||= G ? fetch(here + n + '.webp').then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then(b => { if (G) { img[n] = G.texture(b, n.endsWith('-map'), /^(mid-.|citadel|forest-.)$/.test(n)); dirty = true; } b.close(); }).catch(() => {}) : new Promise(r => { const i = new Image(); i.decoding = 'async'; i.onload = () => { img[n] = i; dirty = true; r(); }; i.onerror = r; i.src = here + n + '.webp'; });

  // ---- time of day: colours follow the traveller's place on the road
  // amb = light on the scene, sky = [top, middle, horizon] as finally seen, fog = mist colour and strength
  const DAY = [
    [0,     { amb: [255, 196, 150], sky: ['#7c2a26', '#e2602b', '#ffc766'], fog: ['#ffb066', .55], sun: [.60, .40], lamp: .35, star: 0, ember: 1 }],
    [1500,  { amb: [255, 214, 172], sky: ['#8d4a3c', '#ee8a47', '#ffdc93'], fog: ['#ffc98a', .5], sun: [.57, .30], lamp: .15, star: 0, ember: .6 }],
    [3000,  { amb: [255, 246, 228], sky: ['#5fa3b8', '#a5cfca', '#f4e6bd'], fog: ['#e6ecd2', .5], sun: [.55, .17], lamp: 0, star: 0, ember: 0 }],
    [6500,  { amb: [255, 255, 250], sky: ['#4c98b8', '#8fc6cf', '#dcecd8'], fog: ['#dbe9dc', .45], sun: [.52, .13], lamp: 0, star: 0, ember: 0 }],
    [8700,  { amb: [250, 248, 238], sky: ['#5593ad', '#9fc4c4', '#dfe6cc'], fog: ['#dde3cc', .45], sun: [.49, .17], lamp: 0, star: 0, ember: 0 }],
    [9500,  { amb: [170, 184, 190], sky: ['#5d6f7a', '#8a9a9f', '#b4bdb8'], fog: ['#a9b5b4', .72], sun: [.46, .22], lamp: .55, star: 0, ember: 0 }], // the monsoon passes over the bazaar
    [10700, { amb: [188, 186, 180], sky: ['#66717c', '#a39c98', '#cdb59a'], fog: ['#bdb3a6', .66], sun: [.43, .30], lamp: .5, star: 0, ember: 0 }],
    [11600, { amb: [250, 178, 132], sky: ['#5c4466', '#d9714e', '#ffb869'], fog: ['#f29a62', .5], sun: [.40, .42], lamp: .6, star: 0, ember: .1 }],
    [12600, { amb: [126, 112, 158], sky: ['#1d2146', '#57406f', '#b0627a'], fog: ['#6b5687', .45], sun: [.36, .60], lamp: 1, star: .5, ember: .2 }],
    [13400, { amb: [72, 92, 146], sky: ['#0c1430', '#17294f', '#2b4a6b'], fog: ['#2d4c6d', .4], sun: [.3, .9], lamp: 1, star: 1, ember: .5 }]
  ];
  const N = o => ({ amb: [70, 92, 146], sky: ['#0a1230', '#152851', '#2c4e72'], fog: ['#2e5070', .42], sun: [.3, 1.2], lamp: 1, star: 1, ember: 0, ...o });
  const NIGHT = [[0, N({ sky: ['#130f26', '#4a2434', '#a64a30'], fog: ['#8a4a40', .4], amb: [110, 92, 122], ember: 1 })], [2600, N()], [13400, N({ ember: .5 })]];
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), lp = (a, b, t) => a + (b - a) * t, lc = (a, b, t) => a.map((v, i) => lp(v, b[i], t));
  for (const T of [DAY, NIGHT]) for (const k of T) { k[1].sky = k[1].sky.map(rgb); k[1].fog = [rgb(k[1].fog[0]), k[1].fog[1]]; }
  const at = x => { const T = root.dataset.theme === 'dark' ? NIGHT : DAY; let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const [x0, a] = T[i], [x1, b] = T[i + 1], u = Math.max(0, Math.min(1, (x - x0) / (x1 - x0))), t = u * u * (3 - 2 * u);
    return { amb: lc(a.amb, b.amb, t), sky: a.sky.map((c, j) => lc(c, b.sky[j], t)), fog: [lc(a.fog[0], b.fog[0], t), lp(a.fog[1], b.fog[1], t)], sun: [lp(a.sun[0], b.sun[0], t), lp(a.sun[1], b.sun[1], t)], lamp: lp(a.lamp, b.lamp, t), star: lp(a.star, b.star, t), ember: lp(a.ember, b.ember, t) }; };
  const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, rainAt = x => ease(8850, 9450, x) * (1 - ease(10650, 11350, x));
  const css = (c, a = 1) => `rgba(${c.map(v => Math.max(0, Math.min(255, v)) | 0)},${a})`;

  // ---- layout
  let vw, vh, s, view, max, travel = false, cam = 0, goal = 0, walk = 0, face = 1, speed = 0, dirty = true, last = 0, odd = 0, posts = [];
  const RATE = 1.6; // world units walked per scrolled pixel, at full height
  let thin = 1, slow = .0166, drag = 0; const dens = () => Math.min(devicePixelRatio || 1, 2, Math.sqrt((G ? 2.4e6 : 2.9e6) / (vw * vh))) * thin;
  const signs = $$('[data-x]', track).map(el => ({ el, x: +el.dataset.x }));
  const scrollFor = c => c / max * (root.scrollHeight - innerHeight);
  function layout() {
    vw = innerWidth; vh = innerHeight; const was = travel;
    travel = !still.matches && vh >= 540;
    root.classList.toggle('travel', travel); root.classList.toggle('stacked', !travel);
    s = vh / H; view = vw / s; max = Math.max(1, W - view);
    const d = dens();
    cv.width = Math.round(vw * d); cv.height = Math.round(vh * d); cv.k = cv.height / H;
    if (travel) {
      const wide = view > 900, last = signs[signs.length - 1];
      const half = last.el.offsetWidth / 2 / s;
      max = Math.min(max, Math.max(last.x + half + 36 - view, last.x - view / 2 + (wide ? 1e5 : 0)));
      document.body.style.height = max / RATE * Math.max(.7, s) + vh + 'px';
      for (const p of signs) p.el.style.left = (p.x === 600 && view < 1200 ? Math.max(view / 2, 0) : p.x) * s + 'px';
      posts = signs.filter(p => p.el.classList.contains('sign')).map(p => { const w = p.el.offsetWidth / s, y = p.el.offsetTop / s; return { x: p.x, w, y, h: p.el.offsetHeight / s }; });
      if (!was) { cam = goal = scrollY / Math.max(1, root.scrollHeight - vh) * max; }
    } else { document.body.style.height = ''; track.style.transform = ''; signs.forEach(p => p.el.style.left = ''); posts = []; cam = goal = 0; }
    dirty = true;
  }
  const visit = (x, smooth = true) => scrollTo({ top: scrollFor(Math.max(0, Math.min(max, x - view * (view > 900 ? .56 : .5)))), behavior: smooth ? 'smooth' : 'auto' });
  function goTo(id, smooth) {
    const el = id && document.getElementById(id); if (!el) return false;
    if (!travel) { el.scrollIntoView(); return true; }
    if (id === 'home') scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    else { const p = signs.find(q => el === q.el || el.contains(q.el)); if (!p) return false; visit(id === 'contact' ? W : p.x, smooth); }
    return true;
  }

  // ---- small living things
  const rnd = (a, b) => a + Math.random() * (b - a);
  const bits = Array.from({ length: 64 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), v: rnd(.4, 1.2), p: rnd(0, 6.3), r: rnd(1.4, 3.6) }));
  const stars = Array.from({ length: 130 }, () => [Math.random(), Math.pow(Math.random(), 1.4) * .55, rnd(.7, 2), rnd(0, 6.3)]);
  const birds = Array.from({ length: 7 }, (_, i) => ({ x: i * 46 + rnd(-14, 14), y: Math.abs(i - 3) * 20 + rnd(-8, 8), p: rnd(0, 6) }));
  const LAMPS = [[922, 739], [1578, 739], [2478, 748], [2550, 690], [3315, 690], [4090, 690], [5945, 760], [6377, 760], [7315, 690], [7615, 690], [8718, 700], [9002, 700], [10090, 747], [10440, 690], [12098, 768], [12222, 768], [13362, 760], [13538, 760]];

  const strip = (name, n, w, h, y, par, off = 0) => { const T = w * n, x0 = -((((cam * par + off) % T) + T) % T); for (let x = x0, i = 0; x < view; x += w, i = (i + 1) % n) if (x > -w && img[name + '-' + i]) g.drawImage(img[name + '-' + i], x, y, w + 1, h); };
  const haze = (L, y0, y1, k) => { const q = g.createLinearGradient(0, y0, 0, y1); const c = L.fog[0].map((v, i) => v * 255 / Math.max(40, L.amb[i])); q.addColorStop(0, css(c, 0)); q.addColorStop(1, css(c, L.fog[1] * k)); g.fillStyle = q; g.fillRect(0, y0, view, y1 - y0 + 1); g.fillStyle = css(c, L.fog[1] * k); if (y1 < 780) g.fillRect(0, y1, view, 780 - y1); };
  const glow = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, css(c, a)); q.addColorStop(.4, css(c, a * .35)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };

  function flame(x, y, k, t) { // stacked tongues of fire
    for (const [c, w, h] of [['#c8381c', 1, 1], ['#f0792a', .72, .8], ['#ffc14d', .46, .56], ['#fff0b0', .22, .3]]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(x - 36 * w * k, y);
      const n = 5; for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, tip = (1 - u * u * .75) * (96 + Math.sin(t * 7 + i * 2.1) * 15 + Math.sin(t * 12.7 + i * 4) * 9) * h * k, px = x + u * 32 * w * k; g.quadraticCurveTo(px - 11 * w * k, y - tip * .5, px + Math.sin(t * 5 + i) * 6 * k, y - tip); g.quadraticCurveTo(px + 6 * w * k, y - tip * .42, px + 7 * w * k, y - tip * .22); }
      g.lineTo(x + 36 * w * k, y); g.closePath(); g.fill();
    }
  }
  function sign(p) { // a timber frame planted in the ground, sized to the notice it carries
    const L = p.x - p.w / 2 - cam, R = L + p.w; if (R < -60 || L > view + 60) return; const y0 = p.y - 26, y1 = 838;
    for (const x of [L + 26, R - 26]) { g.fillStyle = '#1c1512'; g.fillRect(x - 11, y0, 22, y1 - y0); const q = g.createLinearGradient(x - 8, 0, x + 8, 0); q.addColorStop(0, '#a87546'); q.addColorStop(.5, '#7a502f'); q.addColorStop(1, '#472b1a'); g.fillStyle = q; g.fillRect(x - 8, y0 + 3, 16, y1 - y0 - 3); g.fillStyle = 'rgba(28,18,16,.4)'; g.beginPath(); g.ellipse(x, y1, 26, 6, 0, 0, 7); g.fill(); }
    g.fillStyle = '#1c1512'; g.fillRect(L - 4, y0 + 2, p.w + 8, 22); g.fillStyle = '#8a5d38'; g.fillRect(L - 1, y0 + 5, p.w + 2, 16); g.fillStyle = 'rgba(255,220,160,.28)'; g.fillRect(L - 1, y0 + 5, p.w + 2, 4);
  }
  const stepOf = (moving, t) => moving ? ((Math.floor(walk / 236 * 24) % 24) + 24) % 24 : t % 4.3 < .13 ? 25 : 24;
  // neighbours on the road: [who, where, facing]
  const FOLK = [[7, 2655, 1], [1, 2745, -1], [0, 3500, 1], [3, 4240, -1], [1, 4335, -1], [7, 5975, -1], [3, 6060, 1], [0, 6285, -1], [2, 7400, -1], [1, 7540, 1], [3, 7690, -1], [1, 9040, -1], [0, 10250, 1], [2, 10345, -1], [1, 10620, -1], [7, 12330, -1], [3, 12465, -1], [1, 1010, -1]];
  const EGRETS = [[1990, 1], [2075, -1], [3890, 1], [5290, -1], [7060, 1], [8380, -1], [8470, 1], [11290, 1]];
  const WINGS = Array.from({ length: 9 }, (_, i) => ({ x: [1900, 2950, 4600, 5250, 6700, 7100, 8250, 8500, 4750][i], c: [[.95, .62, .16], [.93, .86, .42], [.35, .55, .85], [.96, .94, .88]][i % 4], p: i * 2.3 }));
  let mx = 0, my = 0, ex = 0, ey = 0; const puffs = []; let nextPuff = 0;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const un1 = c => c.map(v => v / 255), warm = [1, .50, .17];
  function drawLit(t) {
    const L = at(cam + view * (view > 900 ? .5 : .6) * Math.min(1, cam / 700)), sx = L.sun[0] * view, sy = L.sun[1] * H, fx = FIRE - cam, near = L.lamp > .05 && fx > -1100 && fx < view + 1100, a = un1(L.amb), fog = un1(L.fog[0]), fk = L.fog[1], rain = rainAt(cam + view * (view > 900 ? .5 : .6)); ex += (mx - ex) * .05; ey += (my - ey) * .05; const lean = d => -ex * d, dip = d => -ey * d * .35;
    const lamps = near ? [[[fx, 800, 980 + Math.sin(t * 9) * 14 + Math.sin(t * 5.3) * 18, 1.15 * L.lamp * (1 + Math.sin(t * 11) * .04)], [1, .46, .16]]] : [];
    if (L.lamp > .03) for (const [x, y] of LAMPS) { const p = x - cam; if (p > -260 && p < view + 260) lamps.push([[p, y, 300, .7 * L.lamp * (1 + Math.sin(t * 8 + x) * .06)], warm]); }
    const moving = Math.abs(speed) > 14, tf = stepOf(moving, t), tpx = who(), th = 236, tw = th * 300 / 360, tu = [tf % 13 / 13, Math.floor(tf / 13) / 2, 1 / 13, .5]; if (face < 0) { tu[0] += tu[2]; tu[2] = -tu[2]; } const him = travel && img.traveller && img['traveller-map'];
    const low = Math.max(0, 1 - L.sun[1] / .5); // a high sun is white, a low one golden
    G.begin({ view, t, cam, lamps, a, rain, who: him && { tex: img.traveller, q: [tpx - tw / 2, FEET + 9 - th, tw, th], u: tu }, sc: lc([1, .74, .46], [1, .97, .88], Math.min(1, low * 1.5)).map((v, i) => v * lp(1, a[i], .35) * (1 - rain * .72)), sx, sy, star: L.star, sky: L.sky.map(un1), fogc: fog });
    const row = (n, count, w, h, y, par, off, o, dep = 0) => { y += dip(dep); const T = w * count, x0 = -((((cam * par + off - lean(dep)) % T) + T) % T); for (let x = x0, i = 0; x < view; x += w, i = (i + 1) % count) { const c = img[n + '-' + i], m = img[n + '-' + i + '-map']; if (x > -w && c) o && m ? G.lit(c, m, x, y, w + .6, h, { ...o, wx: cam * par + off }) : o || G.fx(0, x, y, w + .6, h, [...a, 1], { tex: c }); } };
    row('far', 2, 1440, 760, 90, .07, 500, 0, 5); G.mist(fog, fk * .9, 250, 640);
    if (img.citadel && img['citadel-map']) { const x = (view > 900 ? view * .5 : view * .28) - cam * .1 + lean(9); if (x > -1200) G.lit(img.citadel, img['citadel-map'], x, 96 + dip(9), 1150, 690, { wx: cam * .1, deep: .8, soft: .5 }); }
    G.mist(fog, fk * .75, 380, 700);
    row('mid', 2, 1680, 640, 270, .16, 900, { deep: .8, soft: 1.1 }, 13); G.mist(fog, fk * .7, 440, 720);
    if (L.star < .3) { const bx = ((t * 34 - cam * .2) % (view + 900) + view + 900) % (view + 900) - 400; for (const b of birds) G.fx(5, bx - b.x - 14, 220 + b.y, 28, 24, [.13, .10, .13, .8], { seed: Math.sin(t * 6 + b.p) * .8 }); }
    row('forest', 2, 1920, 640, 190, .45, 0, { wind: 1 + rain, soft: .35 }, 20); G.mist(fog, fk * .42, 560, 790);
    for (let i = 0; i < 10; i++) { const c = img['ground-' + i], m = img['ground-' + i + '-map'], x = i * TILE - cam; if (c && m) G.lit(c, m, x, 40, TILE + .6, 1040, { wx: cam, water: 1, wind: .8 + rain * .8 }); }
    if (img.life && img['life-map']) { // villagers, egrets and the bullock's tail
      const kd = L.star > .5 ? [view * .74, 150] : [sx, sy], cell = (i, x, y, h, dir, rot = 0, o = {}) => { const k = 1 / 8, w = h * 200 / 260; G.lit(img.life, img['life-map'], x - w / 2, y - h, w, h, { uv: dir > 0 ? [i * k, 0, k, 1] : [(i + 1) * k, 0, -k, 1], flip: dir, deep: .9, rot, ...o }); };
      const cast = (tex, uv, x, y, w, len, dir) => G.fx(8, x - w / 2, y, w, len, [.05, .03, .04, .62 * (1 - rain * .8) * lp(1, .5, L.star)], { tex, uv, skew: (x - kd[0]) / 900 * len * 1.5 });
      drawLit.cast = cast;
      for (const [i, x, d] of FOLK) { const p = x - cam; if (p < -120 || p > view + 120) continue; const h = 246 + Math.sin(t * 1.9 + x) * .9, k = 1 / 8; cast(img.life, d > 0 ? [i * k, 0, k, 1] : [(i + 1) * k, 0, -k, 1], p, 846, 189, lp(74, 34, Math.min(1, Math.max(0, 1 - kd[1] / 500)))); G.fx(2, p - 44, 838, 88, 18, [.05, .035, .035, .5]); cell(i, p, 854, h, d); }
      for (const [x, d] of EGRETS) { const p = x - cam; if (p < -90 || p > view + 90) continue; const feed = Math.floor(t / 3.7 + x) % 3 === 0 ? 5 : 4; G.fx(2, p - 30, 917, 60, 10, [.04, .05, .05, .4]); cell(feed, p, 926, 150, d); }
      const tl = 11829 - cam; if (tl > -80 && tl < view + 80) { const w = 160, h = 208, r = Math.sin(t * 1.1) * .10 + Math.pow(Math.max(0, Math.sin(t * .83)), 12) * Math.sin(t * 9) * .4, c = h / 2 - 10; G.lit(img.life, img['life-map'], tl - Math.sin(r) * c - w / 2, 716 + Math.cos(r) * c - h / 2, w, h, { uv: [6 / 8, 0, 1 / 8, 1], rot: r, deep: .8 }); }
    }
    if (L.star < .3 && rain < .3) for (const b of WINGS) { const x = b.x - cam + Math.sin(t * .5 + b.p) * 90 + Math.sin(t * 1.3 + b.p * 2) * 26, y = 745 + Math.sin(t * .8 + b.p) * 46 + Math.sin(t * 2.9 + b.p) * 9; G.fx(7, x - 14, y - 12, 28, 25, [...b.c.map((v, i) => v * a[i]), 1], { seed: Math.cos(t * 11 + b.p), rot: Math.sin(t * .9 + b.p) * .5 }); }
    if (travel && !window.journeyBare) for (const p of posts) {
      const l = p.x - p.w / 2 - cam, r = l + p.w; if (r < -60 || l > view + 60) continue; const y0 = p.y - 26;
      for (const x of [l + 26, r - 26]) { G.fx(2, x - 44, 827, 88, 24, [.06, .04, .04, .55]); G.fx(4, x - 10, y0, 20, 838 - y0, [1, 1, 1, 1], { seed: (x + cam) * .37 % 1 }); }
      G.fx(4, l - 6, y0 + 1, p.w + 12, 23, [1, 1, 1, 1], { seed: p.x * .137 % 1 });
    }
    if (him) {
      const px = tpx, h = th, w = tw;
      drawLit.cast?.(img.traveller, tu, px, FEET - 1, w, lp(70, 34, Math.min(1, Math.max(0, 1 - (L.star > .5 ? 150 : sy) / 500))), face);
      G.fx(2, px - 74, FEET - 13, 148, 26, [.05, .035, .035, .6]);
      G.lit(img.traveller, img['traveller-map'], px - w / 2, FEET + 9 - h, w, h, { uv: tu, flip: face, wx: 0, deep: .9 });
      if (moving && rain < .5 && t > nextPuff) { nextPuff = t + .11; puffs.push([cam + px - face * 26 + rnd(-10, 10), t, rnd(0, 1)]); if (puffs.length > 14) puffs.shift(); }
      for (const [x, t0, s] of puffs) { const u = (t - t0) / 1.1; if (u < 0 || u > 1) continue; const r = 14 + u * 34; G.fx(6, x - cam - r, FEET - r * .9 - u * 14, r * 2, r * 1.6, [.66 * a[0], .46 * a[1], .32 * a[2], .5 * (1 - u)], { seed: s }); }
    }
    const smoke = (x, y, n, tall, wide, k, c) => { x -= cam; if (x < -400 || x > view + 300) return; for (let i = 0; i < n; i++) { const u = (t * .085 + i / n) % 1, r = wide * (.35 + u * 1.5); G.fx(6, x + Math.sin(u * 5 + i * 2 + t * .3) * 22 * u + u * u * 90 - r, y - u * tall - r, r * 2, r * 2, [...c, k * Math.min(1, u * 5) * (1 - u) * (1 - u)], { seed: i * .37 % 1 }); } };
    smoke(7817, 762, 7, 300, 44, .5, a.map(v => v * .86)); smoke(FIRE, 712, 9, 430, 58, .42, a.map((v, i) => v * .5 + [.16, .10, .07][i] * L.lamp));
    const add = (x, y, r, c, k) => G.fx(1, x - r, y - r, r * 2, r * 2, [...c, k]);
    if (L.sun[1] < .62) add(sx, sy, 780, [1, .69, .36], .26 * (L.ember + .25));
    if (L.lamp > .03) for (const [x, y] of LAMPS) { const p = x - cam; if (p > -120 && p < view + 120) { add(p, y, 100, [1, .55, .22], L.lamp * (.34 + Math.sin(t * 8 + x) * .04)); add(p, y, 12, [1, .92, .7], L.lamp * .9); } }
    if (fx > -400 && fx < view + 400) { const lit = .55 + .45 * L.lamp; add(fx, 810, 300, [1, .5, .16], .42 * lit); for (const [r, d, q] of [[-.32, 0, .2], [.3, 2, .5], [-.06, 6, .8]]) G.fx(4, fx - 56, 847 + d, 112, 17, [1, 1, 1, 1], { rot: r, seed: q }); G.fx(3, fx - 98 * lit, 868 - 168 * lit, 196 * lit, 168 * lit, [1, 1, 1, 1], { seed: .3 }); add(fx, 852, 66, [1, .55, .18], .5 * lit); }
    for (const b of bits) {
      if (L.ember > .03) { const y = 1 - ((b.y + t * b.v * .055) % 1), x = ((b.x + t * .012 * b.v + Math.sin(t * b.v + b.p) * .012 - cam * .00022) % 1 + 1) % 1; add(x * view, y * H * .9, b.r * 2.6, [1, .62, .26], L.ember * Math.sin(y * 3.14) * .9); }
      if (L.star > .4 && b.p > 3) { const x = ((b.x * 2600 + Math.sin(t * .5 * b.v + b.p) * 60 - cam * .9) % (view + 200) + view + 200) % (view + 200) - 100, y = 640 + b.y * 260 + Math.cos(t * .7 * b.v + b.p) * 26, k = Math.max(0, Math.sin(t * 1.6 * b.v + b.p * 3)) * L.star; if (k > .02) { add(x, y, 18, [.72, 1, .45], k * .5); add(x, y, 4, [.95, 1, .75], k); } }
    }
    if (travel && view > 900) for (const [n, x] of [['front1', 1750], ['front2', 3650], ['front1', 6300], ['front2', 8950], ['front1', 11500], ['front2', 14000], ['front1', 16900]]) { const p = x - cam * 1.35 + ex * 34; if (img[n]) G.fx(0, p, 832 + ey * 10, 900, 330, [...a, 1], { tex: img[n] }); }
    const hot = fx > -200 && fx < view + 200 ? [fx / view, 1 - 700 / H, .24, .55 + .45 * L.lamp] : [0, 0, 1, 0];
    G.end({ rays: (L.star > .5 ? .5 : lp(.16, .72, Math.min(1, low * 1.6))) * (1 - rain), tint: L.star > .5 ? [.55, .68, .95] : [1, lp(.93, .70, Math.min(1, low * 1.4)), lp(.78, .36, Math.min(1, low * 1.4))], heat: hot });
  }
  function draw(t) {
    if (G) return drawLit(t);
    const L = at(cam + view * (view > 900 ? .5 : .6) * Math.min(1, cam / 700)), k = cv.k; g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = 'high';
    const un = c => css(c.map((v, i) => v * 255 / Math.max(1, L.amb[i])));
    let q = g.createLinearGradient(0, 0, 0, 760); q.addColorStop(0, un(L.sky[0])); q.addColorStop(.5, un(L.sky[1])); q.addColorStop(1, un(L.sky[2])); g.fillStyle = q; g.fillRect(0, 0, view, H);
    const sx = L.sun[0] * view, sy = L.sun[1] * H;
    if (L.star > .02) { for (const a of stars) { g.fillStyle = `rgba(255,250,230,${L.star * (.55 + .45 * Math.sin(t * 1.3 + a[3]))})`; g.fillRect(a[0] * view, a[1] * H, a[2] * 1.5, a[2] * 1.5); } }
    if (L.sun[1] < .75) { glow(sx, sy, 520, [255, 226, 150], .7); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(sx, sy, 38, 0, 7); g.fill(); }
    if (L.star > .05) { const mx = view * .74, my = 150 + (1 - L.star) * 160; g.globalAlpha = L.star; glow(mx, my, 330, [190, 215, 255], .55); g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(mx, my, 34, 0, 7); g.fill(); g.fillStyle = 'rgba(190,190,170,.4)'; for (const c of [[-10, -8, 8], [9, 6, 11], [-6, 14, 5]]) { g.beginPath(); g.arc(mx + c[0], my + c[1], c[2], 0, 7); g.fill(); } g.globalAlpha = 1; }
    g.globalAlpha = lp(.92, .28, L.star); for (const [n, x, y, w, v] of [['cloud1', 200, 40, 900, 9], ['cloud2', 1250, 150, 620, 14], ['cloud1', 2100, 90, 760, 7], ['cloud2', 2800, 20, 520, 11]]) if (img[n]) { const T = view + 1200 > 3300 ? view + 1200 : 3300, px = ((x - cam * .04 + t * v) % T + T) % T - 900; if (px < view) g.drawImage(img[n], px, y, w, w * (n === 'cloud1' ? 320 / 900 : 200 / 620)); } g.globalAlpha = 1;
    strip('far', 2, 1440, 760, 90, .07, 500); haze(L, 250, 640, .9);
    if (img.citadel) { const x = (view > 900 ? view * .5 : view * .28) - cam * .1; if (x > -1200) g.drawImage(img.citadel, x, 96, 1150, 690); }
    haze(L, 380, 700, .75);
    strip('mid', 2, 1680, 640, 270, .16, 900); haze(L, 440, 720, .7);
    if (L.star < .3) { g.strokeStyle = 'rgba(40,30,40,.75)'; g.lineWidth = 3; const bx = ((t * 34 - cam * .2) % (view + 900) + view + 900) % (view + 900) - 400; for (const b of birds) { const f = Math.sin(t * 6 + b.p) * 8; g.beginPath(); g.moveTo(bx - b.x - 13, 235 + b.y - f); g.quadraticCurveTo(bx - b.x - 5, 229 + b.y, bx - b.x, 236 + b.y); g.quadraticCurveTo(bx - b.x + 5, 229 + b.y, bx - b.x + 13, 235 + b.y - f); g.stroke(); } }
    strip('forest', 2, 1920, 640, 190, .45); haze(L, 560, 790, .42);
    for (let i = 0; i < 10; i++) { const x = i * TILE - cam; if (x > -TILE && x < view && img['ground-' + i]) g.drawImage(img['ground-' + i], x, 40, TILE + .6, 1040); }
    // light on the water
    g.fillStyle = css(un2(L.sky[2], L), .32); for (let i = 0; i < water.length; i++) { const x = water[i][0] - cam; if (x < -60 || x > view + 60) continue; const a = Math.sin(t * 1.4 + i * 1.9); if (a > 0) g.fillRect(x - a * 46, water[i][1], a * 92, 2.2); }
    if (travel && !window.journeyBare) posts.forEach(sign);
    if (img.life) for (const [i, x, d] of FOLK) { const p = x - cam; if (p < -120 || p > view + 120) continue; g.fillStyle = 'rgba(22,14,14,.34)'; g.beginPath(); g.ellipse(p, 848, 44, 8, 0, 0, 7); g.fill(); g.save(); g.translate(p, 854); g.scale(d, 1); g.drawImage(img.life, i * 200, 0, 200, 260, -94.600, -246, 189.200, 246); g.restore(); }
    if (img.traveller && travel) {
      const px = who(), moving = Math.abs(speed) > 14, f = stepOf(moving, t), h = 236, w = h * 300 / 360;
      g.fillStyle = 'rgba(22,14,14,.38)'; g.beginPath(); g.ellipse(px, FEET, 58, 9, 0, 0, 7); g.fill();
      g.save(); g.translate(px, FEET + 9); g.scale(face, moving ? 1 : 1 + Math.sin(t * 2.2) * .005); g.drawImage(img.traveller, f % 13 * 300, Math.floor(f / 13) * 360, 300, 360, -w / 2, -h, w, h); g.restore();
    }
    // the hour's light falls over everything; the camp fire pushes it back
    const fx = FIRE - cam, near = L.lamp > .05 && fx > -1000 && fx < view + 1000;
    g.globalCompositeOperation = 'multiply';
    if (near) { const r = 900 + Math.sin(t * 9) * 14 + Math.sin(t * 5.3) * 18, a = L.lamp; q = g.createRadialGradient(fx, 800, 0, fx, 800, r); q.addColorStop(0, css(lc(L.amb, [255, 236, 200], a))); q.addColorStop(.3, css(lc(L.amb, [255, 176, 112], a * .85))); q.addColorStop(.62, css(lc(L.amb, [170, 104, 100], a * .5))); q.addColorStop(1, css(L.amb)); g.fillStyle = q; } else g.fillStyle = css(L.amb);
    g.fillRect(0, 0, view, H); g.globalCompositeOperation = 'lighter';
    if (L.sun[1] < .62) glow(sx, sy, 780, [255, 176, 92], .34 * (L.ember + .25));
    if (L.lamp > .03) for (const [x, y] of LAMPS) { const p = x - cam; if (p > -120 && p < view + 120) { glow(p, y, 120, [255, 150, 60], L.lamp * (.5 + Math.sin(t * 8 + x) * .05)); glow(p, y, 13, [255, 240, 190], L.lamp); } }
    if (near) { glow(fx, 830, 300, [255, 140, 50], .5 * L.lamp); q = g.createLinearGradient(0, 950, 0, 1080); q.addColorStop(0, `rgba(255,150,60,${.28 * L.lamp})`); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; for (let i = 0; i < 9; i++) g.fillRect(fx - 60 + Math.sin(t * 2 + i) * 16, 950 + i * 14, 120 - i * 6, 6); }
    g.globalCompositeOperation = 'source-over';
    if (fx > -200 && fx < view + 200) { const lit = .55 + .45 * L.lamp; g.fillStyle = '#1b1210'; for (const a of [-.35, .3, -.1]) { g.save(); g.translate(fx, 856); g.rotate(a); g.fillRect(-52, -8, 104, 14); g.restore(); } flame(fx, 854, lit * 1.05, t); }
    // embers, then fireflies
    for (const b of bits) {
      if (L.ember > .03) { const y = 1 - ((b.y + t * b.v * .055) % 1), x = ((b.x + t * .012 * b.v + Math.sin(t * b.v + b.p) * .012 - cam * .00022) % 1 + 1) % 1; g.fillStyle = `rgba(255,${150 + b.p * 14 | 0},70,${L.ember * Math.sin(y * 3.14) * .85})`; g.beginPath(); g.arc(x * view, y * H * .9, b.r, 0, 7); g.fill(); }
      if (L.star > .4 && b.p > 3) { const x = ((b.x * 2600 + Math.sin(t * .5 * b.v + b.p) * 60 - cam * .9) % (view + 200) + view + 200) % (view + 200) - 100, y = 640 + b.y * 260 + Math.cos(t * .7 * b.v + b.p) * 26, a = Math.max(0, Math.sin(t * 1.6 * b.v + b.p * 3)) * L.star; if (a > .02) { glow(x, y, 20, [190, 255, 120], a * .7); g.fillStyle = `rgba(240,255,190,${a})`; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); } }
    }
    // leaves close to the eye
    if (travel && view > 900) for (const [n, x] of [['front1', 1750], ['front2', 3650], ['front1', 6300], ['front2', 8950], ['front1', 11500], ['front2', 14000], ['front1', 16900]]) { const p = x - cam * 1.35; if (img[n] && p > -900 && p < view) g.drawImage(img[n], p, 830, 900, 330); }
  }
  const un2 = (c, L) => c.map((v, i) => v * 255 / Math.max(40, L.amb[i]));
  const who = () => view * (view > 900 ? .3 : .28) + Math.max(0, cam / max - .96) * 25 * (view > 900 ? Math.min(view * .06, 120) : 0);

  // ---- moving
  let held = 0; const stops = $$('.trail a'), dot = $('.trail i');
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (document.hidden) return;
    if (travel) {
      if (held) scrollBy(0, held * dt * 560 / RATE * Math.max(.8, s) * 1.5);
      goal = scrollY / Math.max(1, root.scrollHeight - vh) * max; const was = cam; cam += (goal - cam) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - cam) < .3) cam = goal;
      const d = cam - was; speed = lp(speed, d / dt, .3); if (Math.abs(d) > .4) face = d > 0 ? 1 : -1;
      walk += Math.sign(d) * Math.min(Math.abs(d), 1050 * dt) * face; // fast scrolling must not blur the legs
      if (d || dirty) { track.style.transform = `translate3d(${-cam * s}px,0,0)`; const p = cam / max; if (dot) dot.style.left = p * 100 + '%'; let on = 0; stops.forEach((a, i) => { if (cam >= (+a.dataset.at || 0) - view * .62) on = i; }); stops.forEach((a, i) => i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); root.classList.toggle('walked', cam > 60); }
      odd ^= 1; if (!d && !dirty && Math.abs(speed) < 14 && odd) return; // standing still: half rate is plenty
    } else if (!dirty) return;
    dirty = false; draw(still.matches ? 3 : now / 1000);
    // a slow graphics chip gets a softer picture rather than a stuttering walk
    if (G && travel && Math.abs(speed) > 60 && dt < .05) { slow = lp(slow, dt, .04); if (slow > .0225 && thin > .6 && ++drag > 40) { thin -= .15; drag = 0; slow = .0166; cv.width = Math.round(vw * dens() ); cv.height = Math.round(vh * dens()); dirty = true; } }
  }
  addEventListener('keydown', e => { if (!travel || e.altKey || e.ctrlKey || e.metaKey) return; const v = { ArrowRight: 1, d: 1, D: 1, ArrowLeft: -1, a: -1, A: -1 }[e.key]; if (v) { held = v; e.preventDefault(); } });
  addEventListener('keyup', e => { if (/^(Arrow(Left|Right)|[adAD])$/.test(e.key)) held = 0; }); addEventListener('blur', () => held = 0);
  // sideways swipes walk too
  let tx = 0, ty = 0, tv = 0, side = 0; addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; side = 0; tv = 0; }, { passive: true });
  addEventListener('touchmove', e => { if (!travel) return; const x = e.touches[0].clientX, y = e.touches[0].clientY; if (!side) side = Math.abs(x - tx) > Math.abs(y - ty) + 4 ? 1 : Math.abs(y - ty) > 6 ? -1 : 0; if (side === 1) { tv = tx - x; scrollBy(0, tv * 1.5); } tx = x; ty = y; }, { passive: true });
  addEventListener('touchend', () => { if (side !== 1) return; let v = tv * 1.5; (function glide() { if (Math.abs(v) < .5) return; scrollBy(0, v); v *= .94; requestAnimationFrame(glide); })(); }, { passive: true });
  addEventListener('focusin', e => { if (!travel) return; const p = signs.find(q => q.el.contains(e.target)); if (!p || !e.target.matches(':focus-visible')) return; const r = p.el.getBoundingClientRect(); if (r.left < 0 || r.right > vw) visit(p.x); });
  document.addEventListener('click', e => { const a = e.target.closest('a[href*="#"]'); if (!a || a.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return; if (goTo(a.hash.slice(1), true)) { e.preventDefault(); history.replaceState(null, '', a.hash); } });
  addEventListener('hashchange', () => goTo(location.hash.slice(1), true));
  addEventListener('themechange', () => dirty = true);
  let rz; addEventListener('resize', () => { if (innerWidth === vw && Math.abs(innerHeight - vh) < 130 && matchMedia('(pointer:coarse)').matches) return; const p = cam / max; layout(); if (travel) { scrollTo(0, p * (root.scrollHeight - vh)); cam = goal = p * max; } });
  still.addEventListener?.('change', layout);

  // ---- begin: near scenery first, the rest while they walk
  layout();
  const start = location.hash.slice(1); if (start) goTo(start, false);
  if (travel) cam = goal = scrollY / Math.max(1, root.scrollHeight - vh) * max;
  const i0 = Math.floor(cam / TILE), lit = n => G ? [n, n + '-map'] : [n], first = ['far-0', 'far-1', ...['mid-0', 'mid-1', 'citadel', 'forest-0', 'forest-1', 'traveller', 'life', ...[0, 1, 2].map(i => 'ground-' + Math.min(9, i0 + i))].flatMap(lit), ...(G ? [] : ['cloud1', 'cloud2'])];
  const show = () => root.classList.add('ready');
  Promise.all(first.map(load)).then(() => { show(); (async () => { for (const n of [...Array.from({ length: 10 }, (_, i) => 'ground-' + (i0 + i) % 10).flatMap(lit), 'front1', 'front2']) await load(n); })(); fetch(here + 'water.json').then(r => r.json()).then(w => water = w).catch(() => {}); });
  setTimeout(show, 3500); requestAnimationFrame(frame);
  document.fonts?.ready.then(() => { const p = cam; layout(); if (travel && start) goTo(start, false); });
  window.journey = { get cam() { return cam; }, get max() { return max; }, get view() { return view; }, set cam(v) { scrollTo(0, scrollFor(v)); cam = goal = v; dirty = true; }, ready: () => Object.keys(img).length, get total() { return G ? 38 : 23; }, get lit() { return !!G; }, mood() { const c = cam + view * .5, L = at(c); return { on: travel, night: L.star, rain: G ? rainAt(c) : 0, fire: Math.max(0, 1 - Math.abs(FIRE - c) / 1500), temple: Math.max(0, 1 - Math.min(Math.abs(1250 - c), Math.abs(12160 - c)) / 1500), folk: Math.max(0, ...FOLK.map(f => 1 - Math.abs(f[1] - c) / 900)) }; }, snap() { draw(3); return cv; },
    folk: FOLK, get on() { return travel; }, get scale() { return s; }, get me() { return cam + who(); }, get resting() { return Math.abs(goal - cam) < 3 && Math.abs(speed) < 14; }, turn(d) { face = d; dirty = true; }, redraw() { dirty = true; }, visit: x => visit(x), sfx() {},
    walkTo(x) { let c = cam; for (let i = 0; i < 6; i++) { const keep = cam; cam = c; c = Math.max(0, Math.min(max, x - who())); cam = keep; } scrollTo({ top: scrollFor(c), behavior: 'smooth' }); } };
})();

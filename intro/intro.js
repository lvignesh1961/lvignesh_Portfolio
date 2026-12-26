// First-visit entrance scene for the homepage: a night-side Earth at sunrise, a rocket heading out,
// and a moon that drifts to where the homepage's own moon sits, so the overlay can fade into the page.
// index.html owns the clock, progress bar and skip button; this file only draws the scene at a given moment.
// Textures are NASA public-domain imagery (see credits.txt). three.js is shared with try-a-shift/.
import * as T from '../try-a-shift/lib/three.module.min.js';

const base = new URL('.', import.meta.url).href;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const rad = Math.PI / 180;

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 show(vec3 c){return pow(1.-exp(-c*1.25),vec3(1./2.2));}`;

/* ---------- rocket hull textures, painted once onto canvases ---------- */
function hullTextures() {
  const W = 1024, H = 1024;
  const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const [cc, c] = make(), [bc, b] = make(), [rc, r] = make();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#dfe4ec'; c.fillRect(0, 0, W, H);
  b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  r.fillStyle = '#707070'; r.fillRect(0, 0, W, H);
  // panels: each plate gets its own slight tone and roughness, with a recessed seam and rivets
  const rows = [0, 90, 200, 330, 450, 590, 700, 820, 930, 1024];
  for (let j = 0; j < rows.length - 1; j++) {
    const n = j % 2 ? 8 : 6, w = W / n, y = rows[j], h = rows[j + 1] - y;
    for (let i = 0; i < n; i++) {
      const x = i * w, d = rnd();
      c.fillStyle = `rgba(${d > .5 ? '255,255,255' : '96,110,140'},${.05 + rnd() * .13})`; c.fillRect(x, y, w, h);
      r.fillStyle = `rgba(${d > .5 ? '40,40,40' : '190,190,190'},.35)`; r.fillRect(x, y, w, h);
      c.strokeStyle = 'rgba(38,48,72,.62)'; c.lineWidth = 2.5; c.strokeRect(x, y, w, h);
      b.strokeStyle = '#1c1c1c'; b.lineWidth = 5; b.strokeRect(x, y, w, h);
      for (let k = 12; k < w; k += 22) for (const yy of [y + 9, y + h - 9]) {
        b.fillStyle = '#d8d8d8'; b.beginPath(); b.arc(x + k, yy, 2.6, 0, 7); b.fill();
        c.fillStyle = 'rgba(60,70,95,.35)'; c.beginPath(); c.arc(x + k, yy, 1.8, 0, 7); c.fill();
      }
    }
  }
  // site-indigo bands and a dark interstage
  const band = (y, h, col, rough) => { c.fillStyle = col; c.fillRect(0, y, W, h); r.fillStyle = rough; r.fillRect(0, y, W, h); };
  band(286, 30, '#4b45b8', '#5a5a5a'); band(322, 8, '#8a8edb', '#5a5a5a');
  band(596, 74, '#171c2b', '#9a9a9a');
  for (let i = 0; i < 64; i++) { b.fillStyle = i % 2 ? '#5a5a5a' : '#a0a0a0'; b.fillRect(i * 16, 600, 16, 66); }
  // lettering, repeated so one side always faces the camera
  c.fillStyle = '#232a45'; c.font = '800 74px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const x of [128, 384, 640, 896]) { c.save(); c.translate(x, 462); c.rotate(-Math.PI / 2); c.scale(1, -1); c.fillText('VIGNESH', 0, 0, 236); c.restore(); }
  // streaks and soot, heavier near the engine
  for (let i = 0; i < 420; i++) {
    const y = H * Math.pow(rnd(), .55), h = 30 + rnd() * 130;
    const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(40,46,66,0)'); g.addColorStop(1, `rgba(40,46,66,${.03 + rnd() * .1})`);
    c.fillStyle = g; c.fillRect(rnd() * W, y - h, 1 + rnd() * 5, h);
  }
  const soot = c.createLinearGradient(0, 780, 0, H); soot.addColorStop(0, 'rgba(18,20,30,0)'); soot.addColorStop(1, 'rgba(18,20,30,.72)');
  c.fillStyle = soot; c.fillRect(0, 780, W, H - 780);
  const tex = (cv, srgb) => { const t = new T.CanvasTexture(cv); t.wrapS = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  return { map: tex(cc, true), bump: tex(bc), rough: tex(rc) };
}

function buildRocket(own) {
  const g = new T.Group(), R = .064, tx = hullTextures(); own.push(tx.map, tx.bump, tx.rough);
  const hull = new T.MeshStandardMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 1.6, roughnessMap: tx.rough, roughness: 1, metalness: .38, envMapIntensity: 1 });
  const dark = new T.MeshStandardMaterial({ color: 0x2a3044, roughness: .5, metalness: .75 });
  const metal = new T.MeshStandardMaterial({ color: 0x9aa0ae, roughness: .3, metalness: 1, side: T.DoubleSide });
  // hull profile, nose at +Y; texture runs nose (top) to engine (bottom)
  const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push(new T.Vector2(R * Math.pow(Math.sin(t * Math.PI / 2), .78), .5 - .26 * t)); }
  pts.push(new T.Vector2(R, .05), new T.Vector2(R, -.12), new T.Vector2(R, -.3), new T.Vector2(R * 1.03, -.36), new T.Vector2(R * 1.03, -.4), new T.Vector2(R * .86, -.415));
  const body = new T.LatheGeometry(pts, 64), uv = body.attributes.uv, pos = body.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) + .415) / .915);
  g.add(new T.Mesh(body, hull));
  // engine bell and ring
  const bell = []; for (let i = 0; i <= 12; i++) { const t = i / 12; bell.push(new T.Vector2(mix(.018, .046, Math.pow(t, .6)), -.405 - .085 * t)); }
  g.add(new T.Mesh(new T.LatheGeometry(bell, 40), metal));
  const ring = new T.Mesh(new T.TorusGeometry(.046, .003, 10, 40), dark); ring.rotation.x = Math.PI / 2; ring.position.y = -.49; g.add(ring);
  // four swept fins and thin raceways
  const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(.082, -.085); s.lineTo(.086, -.15); s.lineTo(.06, -.142); s.lineTo(0, -.12); s.closePath();
  const fin = new T.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelThickness: .0025, bevelSize: .0025, bevelSegments: 2 }); fin.translate(R * .97, -.25, -.003);
  const race = new T.CapsuleGeometry(.005, .3, 4, 10);
  for (let i = 0; i < 4; i++) {
    const f = new T.Mesh(fin, dark); f.rotation.y = i * Math.PI / 2; g.add(f);
    if (i % 2) { const c = new T.Mesh(race, dark), a = i * Math.PI / 2; c.position.set(Math.cos(a) * R, -.02, Math.sin(a) * R); g.add(c); }
  }
  // exhaust: a blue-violet plume, like a methane engine, which is also the site's accent range
  const plumeU = { time: { value: 0 }, power: { value: 1 } };
  const plumeM = new T.ShaderMaterial({ uniforms: plumeU, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `varying vec2 vU;varying float vF;void main(){vU=uv;vec3 n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vF=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}`,
    fragmentShader: `${NOISE}varying vec2 vU;varying float vF;uniform float time,power;void main(){float d=1.-vU.y;
      float n=fbm(vec2(vU.x*14.,d*7.-time*9.));float core=pow(vF,2.2);float fall=pow(1.-d,1.7);
      float diamonds=.75+.45*pow(.5+.5*cos(d*46.),3.)*exp(-d*4.);
      vec3 c=mix(vec3(.30,.34,1.),vec3(.45,.78,1.),core);c=mix(c,vec3(1.),exp(-d*9.)*core);
      float a=core*fall*(.55+.75*n)*diamonds*power;gl_FragColor=vec4(c*a*1.7,a);}` });
  const plume = new T.Mesh(new T.CylinderGeometry(.041, .085, .62, 40, 24, true), plumeM); plume.position.y = -.795; g.add(plume);
  const glow = sprite([[0, 'rgba(235,242,255,1)'], [.12, 'rgba(150,185,255,.75)'], [.4, 'rgba(96,92,255,.2)'], [1, 'rgba(60,60,220,0)']], own); glow.position.y = -.5; glow.scale.setScalar(.46); g.add(glow);
  return { g, plumeU, glow, plume };
}

function sprite(stops, own) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; own.push(t);
  return new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
}

/* ---------- the scene ---------- */
// moonTarget() returns {x, y, r} in CSS pixels: where the homepage moon is and how big.
export async function createIntro(canvas, { moonTarget, onLoad = () => {} }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x0b0d12, 1);
  const own = [];

  const names = ['earth-day', 'earth-night', 'earth-glow', 'earth-clouds', 'moon']; let done = 0;
  const loader = new T.TextureLoader();
  let maps;
  try {
    maps = await Promise.all(names.map(async n => {
      const t = await loader.loadAsync(base + n + '.webp');
      t.wrapS = T.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); own.push(t); onLoad(++done / names.length); return t;
    }));
  } catch (e) { renderer.dispose(); throw e; }
  const [day, night, glowMap, clouds, moonMap] = maps;

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .01, 200); scene.add(cam);
  const sun = new T.Vector3(0, 0, -1), camW = new T.Vector3();

  // sky: the page's own background colour, with a faint navy-to-indigo dust band that fades out at the end
  const skyU = { fade: { value: 1 } };
  const sky = new T.Mesh(new T.SphereGeometry(90, 32, 24), new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${NOISE}varying vec3 vD;uniform float fade;void main(){vec3 d=normalize(vD);vec2 p=vec2(atan(d.x,-d.z)*2.2,d.y*3.4);
      float band=exp(-pow((d.y-.38-.42*d.x)*2.6,2.));float n=fbm(p*1.7+3.);float w=fbm(p*4.+n*3.);
      vec3 base=vec3(.0431,.051,.0706);vec3 c=mix(vec3(.05,.13,.25),vec3(.17,.16,.42),n)*band*pow(w,1.8)*.8;
      c+=vec3(.004,.028,.058)*(1.-band*.4);gl_FragColor=vec4(base+c*fade+(hash(gl_FragCoord.xy)-.5)/255.,1.);}` }));
  sky.renderOrder = -10; scene.add(sky);

  // stars
  const N = 3600, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), ss = new Float32Array(N); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    const z = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - z * z), m = Math.pow(rnd(), 7), h = rnd();
    sp.set([80 * q * Math.cos(a), 80 * z, 80 * q * Math.sin(a)], i * 3); ss[i] = 1.25 + m * 2.4;
    const b = .34 + m * .9 + rnd() * .3; sc.set(h > .8 ? [b, b * .88, b * .74] : h > .45 ? [b * .78, b * .88, b] : [b, b, b], i * 3);
  }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(sc, 3)); sg.setAttribute('size', new T.BufferAttribute(ss, 1));
  const starU = { px: { value: 1 }, time: { value: 0 } };
  const stars = new T.Points(sg, new T.ShaderMaterial({ uniforms: starU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float size;attribute vec3 color;varying vec3 vC;uniform float px,time;void main(){float tw=.82+.18*sin(time*2.3+position.x*7.+position.y*3.);vC=color*tw;gl_PointSize=size*px*1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.15,d),1.);}` }));
  stars.renderOrder = -9; scene.add(stars);

  // Earth
  const eU = { day: { value: day }, night: { value: night }, glow: { value: glowMap }, clouds: { value: clouds }, sun: { value: sun }, camW: { value: camW }, drift: { value: 0 } };
  const earth = new T.Mesh(new T.SphereGeometry(1, 192, 128), new T.ShaderMaterial({ uniforms: eU,
    vertexShader: `varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${NOISE}varying vec2 vU;varying vec3 vN,vP;uniform sampler2D day,night,glow,clouds;uniform vec3 sun,camW;uniform float drift;
    float cloudAt(vec2 u){vec2 w=vec2(fbm(u*vec2(260.,130.)),fbm(u*vec2(260.,130.)+9.))-.47;float c=texture2D(clouds,u+w*.0032).r;float d=fbm(u*vec2(900.,450.));return smoothstep(.13,.95,c*(.72+.6*d));}
    void main(){vec3 N=normalize(vN),V=normalize(camW-vP);float ndl=dot(N,sun),ndv=max(dot(N,V),0.);
      vec2 cu=vU+vec2(drift,0.);float c=cloudAt(cu);
      vec3 g=pow(texture2D(day,vU).rgb,vec3(2.2));float sea=smoothstep(.0,.05,g.b-g.r*1.15);
      g=mix(g,g*vec3(.62,.95,1.2),sea);
      float lit=smoothstep(-.05,.22,ndl)*max(ndl+.06,0.);
      vec3 sunset=mix(vec3(1.,.42,.2),vec3(1.,.97,.92),smoothstep(.0,.3,ndl));
      vec3 col=g*(1.-c*.35)*lit*sunset*2.6;
      vec3 H=normalize(sun+V);col+=sea*(1.-c)*pow(max(dot(N,H),0.),60.)*sunset*smoothstep(-.02,.1,ndl)*1.6;
      col=mix(col,vec3(.92,.96,1.)*lit*sunset*1.9,c*.88);
      // night side: moonlit blue ground and cloud tops, then city lights with a soft halo
      float dark=1.-smoothstep(-.12,.06,ndl);
      vec3 moonlit=(g*vec3(.35,.6,1.)*.16+vec3(.0016,.0045,.0105))*(1.-c)+c*vec3(.012,.026,.052)*(.7+.6*fbm(cu*vec2(700.,350.)));
      col+=moonlit*(.35+.65*ndv)*dark;
      float l=max(texture2D(night,vU).r-.03,0.),h=texture2D(glow,vU).r;
      vec3 city=mix(vec3(1.,.5,.18),vec3(1.,.86,.66),smoothstep(.1,.75,l))*pow(l,1.15)*3.4+vec3(1.,.48,.2)*h*.5;
      col+=city*dark*(1.-c*.72)*smoothstep(.0,.25,ndv);
      // air: thicker toward the edge, indigo at night and sky blue near sunrise
      float rim=pow(1.-ndv,3.2);float dawn=smoothstep(-.42,.2,ndl);
      vec3 air=mix(vec3(.05,.07,.26),vec3(.22,.62,1.),dawn);col+=air*rim*mix(.34,1.25,dawn);
      gl_FragColor=vec4(show(col),1.);}` }));
  const earthTilt = new T.Group(); earthTilt.add(earth); scene.add(earthTilt);

  // atmosphere beyond the edge of the planet
  const air = new T.Mesh(new T.SphereGeometry(1.2, 128, 96), new T.ShaderMaterial({ uniforms: { sun: { value: sun }, camW: { value: camW } }, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vP;uniform vec3 sun,camW;void main(){vec3 d=normalize(vP-camW);vec3 q=camW-d*dot(camW,d);float r=length(q);float h=max(r-1.,0.);
      float s=dot(q/r,sun);float dawn=smoothstep(-.42,.22,s);
      float thin=exp(-h*62.),wide=exp(-h*20.);
      vec3 c=mix(vec3(.10,.12,.42),vec3(.24,.62,1.),dawn)*(thin*mix(.42,1.5,dawn)+wide*mix(.05,.42,dawn));
      c+=vec3(1.,.5,.24)*thin*pow(smoothstep(-.12,.16,s),2.)*.9*exp(-h*40.);
      c*=smoothstep(.2,.12,h);gl_FragColor=vec4(pow(1.-exp(-c*1.2),vec3(1./1.7)),1.);}` }));
  scene.add(air);

  // sun: a small disc and two glows that swell as it clears the edge
  const flare = sprite([[0, 'rgba(255,255,255,1)'], [.05, 'rgba(255,248,232,1)'], [.12, 'rgba(255,214,160,.55)'], [.35, 'rgba(140,180,255,.16)'], [1, 'rgba(80,110,255,0)']], own);
  const streak = sprite([[0, 'rgba(220,235,255,.9)'], [.25, 'rgba(130,175,255,.28)'], [1, 'rgba(90,110,255,0)']], own);
  for (const s of [flare, streak]) { s.material.depthTest = false; s.renderOrder = 5; cam.add(s); }

  // moon, held in front of the camera so it can land exactly on the homepage moon
  const mU = { map: { value: moonMap }, L: { value: new T.Vector3() } };
  const moon = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({ uniforms: mU,
    vertexShader: `varying vec2 vU;varying vec3 vN;void main(){vU=uv;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${NOISE}varying vec2 vU;varying vec3 vN;uniform sampler2D map;uniform vec3 L;void main(){vec2 e=vec2(1./1024.,1./512.);
      float a=texture2D(map,vU).g,bx=texture2D(map,vU+vec2(e.x,0.)).g-a,by=texture2D(map,vU+vec2(0.,e.y)).g-a;
      vec3 n=normalize(vN-vec3(bx,by,0.)*1.1);float l=dot(n,normalize(L));float lit=smoothstep(-.04,.5,l);
      vec3 t=pow(texture2D(map,vU).rgb,vec3(2.2))*vec3(.94,.98,1.12);
      vec3 c=t*lit*2.7+t*vec3(.03,.05,.11);gl_FragColor=vec4(show(c),1.);}` }));
  moon.rotation.set(.1, -1.5, 0); cam.add(moon);
  const halo = sprite([[0, 'rgba(190,205,255,.34)'], [.35, 'rgba(150,170,255,.13)'], [1, 'rgba(120,140,255,0)']], own); cam.add(halo);

  // rocket and its lights
  const rk = buildRocket(own), holder = new T.Group(); holder.add(rk.g); cam.add(holder);
  const key = new T.DirectionalLight(0xfff0dc, 4.2), fill = new T.DirectionalLight(0xd3dcf5, 1.35), under = new T.HemisphereLight(0xb4c0ea, 0x274d78, .6);
  cam.add(key, key.target, fill, fill.target); scene.add(under); fill.position.set(.6, .5, 1.2);
  const envS = new T.Scene(); envS.add(new T.Mesh(new T.SphereGeometry(5, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: `varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;void main(){vec3 c=mix(vec3(.05,.17,.36),vec3(.02,.025,.06),smoothstep(-.5,.35,p.y));c+=vec3(1.5,1.25,1.)*pow(max(dot(p,normalize(vec3(-.8,.35,.2))),0.),18.)*3.;c+=vec3(.3,.4,.9)*pow(max(dot(p,normalize(vec3(.8,.4,.5))),0.),8.);gl_FragColor=vec4(c,1.);}` })));
  const pm = new T.PMREMGenerator(renderer), env = pm.fromScene(envS, .03); scene.environment = env.texture; own.push(env, pm);

  /* ---------- framing: everything is placed in screen terms, so phones and wide monitors both compose ---------- */
  let W = 1, H = 1, tanV = 1, tanH = 1, ratio = Math.min(window.devicePixelRatio || 1, 1.75);
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    tanV = Math.tan(cam.fov * rad / 2); tanH = tanV * cam.aspect; starU.px.value = ratio * (W < 700 ? .95 : 1.1);
  }
  const at = (x, y, d, out = new T.Vector3()) => out.set(x * tanH * d, y * tanV * d, -d);
  const D = 1.9, limb = Math.asin(1 / D), v1 = new T.Vector3(), v2 = new T.Vector3(), up = new T.Vector3(0, 1, 0), q1 = new T.Quaternion();
  const path = new T.CatmullRomCurve3();
  function layoutRocket() {
    const s = clamp(cam.aspect * .8, .42, 1); holder.scale.setScalar(.3 * s);
    path.points = [at(-1.75, -1.15, .5), at(-.95, -.62, .56), at(-.3, -.2, .68), at(.18, .16, .95), at(.42, .44, 1.9), at(.56, .62, 7)];
  }

  // p runs 0 to 1 over the whole flight; time is in seconds and only drives small motion
  function render(p, time) {
    const lift = smooth(.6, 1, p), pitch = mix(25.5, 27.5, smooth(0, .6, p)) + 40 * lift * lift;
    cam.position.set(0, 0, D); cam.rotation.set(pitch * rad, 0, mix(-7, 0, smooth(0, .75, p)) * rad); cam.updateMatrixWorld(); camW.copy(cam.position);
    earthTilt.rotation.x = 8 * rad; earth.rotation.y = (-90 + 99 - 9 * p) * rad; eU.drift.value = -.006 * p;

    // find where the planet's edge crosses a chosen screen column, then raise the sun through it
    const toEarth = v2.set(0, 0, -1).applyQuaternion(q1.copy(cam.quaternion).invert());
    const sx = -.42, rise = mix(-3.2, 2.6, smooth(.02, .7, p)) * rad; let lo = -6, hi = 6;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; at(sx, m, 1, v1).normalize(); if (v1.angleTo(toEarth) > limb + rise) hi = m; else lo = m; }
    at(sx, (lo + hi) / 2, 1, v1).normalize(); const sunCam = v1.clone(); sun.copy(sunCam).applyQuaternion(cam.quaternion);
    const seen = smooth(-.5, 1.2, rise / rad), dim = 1 - smooth(.78, .97, p);
    flare.position.copy(sunCam).multiplyScalar(30); flare.scale.setScalar(30 * mix(.16, .52, seen)); flare.material.opacity = seen * dim;
    streak.position.copy(flare.position); streak.scale.set(30 * mix(.3, 1.5, seen), 30 * mix(.012, .035, seen), 1); streak.material.opacity = smooth(-1.6, .6, rise / rad) * .85 * dim;
    key.position.copy(sunCam).multiplyScalar(3).add(v2.set(-.8, .5, 2.2)); key.intensity = mix(2.2, 4.6, seen);

    // moon
    const m = moonTarget(W, H), k = smooth(.12, .97, p), dM = 24;
    const small = W < 700, mx = mix(small ? .3 : .6, m.x / W * 2 - 1, k), my = mix(small ? .74 : .86, 1 - m.y / H * 2, k), mr = m.r * mix(1.55, 1, k);
    at(mx, my, dM, moon.position); moon.scale.setScalar(mr / H * 2 * tanV * dM); moon.rotation.y = -1.5 + .12 * p;
    mU.L.value.set(-.85, mix(.2, -.62, k), mix(.42, -.22, k)); halo.position.copy(moon.position); halo.scale.setScalar(moon.scale.x * 5.2);

    // rocket
    const f = clamp((p - .05) / .78), e = f * f * (3 - 2 * f) * .55 + f * .45; holder.visible = f > 0 && f < 1;
    if (holder.visible) {
      path.getPoint(e, holder.position); path.getTangent(e, v1).normalize(); holder.quaternion.setFromUnitVectors(up, v1); rk.g.rotation.y = .5 + time * .16;
      const burn = .8 + .5 * smooth(.35, .7, f); rk.plumeU.time.value = time; rk.plumeU.power.value = burn; rk.plume.scale.y = 1 + .05 * Math.sin(time * 41) + .35 * smooth(.35, .7, f); rk.plume.position.y = -.485 - .31 * rk.plume.scale.y;
      rk.glow.scale.setScalar((.44 + .03 * Math.sin(time * 53)) * burn); rk.glow.material.opacity = 1 - smooth(.9, 1, f);
    }
    skyU.fade.value = 1 - smooth(.8, 1, p); starU.time.value = time; sky.position.copy(cam.position); stars.position.copy(cam.position);
    renderer.render(scene, cam);
  }

  resize(); layoutRocket();
  maps.forEach(t => renderer.initTexture(t));
  await renderer.compileAsync(scene, cam);

  return {
    render,
    resize() { resize(); layoutRocket(); },
    // lets a slow device trade sharpness for smoothness
    lighten() { if (ratio > .7) { ratio = Math.max(.7, ratio * .72); resize(); return true; } return false; },
    dispose() {
      scene.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); });
      own.forEach(o => o.dispose()); renderer.dispose(); renderer.forceContextLoss();
    }
  };
}

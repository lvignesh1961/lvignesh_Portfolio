// Lights the journey for real: normal maps, roughness maps, light passing through leaves, cloth and skin, and procedural noise
// for clouds, mist, water, timber and fire. journey.js decides what is where; if WebGL 2 is missing it paints the flat version instead.
window.JourneyLight = (cv) => {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const VS = `#version 300 es
  uniform vec4 uR,uUV;uniform vec2 uV;uniform float uRot;out vec2 p,uv;
  void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);uv=q;vec2 c=(q-.5)*uR.zw;float a=cos(uRot),b=sin(uRot);p=uR.xy+uR.zw*.5+vec2(c.x*a-c.y*b,c.x*b+c.y*a);gl_Position=vec4(p.x/uV.x*2.-1.,1.-p.y/uV.y*2.,0,1);}`;
  const HEAD = `#version 300 es
  precision highp float;precision highp sampler2D;in vec2 p,uv;out vec4 o;uniform sampler2D uN;uniform float uT,uCam;uniform vec2 uV;uniform vec3 uAmb,uSunC;uniform vec2 uSun;uniform float uStar;
  vec3 lin(vec3 c){return c*c;} vec3 dis(vec3 c){c=c*(1.+c*.06)/(1.+c*.16);return sqrt(max(c,0.));}
  float fbm(vec2 q){return texture(uN,q).r*.5+texture(uN,q*2.03+.13).g*.27+texture(uN,q*4.1+.37).b*.15+texture(uN,q*8.3+.71).a*.08;}
  float dith(){return(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`;
  // point lights: lamps and the camp fire
  const LAMP = `uniform vec4 uL[7];uniform vec3 uLC[7];uniform int uLn;`;
  const F = {
    sky: HEAD + `uniform vec3 uS0,uS1,uS2;
    void main(){float v=p.y/760.;vec3 c=v<.5?mix(uS0,uS1,v*2.):mix(uS1,uS2,min(1.,v*2.-1.));
     float ds=distance(p,uSun);vec3 glow=mix(uSunC,vec3(1.,.86,.55),.5);
     if(uStar>.02){vec2 q=p/9.,i=floor(q);float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5);if(h>.988){vec2 f=fract(q)-.5;float tw=.6+.4*sin(uT*1.4+h*4e3);c+=uStar*tw*smoothstep(.26,.0,length(f))*(1.-v)*vec3(1.,.97,.9)*fract(h*991.);}}
     float up=1.-uStar;c+=glow*(exp(-ds/170.)*.55+exp(-ds/46.)*.45)*up;c=mix(c,vec3(1.,.985,.9),smoothstep(38.,35.,ds)*up);
     vec2 mo=vec2(uV.x*.74,150.+(1.-uStar)*160.);float dm=distance(p,mo);
     if(uStar>.03){c+=vec3(.42,.52,.72)*uStar*(exp(-dm/110.)*.42);if(dm<36.){vec2 m=(p-mo)/34.;float z=sqrt(max(0.,1.-dot(m,m))),cr=fbm(m*.045+.2)*.75+fbm(m*.11)*.25;vec3 n=normalize(vec3(m,z));float l=max(0.,dot(n,normalize(vec3(.35,-.4,.8))));c=mix(c,vec3(.98,.96,.88)*(.25+.8*l)*(.55+.75*smoothstep(.36,.62,cr)),smoothstep(35.,33.,dm)*uStar);}}
     // clouds: layered noise, lit from wherever the sun or moon stands
     if(p.y<620.){vec2 q=vec2(p.x+uCam*.045+uT*7.,p.y*2.1)/2600.;vec2 w=vec2(uT*.0007,0);float n=fbm(q+w),band=smoothstep(-60.,120.,p.y)*smoothstep(600.,240.,p.y);float big=texture(uN,q*.31+.4).g;
      float d=smoothstep(.50,.72,n*.72+big*.34)*band;
      if(d>.004){vec2 L=uStar>.5?mo:uSun;vec2 dir=normalize(L-p)*vec2(1.,2.1)*34./2600.;float n2=fbm(q+w+dir)*.72+big*.34;float lit=clamp(.62+(n*.72+big*.34-n2)*5.2,0.,1.);float rim=exp(-distance(p,L)/330.);
       vec3 sh=mix(c,uAmb*vec3(.62,.62,.72),.55),li=mix(uAmb*1.04,uSunC,.35)+rim*glow*.35;c=mix(c,mix(sh,li,lit),d*mix(.86,.5,uStar));}}
     o=vec4(c+dith(),1);}`,
    mist: HEAD + `uniform vec4 uC;uniform vec2 uY;
     void main(){float k=smoothstep(uY.x,uY.y,p.y);float n=fbm(vec2(p.x+uCam*.3+uT*10.,p.y*2.6)/1900.);float a=uC.a*k*(.62+.76*n);a=clamp(a,0.,1.);o=vec4((uC.rgb+dith())*a,a);}`,
    lit: HEAD + LAMP + `uniform sampler2D uA,uM;uniform vec4 uUV;uniform vec2 uTS;uniform float uFlip,uDeep,uWX,uWater;uniform vec4 uFog;
     float pan(float i,vec2 t){float e=.75/uTS.y;return texture(uM,vec2(t.x,(clamp(t.y,e,1.-e)+i)*.25)).r;}
     void main(){vec2 t=uUV.xy+uv*uUV.zw;vec4 a=texture(uA,t);vec2 wp=vec2(p.x+uWX,p.y);
      float rough=pan(2.,t),wet=uWater*step(918.,p.y)*step(rough,.31);if(a.a<.004){o=vec4(0);return;}
      vec3 alb=lin(a.rgb/a.a);float sss=pan(3.,t);
      vec3 n=vec3(pan(0.,t)*2.-1.,1.-pan(1.,t)*2.,0.);n.x*=uFlip;
      vec3 V=vec3(0,0,1);vec3 sunC=lin(uSunC),amb=lin(uAmb);
      if(wet>.5){ // water: rippled mirror of the bank and sky
       float dep=clamp((p.y-944.)/136.,0.,1.),sc=mix(1.7,.8,dep);vec2 q=vec2(wp.x,p.y*3.4)*sc/900.;
       vec2 r=vec2(texture(uN,q+vec2(uT*.010,uT*.022)).r-texture(uN,q*1.9+vec2(-uT*.017,uT*.013)).g,texture(uN,q*1.3+vec2(uT*.012,-uT*.02)).b-texture(uN,q*3.1+vec2(-uT*.02,uT*.03)).a);
       float fine=texture(uN,q*3.7+vec2(uT*.03,uT*.05)).g-.5;
       vec2 m=vec2(t.x+r.x*mix(.004,.013,dep),(948.-(p.y-948.)*2.7+r.y*mix(16.,64.,dep)-40.)/1040.);m.x=clamp(m.x,.0007,.9993);
       vec4 rf=texture(uA,m)+.0;vec3 sky=lin(uFog.rgb)*1.05;vec3 bank=lin(rf.a>.01?rf.rgb/rf.a:vec3(0))*amb*.85;vec3 R=mix(sky,bank,rf.a);
       float fr=mix(.62,.20,dep)*mix(1.,.8,uAmb.b)+r.y*.35;vec3 body=mix(vec3(.030,.075,.062),vec3(.010,.032,.036),dep)*(amb+.05)*1.5+alb*amb*.22;
       vec3 c=mix(body,R,clamp(fr,.12,.9));
       float gl1=smoothstep(.10,.34,r.y+fine*.55);float col=exp(-abs(p.x-uSun.x+r.x*160.)/mix(70.,170.,dep));c+=sunC*gl1*(col*1.1+.05)*(1.-uStar);
       float mc=exp(-abs(p.x-uV.x*.74+r.x*160.)/mix(40.,110.,dep));c+=vec3(.42,.52,.7)*gl1*mc*uStar*.8;
       for(int i=0;i<uLn;i++){float k=exp(-abs(p.x-uL[i].x+r.x*120.)/mix(14.,34.,dep)*(uL[i].z>500.?.28:1.));c+=uLC[i]*uL[i].w*k*(gl1*.9+.10)*.55;}
       o=vec4(dis(c)*a.a,a.a);return;}
      // fine grain the maps are too small to hold
      vec2 g=wp/300.;float s0=texture(uN,g).r,gx=texture(uN,g+vec2(.0045,0)).r-s0,gy=texture(uN,g+vec2(0,.0045)).r-s0;float gr=(.25+rough)*(1.-sss*.7);n.xy+=vec2(-gx,gy)*gr*.9;
      n.xy*=uDeep;n=normalize(vec3(n.xy,sqrt(max(.06,1.-min(.94,dot(n.xy,n.xy))))));
      float r2=clamp(rough+(s0-.5)*.18,.12,1.);bool metal=rough<.31&&sss<.2;vec3 F0=metal?alb*1.25:vec3(.045);
      float lum=dot(alb,vec3(.3,.59,.11));vec3 thru=alb/max(.03,lum)*lum; // light that has been inside comes out more saturated
      thru=pow(max(alb,vec3(.001)),vec3(.82))*mix(vec3(1.),vec3(1.12,1.02,.62),step(alb.r,alb.g))*1.25;
      // sky light from above, bounced light from the red road below
      vec3 bounce=amb*vec3(.80,.62,.46);vec3 c=alb*mix(bounce,amb,.5+.5*n.y)*mix(.60,.70,uStar)*(metal?1.25:1.);
      // the sun (or moon) as key light
      vec2 key=mix(uSun,vec2(uV.x*.74,150.),step(.5,uStar));vec3 kc=mix(sunC,amb*1.15,step(.5,uStar));vec2 kd=vec2(key.x-p.x,p.y-key.y);float dist=length(kd);
      vec3 l=normalize(vec3(kd/760.,.62));float w=sss*.55,nl=max(0.,(dot(n,l)+w)/(1.+w));vec3 h=normalize(l+V);float sh=2./(r2*r2*r2*r2)+1.;float sp=pow(max(0.,dot(n,h)),min(sh,260.))*(min(sh,260.)+8.)*.04;
      c+=alb*kc*nl*(metal?.7:.86)+F0*kc*sp*nl*(metal?2.6:1.)*(1.-r2*.55);
      // subsurface: the light stands behind, so thin things glow with it
      float thin=.45+.9*texture(uN,wp/520.+.3).g;float back=sss*thin*(exp(-dist/430.)*1.25+.16)*(.55+.45*max(0.,-dot(n.xy,normalize(kd))+.5));c+=thru*kc*back*mix(.62,.30,uStar);
      vec3 fl=vec3(0);float edge=1.-n.z;c+=kc*alb*edge*edge*exp(-dist/600.)*.9;
      for(int i=0;i<uLn;i++){vec2 d=vec2(uL[i].x-p.x,p.y-uL[i].y);float q=length(d)/uL[i].z;if(q>=1.)continue;float at=(1.-q*q);at*=at/(1.+q*q*9.);vec3 L=normalize(vec3(d,uL[i].z*.20));float k=max(0.,(dot(n,L)+w)/(1.+w));vec3 H=normalize(L+V);float s=pow(max(0.,dot(n,H)),min(sh,160.))*(min(sh,160.)+8.)*.04;fl+=uLC[i]*uL[i].w*at*(alb*k*1.9+F0*s*(metal?1.4:1.)+thru*sss*.35);}c+=fl/(1.+max(fl.r,fl.g)*.75);
      c=mix(c,lin(uFog.rgb),uFog.a);
      o=vec4((dis(c)+dith())*a.a,a.a);}`,
    fx: HEAD + LAMP + `uniform sampler2D uA;uniform int uMode;uniform vec4 uC;uniform vec2 uSz;uniform float uSeed;
     void main(){vec2 q=uv*2.-1.;
      if(uMode==0){vec4 a=texture(uA,uv);o=vec4(a.rgb*uC.rgb,a.a)*uC.a;}
      else if(uMode==1){float d=length(q);float k=d<1.?mix(1.,.35,min(1.,d/.4))*step(d,.4)+step(.4,d)*.35*(1.-(d-.4)/.6):0.;k*=k*.5+.5;o=vec4(uC.rgb*uC.a*k,0);}
      else if(uMode==2){float k=smoothstep(1.,.15,length(q));o=vec4(uC.rgb*uC.a*k,uC.a*k);}
      else if(uMode==3){ // fire
       float y=1.-uv.y,x=q.x;vec2 s=vec2(x*.055+uSeed,y*.07-uT*.085);float n=fbm(s*1.6),n2=texture(uN,vec2(x*.16+uSeed,y*.16-uT*.27)).g;x+=(n-.5)*1.1*y+(n2-.5)*.35*y;
       float body=(1.-pow(abs(x)/(.62*(1.-y*.72)+.02),2.))*(1.-y*.95);float f=body+(n-.5)*1.5*(.25+y)+(n2-.5)*.7*y;f*=smoothstep(0.,.07,y+.03)*smoothstep(1.,.72,y);float a=smoothstep(.10,.42,f),h=smoothstep(.15,.95,f);
       vec3 c=mix(vec3(.75,.10,.02),vec3(1.,.42,.06),smoothstep(0.,.4,h));c=mix(c,vec3(1.,.80,.32),smoothstep(.3,.72,h));c=mix(c,vec3(1.,.97,.80),smoothstep(.72,1.,h));o=vec4(c*a,a*.72)*uC.a;}
      else if(uMode==4){ // hewn timber with noise for its grain; uSz is its size, taller than wide or the reverse
       bool up=uSz.y>uSz.x;vec2 g=up?vec2(uv.x*uSz.x,uv.y*uSz.y):vec2(uv.y*uSz.y,uv.x*uSz.x);float wd=up?uSz.x:uSz.y;float across=g.x/wd*2.-1.;vec2 k=vec2(g.x/70.+uSeed,g.y/900.+uSeed*3.);
       float a0=texture(uN,k).r*.6+texture(uN,k*2.7).g*.4,a1=texture(uN,k+vec2(.012,0)).r*.6+texture(uN,k*2.7+vec2(.032,0)).g*.4;float ring=texture(uN,k*vec2(5.,2.)).b;
       vec3 alb=lin(mix(vec3(.27,.17,.10),vec3(.60,.41,.25),a0*.75+ring*.35));alb*=.55+.6*smoothstep(.18,.5,a0);vec2 nn=vec2(across*.72-(a1-a0)*2.6,0.);vec3 n=up?vec3(nn.x,0,0):vec3(0,-nn.x,0);n.z=sqrt(max(.1,1.-dot(n.xy,n.xy)));n=normalize(n);
       vec3 amb=lin(uAmb),kc=mix(lin(uSunC),amb*1.1,step(.5,uStar));vec2 key=mix(uSun,vec2(uV.x*.74,150.),step(.5,uStar));vec3 l=normalize(vec3(vec2(key.x-p.x,p.y-key.y)/760.,.62));vec3 h=normalize(l+vec3(0,0,1));
       vec3 c=alb*amb*(.5+.18*n.y)+alb*kc*max(0.,dot(n,l))*.95+kc*.045*pow(max(0.,dot(n,h)),18.);
       for(int i=0;i<uLn;i++){vec2 d=vec2(uL[i].x-p.x,p.y-uL[i].y);float q2=length(d)/uL[i].z;if(q2>=1.)continue;float at=(1.-q2*q2);at*=at/(1.+q2*q2*9.);c+=uLC[i]*uL[i].w*at*alb*max(0.,dot(n,normalize(vec3(d,uL[i].z*.2))))*2.1;}
       float e=smoothstep(1.,1.-3./wd,abs(across));o=vec4(dis(c)*e,e);}
      else if(uMode==5){float f=uSeed,x=abs(q.x);float y=q.y*.5+.1-f*(x*x*1.1-x*1.3)*.6;float a=smoothstep(.13,.05,abs(y)-.05*(1.-x))*step(x,.97);a*=uC.a;o=vec4(uC.rgb*a,a);}
     }`
  };
  const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; };
  const P = {}, vs = sh(gl.VERTEX_SHADER, VS);
  for (const k in F) { const pr = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, F[k]); gl.attachShader(pr, vs); gl.attachShader(pr, f); gl.linkProgram(pr); P[k] = { pr, f, u: {} }; }
  for (const k in P) { const { pr, f, u } = P[k]; if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.info('journey light off:', k, gl.getShaderInfoLog(f)); return null; } for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(pr, n); } gl.useProgram(pr); if (u.uN) gl.uniform1i(u.uN, 0); if (u.uA) gl.uniform1i(u.uA, 1); if (u.uM) gl.uniform1i(u.uM, 2); }
  gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const wrap = m => { for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, m); };
  { // noise: smooth random values, four independent sheets, repeating
    const n = 256, d = new Uint8Array(n * n * 4); let q = 987654321; for (let i = 0; i < d.length; i++) { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; d[i] = q >>> 24; }
    const base = new Uint8Array(d.length); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let s = 0; const at = (i, j) => d[(((y + j) & 255) * n + ((x + i) & 255)) * 4 + c]; const X = x & 7, Y = y & 7, gx = x - X, gy = y - Y, u = X / 8, v = Y / 8, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v), C = (i, j) => d[(((gy + j * 8) & 255) * n + ((gx + i * 8) & 255)) * 4 + c]; s = (C(0, 0) * (1 - f) + C(1, 0) * f) * (1 - g) + (C(0, 1) * (1 - f) + C(1, 1) * f) * g; base[(y * n + x) * 4 + c] = s * .82 + at(0, 0) * .10 + (at(1, 0) + at(0, 1)) * .04; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, base); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); wrap(gl.REPEAT);
  }
  let cur, L, view, t, lamps = [], lc = [];
  const use = (k, f) => { cur = P[k]; gl.useProgram(cur.pr); if (cur.at !== t) { cur.at = t; const u = cur.u; u.uT && gl.uniform1f(u.uT, t % 5000); gl.uniform2f(u.uV, view, 1080); u.uCam && gl.uniform1f(u.uCam, L.cam); u.uAmb && gl.uniform3fv(u.uAmb, L.a); u.uSunC && gl.uniform3fv(u.uSunC, L.sc); u.uSun && gl.uniform2f(u.uSun, L.sx, L.sy); u.uStar && gl.uniform1f(u.uStar, L.star); if (u.uLn) { gl.uniform1i(u.uLn, lamps.length / 4); if (lamps.length) { gl.uniform4fv(u.uL, lamps); gl.uniform3fv(u.uLC, lc); } } } return cur.u; };
  const quad = (x, y, w, h, rot = 0) => { gl.uniform4f(cur.u.uR, x, y, w, h); gl.uniform1f(cur.u.uRot, rot); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
  const api = {
    gl,
    texture(bmp, map) { const x = gl.createTexture(); bind(1, x); gl.texImage2D(gl.TEXTURE_2D, 0, map ? gl.R8 : gl.RGBA, map ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, bmp); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); wrap(gl.CLAMP_TO_EDGE); x.w = bmp.width; x.h = bmp.height; return x; },
    begin(o) { L = o; view = o.view; t = o.t; lamps = []; lc = []; for (const a of o.lamps.slice(0, 7)) { lamps.push(...a[0]); lc.push(...a[1]); } gl.viewport(0, 0, cv.width, cv.height); const u = use('sky'); gl.uniform3fv(u.uS0, L.sky[0]); gl.uniform3fv(u.uS1, L.sky[1]); gl.uniform3fv(u.uS2, L.sky[2]); quad(0, 0, view, 1080); },
    mist(c, a, y0, y1, yEnd = 790) { const u = use('mist'); gl.uniform4f(u.uC, ...c, a); gl.uniform2f(u.uY, y0, y1); quad(0, y0, view, yEnd - y0); },
    lit(tex, map, x, y, w, h, { uv = [0, 0, 1, 1], flip = 1, deep = 1, wx = 0, water = 0, fog = 0 } = {}) { if (x > view || x + w < 0) return; const u = use('lit'); bind(1, tex); bind(2, map); gl.uniform4fv(u.uUV, uv); gl.uniform2f(u.uTS, map.w, map.h / 4); gl.uniform1f(u.uFlip, flip); gl.uniform1f(u.uDeep, deep); gl.uniform1f(u.uWX, wx); gl.uniform1f(u.uWater, water); gl.uniform4f(u.uFog, ...L.fogc, fog); quad(x, y, w, h); },
    fx(mode, x, y, w, h, c, { seed = 0, rot = 0, tex } = {}) { if (x > view || x + w < 0) return; const u = use('fx'); gl.uniform1i(u.uMode, mode); gl.uniform4fv(u.uC, c); gl.uniform2f(u.uSz, w, h); gl.uniform1f(u.uSeed, seed); if (tex) bind(1, tex); quad(x, y, w, h, rot); }
  };
  return api;
};

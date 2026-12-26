// The realistic food bank. People: Microsoft Rocketbox avatars and motion capture (MIT).
// Props, room lighting: Poly Haven (CC0). Concrete, plaster, cardboard, asphalt: Poly Haven and ambientCG (CC0).
// Everything on stage is worked out from the game state S in index.html, so any step can be shown or restored.
import * as T from 'three';
import {GLTFLoader} from './lib/loaders/GLTFLoader.js';
const stage=document.getElementById('stage'),note=document.getElementById('no3d');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,small0=innerWidth<=820;
let R;try{R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){note.textContent='The 3D room can’t run in this browser, but the shift still plays.';throw e}
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.18;

/* loading, with real progress */
const bytes=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
const PROPS='cardboard_box_01 plastic_crate_02 long_life_food bananas food_apple_01 yellow_onion wall_clock worn_metal_rack hand_truck painted_wooden_table tree_small_02 covered_car clipboard standing_chalkboard_01 garden_gloves_01 rollershutter_door korean_fire_extinguisher_01 WetFloorSign_01'.split(' ');
const CAST=['you','priya','sam','dad','kid1','kid2'],HAIR={you:1,priya:1,dad:1};
const files=[...PROPS,...CAST].map(n=>n+'.glb').concat('moves.json','env.json'),got={};let total=files.length+30,done=0;
const tick=()=>{done++;note.textContent='Opening the warehouse… '+Math.min(99,Math.round(done/total*100))+'%'};
const buf=async f=>{const r=await fetch('m/'+f);if(!r.ok)throw Error(f+' '+r.status);const b=await r.arrayBuffer();tick();return b};
const TL=new T.TextureLoader(),tex=(f,srgb=true,rep=0)=>TL.loadAsync('m/'+f+'.webp').then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}tick();return t});
const GL=new GLTFLoader();GL.register(p=>{p.textureLoader=new T.TextureLoader(p.options.manager);return {name:'plain_images'}});
const glb=async f=>GL.parseAsync(await buf(f),'');
const G3={},AV={},TX={};let MOVES,ENV;
try{await Promise.all([...PROPS.map(async n=>G3[n]=(await glb(n+'.glb')).scene),...CAST.map(async n=>{const [g,...t]=await Promise.all([glb(n+'.glb'),tex(n+'_body_color'),tex(n+'_head_color'),tex(n+'_body_normal',false),tex(n+'_head_normal',false),HAIR[n]?tex(n+'_opacity_color'):null]);AV[n]={root:g.scene,t}}),
 buf('moves.json').then(b=>MOVES=JSON.parse(new TextDecoder().decode(b))),buf('env.json').then(b=>ENV=JSON.parse(new TextDecoder().decode(b))),
 ...['floor','plaster','card','asphalt'].map(async n=>TX[n]=await Promise.all([tex(n+'_c',true,1),tex(n+'_n',false,1)]))])}
catch(e){note.textContent='The 3D room didn’t load, but the shift still plays. Reload to try again.';throw e}
try{await Promise.all(['500','600','700'].map(x=>document.fonts.load(x+' 20px Rubik')))}catch{}
stage.append(R.domElement);note.remove();

// refracting glass makes the whole room draw twice per frame, so any glass in the props becomes plain clear glass
for(const n in G3)G3[n].traverse(m=>{if(m.isMesh&&m.material.transmission>0)m.material=new T.MeshStandardMaterial({color:'#ffffff',transparent:true,opacity:.1,roughness:.05,depthWrite:false})});
const W=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.3,120);
{const h=new Uint16Array(bytes(ENV.b)),n=ENV.w*ENV.h,d=new Uint16Array(n*4);for(let i=0;i<n;i++){d[i*4]=h[i*3];d[i*4+1]=h[i*3+1];d[i*4+2]=h[i*3+2];d[i*4+3]=15360}
 const t=new T.DataTexture(d,ENV.w,ENV.h,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.LinearSRGBColorSpace;t.flipY=true;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;const pm=new T.PMREMGenerator(R);W.environment=pm.fromEquirectangular(t).texture;t.dispose();pm.dispose()}
const hemi=new T.HemisphereLight(0xffffff,0xb0a698,.5),sun=new T.DirectionalLight(0xffecd0,3.6);
sun.position.set(8,15,9);sun.target.position.set(1,0,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0002;sun.shadow.normalBias=.025;sun.shadow.radius=2;
Object.assign(sun.shadow.camera,{left:-14,right:14,top:12,bottom:-12,near:1,far:40});W.add(hemi,sun,sun.target);

const AX=['getX','getY','getZ','getW'];
/* small building helpers */
const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),P2=Math.PI*2,up=V3(0,1,0),mm=new T.Matrix4(),_dum=new T.Object3D();
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>x*x*x*(x*(6*x-15)+10);
let sd=7;const rnd=(a=1,b=0)=>{sd=(sd*16807)%2147483647;return b+(a-b)*(sd/2147483647)};
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.8,...o});
const add=(g,geo,mat,x=0,y=0,z=0,sh=true)=>{const m=new T.Mesh(geo,mat.isMaterial||Array.isArray(mat)?mat:M(mat));m.position.set(x,y,z);m.castShadow=sh;m.receiveShadow=true;g.add(m);return m};
const B=(w,h,d)=>new T.BoxGeometry(w,h,d),C=(r,h,n=24)=>new T.CylinderGeometry(r,r,h,n),G=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const room=G(W);
// box whose texture keeps its real-world scale
const TB=(w,h,d,s)=>{const g=B(w,h,d),u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){const ax=Math.abs(n.getX(i))>.5?[d,h]:Math.abs(n.getY(i))>.5?[w,d]:[w,h];u.setXY(i,u.getX(i)*ax[0]/s,u.getY(i)*ax[1]/s)}return g};
const pbr=(k,c='#fff',r=.85,n=1)=>M(c,{map:TX[k][0],normalMap:TX[k][1],normalScale:new T.Vector2(n,n),roughness:r});
// pull one object out of a model as plain geometry, standing on y=0 and centred
const part=(n,re,s=1,rot)=>{const root=G3[n];root.updateMatrixWorld(true);const out=[];root.traverse(m=>{if(!m.isMesh||(re&&!re.test(m.name)&&!re.test(m.parent.name)))return;const g=new T.BufferGeometry();g.setIndex(m.geometry.index);for(const k of ['position','normal','uv']){const a=m.geometry.attributes[k];if(!a)continue;const f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)f[i*a.itemSize+j]=a[AX[j]](i);g.setAttribute(k,new T.BufferAttribute(f,a.itemSize))}
  g.applyMatrix4(m.matrixWorld);if(rot)g.applyMatrix4(mm.makeRotationFromEuler(rot));g.scale(s,s,s);out.push([g,m.material])});
 const b=new T.Box3();out.forEach(([g])=>{g.computeBoundingBox();b.union(g.boundingBox)});const c=b.getCenter(V3());out.forEach(([g])=>g.translate(-c.x,-b.min.y,-c.z));out.size=b.getSize(V3());return out};
const mk=(p,pt,x=0,y=0,z=0,r=0)=>{const g=G(p,x,y,z);g.rotation.y=r;for(const [a,m] of pt)add(g,a,m);return g};
// many copies of the same thing, drawn together
const LOT=new Map();const put1=(pt,x,y,z,r=0,s=1,c=null,tx=0,tz=0)=>{pt=LOW.get(pt)||pt;if(!LOT.has(pt))LOT.set(pt,[]);_dum.position.set(x,y,z);_dum.rotation.set(tx,r,tz,'YXZ');_dum.scale.setScalar(s);_dum.updateMatrix();LOT.get(pt).push([_dum.matrix.clone(),c])};
const flush=()=>{for(const [pt,l] of LOT)for(const [g,m] of pt){const i=new T.InstancedMesh(g,m,l.length);l.forEach(([x,c],j)=>{i.setMatrixAt(j,x);if(l.some(q=>q[1]))i.setColorAt(j,new T.Color(c||'#fff'))});i.castShadow=i.receiveShadow=true;room.add(i)}LOT.clear()};
const inst=(pt,n)=>pt.map(([g,m])=>{const i=new T.InstancedMesh(g,m,n);i.castShadow=i.receiveShadow=true;i.frustumCulled=false;room.add(i);return i});
function paint(w,h,f,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return M('#fff',{map:t,roughness:.7,...o})}
const F='Rubik,Arial,sans-serif';
const words=(bg,fg,lines,size,w,h,o)=>paint(w,h,x=>{if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.font=`700 ${size}px ${F}`;lines.forEach((l,i)=>x.fillText(l,w/2,h/2+(i-(lines.length-1)/2)*size*1.12))},o);
const plane=(p,w,h,m,x,y,z,r=0)=>{const q=add(p,new T.PlaneGeometry(w,h),m,x,y,z,false);q.rotation.y=r;return q};

/* the things people handle */
const milk=part('long_life_food',/milk/,1.12),tom=part('long_life_food',/tomatoes/,1.3),bean=part('long_life_food',/beans/,1.25),sard=part('long_life_food',/sardines/,1.2),apple=part('food_apple_01'),onion=part('yellow_onion',null,1.15),nana=part('bananas',/bunch/);
const carton=part('cardboard_box_01',null,1.3),truck=part('hand_truck'),rack=part('worn_metal_rack'),bench=part('painted_wooden_table');
// lighter versions of the detailed props: same look at the size they're seen, far fewer triangles to draw
let SIMP=null;try{SIMP=(await import('./lib/meshopt_simplifier.module.js')).MeshoptSimplifier;await SIMP.ready}catch{SIMP=null}
const lite=(pt,k,err=.02)=>{if(!SIMP)return pt;const o=pt.map(([g,m])=>{const n=new T.BufferGeometry();for(const a in g.attributes)n.setAttribute(a,g.attributes[a]);const [ix]=SIMP.simplify(new Uint32Array(g.index.array),g.attributes.position.array,3,Math.floor(g.index.count/3*k)*3,err);n.setIndex(new T.BufferAttribute(g.attributes.position.count<65536?new Uint16Array(ix):ix,1));return [n,m]});o.size=pt.size;return o};
const LOW=new Map();for(const p of [milk,tom,bean])LOW.set(p,lite(p,.3,.03));for(const p of [apple,onion])LOW.set(p,lite(p,.5,.02));
for(const p of [carton,rack,truck])lite(p,.35).forEach(([g],i)=>p[i][0]=g);
// plastic crate in several colours: take the photo texture back to grey, then tint it
const crate0=part('plastic_crate_02',null,1.12);{const m=crate0[0][1]=crate0[0][1].clone(),i=m.map.image,c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.drawImage(i,0,0,512,512);const d=x.getImageData(0,0,512,512);for(let j=0;j<d.data.length;j+=4){const l=Math.min(255,(d.data[j]*.45+d.data[j+1]*.55)*1.25);d.data[j]=d.data[j+1]=d.data[j+2]=l}x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;m.map=t}
LOW.set(crate0,lite(crate0,.35));
const crateC=c=>{const p=[[crate0[0][0],crate0[0][1].clone()]];p[0][1].color.set(c);return p};
const RED='#b3261c',BLUE='#1f4fa3',YEL='#d99a14',GRN='#2f7d46';
const card=pbr('card','#fff',.92,.8);card.side=T.DoubleSide;
const merge=l=>{const pos=[],nor=[],uv=[],ix=[];let o=0;for(const g of l){pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);for(const i of g.index.array)ix.push(i+o);o+=g.attributes.position.count}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g};
// an open carton with its flaps folded out
const openBox=(w,h,d,fl=.13)=>{const t=.006,l=[],q=(a,x,y,z,rx=0,rz=0)=>{a.applyMatrix4(mm.makeRotationFromEuler(new T.Euler(rx,0,rz)));a.translate(x,y,z);l.push(a)};q(TB(w,t,d,.5),0,t/2,0);for(const s of [-1,1]){q(TB(w,h,t,.5),0,h/2,s*d/2);q(TB(t,h,d,.5),s*w/2,h/2,0);const a=.95+s*.12;q(TB(w*.98,fl,t,.5),0,h+Math.cos(a)*fl/2,s*(d/2+Math.sin(a)*fl/2),s*a);q(TB(t,fl*.9,d*.96,.5),s*(w/2+Math.sin(a)*fl*.45),h+Math.cos(a)*fl*.45,0,0,-s*a)}return [[merge(l),card]]};
const hampBox=openBox(.46,.21,.36,.09),bigBox=openBox(.62,.24,.38,.1);
// rice in a soft printed bag, pasta in a printed box
const riceP=(()=>{const g=new T.SphereGeometry(1,28,20),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const sq=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);x=sq(x,.45);y=sq(y,.4);z=sq(z,.8);const pin=1-.75*Math.pow(Math.abs(y),6);p.setXYZ(i,x*.075*(1+.04*Math.sin(y*19+x*7)),y*.125+.125,z*.045*pin*(1+.09*Math.sin(y*13+x*9)))}g.computeVertexNormals();
 const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/.15+.5,p.getY(i)/.25);return [[g,paint(300,500,(x,w,h)=>{x.fillStyle='#efe9da';x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){x.fillStyle=`rgba(${190+rnd(50)},${180+rnd(50)},${150+rnd(50)},.5)`;x.fillRect(rnd(w),rnd(h),7,2.4)}x.fillStyle='#1d5c3a';x.fillRect(0,130,w,215);x.fillStyle='#fff';x.textAlign='center';x.font=`700 74px ${F}`;x.fillText('RICE',w/2,232);x.font=`500 25px ${F}`;x.fillText('Long grain white',w/2,274);x.fillText('2 kg',w/2,312)},{roughness:.38})]]})();
const pastaP=(()=>{const front=(x,w,h)=>{x.fillStyle='#123f86';x.fillRect(0,0,w,h);x.fillStyle='#e8b23a';x.beginPath();x.ellipse(w/2,h*.66,w*.38,h*.2,0,0,7);x.fill();x.strokeStyle='#b97f16';x.lineWidth=5;for(let i=0;i<26;i++){const a=rnd(P2),r=rnd(w*.27);x.beginPath();x.arc(w/2+Math.cos(a)*r,h*.66+Math.sin(a)*r*.62,10,rnd(3),rnd(3)+2.4);x.stroke()}x.fillStyle='#fff';x.textAlign='center';x.font=`700 58px ${F}`;x.fillText('PASTA',w/2,h*.25);x.font=`500 23px ${F}`;x.fillText('Macaroni',w/2,h*.33);x.fillText('900 g',w/2,h*.94)};
 const a=paint(256,400,front,{roughness:.5}),b=paint(64,128,(x,w,h)=>{x.fillStyle='#123f86';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(10,40,44,34)},{roughness:.5});const g=B(.14,.22,.055);g.translate(0,.11,0);g.clearGroups();g.addGroup(0,24,0);g.addGroup(24,12,1);return [[g,[b,a]]]})();
const jarP=(()=>{const g=C(.042,.1);g.translate(0,.055,0);const l=C(.0425,.06);l.translate(0,.055,0);const c=C(.044,.022);c.translate(0,.118,0);return [[g,M('#a8713a',{roughness:.12})],[l,paint(512,128,(x,w,h)=>{x.fillStyle='#f3ead3';x.fillRect(0,0,w,h);x.fillStyle='#8a4a17';x.font=`700 44px ${F}`;x.textAlign='center';for(const q of [.25,.75]){x.fillText('Peanut',w*q,58);x.fillText('butter',w*q,104)}},{roughness:.6})],[c,M(RED,{roughness:.4})]]})();

/* room */
{const fl=pbr('floor','#f6eee2',.52,.6);const f=add(room,TB(18.4,.3,13.4,3.2),fl,0,-.15,0,false);
 add(room,TB(18.6,.7,13.6,2),pbr('plaster','#8d857a',.95),0,-.62,0,false);const as=pbr('asphalt','#fff',.95);add(room,TB(7,.4,13.6,2.6),as,12.7,-.32,0,false);add(room,TB(7,.55,13.6,2),pbr('plaster','#6d6862',.95),12.7,-.79,0,false);
 const line=M('#e9e4d6',{roughness:.9}),yl=M('#d8a51e',{roughness:.75});for(let i=0;i<4;i++)add(room,B(3,.006,.1),line,14.4,-.117,-4+i*2.9,false);for(const z of [.25,3.85])add(room,B(9.6,.004,.07),yl,-1.6,.002,z,false);
 const wall=pbr('plaster','#f1ece2',.95,.7),low=pbr('plaster','#51708f',.7,.7);
 add(room,TB(18.4,4.6,.25,2.6),wall,0,2.3,-6.6);add(room,TB(18.4,1.25,.02,2.6),low,0,.625,-6.468,false);add(room,TB(.25,4.6,13.4,2.6),wall,-9.1,2.3,0);add(room,TB(.02,1.25,13.2,2.6),low,-8.968,.625,0,false);
 const curb=pbr('plaster','#a9a196',.95);add(room,TB(18.4,.22,.2,2),curb,0,.11,6.6);add(room,TB(.2,.22,4.9,2),curb,9.1,.11,4.25);add(room,TB(.2,.22,6.2,2),curb,9.1,.11,-3.6);
 for(const [w,h,d,x,y,z] of [[18.4,.12,.02,0,.06,-6.455],[.02,.12,13.2,-8.955,.06,0]])add(room,B(w,h,d),'#3a3835',x,y,z,false)}
// sliding glass door
const alu=M('#4b4f54',{metalness:.85,roughness:.38});for(const z of [-.5,1.8])add(room,B(.14,2.5,.1),alu,9.1,1.25,z);add(room,B(.18,.22,2.4),alu,9.1,2.55,.65);
const glass=new T.MeshPhysicalMaterial({color:'#dfeeee',transparent:true,opacity:.22,roughness:.04,metalness:0});
const leaf=z=>{const g=G(room,9.1,0,z);const p=add(g,B(.02,2.3,1.02),glass,0,1.2,0,false);p.receiveShadow=false;for(const s of [-1,1])add(g,B(.045,2.4,.05),alu,0,1.22,s*.525);for(const y of [.05,2.4])add(g,B(.045,.07,1.1),alu,0,y,0);return g};const doors=[leaf(.1),leaf(1.2)];
// windows
const sky=new T.MeshBasicMaterial({color:'#dfeef7'});for(const z of [-3.6,4]){add(room,B(.05,1.5,2.4),alu,-8.96,2.7,z,false);for(let i=0;i<3;i++)for(let j=0;j<2;j++)add(room,B(.03,.68,.74),sky,-8.93,2.35+j*.71,z+(i-1)*.785,false)}
{const g=mk(room,part('rollershutter_door',/^(?!.*graffiti)/),-8.93,0,.25,Math.PI/2)}
// sign, clock
plane(room,4.6,.78,paint(1400,238,(x,w,h)=>{x.fillStyle='#a3271c';x.fillRect(0,0,w,h);x.strokeStyle='#f4ead8';x.lineWidth=6;x.strokeRect(14,14,w-28,h-28);x.fillStyle='#fbf4e6';x.font=`700 104px ${F}`;x.textAlign='center';x.textBaseline='middle';x.fillText('Community Food Bank',w/2,h/2+6)},{roughness:.55}),.6,3.35,-6.45);
plane(room,.62,.86,words('#f3efe4','#26323d',['Not','sure?','Ask!'],108,420,580),-6.4,2.5,-6.45);
const clock=G(room,5.6,3.3,-6.44);clock.scale.setScalar(2.4);let hh,mh;{const src=G3.wall_clock.clone(true);clock.add(src);src.updateMatrixWorld(true);const hands={};src.traverse(m=>{if(/_hand/.test(m.name)&&m.isMesh||/_hand/.test(m.name)&&m.children.some(c=>c.isMesh))hands[/minute/.test(m.name)?'m':/hours/.test(m.name)?'h':'s']=m});
 const piv=o=>{const c=new T.Box3().setFromObject(o).getCenter(V3());clock.worldToLocal(c);const g=G(clock);g.attach(o);const a=Math.atan2(c.x,c.y);return {g,a}};hh=piv(hands.h);mh=piv(hands.m);src.traverse(m=>{m.receiveShadow=true})}
// shelving along the back wall
[-4.35,-3.42,-2.49,-1.56,-.63,.3,1.23,2.16,3.09,4.02,4.95,5.88].forEach((x,k)=>{put1(rack,x,0,-5.95);[.42,.92,1.41,1.9].forEach((y,j)=>{const t=(k*3+j*2)%5;if(x===-.63&&j===1){for(let i=0;i<3;i++)put1(tom,x-.34+i*.13,y,-6.08,rnd(6))}
 else if(t<2)put1(carton,x+rnd(.04,-.04),y,-5.95,Math.PI/2+rnd(.08,-.08),rnd(1,.92));else if(t===2)for(let i=0;i<12;i++)put1(i%5===4?tom:bean,x-.34+(i%6)*.135,y,-5.82-(i/6|0)*.15,rnd(6));else if(t===3)for(let i=0;i<10;i++)put1(i%4===3?milk:milk,x-.33+(i%5)*.165,y,-5.82-(i/5|0)*.17,rnd(.3,-.3));else{put1(crate0,x,y,-5.93,0,1,[RED,BLUE,GRN][k%3]);for(let i=0;i<9;i++)put1(i%2?apple:onion,x-.17+(i%3)*.17,y+.13+rnd(.03),-6.05+(i/3|0)*.12,rnd(6),1.3)}})});
const table=(x,z,sx,sz,r=0,sy=1)=>{const g=mk(room,bench,x,0,z,r);g.scale.set(sx,sy,sz);return g};
mk(room,truck,6.9,0,-5.3,-.5);mk(room,part('korean_fire_extinguisher_01'),8.3,0,-6.1,.4);mk(room,part('WetFloorSign_01'),-7.9,0,4.9,.8);
const crateFill=(x,y,z,k)=>{for(let i=0;i<8;i++){const X=x-.17+(i%4)*.115,Z=z-.09+(i/4|0)*.18,q=[tom,milk,bean,milk,onion,apple][(i+k*2)%6];put1(q,X,y+(q===milk?.05:q===apple||q===onion?.2:.13),Z,rnd(6),q===apple||q===onion?1.25:1,null,rnd(.28,-.28),rnd(.28,-.28))}};
{const cs=[RED,YEL,BLUE,GRN];let k=0;for(const [zz,row] of [[-4.85,[4,4,3,2]],[-4.4,[4,3,2,1]]])row.forEach((n,l)=>{for(let i=0;i<n;i++){const x=-6.5+(i-(n-1)/2)*.66+rnd(.05,-.05),y=l*.29,z=zz+rnd(.04,-.04);k++;put1(crate0,x,y,z,rnd(.1,-.1),1.12,cs[(k*7+l)%4]);if(l===n-1||l===row.length-1||(row[l+1]||0)<n&&(i===0||i===n-1)||zz>-4.5)crateFill(x,y,z,k)}})}

/* movers: loose things that travel to where the story needs them */
const mv=[];const mover=(o,spd=6)=>{const m={o,p:o.position.clone(),r:o.rotation.y,s:1,k:spd,to(x,y,z,s=1,r=null){this.p.set(x,y,z);this.s=s;if(r!=null)this.r=r;return this}};mv.push(m);return m};
table(-5.6,-1.6,1.245,.88);const st=G(room,-5.6,0,-1.6),TT=.945;
const bin=mk(st,crateC(BLUE),-1.02,TT,0,0);bin.scale.setScalar(1.22);
const loose=[[-.42,.2,tom],[-.5,-.16,bean],[.62,-.18,milk],[.86,.12,tom],[1.12,-.12,bean],[1.27,.22,milk]].map(([x,z,p],i)=>Object.assign(mover(mk(st,p,x,TT,z,i*1.1)),{x,z,h:p.size.y*.8}));
const pasta=[[.6,.24],[-.64,.08]].map(([x,z],i)=>Object.assign(mover(mk(st,pastaP,x,TT,z,.3-i*.5)),{x,z,h:.18}));
const dent=tom.map(([g,m])=>[g.clone(),m]);{const h=tom.size.y,r=tom.size.x/2;for(const [g] of dent){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=Math.hypot(x-r*.75,y-h,z-r*.75)/(r*1.35);if(d<1){const k=(1-d*d)*r*.62;p.setXYZ(i,x-k*.6,y-k*.75,z-k*.6)}}g.computeVertexNormals()}}
const oddA=mk(st,bean,-.1,TT,-.06,.3),oddB=mk(st,dent,.24,TT,-.06,0);oddA.scale.setScalar(1.15);oddB.scale.setScalar(1.15);
plane(oddA,.06,.036,words('#fff','#111',['BEST BY','NOV 2026'],44,300,180),0,.135,bean.size.z/2+.004);
const odd=[mover(oddA),mover(oddB)];const ringM=new T.MeshBasicMaterial({color:'#e0452f',transparent:true,opacity:.9});const rings=odd.map(()=>{const r=add(st,new T.TorusGeometry(.105,.007,8,48),ringM,0,0,0,false);r.rotation.x=Math.PI/2;return r});
const later=mk(st,bigBox,1,0,-1.55);plane(later,.4,.13,words('#fff',RED,['Check later'],64,400,130),0,.13,.195);const mLater=mover(later);
const fresh=G(room,-5.6,0,-1.6),mFresh=[RED,YEL,BLUE].map((c,i)=>{const g=mk(fresh,crateC(c),-.9+i*.9,0,1.9);return mover(g)});
const gloves=mk(st,part('garden_gloves_01'),-1.02,TT,.38,.5);

/* packing: 40 hampers on six tables */
const PT={x:.5,z:-2.4,h:.945};for(const x of [-1.35,1.35])for(const z of [-.97,0,.97])table(PT.x+x,PT.z+z,1.12,.85);
const N=40,pos=i=>[PT.x-2.24+(i%8)*.64,PT.h,PT.z-1.1+(4-Math.floor(i/8))*.55];
const iBox=inst(hampBox,N),iCer=inst(LOW.get(milk),N),iCan=inst(LOW.get(tom),N),iRice=inst(riceP,N),iPas=inst(pastaP,8);
const fill=new Float32Array(N),rice=new Float32Array(N);let hOn=1;const flagOn=new Float32Array(8);
const flagM=M('#d8402c',{roughness:.6,side:T.DoubleSide}),stick=M('#d9c39a');const flagG=p=>{const g=G(p);add(g,C(.004,.36,8),stick,0,.18,0);const f=add(g,new T.PlaneGeometry(.13,.08,6,1),flagM,.067,.31,0);const q=f.geometry.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,Math.sin(q.getX(i)*40)*.008);f.geometry.computeVertexNormals();return g};
const flags=[...Array(8)].map((_,j)=>{const [x,y,z]=pos(32+j),g=flagG(room);g.position.set(x+.15,y+.05,z+.12);g.visible=false;return g});
const tote=mk(room,crateC(YEL),-.6,.92,-5.78);tote.scale.setScalar(.9);for(let i=0;i<6;i++){const r=mk(tote,riceP,-.17+(i%3)*.17,.08,-.08+(i/3|0)*.16,rnd(.4,-.4));r.rotation.x=rnd(.2,-.2)}const mTote=mover(tote);
const toteP=mk(room,crateC(GRN),3.55,0,-3.62);toteP.scale.setScalar(.9);for(let i=0;i<8;i++)mk(toteP,pastaP,-.17+(i%4)*.115,.09,-.09+(i/4|0)*.17,Math.PI/2+rnd(.2,-.2));const mToteP=mover(toteP);

/* front table */
const FT={x:5.6,z:.7,h:.945};table(FT.x,FT.z,1.45,.75,Math.PI/2);
const hamper=(z,full)=>{const g=mk(room,hampBox,FT.x,FT.h,z,Math.PI/2+rnd(.1,-.1));if(full){mk(g,milk,-.13,.03,-.05,.3);mk(g,tom,.05,.05,.07);mk(g,riceP,.12,.03,-.07,.2);mk(g,apple,-.02,.1,-.08);mk(g,nana,-.05,.12,.07,.6).scale.setScalar(.8)}else{mk(g,riceP,.12,.03,-.07,.2);mk(g,apple,-.12,.04,.08)}return g};[-.72,-.05,1.32,2.05].forEach(z=>hamper(z,1));hamper(.6,0);
const items=[milk,bean,jarP].map((p,i)=>{const x=FT.x-.1+(i===2)*.1,z=.6+[-.1,.08,-.02][i];return Object.assign(mover(mk(room,p,x,FT.h+.03+(i>0)*.05,z,1.4)),{x,y:FT.h+.03+(i>0)*.05,z})});
const board=part('standing_chalkboard_01',null,.46),stand=mk(room,board,4.35,0,2.15);{const s=board.size;const w=plane(stand,.31,.25,words(null,'#f4f1e6',['Allergies?','Ask us'],68,340,270,{transparent:true,roughness:1}),0,s.y*.56,s.z*.235+.012);w.rotation.x=-.21;w.name='chalk'}const mStand=mover(stand);

/* clean-up */
const litter=[[-3.1,2.5],[-2.3,3.3],[-3.2,4.1],[-.5,2.3],[-1.9,4.7],[1.1,2.4],[2.0,3.4],[1.9,4.6],[-.1,4.9],[.3,1.5]].map(([x,z],i)=>{const g=mk(room,carton,x,0,z,i*1.3);g.scale.setScalar(.001);return Object.assign(mover(g,12),{x,z,i})});
const spare=mover(mk(room,carton,3.1,0,3.7));

/* car park */
{const car=mk(room,part('covered_car'),14.3,-.12,-2.55,Math.PI/2+.02);const tr=part('tree_small_02');tr.forEach(([g,m])=>{m.side=T.DoubleSide;if(m.transparent||m.alphaTest||m.alphaMap){m.transparent=false;m.alphaTest=.3}});for(const [x,z,s,r] of [[10.5,-5.5,.95,0],[15.3,-5.4,1.1,2]]){const t=mk(room,tr,x,-.12,z,r);t.scale.setScalar(s);add(room,C(.55,.05,28),M('#4a3a2b',{roughness:1}),x,-.1,z,false)}}
flush();

/* people: scanned-style avatars driven by recorded motion, with hands and feet corrected to reach real points */
const CL={};{const q=new Int16Array(bytes(MOVES.q));for(const c of MOVES.clips){c.q=q.subarray(c.off,c.off+c.names.length*c.n*4);c.ix=Object.fromEntries(c.names.map((n,i)=>[n,i]));CL[c.nm]=c}}
const RT=0,LF=1,ppl=[];let DT=0,NOW=0;
const _a=V3(),_b=V3(),_c=V3(),_t=V3(),_w=V3(),_u=V3(),_v=V3(),_ax=V3(),_q=new T.Quaternion(),_q2=new T.Quaternion(),_q3=new T.Quaternion(),XA=V3(1,0,0);
const cloth=(c)=>{const m=M(c,{roughness:.88,side:T.DoubleSide,transparent:false,alphaTest:.5});const s=256,k=document.createElement('canvas');k.width=s;k.height=s*2;const x=k.getContext('2d');x.fillStyle='#fff';x.beginPath();x.moveTo(s*.3,0);x.lineTo(s*.7,0);x.quadraticCurveTo(s*.74,s*.5,s*.98,s*.62);x.lineTo(s*.98,s*1.95);x.quadraticCurveTo(s*.98,s*2,s*.92,s*2);x.lineTo(s*.08,s*2);x.quadraticCurveTo(s*.02,s*2,s*.02,s*1.95);x.lineTo(s*.02,s*.62);x.quadraticCurveTo(s*.26,s*.5,s*.3,0);x.fill();x.globalCompositeOperation='source-atop';x.strokeStyle='rgba(0,0,0,.28)';x.lineWidth=2.5;x.strokeRect(s*.27,s*1.12,s*.46,s*.4);x.beginPath();x.moveTo(s*.5,s*1.12);x.lineTo(s*.5,s*1.52);x.stroke();for(let i=0;i<5000;i++){x.fillStyle=`rgba(0,0,0,${rnd(.05)})`;x.fillRect(rnd(s),rnd(s*2),2,1)}
 x.fillStyle='rgba(255,255,255,.95)';x.fillRect(s*.33,s*.52,s*.34,s*.13);x.fillStyle='#333';x.font=`700 21px ${F}`;x.textAlign='center';x.fillText('Volunteer',s*.5,s*.61);const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;m.map=t;return m};
function person(id,{x,z,r=0,apron,h=1,sex='m'}){
 const {root,t:[bc,hc,bn,hn,op]}=AV[id],g=G(room,x,0,z),inner=G(g);inner.scale.setScalar(.01);inner.add(root);g.rotation.y=r;
 const skins=[];root.traverse(o=>{o.frustumCulled=false;if(o.isSkinnedMesh)skins.push(o)});
 for(const o of skins){const n=o.material.name;o.castShadow=o.receiveShadow=true;o.material=/head/.test(n)?new T.MeshPhysicalMaterial({map:hc,normalMap:hn,roughness:.56,sheen:.25,sheenRoughness:.5,sheenColor:new T.Color('#c96a52')}):/opac/.test(n)?M('#fff',{map:op,alphaTest:.35,side:T.DoubleSide,roughness:.6}):M('#fff',{map:bc,normalMap:bn,roughness:.82})}
 const bn2={};root.traverse(o=>{if(o.isBone||/^Bip01/.test(o.name))bn2[o.name]=o});const b=n=>bn2['Bip01'+(n?'_'+n:'')];
 g.updateMatrixWorld(true);const restY=b().position.y;
 // an apron cut from the wearer's own front, so it bends with them
 if(apron){const y0=1.3*h,y1=.62*h,hw=.215*h;for(const o of skins){if(/head/.test(o.material.name))continue;const G0=o.geometry,P=G0.attributes.position,Nn=G0.attributes.normal,n=P.count,wp=[],ok=[],vv=V3(),nn=V3();const inv=g.matrixWorld.clone().invert();
   for(let i=0;i<n;i++){vv.fromBufferAttribute(P,i);o.applyBoneTransform(i,vv);vv.applyMatrix4(o.matrixWorld).applyMatrix4(inv);wp.push(vv.clone())}
   const ix=G0.index.array,tri=[];for(let i=0;i<ix.length;i+=3){const A=wp[ix[i]],Bq=wp[ix[i+1]],Cq=wp[ix[i+2]];nn.crossVectors(_a.subVectors(Bq,A),_b.subVectors(Cq,A)).normalize();const cx=(A.x+Bq.x+Cq.x)/3,cy=(A.y+Bq.y+Cq.y)/3;if(Math.abs(cx)<hw+.05&&cy<y0+.05&&cy>y1-.06&&nn.z>.02)tri.push(ix[i],ix[i+1],ix[i+2])}
   if(tri.length<60)continue;const ng=G0.clone();ng.setIndex(tri);ng.morphAttributes={};const np=new Float32Array(n*3),uv=new Float32Array(n*2),sc=o.geometry.attributes.position.normalized?1:1;const im=mm.copy(o.matrixWorld);const nx=V3();
   for(let i=0;i<n;i++){vv.fromBufferAttribute(P,i);nx.fromBufferAttribute(Nn,i).normalize();const L=1.7;uv[i*2]=wp[i].x/(2*hw)+.5;uv[i*2+1]=1-(y0-wp[i].y)/(y0-y1);np[i*3]=vv.x+nx.x*L*o.userData.unit||vv.x;np[i*3+1]=vv.y;np[i*3+2]=vv.z}
   // offset outward in the mesh's own units
   const s1=V3().fromBufferAttribute(P,0).distanceTo(V3().fromBufferAttribute(P,Math.min(50,n-1)))/Math.max(1e-6,wp[0].distanceTo(wp[Math.min(50,n-1)]));for(let i=0;i<n;i++){vv.fromBufferAttribute(P,i);nx.fromBufferAttribute(Nn,i).normalize();np[i*3]=vv.x+nx.x*.012*s1;np[i*3+1]=vv.y+nx.y*.012*s1;np[i*3+2]=vv.z+nx.z*.012*s1}
   ng.setAttribute('position',new T.BufferAttribute(np,3));ng.setAttribute('uv',new T.BufferAttribute(uv,2));const m=cloth(apron),e=new T.SkinnedMesh(ng,m);e.bind(o.skeleton,o.bindMatrix);e.bindMode=o.bindMode;e.frustumCulled=false;e.castShadow=e.receiveShadow=true;o.parent.add(e);e.position.copy(o.position);e.quaternion.copy(o.quaternion);e.scale.copy(o.scale)}}
 const S=['R','L'],arm=S.map(q=>({c:b(q+'_Clavicle'),u:b(q+'_UpperArm'),l:b(q+'_Forearm'),hn:b(q+'_Hand'),k:b(q+'_Finger2'),f:[1,2,3,4].flatMap(i=>[b(q+'_Finger'+i),b(q+'_Finger'+i+'1'),b(q+'_Finger'+i+'2')]).concat([b(q+'_Finger0'),b(q+'_Finger01')])})),leg=S.map(q=>({u:b(q+'_Thigh'),l:b(q+'_Calf'),f:b(q+'_Foot')}));
 // which way each palm faces, worked out from the thumb
 arm.forEach((A,i)=>{const f=A.k.position.clone().normalize(),t=b(S[i]+'_Finger0').position.clone();t.addScaledVector(f,-t.dot(f)).normalize();const n=V3().crossVectors(f,t).multiplyScalar(i?1:-1);A.inv=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f,t,V3().crossVectors(f,t))).invert();A.pn=n});
 const bones=CL[sex+'_walk_neutral'].names.map(n=>[n,bn2[n]]).filter(e=>e[1]);
 const p={id,g,h,sex,bones,root:b(),restY,sp:[b('Spine'),b('Spine1'),b('Spine2')],neck:b('Neck'),hd:b('Head'),arm,leg,skins:skins.filter(o=>o.morphTargetInfluences&&o.morphTargetInfluences.length),mode:'idle',lay:{},wph:Math.abs(x*.37+z*.21)%1,
  cur:null,s:0,v:0,r,yv:0,md:[0,1],tw:0,sph:0,lean:0,cr:0,look:null,ly:0,lp:0,talk:0,nod:0,blink:1+rnd(3),jaw:0,seed:rnd(20),H:[0,1].map(()=>({on:0,w:0,v:V3(),loc:false,a:V3(),g:0})),held:[]};
 ppl.push(p);return p}
const you=person('you',{x:-1.6,z:1.9,r:.6,apron:'#35506f'});
const priya=person('priya',{x:-5.2,z:-2.45,apron:'#9c2f24',sex:'f',h:.97});
const sam=person('sam',{x:3.1,z:4.3,r:3,apron:'#35506f',h:.99});
const dad=person('dad',{x:13,z:.8,r:-1.5});
const kid1=person('kid1',{x:13.6,z:.1,r:-1.5,h:.8});
const kid2=person('kid2',{x:13.4,z:1.6,r:-1.5,h:.79});
const prop=f=>{const g=G(room);f(g);g.visible=false;return g};
const juice=prop(g=>{const m=paint(128,200,(x,w,h)=>{x.fillStyle='#e8862a';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font=`700 34px ${F}`;x.textAlign='center';x.fillText('Orange',w/2,70);x.beginPath();x.fillStyle='#f7b84a';x.arc(w/2,130,34,0,7);x.fill()},{roughness:.4});add(g,B(.055,.1,.04),m,0,.02,0);add(g,C(.003,.07,8),'#fff',.012,.1,0)});
const clip=prop(g=>{const c=part('clipboard');const i=G(g);for(const [a,m] of c)add(i,a,m);add(i,B(.2,.003,.26),'#f6f4ee',0,c.size.y*.55,.02,false);i.rotation.x=-.85;i.position.set(-.09,.03,.1)});
const giftG=prop(g=>{for(const [a,m] of part('garden_gloves_01',null,.9))add(g,a,m,0,-.03,.04)});
const bits={rice:prop(g=>{for(const [a,m] of riceP)add(g,a,m,0,-.12,0)}),pasta:prop(g=>{for(const [a,m] of pastaP)add(g,a,m,0,-.1,0)}),flag:prop(g=>flagG(g))};
const tag=(p,t,c)=>{const e=document.createElement('div');e.className='tag '+c;e.textContent=t;stage.append(e);return {p,e}};
const tags=[tag(you,'You','you'),tag(priya,'Priya',''),tag(sam,'Sam','')];
/* finding a way round the furniture */
const RC=[[-7.1,-2.1,-4.1,-1.1],[-8.7,-5.1,-4.1,-4.15],[-2.2,-3.85,3.2,-.95],[5.17,-1.05,6.03,2.45],[-5,-6.4,6.8,-5.4],[9,-6.5,9.2,-.45],[9,1.75,9.2,6.5]];
const hit=(a,b,[x0,z0,x1,z1],m)=>{let t0=0,t1=1;for(const [p,d,l,h] of [[a[0],b[0]-a[0],x0-m,x1+m],[a[1],b[1]-a[1],z0-m,z1+m]]){if(Math.abs(d)<1e-6){if(p<=l||p>=h)return false}else{let u=(l-p)/d,w=(h-p)/d;if(u>w)[u,w]=[w,u];t0=Math.max(t0,u);t1=Math.min(t1,w);if(t0>=t1)return false}}return true};
const free=(a,b)=>!RC.some(q=>hit(a,b,q,.2));
const nodes=[[8.5,.65],[9.8,.65],...RC.slice(0,4).flatMap(([a,b,c,d])=>[[a-.42,b-.36],[c+.42,b-.36],[a-.42,d+.42],[c+.42,d+.42]])].filter(([x,z])=>x>-8.7&&z>-5.35);
function route(a,b){if(free(a,b))return [a,b];const n=[a,b,...nodes],D=n.map(()=>1e9),pr=[],done=[];D[0]=0;for(;;){let i=-1;D.forEach((d,k)=>{if(!done[k]&&d<1e9&&(i<0||d<D[i]))i=k});if(i<0)return [a,b];if(i===1)break;done[i]=1;n.forEach((q,k)=>{if(done[k])return;const d=D[i]+Math.hypot(q[0]-n[i][0],q[1]-n[i][1]);if(d<D[k]&&free(n[i],q)){D[k]=d;pr[k]=i}})}const o=[];for(let i=1;i!=null;i=pr[i])o.unshift(n[i]);return o}
function curve(pts){const c=new T.CurvePath(),P=pts.map(q=>V3(q[0],0,q[1]));let a=P[0];for(let i=1;i<P.length;i++){if(i===P.length-1){c.add(new T.LineCurve3(a,P[i]));break}const q=P[i],r=Math.min(.55,q.distanceTo(P[i-1])*.45,q.distanceTo(P[i+1])*.45),u=q.clone().lerp(P[i-1],r/q.distanceTo(P[i-1])),w=q.clone().lerp(P[i+1],r/q.distanceTo(P[i+1]));c.add(new T.LineCurve3(a,u));c.add(new T.QuadraticBezierCurve3(u,q,w));a=w}return c}

/* actions, written as scripts that run frame by frame */
const wrap=a=>{a%=P2;return a>Math.PI?a-P2:a<-Math.PI?a+P2:a};
function* wait(s){for(let t=0;t<s;t+=DT)yield}
function* par(...g){g=[...g];while(g.length){g=g.filter(x=>!x.next().done);if(g.length)yield}}
function* turn(p,r){p.r=r;while(Math.abs(wrap(p.g.rotation.y-r))>.12)yield}
const toward=(p,x,z)=>Math.atan2(x-p.g.position.x,z-p.g.position.z);
function* go(p,x,z,face,side,pace=1){const a=[p.g.position.x,p.g.position.z],d=Math.hypot(a[0]-x,a[1]-z);if(d>.06){const c=curve(side?[a,[x,z]]:route(a,[x,z]));p.cur=c;p.len=c.getLength();p.s=0;p.max=cl(p.len/3,1.15,2.5)*pace;p.side=side?face:null;while(p.cur)yield}if(face!=null)yield* turn(p,face)}
const handW=(p,h,o=V3())=>{p.arm[h].hn.getWorldPosition(o);return o.lerp(p.arm[h].k.getWorldPosition(_v),.8)};
function* reach(p,h,to,dur=.5,lift=.06,loc=false){const H=p.H[h],f=handW(p,h);if(loc)p.g.worldToLocal(f);H.loc=loc;H.on=H.w=1;H.v.copy(f);for(let t=0;t<dur;){t+=DT;const u=cl(t/dur),k=ease(u);H.v.lerpVectors(f,to,k);H.v.y+=Math.sin(Math.PI*k)*lift;yield}H.v.copy(to)}
const letgo=(p,...hs)=>{for(const h of hs.length?hs:[0,1])p.H[h].on=0};
const posOf=(p,h,o=V3())=>h===2?handW(p,0,o).add(handW(p,1)).multiplyScalar(.5):handW(p,h,o);
function grab(p,h,m,off){const o=m.o||m;o.visible=true;if(m.o)m.held=true;const k={h,m,o,off:V3(),r:o.rotation.y-p.g.rotation.y};if(off){k.off.copy(off);k.r=0}else o.getWorldPosition(k.off).sub(posOf(p,h)).applyAxisAngle(up,-p.g.rotation.y);p.held.push(k);return k}
function drop(p,m,x,y,z){const i=p.held.findIndex(k=>k.m===m);if(i<0)return;const [k]=p.held.splice(i,1);if(m.o){if(x!=null){m.p.copy(m.o.parent.worldToLocal(V3(x,y,z)))}else m.p.copy(m.o.position);m.r=m.o.rotation.y;m.held=false}else k.o.visible=false}
const W3=m=>m.o.getWorldPosition(V3());
function* take(p,h,m,dy=.13,dur=.5){const w=W3(m);w.y+=dy*.62;w.add(V3(h?.05:-.05,0,-.01).applyAxisAngle(up,p.g.rotation.y));p.look=()=>W3(m);yield* reach(p,h,w,dur);yield* wait(.08);grab(p,h,m).tgt=V3(h?-.052:.052,-dy*.62,m===mStand?.2:.02)}
function* put(p,h,m,x,y,z,dur=.6,lift=.14){const k=p.held.find(q=>q.m===m);const w=V3(x,y,z).sub(k.off.clone().applyAxisAngle(up,p.g.rotation.y));p.look=()=>V3(x,y,z);yield* reach(p,h,w,dur,lift);drop(p,m,x,y,z);yield* wait(.06)}
function* both(p,m,wd,dy,dur=.65){const c=W3(m),r=p.g.rotation.y,a=V3(-wd,0,-.02).applyAxisAngle(up,r).add(c),b=V3(wd,0,-.02).applyAxisAngle(up,r).add(c);a.y=b.y=c.y+dy;p.look=()=>W3(m);yield* par(reach(p,0,a,dur,.03),reach(p,1,b,dur,.03));yield* wait(.12);grab(p,2,m).tgt=V3(0,-dy,.03)}
function* hug(p,wd,y=1.02,dur=.6){p.look=null;yield* par(reach(p,0,V3(-wd,y,.36),dur,0,true),reach(p,1,V3(wd,y,.36),dur,0,true))}
function* putBoth(p,m,x,y,z,wd,dur=.75){const k=p.held.find(q=>q.m===m),c=V3(x,y,z).sub(k.off.clone().applyAxisAngle(up,p.g.rotation.y)),r=p.g.rotation.y,a=V3(-wd,0,0).applyAxisAngle(up,r).add(c),b=V3(wd,0,0).applyAxisAngle(up,r).add(c);p.look=()=>V3(x,y,z);yield* par(reach(p,0,a,dur,.08),reach(p,1,b,dur,.08));drop(p,m,x,y,z);yield* wait(.12);letgo(p)}
function* read(p,h,t=1.3){yield* reach(p,h,V3(h?.05:-.05,1.32,.36),.6,.02,true);p.look=()=>handW(p,h);yield* wait(t)}
function* nod(p,n=2){for(let t=0;t<n*.42;t+=DT){p.nod=Math.sin(t/.42*P2)*.16;yield}p.nod=0}
function* say(p,q,t=1.8){p.look=()=>headW(q);p.talk=1;yield* wait(t+.5);p.talk=0}
function* wave(p,q,t=2.4){p.look=()=>headW(q);p.mode='wave';p.wt=0;yield* wait(Math.max(t,2.5));p.mode='idle'}
function* write(p){p.mode='note';grab(p,1,clip,V3(-.03,.02,.05));for(;;){p.look=null;yield* wait(5);p.look=()=>headW(you);yield* wait(1.4)}}
const headW=q=>q.hd.getWorldPosition(V3()).add(V3(0,.09*q.h,0));

const rGot=new Uint8Array(8),pGot=new Uint8Array(8);
// walk behind the table and put one thing in each hamper of the short row
function* row(p,kind,list,got,tm){const it=bits[kind];
 if(tm)yield* reach(p,1,V3(.2,1.0,.24),.4,0,true);
 for(const j of list){const [x,y,z]=pos(32+j);yield* go(p,x+.05,-4.22,0,true,.9);const src=V3(tm?.14:.12,tm?1.22:1.08,tm?.27:.2);yield* reach(p,0,src,.28,.03,true);grab(p,0,it,V3(.05,kind==='flag'?-.25:.0,.02));p.look=()=>V3(x,y,z);yield* reach(p,0,V3(x+.08,y+(kind==='flag'?.34:.3),z+(kind==='flag'?.06:-.02)),.36,.07);drop(p,it);got[j]=1;yield* wait(.05)}letgo(p,0);p.look=()=>V3(.5,.9,-2)}
function* check(p,o){yield* go(p,4.72,.15,1.57);yield* turn(p,1.45);for(const m of [items[1],items[2]]){yield* take(p,0,m,m===items[1]?.13:.12);yield* read(p,0,1.2);yield* put(p,0,m,m.x,m.y,m.z)}letgo(p);yield* say(p,o,1.8,1);yield* nod(p)}

function story(s,[a,b,c,d]){
 const Q=[];const on=(...g)=>Q.push(...g);
 const seq=function*(...f){for(const x of f)yield* x()};
 if(s===0){
  on(function*(){yield* go(you,-1.6,1.9,.6);for(;;){yield* wait(1.2);you.look=()=>headW(sam);yield* wait(2);yield* wave(you,sam,1.6);you.look=()=>V3(-6,1.4,-4.6);yield* wait(3);you.look=null}}(),
  function*(){yield* go(priya,-5.35,-2.45,0);for(;;){for(const m of [loose[2],pasta[0]]){yield* take(priya,1,m,m.h);yield* read(priya,1,1);yield* put(priya,1,m,-5.6+m.x,.945,-1.6+m.z);letgo(priya);yield* wait(.8)}}}(),
  function*(){for(let i=0;;i++){const w=W3(spare),X=i%2?3.1:.2;yield* go(sam,w.x,w.z+.6,Math.PI);yield* both(sam,spare,.25,.2);yield* hug(sam,.27);yield* go(sam,X,4.3,Math.PI);yield* putBoth(sam,spare,X,0,3.7,.27);sam.look=null;yield* wait(1.4)}}())}
 if(s===1)on(function*(){yield* go(you,-2.85,.75);yield* turn(you,toward(you,-3.95,.3));you.look=()=>headW(priya)}(),
  function*(){yield* go(priya,-3.95,.3);yield* turn(priya,toward(priya,-2.85,.75));priya.look=()=>headW(you);yield* wait(1);yield* say(priya,you,1,1);
   grab(priya,0,giftG,V3(0,-.03,.03));const m=V3(-3.4,1.05,.55);yield* reach(priya,0,m,.7);you.look=()=>m;yield* reach(you,0,m.clone().add(V3(.06,.02,-.05)),.7);drop(priya,giftG);grab(you,0,giftG,V3(0,-.03,.03));letgo(priya,0);yield* reach(you,0,V3(-.1,1.08,.3),.6,0,true);yield* par(nod(you),wait(.6));
   yield* turn(priya,-2.2);priya.look=()=>V3(-6.6,1.2,-4.6);you.look=()=>V3(-6.6,1.2,-4.6);for(;;){priya.talk=1;yield* reach(priya,0,V3(-4.45,1.5,.0),.6);yield* wait(2.2);priya.talk=0;letgo(priya,0);priya.look=()=>headW(you);yield* wait(1.6);priya.look=()=>V3(-6.6,1.2,-4.6)}}());
 if(s===2){const A=()=>[-5.7,.945,-1.66],Bp=()=>[-5.36,.945,-1.66];
  if(a==null)on(function*(){yield* go(you,-5.3,-2.45,0);for(;;){yield* take(you,0,odd[0],.15);yield* read(you,0,1.5);yield* put(you,0,odd[0],...A());letgo(you,0);yield* take(you,1,odd[1],.15);yield* read(you,1,1.5);yield* put(you,1,odd[1],...Bp());letgo(you);you.look=()=>headW(priya);yield* wait(1.6)}}());
  if(a!==0)on(function*(){yield* go(priya,-7.6,-.95,1.1);yield* write(priya)}());
  if(a===0)on(function*(){yield* go(you,-4.95,-2.45,0);yield* turn(you,-.7);yield* say(you,priya,1.4);you.look=()=>headW(priya);yield* wait(1.4);you.look=()=>W3(odd[1]);}(),
   function*(){priya.look=()=>headW(you);yield* wait(.6);yield* go(priya,-6.0,-2.45,.25);const X=[-6.02,-5.72];for(const i of [1,0]){yield* take(priya,1,odd[i],.15);yield* read(priya,1,1.4);yield* put(priya,1,odd[i],X[i],.945,-1.36);}letgo(priya);yield* say(priya,you,1.4);yield* par(nod(priya),nod(you))}());
  if(a===1)on(function*(){for(const m of [loose[1],pasta[1],loose[0],loose[2],pasta[0],loose[3],loose[4],loose[5]]){const i=[...loose,...pasta].indexOf(m),x=-5.6+m.x;yield* go(you,cl(x+.08,-6,-4.5),-2.45,0,true,1.5);yield* take(you,0,m,m.h,.3);yield* reach(you,0,V3(-.15,1.25,.35),.22,0,true);yield* go(you,-5.95,-2.45,0,true,1.5);yield* put(you,0,m,-6.8+(i%4)*.13,1.0+(i>3?.08:0),-1.72+(i%2)*.2,.32,.1)}letgo(you);you.look=()=>W3(odd[0]);yield* wait(.8);you.look=()=>headW(priya)}());
  if(a===2)on(function*(){yield* go(you,-4.75,-2.6);yield* turn(you,2.95);yield* both(you,mLater,.38,.2,.8);yield* hug(you,.38,1.0,.7);yield* go(you,-5.45,-2.45,0);yield* putBoth(you,mLater,-5.5,.945,-1.4,.38);yield* take(you,0,odd[0],.15);yield* put(you,0,odd[0],-5.63,.96,-1.4,.6,.3);yield* take(you,1,odd[1],.15);yield* put(you,1,odd[1],-5.36,.96,-1.4,.6,.3);letgo(you);you.look=()=>headW(priya);yield* nod(you)}())}
 if(s===3){
  if(b==null)on(function*(){yield* go(you,-1.2,-4.22,0);for(;;)for(const j of [1,0,2]){const [x,y,z]=pos(32+j);yield* go(you,x+.05,-4.22,0,true);you.look=()=>V3(x,y,z);yield* par(reach(you,0,V3(x-.12,y+.42,z+.02),.5),reach(you,1,V3(x+.14,y+.38,z+.02),.55));yield* wait(.5);letgo(you);if(j===0){you.look=()=>headW(priya);yield* wait(1.3)}}}());
  if(b==null||b===2)on(function*(){yield* go(priya,3.85,-2.2,-1.6);yield* write(priya)}());
  if(b===0)on(function*(){yield* turn(you,1.0);yield* say(you,priya,1.6,1);yield* go(you,-1.3,-4.22,0,true);yield* wait(2.4);you.look=()=>headW(priya)}(),
   function*(){priya.look=()=>headW(you);yield* wait(1.1);yield* nod(priya);yield* go(priya,3.55,-4.22,0);yield* both(priya,mToteP,.24,.16);yield* hug(priya,.24,1.0,.5);const k=priya.held.find(q=>q.m===mToteP);k.h=1;k.tgt=null;k.off.set(-.14,-.1,.08);yield* row(priya,'pasta',[7,6,5,4,3,2,1,0].filter(j=>j>1),pGot,1);you.look=null;yield* row(priya,'pasta',[1],pGot,1);yield* row(priya,'pasta',[0],pGot,1);yield* nod(priya)}(),
   function*(){yield* wait(7);yield* go(you,-2.75,-4.3,.6)}());
  if(b===1)on(function*(){yield* go(you,-.6,-4.86,Math.PI);yield* both(you,mTote,.26,.13);yield* hug(you,.25,1.05,.6);yield* go(you,-.6,-4.3,.8);you.look=()=>headW(priya);yield* wait(.9);const k=you.held.find(q=>q.m===mTote);k.h=1;k.tgt=null;k.off.set(-.14,-.1,.08);k.r=0;yield* row(you,'rice',[0,1,2,3,4,5,6,7],rGot,1);yield* nod(you)}(),
   function*(){yield* go(priya,3.85,-2.7,-2.3);priya.look=()=>headW(you);yield* wait(1.6);yield* nod(priya,3);yield* wait(2);yield* turn(priya,-1.6)}());
  if(b===2)on(function*(){yield* row(you,'flag',[0,1,2,3,4,5,6,7],flagOn);you.look=()=>headW(priya)}())}
 if(s===4){
  on(function*(){yield* go(dad,6.72,.95,-1.6);dad.look=()=>headW(you);if(c==null)for(;;){yield* say(dad,you,2,1);yield* wait(.5);dad.look=()=>headW(kid1);yield* wait(1.2);dad.look=()=>headW(you);yield* wait(1.4)}else{yield* wait(3);dad.look=()=>headW(c===1?you:priya);for(;;){yield* wait(2.6);yield* nod(dad)}}}(),
   function*(){yield* wait(.4);yield* go(kid1,6.95,.05,-1.4);for(;;){kid1.look=()=>V3(5.6,1,.6);yield* wait(2.4);kid1.look=()=>headW(dad);yield* wait(1.6)}}(),
   function*(){yield* wait(.7);yield* go(kid2,7.05,1.75,-1.9);for(;;){kid2.look=()=>V3(5.6,1,2);yield* wait(3);kid2.look=()=>headW(you);yield* wait(1.7)}}());
  if(c==null)on(function*(){yield* go(you,4.72,1.2,1.7);for(;;){you.look=()=>headW(dad);yield* wait(2.6);yield* nod(you);you.look=()=>V3(5.6,1,.6);yield* wait(1.2)}}(),function*(){yield* go(priya,3.5,-1.1,.9);yield* write(priya)}());
  if(c===0)on(function*(){yield* turn(you,2.6);yield* say(you,priya,1.3,1);yield* turn(you,1.57);you.look=()=>headW(priya)}(),function*(){priya.look=()=>headW(you);yield* wait(1);yield* check(priya,dad)}());
  if(c===1)on(function*(){for(const m of items.slice(0,2)){yield* take(you,0,m,m===items[1]?.13:.2);yield* read(you,0,1);dad.look=()=>handW(you,0);yield* reach(you,0,V3(5.5,1.4,.95),.5);yield* wait(1);yield* put(you,0,m,m.x,m.y,m.z)}letgo(you);yield* turn(you,2.6);yield* say(you,priya,1,1);yield* turn(you,1.57);you.look=()=>headW(priya)}(),function*(){yield* wait(7.6);yield* check(priya,dad)}());
  if(c===2)on(function*(){yield* go(you,4.62,1.72,2.4);yield* take(you,1,mStand,.6,.6);yield* reach(you,1,V3(.2,1.35,.36),.5,0,true);yield* turn(you,1.57);yield* put(you,1,mStand,5.4,.945,1.68,.8,.1);mStand.r=.35;letgo(you);yield* say(you,priya,1)}(),function*(){yield* wait(2.4);priya.look=()=>headW(you);yield* wait(1);yield* check(priya,dad)}())}
 if(s===5){
  on(function*(){yield* go(dad,12.4,.8,1.2)}(),function*(){yield* go(kid1,12.9,.2,1)}(),function*(){yield* go(kid2,12.2,1.6,1.4)}());
  if(d!==2)on(function*(){yield* go(priya,-6.2,.1,.9);yield* write(priya)}());
  const flat=(p,list,X,Z,face)=>function*(){for(const [n,i] of list.entries()){const m=litter[i],r=toward(p,m.x,m.z),x=m.x-Math.sin(r)*.55,z=m.z-Math.cos(r)*.55;yield* go(p,x,z,r);yield* par(reach(p,0,V3(-.12,.5,.5),.35,0,true),reach(p,1,V3(.12,.5,.5),.35,0,true));m.flat=1;p.look=()=>W3(m);yield* par(reach(p,0,V3(-.12,.12,.52),.4,0,true),reach(p,1,V3(.12,.12,.52),.4,0,true));m.held=false;yield* both(p,m,.26,.05,.3);yield* hug(p,.26,.92,.5);yield* go(p,X-Math.sin(face)*.55,Z-Math.cos(face)*.55,face);const y=pile.n++*.055;yield* putBoth(p,m,X,y,Z,.26,.55);m.r=face;p.look=null}yield* turn(p,.6)};
  if(d==null)on(function*(){yield* go(you,-1.25,3.6,.5);for(;;){you.look=()=>W3(litter[4]);yield* wait(1.4);you.look=()=>W3(litter[6]);yield* wait(1.4);you.look=()=>headW(sam);yield* wait(1.6)}}(),function*(){yield* go(sam,3.0,3.0,-.8);for(;;){sam.look=()=>W3(litter[5]);yield* wait(2);sam.look=()=>headW(you);yield* wait(1.6)}}());
  const pile={n:0};
  if(d===1)on(flat(you,[1,0,2,4,3],-1.1,3.6,1.57)(),flat(sam,[5,6,7,8,9],-1.1,3.6,-1.57)());
  if(d===0){const mv1=(p,i,X,y,Z,f)=>function*(){const m=litter[i],r=toward(p,m.x,m.z);yield* go(p,m.x-Math.sin(r)*.58,m.z-Math.cos(r)*.58,r);yield* both(p,m,.33,.22);yield* hug(p,.33,1,.55);yield* go(p,X-Math.sin(f)*.6,Z-Math.cos(f)*.6,f);yield* putBoth(p,m,X,y,Z,.33)};
   on(function*(){yield* mv1(you,1,-.6,0,4.0,2.4)();yield* go(you,-.75,3.0);yield* turn(you,toward(you,.55,3.0));for(;;){you.look=()=>headW(sam);yield* wait(2.6);yield* nod(you);yield* say(you,sam,1.4)}}(),
    function*(){yield* mv1(sam,5,.3,0,4.0,-2.6)();yield* go(sam,.55,3.0);yield* turn(sam,toward(sam,-.75,3.0));for(;;){yield* say(sam,you,2.2);yield* wait(.4);yield* say(sam,you,1.4,1);yield* nod(sam);yield* wait(1.4)}}())}
  if(d===2)on(function*(){for(const i of [2,1,0]){const m=mFresh[i],x=-6.5+i*.9;yield* go(you,x,-.32);yield* turn(you,0);yield* both(you,m,.3,.2);yield* hug(you,.3,1,.6);yield* go(you,x,-.62,Math.PI);yield* putBoth(you,m,x,.945,-1.5,.3)}you.look=()=>headW(priya);yield* turn(you,-.4)}(),function*(){yield* go(priya,-7.7,.3,1.2);priya.look=()=>headW(you);yield* wait(6);yield* nod(priya,3)}(),function*(){yield* go(sam,3,3,-.9);sam.look=()=>headW(you)}())}
 if(s===6){on(function*(){yield* go(you,8.35,.65,1.57);yield* wait(.4);for(;;){yield* wave(you,dad,2.2);yield* wait(1.4)}}(),function*(){yield* go(priya,7.0,2.9,1.9);yield* write(priya)}(),
   function*(){yield* go(dad,11.3,.95,-1.6);for(;;){yield* wave(dad,you,2.6);yield* wait(1)}}(),
   function*(){yield* go(kid1,10.9,.1,-1.5);grab(kid1,0,juice,V3(.04,-.01,.02));kid1.look=()=>headW(you);for(;;){yield* reach(kid1,0,V3(-.28,1.75,.2),.6,0,true);yield* wait(2.2);yield* reach(kid1,0,V3(-.1,1.25,.32),.6,0,true);yield* wait(1)}}(),
   function*(){yield* go(kid2,11.0,1.75,-1.75);for(;;){yield* wave(kid2,you,2);yield* wait(1.8)}}(),function*(){yield* go(sam,1.5,1.5,1)}())}
 if(s===7){on(function*(){yield* go(you,7.4,2.9,1.2);you.look=()=>headW(dad)}(),function*(){yield* go(priya,1.6,1.6);yield* turn(priya,toward(priya,2.7,1.9));for(;;){yield* say(priya,sam,2);yield* wait(2.4)}}(),function*(){yield* go(sam,2.7,1.9);yield* turn(sam,toward(sam,1.6,1.6));for(;;){sam.look=()=>headW(priya);yield* wait(2.2);yield* nod(sam);yield* say(sam,priya,1.4)}}(),
   function*(){yield* go(dad,13.2,-1.3,3)}(),function*(){yield* wait(.4);yield* go(kid1,12.2,-1.35,2.6)}(),function*(){yield* wait(.3);yield* go(kid2,14.1,-1.3,-2.8)}())}
 return Q}

/* cameras: target, azimuth, elevation, half-width and half-height that must fit */
const V={wide:[3.1,.6,0,36,30,12.6,6.4],arrive:[-4.0,1.1,-.5,20,13,2.9,1.8],sorting:[-5.75,1.12,-1.9,8,17,2.45,1.25],packing:[.7,1.05,-2.9,8,27,3.5,1.8],front_table:[5.8,1.08,.6,27,15,2.3,1.35],tidy:[-.6,.75,2.7,20,23,4.0,2.2],restock:[-5.4,.95,-.5,24,24,3.3,2],lot:[9.8,1.05,.9,-8,17,3.3,2.0]};
const cam7=[1.6,.9,0,74,46,19,10],cv7=[0,0,0,0,0,0,0];let goal=V.wide,yaw=0,pit=0,clk=9,clkT=9,open=0,openT=0,warm=0,warmT=0,run=[],stamp=0;
function apply(fresh){
 const s=S.step,[a,b,c,d]=S.picks;
 goal=V[['wide','arrive','sorting','packing','front_table','tidy','lot','wide'][s]]||V.wide;if(s===5&&d===2)goal=V.restock;yaw=pit=0;
 clkT=[9,9,9.17,10.33,11,11.5,12,12][s];openT=s>=4?1:0;warmT=s>=6?1:0;
 for(const p of ppl){for(const k of p.held)if(!k.m.o)k.o.visible=false;p.held=[];p.H.forEach(H=>H.on=0);p.look=null;p.talk=p.nod=0;p.cur=null;p.side=null;p.mode='idle'}
 mv.forEach(m=>m.held=false);
 // where things rest at the start of each moment
 const done=s>2;[...loose,...pasta].forEach(m=>m.to(m.x,TT,m.z,done?.001:1));odd[0].to(-.1,TT,-.06,done?.001:1.15,0);odd[1].to(.24,TT,-.06,done?.001:1.15,0);
 mLater.to(1,0,-1.55,s===2?1:.001,0);bin.visible=s<5;gloves.visible=s<5;
 mFresh.forEach((m,i)=>s>5?m.to(-.9+i*.9,TT,.1,1,0):m.to(-.9+i*.9,0,1.9,s===5?1:.001,0));
 mTote.to(-.6,.92,-5.78,.9,0);mToteP.to(3.55,0,-3.62,.9,0);
 if(s<3||(s===3&&b==null)||fresh){rGot.fill(0);pGot.fill(0);flagOn.fill(0)}
 if(s===3){if(b!==1)rGot.fill(0);if(b!==0)pGot.fill(0);if(b!==2)flagOn.fill(0)}
 if(s>3){flagOn.fill(0);if(b===1)rGot.fill(1);else pGot.fill(1)}
 items.forEach(m=>m.to(m.x,m.y,m.z,1,1.4));s===4||s===5?mStand.to(4.35,0,2.15,1,0):mStand.to(4.35,0,2.15,1,0);if(s>4&&c===2)mStand.to(5.4,.945,1.68,1,.35);
 litter.forEach((m,i)=>{m.flat=0;if(s<5)m.to(m.x,0,m.z,.001,i*1.3);else if(s===5)m.to(m.x,0,m.z,1,i*1.3);else{m.flat=1;m.to(-1.1,i*.055,3.6,1,1.57)}});
 spare.to(...(s===0?[3.1,0,3.7]:[8.2,0,-5.6]),1,0);
 run=story(s,S.picks);
 tags[1].on=s>=1;tags[2].on=s===5;tags[0].on=s<7;
}
const qI=new T.Quaternion(),e3=V3(),s3=V3();
const put4=(m,i,x,y,z,s)=>{e3.set(x,y,z);s3.set(s,s,s);mm.compose(e3,qI,s3);for(const o of m)o.setMatrixAt(i,mm)};
function hampers(k){
 const s=S.step;hOn+=((s>=5?0:1)-hOn)*k;
 for(let i=0;i<N;i++){const lim=s<3?0:1,st=(NOW-stamp)*26>i||s>3?1:0;fill[i]+=((lim*st)-fill[i])*k;const j=i-32;
  rice[i]=i<32?rice[i]+(lim*st-rice[i])*k:rGot[j];
  const [x,y,z]=pos(i),h=Math.max(hOn,.001),f=Math.max(fill[i]*h,.001);
put4(iBox,i,x,y,z,h);put4(iCer,i,x-.13,y+.055*f,z-.05,f);put4(iCan,i,x+.02,y+.1*f,z+.08,f);const r=Math.max(rice[i]*h,.001);put4(iRice,i,x+.13,y+.05,z-.05,r);
  if(j>=0){const p=Math.max(pGot[j]*h,.001);put4(iPas,j,x+.13,y+.05,z-.05,p);flags[j].visible=flagOn[j]>0}}
 for(const m of [iBox,iCer,iCan,iRice,iPas].flat())m.instanceMatrix.needsUpdate=true;
 const any=(l,a)=>l.forEach(m=>m.visible=hOn>.004&&(!a||a.some(x=>x>.004)));any(iBox);any(iCer,fill);any(iCan,fill);any(iRice,rice);any(iPas,pGot)}

/* one frame of a person: recorded motion first, then corrections */
const wpos=(o,v)=>v.setFromMatrixPosition(o.matrixWorld),wquat=(o,q)=>q.setFromRotationMatrix(o.matrixWorld);
const turnW=(o,dq)=>{o.parent.getWorldQuaternion(_q3);o.quaternion.premultiply(_q3).premultiply(dq).premultiply(_q3.invert());o.updateWorldMatrix(false,true)};
const cosA=(a,b,c)=>Math.acos(cl((a*a+b*b-c*c)/(2*a*b||1),-1,1)),fromTo=(a,b)=>_q.setFromUnitVectors(a.normalize(),b.normalize());
function ik(A,Bn,Cn,to,pole){
 wpos(A,_a);wpos(Bn,_b);wpos(Cn,_c);const l1=_a.distanceTo(_b),l2=_b.distanceTo(_c),L=cl(_a.distanceTo(to),Math.abs(l1-l2)+.02,(l1+l2)*.998);
 const now=cosA(l1,l2,_a.distanceTo(_c)),want=cosA(l1,l2,L);_u.subVectors(_a,_b);_v.subVectors(_c,_b);_ax.crossVectors(_u,_v);if(_ax.lengthSq()<1e-7){_u.subVectors(_c,_a);_ax.crossVectors(pole,_u)}_ax.normalize();
 turnW(Bn,_q.setFromAxisAngle(_ax,want-now));wpos(Cn,_c);turnW(A,fromTo(_u.subVectors(_c,_a),_v.subVectors(to,_a)));
 // swing the elbow or knee toward its natural side
 wpos(Bn,_b);_ax.subVectors(to,_a).normalize();_u.subVectors(_b,_a);_u.addScaledVector(_ax,-_u.dot(_ax));_v.copy(pole).addScaledVector(_ax,-pole.dot(_ax));if(_u.lengthSq()>1e-6&&_v.lengthSq()>1e-6)turnW(A,fromTo(_u,_v))}
const LAY={idle:'idle_neutral_01',talk:'gestic_talk_neutral_01',note:'documents_note',wave:'wave_01'};
function play(p,dt,w){
 const mode=p.talk&&p.mode==='idle'?'talk':p.mode,k=1-Math.exp(-dt*(mode==='wave'?7:4.5));let sum=0;for(const m in LAY){const l=p.lay[m]??={w:m==='idle'?1:0,t:p.seed%5};l.w+=((m===mode?1:0)-l.w)*k;l.t+=dt;if(m==='wave'){if(m!==mode&&l.w<.05)l.t=0;if(l.w<.03&&m===mode)l.t=.1}sum+=l.w}
 const use=[];for(const m in LAY){const l=p.lay[m];if(l.w>.01&&w<.995)use.push([CL[(m==='wave'?'m_':p.sex+'_')+LAY[m]],l.t,l.w/sum*(1-w)])}
 if(w>.005){const c=CL[p.sex+'_walk_neutral'];use.push([c,p.wph*c.len,w])}
 let py=0,px=0,pz=0;for(const u of use){const c=u[0],f=(u[1]/c.len%1)*(c.n-1),i=Math.min(f|0,c.n-2);u.i=i;u.f=f-i;u.k=c.restY??=c.pos[1];const P=j=>c.pos[i*3+j]*(1-u.f)+c.pos[i*3+3+j]*u.f,s=p.restY/u.k;px+=P(0)*s*u[2];py+=P(1)*s*u[2];pz+=P(2)*s*u[2]}
 p.root.position.set(px,py,pz);
 for(const [n,bone] of p.bones){let x=0,y=0,z=0,q4=0;for(const u of use){const c=u[0],o=c.ix[n];if(o==null)continue;const a=(o*c.n+u.i)*4,d=c.q;let s=u[2]/32767,f=u.f,qx=d[a]*(1-f),qy=d[a+1]*(1-f),qz=d[a+2]*(1-f),qw=d[a+3]*(1-f);const sg=d[a]*d[a+4]+d[a+1]*d[a+5]+d[a+2]*d[a+6]+d[a+3]*d[a+7]<0?-f:f;qx+=d[a+4]*sg;qy+=d[a+5]*sg;qz+=d[a+6]*sg;qw+=d[a+7]*sg;if(x*qx+y*qy+z*qz+q4*qw<0)s=-s;x+=qx*s;y+=qy*s;z+=qz*s;q4+=qw*s}
  bone.quaternion.set(x,y,z,q4).normalize()}
}
let GR=-.42;const POLE=[V3(-.55,-.55,-.7),V3(.55,-.55,-.7)],feet=[V3(),V3()],fq=[new T.Quaternion(),new T.Quaternion()];
function pose(p,dt){
 const g=p.g,k=r=>1-Math.exp(-dt*r);let want=p.r,v0=p.v;
 if(p.cur){const left=p.len-p.s,u=cl((p.s+.12)/p.len),tn=p.cur.getTangentAt(cl(u,.001,.999)),dir=Math.atan2(tn.x,tn.z);want=p.side!=null?p.side:dir;const off=Math.abs(wrap(want-g.rotation.y)),vt=Math.min(p.max,Math.sqrt(2*2.4*left)+.04)*(p.side!=null?1:cl(1.25-off*.9,0,1));p.v+=cl(vt-p.v,-7*dt,3*dt);p.s+=p.v*dt;
  if(p.s>=p.len-.012){p.s=p.len;p.r=p.side!=null?p.side:dir;p.cur.getPointAt(1,_w);p.cur=null;p.sideW=p.side!=null;p.side=null}else p.cur.getPointAt(p.s/p.len,_w);
  const mx=_w.x-g.position.x,mz=_w.z-g.position.z,L=Math.hypot(mx,mz);if(L>1e-5){const r=-g.rotation.y;p.md[0]+=((mx*Math.cos(r)+mz*Math.sin(r))/L-p.md[0])*k(14);p.md[1]+=((-mx*Math.sin(r)+mz*Math.cos(r))/L-p.md[1])*k(14)}g.position.x=_w.x;g.position.z=_w.z}else p.v+=-p.v*k(11);
 const dr=wrap(want-g.rotation.y),yv=cl(dr*6,-4,4);p.yv+=(yv-p.yv)*k(12);g.rotation.y+=p.yv*dt;g.position.y+=((g.position.x>9.15?-.12:0)-g.position.y)*k(12);
 const fwd=cl(p.md[1]*1.4-.3),v=p.v/p.h,w=cl(v/.8)*fwd,sw=cl(v/.35)*(1-fwd),tw=cl(Math.abs(p.yv)/2)*(1-w);const c=CL[p.sex+'_walk_neutral'];p.wph=(p.wph+v*dt/(c.dz/100*(p.restY/90)/p.h*p.h||1.5))%1;p.sph=(p.sph+dt*(sw>.05?1.9:1.7))%1;
 play(p,dt,w);
 let ln=cl((p.v-v0)/Math.max(dt,.001)*.015,-.05,.06),cr=0;for(const H of p.H){H.w+=((H.on?1:0)-H.w)*k(H.on?14:5.5);if(H.w<.01){H.w=0;continue}H.a.copy(H.v);if(!H.loc)g.worldToLocal(H.a);H.a.multiplyScalar(H.loc?1:1/p.h);ln=Math.max(ln,(cl((Math.hypot(H.a.x*.6,H.a.z)-.45)*1.1,0,.7)+cl((.84-H.a.y)*.8,0,.68))*H.w);cr=Math.max(cr,cl((.74-H.a.y)*.62,0,.42)*H.w)}
 p.lean+=(ln-p.lean)*k(6.5);p.cr+=(cr-p.cr)*k(6.5);
 g.updateMatrixWorld(true);
 // remember where the feet are, move the hips, then bend the legs to keep them there
 const legs=p.lean>.02||p.cr>.004||sw>.02||tw>.03;if(legs){p.leg.forEach((l,i)=>{wpos(l.f,feet[i]);wquat(l.f,fq[i])});
  const y=(p.cr+.012*(sw+tw))*p.h;_w.set(0,-y,-p.lean*.17*p.h).applyAxisAngle(up,g.rotation.y);wpos(p.root,_a);_a.add(_w);p.root.position.copy(p.root.parent.worldToLocal(_a));p.root.updateWorldMatrix(false,true);_ax.copy(XA).applyAxisAngle(up,g.rotation.y);const ax=_ax.clone();
  turnW(p.sp[0],_q.setFromAxisAngle(ax,p.lean*.5));turnW(p.sp[1],_q.setFromAxisAngle(ax,p.lean*.3));turnW(p.sp[2],_q.setFromAxisAngle(ax,p.lean*.2));
  const fw=V3(0,0,1).applyAxisAngle(up,g.rotation.y);p.leg.forEach((l,i)=>{const a=(p.sph+i*.5)%1,s=a<.5?.25-a:-.25+(a-.5),lift=a>.5?Math.sin((a-.5)*P2)*.055:0;_w.set(p.md[0]*s*.42*sw,lift*Math.max(sw,tw*.8),p.md[1]*s*.42*sw).multiplyScalar(p.h).applyAxisAngle(up,g.rotation.y);_t.copy(feet[i]).add(_w);ik(l.u,l.l,l.f,_t.clone(),fw);l.f.parent.getWorldQuaternion(_q3);l.f.quaternion.copy(_q3.invert().multiply(fq[i]));l.f.updateWorldMatrix(false,true)})}
 // head and eyes follow what matters
 let ly=0,lp=0;const lk=p.look&&p.v<.9?p.look():null;if(lk){wpos(p.hd,_a);_w.copy(lk).sub(_a).applyAxisAngle(up,-g.rotation.y);_w.y-=.09*p.h;ly=cl(Math.atan2(_w.x,Math.max(_w.z,-.2)),-1.05,1.05);lp=cl(-Math.atan2(_w.y,Math.hypot(_w.x,_w.z)),-.4,.75)-p.lean*.85-(p.mode==='note'?.35:0)}else if(p.lean>.05)lp=-p.lean*.3;
 p.ly+=(ly-p.ly)*k(5);p.lp+=(lp-p.lp)*k(5);if(Math.abs(p.ly)+Math.abs(p.lp)+Math.abs(p.nod)>.01)for(const [bn,f] of [[p.sp[2],.12],[p.neck,.36],[p.hd,.52]]){turnW(bn,_q.setFromAxisAngle(up,p.ly*f));_ax.copy(XA).applyAxisAngle(up,g.rotation.y+p.ly);const e=_ax.clone();if(bn!==p.sp[2])turnW(bn,_q.setFromAxisAngle(e,(p.lp+p.nod)*(bn===p.neck?.42:.58)))}
 // hands go where the work is
 p.arm.forEach((A,i)=>{const H=p.H[i];if(H.w<=.002)return;_t.copy(H.v);if(H.loc){_t.multiplyScalar(p.h).applyAxisAngle(up,g.rotation.y).add(g.position)}wpos(A.u,_a);_u.subVectors(_t,_a).normalize();const T1=_t.clone().addScaledVector(_u,-.078*p.h);wpos(A.hn,_c);T1.lerpVectors(_c,T1,H.w);const far=_a.distanceTo(T1)-.5*p.h;if(far>0){turnW(A.c,_q.setFromAxisAngle(V3().crossVectors(V3().subVectors(_a,wpos(A.c,_b)),_u).normalize(),Math.min(.3,far*1.6)*H.w))}ik(A.u,A.l,A.hn,T1,POLE[i].clone().applyAxisAngle(up,g.rotation.y));
  // turn the palm toward what it is holding: fingers forward and in, thumb up
  {const m=i?-1:1,f=V3(m*.28,-.12,1).normalize(),t=V3(0,1,0);t.addScaledVector(f,-t.dot(f)).normalize();_q2.setFromRotationMatrix(mm.makeBasis(f,t,V3().crossVectors(f,t)));_q2.premultiply(_q.setFromAxisAngle(up,g.rotation.y)).multiply(A.inv);wquat(A.hn,_q);_q.slerp(_q2,H.w*.92);A.hn.parent.getWorldQuaternion(_q3);A.hn.quaternion.copy(_q3.invert().multiply(_q));A.hn.updateWorldMatrix(false,true)}
  const grip=p.held.some(h=>h.h===i||h.h===2)?1:.35;H.g+=(grip-H.g)*k(9)});
 p.arm.forEach((A,i)=>{const H=p.H[i];if(H.w<.05)return;A.f.forEach((f,j)=>{if(f&&j<12)f.quaternion.multiply(_q.setFromAxisAngle(_v.set(0,0,1),GR*H.g*H.w))});A.hn.updateWorldMatrix(false,true)});
 for(const h of p.held){if(h.tgt)h.off.lerp(h.tgt,k(7));posOf(p,h.h,_w).add(_t.copy(h.off).applyAxisAngle(up,g.rotation.y));h.o.position.copy(h.o.parent.worldToLocal(_w));h.o.rotation.y=h.r+g.rotation.y}
 p.blink-=dt;if(p.blink<-.14)p.blink=1.8+rnd(3.4);const bl=p.blink<0?1:0,t=NOW+p.seed;p.jaw+=((p.talk?Math.abs(Math.sin(t*8.7)*Math.sin(t*3.7))*.42:0)-p.jaw)*k(18);for(const o of p.skins){const f=o.morphTargetInfluences;f[0]=bl;f[1]=.42;f[2]=p.jaw}}

function sim(dt){DT=dt;NOW+=dt;const k=r=>1-Math.exp(-dt*r);
 run=run.filter(x=>!x.next().done);for(const p of ppl)pose(p,dt);
 for(const m of mv){if(m.held)continue;const j=k(m.k+3),o=m.o;o.position.lerp(m.p,j);o.rotation.y+=wrap(m.r-o.rotation.y)*j;const s=o.scale.x+(m.s-o.scale.x)*j;o.scale.x=o.scale.z=s;if(m.flat==null)o.scale.y=s;o.visible=s>.004}
 for(const m of litter)m.o.scale.y+=((m.flat?.115:m.s)-m.o.scale.y)*k(m.flat?9:14);
 hampers(k(9));
 open+=(openT-open)*k(2.6);doors[0].position.z=.1-open*.95;doors[1].position.z=1.2+open*.95;clk+=(clkT-clk)*k(1.6);warm+=(warmT-warm)*k(1.5);
 const G7=[goal[0],goal[1],goal[2],goal[3]+yaw,goal[4]+pit,goal[5],goal[6]],o=drag?7:2.7;for(let i=0;i<7;i++){cv7[i]+=((G7[i]-cam7[i])*o*o-2*o*cv7[i])*dt;cam7[i]+=cv7[i]*dt}}
let last=0,fw=1,fh=1,cw=1,ch=1,ox=0,oy=0,drag=null;
function size(){cw=stage.clientWidth;ch=stage.clientHeight;if(!cw||!ch)return;const nar=cw<=820,card=document.getElementById('card').offsetHeight;
 ox=0;if(nar){oy=84;fh=Math.max(ch-card-92,ch*.25);fw=cw}else{oy=70;fh=ch-150;fw=cw-430}
 sharp();R.setSize(cw,ch,false);R.domElement.style.cssText='width:100%;height:100%;display:block'}
/* keep it smooth: very large screens get a pixel limit, and if frames still arrive late the picture is drawn a little smaller */
let q=1,qOld=0,late=0,slow=0,seen=0,held=0,gap0=0,stuck=false;
const sharp=()=>R.setPixelRatio(Math.min(devicePixelRatio||1,small0?1.6:2,Math.sqrt(3.7e6/(cw*ch||1)))*q);
function pace(gap){if(gap>.25)return;if(held>0){held-=gap;return}late+=gap;if(gap>.021)slow++;if(++seen<50)return;const g=late/seen,bad=slow>10;late=slow=seen=0;
 if(qOld){if(g>gap0*.93){q=qOld;stuck=true;sharp()}qOld=0;if(stuck)return}
 if(!stuck&&bad&&q>.62){gap0=g;qOld=q;q=Math.max(.6,q*.86);held=.3;sharp()}}
const v=V3();
function draw3d(){
 const [tx,ty,tz,az,ele,w,h]=cam7,a=az*Math.PI/180,el=ele*Math.PI/180,th=Math.tan(14*Math.PI/180),dist=Math.max(h/th,w/(th*fw/fh));
 cam.position.set(tx+dist*Math.sin(a)*Math.cos(el),ty+dist*Math.sin(el),tz+dist*Math.cos(a)*Math.cos(el));
 cam.aspect=fw/fh;cam.setViewOffset(fw,fh,-ox,-oy,cw,ch);cam.lookAt(v.set(tx,ty,tz));
 rings.forEach((r,i)=>{r.visible=S.step===2&&S.picks[0]==null&&!odd[i].held;r.position.set(odd[i].o.position.x,TT+.008,odd[i].o.position.z);const z=1+.07*Math.sin(NOW*4);r.scale.set(z,z,1)});
 hh.g.rotation.z=hh.a-clk/12*P2;mh.g.rotation.z=mh.a-(clk%1)*P2;sun.color.setRGB(1,.86-.16*warm,.68-.3*warm);sun.position.set(8+4*warm,15-5*warm,9);
 R.render(W,cam);
 for(const g of tags){v.set(0,1.98*g.p.h,0).add(g.p.g.position).project(cam);const x=(v.x+1)/2*cw,y=(1-v.y)/2*ch;g.e.style.display=g.on&&v.z<1?'':'none';g.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`}}
const skip=s=>{for(let i=0;i<s*30;i++)sim(1/30)};
function frame(ms){requestAnimationFrame(frame);const t=ms/1000;const gap=t-last;let dt=Math.min(gap||0,.1);last=t;if(document.hidden||dt<=0)return;pace(gap);
 if(!still)while(dt>1e-4){const d=Math.min(dt,1/40);sim(d);dt-=d}
 draw3d()}
let prev=null;on3d=()=>{const f=prev==null;if(S.step!==prev){prev=S.step;stamp=NOW+.7;held=1.2;late=slow=seen=qOld=0;stuck=false}apply(f);size();if(still||(f&&S.step>0))skip(12)};
stage.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,yaw,pit];stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(!drag)return;yaw=cl(drag[2]-(e.clientX-drag[0])*.25,-50,50);pit=cl(drag[3]+(e.clientY-drag[1])*.18,-12,30);if(still)skip(2)});
for(const n of ['pointerup','pointercancel'])stage.addEventListener(n,()=>drag=null);
const ro=new ResizeObserver(size);ro.observe(stage);ro.observe(document.getElementById('card'));
on3d();
// draw everything once while loading, so nothing has to be prepared in the middle of the story
{const l=[];W.traverse(o=>{l.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false});draw3d();for(const [o,a,b] of l){o.visible=a;o.frustumCulled=b}}
requestAnimationFrame(frame);

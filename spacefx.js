/* spacefx.js — cozy space effects tied to real data and real dates (v4).
   CONTRACT  window.SpaceFX = { burst(x,y), shootingStar(opts?), comet(), eclipse(), moon(), today, wishes, setDate(ymd) [QA only] }
   - Shooting stars every ~25-70 s; during a real meteor shower (SKY_CALENDAR) more often and radiating from the
     shower's real radiant (RA/Dec -> ecliptic -> same sky rotation scene.js uses for the HYG star field).
   - Special days (calendar.js): 새해 fireworks, 설날/추석 lanterns (+ moon glow), space anniversaries (tiny crossing icon),
     eclipses (planet light dims with ring glow), solstice/equinox/apsides (gentle background tint).
   - Ambient: a few very faint dust motes (desktop only; off on phones for a calm view), warp streaks on interstellar ('stellar') voyages, polar aurora at Earth/Jupiter/Saturn,
     a rare background comet (tail always points away from the Sun, as real comet tails do).
   Visuals are artistic (연출); facts come from bundled data. All text goes into the DOM via textContent.
   Save: localStorage 'star-diary-fx-v1' (+'-qa'): {version:1,wishes,seen:{eventKey:'YYYY-MM-DD'},nextComet}. Validated on load. */
(function(){
'use strict';
const S=window.Space,T=S&&S.T;
if(!S||!T||!Array.isArray(S.hooks)){window.SpaceFX={burst(){},shootingStar(){},comet(){},eclipse(){},moon(){return null;},today:null,wishes:0};return;}
const CAL=window.SKY_CALENDAR,A=window.Astro,camera=S.camera,canvas=S.canvas,scene=S.scene;
const QA=typeof KEY==='string'&&KEY.includes('qa');
const FXKEY='star-diary-fx-v1'+(QA?'-qa':'');
const rm=matchMedia('(prefers-reduced-motion: reduce)');let reduced=rm.matches;try{rm.addEventListener('change',e=>{reduced=e.matches;});}catch(e){}
const PHONE=innerWidth<640;
const rand=(a,b)=>a+Math.random()*(b-a);

/* ---------- save (untrusted: validate) ---------- */
const YMD=/^\d{4}-\d{2}-\d{2}$/;
function cleanSave(o){const out={version:1,wishes:0,seen:{},nextComet:0};if(!o||typeof o!=='object')return out;
 if(Number.isInteger(o.wishes)&&o.wishes>=0&&o.wishes<1e7)out.wishes=o.wishes;
 if(Number.isFinite(o.nextComet)&&o.nextComet>0&&o.nextComet<8e15)out.nextComet=o.nextComet;
 if(o.seen&&typeof o.seen==='object')for(const [k,v] of Object.entries(o.seen).slice(-120))if(typeof k==='string'&&k.length<=60&&typeof v==='string'&&YMD.test(v))out.seen[k]=v;
 return out;}
let save;try{save=cleanSave(JSON.parse(localStorage.getItem(FXKEY)||'null'));}catch(e){try{const raw=localStorage.getItem(FXKEY);if(raw&&!localStorage.getItem(FXKEY+'-corrupt'))localStorage.setItem(FXKEY+'-corrupt',raw.slice(0,20000));}catch(_){}save=cleanSave(null);}
function persist(){try{const keys=Object.keys(save.seen);if(keys.length>100)for(const k of keys.slice(0,keys.length-100))delete save.seen[k];localStorage.setItem(FXKEY,JSON.stringify(save));}catch(e){}}

/* ---------- calendar ---------- */
let dateOverride=null;
if(QA){const q=new URLSearchParams(location.search).get('fxdate');if(q&&YMD.test(q))dateOverride=q;}
let cal=null,calDay='';
function readCal(){try{cal=CAL&&CAL.today?CAL.today(dateOverride||new Date()):null;}catch(e){console.error(e);cal=null;}calDay=cal?cal.dateKst:'';return cal;}
readCal();

/* ---------- shared textures (one each) ---------- */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
const sparkleTex=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.55)');r.addColorStop(.5,'rgba(255,255,255,.08)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
 g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.moveTo(32,2);g.quadraticCurveTo(35,29,62,32);g.quadraticCurveTo(35,35,32,62);g.quadraticCurveTo(29,35,2,32);g.quadraticCurveTo(29,29,32,2);g.fill();});
/* reduced-motion burst glow: soft round light with only a faint star, so it stays calm */
const softGlowTex=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.25,'rgba(255,255,255,.4)');r.addColorStop(.6,'rgba(255,255,255,.07)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
 g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.moveTo(32,10);g.quadraticCurveTo(34,30,54,32);g.quadraticCurveTo(34,34,32,54);g.quadraticCurveTo(30,34,10,32);g.quadraticCurveTo(30,30,32,10);g.fill();});
const ringTex=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.5,'rgba(255,255,255,0)');r.addColorStop(.6,'rgba(255,255,255,.95)');r.addColorStop(.72,'rgba(255,255,255,.3)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
const moonGlowTex=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,248,214,1)');r.addColorStop(.3,'rgba(255,240,196,1)');r.addColorStop(.34,'rgba(255,236,186,.45)');r.addColorStop(.6,'rgba(255,230,170,.1)');r.addColorStop(1,'rgba(255,230,170,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
 g.fillStyle='rgba(222,206,170,.5)';for(const [x,y,s] of [[55,56,6],[72,70,4],[66,50,3]]){g.beginPath();g.arc(x,y,s,0,7);g.fill();}});
const INK='#3d3358';
const lanternTex=canvasTex(64,96,(g)=>{const r=g.createRadialGradient(32,50,4,32,50,32);r.addColorStop(0,'rgba(255,200,140,.55)');r.addColorStop(1,'rgba(255,200,140,0)');g.fillStyle=r;g.fillRect(0,0,64,96);
 g.lineWidth=3;g.strokeStyle=INK;g.fillStyle='#ffb48c';g.beginPath();g.ellipse(32,50,17,22,0,0,7);g.fill();g.stroke();
 g.fillStyle='#ffe3a3';g.beginPath();g.ellipse(27,44,6,10,-.3,0,7);g.fill();
 g.fillStyle='#f6c35b';g.fillRect(22,24,20,6);g.strokeRect(22,24,20,6);g.fillRect(24,70,16,5);g.strokeRect(24,70,16,5);
 g.strokeStyle='#e88c8c';g.beginPath();g.moveTo(32,75);g.lineTo(32,88);g.stroke();});
function iconTex(kind){return canvasTex(64,64,(g)=>{g.lineWidth=3;g.strokeStyle=INK;g.lineJoin='round';
 if(kind==='sputnik'){g.beginPath();for(const [x,y] of [[8,58],[14,60],[56,58],[50,60]]){g.moveTo(32,32);g.lineTo(x,y);}g.stroke();g.fillStyle='#e9eef7';g.beginPath();g.arc(32,28,13,0,7);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(27,23,4,0,7);g.fill();}
 else if(kind==='scope'){g.fillStyle='#d9d2ff';g.beginPath();g.roundRect(14,22,30,20,6);g.fill();g.stroke();g.fillStyle='#fff3c4';g.beginPath();g.ellipse(46,32,6,12,0,0,7);g.fill();g.stroke();g.fillStyle='#9ad7f0';g.fillRect(4,28,10,8);g.strokeRect(4,28,10,8);}
 else if(kind==='rocket'){g.fillStyle='#ffd0dc';g.beginPath();g.moveTo(32,6);g.quadraticCurveTo(46,20,44,44);g.lineTo(20,44);g.quadraticCurveTo(18,20,32,6);g.fill();g.stroke();g.fillStyle='#9ad7f0';g.beginPath();g.arc(32,24,5,0,7);g.fill();g.stroke();g.fillStyle='#ffd36b';g.beginPath();g.moveTo(24,46);g.lineTo(32,60);g.lineTo(40,46);g.fill();}
 else{/* probe: dish + panels */g.fillStyle='#9ad7f0';g.fillRect(2,26,16,12);g.strokeRect(2,26,16,12);g.fillRect(46,26,16,12);g.strokeRect(46,26,16,12);g.fillStyle='#fff3c4';g.fillRect(24,26,16,14);g.strokeRect(24,26,16,14);g.fillStyle='#f4f1ff';g.beginPath();g.arc(32,22,11,Math.PI,0);g.closePath();g.fill();g.stroke();}});}

/* ---------- groups & materials ---------- */
const root=new T.Group();root.name='spacefx';root.userData.sfx=true;scene.add(root);
const additiveSprite=(map,color,opacity=1)=>{const s=new T.Sprite(new T.SpriteMaterial({map,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity}));s.userData.sfx=true;s.frustumCulled=false;return s;};
const RATIO={value:S.renderer.getPixelRatio()};
/* streak/tail quad: uv.x 0=tail 1=head, uv.y across */
const quadVS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
const quadFS='uniform vec3 uColor;uniform float uAlpha;uniform float uPow;varying vec2 vUv;void main(){float across=1.0-abs(vUv.y*2.0-1.0);float a=pow(vUv.x,uPow)*pow(across,1.4)*uAlpha;gl_FragColor=vec4(mix(uColor,vec3(1.0),pow(vUv.x,6.0)*.7),a);}';
function makeQuad(pow){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,0,1,1,0,1,1]),2));g.setIndex([0,2,1,1,2,3]);
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uColor:{value:new T.Color('#fff6d8')},uAlpha:{value:0},uPow:{value:pow}},vertexShader:quadVS,fragmentShader:quadFS,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));m.frustumCulled=false;m.visible=false;m.userData.sfx=true;root.add(m);return m;}

/* ---------- sky orientation (same rotation scene.js applies to the HYG stars in flight view) ---------- */
const viewRot=new T.Quaternion(),_m4=new T.Matrix4(),ZERO=new T.Vector3(),UP=new T.Vector3(0,1,0),_fw=new T.Vector3();
const radiantDir=new T.Vector3(),antiSunDir=new T.Vector3();let hasRadiant=false,lastRot=-1e9;
const setVec=(o,a)=>o.set(a[0],a[2],-a[1]);
function updateRotation(t,s){if(t-lastRot<500)return;lastRot=t;try{const r=s.route,p=s.progress,at=A.sample(r,p),epoch=r.epoch+p*r.days*A.DAY;let d=A.sub(A.position(r.target,epoch),at);if(A.norm(d)<1e-4){const prev=A.sample(r,.995);d=A.sub(r.points[r.points.length-1],prev);}
 setVec(_fw,d).normalize();_m4.lookAt(ZERO,_fw,UP);viewRot.setFromRotationMatrix(_m4).invert();
 if(A.norm(at)>1e-9)setVec(antiSunDir,at).normalize().applyQuaternion(viewRot);else antiSunDir.set(0,1,0); /* away from the Sun */
 const sh=cal&&cal.showers&&cal.showers[0];hasRadiant=false;if(sh&&sh.shower){const ra=sh.shower.radiantRA*Math.PI/180,de=sh.shower.radiantDec*Math.PI/180,ecl=A.eqToEcl([Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de)]);setVec(radiantDir,ecl).normalize().applyQuaternion(viewRot);hasRadiant=true;}}catch(e){console.error(e);}}

/* ---------- helpers ---------- */
const RS=1500,_v=new T.Vector3(),_w=new T.Vector3(),_side=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3();
let vw=innerWidth,vh=innerHeight;addEventListener('resize',()=>{vw=innerWidth;vh=innerHeight;});
const pxAngle=()=>camera.fov*Math.PI/180/Math.max(1,vh);
function dirFromNdc(out,x,y){return out.set(x,y,.5).unproject(camera).sub(camera.position).normalize();}
function pointAtNdc(out,x,y,dist){dirFromNdc(out,x,y);return out.multiplyScalar(dist).add(camera.position);}
function toScreen(p){_v.copy(p).project(camera);return{x:(_v.x+1)/2*vw,y:(1-_v.y)/2*vh,ok:_v.z<1&&_v.z>-1};}
function arcDir(out,P,D,ang){return out.copy(P).multiplyScalar(Math.cos(ang)).addScaledVector(D,Math.sin(ang));}
/* writes a camera-facing quad from tail point a to head point b */
function writeQuad(mesh,a,b,wTail,wHead){const pos=mesh.geometry.attributes.position,arr=pos.array;_side.copy(b).sub(a);_w.copy(b).sub(camera.position);_side.cross(_w);const l=_side.length();if(l<1e-9)return;_side.multiplyScalar(1/l);
 arr[0]=a.x-_side.x*wTail;arr[1]=a.y-_side.y*wTail;arr[2]=a.z-_side.z*wTail;arr[3]=a.x+_side.x*wTail;arr[4]=a.y+_side.y*wTail;arr[5]=a.z+_side.z*wTail;
 arr[6]=b.x-_side.x*wHead;arr[7]=b.y-_side.y*wHead;arr[8]=b.z-_side.z*wHead;arr[9]=b.x+_side.x*wHead;arr[10]=b.y+_side.y*wHead;arr[11]=b.z+_side.z*wHead;pos.needsUpdate=true;}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let u=l?((px-ax)*dx+(py-ay)*dy)/l:0;u=Math.max(0,Math.min(1,u));return Math.hypot(px-ax-u*dx,py-ay-u*dy);}

/* ---------- announcements: one gentle card per event per day ---------- */
const style=document.createElement('style');
style.textContent=`.sfx-note{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 78px);transform:translate(-50%,-8px);max-width:min(88vw,460px);background:var(--paper,#fffaf0);color:var(--ink,#5b4636);border:3px solid #fff;border-radius:22px;padding:9px 18px;font-size:14px;line-height:1.45;box-shadow:0 4px 0 var(--shadow,#d9c3a8),0 8px 22px #0004;z-index:12;opacity:0;pointer-events:none;transition:opacity .45s ease,transform .45s ease;text-align:center;word-break:keep-all}
.sfx-note.sfx-show{opacity:1;transform:translate(-50%,0);pointer-events:auto;cursor:pointer}
@media (max-width:899px){.sfx-note{left:12px;right:64px;top:calc(env(safe-area-inset-top,0px) + 160px);max-width:none;transform:translateY(-8px)}.sfx-note.sfx-show{transform:translateY(0)}}
@media (min-width:900px){.sfx-note{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 44px);max-width:400px;transform:translate(-50%,8px)}}
.sfx-note.sfx-placed{left:0;right:auto;transform:translateY(8px)}.sfx-note.sfx-placed.sfx-show{transform:translateY(0)}
.sfx-note small{display:block;opacity:.75;font-size:12px;margin-top:2px}
.sfx-cap{position:fixed;z-index:11;max-width:min(78vw,300px);background:#fffaf0ee;color:#5b4636;border:2px solid #fff;border-radius:16px;padding:7px 12px;font-size:13px;line-height:1.4;box-shadow:0 3px 0 #d9c3a8,0 6px 16px #0004;pointer-events:none;opacity:0;transition:opacity .3s ease;word-break:keep-all}
.sfx-cap.sfx-show{opacity:1}
@media (prefers-reduced-motion: reduce){.sfx-note,.sfx-cap{transition:none}}`;
document.head.appendChild(style);
const note=document.createElement('div');note.className='sfx-note';note.setAttribute('role','status');note.setAttribute('aria-live','polite');
const noteMain=document.createElement('span'),noteSub=document.createElement('small');note.append(noteMain,noteSub);document.body.appendChild(note);
let noteTimer=0;note.addEventListener('click',()=>{note.classList.remove('sfx-show');});
/* desktop: put the card in a free band (bottom centre first) so it never sits on the telemetry card, the view buttons,
   the route explorer or the top HUD rows; the phone layout keeps its CSS place */
const NOTE_OBST='body button,.hud.masthead,.dust-chip,.telemetry,#previewControls,#routeMode,.source-hint,.view-tools p';
function placeNote(){if(vw<900){note.classList.remove('sfx-placed');note.style.left=note.style.top=note.style.bottom=note.style.maxWidth='';return;}
 note.classList.add('sfx-placed');note.style.maxWidth=Math.min(400,vw-24)+'px';note.style.left='0px';note.style.top='0px';note.style.bottom='auto';
 const nb=note.getBoundingClientRect(),w=nb.width,h=nb.height,M=12,obs=[];
 for(const el of document.querySelectorAll(NOTE_OBST)){if(note.contains(el)||el.closest('dialog:not([open])'))continue;const r=el.getBoundingClientRect();if(r.width>0&&r.height>0&&r.bottom>0&&r.top<vh)obs.push(r);}
 const ys=[vh-44-h,vh-110-h];const ex=document.getElementById('previewControls');if(ex&&!ex.hidden){const er=ex.getBoundingClientRect();if(er.height)ys.unshift(er.top-M-h);}ys.push(78,140,200);
 for(const y of ys){if(y<8)continue;const band=obs.filter(r=>r.bottom+M>y&&r.top-M<y+h).map(r=>[r.left-M,r.right+M]).sort((a,b)=>a[0]-b[0]);
  let x0=M,best=null;const cx=vw/2-w/2,tryGap=(a,b)=>{if(b-a<w)return;const x=Math.max(a,Math.min(b-w,cx));if(best===null||Math.abs(x-cx)<Math.abs(best-cx))best=x;};
  for(const [a,b] of band){tryGap(x0,a);x0=Math.max(x0,b);}tryGap(x0,vw-M);
  if(best!==null){note.style.left=Math.round(best)+'px';note.style.top=Math.round(y)+'px';return;}}
 note.style.left=Math.round(vw/2-w/2)+'px';note.style.top='78px';}
function showNote(main,sub){noteMain.textContent=main;noteSub.textContent=sub||'';noteSub.hidden=!sub;try{placeNote();}catch(e){console.error(e);}note.classList.add('sfx-show');clearTimeout(noteTimer);noteTimer=setTimeout(()=>note.classList.remove('sfx-show'),sub?8000:6000);}
const cap=document.createElement('div');cap.className='sfx-cap';document.body.appendChild(cap);let capTimer=0;
function showCap(text,x,y){if(S.isOverview)return;cap.textContent=text;cap.style.left=Math.max(8,Math.min(vw-Math.min(vw*.78,300)-8,x-120))+'px';cap.style.top=Math.max(70,Math.min(vh-90,y+18))+'px';cap.classList.add('sfx-show');clearTimeout(capTimer);capTimer=setTimeout(()=>cap.classList.remove('sfx-show'),5200);}
const queue=[];let noteFree=0;
/* seen[key] is written when the card is actually shown (not when queued), so a card hidden behind a dialog is not lost */
function announce(key,main,sub,after,onShow){if(!calDay||save.seen[key]===calDay||queue.some(q=>q.key===key))return false;queue.push({key,day:calDay,main,sub,after,onShow});return true;}
/* hold cards while a dialog or the route explorer (V / P) is open; they show once it closes */
const panelOpen=()=>!!document.querySelector('dialog[open]')||document.body.classList.contains('exploring');
/* 받침 check for the copula: 하지예요 / 춘분이에요 */
function cop(w){const c=String(w||'').charCodeAt(String(w||'').length-1)-0xAC00;return c>=0&&c<11172&&c%28?'이에요':'예요';}
function discover(e){try{window.Codex?.discover?.(e);}catch(err){console.error(err);}}
function sayToast(s){try{(window.toast||toast)(s);}catch(e){}}

/* ---------- 1/2. shooting stars ---------- */
const stars=[];for(let i=0;i<3;i++){const m=makeQuad(1.8),h=additiveSprite(sparkleTex,'#ffffff',0);h.visible=false;root.add(h);stars.push({mesh:m,head:h,active:false,P:new T.Vector3(),D:new T.Vector3(),H:new T.Vector3(),Tl:new T.Vector3(),L:0,t0:0,dur:0,wished:false});}
let nextStar=0,sessionStart=0;
/* the only shooting-star source on screen (friends.js hands its wish rewards to Friends.wish); a shower day at most doubles the rate and stars stay at least 20 s apart, so the sky stays calm */
function showerRate(){const sh=cal&&cal.showers&&cal.showers[0];return sh?1+Math.min(1,sh.intensity):1;}
function scheduleStar(t){const base=rand(25000,70000)*(reduced?1.6:1)/showerRate();nextStar=t+Math.max(20000,base);}
function spawnStar(t,opts){const st=stars.find(x=>!x.active);if(!st)return false;opts=opts||{};
 const x=rand(-.8,.8),y=rand(-.05,.85);dirFromNdc(st.P,x,y);
 const sh=cal&&cal.showers&&cal.showers[0],useRadiant=opts.radiant!==false&&hasRadiant&&sh&&(opts.radiant===true||Math.random()<.8);
 if(useRadiant){st.D.copy(st.P).multiplyScalar(st.P.dot(radiantDir)).sub(radiantDir);} /* great circle through the radiant, moving away from it */
 if(!useRadiant||st.D.lengthSq()<1e-6){dirFromNdc(_a,x+(Math.random()<.5?-1:1)*rand(.2,.5),y-rand(.25,.5));st.D.copy(_a).addScaledVector(st.P,-st.P.dot(_a));}
 st.D.normalize();
 st.L=camera.fov*Math.PI/180*(PHONE?.5:.36)*rand(.75,1.25);st.dur=reduced?2600:rand(1500,2200);st.t0=t;st.active=true;st.wished=false;
 st.mesh.material.uniforms.uColor.value.set(useRadiant&&sh.shower.colorHint||'#fff6d8');st.head.material.color.copy(st.mesh.material.uniforms.uColor.value);
 st.mesh.visible=st.head.visible=true;return true;}
function updateStars(t){const cp=camera.position,pa=pxAngle()*RS;for(const st of stars){if(!st.active)continue;const u=(t-st.t0)/st.dur;if(u>=1){st.active=false;st.mesh.visible=st.head.visible=false;continue;}
 let h,tl,alpha;if(reduced){h=st.L*.6;tl=h-st.L*.45;alpha=Math.sin(Math.PI*u);}else{const e=1-Math.pow(1-u,2);h=st.L*e;tl=Math.max(0,h-st.L*.45);alpha=Math.min(1,u*6)*Math.min(1,(1-u)*3);}
 arcDir(st.H,st.P,st.D,h).multiplyScalar(RS).add(cp);arcDir(st.Tl,st.P,st.D,tl).multiplyScalar(RS).add(cp);writeQuad(st.mesh,st.Tl,st.H,pa*.6,pa*2.2);
 st.mesh.material.uniforms.uAlpha.value=alpha*.95;st.head.position.copy(st.H);const sc=pa*(PHONE?26:22)*(reduced?1:.85+.15*Math.sin(t*.03));st.head.scale.set(sc,sc,1);st.head.material.opacity=alpha;}}
function wish(st,x,y){st.wished=true;save.wishes++;persist();let fr=false;try{fr=!!window.Friends?.wish?.(x,y);}catch(e){console.error(e);}if(!fr)sayToast('소원을 빌었어요 ✨');burst(x,y,{small:true});if(save.wishes===1)setTimeout(()=>discover({cat:'event',id:'first-wish',name:'첫 번째 소원',emoji:'🌠',fact:'별똥별은 우주 먼지가 대기에 부딪혀 타며 빛나는 거예요. 진짜 별이 떨어지는 건 아니에요. (화면 속 별똥별은 연출이에요)',source:'별 사이의 일기'}),3500);}

/* ---------- fireworks (one Points, pooled) ---------- */
const SLOT=PHONE?36:64,SLOTS=3,FN=SLOT*SLOTS;
const fPos=new Float32Array(FN*3),fCol=new Float32Array(FN*3),fAlpha=new Float32Array(FN),fSize=new Float32Array(FN),fVel=new Float32Array(FN*3);
const fGeo=new T.BufferGeometry();fGeo.setAttribute('position',new T.BufferAttribute(fPos,3));fGeo.setAttribute('color',new T.BufferAttribute(fCol,3));fGeo.setAttribute('alpha',new T.BufferAttribute(fAlpha,1));fGeo.setAttribute('size',new T.BufferAttribute(fSize,1));
const ptVS='attribute float alpha;attribute float size;uniform float ratio;varying vec3 vC;varying float vA;void main(){vC=color;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=size*ratio*(60.0/max(1.0,-mv.z));}';
const ptFS='varying vec3 vC;varying float vA;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float core=smoothstep(.5,.0,d);float cr=max(smoothstep(.07,.0,abs(q.x))*smoothstep(.5,.05,abs(q.y)),smoothstep(.07,.0,abs(q.y))*smoothstep(.5,.05,abs(q.x)));float a=(core*core+cr*.55)*vA;if(a<.01)discard;gl_FragColor=vec4(mix(vC,vec3(1.0),core*core*.45),a);}';
const fMat=new T.ShaderMaterial({uniforms:{ratio:RATIO},vertexShader:ptVS,fragmentShader:ptFS,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
const fPoints=new T.Points(fGeo,fMat);fPoints.frustumCulled=false;fPoints.visible=false;fPoints.userData.sfx=true;root.add(fPoints);
const PASTEL=['#ffc8dd','#bde0fe','#caffbf','#fdffb6','#ffd6a5','#e4c1f9','#a0f0e8'].map(c=>new T.Color(c));
const slots=Array.from({length:SLOTS},()=>({active:false,t0:0,dur:2400,ox:0,oy:0,oz:0}));
const glowPool=[0,1,2].map(()=>{const g=additiveSprite(softGlowTex,'#ffffff',0);g.visible=false;root.add(g);return{s:g,t0:0,active:false,size:3};});
let nowT=0;const _r=new T.Vector3(),_u=new T.Vector3(),_f=new T.Vector3();
function burst(x,y,opts){opts=opts||{};if(x==null||y==null){x=vw*rand(.2,.8);y=vh*rand(.12,.45);}
 const ndcX=x/vw*2-1,ndcY=1-y/vh*2,dist=opts.small?30:55;pointAtNdc(_a,ndcX,ndcY,dist);
 const c1=PASTEL[Math.floor(Math.random()*PASTEL.length)],c2=PASTEL[Math.floor(Math.random()*PASTEL.length)];
 if(reduced){const g=glowPool.find(q=>!q.active)||glowPool[0];g.active=true;g.t0=nowT;g.size=opts.small?1.6:2.8;g.s.position.copy(_a);g.s.material.color.copy(c1);g.s.visible=true;return true;}
 const sl=slots.findIndex(q=>!q.active)>=0?slots.findIndex(q=>!q.active):slots.reduce((b,q,i)=>q.t0<slots[b].t0?i:b,0),slot=slots[sl];
 slot.active=true;slot.t0=nowT;slot.dur=opts.small?1500:2600;slot.ox=_a.x;slot.oy=_a.y;slot.oz=_a.z;
 camera.matrixWorld.extractBasis(_r,_u,_f);const n=opts.small?Math.floor(SLOT/2):SLOT,shape=opts.small?'ring':Math.random()<.45?'star':'sphere',speed=opts.small?3.2:7*rand(.85,1.15);
 for(let k=0;k<SLOT;k++){const i=sl*SLOT+k;if(k>=n){fAlpha[i]=0;fVel[i*3]=fVel[i*3+1]=fVel[i*3+2]=0;fPos.set([slot.ox,slot.oy,slot.oz],i*3);continue;}
  let vx,vy,vz;if(shape==='star'){/* 별사탕: five-point star outline in the screen plane */const th=k/n*Math.PI*2,m=(k/n*10)%2,rr=m<1?1-.55*m:.45+.55*(m-1);vx=Math.cos(th+Math.PI/2)*rr;vy=Math.sin(th+Math.PI/2)*rr;vz=rand(-.15,.15);}
  else if(shape==='ring'){const th=k/n*Math.PI*2;vx=Math.cos(th);vy=Math.sin(th);vz=0;}
  else{const z=rand(-1,1),th=rand(0,Math.PI*2),q=Math.sqrt(1-z*z);vx=q*Math.cos(th);vy=q*Math.sin(th);vz=z;}
  const sp=speed*(shape==='sphere'?rand(.75,1):1);
  fVel[i*3]=(_r.x*vx+_u.x*vy+_f.x*vz)*sp;fVel[i*3+1]=(_r.y*vx+_u.y*vy+_f.y*vz)*sp;fVel[i*3+2]=(_r.z*vx+_u.z*vy+_f.z*vz)*sp;
  const c=k%3===0?c2:c1;fCol[i*3]=c.r;fCol[i*3+1]=c.g;fCol[i*3+2]=c.b;fSize[i]=(opts.small?5:8)*rand(.8,1.25);fPos.set([slot.ox,slot.oy,slot.oz],i*3);fAlpha[i]=1;}
 fGeo.attributes.color.needsUpdate=fGeo.attributes.size.needsUpdate=true;fPoints.visible=true;return true;}
function updateFireworks(t){let any=false;for(let sl=0;sl<SLOTS;sl++){const s=slots[sl];if(!s.active)continue;const e=(t-s.t0)/1000,u=e*1000/s.dur;if(u>=1){s.active=false;for(let k=0;k<SLOT;k++)fAlpha[sl*SLOT+k]=0;any=true;continue;}any=true;
  const k=1.6,spread=(1-Math.exp(-k*e))/k,droop=.45*e*e,a=Math.pow(1-u,1.3);
  for(let j=0;j<SLOT;j++){const i=sl*SLOT+j;if(fVel[i*3]===0&&fVel[i*3+1]===0&&fVel[i*3+2]===0){fAlpha[i]=0;continue;}fPos[i*3]=s.ox+fVel[i*3]*spread;fPos[i*3+1]=s.oy+fVel[i*3+1]*spread-droop;fPos[i*3+2]=s.oz+fVel[i*3+2]*spread;fAlpha[i]=a*(u>.55?.65+.35*Math.sin(t*.04+j*1.7):1);}}
 if(any){fGeo.attributes.position.needsUpdate=fGeo.attributes.alpha.needsUpdate=true;}fPoints.visible=slots.some(s=>s.active);
 for(const g of glowPool){if(!g.active)continue;const u=(t-g.t0)/2200;if(u>=1){g.active=false;g.s.visible=false;continue;}const a=Math.sin(Math.PI*u);g.s.material.opacity=a*.55;g.s.scale.set(g.size,g.size,1);}}

/* ---------- 3. special days ---------- */
let newYearUntil=0,nextAutoBurst=0,autoGlows=0;
const lanterns=[];let lanternMode='';const moonGlow=additiveSprite(moonGlowTex,'#ffffff',0);moonGlow.material.blending=T.NormalBlending;moonGlow.visible=false;root.add(moonGlow);
function setupLanterns(mode){lanternMode=mode;const n=mode?(PHONE?4:6):0;while(lanterns.length<n){const s=new T.Sprite(new T.SpriteMaterial({map:lanternTex,transparent:true,depthWrite:false,opacity:.95}));s.userData.sfx=true;s.frustumCulled=false;root.add(s);lanterns.push({s,x:0,y:0,z:0,ph:0,sp:0});}
 lanterns.forEach((L,i)=>{L.s.visible=i<n;L.x=rand(-12,12);L.y=rand(-8,14);L.z=rand(-55,-22);L.ph=rand(0,6.28);L.sp=rand(.35,.7);});moonGlow.visible=mode==='chuseok';}
function updateLanterns(t,dt){if(!lanternMode)return;const sz=PHONE?2.2:2.6;for(const L of lanterns){if(!L.s.visible)continue;if(!reduced){L.y+=L.sp*dt;if(L.y>16){L.y=-9;L.x=rand(-12,12);}}const sway=reduced?0:Math.sin(t*.0007+L.ph)*.8;L.s.position.set(L.x+sway,L.y,S.ship.position.z+L.z);L.s.scale.set(sz*.67,sz,1);L.s.material.opacity=.95*Math.min(1,(16-L.y)/3,(L.y+9)/3);}
 if(moonGlow.visible){pointAtNdc(_a,PHONE?-.45:-.62,.72,900);moonGlow.position.copy(_a);const s=900*pxAngle()*(PHONE?120:150);moonGlow.scale.set(s,s,1);moonGlow.material.opacity=.92;}}
/* anniversary crossing icon (screen-space path at fixed distance) */
const crosser={s:null,active:false,t0:0,dur:42000,y:0,dir:1,next:0};
function themeFor(sd){const n=sd.nameKo||'';return /스푸트니크/.test(n)?'sputnik':/망원경|허블|웹/.test(n)?'scope':/가가린|누리호|아폴로|착륙|우주항공|정거장/.test(n)?'rocket':'probe';}
function startCrosser(t){if(!crosser.s)return;crosser.active=true;crosser.t0=t;crosser.y=rand(.35,.75);crosser.dir=Math.random()<.5?1:-1;crosser.s.visible=true;crosser.next=t+rand(240000,360000);}
function updateCrosser(t){if(!crosser.s)return;if(!crosser.active){if(crosser.next&&t>crosser.next)startCrosser(t);return;}const u=(t-crosser.t0)/(reduced?14000:crosser.dur);if(u>=1){crosser.active=false;crosser.s.visible=false;return;}
 const x=reduced?crosser.dir*.3:crosser.dir*(-1.15+2.3*u);pointAtNdc(_a,x,crosser.y+(reduced?0:Math.sin(u*9)*.015),120);crosser.s.position.copy(_a);const s=120*pxAngle()*(PHONE?34:30);crosser.s.scale.set(s,s,1);crosser.s.material.opacity=Math.min(1,u*8,(1-u)*8)*.95;crosser.s.material.rotation=reduced?0:Math.sin(t*.001)*.25;}
/* eclipse: planet light dims briefly, ring glow around the body */
const sunLight=scene.children.find(o=>o.isDirectionalLight);
const ringGlow=additiveSprite(ringTex,'#ffd98a',0);ringGlow.visible=false;root.add(ringGlow);
const ecl={active:false,t0:0,base:0,lunar:false,next:0,str:.65};
/* strength by kind: penumbral eclipses are hard to notice even on Earth, partial ones are mild */
const eclStr=kind=>/penumbral/.test(kind||'')?.12:/partial/.test(kind||'')?.3:.65;
function eclipseFx(lunar,kind){if(ecl.active)return;ecl.active=true;ecl.t0=nowT;ecl.lunar=!!lunar;ecl.str=kind?eclStr(kind):.65;ecl.base=sunLight?sunLight.intensity:0;ringGlow.material.color.set(lunar?'#ffb39a':'#ffe3a0');ringGlow.visible=ecl.str>.2;}
const _pw=new T.Vector3();
function updateEclipse(t){if(!ecl.active){if(ecl.next&&t>ecl.next&&cal&&cal.eclipse){ecl.next=t+600000;eclipseFx(/lunar/.test(cal.eclipse.kind),cal.eclipse.kind);}return;}const u=(t-ecl.t0)/7000;
 if(u>=1){ecl.active=false;ringGlow.visible=false;if(sunLight)sunLight.intensity=ecl.base;return;}const k=Math.pow(Math.sin(Math.PI*u),.8);
 /* how big the planet looks: a far, few-pixel planet gets a readable ring and the ship is not dimmed for no visible reason */
 const p=S.planet;p.getWorldPosition(_pw);const dist=Math.max(1e-3,_pw.distanceTo(camera.position)),wpp=2*dist*Math.tan(camera.fov*Math.PI/360)/Math.max(1,vh),pxR=7*p.scale.x/wpp,vis=Math.max(0,Math.min(1,(pxR-8)/40));
 if(sunLight)sunLight.intensity=ecl.base*(1-ecl.str*vis*k);
 ringGlow.position.copy(_pw);const s=Math.max(7*p.scale.x*2*1.55,64*wpp);ringGlow.scale.set(s,s,1);ringGlow.material.opacity=.85*k*ecl.str/.65;}
const ECL_KO={'total-solar':'개기일식','annular-solar':'금환일식','partial-solar':'부분일식','total-lunar':'개기월식','partial-lunar':'부분월식','penumbral-lunar':'반영월식'};
/* season tint: gentle lerp of the scene background */
const bgBase=scene.background&&scene.background.isColor?scene.background.clone():null;
const TINT={'summer-solstice':'#3a2a2a','winter-solstice':'#1c2350','spring-equinox':'#1f3a36','autumn-equinox':'#3a2c22','perihelion':'#33282a','aphelion':'#1f2a40'};
function applyTint(id){if(!bgBase||!scene.background||!scene.background.isColor)return;scene.background.copy(bgBase);if(id&&TINT[id])scene.background.lerp(new T.Color(TINT[id]),.35);}
const fmtMd=md=>{const p=String(md||'').split('-');return p.length===2?`${+p[0]}월 ${+p[1]}일`:'';};
function setupDay(t){readCal();const c=cal;newYearUntil=0;queue.length=0;setupLanterns('');applyTint('');crosser.next=0;ecl.next=0;if(!c)return;
 const sp=c.special||[];
 for(const d of sp){if(d.id==='new-year'){const startNY=t0=>{newYearUntil=t0+150000;nextAutoBurst=t0+3500;autoGlows=0;};
   /* auto bursts start when the greeting is actually on screen (or right away if it was already seen today) */
   if(!announce('day-new-year','🎆 새해 복 많이 받아요!','하늘을 톡 누르면 오늘 하루 내내 불꽃이 피어나요',()=>discover({cat:'event',id:'day-new-year',name:'새해 첫날',emoji:'🎆',fact:d.factKo,source:'달력'}),startNY)&&!queue.some(q=>q.key==='day-new-year'))startNY(t);}
  else if(d.id==='seollal'||d.id==='chuseok'){setupLanterns(d.id);announce('day-'+d.id,d.id==='seollal'?'🏮 설날이에요! 소원 등불이 둥실 떠올라요':'🌕 추석이에요! 둥근 달빛 아래 등불이 떠요',d.factKo,()=>discover({cat:'event',id:'day-'+d.id,name:d.nameKo,emoji:d.id==='seollal'?'🏮':'🌕',fact:d.factKo,source:'USNO 달 위상으로 계산'}));}
  else if(TINT[d.id]){applyTint(d.id);announce('season-'+d.id,`${d.id.includes('solstice')?'☀️':d.id.includes('equinox')?'🌗':'🌍'} 오늘은 ${d.nameKo}${cop(d.nameKo)}`,d.factKo,()=>discover({cat:'event',id:'season-'+d.id,name:d.nameKo,emoji:'🌗',fact:d.factKo,source:'USNO'}));}
  else if(d.id==='christmas'){announce('day-christmas','🎄 메리 크리스마스!',d.factKo,()=>discover({cat:'event',id:'day-christmas',name:'크리스마스',emoji:'🎄',fact:d.factKo,source:'달력'}));}}
 const sh=c.showers&&c.showers[0];if(sh&&sh.shower){const s=sh.shower;announce('shower-'+s.id,`🌠 오늘은 ${s.nameKo}가 내리는 날이에요 (${sh.daysFromPeak===0?'오늘이 극대!':'극대 '+fmtMd(s.peak)})`,'지구 하늘에서는 별똥별이 평소보다 자주, 복사점 쪽에서 흩어져 와요 (화면 속 별똥별은 연출)',()=>discover({cat:'event',id:'shower-'+s.id,name:s.nameKo,emoji:'🌠',fact:`${s.factKo} 어미 천체: ${s.parentKo}. 극대 ${fmtMd(s.peak)}, ZHR 약 ${s.zhr}.`,source:'IMO 유성우 달력 2027'}));}
 if(c.spaceDay){const d=c.spaceDay;if(!crosser.s){crosser.s=additiveSprite(null,'#ffffff',0);crosser.s.material.blending=T.NormalBlending;crosser.s.visible=false;root.add(crosser.s);}
  if(crosser.s.material.map)crosser.s.material.map.dispose();crosser.s.material.map=iconTex(themeFor(d));crosser.s.material.needsUpdate=true;crosser.next=t+20000;
  const key='space-'+(d.mdKst||d.md)+'-'+d.year;announce(key,`🛰 오늘은 ${d.nameKo}${d.mdEnd?cop(d.nameKo):` ${d.yearsAgo}주년이에요`}`,d.factKo,()=>{discover({cat:'event',id:key,name:d.nameKo,emoji:'🛰',fact:d.factKo,source:'Wikipedia'});crosser.next=nowT+2500;});}
 if(c.eclipse){const e=c.eclipse,ko=ECL_KO[e.kind]||'식',lunar=/lunar/.test(e.kind);ecl.next=t+30000;announce('eclipse-'+e.date,`${lunar?'🌕':'🌘'} 오늘은 ${ko}이 일어나는 날이에요`,`${e.factKo||''}${e.whereKo?' · 볼 수 있는 곳: '+e.whereKo:''} (화면 효과는 연출)`,()=>{discover({cat:'event',id:'eclipse-'+e.date,name:`${e.date.slice(0,4)}년 ${ko}`,emoji:lunar?'🌕':'🌘',fact:e.factKo||'',source:'NASA GSFC (Fred Espenak)'});ecl.next=nowT+1500;});}}

/* ---------- 4. moon phase caption ---------- */
const MOON_EMOJI={'삭':'🌑','초승달':'🌒','상현달':'🌓','차가는 달':'🌔','보름달':'🌕','기우는 달':'🌖','하현달':'🌗','그믐달':'🌘'};
function moonInfo(){try{const m=CAL.moonPhase(dateOverride||new Date());return{...m,emoji:MOON_EMOJI[m.nameKo]||'🌙',percent:Math.round(m.illum0to1*100)};}catch(e){return null;}}
function moonCaption(where,x,y){const m=moonInfo();if(!m)return;showCap(where==='earth'?`🌍 지구에서 올려다본 오늘의 달: ${m.emoji} ${m.nameKo} · ${m.percent}% 밝아요`:`${m.emoji} 오늘의 달은 ${m.nameKo}${cop(m.nameKo)} · 지구에서 보면 ${m.percent}% 밝아요 (달 나이 ${m.age}일)`,x,y);}

/* ---------- 5. ambient: dust sparkles, warp streaks, aurora, comet ---------- */
/* calm screen: only a few very faint motes on desktop, none on phones */
const DN=PHONE?1:12,dPos=new Float32Array(DN*3),dSeed=new Float32Array(DN);for(let i=0;i<DN;i++){dPos.set([rand(-8,8),rand(-5,5),rand(-12,5)],i*3);dSeed[i]=Math.random();}
const dGeo=new T.BufferGeometry();dGeo.setAttribute('position',new T.BufferAttribute(dPos,3));dGeo.setAttribute('seed',new T.BufferAttribute(dSeed,1));
const dMat=new T.ShaderMaterial({uniforms:{ratio:RATIO,uTime:{value:0},uTw:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:'attribute float seed;uniform float ratio;uniform float uTime;uniform float uTw;varying float vA;varying vec3 vC;void main(){vec3 p=position+vec3(sin(uTime*.21+seed*6.3)*.5,sin(uTime*.16+seed*3.1)*.35,cos(uTime*.18+seed*5.2)*.5);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;float tw=mix(1.0,.35+.65*pow(.5+.5*sin(uTime*1.1+seed*40.0),3.0),uTw);vA=tw*.2;vC=mix(vec3(1.0,.86,.93),vec3(.8,.9,1.0),seed);gl_PointSize=(2.2+seed*2.0)*ratio*(14.0/max(1.0,-mv.z))*(.6+.4*tw);}',
 fragmentShader:'varying float vA;varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float core=smoothstep(.5,.0,d);float cr=max(smoothstep(.06,.0,abs(q.x))*smoothstep(.5,.0,abs(q.y)),smoothstep(.06,.0,abs(q.y))*smoothstep(.5,.0,abs(q.x)));float a=(core*core*.8+cr*.5)*vA;if(a<.01)discard;gl_FragColor=vec4(vC,a);}'});
const dust=new T.Points(dGeo,dMat);dust.frustumCulled=false;dust.userData.sfx=true;dust.visible=!PHONE;root.add(dust);
const WN=PHONE?18:34,wPos=new Float32Array(WN*6),wEnd=new Float32Array(WN*2);for(let i=0;i<WN;i++){const a=rand(0,Math.PI*2),r=rand(4,15),z=rand(0,140),x=Math.cos(a)*r,y=Math.sin(a)*r*.7;wPos.set([x,y,z,x,y,z],i*6);wEnd[i*2]=0;wEnd[i*2+1]=1;}
const wGeo=new T.BufferGeometry();wGeo.setAttribute('position',new T.BufferAttribute(wPos,3));wGeo.setAttribute('endp',new T.BufferAttribute(wEnd,1));
const wMat=new T.ShaderMaterial({uniforms:{uTime:{value:0},uAlpha:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:'attribute float endp;uniform float uTime;varying float vA;varying float vE;void main(){float z=mod(position.z+uTime*55.0,140.0)-128.0;z-=(1.0-endp)*7.0;vE=endp;vA=smoothstep(-128.0,-90.0,z)*smoothstep(12.0,-6.0,z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,position.y,z,1.0);}',
 fragmentShader:'uniform float uAlpha;varying float vA;varying float vE;void main(){gl_FragColor=vec4(mix(vec3(.75,.7,1.0),vec3(1.0),vE),vA*vE*uAlpha*.8);}'});
const warp=new T.LineSegments(wGeo,wMat);warp.frustumCulled=false;warp.visible=false;warp.userData.sfx=true;root.add(warp);let warpA=0;
/* aurora curtains (artistic; aurorae are real at all three planets) */
const auroraMat=new T.ShaderMaterial({uniforms:{uTime:{value:0},uLow:{value:new T.Color('#7dffc4')},uHigh:{value:new T.Color('#ff9ad5')},uAlpha:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform float uTime;uniform vec3 uLow;uniform vec3 uHigh;uniform float uAlpha;varying vec2 vUv;void main(){float x=vUv.x*6.2832;float c=(.55+.45*sin(x*5.0+uTime*.35))*(.6+.4*sin(x*11.0-uTime*.5+sin(x*3.0)));float y=vUv.y;float a=c*smoothstep(0.0,.12,y)*pow(1.0-y,1.6)*uAlpha;gl_FragColor=vec4(mix(uLow,uHigh,y*1.1),a);}'});
const auroraGeo=new T.CylinderGeometry(2.75,2.2,1.9,48,1,true);
const aurora=new T.Group();aurora.userData.sfx=true;aurora.visible=false;
for(const sgn of [1,-1]){const m=new T.Mesh(auroraGeo,auroraMat);m.position.y=sgn*(7*Math.sin(72*Math.PI/180)+.75);if(sgn<0)m.rotation.x=Math.PI;m.userData.sfx=true;m.userData.sfxPick='aurora';aurora.add(m);}
S.planet.add(aurora);let auroraA=0;
const AURORA_COL={earth:['#7dffc4','#ff9ad5'],jupiter:['#c7a6ff','#ff9ad5'],saturn:['#b8a6ff','#ffb3e0']};
/* comet: rare, tail points away from the Sun */
const comet={tail:makeQuad(.7),head:additiveSprite(sparkleTex,'#dff4ff',0),active:false,t0:0,dur:70000,P:new T.Vector3(),D:new T.Vector3(),H:new T.Vector3(),Tl:new T.Vector3(),L:0,told:false};
comet.tail.material.uniforms.uColor.value.set('#bfe6ff');comet.head.visible=false;root.add(comet.head);
const COMETS=(window.SMALL_BODIES||[]).filter(b=>b&&b.kind==='comet'&&typeof b.factKo==='string'&&typeof b.nameKo==='string');
function spawnComet(t){if(comet.active)return false;const side=Math.random()<.5?-1:1;
 /* start in open sky below the top HUD rows and away from the phone's right button column, drifting mostly sideways */
 const y0=PHONE?rand(-.15,.15):rand(-.05,.25);dirFromNdc(comet.P,PHONE?side*rand(.1,.4):side*rand(.45,.75),y0);dirFromNdc(_a,-side*.6,y0+rand(-.05,.1));comet.D.copy(_a).addScaledVector(comet.P,-comet.P.dot(_a)).normalize();
 comet.L=camera.fov*Math.PI/180*(PHONE?.55:.7);comet.dur=reduced?30000:70000;comet.t0=t;comet.active=true;comet.told=false;comet.tail.visible=comet.head.visible=true;save.nextComet=Date.now()+rand(2.5,4)*3600000;persist();return true;}
function updateComet(t){if(!comet.active)return;const u=(t-comet.t0)/comet.dur;if(u>=1){comet.active=false;comet.tail.visible=comet.head.visible=false;return;}
 const cp=camera.position,pa=pxAngle()*RS,ang=reduced?comet.L*.5:comet.L*u,alpha=Math.min(1,u*10,(1-u)*10);arcDir(comet.H,comet.P,comet.D,ang);
 _b.copy(antiSunDir).addScaledVector(comet.H,-comet.H.dot(antiSunDir));if(_b.lengthSq()<1e-6)_b.copy(comet.D).negate();_b.normalize();
 const tailAng=camera.fov*Math.PI/180*(PHONE?.16:.12);comet.Tl.copy(comet.H).multiplyScalar(Math.cos(tailAng)).addScaledVector(_b,Math.sin(tailAng)).multiplyScalar(RS).add(cp);comet.H.multiplyScalar(RS).add(cp);
 writeQuad(comet.tail,comet.Tl,comet.H,pa*9,pa*2.5);comet.tail.material.uniforms.uAlpha.value=alpha*.75;comet.head.position.copy(comet.H);const s=pa*(PHONE?30:26);comet.head.scale.set(s,s,1);comet.head.material.opacity=alpha;}
let cometIdx=Math.floor(Math.random()*Math.max(1,COMETS.length));
function tellComet(x,y){comet.told=true;const c=COMETS.length?COMETS[cometIdx++%COMETS.length]:null;
 showNote('☄️ 저 멀리 혜성이 지나가요 (연출)',`혜성 꼬리는 늘 태양 반대쪽을 향해요.${c?` · ${c.nameKo}: ${c.factKo}`:''}`);
 discover({cat:'event',id:'comet-pass',name:'혜성 스쳐보기',emoji:'☄️',fact:'혜성 꼬리는 햇빛과 태양풍에 밀려 늘 태양 반대쪽을 향해요.',source:'JPL SBDB · 별 사이의 일기'});burst(x,y,{small:true});}

/* ---------- taps ---------- */
const ray=new T.Raycaster(),ndc=new T.Vector2();ray.layers.enableAll();
const visibleChain=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
let down=null,lastSnap=null;
canvas.addEventListener('pointerdown',e=>{down=e.isPrimary?{x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId}:null;},{passive:true});
canvas.addEventListener('pointercancel',()=>{down=null;});
canvas.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||d.id!==e.pointerId||(e.pointerType==='mouse'&&e.button!==0)||e.flagHit)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7||performance.now()-d.t>700)return;if(S.isOverview)return;try{onTap(e);}catch(err){console.error(err);}});
function onTap(e){const x=e.clientX,y=e.clientY,tol=PHONE?48:36;
 for(const st of stars){if(!st.active||st.wished)continue;const a=toScreen(st.Tl),b=toScreen(st.H);if(b.ok&&segDist(x,y,a.x,a.y,b.x,b.y)<tol){e.sfxHit=true;wish(st,b.x,b.y);return;}}
 if(comet.active){const a=toScreen(comet.Tl),b=toScreen(comet.H);if(b.ok&&segDist(x,y,a.x,a.y,b.x,b.y)<tol*1.2){e.sfxHit=true;tellComet(x,y);return;}}
 const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);
 const targets=scene.children.filter(o=>o!==root&&o.name!=='deepsky'&&!o.isPoints&&!o.isLight&&o.visible); /* deepsky (Milky Way sphere + sprites) handles its own taps */const hits=ray.intersectObjects(targets,true);
 const hit=hits.find(h=>h.object.isMesh&&visibleChain(h.object)&&(!h.object.userData.sfx||h.object.userData.sfxPick));
 const snap=lastSnap;
 if(hit){const o=hit.object;for(let p=o;p;p=p.parent)if(p.userData&&p.userData.pick)return; /* friends/visitors/moons/exoplanets own this tap */
  if(o.userData.sfxPick==='aurora'){e.sfxHit=true;showCap('🌌 극지방 오로라예요 · 태양에서 날아온 알갱이가 대기와 부딪혀 빛나요 (모양과 색은 연출)',x,y);return;}
  if(snap){let inDep=false;for(let p=o;p;p=p.parent)if(p===S.departureEarth){inDep=true;break;}
   const id=inDep?snap.route.origin:(o===S.planet?snap.destination.id:'');if(id==='moon'||id==='earth'){e.sfxHit=true;moonCaption(id,x,y);}}
  return;}
 if(newYearActive()){try{if(window.DeepSky?.hitTest?.(x,y,e.pointerType!=='mouse'))return;}catch(err){} /* a star / deep-sky card tap wins */
  setTimeout(()=>{if(e.flagHit)return;e.flagHit=true;burst(x,y);},0);}} /* no sync sfxHit: deepsky's deferred card check runs first and sets flagHit if it opens a card */
const newYearActive=()=>!!(cal&&(cal.special||[]).some(d=>d.id==='new-year'));

/* ---------- per-frame hook ---------- */
let lastT=0,lastDayCheck=0,started=false,warmed=false,wasExploring=false;
/* compile every program in the scene once, early (renderer.compile walks all objects, visible or not), so the first
   shooting star / firework / aurora / comet tail does not link its shader mid-session. compileAsync uses
   KHR_parallel_shader_compile when available. */
function warmShaders(){try{const r=S.renderer;if(r.compileAsync)r.compileAsync(scene,camera).catch(()=>{});else r.compile(scene,camera);}catch(e){console.error(e);}}
S.hooks.push(function(t,s,info){if(document.hidden)return;nowT=t;lastSnap=s;const dt=lastT?Math.min(.1,(t-lastT)/1000):0;lastT=t;
 if(!warmed&&started&&t-sessionStart>1200){warmed=true;warmShaders();}
 if(!started){started=true;sessionStart=t;scheduleStar(t);nextStar=Math.min(nextStar,t+rand(9000,16000));setupDay(t);if(!save.nextComet){save.nextComet=Date.now()+8*60000;persist();}}
 if(t-lastDayCheck>60000){lastDayCheck=t;const k=CAL&&CAL.today?(()=>{try{return CAL.today(dateOverride||new Date()).dateKst;}catch(e){return calDay;}})():'';if(k&&k!==calDay)setupDay(t);}
 const overview=!!info.isOverview;root.visible=!overview;
 if(overview&&cap.classList.contains('sfx-show')){clearTimeout(capTimer);cap.classList.remove('sfx-show');} /* the 3D caption does not belong on the route map */
 const exploring=document.body.classList.contains('exploring');if(exploring!==wasExploring){wasExploring=exploring;if(note.classList.contains('sfx-show'))setTimeout(()=>{try{if(note.classList.contains('sfx-show'))placeNote();}catch(e){console.error(e);}},380);} /* after the explorer's .3s rise animation */
 if(queue.length&&t>noteFree&&t-sessionStart>4500&&!panelOpen()){const q=queue.shift();save.seen[q.key]=q.day;persist();showNote(q.main,q.sub);if(q.onShow)try{q.onShow(t);}catch(e){console.error(e);}noteFree=t+(q.sub?12500:10000);if(q.after)setTimeout(()=>{try{q.after();}catch(e){console.error(e);}},q.sub?8400:6400); /* Codex toast after the card, so the two never overlap */}
 updateRotation(t,s);
 /* aurora */
 const dest=s.destination&&s.destination.id,wantAur=!overview&&!!AURORA_COL[dest]&&info.p>=.985;auroraA+=((wantAur?1:0)-auroraA)*Math.min(1,dt*1.5);aurora.visible=auroraA>.01;
 if(aurora.visible){const col=AURORA_COL[dest]||AURORA_COL.earth;auroraMat.uniforms.uLow.value.set(col[0]);auroraMat.uniforms.uHigh.value.set(col[1]);auroraMat.uniforms.uAlpha.value=auroraA*.8;auroraMat.uniforms.uTime.value=reduced?0:t/1000;}
 if(overview){if(ecl.active)updateEclipse(t);return;}
 /* dust & warp */
 dMat.uniforms.uTime.value=reduced?t/5000:t/1000;dMat.uniforms.uTw.value=reduced?0:1;dust.position.set(S.ship.position.x,S.ship.position.y+1,S.ship.position.z-2);
 const moving=s.phase==='sailing'||s.preview,wantWarp=!reduced&&s.route&&s.route.kind==='stellar'&&moving;warpA+=((wantWarp?1:0)-warpA)*Math.min(1,dt*1.2);warp.visible=warpA>.01;if(warp.visible){wMat.uniforms.uTime.value=t/1000;wMat.uniforms.uAlpha.value=warpA;warp.position.set(0,S.ship.position.y+1,S.ship.position.z);}
 /* shooting stars */
 if(t>nextStar){spawnStar(t);scheduleStar(t);}updateStars(t);
 /* new year auto bursts for the first minutes */
 if(newYearUntil&&t<newYearUntil&&t>nextAutoBurst){if(reduced){if(autoGlows<3){burst();autoGlows++;}nextAutoBurst=t+12000;}else{burst();nextAutoBurst=t+(PHONE?rand(7000,11000):rand(5000,9000));}}
 updateFireworks(t);updateLanterns(t,dt);updateCrosser(t);updateEclipse(t);
 if(!comet.active&&save.nextComet&&Date.now()>save.nextComet&&t-sessionStart>90000)spawnComet(t);updateComet(t);
});

/* ---------- public API ---------- */
window.SpaceFX={
 burst:(x,y)=>burst(x,y),
 shootingStar:(opts)=>spawnStar(nowT||performance.now(),opts),
 comet:()=>spawnComet(nowT||performance.now()),
 eclipse:(lunar)=>eclipseFx(lunar),
 moon:moonInfo,
 get today(){return cal;},
 get wishes(){return save.wishes;},
 active:true,
 get starActive(){return stars.some(x=>x.active);},
 qaStars:QA?()=>stars.filter(x=>x.active).map(x=>toScreen(x.H)):undefined,
 setDate:QA?(ymd)=>{if(ymd!==null&&!(typeof ymd==='string'&&YMD.test(ymd)))return false;dateOverride=ymd;if(ymd)for(const k of Object.keys(save.seen))if(save.seen[k]===ymd)delete save.seen[k];setupDay(nowT||performance.now());return cal&&cal.dateKst;}:undefined
};
})();

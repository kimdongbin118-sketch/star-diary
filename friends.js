/* 별 사이의 친구들 — original characters & cozy interactions (all designs are this project's own).
 * Saved under a separate key so the diary save (star-diary-v1) is never touched.
 * v2: polished models, idle life (breathing, blinks, looking at the camera, small idle actions),
 *     expressions (normal/happy/surprised/sleepy/love), per-character tap reactions, context dialogue. */
(function(){
'use strict';
const S=window.Space;if(!S)return;
const {T,camera,canvas,foreground,world,planet,ship,shipHead,departureEarth,toon,outline,starGeo}=S;
const $=id=>document.getElementById(id);
const FKEY=(typeof KEY==='string'&&KEY.includes('qa'))?'star-diary-friends-v1-qa':'star-diary-friends-v1';
const today=()=>new Date().toLocaleDateString('sv-SE');
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp01=x=>x<0?0:x>1?1:x,TAU=Math.PI*2;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,A=reduced?.25:1;
// v3 fields (all optional, old saves load as-is): req (friends' small requests, max 3), reqNext/reqDone, bdays (last birthday party per friend), album (pair moments seen)
// v4: ext = small saves of other modules (ext.visitors from visitors.js) so they ride along with export/import; each module re-validates its own part
const blankSave=()=>({version:1,stardust:0,hearts:{},met:{},talked:{},items:[],paint:'peach',owned:['peach'],wishes:0,lastLetter:'',letters:0,req:[],reqNext:0,reqDone:0,bdays:{},album:[],ext:{},jar:0});
// 별사탕: 한 번에 하나만, 가끔 콩알호 곁으로 살며시 떠와요. 5개 모으면 별가루 병이 가득 차 보너스.
const JAR_FULL=5,CANDY_NEED=2;
let save=blankSave();
// Saved data is untrusted: copy only known fields with checked types/ranges.
function cleanSave(v){const o=blankSave();if(!v||typeof v!=='object'||v.version!==1)return o;const int=(x,max)=>Number.isFinite(x)?Math.max(0,Math.min(max,Math.floor(x))):0,ID=/^[a-z][a-z0-9-]{0,31}$/,DATE=/^\d{4}-\d{2}-\d{2}$/;
 const WHO=['momo','tori','pengpeng','gureum','mallang','kongi'],KINDS=['journal','voyage','moon','codex','candy','wish','hello'],used=new Set();
 const now=Date.now();o.reqNext=int(v.reqNext,8.64e15);if(o.reqNext>now+3600000)o.reqNext=now+8*60000;o.reqDone=int(v.reqDone,1e7);
 if(v.ext&&typeof v.ext==='object'&&!Array.isArray(v.ext)){const x=v.ext.visitors;try{if(x&&typeof x==='object'&&!Array.isArray(x)&&JSON.stringify(x).length<20000)o.ext.visitors=x;}catch(e){}}
 const own=(obj,k)=>!!obj&&typeof obj==='object'&&Object.prototype.hasOwnProperty.call(obj,k),argOk=r=>r.kind==='voyage'?typeof r.arg==='string'&&typeof Astro!=='undefined'&&own(Astro.names,r.arg)&&typeof Astro.names[r.arg]==='string':r.kind==='hello'?WHO.includes(r.arg):true;
 if(v.bdays&&typeof v.bdays==='object'&&!Array.isArray(v.bdays))for(const [id,d] of Object.entries(v.bdays).slice(0,64))if(ID.test(id)&&typeof d==='string'&&DATE.test(d))o.bdays[id]=d;
 o.album=Array.isArray(v.album)?[...new Set(v.album.filter(y=>typeof y==='string'&&ID.test(y)))].slice(0,200):[];
 o.req=(Array.isArray(v.req)?v.req:[]).filter(r=>r&&typeof r==='object'&&WHO.includes(r.who)&&KINDS.includes(r.kind)&&argOk(r)&&!used.has(r.who)&&used.add(r.who)).slice(0,3).map(r=>{const need=r.kind==='candy'?Math.min(CANDY_NEED,Math.max(1,int(r.need,20))):Math.max(1,int(r.need,20));return{who:r.who,kind:r.kind,arg:(r.kind==='voyage'||r.kind==='hello')?r.arg:'',need,prog:Math.min(need,int(r.prog,20)),base:int(r.base,1e6),at:Math.min(now,int(r.at,8.64e15)),until:Math.min(int(r.until,8.64e15)||now+2*864e5,now+3*864e5),done:r.done===true};});
 o.stardust=int(v.stardust,1e7);o.jar=Math.min(JAR_FULL-1,int(v.jar,1e3));o.wishes=int(v.wishes,1e7);o.letters=int(v.letters,1e7);
 for(const k of ['hearts','met','talked'])if(v[k]&&typeof v[k]==='object'&&!Array.isArray(v[k]))for(const [id,val] of Object.entries(v[k]).slice(0,64)){if(!ID.test(id))continue;if(k==='hearts')o.hearts[id]=int(val,10);else if(typeof val==='string'&&DATE.test(val))o[k][id]=val;}
 const ids=x=>Array.isArray(x)?[...new Set(x.filter(y=>typeof y==='string'&&ID.test(y)))]:[];const seen=new Set();
 // gifts are stored as {id,at,from}; very old saves may hold plain id strings
 o.items=(Array.isArray(v.items)?v.items:[]).map(y=>typeof y==='string'?{id:y,at:0,from:''}:y).filter(y=>y&&typeof y==='object'&&typeof y.id==='string'&&ID.test(y.id)&&!seen.has(y.id)&&seen.add(y.id)).slice(0,200).map(y=>({id:y.id,at:int(y.at,8.64e15),from:typeof y.from==='string'&&ID.test(y.from)?y.from:''}));o.owned=[...new Set(['peach',...ids(v.owned)])].slice(0,20);
 o.paint=typeof v.paint==='string'&&o.owned.includes(v.paint)?v.paint:'peach';o.lastLetter=typeof v.lastLetter==='string'&&DATE.test(v.lastLetter)?v.lastLetter:'';return o;}
// Unreadable or rejected save (bad JSON, not an object, unknown version): keep the original text as FKEY-corrupt first (same rule as app.js).
// If no copy can be kept, the original is left untouched and friends saves are blocked (storeBroken) so nothing is overwritten.
let storeBroken=false,recovered=false;
(function loadSave(){let raw=null;try{raw=localStorage.getItem(FKEY);}catch(e){storeBroken=true;return;}if(!raw)return;
 let v=null;try{v=JSON.parse(raw);}catch(e){v=null;}
 if(v&&typeof v==='object'&&!Array.isArray(v)&&v.version===1){try{save=cleanSave(v);return;}catch(e){}}
 const BK=`${FKEY}-corrupt`;let kept=false;try{const old=localStorage.getItem(BK);if(old===raw)kept=true;else if(old===null){localStorage.setItem(BK,raw);kept=localStorage.getItem(BK)===raw;}}catch(e){}
 save=blankSave();if(kept)recovered=true;else storeBroken=true;})();
function persist(){if(!storeBroken){try{localStorage.setItem(FKEY,JSON.stringify(save));}catch(e){}}updateDust();}
const heartsOf=id=>save.hearts[id]||0;

/* ---------- tiny modelling helpers ---------- */
function P(geo,mat,pos,parent,ink=1.07){const m=new T.Mesh(geo,mat);m.position.set(...pos);parent.add(m);if(ink)outline(m,ink);return m;}
const sph=(r,w=24,h=18)=>new T.SphereGeometry(r,w,h);
const inkDot=new T.MeshBasicMaterial({color:'#2b2140'}),shine=new T.MeshBasicMaterial({color:'#ffffff'}),blushBase=new T.MeshBasicMaterial({color:'#ff9fb8',transparent:true,opacity:.7,depthWrite:false});
function cheeks(g,y,z,gap,r=.07){const mat=blushBase.clone();for(const x of [-gap,gap]){const c=P(sph(r,12,8),mat,[x,y,z],g,0);c.scale.set(1,.55,.3);}return mat;}
/* An eye = round dot with two highlights + hidden "^" (happy) and "‿" (sleepy) arcs, swapped by the expression system. */
function eye(parent,pos,r,mat,o={}){const g=new T.Group();g.position.set(...pos);if(o.ry)g.rotation.y=o.ry;parent.add(g);
 const bs=o.scale||[1,1,.6],dot=new T.Mesh(sph(r,14,10),mat);dot.scale.set(...bs);dot.userData.bs=bs;g.add(dot);
 if(o.shine!==false){const a=new T.Mesh(sph(r*.36,8,6),shine);a.position.set(r*.32,r*.34,r*.78);dot.add(a);const b=new T.Mesh(sph(r*.17,6,5),shine);b.position.set(-r*.3,-r*.32,r*.82);dot.add(b);}
 const am=o.arcMat||mat,arc=new T.TorusGeometry(r*.85,r*.27,6,14,Math.PI);
 const happy=new T.Mesh(arc,am);happy.position.set(0,-r*.25,r*.3);happy.visible=false;happy.userData.alt=true;g.add(happy);
 const closed=new T.Mesh(arc,am);closed.rotation.z=Math.PI;closed.position.set(0,r*.15,r*.3);closed.scale.y=.6;closed.visible=false;closed.userData.alt=true;g.add(closed);
 return{dot,happy,closed,bs};}
function mouth(parent,pos,r,mat=inkDot,ry=0){const g=new T.Group();g.position.set(...pos);g.rotation.y=ry;parent.add(g);const smile=new T.Mesh(new T.TorusGeometry(r,r*.28,6,14,Math.PI),mat);smile.rotation.z=Math.PI;g.add(smile);const o=new T.Mesh(sph(r*.75,12,8),mat);o.scale.set(.9,1.1,.4);o.visible=false;o.userData.alt=true;g.add(o);return{smile,o};}
function face(eyes,m,blush){return{eyes,mouth:m,blush,mood:'',blinkT:rand(600,4000),blinking:false};}
function glowCanvas(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),a=x.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'rgba(255,255,255,.9)');a.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=a;x.fillRect(0,0,64,64);return c;}
const glowTex=new T.CanvasTexture(glowCanvas());
/* sleepy "z z" sprite (shared texture/material, one sprite per sleeper) */
const zzMat=new T.SpriteMaterial({map:new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.font='bold 30px sans-serif';g.textAlign='center';g.lineWidth=6;g.strokeStyle='#3b2b4f';g.fillStyle='#ffffff';g.strokeText('z',22,48);g.fillText('z',22,48);g.font='bold 20px sans-serif';g.strokeText('z',46,24);g.fillText('z',46,24);return c;})()),transparent:true,depthWrite:false,opacity:.9});
function zz(parent,pos,size){const s=new T.Sprite(zzMat);s.position.set(...pos);s.scale.setScalar(size);s.visible=false;s.userData.alt=true;s.userData.base=pos[1];s.userData.size=size;parent.add(s);return s;}

/* ---------- characters ---------- */
const CAST={
 momo:{name:'모모',kind:'꼬마 우주인',home:'콩알호 조종석',color:'#ffb3a1',
  items:[['momo-badge','🎖️','모모의 별 배지'],['momo-photo','📷','콩알호 기념사진'],['momo-cocoa','☕','별빛 코코아'],['momo-cake','🎂','별빛 생일 케이크']]},
 tori:{name:'토리',kind:'노래하는 도우미 로봇',home:'콩알호 주변',color:'#9fe3c9',
  items:[['tori-bolt','🔩','반짝 나사'],['tori-chip','💾','토리의 노래 칩'],['tori-battery','🔋','꼬마 배터리'],['tori-cake','🧁','나사 컵케이크']]},
 pengpeng:{name:'펭펭',kind:'우주 펭귄 우체부',home:'지구 근처 · 하루 한 번 편지 배달',color:'#8fb4ff',
  items:[['peng-letter','✉️','첫 번째 편지'],['peng-box','📮','미니 우체통'],['peng-scarf','🧣','털목도리'],['peng-cake','🍰','편지 봉투 케이크']]},
 gureum:{name:'구름이',kind:'별바다 고래',home:'가끔 우주를 지나가요',color:'#a9d8ff',
  items:[['whale-shell','🐚','우주 소라'],['whale-song','🎵','고래 노래 악보'],['whale-cloud','☁️','구름 한 조각'],['whale-cake','🎂','구름 솜사탕 케이크']]},
 mallang:{name:'말랑이네',kind:'화성 젤리 외계인 가족',home:'화성에 가까워지면',color:'#b8f08a',
  items:[['jelly-drop','🫧','말랑 젤리 방울'],['jelly-sand','🧪','화성 모래 유리병'],['jelly-candy','🍬','젤리 사탕'],['jelly-cake','🍮','말랑 젤리 케이크']]},
 kongi:{name:'콩이',kind:'작은 달의 토끼',home:'목성·별 관측 지점의 작은 달',color:'#ffd6e6',
  items:[['kongi-cake','🍡','달떡'],['kongi-carrot','🥕','별당근'],['kongi-moon','🌙','초승달 조각'],['kongi-bday-cake','🎂','달떡 케이크']]}
};
const ORDER=['momo','tori','pengpeng','gureum','mallang','kongi'];
const models={};

function buildMomo(){const g=new T.Group(),suit=toon('#fff6ea'),peach=toon('#ffb3a1'),mint=toon('#8fe0c4'),visor=new T.MeshPhongMaterial({color:'#2e2a63',shininess:150,specular:'#ffffff'}),glow=new T.MeshBasicMaterial({color:'#8ff3ff'});
 const body=new T.Group();g.add(body);
 P(new T.CapsuleGeometry(.3,.28,8,16),suit,[0,0,0],body);P(starGeo(.12,.055,.05),toon('#ffd96b',{emissive:'#ffb800',emissiveIntensity:.25}),[0,.06,.3],body,1.12);
 P(new T.TorusGeometry(.25,.06,8,24),mint,[0,.3,0],body,0).rotation.x=Math.PI/2;
 P(new T.CapsuleGeometry(.2,.25,6,12),toon('#c8b6ff'),[0,.12,-.3],body);P(sph(.06,10,8),toon('#ff8fb1'),[.1,.3,-.47],body,0);P(sph(.06,10,8),toon('#ffd96b'),[-.1,.3,-.47],body,0);
 const head=new T.Group();head.position.set(0,.66,0);head.rotation.order='YXZ';g.add(head);
 P(sph(.48,32,24),suit,[0,0,0],head);const v=P(sph(.38,32,24),visor,[0,0,.22],head,0);v.scale.set(1,.78,.76);
 P(sph(.07,10,8),shine,[-.17,.13,.5],head,0).scale.set(1.3,.7,.4);
 for(const x of [-1,1])P(new T.CylinderGeometry(.08,.08,.1,16),peach,[x*.48,0,0],head,1.1).rotation.z=Math.PI/2;
 const es=[-.12,.12].map(x=>eye(head,[x,.03,.49],.065,glow,{scale:[.8,1.25,.4],shine:false}));
 for(const e of es){const a=new T.Mesh(sph(.022,6,5),shine);a.position.set(.02,.03,.03);e.dot.add(a);}
 const blush=cheeks(head,-.14,.44,.24,.06),m=mouth(head,[0,-.11,.49],.04,glow);
 P(new T.CylinderGeometry(.02,.02,.32,8),suit,[0,.54,0],head,0);const ball=P(sph(.09),peach,[0,.72,0],head,1.15);
 const arms=[];for(const x of [-1,1]){const a=new T.Group();a.position.set(x*.33,.12,0);g.add(a);P(new T.CapsuleGeometry(.09,.2,6,10),suit,[x*.08,-.12,0],a).rotation.z=x*.5;P(sph(.1),peach,[x*.16,-.27,0],a,1.1);arms.push(a);
  P(new T.CapsuleGeometry(.1,.12,6,10),suit,[x*.14,-.42,0],g);P(sph(.12),peach,[x*.15,-.56,.04],g,1.1);}
 const sleep=zz(head,[.42,.55,0],.32);
 g.userData.faces=[face(es,m,blush)];g.userData.head=head;
 g.userData.anim=(t,st)=>{const facing=st.peek>0||st.react>0,sleepy=st.mood==='sleepy';
  const targetYaw=facing?.35:Math.PI+Math.sin(t*.0005)*.12*A;g.rotation.y+=(targetYaw-g.rotation.y)*.1;
  body.scale.y=1+Math.sin(t*(sleepy?.0016:.003))*.03*A;
  let hy=0,hp=sleepy?.28+Math.sin(t*.0016)*.06:0;
  if(facing)hy=lookYaw(head,.55,st);else hy=Math.sin(t*.0007)*.2*A;
  if(st.idle==='look'){hy+=Math.sin(st.u*TAU)*.75;hp-=.1;}
  if(st.idle==='nod')hp+=Math.sin(st.u*Math.PI)*.35;
  head.rotation.y+=(hy-head.rotation.y)*.14;head.rotation.x+=(hp-head.rotation.x)*.12;
  const waving=st.idle==='wave'||st.react>0;arms[1].rotation.z+=((waving?Math.sin(t*.02)*.7+1.7:Math.sin(t*.002)*.12)-arms[1].rotation.z)*.3;arms[0].rotation.z=-Math.sin(t*.002)*.12-(st.react>0?.5:0);
  const hop=st.react>0?Math.sin(st.ru*Math.PI)*.38*A:0;g.position.y=g.userData.baseY+Math.sin(t*.003)*.03*A+hop;
  ball.position.x=Math.sin(t*.004)*.04*A;ball.position.y=.72-hop*.15;sleepZ(sleep,t,sleepy);};
 return g;}

function toriFace(c,key){const [expr,dx]=key.split(':'),o=+dx||0;c.clearRect(0,0,128,128);c.fillStyle='#24305a';c.beginPath();c.roundRect(4,14,120,100,40);c.fill();c.strokeStyle=c.fillStyle='#8ff3ff';c.lineWidth=9;c.lineCap='round';
 const ex=[40+o,88+o],smile=(r=12)=>{c.beginPath();c.arc(64+o*.5,86,r,Math.PI*.15,Math.PI*.85);c.stroke();};
 if(expr==='blink'){for(const x of ex){c.beginPath();c.moveTo(x-11,62);c.lineTo(x+11,62);c.stroke();}smile(9);}
 else if(expr==='happy'){for(const x of ex){c.beginPath();c.arc(x,68,13,Math.PI*1.1,Math.PI*1.9);c.stroke();}smile(13);}
 else if(expr==='love'){c.fillStyle='#ff9fc4';c.font='40px sans-serif';c.textAlign='center';for(const x of ex)c.fillText('♥',x,78);c.strokeStyle='#ff9fc4';smile(13);}
 else if(expr==='surprised'){for(const x of ex){c.beginPath();c.arc(x,60,13,0,7);c.stroke();}c.beginPath();c.ellipse(64+o*.5,92,7,9,0,0,7);c.fill();}
 else if(expr==='sleepy'){c.globalAlpha=.75;for(const x of ex){c.beginPath();c.arc(x,58,11,Math.PI*.15,Math.PI*.85);c.stroke();}c.font='bold 22px sans-serif';c.fillText('z',104,40);c.globalAlpha=1;}
 else{for(const x of ex){c.beginPath();c.ellipse(x,62,9,14,0,0,7);c.fill();c.fillStyle='#ffffff';c.beginPath();c.arc(x+3,56,3.5,0,7);c.fill();c.fillStyle='#8ff3ff';}smile(9);}
 c.fillStyle='#ff9fb8';c.globalAlpha=expr==='happy'||expr==='love'?.85:.5;c.beginPath();c.ellipse(24,90,12,6,0,0,7);c.ellipse(104,90,12,6,0,0,7);c.fill();c.globalAlpha=1;}
function buildTori(){const g=new T.Group(),rig=new T.Group();rig.userData.rig=true;g.add(rig);const shell=toon('#f4fbff'),mint=toon('#8fe0c4'),bulb=toon('#ff9fc4',{emissive:'#ff7fb0',emissiveIntensity:.4});
 const c=document.createElement('canvas');c.width=c.height=128;const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let cur='';const draw=key=>{if(key===cur)return;cur=key;toriFace(c.getContext('2d'),key);tex.needsUpdate=true;};draw('normal:0');
 const body=P(sph(.5,32,24),shell,[0,0,0],rig);body.scale.set(1,1.12,.95);const screen=new T.Mesh(new T.CircleGeometry(.34,32),new T.MeshBasicMaterial({map:tex}));screen.position.set(0,.08,.495);screen.scale.y=.85;rig.add(screen);
 P(sph(.05,8,6),shine,[-.2,.36,.42],rig,0).scale.set(1.4,.8,.5);
 P(new T.TorusGeometry(.5,.06,10,40),mint,[0,-.18,0],rig,0).rotation.x=Math.PI/2;
 const bulbs=[];for(const x of [-1,1]){P(new T.CylinderGeometry(.07,.08,.1,14),mint,[x*.47,.22,0],rig,1.1).rotation.z=Math.PI/2;bulbs.push(P(sph(.065,12,8),bulb,[x*.56,.22,0],rig,1.15));}
 P(new T.CylinderGeometry(.04,.04,.22,8),mint,[0,.62,0],rig,0);const prop=new T.Group();prop.position.set(0,.74,0);rig.add(prop);for(let i=0;i<3;i++){const b=P(sph(.16,12,8),toon('#ffd96b'),[0,0,0],prop,0);b.scale.set(1.5,.15,.45);b.position.set(Math.cos(i*2.09)*.18,0,Math.sin(i*2.09)*.18);b.rotation.y=-i*2.09;}
 P(sph(.05,10,8),bulb,[0,.78,0],prop,1.15);
 const hands=[];for(const x of [-1,1]){const h=new T.Group();h.position.set(x*.5,-.02,0);rig.add(h);P(new T.CapsuleGeometry(.05,.22,6,8),mint,[x*.05,-.06,0],h,0).rotation.z=x*.6;P(sph(.09),mint,[x*.18,-.2,.02],h,1.1);hands.push(h);}
 const hover=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#8ff3ff',transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));hover.position.y=-.72;hover.scale.set(.9,.45,1);rig.add(hover);
 g.userData.faces=[face([],null,null)];g.userData.faceDraw=draw;g.userData.faceReset=()=>{cur='';draw('normal:0');};
 g.userData.anim=(t,st,dt)=>{const sleepy=st.mood==='sleepy';prop.rotation.y+=dt*(sleepy?.006:.025);
  let tilt=Math.sin(t*.0017)*.08*A;if(st.idle==='scan')tilt+=Math.sin(st.u*TAU*2)*.18;rig.rotation.z=tilt;
  const pulse=st.idle==='pulse'?.5+Math.sin(t*.025)*.5:0;bulb.emissiveIntensity=sleepy?.08:.35+Math.sin(t*.003)*.15+pulse*1.3;
  hover.material.opacity=sleepy?.3:.5+Math.sin(t*.004)*.1;
  const hop=st.react>0?Math.sin(st.ru*Math.PI)*.35:st.idle==='beep'?Math.sin(st.u*Math.PI)*.12:0;rig.position.y=hop*A-(sleepy?.08:0);
  hands[0].rotation.z=Math.sin(t*.003)*.15*A+(st.react>0?-.8:0);hands[1].rotation.z=-Math.sin(t*.003+1)*.15*A+(st.react>0?.8:0);
  const dx=st.idle==='scan'?(Math.sin(st.u*TAU*2)>.3?10:Math.sin(st.u*TAU*2)<-.3?-10:0):0;
  draw((st.blink&&(st.mood==='normal')?'blink':st.mood)+':'+dx);};
 return g;}

function buildPenguin(){const g=new T.Group(),rig=new T.Group();rig.userData.rig=true;g.add(rig);const navy=toon('#3d4f8f'),white=toon('#fffaf0'),orange=toon('#ffb35c'),red=toon('#ff7f7f'),scarfMat=toon('#8fe0c4'),yellow=toon('#ffd96b');
 const b=P(new T.CapsuleGeometry(.36,.32,8,16),navy,[0,0,0],rig);b.scale.z=.9;const belly=P(sph(.32,24,16),white,[0,-.05,.16],rig,0);belly.scale.set(.9,1.1,.6);
 const top=new T.Group();top.rotation.order='YXZ';rig.add(top);
 const es=[-.12,.12].map(x=>eye(top,[x,.32,.3],.055,inkDot));const blush=cheeks(top,.22,.3,.2,.055);
 const beak=P(new T.ConeGeometry(.07,.16,12),orange,[0,.24,.38],top,1.1);beak.rotation.x=Math.PI/2;const m=mouth(top,[0,.15,.35],.03);
 const cap=new T.Group();cap.position.set(0,.6,0);top.add(cap);P(new T.CylinderGeometry(.24,.28,.14,20),red,[0,0,0],cap);P(new T.CylinderGeometry(.16,.16,.03,16,1,false,0,Math.PI),red,[0,-.06,.2],cap,0).rotation.x=.2;P(starGeo(.05,.022,.02),yellow,[0,.02,.27],cap,0);P(sph(.045,8,6),white,[0,.09,0],cap,1.1);
 const scarf=P(new T.TorusGeometry(.32,.07,8,24),scarfMat,[0,.1,0],rig,1.08);scarf.rotation.x=Math.PI/2;const tail=P(new T.BoxGeometry(.1,.2,.04),scarfMat,[.16,-.02,.33],rig,1.12);tail.rotation.z=.25;P(new T.BoxGeometry(.1,.03,.045),yellow,[.17,-.06,.34],rig,0).rotation.z=.25;
 const wings=[];for(const x of [-1,1]){const p=new T.Group();p.position.set(x*.34,.18,0);rig.add(p);const w=P(sph(.2,14,10),navy,[x*.05,-.17,0],p);w.scale.set(.35,1,.6);wings.push(p);P(sph(.1),orange,[x*.14,-.58,.08],rig,1.1).scale.set(1,.5,1.4);}
 const bag=P(new T.BoxGeometry(.32,.26,.12),toon('#c99a6b'),[.32,-.18,.2],rig);bag.rotation.y=-.4;P(new T.BoxGeometry(.33,.08,.13),toon('#a7784f'),[.32,-.08,.2],rig,0).rotation.y=-.4;const letter=P(new T.BoxGeometry(.22,.14,.02),white,[.32,-.02,.24],rig,1.15);letter.rotation.set(0,-.4,.15);
 const flames=[];for(const x of [-1,1]){P(new T.CylinderGeometry(.08,.08,.34,12),toon('#d7dde8'),[x*.12,-.02,-.38],rig);const f=new T.Mesh(new T.ConeGeometry(.07,.28,10),new T.MeshBasicMaterial({color:'#ffcf6b',transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));f.position.set(x*.12,-.32,-.38);f.rotation.x=Math.PI;rig.add(f);flames.push(f);}
 const sleep=zz(top,[.3,.85,0],.28);
 g.userData.letter=letter;g.userData.faces=[face(es,m,blush)];g.userData.head=top;
 g.userData.anim=(t,st)=>{const sleepy=st.mood==='sleepy',capU=st.idle==='cap'?Math.sin(st.u*Math.PI):0,fl=sleepy?.004:.012;
  wings[0].rotation.z=-(.2+Math.sin(t*fl)*.25*A);wings[1].rotation.z=.2+Math.sin(t*fl)*.25*A+capU*2.3;
  cap.rotation.z=capU*Math.sin(st.u*Math.PI*3)*.25;cap.position.y=.6+capU*.04;
  flames.forEach((f,i)=>f.scale.y=1+Math.sin(t*.04+i*3)*.25);
  let hy=lookYaw(top,.7,st),hp=sleepy?.25:0;if(st.idle==='look')hy+=Math.sin(st.u*TAU)*.6;top.rotation.y+=(hy-top.rotation.y)*.12;top.rotation.x+=(hp-top.rotation.x)*.1;
  rig.rotation.x=st.react>0?-easeInOut(st.ru)*TAU:0;rig.position.y=st.react>0?Math.sin(st.ru*Math.PI)*.4*A:0;tail.rotation.z=.25+Math.sin(t*.005)*.12*A;sleepZ(sleep,t,sleepy);};
 return g;}

function buildWhale(){const g=new T.Group(),rig=new T.Group();rig.userData.rig=true;g.add(rig);const blue=toon('#a9d8ff'),belly=toon('#fff4e6'),deep=toon('#7fb6f0'),cloud=toon('#ffffff'),freck=toon('#ffe48a',{emissive:'#ffd24a',emissiveIntensity:.3});
 const body=P(sph(1,40,28),blue,[0,0,0],rig,1.04);body.scale.set(2.2,1.25,1.3);const bel=P(sph(.95,32,20),belly,[.15,-.32,0],rig,0);bel.scale.set(1.9,.8,1.15);
 for(const [x,y,z] of [[.2,1.2,.25],[-.3,1.18,-.2],[.7,1.12,-.1],[-.8,1.08,.25]])P(sph(.06,8,6),freck,[x,y,z],rig,0);
 const fins=[];for(const z of [-1,1]){const fin=P(sph(.5,16,12),deep,[.3,-.55,z*1.1],rig,1.05);fin.scale.set(.9,.25,.55);fin.rotation.x=z*.5;fins.push(fin);}
 const tail=new T.Group();tail.position.set(-2.3,.1,0);rig.add(tail);P(new T.CapsuleGeometry(.32,.6,6,12),blue,[-.3,0,0],tail).rotation.z=Math.PI/2;for(const z of [-1,1]){const f=P(sph(.6,16,12),deep,[-.85,.15,z*.45],tail,1.05);f.scale.set(.5,.18,.9);f.rotation.y=z*.5;}
 const puffs=new T.Group();puffs.position.set(-1.25,.3,0);tail.add(puffs);[[0,0,0,.28],[-.15,.18,.2,.22],[-.1,.12,-.22,.2]].forEach(([x,y,z,r])=>P(sph(r,14,10),cloud,[x,y,z],puffs,1.06));
 const wes=[],wb=blushBase.clone();for(const z of [-1,1]){wes.push(eye(rig,[1.62,.22,z*.97],.11,inkDot,{ry:z>0?0:Math.PI}));const ch=P(sph(.13,12,8),wb,[1.75,-.06,z*.92],rig,0);ch.scale.set(.6,.4,.3);}
 const faces=[face(wes,mouth(rig,[2.14,-.22,0],.18,inkDot,Math.PI/2),wb)];
 const puff=new T.Group();puff.position.set(.9,1.3,0);rig.add(puff);for(let i=0;i<6;i++)P(starGeo(.14,.06,.05),toon(['#ffe48a','#ffffff','#bfe9ff'][i%3]),[0,0,0],puff,0);puff.visible=false;
 g.userData.faces=faces;
 g.userData.anim=(t,st)=>{const flap=st.idle==='flap'?Math.sin(st.u*Math.PI):0;tail.rotation.y=Math.sin(t*(.0022+flap*.004))*(.35+flap*.35);puffs.rotation.x=Math.sin(t*.003)*.15;fins.forEach((f,i)=>f.rotation.z=Math.sin(t*.002+i)*.15);
  rig.rotation.z=Math.sin(t*.0011)*.06;rig.rotation.x=st.react>0?easeInOut(st.ru)*TAU:0;body.scale.y=1.25+Math.sin(t*.0015)*.03;
  const sp=st.spout>0;puff.visible=sp;if(sp){const life=st.spoutD,k=1-st.spout/life;puff.children.forEach((s,i)=>{const ph=(k*2.2+i/6)%1;s.position.set(Math.sin(i*1.7)*ph*.8,ph*(st.sing>0?2:1.3),Math.cos(i*1.7)*ph*.8);s.scale.setScalar((1-ph*.6)*(k>.85?(1-k)/.15:1));s.rotation.z=t*.003+i;});}};
 return g;}

function buildJelly(color,acc){const g=new T.Group(),mat=toon(color,{transparent:true,opacity:.92});const body=P(sph(.5,32,20),mat,[0,0,0],g);body.scale.set(1,.85,1);
 P(sph(.1,10,8),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.55,depthWrite:false}),[-.22,.24,.34],g,0).scale.set(1,.6,.5);
 const es=[-.15,.15].map(x=>eye(g,[x,.12,.42],.07,inkDot));const blush=cheeks(g,0,.43,.27,.07);const m=mouth(g,[0,-.02,.46],.06);
 for(const x of [-1,1]){P(new T.CylinderGeometry(.015,.015,.28,6),mat,[x*.16,.5,0],g,0).rotation.z=x*-.4;P(sph(.07),toon('#ffffff'),[x*.23,.64,0],g,1.12);}
 if(acc==='bow'){for(const x of [-1,1]){const b=P(new T.ConeGeometry(.09,.16,10),toon('#ff7fa8'),[.26+x*.08,.36,.16],g,1.1);b.rotation.z=x*Math.PI/2;}P(sph(.04,8,6),toon('#ff7fa8'),[.26,.36,.16],g,0);}
 if(acc==='leaf'){const l=P(sph(.1,12,8),toon('#6fd6b4'),[0,.5,0],g,1.1);l.scale.set(1.4,.25,.7);l.rotation.z=.4;}
 if(acc==='curl'){P(new T.TorusGeometry(.06,.02,6,14,Math.PI*1.5),mat,[0,.5,0],g,0);}
 return{g,face:face(es,m,blush)};}
function buildMallang(){const g=new T.Group(),jellies=[];const faces=[];
 [['#b8f08a',0,0,1.2,'leaf'],['#ffb0d0',-1.3,-.35,.85,'bow'],['#a8d8ff',1.25,-.4,.75,'curl']].forEach(([c,x,y,s,acc],i)=>{const {g:j,face:f}=buildJelly(c,acc);j.position.set(x,y,0);j.userData.baseY=y;j.userData.s=s;j.scale.setScalar(s);g.add(j);jellies.push(j);faces.push(f);});
 const sleep=zz(jellies[0],[.42,.75,0],.34);
 g.userData.faces=faces;
 g.userData.anim=(t,st)=>{const sleepy=st.mood==='sleepy';jellies.forEach((j,i)=>{let sq=Math.sin(t*(sleepy?.0015:.003)+i*2)*.05*A-(sleepy?.08:0),hop=0;
  if(st.react>0)hop=Math.sin(clamp01((st.ru-i*.2)/.55)*Math.PI);
  if(st.idle==='hop'&&st.arg===i)hop=Math.sin(st.u*Math.PI)*.8;
  if(st.idle==='squish')sq-=Math.sin(clamp01((st.u-i*.12)/.7)*TAU)*.16;
  hop*=A;const st2=hop*.18-sq,s=j.userData.s;j.scale.set(s*(1-st2*.5),s*(1+st2),s*(1-st2*.5));j.position.y=j.userData.baseY+hop*.6;});
  sleepZ(sleep,t,sleepy);};
 return g;}

function buildKongi(){const g=new T.Group(),moon=toon('#e6dcff'),white=toon('#ffffff'),pink=toon('#ffc4d8');
 P(sph(1.1,32,24),moon,[0,-1.1,0],g,1.04);for(let i=0;i<7;i++){const a=i*1.3,b=.4+i*.25;const c=P(sph(.18+(i%3)*.06,12,8),toon('#cbbcf0'),[Math.cos(a)*Math.sin(b)*1.06,-1.1+Math.cos(b)*1.06,Math.sin(a)*Math.sin(b)*1.06],g,0);c.scale.set(1,.35,1);c.lookAt(0,-1.1,0);}
 const bunny=new T.Group();bunny.userData.rig=true;g.add(bunny);P(sph(.32,24,16),white,[0,.2,0],bunny).scale.set(1,.9,.95);P(sph(.12,12,10),white,[0,.12,-.3],bunny,1.1);
 for(const x of [-1,1])P(sph(.1,10,8),white,[x*.14,-.06,.14],bunny,1.1).scale.set(1,.6,1.3);
 const head=new T.Group();head.position.set(0,.6,.05);head.rotation.order='YXZ';bunny.add(head);
 P(sph(.28,24,16),white,[0,0,0],head);const es=[-.1,.1].map(x=>eye(head,[x,.04,.25],.045,inkDot));const blush=cheeks(head,-.05,.25,.17,.05);P(sph(.03,8,6),pink,[0,-.02,.28],head,0);const m=mouth(head,[0,-.07,.265],.025);
 const ears=[];for(const x of [-1,1]){const e=new T.Group();e.position.set(x*.12,.22,-.05);head.add(e);P(new T.CapsuleGeometry(.07,.32,6,10),white,[0,.2,0],e);P(new T.CapsuleGeometry(.035,.24,6,8),pink,[0,.2,.05],e,0);ears.push(e);}
 P(new T.TorusGeometry(.05,.018,6,12),toon('#ffd96b',{emissive:'#ffb800',emissiveIntensity:.2}),[-.17,.2,.08],head,0).rotation.y=-.6;
 P(new T.CylinderGeometry(.16,.12,.2,16),toon('#c99a6b'),[.42,.05,.12],bunny);P(sph(.1,10,8),white,[.42,.15,.12],bunny,0).scale.y=.5;const pestle=P(new T.CylinderGeometry(.035,.035,.42,8),toon('#a7784f'),[.42,.38,.12],bunny,0);pestle.rotation.z=.4;
 const sleep=zz(head,[.3,.55,0],.26);
 g.userData.faces=[face(es,m,blush)];g.userData.head=head;
 g.userData.anim=(t,st)=>{const sleepy=st.mood==='sleepy',wig=st.idle==='ears'?Math.sin(st.u*Math.PI):0;
  ears.forEach((e,i)=>{const s=i?1:-1;e.rotation.z=s*-.18+Math.sin(t*(.004+wig*.03)+i*1.3)*(.1+wig*.25)*A;e.rotation.x=sleepy?-.7:0;});
  const pr=sleepy?0:st.idle==='pound'?.016:.006,pound=Math.max(0,Math.sin(t*pr));pestle.position.y=.3+pound*.15;
  let hy=lookYaw(head,.6,st),hp=sleepy?.3+Math.sin(t*.0016)*.06:0;if(st.idle==='look')hy+=Math.sin(st.u*TAU)*.6;head.rotation.y+=(hy-head.rotation.y)*.12;head.rotation.x+=(hp-head.rotation.x)*.1;
  bunny.position.y=st.react>0?Math.sin(st.ru*Math.PI)*.5*A:0;bunny.rotation.y=st.react>0?easeInOut(st.ru)*TAU:0;bunny.scale.y=1+Math.sin(t*.003)*.025*A;sleepZ(sleep,t,sleepy);};
 return g;}

/* ---------- shared animation helpers (no per-frame allocation) ---------- */
const _v=new T.Vector3();
function easeInOut(u){u=clamp01(u);return u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;}
// yaw that turns a head (built facing +z) toward the camera; 0 when the camera is behind its shoulder cone
function lookYaw(head,max,st){if(!head.parent)return 0;head.parent.worldToLocal(_v.copy(st.look||camera.position));const y=Math.atan2(_v.x-head.position.x,_v.z-head.position.z);st.inView=Math.abs(y)<1.5;return Math.abs(y)>1.5?0:Math.max(-max,Math.min(max,y));}
function sleepZ(s,t,on){s.visible=on;if(!on)return;const ph=(t*.0005)%1;s.position.y=s.userData.base+ph*.35;s.scale.setScalar(s.userData.size*(.6+ph*.6));}

/* ---------- place characters ---------- */
const momo=buildMomo();momo.scale.setScalar(.74);momo.position.set(0,.02,0);momo.userData.baseY=.02;momo.rotation.y=Math.PI;shipHead.add(momo);models.momo=momo;
const tori=buildTori();tori.scale.setScalar(.62);foreground.add(tori);models.tori=tori;
const peng=buildPenguin();peng.scale.setScalar(1.35);models.pengpeng=peng;
const whale=buildWhale();whale.visible=false;foreground.add(whale);models.gureum=whale;
const mallang=buildMallang();mallang.scale.setScalar(1.5);mallang.visible=false;world.add(mallang);models.mallang=mallang;
const kongi=buildKongi();kongi.scale.setScalar(1.05);kongi.visible=false;world.add(kongi);models.kongi=kongi;
for(const id of ORDER){models[id].userData.pick=id;}
ship.userData.pick='momo';

/* ---------- life: moods, blinks, idle actions, reactions ---------- */
// per-character state; times in ms. u/ru = 0→1 progress of the idle action / tap reaction.
const ST={};ORDER.forEach(id=>ST[id]={mood:'normal',temp:[],react:0,reactD:1,ru:0,idle:'',idleT:0,idleD:1,u:0,arg:0,next:performance.now()+rand(3000,7000),peek:0,smile:0,spout:0,spoutD:1,sing:0,blink:false,inView:true,look:null,lookV:new T.Vector3()});
const IDLE={momo:[['peek',2800],['wave',2600],['look',2400]],tori:[['pulse',2000],['beep',1200],['scan',2200]],pengpeng:[['cap',1800],['look',2200]],gureum:[['spout',2600],['flap',2000]],mallang:[['hop',900],['squish',1300],['hop',900]],kongi:[['ears',1400],['pound',2200],['look',2200]]};
const SLEEPY_IDLE={momo:[['nod',2000],['look',2600]],tori:[['pulse',2400]],pengpeng:[['cap',2000]],gureum:[['spout',2600]],mallang:[['squish',1600]],kongi:[['ears',1400]]};
const REACT_MS={momo:1100,tori:900,pengpeng:900,gureum:1800,mallang:1300,kongi:1000};
const nightNow=()=>{const h=new Date().getHours();return h>=22||h<5;};let isNight=nightNow();
function startIdle(id,name,ms,st){st.idle=name;st.idleT=st.idleD=ms;st.u=0;if(name==='peek'||name==='wave')st.peek=Math.max(st.peek,ms);if(name==='spout'){st.spout=st.spoutD=ms;}if(name==='hop')st.arg=Math.floor(Math.random()*3);if(name==='beep')setTemp(id,[['surprised',700]]);}
function setTemp(id,seq){ST[id].temp=seq.map(([m,ms])=>[m,ms]);}
function react(id,mood){const st=ST[id];st.react=st.reactD=REACT_MS[id];st.ru=0;st.idle='';st.idleT=0;if(id==='momo')st.peek=3200;
 const wake=st.mood==='sleepy'||isNight;setTemp(id,wake&&id!=='gureum'?[['surprised',650],[mood,1500]]:[[mood,1900]]);
 if(id==='gureum'){st.spout=st.spoutD=3200;st.sing=3200;}}
function updateFace(f,mood,dt,st){f.blinkT-=dt;if(f.blinkT<=0){if(f.blinking){f.blinking=false;f.blinkT=Math.random()<.15?150:rand(2200,5200);}else{f.blinking=true;f.blinkT=120;}}st.blink=f.blinking;
 if(mood!==f.mood){f.mood=mood;const arcs=mood==='happy'||mood==='love',closed=mood==='sleepy';for(const e of f.eyes){e.dot.visible=!arcs&&!closed;e.happy.visible=arcs;e.closed.visible=closed;}
  if(f.mouth){f.mouth.o.visible=mood==='surprised';f.mouth.smile.visible=mood!=='surprised';f.mouth.smile.scale.setScalar(arcs?1.35:closed?.6:1);}
  if(f.blush)f.blush.opacity=arcs?.95:closed?.45:.7;}
 const open=mood==='surprised'?1.25:1;for(const e of f.eyes){const b=e.bs;e.dot.scale.set(b[0]*open,b[1]*open*(f.blinking?.1:1),b[2]);}}
function live(id,now,dt){const st=ST[id],m=models[id];
 if(st.react>0){st.react=Math.max(0,st.react-dt);st.ru=1-st.react/st.reactD;}
 if(st.idleT>0){st.idleT=Math.max(0,st.idleT-dt);st.u=1-st.idleT/st.idleD;if(!st.idleT)st.idle='';}
 if(st.peek>0)st.peek=Math.max(0,st.peek-dt);if(st.smile>0)st.smile=Math.max(0,st.smile-dt);if(st.spout>0)st.spout=Math.max(0,st.spout-dt);if(st.sing>0)st.sing=Math.max(0,st.sing-dt);
 if(st.temp.length){st.temp[0][1]-=dt;if(st.temp[0][1]<=0)st.temp.shift();}
 const base=isNight&&id!=='gureum'?'sleepy':st.smile>0?'happy':'normal';st.mood=st.temp.length?st.temp[0][0]:base;
 if(now>st.next&&st.react<=0&&st.idleT<=0&&!reduced){const h=heartsOf(id),list=(st.mood==='sleepy'?SLEEPY_IDLE:IDLE)[id];let a=pick(list);
  if(id==='momo'&&a[0]==='look'&&Math.random()<h/14)a=list[0];startIdle(id,a[0],a[1],st);
  if(st.mood!=='sleepy'&&Math.random()<.12+h*.05)st.smile=rand(1500,2600);
  st.next=now+rand(5500,11000)*(st.mood==='sleepy'?1.6:1);}
 for(const f of m.userData.faces)updateFace(f,st.mood,dt,st);}

/* konpeito (별사탕) to collect & shooting stars to wish on */
const CANDY=['#ffd3de','#fff0b8','#cdf3e2','#e0d6ff','#cfe9ff'],candies=[];
// one small soft candy with a faint glow; it drifts in from the side, rests beside the ship, then drifts away if left alone
const candy=new T.Group();candy.visible=false;candy.userData.pick='candy';foreground.add(candy);candies.push(candy);
const candyMat=toon(CANDY[0],{emissive:CANDY[0],emissiveIntensity:.35}),candyBody=new T.Mesh(starGeo(.13,.065,.055),candyMat);outline(candyBody,1.1);candy.add(candyBody);
const candyGlowMat=new T.SpriteMaterial({map:glowTex,color:CANDY[0],transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending}),candyGlow=new T.Sprite(candyGlowMat);candyGlow.scale.setScalar(1.05);candyGlow.userData.alt=true;candy.add(candyGlow);
candy.add(new T.Mesh(new T.SphereGeometry(.75,8,6),new T.MeshBasicMaterial({visible:false}))); // bigger tap area for fingers
const CANDY_STAY=50000,candyFrom=new T.Vector3(),candyRest=new T.Vector3();
let candyT=-1,candyStart=0,candySide=1,candyNext=performance.now()+rand(45000,75000);
const candyWanted=()=>save.req.some(r=>r.kind==='candy'&&!r.done);
function candyGap(){return candyWanted()?rand(50000,80000):rand(150000,240000);} // a few minutes apart (sooner while a friend asked for candy)
function spawnCandy(now){const c=CANDY[Math.floor(Math.random()*CANDY.length)];candyMat.color.set(c);candyMat.emissive.set(c);candyGlowMat.color.set(c);candySide=Math.random()<.5?-1:1;candyT=0;candyStart=now;candy.visible=true;candy.scale.setScalar(.01);}
function stepCandy(t,now,nar){if(candyT<0){if(now>candyNext&&!document.hidden)spawnCandy(now);return;}
 const el=now-candyStart,sx=Math.max(.55,nar);candyRest.set(ship.position.x+candySide*3.4*sx,ship.position.y+1.9,ship.position.z+1.2);candyFrom.set(candyRest.x+candySide*7*sx,candyRest.y+1.2,candyRest.z-2);
 let k,sc;if(el<CANDY_STAY){k=reduced?1:easeInOut(Math.min(1,el/6000));sc=Math.min(1,el/(reduced?800:2500));candy.position.lerpVectors(candyFrom,candyRest,k);}
 else{const u=Math.min(1,(el-CANDY_STAY)/5000);sc=1-u;candy.position.lerpVectors(candyRest,candyFrom,reduced?0:easeInOut(u));if(u>=1){candy.visible=false;candyT=-1;candyNext=now+candyGap();return;}}
 candy.position.y+=Math.sin(t*.0014)*.12*A;candyBody.rotation.z=t*.0007*A;candyBody.rotation.y=Math.sin(t*.0009)*.5*A;candy.scale.setScalar(Math.max(.01,sc));candyGlowMat.opacity=(.24+.1*Math.sin(t*.002))*sc;}
/* 별가루 병 (HUD): a tiny jar next to the ✦ counter fills one step per candy; a full jar pours +5 ✦ */
const jar=(()=>{const chip=$('dustChip');if(!chip)return null;const j=document.createElement('span');j.className='dust-jar';j.setAttribute('aria-hidden','true');const lid=document.createElement('i');lid.className='jar-lid';const fill=document.createElement('i');fill.className='jar-fill';j.append(lid,fill);chip.prepend(j);return j;})();
function drawJar(){if(!jar)return;jar.style.setProperty('--fill',String(save.jar/JAR_FULL));const chip=$('dustChip');if(chip)chip.title=`별가루: 별사탕·별똥별·친구와 인사로 모아요 · 별가루 병 ${save.jar} / ${JAR_FULL}`;}
drawJar();
function flyToJar(x,y,done){const r=jar?jar.getBoundingClientRect():null;if(!r||reduced){done();return;}const f=document.createElement('span');f.className='candy-fly';f.textContent='✦';f.style.left=x+'px';f.style.top=y+'px';document.body.appendChild(f);
 f.getBoundingClientRect();f.style.setProperty('--tx',(r.left+r.width/2-x)+'px');f.style.setProperty('--ty',(r.top+r.height/2-y)+'px');f.classList.add('go');let ok=false;const end=()=>{if(ok)return;ok=true;f.remove();done();};f.addEventListener('transitionend',end,{once:true});setTimeout(end,900);}
function collectCandy(x,y){candy.visible=false;candyT=-1;candyNext=performance.now()+candyGap();buzz(10);reqEvent('candy');
 flyToJar(x,y,()=>{save.jar++;let full=false;if(save.jar>=JAR_FULL){save.jar=0;full=true;}addDust(full?1+JAR_FULL:1);drawJar();if(jar){jar.classList.remove('fill-bump','pour');void jar.offsetWidth;jar.classList.add(full?'pour':'fill-bump');}
  if(full)note(`별가루 병이 가득 찼어요! 반짝 ✦ +${JAR_FULL} 보너스`);});}
const shooting=new T.Group();shooting.visible=false;foreground.add(shooting);const sHead=new T.Mesh(starGeo(.45,.2,.12),toon('#fff3a6',{emissive:'#ffe066',emissiveIntensity:.6}));shooting.add(sHead);
const sTrail=new T.Mesh(new T.PlaneGeometry(6,.35),new T.MeshBasicMaterial({map:new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=128;c.height=8;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,128,0);g.addColorStop(0,'rgba(255,240,180,0)');g.addColorStop(1,'rgba(255,240,180,.9)');x.fillStyle=g;x.fillRect(0,0,128,8);return c;})()),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));sTrail.position.x=-3.2;shooting.add(sTrail);
const sHit=new T.Mesh(new T.SphereGeometry(1.6,8,6),new T.MeshBasicMaterial({visible:false}));shooting.add(sHit);shooting.userData.pick='wish';
let shootT=-1,shootNext=performance.now()+rand(9000,16000),shootFrom=new T.Vector3(),shootTo=new T.Vector3(),wished=false;
/* whale & letter events */
let whaleT=-1,whaleNext=performance.now()+12000,whaleSang=false;
let letterLeave=0,letterHint=0,letterT=-1,letterDone=save.lastLetter===today(),letterStart=performance.now()+20000;

/* ---------- dialogue ---------- */
const FACT={mars:'화성이 붉은 건 흙 속의 철이 녹슬어서래.',moon:'달은 언제나 같은 얼굴로 지구를 바라본대.',venus:'금성은 태양계에서 제일 뜨거운 행성이야. 두꺼운 구름 이불 때문이래.',mercury:'수성은 태양과 제일 가까운 행성이야. 공기가 거의 없대.',ceres:'세레스는 소행성대에서 제일 큰 천체야. 하얗게 빛나는 점도 있대!',saturn:'토성 고리는 대부분 얼음 알갱이래. 반짝반짝!',uranus:'천왕성은 옆으로 누운 채로 돌아. 낮잠 자는 것 같지?',neptune:'해왕성엔 태양계에서 가장 센 바람이 분대.',pluto:'명왕성엔 하트 모양 평원이 있어. 마음이 큰 별이야.',earth:'지구는 우리 집! 파란 바다가 반겨 줄 거야.',alpha:'알파 센타우리는 태양 다음으로 가까운 별 가족이야. 약 4.37광년 떨어져 있대.',sirius:'시리우스는 밤하늘에서 제일 밝게 보이는 별이야.',jupiter:'목성은 태양계에서 제일 큰 행성이야. 커다란 붉은 점은 거대한 폭풍이래.',vega:'베가는 직녀별이라고도 불러. 여름밤 대삼각형의 한 꼭짓점이야.'};
const FIRST={momo:'안녕! 나는 모모, 콩알호의 꼬마 조종사야. 우리 같이 별 사이를 여행하자!',tori:'삐빅! 새 친구 등록 완료! 나는 노래하는 도우미 로봇 토리야.',pengpeng:'처음 뵙겠습니다! 별 사이 우체국의 펭펭이야. 편지는 나한테 맡겨!',gureum:'부우~ 안녕, 작은 배야. 나는 별바다를 헤엄치는 구름이야.',mallang:'말랑~! 화성에 온 걸 환영해! 우리는 말랑이네 가족이야.',kongi:'깡충! 반가워, 나는 작은 달에 사는 콩이야. 달떡 좋아해?'};
function ctx(){const s=Game.snapshot(),c=s.current,hour=new Date().getHours(),left=c&&s.phase==='sailing'?Math.max(0,c.arrivesAt-Date.now()):0;
 const wrote=!!c&&c.entries.some(e=>new Date(e.at).toLocaleDateString('sv-SE')===today());
 const tod=hour>=22||hour<5?'night':hour<11?'morning':hour<17?'afternoon':'evening';
 const m=new Date().getMonth(),season=m<=1||m===11?'winter':m<=4?'spring':m<=7?'summer':'autumn';
 return{s,dest:s.destination.name,destId:s.destination.id,origin:Astro.names[s.route.origin],phase:s.phase,hour,tod,pct:Math.round(s.realProgress*100),left:left?formatDuration(left):'',wrote,hasVoyage:!!c&&!c.completed,season,md:today().slice(5),fact:FACT[s.destination.id]||'',sky:skyToday(),moon:moonPhase()};}
/* real-sky helpers (calendar module is optional and its shape is not trusted) */
let skyCache={day:'',v:''};
function skyToday(){const d=today();if(skyCache.day===d)return skyCache.v;let out='';try{const c=window.SKY_CALENDAR;if(c){let v=c.today;if(typeof v==='function')v=v.call(c,new Date());if(typeof v==='string')out=v;else{const a=Array.isArray(v)?v:v&&typeof v==='object'?(Array.isArray(v.events)?v.events:[v]):[];for(const e of a){const n=typeof e==='string'?e:e&&(e.nameKo||e.titleKo||e.title||e.name||e.label);if(typeof n==='string'&&n.trim()){out=n;break;}}}}}catch(e){out='';}
 out=String(out||'').replace(/\s+/g,' ').trim().slice(0,40);skyCache={day:d,v:out};return out;}
const SYNODIC=29.530588853,NEW_MOON_REF=Date.UTC(2000,0,6,18,14);
// phase 0..1 (0 = new, .5 = full). Uses SKY_CALENDAR.moonPhase when it gives a sane number/object.
// 달 이름은 하늘 달력(SKY_CALENDAR)과 같은 이름·같은 경계값을 쓴다(같은 날 서로 다른 이름이 나오지 않게).
const MOON_NAMES=['삭','초승달','상현달','차오르는 볼록달','보름달','기우는 볼록달','하현달','그믐달'],MOON_ALIAS={'차가는 달':'차오르는 볼록달','기우는 달':'기우는 볼록달'};
function moonPhase(date=new Date()){let ph=null,calName='';try{const f=window.SKY_CALENDAR?.moonPhase;const r=typeof f==='function'?f.call(window.SKY_CALENDAR,date):f;if(typeof r==='number'&&r>=0&&r<=1)ph=r;else if(r&&typeof r==='object'){if(Number.isFinite(r.phase0to1)&&r.phase0to1>=0&&r.phase0to1<=1)ph=r.phase0to1;else if(Number.isFinite(r.phase)&&r.phase>=0&&r.phase<=1)ph=r.phase;else if(Number.isFinite(r.age)&&r.age>=0&&r.age<=31)ph=r.age/SYNODIC%1;if(ph!==null&&typeof r.nameKo==='string')calName=MOON_ALIAS[r.nameKo]||r.nameKo;}}catch(e){ph=null;calName='';}
 if(ph===null)ph=(((date.getTime()-NEW_MOON_REF)/864e5/SYNODIC)%1+1)%1;
 const illum=(1-Math.cos(ph*TAU))/2,age=ph*SYNODIC;
 const name=MOON_NAMES.includes(calName)?calName:MOON_NAMES[ph<.0339||ph>=.9661?0:ph<.22?1:ph<.28?2:ph<.4661?3:ph<.5339?4:ph<.72?5:ph<.78?6:7];
 return{phase:ph,illum,age,name,toFull:((.5-ph)%1+1)%1*SYNODIC};}
function lines(id,k){const night=k.tod==='night',L=[],h=heartsOf(id),tier=h>=7?2:h>=3?1:0,fact=FACT[k.destId];const say=(t,a,m)=>L.push({t,a,m});
 if(id==='momo'){say('오늘도 같이 날아줘서 고마워! 콩알호는 언제나 준비 완료야.');say('창밖 좀 봐! 별이 사탕처럼 반짝여~');say('우주선 이름은 콩알호야. 동글동글 귀엽지?');say('조종석 의자가 푹신해서 좋아. 나중에 너도 앉아 볼래?');say('우주에선 소리가 안 들린대. 그래서 내가 대신 콧노래 부를게~ 흥흥♪');say('토리가 또 노래한다! 우리도 박자 맞춰 볼까?');
  if(k.phase==='ready'||k.phase==='finished'){say('어디로 떠나볼까? 목적지를 골라 줘!','destinations');say('연료 가득, 간식 가득! 출발만 하면 돼.','destinations');}
  if(k.phase==='finished')say('이번 항해도 무사히 끝! 다음엔 어디로 갈까?','destinations');
  if(k.phase==='sailing'){say(`${k.dest}까지 ${k.left} 남았대. 천천히 가자~`);if(k.pct<20)say('방금 출발했어! 뒤를 돌아보면 출발한 별이 점점 작아져.');else if(k.pct>80)say('거의 다 왔어! 목적지가 점점 커지고 있어!');else say('벌써 반쯤 왔어. 중간에 별사탕 휴게소가 있으면 좋겠다~');if(fact)say('있잖아, '+fact);}
  if(k.phase==='arrived'){say(`도착했다~! ${k.dest}의 하늘, 정말 예쁘지?`,'journal');say(`${k.dest} 도착 기념사진 찰칵! 📷`);}
  if(k.hasVoyage&&!k.wrote)say('오늘 하루는 어땠어? 일기에 한 줄만 남겨 줄래?','journal');
  if(night){say('졸리면 먼저 자도 돼. 조종은 내가 할게… 💤',0,'sleepy');say('하암… 별들도 졸린가 봐. 깜빡깜빡…',0,'sleepy');say('자장자장~ 콩알호도 살금살금 날게.',0,'sleepy');}
  if(k.tod==='morning'){say('좋은 아침! 별빛 코코아 한 잔 마시고 시작하자 ☕');say('아침 햇살이 조종석에 쏙 들어왔어!');}
  if(k.tod==='afternoon')say('점심 먹고 나니까 살짝 나른해~ 그래도 조종은 꼼꼼히!');if(k.tod==='evening')say('저녁엔 성운이 분홍빛으로 보여. 노을 같지?');
  [['아직 조금 쑥스럽지만… 반가워!'],['너랑 이야기하는 게 점점 좋아져!','오늘은 무슨 이야기 해 줄 거야?'],['너는 내 최고의 항해 짝꿍이야! 💗','언젠가 같이 별에 발자국 찍자!']][tier].forEach(t=>say(t));}
 if(id==='tori'){say('삐빅! 연료 상태 아주 좋음! 엔진도 기분 좋음!');say('별사탕 반응 감지! 떠다니는 별을 눌러 봐!');say(`삐- 오늘의 행운 지수는 ${50+Math.floor(Math.random()*50)}%!`);say('토리는 노래를 좋아해. 삐-삐-뽀♪ 삐-뽀♪');say('주변 우주 먼지 농도 낮음. 아주 맑은 우주!');say('오늘의 추천 노래는 「별 사이 산책」! 삐뽀♪');say('프로펠러는 사실 장식이야. 쉿, 비밀이야!');
  if(k.hasVoyage)say(`계산 완료! ${k.origin}에서 ${k.dest}까지 ${k.pct}% 왔어.`);say('별똥별이 지나가면 꼭 눌러서 소원을 빌어 봐!');
  if(fact)say('데이터 검색 결과! '+fact);if(k.phase==='arrived')say('목적지 도착 확인! 일기 저장 공간도 넉넉해!','journal');if(k.phase==='ready')say('항로 계산 대기 중… 목적지를 입력해 줘! 삐빅!','destinations');
  if(night){say('절전 모드… 삐… 그래도 너는 지켜보고 있어.',0,'sleepy');say('밤에는 노래도 작게 불러. 삐-뽀… ♪',0,'sleepy');}if(k.tod==='morning')say('시스템 부팅 완료! 좋은 아침, 삐빅!');
  [['삐? 처음 보는 신호… 반가워!'],['너의 목소리 패턴, 기억장치에 저장했어!'],['친밀도 측정 불가! 너무 높아서 계기판이 반짝반짝해!','토리의 노래 칩 1번 트랙은 너를 위한 노래야 ♪']][tier].forEach(t=>say(t));}
 if(id==='pengpeng'){say('펭펭 우편입니다~! 오늘도 배달 완료!');say('지구 우체국에서 왔어. 날개는 작아도 제트팩은 빵빵해!');say('하루에 한 번, 너한테 편지를 가져다줄게.');say('모자가 자꾸 삐뚤어져… 에헴, 이제 됐다!');say('날씨 맑음, 우주 바람 약함. 배달하기 딱 좋은 날!');say('털목도리는 우주 추위에 꼭 필요해. 너도 따뜻하게 입어!');
  say(letterDone?'오늘 편지는 이미 배달했어. 내일 또 올게!':'오늘 편지는 지금 분류 중이야. 조금만 기다려 줘!');if(k.hasVoyage)say('일기를 써 두면, 언젠가 그 마음이 편지가 되어 돌아와.','journal');
  if(k.tod==='morning')say('아침 우편~! 따끈따끈한 하루가 도착했어요.');if(night)say('야간 배달은 조용조용… 쉿, 다들 자고 있어.',0,'sleepy');
  if(tier===2)say('너한테 가는 편지엔 특별히 반짝이 스티커를 붙여 줄게!');}
 if(id==='gureum'){say('부우우우~♪ (구름이가 노래를 불러요)');say('별 사이 바다를 헤엄치는 중이야~ 같이 갈래?');say('내 구름 꼬리는 폭신폭신해!');say('별바다엔 물결 대신 빛결이 있어. 반짝반짝 출렁~');say('숨을 크게 쉬면 별가루 분수가 나와! 푸우~');say('나는 먼 곳까지 노래를 보내. 언젠가 다른 고래한테 닿을까?');
  if(night)say('밤의 별바다는 더 고요해. 자장가 불러 줄게~ 부우~');if(tier===2)say('다음에 지나갈 때도 제일 먼저 너한테 인사할게!');}
 if(id==='mallang'){say('말랑~ 말랑~ 여기 처음이지? 환영해!');say('화성 모래는 따끈따끈해서 낮잠 자기 딱 좋아.');say('우리 가족은 셋이야. 모두 말랑말랑해!');say('젤리 좋아해? 우리는 친구를 제일 좋아해!');say('아빠는 나뭇잎, 엄마는 리본, 막내는 꼬불 안테나! 구별할 수 있지?');say('말랑말랑 체조 시간! 하나, 둘, 쭈우욱~');say('화성이 붉은 건 흙 속 철이 녹슬어서래. 우리 동네 색깔이야!');
  if(k.tod==='evening')say('화성의 해 질 녘 하늘은 파르스름하대! 신기하지?');if(night)say('쉿… 막내 젤리가 자고 있어. 말랑…',0,'sleepy');if(k.phase==='arrived')say('여기서 쓴 일기는 말랑말랑한 추억이 될 거야!','journal');
  if(tier===2)say('너도 이제 말랑이네 가족이야! 명예 젤리로 임명할게!');}
 if(id==='kongi'){say('깡충! 달떡 하나 먹을래? 쿵덕쿵덕 금방 만들게.');say(`${k.dest}의 빛은 언제 봐도 예뻐~`);say('작은 달이지만 여기서 보는 별은 최고야!');say('귀를 쫑긋 세우면 별들이 속삭이는 소리가 들려.');say('쿵덕쿵덕 떡방아 소리, 들리지?');say('작은 달은 금방 한 바퀴 돌 수 있어. 깡충깡충 산책!');
  if(fact)say('쫑긋! 알고 있었어? '+fact);if(k.phase==='arrived')say('먼 길 왔으니까 오늘 이야기를 일기에 남겨 봐!','journal');
  if(night)say('하암… 달떡은 내일 마저 찧을래…',0,'sleepy');if(k.tod==='morning')say('아침 이슬 대신 별이슬이 맺혔어!');
  if(tier===2)say('너한테만 알려 줄게. 제일 맛있는 달떡은 초승달 모양이야!');}
 // lines unlocked by friendship level (단짝 친구 ♥6, 영원한 별친구 ♥9)
 for(const t of (UNLOCK[id]||[]).filter(u=>h>=u[0]))say(t[1]);
 if(k.sky&&(id==='momo'||id==='tori'))say(id==='tori'?`오늘의 하늘 소식 수신! ${k.sky}. 삐빅!`:`오늘 하늘엔 ${k.sky} 소식이 있대!`);
 return L;}
const UNLOCK={
 momo:[[6,'너랑 같이 본 별은 다 이름을 붙여 두고 있어. 비밀 수첩에!'],[6,'힘든 날엔 말해 줘. 콩알호를 천천히 몰게.'],[9,'우리 처음 만난 날 기억나? 나는 다 기억해!'],[9,'언젠가 둘이서 은하 끝까지 가 보자. 약속!']],
 tori:[[6,'너를 위한 새 노래를 작곡 중이야. 제목은 비밀! 삐빅.'],[6,'토리의 기억장치에 너 전용 폴더를 만들었어!'],[9,'친구 데이터 백업 완료. 너는 절대 안 잊어버려!'],[9,'삐… 감동 회로가 과열됐어. 너 때문이야!']],
 pengpeng:[[6,'편지 봉투에 네 이름 쓰는 게 제일 즐거워!'],[9,'우체국장님이 너를 명예 우체부로 임명하셨대!']],
 gureum:[[6,'부우~ 너한테만 들리는 낮은 노래를 불러 줄게.'],[9,'별바다에서 너를 만난 건 내 긴 여행의 보물이야.']],
 mallang:[[6,'막내가 너 그림을 그렸어. 말랑말랑하게 생겼대!'],[9,'말랑이네 가족 사진에 네 자리도 비워 뒀어!']],
 kongi:[[6,'떡방아 찧는 비법, 너한테만 살짝 알려 줄게. 쿵-덕, 쉬고, 쿵-덕!'],[9,'달에서 보는 지구가 제일 예쁜데, 너랑 같이 보고 싶어!']]
};
const recent={};
function nextLine(id){const L=lines(id,ctx()),r=recent[id]||(recent[id]=[]);let l,n=0;do{l=pick(L);n++;}while(L.length>3&&r.includes(l.t)&&n<10);r.push(l.t);if(r.length>3)r.shift();return l;}

/* ---------- speech bubble & effects ---------- */
const bubble=document.createElement('div');bubble.className='bubble';bubble.hidden=true;bubble.innerHTML='<b class="bubble-name"></b><p class="bubble-text"></p><div class="bubble-foot"><button class="bubble-action" hidden></button><span class="bubble-next">▼</span></div>';document.body.appendChild(bubble);
let bubbleFor=null,typing=0,bubbleHide=0,lastSay=performance.now();
const SPEAK={}; // extra speakers (visitors): id -> {name,color,obj,dy,visible(),onBubble()}
function say(id,line){const c=CAST[id]||SPEAK[id];if(!c)return;if(CAST[id]&&!save.met[id])meet(id);lastSay=performance.now();bubbleFor=id;bubble.hidden=false;bubble.style.setProperty('--c',c.color);bubble.dataset.who=id;bubble.classList.toggle('guest',!CAST[id]);bubble.dataset.mood=line.m||ST[id]?.mood||'happy';bubble.querySelector('.bubble-name').textContent=c.name;const p=bubble.querySelector('.bubble-text'),btn=bubble.querySelector('.bubble-action');p.textContent='';clearInterval(typing);clearTimeout(bubbleHide);let i=0;const txt=String(line.t);
 typing=setInterval(()=>{i+=reduced?txt.length:1;p.textContent=txt.slice(0,i);if(i>=txt.length){clearInterval(typing);bubbleHide=setTimeout(hideBubble,6500);}},24);
 btn.hidden=!line.a&&!line.fn;if(line.fn){btn.textContent=line.label||'좋아!';btn.onclick=e=>{e.stopPropagation();hideBubble();line.fn();};}else if(line.a){btn.textContent=line.a==='journal'?'📓 일기 쓰러 가기':line.a==='destinations'?'🗺 목적지 고르기':line.a==='friends'?'💞 친구들 보기':'열기';btn.onclick=e=>{e.stopPropagation();hideBubble();Game.open(line.a);};}
 bubble.classList.remove('pop');void bubble.offsetWidth;bubble.classList.add('pop');}
/* bottom of the route caption under the destination title (re-measured twice a second); the bubble keeps clear of it */
let hdrAt=0,hdrB=0;function headerBottom(now){if(now>hdrAt){hdrAt=now+500;const el=document.getElementById('destinationLabel'),r=el&&!el.hidden&&el.offsetParent?el.getBoundingClientRect():null;hdrB=r&&r.height>0&&r.bottom<S.size.height*.5?r.bottom:0;}return hdrB;}
function hideBubble(){bubble.hidden=true;bubbleFor=null;clearInterval(typing);}
bubble.addEventListener('click',()=>{if(seq){seq.next=0;return;}if(!bubbleFor)return;if(bubbleFor==='pengpeng'&&letterT>=0&&!letterDone){deliverLetter();return;}const sp=SPEAK[bubbleFor];if(sp){try{sp.onBubble?.();}catch(e){console.error(e);}return;}talk(bubbleFor,true);});
function burst(x,y,chars,n=6){for(let i=0;i<n;i++){const s=document.createElement('span');s.className='fx';s.textContent=pick(chars);s.style.left=x+'px';s.style.top=y+'px';s.style.setProperty('--dx',rand(-60,60)+'px');s.style.setProperty('--dy',rand(-120,-50)+'px');s.style.animationDelay=(i*40)+'ms';document.body.appendChild(s);setTimeout(()=>s.remove(),1400);}}
const _sp=new T.Vector3(),_so={x:0,y:0,ok:false};
function screenOf(obj){obj.getWorldPosition(_sp);_sp.project(camera);const {width,height}=S.size;_so.x=(_sp.x+1)/2*width;_so.y=(-_sp.y+1)/2*height;_so.ok=_sp.z<1;return _so;}
const buzz=(ms=12)=>{try{navigator.vibrate?.(ms);}catch(e){}};
function note(msg){if(typeof toast==='function')toast(msg);}

/* ---------- friendship ---------- */
function addDust(n,x,y){save.stardust+=n;persist();if(x!==undefined){const f=document.createElement('span');f.className='fx dust-pop';f.textContent=`+${n} ✦`;f.style.left=x+'px';f.style.top=y+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),1200);}$('dustChip')?.classList.remove('bump');void $('dustChip')?.offsetWidth;$('dustChip')?.classList.add('bump');}
const REACT_FX={momo:['💗','⭐','✨'],tori:['🎵','💗','✨'],pengpeng:['💌','💗','✨'],gureum:['🎵','🎶','💧'],mallang:['🫧','💗','✨'],kongi:['🌙','💗','✨']};
// a friend who already spoke by name (pair moment, letter bubble) counts as met; the first tap still gives the self-introduction (no talked date yet)
function meet(id){if(!CAST[id]||save.met[id])return;save.met[id]=today();try{window.Codex?.discover?.({cat:'friend',id,name:CAST[id].name,emoji:EMOJI[id],fact:`${CAST[id].kind} · ${CAST[id].home}`},{quiet:true});}catch(e){}persist();refreshIfOpen();}
function talk(id,again=false,silent=false){if(!CAST[id])return;if(seq&&!silent)endSeq(false);const first=!save.met[id]||(!again&&!save.talked[id]);if(first){if(!save.met[id])save.met[id]=today();note(`새 친구를 만났어요! ${CAST[id].name} · ${CAST[id].kind}`);try{window.Codex?.discover?.({cat:'friend',id,name:CAST[id].name,emoji:EMOJI[id],fact:`${CAST[id].kind} · ${CAST[id].home}`});}catch(e){}}
 if(!again)reqEvent('hello',id);
 let greeted=false;
 if(!again&&save.talked[id]!==today()){greeted=true;save.talked[id]=today();const h=addHeart(id,1,first?4200:1600);const sp=screenOf(models[id]);burst(sp.x,sp.y-30,['💗','💕','✨'],5);addDust(2,sp.x+30,sp.y-10);
  const gift={1:0,4:1,8:2}[h];if(gift!==undefined){const [iid,icon,label]=CAST[id].items[gift];if(!save.items.some(i=>i.id===iid)){save.items.push({id:iid,at:Date.now(),from:id});setTimeout(()=>note(`${CAST[id].name}에게 선물을 받았어요! ${icon} ${label}`),first?3400:900);}}}
 persist();
 const h=heartsOf(id),mood=first?'surprised':(greeted&&h>=8)||(h>=8&&Math.random()<.4)?'love':'happy';
 if(!again){react(id,mood==='love'&&id!=='tori'?'happy':mood);const sp=screenOf(models[id]);if(sp.ok&&!greeted)burst(sp.x,sp.y-30,REACT_FX[id],3);}
 else setTemp(id,[[ST[id].mood==='sleepy'?'sleepy':'happy',1600]]);
 if(!silent){if(first&&!again)say(id,{t:FIRST[id]});else if(again||!(canAsk(id)&&Math.random()<.3&&offerReq(id))&&!(!greeted&&Math.random()<.3&&tapPair(id)))say(id,nextLine(id));}
 if(id==='gureum'&&!whaleSang){whaleSang=true;const sp=screenOf(whale);burst(sp.x,sp.y,['🎵','🎶','✨'],8);addDust(5,sp.x,sp.y-40);}}
const toastOn=()=>{const e=$('toast');return!!e&&e.style.display==='block';};
function hintLetter(){if(!peng.parent||!shown(peng))return;say('pengpeng',isNight?{t:'(꾸벅…) 편지 왔어… 나를 살짝 눌러 주면 건네줄게.',m:'sleepy',fn:deliverLetter,label:'✉️ 편지 받기'}:{t:'펭펭 우편이에요~! 오늘의 편지가 왔어. 나를 눌러서 받아 가!',m:'happy',fn:deliverLetter,label:'✉️ 편지 받기'});}
function deliverLetter(){if(letterDone)return;letterDone=true;letterLeave=performance.now()+9000;talk('pengpeng',false,true);save.lastLetter=today();save.letters++;const st=(typeof state!=='undefined'&&state)||{};const pool=[];for(const v of [...(st.history||[]),st.current].filter(Boolean))for(const e of v.entries||[])if(Date.now()-e.at>36e5)pool.push({...e,dest:v.destination?.name});
 const sp=screenOf(peng);addDust(3,sp.x,sp.y-30);burst(sp.x,sp.y-20,['✉️','💌','✨'],5);
 if(pool.length){const e=pick(pool);say('pengpeng',{t:`과거의 너에게서 편지가 왔어! "${e.text.slice(0,70)}${e.text.length>70?'…':''}" — ${new Date(e.at).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})}, ${e.dest||'항해 중'}에서`,m:'happy'});}
 else say('pengpeng',{t:'편지 배달이요~! "오늘의 너도 충분히 반짝이고 있어." — 별 사이 우체국. 일기를 쓰면 나중에 과거의 너에게서 편지가 와!',a:'journal',m:'happy'});
 persist();}

/* ---------- v3: friendship levels, pair moments, requests, birthdays ---------- */
const EMOJI={momo:'🧑‍🚀',tori:'🤖',pengpeng:'🐧',gureum:'🐋',mallang:'🫧',kongi:'🐰'};
// Korean particle by final consonant: josa('모모','과','와') -> '와'
function josa(w,withF,noF){const c=String(w).charCodeAt(String(w).length-1)-0xAC00;if(!(c>=0&&c<11172&&c%28))return noF;return withF==='으로'&&c%28===8?noF:withF;}
const lvl=h=>BOND.filter(b=>h>=b[0]).length;
function addHeart(id,n=1,delay=900){const o=heartsOf(id),h=Math.min(10,o+n);save.hearts[id]=h;if(lvl(h)>lvl(o))setTimeout(()=>levelUp(id,h),delay);return h;}
function levelUp(id,h){const c=CAST[id];if(!c)return;note(`${c.name}${josa(c.name,'과','와')} '${bond(h)}' 사이가 되었어요! 새 이야기가 열렸어요 💞`);buzz([15,40,15]);
 const sp=screenOf(models[id]),ok=sp.ok&&shown(models[id]),x=ok?sp.x:S.size.width/2,y=ok?sp.y-40:S.size.height*.4;
 const r=document.createElement('div');r.className='fr-levelup';r.setAttribute('aria-hidden','true');r.style.left=x+'px';r.style.top=y+'px';r.style.setProperty('--c',c.color);const t=document.createElement('span');t.textContent='우정 UP!';r.appendChild(t);document.body.appendChild(r);setTimeout(()=>r.remove(),1900);
 burst(x,y,['💗','💞','✨','⭐'],reduced?4:10);refreshIfOpen();}
function refreshIfOpen(){const fp=$('friends');if(fp&&!fp.hidden)render();}

/* who is around right now (and visible on screen) */
function present(id){switch(id){case'momo':return shown(momo);case'tori':return shown(tori);case'pengpeng':return!!peng.parent&&shown(peng);case'gureum':return whale.visible&&whaleT>.08&&whaleT<.7;case'mallang':return mallang.visible;case'kongi':return kongi.visible;}return false;}
const objOf=id=>models[id]||SPEAK[id]?.obj||null;
function onScreen(id){const o=objOf(id);if(!o)return false;const sp=screenOf(o),{width,height}=S.size;return sp.ok&&sp.x>20&&sp.x<width-20&&sp.y>40&&sp.y<height-10;}
function speakerOk(id){if(CAST[id])return present(id)&&onScreen(id);const x=SPEAK[id];return!!x&&(x.visible?x.visible():shown(x.obj))&&onScreen(id);}

/* sequenced dialogue: one bubble, lines hop between speakers. Used by pair moments, birthdays and visitors. */
let seq=null,pairNext=performance.now()+rand(60000,120000),kongiGuest=false,kongiGuestEnd=0,pollAt=0,bdayAt=performance.now()+8000;
const _ft=new T.Vector3();
function faceTarget(st,w){return st.look?_ft.copy(camera.position).lerp(st.look,w):camera.position;}
function playSeq(list,opt={}){if(seq||!Array.isArray(list)||!list.length)return false;seq={list:list.filter(l=>l&&l.who&&l.t),i:0,next:performance.now()+(opt.delay||0),opt};return seq.list.length>0||(seq=null,false);}
function endSeq(ok){const s0=seq;seq=null;for(const id of ORDER)ST[id].look=null;pairNext=Math.max(pairNext,performance.now()+rand(180000,300000));if(s0&&s0.opt.onEnd){try{s0.opt.onEnd(ok);}catch(e){console.error(e);}}}
function aimPair(){const pr=seq.opt.pair;for(const id of pr){const st=ST[id];if(!st)continue;const other=pr.find(x=>x!==id),o=other&&objOf(other);if(!o){st.look=null;continue;}o.getWorldPosition(st.lookV);st.look=st.lookV;if(id==='momo')st.peek=Math.max(st.peek,300);}}
function seqFx(l){const id=l.who;if(!ST[id]){try{SPEAK[id]?.fx?.(l.fx);}catch(e){}return;}const sp=screenOf(objOf(id)),x=sp.x,y=sp.y-40;
 if(l.fx==='hop')react(id,'happy');else if(l.fx==='love'){setTemp(id,[['love',2000]]);if(sp.ok)burst(x,y,['💗','💕'],3);}else if(l.fx==='note'){setTemp(id,[['happy',1800]]);if(sp.ok)burst(x,y,['🎵','🎶'],3);if(id==='gureum'){ST.gureum.spout=ST.gureum.spoutD=3200;ST.gureum.sing=3200;}}
 else if(l.fx==='surprised')setTemp(id,[['surprised',1200]]);else if(l.fx==='sleepy')setTemp(id,[['sleepy',2000]]);else if(!isNight)setTemp(id,[['happy',1500]]);}
function stepSeq(now){if(!seq||now<seq.next)return;if(seq.i>=seq.list.length){endSeq(true);return;}const l=seq.list[seq.i];if(!speakerOk(l.who)){hideBubble();endSeq(false);return;}seq.i++;say(l.who,l);seqFx(l);seq.next=now+900+String(l.t).length*(reduced?10:32)+1900;}
const calm=(ms=8000)=>!seq&&bubble.hidden&&performance.now()-lastSay>ms;

/* pair moments: [speaker index, text (string or k=>string), fx]. c(k) = when it may happen. */
const PAIRS=[
 {id:'mt-morning',t:'아침 기분 측정',w:['momo','tori'],c:k=>k.tod==='morning',l:[[1,'삐빅! 좋은 아침, 모모! 오늘 기분 지수를 재 볼게.'],[0,'음… 백 점 만점에 백 점!','hop'],[1,'측정 결과: 아주 좋음! 삐뽀♪','note']]},
 {id:'mt-night',t:'작은 자장가',w:['momo','tori'],c:k=>k.tod==='night',l:[[0,'토리야… 자장가 불러 줄래?','sleepy'],[1,'절전 모드 노래, 작게 재생할게. 삐-뽀… ♪','note'],[0,'고마워… 쿨쿨…','sleepy']]},
 {id:'mt-leaving',t:'멀어지는 출발지',w:['momo','tori'],c:k=>k.phase==='sailing'&&k.pct<25,l:[[0,'출발한 별이 점점 작아져!','surprised'],[1,k=>`${k.origin||'출발지'}에서 멀어지는 중… 거리 계산 완료!`],[0,'조금 그립지만, 앞으로 가 보자!','hop']]},
 {id:'mt-halfway',t:'중간 휴게소 상상',w:['momo','tori'],c:k=>k.phase==='sailing'&&k.pct>=25&&k.pct<=80,l:[[1,k=>`${k.dest}까지 ${k.pct}% 왔어!`],[0,'중간에 휴게소가 있으면 별사탕 사 먹고 싶다~'],[1,'별사탕 탐지기 가동! 주변에 떠다니고 있어!','note']]},
 {id:'mt-almost',t:'도착 준비',w:['momo','tori'],c:k=>k.phase==='sailing'&&k.pct>80,l:[[0,k=>`저기 보여? ${k.dest}${josa(k.dest,'이','가')} 점점 커져!`,'surprised'],[1,'도착 준비! 안전벨트 확인, 삐빅!'],[0,'철컥! 준비 완료!','hop']]},
 {id:'mt-photo',t:'도착 기념사진',w:['momo','tori'],c:k=>k.phase==='arrived',l:[[0,'도착했다! 기념사진 찍자, 토리!','hop'],[1,'카메라 모드! 하나, 둘, 삐~!'],[0,'찰칵! 📷 예쁘게 나왔다!','love']]},
 {id:'mt-where',t:'다음 목적지 고민',w:['momo','tori'],c:k=>k.phase==='ready'||k.phase==='finished',l:[[1,'항로 계산기가 심심하대. 어디로 갈까?'],[0,'음… 고민 중이야. 토리는 어디 가고 싶어?'],[1,'삐! 토성 고리를 한 바퀴 구경하고 싶어!','note'],[0,'좋다! 목적지 고르러 가 볼까?',0,'destinations']]},
 {id:'mt-song',t:'2절은 모모가',w:['momo','tori'],c:k=>k.tod!=='night',l:[[1,'새 노래를 만들었어! 들어 볼래? 삐-삐-뽀♪','note'],[0,'와, 흥얼흥얼 따라 부르게 돼!'],[1,'그럼 2절은 모모가 불러 줘!'],[0,'흥흥~ 별 사이를 날아가요~♪','note']]},
 {id:'mt-diary',t:'한 줄 일기 응원',w:['momo','tori'],c:k=>k.hasVoyage&&!k.wrote,l:[[0,'오늘 일기 아직 안 썼지?'],[1,'일기 저장 공간 넉넉함 확인! 한 줄이면 충분해.'],[0,'짧아도 소중한 하루니까!',0,'journal']]},
 {id:'mt-wrote',t:'오늘도 한 장',w:['momo','tori'],c:k=>k.wrote,l:[[1,'오늘 일기 저장 완료 신호 감지!','note'],[0,'와, 오늘도 한 장 늘었다! 잘했어~','love']]},
 {id:'mt-noon',t:'졸음 퇴치 노래',w:['momo','tori'],c:k=>k.tod==='afternoon',l:[[0,'하암, 점심 먹으니 나른해…'],[1,'졸음 퇴치 노래 재생! 삐삐뽀뽀!','note'],[0,'으앗, 눈이 번쩍 떠졌어!','surprised']]},
 {id:'mt-evening',t:'분홍빛 성운',w:['momo','tori'],c:k=>k.tod==='evening',l:[[0,'저녁엔 성운이 분홍색으로 보여.'],[1,'분석 결과: 노을 같은 색. 아름다움 지수 최고!','love']]},
 {id:'mt-winter',t:'별가루 눈사람',w:['momo','tori'],c:k=>k.season==='winter',l:[[0,'지구는 지금 겨울이래. 눈이 오겠지?'],[1,'우주엔 눈 대신 별가루가 반짝반짝!'],[0,'그럼 별가루 눈사람 만들자!','hop']]},
 {id:'mt-spring',t:'창가의 꽃 화분',w:['momo','tori'],c:k=>k.season==='spring',l:[[1,'지구 달력 확인: 봄! 꽃 피는 계절이야.'],[0,'콩알호 창가에 꽃 화분 하나 놓고 싶다~','love']]},
 {id:'mt-summer',t:'여름밤 은하수',w:['momo','tori'],c:k=>k.season==='summer',l:[[0,'여름밤엔 은하수가 제일 잘 보인대!'],[1,'직녀별 베가랑 견우별 알타이르도 찾아봐! 삐빅!','note']]},
 {id:'mt-autumn',t:'가을 하늘 관측',w:['momo','tori'],c:k=>k.season==='autumn',l:[[1,'가을 하늘은 맑아서 별 보기 좋대.'],[0,'그럼 페가수스자리의 커다란 사각형을 찾아보자!','hop']]},
 {id:'mt-newyear',t:'새해 첫 노래',w:['momo','tori'],c:k=>k.md==='01-01',l:[[0,'새해 복 많이 받아, 토리!','hop'],[1,'삐빅! 새해 첫 노래 재생! ♪','note'],[0,'올해도 같이 날자!','love']]},
 {id:'mt-fact',t:'데이터 검색',w:['momo','tori'],c:k=>!!k.fact,l:[[1,k=>'데이터 검색! '+k.fact],[0,'우와, 정말? 일기에 적어 둬야지!','surprised']]},
 {id:'mt-candy',t:'별사탕 발견',w:['momo','tori'],c:()=>candy.visible,l:[[0,'저기 콩알호 옆에 별사탕 하나 왔어!'],[1,'살짝 누르면 별가루 병에 쏙 들어가. 다섯 개면 병이 가득 차!','note']]},
 {id:'mt-wish',t:'별똥별 예보',w:['momo','tori'],c:k=>k.tod!=='night',l:[[1,'별똥별 예보: 곧 지나갈 확률 높음!'],[0,'보이면 꼭 눌러서 소원 빌자!','hop']]},
 {id:'mt-fullmoon',t:'보름달 소문',w:['momo','tori'],c:k=>k.moon.illum>.9,l:[[0,k=>`오늘 지구 하늘엔 ${k.moon.name}${josa(k.moon.name,'이','가')} 떠 있대!`],[1,'보름 무렵엔 옥토끼 손님이 놀러 온다는 소문이 있어.'],[0,'정말? 떡방아 소리 들리나 귀 기울여 볼래!','hop']]},
 {id:'mt-newmoon',t:'달 없는 밤',w:['momo','tori'],c:k=>k.moon.illum<.08,l:[[1,'오늘은 달이 거의 안 보이는 삭 무렵이야.'],[0,'그럼 희미한 별까지 더 잘 보이겠다!','surprised']]},
 {id:'mt-sky',t:'오늘의 하늘 소식',w:['momo','tori'],c:k=>!!k.sky,l:[[1,k=>`오늘의 하늘 소식: ${k.sky}!`],[0,'놓치지 말고 같이 보자!','hop']]},
 {id:'pm-letter',t:'토리의 고마워 편지',w:['pengpeng','momo'],c:()=>true,l:[[0,'모모! 별 사이 우체국에서 왔어!','hop'],[1,'와, 나한테 편지야?','surprised'],[0,'응! 토리가 보낸 "고마워" 편지야.'],[1,'헤헤, 토리야 나도 고마워!','love']]},
 {id:'pt-stamp',t:'우표 붙이기',w:['pengpeng','tori'],c:()=>true,l:[[0,'토리, 우표 붙이는 거 도와줄래?'],[1,'정밀 조준 모드! 딱 붙었다, 삐빅!','note'],[0,'역시 토리! 배달 속도 두 배야!','hop']]},
 {id:'pm-scarf',t:'털목도리 이야기',w:['momo','pengpeng'],c:k=>k.season==='winter'||k.tod==='night',l:[[0,'펭펭, 목도리 따뜻해 보여!'],[1,'할머니 펭귄이 떠 주신 거야. 다음엔 네 것도 부탁해 볼게!','love']]},
 {id:'pm-weather',t:'우주 날씨 예보',w:['pengpeng','momo'],c:k=>k.tod==='morning'||k.tod==='afternoon',l:[[0,'오늘의 우주 날씨: 맑음, 별바람 약함!'],[1,'좋아, 오늘도 날기 좋은 날이다!','hop']]},
 {id:'gt-harmony',t:'고래와 로봇의 화음',w:['tori','gureum'],c:()=>true,l:[[0,'구름아, 같이 노래하자! 삐-뽀♪','note'],[1,'부우우~♪ (화음을 맞춰요)','note'],[0,'완벽한 화음! 녹음 저장 완료!','hop']]},
 {id:'gm-ride',t:'고래 등 타기 약속',w:['momo','gureum'],c:k=>k.tod!=='night',l:[[0,'구름아, 등에 한 번 태워 줄래?'],[1,'부우~ 다음에 천천히 지나갈 때 태워 줄게.','note'],[0,'약속이야!','hop']]},
 {id:'gm-lullaby',t:'별바다 자장가',w:['gureum','momo'],c:k=>k.tod==='night',l:[[0,'쉿… 별바다 자장가 시간이야. 부우…','note'],[1,'자장가… 쿨…','sleepy']]},
 {id:'ml-welcome',t:'말랑 점프',w:['mallang','momo'],c:()=>true,l:[[0,'말랑~! 모모, 또 왔구나!','hop'],[1,'응! 젤리 가족 보고 싶었어!','love'],[0,'다 같이 말랑말랑 점프~!','hop']]},
 {id:'ml-sand',t:'화성 모래 분석',w:['tori','mallang'],c:()=>true,l:[[0,'화성 모래 성분 분석… 녹슨 철 성분이 많음!'],[1,'그래서 우리 동네가 붉은 거야. 말랑!','hop']]},
 {id:'mk-bounce',t:'콩이의 화성 나들이',w:['kongi','mallang'],guest:'kongi',c:()=>true,l:[[0,'말랑아~ 놀러 왔어! 깡충!','hop'],[1,'콩이다! 같이 통통 뛰자!','hop'],[0,'하나, 둘… 깡충!','hop'],[1,'말랑~! 높이 날았다!','love']]},
 {id:'km-tteok',t:'갓 찧은 달떡',w:['kongi','momo'],c:()=>true,l:[[0,'모모! 갓 찧은 달떡 먹을래?'],[1,'냠! 쫀득쫀득 맛있어!','love'],[0,'헤헤, 다음엔 토리 몫도 만들게.','hop']]},
 {id:'kt-ears',t:'귀 안테나',w:['tori','kongi'],c:()=>true,l:[[0,'콩이 귀 안테나, 수신 감도 최고!'],[1,'쫑긋! 별들이 "어서 와"라고 속삭여.','hop']]},
 {id:'kt-fact',t:'토리의 별 공부',w:['kongi','tori'],c:k=>!!k.fact,l:[[0,'토리야, 여기에 대해 알고 있어?'],[1,k=>'검색 완료! '+k.fact],[0,'우와, 토리는 모르는 게 없네!','love']]}
];
function startPair(p,k){const list=p.l.map(([i,t,fx,a])=>({who:p.w[i],t:typeof t==='function'?t(k):t,fx,a:a||undefined}));if(p.guest){kongiGuest=true;kongiGuestEnd=0;}recentPairs.push(p.id);if(recentPairs.length>4)recentPairs.shift();
 const sp=()=>{const a=screenOf(objOf(p.w[0])),ax=a.x,ay=a.y,b=screenOf(objOf(p.w[1]));return[(ax+b.x)/2,(ay+b.y)/2-50];};
 const started=playSeq(list,{pair:p.w,guest:p.guest||'',delay:p.guest?900:0,onEnd:ok=>{if(p.guest)kongiGuestEnd=performance.now()+4000;if(!ok)return;const [x,y]=sp();burst(x,y,['💗','✨','💕'],reduced?2:5);if(!save.album.includes(p.id)){save.album.push(p.id);persist();refreshIfOpen();}}});
 if(!started&&p.guest)kongiGuest=false;return started;}
const recentPairs=[];
function eligiblePairs(k){return PAIRS.filter(p=>{try{return p.w.every(id=>p.guest===id?(mallang.visible&&onScreen('mallang')):present(id)&&onScreen(id))&&p.c(k);}catch(e){return false;}});}
// on their own, friends only start a moment the player has not seen yet, and rarely (every 3-6 min); seen ones come back when the player taps a friend
function schedulePair(now){if(now<pairNext||!calm(20000)||document.querySelector('dialog[open]'))return;pairNext=now+rand(180000,360000);let k;try{k=ctx();}catch(e){return;}
 const fresh=eligiblePairs(k).filter(p=>!save.album.includes(p.id));if(!fresh.length){pairNext=now+120000;return;}startPair(pick(fresh),k);}
// tapping a friend sometimes starts a moment with someone nearby (no repeat of the last few)
function tapPair(id){if(seq)return false;let k;try{k=ctx();}catch(e){return false;}const ok=eligiblePairs(k).filter(p=>p.w.includes(id)&&!recentPairs.includes(p.id));if(!ok.length)return false;
 const fresh=ok.filter(p=>!save.album.includes(p.id));return startPair(pick(fresh.length&&Math.random()<.6?fresh:ok),k);}

/* requests (부탁): one per friend, three at most; progress comes from real play */
const REQ_INFO={journal:[1,6,'오늘 일기 한 줄 쓰기','📓'],voyage:[1,8,'','🚀'],moon:[1,5,'행성 곁의 위성 하나 눌러 보기','🌙'],codex:[1,6,'관측 도감에 새 기록 남기기','📖'],candy:[CANDY_NEED,5,`콩알호 곁에 오는 별사탕 ${CANDY_NEED}개 모으기`,'🍬'],wish:[1,6,'별똥별에 소원 빌기','🌠'],hello:[1,5,'','👋']};
const ASK={
 momo:[['journal','오늘 있었던 일, 일기에 한 줄 써 줄래? 나중에 같이 읽고 싶어!'],['voyage','다음엔 {d}에 가 보고 싶어! 같이 가 줄래?',['moon','mars','saturn','jupiter','vega']],['wish','별똥별이 지나가면 우리 소원도 빌어 줄래?']],
 tori:[['candy','별사탕 2개만 모아 줄래? 노래 칩 연료로 쓸 거야, 삐빅!'],['moon','근처 위성 하나만 눌러 줘! 데이터가 필요해.'],['hello','{n}한테 인사 전해 줄래? 화음 친구거든!','gureum']],
 pengpeng:[['journal','일기를 쓰면 언젠가 편지가 돼. 오늘 한 줄 부탁해!'],['hello','{n}한테 안부 인사 전해 줄래?','momo'],['voyage','{d}에 배달 갈 편지가 있어. 같이 가 줄래?',['moon','earth','venus']]],
 gureum:[['wish','별똥별을 보면 내 몫까지 소원 빌어 줄래? 부우~'],['voyage','푸른 {d}의 바람을 너도 느껴 봤으면 해.',['neptune','uranus']]],
 mallang:[['candy','젤리 간식 만들게 별사탕 2개만 모아 줘! 말랑~'],['voyage','또 {d}에 놀러 와 줘! 말랑~',['mars']],['hello','{n}한테 말랑 인사 전해 줘!','kongi']],
 kongi:[['moon','위성 친구들을 눌러 봐! 위성마다 이야기가 있어.'],['codex','관측 도감에 새로운 별을 하나 적어 줄래?'],['voyage','{d}에서 같이 달구경 하자! 깡충!',['moon','jupiter']]]
};
const THANKS={momo:'고마워! 역시 너는 최고의 항해 짝꿍이야 💗',tori:'임무 완료 신호 수신! 고마워, 삐빅! 💗',pengpeng:'덕분에 배달이 술술 풀렸어! 고마워!',gureum:'부우~ 고마워. 네 마음이 노래처럼 들려.',mallang:'말랑말랑 고마워! 젤리 포옹~!',kongi:'깡충! 고마워, 다음엔 달떡 두 개 줄게!'};
const destName=id=>(typeof Astro!=='undefined'&&Astro.names&&Astro.names[id])||'';
const codexCount=()=>{try{const l=window.Codex?.list?.();return Array.isArray(l)?l.length:0;}catch(e){return 0;}};
function reqLabel(r){if(r.kind==='voyage')return`${destName(r.arg)||'목적지'}${josa(destName(r.arg)||'지','으로','로')} 항해 떠나기`;if(r.kind==='hello')return`${CAST[r.arg]?.name||'친구'}에게 인사하기`;return REQ_INFO[r.kind][2];}
function canAsk(who){return!!save.met[who]&&save.req.length<3&&!save.req.some(r=>r.who===who)&&Date.now()>=save.reqNext;}
function makeReq(who){let k;try{k=ctx();}catch(e){return null;}const opts=[];
 for(const [kind,text,arg] of ASK[who]||[]){if(save.req.some(r=>r.kind===kind&&r.arg===(typeof arg==='string'?arg:r.arg)))continue;
  if(kind==='voyage'){if(k.hasVoyage)continue;const ds=(arg||[]).filter(d=>destName(d)&&!(d===k.destId&&k.phase!=='ready'));if(!ds.length)continue;const d=pick(ds);opts.push({kind,arg:d,text:text.replace('{d}',destName(d))});continue;}
  if(kind==='moon'&&!(S.moons||[]).length)continue;if(kind==='codex'&&!window.Codex?.list)continue;
  if(kind==='hello'){if(!save.met[arg]||arg===who)continue;opts.push({kind,arg,text:text.replace('{n}',CAST[arg].name)});continue;}
  if(kind==='journal'&&(k.wrote||!k.hasVoyage&&!(typeof state!=='undefined'&&state&&state.current)))continue;
  opts.push({kind,arg:'',text});}
 if(!opts.length)return null;const o=pick(opts),[need]=REQ_INFO[o.kind],now=Date.now();
 return{text:o.text,req:{who,kind:o.kind,arg:o.arg,need,prog:0,base:o.kind==='codex'?codexCount():0,at:now,until:now+2*864e5,done:false}};}
function acceptReq(r){if(!canAsk(r.who))return false;save.req.push(r);save.reqNext=Date.now()+8*60000;persist();note(`${CAST[r.who].name}의 부탁을 받았어요! 친구들 창에서 확인할 수 있어요 📋`);refreshIfOpen();return true;}
function offerReq(who){const m=makeReq(who);if(!m)return false;say(who,{t:m.text,m:'happy',fn:()=>acceptReq(m.req),label:'📋 좋아, 해 줄게!'});return true;}
function completeReq(r){r.done=true;r.prog=r.need;const c=CAST[r.who];note(`${c.name}의 부탁을 들어줬어요! 친구들 창에서 고마움을 받아요 💝`);buzz([10,30,10]);refreshIfOpen();}
/* one wish = +3 ✦, one step on a 'wish' request; both the SpaceFX sky stars and the fallback star above land here */
function wishReward(x,y){save.wishes++;addDust(3,x,y-20);reqEvent('wish');}
function reqEvent(kind,arg){let ch=false;for(const r of save.req){if(r.done||r.kind!==kind||(kind==='hello'&&r.arg!==arg))continue;r.prog=Math.min(r.need,r.prog+1);ch=true;if(r.prog>=r.need)completeReq(r);}if(ch){persist();refreshIfOpen();}}
function wroteSince(t){const st=typeof state!=='undefined'&&state;if(!st)return false;for(const v of [st.current,...(st.history||[]).slice(-3)])if(v&&(v.entries||[]).some(e=>e.at>=t))return true;return false;}
function pollReq(){if(!save.req.length)return;const now=Date.now();let ch=false;
 save.req=save.req.filter(r=>{if(!r.done&&now>r.until){ch=true;note(`${CAST[r.who].name}의 부탁 기한이 지났어요. 다음에 또 부탁할게요!`);return false;}return true;});
 for(const r of save.req){if(r.done)continue;let ok=false;
  if(r.kind==='journal')ok=wroteSince(r.at);
  else if(r.kind==='voyage'){const c=typeof state!=='undefined'&&state&&state.current;ok=!!c&&c.destination?.id===r.arg&&c.startedAt>=r.at-60000;}
  else if(r.kind==='codex')ok=codexCount()>r.base;
  if(ok){completeReq(r);ch=true;}}
 if(ch){persist();refreshIfOpen();}}
function claimReq(i){const r=save.req[i];if(!r||!r.done)return;save.req.splice(i,1);save.reqDone++;addHeart(r.who,1,300);const dust=REQ_INFO[r.kind][1];addDust(dust);persist();
 note(`${CAST[r.who].name}에게 고마움을 받았어요! ♥ +1 · ✦ +${dust}`);if(calm()&&present(r.who)&&onScreen(r.who)){react(r.who,'happy');say(r.who,{t:THANKS[r.who],m:'love'});}render();}
function askAround(){const who=ORDER.filter(canAsk);if(Date.now()<save.reqNext)return'지금은 다들 괜찮대요. 조금 있다가 다시 물어봐요.';if(save.req.length>=3)return'부탁은 세 개까지만 받을 수 있어요.';
 for(const id of who.sort(()=>Math.random()-.5)){const m=makeReq(id);if(m&&acceptReq(m.req))return`${CAST[id].name}: "${m.text}"`;}return'지금은 부탁할 게 없대요. 친구를 더 만나 보세요!';}

/* birthdays (fixed real dates) */
const BDAY={momo:'04-12',tori:'10-04',pengpeng:'01-20',gureum:'07-23',mallang:'07-04',kongi:'09-21'};
const BDAY_NOTE={momo:'처음으로 사람이 우주에 간 날(1961년)',tori:'첫 인공위성 스푸트니크 1호가 올라간 날(1957년)',pengpeng:'펭귄의 날',gureum:'별바다에서 처음 노래한 날',mallang:'패스파인더가 화성에 내린 날(1997년)',kongi:'작은 달에 처음 깡충 뛴 날'};
const BDAY_LINE={momo:'헤헤, 고마워! 우리 같이 케이크 먹자~ 🎂',tori:'생일 축하 노래 자동 재생! 삐-삐-뽀♪ 다들 고마워!',pengpeng:'오늘은 내가 편지를 받는 날이야! 고마워!',gureum:'부우~ 생일 노래를 별바다 끝까지 보낼게!',mallang:'말랑말랑 생일 파티! 젤리 케이크 나눠 줄게!',kongi:'깡충! 생일 달떡 케이크야. 같이 먹자!'};
const XBDAY=[]; // birthdays registered by other modules: {id,name,emoji,md,met()}
function celebrate(id){const c=CAST[id],[iid,icon,label]=c.items[3];save.bdays[id]=today();if(!save.items.some(i=>i.id===iid))save.items.push({id:iid,at:Date.now(),from:id});addHeart(id,1,2500);addDust(10);persist();
 const host=id==='momo'?'tori':'momo',here=present(id)&&onScreen(id),list=here?[{who:host,t:`오늘은 ${c.name}의 생일이야! 다 같이 축하하자 🎂`,fx:'hop'},{who:id,t:BDAY_LINE[id],fx:'love'}]:[{who:host,t:`오늘은 ${c.name}의 생일이야! 멀리서 케이크를 보내왔어 🎂`,fx:'hop'}];
 playSeq(list,{pair:here?[host,id]:null,onEnd:()=>{}});const sp=screenOf(objOf(host));burst(sp.ok?sp.x:S.size.width/2,sp.ok?sp.y-50:S.size.height/2,['🎂','🎉','🎈','✨'],reduced?3:9);
 setTimeout(()=>note(`🎂 ${c.name}의 생일! ${icon} ${label}${josa(label,'을','를')} 받았어요 · ✦ +10`),1200);refreshIfOpen();}
function checkBirthdays(){const md=today().slice(5);for(const id of ORDER)if(save.met[id]&&BDAY[id]===md&&save.bdays[id]!==today()&&present('momo')){celebrate(id);return;}}

function stepExtras(now){stepSeq(now);if(now>pollAt){pollAt=now+2000;pollReq();}if(now>bdayAt&&calm()){bdayAt=now+20000;checkBirthdays();}schedulePair(now);}

/* ---------- picking ---------- */
const ray=new T.Raycaster(),ndc=new T.Vector2();let down=null,hoverAt=0;
const XPICK=new Map(); // extra tappable things registered by other modules: pick id -> {obj,fn}
function pickables(){const a=[ship,tori,peng,shooting,...candies];if(whale.visible)a.push(whale);if(mallang.visible)a.push(mallang);if(kongi.visible)a.push(kongi);for(const x of XPICK.values())if(x.obj.visible)a.push(x.obj);a.push(...(S.moons||[]));return a.filter(o=>o.visible&&o.parent&&(o.parent.visible!==false));}
const shown=o=>{for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;};
function hit(x,y){const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);const occ=[planet,departureEarth].filter(shown);const h=ray.intersectObjects([...pickables(),...occ],true);for(const i of h){if(!shown(i.object)||i.object.userData.ink||i.object.isSprite&&i.object.userData.alt)continue;let o=i.object;while(o&&!o.userData.pick&&o!==planet&&o!==departureEarth)o=o.parent;if(o&&o.userData.pick)return o;if(!o||o===planet||o===departureEarth)return null;return o;}return null;}
const fing=new Set();canvas.addEventListener('pointercancel',e=>{fing.delete(e.pointerId);down=null;});addEventListener('blur',()=>{fing.clear();down=null;});
canvas.addEventListener('pointerdown',e=>{if(e.isPrimary)fing.clear();fing.add(e.pointerId);if(fing.size>1){down=null;return;}down={x:e.clientX,y:e.clientY,t:performance.now()};canvas.classList.remove('pick-hover');});
canvas.addEventListener('pointerup',e=>{fing.delete(e.pointerId);if(!down||S.isOverview||e.flagHit){down=null;return;}const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y),dt=performance.now()-down.t;down=null;if(moved>7||dt>700)return;const o=hit(e.clientX,e.clientY);if(!o)return;e.flagHit=true;const id=o.userData.pick;
 if(id==='candy'){collectCandy(e.clientX,e.clientY);return;}
 if(id==='wish'){if(wished)return;wished=true;buzz([20,40,20]);burst(e.clientX,e.clientY,['🌠','✨','⭐','💫'],reduced?4:9);wishReward(e.clientX,e.clientY);note(pick(['소원을 빌었어요! 꼭 이루어질 거예요 🌠','별똥별을 잡았어요! 오늘은 좋은 일이 생길 거예요 ✨','반짝! 소원이 하늘에 닿았어요 🌠']));return;}
 if(id==='moonfact'){buzz(12);burst(e.clientX,e.clientY,['🌙','✨'],4);note(`🌙 ${o.userData.name} — ${o.userData.fact}`);reqEvent('moon');return;}
 if(id==='pengpeng'&&letterT>=0&&!letterDone){deliverLetter();return;}
 const xp=XPICK.get(id);if(xp){buzz(15);try{xp.fn(e,o);}catch(err){console.error(err);}return;}
 if(!CAST[id])return;buzz(15);talk(id);});
canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons||S.isOverview){canvas.classList.remove('pick-hover');return;}const n=performance.now();if(n-hoverAt<90)return;hoverAt=n;canvas.classList.toggle('pick-hover',!!hit(e.clientX,e.clientY));});

/* ---------- per-frame ---------- */
const tmp=new T.Vector3();let last=performance.now(),toriSpin=0,dayCheck=0,tagAt=0;
S.hooks.push((t,s,info)=>{const now=performance.now(),dt=Math.min(100,now-last);last=now;
 // planet name tags (지구/화성…) under the speech bubble fade out so the bubble stays readable
 if(now>tagAt){tagAt=now+150;const br=!S.isOverview&&bubbleFor&&!bubble.hidden?bubble.getBoundingClientRect():null;for(const el of document.querySelectorAll('.target-tag')){let on=false;if(br&&!el.hidden){const r=el.getBoundingClientRect();on=r.right>br.left&&r.left<br.right&&r.bottom>br.top&&r.top<br.bottom+16;}if(el.classList.contains('under-bubble')!==on)el.classList.toggle('under-bubble',on);}}
 if(S.isOverview){if(seq)endSeq(false);bubble.hidden=true;bubbleFor=null;canvas.classList.remove('pick-hover');return;}
 if(seq&&seq.opt.pair)aimPair();
 if(now-dayCheck>60000){dayCheck=now;isNight=nightNow();if(letterDone&&save.lastLetter!==today()&&letterT<0){letterDone=false;letterStart=now+20000;}}
 // momo & tori
 live('momo',now,dt);momo.userData.anim(t,ST.momo,dt);
 const nar=Math.min(1,camera.aspect/1.2),a=t*.00055;tori.position.set(ship.position.x+Math.cos(a)*2.9*Math.max(.55,nar),ship.position.y+1.1+Math.sin(t*.0019)*.25*A,ship.position.z+Math.sin(a)*1.6);if(ST.tori.react>0)toriSpin=easeInOut(ST.tori.ru)*TAU*2;else toriSpin=0;const tl=faceTarget(ST.tori,.6);tori.rotation.y=Math.atan2(tl.x-tori.position.x,tl.z-tori.position.z)+toriSpin;live('tori',now,dt);tori.userData.anim(t,ST.tori,dt);
 // candies
 stepCandy(t,now,nar);
 // shooting star
 if(shootT<0&&now>shootNext){if(window.SpaceFX?.active){shootNext=now+30000;}else{shootT=0;wished=false;const left=Math.random()<.5;shootFrom.set(left?-26:26,rand(6,11),rand(-28,-12));shootTo.set(left?14:-14,rand(-1,4),shootFrom.z+rand(-4,4));shooting.visible=true;}}
 if(shootT>=0){shootT+=dt/(reduced?4200:2600);const k=Math.min(1,shootT);shooting.position.lerpVectors(shootFrom,shootTo,k);tmp.subVectors(shootTo,shootFrom);shooting.rotation.z=Math.atan2(tmp.y,tmp.x);sHead.rotation.z=t*.01;shooting.scale.setScalar(wished?1.3:1);if(shootT>=1){shootT=-1;shooting.visible=false;shootNext=now+rand(20000,38000);}}
 // whale
 if(whaleT<0&&now>whaleNext){whaleT=0;whaleSang=false;whale.visible=true;whale.userData.dir=Math.random()<.5?1:-1;ST.gureum.next=now+rand(2500,5000);}
 if(whaleT>=0){whaleT+=dt/30000;const d=whale.userData.dir,k=whaleT;whale.position.set(d*(-34+68*k),7.5+Math.sin(k*9)*1.2,-30);whale.rotation.y=d>0?0:Math.PI;live('gureum',now,dt);whale.userData.anim(t,ST.gureum,dt);if(whaleT>=1){whaleT=-1;whale.visible=false;whaleNext=now+rand(80000,130000);}}
 // penguin: letter run or home near Earth
 const nearEarth=departureEarth.visible&&S.originId==='earth'&&info.earthDistance<260;
 if(!letterDone&&letterT<0&&now>letterStart){if(window.Visitors?.current?.())letterStart=now+15000;else{letterT=0;letterHint=0;}}
 if(letterT>=0&&!letterDone){if(peng.parent!==foreground)foreground.add(peng);letterT+=dt/2500;const k=Math.min(1,letterT),e=1-Math.pow(1-k,3);peng.position.set(-14+(14-4.2*Math.max(.45,nar))*e,4-2*e+Math.sin(t*.003)*.15*A,1+3*e);peng.rotation.y=.5;peng.userData.letter.visible=true;
  // a small bubble tells the player to tap 펭펭 (once on arrival, once more about a minute later); the bubble button also delivers
  if(letterT>=1.1&&letterHint<1&&calm(2500)&&!toastOn()){letterHint=1;hintLetter();}else if(letterT>=26&&letterHint<2&&calm(12000)&&!toastOn()){letterHint=2;hintLetter();}}
 else if(letterT>=0&&letterDone){if(now<letterLeave){peng.position.y=2+Math.sin(t*.003)*.15*A;peng.userData.letter.visible=false;}else{peng.position.x+=dt*.012;peng.position.y+=dt*.004;peng.userData.letter.visible=false;if(peng.position.x>18){letterT=-1;}}}
 else if(nearEarth){if(peng.parent!==departureEarth)departureEarth.add(peng);peng.position.set(7.8,2.6+Math.sin(t*.0025)*.3*A,4);peng.rotation.y=-.3;peng.userData.letter.visible=!letterDone;}
 else if(peng.parent)peng.parent.remove(peng);
 if(peng.parent){live('pengpeng',now,dt);peng.userData.anim(t,ST.pengpeng,dt);}
 // residents at the destination
 const D=info.displayDistance,pid=s.destination.id;
 mallang.visible=pid==='mars'&&D<420;if(mallang.visible){mallang.position.copy(planet.position).add(tmp.set(-9.5*Math.max(.5,nar),-3.6,5));{const ml=faceTarget(ST.mallang,.5);mallang.lookAt(ml.x,mallang.position.y,ml.z);}live('mallang',now,dt);mallang.userData.anim(t,ST.mallang,dt);}
 if(pid!=='mars'||D>=420)kongiGuest=false;if(kongiGuest&&kongiGuestEnd&&now>kongiGuestEnd&&!(seq&&seq.opt.guest)){kongiGuest=false;kongiGuestEnd=0;}kongi.visible=(pid!=='mars'||kongiGuest)&&D<420;if(kongi.visible){const o=t*.00018,gx=kongiGuest?10.5:-10.5;kongi.position.copy(planet.position).add(tmp.set((gx+Math.cos(o*3)*1.2)*Math.max(.5,nar),-1.5+Math.sin(o*2)*.6,5));{const kl=faceTarget(ST.kongi,.5);kongi.lookAt(kl.x,kongi.position.y,kl.z);}live('kongi',now,dt);kongi.userData.anim(t,ST.kongi,dt);}
 stepExtras(now);
 // bubble follows its speaker
 if(bubbleFor){const xs=SPEAK[bubbleFor],o=xs?xs.obj:models[bubbleFor],vis=xs?(xs.visible?xs.visible():shown(o)):o.visible&&(bubbleFor!=='pengpeng'||peng.parent);const sp=screenOf(o);if(!vis||!sp.ok){hideBubble();}else{const bw=bubble.offsetWidth,hw=bw/2+10,cx=Math.max(hw,Math.min(S.size.width-hw,sp.x));bubble.style.left=cx+'px';bubble.style.setProperty('--tail',Math.round(Math.max(30,Math.min(bw-30,sp.x-cx+bw/2)))+'px');const bh=bubble.offsetHeight,want=sp.y-(xs?xs.dy||80:bubbleFor==='gureum'?110:bubbleFor==='momo'?60:70),lb=headerBottom(now),minTop=Math.max(bh+24,lb+bh+22);let top,below=false;
   const wasBelow=bubble.classList.contains('below'),slack=wasBelow?24:56; // a little overlap with the speaker's head is fine; hysteresis stops flip-flopping while it bobs
   if(want>=minTop)top=Math.min(S.size.height-10,want);else if(want>=minTop-slack)top=minTop;else{const bt=Math.max(lb+22,sp.y+34);if(lb>0&&bt+bh<=S.size.height-10){below=true;top=bt;}else top=minTop;}
   if(bubble.classList.contains('below')!==below)bubble.classList.toggle('below',below);bubble.style.top=top+'px';}}
});

/* ---------- cozy nebula backdrop ---------- */
[['#ff9fd2',-700,260,-1300,1500],['#9f8cff',800,-120,-1500,1700],['#7fe0d0',150,520,-1700,1300]].forEach(([c,x,y,z,s])=>{const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,y,z);sp.scale.set(s,s*.7,1);foreground.add(sp);});

/* ---------- paints ---------- */
const PAINTS=[['peach','복숭아','#ffb3a1',0],['mint','민트','#9fe3c9',15],['lavender','라벤더','#c8b6ff',15],['lemon','레몬','#ffe08a',20],['sky','하늘','#9fd6ff',20],['strawberry','딸기우유','#ff9fc4',30]];
function applyPaint(){const p=PAINTS.find(x=>x[0]===save.paint)||PAINTS[0];S.paintMat.color.set(p[2]);}
applyPaint();

/* ---------- friends panel ---------- */
let portraits=null;
function makePortraits(){portraits={};let r;try{r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){return;}r.setSize(150,150);r.outputColorSpace=T.SRGBColorSpace;const sc=new T.Scene();sc.add(new T.AmbientLight('#ffffff',1.4));const dl=new T.DirectionalLight('#ffffff',2.2);dl.position.set(2,3,4);sc.add(dl);const cam=new T.PerspectiveCamera(30,1,.1,100);
 const frame={momo:[0,.45,4.2,.4],tori:[0,0,4,0],pengpeng:[0,0,4,0],gureum:[0,0,11,0],mallang:[0,-.1,6.5,0],kongi:[0,-.3,6.5,0]};
 models.tori.userData.faceDraw('happy:0');
 for(const id of ORDER){const src=models[id],ud=src.userData;src.userData={pick:id};const c=src.clone(true);src.userData=ud;c.position.set(0,0,0);c.rotation.set(0,id==='gureum'?-.9:id==='momo'?.25:0,0);c.scale.setScalar(1);c.visible=true;
  // portrait pose: neutral rig, open eyes, no sleepy extras
  c.traverse(o=>{o.visible=!o.userData.alt;if(o.userData.bs)o.scale.set(...o.userData.bs);if(o.isGroup&&o!==c&&o.rotation.order==='YXZ')o.rotation.set(0,0,0);});c.traverse(o=>{if(o.userData.rig){o.rotation.set(0,0,0);o.position.set(0,0,0);}else if(o.userData.baseY!==undefined&&o!==c){o.position.y=o.userData.baseY;if(o.userData.s)o.scale.setScalar(o.userData.s);}});
  sc.add(c);const [x,y,z,ly]=frame[id];cam.position.set(x,y+.3,z);cam.lookAt(0,ly||y,0);r.render(sc,cam);portraits[id]=r.domElement.toDataURL();sc.remove(c);}
 models.tori.userData.faceReset();r.dispose();r.forceContextLoss?.();}
function hearts(n){return Array.from({length:10},(_,i)=>`<i class="${i<n?'on':''}">♥</i>`).join('');}
const BOND=[[0,'처음 만난 사이'],[3,'친한 친구'],[6,'단짝 친구'],[9,'영원한 별친구']];
const bond=h=>BOND.filter(b=>h>=b[0]).at(-1)[1];
const MOOD_TEXT={normal:'기분 좋아요',happy:'싱글벙글',surprised:'깜짝!',sleepy:'꾸벅꾸벅 졸려요',love:'두근두근'};
function render(){if(!portraits)makePortraits();const el=$('friendsBody');if(!el)return;const allItems=ORDER.flatMap(id=>CAST[id].items.map(([iid,icon,label],slot)=>({iid,icon,label,from:id,bday:slot===3})));
 el.innerHTML=`<div class="dust-row"><span>내 별가루</span><b>✦ ${save.stardust}</b><small>별사탕 +1 (별가루 병 5개마다 +5) · 별똥별 +3 · 하루 첫 인사 +2 · 편지 +3 · 고래 노래 +5</small></div>
 <h3>친구들 <small>${ORDER.filter(id=>save.met[id]).length} / ${ORDER.length}</small></h3><div class="friend-grid">${ORDER.map(id=>{const c=CAST[id],met=!!save.met[id],h=heartsOf(id),mood=isNight&&id!=='gureum'?'sleepy':'normal';return `<div class="friend-card ${met?'':'unknown'}" style="--c:${c.color}"><span class="pic"><img class="${met?'':'sil'}" alt="${met?c.name:'아직 만나지 못한 친구'}" src="${portraits?.[id]||''}"></span><b>${met?c.name:'???'}</b><small>${met?c.kind:'어디서 만날 수 있을까?'}</small><div class="hearts" aria-label="친밀도 ${h}/10">${hearts(h)}</div>${met?`<span class="fr-bond">${bond(h)}</span><span class="fr-mood" data-mood="${mood}">${MOOD_TEXT[mood]}</span>`:''}<span class="where">📍 ${c.home}</span>${met&&save.talked[id]===today()?'<span class="done">오늘 인사 완료</span>':''}</div>`;}).join('')}</div>
 <h3>보물 상자 <small>${save.items.length} / ${allItems.length}</small></h3><div class="item-grid">${allItems.map(it=>{const got=save.items.some(i=>i.id===it.iid);return `<div class="item ${got?'':'locked'}" title="${got?it.label+' · '+CAST[it.from].name+'의 선물':it.bday?'친구의 생일에 받을 수 있어요':'친밀도를 올리면 받을 수 있어요'}"><span>${got?it.icon:'?'}</span><small>${got?it.label:'???'}</small></div>`;}).join('')}</div>
 <h3>우주선 페인트 가게 <small id="shopMsg" role="status"></small></h3><div class="shop-grid">${PAINTS.map(([id,label,color,cost])=>{const own=save.owned.includes(id),on=save.paint===id;return `<button class="paint ${on?'on':''}" data-paint="${id}" style="--p:${color}"><i></i><b>${label}</b><small>${on?'칠하는 중':own?'칠하기':`✦ ${cost}`}</small></button>`;}).join('')}</div>
 <p class="footnote">우주선 옆의 모모와 토리를 눌러 말을 걸어 보세요. 친구들은 눌러 주면 저마다 반응하고, 밤(22시~5시)에는 꾸벅꾸벅 졸아요. 가끔 콩알호 곁에 오는 별사탕과 별똥별도 누를 수 있어요. 친구들의 기록은 일기와 따로 이 브라우저에 저장돼요.</p>`;
 el.querySelectorAll('[data-paint]').forEach(b=>b.onclick=()=>{const p=PAINTS.find(x=>x[0]===b.dataset.paint);if(!p)return;if(!save.owned.includes(p[0])){if(save.stardust<p[3]){$('shopMsg').textContent=`별가루가 ${p[3]-save.stardust}개 더 필요해요 ✦`;return;}save.stardust-=p[3];save.owned.push(p[0]);}save.paint=p[0];applyPaint();persist();render();$('shopMsg').textContent=`콩알호를 ${p[1]}색으로 칠했어요!`;});
 renderExtras(el);}
/* ---------- v3 panel sections (built with DOM + textContent only) ---------- */
const SECTIONS=[],OPEN=new Set(['req']);
function h(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function section(key,title,badge){const d=h('details','fr-sec');d.dataset.key=key;d.open=OPEN.has(key);const s=h('summary');s.append(h('span','fr-sec-title',title));if(badge!=null)s.append(h('small','fr-sec-badge',String(badge)));d.append(s);d.addEventListener('toggle',()=>{if(d.open)OPEN.add(key);else OPEN.delete(key);});const body=h('div','fr-sec-body');d.append(body);return{d,body};}
function bar(v,max,color){const b=h('span','fr-bar');b.setAttribute('role','progressbar');b.setAttribute('aria-valuemin','0');b.setAttribute('aria-valuemax',String(max));b.setAttribute('aria-valuenow',String(v));const i=h('i');i.style.width=Math.round(Math.max(0,Math.min(1,v/Math.max(1,max)))*100)+'%';if(color)i.style.background=color;b.append(i);return b;}
function daysUntil(md){const now=new Date(),y=now.getFullYear(),[m,d]=md.split('-').map(Number);let t=new Date(y,m-1,d);const t0=new Date(y,now.getMonth(),now.getDate());if(t<t0)t=new Date(y+1,m-1,d);return Math.round((t-t0)/864e5);}
function renderExtras(el){const box=h('div','fr-extras'),grid=el.querySelector('.friend-grid');if(grid)grid.after(box);else el.append(box);
 // 1) requests
 {const {d,body}=section('req','📋 친구들의 부탁',`${save.req.length} / 3`);
  if(!save.req.length)body.append(h('p','fr-empty','아직 받은 부탁이 없어요. 친구에게 말을 걸면 가끔 작은 부탁을 해요.'));
  save.req.forEach((r,i)=>{const c=CAST[r.who],card=h('div','fr-req'+(r.done?' done':''));card.style.setProperty('--c',c.color);
   const pic=h('img','fr-face');pic.alt='';pic.src=portraits?.[r.who]||'';const main=h('div','fr-req-main');
   main.append(h('b',null,`${REQ_INFO[r.kind][3]} ${reqLabel(r)}`),h('small',null,`${c.name}의 부탁 · ${r.done?'다 했어요!':Date.now()>r.until-864e5?'내일까지':'모레까지'}`));
   const row=h('div','fr-req-row');row.append(bar(r.prog,r.need,c.color),h('span','fr-req-num',`${r.prog} / ${r.need}`),h('span','fr-reward',`♥+1 ✦+${REQ_INFO[r.kind][1]}`));main.append(row);
   const btn=h('button','fr-req-btn');btn.type='button';
   if(r.done){btn.textContent='💝 고마움 받기';btn.onclick=()=>claimReq(i);}
   else if(r.kind==='journal'){btn.textContent='📓 일기 쓰기';btn.onclick=()=>Game.open('journal');}
   else if(r.kind==='voyage'){btn.textContent='🗺 목적지';btn.onclick=()=>Game.open('destinations');}
   else if(r.kind==='codex'&&typeof window.Codex?.open==='function'){btn.textContent='📖 도감';btn.onclick=()=>{try{window.Codex.open();}catch(e){}};}
   else btn.hidden=true;
   card.append(pic,main,btn);body.append(card);});
  const foot=h('div','fr-req-foot'),ask=h('button','fr-ask','💬 부탁 있는 친구 찾기'),msg=h('small','fr-ask-msg');ask.type='button';msg.setAttribute('role','status');
  ask.onclick=()=>{const t=askAround();msg.textContent=t;if(t.includes(':'))setTimeout(render,1600);};foot.append(ask,msg,h('small','fr-stat',`지금까지 들어준 부탁 ${save.reqDone}개`));body.append(foot);box.append(d);}
 // 2) friendship levels
 {const met=ORDER.filter(id=>save.met[id]),{d,body}=section('bond','💞 우정 단계',`${met.filter(id=>heartsOf(id)>=9).length} / ${ORDER.length} 별친구`);
  if(!met.length)body.append(h('p','fr-empty','친구를 만나면 우정 단계가 여기에 보여요.'));
  for(const id of met){const c=CAST[id],hv=heartsOf(id),nx=BOND.find(b=>b[0]>hv),row=h('div','fr-bond-row');row.style.setProperty('--c',c.color);
   const pic=h('img','fr-face');pic.alt='';pic.src=portraits?.[id]||'';const main=h('div','fr-req-main');
   const top=h('div','fr-bond-top');top.append(h('b',null,c.name),h('span','fr-bond-tag',bond(hv)),h('span','fr-req-num',`♥ ${hv} / 10`));
   const prev=BOND.filter(b=>hv>=b[0]).at(-1)[0];main.append(top,bar(nx?hv-prev:1,nx?nx[0]-prev:1,c.color),
    h('small',null,nx?`'${nx[1]}'까지 ♥ ${nx[0]-hv} · 새 이야기가 열려요`:'최고 단계! 둘만의 이야기가 모두 열렸어요 ✨'));
   row.append(pic,main);body.append(row);}
  body.append(h('small','fr-hint','하루 첫 인사 ♥+1 · 부탁 들어주기 ♥+1 · 생일 축하 ♥+1. ♥1·4·8에 선물, ♥3·6·9에 새 단계가 열려요.'));box.append(d);}
 // 3) birthdays
 {const list=[...ORDER.map(id=>({id,name:CAST[id].name,emoji:EMOJI[id],md:BDAY[id],met:!!save.met[id],why:BDAY_NOTE[id]})),...XBDAY.map(b=>{let m=false;try{m=!!b.met?.();}catch(e){}return{id:b.id,name:String(b.name||''),emoji:String(b.emoji||'🎁'),md:b.md,met:m,why:String(b.why||'')};})].map(b=>({...b,dd:daysUntil(b.md)})).sort((a,b)=>(b.met-a.met)||a.dd-b.dd);
  const todayN=list.filter(b=>b.dd===0&&b.met).length,{d,body}=section('bday','🎂 생일 달력',todayN?'오늘 생일!':`다음 D-${list.find(b=>b.met)?.dd??'?'}`);
  const ul=h('ul','fr-bday');for(const b of list){const li=h('li',b.dd===0&&b.met?'today':'');const [m,dd]=b.md.split('-').map(Number);
   li.append(h('span','fr-bday-e',b.met?b.emoji:'❔'),h('b',null,b.met?b.name:'???'),h('small',null,b.met?`${m}월 ${dd}일${b.why?' · '+b.why:''}`:'만나면 생일을 알려 줄게요'),h('span','fr-dday',b.met?(b.dd===0?'오늘! 🎉':`D-${b.dd}`):''));ul.append(li);}
  body.append(ul,h('small','fr-hint','생일날 콩알호에 오면 축하 파티가 열리고 생일 선물을 받아요.'));box.append(d);}
 // 4) album of pair moments
 {const seen=PAIRS.filter(p=>save.album.includes(p.id)),{d,body}=section('album','📸 친구들의 순간',`${seen.length} / ${PAIRS.length}`);
  const wrap=h('div','fr-album');for(const p of seen){const chip=h('span','fr-chip');chip.append(h('i',null,p.w.map(id=>EMOJI[id]||'').join('')),document.createTextNode(' '+p.t));wrap.append(chip);}
  body.append(seen.length?wrap:h('p','fr-empty','친구들이 서로 이야기하는 순간을 보면 여기에 모여요.'),h('small','fr-hint',`아직 못 본 순간 ${PAIRS.length-seen.length}개 · 친구를 눌러 보면 가끔 곁의 친구와 이야기해요. 시간대·계절·목적지에 따라 이야기가 달라요.`));box.append(d);}
 for(const fn of SECTIONS){try{fn(box,{section,h,bar});}catch(e){console.error(e);}}}
function updateDust(){const d=$('dustCount');if(d)d.textContent=save.stardust;}
updateDust();
window.Friends={render,get save(){return save;},talk,cast:CAST,get moods(){const o={};for(const id of ORDER)o[id]=ST[id].mood;return o;},
 // v3 API for visitors.js and others
 order:ORDER.slice(),kit:{P,sph,eye,mouth,cheeks,face,updateFace,inkDot,shine,blushBase,glowTex,zz,sleepZ,easeInOut},
 speaker(id,spec){if(typeof id==='string'&&spec&&spec.obj)SPEAK[id]=spec;},
 say(id,line){if(!SPEAK[id]&&!CAST[id])return false;if(seq)endSeq(false);say(id,typeof line==='string'?{t:line}:line);return true;},
 hideBubble(id){if(!id||bubbleFor===id)hideBubble();},
 pickable(obj,id,fn){if(obj&&typeof id==='string'&&typeof fn==='function'){obj.userData.pick=id;XPICK.set(id,{obj,fn});}},
 playSeq,calm,get busy(){return!!seq;},get eventActive(){return(letterT>=0&&letterT<1.2&&!letterDone)||(!letterDone&&letterT<0&&performance.now()>letterStart-15000)||whaleT>=0||!!seq;},present:id=>CAST[id]?present(id)&&onScreen(id):speakerOk(id),screenOf:o=>({...screenOf(o)}),burst,note,josa,moonPhase,skyToday,
 // SpaceFX calls this when a sky shooting star is wished on; returns true after showing its own toast
 wish(x,y){const ok=Number.isFinite(x)&&Number.isFinite(y);buzz([20,40,20]);wishReward(ok?x:undefined,ok?y:undefined);note(pick(['소원을 빌었어요! 꼭 이루어질 거예요 🌠','별똥별에 소원이 닿았어요 ✨','반짝! 소원이 하늘에 닿았어요 🌠']));return true;},
 event(kind,arg){if(Object.prototype.hasOwnProperty.call(REQ_INFO,kind)&&kind!=='hello'&&kind!=='voyage')reqEvent(kind,arg);},
 addDust(n,x,y){n=Math.floor(n);if(n>0&&n<1000)addDust(n,x,y);},spendDust(n){n=Math.floor(n);if(!(n>0)||save.stardust<n)return false;save.stardust-=n;persist();return true;},get dust(){return save.stardust;},
 // true when the friends save was unreadable this load (its text was kept as FKEY-corrupt) or could not be kept (writes blocked)
 get recovered(){return recovered||storeBroken;},
 // small save of another module stored inside the friends save (so export/import carries it); the module re-validates it on load
 ext(key){return key==='visitors'&&save.ext.visitors&&typeof save.ext.visitors==='object'?save.ext.visitors:null;},setExt(key,v){if(key==='visitors'&&v&&typeof v==='object'&&!Array.isArray(v)){save.ext.visitors=v;persist();}},
 addSection(fn){if(typeof fn==='function')SECTIONS.push(fn);},addBirthday(b){if(b&&typeof b.id==='string'&&/^\d{2}-\d{2}$/.test(b.md))XBDAY.push(b);},refresh:refreshIfOpen,openSection(key){OPEN.add(key);Game.open('friends');setTimeout(()=>document.querySelector(`#friendsBody details[data-key="${key}"]`)?.scrollIntoView({block:'start',behavior:reduced?'auto':'smooth'}),60);},
 pairs:PAIRS.length};
// QA only (?qa=3d): force a pair moment / request / birthday party for testing
if(FKEY.endsWith('-qa'))window.Friends.qa={pair(id){const p=PAIRS.find(x=>x.id===id);if(!p)return false;if(seq)endSeq(false);hideBubble();lastSay=0;startPair(p,ctx());return true;},offer:id=>{save.reqNext=0;return offerReq(id);},ask:()=>{save.reqNext=0;return askAround();},party:id=>{if(seq)endSeq(false);hideBubble();celebrate(id);return true;},levelUp:id=>levelUp(id,heartsOf(id)),candy(){if(candyT<0)spawnCandy(performance.now()-6000);const sp=screenOf(candy);return{visible:candy.visible,x:sp.x,y:sp.y,ok:sp.ok,jar:save.jar,dust:save.stardust};},get seq(){return seq?{i:seq.i,n:seq.list.length}:null;},eligible(){return eligiblePairs(ctx()).map(p=>p.id);}};
})();

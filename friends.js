/* 별 사이의 친구들 — original characters & cozy interactions (all designs are this project's own).
 * Saved under a separate key so the diary save (star-diary-v1) is never touched. */
(function(){
'use strict';
const S=window.Space;if(!S)return;
const {T,camera,canvas,foreground,world,planet,ship,shipHead,departureEarth,toon,outline,starGeo}=S;
const $=id=>document.getElementById(id);
const FKEY=(typeof KEY==='string'&&KEY.includes('qa'))?'star-diary-friends-v1-qa':'star-diary-friends-v1';
const today=()=>new Date().toLocaleDateString('sv-SE');
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let save={version:1,stardust:0,hearts:{},met:{},talked:{},items:[],paint:'peach',owned:['peach'],wishes:0,lastLetter:'',letters:0};
// Saved data is untrusted: copy only known fields with checked types/ranges.
function cleanSave(v){const o={version:1,stardust:0,hearts:{},met:{},talked:{},items:[],paint:'peach',owned:['peach'],wishes:0,lastLetter:'',letters:0};if(!v||typeof v!=='object'||v.version!==1)return o;const int=(x,max)=>Number.isFinite(x)?Math.max(0,Math.min(max,Math.floor(x))):0,ID=/^[a-z][a-z0-9-]{0,31}$/,DATE=/^\d{4}-\d{2}-\d{2}$/;
 o.stardust=int(v.stardust,1e7);o.wishes=int(v.wishes,1e7);o.letters=int(v.letters,1e7);
 for(const k of ['hearts','met','talked'])if(v[k]&&typeof v[k]==='object'&&!Array.isArray(v[k]))for(const [id,val] of Object.entries(v[k]).slice(0,64)){if(!ID.test(id))continue;if(k==='hearts')o.hearts[id]=int(val,10);else if(typeof val==='string'&&DATE.test(val))o[k][id]=val;}
 const ids=x=>Array.isArray(x)?[...new Set(x.filter(y=>typeof y==='string'&&ID.test(y)))]:[];const seen=new Set();
 // gifts are stored as {id,at,from}; very old saves may hold plain id strings
 o.items=(Array.isArray(v.items)?v.items:[]).map(y=>typeof y==='string'?{id:y,at:0,from:''}:y).filter(y=>y&&typeof y==='object'&&typeof y.id==='string'&&ID.test(y.id)&&!seen.has(y.id)&&seen.add(y.id)).slice(0,200).map(y=>({id:y.id,at:int(y.at,8.64e15),from:typeof y.from==='string'&&ID.test(y.from)?y.from:''}));o.owned=[...new Set(['peach',...ids(v.owned)])].slice(0,20);
 o.paint=typeof v.paint==='string'&&o.owned.includes(v.paint)?v.paint:'peach';o.lastLetter=typeof v.lastLetter==='string'&&DATE.test(v.lastLetter)?v.lastLetter:'';return o;}
try{const raw=localStorage.getItem(FKEY);if(raw)save=cleanSave(JSON.parse(raw));}catch(e){/* keep defaults */}
function persist(){try{localStorage.setItem(FKEY,JSON.stringify(save));}catch(e){}updateDust();}

/* ---------- tiny modelling helpers ---------- */
function P(geo,mat,pos,parent,ink=1.07){const m=new T.Mesh(geo,mat);m.position.set(...pos);parent.add(m);if(ink)outline(m,ink);return m;}
const sph=(r,w=24,h=18)=>new T.SphereGeometry(r,w,h);
const inkDot=new T.MeshBasicMaterial({color:'#2b2140'}),shine=new T.MeshBasicMaterial({color:'#ffffff'}),blush=new T.MeshBasicMaterial({color:'#ff9fb8',transparent:true,opacity:.75});
function eyes(g,y,z,gap,r=.06,mat=inkDot){for(const x of [-gap,gap]){const e=P(sph(r,14,10),mat,[x,y,z],g,0);e.scale.z=.6;P(sph(r*.38,8,6),shine,[x+r*.3,y+r*.35,z+r*.5],g,0);}}
function cheeks(g,y,z,gap,r=.07){for(const x of [-gap,gap]){const c=P(sph(r,12,8),blush,[x,y,z],g,0);c.scale.set(1,.55,.3);}}
function faceTexture(draw){const c=document.createElement('canvas');c.width=c.height=128;const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.draw=(expr)=>{draw(c.getContext('2d'),expr);tex.needsUpdate=true;};return tex;}

/* ---------- characters ---------- */
const CAST={
 momo:{name:'모모',kind:'꼬마 우주인',home:'콩알호 조종석',color:'#ffb3a1',
  items:[['momo-badge','🎖️','모모의 별 배지'],['momo-photo','📷','콩알호 기념사진'],['momo-cocoa','☕','별빛 코코아']]},
 tori:{name:'토리',kind:'노래하는 도우미 로봇',home:'콩알호 주변',color:'#9fe3c9',
  items:[['tori-bolt','🔩','반짝 나사'],['tori-chip','💾','토리의 노래 칩'],['tori-battery','🔋','꼬마 배터리']]},
 pengpeng:{name:'펭펭',kind:'우주 펭귄 우체부',home:'지구 근처 · 하루 한 번 편지 배달',color:'#8fb4ff',
  items:[['peng-letter','✉️','첫 번째 편지'],['peng-box','📮','미니 우체통'],['peng-scarf','🧣','털목도리']]},
 gureum:{name:'구름이',kind:'별바다 고래',home:'가끔 우주를 지나가요',color:'#a9d8ff',
  items:[['whale-shell','🐚','우주 소라'],['whale-song','🎵','고래 노래 악보'],['whale-cloud','☁️','구름 한 조각']]},
 mallang:{name:'말랑이네',kind:'화성 젤리 외계인 가족',home:'화성에 가까워지면',color:'#b8f08a',
  items:[['jelly-drop','🫧','말랑 젤리 방울'],['jelly-sand','🧪','화성 모래 유리병'],['jelly-candy','🍬','젤리 사탕']]},
 kongi:{name:'콩이',kind:'작은 달의 토끼',home:'목성·별 관측 지점의 작은 달',color:'#ffd6e6',
  items:[['kongi-cake','🍡','달떡'],['kongi-carrot','🥕','별당근'],['kongi-moon','🌙','초승달 조각']]}
};
const ORDER=['momo','tori','pengpeng','gureum','mallang','kongi'];
const models={};

function buildMomo(){const g=new T.Group(),suit=toon('#fff6ea'),peach=toon('#ffb3a1'),visor=new T.MeshPhongMaterial({color:'#2e2a63',shininess:150,specular:'#ffffff'}),glow=new T.MeshBasicMaterial({color:'#8ff3ff'});
 P(new T.CapsuleGeometry(.3,.28,8,16),suit,[0,0,0],g);P(sph(.13),toon('#ffd96b'),[0,.05,.28],g,1.12);
 P(sph(.48,32,24),suit,[0,.66,0],g);const v=P(sph(.38,32,24),visor,[0,.66,.22],g,0);v.scale.set(1,.78,.76);
 for(const x of [-.12,.12]){const e=P(sph(.065,12,8),glow,[x,.69,.5],g,0);e.scale.set(.8,1.25,.4);}cheeks(g,.52,.44,.24,.06);
 P(new T.CylinderGeometry(.02,.02,.32,8),suit,[0,1.2,0],g,0);P(sph(.09),peach,[0,1.38,0],g,1.15);
 const arms=[];for(const x of [-1,1]){const a=new T.Group();a.position.set(x*.33,.12,0);g.add(a);P(new T.CapsuleGeometry(.09,.2,6,10),suit,[x*.08,-.12,0],a).rotation.z=x*.5;P(sph(.1),peach,[x*.16,-.27,0],a,1.1);arms.push(a);
  P(new T.CapsuleGeometry(.1,.12,6,10),suit,[x*.14,-.42,0],g);P(sph(.12),peach,[x*.15,-.56,.04],g,1.1);}
 P(new T.CapsuleGeometry(.2,.25,6,12),toon('#c8b6ff'),[0,.12,-.3],g);
 g.userData.anim=(t,k)=>{g.rotation.y+=((k.wave>0?.35:Math.PI)-g.rotation.y)*.12;arms[1].rotation.z=(k.wave>0?Math.sin(t*.02)*.8+1.6:Math.sin(t*.002)*.12);arms[0].rotation.z=-Math.sin(t*.002)*.12;g.position.y=g.userData.baseY+Math.sin(t*.003)*.03;};
 return g;}
function buildTori(){const g=new T.Group(),shell=toon('#f4fbff'),mint=toon('#8fe0c4');const face=faceTexture((c,expr)=>{c.fillStyle='#24305a';c.beginPath();c.roundRect(4,14,120,100,40);c.fill();c.strokeStyle='#8ff3ff';c.fillStyle='#8ff3ff';c.lineWidth=10;c.lineCap='round';
  const E={happy:()=>{for(const x of [40,88]){c.beginPath();c.arc(x,66,14,Math.PI*1.1,Math.PI*1.9);c.stroke();}},love:()=>{c.fillStyle='#ff9fc4';for(const x of [40,88]){c.font='40px sans-serif';c.textAlign='center';c.fillText('♥',x,80);}},wow:()=>{for(const x of [40,88]){c.beginPath();c.arc(x,62,13,0,7);c.stroke();}},normal:()=>{for(const x of [40,88]){c.beginPath();c.ellipse(x,62,9,14,0,0,7);c.fill();}}};(E[expr]||E.normal)();c.fillStyle='#ff9fb8';c.globalAlpha=.6;c.beginPath();c.ellipse(24,90,12,6,0,0,7);c.ellipse(104,90,12,6,0,0,7);c.fill();c.globalAlpha=1;});face.draw('normal');
 const body=P(sph(.5,32,24),shell,[0,0,0],g);body.scale.set(1,1.12,.95);const screen=new T.Mesh(new T.CircleGeometry(.34,32),new T.MeshBasicMaterial({map:face}));screen.position.set(0,.08,.47);screen.scale.y=.85;g.add(screen);
 P(new T.TorusGeometry(.5,.06,10,40),mint,[0,-.18,0],g,0).rotation.x=Math.PI/2;
 P(new T.CylinderGeometry(.04,.04,.22,8),mint,[0,.62,0],g,0);const prop=new T.Group();prop.position.set(0,.74,0);g.add(prop);for(let i=0;i<3;i++){const b=P(sph(.16,12,8),toon('#ffd96b'),[0,0,0],prop,0);b.scale.set(1.5,.15,.45);b.position.set(Math.cos(i*2.09)*.18,0,Math.sin(i*2.09)*.18);b.rotation.y=-i*2.09;}
 for(const x of [-1,1]){P(new T.CapsuleGeometry(.05,.22,6,8),mint,[x*.55,-.08,0],g,0).rotation.z=x*.6;P(sph(.09),mint,[x*.68,-.22,.02],g,1.1);}
 const hover=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glowCanvas()),color:'#8ff3ff',transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));hover.position.y=-.72;hover.scale.set(.9,.45,1);g.add(hover);
 g.userData.face=face;g.userData.anim=(t,k)=>{prop.rotation.y=t*.025;g.rotation.z=Math.sin(t*.0017)*.08;};
 return g;}
function buildPenguin(){const g=new T.Group(),navy=toon('#3d4f8f'),white=toon('#fffaf0'),orange=toon('#ffb35c'),red=toon('#ff7f7f');
 const b=P(new T.CapsuleGeometry(.36,.32,8,16),navy,[0,0,0],g);b.scale.z=.9;const belly=P(sph(.32,24,16),white,[0,-.05,.16],g,0);belly.scale.set(.9,1.1,.6);
 eyes(g,.32,.3,.12,.055);cheeks(g,.22,.3,.2,.055);const beak=P(new T.ConeGeometry(.07,.16,12),orange,[0,.24,.38],g,1.1);beak.rotation.x=Math.PI/2;
 const cap=P(new T.CylinderGeometry(.24,.28,.14,20),red,[0,.6,0],g);P(new T.CylinderGeometry(.16,.16,.03,16,1,false,0,Math.PI),red,[0,.54,.2],g,0).rotation.x=.2;P(sph(.05),toon('#ffd96b'),[0,.62,.27],g,0);
 const wings=[];for(const x of [-1,1]){const w=P(sph(.2,14,10),navy,[x*.38,.02,0],g);w.scale.set(.35,1,.6);wings.push(w);P(sph(.1),orange,[x*.14,-.58,.08],g,1.1).scale.set(1,.5,1.4);}
 const bag=P(new T.BoxGeometry(.32,.26,.12),toon('#c99a6b'),[.32,-.18,.2],g);bag.rotation.y=-.4;const letter=P(new T.BoxGeometry(.22,.14,.02),white,[.32,-.02,.24],g,1.15);letter.rotation.set(0,-.4,.15);
 for(const x of [-1,1]){P(new T.CylinderGeometry(.08,.08,.34,12),toon('#d7dde8'),[x*.12,-.02,-.38],g);const f=new T.Mesh(new T.ConeGeometry(.07,.28,10),new T.MeshBasicMaterial({color:'#ffcf6b',transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));f.position.set(x*.12,-.32,-.38);f.rotation.x=Math.PI;f.userData.flame=true;g.add(f);}
 g.userData.letter=letter;g.userData.anim=(t)=>{wings.forEach((w,i)=>w.rotation.z=(i?-1:1)*(.2+Math.sin(t*.012)*.25));g.children.forEach(c=>{if(c.userData.flame)c.scale.y=1+Math.sin(t*.04+c.position.x*9)*.25;});};
 return g;}
function buildWhale(){const g=new T.Group(),blue=toon('#a9d8ff'),belly=toon('#fff4e6'),deep=toon('#7fb6f0');
 const body=P(sph(1,40,28),blue,[0,0,0],g,1.04);body.scale.set(2.2,1.25,1.3);const bel=P(sph(.95,32,20),belly,[.15,-.32,0],g,0);bel.scale.set(1.9,.8,1.15);
 for(const z of [-1,1]){const fin=P(sph(.5,16,12),deep,[.3,-.55,z*1.1],g,1.05);fin.scale.set(.9,.25,.55);fin.rotation.x=z*.5;}
 const tail=new T.Group();tail.position.set(-2.3,.1,0);g.add(tail);P(new T.CapsuleGeometry(.32,.6,6,12),blue,[-.3,0,0],tail).rotation.z=Math.PI/2;for(const z of [-1,1]){const f=P(sph(.6,16,12),deep,[-.85,.15,z*.45],tail,1.05);f.scale.set(.5,.18,.9);f.rotation.y=z*.5;}

 for(const z of [-1,1]){const e=P(sph(.11,14,10),inkDot,[1.62,.22,z*.98],g,0);e.scale.z=.6;P(sph(.04,8,6),shine,[1.7,.27,z*1.02],g,0);const c=P(sph(.13,12,8),blush,[1.75,-.06,z*.92],g,0);c.scale.set(.6,.4,.3);}
 const puff=new T.Group();puff.position.set(.9,1.3,0);g.add(puff);for(let i=0;i<5;i++)P(starGeo(.14,.06,.05),toon(pick(['#ffe48a','#ffffff','#bfe9ff'])),[0,0,0],puff,0).userData.i=i;
 g.userData.anim=(t,k)=>{tail.rotation.y=Math.sin(t*.0022)*.35;g.rotation.z=Math.sin(t*.0011)*.06;puff.children.forEach((s,i)=>{const ph=((t*.0009+i/5)%1);s.position.set(Math.sin(i*1.7)*ph*.7,ph*(k.sing>0?1.9:1.1),Math.cos(i*1.7)*ph*.7);s.scale.setScalar(1-ph*.6);s.rotation.z=t*.003+i;});};
 return g;}
function buildJelly(color){const g=new T.Group(),mat=toon(color,{transparent:true,opacity:.9});const body=P(sph(.5,32,20),mat,[0,0,0],g);body.scale.set(1,.85,1);eyes(g,.12,.42,.15,.07);cheeks(g,.0,.43,.27,.07);
 const mouth=P(new T.TorusGeometry(.06,.018,6,16,Math.PI),inkDot,[0,.0,.47],g,0);mouth.rotation.z=Math.PI;for(const x of [-1,1]){P(new T.CylinderGeometry(.015,.015,.28,6),mat,[x*.16,.5,0],g,0).rotation.z=x*-.4;P(sph(.07),toon('#ffffff'),[x*.23,.64,0],g,1.12);}
 g.userData.body=body;g.userData.anim=(t,k,i)=>{const ph=t*.005+i*2;const sq=Math.abs(Math.sin(ph));g.scale.set(1+(1-sq)*.12,1-(1-sq)*.12+(k.hop>0?.2:0),1+(1-sq)*.12);g.position.y=g.userData.baseY+sq*.35+(k.hop>0?.4:0);};
 return g;}
function buildMallang(){const g=new T.Group();[['#b8f08a',0,0,1.2],['#ffb0d0',-1.3,-.35,.85],['#a8d8ff',1.25,-.4,.75]].forEach(([c,x,y,s],i)=>{const j=buildJelly(c);j.position.set(x,y,0);j.userData.baseY=y;j.scale.setScalar(s);j.userData.idx=i;j.userData.s=s;g.add(j);});
 g.userData.anim=(t,k)=>g.children.forEach((j,i)=>{j.userData.anim(t,k,i);j.scale.multiplyScalar(j.userData.s);});return g;}
function buildKongi(){const g=new T.Group(),moon=toon('#e6dcff'),white=toon('#ffffff'),pink=toon('#ffc4d8');
 const m=P(sph(1.1,32,24),moon,[0,-1.1,0],g,1.04);for(let i=0;i<7;i++){const a=i*1.3,b=.4+i*.25;const c=P(sph(.18+(i%3)*.06,12,8),toon('#cbbcf0'),[Math.cos(a)*Math.sin(b)*1.06,-1.1+Math.cos(b)*1.06,Math.sin(a)*Math.sin(b)*1.06],g,0);c.scale.set(1,.35,1);c.lookAt(0,-1.1,0);}
 const bunny=new T.Group();g.add(bunny);P(sph(.32,24,16),white,[0,.2,0],bunny).scale.set(1,.9,.95);P(sph(.28,24,16),white,[0,.6,.05],bunny);eyes(bunny,.64,.3,.1,.045);cheeks(bunny,.55,.3,.17,.05);P(sph(.03,8,6),pink,[0,.58,.33],bunny,0);
 const ears=[];for(const x of [-1,1]){const e=new T.Group();e.position.set(x*.12,.82,0);bunny.add(e);P(new T.CapsuleGeometry(.07,.32,6,10),white,[0,.2,0],e);P(new T.CapsuleGeometry(.035,.24,6,8),pink,[0,.2,.05],e,0);e.rotation.z=x*-.18;ears.push(e);}
 P(new T.CylinderGeometry(.16,.12,.2,16),toon('#c99a6b'),[.42,.05,.12],bunny);const pestle=P(new T.CylinderGeometry(.035,.035,.42,8),toon('#a7784f'),[.42,.38,.12],bunny,0);pestle.rotation.z=.4;
 g.userData.anim=(t,k)=>{ears.forEach((e,i)=>e.rotation.z=(i?.18:-.18)+Math.sin(t*.004+i)*.1);const pound=Math.max(0,Math.sin(t*.006));pestle.position.y=.3+pound*.15;bunny.position.y=k.hop>0?Math.abs(Math.sin(t*.02))*.4:0;};
 return g;}
function glowCanvas(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),a=x.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'rgba(255,255,255,.9)');a.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=a;x.fillRect(0,0,64,64);return c;}

/* ---------- place characters ---------- */
const momo=buildMomo();momo.scale.setScalar(.74);momo.position.set(0,.02,0);momo.userData.baseY=.02;momo.rotation.y=Math.PI;shipHead.add(momo);models.momo=momo;
const tori=buildTori();tori.scale.setScalar(.62);foreground.add(tori);models.tori=tori;
const peng=buildPenguin();peng.scale.setScalar(1.35);models.pengpeng=peng;
const whale=buildWhale();whale.visible=false;foreground.add(whale);models.gureum=whale;
const mallang=buildMallang();mallang.scale.setScalar(1.5);mallang.visible=false;world.add(mallang);models.mallang=mallang;
const kongi=buildKongi();kongi.scale.setScalar(1.05);kongi.visible=false;world.add(kongi);models.kongi=kongi;
for(const id of ORDER){models[id].userData.pick=id;}
ship.userData.pick='momo';
const fx={};ORDER.forEach(id=>fx[id]={wave:0,spin:0,sing:0,hop:0});

/* konpeito (별사탕) to collect & shooting stars to wish on */
const CANDY=['#ffb3c7','#ffe48a','#a8f0d0','#c8b6ff','#9fd6ff','#ffffff'],candies=[];
for(let i=0;i<6;i++){const m=new T.Mesh(starGeo(.2,.1,.08),toon(CANDY[i%CANDY.length],{emissive:CANDY[i%CANDY.length],emissiveIntensity:.25}));outline(m,1.15);m.userData.pick='candy';m.userData.respawn=0;foreground.add(m);candies.push(m);placeCandy(m);}
function placeCandy(m){let x,y;do{x=rand(-8,8);y=rand(-3.2,4);}while(Math.abs(x)<2.6&&Math.abs(y+1.5)<1.8);m.position.set(x,y,rand(-5,6));m.userData.base=m.position.y;m.userData.phase=Math.random()*9;m.visible=true;}
const shooting=new T.Group();shooting.visible=false;foreground.add(shooting);const sHead=new T.Mesh(starGeo(.45,.2,.12),toon('#fff3a6',{emissive:'#ffe066',emissiveIntensity:.6}));shooting.add(sHead);
const sTrail=new T.Mesh(new T.PlaneGeometry(6,.35),new T.MeshBasicMaterial({map:new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=128;c.height=8;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,128,0);g.addColorStop(0,'rgba(255,240,180,0)');g.addColorStop(1,'rgba(255,240,180,.9)');x.fillStyle=g;x.fillRect(0,0,128,8);return c;})()),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));sTrail.position.x=-3.2;shooting.add(sTrail);
const sHit=new T.Mesh(new T.SphereGeometry(1.6,8,6),new T.MeshBasicMaterial({visible:false}));shooting.add(sHit);shooting.userData.pick='wish';
let shootT=-1,shootNext=performance.now()+rand(9000,16000),shootFrom=new T.Vector3(),shootTo=new T.Vector3(),wished=false;
/* whale & letter events */
let whaleT=-1,whaleNext=performance.now()+12000,whaleSang=false;
let letterLeave=0,letterT=-1,letterDone=save.lastLetter===today(),letterStart=performance.now()+20000;

/* ---------- dialogue ---------- */
function ctx(){const s=Game.snapshot(),c=s.current,hour=new Date().getHours(),left=c&&s.phase==='sailing'?Math.max(0,c.arrivesAt-Date.now()):0;
 const wrote=!!c&&c.entries.some(e=>new Date(e.at).toLocaleDateString('sv-SE')===today());
 return{s,dest:s.destination.name,origin:Astro.names[s.route.origin],phase:s.phase,hour,pct:Math.round(s.realProgress*100),left:left?formatDuration(left):'',wrote,hasVoyage:!!c&&!c.completed};}
function lines(id,k){const night=k.hour>=22||k.hour<5,morning=k.hour>=5&&k.hour<11,L=[];const say=(t,a)=>L.push({t,a});
 if(id==='momo'){say('오늘도 같이 날아줘서 고마워! 콩알호는 언제나 준비 완료야.');say('창밖 좀 봐! 별이 사탕처럼 반짝여~');say('우주선 이름은 콩알호야. 동글동글 귀엽지?');
  if(k.phase==='ready'||k.phase==='finished')say('어디로 떠나볼까? 목적지를 골라 줘!','destinations');
  if(k.phase==='sailing')say(`${k.dest}까지 ${k.left} 남았대. 천천히 가자~`);if(k.phase==='arrived')say(`도착했다~! ${k.dest}의 하늘, 정말 예쁘지?`,'journal');
  if(k.hasVoyage&&!k.wrote)say('오늘 하루는 어땠어? 일기에 한 줄만 남겨 줄래?','journal');
  if(night)say('졸리면 먼저 자도 돼. 조종은 내가 할게… 💤');if(morning)say('좋은 아침! 별빛 코코아 한 잔 마시고 시작하자 ☕');}
 if(id==='tori'){say('삐빅! 연료 상태 아주 좋음! 엔진도 기분 좋음!');say('별사탕 반응 감지! 떠다니는 별을 눌러 봐!');say(`삐- 오늘의 행운 지수는 ${50+Math.floor(Math.random()*50)}%!`);say('토리는 노래를 좋아해. 삐-삐-뽀♪ 삐-뽀♪');
  if(k.hasVoyage)say(`계산 완료! ${k.origin}에서 ${k.dest}까지 ${k.pct}% 왔어.`);say('별똥별이 지나가면 꼭 눌러서 소원을 빌어 봐!');}
 if(id==='pengpeng'){say('펭펭 우편입니다~! 오늘도 배달 완료!');say('지구 우체국에서 왔어. 날개는 작아도 제트팩은 빵빵해!');say('하루에 한 번, 너한테 편지를 가져다줄게.');}
 if(id==='gureum'){say('부우우우~♪ (구름이가 노래를 불러요)');say('별 사이 바다를 헤엄치는 중이야~ 같이 갈래?');say('내 구름 꼬리는 폭신폭신해!');}
 if(id==='mallang'){say('말랑~ 말랑~ 여기 처음이지? 환영해!');say('화성 모래는 따끈따끈해서 낮잠 자기 딱 좋아.');say('우리 가족은 셋이야. 모두 말랑말랑해!');say('젤리 좋아해? 우리는 친구를 제일 좋아해!');}
 if(id==='kongi'){say('깡총! 달떡 하나 먹을래? 쿵덕쿵덕 금방 만들게.');say(`${k.dest}의 빛은 언제 봐도 예뻐~`);say('작은 달이지만 여기서 보는 별은 최고야!');}
 return L;}
const lastLine={};
function nextLine(id){const L=lines(id,ctx());let l;let n=0;do{l=pick(L);n++;}while(L.length>1&&l.t===lastLine[id]&&n<6);lastLine[id]=l.t;return l;}

/* ---------- speech bubble & effects ---------- */
const bubble=document.createElement('div');bubble.className='bubble';bubble.hidden=true;bubble.innerHTML='<b class="bubble-name"></b><p class="bubble-text"></p><div class="bubble-foot"><button class="bubble-action" hidden></button><span class="bubble-next">▼</span></div>';document.body.appendChild(bubble);
let bubbleFor=null,bubbleTimer=0,typing=0,bubbleHide=0;
function say(id,line){const c=CAST[id];bubbleFor=id;bubble.hidden=false;bubble.style.setProperty('--c',c.color);bubble.querySelector('.bubble-name').textContent=c.name;const p=bubble.querySelector('.bubble-text'),btn=bubble.querySelector('.bubble-action');p.textContent='';clearInterval(typing);clearTimeout(bubbleHide);let i=0;const txt=line.t;
 typing=setInterval(()=>{i+=reduced?txt.length:1;p.textContent=txt.slice(0,i);if(i>=txt.length){clearInterval(typing);bubbleHide=setTimeout(hideBubble,6500);}},24);
 btn.hidden=!line.a;if(line.a){btn.textContent=line.a==='journal'?'📓 일기 쓰러 가기':line.a==='destinations'?'🗺 목적지 고르기':'열기';btn.onclick=e=>{e.stopPropagation();hideBubble();Game.open(line.a);};}
 bubble.classList.remove('pop');void bubble.offsetWidth;bubble.classList.add('pop');}
function hideBubble(){bubble.hidden=true;bubbleFor=null;clearInterval(typing);}
bubble.addEventListener('click',()=>{if(bubbleFor)talk(bubbleFor,true);});
function burst(x,y,chars,n=6){for(let i=0;i<n;i++){const s=document.createElement('span');s.className='fx';s.textContent=pick(chars);s.style.left=x+'px';s.style.top=y+'px';s.style.setProperty('--dx',rand(-60,60)+'px');s.style.setProperty('--dy',rand(-120,-50)+'px');s.style.animationDelay=(i*40)+'ms';document.body.appendChild(s);setTimeout(()=>s.remove(),1400);}}
function screenOf(obj){const v=new T.Vector3();obj.getWorldPosition(v);v.project(camera);const {width,height}=S.size;return{x:(v.x+1)/2*width,y:(-v.y+1)/2*height,ok:v.z<1};}
const buzz=(ms=12)=>{try{navigator.vibrate?.(ms);}catch(e){}};
function note(msg){if(typeof toast==='function')toast(msg);}

/* ---------- friendship ---------- */
function addDust(n,x,y){save.stardust+=n;persist();if(x!==undefined){const f=document.createElement('span');f.className='fx dust-pop';f.textContent=`+${n} ✦`;f.style.left=x+'px';f.style.top=y+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),1200);}$('dustChip')?.classList.remove('bump');void $('dustChip')?.offsetWidth;$('dustChip')?.classList.add('bump');}
function talk(id,again=false,silent=false){const first=!save.met[id];if(first){save.met[id]=today();note(`새 친구를 만났어요! ${CAST[id].name} · ${CAST[id].kind}`);}
 if(!again&&save.talked[id]!==today()){save.talked[id]=today();const h=Math.min(10,(save.hearts[id]||0)+1);save.hearts[id]=h;const sp=screenOf(models[id]);burst(sp.x,sp.y-30,['💗','💕','✨'],5);addDust(2,sp.x+30,sp.y-10);
  const gift={1:0,4:1,8:2}[h];if(gift!==undefined){const [iid,icon,label]=CAST[id].items[gift];if(!save.items.some(i=>i.id===iid)){save.items.push({id:iid,at:Date.now(),from:id});setTimeout(()=>note(`${CAST[id].name}에게 선물을 받았어요! ${icon} ${label}`),first?3400:900);}}}
 persist();if(!silent)say(id,nextLine(id));const k=fx[id];k.wave=id==='momo'?3200:1800;k.spin=600;k.hop=900;k.sing=id==='gureum'?3000:0;
 if(id==='tori'){models.tori.userData.face.draw(pick(['happy','love','wow']));setTimeout(()=>models.tori.userData.face.draw('normal'),2600);}
 if(id==='gureum'&&!whaleSang){whaleSang=true;const sp=screenOf(whale);burst(sp.x,sp.y,['🎵','🎶','✨'],8);addDust(5,sp.x,sp.y-40);}}
function deliverLetter(){letterDone=true;letterLeave=performance.now()+9000;talk('pengpeng',false,true);save.lastLetter=today();save.letters++;const st=(typeof state!=='undefined'&&state)||{};const pool=[];for(const v of [...(st.history||[]),st.current].filter(Boolean))for(const e of v.entries||[])if(Date.now()-e.at>36e5)pool.push({...e,dest:v.destination?.name});
 const sp=screenOf(peng);addDust(3,sp.x,sp.y-30);burst(sp.x,sp.y-20,['✉️','💌','✨'],5);
 if(pool.length){const e=pick(pool);say('pengpeng',{t:`과거의 너에게서 편지가 왔어! "${e.text.slice(0,70)}${e.text.length>70?'…':''}" — ${new Date(e.at).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})}, ${e.dest||'항해 중'}에서`});}
 else say('pengpeng',{t:'편지 배달이요~! "오늘의 너도 충분히 반짝이고 있어." — 별 사이 우체국. 일기를 쓰면 나중에 과거의 너에게서 편지가 와!',a:'journal'});
 persist();}

/* ---------- picking ---------- */
const ray=new T.Raycaster(),ndc=new T.Vector2();let down=null,hoverAt=0;
function pickables(){const a=[ship,tori,peng,shooting,...candies];if(whale.visible)a.push(whale);if(mallang.visible)a.push(mallang);if(kongi.visible)a.push(kongi);a.push(...(S.moons||[]));return a.filter(o=>o.visible&&o.parent&&(o.parent.visible!==false));}
const shown=o=>{for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;};
function hit(x,y){const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);const occ=[planet,departureEarth].filter(shown);const h=ray.intersectObjects([...pickables(),...occ],true);for(const i of h){if(!shown(i.object)||i.object.userData.ink)continue;let o=i.object;while(o&&!o.userData.pick&&o!==planet&&o!==departureEarth)o=o.parent;if(o&&o.userData.pick)return o;if(!o||o===planet||o===departureEarth)return null;return o;}return null;}
const fing=new Set();canvas.addEventListener('pointercancel',e=>{fing.delete(e.pointerId);down=null;});addEventListener('blur',()=>{fing.clear();down=null;});
canvas.addEventListener('pointerdown',e=>{if(e.isPrimary)fing.clear();fing.add(e.pointerId);if(fing.size>1){down=null;return;}down={x:e.clientX,y:e.clientY,t:performance.now()};canvas.classList.remove('pick-hover');});
canvas.addEventListener('pointerup',e=>{fing.delete(e.pointerId);if(!down||S.isOverview){down=null;return;}const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y),dt=performance.now()-down.t;down=null;if(moved>7||dt>700)return;const o=hit(e.clientX,e.clientY);if(!o)return;const id=o.userData.pick;
 if(id==='candy'){buzz(10);o.visible=false;o.userData.respawn=performance.now()+rand(15000,30000);burst(e.clientX,e.clientY,['✨','⭐','💫'],5);addDust(1,e.clientX,e.clientY-20);return;}
 if(id==='wish'){if(wished)return;wished=true;buzz([20,40,20]);save.wishes++;burst(e.clientX,e.clientY,['🌠','✨','⭐','💫'],9);addDust(3,e.clientX,e.clientY-20);note(pick(['소원을 빌었어요! 꼭 이루어질 거예요 🌠','별똥별을 잡았어요! 오늘은 좋은 일이 생길 거예요 ✨','반짝! 소원이 하늘에 닿았어요 🌠']));return;}
 if(id==='moonfact'){buzz(12);burst(e.clientX,e.clientY,['🌙','✨'],4);note(`🌙 ${o.userData.name} — ${o.userData.fact}`);return;}
 if(id==='pengpeng'&&letterT>=0&&!letterDone){deliverLetter();return;}
 buzz(15);talk(id);});
canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons||S.isOverview){canvas.classList.remove('pick-hover');return;}const n=performance.now();if(n-hoverAt<90)return;hoverAt=n;canvas.classList.toggle('pick-hover',!!hit(e.clientX,e.clientY));});

/* ---------- per-frame ---------- */
const tmp=new T.Vector3();let last=performance.now(),toriSpin=0,dayCheck=0;
S.hooks.push((t,s,info)=>{const now=performance.now(),dt=Math.min(100,now-last);last=now;for(const id of ORDER){const k=fx[id];for(const key in k)k[key]=Math.max(0,k[key]-dt);}
 if(S.isOverview){bubble.hidden=true;bubbleFor=null;canvas.classList.remove('pick-hover');return;}
 if(now-dayCheck>60000){dayCheck=now;if(letterDone&&save.lastLetter!==today()&&letterT<0){letterDone=false;letterStart=now+20000;}}
 // momo & tori
 momo.userData.anim(t,fx.momo);
 const nar=Math.min(1,camera.aspect/1.2),a=t*.00055;tori.position.set(ship.position.x+Math.cos(a)*2.9*Math.max(.55,nar),ship.position.y+1.1+Math.sin(t*.0019)*.25,ship.position.z+Math.sin(a)*1.6);if(fx.tori.spin>0)toriSpin+=dt*.02;else toriSpin=0;tori.rotation.y=Math.atan2(camera.position.x-tori.position.x,camera.position.z-tori.position.z)+toriSpin;tori.userData.anim(t,fx.tori);
 // candies
 for(const m of candies){if(!m.visible){if(now>m.userData.respawn)placeCandy(m);continue;}m.position.y=m.userData.base+Math.sin(t*.0016+m.userData.phase)*.18;m.rotation.z=t*.0012+m.userData.phase;m.rotation.y=Math.sin(t*.001+m.userData.phase)*.6;}
 // shooting star
 if(shootT<0&&now>shootNext&&!reduced){shootT=0;wished=false;const left=Math.random()<.5;shootFrom.set(left?-26:26,rand(6,11),rand(-28,-12));shootTo.set(left?14:-14,rand(-1,4),shootFrom.z+rand(-4,4));shooting.visible=true;}
 if(shootT>=0){shootT+=dt/2600;const k=Math.min(1,shootT);shooting.position.lerpVectors(shootFrom,shootTo,k);tmp.subVectors(shootTo,shootFrom);shooting.rotation.z=Math.atan2(tmp.y,tmp.x);sHead.rotation.z=t*.01;shooting.scale.setScalar(wished?1.3:1);if(shootT>=1){shootT=-1;shooting.visible=false;shootNext=now+rand(20000,38000);}}
 // whale
 if(whaleT<0&&now>whaleNext){whaleT=0;whaleSang=false;whale.visible=true;whale.userData.dir=Math.random()<.5?1:-1;}
 if(whaleT>=0){whaleT+=dt/30000;const d=whale.userData.dir,k=whaleT;whale.position.set(d*(-34+68*k),7.5+Math.sin(k*9)*1.2,-30);whale.rotation.y=d>0?0:Math.PI;whale.userData.anim(t,fx.gureum);if(whaleT>=1){whaleT=-1;whale.visible=false;whaleNext=now+rand(80000,130000);}}
 // penguin: letter run or home near Earth
 const nearEarth=departureEarth.visible&&S.originId==='earth'&&info.earthDistance<260;
 if(!letterDone&&letterT<0&&now>letterStart){letterT=0;}
 if(letterT>=0&&!letterDone){if(peng.parent!==foreground)foreground.add(peng);letterT+=dt/2500;const k=Math.min(1,letterT),e=1-Math.pow(1-k,3);peng.position.set(-14+(14-4.2*Math.max(.45,nar))*e,4-2*e+Math.sin(t*.003)*.15,1+3*e);peng.rotation.y=.5;peng.userData.letter.visible=true;}
 else if(letterT>=0&&letterDone){if(now<letterLeave){peng.position.y=2+Math.sin(t*.003)*.15;peng.userData.letter.visible=false;}else{peng.position.x+=dt*.012;peng.position.y+=dt*.004;peng.userData.letter.visible=false;if(peng.position.x>18){letterT=-1;}}}
 else if(nearEarth){if(peng.parent!==departureEarth)departureEarth.add(peng);peng.position.set(7.8,2.6+Math.sin(t*.0025)*.3,4);peng.rotation.y=-.3;peng.userData.letter.visible=!letterDone;}
 else if(peng.parent)peng.parent.remove(peng);
 if(peng.parent)peng.userData.anim(t,fx.pengpeng);
 // residents at the destination
 const D=info.displayDistance,pid=s.destination.id;
 mallang.visible=pid==='mars'&&D<420;if(mallang.visible){mallang.position.copy(planet.position).add(tmp.set(-9.5*Math.max(.5,nar),-3.6,5));mallang.lookAt(camera.position.x,mallang.position.y,camera.position.z);mallang.userData.anim(t,fx.mallang);}
 kongi.visible=pid!=='mars'&&D<420;if(kongi.visible){const o=t*.00018;kongi.position.copy(planet.position).add(tmp.set((-10.5+Math.cos(o*3)*1.2)*Math.max(.5,nar),-1.5+Math.sin(o*2)*.6,5));kongi.lookAt(camera.position.x,kongi.position.y,camera.position.z);kongi.userData.anim(t,fx.kongi);}
 // bubble follows its speaker
 if(bubbleFor){const o=models[bubbleFor],vis=o.visible&&(bubbleFor!=='pengpeng'||peng.parent);const sp=screenOf(o);if(!vis||!sp.ok){hideBubble();}else{const hw=bubble.offsetWidth/2+10;bubble.style.left=Math.max(hw,Math.min(S.size.width-hw,sp.x))+'px';bubble.style.top=Math.max(bubble.offsetHeight+24,Math.min(S.size.height-10,sp.y-(bubbleFor==='gureum'?110:bubbleFor==='momo'?60:70)))+'px';}}
});

/* ---------- cozy nebula backdrop ---------- */
const neb=new T.CanvasTexture(glowCanvas());[['#ff9fd2',-700,260,-1300,1500],['#9f8cff',800,-120,-1500,1700],['#7fe0d0',150,520,-1700,1300]].forEach(([c,x,y,z,s])=>{const sp=new T.Sprite(new T.SpriteMaterial({map:neb,color:c,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,y,z);sp.scale.set(s,s*.7,1);foreground.add(sp);});

/* ---------- paints ---------- */
const PAINTS=[['peach','복숭아','#ffb3a1',0],['mint','민트','#9fe3c9',15],['lavender','라벤더','#c8b6ff',15],['lemon','레몬','#ffe08a',20],['sky','하늘','#9fd6ff',20],['strawberry','딸기우유','#ff9fc4',30]];
function applyPaint(){const p=PAINTS.find(x=>x[0]===save.paint)||PAINTS[0];S.paintMat.color.set(p[2]);}
applyPaint();

/* ---------- friends panel ---------- */
let portraits=null;
function makePortraits(){portraits={};let r;try{r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){return;}r.setSize(150,150);r.outputColorSpace=T.SRGBColorSpace;const sc=new T.Scene();sc.add(new T.AmbientLight('#ffffff',1.4));const dl=new T.DirectionalLight('#ffffff',2.2);dl.position.set(2,3,4);sc.add(dl);const cam=new T.PerspectiveCamera(30,1,.1,100);
 const frame={momo:[0,.45,4.2,.4],tori:[0,0,4,0],pengpeng:[0,0,4,0],gureum:[0,0,11,0],mallang:[0,-.1,6.5,0],kongi:[0,-.3,6.5,0]};
 for(const id of ORDER){const src=models[id],c=src.clone(true);c.position.set(0,0,0);c.rotation.set(0,id==='gureum'?-.9:id==='momo'?.25:0,0);c.scale.setScalar(1);c.visible=true;c.traverse(o=>o.visible=true);if(id==='pengpeng')c.userData.letter&&(c.userData.letter.visible=true);sc.add(c);const [x,y,z,ly]=frame[id];cam.position.set(x,y+.3,z);cam.lookAt(0,ly||y,0);r.render(sc,cam);portraits[id]=r.domElement.toDataURL();sc.remove(c);}
 r.dispose();r.forceContextLoss?.();}
function hearts(n){return Array.from({length:10},(_,i)=>`<i class="${i<n?'on':''}">♥</i>`).join('');}
function render(){if(!portraits)makePortraits();const el=$('friendsBody');if(!el)return;const allItems=ORDER.flatMap(id=>CAST[id].items.map(([iid,icon,label])=>({iid,icon,label,from:id})));
 el.innerHTML=`<div class="dust-row"><span>내 별가루</span><b>✦ ${save.stardust}</b><small>별사탕 +1 · 별똥별 +3 · 하루 첫 인사 +2 · 편지 +3 · 고래 노래 +5</small></div>
 <h3>친구들 <small>${ORDER.filter(id=>save.met[id]).length} / ${ORDER.length}</small></h3><div class="friend-grid">${ORDER.map(id=>{const c=CAST[id],met=!!save.met[id];return `<div class="friend-card ${met?'':'unknown'}" style="--c:${c.color}"><span class="pic"><img class="${met?'':'sil'}" alt="${met?c.name:'아직 만나지 못한 친구'}" src="${portraits?.[id]||''}"></span><b>${met?c.name:'???'}</b><small>${met?c.kind:'어디서 만날 수 있을까?'}</small><div class="hearts" aria-label="친밀도 ${save.hearts[id]||0}/10">${hearts(save.hearts[id]||0)}</div><span class="where">📍 ${c.home}</span>${met&&save.talked[id]===today()?'<span class="done">오늘 인사 완료</span>':''}</div>`;}).join('')}</div>
 <h3>보물 상자 <small>${save.items.length} / ${allItems.length}</small></h3><div class="item-grid">${allItems.map(it=>{const got=save.items.some(i=>i.id===it.iid);return `<div class="item ${got?'':'locked'}" title="${got?it.label+' · '+CAST[it.from].name+'의 선물':'친밀도를 올리면 받을 수 있어요'}"><span>${got?it.icon:'?'}</span><small>${got?it.label:'???'}</small></div>`;}).join('')}</div>
 <h3>콩알호 페인트 가게 <small id="shopMsg" role="status"></small></h3><div class="shop-grid">${PAINTS.map(([id,label,color,cost])=>{const own=save.owned.includes(id),on=save.paint===id;return `<button class="paint ${on?'on':''}" data-paint="${id}" style="--p:${color}"><i></i><b>${label}</b><small>${on?'칠하는 중':own?'칠하기':`✦ ${cost}`}</small></button>`;}).join('')}</div>
 <p class="footnote">우주선 옆의 모모와 토리를 눌러 말을 걸어 보세요. 떠다니는 별사탕과 별똥별도 누를 수 있어요. 친구들의 기록은 일기와 따로 이 브라우저에 저장돼요.</p>`;
 el.querySelectorAll('[data-paint]').forEach(b=>b.onclick=()=>{const p=PAINTS.find(x=>x[0]===b.dataset.paint);if(!save.owned.includes(p[0])){if(save.stardust<p[3]){$('shopMsg').textContent=`별가루가 ${p[3]-save.stardust}개 더 필요해요 ✦`;return;}save.stardust-=p[3];save.owned.push(p[0]);}save.paint=p[0];applyPaint();persist();render();$('shopMsg').textContent=`콩알호를 ${p[1]}색으로 칠했어요!`;});}
function updateDust(){const d=$('dustCount');if(d)d.textContent=save.stardust;}
updateDust();
window.Friends={render,get save(){return save;},talk,cast:CAST};
})();

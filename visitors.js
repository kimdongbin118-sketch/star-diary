/* 떠돌이 손님들 (v4) — occasional visitors near 콩알호. All characters are this project's own designs.
 *  바다  : 작은 행성을 집으로 지고 다니는 소라게 떠돌이 상인 (별가루로 꾸미기 물건을 팔아요)
 *  보름  : 초승달 배를 타고 오는 옥토끼, 콩이의 이모 (실제 달 위상에 따라 보름 무렵 자주 와요)
 *  두더  : 망원경을 든 별코두더지 천문학자 (목적지 도착·지도 확인 뒤에 와요, 진짜 천문 사실)
 *  솜빛이들 : 별민들레에서 날아온, 얼굴 없는 빛 홀씨 무리 (사르르 모여 하트를 그려요, 눌러 주면 별가루 조금)
 * One visitor at a time, chance-based with a real-time cooldown (>= 20 min) kept in its own save.
 * Save: mirrored into the friends save (Friends.ext('visitors')) so export/import carries it; star-diary-visitors-v1 (QA: -qa) is kept as a fallback/migration copy.
 * Saved data is validated; all text uses textContent. */
(function(){
'use strict';
const S=window.Space,F=window.Friends;
if(!S||!F||!F.kit){window.Visitors={flagColor:()=>null,trailColor:()=>null,ornament:()=>null,current:()=>null};return;}
const {T,camera,foreground,ship,shipHead,toon,starGeo}=S;
const {P,sph,eye,mouth,cheeks,face,updateFace,inkDot,shine,glowTex,easeInOut}=F.kit;
const QA=typeof KEY==='string'&&KEY.includes('qa');
const VKEY=QA?'star-diary-visitors-v1-qa':'star-diary-visitors-v1';
const today=()=>new Date().toLocaleDateString('sv-SE');
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp01=x=>x<0?0:x>1?1:x,TAU=Math.PI*2;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,A=reduced?.25:1;
const josa=F.josa||((w,a,b)=>a);
const nightNow=()=>{const h=new Date().getHours();return h>=22||h<5;};
const MIN=60000;

/* ---------- shop catalogue (cosmetic only) ---------- */
const SHOP=[
 {id:'flag-sakura',cat:'flag',name:'벚꽃 깃발',hex:'#ffb7d5',cost:8},
 {id:'flag-sunset',cat:'flag',name:'노을 깃발',hex:'#ff9f7a',cost:8},
 {id:'flag-aurora',cat:'flag',name:'오로라 깃발',hex:'#8ff0c8',cost:12},
 {id:'flag-starlight',cat:'flag',name:'별빛 깃발',hex:'#ffe27a',cost:12},
 {id:'flag-nebula',cat:'flag',name:'성운 깃발',hex:'#b59cff',cost:15},
 {id:'trail-rose',cat:'trail',name:'장밋빛 꼬리빛',hex:'#ff9fc4',cost:15},
 {id:'trail-mint',cat:'trail',name:'박하 꼬리빛',hex:'#8ff0d0',cost:15},
 {id:'trail-sky',cat:'trail',name:'하늘 꼬리빛',hex:'#9fd0ff',cost:20},
 {id:'orn-flower',cat:'orn',name:'별꽃 화분',icon:'🪴',cost:18},
 {id:'orn-lamp',cat:'orn',name:'달빛 등불',icon:'🏮',cost:22},
 {id:'orn-chime',cat:'orn',name:'별 풍경',icon:'🎐',cost:25},
 {id:'orn-mobile',cat:'orn',name:'행성 모빌',icon:'🪐',cost:30}
];
const CATS=[['flag','🚩 일기 깃발 색 (우주 화면·지도의 깃발)'],['trail','🔥 엔진 꼬리빛 (항해 중에 보여요)'],['orn','🪴 조종석 장식 (모모 옆에 놓여요)']];
const VIDS=['bada','boreum','duder','twinkle'];

/* ---------- save ---------- */
const blank=()=>({version:1,met:{},hearts:{},talked:{},gift:{},bdays:{},visits:0,nextAt:0,bdayCame:'',owned:[],flag:'',trail:'',orn:'',tteok:0,looks:0,twinkles:0});
function clean(v){const o=blank();if(!v||typeof v!=='object'||Array.isArray(v)||v.version!==1)return o;
 const int=(x,max)=>Number.isFinite(x)?Math.max(0,Math.min(max,Math.floor(x))):0,DATE=/^\d{4}-\d{2}-\d{2}$/,ids=SHOP.map(s=>s.id);
 for(const k of ['met','talked','gift','bdays'])if(v[k]&&typeof v[k]==='object'&&!Array.isArray(v[k]))for(const id of VIDS){const d=v[k][id];if(typeof d==='string'&&DATE.test(d))o[k][id]=d;}
 if(v.hearts&&typeof v.hearts==='object'&&!Array.isArray(v.hearts))for(const id of VIDS){const n=int(v.hearts[id],10);if(n)o.hearts[id]=n;}
 o.bdayCame=typeof v.bdayCame==='string'&&DATE.test(v.bdayCame)?v.bdayCame:'';o.visits=int(v.visits,1e7);o.nextAt=int(v.nextAt,8.64e15);o.tteok=int(v.tteok,1e7);o.looks=int(v.looks,1e7);o.twinkles=int(v.twinkles,1e7);
 o.owned=Array.isArray(v.owned)?[...new Set(v.owned.filter(x=>typeof x==='string'&&ids.includes(x)))]:[];
 for(const c of ['flag','trail','orn']){const x=v[c];o[c]=typeof x==='string'&&o.owned.includes(x)&&SHOP.find(s=>s.id===x).cat===c?x:'';}
 return o;}
let vs=blank();
// the copy inside the friends save wins (it is what export/import restores); the separate key is the fallback for saves made before v4.1
// The separate key is marked bound:1 once a copy was also written into the friends save. If the friends save then has no copy,
// it was replaced (e.g. an older backup was imported): keep this device's visitor save as VKEY-before-import and start blank,
// so hearts/shop items never mix with another save's stardust. Exception: the friends save was unreadable this load (F.recovered,
// its text kept as -corrupt) — then nothing was imported, so this device's own visitor copy is kept.
try{const x=F.ext?.('visitors');if(x&&x.version===1)vs=clean(x);else{const raw=localStorage.getItem(VKEY);if(raw){const o=JSON.parse(raw);if(o&&o.bound===1&&!F.recovered){try{localStorage.setItem(`${VKEY}-before-import`,raw);}catch(e){}vs=blank();}else vs=clean(o);}}}catch(e){vs=blank();}
// a cooldown far in the future (clock change / edited save) is pulled back to a normal wait
if(vs.nextAt>Date.now()+3*3600000)vs.nextAt=Date.now()+30*MIN;
// first launch: the first guest comes soon so the player gets to see one
if(!vs.visits)vs.nextAt=Date.now()+rand(40000,70000);
function persist(){let bound=0;try{F.setExt?.('visitors',vs);bound=F.ext?.('visitors')===vs?1:0;}catch(e){}try{localStorage.setItem(VKEY,JSON.stringify(bound?{...vs,bound}:vs));}catch(e){}}
persist();

/* ---------- modelling helpers ---------- */
const UPZ=new T.Vector3(0,0,1);
function onSurface(mesh,n,r){n.normalize();mesh.position.copy(n).multiplyScalar(r);mesh.quaternion.setFromUnitVectors(UPZ,n);}
const blushMat=()=>new T.MeshBasicMaterial({color:'#ff9fb8',transparent:true,opacity:.7,depthWrite:false});

/* 바다 — hermit crab whose shell is a tiny ringed planet, carrying a stall parasol and a goods crate */
function buildBada(){const g=new T.Group(),rig=new T.Group();rig.userData.rig=true;g.add(rig);
 const ocean=toon('#9fd6ff'),land=toon('#a8e6a1'),ringM=toon('#ffe08a'),crab=toon('#ff9e8a'),cream=toon('#fff1df'),wood=toon('#e8b98a'),pink=toon('#ffc4d8'),white=toon('#ffffff');
 const shell=new T.Group();shell.position.set(0,.46,-.2);rig.add(shell);
 P(sph(.5,28,20),ocean,[0,0,0],shell,1.05);
 for(const [x,y,z,r] of [[.5,.45,.55,.17],[-.6,.2,.5,.14],[.1,-.35,.7,.13],[-.2,.7,-.3,.15],[.7,-.1,-.4,.12]]){const b=P(sph(r,12,8),land,[0,0,0],shell,0);onSurface(b,new T.Vector3(x,y,z),.47);b.scale.z=.35;}
 const ring=P(new T.TorusGeometry(.74,.045,8,48),ringM,[0,0,0],shell,0);ring.rotation.x=Math.PI/2-.45;ring.rotation.y=.25;
 P(new T.CylinderGeometry(.015,.015,.3,6),cream,[0,.62,0],shell,0);const flag=P(new T.BoxGeometry(.16,.1,.015),pink,[.08,.71,0],shell,0);
 const body=P(sph(.36,24,18),crab,[0,.02,.14],rig);body.scale.set(1.15,.78,1);
 const belly=P(sph(.3,20,14),cream,[0,-.04,.34],rig,0);belly.scale.set(1,.65,.45);
 const es=[],stalks=[];for(const x of [-1,1]){const s=new T.Group();s.position.set(x*.13,.2,.3);rig.add(s);P(new T.CylinderGeometry(.025,.03,.26,8),crab,[0,.13,0],s,0);const top=new T.Group();top.position.set(0,.3,0);s.add(top);P(sph(.085,14,10),white,[0,0,0],top,1.12);es.push(eye(top,[0,0,.06],.045,inkDot,{scale:[1,1.1,.5]}));stalks.push(s);}
 const blush=cheeks(rig,.0,.44,.22,.055),m=mouth(rig,[0,.02,.47],.04);
 const claws=[];for(const x of [-1,1]){const a=new T.Group();a.position.set(x*.38,.02,.26);rig.add(a);P(new T.CapsuleGeometry(.05,.16,6,8),crab,[x*.06,.06,.04],a,0).rotation.z=x*-.8;
  const c=new T.Group();c.position.set(x*.14,.16,.1);a.add(c);const sc=x>0?1.25:.9;const lo=P(sph(.09,12,8),crab,[0,0,0],c,1.1);lo.scale.set(1.2*sc,.6*sc,.9*sc);const up=new T.Group();up.position.set(-x*.04,.03,0);c.add(up);const hi=P(sph(.08,12,8),crab,[x*.04,.04,0],up,1.1);hi.scale.set(1.1*sc,.55*sc,.85*sc);claws.push({a,up});}
 // parasol held by the small claw
 const para=new T.Group();para.position.set(-.52,.2,.36);rig.add(para);P(new T.CylinderGeometry(.015,.015,.8,6),wood,[0,.38,0],para,0);const canopy=new T.Group();canopy.position.set(0,.8,0);para.add(canopy);
 const cone=P(new T.ConeGeometry(.42,.2,10,1,true),pink,[0,0,0],canopy,1.06);cone.material=pink.clone();cone.material.side=T.DoubleSide;for(let i=0;i<5;i++){const st=P(new T.ConeGeometry(.425,.205,10,1,true,i*TAU/5,TAU/10),white,[0,0,0],canopy,0);st.material=white.clone();st.material.side=T.DoubleSide;}P(sph(.04,8,6),white,[0,.12,0],canopy,0);
 // goods crate on the back
 const crate=P(new T.BoxGeometry(.3,.22,.22),wood,[.44,-.06,-.22],rig);crate.rotation.y=-.3;P(starGeo(.06,.03,.02),toon('#ffd96b'),[.5,-.04,-.1],rig,0).rotation.y=-.3;
 const legs=[];for(const x of [-1,1])for(let i=0;i<3;i++){const l=P(new T.CapsuleGeometry(.03,.14,4,6),crab,[x*(.2+i*.08),-.22,.2-i*.13],rig,0);l.rotation.z=x*.9;legs.push(l);}
 const f=face(es,m,blush);
 const anim=(t,st)=>{const walk=st.walk?1:0,sleepy=st.mood==='sleepy';
  rig.position.y=Math.sin(t*(sleepy?.0015:.003))*.03*A+(st.react>0?Math.sin(st.ru*Math.PI)*.35*A:0);
  legs.forEach((l,i)=>l.rotation.x=Math.sin(t*(walk?.03:.004)+i*1.7)*(walk?.5:.08)*A);
  stalks.forEach((s,i)=>{s.rotation.z=Math.sin(t*.0024+i*2)*.12*A+(st.idle==='look'?Math.sin(st.u*TAU)*.3:0);s.rotation.x=sleepy?.35:0;});
  const clack=st.idle==='clack'?Math.abs(Math.sin(st.u*Math.PI*4)):0;claws.forEach((c,i)=>{c.up.rotation.z=(i?1:-1)*(.15+clack*.45);c.a.rotation.z=(st.react>0?(i?-1:1)*-.8*Math.sin(st.ru*Math.PI):0)+Math.sin(t*.002+i)*.06*A;});
  canopy.rotation.y+=st.idle==='spin'?.09:.006*A;para.rotation.z=Math.sin(t*.0017)*.06*A;flag.rotation.y=Math.sin(t*.006)*.4*A;shell.rotation.y=Math.sin(t*.0009)*.15*A;};
 return{g,faces:[f],anim,dy:105,scale:.72,idle:[['clack',1400],['look',2000],['spin',1800]]};}

/* 보름 — jade-vested moon rabbit riding a crescent boat with a big mortar */
function buildBoreum(){const g=new T.Group(),rig=new T.Group();rig.userData.rig=true;g.add(rig);
 const glowM=toon('#fff0a8',{emissive:'#ffd96b',emissiveIntensity:.35}),fur=toon('#fffaf2'),jade=toon('#9fe0c6'),lav=toon('#d9c8ff'),pinkM=toon('#ff8fb1'),wood=toon('#d9a877'),dark=toon('#b9875a');
 const boat=new T.Group();boat.position.set(0,.3,0);rig.add(boat);const cres=P(new T.TorusGeometry(.78,.17,12,36,Math.PI*1.15),glowM,[0,0,0],boat,1.06);cres.rotation.z=-Math.PI/2-Math.PI*1.15/2;
 for(const s of [-1,1]){const tip=P(sph(.15,12,8),glowM,[0,0,0],boat,0);const a=-Math.PI/2+s*Math.PI*1.15/2;tip.position.set(Math.cos(a)*.78,Math.sin(a)*.78,0);tip.scale.setScalar(.9);}
 const bunny=new T.Group();bunny.position.set(0,-.3,0);rig.add(bunny);
 P(sph(.3,24,16),fur,[0,0,0],bunny).scale.set(1,.92,.9);
 const vest=new T.Mesh(new T.SphereGeometry(.315,22,12,Math.PI/2+.55,TAU-1.1,Math.PI*.42,Math.PI*.36),jade.clone());vest.material.side=T.DoubleSide;vest.scale.set(1,.92,.9);bunny.add(vest);
 P(sph(.045,8,6),pinkM,[.12,.02,.27],bunny,0);P(new T.CylinderGeometry(.012,.02,.16,6),pinkM,[.12,-.08,.27],bunny,0);
 const head=new T.Group();head.position.set(0,.4,.03);head.rotation.order='YXZ';bunny.add(head);
 P(sph(.27,24,16),fur,[0,0,0],head);const es=[-.095,.095].map(x=>eye(head,[x,.03,.235],.042,inkDot));const blush=cheeks(head,-.05,.235,.16,.05);P(sph(.028,8,6),pinkM,[0,-.02,.265],head,0);const m=mouth(head,[0,-.075,.25],.024);
 const ears=[];for(const x of [-1,1]){const e=new T.Group();e.position.set(x*.11,.2,-.04);head.add(e);P(new T.CapsuleGeometry(.07,.36,6,10),fur,[0,.22,0],e);P(new T.CapsuleGeometry(.034,.27,6,8),lav,[0,.22,.05],e,0);ears.push(e);}
 P(new T.TorusGeometry(.045,.014,6,12,Math.PI*1.3),toon('#ffd96b',{emissive:'#ffb800',emissiveIntensity:.3}),[.16,.18,.1],head,0);
 for(const x of [-1,1])P(sph(.09,10,8),fur,[x*.15,-.24,.12],bunny,1.1).scale.set(1,.55,1.3);
 // mortar & pestle
 const mortar=new T.Group();mortar.position.set(.38,-.36,.16);rig.add(mortar);P(new T.CylinderGeometry(.17,.12,.2,16),wood,[0,0,0],mortar);P(new T.TorusGeometry(.17,.025,6,20),dark,[0,.1,0],mortar,0).rotation.x=Math.PI/2;const tteok=P(sph(.13,12,8),fur,[0,.1,0],mortar,0);tteok.scale.y=.45;
 const pestle=new T.Group();pestle.position.set(.18,-.12,.2);rig.add(pestle);P(new T.CylinderGeometry(.025,.025,.42,8),dark,[.1,.12,0],pestle,0).rotation.z=-1.1;const mallet=P(new T.CylinderGeometry(.07,.07,.2,12),wood,[.27,.2,0],pestle,1.1);mallet.rotation.z=-1.1+Math.PI/2;
 const pops=[];const popMats=[toon('#ffffff'),toon('#ffc8dc'),toon('#c9f0b0'),toon('#ffe7a0')];for(let i=0;i<4;i++){const p=P(sph(.05,8,6),popMats[i],[0,0,0],mortar,1.15);p.visible=false;pops.push(p);}
 const f=face(es,m,blush);let lastHit=0;
 const anim=(t,st)=>{const sleepy=st.mood==='sleepy';rig.rotation.z=Math.sin(t*.0012)*.07*A;rig.position.y=Math.sin(t*.0016)*.05*A+(st.react>0?Math.sin(st.ru*Math.PI)*.3*A:0);
  ears.forEach((e,i)=>{e.rotation.z=(i?-1:1)*.16+Math.sin(t*.003+i)*.08*A+(st.idle==='ears'?Math.sin(st.u*TAU*2)*.25:0);e.rotation.x=i?-.35:0;});
  head.rotation.y=Math.sin(t*.0008)*.15*A;head.rotation.x=sleepy?.25:0;
  const fast=st.pound>0||st.idle==='pound',rate=fast?.012:.004,s=Math.max(0,Math.sin(t*rate));pestle.rotation.z=s*.55*(fast?1:A);
  if(fast&&s>.98&&t-lastHit>300){lastHit=t;pops.forEach((p,i)=>{p.visible=true;p.userData.t0=t;p.userData.dx=Math.sin(i*1.9+t)*.25;});}
  pops.forEach(p=>{if(!p.visible)return;const k=(t-p.userData.t0)/700;if(k>1){p.visible=false;return;}p.position.set(p.userData.dx*k,.12+Math.sin(k*Math.PI)*.35,.05);});};
 return{g,faces:[f],anim,dy:110,scale:.7,idle:[['pound',2400],['ears',1400]]};}

/* 두더 — star-nosed mole astronomer on a pocket asteroid, with round glasses, beret and a brass telescope */
function buildDuder(){const g=new T.Group(),rig=new T.Group();rig.userData.rig=true;g.add(rig);
 const rock=toon('#b8aab0'),rock2=toon('#9e909a'),cocoa=toon('#9c7b6b'),tan=toon('#e9cdb8'),nose=toon('#ff9fb8'),gold=toon('#ffd27a'),navy=toon('#5a6bb5'),pinkP=toon('#ffc4d0'),cream=toon('#fff1df');
 const ast=P(sph(.6,14,10),rock,[0,-.62,0],rig,1.04);ast.scale.set(1.3,.5,1.05);for(const [x,z,r] of [[.4,.3,.12],[-.45,.15,.09],[.05,-.45,.1]]){const c=P(sph(r,10,6),rock2,[x,-.37,z],rig,0);c.scale.y=.25;}
 const body=new T.Group();rig.add(body);P(sph(.36,24,18),cocoa,[0,0,0],body).scale.set(1,1.05,.95);P(sph(.27,18,12),tan,[0,-.06,.18],body,0).scale.set(1,1,.55);
 const es=[-.09,.09].map(x=>eye(body,[x,.17,.31],.028,inkDot));const blush=cheeks(body,.07,.3,.2,.05);
 const glasses=new T.Group();glasses.position.set(0,.17,.33);body.add(glasses);for(const x of [-1,1])P(new T.TorusGeometry(.065,.013,6,16),gold,[x*.09,0,0],glasses,0);P(new T.CylinderGeometry(.008,.008,.05,4),gold,[0,0,0],glasses,0).rotation.z=Math.PI/2;
 const snout=P(sph(.08,12,8),tan,[0,.05,.34],body,0);snout.scale.set(1,.8,.8);const star=P(starGeo(.085,.05,.035),nose,[0,.05,.4],body,1.12);
 const m=mouth(body,[0,-.04,.35],.028);
 const beret=new T.Group();beret.position.set(0,.36,-.02);body.add(beret);P(sph(.24,18,10),navy,[0,0,0],beret).scale.set(1.1,.32,1.1);P(sph(.035,8,6),navy,[0,.08,0],beret,0);P(starGeo(.05,.025,.02),toon('#ffd96b',{emissive:'#ffb800',emissiveIntensity:.3}),[.14,.04,.16],beret,0);
 const paws=[];for(const x of [-1,1]){const p=new T.Group();p.position.set(x*.3,-.04,.2);body.add(p);const pm=P(sph(.11,12,8),pinkP,[0,0,0],p,1.1);pm.scale.set(1.1,.55,1);for(let i=-1;i<=1;i++){const c=P(new T.ConeGeometry(.02,.07,6),cream,[i*.045,0,.11],p,0);c.rotation.x=Math.PI/2;}paws.push(p);}
 for(const x of [-1,1])P(sph(.09,10,8),pinkP,[x*.14,-.34,.12],body,1.1).scale.set(1,.45,1.3);
 // telescope on a tripod
 const scope=new T.Group();scope.position.set(.55,-.3,.05);rig.add(scope);for(let i=0;i<3;i++){const l=P(new T.CylinderGeometry(.015,.015,.5,5),toon('#a7784f'),[0,0,0],scope,0);const a=i*TAU/3;l.position.set(Math.cos(a)*.1,.2,Math.sin(a)*.1);l.rotation.set(Math.sin(a)*.35,0,-Math.cos(a)*.35);}
 const tube=new T.Group();tube.position.set(0,.45,0);scope.add(tube);const tb=P(new T.CylinderGeometry(.06,.09,.62,14),gold,[0,0,0],tube);tb.rotation.z=Math.PI/2;tube.rotation.z=.6;P(new T.TorusGeometry(.09,.018,6,16),cream,[.3,0,0],tube,0).rotation.y=Math.PI/2;P(new T.CylinderGeometry(.03,.03,.1,8),toon('#a7784f'),[-.34,0,0],tube,0).rotation.z=Math.PI/2;
 const f=face(es,m,blush);
 const anim=(t,st)=>{const sleepy=st.mood==='sleepy',peek=st.idle==='peek'?Math.sin(st.u*Math.PI):0;
  rig.position.y=Math.sin(t*.0014)*.06*A;rig.rotation.z=Math.sin(t*.001)*.04*A;
  body.position.y=st.react>0?Math.sin(st.ru*Math.PI)*.3*A:0;body.rotation.z=-peek*.35;body.rotation.y=peek*.5;body.scale.y=1+Math.sin(t*(sleepy?.0016:.003))*.025*A;
  const wig=st.idle==='nose'?1:.25;star.rotation.z=Math.sin(t*.02*wig)*.25*wig*A;star.scale.setScalar(1+Math.sin(t*.03)*.06*wig*A);
  paws[0].rotation.z=st.react>0?Math.sin(st.ru*Math.PI)*1.2:Math.sin(t*.002)*.08*A;paws[1].rotation.z=-(st.react>0?.3:0)-Math.sin(t*.002+1)*.08*A;
  tube.rotation.z=.6+(st.scope>0?.25*Math.sin(clamp01(1-st.scope/3400)*Math.PI):0)+Math.sin(t*.0006)*.08*A;scope.rotation.y=Math.sin(t*.0004)*.3*A;};
 return{g,faces:[f],anim,dy:105,scale:.76,idle:[['peek',2600],['nose',1200]]};}

/* 솜빛이들 — faceless motes of light, seeds blown off a "star dandelion". They drift around the ship and gather into a heart.
 * The leader is a round dandelion puff (no face). Only the puff is tappable (small hit ball), so taps on 모모, the ship and 토리 still reach them. */
const TW_N=14;
const noPick=()=>{};
function buildTwinkle(){const g=new T.Group(),stars=[];const cols=['#fff4c2','#ffe0ef','#d8f4ff','#f3ffd6','#efe4ff'],core=sph(.045,8,6);
 for(let i=0;i<TW_N;i++){const s=new T.Group();const c=cols[i%cols.length];const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}));sp.scale.setScalar(.42);sp.raycast=noPick;s.add(sp);
  const m=new T.Mesh(core,toon(c,{emissive:c,emissiveIntensity:.7}));m.raycast=noPick;s.add(m);s.userData={a:i/TW_N*TAU,r:rand(1.6,2.6),sp:rand(.0006,.0012)*(i%2?1:-1),ph:Math.random()*9,sprite:sp,mesh:m};g.add(s);stars.push(s);}
 const lead=new T.Group();g.add(lead);const puff=new T.Group();lead.add(puff);
 const cream=toon('#fff8e6',{emissive:'#ffe9a8',emissiveIntensity:.35}),fluff=toon('#ffffff',{emissive:'#fff3c4',emissiveIntensity:.5}),stem=toon('#a8e6c0');
 P(sph(.09,14,10),cream,[0,0,0],puff,1.12);
 const dirs=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[.7,.7,0],[-.7,.7,0],[.7,-.7,0],[-.7,-.7,0],[0,.7,.7],[0,-.7,.7],[0,.7,-.7],[0,-.7,-.7]],strand=new T.CylinderGeometry(.007,.007,.14,4),tip=sph(.03,8,6);
 for(const d of dirs){const n=new T.Vector3(...d).normalize(),st=new T.Mesh(strand,fluff);st.position.copy(n).multiplyScalar(.15);st.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);puff.add(st);const tp=new T.Mesh(tip,fluff);tp.position.copy(n).multiplyScalar(.23);puff.add(tp);}
 P(new T.CylinderGeometry(.01,.01,.26,5),stem,[0,-.2,0],lead,0).rotation.z=.15;
 const halo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#fff4c8',transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));halo.scale.setScalar(.9);halo.raycast=noPick;lead.add(halo);
 const hitBall=new T.Mesh(new T.SphereGeometry(.4,10,8),new T.MeshBasicMaterial({visible:false}));lead.add(hitBall);
 return{g,faces:[],stars,lead,hitBall,lm:puff,anim:()=>{},dy:70,scale:1,idle:[]};}

/* ---------- visitor definitions & dialogue ---------- */
const PHASE_FACT={'삭':'삭에는 달이 해와 같은 쪽에 있어서 거의 보이지 않아요.','초승달':'초승달은 해 진 직후 서쪽 하늘에 잠깐 보여요.','상현달':'상현달은 오른쪽 반이 빛나요. 낮에 떠서 자정 무렵에 져요.','차오르는 볼록달':'달이 하루하루 차오르는 중이에요. 며칠 뒤면 보름달!','보름달':'보름달은 해의 정반대편에 있어서, 해 질 무렵 동쪽에서 떠올라요.','기우는 볼록달':'보름이 지나 달이 조금씩 기울고 있어요. 밤늦게 떠올라요.','하현달':'하현달은 왼쪽 반이 빛나요. 자정 무렵 떠서 낮에 져요.','그믐달':'그믐달은 새벽 동쪽 하늘에서 해보다 조금 먼저 떠요.'};
const MOON_FACTS=['달이 차고 기우는 한 주기는 약 29.5일이에요.','달은 해마다 약 3.8 cm씩 지구에서 멀어지고 있어요.','달의 지름은 약 3,475 km, 지구의 4분의 1쯤이에요.','달의 어두운 무늬는 옛날 용암이 굳은 평원이에요. "바다"라고 부르지요.','달의 중력은 지구의 약 6분의 1이라, 깡충 뛰면 아주 높이 올라가요.','달은 늘 같은 면만 지구에 보여 줘요. 자전과 공전 주기가 같거든요.','옛사람들은 달의 무늬를 보고 토끼가 떡방아를 찧는다고 상상했대요.'];
const PLANET_FACTS={mercury:['수성의 1년은 약 88일이야. 태양 둘레를 제일 빨리 돌지.'],venus:['금성은 거꾸로 자전해서, 금성에서는 해가 서쪽에서 떠.'],earth:['지구와 태양 사이 거리, 약 1억 5천만 km를 1 AU(천문단위)라고 불러.'],moon:['달 표면 중력은 지구의 약 6분의 1이야.'],mars:['화성에는 태양계에서 가장 높은 화산, 올림푸스 산이 있어. 에베레스트의 두 배가 넘지!'],jupiter:['목성은 위성이 90개가 넘어. 그중 가니메데는 태양계에서 가장 큰 위성이야.'],saturn:['토성은 평균 밀도가 물보다 낮은 유일한 행성이야.'],uranus:['천왕성은 자전축이 약 98도 기울어서 옆으로 누운 채 돌아.'],neptune:['해왕성은 태양을 한 바퀴 도는 데 약 165년이 걸려.'],pluto:['명왕성의 하트 모양 지역은 발견자 이름을 따서 "톰보 지역"이라고 불러.'],ceres:['세레스는 2006년부터 왜행성으로 분류돼. 소행성대에서 가장 커.']};
const STAR_FACTS={alpha:['알파 센타우리는 A·B 두 별이 서로 돌고, 곁에 프록시마 센타우리가 있어. 프록시마는 태양에서 가장 가까운 별이야(약 4.24광년).','알파 센타우리는 남쪽 하늘 센타우루스자리에 있어서 우리나라에선 거의 안 보여.'],sirius:['시리우스는 약 8.6광년 떨어져 있고, 곁에 작고 하얀 왜성 시리우스 B가 있어.','시리우스는 큰개자리의 별이야. 밤하늘에서 가장 밝은 별이지.'],vega:['베가는 약 25광년 떨어진 거문고자리의 가장 밝은 별이야.','지구 자전축이 천천히 돌아서, 약 1만 2천 년 뒤에는 베가가 북극성 노릇을 하게 돼.']};
let extraCache=null;
// 두더 speaks 반말; catalogue/moon facts are written in another speech level, so he reads them out as a quote from the 도감
function quoteFact(n,f){n=String(n).trim().slice(0,30);f=String(f).trim();if(f.length>120){const cut=f.slice(0,120),end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('요.'),cut.lastIndexOf('다.'));f=end>40?cut.slice(0,end+2).trim():cut+'…';}return`${n} 얘기는 도감에 이렇게 적혀 있어. “${f}”`;}
function extraFacts(){if(extraCache)return extraCache;const out=[];for(const key of ['DEEP_SKY','SMALL_BODIES','EXOPLANETS']){let d;try{d=window[key];}catch(e){d=null;}if(!d||typeof d!=='object')continue;
  const arr=Array.isArray(d)?d:Array.isArray(d.items)?d.items:Array.isArray(d.list)?d.list:Object.values(d);
  for(const e of arr.slice(0,500)){if(!e||typeof e!=='object')continue;const n=[e.nameKo,e.name_ko,e.name].find(x=>typeof x==='string'&&x.trim());const f=[e.factKo,e.fact_ko,e.fact,e.descKo,e.desc].find(x=>typeof x==='string'&&/[가-힣]/.test(x));if(n&&f)out.push(quoteFact(n,f));}}
 return(extraCache=out);}
function destFacts(id){const out=[],SD=window.SOLAR_DATA,nm=(typeof Astro!=='undefined'&&Astro.names?.[id])||'';
 try{const p=SD?.planets?.[id];if(p&&typeof p==='object'){const n=typeof p.nameKo==='string'?p.nameKo:nm;
   if(Number.isFinite(p.radiusKm)&&p.radiusKm>0)out.push(`${n}의 반지름은 약 ${Math.round(p.radiusKm).toLocaleString('ko-KR')} km야.${id!=='earth'?` 지구의 약 ${(p.radiusKm/6371).toFixed(p.radiusKm<6371?2:1)}배지!`:''}`);
   if(Number.isFinite(p.rotationHours)&&p.rotationHours!==0){const hr=Math.abs(p.rotationHours),txt=hr>=48?`약 ${(hr/24).toFixed(1)}일`:`약 ${hr.toFixed(1)}시간`;out.push(`${n}${josa(n,'은','는')} 한 바퀴 자전하는 데 ${txt}이 걸려.${p.rotationHours<0?' 게다가 거꾸로 돌아!':''}`);}
   if(Number.isFinite(p.axialTiltDeg))out.push(`${n}의 자전축은 약 ${p.axialTiltDeg.toFixed(1)}도 기울어져 있어.`);}
  for(const m of Object.values(SD?.moons||{}))if(m&&typeof m.factKo==='string'&&typeof m.nameKo==='string'&&(m.parent===id||id==='moon'&&m.nameKo==='달'))out.push(quoteFact(m.nameKo,m.factKo));}catch(e){}
 out.push(...(PLANET_FACTS[id]||[]),...(STAR_FACTS[id]||[]));return out;}

const DEF={
 bada:{name:'바다',kind:'작은 행성을 지고 다니는 소라게 떠돌이 상인',emoji:'🐚',color:'#ffa98f',md:'06-08',why:'세계 바다의 날',build:buildBada,stay:[100000,150000],
  first:'안녕하세요~ 떠돌이 가게 「소라 별장」의 바다예요! 등에 진 건 제 작은 행성 집이에요.',
  bye:'다음 별로 장사하러 가요! 또 들를게요~',
  lines:k=>{const L=['반짝이는 물건 구경하고 가요~ 별가루만 있으면 돼요!','이 행성 집, 지난번 이사 때 새로 구했어요. 고리가 마음에 쏙 들어서요!','소라게는 몸이 자라면 더 큰 집으로 이사해요. 저도 언젠가 목성만 한 집을…? 헤헤, 농담이에요.','별 사이 장터를 돌다 보면 별의별 손님을 다 만나요. 오늘은 당신이 제일 반짝여요!','파라솔은 햇빛 가리개예요. 우주 햇살은 꽤 눈부시거든요~'];
   if(k.night)L.push('쉿, 밤 장사는 조용조용… 그래도 구경은 언제든 환영이에요.');if(vs.owned.length)L.push('제가 판 물건, 잘 쓰고 계시죠? 뿌듯해요~');if(k.h>=5)L.push('단골손님한테만 하는 말인데요… 다음엔 더 반짝이는 걸 구해 올게요!');
   const left=SHOP.filter(s=>!vs.owned.includes(s.id));if(left.length&&F.dust<Math.min(...left.map(s=>s.cost)))L.push('별가루가 모자라면 떠다니는 별사탕(+1)이나 별똥별(+3)을 눌러 봐요. 금방 모여요!');return L;},
  action:{label:'🧺 가게 구경하기',fn:()=>F.openSection('v-shop')}},
 boreum:{name:'보름',kind:'초승달 배를 타고 오는 옥토끼 · 콩이의 이모',emoji:'🌕',color:'#e9d77a',md:'01-15',why:'정월 대보름에서 따온 날',build:buildBoreum,stay:[80000,120000],
  first:'반가워요. 달에서 온 옥토끼 보름이에요. 우리 조카 콩이랑 친하게 지내 줘서 고마워요.',
  bye:'달이 부르네요. 다음 보름에 또 만나요~',
  lines:k=>{const m=k.moon,L=[`오늘 달은 ${m.name}이에요. 달 나이는 ${m.age.toFixed(1)}일이지요.`,PHASE_FACT[m.name],...MOON_FACTS,'쿵덕쿵덕, 떡방아 박자는 마음이 편해지는 박자예요.'];
   if(m.name!=='보름달')L.push(`다음 보름달까지 ${Math.max(1,Math.round(m.toFull))}일쯤 남았어요.`);if(k.h>=5)L.push('콩이한테는 비밀인데요, 콩이 떡방아 솜씨가 저보다 나아졌어요.');return L;},
  action:{label:'🌕 떡방아 같이 찧기',fn:()=>poundTteok()}},
 duder:{name:'두더',kind:'망원경을 든 별코두더지 천문학자',emoji:'🔭',color:'#a98ed0',md:'07-20',why:'아폴로 11호가 달에 내린 날(1969년)',build:buildDuder,stay:[80000,120000],
  first:'흠흠, 안녕! 작은 소행성에 사는 천문학자 두더야. 코는 별 모양인데 눈이 나빠서 망원경을 꼭 들고 다녀.',
  bye:'다음 관측지로 가야겠다. 맑은 하늘 되길!',
  lines:k=>{const L=destFacts(k.destId).map(f=>`${k.dest} 관측 노트! ${f}`);L.push('내 코 같은 별코두더지는 진짜로 지구에 살아. 코끝에 촉수 같은 돌기가 22개나 있대!','망원경 한번 들여다볼래? 렌즈는 방금 닦았어.');const x=extraFacts();if(x.length)L.push('덤으로 하나 더! '+pick(x));if(k.h>=5)L.push('너랑 같이 관측하면 별이 더 또렷해 보여. 기분 탓일까?');return L;},
  action:{label:'🔭 망원경 빌리기',fn:()=>lendScope()}},
 twinkle:{name:'솜빛이들',kind:'별민들레에서 날아온 빛 홀씨 무리',emoji:'🌼',color:'#f0c84a',md:'08-12',why:'페르세우스자리 유성우가 한창인 무렵',build:buildTwinkle,stay:[35000,45000],
  first:'(솜빛 홀씨들이 반갑다는 듯 사르르 모여들어요)',bye:'(솜빛이들이 별바람을 타고 사르르 날아가요)',
  lines:()=>['(솜빛 홀씨가 반짝, 하고 빛나요)','(솜빛이들이 콩알호 둘레를 사르르 떠다녀요)','(솜빛 홀씨가 하트 모양으로 모여요 💛)','(후— 불면 날아갈 것처럼 가벼워요)'],action:null}
};
const BDAY_LINE={bada:'오늘은 제 생일이에요! 축하해 줘서 고마워요 🎂 별가루 나눠 드릴게요!',boreum:'어머, 제 생일을 기억해 줬네요. 고마워요 🎂 별가루 조금 나눠 드릴게요.',duder:'오늘 내 생일이야! 축하해 줘서 고마워 🎂 별가루 나눠 줄게!',twinkle:'(오늘은 솜빛이들의 생일! 케이크 모양으로 모여 반짝반짝 빛나요 🎂)'};
const HINT={bada:'가끔 떠돌이 가게를 열러 와요',boreum:'보름달 무렵에 자주 와요',duder:'목적지에 도착하거나 지도를 본 뒤에 와요',twinkle:'가끔 반짝 나타나요 · 밤에 조금 더 자주'};

/* ---------- build models (hidden until a visit) ---------- */
const V={};
for(const id of VIDS){const b=DEF[id].build();b.g.visible=false;b.g.scale.setScalar(b.scale);foreground.add(b.g);
 b.st={mood:'normal',temp:[],react:0,reactD:900,ru:0,idle:'',idleT:0,idleD:1,u:0,next:0,blink:false,walk:false,pound:0,scope:0};V[id]=b;
 const sid='v-'+id;F.pickable(b.g,sid,e=>tap(id,e));
 F.speaker(sid,{name:DEF[id].name,color:DEF[id].color,obj:id==='twinkle'?b.lead:b.g,dy:b.dy,visible:()=>cur&&cur.id===id&&b.g.visible,onBubble:()=>tap(id,null,true),fx:fx=>{if(fx==='hop'||fx==='love')react(id);}});
 F.addBirthday({id,name:DEF[id].name,emoji:DEF[id].emoji,md:DEF[id].md,why:DEF[id].why,met:()=>!!vs.met[id]});}
function setTemp(st,seq){st.temp=seq.map(([m,ms])=>[m,ms]);}
function react(id,mood='happy'){const st=V[id].st;st.react=st.reactD=900;st.ru=0;st.idle='';st.idleT=0;setTemp(st,[[mood,1800]]);}

/* ---------- cosmetics: ornaments by Momo's seat + trail colour ---------- */
const ORN={};
function buildOrn(id){const g=new T.Group();const wood=toon('#e8a87c'),leaf=toon('#7fd8a0'),gold=toon('#ffd96b',{emissive:'#ffb800',emissiveIntensity:.3}),cream=toon('#fff6e0');
 if(id==='orn-flower'){P(new T.CylinderGeometry(.12,.09,.16,14),wood,[0,0,0],g);P(new T.CylinderGeometry(.015,.015,.22,6),leaf,[0,.18,0],g,0);const l=P(sph(.06,8,6),leaf,[.06,.16,0],g,0);l.scale.set(1.4,.4,.8);P(starGeo(.08,.04,.03),toon('#ffe27a',{emissive:'#ffcf3a',emissiveIntensity:.35}),[0,.32,0],g,1.12);}
 if(id==='orn-lamp'){P(new T.CylinderGeometry(.1,.12,.04,10),toon('#c99a6b'),[0,0,0],g,0);P(sph(.1,14,10),toon('#fff3b0',{emissive:'#ffe27a',emissiveIntensity:.8}),[0,.12,0],g,1.1);P(new T.CylinderGeometry(.06,.1,.05,10),toon('#c99a6b'),[0,.24,0],g,0);P(new T.TorusGeometry(.04,.01,6,10),gold,[0,.3,0],g,0);}
 if(id==='orn-chime'){P(new T.CylinderGeometry(.008,.008,.45,4),cream,[0,.22,0],g,0);P(new T.BoxGeometry(.2,.02,.02),toon('#c99a6b'),[0,.45,0],g,0);const bell=new T.Group();bell.position.set(0,.02,0);g.add(bell);P(new T.ConeGeometry(.08,.12,12,1,true),toon('#a8e0ff'),[0,0,0],bell,1.1).material.side=T.DoubleSide;P(starGeo(.04,.02,.015),gold,[0,-.1,0],bell,0);g.userData.sway=bell;}
 if(id==='orn-mobile'){P(new T.CylinderGeometry(.01,.01,.4,4),cream,[0,.2,0],g,0);const bar=new T.Group();bar.position.set(0,.4,0);g.add(bar);P(new T.CylinderGeometry(.008,.008,.34,4),cream,[0,0,0],bar,0).rotation.z=Math.PI/2;P(sph(.06,12,8),toon('#ffb3a1'),[-.16,-.06,0],bar,1.1);const sat=P(sph(.05,12,8),toon('#ffe08a'),[.16,-.06,0],bar,1.1);P(new T.TorusGeometry(.08,.01,4,16),toon('#c8b6ff'),[.16,-.06,0],bar,0).rotation.x=1.2;g.userData.spin=bar;void sat;}
 g.position.set(.7,.2,.1);g.scale.setScalar(1.6);g.visible=false;shipHead.add(g);return g;}
function applyOrn(){for(const s of SHOP)if(s.cat==='orn'){if(vs.orn===s.id&&!ORN[s.id])ORN[s.id]=buildOrn(s.id);if(ORN[s.id])ORN[s.id].visible=vs.orn===s.id;}}
const plumeOrig=S.plume?.material?.color?S.plume.material.color.getHex():null;let trailSet=false;
function applyTrail(){const pm=S.plume?.material;if(!pm||!pm.color)return;const it=SHOP.find(s=>s.id===vs.trail);if(it){pm.color.set(it.hex);trailSet=true;}else if(trailSet&&plumeOrig!==null){pm.color.setHex(plumeOrig);trailSet=false;}}
function applyAll(){applyOrn();applyTrail();try{recolorFlags();}catch(e){}try{window.dispatchEvent(new CustomEvent('visitors:cosmetics',{detail:{flag:flagColor(),trail:vs.trail||null,orn:vs.orn||null}}));}catch(e){}}
function flagColor(){const it=SHOP.find(s=>s.id===vs.flag);return it?it.hex:null;}
/* diary flags (scene.js builds them from Game.flags()): swap the cloth material of entry flags to the bought colour; the final star flag stays gold.
 * Flags are found by their userData.cloth among foreground children (flight view) and scene-level groups (map); the original material is kept to restore. */
const flagMats={};let flagScanAt=0;
function recolorFlag(f,hex){const cl=f.userData.cloth;if(!cl||!cl.isMesh)return;const fd=cl.userData.flagData;if(fd&&fd.kind==='final')return;
 if(hex){if(!cl.userData.origMat)cl.userData.origMat=cl.material;const m=flagMats[hex]||(flagMats[hex]=toon(hex,{side:T.DoubleSide}));if(cl.material!==m)cl.material=m;}
 else if(cl.userData.origMat){cl.material=cl.userData.origMat;cl.userData.origMat=null;}}
function recolorFlags(){const hex=flagColor();for(const c of foreground.children)if(c.userData.cloth)recolorFlag(c,hex);
 for(const g of (S.scene?.children||[]))if(g.isGroup&&g!==foreground&&g!==S.world)for(const c of g.children)if(c.userData.cloth)recolorFlag(c,hex);}
applyAll();

/* ---------- visits ---------- */
let cur=null,mapSeenAt=0,lastFrame=performance.now(),nextCheck=performance.now()+3000,scopeT=0,loadAt=Date.now();
const SCOPE_MS=3400,home=new T.Vector3(),from=new T.Vector3(),tmp=new T.Vector3(),camR=new T.Vector3(),camU=new T.Vector3();
const scopeEl=document.createElement('div');scopeEl.className='vis-scope';scopeEl.hidden=true;scopeEl.setAttribute('aria-hidden','true');document.body.appendChild(scopeEl);
const panelOpen=()=>!!document.querySelector('dialog[open]');
function bdayToday(id){return DEF[id].md===today().slice(5)&&vs.met[id]&&vs.bdays[id]!==today();}
const bdayDue=()=>VIDS.some(id=>bdayToday(id)&&vs.bdayCame!==today());
function choose(s,info){if(!vs.visits)return'bada';
 for(const id of VIDS)if(bdayToday(id))return id;
 const m=F.moonPhase?F.moonPhase():{illum:0},near=s.phase==='arrived'||info.displayDistance<420||Date.now()-mapSeenAt<6*MIN;
 const w={bada:1,boreum:.25+2.6*Math.pow(m.illum,4),duder:near?2.2:0,twinkle:nightNow()?1.4:.9};
 let sum=0;for(const id of VIDS)sum+=w[id];let r=Math.random()*sum;for(const id of VIDS){r-=w[id];if(r<=0)return id;}return'bada';}
function spawn(id){const b=V[id],st=b.st;cur={id,phase:'in',u:0,stay:rand(...DEF[id].stay),greeted:false,taps:0,el:0,heart:0};b.g.visible=true;st.walk=true;st.react=0;st.temp=[];st.next=performance.now()+rand(4000,7000);
 if(bdayToday(id))vs.bdayCame=today();vs.visits++;vs.nextAt=Math.floor(Date.now()+rand(20,32)*MIN);persist();F.refresh?.();}
function leave(){if(!cur||cur.phase==='out')return;cur.phase='out';cur.u=0;V[cur.id].st.walk=true;if(F.calm())F.say('v-'+cur.id,{t:DEF[cur.id].bye,m:'happy'});}
function finish(){if(!cur)return;V[cur.id].g.visible=false;F.hideBubble('v-'+cur.id);cur=null;F.refresh?.();}

function ctxNow(id){let s=null;try{s=Game.snapshot();}catch(e){}return{night:nightNow(),moon:F.moonPhase?F.moonPhase():{name:'보름달',age:14.8,toFull:0,illum:1},destId:s?.destination?.id||'',dest:s?.destination?.name||'이곳',phase:s?.phase||'',h:vs.hearts[id]||0};}
const recent={};
function lineFor(id){const L=DEF[id].lines(ctxNow(id)).filter(Boolean),r=recent[id]||(recent[id]=[]);let l,n=0;do{l=pick(L);n++;}while(L.length>3&&r.includes(l)&&n<12);r.push(l);if(r.length>4)r.shift();return l;}
function tap(id,e,again){if(!cur||cur.id!==id||cur.phase==='out')return;const b=V[id],def=DEF[id];cur.stay=Math.max(cur.stay,25000);
 const sp=F.screenOf(id==='twinkle'?b.lead:b.g),x=e?e.clientX:sp.x,y=e?e.clientY:sp.y;
 const first=!vs.met[id];if(first){vs.met[id]=today();F.note(`새 손님을 만났어요! ${def.name} · ${def.kind}`);try{window.Codex?.discover?.({cat:'friend',id,name:def.name,emoji:def.emoji,fact:def.kind});}catch(err){}}
 if(!again&&vs.talked[id]!==today()){vs.talked[id]=today();vs.hearts[id]=Math.min(10,(vs.hearts[id]||0)+1);F.burst(x,y-30,['💗','💕','✨'],4);F.addDust(2,x+30,y-10);}
 // first meeting with 바다: a one-time welcome gift, so with the greeting the player can buy at least one flag (cheapest 8)
 if(first&&id==='bada'){const need=Math.max(6,8-F.dust);F.addDust(need,x-30,y-50);setTimeout(()=>F.note(`바다에게 첫 손님 선물을 받았어요! ✦ +${need}`),1400);}
 if(!again)react(id,first?'surprised':'happy');
 if(bdayToday(id)){vs.bdays[id]=today();vs.hearts[id]=Math.min(10,(vs.hearts[id]||0)+1);F.addDust(10,x,y-40);F.burst(x,y-20,['🎂','🎉','🎈','✨'],reduced?3:8);persist();F.say('v-'+id,{t:BDAY_LINE[id],m:'love'});F.refresh?.();return;}
 if(id==='twinkle'){tapTwinkle(x,y,first);persist();return;}
 persist();const act=def.action;F.say('v-'+id,first&&!again?{t:id==='bada'?def.first+' 첫 손님 기념으로 별가루를 조금 드릴게요. 가게 구경해 봐요~':def.first,m:'surprised',fn:act&&act.fn,label:act&&act.label}:{t:lineFor(id),m:'happy',fn:act&&act.fn,label:act&&act.label});F.refresh?.();}
function tapTwinkle(x,y,first){cur.heart=Math.max(cur.heart,4000);if(cur.taps<5){cur.taps++;vs.twinkles++;F.addDust(1,x,y-20);F.burst(x,y,['✨','⭐','💛'],reduced?2:5);}else F.burst(x,y,['💛'],2);
 if(first||Math.random()<.35)F.say('v-twinkle',{t:first?DEF.twinkle.first:pick(DEF.twinkle.lines()),m:'happy'});}
function poundTteok(){if(!cur||cur.id!=='boreum')return;const b=V.boreum,st=b.st;st.pound=2600;cur.stay=Math.max(cur.stay,25000);const sp=F.screenOf(b.g);
 setTimeout(()=>{if(!cur||cur.id!=='boreum')return;const m=F.moonPhase?F.moonPhase():null;
  if(vs.gift.boreum!==today()){vs.gift.boreum=today();vs.tteok++;persist();F.addDust(3,sp.x,sp.y-40);F.burst(sp.x,sp.y-30,['🍡','🌕','✨'],reduced?2:6);F.note('보름에게 달떡을 받았어요! 🍡 ✦ +3');
   F.say('v-boreum',{t:`쿵덕쿵덕, 다 됐어요! 갓 찧은 달떡 드세요. ${m?PHASE_FACT[m.name]||'':''}`,m:'love'});}
  else F.say('v-boreum',{t:`오늘 달떡은 벌써 드렸지요? 그래도 같이 찧으니 즐거워요. ${pick(MOON_FACTS)}`,m:'happy'});F.refresh?.();},reduced?300:2400);}
function lendScope(){if(!cur||cur.id!=='duder')return;const b=V.duder;b.st.scope=SCOPE_MS;scopeT=SCOPE_MS;scopeEl.hidden=false;cur.stay=Math.max(cur.stay,25000);vs.looks++;persist();
 const k=ctxNow('duder'),fs=destFacts(k.destId);setTimeout(()=>{if(cur&&cur.id==='duder')F.say('v-duder',{t:`망원경으로 ${k.dest}${josa(k.dest,'을','를')} 보니… ${fs.length?pick(fs):'반짝반짝, 별빛이 아주 또렷해!'}`,m:'happy'});},reduced?200:SCOPE_MS*.6);}

function greet(id){if(!F.calm(30000))return;const P2=(a,b)=>F.playSeq(a,{pair:b});
 if(id==='bada')Math.random()<.5?P2([{who:'v-bada',t:'안녕, 모모! 오늘은 반짝이는 물건을 잔뜩 가져왔어요.'},{who:'momo',t:'우와, 바다다! 구경하고 싶어!',fx:'hop'}],['v-bada','momo']):P2([{who:'tori',t:'삐빅! 떠돌이 가게 신호 감지!',fx:'note'},{who:'v-bada',t:'토리 씨, 이번엔 반짝반짝 나사도 있어요~'}],['tori','v-bada']);
 else if(id==='boreum')F.present('kongi')?P2([{who:'v-boreum',t:'콩이야, 떡방아 연습은 잘 하고 있니?'},{who:'kongi',t:'네, 이모! 쿵덕쿵덕!',fx:'hop'},{who:'v-boreum',t:'호호, 우리 콩이 다 컸네.'}],['v-boreum','kongi']):P2([{who:'momo',t:'우와, 초승달 배를 탄 토끼야!',fx:'surprised'},{who:'v-boreum',t:'호호, 콩이 친구구나. 반가워요.'}],['momo','v-boreum']);
 else if(id==='duder')P2([{who:'v-duder',t:'토리, 별 좌표 좀 맞춰 줄래?'},{who:'tori',t:'좌표 계산 완료! 삐빅!',fx:'note'},{who:'v-duder',t:'고마워! 오늘 관측도 순조롭겠어.'}],['v-duder','tori']);
 else if(id==='twinkle')P2([{who:'momo',t:'우와, 솜빛 홀씨들이야! 가운데 솜뭉치를 살짝 눌러 볼까?',fx:'love'}],null);}

/* swarm targets: drifting orbits around the ship, blending into a heart that faces the camera */
function twinklePos(b,t,center,hw,e){camR.set(1,0,0).applyQuaternion(camera.quaternion);camU.set(0,1,0).applyQuaternion(camera.quaternion);
 b.stars.forEach((s,i)=>{const d=s.userData,a=d.a+t*d.sp*A;tmp.set(center.x+Math.cos(a)*d.r,center.y+Math.sin(t*.0013+d.ph)*.7*A+.3,center.z+Math.sin(a)*d.r*.6);
  if(hw>0){const th=i/TW_N*TAU,hx=16*Math.pow(Math.sin(th),3),hy=13*Math.cos(th)-5*Math.cos(2*th)-2*Math.cos(3*th)-Math.cos(4*th),k=.085;
   from.copy(center).addScaledVector(camR,hx*k).addScaledVector(camU,hy*k+.5);tmp.lerp(from,hw);}
  if(e<1){from.set(center.x+Math.cos(d.a)*14,center.y+9+d.r,center.z-8);tmp.lerp(from,1-e);}
  s.position.copy(tmp);d.sprite.material.opacity=(.55+.35*Math.sin(t*.006+d.ph))*Math.min(1,e*1.5);});
 b.lead.position.set(center.x+Math.sin(t*.0009)*.8*A,center.y+1.6+Math.sin(t*.002)*.15*A,center.z+.8);if(e<1)b.lead.position.lerp(from.set(center.x,center.y+10,center.z-8),1-e);
 b.lead.lookAt(camera.position);b.lm.rotation.z=Math.sin(t*.003)*.2*A;}

S.hooks.push((t,s,info)=>{const now=performance.now(),dt=Math.min(100,now-lastFrame);lastFrame=now;
 if(now>flagScanAt){flagScanAt=now+300;try{recolorFlags();}catch(e){}}
 if(info.isOverview){mapSeenAt=Date.now();if(!scopeEl.hidden){scopeEl.hidden=true;scopeT=0;}return;}
 if(vs.orn&&ORN[vs.orn]){const o=ORN[vs.orn].userData;if(o.sway)o.sway.rotation.z=Math.sin(t*.003)*.3*A;if(o.spin)o.spin.rotation.y=t*.001*A;}
 if(!cur){if(now>nextCheck){nextCheck=now+4000;const bd=bdayDue()&&Date.now()-loadAt>90000;if((Date.now()>=vs.nextAt||bd)&&F.calm()&&!F.eventActive&&!panelOpen())spawn(choose(s,info));}}
 if(cur){const b=V[cur.id],st=b.st,id=cur.id;cur.el+=dt;
  // timers
  if(cur.phase==='in'){cur.u=Math.min(1,cur.u+dt/(reduced?700:2600));if(cur.u>=1){cur.phase='stay';st.walk=false;}}
  else if(cur.phase==='stay'){if(!panelOpen())cur.stay-=dt;if(!cur.greeted&&cur.el>3500&&(F.calm(30000)||cur.el>60000)){cur.greeted=true;if(Math.random()<.75)greet(id);}if(cur.stay<=0&&!(F.busy&&cur.stay>-20000)){leave();}}
  else if(cur.phase==='out'){cur.u=Math.min(1,cur.u+dt/(reduced?700:2600));if(cur.u>=1){finish();return;}}
  if(st.react>0){st.react=Math.max(0,st.react-dt);st.ru=1-st.react/st.reactD;}
  if(st.idleT>0){st.idleT=Math.max(0,st.idleT-dt);st.u=1-st.idleT/st.idleD;if(!st.idleT)st.idle='';}
  if(st.pound>0)st.pound=Math.max(0,st.pound-dt);if(st.scope>0)st.scope=Math.max(0,st.scope-dt);
  if(st.temp.length){st.temp[0][1]-=dt;if(st.temp[0][1]<=0)st.temp.shift();}
  const sleepy=nightNow()&&id==='bada';st.mood=st.temp.length?st.temp[0][0]:sleepy?'sleepy':'normal';
  if(now>st.next&&st.react<=0&&st.idleT<=0&&b.idle.length&&!reduced){const a=pick(b.idle);st.idle=a[0];st.idleT=st.idleD=a[1];st.u=0;st.next=now+rand(5000,10000);}
  for(const f of b.faces)updateFace(f,st.mood,dt,st);
  // placement near the ship (pulled in on narrow phone screens like the other friends)
  const nar=Math.min(1,camera.aspect/1.2),e=cur.phase==='in'?easeInOut(cur.u):cur.phase==='out'?1-easeInOut(cur.u):1;
  if(id==='twinkle'){if(cur.heart>0)cur.heart=Math.max(0,cur.heart-dt);const cyc=(cur.el%16000)/16000,auto=cyc>.45&&cyc<.75?Math.sin((cyc-.45)/.3*Math.PI):0,hw=Math.max(auto,cur.heart>0?Math.min(1,cur.heart/800):0);
   home.copy(ship.position);twinklePos(b,t,home,clamp01(hw)*clamp01(e*2-1),e);}
  else{// right of the ship, clear of its wing tip; on phones level with the ship (not lowered) so the bottom telemetry card never covers the guest
   home.set(ship.position.x+3.9*Math.max(.5,nar)+(nar<.8?.45:0),ship.position.y+(nar<.8?.3:.15),ship.position.z+1.4);
   from.set(home.x+9,home.y+(id==='boreum'?6:3),home.z-5);if(reduced){b.g.position.copy(home);b.g.scale.setScalar(b.scale*Math.max(.05,e));}else b.g.position.lerpVectors(from,home,e);
   b.g.position.y+=Math.sin(t*.0011)*.08*A;b.g.lookAt(camera.position.x,b.g.position.y,camera.position.z);b.anim(t,st,dt);}
 }
 // telescope: a gentle zoom pulse with an eyepiece vignette (the scene resets fov every frame)
 if(scopeT>0){scopeT=Math.max(0,scopeT-dt);const u=1-scopeT/SCOPE_MS,k=Math.sin(Math.PI*clamp01(u));camera.fov*=1-(reduced?.1:.32)*k;camera.updateProjectionMatrix();scopeEl.style.opacity=k.toFixed(3);if(!scopeT)scopeEl.hidden=true;}
});

/* ---------- 친구들 panel sections ---------- */
F.addSection((box,{section,h,bar})=>{
 {const met=VIDS.filter(id=>vs.met[id]).length,{d,body}=section('visitors','🧳 떠돌이 손님들',`${met} / ${VIDS.length}`);
  body.append(h('p','vis-now',cur?(vs.met[cur.id]?`지금 ${DEF[cur.id].name}${josa(DEF[cur.id].name,'이','가')} 콩알호 곁에 와 있어요! 눌러서 인사해 보세요.`:'지금 처음 보는 손님이 콩알호 곁에 와 있어요! 눌러서 인사해 보세요.'):'지금은 손님이 없어요. 손님은 가끔, 한 번에 한 명씩 찾아와요.'));
  const grid=h('div','vis-grid');for(const id of VIDS){const def=DEF[id],m=!!vs.met[id],c=h('div','vis-card'+(m?'':' unknown')+(cur&&cur.id===id?' here':''));c.style.setProperty('--c',def.color);
   c.append(h('span','vis-emoji',m?def.emoji:'❔'),h('b',null,m?def.name:'???'),h('small',null,m?def.kind:'아직 만나지 못한 손님'));
   if(m){const hv=vs.hearts[id]||0;c.append(h('span','vis-hearts',`♥ ${hv} / 10`));}
   let hint=HINT[id];if(id==='boreum'&&F.moonPhase){const mp=F.moonPhase();hint+=mp.name==='보름달'?' · 오늘은 보름달!':` · 보름달까지 ${Math.max(1,Math.round(mp.toFull))}일`;}
   c.append(h('small','vis-hint','📍 '+hint));grid.append(c);}
  body.append(grid);const stats=[];if(vs.tteok)stats.push(`받은 달떡 ${vs.tteok}개`);if(vs.looks)stats.push(`망원경 관측 ${vs.looks}번`);if(vs.twinkles)stats.push(`솜빛 인사 ${vs.twinkles}번`);if(stats.length)body.append(h('small','fr-hint',stats.join(' · ')));box.append(d);}
 {const open=cur&&cur.id==='bada'&&cur.phase!=='out',{d,body}=section('v-shop','🐚 바다의 떠돌이 가게',open?'영업 중!':'쉬는 중');
  body.append(h('p','vis-now',open?'바다가 와 있어요! 별가루로 마음껏 골라요. 산 물건은 언제든 바꿔 달 수 있어요.':'바다가 들르면 살 수 있어요. 이미 산 물건은 지금도 바꿔 달 수 있어요.'));
  const cheap=Math.min(...SHOP.filter(s=>!vs.owned.includes(s.id)).map(s=>s.cost),Infinity),wal=h('div','vis-wallet');wal.append(h('span',null,'내 별가루'),h('b',null,`✦ ${F.dust}`));
  if(open&&cheap!==Infinity&&F.dust<cheap)wal.append(h('small',null,'별사탕 +1 · 별똥별 +3 · 하루 첫 인사 +2로 모을 수 있어요'));body.append(wal);
  const msg=h('small','vis-msg');msg.setAttribute('role','status');body.append(msg);
  for(const [cat,title] of CATS){body.append(h('h4','vis-cat',title));const g=h('div','vis-shop');
   for(const it of SHOP.filter(s=>s.cat===cat)){const own=vs.owned.includes(it.id),on=vs[cat]===it.id,poor=!own&&open&&F.dust<it.cost,btn=h('button','vis-item'+(on?' on':'')+(!own&&!open?' closed':'')+(poor?' poor':''));btn.type='button';
    const sw=h('i','vis-sw',it.icon||'');if(it.hex)sw.style.setProperty('--p',it.hex);btn.append(sw,h('b',null,it.name),h('small',null,on?'다는 중 · 빼기':own?'달기':poor?`✦ ${it.cost} · ${it.cost-F.dust}개 더`:`✦ ${it.cost}`));
    btn.setAttribute('aria-pressed',String(on));
    btn.onclick=()=>{if(own){vs[cat]=on?'':it.id;persist();applyAll();F.refresh();return;}
     if(!(cur&&cur.id==='bada')){msg.textContent='바다가 다시 들르면 살 수 있어요 🐚';return;}
     if(!F.spendDust(it.cost)){msg.textContent=`별가루가 ${it.cost-F.dust}개 더 필요해요 ✦`;return;}
     vs.owned.push(it.id);vs[cat]=it.id;persist();applyAll();F.note(`${it.name}${josa(it.name,'을','를')} 샀어요! 바로 달아 두었어요 ✨`);if(cur&&cur.id==='bada'){react('bada','love');F.say('v-bada',{t:'고마워요! 잘 어울릴 거예요~ 🐚',m:'love'});}F.refresh();};
    g.append(btn);}
   body.append(g);}
  box.append(d);}
});

window.Visitors={flagColor,trailColor:()=>SHOP.find(s=>s.id===vs.trail)?.hex||null,ornament:()=>vs.orn||null,current:()=>cur?cur.id:null,
 moon:()=>F.moonPhase?F.moonPhase():null,list:()=>VIDS.map(id=>({id,name:DEF[id].name,kind:DEF[id].kind,met:!!vs.met[id],hearts:vs.hearts[id]||0,birthday:DEF[id].md})),
 shop:()=>SHOP.map(s=>({...s,owned:vs.owned.includes(s.id),on:vs[s.cat]===s.id})),get key(){return VKEY;},
 // QA only (?qa=3d): call a visitor right away for testing
 summon:QA?(id=>{if(!VIDS.includes(id))return false;if(cur)finish();spawn(id);return true;}):undefined};
})();

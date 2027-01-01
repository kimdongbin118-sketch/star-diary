/* 별 사이의 격납고 — 우주선 모양 5종(모두 이 프로젝트 고유 디자인) + 첫 시작 커스터마이즈.
 * 프로필은 일기(star-diary-v1)·친구들(star-diary-friends-v1)과 따로 star-diary-profile-v1 에 저장된다. */
(function(){
'use strict';
const S=window.Space;if(!S||!S.shipBody||!S.part||!S.mats)return;
const {T,shipBody,part,mats:M,toon,starGeo}=S;
const QA=typeof KEY==='string'&&KEY.includes('qa');
const PKEY=QA?'star-diary-profile-v1-qa':'star-diary-profile-v1',FKEY=QA?'star-diary-friends-v1-qa':'star-diary-friends-v1';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAINTS=[['peach','복숭아','#ffb3a1'],['mint','민트','#9fe3c9'],['lavender','라벤더','#c8b6ff'],['lemon','레몬','#ffe08a'],['sky','하늘','#9fd6ff'],['strawberry','딸기우유','#ff9fc4']];
const PAINT_IDS=PAINTS.map(p=>p[0]),paintHex=id=>(PAINTS.find(p=>p[0]===id)||PAINTS[0])[2];
const DEFAULT_SHIP='콩알호';
const lilac=toon('#b9a7f0'),tea=toon('#f3d2a2');
const P=(geo,mat,pos,g,ink=1.06)=>part(geo,mat,pos,g,ink);
const glassDome=(r,pos,g)=>{P(new T.SphereGeometry(r,32,18,0,Math.PI*2,0,Math.PI/2),M.glassMat,pos,g,0);P(new T.TorusGeometry(r,.09,10,40),M.creamMat,pos,g).rotation.x=Math.PI/2;};
const engine=(rt,rb,len,pos,g)=>{P(new T.CylinderGeometry(rt,rb,len,24),lilac,pos,g).rotation.x=Math.PI/2;};

/* ---------- 디자인 ---------- */
// 콩알호: scene.js 가 만든 기존 선체를 그대로 한 그룹으로 옮겨 보관한다.
function buildBean(){const g=new T.Group();g.name='bean';for(const c of [...shipBody.children])g.add(c);return {group:g,head:[0,.72,-.3],plume:[0,-.1,2.55],plume2:[0,-.1,2.35],spin:[]};}
// 마카롱호: 납작한 두 겹 과자 껍질 + 크림 + 프릴, 위에 유리 돔.
function buildMacaron(){const g=new T.Group();
 for(const y of [.24,-.34]){const s=P(new T.SphereGeometry(1.45,44,22),M.paintMat,[0,y,0],g);s.scale.set(1,.3,1);}
 P(new T.CylinderGeometry(1.32,1.32,.34,44),M.creamMat,[0,-.05,0],g,1.04);
 for(let i=0;i<18;i++){const a=i/18*Math.PI*2;for(const y of [.06,-.16])P(new T.SphereGeometry(.12,10,8),M.paintMat,[Math.cos(a)*1.36,y,Math.sin(a)*1.36],g,0);}
 const sprinkle=[M.yellowMat,M.pinkMat,M.mintMat,M.creamMat];
 [.3,1.15,2.05,2.9,3.75,4.6,5.45].forEach((a,i)=>{const c=P(new T.CapsuleGeometry(.05,.16,4,8),sprinkle[i%4],[Math.cos(a)*1.1,.52,Math.sin(a)*1.1],g,0);c.rotation.set(Math.PI/2,0,a*2.3);});
 glassDome(.82,[0,.5,0],g);
 P(new T.SphereGeometry(.16,14,10),M.yellowMat,[0,-.05,-1.42],g,0);
 engine(.32,.42,.36,[0,-.05,1.45],g);
 return {group:g,head:[0,.52,0],plume:[0,-.05,2.22],plume2:[0,-.05,2.06],spin:[]};}
// 별빛버스: 길쭉한 캡슐 몸통, 따뜻한 동그란 창문 줄, 앞쪽 유리 운전석.
function buildBus(){const g=new T.Group();
 const body=P(new T.CapsuleGeometry(.86,2,12,28),M.paintMat,[0,0,0],g);body.rotation.x=Math.PI/2;body.scale.set(1.08,1,1);
 const belly=P(new T.CapsuleGeometry(.88,2,12,28),M.creamMat,[0,-.5,0],g,1.03);belly.rotation.x=Math.PI/2;belly.scale.set(1.1,1.01,.45);
 for(const z of [-1,1]){const band=P(new T.TorusGeometry(.88,.07,8,40),M.pinkMat,[0,0,z],g,0);band.scale.set(1.08,1,1);}
 for(const x of [-1,1])for(const z of [-.2,.4,1]){P(new T.CylinderGeometry(.19,.19,.06,20),M.yellowMat,[x*.92,.12,z],g,0).rotation.z=Math.PI/2;P(new T.TorusGeometry(.2,.055,8,24),M.creamMat,[x*.93,.12,z],g,1.1).rotation.y=Math.PI/2;}
 glassDome(.62,[0,.6,-.95],g);
 for(const x of [-1,1]){P(new T.SphereGeometry(.12,12,8),M.yellowMat,[x*.42,-.05,-1.72],g,0);for(const z of [-.75,.85]){const w=P(new T.SphereGeometry(.3,18,12),M.mintMat,[x*.95,-.62,z],g);w.scale.set(.6,1,1.2);}}
 P(new T.CylinderGeometry(.03,.03,.5,8),M.creamMat,[0,1.08,.55],g,0);const star=P(starGeo(.18,.08,.08),M.yellowMat,[0,1.42,.55],g,1.12);star.userData.spin=true;
 engine(.36,.46,.34,[0,-.05,1.95],g);
 return {group:g,head:[0,.62,-.95],plume:[0,-.05,2.72],plume2:[0,-.05,2.56],spin:[]};}
// 종이연호: 둥글린 종이비행기 날개 + 크림 몸통 + 하늘하늘 리본 꼬리.
function roundedShape(pts,r){const s=new T.Shape(),V=T.Vector2,n=pts.length;for(let i=0;i<n;i++){const c=new V(...pts[i]),pv=new V(...pts[(i+n-1)%n]),nx=new V(...pts[(i+1)%n]);const a=pv.sub(c).normalize().multiplyScalar(r).add(c),b=nx.sub(c).normalize().multiplyScalar(r).add(c);i?s.lineTo(a.x,a.y):s.moveTo(a.x,a.y);s.quadraticCurveTo(c.x,c.y,b.x,b.y);}s.closePath();return s;}
function buildKite(){const g=new T.Group();
 const wg=new T.ExtrudeGeometry(roundedShape([[0,1.95],[1.95,-.75],[0,-.35],[-1.95,-.75]],.32),{depth:.1,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelSegments:3,curveSegments:10});wg.translate(0,0,-.05);wg.rotateX(-Math.PI/2);
 P(wg,M.paintMat,[0,0,0],g,1.04);
 const body=P(new T.CapsuleGeometry(.4,1.7,10,20),M.creamMat,[0,.08,.1],g);body.rotation.x=Math.PI/2;body.scale.set(1,1,.85);
 for(const x of [-1,1]){const f=P(new T.SphereGeometry(.5,16,12),M.mintMat,[x*1.62,.2,-.52],g);f.scale.set(.12,.55,.5);P(new T.SphereGeometry(.11,10,8),x<0?M.pinkMat:M.yellowMat,[x*1.62,.5,-.52],g,0);}
 const fin=P(new T.SphereGeometry(.5,16,12),M.mintMat,[0,.5,1.05],g);fin.scale.set(.12,.8,.9);
 glassDome(.6,[0,.32,-.3],g);
 engine(.26,.34,.3,[0,.08,1.42],g);
 const bows=[];for(let i=0;i<6;i++){const b=new T.Group();b.position.set(0,-.45-i*.05,1.6+i*.36);g.add(b);const m=i%2?M.yellowMat:M.pinkMat;for(const x of [-1,1]){const w=P(new T.SphereGeometry(.13,12,8),m,[x*.11,0,0],b,1.12);w.scale.set(1,.55,.6);}P(new T.SphereGeometry(.05,8,6),M.creamMat,[0,0,0],b,0);bows.push(b);}
 return {group:g,head:[0,.34,-.3],plume:[0,.08,2.15],plume2:[0,.08,2],spin:[t=>bows.forEach((b,i)=>{b.position.x=Math.sin(t*.004+i*.9)*.05*(i+1);b.rotation.z=Math.sin(t*.004+i*.9)*.3;})]};}
// 찻잔호: 밀크티가 담긴 찻잔 몸통 + 받침 + 손잡이, 꼭대기에 빙글빙글 프로펠러.
function buildTeacup(){const g=new T.Group();
 const cup=P(new T.SphereGeometry(1.18,44,22,0,Math.PI*2,Math.PI/2,Math.PI/2),M.paintMat,[0,.15,0],g);cup.scale.set(1,.92,1);
 P(new T.CircleGeometry(1.12,44),tea,[0,.13,0],g,0).rotation.x=-Math.PI/2;
 P(new T.TorusGeometry(1.18,.11,10,48),M.creamMat,[0,.15,0],g,1.04).rotation.x=Math.PI/2;
 P(new T.CylinderGeometry(.5,.42,.18,28),M.creamMat,[0,-.98,0],g);
 P(new T.CylinderGeometry(1.05,.8,.12,44),M.creamMat,[0,-1.1,0],g,1.04);
 P(new T.TorusGeometry(1,.05,8,48),M.pinkMat,[0,-1.04,0],g,0).rotation.x=Math.PI/2;
 P(new T.TorusGeometry(.36,.11,10,28),M.creamMat,[1.22,-.15,0],g,1.08);
 glassDome(1,[0,.15,0],g);
 P(new T.CylinderGeometry(.035,.035,.38,8),M.creamMat,[0,1.32,0],g,0);P(new T.SphereGeometry(.09,10,8),M.yellowMat,[0,1.5,0],g,0);
 const blades=new T.Group();blades.position.set(0,1.52,0);g.add(blades);for(const x of [-1,1]){const b=P(new T.SphereGeometry(.4,16,10),M.mintMat,[x*.36,0,0],blades,1.08);b.scale.set(1,.08,.24);}
 for(const x of [-1,1])P(new T.SphereGeometry(.1,10,8),M.yellowMat,[x*.38,-.25,-1],g,0);
 engine(.28,.36,.34,[0,-.35,1.15],g);
 return {group:g,head:[0,.16,0],plume:[0,-.35,1.92],plume2:[0,-.35,1.77],spin:[t=>{blades.rotation.y=t*.012;}]};}

const DESIGNS=[
 {id:'bean',name:'콩알호',desc:'동글동글 콩 모양, 처음부터 함께한 우주선',icon:'🫘',build:buildBean},
 {id:'macaron',name:'마카롱호',desc:'크림을 품은 납작 과자 원반',icon:'🍪',build:buildMacaron},
 {id:'bus',name:'별빛버스',desc:'창문마다 불이 켜진 길쭉한 버스',icon:'🚌',build:buildBus},
 {id:'kite',name:'종이연호',desc:'리본 꼬리를 단 종이비행기 날개',icon:'🪁',build:buildKite},
 {id:'teacup',name:'찻잔호',desc:'밀크티 찻잔 위 빙글 프로펠러',icon:'🍵',build:buildTeacup}
];
const DESIGN_IDS=DESIGNS.map(d=>d.id),cache={};
const built=id=>cache[id]||(cache[id]=DESIGNS.find(d=>d.id===id).build());
built('bean'); // 다른 디자인보다 먼저 기존 선체를 보관
let current='bean',spin=[];
function apply(id){if(!DESIGN_IDS.includes(id))id='bean';let b;try{b=built(id);}catch(e){console.error(e);id='bean';b=built('bean');}
 for(const c of [...shipBody.children])shipBody.remove(c); // 숨기지 않고 빼낸다(보이지 않는 선체가 터치 판정에 걸리지 않게)
 shipBody.add(b.group);shipBody.name=id;S.shipHead.position.set(...b.head);S.plume.position.set(...b.plume);S.plume2.position.set(...b.plume2);current=id;spin=b.spin;return id;}
S.hooks.push(t=>{if(reduced)return;for(const f of spin)f(t);});

/* ---------- 프로필 (저장값은 믿지 않는다) ---------- */
const badCode=c=>c<32||(c>=127&&c<=159)||(c>=0x200b&&c<=0x200f)||(c>=0x2028&&c<=0x202e)||(c>=0x2066&&c<=0x2069)||c===0xfeff;
const cleanName=v=>typeof v==='string'?Array.from(Array.from(v).filter(ch=>!badCode(ch.codePointAt(0))).join('').trim()).slice(0,12).join('').trim():'';
function cleanProfile(v){if(!v||typeof v!=='object'||Array.isArray(v)||v.version!==1)return null;
 return {version:1,design:DESIGN_IDS.includes(v.design)?v.design:'bean',paint:PAINT_IDS.includes(v.paint)?v.paint:'peach',captain:cleanName(v.captain),shipName:cleanName(v.shipName)||DEFAULT_SHIP,createdAt:Number.isFinite(v.createdAt)&&v.createdAt>0&&v.createdAt<8e15?v.createdAt:Date.now()};}
let profile=null,firstLaunch=false;
(function load(){let raw=null;try{raw=localStorage.getItem(PKEY);}catch(e){return;} // 저장소를 못 쓰면 매번 묻지 않는다
 if(raw===null){firstLaunch=true;return;}try{profile=cleanProfile(JSON.parse(raw));}catch(e){profile=null;}
 // keep storage tidy too (otherwise junk from a tampered file stays and is exported again): cleaned value is written back;
 // an unreadable value is kept aside as PKEY-corrupt (nothing is lost) and removed, so the ship dialog starts fresh
 try{if(profile){const txt=JSON.stringify(profile);if(txt!==raw)localStorage.setItem(PKEY,txt);}
  else{const bk=`${PKEY}-corrupt`;if(localStorage.getItem(bk)===null)localStorage.setItem(bk,raw.slice(0,200000));localStorage.removeItem(PKEY);}}catch(e){}
 if(!profile)firstLaunch=true;})();
const defaults=()=>({version:1,design:'bean',paint:friendsPaint()||'peach',captain:'',shipName:DEFAULT_SHIP,createdAt:Date.now()});
function friendsSave(){const f=window.Friends?.save;return f&&typeof f==='object'?f:null;}
function friendsPaint(){const f=friendsSave();return f&&PAINT_IDS.includes(f.paint)?f.paint:'';}
function ownedPaints(){const f=friendsSave();if(!f)return PAINT_IDS.slice();const o=Array.isArray(f.owned)?f.owned.filter(x=>PAINT_IDS.includes(x)):[];return o.length?o:['peach'];}
function saveProfile(p){profile=p;try{localStorage.setItem(PKEY,JSON.stringify(p));return true;}catch(e){return false;}}
// 고른 색은 친구들 저장(페인트 가게)에 '보유+칠하는 중'으로 넣어 가게와 어긋나지 않게 한다.
function commitPaint(id){S.paintMat.color.set(paintHex(id));const f=friendsSave();if(!f)return;if(!Array.isArray(f.owned))f.owned=['peach'];if(!f.owned.includes(id))f.owned.push(id);f.paint=id;try{localStorage.setItem(FKEY,JSON.stringify(f));}catch(e){}}
function restorePaint(){S.paintMat.color.set(paintHex(friendsPaint()||profile?.paint||'peach'));}

/* ---------- 화면 반영 ---------- */
function updateLabels(){const p=profile||defaults();const head=document.querySelector('#flightPanel .dialog-head span');if(head){head.textContent=`✦ ${p.shipName} 항해 수첩`;head.title=p.captain?`선장 ${p.captain}`:'';}
 if(entryInfo)entryInfo.textContent=p.captain?`${p.captain} 선장의 ${p.shipName}`:`나의 우주선 · ${p.shipName}`;}
let entryInfo=null;
(function makeEntry(){const sec=document.getElementById('friends');if(!sec)return;const box=document.createElement('div');box.className='hangar-entry';box.id='hangarEntry';
 entryInfo=document.createElement('span');const btn=document.createElement('button');btn.type='button';btn.className='hangar-btn';btn.textContent='🚀 격납고';btn.setAttribute('aria-label','격납고 열기: 우주선 모양·색·이름 바꾸기');btn.addEventListener('click',()=>open());
 box.append(entryInfo,btn);const body=document.getElementById('friendsBody');if(body&&body.parentNode===sec)body.after(box);else sec.appendChild(box);})();

/* ---------- 미리보기 (화면 밖 WebGL) ---------- */
let pv=null;
// Object3D.clone 은 userData 를 JSON 으로 복사하므로(친구 얼굴 메시 참조 등) 복제하는 동안만 비워 둔다.
function safeClone(o){const kept=[];o.traverse(x=>{kept.push([x,x.userData]);x.userData={};});try{return o.clone(true);}finally{for(const [x,u] of kept)x.userData=u;}}
function makePreview(){if(pv)return pv;let r;try{r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){return null;}
 r.outputColorSpace=T.SRGBColorSpace;r.setSize(320,190,false);const sc=new T.Scene();sc.add(new T.AmbientLight('#ffffff',1.3));const dl=new T.DirectionalLight('#ffffff',2.3);dl.position.set(-2,4,-3);sc.add(dl);
 const cam=new T.PerspectiveCamera(30,320/190,.1,100);cam.position.set(-6.4,3.1,-3.6);cam.lookAt(0,0,0);const models={};
 for(const d of DESIGNS){const b=built(d.id),turn=new T.Group(),inner=new T.Group();inner.add(safeClone(b.group));const head=safeClone(S.shipHead);head.position.set(...b.head);inner.add(head);
  const box=new T.Box3().setFromObject(inner),c=box.getCenter(new T.Vector3()),rad=box.getBoundingSphere(new T.Sphere()).radius||2;inner.position.sub(c);turn.add(inner);turn.scale.setScalar(2.5/rad);turn.visible=false;sc.add(turn);models[d.id]=turn;}
 r.domElement.className='ships-canvas';r.domElement.setAttribute('aria-hidden','true');pv={r,sc,cam,models,raf:0};return pv;}
function snap(id,angle){const m=pv.models[id];for(const k in pv.models)pv.models[k].visible=k===id;m.rotation.y=angle;pv.r.render(pv.sc,pv.cam);}
function thumbs(){if(!pv)return;const urls={};for(const d of DESIGNS){snap(d.id,.55);try{urls[d.id]=pv.r.domElement.toDataURL('image/png');}catch(e){}}
 dlg.querySelectorAll('.ship-card img').forEach(img=>{const u=urls[img.dataset.id];if(u)img.src=u;});}
function loop(t){if(!pv||!dlg.open)return;snap(sel.design,reduced?.55:.55+t*.0007);pv.raf=requestAnimationFrame(loop);}
// keep ONE preview renderer for the page: disposing it would also dispose geometries/materials shared with the main scene
function stopPreview(){if(!pv)return;cancelAnimationFrame(pv.raf);pv.raf=0;pv.r.domElement.remove();}

/* ---------- 커스터마이즈 창 ---------- */
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const dlg=el('dialog','ships-dialog');dlg.id='shipsDialog';dlg.setAttribute('aria-labelledby','shipsTitle');
const head=el('div','ships-head'),title=el('h2',null,'우주선을 꾸며 볼까요?');title.id='shipsTitle';const xBtn=el('button','ships-x','×');xBtn.type='button';head.append(title,xBtn);
const lead=el('p','ships-lead'),stage=el('div','ships-stage'),stageName=el('b','ships-stage-name');stage.append(stageName);
const designSet=el('fieldset','ships-set'),designGrid=el('div','ship-cards');designSet.append(el('legend',null,'우주선 모양'),designGrid);
for(const d of DESIGNS){const lab=el('label','ship-card'),inp=el('input');inp.type='radio';inp.name='shipDesign';inp.value=d.id;const img=el('img');img.alt='';img.dataset.id=d.id;const ph=el('span','ship-icon',d.icon);ph.setAttribute('aria-hidden','true');
 lab.append(inp,ph,img,el('b',null,d.name),el('small',null,d.desc));designGrid.append(lab);}
const paintSet=el('fieldset','ships-set'),paintGrid=el('div','ship-paints'),paintNote=el('small','ships-note');paintSet.append(el('legend',null,'몸체 색'),paintGrid,paintNote);
for(const [id,label,hex] of PAINTS){const lab=el('label','ship-paint'),inp=el('input');inp.type='radio';inp.name='shipPaint';inp.value=id;const dot=el('i');dot.style.setProperty('--p',hex);lab.append(inp,dot,el('b',null,label),el('small','lock',''));paintGrid.append(lab);}
const names=el('div','ships-names');
function nameField(label,ph,id){const lab=el('label','ships-field'),inp=el('input');inp.id=id;inp.type='text';inp.maxLength=12;inp.placeholder=ph;inp.autocomplete='off';inp.spellcheck=false;const cnt=el('small','ships-count');lab.append(el('span',null,label),inp,cnt);names.append(lab);inp.addEventListener('input',()=>{cnt.textContent=`${Array.from(inp.value).length}/12`;});return inp;}
const capIn=nameField('선장 이름','이름 없는 선장','shipsCaptain'),nameIn=nameField('우주선 이름',DEFAULT_SHIP,'shipsName');
const foot=el('div','ships-foot'),skipBtn=el('button','ships-skip','기본값으로'),goBtn=el('button','ships-go','출발 준비 완료');skipBtn.type=goBtn.type='button';foot.append(skipBtn,goBtn);
dlg.append(head,lead,stage,designSet,paintSet,names,foot);document.body.appendChild(dlg);

let sel=null,mode='first',before=null;
function refresh(){const d=DESIGNS.find(x=>x.id===sel.design);stageName.textContent=d.name;
 dlg.querySelectorAll('.ship-card').forEach(l=>{const i=l.querySelector('input');i.checked=i.value===sel.design;l.classList.toggle('on',i.checked);});
 const owned=mode==='first'?PAINT_IDS:ownedPaints();
 dlg.querySelectorAll('.ship-paint').forEach(l=>{const i=l.querySelector('input'),ok=owned.includes(i.value);i.disabled=!ok;i.checked=i.value===sel.paint;l.classList.toggle('on',i.checked);l.classList.toggle('locked',!ok);l.querySelector('.lock').textContent=ok?'':'가게에서';});
 paintNote.textContent=mode==='first'?'첫 출발 선물! 여섯 가지 색 중 무엇이든 골라요.':'다른 색은 친구들 창의 페인트 가게에서 별가루로 살 수 있어요.';}
designGrid.addEventListener('change',e=>{if(e.target.name!=='shipDesign')return;sel.design=apply(e.target.value);refresh();});
paintGrid.addEventListener('change',e=>{if(e.target.name!=='shipPaint'||e.target.disabled)return;sel.paint=e.target.value;S.paintMat.color.set(paintHex(sel.paint));refresh();thumbs();});
dlg.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation(); /* 게임 단축키(J·D·F…)가 입력 중에 눌리지 않게 */
 if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type==='text'){e.preventDefault();finish(true);}});
dlg.addEventListener('close',()=>stopPreview());
dlg.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
xBtn.addEventListener('click',()=>finish(false));skipBtn.addEventListener('click',()=>{if(mode==='first')finish(false);else{const d=defaults();sel.design=apply('bean');sel.paint=ownedPaints().includes(sel.paint)?sel.paint:'peach';capIn.value='';nameIn.value=d.shipName;capIn.dispatchEvent(new Event('input'));nameIn.dispatchEvent(new Event('input'));refresh();}});
goBtn.addEventListener('click',()=>finish(true));
function open(){if(dlg.open)return;mode=profile?'edit':'first';before=profile?{...profile}:null;const base=profile?{...profile,paint:friendsPaint()||profile.paint}:defaults();sel={design:base.design,paint:base.paint};
 capIn.value=base.captain;nameIn.value=base.shipName;capIn.dispatchEvent(new Event('input'));nameIn.dispatchEvent(new Event('input'));
 const veteran=typeof state==='object'&&state&&(state.current||state.history?.length);
 title.textContent=mode==='edit'?'🚀 격납고':veteran?'새 격납고가 열렸어요!':'우주선을 꾸며 볼까요?';
 lead.textContent=mode==='edit'?'모양·색·이름을 마음대로 바꿔 보세요. 바꾼 모습은 바로 뒤의 우주선에도 보여요.':'처음 떠나는 여행이에요. 마음에 드는 우주선과 색, 이름을 골라 주세요. 나중에 친구들 창의 🚀 격납고에서 언제든 바꿀 수 있어요.';
 skipBtn.textContent=mode==='edit'?'처음 모습으로':'기본값으로';goBtn.textContent=mode==='edit'?'이대로 저장':'출발 준비 완료';xBtn.setAttribute('aria-label',mode==='edit'?'바꾸지 않고 닫기':'기본값으로 시작하기');
 apply(sel.design);S.paintMat.color.set(paintHex(sel.paint));refresh();
 const p=makePreview();if(p){stage.prepend(p.r.domElement);dlg.classList.add('has-preview');}else dlg.classList.remove('has-preview');
 try{dlg.showModal();}catch(e){dlg.setAttribute('open','');}
 thumbs();if(p)p.raf=requestAnimationFrame(loop);
 dlg.querySelector('input[name="shipDesign"]:checked')?.focus();}
function finish(ok){if(!dlg.open)return;
 if(ok||mode==='first'){const d=defaults(),p=ok?{version:1,design:sel.design,paint:sel.paint,captain:cleanName(capIn.value),shipName:cleanName(nameIn.value)||DEFAULT_SHIP,createdAt:before?.createdAt||Date.now()}:{...d,paint:mode==='first'?d.paint:sel.paint};
  apply(p.design);if(ok)commitPaint(p.paint);else restorePaint();const stored=saveProfile(p);updateLabels();
  if(typeof toast==='function')toast(!stored?'이 브라우저에 저장하지 못했어요. 이번 여행에서만 적용돼요.':ok?(mode==='first'?`${p.shipName}, 출발 준비 완료! 좋은 여행 되세요 ✦`:`${p.shipName}의 새 모습을 저장했어요 ✦`):'콩알호와 함께 출발해요 ✦');}
 else{apply(before?.design||'bean');restorePaint();}
 stopPreview();try{dlg.close();}catch(e){dlg.removeAttribute('open');}
 const fp=document.getElementById('friends');if(fp&&!fp.hidden)window.Friends?.render?.();}

/* ---------- 시작 ---------- */
apply(profile?.design||'bean');if(profile){if(!window.Friends)S.paintMat.color.set(paintHex(profile.paint));}
updateLabels();
if(firstLaunch)setTimeout(()=>{if(!profile)open();},450);
window.Ships={cleanProfile:v=>cleanProfile(v),designs:DESIGNS.map(({id,name,desc})=>({id,name,desc})),apply:id=>apply(id),profile:()=>({...(profile||defaults())}),open,get current(){return current;}};
})();

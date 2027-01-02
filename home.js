/* 우리 집 (v5) — a tiny planetoid island with your own house, in its own overlay scene.
   CONTRACT: window.Home = { open(), close(), isOpen(), get state() } ; state is a read-only copy.
   Save key: star-diary-home-v1 (QA: star-diary-home-v1-qa). Every field is validated on load (whitelists, grid bounds, caps).
   Dust: Friends.dust / Friends.spendDust(n) / Friends.addDust(n,x,y). Codex: discover({cat:'event',id:'home-<body>'}) the first time you live somewhere.
   All designs here are original (simple toon primitives + ink outlines). Text goes to the DOM only through textContent. */
(function(){
'use strict';
const T=window.THREE;
const HKEY=(typeof KEY==='string'&&KEY.includes('qa'))?'star-diary-home-v1-qa':'star-diary-home-v1';
const DESTS=(typeof destinations!=='undefined'&&Array.isArray(destinations))?destinations:[{id:'earth',name:'지구',place:'집으로',color:'#8fc6e8'}];
const destOf=id=>DESTS.find(d=>d.id===id);
const nameOf=id=>destOf(id)?.name||'지구';
// while the modal dialog is open the global #toast sits under the top layer, so messages go to a small in-dialog toast instead
const say=(s,o)=>{if(dlg?.open&&homeToast){sayIn(s);return;}try{toast(s,o);}catch(e){}};
let homeToast=null,homeToastT=0;
function sayIn(s){s=String(s??'');if(!s)return;homeToast.textContent=s;homeToast.hidden=false;homeToast.classList.remove('show');void homeToast.offsetWidth;homeToast.classList.add('show');
 clearTimeout(homeToastT);homeToastT=setTimeout(()=>{if(homeToast){homeToast.hidden=true;homeToast.textContent='';}},Math.min(7000,2600+s.length*45));}
const okT=t=>Number.isFinite(t)&&t>0&&t<8e15;
const SKEW=60000; // small allowance for clock drift; anything further in the future is treated as tampered / clock-was-ahead
const okPast=t=>okT(t)&&t<=Date.now()+SKEW;
// own keys only: plain objects inherit 'constructor', 'toString', '__proto__' … which must never pass as catalogue or friend ids
const ownKey=(o,k)=>typeof k==='string'&&o!=null&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k);
const friendOf=id=>{const c=window.Friends?.cast;if(!ownKey(c,id))return null;const f=c[id];return f&&typeof f==='object'&&typeof f.name==='string'?f:null;};
const RMQ=matchMedia('(prefers-reduced-motion: reduce)'),reduced=()=>RMQ.matches;
const N=7,HOUSE=[2,4]; // 7x7 yard; the house sits on the centre 3x3
const inHouse=(i,j)=>i>=HOUSE[0]&&i<=HOUSE[1]&&j>=HOUSE[0]&&j<=HOUSE[1];
const MAX_PLACED=N*N-9,MAX_INV=20,MAX_HOMES=100;

// ---------- catalogue (ids are the save whitelist) ----------
const visited=id=>{const C=window.Codex;try{if(C?.has&&['planet','smallbody','exoplanet','star'].some(c=>C.has(c,id)))return true;}catch(e){}return S.homes.some(h=>h.body===id);};
// only real observations count toward the 도감 goals (not the daily legends, friends, or the home's own 'event:home-*' records)
const OBS_CATS=['planet','moon','smallbody','exoplanet','deepsky','star','event'];
const codexCount=()=>{try{const l=window.Codex?.list?.();return Array.isArray(l)?l.filter(e=>e&&OBS_CATS.includes(e.cat)&&!(e.cat==='event'&&String(e.id).startsWith('home-'))).length:0;}catch(e){return 0;}};
const ITEMS=[
 {id:'flowerbed',name:'꽃밭',emoji:'🌷',cost:15},
 {id:'tree',name:'작은 나무',emoji:'🌳',cost:15},
 {id:'fence',name:'울타리',emoji:'🪵',cost:8},
 {id:'mushroom',name:'별버섯',emoji:'🍄',cost:15},
 {id:'lamp',name:'가로등',emoji:'🏮',cost:20},
 {id:'mailbox',name:'우체통',emoji:'📮',cost:20},
 {id:'rockgarden',name:'돌 정원',emoji:'🪨',cost:20},
 {id:'bench',name:'벤치',emoji:'🪑',cost:25},
 {id:'campfire',name:'모닥불',emoji:'🔥',cost:25},
 {id:'pond',name:'작은 연못',emoji:'💧',cost:35},
 {id:'swing',name:'그네',emoji:'🎠',cost:45},
 {id:'tent',name:'텐트',emoji:'⛺',cost:50},
 {id:'telescope',name:'망원경',emoji:'🔭',cost:60},
 {id:'starlantern',name:'별 등불',emoji:'🌟',cost:30,lock:()=>codexCount()>=5,why:'관측 도감에 5칸을 채우면 살 수 있어요'},
 {id:'dish',name:'위성 안테나',emoji:'📡',cost:70,lock:()=>codexCount()>=15,why:'관측 도감에 15칸을 채우면 살 수 있어요'},
 {id:'signpost',name:'이정표',emoji:'🪧',cost:20,lock:()=>new Set(S.homes.map(h=>h.body)).size>=2,why:'두 번째 별로 이사하면 생겨요'},
 {id:'moonrock',name:'달 돌멩이',emoji:'🌑',cost:10,lock:()=>visited('moon'),why:'달에 다녀오면 주울 수 있어요'},
 {id:'sandtower',name:'화성 모래성',emoji:'🏰',cost:30,lock:()=>visited('mars'),why:'화성에 다녀오면 만들 수 있어요'},
 {id:'ringarch',name:'고리 아치',emoji:'🪐',cost:40,lock:()=>visited('saturn'),why:'토성에 다녀오면 생겨요'},
 {id:'cometstatue',name:'혜성 얼음 조각상',emoji:'☄️',cost:40,lock:()=>visited('chury')||visited('halley'),why:'혜성(67P·핼리)에 다녀오면 생겨요'},
 {id:'crystal',name:'얼음 수정',emoji:'💎',cost:35,lock:()=>['uranus','neptune','pluto','haumea','makemake','eris'].some(visited),why:'얼음 별(천왕성·해왕성·명왕성…)에 다녀오면 생겨요'},
 {id:'snowman',name:'눈사람 돌',emoji:'⛄',cost:30,lock:()=>visited('arrokoth'),why:'아로코스에 다녀오면 생겨요'},
 {id:'twinlamp',name:'쌍둥이 해 등불',emoji:'🌅',cost:45,lock:()=>visited('kepler16'),why:'해가 둘인 케플러-16에 다녀오면 생겨요'}
];
const ITEM=Object.fromEntries(ITEMS.map(x=>[x.id,x]));
const unlocked=it=>{try{return !it.lock||!!it.lock();}catch(e){return false;}};
const ROOFS=[['gable','세모 지붕'],['dome','동글 지붕'],['pyramid','뾰족 지붕']];
const DOORS=[['square','네모 문'],['arch','아치 문'],['round','동그란 문']];
const WINDOWS=[['round','동그란 창'],['square','네모 창'],['star','별 창']];
const WALLS=[['#fff3df','크림'],['#ffd6e0','벚꽃'],['#d4f1e4','민트'],['#dfe3ff','라벤더'],['#ffe8a8','레몬'],['#cfe8ff','하늘']];
const ROOFC=[['#ff8f8f','딸기'],['#8fc9a8','숲'],['#7f9fe0','바다'],['#b48fd9','포도'],['#f0a860','귤'],['#a07c66','코코아']];
const has=(list,v)=>list.some(x=>x[0]===v);

// ---------- save ----------
function fresh(body){const now=Date.now();return{version:1,body,house:{roof:'gable',door:'arch',window:'round',wall:'#fff3df',roofColor:'#ff8f8f'},
 grid:[{x:2,z:5,id:'mailbox',r:0},{x:4,z:5,id:'flowerbed',r:0},{x:1,z:2,id:'tree',r:0},{x:5,z:1,id:'tree',r:0}],inv:{flowerbed:1,lamp:1},homes:[{body,from:now}],visit:null,lastVisit:0};}
function clean(o){if(!o||typeof o!=='object'||o.version!==1||!destOf(o.body))return null;const h=o.house&&typeof o.house==='object'?o.house:{};
 const out={version:1,body:o.body,house:{roof:has(ROOFS,h.roof)?h.roof:'gable',door:has(DOORS,h.door)?h.door:'arch',window:has(WINDOWS,h.window)?h.window:'round',wall:has(WALLS,h.wall)?h.wall:'#fff3df',roofColor:has(ROOFC,h.roofColor)?h.roofColor:'#ff8f8f'},grid:[],inv:{},homes:[],visit:null,lastVisit:okPast(o.lastVisit)?o.lastVisit:0};
 const used=new Set(),per={};for(const g of (Array.isArray(o.grid)?o.grid:[]).slice(0,200)){if(out.grid.length>=MAX_PLACED)break;if(!g||typeof g!=='object'||!ownKey(ITEM,g.id)||typeof BUILD[g.id]!=='function')continue;const x=g.x,z=g.z,r=g.r;
  if((per[g.id]||0)>=MAX_INV)continue;
  if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=N||z>=N||inHouse(x,z)||used.has(x*N+z))continue;used.add(x*N+z);per[g.id]=(per[g.id]||0)+1;out.grid.push({x,z,id:g.id,r:Number.isInteger(r)&&r>=0&&r<4?r:0});}
 // one item kind never goes past MAX_INV in yard + bag together (the shop enforces the same cap)
 if(o.inv&&typeof o.inv==='object'&&!Array.isArray(o.inv))for(const it of ITEMS){if(!ownKey(o.inv,it.id))continue;const c=o.inv[it.id],room=MAX_INV-(per[it.id]||0);if(Number.isInteger(c)&&c>0&&room>0)out.inv[it.id]=Math.min(room,c);}
 for(const m of (Array.isArray(o.homes)?o.homes:[]).slice(-MAX_HOMES)){if(!m||typeof m!=='object'||!destOf(m.body)||!okPast(m.from))continue;const e={body:m.body,from:m.from};if(okPast(m.to)&&m.to>=m.from)e.to=m.to;out.homes.push(e);}
 if(!out.homes.length||out.homes.at(-1).body!==out.body||out.homes.at(-1).to)out.homes.push({body:out.body,from:Date.now()});
 const v=o.visit;if(v&&typeof v==='object'&&friendOf(v.id)&&okPast(v.at)&&Number.isInteger(v.x)&&Number.isInteger(v.z)&&v.x>=0&&v.z>=0&&v.x<N&&v.z<N&&!inHouse(v.x,v.z))out.visit={id:v.id,at:v.at,x:v.x,z:v.z,greeted:v.greeted===true};
 return out;}
let S=null,storageOk=true;
function load(){let raw=null;try{raw=localStorage.getItem(HKEY);}catch(e){storageOk=false;}let s=null;if(raw){try{s=clean(JSON.parse(raw));}catch(e){s=null;}}
 if(!s&&raw){try{if(localStorage.getItem(HKEY+'-corrupt')===null)localStorage.setItem(HKEY+'-corrupt',raw.slice(0,200000));}catch(e){}}
 S=s||fresh(whereShip()||'earth');S.isNew=!s;}
function persist(){if(!storageOk)return;const{isNew,...o}=S;try{localStorage.setItem(HKEY,JSON.stringify(o));}catch(e){storageOk=false;say('집 저장 공간이 부족해요. 기록을 내보내 주세요.');}}

// where the ship is resting right now (null while sailing)
function whereShip(){try{const s=window.Game?.snapshot?.();if(!s)return 'earth';if(s.phase==='arrived'||s.phase==='finished')return s.destination?.id||null;if(s.phase==='ready'){return s.current?null:'earth';}return null;}catch(e){return null;}}

// ---------- per-body look (artistic) ----------
const TEX=id=>(window.PLANET_TEXTURES2&&window.PLANET_TEXTURES2[id])||(window.PLANET_TEXTURES&&id!=='earth'&&window.PLANET_TEXTURES[id])||null;
const SMALL=['moon','ceres','vesta','bennu','pluto','haumea','makemake','arrokoth','eris','chury','halley'];
const LOOK={
 earth:{sky:['#8fd3ff','#ffe6f0'],ground:'#a6dc8e',suns:[['#fff3c4',6]],extra:['clouds'],note:'파란 하늘과 풀 냄새'},
 moon:{sky:['#15143a','#3c3470'],ground:'#d9d4cc',suns:[['#fff6dc',5]],extra:['earth','stars'],note:'하늘에 지구가 떠 있어요'},
 mars:{sky:['#e5957a','#ffd9bd'],ground:'#d98a70',suns:[['#fff3e0',4]],extra:['dust'],note:'붉은 하늘, 모래 바람'},
 venus:{sky:['#e8b86a','#fff0c8'],ground:'#e8c48a',suns:[['#fff6d8',7]],extra:['clouds'],note:'노란 구름 위 정거장'},
 mercury:{sky:['#15143a','#4a3b6a'],ground:'#c2b8ae',suns:[['#fff4c0',13]],extra:['stars'],note:'아주 커다란 해'},
 jupiter:{sky:['#d2a982','#fbe7cc'],ground:'#e2c49c',suns:[['#fff3d8',3]],extra:['clouds'],note:'줄무늬 구름 바다 위'},
 saturn:{sky:['#1f1a4a','#8f76b0'],ground:'#ead39f',suns:[['#fff3d8',2.6]],extra:['ring','stars'],note:'하늘을 가로지르는 고리'},
 uranus:{sky:['#3f93a3','#c9f0f0'],ground:'#a9e0e2',suns:[['#ffffff',2]],extra:['ringFaint','stars'],note:'옆으로 누운 하늘색 세상'},
 neptune:{sky:['#1f2f72','#8fb0f0'],ground:'#8aa8e8',suns:[['#ffffff',1.8]],extra:['stars','clouds'],note:'푸른 바람이 부는 곳'},
 ceres:{sky:['#14122e','#3b3560'],ground:'#b5afa6',suns:[['#fff4d8',3]],extra:['stars'],note:'하얀 점 분지 옆'},
 vesta:{sky:['#14122e','#3e3660'],ground:'#c2b4a0',suns:[['#fff4d8',3]],extra:['stars'],note:'커다란 충돌구 전망대'},
 bennu:{sky:['#100e26','#34305a'],ground:'#8f847c',suns:[['#fff6dc',5]],extra:['stars'],note:'돌무더기 팽이 별'},
 pluto:{sky:['#1b1a3a','#cdb3a0'],ground:'#ecd6c0',suns:[['#ffffff',1.2]],extra:['stars','heart'],note:'하트 평원 옆 작은 집'},
 haumea:{sky:['#111030','#3a3a66'],ground:'#eef2f8',suns:[['#ffffff',1]],extra:['stars'],note:'빙글빙글 도는 얼음 별'},
 makemake:{sky:['#140f2c','#4a3550'],ground:'#e0b08a',suns:[['#ffffff',1]],extra:['stars'],note:'붉은빛 얼음 벌판'},
 arrokoth:{sky:['#0f0d26','#3a2f4e'],ground:'#c98068',suns:[['#ffffff',.9]],extra:['stars'],note:'눈사람 모양 별 위'},
 eris:{sky:['#0d0c22','#34345a'],ground:'#f4f4ee',suns:[['#ffffff',.8]],extra:['stars'],note:'태양계 먼 바깥 하얀 땅'},
 chury:{sky:['#121030','#3a3e66'],ground:'#a89f95',suns:[['#fff4d8',3]],extra:['stars','tail'],note:'혜성 꼬리가 반짝여요'},
 halley:{sky:['#121030','#38466e'],ground:'#b4c4d2',suns:[['#fff4d8',3]],extra:['stars','tail'],note:'75년마다 돌아오는 손님'},
 alpha:{sky:['#241c4e','#f4d7b8'],ground:'#d7c6e6',suns:[['#fff0c0',5,-.5],['#ffc58a',3.5,.45]],extra:['stars'],note:'해가 둘, 노랑과 주황'},
 sirius:{sky:['#1a2656','#cfe4ff'],ground:'#bcd8ec',suns:[['#e4f0ff',8],['#ffffff',1.2,.6]],extra:['stars'],note:'푸른빛 큰 별과 작은 흰 별'},
 vega:{sky:['#1c2a58','#d6eeff'],ground:'#b5d8cc',suns:[['#e8f4ff',7]],extra:['stars'],note:'직녀별의 하얀 빛'},
 proxima:{sky:['#3a1838','#ffb690'],ground:'#d99a80',suns:[['#ff8a5c',7]],extra:['stars'],note:'붉고 작은 해 아래'},
 trappist1:{sky:['#341638','#ffb07a'],ground:'#c9907c',suns:[['#ff7a4c',6]],extra:['stars','planets'],note:'하늘에 이웃 행성들이 보여요'},
 peg51:{sky:['#503070','#fff0d8'],ground:'#e8c8a0',suns:[['#fff2cc',12]],extra:['stars'],note:'태양 닮은 별이 아주 가까이'},
 kepler16:{sky:['#4a2a5a','#ffd8b9'],ground:'#e6b898',suns:[['#ffc070',6,-.45],['#ff7a5c',4,.4]],extra:['stars'],note:'해가 둘 지는 저녁'},
 kepler186:{sky:['#3e2450','#ffc89c'],ground:'#a6c48e',suns:[['#ffab6b',6]],extra:['stars'],note:'주황빛 해와 푸른 풀'}
};
function lookOf(id){return LOOK[id]||{sky:['#2a2456','#ffe6f0'],ground:destOf(id)?.color||'#c8d8b0',suns:[['#fff3c4',4]],extra:['stars'],note:''};}

// ---------- DOM ----------
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
let dlg,stage,hint,actBar,paneBox,tabBox,whereEl,dustEl,curTab='yard';
function buildDom(){if(dlg)return;
 dlg=el('dialog','home-dialog');dlg.id='homeDialog';dlg.setAttribute('aria-labelledby','homeTitle');
 const head=el('div','dialog-head home-head');const title=el('span','','🏡 우리 집');title.id='homeTitle';whereEl=el('b','home-where');dustEl=el('b','home-dust');
 const x=el('button','home-close','×');x.type='button';x.setAttribute('aria-label','우리 집 닫기');x.onclick=()=>close();head.append(title,whereEl,dustEl,x);
 const body=el('div','home-body');stage=el('div','home-stage');hint=el('p','home-hint');hint.setAttribute('role','status');
 actBar=el('div','home-actions');actBar.hidden=true;
 const mk=(t,fn,l)=>{const b=el('button','',t);b.type='button';if(l)b.setAttribute('aria-label',l);b.onclick=fn;return b;};
 actBar.append(mk('↻ 돌리기',()=>rotateSel(),'고른 물건 돌리기'),mk('🧺 넣기',()=>pickUpSel(),'고른 물건을 가방에 넣기'),mk('✕',()=>selectCell(null),'선택 취소'));
 homeToast=el('p','home-toast');homeToast.setAttribute('role','status');homeToast.setAttribute('aria-live','polite');homeToast.hidden=true;
 stage.append(hint,actBar,homeToast);
 const panel=el('div','home-panel');tabBox=el('div','home-tabs');tabBox.setAttribute('role','tablist');
 for(const [k,label] of [['yard','🌼 꾸미기'],['house','🏠 집 모양'],['move','🧳 이사'],['memo','📜 살아온 곳']]){const b=el('button','home-tab',label);b.type='button';b.dataset.k=k;b.setAttribute('role','tab');b.onclick=()=>{curTab=k;renderPane();};tabBox.append(b);}
 paneBox=el('div','home-pane');paneBox.setAttribute('role','tabpanel');panel.append(tabBox,paneBox);body.append(stage,panel);dlg.append(head,body);document.body.append(dlg);
 dlg.addEventListener('close',()=>{if(!dlg.open)teardown();});
 dlg.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation();});
 dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});}
function renderHead(){whereEl.textContent=`${nameOf(S.body)}`;const d=window.Friends?.dust;dustEl.textContent=Number.isFinite(d)?`✦ ${d}`:'';dustEl.hidden=!Number.isFinite(d);}
function setHint(s){hint.textContent=s||'';hint.hidden=!s;}
const fmt=ms=>new Date(ms).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'});
function renderPane(){if(!dlg)return;renderHead();for(const b of tabBox.children){const on=b.dataset.k===curTab;b.setAttribute('aria-selected',on);b.classList.toggle('on',on);}
 const box=paneBox;box.replaceChildren();
 if(curTab==='yard'){
  box.append(el('p','home-lead','물건을 고르고 마당의 빈 칸을 눌러 놓아요. 놓인 물건을 누르면 돌리거나 가방에 넣을 수 있어요.'));
  const grid=el('div','home-items');const dust=window.Friends?.dust,shop=!!window.Friends?.spendDust;
  for(const it of ITEMS){const open=unlocked(it),own=S.inv[it.id]||0,placed=S.grid.filter(g=>g.id===it.id).length;
   const tile=el('div','home-item'+(open?'':' locked')+(placing===it.id?' sel':''));
   const pick=el('button','home-pick');pick.type='button';pick.append(el('b','',open?it.emoji:'🔒'),el('span','',it.name),el('small','',open?(own?`가방 ${own}개`:placed?`마당 ${placed}개`:'아직 없어요'):'잠김'));
   pick.setAttribute('aria-label',open?`${it.name}, 가방에 ${own}개${own?' · 눌러서 놓기':''}`:`${it.name}, 잠김: ${it.why}`);
   pick.onclick=()=>{if(!open)return say(`🔒 ${it.name} · ${it.why}`);if(!own)return say(`${it.name}은(는) 가방에 없어요. ✦로 사 볼까요?`);placing=placing===it.id?null:it.id;selectCell(null);renderPane();
    setHint(placing?`${it.emoji} ${it.name} · 빈 칸을 눌러 놓아요`:'');dirty=true;};
   const buy=el('button','home-buy',open?`✦${it.cost}`:'?');buy.type='button';buy.disabled=!open||!shop||(own+placed)>=MAX_INV;buy.setAttribute('aria-label',`${it.name} 사기, 별가루 ${it.cost}`);
   buy.onclick=()=>{if(!shop)return say('별가루 가게가 아직 열리지 않았어요.');if((own+placed)>=MAX_INV)return say('그 물건은 이미 충분히 있어요.');
    if(!window.Friends.spendDust(it.cost))return say(`별가루가 모자라요 (✦${it.cost} 필요 · 지금 ✦${window.Friends.dust}). 별사탕을 모아 봐요.`);
    S.inv[it.id]=own+1;persist();placing=it.id;selectCell(null);setHint(`${it.emoji} ${it.name} · 빈 칸을 눌러 놓아요`);say(`${it.emoji} ${it.name}을(를) 샀어요! 마당에 놓아 봐요.`);renderPane();dirty=true;};
   if(Number.isFinite(dust)&&open&&dust<it.cost){buy.classList.add('poor');buy.title=`별가루가 모자라요 (지금 ✦${dust})`;buy.setAttribute('aria-label',`${it.name} 사기, 별가루 ${it.cost} · 지금 ${dust}라 모자라요`);}
   tile.append(pick,buy);grid.append(tile);}
  box.append(grid);
 }else if(curTab==='house'){
  const row=(label,list,key,swatch)=>{const r=el('div','home-row');r.append(el('h4','',label));const w=el('div','home-opts');
   for(const [v,t] of list){const b=el('button','home-opt'+(swatch?' sw':''),swatch?'':t);b.type='button';b.setAttribute('aria-pressed',S.house[key]===v);b.setAttribute('aria-label',`${label}: ${t}`);if(swatch){b.style.background=v;b.title=t;}
    b.onclick=()=>{S.house[key]=v;persist();buildHouse();renderPane();dirty=true;};w.append(b);}r.append(w);return r;};
  box.append(el('p','home-lead','집 모양은 언제든 마음대로 바꿀 수 있어요 (무료).'),row('지붕 모양',ROOFS,'roof'),row('지붕 색',ROOFC,'roofColor',true),row('벽 색',WALLS,'wall',true),row('문',DOORS,'door'),row('창문',WINDOWS,'window'));
 }else if(curTab==='move'){
  const here=whereShip(),cur=S.homes.at(-1);const card=el('div','home-card');
  card.append(el('h4','',`지금 사는 곳 · ${nameOf(S.body)}`),el('p','',`${destOf(S.body)?.place||''}`),el('p','home-note',`${lookOf(S.body).note}${SMALL.includes(S.body)?' · 중력이 약해 통통 튀어요':''}`),el('small','',cur?`${fmt(cur.from)}부터 살고 있어요`:''));box.append(card);
  const mv=el('button','primary home-move');mv.type='button';
  if(!here){mv.textContent='항해 중에는 이사할 수 없어요';mv.disabled=true;}
  else if(here===S.body){mv.textContent=`콩알호도 지금 ${nameOf(here)}에 있어요`;mv.disabled=true;}
  else{mv.textContent=`🏡 ${nameOf(here)}(으)로 이사하기`;mv.onclick=()=>moveTo(here);}
  box.append(mv,el('p','home-lead','목적지에 도착하면 그 별로 집과 마당을 통째로 옮길 수 있어요. 별마다 하늘과 땅이 달라지고, 다녀온 곳에 따라 새 물건이 생겨요.'));
 }else{
  const list=el('ol','home-memo');for(const h of S.homes.slice().reverse()){const li=el('li');li.append(el('b','',`${h.to?'✦':'🏡'} ${nameOf(h.body)}`),el('span','',h.to?`${fmt(h.from)} → ${fmt(h.to)}`:`${fmt(h.from)}부터 · 지금 사는 곳`));list.append(li);}
  box.append(el('p','home-lead',`지금까지 ${new Set(S.homes.map(h=>h.body)).size}곳의 별에서 살았어요.`),list);}
}
function moveTo(id){if(!destOf(id)||id===S.body)return;const now=Date.now(),cur=S.homes.at(-1);if(cur&&!cur.to)cur.to=now;const first=!S.homes.some(h=>h.body===id);
 S.homes.push({body:id,from:now});if(S.homes.length>MAX_HOMES)S.homes.splice(0,S.homes.length-MAX_HOMES);S.body=id;S.visit=null;persist();
 const rec=first&&discoverHome(id);say(`🏡 ${nameOf(id)}(으)로 이사했어요! 집과 마당도 그대로 가져왔어요.${rec?' · 📖 도감에 기록':''}`);
 rebuildWorld();curTab='yard';renderPane();}
function discoverHome(id){try{return !!window.Codex?.discover?.({cat:'event',id:`home-${id}`,name:`${nameOf(id)}의 우리 집`,emoji:'🏡',fact:`${nameOf(id)}에 처음 집을 지었어요. ${lookOf(id).note}`.slice(0,300),source:'우리 집'},{quiet:true});}catch(e){return false;}}

// ---------- 3D ----------
let R3=null,scene,camera,canvas,raf=0,dirty=true,lastT=0,ro=null;
let G={},M=new Map(),texs=[],inkMat,ramp,glowTex,planet,yard,houseG,skyG,backG,cursor,dots,visitorG=null;
const anim=[];let placing=null,sel=null,kc=[3,5],kcur=null; // kc: keyboard cursor cell
const PR=8.5,CELL=.95,A=CELL/PR,CENTER=new (T?T.Vector3:Object)(0,-PR,0);
const cam={yaw:0,pitch:.62,dist:12,target:T?new T.Vector3(0,.55,0):null};
function geos(){const g={};g.box=new T.BoxGeometry(1,1,1);g.cyl=new T.CylinderGeometry(.5,.5,1,14);g.cone=new T.ConeGeometry(.5,1,14);g.pyr=new T.ConeGeometry(.5,1,4);g.pyr.rotateY(Math.PI/4);
 g.sph=new T.SphereGeometry(.5,16,12);g.hemi=new T.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI/2);g.ico=new T.IcosahedronGeometry(.5,0);g.oct=new T.OctahedronGeometry(.5,0);
 g.torus=new T.TorusGeometry(.5,.12,8,20);g.arch=new T.TorusGeometry(.5,.1,8,16,Math.PI);g.cap=new T.CapsuleGeometry(.5,.6,4,10);
 const tri=new T.Shape();tri.moveTo(-.5,0);tri.lineTo(.5,0);tri.lineTo(0,.5);tri.closePath();g.prism=new T.ExtrudeGeometry(tri,{depth:1,bevelEnabled:false});g.prism.translate(0,0,-.5);
 const st=new T.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.22:.5;i?st.lineTo(Math.cos(a)*r,Math.sin(a)*r):st.moveTo(Math.cos(a)*r,Math.sin(a)*r);}st.closePath();g.star=new T.ExtrudeGeometry(st,{depth:.2,bevelEnabled:false});g.star.translate(0,0,-.1);
 g.dish=new T.SphereGeometry(.5,14,6,0,Math.PI*2,0,1.05);g.dish.rotateX(Math.PI);g.dish.translate(0,.5,0);
 g.planet=new T.SphereGeometry(PR,56,36);g.ring=new T.RingGeometry(.34,.46,28);g.ring.rotateX(-Math.PI/2);return g;}
function toonM(c,extra){const k='t'+c+(extra?JSON.stringify(extra):'');let m=M.get(k);if(!m){m=new T.MeshToonMaterial({color:c,gradientMap:ramp,...(extra||{})});M.set(k,m);}return m;}
function glowM(c){const k='g'+c;let m=M.get(k);if(!m){m=new T.MeshBasicMaterial({color:c});M.set(k,m);}return m;}
function iceM(c){return toonM(c,{transparent:true,opacity:.82});}
function ink(m,k){const o=new T.Mesh(m.geometry,inkMat);o.scale.setScalar(k);m.add(o);return m;}
function P(parent,geo,mat,x,y,z,sx,sy,sz,k){const m=new T.Mesh(G[geo],typeof mat==='string'?toonM(mat):mat);m.position.set(x,y,z);m.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);if(k!==0)ink(m,k||1.08);parent.add(m);return m;}
const WOOD='#c9926b',DARK='#6b5b7a',BARK='#8a6d55';
const BUILD={
 lamp(g){P(g,'cyl',DARK,0,.45,0,.07,.9,.07);P(g,'cyl',DARK,0,.03,0,.24,.06,.24);P(g,'sph',glowM('#ffe9a8'),0,.98,0,.26,.26,.26,1.12);P(g,'cone',DARK,0,1.17,0,.2,.1,.2);},
 bench(g){P(g,'box',WOOD,0,.28,0,.78,.08,.3);P(g,'box',WOOD,0,.5,-.13,.78,.22,.06);for(const x of [-.3,.3])P(g,'box',BARK,x,.12,0,.06,.24,.26);},
 flowerbed(g){P(g,'box','#9a7559',0,.07,0,.74,.14,.52);P(g,'box','#6e5443',0,.145,0,.66,.02,.44,0);const c=['#ff9fc4','#ffe08a','#c8b6ff','#ff8f8f','#ffffff','#ffb3a1'];for(let i=0;i<6;i++){const x=-.22+(i%3)*.22,z=i<3?-.1:.1;P(g,'sph','#7fc48f',x,.19,z,.1,.12,.1,0);P(g,'sph',c[i],x,.27,z,.14,.1,.14,1.15);}},
 tree(g){P(g,'cyl','#a47a5a',0,.25,0,.14,.5,.14);P(g,'sph','#8fd19e',0,.72,0,.62,.56,.62,1.06);P(g,'sph','#a6e0b0',.12,.94,.05,.38,.34,.38,1.08);P(g,'sph','#ff8f8f',.2,.66,.26,.08,.08,.08,0);P(g,'sph','#ff8f8f',-.24,.78,.14,.08,.08,.08,0);},
 fence(g){for(const x of [-.36,0,.36])P(g,'box','#fff3df',x,.22,0,.08,.44,.08);P(g,'box','#fff3df',0,.32,0,.82,.06,.04);P(g,'box','#fff3df',0,.15,0,.82,.06,.04);},
 mushroom(g){P(g,'cyl','#fff6ea',0,.15,0,.16,.3,.16);P(g,'hemi','#ff8fb1',0,.27,0,.52,.4,.52);for(const [x,z] of [[.1,.12],[-.12,.05],[.02,-.14]])P(g,'sph','#ffffff',x,.38,z,.07,.05,.07,0);},
 mailbox(g){P(g,'box',BARK,0,.25,0,.08,.5,.08);P(g,'box','#ff9fc4',0,.58,0,.26,.2,.38);const t=P(g,'cyl','#ff9fc4',0,.68,0,.26,.38,.26);t.rotation.x=Math.PI/2;P(g,'box','#ff6b6b',.16,.72,.05,.03,.16,.03,0);P(g,'box','#ff6b6b',.16,.78,.1,.03,.07,.1,0);},
 rockgarden(g){P(g,'cyl','#f1e4c6',0,.02,0,.82,.04,.82,1.03);P(g,'ico','#b8b0a8',-.18,.1,-.1,.3,.22,.28);P(g,'ico','#a39b94',.2,.08,.12,.22,.15,.22);P(g,'ico','#c9c1b8',.05,.06,-.26,.15,.1,.15);P(g,'sph','#9fd19e',-.2,.2,-.1,.12,.06,.12,0);},
 campfire(g){const s=P(g,'torus','#a39b94',0,.05,0,.6,.6,.6);s.rotation.x=Math.PI/2;for(const a of [.6,-.6]){const l=P(g,'box','#9a6a4a',0,.06,0,.5,.07,.07);l.rotation.y=a;}
  const f=new T.Group();f.position.set(0,.08,0);g.add(f);P(f,'cone',glowM('#ffb347'),0,.17,0,.28,.36,.28,0);P(f,'cone',glowM('#ffe08a'),0,.12,0,.15,.24,.15,0);anim.push({o:f,k:'flicker',p:Math.random()*6});},
 pond(g){P(g,'cyl','#8fd3ff',0,.03,0,.8,.06,.64,1.05);P(g,'cyl','#8fd19e',.12,.065,.06,.2,.02,.2,0);P(g,'sph','#ffd6e6',.12,.09,.06,.08,.05,.08,0);P(g,'ico','#b8b0a8',-.34,.05,.18,.14,.1,.14);P(g,'ico','#c9c1b8',.3,.05,-.2,.12,.08,.12);},
 swing(g){for(const x of [-.34,.34])P(g,'box',WOOD,x,.46,0,.07,.92,.07);const b=P(g,'cyl',WOOD,0,.92,0,.08,.8,.08);b.rotation.z=Math.PI/2;
  const s=new T.Group();s.position.set(0,.9,0);g.add(s);for(const x of [-.14,.14])P(s,'box',DARK,x,-.27,0,.02,.54,.02,0);P(s,'box','#ff9fc4',0,-.56,0,.38,.05,.18);anim.push({o:s,k:'swing',p:Math.random()*6});},
 tent(g){P(g,'prism','#ffb3a1',0,0,0,.84,1.3,.86,1.05);P(g,'prism','#a35f6f',0,0,.43,.32,.8,.02,0);P(g,'cone','#ffe08a',0,.7,.36,.06,.12,.06,0);},
 telescope(g){for(let i=0;i<3;i++){const a=i/3*Math.PI*2,l=P(g,'cyl',BARK,Math.sin(a)*.13,.24,Math.cos(a)*.13,.05,.5,.05,0);l.rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3);}
  const t=new T.Group();t.position.set(0,.52,0);t.rotation.x=-.8;g.add(t);P(t,'cyl','#fff3df',0,.12,0,.17,.62,.17);P(t,'cyl','#7fc4ff',0,.2,0,.19,.08,.19,0);P(t,'cyl','#6b5b7a',0,.44,0,.2,.04,.2,0);},
 starlantern(g){P(g,'cyl',DARK,0,.35,0,.06,.7,.06);P(g,'cyl',DARK,0,.03,0,.2,.06,.2);const s=P(g,'star',glowM('#ffe08a'),0,.88,0,.44,.44,.44,1.1);anim.push({o:s,k:'spin',p:Math.random()*6});},
 dish(g){P(g,'box','#d9d2c6',0,.08,0,.34,.16,.34);P(g,'cyl','#b8b0a8',0,.3,0,.08,.3,.08);const d=new T.Group();d.position.set(0,.42,0);d.rotation.x=-.6;g.add(d);
  P(d,'dish',toonM('#ffffff',{side:T.DoubleSide}),0,0,0,.82,.82,.82,1.04);P(d,'cyl',DARK,0,.22,0,.03,.44,.03,0);P(d,'sph','#ff8fb1',0,.45,0,.07,.07,.07,0);anim.push({o:d,k:'scan',p:Math.random()*6});},
 signpost(g){P(g,'cyl',BARK,0,.4,0,.07,.8,.07);const a=P(g,'box','#fff3df',.12,.66,0,.42,.12,.04);a.rotation.y=.3;const b=P(g,'box','#ffd6e0',-.1,.47,0,.38,.12,.04);b.rotation.y=-.4;},
 moonrock(g){P(g,'ico','#c9c4bc',0,.2,0,.52,.4,.46,1.05);P(g,'sph','#a9a49c',.1,.37,.08,.1,.03,.1,0);P(g,'sph','#a9a49c',-.1,.33,-.1,.07,.03,.07,0);},
 sandtower(g){P(g,'cyl','#e0957a',0,.15,0,.62,.3,.62);P(g,'cyl','#e8a78c',0,.42,0,.4,.24,.4);P(g,'cone','#d9876b',0,.66,0,.34,.24,.34);for(const x of [-.3,.3]){P(g,'cyl','#e0957a',x,.38,0,.14,.2,.14);P(g,'cone','#d9876b',x,.53,0,.16,.12,.16,0);}P(g,'box','#b8f08a',.07,.86,0,.12,.08,.02,0);P(g,'cyl',DARK,0,.84,0,.02,.16,.02,0);},
 ringarch(g){P(g,'arch','#e6cf9d',0,0,0,.82,1.3,.82);P(g,'sph','#f3d9a6',0,.32,0,.24,.24,.24);const r=P(g,'torus','#fff3df',0,.32,0,.4,.4,.2,0);r.rotation.x=1.25;},
 cometstatue(g){P(g,'cyl','#e8e0d0',0,.1,0,.42,.2,.42);P(g,'ico',iceM('#cfeeff'),0,.44,0,.36,.36,.36);const t=P(g,'cone',iceM('#e6f6ff'),0,.5,-.34,.22,.56,.22,0);t.rotation.x=-1.75;},
 crystal(g){P(g,'ico','#a9b8c9',0,.04,0,.52,.12,.42);P(g,'oct',iceM('#cfe9ff'),0,.32,0,.3,.62,.3);const a=P(g,'oct',iceM('#e4d8ff'),.18,.2,.08,.18,.38,.18);a.rotation.z=-.4;const b=P(g,'oct',iceM('#d4f1ff'),-.16,.17,-.06,.16,.32,.16);b.rotation.z=.4;},
 snowman(g){P(g,'sph','#d9876b',0,.2,0,.42);P(g,'sph','#e0957a',0,.52,0,.3);for(const x of [-.06,.06])P(g,'sph','#4a3a5a',x,.56,.14,.04,.04,.04,0);},
 twinlamp(g){P(g,'cyl',DARK,0,.42,0,.06,.84,.06);P(g,'box',DARK,0,.82,0,.56,.04,.04,0);P(g,'sph',glowM('#ffc46b'),-.25,.92,0,.22,.22,.22,1.12);P(g,'sph',glowM('#ff8f6b'),.25,.9,0,.16,.16,.16,1.12);}
};
// cell -> direction on the planetoid (invertible with atan2)
function cellDir(i,j,out){return out.set(Math.tan((i-3)*A),1,Math.tan((j-3)*A)).normalize();}
const _v=T?new T.Vector3():null,_q=T?new T.Quaternion():null,_q2=T?new T.Quaternion():null,UP=T?new T.Vector3(0,1,0):null;
const _n=T?new T.Vector3():null;
// lean<1 keeps things a little more upright than the ground normal (reads better on the small, round island)
function putOnCell(o,i,j,rot,lean){cellDir(i,j,_v);o.position.copy(_v).multiplyScalar(PR-(lean?.05:0)).add(CENTER);_n.copy(_v);if(lean)_n.lerp(UP,1-lean).normalize();_q.setFromUnitVectors(UP,_n);_q2.setFromAxisAngle(UP,(rot||0)*Math.PI/2);o.quaternion.copy(_q).multiply(_q2);}
function clearGroup(g){for(let i=anim.length-1;i>=0;i--){let o=anim[i].o;while(o&&o!==g)o=o.parent;if(o===g)anim.splice(i,1);}disposeLoose(g);g.clear();}
function disposeLoose(g){const mv=new Set(M.values()),gv=new Set(Object.values(G));g.traverse(o=>{if(o===g)return;if(o.geometry&&!gv.has(o.geometry)&&!o.isSprite)o.geometry.dispose();const m=o.material;if(m&&m!==inkMat&&!mv.has(m))m.dispose();});}
function buildYard(){clearGroup(yard);for(const c of S.grid){if(typeof BUILD[c.id]!=='function')continue;const g=new T.Group();g.userData.cell=[c.x,c.z];BUILD[c.id](g);g.scale.setScalar(1.05);putOnCell(g,c.x,c.z,c.r,.5);yard.add(g);}dirty=true;}
function buildHouse(){clearGroup(houseG);const h=S.house,g=new T.Group();g.userData.house=true;const wall=h.wall,roof=h.roofColor;
 P(g,'cyl','#efe2c6',0,.02,0,2.9,.06,2.9,1.02); // little plot
 P(g,'box',wall,0,.62,0,1.8,1.24,1.5,1.04);P(g,'box','#e8dcc8',0,.05,0,1.9,.1,1.6,0);
 if(h.roof==='gable'){P(g,'prism',roof,0,1.22,0,2.2,1.9,1.8,1.04);P(g,'box','#fff3df',0,1.24,.92,2.2,.06,.04,0);P(g,'box',wall,.5,1.95,-.2,.24,.5,.24);}
 else if(h.roof==='dome'){P(g,'hemi',roof,0,1.22,0,2.1,1.6,1.8,1.04);P(g,'sph','#ffe08a',0,2.02,0,.18,.18,.18);}
 else{P(g,'pyr',roof,0,1.82,0,2.7,1.2,2.3,1.04);P(g,'box',wall,.5,1.98,-.25,.22,.5,.22);}
 const fz=.76,door=new T.Group();door.position.set(0,0,fz);g.add(door);const dc='#b07a5a';
 if(h.door==='square'){P(door,'box',dc,0,.38,0,.44,.72,.06);P(door,'sph','#ffe08a',.13,.38,.04,.06,.06,.06,0);}
 else if(h.door==='arch'){P(door,'box',dc,0,.3,0,.46,.58,.06);const t=P(door,'cyl',dc,0,.59,0,.46,.06,.46);t.rotation.x=Math.PI/2;P(door,'sph','#ffe08a',.14,.32,.04,.06,.06,.06,0);}
 else{const t=P(door,'cyl',dc,0,.42,0,.64,.06,.64);t.rotation.x=Math.PI/2;P(door,'sph','#ffe08a',0,.42,.05,.08,.08,.08,0);}
 P(g,'box','#d9cbb4',0,.05,fz+.2,.6,.1,.32);
 const win=(x,y,z,ry)=>{const w=new T.Group();w.position.set(x,y,z);w.rotation.y=ry;g.add(w);const glass=glowM('#ffeeb0');
  if(h.window==='round'){const a=P(w,'cyl',glass,0,0,0,.34,.05,.34,0);a.rotation.x=Math.PI/2;const f=P(w,'torus','#ffffff',0,0,.02,.36,.36,.5,0);f.rotation.z=0;}
  else if(h.window==='square'){P(w,'box',glass,0,0,0,.34,.34,.04,0);P(w,'box','#ffffff',0,0,.02,.36,.04,.03,0);P(w,'box','#ffffff',0,0,.02,.04,.36,.03,0);}
  else{P(w,'star',glass,0,0,0,.46,.46,.2,1.15);}};
 win(-.55,.78,fz+.01,0);win(.55,.78,fz+.01,0);win(.91,.7,0,Math.PI/2);win(-.91,.7,0,-Math.PI/2);
 putOnCell(g,3,3,0);houseG.add(g);dirty=true;}
// friend stand-in (a small original figure in the friend's colour; friends.js models stay untouched)
function buildVisitor(){if(visitorG){clearGroup(visitorG);visitorG.parent?.remove(visitorG);visitorG=null;}const v=S.visit;const f=v&&friendOf(v.id);if(!f)return;
 const c=/^#[0-9a-f]{6}$/i.test(f.color)?f.color:'#ffd6e6';const root=new T.Group();root.userData.visitor=true;const b=new T.Group();root.add(b);const id=v.id;
 const body=id==='mallang'?iceM(c):toonM(c);P(b,'cap',id==='momo'?'#fff6ea':body,0,.34,0,.36,.36,.36);P(b,'sph',id==='momo'?'#fff6ea':body,0,.78,0,.5,.46,.46);
 for(const x of [-.09,.09])P(b,'sph','#3e3150',x,.8,.22,.06,.08,.04,0);for(const x of [-.16,.16])P(b,'sph','#ff9fb8',x,.74,.2,.07,.04,.03,0);
 if(id==='momo'){const vz=P(b,'sph','#2e2a63',0,.8,.1,.42,.32,.3,0);vz.position.z=.08;}
 if(id==='tori')P(b,'cyl',DARK,0,1.08,0,.03,.2,.03,0),P(b,'sph',glowM('#8ff3ff'),0,1.2,0,.09,.09,.09,0);
 if(id==='pengpeng')P(b,'sph','#ffffff',0,.34,.1,.28,.36,.22,0),P(b,'cone','#ffc46b',0,.74,.26,.08,.1,.08,0);
 if(id==='kongi')for(const x of [-.1,.1]){const e=P(b,'cap',c,x,1.1,0,.09,.2,.09);e.rotation.z=x*-1.5;}
 if(id==='gureum')P(b,'cone',c,0,.5,-.3,.22,.3,.1).rotation.x=-1.3;
 if(id==='mallang')P(b,'sph',glowM('#ffffff'),0,1.05,0,.08,.08,.08,0);
 root.scale.setScalar(.9);putOnCell(root,v.x,v.z,0,.5);visitorG=root;yard.parent.add(root);anim.push({o:b,k:'hop',p:0,low:SMALL.includes(S.body),float:id==='gureum'});dirty=true;}
function maybeVisit(){const cast=window.Friends?.cast;if(!cast||typeof cast!=='object')return;const now=Date.now(),v=S.visit;
 if(S.lastVisit>now)S.lastVisit=now;if(v&&v.at>now)v.at=now; // the clock went backwards: never let a future stamp freeze visits
 if(v&&(now-v.at>40*60000||S.grid.some(g=>g.x===v.x&&g.z===v.z))){S.visit=null;S.lastVisit=now;}
 if(!S.visit&&now-S.lastVisit>8*60000&&Math.random()<.55){const ids=Object.keys(cast).filter(friendOf);const free=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(!inHouse(i,j)&&!S.grid.some(g=>g.x===i&&g.z===j))free.push([i,j]);
  const front=free.filter(([i,j])=>j>=4);const pool=front.length?front:free;if(pool.length&&ids.length){const [x,z]=pool[Math.floor(Math.random()*pool.length)];S.visit={id:ids[Math.floor(Math.random()*ids.length)],at:now,x,z,greeted:false};S.lastVisit=now;}}
 persist();}
const gaJ=w=>{const c=String(w||'').charCodeAt(String(w||'').length-1);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?'이':'가';};
const LINES=['집이 참 아늑하다!','{place}의 하늘, 정말 예쁘다.','마당에 {item}{ga} 있네! 멋져.','놀러 와도 돼? 벌써 왔지만! 헤헤','여기 바람 냄새가 좋아.','창문 불빛이 따뜻해 보여.'];
function greet(x,y){const v=S.visit,f=v&&friendOf(v.id);if(!f)return;let line=SMALL.includes(S.body)&&Math.random()<.4?'여기선 몸이 둥실둥실 떠! 통통~':LINES[Math.floor(Math.random()*LINES.length)];
 const its=S.grid.map(g=>ITEM[g.id].name);line=line.replace('{place}',nameOf(S.body));{const it=its.length?its[Math.floor(Math.random()*its.length)]:'꽃';line=line.replace('{item}',it).replace('{ga}',gaJ(it));}
 if(line.includes('{item}'))line='집이 참 아늑하다!';let extra='';if(!v.greeted){v.greeted=true;persist();try{window.Friends.addDust?.(2,x,y);extra=' (✦2 선물)';}catch(e){}}
 say(`${f.name}: "${line}"${extra}`,{key:'home-friend'});renderHead();}
function buildSky(){clearGroup(skyG);clearGroup(backG);const L=lookOf(S.body);stage.style.background=`linear-gradient(180deg,${L.sky[0]} 0%,${L.sky[1]} 78%)`;
 // backdrop: children of the camera (screen-fixed, far behind the island, hidden wherever the planetoid covers them)
 const sunDir=new T.Vector3(-.55,.35,-.75).normalize();
 L.suns.forEach(([c,size,off],i)=>{const x=i===0?(off?-20:-15):(off?14:-2),y=i===0?21:15;
  const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,depthWrite:false,transparent:true}));s.scale.set(size*3.4,size*3.4,1);s.position.set(x,y,-95);backG.add(s);
  const core=new T.Mesh(G.sph,glowM(c));core.scale.setScalar(size*.8);core.position.set(x,y,-96);backG.add(core);});
 const ex=L.extra||[];const rnd=seeded(S.body);
 if(ex.includes('stars')){const n=150,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(rnd()-.5)*150;p[i*3+1]=-20+rnd()*70;p[i*3+2]=-110-rnd()*20;}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));backG.add(new T.Points(geo,new T.PointsMaterial({color:'#fff6e0',size:1.5,map:glowTex,transparent:true,depthWrite:false,sizeAttenuation:true})));}
 if(ex.includes('earth')){const e=new T.Mesh(G.sph,new T.MeshBasicMaterial({color:'#ffffff'}));e.scale.setScalar(14);e.position.set(17,19,-90);e.rotation.set(.3,2.2,0);loadTex(window.PLANET_TEXTURES?.earth,e.material);backG.add(e);}
 if(ex.includes('ring')||ex.includes('ringFaint')){const faint=ex.includes('ringFaint');
  const band=(r0,r1,c,o)=>{const m=new T.Mesh(new T.RingGeometry(r0,r1,128),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false}));m.position.set(0,12,-150);m.rotation.set(-Math.PI/2+.32,0,.1);backG.add(m);};
  if(faint)band(70,74,'#e4fbfb',.45);else{band(58,72,'#ffeec8',.85);band(73.5,82,'#e2c08a',.65);}}
 if(ex.includes('tail')){const t=new T.Mesh(G.cone,new T.MeshBasicMaterial({color:'#dff4ff',transparent:true,opacity:.16,depthWrite:false}));t.scale.set(10,70,10);t.position.set(18,22,-105);t.rotation.z=-1.05;backG.add(t);}
 if(ex.includes('planets')){['#e8b49a','#c9907c','#d8c0a8','#a9b8d8'].forEach((c,i)=>{const p=new T.Mesh(G.sph,toonM(c));p.scale.setScalar(5-i*.8);p.position.set(2+i*11,24-((i*5)%8),-100);backG.add(p);});}
 // world-fixed touches around the island
 if(ex.includes('clouds')){const cg=new T.Group();for(let i=0;i<7;i++){const a=i/7*Math.PI*2,r=PR+6+rnd()*5;const c=new T.Group();c.position.set(Math.cos(a)*r,1+rnd()*4,Math.sin(a)*r);
   for(let k=0;k<3;k++)P(c,'sph',S.body==='venus'?'#fff4d0':'#ffffff',(k-1)*.9,(k===1?.3:0),0,k===1?1.6:1.2,k===1?1.1:.8,1.1,0);cg.add(c);}skyG.add(cg);anim.push({o:cg,k:'drift',p:0});}
 if(ex.includes('dust')){const n=70,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(rnd()-.5)*26;p[i*3+1]=rnd()*8;p[i*3+2]=(rnd()-.5)*26;}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));
  const pts=new T.Points(geo,new T.PointsMaterial({color:'#ffd2b0',size:.5,map:glowTex,transparent:true,depthWrite:false,opacity:.8}));skyG.add(pts);anim.push({o:pts,k:'drift',p:0,fast:true});}
 if(ex.includes('heart')){const h=P(skyG,'cyl','#fff4ea',0,0,0,2.4,.04,2,0);putOnCell(h,9,0,0);}
 // ground bumps outside the yard
 const gm=toonM(shade(L.ground,-.12));for(let i=0;i<16;i++){let ai=0,aj=0;do{ai=(rnd()-.5)*22;aj=(rnd()-.5)*22;}while(Math.abs(ai)<4.6&&Math.abs(aj)<4.6);
  const r=new T.Mesh(G.ico,gm);r.scale.set(.5+rnd()*.5,.3+rnd()*.3,.5+rnd()*.5);putOnCell(r,ai+3,aj+3,0);ink(r,1.08);skyG.add(r);}
 lightFor(sunDir,L);dirty=true;}
function seeded(s){let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return(h>>>0)/4294967296;};}
function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));return'#'+[f(r),f(g),f(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
let sunLight,hemi;
function lightFor(dir,L){sunLight.position.copy(dir).multiplyScalar(20);sunLight.color.set(L.suns[0][0]);hemi.color.set(L.sky[1]);hemi.groundColor.set(shade(L.ground,-.3));}
function loadTex(src,mat){if(!src)return;try{new T.TextureLoader().load(src,t=>{if(!R3){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;texs.push(t);mat.map=t;mat.needsUpdate=true;dirty=true;});}catch(e){}}
function buildPlanet(){const L=lookOf(S.body);if(planet){planet.material.dispose();planet.parent.remove(planet);}
 const mat=new T.MeshToonMaterial({color:L.ground,gradientMap:ramp});planet=new T.Mesh(G.planet,mat);planet.position.copy(CENTER);planet.rotation.set(Math.PI/2,0,.4);ink(planet,1.012);scene.add(planet);
 const src=TEX(S.body);if(src){new T.TextureLoader().load(src,t=>{if(!R3||planet?.material!==mat){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;texs.push(t);mat.map=t;mat.color.set(shade(L.ground,.55));mat.needsUpdate=true;dirty=true;});}
 dots.material.color.set(shade(L.ground,.6));cursor.material.color.set('#7fd8be');}
function rebuildWorld(){buildPlanet();buildSky();buildHouse();buildYard();maybeVisit();buildVisitor();selectCell(null);}
function init3D(){
 canvas=document.createElement('canvas');canvas.className='home-canvas';canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-roledescription','마당');canvas.setAttribute('aria-label','우리 집 3D 마당. 칸을 눌러 물건을 놓고, 끌어서 둘러보고, 휠이나 두 손가락으로 확대해요. 키보드: 화살표로 칸 이동, Enter로 놓기·고르기·인사, R로 돌리기, Delete로 가방에 넣기');stage.prepend(canvas);
 let r;try{r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});}catch(e){canvas.remove();return false;}
 R3=r;r.setPixelRatio(Math.min(1.5,devicePixelRatio||1));r.outputColorSpace=T.SRGBColorSpace;r.setClearColor(0x000000,0);
 scene=new T.Scene();camera=new T.PerspectiveCamera(40,1,.1,300);
 ramp=new T.DataTexture(new Uint8Array([110,180,255]),3,1,T.RedFormat);ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
 inkMat=new T.MeshBasicMaterial({color:'#4a3a5a',side:T.BackSide});G=geos();
 const gc=document.createElement('canvas');gc.width=gc.height=64;const x=gc.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);glowTex=new T.CanvasTexture(gc);
 hemi=new T.HemisphereLight('#ffffff','#776688',1.5);scene.add(hemi);sunLight=new T.DirectionalLight('#ffffff',1.9);scene.add(sunLight);scene.add(new T.AmbientLight('#ffffff',.35));
 skyG=new T.Group();backG=new T.Group();yard=new T.Group();houseG=new T.Group();scene.add(skyG,yard,houseG,camera);camera.add(backG);
 const dp=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(!inHouse(i,j)){cellDir(i,j,_v);dp.push(_v.x*(PR+.03)+CENTER.x,_v.y*(PR+.03)+CENTER.y,_v.z*(PR+.03)+CENTER.z);}
 const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(dp,3));dots=new T.Points(dg,new T.PointsMaterial({color:'#ffffff',size:.24,map:glowTex,transparent:true,depthWrite:false}));dots.visible=false;scene.add(dots);
 cursor=new T.Mesh(G.ring,new T.MeshBasicMaterial({color:'#7fd8be',transparent:true,opacity:.9,depthWrite:false}));cursor.visible=false;scene.add(cursor);
 kcur=new T.Mesh(G.ring,new T.MeshBasicMaterial({color:'#ffd45c',transparent:true,opacity:.95,depthWrite:false}));kcur.scale.setScalar(1.25);kcur.visible=false;scene.add(kcur);
 cam.dist=innerWidth<innerHeight?12.5:10.5;cam.yaw=0;cam.pitch=.62;
 ro=new ResizeObserver(resize);ro.observe(stage);resize();bindInput();return true;}
function resize(){if(!R3)return;const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);R3.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();placeCam();}
function placeCam(){const c=Math.cos(cam.pitch);camera.position.set(Math.sin(cam.yaw)*c*cam.dist,Math.sin(cam.pitch)*cam.dist,Math.cos(cam.yaw)*c*cam.dist).add(cam.target);camera.lookAt(cam.target);dirty=true;}
function loop(t){raf=requestAnimationFrame(loop);if(document.hidden||!R3||t-lastT<32)return;const dt=Math.min(.1,(t-lastT)/1000);lastT=t;
 if(!reduced()&&anim.length){const s=t/1000;for(const a of anim){switch(a.k){
  case'flicker':a.o.scale.set(1+Math.sin(s*9+a.p)*.08,1+Math.sin(s*13+a.p)*.14,1+Math.cos(s*9+a.p)*.08);break;
  case'swing':a.o.rotation.x=Math.sin(s*1.6+a.p)*.35;break;
  case'spin':a.o.rotation.y=s*.8+a.p;break;
  case'scan':a.o.rotation.z=Math.sin(s*.4+a.p)*.5;break;
  case'drift':a.o.rotation.y+=dt*(a.fast?.08:.02);break;
  case'hop':{const per=a.low?2.6:1.1,ph=(s/per)%1,hgt=a.low?.9:.18;a.o.position.y=(a.float?.35+Math.sin(s*1.4)*.08:0)+Math.sin(ph*Math.PI)*hgt*(a.float?.2:1);a.o.rotation.y=Math.sin(s*.5)*.5;break;}}}
  dirty=true;}
 if(cursor.visible){cursor.material.opacity=reduced()?.9:.6+Math.sin(t/260)*.3;dirty=true;}
 if(dirty){dirty=false;R3.render(scene,camera);}}

// ---------- input ----------
const ray=T?new T.Raycaster():null,ndc=T?new T.Vector2():null;let ptrs=new Map(),drag=null,pinch0=0;
function bindInput(){canvas.style.touchAction='none';
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture?.(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,t:performance.now(),moved:false};
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);if(drag)drag.moved=true;}});
 canvas.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0>0){zoom(pinch0/d);}pinch0=d;return;}
  if(!drag)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)drag.moved=true;if(drag.moved){cam.yaw-=dx*.008;cam.pitch=Math.max(.28,Math.min(1.25,cam.pitch+dy*.005));placeCam();}});
 const up=e=>{const had=ptrs.delete(e.pointerId);if(!had)return;if(ptrs.size===0){if(drag&&!drag.moved&&performance.now()-drag.t<600&&e.type==='pointerup')tap(e.clientX,e.clientY);drag=null;pinch0=0;}};
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('keydown',kKey);canvas.addEventListener('focus',()=>{if(canvas.matches(':focus-visible'))showK(true);});canvas.addEventListener('blur',()=>{showK(false);if(!sel&&!placing)setHint('');});
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.08:1/1.08);},{passive:false});}
function zoom(f){cam.dist=Math.max(7.5,Math.min(18,cam.dist*f));placeCam();}
function hitCell(x,y){const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);
 if(visitorG){const v=ray.intersectObject(visitorG,true)[0];if(v)return{visitor:true};}
 const it=ray.intersectObject(yard,true)[0];if(it){let o=it.object;while(o&&!o.userData.cell)o=o.parent;if(o)return{cell:o.userData.cell};}
 const hh=ray.intersectObject(houseG,true)[0],hp=ray.intersectObject(planet,false)[0];if(hh&&(!hp||hh.distance<hp.distance))return{house:true};
 if(!hp)return null;_v.copy(hp.point).sub(CENTER);const i=Math.round(Math.atan2(_v.x,_v.y)/A)+3,j=Math.round(Math.atan2(_v.z,_v.y)/A)+3;if(i<0||j<0||i>=N||j>=N)return null;if(inHouse(i,j))return{house:true};return{cell:[i,j]};}
function tap(x,y){act(hitCell(x,y),x,y);}
function act(h,x,y){if(!h){selectCell(null);return;}
 if(h.visitor)return greet(x,y);
 if(h.house){if(!placing){say('🏠 똑똑! 우리 집이에요. 「집 모양」에서 지붕과 창문을 바꿀 수 있어요.',{key:'home-tip'});}return;}
 const [i,j]=h.cell,occ=S.grid.find(g=>g.x===i&&g.z===j);
 if(placing){if(occ){selectCell([i,j]);return;}if(!(S.inv[placing]>0)){placing=null;setHint('');renderPane();return;}if(S.grid.length>=MAX_PLACED)return say('마당이 꽉 찼어요.');
  if(S.visit&&S.visit.x===i&&S.visit.z===j){S.visit=null;buildVisitor();}
  S.grid.push({x:i,z:j,id:placing,r:0});S.inv[placing]--;if(!S.inv[placing]){delete S.inv[placing];placing=null;setHint('');}persist();buildYard();renderPane();dirty=true;return;}
 if(occ)selectCell([i,j]);else{selectCell(null);setHint('꾸미기 탭에서 물건을 골라 빈 칸을 눌러 봐요.');}}
// ---------- keyboard yard (canvas is focusable; the yellow ring is the keyboard cursor) ----------
function kCell(){const [i,j]=kc;if(S.visit&&S.visit.x===i&&S.visit.z===j&&visitorG)return{visitor:true};if(inHouse(i,j))return{house:true};return{cell:[i,j]};}
function kDescribe(){const [i,j]=kc,h=kCell(),occ=h.cell&&S.grid.find(g=>g.x===i&&g.z===j),pos=`칸 ${i+1}-${j+1}`;
 if(h.visitor){const f=friendOf(S.visit.id);return `${pos} · ${f?f.name:'친구'}${gaJ(f?f.name:'친구')} 놀러 왔어요 · Enter로 인사`;}
 if(h.house)return `${pos} · 우리 집`;
 if(occ)return `${pos} · ${ITEM[occ.id].emoji} ${ITEM[occ.id].name} · Enter로 고르기`;
 return placing&&ownKey(ITEM,placing)?`${pos} · 빈 칸 · Enter로 ${ITEM[placing].name} 놓기`:`${pos} · 빈 칸`;}
function showK(on){if(!kcur)return;kcur.visible=!!on;if(on){putOnCell(kcur,kc[0],kc[1],0);kcur.position.addScaledVector(_v,.05);setHint(kDescribe());}dirty=true;}
function kMove(sx,sy){const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);const di=Math.round(sx*c+sy*s),dj=Math.round(-sx*s+sy*c);
 kc=[Math.max(0,Math.min(N-1,kc[0]+di)),Math.max(0,Math.min(N-1,kc[1]+dj))];showK(true);}
function kKey(e){if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;const k=e.key;let done=true;
 if(k==='ArrowLeft')kMove(-1,0);else if(k==='ArrowRight')kMove(1,0);else if(k==='ArrowUp')kMove(0,-1);else if(k==='ArrowDown')kMove(0,1);
 else if(k==='Enter'||k===' '){const r=canvas.getBoundingClientRect();act(kCell(),r.left+r.width/2,r.top+r.height/2);if(!sel&&!hint.textContent)showK(true);}
 else if(k==='r'||k==='R'){if(sel)rotateSel();else done=false;}
 else if(k==='Delete'||k==='Backspace'){if(sel)pickUpSel();else done=false;}
 else done=false;if(done)e.preventDefault();}
function selectCell(c){sel=c;const occ=c&&S.grid.find(g=>g.x===c[0]&&g.z===c[1]);if(!occ)sel=null;
 if(actBar)actBar.hidden=!sel;if(cursor){if(sel){putOnCell(cursor,sel[0],sel[1],0);cursor.position.addScaledVector(_v,.04);cursor.visible=true;}else cursor.visible=false;}
 if(dots)dots.visible=!!placing||!!sel;if(sel)setHint(`${ITEM[occ.id].emoji} ${ITEM[occ.id].name}`);else if(!placing)setHint('');dirty=true;}
function rotateSel(){const g=sel&&S.grid.find(x=>x.x===sel[0]&&x.z===sel[1]);if(!g)return;g.r=(g.r+1)%4;persist();buildYard();dirty=true;}
function pickUpSel(){const k=sel&&S.grid.findIndex(x=>x.x===sel[0]&&x.z===sel[1]);if(k===null||k<0)return;const g=S.grid[k];if((S.inv[g.id]||0)>=MAX_INV)return say('가방에 더 들어가지 않아요.');
 S.grid.splice(k,1);S.inv[g.id]=(S.inv[g.id]||0)+1;persist();selectCell(null);buildYard();renderPane();say(`${ITEM[g.id].emoji} ${ITEM[g.id].name}을(를) 가방에 넣었어요.`,{key:'home-tip'});}

// ---------- open / close ----------
let mainPaused=null;
function pauseMain(on){const r=window.Space?.renderer;if(!r)return;if(on&&!mainPaused){mainPaused={own:Object.prototype.hasOwnProperty.call(r,'render'),fn:r.render};r.render=function(){};}
 else if(!on&&mainPaused){if(mainPaused.own)r.render=mainPaused.fn;else delete r.render;mainPaused=null;}}
function open(){if(!T){say('3D 화면을 시작할 수 없어 우리 집을 열지 못했어요.');return;}if(dlg?.open||R3)return;buildDom();load();
 if(!init3D()){say('3D 화면을 시작하지 못했어요. 다른 브라우저에서 열어 주세요.');return;}
 // anything that fails after the renderer exists must release it again (no leaked canvas / WebGL context)
 try{placing=null;sel=null;kc=[3,5];curTab='yard';renderPane();rebuildWorld();}
 catch(e){try{console.warn('[home] open failed',e);}catch(_){}teardown();say('우리 집을 여는 중에 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.');return;}
 try{dlg.showModal();}catch(e){dlg.setAttribute('open','');}
 pauseMain(true);lastT=0;raf=requestAnimationFrame(loop);
 if(S.isNew){S.isNew=false;persist();const rec=discoverHome(S.body);say(`🏡 ${nameOf(S.body)}에 작은 집이 생겼어요! 마당을 꾸며 봐요.${rec?' · 📖 도감에 기록':''}`);}
 else if(S.visit&&!S.visit.greeted){const f=friendOf(S.visit.id);if(f)say(`${f.name}${gaJ(f.name)} 마당에 놀러 왔어요! 눌러서 인사해 봐요.`,{key:'home-friend'});}
 setHint('');}
function close(){if(dlg?.open)dlg.close();teardown();}

function teardown(){cancelAnimationFrame(raf);raf=0;pauseMain(false);ro?.disconnect();ro=null;ptrs.clear();drag=null;anim.length=0;
 if(R3){scene.traverse(o=>{if(o.isPoints||o.isSprite){o.geometry?.dispose?.();o.material?.dispose?.();}else if(o.isMesh&&o.material&&o.material!==inkMat&&![...M.values()].includes(o.material))o.material.dispose?.();});
  if(planet){planet.material.map=null;}for(const g of Object.values(G))g.dispose();for(const m of M.values())m.dispose();M.clear();for(const t of texs)t.dispose();texs=[];glowTex?.dispose();ramp?.dispose();inkMat?.dispose();
  scene.clear();R3.dispose();try{R3.forceContextLoss();}catch(e){}R3=null;}
 clearTimeout(homeToastT);if(homeToast){homeToast.hidden=true;homeToast.textContent='';}
 canvas?.remove();canvas=null;planet=null;visitorG=null;kcur=null;G={};placing=null;sel=null;document.getElementById('homeBtn')?.focus?.();}
// entry: the 🏡 HUD button and the H key (same guards as the game's own shortcuts)
function wire(){const b=document.getElementById('homeBtn');if(b)b.addEventListener('click',open);
 addEventListener('keydown',e=>{const t=e.target;if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.repeat||document.querySelector('dialog[open]')||/^(TEXTAREA|INPUT|SELECT)$/.test(t.tagName)||document.body.classList.contains('exploring'))return;if(e.key==='h'||e.key==='H'||e.code==='KeyH'){e.preventDefault();open();}});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
window.Home={open,close,isOpen:()=>!!dlg?.open,get state(){if(!S)load();const{isNew,...o}=S;return JSON.parse(JSON.stringify(o));}};
})();

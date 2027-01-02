'use strict';
const HOUR=3600000, DAY=24*HOUR, KEY=new URLSearchParams(location.search).get('qa')==='3d'?'star-diary-v1-qa-3d':'star-diary-v1';
const destinations=[
 {id:'mars',name:'화성',place:'붉은 모래의 정박지',hours:14*24+3,color:'#c78672',description:'낮은 언덕 너머로, 새로운 한 주의 흔적을 남겨요.'},
 {id:'moon',name:'달',place:'고요의 바다 앞마당',hours:2*24,color:'#c9c4bc',description:'가장 가까운 이웃에게. 짧은 이틀을 한 장에 담아요.'},
 {id:'venus',name:'금성',place:'노란 구름 위 정거장',hours:9*24,color:'#e3c58f',description:'두꺼운 구름 아래, 따뜻했던 순간들을 꺼내 봐요.'},
 {id:'mercury',name:'수성',place:'해 뜨는 절벽 관측소',hours:12*24,color:'#b5aaa0',description:'태양 가장 가까이에서, 반짝였던 하루들을.'},
 {id:'ceres',name:'세레스',place:'소행성대 · 하얀 점 분지',hours:25*24,color:'#a8a39b',description:'작은 돌멩이 별들 사이, 소박한 기록을 남겨요.'},
 {id:'saturn',name:'토성',place:'고리 그늘 아래 쉼터',hours:56*24,color:'#e6cf9d',description:'반짝이는 고리를 바라보며 천천히 쉬어 가요.'},
 {id:'uranus',name:'천왕성',place:'옆으로 누운 하늘색 행성',hours:70*24,color:'#9fd8dc',description:'세상을 옆으로 보면, 다른 것들이 보여요.'},
 {id:'neptune',name:'해왕성',place:'푸른 바람의 끝자락',hours:84*24,color:'#7f9fe0',description:'가장 먼 행성에서 보내는 깊고 푸른 편지.'},
 {id:'pluto',name:'명왕성',place:'하트 평원 · 왜행성',hours:100*24,color:'#d9bfa8',description:'작지만 마음이 큰 별에게, 오래 아껴 둔 이야기를.'},
 {id:'earth',name:'지구',place:'집으로 · 귀환 항로',hours:14*24,color:'#8fc6e8',description:'긴 여행 끝, 다시 돌아오는 곳.'},
 {id:'alpha',name:'알파 센타우리',place:'알파 센타우리 A · 항성 관측 지점',hours:7*24+8,color:'#baa2d4',description:'낯선 하늘 아래에서 만나는 조용한 첫 번째 쉼터.'},
 {id:'sirius',name:'시리우스',place:'시리우스 A · 항성 관측 지점',hours:21*24+3,color:'#8ebedb',description:'푸른 빛이 머무는 곳에, 잊고 싶지 않은 날들을.'},
 {id:'jupiter',name:'목성',place:'궤도 탐사 정거장',hours:42*24+13,color:'#c6ab88',description:'커다란 구름 곁에서 긴 여정을 돌아보는 시간.'},
 {id:'vega',name:'베가',place:'베가 · 항성 관측 지점',hours:28*24+6,color:'#9ebbb1',description:'조금 더 먼 곳으로. 다음 장은 천천히 써도 좋아요.'},
 // v4: small bodies (JPL SBDB/Horizons) and exoplanet systems (NASA Exoplanet Archive). Hours for systems = data suggestHours.
 {id:'bennu',name:'베누',place:'지구 곁 · 팽이 모양 돌무더기',hours:10*24,color:'#8a7f78',description:'작은 돌멩이들이 모여 만든 별에게, 소소한 하루들을 들려줘요.'},
 {id:'vesta',name:'베스타',place:'소행성대 · 커다란 충돌구 전망대',hours:21*24,color:'#c2b4a0',description:'움푹 파인 남쪽 분지를 내려다보며, 지난 일들을 되짚어요.'},
 {id:'chury',name:'67P 혜성',place:'추류모프-게라시멘코 · 고무 오리 혜성',hours:30*24,color:'#8d847b',description:'꽥! 오리를 닮은 혜성 곁에서 웃음 나는 순간을 적어요.'},
 {id:'halley',name:'핼리 혜성',place:'75년마다 돌아오는 손님',hours:80*24,color:'#9fb6c9',description:'일생에 한두 번 만나는 혜성에게, 소중한 마음을 맡겨요.'},
 {id:'haumea',name:'하우메아',place:'카이퍼 벨트 · 럭비공 왜행성',hours:105*24,color:'#e6ecf4',description:'빙글빙글 바쁜 별 곁에서도, 나는 천천히 쉬어 가요.'},
 {id:'makemake',name:'마케마케',place:'카이퍼 벨트 · 붉은빛 얼음 왜행성',hours:108*24,color:'#d8a77f',description:'아주 춥고 먼 곳에서, 마음만은 따뜻한 편지를.'},
 {id:'arrokoth',name:'아로코스',place:'카이퍼 벨트 · 눈사람 천체',hours:112*24,color:'#b9735c',description:'꼭 붙어 있는 두 덩이처럼, 곁에 있는 사람을 떠올려요.'},
 {id:'eris',name:'에리스',place:'산란원반 · 태양계 먼 바깥쪽 하얀 왜행성',hours:125*24,color:'#efefea',description:'아주 먼 바깥에서 보내는, 길고 느긋한 이야기.'},
 {id:'proxima',name:'프록시마 센타우리',place:'프록시마 b · 가장 가까운 외계행성',hours:172,color:'#ffae67',description:'이웃 별의 작은 행성에게, 가까운 사람의 이야기를.'},
 {id:'trappist1',name:'트라피스트-1',place:'일곱 행성의 작고 붉은 별',hours:755,color:'#ffa24c',description:'일곱 개의 작은 세상을 하나씩 구경하며, 지난 날들을 돌아봐요.'},
 {id:'peg51',name:'페가수스자리 51',place:'51 Peg b · 태양 닮은 별의 첫 외계행성',hours:789,color:'#fff2e6',description:'태양을 닮은 별에서 처음 행성을 찾은 곳에서, 나의 첫 마음을 떠올려요.'},
 {id:'kepler16',name:'케플러-16',place:'해가 둘인 하늘',hours:1040,color:'#ffd8b9',description:'두 개의 해가 지는 저녁, 함께라서 좋았던 날들을.'},
 {id:'kepler186',name:'케플러-186',place:'생명가능지대의 지구 크기 행성',hours:1177,color:'#ffc89c',description:'아주 먼 별의 작은 행성에게, 오래 품어 온 꿈을.'}
];
// Destination groups for the (collapsible) list. Exoplanet trip hours follow the data file's suggestHours when present.
const DEST_GROUPS=[{id:'planets',label:'🪐 행성과 달',ids:['earth','moon','venus','mercury','mars','jupiter','saturn','uranus','neptune']},{id:'small',label:'☄️ 왜행성·소행성·혜성',ids:['bennu','vesta','ceres','chury','halley','pluto','haumea','makemake','arrokoth','eris']},{id:'stars',label:'✨ 먼 별과 외계행성',ids:['proxima','alpha','sirius','vega','trappist1','peg51','kepler16','kepler186']}];
for(const d of destinations){d.group=DEST_GROUPS.find(g=>g.ids.includes(d.id))?.id||'planets';const sh=window.EXOPLANETS?.systems?.find?.(x=>x.id===d.id)?.suggestHours;if(Number.isFinite(sh)&&sh>=24&&sh<=2000)d.hours=Math.round(sh);}
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// ---- Saved data is untrusted: validate every field, rebuild anything broken, never crash ----
const FRIENDS_KEY=KEY.includes('qa')?'star-diary-friends-v1-qa':'star-diary-friends-v1';
const SAVE_VERSION=1,MAX_TIME=8e15,ROUTE_KINDS=['kepler','stellar','geometric','cislunar','local'];
const okTime=x=>Number.isFinite(x)&&Math.abs(x)<MAX_TIME,okVec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const isoDay=t=>okTime(t)?new Date(t).toISOString().slice(0,10):'-';
const okCoord=p=>okVec(p)&&p.every(x=>Math.abs(x)<1e9);
function validRoute(r,v){return !!r&&typeof r==='object'&&r.version===1&&r.origin===v.origin&&r.target===v.destination.id&&ROUTE_KINDS.includes(r.kind)&&okTime(r.epoch)&&Number.isFinite(r.days)&&r.days>=0&&r.days<=1e5&&okTime(r.epoch+r.days*DAY)&&Number.isFinite(r.length)&&r.length>=0&&r.length<1e10&&Array.isArray(r.points)&&r.points.length===257&&r.points.every(okCoord)&&Array.isArray(r.cumulative)&&r.cumulative.length===257&&r.cumulative[0]===0&&r.cumulative.every((x,i,c)=>Number.isFinite(x)&&(i===0||x>=c[i-1]));}
function sanitizeVoyage(v){if(!v||typeof v!=='object')return null;const d=destinations.find(x=>x.id===v.destination?.id);if(!d||!okTime(v.startedAt)||!okTime(v.arrivesAt)||v.arrivesAt<v.startedAt)return null;const str=(x,max)=>typeof x==='string'?x.slice(0,max):'';
 const out={id:okTime(v.id)?v.id:v.startedAt,origin:typeof v.origin==='string'&&Object.hasOwn(Astro.names,v.origin)?v.origin:undefined,destination:{...d},startedAt:v.startedAt,arrivesAt:v.arrivesAt,demo:v.demo===true,entries:(Array.isArray(v.entries)?v.entries:[]).slice(0,20000).filter(e=>e&&typeof e.text==='string').map(e=>({at:okTime(e.at)?e.at:v.startedAt,text:e.text.slice(0,10000)})),draft:str(v.draft,10000),reflection:str(v.reflection,20000),completed:v.completed===true};
 if(okTime(v.finishedAt))out.finishedAt=v.finishedAt;if(out.origin===undefined)delete out.origin;else if(validRoute(v.route,out))out.route=v.route;return out;}
function sanitizeState(o){if(!o||typeof o!=='object'||o.version!==SAVE_VERSION||!Array.isArray(o.history))return null;const history=o.history.slice(-5000).map(sanitizeVoyage).filter(v=>v&&v.completed),current=o.current?sanitizeVoyage(o.current):null;
 // a voyage saved without origin departs from the previous destination (same rule as getRoute)
 if(current&&!current.origin)current.origin=history.filter(h=>h.id!==current.id).at(-1)?.destination.id||'earth';return{version:SAVE_VERSION,current,history};}
let state={version:SAVE_VERSION,current:null,history:[]},storageBroken=false,recoveredSave=false;
(function loadState(){let raw=null;try{raw=localStorage.getItem(KEY);}catch(e){storageBroken=true;return;}if(!raw)return;let parsed=null;try{parsed=sanitizeState(JSON.parse(raw));}catch(e){parsed=null;}
 if(parsed){state=parsed;return;}
 // Unreadable or tampered save: keep the original text aside (nothing is deleted), start fresh so the app keeps working.
 const BK=`${KEY}-corrupt`;let kept=false;try{const old=localStorage.getItem(BK);if(old===raw)kept=true;else if(old===null){localStorage.setItem(BK,raw);kept=localStorage.getItem(BK)===raw;}}catch(e){}
 if(kept){recoveredSave=true;try{localStorage.removeItem(KEY);}catch(e){}}else storageBroken=true;/* could not keep a copy: leave the original untouched and block writes */})();
let lastPhase='',selectedMemory=-1;
function persist(){if(storageBroken){$('saveStatus').textContent='저장 오류 · 기록 내보내기 필요';return false;}try{localStorage.setItem(KEY,JSON.stringify(state));$('saveStatus').textContent='✓ 이 브라우저에 저장됨';return true;}catch(e){storageBroken=true;$('saveStatus').textContent='저장 실패 · 기록 내보내기 필요';return false;}}
// Toasts wait their turn (max 4 waiting, repeats dropped), stay longer for longer text, and hold while the tab is hidden.
// opts.key: a replaceable slot (e.g. 'exo' planet facts) - a newer message with the same key replaces the shown/waiting one at once.
const toastQ=[];let toastT=0,toastNow='',toastKey='';
const toastMs=s=>Math.min(7000,2600+s.length*45);
function placeToast(el){/* phone: keep the bubble under the masthead (and left of the round view buttons) so it never covers the HUD chips */
 if(innerWidth<=640){const m=document.querySelector('.masthead');const b=m?m.getBoundingClientRect().bottom:150;el.style.top=Math.round(Math.max(60,Math.min(innerHeight*.45,b+10)))+'px';}else el.style.top='';}
function toast(s,opts){s=String(s??'');if(!s)return;const key=opts&&typeof opts.key==='string'?opts.key:'';
 if(key){for(let i=toastQ.length-1;i>=0;i--)if(toastQ[i].key===key)toastQ.splice(i,1);
  if(toastNow&&toastKey===key){const el=$('toast');toastNow=s;el.textContent=s;placeToast(el);clearTimeout(toastT);toastT=setTimeout(nextToast,toastMs(s));return;}}
 if(toastQ.at(-1)?.s===s||(!toastQ.length&&toastNow===s))return;
 // full queue: drop the oldest replaceable message first, otherwise the oldest one
 if(toastQ.length>=4){const i=toastQ.findIndex(x=>x.key);toastQ.splice(i>=0?i:0,1);}
 toastQ.push({s,key});if(!toastT)nextToast();}
function nextToast(){const el=$('toast');toastT=0;if(document.hidden&&toastQ.length){toastT=setTimeout(nextToast,700);return;}
 if(toastNow){toastNow='';toastKey='';el.style.display='none';if(toastQ.length)toastT=setTimeout(nextToast,250);return;}
 const it=toastQ.shift();if(it===undefined)return;const s=it.s;toastNow=s;toastKey=it.key;el.textContent=s;placeToast(el);el.style.display='block';toastT=setTimeout(nextToast,toastMs(s));}
function formatDuration(ms){let h=Math.max(0,Math.ceil(ms/HOUR));const w=Math.floor(h/168);h%=168;const d=Math.floor(h/24);h%=24;return [w?`${w}주`:'',d?`${d}일`:'',h?`${h}시간`:''].filter(Boolean).join(' ')||'도착';}
function shortDate(ms){return new Date(ms).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'});}
function date(ms){return new Date(ms).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'});}
function phase(){const c=state.current;return !c?'ready':c.completed?'finished':Date.now()>=c.arrivesAt?'arrived':'sailing';}
let routeCache=null,routeCacheKey='',previewValue=null,previewStarted=0;
function currentDestination(){return destinations.find(d=>d.id===state.current?.destination.id)||destinations[0];}
function getRoute(){const c=state.current,target=currentDestination().id,origin=c?.origin||state.history.filter(h=>h.id!==c?.id).at(-1)?.destination.id||'earth';const epoch=c?.startedAt||Date.UTC(2026,11,31),key=`${c?.id||'ready'}-${origin}-${target}`;if(key!==routeCacheKey){routeCache=c?.route?.version===1?c.route:Astro.build(origin,target,epoch);routeCacheKey=key;}return routeCache;}
function progress(){const c=state.current;return c?Math.max(0,Math.min(1,(Date.now()-c.startedAt)/(c.arrivesAt-c.startedAt))):0;}
function viewProgress(){return previewValue===null?progress():previewValue;}
function tab(name){document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!==name);if(name==='map')renderMap();if(name==='route')renderRouteInfo();if(name==='friends')window.Friends?.render();if(!$('flightPanel').open)$('flightPanel').showModal();}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>tab(b.dataset.open));
$('closePanel').onclick=()=>$('flightPanel').close();
$('flightPanel').addEventListener('click',e=>{if(e.target===$('flightPanel')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
function start(destination,demo=false){if(state.current&&!state.current.completed)return toast('현재 항해의 탐사일지를 마무리하면 떠날 수 있어요.');const now=Date.now(),origin=state.current?.destination.id||state.history.at(-1)?.destination.id||'earth';if(origin===destination.id)return toast('현재 머무는 곳이에요. 다른 목적지를 골라 주세요.');const route=Astro.build(origin,destination.id,now);state.current={id:now,origin,route,destination,startedAt:now,arrivesAt:now+(demo?30000:destination.hours*HOUR),demo,entries:[],draft:'',reflection:'',completed:false};closeExplorer();persist();lastPhase='';render();$('flightPanel').close();toast(`${destination.name}(으)로 출발했어요.`);}
let openGroups=null,groupsFor='',groupsTouched=false;
function renderDestinations(){const locked=state.current&&!state.current.completed,origin=state.current?.destination.id||state.history.at(-1)?.destination.id||'earth',list=$('destinationList');
 // the group holding the current/last place opens by default; the player's own open/close choices are kept while the page is open
 const home=destinations.find(d=>d.id===origin)?.group||'planets';if(!openGroups||groupsFor!==origin){openGroups=openGroups&&groupsTouched?openGroups:new Set();openGroups.add(home);groupsFor=origin;}
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const groups=DEST_GROUPS.map(g=>{const box=el('details','dest-group');box.dataset.group=g.id;box.open=openGroups.has(g.id);const ds=g.ids.map(id=>destinations.find(d=>d.id===id)).filter(Boolean);
  const sum=el('summary','dest-group-head');sum.addEventListener('click',()=>{groupsTouched=true;});sum.append(el('span','dest-group-title',g.label),el('small','dest-group-count',ds.some(d=>d.id===origin)?`${ds.length}곳 · 지금 여기`:`${ds.length}곳`));box.append(sum);
  box.addEventListener('toggle',()=>{if(box.open)openGroups.add(g.id);else openGroups.delete(g.id);});
  for(const d of ds){const b=el('button','destination');b.dataset.destination=d.id;b.disabled=!!locked||d.id===origin;const orb=el('span','orb');orb.style.background=d.color;const txt=el('span');txt.append(el('b','',d.name),el('small','',d.place),el('small','',d.description),el('span','duration',d.id===origin?'현재 머무는 곳':`약 ${formatDuration(d.hours*HOUR)} →`));b.append(orb,txt);b.onclick=()=>start(d);box.append(b);}
  return box;});
 // compact chip row: every group is visible at a glance on a phone; a tap opens that group and brings it into view
 const chips=el('div','dest-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','목적지 묶음 바로 가기');
 DEST_GROUPS.forEach((g,i)=>{const n=g.ids.filter(id=>destinations.some(d=>d.id===id)).length,c=el('button','dest-chip',`${g.label} ${n}`);c.type='button';c.onclick=()=>{const box=groups[i];groupsTouched=true;box.open=true;openGroups.add(g.id);box.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};chips.append(c);});
 list.replaceChildren(chips,...groups);if(locked)list.append(el('p','footnote','현재 항해의 탐사일지를 마무리하면 다음 목적지를 고를 수 있어요.'));}
function renderRouteInfo(){const r=getRoute(),p=progress(),kind={kepler:'JPL 위치 기반 · 태양 중력 모의 전이',stellar:'관측 좌표 기반 · 가상 성간 항로',geometric:'좌표 연결 · 기하학적 가상 항로',cislunar:'지구–달 근거리 · 평균 위치 기반 가상 항로',local:'현지 관측'}[r.kind];$('routeHeading').textContent=`${Astro.names[r.origin]} → ${Astro.names[r.target]}`;$('routeInfo').innerHTML=`<p class="muted">${kind}</p><div class="data-grid"><div><small>계산 기준일 (UTC)</small><b>${isoDay(r.epoch)}</b></div><div><small>모형 경로 길이</small><b>${Astro.distance(r.length,r.length)}</b></div><div><small>남은 모형 경로</small><b>${Astro.distance(Astro.remaining(r,p),r.length)}</b></div><div><small>${r.kind==='kepler'?'궤도 모형 속 시간':'좌표 기준'}</small><b>${r.kind==='kepler'?Math.round(r.days)+'일 → 게임 시간으로 축소':'J2000 · 시간/추진 모형 없음'}</b></div></div>`;}
function entriesHTML(entries){return entries.slice().reverse().map(e=>`<article class="entry"><time>${esc(date(e.at))}</time><p>${esc(e.text)}</p></article>`).join('');}
function renderJournal(){const c=state.current,p=phase();$('journalHeading').textContent=p==='ready'?'떠나기 전의 설렘':p==='sailing'?'오늘은 어떤 하루였나요?':p==='arrived'?'이번 여정은 어땠나요?':'한 편의 여행이 남았어요';$('journalIntro').textContent=p==='ready'?'목적지를 고르고 첫 항해를 시작해 보세요.':p==='sailing'?'특별한 일이 없어도 괜찮아요. 오늘의 작은 장면을 남겨 주세요.':p==='arrived'?'도착했어요. 마음이 준비될 때 일지를 마무리하세요. 여기서 얼마든 쉬어도 좋아요.':'기록은 별 지도에 보관했어요. 다음 출발은 당신이 정해요.';
if(!c){$('journalBody').innerHTML='<div class="empty">✧<p>아직 첫 항해가 시작되지 않았어요.<br>어떤 일주일을 우주에 남겨 볼까요?</p><button class="primary" id="chooseFirst">첫 목적지 고르기 →</button></div>';$('chooseFirst').onclick=()=>tab('destinations');return;}
$('journalBody').innerHTML=(c.completed?'<div class="arrival">✦ 탐사일지를 별 지도에 남겼어요.</div><button class="primary wide" id="nextBtn">다음 목적지 고르기 →</button>':`<label for="dailyNote">항해 중 일상 기록${p==='arrived'?' · 머무르는 동안에도 기록해요':''}</label><textarea id="dailyNote" maxlength="10000" placeholder="이번 주에 한 일, 오늘 본 풍경, 문득 떠오른 생각…">${esc(c.draft)}</textarea><div class="form-bottom"><span>작성 중인 내용도 자동 저장돼요</span><button id="addNote" class="primary">기록 남기기 +</button></div>`)+(p==='arrived'?`<div class="arrival">✦ ${esc(c.destination.name)} 도착 · ${date(c.arrivesAt)}<br>다음 항해는 자동으로 시작되지 않아요.</div><label for="reflection">이 별에 남길 탐사일지</label><textarea id="reflection" maxlength="20000" placeholder="이번 여정에서 기억하고 싶은 순간은 무엇인가요?">${esc(c.reflection)}</textarea><div class="form-bottom"><span>아래 기록들을 보며 돌아보세요</span><button id="finishBtn" class="primary">일지 마무리하기</button></div>`:'')+`<div class="entry-count">이 여정의 기록 · ${c.entries.length}개</div><div id="entries">${entriesHTML(c.entries)||'<p class="muted">아직 남긴 기록이 없어요.</p>'}</div>`;
if($('dailyNote')){$('dailyNote').oninput=e=>{c.draft=e.target.value;persist();};$('addNote').onclick=()=>{const text=c.draft.trim();if(!text)return toast('남기고 싶은 이야기를 적어 주세요.');c.entries.push({at:Date.now(),text});c.draft='';persist();renderJournal();toast('🚩 지금 이 지점에 기록 깃발을 꽂았어요!');window.Space?.plantFlag?.();};}
if($('reflection')){$('reflection').oninput=e=>{c.reflection=e.target.value;persist();};$('finishBtn').onclick=()=>{if(!c.reflection.trim())return toast('이 별에 남길 탐사일지를 적어 주세요.');if(c.draft.trim()){c.entries.push({at:Date.now(),text:c.draft.trim()});c.draft='';}c.completed=true;c.finishedAt=Date.now();state.history.push(JSON.parse(JSON.stringify(c)));persist();render();toast('이 별에 당신의 시간이 남았어요.');};}if($('nextBtn'))$('nextBtn').onclick=()=>tab('destinations');}
function renderStats(){const all=[...state.history,...(state.current&&!state.current.completed?[state.current]:[])],flags=all.reduce((n,c)=>n+c.entries.length,0),days=Math.round(state.history.reduce((n,c)=>n+(c.arrivesAt-c.startedAt),0)/DAY),dist=all.reduce((n,c)=>n+(c.route?.length||0),0),places=new Set(state.history.map(c=>c.destination.id)).size;const box=$('voyageStats');box.replaceChildren(...[['🚀','항해',state.history.length+'번'],['🚩','기록 깃발',flags+'개'],['🌍','다녀온 곳',places+'곳'],['⏳','함께한 시간',days+'일'],['📏','모형 항로',Astro.distance(dist)]].map(([i,l,v])=>{const d=document.createElement('div');const b=document.createElement('b');b.textContent=v;const sm=document.createElement('small');sm.textContent=`${i} ${l}`;d.append(sm,b);return d;}));}
function renderMap(){renderStats();$('memoryList').innerHTML=state.history.length?state.history.map((c,i)=>`<button class="memory-stop" data-memory="${i}">✦ ${esc(c.destination.name)} ${c.demo?'· 체험':''}<span>${date(c.startedAt)} → ${date(c.arrivesAt)} · 기록 ${c.entries.length}개</span></button>`).join(''):'<div class="empty">· · · ✧ · · ·<p>여정을 마무리하면<br>이곳에 당신만의 별자리가 생겨요.</p></div>';document.querySelectorAll('[data-memory]').forEach(b=>b.onclick=()=>{selectedMemory=Number(b.dataset.memory);renderMemory();});renderMemory();}
function renderMemory(){document.getElementById('starMap')?.remove();if(state.history.length){const recent=state.history.slice(-6),points=recent.map((c,i)=>({x:30+i*57,y:65+(i%2?30:-20),name:c.destination.name}));$('memoryList').insertAdjacentHTML('afterbegin',`<svg id="starMap" class="star-map" viewBox="0 0 360 140" role="img" aria-label="최근 여섯 번의 여정을 잇는 별자리"><path d="${points.map((p,i)=>`${i?'L':'M'}${p.x} ${p.y}`).join(' ')}"/>${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="4"/><text x="${p.x}" y="${p.y+19}" text-anchor="middle">${esc(p.name)}</text>`).join('')}</svg>`);}const c=state.history[selectedMemory];$('memoryDetail').innerHTML=c?`<h2>${esc(c.destination.name)}의 기억</h2><p class="footnote">${esc(c.destination.place)}</p><div class="arrival memory-text">${esc(c.reflection)}</div>${entriesHTML(c.entries)}`:'';}
function tick(){const c=state.current,p=phase(),d=currentDestination();if(p!==lastPhase){lastPhase=p;renderJournal();renderDestinations();}if(c&&(p==='arrived'||p==='finished'))discoverArrival(c,d);const r=getRoute();$('mission').textContent=`VOYAGE ${String(state.history.length+(c?.completed?0:1)).padStart(3,'0')}`;$('phase').textContent={ready:'출발 준비',sailing:c?.demo?'체험 항해 중':'항해 중',arrived:'도착 · 쉬어 가는 중',finished:'다음 여행 준비'}[p];$('destinationName').textContent=d.name;$('destinationLabel').textContent=c?`${Astro.names[r.origin]} → ${d.name} · ${d.place}`:'목적지를 골라 출발하세요';$('elapsed').textContent=c?`${Math.floor(Math.max(0,Math.min(Date.now(),c.arrivesAt)-c.startedAt)/DAY)+1}일째`:'출발 전';$('remaining').textContent=!c?'목적지 선택':p!=='sailing'?'도착 완료':c.demo?`${Math.max(0,Math.ceil((c.arrivesAt-Date.now())/1000))}초`:formatDuration(c.arrivesAt-Date.now());const pr=progress();$('progressBar').style.width=`${pr*100}%`;$('progressShip').style.left=`${pr*100}%`;$('progressPct').textContent=`${Math.floor(pr*100)}%`;$('routeCaption').textContent=c?`${shortDate(c.startedAt)} 출발 ▸ ${shortDate(c.arrivesAt)} 도착${p==='sailing'?' 예정':''}`:'🎯 목적지를 고르면 항해가 시작돼요';$('sourceHint').textContent=(r.kind==='kepler'?'JPL 천체 위치 기반 모의 궤도':'실제 천체 좌표 기반 가상 항로')+' · 거리/시간 축소';if(!$('route').hidden)renderRouteInfo();}
function render(){lastPhase='';tick();renderMap();}
// ---- 관측 도감: record the place once the ship has arrived (Codex loads after app.js, so this retries each tick until it exists) ----
const PLACE_FACTS={mercury:'태양에 가장 가까운 행성이에요. 1년이 약 88일이에요.',venus:'두꺼운 구름이 열을 가둬서 태양계에서 가장 뜨거운 행성이에요(약 465°C).',earth:'우리가 사는 곳, 지금까지 생명이 확인된 유일한 행성이에요.',moon:'지구의 하나뿐인 위성이에요. 늘 같은 얼굴을 지구 쪽으로 보여 줘요.',mars:'붉은 흙의 행성이에요. 태양계에서 가장 높은 화산, 올림푸스 산이 있어요.',jupiter:'태양계에서 가장 큰 행성이에요. 대적점은 지구보다 큰 폭풍이에요.',saturn:'얼음과 돌 조각으로 된 넓은 고리를 두른 행성이에요.',uranus:'자전축이 약 98도 기울어서 옆으로 누운 채 돌아요.',neptune:'태양에서 가장 먼 행성이에요. 태양계에서 가장 빠른 바람이 불어요.',ceres:'소행성대에서 가장 큰 왜행성이에요. 오카토르 충돌구의 밝은 점이 유명해요.',pluto:'하트 모양 평원이 있는 왜행성이에요. 2015년 뉴호라이즌스가 곁을 지나갔어요.',alpha:'태양에서 가장 가까운 항성계예요. 약 4.37광년 떨어져 있어요.',sirius:'밤하늘에서 가장 밝은 별이에요. 약 8.6광년 떨어져 있어요.',vega:'거문고자리의 밝은 별, 약 25광년 거리예요. 칠석 이야기의 직녀별이에요.'};
const PLACE_EMOJI={earth:'🌍',moon:'🌕',mars:'🔴',jupiter:'🟠',saturn:'🪐',alpha:'⭐',sirius:'⭐',vega:'⭐'};
let codexArrival='';
// one mapping for every module that records a place in the 도감 (codex.js sync uses it too)
function placeCat(id){if(['alpha','sirius','vega'].includes(id))return 'star';if(id==='ceres'||id==='pluto'||Astro.small?.[id])return 'smallbody';if(Astro.exo?.[id])return 'exoplanet';return 'planet';}
// keep the name the player saw in the list recognisable (e.g. '67P 혜성' -> '67P/추류모프-게라시멘코 혜성')
function smallName(d,sb){const n=sb?.nameKo||d.name,tag=d.name.split(' ')[0];return n===d.name||n.includes(tag)?n:`${tag}/${n}`;}
function discoverArrival(c,d){const key=`${c.id}-${d.id}`;if(codexArrival===key||!window.Codex?.discover)return;codexArrival=key;
 try{const sb=Astro.small?.[d.id]?.data,sys=Astro.exo?.[d.id];
  if(sb)Codex.discover({cat:'smallbody',id:d.id,name:smallName(d,sb),emoji:sb.comet?'☄️':sb.kind==='dwarf'?'⚪':'🪨',fact:sb.factKo||d.description,source:'NASA/JPL SBDB · Horizons'});
  else if(sys)Codex.discover({cat:'exoplanet',id:d.id,name:sys.nameKo||d.name,emoji:'✨',fact:sys.factKo||d.description,source:'NASA Exoplanet Archive'});
  else if(['alpha','sirius','vega'].includes(d.id))Codex.discover({cat:'star',id:d.id,name:d.name,emoji:'⭐',fact:PLACE_FACTS[d.id],source:'HYG 항성 목록 v4.1'});
  else Codex.discover({cat:d.id==='ceres'||d.id==='pluto'?'smallbody':'planet',id:d.id,name:d.name,emoji:PLACE_EMOJI[d.id]||(d.id==='ceres'||d.id==='pluto'?'⚪':'🪐'),fact:PLACE_FACTS[d.id]||d.description,source:'NASA NSSDC · JPL SSD'});}catch(e){console.error(e);}}
// ROUTE SCAN: preview-only scrubbing along the route. Never changes saved voyage data.
const PLAY_MS=45000;let viewMode='flight',explorerOpen=false;
function setPreview(v){previewValue=Math.max(0,Math.min(1,v));}
function setPlaying(on){previewStarted=on?performance.now()-(previewValue||0)*PLAY_MS:0;if(on&&previewValue>=1){previewValue=0;previewStarted=performance.now();}$('scanPlay').textContent=on?'❚❚ 정지':'▶ 재생';}
function setView(mode){viewMode=mode;$('scanView').textContent=mode==='map'?'🚀 우주선 시점':'🗺 항로 지도';$('scanMode').textContent=mode==='map'?'항로 지도':'우주선 시점';$('routeMode').hidden=!(explorerOpen&&mode==='map');$('overviewBtn').classList.toggle('hot',!explorerOpen);}
function openExplorer(mode='map',play=false){explorerOpen=true;document.body.classList.add('exploring');$('previewControls').hidden=false;if(previewValue===null)setPreview(play?0:progress());setView(mode);setPlaying(play);updateExplorer();}
function closeExplorer(){explorerOpen=false;document.body.classList.remove('exploring');previewValue=null;previewStarted=0;$('previewControls').hidden=true;setView('flight');}
function scrub(v){if(!explorerOpen)return;setPreview(v);setPlaying(false);updateExplorer();}
function updateExplorer(){if(!explorerOpen)return;const r=getRoute(),v=previewValue??0,c=state.current,d=currentDestination(),hours=c?(c.arrivesAt-c.startedAt)/HOUR:d.hours;
$('scanTitle').textContent=`${Astro.names[r.origin]} ▸ ${Astro.names[r.target]}`;$('scrubOrigin').textContent=Astro.names[r.origin];$('scrubTarget').textContent=Astro.names[r.target];
$('previewPercent').textContent=`${Math.round(v*100)}%`;$('previewProgress').setAttribute('aria-valuetext',`${Math.round(v*100)}%, ${Astro.names[r.origin]}에서 ${Astro.names[r.target]}까지`);if(document.activeElement!==$('previewProgress')||previewStarted)$('previewProgress').value=Math.round(v*1000);
$('scrubTrack').style.setProperty('--p',`${v*100}%`);$('scrubTrack').style.setProperty('--now',`${progress()*100}%`);$('scrubNow').hidden=!c||c.completed;
$('scanDay').textContent=c?.demo?`${Math.round(v*30)}초 / 30초`:`D+${Math.floor(v*hours/24)} / ${Math.ceil(hours/24)}일`;
const done=r.length-Astro.remaining(r,v);$('scanRemain').textContent=Astro.distance(Astro.remaining(r,v),r.length);$('scanDone').textContent=Astro.distance(done,r.length);
if(r.kind==='kepler'||r.kind==='geometric'){$('scanDateLabel').textContent='궤도 모형 날짜';$('scanDate').textContent=isoDay(r.epoch+v*r.days*DAY);}else{$('scanDateLabel').textContent='항로 종류';$('scanDate').textContent=r.kind==='cislunar'?'지구–달 근거리 항로':'성간 가상 항로';}}
$('overviewBtn').onclick=()=>explorerOpen?closeExplorer():openExplorer('map');
$('demoBtn').onclick=()=>{previewValue=null;openExplorer('flight',true);};
$('progressTrack').onclick=e=>{if(e.target.closest('.flag-pin'))return;const b=e.currentTarget.getBoundingClientRect();previewValue=null;openExplorer('map');scrub((e.clientX-b.left)/b.width);};
$('previewProgress').oninput=e=>scrub(Number(e.target.value)/1000);
$('scanStart').onclick=()=>scrub(0);$('scanEnd').onclick=()=>scrub(1);$('scanNow').onclick=()=>scrub(progress());
$('scanPlay').onclick=()=>setPlaying(!previewStarted);
$('scanView').onclick=()=>setView(viewMode==='map'?'flight':'map');
$('previewExit').onclick=closeExplorer;
const KEYS={KeyJ:'j',KeyD:'d',KeyM:'m',KeyI:'i',KeyV:'v',KeyP:'p',KeyF:'f'};
addEventListener('keydown',e=>{const t=e.target;if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||/^(TEXTAREA|INPUT|SELECT)$/.test(t.tagName)&&t.id!=='previewProgress')return;
 const slider=t.id==='previewProgress',free=t===document.body||t===document.documentElement||t.id==='space',k=KEYS[e.code]||e.key.toLowerCase();
 const menu={j:'journal',d:'destinations',m:'map',i:'route',f:'friends'}[k];if(menu){e.preventDefault();return tab(menu);}
 if(k==='v'){e.preventDefault();return explorerOpen?closeExplorer():openExplorer('map');}
 if(k==='p'){e.preventDefault();previewValue=null;return openExplorer('flight',true);}
 if(!explorerOpen)return;
 if(k==='escape'){e.preventDefault();closeExplorer();return;}
 if(!free&&!(slider&&k===' ')&&!(t.tagName==='BUTTON'&&k!==' '))return; // focused buttons keep Space/arrows; the slider handles its own arrows/Home/End
 if(k===' '){e.preventDefault();setPlaying(!previewStarted);}
 else if(k==='arrowleft'||k==='arrowright'){e.preventDefault();scrub((previewValue||0)+(k==='arrowleft'?-1:1)*(e.shiftKey?.1:.01));}
 else if(k==='home'){e.preventDefault();scrub(0);}else if(k==='end'){e.preventDefault();scrub(1);}
});
// Keep autoplay moving even if the 3D scene could not start (it normally drives Game.snapshot()).
(function playLoop(){if(previewStarted&&window.SceneStatus?.webgl!==true)Game.snapshot();requestAnimationFrame(playLoop);})();

window.Game={snapshot(){if(previewStarted){previewValue=Math.min(1,(performance.now()-previewStarted)/PLAY_MS);if(previewValue>=1)setPlaying(false);}if(explorerOpen)updateExplorer();
return {route:getRoute(),progress:viewProgress(),realProgress:progress(),preview:previewValue!==null,view:explorerOpen?viewMode:'flight',explorer:explorerOpen,destination:currentDestination(),phase:phase(),current:state.current};},open:tab,scrub,openExplorer,closeExplorer};
// ---- Export / import: diary + every side save (friends, 도감, wishes/fx, captain profile, visitors, v5 우리 집 home — home.js re-validates it with clean() on load). format 3; format 2 files still import. ----
const QA_SAVE=KEY.includes('qa'),EXTRA_SAVES={codex:QA_SAVE?'star-diary-codex-v1-qa':'star-diary-codex-v1',fx:QA_SAVE?'star-diary-fx-v1-qa':'star-diary-fx-v1',profile:QA_SAVE?'star-diary-profile-v1-qa':'star-diary-profile-v1',visitors:QA_SAVE?'star-diary-visitors-v1-qa':'star-diary-visitors-v1',home:QA_SAVE?'star-diary-home-v1-qa':'star-diary-home-v1'};
const PART_MAX=1.5e6,plainObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
$('exportBtn').onclick=()=>{const read=k=>{try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}};const data={app:'star-diary',format:3,exportedAt:new Date().toISOString(),diary:state,friends:read(FRIENDS_KEY)};for(const [part,k] of Object.entries(EXTRA_SAVES)){let v=read(k);if(part==='profile'&&plainObj(v)&&typeof window.Ships?.cleanProfile==='function')v=Ships.cleanProfile(v);if(plainObj(v))data[part]=v;}if(storageBroken){try{const raw=localStorage.getItem(KEY);if(raw)data.unreadableSave=raw;}catch(e){}}const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;const d=new Date();a.download=`별사이의일기-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('전체 기록을 파일로 내보냈어요. 안전한 곳에 보관하세요.');};
$('importBtn').onclick=()=>$('importFile').click();
let importLock=null;const rawSet=Storage.prototype.setItem,rawRemove=Storage.prototype.removeItem;
// while an import is being applied, other modules may not write the imported keys (their old in-memory saves would overwrite the file's data before reload)
Storage.prototype.setItem=function(k,v){if(importLock&&this===localStorage&&importLock.has(String(k)))return;return rawSet.call(this,k,v);};
Storage.prototype.removeItem=function(k){if(importLock&&this===localStorage&&importLock.has(String(k)))return;return rawRemove.call(this,k);};
$('importFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>5e6)return toast('파일이 너무 커요. 5MB 이하 기록 파일만 가져올 수 있어요.');let obj=null;try{obj=JSON.parse(await f.text());}catch(err){return toast('읽을 수 없는 파일이에요.');}
 const bundle=obj&&obj.app==='star-diary',s=sanitizeState(bundle?obj.diary:obj);if(!s)return toast('별 사이의 일기 기록 파일이 아니에요.');
 // side saves: each must be a plain object under the size limit (friends also needs version 1); each module re-validates fully on load
 const parts=[],skipped=[],NAMES={friends:'친구',codex:'관측 도감',fx:'소원·하늘 이벤트',profile:'선장 정보',visitors:'손님',home:'우리 집'};
 if(bundle)for(const [part,k] of [['friends',FRIENDS_KEY],...Object.entries(EXTRA_SAVES)]){if(obj[part]==null)continue;const v=obj[part];let txt='';try{txt=JSON.stringify(v);}catch(err){}
  if(!plainObj(v)||!txt||txt.length>PART_MAX||((part==='friends'||part==='home')&&v.version!==1))skipped.push(NAMES[part]);else parts.push({k,txt,part,v});}
 // the visitor save also lives inside the friends save (ext.visitors) and that copy wins on load: when the file's friends part is not used,
 // put the file's visitors into this device's friends save too (and drop the 'bound' marker), so the imported visitors really load
 const vp=parts.find(x=>x.part==='visitors');if(vp&&!parts.some(x=>x.part==='friends')){const vis={...vp.v};delete vis.bound;vp.txt=JSON.stringify(vis);
  let cur=null;try{cur=JSON.parse(localStorage.getItem(FRIENDS_KEY));}catch(err){cur=null;}
  if(plainObj(cur)&&cur.version===1){if(vp.txt.length<20000){const ext=plainObj(cur.ext)?cur.ext:{};parts.push({k:FRIENDS_KEY,txt:JSON.stringify({...cur,ext:{...ext,visitors:vis}}),part:'friends-ext',hidden:true});}else{parts.splice(parts.indexOf(vp),1);skipped.push(NAMES.visitors);}}}
 const shown=parts.filter(x=>!x.hidden).length;
 if(!confirm(`기록 ${s.history.length}개${s.current?'와 진행 중인 항해':''}${shown?`, 함께 저장된 ${shown}가지 기록(친구·도감 등)`:''}${shown?'을':'를'} 가져올까요?\n지금 이 기기의 기록은 따로 백업해 두고 바꿔요.${skipped.length?`\n(${skipped.join('·')} 기록은 형식이 맞지 않아 가져오지 않고 지금 것을 그대로 둬요.)`:''}`))return;
 const full='저장 공간이 부족해 백업을 만들 수 없어요. 먼저 기록을 내보낸 뒤 다시 시도해 주세요.';
 const keys=[KEY,...parts.map(x=>x.k)],old={};for(const k of keys){try{old[k]=localStorage.getItem(k);}catch(err){old[k]=null;}}
 const backups=[];try{for(const k of keys){const bk=`${k}-before-import`;rawSet.call(localStorage,bk,k===KEY?JSON.stringify(state):(old[k]??''));backups.push(bk);}}catch(err){return toast(full);}
 const restore=()=>{for(const k of keys){try{if(old[k]===null)rawRemove.call(localStorage,k);else rawSet.call(localStorage,k,old[k]);}catch(err){}}};
 // all-or-nothing: write every part; if any write fails, put the old values back and stop
 importLock=new Set(keys);const diaryTxt=JSON.stringify(s);
 try{for(const x of parts)rawSet.call(localStorage,x.k,x.txt);rawSet.call(localStorage,KEY,diaryTxt);}catch(err){restore();importLock=null;return toast('저장 공간이 부족해 가져오지 못했어요. 지금 기록은 그대로예요.');}
 state=s;storageBroken=false;$('saveStatus').textContent='✓ 이 브라우저에 저장됨';
 toast(skipped.length?`기록을 가져왔어요. (${skipped.join('·')}는 지금 것을 유지)`:'기록을 가져왔어요.');
 setTimeout(()=>{try{for(const x of parts)rawSet.call(localStorage,x.k,x.txt);rawSet.call(localStorage,KEY,diaryTxt);}catch(err){}location.reload();},600);};
if(storageBroken)$('saveStatus').textContent='저장 데이터 확인 필요 · 원본 보존 중';render();setInterval(tick,1000);

// Phone: fullscreen toggle (hidden when already running as an installed app)
(function(){const b=$('fullBtn');if(!b)return;const standalone=matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||navigator.standalone;if(standalone||!document.documentElement.requestFullscreen)b.hidden=true;
 b.onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{});};})();

if(recoveredSave)setTimeout(()=>toast('저장 데이터가 손상되어 새로 시작했어요. 원래 데이터는 이 기기에 따로 보관했어요.'),800);

// ---- Diary flags: every entry becomes a little flag planted where on the route it was written ----
// 바다 상점에서 산 깃발 색(선택 시)을 모든 기록 깃발에 적용
function flagHex(){try{const h=window.Visitors?.flagColor?.();return typeof h==='string'&&/^#[0-9a-f]{6}$/i.test(h)?h:null;}catch{return null;}}
const FLAG_COLORS=['#ff8fb1','#7fd8be','#b9a2ff','#ffc46b','#7fc4ff'];
function flagsOf(c){if(!c)return[];const span=Math.max(1,c.arrivesAt-c.startedAt);const f=c.entries.map((e,i)=>({p:Math.max(0,Math.min(1,(e.at-c.startedAt)/span)),at:e.at,text:e.text,kind:'entry',vid:c.id,n:i+1,color:flagHex()||FLAG_COLORS[i%FLAG_COLORS.length],dest:c.destination.name}));if(c.completed&&c.reflection)f.push({p:1,at:c.finishedAt||c.arrivesAt,text:c.reflection,kind:'final',vid:c.id,n:f.length+1,color:'#ffd96b',dest:c.destination.name});return f;}
Game.flags=()=>flagsOf(state.current);
Game.trail=()=>state.history.filter(h=>h.route&&h.id!==state.current?.id).slice(-12).map(h=>({route:h.route,flags:flagsOf(h),name:h.destination.name}));
let shownFlag=null;
function showFlag(f,x,y){if(!f)return;shownFlag=f;const card=$('flagCard');card.style.setProperty('--c',f.color);$('flagKind').textContent=f.kind==='final'?`⭐ ${f.dest} 탐사일지`:`🚩 ${f.n}번째 기록 · ${f.dest} 가는 길 ${Math.round(f.p*100)}% 지점`;$('flagDate').textContent=new Date(f.at).toLocaleString('ko-KR',{month:'long',day:'numeric',weekday:'short',hour:'numeric',minute:'2-digit'});const t=f.text.trim();$('flagText').textContent=t.length>180?t.slice(0,180)+'…':t;card.hidden=false;const w=card.offsetWidth,h=card.offsetHeight;card.style.left=Math.max(8,Math.min(innerWidth-w-8,x-w/2))+'px';card.style.top=Math.max(8,Math.min(innerHeight-h-8,y-h-14))+'px';}
Game.showFlag=showFlag;
$('flagClose').onclick=()=>{$('flagCard').hidden=true;};
$('flagOpen').onclick=()=>{$('flagCard').hidden=true;const f=shownFlag,c=state.current;if(c&&!c.completed&&(!f||f.vid===c.id)){tab('journal');return;}const i=f?state.history.findIndex(h=>h.id===f.vid):-1;if(i>=0)selectedMemory=i;tab('map');};
document.addEventListener('pointerdown',e=>{if(!$('flagCard').hidden&&!e.target.closest('#flagCard,.flag-pin'))$('flagCard').hidden=true;},true);
let flagKey='';
function renderFlagPins(){const c=state.current,fl=flagsOf(c),key=`${c?.id}-${fl.length}-${c?.completed}-${flagHex()||''}`;if(key===flagKey)return;flagKey=key;const track=$('progressTrack');track.querySelectorAll('.flag-pin').forEach(x=>x.remove());
 fl.slice(-60).forEach(f=>{const b=document.createElement('button');b.className='flag-pin'+(f.kind==='final'?' final':'');b.style.left=`${f.p*100}%`;b.style.setProperty('--c',f.color);b.setAttribute('aria-label',`${f.n}번째 기록 깃발`);b.addEventListener('click',e=>{e.stopPropagation();const r=b.getBoundingClientRect();showFlag(f,r.left+r.width/2,r.top);});track.appendChild(b);});}
// ---- Mini route map (tap to open the big map) ----
const mini=$('miniRoute'),mctx=mini.getContext('2d');/* top-down ecliptic view: route, past voyages, flags; orbits are drawn as context arcs */
function drawMiniRoute(){if(!mini.offsetParent)return;const dpr=Math.min(2,devicePixelRatio||1),W=mini.clientWidth,H=mini.clientHeight;if(mini.width!==W*dpr){mini.width=W*dpr;mini.height=H*dpr;}mctx.setTransform(dpr,0,0,dpr,0,0);mctx.clearRect(0,0,W,H);
 const r=getRoute(),p=progress(),solar=r.kind==='kepler'||r.kind==='geometric',trail=solar?Game.trail().filter(t=>t.route.kind==='kepler'||t.route.kind==='geometric'):[];
 const sets=[r.points,...trail.map(t=>t.route.points)],all=sets.flat();if(solar)all.push([0,0,0]);let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const q of all){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
 const pad=12,sc=Math.min((W-pad*2)/Math.max(1e-9,x1-x0),(H-pad*2)/Math.max(1e-9,y1-y0)),ox=(W-(x1-x0)*sc)/2,oy=(H-(y1-y0)*sc)/2,P=q=>[ox+(q[0]-x0)*sc,H-(oy+(q[1]-y0)*sc)];
 const path=(pts,from,to)=>{mctx.beginPath();const n=pts.length-1;for(let i=Math.floor(from*n);i<=Math.ceil(to*n);i++){const [x,y]=P(pts[Math.min(n,i)]);i===Math.floor(from*n)?mctx.moveTo(x,y):mctx.lineTo(x,y);}mctx.stroke();};
 if(solar){const [sx,sy]=P([0,0,0]);mctx.strokeStyle='#eadcc6';mctx.lineWidth=1;mctx.setLineDash([2,3]);for(const q of [r.points[0],r.points.at(-1)]){mctx.beginPath();mctx.arc(sx,sy,Math.hypot(q[0],q[1])*sc,0,7);mctx.stroke();}mctx.setLineDash([]);mctx.fillStyle='#ffcf6b';mctx.beginPath();mctx.arc(sx,sy,3.5,0,7);mctx.fill();}
 mctx.lineCap='round';mctx.lineWidth=2;mctx.strokeStyle='#c9b8ee';mctx.setLineDash([]);for(const t of trail){path(t.route.points,0,1);}
 mctx.setLineDash([3,4]);mctx.strokeStyle='#d8c6ad';path(r.points,p,1);mctx.setLineDash([]);mctx.lineWidth=3;mctx.strokeStyle='#5fc9a7';if(p>0)path(r.points,0,p);
 const dot=(q,c,rad)=>{const [x,y]=P(q);mctx.fillStyle=c;mctx.beginPath();mctx.arc(x,y,rad,0,7);mctx.fill();};
 const flag=(q,c)=>{const [x,y]=P(q);mctx.strokeStyle='#8a6d55';mctx.lineWidth=1.3;mctx.beginPath();mctx.moveTo(x,y);mctx.lineTo(x,y-11);mctx.stroke();mctx.fillStyle=c;mctx.beginPath();mctx.moveTo(x,y-11);mctx.lineTo(x+7,y-8.5);mctx.lineTo(x,y-6);mctx.fill();};
 for(const t of trail)for(const f of t.flags)flag(Astro.sample(t.route,f.p),f.color+'99');
 dot(r.points[0],'#7fc4ff',3.5);dot(r.points.at(-1),'#ff8fb1',4);for(const f of Game.flags())flag(Astro.sample(r,f.p),f.color);
 const [sx,sy]=P(Astro.sample(r,p));mctx.font='14px sans-serif';mctx.textAlign='center';mctx.textBaseline='middle';mctx.fillText('🚀',sx,sy);}
mini.addEventListener('click',()=>{previewValue=null;openExplorer('map');});
$('miniToggle').addEventListener('click',()=>{const t=document.querySelector('.telemetry');t.classList.toggle('show-mini');$('miniToggle').setAttribute('aria-pressed',t.classList.contains('show-mini'));drawMiniRoute();});
setInterval(()=>{renderFlagPins();drawMiniRoute();},1000);renderFlagPins();
addEventListener('visitors:cosmetics',()=>{flagKey='';renderFlagPins();drawMiniRoute();});setTimeout(drawMiniRoute,300);

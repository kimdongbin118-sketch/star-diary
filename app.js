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
 {id:'vega',name:'베가',place:'베가 · 항성 관측 지점',hours:28*24+6,color:'#9ebbb1',description:'조금 더 먼 곳으로. 다음 장은 천천히 써도 좋아요.'}
];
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
function toast(s){$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3200);}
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
function renderDestinations(){const locked=state.current&&!state.current.completed,origin=state.current?.destination.id||state.history.at(-1)?.destination.id||'earth';$('destinationList').innerHTML=destinations.map(d=>`<button class="destination" data-destination="${d.id}" ${locked||d.id===origin?'disabled':''}><span class="orb" style="background:${d.color}"></span><span><b>${d.name}</b><small>${d.place}</small><small>${d.description}</small><span class="duration">${d.id===origin?'현재 머무는 곳':`약 ${formatDuration(d.hours*HOUR)} →`}</span></span></button>`).join('')+(locked?'<p class="footnote">현재 항해의 탐사일지를 마무리하면 다음 목적지를 고를 수 있어요.</p>':'');document.querySelectorAll('[data-destination]').forEach(b=>b.onclick=()=>start(destinations.find(d=>d.id===b.dataset.destination)));}
function renderRouteInfo(){const r=getRoute(),p=progress(),kind={kepler:'JPL 위치 기반 · 태양 중력 모의 전이',stellar:'관측 좌표 기반 · 가상 성간 항로',geometric:'좌표 연결 · 기하학적 가상 항로',cislunar:'지구–달 근거리 · 평균 위치 기반 가상 항로',local:'현지 관측'}[r.kind];$('routeHeading').textContent=`${Astro.names[r.origin]} → ${Astro.names[r.target]}`;$('routeInfo').innerHTML=`<p class="muted">${kind}</p><div class="data-grid"><div><small>계산 기준일 (UTC)</small><b>${isoDay(r.epoch)}</b></div><div><small>모형 경로 길이</small><b>${Astro.distance(r.length)}</b></div><div><small>남은 모형 경로</small><b>${Astro.distance(Astro.remaining(r,p))}</b></div><div><small>${r.kind==='kepler'?'궤도 모형 속 시간':'좌표 기준'}</small><b>${r.kind==='kepler'?Math.round(r.days)+'일 → 게임 시간으로 축소':'J2000 · 시간/추진 모형 없음'}</b></div></div>`;}
function entriesHTML(entries){return entries.slice().reverse().map(e=>`<article class="entry"><time>${esc(date(e.at))}</time><p>${esc(e.text)}</p></article>`).join('');}
function renderJournal(){const c=state.current,p=phase();$('journalHeading').textContent=p==='ready'?'떠나기 전의 설렘':p==='sailing'?'오늘은 어떤 하루였나요?':p==='arrived'?'이번 여정은 어땠나요?':'한 편의 여행이 남았어요';$('journalIntro').textContent=p==='ready'?'목적지를 고르고 첫 항해를 시작해 보세요.':p==='sailing'?'특별한 일이 없어도 괜찮아요. 오늘의 작은 장면을 남겨 주세요.':p==='arrived'?'도착했어요. 마음이 준비될 때 일지를 마무리하세요. 여기서 얼마든 쉬어도 좋아요.':'기록은 별 지도에 보관했어요. 다음 출발은 당신이 정해요.';
if(!c){$('journalBody').innerHTML='<div class="empty">✧<p>아직 첫 항해가 시작되지 않았어요.<br>어떤 일주일을 우주에 남겨 볼까요?</p><button class="primary" id="chooseFirst">첫 목적지 고르기 →</button></div>';$('chooseFirst').onclick=()=>tab('destinations');return;}
$('journalBody').innerHTML=(c.completed?'<div class="arrival">✦ 탐사일지를 별 지도에 남겼어요.</div><button class="primary wide" id="nextBtn">다음 목적지 고르기 →</button>':`<label for="dailyNote">항해 중 일상 기록${p==='arrived'?' · 머무르는 동안에도 기록해요':''}</label><textarea id="dailyNote" maxlength="10000" placeholder="이번 주에 한 일, 오늘 본 풍경, 문득 떠오른 생각…">${esc(c.draft)}</textarea><div class="form-bottom"><span>작성 중인 내용도 자동 저장돼요</span><button id="addNote" class="primary">기록 남기기 +</button></div>`)+(p==='arrived'?`<div class="arrival">✦ ${esc(c.destination.name)} 도착 · ${date(c.arrivesAt)}<br>다음 항해는 자동으로 시작되지 않아요.</div><label for="reflection">이 별에 남길 탐사일지</label><textarea id="reflection" maxlength="20000" placeholder="이번 여정에서 기억하고 싶은 순간은 무엇인가요?">${esc(c.reflection)}</textarea><div class="form-bottom"><span>아래 기록들을 보며 돌아보세요</span><button id="finishBtn" class="primary">일지 마무리하기</button></div>`:'')+`<div class="entry-count">이 여정의 기록 · ${c.entries.length}개</div><div id="entries">${entriesHTML(c.entries)||'<p class="muted">아직 남긴 기록이 없어요.</p>'}</div>`;
if($('dailyNote')){$('dailyNote').oninput=e=>{c.draft=e.target.value;persist();};$('addNote').onclick=()=>{const text=c.draft.trim();if(!text)return toast('남기고 싶은 이야기를 적어 주세요.');c.entries.push({at:Date.now(),text});c.draft='';persist();renderJournal();toast('오늘의 이야기를 남겼어요.');};}
if($('reflection')){$('reflection').oninput=e=>{c.reflection=e.target.value;persist();};$('finishBtn').onclick=()=>{if(!c.reflection.trim())return toast('이 별에 남길 탐사일지를 적어 주세요.');if(c.draft.trim()){c.entries.push({at:Date.now(),text:c.draft.trim()});c.draft='';}c.completed=true;c.finishedAt=Date.now();state.history.push(JSON.parse(JSON.stringify(c)));persist();render();toast('이 별에 당신의 시간이 남았어요.');};}if($('nextBtn'))$('nextBtn').onclick=()=>tab('destinations');}
function renderMap(){$('memoryList').innerHTML=state.history.length?state.history.map((c,i)=>`<button class="memory-stop" data-memory="${i}">✦ ${esc(c.destination.name)} ${c.demo?'· 체험':''}<span>${date(c.startedAt)} → ${date(c.arrivesAt)} · 기록 ${c.entries.length}개</span></button>`).join(''):'<div class="empty">· · · ✧ · · ·<p>여정을 마무리하면<br>이곳에 당신만의 별자리가 생겨요.</p></div>';document.querySelectorAll('[data-memory]').forEach(b=>b.onclick=()=>{selectedMemory=Number(b.dataset.memory);renderMemory();});renderMemory();}
function renderMemory(){document.getElementById('starMap')?.remove();if(state.history.length){const recent=state.history.slice(-6),points=recent.map((c,i)=>({x:30+i*57,y:65+(i%2?30:-20),name:c.destination.name}));$('memoryList').insertAdjacentHTML('afterbegin',`<svg id="starMap" class="star-map" viewBox="0 0 360 140" role="img" aria-label="최근 여섯 번의 여정을 잇는 별자리"><path d="${points.map((p,i)=>`${i?'L':'M'}${p.x} ${p.y}`).join(' ')}"/>${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="4"/><text x="${p.x}" y="${p.y+19}" text-anchor="middle">${esc(p.name)}</text>`).join('')}</svg>`);}const c=state.history[selectedMemory];$('memoryDetail').innerHTML=c?`<h2>${esc(c.destination.name)}의 기억</h2><p class="footnote">${esc(c.destination.place)}</p><div class="arrival memory-text">${esc(c.reflection)}</div>${entriesHTML(c.entries)}`:'';}
function tick(){const c=state.current,p=phase(),d=currentDestination();if(p!==lastPhase){lastPhase=p;renderJournal();renderDestinations();}const r=getRoute();$('mission').textContent=`VOYAGE ${String(state.history.length+(c?.completed?0:1)).padStart(3,'0')}`;$('phase').textContent={ready:'출발 준비',sailing:c?.demo?'체험 항해 중':'항해 중',arrived:'도착 · 쉬어 가는 중',finished:'다음 여행 준비'}[p];$('destinationName').textContent=d.name;$('destinationLabel').textContent=c?`${Astro.names[r.origin]} → ${d.name} · ${d.place}`:'목적지를 골라 출발하세요';$('elapsed').textContent=c?`${Math.floor(Math.max(0,Math.min(Date.now(),c.arrivesAt)-c.startedAt)/DAY)+1}일째`:'출발 전';$('remaining').textContent=!c?'목적지 선택':p!=='sailing'?'도착 완료':c.demo?`${Math.max(0,Math.ceil((c.arrivesAt-Date.now())/1000))}초`:formatDuration(c.arrivesAt-Date.now());const pr=progress();$('progressBar').style.width=`${pr*100}%`;$('progressShip').style.left=`${pr*100}%`;$('progressPct').textContent=`${Math.floor(pr*100)}%`;$('routeCaption').textContent=c?`${shortDate(c.startedAt)} 출발 ▸ ${shortDate(c.arrivesAt)} 도착${p==='sailing'?' 예정':''}`:'🎯 목적지를 고르면 항해가 시작돼요';$('sourceHint').textContent=(r.kind==='kepler'?'JPL 천체 위치 기반 모의 궤도':'실제 천체 좌표 기반 가상 항로')+' · 거리/시간 축소';if(!$('route').hidden)renderRouteInfo();}
function render(){lastPhase='';tick();renderMap();}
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
const done=r.length-Astro.remaining(r,v);$('scanRemain').textContent=Astro.distance(Astro.remaining(r,v));$('scanDone').textContent=Astro.distance(done);
if(r.kind==='kepler'||r.kind==='geometric'){$('scanDateLabel').textContent='궤도 모형 날짜';$('scanDate').textContent=isoDay(r.epoch+v*r.days*DAY);}else{$('scanDateLabel').textContent='항로 종류';$('scanDate').textContent=r.kind==='cislunar'?'지구–달 근거리 항로':'성간 가상 항로';}}
$('overviewBtn').onclick=()=>explorerOpen?closeExplorer():openExplorer('map');
$('demoBtn').onclick=()=>{previewValue=null;openExplorer('flight',true);};
$('progressTrack').onclick=e=>{const b=e.currentTarget.getBoundingClientRect();previewValue=null;openExplorer('map');scrub((e.clientX-b.left)/b.width);};
$('previewProgress').oninput=e=>scrub(Number(e.target.value)/1000);
$('scanStart').onclick=()=>scrub(0);$('scanEnd').onclick=()=>scrub(1);$('scanNow').onclick=()=>scrub(progress());
$('scanPlay').onclick=()=>setPlaying(!previewStarted);
$('scanView').onclick=()=>setView(viewMode==='map'?'flight':'map');
$('previewExit').onclick=closeExplorer;
const KEYS={KeyJ:'j',KeyD:'d',KeyM:'m',KeyI:'i',KeyV:'v',KeyP:'p',KeyF:'f'};
addEventListener('keydown',e=>{const t=e.target;if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||$('flightPanel').open||/^(TEXTAREA|INPUT|SELECT)$/.test(t.tagName)&&t.id!=='previewProgress')return;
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
$('exportBtn').onclick=()=>{let friends=null;try{friends=JSON.parse(localStorage.getItem(FRIENDS_KEY));}catch(e){}const data={app:'star-diary',format:2,exportedAt:new Date().toISOString(),diary:state,friends};if(storageBroken){try{const raw=localStorage.getItem(KEY);if(raw)data.unreadableSave=raw;}catch(e){}}const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`별사이의일기-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('전체 기록을 파일로 내보냈어요. 안전한 곳에 보관하세요.');};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>5e6)return toast('파일이 너무 커요. 5MB 이하 기록 파일만 가져올 수 있어요.');let obj=null;try{obj=JSON.parse(await f.text());}catch(err){return toast('읽을 수 없는 파일이에요.');}
 const bundle=obj&&obj.app==='star-diary',s=sanitizeState(bundle?obj.diary:obj);if(!s)return toast('별 사이의 일기 기록 파일이 아니에요.');
 if(!confirm(`기록 ${s.history.length}개${s.current?'와 진행 중인 항해':''}를 가져올까요?\n지금 이 기기의 기록은 따로 백업해 두고 바꿔요.`))return;
 const full='저장 공간이 부족해 백업을 만들 수 없어요. 먼저 기록을 내보낸 뒤 다시 시도해 주세요.';try{localStorage.setItem(`${KEY}-before-import`,JSON.stringify(state));}catch(err){return toast(full);}
 if(bundle&&obj.friends&&typeof obj.friends==='object'&&!Array.isArray(obj.friends)){try{localStorage.setItem(`${FRIENDS_KEY}-before-import`,localStorage.getItem(FRIENDS_KEY)||'');}catch(err){return toast(full);}try{localStorage.setItem(FRIENDS_KEY,JSON.stringify(obj.friends));}catch(err){}}
 state=s;storageBroken=false;if(persist()){toast('기록을 가져왔어요.');setTimeout(()=>location.reload(),600);}};
if(storageBroken)$('saveStatus').textContent='저장 데이터 확인 필요 · 원본 보존 중';render();setInterval(tick,1000);

// Phone: fullscreen toggle (hidden when already running as an installed app)
(function(){const b=$('fullBtn');if(!b)return;const standalone=matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||navigator.standalone;if(standalone||!document.documentElement.requestFullscreen)b.hidden=true;
 b.onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{});};})();

if(recoveredSave)setTimeout(()=>toast('저장 데이터가 손상되어 새로 시작했어요. 원래 데이터는 이 기기에 따로 보관했어요.'),800);

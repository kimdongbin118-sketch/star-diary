/* 관측 도감 (v4). CONTRACT — other modules call only these:
   Codex.discover({cat,id,name,emoji?,fact?,source?,detail?}) -> true if newly recorded (also shows a small toast once)
   Codex.has(cat,id) -> bool ; Codex.list(cat?) -> entries ; Codex.open(cat?) opens the 도감 UI ; Codex.onChange(fn)
   cat ∈ 'planet','moon','smallbody','exoplanet','deepsky','star','event','friend'
   Save key: star-diary-codex-v1 (QA: star-diary-codex-v1-qa). Entries store only short strings; all rendering uses textContent.
   Extra (UI only): Codex.close(), Codex.isOpen(). Save also keeps `seen` (last time the book was opened) for the new-badge.
   ID conventions shown in the book: planet = destination ids (moon too), moon = SOLAR_DATA.moons keys, smallbody = SMALL_BODIES ids,
   exoplanet = '<system>' and '<system>-<letter>' ('<system>-B<letter>' for planets of a companion host such as 55 Cnc B),
   deepsky = DEEP_SKY messier/extras ids, star = alpha/sirius/vega + DEEP_SKY.namedStars ids (alphacen counts as alpha),
   event = 'shower-<ID>' (+ any other event id, shown once recorded), friend = Friends.cast ids + Visitors ids. */
(function(){
const CKEY=KEY.includes('qa')?'star-diary-codex-v1-qa':'star-diary-codex-v1';
const CATS=['planet','moon','smallbody','exoplanet','deepsky','star','event','friend'];
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const okT=t=>Number.isFinite(t)&&t>0&&t<8e15;
function clean(raw){const out={version:1,entries:{},seen:0};if(!raw||typeof raw!=='object'||!raw.entries||typeof raw.entries!=='object')return out;
 if(okT(raw.seen))out.seen=raw.seen;
 for(const [k,e] of Object.entries(raw.entries).slice(0,2000)){if(!e||typeof e!=='object'||!CATS.includes(e.cat))continue;const id=str(e.id,60);if(!id||k!==e.cat+':'+id)continue;
  out.entries[k]={cat:e.cat,id,name:str(e.name,60)||id,emoji:str(e.emoji,8),fact:str(e.fact,400),source:str(e.source,120),detail:str(e.detail,600),at:okT(e.at)?e.at:Date.now()};}
 return out;}
let data;try{data=clean(JSON.parse(localStorage.getItem(CKEY)||'null'));}catch{data=clean(null);}
const subs=[];
function saveOnly(){try{localStorage.setItem(CKEY,JSON.stringify(data));}catch{}}
function persistCodex(){saveOnly();for(const f of subs){try{f();}catch(e){console.error(e);}}}
const count=()=>Object.keys(data.entries).length;
function record(e,quiet,stamp){if(!e||!CATS.includes(e.cat)||!e.id)return false;const k=e.cat+':'+String(e.id).slice(0,60);if(data.entries[k])return false;
 const c=clean({entries:{[k]:{...e,id:String(e.id),at:Date.now()}}}).entries[k];if(!c)return false;data.entries[k]=c;persistCodex();
 if(quiet&&stamp&&count()%10===0)stampPop(count());// caller shows its own toast; the milestone stamp still pops
 if(!quiet){const n=count(),label=`${c.emoji?c.emoji+' ':''}${c.name}`;
  if(n%10===0){try{toast(`📖 ${label} 기록! · 도감 ${n}칸 달성 도장 쾅 🏅`);}catch{}stampPop(n);}
  else{try{toast(`📖 도감에 새로 기록: ${label}`);}catch{}}}
 return true;}
// discover(e,{quiet:true}): the caller already shows a toast (it can add ' · 📖 도감에 기록' when this returns true)
const discover=(e,o)=>{const q=!!(o&&o.quiet);return record(e,q,q);};
// same category rule as app.js discoverArrival (placeCat lives in app.js)
const STAR_DEST0=['alpha','sirius','vega'];
function placeCatOf(id){try{if(typeof placeCat==='function')return placeCat(id);}catch(e){}return STAR_DEST0.includes(id)?'star':id==='ceres'||id==='pluto'?'smallbody':'planet';}

/* ---------- catalogue of every possible entry (built lazily from bundled data) ---------- */
const TABS=[
 {key:'planet',cats:['planet','moon'],emoji:'🪐',label:'행성·달'},
 {key:'smallbody',cats:['smallbody'],emoji:'☄️',label:'작은 천체'},
 {key:'exoplanet',cats:['exoplanet'],emoji:'✨',label:'외계행성'},
 {key:'deepsky',cats:['deepsky'],emoji:'🌌',label:'성운·은하'},
 {key:'star',cats:['star'],emoji:'⭐',label:'별'},
 {key:'event',cats:['event'],emoji:'🌠',label:'하늘 이벤트'},
 {key:'friend',cats:['friend'],emoji:'🌟',label:'친구들'}];
const tabOf=cat=>TABS.find(t=>t.cats.includes(cat))||TABS[0];
const STAR_DEST=['alpha','sirius','vega'];
const TRANSITING_RV=['HD 209458 b','55 Cnc e'];// found by radial velocity but also seen transiting: true radius and mass
const PLANET_EMOJI={mercury:'☿️',venus:'🌕',earth:'🌍',mars:'🔴',jupiter:'🟠',saturn:'🪐',uranus:'🩵',neptune:'🔵',pluto:'🤍',ceres:'🪨',moon:'🌙'};
// same names and emoji as deepsky.js TYPE (sky card / pointer), so one object never has two icons
const DS_TYPE={'supernova-remnant':['초신성 잔해','💥'],globular:['구상성단','🍡'],open:['산개성단','✨'],emission:['발광 성운','🌸'],asterism:['별무리','🌌'],planetary:['행성상 성운','💍'],spiral:['나선은하','🌀'],elliptical:['타원은하','🥚'],double:['이중별','👯'],reflection:['반사 성운','💙'],irregular:['불규칙 은하','☁️'],lenticular:['렌즈형 은하','💿'],blackhole:['블랙홀','🕳️']};
const iyeyo=w=>{const c=String(w).charCodeAt(String(w).length-1)-0xac00;return c>=0&&c<11172&&c%28?'이에요':'예요';};
const SB_KIND={asteroid:['소행성','🪨'],dwarf:['왜행성','⚪'],kbo:['카이퍼대 천체','🧊'],comet:['혜성','☄️']};
const FRIEND_EMOJI={momo:'🧑‍🚀',tori:'🤖',pengpeng:'🐧',gureum:'🐋',mallang:'🫧',kongi:'🐰'};
const SPEC_COLOR={O:'#b5ccff',B:'#c4d6ff',A:'#e8eeff',F:'#fff7e6',G:'#ffeaa8',K:'#ffcf96',M:'#ffab86',D:'#e8eeff'};
const num=n=>Number(n).toLocaleString('ko-KR');
const SRC={planet:'NASA/JPL · NASA NSSDC',moon:'NASA/JPL · NASA NSSDC',smallbody:'JPL Small-Body Database',exoplanet:'NASA Exoplanet Archive',deepsky:'Wikipedia (CC BY-SA 4.0) · 메시에 목록',star:'HYG Database v4.1 · Wikipedia',event:'IMO 유성우 달력 · NASA GSFC',friend:'콩알호 친구 수첩 (이야기 속 친구)'};
let CAT=null;
function safe(fn){try{return fn()||[];}catch(e){console.warn('codex catalogue',e);return [];}}
function buildCatalogue(){const T={};for(const t of TABS)T[t.key]=[];
 const add=(tab,o)=>{o.keys=o.keys||[o.cat+':'+o.id];T[tab].push(o);};
 const moons=(window.SOLAR_DATA&&SOLAR_DATA.moons)||{},planets=(window.SOLAR_DATA&&SOLAR_DATA.planets)||{},named=(window.DEEP_SKY&&DEEP_SKY.namedStars)||[];
 const dests=safe(()=>destinations);
 const pname=id=>(dests.find(d=>d.id===id)||{}).name||(planets[id]||{}).nameKo||id;
 // planets & the Moon (destinations)
 for(const d of dests){if(placeCatOf(d.id)!=='planet')continue;const p=planets[d.id]||{},m=d.id==='moon'?moons.moon:null;
  const fact=m?m.factKo:(p.radiusKm?`반지름 약 ${num(Math.round(p.radiusKm))} km${Number.isFinite(p.rotationHours)?` · 한 번 자전하는 데 약 ${num(Math.abs(Math.round(p.rotationHours*10)/10))}시간${p.rotationHours<0?' (거꾸로 돌아요)':''}`:''}이에요.`:'');
  add('planet',{cat:'planet',id:d.id,keys:d.id==='moon'?['planet:moon','moon:moon']:null,name:d.name,emoji:PLANET_EMOJI[d.id]||'🪐',color:d.color,sub:d.place,fact,hint:'항해해서 도착하면 기록돼요'});}
 for(const [id,m] of Object.entries(moons)){if(id==='moon')continue;add('planet',{cat:'moon',id,name:m.nameKo,emoji:'🌑',color:m.color,sub:`${pname(m.parent)}의 위성`,fact:m.factKo,hint:`${pname(m.parent)} 가까이에서 찾아봐요`});}
 for(const id of ['ceres','pluto']){const d=dests.find(x=>x.id===id),p=planets[id]||{};if(!d)continue;
  add('smallbody',{cat:'smallbody',id,name:d.name,emoji:'⚪',color:d.color,sub:`왜행성 · ${d.place}`,fact:p.radiusKm?`반지름 약 ${num(Math.round(p.radiusKm))} km인 왜행성이에요.`:'',hint:'항해해서 도착하면 기록돼요'});}
 for(const b of safe(()=>window.SMALL_BODIES)){const k=SB_KIND[b.kind]||['작은 천체','🪨'];const dd=dests.find(x=>x.id===b.id);let nm=b.nameKo;try{if(dd&&typeof smallName==='function')nm=smallName(dd,b);}catch(e){}add('smallbody',{cat:'smallbody',id:b.id,name:nm,emoji:k[1],color:b.color,sub:`${k[0]} · ${b.nameEn||''}`,fact:b.factKo,extra:b.missions?`탐사: ${b.missions}`:'',hint:'우주에서 반짝이는 작은 천체를 눌러 보세요'});}
 for(const s of safe(()=>window.EXOPLANETS&&EXOPLANETS.systems)){const col=s.star&&s.star.colorHex;
  add('exoplanet',{cat:'exoplanet',id:s.id,name:s.nameKo,emoji:'⭐',color:col,sub:`행성계 · 약 ${num(s.distLy<10?Math.round(s.distLy*10)/10:Math.round(s.distLy))}광년`,fact:s.factKo,extra:s.star&&s.star.spectype?`중심별 분광형 ${s.star.spectype}`:'',hint:'외계행성계에 가까이 가면 기록돼요'});
  for(const p of s.planets||[]){const hostTag=p.host?String(p.host).trim().split(/\s+/).pop():'';const id=`${s.id}-${hostTag}${p.letter}`;
   // radial-velocity-only planets: the catalogue radius is a mass-radius estimate and the mass is a minimum (M·sin i)
   const rvOnly=/Radial/i.test(p.method||'')&&!TRANSITING_RV.includes(p.name),gas=(p.radiusEarth>6)||(p.look&&p.look.kind==='gas');
   const r2=x=>num(Math.round(x*100)/100);
   const bits=[rvOnly?(p.massEarth?`최소 무게가 지구의 약 ${r2(p.massEarth)}배 (크기는 아직 몰라요)`:''):p.radiusEarth?`지구의 약 ${r2(p.radiusEarth)}배 크기`:'',p.periodDays?`${p.periodDays<1?Math.round(p.periodDays*24)+'시간':num(Math.round(p.periodDays*10)/10)+'일'}마다 한 바퀴`:'',p.discYear?`${p.discYear}년 발견`:''].filter(Boolean).join(' · ');
   add('exoplanet',{cat:'exoplanet',id,name:p.name,emoji:p.habitableZone&&!gas?'🌏':'🪐',color:(p.look&&p.look.palette&&p.look.palette[0])||col,sub:`${s.nameKo}의 행성`,fact:bits?bits+'이에요.':'',extra:p.habitableZone?'생명가능지대(물이 액체일 수 있는 거리) 안을 돌아요. 물이 확인된 건 아니에요.'+(gas?' 가스 행성이라 단단한 땅은 없어요.':''):(gas?'가스 행성이라 단단한 땅은 없어요.':''),imagined:true,hint:`${s.nameKo}에 가 보면 만날 수 있어요`});}}
 for(const o of [...safe(()=>window.DEEP_SKY&&DEEP_SKY.messier),...safe(()=>window.DEEP_SKY&&DEEP_SKY.extras)]){const ds=safe(()=>window.DeepSky&&DeepSky.objects&&[DeepSky.objects.find(x=>x.id===String(o.id))])[0],k=ds&&ds.typeKo?[ds.typeKo,ds.emoji||'✨']:(DS_TYPE[o.type]||['천체','✨']);
  add('deepsky',{cat:'deepsky',id:o.id,name:o.nameKo,emoji:k[1],color:'#3b3f7a',sub:`${k[0]}${o.constellationKo?' · '+o.constellationKo:''}`,fact:o.factKo||`${o.constellationKo||'하늘'}에 있는 ${k[0]}${iyeyo(k[0])}.${o.distLy?` 약 ${num(o.distLy)}광년 떨어져 있어요.`:''}`,extra:[o.nameEn,o.mag!=null?`밝기 ${o.mag}등급`:''].filter(Boolean).join(' · '),sky:true,hint:'하늘에서 희미한 빛을 눌러 보세요'});}
 const starFact=id=>(named.find(s=>s.id===id)||{});
 for(const id of STAR_DEST){const d=dests.find(x=>x.id===id);if(!d)continue;const ns=starFact(id==='alpha'?'alphacen':id);
  add('star',{cat:'star',id,keys:id==='alpha'?['star:alpha','star:alphacen']:null,name:d.name,emoji:'⭐',color:d.color,sub:d.place,fact:ns.factKo||'',extra:ns.distLy?`약 ${num(ns.distLy)}광년`:'',sky:true,skyId:id==='alpha'?'alphacen':id,hint:'항해해서 도착하면 기록돼요'});}
 for(const s of named){if(STAR_DEST.includes(s.id)||s.id==='alphacen')continue;
  add('star',{cat:'star',id:s.id,name:s.nameKo,emoji:'⭐',color:SPEC_COLOR[String(s.spectral||'')[0]]||'#fff2c4',sub:`${s.nameEn||''}${s.spectral?' · '+s.spectral:''}`,fact:s.factKo,extra:[s.distLy?`약 ${num(s.distLy)}광년`:'',s.mag!=null?`밝기 ${s.mag}등급`:''].filter(Boolean).join(' · '),sky:true,hint:'하늘에서 밝은 별을 눌러 보세요'});}
 for(const m of safe(()=>window.SKY_CALENDAR&&SKY_CALENDAR.meteorShowers)){const pk=String(m.peak||'').split('-').map(Number);
  add('event',{cat:'event',id:'shower-'+m.id,name:m.nameKo,emoji:'🌠',color:m.colorHint||'#d8e6ff',sub:`유성우 · 절정 ${pk[0]}월 ${pk[1]}일쯤`,fact:m.factKo,extra:[m.parentKo?`어미 천체: ${m.parentKo}`:'',m.zhr?`많을 땐 한 시간에 약 ${m.zhr}개`:''].filter(Boolean).join(' · '),hint:`유성우가 오는 날을 기다려요 · ${pk[0]}월 ${pk[1]}일쯤`});}
 const cast=safe(()=>window.Friends&&Friends.cast&&Object.entries(Friends.cast));
 for(const [id,c] of cast)add('friend',{cat:'friend',id,name:c.name,emoji:FRIEND_EMOJI[id]||'🌟',color:c.color,sub:c.kind,fact:`${c.kind} ${c.name}${/[가-힣]/.test(c.name)&&((c.name.charCodeAt(c.name.length-1)-0xac00)%28)?'이에요':'예요'}. 사는 곳: ${c.home}`,hint:'언젠가 콩알호에 놀러 올 거예요'});
 const vis=safe(()=>window.Visitors&&(Array.isArray(Visitors.cast)?Visitors.cast:(typeof Visitors.list==='function'?Visitors.list():[])));
 for(const v of vis){if(!v||!v.id||T.friend.some(f=>f.id===v.id))continue;add('friend',{cat:'friend',id:String(v.id),name:String(v.name||v.id),emoji:'💫',color:'#ffe3f1',sub:String(v.kind||'손님'),fact:'',hint:'가끔 찾아오는 손님이에요'});}
 return T;}
function catalogue(){if(!CAT){CAT=buildCatalogue();}return CAT;}
const tileHas=o=>o.keys.some(k=>data.entries[k]);
const tileEntry=o=>{for(const k of o.keys)if(data.entries[k])return data.entries[k];return null;};
function tabTiles(tab){const base=catalogue()[tab.key];const known=new Set(base.flatMap(o=>o.keys));
 const extra=Object.values(data.entries).filter(e=>tab.cats.includes(e.cat)&&!known.has(e.cat+':'+e.id)).sort((a,b)=>a.at-b.at)
  .map(e=>({cat:e.cat,id:e.id,keys:[e.cat+':'+e.id],name:e.name,emoji:e.emoji||tab.emoji,color:null,sub:'',fact:'',hint:''}));
 return base.concat(extra);}

/* ---------- silent sync with what the game already knows (arrivals, friends met) ---------- */
// older v4 builds filed stars/comets/exoplanet systems under 'planet:<id>': move them (once) to their real category, nothing is lost
function migrate(){let ch=false;for(const [k,e] of Object.entries(data.entries)){if(e.cat!=='planet')continue;const cat=placeCatOf(e.id);if(cat==='planet')continue;
  const nk=cat+':'+e.id;if(!data.entries[nk])data.entries[nk]={...e,cat};delete data.entries[k];ch=true;}if(ch)saveOnly();}
function sync(quiet){migrate();let n=0;const go=e=>{if(record(e,quiet))n++;};
 try{const done=[...(state.history||[])];const c=state.current;if(c&&!c.demo&&c.arrivesAt<=Date.now())done.push(c);
  for(const v of done){if(!v||v.demo||!v.destination)continue;const d=v.destination;if(!d.id)continue;const cat=placeCatOf(d.id);
   go({cat,id:d.id,name:d.name,emoji:cat==='star'?'⭐':cat==='exoplanet'?'✨':cat==='smallbody'?(d.id==='halley'||d.id==='chury'?'☄️':'⚪'):(PLANET_EMOJI[d.id]||'🪐')});}}catch(e){}
 try{const met=window.Friends&&Friends.save&&Friends.save.met,cast=window.Friends&&Friends.cast;if(met&&cast)for(const id of Object.keys(met))if(cast[id])go({cat:'friend',id,name:cast[id].name,emoji:FRIEND_EMOJI[id]||'🌟'});}catch(e){}
 try{if(window.Visitors&&typeof Visitors.list==='function')for(const v of Visitors.list())if(v&&v.met&&v.id)go({cat:'friend',id:String(v.id),name:String(v.name||v.id),emoji:'💫'});}catch(e){}
 return n;}

/* ---------- UI ---------- */
const $c=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let dlg,curTab='planet',opener=null,lastTile=null,seenAtOpen=0,stampTimer=0;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const fmtDate=t=>{try{return new Date(t).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'});}catch{return '';}};
function totals(){let have=0,all=0;const per={};for(const t of TABS){const tiles=tabTiles(t);const h=tiles.filter(tileHas).length;per[t.key]=[h,tiles.length];have+=h;all+=tiles.length;}return{have,all,per};}
function updateBadge(){const dot=$c('codexDot'),btn=$c('codexBtn');if(!dot||!btn)return;const fresh=Object.values(data.entries).some(e=>e.at>data.seen);dot.hidden=!fresh;btn.setAttribute('aria-label',fresh?'관측 도감 열기 (새 기록 있음)':'관측 도감 열기');}
function stampPop(n){const s=$c('codexStamp');if(!s)return;s.textContent=String(n);s.hidden=false;s.classList.remove('go');void s.offsetWidth;s.classList.add('go');clearTimeout(stampTimer);stampTimer=setTimeout(()=>{s.hidden=true;s.classList.remove('go');},reduced.matches?2200:2600);}
function disc(o,big){const d=el('span','codex-disc'+(big?' big':''));if(o.color&&/^#[0-9a-f]{3,8}$/i.test(o.color))d.style.setProperty('--c',o.color);d.append(el('b',null,o.emoji||'✦'));return d;}
function renderHead(){const t=totals();$c('codexProgress').textContent=`${t.have} / ${t.all} 기록`;$c('codexBar').style.width=(t.all?Math.round(t.have/t.all*1000)/10:0)+'%';
 const st=$c('codexStamps');st.textContent='';const earned=Math.floor(count()/10);
 if(!earned){st.append(el('small',null,'10칸 모을 때마다 도장을 찍어 드려요'));}
 else{for(let i=1;i<=Math.min(earned,12);i++){const s=el('span','codex-mini-stamp',String(i*10));s.title=`${i*10}칸 달성 도장`;st.append(s);}if(earned>12)st.append(el('small',null,`+${earned-12}`));}
 const tabs=$c('codexTabs');tabs.textContent='';
 for(const tb of TABS){const [h,a]=t.per[tb.key];const b=el('button','codex-tab');b.type='button';b.id='codexTab-'+tb.key;b.setAttribute('role','tab');b.dataset.tab=tb.key;
  const on=tb.key===curTab;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;b.setAttribute('aria-label',`${tb.label} ${h}개 기록, 전체 ${a}개`);
  const fresh=Object.values(data.entries).some(e=>tb.cats.includes(e.cat)&&e.at>seenAtOpen);
  b.append(el('b',null,tb.emoji),el('span','lbl',tb.label),el('small',null,`${h}/${a}`));if(fresh)b.append(el('i','codex-new-dot'));tabs.append(b);}
 $c('codexBody').setAttribute('aria-labelledby','codexTab-'+curTab);}
const LEAD={planet:'항해로 찾아간 행성과 달이 여기에 모여요.',smallbody:'소행성·왜행성·혜성 같은 작은 이웃들이에요.',exoplanet:'다른 별을 도는 행성들이에요. 모습은 상상도예요.',deepsky:'멀고 희미한 성운과 은하, 성단이에요.',star:'이름 있는 밝은 별들이에요.',event:'진짜 날짜에 맞춰 찾아오는 하늘 이벤트예요.',friend:'우주에서 만난 친구들과 손님이에요.'};
function renderGrid(){const tab=TABS.find(t=>t.key===curTab)||TABS[0];$c('codexLead').textContent=LEAD[tab.key]||'';
 const g=$c('codexGrid');g.textContent='';const frag=document.createDocumentFragment();
 for(const o of tabTiles(tab)){const e=tileEntry(o),li=el('div','codex-cell');li.setAttribute('role','listitem');
  const b=el('button','codex-tile'+(e?'':' unknown'));b.type='button';
  if(e){b.append(disc(o),el('span','nm',e.name||o.name),el('small',null,fmtDate(e.at)));if(e.at>seenAtOpen){b.classList.add('fresh');b.append(el('i','codex-ribbon','NEW'));}b.setAttribute('aria-label',`${e.name||o.name}, ${fmtDate(e.at)} 기록`);}
  else{b.append(disc({emoji:'?'}),el('span','nm','???'),el('small',null,'아직 몰라요'));b.setAttribute('aria-label','아직 기록하지 않은 칸. 힌트 보기');}
  b.addEventListener('click',()=>{lastTile=b;showDetail(o);});li.append(b);frag.append(li);}
 g.append(frag);}
function showDetail(o){const e=tileEntry(o),box=$c('codexDetail');box.textContent='';
 const back=el('button','codex-back','← 목록으로');back.type='button';back.addEventListener('click',hideDetail);
 const card=el('div','codex-card'+(e?'':' unknown'));
 if(!e){card.append(disc({emoji:'?'},true));const h=el('h3',null,'아직 모르는 칸이에요');h.id='codexDName';card.append(h,el('p','codex-hint','💡 '+(o.hint||'우주 어딘가에서 기다리고 있어요')));}
 else{card.append(disc(o,true));const h=el('h3',null,e.name||o.name);h.id='codexDName';card.append(h);
  if(o.sub)card.append(el('p','codex-sub',o.sub));
  // exoplanets and meteor showers: the catalogue fact (the shower's parent/rate/peak are already in the sub and extra lines)
  const fact=((o.cat==='exoplanet'||String(o.id).startsWith('shower-'))&&o.fact)?o.fact:(e.fact||o.fact);if(fact)card.append(el('p','codex-fact',fact));
  const extra=e.detail||o.extra;if(extra)card.append(el('p','codex-extra',extra));
  if(o.imagined)card.append(el('p','codex-tag','🎨 행성의 모습은 상상도예요 (표면은 관측되지 않았어요)'));
  if(o.cat==='friend')card.append(el('p','codex-tag','💌 이야기 속 친구예요'));
  const meta=el('dl','codex-meta');const row=(k,v)=>{if(!v)return;meta.append(el('dt',null,k),el('dd',null,v));};
  row('기록한 날',fmtDate(e.at));row('출처',e.source||SRC[o.cat]||'');card.append(meta);
  if(o.sky&&(o.cat==='deepsky'||o.cat==='star')&&window.DeepSky&&typeof DeepSky.focus==='function'){const f=el('button','codex-find','🔭 하늘에서 찾아보기');f.type='button';
   f.addEventListener('click',()=>{const id=o.skyId||o.id;close();document.querySelectorAll('dialog[open]').forEach(d=>{try{d.close();}catch{}});try{DeepSky.focus(id);}catch(err){console.warn(err);}});card.append(f);}}
 box.append(back,card);box.hidden=false;$c('codexBody').hidden=true;box.setAttribute('aria-labelledby','codexDName');back.focus();}
function hideDetail(){const box=$c('codexDetail');if(box.hidden)return;box.hidden=true;box.textContent='';$c('codexBody').hidden=false;if(lastTile&&lastTile.isConnected)lastTile.focus();}
function selectTab(key,focus){if(!TABS.some(t=>t.key===key))key='planet';curTab=key;hideDetail();renderHead();renderGrid();$c('codexBody').scrollTop=0;if(focus){const b=$c('codexTab-'+key);if(b)b.focus();}}
function open(cat){dlg=dlg||$c('codexDialog');if(!dlg)return;sync(true);
 if(typeof cat==='string'&&cat)curTab=tabOf(cat).key;
 seenAtOpen=data.seen;data.seen=Date.now();saveOnly();updateBadge();
 opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
 selectTab(curTab,false);if(!dlg.open){try{dlg.showModal();}catch{dlg.setAttribute('open','');}}
 const b=$c('codexTab-'+curTab);if(b)b.focus();}
function close(){dlg=dlg||$c('codexDialog');if(dlg&&dlg.open)dlg.close();}
function wire(){dlg=$c('codexDialog');const btn=$c('codexBtn');if(!dlg)return;
 if(btn)btn.addEventListener('click',()=>open());
 $c('codexClose').addEventListener('click',close);
 // Escape in a card goes back to the list via keydown, so no close request is spent (Chrome only honours a few cancel preventions);
 // the cancel handler stays as the fallback for the Android back gesture
 dlg.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!ev.isComposing&&!$c('codexDetail').hidden){ev.preventDefault();ev.stopPropagation();hideDetail();}});
 dlg.addEventListener('cancel',ev=>{if(!$c('codexDetail').hidden){ev.preventDefault();hideDetail();}});
 dlg.addEventListener('close',()=>{hideDetail();data.seen=Date.now();saveOnly();updateBadge();const o=opener;opener=null;if(o&&o.isConnected)try{o.focus();}catch{}});
 dlg.addEventListener('click',ev=>{if(ev.target===dlg)close();});// tap on the backdrop
 const tabs=$c('codexTabs');
 tabs.addEventListener('click',ev=>{const b=ev.target.closest('.codex-tab');if(b)selectTab(b.dataset.tab,true);});
 tabs.addEventListener('keydown',ev=>{const i=TABS.findIndex(t=>t.key===curTab);let j=-1;
  if(ev.key==='ArrowRight')j=(i+1)%TABS.length;else if(ev.key==='ArrowLeft')j=(i+TABS.length-1)%TABS.length;else if(ev.key==='Home')j=0;else if(ev.key==='End')j=TABS.length-1;
  if(j>=0){ev.preventDefault();selectTab(TABS[j].key,true);}});
 subs.push(()=>{updateBadge();if(dlg.open&&$c('codexDetail').hidden){renderHead();renderGrid();}});
 // other modules (friends, visitors) register after this file: build the catalogue and sync once everything loaded
 const late=()=>{CAT=null;sync(true);updateBadge();};
 if(document.readyState==='complete')setTimeout(late,0);else addEventListener('load',()=>setTimeout(late,0),{once:true});
 // gentle check for arrivals / new friends (cheap, paused while hidden); discover() dedupes if another module already recorded it
 setInterval(()=>{if(!document.hidden&&!(dlg&&dlg.open))sync(false);},20000);
 updateBadge();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire,{once:true});else wire();

window.Codex={CATS,discover,has:(cat,id)=>!!data.entries[cat+':'+id],list:cat=>Object.values(data.entries).filter(e=>!cat||e.cat===cat).sort((a,b)=>a.at-b.at),open,close,isOpen:()=>!!(dlg&&dlg.open),onChange:f=>subs.push(f),get key(){return CKEY;}};
})();

/* 관측 도감 (v4). CONTRACT — other modules call only these:
   Codex.discover({cat,id,name,emoji?,fact?,source?,detail?}) -> true if newly recorded (also shows a small toast once)
   Codex.has(cat,id) -> bool ; Codex.list(cat?) -> entries ; Codex.open(cat?) opens the 도감 UI ; Codex.onChange(fn)
   cat ∈ 'planet','moon','smallbody','exoplanet','deepsky','star','event','friend','lore'
   lore (📜 이야기 tab, data = window.SPACE_LORE): 'const-<constellation id>' (recorded from the sky story card),
   'legend-<legend id>' (unlocked by Codex.lore.touch(linkTo), by visiting a linked destination, on real dates such as 칠석,
   or one per new day of play). Trivia (깨알 상식) is not an entry: 2 + days played + diary entries of them are open.
   Codex.lore = { constellations, legends, legendsFor(linkId) -> legends linked to it, touch(linkId) -> newly unlocked legends
                  (quiet: the caller says so), tip() -> today's 깨알 상식 or null, randomTrivia(exceptId) }
   Save key: star-diary-codex-v1 (QA: star-diary-codex-v1-qa). Entries store only short strings; all rendering uses textContent.
   Extra (UI only): Codex.close(), Codex.isOpen(). Save also keeps `seen` (last time the book was opened) for the new-badge.
   ID conventions shown in the book: planet = destination ids (moon too), moon = SOLAR_DATA.moons keys, smallbody = SMALL_BODIES ids,
   exoplanet = '<system>' and '<system>-<letter>' ('<system>-B<letter>' for planets of a companion host such as 55 Cnc B),
   deepsky = DEEP_SKY messier/extras ids, star = alpha/sirius/vega + DEEP_SKY.namedStars ids (alphacen counts as alpha),
   event = 'shower-<ID>' (+ any other event id, shown once recorded), friend = Friends.cast ids + Visitors ids. */
(function(){
const CKEY=KEY.includes('qa')?'star-diary-codex-v1-qa':'star-diary-codex-v1';
const CATS=['planet','moon','smallbody','exoplanet','deepsky','star','event','friend','lore'];
const LORE=window.SPACE_LORE&&typeof window.SPACE_LORE==='object'?window.SPACE_LORE:{};
const okStr=v=>typeof v==='string'&&v.length>0;
const LCONS=Array.isArray(LORE.constellations)?LORE.constellations.filter(c=>c&&okStr(c.id)&&okStr(c.nameKo)):[];
const LLEG=Array.isArray(LORE.legends)?LORE.legends.filter(l=>l&&okStr(l.id)&&okStr(l.titleKo)&&okStr(l.textKo)):[];
const LTRIV=Array.isArray(LORE.trivia)?LORE.trivia.filter(t=>t&&okStr(t.id)&&okStr(t.textKo)):[];
function fnv(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
/* trivia opens in a fixed shuffled order, so the first days mix topics */
const TORDER=LTRIV.slice().sort((a,b)=>fnv('tv'+a.id)-fnv('tv'+b.id));
const ymdOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
function cleanLore(r){const o={days:0,lastDay:'',tipDay:'',tipOf:'',tip:'',arr:-1};if(!r||typeof r!=='object')return o;
 if(Number.isInteger(r.days)&&r.days>=0&&r.days<1e6)o.days=r.days;for(const k of ['lastDay','tipDay','tipOf'])if(ymdOk(r[k]))o[k]=r[k];
 if(typeof r.tip==='string'&&LTRIV.some(t=>t.id===r.tip))o.tip=r.tip;if(Number.isInteger(r.arr)&&r.arr>=-1&&r.arr<1e6)o.arr=r.arr;return o;}
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const okT=t=>Number.isFinite(t)&&t>0&&t<8e15;
function clean(raw){const out={version:1,entries:{},seen:0,lore:cleanLore(null)};if(!raw||typeof raw!=='object'||!raw.entries||typeof raw.entries!=='object')return out;
 if(okT(raw.seen))out.seen=raw.seen;out.lore=cleanLore(raw.lore);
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
 {key:'friend',cats:['friend'],emoji:'🌟',label:'친구들'},
 {key:'lore',cats:['lore'],emoji:'📜',label:'이야기'}];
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
const SRC={planet:'NASA/JPL · NASA NSSDC',moon:'NASA/JPL · NASA NSSDC',smallbody:'JPL Small-Body Database',exoplanet:'NASA Exoplanet Archive',deepsky:'Wikipedia (CC BY-SA 4.0) · 메시에 목록',star:'HYG Database v4.1 · Wikipedia',event:'IMO 유성우 달력 · NASA GSFC',friend:'콩알호 친구 수첩 (이야기 속 친구)',lore:'별 사이의 일기 이야기 수첩 · 신화는 공공 영역 (assets/SOURCES-lore.md)'};
const SEASON={봄:['🌸','#ffd3e4'],여름:['🌻','#fff0a8'],가을:['🍁','#ffd2ad'],겨울:['❄️','#d4e6ff']};
const seasonOf=s=>{s=String(s||'');for(const k of Object.keys(SEASON))if(s.startsWith(k))return SEASON[k];return['⭐','#e6ddff'];};
const LINK_NAME={Moon:'달',Sun:'해',Venus:'금성',MilkyWay:'은하수',M45:'플레이아데스성단 (M45)'};
const DEST_LINK={moon:'Moon',venus:'Venus',mercury:'Sun'};// visiting these destinations opens the legends linked to them
const conName=id=>((LCONS.find(c=>c.id===id)||{}).nameKo||'').replace(/\s*\(.*?\)\s*/g,'');
function legendHint(l){const t=l.linkTo,cn=conName(t);
 if(l.id==='chilseok')return '음력 7월 7일 칠석 무렵에 찾아와요 (아니면 어느 날 문득)';
 const how=cn?`하늘에서 ${cn}를 눌러 도감에 기록해 보세요`:t==='Moon'?'달에 다녀오면 들을 수 있어요':t==='Venus'?'금성에 다녀오면 들을 수 있어요':t==='Sun'?'해와 가장 가까운 수성에 다녀오면 들을 수 있어요':t==='M45'?'하늘에서 플레이아데스(M45)를 눌러 보세요':t==='MilkyWay'?'백조자리나 은하수 한가운데(궁수자리 A*)를 눌러 보세요':'우주 어딘가에서 기다리고 있어요';
 return how+' · 날마다 한 편씩 저절로 찾아오기도 해요';}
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
 for(const c of LCONS){const se=seasonOf(c.season);add('lore',{cat:'lore',id:'const-'+c.id,group:'const',lore:c,name:c.nameKo,emoji:se[0],color:se[1],sub:[c.nameLatin,c.season].filter(okStr).join(' · '),fact:str(c.myth,1200),hint:`하늘에서 ${c.nameKo}의 별자리 선을 눌러 보세요${okStr(c.findKo)?' · '+c.findKo:''}`});}
 for(const l of LLEG)add('lore',{cat:'lore',id:'legend-'+l.id,group:'legend',legend:l,name:l.titleKo,emoji:'📜',color:'#ffe9c2',sub:str(l.region,60),fact:str(l.textKo,1500),hint:legendHint(l)});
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
function sync(quiet){migrate();loreDaily();let n=0;const go=e=>{if(record(e,quiet))n++;};
 try{const done=[...(state.history||[])];const c=state.current;if(c&&!c.demo&&c.arrivesAt<=Date.now())done.push(c);
  for(const v of done){if(!v||v.demo||!v.destination)continue;const d=v.destination;if(!d.id)continue;const cat=placeCatOf(d.id);
   go({cat,id:d.id,name:d.name,emoji:cat==='star'?'⭐':cat==='exoplanet'?'✨':cat==='smallbody'?(d.id==='halley'||d.id==='chury'?'☄️':'⚪'):(PLANET_EMOJI[d.id]||'🪐')});
   if(DEST_LINK[d.id])touch(DEST_LINK[d.id]);}
  loreArrivals(done.filter(v=>v&&!v.demo&&v.destination).length);}catch(e){}
 try{const met=window.Friends&&Friends.save&&Friends.save.met,cast=window.Friends&&Friends.cast;if(met&&cast)for(const id of Object.keys(met))if(cast[id])go({cat:'friend',id,name:cast[id].name,emoji:FRIEND_EMOJI[id]||'🌟'});}catch(e){}
 try{if(window.Visitors&&typeof Visitors.list==='function')for(const v of Visitors.list())if(v&&v.met&&v.id)go({cat:'friend',id:String(v.id),name:String(v.name||v.id),emoji:'💫'});}catch(e){}
 return n;}

/* ---------- 📜 이야기: legends, daily unlocks, 깨알 상식 ---------- */
function todayYmd(){try{if(window.SKY_CALENDAR&&typeof SKY_CALENDAR.kstYmd==='function'){const k=SKY_CALENDAR.kstYmd(Date.now());if(ymdOk(k))return k;}}catch(e){}
 const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
const ymdNum=s=>{const p=s.split('-').map(Number);return Math.round(Date.UTC(p[0],p[1]-1,p[2])/864e5);};
function unlockLegend(id){const l=LLEG.find(x=>x.id===id);if(!l)return false;return record({cat:'lore',id:'legend-'+l.id,name:l.titleKo,emoji:'📜',fact:str(l.textKo,400),source:SRC.lore},true,true);}
// opens every legend linked to linkId (a constellation id, 'M45', 'MilkyWay', 'Moon', ...); returns the newly opened ones
function touch(link){link=String(link||'');const got=[];if(!link)return got;for(const l of LLEG)if(l.linkTo===link&&unlockLegend(l.id))got.push(l);return got;}
// real dates (KST): 칠석 = lunar 7/7 = 추석(lunar 8/15) − 38 days (±1 for the month length), plus 추석·설날
function dateLegends(day){const out=[];let hol=[];try{hol=SKY_CALENDAR.seasonal.lunarHolidays||[];}catch(e){}const n=ymdNum(day);let label='';
 for(const h of hol){if(!h)continue;if(ymdOk(h.chuseok)){const k=n-ymdNum(h.chuseok);if(k>=-39&&k<=-37){out.push('chilseok','gyeonu-jiknyeo','tanabata');label='🎋 칠석 무렵이에요';}if(k===0){out.push('moon-rabbit');label='🌕 추석이에요';}}
  if(ymdOk(h.seollal)&&n===ymdNum(h.seollal)){out.push('sun-moon-siblings');label='🧧 설날이에요';}}
 return{ids:out.filter(id=>LLEG.some(l=>l.id===id)),label};}
function loreDaily(){if(!LLEG.length&&!LTRIV.length)return;const day=todayYmd();if(data.lore.lastDay===day)return;
 data.lore.lastDay=day;data.lore.days++;saveOnly();
 const dl=dateLegends(day),fresh=[];for(const id of dl.ids)if(unlockLegend(id))fresh.push(id);
 if(fresh.length){const l=LLEG.find(x=>x.id===fresh[0]);setTimeout(()=>{try{toast(`${dl.label} · 📜 '${l.titleKo}' 이야기가 도감에 찾아왔어요`,{key:'lore-day'});}catch(e){}},2500);}
 else{const next=LLEG.find(l=>!data.entries['lore:legend-'+l.id]);if(next)unlockLegend(next.id);}}// one quiet legend per new day of play (the 📖 dot shows it)
function diaryCount(){try{let n=0;for(const v of state.history||[])n+=(v.entries||[]).length;const c=state.current;if(c&&!c.completed)n+=(c.entries||[]).length;return n;}catch(e){return 0;}}
function triviaOpen(){return TORDER.slice(0,Math.min(TORDER.length,2+data.lore.days+diaryCount()));}
// today's tip = the newest opened trivia, fixed for the day once picked
function tip(){const open=triviaOpen();if(!open.length)return null;const day=todayYmd();
 if(data.lore.tipOf!==day||!open.some(t=>t.id===data.lore.tip)){data.lore.tipOf=day;data.lore.tip=open[open.length-1].id;saveOnly();}
 return open.find(t=>t.id===data.lore.tip)||null;}
function randomTrivia(except){const open=triviaOpen();if(!open.length)return null;if(open.length===1)return open[0];let t;do{t=open[Math.floor(Math.random()*open.length)];}while(t.id===except);return t;}
// at most one 오늘의 깨알 상식 a day: on a new arrival (toast) or in the open 도감 (a line, no toast)
function markTipShown(){data.lore.tipDay=todayYmd();saveOnly();}
function loreArrivals(n){if(data.lore.arr<0||n<data.lore.arr){data.lore.arr=n;saveOnly();return;}if(n===data.lore.arr)return;data.lore.arr=n;saveOnly();
 if(data.lore.tipDay===todayYmd())return;const t=tip();if(!t)return;markTipShown();setTimeout(()=>{try{toast(`💡 오늘의 깨알 상식 · ${t.textKo}`,{key:'lore-tip'});}catch(e){}},4000);}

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
const LEAD={planet:'항해로 찾아간 행성과 달이 여기에 모여요.',smallbody:'소행성·왜행성·혜성 같은 작은 이웃들이에요.',exoplanet:'다른 별을 도는 행성들이에요. 모습은 상상도예요.',deepsky:'멀고 희미한 성운과 은하, 성단이에요.',star:'이름 있는 밝은 별들이에요.',event:'진짜 날짜에 맞춰 찾아오는 하늘 이벤트예요.',friend:'우주에서 만난 친구들과 손님이에요.',lore:'하늘에서 별자리 선을 눌러 기록하고, 옛이야기와 깨알 상식을 모아요.'};
const GROUP={const:'⭐ 별자리',legend:'📜 전설과 옛이야기'};
let shownTrivia='';
function renderLoreBox(show){let box=$c('codexLore');if(!box){box=el('div','codex-lore');box.id='codexLore';const g=$c('codexGrid');g.parentNode.insertBefore(box,g);}
 box.hidden=!show;if(!show)return;box.textContent='';const open=triviaOpen();
 const head=el('div','codex-lore-head');head.append(el('b',null,'💡 깨알 상식'),el('small',null,`${open.length} / ${LTRIV.length} · 일기를 쓰거나 날마다 하나씩 늘어나요`));box.append(head);
 let t=open.find(x=>x.id===shownTrivia)||tip();if(!t){box.append(el('p','codex-lore-text','아직 모은 상식이 없어요.'));return;}shownTrivia=t.id;
 const txt=el('p','codex-lore-text',t.textKo);txt.setAttribute('aria-live','polite');const meta=el('small','codex-lore-src',[t.cat,t.src?'출처: '+t.src:''].filter(okStr).join(' · '));box.append(txt,meta);
 if(open.length>1){const b=el('button','codex-lore-more','🎲 다른 상식');b.type='button';b.addEventListener('click',()=>{const n=randomTrivia(shownTrivia);if(!n)return;shownTrivia=n.id;txt.textContent=n.textKo;meta.textContent=[n.cat,n.src?'출처: '+n.src:''].filter(okStr).join(' · ');});box.append(b);}}
function renderTip(){let line=$c('codexTip');if(!line){line=el('button','codex-tip');line.type='button';line.id='codexTip';const st=$c('codexStamps');st.parentNode.insertBefore(line,st.nextSibling);line.addEventListener('click',()=>selectTab('lore',true));}
 const t=tip();line.hidden=!t;if(!t)return;line.textContent='';line.append(el('b',null,'💡 오늘의 깨알 상식'),el('span',null,t.textKo));line.setAttribute('aria-label','오늘의 깨알 상식: '+t.textKo+' (이야기 탭 열기)');}
function renderGrid(){const tab=TABS.find(t=>t.key===curTab)||TABS[0];$c('codexLead').textContent=LEAD[tab.key]||'';
 renderLoreBox(tab.key==='lore');
 const g=$c('codexGrid');g.textContent='';const frag=document.createDocumentFragment();const tiles=tabTiles(tab);let grp='';
 for(const o of tiles){if(o.group&&o.group!==grp){grp=o.group;const all=tiles.filter(x=>x.group===grp),h=el('div','codex-group');h.setAttribute('role','listitem');h.append(el('b',null,GROUP[grp]||''),el('small',null,`${all.filter(tileHas).length} / ${all.length}`));frag.append(h);}
  const e=tileEntry(o),li=el('div','codex-cell');li.setAttribute('role','listitem');
  const b=el('button','codex-tile'+(e?'':' unknown'));b.type='button';
  if(e){b.append(disc(o),el('span','nm',e.name||o.name),el('small',null,fmtDate(e.at)));if(e.at>seenAtOpen){b.classList.add('fresh');b.append(el('i','codex-ribbon','NEW'));}b.setAttribute('aria-label',`${e.name||o.name}, ${fmtDate(e.at)} 기록`);}
  else{b.append(disc({emoji:'?'}),el('span','nm','???'),el('small',null,'아직 몰라요'));b.setAttribute('aria-label','아직 기록하지 않은 칸. 힌트 보기');}
  b.addEventListener('click',()=>{lastTile=b;showDetail(o);});li.append(b);frag.append(li);}
 g.append(frag);}
function loreTile(id){return(catalogue().lore||[]).find(t=>t.id===id)||null;}
function loreSec(card,label,text){if(!okStr(text))return;const d=el('div','codex-lore-sec');d.append(el('h4',null,label),el('p',null,text));card.append(d);}
function loreCard(o,card){const c=o.lore,l=o.legend,go=id=>{const t=loreTile(id);if(t)showDetail(t);};
 const skyBtn=(label,fn)=>{const f=el('button','codex-find',label);f.type='button';f.addEventListener('click',()=>{close();document.querySelectorAll('dialog[open]').forEach(d=>{try{d.close();}catch{}});try{fn();}catch(err){console.warn(err);}});card.append(f);};
 if(c){loreSec(card,'🌟 신화',c.myth);loreSec(card,'📜 역사',c.history);loreSec(card,'🏮 동양의 하늘에서는',c.eastern);
  if(Array.isArray(c.stars))loreSec(card,'✨ 밝은 별',c.stars.filter(okStr).join(' · '));loreSec(card,'🧭 찾는 법',c.findKo);
  const rel=LLEG.filter(x=>x.linkTo===c.id);if(rel.length){const d=el('div','codex-lore-sec');d.append(el('h4',null,'📖 관련 이야기'));const row=el('div','codex-lore-links');
   for(const x of rel){if(data.entries['lore:legend-'+x.id]){const b=el('button','codex-lore-link','📜 '+x.titleKo);b.type='button';b.addEventListener('click',()=>go('legend-'+x.id));row.append(b);}else row.append(el('span','codex-lore-link locked','📜 아직 못 들은 이야기'));}
   d.append(row);card.append(d);}
  if(window.DeepSky&&typeof DeepSky.focusConstellation==='function')skyBtn('🔭 하늘에서 찾아보기',()=>DeepSky.focusConstellation(c.id));}
 else if(l){card.append(el('p','codex-fact codex-lore-story',l.textKo));const t=l.linkTo,cn=conName(t);
  if(cn){const known=!!data.entries['lore:const-'+t],d=el('div','codex-lore-sec');d.append(el('h4',null,'🔗 이어진 별자리'));
   if(known){const b=el('button','codex-lore-link','⭐ '+cn);b.type='button';b.addEventListener('click',()=>go('const-'+t));d.append(b);}else d.append(el('p',null,`${cn} (하늘에서 눌러 기록하면 자세히 볼 수 있어요)`));card.append(d);
   if(window.DeepSky&&typeof DeepSky.focusConstellation==='function')skyBtn('🔭 하늘에서 찾아보기',()=>DeepSky.focusConstellation(t));}
  else if(LINK_NAME[t]){loreSec(card,'🔗 이어진 곳',LINK_NAME[t]);if(t==='M45'&&window.DeepSky&&typeof DeepSky.focus==='function')skyBtn('🔭 하늘에서 찾아보기',()=>DeepSky.focus('M45'));}}}
function showDetail(o){const e=tileEntry(o),box=$c('codexDetail');box.textContent='';
 const back=el('button','codex-back','← 목록으로');back.type='button';back.addEventListener('click',hideDetail);
 const card=el('div','codex-card'+(e?'':' unknown')+(o.cat==='lore'?' codex-lore-card':''));
 if(!e){card.append(disc({emoji:'?'},true));const h=el('h3',null,'아직 모르는 칸이에요');h.id='codexDName';card.append(h,el('p','codex-hint','💡 '+(o.hint||'우주 어딘가에서 기다리고 있어요')));}
 else{card.append(disc(o,true));const h=el('h3',null,e.name||o.name);h.id='codexDName';card.append(h);
  if(o.sub)card.append(el('p','codex-sub',o.sub));
  if(o.cat==='lore'){loreCard(o,card);const meta=el('dl','codex-meta');meta.append(el('dt',null,'기록한 날'),el('dd',null,fmtDate(e.at)),el('dt',null,'출처'),el('dd',null,SRC.lore));card.append(meta);box.append(back,card);box.hidden=false;$c('codexBody').hidden=true;box.setAttribute('aria-labelledby','codexDName');box.scrollTop=0;back.focus();return;}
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
 renderTip();if(tip())markTipShown();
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

window.Codex={CATS,discover,lore:{constellations:LCONS,legends:LLEG,legendsFor:id=>LLEG.filter(l=>l.linkTo===String(id)),touch,tip,randomTrivia,isLegendOpen:id=>!!data.entries['lore:legend-'+id]},has:(cat,id)=>!!data.entries[cat+':'+id],list:cat=>Object.values(data.entries).filter(e=>!cat||e.cat===cat).sort((a,b)=>a.at-b.at),open,close,isOpen:()=>!!(dlg&&dlg.open),onChange:f=>subs.push(f),get key(){return CKEY;}};
})();

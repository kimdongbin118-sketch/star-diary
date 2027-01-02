/* 심우주 하늘 (v4) — 은하수 띠, 메시에/특별 천체, 이름난 별, 별자리 선.
   CONTRACT — window.DeepSky = {
     objects            : [{id,kind:'deepsky'|'star',type,nameKo,emoji,typeKo,constellationKo,distLy,mag,factKo,...}]
     focus(id) -> bool  : highlights the object for 6 s (pulsing ring + edge pointer when off screen)
     setConstellations(v): true = always bright lines + names, false = never, null = auto (very faint in flight,
                          brighter when zoomed in or on the route map; names only then)
     open(id) -> bool   : shows the fact card for an object (centre of screen)
     hitTest(x,y,touch) -> bool : would a tap at client (x,y) open a card (taps with e.flagHit/e.sfxHit never do)
     constellations     : [{id,nameKo}] stick figures drawn (SPACE_LORE.constellations, else DEEP_SKY.constellationLines)
     focusConstellation(id) -> bool : lights the figure for 6 s (+ edge pointer when off screen)
     openConstellation(id) -> bool  : shows its story card (myth, history, eastern sky, stars, linked legends, 📖 record button)
   }
   Tapping near a figure's line or star opens its story card (in plain flight only a tap right on one of its stars); a deep-sky object / named star wins when it is the nearer hit,
   and the planet, moons and ship in front block a figure tap. Recording uses Codex.discover({cat:'lore',id:'const-<id>'})
   (cat 'event' if the codex has no 'lore' category) and Codex.lore.touch(<id>) for the linked legends.
   Positions: J2000 RA/Dec -> equatorial unit vector -> ecliptic (obliquity 23.43928°, Astro.eqToEcl)
   -> scene axes (x, z, -y), the same mapping scene.js uses for the HYG star field. The holder group follows
   the star field's rotation (derived from two far catalogue stars), so every object sits on the real sky.
   Art is original and drawn in canvas; shapes are cute 연출, positions are real. All text goes in via textContent. */
(function(){
'use strict';
const S=window.Space,D=window.DEEP_SKY,A=window.Astro;
if(!S||!S.T||!D||!A){window.DeepSky={objects:[],focus:()=>false,setConstellations(){},open:()=>false};return;}
const T=S.T,R_OBJ=1800,R_MW=1950,RAD=Math.PI/180;
const reducedMQ=matchMedia('(prefers-reduced-motion: reduce)');let reduced=reducedMQ.matches;
try{reducedMQ.addEventListener('change',e=>{reduced=e.matches;});}catch(_){}
const vec=a=>new T.Vector3(a[0],a[2],-a[1]);
function dirOf(ra,dec){const c=Math.cos(dec*RAD);return vec(A.eqToEcl([c*Math.cos(ra*RAD),c*Math.sin(ra*RAD),Math.sin(dec*RAD)])).normalize();}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0)/4294967295;}

/* ---------- Korean labels ---------- */
const TYPE={spiral:['나선은하','🌀',0],elliptical:['타원은하','🥚',1],lenticular:['렌즈형 은하','💿',2],irregular:['불규칙 은하','☁️',3],emission:['발광 성운','🌸',4],reflection:['반사 성운','💙',5],planetary:['행성상 성운','💍',6],'supernova-remnant':['초신성 잔해','💥',7],globular:['구상성단','🍡',8],open:['산개성단','✨',9],asterism:['별무리','🌌',10],double:['이중별','👯',11],blackhole:['블랙홀','🕳️',12]};
const FALLBACK={spiral:'소용돌이 팔에서 새 별이 태어나는 은하예요.',elliptical:'나이 든 별이 많은 둥글둥글한 은하예요.',lenticular:'원반은 있지만 나선팔은 거의 없는 은하예요.',irregular:'정해진 모양 없이 자유로운 은하예요.',emission:'뜨거운 어린 별빛을 받아 가스가 스스로 빛나는 구름이에요.',reflection:'근처 별빛을 먼지가 반사해서 푸르게 보이는 구름이에요.',planetary:'태양 같은 별이 마지막에 벗어 던진 가스 껍질이에요.','supernova-remnant':'커다란 별이 폭발하고 남은 가스 실타래예요.',globular:'수십만 개의 별이 공처럼 모인 아주 오래된 성단이에요.',open:'같은 구름에서 함께 태어난 젊은 별 친구들이에요.',asterism:'우연히 가까이 보이는 별들의 모임이에요.',double:'별 두 개가 나란히 보여요.',blackhole:'빛조차 빠져나오지 못하는 천체예요.'};
const STAR_KIND={variable:'변광성','red-supergiant':'적색 초거성','blue-supergiant':'청색 초거성','white-dwarf-companion':'백색왜성 짝꿍이 있는 별',giant:'거성','main-sequence':'주계열성',binary:'쌍성','red-dwarf':'적색왜성'};
/* Well-known host constellations of the named stars (the data file has none for stars). */
const STAR_CON={polaris:'작은곰자리',betelgeuse:'오리온자리',rigel:'오리온자리',sirius:'큰개자리',canopus:'용골자리',arcturus:'목동자리',vega:'거문고자리',capella:'마차부자리',aldebaran:'황소자리',antares:'전갈자리',spica:'처녀자리',altair:'독수리자리',deneb:'백조자리',fomalhaut:'남쪽물고기자리',regulus:'사자자리',procyon:'작은개자리',pollux:'쌍둥이자리',achernar:'에리다누스자리',mira:'고래자리',algol:'페르세우스자리',proxima:'센타우루스자리',alphacen:'센타우루스자리',barnard:'뱀주인자리',etacar:'용골자리'};
function starTint(sp){const c=(sp||'').trim().charAt(0).toUpperCase();return{O:'#a9c4ff',B:'#b8ceff',A:'#e4ecff',F:'#fff6e0',G:'#ffe6b0',K:'#ffc98f',M:'#ff9f80'}[c]||'#fff0dc';}
function starEmoji(k){return k==='red-supergiant'||k==='red-dwarf'?'🔴':k==='blue-supergiant'?'🔵':k==='variable'?'💫':k==='binary'||k==='white-dwarf-companion'?'👯':'⭐';}
function fmtLy(n){if(!Number.isFinite(n)||n<=0)return'알 수 없어요';const t=x=>(Math.round(x*10)/10).toLocaleString('ko-KR');
 if(n>=1e8)return'약 '+t(n/1e8)+'억 광년';if(n>=1e4){const m=n/1e4;return'약 '+(m>=100?Math.round(m).toLocaleString('ko-KR'):t(m))+'만 광년';}
 if(n<10)return'약 '+t(n)+'광년';return'약 '+Math.round(n).toLocaleString('ko-KR')+'광년';}

/* ---------- Object list ---------- */
const objects=[];
for(const o of [].concat(D.messier||[],D.extras||[])){const ty=TYPE[o.type]||TYPE.open;if(!Number.isFinite(o.ra)||!Number.isFinite(o.dec))continue;
 const magellan=o.id==='LMC'||o.id==='SMC';
 const base={spiral:16,elliptical:13,lenticular:13,irregular:15,emission:18,reflection:15,planetary:12,'supernova-remnant':14,globular:12,open:14,asterism:16,double:9,blackhole:14}[o.type]||13;
 const sizeF=Math.max(.8,Math.min(1.8,1+.22*Math.log2(Math.max(1,o.sizeArcmin||1)/10))),magF=Math.max(.85,Math.min(1.35,1+(7-(Number.isFinite(o.mag)?o.mag:8))*.04));
 objects.push({id:String(o.id),kind:'deepsky',type:o.type,typeKo:ty[0],emoji:ty[1],cell:magellan?14:ty[2],nameKo:o.nameKo||o.id,nameEn:o.nameEn||'',constellationKo:o.constellationKo||'',distLy:o.distLy,mag:Number.isFinite(o.mag)?o.mag:null,sizeArcmin:o.sizeArcmin||0,factKo:o.factKo||'',note:o.note||'',
  dir:dirOf(o.ra,o.dec),size:Math.min(50,1.2*base*sizeF*magF),spin:/spiral|irregular|lenticular/.test(o.type)?1:0,famous:!!o.factKo&&!/^M\d/.test(o.nameKo||''),score:0,tier:1});}
/* default tier: the brightest/biggest ~40 (Pillars stay hidden until zoom: it shares M16's centre). */
for(const o of objects)o.score=(o.mag??7)-1.3*Math.log10(1+o.sizeArcmin)-(o.famous?1.6:0)-(o.id==='SGRA'?3:0)+(o.id==='PILLARS'?99:0);
[...objects].sort((a,b)=>a.score-b.score).slice(0,40).forEach(o=>o.tier=0);
const firstStar=objects.length;
for(const s of D.namedStars||[]){if(!Number.isFinite(s.ra)||!Number.isFinite(s.dec))continue;
 objects.push({id:String(s.id),kind:'star',type:s.kind||'star',typeKo:STAR_KIND[s.kind]||'별',emoji:starEmoji(s.kind),cell:13,nameKo:s.nameKo||s.id,nameEn:s.nameEn||'',constellationKo:STAR_CON[s.id]||'',distLy:s.distLy,mag:Number.isFinite(s.mag)?s.mag:null,magRange:s.magRange||'',spectral:s.spectral||'',factKo:s.factKo||'',note:s.note||'',
  dir:dirOf(s.ra,s.dec),size:Math.max(10,Math.min(20,13+(1.5-(Number.isFinite(s.mag)?s.mag:4))*2)),spin:0,tier:0,tint:starTint(s.spectral),catIdx:-1});}
const byId=new Map(objects.map((o,i)=>[o.id.toLowerCase(),i]));

/* ---------- Texture atlas (4×4 cells of 128 px, original art) ---------- */
function makeAtlas(){const C=128,cv=document.createElement('canvas');cv.width=cv.height=C*4;const g=cv.getContext('2d');const INK='rgba(59,43,79,.6)';
 const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647;})();
 const glow=(x,y,r,col,a=1)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=a;g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalAlpha=1;};
 const dot=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
 const sparkle=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?r*.28:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();};
 const puff=(pts,fill,ink=true)=>{g.beginPath();for(const [x,y,r] of pts){g.moveTo(x+r,y);g.arc(x,y,r,0,7);}g.fillStyle=fill;g.fill();if(ink){g.save();g.globalCompositeOperation='destination-over';g.lineWidth=5;g.strokeStyle=INK;g.stroke();g.restore();}};
 const cell=(i,fn)=>{g.save();g.translate((i%4)*C+64,Math.floor(i/4)*C+64);g.beginPath();g.rect(-62,-62,124,124);g.clip();fn();g.restore();};
 cell(0,()=>{glow(0,0,54,'rgba(200,180,255,.55)');g.lineCap='round';for(const k of [0,Math.PI]){for(const [w,col] of [[15,INK],[11,'#c9b6ff'],[5,'#fff0fa']]){g.lineWidth=w;g.strokeStyle=col;g.beginPath();for(let a=0;a<3.4;a+=.1){const r=9+a*12;g.lineTo(Math.cos(a+k)*r,Math.sin(a+k)*r*.92);}g.stroke();}}
  for(let i=0;i<14;i++){const a=rnd()*7,r=14+rnd()*34;dot(Math.cos(a)*r,Math.sin(a)*r,1.3+rnd()*1.4,rnd()<.5?'#ffd3ec':'#e6f0ff');}glow(0,0,20,'#fff6dc');dot(0,0,7,'#fffaf0');});
 cell(1,()=>{g.scale(1,.68);glow(0,0,56,'rgba(255,214,170,.5)');g.lineWidth=4;g.strokeStyle=INK;g.beginPath();g.arc(0,0,40,0,7);g.stroke();const gr=g.createRadialGradient(0,0,0,0,0,40);gr.addColorStop(0,'#fffaf0');gr.addColorStop(.45,'#ffe2b8');gr.addColorStop(1,'rgba(255,200,160,.55)');g.fillStyle=gr;g.beginPath();g.arc(0,0,38,0,7);g.fill();});
 cell(2,()=>{glow(0,0,54,'rgba(210,200,255,.45)');g.save();g.scale(1,.25);g.lineWidth=5;g.strokeStyle=INK;g.beginPath();g.arc(0,0,50,0,7);g.stroke();g.fillStyle='#d8ccff';g.fill();g.restore();g.save();g.scale(1,.75);g.lineWidth=4;g.strokeStyle=INK;g.beginPath();g.arc(0,0,15,0,7);g.stroke();g.fillStyle='#fff3dc';g.fill();g.restore();dot(-4,-3,3,'#fff');});
 cell(3,()=>{glow(0,0,54,'rgba(170,215,255,.45)');puff([[-14,-6,20],[10,-12,16],[16,10,18],[-6,14,14]],'rgba(186,220,255,.92)');for(let i=0;i<10;i++)dot(-30+rnd()*60,-26+rnd()*52,1.2+rnd()*1.6,rnd()<.5?'#ffd6f0':'#ffffff');dot(4,0,5,'#fffaf0');});
 cell(4,()=>{glow(0,0,58,'rgba(255,150,200,.5)');puff([[-22,4,20],[0,-12,24],[22,2,19],[2,14,20],[-10,-18,13]],'#ffaed3');puff([[-8,0,11],[10,-4,10],[2,8,9]],'rgba(255,232,242,.95)',false);sparkle(-18,-20,8,'#fff');sparkle(22,-16,5,'#fff');dot(6,2,3,'#fff');});
 cell(5,()=>{glow(0,0,58,'rgba(140,190,255,.55)');puff([[-16,8,22],[10,-6,24],[20,16,16],[-4,-20,14]],'rgba(150,200,255,.75)');glow(4,0,22,'rgba(235,245,255,.9)');sparkle(4,0,13,'#ffffff');});
 cell(6,()=>{glow(0,0,50,'rgba(130,240,220,.45)');g.lineWidth=17;g.strokeStyle=INK;g.beginPath();g.arc(0,0,30,0,7);g.stroke();g.lineWidth=12;g.strokeStyle='#8be8d0';g.stroke();g.lineWidth=3;g.strokeStyle='#e6fff7';g.beginPath();g.arc(-2,-2,30,3.6,5.2);g.stroke();g.lineWidth=3;g.strokeStyle=INK;g.beginPath();g.arc(0,0,7,0,7);g.stroke();dot(0,0,6,'#ffffff');});
 cell(7,()=>{glow(0,0,54,'rgba(255,170,140,.45)');g.lineCap='round';for(let i=0;i<9;i++){const a=i/9*Math.PI*2+rnd()*.3;g.strokeStyle=i%2?'#ffb08a':'#ff9fc8';g.lineWidth=4;g.beginPath();g.moveTo(Math.cos(a)*10,Math.sin(a)*8);g.quadraticCurveTo(Math.cos(a+.5)*36,Math.sin(a+.5)*30,Math.cos(a+.2)*46,Math.sin(a+.2)*38);g.stroke();}g.lineWidth=3;g.strokeStyle=INK;g.beginPath();g.ellipse(0,0,46,38,0,0,7);g.stroke();sparkle(0,0,9,'#e8f4ff');});
 cell(8,()=>{glow(0,0,52,'rgba(255,230,170,.55)');for(let i=0;i<170;i++){const r=Math.pow(rnd(),1.8)*42,a=rnd()*7;dot(Math.cos(a)*r,Math.sin(a)*r,1+rnd()*1.3,rnd()<.3?'#ffd59a':'#fff8e8');}glow(0,0,16,'#fffbe8');});
 cell(9,()=>{glow(0,0,48,'rgba(170,210,255,.3)');const P=[[-26,-18,11],[14,-26,8],[28,4,10],[-6,6,13],[-30,18,7],[10,26,9],[34,-22,6],[-14,-34,6],[22,34,5]];for(const [x,y,r] of P){glow(x,y,r*1.8,'rgba(210,230,255,.5)');sparkle(x,y,r,'#eef6ff');}});
 cell(10,()=>{glow(0,0,56,'rgba(220,200,255,.35)');for(let i=0;i<120;i++){const x=(rnd()-.5)*100,y=(rnd()-.5)*44+x*.25;dot(x,y,.8+rnd()*1.2,rnd()<.4?'#ffe9c8':'#f1ecff');}sparkle(-10,0,7,'#fff');sparkle(18,8,5,'#fff');});
 cell(11,()=>{glow(-12,0,24,'rgba(255,240,200,.5)');glow(14,2,20,'rgba(200,220,255,.5)');sparkle(-12,0,16,'#fff4dc');sparkle(14,2,12,'#e4eeff');});
 cell(12,()=>{glow(0,0,58,'rgba(255,160,90,.35)');g.lineWidth=16;g.strokeStyle='#ffb36b';g.beginPath();g.arc(0,0,28,0,7);g.stroke();g.lineWidth=8;g.strokeStyle='#ffe2a8';g.beginPath();g.arc(0,0,28,2.2,4.6);g.stroke();dot(0,0,20,'#1a1230');g.lineWidth=3;g.strokeStyle=INK;g.beginPath();g.arc(0,0,37,0,7);g.stroke();});
 cell(13,()=>{glow(0,0,60,'rgba(255,255,255,.5)');g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.75)';g.beginPath();g.arc(0,0,40,0,7);g.stroke();g.lineWidth=1.5;g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.arc(0,0,50,0,7);g.stroke();glow(0,0,14,'#ffffff');});
 cell(14,()=>{glow(0,0,58,'rgba(200,210,255,.4)');puff([[-24,6,18],[-4,-6,22],[18,-2,20],[30,10,12],[4,14,16]],'rgba(214,220,255,.85)');for(let i=0;i<26;i++)dot(-40+rnd()*80,-22+rnd()*40,1+rnd()*1.4,rnd()<.4?'#ffc8e6':'#ffffff');sparkle(-6,0,6,'#fff');});
 const tx=new T.CanvasTexture(cv);tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;return tx;}

/* ---------- Holder: follows the star field orientation ---------- */
const holder=new T.Group();holder.name='deepsky';S.scene.add(holder);
const catalog=window.STAR_CATALOG||[];
const skyObj=S.scene.children.find(o=>o.isPoints&&o.geometry&&o.geometry.attributes.size&&o.geometry.attributes.position.count===catalog.length&&catalog.length>0)||null;
const catDir=i=>vec(A.eqToEcl(catalog[i].slice(0,3))).normalize();
let ref1=-1,ref2=-1;
if(skyObj){const far=[];for(let i=0;i<catalog.length;i++){const d=Math.hypot(catalog[i][0],catalog[i][1],catalog[i][2]);if(d>300&&d<50000&&catalog[i][3]<5)far.push(i);}
 if(far.length>1){ref1=far[0];const a=catDir(ref1);let best=0;for(const i of far){const c=a.clone().cross(catDir(i)).length();if(c>best){best=c;ref2=i;}}}}
const refA1=ref1>=0?catDir(ref1):null,refA2=ref2>=0?catDir(ref2):null;
/* match named stars to their catalogue point so their halo follows the same parallax as the star field */
if(skyObj)for(let k=firstStar;k<objects.length;k++){const o=objects[k];let best=Math.cos(.35*RAD),bi=-1;for(let i=0;i<catalog.length;i++){if(o.mag!=null&&Math.abs(catalog[i][3]-o.mag)>1.6)continue;const c=catDir(i).dot(o.dir);if(c>best){best=c;bi=i;}}o.catIdx=bi;}
const skyRot=new T.Quaternion(),skyRotInv=new T.Quaternion(),_m1=new T.Matrix4(),_m2=new T.Matrix4(),_x=new T.Vector3(),_y=new T.Vector3(),_z=new T.Vector3(),_bx=new T.Vector3(),_by=new T.Vector3(),_bz=new T.Vector3(),_b1=new T.Vector3(),_b2=new T.Vector3(),_v=new T.Vector3(),_w=new T.Vector3();
let skyVer=-1;
function frameOf(a1,a2,x,y,z,m){x.copy(a1);z.copy(a1).cross(a2).normalize();y.copy(z).cross(x);return m.makeBasis(x,y,z);}

/* ---------- Milky Way band (baked once in galactic coords onto the band mesh's own UVs) ----------
   u = galactic longitude l (0..360°), v = latitude b (−40..+40°). The mesh is rotated so its local axes are
   (−x → galactic centre, +y → north galactic pole, +z → l=90°), so SphereGeometry's own uv equals (l/360, b) and
   the fragment shader is a single texture fetch (no per-pixel trig, no discard). Only |b|<40° is drawn. */
function bakeMilkyWay(){const W=512,H=128,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),img=g.createImageData(W,H),d=img.data;
 const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
 const sm=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
 function vn(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=sm(x-X),fy=sm(y-Y),fz=sm(z-Z);
  return lerp(lerp(lerp(h3(X,Y,Z),h3(X+1,Y,Z),fx),lerp(h3(X,Y+1,Z),h3(X+1,Y+1,Z),fx),fy),lerp(lerp(h3(X,Y,Z+1),h3(X+1,Y,Z+1),fx),lerp(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),fx),fy),fz);}
 for(let j=0;j<H;j++){const b=40-(j+.5)/H*80;for(let i=0;i<W;i++){const l0=(i+.5)/W*360,l=l0>180?l0-360:l0,lr=l*RAD,br=b*RAD,px=Math.cos(br)*Math.cos(lr),py=Math.cos(br)*Math.sin(lr),pz=Math.sin(br);
  const n=vn(px*6+3,py*6+5,pz*6+7)*.55+vn(px*15,py*15,pz*15)*.3+vn(px*34,py*34,pz*34)*.15;
  const cen=Math.exp(-((l/38)**2)),w=4.5+6.5*cen+1.2*Math.sin(lr*3);
  const band=Math.exp(-((b/w)**2))*(.38+.62*cen),halo=Math.exp(-((b/(w*2.6))**2))*.18*(.5+.5*cen),bulge=Math.exp(-((l/13)**2+(b/9)**2))*.55;
  const rift=l>-30&&l<78?1-.6*Math.exp(-(((b-1.2)/1.7)**2))*Math.min(1,(l+30)/15)*Math.min(1,(78-l)/20):1;
  let v=((band*(.45+n*1.1))+halo+bulge*(.7+n*.5))*rift*Math.min(1,(40-Math.abs(b))/6);v=Math.max(0,Math.min(1,v));
  const k=(j*W+i)*4,c=Math.min(1,cen*1.2+bulge);d[k]=190+65*c;d[k+1]=182+50*c;d[k+2]=255-45*c;d[k+3]=Math.round(v*255);}}
 g.putImageData(img,0,0);const tx=new T.CanvasTexture(cv);tx.generateMipmaps=false;tx.minFilter=tx.magFilter=T.LinearFilter;tx.wrapS=T.RepeatWrapping;return tx;}
const gPole=dirOf(D.galactic?.northPoleRA??192.85948,D.galactic?.northPoleDec??27.12825),gCen=dirOf(D.galactic?.centerRA??266.405,D.galactic?.centerDec??-28.93617);
gCen.addScaledVector(gPole,-gCen.dot(gPole)).normalize();const gEast=gPole.clone().cross(gCen);
const mwMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,uniforms:{map:{value:bakeMilkyWay()},strength:{value:.34}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'varying vec2 vUv;uniform sampler2D map;uniform float strength;void main(){vec4 c=texture2D(map,vUv);gl_FragColor=vec4(c.rgb,c.a*strength);}'});
/* band only: theta 50°..130° = galactic latitude +40°..−40° */
const milky=new T.Mesh(new T.SphereGeometry(R_MW,64,12,0,Math.PI*2,50*RAD,80*RAD),mwMat);milky.renderOrder=-2;milky.frustumCulled=false;
milky.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(gCen.clone().negate(),gPole,gEast));holder.add(milky);

/* ---------- Objects: one Points draw call with the atlas ---------- */
const N=objects.length,pos=new Float32Array(N*3),aSize=new Float32Array(N),aCell=new Float32Array(N),aTier=new Float32Array(N),aPhase=new Float32Array(N),aSpin=new Float32Array(N),aTint=new Float32Array(N*3),aIdx=new Float32Array(N);
const _c=new T.Color();
objects.forEach((o,i)=>{o.local=o.dir.clone().multiplyScalar(R_OBJ);pos.set([o.local.x,o.local.y,o.local.z],i*3);aSize[i]=o.size;aCell[i]=o.cell;aTier[i]=o.tier;aPhase[i]=hash(o.id)*6.283;aSpin[i]=o.spin?(hash(o.id+'s')<.5?-1:1):0;_c.set(o.tint||'#ffffff');aTint.set([_c.r,_c.g,_c.b],i*3);aIdx[i]=i;});
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('size',new T.BufferAttribute(aSize,1));geo.setAttribute('cell',new T.BufferAttribute(aCell,1));geo.setAttribute('tier',new T.BufferAttribute(aTier,1));geo.setAttribute('phase',new T.BufferAttribute(aPhase,1));geo.setAttribute('spin',new T.BufferAttribute(aSpin,1));geo.setAttribute('tint',new T.BufferAttribute(aTint,3));geo.setAttribute('idx',new T.BufferAttribute(aIdx,1));
const objMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{atlas:{value:makeAtlas()},ratio:{value:S.renderer.getPixelRatio()},fovScale:{value:1},extra:{value:0},time:{value:0},motion:{value:1},hi:{value:-1},opacity:{value:.88}},
 vertexShader:'attribute float size,cell,tier,phase,spin,idx;attribute vec3 tint;uniform float ratio,fovScale,extra,time,motion,hi;varying float vCell,vAlpha,vAng;varying vec3 vTint;void main(){bool h=abs(idx-hi)<0.5;float a=tier<0.5?1.0:(tier<1.5?extra:0.0);if(h)a=1.0;a*=1.0-motion*0.12*(0.5+0.5*sin(time*(0.0011+0.0004*fract(phase))+phase*7.0));vAlpha=a;vCell=cell;vTint=tint;vAng=phase+spin*time*0.00002*motion;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=a<0.02?0.0:min(96.0,size*fovScale*(h?1.3:1.0))*ratio;}',
 fragmentShader:'uniform sampler2D atlas;uniform float opacity;varying float vCell,vAlpha,vAng;varying vec3 vTint;void main(){vec2 p=gl_PointCoord-0.5;float c=cos(vAng),s=sin(vAng);p=mat2(c,-s,s,c)*p;if(dot(p,p)>0.25)discard;vec2 uv=p+0.5;float col=mod(vCell,4.0),row=floor(vCell/4.0+0.01);vec4 t=texture2D(atlas,vec2((col+uv.x)/4.0,1.0-(row+uv.y)/4.0));t.rgb*=vTint;t.a*=vAlpha*opacity;if(t.a<0.01)discard;gl_FragColor=t;}'});
const points=new T.Points(geo,objMat);points.renderOrder=1;points.frustumCulled=false;holder.add(points);

/* ---------- Constellations: thin pastel stick figures far away on the sky sphere ----------
   Same RA/Dec -> scene mapping and holder as the objects, so the figures sit on the real stars. One LineSegments
   (all figures) + one highlight LineSegments that shares the position buffer (drawRange = one figure) + tiny star dots. */
const R_CON=R_OBJ*.995,LORE=window.SPACE_LORE&&Array.isArray(window.SPACE_LORE.constellations)&&window.SPACE_LORE.constellations.length?window.SPACE_LORE.constellations:null;
const okRD=q=>Array.isArray(q)&&Number.isFinite(q[0])&&Number.isFinite(q[1])&&Math.abs(q[1])<=90;
const conPos=[],nodePos=[],nodeSeen=new Set(),cons=[];
for(const c of (LORE||D.constellationLines||[])){if(!c||typeof c.id!=='string')continue;const start=conPos.length/3,cen=new T.Vector3();let n=0;
 for(const seg of c.lines||[]){if(!Array.isArray(seg)||seg.length<2||!okRD(seg[0])||!okRD(seg[1]))continue;
  for(const q of [seg[0],seg[1]]){const v=dirOf(q[0],q[1]).multiplyScalar(R_CON);conPos.push(v.x,v.y,v.z);cen.add(v);n++;const k=q[0].toFixed(2)+','+q[1].toFixed(2);if(!nodeSeen.has(k)){nodeSeen.add(k);nodePos.push(v.x,v.y,v.z);}}}
 if(n){cen.divideScalar(n).setLength(R_CON);const name=String(c.nameKo||c.id),el=document.createElement('div');el.className='ds-con-label';el.textContent=name.replace(/\s*\(.*?\)\s*/g,'');el.hidden=true;document.body.appendChild(el);
  cons.push({id:c.id,nameKo:name,data:c,start,count:n,el,cen,world:new T.Vector3(),shown:false,want:false,lx:0,ly:0,vis:0,lw:el.textContent.length*11+8});}}
const conArr=new Float32Array(conPos),conAttr=new T.BufferAttribute(conArr,3);
const conGeo=new T.BufferGeometry();conGeo.setAttribute('position',conAttr);
const conMat=new T.LineBasicMaterial({color:'#d8ccff',transparent:true,opacity:0,depthWrite:false});
const conLines=new T.LineSegments(conGeo,conMat);conLines.visible=false;conLines.renderOrder=0;conLines.frustumCulled=false;holder.add(conLines);
const hlGeo=new T.BufferGeometry();hlGeo.setAttribute('position',conAttr);hlGeo.setDrawRange(0,0);
const hlMat=new T.LineBasicMaterial({color:'#fff0b8',transparent:true,opacity:0,depthWrite:false});
const hlLines=new T.LineSegments(hlGeo,hlMat);hlLines.visible=false;hlLines.renderOrder=2;hlLines.frustumCulled=false;holder.add(hlLines);
const dotTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(240,232,255,.85)');gr.addColorStop(1,'rgba(220,210,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);return new T.CanvasTexture(c);})();
const nodeGeo=new T.BufferGeometry();nodeGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(nodePos),3));
const nodeMat=new T.PointsMaterial({map:dotTex,color:'#efe6ff',size:6,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false});
const nodes=new T.Points(nodeGeo,nodeMat);nodes.visible=false;nodes.renderOrder=0;nodes.frustumCulled=false;holder.add(nodes);
let conMode=null,conFade=0,labFade=0,conHl=-1,conHlUntil=0;

/* ---------- Focus ring + edge pointer ---------- */
const ringTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.lineWidth=7;g.strokeStyle='rgba(59,43,79,.55)';g.beginPath();g.arc(64,64,50,0,7);g.stroke();g.lineWidth=4;g.strokeStyle='#ffe58a';g.setLineDash([14,9]);g.beginPath();g.arc(64,64,50,0,7);g.stroke();return new T.CanvasTexture(c);})();
const ringGeo=new T.BufferGeometry();ringGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(3),3));
const ringMat=new T.PointsMaterial({map:ringTex,size:64,sizeAttenuation:false,transparent:true,depthTest:false,depthWrite:false});
const ring=new T.Points(ringGeo,ringMat);ring.visible=false;ring.renderOrder=3;ring.frustumCulled=false;holder.add(ring);
const pointer=document.createElement('div');pointer.className='ds-pointer';pointer.hidden=true;const pArrow=document.createElement('span');pArrow.className='ds-pointer-arrow';pArrow.setAttribute('aria-hidden','true');const pText=document.createElement('span');pointer.append(pArrow,pText);document.body.appendChild(pointer);
let focusIdx=-1,focusUntil=0,pointerW=180,pointerH=34,conPoint=false;

/* ---------- Fact card ---------- */
const card=document.createElement('div');card.className='ds-card';card.hidden=true;card.setAttribute('role','dialog');card.setAttribute('aria-label','천체 이야기');
const cClose=document.createElement('button');cClose.className='ds-close';cClose.type='button';cClose.setAttribute('aria-label','닫기');cClose.textContent='×';
const cTitle=document.createElement('b'),cSub=document.createElement('small'),cRows=document.createElement('dl'),cFact=document.createElement('p'),cNote=document.createElement('div'),cArt=document.createElement('div');
cRows.className='ds-rows';cNote.className='ds-note';cArt.className='ds-art';
card.append(cClose,cTitle,cSub,cRows,cFact,cArt,cNote);document.body.appendChild(card);
let shownId='';
function closeCard(){card.hidden=true;if(!story||story.root.hidden)document.body.classList.remove('ds-card-open');}
/* visible HUD/label boxes the card and the edge pointer should stay clear of (cached briefly: tags move every frame) */
function visRect(e){if(!e||e.hidden||!e.isConnected)return null;const st=getComputedStyle(e);if(st.display==='none'||st.visibility==='hidden'||+st.opacity<.05)return null;const r=e.getBoundingClientRect();return r.width>0&&r.height>0?r:null;}
function hudRects(){const out=[];for(const e of document.querySelectorAll('.hud,#toast')){const r=visRect(e);if(r)out.push(r);}return out;}
let obsCache=null,obsAt=0;
function pointerObstacles(now){if(obsCache&&now-obsAt<250)return obsCache;obsAt=now;obsCache=hudRects();for(const e of document.querySelectorAll('.target-tag,.bubble')){const r=visRect(e);if(r)obsCache.push(r);}return obsCache;}
function overlapArea(x0,y0,x1,y1,rs,pad){let a=0;for(const r of rs){const w=Math.min(x1,r.right+pad)-Math.max(x0,r.left-pad),h=Math.min(y1,r.bottom+pad)-Math.max(y0,r.top-pad);if(w>0&&h>0)a+=w*h;}return a;}
cClose.addEventListener('click',closeCard);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!card.hidden)closeCard();});
let cardClosedAt=0;
document.addEventListener('pointerdown',e=>{if(!card.hidden&&!(e.target&&e.target.closest&&e.target.closest('.ds-card'))){cardClosedAt=performance.now();closeCard();}},true);
function row(k,v){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;cRows.append(dt,dd);}
function magText(o){if(o.mag==null)return o.type==='blackhole'?'눈에는 안 보여요':'—';const m=(Math.round(o.mag*100)/100).toString();return o.magRange?`${o.magRange}등급 (변해요)`:`${m}등급`;}
function showCard(i,x,y){const o=objects[i];if(!o)return;closeStory();shownId=o.id;
 const fact=o.factKo||FALLBACK[o.type]||'';
 /* quiet: the card itself says it was recorded, so no extra top toast (Codex honours {quiet:true}) */
 const src=o.kind==='star'?'HYG v4.1 · Wikipedia':/^M\d+$/i.test(o.id)?'Wikipedia (CC BY-SA 4.0) · 메시에 목록':'Wikipedia (CC BY-SA 4.0)';
 let isNew=false,total=0;try{isNew=!!window.Codex?.discover({cat:o.kind==='star'?'star':'deepsky',id:o.id,name:o.nameKo,emoji:o.emoji,fact,source:src,quiet:true,detail:[o.typeKo,o.constellationKo,'거리 '+fmtLy(o.distLy),magText(o)].filter(Boolean).join(' · ')},{quiet:true});if(isNew)total=window.Codex.list?.().length||0;}catch(err){console.error(err);}
 card.style.setProperty('--c',o.kind==='star'?(o.tint||'#ffe58a'):({spiral:'#c9b6ff',elliptical:'#ffd9a8',lenticular:'#d8ccff',irregular:'#bfe0ff',emission:'#ffaed3',reflection:'#9cc8ff',planetary:'#8be8d0','supernova-remnant':'#ffb08a',globular:'#ffe2a0',open:'#cfe4ff',asterism:'#e3d8ff',double:'#fff0c8',blackhole:'#ffb36b'}[o.type]||'#ffe58a'));
 cTitle.textContent=`${o.emoji} ${o.nameKo}`;
 cSub.textContent=[o.typeKo+(o.spectral?` (${o.spectral})`:''),o.constellationKo].filter(Boolean).join(' · ');
 cRows.textContent='';row('거리',fmtLy(o.distLy));row('밝기',magText(o));if(o.kind==='deepsky'&&o.sizeArcmin>0)row('보이는 크기',o.sizeArcmin>=60?`약 ${Math.round(o.sizeArcmin/6)/10}°`:`약 ${Math.round(o.sizeArcmin*10)/10}′`);
 cFact.textContent=fact;cFact.hidden=!fact;
 cArt.textContent=o.type==='blackhole'?'🎨 그림은 상상도예요. 위치는 실제(J2000)':o.id==='PILLARS'?'🎨 그림은 연출 · 위치는 M16 중심 근처(근사)':o.kind==='star'?'📍 실제 별 위치에 둥근 빛 고리를 그렸어요':'🎨 모양은 귀여운 연출 · 위치는 실제 하늘(J2000)';
 cNote.textContent=isNew?(total>0&&total%10===0?`📖 도감에 새로 기록! · 도감 ${total}칸 달성 도장 쾅 🏅`:'📖 도감에 새로 기록했어요!'):'📖 도감에 기록됨';
 const tales=loreTouch(OBJ_LINK[o.id]||o.id);if(tales)cNote.textContent+=` · 📜 이야기 ${tales}편도 찾아왔어요`;
 /* a friend's speech bubble steps aside (not dismissed) while the card is open, so two cards never stack */
 document.body.classList.add('ds-card-open');
 card.style.width='';card.hidden=false;let w=card.offsetWidth,h=card.offsetHeight;
 const cx=Number.isFinite(x)?x:innerWidth/2,cy=Number.isFinite(y)?y:innerHeight/2+h/2;
 const top=Math.max(8,Math.min(innerHeight-h-8,cy-h-16));
 /* keep clear of narrow HUD side columns (e.g. the right button column with 📖) that share the card's rows */
 let safeL=8,safeR=innerWidth-8;for(const r of hudRects()){if(r.width>innerWidth*.4||r.bottom<top||r.top>top+h)continue;if(r.left+r.width/2>innerWidth/2)safeR=Math.min(safeR,r.left-6);else safeL=Math.max(safeL,r.right+6);}
 if(safeR-safeL<w&&safeR-safeL>=240){w=safeR-safeL;card.style.width=w+'px';h=card.offsetHeight;}
 if(safeR-safeL<w){safeL=8;safeR=innerWidth-8;}
 card.style.left=Math.max(safeL,Math.min(safeR-w,cx-w/2))+'px';card.style.top=Math.max(8,Math.min(innerHeight-h-8,cy-h-16))+'px';}

/* ---------- Constellation story card ---------- */
const OBJ_LINK={SGRA:'MilkyWay'},CON_LINK={Cyg:'MilkyWay',Sgr:'MilkyWay'};// a figure / object in the Milky Way also opens its legends
function loreTouch(link){let n=0;try{const L=window.Codex&&window.Codex.lore;if(L&&typeof L.touch==='function'&&link)n=(L.touch(link)||[]).length;}catch(err){console.error(err);}return n;}
const loreCat=()=>{try{return window.Codex&&Array.isArray(window.Codex.CATS)&&window.Codex.CATS.includes('lore')?'lore':'event';}catch(_){return 'event';}};
const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
let story=null,storyCon=-1,storyClosedAt=0;
function buildStory(){story={root:mk('div','ds-story')};const r=story.root;r.hidden=true;r.setAttribute('role','dialog');r.setAttribute('aria-labelledby','dsStoryTitle');r.tabIndex=-1;
 story.close=mk('button','ds-close','×');story.close.type='button';story.close.setAttribute('aria-label','닫기');story.close.addEventListener('click',closeStory);
 story.title=mk('b','ds-story-title');story.title.id='dsStoryTitle';story.sub=mk('small','ds-story-sub');story.body=mk('div','ds-story-body');
 story.foot=mk('div','ds-story-foot');story.rec=mk('button','ds-story-rec');story.rec.type='button';story.note=mk('span','ds-story-note');story.foot.append(story.rec,story.note);
 story.rec.addEventListener('click',recordStory);
 r.append(story.close,story.title,story.sub,story.body,story.foot);document.body.appendChild(r);}
function closeStory(){if(!story||story.root.hidden)return;story.root.hidden=true;storyCon=-1;if(card.hidden)document.body.classList.remove('ds-card-open');}
function sec(label,text){if(typeof text!=='string'||!text)return;const d=mk('section','ds-story-sec');d.append(mk('h4',null,label),mk('p',null,text));story.body.append(d);}
/* '겨울' / '봄~여름' -> '겨울 별자리'; a sentence such as '한국에서는 거의 안 보여요 (…)' or '사계절 (북쪽 하늘)' stays as written */
const seasonLabel=s=>typeof s!=='string'||!s?'':/^(봄|여름|가을|겨울)(~(봄|여름|가을|겨울))?$/.test(s.trim())?`${s.trim()} 별자리`:s;
const SEASON_EMO=s=>/^봄/.test(s)?'🌸':/^여름/.test(s)?'🌻':/^가을/.test(s)?'🍁':/^겨울/.test(s)?'❄️':'⭐';
function recState(){const c=cons[storyCon];if(!c)return;let has=false;try{has=!!window.Codex?.has?.(loreCat(),'const-'+c.id);}catch(_){}
 story.rec.dataset.done=has?'1':'';story.rec.textContent=has?'📖 도감에서 보기':'📖 도감에 기록';story.rec.setAttribute('aria-label',has?'관측 도감의 이야기 탭 열기':`${c.nameKo}를 도감에 기록`);}
function recordStory(){const c=cons[storyCon];if(!c)return;const C=window.Codex;if(!C||typeof C.discover!=='function'){story.note.textContent='도감을 열 수 없어요';return;}
 if(story.rec.dataset.done){closeStory();try{C.open(loreCat());}catch(err){console.error(err);}return;}
 const d=c.data,cat=loreCat();let isNew=false;
 try{isNew=!!C.discover({cat,id:'const-'+c.id,name:c.nameKo,emoji:SEASON_EMO(String(d.season||'')),fact:String(d.myth||d.findKo||'').slice(0,400),source:'별 사이의 일기 이야기 수첩 · 신화는 공공 영역',detail:[d.nameLatin,d.season].filter(x=>typeof x==='string'&&x).join(' · ')},{quiet:true});}catch(err){console.error(err);}
 const n=loreTouch(c.id)+loreTouch(CON_LINK[c.id]);let total=0;try{total=C.list?.().length||0;}catch(_){}
 story.note.textContent=(isNew?(total>0&&total%10===0?`기록했어요! 도감 ${total}칸 도장 쾅 🏅`:'기록했어요!'):'이미 기록돼 있어요')+(n?` · 📜 이야기 ${n}편도`:'');recState();}
function showStory(ci){const c=cons[ci];if(!c)return;if(!story)buildStory();closeCard();storyCon=ci;const d=c.data||{};
 story.title.textContent=`${SEASON_EMO(String(d.season||''))} ${c.nameKo}`;story.sub.textContent=[d.nameLatin,seasonLabel(d.season)].filter(x=>typeof x==='string'&&x).join(' · ');
 story.body.textContent='';sec('🌟 신화',d.myth);sec('📜 역사',d.history);sec('🏮 동양의 하늘에서는',d.eastern);
 if(Array.isArray(d.stars))sec('✨ 밝은 별',d.stars.filter(x=>typeof x==='string').join(' · '));sec('🧭 찾는 법',d.findKo);
 let legs=[];try{legs=window.Codex?.lore?.legendsFor?.(c.id)||[];}catch(_){}if(!legs.length&&Array.isArray(window.SPACE_LORE?.legends))legs=window.SPACE_LORE.legends.filter(l=>l&&l.linkTo===c.id);
 if(legs.length){const s2=mk('section','ds-story-sec');s2.append(mk('h4',null,'📖 이어진 이야기'));for(const l of legs){if(!l||typeof l.titleKo!=='string')continue;const det=mk('details','ds-story-leg'),sm=mk('summary',null,`📜 ${l.titleKo}`);if(typeof l.region==='string')sm.append(mk('small',null,l.region));det.append(sm,mk('p',null,String(l.textKo||'')));s2.append(det);}story.body.append(s2);}
 if(!story.body.childElementCount)sec('✨','옛사람들이 별을 이어 그린 그림이에요.');
 story.note.textContent='';recState();
 document.body.classList.add('ds-card-open');story.root.hidden=false;story.body.scrollTop=0;try{story.root.focus({preventScroll:true});}catch(_){}
 conHl=ci;conHlUntil=performance.now()+4000;hlGeo.setDrawRange(c.start,c.count);}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&story&&!story.root.hidden)closeStory();});
document.addEventListener('pointerdown',e=>{if(story&&!story.root.hidden&&!(e.target&&e.target.closest&&e.target.closest('.ds-story'))){storyClosedAt=performance.now();closeStory();}},true);

/* ---------- Picking ---------- */
const _p=new T.Vector3(),_q=new T.Vector3();
function alphaOf(i){if(i===focusIdx&&performance.now()<focusUntil)return 1;const t=aTier[i];return t<.5?1:t<1.5?objMat.uniforms.extra.value:0;}
function screenOf(i,out){return screenLocal(objects[i].local,out);}
function screenLocal(v,out){const cam=S.camera;_p.copy(v).applyMatrix4(holder.matrixWorld);_q.copy(_p).applyMatrix4(cam.matrixWorldInverse);if(_q.z>=0)return false;_p.project(cam);if(_p.z>1)return false;out.x=(_p.x+1)/2;out.y=(1-_p.y)/2;return true;}
const _s={x:0,y:0};
function pick(cx,cy,touch){const r=S.canvas.getBoundingClientRect(),base=touch?22:14,fs=objMat.uniforms.fovScale.value,hits=[];
 for(let i=0;i<N;i++){if(alphaOf(i)<.35||!screenOf(i,_s))continue;const dx=r.left+_s.x*r.width-cx,dy=r.top+_s.y*r.height-cy,d=Math.hypot(dx,dy),lim=Math.max(base,objects[i].size*fs*.5);if(d<lim)hits.push([d,i]);}
 hits.sort((a,b)=>a[0]-b[0]);if(!hits.length)return -1;
 if(hits.length>1&&objects[hits[0][1]].id===shownId&&cardWasOpen){pickD=hits[1][0];return hits[1][1];} /* tap again: next object in the same spot (e.g. M16 → 창조의 기둥) */
 pickD=hits[0][0];return hits[0][1];}
let pickD=Infinity;
/* constellation under a tap: nearest line (or its star) in screen pixels; skipped while the figures are hidden */
const _sa={x:0,y:0},_sb={x:0,y:0},_ray=new T.Raycaster(),_ndc=new T.Vector2();
function projLocal(arr,k,out,r){const cam=S.camera;_p.fromArray(arr,k*3).applyMatrix4(holder.matrixWorld);_q.copy(_p).applyMatrix4(cam.matrixWorldInverse);if(_q.z>=0)return false;_p.project(cam);if(_p.z>1)return false;out.x=r.left+(_p.x+1)/2*r.width;out.y=r.top+(1-_p.y)/2*r.height;return true;}
function segD(px,py,a,b){const vx=b.x-a.x,vy=b.y-a.y,L=vx*vx+vy*vy;let t=L>0?((px-a.x)*vx+(py-a.y)*vy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(a.x+vx*t-px,a.y+vy*t-py);}
function blockedAt(cx,cy,r){if(S.isOverview)return false;const list=[S.planet,S.ship,S.departureEarth,...(S.moons||[])].filter(o=>o&&o.visible);if(!list.length)return false;
 _ndc.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);_ray.setFromCamera(_ndc,S.camera);try{return _ray.intersectObjects(list,true).length>0;}catch(_){return false;}}
/* near (zoomed in, route map, or forced on): the whole line is tappable. In plain flight the figures are only a faint
   backdrop, so just a tap right on one of their stars (8 px touch / 6 px mouse) opens a story; open-sky taps stay quiet. */
function pickCon(cx,cy,touch){if(!cons.length||conMode===false||conMat.opacity<.03)return -1;const r=S.canvas.getBoundingClientRect();
 const near=conMode===true||!!S.isOverview||(S.camera.fov||43)<36;let best=near?(touch?16:9):(touch?8:6),bi=-1;
 for(let ci=0;ci<cons.length;ci++){const c=cons[ci];for(let k=c.start;k<c.start+c.count;k+=2){const a=projLocal(conArr,k,_sa,r),b=projLocal(conArr,k+1,_sb,r);if(!a||!b)continue;
  const d=near?Math.min(segD(cx,cy,_sa,_sb),Math.hypot(_sa.x-cx,_sa.y-cy)*.8,Math.hypot(_sb.x-cx,_sb.y-cy)*.8):Math.min(Math.hypot(_sa.x-cx,_sa.y-cy),Math.hypot(_sb.x-cx,_sb.y-cy));if(d<best){best=d;bi=ci;}}}
 if(bi<0||blockedAt(cx,cy,r))return -1;pickD=best;return bi;}
/* nearest wins: {obj:i} or {con:i} or null */
function pickAny(cx,cy,touch){const oi=pick(cx,cy,touch),od=oi>=0?pickD:Infinity,ci=pickCon(cx,cy,touch),cd=ci>=0?pickD:Infinity;
 if(ci>=0&&cd*1.6+3<od)return{con:ci};if(oi>=0)return{obj:oi};return null;}
let down=null,cardWasOpen=false;
S.canvas.addEventListener('pointerdown',e=>{cardWasOpen=!card.hidden||performance.now()-cardClosedAt<50;
 if(!e.isPrimary||S.canvas.classList.contains('scrubbing')||performance.now()-storyClosedAt<50){down=null;return;}down={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId,n:0};});
S.canvas.addEventListener('pointermove',e=>{if(down&&e.pointerId!==down.id)down=null;});
S.canvas.addEventListener('pointercancel',()=>{down=null;});
S.canvas.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||d.id!==e.pointerId||(e.pointerType==='mouse'&&e.button!==0))return;
 if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7||performance.now()-d.t>700||e.flagHit||e.sfxHit)return;
 const h=pickAny(e.clientX,e.clientY,e.pointerType!=='mouse');if(!h)return;
 /* let foreground modules (flags, friends, visitors) win: decide after every listener of this event ran */
 const x=e.clientX,y=e.clientY;setTimeout(()=>{if(e.flagHit||e.sfxHit)return;e.flagHit=true;if(h.con!=null)showStory(h.con);else showCard(h.obj,x,y);},0);});

/* ---------- Per-frame hook (no allocations) ---------- */
function syncSky(){if(!skyObj||!refA1||!refA2)return;const pa=skyObj.geometry.attributes.position;if(pa.version===skyVer)return;
 const arr=pa.array;_b1.fromArray(arr,ref1*3);_b2.fromArray(arr,ref2*3);if(_b1.lengthSq()<1||_b2.lengthSq()<1)return;skyVer=pa.version;_b1.normalize();_b2.normalize();
 frameOf(refA1,refA2,_x,_y,_z,_m1);frameOf(_b1,_b2,_bx,_by,_bz,_m2);_m1.transpose();_m2.multiply(_m1);skyRot.setFromRotationMatrix(_m2);skyRotInv.copy(skyRot).invert();
 let changed=false;for(let k=firstStar;k<N;k++){const o=objects[k];if(o.catIdx<0)continue;_v.fromArray(arr,o.catIdx*3);const far=_v.lengthSq()>25e6;const tier=far?2:0;if(aTier[k]!==tier){aTier[k]=tier;geo.attributes.tier.needsUpdate=true;}if(far)continue;
  _v.normalize().applyQuaternion(skyRotInv).multiplyScalar(R_OBJ);if(_v.distanceToSquared(o.local)>1e-4){o.local.copy(_v);pos[k*3]=_v.x;pos[k*3+1]=_v.y;pos[k*3+2]=_v.z;changed=true;}}
 if(changed)geo.attributes.position.needsUpdate=true;}
let frameRect=null;
/* Constellation names: one small label per figure. Anchor = the centroid when it is well inside the view, otherwise the
   figure's on-screen star nearest to it (so a half-visible figure on a portrait phone still gets its name), clamped inside
   the frame. Only the figures with the most stars in view get a name (calm screen), and a name never sits on a visible
   HUD part (title, pills, buttons, panels), a planet tag, a speech bubble or another name: it nudges down/up, else hides. */
const LAB_MAX=4,LAB_H=16,_n=new T.Vector3(),_lxy={x:0,y:0},_labOrder=[],_labBoxes=[];
let labScratch=new Float32Array(64),labObs=null,labObsAt=0;
function solidBox(e,st){if(!e.children.length)return true;if(st.backgroundImage!=='none'||!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(st.backgroundColor))return true;if(st.borderStyle!=='none'&&parseFloat(st.borderWidth)>0)return true;
 for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim())return true;return false;}
function labelObstacles(now){if(labObs&&now-labObsAt<300)return labObs;labObsAt=now;labObs=[];
 const walk=(e,d)=>{const r=visRect(e);if(!r)return;if(d>=4||solidBox(e,getComputedStyle(e))){labObs.push(r);return;}for(const ch of e.children)walk(ch,d+1);};
 for(const e of document.querySelectorAll('.hud,.explorer,#toast,.target-tag,.bubble,.ds-pointer,.flag-card'))walk(e,0);return labObs;}
function ndcOf(x,y,z,out){_n.set(x,y,z).applyMatrix4(holder.matrixWorld);_w.copy(_n).applyMatrix4(S.camera.matrixWorldInverse);if(_w.z>=0)return false;_n.project(S.camera);if(_n.z>1)return false;out.x=_n.x;out.y=_n.y;return true;}
function anchorCon(c){
 const cOn=ndcOf(c.cen.x,c.cen.y,c.cen.z,_lxy),cx=_lxy.x,cy=_lxy.y;
 if(labScratch.length<c.count*2)labScratch=new Float32Array(c.count*2);
 let vis=0,sx=0,sy=0;for(let k=c.start;k<c.start+c.count;k++){if(!ndcOf(conArr[k*3],conArr[k*3+1],conArr[k*3+2],_lxy)||Math.abs(_lxy.x)>1||Math.abs(_lxy.y)>1)continue;labScratch[vis*2]=_lxy.x;labScratch[vis*2+1]=_lxy.y;sx+=_lxy.x;sy+=_lxy.y;vis++;}
 c.vis=vis;
 if(cOn&&Math.abs(cx)<.9&&Math.abs(cy)<.9){c.lx=cx;c.ly=cy;c.vis=Math.max(vis,1);return true;}
 if(!vis)return false;
 const tx=cOn?cx:sx/vis,ty=cOn?cy:sy/vis;let bd=Infinity;
 for(let j=0;j<vis;j++){const d=(labScratch[j*2]-tx)**2+(labScratch[j*2+1]-ty)**2;if(d<bd){bd=d;c.lx=labScratch[j*2];c.ly=labScratch[j*2+1];}}
 c.lx=Math.max(-.92,Math.min(.92,c.lx));c.ly=Math.max(-.92,Math.min(.92,c.ly));return true;}
function placeLabels(now,all,lit){const r=frameRect,obs=labelObstacles(now);_labOrder.length=0;_labBoxes.length=0;
 for(let ci=0;ci<cons.length;ci++){const c=cons[ci];c.want=false;if((all||ci===lit)&&anchorCon(c))_labOrder.push(ci);}
 _labOrder.sort((a,b)=>(b===lit)-(a===lit)||cons[b].vis-cons[a].vis);
 let n=0;for(const ci of _labOrder){if(n>=LAB_MAX&&ci!==lit)break;const c=cons[ci],hw=c.lw/2;
  let px=r.left+(c.lx+1)/2*r.width;px=Math.max(r.left+hw+4,Math.min(r.right-hw-4,px));const py0=r.top+(1-c.ly)/2*r.height;
  for(const dy of [0,14,-14,28])if(tryLabel(c,px,py0+dy,hw,r,obs)){n++;break;}
  /* the anchor is covered (e.g. by the route panel): try just below each of the figure's other stars in view */
  if(!c.want)for(let k=c.start;k<c.start+c.count;k++){if(!ndcOf(conArr[k*3],conArr[k*3+1],conArr[k*3+2],_lxy)||Math.abs(_lxy.x)>.95||Math.abs(_lxy.y)>.95)continue;
   if(tryLabel(c,Math.max(r.left+hw+4,Math.min(r.right-hw-4,r.left+(_lxy.x+1)/2*r.width)),r.top+(1-_lxy.y)/2*r.height+12,hw,r,obs)){n++;break;}}}}
function tryLabel(c,px,py,hw,r,obs){py=Math.max(r.top+LAB_H,Math.min(r.bottom-LAB_H,py));const x0=px-hw,y0=py-LAB_H/2,x1=px+hw,y1=py+LAB_H/2;
 if(overlapArea(x0,y0,x1,y1,obs,3)>0||overlapArea(x0,y0,x1,y1,_labBoxes,2)>0)return false;
 _labBoxes.push({left:x0,top:y0,right:x1,bottom:y1});c.want=true;c.el.style.transform=`translate(${Math.round(px)}px,${Math.round(py)}px) translate(-50%,-50%)`;return true;}
S.hooks.push(function(t,s,info){
 syncSky();if(skyObj)holder.quaternion.copy(skyObj.quaternion).multiply(skyRot);holder.updateMatrixWorld(true);S.camera.updateMatrixWorld();
 const ov=!!info?.isOverview,fov=S.camera.fov||43,U=objMat.uniforms;
 U.fovScale.value=Math.max(.8,Math.min(2,43/fov));U.time.value=t;U.motion.value=reduced?0:1;U.ratio.value=S.renderer.getPixelRatio();
 const want=ov||fov<36?1:0;U.extra.value+=(want-U.extra.value)*.08;if(Math.abs(want-U.extra.value)<.01)U.extra.value=want;
 mwMat.uniforms.strength.value=ov?.26:.34;
 /* constellations: faint in flight, brighter when zoomed in / on the map / forced on; names only then */
 const now=performance.now(),near=conMode===true||ov||fov<36,conWant=conMode===false?0:conMode===true||ov?1:fov<36?.62:.26;
 conFade+=(conWant-conFade)*.08;if(Math.abs(conWant-conFade)<.005)conFade=conWant;
 const labWant=conMode!==false&&near?1:0;labFade+=(labWant-labFade)*.1;if(Math.abs(labWant-labFade)<.01)labFade=labWant;
 conLines.visible=nodes.visible=conFade>.004;conMat.opacity=conFade*.4;nodeMat.opacity=Math.min(1,conFade*.9);nodeMat.size=(ov?5:4.5)*U.ratio.value;
 const hlOn=conHl>=0&&now<conHlUntil;
 if(hlOn){const k=Math.min(1,(conHlUntil-now)/700);hlLines.visible=true;hlMat.opacity=k*(reduced?.75:.6+.2*Math.sin(t*.005));}else if(hlLines.visible){hlLines.visible=false;conHl=-1;}
 if(labFade>.5||hlOn){frameRect=S.canvas.getBoundingClientRect();placeLabels(now,labFade>.5,hlOn?conHl:-1);}
 for(let ci=0;ci<cons.length;ci++){const c=cons[ci],show=(labFade>.5||(hlOn&&ci===conHl))&&c.want;if(show!==c.shown){c.shown=show;c.el.hidden=!show;}
  const lit=hlOn&&ci===conHl;if(c.lit!==lit){c.lit=lit;c.el.classList.toggle('lit',lit);}}
 /* focus (an object, or a constellation while it is lit from focusConstellation) */
 const fCon=conPoint&&hlOn&&focusIdx<0;
 if((focusIdx>=0&&now<focusUntil)||fCon){let loc;
  if(fCon){ring.visible=false;loc=cons[conHl].cen;}
  else{ring.visible=true;const o=objects[focusIdx];loc=o.local;ringGeo.attributes.position.array[0]=o.local.x;ringGeo.attributes.position.array[1]=o.local.y;ringGeo.attributes.position.array[2]=o.local.z;ringGeo.attributes.position.needsUpdate=true;
   const pulse=reduced?1:1+.18*Math.sin(t*.008);ringMat.size=Math.max(46,o.size*U.fovScale.value*1.9)*pulse*U.ratio.value;ringMat.opacity=Math.min(1,(focusUntil-now)/600);}
  _w.copy(loc).applyMatrix4(holder.matrixWorld);const onScreen=screenLocal(loc,_s)&&_s.x>.03&&_s.x<.97&&_s.y>.03&&_s.y<.97;
  if(onScreen)pointer.hidden=true;else{_q.copy(_w).applyMatrix4(S.camera.matrixWorldInverse);let ax=_q.x,ay=-_q.y;if(_q.z>0&&Math.abs(ax)+Math.abs(ay)<1e-3)ax=1;const ang=Math.atan2(ay,ax),r=S.canvas.getBoundingClientRect(),hw=Math.max(10,r.width/2-pointerW/2-10),hh=Math.max(10,r.height/2-pointerH/2-10),k=Math.min(hw/Math.max(1e-6,Math.abs(Math.cos(ang))),hh/Math.max(1e-6,Math.abs(Math.sin(ang))));
   /* slide inward along the arrow's direction until the pill no longer covers HUD buttons, panels, planet labels or a speech bubble */
   const ox=r.left+r.width/2,oy=r.top+r.height/2,ca=Math.cos(ang),sa=Math.sin(ang),obs=pointerObstacles(now);let px=ox+ca*k,py=oy+sa*k,best=Infinity;
   const xl=r.left+pointerW/2+8,xr=r.right-pointerW/2-8,yt=r.top+pointerH/2+8,yb=r.bottom-pointerH/2-8;
   for(let f=1;f>.15;f-=.05)for(const t of [0,-36,36,-72,72,-120,120,-170,170]){const qx=Math.max(xl,Math.min(xr,ox+ca*k*f-sa*t)),qy=Math.max(yt,Math.min(yb,oy+sa*k*f+ca*t)),a=overlapArea(qx-pointerW/2,qy-pointerH/2,qx+pointerW/2,qy+pointerH/2,obs,4);
    const sc=a*100+Math.hypot(qx-ox-ca*k,qy-oy-sa*k);if(sc<best){best=sc;px=qx;py=qy;}}
   pointer.style.transform=`translate(${Math.round(px)}px,${Math.round(py)}px) translate(-50%,-50%)`;pArrow.style.transform=`rotate(${ang}rad)`;pointer.hidden=false;}}
 else if(focusIdx>=0||conPoint){focusIdx=-1;conPoint=false;U.hi.value=-1;ring.visible=false;pointer.hidden=true;}
});

/* ---------- Public API ---------- */
function findCon(id){const k=String(id==null?'':id).replace(/^const-/,'').toLowerCase();return cons.findIndex(c=>c.id.toLowerCase()===k);}
function find(id){if(id==null)return -1;const i=byId.get(String(id).toLowerCase().replace(/^(deepsky|star):/,''));return i==null?-1:i;}
window.DeepSky={objects,
 focus(id){const i=find(id);if(i<0)return false;conPoint=false;focusIdx=i;focusUntil=performance.now()+6000;objMat.uniforms.hi.value=i;pText.textContent=`${objects[i].emoji} ${objects[i].nameKo} 여기 있어요`;const was=pointer.hidden;pointer.hidden=false;pointerW=pointer.offsetWidth||180;pointerH=pointer.offsetHeight||34;pointer.hidden=was;return true;},
 open(id){const i=find(id);if(i<0)return false;showCard(i);return true;},
 /* true if a tap at client (x,y) would open a fact card (lets spacefx skip e.g. a new-year burst there) */
 hitTest(x,y,touch){return !!pickAny(x,y,touch!==false);},
 setConstellations(v){conMode=v===true?true:v===false?false:null;},
 constellations:cons.map(c=>({id:c.id,nameKo:c.nameKo})),
 focusConstellation(id){const ci=findCon(id);if(ci<0)return false;focusIdx=-1;objMat.uniforms.hi.value=-1;conHl=ci;conHlUntil=performance.now()+6000;hlGeo.setDrawRange(cons[ci].start,cons[ci].count);conPoint=true;
  pText.textContent=`⭐ ${cons[ci].nameKo} 여기 있어요`;const was=pointer.hidden;pointer.hidden=false;pointerW=pointer.offsetWidth||180;pointerH=pointer.offsetHeight||34;pointer.hidden=was;return true;},
 openConstellation(id){const ci=findCon(id);if(ci<0)return false;showStory(ci);return true;},
 get typeNames(){return Object.fromEntries(Object.entries(TYPE).map(([k,v])=>[k,v[0]]));},
 formatLy:fmtLy};
})();

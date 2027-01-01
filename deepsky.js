/* 심우주 하늘 (v4) — 은하수 띠, 메시에/특별 천체, 이름난 별, 별자리 선.
   CONTRACT — window.DeepSky = {
     objects            : [{id,kind:'deepsky'|'star',type,nameKo,emoji,typeKo,constellationKo,distLy,mag,factKo,...}]
     focus(id) -> bool  : highlights the object for 6 s (pulsing ring + edge pointer when off screen)
     setConstellations(v): true = always show lines, false = never, null = auto (only while the route map is open)
     open(id) -> bool   : shows the fact card for an object (centre of screen)
     hitTest(x,y,touch) -> bool : would a tap at client (x,y) open a card (taps with e.flagHit/e.sfxHit never do)
   }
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

/* ---------- Constellations (faint dotted lines + tiny labels, map only by default) ---------- */
const conPos=[],cons=[];
for(const c of D.constellationLines||[]){const cen=new T.Vector3();let n=0;for(const seg of c.lines||[]){if(!Array.isArray(seg)||seg.length<2)continue;for(const q of seg){const v=dirOf(q[0],q[1]).multiplyScalar(R_OBJ*.995);conPos.push(v.x,v.y,v.z);cen.add(v);n++;}}
 if(n){cen.divideScalar(n).setLength(R_OBJ*.995);const el=document.createElement('div');el.className='ds-con-label';el.textContent=c.nameKo||c.id||'';el.hidden=true;document.body.appendChild(el);cons.push({el,cen,world:new T.Vector3(),shown:false});}}
const conGeo=new T.BufferGeometry();conGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(conPos),3));
const conMat=new T.LineDashedMaterial({color:'#cfc4ff',dashSize:9,gapSize:11,transparent:true,opacity:0,depthWrite:false});
const conLines=new T.LineSegments(conGeo,conMat);conLines.computeLineDistances();conLines.visible=false;conLines.renderOrder=0;conLines.frustumCulled=false;holder.add(conLines);
let conMode=null,conFade=0;

/* ---------- Focus ring + edge pointer ---------- */
const ringTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.lineWidth=7;g.strokeStyle='rgba(59,43,79,.55)';g.beginPath();g.arc(64,64,50,0,7);g.stroke();g.lineWidth=4;g.strokeStyle='#ffe58a';g.setLineDash([14,9]);g.beginPath();g.arc(64,64,50,0,7);g.stroke();return new T.CanvasTexture(c);})();
const ringGeo=new T.BufferGeometry();ringGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(3),3));
const ringMat=new T.PointsMaterial({map:ringTex,size:64,sizeAttenuation:false,transparent:true,depthTest:false,depthWrite:false});
const ring=new T.Points(ringGeo,ringMat);ring.visible=false;ring.renderOrder=3;ring.frustumCulled=false;holder.add(ring);
const pointer=document.createElement('div');pointer.className='ds-pointer';pointer.hidden=true;const pArrow=document.createElement('span');pArrow.className='ds-pointer-arrow';pArrow.setAttribute('aria-hidden','true');const pText=document.createElement('span');pointer.append(pArrow,pText);document.body.appendChild(pointer);
let focusIdx=-1,focusUntil=0,pointerW=180,pointerH=34;

/* ---------- Fact card ---------- */
const card=document.createElement('div');card.className='ds-card';card.hidden=true;card.setAttribute('role','dialog');card.setAttribute('aria-label','천체 이야기');
const cClose=document.createElement('button');cClose.className='ds-close';cClose.type='button';cClose.setAttribute('aria-label','닫기');cClose.textContent='×';
const cTitle=document.createElement('b'),cSub=document.createElement('small'),cRows=document.createElement('dl'),cFact=document.createElement('p'),cNote=document.createElement('div'),cArt=document.createElement('div');
cRows.className='ds-rows';cNote.className='ds-note';cArt.className='ds-art';
card.append(cClose,cTitle,cSub,cRows,cFact,cArt,cNote);document.body.appendChild(card);
let shownId='';
function closeCard(){card.hidden=true;document.body.classList.remove('ds-card-open');}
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
function showCard(i,x,y){const o=objects[i];if(!o)return;shownId=o.id;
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

/* ---------- Picking ---------- */
const _p=new T.Vector3(),_q=new T.Vector3();
function alphaOf(i){if(i===focusIdx&&performance.now()<focusUntil)return 1;const t=aTier[i];return t<.5?1:t<1.5?objMat.uniforms.extra.value:0;}
function screenOf(i,out){const cam=S.camera;_p.copy(objects[i].local).applyMatrix4(holder.matrixWorld);_q.copy(_p).applyMatrix4(cam.matrixWorldInverse);if(_q.z>=0)return false;_p.project(cam);if(_p.z>1)return false;out.x=(_p.x+1)/2;out.y=(1-_p.y)/2;return true;}
const _s={x:0,y:0};
function pick(cx,cy,touch){const r=S.canvas.getBoundingClientRect(),base=touch?22:14,fs=objMat.uniforms.fovScale.value,hits=[];
 for(let i=0;i<N;i++){if(alphaOf(i)<.35||!screenOf(i,_s))continue;const dx=r.left+_s.x*r.width-cx,dy=r.top+_s.y*r.height-cy,d=Math.hypot(dx,dy),lim=Math.max(base,objects[i].size*fs*.5);if(d<lim)hits.push([d,i]);}
 hits.sort((a,b)=>a[0]-b[0]);if(!hits.length)return -1;
 if(hits.length>1&&objects[hits[0][1]].id===shownId&&cardWasOpen)return hits[1][1]; /* tap again: next object in the same spot (e.g. M16 → 창조의 기둥) */
 return hits[0][1];}
let down=null,cardWasOpen=false;
S.canvas.addEventListener('pointerdown',e=>{cardWasOpen=!card.hidden||performance.now()-cardClosedAt<50;
 if(!e.isPrimary||S.canvas.classList.contains('scrubbing')){down=null;return;}down={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId,n:0};});
S.canvas.addEventListener('pointermove',e=>{if(down&&e.pointerId!==down.id)down=null;});
S.canvas.addEventListener('pointercancel',()=>{down=null;});
S.canvas.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||d.id!==e.pointerId||(e.pointerType==='mouse'&&e.button!==0))return;
 if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7||performance.now()-d.t>700||e.flagHit||e.sfxHit)return;
 const i=pick(e.clientX,e.clientY,e.pointerType!=='mouse');if(i<0)return;
 /* let foreground modules (flags, friends, visitors) win: decide after every listener of this event ran */
 const x=e.clientX,y=e.clientY;setTimeout(()=>{if(e.flagHit||e.sfxHit)return;e.flagHit=true;showCard(i,x,y);},0);});

/* ---------- Per-frame hook (no allocations) ---------- */
function syncSky(){if(!skyObj||!refA1||!refA2)return;const pa=skyObj.geometry.attributes.position;if(pa.version===skyVer)return;
 const arr=pa.array;_b1.fromArray(arr,ref1*3);_b2.fromArray(arr,ref2*3);if(_b1.lengthSq()<1||_b2.lengthSq()<1)return;skyVer=pa.version;_b1.normalize();_b2.normalize();
 frameOf(refA1,refA2,_x,_y,_z,_m1);frameOf(_b1,_b2,_bx,_by,_bz,_m2);_m1.transpose();_m2.multiply(_m1);skyRot.setFromRotationMatrix(_m2);skyRotInv.copy(skyRot).invert();
 let changed=false;for(let k=firstStar;k<N;k++){const o=objects[k];if(o.catIdx<0)continue;_v.fromArray(arr,o.catIdx*3);const far=_v.lengthSq()>25e6;const tier=far?2:0;if(aTier[k]!==tier){aTier[k]=tier;geo.attributes.tier.needsUpdate=true;}if(far)continue;
  _v.normalize().applyQuaternion(skyRotInv).multiplyScalar(R_OBJ);if(_v.distanceToSquared(o.local)>1e-4){o.local.copy(_v);pos[k*3]=_v.x;pos[k*3+1]=_v.y;pos[k*3+2]=_v.z;changed=true;}}
 if(changed)geo.attributes.position.needsUpdate=true;}
let frameRect=null;
function place(el,world,dy){const cam=S.camera;_w.copy(world).applyMatrix4(cam.matrixWorldInverse);if(_w.z>=0)return false;_w.copy(world).project(cam);if(_w.z>1||Math.abs(_w.x)>1.05||Math.abs(_w.y)>1.05)return false;
 const r=frameRect;el.style.transform=`translate(${Math.round(r.left+(_w.x+1)/2*r.width)}px,${Math.round(r.top+(1-_w.y)/2*r.height+dy)}px) translate(-50%,-50%)`;return true;}
S.hooks.push(function(t,s,info){
 syncSky();if(skyObj)holder.quaternion.copy(skyObj.quaternion).multiply(skyRot);holder.updateMatrixWorld(true);S.camera.updateMatrixWorld();
 const ov=!!info?.isOverview,fov=S.camera.fov||43,U=objMat.uniforms;
 U.fovScale.value=Math.max(.8,Math.min(2,43/fov));U.time.value=t;U.motion.value=reduced?0:1;U.ratio.value=S.renderer.getPixelRatio();
 const want=ov||fov<36?1:0;U.extra.value+=(want-U.extra.value)*.08;if(Math.abs(want-U.extra.value)<.01)U.extra.value=want;
 mwMat.uniforms.strength.value=ov?.26:.34;
 /* constellations */
 const conWant=conMode===true||(conMode===null&&ov)?1:0;conFade+=(conWant-conFade)*.1;if(Math.abs(conWant-conFade)<.01)conFade=conWant;
 conLines.visible=conFade>0;conMat.opacity=conFade*.42;
 if(conFade>.5)frameRect=S.canvas.getBoundingClientRect();
 for(const c of cons){const show=conFade>.5&&(c.world.copy(c.cen).applyMatrix4(holder.matrixWorld),place(c.el,c.world,0));if(show!==c.shown){c.shown=show;c.el.hidden=!show;}}
 /* focus */
 const now=performance.now();
 if(focusIdx>=0&&now<focusUntil){ring.visible=true;const o=objects[focusIdx];ringGeo.attributes.position.array[0]=o.local.x;ringGeo.attributes.position.array[1]=o.local.y;ringGeo.attributes.position.array[2]=o.local.z;ringGeo.attributes.position.needsUpdate=true;
  const pulse=reduced?1:1+.18*Math.sin(t*.008);ringMat.size=Math.max(46,o.size*U.fovScale.value*1.9)*pulse*U.ratio.value;ringMat.opacity=Math.min(1,(focusUntil-now)/600);
  _w.copy(o.local).applyMatrix4(holder.matrixWorld);const onScreen=screenOf(focusIdx,_s)&&_s.x>.03&&_s.x<.97&&_s.y>.03&&_s.y<.97;
  if(onScreen)pointer.hidden=true;else{_q.copy(_w).applyMatrix4(S.camera.matrixWorldInverse);let ax=_q.x,ay=-_q.y;if(_q.z>0&&Math.abs(ax)+Math.abs(ay)<1e-3)ax=1;const ang=Math.atan2(ay,ax),r=S.canvas.getBoundingClientRect(),hw=Math.max(10,r.width/2-pointerW/2-10),hh=Math.max(10,r.height/2-pointerH/2-10),k=Math.min(hw/Math.max(1e-6,Math.abs(Math.cos(ang))),hh/Math.max(1e-6,Math.abs(Math.sin(ang))));
   /* slide inward along the arrow's direction until the pill no longer covers HUD buttons, panels, planet labels or a speech bubble */
   const ox=r.left+r.width/2,oy=r.top+r.height/2,ca=Math.cos(ang),sa=Math.sin(ang),obs=pointerObstacles(now);let px=ox+ca*k,py=oy+sa*k,best=Infinity;
   const xl=r.left+pointerW/2+8,xr=r.right-pointerW/2-8,yt=r.top+pointerH/2+8,yb=r.bottom-pointerH/2-8;
   for(let f=1;f>.15;f-=.05)for(const t of [0,-36,36,-72,72,-120,120,-170,170]){const qx=Math.max(xl,Math.min(xr,ox+ca*k*f-sa*t)),qy=Math.max(yt,Math.min(yb,oy+sa*k*f+ca*t)),a=overlapArea(qx-pointerW/2,qy-pointerH/2,qx+pointerW/2,qy+pointerH/2,obs,4);
    const sc=a*100+Math.hypot(qx-ox-ca*k,qy-oy-sa*k);if(sc<best){best=sc;px=qx;py=qy;}}
   pointer.style.transform=`translate(${Math.round(px)}px,${Math.round(py)}px) translate(-50%,-50%)`;pArrow.style.transform=`rotate(${ang}rad)`;pointer.hidden=false;}}
 else if(focusIdx>=0){focusIdx=-1;U.hi.value=-1;ring.visible=false;pointer.hidden=true;}
});

/* ---------- Public API ---------- */
function find(id){if(id==null)return -1;const i=byId.get(String(id).toLowerCase().replace(/^(deepsky|star):/,''));return i==null?-1:i;}
window.DeepSky={objects,
 focus(id){const i=find(id);if(i<0)return false;focusIdx=i;focusUntil=performance.now()+6000;objMat.uniforms.hi.value=i;pText.textContent=`${objects[i].emoji} ${objects[i].nameKo} 여기 있어요`;const was=pointer.hidden;pointer.hidden=false;pointerW=pointer.offsetWidth||180;pointerH=pointer.offsetHeight||34;pointer.hidden=was;return true;},
 open(id){const i=find(id);if(i<0)return false;showCard(i);return true;},
 /* true if a tap at client (x,y) would open a fact card (lets spacefx skip e.g. a new-year burst there) */
 hitTest(x,y,touch){return pick(x,y,touch!==false)>=0;},
 setConstellations(v){conMode=v===true?true:v===false?false:null;},
 get typeNames(){return Object.fromEntries(Object.entries(TYPE).map(([k,v])=>[k,v[0]]));},
 formatLy:fmtLy};
})();

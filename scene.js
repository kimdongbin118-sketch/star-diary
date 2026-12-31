(function(){
'use strict';
const canvas=document.getElementById('space'),error=document.getElementById('renderError');
try{
const T=window.THREE;if(!T)throw Error('Three.js not loaded');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
const touchDevice=matchMedia('(pointer: coarse)').matches;renderer.setPixelRatio(Math.min(devicePixelRatio,touchDevice?1.5:1.7));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;
const scene=new T.Scene();scene.background=new T.Color('#0b0a24');
const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.05,6000);
const world=new T.Group(),foreground=new T.Group(),overview=new T.Group();scene.add(world,foreground,overview);overview.visible=false;
const ambient=new T.AmbientLight('#bed2e0',.065),sun=new T.DirectionalLight('#fff2df',2.8);scene.add(ambient,sun);sun.position.set(-40,30,50);
const fill=new T.PointLight('#c9b8ff',28,24,2);fill.position.set(-5,3,12);scene.add(fill);
const shipLight=new T.PointLight('#fff0dd',42,25,2);shipLight.position.set(6,6,12);scene.add(shipLight);
const planetMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:1,metalness:0});
const planet=new T.Mesh(new T.SphereGeometry(7,112,72),planetMat);world.add(planet);
const textures={};const loader=new T.TextureLoader(),SRC={...(window.PLANET_TEXTURES||{}),...(window.PLANET_TEXTURES2||{})};const prepTex=x=>{x.colorSpace=T.SRGBColorSpace;x.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return x;};
for(const id of ['mars','jupiter','earth','mercury','venus','saturn','uranus','neptune','moon'])if(SRC[id])textures[id]=prepTex(loader.load(SRC[id]));
/* No public map is bundled for Pluto/Ceres: stylised textures that only mark their best-known real features (Pluto's bright Tombaugh Regio "heart", Ceres' bright Occator spots). */
function paintTexture(base,draw){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,512,256);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let i=0;i<260;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${.04+rnd()*.06})`;g.beginPath();g.arc(rnd()*512,rnd()*256,2+rnd()*16,0,7);g.fill();}draw(g,rnd);return prepTex(new T.CanvasTexture(c));}
textures.pluto=paintTexture('#c9a888',g=>{g.fillStyle='#f4e9dc';g.beginPath();g.moveTo(300,150);g.bezierCurveTo(250,110,262,70,296,78);g.bezierCurveTo(310,80,318,92,320,100);g.bezierCurveTo(324,88,334,76,350,78);g.bezierCurveTo(382,84,372,124,300,150);g.fill();g.fillStyle='#6b4a3a';g.fillRect(0,150,200,26);});
textures.ceres=paintTexture('#8f8a84',g=>{g.fillStyle='#ffffff';for(const [x,y,r] of [[250,96,5],[262,100,3],[258,92,2]]){g.beginPath();g.arc(x,y,r,0,7);g.fill();}});
const PLANETS=Object.keys(textures),SD=window.SOLAR_DATA||{planets:{},moons:{}};
// Departure Earth is framed beside the spacecraft; visual distances are compressed like the target.
camera.layers.enable(1);ambient.layers.enable(1);
const departureEarth=new T.Group();world.add(departureEarth);
const earthSurface=new T.Mesh(new T.SphereGeometry(6.8,96,64),new T.MeshPhongMaterial({map:textures.earth,color:'#ffffff',shininess:12,specular:'#182a40',emissive:'#06111b',emissiveIntensity:.17}));earthSurface.layers.set(1);earthSurface.rotation.z=.409;departureEarth.add(earthSurface);
const earthLight=new T.DirectionalLight('#fff5e5',0);/* lights are not layer-limited; the sun key light already shades Earth */earthLight.layers.set(1);earthLight.target=departureEarth;scene.add(earthLight);
const atmosphere=new T.Mesh(new T.SphereGeometry(6.94,72,48),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying vec3 v;void main(){float rim=pow(1.0-max(dot(normalize(n),normalize(v)),0.0),3.5);gl_FragColor=vec4(.13,.42,.82,rim*.55);}'}));atmosphere.layers.set(1);departureEarth.add(atmosphere);
const earthLabel=document.createElement('div');earthLabel.className='target-tag';earthLabel.innerHTML='지구<small>우리의 출발지</small>';earthLabel.hidden=true;document.body.appendChild(earthLabel);
const starMat=new T.ShaderMaterial({uniforms:{t:{value:0},tint:{value:new T.Color('#d3e8ff')}},vertexShader:'varying vec3 n;varying vec3 vn;varying vec3 vp;void main(){n=normal;vn=normalMatrix*normal;vec4 mv=modelViewMatrix*vec4(position,1.0);vp=-mv.xyz;gl_Position=projectionMatrix*mv;}',fragmentShader:'varying vec3 n;varying vec3 vn;varying vec3 vp;uniform float t;uniform vec3 tint;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}void main(){float g=h(floor(n*170.0+vec3(t*.03)));float bands=sin(n.x*39.0+sin(n.y*25.0)*2.0)*.04;float limb=.35+.65*pow(max(dot(normalize(vn),normalize(vp)),0.0),.5);gl_FragColor=vec4(tint*(.78+g*.22+bands)*limb,1.0);}'});
function glowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'rgba(255,255,255,.8)');a.addColorStop(.25,'rgba(255,255,255,.3)');a.addColorStop(.6,'rgba(255,255,255,.04)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);}
const corona=new T.Sprite(new T.SpriteMaterial({map:glowTexture(),color:'#a3c8ff',blending:T.AdditiveBlending,depthWrite:false,opacity:.5}));corona.scale.set(30,30,1);world.add(corona);
// All sky points come from the HYG J2000 catalog. Position changes include geometric parallax.
const catalog=window.STAR_CATALOG||[],skyPositions=new Float32Array(catalog.length*3),skyColors=new Float32Array(catalog.length*3),skySizes=new Float32Array(catalog.length);
const catalogEcl=catalog.map(s=>Astro.eqToEcl(s.slice(0,3)));for(let i=0;i<catalog.length;i++){const ci=catalog[i][4],color=new T.Color(ci<0?'#b3ccff':ci<.5?'#d6e3ff':ci<1?'#f4eddf':'#ffd1a0');skyColors.set([color.r,color.g,color.b],i*3);skySizes[i]=Math.max(.8,3.9-catalog[i][3]*.45);}
const skyGeometry=new T.BufferGeometry();skyGeometry.setAttribute('position',new T.BufferAttribute(skyPositions,3));skyGeometry.setAttribute('color',new T.BufferAttribute(skyColors,3));skyGeometry.setAttribute('size',new T.BufferAttribute(skySizes,1));
const skyMaterial=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,uniforms:{ratio:{value:renderer.getPixelRatio()}},vertexShader:'attribute float size;uniform float ratio;varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=size*ratio;}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.06,d);gl_FragColor=vec4(c,a*.85);}'});
const sky=new T.Points(skyGeometry,skyMaterial);sky.frustumCulled=false;scene.add(sky);
// Cozy toon look: 3-step gradient + soft ink outlines. Original "콩알호" bean ship (own design).
const toonRamp=new T.DataTexture(new Uint8Array([110,190,255]),3,1,T.RedFormat);toonRamp.minFilter=toonRamp.magFilter=T.NearestFilter;toonRamp.needsUpdate=true;
function toon(color,extra={}){return new T.MeshToonMaterial({color,gradientMap:toonRamp,...extra});}
const inkMat=new T.MeshBasicMaterial({color:'#3b2b4f',side:T.BackSide});
function outline(m,k=1.07){const o=new T.Mesh(m.geometry,inkMat);o.scale.setScalar(k);o.userData.ink=true;m.add(o);return m;}
function starShape(r1=1,r2=.5,n=5){const s=new T.Shape();for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2-Math.PI/2,r=i%2?r2:r1;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r);}return s;}
function starGeo(r1=1,r2=.5,depth=.3){const g=new T.ExtrudeGeometry(starShape(r1,r2),{depth,bevelEnabled:true,bevelSize:r1*.12,bevelThickness:r1*.12,bevelSegments:3});g.center();return g;}
const ship=new T.Group();foreground.add(ship);
const paintMat=toon('#ff9f8a'),creamMat=toon('#fff4dc'),mintMat=toon('#6fd6b4'),glassMat=new T.MeshPhongMaterial({color:'#bfe9ff',transparent:true,opacity:.22,shininess:120,specular:'#ffffff',depthWrite:false}),yellowMat=toon('#ffd96b',{emissive:'#ffb800',emissiveIntensity:.25}),pinkMat=toon('#ff8fb1');
function part(geo,mat,pos,parent=ship,ink=1.06){const m=new T.Mesh(geo,mat);m.position.set(...pos);parent.add(m);if(ink)outline(m,ink);return m;}
const hull=part(new T.SphereGeometry(1.25,40,28),paintMat,[0,0,0]);hull.scale.set(1,.86,1.75);const nose=part(new T.SphereGeometry(.62,28,20),creamMat,[0,-.05,-1.85]);nose.scale.set(1,.92,.9);part(new T.TorusGeometry(.6,.08,10,36),pinkMat,[0,-.05,-1.55],ship,0);
part(new T.TorusGeometry(1.2,.16,14,48),creamMat,[0,-.05,0],ship,1.08).rotation.x=Math.PI/2;
const dome=part(new T.SphereGeometry(.92,32,20,0,Math.PI*2,0,Math.PI/2),glassMat,[0,.7,-.3],ship,0);
part(new T.TorusGeometry(.92,.1,10,40),creamMat,[0,.7,-.3]).rotation.x=Math.PI/2;
for(const x of [-1,1]){const fin=part(new T.SphereGeometry(.7,24,16),mintMat,[x*1.35,-.25,.7]);fin.scale.set(1,.2,.62);fin.rotation.y=x*-.45;
 const ear=part(new T.ConeGeometry(.28,.7,16),mintMat,[x*.55,.55,1.35]);ear.rotation.set(.9,0,x*-.5);
 part(new T.SphereGeometry(.09,10,8),x<0?pinkMat:yellowMat,[x*1.62,-.2,.95],ship,0);}
for(let i=0;i<6;i++){const a=i/6*Math.PI*2;part(new T.SphereGeometry(.07,10,8),i%2?yellowMat:pinkMat,[Math.cos(a)*1.38,-.05,Math.sin(a)*1.38*1.2],ship,0);}
part(new T.CylinderGeometry(.42,.55,.42,24),toon('#b9a7f0'),[0,-.1,1.72]).rotation.x=Math.PI/2;
const plume=new T.Mesh(new T.ConeGeometry(.42,1.5,20,1,true),new T.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));plume.rotation.x=-Math.PI/2;plume.scale.set(.75,.8,.75);plume.position.set(0,-.1,2.55);plume.userData.plume=true;ship.add(plume);
const plume2=new T.Mesh(new T.ConeGeometry(.22,.9,16,1,true),new T.MeshBasicMaterial({color:'#fff6d8',transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));plume2.rotation.x=-Math.PI/2;plume2.position.set(0,-.1,2.35);plume2.userData.plume=true;ship.add(plume2);
part(new T.CylinderGeometry(.03,.03,.7,8),creamMat,[.35,1.6,.25],ship,0);const tipStar=part(starGeo(.2,.09,.08),yellowMat,[.35,2.02,.25],ship,1.12);tipStar.userData.spin=true;
const shipHead=new T.Group();shipHead.position.set(0,.72,-.3);ship.add(shipHead); // cockpit seat (Momo sits here)
ship.position.set(0,-1.6,5);ship.scale.setScalar(.88);const shipAim=new T.Matrix4(),shipQ=new T.Quaternion(),shipYawBias=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),0),shipRoll=new T.Quaternion();
const dustCount=260,dustPos=new Float32Array(dustCount*3);for(let i=0;i<dustCount;i++)dustPos.set([(Math.random()-.5)*60,(Math.random()-.5)*36,-Math.random()*120+12],i*3);
const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(dustPos,3));const dust=new T.Points(dustGeo,new T.PointsMaterial({color:'#e6ddff',size:.22,map:new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return c;})()),transparent:true,opacity:.7,depthWrite:false}));dust.frustumCulled=false;foreground.add(dust);let lastP=0;
let width=0,height=0,routeKey='',lastSky=-1,planetId='',isOverview=false,lastView='flight',yaw=0,pitch=0,zoom=43,pointer=null,scrubbing=false,overviewScale=1;
let routeCurve=null,routePts=[],progressTube=null,glowTube=null,shipMarker=null,shipGlow=null,nowMarker=null,originMarker=null,destinationMarker=null,sunMarker=null,mapBodies=[];const mapCenter=new T.Vector3(),skyRotation=new T.Quaternion(),UP=new T.Vector3(0,1,0);
const CAM_SIDE=1.3,lookTarget=new T.Vector3(),KEY_DIR=new T.Vector3(-.55,.45,.7).normalize(),viewRotation=new T.Quaternion(),lookMatrix=new T.Matrix4();
const vec=a=>new T.Vector3(a[0],a[2],-a[1]); // ecliptic Z is scene up
function disposeGroup(g){while(g.children.length){const o=g.children[0];g.remove(o);o.traverse(x=>{x.geometry?.dispose();if(x.material)for(const m of [].concat(x.material))m.dispose();});}}
function line(points,color,opacity=1){return new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity}));}
// Route curve sampled by the same index parameter as Astro.sample, so map marker == flight progress.
class RouteCurve extends T.Curve{constructor(pts){super();this.pts=pts;}getPoint(t,o=new T.Vector3()){const n=this.pts.length-1,f=Math.min(1,Math.max(0,t))*n,i=Math.min(n-1,Math.floor(f));return o.copy(this.pts[i]).lerp(this.pts[i+1],f-i);}getPointAt(u,o){return this.getPoint(u,o);}getTangentAt(u,o){return this.getTangent(u,o);}}
const glowMap=glowTexture();
function glowSprite(color,size,opacity=.7){const g=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity}));g.scale.set(size,size,1);return g;}
function buildOverview(r){disposeGroup(overview);mapBodies=[];const max=Math.max(...r.points.map(p=>Astro.norm(p)),1);overviewScale=r.kind==='cislunar'?7/Math.max(r.length,1e-6):14/max;routePts=r.points.map(p=>vec(p).multiplyScalar(overviewScale));routeCurve=new RouteCurve(routePts);
const solar=r.kind==='kepler'||r.kind==='geometric';
const grid=new T.PolarGridHelper(14,12,5,96,'#1b4256','#10283a');grid.material.transparent=true;grid.material.opacity=.45;grid.material.depthWrite=false;overview.add(grid);
overview.add(new T.Mesh(new T.TubeGeometry(routeCurve,256,.05,8,false),new T.MeshBasicMaterial({color:'#2a7e98',transparent:true,opacity:.5,depthWrite:false})));
progressTube=new T.Mesh(new T.TubeGeometry(routeCurve,256,.085,8,false),new T.MeshBasicMaterial({color:'#7ff6ff'}));glowTube=new T.Mesh(new T.TubeGeometry(routeCurve,256,.26,8,false),new T.MeshBasicMaterial({color:'#22c8e6',transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false}));overview.add(glowTube,progressTube);
const ball=(c,size)=>new T.Mesh(new T.SphereGeometry(size,20,16),new T.MeshBasicMaterial({color:c}));
sunMarker=new T.Group();sunMarker.add(ball('#ffd98f',.34),glowSprite('#ffbf66',3.2,.85));overview.add(sunMarker);
originMarker=new T.Group();originMarker.add(ball('#5ef2ff',.11),glowSprite('#5ef2ff',.9,.6));originMarker.position.copy(routePts[0]);overview.add(originMarker);
destinationMarker=new T.Group();const ring=new T.Mesh(new T.TorusGeometry(.42,.035,8,48),new T.MeshBasicMaterial({color:'#ffbe5c'}));ring.userData.billboard=true;destinationMarker.add(ring,ball('#ffbe5c',.13),glowSprite('#ffbe5c',1.5,.7));destinationMarker.position.copy(routePts.at(-1));overview.add(destinationMarker);
shipMarker=new T.Group();const hull=new T.Mesh(new T.ConeGeometry(.17,.55,16),new T.MeshBasicMaterial({color:'#ffffff'}));shipMarker.add(hull);shipGlow=glowSprite('#7ff6ff',1.8,.9);shipMarker.add(shipGlow);overview.add(shipMarker);
nowMarker=new T.Group();nowMarker.add(new T.Mesh(new T.OctahedronGeometry(.15),new T.MeshBasicMaterial({color:'#ffbe5c'})),glowSprite('#ffbe5c',.9,.6));overview.add(nowMarker);
if(solar){const near=id=>id==='moon'?'earth':id,route=[near(r.origin),near(r.target)];
 for(const id of ['mercury','venus','earth','mars','ceres','jupiter','saturn','uranus','neptune','pluto']){const a=Astro.elements[id][0][0];if(!route.includes(id)&&a>max*1.35)continue;const period=365.256*Math.pow(a,1.5),pts=Array.from({length:257},(_,i)=>vec(Astro.planet(id,r.epoch+i/256*period*Astro.DAY)).multiplyScalar(overviewScale));overview.add(line(pts,id===route[1]?'#7a6440':id==='pluto'||id==='ceres'?'#25394a':'#2c4a5e',.8));
  const size={jupiter:.46,saturn:.42,uranus:.34,neptune:.34,ceres:.16,pluto:.16,mercury:.2}[id]||.28;const body=new T.Mesh(new T.SphereGeometry(size,32,20),new T.MeshBasicMaterial({map:textures[id]}));if(id==='saturn'){const rg=new T.Mesh(new T.RingGeometry(size*1.35,size*2.2,48),new T.MeshBasicMaterial({color:'#d8c49a',side:T.DoubleSide,transparent:true,opacity:.7}));rg.rotation.x=-Math.PI/2+.45;body.add(rg);}overview.add(body);mapBodies.push({id,mesh:body});}
 // Main asteroid belt (2.1–3.3 AU) and Kuiper belt (30–50 AU): illustrative random points, not catalogued objects.
 const belt=(n,a0,a1,color,size)=>{const g=new Float32Array(n*3);let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const a=(a0+(a1-a0)*rnd())*overviewScale,th=rnd()*Math.PI*2;g.set([Math.cos(th)*a,(rnd()-.5)*.08*a,Math.sin(th)*a],i*3);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(g,3));overview.add(new T.Points(geo,new T.PointsMaterial({color,size,transparent:true,opacity:.6,depthWrite:false})));};
 if(max>1.8&&max<40)belt(900,2.1,3.3,'#a89c88',.05);if(max>20)belt(1400,30,50,'#7f8fb0',.07);}
mapCenter.set(0,0,0);if(!solar)mapCenter.copy(routePts[0]).add(routePts.at(-1)).multiplyScalar(.5);

}
function updateSky(r,p,t){if(t-lastSky<350)return;lastSky=t;const observer=Astro.mul(Astro.sample(r,p),1/Astro.PC);for(let i=0;i<catalog.length;i++){const a=Astro.sub(catalogEcl[i],observer),v=Astro.norm(a)<1e-6?new T.Vector3(0,0,1e7):vec(a).normalize().multiplyScalar(2000);v.applyQuaternion(viewRotation);skyPositions.set([v.x,v.y,v.z],i*3);}skyRotation.copy(viewRotation);skyGeometry.attributes.position.needsUpdate=true;}
const labelPool=[];function mapLabel(i,cls){if(!labelPool[i]){const el=document.createElement('div');el.hidden=true;document.body.appendChild(el);labelPool[i]=el;}labelPool[i].className='target-tag route-label '+(cls||'');return labelPool[i];}
function positionLabel(tag,position,visible,dy=0){const v=position.clone().project(camera);const px=(v.x+1)/2*width;tag.classList.toggle('flip',px>width-170);tag.style.left=px+'px';tag.style.top=((-v.y+1)/2*height+dy)+'px';tag.hidden=!visible||v.z>1||Math.abs(v.x)>.9||Math.abs(v.y)>.85;}
function targetPixel(){const tag=document.getElementById('planetLabel');positionLabel(tag,planet.position.clone().add(new T.Vector3(7.4*planet.scale.x,0,0)),!isOverview);}
function resize(){width=innerWidth;height=innerHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
function toScreen(v3){const v=v3.clone().project(camera);return{x:(v.x+1)/2*width,y:(-v.y+1)/2*height,behind:v.z>1};}
function routeHit(x,y,from=null){let best={p:0,dist:Infinity,score:Infinity},prev=null;const n=routePts.length-1;for(let i=0;i<=n;i++){const cur=toScreen(routePts[i]);if(prev&&!prev.behind&&!cur.behind){const dx=cur.x-prev.x,dy=cur.y-prev.y,l2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-prev.x)*dx+(y-prev.y)*dy)/l2)),d=Math.hypot(x-prev.x-dx*t,y-prev.y-dy*t);const q=(i-1+t)/n,score=d+(from===null?0:40*Math.abs(q-from));if(score<best.score)best={p:q,dist:d,score};}prev=cur;}return best;}
function shipHit(x,y){if(!shipMarker)return Infinity;const sp=toScreen(shipMarker.position);return sp.behind?Infinity:Math.hypot(x-sp.x,y-sp.y);}
const touches=new Map();let pinch0=0,zoom0=43;
canvas.addEventListener('pointerdown',e=>{if(e.isPrimary){touches.clear();pinch0=0;}touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size>=2){const [a,b]=[...touches.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);zoom0=zoom;pointer=null;scrubbing=false;canvas.classList.remove('scrubbing');return;}try{canvas.setPointerCapture(e.pointerId);}catch(_){}if(isOverview&&routePts.length){const touch=e.pointerType!=='mouse',h=routeHit(e.clientX,e.clientY),ship=shipHit(e.clientX,e.clientY);if(ship<(touch?44:30)||h.dist<(touch?28:16)){scrubbing=true;canvas.classList.add('scrubbing');if(ship>=(touch?44:30))Game.scrub(h.p);return;}}pointer={x:e.clientX,y:e.clientY,id:e.pointerId};});
canvas.addEventListener('pointermove',e=>{if(touches.has(e.pointerId))touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size>=2){const [a,b]=[...touches.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0>0)zoom=Math.max(22,Math.min(70,zoom0*pinch0/d));return;}if(scrubbing){if(!isOverview){scrubbing=false;return;}Game.scrub(routeHit(e.clientX,e.clientY,Game.snapshot().progress).p);return;}if(!pointer){if(isOverview&&e.pointerType==='mouse'&&routePts.length){const near=shipHit(e.clientX,e.clientY)<30||routeHit(e.clientX,e.clientY).dist<16;canvas.classList.toggle('scrub-hover',near);}return;}yaw-=(e.clientX-pointer.x)*.004;pitch=Math.max(-.7,Math.min(.7,pitch+(e.clientY-pointer.y)*.003));pointer.x=e.clientX;pointer.y=e.clientY;});
addEventListener('blur',()=>{touches.clear();pinch0=0;pointer=null;scrubbing=false;});
const endPointer=e=>{touches.delete(e?.pointerId);if(touches.size>=2){const [a,b]=[...touches.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);zoom0=zoom;}else pinch0=0;pointer=null;scrubbing=false;canvas.classList.remove('scrubbing');};canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(26,Math.min(68,zoom+e.deltaY*.025));},{passive:false});
document.getElementById('resetView').onclick=()=>{yaw=pitch=0;zoom=43;};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();error.hidden=false;});canvas.addEventListener('webglcontextrestored',()=>location.reload());
const hooks=[];window.Space={T,scene,camera,renderer,canvas,world,foreground,planet,ship,shipHead,paintMat,departureEarth,toon,outline,starGeo,glowTexture,hooks,get moons(){return moons;},get originId(){return originId;},get isOverview(){return isOverview;},get size(){return{width,height};}};
let originId='',depSat=null,depUra=null;
// Rings: Saturn uses the Solar System Scope strip (C ring inner edge → A ring outer edge); Uranus gets a faint hand-drawn ring set.
const ringPivot=new T.Group();planet.add(ringPivot);
function ringMesh(inner,outer,tex,opacity){const g=new T.RingGeometry(inner,outer,160,1),uv=g.attributes.uv,pos=g.attributes.position,v=new T.Vector3();for(let i=0;i<uv.count;i++){v.fromBufferAttribute(pos,i);uv.setXY(i,(v.length()-inner)/(outer-inner),.5);}const m=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,transparent:true,opacity,side:T.DoubleSide,depthWrite:false,roughness:1,metalness:0}));m.rotation.x=-Math.PI/2;return m;}
let saturnRing=null,uranusRing=null;
function uranusRingTex(){const c=document.createElement('canvas');c.width=256;c.height=4;const g=c.getContext('2d');for(const [x,w,a] of [[10,3,.5],[40,2,.4],[70,2,.4],[120,3,.5],[200,8,.9],[250,3,.5]]){g.fillStyle=`rgba(200,225,235,${a})`;g.fillRect(x,0,w,4);}return new T.CanvasTexture(c);}
const VIEW_TILT={saturn:[.42,.3],uranus:[1.2,.25]};const RAD=Math.PI/180;
const moonPivot=new T.Group();world.add(moonPivot);const moons=[];const moonTags=[];
function setupBody(id){planet.scale.setScalar(id==='saturn'?.6:id==='uranus'?.9:1);
 if(id)planetMat.map=textures[id],planetMat.needsUpdate=true;
 const tilt=SD.planets[id]?.axialTiltDeg||0,deg=tilt>90?180-tilt:tilt,[tx,tz]=VIEW_TILT[id]||[.15,Math.min(deg,30)*RAD];planet.rotation.order='ZXY';planet.rotation.x=tx;planet.rotation.z=tz;moonPivot.rotation.set(tx,0,tz,'ZXY');
 if(id==='saturn'&&!saturnRing&&SRC.saturnRing){const tex=prepTex(loader.load(SRC.saturnRing)),R=7/60268;saturnRing=ringMesh(74658*R,136775*R,tex,1);ringPivot.add(saturnRing);}
 if(id==='uranus'&&!uranusRing){const R=7/25559;uranusRing=ringMesh(41837*R,51149*R,uranusRingTex(),.55);ringPivot.add(uranusRing);}
 if(saturnRing)saturnRing.visible=id==='saturn';if(uranusRing)uranusRing.visible=id==='uranus';
 for(const m of moons){moonPivot.remove(m);m.geometry.dispose();}moons.length=0;moonTags.forEach(t=>t.hidden=true);
 // Real moons of this body: real period & size order; orbit radii are compressed for the screen.
 const list=Object.entries(SD.moons||{}).filter(([,m])=>m.parent===id).sort((a,b)=>a[1].aKm-b[1].aKm);
 list.forEach(([mid,m],i)=>{const size=Math.max(.32,Math.min(1.5,.45*Math.log10(m.radiusKm)-.3));const mat=mid==='moon'&&textures.moon?new T.MeshStandardMaterial({map:textures.moon,roughness:1}):toon(m.color);const mesh=new T.Mesh(new T.SphereGeometry(size,28,18),mat);mesh.userData={pick:'moonfact',id:mid,name:m.nameKo,fact:m.factKo,period:m.periodDays,orbit:7*planet.scale.x*(1.75+i*.62)+(id==='saturn'?5.5:id==='uranus'?3:0),phase:i*2.1};moonPivot.add(mesh);moons.push(mesh);
  if(!moonTags[i]){const el=document.createElement('div');el.className='target-tag moon-tag';el.hidden=true;document.body.appendChild(el);moonTags[i]=el;}moonTags[i].innerHTML=`${m.nameKo}<small>${SD.planets[id]?.nameKo||''}의 위성</small>`;});}
const moonTmp=new T.Vector3(),_cm=new T.Vector3(),_cp=new T.Vector3();
function updateMoons(epoch,D){moonPivot.position.copy(planet.position);const days=epoch/Astro.DAY,maxO=moons.reduce((a,m)=>Math.max(a,m.userData.orbit),0),k=maxO?Math.min(1,Math.max(.35,(D+ship.position.z-7*planet.scale.x-6)/maxO)):1;for(const m of moons){const u=m.userData,a=u.phase+2*Math.PI*days/u.period;m.position.set(Math.cos(a)*u.orbit*k,0,Math.sin(a)*u.orbit*k);m.updateMatrixWorld();m.getWorldPosition(moonTmp);m.visible=D<700&&moonTmp.z<ship.position.z-3;}}
function moonLabels(){moons.forEach((m,i)=>{const tag=moonTags[i];if(!tag)return;m.getWorldPosition(moonTmp);_cm.subVectors(moonTmp,camera.position);const dm=_cm.length();_cm.divideScalar(dm);_cp.subVectors(planet.position,camera.position);const tt=_cp.dot(_cm),R=7*planet.scale.x,behind=tt>0&&tt<dm&&(_cp.lengthSq()-tt*tt)<R*R;const near=lastDisplayDistance<160&&!isOverview&&m.visible&&!behind;positionLabel(tag,moonTmp,near&&(width>=640||i<2),-18);});}
let lastDisplayDistance=1100;
let lastFrame=0,lastTag=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame(t){requestAnimationFrame(frame);if(document.hidden||t-lastFrame<32)return;lastFrame=t;const s=Game.snapshot(),r=s.route,p=s.progress;
if(s.view!==lastView){lastView=s.view;isOverview=s.view==='map';scrubbing=false;pointer=null;canvas.classList.remove('scrubbing');yaw=pitch=0;zoom=43;canvas.classList.remove('scrub-hover');}
const key=`${r.epoch}-${r.origin}-${r.target}`;if(key!==routeKey){routeKey=key;buildOverview(r);lastSky=-1;}
if(planetId!==s.destination.id){planetId=s.destination.id;const stellar=!PLANETS.includes(planetId);setupBody(stellar?null:planetId);planet.material=stellar?starMat:planetMat;if(!stellar){planetMat.map=textures[planetId];planetMat.needsUpdate=true;}else{starMat.uniforms.tint.value.set(planetId==='alpha'?'#ffe4b7':planetId==='sirius'?'#c4dcff':'#d7e5ff');corona.material.color.copy(starMat.uniforms.tint.value);}corona.visible=stellar;}
const at=Astro.sample(r,p),epoch=r.epoch+p*r.days*Astro.DAY,target=Astro.position(r.target,epoch),delta=Astro.sub(target,at);if(Astro.norm(delta)<.0001){const prev=Astro.sample(r,.995);delta.splice(0,3,...Astro.sub(r.points.at(-1),prev));}
const forward=vec(delta).normalize();lookMatrix.lookAt(new T.Vector3(),forward,new T.Vector3(0,1,0));viewRotation.setFromRotationMatrix(lookMatrix).invert();
const ease=p<.97?p/.97:1,endD=11*Math.max(1,.95/camera.aspect)*(planetId==='saturn'?1.25:1),displayDistance=Math.exp(Math.log(1100)+(Math.log(endD)-Math.log(1100))*(ease*ease*(1.6-.6*ease)));planet.position.set(0,ship.position.y+1.7+(displayDistance+14)*.07,-displayDistance);corona.position.copy(planet.position);planet.rotation.y=(r.epoch/Astro.DAY+p*(r.days||20))*.25;updateMoons(r.epoch+p*(r.days||0)*Astro.DAY,displayDistance);lastDisplayDistance=displayDistance;
const lightDirection=vec(Astro.mul(target,-1)).normalize().applyQuaternion(viewRotation).multiplyScalar(.35).add(KEY_DIR).normalize();sun.position.copy(planet.position).addScaledVector(lightDirection,100);sun.target=planet;sun.updateMatrixWorld();starMat.uniforms.t.value=t/1000;
const earthDistance=8+900*Math.pow(p,1.15);if(r.origin!==originId){originId=r.origin;if(textures[originId]){earthSurface.material.map=textures[originId];earthSurface.material.needsUpdate=true;}atmosphere.visible=originId==='earth';earthSurface.rotation.z=originId==='earth'?.409:.2;earthLabel.innerHTML=`${Astro.names[originId]||''}<small>우리의 출발지</small>`;if(originId==='saturn'&&!depSat&&SRC.saturnRing){const R=6.8/60268;depSat=ringMesh(74658*R,136775*R,prepTex(loader.load(SRC.saturnRing)),1);depSat.layers.set(1);earthSurface.add(depSat);}if(originId==='uranus'&&!depUra){const R=6.8/25559;depUra=ringMesh(41837*R,51149*R,uranusRingTex(),.55);depUra.layers.set(1);earthSurface.add(depUra);}if(depSat)depSat.visible=originId==='saturn';if(depUra)depUra.visible=originId==='uranus';earthSurface.rotation.x=originId==='uranus'?1.2:originId==='saturn'?.42:0;}departureEarth.visible=!!textures[r.origin];const leave=Math.min(1,p/.18),le=leave*leave;departureEarth.position.set(-(width<640?6:11)-le*22,3.5+le*4,-6+le*34);departureEarth.visible=departureEarth.visible&&leave<1;
earthSurface.rotation.y=2.8+(r.epoch/Astro.DAY%1)*Math.PI*2+p*5;
const earthSunDirection=vec(Astro.mul(Astro.planet('earth',epoch),-1)).normalize().applyQuaternion(viewRotation).multiplyScalar(.35).add(KEY_DIR).normalize();earthLight.position.copy(departureEarth.position).addScaledVector(earthSunDirection,100);
updateSky(r,p,t);world.visible=foreground.visible=!isOverview;overview.visible=isOverview;
const panel=document.getElementById('previewControls'),off=panel.hidden?0:Math.round(Math.min(height*.3,panel.offsetHeight*(isOverview?.55:.3))),cv=camera.view;if(off){if(!cv?.enabled||cv.offsetY!==off||cv.fullWidth!==width||cv.fullHeight!==height)camera.setViewOffset(width,height,0,off,width,height);}else if(cv?.enabled)camera.clearViewOffset();
if(isOverview){const portrait=camera.aspect<1,fit=Math.max(1,(portrait?1.02:1.3)/camera.aspect),solar=r.kind==='kepler'||r.kind==='geometric',dist=solar?32:26;camera.position.set(mapCenter.x+Math.sin(yaw)*dist*fit*(portrait?.8:1),mapCenter.y+(17+pitch*22+(portrait?12:0))*fit,mapCenter.z+Math.cos(yaw)*dist*fit);camera.lookAt(mapCenter);
const seg=Math.round(p*256)*48;progressTube.geometry.setDrawRange(0,seg);glowTube.geometry.setDrawRange(0,seg);
routeCurve.getPoint(p,shipMarker.position);shipMarker.quaternion.setFromUnitVectors(UP,routeCurve.getTangent(Math.min(.998,Math.max(.002,p))).normalize());shipGlow.material.opacity=reduced?.8:.65+Math.sin(t*.006)*.25;
const real=s.realProgress;nowMarker.visible=!!(s.preview&&s.current&&!s.current.completed&&Math.abs(real-p)>.006);if(nowMarker.visible)routeCurve.getPoint(real,nowMarker.position);
destinationMarker.children[0].quaternion.copy(camera.quaternion);
const bodyEpoch=r.epoch+p*(r.days||0)*Astro.DAY;for(const b of mapBodies){b.mesh.position.copy(vec(Astro.planet(b.id,bodyEpoch)).multiplyScalar(overviewScale));b.mesh.rotation.y=t*.0004;}
sky.visible=true;sky.quaternion.copy(skyRotation).invert();}
else{sky.visible=true;sky.quaternion.identity();const R=width<640?17:14,cx=CAM_SIDE*(width<640?.55:1);camera.position.set(ship.position.x+cx*Math.cos(yaw)+Math.sin(yaw)*R,ship.position.y+2.6+pitch*9,ship.position.z+Math.cos(yaw)*R-cx*Math.sin(yaw));const w=Math.min(1,Math.abs(yaw)/1.1+Math.max(0,-pitch)*.6);lookTarget.set(0,ship.position.y+1.5,ship.position.z-40).lerp(ship.position,w);camera.lookAt(lookTarget);const moving=s.phase==='sailing'||s.preview,dp=Math.abs(p-lastP);lastP=p;const speed=reduced?0:(s.preview?Math.min(6,.25+dp*2500):moving?.25:0);if(speed){for(let i=0;i<dustCount;i++){let z=dustPos[i*3+2]+speed;if(z>12)z-=120;dustPos[i*3+2]=z;}dustGeo.attributes.position.needsUpdate=true;}dust.visible=moving;
ship.scale.setScalar(width<640?.7:.8);shipAim.lookAt(ship.position,planet.position,UP);shipQ.setFromRotationMatrix(shipAim).multiply(shipYawBias).multiply(shipRoll.setFromAxisAngle(new T.Vector3(0,0,1),reduced?0:Math.sin(t*.0009)*.05));ship.quaternion.slerp(shipQ,isFinite(lastP)?.12:1);ship.position.y=-1.6+(reduced?0:Math.sin(t*.0012)*.08);ship.children.forEach(c=>{if(c.userData.plume){c.visible=moving;c.scale.y=(c===plume?.8:1)*(1+(reduced?0:Math.sin(t*.03)*.12));}if(c.userData.spin)c.rotation.y=t*.002;});}
camera.fov=zoom;camera.updateProjectionMatrix();for(const h of hooks){try{h(t,s,{displayDistance,earthDistance,p,isOverview});}catch(err){console.error(err);}}renderer.render(scene,camera);
if(t-lastTag>(isOverview||s.preview?30:200)){lastTag=t;const tag=document.getElementById('planetLabel');tag.innerHTML=`${Astro.names[r.target]}<small>${p>=1?'관측 지점 도착':'남은 거리 '+Astro.distance(Astro.remaining(r,p))}</small>`;targetPixel();moonLabels();positionLabel(earthLabel,departureEarth.position.clone().add(new T.Vector3(7.1,0,0)),!isOverview&&departureEarth.visible&&p<.35);let li=0;const L=(cls,html,pos,vis,dy)=>{const el=mapLabel(li++,cls);if(el.innerHTML!==html)el.innerHTML=html;positionLabel(el,pos,isOverview&&vis,dy);};
if(isOverview){const solar=r.kind==='kepler'||r.kind==='geometric',hours=s.current?(s.current.arrivesAt-s.current.startedAt)/3600000:s.destination.hours;
 L('ship',`우주선<small>${Math.round(p*100)}% · ${s.current?.demo?Math.round(p*30)+'초':'D+'+Math.floor(p*hours/24)}</small>`,shipMarker.position,true,0);
 L('',`${Astro.names[r.target]} 도착 지점<small>남은 ${Astro.distance(Astro.remaining(r,p))}</small>`,destinationMarker.position,p<.985,0);
 L('',`${Astro.names[r.origin]} 출발 지점`,originMarker.position,p>.02&&!(nowMarker.visible&&s.realProgress<.05),0);
 L('now',s.realProgress<.05?`지금 위치<small>${Astro.names[r.origin]} 출발 직후</small>`:'지금 위치',nowMarker.position,nowMarker.visible,0);
 L('body','태양',sunMarker.position,solar&&width>=640,22);
 for(const b of mapBodies)L('body',Astro.names[b.id],b.mesh.position,width>=640||b.id===r.target,20);}
for(;li<labelPool.length;li++)labelPool[li].hidden=true;}
window.SceneStatus={webgl:true,mode:isOverview?'route':'flight',progress:p,displayDistance,earthVisible:departureEarth.visible&&!isOverview,earthDistance,starCount:catalog.length,routeKind:r.kind,planet:planetId,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
}
requestAnimationFrame(frame);
}catch(e){error.hidden=false;console.error('3D scene failed:',e);window.SceneStatus={webgl:false,error:e.message};}
})();

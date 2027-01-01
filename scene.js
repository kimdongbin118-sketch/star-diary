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
// shipBody holds the hull of the selected design (ships.js can swap it); plumes and the cockpit seat stay on ship.
const shipBody=new T.Group();shipBody.name='bean';ship.add(shipBody);
const paintMat=toon('#ff9f8a'),creamMat=toon('#fff4dc'),mintMat=toon('#6fd6b4'),glassMat=new T.MeshPhongMaterial({color:'#bfe9ff',transparent:true,opacity:.22,shininess:120,specular:'#ffffff',depthWrite:false}),yellowMat=toon('#ffd96b',{emissive:'#ffb800',emissiveIntensity:.25}),pinkMat=toon('#ff8fb1');
function part(geo,mat,pos,parent=shipBody,ink=1.06){const m=new T.Mesh(geo,mat);m.position.set(...pos);parent.add(m);if(ink)outline(m,ink);return m;}
const hull=part(new T.SphereGeometry(1.25,40,28),paintMat,[0,0,0]);hull.scale.set(1,.86,1.75);const nose=part(new T.SphereGeometry(.62,28,20),creamMat,[0,-.05,-1.85]);nose.scale.set(1,.92,.9);part(new T.TorusGeometry(.6,.08,10,36),pinkMat,[0,-.05,-1.55],shipBody,0);
part(new T.TorusGeometry(1.2,.16,14,48),creamMat,[0,-.05,0],shipBody,1.08).rotation.x=Math.PI/2;
const dome=part(new T.SphereGeometry(.92,32,20,0,Math.PI*2,0,Math.PI/2),glassMat,[0,.7,-.3],shipBody,0);
part(new T.TorusGeometry(.92,.1,10,40),creamMat,[0,.7,-.3]).rotation.x=Math.PI/2;
for(const x of [-1,1]){const fin=part(new T.SphereGeometry(.7,24,16),mintMat,[x*1.35,-.25,.7]);fin.scale.set(1,.2,.62);fin.rotation.y=x*-.45;
 const ear=part(new T.ConeGeometry(.28,.7,16),mintMat,[x*.55,.55,1.35]);ear.rotation.set(.9,0,x*-.5);
 part(new T.SphereGeometry(.09,10,8),x<0?pinkMat:yellowMat,[x*1.62,-.2,.95],shipBody,0);}
for(let i=0;i<6;i++){const a=i/6*Math.PI*2;part(new T.SphereGeometry(.07,10,8),i%2?yellowMat:pinkMat,[Math.cos(a)*1.38,-.05,Math.sin(a)*1.38*1.2],shipBody,0);}
part(new T.CylinderGeometry(.42,.55,.42,24),toon('#b9a7f0'),[0,-.1,1.72]).rotation.x=Math.PI/2;
const plume=new T.Mesh(new T.ConeGeometry(.42,1.5,20,1,true),new T.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));plume.rotation.x=-Math.PI/2;plume.scale.set(.75,.8,.75);plume.position.set(0,-.1,2.55);plume.userData.plume=true;ship.add(plume);
const plume2=new T.Mesh(new T.ConeGeometry(.22,.9,16,1,true),new T.MeshBasicMaterial({color:'#fff6d8',transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));plume2.rotation.x=-Math.PI/2;plume2.position.set(0,-.1,2.35);plume2.userData.plume=true;ship.add(plume2);
part(new T.CylinderGeometry(.03,.03,.7,8),creamMat,[.35,1.6,.25],shipBody,0);const tipStar=part(starGeo(.2,.09,.08),yellowMat,[.35,2.02,.25],shipBody,1.12);tipStar.userData.spin=true;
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
 // v4: small-body orbits for the route ends (sampled evenly in eccentric anomaly, so comet perihelia stay smooth)
 for(const id of new Set(route))if(Astro.kindOf?.(id)==='small'){const sb=Astro.small[id].data;overview.add(line(Astro.orbitPoints(id,r.epoch,320).map(q=>vec(q).multiplyScalar(overviewScale)),id===route[1]?'#7a6440':'#2c4a5e',.8));const body=new T.Mesh(new T.SphereGeometry(.16,20,14),new T.MeshBasicMaterial({color:sb.color||'#cccccc'}));overview.add(body);mapBodies.push({id,mesh:body});}
 // Main asteroid belt (2.1–3.3 AU) and Kuiper belt (30–50 AU): illustrative random points, not catalogued objects.
 const belt=(n,a0,a1,color,size)=>{const g=new Float32Array(n*3);let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const a=(a0+(a1-a0)*rnd())*overviewScale,th=rnd()*Math.PI*2;g.set([Math.cos(th)*a,(rnd()-.5)*.08*a,Math.sin(th)*a],i*3);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(g,3));overview.add(new T.Points(geo,new T.PointsMaterial({color,size,transparent:true,opacity:.6,depthWrite:false})));};
 if(max>1.8&&max<40)belt(900,2.1,3.3,'#a89c88',.05);if(max>20)belt(1400,30,50,'#7f8fb0',.07);}
mapCenter.set(0,0,0);if(!solar)mapCenter.copy(routePts[0]).add(routePts.at(-1)).multiplyScalar(.5);mapFitKey='';

}
// Route map framing: centre on the route (and the Sun for solar routes), then back the camera off until the whole route,
// both ends and the ship sit inside the free screen area (below the masthead/toolbar, above the bottom panels). Once per route/viewport.
let mapFitKey='',mapFit=1;
function mapCam(f,portrait,dist){camera.position.set(mapCenter.x+Math.sin(yaw)*dist*f*(portrait?.8:1),mapCenter.y+(17+pitch*22+(portrait?12:0))*f,mapCenter.z+Math.cos(yaw)*dist*f);camera.lookAt(mapCenter);}
function frameMap(solar,fit,portrait,dist){if(!routePts.length)return;const pts=[];for(let i=0;i<routePts.length;i+=8)pts.push(routePts[i]);pts.push(routePts.at(-1));if(solar)pts.push(new T.Vector3());
 const bb=new T.Box3().setFromPoints(pts);bb.getCenter(mapCenter);
 const y0=yaw,p0=pitch;yaw=pitch=0;camera.fov=43;camera.updateProjectionMatrix();
 const panel=document.getElementById('previewControls'),pt=panel&&!panel.hidden?panel.getBoundingClientRect().top:0;
 const wide=width>=640,top=wide?150:Math.min(height*.3,175),bottom=(pt>height*.4?pt:height-(wide?70:240))-(wide?24:12),left=wide?30:16,right=width-(wide?40:70);
 const scr=q=>{const v=q.clone().project(camera);return{x:(v.x+1)/2*width,y:(-v.y+1)/2*height,z:v.z};};
 const ok=c=>c.z<=1&&c.x>=left&&c.x<=right&&c.y>=top&&c.y<=bottom&&!(wide&&c.x>width-720&&c.y<205)&&!(wide&&c.x>width-250&&c.y<285);
 const rgt=new T.Vector3(),upv=new T.Vector3();let mul=1;
 for(;mul<3.5;mul*=1.06){for(let k=0;k<3;k++){mapCam(fit*mul,portrait,dist);camera.updateMatrixWorld();if(k===2)break;
   // pan so the route's screen box sits in the middle of the free area
   let sx0=Infinity,sx1=-Infinity,sy0=Infinity,sy1=-Infinity;for(const q of pts){const c=scr(q);sx0=Math.min(sx0,c.x);sx1=Math.max(sx1,c.x);sy0=Math.min(sy0,c.y);sy1=Math.max(sy1,c.y);}
   const dx=(sx0+sx1)/2-(left+right)/2,dy=(sy0+sy1)/2-(top+bottom)/2,u=2*camera.position.distanceTo(mapCenter)*Math.tan(camera.fov*Math.PI/360)/height;
   rgt.setFromMatrixColumn(camera.matrixWorld,0);upv.setFromMatrixColumn(camera.matrixWorld,1);mapCenter.addScaledVector(rgt,dx*u).addScaledVector(upv,-dy*u);}
  if(pts.every(q=>ok(scr(q))))break;}
 mapFit=Math.min(mul,3.5);yaw=y0;pitch=p0;camera.fov=zoom;camera.updateProjectionMatrix();}
// Route map labels: higher-priority tags (ship, now, destination, origin, route bodies, Sun, other planets) win; a lower one that overlaps is hidden.
function declutter(n){const placed=[],hit=r=>placed.some(q=>r.left<q.right+2&&r.right>q.left-2&&r.top<q.bottom+2&&r.bottom>q.top-2);
 // fixed HUD text on the map (route hint, toolbar, masthead) counts as already placed
 for(const sel of ['#routeMode','.toolbar','.masthead']){const e=document.querySelector(sel);if(e&&!e.hidden){const r=e.getBoundingClientRect();if(r.width&&r.height)placed.push(r);}}
 const items=labelPool.slice(0,n).filter(el=>!el.hidden).sort((a,b)=>(a._prio??9)-(b._prio??9));
 for(const el of items){let r=el.getBoundingClientRect();if(!r.width)continue;
  if(hit(r)&&(el._prio??9)<=2){el.classList.toggle('flip');r=el.getBoundingClientRect();if(hit(r))el.classList.toggle('flip');else{placed.push(r);continue;}r=el.getBoundingClientRect();}
  if(hit(r)){el.hidden=true;continue;}placed.push(r);}}
function updateSky(r,p,t){if(t-lastSky<350)return;lastSky=t;const observer=Astro.mul(Astro.sample(r,p),1/Astro.PC);for(let i=0;i<catalog.length;i++){const a=Astro.sub(catalogEcl[i],observer),v=Astro.norm(a)<1e-6?new T.Vector3(0,0,1e7):vec(a).normalize().multiplyScalar(2000);v.applyQuaternion(viewRotation);skyPositions.set([v.x,v.y,v.z],i*3);}skyRotation.copy(viewRotation);skyGeometry.attributes.position.needsUpdate=true;}
const labelPool=[];function mapLabel(i,cls){if(!labelPool[i]){const el=document.createElement('div');el.hidden=true;document.body.appendChild(el);labelPool[i]=el;}labelPool[i].className='target-tag route-label '+(cls||'');return labelPool[i];}
function positionLabel(tag,position,visible,dy=0){const v=position.clone().project(camera);const px=(v.x+1)/2*width;tag.classList.toggle('flip',px>width-170);tag.style.left=px+'px';tag.style.top=((-v.y+1)/2*height+dy)+'px';tag.hidden=!visible||v.z>1||Math.abs(v.x)>.9||Math.abs(v.y)>.85;}
function targetPixel(){const tag=document.getElementById('planetLabel');positionLabel(tag,planet.position.clone().add(new T.Vector3(7.4*planet.scale.x,0,0)),!isOverview);
 // exoplanet systems: while a planet passes under the tag, fade the tag so the planet the player is asked to tap stays visible
 let dim=false;if(extraKind==='exo'&&!tag.hidden&&exo.count){const r=tag.getBoundingClientRect(),u=height/(2*Math.tan(camera.fov*Math.PI/360));
  for(let i=0;i<exo.count&&!dim;i++){const m=exo.planets[i];if(!m.visible)continue;m.getWorldPosition(_tp);const d=_tp.distanceTo(camera.position),c=toScreen(_tp);if(c.behind)continue;const rad=m.scale.x*u/d+6;
   const nx=Math.max(r.left,Math.min(c.x,r.right)),ny=Math.max(r.top,Math.min(c.y,r.bottom));dim=Math.hypot(c.x-nx,c.y-ny)<rad;}}
 tag.classList.toggle('dim',dim);}
const _tp=new T.Vector3();
function resize(){width=innerWidth;height=innerHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
function toScreen(v3){const v=v3.clone().project(camera);return{x:(v.x+1)/2*width,y:(-v.y+1)/2*height,behind:v.z>1};}
function routeHit(x,y,from=null){let best={p:0,dist:Infinity,score:Infinity},prev=null;const n=routePts.length-1;for(let i=0;i<=n;i++){const cur=toScreen(routePts[i]);if(prev&&!prev.behind&&!cur.behind){const dx=cur.x-prev.x,dy=cur.y-prev.y,l2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-prev.x)*dx+(y-prev.y)*dy)/l2)),d=Math.hypot(x-prev.x-dx*t,y-prev.y-dy*t);const q=(i-1+t)/n,score=d+(from===null?0:40*Math.abs(q-from));if(score<best.score)best={p:q,dist:d,score};}prev=cur;}return best;}
function shipHit(x,y){if(!shipMarker)return Infinity;const sp=toScreen(shipMarker.position);return sp.behind?Infinity:Math.hypot(x-sp.x,y-sp.y);}
const touches=new Map();let pinch0=0,zoom0=43;
canvas.addEventListener('pointerdown',e=>{if(e.isPrimary){touches.clear();pinch0=0;}touches.set(e.pointerId,{x:e.clientX,y:e.clientY});flagDown=touches.size===1?{x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId}:null;if(touches.size>=2){const [a,b]=[...touches.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);zoom0=zoom;pointer=null;scrubbing=false;canvas.classList.remove('scrubbing');return;}try{canvas.setPointerCapture(e.pointerId);}catch(_){}if(isOverview&&routePts.length&&!flagAt(e.clientX,e.clientY,[mapFlagGroup])){const touch=e.pointerType!=='mouse',h=routeHit(e.clientX,e.clientY),ship=shipHit(e.clientX,e.clientY);if(ship<(touch?44:30)||h.dist<(touch?28:16)){scrubbing=true;canvas.classList.add('scrubbing');if(ship>=(touch?44:30))Game.scrub(h.p);return;}}pointer={x:e.clientX,y:e.clientY,id:e.pointerId};});
canvas.addEventListener('pointermove',e=>{if(touches.has(e.pointerId))touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size>=2){const [a,b]=[...touches.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0>0)zoom=Math.max(22,Math.min(70,zoom0*pinch0/d));return;}if(scrubbing){if(!isOverview){scrubbing=false;return;}Game.scrub(routeHit(e.clientX,e.clientY,Game.snapshot().progress).p);return;}if(!pointer){if(isOverview&&e.pointerType==='mouse'&&routePts.length){const near=shipHit(e.clientX,e.clientY)<30||routeHit(e.clientX,e.clientY).dist<16;canvas.classList.toggle('scrub-hover',near);}return;}yaw-=(e.clientX-pointer.x)*.004;pitch=Math.max(-.7,Math.min(.7,pitch+(e.clientY-pointer.y)*.003));pointer.x=e.clientX;pointer.y=e.clientY;});
addEventListener('blur',()=>{touches.clear();pinch0=0;pointer=null;scrubbing=false;});
const endPointer=e=>{touches.delete(e?.pointerId);if(touches.size>=2){const [a,b]=[...touches.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);zoom0=zoom;}else pinch0=0;pointer=null;scrubbing=false;canvas.classList.remove('scrubbing');};canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(26,Math.min(68,zoom+e.deltaY*.025));},{passive:false});
document.getElementById('resetView').onclick=()=>{yaw=pitch=0;zoom=43;};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();error.hidden=false;});canvas.addEventListener('webglcontextrestored',()=>location.reload());
const hooks=[];window.Space={T,scene,camera,renderer,canvas,world,foreground,planet,ship,shipHead,paintMat,departureEarth,toon,outline,starGeo,glowTexture,hooks,shipBody,part,plantFlag,plume,plume2,mats:{paintMat,creamMat,mintMat,glassMat,yellowMat,pinkMat,inkMat},get moons(){return moons;},get originId(){return originId;},get isOverview(){return isOverview;},get size(){return{width,height};}};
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
// ---- Diary flags: 3D flags on the map route and beside the ship where each entry was written ----
const clothShape=new T.Shape();clothShape.moveTo(0,0);clothShape.bezierCurveTo(.25,.08,.45,-.06,.75,.02);clothShape.lineTo(.6,-.2);clothShape.lineTo(.75,-.42);clothShape.bezierCurveTo(.45,-.48,.25,-.34,0,-.42);clothShape.closePath();
const clothGeo=new T.ShapeGeometry(clothShape,8),poleGeo=new T.CylinderGeometry(.035,.035,1.3,8),beadGeo=new T.SphereGeometry(.09,12,8),baseGeo=new T.SphereGeometry(.16,14,8,0,Math.PI*2,0,Math.PI/2);
const flagStarGeo=starGeo(.32,.15,.06),flagBaseMat=toon('#b79a7e'),flagMats={};
function flagMat(color,final){const k=color+final;return flagMats[k]||(flagMats[k]=final?toon(color,{emissive:color,emissiveIntensity:.25}):toon(color,{side:T.DoubleSide}));}
function makeFlag(color,final=false){const g=new T.Group(),pole=new T.Mesh(poleGeo,creamMat);pole.position.y=.65;g.add(pole);
 const cloth=final?new T.Mesh(flagStarGeo,flagMat(color,true)):new T.Mesh(clothGeo,flagMat(color,false));cloth.position.set(final?0:.03,final?1.42:1.28,0);g.add(cloth);g.userData.cloth=cloth;
 const bead=new T.Mesh(beadGeo,yellowMat);bead.position.y=1.32;if(!final)g.add(bead);const base=new T.Mesh(baseGeo,flagBaseMat);g.add(base);return g;}
const mapFlagGroup=new T.Group();overview.parent.add(mapFlagGroup);const flightFlags=[];let flagSig='',flagList=[],popAt=-1e9;
function rebuildMapFlags(r){while(mapFlagGroup.children.length){const o=mapFlagGroup.children[0];mapFlagGroup.remove(o);if(o.isLine){o.geometry.dispose();o.material.dispose();}}const solar=r.kind==='kepler'||r.kind==='geometric',size=.8;
 const add=(f,route,sc)=>{const m=makeFlag(f.color,f.kind==='final');m.scale.setScalar(size*sc);m.position.copy(vec(Astro.sample(route,f.p)).multiplyScalar(overviewScale));m.userData.flagData=f;m.traverse(o=>o.userData.flagData=f);mapFlagGroup.add(m);};
 if(solar)for(const tr of Game.trail?.()||[]){if(tr.route.kind!=='kepler'&&tr.route.kind!=='geometric')continue;mapFlagGroup.add(line(tr.route.points.map(q=>vec(q).multiplyScalar(overviewScale)),'#9b87e0',.5));for(const f of tr.flags)add(f,tr.route,.7);}
 for(const f of flagList)add(f,r,1);}
function plantFlag(){popAt=performance.now();}
const flagRay=new T.Raycaster(),flagNdc=new T.Vector2();
function flagAt(x,y,group){const b=canvas.getBoundingClientRect();flagNdc.set((x-b.left)/b.width*2-1,-(y-b.top)/b.height*2+1);flagRay.setFromCamera(flagNdc,camera);const h=flagRay.intersectObjects(group,true).find(i=>i.object.userData.flagData);return h?.object.userData.flagData||null;}
function updateFlags(r,p,t){const fl=Game.flags?.()||[],sig=`${routeKey}-${fl.length}-${fl.at(-1)?.at}-${fl.at(-1)?.kind}-${(Game.trail?.()||[]).length}`;if(sig!==flagSig){flagSig=sig;flagList=fl;rebuildMapFlags(r);}
 mapFlagGroup.visible=isOverview;if(isOverview){for(const m of mapFlagGroup.children)if(m.userData.cloth)m.userData.cloth.rotation.y=Math.sin(t*.003+m.position.x)*.25;}
 // flight view: flags near the current progress stand beside the route and slide past as the ship moves (preview scrubbing makes them whoosh by)
 let k=0;const wide=width>=640;for(let i=flagList.length-1;i>=0&&k<8;i--){const f=flagList[i],d=f.p-p;if(d>.08||d<-.03)continue;let m=flightFlags[k];if(!m){m=makeFlag('#ffffff');foreground.add(m);flightFlags[k]=m;}
  if(m.userData.color!==f.color||m.userData.final!==(f.kind==='final')){foreground.remove(m);m=makeFlag(f.color,f.kind==='final');foreground.add(m);flightFlags[k]=m;m.userData.color=f.color;m.userData.final=f.kind==='final';}
  m.traverse(o=>o.userData.flagData=f);const side=(f.n%2?1:-1),lane=(f.n%3)*.9;m.position.set(side*((wide?3:2.2)+lane*.7),-2.4+(f.n%2)*.5,ship.position.z-7-d*260);
  const age=(performance.now()-popAt)/700,isNew=i===flagList.length-1&&age<1;m.scale.setScalar((wide?.85:.7)*(isNew?Math.max(.01,1+Math.sin(Math.min(1,age)*Math.PI*1.2)*.35*(1-age)-(1-Math.min(1,age*2.2))):1));
  m.userData.cloth.rotation.y=Math.sin(t*.004+f.n)*.3;m.visible=!isOverview;k++;}
 for(;k<flightFlags.length;k++)if(flightFlags[k])flightFlags[k].visible=false;}
// flag taps: only a real tap (single finger, <7px, <700ms) opens the card; a drag/scrub/pinch released over a flag does not
let flagDown=null;
canvas.addEventListener('pointerup',e=>{const d=flagDown;flagDown=null;if(!d||d.id!==e.pointerId||(e.pointerType==='mouse'&&e.button!==0))return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7||performance.now()-d.t>700)return;const f=flagAt(e.clientX,e.clientY,isOverview?[mapFlagGroup]:flightFlags.filter(m=>m&&m.visible));if(f){e.flagHit=true;Game.showFlag?.(f,e.clientX,e.clientY);}});
canvas.addEventListener('pointercancel',()=>{flagDown=null;});
// ===== v4 destinations: toon small bodies, comet coma + tails, exoplanet systems. Shapes/colours are stylised (상상도); orbits and sizes come from JPL / NASA Exoplanet Archive data. =====
const extra=new T.Group();extra.visible=false;world.add(extra);const shapeHolder=new T.Group();extra.add(shapeHolder);
const hiddenMat=new T.MeshBasicMaterial({visible:false}); // the radius-7 anchor stays (labels, taps, other modules) but is not drawn
const SBD={},EXD={};for(const b of (Array.isArray(window.SMALL_BODIES)?window.SMALL_BODIES:[]))if(b&&b.id)SBD[b.id]=b;for(const x of (window.EXOPLANETS?.systems||[]))if(x&&x.id)EXD[x.id]=x;
const VIEW_FAR={exo:1.9,haumea:1.45};let extraKind='',bodyNode=null,spinW=.1;const bodyCache={};
function extraKindOf(id){return SBD[id]&&!PLANETS.includes(id)?'small':EXD[id]?'exo':'';}
function seeded(n){let s=n>>>0||7;return()=>(s=(s*16807)%2147483647)/2147483647;}
function hashStr(t){let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
// deform a unit sphere/icosphere: f(x,y,z) -> radius multiplier
function deform(geo,f){const p=geo.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const l=v.length()||1;v.multiplyScalar(f(v.x/l,v.y/l,v.z/l)/l);p.setXYZ(i,v.x,v.y,v.z);}geo.computeVertexNormals();return geo;}
function bumps(n,seed,amp,width){const r=seeded(seed),list=[];for(let i=0;i<n;i++){const z=r()*2-1,a=r()*Math.PI*2,q=Math.sqrt(1-z*z);list.push([q*Math.cos(a),z,q*Math.sin(a),amp*(.4+r()*.6)*(r()<.5?-1:1),width*(.5+r()*.8)]);}return(x,y,z)=>{let s=0;for(const b of list){const d=1-(x*b[0]+y*b[1]+z*b[2]);if(d<b[4]*3)s+=b[3]*Math.exp(-d/b[4]);}return s;};}
function speckle(base,dark,light,seed,extraDraw){return paintTexture(base,(g)=>{const r=seeded(seed);for(let i=0;i<90;i++){g.fillStyle=r()<.5?dark:light;g.globalAlpha=.12+r()*.2;g.beginPath();g.ellipse(r()*512,r()*256,4+r()*26,3+r()*14,r()*3,0,7);g.fill();}g.globalAlpha=1;extraDraw?.(g,r);});}
function lobe(geo,mat,rx,ry,rz,pos,rot){const m=new T.Mesh(geo,mat);m.scale.set(rx,ry,rz);m.position.set(...pos);if(rot)m.rotation.set(...rot);outline(m,1.05);return m;}
function makeBody(id){const b=SBD[id],shape=b.visual?.shape||'sphere',R=7,g=new T.Group();
 if(id==='vesta'){const geo=deform(new T.SphereGeometry(1,72,48),(()=>{const cr=bumps(16,5,.035,.004);return(x,y,z)=>{const d=-y*.96+x*.28;let r=1+cr(x,y,z);if(d>.74){const u=(d-.74)/.26;r-=.17*Math.sin(Math.min(1,u*1.25)*Math.PI*.5)-(d>.975?.1*(d-.975)/.025:0);}else if(d>.68)r+=.03*(d-.68)/.06;return r;};})());
  const m=new T.Mesh(geo,toon('#ffffff',{map:speckle('#b8aa95','#7d705f','#e4d8c4',41,(g)=>{g.fillStyle='rgba(90,70,55,.25)';g.fillRect(0,200,512,56);})}));m.scale.set(R,R*.8,R*.97);outline(m,1.03);g.add(m);}
 else if(shape==='rubble'){const bm=bumps(46,hashStr(id),.07,.0025),geo=deform(new T.IcosahedronGeometry(1,3),(x,y,z)=>1-.3*Math.pow(Math.abs(y),1.3)+bm(x,y,z));
  const m=new T.Mesh(geo,toon('#ffffff',{map:speckle(id==='bennu'?'#7d736c':'#857a70','#3e3834','#b8aea4',hashStr(id)+3),flatShading:true}));m.scale.setScalar(R);outline(m,1.035);g.add(m);}
 else if(id==='haumea'){const geo=deform(new T.SphereGeometry(1,64,40),(()=>{const bh=bumps(10,9,.012,.01);return(x,y,z)=>1+bh(x,y,z);})());const m=new T.Mesh(geo,toon('#ffffff',{map:speckle('#f1f3f7','#c9cfd9','#ffffff',23)}));m.scale.set(R,R*.488,R*.795);outline(m,1.04);g.add(m);
  // ring: real radius ~2287 km = 2.15x the long semi-axis; drawn at ~1.7x and very faint (compressed like moon orbits)
  const ring=new T.Mesh(new T.RingGeometry(R*1.66,R*1.76,128,1),new T.MeshBasicMaterial({color:'#e9e1d2',transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;g.add(ring);}
 else if(shape==='contact-binary'){const geo=new T.SphereGeometry(1,40,28),mat=toon('#ffffff',{map:speckle('#bb7560','#8d4f3e','#d99b84',61)});g.add(lobe(geo,mat,4.26,2.6,4.06,[-2.74,0,0]),lobe(geo,mat,3.05,2.5,2.84,[3.96,0,0]));
  const neck=new T.Mesh(new T.TorusGeometry(1.5,.32,10,32),toon('#e6b7a2'));neck.rotation.y=Math.PI/2;neck.position.x=1.25;neck.scale.set(1,1.2,.9);g.add(neck);}
 else if(shape==='duck'){const geo=new T.SphereGeometry(1,40,28),mat=toon('#ffffff',{map:speckle('#7a726b','#4a443f','#b3aaa1',71)});g.add(lobe(geo,mat,5.2,3.4,4.3,[-1.3,-1.4,0]),lobe(geo,mat,3.4,2.9,3.0,[3.5,2.6,0],[0,0,.75]));}
 else if(id==='halley'){const geo=new T.SphereGeometry(1,40,28),mat=toon('#ffffff',{map:speckle('#706a64','#45403c','#a59d95',81)});g.add(lobe(geo,mat,3.9,3.3,3.5,[-3,0,0]),lobe(geo,mat,3.4,3.0,3.1,[3.3,.3,0]));}
 else{const pal={eris:['#ecebe6','#cfd3d8','#ffffff'],makemake:['#d6a57e','#b0714f','#f2d7bd'],encke:['#6f6a65','#45403c','#a59d95']}[id]||[b.color||'#bbbbbb','#777777','#eeeeee'];
  const m=new T.Mesh(new T.SphereGeometry(1,48,32),toon('#ffffff',{map:speckle(pal[0],pal[1],pal[2],hashStr(id),(g,r)=>{if(id==='makemake'){g.fillStyle='rgba(150,80,50,.3)';for(let i=0;i<6;i++)g.fillRect(0,40+r()*170,512,4+r()*10);}if(id==='eris'){g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,0,512,40);g.fillRect(0,216,512,40);}})}));m.scale.setScalar(R);outline(m,1.03);g.add(m);}
 return g;}
// --- comet coma + tails: ion tail points straight away from the Sun; dust tail curves back along the orbit ---
function tailGeo(bend,r0,r1){const N=28,M=14,pos=[],nor=[],al=[],idx=[];for(let i=0;i<=N;i++){const u=i/N,cx=bend*u*u,r=r0+(r1-r0)*Math.sqrt(u);for(let j=0;j<=M;j++){const a=j/M*Math.PI*2,c=Math.cos(a),s=Math.sin(a);pos.push(cx+c*r,u,s*r);nor.push(c,0,s);al.push(u);}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('along',new T.Float32BufferAttribute(al,1));g.setIndex(idx);return g;}
function tailMat(color,power){return new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{color:{value:new T.Color(color)},strength:{value:.6}},
 vertexShader:'attribute float along;varying float u;varying vec3 vn;varying vec3 vv;void main(){u=along;vec4 mv=modelViewMatrix*vec4(position,1.0);vn=normalize(normalMatrix*normal);vv=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
 fragmentShader:`uniform vec3 color;uniform float strength;varying float u;varying vec3 vn;varying vec3 vv;void main(){float edge=pow(abs(dot(normalize(vn),normalize(vv))),1.5);float a=strength*pow(1.0-u,${power})*smoothstep(0.0,0.06,u)*edge;gl_FragColor=vec4(color,a);}`});}
const comet={group:new T.Group(),ion:null,dust:null,coma:null,core:null,vel:new T.Vector3(1,0,0),velAt:-1e9};
comet.ion=new T.Mesh(tailGeo(0,.35,1.3),tailMat('#8fd0ff','1.3'));comet.dust=new T.Mesh(tailGeo(.42,.5,2.8),tailMat('#ffe0a6','1.8'));comet.coma=glowSprite('#d8f0ff',20,.5);comet.core=glowSprite('#ffffff',8,.6);
for(const m of [comet.ion,comet.dust]){m.frustumCulled=false;comet.group.add(m);}comet.group.add(comet.coma,comet.core);comet.group.visible=false;extra.add(comet.group);
const _a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3(),_m=new T.Matrix4();
const sceneDir=(arr,out)=>out.set(arr[0],arr[2],-arr[1]).normalize().applyQuaternion(viewRotation);
// comet destinations always keep a soft coma and short tail (so they read as comets even far out, e.g. Halley ~27 AU in 2046); real distance scales it above that
function updateComet(t,target,epoch,id){const rAU=Astro.norm(target),act=Math.max(.25,rAU>=5?0:Math.max(0,Math.min(1,(1/rAU-.2)/(1/.6-.2))));comet.group.visible=true;
 if(t-comet.velAt>500){comet.velAt=t;const a=Astro.position(id,epoch),b=Astro.position(id,epoch+Astro.DAY);sceneDir(Astro.sub(b,a),comet.vel);}
 sceneDir(target,_a); // away from the Sun
 _b.copy(comet.vel).multiplyScalar(-1).addScaledVector(_a,comet.vel.dot(_a));if(_b.lengthSq()<1e-6)_b.set(1,0,0).cross(_a);_b.normalize();_c.crossVectors(_b,_a).normalize();_b.crossVectors(_a,_c);
 const L=7*(2+7*Math.pow(act,.8)),w=1+act*1.5;_m.makeBasis(_b,_a,_c);comet.ion.quaternion.setFromRotationMatrix(_m);comet.dust.quaternion.copy(comet.ion.quaternion);comet.ion.scale.set(w,L,w);comet.dust.scale.set(w*1.3,L*.72,w*1.3);
 comet.ion.material.uniforms.strength.value=.35+.4*act;comet.dust.material.uniforms.strength.value=.3+.35*act;const cs=7*(1.3+1.8*act);comet.coma.scale.set(cs*2,cs*2,1);comet.coma.material.opacity=.22+.35*act;comet.core.scale.set(cs*.8,cs*.8,1);}
// --- exoplanet systems: host star = the anchor sphere with the star shader; planets are small toon spheres lit from their own star ---
const starPosU={value:new T.Vector3()},star2PosU={value:new T.Vector3()},star2W={value:0},starColU={value:new T.Color('#ffffff')},star2ColU={value:new T.Color('#ffffff')};
function exoMat(map){return new T.ShaderMaterial({uniforms:{map:{value:map},sA:starPosU,sB:star2PosU,wB:star2W,cA:starColU,cB:star2ColU},
 vertexShader:'varying vec3 wn;varying vec3 wp;varying vec2 vu;void main(){vu=uv;vec4 w=modelMatrix*vec4(position,1.0);wp=w.xyz;wn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'uniform sampler2D map;uniform vec3 sA;uniform vec3 sB;uniform float wB;uniform vec3 cA;uniform vec3 cB;varying vec3 wn;varying vec3 wp;varying vec2 vu;float band(float h){return h<.36?.34:h<.62?.7:1.0;}void main(){vec3 n=normalize(wn);float hA=dot(n,normalize(sA-wp))*.5+.5;float hB=dot(n,normalize(sB-wp))*.5+.5;vec3 tex=texture2D(map,vu).rgb;vec3 lit=band(hA)*mix(vec3(1.0),cA,.35)+wB*band(hB)*mix(vec3(1.0),cB,.35)*.6;gl_FragColor=vec4(tex*min(lit,vec3(1.15)),1.0);}'});}
const exoTexCache={};
function exoTexture(look,seedText){const pal=(Array.isArray(look?.palette)&&look.palette.length>=3?look.palette:['#9a8f87','#6e6259','#d8e2e8']).map(c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#999999'),kind=String(look?.kind||'rocky'),key=kind+pal.join('')+(kind==='gas'?seedText:'');if(exoTexCache[key])return exoTexCache[key];
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),r=seeded(hashStr(seedText));g.fillStyle=pal[0];g.fillRect(0,0,256,128);
 if(kind==='gas'){let y=0;while(y<128){const h=5+r()*14;g.fillStyle=pal[Math.floor(r()*3)];g.globalAlpha=.45+r()*.4;g.fillRect(0,y,256,h);y+=h;}g.globalAlpha=.25;g.fillStyle='#ffffff';for(let i=0;i<5;i++){g.beginPath();g.ellipse(r()*256,20+r()*88,10+r()*18,3+r()*4,0,0,7);g.fill();}}
 else if(kind==='ocean'){g.fillStyle=pal[1];for(let i=0;i<9;i++){g.beginPath();g.ellipse(r()*256,25+r()*78,8+r()*26,5+r()*14,r()*3,0,7);g.fill();}g.fillStyle=pal[2];g.fillRect(0,0,256,12);g.fillRect(0,116,256,12);g.globalAlpha=.35;g.fillStyle='#ffffff';for(let i=0;i<10;i++){g.beginPath();g.ellipse(r()*256,r()*128,14+r()*20,2+r()*3,0,0,7);g.fill();}}
 else if(kind==='ice'){g.strokeStyle=pal[2];g.lineWidth=1.5;g.globalAlpha=.7;for(let i=0;i<14;i++){g.beginPath();let x=r()*256,y=r()*128;g.moveTo(x,y);for(let k=0;k<4;k++){x+=r()*40-20;y+=r()*24-12;g.lineTo(x,y);}g.stroke();}g.fillStyle=pal[1];g.globalAlpha=.3;for(let i=0;i<8;i++){g.beginPath();g.arc(r()*256,r()*128,6+r()*14,0,7);g.fill();}}
 else if(kind==='lava'){g.fillStyle=pal[2];g.fillRect(0,0,256,128);g.strokeStyle=pal[0];g.lineWidth=2;for(let i=0;i<16;i++){g.beginPath();let x=r()*256,y=r()*128;g.moveTo(x,y);for(let k=0;k<4;k++){x+=r()*40-20;y+=r()*20-10;g.lineTo(x,y);}g.stroke();}}
 else{const desert=kind==='desert';g.globalAlpha=.55;for(let i=0;i<(desert?14:22);i++){g.fillStyle=pal[i%2?1:2];g.beginPath();if(desert)g.ellipse(r()*256,r()*128,20+r()*40,2+r()*4,0,0,7);else g.arc(r()*256,r()*128,2+r()*9,0,7);g.fill();}}
 g.globalAlpha=1;const tex=new T.CanvasTexture(c);tex.wrapS=T.RepeatWrapping;return exoTexCache[key]=tex;}
const exo={group:new T.Group(),orbitGroup:new T.Group(),planets:[],lines:[],star2:null,sys:null,R0:0,binary:null,registered:false};exo.group.add(exo.orbitGroup);exo.group.rotation.x=.38;extra.add(exo.group);
const exoGeo=new T.SphereGeometry(1,32,20),circleGeo=new T.BufferGeometry().setFromPoints(Array.from({length:97},(_,i)=>new T.Vector3(Math.cos(i/96*Math.PI*2),0,Math.sin(i/96*Math.PI*2)))),orbitMat=new T.LineBasicMaterial({color:'#fff1d6',transparent:true,opacity:.22,depthWrite:false});
const star2Mat=starMat.clone();exo.star2=new T.Mesh(planet.geometry,star2Mat);exo.star2.visible=false;exo.group.add(exo.star2);const star2Glow=glowSprite('#ffb677',30,.45);exo.star2.add(star2Glow);star2Glow.scale.set(30,30,1);
const starScale=rs=>Math.min(1.05,.25+.75*Math.pow(Math.max(.05,rs||.5),.6));
function fmtNum(x,d=1){return Number.isFinite(x)?(x>=100?Math.round(x).toLocaleString('ko-KR'):String(+x.toFixed(d))):'?';}
// radial-velocity planets: only a minimum mass (M·sin i) is known, unless the planet was also seen transiting
const EXO_TRANSITING_RV=['HD 209458 b','55 Cnc e'];
function exoFact(p){const rv=/Radial/i.test(p.method||''),minOnly=rv&&!EXO_TRANSITING_RV.includes(p.name),gas=p.radiusEarth>6||p.look?.kind==='gas';return `🪐 ${p.name} · ${fmtNum(p.periodDays)}일에 한 바퀴 · ${rv?`${minOnly?'최소 ':''}무게가 지구의 약 ${fmtNum(p.massEarth)}배`:`크기가 지구의 ${fmtNum(p.radiusEarth,2)}배`}${p.habitableZone?' · 생명가능지대(받는 빛 기준)':''}${gas?' · 가스 행성이라 단단한 땅은 없어요':''} · 모습은 상상도예요`;}
function exoPlanetTap(e,o){const p=o.userData.exoPlanet,sys=o.userData.exoSys;if(!p||!sys)return;const text=exoFact(p);let fresh=false;
 // record quietly first so the fact itself stays on screen (one toast, with a short 도감 note when it is new)
 try{fresh=!!window.Codex?.discover?.({cat:'exoplanet',id:o.userData.exoId,name:p.name,emoji:'🪐',fact:text.replace(/^🪐 /,''),source:'NASA Exoplanet Archive (pscomppars)',detail:p.look?.note?String(p.look.note):''},{quiet:true});}catch(err){console.error(err);}
 // the 3D label already says 상상도, so the toast stays short; one replaceable slot: the latest tap shows at once, older facts are not queued
 const short=text.replace(/ · 모습은 상상도예요$/,''),msg=fresh?short+' · 📖\u00a0도감에 기록':short;if(typeof toast==='function')toast(msg,{key:'exo'});else window.Friends?.note?.(msg);}
function registerExoPicks(){if(exo.registered||!window.Friends?.pickable)return;exo.registered=true;exo.planets.forEach((m,i)=>Friends.pickable(m,'exo-'+i,exoPlanetTap));}
function setupExo(sys){exo.sys=sys;const st=sys.star||{},s2=sys.star2&&Number.isFinite(sys.star2.radiusSun)?sys.star2:null,sA=starScale(st.radiusSun)*(s2?.6:1);planet.scale.setScalar(sA);starMat.uniforms.tint.value.set(st.colorHex||'#ffe9c9');corona.material.color.copy(starMat.uniforms.tint.value);corona.scale.set(30*sA,30*sA,1);starColU.value.set(st.colorHex||'#ffffff');
 exo.star2.visible=!!s2;star2W.value=s2?1:0;exo.binary=null;let inner=7*sA;
 if(s2){const sB=starScale(s2.radiusSun)*.6,q=(s2.massSun||.2)/((st.massSun||1)+(s2.massSun||.2)),d=7*(sA+sB)*1.6;exo.star2.scale.setScalar(sB);star2Mat.uniforms.tint.value.set(s2.colorHex||'#ffb677');star2Glow.material.color.set(s2.colorHex||'#ffb677');star2ColU.value.set(s2.colorHex||'#ffb677');exo.binary={rA:d*q,rB:d*(1-q),period:s2.binaryPeriodDays||41};inner=d*(1-q)+7*sB;}
 const ps=(sys.planets||[]).filter(p=>Number.isFinite(p.aAU)&&p.aAU>0&&Number.isFinite(p.periodDays)&&p.periodDays>0).sort((a,b)=>a.aAU-b.aAU).slice(0,8),amin=ps[0]?.aAU||1,amax=ps.at(-1)?.aAU||1,R0=inner+4.5,span=ps.length>1?Math.min(14,3+ps.length*1.9):0;
 const pmin=Math.min(exo.binary?exo.binary.period:Infinity,...ps.map(p=>p.periodDays));exo.pmin=pmin;const used={};
 ps.forEach((p,i)=>{let m=exo.planets[i];if(!m){m=new T.Mesh(exoGeo,exoMat(null));outline(m,1.08);exo.group.add(m);exo.planets[i]=m;const ln=new T.Line(circleGeo,orbitMat);exo.orbitGroup.add(ln);exo.lines[i]=ln;}
  const orbit=R0+(ps.length>1?span*Math.log(p.aAU/amin)/Math.log(amax/amin):0),size=Math.max(.65,Math.min(2.6,.85*Math.sqrt(p.radiusEarth||1)));let id=`${sys.id}-${String(p.letter||i).toLowerCase()}`;if(used[id])id=`${sys.id}-${String(p.name||i).toLowerCase().replace(/[^a-z0-9]+/g,'-')}`;used[id]=1;
  m.material.uniforms.map.value=exoTexture(p.look,p.name||id);m.scale.setScalar(size);m.userData.exoPlanet=p;m.userData.exoSys=sys;m.userData.exoId=id;m.userData.orbit=orbit;m.userData.w=2*Math.PI/40*(pmin/p.periodDays);m.userData.phase=hashStr(id)%628/100;m.visible=true;exo.lines[i].scale.setScalar(orbit);exo.lines[i].visible=true;});
 for(let i=ps.length;i<exo.planets.length;i++){exo.planets[i].visible=false;exo.lines[i].visible=false;}exo.count=ps.length;exo.maxO=ps.length?R0+span:R0;exo.registered=false;registerExoPicks();}
const _w=new T.Vector3();
function updateExo(t,D){registerExoPicks();const tt=reduced?0:t/1000,k=Math.min(1,Math.max(.35,(D+ship.position.z-7*planet.scale.x-6)/exo.maxO));
 // Kepler-16: both suns circle their common centre (anchor); the planet circles both
 if(exo.binary){const a=exo.binary,ang=(reduced?0:tt*2*Math.PI/40*(exo.pmin/a.period))+.6;_w.set(Math.cos(ang)*a.rA*k,0,Math.sin(ang)*a.rA*k).applyEuler(exo.group.rotation);planet.position.add(_w);exo.star2.position.set(-Math.cos(ang)*a.rB*k,0,-Math.sin(ang)*a.rB*k);star2Mat.uniforms.t.value=t/1000;}
 exo.orbitGroup.scale.setScalar(k);planet.getWorldPosition(starPosU.value);exo.star2.getWorldPosition(star2PosU.value);
 for(let i=0;i<exo.count;i++){const m=exo.planets[i],u=m.userData,a=u.phase+u.w*tt;m.position.set(Math.cos(a)*u.orbit*k,0,Math.sin(a)*u.orbit*k);m.getWorldPosition(_w);m.visible=D<700&&_w.z<ship.position.z-3;}}
function setupExtra(id,kind){extraKind=kind;extra.visible=!!kind;shapeHolder.visible=kind==='small';exo.group.visible=kind==='exo';comet.group.visible=false;corona.scale.set(30,30,1);exo.star2.visible=false;star2W.value=0;
 if(bodyNode){shapeHolder.remove(bodyNode);bodyNode=null;}
 if(kind==='small'){const b=SBD[id];bodyNode=bodyCache[id]||(bodyCache[id]=makeBody(id));shapeHolder.add(bodyNode);shapeHolder.rotation.set(id==='haumea'?.42:.15,0,id==='haumea'?.12:.08);spinW=Math.max(.015,Math.min(.3,1.2/(b.rotationHours||12)));}
 else if(kind==='exo')setupExo(EXD[id]);}
function updateExtra(t,target,epoch,D){if(!extraKind)return;extra.position.copy(planet.position);
 if(extraKind==='exo'){updateExo(t,D);return;}
 if(bodyNode)bodyNode.rotation.y=reduced?(epoch/Astro.DAY*.25)%(2*Math.PI):t/1000*spinW;const b=SBD[planetId];if(b&&(b.comet===true||b.kind==='comet'))updateComet(t,target,epoch,planetId);else comet.group.visible=false;}
// 관측 도감: a real tap on a moon (fact bubble is shown by friends.js) also records it
let moonDown=null;const moonRay=new T.Raycaster(),moonNdc=new T.Vector2();
canvas.addEventListener('pointerdown',e=>{moonDown=e.isPrimary?{x:e.clientX,y:e.clientY,t:performance.now()}:null;});
canvas.addEventListener('pointerup',e=>{const d=moonDown;moonDown=null;if(!d||e.flagHit||isOverview||!moons.length||!window.Codex?.discover)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7||performance.now()-d.t>700)return;const b=canvas.getBoundingClientRect();moonNdc.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);moonRay.setFromCamera(moonNdc,camera);
 const h=moonRay.intersectObjects([...moons.filter(m=>m.visible),planet],false)[0];const m=h?.object;if(!m||m===planet||m.userData.pick!=='moonfact')return;try{Codex.discover({cat:'moon',id:m.userData.id,name:m.userData.name,emoji:'🌙',fact:m.userData.fact||'',source:'NASA NSSDC · JPL SSD'});}catch(err){console.error(err);}});
let lastFrame=0,lastTag=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame(t){requestAnimationFrame(frame);if(document.hidden||t-lastFrame<32)return;lastFrame=t;const s=Game.snapshot(),r=s.route,p=s.progress;
if(s.view!==lastView){lastView=s.view;isOverview=s.view==='map';scrubbing=false;pointer=null;canvas.classList.remove('scrubbing');yaw=pitch=0;zoom=43;canvas.classList.remove('scrub-hover');}
const key=`${r.epoch}-${r.origin}-${r.target}`;if(key!==routeKey){routeKey=key;buildOverview(r);lastSky=-1;}
if(planetId!==s.destination.id){planetId=s.destination.id;const xk=extraKindOf(planetId),stellar=!PLANETS.includes(planetId);setupBody(stellar?null:planetId);planet.material=xk==='small'?hiddenMat:stellar?starMat:planetMat;if(!stellar){planetMat.map=textures[planetId];planetMat.needsUpdate=true;}else{starMat.uniforms.tint.value.set(planetId==='alpha'?'#ffe4b7':planetId==='sirius'?'#c4dcff':'#d7e5ff');corona.material.color.copy(starMat.uniforms.tint.value);}corona.visible=stellar&&xk!=='small';setupExtra(planetId,xk);}
const at=Astro.sample(r,p),epoch=r.epoch+p*r.days*Astro.DAY,target=Astro.position(r.target,epoch),delta=Astro.sub(target,at);if(Astro.norm(delta)<.0001){const prev=Astro.sample(r,.995);delta.splice(0,3,...Astro.sub(r.points.at(-1),prev));}
const forward=vec(delta).normalize();lookMatrix.lookAt(new T.Vector3(),forward,new T.Vector3(0,1,0));viewRotation.setFromRotationMatrix(lookMatrix).invert();
const ease=p<.97?p/.97:1,endD=11*Math.max(1,.95/camera.aspect)*(planetId==='saturn'?1.25:VIEW_FAR[extraKind==='exo'?'exo':planetId]||1),displayDistance=Math.exp(Math.log(1100)+(Math.log(endD)-Math.log(1100))*(ease*ease*(1.6-.6*ease)));planet.position.set(0,ship.position.y+1.7+(displayDistance+14)*.07,-displayDistance);try{updateExtra(t,target,epoch,displayDistance);}catch(err){console.error(err);}corona.position.copy(planet.position);planet.rotation.y=(r.epoch/Astro.DAY+p*(r.days||20))*.25;updateMoons(r.epoch+p*(r.days||0)*Astro.DAY,displayDistance);lastDisplayDistance=displayDistance;
const lightDirection=vec(Astro.mul(target,-1)).normalize().applyQuaternion(viewRotation).multiplyScalar(.35).add(KEY_DIR).normalize();sun.position.copy(planet.position).addScaledVector(lightDirection,100);sun.target=planet;sun.updateMatrixWorld();starMat.uniforms.t.value=t/1000;
const earthDistance=8+900*Math.pow(p,1.15);if(r.origin!==originId){originId=r.origin;if(textures[originId]){earthSurface.material.map=textures[originId];earthSurface.material.needsUpdate=true;}atmosphere.visible=originId==='earth';earthSurface.rotation.z=originId==='earth'?.409:.2;earthLabel.innerHTML=`${Astro.names[originId]||''}<small>우리의 출발지</small>`;if(originId==='saturn'&&!depSat&&SRC.saturnRing){const R=6.8/60268;depSat=ringMesh(74658*R,136775*R,prepTex(loader.load(SRC.saturnRing)),1);depSat.layers.set(1);earthSurface.add(depSat);}if(originId==='uranus'&&!depUra){const R=6.8/25559;depUra=ringMesh(41837*R,51149*R,uranusRingTex(),.55);depUra.layers.set(1);earthSurface.add(depUra);}if(depSat)depSat.visible=originId==='saturn';if(depUra)depUra.visible=originId==='uranus';earthSurface.rotation.x=originId==='uranus'?1.2:originId==='saturn'?.42:0;}departureEarth.visible=!!textures[r.origin];const leave=Math.min(1,p/.18),le=leave*leave;departureEarth.position.set(-(width<640?6:11)-le*22,3.5+le*4,-6+le*34);departureEarth.visible=departureEarth.visible&&leave<1;
earthSurface.rotation.y=2.8+(r.epoch/Astro.DAY%1)*Math.PI*2+p*5;
const earthSunDirection=vec(Astro.mul(Astro.planet('earth',epoch),-1)).normalize().applyQuaternion(viewRotation).multiplyScalar(.35).add(KEY_DIR).normalize();earthLight.position.copy(departureEarth.position).addScaledVector(earthSunDirection,100);
updateSky(r,p,t);world.visible=foreground.visible=!isOverview;overview.visible=isOverview;
const panel=document.getElementById('previewControls'),off=panel.hidden?0:Math.round(Math.min(height*.3,panel.offsetHeight*(isOverview?.55:.3))),cv=camera.view;if(off){if(!cv?.enabled||cv.offsetY!==off||cv.fullWidth!==width||cv.fullHeight!==height)camera.setViewOffset(width,height,0,off,width,height);}else if(cv?.enabled)camera.clearViewOffset();
if(isOverview){const portrait=camera.aspect<1,fit=Math.max(1,(portrait?1.02:1.3)/camera.aspect),solar=r.kind==='kepler'||r.kind==='geometric',dist=solar?32:26;const fk=`${routeKey}|${width}x${height}|${off}`;if(fk!==mapFitKey){mapFitKey=fk;frameMap(solar,fit,portrait,dist);}mapCam(fit*mapFit,portrait,dist);
const seg=Math.round(p*256)*48;progressTube.geometry.setDrawRange(0,seg);glowTube.geometry.setDrawRange(0,seg);
routeCurve.getPoint(p,shipMarker.position);shipMarker.quaternion.setFromUnitVectors(UP,routeCurve.getTangent(Math.min(.998,Math.max(.002,p))).normalize());shipGlow.material.opacity=reduced?.8:.65+Math.sin(t*.006)*.25;
const real=s.realProgress;nowMarker.visible=!!(s.preview&&s.current&&!s.current.completed&&Math.abs(real-p)>.006);if(nowMarker.visible)routeCurve.getPoint(real,nowMarker.position);
destinationMarker.children[0].quaternion.copy(camera.quaternion);
const bodyEpoch=r.epoch+p*(r.days||0)*Astro.DAY;for(const b of mapBodies){b.mesh.position.copy(vec(Astro.planet(b.id,bodyEpoch)).multiplyScalar(overviewScale));b.mesh.rotation.y=t*.0004;}
sky.visible=true;sky.quaternion.copy(skyRotation).invert();}
else{sky.visible=true;sky.quaternion.identity();const R=width<640?17:14,cx=CAM_SIDE*(width<640?.55:1);camera.position.set(ship.position.x+cx*Math.cos(yaw)+Math.sin(yaw)*R,ship.position.y+2.6+pitch*9,ship.position.z+Math.cos(yaw)*R-cx*Math.sin(yaw));const w=Math.min(1,Math.abs(yaw)/1.1+Math.max(0,-pitch)*.6);lookTarget.set(0,ship.position.y+1.5,ship.position.z-40).lerp(ship.position,w);camera.lookAt(lookTarget);const moving=s.phase==='sailing'||s.preview,dp=Math.abs(p-lastP);lastP=p;const speed=reduced?0:(s.preview?Math.min(6,.25+dp*2500):moving?.25:0);if(speed){for(let i=0;i<dustCount;i++){let z=dustPos[i*3+2]+speed;if(z>12)z-=120;dustPos[i*3+2]=z;}dustGeo.attributes.position.needsUpdate=true;}dust.visible=moving;
ship.scale.setScalar(width<640?.7:.8);shipAim.lookAt(ship.position,planet.position,UP);shipQ.setFromRotationMatrix(shipAim).multiply(shipYawBias).multiply(shipRoll.setFromAxisAngle(new T.Vector3(0,0,1),reduced?0:Math.sin(t*.0009)*.05));ship.quaternion.slerp(shipQ,isFinite(lastP)?.12:1);ship.position.y=-1.6+(reduced?0:Math.sin(t*.0012)*.08);ship.children.forEach(c=>{if(c.userData.plume){c.visible=moving;c.scale.y=(c===plume?.8:1)*(1+(reduced?0:Math.sin(t*.03)*.12));}});shipBody.traverse(c=>{if(c.userData.spin)c.rotation.y=t*.002;});}
camera.fov=zoom;camera.updateProjectionMatrix();try{updateFlags(r,p,t);}catch(err){console.error(err);}for(const h of hooks){try{h(t,s,{displayDistance,earthDistance,p,isOverview});}catch(err){console.error(err);}}renderer.render(scene,camera);
if(t-lastTag>(isOverview||s.preview?30:200)){lastTag=t;const tag=document.getElementById('planetLabel'),tagHtml=`${Astro.names[r.target]}<small>${p>=1?(extraKind==='exo'?'관측 지점 도착 · 행성을 눌러 보세요':'관측 지점 도착'):'남은 거리 '+Astro.distance(Astro.remaining(r,p),r.length)}</small>${extraKind&&p>.6?'<small class="art-tag">상상도 · 실제 사진 아님</small>':''}`;if(tag._html!==tagHtml){tag._html=tagHtml;tag.innerHTML=tagHtml;}targetPixel();moonLabels();positionLabel(earthLabel,departureEarth.position.clone().add(new T.Vector3(7.1,0,0)),!isOverview&&departureEarth.visible&&p<.35);let li=0;const L=(cls,html,pos,vis,dy,prio=9)=>{const el=mapLabel(li++,cls);if(el._html!==html){el._html=html;el.innerHTML=html;}el._prio=prio;positionLabel(el,pos,isOverview&&vis,dy);};
if(isOverview){const solar=r.kind==='kepler'||r.kind==='geometric',hours=s.current?(s.current.arrivesAt-s.current.startedAt)/3600000:s.destination.hours;
 L('ship',`우주선<small>${Math.round(p*100)}% · ${s.current?.demo?Math.round(p*30)+'초':'D+'+Math.floor(p*hours/24)}</small>`,shipMarker.position,true,0,0);
 L('',`${Astro.names[r.target]} 도착 지점<small>남은 ${Astro.distance(Astro.remaining(r,p),r.length)}</small>`,destinationMarker.position,p<.985,0,1);
 L('',`${Astro.names[r.origin]} 출발 지점`,originMarker.position,p>.02&&!(nowMarker.visible&&s.realProgress<.05),0,2);
 L('now',s.realProgress<.05?`지금 위치<small>${Astro.names[r.origin]} 출발 직후</small>`:'지금 위치',nowMarker.position,nowMarker.visible,0,1);
 L('body','태양',sunMarker.position,solar&&width>=640,22,4);
 // body tags are lower priority than the route cards; declutter() hides any that would sit under a card
 for(const b of mapBodies){const onRoute=b.id===r.target||b.id===r.origin||(r.target==='moon'&&b.id==='earth');L('body',Astro.names[b.id],b.mesh.position,width>=640||b.id===r.target,20,onRoute?3:5);}}
for(let i=li;i<labelPool.length;i++)labelPool[i].hidden=true;if(isOverview)declutter(li);}
window.SceneStatus={webgl:true,mode:isOverview?'route':'flight',progress:p,displayDistance,earthVisible:departureEarth.visible&&!isOverview,earthDistance,starCount:catalog.length,routeKind:r.kind,planet:planetId,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
}
requestAnimationFrame(frame);
}catch(e){error.hidden=false;console.error('3D scene failed:',e);window.SceneStatus={webgl:false,error:e.message};}
})();

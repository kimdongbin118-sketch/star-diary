/* JPL approximate elements (1800–2050); HYG v4.1 J2000 catalog.
 * AU / days, heliocentric J2000 ecliptic frame. Not an operational flight plan.
 */
(function(root){
'use strict';
const TAU=2*Math.PI,RAD=Math.PI/180,DAY=86400000,AU=149597870.7,PC=206264.806247,LY=63241.077, MU=0.0002959122082855911;
const elements={
 earth:[[1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0],[.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0]],
 mars:[[1.52371034,.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891],[.00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343]],
 mercury:[[0.38709927,0.20563593,7.00497902,252.2503235,77.45779628,48.33076593],[3.7e-07,1.906e-05,-0.00594749,149472.67411175,0.16047689,-0.12534081]],
 venus:[[0.72333566,0.00677672,3.39467605,181.9790995,131.60246718,76.67984255],[3.9e-06,-4.107e-05,-0.0007889,58517.81538729,0.00268329,-0.27769418]],
 saturn:[[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448],[-0.0012506,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794]],
 uranus:[[19.18916464,0.04725744,0.77263783,313.23810451,170.9542763,74.01692503],[-0.00196176,-4.397e-05,-0.00242939,428.48202785,0.40805281,0.04240589]],
 neptune:[[30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],[0.00026291,5.105e-05,0.00035372,218.45945325,-0.32241464,-0.00508664]],
 ceres:[[2.765552595034094,0.07969229514816586,10.58802780183462,158.74556449,153.54284135,80.24862682043221],[0,0,0,7827.47005993,0,0]],
 pluto:[[39.58862938517124,0.2518378778576892,17.14771140999114,238.77189282,224.00138557,110.2923840543057],[0,0,0,144.52354285,0,0]],
 jupiter:[[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909],[-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106]]
};
const names={earth:'지구',moon:'달',mercury:'수성',venus:'금성',mars:'화성',ceres:'세레스',jupiter:'목성',saturn:'토성',uranus:'천왕성',neptune:'해왕성',pluto:'명왕성',alpha:'알파 센타우리',sirius:'시리우스',vega:'베가'};
const stars={alpha:[-.495203,-.414084,-1.156625],sirius:[-.494323,2.476731,-.758485],vega:[.960565,-5.908009,4.809731]};
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),norm=a=>Math.hypot(...a),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function eqToEcl(v){const e=23.43928*RAD;return[v[0],Math.cos(e)*v[1]+Math.sin(e)*v[2],-Math.sin(e)*v[1]+Math.cos(e)*v[2]];}
function planet(id,epoch){const table=elements[id];if(!table)throw Error('Unknown planet');const T=(epoch-Date.UTC(2000,0,1,12))/(36525*DAY);const[a,e,i,L,p,N]=table[0].map((x,k)=>x+table[1][k]*T),M=((L-p)*RAD%TAU+TAU)%TAU;let E=M;for(let n=0;n<15;n++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),w=(p-N)*RAD,o=N*RAD,I=i*RAD;return[(Math.cos(w)*Math.cos(o)-Math.sin(w)*Math.sin(o)*Math.cos(I))*x+(-Math.sin(w)*Math.cos(o)-Math.cos(w)*Math.sin(o)*Math.cos(I))*y,(Math.cos(w)*Math.sin(o)+Math.sin(w)*Math.cos(o)*Math.cos(I))*x+(-Math.sin(w)*Math.sin(o)+Math.cos(w)*Math.cos(o)*Math.cos(I))*y,Math.sin(w)*Math.sin(I)*x+Math.cos(w)*Math.sin(I)*y];}
function moon(epoch){const d=(epoch-Date.UTC(2000,0,1,12))/DAY,L=(218.316+13.176396*d)*RAD,r=384400/AU;return add(planet('earth',epoch),[r*Math.cos(L),r*Math.sin(L),0]);}
function position(id,epoch){return id==='moon'?moon(epoch):elements[id]?planet(id,epoch):mul(eqToEcl(stars[id]||stars.alpha),PC);}
function stump(z){if(Math.abs(z)<1e-7)return[.5-z/24+z*z/720,1/6-z/120+z*z/5040];if(z>0){const q=Math.sqrt(z);return[(1-Math.cos(q))/z,(q-Math.sin(q))/(q*q*q)];}const q=Math.sqrt(-z);return[(Math.cosh(q)-1)/(-z),(Math.sinh(q)-q)/(q*q*q)];}
function lambert(r1,r2,days){const r=norm(r1),s=norm(r2),c=Math.max(-1,Math.min(1,dot(r1,r2)/(r*s)));let theta=Math.acos(c);if(cross(r1,r2)[2]<0)theta=TAU-theta;const A=Math.sin(theta)*Math.sqrt(r*s/(1-c));if(Math.abs(A)<1e-8)throw Error('Degenerate geometry');function evaluate(z){const[C,S]=stump(z),y=r+s+A*(z*S-1)/Math.sqrt(C);if(y<0||C<=0)return null;return{f:Math.pow(y/C,1.5)*S+A*Math.sqrt(y)-Math.sqrt(MU)*days,y};}let lo=null,hi=null,prev=null;for(let z=-39;z<39.47;z+=.08){const v=evaluate(z);if(!v)continue;if(prev&&prev.f<=0&&v.f>=0){lo=prev.z;hi=z;break;}prev={z,f:v.f};}if(lo===null)throw Error('No transfer solution');for(let i=0;i<70;i++){const mid=(lo+hi)/2,v=evaluate(mid);if(v.f>0)hi=mid;else lo=mid;}const y=evaluate((lo+hi)/2).y,f=1-y/r,g=A*Math.sqrt(y/MU);return mul(sub(r2,mul(r1,f)),1/g);}
function acceleration(r){return mul(r,-MU/Math.pow(norm(r),3));}
function integrate(r,v,days,steps=8192){const dt=days/steps,points=[r.slice()];let minR=norm(r);for(let i=0;i<steps;i++){const a1=acceleration(r),v2=add(v,mul(a1,dt/2)),r2=add(r,mul(v,dt/2)),a2=acceleration(r2),v3=add(v,mul(a2,dt/2)),r3=add(r,mul(v2,dt/2)),a3=acceleration(r3),v4=add(v,mul(a3,dt)),r4=add(r,mul(v3,dt)),a4=acceleration(r4);r=add(r,mul(add(add(v,mul(v2,2)),add(mul(v3,2),v4)),dt/6));v=add(v,mul(add(add(a1,mul(a2,2)),add(mul(a3,2),a4)),dt/6));minR=Math.min(minR,norm(r));if((i+1)%(steps/256)===0)points.push(r.slice());}return{points,endVelocity:v,minR};}
function build(origin,target,epoch){origin=names[origin]?origin:'earth';target=names[target]?target:'mars';const a=position(origin,epoch);let days=0,kind='stellar',points,error=0,minR=0;
 const near=id=>id==='moon'?'earth':id;if(origin!==target&&[origin,target].includes('moon')&&[near(origin),near(target)].every(x=>x==='earth')){const b=position(target,epoch);points=Array.from({length:257},(_,i)=>add(mul(a,1-i/256),mul(b,i/256)));kind='cislunar';}
 else if(elements[near(origin)]&&elements[near(target)]&&origin!==target){const radii=(elements[near(origin)][0][0]+elements[near(target)][0][0])/2,baseDays=Math.PI*Math.sqrt(radii*radii*radii/MU);days=baseDays;
  if(new Date(epoch).getUTCFullYear()>=1800&&new Date(epoch).getUTCFullYear()<=2043){for(const factor of [1,.8,.65,1.2,1.5,2,.5]){const trialDays=baseDays*factor,b=position(target,epoch+trialDays*DAY);try{const velocity=lambert(a,b,trialDays),transfer=integrate(a,velocity,trialDays),residual=norm(sub(transfer.points.at(-1),b));if(residual>.00001||transfer.minR<.15)continue;days=trialDays;points=transfer.points;error=residual;minR=transfer.minR;kind='kepler';break;}catch(e){/* Try the next illustrative flight duration. */}}}
  if(!points){const b=position(target,epoch+days*DAY);points=Array.from({length:257},(_,i)=>add(mul(a,1-i/256),mul(b,i/256)));kind='geometric';}}
 else {const b=position(target,epoch);points=Array.from({length:257},(_,i)=>add(mul(a,1-i/256),mul(b,i/256)));kind=origin===target?'local':'stellar';}
 let length=0;const cumulative=[0];for(let i=1;i<points.length;i++){length+=norm(sub(points[i],points[i-1]));cumulative.push(length);}return{version:1,origin,target,epoch,days,kind,points,cumulative,length,error,minR};
}
function sample(route,p){p=Math.min(1,Math.max(0,p));const f=p*(route.points.length-1),i=Math.min(route.points.length-2,Math.floor(f)),t=f-i;return add(mul(route.points[i],1-t),mul(route.points[i+1],t));}
function remaining(route,p){const f=Math.min(1,Math.max(0,p))*256,i=Math.min(255,Math.floor(f));return Math.max(0,route.length-(route.cumulative[i]+(route.cumulative[i+1]-route.cumulative[i])*(f-i)));}
function distance(au){return au>10000?`${(au/LY).toFixed(2)} 광년`:au<.01?`${Math.round(au*AU).toLocaleString('ko-KR')} km`:`${au.toFixed(2)} AU`;}
const api={planet,moon,position,build,sample,remaining,distance,eqToEcl,elements,names,stars,AU,PC,LY,DAY,MU,add,sub,mul,norm,dot,cross,lambert,integrate};root.Astro=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);

// Coordinates and the single continuous landscape shared by gameplay, map and geometry.
// v1 districts keep their original local metres; district models are translated, not stretched.
export const WORLD_LIMIT=106;
export const OFFSETS=Object.freeze({perimeter:[0,34],anthill:[-23,14],blunt:[24,12],zed:[-28,-18],time:[27,-21],cape:[0,-15],x9:[0,-34],road:[0,0]});
export const worldPoint=(id,x,z)=>{const [dx,dz]=OFFSETS[id]||OFFSETS.road;return {x:x+dx,z:z+dz};};
export function moveDistrict(d){const [dx,dz]=OFFSETS[d.id];return {...d,x:d.x+dx,z:d.z+dz,b:[d.b[0]+dx,d.b[1]+dx,d.b[2]+dz,d.b[3]+dz]};}
// Woodland tracks meander through the actual gaps between the old facilities. Widths are metres.
export const TRACKS=[
 {name:'Старая дорога',width:4.7,kind:'asphalt',points:[[0,100],[0,62],[2,54],[-5,40],[-2,27],[2,12],[0,5],[0,-19],[0,-46],[-4,-59],[0,-67],[0,-96]]},
 {name:'Тропа архива',width:3.5,kind:'track',points:[[-4,53],[-16,52],[-30,45],[-42,49],[-61,52],[-61,24]]},
 {name:'Автопарк',width:3.5,kind:'track',points:[[-2,27],[14,34],[28,38],[42,48],[58,52],[62,50],[62,23]]},
 {name:'Заброшенная ветка',width:3.2,kind:'track',points:[[-61,24],[-60,14],[-70,3],[-65,-9],[-66,-23],[-66,-43],[-45,-42],[-24,-38],[-13,-28],[0,-27]]},
 {name:'Рельсовая просека',width:3.3,kind:'track',points:[[62,23],[66,10],[61,-2],[67,-14],[65,-28],[65,-46],[43,-46],[26,-37],[10,-36],[0,-39]]},
 {name:'Обход ядра',width:2.7,kind:'track',points:[[-42,-42],[-29,-63],[-17,-70],[0,-70],[16,-71],[29,-63],[43,-46]]},
 {name:'Тупик',width:2.5,kind:'track',points:[[-5,40],[-13,35],[-18,25],[-24,22]]}
];
export function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-u*dx,z-a[1]-u*dz);}
// Cache immutable road segment geometry once. Reject segments whose squared
// distance cannot improve the current edge distance. Evaluate the original
// Math.hypot only for possible minima (also near numerical ties) to preserve
// the exact floating-point result used by terrain generation and seeded foliage.
const TRACK_SEGMENTS=TRACKS.flatMap(road=>road.points.slice(1).map((b,i)=>{
 const a=road.points[i],ax=a[0],az=a[1],dx=b[0]-ax,dz=b[1]-az;
 return {ax,az,dx,dz,len2:dx*dx+dz*dz||1,half:road.width/2};
}));
export function trackDistance(x,z){
 let d=1e9;
 if(!Number.isFinite(x)||!Number.isFinite(z)){for(const road of TRACKS)for(let i=1;i<road.points.length;i++)d=Math.min(d,segmentDistance(x,z,road.points[i-1],road.points[i])-road.width/2);return d;}
 for(const q of TRACK_SEGMENTS){
  const limit=d+q.half;if(limit<0)continue;
  const px=x-q.ax,pz=z-q.az,u=Math.max(0,Math.min(1,(px*q.dx+pz*q.dz)/q.len2));
  const a=px-u*q.dx,b=pz-u*q.dz,sq=a*a+b*b,lim2=limit*limit;
  // Conservative relative roundoff guard makes near-ties fall through.
  if(sq>lim2+16*Number.EPSILON*Math.max(1,sq,lim2))continue;
  d=Math.min(d,Math.hypot(a,b)-q.half);
 }
 return d;
}
export const LANDMARKS=[{x:-25,z:44,label:'Старая берёза'},{x:-43,z:48,label:'Водонапорная башня'},{x:30,z:34,label:'Сгоревшая остановка'},{x:-63,z:8,label:'Лесной навес'},{x:61,z:-3,label:'Рельсовый мост'},{x:-18,z:24,label:'Тупик'},{x:3,z:-62,label:'Антенна Х-9'}];
// v1 saves retain the exact district-local position. On old roads the nearest new route is
// approximated by a smooth weighted translation; the world then checks actual collision geometry.
export function migrateLegacyPosition(p,oldDistricts){const area=oldDistricts.find(d=>p.x>=d.b[0]&&p.x<=d.b[1]&&p.z>=d.b[2]&&p.z<=d.b[3]);if(area)return {...p,...worldPoint(area.id,p.x,p.z)};let sx=0,sz=0,total=0;for(const d of oldDistricts){const w=1/(14+Math.hypot(d.x-p.x,d.z-p.z))**3;const [dx,dz]=OFFSETS[d.id];sx+=dx*w;sz+=dz*w;total+=w;}return {...p,x:p.x+sx/total,z:p.z+sz/total};}

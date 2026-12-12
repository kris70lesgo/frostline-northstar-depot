import {combatLayout,placementBounds} from './combat-layout';
export type Cover = { x: number; z: number; w: number; h: number; d: number; y?: number };
export const ARENA_SIZE = 32;
export const SPAWNS: [number, number][] = [[-24,24],[24,-24],[24,24],[-24,-24],[0,25],[0,-25]];
export const COVER: Cover[] = [
  ...[-18,18].flatMap(x => [-16,0,16].map(z => ({x,z,w:2.4,h:4.4,d:2.4}))),
  ...[-9,9].flatMap(x => [-10,10].map(z => ({x,z,w:7,h:2.25,d:1.5}))),
  {x:0,z:0,w:8,h:3.4,d:1.6},
  {x:-25,z:4,w:1.5,h:2.25,d:8},
  {x:25,z:-4,w:1.5,h:2.25,d:8},
];
export type MapId='depot'|'scifi'|'town';
export const isMapId=(value:unknown):value is MapId=>value==='depot'||value==='scifi'||value==='town';
export const mapName=(id:MapId)=>id==='scifi'?'ORBITAL STATION':id==='town'?'SLAVIC QUARTER':'NORTHSTAR DEPOT';
export const MAPS={
 depot:{size:32,cover:COVER,spawns:SPAWNS},
 scifi:{size:27,cover:[...combatLayout('scifi').filter(p=>p.solid!==false&&p.h>0).map(placementBounds),{x:0,z:-3,w:3.5,h:4.8,d:3.5,y:0}],spawns:[[0,24],[23,-24],[23,24],[-23,-24],[-14,24],[14,-24],[-24,4],[24,-10]] as [number,number][]},
 town:{size:28,cover:combatLayout('town').filter(p=>p.solid!==false&&p.h>0).map(placementBounds),spawns:[[-24,24],[24,-24],[24,24],[-24,-24],[-8,24],[8,-24],[-25,-10],[25,12]] as [number,number][]},
};
export function blocked(x:number,z:number,r=.4,map:MapId='depot') {
 const config=MAPS[map];
 if(Math.abs(x)>config.size-r||Math.abs(z)>config.size-r)return true;
 return config.cover.some(c=>(c.y??0)<2&&x+r>c.x-c.w/2&&x-r<c.x+c.w/2&&z+r>c.z-c.d/2&&z-r<c.z+c.d/2);
}
export function wallDistance(origin:number[],direction:number[],max=90,map:MapId='depot') {
 let nearest=max;
 for(const c of MAPS[map].cover){
  const lo=[c.x-c.w/2,c.y??0,c.z-c.d/2],hi=[c.x+c.w/2,(c.y??0)+c.h,c.z+c.d/2];let tmin=0,tmax=max;
  for(let i=0;i<3;i++){
   if(Math.abs(direction[i])<1e-7){if(origin[i]<lo[i]||origin[i]>hi[i]){tmin=max+1;break;}continue;}
   let a=(lo[i]-origin[i])/direction[i],b=(hi[i]-origin[i])/direction[i];if(a>b)[a,b]=[b,a];tmin=Math.max(tmin,a);tmax=Math.min(tmax,b);
  }
  if(tmin<=tmax)nearest=Math.min(nearest,tmin);
 }
 return nearest;
}
export function chooseSpawn(map:MapId,players:number[][]):[number,number]{
 const options=MAPS[map].spawns.filter(([x,z])=>!blocked(x,z,.5,map));
 if(!players.length)return options[0];
 return options.map(point=>({point,score:Math.min(...players.map(p=>{
  const dx=p[0]-point[0],dz=p[2]-point[1],distance=Math.hypot(dx,dz);
  const hidden=wallDistance([point[0],1.64,point[1]],[dx/(distance||1),0,dz/(distance||1)],distance,map)<distance-.2;
  return distance+(hidden?25:0);
 }))})).sort((a,b)=>b.score-a.score)[0].point;
}
/** Grid navigation around cover, reused by bots on each combat map. */
export function findPath(from:number[],to:number[],map:MapId):[number,number][]{
 const size=MAPS[map].size,span=size*2+1;
 const key=(x:number,z:number)=>(z+size)*span+x+size;
 let sx=Math.round(from[0]),sz=Math.round(from[1]),tx=Math.round(to[0]),tz=Math.round(to[1]);
 // Players can stand on a free fractional position beside a blocked rounded cell.
 const nearest=(x:number,z:number):[number,number]|undefined=>{
  for(let radius=0;radius<=2;radius++)for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++)if(!blocked(x+dx,z+dz,.5,map))return [x+dx,z+dz];
 };
 const startCell=nearest(sx,sz),endCell=nearest(tx,tz);if(!startCell||!endCell)return [];
 [sx,sz]=startCell;[tx,tz]=endCell;
 const start=key(sx,sz),goal=key(tx,tz),parents=new Map<number,number>([[start,-1]]),queue:[number,number][]=[[sx,sz]];
 for(let n=0;n<queue.length;n++){
  const [x,z]=queue[n],current=key(x,z);if(current===goal)break;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,k=key(nx,nz);if(parents.has(k)||blocked(nx,nz,.5,map))continue;
   parents.set(k,current);queue.push([nx,nz]);
  }
 }
 if(!parents.has(goal))return [];
 const path:[number,number][]=[];for(let k=goal;k!==start;k=parents.get(k)!){path.push([k%span-size,Math.floor(k/span)-size]);}return path.reverse();
}

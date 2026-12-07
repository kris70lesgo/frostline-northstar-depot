export type Cover = { x: number; z: number; w: number; h: number; d: number };
export const ARENA_SIZE = 32;
export const SPAWNS: [number, number][] = [[-24,24],[24,-24],[24,24],[-24,-24],[0,25],[0,-25]];
export const COVER: Cover[] = [
  ...[-18,18].flatMap(x => [-16,0,16].map(z => ({x,z,w:2.4,h:4.4,d:2.4}))),
  ...[-9,9].flatMap(x => [-10,10].map(z => ({x,z,w:7,h:2.25,d:1.5}))),
  {x:0,z:0,w:8,h:3.4,d:1.6},
  {x:-25,z:4,w:1.5,h:2.25,d:8},
  {x:25,z:-4,w:1.5,h:2.25,d:8},
];
export function blocked(x:number,z:number,r=.4) {
  if(Math.abs(x)>ARENA_SIZE-r || Math.abs(z)>ARENA_SIZE-r) return true;
  return COVER.some(c=>x+r>c.x-c.w/2 && x-r<c.x+c.w/2 && z+r>c.z-c.d/2 && z-r<c.z+c.d/2);
}
export function wallDistance(origin:number[],direction:number[],max=90) {
  let nearest=max;
  for(const c of COVER){
    const lo=[c.x-c.w/2,0,c.z-c.d/2], hi=[c.x+c.w/2,c.h,c.z+c.d/2];
    let tmin=0,tmax=max;
    for(let i=0;i<3;i++){
      if(Math.abs(direction[i])<1e-7){if(origin[i]<lo[i] || origin[i]>hi[i]){tmin=max+1;break;}continue;}
      let a=(lo[i]-origin[i])/direction[i],b=(hi[i]-origin[i])/direction[i];
      if(a>b)[a,b]=[b,a];tmin=Math.max(tmin,a);tmax=Math.min(tmax,b);
    }
    if(tmin<=tmax)nearest=Math.min(nearest,tmin);
  }
  return nearest;
}

/** Shared placement dimensions drive rendering, walking and server-side hit blocking. */
export type NewMapId='scifi'|'town';
export type CombatPlacement={asset:string;x:number;z:number;w:number;h:number;d:number;y?:number;yaw?:number;flip?:boolean;solid?:boolean};
export function combatLayout(id:NewMapId):CombatPlacement[]{
 if(id==='scifi'){
  const pieces:CombatPlacement[]=[];
  for(let x=-26;x<=26;x+=4)for(let z=-26;z<=26;z+=4){
   pieces.push({asset:'Platform_DarkPlates',x,z,w:4,h:0,d:4,solid:false});
   pieces.push({asset:'Platform_Metal2',x,z,w:4,h:0,d:4,y:10.2,flip:true,solid:false});
  }
  const wall=(x:number,z:number,length:number,yaw=0)=>pieces.push({asset:'WallBand_Straight',x,z,w:.3,h:3,d:length,yaw});
  // Layered perimeter: red-banded lower wall, upper observation band, cable cornice.
  for(let a=-26;a<=26;a+=4)for(const [x,z,yaw] of [[-28,a,0],[28,a,Math.PI],[a,-28,Math.PI/2],[a,28,-Math.PI/2]]){
   wall(x,z,4,yaw);
   pieces.push({asset:'TopWindow_Straight',x,z,w:.67,h:2,d:4,y:3,yaw},
    {asset:'WallBand_Straight',x,z,w:.3,h:3,d:4,y:5,yaw},
    {asset:'TopCables_Straight',x,z,w:.5,h:2.2,d:4,y:8,yaw});
  }
  // Central hall framed by the supplied ten-meter angled structural supports.
  for(const x of [-9,9])for(const z of [-16,-8,0,8,16])pieces.push({asset:'Column_Large_Straight',x,z,w:1.4,h:10,d:1.96,yaw:x<0?Math.PI/2:-Math.PI/2});
  // Side bulkheads break sightlines, with four cross connections into the hall.
  for(const x of [-13,13])for(const z of [-17,-9,9,17])wall(x,z,6);
  for(const z of [-18,18])for(const x of [-19,19])wall(x,z,8,Math.PI/2);
  // Upper service ledges are architectural dressing, above the ground routes.
  for(const x of [-16,16])for(const z of [-20,-12,-4,4,12,20]){
   pieces.push({asset:'Platform_Metal2',x,z,w:4,h:0,d:8,y:4.6,solid:false});
   pieces.push({asset:'Prop_Rail_4',x:x<0?-14:14,z,w:.07,h:.86,d:4,y:4.6,solid:false});
  }
  // Western roofed bypass and cross exit retained for flanking.
  for(const z of [-15,-9,9,15]){wall(-20,z,6);wall(-25,z,6);}
  for(const z of [-14,-6,2,10,16])pieces.push({asset:'Platform_Metal2',x:-22.5,z,w:5.7,h:.1,d:8,y:3.5,flip:true});
  // Center containment pedestal: the matching tank is not in Standard, so the
  // browser supplies glass/rings and the pack supplies the alien and platform.
  pieces.push({asset:'Platform_Round1',x:0,z:-3,w:5.8,h:.22,d:5.8,solid:false},
   {asset:'Alien_Cyclop',x:0,z:-3,w:1.25,h:2.5,d:1.4,y:1.4,solid:false},
   {asset:'Column_Hollow',x:0,z:-3,w:3.4,h:.5,d:3.4,y:4.8});
  for(const [x,z] of [[20,-14],[24,-3],[20,10],[-4,-17],[4,17],[-16,20],[16,-20]])pieces.push({asset:'Prop_Crate3',x,z,w:2.2,h:1.9,d:2.2});
  for(const [x,z] of [[-7,-4],[7,-4],[-17,-11],[17,11]])pieces.push({asset:'Prop_Computer',x,z,w:.85,h:1.6,d:.65,yaw:x<0?Math.PI/2:-Math.PI/2});
  for(const [x,z] of [[-18,-3],[18,3],[3,-23],[-3,23]])pieces.push({asset:'Prop_Barrel_Large',x,z,w:.7,h:1.3,d:.7});
  for(const [x,z] of [[-6,24],[6,-24],[-24,-23],[24,23]])pieces.push({asset:'ShortWall_Band2_Straight',x,z,w:.2,h:2,d:4,yaw:Math.PI/2});
  for(const x of [-6,6])for(const z of [-20,-12,-4,4,12,20])pieces.push({asset:'Decal_Line_Straight',x,z,w:.14,h:0,d:4,y:.012,solid:false});
  for(const [x,z] of [[-5,9],[5,-12],[-18,8],[18,-9]])pieces.push({asset:'Prop_Cable_3',x,z,w:1.56,h:.12,d:5.73,solid:false});
  for(const z of [-20,-12,-4,4,12,20])pieces.push({asset:'Prop_Light_Wide',x:0,z,w:1.32,h:.18,d:.45,y:9.8,flip:true,solid:false});
  return pieces;
 }
 const p:CombatPlacement[]=[
  // Building blocks define three winding streets and a broken central square.
  {asset:'EA03_Town_Building_Administrative _01a',x:-10,z:-9,w:12,h:7.5,d:8},
  {asset:'EA03_Village_OutBuilding_Shed_03b',x:9,z:8,w:11,h:6,d:8},
  {asset:'EA03_Village_OutBuilding_Shed_01a',x:12,z:-12,w:8,h:5.5,d:9},
  {asset:'EA03_Village_OutBuilding_Convenience_01a',x:-12,z:13,w:7,h:4,d:7},
  {asset:'EA03_Village_OutBuilding_Shed_01a',x:-21,z:-2,w:6,h:4,d:5},
  {asset:'EA03_Village_OutBuilding_Shed_03b',x:22,z:0,w:5,h:4,d:7},
 ];
 for(const z of [-23,-17,-11,-5,1,7,13,19,25])for(const x of [-20,0,20])p.push({asset:'EA03_Environment_Road_Cobble_01a',x,z,w:4.3,h:.04,d:6,y:-.035,solid:false});
 for(const [x,z] of [[-5,0],[6,-3],[4,18],[-4,-20],[19,18],[-20,-18]])p.push({asset:'EA03_Prop_Container_Crate_01a',x,z,w:2.1,h:1.6,d:2.1});
 for(const [x,z] of [[-3,3],[3,-4],[-16,23],[16,-24]])p.push({asset:'EA03_Prop_Container_Barrel_01d',x,z,w:1.1,h:1.4,d:1.1});
 for(const [x,z,yaw] of [[-7,21,0],[7,-22,0],[-24,8,Math.PI/2],[24,-7,Math.PI/2]])p.push({asset:'EA03_Fence_Plank_02a',x,z,w:6,h:2.2,d:.35,yaw});
 // A roofed market passage on the western flank. Its supports have separate colliders.
 p.push({asset:'EA03_Village_Hut_Roof_Cut_01c',x:-21,z:13,w:7,h:2.4,d:8,y:3.1});
 for(const x of [-24,-18])for(const z of [9.5,16.5])p.push({asset:'EA03_Wooden_Pin_01a',x,z,w:.3,h:3.2,d:.3});
 for(const [x,z] of [[-25,-24],[25,24],[-25,24],[25,-24],[-2,25],[2,-26]])p.push({asset:'EA03_Nature_Tree_02b',x,z,w:3,h:9,d:3,solid:false});
 for(let a=-24;a<=24;a+=6){
  p.push({asset:'EA03_Fence_Cobble_01a',x:a,z:-29,w:6,h:2.3,d:.6},{asset:'EA03_Fence_Cobble_01a',x:a,z:29,w:6,h:2.3,d:.6});
  p.push({asset:'EA03_Fence_Cobble_01a',x:-29,z:a,w:6,h:2.3,d:.6,yaw:Math.PI/2},{asset:'EA03_Fence_Cobble_01a',x:29,z:a,w:6,h:2.3,d:.6,yaw:Math.PI/2});
 }
 return p;
}
export function placementBounds(p:CombatPlacement){
 const c=Math.abs(Math.cos(p.yaw??0)),s=Math.abs(Math.sin(p.yaw??0));
 return {x:p.x,z:p.z,w:p.w*c+p.d*s,d:p.d*c+p.w*s,h:p.h,y:p.y??0};
}

/** Shared placement dimensions drive rendering, walking and server-side hit blocking. */
export type NewMapId='scifi'|'town';
export type CombatPlacement={asset:string;x:number;z:number;w:number;h:number;d:number;y?:number;yaw?:number;solid?:boolean};
export function combatLayout(id:NewMapId):CombatPlacement[]{
 if(id==='scifi'){
  const pieces:CombatPlacement[]=[];
  for(let x=-26;x<=26;x+=4)for(let z=-26;z<=26;z+=4)pieces.push({asset:'Platform_Metal',x,z,w:4,h:0,d:4,solid:false});
  const wall=(x:number,z:number,length:number,yaw=0)=>pieces.push({asset:'WallAstra_Straight',x,z,w:.65,h:3.8,d:length,yaw});
  for(let a=-26;a<=26;a+=4){wall(-28,a,4);wall(28,a,4);wall(a,-28,4,Math.PI/2);wall(a,28,4,Math.PI/2);}
  // Offset central reactor rooms leave cross connections instead of a spawn-to-spawn firing lane.
  for(const x of [-9,9]){wall(x,0,16);wall(x,-14,6);wall(x,14,6);}
  for(const z of [-8,8]){wall(-5.5,z,6,Math.PI/2);wall(5.5,-z,6,Math.PI/2);}
  // Covered west service tunnel, with open ends and a cross exit at its midpoint.
  for(const z of [-15,-9,9,15]){wall(-20,z,6);wall(-25,z,6);}
  for(const z of [-14,-6,2,10,16])pieces.push({asset:'Platform_Metal',x:-22.5,z,w:5.7,h:.22,d:8,y:3.5});
  // East cargo route has staggered cover and wider turns.
  for(const [x,z] of [[20,-14],[24,-3],[20,10],[-4,-17],[4,17],[-16,20],[16,-20]])pieces.push({asset:'Prop_Crate3',x,z,w:2.8,h:2.1,d:2.8});
  for(const [x,z] of [[-16,-20],[16,20],[-3,1],[4,-1]])pieces.push({asset:'Column_Astra',x,z,w:1.5,h:4,d:1.5});
  for(const [x,z] of [[-13,-11],[13,11]])pieces.push({asset:'Prop_Computer',x,z,w:1.5,h:1.8,d:.9});
  for(const [x,z] of [[-18,-3],[18,3],[3,-23],[-3,23]])pieces.push({asset:'Prop_Barrel_Large',x,z,w:1.2,h:1.5,d:1.2});
  for(const [x,z] of [[-6,24],[6,-24],[-24,-23],[24,23]])pieces.push({asset:'ShortWall_MetalPlates_Straight',x,z,w:4,h:2.3,d:.6,yaw:Math.PI/2});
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

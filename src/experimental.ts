import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export type ExperimentalId = 'scifi' | 'town';
type Placement = {asset:string;x:number;z:number;span:number;y?:number;yaw?:number;solid?:boolean};
type Asset = {name:string;url:string;min:number[];max:number[];triangles:number};
export function experimentalLayout(id:ExperimentalId):Placement[] {
  if(id==='scifi')return [
    ...Array.from({length:64},(_,i)=>({asset:'Platform_Metal',x:-14+i%8*4,z:-14+Math.floor(i/8)*4,span:4,solid:false})),
    ...[-16,16].flatMap(x=>Array.from({length:8},(_,i)=>({asset:'WallAstra_Straight',x,z:-14+i*4,span:4}))),
    ...[-16,16].flatMap(z=>Array.from({length:8},(_,i)=>({asset:'WallAstra_Straight',x:-14+i*4,z,span:4,yaw:Math.PI/2}))),
    ...[-7,7].flatMap(x=>[-7,7].map(z=>({asset:'Column_Astra',x,z,span:1.2}))),
    ...[-5,5].flatMap(x=>[-3,3].map(z=>({asset:'Prop_Crate3',x,z,span:2}))),
    {asset:'Prop_Computer',x:-12,z:-11,span:1.4},{asset:'Prop_Chest',x:10,z:-10,span:2},
    {asset:'Prop_Barrel_Large',x:12,z:7,span:1.2},{asset:'Prop_Crate4',x:-11,z:5,span:2},
    {asset:'Door_Frame_A',x:0,z:-10,span:4,solid:false},
  ];
  return [
    {asset:'EA03_Town_Building_Administrative _01a',x:-13,z:-9,span:15},
    {asset:'EA03_Village_OutBuilding_Shed_01a',x:13,z:-8,span:10},
    {asset:'EA03_Village_OutBuilding_Shed_03b',x:-13,z:10,span:9},
    {asset:'EA03_Village_OutBuilding_Convenience_01a',x:13,z:10,span:7},
    ...[-21,21].flatMap(x=>[-18,0,18].map(z=>({asset:'EA03_Nature_Tree_02b',x,z,span:4,solid:false}))),
    ...[-9,9].map(x=>({asset:'EA03_Prop_Town_Bench_01a',x,z:0,span:2.3})),
    ...[-5,5].map(x=>({asset:'EA03_Prop_Container_Barrel_01d',x,z:-5,span:1})),
    {asset:'EA03_Prop_Container_Crate_01a',x:5,z:5,span:1.5},
    ...Array.from({length:10},(_,i)=>({asset:'EA03_Environment_Road_Cobble_01a',x:0,z:-22+i*4.8,span:5,y:-.5,solid:false})),
    ...[-7,7].flatMap(x=>[-18,18].map(z=>({asset:'EA03_Nature_Bush_01a',x,z,span:2,solid:false}))),
  ];
}

/** Isolated opt-in sandbox. Never used by normal matchmaking or default arena. */
export class ExperimentalMap {
  readonly scene=new THREE.Scene();
  readonly spawn=new THREE.Vector3(0,0,12);
  readonly solids:THREE.Mesh[]=[];
  readonly collision:THREE.Box3[]=[];
  private readonly targets:THREE.Mesh[]=[];
  private readonly lights:THREE.Light[]=[];
  private readonly baseIntensity:number[]=[];
  private hitTargets=new Set<THREE.Object3D>();
  shots=0;hits=0;score=0;dark=false;
  readonly limit:number;
  constructor(readonly id:ExperimentalId){
    this.limit=id==='scifi'?15:25;
    this.scene.background=new THREE.Color(id==='scifi'?0x131e2a:0x9cbdc9);
    this.scene.fog=new THREE.Fog(id==='scifi'?0x131e2a:0x9cbdc9,40,95);
    const ambient=new THREE.HemisphereLight(id==='scifi'?0xc6e8ff:0xe1f2ff,0x575749,id==='scifi'?2:2.4);
    const sun=new THREE.DirectionalLight(id==='scifi'?0x8dd8ff:0xffe1ac,2.5);sun.position.set(-12,24,10);
    this.lights.push(ambient,sun);this.baseIntensity.push(ambient.intensity,sun.intensity);this.scene.add(ambient,sun);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(this.limit*2+4,this.limit*2+4),new THREE.MeshStandardMaterial({color:id==='scifi'?0x344250:0x8e9468,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;this.scene.add(floor);this.solids.push(floor);
    if(id==='town'){
      // Low perimeter keeps the test area finite and visibly communicates its bounds.
      for(const [x,z,w,d] of [[-26,0,.4,52],[26,0,.4,52],[0,-26,52,.4],[0,26,52,.4]]){
        const wall=new THREE.Mesh(new THREE.BoxGeometry(w,1,d),new THREE.MeshStandardMaterial({color:0x6c7066,roughness:1}));wall.position.set(x,.5,z);this.scene.add(wall);this.solids.push(wall);
      }
    }
    for(const x of [-3,0,3]){
      const target=new THREE.Mesh(new THREE.BoxGeometry(.7,1.1,.12),new THREE.MeshStandardMaterial({color:0xf4ae3f,emissive:0x372109,roughness:.8}));
      target.position.set(x,1.5,-4);target.name='SandboxTarget';this.scene.add(target);this.targets.push(target);
      const post=new THREE.Mesh(new THREE.BoxGeometry(.06,.95,.06),new THREE.MeshStandardMaterial({color:0x414c50}));post.position.set(x,.475,-4);this.scene.add(post);
    }
  }
  static async load(id:ExperimentalId){
    const response=await fetch(`/assets/experimental/${id}/catalog.json`);if(!response.ok)throw new Error('Map catalog unavailable');
    const catalog:Asset[]=await response.json(),byName=new Map(catalog.map(a=>[a.name,a]));
    const layout=experimentalLayout(id),loader=new GLTFLoader(),templates=new Map<string,THREE.Group>();
    const materials=new Map<string,THREE.Material>();
    await Promise.all([...new Set(layout.map(p=>p.asset))].map(async name=>{
      const asset=byName.get(name);if(!asset)throw new Error(`Missing ${id} asset: ${name}`);
      const {scene}=await loader.loadAsync(asset.url);
      scene.traverse(o=>{if(o instanceof THREE.Mesh){
        const shared=(m:THREE.Material)=>{const existing=materials.get(m.name);if(existing)return existing;materials.set(m.name,m);return m;};
        o.material=Array.isArray(o.material)?o.material.map(shared):shared(o.material);
      }});templates.set(name,scene);
    }));
    const map=new ExperimentalMap(id);
    for(const place of layout){
      const object=templates.get(place.asset)!.clone(true);object.name=place.asset;
      object.rotation.y=place.yaw??0;
      const initial=new THREE.Box3().setFromObject(object),size=initial.getSize(new THREE.Vector3());
      object.scale.multiplyScalar(place.span/Math.max(size.x,size.z));object.updateMatrixWorld(true);
      const box=new THREE.Box3().setFromObject(object),center=box.getCenter(new THREE.Vector3());
      object.position.set(place.x-center.x,(place.y??0)-box.min.y,place.z-center.z);map.scene.add(object);object.updateMatrixWorld(true);
      object.traverse(o=>{if(o instanceof THREE.Mesh)map.solids.push(o);});
      if(place.solid!==false)map.collision.push(new THREE.Box3().setFromObject(object));
    }
    map.scene.updateMatrixWorld(true);
    if(map.blocked(map.spawn.x,map.spawn.z))throw new Error('Experimental spawn obstructed');
    return map;
  }
  blocked(x:number,z:number,r=.4){
    return Math.abs(x)>this.limit-r||Math.abs(z)>this.limit-r||this.collision.some(b=>x+r>b.min.x&&x-r<b.max.x&&z+r>b.min.z&&z-r<b.max.z);
  }
  fire(ray:THREE.Raycaster,range:number){
    this.shots++;ray.far=range;
    const hit=ray.intersectObjects([...this.targets,...this.solids],false)[0];
    if(!hit||!this.targets.includes(hit.object as THREE.Mesh))return false;
    this.hits++;this.score+=10;this.hitTargets.add(hit.object);
    ((hit.object as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(0x70d7a0);return true;
  }
  clear(){this.shots=0;this.hits=0;this.score=0;this.hitTargets.clear();this.targets.forEach(t=>(t.material as THREE.MeshStandardMaterial).color.set(0xf4ae3f));}
  toggleLight(){this.dark=!this.dark;this.lights.forEach((l,i)=>l.intensity=this.baseIntensity[i]*(this.dark?.2:1));}
  get status(){return `EXPERIMENTAL ${this.id==='scifi'?'SCI-FI BAY':'SLAVIC COURTYARD'} · SOLO TEST · HITS ${this.hits}/${this.shots} · T RESET · L LIGHTS · ESC RETURN`;}
}

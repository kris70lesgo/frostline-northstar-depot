import * as THREE from 'three';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { combatLayout } from './combat-layout';
import { MAPS, blocked, mapName } from './map';
export type ExperimentalId='scifi'|'town';
export const experimentalLayout=combatLayout;
type Asset={name:string;url:string};

/** Full combat environment; collision dimensions are shared with the relay. */
export class ExperimentalMap {
 readonly scene=new THREE.Scene();
 readonly solids:THREE.Mesh[]=[];
 constructor(readonly id:ExperimentalId){
  const config=MAPS[id];
  this.scene.name=mapName(id);
  this.scene.background=new THREE.Color(id==='scifi'?0x080e11:0xa8c8d8);
  this.scene.fog=new THREE.Fog(id==='scifi'?0x080e11:0xa8c8d8,35,95);
  this.scene.add(new THREE.HemisphereLight(id==='scifi'?0x9caeae:0xe1f2ff,id==='scifi'?0x131a1b:0x5c5544,id==='scifi'?.38:2.3));
  const sun=new THREE.DirectionalLight(id==='scifi'?0xa9dfff:0xffe1ac,id==='scifi'?.18:2.7);sun.position.set(-18,30,14);this.scene.add(sun);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(62,62),new THREE.MeshStandardMaterial({color:id==='scifi'?0x303c47:0x92976a,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.03;this.scene.add(floor);
  const invisible=new THREE.MeshBasicMaterial({visible:false});
  for(const c of config.cover){
   const proxy=new THREE.Mesh(new THREE.BoxGeometry(c.w,c.h,c.d),invisible);proxy.name='SharedCombatCollider';proxy.position.set(c.x,(c.y??0)+c.h/2,c.z);this.scene.add(proxy);this.solids.push(proxy);
  }
  if(id==='scifi'){
   const box=(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);this.scene.add(mesh);return mesh;};
   const white=new THREE.MeshBasicMaterial({color:0xe0f5ed}),amber=new THREE.MeshBasicMaterial({color:0xcfa84d});
   // Local pools of light, with bright fixtures rather than daylight illumination.
   for(const z of [-20,-12,-4,4,12,20]){
    box(6,.055,.13,0,9.65,z,white);
    const light=new THREE.PointLight(0xd9efe5,95,19,2);light.position.set(0,7,z);this.scene.add(light);
    for(const x of [-18,18])box(.07,.025,5,x,.035,z,amber);
   }
   for(const x of [-26,26])for(const z of [-20,-4,12]){
    box(.12,.16,1,x,3,z,white);const light=new THREE.PointLight(0x8ca8b2,18,11,2);light.position.set(x,3,z);this.scene.add(light);
   }
   const metal=new THREE.MeshStandardMaterial({color:0x253235,metalness:.8,roughness:.3});
   const glow=new THREE.MeshBasicMaterial({color:0x88d541});
   const ring=(radius:number,tube:number,y:number,material:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,8,48),material);mesh.rotation.x=Math.PI/2;mesh.position.set(0,y,-3);this.scene.add(mesh);};
   for(const y of [.35,.6,4.5,4.8])ring(1.7,.15,y,metal);
   for(const y of [.7,4.4])ring(1.55,.035,y,glow);
   const glass=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.55,3.7,40,1,true),new THREE.MeshPhysicalMaterial({color:0x579338,transparent:true,opacity:.2,metalness:0,roughness:.12,side:THREE.DoubleSide,depthWrite:false}));glass.position.set(0,2.55,-3);this.scene.add(glass);
   for(const x of [-1.65,1.65])box(.18,4.1,.18,x,2.5,-3,metal);
   const coreLight=new THREE.PointLight(0x9fe34d,16,9,2);coreLight.position.set(0,2.5,-3);this.scene.add(coreLight);

  }
 }
 static async load(id:ExperimentalId){
  const response=await fetch(`/assets/experimental/${id}/catalog.json`);if(!response.ok)throw new Error('Map catalog unavailable');
  const catalog:Asset[]=await response.json(),byName=new Map(catalog.map(a=>[a.name,a]));
  const layout=combatLayout(id),loader=new GLTFLoader(),templates=new Map<string,THREE.Group>();
  await Promise.all([...new Set(layout.map(p=>p.asset))].map(async name=>{
   const asset=byName.get(name);if(!asset)throw new Error(`Missing ${id} asset: ${name}`);
   const {scene}=await loader.loadAsync(asset.url);
   // The town exporter omits metallicFactor (glTF defaults to metal), although
   // these are painted wood/stone palette materials. Restore dielectric response.
   if(id==='town')scene.traverse(o=>{if(o instanceof THREE.Mesh)for(const material of (Array.isArray(o.material)?o.material:[o.material]))if(material instanceof THREE.MeshStandardMaterial){material.metalness=0;material.roughness=Math.max(.75,material.roughness);}});
   templates.set(name,scene);
  }));
  const map=new ExperimentalMap(id),visuals=new THREE.Group();visuals.name='EnvironmentAssets';map.scene.add(visuals);
  for(const p of layout){
   const model=cloneRig(templates.get(p.asset)!);model.updateMatrixWorld(true);
   const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
   model.scale.set(p.w/(size.x||1),size.y>.00001?p.h/size.y:1,p.d/(size.z||1));model.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3());model.position.set(-center.x,-box.min.y,-center.z);
   const holder=new THREE.Group();holder.name=p.asset;holder.add(model);holder.position.set(p.x,p.y??0,p.z);holder.rotation.y=p.yaw??0;if(p.flip){model.rotation.x=Math.PI;model.position.y=0;}visuals.add(holder);
  }
  map.scene.updateMatrixWorld(true);
  // Repeated walls, floor tiles and props share one draw call per geometry/material.
  const buckets=new Map<string,THREE.Mesh[]>();
  visuals.traverse(o=>{if(o instanceof THREE.Mesh&&!(o instanceof THREE.SkinnedMesh)){const key=o.geometry.uuid+JSON.stringify((Array.isArray(o.material)?o.material:[o.material]).map(m=>m.uuid));const bucket=buckets.get(key)??[];bucket.push(o);buckets.set(key,bucket);}});
  for(const meshes of buckets.values())if(meshes.length>2){
   const instanced=new THREE.InstancedMesh(meshes[0].geometry,meshes[0].material,meshes.length);instanced.name='BatchedEnvironment';
   meshes.forEach((mesh,i)=>{instanced.setMatrixAt(i,mesh.matrixWorld);mesh.removeFromParent();});instanced.computeBoundingSphere();map.scene.add(instanced);
  }
  map.scene.updateMatrixWorld(true);
  for(const [x,z] of MAPS[id].spawns)if(blocked(x,z,.5,id))throw new Error(`Blocked spawn ${id}: ${x},${z}`);
  return map;
 }
}

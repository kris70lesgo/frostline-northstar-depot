import * as THREE from 'three';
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
  this.scene.background=new THREE.Color(id==='scifi'?0x172838:0xa8c8d8);
  this.scene.fog=new THREE.Fog(id==='scifi'?0x172838:0xa8c8d8,48,110);
  this.scene.add(new THREE.HemisphereLight(id==='scifi'?0xc6e8ff:0xe1f2ff,0x5c5544,2.3));
  const sun=new THREE.DirectionalLight(id==='scifi'?0xa9dfff:0xffe1ac,2.7);sun.position.set(-18,30,14);this.scene.add(sun);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(62,62),new THREE.MeshStandardMaterial({color:id==='scifi'?0x303c47:0x92976a,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.03;this.scene.add(floor);
  const invisible=new THREE.MeshBasicMaterial({visible:false});
  for(const c of config.cover){
   const proxy=new THREE.Mesh(new THREE.BoxGeometry(c.w,c.h,c.d),invisible);proxy.name='SharedCombatCollider';proxy.position.set(c.x,(c.y??0)+c.h/2,c.z);this.scene.add(proxy);this.solids.push(proxy);
  }
  if(id==='scifi'){
   const stripGeometry=new THREE.BoxGeometry(.07,.025,3.5),stripMaterial=new THREE.MeshBasicMaterial({color:0x78dbf1});
   for(const x of [-26,-19,19,26])for(const z of [-20,-12,-4,4,12,20]){const strip=new THREE.Mesh(stripGeometry,stripMaterial);strip.position.set(x,.025,z);this.scene.add(strip);}
   for(const z of [-12,0,12]){const lamp=new THREE.PointLight(0x7abaff,12,14,2);lamp.position.set(-22.5,3,z);this.scene.add(lamp);}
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
   const model=templates.get(p.asset)!.clone(true);model.updateMatrixWorld(true);
   const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
   model.scale.set(p.w/(size.x||1),size.y>.00001?p.h/size.y:1,p.d/(size.z||1));model.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3());model.position.set(-center.x,-box.min.y,-center.z);
   const holder=new THREE.Group();holder.name=p.asset;holder.add(model);holder.position.set(p.x,p.y??0,p.z);holder.rotation.y=p.yaw??0;visuals.add(holder);
  }
  map.scene.updateMatrixWorld(true);
  // Repeated walls, floor tiles and props share one draw call per geometry/material.
  const buckets=new Map<string,THREE.Mesh[]>();
  visuals.traverse(o=>{if(o instanceof THREE.Mesh){const key=o.geometry.uuid+JSON.stringify((Array.isArray(o.material)?o.material:[o.material]).map(m=>m.uuid));const bucket=buckets.get(key)??[];bucket.push(o);buckets.set(key,bucket);}});
  for(const meshes of buckets.values())if(meshes.length>2){
   const instanced=new THREE.InstancedMesh(meshes[0].geometry,meshes[0].material,meshes.length);instanced.name='BatchedEnvironment';
   meshes.forEach((mesh,i)=>{instanced.setMatrixAt(i,mesh.matrixWorld);mesh.removeFromParent();});instanced.computeBoundingSphere();map.scene.add(instanced);
  }
  map.scene.updateMatrixWorld(true);
  for(const [x,z] of MAPS[id].spawns)if(blocked(x,z,.5,id))throw new Error(`Blocked spawn ${id}: ${x},${z}`);
  return map;
 }
}

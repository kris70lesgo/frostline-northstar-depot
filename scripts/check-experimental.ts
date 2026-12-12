import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {experimentalLayout,ExperimentalMap} from '../src/experimental';
for(const id of ['scifi','town'] as const){
 const root=`public/assets/experimental/${id}`;
 const catalog=JSON.parse(fs.readFileSync(`${root}/catalog.json`,'utf8'));
 assert.equal(catalog.length,id==='scifi'?190:225);
 const index=new Map<string,any>(catalog.map((a:any)=>[a.name,a]));
 for(const a of catalog){
  const file='public'+a.url;assert.ok(fs.existsSync(file),file);
  if(file.endsWith('.gltf')){
   const d=JSON.parse(fs.readFileSync(file,'utf8'));
   for(const ref of [...(d.buffers??[]),...(d.images??[])])assert.ok(fs.existsSync(path.join(path.dirname(file),decodeURIComponent(ref.uri))),`${file} -> ${ref.uri}`);
  }
 }
 const map=new ExperimentalMap(id);
 for(const p of experimentalLayout(id)){
  const a=index.get(p.asset);assert.ok(a,`Layout asset exists: ${p.asset}`);
  if(p.solid===false)continue;
  let box=new THREE.Box3(new THREE.Vector3(...a.min),new THREE.Vector3(...a.max));
  box.applyMatrix4(new THREE.Matrix4().makeRotationY(p.yaw??0));
  const size=box.getSize(new THREE.Vector3());const scale=p.span/Math.max(size.x,size.z);
  box=new THREE.Box3(new THREE.Vector3(p.x-size.x*scale/2,p.y??0,p.z-size.z*scale/2),new THREE.Vector3(p.x+size.x*scale/2,(p.y??0)+size.y*scale,p.z+size.z*scale/2));map.collision.push(box);
 }
 assert.equal(map.blocked(map.spawn.x,map.spawn.z),false,'Safe spawn');
 assert.equal(map.blocked(map.limit+1,0),true,'World bounds');
 // Central traversal lane stays open from spawn to the target row.
 for(let z=0;z<=12;z+=.5)assert.equal(map.blocked(0,z),false,`Clear central route ${z}`);
 map.scene.updateMatrixWorld(true);
 const ray=new THREE.Raycaster(new THREE.Vector3(0,1.5,12),new THREE.Vector3(0,0,-1));
 assert.equal(map.fire(ray,65),true);assert.equal(map.hits,1);map.clear();assert.equal(map.shots,0);
 map.toggleLight();assert.equal(map.dark,true);map.toggleLight();assert.equal(map.dark,false);
 console.log(`PASS ${id}: ${catalog.length} installed assets, file dependencies, layout, spawn, route, targets, reset, lights`);
}

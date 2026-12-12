import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {combatLayout} from '../src/combat-layout';
import {ExperimentalMap} from '../src/experimental';
import {MAPS,blocked,findPath,chooseSpawn,wallDistance} from '../src/map';
for(const id of ['scifi','town'] as const){
 const catalog=JSON.parse(fs.readFileSync(`public/assets/experimental/${id}/catalog.json`,'utf8'));
 const index=new Map<string,any>(catalog.map((a:any)=>[a.name,a]));
 for(const a of catalog){
  const file='public'+a.url;assert.ok(fs.existsSync(file),file);
  if(file.endsWith('.gltf')){
   const d=JSON.parse(fs.readFileSync(file,'utf8'));
   for(const ref of [...(d.buffers??[]),...(d.images??[])])assert.ok(fs.existsSync(path.join(path.dirname(file),decodeURIComponent(ref.uri))),`${file} -> ${ref.uri}`);
  }
 }
 for(const p of combatLayout(id))assert.ok(index.has(p.asset),p.asset);
 const config=MAPS[id],map=new ExperimentalMap(id);map.scene.updateMatrixWorld(true);
 assert.equal(map.solids.length,config.cover.length);
 for(const spawn of config.spawns){
  assert.equal(blocked(...spawn,.5,id),false,'Clear spawn');
  assert.ok(findPath(spawn,[0,0],id).length,'Every spawn can reach the central combat area');
  for(const target of config.spawns)if(target!==spawn)assert.ok(findPath(spawn,target,id).length,'Spawns share a connected arena');
 }
 // Reachable flank passages and center, not a single shooting lane.
 for(const zone of id==='scifi'?[[-22,0],[22,0],[0,0]]:[[-21,13],[0,0],[20,20]])assert.ok(findPath(config.spawns[0],zone,id).length,`Reachable zone ${zone}`);
 assert.ok(blocked(config.size+1,0,.4,id),'Map bounds');
 const spawn=chooseSpawn(id,[[...config.spawns[0].slice(0,1),0,config.spawns[0][1]]]);
 assert.ok(Math.hypot(spawn[0]-config.spawns[0][0],spawn[1]-config.spawns[0][1])>20,'Respawn away from enemy');
 const c=config.cover.find(c=>id==='scifi'?c.x===9&&c.z===0:c.x===-10&&c.z===-9)!;
 const origin=[c.x-c.w/2-2,1.64,c.z];
 assert.ok(Math.abs(wallDistance(origin,[1,0,0],8,id)-2)<.001,'Server cover blocks shots');
 const ray=new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(1,0,0));
 assert.ok(Math.abs(ray.intersectObjects(map.solids)[0].distance-2)<.001,'Client and server collision agree');
 console.log(`PASS ${id}: ${catalog.length} assets, dependencies, connected spawns, center/flanks, cover, safe respawn`);
}
assert.equal(blocked(-22.5,0,.5,'scifi'),false,'Walk under service tunnel roof');
assert.ok(wallDistance([-22.5,1.64,0],[0,1,0],10,'scifi')<2,'Tunnel roof blocks upward shots');

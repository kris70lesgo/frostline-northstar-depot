import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TT33View } from '../src/tt33';
Object.assign(globalThis,{ProgressEvent:class extends Event{}});
const b=fs.readFileSync('public/assets/tt33/view.glb'),n=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+n).toString());
// Test geometry/rig without a browser image decoder; verify embedded image bounds independently.
for(const image of doc.images){const v=doc.bufferViews[image.bufferView];assert.ok(v.byteOffset+v.byteLength<=doc.buffers[0].byteLength);}
delete doc.images;delete doc.textures;
for(const m of doc.materials){delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture;}
doc.buffers[0].uri='data:application/octet-stream;base64,'+b.subarray(28+n).toString('base64');
const gltf=await new GLTFLoader().parseAsync(JSON.stringify(doc),'');
assert.deepEqual(new Set(gltf.animations.map(c=>c.name)),new Set(['Equip','Idle','Fire','Aim_In','Aim_Idle','Aim_Fire','Aim_Out','Reload_Full']));
const rig=new TT33View(gltf);assert.ok(rig.fov>30&&rig.fov<40);
const tick=(seconds:number)=>{for(let t=0;t<seconds-1e-9;t+=1/120){rig.update(Math.min(1/120,seconds-t));rig.group.updateMatrixWorld(true);}};
tick(1);
const muzzle=new THREE.Vector3();rig.muzzlePoint(muzzle);assert.ok(muzzle.z<0,'Muzzle points into the scene');
rig.aim(true);tick(.6);
const sight=rig.group.getObjectByName('TT33_FrontSight') as THREE.Mesh;sight.geometry.computeBoundingBox();
const center=sight.geometry.boundingBox!.getCenter(new THREE.Vector3()).applyMatrix4(sight.matrixWorld);
const camera=new THREE.PerspectiveCamera(rig.fov,16/9,.01,5);camera.updateMatrixWorld();center.project(camera);
console.log('Aim front sight NDC:',center.toArray());assert.ok(Math.abs(center.x)<.15&&Math.abs(center.y)<.2,'Authored aim aligns sights with screen center');
rig.fire();tick(.7);
rig.reload(4.666667);
const got:string[]=[];
for(let i=0;i<560;i++){rig.update(1/120);got.push(...rig.takeSounds());}
assert.deepEqual(got,['TT33_Mag_Out','TT33_Mag_In','TT33_Slide_Back','TT33_Slide_Forward']);
rig.finishReload();rig.aim(false);tick(.5);
rig.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),`${o.name} finite transform`));
const world=rig.worldWeapon();assert.ok(world.getObjectByName('muzzle'));assert.ok(!world.getObjectByName('ArmR'),'World gun excludes first-person arms');
console.log('PASS TT33: 8 clips, camera, muzzle, authored aim alignment, four reload sounds in order, world weapon');

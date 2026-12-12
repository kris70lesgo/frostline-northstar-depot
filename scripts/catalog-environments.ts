import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
Object.assign(globalThis,{ProgressEvent:class extends Event{}});
async function walk(dir:string):Promise<string[]> {const out:string[]=[];for(const d of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,d.name);if(d.isDirectory())out.push(...await walk(p));else if(/\.(glb|gltf)$/.test(p))out.push(p);}return out;}
for(const pack of ['scifi','town']){
 const root=`public/assets/experimental/${pack}`,items=[];
 for(const file of (await walk(root)).sort()){
  const b=await fs.readFile(file);let doc:any;
  if(file.endsWith('.glb')){const n=b.readUInt32LE(12);doc=JSON.parse(b.subarray(20,20+n).toString());doc.buffers[0].uri='data:application/octet-stream;base64,'+b.subarray(28+n).toString('base64');}
  else{doc=JSON.parse(b.toString());for(const buf of doc.buffers)buf.uri='data:application/octet-stream;base64,'+(await fs.readFile(path.join(path.dirname(file),decodeURIComponent(buf.uri)))).toString('base64');}
  delete doc.images;delete doc.textures;
  for(const m of doc.materials??[]){delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;delete m.extensions;if(m.pbrMetallicRoughness){delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture;}}
  const {scene}=await new GLTFLoader().parseAsync(JSON.stringify(doc),'');
  const box=new THREE.Box3().setFromObject(scene);const size=box.getSize(new THREE.Vector3());
  if(!size.toArray().every(Number.isFinite)||size.length()===0)throw new Error(`Invalid bounds ${file}`);
  let triangles=0;scene.traverse(o=>{if(o instanceof THREE.Mesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
  items.push({name:path.basename(file).replace(/\.(gltf|glb)$/,''),url:'/'+file.slice(7),min:box.min.toArray(),max:box.max.toArray(),triangles});
 }
 await fs.writeFile(`${root}/catalog.json`,JSON.stringify(items));console.log(pack,items.length,'models',items.reduce((n,a)=>n+a.triangles,0),'triangles');
}

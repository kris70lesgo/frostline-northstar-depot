/** Convert the supplied static FBXs to self-contained, metre-scale GLBs.
 * Usage: npx tsx scripts/pack-psx-assets.ts '/path/to/PSX firearms basic kit'
 * No Blender or runtime FBX loader needed. PNGs are embedded without re-encoding.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
const source = process.argv[2];
if (!source) throw new Error('Supply the PSX firearms basic kit directory');
// The geometry is exported first; the original PNG is embedded below without canvas APIs.
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
class BlobReader {
  result?: ArrayBuffer;
  onloadend?: () => void;
  readAsArrayBuffer(blob: Blob) { void blob.arrayBuffer().then(data => { this.result = data; this.onloadend?.(); }); }
}
Object.assign(globalThis, { FileReader: BlobReader });
const specs = [
  // FBX centimetres, facing -Z; offset the trigger grip onto the existing hand socket.
  ['ak', 'AK', 'AK', .0092, -.012, .135],
  ['assault', 'Assault rifle', 'Assault_rifle', .0095, -.012, .080],
  ['smg', 'MP', 'MP', .01, -.012, .155],
  ['psxPistol', 'Pistol', 'Pistol', .01, -.045, .045],
  ['revolver', 'Revolver', 'revolver', .01, -.045, .070],
  ['shotgun', 'Shotgun', 'shotgun', .009, -.045, .195],
] as const;
const output = 'public/assets/psx';
await fs.mkdir(output, { recursive: true });
const pad = (b: Buffer, value = 0) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, value)]);
for (const [id, modelName, texture, scale, y, z] of specs) {
  const input = await fs.readFile(path.join(source, modelName + '.fbx'));
  const fbx = new FBXLoader().parse(input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength), '');
  fbx.updateMatrixWorld(true);
  const group = new THREE.Group();group.name = id;
  const transform = new THREE.Matrix4().compose(new THREE.Vector3(0, y, z), new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.PI), new THREE.Vector3(scale,scale,scale));
  fbx.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld).applyMatrix4(transform);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    const material = new THREE.MeshStandardMaterial({ roughness: .88, metalness: .05 });
    // Preserve the complete world model, with a separate stock that the view rig
    // can hide to prevent the buttstock intersecting the eye when aiming.
    const cutoff = ({ak:-.055,assault:-.12,smg:-.08,shotgun:-.045} as Record<string,number>)[id];
    const parts = cutoff === undefined ? [[...Array(geometry.attributes.position.count).keys()]] : [[],[]] as number[][];
    if (cutoff !== undefined) {
      const pos = geometry.attributes.position;
      for (let i=0;i<pos.count;i+=3) {
        const stock = (pos.getZ(i)+pos.getZ(i+1)+pos.getZ(i+2))/3 < cutoff;
        parts[stock?1:0].push(i,i+1,i+2);
      }
    }
    parts.forEach((indices,part) => {
      const packed = new THREE.BufferGeometry();
      for (const [name,attr] of Object.entries(geometry.attributes)) {
        const values = indices.flatMap(i=>Array.from(attr.array.slice(i*attr.itemSize,(i+1)*attr.itemSize)));
        packed.setAttribute(name,new THREE.Float32BufferAttribute(values,attr.itemSize));
      }
      const mesh = new THREE.Mesh(packed,material);
      mesh.name = part === 1 ? 'ViewHiddenStock' : modelName;group.add(mesh);
    });
  });
  const raw = Buffer.from(await new GLTFExporter().parseAsync(group, { binary: true }) as ArrayBuffer);
  const jsonLength = raw.readUInt32LE(12);
  const doc = JSON.parse(raw.subarray(20, 20 + jsonLength).toString());
  const binary = pad(raw.subarray(28 + jsonLength));
  const png = await fs.readFile(path.join(source, texture + '.png'));
  const view = doc.bufferViews.length;
  doc.bufferViews.push({ buffer: 0, byteOffset: binary.length, byteLength: png.length });
  doc.images = [{ bufferView: view, mimeType: 'image/png' }];
  doc.samplers = [{ magFilter: 9728, minFilter: 9984, wrapS: 10497, wrapT: 10497 }];
  doc.textures = [{ source: 0, sampler: 0 }];
  for (const m of doc.materials) m.pbrMetallicRoughness.baseColorTexture = { index: 0 };
  const bin = Buffer.concat([binary, pad(png)]);doc.buffers[0].byteLength = bin.length;
  const json = pad(Buffer.from(JSON.stringify(doc)), 32);
  const header = Buffer.alloc(20);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.write('JSON',16);
  const chunk = Buffer.alloc(8);chunk.writeUInt32LE(bin.length);chunk.write('BIN\0',4);
  await fs.writeFile(`${output}/${id}.glb`, Buffer.concat([header,json,chunk,bin]));
  console.log(`${id}: ${group.children.reduce((n,o) => n+(o as THREE.Mesh).geometry.attributes.position.count/3,0)} triangles, ${Math.round((28+json.length+bin.length)/1024)} KB`);
}

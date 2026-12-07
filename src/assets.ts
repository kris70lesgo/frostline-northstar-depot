import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ARENA_SIZE, COVER } from './map';

export async function loadArena(scene: THREE.Scene) {
  const textureLoader = new THREE.TextureLoader();
  const [props, floorTile, wallTile] = await Promise.all([
    new GLTFLoader().loadAsync('/assets/m8/arena.glb'),
    textureLoader.loadAsync('/assets/m8/T_Tile.png'),
    textureLoader.loadAsync('/assets/m8/T_Tile2.png'),
  ]);
  for (const texture of [floorTile, wallTile]) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
  }

  const span = ARENA_SIZE * 2;
  floorTile.repeat.set(16, 16);
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x879eac, map: floorTile, roughness: .92 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span + 2, span + 2), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x718690, map: wallTile, roughness: .88 });
  const wallGeometry = new THREE.PlaneGeometry(span + 1, 5.5);
  const uv = wallGeometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16, uv.getY(i) * 1.5);
  for (let side = 0; side < 4; side++) {
    const angle = side * Math.PI / 2;
    const panel = new THREE.Mesh(wallGeometry, wallMaterial);
    panel.rotation.y = angle;
    panel.position.set(-Math.sin(angle) * ARENA_SIZE, 2.75, -Math.cos(angle) * ARENA_SIZE);
    panel.receiveShadow = true;
    scene.add(panel);
  }

  const box = props.scene.getObjectByName('SM_Box');
  const lamp = props.scene.getObjectByName('SM_Lamp');
  if (!(box instanceof THREE.Mesh) || !(lamp instanceof THREE.Mesh)) {
    throw new Error('The M8 arena export is missing its box or lamp.');
  }

  // The kit box supplies the visible cover. Its footprint matches the shared collision layout.
  const coverGeometry = box.geometry.clone();
  coverGeometry.computeBoundingBox();
  const bounds = coverGeometry.boundingBox!;
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  coverGeometry.translate(-center.x, -bounds.min.y, -center.z);
  coverGeometry.scale(1 / size.x, 1 / size.y, 1 / size.z);

  const coverMaterial = new THREE.MeshStandardMaterial({ roughness: .79, metalness: .06 });
  const barriers = new THREE.InstancedMesh(coverGeometry, coverMaterial, COVER.length);
  barriers.name = 'M8ArenaCover';
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  COVER.forEach(({ x, z, w, h, d }, index) => {
    matrix.compose(position.set(x, 0, z), rotation, scale.set(w, h, d));
    barriers.setMatrixAt(index, matrix);
    const color = h > 4 ? 0x647c8c : index % 2 ? 0xb5895b : 0x698b90;
    barriers.setColorAt(index, new THREE.Color(color));
  });
  barriers.castShadow = true;
  barriers.receiveShadow = true;
  barriers.computeBoundingSphere();
  scene.add(barriers);

  const lampMaterial = new THREE.MeshStandardMaterial({ color: 0x667a87, metalness: .35, roughness: .65 });
  for (const [x, z, yaw] of [[-29, -29, 0], [29, -29, 0], [29, 29, Math.PI], [-29, 29, Math.PI]]) {
    const fixture = new THREE.Mesh(lamp.geometry, lampMaterial);
    fixture.position.set(x, 0, z);
    fixture.rotation.y = yaw;
    fixture.scale.setScalar(.9);
    fixture.name = 'M8ArenaLamp';
    scene.add(fixture);
  }
}

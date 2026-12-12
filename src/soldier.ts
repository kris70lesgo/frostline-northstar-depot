import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { WeaponId } from './weapons';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

type Rig = {
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  active: THREE.AnimationAction;
  socket?: THREE.Object3D;
  weapon?: WeaponId;
  flash?: THREE.Sprite;
  flashTime: number;
};

export class SoldierLibrary {
  private readonly flashMaterial = new THREE.SpriteMaterial({
    map: new THREE.TextureLoader().load('/assets/m8/flash.png'),color:0xffd99b,
    blending:THREE.AdditiveBlending,depthWrite:false,
  });
  private template?: THREE.Group;
  private clips: THREE.AnimationClip[] = [];
  private weaponFactory?: (weapon: WeaponId) => THREE.Object3D;
  private readonly rigs = new WeakMap<THREE.Group, Rig>();
  private readonly direction = new THREE.Vector3();

  async load() {
    const { scene, animations } = await new GLTFLoader().loadAsync('/assets/m8/character.glb');
    this.template = scene;
    this.clips = animations.map(clip => new THREE.AnimationClip(
      clip.name, clip.duration, clip.tracks.filter(track => track.name !== 'root.position'),
    ));
  }

  setWeaponFactory(factory: (weapon: WeaponId) => THREE.Object3D) { this.weaponFactory = factory; }

  attach(group: THREE.Group) {
    if (!this.template) return;
    const model = clone(this.template);
    model.name = 'M8Soldier';
    model.rotation.y = Math.PI;
    model.scale.setScalar(1.07);
    const rightHand = model.getObjectByName('hand_r');
    let socket: THREE.Object3D | undefined;
    if (rightHand && this.weaponFactory) {
      socket = new THREE.Object3D();
      socket.position.set(-.0753936, 0, .0377739);
      socket.rotation.y = -Math.PI / 2;
      socket.add(this.weaponFactory("rifle"));
      rightHand.add(socket);
    }
    group.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const actions = new Map(this.clips.map(clip => [clip.name, mixer.clipAction(clip)]));
    const active = actions.get('idle')!.play();
    const rig: Rig = { mixer, actions, active, socket, weapon: "rifle", flashTime: 0 };
    this.rigs.set(group, rig);
    this.attachFlash(rig);
    mixer.update(0);
  }

  equip(group: THREE.Group, weapon: WeaponId) {
    const rig = this.rigs.get(group);
    if (!rig?.socket || !this.weaponFactory || rig.weapon === weapon) return;
    rig.socket.clear();rig.socket.add(this.weaponFactory(weapon));rig.weapon = weapon;this.attachFlash(rig);
  }

  private attachFlash(rig: Rig) {
    const marker = rig.socket?.getObjectByName('muzzle');
    if (!marker) return;
    const flash = new THREE.Sprite(this.flashMaterial);flash.scale.setScalar(.18);flash.visible = false;
    marker.add(flash);rig.flash = flash;rig.flashTime = 0;
  }

  fire(group: THREE.Group) {
    const rig = this.rigs.get(group);
    if (rig?.flash) { rig.flash.visible = true;rig.flashTime = .06; }
  }

  animate(group: THREE.Group, delta: number, displacement: THREE.Vector3) {
    const rig = this.rigs.get(group);
    if (!rig) return;
    rig.flashTime = Math.max(0,rig.flashTime-delta);
    if (rig.flash) rig.flash.visible = rig.flashTime > 0;
    const speed = displacement.length() / Math.max(delta, .001);
    let pose = 'idle';
    if (speed > .15) {
      this.direction.copy(displacement).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -group.rotation.y);
      if (Math.abs(this.direction.z) >= Math.abs(this.direction.x)) {
        pose = this.direction.z < 0 ? 'forward' : 'back';
      } else {
        pose = this.direction.x > 0 ? 'right' : 'left';
      }
    }
    const next = rig.actions.get(pose)!;
    if (next !== rig.active) {
      rig.active.fadeOut(.14);
      next.reset().fadeIn(.14).play();
      rig.active = next;
    }
    next.setEffectiveTimeScale(pose === 'idle' ? 1 : THREE.MathUtils.clamp(speed / 2.75, .45, 1.8));
    rig.mixer.update(delta);
  }
}

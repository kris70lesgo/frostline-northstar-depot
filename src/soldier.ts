import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

type Rig = {
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  active: THREE.AnimationAction;
};

export class SoldierLibrary {
  private template?: THREE.Group;
  private clips: THREE.AnimationClip[] = [];
  private rifleFactory?: () => THREE.Object3D;
  private readonly rigs = new WeakMap<THREE.Group, Rig>();
  private readonly direction = new THREE.Vector3();

  async load() {
    const { scene, animations } = await new GLTFLoader().loadAsync('/assets/m8/character.glb');
    this.template = scene;
    this.clips = animations.map(clip => new THREE.AnimationClip(
      clip.name, clip.duration, clip.tracks.filter(track => track.name !== 'root.position'),
    ));
  }

  setRifleFactory(factory: () => THREE.Object3D) { this.rifleFactory = factory; }

  attach(group: THREE.Group) {
    if (!this.template) return;
    const model = clone(this.template);
    model.name = 'M8Soldier';
    model.rotation.y = Math.PI;
    model.scale.setScalar(1.07);
    const rightHand = model.getObjectByName('hand_r');
    if (rightHand && this.rifleFactory) {
      const socket = new THREE.Object3D();
      socket.position.set(-.0753936, 0, .0377739);
      socket.rotation.y = -Math.PI / 2;
      socket.add(this.rifleFactory());
      rightHand.add(socket);
    }
    group.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const actions = new Map(this.clips.map(clip => [clip.name, mixer.clipAction(clip)]));
    const active = actions.get('idle')!.play();
    this.rigs.set(group, { mixer, actions, active });
    mixer.update(0);
  }

  animate(group: THREE.Group, delta: number, displacement: THREE.Vector3) {
    const rig = this.rigs.get(group);
    if (!rig) return;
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

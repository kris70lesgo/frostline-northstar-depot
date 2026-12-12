import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { TT33View } from './tt33';
import type { WeaponId } from './weapons';

function actions(mixer: THREE.AnimationMixer, clips: THREE.AnimationClip[]) {
  return new Map(clips.map(clip => [clip.name, mixer.clipAction(clip)]));
}

export class M8ViewModel {
  readonly group = new THREE.Group();
  private readonly handsMixer: THREE.AnimationMixer;
  private readonly handsActions: Map<string, THREE.AnimationAction>;
  private readonly weaponActions: Record<Exclude<WeaponId, "tt33">, Map<string, THREE.AnimationAction>>;
  private readonly weaponMixers: Record<Exclude<WeaponId, "tt33">, THREE.AnimationMixer>;
  private readonly weapons: Record<Exclude<WeaponId, "tt33">, THREE.Object3D>;
  private readonly sights: Record<Exclude<WeaponId, "tt33">, THREE.Object3D>;
  private readonly muzzles: Record<Exclude<WeaponId, "tt33">, THREE.Object3D>;
  private readonly originalHands: THREE.Group;
  private tt33?: TT33View;
  private tt33Loading?: Promise<void>;
  private readonly sightOffset = new THREE.Vector3();
  private weapon: WeaponId = 'rifle';
  private handAction?: THREE.AnimationAction;
  private partAction?: THREE.AnimationAction;

  static async load() {
    const loader = new GLTFLoader();
    const [hands, rifle, pistol] = await Promise.all([
      loader.loadAsync('/assets/m8/hands.glb'),
      loader.loadAsync('/assets/m8/rifle.glb'),
      loader.loadAsync('/assets/m8/pistol.glb'),
    ]);
    return new M8ViewModel(hands.scene, hands.animations, rifle, pistol);
  }

  private constructor(
    hands: THREE.Group, clips: THREE.AnimationClip[],
    rifle: {scene: THREE.Group; animations: THREE.AnimationClip[]},
    pistol: {scene: THREE.Group; animations: THREE.AnimationClip[]},
  ) {
    // The Unreal view rig looks down +Z. The Three.js camera looks down -Z.
    this.originalHands = hands;
    hands.rotation.y = Math.PI;
    this.group.add(hands);
    this.handsMixer = new THREE.AnimationMixer(hands);
    this.handsActions = actions(this.handsMixer, clips);
    this.weapons = { rifle: rifle.scene, pistol: pistol.scene };
    this.weaponMixers = {
      rifle: new THREE.AnimationMixer(rifle.scene),
      pistol: new THREE.AnimationMixer(pistol.scene),
    };
    this.weaponActions = {
      rifle: actions(this.weaponMixers.rifle, rifle.animations),
      pistol: actions(this.weaponMixers.pistol, pistol.animations),
    };
    const socket = new THREE.Object3D();
    // SOCKET_Weapon on ik_hand_gun, converted from the kit's Unreal coordinates.
    socket.position.set(-.0753936, 0, .0377739);
    socket.rotation.y = -Math.PI / 2;
    hands.getObjectByName('ik_hand_gun')!.add(socket);
    socket.add(rifle.scene, pistol.scene);
    this.sights = {
      rifle: this.marker(rifle.scene, 0, .106, .066),
      pistol: this.marker(pistol.scene, 0, .019, .047),
    };
    this.muzzles = {
      rifle: this.marker(rifle.scene, 0, .0171, .3934),
      pistol: this.marker(pistol.scene, 0, -.00235, .15533),
    };
    Object.values(this.muzzles).forEach(marker => { marker.name = 'muzzle'; });
    this.group.traverse(object => { if (object instanceof THREE.Mesh) object.frustumCulled = false; });
    this.equip('rifle');
  }

  private marker(parent: THREE.Object3D, x: number, y: number, z: number) {
    const marker = new THREE.Object3D();
    marker.position.set(x, y, z);
    parent.add(marker);
    return marker;
  }

  ready(weapon: WeaponId) { return weapon !== 'tt33' || !!this.tt33; }
  prepare(weapon: WeaponId): Promise<void> {
    if(this.ready(weapon))return Promise.resolve();
    if(!this.tt33Loading)this.tt33Loading=new GLTFLoader().loadAsync('/assets/tt33/view.glb').then(gltf=>{
      this.tt33=new TT33View(gltf);this.tt33.group.visible=false;this.group.add(this.tt33.group);
    }).catch(error=>{this.tt33Loading=undefined;throw error;});
    return this.tt33Loading;
  }
  takeSounds(){return this.weapon==='tt33'?this.tt33!.takeSounds():[];}
  equip(weapon: WeaponId) {
    if(!this.ready(weapon))return;
    this.handsMixer.stopAllAction();
    if(this.weapon !== "tt33") this.weaponMixers[this.weapon].stopAllAction();
    this.handAction = undefined;
    this.partAction = undefined;
    this.weapon = weapon;
    this.originalHands.visible = weapon !== 'tt33';if(this.tt33)this.tt33!.group.visible = weapon === 'tt33';
    if (weapon === 'tt33') { this.tt33!.equip();return; }
    this.weapons.rifle.visible = weapon === 'rifle';
    this.weapons.pistol.visible = weapon === 'pistol';
    this.handsActions.get(weapon + 'Idle')!.reset().play();
    this.handsMixer.update(0);
    this.group.updateWorldMatrix(true, true);
    this.sights[weapon].getWorldPosition(this.sightOffset);
    this.group.worldToLocal(this.sightOffset);
  }

  fire() {
    if(this.weapon === 'tt33'){this.tt33!.fire();return;}
    this.playPart('fire', 0);
  }

  reload(duration: number, empty: boolean) {
    if(this.weapon === 'tt33'){this.tt33!.reload(duration);return;}
    const action = this.handsActions.get(this.weapon + (empty ? 'Empty' : 'Reload'));
    if (action) {
      this.handAction?.stop();
      this.handAction = action.reset().setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.setDuration(duration).setEffectiveWeight(1).play();
      this.handsActions.get(this.weapon + 'Idle')?.fadeOut(.10);
      action.fadeIn(.10);
    }
    if (empty || this.weapon === 'pistol') this.playPart(empty ? 'empty' : 'reload', duration);
  }

  finishReload() {
    if(this.weapon === 'tt33'){this.tt33!.finishReload();return;}
    this.handAction?.stop();
    this.partAction?.stop();
    this.handAction = undefined;
    this.partAction = undefined;
    this.handsActions.get(this.weapon + 'Idle')?.reset().setEffectiveWeight(1).play();
  }

  private playPart(name: string, duration: number) {
    this.partAction?.stop();
    if(this.weapon === 'tt33')return;
    const action = this.weaponActions[this.weapon].get(name);
    if (!action) return;
    this.partAction = action.reset().setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = name !== 'fire';
    if (duration > 0) action.setDuration(duration);
    action.play();
  }

  update(delta: number) {
    if(this.weapon === 'tt33'){this.tt33!.update(delta);return;}
    this.handsMixer.update(delta);
    this.weaponMixers[this.weapon].update(delta);
  }

  setAim(value: boolean) { if(this.weapon === 'tt33')this.tt33!.aim(value); }
  viewFov() { return this.weapon === 'tt33' ? this.tt33!.fov : 65; }

  aimPoint() { return this.sightOffset; }

  muzzlePoint(output: THREE.Vector3) {
    if(this.weapon === 'tt33')return this.group.worldToLocal(this.tt33!.muzzlePoint(output));
    return this.group.worldToLocal(this.muzzles[this.weapon].getWorldPosition(output));
  }

  makeWorldWeapon(weapon: WeaponId = 'rifle') {
    if(weapon === 'tt33') return this.tt33!.worldWeapon();
    const model = clone(this.weapons[weapon]);
    model.visible = true;
    return model;
  }
}

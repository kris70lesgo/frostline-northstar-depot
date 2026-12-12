import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { WEAPON_LIST, WEAPONS, type WeaponId } from './weapons';

function actions(mixer: THREE.AnimationMixer, clips: THREE.AnimationClip[]) {
  return new Map(clips.map(clip => [clip.name, mixer.clipAction(clip)]));
}

export class M8ViewModel {
  readonly group = new THREE.Group();
  private readonly handsMixer: THREE.AnimationMixer;
  private readonly handsActions: Map<string, THREE.AnimationAction>;
  private readonly weaponActions: Record<WeaponId, Map<string, THREE.AnimationAction>>;
  private readonly weaponMixers: Record<WeaponId, THREE.AnimationMixer>;
  private readonly weapons: Record<WeaponId, THREE.Object3D>;
  private readonly sights: Record<WeaponId, THREE.Object3D>;
  private readonly muzzles: Record<WeaponId, THREE.Object3D>;
  private readonly hands: THREE.Group;
  private readonly socket: THREE.Object3D;
  private readonly sightOffset = new THREE.Vector3();
  private weapon: WeaponId = 'rifle';
  private supportRestore: {bone: THREE.Object3D; position: THREE.Vector3; rotation: THREE.Quaternion}[] = [];
  private reloadDuration = 0;
  private reloadElapsed = 0;
  private get pose() { return WEAPONS[this.weapon].slot === 'primary' ? 'rifle' : 'pistol'; }
  private get isOriginal() { return this.weapon === 'rifle' || this.weapon === 'pistol'; }
  private handAction?: THREE.AnimationAction;
  private partAction?: THREE.AnimationAction;

  static async load() {
    const loader = new GLTFLoader();
    const [hands, rifle, pistol, ...extra] = await Promise.all([
      loader.loadAsync('/assets/m8/hands.glb'),
      loader.loadAsync('/assets/m8/rifle.glb'),
      loader.loadAsync('/assets/m8/pistol.glb'),
      ...WEAPON_LIST.filter(spec => spec.id !== 'rifle' && spec.id !== 'pistol').map(spec => loader.loadAsync(`/assets/psx/${spec.id}.glb`)),
    ]);
    return new M8ViewModel(hands.scene, hands.animations, rifle, pistol, extra);
  }

  private constructor(
    hands: THREE.Group, clips: THREE.AnimationClip[],
    rifle: {scene: THREE.Group; animations: THREE.AnimationClip[]},
    pistol: {scene: THREE.Group; animations: THREE.AnimationClip[]},
    extra: {scene: THREE.Group; animations: THREE.AnimationClip[]}[],
  ) {
    // The Unreal view rig looks down +Z. The Three.js camera looks down -Z.
    this.hands = hands;
    hands.rotation.y = Math.PI;
    this.group.add(hands);
    this.handsMixer = new THREE.AnimationMixer(hands);
    this.handsActions = actions(this.handsMixer, clips);
    this.weapons = {} as Record<WeaponId, THREE.Object3D>;
    this.weapons.rifle = rifle.scene;this.weapons.pistol = pistol.scene;
    this.weaponMixers = {} as Record<WeaponId, THREE.AnimationMixer>;
    this.weaponActions = {} as Record<WeaponId, Map<string, THREE.AnimationAction>>;
    WEAPON_LIST.filter(spec => spec.id !== 'rifle' && spec.id !== 'pistol').forEach((spec,index) => { this.weapons[spec.id] = extra[index].scene; });
    for (const spec of WEAPON_LIST) {
      const mixer = new THREE.AnimationMixer(this.weapons[spec.id]);
      this.weaponMixers[spec.id] = mixer;
      this.weaponActions[spec.id] = actions(mixer, spec.id === 'rifle' ? rifle.animations : spec.id === 'pistol' ? pistol.animations : []);
    }
    const socket = this.socket = new THREE.Object3D();
    // SOCKET_Weapon on ik_hand_gun, converted from the kit's Unreal coordinates.
    socket.position.set(-.0753936, 0, .0377739);
    socket.rotation.y = -Math.PI / 2;
    hands.getObjectByName('ik_hand_gun')!.add(socket);
    socket.add(...Object.values(this.weapons));
    this.sights = {} as Record<WeaponId, THREE.Object3D>;
    this.muzzles = {} as Record<WeaponId, THREE.Object3D>;
    // Measured barrel ends in the converted models' local metre coordinates.
    const points: Record<WeaponId, {sight: number[]; muzzle: number[]}> = {
      rifle: {sight:[0,.106,.066],muzzle:[0,.0171,.3934]},
      pistol: {sight:[0,.019,.047],muzzle:[0,-.00235,.15533]},
      ak: {sight:[0,.105,.12],muzzle:[0,.0566,.5382]},
      assault: {sight:[0,.112,.08],muzzle:[0,.0413,.5014]},
      smg: {sight:[0,.115,-.02],muzzle:[0,.0542,.3547]},
      psxPistol: {sight:[0,.024,.02],muzzle:[0,.004,.1523]},
      revolver: {sight:[0,.026,.035],muzzle:[0,.0105,.211]},
      shotgun: {sight:[0,.039,.12],muzzle:[0,.0245,.6465]},
    };
    for (const spec of WEAPON_LIST) {
      const p = points[spec.id];
      this.sights[spec.id] = this.marker(this.weapons[spec.id], p.sight[0],p.sight[1],p.sight[2]);
      this.muzzles[spec.id] = this.marker(this.weapons[spec.id], p.muzzle[0],p.muzzle[1],p.muzzle[2]);
      this.muzzles[spec.id].name = "muzzle";
    }
    this.group.traverse(object => {
      if (object instanceof THREE.Mesh) object.frustumCulled = false;
      if (object.name === 'ViewHiddenStock') object.visible = false;
    });
    this.equip('rifle');
  }

  private marker(parent: THREE.Object3D, x: number, y: number, z: number) {
    const marker = new THREE.Object3D();
    marker.position.set(x, y, z);
    parent.add(marker);
    return marker;
  }

  equip(weapon: WeaponId) {
    this.restoreSupportHand();
    this.handsMixer.stopAllAction();
    this.weaponMixers[this.weapon].stopAllAction();
    this.handAction = undefined;
    this.partAction = undefined;
    this.weapon = weapon;
    this.reloadDuration = 0;this.group.position.set(0,0,0);this.group.rotation.set(0,0,0);
    for (const spec of WEAPON_LIST) this.weapons[spec.id].visible = spec.id === weapon;
    this.handsActions.get(this.pose + 'Idle')!.reset().setEffectiveWeight(1).play();
    this.handsMixer.update(0);
    this.fitSupportHand();
    this.group.updateWorldMatrix(true, true);
    this.sights[weapon].getWorldPosition(this.sightOffset);
    this.group.worldToLocal(this.sightOffset);
  }

  fire() {
    this.playPart('fire', 0);
  }

  reload(duration: number, empty: boolean) {
    // Static PSX models have no detachable magazine or reload clips. Keep the
    // grip intact and use a lowered reload gesture instead of moving an invisible M8 magazine.
    if (!this.isOriginal) { this.reloadDuration = duration;this.reloadElapsed = 0;return; }
    const action = this.handsActions.get(this.pose + (empty ? 'Empty' : 'Reload'));
    if (action) {
      this.handAction?.stop();
      this.handAction = action.reset().setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.setDuration(duration).setEffectiveWeight(1).play();
      this.handsActions.get(this.pose + 'Idle')?.fadeOut(.10);
      action.fadeIn(.10);
    }
    if (empty || this.weapon === 'pistol') this.playPart(empty ? 'empty' : 'reload', duration);
  }

  finishReload() {
    this.reloadDuration = 0;this.group.position.set(0,0,0);this.group.rotation.set(0,0,0);
    this.handAction?.stop();
    this.partAction?.stop();
    this.handAction = undefined;
    this.partAction = undefined;
    this.handsActions.get(this.pose + 'Idle')?.reset().setEffectiveWeight(1).play();
  }

  private playPart(name: string, duration: number) {
    this.partAction?.stop();
    const action = this.weaponActions[this.weapon].get(name);
    if (!action) return;
    this.partAction = action.reset().setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = name !== 'fire';
    if (duration > 0) action.setDuration(duration);
    action.play();
  }

  update(delta: number) {
    this.restoreSupportHand();
    this.handsMixer.update(delta);
    this.fitSupportHand();
    if (this.reloadDuration > 0) {
      this.reloadElapsed = Math.min(this.reloadDuration, this.reloadElapsed + delta);
      const t = this.reloadElapsed / this.reloadDuration;
      const dip = Math.sin(Math.PI * t);
      this.group.position.y = -.19 * dip;
      this.group.rotation.set(-.3 * dip, -.12 * dip, -.24 * dip);
    }
    this.weaponMixers[this.weapon].update(delta);
  }

  private restoreSupportHand() {
    for (const pose of this.supportRestore) { pose.bone.position.copy(pose.position);pose.bone.quaternion.copy(pose.rotation); }
    this.supportRestore = [];
  }

  private fitSupportHand() {
    if (this.isOriginal || WEAPONS[this.weapon].slot === 'secondary') return;
    const upper = this.hands.getObjectByName('upperarm_l')!;
    const lower = this.hands.getObjectByName('lowerarm_l')!;
    const hand = this.hands.getObjectByName('hand_l')!;
    this.supportRestore = [upper,lower,hand].map(bone => ({bone,position:bone.position.clone(),rotation:bone.quaternion.clone()}));
    this.group.updateWorldMatrix(true,true);
    const gripZ = this.weapon === 'shotgun' ? .23 : this.weapon === 'assault' ? .14 : .10;
    const target = this.socket.localToWorld(new THREE.Vector3(.052,this.weapon === 'shotgun' ? -.074 : -.025,gripZ));
    const handRotation = hand.getWorldQuaternion(new THREE.Quaternion());
    // A small shoulder reach for the long shotgun; shoulder geometry is outside the camera.
    if (this.weapon === 'shotgun') {
      const offset = new THREE.Vector3(0,.025,.14).transformDirection(this.socket.matrixWorld).multiplyScalar(.143);
      const local = upper.parent!.worldToLocal(upper.getWorldPosition(new THREE.Vector3()).add(offset));
      upper.position.copy(local);upper.updateWorldMatrix(false,true);
    }
    const start = upper.getWorldPosition(new THREE.Vector3());
    const elbow = lower.getWorldPosition(new THREE.Vector3());
    const wrist = hand.getWorldPosition(new THREE.Vector3());
    const a = start.distanceTo(elbow), b = elbow.distanceTo(wrist);
    const direction = target.clone().sub(start).normalize();
    const distance = Math.min(start.distanceTo(target), a+b-.0001);
    target.copy(start).addScaledVector(direction,distance);
    const pole = elbow.clone().sub(start);
    pole.addScaledVector(direction,-pole.dot(direction)).normalize();
    const cos = THREE.MathUtils.clamp((a*a+distance*distance-b*b)/(2*a*distance),-1,1);
    const bend = start.clone().addScaledVector(direction,a*cos).addScaledVector(pole,a*Math.sqrt(1-cos*cos));
    const pointBone = (bone: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) => {
      const rotation = new THREE.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
      const world = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(rotation);
      bone.quaternion.copy(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
      bone.updateWorldMatrix(false,true);
    };
    pointBone(upper,elbow.sub(start),bend.sub(start));
    const newElbow = lower.getWorldPosition(new THREE.Vector3());
    pointBone(lower,hand.getWorldPosition(new THREE.Vector3()).sub(newElbow),target.sub(newElbow));
    hand.quaternion.copy(hand.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(handRotation));
    hand.updateWorldMatrix(false,true);
  }

  aimPoint() { return this.sightOffset; }

  muzzlePoint(output: THREE.Vector3) {
    return this.group.worldToLocal(this.muzzles[this.weapon].getWorldPosition(output));
  }

  makeWorldWeapon(weapon: WeaponId = 'rifle') {
    const model = clone(this.weapons[weapon]);model.visible = true;
    model.traverse(object => { if (object.name === 'ViewHiddenStock') object.visible = true; });
    return model;
  }
}

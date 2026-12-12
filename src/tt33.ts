import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

/** The pack's complete view rig, aligned to its authored GameCam. */
export class TT33View {
  readonly group = new THREE.Group();
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<string,THREE.AnimationAction>();
  private active?: THREE.AnimationAction;
  private aiming = false;
  private reloading = false;
  private reloadTime = 0;
  private reloadScale = 1;
  private soundIndex = 0;
  private sounds: string[] = [];
  private readonly reloadSounds = [[.9,'TT33_Mag_Out'],[2.15,'TT33_Mag_In'],[2.96,'TT33_Slide_Back'],[3.25,'TT33_Slide_Forward']] as const;
  private readonly muzzle: THREE.Object3D;
  private readonly barrel = new THREE.Vector3(-.102,.0552,0);
  readonly fov: number;
  private readonly worldTemplate: THREE.Object3D;
  constructor(gltf: GLTF) {
    const scene = gltf.scene;
    scene.updateMatrixWorld(true);
    const camera = scene.getObjectByName('GameCam') as THREE.PerspectiveCamera;
    if (!camera) throw new Error('TT33 GameCam missing');
    this.fov = camera.fov;
    // Preserve the arm/gun relationship instead of attaching to another pack's hand socket.
    this.group.matrix.copy(camera.matrixWorld).invert();this.group.matrixAutoUpdate=false;
    this.group.add(scene);
    this.mixer=new THREE.AnimationMixer(scene);
    for(const clip of gltf.animations)this.actions.set(clip.name,this.mixer.clipAction(clip));
    this.muzzle=scene.getObjectByName('Gun')!;
    scene.traverse(o=>{if(o instanceof THREE.Mesh)o.frustumCulled=false;});
    this.mixer.addEventListener('finished',()=>{if(!this.reloading)this.play(this.aiming?'Aim_Idle':'Idle',false);});
    this.play('Idle',false);this.mixer.update(0);this.group.updateMatrixWorld(true);
    const gun=scene.getObjectByName('Gun')!;
    this.worldTemplate=clone(gun);
    const magazine=scene.getObjectByName('MagOld');
    if(magazine){
      const copy=clone(magazine);
      const transform=new THREE.Matrix4().copy(gun.matrixWorld).invert().multiply(magazine.matrixWorld);
      transform.decompose(copy.position,copy.quaternion,copy.scale);this.worldTemplate.add(copy);
    }
    this.equip();
  }
  private play(name:string,once=true,duration?:number) {
    const next=this.actions.get(name);if(!next)return;
    this.active?.stop();this.active=next.reset().setEffectiveWeight(1);
    next.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);next.clampWhenFinished=once;
    next.setEffectiveTimeScale(1);if(duration)next.setDuration(duration);next.play();
  }
  equip(){this.aiming=false;this.reloading=false;this.play('Equip');this.mixer.update(0);}
  aim(value:boolean){if(value===this.aiming||this.reloading)return;this.aiming=value;this.play(value?'Aim_In':'Aim_Out');}
  fire(){if(!this.reloading)this.play(this.aiming?'Aim_Fire':'Fire');}
  reload(duration:number){this.reloadTime=0;this.reloadScale=4.666666667/duration;this.soundIndex=0;this.sounds=[];this.reloading=true;this.aiming=false;this.play('Reload_Full',true,duration);}
  finishReload(){this.sounds=[];this.reloading=false;this.play('Idle',false);}
  update(delta:number){
    this.mixer.update(delta);
    if(this.reloading){
      this.reloadTime+=delta*this.reloadScale;
      while(this.soundIndex<this.reloadSounds.length&&this.reloadTime>=this.reloadSounds[this.soundIndex][0])this.sounds.push(this.reloadSounds[this.soundIndex++][1]);
    }
  }
  takeSounds(){const events=this.sounds;this.sounds=[];return events;}
  muzzlePoint(output:THREE.Vector3){this.muzzle.updateWorldMatrix(true,false);return output.copy(this.barrel).applyMatrix4(this.muzzle.matrixWorld);}
  worldWeapon(){
    const model=clone(this.worldTemplate);
    model.position.set(0,-.055,.055);model.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,Math.PI/2);model.scale.setScalar(1);
    const muzzle=new THREE.Object3D();muzzle.name='muzzle';muzzle.position.copy(this.barrel);model.add(muzzle);
    return model;
  }
}

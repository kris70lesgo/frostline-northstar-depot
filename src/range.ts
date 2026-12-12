import * as THREE from 'three';

/** Browser adaptation of the supplied Godot demo's single shooting lane. */
export class ShootingRange {
  readonly scene = new THREE.Scene();
  readonly solids: THREE.Mesh[] = [];
  readonly spawn = new THREE.Vector3(0,0,4);
  readonly target: THREE.Mesh;
  private readonly holes: THREE.InstancedMesh;
  private holeIndex = 0;
  private readonly lights: THREE.Light[] = [];
  private readonly bulbs: THREE.Mesh[] = [];
  shots = 0;
  hits = 0;
  score = 0;
  dark = false;
  constructor(textures: Record<string,THREE.Texture>) {
    this.scene.background = new THREE.Color(0x101110);
    const material = (name:string,roughness=.9) => new THREE.MeshStandardMaterial({map:textures[name+'_alb'],normalMap:textures[name+'_nor'],roughnessMap:textures[name+'_rou'],roughness,metalness:name==='steel'?.65:0});
    const concrete=material('concrete_wall'),floor=material('floor_concrete'),steel=material('steel',.6),rubber=material('rubber'),oak=material('oak');
    const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,solid=true)=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.receiveShadow=true;
      this.scene.add(mesh);if(solid)this.solids.push(mesh);return mesh;
    };
    box(0,-.15,-3,5,.3,18,floor);box(-2.6,2,-3,.3,4,18,concrete);box(2.6,2,-3,.3,4,18,concrete);
    box(0,2,-12,5.5,4,.4,concrete);box(0,2,6,5.5,4,.4,concrete);box(0,4.1,-3,5.5,.2,18,steel);
    box(0,1.8,-11.65,4,3.1,.16,rubber);
    for(const z of [-9,-5,-1,3]) {
      box(-2.3,2,z,.3,4,.4,concrete);box(2.3,2,z,.3,4,.4,concrete);
      box(0,3.65,z,4.6,.35,.65,rubber);
      box(0,3.4,z,1.8,.08,.22,steel,false);
      const glow=new THREE.Mesh(new THREE.BoxGeometry(1.65,.025,.14),new THREE.MeshBasicMaterial({color:0xfff5d5}));glow.position.set(0,3.34,z);this.scene.add(glow);this.bulbs.push(glow);
      const light=new THREE.PointLight(0xfff1cf,18,10,2);light.position.set(0,3.1,z);this.scene.add(light);this.lights.push(light);
    }
    const ambient=new THREE.HemisphereLight(0xcbd3d1,0x232b29,.65);this.scene.add(ambient);this.lights.push(ambient);
    box(0,3.62,-5,.05,.08,14,steel,false);box(0,2.8,-8,.035,1.5,.035,steel,false);
    box(0,2.12,-8,1.05,.08,.12,oak);
    this.target=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.25),new THREE.MeshStandardMaterial({map:textures.target_paper,side:THREE.DoubleSide,roughness:1}));
    this.target.name='RangePaperTarget';this.target.position.set(0,1.45,-7.98);this.scene.add(this.target);
    // Fixed-size decal pool: firing indefinitely does not allocate more geometry.
    this.holes=new THREE.InstancedMesh(new THREE.PlaneGeometry(.045,.045),new THREE.MeshBasicMaterial({map:textures.vfx_bullet_hole,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),128);
    this.holes.frustumCulled=false;this.holes.count=0;this.scene.add(this.holes);
    this.scene.updateMatrixWorld(true);
  }
  static async load() {
    const loader=new THREE.TextureLoader();
    const names=['concrete_wall_alb','concrete_wall_nor','concrete_wall_rou','floor_concrete_alb','floor_concrete_nor','floor_concrete_rou','steel_alb','steel_nor','steel_rou','rubber_alb','rubber_nor','rubber_rou','oak_alb','oak_nor','oak_rou','target_paper','vfx_bullet_hole'];
    const textures=await Promise.all(names.map(async name=>{
      const texture=await loader.loadAsync(`/assets/range/${name}.webp`);
      if(name.endsWith('_alb')||name==='target_paper')texture.colorSpace=THREE.SRGBColorSpace;
      if(name!=='target_paper'&&name!=='vfx_bullet_hole'){texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(2,2);}
      texture.anisotropy=2;return [name,texture] as const;
    }));
    return new ShootingRange(Object.fromEntries(textures));
  }
  blocked(x:number,z:number,r=.4){return Math.abs(x)>2.12-r||z>5.7-r||z< -11.3+r;}
  fire(ray:THREE.Raycaster,range:number) {
    this.shots++;ray.far=range;
    const hit=ray.intersectObjects([this.target,...this.solids],false)[0];
    if(!hit||hit.object!==this.target)return false;
    this.hits++;
    const local=this.target.worldToLocal(hit.point.clone());
    this.score+=Math.abs(local.x)<.11&&Math.abs(local.y)<.2?10:5;
    const matrix=new THREE.Matrix4().makeTranslation(hit.point.x,hit.point.y,hit.point.z+.003);
    this.holes.setMatrixAt(this.holeIndex,matrix);this.holeIndex=(this.holeIndex+1)%128;
    this.holes.count=Math.min(128,this.holes.count+1);this.holes.instanceMatrix.needsUpdate=true;
    return true;
  }
  clear(){this.shots=0;this.hits=0;this.score=0;this.holeIndex=0;this.holes.count=0;}
  toggleLight(){this.dark=!this.dark;this.lights.forEach(light=>{light.intensity*=this.dark?.17:1/.17;});this.bulbs.forEach(b=>b.visible=!this.dark);}
  get status(){return `SHOOTING RANGE · HITS ${this.hits}/${this.shots} · ACCURACY ${this.shots?Math.round(100*this.hits/this.shots):0}% · SCORE ${this.score} · T RESET · L LIGHTS`;}
}

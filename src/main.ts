import * as THREE from "three";
import "./style.css";
import "./hud.css";
import "./menu.css";
import { ExperimentalMap, type ExperimentalId } from "./experimental";
import { ShootingRange } from "./range";
import { menuMarkup, menuIcon, setupMenu } from "./menu";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { loadArena } from "./assets";
import { M8ViewModel } from "./m8";
import { SoldierLibrary } from "./soldier";
import { COVER, blocked, SPAWNS, MAPS, mapName, chooseSpawn, findPath, wallDistance, type MapId } from "./map";
import { WEAPONS, WEAPON_LIST, isWeaponId, type WeaponId, type WeaponSpec } from "./weapons";

type Bot = {
  group: THREE.Group;
  parts: THREE.Object3D[];
  position: THREE.Vector3;
  hp: number;
  cooldown: number;
  strafe: number;
  phase: number;
  alive: boolean;
  name: string;
  path?: [number,number][];
  replan?: number;
};

type RemotePlayer = {
  group: THREE.Group;
  target: THREE.Vector3;
  yaw: number;
  name: string;
  kills: number;
  hp: number;
};

type Packet = Record<string, unknown>;

const root = document.querySelector<HTMLDivElement>("#root");
if (!root) throw new Error("Game root is missing");

root.innerHTML = [
  '<canvas id="arena-canvas" aria-label="Northstar Depot first-person game view"></canvas>',
  '<div class="grain"></div>',
  menuMarkup,
  '<section class="game-ui" id="game-ui" aria-live="polite">',
  '  <div class="room-status hidden" id="room-status" aria-live="polite">CONNECTING…</div>',
  '  <div class="match-top"><div class="match-objective"><span class="objective-icon">✳</span><span><small>NORTHSTAR / DEPOT</small><b>FREE-FOR-ALL</b></span></div><div class="score-plate"><div class="top-operators you"><b>AR</b><small>YOU</small></div><div class="score-stat"><small>ELIMS</small><b id="score-value">00</b></div><span class="score-divider">—</span><div class="match-score-clock"><b class="match-clock" id="match-clock">08:00</b><small>ROUND TIME</small></div><span class="score-divider">—</span><div class="score-stat"><small>TO WIN</small><b>20</b></div><div class="top-operators foes"><div><i>R</i><i>R</i><i>R</i><i>R</i><i>R</i><i>R</i></div><small>HOSTILES</small></div></div><div class="match-right"><span class="live-label"><i></i><b id="network-state">TRAINING</b></span><span class="fps-readout" id="fps-readout">60 FPS</span></div></div>',
  '  <div class="combat-radar" aria-label="Northstar Depot minimap"><div class="radar-head"><span>NORTHSTAR DEPOT</span><kbd>M</kbd></div><svg viewBox="-32 -32 64 64" role="img" aria-label="Overhead tactical map showing cover and your position"><rect x="-31.5" y="-31.5" width="63" height="63" rx="2" class="radar-boundary"/><g class="radar-grid"><path d="M-16-32V32M0-32V32M16-32V32M-32-16H32M-32 0H32M-32 16H32"/></g><g id="radar-cover"></g><g class="radar-labels"><text x="-25" y="-24">NORTH WALK</text><text x="-7" y="2">DEPOT</text><text x="-25" y="26">SOUTH YARD</text></g><g id="radar-blips"></g><path id="radar-cone" d="M0 0 L-9 -15 A16 16 0 0 1 9 -15 Z"/><path id="radar-heading" d="M0 0 L-2.4 -5.5 L0 -4 L2.4 -5.5 Z"/><circle id="radar-player" r="1.7"/></svg><div class="radar-legend"><i></i> YOU <span>·</span> FIELD OF VIEW</div></div>',
  '  <div class="hit-marker" id="hit-marker"><i></i><i></i><i></i><i></i></div>',
  '  <div class="crosshair" id="crosshair"><i></i><i></i><i></i><i></i><b></b></div>',
  '  <div class="kill-feed" id="kill-feed"></div>',
  '  <div class="mid-message" id="mid-message"></div>',
  '  <div class="damage-vignette" id="damage-vignette"></div>',
  '  <div class="game-bottom"><div class="vitals-panel"><div class="vital armor-vital"><span class="vital-icon">⬡</span><div><small>ARMOR</small><div class="health-row"><b id="armor-value">50</b><span> / 100</span></div><div class="health-track armor-track"><i id="armor-bar"></i></div></div></div><div class="vital health-vital"><span class="vital-icon">✚</span><div><small>HEALTH</small><div class="health-row"><b id="health-value">100</b><span> / 100</span></div><div class="health-track"><i id="health-bar"></i></div></div></div></div><div class="weapon-center"><div class="weapon-slots"><div class="weapon-slot active" id="hud-primary-slot" role="img" aria-label="Jett Cloudburst ability icon"><kbd>C</kbd><span>PRIMARY</span><b id="hud-primary-name">M8 RIFLE</b></div><div class="weapon-slot" id="hud-secondary-slot" role="img" aria-label="Jett Updraft ability icon"><kbd>Q</kbd><span>SIDEARM</span><b id="hud-secondary-name">PISTOL</b></div><div class="action-slot" role="img" aria-label="Jett Tailwind ability icon"><kbd>E</kbd><b>↻</b><small>RELOAD</small></div><div class="action-slot" role="img" aria-label="Jett Blade Storm ability icon"><kbd>X</kbd><b>⊙</b><small>AIM</small><span class="hud-charges hud-charge-meter"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></span></div></div><div class="control-hint"><span>W A S D</span> MOVE <i>·</i> <span>SHIFT</span> SPRINT <i>·</i> <span>SPACE</span> JUMP <i>·</i> <span>R</span> RELOAD</div></div><div class="ammo-panel"><div class="ammo-weapon"><small id="weapon-hud-name">M8 RIFLE ／ FULL AUTO</small><div><b id="ammo-value">30</b><span class="ammo-separator">/</span><span id="reserve-value">∞</span></div><small class="ammo-footnote">LOADED <span>·</span> RESERVE ∞</small></div><div class="ammo-icon">▰</div></div></div>',
  '  <div class="scoreboard" id="scoreboard"><div class="scoreboard-head"><span>FIELD ROSTER</span><span>ELIMS</span></div><div id="scoreboard-rows"></div></div>',
  '</section>',
  '<section class="pause-screen front-pause hidden" id="pause-screen"><div class="pause-card"><div class="eyebrow"><span class="eyebrow-line"></span> TACTICAL PAUSE</div><h2>MATCH<br /><em>PAUSED.</em></h2><p>Instant Play pauses here. Multiplayer stays live while this menu is open.</p><button class="button button-primary" id="resume-button"><span class="button-icon">▶</span><span>RETURN TO MATCH</span></button><button class="pause-exit" id="exit-button">ABORT TO READY ROOM <span>↗</span></button><div class="pause-controls"><span>WASD <i>MOVE</i></span><span>LMB <i>FIRE</i></span><span>R <i>RELOAD</i></span><span>SHIFT <i>SPRINT</i></span></div></div></section>',
  '<div class="capture-gate hidden" id="capture-gate"><div><h2>ENTER THE MATCH</h2><p>Capture your mouse to look around. Escape releases it.</p><button id="capture-button">CLICK TO PLAY</button></div></div>',
  '<div class="toast" id="toast"></div>',
  '<div class="results front-results hidden" id="results"><div class="pause-card"><div class="eyebrow">OPERATION COMPLETE</div><h2 id="result-title">MATCH OVER</h2><p id="result-stats"></p><button class="button button-primary" id="again-button">RETURN TO READY ROOM</button></div></div>',
].join("");

const $ = <T extends HTMLElement>(selector: string) => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error("Missing UI element: " + selector);
  return element;
};

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

class ArenaNetwork {
  private socket?: WebSocket;
  private active = false;
  id = "";
  connected = false;
  onPacket: (packet: Packet) => void = () => undefined;
  onStatus: (online: boolean) => void = () => undefined;
  connect(name: string, room: string, primary: WeaponId, secondary: WeaponId, map: MapId) {
    this.disconnect(); this.active = true;
    const scheme = location.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(scheme + "//" + location.host + "/api/arena");
    this.socket = socket;
    socket.onopen = () => { this.connected = true; this.onStatus(true); this.send({ type: "join", name, room, primary, secondary, map }); };
    socket.onmessage = event => {
      if (socket !== this.socket) return;
      try {
        const packet = JSON.parse(String(event.data)) as Packet;
        if (packet.type === "welcome") this.id = String(packet.id);
        this.onPacket(packet);
      } catch { /* Ignore malformed relay messages. */ }
    };
    socket.onclose = () => { if(socket !== this.socket)return; this.connected = false; if(this.active)this.onStatus(false); };
    socket.onerror = () => this.onStatus(false);
  }
  send(packet: Packet) { if(this.socket?.readyState === WebSocket.OPEN)this.socket.send(JSON.stringify(packet)); }
  disconnect() { this.active = false; this.connected = false; const old=this.socket;this.socket=undefined;old?.close();this.id=""; }
}

class FrostlineGame {
  private canvas = $("#arena-canvas") as HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, 0.08, 160);
  private lastFrame = performance.now();
  private elapsedTime = 0;
  private network = new ArenaNetwork();
  private keys = new Set<string>();
  private solids: THREE.Mesh[] = [];
  private bots: Bot[] = [];
  private remotes = new Map<string, RemotePlayer>();
  private particles?: THREE.Points;
  private snowPositions?: Float32Array;
  private soldierLibrary = new SoldierLibrary();
  private gun = new THREE.Group();
  private selectedPrimary: WeaponId = "rifle";
  private selectedSecondary: WeaponId = "pistol";
  private activeSlot: "primary" | "secondary" = "primary";
  private weaponAmmo = new Map<WeaponId, {clip:number;reserve:number}>();
  private viewScene = new THREE.Scene();
  private viewCamera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, .02, 5);
  private muzzle?: THREE.Sprite;
  private muzzleLight?: THREE.PointLight;
  private mode: "lobby" | "playing" | "paused" = "lobby";
  private training = true;
  private rangeActive = false;
  private rangeViewLights = new Map<THREE.Light,number>();
  private range?: ShootingRange;
  private activeMapId: MapId = "depot";
  private combatEnvironment?: ExperimentalMap;
  private experimentalLoading = new Map<ExperimentalId,Promise<ExperimentalMap>>();
  private rangeLoading?: Promise<ShootingRange>;
  private assetsReady = false;
  private kit?: M8ViewModel;
  private weaponKick = 0;
  private lookSway = new THREE.Vector2();
  private kitAudio = new Map<string, AudioBuffer>();
  private lastDamageAt = 0;
  private matchEpoch = 0;
  private adaptiveScale = 1.5;
  private slowFrames = 0;
  private resultTimer?: number;
  private yaw = 0;
  private pitch = 0;
  private player = new THREE.Vector3(0, 0, 23);
  private verticalVelocity = 0;
  private grounded = true;
  private health = 100;
  private armor = 50;
  private kills = 0;
  private deaths = 0;
  private reloadTimer = 0;
  private fireTimer = 0;
  private clockLeft = 480;
  private networkTimer = 0;
  private fpsTimer = 0;
  private frames = 0;
  private matchOver = false;
  private ads = false;
  private fireHeld = false;

  private audio?: AudioContext;
  private hitObjects = new Map<THREE.Object3D, Bot>();
  private tempForward = new THREE.Vector3();
  private tempRight = new THREE.Vector3();
  private tempRay = new THREE.Raycaster();
  private wishMove = new THREE.Vector3();
  private bobPhase = 0;
  private cameraBaseY = 1.64;
  private tabHeld = false;
  private killedPulse = 0;
  private radarTimer = 0;

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(this.adaptiveScale);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.scene.background = new THREE.Color(0x121d23);
    this.scene.fog = new THREE.FogExp2(0x141f25, 0.0145);
    this.camera.rotation.order = "YXZ";
    this.camera.position.set(0, this.cameraBaseY, 23);
    this.buildWorld();
    this.buildRadar();
    this.buildWeapon();
    this.spawnBots();
    void Promise.all([loadArena(this.scene), M8ViewModel.load(), this.soldierLibrary.load()]).then(([,kit]) => {
      this.kit = kit;
      this.gun.add(kit.group);
      this.soldierLibrary.setWeaponFactory(id => kit.makeWorldWeapon(id));
      this.bots.forEach(bot => this.soldierLibrary.attach(bot.group));
      this.assetsReady = true;
      $("#asset-progress").textContent = "READY TO DEPLOY";
      this.renderWeaponOptions();this.equipWeapon();
      this.renderer.shadowMap.needsUpdate = true;
    }).catch(error => {
      console.error(error);
      $("#asset-progress").textContent = "LOADING FAILED · REFRESH TO RETRY";
    });
    this.bindEvents();
    this.network.onPacket = (packet) => this.handlePacket(packet);
    this.network.onStatus = (online) => this.setNetworkStatus(online);
    this.paintLeaderboard();
    this.applyQuality();
    this.animate();
  }

  private buildWorld() {
    this.scene.background = new THREE.Color(0x697e89);
    this.scene.fog = new THREE.FogExp2(0x697e89, 0.009);
    this.scene.add(new THREE.HemisphereLight(0xe1f2ff, 0x5c5241, 2.1));
    const sun = new THREE.DirectionalLight(0xffe4bc, 3.2);
    sun.position.set(-24,36,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:1,far:120});
    sun.shadow.normalBias=.04;this.scene.add(sun);
    this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;
    // Shared with the authoritative server: all physical cover uses the same bounds.
    const collisionMaterial=new THREE.MeshBasicMaterial({visible:false});
    for(const c of COVER){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(c.w,c.h,c.d),collisionMaterial);
      mesh.position.set(c.x,c.h/2,c.z);this.scene.add(mesh);mesh.updateMatrixWorld();this.solids.push(mesh);
    }
    const positions=new Float32Array(500*3);
    for(let i=0;i<positions.length;i+=3){positions[i]=randomBetween(-35,35);positions[i+1]=randomBetween(0,22);positions[i+2]=randomBetween(-35,35);}
    this.snowPositions=positions;
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    this.particles=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xf2f6ef,size:.065,transparent:true,opacity:.6,depthWrite:false}));
    this.scene.add(this.particles);
  }

  private buildRadar() {
    const pieces=MAPS[this.activeMapId].cover.filter(c=>(c.y??0)<2).map((item) => `<rect x="${item.x-item.w/2}" y="${item.z-item.d/2}" width="${item.w}" height="${item.d}" rx=".35"/>`);
    $("#radar-cover").innerHTML=pieces.map(item=>item.replace("<rect ",'<rect class="radar-obstacle" ')).join("");
    $(".radar-head span").textContent=mapName(this.activeMapId);
    const labels=document.querySelectorAll('.radar-labels text');
    if(labels[1])labels[1].textContent=this.activeMapId==='scifi'?'REACTOR':this.activeMapId==='town'?'MARKET':'DEPOT';
    $("#briefing-cover").innerHTML=pieces.map(item=>item.replace("<rect ",'<rect class="briefing-obstacle" ')).join("");
  }

  private updateRadar(delta: number) {
    const marker = $("#radar-player");
    const heading = $("#radar-heading");
    const cone = $("#radar-cone");
    marker.setAttribute("cx", this.player.x.toFixed(2));
    marker.setAttribute("cy", this.player.z.toFixed(2));
    heading.setAttribute("transform", `translate(${this.player.x.toFixed(2)} ${this.player.z.toFixed(2)}) rotate(${THREE.MathUtils.radToDeg(this.yaw)})`);
    cone.setAttribute("transform", `translate(${this.player.x.toFixed(2)} ${this.player.z.toFixed(2)}) rotate(${THREE.MathUtils.radToDeg(this.yaw)})`);
    this.radarTimer+=delta;
    if(this.radarTimer<.12)return;
    this.radarTimer=0;
    const targets=[
      ...this.bots.filter(bot=>bot.alive).map(bot=>({position:bot.position})),
      ...Array.from(this.remotes.values(),remote=>({position:remote.group.position})),
    ];
    const origin=new THREE.Vector3(this.player.x,this.cameraBaseY,this.player.z);
    const forward=new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));
    const visible=targets.filter(target=>{
      const offset=new THREE.Vector3(target.position.x-this.player.x,0,target.position.z-this.player.z);
      const distance=offset.length();
      if(distance>30||distance<1||offset.normalize().dot(forward)<.58)return false;
      const targetPoint=new THREE.Vector3(target.position.x,target.position.y+1.35,target.position.z);
      const direction=targetPoint.sub(origin).normalize();
      this.tempRay.set(origin,direction);this.tempRay.far=distance-.5;
      return this.tempRay.intersectObjects(this.combatSolids(),false).length===0;
    });
    $("#radar-blips").innerHTML=visible.map(target=>`<path class="radar-contact" d="M${target.position.x.toFixed(2)} ${(target.position.z-1.5).toFixed(2)} l1.5 2.5 -3 0 Z"/>`).join("");
  }

  private buildWeapon() {
    const flash = new THREE.TextureLoader().load('/assets/m8/flash.png');
    flash.colorSpace = THREE.SRGBColorSpace;
    this.muzzle = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flash, color: 0xffd99b, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.muzzle.scale.set(.17, .17, 1);
    this.muzzle.position.set(0,.024,-.69);this.muzzle.visible=false;this.gun.add(this.muzzle);
    this.muzzleLight = new THREE.PointLight(0xffd278,0,2,2);
    this.muzzleLight.position.copy(this.muzzle.position);this.gun.add(this.muzzleLight);
    this.gun.position.set(.22,-.22,-.45);
    this.viewScene.add(new THREE.HemisphereLight(0xe8f3ff,0x746650,2.2));
    const key=new THREE.DirectionalLight(0xfff2df,2.7);key.position.set(-2,3,2);this.viewScene.add(key);
    this.viewScene.add(this.gun);
    const environment=new RoomEnvironment();
    const generator=new THREE.PMREMGenerator(this.renderer);
    this.viewScene.environment=generator.fromScene(environment,.04).texture;
    this.viewScene.environmentIntensity=.75;
    environment.dispose();generator.dispose();
    this.renderer.info.autoReset=false;
    this.renderer.autoClear=false;
  }

  private currentWeaponId(): WeaponId { return this.activeSlot === "primary" ? this.selectedPrimary : this.selectedSecondary; }
  private currentWeapon(): WeaponSpec { return WEAPONS[this.currentWeaponId()]; }
  private currentAmmo() {
    const id=this.currentWeaponId(),spec=WEAPONS[id];
    let ammo=this.weaponAmmo.get(id);
    if(!ammo){ammo={clip:spec.magazine,reserve:spec.reserve};this.weaponAmmo.set(id,ammo);}
    return ammo;
  }

  private renderWeaponOptions() {
    const slot=this.activeSlot;
    const specs=WEAPON_LIST.filter(item=>item.slot===slot);
    const weaponIcon = (spec: WeaponSpec) => menuIcon(spec.slot === "secondary" ? "HudWeapons_Revolver" : "HudWeapons_AssaultRifle", "HUD_Weapons");
    const selected=slot==="primary"?this.selectedPrimary:this.selectedSecondary;
    $("#weapon-options").innerHTML=specs.map((item,index)=>`<button class="weapon-option${item.id===selected?" selected":""}" data-weapon="${item.id}" aria-pressed="${item.id===selected}"><span class="weapon-option-index">${String(index+1).padStart(2,"0")}</span><img class="front-weapon-icon" src="${weaponIcon(item)}" alt="" /><b>${item.name}</b><small>${item.family}</small><i>${item.magazine} / ${item.automatic?"AUTO":"SEMI"}</i></button>`).join("");
    const active=this.currentWeapon();
    $("#weapon-detail").innerHTML=`<small>${slot==="primary"?"PRIMARY SLOT":"SIDEARM SLOT"}</small><b>${active.name}</b><img src="${weaponIcon(active)}" alt="" /><span>${active.damage}${active.pellets > 1 ? " × " + active.pellets : ""} BODY DMG · ${Math.round(active.rpm)} RPM · ${active.magazine} MAG</span>`;
    $("#menu-loadout-summary").textContent = `${WEAPONS[this.selectedPrimary].name} + ${WEAPONS[this.selectedSecondary].name}`;
    document.querySelectorAll<HTMLButtonElement>(".arsenal-tab").forEach(button=>button.classList.toggle("active",button.dataset.slot===slot));
  }

  private equipWeapon() {
    const id=this.currentWeaponId();
    if(this.kit&&!this.kit.ready(id)) {
      this.toast('LOADING TT-33…');
      void this.kit.prepare(id).then(()=>{if(this.currentWeaponId()===id){this.equipWeapon();this.toast('TT-33 READY');}}).catch(error=>{console.error(error);this.toast('TT-33 LOAD FAILED · SELECT AGAIN TO RETRY');});
      return;
    }
    this.kit?.equip(this.currentWeaponId());
    this.viewCamera.fov = this.kit?.viewFov() ?? 65;
    this.viewCamera.updateProjectionMatrix();
    this.weaponKick = 0;
    this.lookSway.set(0, 0);
    if (this.muzzle) this.muzzle.visible = false;
    if (this.muzzleLight) this.muzzleLight.intensity = 0;
    this.refreshHUD();
  }

  private selectWeapon(id: WeaponId) {
    const spec=WEAPONS[id];
    if(spec.slot==="primary")this.selectedPrimary=id;else this.selectedSecondary=id;
    if(this.activeSlot===spec.slot){this.reloadTimer=0;this.fireTimer=0;this.fireHeld=false;this.ads=false;$("#crosshair").classList.remove("ads");this.equipWeapon();}
    this.renderWeaponOptions();
  }

  private switchWeapon(slot: "primary" | "secondary") {
    if(this.mode!=="playing"||this.activeSlot===slot||this.reloadTimer>0)return;
    this.activeSlot=slot;this.fireHeld=false;this.ads=false;$("#crosshair").classList.remove("ads");
    const id=this.currentWeaponId();
    this.equipWeapon();this.network.send({type:"switch",weapon:id});
    this.toast(`${this.currentWeapon().name} / EQUIPPED`);
  }

  private makeSoldier(label: string, hitboxes = false) {
    const group = new THREE.Group();
    const parts: THREE.Object3D[] = [];
    if (hitboxes) {
      const material = new THREE.MeshBasicMaterial({ visible: false });
      const volumes = [
        [new THREE.SphereGeometry(.27, 10, 8), 1.79],
        [new THREE.BoxGeometry(.69, .88, .48), 1.18],
        [new THREE.BoxGeometry(.54, .73, .43), .37],
      ] as const;
      for (const [geometry, height] of volumes) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = height;
        group.add(mesh);
        parts.push(mesh);
      }
    }
    if (label) {
      const tagCanvas = document.createElement("canvas");
      tagCanvas.width = 256;
      tagCanvas.height = 64;
      const context = tagCanvas.getContext("2d");
      if (context) {
        context.fillStyle = "rgba(8,17,20,.75)";
        context.fillRect(0, 0, 256, 64);
        context.fillStyle = "#e7eadf";
        context.font = "600 28px Manrope, sans-serif";
        context.textAlign = "center";
        context.fillText(label.slice(0, 14).toUpperCase(), 128, 41);
      }
      const texture = new THREE.CanvasTexture(tagCanvas);
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      tag.scale.set(2.1, 0.52, 1);
      tag.position.y = 2.5;
      group.add(tag);
    }
    return { group, parts };
  }

  private spawnBots() {
    const starts: [number,number][] = SPAWNS.map((point,index)=>index===4?[-10,25]:point);
    starts.forEach((point, index) => this.createBot(index, point[0], point[1]));
  }

  private createBot(index: number, x: number, z: number) {
    const model = this.makeSoldier("ROGUE " + String(index + 1).padStart(2, "0"), true);
    model.group.position.set(x, 0, z);
    this.scene.add(model.group);
    const bot: Bot = {
      group: model.group,
      parts: model.parts,
      position: new THREE.Vector3(x, 0, z),
      hp: 100,
      cooldown: randomBetween(1.2, 2.2),
      strafe: Math.random() > 0.5 ? 1 : -1,
      phase: randomBetween(0, Math.PI * 2),
      alive: true,
      name: "ROGUE " + String(index + 1).padStart(2, "0"),
    };
    bot.parts.forEach((part) => this.hitObjects.set(part, bot));
    this.bots.push(bot);
  }

  private bindEvents() {
    setupMenu();
    window.addEventListener("contextmenu", event => event.preventDefault());
    $("#again-button").addEventListener("click", () => this.returnToLobby());
    $("#quality").addEventListener("change", () => this.applyQuality());
    $("#weapon-options").addEventListener("click", event=>{const button=(event.target as HTMLElement).closest<HTMLButtonElement>("[data-weapon]");if(button)this.selectWeapon(button.dataset.weapon as WeaponId);});
    document.querySelectorAll<HTMLButtonElement>(".arsenal-tab").forEach(button=>button.addEventListener("click",()=>{this.activeSlot=button.dataset.slot as "primary"|"secondary";this.equipWeapon();this.renderWeaponOptions();}));
    window.addEventListener("blur", () => {this.keys.clear(); this.fireHeld=false;});
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (event) => this.onKeyDown(event));
    window.addEventListener("keyup", (event) => this.onKeyUp(event));
    window.addEventListener("mousemove", (event) => this.onMouseMove(event));
    window.addEventListener("mousedown", (event) => this.onMouseDown(event));
    window.addEventListener("mouseup", (event) => this.onMouseUp(event));
    document.addEventListener("pointerlockchange", () => this.onPointerLockChange());
    $("#deploy-button").addEventListener("click", () => this.startMatch(true));
    document.querySelectorAll<HTMLButtonElement>('[data-experiment]').forEach(button=>button.addEventListener('click',()=>{void this.startExperimental(button.dataset.experiment as ExperimentalId,button,button.dataset.queue==='multi');}));
    $("#range-button").addEventListener("click",()=>{void this.startRange();});
    $("#training-button").addEventListener("click", () => this.startMatch(false));
    $("#new-room").addEventListener("click", () => {
      const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const bytes=crypto.getRandomValues(new Uint8Array(6));
      ($("#room-code") as HTMLInputElement).value=Array.from(bytes,b=>alphabet[b%alphabet.length]).join("");
    });
    $("#capture-button").addEventListener("click",()=>this.captureMouse());
    document.addEventListener("pointerlockerror",()=>{if(this.mode==="playing")$("#capture-gate").classList.remove("hidden");});
    $("#resume-button").addEventListener("click", () => this.resume());
    $("#exit-button").addEventListener("click", () => this.returnToLobby());
    $("#sound-toggle").addEventListener("click", (event) => {
      const button = event.currentTarget as HTMLButtonElement;
      button.classList.toggle("sound-off");
      const muted = button.classList.contains("sound-off");
      button.setAttribute("aria-pressed",String(muted));
      $("#menu-audio-state").textContent = muted ? "OFF" : "ON";
      this.playTone(button.classList.contains("sound-off") ? 320 : 620, 0.07, "sine", 0.035);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.mode === "playing") this.pause();
    });
  }

  private onKeyDown(event: KeyboardEvent) {
    const key = event.code.toLowerCase();
    if ($<HTMLDialogElement>("#menu-dialog").open) return;
    if(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)return;
    if (key === "keym" && this.mode === "playing") { $(".combat-radar").classList.toggle("expanded"); return; }
    if(this.rangeActive&&this.mode==='playing'&&this.range){
      if(key==='keyt'){this.range.clear();$("#room-status").textContent=this.range.status;this.toast('TARGET CLEARED');return;}
      if(key==='keyl'){this.range.toggleLight();this.syncRangeLighting();return;}
    }
    this.keys.add(key);
    if (key === "escape" && this.mode === "playing") {
      this.pause();
      return;
    }
    if (key === "tab" && this.mode !== "lobby") {
      event.preventDefault();
      this.tabHeld = true;
      $("#scoreboard").classList.add("visible");
      return;
    }
    if (key === "keyr" && this.mode === "playing") this.reload();
    if(key==="digit1"&&this.mode==="playing")this.switchWeapon("primary");
    if(key==="digit2"&&this.mode==="playing")this.switchWeapon("secondary");
    if (key === "enter" && this.mode === "lobby" && !(event.target instanceof HTMLButtonElement) && $("#lobby").dataset.view === "play") this.startMatch(true);
    if (["space","keyw","keya","keys","keyd"].includes(key) && this.mode !== "lobby") event.preventDefault();
  }

  private onKeyUp(event: KeyboardEvent) {
    const key = event.code.toLowerCase();
    this.keys.delete(key);
    if (key === "tab" && this.tabHeld) {
      this.tabHeld = false;
      $("#scoreboard").classList.remove("visible");
    }
  }

  private onMouseMove(event: MouseEvent) {
    if (this.mode !== "playing" || document.pointerLockElement !== this.canvas) return;
    const sensitivity = 0.0021;
    const swayLimit = this.ads ? .015 : .085;
    this.lookSway.set(
      clamp(this.lookSway.x + event.movementY * .00075, -swayLimit, swayLimit),
      clamp(this.lookSway.y + event.movementX * .00075, -swayLimit, swayLimit),
    );
    this.yaw -= event.movementX * sensitivity;
    this.pitch = clamp(this.pitch - event.movementY * sensitivity, -1.2, 1.2);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }

  private onMouseDown(event: MouseEvent) {
    if (this.mode === "lobby") return;
    if (this.mode === "paused") {
      if (event.target === $("#pause-screen") || event.target===this.canvas) this.resume();
      return;
    }
    if(document.pointerLockElement!==this.canvas){if(event.target===this.canvas)this.captureMouse();return;}
    if (event.button === 2) {
      event.preventDefault();
      this.ads = true;
      $("#crosshair").classList.add("ads");
      return;
    }
    if (event.button === 0) {
      this.fireHeld = true;
      this.shoot();
    }
  }

  private onMouseUp(event: MouseEvent) {
    if (event.button === 0) this.fireHeld = false;
    if (event.button === 2) {
      this.ads = false;
      $("#crosshair").classList.remove("ads");
    }
  }

  private onPointerLockChange() {
    const captured=document.pointerLockElement===this.canvas;
    document.body.classList.toggle('fps-captured',captured);
    if(captured){$('#capture-gate').classList.add('hidden');if(this.mode==='playing')$('#pause-screen').classList.add('hidden');}
    else if(this.mode==='playing')this.pause();
  }

  private syncRangeLighting() {
    const dim=this.rangeActive&&this.range?.dark;
    this.viewScene.traverse(object=>{
      if(!(object instanceof THREE.Light))return;
      if(!this.rangeViewLights.has(object))this.rangeViewLights.set(object,object.intensity);
      object.intensity=this.rangeViewLights.get(object)!*(dim?.17:1);
    });
    this.viewScene.environmentIntensity=dim?.12:.75;
  }

  private async startExperimental(id:ExperimentalId,button:HTMLButtonElement,multiplayer:boolean){
    if(!this.assetsReady){this.toast('WAIT FOR GAME ASSETS');return;}
    button.disabled=true;const label=button.textContent;button.textContent='LOADING MAP…';
    try{
      if(!this.experimentalLoading.has(id))this.experimentalLoading.set(id,ExperimentalMap.load(id).catch(error=>{this.experimentalLoading.delete(id);throw error;}));
      const map=await this.experimentalLoading.get(id)!;
      if(this.kit)await this.kit.prepare(this.selectedSecondary);
      if(this.mode!=='lobby')return;
      map.scene.environment=this.viewScene.environment;map.scene.environmentIntensity=id==='scifi'?.38:.55;
      this.startMatch(!multiplayer,id,map);
    }catch(error){console.error(error);this.toast('MAP LOAD FAILED · TRY AGAIN');}
    finally{button.disabled=false;button.textContent=label;}
  }

  private async startRange() {
    if(!this.assetsReady||!this.kit){this.toast('WAIT FOR ASSET LOADING');return;}
    const button=$<HTMLButtonElement>('#range-button');button.disabled=true;button.textContent='LOADING RANGE…';
    try {
      this.rangeLoading ??= ShootingRange.load().catch(error=>{this.rangeLoading=undefined;throw error;});
      const [range]=await Promise.all([this.rangeLoading,this.kit.prepare('tt33')]);
      if(this.mode!=='lobby')return;
      this.range=range;this.selectedSecondary='tt33';this.startMatch(true);
      this.rangeActive=true;range.clear();this.syncRangeLighting();
      this.bots.forEach(bot=>{bot.alive=false;bot.group.visible=false;});
      this.player.copy(range.spawn);this.camera.position.set(range.spawn.x,1.64,range.spawn.z);
      this.activeSlot='secondary';this.equipWeapon();this.renderWeaponOptions();
      $('#game-ui').classList.add('practice-range');$('#room-status').classList.remove('hidden');
      $('#room-status').textContent=range.status;$('#network-state').textContent='SHOOTING RANGE';
      this.toast('TT-33 RANGE · T CLEAR TARGET · L TOGGLE LIGHTS · ESC MENU');
    } catch(error){console.error(error);this.toast('RANGE LOAD FAILED · TRY AGAIN');}
    finally {button.disabled=false;button.textContent='SHOOTING RANGE ↗';}
  }

  private startMatch(training: boolean,map: MapId="depot",environment?:ExperimentalMap) {
    if (!this.assetsReady) { this.toast("WAIT FOR ASSET LOADING"); return; }
    if(this.kit&&!this.kit.ready(this.selectedSecondary)){this.toast('WAIT FOR TT-33 LOADING');return;}
    this.rangeActive=false;this.syncRangeLighting();$("#game-ui").classList.remove("practice-range");
    this.activeMapId=map;this.combatEnvironment=environment;this.buildRadar();
    this.matchEpoch++;
    this.reloadTimer=0;this.fireTimer=0;this.cameraBaseY=1.64;this.verticalVelocity=0;this.grounded=true;
    this.keys.clear();this.fireHeld=false;this.ads=false;
    this.activeSlot="primary";
    this.weaponAmmo=new Map([[this.selectedPrimary,{clip:WEAPONS[this.selectedPrimary].magazine,reserve:WEAPONS[this.selectedPrimary].reserve}],[this.selectedSecondary,{clip:WEAPONS[this.selectedSecondary].magazine,reserve:WEAPONS[this.selectedSecondary].reserve}]]);
    this.equipWeapon();
    this.audio?.close();
    const callsign = ($("#callsign") as HTMLInputElement).value.replace(/[^a-z0-9 _-]/gi,"").slice(0,16)||"PILOT";
    $(".operator-tag b").textContent=callsign;
    $("#kill-feed").innerHTML="";
    $("#results").classList.add("hidden");
    this.mode = "playing";
    this.training = training;
    this.matchOver = false;
    this.kills = 0;
    this.deaths = 0;
    this.health = 100;
    this.armor = 50;
    this.clockLeft = 480;
    const initial=map==='depot'?[0,29]:MAPS[map].spawns[0];
    this.player.set(initial[0],0,initial[1]);
    this.camera.position.set(this.player.x,this.cameraBaseY,this.player.z);
    this.yaw = map==="depot"?0:Math.atan2(this.player.x,this.player.z);
    this.pitch = 0;
    this.camera.rotation.set(0,this.yaw,0,"YXZ");
    this.bots.forEach((bot, index) => {
      this.worldScene().add(bot.group);bot.path=[];bot.replan=0;
      bot.alive = training;
      bot.hp = 100;
      bot.cooldown = randomBetween(4.2, 5.4);
      const starts: [number,number][] = map==='depot'?SPAWNS.map((point,index)=>index===4?[-10,25]:point):MAPS[map].spawns.slice(1);
      bot.position.set(starts[index][0], 0, starts[index][1]);
      bot.group.visible = training;
      bot.group.position.copy(bot.position);
    });
    $("#lobby").classList.add("hidden");
    $("#topbar").classList.add("hidden");
    $("#game-ui").classList.add("active");
    $("#pause-screen").classList.add("hidden");
    $("#network-state").textContent = training ? "TRAINING" : "CONNECTING";
    $("#room-status").classList.toggle("hidden",training);
    $("#room-status").textContent="CONNECTING TO ROOM…";
    this.refreshHUD();
    try {
      this.audio = new AudioContext();
      void this.audio.resume();
      void this.loadKitAudio(this.audio);
    } catch {
      this.audio = undefined;
    }
    this.playTone(520, 0.12, "sine", 0.045);
    if (!training) {
      const operatorName = $(".operator-tag b").textContent || "ARCTIC-01";
      this.network.connect(operatorName, ($("#room-code") as HTMLInputElement).value,this.selectedPrimary,this.selectedSecondary,this.activeMapId);
    } else {
      this.network.disconnect();
      this.setNetworkStatus(false);
    }
    this.captureMouse();
    this.toast(training ? `${mapName(this.activeMapId)} / SIX HOSTILES` : `CONNECTING TO ${mapName(this.activeMapId)}`);
    this.paintLeaderboard();
    this.lastFrame=performance.now();
  }

  private captureMouse() {
    if(this.mode!=='playing')return;
    if(document.pointerLockElement===this.canvas)return;
    $('#capture-gate').classList.remove('hidden');
    const failed=()=>{if(this.mode==='playing'){this.fireHeld=false;$('#capture-gate').classList.remove('hidden');}};
    try {
      if(!this.canvas.requestPointerLock){this.toast('MOUSE CAPTURE REQUIRES A DESKTOP BROWSER');failed();return;}
      this.canvas.requestPointerLock()?.catch(failed);
    }catch{failed();}
  }

  private pause() {
    if (this.mode !== "playing") return;
    this.mode = "paused";
    $("#capture-gate").classList.add("hidden");
    document.body.classList.remove("fps-captured");
    this.fireHeld = false;this.keys.clear();this.ads=false;
    document.exitPointerLock?.();
    $("#pause-screen").classList.remove("hidden");
  }

  private resume() {
    if (this.mode !== "paused") return;
    this.mode = "playing";
    $("#pause-screen").classList.add("hidden");
    this.captureMouse();
  }

  private returnToLobby() {
    this.mode = "lobby";
    $("#capture-gate").classList.add("hidden");document.body.classList.remove("fps-captured");
    this.rangeActive=false;this.syncRangeLighting();$("#game-ui").classList.remove("practice-range");
    this.matchEpoch++;if(this.resultTimer)clearTimeout(this.resultTimer);
    $("#results").classList.add("hidden");
    this.fireHeld = false;this.keys.clear();
    this.network.disconnect();
    this.setNetworkStatus(false);
    this.remotes.forEach((remote) => remote.group.removeFromParent());
    this.remotes.clear();
    document.exitPointerLock?.();
    $("#game-ui").classList.remove("active");
    $("#lobby").classList.remove("hidden");
    $("#topbar").classList.remove("hidden");
    $("#pause-screen").classList.add("hidden");
    this.bots.forEach(bot=>{bot.group.visible=false;this.scene.add(bot.group);});
    this.activeMapId="depot";this.combatEnvironment=undefined;this.buildRadar();
  }

  private reload() {
    const spec=this.currentWeapon(),ammo=this.currentAmmo();
    if (this.reloadTimer > 0 || ammo.clip === spec.magazine) return;
    this.reloadTimer = spec.reload;
    if(!this.training)this.network.send({type:"reload",weapon:spec.id});
    this.kit?.reload(spec.reload, ammo.clip === 0);
    this.toast("RELOADING");
    if (spec.id === 'tt33') return;
    if (!this.playKitSound("Reload", .35)) this.playTone(240, 0.08, "triangle", 0.04);
  }

  private finishReload() {
    const spec=this.currentWeapon(),ammo=this.currentAmmo();
    ammo.clip=spec.magazine;
    this.reloadTimer = 0;
    this.kit?.finishReload();
    this.refreshHUD();
  }

  private shoot() {
    if (document.pointerLockElement!==this.canvas || (!this.training && !this.network.connected) || this.mode !== "playing" || this.reloadTimer > 0 || this.fireTimer > 0 || this.matchOver) return;
    const spec=this.currentWeapon(),ammo=this.currentAmmo();
    if (ammo.clip <= 0) {
      this.reload();
      this.playTone(110, 0.08, "square", 0.025);
      return;
    }
    ammo.clip -= 1;
    this.fireTimer = 60/spec.rpm;
    this.killedPulse = 0;
    this.weaponKick = Math.min(.17, this.weaponKick + spec.recoil);
    if (this.kit) {
      this.kit.fire();
      if (this.muzzle) {
        this.kit.muzzlePoint(this.muzzle.position);
        this.muzzleLight?.position.copy(this.muzzle.position);
      }
    }
    if (this.muzzle) {
      this.muzzle.material.rotation = Math.random() * Math.PI * 2;
      this.muzzle.scale.setScalar(spec.pellets > 1 ? .24 : spec.slot === "secondary" ? .12 : .17);
      this.muzzle.visible = true;
    }
    if (this.muzzleLight) this.muzzleLight.intensity = 8;
    window.setTimeout(() => {
      if (this.muzzle) this.muzzle.visible = false;
      if (this.muzzleLight) this.muzzleLight.intensity = 0;
    }, 42);
    if (!this.playKitSound(spec.id === "tt33" ? "TT33_Fire" : "Fire_Base", .22, spec.id === "tt33" ? 1 : spec.slot === "secondary" ? 1.2 : 1)) this.playTone(randomBetween(80, 105), .075, "sawtooth", .04);

    const origin = this.camera.getWorldPosition(new THREE.Vector3());
    const direction = this.camera.getWorldDirection(new THREE.Vector3()).normalize();
    const forward=direction.clone(),right=new THREE.Vector3().crossVectors(forward,this.camera.up).normalize(),up=new THREE.Vector3().crossVectors(right,forward).normalize();
    const moving=this.wishMove.lengthSq()>0,sprinting=this.keys.has("shift"),spread=spec.spread*(this.ads?.42:1)*(moving?sprinting?1.55:1.28:1);
    const directions:THREE.Vector3[]=[];
    for(let pellet=0;pellet<spec.pellets;pellet++){
      const radius=spread*Math.sqrt(Math.random()),angle=Math.random()*Math.PI*2;
      directions.push(forward.clone().addScaledVector(right,Math.cos(angle)*radius).addScaledVector(up,Math.sin(angle)*radius).normalize());
    }
    if(this.rangeActive&&this.range){
      let hit=false;
      for(const ray of directions){this.tempRay.set(origin,ray);hit=this.range.fire(this.tempRay,spec.range)||hit;}
      if(hit){this.playKitSound('Hit',.16);$('#hit-marker').classList.add('show');window.setTimeout(()=>$('#hit-marker').classList.remove('show'),130);}
      $('#room-status').textContent=this.range.status;this.refreshHUD();return;
    }
    const damageByBot=new Map<Bot,{damage:number;headshot:boolean}>();
    const targets: THREE.Object3D[] = this.combatSolids().slice();
    this.bots.forEach((bot) => { if (bot.alive) targets.push(...bot.parts); });
    const distances:number[]=[];
    directions.forEach((ray,index)=>{
      this.tempRay.set(origin,ray);this.tempRay.far=spec.range;const hits=this.tempRay.intersectObjects(targets,false);let distance=spec.range;
      if(hits.length){distance=Math.min(spec.range,hits[0].distance);const target=this.hitObjects.get(hits[0].object);
        if(target?.alive){const headshot=hits[0].point.y>target.position.y+1.65;const previous=damageByBot.get(target)||{damage:0,headshot:false};previous.damage+=spec.damage*(headshot?spec.headMultiplier:1);previous.headshot ||= headshot;damageByBot.set(target,previous);}}
      distances.push(distance);
      if(index===0||spec.pellets>1&&index<4)this.addTracer(origin,ray,distance,0xffd58b,spec.pellets>1?.42:.86);
    });
    damageByBot.forEach((hit,target)=>this.damageBot(target,Math.min(100,hit.damage),hit.headshot));
    if (!this.training) this.network.send({ type: "fire", weapon:spec.id, aim:direction.toArray(), directions:directions.map(ray=>[ray.x,ray.y,ray.z]) });
    this.refreshHUD();
  }

  private damageBot(bot: Bot, amount: number, headshot: boolean) {
    bot.hp -= amount;
    this.playKitSound("Hit", .18);
    $("#hit-marker").classList.add("show");
    if (headshot) $("#hit-marker").classList.add("headshot");
    window.setTimeout(() => $("#hit-marker").classList.remove("show", "headshot"), 130);
    if (bot.hp <= 0) {
      bot.alive = false;
      bot.group.visible = false;
      this.kills += 1;
      this.killedPulse = 0.85;
      this.spawnFeed("YOU", bot.name, headshot ? "HEADSHOT" : "ELIMINATION");
      this.showMidMessage(headshot ? "CLEAN HEADSHOT" : "TARGET ELIMINATED");
      this.playTone(780, 0.11, "sine", 0.05);
      this.playTone(1180, 0.13, "sine", 0.035);
      this.paintLeaderboard();
      if (this.kills >= 20) this.finishMatch(true);
      const epoch=this.matchEpoch;
      window.setTimeout(() => {if(epoch===this.matchEpoch)this.respawnBot(bot);}, 1800);
    }
    this.refreshHUD();
  }

  private respawnBot(bot: Bot) {
    if(this.mode==='lobby'||!this.training||this.rangeActive)return;
    const spawn=chooseSpawn(this.activeMapId,[this.player.toArray(),...this.bots.filter(b=>b!==bot&&b.alive).map(b=>b.position.toArray())]);
    bot.position.set(spawn[0],0,spawn[1]);bot.hp=100;bot.alive=true;bot.cooldown=2;bot.path=[];bot.replan=0;
    bot.group.position.copy(bot.position);bot.group.visible=true;
  }

  private updateBots(delta: number) {
    if (this.mode !== "playing" || !this.training || this.matchOver) return;
    const playerCenter = new THREE.Vector3(this.player.x, 0, this.player.z);
    this.bots.forEach((bot, index) => {
      if (!bot.alive) return;
      const dx = this.player.x - bot.position.x;
      const dz = this.player.z - bot.position.z;
      const distance = Math.hypot(dx, dz) || 1;
      const toward = new THREE.Vector3(dx / distance, 0, dz / distance);
      bot.phase += delta * (1.2 + index * 0.04);
      const side = new THREE.Vector3(-toward.z, 0, toward.x).multiplyScalar(Math.sin(bot.phase) * bot.strafe * 0.45);
      const move = new THREE.Vector3();
      bot.replan=(bot.replan??0)-delta;
      if(this.activeMapId!=='depot'&&bot.replan<=0){bot.path=findPath([bot.position.x,bot.position.z],[this.player.x,this.player.z],this.activeMapId);bot.replan=1.5+index*.12;}
      const hasShot=wallDistance([bot.position.x,1.5,bot.position.z],[toward.x,0,toward.z],distance,this.activeMapId)>=distance-.2;
      if(this.activeMapId!=='depot'&&bot.path?.length&&(!hasShot||distance>13)){
        const next=bot.path[0],offset=new THREE.Vector3(next[0]-bot.position.x,0,next[1]-bot.position.z);
        if(offset.length()<.25)bot.path.shift();else move.add(offset.normalize());
      }else if (distance > 13) move.add(toward);
      else if (distance < 7) move.sub(toward).multiplyScalar(0.6);
      if(this.activeMapId==="depot"||hasShot&&distance<=13)move.add(side);
      // Keep combatants separated instead of piling into the player or each other.
      if(this.activeMapId!=="depot")for(const other of this.bots){if(other===bot||!other.alive)continue;const separation=bot.position.clone().sub(other.position);const gap=separation.length();if(gap>.001&&gap<1.2)move.add(separation.multiplyScalar((1.2-gap)/gap));}
      move.normalize().multiplyScalar(delta * 2.45);
      const previous=bot.position.clone();
      const next = bot.position.clone().add(move);
      if (this.isWalkable(next.x, next.z, 0.48)) bot.position.copy(next);
      else {
        const turn=new THREE.Vector3(-toward.z,0,toward.x).multiplyScalar(delta*2.8*bot.strafe);
        if(this.isWalkable(bot.position.x+turn.x,bot.position.z+turn.z,.48))bot.position.add(turn);
        else bot.strafe*=-1;
      }
      bot.group.position.copy(bot.position);
      bot.group.rotation.y = Math.atan2(-toward.x, -toward.z);
      this.soldierLibrary.animate(bot.group, delta, previous.multiplyScalar(-1).add(bot.position));
      bot.cooldown -= delta;
      if (bot.cooldown <= 0 && distance < 29) {
        bot.cooldown = randomBetween(1.45, 2.65);
        const chance = clamp(0.72 - distance * 0.012, 0.25, 0.68);
        const start = bot.position.clone().add(new THREE.Vector3(0.2, 1.05, -0.85).applyAxisAngle(new THREE.Vector3(0, 1, 0), bot.group.rotation.y));
        const target = playerCenter.clone().add(new THREE.Vector3(0, 1.25, 0));
        const ray = target.sub(start).normalize();
        this.tempRay.set(start, ray);
        const obstacle = this.tempRay.intersectObjects(this.combatSolids(), false)[0];
        if (obstacle && obstacle.distance < distance - 1.2) return;
        if (Math.random() < chance) this.damagePlayer(10);
        this.addTracer(start, ray, Math.min(28, distance), 0x8bc6ca, 0.11);
      }
    });
  }

  private damagePlayer(amount: number) {
    if (this.mode !== "playing") return;
    const absorbed=Math.min(this.armor,amount);
    this.armor-=absorbed;
    this.health = Math.max(0, this.health - (amount-absorbed));
    this.lastDamageAt=performance.now();
    $("#damage-vignette").classList.add("show");
    window.setTimeout(() => $("#damage-vignette").classList.remove("show"), 180);
    this.playTone(72, 0.12, "triangle", 0.035);
    if (this.health === 0) {
      this.deaths += 1;
      this.health = 100;this.armor=50;this.currentAmmo().clip=this.currentWeapon().magazine;
      this.reloadTimer = 0;
      this.kit?.finishReload();
      const spawn=chooseSpawn(this.activeMapId,this.bots.filter(b=>b.alive).map(b=>b.position.toArray()));this.player.set(spawn[0],0,spawn[1]);
      this.camera.position.set(this.player.x, this.cameraBaseY, this.player.z);
      if(this.activeMapId!=="depot")this.yaw=Math.atan2(this.player.x,this.player.z);
      this.spawnFeed("ROGUE", "YOU", "DOWNED");
      this.showMidMessage("REDEPLOYING");
    }
    this.refreshHUD();
  }

  private movePlayer(delta: number) {
    if (this.mode !== "playing") return;
    const xAxis = (this.keys.has("keyd") ? 1 : 0) - (this.keys.has("keya") ? 1 : 0);
    const zAxis = (this.keys.has("keys") ? 1 : 0) - (this.keys.has("keyw") ? 1 : 0);
    this.tempForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.tempRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = this.wishMove.set(0,0,0).addScaledVector(this.tempRight, xAxis).addScaledVector(this.tempForward, -zAxis);
    if (wish.lengthSq() > 0) wish.normalize();
    const sprint = this.keys.has("shiftleft") || this.keys.has("shiftright");
    const speed = sprint ? 9.4 : 6.1;
    const step = wish.multiplyScalar(speed * delta);
    const nextX = this.player.x + step.x;
    const nextZ = this.player.z + step.z;
    if (this.isWalkable(nextX, this.player.z, 0.38)) this.player.x = nextX;
    if (this.isWalkable(this.player.x, nextZ, 0.38)) this.player.z = nextZ;
    if (this.keys.has("space") && this.grounded) {
      this.verticalVelocity = 6.8;
      this.grounded = false;
      this.playTone(250, 0.08, "sine", 0.02);
    }
    this.verticalVelocity -= 18 * delta;
    this.cameraBaseY += this.verticalVelocity * delta;
    if (this.cameraBaseY <= 1.64) {
      this.cameraBaseY = 1.64;
      this.verticalVelocity = 0;
      this.grounded = true;
    }
    this.bobPhase += delta * (wish.lengthSq() > 0 ? (sprint ? 14 : 9) : 2.2);
    const bob = wish.lengthSq() > 0 ? Math.sin(this.bobPhase) * (sprint ? 0.045 : 0.022) : 0;
    this.camera.position.set(this.player.x, this.cameraBaseY + bob, this.player.z);
    this.player.y=this.cameraBaseY-1.64;
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    const aiming = this.ads && this.reloadTimer <= 0;
    const targetFov = aiming ? 61 : 76;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, delta * 9);
    this.camera.updateProjectionMatrix();
    this.kit?.setAim(aiming);
    const isTT33 = this.currentWeaponId() === "tt33";
    const sight = this.kit?.aimPoint();
    const walking = wish.lengthSq() > 0;
    const sway = walking ? Math.sin(this.bobPhase) * .018 : 0;
    const targetX = isTT33 ? 0 : aiming ? -(sight?.x ?? 0) : .065 + sway;
    const targetY = isTT33 ? 0 : aiming ? -(sight?.y ?? .055) : -.09;
    const bobAmount = aiming ? 0 : Math.abs(Math.cos(this.bobPhase)) * (walking ? .014 : .003);
    const smoothing = 1 - Math.exp(-delta * 16);
    this.gun.position.x = THREE.MathUtils.lerp(this.gun.position.x, targetX, smoothing);
    this.gun.position.y = THREE.MathUtils.lerp(this.gun.position.y, targetY + bobAmount, smoothing);
    this.gun.position.z = isTT33 ? 0 : -.24 + this.weaponKick * .38;
    this.gun.rotation.set(this.lookSway.x + (isTT33 ? 0 : this.weaponKick), this.lookSway.y, this.lookSway.y * .45);
    this.weaponKick *= Math.exp(-delta * 20);
    this.lookSway.multiplyScalar(Math.exp(-delta * (aiming ? 16 : 9)));
    this.kit?.update(delta);
    for(const sound of this.kit?.takeSounds() ?? [])this.playKitSound(sound,.4);
    if (this.kit && this.muzzle?.visible) {
      this.kit.muzzlePoint(this.muzzle.position);
      this.muzzleLight?.position.copy(this.muzzle.position);
    }
  }

  private worldScene(){return this.rangeActive&&this.range?this.range.scene:this.combatEnvironment?.scene??this.scene;}
  private combatSolids(){return this.combatEnvironment?.solids??this.solids;}
  private isWalkable(x: number, z: number, radius: number) { return this.rangeActive&&this.range ? !this.range.blocked(x,z,radius) : !blocked(x,z,radius,this.activeMapId); }

  private addTracer(origin: THREE.Vector3, direction: THREE.Vector3, distance: number, color: number, opacity = 0.86) {
    const end = origin.clone().addScaledVector(direction, distance);
    const geometry = new THREE.BufferGeometry().setFromPoints([origin, end]);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const line = new THREE.Line(geometry, material);
    const world=this.worldScene();world.add(line);
    window.setTimeout(() => {
      world.remove(line);
      geometry.dispose();
      material.dispose();
    }, 95);
  }

  private handlePacket(packet: Packet) {
    if(this.training || this.mode === "lobby")return;
    if(packet.type === "welcome"){
      const spawn=packet.spawn as number[];if(spawn)this.player.set(spawn[0],spawn[1],spawn[2]);
      if(this.activeMapId!=="depot")this.yaw=Math.atan2(this.player.x,this.player.z);
      this.clockLeft=Math.max(0,(Number(packet.ends)-Date.now())/1000);
      ($("#room-code") as HTMLInputElement).value=String(packet.room);
      this.toast("ROOM " + String(packet.room) + " / SHARE THIS ROOM CODE");
    }
    if((packet.type === "welcome" || packet.type === "players") && Array.isArray(packet.players)){
      this.updateRemotes(packet.players as Packet[]);
      const count=packet.players.length;
      $("#room-status").textContent=`${mapName(this.activeMapId)} · ROOM ${($("#room-code") as HTMLInputElement).value} · ${count}/8 PLAYERS · ${count===1?"WAITING FOR FRIENDS — SHARE THIS CODE":"LIVE MULTIPLAYER"}`;
      const self=(packet.players as Packet[]).find(p=>p.id===this.network.id);
      if(self){this.kills=Number(self.kills);this.deaths=Number(self.deaths);this.health=Number(self.hp);this.armor=Number(self.armor??50);this.refreshHUD();}
      if(packet.ends)this.clockLeft=Math.max(0,(Number(packet.ends)-Date.now())/1000);
    }
    if(packet.type === "shot" && packet.id !== this.network.id){
      const remote = this.remotes.get(String(packet.id));
      if (remote) {
        if (isWeaponId(packet.weapon)&&this.kit?.ready(packet.weapon)) this.soldierLibrary.equip(remote.group,packet.weapon);
        this.soldierLibrary.fire(remote.group);
      }
      const p=packet.origin as number[];
      const directions=Array.isArray(packet.directions)?packet.directions as number[][]:[packet.direction as number[]];
      const distances=Array.isArray(packet.distances)?packet.distances as number[]:[Number(packet.distance)];
      directions.slice(0,4).forEach((d,index)=>this.addTracer(new THREE.Vector3(...p),new THREE.Vector3(...d),distances[index]||35,0xeaa86f,.42));
    }
    if(packet.type === "hit"){
      this.playKitSound("Hit", .18);
      $("#hit-marker").classList.add("show");
      window.setTimeout(()=>$("#hit-marker").classList.remove("show"),130);
    }
    if(packet.type === "damage"){
      this.health=Number(packet.hp);this.armor=Number(packet.armor??this.armor);this.lastDamageAt=performance.now();this.refreshHUD();
      $("#damage-vignette").classList.add("show");
      window.setTimeout(()=>$("#damage-vignette").classList.remove("show"),180);
    }
    if(packet.type === "respawn"){
      const p=packet.position as number[];this.player.set(p[0],p[1],p[2]);this.health=100;this.armor=50;this.currentAmmo().clip=this.currentWeapon().magazine;this.reloadTimer=0;
      this.kit?.finishReload();
      if(this.activeMapId!=="depot")this.yaw=Math.atan2(this.player.x,this.player.z);
      this.showMidMessage("REDEPLOYING");this.refreshHUD();
    }
    if(packet.type === "elimination")this.spawnFeed(String(packet.killer),String(packet.victim),"ELIMINATION");
    if(packet.type === "matchEnd"){this.toast("WINNER / "+String(packet.winner));this.finishMatch(false);}
    if(packet.type === "error"){this.returnToLobby();this.toast(String(packet.message));}
    if(packet.type === "left"){
      const remote=this.remotes.get(String(packet.id));if(remote)remote.group.removeFromParent();
      this.remotes.delete(String(packet.id));this.paintLeaderboard();
    }
  }

  private updateRemotes(players: Packet[]) {
    const seen = new Set<string>();
    players.forEach((packet) => {
      const id = String(packet.id || "");
      if (!id || id === this.network.id) return;
      seen.add(id);
      const pos = Array.isArray(packet.position) ? packet.position as number[] : [0, 0, 0];
      let remote = this.remotes.get(id);
      if (!remote) {
        const model = this.makeSoldier(String(packet.name || "PILOT"));
        this.soldierLibrary.attach(model.group);
        this.worldScene().add(model.group);
        remote = { group: model.group, target: new THREE.Vector3(), yaw: 0, name: String(packet.name || "PILOT"), kills: 0, hp: 100 };
        this.remotes.set(id, remote);
      }
      const remoteWeapon=isWeaponId(packet.weapon)?packet.weapon:'rifle';
      if(this.kit?.ready(remoteWeapon))this.soldierLibrary.equip(remote.group,remoteWeapon);
      else void this.kit?.prepare(remoteWeapon).catch(error=>console.error(error));
      remote.target.set(Number(pos[0]) || 0, Number(pos[1]) || 0, Number(pos[2]) || 0);
      remote.yaw = Number(packet.yaw) || 0;
      remote.name = String(packet.name || remote.name);
      remote.kills = Number(packet.kills) || 0;
      remote.hp = Number(packet.hp) || 100;
    });
    for (const [id, remote] of this.remotes) {
      if (!seen.has(id)) {
        remote.group.removeFromParent();
        this.remotes.delete(id);
      }
    }
    this.paintLeaderboard();
  }

  private updateRemoteMeshes(delta: number) {
    this.remotes.forEach((remote) => {
      const previous=remote.group.position.clone();
      remote.group.position.lerp(remote.target, Math.min(1, delta * 14));
      remote.group.rotation.y = remote.yaw;
      this.soldierLibrary.animate(remote.group, delta, previous.multiplyScalar(-1).add(remote.group.position));
    });
  }

  private setNetworkStatus(online: boolean) {
    $("#network-state").textContent = this.training ? "INSTANT / BOTS" : online ? "MULTIPLAYER" : "DISCONNECTED";
    if(!online&&!this.training&&this.mode!=="lobby"){
      $("#room-status").textContent="DISCONNECTED · RETURN TO LOBBY TO REJOIN";
      this.toast("RELAY DISCONNECTED / RETURN TO LOBBY TO REJOIN");
    }
    $("#menu-server").textContent=online?"MULTIPLAYER CONNECTED":"READY TO PLAY";
  }

  private showMidMessage(message: string) {
    const element = $("#mid-message");
    element.textContent = message;
    element.classList.remove("show");
    void element.offsetWidth;
    element.classList.add("show");
    window.setTimeout(() => element.classList.remove("show"), 1300);
  }

  private spawnFeed(killer: string, victim: string, detail: string) {
    const feed = $("#kill-feed");
    const row = document.createElement("div");
    row.className = "feed-row";
    row.innerHTML = '<span class="feed-killer"></span><i>✕</i><span class="feed-victim"></span><small></small>';
    row.querySelector(".feed-killer")!.textContent = killer;
    row.querySelector(".feed-victim")!.textContent = victim;
    row.querySelector("small")!.textContent = detail;
    feed.prepend(row);
    while (feed.children.length > 4) feed.lastElementChild?.remove();
    window.setTimeout(() => row.remove(), 4300);
  }

  private toast(message: string) {
    const element = $("#toast");
    element.textContent = message;
    element.classList.add("visible");
    window.setTimeout(() => element.classList.remove("visible"), 2300);
  }

  private refreshHUD() {
    $("#score-value").textContent = String(this.kills).padStart(2, "0");
    $("#armor-value").textContent = String(Math.ceil(this.armor));
    $("#armor-bar").style.width = this.armor + "%";
    $("#health-value").textContent = String(Math.ceil(this.health));
    $("#health-bar").style.width = this.health + "%";
    $("#health-bar").classList.toggle("critical", this.health < 34);
    const ammo=this.currentAmmo(),spec=this.currentWeapon();
    $("#ammo-value").textContent = String(ammo.clip);
    $("#reserve-value").textContent = "∞";
    $("#ammo-value").classList.toggle("empty", ammo.clip <= Math.min(5,spec.magazine/4));
    $("#weapon-hud-name").textContent=`${spec.name} ／ ${spec.automatic?"FULL AUTO":"SEMI AUTO"}`;
    $("#hud-primary-name").textContent=WEAPONS[this.selectedPrimary].name.toUpperCase();
    $("#hud-secondary-name").textContent=WEAPONS[this.selectedSecondary].name.toUpperCase();
    $("#hud-primary-slot").classList.toggle("active",this.activeSlot==="primary");
    $("#hud-secondary-slot").classList.toggle("active",this.activeSlot==="secondary");
  }

  private paintLeaderboard() {
    const rows = [{ name: $(".operator-tag b").textContent || "ARCTIC-01", kills: this.kills, self: true }];
    this.remotes.forEach((remote) => rows.push({ name: remote.name, kills: remote.kills, self: false }));
    if (this.training) this.bots.forEach((bot) => rows.push({ name: bot.name, kills: 0, self: false }));
    rows.sort((first, second) => second.kills - first.kills);
    const container = $("#scoreboard-rows");
    container.innerHTML = "";
    rows.slice(0, 7).forEach((row, index) => {
      const line = document.createElement("div");
      line.className = "scoreboard-row" + (row.self ? " you" : "");
      line.innerHTML = '<span class="board-rank"></span><span class="board-name"></span><b></b>';
      line.querySelector(".board-rank")!.textContent = String(index + 1).padStart(2, "0");
      line.querySelector(".board-name")!.textContent = row.name;
      line.querySelector("b")!.textContent = String(row.kills).padStart(2, "0");
      container.appendChild(line);
    });
  }

  private finishMatch(won: boolean) {
    if(this.matchOver)return;this.matchOver=true;this.fireHeld=false;
    this.resultTimer=window.setTimeout(()=>{
      this.pause();$("#pause-screen").classList.add("hidden");
      $("#result-title").textContent=won?"VICTORY":"MATCH COMPLETE";
      $("#result-stats").textContent=this.kills+" ELIMINATIONS · "+this.deaths+" DEATHS · K/D "+(this.kills/Math.max(1,this.deaths)).toFixed(2);
      $("#results").classList.remove("hidden");
    },800);
  }

  private applyQuality() {
    const quality=($("#quality") as HTMLSelectElement).value;
    this.adaptiveScale=quality==="low"?1:quality==="high"?Math.min(devicePixelRatio,2):Math.min(devicePixelRatio,1.5);
    this.renderer.setPixelRatio(this.adaptiveScale);
    this.renderer.shadowMap.enabled=quality!=="low";this.renderer.shadowMap.needsUpdate=true;
    if(this.particles)this.particles.visible=quality!=="low";
  }

  private async loadKitAudio(context: AudioContext) {
    if (this.kitAudio.size === 8) return;
    await Promise.allSettled(["Fire_Base", "Reload", "Hit", "TT33_Fire", "TT33_Mag_Out", "TT33_Mag_In", "TT33_Slide_Back", "TT33_Slide_Forward"].map(async name => {
      if (this.kitAudio.has(name)) return;
      const response = await fetch(name.startsWith("TT33_") ? `/assets/tt33/${name}.wav` : `/assets/m8/${name}.mp3`);
      if (response.ok) this.kitAudio.set(name, await context.decodeAudioData(await response.arrayBuffer()));
    }));
  }

  private playKitSound(name: string, volume: number, rate = 1) {
    const buffer = this.kitAudio.get(name);
    if (!this.audio || !buffer || $("#sound-toggle").classList.contains("sound-off")) return false;
    const source = this.audio.createBufferSource();
    const gain = this.audio.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain).connect(this.audio.destination);
    source.start();
    return true;
  }

  private playTone(frequency: number, duration: number, type: OscillatorType, volume: number) {
    if (!this.audio || $("#sound-toggle").classList.contains("sound-off")) return;
    try {
      const oscillator = this.audio.createOscillator();
      const gain = this.audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, this.audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.audio.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(this.audio.destination);
      oscillator.start();
      oscillator.stop(this.audio.currentTime + duration);
    } catch {
      // Audio is an enhancement; the match remains playable if the browser blocks it.
    }
  }

  private resize() {
    this.viewCamera.aspect = window.innerWidth / window.innerHeight;this.viewCamera.updateProjectionMatrix();
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.applyQuality();
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    const now=performance.now();const elapsed=(now-this.lastFrame)/1000;this.lastFrame=now;this.elapsedTime+=elapsed;
    const delta = Math.min(elapsed, 0.045);
    if(document.hidden)return;
    this.gun.visible=this.mode!=="lobby";
    this.frames += 1;
    this.fpsTimer += elapsed;
    if (this.fpsTimer > 0.5) {
      $("#fps-readout").textContent = String(Math.max(0,Math.round(this.frames / this.fpsTimer))) + " FPS";
      if(this.frames/this.fpsTimer<44)this.slowFrames++;else this.slowFrames=0;
      if(this.slowFrames>=4 && ($("#quality") as HTMLSelectElement).value==="auto"){
        this.adaptiveScale=Math.max(.75,this.adaptiveScale-.15);this.renderer.setPixelRatio(this.adaptiveScale);this.slowFrames=0;
      }
      this.frames=0;this.fpsTimer = 0;
    }
    if (this.particles && this.snowPositions) {
      for (let index = 0; index < this.snowPositions.length; index += 3) {
        this.snowPositions[index + 1] -= delta * 1.9;
        this.snowPositions[index] += Math.sin((index + this.elapsedTime * 100) * 0.004) * delta * 0.12;
        if (this.snowPositions[index + 1] < 0) this.snowPositions[index + 1] = 25;
      }
      (this.particles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    if (this.mode === "playing" && !this.matchOver && document.pointerLockElement===this.canvas) {
      this.movePlayer(delta);
      if(!this.rangeActive)this.updateRadar(delta);
      if(!this.rangeActive)this.updateBots(delta);
      this.updateRemoteMeshes(delta);
      this.fireTimer = Math.max(0, this.fireTimer - delta);
      if (this.fireHeld && this.currentWeapon().automatic && this.fireTimer <= 0 && this.reloadTimer <= 0) this.shoot();
      if (this.reloadTimer > 0) {
        this.reloadTimer -= delta;
        if (this.reloadTimer <= 0) this.finishReload();
      }
      if (this.killedPulse > 0) this.killedPulse -= delta;
      if(!this.rangeActive)this.clockLeft -= delta;
      this.networkTimer += delta;
      if (this.networkTimer >= 0.08) {
        this.networkTimer = 0;
        if (!this.training) this.network.send({ type: "state", position: [this.player.x, this.cameraBaseY-1.64, this.player.z], yaw: this.yaw, ads:this.ads, moving:this.wishMove.lengthSq()>0, sprinting:this.keys.has("shift") });
      }
      const seconds = Math.max(0, Math.ceil(this.clockLeft));
      $("#match-clock").textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
      if (this.clockLeft <= 0 && this.training && !this.rangeActive) this.finishMatch(false);
      if(this.training && this.health<100 && performance.now()-this.lastDamageAt>4500){this.health=Math.min(100,this.health+delta*12);this.refreshHUD();}
    }
    if(import.meta.env.DEV)this.canvas.dataset.metrics=JSON.stringify({mode:this.mode,position:this.player.toArray(),calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,scale:this.adaptiveScale});
    this.renderer.info.reset();
    this.renderer.clear();
    if(this.mode==="lobby"){
      this.camera.position.set(23,14,28);this.camera.lookAt(0,1,0);
      this.renderer.render(this.scene,this.camera);
    }else{
      this.renderer.render(this.worldScene(),this.camera);
      this.renderer.clearDepth();
      this.renderer.render(this.viewScene,this.viewCamera);
    }
  };
}

const game = new FrostlineGame();
if(import.meta.env.DEV)(window as unknown as {__fps:FrostlineGame}).__fps=game;

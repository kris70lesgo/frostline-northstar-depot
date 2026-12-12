import {WebSocketServer,WebSocket} from 'ws';
import type {Server} from 'node:http';
import {blocked,MAPS,wallDistance,isMapId,chooseSpawn,type MapId} from '../src/map.ts';
import {isWeaponId,weaponSpec,type WeaponId} from '../src/weapons.ts';
type Player={id:string;name:string;position:number[];yaw:number;hp:number;armor:number;kills:number;deaths:number;lastShot:number;lastMove:number;primary:WeaponId;secondary:WeaponId;weapon:WeaponId;ammo:Record<string,number>;reserve:Record<string,number>;reloadAt:number;reloadWeapon?:WeaponId;ads:boolean;moving:boolean;sprinting:boolean;socket:WebSocket;room:string};
type Room={players:Map<string,Player>;ends:number;finished:boolean;map:MapId};
export function attachArena(server:Server){
 const wss=new WebSocketServer({server,path:'/api/arena',maxPayload:2048});const rooms=new Map<string,Room>();
 const send=(p:Player|WebSocket,data:unknown)=>{const ws=p instanceof WebSocket?p:p.socket;if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data));};
 const snapshot=(room:Room)=>Array.from(room.players.values(),p=>({id:p.id,name:p.name,position:p.position,yaw:p.yaw,hp:p.hp,armor:p.armor,kills:p.kills,deaths:p.deaths,weapon:p.weapon}));
 const broadcast=(room:Room,data:unknown)=>room.players.forEach(p=>send(p,data));
 wss.on('connection',(socket,request)=>{
  const requestOrigin=request.headers.origin;
  if(requestOrigin && new URL(requestOrigin).host!==request.headers.host){socket.close(1008,'Origin mismatch');return;}
  let current:Player|undefined;let messages=0;let bucket=Date.now();
  const joinTimeout=setTimeout(()=>{if(!current)socket.close(1008,'Join required');},8000);
  socket.on('message',data=>{
   if(Date.now()-bucket>1000){bucket=Date.now();messages=0;}if(++messages>60)return;
   let m:any;try{m=JSON.parse(String(data));}catch{return;}if(!m||typeof m!=='object')return;
   if(m.type==='join'&&!current){
    clearTimeout(joinTimeout);const map=isMapId(m.map)?m.map:'depot';const requestedCode=String(m.room||'PUBLIC').replace(/[^A-Z0-9]/gi,'').slice(0,12).toUpperCase()||'PUBLIC';const code=map+':'+requestedCode;
    let room=rooms.get(code);if(!room){room={players:new Map(),ends:Date.now()+480000,finished:false,map};rooms.set(code,room);}
    if(room.players.size>=8){send(socket,{type:'error',message:'Room full. Try a different room code.'});return;}
    const spawn=map==='depot'?MAPS.depot.spawns[room.players.size%MAPS.depot.spawns.length]:chooseSpawn(map,Array.from(room.players.values(),p=>p.position));
    const primary=isWeaponId(m.primary)&&weaponSpec(m.primary).slot==='primary'?m.primary:'rifle';
    const secondary=isWeaponId(m.secondary)&&weaponSpec(m.secondary).slot==='secondary'?m.secondary:'pistol';
    current={id:crypto.randomUUID().slice(0,8),name:String(m.name||'PILOT').replace(/[^a-z0-9 _-]/gi,'').slice(0,16)||'PILOT',position:[spawn[0],0,spawn[1]],yaw:0,hp:100,armor:50,kills:0,deaths:0,lastShot:0,lastMove:Date.now(),primary,secondary,weapon:primary,ammo:{[primary]:weaponSpec(primary).magazine,[secondary]:weaponSpec(secondary).magazine},reserve:{[primary]:weaponSpec(primary).reserve,[secondary]:weaponSpec(secondary).reserve},reloadAt:0,ads:false,moving:false,sprinting:false,socket,room:code};
    room.players.set(current.id,current);send(current,{type:'welcome',id:current.id,spawn:current.position,players:snapshot(room),ends:room.ends,room:requestedCode,map:room.map});return;
   }
   if(!current)return;const p=current,room=rooms.get(p.room)!;if(room.finished)return;
   const now=Date.now();
   if(p.reloadAt&&now>=p.reloadAt){if(p.reloadWeapon){const spec=weaponSpec(p.reloadWeapon);p.ammo[p.reloadWeapon]=spec.magazine;}p.reloadAt=0;p.reloadWeapon=undefined;}
   if(m.type==='state'&&Array.isArray(m.position)&&m.position.length===3&&m.position.every(Number.isFinite)){
    const [x,y,z]=m.position;const elapsed=Math.min(.3,(now-p.lastMove)/1000);p.lastMove=now;
    if(!blocked(x,z,.4,room.map)&&Math.hypot(x-p.position[0],z-p.position[2])<=12*elapsed+.8){p.position=[x,Math.max(0,Math.min(3,y)),z];}
    if(Number.isFinite(m.yaw))p.yaw=m.yaw;if(typeof m.ads==='boolean')p.ads=m.ads;if(typeof m.moving==='boolean')p.moving=m.moving;if(typeof m.sprinting==='boolean')p.sprinting=m.sprinting;return;
   }
   if(m.type==='switch'&&isWeaponId(m.weapon)&&(m.weapon===p.primary||m.weapon===p.secondary)){p.weapon=m.weapon;p.reloadAt=0;p.reloadWeapon=undefined;return;}
   if(m.type==='reload'&&m.weapon===p.weapon){const spec=weaponSpec(p.weapon);if(!p.reloadAt&&(p.ammo[p.weapon]||0)<spec.magazine){p.reloadAt=now+spec.reload*1000;p.reloadWeapon=p.weapon;}return;}
   if(m.type==='fire'&&m.weapon===p.weapon&&Array.isArray(m.directions)&&Array.isArray(m.aim)&&m.aim.length===3&&m.aim.every(Number.isFinite)){
    const spec=weaponSpec(p.weapon),directions=m.directions as unknown[];
    if(directions.length!==spec.pellets||directions.length>12||now-p.lastShot<60000/spec.rpm*.85||(p.ammo[p.weapon]||0)<=0||p.reloadAt)return;
    const aimLength=Math.hypot(...m.aim);if(aimLength<.9||aimLength>1.1)return;const aim=(m.aim as number[]).map((v:number)=>v/aimLength);
    const rays:number[][]=[];
    const spread=spec.spread*(p.ads?.42:1)*(p.moving?p.sprinting?1.55:1.28:1),minimumDot=Math.cos(spread*1.08);
    for(const value of directions){if(!Array.isArray(value)||value.length!==3||!value.every(Number.isFinite))return;const length=Math.hypot(...value);if(length<.9||length>1.1)return;const ray=value.map((v:number)=>v/length);if(ray.reduce((sum,v,index)=>sum+v*aim[index],0)<minimumDot)return;rays.push(ray);}
    p.lastShot=now;p.ammo[p.weapon]--;const origin=[p.position[0],p.position[1]+1.64,p.position[2]],distances:number[]=[],damageByTarget=new Map<Player,{damage:number;headshot:boolean}>();
    for(const ray of rays){let distance=Math.min(spec.range,wallDistance(origin,ray,spec.range,room.map)),target:Player|undefined,headshot=false;
     for(const other of room.players.values()){
      if(other===p)continue;
      for(const [height,radius] of [[1.8,.3],[1.12,.52],[.5,.4]]){
       const v=[other.position[0]-origin[0],other.position[1]+height-origin[1],other.position[2]-origin[2]];
       const along=v.reduce((s,a,i)=>s+a*ray[i],0),perpendicular=v.reduce((s,a,i)=>s+(a-along*ray[i])**2,0);
       if(along>0&&along<distance&&perpendicular<radius*radius){distance=along;target=other;headshot=height>1.7;}
      }
     }
     distances.push(distance);
     if(target){const previous=damageByTarget.get(target)||{damage:0,headshot:false};previous.damage+=spec.damage*(headshot?spec.headMultiplier:1);previous.headshot||=headshot;damageByTarget.set(target,previous);}
    }
    broadcast(room,{type:'shot',id:p.id,weapon:p.weapon,origin,directions:rays,distances});
    if(damageByTarget.size)send(p,{type:'hit'});
    for(const [target,hit] of damageByTarget){
      const totalDamage=Math.min(100,hit.damage),absorbed=Math.min(target.armor,totalDamage);
      target.armor-=absorbed;target.hp=Math.max(0,target.hp-(totalDamage-absorbed));
      if(target.hp===0){p.kills++;target.deaths++;const spawn=chooseSpawn(room.map,Array.from(room.players.values()).filter(p=>p!==target).map(p=>p.position));target.position=[spawn[0],0,spawn[1]];target.hp=100;target.armor=50;target.ammo={[target.primary]:weaponSpec(target.primary).magazine,[target.secondary]:weaponSpec(target.secondary).magazine};target.reloadAt=0;target.reloadWeapon=undefined;send(target,{type:'respawn',position:target.position,from:p.name});broadcast(room,{type:'elimination',killerId:p.id,victimId:target.id,killer:p.name,victim:target.name});}
      else send(target,{type:'damage',hp:target.hp,armor:target.armor,from:p.name});
    }
    if(p.kills>=20){room.finished=true;broadcast(room,{type:'matchEnd',winner:p.name,players:snapshot(room)});}
   }
  });
  socket.on('close',()=>{clearTimeout(joinTimeout);if(!current)return;const room=rooms.get(current.room);if(!room)return;room.players.delete(current.id);broadcast(room,{type:'left',id:current.id});if(!room.players.size)rooms.delete(current.room);});
 });
 const tick=setInterval(()=>{for(const room of rooms.values()){
   if(!room.finished&&Date.now()>=room.ends){room.finished=true;broadcast(room,{type:'matchEnd',winner:snapshot(room).sort((a,b)=>b.kills-a.kills)[0]?.name||'NONE',players:snapshot(room)});}
   broadcast(room,{type:'players',players:snapshot(room),ends:room.ends,map:room.map});
 }},66);tick.unref();
 server.on('close',()=>{clearInterval(tick);wss.close();});
 return wss;
}

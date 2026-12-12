import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {WebSocket} from 'ws';
import {attachArena} from '../server/arena';
import {blocked,type MapId} from '../src/map';
const server=createServer();attachArena(server);await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));
const address=server.address() as {port:number};
const endpoint=process.env.ARENA_URL||`ws://127.0.0.1:${address.port}/api/arena`,sockets:WebSocket[]=[];
const room=Date.now().toString(36).toUpperCase();const delay=(ms:number)=>new Promise(r=>setTimeout(r,ms));
async function join(map:MapId){
 const socket=new WebSocket(endpoint);sockets.push(socket);const packets:any[]=[];
 socket.on('message',d=>packets.push(JSON.parse(String(d))));
 await new Promise<void>((r,reject)=>{socket.once('error',reject);socket.once('open',()=>{socket.send(JSON.stringify({type:'join',map,room,name:map}));r();});});
 for(let n=0;n<150&&!packets.some(p=>p.type==='welcome');n++)await delay(100);
 const welcome=packets.find(p=>p.type==='welcome');assert.ok(welcome,'Welcome');assert.equal(welcome.map,map);assert.equal(welcome.room,room);
 assert.equal(blocked(welcome.spawn[0],welcome.spawn[2],.4,map),false);return {socket,packets,welcome};
}
try{
 const a=await join('scifi'),b=await join('scifi'),c=await join('town'),d=await join('town');
 assert.equal(b.welcome.players.length,2);assert.equal(c.welcome.players.length,1);assert.equal(d.welcome.players.length,2);
 await delay(200);
 for(const client of [a,b,c,d])assert.ok(client.packets.filter(p=>p.type==='players').at(-1)?.players.length===2,'Map rooms isolated');
 a.socket.send(JSON.stringify({type:'state',position:[0,0,0],yaw:1}));
 for(let n=0;n<50;n++){const latest=b.packets.filter(p=>p.type==='players').at(-1)?.players.find((p:any)=>p.id===a.welcome.id);if(latest?.yaw===1)break;await delay(100);}
 const snapshot=b.packets.filter(p=>p.type==='players').at(-1).players.find((p:any)=>p.id===a.welcome.id);
 assert.deepEqual(snapshot.position,a.welcome.spawn,'Invalid teleport rejected');assert.equal(snapshot.yaw,1,'State relayed');
 console.log('PASS: two clients on each new map, map isolation, safe spawns, movement validation and state relay');
}finally{sockets.forEach(s=>s.close());await new Promise<void>(r=>server.close(()=>r()));}

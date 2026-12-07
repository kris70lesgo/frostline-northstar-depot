import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {WebSocket} from 'ws';
import {attachArena} from '../server/arena';
const server=createServer();attachArena(server);await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));
const address=server.address();if(!address||typeof address==='string')throw new Error('No server');
const clients:WebSocket[]=[];
const endpoint=process.env.ARENA_URL || `ws://127.0.0.1:${address.port}/api/arena`;
const roomPrefix=`CK${Date.now().toString(36)}`;
const delay=(ms:number)=>new Promise(r=>setTimeout(r,ms));
async function join(name:string,room:string,primary='rifle',secondary='pistol'){
 const socket=new WebSocket(endpoint,{handshakeTimeout:15000});clients.push(socket);const packets:any[]=[];
 socket.on('message',data=>packets.push(JSON.parse(String(data))));
 await new Promise<void>(r=>socket.once('open',()=>{socket.send(JSON.stringify({type:'join',name,room,primary,secondary}));r();}));
 for(let i=0;i<150&&!packets.some(p=>p.type==='welcome');i++)await delay(100);
 const welcome=packets.find(p=>p.type==='welcome');assert.ok(welcome,'Welcome received');return {socket,packets,welcome};
}
try{
 const a=await join('ALPHA',roomPrefix),b=await join('BRAVO',roomPrefix),c=await join('CHARLIE',roomPrefix),isolated=await join('DELTA',`${roomPrefix}X`);
 assert.equal(c.welcome.players.length,3);assert.equal(isolated.welcome.players.length,1);
 const aim=[48,-.52,0],aimLength=Math.hypot(...aim),normalizedAim=aim.map(v=>v/aimLength);
 a.socket.send(JSON.stringify({type:'fire',weapon:'pistol',aim:normalizedAim,directions:[normalizedAim]}));await delay(120);
 assert.ok(!c.packets.some(p=>p.type==='damage'),'A player cannot fire an unselected slot');
 // The diagonal to BRAVO crosses the central wall; it must never damage BRAVO.
 const diag=[48,-.52,-48],n=Math.hypot(...diag);
 a.socket.send(JSON.stringify({type:'fire',weapon:'rifle',aim:diag.map(v=>v/n),directions:[diag.map(v=>v/n)]}));await delay(120);
 assert.ok(!b.packets.some(p=>p.type==='damage'),'Cover blocks damage');
 // CHARLIE is in the same clear outer lane as ALPHA.
 const direction=[48,-.52,0],length=Math.hypot(...direction);
 for(let i=0;i<6;i++){a.socket.send(JSON.stringify({type:'fire',weapon:'rifle',aim:direction.map(v=>v/length),directions:[direction.map(v=>v/length)]}));await delay(120);}
 for(let i=0;i<50&&!c.packets.some(p=>p.type==='respawn');i++)await delay(100);
 assert.ok(c.packets.some(p=>p.type==='respawn'),'Lethal hit respawns victim');
 assert.equal(c.packets.filter(p=>p.type==='damage').length,5);
 assert.ok(a.packets.some(p=>p.type==='elimination'&&p.killerId===a.welcome.id),'Kill credited by ID');
 assert.ok(!isolated.packets.some(p=>p.type==='shot'),'Rooms isolated');
 a.socket.send('null');a.socket.send('{broken');await delay(50);
 assert.equal(a.socket.readyState,WebSocket.OPEN,'Malformed packets do not crash relay');
 console.log('PASS: room join, isolation, cover, hits, elimination, respawn, malformed packets');
}finally{clients.forEach(s=>s.close());await new Promise<void>(r=>server.close(()=>r()));}

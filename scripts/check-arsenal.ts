/** Check every loadout against the real authoritative relay, including reload gates. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { WebSocket } from 'ws';
import { attachArena } from '../server/arena';
import { WEAPON_LIST, WEAPONS, isWeaponId } from '../src/weapons';
const server = createServer();attachArena(server);
await new Promise<void>(resolve => server.listen(0,'127.0.0.1',resolve));
const port = (server.address() as {port:number}).port;
const endpoint = process.env.ARENA_URL || `ws://127.0.0.1:${port}/api/arena`;
const wait = (ms:number) => new Promise(resolve => setTimeout(resolve,ms));
const sockets: WebSocket[] = [];
async function until(predicate: () => boolean, message: string) {
  for (let i=0;i<100&&!predicate();i++) await wait(50);
  assert.ok(predicate(),message);
}
async function connect(room:string,primary:string,secondary:string) {
  const ws = new WebSocket(endpoint);sockets.push(ws);const packets: any[] = [];
  ws.on('message',data=>packets.push(JSON.parse(String(data))));
  await new Promise<void>((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  ws.send(JSON.stringify({type:'join',name:'ARSENAL CHECK',room,primary,secondary}));
  for(let i=0;i<100&&!packets.some(p=>p.type==='welcome');i++)await wait(50);
  assert.ok(packets.some(p=>p.type==='welcome'));return {ws,packets};
}
try {
  assert.equal(isWeaponId('__proto__'),false);assert.equal(isWeaponId('missing'),false);
  for (const id of ['ak','assault','smg','shotgun','psxPistol','revolver']) assert.equal(isWeaponId(id),false,`${id} removed`);
  assert.deepEqual(WEAPON_LIST.map(w=>w.id),['rifle','pistol','tt33']);
  for(const spec of WEAPON_LIST) {
    const room = `G${Date.now().toString(36)}`;
    const primary = spec.slot==='primary'?spec.id:'rifle';
    const secondary = spec.slot==='secondary'?spec.id:'pistol';
    const shooter = await connect(room,primary,secondary);
    const observer = await connect(room,'rifle','pistol');
    if(spec.slot==='secondary')shooter.ws.send(JSON.stringify({type:'switch',weapon:spec.id}));
    await until(() => observer.packets.some(p=>p.type==='players'&&p.players.some((p:any)=>p.id===shooter.packets[0].id&&p.weapon===spec.id)),`${spec.id} equipped`);
    const state = observer.packets.filter(p=>p.type==='players').at(-1);
    assert.equal(state.players.find((p:any)=>p.id===shooter.packets[0].id).weapon,spec.id);
    const fire = () => shooter.ws.send(JSON.stringify({type:'fire',weapon:spec.id,aim:[0,1,0],directions:Array.from({length:spec.pellets},()=>[0,1,0])}));
    fire();await until(()=>observer.packets.filter(p=>p.type==='shot').length===1,`${spec.id} shot broadcast`);
    assert.equal(observer.packets.filter(p=>p.type==='shot').length,1,`${spec.id} fires`);
    assert.equal(observer.packets.find(p=>p.type==='shot').directions.length,spec.pellets);
    shooter.ws.send(JSON.stringify({type:'reload',weapon:spec.id}));
    await wait(Math.max(70,60000/spec.rpm));fire();await wait(100);
    assert.equal(observer.packets.filter(p=>p.type==='shot').length,1,'Reload blocks firing');
    await wait(spec.reload*1000+100);fire();await until(()=>observer.packets.filter(p=>p.type==='shot').length===2,`${spec.id} shot after reload`);
    assert.equal(observer.packets.filter(p=>p.type==='shot').length,2,`${spec.id} fires after reload`);
    // A weapon outside the chosen loadout must never be accepted.
    shooter.ws.send(JSON.stringify({type:'switch',weapon:'ak'}));
    await wait(100);
    assert.equal(observer.packets.filter(p=>p.type==='players').at(-1).players.find((p:any)=>p.id===shooter.packets[0].id).weapon,spec.id);
    shooter.ws.close();observer.ws.close();
    console.log(`PASS ${spec.name}: equip, ${spec.pellets} pellet(s), reload gate, loadout validation`);
  }
  assert.equal(WEAPONS.rifle.magazine,30);assert.equal(WEAPONS.pistol.magazine,12);
} finally { sockets.forEach(ws=>ws.close());await new Promise<void>(resolve=>server.close(()=>resolve())); }

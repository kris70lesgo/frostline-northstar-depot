import {createServer} from 'node:http';
import {createServer as createViteServer} from 'vite';
import {attachArena} from './arena';
const vite=await createViteServer({server:{middlewareMode:true},appType:'spa'});
const server=createServer(vite.middlewares);attachArena(server);
server.listen(5173,'0.0.0.0',()=>console.log('FROSTLINE: http://localhost:5173 — Instant + Multiplayer'));

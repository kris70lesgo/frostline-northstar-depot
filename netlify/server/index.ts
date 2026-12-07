import {createServer} from 'node:http';
import type {Config} from '@netlify/server';
import {attachArena} from '../../server/arena.ts';

// Netlify serves built files from the CDN and routes /api/* here. Exporting a
// Node HTTP server preserves the WebSocket upgrade required by the live arena.
const server=createServer((request,response)=>{
  if(request.url==='/api/health'){
    response.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    response.end(JSON.stringify({status:'ok',service:'frostline-arena',realtime:'netlify-server'}));
    return;
  }
  response.writeHead(404,{'Content-Type':'application/json','Cache-Control':'no-store'});
  response.end(JSON.stringify({error:'Not found'}));
});
attachArena(server);
export default server;

export const config:Config={path:'/api/*',region:'fra',scale:{max:1}};

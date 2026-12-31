import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';import fs from 'node:fs/promises';import path from 'node:path';
import {handle} from '../src/worker.mjs';
const root=path.resolve(fileURLToPath(new URL('../public',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
const assets={async fetch(req){try{const url=new URL(req.url);const p=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!p.startsWith(root+path.sep))return new Response('Not found',{status:404});const body=await fs.readFile(p);return new Response(body,{headers:{'Content-Type':types[path.extname(p)]||'application/octet-stream'}});}catch{return new Response('Not found',{status:404});}}};
createServer(async(req,res)=>{try{const result=await handle(new Request('http://localhost'+req.url),{ASSETS:assets,AGMARKNET_API_KEY:process.env.AGMARKNET_API_KEY});res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));}catch{res.writeHead(500);res.end('Server error');}}).listen(Number(process.env.PORT||4173),'0.0.0.0',()=>console.log('Mandi Bhav India: http://localhost:'+ (process.env.PORT||4173)));

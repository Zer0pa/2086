// Node.js 24+. No package installation or external runtime services.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import media from './media.json' with { type: 'json' };
import { createReadStream, statSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleRoom } from '../lib/room-core.mjs';
import { openDatabase } from './storage.mjs';
const data=process.env.RIFT_DATA || join(homedir(),'.riftline');
mkdirSync(data,{recursive:true,mode:0o700});
const db=openDatabase(join(data,'rooms.sqlite'));
// Local integration checks can exercise the hashed deployment graph against
// the exact same SQLite room journal. Default development entry is unchanged.
const packaged=process.env.RIFT_BUILD==='1'
const root=fileURLToPath(new URL(packaged?'../dist/client/':'../public/',import.meta.url));
const shell=fileURLToPath(new URL('../worker/flight.html',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpeg':'image/jpeg','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.woff':'font/woff','.m4a':'audio/mp4','.mp4':'video/mp4','.m3u8':'application/vnd.apple.mpegurl','.vtt':'text/vtt; charset=utf-8','.ogg':'audio/ogg','.mp3':'audio/mpeg','.ico':'image/x-icon','.json':'application/json'};
const host=process.env.HOST||'127.0.0.1', port=Number(process.env.PORT||8080);
const server=createServer(async(req,res)=>{
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  const fail=(status,message)=>{res.writeHead(status,{'Content-Type':'text/plain'});res.end(message)};
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/api/rooms'){
      if(req.method!=='POST')return fail(405,'POST only');
      let bytes=0;
      const data=[];
      for await(const chunk of req){bytes+=chunk.length;if(bytes>48000)return fail(413,'Message too large');data.push(chunk)}
      const response=await handleRoom(new Request('http://localhost/api/rooms',{
        method:'POST',headers:{'Content-Type':req.headers['content-type']||''},body:Buffer.concat(data)
      }),db);
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return;
    }
    if(!['GET','HEAD'].includes(req.method))return fail(405,'GET only');
    const route=url.pathname==='/'?'/play.html':decodeURIComponent(url.pathname);
    if(!/^\/[A-Za-z0-9_. /-]+$/.test(route)||route.split('/').some(part=>part.startsWith('.')))return fail(404,'Not found');
    const path=packaged&&url.pathname==='/'?shell:join(root,route),type=mime[extname(path).toLowerCase()];
    const local=statSync(path,{throwIfNoEntry:false});
    // Only the 55 paths pinned to the v6.1 export can use the hosted copy.
    const item=!packaged && !local && Object.hasOwn(media,route) ? media[route] : null;
    if(!type||(!local?.isFile()&&!item))return fail(404,'Not found');
    const stat=local || {size:item.bytes};
    // The portable server also serves the optional cinematic. Some mobile
    // video players probe the movie with a short range request before play.
    const headers={'Content-Type':type,'Cache-Control':'no-cache','Content-Length':stat.size};
    let range;
    if(type==='video/mp4'||type==='audio/mp4'){
      headers['Accept-Ranges']='bytes';
      const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
      if(req.method==='GET'&&match&&(match[1]||match[2])){
        const start=match[1]?Number(match[1]):Math.max(0,stat.size-Number(match[2]));
        const end=match[1]&&match[2]?Math.min(Number(match[2]),stat.size-1):stat.size-1;
        if(start>end){
          res.writeHead(416,{'Content-Range':'bytes */'+stat.size});
          return res.end();
        }
        headers['Content-Length']=end-start+1;
        headers['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;
        range={start,end};
      }
    }
    if(item && req.method==='GET'){
      if(process.env.RIFT_OFFLINE==='1')return fail(503,'Optional media is offline');
      const suffix=route.startsWith('/cinema/reel/') ? '?cut=7' : '';
      let body;
      try{
        const upstream=await fetch('https://riftline-skirmish.architects629546.chatgpt.site'+route+suffix,
          {redirect:'error',signal:AbortSignal.timeout(20000)});
        if(!upstream.ok)return fail(502,'Optional media unavailable');
        body=Buffer.from(await upstream.arrayBuffer());
      }catch{return fail(502,'Optional media unavailable')}
      if(body.length!==item.bytes || createHash('sha256').update(body).digest('hex')!==item.sha256)
        return fail(502,'Unexpected media version');
      res.writeHead(range?206:200,headers);
      return res.end(range ? body.subarray(range.start,range.end+1) : body);
    }
    res.writeHead(range?206:200,headers);
    if(req.method==='HEAD')return res.end();
    createReadStream(path,range).on('error',()=>res.destroy()).pipe(res);
  }catch{if(!res.headersSent)return fail(500,'Room server error');res.destroy()}
});
server.listen(port,host,()=>console.log('2086 listening at http://'+host+':'+port+'/'));
for (const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>server.close(()=>{db.close();process.exit(0)}));

import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const PUBLIC=path.join(ROOT,'public');
const ORIGIN='https://d3m0q7z5oju837.cloudfront.net';
const PORT=Number(process.env.PORT||3000);
const inflight=new Map();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.avif':'image/avif','.png':'image/png','.jpg':'image/jpeg','.woff':'font/woff','.woff2':'font/woff2','.glb':'model/gltf-binary','.m4a':'audio/mp4','.webm':'video/webm','.mov':'video/quicktime','.wasm':'application/wasm'};
async function exists(f){try{return await fs.stat(f)}catch{return null}}
async function download(resource,destination){
 if(inflight.has(resource))return inflight.get(resource);
 const job=(async()=>{const r=await fetch(ORIGIN+resource,{signal:AbortSignal.timeout(90000)});if(!r.ok)throw new Error(`Upstream ${r.status}: ${resource}`);const bytes=Buffer.from(await r.arrayBuffer());await fs.mkdir(path.dirname(destination),{recursive:true});await fs.writeFile(destination+'.tmp',bytes);await fs.rename(destination+'.tmp',destination);console.log('Cached',resource,bytes.length);})();
 inflight.set(resource,job);try{await job}finally{inflight.delete(resource)}
}
async function serveFile(req,res,file){const stat=await fs.stat(file);const headers={'Content-Type':mime[path.extname(file)]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':file.endsWith('.html')?'no-cache':'public, max-age=86400'};let start=0,end=stat.size-1;
 if(req.headers.range){const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(match){start=match[1]?Number(match[1]):Math.max(0,stat.size-Number(match[2]));end=match[1]&&match[2]?Math.min(Number(match[2]),end):end;if(start>end||start>=stat.size){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});return res.end()}headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;res.writeHead(206,{...headers,'Content-Length':end-start+1});}else res.writeHead(200,{...headers,'Content-Length':stat.size})}
 else res.writeHead(200,{...headers,'Content-Length':stat.size});
 if(req.method==='HEAD')res.end();else createReadStream(file,{start,end}).pipe(res);
}
async function content(req,res){let body='';for await(const part of req){body+=part;if(body.length>2000000){res.writeHead(413);return res.end()}}
 let input;try{input=JSON.parse(body)}catch{res.writeHead(400);return res.end('Invalid JSON')}
 if(/\bmutation\b/i.test(input.query||'')){res.writeHead(403);return res.end('This local recreation exposes read-only content queries.')}
 const key=createHash('sha256').update(body).digest('hex');const cached=path.join(ROOT,'data','responses',key+'.json');
 if(await exists(cached))return serveFile(req,res,cached);
 try{const upstream=await fetch(ORIGIN+'/api/content',{method:'POST',headers:{'content-type':'application/json'},body,signal:AbortSignal.timeout(25000)});if(!upstream.ok)throw new Error('Content response '+upstream.status);const text=await upstream.text();JSON.parse(text);await fs.mkdir(path.dirname(cached),{recursive:true});await fs.writeFile(cached,text);await fs.writeFile(cached.replace('.json','.request.json'),body);res.writeHead(200,{'Content-Type':'application/json'});res.end(text)}catch(e){
 const fallback=/GetGiftFinderPage/.test(input.query||'')?'gift-finder.json':/GetGlobalSettings/.test(input.query||'')?'global.json':null;
 if(fallback)return serveFile(req,res,path.join(ROOT,'data',fallback));throw e;
 }
}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://local');const pathname=decodeURIComponent(url.pathname);
 if(pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({ok:true,application:'A Journey of Wonder',mode:'local frontend with cached public content'}))}
 if(pathname==='/api/content'&&req.method==='POST')return await content(req,res);
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end('Method not allowed')}
 if(pathname.startsWith('/api/optimized-image')){const r=await fetch(ORIGIN+url.pathname+url.search,{signal:AbortSignal.timeout(45000)});res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')||'image/webp'});return res.end(Buffer.from(await r.arrayBuffer()))}
 if(pathname.startsWith('/static/')||pathname.startsWith('/media/')){const f=path.resolve(PUBLIC,'.'+pathname);if(!f.startsWith(PUBLIC+path.sep)){res.writeHead(403);return res.end()};if(!await exists(f))await download(pathname,f);return await serveFile(req,res,f)}
 return await serveFile(req,res,path.join(PUBLIC,'index.html'));
 }catch(e){console.error(e.message);if(!res.headersSent)res.writeHead(502,{'Content-Type':'text/plain'});res.end('An original asset is temporarily unavailable. Please reload.')}});
server.listen(PORT,'0.0.0.0',()=>console.log(`A Journey of Wonder is running on port ${PORT}`));

const http = require('http');
const fs = require('fs');
const path = require('path');
const dns = require('dns').promises;
const net = require('net');
const { spawn } = require('child_process');
const crypto = require('crypto');
const root = __dirname, jobs = new Map();
const temp = path.join(root, '.downloads');
fs.mkdirSync(temp, {recursive:true});
const port = Number(process.env.PORT || 4173);
function send(res, code, obj) {
  res.writeHead(code, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
  res.end(JSON.stringify(obj));
}
function privateIP(ip) {
  if (net.isIP(ip) === 6) return /^(::|fc|fd|fe80|ff|::ffff:)/i.test(ip);
  const [a,b] = ip.split('.').map(Number);
  return !a || a===10 || a===127 || a>=224 || (a===169 && b===254) || (a===172 && b>=16 && b<=31) || (a===192 && b===168) || (a===100 && b>=64 && b<=127) || (a===198 && (b===18 || b===19));
}
async function validateURL(raw) {
  let u; try { u = new URL(raw); } catch { throw Error('Enter a valid web URL.'); }
  if (!['http:','https:'].includes(u.protocol) || u.username || u.password || (u.port && !['80','443'].includes(u.port))) throw Error('Use a public HTTP or HTTPS link.');
  const host = u.hostname.replace(/^\[|\]$/g,'');
  const addresses = await dns.lookup(host,{all:true}).catch(()=>[]);
  if (!addresses.length || addresses.some(x=>privateIP(x.address))) throw Error('Use a publicly accessible website URL.');
  return u.href;
}
function friendly(s) {
  if (/sign in|login|log in|cookies|private|age.restrict|confirm you.re not a bot/i.test(s)) return 'This media requires sign-in or is restricted. Try a publicly accessible link.';
  if (/unsupported url|no suitable extractor/i.test(s)) return 'This website is not supported by the installed downloader.';
  if (/ffmpeg|ffprobe/i.test(s)) return 'FFmpeg is required for this format. Install it and restart the app.';
  if (/not found|404|unavailable/i.test(s)) return 'This media is unavailable. Check the link and try again.';
  if (/javascript runtime|js runtime|challenge solving|ejs/i.test(s)) return 'This source needs a JavaScript runtime or updated yt-dlp components. Check your yt-dlp installation.';
  if (/timed out|timeout|connection|network/i.test(s)) return 'The source connection failed. Check your internet connection and retry.';
  if (/spawn|enoent/i.test(s)) return 'yt-dlp was not found. Install it and restart the app.';
  return 'Download failed. Check the link or try another public video.';
}
const server = http.createServer(async (req,res)=>{
  try {
    const u = new URL(req.url,'http://localhost');
    if (req.method==='POST' && u.pathname==='/api/jobs') {
      const origin = req.headers.origin;
      if (origin && !['http://localhost:'+port,'http://127.0.0.1:'+port].includes(origin)) return send(res,403,{error:'Invalid origin.'});
      if ([...jobs.values()].filter(j=>j.status==='working').length>=3) return send(res,429,{error:'Three downloads are already running. Try again shortly.'});
      let body=''; for await (const chunk of req) { body+=chunk; if(body.length>8192) return send(res,413,{error:'Request too large.'}); }
      let data; try {data=JSON.parse(body);} catch {return send(res,400,{error:'Invalid request.'});}
      if (!['mp3','mp4'].includes(data.format) || !['best','1080','720','480'].includes(data.quality)) return send(res,400,{error:'Invalid format or quality.'});
      let url; try {url=await validateURL(String(data.url||''));} catch(e){return send(res,400,{error:e.message});}
      const id=crypto.randomUUID(), dir=path.join(temp,id); fs.mkdirSync(dir);
      const job={id,status:'working',progress:0,stage:'Preparing',created:Date.now()}; jobs.set(id,job);
      const args=['--ignore-config','--js-runtimes','node','--socket-timeout','20','--retries','3','--fragment-retries','3','--no-playlist','--newline','--no-colors','--no-warnings','--no-cache-dir','--restrict-filenames','-o',path.join(dir,'%(title).120s.%(ext)s')];
      if(data.format==='mp3') args.push('-x','--audio-format','mp3','--audio-quality','0');
      else {
        const h=data.quality==='best'?'':'[height<='+data.quality+']';
        args.push('-f','bv'+h+'[ext=mp4]+ba[ext=m4a]/b'+h+'[ext=mp4]/bv'+h+'+ba/b'+h,'--merge-output-format','mp4','--recode-video','mp4');
      }
      args.push('--',url);
      const child=spawn(process.env.YTDLP_PATH || 'yt-dlp',args,{windowsHide:true});
      let logs='', done=false;
      function fail(err){if(done)return; done=true; job.status='error';job.error=friendly(err); }
      child.stdout.on('data',buf=>{const s=buf.toString(); logs=(logs+s).slice(-12000); const m=[...s.matchAll(/\[download\]\s+([\d.]+)%/g)].pop(); if(m){job.progress=Number(m[1]);job.stage='Downloading';} if(/\[(ExtractAudio|Merger|VideoConvertor|VideoRemuxer)\]/.test(s)){job.stage='Converting';job.progress=99;} });
      child.stderr.on('data',buf=>{logs=(logs+buf.toString()).slice(-12000);});
      child.on('error',e=>fail(e.message));
      child.on('close',code=>{
        if(done)return; if(code!==0)return fail(logs);
        const files=fs.readdirSync(dir).filter(f=>f.toLowerCase().endsWith('.'+data.format));
        if(!files.length){done=true;job.status='error';job.error='The requested format could not be produced. Check FFmpeg and try another link.';return;}
        job.file=files.sort((a,b)=>fs.statSync(path.join(dir,b)).size-fs.statSync(path.join(dir,a)).size)[0];
        job.size=fs.statSync(path.join(dir,job.file)).size;job.status='ready';job.progress=100;job.stage='Ready';done=true;
      });
      return send(res,202,{id});
    }
    const match=u.pathname.match(/^\/api\/jobs\/([a-f0-9-]+)(\/file)?$/);
    if(req.method==='GET' && match) {
      const j=jobs.get(match[1]); if(!j)return send(res,404,{error:'Download session not found.'});
      if(match[2]){
        if(j.status!=='ready')return send(res,409,{error:'File is not ready.'});
        res.writeHead(200,{'Content-Type':j.file.endsWith('.mp3')?'audio/mpeg':'video/mp4','Content-Length':j.size,'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(j.file)});
        return fs.createReadStream(path.join(temp,j.id,j.file)).pipe(res);
      }
      return send(res,200,j);
    }
    if(req.method!=='GET')return send(res,405,{error:'Method not allowed.'});
        const dist=path.join(root,'dist');
    const relative=u.pathname==='/'?'index.html':u.pathname.slice(1);
    if(!/^(index\.html|assets\/[a-zA-Z0-9_.-]+)$/.test(relative))return send(res,404,{error:'Not found.'});
    const target=path.join(dist,relative);
    if(!fs.existsSync(target))return send(res,404,{error:'Build the interface with npm run build first.'});
    const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"});
    fs.createReadStream(target).pipe(res);
  } catch(e){if(!res.headersSent)send(res,500,{error:'Unexpected server error. Please try again.'});else res.end();}
});
server.listen(port,'127.0.0.1',()=>console.log('StreamDesk is running at http://127.0.0.1:'+port));

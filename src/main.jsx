import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import './studio.css';
const paths={
 logo:'M5 5h6l-3 6h8l-5 8H5l4-7H2z',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 history:'M3 12a9 9 0 1 0 3-6 M3 3v6h6 M12 7v5l4 2',
 settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M10 3h4l1 3 3 1 3 3-2 3 1 3-3 3-3-1-3 3-3-3-3 1-3-3 1-3-2-3 3-3 3-1z',
 link:'M10 13l4-4 M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0',
 down:'M12 3v12 M7 10l5 5 5-5 M4 17v4h16v-4',
 video:'M3 6h12v12H3z M15 10l6-4v12l-6-4z',
 audio:'M9 18V6l11-3v12 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M20 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
 clip:'M8 5h-3v16h14V5h-3 M8 3h8v5H8z',
 arrow:'M5 12h14 M13 6l6 6-6 6',
 shield:'M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z M8 12l3 3 5-6'
};
function Icon({name,size=20}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>}
function Orbit(){return <div className="orbit" aria-hidden="true"><svg viewBox="0 0 300 230">
<defs><radialGradient id="glow"><stop stopColor="#9a70ff" stopOpacity=".45"/><stop offset="1" stopColor="#7040ff" stopOpacity="0"/></radialGradient><linearGradient id="ring" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#b5a1ff"/><stop offset=".5" stopColor="#8054ff"/><stop offset="1" stopColor="#4ae0ff"/></linearGradient></defs>
<circle cx="150" cy="112" r="108" fill="url(#glow)"/>
<g fill="none" stroke="url(#ring)" transform="translate(150 112)">
{[35,47,59,72,85,98].map((r,i)=><ellipse key={r} rx={r*1.27} ry={r*.52} transform={'rotate('+(-35+i*13)+')'} opacity={.42+i*.09} strokeWidth={i===5?1.7:1}/>)}
<g className="spin">{Array.from({length:60},(_,i)=><line key={i} x1="0" y1="-104" x2="0" y2={i%5===0?-111:-107} transform={'rotate('+i*6+')'} opacity=".7"/>)}</g>
<circle r="23" strokeWidth="1.5"/><circle r="15" strokeWidth="2" strokeDasharray="3 4"/><path d="M-7 -8h9l-4 8h9l-12 10 4-9h-9z" fill="#d7cbff" stroke="none"/>
</g><circle cx="67" cy="70" r="4" fill="#55e7ff"/><circle cx="236" cy="150" r="4" fill="#b7a1ff"/>
</svg><span className="orbitLabel">STREAM ENGINE / 01</span></div>}
const initial=()=>{try{return JSON.parse(localStorage.getItem('streamdesk-history')||'[]')}catch{return []}};
function App(){
const [page,P]=useState('Workspace'),[url,U]=useState(''),[format,F]=useState('mp4'),[quality,Q]=useState(()=>localStorage.getItem('streamdesk-quality')||'best'),[status,S]=useState(null),[busy,B]=useState(false),[history,H]=useState(initial);
useEffect(()=>{localStorage.setItem('streamdesk-history',JSON.stringify(history))},[history]);
useEffect(()=>{localStorage.setItem('streamdesk-quality',quality)},[quality]);
async function paste(){try{U(await navigator.clipboard.readText())}catch{S({error:'Clipboard access is unavailable. Use Ctrl+V in the link field.'})}}
async function call(url,opt){let r=await fetch(url,opt), j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j}
async function download(e){e.preventDefault();B(true);S({stage:'Preparing',progress:0});
try{
if(!['localhost','127.0.0.1'].includes(location.hostname)){
  S({stage:'Processing on hosted server',progress:0});
  const response=await fetch('/api/download',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,format,quality})});
  if(!response.ok){const err=await response.json().catch(()=>({}));throw Error(err.error||'Hosted processing failed. Try a shorter video.');}
  const blob=await response.blob(), href=URL.createObjectURL(blob), file='streamdesk.'+format;
  const a=document.createElement('a');a.href=href;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(href),60000);
  S({stage:'Ready',progress:100,file});return;
}
let {id}=await call('/api/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,format,quality})});
for(let n=0;n<1800;n++){await new Promise(r=>setTimeout(r,1000));let j=await call('/api/jobs/'+id);S(j);if(j.status==='error')throw Error(j.error);if(j.status==='ready'){H(h=>[{id,file:j.file,size:j.size,format,date:new Date().toISOString()},...h].slice(0,50));return}}
throw Error('Download timed out. Please try again.');
}catch(e){S({error:e.message})}finally{B(false)}}
return <div className="shell">
<aside className="sidebar"><div className="brand"><div className="brandMark"><Icon name="logo" size={25}/></div><div>StreamDesk<span>STUDIO</span></div></div>
<div className="navlabel">CONTROL PANEL</div><nav>{[['Workspace','grid'],['Activity','history'],['Settings','settings']].map(([p,i])=><button key={p} className={page===p?'active':''} onClick={()=>P(p)}><Icon name={i}/><span>{p}</span>{page===p&&<i/>}</button>)}</nav>
<div className="sidebottom"><div className="engine"><div className="engineIcon"><Icon name="spark" size={18}/></div><div>Local engine<small><b/> Online</small></div></div><div className="version">STREAMDESK / V1.0</div></div></aside>
<main><header className="toolbar"><div className="crumb">Studio <span>/</span> <strong>{page}</strong></div><div className="online"><i/> System online</div></header>
<div className="content">
{page==='Workspace'&&<>
<section className="hero"><div className="heroText"><div className="kicker"><span/> MEDIA PROCESSING STUDIO</div><h1>Media workspace<span>.</span></h1><p>Turn public media links into ready-to-save audio and video.</p></div><Orbit/></section>
<div className="sectionline"><div><span className="number">01</span> New download</div><span className="linefill"/><Icon name="spark" size={17}/></div>
<section className="card"><form onSubmit={download}>
<div className="fieldtitle"><Icon name="link" size={17}/> Media link</div>
<div className="urlbox"><input type="url" required placeholder="Paste a YouTube, Instagram or other media URL" value={url} onChange={e=>U(e.target.value)}/><button type="button" className="paste" onClick={paste}><Icon name="clip" size={15}/> Paste</button></div>
<div className="fieldtitle formatTitle">Output format</div>
<div className="formatgrid">{[['mp4','video','MP4 video','Video + audio'],['mp3','audio','MP3 audio','Audio only']].map(([v,i,t,d])=><button type="button" key={v} className={'format '+(format===v?'chosen':'')} onClick={()=>F(v)} aria-pressed={format===v}><span className="formatIcon"><Icon name={i} size={22}/></span><span><strong>{t}</strong><small>{d}</small></span><i/></button>)}</div>
<div className="actionrow"><div className="quality"><label htmlFor="q">{format==='mp4'?'Video quality':'Audio quality'}</label><select id="q" value={quality} onChange={e=>Q(e.target.value)} disabled={format==='mp3'}><option value="best">{format==='mp3'?'Best available':'Best available'}</option><option value="1080">Up to 1080p</option><option value="720">Up to 720p</option><option value="480">Up to 480p</option></select></div><button className="launch" disabled={busy}><Icon name="down" size={19}/>{busy?'Processing…':'Start download'}<Icon name="arrow" size={17}/></button></div>
</form>
{status&&<div className="status" role="status"><strong>{status.error?'Download unavailable':status.stage||'Preparing'}</strong>{!status.error&&<span> {Math.round(status.progress||0)}%</span>}<p>{status.error||status.file||'Preparing your media file…'}</p>{!status.error&&<div className="track"><i style={{width:(status.progress||0)+'%'}}/></div>}{status.status==='ready'&&<a className="save" href={'/api/jobs/'+status.id+'/file'}>Save file <Icon name="down" size={16}/></a>}</div>}
</section>
<div className="sectionline sourcesTitle"><div><span className="number">02</span> Source compatibility</div><span className="linefill"/></div>
<div className="sources">{[['▶','YouTube','red'],['◎','Instagram','pink'],['♪','TikTok','cyan'],['◉','Other sites','violet']].map(([i,t,c])=><div key={t} className="source"><b className={c}>{i}</b>{t}</div>)}</div>
<div className="note"><Icon name="shield" size={16}/> Public links only. Availability depends on the source. Save media you have permission to use.</div>
</>}
{page==='Activity'&&<><div className="pagehead"><div className="kicker"><span/> SESSION LOG</div><h1>Download activity<span>.</span></h1><p>Files prepared in this browser.</p></div><section className="card">{history.length? <><button className="clear" onClick={()=>H([])}>Clear history</button>{history.map(h=><div className="historyrow" key={h.id}><Icon name={h.format==='mp3'?'audio':'video'}/><div><strong>{h.file}</strong><small>{new Date(h.date).toLocaleString()} · {(h.size/1048576).toFixed(1)} MB</small></div><a href={'/api/jobs/'+h.id+'/file'}>Save</a></div>)}</>:<p>No downloads yet. Start a download in Workspace.</p>}</section></>}
{page==='Settings'&&<><div className="pagehead"><div className="kicker"><span/> PREFERENCES</div><h1>Studio settings<span>.</span></h1><p>Set the default video quality for this browser.</p></div><section className="card quality"><label htmlFor="settingQ">Default video quality</label><select id="settingQ" value={quality} onChange={e=>Q(e.target.value)}><option value="best">Best available</option><option value="1080">Up to 1080p</option><option value="720">Up to 720p</option><option value="480">Up to 480p</option></select><p>Changes are saved automatically.</p></section></>}
</div></main></div>}
createRoot(document.getElementById('root')).render(<App/>);

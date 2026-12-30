import React,{useState,useEffect,useMemo} from 'react';
import { Folder, FolderOpen, FolderPlus, ChevronRight, Home, Pencil, Trash2, Download, FileVideo, FileAudio, FolderInput, GripVertical } from 'lucide-react';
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
const FOLDER_KEY='streamdesk-folders';
const IS_LOCAL_ENGINE=['localhost','127.0.0.1'].includes(location.hostname);
const makeId=()=>window.crypto?.randomUUID?.()||('item-'+Date.now()+'-'+Math.random().toString(36).slice(2,9));
const initialFolders=()=>{try{const value=JSON.parse(localStorage.getItem(FOLDER_KEY)||'[]');return Array.isArray(value)?value:[]}catch{return []}};
const FILE_DB='streamdesk-prepared-files';
function openFileDb(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){reject(Error('Browser file storage is unavailable.'));return}const request=indexedDB.open(FILE_DB,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('files'))request.result.createObjectStore('files',{keyPath:'id'})};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||Error('Could not open file storage.'))})}
async function savePreparedFile(id,blob,name){const db=await openFileDb();try{await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').put({id,blob,name,savedAt:Date.now()});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error('Could not save prepared file.'))})}finally{db.close()}}
async function getPreparedFile(id){const db=await openFileDb();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('files','readonly'),req=tx.objectStore('files').get(id);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error||Error('Could not read prepared file.'))})}finally{db.close()}}
async function deletePreparedFile(id){const db=await openFileDb();try{await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error('Could not delete prepared file.'))})}finally{db.close()}}
async function clearPreparedFiles(){const db=await openFileDb();try{await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error('Could not clear prepared files.'))})}finally{db.close()}}
function saveBlobAs(blob,name){const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=String(name||'streamdesk-download').replace(/[\\/:*?"<>|]/g,'_');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000)}
function getDownloadName(header,format){const encoded=header?.match(/filename\*=UTF-8''([^;]+)/i),plain=header?.match(/filename="?([^";]+)"?/i);let name=encoded?encoded[1]:(plain?plain[1]:'streamdesk.'+format);try{name=decodeURIComponent(name)}catch{}name=name.replace(/^["']|["']$/g,'').split(/[\\/]/).pop();return name.toLowerCase().endsWith('.'+format)?name:name+'.'+format}
async function saveFromLibrary(id){const record=await getPreparedFile(id);if(!record?.blob)throw Error('The saved file is missing from this browser.');saveBlobAs(record.blob,record.name)}
function App(){
const [page,P]=useState('Workspace'),[url,U]=useState(''),[format,F]=useState('mp4'),[quality,Q]=useState(()=>{try{return localStorage.getItem('streamdesk-quality')||'best'}catch{return 'best'}}),[status,S]=useState(null),[busy,B]=useState(false),[history,H]=useState(initial),[folders,setFolders]=useState(initialFolders),[currentFolderId,setCurrentFolderId]=useState(null),[dropTarget,setDropTarget]=useState(null);
useEffect(()=>{try{localStorage.setItem('streamdesk-history',JSON.stringify(history))}catch{}},[history]);
useEffect(()=>{try{localStorage.setItem('streamdesk-quality',quality)}catch{}},[quality]);
useEffect(()=>{try{localStorage.setItem(FOLDER_KEY,JSON.stringify(folders))}catch{}},[folders]);
const visibleFolders=useMemo(()=>folders.filter(folder=>(folder.parentId||null)===currentFolderId),[folders,currentFolderId]);
const visibleFiles=useMemo(()=>history.filter(file=>(file.folderId||null)===currentFolderId),[history,currentFolderId]);
function getFolderPath(folderId){const path=[],seen=new Set();let cursor=folders.find(folder=>folder.id===folderId);while(cursor&&!seen.has(cursor.id)){seen.add(cursor.id);path.unshift(cursor);cursor=folders.find(folder=>folder.id===cursor.parentId)}return path}
function folderLabel(folderId){return getFolderPath(folderId).map(folder=>folder.name).join(' / ')||'My Drive'}
function createFolder(){const raw=window.prompt('Name this folder');const name=String(raw||'').trim();if(!name)return;if(visibleFolders.some(folder=>folder.name.toLowerCase()===name.toLowerCase())){window.alert('A folder with that name already exists here.');return}setFolders(items=>[...items,{id:makeId(),name,parentId:currentFolderId||null,createdAt:new Date().toISOString()}])}
function renameFolder(folder){const raw=window.prompt('Rename folder',folder.name);const name=String(raw||'').trim();if(!name||name===folder.name)return;if(folders.some(item=>item.id!==folder.id&&(item.parentId||null)===(folder.parentId||null)&&item.name.toLowerCase()===name.toLowerCase())){window.alert('A folder with that name already exists here.');return}setFolders(items=>items.map(item=>item.id===folder.id?{...item,name}:item))}
function deleteFolder(folder){if(!window.confirm('Delete "'+folder.name+'"? Its files and subfolders will be moved to '+(folder.parentId?folderLabel(folder.parentId):'My Drive')+'.'))return;setFolders(items=>items.filter(item=>item.id!==folder.id).map(item=>item.parentId===folder.id?{...item,parentId:folder.parentId||null}:item));setHistory(items=>items.map(item=>item.folderId===folder.id?{...item,folderId:folder.parentId||null}:item));if(currentFolderId===folder.id)setCurrentFolderId(folder.parentId||null)}
function isInsideFolder(folderId,ancestorId){let cursor=folders.find(folder=>folder.id===folderId);const seen=new Set();while(cursor&&!seen.has(cursor.id)){if(cursor.id===ancestorId)return true;seen.add(cursor.id);cursor=folders.find(folder=>folder.id===cursor.parentId)}return false}
function moveItem(kind,id,destinationId){const destination=destinationId||null;if(kind==='folder'){const folder=folders.find(item=>item.id===id);if(!folder||folder.id===destination||isInsideFolder(destination,folder.id))return false;setFolders(items=>items.map(item=>item.id===id?{...item,parentId:destination}:item));return true}if(kind==='file'){setHistory(items=>items.map(item=>item.id===id?{...item,folderId:destination}:item));return true}return false}
function startDrag(event,kind,id){event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('application/x-streamdesk-item',JSON.stringify({kind,id}));event.dataTransfer.setData('text/plain',kind+':'+id)}
function acceptDrop(event,destinationId){event.preventDefault();event.stopPropagation();setDropTarget(null);let payload;try{payload=JSON.parse(event.dataTransfer.getData('application/x-streamdesk-item')||'{}')}catch{return}if(!payload.kind||!payload.id)return;if(!moveItem(payload.kind,payload.id,destinationId))window.alert('A folder cannot be moved inside itself or one of its own subfolders.')}
function folderTrail(){return currentFolderId?getFolderPath(currentFolderId):[]}
function changeFolder(id){setCurrentFolderId(id||null);setDropTarget(null)}
function moveFileTo(id,destination){moveItem('file',id,destination||null)}
function removeHistoryItem(item){if(!window.confirm('Remove '+item.file+' from Activity?'))return;H(items=>items.filter(entry=>entry.id!==item.id));if(item.source==='browser')deletePreparedFile(item.id).catch(()=>{})}
async function clearActivity(){if(!window.confirm('Clear all download activity and browser-saved files?'))return;H([]);try{await clearPreparedFiles()}catch{}}
function folderDropProps(folderId){return {onDragOver:event=>{event.preventDefault();event.dataTransfer.dropEffect='move';setDropTarget(folderId||'root')},onDragLeave:()=>setDropTarget(null),onDrop:event=>acceptDrop(event,folderId)}}
async function paste(){try{U(await navigator.clipboard.readText())}catch{S({error:'Clipboard access is unavailable. Use Ctrl+V in the link field.'})}}
async function call(url,opt){let r=await fetch(url,opt), j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j}
async function download(e){e.preventDefault();B(true);S({stage:'Preparing',progress:0});
try{
if(!IS_LOCAL_ENGINE){
  S({stage:'Processing on hosted server',progress:0});
  const response=await fetch('/api/download',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,format,quality})});
  if(!response.ok){const err=await response.json().catch(()=>({}));throw Error(err.error||'Hosted processing failed. Try a shorter video.');}
  const blob=await response.blob(),file=getDownloadName(response.headers.get('content-disposition'),format),id=makeId();
  let stored=false;try{await savePreparedFile(id,blob,file);stored=true}catch{}
  const entry={id,file,size:blob.size,format,date:new Date().toISOString(),source:stored?'browser':'browser-unavailable',folderId:currentFolderId||null};
  H(items=>[entry,...items].slice(0,100));saveBlobAs(blob,file);
  S({stage:'Ready',progress:100,file});return;
}
let {id}=await call('/api/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,format,quality})});
for(let n=0;n<1800;n++){await new Promise(r=>setTimeout(r,1000));let j=await call('/api/jobs/'+id);S(j);if(j.status==='error')throw Error(j.error);if(j.status==='ready'){H(items=>[{id,file:j.file,size:j.size,format,date:new Date().toISOString(),source:'local',folderId:currentFolderId||null},...items].slice(0,100));return}}throw Error('Download timed out. Please try again.');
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
{page==='Activity'&&<><div className="pagehead"><div className="kicker"><span/> PERSONAL MEDIA LIBRARY</div><h1>My Drive<span>.</span></h1><p>Organise your prepared MP3 and MP4 files in nested folders. Drag a file or folder onto another folder to move it.</p></div>
<section className="drive-workspace">
<div className="drive-toolbar"><div className="drive-breadcrumb"><button type="button" onClick={()=>changeFolder(null)} className={!currentFolderId?'crumb-active':''}><Home size={16}/> My Drive</button>{folderTrail().map(folder=><React.Fragment key={folder.id}><ChevronRight size={15}/><button type="button" onClick={()=>changeFolder(folder.id)} className={folder.id===currentFolderId?'crumb-active':''}>{folder.name}</button></React.Fragment>)}</div><button type="button" className="new-folder" onClick={createFolder}><FolderPlus size={17}/> New folder</button></div>
<div className="drive-summary"><span><Folder size={15}/> {folders.length} folders</span><span><Download size={15}/> {history.length} prepared files</span><span className="drive-hint"><GripVertical size={14}/> Drag to organise</span></div>
<div className="drive-section-title"><strong>Folders</strong><span>{visibleFolders.length} in this location</span></div>
{visibleFolders.length>0?<div className="folder-grid">{visibleFolders.map(folder=>{const count=history.filter(item=>(item.folderId||null)===folder.id).length,children=folders.filter(item=>item.parentId===folder.id).length;return <article key={folder.id} draggable onDragStart={event=>startDrag(event,'folder',folder.id)} onDragEnd={()=>setDropTarget(null)} {...folderDropProps(folder.id)} className={'drive-folder '+(dropTarget===folder.id?'drop-active':'')}><button className="folder-open" type="button" onClick={()=>changeFolder(folder.id)}><FolderOpen size={25}/><span><strong>{folder.name}</strong><small>{count} files · {children} folders</small></span></button><div className="folder-actions"><button type="button" title="Rename folder" aria-label={'Rename '+folder.name} onClick={()=>renameFolder(folder)}><Pencil size={15}/></button><button type="button" title="Delete folder (keeps contents)" aria-label={'Delete '+folder.name} onClick={()=>deleteFolder(folder)}><Trash2 size={15}/></button></div><label className="move-folder-label" title="Move folder"><FolderInput size={14}/><select aria-label={'Move '+folder.name+' to folder'} value={folder.parentId||''} onChange={event=>{const target=event.target.value||null;if(!target||!isInsideFolder(target,folder.id))moveItem('folder',folder.id,target);else window.alert('A folder cannot be moved inside itself or one of its own subfolders.')}}><option value="">My Drive</option>{folders.filter(target=>target.id!==folder.id&&!isInsideFolder(target.id,folder.id)).map(target=><option key={target.id} value={target.id}>{folderLabel(target.id)}</option>)}</select></label><span className="drag-grip" title="Drag folder into another folder"><GripVertical size={16}/></span></article>})}</div>:<div className="drive-empty-folders"><Folder size={22}/><span>No folders here yet. Create one, or drag a folder into this location.</span></div>}
<div className={'drive-current-drop '+(dropTarget===(currentFolderId||'root')?'drop-active':'')} {...folderDropProps(currentFolderId)}><FolderInput size={17}/><span>Drop here to move into <strong>{currentFolderId?folderLabel(currentFolderId):'My Drive'}</strong></span></div>
<div className="drive-section-title file-section-title"><strong>Files</strong><span>{visibleFiles.length} in this location</span></div>
{visibleFiles.length>0?<div className="drive-file-list">{visibleFiles.map(item=><article key={item.id} draggable onDragStart={event=>startDrag(event,'file',item.id)} onDragEnd={()=>setDropTarget(null)} className="drive-file"><div className="file-kind">{item.format==='mp3'?<FileAudio size={21}/>:<FileVideo size={21}/>}</div><div className="file-meta"><strong title={item.file}>{item.file}</strong><small>{new Date(item.date).toLocaleString()} · {(Number(item.size||0)/1048576).toFixed(1)} MB · {item.format?.toUpperCase()}</small></div><label className="move-file-label"><FolderInput size={15}/><select aria-label={'Move '+item.file+' to folder'} value={item.folderId||''} onChange={event=>moveFileTo(item.id,event.target.value)}><option value="">My Drive</option>{folders.filter(folder=>folder.id!==item.folderId).map(folder=><option key={folder.id} value={folder.id}>{folderLabel(folder.id)}</option>)}</select></label>{item.source==='browser'?<button type="button" className="file-save" onClick={()=>saveFromLibrary(item.id).catch(error=>window.alert(error.message))}><Download size={16}/> Save</button>:item.source==='browser-unavailable'?<span className="file-muted">Downloaded</span>:IS_LOCAL_ENGINE?<a className="file-save" href={'/api/jobs/'+item.id+'/file'}><Download size={16}/> Save</a>:<span className="file-muted" title="This was saved by the local engine and is not available in the hosted browser session.">Local session</span>}<button type="button" className="file-remove" title="Remove from Activity" aria-label={'Remove '+item.file} onClick={()=>removeHistoryItem(item)}><Trash2 size={16}/></button></article>)}</div>:<div className="drive-empty-files"><Download size={23}/><strong>This folder is empty</strong><span>Download a file into this location, or drag a file here from another folder.</span><button type="button" onClick={()=>P('Workspace')}>Go to Workspace <ChevronRight size={15}/></button></div>}
<div className="drive-footer"><button type="button" className="clear-drive" onClick={clearActivity}>Clear all activity…</button><span>Folders and file locations are saved in this browser.</span></div>
</section></>}{page==='Settings'&&<><div className="pagehead"><div className="kicker"><span/> PREFERENCES</div><h1>Studio settings<span>.</span></h1><p>Set the default video quality for this browser.</p></div><section className="card quality"><label htmlFor="settingQ">Default video quality</label><select id="settingQ" value={quality} onChange={e=>Q(e.target.value)}><option value="best">Best available</option><option value="1080">Up to 1080p</option><option value="720">Up to 720p</option><option value="480">Up to 480p</option></select><p>Changes are saved automatically.</p></section></>}
</div></main></div>}
createRoot(document.getElementById('root')).render(<App/>);

/* Extra editor tools. Loaded after the main script in index.html. */
'use strict';
(()=>{
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('hv.x.'+k))??d}catch(e){return d}};
const set=(k,v)=>{try{localStorage.setItem('hv.x.'+k,JSON.stringify(v))}catch(e){toast('Could not save that setting')}};
document.head.append(el('style',{textContent:`
#mini{position:absolute;top:0;right:0;width:56px;height:100%;z-index:4;border-left:1px solid var(--b);background:var(--bg);touch-action:none;cursor:pointer}
body.mini #ta,body.mini #hl{padding-right:66px}
body.wrap #ta{white-space:pre-wrap;overflow-wrap:anywhere;color:var(--t);-webkit-text-fill-color:var(--t);padding-left:10px}
body.wrap #hl,body.wrap #gt,body.wrap #gb,body.wrap #mk{display:none}
body.wrl #ta{color:transparent;-webkit-text-fill-color:transparent;padding-left:calc(var(--d)*1ch + 22px);overflow-x:hidden;overflow-y:scroll}
body.wrl #hl{display:block;white-space:pre-wrap;overflow-wrap:anywhere;width:calc(100% - var(--sbw,0px))}
body.wrl #gb{display:block;background:none}
#hl .wl{position:relative;min-height:var(--lh)}
#hl .wl::before{content:attr(data-n);position:absolute;top:0;left:calc(-1*(var(--d)*1ch + 22px));width:calc(var(--d)*1ch + 16px);padding-right:6px;text-align:right;white-space:pre;color:#4a9d68}
#hl .wl.g1::before{color:#ff8a8a;text-decoration:underline}#hl .wl.g2::before{color:#f0c060;text-decoration:underline}#hl .wl.g3::before{color:#7cc0ff}
body.hc #hl .wl::before{color:#b4e6c6}
.mkx{position:absolute;top:0;left:0;pointer-events:none;background:#3ddc8444;outline:1px solid var(--l);will-change:transform;display:none}
#wm{position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;box-sizing:border-box;font:var(--fs)/var(--lh) ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-variant-ligatures:none;letter-spacing:var(--ls,0px);tab-size:2;white-space:pre-wrap;overflow-wrap:anywhere}
#ctx{position:fixed;z-index:60;min-width:180px;max-height:90dvh;overflow:auto;padding:4px;background:var(--p);border:1px solid var(--g);border-radius:8px}
#ctx button{display:block;width:100%;padding:7px 10px;border:0;border-radius:5px;background:none;color:var(--t);font:13px system-ui;text-align:left}
#ctx button:hover,#ctx button:focus-visible{background:#12301c}
.tree{max-height:55vh;overflow:auto;font:12px ui-monospace,monospace}.tree details,.tree div{margin-left:10px}`}));

/* Themes: all black and dark green. [background, panel, border, accent, tags, strings] */
const TH={Forest:null,'Pure black':['#000','#06120a','#1f4a2e','#3f9a5c','#3ddc84','#a3e06c'],
'Deep pine':['#04120c','#0a2418','#245c42','#3fa57a','#4fd8a0','#9be9c8'],
Moss:['#0a1006','#172210','#46602c','#86a94e','#a8d85a','#d0e89a']};
function theme(name){const c=TH[name],r=document.body.style;
 ['--bg','--p','--b','--g'].forEach((v,i)=>c?r.setProperty(v,c[i]):r.removeProperty(v));
 let s=document.getElementById('thc');if(!s)document.head.append(s=el('style',{id:'thc'}));
 s.textContent=c?`#hl .t{color:${c[4]}}#hl .v{color:${c[5]}}`:''}
theme(get('theme','Forest'));

/* Minimap and bookmarks */
const mini=el('canvas',{id:'mini',hidden:true});mini.setAttribute('aria-hidden','true');ed.append(mini);
let marks=get('marks',{}),raf=0;
const key=()=>activeId+':'+mode,mine=()=>marks[key()]||[];
/* counts lines without splitting the text: splitting a few MB several times per key press made the typing lag */
const countLines=(v,end=v.length)=>{let n=1;for(let i=v.indexOf('\n');i>=0&&i<end;i=v.indexOf('\n',i+1))n++;return n};
const caretLine=()=>countLines(ta.value,ta.selectionStart);
function paint(){raf=0;if(mini.hidden)return;
 const L=lines,h=mini.height=mini.clientHeight,x=mini.getContext('2d'),step=Math.min(3,h/L.length);
 mini.width=56;x.fillStyle=getComputedStyle(document.body).getPropertyValue('--g');
 const skip=Math.max(1,Math.floor(L.length/h));
 for(let i=0;i<L.length;i+=skip){const s=L[i],a=s.search(/\S/);if(a>=0)x.fillRect(3+Math.min(a,30),i*step,Math.min(s.length-a,50)*.8,Math.max(1,step-1))}
 x.fillStyle='#8be6a2';for(const n of mine())x.fillRect(0,(n-1)*step,56,2);
 x.globalAlpha=.2;const t0=lineAtY(ta.scrollTop);x.fillRect(0,t0*step,56,(lineAtY(ta.scrollTop+ta.clientHeight)-t0)*step)}
const later=()=>{if(!raf)raf=requestAnimationFrame(paint)};
['input','scroll','keyup','focus'].forEach(t=>ta.addEventListener(t,later));
addEventListener('resize',later);document.addEventListener('click',()=>setTimeout(later));
function miniGo(e){const n=lines.length,h=mini.clientHeight,step=Math.min(3,h/n);
 ta.scrollTop=yOfLine((e.clientY-mini.getBoundingClientRect().top)/step)-ta.clientHeight/2}
mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);miniGo(e)};
mini.onpointermove=e=>{if(e.buttons)miniGo(e)};
let before=null;
ta.addEventListener('beforeinput',()=>before={k:key(),n:lines.length,l:caretLine()});
ta.addEventListener('input',()=>{if(!before||before.k!==key())return;
 const d=lines.length-before.n,at=Math.min(before.l,caretLine());
 if(d&&mine().length){marks[key()]=[...new Set(mine().map(n=>n>at?Math.max(at,n+d):n))];set('marks',marks)}});
function toggleMark(){const n=caretLine(),m=mine();marks[key()]=m.includes(n)?m.filter(v=>v!==n):[...m,n].sort((a,b)=>a-b);
 set('marks',marks);toast((m.includes(n)?'Bookmark removed: line ':'Bookmarked line ')+n);later()}
function nextMark(dir){const m=mine(),c=caretLine();if(!m.length)return toast('No bookmarks yet');
 jump(dir>0?m.find(n=>n>c)??m[0]:[...m].reverse().find(n=>n<c)??m[m.length-1])}

/* View toggles */
function view(name,on){set(name,on);document.body.classList.toggle(name,on);
 if(name==='mini')mini.hidden=!on;
 if(name==='wrap'){ta.wrap=on?'soft':'off';wlSync()}
 later()}
view('mini',get('mini',false));view('wrap',get('wrap',false));

/* Open a folder: choose which text files to open. showDirectoryPicker where the browser has it, a folder chooser elsewhere. */
const TXT=/\.(html?|css|js|md|markdown|txt|svg|xml)$/i,SKIPDIR=/(^|\/)(node_modules|\.git)\//,FMAX=60,FSIZE=2e6,FSCAN=5000;
const dir=el('input',{type:'file',hidden:true,multiple:true});dir.webkitdirectory=true;document.body.append(dir);
dir.onchange=()=>{const fs=[...dir.files];dir.value='';folder(fs.map(f=>({file:f,path:f.webkitRelativePath||f.name})))};
async function pickFolder(){
 if(!window.showDirectoryPicker)return dir.click();
 let h;try{h=await showDirectoryPicker()}catch(e){return e&&e.name!=='AbortError'?toast('Could not open that folder'):0}
 toast('Reading the folder…');const out=[];let n=0,cut=false;
 const walk=async(d,pre)=>{for await(const [name,e] of d.entries()){
  if(n>=FSCAN){cut=true;return}
  if(e.kind==='directory'){if(name==='node_modules'||name==='.git'){out.push({skip:true,path:pre+name+'/'});continue}await walk(e,pre+name+'/')}
  else{n++;try{out.push({file:await e.getFile(),path:pre+name})}catch(x){}}}};
 try{await walk(h,h.name+'/')}catch(e){return toast('Could not read that folder')}
 folder(out,cut)}
const kbs=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(n<10240?1:0)+' KB':(n/1048576).toFixed(1)+' MB';
async function folder(items,cut){
 if(!items.length)return toast('That folder is empty');
 const root=items[0].path.split('/')[0],cand=[],sk={big:[],bin:[],type:[],dir:[]};
 for(const it of items){
  if(it.skip||SKIPDIR.test('/'+it.path)){sk.dir.push(it);continue}
  if(!TXT.test(it.path)){sk.type.push(it);continue}
  if(it.file.size>FSIZE){sk.big.push(it);continue}
  let bin=false;try{bin=new Uint8Array(await it.file.slice(0,4096).arrayBuffer()).includes(0)}catch(e){}
  if(bin){sk.bin.push(it);continue}
  cand.push(it)}
 const dn=p=>p.slice(0,p.lastIndexOf('/')+1);
 cand.sort((x,y)=>dn(x.path).localeCompare(dn(y.path),undefined,{numeric:true})||x.path.localeCompare(y.path,undefined,{numeric:true}));
 const exts={};sk.type.forEach(i=>{const m=/\.([^./]+)$/.exec(i.path);const k=m?m[1].toLowerCase():'no extension';exts[k]=(exts[k]||0)+1});
 const ex=Object.keys(exts).sort((x,y)=>exts[y]-exts[x]).slice(0,4).join(', ');
 const skipped=[sk.big.length&&sk.big.length+' too large (over 2 MB)',sk.bin.length&&sk.bin.length+' look binary',sk.type.length&&sk.type.length+' not a text type ('+ex+')',sk.dir.length&&'node_modules and .git left out'].filter(Boolean);
 if(!cand.length)return toast('No text files found in that folder'+(skipped.length?' ('+skipped.join(', ')+')':''));
 const sel=new Set(cand.slice(0,FMAX).map(c=>c.path));
 const sum=el('p',{className:'note',id:'fds'}),prog=el('p',{className:'note',id:'fdp'}),fil=el('input',{type:'search',className:'ibx',id:'fdf',placeholder:'Filter by name'}),list=el('div',{className:'ol',id:'fdl'});
 sum.setAttribute('role','status');prog.setAttribute('role','status');fil.setAttribute('aria-label','Filter files');
 const R=[],H={};
 for(const c of cand){const d=dn(c.path);
  if(!H[d]){H[d]=el('div',{className:'fdd',textContent:d||'(top level)'});list.append(H[d])}
  const cb=el('input',{type:'checkbox',checked:sel.has(c.path)});cb.dataset.p=c.path;cb.setAttribute('aria-label','Open '+c.path);
  const lab=el('label',{className:'fdr'},cb,el('span',{textContent:' '+c.path.slice(d.length)}),el('small',{textContent:' '+kbs(c.file.size)}));
  list.append(lab);R.push({c,lab,d,cb})}
 const sk2=el('p',{className:'note',id:'fdk',textContent:(skipped.length?'Skipped: '+skipped.join(', ')+'.':'Nothing was skipped.')+(cut?' Only the first '+FSCAN+' files were read.':'')});
 const det=el('details',{},el('summary',{textContent:'Skipped files ('+(sk.big.length+sk.bin.length+sk.type.length+sk.dir.length)+')'}));
 const ul=el('ul');[[sk.big,'too large'],[sk.bin,'binary'],[sk.type,'not a text type'],[sk.dir,'node_modules or .git']].forEach(([l,w])=>l.slice(0,100).forEach(i=>ul.append(el('li',{textContent:i.path+' – '+w}))));det.append(ul);
 const all=(on,shownOnly)=>{R.forEach(r=>{if(!shownOnly||!r.lab.hidden){r.cb.checked=on;on?sel.add(r.c.path):sel.delete(r.c.path)}});upd()};
 const bar=el('div',{className:'vrow'},el('button',{type:'button',className:'btn',textContent:'Select all shown',onclick:()=>all(true,true)}),el('button',{type:'button',className:'btn',textContent:'Select none',onclick:()=>all(false,false)}));
 let ob;
 function upd(){const q=fil.value.trim().toLowerCase(),shown=new Set();
  R.forEach(r=>{const ok=!q||r.c.path.toLowerCase().includes(q);r.lab.hidden=!ok;if(ok)shown.add(r.d)});
  for(const d in H)H[d].hidden=!shown.has(d);
  const ch=cand.filter(c=>sel.has(c.path)),n=ch.length,sz=ch.reduce((s,c)=>s+c.file.size,0),tot=cand.reduce((s,c)=>s+c.file.size,0);
  sum.textContent=cand.length+' text file'+(cand.length>1?'s':'')+' in “'+root+'” ('+kbs(tot)+'). Selected: '+n+' ('+kbs(sz)+').'+(n>FMAX?' Only the first '+FMAX+' selected files will open (limit '+FMAX+').':'');
  if(ob){ob.textContent='Open '+Math.min(n,FMAX)+' file'+(Math.min(n,FMAX)===1?'':'s');ob.disabled=!n}}
 const go=()=>{work();return false};/* the dialog stays open while the files open one by one */
 async function work(){const chosen=cand.filter(c=>sel.has(c.path)).slice(0,FMAX);if(!chosen.length)return toast('Choose at least one file');
  ob.disabled=true;const seen=new Set(),dup=new Set();chosen.forEach(c=>{seen.has(c.file.name)?dup.add(c.file.name):seen.add(c.file.name)});
  let i=0;for(const c of chosen){prog.textContent='Opening '+(++i)+' of '+chosen.length+': '+c.path;
   const nm=dup.has(c.file.name)?c.path.split('/').slice(1).join('/'):c.file.name;
   await openFiles([nm===c.file.name?c.file:new File([c.file],nm,{type:c.file.type})])}
  ov.remove();toast('Opened '+chosen.length+' file'+(chosen.length>1?'s':'')+(sel.size>FMAX?' (limit '+FMAX+')':''))}
 const ov=dlg('Open folder','<div id="fdw"></div>',[['Cancel'],['Open files',go,1]]);
 ov.querySelector('#fdw').append(sum,fil,bar,list,sk2,det,prog);ob=[...ov.querySelectorAll('.bt button')].pop();fil.oninput=upd;
 list.onchange=e=>{const c=e.target;if(c.dataset&&c.dataset.p){c.checked?sel.add(c.dataset.p):sel.delete(c.dataset.p);upd()}};
 upd();fil.focus()}
A.xdirIn=files=>folder([...files].map(f=>({file:f,path:f.webkitRelativePath||f.name})));

/* Replace across every editor and document */
let undoAll=null;
function replaceAll(){
 dlg('Replace in all documents','<input type="text" id="xf" placeholder="Find" aria-label="Find"><input type="text" id="xrto" placeholder="Replace with" aria-label="Replace with"><label><input type="checkbox" id="xc"> Match case</label><label><input type="checkbox" id="xw"> Whole word</label><label><input type="checkbox" id="xr"> Regular expression (use $1 for groups)</label><p id="xn" role="status"></p>',
 [['Close'],['Undo last',()=>{if(!undoAll)toast('Nothing to undo');else{for(const [w,k,v,now] of undoAll)if(w[k]===now)w[k]=v;undoAll=null;loadActive();persist();toast('Undone')}return false}],
 ['Count',()=>{run(false);return false}],['Replace all',()=>{run(true);return false},1]]);
 function run(write){const q=document.getElementById('xf').value;if(!q)return;writeMode(ta.value);
  const g=i=>document.getElementById(i),RX=g('xr').checked,WW=g('xw').checked,to=g('xrto').value,log=[];let n=0,docs=0,re;
  try{const src=RX?q:q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),w=WW?'(?<![\\p{L}\\p{N}_])(?:'+src+')(?![\\p{L}\\p{N}_])':src,f=g('xc').checked?'g':'gi';try{re=new RegExp(w,f+'u')}catch(e){if(WW)throw e;re=new RegExp(w,f)}}catch(e){g('xn').textContent='Not a valid regular expression: '+e.message;return}
  for(const w of workspaces){let hit=0;for(const k of MODES){const v=w[k]||'',c=(v.match(re)||[]).length;if(!c)continue;hit+=c;
    if(write){w[k]=v.replace(re,RX?to:()=>to);log.push([w,k,v,w[k]])}}
   if(hit){n+=hit;docs++}}
  if(write&&n){undoAll=log;loadActive();persist()}
  document.getElementById('xn').textContent=(write?'Replaced ':'Found ')+n+' in '+docs+' document(s)'}}

/* Syntax tree (AST) view */
function tree(){
 if(mode==='js')return toast('The syntax tree covers HTML, CSS and Markdown');
 let left=1500;const box=el('div',{className:'tree'});
 const node=(label,kids)=>{if(!kids.length)return el('div',{textContent:label});const d=el('details',{open:left>1400},el('summary',{textContent:label}));d.append(...kids);return d};
 const dom=n=>{if(left--<0)return el('div',{textContent:'… (tree shortened)'});
  if(n.nodeType===3)return el('div',{textContent:'text "'+n.data.trim().slice(0,60)+'"'});
  const kids=[];for(const c of n.childNodes){if(left<0)break;if(c.nodeType===1||c.nodeType===3&&c.data.trim())kids.push(dom(c))}
  return node(n.nodeName.toLowerCase()+[...n.attributes].map(a=>' '+a.name+'="'+a.value.slice(0,30)+'"').join(''),kids)};
 const rule=r=>{if(left--<0)return el('div',{textContent:'…'});
  const kids=r.cssRules?[...r.cssRules].map(rule):[];
  if(r.style)for(const p of r.style)kids.push(el('div',{textContent:p+': '+r.style.getPropertyValue(p)}));
  return node(r.selectorText||r.cssText.split('{')[0],kids)};
 try{if(mode==='css'){const s=new CSSStyleSheet();s.replaceSync(ta.value);box.append(...[...s.cssRules].map(rule))}
  else{const src=mode==='md'?'<article>'+MD.render(ta.value)+'</article>':ta.value,d=new DOMParser().parseFromString(src,'text/html');
   box.append(dom(mode==='md'?d.querySelector('article'):d.documentElement))}
 }catch(e){return toast('Could not read this text')}
 dlg('Syntax tree','<div id="xt"></div>',[['Close']]);document.getElementById('xt').append(box)}

/* Keyboard shortcuts. Built-in keys can be changed: an action that gets another combination releases its old key (the app ignores it), a combination that another action already uses is refused. */
let keys=get('keys',{});
const combo=e=>/^(Control|Shift|Alt|Meta)$/.test(e.key)?'':[(e.ctrlKey||e.metaKey)&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift',e.code.replace(/^(Key|Digit)/,'')].filter(Boolean).join('+');
const dcombo=e=>e.altKey&&e.shiftKey?combo(e):[(e.ctrlKey||e.metaKey)&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift',e.key.length===1?e.key.toUpperCase():e.key].filter(Boolean).join('+');
const DEF={pv:['Ctrl+Enter'],exp:['Ctrl+S'],rep:['Ctrl+F','Ctrl+H'],go:['Ctrl+G'],fmt:['Alt+Shift+F'],fix:['Alt+Shift+C'],min:['Alt+Shift+M'],sta:['Alt+Shift+I'],rcn:['Alt+Shift+R'],spl:['Alt+Shift+P'],cmd:['Alt+Shift+K'],foc:['Alt+Shift+Z'],srch:['Ctrl+Shift+F']};
const FIXED={'Ctrl+Slash':'Comment lines','Ctrl+Space':'Autocomplete','Ctrl+B':'Bold (Markdown)','Ctrl+I':'Italic (Markdown)','Ctrl+K':'Link (Markdown)','Alt+ArrowUp':'Previous heading (Markdown)','Alt+ArrowDown':'Next heading (Markdown)','F2':'Next bookmark','Shift+F2':'Previous bookmark','Ctrl+F2':'Mark or unmark line'};
const myKey=a=>Object.keys(keys).find(k=>keys[k]===a&&!(DEF[a]||[]).includes(k));
function paint(){for(const a in DEF){const k=mn.querySelector('[data-a="'+a+'"] kbd');if(!k)continue;if(!k.dataset.def)k.dataset.def=k.textContent;const m=myKey(a);k.textContent=m?KEY(m):k.dataset.def}}
addEventListener('keydown',e=>{if(document.querySelector('.ov'))return;const c=combo(e);
 const b=keys[c]&&mn.querySelector('[data-a="'+keys[c]+'"]');
 const run=b?()=>b.click():c==='Ctrl+F2'?toggleMark:c==='F2'?()=>nextMark(1):c==='Shift+F2'?()=>nextMark(-1):null;
 if(run){e.preventDefault();e.stopImmediatePropagation();run();return}
 const d=dcombo(e);for(const x in DEF)if(myKey(x)&&DEF[x].includes(d)){e.stopImmediatePropagation();return}},true);
function shortcuts(){
 const rows=el('div',{className:'ol'}),msg=el('p',{className:'note',id:'xkm'});msg.setAttribute('role','status');
 const cur=a=>myKey(a)||(DEF[a]||[]).join(' / ');
 const nameOf=x=>x[0]==='#'?x.slice(1):((mn.querySelector('[data-a="'+x+'"]')||{}).firstChild||{}).textContent||x;
 const owner=(c,a)=>{if(keys[c]&&keys[c]!==a)return keys[c];for(const x in DEF)if(x!==a&&!myKey(x)&&DEF[x].includes(c))return x;return FIXED[c]?'#'+FIXED[c]:null};
 const refresh=()=>{rows.querySelectorAll('input').forEach(i=>{i.value=cur(i.dataset.a)});paint()};
 for(const b of mn.querySelectorAll('button[data-a]')){const a=b.dataset.a,name=b.firstChild.textContent;
  const inp=el('input',{type:'text',readOnly:true,className:'ibx',placeholder:'Press keys',value:cur(a)});inp.dataset.a=a;
  inp.setAttribute('aria-label','Shortcut for '+name);
  inp.onkeydown=e=>{if(e.key==='Tab'||e.key==='Escape')return;e.preventDefault();e.stopPropagation();
   const c=combo(e),clear=e.key==='Backspace'||e.key==='Delete';if(!clear&&(!c||!/Ctrl|Alt|^(Shift\+)?F\d/.test(c)))return;
   const drop=()=>{for(const k in keys)if(keys[k]===a)delete keys[k]};
   if(clear||(DEF[a]||[]).includes(c)){drop();set('keys',keys);refresh();msg.textContent=name+(DEF[a]?': original key restored ('+cur(a)+').':': shortcut removed.');return}
   const o=owner(c,a);if(o){msg.textContent=c+' is already used by '+nameOf(o)+'. Pick another combination.';return}
   drop();keys[c]=a;set('keys',keys);refresh();msg.textContent=name+': '+c+(DEF[a]?' (the original key no longer works).':'.')};
  rows.append(el('label',{},name,inp))}
 dlg('Custom shortcuts','<p class="note">Click a box and press new keys (use Ctrl, Alt or an F key). Backspace goes back to the original key. A combination that is already used is refused. Some keys belong to the browser.</p><div id="xk"></div>',[['Reset all',()=>{keys={};set('keys',keys);refresh();msg.textContent='All shortcuts are back to the original keys.';return false}],['Done',null,1]]);
 document.getElementById('xk').append(msg,rows)}
paint();
{const HELP={'Preview':'pv','Save as a file (Export)':'exp','Find & replace words':'rep','Go to line':'go','Find mistakes':'fix','Format code':'fmt','Minify code':'min','Code statistics':'sta','Recent files':'rcn','Split view preview':'spl','Command palette':'cmd','Focus mode':'foc','Search all documents':'srch'},_h=A.kbd;
 A.kbd=()=>{_h();document.querySelectorAll('.ov .kt tbody tr').forEach(tr=>{const th=tr.querySelector('th'),a=th&&HELP[th.textContent],k=tr.querySelector('kbd'),m=a&&myKey(a);if(m&&k)k.textContent=KEY(m)})}}

/* Menu entries */
/* Fast edit: the browser's text box is slow with millions of characters, so only one part of the text is put in a box at a time; the whole text stays in memory */
function fastEdit(){if(FE)return;if(SES.role){toast('End the live session first');return}
 const id=activeId,md=mode,L=ta.value.split('\n'),parts=[];let atLine=caretLine()-1,n=0,cur=0;
 for(let i=0;i<L.length;){let j=i,c=0;while(j<L.length&&j-i<600&&c<1e5)c+=L[j++].length+1;if(atLine>=i&&atLine<j)cur=parts.length;parts.push(L.slice(i,j).join('\n'));i=j}
 const area=el('textarea',{className:'ibx',spellcheck:false}),lab=el('span',{id:'fel'}),box=el('div',{className:'fe'});let changed=false,edited=false,timer=0;writeMode(ta.value);
 area.setAttribute('aria-label','Part of the text');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Fast edit');
 const full=()=>parts.join('\n'),lines=s=>countLines(s),
  show=k=>{cur=Math.max(0,Math.min(parts.length-1,k));let a=1;for(let i=0;i<cur;i++)a+=lines(parts[i]);area.value=parts[cur];area.setSelectionRange(0,0);area.scrollTop=0;lab.textContent='Part '+(cur+1)+' of '+parts.length+' · from line '+a;area.focus()},
  /* store what was typed in the document it came from; the big text box is only filled again on Done */
  commit=()=>{clearTimeout(timer);if(!changed)return;changed=false;const w=workspaces.find(w=>w.id===id);if(w){w[md]=full();w.mt=Date.now()}},
  close=()=>{commit();FE=null;box.remove();if(activeId!==id||mode!==md)return persist();
   if(edited){put(full());writeMode(ta.value);persist()}let at=0;for(let i=0;i<cur;i++)at+=parts[i].length+1;ta.focus();ta.setSelectionRange(at,at)},btn=(t,f)=>el('button',{type:'button',className:'btn',textContent:t,onclick:f});
 area.oninput=()=>{parts[cur]=area.value;changed=edited=true;clearTimeout(timer);timer=setTimeout(save,5000)};
 box.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();toast('Saved')}};
 const bar=el('div',{className:'vb'});bar.append(btn('◀ Previous',()=>show(cur-1)),lab,btn('Next ▶',()=>show(cur+1)),btn('Done',close));box.append(bar,area);document.body.append(box);
 FE={commit,close};show(cur)}
document.head.append(el('style',{textContent:'.fe{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;gap:6px;padding:8px;background:var(--bg)}.fe .vb{flex-wrap:wrap;align-items:center;gap:8px}.fe textarea{flex:1;width:100%;resize:none;white-space:pre;tab-size:2;font:var(--fs)/var(--lh) ui-monospace,Menlo,Consolas,monospace;color:var(--t);background:var(--bg)}'}));
function item(a,label,fn,small){A[a]=fn;const b=el('button',{},label);b.dataset.a=a;if(small)b.append(el('small',{textContent:small}));mn.insertBefore(b,mn.querySelector('[data-a=undo]'))}
item('xdir','Open folder…',pickFolder,'Pick which text files to open from a folder');
item('xrep','Replace in all documents…',replaceAll);
item('xwrap','Word wrap on/off',()=>view('wrap',!get('wrap',false)),'Keeps colours and line numbers (plain text for very big files)');
item('xmini','Minimap on/off',()=>view('mini',!get('mini',false)));
item('xfe','Fast edit (large files)',fastEdit,'Types quickly in very long texts, one part at a time');
item('xmk','Toggle bookmark',toggleMark,'Ctrl+F2. F2 goes to the next one');
item('xnx','Next bookmark',()=>nextMark(1));
item('xast','Syntax tree (AST)',tree,'HTML, CSS or Markdown structure');
item('xth','Editor theme',()=>{const n=Object.keys(TH),t=n[(n.indexOf(get('theme','Forest'))+1)%n.length];set('theme',t);theme(t);toast('Theme: '+t);later()},'Tap to switch between four themes');
item('xkeys','Custom shortcuts…',shortcuts);
mn.insertBefore(el('hr'),mn.querySelector('[data-a=undo]'));

/* Right-click menu (mouse only, so long-press on phones keeps the system menu) */
let pointer='mouse',ctx=null;
const shut=()=>{ctx?.remove();ctx=null};
ta.addEventListener('pointerdown',e=>pointer=e.pointerType);
ta.addEventListener('contextmenu',e=>{if(pointer!=='mouse'||e.shiftKey)return;e.preventDefault();shut();
 const sel=()=>ta.value.slice(ta.selectionStart,ta.selectionEnd);
 const copy=cut=>async()=>{if(!sel())return;try{await navigator.clipboard.writeText(sel());if(cut)document.execCommand('delete')}catch(x){toast('Clipboard is blocked')}};
 const act=a=>()=>mn.querySelector('[data-a="'+a+'"]').click();
 const list=[['Cut',copy(true)],['Copy',copy(false)],['Paste',async()=>{try{document.execCommand('insertText',false,await navigator.clipboard.readText())}catch(x){toast('Press Ctrl+V to paste')}}],['Select all',()=>ta.select()],
  ['Undo',act('undo')],['Redo',act('redo')],['Toggle bookmark',toggleMark],['Find & replace',act('rep')],['Format code',act('fmt')],['Find mistakes',act('fix')],['Preview',act('pv')]];
 ctx=el('div',{id:'ctx'},...list.map(([t,f])=>el('button',{type:'button',textContent:t,onclick:()=>{shut();ta.focus();f()}})));
 document.body.append(ctx);
 ctx.style.left=Math.max(4,Math.min(e.clientX,innerWidth-ctx.offsetWidth-4))+'px';
 ctx.style.top=Math.max(4,Math.min(e.clientY,innerHeight-ctx.offsetHeight-4))+'px'});
document.addEventListener('pointerdown',e=>{if(ctx&&!ctx.contains(e.target))shut()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});

/* Several cursors: Ctrl+D selects the next match, Alt+click adds a cursor */
let X=[],owner='',busy=false;
const layer=el('div',{id:'mcur'});layer.setAttribute('aria-hidden','true');ed.append(layer);
function dots(){layer.textContent='';if(owner!==key())X=[];if(!X.length)return;
 if(get('wrap',false)){if(!WL.on)return;
  for(const [a,b] of X){const L=ta.value.slice(0,a).split('\n'),n=L.length-1,c=L[n].length,e=b>a&&ta.value.slice(a,b).indexOf('\n')<0?c+b-a:c;
   for(const r of wlRects(n,c,e))layer.append(el('i',{style:`left:${r.x}px;top:${r.y}px;width:${Math.max(2,r.w)}px;height:${r.h}px`}))}
  return}
 const s=getComputedStyle(ta),lh=parseFloat(s.lineHeight),pad=parseFloat(s.paddingLeft),c=document.createElement('canvas').getContext('2d');
 c.font=s.fontSize+' '+s.fontFamily;const cw=c.measureText('0').width,wide=t=>t.replace(/\t/g,'  ').length;
 for(const [a,b] of X){const L=ta.value.slice(0,a).split('\n'),n=L.length-1;
  layer.append(el('i',{style:`left:${pad+wide(L[n])*cw-ta.scrollLeft}px;top:${n*lh-ta.scrollTop}px;width:${Math.max(2,(b-a)*cw)}px;height:${lh}px`}))}}
const drop=()=>{X=[];dots()};
function addNext(){const v=ta.value;let a=ta.selectionStart,b=ta.selectionEnd;
 if(a===b){while(a&&/[\w$-]/.test(v[a-1]))a--;while(/[\w$-]/.test(v[b]||''))b++;ta.setSelectionRange(a,b);return}
 if(owner!==key())X=[];owner=key();
 const q=v.slice(a,b),used=new Set([a,...X.map(r=>r[0])]);
 let p=v.indexOf(q,Math.max(b,...X.map(r=>r[1])));if(p<0)p=v.indexOf(q);while(p>=0&&used.has(p))p=v.indexOf(q,p+1);
 if(p<0)return toast('No more matches');X.push([p,p+q.length]);dots();toast(X.length+1+' selections')}
const all=()=>[[ta.selectionStart,ta.selectionEnd],...X].sort((p,q)=>p[0]-q[0]);
function edit(ins,del){const v=ta.value,ends=[];let out='',last=0;
 for(let [a,b] of all()){if(a===b){if(del<0)a--;if(del>0)b++}a=Math.max(a,last);b=Math.min(Math.max(a,b),v.length);
  out+=v.slice(last,a)+ins;ends.push(out.length);last=b}
 busy=true;put(out+v.slice(last));busy=false;
 ta.setSelectionRange(ends[0],ends[0]);X=ends.slice(1).map(p=>[p,p]);dots()}
addEventListener('keydown',e=>{if(e.target!==ta)return;
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyD'){e.preventDefault();e.stopImmediatePropagation();return addNext()}
 if(!X.length||/^(Shift|Control|Alt|Meta|Unidentified)$/.test(e.key)||e.isComposing)return;
 if(e.ctrlKey||e.metaKey||e.altKey)return drop();
 const act=e.key.length===1?()=>edit(e.key,0):e.key==='Enter'?()=>edit('\n',0):e.key==='Backspace'?()=>edit('',-1):e.key==='Delete'?()=>edit('',1):null;
 if(act){e.preventDefault();e.stopImmediatePropagation();act()}else drop()},true);
/* Typing with several cursors. Edits the browser makes itself (paste, cut, drop, a phone keyboard) are copied to the other cursors afterwards; during an IME composition the text is not touched (changing it would cancel the composition) and the finished text is copied when the composition ends. */
let pend=null,comp=null,composing=false,tapKeep=null;
function applyAt(base,cur,ins,db,da){let out='',last=0;const ends=[];
 for(const [a0,b0] of cur){const a=Math.max(last,a0-db),b=Math.min(base.length,Math.max(a,b0+da));out+=base.slice(last,a)+ins;ends.push(out.length);last=b}
 return{text:out+base.slice(last),ends}}
function mirror(pre){
 const now=ta.value,v=pre.v;if(now===v||!pre.X.length)return;
 let p=0;const lim=Math.min(pre.a,v.length,now.length);while(p<lim&&v[p]===now[p])p++;
 let s=0;const sl=Math.min(v.length-pre.b,now.length-p);while(s<sl&&v[v.length-1-s]===now[now.length-1-s])s++;
 const q=v.length-s,ins=now.slice(p,now.length-s);
 const cur=[[pre.a,pre.b],...pre.X].sort((x,y)=>x[0]-y[0]),r=applyAt(v,cur,ins,pre.a-p,q-pre.b),i=cur.findIndex(c=>c[0]===pre.a&&c[1]===pre.b);
 busy=true;put(r.text);busy=false;ta.setSelectionRange(r.ends[i],r.ends[i]);X=r.ends.filter((_,k)=>k!==i).map(e=>[e,e]);dots()}
ta.addEventListener('compositionstart',()=>{composing=true;comp=X.length?{v:ta.value,a:ta.selectionStart,b:ta.selectionEnd,X:X.map(r=>r.slice())}:null},true);
ta.addEventListener('compositionend',()=>{composing=false;const c=comp;comp=null;if(c)setTimeout(()=>mirror(c),0)},true);
ta.addEventListener('beforeinput',e=>{if(busy||!X.length)return;
 const t=e.inputType;if(composing||e.isComposing||t==='insertCompositionText')return;
 if(t.startsWith('history'))return drop();
 const ins=t==='insertText'?e.data:t==='insertLineBreak'?'\n':t.startsWith('delete')?'':null;
 if(ins!==null&&e.cancelable){e.preventDefault();edit(ins,t.includes('Backward')?-1:t.includes('Forward')?1:0);return}
 pend={v:ta.value,a:ta.selectionStart,b:ta.selectionEnd,X:X.map(r=>r.slice())}},true);
ta.addEventListener('input',e=>{const c=pend;pend=null;if(!c||busy||composing||e.isComposing)return;mirror(c)},true);
ta.addEventListener('pointerdown',e=>{tapKeep=e.pointerType==='touch'&&document.activeElement!==ta&&X.length?[ta.selectionStart,ta.selectionEnd]:null},true);
ta.addEventListener('click',()=>{if(tapKeep){const r=tapKeep;tapKeep=null;setTimeout(()=>ta.setSelectionRange(r[0],r[1]))}},true);
ta.addEventListener('mousedown',e=>{if(!e.altKey){if(tapKeep)return;return drop()}if(owner!==key())X=[];owner=key();X.push([ta.selectionStart,ta.selectionEnd]);setTimeout(dots)});
ta.addEventListener('scroll',dots);
function addLine(dir){
 if(owner!==key())X=[];owner=key();
 const v=ta.value,cs=all(),ref=dir<0?cs[0][0]:cs[cs.length-1][1],ls=v.lastIndexOf('\n',ref-1)+1,col=ref-ls;let ts,te;
 if(dir<0){if(!ls){ta.focus();return toast('No line above')}te=ls-1;ts=v.lastIndexOf('\n',te-1)+1}
 else{const e=v.indexOf('\n',ref);if(e<0){ta.focus();return toast('No line below')}ts=e+1;te=v.indexOf('\n',ts);if(te<0)te=v.length}
 const pos=ts+Math.min(col,te-ts);
 if(!cs.some(c=>c[0]===pos&&c[1]===pos)){X.push([pos,pos]);dots()}
 ta.focus({preventScroll:true});toast(X.length+1+' cursors')}
function matches(){
 const v=ta.value;let a=ta.selectionStart,b=ta.selectionEnd;
 if(a===b){while(a&&/[\w$-]/.test(v[a-1]))a--;while(/[\w$-]/.test(v[b]||''))b++;if(a===b){ta.focus();return toast('Select some text or put the cursor in a word first')}}
 const q=v.slice(a,b),out=[];for(let p=v.indexOf(q);p>=0&&out.length<2000;p=v.indexOf(q,p+q.length))out.push([p,p+q.length]);
 const i=Math.max(0,out.findIndex(r=>r[0]===a));owner=key();ta.setSelectionRange(out[i][0],out[i][1]);X=out.filter((_,k)=>k!==i);dots();ta.focus({preventScroll:true});toast(out.length+' selections')}
item('xmc','Select next match (several cursors)',addNext,'Ctrl+D. Alt+click adds a cursor');
item('xmu','Add cursor above',()=>addLine(-1),'Several cursors without a keyboard');
item('xmd','Add cursor below',()=>addLine(1),'Several cursors without a keyboard');
item('xma','Select all matches',matches,'Every place the selected text or word appears');
item('xmx','Back to one cursor',()=>{drop();ta.focus({preventScroll:true});toast('Back to one cursor')});

/* Picture caption, size and alignment */
function picture(){
 const v=ta.value,p=ta.selectionStart,a=v.lastIndexOf('\n',p-1)+1,b=(v.indexOf('\n',p)+1||v.length+1)-1,line=v.slice(a,b);
 const re=/<div align="\w+"><figure><img [^>]*>.*?<\/figure><\/div>|!\[([^\]]*)\]\(<?([^)\s>]+)[^)]*\)/,m=re.exec(line);
 if(!m)return toast('Put the cursor on the line that has the picture');
 const old=new DOMParser().parseFromString(m[0],'text/html'),img=old.querySelector('img');
 const src=img?img.getAttribute('src'):m[2],alt=img?img.alt:m[1];
 dlg('Picture','<input type="text" id="pc" placeholder="Caption" aria-label="Caption"><label class="fl">Width<select id="pw"><option>25%</option><option>50%</option><option>75%</option><option selected>100%</option></select></label><label class="fl">Align<select id="pa"><option>left</option><option selected>center</option><option>right</option></select></label>',
 [['Cancel'],['Apply',()=>{const q=s=>document.getElementById(s).value,fig=el('figure',{},el('img',{}));
  Object.entries({src,alt,width:q('pw')}).forEach(([k,x])=>fig.firstChild.setAttribute(k,x));
  if(q('pc'))fig.append(el('figcaption',{textContent:q('pc')}));
  const box=el('div',{},fig);box.setAttribute('align',q('pa'));
  put(v.slice(0,a)+line.replace(re,()=>box.outerHTML)+v.slice(b))},1]]);
 document.getElementById('pc').value=old.querySelector('figcaption')?.textContent||''}

const mdOnly=fn=>()=>mode==='md'?fn():toast('Open a Markdown document first');
item('xpic','Picture caption and size…',mdOnly(picture));
item('xmg','Merge table cells…',mdOnly(()=>tblDlg()),'Opens the table editor: select cells, then Merge cells');

/* Restyle: true black, pine edges, rounded controls, underlined tabs */
document.head.append(el('style',{textContent:`
#mcur{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3}#mcur i{position:absolute;background:#54a96d55;border-left:2px solid var(--l)}
:root{--bg:#020704;--p:#07150d;--b:#1b3b28;--g:#3f9a62}
header,#eb,#lm,#mt,#sb{background:var(--bg)}
header span{color:var(--l);font-weight:700;letter-spacing:1.5px}
#sw,#sw button,#es,#na,#mt button,.ibx,.bt button{border-radius:999px}
#es,#na,#mt button{background:var(--p);border-color:transparent}
#lm{padding:0 7px}#lm button{border:0;border-bottom:2px solid transparent;border-radius:0;font-size:12px}
#lm button.active{background:none;color:var(--l);border-bottom-color:var(--g)}
#mn{border-radius:16px;padding:8px}#mn button{border-radius:10px}
.bx{border-radius:18px;padding:16px;border-color:var(--g)}
#fdl{max-height:38vh;overflow:auto;margin:6px 0}.fdd{margin-top:6px;color:var(--g);font-size:12px}.fdr{display:flex;align-items:center;gap:6px;padding:2px 0}.fdr small{margin-left:auto;opacity:.8}.fdr[hidden],.fdd[hidden]{display:none}`}));
})();

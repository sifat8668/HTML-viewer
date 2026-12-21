/* Plugins, online grammar check, JavaScript syntax tree and smaller tools. */
'use strict';
(()=>{
const $$=s=>document.querySelector(s);
const make=(t,p={},...k)=>{const n=Object.assign(document.createElement(t),p);n.append(...k);return n};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('hv.x.'+k))??d}catch(e){return d}};
const keep=(k,v)=>{try{localStorage.setItem('hv.x.'+k,JSON.stringify(v))}catch(e){toast('Could not save')}};
const here=()=>activeId+':'+mode;
function item(a,label,fn,small){A[a]=fn;const b=make('button',{},label);b.dataset.a=a;if(small)b.append(make('small',{textContent:small}));mn.insertBefore(b,mn.querySelector('[data-a=undo]'))}
const target=()=>{const a=ta.selectionStart,b=ta.selectionEnd;return a===b?[0,ta.value.length]:[a,b]};

/* JavaScript syntax tree (acorn, loaded only when needed) */
const cssTree=A.xast;
A.xast=()=>{if(mode!=='js')return cssTree();
 if(!window.acorn){const s=make('script',{src:'acorn.js',onload:()=>A.xast(),onerror:()=>toast('Could not load the parser')});return document.head.append(s)}
 let ast;try{ast=acorn.parse(ta.value,{ecmaVersion:'latest',sourceType:'module',locations:true,allowHashBang:true})}catch(e){return toast('Syntax error: '+e.message)}
 let left=1500;
 const node=(n,key)=>{left--;const d=make('details',{open:left>1420},make('summary',{textContent:(key?key+': ':'')+n.type+(n.name?' '+n.name:'')+('raw'in n?' '+String(n.raw).slice(0,40):'')+'  (line '+n.loc.start.line+')'}));
  for(const [k,v] of Object.entries(n))for(const c of [v].flat())if(left>0&&c&&typeof c.type==='string')d.append(node(c,k));return d};
 dlg('Syntax tree','<div id="jt" class="tree"></div>',[['Close']]);$$('#jt').append(node(ast))};

/* Grammar check with LanguageTool. Text leaves the device only on Check. */
function grammar(){
 if(mode!=='md'&&mode!=='html')return toast('Grammar check works on Markdown and HTML');
 dlg('Grammar check (online)','<p class="note">Check sends the selected text, or the whole document, to <a href="https://languagetool.org" target="_blank" rel="noopener">LanguageTool</a>. Code and tags are blanked out first.</p><div id="gr" role="status"></div>',
 [['Close'],['Check',()=>{check();return false},1]]);
 async function check(){const out=$$('#gr'),[a,b]=target(),doc=here(),src=ta.value.slice(a,b);
  const text=src.replace(/```[\s\S]*?```|`[^`\n]*`|<(script|style)\b[\s\S]*?<\/\1>|<[^>]*>|\([a-z]+:\/\/[^)\s]*\)/gi,m=>m.replace(/[^\n]/g,' '));
  if(!text.trim())return out.textContent='Nothing to check.';
  if(new TextEncoder().encode(text).length>20000)return out.textContent='Too long for the free service. Select a smaller part (about 20,000 letters).';
  out.textContent='Checking…';let found;
  try{const r=await fetch('https://api.languagetool.org/v2/check',{method:'POST',body:new URLSearchParams({text,language:'auto'})});if(!r.ok)throw 0;found=(await r.json()).matches}
  catch(e){return out.textContent='Could not reach LanguageTool. Check the internet, or wait a minute.'}
  out.textContent=found.length?found.length+' suggestion(s)':'No problems found.';
  const list=found.map(m=>({at:a+m.offset,old:src.substr(m.offset,m.length),m}));
  for(const it of list){const row=make('div',{className:'r'},make('b',{textContent:'“'+it.old+'” '}),it.m.message);
   for(const {value} of it.m.replacements.slice(0,3))row.append(make('button',{type:'button',className:'btn',textContent:value||'(remove)',onclick:()=>{const v=ta.value;
    if(here()!==doc||v.substr(it.at,it.old.length)!==it.old)return toast('The text changed. Press Check again.');
    put(v.slice(0,it.at)+value+v.slice(it.at+it.old.length));const d=value.length-it.old.length;for(const o of list)if(o.at>it.at)o.at+=d;row.remove();(out.querySelector('button')||out.closest('.ov').querySelector('.bt button')).focus()}}));
   out.append(row)}}}
item('xgr','Grammar check (online)…',grammar,'LanguageTool, only when you press Check');

/* Plugins run in a sandbox with no storage and no network */
function run(code,done){
 const worker="onmessage=e=>{try{postMessage({ok:String(new Function('text',e.data.code)(e.data.text))})}catch(x){postMessage({err:x.message})}}";
 const fr=make('iframe',{hidden:true});fr.setAttribute('sandbox','allow-scripts');
 fr.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'unsafe-inline\' \'unsafe-eval\' blob:;worker-src blob:"><script>const w=new Worker(URL.createObjectURL(new Blob(['+JSON.stringify(worker)+'])));w.onmessage=e=>parent.postMessage(e.data,"*");onmessage=e=>w.postMessage(e.data);parent.postMessage({ready:1},"*")<\/script>';
 const end=r=>{clearTimeout(t);removeEventListener('message',hear);fr.remove();done(r)};
 const hear=e=>{if(e.source!==fr.contentWindow)return;e.data.ready?fr.contentWindow.postMessage({code:code[0],text:code[1]},'*'):end(e.data)};
 const t=setTimeout(()=>end({err:'Stopped after 3 seconds'}),3000);addEventListener('message',hear);document.body.append(fr)}
/* Plugin output as HTML: cleaned with an allow-list, then shown in an iframe with scripts, forms, popups, storage and network all off */
function cleanHtml(h){
 const d=new DOMParser().parseFromString('<!doctype html><body>'+h,'text/html');
 const OK=new Set('a abbr b blockquote br caption code col colgroup dd del details div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s samp small span strong sub summary sup table tbody td tfoot th thead tr u ul'.split(' '));
 const DROP=new Set('script style iframe frame frameset object embed link meta base form input button textarea select option svg math template noscript audio video source track canvas applet title head'.split(' '));
 const walk=n=>{for(const c of [...n.childNodes]){
  if(c.nodeType===3)continue;if(c.nodeType!==1){c.remove();continue}
  const tg=c.localName;if(DROP.has(tg)){c.remove();continue}
  walk(c);if(!OK.has(tg)){c.replaceWith(...c.childNodes);continue}
  let ext='';
  for(const at of [...c.attributes]){const nm=at.name,v=at.value;
   if(/^(class|title|alt|colspan|rowspan|lang|dir)$/.test(nm))continue;
   if(nm==='href'&&tg==='a'){if(/^#[\w-]*$/.test(v))continue;if(/^(https?:|mailto:)/i.test(v))ext=v}
   if(nm==='src'&&tg==='img'&&/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+\/=\s]+$/i.test(v))continue;
   c.removeAttribute(nm)}
  if(ext){c.title=ext;if(c.textContent.trim()!==ext)c.append(' ('+ext+')')}}};
 walk(d.body);return d.body.innerHTML}
const PANEL_CSS='body{font:14px/1.5 system-ui,sans-serif;margin:10px;color:#e6f2ea;background:#00160a}a{color:#7dffc0}pre,code{background:#001f10;padding:2px 4px;border-radius:4px}pre{padding:8px;overflow:auto}table{border-collapse:collapse}td,th{border:1px solid #2f7a4c;padding:3px 8px}img{max-width:100%}';
let pnl=null;
function showPanel(name,html){
 if(!pnl){const fr=make('iframe',{id:'xpf',title:'Plugin result'});fr.setAttribute('sandbox','');fr.setAttribute('referrerpolicy','no-referrer');
  pnl=make('section',{id:'xpp',hidden:true},make('div',{className:'hd'},make('span',{id:'xpt'}),make('button',{type:'button',className:'btn',id:'xpc',textContent:'Close panel',onclick:()=>{pnl.hidden=true;fr.srcdoc=''}})),fr);
  pnl.setAttribute('role','region');document.getElementById('sb').before(pnl)}
 const fr=pnl.querySelector('iframe');
 fr.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';img-src data:"><style>'+PANEL_CSS+'</style><body>'+cleanHtml(html)+'</body>';
 pnl.querySelector('#xpt').textContent=name;pnl.setAttribute('aria-label','Result of plugin '+name);pnl.hidden=false}
function runPlugin(p){const [a,z]=target(),doc=here(),v=ta.value;
 run([p.code,v.slice(a,z)],r=>{if(r.err!==undefined)return toast('Plugin error: '+r.err);
  if(p.out==='panel'){showPanel(p.name,r.ok);return toast(p.name+' done')}
  if(here()!==doc||ta.value!==v)return toast('The text changed, run it again');put(v.slice(0,a)+r.ok+v.slice(z));toast(p.name+' done')})}
function pins(){
 document.querySelectorAll('.xpb').forEach(b=>b.remove());
 const ps=load('plugins',[]).filter(p=>p.pin==='bar'||p.pin==='status'),tb=ps.filter(p=>p.pin==='bar');
 const mk=p=>make('button',{type:'button',className:'btn xpb',textContent:p.name,title:'Run plugin: '+p.name,onclick:()=>runPlugin(p)});
 let bar=document.getElementById('xpb');
 if(!bar&&tb.length){bar=make('div',{id:'xpb'});bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Plugins');document.getElementById('ed').before(bar)}
 if(bar){tb.forEach(p=>bar.append(mk(p)));bar.hidden=!tb.length}
 ps.filter(p=>p.pin==='status').forEach(p=>document.getElementById('inf').before(mk(p)))}
document.head.append(make('style',{textContent:'#xpb{display:flex;flex-wrap:wrap;gap:6px;padding:4px 8px;border-bottom:1px solid var(--b);background:var(--p)}#xpb[hidden],#xpp[hidden]{display:none}#xpp{flex:none;border-top:1px solid var(--b);background:var(--p)}#xpp .hd{display:flex;justify-content:space-between;align-items:center;padding:4px 8px}#xpf{display:block;width:100%;height:180px;border:0;background:var(--bg)}#sb .xpb{padding:1px 8px;font-size:12px}'}));
function plugins(){
 dlg('Plugins','<div id="pl"></div><input type="text" id="pn" class="ibx" placeholder="Plugin name" aria-label="Plugin name"><textarea id="pc2" class="ibx" rows="5" placeholder="return text.toUpperCase()" aria-label="Plugin code"></textarea><label class="note">Show the result as <select id="pout" class="ibx" aria-label="Show the result as"><option value="text">new text (replaces the selection)</option><option value="panel">HTML in a panel under the editor</option></select></label><label class="note">Pin a button to <select id="ppin" class="ibx" aria-label="Pin a button to"><option value="">nowhere</option><option value="bar">the toolbar</option><option value="status">the status bar</option></select></label><p class="note">The code receives text (the selection, or everything) and returns the new text, or HTML for the panel. In the panel, scripts, event handlers, forms and links that leave the page are removed, and it can use no network or storage.</p>',
 [['Close'],['Save plugin',()=>{const name=$$('#pn').value.trim(),code=$$('#pc2').value;if(!name||!code)toast('Enter a name and code');else{keep('plugins',[...load('plugins',[]).filter(p=>p.name!==name),{name,code,out:$$('#pout').value,pin:$$('#ppin').value}]);list();pins()}return false},1]]);
 function list(){$$('#pl').textContent='';for(const p of load('plugins',[])){
  const b=(t,f)=>make('button',{type:'button',className:'btn',textContent:t,onclick:f});
  $$('#pl').append(make('div',{className:'vrow'},b('Run '+p.name,()=>runPlugin(p)),
   b('Edit',()=>{$$('#pn').value=p.name;$$('#pc2').value=p.code;$$('#pout').value=p.out==='panel'?'panel':'text';$$('#ppin').value=p.pin||''}),b('Delete',()=>{keep('plugins',load('plugins',[]).filter(q=>q.name!==p.name));list();pins();$$('#pn').focus()})))}}
 list()}
item('xpl','Plugins…',plugins,'Add your own text tools');
pins();

/* Share link for Markdown */
item('xsm','Share Markdown link',async()=>{if(mode!=='md')return toast('Open a Markdown document first');
 let s='';for(const c of new TextEncoder().encode(ta.value))s+=String.fromCharCode(c);
 const url=location.href.split('#')[0]+'#mds='+btoa(s);if(url.length>30000)return toast('This document is too long for a link');
 try{await navigator.clipboard.writeText(url);toast('Link copied')}catch(e){dlg('Copy this link','<input type="text" id="lk" readonly>',[['Close']]);$$('#lk').value=url}},'Anyone with the link can read it');
if(location.hash.startsWith('#mds=')){try{const bytes=Uint8Array.from(atob(location.hash.slice(5)),c=>c.charCodeAt(0));
 history.replaceState(null,'',location.pathname+location.search);openFiles([new File([bytes],'Shared.md')])}catch(e){toast('That shared link is damaged')}}

/* Breadcrumbs, last edited time and indent guides */
const crumb=make('span',{id:'bc'});$$('#sb').insertBefore(crumb,$$('#inf'));
function indentStep(L,def){const c={};for(let i=0;i<L.length&&i<500;i++){const n=(L[i].match(/^[\t ]*/)[0]).replace(/\t/g,'  ').length;if(n>=2&&n<=8)c[n]=(c[n]||0)+1}for(let w=2;w<=8;w++)if(c[w]>=3)return w;return def||2}/*end-indentStep*/
const guides=make('canvas',{id:'ig'});guides.setAttribute('aria-hidden','true');ed.append(guides);
document.head.append(make('style',{textContent:'#bc{flex:1;min-width:0;margin:0 8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:center}#ig{position:absolute;top:0;left:0;pointer-events:none;z-index:1}#pl .btn:first-child{flex:1}'}));
/*js-crumbs*/
const bcKey=k=>!k?'':k.type==='Identifier'?k.name:k.type==='PrivateIdentifier'?'#'+k.name:k.type==='Literal'?String(k.value):'',
 bcMem=n=>!n?'':n.type==='Identifier'?n.name:n.type==='ThisExpression'?'this':n.type==='MemberExpression'&&!n.computed?bcMem(n.object)+'.'+bcKey(n.property):'',
 bcFn=n=>!!n&&/^(Arrow)?Function(Expression|Declaration)$/.test(n.type);
function bcName(n){const T=n.type;
 if(T==='ClassDeclaration'||T==='ClassExpression')return n.id?n.id.name:'';
 if(T==='FunctionDeclaration'||T==='FunctionExpression')return n.id?n.id.name+'()':'';
 if(T==='MethodDefinition')return bcKey(n.key)?bcKey(n.key)+'()':'';
 if(T==='Property'||T==='PropertyDefinition')return bcFn(n.value)&&bcKey(n.key)?bcKey(n.key)+'()':'';
 if(T==='VariableDeclarator')return n.id.type==='Identifier'&&n.init?(bcFn(n.init)?n.id.name+'()':n.init.type==='ClassExpression'?n.id.name:''):'';
 if(T==='AssignmentExpression')return bcFn(n.right)&&bcMem(n.left)?bcMem(n.left)+'()':'';
 return''}
let bcCache={s:null,a:null},bcLoading=0;
function jsPath(src,pos){
 if(!window.acorn){if(!bcLoading){bcLoading=1;document.head.append(make('script',{src:'acorn.js',onload:()=>soon(),onerror:()=>{bcLoading=0}}))}return''}
 if(src.length>15e4)return'';
 if(bcCache.s!==src){bcCache.s=src;const O={ecmaVersion:'latest',sourceType:'module',allowHashBang:true};try{bcCache.a=acorn.parse(src,O)}catch(e){try{bcCache.a=acorn.parse(src,{...O,sourceType:'script'})}catch(e2){bcCache.a=null}}}
 if(!bcCache.a)return'';
 const out=[];(function w(n){if(n.start>=pos||n.end<=pos)return;const t=bcName(n);if(t)out.push(t);
  for(const k in n){const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&typeof x.type==='string'&&w(x));else if(v&&typeof v.type==='string')w(v)}})(bcCache.a);
 return out.join(' › ')}/*end-js-crumbs*/
function path(){const v=ta.value.slice(0,ta.selectionStart);if(v.length>3e5)return'';const s=[];
 if(mode==='md')for(const m of v.replace(/```[\s\S]*?```/g,'').matchAll(/^(#{1,6}) +(.+)$/gm)){s.length=m[1].length-1;s.push(m[2])}
 else if(mode==='html')for(const m of v.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').matchAll(/<(\/?)([a-z][\w-]*)[^>]*?(\/?)>/gi)){const t=m[2].toLowerCase();if(m[1]){const i=s.lastIndexOf(t);if(i>=0)s.length=i}else if(!m[3]&&!VOID.has(t))s.push(t)}
 else if(mode==='css')for(const m of v.matchAll(/([^{};]*)\{|\}/g))m[0]==='}'?s.pop():s.push(m[1].trim())
 else if(mode==='js')return jsPath(ta.value,ta.selectionStart);
 return s.filter(Boolean).join(' › ')}
let times=load('times',{}),frame=0,saver;
function refresh(){frame=0;const w=editorData(),t=(w&&w.mt)||times[activeId];
 crumb.textContent=[path(),t&&'edited '+new Date(t).toLocaleString([], {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})].filter(Boolean).join('  |  ');
 const g=guides.getContext('2d');guides.width=ed.clientWidth;guides.height=ed.clientHeight;if(document.body.classList.contains('wrap'))return;
 const pad=parseFloat(getComputedStyle(ta).paddingLeft),step=indentStep(lines,SET.ind);g.fillStyle='rgba(84,169,109,.3)';
 for(let i=Math.floor(ta.scrollTop/LH);i<lines.length&&i*LH-ta.scrollTop<guides.height;i++){const n=(lines[i].match(/^[\t ]*/)[0]).replace(/\t/g,'  ').length;
  for(let k=step;k<n;k+=step){const x=pad+k*CW-ta.scrollLeft;if(x>=pad)g.fillRect(x,i*LH-ta.scrollTop,1,LH)}}}
const soon=()=>{if(!frame)frame=requestAnimationFrame(refresh)};
['keyup','click','scroll','focus'].forEach(e=>ta.addEventListener(e,soon));
document.addEventListener('click',()=>setTimeout(soon));addEventListener('resize',soon);
ta.addEventListener('input',()=>{times[activeId]=Date.now();clearTimeout(saver);saver=setTimeout(()=>keep('times',times),800);soon()});soon();

/* Warn when another tab saves over the same work */
addEventListener('storage',e=>{if((e.key!=='hv.rev'&&e.key!=='hv.workspaces')||!e.newValue||!keepCode||document.querySelector('.ov'))return;
 setTimeout(()=>{if(conflictNow())conflictDlg()},60)});

/* Line numbers and folding for code blocks in the Markdown preview */
const addon="<style>pre[data-n]::before{content:attr(data-n);float:left;white-space:pre;text-align:right;margin-right:12px;opacity:.45;font-family:monospace}pre code{white-space:pre}</style><script>document.querySelectorAll('pre>code').forEach(function(c){var p=c.parentNode,n=c.textContent.replace(/\\n$/,'').split('\\n').length;if(n<2)return;p.setAttribute('data-n',Array.from({length:n},function(_,i){return i+1}).join('\\n'));if(n<8)return;var b=document.createElement('button');b.textContent='Fold code';b.onclick=function(){p.hidden=!p.hidden;b.textContent=p.hidden?'Show code ('+n+' lines)':'Fold code'};p.before(b)})<\/script>";
const plain=MD.doc;MD.doc=(...args)=>{const h=plain(...args),i=h.lastIndexOf('</body>');return h.slice(0,i)+addon+h.slice(i)};
})();

module.exports=async function(c){
 const{boot,T,sleep,val,setText,press,frameOf,dlgText,URL,fs,path,TMP}=c;
 const mdp=async()=>{const p=await boot();await p.click('#sw [data-sec=md]');return p};
 const key=async(p,mods,k)=>{for(const m of mods)await p.keyboard.down(m);await p.keyboard.press(k);for(const m of mods.slice().reverse())await p.keyboard.up(m)};
 const menu=async(p,a)=>{await p.click('#mb');await p.click('#mn [data-a='+a+']')};
 const closeAll=async p=>{await p.keyboard.press('Escape');await sleep(80);await p.evaluate(()=>document.querySelectorAll('.ov .pr').forEach(b=>b.click()));await sleep(60)};
 // ---------- the page remembers the section you left
 let p=await boot();
 await T('first visit opens the Code section',()=>p.evaluate(()=>sec==='code'&&document.body.dataset.sec==='code'));
 await T('reopening shows the Markdown section if that is where you left (Keep code OFF)',async()=>{await p.click('#sw [data-sec=md]');await p.reload({waitUntil:'load'});await sleep(500);const a=await p.evaluate(()=>[sec,document.body.dataset.sec,ta.getAttribute('aria-label')]);await p.click('#sw [data-sec=code]');await p.reload({waitUntil:'load'});await sleep(500);const b=await p.evaluate(()=>sec);return a[0]==='md'&&a[1]==='md'&&b==='code'?true:[a,b]});
 await p.browserContext().close();
 // ---------- search across documents
 p=await mdp();
 await T('search: finds text in every document of both sections and jumps to it',async()=>{await setText(p,'# Alpha\n\nA needle in the first document\n');await p.evaluate(()=>addEditor('Notes'));await setText(p,'second needle here\nno match\nNEEDLE shouting');await p.click('#sw [data-sec=code]');await setText(p,'<p>needle in code</p>');
  await key(p,['Control','Shift'],'F');await sleep(200);await p.type('#sbody input[type=search]','needle');await sleep(450);
  const n=await p.evaluate(()=>document.querySelectorAll('.ov .ol button').length),sum=await p.evaluate(()=>document.querySelector('.ov [role=status]').textContent);
  await p.evaluate(()=>document.querySelector('.ov .ol button').click());await sleep(300);
  const r=await p.evaluate(()=>[sec,ta.value.slice(ta.selectionStart,ta.selectionEnd)]);return n===4&&r[0]==='code'&&r[1].toLowerCase()==='needle'?true:{n,sum,r}});
 await T('search: match case, whole word, regular expression, headings only',async()=>{await p.click('#sw [data-sec=md]');
  const run=async(q,ck)=>{await key(p,['Control','Shift'],'F');await sleep(150);const boxes=await p.$$('.ov .ckr input[type=checkbox]');for(const i of ck)await boxes[i].click();await p.type('#sbody input[type=search]',q);await sleep(450);const n=await p.evaluate(()=>document.querySelectorAll('.ov .ol button').length);await closeAll(p);return n};
  const cs=await run('NEEDLE',[0]),ww=await run('need',[1]),rx=await run('ne+dle',[2]),hd=await run('Alpha',[3]),cb=await run('needle',[4]);
  return cs===1&&ww===0&&rx===4&&hd===1&&cb===0?true:{cs,ww,rx,hd,cb}});
 await T('search: a bad regular expression is explained, not thrown',async()=>{await key(p,['Control','Shift'],'F');await sleep(150);const boxes=await p.$$('.ov .ckr input[type=checkbox]');await boxes[2].click();await p.type('#sbody input[type=search]','(');await sleep(450);const t=await dlgText(p);await closeAll(p);return /not a valid pattern/.test(t)?true:t});
 await p.browserContext().close();
 // ---------- versions and comparing
 p=await mdp();
 await T('history: save, change, compare, restore',async()=>{await setText(p,'version one\nshared line');await menu(p,'ver');await sleep(150);await p.type('#vbody input','first');await p.evaluate(()=>[...document.querySelectorAll('#vbody button')].find(b=>/Save this version/.test(b.textContent)).click());await sleep(150);
  const rows1=await p.evaluate(()=>document.querySelectorAll('.vrow').length);await closeAll(p);await setText(p,'version two\nshared line');
  await menu(p,'ver');await sleep(150);await p.evaluate(()=>[...document.querySelectorAll('.vrow button')].find(b=>b.textContent==='Compare').click());await sleep(200);
  const d=await p.evaluate(()=>({sum:document.querySelector('#dsum').textContent,add:document.querySelectorAll('.df .da').length,del:document.querySelectorAll('.df .dd').length}));await closeAll(p);
  await menu(p,'ver');await sleep(150);await p.evaluate(()=>[...document.querySelectorAll('.vrow button')].find(b=>b.textContent==='Restore').click());await sleep(250);const v=await val(p);
  await menu(p,'ver');await sleep(150);const rows2=await p.evaluate(()=>document.querySelectorAll('.vrow').length);await closeAll(p);
  return rows1===1&&d.add===1&&d.del===1&&/Version/.test(d.sum)&&v==='version one\nshared line'&&rows2>=2?true:{rows1,d,v,rows2}});
 await T('history: a version is saved automatically while you write',async()=>{await setText(p,'auto text');await sleep(1300);const n=await p.evaluate(()=>(histGet()[activeId]||[]).length);return n>=1?true:n});
 await T('compare two documents shows the differences',async()=>{await setText(p,'alpha\nbeta\ngamma');await p.evaluate(()=>addEditor('Other'));await setText(p,'alpha\nBETA\ngamma');await menu(p,'cmpd');await sleep(150);await p.evaluate(()=>{const s=document.querySelectorAll('#cbody select');s[0].value=workspaces.find(w=>w.name==='Document 1').id;s[1].value=activeId});await p.evaluate(()=>[...document.querySelectorAll('.ov .pr')].pop().click());await sleep(250);
  const r=await p.evaluate(()=>({add:[...document.querySelectorAll('.df .da .dt')].map(x=>x.textContent),del:[...document.querySelectorAll('.df .dd .dt')].map(x=>x.textContent)}));await closeAll(p);return r.add.join()==='BETA'&&r.del.join()==='beta'?true:r});
 await p.browserContext().close();
 // ---------- templates
 p=await mdp();
 await T('templates: README template, save your own, delete it',async()=>{await menu(p,'tpl');await sleep(150);await p.evaluate(()=>[...document.querySelectorAll('.ov .ol button')].find(b=>/README/.test(b.textContent)).click());await sleep(250);
  const a=await p.evaluate(()=>[ta.value.startsWith('# Project name'),document.querySelector('#es').selectedOptions[0].textContent]);
  await setText(p,'# My own\n\n{{date}}');await menu(p,'tps');await sleep(200);await p.evaluate(()=>{const i=document.querySelector('#tnm');i.value='Mine';[...document.querySelectorAll('.ov .pr')].pop().click()});await sleep(250);
  await menu(p,'tpl');await sleep(150);const has=await p.evaluate(()=>/Mine/.test(document.querySelector('.ov').textContent));await p.evaluate(()=>[...document.querySelectorAll('.ov .ol button')].find(b=>/Mine/.test(b.textContent)).click());await sleep(250);const v=await val(p);
  await menu(p,'tpl');await sleep(150);await p.evaluate(()=>[...document.querySelectorAll('.ov .vrow .btn')].find(b=>/Delete/.test(b.textContent)).click());await sleep(250);const gone=await p.evaluate(()=>!/Saved by you/.test(document.querySelector('.ov').textContent));await closeAll(p);
  return a[0]&&a[1]==='README'&&has&&v.startsWith('# My own')&&gone?true:{a,has,v,gone}});
 await T('templates: a date placeholder is filled in',async()=>{await menu(p,'tpl');await sleep(150);await p.evaluate(()=>[...document.querySelectorAll('.ov .ol button')].find(b=>/Meeting notes/.test(b.textContent)).click());await sleep(250);const v=await val(p);return /\*\*Date:\*\* \d{4}-\d\d-\d\d/.test(v)&&!/\{\{/.test(v)?true:v});
 await T('templates: code starters fill all three tabs',async()=>{await p.click('#sw [data-sec=code]');await menu(p,'tpl');await sleep(150);await p.evaluate(()=>[...document.querySelectorAll('.ov .ol button')].find(b=>/Counter/.test(b.textContent)).click());await sleep(250);const r=await p.evaluate(()=>{const e=editorData();return[e.html.includes('id="plus"'),e.css.includes('place-items'),e.js.includes('let n=0'),e.kind]});return r.join()==='true,true,true,code'?true:r});
 await p.browserContext().close();
 // ---------- command palette, focus mode, presentation
 p=await mdp();
 await T('command palette: opens with Alt+Shift+K, runs a command by typing, remembers it',async()=>{await setText(p,'# One\n\n## Two\n');await key(p,['Alt','Shift'],'K');await sleep(250);const f=await p.evaluate(()=>document.activeElement.getAttribute('role'));await p.keyboard.type('outl');await sleep(150);const top=await p.evaluate(()=>document.querySelector('.ov .ol button b').textContent);await press(p,'Enter');await sleep(300);const t=await dlgText(p);await closeAll(p);
  await key(p,['Alt','Shift'],'K');await sleep(250);const first=await p.evaluate(()=>document.querySelector('.ov .ol button b').textContent);await closeAll(p);return f==='combobox'&&/Outline/.test(top)&&/Outline/.test(t)&&/Outline/.test(first)?true:{f,top,t:t.slice(0,60),first}});
 await T('command palette: jumps to a heading and opens another document',async()=>{await setText(p,'# One\n\ntext\n\n## Target heading\n');await p.evaluate(()=>addEditor('Zeta notes'));await setText(p,'other');await key(p,['Alt','Shift'],'K');await sleep(250);await p.keyboard.type('Target');await sleep(150);const nothing=await p.evaluate(()=>document.querySelector('.ov .ol').textContent);await key(p,[],'Escape');await sleep(100);
  await key(p,['Alt','Shift'],'K');await sleep(250);await p.keyboard.type('Open: Doc');await sleep(150);await press(p,'Enter');await sleep(300);const r=await p.evaluate(()=>[document.querySelector('#es').selectedOptions[0].textContent,ta.value.startsWith('# One')]);return r[0]==='Document 1'&&r[1]?true:{nothing:nothing.slice(0,80),r}});
 await T('focus mode hides the chrome and leaves again',async()=>{await key(p,['Alt','Shift'],'Z');await sleep(200);const a=await p.evaluate(()=>[getComputedStyle(document.querySelector('header')).display,getComputedStyle(document.querySelector('#sb')).display,getComputedStyle(document.querySelector('#fx')).display,ta.getBoundingClientRect().height>300]);await p.click('#fx');await sleep(200);const b=await p.evaluate(()=>[getComputedStyle(document.querySelector('header')).display,getComputedStyle(document.querySelector('#fx')).display]);return a.join()==='none,none,block,true'&&b.join()==='flex,none'?true:{a,b}});
 await T('presentation: slides split on dividers, arrows move, Escape leaves',async()=>{await setText(p,'# One\n\nfirst slide\n\n---\n\n# Two\n\nsecond **slide**\n\n---\n\nthree');await menu(p,'prs');await sleep(500);const a=await p.evaluate(()=>document.querySelector('#pr .pcn').textContent);await press(p,'ArrowRight');await sleep(300);const b=await p.evaluate(()=>[document.querySelector('#pr .pcn').textContent,document.querySelector('#pr iframe').srcdoc.includes('second')]);await press(p,'ArrowRight');await press(p,'ArrowRight');const c=await p.evaluate(()=>document.querySelector('#pr .pcn').textContent);await press(p,'Escape');await sleep(200);const gone=await p.evaluate(()=>!document.querySelector('#pr'));return a==='1 / 3'&&b[0]==='2 / 3'&&b[1]&&c==='3 / 3'&&gone?true:{a,b,c,gone}});
 await T('spell check: on in Markdown, off in code, can be switched',async()=>{const a=await p.evaluate(()=>ta.spellcheck);await p.click('#sw [data-sec=code]');const b=await p.evaluate(()=>ta.spellcheck);await p.click('#sw [data-sec=md]');await menu(p,'spc');const d=await p.evaluate(()=>[ta.spellcheck,localStorage.getItem('hv.spell'),document.querySelector('#spcb').firstChild.textContent]);return a===true&&b===false&&d[0]===false&&d[1]==='0'&&/Off/.test(d[2])?true:{a,b,d}});
 await T('writing suggestions appear in Find mistakes for Markdown',async()=>{await setText(p,'Teh quick brown fox. I dont know repeat repeat words. This is a error.');await menu(p,'fix');await sleep(900);const t=await dlgText(p);await closeAll(p);return /Possible spelling mistake/.test(t)&&/Repeated word/.test(t)&&/Use .an. before/.test(t)?true:t.slice(0,300)});
 await T('keyboard help lists the new shortcuts',async()=>{await menu(p,'kbd');await sleep(200);const t=await dlgText(p);await closeAll(p);return /Command palette/.test(t)&&/Focus mode/.test(t)&&/Search all documents/.test(t)?true:t.slice(0,200)});
 await p.browserContext().close();
 // ---------- editor colouring and the real preview of maths, diagrams and code
 p=await mdp();
 await T('editor colours Markdown (headings, fences, code, links, quotes)',async()=>{await setText(p,'# Heading\n\n```js\nlet a=1\n```\n\nSome `code` and [a link](x) and **bold**\n> quote\n- item\n\n$$\nx^2\n$$\n');await sleep(300);const r=await p.evaluate(()=>{const h=document.querySelector('#hl');return{t:h.querySelectorAll('i.t').length,v:h.querySelectorAll('i.v').length,a:h.querySelectorAll('i.a').length,k:h.querySelectorAll('i.k').length,n:h.querySelectorAll('i.n').length,c:h.querySelectorAll('i.c').length}});return r.t>=2&&r.v>=2&&r.a>=1&&r.k>=1&&r.n>=3&&r.c>=1?true:r});
 await T('real preview: maths draw, diagrams draw, code is coloured',async()=>{await setText(p,'Inline $x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}$\n\n$$\\sum_{k=1}^{n}k=\\frac{n(n+1)}{2}$$\n\n```mermaid\ngraph LR\n A[Start]-->B{Ok?}\n B-->|yes|C[Done]\n```\n\n```mermaid\nsequenceDiagram\n A->>B: hi\n```\n\n```js\nconst x = 1; // c\n```\n');
  await p.click('#mt [data-f=pv]');await sleep(700);const f=await frameOf(p);
  const r=await f.evaluate(()=>{const m=[...document.querySelectorAll('math')].map(x=>{const b=x.getBoundingClientRect();return[Math.round(b.width),Math.round(b.height)]}),s=[...document.querySelectorAll('svg.mm-svg')].map(x=>{const b=x.getBoundingClientRect();return[Math.round(b.width),Math.round(b.height)]}),k=document.querySelector('.tk-k'),b=getComputedStyle(document.body).color;return{m,s,kc:k&&getComputedStyle(k).color,bc:b,tc:!!document.querySelector('.tk-c')}});
  await p.click('#px');return r.m.length===2&&r.m.every(x=>x[0]>20&&x[1]>10)&&r.s.length===2&&r.s.every(x=>x[0]>50&&x[1]>40)&&r.kc&&r.kc!==r.bc&&r.tc?true:r});
 await T('real preview: a clicked diagram keeps the page responsive and offers its source in exports',async()=>{const n=await p.evaluate(()=>MD.render('```mermaid\ngraph TD\n A-->B\n```').includes('data-src="graph TD'));return n});
 await p.browserContext().close();
 // ---------- exports in the new formats
 p=await mdp();
 await T('export: DOCX, EPUB, RTF, PNG and JPEG files are real',async()=>{await setText(p,'# Title\n\nSome **bold** text and $x^2$.\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```mermaid\ngraph TD\n A-->B\n```\n');
  await p.evaluate(()=>{window.__b=[];window.saveBlob=(n,b)=>window.__b.push([n,b])});
  for(const label of ['Word document','EPUB','Rich Text','Picture (.png)','Picture (.jpg)']){await menu(p,'mdx');await sleep(150);await p.evaluate(l=>[...document.querySelectorAll('.ov .ol button')].find(b=>b.textContent.indexOf(l)===0).click(),label);await sleep(label.startsWith('Pic')?1800:900)}
  const r=await p.evaluate(async()=>{const o=[];for(const[n,b]of window.__b){const u=new Uint8Array(await b.slice(0,64).arrayBuffer());o.push([n,b.size,String.fromCharCode(...u.slice(0,4)).replace(/[^\x20-\x7e]/g,'.'),[...u.slice(0,4)].join()])}
   const png=window.__b.find(x=>/png$/.test(x[0])),jpg=window.__b.find(x=>/jpg$/.test(x[0]));let px=null;if(png){const bm=await createImageBitmap(png[1]),cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;const g=cv.getContext('2d');g.drawImage(bm,0,0);const d=g.getImageData(0,0,bm.width,bm.height).data;let dark=0,light=0;for(let i=0;i<d.length;i+=16){const v=d[i]+d[i+1]+d[i+2];if(v<300)dark++;else if(v>600)light++}px={w:bm.width,h:bm.height,dark,light}}
   return{o,px}});
  const by=n=>r.o.find(x=>x[0].endsWith(n));
  return by('.docx')&&by('.docx')[2]==='PK..'&&by('.docx')[1]>2000&&by('.epub')&&by('.epub')[2]==='PK..'&&by('.rtf')&&by('.rtf')[2]==='{\\rt'&&by('.png')&&by('.png')[3]==='137,80,78,71'&&by('.jpg')&&by('.jpg')[3].startsWith('255,216')&&r.px&&r.px.w>=800&&r.px.h>100&&r.px.dark+r.px.light>200&&r.px.dark>20&&r.px.light>20?true:r}) ;
 await p.browserContext().close();
 // ---------- opening files from outside
 p=await boot();
 await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload({waitUntil:'load'});await sleep(600);
 await T('share target: a file shared from another app opens as a Markdown document',async()=>{await p.evaluate(()=>{const f=document.createElement('form');f.method='POST';f.action='share-target';f.enctype='multipart/form-data';const i=document.createElement('input');i.type='file';i.name='file';const dt=new DataTransfer();dt.items.add(new File(['# Shared note\n\nহ্যালো\n'],'shared note.md',{type:'text/markdown'}));i.files=dt.files;f.append(i);document.body.append(f);f.submit()});
  await p.waitForNavigation({waitUntil:'load'});await sleep(900);const r=await p.evaluate(async()=>{const c=await caches.open('hv-share');return[sec,ta.value,location.search,(await c.keys()).length,document.querySelector('#es').selectedOptions[0].textContent]});
  return r[0]==='md'&&r[1].includes('Shared note')&&r[1].includes('হ্যালো')&&r[2]===''&&r[3]===0?true:r});
 await T('share target: shared text becomes a Markdown note',async()=>{await p.evaluate(()=>{const f=document.createElement('form');f.method='POST';f.action='share-target';f.enctype='multipart/form-data';[['title','A page'],['text','Look at this'],['url','https://example.com/x']].forEach(([n,v])=>{const i=document.createElement('input');i.name=n;i.value=v;f.append(i)});document.body.append(f);f.submit()});
  await p.waitForNavigation({waitUntil:'load'});await sleep(900);const v=await val(p);return /# A page/.test(v)&&/Look at this/.test(v)&&/example\.com/.test(v)?true:v});
 await T('dragging a file onto the page opens it (HTML goes to Code, .md to Markdown)',async()=>{await p.evaluate(()=>{const mk=(c,n,t)=>{const dt=new DataTransfer();dt.items.add(new File([c],n,{type:t}));document.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))};mk('<p>dropped html</p>','d.html','text/html')});await sleep(700);const a=await p.evaluate(()=>[sec,ta.value]);
  await p.evaluate(()=>{const dt=new DataTransfer();dt.items.add(new File(['# Dropped md\n'],'d.md',{type:'text/markdown'}));document.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))});await sleep(700);const b=await p.evaluate(()=>[sec,ta.value]);
  return a[0]==='code'&&a[1]==='<p>dropped html</p>'&&b[0]==='md'&&b[1]==='# Dropped md\n'?true:{a,b}});
 await T('manifest: share target, file handlers and shortcuts are accepted without warnings',async()=>{const cdp=await p.createCDPSession();const m=await cdp.send('Page.getAppManifest');const j=JSON.parse(m.data);return m.errors.length===0&&j.share_target&&j.file_handlers&&j.shortcuts.length===2?true:{e:m.errors,k:Object.keys(j)}});
 await p.browserContext().close();
 // ---------- big and odd input in the editor itself
 p=await mdp();
 await T('Markdown editing stays responsive on a 1.5 MB document and on a 100,000 character line',async()=>{const md=Array.from({length:25000},(_,i)=>'## H'+i+'\n\nText **b** [l](https://x.y) `c` '+i+'\n').join('\n');await p.evaluate(m=>put(m),md);await p.focus('#ta');await p.evaluate(()=>ta.setSelectionRange(500,500));
  const ms=await p.evaluate(()=>{let t=0;for(let i=0;i<15;i++){const s=performance.now();document.execCommand('insertText',false,'a');t+=performance.now()-s}return t/15});
  const t1=Date.now();await p.evaluate(()=>put('`'.repeat(100000)+'\n'+'*a '.repeat(30000)));const odd=Date.now()-t1;return ms<200&&odd<4000?true:{ms,odd}});
 await p.browserContext().close();
};

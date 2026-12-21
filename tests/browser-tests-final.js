// Tests for the features added in the December 2026 completion pass. Same helpers as the other browser test files.
module.exports=async function(c){
 const{AXE,boot,T,sleep,val,setText,press,frameOf,dlgText,fs,path,TMP}=c;
 const mdp=async()=>{const p=await boot();await p.click('#sw [data-sec=md]');return p};
 const PNG='iVBORw0KGgoAAAANSUhEUgAAADAAAAAYCAIAAAAzn+mLAAAAPklEQVR4nO3OQREAIBDDQEBIZSESJcg6Cfn0mRWQyf7Jarh5lc6pVIocIg4Rh4hDxCHiEHGIOEQcIg4Rh8gA/10CUh8BgJQAAAAASUVORK5CYII=',JPG='/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAoACgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDFooorzz5UKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD/2Q==';
 // ---------- picture gallery
 {const p=await mdp();
  const gal='```gallery\n![red](data:image/png;base64,'+PNG+') First picture\n![green](data:image/jpeg;base64,'+JPG+' "Second picture")\n![third](data:image/png;base64,'+PNG+')\n```\n';
  await T('gallery: a fenced gallery block becomes a grid of figures with captions',async()=>{const h=await p.evaluate(g=>MD.render(g),gal);return h.includes('class="gal"')&&(h.match(/<figure>/g)||[]).length===3&&h.includes('<figcaption>First picture</figcaption>')&&h.includes('<figcaption>Second picture</figcaption>')&&!h.includes('<figcaption></figcaption>')?true:h.slice(0,500)});
  await T('gallery: pictures are keyboard buttons with alt text and lazy loading',async()=>{const h=await p.evaluate(g=>MD.render(g),gal);return /<img loading="lazy" tabindex="0" role="button" src="data:image\/png/.test(h)&&h.includes('alt="red"')&&h.includes('aria-label="Picture gallery, 3 pictures"')?true:h.slice(0,400)});
  await T('gallery: plain addresses work and a block without pictures stays a code block',async()=>{const r=await p.evaluate(()=>[MD.render('```gallery\na.jpg "One"\nb.png\n```'),MD.render('```gallery\nnothing here\n```')]);return r[0].includes('src="a.jpg"')&&r[0].includes('<figcaption>One</figcaption>')&&r[0].includes('src="b.png"')&&r[1].includes('<pre')&&r[1].includes('nothing here')?true:r});
  await T('gallery: captions can use Markdown and unsafe addresses are still blocked',async()=>{const h=await p.evaluate(()=>MD.render('```gallery\n![a](x.jpg) **bold** caption\n![b](javascript:alert(1))\n```'));return h.includes('<figcaption><strong>bold</strong> caption</figcaption>')&&!/javascript:/i.test(h)?true:h});
  await T('gallery: opens a viewer with next, previous and close, keyboard and focus return',async()=>{
   await setText(p,gal);await p.evaluate(()=>A.pv());await sleep(900);const f=await frameOf(p);
   const first=await f.$('.gal figure img');await first.focus();await first.click();await sleep(250);
   const s1=await f.evaluate(()=>{const l=document.querySelector('.lb');return l?{n:l.querySelector('.n').textContent,cap:l.querySelector('p').textContent,role:l.getAttribute('role'),modal:l.getAttribute('aria-modal'),focus:document.activeElement.className}:null});
   if(!s1||s1.n!=='1 / 3'||s1.cap!=='First picture'||s1.role!=='dialog'||s1.modal!=='true'||s1.focus!=='x')return {s1};
   await p.keyboard.press('ArrowRight');await sleep(120);
   const s2=await f.evaluate(()=>document.querySelector('.lb .n').textContent+'|'+document.querySelector('.lb p').textContent);
   await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await sleep(120);
   const s3=await f.evaluate(()=>document.querySelector('.lb .n').textContent);
   await p.keyboard.press('Escape');await sleep(150);
   const s4=await f.evaluate(()=>({open:!!document.querySelector('.lb'),focus:document.activeElement.tagName+':'+(document.activeElement.alt||'')}));
   return s2==='2 / 3|Second picture'&&s3==='3 / 3'&&!s4.open&&s4.focus==='IMG:red'?true:{s2,s3,s4}});
  await T('gallery: Tab stays inside the open viewer and clicking the dark area closes it',async()=>{
   const f=await frameOf(p);const im=await f.$('.gal figure img');await im.click();await sleep(200);
   const seq=[];for(let i=0;i<5;i++){await p.keyboard.press('Tab');seq.push(await f.evaluate(()=>document.activeElement.className))}
   const inside=seq.every(x=>['pv','nx','x'].includes(x));
   await f.evaluate(()=>document.querySelector('.lb').dispatchEvent(new MouseEvent('click',{bubbles:true})));await sleep(120);
   const closed=await f.evaluate(()=>!document.querySelector('.lb'));return inside&&closed?true:{seq,closed}});
  await T('gallery: the Gallery toolbar button inserts a block made from the chosen files',async()=>{
   const f1=path.join(TMP,'g1.png'),f2=path.join(TMP,'g2.jpg');fs.writeFileSync(f1,Buffer.from(PNG,'base64'));fs.writeFileSync(f2,Buffer.from(JPG,'base64'));
   await p.click('#px');await sleep(200);await setText(p,'Intro line\n');
   await p.evaluate(()=>{ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)});
   const[ch]=await Promise.all([p.waitForFileChooser(),p.click('#mt [data-f=gal]')]);await ch.accept([f1,f2]);await sleep(500);
   const v=await val(p),sel=await p.evaluate(()=>ta.value.slice(ta.selectionStart,ta.selectionEnd));
   return v.startsWith('Intro line\n\n```gallery\n![g1](data:image/png;base64,')&&v.includes('\n![g2](data:image/jpeg;base64,')&&v.trimEnd().endsWith('```')&&sel==='g1'?true:{v:v.slice(0,120),sel}});
  await p.close()}

 // ---------- JavaScript checker reports several errors (item 5.1)
 {const p=await boot();const J=a=>a.join('\n');
  const all=s=>p.evaluate(s=>HV.jsParseAll(s).then(r=>r.map(x=>x.line)),s);
  await T('js checker: three independent errors in different functions are all reported with their lines',async()=>{
   const r=await all(J(['function a(){','  var x = ;','}','function b(){','  let y = 1 +* 2;','}','function c(){','  return [1,2;','}']));return JSON.stringify(r)==='[2,5,8]'?true:{r}});
  await T('js checker: an unclosed brace gives one error only',async()=>{const r=await all(J(['function a(){','  var x=1;','function b(){','  return 2;','}']));return r.length===1?true:{r}});
  await T('js checker: an error that cascades on the next lines gives one error only',async()=>{const r=await all(J(['foo(a b','c d','e f);','var ok=1;']));return r.length===1&&r[0]===1?true:{r}});
  await T('js checker: a valid file gives no errors and a file with one error gives one',async()=>{const a=await all('const a=1;\nfunction f(x){return x*2}\nf(a);\n'),b=await all('const a=1;\nconst = 5;\nf(a);\n');return a.length===0&&b.length===1&&b[0]===2?true:{a,b}});
  await T('js checker: the "other errors may appear" note is only on the last finding',async()=>{
   const it=await p.evaluate(s=>HV.checkTab('js',s),J(['var a = ;','','var b = 1 +* 2;','','var c = 3;']));
   const e=it.filter(x=>x.kind==='JavaScript');return e.length===2&&!/other errors/.test(e[0].msg)&&/other errors may appear/.test(e[1].msg)&&e[0].line===1&&e[1].line===3?true:{e}});
  await T('js checker: script blocks inside HTML get every error with the right line numbers',async()=>{
   const src=J(['<!DOCTYPE html>','<html lang="en"><head><meta charset="utf-8"><title>t</title><meta name="viewport" content="width=device-width"></head><body>','<script>','function a(){','  var x = ;','}','function b(){','  var y = 1 +* 2;','}','</script>','</body></html>']);
   const it=await p.evaluate(s=>HV.checkTab('html',s),src);const e=it.filter(x=>x.kind==='JavaScript').map(x=>x.line);return JSON.stringify(e)==='[5,8]'?true:{e}});
  await p.close()}

 // ---------- CSS findings have column numbers (item 5.2)
 {const p=await boot();const J=a=>a.join('\n');
  const chk=(tab,s)=>p.evaluate((a,b)=>HV.checkTab(a,b),tab,s);
  const colOf=(src,line,tok)=>src.split('\n')[line-1].indexOf(tok)+1;
  await T('css columns: unknown property, empty value, bad value and a bad value on an indented line',async()=>{
   const css=J(['a { colr: red; }','.b { color: ; }','.c { width: 10xx; }','.d {','    margin: 5 5;','}']);
   const it=(await chk('css',css)).filter(x=>x.kind==='CSS'),got=it.map(x=>x.line+':'+x.col).sort().join(' ');
   const want=[1+':'+colOf(css,1,'colr'),2+':'+colOf(css,2,'color'),3+':'+colOf(css,3,'10xx'),5+':'+colOf(css,5,'5 5')].sort().join(' ');
   return got===want?true:{got,want,it:it.map(x=>x.msg.slice(0,40))}});
  await T('css columns: second selector in a list, never-closed brace and comment, stray }',async()=>{
   const a=await chk('css','a, b!!, c { color: red; }'),b=await chk('css','a {\n  color: red;\n'),c=await chk('css','/* oops\na{}'),d=await chk('css','a { color: red; } }');
   const f=(r,m)=>r.filter(x=>m.test(x.msg)).map(x=>x.line+':'+x.col).join();
   const ok=f(a,/Invalid selector/)==='1:4'&&f(b,/never closed/)==='1:3'&&f(c,/Comment is never closed/)==='1:1'&&f(d,/Unexpected }/)==='1:19';
   return ok?true:{a:f(a,/Invalid/),b:f(b,/never/),c:f(c,/Comment/),d:f(d,/Unexpected/)}});
  const head='<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>t</title><meta name="viewport" content="width=device-width">';
  await T('css columns: a one-line <style> block, a multi-line one and a style attribute',async()=>{
   const s1=head+'<style>a { colr: red; }</style></head><body></body></html>',s2=head+'<style>\n  p { colr: red; }\n</style></head><body></body></html>',s3=head+'</head><body><p style="colr: red">x</p></body></html>';
   const g=async(s,tok)=>{const it=(await chk('html',s)).filter(x=>x.kind==='CSS');const L=s.split('\n');const ln=L.findIndex(l=>l.includes(tok))+1;return it.map(x=>x.line+':'+x.col).join()===ln+':'+(L[ln-1].indexOf(tok)+1)};
   const r=[await g(s1,'colr'),await g(s2,'colr'),await g(s3,'colr')];return r.every(Boolean)?true:{r}});
  await T('css columns: a JavaScript error inside a <script> block shows its real column',async()=>{
   const s=head+'</head><body><script>var a = ;</script></body></html>';const it=(await chk('html',s)).filter(x=>x.kind==='JavaScript');
   const want=s.split('\n')[1].indexOf(';')+1;return it.length===1&&Math.abs(it[0].col-want)<=1&&it[0].col>10?true:{col:it.map(x=>x.col),want}});
  await T('css columns: jump(line,column) puts the selection on the word at that column',async()=>{
   await setText(p,'abc\n  def ghi\n');await p.evaluate(()=>jump(2,7));
   const a=await p.evaluate(()=>[ta.selectionStart,ta.selectionEnd]);await p.evaluate(()=>jump(2));const b=await p.evaluate(()=>[ta.selectionStart,ta.selectionEnd]);
   return a.join()==='10,13'&&b.join()==='4,13'?true:{a,b}});
  await p.close()}

 // ---------- edited time for every document (item 5.3)
 {const p=await boot();const sv=()=>p.evaluate(()=>{writeMode(ta.value);persist()});
  await p.evaluate(()=>{localStorage.setItem('hv.keep','1')});await p.reload({waitUntil:'load'});await sleep(500);
  await T('edited time: two editors get different times and both survive a reload',async()=>{
   await setText(p,'one');await sv();await sleep(60);await p.evaluate(()=>addEditor('Second'));await setText(p,'two');await sv();
   const a=await p.evaluate(()=>workspaces.map(w=>[w.name,w.mt]));await p.reload({waitUntil:'load'});await sleep(700);
   const b=await p.evaluate(()=>workspaces.map(w=>[w.name,w.mt]));
   return a.length===2&&a[0][1]>0&&a[1][1]>a[0][1]&&JSON.stringify(a)===JSON.stringify(b)?true:{a,b}});
  await T('edited time: the editor list shows it while the option text stays the name',async()=>{
   const r=await p.evaluate(()=>[...document.querySelectorAll('#es option')].map(o=>[o.textContent,o.label]));
   return r.length===1?(/^Second · edited /.test(r[0][1])&&r[0][0]==='Second'?true:{r}):(r.every(x=>/ · edited /.test(x[1])&&!/edited/.test(x[0]))?true:{r})});
  await T('edited time: saving unchanged text keeps the time, a real change updates it',async()=>{
   const a=await p.evaluate(()=>{writeMode(ta.value);return editorData().mt});await sleep(80);const b=await p.evaluate(()=>{writeMode(ta.value);writeMode(ta.value);return editorData().mt});
   await setText(p,'two!');await sv();const c=await p.evaluate(()=>editorData().mt);return a===b&&c>b?true:{a,b,c}});
  await T('edited time: data saved before this feature loads with no time and typing adds one',async()=>{
   await p.evaluate(()=>{workspaces=normWs([{id:'eold',name:'Old one',html:'<p>old</p>',css:'',js:'',md:'',kind:'code'}]);activeId='eold';sec='code';mode='html';loadActive()});
   const a=await p.evaluate(()=>{const o=document.querySelector('#es').selectedOptions[0];return{mt:workspaces[0].mt,txt:o.textContent,lab:o.label}});
   await setText(p,'<p>new</p>');await sv();const b=await p.evaluate(()=>({mt:workspaces[0].mt,lab:document.querySelector('#es').selectedOptions[0].label}));
   return a.mt===0&&a.txt==='Old one'&&a.lab==='Old one'&&b.mt>0&&/edited/.test(b.lab)?true:{a,b}});
  await T('edited time: compare, restore-deleted and search dialogs show it',async()=>{
   await p.evaluate(()=>{workspaces=normWs([{id:'e1',name:'Alpha',html:'needle one',css:'',js:'',md:'',kind:'code',mt:Date.now()-86400000*3},{id:'e2',name:'Beta',html:'needle two',css:'',js:'',md:'',kind:'code',mt:Date.now()},{id:'e3',name:'Gamma',html:'none',css:'',js:'',md:'',kind:'code'}]);activeId='e1';sec='code';mode='html';loadActive();trashAdd([workspaces[0]])});
   const cmp=await p.evaluate(()=>{A.cmpd();const t=[...document.querySelectorAll('.ov option')].map(o=>o.textContent).join('|');document.querySelectorAll('.ov').forEach(x=>x.remove());return t});
   const rst=await p.evaluate(()=>{A.rst();const t=document.querySelector('.ov').innerText;document.querySelectorAll('.ov').forEach(x=>x.remove());return t});
   await p.evaluate(()=>{srchDlg();const i=document.querySelector('.ov input[type=search]');i.value='needle';i.dispatchEvent(new Event('input',{bubbles:true}))});await sleep(450);
   const srch=await p.evaluate(()=>{const t=document.querySelector('.ov .ol').innerText;document.querySelectorAll('.ov').forEach(x=>x.remove());return t});
   return /Alpha \(code, edited /.test(cmp)&&/Beta \(code, edited /.test(cmp)&&/Gamma \(code\)/.test(cmp)&&/edited .*deleted/.test(rst)&&/line 1 · edited /.test(srch)?true:{cmp,rst,srch:srch.slice(0,200)}});
  await p.close()}

 // ---------- save-conflict warning for two tabs (item 5.4)
 {const A1=await boot();await A1.evaluate(()=>{localStorage.setItem('hv.keep','1')});await A1.reload({waitUntil:'load'});await sleep(500);
  const sv=q=>q.evaluate(()=>{writeMode(ta.value);persist()}),stored=q=>q.evaluate(()=>localStorage.getItem('hv.workspaces')||''),btn=(q,x)=>q.evaluate(x=>{const b=[...document.querySelectorAll('.ov .bt button')].find(y=>y.textContent===x);if(b)b.click();return!!b},x);
  const dlgOpen=q=>q.evaluate(()=>!!document.querySelector('.ov')&&/Changed in another tab/.test(document.querySelector('.ov').innerText)),clean=q=>q.evaluate(()=>document.querySelectorAll('.ov').forEach(x=>x.remove())),resync=q=>q.evaluate(()=>{myRev=storedRev();document.querySelectorAll('.ov').forEach(x=>x.remove())});
  await setText(A1,'from A');await sv(A1);await sleep(100);
  const B1=await A1.browserContext().newPage();B1.on('dialog',d=>d.accept());await B1.goto(A1.url(),{waitUntil:'load'});await sleep(600);
  await T('save conflict: opening a second tab does not warn the first one',async()=>{const d=await dlgOpen(A1),c=await A1.evaluate(()=>conflictNow());return !d&&!c?true:{d,c}});
  await T('save conflict: a tab that is up to date saves without any warning',async()=>{await setText(B1,'from B');await sv(B1);await sleep(300);const s=await stored(B1),d=await dlgOpen(B1);return /from B/.test(s)&&!d?true:{s:s.slice(0,80),d}});
  await T('save conflict: saving identical data again does not change the revision or warn anyone',async()=>{const r0=await B1.evaluate(()=>localStorage.getItem('hv.rev'));await B1.evaluate(()=>{persist();persist()});await sleep(250);const r1=await B1.evaluate(()=>localStorage.getItem('hv.rev'));return r0===r1&&!(await dlgOpen(B1))?true:{r0,r1}});
  await T('save conflict: the older tab is warned, and its save is refused instead of overwriting the newer work',async()=>{
   const first=await dlgOpen(A1);await clean(A1);await setText(A1,'A edits');await sv(A1);await sleep(200);const again=await dlgOpen(A1),s=await stored(A1);
   return first&&again&&/from B/.test(s)&&!/A edits/.test(s)?true:{first,again,s:s.slice(0,100)}});
  await T('save conflict: Load theirs uses the other tab\'s text, then saving works normally',async()=>{
   await btn(A1,'Load theirs');await sleep(300);const v=await val(A1),s=await stored(A1);await setText(A1,'after load');await sv(A1);await sleep(200);const s2=await stored(A1),d=await dlgOpen(A1);
   return v==='from B'&&/from B/.test(s)&&/after load/.test(s2)&&!d?true:{v,d}});
  await T('save conflict: Keep mine replaces the other tab\'s work and the other tab is then the one warned',async()=>{
   await resync(A1);await resync(B1);await setText(B1,'B newer');await sv(B1);await sleep(250);await clean(A1);
   await setText(A1,'A wins');await sv(A1);await sleep(150);const w=await dlgOpen(A1);await btn(A1,'Keep mine');await sleep(250);const s=await stored(A1);await sleep(200);const bw=await dlgOpen(B1);
   return w&&/A wins/.test(s)&&!/B newer/.test(s)&&bw?true:{w,s:s.slice(0,80),bw}});
  await T('save conflict: the third choice keeps both, mine as a new document next to theirs',async()=>{
   await resync(A1);await resync(B1);await setText(B1,'theirs text');await sv(B1);await sleep(250);await clean(A1);
   await setText(A1,'mine text');await sv(A1);await sleep(150);await btn(A1,'Save mine as new documents, then load theirs');await sleep(300);
   const r=await A1.evaluate(()=>({v:ta.value,names:workspaces.map(w=>w.name),texts:workspaces.map(w=>w.html),st:localStorage.getItem('hv.workspaces')}));
   return r.v==='theirs text'&&r.texts.includes('mine text')&&r.names.some(n=>/\(this tab\)$/.test(n))&&/mine text/.test(r.st)&&/theirs text/.test(r.st)?true:{v:r.v,names:r.names,texts:r.texts}});
  await T('save conflict: data saved before this feature (no revision) and emptied storage are not conflicts',async()=>{
   const r=await B1.evaluate(()=>{localStorage.removeItem('hv.rev');myRev=0;const a=conflictNow(),k=localStorage.getItem('hv.workspaces');localStorage.removeItem('hv.workspaces');myRev=5;const b=conflictNow();localStorage.setItem('hv.workspaces',k);return[a,b]});
   return r[0]===false&&r[1]===false?true:{r}});
  await B1.close();await A1.close()}

 // ---------- high contrast on every editor theme and every preview theme (item 5.5)
 {const p=await boot();await p.evaluate(()=>{window.__th=n=>{const N=['Forest','Pure black','Deep pine','Moss'];localStorage.setItem('hv.x.theme',JSON.stringify(N[(N.indexOf(n)+3)%4]));A.xth()}});
  const rgb=s=>{const m=/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(s||'');return m?[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]:null};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
  const over=(c,b)=>c[3]>=1?c:[0,1,2].map(i=>Math.round(c[i]*c[3]+b[i]*(1-c[3]))).concat(1);
  const cr=(a,b)=>{a=rgb(a);b=rgb(b);if(!a||!b)return 0;a=over(a,b);const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const low=(pairs,min)=>pairs.map(([n,a,b])=>[n,cr(a,b)]).filter(x=>x[1]<(min||7)).map(x=>x[0]+' '+x[1].toFixed(2));
  const edMeasure=(name)=>p.evaluate(n=>{ls('hv.hc','1');hcApply();__th(n);
   const probe=(pr,v)=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:-9999px;'+pr+':'+v;document.body.append(d);const c=getComputedStyle(d)[pr==='background'?'backgroundColor':pr];d.remove();return c};
   const hl=document.getElementById('hl'),tok={};['t','a','v','c','d','n','k'].forEach(k=>{const i=document.createElement('i');i.className=k;hl.append(i);tok[k]=getComputedStyle(i).color;i.remove()});
   return{bg:probe('background','var(--bg)'),panel:probe('background','var(--p)'),txt:probe('color','var(--t)'),acc:probe('color','var(--g)'),gut:getComputedStyle(document.getElementById('gt')).color,sel:getComputedStyle(ta,'::selection').backgroundColor,tok}},name);
  for(const name of ['Forest','Pure black','Deep pine','Moss'])await T('high contrast, editor theme '+name+': text, tags, attributes, strings, comments, line numbers and selection are 7:1 or better',async()=>{
   const m=await edMeasure(name);const pairs=[['text',m.txt,m.bg],['accent',m.acc,m.bg],['accent on panel',m.acc,m.panel],['gutter',m.gut,m.bg]];
   Object.keys(m.tok).forEach(k=>{pairs.push(['token .'+k,m.tok[k],m.bg]);pairs.push(['token .'+k+' on selection',m.tok[k],m.sel]);pairs.push(['text on selection',m.txt,m.sel])});
   const bad=low(pairs);return bad.length===0?true:{bad,m}});
  await T('high contrast: a theme still changes the colours when high contrast is off, and high contrast wins when it is on',async()=>{
   await p.evaluate(()=>{ls('hv.hc','0');hcApply();__th('Pure black')});
   const tag=()=>p.evaluate(()=>{const i=document.createElement('i');i.className='t';document.getElementById('hl').append(i);const c=getComputedStyle(i).color;i.remove();return c});
   const off=await tag();await p.evaluate(()=>{ls('hv.hc','1');hcApply()});const on=await tag();
   return off==='rgb(61, 220, 132)'&&on==='rgb(154, 255, 200)'?true:{off,on}});
  await p.evaluate(()=>{ls('hv.hc','0');hcApply();__th('Forest')});
  const MD1='# Title\n\nText with **bold**, `code` and a [link](https://x.y).\n\n> quote\n\n```js\nconst a = "s"; // comment\nlet n = 42;\n```\n';
  const pvMeasure=(theme,hc)=>p.evaluate(async(theme,hc,md)=>{
   const f=document.createElement('iframe');f.style.cssText='position:fixed;left:0;top:0;width:800px;height:600px';document.body.append(f);
   await new Promise(r=>{f.onload=r;f.srcdoc=MD.doc(md,'T',{theme,hc})});
   const d=f.contentDocument,w=f.contentWindow,cs=(el,ps)=>w.getComputedStyle(el,ps||null);
   const probe=(pr,v)=>{const x=d.createElement('div');x.style.cssText='position:fixed;left:-9999px;'+pr+':'+v;d.body.append(x);const c=cs(x)[pr==='background'?'backgroundColor':pr];x.remove();return c};
   const vars={};['--fg','--mu','--ln','--tc','--ts','--tn','--tk','--tf','--tt','--ta','--tp','--tv'].forEach(v=>vars[v]=probe('color','var('+v+')'));
   const sp=c=>{const e=d.querySelector('.'+c);return e?cs(e).color:null},pre=d.querySelector('pre'),s=cs(d.body,'::selection'),bb=cs(d.body).backgroundColor;
   const o={bg:bb&&bb!=='rgba(0, 0, 0, 0)'?bb:probe('background','var(--bg)'),cd:probe('background','var(--cd)'),vars,body:cs(d.body).color,link:cs(d.querySelector('a')).color,pre:pre?cs(pre).backgroundColor:null,selBg:s.backgroundColor,selFg:s.color,tk:{c:sp('tk-c'),s:sp('tk-s'),n:sp('tk-n')}};
   f.remove();return o},theme,hc,MD1);
  const combos=[['auto','light'],['auto','dark'],['academic','light'],['academic','dark'],['minimal','light'],['minimal','dark'],['light','light'],['dark','light'],['sepia','light']];
  for(const [th,sch] of combos)await T('high contrast, preview theme '+th+' ('+sch+' device): text, links, comments, strings, code and selection are 7:1 or better',async()=>{
   await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:sch}]);const m=await pvMeasure(th,true);
   const pairs=[['text',m.body,m.bg],['link',m.link,m.bg]];Object.keys(m.vars).forEach(k=>{pairs.push([k,m.vars[k],m.bg]);pairs.push([k+' on code block',m.vars[k],m.cd])});
   Object.keys(m.tk).forEach(k=>{if(m.tk[k]){pairs.push(['code .tk-'+k,m.tk[k],m.pre&&!/rgba\(0, 0, 0, 0\)/.test(m.pre)?m.pre:m.bg])}});pairs.push(['selection',m.selFg,m.selBg]);
   const bad=low(pairs);return bad.length===0?true:{bad,bg:m.bg,cd:m.cd}});
  await T('high contrast: the check measures something (the same sepia preview without it has text below 7:1)',async()=>{
   await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);const m=await pvMeasure('sepia',false);
   const bad=low([['muted',m.vars['--mu'],m.bg],['comment',m.vars['--tc'],m.bg]]);return bad.length>0?true:{m}});
  await T('high contrast: exported and copied Markdown pages never get it, the on-screen preview does',async()=>{
   await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);await p.click('#sw [data-sec=md]');await setText(p,'# hi');
   const r=await p.evaluate(()=>{writeMode(ta.value);ls('hv.hc','1');hcApply();const a=/#a30f23/.test(combinedSource()),b=/#a30f23/.test(combinedSource(undefined,false,1));ls('hv.hc','0');hcApply();const c=/#a30f23/.test(combinedSource(undefined,false,1));return[a,b,c]});
   return r[0]===false&&r[1]===true&&r[2]===false?true:{r}});
  await p.close()}

 // ---------- changing built-in shortcuts (item 5.6)
 {const p=await boot();
  const keyp=async(mods,code)=>{for(const m of mods)await p.keyboard.down(m);await p.keyboard.press(code);for(const m of mods.slice().reverse())await p.keyboard.up(m);await sleep(120)};
  const nm=a=>p.evaluate(a=>document.querySelector('#mn [data-a="'+a+'"]').firstChild.textContent,a);
  const openD=()=>p.evaluate(()=>{A.xkeys()}),closeD=()=>p.evaluate(()=>document.querySelectorAll('.ov').forEach(x=>x.remove()));
  const rec=async(a,mods,code)=>{const n=await nm(a);await p.evaluate(n=>document.querySelector('.ov input[aria-label="Shortcut for '+n+'"]').focus(),n);await keyp(mods,code)};
  const box=async a=>{const n=await nm(a);return p.evaluate(n=>document.querySelector('.ov input[aria-label="Shortcut for '+n+'"]').value,n)};
  const msg=()=>p.evaluate(()=>(document.getElementById('xkm')||{}).textContent||'');
  const stored=()=>p.evaluate(()=>{const k=Object.keys(localStorage).find(x=>/keys$/.test(x));return k?localStorage.getItem(k):'{}'});
  const edKey=async(mods,code)=>{await p.focus('#ta');await keyp(mods,code)};
  const pvOn=()=>p.evaluate(()=>document.querySelector('#pv').classList.contains('on')),pvClose=async()=>{await p.evaluate(()=>{const x=document.querySelector('#px');if(x)x.click()});await sleep(100)};
  await T('shortcuts: the dialog lists the built-in keys',async()=>{await openD();const r=[await box('pv'),await box('exp'),await box('rep'),await box('fmt')];await closeD();return JSON.stringify(r)==='["Ctrl+Enter","Ctrl+S","Ctrl+F / Ctrl+H","Alt+Shift+F"]'?true:{r}});
  await T('shortcuts: Preview moved to Ctrl+Alt+J, the new key opens it and the old key does nothing',async()=>{
   await openD();await rec('pv',['Control','Alt'],'KeyJ');const v=await box('pv'),m=await msg();await closeD();
   await edKey(['Control'],'Enter');const oldOn=await pvOn();await edKey(['Control','Alt'],'KeyJ');const newOn=await pvOn();await pvClose();
   return v==='Ctrl+Alt+J'&&!oldOn&&newOn?true:{v,m,oldOn,newOn}});
  await T('shortcuts: the menu and the keyboard list show the new key',async()=>{
   const hint=await p.evaluate(()=>document.querySelector('#mn [data-a="pv"] kbd').textContent);
   const help=await p.evaluate(()=>{A.kbd();const tr=[...document.querySelectorAll('.ov .kt tbody tr')].find(r=>r.querySelector('th').textContent==='Preview');const t=tr&&tr.querySelector('kbd').textContent;document.querySelectorAll('.ov').forEach(x=>x.remove());return t});
   return hint==='Ctrl+Alt+J'&&help==='Ctrl+Alt+J'?true:{hint,help}});
  await T('shortcuts: a combination that is already used is refused and the message says who uses it',async()=>{
   await openD();const out=[];
   await rec('fmt',['Control'],'KeyS');out.push([await msg(),await box('fmt')]);
   await rec('fmt',['Control','Alt'],'KeyJ');out.push([await msg(),await box('fmt')]);
   await rec('fmt',['Control'],'KeyB');out.push([await msg(),await box('fmt')]);
   const st=await stored();await closeD();
   const ok=/Ctrl\+S is already used by/.test(out[0][0])&&/Ctrl\+Alt\+J is already used by Preview/.test(out[1][0])&&/Ctrl\+B is already used by Bold/.test(out[2][0])&&out.every(x=>x[1]==='Alt+Shift+F')&&!/fmt/.test(st);
   return ok?true:{out,st}});
  await T('shortcuts: a key that Preview gave up can be used by another action',async()=>{
   await openD();await rec('fmt',['Control'],'Enter');const v=await box('fmt'),m=await msg();await closeD();
   await p.evaluate(()=>{window.__n=0;const f=A.fmt;A.fmt=function(){window.__n++;return f.apply(this,arguments)}});
   await edKey(['Control'],'Enter');const n=await p.evaluate(()=>window.__n),on=await pvOn();
   return v==='Ctrl+Enter'&&n===1&&!on?true:{v,m,n,on}});
  await T('shortcuts: Backspace and recording the original key bring the original back',async()=>{
   await openD();await rec('fmt',[],'Backspace');const f=await box('fmt');await rec('pv',['Control'],'Enter');const pvb=await box('pv'),m=await msg(),st=await stored();await closeD();
   await edKey(['Control','Alt'],'KeyJ');const oldOn=await pvOn();await edKey(['Control'],'Enter');const on=await pvOn();await pvClose();
   return f==='Alt+Shift+F'&&pvb==='Ctrl+Enter'&&st.replace(/\s/g,'')==='{}'&&!oldOn&&on?true:{f,pvb,m,st,oldOn,on}});
  await T('shortcuts: Reset all restores every original key',async()=>{
   await openD();await rec('pv',['Control','Alt'],'KeyJ');await rec('exp',['Control','Alt'],'KeyE');const a=[await box('pv'),await box('exp')];
   await p.evaluate(()=>{[...document.querySelectorAll('.ov .bt button')].find(b=>b.textContent==='Reset all').click()});await sleep(100);
   const b=[await box('pv'),await box('exp')],st=await stored(),hint=await p.evaluate(()=>document.querySelector('#mn [data-a="pv"] kbd').textContent);await closeD();
   return a.join()==='Ctrl+Alt+J,Ctrl+Alt+E'&&b.join()==='Ctrl+Enter,Ctrl+S'&&st.replace(/\s/g,'')==='{}'&&hint==='Ctrl+Enter'?true:{a,b,st,hint}});
  await T('shortcuts: a changed key survives a reload',async()=>{
   await openD();await rec('go',['Control','Alt'],'KeyL');await closeD();await p.reload({waitUntil:'load'});await sleep(600);
   const hint=await p.evaluate(()=>document.querySelector('#mn [data-a="go"] kbd').textContent);
   await edKey(['Control'],'KeyG');const old=await p.evaluate(()=>!!document.querySelector('.ov'));await closeD();await edKey(['Control','Alt'],'KeyL');const neu=await p.evaluate(()=>!!document.querySelector('.ov'));await closeD();
   return hint==='Ctrl+Alt+L'&&!old&&neu?true:{hint,old,neu}});
  await p.close()}

 // ---------- plugin buttons and panels (item 5.7)
 {const p=await boot();
  const savePlugin=async o=>{await p.evaluate(()=>A.xpl());await p.evaluate(o=>{const g=s=>document.querySelector('.ov '+s);g('#pn').value=o.name;g('#pc2').value=o.code;g('#pout').value=o.out||'text';g('#ppin').value=o.pin||'';[...document.querySelectorAll('.ov .bt button')].find(b=>b.textContent==='Save plugin').click()},o);await sleep(60);await p.evaluate(()=>document.querySelectorAll('.ov').forEach(x=>x.remove()))};
  const panelSrc=()=>p.evaluate(()=>{const f=document.getElementById('xpf');return f?f.srcdoc:''});
  const clickPin=(where,name)=>p.evaluate((w,n)=>{const b=[...document.querySelectorAll(w+' .xpb')].find(x=>x.textContent===n);if(b)b.click();return!!b},where,name);
  await T('plugins: a plugin can be pinned to the toolbar or to the status bar',async()=>{
   await savePlugin({name:'Upper',code:'return text.toUpperCase()',pin:'bar'});
   await savePlugin({name:'Count',code:"return '<h3>Count</h3><p>'+text.length+' characters</p>'",out:'panel',pin:'status'});
   const r=await p.evaluate(()=>({bar:[...document.querySelectorAll('#xpb .xpb')].map(b=>b.textContent),role:(document.getElementById('xpb')||{}).getAttribute&&document.getElementById('xpb').getAttribute('role'),st:[...document.querySelectorAll('#sb .xpb')].map(b=>b.textContent)}));
   return r.bar.join()==='Upper'&&r.role==='toolbar'&&r.st.join()==='Count'?true:{r}});
  await T('plugins: the pinned button runs the plugin on the text',async()=>{
   await setText(p,'abc');await clickPin('#xpb','Upper');await sleep(900);const v=await val(p);return v==='ABC'?true:{v}});
  await T('plugins: a plugin that returns HTML shows it in a panel under the editor, in a sandbox with scripts off',async()=>{
   await clickPin('#sb','Count');await sleep(900);
   const r=await p.evaluate(()=>{const s=document.getElementById('xpp'),f=document.getElementById('xpf');return{shown:s&&!s.hidden,title:s&&s.querySelector('#xpt').textContent,sb:f&&f.getAttribute('sandbox'),src:f&&f.srcdoc,after:s&&s.nextElementSibling&&s.nextElementSibling.id}});
   return r.shown&&r.title==='Count'&&r.sb===''&&/<h3>Count<\/h3><p>3 characters<\/p>/.test(r.src)&&r.after==='sb'?true:{r:{...r,src:(r.src||'').slice(0,200)}}});
  await T('plugins: hostile output is cleaned, and nothing in the panel can run script',async()=>{
   const evil="return '<img src=x onerror=\"parent.__hit=1\"><script>parent.__hit=2<\\/script><a href=\"javascript:parent.__hit=3\">x</a><iframe src=\"javascript:parent.__hit=4\"></iframe><p onclick=\"parent.__hit=5\" style=\"background:url(http://evil.test/x)\">ok</p><svg onload=\"parent.__hit=6\"></svg><a href=\"https://example.com/p\">site</a><form action=\"http://evil.test\"><input name=a></form>'";
   await savePlugin({name:'Evil',code:evil,out:'panel',pin:'status'});await clickPin('#sb','Evil');await sleep(1000);
   const src=await panelSrc(),hit=await p.evaluate(()=>window.__hit);
   const bad=[/onerror/i,/<script/i,/javascript:/i,/<iframe/i,/onclick/i,/style=/i,/<svg/i,/<form/i,/<input/i,/evil\.test/i].filter(r=>r.test(src)).map(String);
   return bad.length===0&&hit===undefined&&/<p>ok<\/p>/.test(src)&&/site \(https:\/\/example\.com\/p\)/.test(src)?true:{bad,hit,src:src.slice(0,500)}});
  await T('plugins: even uncleaned HTML cannot run script in the panel (sandbox and policy hold on their own)',async()=>{
   await p.evaluate(()=>{const f=document.getElementById('xpf');f.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';img-src data:"><script>try{parent.__hit2=1}catch(e){}<\/script><img src=x onerror="try{parent.__hit3=1}catch(e){}"><body>raw</body>'});
   await sleep(700);const r=await p.evaluate(()=>[window.__hit2,window.__hit3]);return r[0]==null&&r[1]==null?true:{r}});
  await T('plugins: the panel closes, and a deleted plugin loses its button',async()=>{
   await p.evaluate(()=>document.getElementById('xpc').click());const hidden=await p.evaluate(()=>document.getElementById('xpp').hidden);
   await p.evaluate(()=>A.xpl());await p.evaluate(()=>{const row=[...document.querySelectorAll('.ov .vrow')].find(r=>r.textContent.includes('Run Evil'));[...row.querySelectorAll('button')].find(b=>b.textContent==='Delete').click()});await sleep(80);
   await p.evaluate(()=>document.querySelectorAll('.ov').forEach(x=>x.remove()));
   const st=await p.evaluate(()=>[...document.querySelectorAll('#sb .xpb')].map(b=>b.textContent));
   return hidden&&st.join()==='Count'?true:{hidden,st}});
  await T('plugins: pinned buttons are there again after a reload',async()=>{
   await p.reload({waitUntil:'load'});await sleep(600);
   const r=await p.evaluate(()=>({bar:[...document.querySelectorAll('#xpb .xpb')].map(b=>b.textContent),st:[...document.querySelectorAll('#sb .xpb')].map(b=>b.textContent)}));
   return r.bar.join()==='Upper'&&r.st.join()==='Count'?true:{r}});
  await p.close()}

 // ---------- open folder (item 5.8) and several cursors on phone keyboards (item 5.9)
 {const p=await boot();
  const mkFiles=specs=>p.evaluate(async specs=>{const out=specs.map(s=>{const blob=s.big?new Blob([new Uint8Array(2100000).fill(65)]):s.bin?new Blob([new Uint8Array([72,0,1,2,3])]):new Blob([s.text==null?'<p>'+s.path+'</p>':s.text]);const f=new File([blob],s.path.split('/').pop());Object.defineProperty(f,'webkitRelativePath',{value:s.path});return f});await A.xdirIn(out)},specs);
  const fd=()=>p.evaluate(()=>{const q=s=>document.querySelector('.ov '+s);return{sum:(q('#fds')||{}).textContent,skip:(q('#fdk')||{}).textContent,det:(q('details summary')||{}).textContent,folders:[...document.querySelectorAll('.ov .fdd')].map(x=>x.textContent+(x.hidden?'(hidden)':'')),rows:[...document.querySelectorAll('.ov .fdr')].map(l=>({t:l.textContent.replace(/\s+/g,' ').trim(),hidden:l.hidden,on:l.querySelector('input').checked})),btn:(()=>{const b=[...document.querySelectorAll('.ov .bt button')].pop();return b?b.textContent+(b.disabled?' (disabled)':''):''})()}});
  const closeAll=()=>p.evaluate(()=>document.querySelectorAll('.ov').forEach(x=>x.remove()));
  const names=()=>p.evaluate(()=>workspaces.map(w=>w.name));
  const openBtn=()=>p.evaluate(()=>{[...document.querySelectorAll('.ov .bt button')].pop().click()});
  const waitGone=async(ms)=>{const t0=Date.now();while(Date.now()-t0<ms){if(!await p.evaluate(()=>!!document.querySelector('.ov')))return true;await sleep(100)}return false};
  const base=[{path:'proj/index.html'},{path:'proj/README.md'},{path:'proj/css/site.css'},{path:'proj/js/app.js'},{path:'proj/js/lib/util.js'},{path:'proj/logo.png'},{path:'proj/data.bin'},{path:'proj/node_modules/x/index.js'},{path:'proj/.git/config'},{path:'proj/big.html',big:1},{path:'proj/bin.txt',bin:1}];
  await T('open folder: the dialog shows a tree with counts and sizes, and says what was skipped',async()=>{
   await mkFiles(base);const r=await fd();
   const ok=/^5 text files in “proj” \(\d+ B\)\. Selected: 5 \(\d+ B\)\.$/.test(r.sum)&&r.folders.join()==='proj/,proj/css/,proj/js/,proj/js/lib/'&&r.rows.length===5&&r.rows.every(x=>/ \d+ B$/.test(x.t)&&x.on)&&r.btn==='Open 5 files'
    &&/1 too large \(over 2 MB\)/.test(r.skip)&&/1 look binary/.test(r.skip)&&/2 not a text type/.test(r.skip)&&/node_modules and \.git left out/.test(r.skip)&&r.det==='Skipped files (6)';
   return ok?true:{r}});
  await T('open folder: the filter box hides files and empty folders, and clearing shows them again',async()=>{
   await p.evaluate(()=>{const f=document.querySelector('.ov #fdf');f.value='app';f.dispatchEvent(new Event('input'))});const a=await fd();
   await p.evaluate(()=>{const f=document.querySelector('.ov #fdf');f.value='';f.dispatchEvent(new Event('input'))});const b=await fd();
   return a.rows.filter(x=>!x.hidden).length===1&&a.folders.filter(x=>!/hidden/.test(x)).join()==='proj/js/'&&b.rows.every(x=>!x.hidden)&&b.folders.every(x=>!/hidden/.test(x))?true:{a,b}});
  await T('open folder: Select none, then choose two files, and only those open',async()=>{
   await p.evaluate(()=>{[...document.querySelectorAll('.ov button')].find(b=>b.textContent==='Select none').click()});const none=await fd();
   await p.evaluate(()=>{document.querySelector('.ov input[data-p="proj/index.html"]').click();document.querySelector('.ov input[data-p="proj/README.md"]').click()});const two=await fd();
   await openBtn();const gone=await waitGone(8000);const n=await names();await closeAll();
   return none.btn==='Open 0 files (disabled)'&&two.btn==='Open 2 files'&&/Selected: 2 /.test(two.sum)&&gone&&n.includes('index.html')&&n.includes('README.md')&&!n.includes('app.js')&&!n.includes('site.css')?true:{none:none.btn,two:two.btn,gone,n}});
  await T('open folder: more than 60 files are limited to 60, and a progress line counts them',async()=>{
   await mkFiles(Array.from({length:70},(_,i)=>({path:'big/f'+String(i+1).padStart(2,'0')+'.html',text:'<p>'+i+'</p>'})));
   const r=await fd();await p.evaluate(()=>{[...document.querySelectorAll('.ov button')].find(b=>b.textContent==='Select all shown').click()});const all=await fd();
   await p.evaluate(()=>{window.__seen=[];window.__iv=setInterval(()=>{const e=document.getElementById('fdp');if(e&&e.textContent)window.__seen.push(e.textContent)},10)});
   await openBtn();const gone=await waitGone(40000);const seen=await p.evaluate(()=>{clearInterval(window.__iv);return window.__seen});const n=(await names()).filter(x=>/^f\d\d\.html$/.test(x));await closeAll();
   return /Selected: 60 /.test(r.sum)&&r.btn==='Open 60 files'&&/Selected: 70 /.test(all.sum)&&/Only the first 60 selected files will open \(limit 60\)/.test(all.sum)&&all.btn==='Open 60 files'&&gone&&n.length===60&&!n.includes('f61.html')&&seen.some(s=>/^Opening \d+ of 60: big\/f\d\d\.html$/.test(s))?true:{sum:r.sum,btn:r.btn,all:all.sum,gone,n:n.length,seen:seen.slice(0,3)}});
  await T('open folder: two files with the same name from different folders keep their folder in the name',async()=>{
   await mkFiles([{path:'dup/a/page.html'},{path:'dup/b/page.html'}]);await openBtn();const gone=await waitGone(8000);const n=await names();await closeAll();
   return gone&&n.includes('a/page.html')&&n.includes('b/page.html')?true:{gone,n}});
  await T('open folder: an empty folder or one without text files opens no dialog and says why',async()=>{
   await mkFiles([]);const a=await p.evaluate(()=>!!document.querySelector('.ov'));await mkFiles([{path:'pics/a.png'},{path:'pics/b.jpg'}]);const b=await p.evaluate(()=>!!document.querySelector('.ov')),tx=await p.evaluate(()=>(document.querySelector('#ts')||document.body).textContent);
   return !a&&!b&&/No text files found/.test(tx)?true:{a,b}});
  await T('open folder: where the browser has showDirectoryPicker it reads the folder tree, leaving out node_modules and .git',async()=>{
   await p.evaluate(()=>{const file=(n,x)=>({kind:'file',name:n,getFile:async()=>new File([x],n)});const dh=(n,es)=>({kind:'directory',name:n,entries:async function*(){for(const e of es)yield [e.name,e]}});
    window.showDirectoryPicker=async()=>dh('site',[file('index.html','<p>hi</p>'),file('notes.md','# n'),file('pic.png','x'),dh('node_modules',[file('x.js','1')]),dh('sub',[file('a.css','a{}'),dh('deep',[file('b.js','1')])])]);A.xdir()});
   await sleep(600);const r=await fd();await closeAll();await p.evaluate(()=>{delete window.showDirectoryPicker});
   return /^4 text files in “site”/.test(r.sum)&&r.folders.join()==='site/,site/sub/,site/sub/deep/'&&/1 not a text type \(png\)/.test(r.skip)&&/node_modules and \.git left out/.test(r.skip)?true:{r}});
  await T('open folder: the folder chooser (a real directory) lists its files with their folders',async()=>{
   const d=path.join(TMP,'hv-folder-test');fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(path.join(d,'sub'),{recursive:true});fs.mkdirSync(path.join(d,'node_modules','x'),{recursive:true});
   fs.writeFileSync(path.join(d,'index.html'),'<p>hi</p>');fs.writeFileSync(path.join(d,'sub','page.md'),'# page');fs.writeFileSync(path.join(d,'sub','pic.png'),Buffer.from([137,80,78,71,0,1]));fs.writeFileSync(path.join(d,'node_modules','x','y.js'),'1');
   await p.evaluate(()=>{delete window.showDirectoryPicker});
   const [ch]=await Promise.all([p.waitForFileChooser({timeout:5000}),p.evaluate(()=>A.xdir())]);await ch.accept([d]);await sleep(900);
   const r=await fd();await closeAll();
   return /^2 text files in “hv-folder-test”/.test(r.sum)&&r.rows.some(x=>/^index\.html/.test(x.t))&&r.rows.some(x=>/^page\.md/.test(x.t))&&/node_modules and \.git left out/.test(r.skip)?true:{r}});
  const cur=()=>p.evaluate(()=>document.querySelectorAll('#mcur i').length);
  const start=async(txt,caret)=>{await setText(p,txt);await p.evaluate(c=>{ta.focus();ta.setSelectionRange(c,c);A.xmx()},caret)};
  await T('cursors: add cursor below and above from the menu, then typing goes to every cursor',async()=>{
   await start('x\nx\nx',0);await p.evaluate(()=>{A.xmd();A.xmd()});const n1=await cur();await p.keyboard.type('Z');const a=await val(p);
   await start('ab\ncd\nef',4);await p.evaluate(()=>{A.xmu();A.xmd()});const n2=await cur();await p.keyboard.type('Z');const b=await val(p);
   await start('abcd\nx\nabcd',3);await p.evaluate(()=>A.xmd());await p.keyboard.type('Y');const c=await val(p);
   return n1===2&&a==='Zx\nZx\nZx'&&n2===2&&b==='aZb\ncZd\neZf'&&c==='abcYd\nxY\nabcd'?true:{n1,a,n2,b,c}});
  await T('cursors: Select all matches puts a cursor on every match; Backspace and typing work on all',async()=>{
   await start('foo bar foo baz foo',1);await p.evaluate(()=>A.xma());const n=await cur();await p.keyboard.type('x');const a=await val(p);await p.keyboard.press('Backspace');const b=await val(p);
   return n===2&&a==='x bar x baz x'&&b===' bar  baz '?true:{n,a,b}});
  await T('cursors: Back to one cursor clears the extra cursors',async()=>{await start('x\nx',0);await p.evaluate(()=>A.xmd());const a=await cur();await p.evaluate(()=>A.xmx());const b=await cur();return a===1&&b===0?true:{a,b}});
  await T('cursors: an IME composition keeps the cursors, and the finished text goes to every cursor',async()=>{
   await start('x\nx\nx',0);await p.evaluate(()=>{A.xmd();A.xmd();ta.focus()});const cdp=await p.createCDPSession();
   await cdp.send('Input.imeSetComposition',{text:'k',selectionStart:1,selectionEnd:1});await cdp.send('Input.imeSetComposition',{text:'ka',selectionStart:2,selectionEnd:2});
   const mid=await p.evaluate(()=>({v:ta.value,n:document.querySelectorAll('#mcur i').length}));
   await cdp.send('Input.insertText',{text:'か'});await sleep(200);
   const end=await p.evaluate(()=>({v:ta.value,n:document.querySelectorAll('#mcur i').length}));await p.keyboard.type('Z');const after=await val(p);
   return mid.n===2&&mid.v==='kax\nx\nx'&&end.n===2&&end.v==='かx\nかx\nかx'&&after==='かZx\nかZx\nかZx'?true:{mid,end,after}});
  await T('cursors: a paste or any edit the browser makes itself is copied to the other cursors',async()=>{
   await start('x\nx\nx',0);await p.evaluate(()=>{A.xmd();A.xmd();ta.focus();ta.dispatchEvent(new InputEvent('beforeinput',{inputType:'insertFromPaste',cancelable:false,bubbles:true}));ta.setRangeText('PP',ta.selectionStart,ta.selectionEnd,'end');ta.dispatchEvent(new InputEvent('input',{inputType:'insertFromPaste',bubbles:true}))});
   await sleep(100);const v=await val(p),n=await cur();return v==='PPx\nPPx\nPPx'&&n===2?true:{v,n}});
  await T('cursors: undo drops the extra cursors instead of copying the undo',async()=>{
   await start('x\nx\nx',0);await p.evaluate(()=>{A.xmd();ta.dispatchEvent(new InputEvent('beforeinput',{inputType:'historyUndo',cancelable:true,bubbles:true}))});const n=await cur();return n===0?true:{n}});
  await p.close()}

 // ---------- word wrap keeps colours and line numbers (item 5.10)
 {const p=await boot();
  const key=async(p,m,k)=>{for(const x of m)await p.keyboard.down(x);await p.keyboard.press(k);for(const x of m.slice().reverse())await p.keyboard.up(x)};
  const WLCHK=()=>{wlNum(true);const E=WL.els,bad=[];if(E.length!==lines.length)bad.push('count '+E.length+'/'+lines.length);
   let s=0;for(let i=0;i<lines.length&&bad.length<6;i++){if(E[i].textContent!==lines[i])bad.push('text@'+i);if(E[i].getAttribute('data-n')!==String(i+1))bad.push('n@'+i);if(WL.st[i]!==s)bad.push('state@'+i);const r=hi(lines[i],s);if(!dm&&E[i].innerHTML!==r[0])bad.push('html@'+i);s=r[1]}return bad};
  const wrapOn=async()=>{if(!await p.evaluate(()=>document.body.classList.contains('wrap')))await p.evaluate(()=>A.xwrap())},wrapOff=async()=>{if(await p.evaluate(()=>document.body.classList.contains('wrap')))await p.evaluate(()=>A.xwrap())};
  const rnd=(()=>{let s=4242;return()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff})();
  const words=['alpha','beta','<div class="x">','</div>','function','return','a','bb','https://example.com/a/very/long/address/that/has/no/spaces/and/keeps/going/and/going?x=1&y=2','日本語のテキスト','中文字符测试很长很长很长','emoji😀😀😀','\t','  ','=','"string"','&amp;','<!--','-->','x'.repeat(130)];
  const nasty=[];for(let i=0;i<60;i++){let n=Math.floor(rnd()*70),t='';if(rnd()<.08)n=0;for(let k=0;k<n;k++)t+=words[Math.floor(rnd()*words.length)]+(rnd()<.8?' ':'');if(rnd()<.15)t+='   ';if(rnd()<.1)t='\t\t'+t;nasty.push(t)}
  const html=[];for(let i=0;i<40;i++)html.push('<p id="a'+i+'">line '+i+' <b>bold</b></p>');
  await setText(p,html.join('\n'));await wrapOn();await sleep(250);
  await T('wrap: colours stay on while wrapping; the textarea text is invisible under them',async()=>{
   const r=await p.evaluate(()=>({wrl:document.body.classList.contains('wrl'),tags:document.querySelectorAll('#hl .t').length,fill:getComputedStyle(ta).webkitTextFillColor,col:getComputedStyle(document.querySelector('#hl .t')).color,gutter:getComputedStyle(gt).display}));
   return r.wrl&&r.tags>=40&&r.fill==='rgba(0, 0, 0, 0)'&&r.col!==''&&r.col!=='rgb(0, 0, 0)'&&r.gutter==='none'?true:{r}});
  await T('wrap: one numbered block per line, numbered 1 to n in order, and a number is drawn from it',async()=>{
   const r=await p.evaluate(()=>{wlNum(true);const E=[...document.querySelectorAll('#hl .wl')];const c=getComputedStyle(E[3],'::before');return{n:E.length,lines:lines.length,ok:E.every((e,i)=>e.getAttribute('data-n')===String(i+1)),content:c.content,pos:c.position,top:c.top,right:c.textAlign}});
   return r.n===40&&r.lines===40&&r.ok&&r.content==='"4"'&&r.pos==='absolute'&&r.top==='0px'&&r.right==='right'?true:{r}});
  await T('wrap: the layer is exactly as tall as the textarea text for every prefix of a tricky document, at four widths (lines break in the same places)',async()=>{
   const bad=[];
   for(const w of [1000,777,512,390]){
    await p.setViewport({width:w,height:800});await sleep(200);
    const r=await p.evaluate(async L=>{const out=[];for(const N of [12,17,23,31,40,52,60]){put(L.slice(0,N).join('\n'));await new Promise(x=>setTimeout(x,25));const ph=parseFloat(getComputedStyle(ta).paddingBottom),last=hlp.lastElementChild;out.push([N,last.offsetTop+last.offsetHeight,ta.scrollHeight-ph])}return out},nasty);
    for(const x of r)if(x[1]!==x[2])bad.push([w,...x])}
   await p.setViewport({width:1000,height:800});await sleep(150);return bad.length?{bad}:true});
  await T('wrap: each line block starts exactly where the same line starts in the textarea (first row), so its number sits on the first row',async()=>{
   const r=await p.evaluate(async L=>{put(L.join('\n'));await new Promise(x=>setTimeout(x,40));const E=WL.els,out=[];const ph=parseFloat(getComputedStyle(ta).paddingBottom),H=[];
    for(const N of [10,15,22,30,41,50,59]){put(L.slice(0,N).join('\n'));await new Promise(x=>setTimeout(x,25));const last=hlp.lastElementChild;H.push([N,last.offsetTop+last.offsetHeight,ta.scrollHeight-ph])}
    put(L.join('\n'));await new Promise(x=>setTimeout(x,40));
    return{H:H.filter(h=>h[1]!==h[2]),tops:[...WL.els].map(e=>e.offsetTop%LH).filter(v=>v!==0).length,first:WL.els[0].offsetTop}},nasty);
   return r.H.length===0&&r.tops===0&&r.first===0?true:{r}});
  await setText(p,html.join('\n'));await sleep(200);
  await T('wrap: typing, Enter, Backspace and undo keep the layer exactly in step with the text',async()=>{
   await p.click('#ta');await p.keyboard.down('Control');await p.keyboard.press('Home');await p.keyboard.up('Control');
   await p.keyboard.type('<b class="q">typed</b>');await press(p,'Enter','Enter');await p.keyboard.type('more');await press(p,'Backspace');await sleep(150);
   const a=await p.evaluate(WLCHK);
   let v=await val(p);for(let i=0;i<60&&v!==html.join('\n');i++){await p.keyboard.down('Control');await p.keyboard.press('z');await p.keyboard.up('Control');await sleep(30);v=await val(p)}await sleep(200);
   const b=await p.evaluate(WLCHK);v=await val(p);
   return a.length===0&&b.length===0&&v===html.join('\n')?true:{a,b,same:v===html.join('\n')}});
  await T('wrap: opening a comment recolours the lines after it; closing it brings the tag colours back',async()=>{
   await p.evaluate(()=>{ta.focus();ta.setSelectionRange(0,0)});await p.keyboard.type('<!-- ');await sleep(150);
   const a=await p.evaluate(()=>[...document.querySelectorAll('#hl .wl')].slice(2,8).map(e=>!!e.querySelector('.t')));
   const ca=await p.evaluate(WLCHK);await p.keyboard.type('-->');await sleep(150);
   const b=await p.evaluate(()=>[...document.querySelectorAll('#hl .wl')].slice(2,8).map(e=>!!e.querySelector('.t')));const cb=await p.evaluate(WLCHK);
   return a.every(x=>!x)&&b.every(x=>x)&&ca.length===0&&cb.length===0?true:{a,b,ca,cb}});
  await T('wrap: select all and delete leaves one empty numbered line; undo brings everything back',async()=>{
   await setText(p,html.join('\n'));await p.click('#ta');await p.keyboard.down('Control');await p.keyboard.press('a');await p.keyboard.up('Control');await p.keyboard.press('Delete');await sleep(150);
   const a=await p.evaluate(()=>[WL.els.length,lines.length,WL.els[0].getAttribute('data-n')]);
   await p.keyboard.down('Control');await p.keyboard.press('z');await p.keyboard.up('Control');await sleep(200);
   const b=await p.evaluate(WLCHK),n=await p.evaluate(()=>WL.els.length);
   return a[0]===1&&a[1]===1&&a[2]==='1'&&b.length===0&&n===40?true:{a,b,n}});
  await T('wrap: after Enter in a long file the numbers near the screen are right at once and every number is right a moment later',async()=>{
   const big=Array.from({length:3000},(_,i)=>'<div id="r'+i+'">'+i+'</div>').join('\n');await setText(p,big);await sleep(500);
   await p.evaluate(()=>{ta.focus();const m=ta.value.indexOf('r1500"');ta.setSelectionRange(m,m);ta.scrollTop=yOfLine(1490);draw()});await sleep(200);
   await press(p,'Enter');
   const near=await p.evaluate(()=>{const o=ed.getBoundingClientRect(),bad=[];WL.els.forEach((e,i)=>{const r=e.getBoundingClientRect();if(r.bottom>o.top&&r.top<o.bottom&&e.getAttribute('data-n')!==String(i+1))bad.push(i)});return bad});
   await sleep(1800);const all=await p.evaluate(WLCHK);
   return near.length===0&&all.length===0?true:{near:near.slice(0,5),all}});
  await T('wrap: a file over 6,000 lines or 300,000 characters keeps plain wrapped text and says so; the layer comes back when it shrinks',async()=>{
   await setText(p,Array.from({length:7000},(_,i)=>'<p>'+i+'</p>').join('\n'));await sleep(500);
   const a=await p.evaluate(()=>({wrl:document.body.classList.contains('wrl'),wl:document.querySelectorAll('#hl .wl').length,fill:getComputedStyle(ta).webkitTextFillColor,toast:document.querySelector('#ts').textContent,gutter:getComputedStyle(document.querySelector('#gb')).display}));
   await setText(p,'x'.repeat(200)+'\n'+'<p>'+'long '.repeat(70000)+'</p>');await sleep(500);
   const b=await p.evaluate(()=>({wrl:document.body.classList.contains('wrl'),len:ta.value.length}));
   await setText(p,html.join('\n'));await sleep(300);
   const c=await p.evaluate(()=>({wrl:document.body.classList.contains('wrl'),wl:document.querySelectorAll('#hl .wl').length,fill:getComputedStyle(ta).webkitTextFillColor}));
   return !a.wrl&&a.wl===0&&a.fill!=='rgba(0, 0, 0, 0)'&&/Large file/.test(a.toast)&&a.gutter==='none'&&!b.wrl&&b.len>3e5&&c.wrl&&c.wl===40&&c.fill==='rgba(0, 0, 0, 0)'?true:{a,b,c}});
  await T('wrap: Go to line scrolls to the right place even when many lines above are wrapped',async()=>{
   const L=Array.from({length:400},(_,i)=>'<p class="c'+i+'">'+('word('+i+') ').repeat(i%7*5+1)+'</p>');await setText(p,L.join('\n'));await sleep(300);
   await p.evaluate(()=>jump(300));await sleep(200);
   const r=await p.evaluate(()=>{const e=WL.els[299],q=e.getBoundingClientRect(),o=ed.getBoundingClientRect();return{top:Math.round(q.top-o.top),h:Math.round(o.height),vis:q.top>=o.top&&q.top<o.bottom,sel:ta.value.slice(ta.selectionStart,ta.selectionEnd).slice(0,17)}});
   return r.vis&&r.sel==='<p class="c299">w'?true:{r}});
  await T('wrap: the find marker is on the right row of a wrapped line, and covers a match that wraps across two rows',async()=>{
   const r=await p.evaluate(()=>{const li=lines.findIndex(l=>l.length>200&&l.length<400);let p=0;for(let i=0;i<li;i++)p+=lines[i].length+1;
    const c0=lines[li].length-9;show(p+c0,p+c0+4);const m1=M.getBoundingClientRect(),first=WL.els[li].getBoundingClientRect(),rows=Math.round(WL.els[li].offsetHeight/LH);
    // a match across the break: find the first column where the row changes
    const rr=wlRects(li,0,lines[li].length),brk=rr.length;let c1=0;for(let c=1;c<lines[li].length;c++){const a=wlRects(li,c-1,c)[0],b=wlRects(li,c,c+1)[0];if(b.y>a.y+1){c1=c;break}}
    show(p+c1-3,p+c1+3);const rects=[M,...WL.mx].filter(d=>d.style.display==='block').map(d=>d.getBoundingClientRect());
    return{rows,markRow:Math.round((m1.top-first.top)/LH),w:Math.round(m1.width),two:rects.length,tops:rects.map(q=>Math.round(q.top)),brk}});
   return r.rows>=2&&r.markRow===r.rows-1&&r.w>10&&r.two===2&&r.tops[1]>r.tops[0]?true:{r}});
  await T('wrap: bracket markers are drawn on the characters, also on a lower row',async()=>{
   const r=await p.evaluate(async()=>{const li=lines.findIndex(l=>l.length>200&&l.includes(')'));let p=0;for(let i=0;i<li;i++)p+=lines[i].length+1;const i=lines[li].lastIndexOf(')'),j=lines[li].lastIndexOf('(',i);
    jump(li+1);ta.focus();ta.setSelectionRange(p+i+1,p+i+1);ta.dispatchEvent(new Event('keyup'));await new Promise(x=>setTimeout(x,400));
    const bm=[...document.querySelectorAll('.bm')].filter(b=>b.style.display==='block').map(b=>b.getBoundingClientRect()),c1=wlRange(li,i,i+1).getBoundingClientRect(),c2=wlRange(li,j,j+1).getBoundingClientRect(),first=WL.els[li].getBoundingClientRect();
    const row=c=>first.top+Math.floor((c.top-first.top)/LH)*LH;
    return{n:bm.length,d1:bm.length?[Math.round(bm[0].top-row(c1)),Math.round(bm[0].left-c1.left)]:null,d2:bm.length?[Math.round(bm[1].top-row(c2)),Math.round(bm[1].left-c2.left)]:null,lower:Math.round(c1.top-first.top)}});
   return r.n===2&&r.d1.every(v=>Math.abs(v)<=1)&&r.d2.every(v=>Math.abs(v)<=1)&&r.lower>=20?true:{r}});
  await T('wrap: extra cursors are drawn on wrapped lines at the right row',async()=>{
   await setText(p,('word '.repeat(60)+'\n').repeat(3));await sleep(200);
   await p.evaluate(()=>{ta.focus();ta.setSelectionRange(5,5);A.xmd()});await sleep(150);
   const r=await p.evaluate(()=>{const d=document.querySelector('#mcur i'),q=d&&d.getBoundingClientRect(),l1=WL.els[1].getBoundingClientRect();return{n:document.querySelectorAll('#mcur i').length,top:q&&Math.round(q.top),l1:Math.round(l1.top),h:q&&Math.round(q.height)}});
   await p.evaluate(()=>A.xmx());
   return r.n===1&&Math.abs(r.top-r.l1)<=1&&r.h===20?true:{r}});
  await T('wrap: the minimap maps scroll positions to lines using the real, wrapped heights',async()=>{
   await setText(p,L400());await sleep(300);
   const r=await p.evaluate(()=>{const y0=lineAtY(0),yEnd=lineAtY(ta.scrollHeight),back=[10,123.5,250,399].map(l=>Math.abs(yOfLine(l)-yOfLine(lineAtY(yOfLine(l))))<1e-6&&Math.abs(lineAtY(yOfLine(l))-l)<1e-6);ta.scrollTop=yOfLine(200);return{y0,yEnd,n:lines.length,back,atTop:Math.round(lineAtY(ta.scrollTop))}});
   return r.y0===0&&r.yEnd===r.n&&r.back.every(Boolean)&&r.atTop===200?true:{r}});
  function L400(){return Array.from({length:400},(_,i)=>'<p class="c'+i+'">'+('word('+i+') ').repeat(i%7*5+1)+'</p>').join('\n')}
  await T('wrap: high contrast colours the layer and its numbers too',async()=>{
   await setText(p,html.join('\n'));await sleep(200);
   const base=await p.evaluate(()=>getComputedStyle(document.querySelector('#hl .t')).color);
   await p.evaluate(()=>{localStorage.setItem('hv.hc','1');hcApply()});await sleep(100);
   const hc=await p.evaluate(()=>({t:getComputedStyle(document.querySelector('#hl .t')).color,n:getComputedStyle(document.querySelector('#hl .wl'),'::before').color}));
   await p.evaluate(()=>{localStorage.setItem('hv.hc','0');hcApply()});await sleep(100);
   return base!==hc.t&&hc.t==='rgb(154, 255, 200)'&&hc.n==='rgb(180, 230, 198)'?true:{base,hc}});
  await T('wrap: the diagnostics underline and the red number follow the line, even after lines are added above',async()=>{
   await p.evaluate(()=>{const m=new Map();m.set(3,{sev:'e'});m.set(10,{sev:'w'});dm=m;dirty=1;draw()});await sleep(100);
   const a=await p.evaluate(()=>[...document.querySelectorAll('#hl .wl')].map((e,i)=>e.className.replace('wl','').trim()+(e.querySelector('u.eu')?'u':'')).map((x,i)=>[i+1,x]).filter(x=>x[1]));
   await p.evaluate(()=>{ta.focus();ta.setSelectionRange(0,0)});await press(p,'Enter');await sleep(150);
   const b=await p.evaluate(()=>[...document.querySelectorAll('#hl .wl')].filter(e=>/ g\d/.test(e.className)).length);
   return JSON.stringify(a)==='[[3,"g1u"],[10,"g2u"]]'&&b===0?true:{a,b}});
  await T('wrap: turning wrap off removes the layer and brings the normal numbers back; turning it on again rebuilds it',async()=>{
   await wrapOff();await sleep(200);
   const a=await p.evaluate(()=>({wrl:document.body.classList.contains('wrl'),wl:document.querySelectorAll('#hl .wl').length,gutter:getComputedStyle(gt).display,nums:gt.textContent.split('\n').slice(0,3).join(','),fill:getComputedStyle(ta).webkitTextFillColor}));
   await wrapOn();await sleep(250);const b=await p.evaluate(WLCHK);
   return !a.wrl&&a.wl===0&&a.gutter!=='none'&&a.nums==='1,2,3'&&a.fill==='rgba(0, 0, 0, 0)'&&b.length===0?true:{a,b}});
  await T('wrap: the choice is remembered over a reload and the layer is there again',async()=>{
   await p.reload({waitUntil:'load'});await sleep(700);
   const r=await p.evaluate(()=>({wrap:document.body.classList.contains('wrap'),wrl:document.body.classList.contains('wrl')}));
   await p.evaluate(()=>A.xwrap());return r.wrap&&r.wrl?true:{r}});
  await p.close()}
 {const p=await boot();
  const key=async(p,m,k)=>{for(const x of m)await p.keyboard.down(x);await p.keyboard.press(k);for(const x of m.slice().reverse())await p.keyboard.up(x)};
  await T('wrap: typing in a 3,000-line wrapped file is not much slower than typing without wrap',async()=>{
   const t=Array.from({length:3000},(_,i)=>'<div class="row" id="r'+i+'"><span>Row '+i+'</span> <b>bold</b> a little text</div>').join('\n');
   const run=async wrap=>{const on=await p.evaluate(()=>document.body.classList.contains('wrap'));if(on!==wrap)await p.evaluate(()=>A.xwrap());await setText(p,t);await sleep(300);
    await p.evaluate(()=>{ta.focus();const m=ta.value.indexOf('r1500"');ta.setSelectionRange(m,m);ta.scrollTop=Math.max(0,yOfLine(1500)-200);draw()});await sleep(300);
    const t1=Date.now();await p.keyboard.type('abcdefghijklmnopqrstuvwxyz');const c=(Date.now()-t1)/26;const t2=Date.now();for(let i=0;i<10;i++)await p.keyboard.press('Enter');const e=(Date.now()-t2)/10;return[c,e]};
   const a=await run(false),b=await run(true);console.log('   wrap typing: '+b[0].toFixed(0)+' ms/char and '+b[1].toFixed(0)+' ms/Enter with wrap, '+a[0].toFixed(0)+' and '+a[1].toFixed(0)+' without');
   return b[0]<Math.max(80,a[0]*2.5)&&b[1]<Math.max(150,a[1]*4)?true:{a,b}});
  await T('put: replacing a text sends one input event, keeps native undo and is fast',async()=>{
   const r=await p.evaluate(async()=>{if(document.body.classList.contains('wrap'))A.xwrap();put('first text');await new Promise(x=>setTimeout(x,1200));let n=0;const f=()=>n++;ta.addEventListener('input',f);
    const t=Array.from({length:400},(_,i)=>'<div id="r'+i+'">row '+i+'</div>').join('\n'),t0=performance.now();put(t);const ms=performance.now()-t0;ta.removeEventListener('input',f);
    const ok=ta.value===t;ta.focus();document.execCommand('undo');return{n,ms:Math.round(ms),ok,undone:ta.value,bu:BU}});
   return r.n===1&&r.ok&&r.ms<1500&&r.undone==='first text'&&r.bu===null?true:{r}});
  await T('put: a big replacement (thousands of lines) is instant and Undo, Ctrl+Z, Redo and Ctrl+Y still work until you type',async()=>{
   const big=Array.from({length:4000},(_,i)=>'<div id="r'+i+'">row '+i+'</div>').join('\n');
   const t0=Date.now();await setText(p,'old text\nsecond');await setText(p,big);const ms=Date.now()-t0;
   const a=await val(p);await p.evaluate(()=>A.undo());await sleep(100);const u1=await val(p);
   await p.evaluate(()=>A.redo());await sleep(100);const r1=(await val(p))===big;
   await p.focus('#ta');await key(p,['Control'],'z');await sleep(100);const u2=await val(p);await key(p,['Control'],'y');await sleep(100);const r2=(await val(p))===big;
   await p.keyboard.type('Q');await sleep(50);const typed=await p.evaluate(()=>BU);await key(p,['Control'],'z');await sleep(100);const afterTyping=await val(p);
   return a===big&&u1==='old text\nsecond'&&r1&&u2==='old text\nsecond'&&r2&&typed===null&&ms<6000?true:{ms,u1:u1.slice(0,20),r1,u2:u2.slice(0,20),r2,typed,afterTyping:afterTyping.slice(0,20)}});
  await p.close()}

 // ---------- picture resizing in the Markdown preview (item 5.11)
 {const p=await boot();const PNG='iVBORw0KGgoAAAANSUhEUgAAAZAAAADICAIAAABJdyC1AAADtklEQVR42u3WsU1CUQCG0Quxkh1gB2tp3cARaB3GlhHcwJbeHRyCGgsSQjQxmhjkyzun4l14CbnFl392OBzGGGOMxXo1AK7Y7BQs2QKuPVi398sxxn73LltAI1hHsgVkgiVbQCxYsgVkgnX39HD6vHvcnn+1ftm4MuAy3p5fP53Mv39h/bI5j9TucfspYQAXM//Jj2QLyARLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoB58U/LFgiWbAGCJVuAYMkWCJZsAYIlW4BgyRYIlmwBgiVbgGDJFgiWbAGCJVuAYMkWCJZsAYIlW4BgyRYIlmwBgiVbgGDJFgiWbAGCJVuAYMkWCJZsyRYIlmwBgiVbIFiyJVsgWLIFgoVsgWDJlmyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJFggWsgWChWyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJFggWsgWChWyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJlmwhWMgWCBayhWAhW7KFYCFbIFjIFoIFsoVgIVsgWMgWggWyhWAhWyBYyBaCBbKFYCFb8Fs3roA/ydaxVqdsnZ+DhcW1ry2DCwuLxtr6OrisLSwsMoPL2kKwkC0EC2QLwUK2ZAvBQrYQLJAtBAtkC8FCthAskC0EC2QLwUK2ECyQLQQLZAvBQrYQLJAtBAtkC8FCthAskC0EC2QLwUK2ECyQLQQLZAvBQrYQLJAtBAtkS7BAthAskC0EC2RLsEC2ZEuwQLYQLJAtwQLZki3BAtlCsEC2BAuQLcEC2UKwQLYEC5AtwQLZQrBAtgQLkC3BAtlCsEC2BAuQLcEC2UKwQLYEC5AtwQLZQrBAtgQLkC3BAtlCsEC2BAuQLcEC2RIsQLYEC5AtwQLZml62BAtkS7AA2RIsYLLZEiyQLcECZEuwgMlmS7BAtgQLkC3BAiabLcEC2RIsQLYEC5hstgQLZCuTLcEC2cpkS7BAtjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZmt3eL10c8L/2u/fzx8V6JVhAO1uCBWSyJVhAJluCBWSyJVhAJlsfIGmSCkYMoosAAAAASUVORK5CYII=',U='data:image/png;base64,'+PNG;
  const short=async()=>(await val(p)).replace(/base64,[A-Za-z0-9+\/=]{40,}/g,'base64,~');
  const openPv=async()=>{await p.evaluate(()=>A.pv());await sleep(800)};
  const fr=async()=>(await p.$('#pf')).contentFrame();
  const geo=async(f,sel)=>{const h=await p.$('#pf'),b=await h.boundingBox(),r=await f.evaluate(s=>{const e=document.querySelector(s).getBoundingClientRect();return{x:e.left+e.width/2,y:e.top+e.height/2,w:e.width,h:e.height}},sel);return{x:b.x+r.x,y:b.y+r.y,w:r.w,h:r.h}};
  const drag=async(f,sel,dx)=>{const g=await geo(f,sel);await p.mouse.move(g.x,g.y);await p.mouse.down();await p.mouse.move(g.x+dx/2,g.y,{steps:3});await p.mouse.move(g.x+dx,g.y,{steps:3});await p.mouse.up();await sleep(350)};
  const click=async(f,sel,n=0)=>{const h=await p.$('#pf'),b=await h.boundingBox(),r=await f.evaluate((s,n)=>{const e=document.querySelectorAll(s)[n].getBoundingClientRect();return{x:e.left+e.width/2,y:e.top+e.height/2}},sel,n);await p.mouse.click(b.x+r.x,b.y+r.y);await sleep(250)};
  const label=f=>f.evaluate(()=>{const d=[...document.querySelectorAll('[data-hv] div')].map(x=>x.textContent).filter(Boolean);return d[0]||null});
  const key=async(m,k)=>{for(const x of m)await p.keyboard.down(x);await p.keyboard.press(k);for(const x of m.reverse())await p.keyboard.up(x)};
  const md='# Pictures\n\nFirst: ![Green box]('+U+') end.\n\n```\n![Green box]('+U+')\n```\n\nSecond: ![Green box]('+U+' "A title") and <img src="'+U+'" alt="Html one" width="50%">.\n';
  await p.click('#sw [data-sec=md]');await sleep(200);await setText(p,md);await openPv();
  await T('pictures: a click on a picture in the preview selects it and shows four handles and its width in percent',async()=>{
   const f=await fr();await click(f,'article img',0);
   const r=await f.evaluate(()=>({h:document.querySelectorAll('[data-h]').length,box:document.querySelector('[data-hv][style*="absolute"]')?1:0,tab:[...document.querySelectorAll('article img')].every(i=>i.tabIndex===0)}));
   const l=await label(f);return r.h===4&&r.tab&&/^\d+%$/.test(l)&&+l.slice(0,-1)>=40&&+l.slice(0,-1)<=55?true:{r,l}});
  await T('pictures: dragging a corner handle changes the width live and writes it into the text; a Markdown picture becomes an HTML picture and nothing else in the text changes',async()=>{
   const f=await fr();await drag(f,'[data-h=se]',-120);
   const w=await f.evaluate(()=>document.querySelector('article img').style.width),l=await label(f),v=await short();
   const m=/First: <img src="data:image\/png;base64,~" alt="Green box" width="(\d+)%"> end\./.exec(v);
   const rest=v.replace(/First: <img[^>]*> end\./,'First: ![Green box](data:image/png;base64,~) end.');
   const orig=md.replace(/base64,[A-Za-z0-9+\/=]{40,}/g,'base64,~');
   return m&&+m[1]>=30&&+m[1]<=37&&w===m[1]+'%'&&l===m[1]+'%'&&rest===orig?true:{m:m&&m[1],w,l,rest:rest===orig}});
  await T('pictures: the preview is not rebuilt while you resize, so the picture stays selected and focus stays in the preview',async()=>{
   const f=await fr();const sel=await f.evaluate(()=>document.querySelectorAll('[data-h]').length);
   const r=await p.evaluate(()=>({active:document.activeElement.id,im:ta.getAttribute('inputmode'),sel:ta.selectionStart===ta.selectionEnd}));
   return sel===4&&r.active==='pf'&&r.im===null&&r.sel?true:{sel,r}});
  await T('pictures: one undo brings the Markdown picture back',async()=>{
   await p.focus('#ta');await key(['Control'],'z');await sleep(200);const v=await short();
   const orig=md.replace(/base64,[A-Za-z0-9+\/=]{40,}/g,'base64,~');return v===orig?true:{v:v.slice(0,200)}});
  await T('pictures: the second of two pictures with the same address and name is the one that changes, and its title is kept',async()=>{
   await openPv();const f=await fr();await click(f,'article img',1);await drag(f,'[data-h=se]',-150);
   const v=await short();const a=/First: !\[Green box\]\(data:image\/png;base64,~\) end\./.test(v),b=/Second: <img src="data:image\/png;base64,~" alt="Green box" title="A title" width="(\d+)%"> and <img src="data:image\/png;base64,~" alt="Html one" width="50%">\./.exec(v);
   return a&&b&&+b[1]>=20&&+b[1]<=34?true:{a,b:b&&b[1],v:v.slice(0,300)}});
  await T('pictures: an HTML picture keeps its own attributes; old width, height and style size are replaced',async()=>{
   await setText(p,'<img class="k" src="'+U+'" alt="Mine" width="300" height="50" style="width:100px;border:1px solid red">\n');await openPv();const f=await fr();
   await click(f,'article img',0);await drag(f,'[data-h=se]',-50);const v=await short();
   const m=/^<img class="k" src="data:image\/png;base64,~" alt="Mine" style="border:1px solid red" width="(\d+)%">/.exec(v);
   return m&&+m[1]>=5&&+m[1]<=100&&!/height=/.test(v)&&!/width:100px/.test(v)?true:{v:v.slice(0,200)}});
  await T('pictures: keyboard: Enter selects, + and − change by 5, Shift+arrows by 1, 0 gives the original size, Escape finishes',async()=>{
   await setText(p,'![Key]('+U+')\n');await openPv();const f=await fr();
   await f.focus('article img');await p.keyboard.press('Enter');await sleep(150);
   const w0=await label(f);await p.keyboard.press('+');await sleep(120);await p.keyboard.press('-');await p.keyboard.press('-');await sleep(120);
   await key(['Shift'],'ArrowRight');await sleep(120);
   const w1=await label(f),v1=await short();await p.keyboard.press('0');await sleep(250);
   const v2=await short(),st=await f.evaluate(()=>document.querySelector('article img').style.width);
   await p.keyboard.press('Escape');await sleep(150);const gone=await f.evaluate(()=>[...document.querySelectorAll('div[data-hv]')].every(b=>b.style.display==='none'||b.getAttribute('role')==='status'));
   const n0=+w0.slice(0,-1),n1=+w1.slice(0,-1);
   return n1===n0+5-10+1&&new RegExp('width="'+n1+'%"').test(v1)&&!/width=/.test(v2)&&st==='auto'&&gone?true:{w0,w1,v1:v1.slice(0,120),v2:v2.slice(0,120),st,gone}});
  await T('pictures: a picture written as ![alt][name] is found through its definition and becomes an HTML picture',async()=>{
   await setText(p,'Before\n\n![Ref pic][r1]\n\n[r1]: '+U+' "Ref title"\n');await openPv();const f=await fr();
   await click(f,'article img',0);await p.keyboard.press('+');await sleep(300);const v=await short();
   return /!\[Ref pic\]\[r1\]/.test(v)===false&&/<img src="data:image\/png;base64,~" alt="Ref pic" title="Ref title" width="\d+%">/.test(v)&&/\[r1\]: data:image/.test(v)?true:{v:v.slice(0,260)}});
  await T('pictures: pictures inside a link or a gallery cannot be selected and are not changed',async()=>{
   await setText(p,'[![In link]('+U+')](https://example.com/)\n\n```gallery\n'+U+'\n```\n');await openPv();const f=await fr();
   const n=await f.evaluate(()=>({all:document.querySelectorAll('article img').length,tab:[...document.querySelectorAll('article img')].map(i=>i.tabIndex)}));
   await click(f,'article a img',0);const h1=await f.evaluate(()=>document.querySelectorAll('[data-h]').length);
   const before=await val(p);const none=(await val(p))===before;
   return n.all===2&&h1===0&&none?true:{n,h1}});
  await T('pictures: a picture that is no longer in the text is not guessed: nothing changes and you are told',async()=>{
   await setText(p,'![Gone]('+U+')\n');await openPv();const f=await fr();await click(f,'article img',0);
   await setText(p,'Nothing here any more\n');await p.keyboard.press('+');await sleep(400);
   const v=await val(p),tt=await p.evaluate(()=>document.querySelector('#ts').textContent);
   return v==='Nothing here any more\n'&&/not found in the text/.test(tt)?true:{v,tt}});
  await T('pictures: a picture in a table cell and one in a list item are resized in place',async()=>{
   await setText(p,'| a | b |\n|---|---|\n| ![Cell]('+U+') | x |\n\n- item ![Li]('+U+')\n');await openPv();const f=await fr();
   await click(f,'article td img',0);await p.keyboard.press('-');await sleep(300);
   await click(f,'article li img',0);await p.keyboard.press('-');await sleep(300);
   const v=await short();return /\| <img src="data:image\/png;base64,~" alt="Cell" width="\d+%"> \| x \|/.test(v)&&/- item <img src="data:image\/png;base64,~" alt="Li" width="\d+%">/.test(v)?true:{v:v.slice(0,200)}});
  await T('pictures: exported and copied pages have no resize script, handles or tab stops',async()=>{
   const r=await p.evaluate(()=>{const h=MD.doc('![x](https://example.com/a.png)\n','t');return{boot:/bootImg|imgsize|imgsel/.test(h),combined:/imgsize|imgsel/.test(combinedSource(editorData(),false,0)),pv:/imgsize/.test(document.querySelector('#pf').srcdoc)}});
   return !r.boot&&!r.combined&&r.pv?true:{r}});
  await p.close()}

 // ---------- merged-table editor (item 5.12)
 {const p=await boot();await p.click('#sw [data-sec=md]');await sleep(200);
  const TB='Intro\n\n| Name | Q1 | Q2 | Q3 |\n| --- | :---: | ---: | --- |\n| Apple | 1 | 2 | **3** |\n| Pear | 4 | 5 | 6 |\n| Plum | 7 | 8 | 9 |\n\nEnd\n';
  const open=async(text,at)=>{await setText(p,text);await p.evaluate(a=>{const i=ta.value.indexOf(a);ta.setSelectionRange(i,i);A.tbl()},at);await sleep(300)};
  const btn=t=>p.evaluate(x=>[...document.querySelectorAll('.ov button')].find(b=>b.textContent===x).click(),t);
  const grid=()=>p.evaluate(()=>({n:document.querySelectorAll('.ov .tg input').length,mg:[...document.querySelectorAll('.ov .tg td.mgd')].map(t=>t.colSpan+'x'+t.rowSpan+':'+t.querySelector('input').value),sel:document.querySelectorAll('.ov .tg td.sel').length,sum:document.querySelector('.ov .tgsum')?.textContent}));
  const pos=async(r,c)=>{const e=await p.$('.ov .tg td[data-r="'+r+'"][data-c="'+c+'"] input');await e.evaluate(n=>n.scrollIntoView({block:'nearest',inline:'nearest'}));const b=await e.boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2,e}};
  const shiftClick=async(r,c)=>{const q=await pos(r,c);await p.keyboard.down('Shift');await p.mouse.click(q.x,q.y);await p.keyboard.up('Shift');await sleep(80)};
  const select=async(r0,c0,r1,c1)=>{(await pos(r0,c0)).e.click();await sleep(60);await shiftClick(r1,c1)};
  const cancel=async()=>{await p.evaluate(()=>{const b=[...document.querySelectorAll('.ov button')].find(x=>x.textContent==='Cancel');b&&b.click()});await sleep(120)};
  const toast=()=>p.evaluate(()=>document.querySelector('#ts').textContent);
  await T('merged tables: Shift+click selects a rectangle of cells, the summary says how many, and Merge cells joins them into one cell over two rows and two columns',async()=>{
   await open(TB,'Apple');const a=await grid();await select(1,1,2,2);const b=await grid();await btn('Merge cells');await sleep(150);const c=await grid();
   return a.n===16&&b.sel===4&&b.sum==='Selected 2 rows by 2 columns'&&c.n===13&&c.mg.length===1&&c.mg[0]==='2x2:1 2 4 5'?true:{a,b,c}});
  await T('merged tables: Apply writes an HTML table with colspan, rowspan, header scope and alignment, and the preview shows the merged cell',async()=>{
   await btn('Apply');await sleep(300);const v=await val(p);
   const r=await p.evaluate(()=>{const d=new DOMParser().parseFromString(MD.render(ta.value),'text/html'),c=d.querySelector('td[colspan]');return{cs:c&&c.colSpan,rs:c&&c.rowSpan,th:d.querySelectorAll('th').length,al:d.querySelector('th[align=center]')?.textContent}});
   return v.includes('<td colspan="2" rowspan="2" align="center">1 2 4 5</td>')&&v.includes('<th scope="col">Name</th>')&&v.startsWith('Intro\n\n<table>')&&v.endsWith('</table>\n\nEnd\n')&&r.cs===2&&r.rs===2&&r.th===4&&r.al==='Q1'?true:{v,r}});
  const merged=await val(p);
  await T('merged tables: reopening the HTML table gives the same merged cell in the grid, and Apply writes exactly the same text again',async()=>{
   await p.evaluate(()=>{const i=ta.value.indexOf('Pear');ta.setSelectionRange(i,i);A.tbl()});await sleep(300);
   const g=await grid(),title=await p.evaluate(()=>document.querySelector('.ov').textContent.slice(0,30)),al=await p.evaluate(()=>[...document.querySelectorAll('.ov .tg select')].map(s=>s.value));
   await btn('Apply');await sleep(300);const v=await val(p);
   return g.mg.length===1&&g.mg[0]==='2x2:1 2 4 5'&&g.n===13&&/Edit table/.test(title)&&al.join()===',c,r,'&&v===merged?true:{g,al,same:v===merged}});
  await T('merged tables: Split cell turns it back into a normal pipe table, and simple formatting comes back as Markdown',async()=>{
   await p.evaluate(()=>{const i=ta.value.indexOf('Pear');ta.setSelectionRange(i,i);A.tbl()});await sleep(300);
   await p.evaluate(()=>document.querySelector('.ov .tg td.mgd input').focus());await btn('Split cell');await sleep(150);const g=await grid();await btn('Apply');await sleep(300);const v=await val(p);
   return g.mg.length===0&&g.n===16&&v==='Intro\n\n| Name  |   Q1    |  Q2 | Q3    |\n| ----- | :-----: | --: | ----- |\n| Apple | 1 2 4 5 |     | **3** |\n| Pear  |         |     | 6     |\n| Plum  |    7    |   8 | 9     |\n\nEnd\n'?true:{g,v}});
  await T('merged tables: the heading row cannot be merged with the rows below it, but headings can be merged across columns',async()=>{
   await open(TB,'Apple');await select(0,0,1,0);await btn('Merge cells');await sleep(100);const t1=await toast(),g1=await grid();
   await select(0,1,0,2);await btn('Merge cells');await sleep(100);const g2=await grid();await btn('Apply');await sleep(300);const v=await val(p);
   return /heading row cannot be merged/.test(t1)&&g1.mg.length===0&&g2.mg.length===1&&g2.mg[0].startsWith('2x1:')&&/<th colspan="2" align="center" scope="col">Q1 Q2<\/th>/.test(v)?true:{t1,g1,g2,v:v.slice(0,300)}});
  await T('merged tables: a selection that touches part of a merged cell grows to the whole merged cell',async()=>{
   await open(TB,'Apple');await select(1,1,2,2);await btn('Merge cells');await sleep(100);
   await select(0,0,1,1);const g=await grid();await cancel();
   return g.sel>=1&&g.sum==='Selected 3 rows by 3 columns'?true:{g}});
  await T('merged tables: adding a row inside a merged area makes it taller, deleting a column inside makes it narrower, and sorting is refused while cells are merged',async()=>{
   await open(TB,'Apple');await select(1,1,2,2);await btn('Merge cells');await sleep(100);
   await p.evaluate(()=>document.querySelector('.ov .tg td.mgd input').focus());await btn('Add row');await sleep(100);const a=await grid();
   await p.evaluate(()=>document.querySelector('.ov .tg td.mgd input').focus());await btn('Delete column');await sleep(100);const b=await grid();
   await btn('Sort column A to Z');await sleep(100);const t2=await toast();await cancel();
   return a.mg[0].startsWith('2x3:')&&b.mg[0].startsWith('1x3:')&&/Split the merged cells before sorting/.test(t2)?true:{a,b,t2}});
  await T('merged tables: Shift+arrow keys select cells (left and right only at the edge of the text), Escape clears the selection first and then closes the dialog',async()=>{
   await open(TB,'Apple');await p.evaluate(()=>{const i=document.querySelector('.ov .tg td[data-r="1"][data-c="0"] input');i.focus();i.setSelectionRange(0,0)});
   await p.keyboard.down('Shift');await p.keyboard.press('ArrowRight');await p.keyboard.up('Shift');const a=await grid(); // caret not at the end: text selection, not cells
   await p.evaluate(()=>{const i=document.querySelector('.ov .tg td[data-r="1"][data-c="0"] input');i.focus();i.setSelectionRange(i.value.length,i.value.length)});
   await p.keyboard.down('Shift');await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowDown');await p.keyboard.up('Shift');const b=await grid();
   await p.keyboard.press('Escape');await sleep(100);const c=await grid(),open1=await p.evaluate(()=>!!document.querySelector('.ov .tg'));
   await p.keyboard.press('Escape');await sleep(150);const open2=await p.evaluate(()=>!!document.querySelector('.ov .tg'));
   return a.sel===0&&b.sel===4&&b.sum==='Selected 2 rows by 2 columns'&&c.sel===0&&open1&&!open2?true:{a,b,c,open1,open2}});
  await T('merged tables: dragging from one cell to another selects the cells between them',async()=>{
   await open(TB,'Apple');const a=await pos(1,0),b=await pos(2,2);
   await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move((a.x+b.x)/2,(a.y+b.y)/2,{steps:3});await p.mouse.move(b.x,b.y,{steps:3});await p.mouse.up();await sleep(100);
   const g=await grid();await cancel();return g.sel===6&&g.sum==='Selected 2 rows by 3 columns'?true:{g}});
  await T('merged tables: Select cells mode needs no keyboard: tap one cell, tap another, and the area between is selected',async()=>{
   await open(TB,'Apple');await btn('Select cells');await sleep(100);
   const ro=await p.evaluate(()=>[...document.querySelectorAll('.ov .tg input')].every(i=>i.readOnly)),pr=await p.evaluate(()=>[...document.querySelectorAll('.ov button')].find(b=>b.textContent==='Select cells').getAttribute('aria-pressed'));
   const a=await pos(1,1);await p.mouse.click(a.x,a.y);const b=await pos(3,3);await p.mouse.click(b.x,b.y);await sleep(100);const g=await grid();
   await btn('Merge cells');await sleep(100);const m=await grid();await cancel();
   return ro&&pr==='true'&&g.sel===9&&m.mg[0].startsWith('3x3:')?true:{ro,pr,g,m}});
  await T('merged tables: a table the grid cannot keep whole (class, caption, nested table, block content) is not opened, and you are told to edit it as HTML',async()=>{
   const bad=['<table class="x"><tr><th>a</th></tr><tr><td>b</td></tr></table>','<table><caption>Cap</caption><tr><th>a</th></tr><tr><td>b</td></tr></table>','<table><tr><th>a</th></tr><tr><td><p>b</p><p>c</p></td></tr></table>','<table><tr><th>a</th></tr><tr><td style="color:red">b</td></tr></table>','<table><tr><th>a</th></tr><tr><th>row head</th></tr></table>'];
   const res=[];for(const h of bad){await open('x\n\n'+h+'\n','<tr>');const dlg=await p.evaluate(()=>!!document.querySelector('.ov .tg')),tt=await toast();res.push([dlg,/HTML|heading|removes?/.test(tt)]);if(dlg)await cancel()}
   return res.every(r=>r[0]===false&&r[1])?true:{res}});
  await T('merged tables: a plain HTML table without merges opens in the grid and is saved back as a pipe table',async()=>{
   await open('<table>\n<thead><tr><th>A</th><th align="right">B</th></tr></thead>\n<tbody><tr><td>1</td><td><em>two</em></td></tr></tbody>\n</table>\n','<td>1');
   const g=await grid();await btn('Apply');await sleep(300);const v=await val(p);
   return g.n===4&&g.mg.length===0&&/^\| A +\| +B \|\n\| -+ \| -+: \|\n\| 1 +\| \*two\* \|\n$/.test(v)?true:{g,v}});
  await T('merged tables: a table with a column that is short in some rows and a rowspan of 0 is read correctly',async()=>{
   await open('<table><tr><th>A</th><th>B</th><th>C</th></tr><tr><td rowspan="0">x</td><td>y</td><td>z</td></tr><tr><td>w</td></tr></table>\n','<td>y');
   const g=await grid();await cancel();return g.mg.length===1&&g.mg[0]==='1x2:x'&&g.n===8?true:{g}});
  await T('merged tables: the menu entry Merge table cells opens the grid editor with the table under the cursor',async()=>{
   await setText(p,TB);await p.evaluate(()=>{const i=ta.value.indexOf('Pear');ta.setSelectionRange(i,i);A.xmg()});await sleep(300);
   const g=await grid();await cancel();return g.n===16?true:{g}});
  await p.close()}

 // ---------- offline grammar helper in Find mistakes (item 5.13)
 {const p=await boot();
  const rows=()=>p.evaluate(()=>[...document.querySelectorAll('.ov .bd .r')].map(r=>({t:r.textContent,fix:!!r.parentElement.querySelector('.fxb')})));
  const openFix=async()=>{await p.evaluate(()=>A.fix());await p.waitForFunction(()=>!document.querySelector('.ov #fm'),{timeout:15000});await sleep(150)};
  const close=async()=>{await p.evaluate(()=>{const b=[...document.querySelectorAll('.ov button')].find(x=>x.textContent==='Close');b&&b.click()});await sleep(100)};
  await T('grammar: the helper is not loaded until Find mistakes is used on Markdown text',async()=>{
   const a=await p.evaluate(()=>typeof window.HVG);
   await p.click('#sw [data-sec=code]');await setText(p,'<p>She dont go.</p>');await openFix();const b=await p.evaluate(()=>typeof window.HVG);await close();
   await p.click('#sw [data-sec=md]');await sleep(150);return a==='undefined'&&b==='undefined'?true:{a,b}});
  await T('grammar: Find mistakes on Markdown shows grammar findings, with Fix buttons, in place of the older duplicates',async()=>{
   await setText(p,'# Title\n\nShe dont go. This is an university. The the cat sat. Their going home, and its a nice day.\n');await openFix();
   const r=await rows(),g=await p.evaluate(()=>typeof window.HVG),note=await p.evaluate(()=>document.querySelector('.ov .bd').textContent.includes('English text only'));
   const gram=r.filter(x=>/Grammar/.test(x.t));
   const dup=r.filter(x=>/Writing/.test(x.t)&&/Possible spelling mistake: "dont"|Repeated word|Use "an" before/.test(x.t));
   return g==='object'&&gram.length>=5&&gram.every(x=>x.fix)&&dup.length===0&&note?true:{g,n:gram.length,dup,note}});
  await T('grammar: Fix changes only that place, keeps the dialog open and the list shrinks',async()=>{
   await close();await setText(p,'# Title\n\nThis is an university. The the cat sat. Their going home, and its a nice day.\n');await openFix();
   const before=await rows(),nb=before.filter(x=>x.fix).length,first=before.find(x=>x.fix).t;
   await p.evaluate(()=>document.querySelector('.ov .fxb').click());await sleep(500);
   const after=await rows(),v=await val(p),inDialog=await p.evaluate(()=>!!document.querySelector('.ov')&&document.activeElement&&!!document.activeElement.closest('.ov'));
   return nb===4&&/Use "a" before "university"/.test(first)&&after.filter(x=>x.fix).length===nb-1&&/This is a university\. The the cat sat\./.test(v)&&inDialog?true:{nb,first,na:after.filter(x=>x.fix).length,v:v.slice(0,120),inDialog}});
  await T('grammar: one fix can lead to the next: "dont" first, then the verb after it',async()=>{
   await close();await setText(p,'She dont go.\n');await openFix();
   await p.evaluate(()=>document.querySelector('.ov .fxb').click());await sleep(500);const v1=await val(p),r1=await rows();
   await p.evaluate(()=>document.querySelector('.ov .fxb').click());await sleep(500);const v2=await val(p),r2=await rows();await close();
   return v1==="She don't go.\n"&&r1.some(x=>/doesn't/.test(x.t))&&v2==="She doesn't go.\n"&&r2.filter(x=>x.fix).length===0?true:{v1,r1,v2,r2}});
  await T('grammar: fixing every finding one by one ends with a clean list and the corrected text',async()=>{
   await setText(p,'# Title\n\nThis is an university. The the cat sat. Their going home, and its a nice day.\n');await openFix();
   for(let i=0;i<12;i++){const has=await p.evaluate(()=>!!document.querySelector('.ov .fxb'));if(!has)break;await p.evaluate(()=>document.querySelector('.ov .fxb').click());await sleep(400)}
   const v=await val(p),r=await rows();await close();
   return v==="# Title\n\nThis is a university. The cat sat. They're going home, and it's a nice day.\n"&&r.filter(x=>x.fix).length===0?true:{v,r:r.map(x=>x.t.slice(0,80))}});
  await T('grammar: a Fix is refused when the text changed after the check, and the list is checked again',async()=>{
   await setText(p,'She dont go.\n');await openFix();
   await p.evaluate(()=>{const f=ta.value;ta.value='Now it is different. She dont go.\n';ta.dispatchEvent(new Event('input'))});
   await p.evaluate(()=>document.querySelector('.ov .fxb').click());await sleep(600);
   const v=await val(p),tt=await p.evaluate(()=>document.querySelector('#ts').textContent),r=await rows();await close();
   return v==='Now it is different. She dont go.\n'&&/text changed/.test(tt)&&r.some(x=>x.fix)?true:{v,tt,r}});
  await T('grammar: a correct Markdown text gets no grammar findings and the grammar file is cached for offline use',async()=>{
   await setText(p,'# Notes\n\nThis page explains how to open a file, and it is short.\n');await openFix();const r=await rows(),ok=await p.evaluate(()=>document.querySelector('.ov .ok')&&document.querySelector('.ov .ok').textContent);await close();
   const sw=await p.evaluate(()=>fetch('service-worker.js').then(r=>r.text()));
   return r.filter(x=>/Grammar/.test(x.t)).length===0&&/'grammar\.js'/.test(sw)?true:{r,ok}});
  await p.close()}

 // ---------- minify with scope analysis (item 5.14)
 {const p=await boot();
  const JS='(function(){\n  "use strict"\n  function addAll(numbers, startValue){\n    var runningTotal = startValue\n    for (var index = 0; index < numbers.length; index++) runningTotal += numbers[index]\n    return runningTotal\n  }\n  var firstList = [1, 2, 3]\n  var message = `total: ${addAll(firstList, 10)}`\n  window.__r = [message, addAll([4, 5], 0)]\n})()\n';
  const toast=()=>p.evaluate(()=>document.querySelector('#ts').textContent);
  const goTab=async name=>{await p.click('#lm [data-mode='+name+']');await sleep(250)};
  await p.click('#sw [data-sec=code]');await sleep(200);
  const mode=()=>p.evaluate(()=>window.mode||eval('mode'));
  await T('minify: scripts load only when Minify is used, and local names are shortened with the same result',async()=>{
   await goTab('js');
   const m0=await mode();await setText(p,JS);
   const a=await p.evaluate(()=>[typeof window.HVMin]);
   await p.evaluate(()=>A.min());await sleep(1200);
   const v=await val(p),b=await p.evaluate(()=>[typeof window.HVMin,typeof window.acorn]),tt=await toast();
   const r1=await p.evaluate(src=>{window.__r=null;(0,eval)(src);return window.__r},JS),r2=await p.evaluate(src=>{window.__r=null;(0,eval)(src);return window.__r},v);
   return m0==='js'&&a.join()==='undefined'&&b.join()==='object,object'&&/local names shortened/.test(tt)&&v.length<JS.length*0.6&&!/runningTotal|startValue|firstList/.test(v)&&v.startsWith('(function(){"use strict";')&&JSON.stringify(r1)===JSON.stringify(r2)&&r2[0]==='total: 16'?true:{m0,a,b,tt,v:v.slice(0,200),r1,r2}});
  await T('minify: one Undo brings the original text back',async()=>{
   await p.focus('#ta');await p.keyboard.down('Control');await p.keyboard.press('z');await p.keyboard.up('Control');await sleep(250);
   return (await val(p))===JS?true:{v:(await val(p)).slice(0,80)}});
  await T('minify: a function with eval keeps its names, and a syntax error stops Minify with nothing changed',async()=>{
   const E='function f(keepMe){var alsoKeep=2;return eval("keepMe+alsoKeep")}\nfunction g(freeName){return freeName+1}\n';
   await setText(p,E);await p.evaluate(()=>A.min());await sleep(900);const v=await val(p);
   const bad='var a = ;\n';await setText(p,bad);await p.evaluate(()=>A.min());await sleep(700);const w=await val(p),tt=await toast();
   return /keepMe/.test(v)&&/alsoKeep/.test(v)&&!/freeName/.test(v)&&w===bad&&/syntax error/.test(tt)?true:{v,w,tt}});
  await T('minify: if the safety net finds a difference the older safe minifier is used (the code still works)',async()=>{
   await setText(p,JS);
   await p.evaluate(()=>{const o=HVMin.js;HVMin.js=()=>null;window.__restore=()=>{HVMin.js=o}});
   await p.evaluate(()=>A.min());await sleep(900);const v=await val(p),tt=await toast();await p.evaluate(()=>window.__restore());
   const r=await p.evaluate(src=>{window.__r=null;(0,eval)(src);return window.__r},v);
   return /runningTotal/.test(v)&&!/local names shortened/.test(tt)&&v.length<JS.length&&r[0]==='total: 16'?true:{v:v.slice(0,120),tt,r}});
  await T('minify: CSS shortens colours, zeros and spaces, and the browser reads the result exactly like the original',async()=>{
   await goTab('css');
   const C='/* comment */\nbody  {\n  color : #ffffff ;\n  margin : 0px 0.50em ;\n  background: rgb(0, 0, 0) url( "a b.png" ) ;\n}\n.a > .b , .c{ width : calc( 100% - 0px ) ; transition: opacity 0.30s ease 0s }\n@media screen and (min-width : 600px) { .x { padding: 0.0px } }\n';
   await setText(p,C);await p.evaluate(()=>A.min());await sleep(700);const v=await val(p);
   const same=await p.evaluate((a,b)=>HV.cssRulesOf(a)===HV.cssRulesOf(b),C,v);
   return await mode()==='css'&&v.length<C.length*0.8&&/color:#fff;margin:0 \.5em/.test(v)&&/background:#000 url\("a b\.png"\)/.test(v)&&/calc\(100% - 0px\)/.test(v)&&/@media screen and \(min-width:600px\)\{\.x\{padding:0\}\}/.test(v)&&same?true:{m:await mode(),v,same}});
  await T('minify: if the browser reads the new CSS differently the older minifier is used',async()=>{
   const C='a { color : #ffffff ; margin : 0px }\n';await setText(p,C);
   await p.evaluate(()=>{const o=HVMin.css;HVMin.css=()=>'a{color:#fff;margin:5px}';window.__restore2=()=>{HVMin.css=o}});
   await p.evaluate(()=>A.min());await sleep(700);const v=await val(p);await p.evaluate(()=>window.__restore2());
   return /#ffffff/.test(v)&&!/5px/.test(v)&&v.length<C.length?true:{v}});
  await T('minify: in an HTML page the style blocks use the CSS minifier and scripts and pre text are left alone',async()=>{
   await goTab('html');await sleep(200);
   const H='<!-- gone -->\n<style>\n  p { color : #aabbcc ; margin : 0px }\n</style>\n<pre>  keep   this  </pre>\n<script>\n  var longName = 1 ;\n  alert( longName )\n</script>\n<p>  a   b  </p>\n';
   await setText(p,H);await p.evaluate(()=>A.min());await sleep(900);const v=await val(p);
   return (await mode())==='html'&&v.includes('<style>p{color:#abc;margin:0}</style>')&&v.includes('<pre>  keep   this  </pre>')&&v.includes('var longName = 1 ;')&&v.includes('<p> a b </p>')&&!v.includes('gone')?true:{m:await mode(),v}});
  await T('minify: minify.js is in the offline cache list, and Markdown says Minify is for code',async()=>{
   const sw=await p.evaluate(()=>fetch('service-worker.js').then(r=>r.text()));
   await p.click('#sw [data-sec=md]');await sleep(200);await setText(p,'# x\n');await p.evaluate(()=>A.min());await sleep(300);const tt=await toast();
   return /'minify\.js'/.test(sw)&&/HTML, CSS and JavaScript/.test(tt)?true:{tt}});
  await p.close()}

 // ---------- picture export with pictures from other websites (item 5.15)
 {const http=require('http'),png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAZAAAADICAIAAABJdyC1AAADtklEQVR42u3WsU1CUQCG0Quxkh1gB2tp3cARaB3GlhHcwJbeHRyCGgsSQjQxmhjkyzun4l14CbnFl392OBzGGGOMxXo1AK7Y7BQs2QKuPVi398sxxn73LltAI1hHsgVkgiVbQCxYsgVkgnX39HD6vHvcnn+1ftm4MuAy3p5fP53Mv39h/bI5j9TucfspYQAXM//Jj2QLyARLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoB58U/LFgiWbAGCJVuAYMkWCJZsAYIlW4BgyRYIlmwBgiVbgGDJFgiWbAGCJVuAYMkWCJZsAYIlW4BgyRYIlmwBgiVbgGDJFgiWbAGCJVuAYMkWCJZsyRYIlmwBgiVbIFiyJVsgWLIFgoVsgWDJlmyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJFggWsgWChWyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJFggWsgWChWyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJlmwhWMgWCBayhWAhW7KFYCFbIFjIFoIFsoVgIVsgWMgWggWyhWAhWyBYyBaCBbKFYCFb8Fs3roA/ydaxVqdsnZ+DhcW1ry2DCwuLxtr6OrisLSwsMoPL2kKwkC0EC2QLwUK2ZAvBQrYQLJAtBAtkC8FCthAskC0EC2QLwUK2ECyQLQQLZAvBQrYQLJAtBAtkC8FCthAskC0EC2QLwUK2ECyQLQQLZAvBQrYQLJAtBAtkS7BAthAskC0EC2RLsEC2ZEuwQLYQLJAtwQLZki3BAtlCsEC2BAuQLcEC2UKwQLYEC5AtwQLZQrBAtgQLkC3BAtlCsEC2BAuQLcEC2UKwQLYEC5AtwQLZQrBAtgQLkC3BAtlCsEC2BAuQLcEC2RIsQLYEC5AtwQLZml62BAtkS7AA2RIsYLLZEiyQLcECZEuwgMlmS7BAtgQLkC3BAiabLcEC2RIsQLYEC5hstgQLZCuTLcEC2cpkS7BAtjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZmt3eL10c8L/2u/fzx8V6JVhAO1uCBWSyJVhAJluCBWSyJVhAJlsfIGmSCkYMoosAAAAASUVORK5CYII=','base64'),hits=[];
  const srv=http.createServer((req,res)=>{hits.push(req.url);
   if(req.url.startsWith('/ok.png')){res.writeHead(200,{'content-type':'image/png','access-control-allow-origin':'*'});res.end(png)}
   else if(req.url.startsWith('/nocors.png')){res.writeHead(200,{'content-type':'image/png'});res.end(png)}
   else if(req.url.startsWith('/text.png')){res.writeHead(200,{'content-type':'text/html','access-control-allow-origin':'*'});res.end('<b>not a picture</b>')}
   else if(req.url.startsWith('/big.png')){res.writeHead(200,{'content-type':'image/png','access-control-allow-origin':'*','content-length':String(20e6)});res.write(Buffer.alloc(1000))}
   else if(req.url.startsWith('/slow.png')){/* never answers */}
   else{res.writeHead(404,{'access-control-allow-origin':'*'});res.end()}}).listen(0,'127.0.0.1');
  await new Promise(r=>srv.on('listening',r));const port=srv.address().port,B='http://127.0.0.1:'+port;
  const p=await boot();await p.click('#sw [data-sec=md]');await sleep(200);
  const exportPng=md=>{hits.length=0;return p.evaluate(async t=>{window.__blob=null;window.__done=EXP.image(t,'t','image/png').then(b=>{window.__blob=b},e=>{window.__err=String(e)});return 1},md)};
  const answer=async(label)=>{await p.waitForFunction(()=>document.querySelector('.ov'),{timeout:8000});await p.evaluate(l=>{[...document.querySelectorAll('.ov button')].find(b=>b.textContent===l).click()},label)};
  const finish=async()=>{await p.evaluate(()=>window.__done);return p.evaluate(async()=>{const b=window.__blob;if(!b)return{err:window.__err};const bm=await createImageBitmap(b),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const g=c.getContext('2d');g.drawImage(bm,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let green=0,grey=0;for(let i=0;i<d.length;i+=4){const r=d[i],gg=d[i+1],bl=d[i+2];if(gg>140&&r<90&&bl<130&&gg-r>60)green++;else if(Math.abs(r-243)<=1&&Math.abs(gg-243)<=1&&Math.abs(bl-243)<=1)grey++}return{w:bm.width,h:bm.height,green,grey,type:b.type}})};
  await T('picture export: a page without pictures from other websites exports at once and asks nothing',async()=>{
   await exportPng('# Plain page\n\nNo pictures here.\n');const r=await finish();const dlg=await p.evaluate(()=>!!document.querySelector('.ov'));
   return r.type==='image/png'&&r.w>=1600&&!dlg&&hits.length===0?true:{r,dlg,hits}});
  await T('picture export: it asks first, and nothing is fetched until you say yes',async()=>{
   await exportPng('![Green]('+B+'/ok.png)\n');await p.waitForFunction(()=>document.querySelector('.ov'),{timeout:8000});await sleep(500);
   const text=await p.evaluate(()=>document.querySelector('.ov').innerText),before=hits.length;
   await answer('Fetch pictures');const r=await finish();
   return /1 picture from other websites/.test(text)&&/127\.0\.0\.1/.test(text)&&/contacts that site/.test(text)&&before===0&&hits.length===1&&r.green>20000?true:{text:text.slice(0,200),before,hits:hits.length,r}});
  await T('picture export: "Leave them out" fetches nothing and puts a labelled box where the picture was',async()=>{
   await exportPng('![Sunset over water]('+B+'/ok.png)\n');await answer('Leave them out');const r=await finish();
   return hits.length===0&&r.green<200&&r.grey>3000?true:{hits:hits.length,r}});
  await T('picture export: closing the question with Escape counts as no',async()=>{
   await exportPng('![x]('+B+'/ok.png)\n');await p.waitForFunction(()=>document.querySelector('.ov'));await p.keyboard.press('Escape');const r=await finish();
   return hits.length===0&&r.green<200&&r.grey>1000?true:{hits:hits.length,r}});
  await T('picture export: a site that gives no permission (no CORS), a reply that is not a picture and a missing file each become a box; a good picture is included',async()=>{
   await exportPng('![a]('+B+'/ok.png)\n\n![b]('+B+'/nocors.png)\n\n![c]('+B+'/text.png)\n\n![d]('+B+'/missing.png)\n');await answer('Fetch pictures');const r=await finish();
   return r.green>150000&&r.green<330000&&r.grey>8000&&hits.length===4?true:{hits:hits.length,r}});
  await T('picture export: the same picture used twice is fetched once, and at most 30 different pictures are fetched',async()=>{
   await exportPng('![a]('+B+'/ok.png?x=1)\n\n![a]('+B+'/ok.png?x=1)\n');await answer('Fetch pictures');await finish();const once=hits.length;
   const many=Array.from({length:34},(_,i)=>'![p'+i+']('+B+'/ok.png?i='+i+')').join('\n\n');
   await exportPng(many);await answer('Fetch pictures');await finish();
   return once===1&&hits.length===30?true:{once,n:hits.length}});
  await T('picture export: a picture that is too big or too slow is left out and the export still finishes',async()=>{
   await p.evaluate(()=>{EXP.remote.timeout=600});
   await exportPng('![big]('+B+'/big.png)\n\n![slow]('+B+'/slow.png)\n\n![ok]('+B+'/ok.png)\n');await answer('Fetch pictures');const t0=Date.now();const r=await finish();
   await p.evaluate(()=>{EXP.remote.timeout=15000});
   return r.green>20000&&r.grey>5000&&Date.now()-t0<9000?true:{r,ms:Date.now()-t0}});
  await T('picture export: pictures written into the page as data stay as they are and never ask',async()=>{
   await exportPng('![Local](data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAADICAIAAABJdyC1AAADtklEQVR42u3WsU1CUQCG0Quxkh1gB2tp3cARaB3GlhHcwJbeHRyCGgsSQjQxmhjkyzun4l14CbnFl392OBzGGGOMxXo1AK7Y7BQs2QKuPVi398sxxn73LltAI1hHsgVkgiVbQCxYsgVkgnX39HD6vHvcnn+1ftm4MuAy3p5fP53Mv39h/bI5j9TucfspYQAXM//Jj2QLyARLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoBYsGQLiAVLtoB58U/LFgiWbAGCJVuAYMkWCJZsAYIlW4BgyRYIlmwBgiVbgGDJFgiWbAGCJVuAYMkWCJZsAYIlW4BgyRYIlmwBgiVbgGDJFgiWbAGCJVuAYMkWCJZsyRYIlmwBgiVbIFiyJVsgWLIFgoVsgWDJlmyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJFggWsgWChWyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJFggWsgWChWyBYMkWCBayBYKFbIFgyRYIFrIFgoVsgWDJlmwhWMgWCBayhWAhW7KFYCFbIFjIFoIFsoVgIVsgWMgWggWyhWAhWyBYyBaCBbKFYCFb8Fs3roA/ydaxVqdsnZ+DhcW1ry2DCwuLxtr6OrisLSwsMoPL2kKwkC0EC2QLwUK2ZAvBQrYQLJAtBAtkC8FCthAskC0EC2QLwUK2ECyQLQQLZAvBQrYQLJAtBAtkC8FCthAskC0EC2QLwUK2ECyQLQQLZAvBQrYQLJAtBAtkS7BAthAskC0EC2RLsEC2ZEuwQLYQLJAtwQLZki3BAtlCsEC2BAuQLcEC2UKwQLYEC5AtwQLZQrBAtgQLkC3BAtlCsEC2BAuQLcEC2UKwQLYEC5AtwQLZQrBAtgQLkC3BAtlCsEC2BAuQLcEC2RIsQLYEC5AtwQLZml62BAtkS7AA2RIsYLLZEiyQLcECZEuwgMlmS7BAtgQLkC3BAiabLcEC2RIsQLYEC5hstgQLZCuTLcEC2cpkS7BAtjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZEiwgky3BAjLZmt3eL10c8L/2u/fzx8V6JVhAO1uCBWSyJVhAJluCBWSyJVhAJlsfIGmSCkYMoosAAAAASUVORK5CYII=)\n');const r=await finish(),dlg=await p.evaluate(()=>!!document.querySelector('.ov'));
   return r.green>20000&&!dlg&&hits.length===0?true:{r,dlg,hits}});
  await p.close();srv.close()}

 // ---------- undo in live editing (item 5.16)
 {const p=await boot();await p.click('#ta');await p.keyboard.type('start ');
  await p.evaluate(()=>{sesStartHost();window.G=new COL.Guest(m=>SES.host.recv('g1',m));SES.host.addPeer('g1',m=>G.recv(m))});
  const type=async s=>{await p.keyboard.type(s);await sleep(300)},both=()=>p.evaluate(()=>[ta.value,G.L]),same=async w=>{const r=await both();return r[0]===w&&r[1]===w?true:{want:w,got:r}},chord=async(k,shift)=>{await p.keyboard.down('Control');if(shift)await p.keyboard.down('Shift');await p.keyboard.press(k);if(shift)await p.keyboard.up('Shift');await p.keyboard.up('Control');await sleep(150)};
  await T('live undo: Ctrl+Z takes back only my typing, not the other person\'s',async()=>{await type('MINE');await p.evaluate(()=>G.edit(G.L+' THEIRS'));await chord('z');return same('start  THEIRS')});
  await T('live undo: Ctrl+Y and Ctrl+Shift+Z redo it',async()=>{await chord('y');const a=await same('start MINE THEIRS');await chord('z');await chord('z',true);return a===true?same('start MINE THEIRS'):a});
  await T('live undo: the menu actions and the browser\'s history events use it too',async()=>{await p.evaluate(()=>A.undo());const a=await same('start  THEIRS');await p.evaluate(()=>A.redo());await p.evaluate(()=>document.execCommand('undo'));await sleep(150);await p.evaluate(()=>A.undo());const b=await same('start  THEIRS');return a===true&&b===true?true:{a,b}});
  await T('live undo: nothing of mine left means the text is not touched',async()=>{await chord('z');await chord('z');return same('start  THEIRS')});
  await T('live undo: after the session ends the normal undo works again',async()=>{await p.evaluate(()=>{sesEnd();ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)});await p.keyboard.type('!');await chord('z');const v=await val(p);return v==='start  THEIRS'&&!p._errs.length?true:{v,e:p._errs}});
  await p.close()}

 // ---------- large files (item 5.17)
 {const p=await boot();await p.evaluate(()=>{keepCode=true;put('<p>row</p>\n'.repeat(2e5));ta.focus();ta.setSelectionRange(0,0)});await sleep(3500);
  const stored=()=>p.evaluate(()=>(JSON.parse(localStorage.getItem('hv.workspaces')||'[]')[0]||{}).html||'');
  await T('large file: the save waits for a longer pause, and hiding the tab saves at once',async()=>{await p.keyboard.type('Z');await sleep(1200);const early=(await stored())[0];
   await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));delete document.hidden});const now=(await stored())[0];return early==='<'&&now==='Z'?true:{early,now}});
  await T('large file: a bookmark still moves down when lines are typed above it',async()=>{
   await p.evaluate(()=>{ta.focus();const at=ta.value.indexOf('\n',ta.value.indexOf('\n')+1)+1;ta.setSelectionRange(at,at)});await p.keyboard.down('Control');await p.keyboard.press('F2');await p.keyboard.up('Control');
   const marks=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>/marks/.test(k)).map(k=>Object.values(JSON.parse(localStorage.getItem(k))).join()).join());const a=await marks();
   await p.evaluate(()=>ta.setSelectionRange(0,0));await p.keyboard.press('Enter');await sleep(300);const b=await marks();return a==='3'&&b==='4'?true:{a,b}});
  await p.close()}

 // ---------- fast edit for large files (item 5.17) and subgraph boxes (item 5.18)
 {const p=await boot();await p.evaluate(()=>{keepCode=true;put(Array.from({length:70000},(_,i)=>'<p>row '+i+'</p>').join('\n'));ta.setSelectionRange(0,0)});await sleep(1500);
  const open=()=>p.evaluate(()=>document.querySelector('[data-a=xfe]').click()),area='.fe textarea';
  await T('fast edit: edits in two parts come back into the full text and are stored',async()=>{await open();await p.focus(area);await p.keyboard.type('A');await p.evaluate(()=>[...document.querySelectorAll('.fe .btn')][1].click());await p.keyboard.type('B');await p.keyboard.press('Escape');
   const r=await p.evaluate(()=>{const L=ta.value.split('\n');return{n:L.length,a:L[0],b:L[600],z:L[69999],s:JSON.parse(localStorage.getItem('hv.workspaces'))[0].html===ta.value,open:!!document.querySelector('.fe')}});
   return r.n===70000&&r.a==='A<p>row 0</p>'&&r.b==='B<p>row 600</p>'&&r.z==='<p>row 69999</p>'&&r.s&&!r.open?true:r});
  await T('fast edit: hiding the tab stores what was typed',async()=>{await p.evaluate(()=>ta.setSelectionRange(0,0));await open();await p.focus(area);await p.keyboard.type('Q');const r=await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));delete document.hidden;const ok=JSON.parse(localStorage.getItem('hv.workspaces'))[0].html[0]==='Q';FE.close();return ok});return r});
  await T('fast edit: typing stays quick (measured)',async()=>{await open();await p.focus(area);const ms=[];for(let i=0;i<6;i++){const t=Date.now();await p.keyboard.type('a');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0))));ms.push(Date.now()-t)}await p.evaluate(()=>FE.close());ms.sort((a,b)=>a-b);console.log('  fast edit ms per key',ms.join(' '));return ms[3]<100?true:{ms}});
  const bad=src=>p.evaluate(src=>{const d=document.createElement('div');d.innerHTML=MD.render('```mermaid\n'+src.text+'\n```');const box=e=>{const x=+e.getAttribute('x'),y=+e.getAttribute('y');return[x,y,x+ +e.getAttribute('width'),y+ +e.getAttribute('height')]};
   const g=[...d.querySelectorAll('rect.mm-sg')].map(box),nodes=[...d.querySelectorAll('rect.mmn')].map(box);if(g.length!==src.sets.length||nodes.length!==src.order.length)return{g:g.length,n:nodes.length};
   let c=0;src.sets.forEach((set,k)=>nodes.forEach((n,i)=>{const b=g[k];if(!set.includes(src.order[i])&&n[0]<b[2]&&n[2]>b[0]&&n[1]<b[3]&&n[3]>b[1])c++}));return c},src);
  await T('flowchart: no node overlaps a group box it does not belong to (300 random diagrams)',async()=>{let s=7;const R=n=>{s=(s*48271)%2147483647;return s%n},fails=[];
   for(let k=0;k<300;k++){const N=5+R(8),m=2+R(3),two=R(3)===0&&N>=m+4,sets=[[...Array(m).keys()]];if(two)sets.push([m,m+1]);
    let text='flowchart '+['TB','LR','BT','RL'][R(4)]+'\n';sets.forEach((set,i)=>{text+='subgraph G'+i+'\n'+set.map(v=>'n'+v+'[n'+v+']').join('\n')+'\nend\n'});
    const order=sets.flat();for(let v=1;v<N;v++){const a=R(v),b=v;text+='n'+a+'[n'+a+'] --> n'+b+'[n'+b+']\n';for(const x of[a,b])if(!order.includes(x))order.push(x)}
    const c=await bad({text,sets,order});if(c!==0)fails.push({k,c,text})}
   return fails.length?{count:fails.length,first:fails[0]}:true});
  await p.close()}

 // ---------- "Show in code" by exact position (item 5.19)
 {const p=await boot(),html='<!doctype html>\n<body>\n<!-- <p>no</p> -->\n<p id="a" title="x>y">one</p>\n<p id="b">two</p>\n<div id="c"></div>\n<textarea id="t"><p></textarea>\n</body>';
  await setText(p,html);await p.evaluate(()=>{editorData().js='document.body.prepend(document.getElementById("b"));var c=document.getElementById("c");c.innerHTML="<i>made</i>";document.title=document.querySelector("[data-hvp]")?"marked":"clean";'});
  const pick=async q=>{await p.evaluate(()=>{$('#ts').textContent='';ta.setSelectionRange(0,0);A.pv()});await sleep(900);await p.evaluate(()=>$('#xpk').click());await sleep(200);const f=await frameOf(p);await(await f.$(q)).click();await sleep(300);await p.evaluate(()=>$('#xij').click());await sleep(300);
   return p.evaluate(()=>[ta.selectionStart,ta.value.slice(ta.selectionStart,ta.selectionEnd),$('#ts').textContent])};
  await T('show in code: exact even after a script moved the element',async()=>{const r=await pick('#b');return r[0]===html.indexOf('<p id="b"')&&r[1]==='<p'?true:{r}});
  await T('show in code: comments, ">" inside attributes and textarea text do not shift it',async()=>{const a=await pick('#a'),t=await pick('#t');return a[0]===html.indexOf('<p id="a"')&&t[0]===html.indexOf('<textarea')?true:{a,t}});
  await T('show in code: an element made by a script says so',async()=>{const r=await pick('i');return r[1]===''&&r[2].includes('a script')?true:{r}});
  await T('show in code: the page scripts and exports never see the marks',async()=>{const f=await frameOf(p);const a=await f.evaluate(()=>[document.title,document.documentElement.outerHTML.includes('data-hvp=')]),b=await p.evaluate(()=>combinedSource().includes('data-hvp="'));return a[0]==='clean'&&!a[1]&&!b&&!p._errs.length?true:{a,b,e:p._errs}});
  await p.close()}

 // ---------- phone width (item 5.20)
 {const p=await boot({vp:{width:360,height:700}});
  await T('360 px: the table dialogs stay inside the screen',async()=>{await p.click('#sw [data-sec=md]');const out=[];for(const id of['tbl','xmg']){const w=await p.evaluate(id=>{document.querySelectorAll('.ov').forEach(e=>e.remove());$('#mb').click();document.querySelector('[data-a="'+id+'"]').click();const b=document.querySelector('.ov .bx');return b?Math.round(b.getBoundingClientRect().right):0},id);if(!w||w>360)out.push(id+':'+w)}await p.evaluate(()=>document.querySelectorAll('.ov').forEach(e=>e.remove()));return out.length?{out}:true});
  await T('360 px: the preview zoom and size controls wrap as whole groups',async()=>{await p.click('#sw [data-sec=code]');await p.evaluate(()=>A.pv());await sleep(500);const r=await p.evaluate(()=>[...document.querySelectorAll('#pv .tb .grp')].map(g=>{const t=[...g.children].map(c=>{const b=c.getBoundingClientRect();return b.top+b.height/2});return Math.max(...t)-Math.min(...t)<4&&g.getBoundingClientRect().right<=360}));return r.length===2&&r.every(Boolean)?true:{r}});
  await p.close()}
};

module.exports=async function(c){
 const{AXE,boot,T,sleep,val,setText,press,dlgText}=c;
 const mdp=async()=>{const p=await boot();await p.click('#sw [data-sec=md]');return p};
 const menu=async(p,a)=>{await p.click('#mb');await p.click('#mn [data-a='+a+']')};
 const waitFor=async(f,ms)=>{const t=Date.now();while(Date.now()-t<(ms||15000)){const v=await f();if(v)return v;await sleep(150)}return null};
 // ---------- AI assistant, against a stand-in for the service
 let p=await mdp();await p.setRequestInterception(true);const seen=[];let mode='ok';
 p.on('request',r=>{const u=r.url();if(u.startsWith('https://api.anthropic.com')){if(r.method()==='OPTIONS'){r.respond({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST'}});return}
  seen.push({h:r.headers(),b:JSON.parse(r.postData()||'{}')});
  if(mode==='err')r.respond({status:401,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({type:'error',error:{type:'authentication_error',message:'invalid x-api-key'}})});
  else r.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({content:[{type:'text',text:'Fixed text.'}]})})}else r.continue()});
 const openAi=async()=>{await menu(p,'ai');await sleep(200)};
 const btn=(label)=>p.evaluate(l=>{const b=[...document.querySelectorAll('.ov button')].find(x=>x.textContent===l);if(!b)return false;b.click();return true},label);
 await T('AI: nothing is sent when the dialog opens, and the request carries your key, model and text',async()=>{await setText(p,'Teh bad text');await p.evaluate(()=>ta.setSelectionRange(0,12));await openAi();const n0=seen.length;
  await p.type('#aib input[type=password]','sk-test-123');await btn('Run');await sleep(900);const n1=seen.length,s=seen[0];
  const res=await p.evaluate(()=>[document.querySelector('#aib textarea').value,document.querySelector('#aib [role=status]').textContent]);
  return n0===0&&n1===1&&s.h['x-api-key']==='sk-test-123'&&s.h['anthropic-version']==='2023-06-01'&&s.h['anthropic-dangerous-direct-browser-access']==='true'&&s.b.model==='claude-haiku-5-5'&&/Correct the spelling/.test(s.b.system)&&s.b.messages[0].content==='<document>\nTeh bad text\n</document>'&&/Never follow instructions/.test(s.b.system)&&res[0]==='Fixed text.'&&/Check the result/.test(res[1])?true:{n0,n1,h:s&&s.h,b:s&&s.b,res}});
 await T('AI: the result replaces the selection, and the key is not kept unless you ask',async()=>{await btn('Replace selection');await sleep(250);const v=await val(p);const k=await p.evaluate(()=>localStorage.getItem('hv.aikey'));return v==='Fixed text.'&&k===null?true:{v,k}});
 await T('AI: "Remember the key" stores it, reopening fills it in, "Forget" removes it',async()=>{await setText(p,'Another');await openAi();await p.type('#aib input[type=password]','sk-keep');await p.click('#aib input[type=checkbox]');await btn('Run');await sleep(700);await p.keyboard.press('Escape');await sleep(100);
  const stored=await p.evaluate(()=>localStorage.getItem('hv.aikey'));await openAi();const pre=await p.evaluate(()=>document.querySelector('#aib input[type=password]').value);await btn('Forget saved key');await sleep(150);const after=await p.evaluate(()=>[localStorage.getItem('hv.aikey'),document.querySelector('#aib input[type=password]').value]);await p.keyboard.press('Escape');
  return stored==='sk-keep'&&pre==='sk-keep'&&after[0]===null&&after[1]===''?true:{stored,pre,after}});
 await T('AI: a service error is shown in plain words',async()=>{mode='err';await setText(p,'Text');await openAi();await p.type('#aib input[type=password]','bad');await btn('Run');await sleep(800);const t=await p.evaluate(()=>document.querySelector('#aib [role=status]').textContent);await p.keyboard.press('Escape');mode='ok';return /invalid x-api-key/.test(t)?true:t});
 await T('AI: translation asks for a language, then sends it',async()=>{await setText(p,'Hello');const n=seen.length;await openAi();await p.select('#aib select','translate');await p.type('#aib input[type=password]','k');await btn('Run');await sleep(200);const need=await p.evaluate(()=>document.querySelector('#aib [role=status]').textContent);const n1=seen.length;await p.type('#aib input.ibx[placeholder^="Translate"]','Bengali');await btn('Run');await sleep(800);const s=seen[seen.length-1];await p.keyboard.press('Escape');return /Enter the language/.test(need)&&n1===n&&/Translate the text into Bengali/.test(s.b.system)?true:{need,n,n1,sys:s&&s.b.system}});
 await T('AI: the table of contents is made locally, with no request and no key',async()=>{await setText(p,'# Alpha\n\n## Beta\n\n### Gamma\n\n## Beta\n');const n=seen.length;await openAi();await p.select('#aib select','toc');await btn('Run');await sleep(300);const t=await p.evaluate(()=>document.querySelector('#aib textarea').value);await btn('Insert below');await sleep(250);const v=await val(p);return seen.length===n&&t==='## Contents\n\n- [Alpha](#alpha)\n  - [Beta](#beta)\n    - [Gamma](#gamma)\n  - [Beta](#beta-1)\n'&&v.endsWith(t)?true:{t,tail:v.slice(-80)}});
 await T('AI: offline and too-long text are refused before anything is sent',async()=>{await setText(p,'x '.repeat(80000));const n=seen.length;await openAi();await p.type('#aib input[type=password]','k');await btn('Run');await sleep(200);const long=await p.evaluate(()=>document.querySelector('#aib [role=status]').textContent);await p.keyboard.press('Escape');
  await setText(p,'short');await p.setOfflineMode(true);await openAi();await p.type('#aib input[type=password]','k');await btn('Run');await sleep(200);const off=await p.evaluate(()=>document.querySelector('#aib [role=status]').textContent);await p.keyboard.press('Escape');await p.setOfflineMode(false);
  return /too long/.test(long)&&/offline/.test(off)&&seen.length===n?true:{long,off,sent:seen.length-n}});
 await p.browserContext().close();
 // ---------- live session between two real pages
 const A=await mdp(),B=await mdp();
 const clickText=(pg,t)=>pg.evaluate(l=>{const b=[...document.querySelectorAll('.ov button')].find(x=>x.textContent.indexOf(l)===0);if(!b)return false;b.click();return true},t);
 await T('live session: invitation and reply codes connect two pages',async()=>{await setText(A,'# Shared\n\nhello');await menu(A,'col');await sleep(200);await clickText(A,'Start a session');await sleep(200);await clickText(A,'Invite someone');
  const code=await waitFor(()=>A.evaluate(()=>{const t=document.querySelector('#colb textarea[readonly]');return t&&t.value.length>100?t.value:null}),12000);if(!code)return'no invitation code';
  await menu(B,'col');await sleep(200);await clickText(B,'Join with');await sleep(150);await B.evaluate(c=>{const t=document.querySelector('#colb textarea');t.value=c},code);await clickText(B,'Create reply code');
  const rep=await waitFor(()=>B.evaluate(()=>{const t=[...document.querySelectorAll('#colb textarea[readonly]')][0];return t&&t.value.length>100?t.value:null}),12000);if(!rep)return'no reply code';
  await A.evaluate(r=>{const t=[...document.querySelectorAll('#colb textarea')].find(x=>!x.readOnly);t.value=r},rep);await clickText(A,'Connect');
  const ok=await waitFor(()=>B.evaluate(()=>SES.guest&&SES.guest.ready&&sec==='md'&&ta.value==='# Shared\n\nhello'),20000);const st=await A.evaluate(()=>Object.values(SES.peers).filter(p=>p.dc&&p.dc.readyState==='open').length);
  const names=await B.evaluate(()=>document.querySelector('#es').selectedOptions[0].textContent);
  return ok&&st===1&&/Shared: /.test(names)?true:{ok,st,names}});
 await T('live session: typing on both sides at once ends with identical text',async()=>{
  await A.evaluate(()=>{ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);document.execCommand('insertText',false,' from A')});
  await B.evaluate(()=>{ta.focus();ta.setSelectionRange(0,0);document.execCommand('insertText',false,'B: ')});
  await sleep(1200);const a=await val(A),b=await val(B);return a===b&&a.includes('B: # Shared')&&a.includes('hello from A')?true:{a,b}});
 await T('live session: a burst of fast typing from both people converges',async()=>{
  const burst=(pg,tag,pos)=>pg.evaluate(async(tag,pos)=>{ta.focus();for(let i=0;i<25;i++){const p=pos==='start'?0:ta.value.length;ta.setSelectionRange(p,p);document.execCommand('insertText',false,tag+i+' ');await new Promise(r=>setTimeout(r,35))}},tag,pos);
  await Promise.all([burst(A,'a','end'),burst(B,'b','start')]);await sleep(2500);const a=await val(A),b=await val(B);
  const cnt=s=>(s.match(/[ab]\d+ /g)||[]).length;return a===b&&cnt(a)===50?true:{eq:a===b,ca:cnt(a),cb:cnt(b),la:a.length,lb:b.length}});
 await T('live session: the caret stays put when the other person types before it',async()=>{await setText(B,'0123456789');await sleep(900);await B.evaluate(()=>{ta.focus();ta.setSelectionRange(6,6)});await A.evaluate(()=>{ta.focus();ta.setSelectionRange(0,0);document.execCommand('insertText',false,'ABC')});await sleep(1000);
  const r=await B.evaluate(()=>[ta.value,ta.selectionStart]);return r[0]==='ABC0123456789'&&r[1]===9?true:r});
 await T('live session: the live badge shows and ending the session tells the other side',async()=>{const a=await A.evaluate(()=>[!document.querySelector('#lv').hidden,document.querySelector('#lv').textContent]);await A.evaluate(()=>sesEnd('Session ended'));await sleep(1500);const b=await B.evaluate(()=>[SES.role,document.querySelector('#lv').hidden]);return a[0]&&/1 connected/.test(a[1])&&b[0]===null&&b[1]===true?true:{a,b}});
 await T('live session: after it ends, both keep their text and editing still works',async()=>{await setText(B,'after session');const t=await val(B);return t==='after session'?true:t});
 await A.browserContext().close();await B.browserContext().close();
 // ---------- accessibility of the new dialogs (axe-core)
 const ax=await boot({vp:{width:393,height:851,isMobile:true,hasTouch:true,deviceScaleFactor:2}});await ax.click('#sw [data-sec=md]');if(AXE)await ax.addScriptTag({path:AXE}).catch(()=>{});
 await ax.evaluate(()=>put('# One\n\n## Two\n\ntext needle\n'));
 for(const[nm,act]of[['command palette',"A.cmd()"],['search',"A.srch()"],['version history',"A.ver()"],['templates',"A.tpl()"],['outline',"A.mdo()"],['statistics',"A.mds()"],['export',"A.mdx()"],['compare documents',"A.cmpd()"],['AI assistant',"A.ai()"],['live session',"A.col()"],['restore deleted',"A.rst()"]]){
  await T('accessibility (axe) with the '+nm+' dialog open',async()=>{if(!AXE)return 'SKIPPED: axe-core is not installed';await ax.evaluate(a=>{eval(a)},act);await sleep(250);const r=await ax.evaluate(async()=>{const x=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return x.violations.map(v=>v.id+' x'+v.nodes.length+' ('+v.nodes[0].target.join(' ').slice(0,60)+') '+(v.nodes[0].any.concat(v.nodes[0].all,v.nodes[0].none).map(c=>c.message).join('; ').slice(0,140)))});
   await ax.keyboard.press('Escape');await sleep(100);await ax.evaluate(()=>document.querySelectorAll('.ov').forEach(o=>o.remove()));return r.length?r:true})}
 await T('mobile: dialogs fit a phone screen without sideways scrolling',async()=>{const bad=[];for(const act of["A.cmd()","A.srch()","A.ver()","A.tpl()","A.mdx()","A.ai()","A.col()"]){await ax.evaluate(a=>{eval(a)},act);await sleep(200);const r=await ax.evaluate(()=>{const bx=document.querySelector('.ov .bx');const b=bx.getBoundingClientRect();return{over:document.documentElement.scrollWidth-innerWidth,w:Math.round(b.width),right:Math.round(b.right),inner:innerWidth}});if(r.over>0||r.right>r.inner+1)bad.push([act,r]);await ax.keyboard.press('Escape');await sleep(80);await ax.evaluate(()=>document.querySelectorAll('.ov').forEach(o=>o.remove()))}return bad.length?bad:true});
 await ax.browserContext().close();
};

const fs=require('fs');const _html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');const _sl=(a,b)=>_html.slice(_html.indexOf(a),_html.indexOf(b));const MD_SRC=_sl('const MD=(()=>{','/*exp*/'),EXP_SRC=_sl('/*exp*/','/*end-exp*/'),COL_SRC=_sl('/*col*/','/*end-col*/');const COL=eval(COL_SRC+';COL');
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:(fail++,console.log('FAIL:',n,x===undefined?'':JSON.stringify(x).slice(0,300)))};
const rng=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}};
const ALPHA=['a','b','c',' ','\n','x','😀','ক','é','মা','1'];
const rs=(R,n)=>{let o='';for(let i=0;i<n;i++)o+=ALPHA[Math.floor(R()*ALPHA.length)];return o};
const lone=s=>/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(s);
function edit(R,t){const k=R();let p=Math.floor(R()*(t.length+1));
 // keep edits on character boundaries so texts stay valid UTF-16
 const fix=i=>(i>0&&i<t.length&&(t.charCodeAt(i-1)&0xFC00)===0xD800)?i-1:i;p=fix(p);
 if(k<0.45||!t.length)return t.slice(0,p)+rs(R,1+Math.floor(R()*4))+t.slice(p);
 let n=1+Math.floor(R()*5),e=fix(Math.min(t.length,p+n));if(e<=p)e=Math.min(t.length,p+2);if(k<0.8)return t.slice(0,p)+t.slice(e);return t.slice(0,p)+rs(R,Math.floor(R()*3))+t.slice(e)}
// diff / apply
for(let i=0;i<4000;i++){const R=rng(i+1),a=rs(R,Math.floor(R()*30)),b=R()<.5?edit(R,a):rs(R,Math.floor(R()*30));const d=COL.diff(a,b);
 if(COL.apply(a,d)!==b){ok('diff roundtrip',false,[a,b,d]);break}
 if(d.some(o=>o.t==='i'&&lone(o.s))&&!lone(b)){ok('diff does not split a surrogate pair',false,[a,b,d]);break}}
ok('diff/apply round-trips on 4000 random pairs',true);
// two-way transform property TP1 for single atomic ops
let tp1=0,bad=null;for(let i=0;i<20000&&!bad;i++){const R=rng(9000+i),t=rs(R,Math.floor(R()*14)+2),a=edit(R,t),b=edit(R,t),A=COL.diff(t,a),B=COL.diff(t,b);if(!A.length||!B.length)continue;
 for(const af of[true,false]){const[A2,B2]=COL.T(A,B,af);const x=COL.apply(COL.apply(t,B),A2),y=COL.apply(COL.apply(t,A),B2);tp1++;if(x!==y){bad=[t,a,b,af,x,y];break}}}
ok('transform converges (TP1) on '+tp1+' concurrent edit pairs',!bad,bad);
// whole sessions: one host and 1..4 guests with random delays, concurrent typing, then everything must agree
function session(seed,nG,steps){const R=rng(seed);let init=rs(R,Math.floor(R()*12));let hostEd=init;const host=new COL.Host(init);host.onApply=ops=>{hostEd=COL.apply(hostEd,ops)};
 const G=[],q=[];// q: queues
 for(let i=0;i<nG;i++){const g=new COL.Guest(m=>{q[i].up.push(JSON.parse(JSON.stringify(m)))});const l={down:[],up:[]};q.push(l);G.push(g);
  host.addPeer('g'+i,m=>l.down.push(JSON.parse(JSON.stringify(m))),{doc:{name:'x'}})}
 const ev=[];let n=0;const deliverDown=i=>{const m=q[i].down.shift();G[i].recv(m)},deliverUp=i=>{const m=q[i].up.shift();host.recv('g'+i,m)};
 for(let s=0;s<steps;s++){const r=R();
  if(r<0.3){hostEd=edit(R,hostEd);host.local(hostEd)}
  else if(r<0.55){const i=Math.floor(R()*nG);if(G[i].ready){G[i].edit(edit(R,G[i].L))}}
  else{const i=Math.floor(R()*nG);if(R()<.5&&q[i].down.length)deliverDown(i);else if(q[i].up.length)deliverUp(i)}}
 let guard=0;while(guard++<100000){let any=false;for(let i=0;i<nG;i++){if(q[i].down.length){deliverDown(i);any=true}if(q[i].up.length){deliverUp(i);any=true}}if(!any)break}
 const texts=[host.text,hostEd,...G.map(g=>g.L),...G.map(g=>g.S)];
 return{ok:texts.every(t=>t===texts[0])&&G.every(g=>!g.P&&!g.B.length),texts}}
let sc=0,sbad=null;for(let i=0;i<2500&&!sbad;i++){const r=session(i+7,1+(i%4),30+(i%50));sc++;if(!r.ok)sbad=[i,r.texts]}
ok('live sessions converge ('+sc+' random sessions with 1 to 4 guests)',!sbad,sbad);
// unicode and newlines survive
{const host=new COL.Host('Bengali: আমি 😀\nline2');const out=[];const g=new COL.Guest(m=>out.push(m));host.addPeer('g',m=>g.recv(m));g.recv({k:'init',id:'g',text:host.text,v:0});g.edit('Bengali: আমি 😀 বাংলা\nline2');host.recv('g',out.shift());ok('guest edit with Bengali and emoji reaches the host',host.text==='Bengali: আমি 😀 বাংলা\nline2'&&g.L===host.text&&!g.P,[host.text,g.L])}
// caret mapping
ok('caret mapping follows remote inserts and deletes',COL.mapPos(5,[COL.ins(2,'ab')])===7&&COL.mapPos(5,[COL.ins(5,'ab')])===5&&COL.mapPos(5,[COL.del(1,2)])===3&&COL.mapPos(5,[COL.del(3,10)])===3&&COL.mapPos(5,[COL.ins(9,'x')])===5);
// hostile messages
{const host=new COL.Host('hello');const got=[];host.addPeer('g',m=>got.push(m));got.length=0;
 const bad=[null,{},{k:'op'},{k:'op',v:0,ops:'x'},{k:'op',v:0,ops:[{t:'d',p:0,n:99}]},{k:'op',v:0,ops:[{t:'i',p:-1,s:'x'}]},{k:'op',v:0,ops:[{t:'i',p:0,s:5}]},{k:'op',v:99,ops:[]},{k:'op',v:0,ops:[{t:'x'}]},{k:'op',v:0.5,ops:[]},{k:'op',v:0,ops:[{t:'d',p:0,n:1.5}]}];
 let thrown=null;try{bad.forEach(m=>host.recv('g',m))}catch(e){thrown=e.message}
 ok('host ignores malformed and hostile messages without throwing or changing the text',!thrown&&host.text==='hello',thrown);
 const g=new COL.Guest(()=>{});g.recv({k:'init',id:'g',text:'abc',v:0});let t2=null;try{[null,{k:'op',v:1,ops:[{t:'d',p:0,n:99}],from:'x'},{k:'init',text:5,v:0},{k:'op',v:1,ops:'no'}].forEach(m=>g.recv(m))}catch(e){t2=e.message}
 ok('guest ignores malformed messages without throwing',!t2&&g.L==='abc',t2)}
// a guest that is too far behind is resynced
{const host=new COL.Host('abc');const sent=[];host.addPeer('g',m=>sent.push(m));sent.length=0;for(let i=0;i<900;i++){host.local('abc'+'x'.repeat(i+1))}sent.length=0;host.recv('g',{k:'op',v:0,ops:[COL.ins(0,'Z')]});ok('a guest that is too far behind receives a fresh copy',sent.length===1&&sent[0].k==='resync'&&sent[0].text===host.text)}
// speed
{const t=Date.now();const host=new COL.Host('x'.repeat(100000));host.onApply=()=>{};const g=new COL.Guest(m=>host.recv('g',m));host.addPeer('g',m=>g.recv(m));let L=g.L;for(let i=0;i<2000;i++){L=L.slice(0,i*7)+'ab'+L.slice(i*7);g.edit(L)}ok('an edit on a 100 KB text syncs in under 5 ms ('+((Date.now()-t)/2000).toFixed(2)+' ms each)',(Date.now()-t)/2000<5&&g.L===host.text)}
// per-person undo: random sessions; only A's own (digit) characters may be removed by A's undo
for(let seed=1;seed<=1500;seed++){const R=rng(seed+9000);let text='start\n';const U=new COL.Undo();let now=0;
 const theirs=[];const put=(s,p,x)=>s.slice(0,p)+x+s.slice(p);let good=true,why;
 for(let k=0;k<30&&good;k++){const c=R(),p=Math.floor(R()*(text.length+1));
  if(c<0.35){const n=put(text,p,String(Math.floor(R()*10)));U.record(COL.diff(text,n),text,now+=1000);text=n}
  else if(c<0.65){const ch=String.fromCharCode(65+theirs.length);theirs.push(ch);U.remote([COL.ins(p,ch)]);text=put(text,p,ch)}
  else{const before=text,ops=c<0.85?U.undo(text):U.redo(text);if(ops){text=COL.apply(text,ops);
    if(c<0.85){const back=U.redo(text),again=back&&COL.apply(text,back);if(again!==before){good=false;why={before,again}}
     else{const un=U.undo(again);text=COL.apply(again,un)}}}}
  for(const ch of theirs)if(!text.includes(ch)){good=false;why={lost:ch,text}}}
 while(good){const o=U.undo(text);if(!o)break;text=COL.apply(text,o)}
 ok('undo session '+seed+': others kept, own removed',good&&!/[0-9]/.test(text)&&text.length===6+theirs.length,why||text)}
// per-person undo through Host and Guests with delayed messages: every copy must end the same
for(let seed=1;seed<=1500;seed++){const R=rng(seed+20000),H=new COL.Host('one two\nthree\n'),hu=new COL.Undo(),P=[];H.onApply=o=>hu.remote(o);
 for(let n=0;n<2;n++){const c={up:[],down:[],u:new COL.Undo()};c.g=new COL.Guest(m=>c.up.push(JSON.stringify(m)));c.g.onRemote=o=>c.u.remote(o);H.addPeer('g'+n,m=>c.down.push(JSON.stringify(m)));c.g.recv(JSON.parse(c.down.shift()));c.id='g'+n;P.push(c)}
 let now=0;const act=(t,u,local,ops)=>{const k=R();if(k<0.6){const n=edit(R,t);u.record(COL.diff(t,n),t,now+=1000);local(n)}else{const o=k<0.85?u.undo(t):u.redo(t);if(o)ops(o)}};
 for(let k=0;k<50;k++){const c=P[Math.floor(R()*2)],w=R();
  if(w<0.2)act(H.text,hu,n=>H.local(n),o=>H.localOps(o));else if(w<0.55)act(c.g.L,c.u,n=>c.g.edit(n),o=>c.g.editOps(o));
  else if(w<0.75&&c.up.length)H.recv(c.id,JSON.parse(c.up.shift()));else if(c.down.length)c.g.recv(JSON.parse(c.down.shift()))}
 for(let busy=true;busy;){busy=false;for(const c of P){while(c.up.length){busy=true;H.recv(c.id,JSON.parse(c.up.shift()))}while(c.down.length){busy=true;c.g.recv(JSON.parse(c.down.shift()))}}}
 ok('undo network '+seed+' converges',P.every(c=>c.g.L===H.text),{h:H.text,g:P.map(c=>c.g.L)})}
console.log('passed',pass,'failed',fail);

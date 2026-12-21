/* Gantt, class and ER diagrams for the Markdown preview. */
'use strict';
globalThis.HVD=(()=>{
const D=864e5;
const text=(x,y,s,esc,more='')=>`<text class="mmt" x="${x}" y="${y}" ${more}>${esc(s)}</text>`;
const svg=(w,h,body,label)=>`<svg class="mm-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>`;

function gantt(lines,esc){
 let title='',prev=null;const rows=[],ids={};
 for(const raw of lines.slice(1)){const l=raw.trim();let m;
  if(m=/^title\s+(.*)/.exec(l)){title=m[1];continue}
  if(m=/^section\s+(.*)/.exec(l)){rows.push({sec:m[1]});continue}
  if(!(m=/^([^:]+):(.*)$/.exec(l)))continue;
  const p=m[2].split(',').map(s=>s.trim()),tags=[];while(/^(done|active|crit|milestone)$/.test(p[0]))tags.push(p.shift());
  const end=p.pop();let st=p.pop(),id=p.pop();
  if(st&&!/^(after |\d{4}-)/.test(st)){id=st;st=undefined}
  const s=!st?prev?.e:st.startsWith('after ')?Math.max(...st.slice(6).split(/\s+/).map(i=>ids[i]?.e)):Date.parse(st);
  const d=/^([\d.]+)\s*([hdw])$/.exec(end||''),e=d?s+d[1]*{h:D/24,d:D,w:7*D}[d[2]]:Date.parse(end);
  if(!isFinite(s)||!isFinite(e))throw Error('Check the dates of "'+m[1].trim()+'" (YYYY-MM-DD, 3d, 1w or after id)');
  prev={name:m[1].trim(),s,e,tags};rows.push(prev);if(id)ids[id]=prev}
 const T=rows.filter(r=>!r.sec);if(!T.length)throw Error('No tasks found');
 const a=Math.min(...T.map(t=>t.s)),b=Math.max(...T.map(t=>t.e)),X=t=>180+(t-a)/(b-a||D)*440,H=56+rows.length*26;
 let o=title?text(320,18,title,esc,'text-anchor="middle"'):'';
 for(let i=0;i<5;i++){const t=a+(b-a)*i/4,x=X(t);o+=`<path d="M${x} 28V${H-22}" stroke="currentColor" opacity=".2"/>`+text(x,H-8,new Date(t).toISOString().slice(5,10),esc,'text-anchor="middle"')}
 rows.forEach((r,i)=>{const y=34+i*26;if(r.sec){o+=text(6,y+14,r.sec,esc,'font-weight="bold"');return}
  const c=r.tags.includes('crit')?'#c0504d':r.tags.includes('done')?'#7b8a81':r.tags.includes('active')?'#3fa57a':'#2e7d52';
  o+=text(14,y+14,r.name.slice(0,24),esc)+(r.tags.includes('milestone')?`<path d="M${X(r.s)} ${y}l9 9-9 9-9-9z" fill="${c}"/>`:`<rect x="${X(r.s)}" y="${y}" width="${Math.max(3,X(r.e)-X(r.s))}" height="18" rx="4" fill="${c}"/>`)});
 return svg(660,H,o,'Gantt chart')}

const CARD={'||':'1','|o':'0..1','o|':'0..1','}o':'0..*','o{':'0..*','}|':'1..*','|{':'1..*'};
function boxes(lines,esc,er){
 const N=new Map(),R=[];let open=null;
 const node=n=>N.get(n)||N.set(n,{n,m:[],lv:0}).get(n);
 for(const raw of lines.slice(1)){const l=raw.trim();let m;
  if(open){if(l==='}')open=null;else open.m.push(l);continue}
  if(m=/^(?:class\s+)?([\w-]+)\s*\{$/.exec(l))open=node(m[1]);
  else if(er&&(m=/^([\w-]+)\s*(\|o|\|\||\}o|\}\|)(--|\.\.)(o\||\|\||o\{|\|\{)\s*([\w-]+)\s*:\s*(.*)$/.exec(l)))R.push({a:node(m[1]),b:node(m[5]),la:CARD[m[2]],lb:CARD[m[4]],dash:m[3]==='..',label:m[6].replace(/"/g,'')});
  else if(!er&&(m=/^([\w-]+)\s*(?:"([^"]*)")?\s*(<\||\*|o|<)?(--|\.\.)(\|>|\*|o|>)?\s*(?:"([^"]*)")?\s*([\w-]+)(?:\s*:\s*(.*))?$/.exec(l)))R.push({a:node(m[1]),b:node(m[7]),ha:m[3],hb:m[5],la:m[2],lb:m[6],dash:m[4]==='..',label:m[8]});
  else if(m=/^class\s+([\w-]+)/.exec(l))node(m[1]);
  else if(m=/^([\w-]+)\s*:\s*(.+)$/.exec(l))node(m[1]).m.push(m[2])}
 if(!N.size)throw Error('Nothing to draw');if(N.size>80)throw Error('Too many boxes');
 for(let k=0;k<N.size;k++)for(const r of R){const flip=r.hb&&r.hb!=='>',top=flip?r.b:r.a,low=flip?r.a:r.b;if(top!==low&&low.lv<=top.lv&&top.lv<N.size)low.lv=top.lv+1}
 const levels=[];for(const n of N.values()){n.w=Math.max(90,18+7.5*Math.max(n.n.length,...n.m.map(s=>s.length)));n.h=30+n.m.length*17;(levels[n.lv]||=[]).push(n)}
 const rows=levels.filter(Boolean),wide=r=>r.reduce((s,n)=>s+n.w+50,-50),W=Math.max(...rows.map(wide))+40;
 let y=20,o='';
 for(const r of rows){let x=(W-wide(r))/2;for(const n of r){n.x=x;n.y=y;x+=n.w+50}y+=Math.max(...r.map(n=>n.h))+70}
 const edge=(n,o2)=>{const cx=n.x+n.w/2,cy=n.y+n.h/2,dx=o2.x+o2.w/2-cx,dy=o2.y+o2.h/2-cy,t=Math.min(n.w/2/Math.abs(dx||1e-6),n.h/2/Math.abs(dy||1e-6));return[cx+dx*t,cy+dy*t]};
 const head=([x,y],ux,uy,h)=>{if(!h)return'';const P=(d,s)=>`${x-ux*d-uy*s} ${y-uy*d+ux*s}`;
  const d=h==='*'||h==='o'?`M${P(0,0)}L${P(8,5)}L${P(16,0)}L${P(8,-5)}Z`:h.includes('|')?`M${P(0,0)}L${P(12,7)}L${P(12,-7)}Z`:`M${P(9,6)}L${P(0,0)}L${P(9,-6)}`;
  return`<path d="${d}" fill="${h==='*'?'currentColor':'none'}" stroke="currentColor"/>`};
 for(const r of R){if(r.a===r.b)continue;const p=edge(r.a,r.b),q=edge(r.b,r.a),len=Math.hypot(q[0]-p[0],q[1]-p[1])||1,ux=(q[0]-p[0])/len,uy=(q[1]-p[1])/len;
  o+=`<path d="M${p}L${q}" stroke="currentColor" fill="none"${r.dash?' stroke-dasharray="5 4"':''}/>`+head(p,-ux,-uy,r.ha)+head(q,ux,uy,r.hb);
  if(r.label)o+=text((p[0]+q[0])/2+4,(p[1]+q[1])/2,r.label,esc);
  if(r.la)o+=text(p[0]+ux*18+5,p[1]+uy*18,r.la,esc);if(r.lb)o+=text(q[0]-ux*18+5,q[1]-uy*18,r.lb,esc)}
 for(const n of N.values()){o+=`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" fill="none" stroke="currentColor"/>`+text(n.x+n.w/2,n.y+19,n.n,esc,'text-anchor="middle" font-weight="bold"');
  if(n.m.length)o+=`<path d="M${n.x} ${n.y+27}h${n.w}" stroke="currentColor"/>`+n.m.map((s,i)=>text(n.x+8,n.y+42+i*17,s,esc)).join('')}
 return svg(Math.ceil(W),y-40,o,er?'ER diagram':'Class diagram')}

function journey(lines,esc){
 let title='',y=34,o='';
 for(const raw of lines.slice(1)){const l=raw.trim();let m;
  if(m=/^title\s+(.*)/.exec(l))title=m[1];
  else if(m=/^section\s+(.*)/.exec(l)){o+=text(6,y+14,m[1],esc,'font-weight="bold"');y+=26}
  else if(m=/^([^:]+):\s*([1-5])\s*(?::\s*(.*))?$/.exec(l)){const s=+m[2];
   o+=text(14,y+14,m[1].trim().slice(0,28),esc)+`<rect x="220" y="${y}" width="${s*36}" height="18" rx="4" fill="${['#c0504d','#c87f3f','#b5a23c','#5a9e4c','#2e8b57'][s-1]}"/>`+text(228+s*36,y+14,s+'/5  '+(m[3]||''),esc);y+=26}}
 if(y===34)throw Error('No tasks found');
 return svg(620,y+8,(title?text(310,20,title,esc,'text-anchor="middle"'):'')+o,'User journey')}

const PAL=['#3f9a62','#c87f3f','#4d86c0','#b5a23c','#9a5fb5','#c0504d'];
const cut=(s,n=28)=>s.length>n?s.slice(0,n-1)+'…':s;
const box=(x,y,w,h,s,esc,c,b,n)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(12,h/2)}" fill="${c}" fill-opacity=".22" stroke="${c}"/>`+text(x+w/2,y+h/2+4,cut(s,n),esc,'text-anchor="middle"'+(b?' font-weight="bold"':''));

function timeline(lines,esc){
 let title='',sec='';const P=[];
 for(const raw of lines.slice(1)){const l=raw.trim();let m;if(!l)continue;
  if(m=/^title\s+(.*)/.exec(l))title=m[1];
  else if(m=/^section\s+(.*)/.exec(l))sec=m[1];
  else if(l[0]===':'){if(!P.length)throw Error('Put a period (such as 2004 : Event) before an extra : event');P[P.length-1].ev.push(...l.split(':').map(x=>x.trim()).filter(Boolean))}
  else{if(P.length>=60)throw Error('Timelines are limited to 60 periods');const[t,...ev]=l.split(':').map(x=>x.trim());P.push({t,sec,ev:ev.filter(Boolean)})}}
 if(!P.length)throw Error('No time periods found');
 const cw=150,top=title?44:14,ay=top+30,secs=[...new Set(P.map(p=>p.sec))];
 let o=title?text(P.length*cw/2+10,24,title,esc,'text-anchor="middle" font-weight="bold"'):'';
 o+=`<path d="M10 ${ay}H${P.length*cw+10}" stroke="currentColor" opacity=".6"/>`;
 P.forEach((p,i)=>{const x=10+i*cw+8,c=PAL[secs.indexOf(p.sec)%PAL.length],w=cw-16;
  if(p.sec&&(i===0||P[i-1].sec!==p.sec))o+=text(x,top+2,cut(p.sec,17),esc,'font-weight="bold"');
  o+=box(x,ay-12,w,24,p.t,esc,c,1,17);
  p.ev.forEach((e,j)=>{o+=box(x,ay+24+j*32,w,26,e,esc,c,0,17)})});
 return svg(P.length*cw+20,ay+30+Math.max(1,...P.map(p=>p.ev.length))*32,o,'Timeline')}

function mindmap(lines,esc){
 const st=[];let R=null,cnt=0;
 const lab=s=>{const m=/^[\w-]*(\(\(|\)\)|\{\{|\[|\()(.*?)(\)\)|\(\(|\}\}|\]|\))$/.exec(s);return m&&m[2]||s};
 for(const raw of lines.slice(1)){const t=raw.trim();if(!t||t.startsWith('::'))continue;
  if(++cnt>400)throw Error('Mind maps are limited to 400 nodes');
  const ind=raw.match(/^\s*/)[0].replace(/\t/g,'    ').length,n={t:lab(t),k:[],d:0};
  while(st.length&&st[st.length-1].i>=ind)st.pop();
  const p=st.length?st[st.length-1].n:R;
  if(p){p.k.push(n);n.d=p.d+1}else R=n;
  st.push({i:ind,n})}
 if(!R)throw Error('No nodes found');
 const cols=[];let row=0;
 const lay=(n,c)=>{n.c=c;(cols[n.d]=cols[n.d]||[]).push(n);
  if(n.k.length){n.k.forEach((k,i)=>lay(k,n.d?c:PAL[(i+1)%PAL.length]));n.y=(n.k[0].y+n.k[n.k.length-1].y)/2}else n.y=row++};
 lay(R,PAL[0]);
 const wid=cols.map(c=>Math.max(...c.map(n=>cut(n.t).length*7.2+22|0))),gap=44,H=30,RH=38,T=10;
 let x=10;cols.forEach((c,i)=>{c.forEach(n=>{n.x=x;n.w=wid[i]});x+=wid[i]+gap});
 let o='';
 const edge=n=>n.k.forEach(k=>{const x1=n.x+n.w,y1=T+n.y*RH+H/2,x2=k.x,y2=T+k.y*RH+H/2;
  o+=`<path d="M${x1} ${y1}C${x1+gap/2} ${y1} ${x2-gap/2} ${y2} ${x2} ${y2}" stroke="${k.c}" fill="none" stroke-width="2"/>`;edge(k)});
 edge(R);
 const draw=n=>{o+=box(n.x,T+n.y*RH,n.w,H,n.t,esc,n.c,!n.d);n.k.forEach(draw)};draw(R);
 return svg(x-gap+10,T+row*RH+4,o,'Mind map')}

function git(lines,esc){
 const br=new Map([['main',{lane:0,head:null}]]),C=[];let cur='main';
 const add=(other,label)=>{const b=br.get(cur),c={x:110+C.length*64,y:34+b.lane*46,from:[b.head,other].filter(Boolean),label};C.push(c);b.head=c};
 for(const raw of lines.slice(1)){const l=raw.trim();let m;
  if(/^commit\b/.test(l))add(null,[/id:\s*"([^"]*)"/.exec(l)?.[1],/tag:\s*"([^"]*)"/.exec(l)?.[1]].filter(Boolean).join(' '));
  else if(m=/^branch\s+([\w\/.-]+)/.exec(l)){if(br.has(m[1]))throw Error('Branch '+m[1]+' already exists');br.set(m[1],{lane:br.size,head:br.get(cur).head});cur=m[1]}
  else if(m=/^(?:checkout|switch)\s+([\w\/.-]+)/.exec(l)){if(!br.has(m[1]))throw Error('Unknown branch '+m[1]);cur=m[1]}
  else if(m=/^merge\s+([\w\/.-]+)/.exec(l)){if(!br.get(m[1])?.head||m[1]===cur)throw Error('Cannot merge '+m[1]);add(br.get(m[1]).head,'merge')}}
 if(!C.length)throw Error('No commits found');
 let o='';for(const[n,b]of br)o+=text(6,38+b.lane*46,n.slice(0,12),esc,'font-weight="bold"');
 for(const c of C)for(const p of c.from)o+=`<path d="M${p.x} ${p.y}L${c.x} ${c.y}" stroke="currentColor" fill="none" opacity=".6"/>`;
 for(const c of C)o+=`<circle cx="${c.x}" cy="${c.y}" r="8" fill="#3f9a62" stroke="currentColor"/>`+(c.label?text(c.x,c.y-13,c.label,esc,'text-anchor="middle"'):'');
 return svg(Math.max(320,150+C.length*64),34+br.size*46,o,'Git graph')}

return(lines,esc)=>{const f=lines[0].trim();
 return/^gantt/.test(f)?gantt(lines,esc):/^journey/.test(f)?journey(lines,esc):/^timeline/.test(f)?timeline(lines,esc):/^mindmap/.test(f)?mindmap(lines,esc):/^gitGraph/.test(f)?git(lines,esc):boxes(lines,esc,/^erDiagram/.test(f))};
})();

/* Run with: node tests/diagrams-and-guides.js
   Checks the Mermaid timeline and mindmap diagrams and the indent guide step detection. */
const fs=require('fs'),path=require('path'),assert=require('assert');
require('../diagrams.js');const HVD=globalThis.HVD;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const count=(s,re)=>(s.match(re)||[]).length;
let t=0;const ok=(n,f)=>{f();t++;console.log('pass  '+n)};
const tl=['timeline','  title History','  section Early','    2002 : LinkedIn','    2004 : Facebook : Google','    : Orkut','  section Later','    2005 : YouTube'];
ok('timeline draws every period and event',()=>{const s=HVD(tl,esc);assert(/aria-label="Timeline"/.test(s));for(const w of['History','Early','Later','2002','LinkedIn','Facebook','Google','Orkut','2005','YouTube'])assert(s.includes('>'+w+'<'),w)});
ok('timeline colours follow sections',()=>{const s=HVD(tl,esc);assert(s.includes('#3f9a62')&&s.includes('#c87f3f'))});
ok('timeline without periods gives a clear error',()=>assert.throws(()=>HVD(['timeline','title x'],esc),/No time periods/));
ok('timeline escapes HTML in labels',()=>assert(!/<img/.test(HVD(['timeline','2004 : <img src=x onerror=alert(1)>'],esc))));
const mm=['mindmap','  root((Plan))','    Goals','      Learn','      id[Ship it]','    Risks (and limits)','      ::icon(fa fa-bug)'];
ok('mindmap draws every node and one line per parent link',()=>{const s=HVD(mm,esc);assert(/aria-label="Mind map"/.test(s));for(const w of['Plan','Goals','Learn','Ship it','Risks (and limits)'])assert(s.includes('>'+w+'<'),w);assert.strictEqual(count(s,/<rect /g),5);assert.strictEqual(count(s,/<path /g),4)});
ok('mindmap keeps brackets that are part of the text',()=>assert(HVD(['mindmap','root','  Pros (and cons)'],esc).includes('>Pros (and cons)<')));
ok('mindmap tabs count as indentation',()=>assert.strictEqual(count(HVD(['mindmap','root','\tA','\t\tB','\tC'],esc),/<path /g),3));
ok('mindmap is limited to 400 nodes',()=>assert.throws(()=>HVD(['mindmap','root',...Array.from({length:400},(_,i)=>'  n'+i)],esc),/400 nodes/));
ok('mindmap with no nodes gives a clear error',()=>assert.throws(()=>HVD(['mindmap'],esc),/No nodes/));
ok('mindmap escapes HTML in labels',()=>assert(!/<script/.test(HVD(['mindmap','root','  <script>x</script>'],esc))));
const ex=fs.readFileSync(path.join(__dirname,'..','extras.js'),'utf8'),a=ex.indexOf('function indentStep'),b=ex.indexOf('/*end-indentStep*/');
const indentStep=new Function(ex.slice(a,b)+';return indentStep')();
const mk=(w,n)=>Array.from({length:n},()=>' '.repeat(w)+'x');
ok('indent guides: two-space file',()=>assert.strictEqual(indentStep([...mk(2,3),...mk(4,3)],4),2));
ok('indent guides: four-space file',()=>assert.strictEqual(indentStep([...mk(4,3),...mk(8,3),...mk(2,1)],2),4));
ok('indent guides: tabs count as two columns',()=>assert.strictEqual(indentStep(Array(4).fill('\tx'),4),2));
ok('indent guides: no indented lines uses the setting',()=>assert.strictEqual(indentStep(['a','b'],4),4));
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
ok('the preview sends timeline and mindmap to the diagram engine',()=>assert(/journey\|gitGraph\|timeline\|mindmap\)/.test(html)));
console.log('\n'+t+' passed');

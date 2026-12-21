/* Run with: node tests/replace-and-spacing.js
   Checks the "Replace in all documents" matcher (whole word, regular expression) and the letter spacing setting. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const feat=fs.readFileSync(path.join(__dirname,'..','features.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const a=feat.indexOf('try{const src=RX?q:'),b=feat.indexOf('return}',a)+7;
assert(a>0&&b>a,'matcher snippet not found in features.js');
function build(q,{RX=false,WW=false,cs=false}={}){
 let re,msg='';const g=id=>id==='xc'?{checked:cs}:{set textContent(v){msg=v}};
 new Function('q','RX','WW','g','out','let re;'+feat.slice(a,b).replace('return}','out.msg=1;return}')+';out.re=re;')(q,RX,WW,g,{});
 const out={};new Function('q','RX','WW','g','out','let re;'+feat.slice(a,b).replace('return}','out.bad=1;return}')+';out.re=re;')(q,RX,WW,g,out);
 return {re:out.re,bad:!!out.bad,msg};
}
const count=(r,s)=>(s.match(r)||[]).length;
let t=0;const ok=(n,f)=>{f();t++;console.log('pass  '+n)};
ok('plain text is matched literally',()=>assert.strictEqual(count(build('a.b').re,'a.b axb'),1));
ok('match case off finds both cases',()=>assert.strictEqual(count(build('cat').re,'Cat cat'),2));
ok('match case on finds one',()=>assert.strictEqual(count(build('cat',{cs:true}).re,'Cat cat'),1));
ok('whole word skips longer words',()=>assert.strictEqual(count(build('cat',{WW:true}).re,'cat concat cat.'),2));
ok('whole word works for Bengali',()=>assert.strictEqual(count(build('আম',{WW:true}).re,'আম আমরা'),1));
ok('regular expression with groups',()=>assert.strictEqual('12-34'.replace(build('(\\d+)-(\\d+)',{RX:true}).re,'$2-$1'),'34-12'));
ok('regular expression and whole word together',()=>assert.strictEqual(count(build('c.t',{RX:true,WW:true}).re,'cat cut concat'),2));
ok('invalid regular expression is reported, not thrown',()=>{const r=build('(',{RX:true});assert(r.bad&&!r.re)});
ok('letter spacing is a CSS variable used by the editor and the measuring box',()=>assert(/#ta,#hl,#gt,#ms\{[^}]*letter-spacing:var\(--ls,0px\)/.test(html)));
ok('letter spacing has a setting and is saved',()=>assert(html.includes('id="s_ls"')&&html.includes("ls('hv.ls'")));
console.log('\n'+t+' passed');

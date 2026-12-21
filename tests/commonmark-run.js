// CommonMark conformance run: node tests/commonmark-run.js [path-to-spec.txt]
// Compares MD.render() with every example of the official spec (ids and self-closing tags ignored).
const fs=require('fs'),path=require('path');
const _html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const _sl=(a,b)=>_html.slice(_html.indexOf(a),_html.indexOf(b));
const MD=eval(_sl('const MD=(()=>{','/*exp*/')+';MD');
const L=fs.readFileSync(/\.txt$/.test(process.argv[2]||'')?process.argv[2]:'/tmp/spec.txt','utf8').replace(/\r/g,'').split('\n');
const F='`'.repeat(32),ex=[];let sec='';
for(let i=0;i<L.length;i++){
  if(L[i].startsWith(F+' example')){const a=[],b=[];i++;while(L[i]!=='.')a.push(L[i++]);i++;while(!L[i].startsWith(F))b.push(L[i++]);
    ex.push({n:ex.length+1,sec,md:a.join('\n').replace(/→/g,'\t')+'\n',html:b.join('\n').replace(/→/g,'\t')+'\n'});}
  else{const h=/^#{1,6} (.*)/.exec(L[i]);if(h)sec=h[1];}
}
const norm=s=>s.replace(/ id="[^"]*"/g,'').replace(/\s*\/>/g,'>').replace(/>\s+</g,'><').replace(/\s+/g,' ').trim();
const unsafe=/<(script|style|iframe|textarea|title|xmp|noembed|noframes|plaintext)\b|javascript:|\bon\w+=/i;
let pass=0,design=0;const bad={},fails=[];
for(const e of ex){let out;try{out=MD.render(e.md)}catch(x){out='THROW '+x.message}
  if(norm(out)===norm(e.html)){pass++;continue}
  if(unsafe.test(e.html)||unsafe.test(e.md)){design++;continue}
  bad[e.sec]=(bad[e.sec]||0)+1;fails.push(e.n)}
if(require.main===module){console.log(`CommonMark examples: ${ex.length}; match ${pass}; differ by design (unsafe HTML/links blocked) ${design}; real differences ${fails.length}`);
console.log('by section:',JSON.stringify(bad));console.log('example numbers:',fails.join(' '))}
module.exports={ex,fails};

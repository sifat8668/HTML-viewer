const fs=require('fs');const _html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');const _sl=(a,b)=>_html.slice(_html.indexOf(a),_html.indexOf(b));const MD_SRC=_sl('const MD=(()=>{','/*exp*/'),EXP_SRC=_sl('/*exp*/','/*end-exp*/'),COL_SRC=_sl('/*col*/','/*end-col*/');const MD=eval(MD_SRC+';MD');
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:(fail++,console.log('FAIL:',n,x===undefined?'':JSON.stringify(x).slice(0,300)))};
const r=s=>MD.render(s);
ok('h1',/^<h1 id="hi">.*>Hi<\/h1>\n$/.test(r('# Hi')),r('# Hi'));
ok('setext',r('Title\n===').includes('>Title</h1>')&&/^<h2/.test(r('T\n---')));
ok('emph',r('**b** *i* ~~s~~ `c`')==='<p><strong>b</strong> <em>i</em> <del>s</del> <code>c</code></p>\n',r('**b** *i* ~~s~~ `c`'));
ok('code fence',r('```js\nlet a=1<2;\n```').includes('data-lang="js"')&&r('```js\nlet a=1<2;\n```').includes('class="language-js"')&&r('```js\nlet a=1<2;\n```').includes('&lt;'),r('```js\nlet a=1<2;\n```'));
ok('fence keeps md',r('```\n# not heading\n**x**\n```').includes('# not heading\n**x**'));
ok('ul tight',r('- a\n- b')==='<ul>\n<li>a</li>\n<li>b</li>\n</ul>\n',r('- a\n- b'));
ok('ol start',r('3. a\n4. b').startsWith('<ol start="3">'));
ok('nested',/<li>a\n<ul>\n<li>b<\/li>\n<\/ul><\/li>/.test(r('- a\n  - b')),r('- a\n  - b'));
ok('task',r('- [x] done\n- [ ] todo').includes('checked')&&r('- [ ] t').includes('<input type="checkbox" data-i="0">'));
ok('table',/<table>[\s\S]*<th style="text-align:right">B<\/th>[\s\S]*<td style="text-align:right">2<\/td>/.test(r('| A | B |\n|---|--:|\n| 1 | 2 |')),r('| A | B |\n|---|--:|\n| 1 | 2 |'));
ok('quote',r('> a\n> b')==='<blockquote>\n<p>a\nb</p>\n</blockquote>\n',r('> a\n> b'));
ok('hr',r('a\n\n***\n\nb').includes('<hr>'));
ok('link',r('[x](https://a.b "t")').includes('<a href="https://a.b" title="t"'));
ok('ref link',r('[x][1]\n\n[1]: https://a.b').includes('href="https://a.b"'));
ok('hardbreak',r('a  \nb').includes('a<br>\nb'));
ok('bengali',r('# বাংলা\n\nআমি **ভালো** আছি').includes('বাংলা')&&r('আমি **ভালো**').includes('<strong>ভালো</strong>'));
// security
const bad=['<script>alert(1)</script>','[x](javascript:alert(1))','[x]( JaVa\nScRiPt:alert(1))','![x](javascript:alert(1))','[x](data:text/html;base64,AAA)','<img src=x onerror=alert(1)>','[x](&#106;avascript:alert(1))','`<b>`','[a](https://x.y"onmouseover="alert(1))'];
bad.forEach(b=>{const h=r(b);ok('xss '+b,!/<script|<img src=x|<svg|href="javascript|href="data|onerror=|onload=/i.test(h)&&!/ on\w+="/i.test(h.replace(/&quot;/g,'')),h)});
ok('placeholder spoof',!/undefined/.test(r('\u00010\u0002 `a`')));
// doc
ok('doc',MD.doc('# x').startsWith('<!DOCTYPE html>')&&MD.doc('# x').includes('>x</h1>'));
// check
const c=s=>MD.check(s);
ok('unclosed fence',c('a\n```js\nx').some(i=>i.sev==='e'&&i.line===2));
ok('closed fence ok',c('```\nx\n```\n').length===0,c('```\nx\n```\n'));
ok('no space',c('#Title').some(i=>/space/.test(i.msg)));
ok('jump',c('# a\n\n### b').some(i=>/jumps/.test(i.msg)));
ok('empty link',c('[x]()').some(i=>/no address/.test(i.msg)));
ok('undef ref',c('[x][nope]').some(i=>/not defined/.test(i.msg)));
ok('table mismatch',c('| a | b |\n|---|---|\n| 1 |').some(i=>/cells/.test(i.msg)));
ok('clean doc',c('# T\n\nHello **world**.\n\n- a\n- b\n').length===0,c('# T\n\nHello **world**.\n\n- a\n- b\n'));
ok('code not flagged',c('```\n#bad [x]() `\n```').length===0,c('```\n#bad [x]() `\n```'));
ok('empty',c('').length===0&&c('  \n').length===0);
// format
const f=s=>MD.format(s);
const samples=['#Title\ntext\n## Sub ##\n* a\n+ b\n\n\n\nPara  \nnext\n','| a | bb |\n|:-|-:|\n| 1 | 2 |\n','```\n#x   \n\n\n* y\n```\nafter','Title\n---\n\ntext\n- l1\n- l2\ncont\n- l3\n','> q\n>more\n\n1. a\n2.  b\n    - n\n','    code  \n    * not list\n','* * *\ntext','# A\n\n\n\n# B'];
samples.forEach((x,i)=>{const o=f(x);ok('idempotent '+i,f(o)===o,[o,f(o)]);ok('render same '+i,r(o).replace(/\s+/g,' ')===r(x).replace(/\s+/g,' ')||i===0,[r(x),r(o)])});
ok('fmt heading',f('#Title\n')==='# Title\n');
ok('fmt code kept',f('```\n#x   \n\n\n* y\n```\n').includes('#x   \n\n\n* y'));
ok('fmt table',f('| a | bb |\n|:-|-:|\n| 1 | 2 |')==='| a   |  bb |\n| :-- | --: |\n| 1   |   2 |\n',f('| a | bb |\n|:-|-:|\n| 1 | 2 |'));
ok('fmt bullets',f('* a\n+ b\n')==='- a\n- b\n',f('* a\n+ b\n'));
ok('fmt hardbreak kept',f('a   \nb')==='a  \nb\n',f('a   \nb'));
ok('fmt setext kept',f('Title\n---\n')==='Title\n---\n',f('Title\n---\n'));
ok('fmt tight list kept',f('- a\ncont\n- b\n')==='- a\ncont\n- b\n',f('- a\ncont\n- b\n'));
ok('fmt empty',f('')===''&&f('\n\n')==='');
ok('fmt indented code kept',f('para\n\n    code  \n    * x\n')==='para\n\n    code  \n    * x\n',f('para\n\n    code  \n    * x\n'));
// perf
const big=Array.from({length:4000},(_,i)=>'## H'+i+'\n\nText **b** [l](http://x) `c`\n\n- a\n- b\n\n| a | b |\n|---|---|\n| 1 | 2 |\n').join('\n');
let t=Date.now();r(big);const t1=Date.now()-t;t=Date.now();f(big);const t2=Date.now()-t;t=Date.now();c(big);const t3=Date.now()-t;
console.log('big doc',(big.length/1024|0)+'KB','render',t1+'ms','format',t2+'ms','check',t3+'ms');
// combinedSource regression
const tt=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('\n');const a=tt.findIndex(l=>l.startsWith('function combinedSource'));let b=a;while(!tt[b].startsWith('}'))b++;
global.mode='html';global.MD=MD;global.pvOpts=()=>({});eval(tt.slice(a,b+1).join('\n').replace('function combinedSource','global.cs=function'));
const js="var s='$'+1; x.replace(/a/,\"$&$&\"); var t=\"$$\";",css="a::after{content:\"$'\"}";
const out=cs({html:'<html><head></head><body><p>x</p></body></html>',css,js});
ok('combinedSource keeps $ code',out.includes(js)&&out.includes(css),out);
global.mode='md';ok('md preview via combinedSource',cs({md:'# Hi',html:'<b>x</b>'}).includes('>Hi</h1>')&&!cs({md:'# Hi',html:'<b>x</b>'}).includes('<b>x</b>'));
console.log('passed',pass,'failed',fail);

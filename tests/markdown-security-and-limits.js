const fs=require('fs');const {JSDOM}=require('jsdom');const _html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');const _sl=(a,b)=>_html.slice(_html.indexOf(a),_html.indexOf(b));const MD_SRC=_sl('const MD=(()=>{','/*exp*/'),EXP_SRC=_sl('/*exp*/','/*end-exp*/'),COL_SRC=_sl('/*col*/','/*end-col*/');const MD=eval(MD_SRC+';MD');
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:(fail++,console.log('FAIL:',n,x===undefined?'':JSON.stringify(x).slice(0,260)))};
const r=s=>MD.render(s),P=h=>new JSDOM('<body>'+h).window.document;
ok('heading id+anchor',/<h1 id="hi"><a class="ah" href="#hi"[^>]*>#<\/a>Hi<\/h1>/.test(r('# Hi')),r('# Hi'));
ok('duplicate ids numbered',/id="a"[\s\S]*id="a-1"/.test(r('# A\n\n# A')));
ok('bengali id',/id="বাংলা"/.test(r('# বাংলা')),r('# বাংলা'));
ok('setext id',/<h2 id="t">/.test(r('T\n---')));
ok('task interactive',/<input type="checkbox" data-i="0"> a/.test(r('- [ ] a'))&&/data-i="1" checked/.test(r('- [ ] a\n- [x] b')));
ok('frontmatter',/<details class="fm">[\s\S]*<th>title<\/th><td>Hi<\/td>/.test(r('---\ntitle: Hi\n---\n# T')),r('---\ntitle: Hi\n---\n# T'));
ok('alert',/<div class="al al-warning" role="note"><p class="alt">Warning<\/p>\n<p>careful<\/p>/.test(r('> [!WARNING]\n> careful')),r('> [!WARNING]\n> careful'));
ok('plain quote kept',r('> [!X]\n> a').includes('<blockquote>'));
const fn=r('Text[^1] more.\n\n[^1]: The note.');
ok('footnote',fn.includes('<sup class="fr"><a href="#fn-1" id="fnr-1">1</a></sup>')&&fn.includes('<li id="fn-1">The note.'),fn);
ok('footnote undefined stays text',r('a[^9]').includes('[^9]'));
ok('definition list','<dl>\n<dt>Term</dt>\n<dd>Meaning</dd>\n</dl>\n'===r('Term\n: Meaning'),r('Term\n: Meaning'));
ok('emoji',r(':rocket: go').includes('🚀')&&r('12:30:45').includes('12:30:45'));
ok('bare url',/<a href="https:\/\/a\.b\/c"[^>]*>https:\/\/a\.b\/c<\/a>\./.test(r('see https://a.b/c.')),r('see https://a.b/c.'));
ok('link url not double linked',(r('[x](https://a.b)').match(/<a /g)||[]).length===1,r('[x](https://a.b)'));
ok('details block',/<details>\n<summary>T<\/summary>/.test(r('<details>\n<summary>T</summary>\n\nBody **b**\n\n</details>'))&&r('<details>\n<summary>T</summary>\n\nBody **b**\n\n</details>').includes('<strong>b</strong>'),r('<details>\n<summary>T</summary>\n\nBody **b**\n\n</details>'));
ok('html comment hidden',!r('a\n\n<!-- secret -->\n\nb').includes('secret'));
ok('kbd inline',r('Press <kbd>Ctrl</kbd>').includes('<kbd>Ctrl</kbd>'));
ok('code fence label',r('```js\nx\n```').includes('class="language-js"'));
// hostile HTML battery, judged on the PARSED DOM rather than text
const bad=['<script>alert(1)</script>','<div onclick="alert(1)">x</div>','<a href="javascript:alert(1)">x</a>','<img src=x onerror=alert(1)>','<iframe src="https://evil.example"></iframe>','<iframe src="javascript:alert(1)"></iframe>',
'<details open ontoggle=alert(1)><summary>x</summary></details>','<p style="x" onmouseover="alert(1)">x</p>','<svg onload=alert(1)>','<style>body{display:none}</style>','<form action="https://evil"><input></form>','<object data="x"></object>','<embed src="x">',
'<video src="javascript:alert(1)"></video>','<video><source src="data:text/html;base64,AAAA"></video>','<a href="data:text/html;base64,PHNjcmlwdD4=">x</a>','<img src="data:image/svg+xml;base64,PHN2Zz4=">','<math><mi xlink:href="javascript:alert(1)">x</mi></math>','<base href="https://evil/">','<meta http-equiv="refresh" content="0;url=https://evil">','<link rel=stylesheet href=https://evil/x.css>',
'[x](javascript:alert(1))','![x](javascript:alert(1))','<b onmouseover=alert(1)>x</b>','<span title="\' onmouseover=alert(1) x=\'">x</span>','<a href=" javascript:alert(1)">x</a>','<a href="java&#115;cript:alert(1)">x</a>','<IMG SRC=JaVaScRiPt:alert(1)>','`<script>`','<a href="https://ok.example" target="_self" onclick="x">ok</a>'];
bad.forEach(b=>{const d=P(MD.render(b)+MD.render('x\n\n'+b+'\n\ny'));
 const evil=d.querySelectorAll('script,style,form,object,embed,base,meta,link,svg,math,input:not([type=checkbox])').length||[...d.querySelectorAll('*')].some(e=>[...e.attributes].some(a=>/^on/i.test(a.name)||(/^(href|src|poster|data|action|formaction|xlink:href)$/i.test(a.name)&&/^\s*(javascript|data|vbscript):/i.test(a.value)&&!/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(a.value))))||[...d.querySelectorAll('iframe')].some(f=>!/^https:\/\/(www\.youtube|player\.vimeo)/.test(f.getAttribute('src')||''));
 ok('hostile blocked: '+b.slice(0,38),!evil,MD.render(b))});
ok('youtube iframe allowed',/<iframe src="https:\/\/www\.youtube\.com\/embed\/abc"[^>]*sandbox=/.test(r('<iframe src="https://www.youtube.com/embed/abc" width="400"></iframe>')),r('<iframe src="https://www.youtube.com/embed/abc"></iframe>'));
ok('a gets noopener',/<a href="https:\/\/ok\.example" target="_blank" rel="noopener noreferrer">/.test(r('<a href="https://ok.example" target="_self">ok</a>')),r('<a href="https://ok.example" target="_self">ok</a>'));
// checker + formatter additions
const c=s=>MD.check(s);
ok('dup heading',c('# A\n\n## B\n\n## B').some(i=>/already a heading/.test(i.msg)));
ok('undefined footnote',c('a[^z]').some(i=>/never defined/.test(i.msg)));
ok('defined footnote ok',c('a[^z]\n\n[^z]: x\n').length===0,c('a[^z]\n\n[^z]: x\n'));
ok('allowed html not flagged',c('<details>\n<summary>x</summary>\n\nok\n\n</details>\n').every(i=>!/not allowed/.test(i.msg)));
ok('script tag flagged',c('<script>x</script>').some(i=>/not allowed/.test(i.msg)));
ok('frontmatter formats',MD.format('---\ntitle: A\n---\n#Hi\ntext')==='---\ntitle: A\n---\n\n# Hi\n\ntext\n',MD.format('---\ntitle: A\n---\n#Hi\ntext'));
ok('plain text',MD.plain('# T\n\nA **b** [l](https://x.y)\n\n- one\n- two').replace(/\n+/g,'|')==='T|A b l|one|two|',MD.plain('# T\n\nA **b** [l](https://x.y)\n\n- one\n- two'));
// pathological inputs must finish fast and never throw
const rep=(s,n)=>s.repeat(n),T=(n,f)=>{const t=Date.now();let e='';try{f()}catch(x){e=String(x.message).slice(0,40)}const ms=Date.now()-t;ok('fast '+n+' ('+ms+'ms'+(e?', THREW '+e:'')+')',ms<1500&&!e)};
const cases={'7900 backticks':rep('`',7900),'100k backticks':rep('`',1e5),'stars':rep('*a ',3e4),'brackets':rep('[',5e4),'unclosed <b>':rep('<b>x ',2e4),'lt signs':rep('<',1e5),'html block junk':'<div '+rep('a="',3e4),'deep quotes':rep('>',5000)+' x','deep lists':Array.from({length:600},(_,i)=>rep('  ',i)+'- x').join('\n'),'1000 refs':Array.from({length:2000},(_,i)=>'[a'+i+'][b] [^f'+i+']').join(' '),'table 3000 cols':'|'+rep('a|',3000)+'\n|'+rep('-|',3000)+'\n|'+rep('c|',3000),'underscores':rep('_a ',3e4),'long line mixed':rep('a *b* `c` [d](e) <i>f</i> ',2e3),'many fences':rep('```\n',5e4)};
for(const [n,v] of Object.entries(cases)){T('render '+n,()=>MD.render(v));T('check '+n,()=>MD.check(v));T('format '+n,()=>MD.format(v))}
console.log('passed',pass,'failed',fail);

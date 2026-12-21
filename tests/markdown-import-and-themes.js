// Tests for: HTML and Word files turning into Markdown, reading zip files safely, preview themes, unused references.
// Fixtures made by other libraries: python3 make-fixtures.py   (optional; those checks are skipped without them)
const fs=require('fs'),path=require('path'),os=require('os');const {JSDOM}=require('jsdom');const w=new JSDOM().window;global.DOMParser=w.DOMParser;global.XMLSerializer=w.XMLSerializer;
const _html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');const _sl=(a,b)=>_html.slice(_html.indexOf(a),_html.indexOf(b));
const MD_SRC=_sl('const MD=(()=>{','/*exp*/'),EXP_SRC=_sl('/*exp*/','/*end-exp*/');const MD=eval(MD_SRC+';MD'),EXP=eval(MD_SRC+EXP_SRC+';EXP');
const FX=process.argv[2]||path.join(os.tmpdir(),'hv-fixtures'),have=n=>fs.existsSync(path.join(FX,n)),rd=n=>fs.readFileSync(path.join(FX,n));
let pass=0,fail=0,skip=0;const ok=(n,c,x)=>{c?pass++:(fail++,console.log('FAIL:',n,x===undefined?'':JSON.stringify(x).slice(0,400)))};
const H=EXP.html2md;
ok('html: headings, emphasis, link with spaces, code',H('<h2>T</h2><p>a <b>b</b> <i>c</i> <del>d</del> <code>e</code> <a href="https://x.y/a b">l</a></p>')==='## T\n\na **b** _c_ ~~d~~ `e` [l](https://x.y/a%20b)\n');
ok('html: nested and ordered lists, tasks',H('<ol start="3"><li>x<ul><li>y</li></ul></li><li>z</li></ol><ul><li><input type="checkbox" checked> done</li><li><input type="checkbox"> todo</li></ul>')==='3. x\n   - y\n4. z\n\n- [x] done\n- [ ] todo\n',H('<ol start="3"><li>x<ul><li>y</li></ul></li><li>z</li></ol><ul><li><input type="checkbox" checked> done</li><li><input type="checkbox"> todo</li></ul>'));
ok('html: table with alignment and escaped pipes',H('<table><thead><tr><th>A</th><th style="text-align:center">B</th></tr></thead><tbody><tr><td>1 | 2</td><td>x</td></tr></tbody></table>')==='| A | B |\n| --- | :---: |\n| 1 \\| 2 | x |\n');
ok('html: code block keeps language and fences containing backticks',H('<pre><code class="language-py">print(1)</code></pre>')==='```py\nprint(1)\n```\n'&&H('<pre>a ``` b</pre>').startsWith('~~~~'));
ok('html: quotes, rules, definition lists, details',H('<blockquote><p>q</p></blockquote><hr><dl><dt>T</dt><dd>D</dd></dl><details><summary>S</summary><p>body</p></details>')==='> q\n\n---\n\nT\n: D\n\n<details>\n<summary>S</summary>\n\nbody\n\n</details>\n');
ok('html: scripts, styles, forms and javascript links are dropped',!/script|alert|style/.test(H('<script>alert(1)</script><style>p{}</style><form><input></form><a href="javascript:alert(1)">x</a><p>ok</p>'))&&H('<a href="javascript:alert(1)">x</a>').trim()==='x');
ok('html: special characters are escaped so they stay text',H('<p>1 * 2 _ 3 [x] `y`</p>')==='1 \\* 2 \\_ 3 \\[x\\] \\`y\\`\n');
ok('html: the result renders back to similar HTML',/<h1[^>]*>.*Title<\/h1>[\s\S]*<strong>bold<\/strong>[\s\S]*<li>one/.test(MD.render(H('<h1>Title</h1><p><b>bold</b></p><ul><li>one</li></ul>'))));
ok('html: Bengali and emoji survive',H('<p>আমি 😀 বাংলা</p>')==='আমি 😀 বাংলা\n');
ok('html: empty and odd input never throws',(()=>{for(const x of['','<','<<<>>>','<p>','<table>','<ul><li><ul><li>','<div>'.repeat(3000),'<b>'.repeat(5000)+'x']){try{H(x)}catch(e){return e.message}}return true})()===true);
ok('check: unused reference definitions are reported, used ones are not',MD.check('[a]: https://a.b\n[b]: https://b.c\n\nSee [x][a] and [b].\n').length===0&&MD.check('[a]: https://a.b\n[zz]: https://z.z\n\nSee [x][a].\n').some(i=>/\[zz\] is defined but never used/.test(i.msg)));
const dd=MD.doc('# x','t',{theme:'dark',font:'serif',size:120,lh:1.8,width:900,css:'h1{color:red}</style><script>alert(1)</script>'});
ok('themes: options reach the page and custom CSS cannot close the style tag',dd.includes('color-scheme:dark')&&dd.includes('font-size:19.2px')&&dd.includes('line-height:1.8')&&dd.includes('max-width:900px')&&dd.includes('Georgia')&&dd.includes('h1{color:red}')&&new JSDOM(dd).window.document.querySelectorAll('script').length===1&&new JSDOM(dd).window.document.querySelectorAll('style').length===1);
ok('themes: every theme builds and bad values are ignored',['auto','light','dark','sepia','academic','minimal'].every(t=>MD.doc('x','t',{theme:t}).length>5000)&&!MD.doc('x','t',{size:'<b>',lh:'x',width:'<i>',font:'<u>',theme:'<s>'}).includes('<b>'));
ok('preview page shows progress, back-to-top, scroll sync and a broken-picture banner',["className='pg'","className='tp'","d.t==='scroll'",'could not be loaded'].every(k=>MD.doc('x').includes(k)));
(async()=>{
 const z1=await (await EXP.zip([['a.txt','hello world '.repeat(100)],['dir/b.md','# B\n'],['keep.txt','stored',true]])).arrayBuffer(),r1=await EXP.zipRead(z1);
 ok('zip: our own zip reads back (compressed and stored entries)',r1.length===3&&new TextDecoder().decode(r1[0].data)==='hello world '.repeat(100)&&r1[1].name==='dir/b.md'&&new TextDecoder().decode(r1[2].data)==='stored');
 let e2='';try{await EXP.zipRead(new Uint8Array(1000))}catch(e){e2=e.message}ok('zip: random bytes are refused politely',/not a zip/.test(e2),e2);
 for(const bad of[new Uint8Array(0),Buffer.from(z1).subarray(0,60)]){let m='';try{await EXP.zipRead(bad)}catch(e){m=e.message}ok('zip: damaged input gives an error, not a crash',m.length>0,m)}
 const sample='---\ntitle: T\n---\n# Export test\n\nA **bold** and _italic_ with [a link](https://example.com/a?b=1&c=2) and `code`.\n\n## Lists\n\n- one\n  - nested\n- two\n\n1. first\n2. second\n\n> A quote\n\n| Name | Qty |\n|:--|--:|\n| Apple | 3 |\n\n```js\nlet x = 1;\n```\n\nআমি বাংলায় লিখি\n';
 const md=await EXP.docx2md(await (await EXP.docx(sample,'x')).arrayBuffer());
 ok('docx import: our own export comes back as Markdown',md.includes('# Export test')&&md.includes('## Lists')&&md.includes('**bold**')&&md.includes('_italic_')&&md.includes('[a link](https://example.com/a?b=1&c=2)')&&md.includes('`code`')&&/- one\n {3}- nested\n- two/.test(md)&&/1\. first\n1\. second/.test(md)&&md.includes('> A quote')&&md.includes('| Apple | 3 |')&&md.includes('```\nlet x = 1;\n```')&&md.includes('আমি বাংলায় লিখি'),md);
 ok('docx import: the result renders as a proper document',/<h1[^>]*>.*Export test/.test(MD.render(md))&&/<table>/.test(MD.render(md)));
 let de='';try{await EXP.docx2md(z1)}catch(e){de=e.message}ok('docx import: a zip that is not a Word file is refused',/does not look like a Word/.test(de),de);
 if(have('py.docx')){const py=await EXP.docx2md(rd('py.docx'));ok('docx import: a Word file made by another library',py.includes('# Report title')&&py.includes('## Part two')&&py.includes('Plain **bold** and _italic_ text.')&&/- first bullet\n- second bullet/.test(py)&&/1\. step one\n1\. step two/.test(py)&&py.includes('| Name | Qty |')&&py.includes('| Apple | 3 |')&&py.includes('আমি বাংলায় লিখি'),py)}else skip++;
 if(have('py.zip')){const r2=await EXP.zipRead(rd('py.zip'));ok('zip: a zip from another program reads, unsafe and folder names are skipped',r2.map(x=>x.name).sort().join()==='b.html,c.css,notes/a.md,stored.txt',r2.map(x=>x.name));let de2='';try{await EXP.docx2md(rd('py.zip'))}catch(e){de2=e.message}ok('docx import: an ordinary zip is refused',/does not look like a Word/.test(de2),de2)}else skip++;
 if(have('bomb.zip')){let err='';try{await EXP.zipRead(rd('bomb.zip'))}catch(e){err=e.message}ok('zip: a file that lies about its size is refused',/damaged/.test(err),err)}else skip++;
 console.log('passed',pass,'failed',fail+(skip?' (skipped '+skip+' checks that need: python3 make-fixtures.py)':''));
})().catch(e=>console.log('ERR',e.stack));

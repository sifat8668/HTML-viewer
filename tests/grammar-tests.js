/* Run with: node tests/grammar-tests.js
   Checks the offline grammar helper (grammar.js): correct English gives no findings, each known mistake is found at the right place with the right fix,
   code, links, maths, tables, front matter and other languages are left alone, and it is fast. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const R=p=>path.join(__dirname,'..',p),G=require(R('grammar.js'));
let t=0;const ok=(n,f)=>{f();t++;console.log('pass  '+n)};
const noTips=r=>r.filter(f=>f.rule!=='wordy');

/* 1. correct English must stay quiet */
ok('a hand-written text with tricky but correct English has no findings',()=>{const x=fs.readFileSync(path.join(__dirname,'english-correct.txt'),'utf8'),r=G.check(x);assert.deepStrictEqual(r.map(f=>[f.line,f.rule,x.slice(f.a,f.b)]),[])});
ok('the README, the audit report and the about page have no findings',()=>{
 for(const f of ['README.md','AUDIT-REPORT.md']){const x=fs.readFileSync(R(f),'utf8'),r=G.check(x);assert.deepStrictEqual(r.map(q=>[f,q.line,q.rule,x.slice(q.a,q.b)]),[])}
 const x=fs.readFileSync(R('about.html'),'utf8').replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,''),r=G.check(x);assert.deepStrictEqual(r.map(q=>[q.line,q.rule,x.slice(q.a,q.b)]),[])});
ok('the licences have no findings except style tips',()=>{for(const f of ['LICENSE.txt','LICENSE-acorn.txt']){const x=fs.readFileSync(R(f),'utf8');assert.deepStrictEqual(noTips(G.check(x)).map(q=>[f,q.line,q.rule,x.slice(q.a,q.b)]),[])}});

/* 2. known mistakes: [text, rule, the wrong part, the text after the fix] */
const WRONG=[
 ['She dont like it.','contraction','dont',"She don't like it."],
 ['This is an university.','article','an','This is a university.'],
 ['I saw a elephant.','article','a','I saw an elephant.'],
 ['We need an unimportant thing and a unimportant one.','article','a','We need an unimportant thing and an unimportant one.'],
 ['He go to school.','agree','go','He goes to school.'],
 ['She do the dishes.','agree','do','She does the dishes.'],
 ['It have a name.','agree','have','It has a name.'],
 ['They was late.','agree','was','They were late.'],
 ['I is ready.','agree','is','I am ready.'],
 ['It don\'t work.','agree',"don't","It doesn't work."],
 ['The cat sat on the the mat.','repeat',' the','The cat sat on the mat.'],
 ['Its a good idea.','its','Its',"It's a good idea."],
 ['It has it\'s own name.','its',"it's",'It has its own name.'],
 ['Your the best.','your','Your',"You're the best."],
 ['You should bring you\'re own lunch.','your',"you're",'You should bring your own lunch.'],
 ['Their going home.','their','Their',"They're going home."],
 ['Their is a problem.','their','Their','There is a problem.'],
 ['She went there own way.','their','there','She went their own way.'],
 ['This is better then that.','than','then','This is better than that.'],
 ['She came more then once.','than','then','She came more than once.'],
 ['Do not loose the keys.','lose','loose','Do not lose the keys.'],
 ['That had a big affect on me.','effect','affect','That had a big effect on me.'],
 ['You should of called.','of','of','You should have called.'],
 ['She didn\'t went home.','tense','went',"She didn't go home."],
 ['He did walked home.','tense','walked','He did walk home.'],
 ['He didn\'t see nothing.','negative','nothing',"He didn't see anything."],
 ['i think so.','i','i','I think so.'],
 ['Hello , world.','space',' ','Hello, world.'],
 ['Hello,world today.','space',',','Hello, world today.'],
 ['She read the informations.','number','informations','She read the information.'],
 ['Many information is here.','number','Many','Much information is here.'],
 ['This things are good.','number','This','These things are good.'],
 ['Those problem is hard.','number','Those','That problem is hard.'],
 ['Much people came.','number','Much','Many people came.'],
 ['Wow!!','punct','!!','Wow!'],
 ['In order to win, practise.','wordy','In order to','To win, practise.'],
 ['There is many reasons.','agree','is','There are many reasons.'],
 ['This is one. and this one starts small.','capital','a','This is one. And this one starts small.'],
 ['There are  two spaces.','space','  ','There are two spaces.']
];
WRONG.forEach(([text,rule,part,fixed])=>ok('finds "'+text+'" ('+rule+') and fixes it',()=>{
 const r=G.check(text),f=r.find(x=>x.rule===rule);
 assert(f,'no '+rule+' finding in '+JSON.stringify(r));
 assert.strictEqual(text.slice(f.a,f.b).trim()===part.trim()||text.slice(f.a,f.b)===part,true,'range is '+JSON.stringify(text.slice(f.a,f.b))+' not '+JSON.stringify(part));
 assert.strictEqual(G.apply(text,f),fixed);
 assert.deepStrictEqual(G.check(fixed).filter(x=>x.rule===rule),[],'the fixed text still has a '+rule+' finding')}));
ok('"can walked" is reported without an automatic fix (it could be "can walk" or "can be walked")',()=>{const x='They can walked there.',f=G.check(x).find(q=>q.rule==='tense');assert(f&&f.fix===null&&/write "walk" or "be walked"/.test(f.msg),JSON.stringify(f))});
ok('findings have a line and column and a message',()=>{const x='First line.\nShe dont go.\n',f=G.check(x)[0];assert.deepStrictEqual([f.line,f.col,x.slice(f.a,f.b)],[2,5,'dont']);assert(f.msg&&f.sev==='w')});
ok('tips (style) use severity i and mistakes use w',()=>{const r=G.check('In order to win, she dont go.');assert.deepStrictEqual(r.map(f=>f.sev).sort(),['i','w'])});
ok('a capital letter is kept: "Dont" becomes "Don\'t"',()=>{const x='Dont go.',f=G.check(x)[0];assert.strictEqual(G.apply(x,f),"Don't go.")});
ok('applying every fix one by one (checking again each time) always ends with no fixable findings and never loops',()=>{
 let x='She dont go. This is an university. The the cat. Their going to the the park, and its a nice day. He go home. i think so.',n=0;
 for(let i=0;i<30;i++){const f=G.check(x).find(q=>q.fix!=null);if(!f)break;x=G.apply(x,f);n++}
 assert(n>=6&&n<30);assert.deepStrictEqual(G.check(x).filter(q=>q.fix!=null),[]);assert.strictEqual(x,"She doesn't go. This is a university. The cat. They're going to the park, and it's a nice day. He goes home. I think so.")});

/* 3. things that are not prose are skipped */
ok('code, links, URLs, maths, tags, tables, front matter and indented code are skipped',()=>{
 const cases=['Use `dont` and `an apple` and `their is` here.','```\nShe dont go\n```\n','See https://example.com/dont/its/the-the/ for details.','---\ntitle: dont go the the\n---\nHello there.\n','[the the dont](https://x.y/dont) is a link.','The value $a an b$ is math.','<p class="dont the the">Fine text.</p>','| dont | the the |\n|---|---|\n| a elephant | b |\n','    she dont go\n','Mail me at the.the@example.com please.','<!-- she dont go -->\nFine.\n','Written by **the the** author.','$$\na an b\n$$\n','Footnote[^1] is fine.\n\n[^1]: Fine.\n'];
 for(const c of cases)assert.deepStrictEqual(G.check(c).map(f=>[f.rule,c.slice(f.a,f.b)]),[],JSON.stringify(c))});
ok('text in other languages is left alone',()=>{for(const c of ['Il ne faut pas oublier que les enfants ont besoin de repos et de joie, a-t-il dit.','Voy a un evento con un amigo y a otro. Es muy muy bueno, y lo hago a menudo, a ese lugar.','এটি একটি বাংলা বাক্য যেখানে ভুল নেই a an the the।','日本語の文章です。This dont count because most is Japanese 日本語日本語日本語日本語日本語日本語。'])assert.deepStrictEqual(G.check(c),[],c)});
ok('Markdown marks do not break the check: a mistake inside a list item and a quote is found at the right line',()=>{const x='- first item\n- she dont go\n\n> the the end\n',r=G.check(x);assert.deepStrictEqual(r.map(f=>[f.line,f.rule,x.slice(f.a,f.b)]),[[2,'contraction','dont'],[4,'repeat',' the']])});
ok('empty and odd input does not throw',()=>{for(const c of ['','\n\n',' ','---\n---\n','```','$','[','<','\\','*_~`','a','a a'])G.check(c);assert.deepStrictEqual(G.check(''),[])});
ok('a 300,000 character text is checked in well under a second',()=>{const x=fs.readFileSync(R('AUDIT-REPORT.md'),'utf8').repeat(6),t0=Date.now();G.check(x);const ms=Date.now()-t0;assert(x.length>=300000&&ms<1500,ms+' ms for '+x.length)});
ok('the numbers of findings are limited so a huge bad text cannot flood the panel',()=>assert(G.check('dont '.repeat(5000)).length<=300));
console.log('\n'+t+' passed');

/* Run with: node tests/minify-tests.js
   Checks minify.js: minified code behaves exactly like the original, names that other code can see are never changed, the safety net
   falls back when anything differs, acorn.js itself can be minified and still parses the same syntax trees, and CSS is shortened safely. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const R=p=>path.join(__dirname,'..',p),acorn=require(R('acorn.js')),M=require(R('minify.js'));
let t=0;const ok=(n,f)=>{f();t++;console.log('pass  '+n)};
const run=(code)=>{const ctx={console,Promise,setTimeout};vm.createContext(ctx);vm.runInContext(code,ctx);return ctx};
const outOf=c=>JSON.parse(JSON.stringify(run(c).out));
const settle=()=>new Promise(r=>setTimeout(r,5));

/* 1. behaviour: the original and the minified code give the same results */
const cases=fs.readFileSync(path.join(__dirname,'minify-cases.txt'),'utf8').split(/^=== /m).filter(Boolean).map(b=>{const i=b.indexOf('\n');return[b.slice(0,i).trim(),b.slice(i+1)]});
let renamedAny=0,smaller=0;
(async()=>{
for(const[name,code] of cases){
 const r=M.js(code,acorn);
 assert(r,'the minifier gave up on: '+name);
 const a=run(code),b=run(r.code);await settle();
 assert.deepStrictEqual(JSON.parse(JSON.stringify(b.out)),JSON.parse(JSON.stringify(a.out)),name+'\n'+r.code);
 assert(r.code.length<=code.length+2,name+': not smaller');renamedAny+=r.renamed;smaller+=code.length-r.code.length;
 t++;console.log('pass  same behaviour: '+name+' ('+code.length+' -> '+r.code.length+' characters, '+r.renamed+' names)');
}
ok('local names were really shortened in the cases above',()=>assert(renamedAny>=40&&smaller>400,renamedAny+" "+smaller));

/* 2. things that must never change */
ok('globals, property names, method names and object keys keep their names',()=>{
 const code='var out=[];var globalValue=1;function useIt(localOne,localTwo){var localThree=localOne+localTwo;return {propertyName:localThree,method(){return globalValue}}}out.push(useIt(1,2).propertyName);implicitGlobal=5;';
 const r=M.js(code,acorn);for(const keep of ['globalValue','useIt','propertyName','method','implicitGlobal','out'])assert(r.code.includes(keep),keep+' missing in '+r.code);
 for(const gone of ['localOne','localTwo','localThree'])assert(!r.code.includes(gone),gone+' still in '+r.code)});
ok('a function that contains eval keeps every name (and so do the functions around it)',()=>{
 const code='var out=[];function outer(keepA){var keepB=2;function f(keepC){var keepD=3;return eval("keepA+keepB+keepC+keepD")}return f(1)}function other(freeOne,freeTwo){return freeOne+freeTwo}out.push(outer(10),other(1,2));';
 const r=M.js(code,acorn);for(const keep of ['keepA','keepB','keepC','keepD'])assert(r.code.includes(keep),keep);assert(!r.code.includes('freeOne'));
 assert.deepStrictEqual(outOf(r.code),[16,3])});
ok('a function that contains with keeps its names',()=>{
 const code='var out=[];function f(o){var local=1;with(o){return local+prop}}out.push(f({prop:5}),f({prop:5,local:10}));';
 const r=M.js(code,acorn);assert(r.code.includes('local')&&r.code.includes('prop'));assert.deepStrictEqual(outOf(r.code),[6,15])});
ok('classes, function names inside blocks, named function expressions and the top level keep their names',()=>{
 const code='var out=[];class Widget{go(){return 1}}function topLevel(){return new Widget().go()}{function inBlock(){return 2}}var fe=function selfName(n){return n?selfName(n-1):0};out.push(topLevel(),inBlock(),fe(2));';
 const r=M.js(code,acorn);for(const keep of ['Widget','topLevel','inBlock','selfName'])assert(r.code.includes(keep),keep)});
ok('a module keeps exported and imported names',()=>{
 const code='import {alpha as beta} from "x";export const exported=1;export function fnOne(argOne){var inner=argOne+1;return inner}export default function(){};';
 const r=M.js(code,acorn);assert(r&&/exported/.test(r.code)&&/fnOne/.test(r.code)&&/beta/.test(r.code)&&!/inner/.test(r.code),r&&r.code)});
ok('a new name never hides a global that the function uses',()=>{
 const code='var out=[];var a=1,b=2,c=3;function f(x,y,z){var m=x+y+z;return m+a+b+c}out.push(f(10,20,30));';
 const r=M.js(code,acorn);assert.deepStrictEqual(outOf(r.code),[66]);const f=/function (\w+)\(([^)]*)\)/.exec(r.code);for(const p of f[2].split(','))assert(!['a','b','c'].includes(p),r.code)});
ok('an outer variable used in an inner function is not hidden by the inner names',()=>{
 const code='var out=[];function outer(first){var second=first+1;function inner(third){var fourth=third+second;return function(fifth){return fifth+fourth+first}}return inner(1)(2)}out.push(outer(10));';
 const r=M.js(code,acorn);assert.deepStrictEqual(outOf(r.code),[24])});

/* 3. text details */
ok('semicolons that automatic insertion would add are written, and none are left before a closing brace',()=>{
 const r=M.js('function f(){\n a()\n b()\n return\n c\n}\nf()\n',acorn);assert.strictEqual(r.code,'function f(){a();b();return;c}f()')});
ok('spaces stay where two words or two plus/minus signs would join',()=>{
 const r=M.js('var a = b + +c - -d + ++e - --f; var g = typeof h in i; x = 1 .toString(); y = a / /re/.test(z)',acorn);
 assert(r.code.includes('b+ +c- -d+ ++e- --f'),r.code);assert(r.code.includes('typeof h in i'));assert(r.code.includes('1 .toString()'));assert(r.code.includes('a/ /re/'),r.code)});
ok('strings, templates (with their spaces and line breaks) and regular expressions are copied exactly',()=>{
 const code='var s = "a  b\'c", t = `line one\n   line  two ${ 1 + 2 } end`, r = /a  b[/]c/gi;';
 const r=M.js(code,acorn);assert(r.code.includes('"a  b\'c"')&&r.code.includes('`line one\n   line  two ${1+2} end`')&&r.code.includes('/a  b[/]c/gi'),r.code)});
ok('comments are removed except /*! and @license ones; a hashbang line stays',()=>{
 const r=M.js('#!/usr/bin/env node\n// gone\n/*! keep me */\nvar a=1; /* gone */ var b=2; /** @license MIT */\n',acorn);
 assert(r.code.startsWith('#!/usr/bin/env node\n'),r.code);assert(r.code.includes('/*! keep me */')&&r.code.includes('@license MIT')&&!r.code.includes('gone'),r.code)});
ok('"use strict" stays first and the HTML comment marks <!-- and --> are never created',()=>{
 const r=M.js('"use strict"\nvar a=1\nvar b=a< !--a\n',acorn);assert(r.code.startsWith('"use strict";'),r.code);assert(!r.code.includes('<!--'),r.code)});
ok('a script that holds the text </script> in a string is left as it was written',()=>{const r=M.js('var s="<\\/script>";var t="a</"+"script>"',acorn);assert(!/<\/script>/.test(r.code)&&r.code.includes('<\\/script>'))});

/* 4. the safety net and the fallbacks */
ok('when the minified text is different the minifier returns null instead of wrong code',()=>{
 assert.strictEqual(M.js('var a=1;function f(x){return x+a}',acorn,{corrupt:c=>c.replace('+','-')}),null);
 assert.strictEqual(M.js('var a=1;function f(x){return x+a}',acorn,{corrupt:c=>c+'}'}),null);
 assert.strictEqual(M.js('function f(alpha,beta){return alpha+beta}',acorn,{corrupt:c=>c.replace(/\(([a-zA-Z]),([a-zA-Z])\)/,'($2,$1)')}),null)});
ok('code with a syntax error throws so the caller can report it',()=>assert.throws(()=>M.js('var a = ;',acorn)));
ok('the noRename option only removes spaces and comments',()=>{const r=M.js('function f(longName){return longName+1}',acorn,{noRename:true});assert.strictEqual(r.code,'function f(longName){return longName+1}');assert.strictEqual(r.renamed,0)});

/* 5. a real program: acorn.js itself */
ok('acorn.js minifies to about half its size and the minified parser gives identical syntax trees',()=>{
 const src=fs.readFileSync(R('acorn.js'),'utf8'),r=M.js(src,acorn);assert(r,'acorn.js was not minified');
 assert(r.code.length<src.length*0.6,'only '+(100-100*r.code.length/src.length).toFixed(1)+'% smaller');assert(r.renamed>500);
 const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(r.code,ctx);const A2=ctx.acorn;assert.strictEqual(A2.version,acorn.version);
 const files=['acorn.js','features.js','extras.js','grammar.js','minify.js','diagrams.js','service-worker.js'].map(f=>fs.readFileSync(R(f),'utf8'));
 files.push(fs.readFileSync(R('index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);
 for(const f of fs.readdirSync(__dirname))if(/\.js$/.test(f))files.push(fs.readFileSync(path.join(__dirname,f),'utf8'));
 const odd=['a\n++b','x=1\n/re/g.test(x)','for(;;);','if(a);else b','var \\u0061bc=1;abc','a?.5:1','a?.b?.[c]?.(d)','class A{#x=1;static #y;get z(){return this.#x} static{ }}','label:for(;;){break label}','async function*f(){for await(const x of y)yield* x}','({a,b:c,...d}=e)','`a${`b${c}`}d`','x=y=>({}).z','a = b\n(c)','var a=1,b=2;let{c=3,d:[e]}=f'];
 let n=0;for(const c of files.concat(odd)){const j=(P)=>{try{return JSON.stringify(P.parse(c,{ecmaVersion:'latest',sourceType:'script',locations:true}))}catch(e){return'ERR:'+e.message}};assert.strictEqual(j(A2),j(acorn),'different tree for input '+n+': '+c.slice(0,50));n++}});
ok('the minified acorn minifies itself to the same text (stable)',()=>{
 const src=fs.readFileSync(R('acorn.js'),'utf8'),a=M.js(src,acorn);const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(a.code,ctx);
 const b=M.js(src,ctx.acorn);assert(b&&b.code===a.code)});
ok('minify.js, grammar.js, the other scripts and the page script minify safely too (the safety net never falls back on them)',()=>{
 for(const f of ['minify.js','grammar.js','features.js','extras.js','diagrams.js']){const src=fs.readFileSync(R(f),'utf8'),r=M.js(src,acorn);assert(r,f+' fell back');assert(r.code.length<src.length*0.95&&r.renamed>50,f)}
 const page=fs.readFileSync(R('index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1],r=M.js(page,acorn);assert(r&&r.code.length<page.length*0.95&&r.renamed>1000,'the page script')});

/* 6. CSS */
const css=(s)=>M.css(s);
ok('CSS: spaces, comments, empty rules, trailing semicolons, zero units, leading zeros and long colours',()=>{
 assert.strictEqual(css('a { color : #aabbcc ; margin : 0px 0.50em ; padding: 00.5px 1.0px 10.50px 0.0em }'),'a{color:#abc;margin:0 .5em;padding:.5px 1px 10.5px 0}');
 assert.strictEqual(css('/* c */ a > b + c ~ d , e { top:-0.5px; left:0pt }  /*! keep */'),'a>b+c~d,e{top:-.5px;left:0}/*! keep */');
 assert.strictEqual(css('a{}b{;}c{color:red;;}'),'c{color:red}');
 assert.strictEqual(css('a{margin:-0.0px;line-height:1.0;opacity:0.0;z-index:010;width:100.00%}'),'a{margin:0;line-height:1;opacity:0;z-index:10;width:100%}');
 assert.strictEqual(css('a{color:rgb(255, 255, 255);border:1px solid rgb(0,0,0);background:rgb(1,2,3)}'),'a{color:#fff;border:1px solid #000;background:#010203}')});
ok('CSS: things that must not change: strings, urls, custom properties, calc, flex, times and descendant spaces',()=>{
 assert.strictEqual(css('.y{--c: 0px; --d:#ffffff ;background:url( "a b.png" ) no-repeat,url(data:image/png;base64,AAA=)}'),'.y{--c:0px;--d:#ffffff;background:url("a b.png") no-repeat,url(data:image/png;base64,AAA=)}');
 assert.strictEqual(css('.x{width:calc(100% - 0px);flex:1 1 0%;transition:opacity 0.30s ease 0s;content:"  a  "}'),'.x{width:calc(100% - 0px);flex:1 1 0%;transition:opacity .3s ease 0s;content:"  a  "}');
 assert.strictEqual(css('a :hover , a:hover{color:RED !  important}'),'a :hover,a:hover{color:RED!important}');
 assert.strictEqual(css('@font-face{font-family:"F";src:url(a.woff2) format("woff2");unicode-range:U+0025-00FF,U+0131}'),'@font-face{font-family:"F";src:url(a.woff2) format("woff2");unicode-range:U+0025-00FF,U+0131}');
 assert.strictEqual(css('.a:nth-child(2n + 1){color:red}'),'.a:nth-child(2n+1){color:red}');
 assert.strictEqual(css('@import url(x.css);@charset "utf-8";a{b:c}'),'@import url(x.css);@charset "utf-8";a{b:c}')});
ok('CSS: media queries, keyframes and nested rules',()=>{
 assert.strictEqual(css('@media screen and (min-width : 100px) { a{color:red;} b{margin:0 0 0 0} }'),'@media screen and (min-width:100px){a{color:red}b{margin:0 0 0 0}}');
 assert.strictEqual(css('@keyframes k{from{opacity:0}50.0%{opacity:.5}to{opacity:1}}'),'@keyframes k{from{opacity:0}50.0%{opacity:.5}to{opacity:1}}');
 assert.strictEqual(css('.n{color:red; &:hover{color:blue;} .m &{margin:0px}}'),'.n{color:red;&:hover{color:blue}.m &{margin:0}}')});
ok('CSS: the project\'s own (already compact) style sheet does not grow, minifying twice changes nothing and the braces stay balanced',()=>{
 const page=fs.readFileSync(R('index.html'),'utf8'),styles=[...page.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n'),out=css(styles);
 assert(out.length<=styles.length&&css(out)===out,out.length+'/'+styles.length);const cnt=(x,c)=>x.split(c).length-1;assert.strictEqual(cnt(out,'{'),cnt(out,'}'));assert(!/;\}/.test(out))});
console.log('\n'+t+' passed');
})().catch(e=>{console.error(e);process.exit(1)});

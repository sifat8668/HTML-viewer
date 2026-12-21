/* Run with: node tests/js-breadcrumbs-and-math.js   (needs jsdom: npm i jsdom)
   Checks the JavaScript breadcrumbs and the wider \not support in maths. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const {JSDOM}=require('jsdom');const w=new JSDOM().window;global.DOMParser=w.DOMParser;global.XMLSerializer=w.XMLSerializer;
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),sl=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const MD=eval(sl('const MD=(()=>{','/*exp*/')+';MD');
const ex=fs.readFileSync(path.join(__dirname,'..','extras.js'),'utf8'),a=ex.indexOf('/*js-crumbs*/'),b=ex.indexOf('/*end-js-crumbs*/');
assert(a>0&&b>a,'breadcrumb code not found');
const acorn=require('../acorn.js');
const jsPath=new Function('window','acorn','make','document','soon',ex.slice(a,b)+';return jsPath')({acorn},acorn,()=>{},{head:{append(){}}},()=>{});
let t=0;const ok=(n,f)=>{f();t++;console.log('pass  '+n)};
const src=`class Shop {\n  add(item) {\n    return item;\n  }\n}\nfunction run() {\n  const go = () => {\n    helper();\n  };\n}\nconst obj = { size() { return 1; } };\napp.start = function () { return 2; };\nconst Box = class { open() { return 3; } };\n`;
const at=s=>jsPath(src,src.indexOf(s)+2);
ok('breadcrumb: class and method',()=>assert.strictEqual(at('return item'),'Shop › add()'));
ok('breadcrumb: function and arrow function inside it',()=>assert.strictEqual(at('helper'),'run() › go()'));
ok('breadcrumb: method in an object',()=>assert.strictEqual(at('return 1'),'size()'));
ok('breadcrumb: assigned function',()=>assert.strictEqual(at('return 2'),'app.start()'));
ok('breadcrumb: class expression',()=>assert.strictEqual(at('return 3'),'Box › open()'));
ok('breadcrumb: empty outside any function',()=>assert.strictEqual(jsPath(src,0),''));
ok('breadcrumb: code with a syntax error shows nothing',()=>assert.strictEqual(jsPath('function a( {',5),''));
ok('breadcrumb: sloppy-mode code still works',()=>assert.strictEqual(jsPath('function f(){ with(x){ y } }',20),'f()'));
const R=(tex)=>MD.render('$'+tex+'$');
for(const[rel,ch]of[['=','≠'],['\\in','∉'],['\\subset','⊄'],['\\supset','⊅'],['\\equiv','≢'],['<','≮'],['>','≯'],['\\leq','≰'],['\\geq','≱'],['\\sim','≁'],['\\approx','≉'],['\\cong','≇'],['\\exists','∄'],['\\mid','∤']])
 ok('maths: \\not'+rel+' gives '+ch,()=>assert(R('a\\not'+rel+' b').includes(ch)));
ok('maths: \\not before an unsupported symbol explains what works',()=>assert(R('\\not\\alpha').includes('works before')));
console.log('\n'+t+' passed');

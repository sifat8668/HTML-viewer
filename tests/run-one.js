// Runs ONE browser test module on its own (quick): node run-one.js browser-tests-final.js
// Same set-up as browser-tests.js: a copy of the site is served on http://localhost:8123 and Chrome is started.
const AXE=(()=>{try{return require.resolve('axe-core/axe.min.js')}catch(e){return null}})();
const puppeteer=require('puppeteer-core'),fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const SITE=path.join(os.tmpdir(),'hv-test-site-one'),TMP=os.tmpdir(),ROOT=path.resolve(__dirname,'..'),URL='http://localhost:8124/',sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.rmSync(SITE,{recursive:true,force:true});fs.cpSync(ROOT,SITE,{recursive:true,filter:s=>!/node_modules|[\\/]tests([\\/]|$)|[\\/]\.git/.test(s)});
const srv=spawn('python3',['-m','http.server','8124','--directory',SITE],{stdio:'ignore'});
const R=[];const T=async(n,f)=>{try{const x=await Promise.race([f(),sleep(40000).then(()=>{throw new Error('timeout')})]);const ok=x===undefined||x===true;const sk=typeof x==='string'&&x.indexOf('SKIPPED')===0;R.push([n,ok||sk,sk]);console.log((sk?'SKIP ':ok?'PASS ':'FAIL ')+n+(ok||sk?'':' :: '+JSON.stringify(x).slice(0,400)))}catch(e){R.push([n,false]);console.log('FAIL '+n+' :: ERROR '+String(e.message).slice(0,300))}};
let browser;
async function boot(opts={}){const ctx=await browser.createBrowserContext(),page=await ctx.newPage();page._errs=[];
 page.on('pageerror',e=>page._errs.push(String(e.message).slice(0,140)));page.on('console',m=>{if(m.type()==='error')page._errs.push('console: '+m.text().slice(0,140))});page.on('dialog',d=>d.accept().catch(()=>{}));
 await page.setViewport(opts.vp||{width:1000,height:800});await page.goto(opts.url||URL,{waitUntil:'load'});await sleep(500);return page}
const val=p=>p.$eval('#ta',e=>e.value),setText=(p,t)=>p.evaluate(t=>{put(t)},t),press=async(p,...k)=>{for(const x of k)await p.keyboard.press(x)};
const frameOf=async p=>{const h=await p.$('#pf');return h.contentFrame()};
const dlgText=p=>p.evaluate(()=>[...document.querySelectorAll('.ov .bx')].map(x=>x.innerText).join('|'));
(async()=>{await sleep(700);
 const chromium=(()=>{try{return require('@sparticuz/chromium')}catch(e){return null}})();
 browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||await (chromium.default||chromium).executablePath(),headless:'shell',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 await require('./'+(process.argv[2]||'browser-tests-final.js'))({AXE,boot,T,sleep,val,setText,press,frameOf,dlgText,URL,fs,path,TMP});
 await browser.close();srv.kill();const f=R.filter(x=>!x[1]);console.log('\n'+(R.length-f.length)+' passed, '+f.length+' failed');process.exit(f.length?1:0)})().catch(e=>{console.log('HARNESS ERROR',e.stack);srv.kill();process.exit(2)});

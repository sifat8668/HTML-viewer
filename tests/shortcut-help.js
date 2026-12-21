/* Run with: node tests/shortcut-help.js
   Keeps the in-app "Keyboard shortcuts" window and the README shortcut table in step. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),readme=fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
const m=/function shortcutsDialog\(\)\{\s*const rows=(\[\[[\s\S]*?\]\]);/.exec(html);assert(m,'shortcut list not found in index.html');
const rows=eval(m[1]),norm=s=>s.replace(/\s+or\s+/g,' / ').trim();
const sec=readme.split('## Keyboard shortcuts')[1].split(/\n## /)[0];
const rd=[...sec.matchAll(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/gm)].map(r=>[r[1],norm(r[2])]).filter(r=>r[0]!=='Action'&&!/^-+$/.test(r[0]));
const app=new Set(rows.map(r=>norm(r[1]))),doc=new Set(rd.map(r=>r[1]));
let t=0;const ok=(n,f)=>{f();t++;console.log('pass  '+n)};
ok('every shortcut in the app is in the README table',()=>{for(const c of app)assert(doc.has(c),'missing in README: '+c)});
ok('every shortcut in the README table is in the app',()=>{for(const c of doc)assert(app.has(c),'missing in the app: '+c)});
ok('all the keys the editor handles are listed',()=>{for(const c of['Ctrl+Enter','Ctrl+S','Ctrl+F / Ctrl+H','Ctrl+G','Alt+Shift+C','Alt+Shift+F','Alt+Shift+M','Alt+Shift+I','Alt+Shift+R','Alt+Shift+P','Alt+Shift+K','Alt+Shift+Z','Ctrl+Shift+F','Ctrl+Space','Ctrl+/','Ctrl+D','Ctrl+B / Ctrl+I / Ctrl+K','Alt+Up / Alt+Down'])assert(app.has(c),c)});
ok('no shortcut is listed twice',()=>assert.strictEqual(app.size,rows.length));
ok('the README mentions custom shortcuts',()=>assert(/Custom shortcuts/.test(sec)));
ok('the app window mentions custom shortcuts',()=>assert(html.includes('Add your own with Custom shortcuts')));
console.log('\n'+t+' passed');

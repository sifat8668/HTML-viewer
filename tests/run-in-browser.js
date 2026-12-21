// Runs one of the Node-style test files inside real headless Chromium instead of Node + jsdom.
// Use it when jsdom is not installed:   node run-in-browser.js markdown-security-and-limits.js
// It needs only puppeteer-core (and CHROME_PATH, or @sparticuz/chromium). Files the test writes
// (export-files.js) are saved to the folder printed at the end, so validate-exports.py can read them.
const fs = require('fs'), path = require('path'), os = require('os'), puppeteer = require('puppeteer-core');
const ROOT = path.resolve(__dirname, '..');
const name = process.argv[2];
if (!name) { console.log('usage: node run-in-browser.js <test file in tests/> [fixtures folder]'); process.exit(2); }
const FX = process.argv[3] || path.join(os.tmpdir(), 'hv-fixtures');
const TEXT = /\.(js|html|md|json|txt|css|py|svg|xml)$/i;
const files = {};
(function walk(dir, base) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (/^(node_modules|\.git)$/.test(e.name)) continue;
    const p = path.join(dir, e.name), v = base + '/' + e.name;
    if (e.isDirectory()) walk(p, v);
    else files[v] = TEXT.test(e.name) ? { t: 'text', v: fs.readFileSync(p, 'utf8') } : { t: 'bin', v: fs.readFileSync(p).toString('base64') };
  }
})(ROOT, '/hv');
// fixtures made by make-fixtures.py appear under /tmp/hv-fixtures in the page
if (fs.existsSync(FX)) for (const f of fs.readdirSync(FX)) files['/tmp/hv-fixtures/' + f] = { t: 'bin', v: fs.readFileSync(path.join(FX, f)).toString('base64') };

(async () => {
  const exe = process.env.CHROME_PATH || await (require('@sparticuz/chromium').default || require('@sparticuz/chromium')).executablePath();
  const browser = await puppeteer.launch({ executablePath: exe, headless: 'shell', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.goto('about:blank');
  const result = await page.evaluate(async (files, testPath, argv) => {
    const out = [], writes = [];
    const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s) };
    const norm = p => { const a = []; for (const s of String(p).split('/')) { if (!s || s === '.') continue; if (s === '..') a.pop(); else a.push(s) } return '/' + a.join('/') };
    const path = { join: (...a) => norm(a.join('/')), resolve: (...a) => { let r = ''; for (const x of a) r = x[0] === '/' ? x : r + '/' + x; return norm(r) }, dirname: p => norm(p).replace(/\/[^/]*$/, '') || '/', basename: p => norm(p).split('/').pop(), sep: '/' };
    const fsx = {
      readFileSync(p, enc) { const f = files[norm(p)]; if (!f) throw Object.assign(new Error('ENOENT: ' + p), { code: 'ENOENT' }); if (f.t === 'text') return enc ? f.v : new TextEncoder().encode(f.v); const b = bytes(f.v); return enc ? new TextDecoder().decode(b) : b },
      existsSync: p => !!files[norm(p)],
      writeFileSync(p, d) { writes.push([String(p), d instanceof Uint8Array ? b64(d) : btoa(unescape(encodeURIComponent(String(d))))]) },
      mkdirSync() { }, readdirSync: p => Object.keys(files).filter(k => k.startsWith(norm(p) + '/')).map(k => k.slice(norm(p).length + 1).split('/')[0])
    };
    const fail = (m) => { throw new Error('assertion failed' + (m ? ': ' + m : '')) };
    const deq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const assert = Object.assign((v, m) => { if (!v) fail(m) }, {
      ok: (v, m) => { if (!v) fail(m) }, equal: (a, b, m) => { if (a != b) fail(m || a + ' != ' + b) }, strictEqual: (a, b, m) => { if (a !== b) fail(m || JSON.stringify(a) + ' !== ' + JSON.stringify(b)) },
      notStrictEqual: (a, b, m) => { if (a === b) fail(m) }, deepStrictEqual: (a, b, m) => { if (!deq(a, b)) fail(m || JSON.stringify(a) + ' vs ' + JSON.stringify(b)) }, deepEqual: (a, b, m) => { if (!deq(a, b)) fail(m) },
      throws: (f, m) => { try { f() } catch (e) { return } fail(m || 'did not throw') }
    });
    class JSDOM { constructor(h) { const d = new DOMParser().parseFromString(h || '<!DOCTYPE html><html><body></body></html>', 'text/html'); this.window = { document: d, DOMParser, XMLSerializer, Node, Element, HTMLElement } } }
    const cache = {};
    const AsyncFn = Object.getPrototypeOf(async function () { }).constructor;
    const makeRequire = dir => name => {
      if (name === 'fs') return fsx; if (name === 'path') return path; if (name === 'os') return { tmpdir: () => '/tmp' }; if (name === 'assert') return assert; if (name === 'jsdom') return { JSDOM };
      if (name[0] === '.') { const p = path.resolve(dir, name); if (cache[p]) return cache[p].exports; const m = { exports: {} }; cache[p] = m; new Function('module', 'exports', 'require', fsx.readFileSync(p, 'utf8'))(m, m.exports, makeRequire(path.dirname(p))); return m.exports }
      throw new Error('module not available in the browser runner: ' + name)
    };
    const log = (...a) => out.push(a.map(x => typeof x === 'string' ? x : (() => { try { return JSON.stringify(x) } catch (e) { return String(x) } })()).join(' '));
    const fakeConsole = { log, error: log, warn: log, info: log };
    const process = { argv: ['node', testPath, argv[0]], env: {}, exit(c) { out.push('[exit ' + c + ']') }, exitCode: 0 };
    const mod = { exports: {} };
    const src = fsx.readFileSync(testPath, 'utf8');
    window.global = window;
    const fn = new AsyncFn('require', 'module', 'exports', '__dirname', '__filename', 'process', 'console', 'Buffer', src);
    const Buffer = { from: x => x instanceof ArrayBuffer ? new Uint8Array(x) : x instanceof Uint8Array ? x : new TextEncoder().encode(String(x)) };
    const finished = () => out.some(l => /^(passed \d+ failed|\d+ passed|generated;|ERR|\[exit)/m.test(l));
    const t0 = Date.now();
    try { await fn(makeRequire(path.dirname(testPath)), mod, mod.exports, path.dirname(testPath), testPath, process, fakeConsole, Buffer) } catch (e) { out.push('ERR ' + (e && e.stack || e)) }
    while (!finished() && Date.now() - t0 < 170000) await new Promise(r => setTimeout(r, 250));
    return { out, writes };
  }, files, '/hv/tests/' + name, [FX]);
  console.log(result.out.join('\n'));
  if (result.writes.length) {
    const dir = path.join(os.tmpdir(), 'hv-export-test'); fs.mkdirSync(dir, { recursive: true });
    for (const [p, b] of result.writes) { const f = path.join(dir, path.basename(p)); fs.writeFileSync(f, Buffer.from(b, 'base64')) }
    console.log('[runner] ' + result.writes.length + ' file(s) saved in ' + dir);
  }
  await browser.close();
  const text = result.out.join('\n'), m = text.match(/failed (\d+)/);
  process.exit(/\bERR\b/.test(text) || (m && +m[1] > 0) ? 1 : 0);
})().catch(e => { console.log('RUNNER ERROR', e.message); process.exit(1) });

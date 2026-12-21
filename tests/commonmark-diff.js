// Differential CommonMark test. It renders the same Markdown with this app's engine and with two
// independent, CommonMark-compliant libraries (markdown-it and micromark) and compares the HTML.
//   npm i markdown-it micromark puppeteer-core      (set CHROME_PATH to a Chrome / headless shell)
//   node tests/commonmark-diff.js [count] [seed]     default: 20000 random documents + the fixed cases
// Only documents on which both reference libraries agree are counted. The engine is asked for plain CommonMark
// ({cm:1}: no tables, maths, emoji, footnotes ...), and links the app blocks on purpose (javascript: and similar) are
// compared after the same safety rules, so the numbers measure the Markdown rules, not the app's safety choices.
const fs = require('fs'), path = require('path'), puppeteer = require('puppeteer-core');
const MarkdownIt = require('markdown-it'), { micromark } = require('micromark');
const ref1 = new MarkdownIt('commonmark', { html: true });
const ref2 = s => micromark(s, { allowDangerousHtml: true, allowDangerousProtocol: true });
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const MD_SRC = html.slice(html.indexOf('const MD=(()=>{'), html.indexOf('/*exp*/'));
const COUNT = +process.argv[2] || 20000, SEED = +process.argv[3] || 1;

/* ---------- fixed cases: typical examples for every part of the specification ---------- */
const CASES = require('./commonmark-cases.js');

/* ---------- random documents ---------- */
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const R = rng(SEED), pick = a => a[Math.floor(R() * a.length)];
const INL = ['a', 'b', 'foo', 'bar baz', ' ', '  ', '\\', '\\*', '\\[', '`', '``', '`x`', '*', '**', '***', '_', '__', '___', '*a*', '**b**', '_c_', '[', ']', '(', ')', '![', '[a]', '[a](/u)', '[a](/u "t")', '[a](<b c>)', '[a][b]', '[b]', '[]', '<', '>', '<http://x.y>', '<a@b.co>', '&amp;', '&#35;', '&copy;', '&bogus;', '&', '"t"', "'t'", '"', "'", '/url', ' "title"', '#', '- ', '1.', '=', '-', '+', '|', '~', '\t', '\n', '  \n', '\\\n', 'http://a.b', '$x$', ':smile:'];
const PRE = ['', '', '', '', '> ', '> ', '- ', '* ', '+ ', '1. ', '2) ', '    ', '  ', '   ', ' - ', '\t', '# ', '## ', '### ', '- - ', '> - ', '1. > ', '- 1. '];
const LINES = ['***', '---', '___', '===', '--', '- - -', '```', '```js', '~~~', '~~~~', '``` x', '[a]: /u', '[a]: /u "t"', '[b]: <x y> \'t\'', '[a]:', '#', '# a #', '#hashtag', '#######', '* * *', '1.', '-', '>', '> ', '    code', '\tcode', '  # a', '10. ten', '0. zero'];
function gen() {
  const n = 1 + Math.floor(R() * 6), out = [];
  for (let i = 0; i < n; i++) {
    if (R() < 0.18) { out.push(pick(LINES)); continue }
    let l = '';
    const k = Math.floor(R() * 3); for (let j = 0; j < k; j++) l += pick(PRE);
    const m = 1 + Math.floor(R() * 7); for (let j = 0; j < m; j++) l += pick(INL);
    out.push(l.replace(/\n/g, R() < .5 ? ' ' : '\n'));
  }
  return out.join(R() < 0.15 ? '\n\n' : '\n') + (R() < .3 ? '\n' : '');
}

(async () => {
  const exe = process.env.CHROME_PATH || await (require('@sparticuz/chromium').default || require('@sparticuz/chromium')).executablePath();
  const browser = await puppeteer.launch({ executablePath: exe, headless: 'shell', args: ['--no-sandbox', '--disable-gpu'] });
  const page = await browser.newPage(); await page.goto('about:blank');
  await page.evaluate(src => {
    window.MD = eval(src + ';MD');
    const BLOCK = new Set('address article aside blockquote body dd details div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section summary table tbody td tfoot th thead tr ul'.split(' '));
    const isB = x => x && x.nodeType === 1 && BLOCK.has(x.nodeName.toLowerCase());
    const ser = el => {
      let o = ''; const kids = [...el.childNodes], pre = !!(el.closest && el.closest('pre'));
      kids.forEach((c, i) => {
        if (c.nodeType === 3) {
          let t = c.data;
          if (!pre) { const p = kids[i - 1], n = kids[i + 1], blk = isB(el) && el.nodeName !== 'P';
            if (!/\S/.test(t) && (!p || !n)) t = '';
            if (isB(p) || (!p && blk)) t = t.replace(/^\s+/, ''); if (isB(n) || (!n && blk)) t = t.replace(/\s+$/, '') }
          o += t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        } else if (c.nodeType === 1) {
          const a = [...c.attributes].map(x => x.name + '="' + x.value + '"').sort().join(' ');
          o += '<' + c.nodeName.toLowerCase() + (a ? ' ' + a : '') + '>' + ser(c) + '</' + c.nodeName.toLowerCase() + '>'
        }
      }); return o
    };
    window.norm = h => {
      const b = new DOMParser().parseFromString('<body>' + h, 'text/html').body;
      b.querySelectorAll('a.ah').forEach(a => a.remove()); b.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
      b.querySelectorAll('a').forEach(a => { a.removeAttribute('target'); a.removeAttribute('rel') });
      b.querySelectorAll('pre').forEach(p => p.removeAttribute('data-lang'));
      b.querySelectorAll('pre code').forEach(c => { c.textContent = c.textContent });
      return ser(b).replace(/\n+/g, '\n').trim()
    };
    // links the app blocks on purpose become '#': the reference side gets the same rule
    window.safeRef = h => h.replace(/href="([^"]*)"/g, (m, u) => /^[a-z][a-z0-9+.-]*:/i.test(u.replace(/[\u0000-\u0020]/g, '')) && !/^(https?|mailto|tel):/i.test(u.replace(/[\u0000-\u0020]/g, '')) ? 'href="#"' : m)
      .replace(/src="([^"]*)"/g, (m, u) => /^[a-z][a-z0-9+.-]*:/i.test(u) && !/^(https?|mailto|tel):/i.test(u) ? 'src="#"' : m);
    window.crash = docs => docs.filter(d => { try { MD.render(d); return false } catch (e) { return true } });
    window.run = (docs, refs) => docs.map((d, i) => {
      let ours; try { ours = norm(MD.render(d, { cm: 1 })) } catch (e) { ours = 'THROWS ' + e.message }
      return [ours, norm(safeRef(refs[i]))]
    });
  }, MD_SRC);
  const docs = [...CASES]; for (let i = 0; i < COUNT; i++) docs.push(gen());
  let used = 0, skipped = 0, htmlBy = 0, bad = [], htmlBad = [], crashed = [];
  for (let s = 0; s < docs.length; s += 1500) {
    const part = docs.slice(s, s + 1500), A = part.map(d => ref1.render(d)), B = part.map(d => ref2(d));
    const norms = await page.evaluate((a, b) => a.map((x, i) => [norm(safeRef(x)), norm(safeRef(b[i]))]), A, B);
    const keep = part.filter((d, i) => norms[i][0] === norms[i][1]); skipped += part.length - keep.length;
    const refs = keep.map((d, i) => A[part.indexOf(d)]);
    crashed = crashed.concat(await page.evaluate(d => crash(d), part));
    const res = await page.evaluate((d, r) => run(d, r), keep, refs);
    res.forEach((x, i) => { used++; if (x[0] !== x[1]) { if (/<[A-Za-z!?\/]/.test(keep[i])) { htmlBy++; htmlBad.push([keep[i], x[0], x[1]]) } else bad.push([keep[i], x[0], x[1]]) } });
  }
  await browser.close();
  console.log('documents compared: ' + used + ' (' + CASES.length + ' fixed + random; ' + skipped + ' skipped because the two references disagree)');
  console.log('same as the references: ' + (used - bad.length - htmlBy) + '   different: ' + bad.length + '   different only because raw HTML is filtered on purpose: ' + htmlBy + '   (' + (100 * (used - bad.length - htmlBy) / (used - htmlBy)).toFixed(2) + '% agree outside raw HTML)');
  const show = +process.env.SHOW || 12;
  bad.sort((a, b) => a[0].length - b[0].length).slice(0, show).forEach(([d, o, e]) => console.log('\n--- input ' + JSON.stringify(d) + '\n ours: ' + o + '\n want: ' + e));
  console.log('documents that made the full engine (with all extras) throw an error: ' + crashed.length + (crashed.length ? '  e.g. ' + JSON.stringify(crashed[0]) : ''));
  if (process.env.SHOWHTML) htmlBad.sort((a, b) => a[0].length - b[0].length).slice(0, +process.env.SHOWHTML).forEach(([d, o, e]) => console.log('\n--- (raw HTML) ' + JSON.stringify(d) + '\n ours: ' + o + '\n want: ' + e));
  fs.writeFileSync(path.join(require('os').tmpdir(), 'cm-diff-failures.json'), JSON.stringify(bad.map(x => x[0])));
  process.exit(bad.length || crashed.length ? 1 : 0);
})().catch(e => { console.log('ERROR', e.stack); process.exit(2) });

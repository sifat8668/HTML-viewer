/* HTML Viewer: minifier with scope analysis (loaded only when you press Minify).
   JavaScript: parses with acorn.js, adds the semicolons that automatic semicolon insertion would have supplied, removes all
   whitespace and comments, and renames LOCAL variables and parameters to the shortest names that cannot clash.
   Nothing is renamed that code outside could see (globals, properties, exports, classes, function names), and nothing at all
   in a function that contains eval or with. Safety net: the minified text is parsed again and both syntax trees, with every
   variable replaced by its binding number, must be identical. If not, js() returns null and the caller keeps the safe minifier.
   CSS: comments and spaces, trailing semicolons, zero units, leading zeros and long hex colours - only changes that the
   browser's own CSS parser reads exactly the same way (the page checks that with the browser).
   HVMin.js(src, acorn) -> {code, renamed, semicolons} | null      HVMin.css(src) -> string */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HVMin = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RESERVED = ('break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static implements interface package private protected public await async of arguments eval undefined NaN Infinity as get set from').split(' ');
  var RES = Object.create(null); RESERVED.forEach(function (w) { RES[w] = 1; });

  /* ---------- short names: a b c ... z A ... Z _ $ aa ab ... ---------- */
  var NAMES = (function () {
    var first = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$', rest = first + '0123456789', out = [], i, j, k;
    for (i = 0; i < first.length; i++) out.push(first[i]);
    for (i = 0; i < first.length; i++) for (j = 0; j < rest.length; j++) { var n2 = first[i] + rest[j]; if (!RES[n2]) out.push(n2); }
    for (i = 0; i < first.length && out.length < 60000; i++) for (j = 0; j < rest.length; j++) for (k = 0; k < rest.length; k++) { var n3 = first[i] + rest[j] + rest[k]; if (!RES[n3]) out.push(n3); }
    return out;
  })();

  /* ---------- 1. scope analysis ---------- */
  function Scope(kind, parent, node) {
    this.kind = kind; this.parent = parent; this.node = node; this.names = new Map(); this.uses = new Set(); this.free = new Set();
    this.reserved = new Set(); this.unsafeUp = false; this.unsafeSelf = false; this.simple = true;
    this.fn = (kind === 'function' || kind === 'program') ? this : parent.fn;
    this.index = 0;
  }
  function Binding(name, scope, kind, order) {
    this.name = name; this.scope = scope; this.kind = kind; this.refs = []; this.pinned = false; this.final = name; this.avoid = new Set(); this.id = order;
  }

  function analyze(ast) {
    var A = { scopes: [], bindings: [], role: new Map(), short: new Set(), refs: [], withDepth: 0, hasEval: false };
    function mkScope(kind, parent, node) { var s = new Scope(kind, parent, node); s.index = A.scopes.length; A.scopes.push(s); return s; }
    var program = mkScope('program', null, ast);

    function declare(scope, name, kind, node) {
      var b = scope.names.get(name);
      if (b) {
        if ((kind === 'var' || kind === 'function') && b.kind === 'param' && !scope.simple) scope.unsafeSelf = true;
        if (kind === 'function' || kind === 'class') b.kind = b.kind === 'param' ? 'param' : kind;
        return b;
      }
      b = new Binding(name, scope, kind, A.bindings.length); scope.names.set(name, b); A.bindings.push(b); return b;
    }
    function bind(idNode, scope, kind, declScope, pin) {
      var b = declare(declScope, idNode.name, kind, idNode);
      if (pin) b.pinned = true;
      A.role.set(idNode, b); b.refs.push(idNode); return b;
    }
    function ref(idNode, scope) { A.refs.push({ node: idNode, scope: scope, inWith: A.withDepth > 0 }); }
    function markUnsafe(scope) { for (var s = scope; s; s = s.parent) s.unsafeUp = true; }

    /* a binding pattern (declaration or parameter) */
    function pat(p, scope, kind, declScope, pin) {
      if (!p) return;
      switch (p.type) {
        case 'Identifier': bind(p, scope, kind, declScope, pin); break;
        case 'ObjectPattern':
          p.properties.forEach(function (pr) {
            if (pr.type === 'RestElement') pat(pr.argument, scope, kind, declScope, pin);
            else { if (pr.computed) expr(pr.key, scope); if (pr.shorthand) A.short.add((pr.value.type === 'AssignmentPattern' ? pr.value.left : pr.value).start); pat(pr.value, scope, kind, declScope, pin); }
          }); break;
        case 'ArrayPattern': p.elements.forEach(function (e) { pat(e, scope, kind, declScope, pin); }); break;
        case 'RestElement': pat(p.argument, scope, kind, declScope, pin); break;
        case 'AssignmentPattern': pat(p.left, scope, kind, declScope, pin); expr(p.right, scope); break;
        default: expr(p, scope);
      }
    }
    /* the left side of an assignment or a for-in/of: references, not declarations */
    function target(p, scope) {
      if (!p) return;
      switch (p.type) {
        case 'Identifier': ref(p, scope); break;
        case 'MemberExpression': expr(p, scope); break;
        case 'ObjectPattern':
          p.properties.forEach(function (pr) {
            if (pr.type === 'RestElement') target(pr.argument, scope);
            else { if (pr.computed) expr(pr.key, scope); if (pr.shorthand) A.short.add((pr.value.type === 'AssignmentPattern' ? pr.value.left : pr.value).start); target(pr.value, scope); }
          }); break;
        case 'ArrayPattern': p.elements.forEach(function (e) { target(e, scope); }); break;
        case 'RestElement': target(p.argument, scope); break;
        case 'AssignmentPattern': target(p.left, scope); expr(p.right, scope); break;
        default: expr(p, scope);
      }
    }
    function fn(n, outer) {
      var sc = outer;
      if (n.type === 'FunctionExpression' && n.id) { sc = mkScope('fname', outer, n); bind(n.id, sc, 'fname', sc, true); }
      var f = mkScope('function', sc, n);
      f.simple = n.params.every(function (p) { return p.type === 'Identifier'; });
      n.params.forEach(function (p) { pat(p, f, 'param', f); });
      if (n.body.type === 'BlockStatement') n.body.body.forEach(function (s) { stmt(s, f); });
      else expr(n.body, f);
    }
    function cls(n, scope) {
      var sc = scope;
      if (n.type === 'ClassExpression' && n.id) { sc = mkScope('class', scope, n); bind(n.id, sc, 'class', sc, true); }
      if (n.superClass) expr(n.superClass, sc);
      n.body.body.forEach(function (m) {
        if (m.type === 'MethodDefinition') { if (m.computed) expr(m.key, sc); fn(m.value, sc); }
        else if (m.type === 'PropertyDefinition') { if (m.computed) expr(m.key, sc); if (m.value) { var f = mkScope('function', sc, m); expr(m.value, f); } }
        else if (m.type === 'StaticBlock') { var g = mkScope('function', sc, m); m.body.forEach(function (s) { stmt(s, g); }); }
      });
    }
    function varDecl(n, scope, forHead) {
      var declScope = n.kind === 'var' ? scope.fn : scope;
      n.declarations.forEach(function (d) { pat(d.id, scope, n.kind === 'var' ? 'var' : n.kind, declScope); if (d.init) expr(d.init, scope); });
    }
    function stmt(n, scope) {
      if (!n) return;
      switch (n.type) {
        case 'ExpressionStatement': expr(n.expression, scope); break;
        case 'VariableDeclaration': varDecl(n, scope); break;
        case 'FunctionDeclaration': {
          var top = scope.kind === 'function' || scope.kind === 'program';
          if (top) bind(n.id, scope, 'function', scope, scope.kind === 'program');
          else { bind(n.id, scope, 'blockfn', scope, true); scope.fn.reserved.add(n.id.name); }
          fn(n, scope); break;
        }
        case 'ClassDeclaration': bind(n.id, scope, 'class', scope, true); cls(n, scope); break;
        case 'BlockStatement': { var b = mkScope('block', scope, n); n.body.forEach(function (s) { stmt(s, b); }); break; }
        case 'ForStatement': { var f = mkScope('block', scope, n); if (n.init) { if (n.init.type === 'VariableDeclaration') varDecl(n.init, f); else expr(n.init, f); } if (n.test) expr(n.test, f); if (n.update) expr(n.update, f); stmt(n.body, f); break; }
        case 'ForInStatement': case 'ForOfStatement': {
          var g = mkScope('block', scope, n);
          if (n.left.type === 'VariableDeclaration') varDecl(n.left, g); else target(n.left, g);
          expr(n.right, g); stmt(n.body, g); break;
        }
        case 'WhileStatement': expr(n.test, scope); stmt(n.body, scope); break;
        case 'DoWhileStatement': stmt(n.body, scope); expr(n.test, scope); break;
        case 'IfStatement': expr(n.test, scope); stmt(n.consequent, scope); stmt(n.alternate, scope); break;
        case 'ReturnStatement': case 'ThrowStatement': if (n.argument) expr(n.argument, scope); break;
        case 'SwitchStatement': { expr(n.discriminant, scope); var sw = mkScope('block', scope, n); n.cases.forEach(function (c) { if (c.test) expr(c.test, sw); c.consequent.forEach(function (s) { stmt(s, sw); }); }); break; }
        case 'TryStatement': {
          stmt(n.block, scope);
          if (n.handler) {
            var cs = mkScope('catch', scope, n.handler);
            pat(n.handler.param, cs, 'catch', cs);
            n.handler.body.body.forEach(function (s) { stmt(s, cs); });
            /* a "var" in the catch block with the catch parameter's name is a special case: keep the names */
            cs.names.forEach(function (bd) { if (bd.kind === 'catch' && scope.fn.names.has(bd.name)) { bd.pinned = true; scope.fn.names.get(bd.name).pinned = true; } });
          }
          if (n.finalizer) stmt(n.finalizer, scope); break;
        }
        case 'LabeledStatement': stmt(n.body, scope); break;
        case 'WithStatement': markUnsafe(scope); expr(n.object, scope); A.withDepth++; stmt(n.body, scope); A.withDepth--; break;
        case 'ImportDeclaration': n.specifiers.forEach(function (sp) { bind(sp.local, scope, 'import', program, true); }); break;
        case 'ExportNamedDeclaration':
          if (n.declaration) stmt(n.declaration, scope);
          else n.specifiers.forEach(function (sp) { ref(sp.local, scope); }); break;
        case 'ExportDefaultDeclaration':
          if (/Declaration$/.test(n.declaration.type)) { if (n.declaration.id) { stmt(n.declaration, scope); } else if (n.declaration.type === 'FunctionDeclaration') fn(n.declaration, scope); else cls(n.declaration, scope); }
          else expr(n.declaration, scope); break;
        case 'BreakStatement': case 'ContinueStatement': case 'EmptyStatement': case 'DebuggerStatement': case 'ExportAllDeclaration': break;
        default: expr(n, scope);
      }
    }
    function expr(n, scope) {
      if (!n) return;
      switch (n.type) {
        case 'Identifier': ref(n, scope); break;
        case 'Literal': case 'ThisExpression': case 'Super': case 'MetaProperty': case 'PrivateIdentifier': case 'TemplateElement': break;
        case 'FunctionExpression': case 'ArrowFunctionExpression': fn(n, scope); break;
        case 'ClassExpression': cls(n, scope); break;
        case 'MemberExpression': expr(n.object, scope); if (n.computed) expr(n.property, scope); break;
        case 'CallExpression': case 'NewExpression':
          if (n.callee.type === 'Identifier' && n.callee.name === 'eval') { A.hasEval = true; markUnsafe(scope); }
          expr(n.callee, scope); n.arguments.forEach(function (a) { expr(a, scope); }); break;
        case 'AssignmentExpression': if (n.left.type === 'Identifier' || n.left.type === 'MemberExpression') expr(n.left, scope); else target(n.left, scope); expr(n.right, scope); break;
        case 'ObjectExpression':
          n.properties.forEach(function (pr) {
            if (pr.type === 'SpreadElement') expr(pr.argument, scope);
            else { if (pr.computed) expr(pr.key, scope); if (pr.shorthand) A.short.add((pr.value.type === 'AssignmentPattern' ? pr.value.left : pr.value).start); if (pr.value.type === 'FunctionExpression' && pr.method || pr.kind !== 'init') fn(pr.value, scope); else expr(pr.value, scope); }
          }); break;
        case 'ArrayExpression': n.elements.forEach(function (e) { expr(e, scope); }); break;
        case 'TemplateLiteral': n.expressions.forEach(function (e) { expr(e, scope); }); break;
        case 'TaggedTemplateExpression': expr(n.tag, scope); expr(n.quasi, scope); break;
        case 'SequenceExpression': n.expressions.forEach(function (e) { expr(e, scope); }); break;
        case 'ConditionalExpression': expr(n.test, scope); expr(n.consequent, scope); expr(n.alternate, scope); break;
        case 'BinaryExpression': case 'LogicalExpression': expr(n.left, scope); expr(n.right, scope); break;
        case 'UnaryExpression': case 'UpdateExpression': case 'SpreadElement': case 'AwaitExpression': case 'YieldExpression': case 'ChainExpression': case 'ParenthesizedExpression': if (n.argument) expr(n.argument, scope); else if (n.expression) expr(n.expression, scope); break;
        case 'ImportExpression': expr(n.source, scope); if (n.options) expr(n.options, scope); break;
        case 'ObjectPattern': case 'ArrayPattern': case 'AssignmentPattern': case 'RestElement': target(n, scope); break;
        default: throw new Error('Unknown node ' + n.type);
      }
    }
    ast.body.forEach(function (s) { stmt(s, program); });

    /* resolve every reference */
    A.refs.forEach(function (r) {
      var name = r.node.name, s = r.scope, b = null;
      for (; s; s = s.parent) { b = s.names.get(name); if (b) break; }
      if (b) {
        A.role.set(r.node, b); b.refs.push(r.node);
        for (var t = r.scope; t && t !== b.scope; t = t.parent) t.uses.add(b);
        if (r.inWith) b.pinned = true;
      } else {
        A.role.set(r.node, null);
        for (var u = r.scope; u; u = u.parent) u.free.add(name);
      }
    });
    return A;
  }

  /* ---------- 2. choose the new names ---------- */
  function mangle(A) {
    var renamed = 0;
    /* bindings that must keep their names */
    A.scopes.forEach(function (S) {
      var unsafe = S.unsafeSelf;
      if (S.unsafeUp) unsafe = true;
      S.names.forEach(function (b) {
        if (unsafe || S.kind === 'program' || S.kind === 'fname' || S.kind === 'class') b.pinned = true;
        if (b.kind === 'blockfn' || b.kind === 'class' || b.kind === 'import') b.pinned = true;
      });
    });
    /* pinned names declared inside a scope are also off limits for any outer variable used there */
    A.scopes.forEach(function (D) {
      var fixed = [];
      D.names.forEach(function (b) { if (b.pinned) fixed.push(b.name); });
      D.reserved.forEach(function (n) { fixed.push(n); });
      if (!fixed.length) return;
      D.uses.forEach(function (x) { if (!x.pinned) fixed.forEach(function (n) { x.avoid.add(n); }); });
    });
    A.scopes.forEach(function (S) {
      var todo = [];
      S.names.forEach(function (b) { if (!b.pinned) todo.push(b); });
      if (!todo.length) return;
      var forbid = new Set(S.free);
      S.uses.forEach(function (b) { forbid.add(b.final); });
      S.names.forEach(function (b) { if (b.pinned) forbid.add(b.name); });
      S.reserved.forEach(function (n) { forbid.add(n); });
      todo.sort(function (x, y) { return y.refs.length - x.refs.length || x.id - y.id; });
      todo.forEach(function (b) {
        for (var i = 0; i < NAMES.length; i++) {
          var c = NAMES[i];
          if (!forbid.has(c) && !b.avoid.has(c)) { b.final = c; forbid.add(c); if (c !== b.name) renamed++; return; }
        }
      });
    });
    return renamed;
  }

  /* ---------- 3. write the minified text ---------- */
  var STATEMENT_ENDS = { ExpressionStatement: 1, VariableDeclaration: 1, ReturnStatement: 1, BreakStatement: 1, ContinueStatement: 1, ThrowStatement: 1, DebuggerStatement: 1, DoWhileStatement: 1, PropertyDefinition: 1, ImportDeclaration: 1, ExportAllDeclaration: 1 };
  function collectEnds(src, ast) {
    var terms = new Set(), need = new Set(), count = 0;
    function mark(n) { if (src[n.end - 1] === ';') terms.add(n.end - 1); else { need.add(n.end); count++; } }
    function visit(n, parentType, key) {
      if (!n || typeof n.type !== 'string') return;
      var t = n.type;
      if (STATEMENT_ENDS[t]) {
        var inHead = t === 'VariableDeclaration' && ((parentType === 'ForStatement' && key === 'init') || ((parentType === 'ForInStatement' || parentType === 'ForOfStatement') && key === 'left'));
        if (!inHead) mark(n);
      } else if (t === 'ExportNamedDeclaration') { if (!n.declaration) mark(n); }
      else if (t === 'ExportDefaultDeclaration') { if (!/Declaration$/.test(n.declaration.type)) mark(n); }
      for (var k in n) {
        if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue;
        var v = n[k];
        if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) if (v[i] && typeof v[i].type === 'string') visit(v[i], t, k); }
        else if (v && typeof v.type === 'string') visit(v, t, k);
      }
    }
    visit(ast, '', '');
    return { terms: terms, need: need, count: count };
  }
  var WORD_END = /[\w$\u0080-\uffff]$/, WORD_START = /^[\w$#\\\u0080-\uffff]/;
  function emit(src, ast, A, acorn, mode) {
    var tt = acorn.tokTypes, E = collectEnds(src, ast), ren = new Map(), legal = [];
    A.bindings.forEach(function (b) {
      if (b.pinned || b.final === b.name) return;
      b.refs.forEach(function (n) { ren.set(n.start, { to: b.final, short: A.short.has(n.start) }); });
    });
    var toks = [], it = acorn.tokenizer(src, {
      ecmaVersion: 'latest', sourceType: mode, allowHashBang: true,
      onComment: function (block, text, s, e) { if (block && (text[0] === '!' || /@license|@preserve|@cc_on/i.test(text))) legal.push({ s: s, e: e }); }
    });
    for (var tk = it.getToken(); tk.type !== tt.eof; tk = it.getToken()) toks.push(tk);
    var out = '', prev = null, pending = false, li = 0, i;
    if (src.slice(0, 2) === '#!') { var nl = src.indexOf('\n'); out = src.slice(0, nl < 0 ? src.length : nl) + '\n'; }
    var templ = new Set([tt.template, tt.backQuote, tt.dollarBraceL, tt.invalidTemplate]);
    function flushLegal(upto) {
      while (li < legal.length && legal[li].s < upto) { out += (out && out[out.length - 1] !== '\n' ? '\n' : '') + src.slice(legal[li].s, legal[li].e) + '\n'; prev = null; li++; }
    }
    for (i = 0; i < toks.length; i++) {
      var t = toks[i];
      flushLegal(t.start);
      if (t.type === tt.semi && E.terms.has(t.start)) { pending = true; continue; }
      if (pending) { if (t.type === tt.braceR) pending = false; else { out += ';'; prev = { text: ';', type: tt.semi }; pending = false; } }
      var text = src.slice(t.start, t.end), r = ren.get(t.start);
      if (r && t.type === tt.name) text = r.short ? text + ':' + r.to : r.to;
      if (prev && !templ.has(prev.type) && !templ.has(t.type) && space(prev.text, text, out)) out += ' ';
      out += text; prev = { text: text, type: t.type };
      if (E.need.has(t.end)) pending = true;
    }
    flushLegal(src.length + 1);
    return { code: out, semicolons: E.count };
  }
  function space(a, b, out) {
    var la = a[a.length - 1], fb = b[0];
    if (WORD_END.test(a) && WORD_START.test(b)) return true;
    if ((la === '+' && fb === '+') || (la === '-' && fb === '-')) return true;
    if (la === '/' && (fb === '/' || fb === '*')) return true;
    if (a.slice(-2) === '--' && fb === '>') return true;
    if (fb === '-' && b.slice(0, 2) === '--' && out.slice(-2) === '<!') return true;
    if (/^\d+$/.test(a) && fb === '.') return true;
    return false;
  }

  /* ---------- 4. the safety net: both trees must be the same, variables compared by binding number ---------- */
  var SKIP = { type: 1, start: 1, end: 1, loc: 1, range: 1, raw: 1, shorthand: 1, sourceType: 1 };
  function canon(ast) {
    var A = analyze(ast), out = [];
    function w(n) {
      if (n === null || n === undefined) { out.push('~'); return; }
      if (Array.isArray(n)) { out.push('['); for (var i = 0; i < n.length; i++) w(n[i]); out.push(']'); return; }
      if (typeof n !== 'object') { out.push(typeof n === 'string' ? JSON.stringify(n) : String(n)); out.push(','); return; }
      if (typeof n.type !== 'string') { out.push('{'); for (var kk in n) { out.push(kk + '='); w(n[kk]); } out.push('}'); return; }
      if (n.type === 'Identifier') { var b = A.role.get(n); out.push(b ? '#' + b.id : 'n:' + n.name, ','); return; }
      if (n.type === 'Literal') { out.push('L', typeof n.value, n.regex ? n.regex.pattern + '/' + n.regex.flags : '', n.bigint || '', typeof n.value === 'number' ? (Object.is(n.value, -0) ? '-0' : String(n.value)) : String(n.value), ','); return; }
      out.push('(' + n.type);
      for (var k in n) { if (SKIP[k]) continue; out.push(k + '='); w(n[k]); }
      out.push(')');
    }
    w(ast);
    return out.join('');
  }

  /* ---------- the JavaScript minifier ---------- */
  function js(src, acorn, opt) {
    opt = opt || {};
    var mode = 'script', ast, o = { ecmaVersion: 'latest', allowHashBang: true };
    try { ast = acorn.parse(src, Object.assign({ sourceType: 'script' }, o)); }
    catch (e1) { try { ast = acorn.parse(src, Object.assign({ sourceType: 'module' }, o)); mode = 'module'; } catch (e2) { throw e1; } }
    var A = analyze(ast), renamed = opt.noRename ? 0 : mangle(A);
    if (opt.noRename) A.bindings.forEach(function (b) { b.pinned = true; });
    var res = emit(src, ast, A, acorn, mode), code = res.code;
    if (opt.corrupt) code = opt.corrupt(code);
    var ast2;
    try { ast2 = acorn.parse(code, Object.assign({ sourceType: mode }, o)); } catch (e) { return null; }
    if (canon(ast) !== canon(ast2)) return null;
    return { code: code, renamed: renamed, semicolons: res.semicolons };
  }

  /* ---------- CSS ---------- */
  function hexShort(v) {
    return v.replace(/#([0-9a-fA-F])\1([0-9a-fA-F])\2([0-9a-fA-F])\3(?:([0-9a-fA-F])\4)?(?![0-9a-zA-Z_-])/g, function (m, a, b, c, d) { return '#' + a + b + c + (d || ''); });
  }
  function rgbShort(v) {
    return v.replace(/\brgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/gi, function (m, r, g, b) {
      r = +r; g = +g; b = +b;
      if (r > 255 || g > 255 || b > 255) return m;
      var h = function (n) { return (n < 16 ? '0' : '') + n.toString(16); };
      return hexShort('#' + h(r) + h(g) + h(b));
    });
  }
  var LEN = /^(?:px|em|rem|pt|pc|cm|mm|in|ex|ch|vw|vh|vmin|vmax|vi|vb|cqw|cqh)$/i;
  /* 0.50 -> .5, 10.0 -> 10, 00.5 -> .5; a zero loses its length unit (0px -> 0) only when zeroUnit is true */
  function numbers(v, zeroUnit) {
    return v.replace(/(^|[\s,(:\/])(-?)(\d*\.\d+|\d+)([a-z]*|%)(?![\w.%-])/gi, function (m, pre, sign, n, unit) {
      if (n.indexOf('.') >= 0) n = n.replace(/^0+(?=\.)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
      else n = n.replace(/^0+(?=\d)/, '');
      if (n === '' || n === '.') n = '0';
      if (+n === 0) return pre + '0' + (zeroUnit && LEN.test(unit) ? '' : unit);
      return pre + sign + n + unit;
    });
  }
  function value(prop, v) {
    v = v.replace(/\s+/g, ' ').trim().replace(/\s*,\s*/g, ',').replace(/\s*!\s*important\s*$/i, '!important').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s*\/\s*/g, '/');
    if (/^--/.test(prop) || /^(?:src|content|quotes|unicode-range|font-family|grid-template-areas|filter)$/i.test(prop)) return v;
    var calc = /\b(?:calc|min|max|clamp|var|env|attr|counter|counters|format|image-set|cross-fade|minmax|repeat|fit-content)\(/i.test(v);
    v = hexShort(rgbShort(v));
    return numbers(v, !calc && !/^(?:flex|flex-basis|font|transition|animation|grid|grid-template|grid-template-columns|grid-template-rows|grid-auto-columns|grid-auto-rows|will-change)$/i.test(prop));
  }
  function css(src) {
    var keep = [];
    src = String(src).replace(/\/\*(?!!)[\s\S]*?\*\//g, ' ');
    src = src.replace(/"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*'|url\(\s*[^)]*\)|\/\*![\s\S]*?\*\//gi, function (m) { keep.push(m.replace(/^url\(\s*/i, 'url(').replace(/\s*\)$/, ')')); return '\u0001' + (keep.length - 1) + '\u0002'; });
    function block(s) {
      var out = '', i = 0, n = s.length;
      while (i < n) {
        /* find the next top-level "{", ";" or "}" */
        var d = 0, j = i;
        for (; j < n; j++) { var c = s[j]; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; else if (!d && (c === '{' || c === ';' || c === '}')) break; }
        var head = s.slice(i, j), c2 = s[j];
        if (c2 === '{') {
          var depth = 1, k = j + 1;
          for (; k < n && depth; k++) { if (s[k] === '{') depth++; else if (s[k] === '}') depth--; }
          var body = s.slice(j + 1, k - 1), h = head.replace(/\s+/g, ' ').trim();
          if (/^@(?:media|supports|layer|container|document|scope|starting-style)/i.test(h) || /^@keyframes|^@-\w+-keyframes/i.test(h)) {
            h = h.replace(/\s*([,:>])\s*/g, function (m, x) { return x === ':' ? ':' : x; }).replace(/\s+\(/g, ' (').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
            h = h.replace(/\band\(/gi, 'and (').replace(/:\s+/g, ':').replace(/\s+:/g, ':');
            var inner = /^@(?:keyframes|-\w+-keyframes)/i.test(h) ? block(body) : block(body);
            out += h + '{' + inner + '}';
          } else if (/^@/.test(h)) {
            out += h + '{' + decls(body) + '}';
          } else {
            h = h.replace(/\s*([,>+~])\s*/g, '$1').replace(/\s*([\[\]])\s*/g, '$1').replace(/\[\s*([^\]=~|^$*]+?)\s*([~|^$*]?=)\s*/g, '[$1$2');
            var b = decls(body);
            if (b !== '' || /\{/.test(body)) out += h + '{' + b + '}';
          }
          i = k;
        } else if (c2 === ';') { var h2 = head.replace(/\s+/g, ' ').trim(); if (h2) out += h2 + ';'; i = j + 1; }
        else { if (c2 === '}') { i = j + 1; } else { var tail = head.replace(/\s+/g, ' ').trim(); if (tail) out += tail; i = n; } }
      }
      return out;
    }
    /* declarations (and nested rules) inside one block */
    function decls(body) {
      var out = '', i = 0, n = body.length, lastDecl = false;
      while (i < n) {
        var d = 0, j = i;
        for (; j < n; j++) { var c = body[j]; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; else if (!d && (c === ';' || c === '{')) break; }
        if (body[j] === '{') {
          var depth = 1, k = j + 1; for (; k < n && depth; k++) { if (body[k] === '{') depth++; else if (body[k] === '}') depth--; }
          var rule = block(body.slice(i, k)); i = k; if (body[i] === ';') i++;
          if (rule) { out += (lastDecl ? ';' : '') + rule; lastDecl = false; }
          continue;
        }
        var decl = body.slice(i, j).replace(/\s+/g, ' ').trim(); i = j + 1;
        if (!decl) continue;
        var ci = decl.indexOf(':'), item;
        if (ci < 0) item = decl; else { var prop = decl.slice(0, ci).trim(); item = prop + ':' + value(prop, decl.slice(ci + 1)); }
        out += (lastDecl ? ';' : '') + item; lastDecl = true;
      }
      return out;
    }
    var res = block(src).replace(/;}/g, '}');
    return res.replace(/\u0001(\d+)\u0002/g, function (m, i) { return keep[+i]; }).trim();
  }

  return { js: js, css: css, canon: canon, analyze: analyze, names: NAMES };
});

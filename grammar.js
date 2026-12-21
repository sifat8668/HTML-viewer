/* HTML Viewer: offline grammar helper (English only).
   A short list of clear, rule-based checks. It is built to stay quiet: a false alarm costs more trust than a missed mistake,
   so every rule only fires in patterns that are almost always wrong. Nothing leaves the device.
   HVG.check(markdown) -> [{a,b,line,col,rule,sev,msg,fix}]  a..b is the range in the text, fix is its replacement (or null). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HVG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PH = '\u0001'; /* stands for something that is not prose (code, a link address, a tag) */

  /* ---------- 1. turn Markdown into plain prose, remembering where every letter came from ---------- */
  function prepare(src) {
    src = String(src).replace(/\r\n?/g, '\n');
    var out = [], map = [], lines = src.split('\n'), pos = 0, fence = null, math = false, comment = false, raw = null;
    var i = 0;
    var fm = /^---[ \t]*\n[\s\S]*?\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.exec(src);
    var skipTo = fm ? fm[0].replace(/\n$/, '').split('\n').length : 0;
    function push(ch, at) { out.push(ch); map.push(at); }
    for (; i < lines.length; i++, pos += lines[i - 1].length + 1) {
      var line = lines[i];
      if (i < skipTo) { push('\n', pos + line.length); continue; }
      if (fence) {
        if (new RegExp('^ {0,3}' + fence[0] + '{' + fence.length + ',}[ \\t]*$').test(line)) fence = null;
        push('\n', pos + line.length); continue;
      }
      var fo = /^ {0,3}(`{3,}|~{3,})/.exec(line);
      if (fo && !(fo[1][0] === '`' && line.indexOf('`', fo[0].length) >= 0)) { fence = fo[1]; push('\n', pos + line.length); continue; }
      if (math) { if (line.indexOf('$$') >= 0) math = false; push('\n', pos + line.length); continue; }
      if (/^ {0,3}\$\$/.test(line)) { if (line.replace(/^ {0,3}\$\$/, '').indexOf('$$') < 0) math = true; push('\n', pos + line.length); continue; }
      if (comment) { if (line.indexOf('-->') >= 0) comment = false; push('\n', pos + line.length); continue; }
      if (raw) { if (new RegExp('</' + raw + '\\s*>', 'i').test(line)) raw = null; push('\n', pos + line.length); continue; }
      var rb = /^ {0,3}<(script|style|pre|textarea)\b/i.exec(line);
      if (rb) { if (!new RegExp('</' + rb[1] + '\\s*>', 'i').test(line)) raw = rb[1]; push('\n', pos + line.length); continue; }
      if (/^ {0,3}<!--/.test(line)) { if (line.indexOf('-->') < 0) comment = true; push('\n', pos + line.length); continue; }
      if (/^(?: {4}|\t)/.test(line) || /^\s*\|/.test(line) || (line.indexOf('|') >= 0 && /^\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(line)) ||
          /^ {0,3}\[[^\]]+\]:\s*\S/.test(line) || /^ {0,3}([-*_])([ \t]*\1){2,}[ \t]*$/.test(line) || /^ {0,3}(?:={2,}|-{2,})[ \t]*$/.test(line)) {
        push('\n', pos + line.length); continue;
      }
      /* strip the block markers at the start of the line */
      var off = 0, m;
      while ((m = /^(?: {0,3}>[ \t]?|[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+(?:\[[ xX]\][ \t]+)?|#{1,6}[ \t]+)/.exec(line.slice(off)))) { off += m[0].length; if (off >= line.length) break; }
      var t = line.slice(off).replace(/[ \t]+#+[ \t]*$/, '');
      inline(t, pos + off, push);
      push('\n', pos + line.length);
    }
    return { t: out.join(''), map: map };
  }

  /* the text of one line: keep the words, drop or replace everything else */
  function inline(t, base, push) {
    var n = t.length, k = 0;
    function ph(len, at) { for (var q = 0; q < len; q++) { /* one placeholder for a whole piece */ } push(PH, at); }
    while (k < n) {
      var c = t[k], m, rest = t.slice(k);
      if (c === '\\' && k + 1 < n && /[!-\/:-@\[-`{-~]/.test(t[k + 1])) { push(t[k + 1], base + k + 1); k += 2; continue; }
      if (c === '`') { m = /^(`+)(?!`)[\s\S]*?[^`]\1(?!`)/.exec(rest); if (m) { ph(m[0].length, base + k); k += m[0].length; continue; } }
      if (c === '!' && t[k + 1] === '[') { m = /^!\[[^\]]*\]\([^)]*\)/.exec(rest) || /^!\[[^\]]*\]\[[^\]]*\]/.exec(rest); if (m) { ph(m[0].length, base + k); k += m[0].length; continue; } }
      if (c === '[') {
        m = /^\[\^[^\]]*\]/.exec(rest); if (m) { k += m[0].length; continue; }
        m = /^\[[^\]]*\]\([^)]*\)/.exec(rest) || /^\[[^\]]*\]\[[^\]]*\]/.exec(rest);
        if (m) { ph(m[0].length, base + k); k += m[0].length; continue; }
      }
      if (c === '<') {
        m = /^<(?:https?:\/\/|mailto:)[^>\s]*>/.exec(rest) || /^<\/?[A-Za-z][^<>]*>/.exec(rest) || /^<!--[\s\S]*?-->/.exec(rest);
        if (m) { if (/^<\/?(?:code|kbd|samp|var|tt)\b/i.test(m[0]) && m[0][1] !== '/') { var e = rest.search(/<\/(?:code|kbd|samp|var|tt)>/i); if (e > 0) { ph(e, base + k); k += e; continue; } } push(PH, base + k); k += m[0].length; continue; }
      }
      if (c === '&') { m = /^&(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/.exec(rest); if (m) { ph(m[0].length, base + k); k += m[0].length; continue; } }
      if (c === '$') {
        m = /^\$\$[^$]+\$\$/.exec(rest) || /^\$(?=[^\s$\d])[^$\n]{1,80}?(?<=\S)\$(?!\d)/.exec(rest);
        if (m) { ph(m[0].length, base + k); k += m[0].length; continue; }
      }
      if ((c === 'h' || c === 'w' || c === 'f') && /^(?:https?:\/\/|ftp:\/\/|www\.)\S+/.test(rest) && (k === 0 || /[\s(\[]/.test(t[k - 1]))) { m = /^\S+/.exec(rest); var u = m[0].replace(/[.,;:!?)\]'"]+$/, ''); ph(u.length, base + k); k += u.length; continue; }
      if (/[A-Za-z0-9._%+-]/.test(c) && (m = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.exec(rest)) && (k === 0 || /[\s(<\[]/.test(t[k - 1]))) { ph(m[0].length, base + k); k += m[0].length; continue; }
      if ((c === '*' || c === '_' || c === '~') && (k === 0 || !/\w/.test(t[k - 1]))) {
        m = /^(\*\*|__|~~|\*|_)(?=\S)([^\n]*?\S)\1(?![\w])/.exec(rest);
        if (m) { ph(m[0].length, base + k); k += m[0].length; continue; }
      }
      if (c === '*' || c === '_' || c === '~') { k++; continue; }
      push(c, base + k); k++;
    }
  }

  /* ---------- 2. word lists ---------- */
  function set(s) { var o = Object.create(null); s.split(' ').forEach(function (w) { o[w] = 1; }); return o; }
  var CONTR = Object.assign(Object.create(null), {
    dont: "don't", cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", hasnt: "hasn't", havent: "haven't", hadnt: "hadn't",
    doesnt: "doesn't", didnt: "didn't", wouldnt: "wouldn't", couldnt: "couldn't", shouldnt: "shouldn't", mustnt: "mustn't", youre: "you're", theyre: "they're",
    youve: "you've", theyve: "they've", weve: "we've", youll: "you'll", theyll: "they'll", itll: "it'll", wouldve: "would've", couldve: "could've", shouldve: "should've",
    thats: "that's", whats: "what's", theres: "there's", heres: "here's", wheres: "where's"
  });
  var REPEAT_OK = set('had that bye no so ha yeah blah knock very really well go day pom tom choo hush boom bang ping tick ding dong goody hubba cha tsk oh ah hey hi ho la na yada quack moo baa beep honk zzz chop bling tutu mau walla hello yes there');
  var BASE_VERBS = 'walk talk work look ask help start need want use call try move play turn show open close change follow create include expect remember consider appear offer happen learn add allow seem wait serve stay reach require decide return explain hope develop carry receive agree support produce cover mention install download upload save delete copy paste click press type test check fix load render parse watch jump kick laugh smile clean cook paint push pull pick plan post join count listen visit wash climb finish enjoy stop drop shop skip step tap tag mark link host style print scan sign sort fill share send book cry dry marry study worry carry apply reply'.split(' ');
  var PAST_REG = Object.create(null);
  BASE_VERBS.forEach(function (b) {
    var p;
    if (/[^aeiou]y$/.test(b)) p = b.slice(0, -1) + 'ied';
    else if (/e$/.test(b)) p = b + 'd';
    else if (/^[^aeiou]*[aeiou][bdgmnprt]$/.test(b) && b.length <= 4 && !/[aeiou]{2}/.test(b)) p = b + b[b.length - 1] + 'ed';
    else p = b + 'ed';
    PAST_REG[p] = b;
    PAST_REG[b + 'ed'] = PAST_REG[b + 'ed'] || b;
  });
  var PAST_IRR = Object.assign(Object.create(null), { went: 'go', came: 'come', took: 'take', made: 'make', gave: 'give', ran: 'run', ate: 'eat', wrote: 'write', spoke: 'speak', knew: 'know', thought: 'think', told: 'tell', got: 'get', began: 'begin', drove: 'drive', felt: 'feel', forgot: 'forget', grew: 'grow', heard: 'hear', held: 'hold', kept: 'keep', lost: 'lose', met: 'meet', paid: 'pay', sent: 'send', sat: 'sit', stood: 'stand', taught: 'teach', threw: 'throw', understood: 'understand', woke: 'wake', wore: 'wear', won: 'win', bought: 'buy', brought: 'bring', built: 'build', caught: 'catch', chose: 'choose', drew: 'draw', drank: 'drink', flew: 'fly', hid: 'hide', rode: 'ride', sang: 'sing', slept: 'sleep', swam: 'swim', tore: 'tear', broke: 'break' });
  var VERBS3 = set('go do have come make take know see want need think say get give look use work try like love feel find keep run start play live call ask seem help show move turn tell become leave mean begin write read hear bring happen sit stop meet pay learn change lead watch follow speak spend grow open walk win talk offer remember consider appear buy wait serve die send expect build stay fall reach kill remain suggest raise pass sell require report decide pull return explain hope develop carry break receive agree support produce eat cover catch draw choose');
  var NOT3 = set('put set cut let hit read cost hurt shut spread quit bet burst cast split beat bid fit rid shed thrust upset');
  var VERB3_AFTER_BAD = set('can could will would shall should may might must do does did let lets make makes made help helps see sees saw hear hears watch watches to that if lest whether suggest suggests insist insists demand demands recommend recommends request requests ask asks require requires propose proposes important essential vital necessary better rather and or but nor than then how why what when where who which while because since although though unless until as so');
  function third(v) {
    if (v === 'go') return 'goes'; if (v === 'do') return 'does'; if (v === 'have') return 'has';
    if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
    if (/(s|x|z|ch|sh)$/.test(v)) return v + 'es';
    return v + 's';
  }
  var WORDY = [
    ['in order to', 'to'], ['due to the fact that', 'because'], ['at this point in time', 'now'], ['at the present time', 'now'], ['in the event that', 'if'],
    ['for the purpose of', 'for'], ['a large number of', 'many'], ['the majority of', 'most'], ['has the ability to', 'can'], ['have the ability to', 'can'],
    ['in spite of the fact that', 'although'], ['despite the fact that', 'although'], ['with regard to', 'about'], ['with regards to', 'about'], ['in close proximity to', 'near'],
    ['each and every', 'every'], ['first and foremost', 'first'], ['past history', 'history'], ['free gift', 'gift'], ['end result', 'result'], ['final outcome', 'outcome'],
    ['advance planning', 'planning'], ['completely finished', 'finished'], ['absolutely essential', 'essential'], ['basic fundamentals', 'fundamentals'], ['revert back', 'revert'],
    ['repeat again', 'repeat'], ['return back', 'return'], ['join together', 'join'], ['merge together', 'merge'], ['combine together', 'combine'], ['collaborate together', 'collaborate'],
    ['unexpected surprise', 'surprise'], ['future plans', 'plans'], ['very unique', 'unique'], ['on a daily basis', 'daily'], ['on a regular basis', 'regularly'],
    ['in a timely manner', 'promptly'], ['the reason why', 'the reason'], ['at the end of the day', null]
  ].filter(function (x) { return x[1] !== null; });
  var DET_PLURAL = 'things people items users problems options settings reasons examples words';
  var DET_SINGLE = 'thing person item problem reason example word';
  var STARTERS = set('the this that these those it its we you they he she there then here if when while but and so also however for in on at as with to a an my our your their his her some many most all each every please note see use make add run click open go try check set get can will do does not no yes one two first second next finally after before because since once now today just')
  var ENG = set('the and of to is that it for with on be this are was you not or can if we have will your from by at she he they his her their our my there what which who when where how but would could should been were more than then i does did has had do dont cant its')
  var FOREIGN = set('el la los las un una uno unos es son de del que y en con por para como pero muy m\u00e1s est\u00e1 este esta le les des du au aux est sont dans pour avec une ce cette qui et ne pas der die das und ist nicht ein eine mit von zu den dem im auf f\u00fcr il lo gli di \u00e8 sono che non per um uma os as da dos das n\u00e3o \u00e9 s\u00e3o com mais voy ella ese lugar otro amigo evento menudo bueno hago')
  var ABBR = set('etc vs mrs mr ms dr prof fig figs inc ltd approx min max avg est dept govt misc resp no nos st jr sr cf al ca vol vols pp ed eds ch sec e.g i.e a.m p.m');

  /* ---------- 3. the rules ---------- */
  function check(src, opt) {
    src = String(src);
    var P = prepare(src), t = P.t, map = P.map, found = [];
    function origin(i, j) { /* range [i,j) in t -> range in the source (null when it cuts through removed marks) */
      var a = map[i], b = map[j - 1] + 1;
      return (b - a === j - i) ? [a, b] : null;
    }
    function add(i, j, rule, sev, msg, fix) {
      var o = origin(i, j);
      if (!o) { var a = map[i], b = map[j - 1] + 1; found.push({ a: a, b: b, rule: rule, sev: sev, msg: msg, fix: null, at: i }); return; }
      found.push({ a: o[0], b: o[1], rule: rule, sev: sev, msg: msg, fix: fix == null ? null : fix, at: i });
    }
    function cap(w, like) { return like && like[0] !== like[0].toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w; }
    var m, re;

    /* repeated words */
    re = /\b([A-Za-z]+)([ \t]+)\1\b/gi;
    while ((m = re.exec(t))) {
      var lw = m[1].toLowerCase();
      if (REPEAT_OK[lw] || /^[A-Z]/.test(m[1]) && m[1] === m[1].toUpperCase() && m[1].length < 4) continue;
      if (t[m.index - 1] === '.' || t[m.index - 1] === '-' || t[m.index + m[0].length] === '-' || /[-_.\/]/.test(t[m.index + m[0].length] || '')) continue;
      add(m.index + m[1].length, m.index + m[0].length, 'repeat', 'w', 'Repeated word: "' + m[0] + '"', '');
    }
    /* a / an */
    re = /\b(A|a|An|an)([ \t]+)([A-Za-z][A-Za-z'’-]*)/g;
    while ((m = re.exec(t))) {
      var art = m[1], w = m[3], lw2 = w.toLowerCase();
      if (/^[A-Z]/.test(w) || /[A-Z]/.test(w.slice(1)) || w.length < 2 || /^[a-z]['’-]/i.test(w) || !/[aeiouy]/.test(lw2.split(/['’-]/)[0])) continue;
      var vowel = /^(uni([^nm]|$)|unanim|use|usu|uti|ute|uto|eu|ew|one|once|ubiq|uk|ur[aeio])/.test(lw2) ? false : /^(hour|honest|honou?r|heir)/.test(lw2) ? true : /^[aeiou]/.test(lw2) ? true : false;
      var want = null;
      if (/^h/.test(lw2) && !/^(hour|honest|honou?r|heir)/.test(lw2)) {
        if (art.toLowerCase() === 'an' && /^(house|home|horse|hat|hand|head|heart|help|hope|human)\b/.test(lw2)) want = 'a';
      } else if (/^x/.test(lw2)) continue;
      else if (vowel && art.toLowerCase() === 'a') want = 'an';
      else if (!vowel && art.toLowerCase() === 'an') want = 'a';
      if (want) { var fixed = cap(want, art); add(m.index, m.index + art.length, 'article', 'w', 'Use "' + want + '" before "' + w + '"', fixed); }
    }
    /* contractions written without the apostrophe */
    re = /\b([A-Za-z]+)\b/g;
    while ((m = re.exec(t))) {
      var k = m[1], lk = k.toLowerCase();
      if (CONTR[lk] && (k === lk || k === lk[0].toUpperCase() + lk.slice(1))) { if (t[m.index + k.length] === "'" || t[m.index + k.length] === '\u2019' || t[m.index - 1] === '-' || t[m.index + k.length] === '-') continue; if (lk === 'wont' && /\b(?:is|was|as|his|her|their|its|our|my|your|are|were)[ \t]+$/i.test(t.slice(Math.max(0, m.index - 12), m.index))) continue; add(m.index, m.index + k.length, 'contraction', 'w', 'Add the apostrophe: "' + CONTR[lk] + '"', cap(CONTR[lk], k)); }
    }
    re = /\b(im|ive)(?=[ \t]+(?:not|a|an|the|so|very|going|sorry|just|really|also|still|always|never|trying|looking|using|working|writing|reading|thinking|been|had|got|seen|done|used|tried|made|found)\b)/g;
    while ((m = re.exec(t))) add(m.index, m.index + m[1].length, 'contraction', 'w', 'Add the apostrophe: "' + (m[1] === 'im' ? "I'm" : "I've") + '"', m[1] === 'im' ? "I'm" : "I've");
    re = /\b(he|she)s(?=[ \t]+(?:a|an|the|not|been|going|got|just|so|very|really|only|always|never)\b)/g;
    while ((m = re.exec(t))) add(m.index, m.index + m[0].length, 'contraction', 'w', 'Add the apostrophe: "' + m[1] + "'s\"", m[1] + "'s");
    /* its / it's */
    re = /\b(its)([ \t]+)(?=(?:a|an|the|been|not|always|never|also|going[ \t]+to|time[ \t]+to)\b)/gi;
    while ((m = re.exec(t))) { add(m.index, m.index + 3, 'its', 'w', 'Write "it\'s" (it is, it has) here', cap("it's", m[1])); }
    re = /\bit's([ \t]+)(own|purpose|owner|contents)\b/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 4, 'its', 'w', 'Write "its" (belonging to it) here', cap('its', m[0]));
    /* your / you're, their / there / they're */
    re = /\b(your)([ \t]+)(?=(?:a|an|the|not|going|being|so|very|too|really|always|never|just|doing|getting|making|trying|looking|using|able|ready|sure|welcome|wrong)\b)/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 4, 'your', 'w', 'Write "you\'re" (you are) here', cap("you're", m[1]));
    re = /\b(you're)([ \t]+)(own|name|account|password|email|friends?|family|phone|computer|website|question|opinion)\b/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 6, 'your', 'w', 'Write "your" (belonging to you) here', cap('your', m[1]));
    re = /\b(their)([ \t]+)(is|are|was|were|will|has|have|had|been)\b/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 5, 'their', 'w', 'Write "there" here: "there ' + m[3] + '"', cap('there', m[1]));
    re = /\b(their)([ \t]+)(?=(?:going|doing|being|not|a|an|the|so|too|really|always|never|just)\b)/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 5, 'their', 'w', 'Write "they\'re" (they are) here', cap("they're", m[1]));
    re = /\b(there)([ \t]+)(own|car|cars|house|home|friends?|family|names?|work|jobs?|children|kids|parents|team|company|money|life|lives|room|school)\b/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 5, 'their', 'w', 'Write "their" (belonging to them) here', cap('their', m[1]));
    re = /\b(there)([ \t]+)(going[ \t]+to)\b/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 5, 'their', 'w', 'Write "they\'re" (they are) here', cap("they're", m[1]));
    re = /\b(they're)([ \t]+)(own|car|cars|house|home|friends?|family|names?|work|jobs?|children|kids|parents|team|company)\b/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 7, 'their', 'w', 'Write "their" (belonging to them) here', cap('their', m[1]));
    /* then / than, lose / loose, affect / effect, "should of" */
    re = /\b(more|less)([ \t]+)(then)([ \t]+)(?=(?:once|twice|ever|a|an|the|one|two|three|half|any|enough|\d)\b)/gi;
    while ((m = re.exec(t))) add(m.index + m[1].length + m[2].length, m.index + m[1].length + m[2].length + 4, 'than', 'w', 'Write "than" to compare: "' + m[1] + ' than"', cap('than', m[3]));
    re = /\b(better|worse|bigger|smaller|larger|faster|slower|higher|lower|greater|rather|older|younger|easier|taller|cheaper|stronger|weaker)([ \t]+)(then)([ \t]+)(?=(?:the|a|an|my|your|his|her|their|our|me|you|him|us|them|it|this|that|those|these|ever|any)\b)/gi;
    while ((m = re.exec(t))) add(m.index + m[1].length + m[2].length, m.index + m[1].length + m[2].length + 4, 'than', 'w', 'Write "than" to compare: "' + m[1] + ' than"', cap('than', m[3]));
    re = /\b(to|will|would|can|could|might|may|not|never|don't|didn't|won't|wouldn't|couldn't|shouldn't|cannot)([ \t]+)(loose)([ \t]+)(?=(?:the|a|an|my|your|his|her|our|their|weight|track|sight|control|money|time|data|everything|all)\b)/gi;
    while ((m = re.exec(t))) add(m.index + m[1].length + m[2].length, m.index + m[1].length + m[2].length + 5, 'lose', 'w', 'Write "lose" (not win): "loose" means not tight', 'lose');
    re = /\b(an?|the|no|any|some|little|much|great|big|huge|negative|positive|significant|major|minor)([ \t]+)(affect)([ \t]+)(on|of)\b/gi;
    while ((m = re.exec(t))) add(m.index + m[1].length + m[2].length, m.index + m[1].length + m[2].length + 6, 'effect', 'w', 'Write "effect" (the result) here: "' + m[1] + ' effect ' + m[5] + '"', cap('effect', m[3]));
    re = /\b(should|could|would|might|must)([ \t]+)(of)\b/gi;
    while ((m = re.exec(t))) add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'of', 'w', 'Write "' + m[1] + ' have" (not "of")', 'have');
    /* clear mistakes of agreement (only when the pronoun starts a clause, so "make it work" and "with it are" stay quiet) */
    function clause(i) { return /(^|[.!?;:,\n(\u2014"\u201c'-][ \t]*|\b(?:and|but|or|so|because|if|when|while|although|though|since|as|that|then|which|whereas|unless|until|before|after|once)[ \t]+)$/i.test(t.slice(Math.max(0, i - 24), i)); }
    re = /\b(he|she|it|He|She|It)([ \t]+)([a-z]+)\b/g;
    while ((m = re.exec(t))) {
      var vb = m[3];
      if (!VERBS3[vb] || NOT3[vb] || !clause(m.index)) continue;
      if (vb === 'need' && /^[ \t]+not\b/.test(t.slice(m.index + m[0].length, m.index + m[0].length + 6))) continue;
      var prev = /([A-Za-z']+)[ \t]*$/.exec(t.slice(Math.max(0, m.index - 30), m.index));
      if (prev && VERB3_AFTER_BAD[prev[1].toLowerCase()] && !/^(and|but|or|so|because|while|although|though|since|as|then|whereas|unless|until|before|after|once|when)$/i.test(prev[1])) continue;
      if (/^(that|if|lest|whether)$/i.test(prev ? prev[1] : '')) continue;
      add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'agree', 'w', '"' + m[1] + ' ' + vb + '" should be "' + m[1] + ' ' + third(vb) + '"', third(vb));
    }
    re = /\b(they|we|you|They|We|You)([ \t]+)(was)\b/g;
    while ((m = re.exec(t))) if (clause(m.index)) add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'agree', 'w', '"' + m[1] + ' was" should be "' + m[1] + ' were"', 'were');
    re = /\b(they|we|you|They|We|You)([ \t]+)(is)\b/g;
    while ((m = re.exec(t))) if (clause(m.index)) add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'agree', 'w', '"' + m[1] + ' is" should be "' + m[1] + ' are"', 'are');
    re = /\b(I)([ \t]+)(is|are)\b/g;
    while ((m = re.exec(t))) if (clause(m.index)) add(m.index + 2, m.index + m[0].length, 'agree', 'w', '"I ' + m[3] + '" should be "I am"', 'am');
    re = /\b(he|she|it|He|She|It)([ \t]+)(are)\b/g;
    while ((m = re.exec(t))) if (clause(m.index)) add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'agree', 'w', '"' + m[1] + ' are" should be "' + m[1] + ' is"', 'is');
    re = /\b(he|she|it|He|She|It)([ \t]+)(don't|dont)\b/g;
    while ((m = re.exec(t))) if (clause(m.index)) add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'agree', 'w', '"' + m[1] + ' ' + m[3] + '" should be "' + m[1] + " doesn't\"", "doesn't");
    re = /\bthere([ \t]+)is([ \t]+)(many|several|few|both|multiple|numerous|two|three|four|five|six|seven|eight|nine|ten|dozens|hundreds|thousands|a[ \t]+few)\b/gi;
    while ((m = re.exec(t))) { var s0 = m.index + 5 + m[1].length; add(s0, s0 + 2, 'agree', 'w', '"there is ' + m[3] + '" should be "there are ' + m[3] + '"', 'are'); }
    re = /\bthere([ \t]+)are([ \t]+)(a|an|one)([ \t]+)(problem|issue|bug|error|mistake|reason|way|thing|difference|chance|question|solution|file|folder|option|setting)\b/gi;
    while ((m = re.exec(t))) { var s1 = m.index + 5 + m[1].length; add(s1, s1 + 3, 'agree', 'w', '"there are ' + m[3] + ' ' + m[5] + '" should be "there is ' + m[3] + ' ' + m[5] + '"', 'is'); }
    re = new RegExp('\\b(this)([ \\t]+)(' + DET_PLURAL.split(' ').join('|') + ')\\b', 'gi');
    while ((m = re.exec(t))) add(m.index, m.index + 4, 'number', 'w', '"this ' + m[3] + '" should be "these ' + m[3] + '"', cap('these', m[1]));
    re = new RegExp('\\b(these|those)([ \\t]+)(' + DET_SINGLE.split(' ').join('|') + ')\\b', 'gi');
    while ((m = re.exec(t))) { var one = m[1].toLowerCase() === 'these' ? 'this' : 'that'; add(m.index, m.index + m[1].length, 'number', 'w', '"' + m[1] + ' ' + m[3] + '" should be "' + one + ' ' + m[3] + '"', cap(one, m[1])); }
    re = /\bmuch([ \t]+)(people|things|items|files|users|problems|issues|errors|options|friends|cars|books)\b/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 4, 'number', 'w', 'Write "many ' + m[2] + '" (you can count them)', cap('many', m[0]));
    re = /\bmany([ \t]+)(information|money|advice|homework|equipment|furniture|traffic|stuff)\b/gi;
    while ((m = re.exec(t))) add(m.index, m.index + 4, 'number', 'w', 'Write "much ' + m[2] + '" (you cannot count it)', cap('much', m[0]));
    re = /\b(informations|advices|equipments|furnitures|knowledges|homeworks|luggages)\b/gi;
    while ((m = re.exec(t))) { var sg = m[1].replace(/s$/i, ''); add(m.index, m.index + m[1].length, 'number', 'w', '"' + m[1] + '" has no plural: write "' + sg + '"', cap(sg, m[1])); }
    /* a modal verb or did/does followed by a past form */
    var irr = Object.keys(PAST_IRR).join('|');
    re = new RegExp('\\b(did|didn\'t|does|doesn\'t|do|don\'t|can|could|will|would|should|shall|may|might|must|cannot|to)([ \\t]+)(' + irr + ')(?![-\'\u2019\\w])', 'g');
    while ((m = re.exec(t))) {
      var pw = m[3];
      if (/^(saw|sat|won|met|got|lost|held|drew|rose|rang|tore|broke|wore|stood)$/.test(pw) && m[1] === 'to') continue;
      add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'tense', 'w', '"' + m[1] + ' ' + pw + '" should be "' + m[1] + ' ' + PAST_IRR[pw] + '"', PAST_IRR[pw]);
    }
    re = new RegExp('\\b(did|didn\'t|does|doesn\'t)([ \\t]+)([a-z]+ed|[a-z]+ied)(?![-\'\u2019\\w])', 'g');
    while ((m = re.exec(t))) { var base = PAST_REG[m[3]]; if (base) add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'tense', 'w', '"' + m[1] + ' ' + m[3] + '" should be "' + m[1] + ' ' + base + '"', base); }
    re = new RegExp('\\b(can|could|will|would|should|shall|may|might|must|cannot)([ \\t]+)([a-z]+ed|[a-z]+ied)(?![-\'\u2019\\w])', 'g');
    while ((m = re.exec(t))) { var base2 = PAST_REG[m[3]]; if (base2) add(m.index + m[1].length + m[2].length, m.index + m[0].length, 'tense', 'w', 'After "' + m[1] + '" write "' + base2 + '" or "be ' + m[3] + '", not "' + m[3] + '"', null); }
    /* double negatives */
    re = /\b(don't|doesn't|didn't|can't|couldn't|won't|wouldn't|shouldn't|haven't|hasn't|hadn't)([ \t]+)(?:[a-z]+[ \t]+)?(nothing|nobody|nowhere)\b/gi;
    while ((m = re.exec(t))) {
      var neg = m[3].toLowerCase(), rep = { nothing: 'anything', nobody: 'anybody', nowhere: 'anywhere' }[neg], at2 = m.index + m[0].length - m[3].length;
      add(at2, at2 + m[3].length, 'negative', 'i', 'Double negative: "' + m[1] + ' … ' + m[3] + '". Use "' + rep + '"', cap(rep, m[3]));
    }
    re = /\b(can't|couldn't)([ \t]+)hardly\b/gi;
    while ((m = re.exec(t))) { var q = m[1].toLowerCase() === "can't" ? 'can' : 'could'; add(m.index, m.index + m[1].length, 'negative', 'i', 'Double negative: "' + m[0] + '". Use "' + q + ' hardly"', cap(q, m[1])); }
    /* wordy phrases and redundancies */
    WORDY.forEach(function (wp) {
      var rw = new RegExp('\\b' + wp[0].replace(/ /g, '[ \\t]+') + '\\b', 'gi'), x;
      while ((x = rw.exec(t))) if (x[0] !== x[0].toUpperCase()) add(x.index, x.index + x[0].length, 'wordy', 'i', 'Wordy: "' + x[0] + '" can be "' + wp[1] + '"', cap(wp[1], x[0]));
    });
    /* "i" on its own */
    re = /(^|[\s])(i)(?=[ \t]+(?:am|was|have|had|will|would|think|know|can|could|should|do|did|don't|dont|need|want|like|love|see|feel|believe|guess|hope|just|also|really)\b|'(?:m|ll|ve|d)\b)/g;
    while ((m = re.exec(t))) add(m.index + m[1].length, m.index + m[1].length + 1, 'i', 'w', 'Write the pronoun "I" with a capital letter', 'I');
    /* a sentence that starts with a small letter */
    re = /\b([A-Za-z]{3,})([.!?])([ \t]+)([a-z]{2,})\b/g;
    while ((m = re.exec(t))) {
      var before = m[1].toLowerCase();
      if (ABBR[before] || /\d/.test(t[m.index - 1] || '') || /^[a-z]\.[a-z]$/.test(before)) continue;
      var prevChar = m.index > 0 ? t[m.index - 1] : '';
      if (prevChar === '.' || prevChar === '/' || prevChar === '-') continue;
      if (!STARTERS[m[4]] || m[1] !== m[1].toLowerCase() && m[1] === m[1].toUpperCase()) continue;
      var at3 = m.index + m[1].length + 1 + m[3].length;
      add(at3, at3 + 1, 'capital', 'i', 'Start the sentence after "' + m[1] + m[2] + '" with a capital letter', m[4][0].toUpperCase());
    }
    /* spaces and punctuation */
    re = /[A-Za-z0-9)"'’]([ \t]+)([,;:!?])(?=[ \t\n]|$)/g;
    while ((m = re.exec(t))) { if (/\d$/.test(m[0][0]) && m[2] === ':' && /^[ \t]*\d/.test(t.slice(m.index + m[0].length))) continue; add(m.index + 1, m.index + 1 + m[1].length, 'space', 'i', 'Remove the space before "' + m[2] + '"', ''); }
    re = /[A-Za-z]{2}([ \t]+)\.(?=[ \t\n]|$)/g;
    while ((m = re.exec(t))) add(m.index + 2, m.index + 2 + m[1].length, 'space', 'i', 'Remove the space before the full stop', '');
    re = /\b[A-Za-z]{3,}([,;])[A-Za-z]{3,}\b/g;
    while ((m = re.exec(t))) { if (/[,;][A-Za-z]{3,}[,;]/.test(t.slice(m.index, m.index + m[0].length + 1)) || /[{(\[<\/.=-]$/.test(t.slice(Math.max(0, m.index - 1), m.index)) || /^[})\]>\/=.-]/.test(t.slice(m.index + m[0].length, m.index + m[0].length + 1))) continue; add(m.index + m[0].indexOf(m[1]), m.index + m[0].indexOf(m[1]) + 1, 'space', 'w', 'Add a space after the "' + m[1] + '"', m[1] + ' '); }
    re = /([A-Za-z]{2,})([ \t]{2,})(?=[A-Za-z])/g;
    while ((m = re.exec(t))) add(m.index + m[1].length, m.index + m[0].length, 'space', 'i', 'There are extra spaces between words', ' ');
    re = /(?<=[A-Za-z])(!{2,}|\?{3,}|,{2,}|;{2,}|\.{4,}|\.\.)(?=[ \t\n]|$)/g;
    while ((m = re.exec(t))) {
      var ch = m[1][0], rp = ch === '.' ? (m[1].length === 2 ? '.' : '...') : ch;
      if (ch === '.' && m[1].length === 2) { add(m.index, m.index + 2, 'punct', 'i', 'Two full stops in a row: use one (or three for an ellipsis)', '.'); continue; }
      add(m.index, m.index + m[1].length, 'punct', 'i', 'Repeated punctuation: "' + m[1] + '"', rp);
    }

    /* keep only English paragraphs, sort, drop overlaps, add line and column */
    var paras = [], ps = 0;
    t.replace(/\n{2,}|$/g, function (mm, off) { paras.push([ps, off, null]); ps = off + mm.length; return mm; });
    function english(p) {
      if (p[2] !== null) return p[2];
      var s = t.slice(p[0], p[1]), letters = (s.match(/[A-Za-z\u00C0-\u024F\u0370-\u1FFF\u3040-\u9FFF\uAC00-\uD7AF\u0600-\u06FF\u0980-\u09FF]/g) || []).length,
          ascii = (s.match(/[A-Za-z]/g) || []).length, words = s.toLowerCase().match(/[a-z']+/g) || [], eng = 0, forn = 0;
      words.forEach(function (w) { if (ENG[w]) eng++; else if (FOREIGN[w]) forn++; });
      var latin = letters > 0 && ascii >= 0.85 * letters;
      return (p[2] = latin && (words.length < 6 ? !(forn > 0 && eng === 0) : eng / words.length >= 0.1 && eng >= forn));
    }
    found.sort(function (x, y) { return x.a - y.a || y.b - x.b; });
    var res = [], last = -1;
    var starts = [0]; for (var z = 0; z < src.length; z++) if (src.charCodeAt(z) === 10) starts.push(z + 1);
    found.forEach(function (f) {
      if (f.a < last) return;
      var lo = 0, hi = paras.length - 1, pi = 0;
      while (lo <= hi) { var mid = (lo + hi) >> 1; if (paras[mid][0] <= f.at) { pi = mid; lo = mid + 1; } else hi = mid - 1; }
      if (!english(paras[pi])) return;
      var l0 = 0, h0 = starts.length - 1, ln = 0;
      while (l0 <= h0) { var md = (l0 + h0) >> 1; if (starts[md] <= f.a) { ln = md; l0 = md + 1; } else h0 = md - 1; }
      last = f.b;
      res.push({ a: f.a, b: f.b, line: ln + 1, col: f.a - starts[ln] + 1, rule: f.rule, sev: f.sev, msg: f.msg, fix: f.fix });
    });
    return res.slice(0, opt && opt.max || 300);
  }

  /* apply one finding to a text (used by the Fix button and the tests) */
  function apply(src, f) { return f.fix == null ? src : src.slice(0, f.a) + f.fix + src.slice(f.b); }
  return { check: check, apply: apply, prepare: prepare, covers: function (w) { return !!CONTR[String(w).toLowerCase()]; } };
});

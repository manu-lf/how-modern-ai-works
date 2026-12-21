// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Introduction and Backstory of Modern AI lab)
 * Four small interactive examples, each mounted into a placeholder that the
 * static page already contains:
 *   #lab-shannon  Shannon's letter and word chains, scored for real words and for copying
 *   #lab-eliza    write your own ELIZA rules, test them, then talk to the result
 *   #lab-predict  a tiny word-level prediction model: find a temperature that varies without rambling
 *   #lab-builder  choose what goes into a request and see how a prepared answer changes
 *   #lab-wire     one request and response, step by step
 *
 * Built with bitwrench.js and the shared series components in
 * assets/js/lf-components.js (chatLog, barChart, codeBlock, stepper, ...).
 * Each widget is mounted once. After that, events call small handles on
 * the parts that changed (el.bw.add, el.bw.update, el.bw.setNote) instead
 * of rebuilding the whole widget, so focus and scroll position survive.
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);

  var title = LF.title, button = LF.button, goalList = LF.goalList, firstHint = LF.firstHint, noteBox = LF.noteBox;

  function onLab(name, fn) {
    var el = document.getElementById('lab-' + name);
    if (el) fn(el);
  }
  // Mount a component TACO into a host and return the component element (with el.bw.*).
  function place(host, taco) { return bw.mount(host, taco); }

  // ====================================================================
  // 0. Shannon's chains: letters and words chosen by what came before.
  // The counting is done here, in the page, from the article's own text
  // (window.LF_ARTICLE_TEXT, added by the build) or from pasted text.
  // ====================================================================
  var RUNGS = [
    { unit: 'letter', k: -1, label: 'Random letters', note: 'Every letter and the space are equally likely. Nothing was counted.' },
    { unit: 'letter', k: 0, label: 'Letters by frequency', note: 'Each letter is picked by how often it appears in the text, ignoring what came before.' },
    { unit: 'letter', k: 1, label: 'Letter before', note: 'Each letter is picked by looking at the one letter before it.' },
    { unit: 'letter', k: 2, label: 'Two letters before', note: 'Each letter is picked by looking at the two letters before it.' },
    { unit: 'letter', k: 3, label: 'Three letters before', note: 'Each letter is picked by looking at the three letters before it. Shannon stopped one rung short of this.' },
    { unit: 'word', k: 0, label: 'Words by frequency', note: 'Each word is picked by how often it appears, ignoring what came before.' },
    { unit: 'word', k: 1, label: 'Word before', note: 'Each word is picked by looking at the one word before it.' },
    { unit: 'word', k: 2, label: 'Two words before', note: 'Each word is picked by looking at the two words before it. With a small text, it starts copying whole phrases.' }
  ];
  var ABC = 'abcdefghijklmnopqrstuvwxyz ';
  function lettersOf(t) { return (' ' + t.toLowerCase().replace(/[^a-z]+/g, ' ') + ' ').replace(/ +/g, ' '); }
  function wordsOf(t) { return t.toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(function (w) { return /[a-z]/.test(w); }); }
  // Count what follows each context of k units. Returns { ctx: { next: count } }.
  function chainTable(units, k) {
    var tbl = {};
    for (var i = k; i < units.length; i++) {
      var ctx = k ? units.slice(i - k, i).join('\u0001') : '';
      var row = tbl[ctx] || (tbl[ctx] = {});
      row[units[i]] = (row[units[i]] || 0) + 1;
    }
    return tbl;
  }
  function pickFrom(row) {
    var keys = Object.keys(row), total = 0, i;
    for (i = 0; i < keys.length; i++) total += row[keys[i]];
    var r = Math.random() * total;
    for (i = 0; i < keys.length; i++) { r -= row[keys[i]]; if (r < 0) return keys[i]; }
    return keys[keys.length - 1];
  }
  function chainGenerate(text, rung, n) {
    if (rung.k < 0) {
      var out = '';
      for (var j = 0; j < n; j++) out += ABC.charAt(Math.floor(Math.random() * ABC.length));
      return { text: out, contexts: 0, size: 0 };
    }
    var units = rung.unit === 'letter' ? lettersOf(text).split('') : wordsOf(text);
    var tbl = chainTable(units, rung.k), res = [];
    // Start from a random place in the text, so the first context exists.
    var start = Math.floor(Math.random() * Math.max(1, units.length - rung.k));
    for (var s = 0; s < rung.k; s++) res.push(units[start + s]);
    while (res.length < n + rung.k) {
      var row = tbl[rung.k ? res.slice(res.length - rung.k).join('\u0001') : ''];
      if (!row) { start = Math.floor(Math.random() * (units.length - rung.k)); row = tbl[rung.k ? units.slice(start, start + rung.k).join('\u0001') : '']; }
      res.push(pickFrom(row));
    }
    res = res.slice(rung.k);
    return { text: rung.unit === 'letter' ? res.join('') : res.join(' '), contexts: Object.keys(tbl).length, size: units.length };
  }

  onLab('shannon', function (el) {
    var article = window.LF_ARTICLE_TEXT || '';
    var st = { rung: 0, source: article ? 'article' : 'paste', pasted: '' };
    var root;
    function corpus() { return st.source === 'article' ? article : st.pasted; }
    function fmt(n) { return n.toLocaleString('en-US'); }
    // Score a longer sample, so the numbers are steady: how many "words" are real words from
    // the text, and how much of the output is a run of five words copied straight from it.
    function score(rung, text) {
      var src = wordsOf(lettersOf(text)), known = {}, runs = {}, real = 0, all = 0, copied = 0, n = 0;
      src.forEach(function (w, i) { known[w] = 1; if (i >= 4) runs[src.slice(i - 4, i + 1).join(' ')] = 1; });
      var out = wordsOf(lettersOf(chainGenerate(text, rung, rung.unit === 'letter' ? 6000 : 1200).text));
      out.forEach(function (w, i) {
        if (w.length > 1) { all++; if (known[w]) real++; }
        if (i >= 4) { n++; if (runs[out.slice(i - 4, i + 1).join(' ')]) copied++; }
      });
      el.querySelector('.lf-chain-score').innerHTML = [['Real words', all ? real / all : 0], ['Copied from the text', n ? copied / n : 0]].map(function (x) {
        var p = Math.round(x[1] * 100);
        return '<div class="lf-bar-row"><span class="lf-bar-lbl">' + x[0] + '</span><span class="lf-bar"><span style="width:' + p + '%"></span></span><span class="lf-bar-val">' + p + '%</span></div>'; }).join('');
    }
    function run() {
      var rung = RUNGS[st.rung], text = corpus();
      if (rung.k >= 0 && wordsOf(text).length < 30) {
        root.bw.setOut('Paste at least a paragraph or two of text first. The more text, the better the chains.');
        root.bw.setInfo('');
        el.querySelector('.lf-chain-score').innerHTML = '';
        return;
      }
      var r = chainGenerate(text, rung, rung.unit === 'letter' ? 240 : 40);
      root.bw.setOut(r.text);
      score(rung, text);
      root.bw.setInfo(rung.note + (r.size ? ' Learned from ' + fmt(r.size) + ' ' + rung.unit + 's of text, with ' + fmt(r.contexts) + ' different contexts counted.' : ''));
    }
    var sources = article ? ['This article', 'Paste your own text'] : ['Paste your own text'];
    root = place(el, {
      t: 'div', a: { class: 'lf-panel lf-shannon lf-build' }, c: [
        title('How far should it look back?'),
        { t: 'div', a: { class: 'lf-row' }, c: [
          { t: 'span', a: { class: 'lf-label' }, c: 'Choose by' },
          LF.chips(RUNGS.map(function (r) { return r.label; }), function (it, i) { st.rung = i; run(); }, { active: st.rung, toggle: true })
        ] },
        { t: 'div', a: { class: 'lf-panel-title' }, c: 'Generated text' },
        { t: 'p', a: { class: 'lf-chain-out' }, c: '' },
        { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
          { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: run }, c: 'Generate' }
        ] },
        { t: 'p', a: { class: 'lf-note lf-chain-info' }, c: '' },
        title('How English-like is it?'),
        { t: 'div', a: { class: 'lf-chain-score' }, c: '' },
        title('Learn from different text'),
        { t: 'div', a: { class: 'lf-row' }, c: [
          { t: 'span', a: { class: 'lf-label' }, c: 'Learn from' },
          LF.chips(sources, function (it, i) {
            st.source = article && i === 0 ? 'article' : 'paste';
            el.querySelector('.lf-paste').hidden = st.source !== 'paste';
            run();
          }, { active: 0, toggle: true })
        ] },
        { t: 'label', a: st.source === 'paste' ? { class: 'lf-field lf-paste' } : { class: 'lf-field lf-paste', hidden: 'hidden' }, c: [
          { t: 'span', c: 'Your text (it stays in this page)' },
          { t: 'textarea', a: { rows: 5, placeholder: 'Paste a few paragraphs of anything: an email thread, a report, a chapter of a book.',
            oninput: function (e) { st.pasted = e.target.value; } } }
        ] }
      ],
      o: { type: 'lf-shannon', slots: { out: '.lf-chain-out', info: '.lf-chain-info' } }
    });
    run();
  });

  // ====================================================================
  // 1. ELIZA
  // ====================================================================
  var REFLECT = { i: 'you', me: 'you', my: 'your', am: 'are', mine: 'yours', myself: 'yourself', you: 'I', your: 'my', yours: 'mine', are: 'am', "i'm": 'you are', "i've": 'you have' };
  function reflect(s) {
    return s.replace(/[.!?]+$/, '').split(/\s+/).map(function (w) {
      var k = w.toLowerCase();
      return REFLECT.hasOwnProperty(k) ? REFLECT[k] : w;
    }).join(' ');
  }
  var RULES = [
    { id: 1, pattern: 'I am (X)', re: /\bi(?: am|'m) (.+)/i, replies: ['How long have you been {X}?', 'Why do you tell me you are {X}?'] },
    { id: 2, pattern: 'I feel (X)', re: /\bi feel (.+)/i, replies: ['Do you often feel {X}?', 'What makes you feel {X}?'] },
    { id: 3, pattern: 'my (manager | boss | team | client | family word)', re: /\bmy (manager|boss|team|client|mother|father|wife|husband|partner|family)\b/i, replies: ['Tell me more about your {X}.', 'How do you get along with your {X}?'] },
    { id: 4, pattern: 'I want / need (X)', re: /\bi (?:want|need) (.+)/i, replies: ['What would it mean to you if you got {X}?', 'Why do you want {X}?'] },
    { id: 5, pattern: 'can you (X)', re: /\b(?:can|could) you (.+)/i, replies: ['Why do you ask whether I can {X}?', 'Perhaps you would like to be able to {X} yourself.'] },
    { id: 6, pattern: '... because ...', re: /\bbecause\b/i, replies: ['Is that the real reason?', 'What other reasons come to mind?'] },
    { id: 7, pattern: 'always / never', re: /\b(always|never)\b/i, replies: ['Can you think of a specific example?', 'Really, {X}?'] },
    { id: 8, pattern: 'AI / computer / machine', re: /\b(ai|computers?|machines?|chatgpt|llms?|robots?)\b/i, replies: ['Do computers worry you?', 'What do you think about machines that talk?'] },
    { id: 9, pattern: 'ends with ?', re: /\?\s*$/, replies: ['Why do you ask?', 'What answer would please you most?'] },
    { id: 10, pattern: '(anything else)', re: /.*/, replies: ['Please go on.', 'I see. Tell me more.', 'How does that make you feel?'] }
  ];
  var turnCount = 0;
  // Rules the reader writes: [phrase to look for, reply]. They are checked before the built-in ten.
  var MINE_START = [['server', 'How long has the server been down?'], ['budget', 'How much was the budget cut?'], ['sleep', 'What is keeping you awake?']];
  var mine = MINE_START.map(function (r) { return r.slice(); });
  function elizaReply(input) {
    for (var k = 0; k < mine.length; k++) {
      var want = mine[k][0].trim().toLowerCase();
      if (want && input.toLowerCase().indexOf(want) >= 0) return { mine: k + 1, phrase: want, capture: '', reply: mine[k][1] || '(no reply written)' };
    }
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], m = r.re.exec(input);
      if (!m) continue;
      var x = m[1] !== undefined ? reflect(m[1]) : '';
      var reply = r.replies[turnCount++ % r.replies.length].replace('{X}', x);
      return { rule: r.id, capture: x, reply: reply };
    }
  }

  // The rules table as a component: el.bw.fire(ruleId, capture) highlights a row
  // and explains the match in the note slot.
  function rulesList(rules) {
    return {
      t: 'div', c: [
        { t: 'ol', a: { class: 'lf-rules' }, c: rules.map(function (r) {
          return { t: 'li', a: { 'data-rule': r.id }, c: [
            { t: 'code', c: r.pattern },
            { t: 'span', c: ' → ' + r.replies[0].replace('{X}', 'X') }
          ] };
        }) },
        { t: 'p', a: { class: 'lf-note lf-rules-note' }, c: 'Send a message to see which rule fires.' }
      ],
      o: {
        type: 'lf-rules',
        slots: { note: '.lf-rules-note' },
        handle: {
          fire: function (el, id, capture) {
            var rows = el.querySelectorAll('li');
            for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('is-fired', rows[i].getAttribute('data-rule') === String(id));
            el.bw.setNote('Rule ' + id + ' matched first.' + (capture
              ? ' It captured "' + capture + '" (with pronouns swapped) and dropped it into a template.'
              : ' It has no capture, so the reply is a canned line.'));
          }
        }
      }
    };
  }

  // Each message has the kind of answer it needs. "trap" messages use the same words with no problem in them.
  var ELIZA_TEST = [
    { text: 'The server crashed again.', want: 1 }, { text: 'Our budget was cut.', want: 2 }, { text: "I can't sleep.", want: 3 },
    { text: 'The server at lunch was lovely.', trap: 1 }, { text: 'Our budget is healthy this year.', trap: 1 }, { text: 'The baby can finally sleep.', trap: 1 }
  ];
  var ELIZA_FIX = ['crashed', 'was cut', "can't sleep"];
  onLab('eliza', function (el) {
    var suggestions = ['The server is down.', 'I am worried about the project deadline.', 'My manager keeps changing the scope.', 'Our releases are always late.'];
    var chat, rules, input, tested = false, note = '';
    var $ = function (q) { return el.querySelector(q); };
    function safe(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

    function send(text) {
      text = (text || '').trim();
      if (!text) return;
      var r = elizaReply(text);
      chat.bw.add({ who: 'you', text: text });
      chat.bw.add({ who: 'eliza', label: r.mine ? 'ELIZA · your rule ' + r.mine : 'ELIZA · rule ' + r.rule, text: r.reply });
      if (r.mine) { rules.bw.fire(0, ''); rules.bw.setNote('Your rule ' + r.mine + ' matched first, because the message contains "' + r.phrase + '".'); }
      else rules.bw.fire(r.rule, r.capture);
      input.value = '';
    }
    function results() { return ELIZA_TEST.map(function (m) { var r = elizaReply(m.text); return { m: m, r: r, ok: m.trap ? !r.mine : r.mine === m.want }; }); }
    function goals(res) {
      var hit = res.filter(function (x) { return !x.m.trap && x.ok; }).length, bad = res.filter(function (x) { return x.m.trap && !x.ok; });
      return [
        { ok: hit === 3, name: 'Answer the three problems', got: hit + ' of 3 got the reply you wrote for them.', hint: 'One of the problems is not reaching your rule. Copy a word or two from the message into the box on the left, exactly as it is written.' },
        { ok: !bad.length, name: 'Stay quiet when there is no problem', got: bad.length ? bad.length + ' of 3 harmless messages set off a rule. ELIZA told someone who said "' + bad[0].m.text + '" this: "' + safe(bad[0].r.reply) + '"' : 'none of the harmless messages set off your rules.',
          hint: 'A word such as "server" says what the message mentions, not that anything is wrong. Look for the words that carry the problem, such as "crashed".' }
      ];
    }
    function draw() {
      $('.lf-el-note').innerHTML = note;
      if (!tested) { $('.lf-el-result').innerHTML = '<p>Not tested yet. Press Test my rules.</p>'; return; }
      var res = results();
      $('.lf-el-result').innerHTML = goalList(goals(res), 'Now talk to it in step 3, and say the same thing another way.') + '<div class="lf-scroll"><table><thead><tr><th>Someone types</th><th>ELIZA replies</th></tr></thead><tbody>' +
        res.map(function (x) { return '<tr><td>' + x.m.text + '</td><td>' + safe(x.r.reply) + (x.r.mine ? '' : ' <em>(a stock line)</em>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    function setPhrases(list) { list.forEach(function (v, i) { mine[i][0] = v; $('.lf-el-p' + i).value = v; }); }

    place(el, { t: 'div', c: [
      { t: 'div', a: { class: 'lf-panel lf-build' }, c: [
        title('Step 1. Write three rules'),
        mine.map(function (m, i) {
          return { t: 'div', a: { class: 'lf-rule-row' }, c: [
            { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: 'If the message contains' }, { t: 'input', a: { type: 'text', class: 'lf-el-p' + i, value: m[0], oninput: function (e) { mine[i][0] = e.target.value; tested = false; note = ''; draw(); } } }] },
            { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: 'Reply with' }, { t: 'input', a: { type: 'text', class: 'lf-el-r' + i, value: m[1], oninput: function (e) { mine[i][1] = e.target.value; tested = false; note = ''; draw(); } } }] }] };
        }),
        title('Step 2. Test them on six messages'),
        { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
          button('Test my rules', function () { tested = true; note = ''; draw(); }, true),
          button('Give me a hint', function () { tested = true; note = noteBox('Hint', firstHint(goals(results()))); draw(); }),
          button('Show a solution', function () { setPhrases(ELIZA_FIX); tested = true; note = noteBox('One solution', 'look for &quot;crashed&quot;, &quot;was cut&quot; and &quot;can\'t sleep&quot;. These phrases carry the problem, so the harmless messages no longer set off a rule. It works for these six messages and no others.'); draw(); }),
          button('Start over', function () { setPhrases(MINE_START.map(function (x) { return x[0]; })); MINE_START.forEach(function (x, i) { mine[i][1] = x[1]; $('.lf-el-r' + i).value = x[1]; }); tested = false; note = ''; draw(); })] },
        { t: 'div', a: { class: 'lf-el-note', 'aria-live': 'polite' }, c: '' },
        { t: 'div', a: { class: 'lf-el-result', 'aria-live': 'polite' }, c: '' }
      ] },
      { t: 'div', a: { class: 'lf-lab-grid', style: 'margin-top:1rem' }, c: [
        LF.panel('Step 3. Talk to it', [
          LF.chatLog([{ who: 'eliza', label: 'ELIZA', text: 'Hello. What is on your mind today?' }]),
          { t: 'div', a: { class: 'lf-chat-input' }, c: [
            { t: 'input', a: { id: 'eliza-in', type: 'text', placeholder: 'Type something and press Enter', 'aria-label': 'Message to ELIZA',
              onkeydown: function (e) { if (e.key === 'Enter') send(e.target.value); } } },
            { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: function () { send(input.value); } }, c: 'Send' }
          ] },
          LF.chips(suggestions, function (s) { send(s); })
        ]),
        LF.panel('The built-in rules, checked after yours', [rulesList(RULES)])
      ] }
    ] });
    chat = el.querySelector('.bw_is_component_lf-chat');
    rules = el.querySelector('.bw_is_component_lf-rules');
    input = el.querySelector('#eliza-in');
    draw();
  });

  // ====================================================================
  // 2. The guessing machine: a tiny trigram model with temperature
  // ====================================================================
  var CORPUS = [
    'The client meeting has been moved to Thursday at ten. The project team will review the plan before the meeting.',
    'The client wants a clear plan and a clear budget. Our team will send the plan to the client on Monday.',
    'The meeting has been moved before, so the team will confirm the time with the client.',
    'The project is on track and the budget is on track. The team will review the budget with the client at the meeting.',
    'The new plan is simple. The team will build the first version, test it with the client, and then review the results.',
    'The client likes the first version. The project manager will send the notes after the meeting.',
    'The notes will list the decisions, the risks and the next steps.',
    'The next steps are to finish the design, review the budget and plan the launch.',
    'The launch is planned for the end of the quarter. The team is confident the launch will go well.',
    'The client asked for a demo at the next meeting. Our team will prepare the demo and send the agenda before the meeting.',
    'The agenda will cover the demo, the budget and the launch plan. The meeting will end with a review of the next steps.'
  ].join(' ');

  function tokenize(s) { return (s.toLowerCase().match(/[a-z']+|[.,]/g) || []); }
  var TOK = tokenize(CORPUS);
  var uni = {}, bi = {}, tri = {};
  function bump(tbl, k, w) { (tbl[k] = tbl[k] || {})[w] = (tbl[k][w] || 0) + 1; }
  TOK.forEach(function (w, i) {
    uni[w] = (uni[w] || 0) + 1;
    if (i > 0) bump(bi, TOK[i - 1], w);
    if (i > 1) bump(tri, TOK[i - 2] + ' ' + TOK[i - 1], w);
  });

  // Blend three counts: what followed the last two words, what followed the last word, and how
  // common each word is overall. The longest match counts most, and every word keeps a small chance.
  function distribution(tokens, T) {
    var n = tokens.length, last = n ? tokens[n - 1] : null, k2 = n >= 2 ? tokens[n - 2] + ' ' + last : null;
    var parts = [[uni, 0.03]], used = { level: 'no match, so overall word frequency', ctx: '' };
    if (last && bi[last]) { parts.push([bi[last], 0.12]); used = { level: 'the last word', ctx: last }; }
    if (k2 && tri[k2]) { parts.push([tri[k2], 0.85]); used = { level: 'the last two words', ctx: k2 }; }
    var share = parts.reduce(function (a, p) { return a + p[1]; }, 0), base = {};
    parts.forEach(function (p) {
      var sum = 0, w; for (w in p[0]) sum += p[0][w];
      for (w in p[0]) base[w] = (base[w] || 0) + p[1] / share * p[0][w] / sum;
    });
    var words = Object.keys(base), weights;
    if (T <= 0) { // greedy: all weight on the top word
      var top = words.reduce(function (a, w) { return base[w] > base[a] ? w : a; }, words[0]);
      weights = words.map(function (w) { return w === top ? 1 : 0; });
    } else weights = words.map(function (w) { return Math.pow(base[w], 1 / T); });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var items = words.map(function (w, i) { return { w: w, p: weights[i] / total, raw: base[w] }; })
      .sort(function (a, b) { return b.p - a.p; });
    return { items: items, used: used };
  }
  function sample(items) {
    var r = Math.random(), acc = 0;
    for (var i = 0; i < items.length; i++) { acc += items[i].p; if (r <= acc) return items[i].w; }
    return items[items.length - 1].w;
  }
  function detok(tokens) {
    var s = '', cap = true;
    tokens.forEach(function (t) {
      var w = cap && /[a-z]/.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : t;
      s += (/^[.,]$/.test(t) || !s) ? w : ' ' + w;
      cap = t === '.';
    });
    return s;
  }

  // Tokens so far, as chips. el.bw.set(tokens, freshIndex)
  function tokenStrip(tokens) {
    function chipsFor(list, fresh) {
      return list.map(function (t, i) {
        return { t: 'span', a: { class: 'lf-tok' + (i === fresh ? ' is-new' : '') + (i >= list.length - 2 ? ' is-ctx' : '') }, c: t };
      });
    }
    return {
      t: 'div', c: [
        { t: 'div', a: { class: 'lf-tokens' }, c: chipsFor(tokens, -1) },
        { t: 'p', a: { class: 'lf-readable' }, c: detok(tokens) }
      ],
      o: {
        type: 'lf-tokstrip',
        slots: { readable: '.lf-readable' },
        handle: {
          set: function (el, list, fresh) {
            bw.mount(el.querySelector('.lf-tokens'), chipsFor(list, fresh));
            el.bw.setReadable(detok(list));
          }
        }
      }
    };
  }

  var PREDICT_T = 0.8, PREDICT_KINDS = 20, PREDICT_ODD = 0.1;
  onLab('predict', function (el) {
    var starts = ['Our team will', 'The client meeting', 'The project is', 'The launch'];
    var st = { tokens: tokenize(starts[0]), T: 0, timer: null, start: starts[0], tested: false, note: '' };
    var strip, bars, root;

    function tempLabel(T) {
      if (T <= 0) return '0 (always the top word)';
      if (T < 0.5) return T.toFixed(1) + ' (cautious)';
      if (T <= 1.0) return T.toFixed(1) + ' (balanced)';
      return T.toFixed(1) + ' (adventurous)';
    }
    function barItems(d) {
      return d.items.slice(0, 8).map(function (it) {
        return { label: it.w, value: it.p, text: (it.p * 100).toFixed(it.p < 0.1 ? 1 : 0) + '%' };
      });
    }
    // Write 200 short endings at this temperature. Show five, and measure all of them:
    // how often they differ, and how often a word was picked that the model itself rated unlikely.
    function trial() {
      var seen = {}, texts = [], odd = 0, picks = 0;
      for (var k = 0; k < 200; k++) {
        var t = tokenize(st.start);
        for (var i = 0; i < 10; i++) {
          var items = distribution(t, st.T).items, w = sample(items);
          picks++; if (items.filter(function (x) { return x.w === w; })[0].raw < 0.03) odd++;
          t.push(w); if (w === '.') break;
        }
        var s = detok(t); if (!seen[s]) { seen[s] = 1; texts.push(s); } if (k < 5) seen['#' + k] = s;
      }
      return { kinds: texts.length, odd: odd / picks, show: [0, 1, 2, 3, 4].map(function (k) { return seen['#' + k]; }) };
    }
    function goals(r) {
      return [
        { ok: r.kinds >= PREDICT_KINDS, name: 'Do not write the same thing every time', got: r.kinds === 1 ? 'all 200 endings were identical.' : 'there were ' + r.kinds + ' different endings in 200 tries.', hint: 'It nearly always takes the top word, so it keeps writing the same sentence. Raise the temperature.' },
        { ok: r.odd <= PREDICT_ODD, name: 'Do not drift into odd choices', got: Math.round(r.odd * 100) + '% of the words picked were long shots, words the model gave less than a 3% chance.', hint: 'It is picking too many words the model rated as unlikely. Lower the temperature.' }
      ];
    }
    function showTest() {
      el.querySelector('.lf-pr-note').innerHTML = st.note;
      el.querySelector('.lf-pr-result').innerHTML = st.tested ? goalList(goals(st.result), 'It varies, and it stays close to what it learned.') + '<div class="lf-panel-title">Five of its endings</div><ul>' + st.result.show.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '<p>Not tested yet at this temperature. Press Write some endings.</p>';
    }
    function setT(v) { st.T = v; el.querySelector('#temp-range').value = v; }
    function test() { st.tested = true; st.result = trial(); }
    // Refresh only the parts that depend on the current text and temperature.
    function show(fresh) {
      var d = distribution(st.tokens, st.T);
      strip.bw.set(st.tokens, fresh === undefined ? -1 : fresh);
      bars.bw.update(barItems(d));
      root.bw.setContext('(looking at ' + d.used.level + (d.used.ctx ? ': "' + d.used.ctx + '"' : '') + ')');
      root.bw.setMore(d.items.length > 8 ? '+ ' + (d.items.length - 8) + ' more candidates with smaller probabilities' : '');
      root.bw.setTemp(tempLabel(st.T));
      showTest();
      root.bw.setAuto(st.timer ? 'Stop' : 'Generate 15 words');
    }
    function step() {
      var d = distribution(st.tokens, st.T);
      var w = sample(d.items);
      bars.bw.pick(w);                                  // show which bar was picked
      setTimeout(function () { st.tokens.push(w); show(st.tokens.length - 1); }, 450);
    }
    function stop() { if (st.timer) { clearInterval(st.timer); st.timer = null; } }
    function auto() {
      stop(); var n = 0;
      st.timer = setInterval(function () { if (++n > 14) { stop(); show(); return; } step(); }, 750);
      show();
    }
    function restart(s) { stop(); st.start = s; st.tested = false; st.note = ''; st.tokens = tokenize(s); show(); }

    root = place(el, {
      t: 'div', a: { class: 'lf-panel lf-predict lf-build' }, c: [
        title('Step 1. Watch it pick one word at a time'),
        { t: 'div', a: { class: 'lf-row' }, c: [
          { t: 'span', a: { class: 'lf-label' }, c: 'Start with' },
          LF.chips(starts, function (s) { restart(s); }, { active: 0, toggle: true })
        ] },
        tokenStrip(st.tokens),
        { t: 'p', c: ['Its options for the next word ', { t: 'span', a: { class: 'lf-muted lf-ctx' }, c: '' }] },
        LF.barChart([]),
        { t: 'p', a: { class: 'lf-muted lf-more' }, c: '' },
        { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
          { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: function () { stop(); step(); } }, c: 'Pick next word' },
          { t: 'button', a: { class: 'lf-btn lf-btn-light lf-auto', type: 'button', onclick: function () { if (st.timer) { stop(); show(); } else auto(); } }, c: 'Generate 15 words' },
          button('Clear the text', function () { stop(); st.tokens = tokenize(st.start); show(); })
        ] },
        title('Step 2. Set the temperature'),
        { t: 'label', a: { class: 'lf-field' }, c: [
          { t: 'span', c: ['Temperature ', { t: 'strong', a: { class: 'lf-temp-val' }, c: '' }] },
          { t: 'input', a: { id: 'temp-range', type: 'range', min: 0, max: 2, step: 0.1, value: st.T, 'aria-label': 'Temperature',
            oninput: function (e) { st.T = parseFloat(e.target.value); st.tested = false; st.note = ''; show(); } } }
        ] },
        title('Step 3. Test it'),
        { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
          button('Write some endings', function () { test(); st.note = ''; show(); }, true),
          button('Give me a hint', function () { test(); st.note = noteBox('Hint', firstHint(goals(st.result))); show(); }),
          button('Show a solution', function () { setT(PREDICT_T); test(); st.note = noteBox('One solution', 'a temperature of ' + PREDICT_T + '. The likely words still win most of the time, and the less likely ones get a turn now and then. The best setting depends on the job, and lower is usual when the wording has to be predictable.'); show(); }),
          button('Start over', function () { setT(0); st.tested = false; st.note = ''; show(); })] },
        { t: 'div', a: { class: 'lf-pr-note', 'aria-live': 'polite' }, c: '' },
        { t: 'div', a: { class: 'lf-pr-result', 'aria-live': 'polite' }, c: '' }
      ],
      o: { type: 'lf-predict', slots: { context: '.lf-ctx', more: '.lf-more', temp: '.lf-temp-val', auto: '.lf-auto' } }
    });
    strip = el.querySelector('.bw_is_component_lf-tokstrip');
    bars = el.querySelector('.bw_is_component_lf-bars');
    show();
  });

  // ====================================================================
  // 3. On the wire: one request and response, step by step
  // ====================================================================
  var SYS = "You help Leapfrog's sales team explain technology to clients. Answer in under 80 words.";
  var USER = 'What is a large language model, in one paragraph?';
  var ANSWER = 'A large language model is software trained on a very large amount of text to predict what words come next. Because it has seen so much writing, it can draft, summarize, translate and answer questions in plain language. It does not look facts up. It generates likely text, so its answers are usually useful and need checking when accuracy matters.';
  var REQ = JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'system', content: SYS }, { role: 'user', content: USER }], temperature: 0.3, max_tokens: 200 }, null, 2);
  var HEADERS = 'POST /v1/chat/completions HTTP/1.1\nHost: api.openai.com\nAuthorization: Bearer sk-...   (the application\'s key, never the user\'s)\nContent-Type: application/json\nContent-Length: 312';
  var RES = JSON.stringify({ id: 'chatcmpl-9x2k', object: 'chat.completion', model: 'gpt-4o-mini', choices: [{ index: 0, message: { role: 'assistant', content: ANSWER }, finish_reason: 'stop' }], usage: { prompt_tokens: 41, completion_tokens: 68, total_tokens: 109 } }, null, 2);

  var WIRE_STEPS = [
    { title: 'You type a question', box: 0, text: 'You type a question into a chat window. At this point it is just text in a browser or an app.', panel: 'ask' },
    { title: 'The application builds the request', box: 1, packet: [0, 1, 'text'], text: 'The application takes your text and wraps it. It adds a system prompt you never see, picks the model, and sets the temperature and a length limit. Your words become the user message.', panel: 'request', marks: ['"role": "system"', '"role": "user"', '"content"'] },
    { title: 'It sends an HTTPS POST', box: 1, packet: [1, 2, 'messages[ ]'], text: 'The request goes to the model provider as an ordinary HTTPS POST. The API key belongs to the application. The model only ever sees the JSON body.', panel: 'headers', marks: ['POST', 'Authorization'] },
    { title: 'The model runs its prediction loop', box: 2, text: 'The model reads all the tokens in the messages array and generates the answer one token at a time, each one appended before the next is predicted.', panel: 'stream' },
    { title: 'The response comes back', box: 1, packet: [2, 1, 'choices[0]'], text: 'The answer comes back as JSON. The message has the role assistant, finish_reason says why it stopped, and usage is the token count you pay for.', panel: 'response', marks: ['"role": "assistant"', '"finish_reason"', '"prompt_tokens"', '"completion_tokens"', '"total_tokens"'] },
    { title: 'The application shows the answer', box: 0, packet: [1, 0, 'text'], text: 'The application pulls the text out of choices[0].message.content and shows it to you. If it wants to continue the conversation, it has to keep this message and send it again next time. That is Article 3.', panel: 'meter' }
  ];
  var BOX_X = [40, 380, 720], BOX_W = 200;


  // The three-box diagram as a component.
  //   el.bw.activate(i)            highlight one box
  //   el.bw.send(from, to, label)  animate a packet from one box to another
  function wireDiagram(C) {
    var names = [['You', 'browser or app'], ['The application', 'middleware'], ['Model API', 'the LLM']];
    var fills = [C.merino, C.abyss, C.green], tf = [C.abyss, C.white, C.white];
    return {
      t: 'svg', a: { viewBox: '0 0 960 180', class: 'lf-svg lf-wire-svg', role: 'img', 'aria-label': 'You, the application, and the model API' }, c: [
        { t: 'line', a: { x1: 240, y1: 85, x2: 380, y2: 85, stroke: C.ivory, 'stroke-width': 4, 'stroke-dasharray': '6 8' } },
        { t: 'line', a: { x1: 580, y1: 85, x2: 720, y2: 85, stroke: C.ivory, 'stroke-width': 4, 'stroke-dasharray': '6 8' } },
        names.map(function (n, i) {
          return { t: 'g', a: { class: 'lf-wbox', 'data-box': i }, c: [
            { t: 'rect', a: { x: BOX_X[i], y: 40, width: BOX_W, height: 90, rx: 14, fill: fills[i], stroke: i === 0 ? C.ivory : fills[i], 'stroke-width': 2 } },
            { t: 'text', a: { x: BOX_X[i] + 100, y: 80, 'text-anchor': 'middle', class: 'lf-t-label', fill: tf[i] }, c: n[0] },
            { t: 'text', a: { x: BOX_X[i] + 100, y: 104, 'text-anchor': 'middle', class: 'lf-t-small', fill: tf[i] }, c: n[1] }
          ] };
        }),
        { t: 'g', a: { class: 'lf-wpacket', style: 'opacity:0' }, c: [
          { t: 'rect', a: { x: -70, y: 69, width: 140, height: 32, rx: 16, fill: C.sun } },
          { t: 'text', a: { x: 0, y: 91, 'text-anchor': 'middle', class: 'lf-t-mono-s', fill: C.abyss }, c: '' }
        ] }
      ],
      o: {
        type: 'lf-wire-diagram',
        handle: {
          activate: function (el, i) {
            var boxes = el.querySelectorAll('.lf-wbox');
            for (var k = 0; k < boxes.length; k++) boxes[k].classList.toggle('is-active', k === i);
          },
          send: function (el, from, to, label) {
            // Travel from the center of one box to the center of the next, then fade as it arrives.
            var p = el.querySelector('.lf-wpacket');
            var a = BOX_X[from] + BOX_W / 2, b = BOX_X[to] + BOX_W / 2;
            p.querySelector('text').textContent = label;
            p.style.transition = 'none';
            p.style.transform = 'translateX(' + a + 'px)';
            p.style.opacity = '1';
            void p.getBoundingClientRect();
            p.style.transition = 'transform 1.2s cubic-bezier(.4,0,.2,1), opacity .4s ease 1.2s';
            p.style.transform = 'translateX(' + b + 'px)';
            p.style.opacity = '0';
          }
        }
      }
    };
  }

  onLab('wire', function (el) {
    var C = (window.LFFigures && window.LFFigures.colors) || {};
    var streamTimer = null;

    function body(s) {
      var parts = [{ t: 'p', c: s.text }];
      if (s.panel === 'ask') parts.push(LF.chatLog([{ who: 'you', text: USER }], { short: true }));
      if (s.panel === 'request') parts.push(LF.codeBlock(REQ, { lang: 'json', marks: s.marks }));
      if (s.panel === 'headers') parts.push(LF.codeBlock(HEADERS, { lang: 'http', marks: s.marks }), { t: 'p', a: { class: 'lf-muted' }, c: 'The body is the JSON from the previous step.' });
      if (s.panel === 'response') parts.push(LF.codeBlock(RES, { lang: 'json', marks: s.marks }));
      if (s.panel === 'stream') parts.push({ t: 'div', a: { class: 'lf-stream' }, c: [
        { t: 'div', a: { class: 'lf-stream-text' }, c: '' },
        { t: 'div', a: { class: 'lf-stream-meta' }, c: ['completion tokens: ', { t: 'strong', a: { class: 'lf-stream-count' }, c: '0' }] }
      ] });
      if (s.panel === 'meter') parts.push(
        LF.chatLog([{ who: 'you', text: USER }, { who: 'eliza', text: ANSWER }], { short: true }),
        { t: 'div', a: { class: 'lf-panel-title' }, c: 'Token bill for this request' },
        LF.tokenMeter([{ label: '41 in', value: 41, cls: 'is-in' }, { label: '68 out', value: 68, cls: 'is-out' }],
          '109 tokens in total, about 0.09 percent of a 128,000 token context window. A long conversation or a pasted document changes that picture quickly.')
      );
      return { t: 'div', c: parts };
    }

    // Fake the token-by-token stream for the "prediction loop" step.
    function stream(stepEl) {
      var words = ANSWER.split(' '), n = 0;
      var out = stepEl.querySelector('.lf-stream-text'), cnt = stepEl.querySelector('.lf-stream-count');
      streamTimer = setInterval(function () {
        n++;
        out.textContent = words.slice(0, n).join(' ');
        cnt.textContent = String(Math.min(68, Math.round(n * 68 / words.length)));
        if (n >= words.length) { clearInterval(streamTimer); streamTimer = null; }
      }, 70);
    }

    var diagram;
    place(el, {
      t: 'div', a: { class: 'lf-panel lf-wire' }, c: [
        wireDiagram(C),
        LF.stepper({
          id: 'wire', steps: WIRE_STEPS, renderBody: body,
          onStep: function (s, i, stepEl) {
            if (streamTimer) { clearInterval(streamTimer); streamTimer = null; }
            if (!diagram) return;                       // first render runs before the diagram is wired
            diagram.bw.activate(s.box);
            if (s.packet) diagram.bw.send(s.packet[0], s.packet[1], s.packet[2]);
            if (s.panel === 'stream') stream(stepEl);
          }
        })
      ]
    });
    diagram = el.querySelector('.bw_is_component_lf-wire-diagram');
    diagram.bw.activate(WIRE_STEPS[0].box);
  });

  // ====================================================================
  // 4. What the model is told. The reader chooses what goes into the request.
  // The answers are written for this lab. They follow from what was included.
  // ====================================================================
  var PARTS = [
    { key: 'rules', label: 'How to answer', about: 'be friendly, two sentences at most', tokens: 25, text: "You help customers of Harbor Lane, an online store. Be friendly and answer in two sentences at most." },
    { key: 'policy', label: 'The returns policy', about: 'one short paragraph', tokens: 45, text: 'Returns policy: items can be returned within 30 days of delivery. Headphones must be unopened.' },
    { key: 'order', label: "This customer's order", about: 'what they bought and when it arrived', tokens: 35, text: 'Order 5521: wireless headphones, delivered December 4.' },
    { key: 'book', label: 'The whole staff handbook', about: '60 pages, and the returns policy is in there somewhere', tokens: 30000, text: 'Staff handbook: (60 pages, about 30,000 tokens, including the returns policy)' }
  ];
  var ASK = 'Can I still return the headphones I bought?', ASK_TOKENS = 15;
  onLab('builder', function (el) {
    var on = {}, fmt = 'openai', sent = false, note = '', json;
    var $ = function (q) { return el.querySelector(q); };
    var FORMATS = { openai: 'OpenAI format', anthropic: 'Anthropic format' }, keys = Object.keys(FORMATS);
    function system() { return PARTS.filter(function (p) { return on[p.key]; }).map(function (p) { return p.text; }).join('\n'); }
    function body() {
      var sys = system(), user = { role: 'user', content: ASK };
      if (fmt === 'anthropic') return sys ? { model: 'claude-haiku-5-5', max_tokens: 200, system: sys, messages: [user] } : { model: 'claude-haiku-5-5', max_tokens: 200, messages: [user] };
      return { model: 'gpt-4o-mini', max_tokens: 200, messages: sys ? [{ role: 'system', content: sys }, user] : [user] };
    }
    function tokens() { return ASK_TOKENS + PARTS.reduce(function (a, p) { return a + (on[p.key] ? p.tokens : 0); }, 0); }
    function answer() {
      var policy = on.policy || on.book, a = policy && on.order ? 'Yes. Your headphones arrived on December 4, so you can return them until January 3, as long as the box is unopened.'
        : policy ? 'You can return headphones within 30 days of delivery if the box is unopened. When did yours arrive?'
        : on.order ? 'Your headphones were delivered on December 4. Whether you can return them depends on the store\'s returns policy, which I do not have.'
        : 'That depends on where you bought them. Many stores accept returns within a few weeks, so check your receipt or the store\'s website.';
      return on.rules ? a : a + ' In general, it helps to keep the original packaging, any accessories and your proof of purchase. Some stores also charge a restocking fee, and refunds can take several days to appear. If the item is faulty, different rules may apply. Let me know if you would like help writing a return request.';
    }
    function goals() {
      return [
        { ok: !!(on.policy || on.book), name: "Use the store's own policy", got: on.policy || on.book ? 'the answer follows the 30 day rule.' : 'the model was never told the policy, so it spoke in general terms.', hint: 'The model does not know this store. Include something that tells it the returns policy.' },
        { ok: !!on.order, name: "Know this customer's order", got: on.order ? 'it knows when the headphones arrived.' : 'it cannot see what was bought or when it arrived.', hint: 'The model cannot look anything up. The application has to find the order and put it in the request.' },
        { ok: !!on.rules, name: 'Keep it short', got: on.rules ? 'the answer is one or two sentences.' : 'nobody asked for a short answer, so it ran on.', hint: 'Say how you want the answer. Include the instructions on how to answer.' },
        { ok: tokens() < 1000, name: 'Keep the request under 1,000 tokens', got: 'this request is about ' + tokens().toLocaleString('en-US') + ' tokens.', hint: 'The handbook does the job, but you pay for all 60 pages on every question. Leave it out and send only the paragraph that matters.' }
      ];
    }
    function draw() {
      PARTS.forEach(function (p) { $('.lf-rq-' + p.key).checked = !!on[p.key]; });
      $('.lf-rq-note').innerHTML = note;
      $('.lf-rq-result').innerHTML = !sent ? '<p>Not sent yet. Press Send the request.</p>' : '<div class="lf-panel-title">The answer (written for this lab)</div><p class="lf-answer">' + answer() + '</p>' + goalList(goals(), 'The model did not get smarter. It was told what it needed to know.');
      json.bw.setCode(JSON.stringify(body(), null, 2), [fmt === 'openai' ? '"role": "system"' : '"system"']);
    }
    place(el, { t: 'div', a: { class: 'lf-panel lf-build' }, c: [
      title('The customer asks'),
      { t: 'p', a: { class: 'lf-answer' }, c: ASK },
      title('Step 1. Choose what else goes in the request'),
      PARTS.map(function (p) {
        return { t: 'label', a: { class: 'lf-check-opt' }, c: [{ t: 'input', a: { type: 'checkbox', class: 'lf-rq-' + p.key, onchange: function (e) { on[p.key] = e.target.checked; sent = false; note = ''; draw(); } } },
          { t: 'span', c: [{ t: 'strong', c: p.label }, ' - ' + p.about] }] }; }),
      title('Step 2. Send it'),
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        button('Send the request', function () { sent = true; note = ''; draw(); }, true),
        button('Give me a hint', function () { sent = true; note = noteBox('Hint', firstHint(goals())); draw(); }),
        button('Show a solution', function () { on = { rules: true, policy: true, order: true }; sent = true; note = noteBox('One solution', 'the instructions, the policy paragraph and the order, without the handbook. That is about 120 tokens, and it is everything this question needs.'); draw(); }),
        button('Start over', function () { on = {}; sent = false; note = ''; draw(); })] },
      { t: 'div', a: { class: 'lf-rq-note', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-rq-result', 'aria-live': 'polite' }, c: '' },
      title('Look inside: the request itself'),
      LF.chips(keys.map(function (k) { return FORMATS[k]; }), function (_, i) { fmt = keys[i]; draw(); }, { active: 0, toggle: true }),
      LF.codeBlock('', { lang: 'json' })
    ] });
    json = el.querySelector('.bw_is_component_lf-code');
    draw();
  });
})();

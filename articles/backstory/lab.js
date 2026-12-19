// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Introduction and Backstory of Modern AI lab)
 * Four small interactive examples, each mounted into a placeholder that the
 * static page already contains:
 *   #lab-shannon  Shannon's letter and word chains, learned from the article
 *   #lab-eliza    ELIZA-style rules, with the rule that fired highlighted
 *   #lab-predict  a tiny word-level prediction model with temperature
 *   #lab-wire     one request and response, step by step
 *   #lab-builder  edit a request and see the JSON update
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
    var st = { rung: 3, source: article ? 'article' : 'paste', pasted: '' };
    var root;
    function corpus() { return st.source === 'article' ? article : st.pasted; }
    function fmt(n) { return n.toLocaleString('en-US'); }
    function run() {
      var rung = RUNGS[st.rung], text = corpus();
      if (rung.k >= 0 && wordsOf(text).length < 30) {
        root.bw.setOut('Paste at least a paragraph or two of text first. The more text, the better the chains.');
        root.bw.setInfo('');
        return;
      }
      var r = chainGenerate(text, rung, rung.unit === 'letter' ? 240 : 40);
      root.bw.setOut(r.text);
      root.bw.setInfo(rung.note + (r.size ? ' Learned from ' + fmt(r.size) + ' ' + rung.unit + 's of text, with ' + fmt(r.contexts) + ' different contexts counted.' : ''));
    }
    var sources = article ? ['This article', 'Paste your own text'] : ['Paste your own text'];
    root = place(el, {
      t: 'div', a: { class: 'lf-panel lf-shannon' }, c: [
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
        ] },
        { t: 'div', a: { class: 'lf-row' }, c: [
          { t: 'span', a: { class: 'lf-label' }, c: 'Choose by' },
          LF.chips(RUNGS.map(function (r) { return r.label; }), function (it, i) { st.rung = i; run(); }, { active: st.rung, toggle: true })
        ] },
        { t: 'div', a: { class: 'lf-panel-title' }, c: 'Generated text' },
        { t: 'p', a: { class: 'lf-chain-out' }, c: '' },
        { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
          { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: run }, c: 'Generate again' }
        ] },
        { t: 'p', a: { class: 'lf-note lf-chain-info' }, c: '' }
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
  function elizaReply(input) {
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

  onLab('eliza', function (el) {
    var suggestions = ['I am worried about the project deadline.', 'My manager keeps changing the scope.', 'Can you help me write a proposal?', 'I feel like AI is moving too fast.', 'Our releases are always late.'];
    var chat, rules, input;

    function send(text) {
      text = (text || '').trim();
      if (!text) return;
      var r = elizaReply(text);
      chat.bw.add({ who: 'you', text: text });
      chat.bw.add({ who: 'eliza', label: 'ELIZA · rule ' + r.rule, text: r.reply });
      rules.bw.fire(r.rule, r.capture);
      input.value = '';
    }

    place(el, {
      t: 'div', a: { class: 'lf-lab-grid' }, c: [
        LF.panel('Conversation', [
          LF.chatLog([{ who: 'eliza', label: 'ELIZA', text: 'Hello. What is on your mind today?' }]),
          { t: 'div', a: { class: 'lf-chat-input' }, c: [
            { t: 'input', a: { id: 'eliza-in', type: 'text', placeholder: 'Type something and press Enter', 'aria-label': 'Message to ELIZA',
              onkeydown: function (e) { if (e.key === 'Enter') send(e.target.value); } } },
            { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: function () { send(input.value); } }, c: 'Send' }
          ] },
          LF.chips(suggestions, function (s) { send(s); })
        ]),
        LF.panel('The rules, checked in order', [rulesList(RULES)])
      ]
    });
    chat = el.querySelector('.bw_is_component_lf-chat');
    rules = el.querySelector('.bw_is_component_lf-rules');
    input = el.querySelector('#eliza-in');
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

  // Look at the last two words if we have seen them together, else the last word, else anything.
  function distribution(tokens, T) {
    var n = tokens.length, counts, used;
    var k2 = n >= 2 ? tokens[n - 2] + ' ' + tokens[n - 1] : null;
    if (k2 && tri[k2]) { counts = tri[k2]; used = { level: 'last two words', ctx: k2 }; }
    else if (n >= 1 && bi[tokens[n - 1]]) { counts = bi[tokens[n - 1]]; used = { level: 'last word only', ctx: tokens[n - 1] }; }
    else { counts = uni; used = { level: 'no match, so overall word frequency', ctx: '' }; }
    var words = Object.keys(counts);
    var weights = words.map(function (w) { return T <= 0 ? counts[w] : Math.pow(counts[w], 1 / T); });
    if (T <= 0) { // greedy: all weight on the top word
      var best = weights.indexOf(Math.max.apply(null, weights));
      weights = weights.map(function (_, i) { return i === best ? 1 : 0; });
    }
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var items = words.map(function (w, i) { return { w: w, p: weights[i] / total, raw: counts[w] }; })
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

  onLab('predict', function (el) {
    var starts = ['Our team will', 'The client meeting', 'The project is', 'The launch'];
    var st = { tokens: tokenize(starts[0]), T: 0.7, timer: null };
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
    // Refresh only the parts that depend on the current text and temperature.
    function show(fresh) {
      var d = distribution(st.tokens, st.T);
      strip.bw.set(st.tokens, fresh === undefined ? -1 : fresh);
      bars.bw.update(barItems(d));
      root.bw.setContext('(looking at ' + d.used.level + (d.used.ctx ? ': "' + d.used.ctx + '"' : '') + ')');
      root.bw.setMore(d.items.length > 8 ? '+ ' + (d.items.length - 8) + ' more candidates with smaller probabilities' : '');
      root.bw.setTemp(tempLabel(st.T));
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
    function restart(s) { stop(); st.tokens = tokenize(s); show(); }

    root = place(el, {
      t: 'div', a: { class: 'lf-panel lf-predict' }, c: [
        { t: 'div', a: { class: 'lf-row' }, c: [
          { t: 'span', a: { class: 'lf-label' }, c: 'Start with' },
          LF.chips(starts, function (s) { restart(s); })
        ] },
        { t: 'div', a: { class: 'lf-panel-title' }, c: 'Text so far, as tokens' },
        tokenStrip(st.tokens),
        { t: 'div', a: { class: 'lf-panel-title' }, c: ['Next-word probabilities ', { t: 'span', a: { class: 'lf-muted lf-ctx' }, c: '' }] },
        LF.barChart([]),
        { t: 'p', a: { class: 'lf-muted lf-more' }, c: '' },
        { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
          { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: function () { stop(); step(); } }, c: 'Pick next word' },
          { t: 'button', a: { class: 'lf-btn lf-btn-light lf-auto', type: 'button', onclick: function () { if (st.timer) { stop(); show(); } else auto(); } }, c: 'Generate 15 words' },
          { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { restart(starts[0]); } }, c: 'Reset' },
          { t: 'label', a: { class: 'lf-temp' }, c: [
            'Temperature ',
            { t: 'input', a: { id: 'temp-range', type: 'range', min: 0, max: 2, step: 0.1, value: st.T, 'aria-label': 'Temperature',
              oninput: function (e) { st.T = parseFloat(e.target.value); show(); } } },
            { t: 'strong', a: { class: 'lf-temp-val' }, c: '' }
          ] }
        ] },
        { t: 'p', a: { class: 'lf-note' }, c: 'This toy learned from ' + TOK.length + ' words of text. Try temperature 0 and press Pick a few times: you get the same word every time. Push it toward 2 and the less likely words start to show up.' }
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
  // 4. Build your own request
  // ====================================================================
  onLab('builder', function (el) {
    var st = { fmt: 'openai', system: SYS, user: USER, temperature: 0.3, max_tokens: 200 };
    var FORMATS = {
      openai: { label: 'OpenAI format', model: 'gpt-4o-mini', head: 'POST /v1/chat/completions\nAuthorization: Bearer sk-...',
        marks: ['"role": "system"'], note: 'Everything the model will know about this request is in this body.' },
      anthropic: { label: 'Anthropic format', model: 'claude-haiku-5-5', head: 'POST /v1/messages\nx-api-key: sk-ant-...\nanthropic-version: 2023-06-01',
        marks: ['"system"'], note: 'Notice the system prompt has moved out of the messages array into its own field. The idea is the same.' }
    };
    var keys = Object.keys(FORMATS);
    function body() {
      if (st.fmt === 'anthropic') {
        // Anthropic puts the system prompt in its own field, outside messages.
        return { model: FORMATS.anthropic.model, max_tokens: st.max_tokens, system: st.system,
          messages: [{ role: 'user', content: st.user }], temperature: st.temperature };
      }
      return { model: FORMATS.openai.model,
        messages: [{ role: 'system', content: st.system }, { role: 'user', content: st.user }],
        temperature: st.temperature, max_tokens: st.max_tokens };
    }
    function estimate() { return Math.ceil((st.system.length + st.user.length) / 4) + 8; }

    var out, head, json;
    function update() {
      var f = FORMATS[st.fmt];
      head.bw.setCode(f.head);
      json.bw.setCode(JSON.stringify(body(), null, 2), f.marks);
      out.bw.setTokens('(about ' + estimate() + ' input tokens)');
      out.bw.setNote(f.note);
    }
    function field(label, input) { return { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: label }, input] }; }

    place(el, {
      t: 'div', a: { class: 'lf-lab-grid' }, c: [
        LF.panel(null, [
          LF.chips(keys.map(function (k) { return FORMATS[k].label; }), function (_, i) { st.fmt = keys[i]; update(); }, { active: 0, toggle: true }),
          field('System prompt (written by the application)', { t: 'textarea', a: { rows: 3, oninput: function (e) { st.system = e.target.value; update(); } }, c: st.system }),
          field('User message (what the person typed)', { t: 'textarea', a: { rows: 2, oninput: function (e) { st.user = e.target.value; update(); } }, c: st.user }),
          { t: 'div', a: { class: 'lf-row' }, c: [
            field('Temperature', { t: 'input', a: { type: 'number', min: 0, max: 2, step: 0.1, value: st.temperature, oninput: function (e) { st.temperature = parseFloat(e.target.value) || 0; update(); } } }),
            field('Max tokens', { t: 'input', a: { type: 'number', min: 1, max: 4000, step: 50, value: st.max_tokens, oninput: function (e) { st.max_tokens = parseInt(e.target.value, 10) || 1; update(); } } })
          ] }
        ]),
        { t: 'div', a: { class: 'lf-panel lf-builder-out' }, c: [
          { t: 'div', a: { class: 'lf-panel-title' }, c: ['Request ', { t: 'span', a: { class: 'lf-muted lf-tokens-est' }, c: '' }] },
          LF.codeBlock('', { lang: 'http' }),
          LF.codeBlock('', { lang: 'json' }),
          { t: 'p', a: { class: 'lf-muted lf-builder-note' }, c: '' }
        ], o: { type: 'lf-builder-out', slots: { tokens: '.lf-tokens-est', note: '.lf-builder-note' } } }
      ]
    });
    out = el.querySelector('.bw_is_component_lf-builder-out');
    var codes = out.querySelectorAll('.bw_is_component_lf-code');
    head = codes[0]; json = codes[1];
    update();
  });
})();

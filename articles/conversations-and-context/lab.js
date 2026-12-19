// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Conversations and Context lab)
 *   #lab-turns      four turns of a conversation, the array and the token meter
 *   #lab-cost       what a long conversation costs, with a pasted document and caching
 *   #lab-structure  plain text vs JSON by request vs schema-enforced output, with a real validator
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);
  var C = (window.LFFigures && window.LFFigures.colors) || {};

  function onLab(name, fn) {
    var el = document.getElementById('lab-' + name);
    if (el) fn(el);
  }
  function num(n) { return Math.round(n).toLocaleString('en-US'); }

  // ====================================================================
  // 1. Four turns
  // ====================================================================
  var SYS = 'You help project managers write clear statements of work. Be concise.';
  var TEMPLATE = '<template name="SOW v7">1. Purpose  2. Scope  3. Out of scope ... (about 1,400 tokens)</template>';
  var CONVO = [
    { user: 'What should a statement of work include?',
      answer: 'A statement of work usually covers scope, deliverables, timeline and milestones, acceptance criteria, roles, assumptions, pricing and how changes are handled. Out-of-scope items and acceptance criteria prevent the most disputes.' },
    { user: 'Turn that into a checklist for a three-month mobile app project.',
      answer: 'Checklist: 1. Scope by phase (iOS, Android, admin). 2. Out of scope (web app, data migration). 3. Milestones by month. 4. Acceptance criteria per feature. 5. Client dependencies (API access, content). 6. Change process. 7. Payment schedule.' },
    { user: 'Here is my draft scope section. What is missing?\n---\nPhase 1 covers the iOS and Android apps, login, the product catalog... (about 600 tokens)\n---', short: 'Here is my draft scope section. What is missing? [pasted draft, about 600 tokens]',
      answer: 'Your draft lists features but has no out-of-scope list and no acceptance criteria. It also assumes API access by week 2 without saying what happens if it is late.' },
    { user: 'Rewrite it using our company template.',
      answer: 'Here is the scope section in the SOW v7 format: 1. Purpose ... 2. Scope ... 3. Out of scope ...' }
  ];
  // Token breakdown per turn: system prompt, template (added by app), replayed history, new message.
  var BILL = [
    { sys: 40, doc: 0, hist: 0, fresh: 12, out: 120 },
    { sys: 40, doc: 0, hist: 132, fresh: 18, out: 180 },
    { sys: 40, doc: 0, hist: 330, fresh: 650, out: 210 },
    { sys: 40, doc: 1400, hist: 1190, fresh: 20, out: 240 }
  ];
  function prompt(b) { return b.sys + b.doc + b.hist + b.fresh; }

  function messagesFor(turn) {
    var sys = turn === 3 ? SYS + '\n\n' + TEMPLATE : SYS;
    var msgs = [{ role: 'system', content: sys }];
    for (var i = 0; i <= turn; i++) {
      msgs.push({ role: 'user', content: CONVO[i].short || CONVO[i].user });
      if (i < turn) msgs.push({ role: 'assistant', content: CONVO[i].answer.slice(0, 60) + '...' });
    }
    return JSON.stringify({ model: 'gpt-4o-mini', messages: msgs }, null, 2);
  }
  function marksFor(turn) {
    var m = [JSON.stringify(CONVO[turn].short || CONVO[turn].user).slice(0, 30)];
    if (turn === 3) m.push('<template');
    return m;
  }

  onLab('turns', function (el) {
    var steps = [{ title: 'A plain question' }, { title: 'A follow-up' }, { title: 'A pasted draft' }, { title: 'The app adds a template' }];
    var LEG = [
      { label: 'system prompt', color: C.abyss }, { label: 'template added by the app', color: C.amethyst },
      { label: 'sent again (history)', color: C.ivory }, { label: 'new this turn', color: C.sun }
    ];

    function body(s, i) {
      var b = BILL[i], chat = [];
      for (var k = 0; k <= i; k++) {
        chat.push({ who: 'you', text: CONVO[k].short || CONVO[k].user });
        chat.push({ who: 'assistant', text: CONVO[k].answer });
      }
      var paidBefore = b.hist + b.sys * (i > 0 ? 1 : 0);
      return { t: 'div', c: [
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel('What the person sees', [LF.chatLog(chat, { short: true })]),
          LF.panel('What the application sends', [LF.codeBlock(messagesFor(i), { lang: 'json', marks: marksFor(i) })])
        ] },
        { t: 'div', a: { class: 'lf-panel-title' }, c: 'Prompt tokens for this request: ' + num(prompt(b)) },
        LF.tokenMeter([
          { label: 'system ' + b.sys, value: b.sys, cls: 'is-sys' },
          { label: 'template ' + num(b.doc), value: b.doc, cls: 'is-doc' },
          { label: 'history ' + num(b.hist), value: b.hist, cls: 'is-hist' },
          { label: 'new ' + b.fresh, value: b.fresh, cls: 'is-new' }
        ], i === 0
          ? 'The first request is just the system prompt and the question.'
          : num(paidBefore) + ' of these ' + num(prompt(b)) + ' tokens were already sent on an earlier turn and are paid for again.'),
        LF.legend(LEG),
        { t: 'div', a: { class: 'lf-panel-title', style: 'margin-top:1rem' }, c: 'The bill so far' },
        LF.barChart(BILL.slice(0, i + 1).map(function (x, j) {
          return { label: 'turn ' + (j + 1), value: prompt(x), text: num(prompt(x)) };
        }))
      ] };
    }

    bw.mount(el, { t: 'div', a: { class: 'lf-panel' }, c: LF.stepper({ id: 'turns', steps: steps, renderBody: body }) });
  });

  // ====================================================================
  // 2. What a long conversation costs
  // ====================================================================
  onLab('cost', function (el) {
    var SYS_T = 200;
    var st = { perTurn: 300, turns: 30, doc: 0, win: 128000, cacheRate: 0.1 };
    var DOCS = [{ label: 'No document', v: 0 }, { label: 'Paste 2k tokens', v: 2000 }, { label: 'Paste 20k (a long contract)', v: 20000 }, { label: 'Paste 100k (a manual)', v: 100000 }];
    var WINS = [{ label: '128k window', v: 128000 }, { label: '200k window', v: 200000 }, { label: '1M window', v: 1000000 }];
    var bars, root;

    // Request n carries the system prompt, the document, and n turns' worth of messages.
    function size(n) { return SYS_T + st.doc + n * st.perTurn; }

    function update() {
      var total = 0, cachedBill = 0, overAt = 0;
      for (var n = 1; n <= st.turns; n++) {
        var s = size(n);
        total += s;
        // With caching, everything except the newest turn matches the previous request.
        cachedBill += n === 1 ? s : (s - st.perTurn) * st.cacheRate + st.perTurn;
        if (!overAt && s > st.win) overAt = n;
      }
      // Show at most 12 bars, spread across the conversation, always including the last turn.
      var pick = [], stepN = Math.max(1, Math.ceil(st.turns / 12));
      for (var t = 1; t <= st.turns; t += stepN) pick.push(t);
      if (pick[pick.length - 1] !== st.turns) pick.push(st.turns);
      bars.bw.update(pick.map(function (t) {
        var s = size(t);
        return { label: 'turn ' + t, value: s, text: num(s) + (s > st.win ? ' (over)' : ''), cls: s > st.win ? 'is-over' : '' };
      }));
      var last = size(st.turns);
      root.bw.setLast(num(last));
      root.bw.setLastPct(Math.round(last / st.win * 1000) / 10 + '% of the window');
      root.bw.setTotal(num(total));
      root.bw.setCached(num(cachedBill));
      root.bw.setNote(overAt
        ? 'Turn ' + overAt + ' no longer fits in the window. From there the application has to drop, summarize or trim something, and the person may never know.'
        : 'Every request fits. Notice the total is far larger than the last request, because every turn re-sends all the earlier ones.');
    }

    function stat(cls, label) { return { t: 'div', a: { class: 'lf-stat' }, c: [{ t: 'b', a: { class: cls }, c: '' }, { t: 'span', c: label }] }; }

    root = bw.mount(el, {
      t: 'div', a: { class: 'lf-panel' }, c: [
        { t: 'div', a: { class: 'lf-row' }, c: [
          LF.rangeField('Tokens per turn (question and answer)', { min: 50, max: 2000, step: 50, value: st.perTurn, format: num }, function (v) { st.perTurn = v; update(); }),
          LF.rangeField('Number of turns', { min: 1, max: 60, value: st.turns }, function (v) { st.turns = v; update(); })
        ] },
        { t: 'div', a: { class: 'lf-row' }, c: [LF.chips(DOCS, function (d) { st.doc = d.v; update(); }, { active: 0, toggle: true })] },
        { t: 'div', a: { class: 'lf-row' }, c: [LF.chips(WINS, function (w) { st.win = w.v; update(); }, { active: 0, toggle: true })] },
        { t: 'div', a: { class: 'lf-panel-title', style: 'margin-top:.8rem' }, c: 'Prompt tokens per request' },
        LF.barChart([]),
        { t: 'div', a: { class: 'lf-stats' }, c: [
          { t: 'div', a: { class: 'lf-stat' }, c: [{ t: 'b', a: { class: 'v-last' }, c: '' }, { t: 'span', a: { class: 'v-lastpct' }, c: '' }] },
          stat('v-total', 'tokens sent over the whole conversation'),
          stat('v-cached', 'billed equivalent with prompt caching')
        ] },
        { t: 'p', a: { class: 'lf-note v-note' }, c: '' }
      ],
      o: { type: 'lf-cost', slots: { last: '.v-last', lastPct: '.v-lastpct', total: '.v-total', cached: '.v-cached', note: '.v-note' } }
    });
    bars = LF.find(el, 'lf-bars');
    update();
  });

  // ====================================================================
  // 3. Getting structure out
  // ====================================================================
  var NOTES = 'Priya will send the revised budget to the client by December 5. Sam owns the API access question and will check with their IT team. Jordan drafts the test plan before the next review on December 12.';
  var MODES = [
    { label: 'Ask in plain words', lang: 'text',
      ask: '"messages": [\n  { "role": "system", "content": "List the action items from these meeting notes." },\n  { "role": "user", "content": "Notes: Priya will send the revised budget..." }\n]',
      answer: 'Here are the action items from the meeting:\n\n1. Priya will send the revised budget to the client by December 5.\n2. Sam will check with the client\'s IT team about API access.\n3. Jordan will draft the test plan before the December 12 review.\n\nLet me know if you would like these turned into tickets!' },
    { label: 'Ask for JSON in the prompt', lang: 'text',
      ask: '"messages": [\n  { "role": "system", "content": "Extract action items. Return a JSON object with an items array. Each item has owner, task and due_date (YYYY-MM-DD or null)." },\n  { "role": "user", "content": "Notes: Priya will send the revised budget..." }\n]',
      answer: 'Sure! Here are the action items as JSON:\n\n```json\n{\n  "items": [\n    { "owner": "Priya", "task": "Send the revised budget to the client", "due": "December 5" },\n    { "owner": "Sam", "task": "Check API access with the client\'s IT team", "due_date": null },\n    { "owner": "Jordan", "task": "Draft the test plan", "due_date": "2026-12-12" }\n  ]\n}\n```' },
    { label: 'Structured output with a schema', lang: 'json',
      ask: '"messages": [ ...same as before... ],\n"response_format": {\n  "type": "json_schema",\n  "json_schema": { "name": "action_items", "strict": true, "schema": { ...owner, task, due_date... } }\n}',
      answer: '{\n  "items": [\n    { "owner": "Priya", "task": "Send the revised budget to the client", "due_date": "2026-12-05" },\n    { "owner": "Sam", "task": "Check API access with the client\'s IT team", "due_date": null },\n    { "owner": "Jordan", "task": "Draft the test plan", "due_date": "2026-12-12" }\n  ]\n}' }
  ];

  // The same checks an application would run before trusting the answer.
  function validate(text, lenient) {
    var checks = [], data = null, src = text;
    if (lenient) {
      var fence = src.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (fence) src = fence[1];
      else { var at = src.indexOf('{'); if (at > 0) src = src.slice(at); }
    }
    try { data = JSON.parse(src); checks.push({ label: 'Parses as JSON', ok: true }); }
    catch (e) { checks.push({ label: 'Parses as JSON', ok: false, detail: e.message }); }
    var items = data && Array.isArray(data.items) ? data.items : null;
    checks.push({ label: 'Has an items array', ok: data ? !!items : null });
    var shapeOk = null, shapeWhy = '';
    if (items) {
      shapeOk = items.every(function (it, i) {
        var keys = Object.keys(it).sort().join(',');
        if (keys !== 'due_date,owner,task') { shapeWhy = 'Item ' + (i + 1) + ' has fields: ' + Object.keys(it).join(', '); return false; }
        return true;
      });
    }
    checks.push({ label: 'Every item has exactly owner, task and due_date', ok: shapeOk, detail: shapeWhy });
    var dateOk = null, dateWhy = '';
    if (items && shapeOk) {
      dateOk = items.every(function (it) {
        if (it.due_date === null) return true;
        var ok = /^\d{4}-\d{2}-\d{2}$/.test(it.due_date) && !isNaN(Date.parse(it.due_date));
        if (!ok) dateWhy = '"' + it.due_date + '" is not a date';
        return ok;
      });
      if (dateOk) dateWhy = 'Checked by the application. A schema can say "string", not "a real date in the future".';
    }
    checks.push({ label: 'Dates are real dates or null', ok: dateOk, detail: dateWhy });
    return checks;
  }

  onLab('structure', function (el) {
    var st = { mode: 0, lenient: false };
    var req, ans, checks;

    function update() {
      var m = MODES[st.mode];
      req.bw.setCode(m.ask);
      ans.bw.setCode(m.answer);
      checks.bw.update(validate(m.answer, st.lenient));
    }

    bw.mount(el, {
      t: 'div', c: [
        { t: 'p', a: { class: 'lf-note', style: 'margin-top:0' }, c: ['Meeting notes: ', { t: 'em', c: NOTES }] },
        { t: 'div', a: { class: 'lf-row', style: 'margin:.8rem 0' }, c: [LF.chips(MODES, function (m, i) { st.mode = i; update(); }, { active: 0, toggle: true })] },
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel('The request (abbreviated)', [LF.codeBlock('', { lang: 'json' }), { t: 'div', a: { class: 'lf-panel-title', style: 'margin-top:.8rem' }, c: 'The answer text' }, LF.codeBlock('', { lang: 'text' })]),
          LF.panel('Application checks', [
            LF.checkList([]),
            { t: 'label', a: { class: 'lf-check-opt' }, c: [
              { t: 'input', a: { type: 'checkbox', onchange: function (e) { st.lenient = e.target.checked; update(); } } },
              'Try to rescue it: strip the preamble and code fence first'
            ] },
            { t: 'p', a: { class: 'lf-muted' }, c: 'Rescuing helps the parse, then the field names still break it. Code built on asking nicely fails on exactly the days the model phrases things differently.' }
          ])
        ] }
      ]
    });
    var codes = LF.findAll(el, 'lf-code');
    req = codes[0]; ans = codes[1];
    checks = LF.find(el, 'lf-checks');
    update();
  });
})();

// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Conversations and Context lab)
 *   #lab-remember   choose what to send again so the model can finish the job
 *   #lab-turns      four turns of a conversation, the array and the token meter
 *   #lab-cost       bring down the bill for a long conversation about a contract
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

  var title = LF.title, button = LF.button, goalList = LF.goalList, firstHint = LF.firstHint, noteBox = LF.noteBox;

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

  // What the application could send along with the last message. The answers are written for this lab.
  var KEEP = [
    { key: 'q1', label: 'The first question and answer', about: 'what a statement of work should include', tokens: 132 },
    { key: 'q2', label: 'The checklist', about: 'for a three-month mobile app project', tokens: 198 },
    { key: 'draft', label: 'The draft they pasted', about: 'their scope section', tokens: 650 },
    { key: 'review', label: 'The review of that draft', about: 'it found two things missing', tokens: 210 },
    { key: 'tpl', label: 'The company template', about: 'from the company\'s files, never part of the chat', tokens: 1400 }
  ];
  onLab('remember', function (el) {
    var on = {}, sent = false, note = '', BASE = 60, LIMIT = 2400;
    var $ = function (q) { return el.querySelector(q); };
    function tokens() { return BASE + KEEP.reduce(function (a, k) { return a + (on[k.key] ? k.tokens : 0); }, 0); }
    function answer() {
      if (!on.draft) return on.tpl ? 'I have your company template. What would you like me to rewrite? Please paste the text.' : 'What would you like me to rewrite, and which template do you use? Please paste both.';
      return (on.tpl ? 'Here is your scope section in the SOW v7 format. 1. Purpose. 2. Scope: iOS and Android apps, login, product catalog. ' : 'I do not have your company template, so I used a common layout. Scope: iOS and Android apps, login, product catalog. ') +
        (on.review ? 'I also added the out-of-scope list and the acceptance criteria that were missing.' : '');
    }
    function goals() {
      return [
        { ok: !!on.draft, name: 'It knows what "it" is', got: on.draft ? 'the draft is in the request.' : 'the person said "rewrite it", and the model has no idea what that means.', hint: 'The model does not remember the draft from two messages ago. Send it again.' },
        { ok: !!on.tpl, name: 'It uses the company template', got: on.tpl ? 'the template is in the request.' : 'the model has never seen the template, so it made up a layout or asked for one.', hint: 'The template was never in the chat. The application has to fetch it from the company\'s files and add it.' },
        { ok: !!(on.draft && on.review), name: 'It fixes the two gaps it found earlier', got: on.draft && on.review ? 'the out-of-scope list and acceptance criteria are in.' : 'its own earlier advice is missing, and it does not remember giving it.', hint: 'The model does not remember its own answers either. Send the review back to it, along with the draft.' },
        { ok: tokens() <= LIMIT, name: 'The request stays under ' + num(LIMIT) + ' tokens', got: 'it is about ' + num(tokens()) + ' tokens.', hint: 'Something in there does not help with this task. The early messages were about statements of work in general.' }
      ];
    }
    function draw() {
      KEEP.forEach(function (k) { $('.lf-kp-' + k.key).checked = !!on[k.key]; });
      $('.lf-kp-note').innerHTML = note;
      $('.lf-kp-result').innerHTML = !sent ? '<p>Not sent yet. Press Send the request.</p>' : '<div class="lf-panel-title">The answer (written for this lab)</div><p class="lf-answer">' + answer() + '</p>' + goalList(goals(), 'It looks as if the model remembered. The application did the remembering.');
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-build' }, c: [
      title('The fourth message in the chat'),
      { t: 'p', a: { class: 'lf-answer' }, c: CONVO[3].user },
      title('Step 1. Choose what to send with it'),
      KEEP.map(function (k) { return { t: 'label', a: { class: 'lf-check-opt' }, c: [{ t: 'input', a: { type: 'checkbox', class: 'lf-kp-' + k.key, onchange: function (e) { on[k.key] = e.target.checked; sent = false; note = ''; draw(); } } },
        { t: 'span', c: [{ t: 'strong', c: k.label }, ' - ' + k.about + ', ' + num(k.tokens) + ' tokens'] }] }; }),
      title('Step 2. Send it'),
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        button('Send the request', function () { sent = true; note = ''; draw(); }, true),
        button('Give me a hint', function () { sent = true; note = noteBox('Hint', firstHint(goals())); draw(); }),
        button('Show a solution', function () { on = { draft: true, review: true, tpl: true }; sent = true; note = noteBox('One solution', 'the draft, the review and the template. The first two exchanges are left out, because nothing in this task depends on them.'); draw(); }),
        button('Start over', function () { on = {}; sent = false; note = ''; draw(); })] },
      { t: 'div', a: { class: 'lf-kp-note', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-kp-result', 'aria-live': 'polite' }, c: '' }
    ] });
    draw();
  });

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
    var SYS_T = 200, FULL_DOC = 20000, RATE = 0.1, CUT = 85;
    var DOCS = [{ label: 'The whole contract', v: FULL_DOC }, { label: 'A two-page summary', v: 1500 }, { label: 'Leave it out', v: 0 }];
    var KEEPS = [{ label: 'Every earlier message', v: 1000 }, { label: 'Only the last five turns', v: 5 }];
    var CACHE = [{ label: 'Off', v: false }, { label: 'On', v: true }];
    var st = { turns: 30, per: 300, doc: 0, keep: 0, cache: 0, note: '' };
    var $ = function (q) { return el.querySelector(q); };
    // What one conversation costs, counted in full-price tokens. Caching only discounts text that
    // is identical from the start of the request, so dropping old messages breaks most of it.
    function bill(doc, keep, cache) {
      var total = 0, sizes = [];
      for (var n = 1; n <= st.turns; n++) {
        var kept = Math.min(n, keep), size = SYS_T + doc + kept * st.per;
        var same = n === 1 ? 0 : n <= keep ? size - st.per : SYS_T + doc;
        total += cache ? (size - same) + same * RATE : size; sizes.push(size);
      }
      return { total: total, sizes: sizes };
    }
    function now() { return bill(DOCS[st.doc].v, KEEPS[st.keep].v, CACHE[st.cache].v); }
    function saved() { return Math.round((1 - now().total / bill(FULL_DOC, 1000, false).total) * 1000) / 10; }
    function goals() {
      return [
        { ok: st.doc === 0, name: 'It can quote any clause of the contract', got: st.doc === 0 ? 'the whole contract is in every request.' : 'the model no longer has the full text, so it would have to guess at the wording.', hint: 'Taking the contract out is cheap, and then the model cannot quote it. Put it back and look for another way to save.' },
        { ok: st.keep === 0, name: 'It remembers the whole conversation', got: st.keep === 0 ? 'every earlier message is sent again.' : 'anything said more than five turns ago is gone.', hint: 'Dropping old messages saves less than you might think here, because the contract is most of the bill. Send every message and look at the third setting.' },
        { ok: saved() >= CUT, name: 'Cut the bill by at least ' + CUT + '%', got: 'the bill is ' + (saved() > 0 ? saved() + '% lower than' : 'the same as') + ' sending everything at full price.', hint: 'Most of each request is the same contract and the same earlier messages. That is what caching discounts. Turn it on.' }
      ];
    }
    function draw() {
      var b = now(), full = bill(FULL_DOC, 1000, false).total, last = b.sizes[b.sizes.length - 1];
      ['doc', 'keep', 'cache'].forEach(function (k) { el.querySelectorAll('.lf-ct-' + k + ' .lf-chip').forEach(function (c, i) { c.classList.toggle('is-on', st[k] === i); }); });
      $('.lf-ct-note').innerHTML = st.note;
      $('.lf-ct-bill').innerHTML = [['Everything, full price', full], ['Your settings', b.total]].map(function (x) {
        return '<div class="lf-bar-row"><span class="lf-bar-lbl">' + x[0] + '</span><span class="lf-bar"><span style="width:' + Math.max(1, x[1] / full * 100).toFixed(1) + '%"></span></span><span class="lf-bar-val">' + num(x[1]) + '</span></div>'; }).join('') +
        '<p>The last request alone is ' + num(last) + ' tokens, for one new question and answer of about ' + num(st.per) + '.</p>';
      $('.lf-ct-result').innerHTML = goalList(goals(), 'Nothing was lost, and the bill is a fraction of what it was.');
    }
    function row(label, key, opts) {
      return { t: 'div', a: { class: 'lf-row lf-ct-' + key, style: 'margin-bottom:.6rem' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: label },
        LF.chips(opts.map(function (o) { return o.label; }), function (it, i) { st[key] = i; st.note = ''; draw(); }, { active: 0, toggle: true })] };
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-build' }, c: [
      title('Choose what each request carries'),
      row('The contract', 'doc', DOCS), row('Earlier messages', 'keep', KEEPS), row('Caching', 'cache', CACHE),
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        button('Give me a hint', function () { st.note = noteBox('Hint', firstHint(goals())); draw(); }),
        button('Show a solution', function () { st.doc = 0; st.keep = 0; st.cache = 1; st.turns = 30; st.per = 300; el.querySelectorAll('.lf-range input').forEach(function (r, i) { r.value = i ? 300 : 30; r.dispatchEvent(new Event('input')); }); st.note = noteBox('One solution', 'send everything and turn caching on. Try &quot;Only the last five turns&quot; with caching on, and the bill goes up a little. Caching only works on text that has not changed since the last request, and dropping old messages changes it.'); draw(); }),
        button('Start over', function () { st.doc = st.keep = st.cache = 0; st.note = ''; draw(); })] },
      { t: 'div', a: { class: 'lf-ct-note', 'aria-live': 'polite' }, c: '' },
      title('The bill for the whole conversation, in full-price tokens'),
      { t: 'div', a: { class: 'lf-ct-bill' }, c: '' },
      { t: 'div', a: { class: 'lf-ct-result', 'aria-live': 'polite' }, c: '' },
      title('Try your own numbers'),
      { t: 'div', a: { class: 'lf-row' }, c: [
        LF.rangeField('Turns in the conversation', { min: 5, max: 60, value: st.turns }, function (v) { st.turns = v; draw(); }),
        LF.rangeField('Tokens in each question and answer', { min: 50, max: 2000, step: 50, value: st.per, format: num }, function (v) { st.per = v; draw(); })] },
      { t: 'p', a: { class: 'lf-note' }, c: 'This assumes cached tokens cost 10 percent of the normal price, and leaves out any fee for storing them. Prices differ by provider, so check the current ones before you budget.' }
    ] });
    draw();
  });

  // ====================================================================
  // 3. Getting structure out
  // ====================================================================
  var NOTES = 'Priya will send the revised budget to the client by December 5. Sam owns the API access question and will check with their IT team. Jordan drafts the test plan before the next review on December 12.';
  var MODES = [
    { label: 'Just ask', lang: 'text',
      ask: '"messages": [\n  { "role": "system", "content": "List the action items from these meeting notes." },\n  { "role": "user", "content": "Notes: Priya will send the revised budget..." }\n]',
      answer: 'Here are the action items from the meeting:\n\n1. Priya will send the revised budget to the client by December 5.\n2. Sam will check with the client\'s IT team about API access.\n3. Jordan will draft the test plan before the December 12 review.\n\nLet me know if you would like these turned into tickets!' },
    { label: 'Describe the format', lang: 'text',
      ask: '"messages": [\n  { "role": "system", "content": "Extract action items. Return a JSON object with an items array. Each item has owner, task and due_date (YYYY-MM-DD or null)." },\n  { "role": "user", "content": "Notes: Priya will send the revised budget..." }\n]',
      answer: 'Sure! Here are the action items as JSON:\n\n```json\n{\n  "items": [\n    { "owner": "Priya", "task": "Send the revised budget to the client", "due": "December 5" },\n    { "owner": "Sam", "task": "Check API access with the client\'s IT team", "due_date": null },\n    { "owner": "Jordan", "task": "Draft the test plan", "due_date": "2026-12-12" }\n  ]\n}\n```' },
    { label: 'Enforce the format', lang: 'json',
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
      var v = validate(m.answer, st.lenient), good = v.every(function (c) { return c.ok; });
      checks.bw.update(v);
      el.querySelector('.lf-tk').innerHTML = good ? '<p><strong>3 tickets created.</strong> Software could use the answer as it was.</p>' : '<p><strong>No tickets created.</strong> The answer reads well to a person, and the software could not use it.</p>';
    }

    bw.mount(el, {
      t: 'div', a: { class: 'lf-panel lf-build' }, c: [
        title('The meeting notes'),
        { t: 'p', a: { class: 'lf-answer' }, c: NOTES },
        title('Pick how to ask'),
        { t: 'div', a: { class: 'lf-row', style: 'margin:.8rem 0' }, c: [LF.chips(MODES, function (m, i) { st.mode = i; update(); }, { active: 0, toggle: true })] },
        { t: 'div', a: { class: 'lf-tk', 'aria-live': 'polite' }, c: '' },
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel('What was sent (shortened)', [LF.codeBlock('', { lang: 'json' }), { t: 'div', a: { class: 'lf-panel-title', style: 'margin-top:.8rem' }, c: 'What came back' }, LF.codeBlock('', { lang: 'text' })]),
          LF.panel('What the software checked', [
            LF.checkList([]),
            { t: 'label', a: { class: 'lf-check-opt' }, c: [
              { t: 'input', a: { type: 'checkbox', onchange: function (e) { st.lenient = e.target.checked; update(); } } },
              'Try to rescue it: remove the chatty opening line first'
            ] },
            { t: 'p', a: { class: 'lf-muted' }, c: 'The rescue helps the software read the answer, and then the field names are wrong. The model said "due" where the software expects "due_date".' }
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

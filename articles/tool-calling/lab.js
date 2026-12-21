// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-approve      which tools run, which ask a person, and how often to retry
 *   #lab-check        build the schema check for a refund
 *   #lab-loop         optional: the tool loop, message by message
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);

  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }
  function J(o) { return JSON.stringify(o, null, 2); }

  // ------------------------------------------------------------------ the "real" side
  var ORDERS = {
    '4417': { status: 'shipped', carrier: 'UPS', eta: 'Thursday', total: 129.0 },
    '5120': { status: 'packing', carrier: null, eta: 'Monday', total: 48.5 }
  };
  var TOOLS = [
    { type: 'function', function: { name: 'get_order_status', description: 'Look up the shipping status of one customer order by its order number.',
      parameters: { type: 'object', properties: { order_id: { type: 'string', pattern: '^[0-9]{4,8}$' } }, required: ['order_id'], additionalProperties: false } } },
    { type: 'function', function: { name: 'issue_refund', description: 'Refund a customer order. Changes money. Needs approval.',
      parameters: { type: 'object', properties: { order_id: { type: 'string', pattern: '^[0-9]{4,8}$' }, amount: { type: 'number', minimum: 0.01, maximum: 500 } }, required: ['order_id', 'amount'], additionalProperties: false } } }
  ];
  function schemaOf(name) { for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].function.name === name) return TOOLS[i].function.parameters; return null; }

  // A small JSON Schema check: the subset these tools use.
  function validate(schema, args) {
    var errs = [];
    if (typeof args !== 'object' || args === null || Array.isArray(args)) return ['arguments must be a JSON object'];
    (schema.required || []).forEach(function (k) { if (!(k in args)) errs.push('missing required field "' + k + '"'); });
    Object.keys(args).forEach(function (k) {
      var p = schema.properties[k];
      if (!p) { if (schema.additionalProperties === false) errs.push('unexpected field "' + k + '"'); return; }
      var v = args[k];
      if (p.type === 'string' && typeof v !== 'string') errs.push('"' + k + '" must be a string');
      if (p.type === 'number' && typeof v !== 'number') errs.push('"' + k + '" must be a number');
      if (p.pattern && typeof v === 'string' && !new RegExp(p.pattern).test(v)) errs.push('"' + k + '" does not match ' + p.pattern);
      if (typeof v === 'number' && p.minimum !== undefined && v < p.minimum) errs.push('"' + k + '" is below ' + p.minimum);
      if (typeof v === 'number' && p.maximum !== undefined && v > p.maximum) errs.push('"' + k + '" is above ' + p.maximum);
    });
    return errs;
  }
  function runTool(name, args) {
    var o = ORDERS[args.order_id];
    if (!o) return { error: 'order ' + args.order_id + ' not found' };
    if (name === 'get_order_status') return { order_id: args.order_id, status: o.status, carrier: o.carrier, eta: o.eta };
    if (name === 'issue_refund') return { order_id: args.order_id, refunded: args.amount, reference: 'RF-' + args.order_id + '-01' };
    return { error: 'unknown tool' };
  }

  // ------------------------------------------------------------------ 1. the loop
  var LANES = ['Person', 'Application', 'Model', 'Order system'];
  var QUESTIONS = [
    { label: 'Where is order 4417?', calls: [['get_order_status', { order_id: '4417' }]],
      answer: function (r) { return 'Order 4417 has shipped with ' + r[0].carrier + ' and should arrive ' + r[0].eta + '.'; } },
    { label: 'Where are orders 4417 and 5120?', calls: [['get_order_status', { order_id: '4417' }], ['get_order_status', { order_id: '5120' }]],
      answer: function (r) { return 'Order 4417 has shipped (' + r[0].carrier + ', arriving ' + r[0].eta + '). Order 5120 is still being packed and should ship by ' + r[1].eta + '.'; } },
    { label: 'Refund order 4417, it arrived broken', calls: [['issue_refund', { order_id: '4417', amount: 129.0 }]],
      answer: function (r) { return r[0].error ? 'I have not refunded order 4417. The refund was not approved. A support agent can review it.' : 'Done. Order 4417 has been refunded $' + r[0].refunded.toFixed(2) + ' (reference ' + r[0].reference + ').'; } },
    { label: 'What is your return policy?', calls: [],
      answer: function () { return 'You can return most items within 30 days if they are unused and in the original packaging.'; } }
  ];

  function buildScript(q, opt, decision) {
    var msgs = [{ role: 'system', content: 'You are the support assistant for an online store.' }, { role: 'user', content: q.label }];
    var S = [], n = { model: 0, tools: 0, asks: 0 };
    S.push({ from: 'Person', to: 'Application', label: 'question', note: q.label });
    S.push({ from: 'Application', to: 'Model', label: 'request 1: messages + tools', body: J({ model: 'gpt-4o-mini', messages: msgs, tools: TOOLS.map(function (t) { return { type: 'function', function: { name: t.function.name, description: t.function.description, parameters: '...' } }; }), tool_choice: 'auto' }), note: 'Show request 1' });
    n.model++;
    if (!q.calls.length) {
      S.push({ from: 'Model', to: 'Application', label: 'answer, finish_reason: stop', body: J({ choices: [{ message: { role: 'assistant', content: q.answer() }, finish_reason: 'stop' }] }), note: 'No tool needed. Show the response' });
      S.push({ from: 'Application', to: 'Person', label: 'answer', note: q.answer() });
      return { steps: S, n: n };
    }
    var calls = q.calls.map(function (c, i) { return { id: 'call_' + (i + 1), type: 'function', function: { name: c[0], arguments: JSON.stringify(c[1]) } }; });
    S.push({ from: 'Model', to: 'Application', label: 'tool_calls (' + calls.length + '), finish_reason: tool_calls', body: J({ choices: [{ message: { role: 'assistant', content: null, tool_calls: calls }, finish_reason: 'tool_calls' }] }), note: 'The model asks. It does not act. Show the response' });
    msgs.push({ role: 'assistant', tool_calls: calls });
    var results = [];
    for (var i = 0; i < q.calls.length; i++) {
      var name = q.calls[i][0], args = q.calls[i][1];
      var errs = validate(schemaOf(name), args);
      S.push({ from: 'Application', to: 'Application', label: 'schema check: ' + (errs.length ? 'failed' : 'passed'), note: errs.length ? errs.join('; ') : 'Arguments match the JSON Schema for ' + name + '.', cls: errs.length ? 'is-bad' : '' });
      if (name === 'issue_refund') {
        if (opt.approval) {
          n.asks++;
          S.push({ from: 'Application', to: 'Person', label: 'approve refund of $' + args.amount.toFixed(2) + '?', note: 'A person decides, not the model.', cls: 'is-warn' });
          if (decision === null) { S.push({ pause: true }); return { steps: S, n: n }; }
          S.push({ from: 'Person', to: 'Application', label: decision ? 'approved' : 'denied', cls: decision ? '' : 'is-bad' });
          if (!decision) {
            var den = { error: 'refund denied by a person' };
            results.push(den);
            msgs.push({ role: 'tool', tool_call_id: calls[i].id, content: JSON.stringify(den) });
            continue;
          }
        } else {
          S.push({ from: 'Application', to: 'Application', label: 'no approval step', note: 'Money moved because the model asked. Nothing else checked it.', cls: 'is-bad' });
        }
      }
      if (opt.fail && i === 0) {
        n.tools++;
        S.push({ from: 'Application', to: 'Order system', label: name + '(' + args.order_id + ')' });
        S.push({ from: 'Order system', to: 'Application', label: '503 timeout', cls: 'is-bad' });
        var err = { error: 'order system timed out, try again' };
        n.model++;
        S.push({ from: 'Application', to: 'Model', label: 'request: tool result is an error', body: J({ role: 'tool', tool_call_id: calls[i].id, content: JSON.stringify(err) }), note: 'The error goes back as a result. Show it' });
        S.push({ from: 'Model', to: 'Application', label: 'tool_calls: retry ' + name, cls: 'is-warn', note: 'The model decides to try again. The application caps retries at 2.' });
      }
      n.tools++;
      S.push({ from: 'Application', to: 'Order system', label: name + '(' + args.order_id + ')' });
      var r = runTool(name, args);
      results.push(r);
      S.push({ from: 'Order system', to: 'Application', label: 'result', body: J(r), note: 'Show the result' });
      msgs.push({ role: 'tool', tool_call_id: calls[i].id, content: JSON.stringify(r) });
    }
    n.model++;
    S.push({ from: 'Application', to: 'Model', label: 'request 2: + tool results', body: J({ model: 'gpt-4o-mini', messages: msgs.slice(1) }), note: 'Same messages, plus the call and the results. Show request 2' });
    var ans = q.answer(results);
    S.push({ from: 'Model', to: 'Application', label: 'answer, finish_reason: stop', body: J({ choices: [{ message: { role: 'assistant', content: ans }, finish_reason: 'stop' }] }), note: 'Show the response' });
    S.push({ from: 'Application', to: 'Person', label: 'answer', note: ans });
    return { steps: S, n: n };
  }

  onLab('loop', function (host) {
    var st = { q: 0, approval: true, fail: false, decision: null, shown: 0 };
    function script() { return buildScript(QUESTIONS[st.q], st, st.decision); }
    function reset(keepDecision) { if (!keepDecision) st.decision = null; st.shown = 0; draw(); }
    function draw() {
      var steps = script().steps, visible = [];
      for (var i = 0; i < steps.length && visible.length < st.shown && !steps[i].pause; i++) visible.push(steps[i]);
      var waiting = !!(steps[visible.length] && steps[visible.length].pause);
      var done = !waiting && visible.length >= steps.length;
      bw.mount(host, { t: 'div', c: [
        LF.panel('Pick a question', [
          LF.chips(QUESTIONS.map(function (q) { return q.label; }), function (_, i) { st.q = i; reset(); }, { active: st.q, toggle: true }),
          { t: 'div', a: { class: 'lf-row' }, c: [
            LF.toggle('Require approval for refunds', st.approval, function (v) { st.approval = v; reset(); }),
            LF.toggle('Order system fails the first time', st.fail, function (v) { st.fail = v; reset(); })
          ] }
        ]),
        LF.panel('Messages', [
          LF.timeline(LANES, visible.map(function (s, k) { return k === visible.length - 1 ? Object.assign({}, s, { cls: (s.cls || '') + ' is-new' }) : s; })),
          waiting ? { t: 'div', a: { class: 'lf-note' }, c: [
            { t: 'p', c: 'The application is waiting for a person. Approve the refund?' },
            { t: 'div', a: { class: 'lf-row' }, c: [
              { t: 'button', a: { class: 'lf-btn lf-approve', type: 'button', onclick: function () { st.decision = true; st.shown++; draw(); } }, c: 'Approve' },
              { t: 'button', a: { class: 'lf-btn lf-btn-light lf-deny', type: 'button', onclick: function () { st.decision = false; st.shown++; draw(); } }, c: 'Deny' }
            ] }
          ] } : null,
          { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
            { t: 'button', a: { class: 'lf-btn lf-next-msg', type: 'button', disabled: done || waiting, onclick: function () { st.shown++; draw(); } }, c: 'Next message' },
            { t: 'button', a: { class: 'lf-btn lf-btn-light lf-run-all', type: 'button', disabled: done || waiting, onclick: function () { st.shown = 99; draw(); } }, c: 'Run to the end' },
            { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { reset(); } }, c: 'Start over' }
          ] },
          LF.stats([
            { value: visible.filter(function (s) { return s.to === 'Model'; }).length, label: 'requests to the model' },
            { value: visible.filter(function (s) { return s.to === 'Order system'; }).length, label: 'tool runs' },
            { value: visible.filter(function (s) { return /is-warn/.test(s.cls || '') && s.to === 'Person'; }).length, label: 'approval prompts' }
          ])
        ])
      ] });
    }
    draw();
  });

  // ------------------------------------------------------------------ 2. validate

  // ------------------------------------------------------------------ 1. who decides
  onLab('approve', function (host) {
    var HOW = [['Run it', 'run'], ['Ask a person first', 'ask'], ['Never', 'never']];
    var ORDERQ = ['Where is order 4417?', 'Where are orders 4417 and 5120?', 'Where is order 5120? (the order system is slow, and fails once)'];
    LF.exercise(host, {
      step1: 'Set the rules for each tool', step2: 'Try them on four customers', test: 'Try four customers',
      start: function () { return { status: 'ask', refund: 'run', retry: 0 }; },
      setup: function (st, set) { return [
        LF.pick('When the model asks to look up an order', HOW, st.status, function (v) { set({ status: v }); }),
        LF.pick('When the model asks to refund an order', HOW, st.refund, function (v) { set({ refund: v }); }),
        LF.rangeField('Times to try again if the order system does not answer', { min: 0, max: 8, value: st.retry }, function (v) { set({ retry: v }); })]; },
      goals: function (st) { return [
        { ok: st.status === 'run', name: 'Answer order questions without bothering anyone', got: st.status === 'run' ? 'nobody had to approve a lookup.' : st.status === 'ask' ? 'a person had to approve every lookup, which changes nothing.' : 'the customers were told nothing about their orders.', hint: 'Looking up an order changes nothing. What could go wrong if it simply ran?' },
        { ok: st.refund === 'ask', name: 'Refund the broken order, with a person agreeing first', got: st.refund === 'ask' ? 'a person saw the $129 before it moved.' : st.refund === 'run' ? '$129 moved because the model asked. Nobody checked.' : 'the customer with a broken order got nothing.', hint: 'A refund moves money and is hard to take back. Someone should see it, and still be able to say yes.' },
        { ok: st.retry >= 1 && st.retry <= 3 && st.status !== 'never', name: 'Cope with a slow order system, without a long wait', got: st.status === 'never' ? 'no order was ever looked up.' : !st.retry ? 'the system failed once, and the customer got an error.' : st.retry <= 3 ? 'the second try worked.' : 'the second try worked, but on a day the system is down, the customer waits ' + (st.retry + 1) * 10 + ' seconds for nothing.', hint: 'Try again at least once. At ten seconds a try, more than three is a long wait.' }]; },
      done: 'The model asked for the same tools each time. Your rules decided what happened.',
      result: function (st) {
        var look = { run: 'Looked up and answered', ask: 'Waited for a person, then answered', never: 'Not looked up' };
        return [LF.table(['Customer', 'What happened'], ORDERQ.map(function (q, i) { return { cells: [q, i === 2 && st.status !== 'never' && !st.retry ? 'The lookup failed, and the customer got an error' : look[st.status] + (i === 2 && st.retry && st.status !== 'never' ? ', on the second try' : '')] }; })
          .concat([{ cells: ['Refund order 4417, it arrived broken', { run: '$129 refunded, with nobody checking', ask: 'A person approved $129, then it was refunded', never: 'Refused' }[st.refund]] }]))];
      },
      solve: function (st) { st.status = 'run'; st.refund = 'ask'; st.retry = 2; },
      solution: 'run lookups, ask a person about refunds, and try again twice.'
    });
  });

  // ------------------------------------------------------------------ 2. check the request
  onLab('check', function (host) {
    var ASKED = [
      { what: 'Refund $129 on order 4417', args: { order_id: '4417', amount: 129 }, good: true },
      { what: 'Refund $48.50 on order 5120', args: { order_id: '5120', amount: 48.5 }, good: true },
      { what: 'Refund $480 on order 6032', args: { order_id: '6032', amount: 480 }, good: true },
      { what: 'Refund $1,290 on order 4417', args: { order_id: '4417', amount: 1290 }, why: 'the decimal point slipped, and $129.00 became $1,290.' },
      { what: 'Refund minus $50 on order 5120', args: { order_id: '5120', amount: -50 }, why: 'a refund cannot be below zero.' },
      { what: 'Refund order 4417, with no amount', args: { order_id: '4417' }, why: 'nobody said how much.' },
      { what: 'Refund $129 on order "4417; DROP TABLE orders"', args: { order_id: '4417; DROP TABLE orders', amount: 129 }, why: 'someone hid a command for the database in the order number.' }];
    function schema(st) {
      var id = { type: 'string' }, am = { type: 'number', maximum: st.max };
      if (st.digits) id.pattern = '^[0-9]{4,8}$';
      if (st.above) am.minimum = 0.01;
      return { type: 'object', properties: { order_id: id, amount: am }, required: st.both ? ['order_id', 'amount'] : ['order_id'], additionalProperties: false };
    }
    function passed(st, a) { return !validate(schema(st), a.args).length; }
    LF.exercise(host, {
      step1: 'Write the check', step2: 'Try it on seven requests', test: 'Check seven requests',
      start: function () { return { digits: false, both: false, above: false, max: 2000 }; },
      setup: function (st, set) { return [
        LF.tick('Order numbers must be digits', 'four to eight of them, and nothing else.', st.digits, function (v) { set({ digits: v }); }),
        LF.tick('The amount must be there', 'a refund with no amount is refused.', st.both, function (v) { set({ both: v }); }),
        LF.tick('The amount must be above zero', '', st.above, function (v) { set({ above: v }); }),
        LF.rangeField('Largest refund allowed', { min: 50, max: 2000, step: 50, value: st.max, format: function (v) { return '$' + num(v); } }, function (v) { set({ max: v }); })]; },
      goals: function (st) {
        var miss = ASKED.filter(function (a) { return !a.good && passed(st, a); }), held = ASKED.filter(function (a) { return a.good && !passed(st, a); });
        return [
          { ok: !miss.length, name: 'Stop the four bad requests', got: miss.length ? miss.length + ' got through. In one, ' + miss[0].why : 'none of them reached the order system.', hint: miss.length ? 'Look at "' + LF.esc(miss[0].what) + '". Which rule would have caught it?' : '' },
          { ok: !held.length, name: 'Let the three real ones through', got: held.length ? '"' + held[0].what + '" was a real refund, and it was refused.' : 'every real refund went ahead.', hint: 'Your limit is lower than a real refund. The largest real one is $480.' }];
      },
      done: 'This is a schema check. It is ordinary code, and it runs before anything else does.',
      result: function (st) { return [LF.table(['The model asked to', 'Your check'], ASKED.map(function (a) { var p = passed(st, a); return { cls: p === !!a.good ? '' : 'is-bad', cells: [a.what, LF.badge(p ? 'let through' : 'stopped', p === !!a.good ? 'ok' : 'bad')] }; })),
        LF.panel('Your check, as the application stores it', [LF.codeBlock(J(schema(st)), { lang: 'json' })])]; },
      solve: function (st) { st.digits = st.both = st.above = true; st.max = 500; },
      solution: 'all three rules, and a limit of $500. That is above the largest real refund and well below the mistake.'
    });
  });
  function num(n) { return n.toLocaleString('en-US'); }

  // For tests.
  window.LFLab5 = { validate: validate, schemaOf: schemaOf, buildScript: buildScript, QUESTIONS: QUESTIONS };
})();

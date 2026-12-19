// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Tool Calling lab)
 *   #lab-loop      the tool loop, message by message, with approval and failure switches
 *   #lab-validate  a real JSON Schema check on arguments the model sent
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
  onLab('validate', function (host) {
    var tool = 'get_order_status';
    var EX = { get_order_status: '{\n  "order_id": "4417"\n}', issue_refund: '{\n  "order_id": "4417",\n  "amount": 1290\n}' };
    function check(text) {
      var parsed, errs;
      try { parsed = JSON.parse(text); } catch (e) { return [{ label: 'Valid JSON', ok: false, detail: e.message }]; }
      errs = validate(schemaOf(tool), parsed);
      var out = [{ label: 'Valid JSON', ok: true }, { label: 'Matches the schema for ' + tool, ok: !errs.length, detail: errs.join('; ') }];
      if (!errs.length) out.push({ label: 'Tool runs', ok: !runTool(tool, parsed).error, detail: J(runTool(tool, parsed)) });
      else out.push({ label: 'Tool runs', ok: null, detail: 'Not run. The error goes back to the model as the tool result.' });
      return out;
    }
    function draw(text) {
      bw.mount(host, { t: 'div', a: { class: 'lf-lab-grid' }, c: [
        LF.panel('Arguments from the model', [
          LF.chips(['get_order_status', 'issue_refund'], function (name) { tool = name; draw(EX[name]); }, { active: tool === 'get_order_status' ? 0 : 1, toggle: true }),
          { t: 'textarea', a: { class: 'lf-edit', spellcheck: 'false', 'aria-label': 'Tool arguments as JSON', oninput: function (e) { LF.find(host, 'lf-checks').bw.update(check(e.target.value)); } }, c: text },
          LF.codeBlock(J(schemaOf(tool)), { lang: 'json' })
        ]),
        LF.panel('What the application does', [LF.checkList(check(text))])
      ] });
    }
    draw(EX[tool]);
  });

  // For tests.
  window.LFLab5 = { validate: validate, schemaOf: schemaOf, buildScript: buildScript, QUESTIONS: QUESTIONS };
})();

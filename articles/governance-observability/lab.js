// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-speed        find why a request is slow, and fix it
 *   #lab-keep         decide what to record, who reads it and for how long
 *   #lab-trace        optional: every span in the trace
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

  var MODEL = 'gpt-4o-2024-08-06';
  var TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';
  // name, kind, depth, start (s), duration (s), attributes, status
  function chat(start, dur, inTok, outTok, finish) {
    return { name: 'chat ' + MODEL, kind: 'model', depth: 2, start: start, dur: dur, attrs: {
      'gen_ai.operation.name': 'chat', 'gen_ai.provider.name': 'openai', 'gen_ai.request.model': MODEL, 'gen_ai.response.model': MODEL,
      'gen_ai.usage.input_tokens': inTok, 'gen_ai.usage.output_tokens': outTok, 'gen_ai.response.finish_reasons': [finish] } };
  }
  function tool(name, start, dur, extra, status) {
    var a = { 'gen_ai.operation.name': 'execute_tool', 'gen_ai.tool.name': name, 'gen_ai.tool.call.id': 'call_' + name.slice(0, 4) + Math.round(start * 10) };
    for (var k in extra || {}) a[k] = extra[k];
    return { name: 'execute_tool ' + name, kind: 'tool', depth: 2, start: start, dur: dur, attrs: a, status: status || 'OK' };
  }
  var SPANS = [
    { name: 'POST /claims/agent', kind: 'http', depth: 0, start: 0, dur: 24.8, attrs: { 'http.request.method': 'POST', 'http.route': '/claims/agent', 'http.response.status_code': 200, 'enduser.id': 'adjuster-112' } },
    { name: 'invoke_agent claims-agent', kind: 'agent', depth: 1, start: 0.05, dur: 24.7, attrs: { 'gen_ai.operation.name': 'invoke_agent', 'gen_ai.agent.name': 'claims-agent', 'gen_ai.agent.id': 'claims-agent@3.2.0' } },
    chat(0.1, 1.2, 1320, 64, 'tool_calls'),
    tool('read_document', 1.3, 0.3),
    chat(1.6, 1.3, 2040, 71, 'tool_calls'),
    tool('lookup_policy', 2.9, 0.32, { 'server.address': 'policy-mcp.internal' }),
    { name: 'tools/call lookup_policy', kind: 'mcp', depth: 3, start: 2.95, dur: 0.24, attrs: { 'mcp.method.name': 'tools/call', 'mcp.protocol.version': '2026-07-28', 'gen_ai.tool.name': 'lookup_policy', 'server.address': 'policy-mcp.internal', 'note': 'Span from the MCP server. It joined this trace because the trace context traveled with the request.' } },
    chat(3.25, 1.4, 2390, 88, 'tool_calls'),
    tool('ask_claimant', 4.7, 10.0, { 'error.type': 'timeout', 'note': 'SMS gateway did not answer within 10 s.' }, 'ERROR'),
    chat(14.75, 1.1, 2560, 52, 'tool_calls'),
    tool('ask_claimant', 15.9, 3.1, { 'note': 'Retry succeeded.' }),
    chat(19.05, 1.3, 2760, 70, 'tool_calls'),
    tool('search_incidents', 20.4, 1.6, { 'server.address': 'incident-agent.partner.example.com' }),
    { name: 'a2a SendMessage incident-agent', kind: 'a2a', depth: 3, start: 20.45, dur: 1.5, attrs: { 'rpc.system': 'jsonrpc', 'rpc.method': 'SendMessage', 'server.address': 'incident-agent.partner.example.com', 'note': 'Task ended in TASK_STATE_COMPLETED. A hop to another agent, run by a partner. Its internal spans are not visible here.' } },
    chat(22.05, 1.5, 3110, 95, 'tool_calls'),
    tool('route_claim', 23.6, 0.2, { 'policy.decision': 'allow', 'policy.rule': 'route_claim: adjuster may route own queue' }),
    chat(23.85, 0.9, 3330, 120, 'stop')
  ];
  var PROMPT = [{ role: 'user', parts: [{ type: 'text', content: 'Claimant Maria Lopez (555-0142, maria.lopez@example.org) says she slipped at Harbor Lane Market on Nov 21 and cracked her phone.' }] }];
  var OUTPUT = [{ role: 'assistant', parts: [{ type: 'text', content: 'I will look up the policy for Maria Lopez and check the store incident log.' }], finish_reason: 'tool_calls' }];
  // A real system uses a PII detection service. This demo knows the one name in the trace.
  var PII = /\bMaria Lopez\b|\d{3}-\d{4}|[\w.]+@[\w.]+/g;

  onLab('trace', function (host) {
    var st = { filter: 0, pick: 8, record: false, redact: true };
    var FILTERS = [
      { label: 'All spans', f: function () { return true; } },
      { label: 'Model calls', f: function (s) { return s.kind === 'model'; } },
      { label: 'Tool calls and hops', f: function (s) { return s.kind === 'tool' || s.kind === 'mcp' || s.kind === 'a2a'; } },
      { label: 'Errors', f: function (s) { return s.status === 'ERROR'; } }
    ];
    var total = SPANS[0].dur;
    function attrsOf(s) {
      var a = { trace_id: TRACE_ID, span_name: s.name, start: s.start.toFixed(2) + ' s', duration: s.dur.toFixed(2) + ' s', status: s.status || 'OK' };
      for (var k in s.attrs) a[k] = s.attrs[k];
      if (st.record && s.kind === 'model') {
        // Content is opt-in, and it travels on an event linked to the span, not on the span itself.
        var clean = function (x) { var t = J(x); return st.redact ? JSON.parse(t.replace(PII, '[REDACTED]')) : x; };
        a.events = [{ name: 'gen_ai.client.inference.operation.details',
          attributes: { 'gen_ai.input.messages': clean(PROMPT), 'gen_ai.output.messages': clean(OUTPUT) } }];
      }
      return a;
    }
    function waterfall() {
      return { t: 'div', a: { class: 'lf-wf' }, c: SPANS.map(function (s, i) {
        var on = FILTERS[st.filter].f(s);
        return { t: 'button', a: { type: 'button', class: 'lf-wf-row is-' + s.kind + (s.status === 'ERROR' ? ' is-err' : '') + (i === st.pick ? ' is-picked' : '') + (on ? '' : ' is-dim'),
          onclick: function () { st.pick = i; draw(); } }, c: [
          { t: 'span', a: { class: 'lf-wf-name', style: 'padding-left:' + (s.depth * 0.9) + 'rem' }, c: s.name },
          { t: 'span', a: { class: 'lf-wf-track' }, c: { t: 'span', a: { class: 'lf-wf-bar', style: 'left:' + (s.start / total * 100) + '%;width:' + Math.max(0.4, s.dur / total * 100) + '%' } } },
          { t: 'span', a: { class: 'lf-wf-dur' }, c: s.dur >= 1 ? s.dur.toFixed(1) + ' s' : Math.round(s.dur * 1000) + ' ms' }
        ] };
      }) };
    }
    function stats() {
      var model = SPANS.filter(function (s) { return s.kind === 'model'; });
      var tIn = model.reduce(function (n, s) { return n + s.attrs['gen_ai.usage.input_tokens']; }, 0);
      var tOut = model.reduce(function (n, s) { return n + s.attrs['gen_ai.usage.output_tokens']; }, 0);
      var mt = model.reduce(function (n, s) { return n + s.dur; }, 0);
      return LF.stats([
        { value: total.toFixed(1) + ' s', label: 'end to end' },
        { value: mt.toFixed(1) + ' s', label: 'in model calls (' + model.length + ')' },
        { value: (tIn + tOut).toLocaleString('en-US'), label: 'tokens' },
        { value: SPANS.filter(function (s) { return s.status === 'ERROR'; }).length, label: 'failed spans', cls: 'is-bad' }
      ]);
    }
    function draw() {
      var s = SPANS[st.pick];
      bw.mount(host, { t: 'div', c: [
        LF.panel('Trace ' + TRACE_ID.slice(0, 8) + '...', [
          LF.chips(FILTERS.map(function (f) { return f.label; }), function (_, i) { st.filter = i; if (i === 3) st.pick = 8; draw(); }, { active: st.filter, toggle: true }),
          waterfall(),
          stats()
        ]),
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel('Span: ' + s.name, [LF.codeBlock(J(attrsOf(s)), { lang: 'json', marks: ['error.type', 'gen_ai.client.inference.operation.details', 'gen_ai.input.messages', 'REDACTED', 'Maria'] })]),
          LF.panel('Recording prompts', [
            LF.toggle('Record prompt and response content (an opt-in event on model spans)', st.record, function (v) { st.record = v; draw(); }),
            LF.toggle('Redact personal data before export', st.redact, function (v) { st.redact = v; draw(); }),
            { t: 'p', a: { class: 'lf-note' }, c: s.kind !== 'model' ? 'Click a chat span to see what recording adds.' : st.record ? (st.redact ? 'Content recorded with names, phone numbers and emails removed. Useful for debugging, safer to keep.' : 'The claimant\'s name, phone number and email are now in your tracing system, readable by everyone with access to it.') : 'Content is off, which is the default in the conventions. You still see model, tokens, timing and status.' }
          ])
        ] }
      ] });
    }
    draw();
  });

  // ------------------------------------------------------------------ 1. a slow request
  onLab('speed', function (host) {
    var REPLY = 3.1; // seconds the text message service takes when it works
    // The recorded run, played again with your settings.
    function play(st) {
      var out = [], at = 0.1, first = true, got = true, k = st.fast ? 0.6 : 1;
      SPANS.forEach(function (s) {
        if (s.depth !== 2) return;
        var dur = s.kind === 'model' ? s.dur * k : s.dur, bad = false;
        if (s.name === 'execute_tool ask_claimant') {
          if (first) { dur = st.wait; bad = true; first = false; } else if (st.wait < REPLY) { dur = st.wait; bad = true; got = false; }
        }
        out.push({ s: s, start: at, dur: dur, bad: bad }); at += dur;
      });
      return { rows: out, total: at, got: got };
    }
    var NAME = { read_document: 'Read the claim', lookup_policy: 'Look up the policy', ask_claimant: 'Text the customer', search_incidents: 'Ask the store\'s agent about incidents', route_claim: 'Send the claim to the right team' };
    LF.exercise(host, {
      step1: 'Find the slow part, then change something', step2: 'Run the request again', test: 'Run it again',
      start: function () { return { wait: 10, fast: false }; },
      setup: function (st, set) { return [
        LF.rangeField('How long to wait for the text message service before trying again', { min: 1, max: 10, step: 0.5, value: st.wait, format: function (v) { return v + ' seconds'; } }, function (v) { set({ wait: v }); }),
        LF.tick('Use a faster model', 'every model call takes 40 percent less time.', st.fast, function (v) { set({ fast: v }); })]; },
      live: function (st) {
        var p = play(st);
        return [{ t: 'div', a: { class: 'lf-wf' }, c: p.rows.map(function (x) { return { t: 'div', a: { class: 'lf-wf-row is-' + x.s.kind + (x.bad ? ' is-err' : '') }, c: [
          { t: 'span', a: { class: 'lf-wf-name' }, c: (x.s.kind === 'model' ? 'Model decides what to do' : NAME[x.s.attrs['gen_ai.tool.name']]) + (x.bad ? ' (no answer)' : '') },
          { t: 'span', a: { class: 'lf-wf-track' }, c: { t: 'span', a: { class: 'lf-wf-bar', style: 'left:' + (x.start / 25 * 100) + '%;width:' + Math.max(0.4, x.dur / 25 * 100) + '%' } } },
          { t: 'span', a: { class: 'lf-wf-dur' }, c: x.dur.toFixed(1) + ' s' }] }; }) }];
      },
      goals: function (st) { var p = play(st); return [
        { ok: p.total < 20, name: 'Finish in under 20 seconds', got: 'it took ' + p.total.toFixed(1) + ' seconds.', hint: 'Look for the longest bar. What was the application doing all that time?' },
        { ok: p.got, name: 'Still get the customer\'s answer', got: p.got ? 'the second text got through.' : 'you gave up before the service could answer, twice.', hint: 'When it works, the service answers in 3.1 seconds. Wait a little longer than that.' }]; },
      done: 'Without the trace, the obvious fix is a faster model. It would not have been enough.',
      solve: function (st) { st.wait = 4; st.fast = false; },
      solution: 'wait 4 seconds instead of 10. A working service has time to answer, and a broken one is given up on sooner.'
    });
  });

  // ------------------------------------------------------------------ 2. what to keep
  onLab('keep', function (host) {
    function shown(st) { var t = PROMPT[0].parts[0].content; return st.what === 'none' ? 'Not stored. Only the time, the model and the number of tokens are kept.' : st.what === 'clean' ? t.replace(PII, '[REMOVED]') : t; }
    LF.exercise(host, {
      step1: 'Decide what to keep', step2: 'Three weeks later, a customer complains', test: 'Look into the complaint',
      start: function () { return { what: 'all', who: 'all', days: 365 }; },
      setup: function (st, set) { return [
        LF.pick('What people typed, and what the AI said', [['Do not keep it', 'none'], ['Keep all of it', 'all'], ['Keep it, with personal details removed', 'clean']], st.what, function (v) { set({ what: v }); }),
        LF.pick('Who can read it', [['Everyone in engineering', 'all'], ['The support team', 'few']], st.who, function (v) { set({ who: v }); }),
        LF.rangeField('Days to keep it', { min: 1, max: 365, value: st.days }, function (v) { set({ days: v }); })]; },
      live: function (st) { return [LF.panel('What gets stored', [{ t: 'p', c: shown(st) }])]; },
      goals: function (st) { return [
        { ok: st.what !== 'none' && st.days >= 21, name: 'Find out what the AI was told, 21 days later', got: st.what === 'none' ? 'you can see that it ran, but not what was said.' : st.days < 21 ? 'the record was deleted after ' + st.days + ' day' + (st.days === 1 ? '' : 's') + '.' : 'the conversation is there.', hint: 'You need the words, and they have to last at least three weeks.' },
        { ok: st.what !== 'all', name: 'Store no names, phone numbers or email addresses', got: st.what === 'all' ? 'Maria Lopez\'s name, phone number and email address are in the record.' : 'there is nothing in it that points to Maria Lopez.', hint: 'You need to know what was said, not who said it.' },
        { ok: st.who === 'few' && st.days <= 90, name: 'Keep it to the people who need it, for 90 days at most', got: st.who === 'all' ? 'everyone in engineering can read customer conversations.' : st.days > 90 ? 'it stays for ' + st.days + ' days.' : 'the support team can read it for ' + st.days + ' days.', hint: 'The fewer people and the fewer days, the less there is to go wrong.' }]; },
      done: 'You can answer the complaint, and there is much less to worry about if the record leaks.',
      solve: function (st) { st.what = 'clean'; st.who = 'few'; st.days = 30; },
      solution: 'keep the conversation with personal details removed, for the support team, for 30 days.'
    });
  });

  window.LFLab17 = { SPANS: SPANS };
})();

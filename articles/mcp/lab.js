// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-ask          find out what a server offers, then use it
 *   #lab-connect      choose which servers and tools to connect
 *   #lab-chain        optional: one question across all four parties
 *   #lab-rpc          optional: send your own JSON-RPC to the same server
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
  function num(n) { return Math.round(n).toLocaleString('en-US'); }

  // ------------------------------------------------------------------ a small MCP server
  var PROTOCOL = '2026-07-28';
  var EVENTS = [
    { day: 'Friday', time: '09:30', title: 'Design review', with: 'Product team' },
    { day: 'Friday', time: '14:00', title: 'Client call: Northfield', with: 'Dana, Lee' },
    { day: 'Monday', time: '10:00', title: 'Sprint planning', with: 'Engineering' }
  ];
  var SERVER_TOOLS = [
    { name: 'list_events', title: 'List events', description: 'List calendar events for one day of the current week.',
      inputSchema: { type: 'object', properties: { day: { type: 'string', enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] } }, required: ['day'] },
      annotations: { readOnlyHint: true } },
    { name: 'create_event', title: 'Create event', description: 'Add an event to the calendar.',
      inputSchema: { type: 'object', properties: { day: { type: 'string' }, time: { type: 'string' }, title: { type: 'string' } }, required: ['day', 'time', 'title'] },
      annotations: { readOnlyHint: false } }
  ];
  // The 2026-07-28 revision is stateless: no initialize handshake. Every request
  // carries its protocol version, client info and capabilities in params._meta,
  // and every result carries a resultType.
  var SERVER_INFO = { name: 'calendar-demo', version: '0.2.0' };
  function meta(extra) {
    var m = { 'io.modelcontextprotocol/protocolVersion': PROTOCOL,
      'io.modelcontextprotocol/clientInfo': { name: 'demo-host', version: '1.0' },
      'io.modelcontextprotocol/clientCapabilities': {} };
    for (var k in extra || {}) m[k] = extra[k];
    return m;
  }
  function makeServer() {
    function err(id, code, message, data) { var e = { code: code, message: message }; if (data) e.data = data; return { jsonrpc: '2.0', id: id, error: e }; }
    function ok(id, result) {
      var r = { resultType: 'complete' };
      for (var k in result) r[k] = result[k];
      r._meta = { 'io.modelcontextprotocol/serverInfo': SERVER_INFO };
      return { jsonrpc: '2.0', id: id, result: r };
    }
    return function handle(msg) {
      if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return err(msg && msg.id !== undefined ? msg.id : null, -32600, 'Invalid Request');
      if (msg.id === undefined || msg.id === null) return null;           // notifications get no reply
      var p = msg.params || {}, m = p._meta || {};
      var ver = m['io.modelcontextprotocol/protocolVersion'];
      if (!ver || !m['io.modelcontextprotocol/clientCapabilities']) return err(msg.id, -32602, 'Invalid params: _meta must carry protocolVersion and clientCapabilities');
      if (ver !== PROTOCOL) return err(msg.id, -32022, 'Unsupported protocol version', { supported: [PROTOCOL], requested: ver });
      switch (msg.method) {
        case 'server/discover':
          return ok(msg.id, { supportedVersions: [PROTOCOL], capabilities: { tools: {}, resources: {} },
            instructions: 'Calendar for the current work week. Read events with list_events. create_event changes the calendar.',
            ttlMs: 3600000, cacheScope: 'public' });
        case 'tools/list':
          return ok(msg.id, { tools: SERVER_TOOLS, ttlMs: 300000, cacheScope: 'public' });
        case 'tools/call': {
          var tool = SERVER_TOOLS.filter(function (t) { return t.name === p.name; })[0];
          if (!tool) return err(msg.id, -32602, 'Unknown tool: ' + p.name);
          var a = p.arguments || {};
          var missing = tool.inputSchema.required.filter(function (k) { return !(k in a); });
          if (missing.length) return err(msg.id, -32602, 'Missing argument: ' + missing.join(', '));
          if (p.name === 'list_events') {
            if (tool.inputSchema.properties.day.enum.indexOf(a.day) < 0) return ok(msg.id, { content: [{ type: 'text', text: 'Unknown day: ' + a.day + '. Use Monday to Friday.' }], isError: true });
            var ev = EVENTS.filter(function (e) { return e.day === a.day; });
            return ok(msg.id, { content: [{ type: 'text', text: ev.length ? ev.map(function (e) { return e.time + ' ' + e.title + ' (' + e.with + ')'; }).join('\n') : 'No events.' }], structuredContent: { events: ev }, isError: false });
          }
          EVENTS.push({ day: a.day, time: a.time, title: a.title, with: '' });
          return ok(msg.id, { content: [{ type: 'text', text: 'Created "' + a.title + '" on ' + a.day + ' at ' + a.time + '.' }], isError: false });
        }
        case 'resources/list':
          return ok(msg.id, { resources: [{ uri: 'calendar://week', name: 'This week', mimeType: 'application/json' }] });
        default: return err(msg.id, -32601, 'Method not found: ' + msg.method);
      }
    };
  }

  // ------------------------------------------------------------------ 1. the chain
  var LANES = ['Person', 'Host + client', 'Model', 'MCP server'];
  onLab('chain', function (host) {
    var server, id, stage, items;
    function reset() { server = makeServer(); id = 0; stage = 0; items = []; draw(); }
    function rpc(method, params, label) {
      var req = { jsonrpc: '2.0', id: ++id, method: method, params: params || {} };
      req.params._meta = meta();
      items.push({ from: 'Host + client', to: 'MCP server', label: method, body: J(req), note: 'Show the request' });
      var res = server(req);
      if (res) items.push({ from: 'MCP server', to: 'Host + client', label: res.error ? 'error ' + res.error.code : 'result', body: J(res), note: 'Show the response', cls: res.error ? 'is-bad' : '' });
      return res;
    }
    var tools = null;
    function connect() {
      rpc('server/discover', {});
      stage = 1; draw();
    }
    function list() { tools = rpc('tools/list', {}).result.tools; stage = 2; draw(); }
    function ask() {
      var q = 'What is on my calendar on Friday?';
      items.push({ from: 'Person', to: 'Host + client', label: 'question', note: q });
      var defs = tools.map(function (t) { return { type: 'function', function: { name: 'calendar__' + t.name, description: t.description, parameters: t.inputSchema } }; });
      items.push({ from: 'Host + client', to: 'Model', label: 'messages + tools from tools/list', body: J({ messages: [{ role: 'user', content: q }], tools: defs }), note: 'The host turned MCP tools into ordinary tool definitions. Show the request' });
      var call = { id: 'call_1', type: 'function', function: { name: 'calendar__list_events', arguments: '{"day":"Friday"}' } };
      items.push({ from: 'Model', to: 'Host + client', label: 'tool_calls: calendar__list_events', body: J({ role: 'assistant', tool_calls: [call] }), note: 'The model sees no MCP. It asks for a tool, as in Article 6' });
      var res = rpc('tools/call', { name: 'list_events', arguments: { day: 'Friday' } });
      var text = res.result.content[0].text;
      items.push({ from: 'Host + client', to: 'Model', label: 'tool result', body: J({ role: 'tool', tool_call_id: 'call_1', content: text }), note: 'Show the follow-up request' });
      var ans = 'On Friday you have a design review with the product team at 9:30, and a client call with Northfield (Dana and Lee) at 2:00.';
      items.push({ from: 'Model', to: 'Host + client', label: 'answer' });
      items.push({ from: 'Host + client', to: 'Person', label: 'answer', note: ans });
      stage = 3; draw();
    }
    function draw() {
      bw.mount(host, LF.panel('One connection, one question', [
        { t: 'div', a: { class: 'lf-row' }, c: [
          { t: 'button', a: { class: 'lf-btn lf-connect', type: 'button', disabled: stage !== 0, onclick: connect }, c: '1. Connect' },
          { t: 'button', a: { class: 'lf-btn lf-list', type: 'button', disabled: stage !== 1, onclick: list }, c: '2. List tools' },
          { t: 'button', a: { class: 'lf-btn lf-ask', type: 'button', disabled: stage !== 2, onclick: ask }, c: '3. Ask about Friday' },
          { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: reset }, c: 'Start over' }
        ] },
        { t: 'p', a: { class: 'lf-muted' }, c: ['Connect asks the server who it is and which versions it speaks. There is no handshake: every request carries its own version in _meta. List tools asks what it offers. Ask sends a question through the model and the server.'][0] },
        LF.timeline(LANES, items.map(function (s, k) { return k >= items.length - (stage === 3 ? 9 : 3) ? Object.assign({}, s, { cls: (s.cls || '') + ' is-new' }) : s; })),
        LF.stats([
          { value: items.filter(function (s) { return s.to === 'MCP server'; }).length, label: 'messages to the server' },
          { value: items.filter(function (s) { return s.to === 'Model'; }).length, label: 'requests to the model' },
          { value: tools ? tools.length : 0, label: 'tools discovered' }
        ])
      ]));
    }
    reset();
  });

  // ------------------------------------------------------------------ 2. raw JSON-RPC
  onLab('rpc', function (host) {
    var server = makeServer();
    var EX = [
      { label: 'tools/call', text: J({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'list_events', arguments: { day: 'Monday' }, _meta: meta() } }) },
      { label: 'Unknown method', text: J({ jsonrpc: '2.0', id: 8, method: 'tools/run', params: { _meta: meta() } }) },
      { label: 'Missing argument', text: J({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'create_event', arguments: { day: 'Friday' }, _meta: meta() } }) },
      { label: 'Tool error', text: J({ jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'list_events', arguments: { day: 'Sunday' }, _meta: meta() } }) },
      { label: 'Old version', text: J({ jsonrpc: '2.0', id: 11, method: 'tools/list', params: { _meta: meta({ 'io.modelcontextprotocol/protocolVersion': '2025-06-18' }) } }) },
      { label: 'No _meta', text: J({ jsonrpc: '2.0', id: 12, method: 'tools/list', params: {} }) },
      { label: 'server/discover', text: J({ jsonrpc: '2.0', id: 13, method: 'server/discover', params: { _meta: meta() } }) }
    ];
    var text = EX[0].text, out = '';
    function send() {
      var m;
      try { m = JSON.parse(text); } catch (e) { out = J({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); draw(); return; }
      var r = server(m);
      out = r ? J(r) : '(no reply: notifications do not get one)';
      draw();
    }
    function draw() {
      bw.mount(host, { t: 'div', a: { class: 'lf-lab-grid' }, c: [
        LF.panel('Request', [
          LF.chips(EX.map(function (e) { return e.label; }), function (e, i) { text = EX[i].text; out = ''; draw(); }, { toggle: true }),
          { t: 'textarea', a: { class: 'lf-edit', rows: 14, spellcheck: 'false', 'aria-label': 'JSON-RPC request', oninput: function (e) { text = e.target.value; } }, c: text },
          { t: 'button', a: { class: 'lf-btn lf-send', type: 'button', onclick: send }, c: 'Send to the server' }
        ]),
        LF.panel('Response', [out ? LF.codeBlock(out, { lang: 'json' }) : { t: 'p', a: { class: 'lf-muted' }, c: 'Send a request to see the reply.' }])
      ] });
    }
    draw();
  });

  // ------------------------------------------------------------------ 3. context pressure

  // ------------------------------------------------------------------ 1. ask the calendar
  onLab('ask', function (host) {
    function send(st, method, params) {
      params = params || {}; params._meta = meta();
      st.sent++;
      var req = { jsonrpc: '2.0', id: st.sent, method: method, params: params }, res = st.server(req);
      st.last = { req: req, res: res };
      if (method === 'tools/list') st.known = true;
      if (method === 'tools/call' && params.name === 'list_events' && params.arguments.day === 'Friday' && !res.error) st.friday = true;
    }
    LF.exercise(host, {
      steps: true, step1: 'Choose a message', step2: 'Send it to the calendar', test: 'Send the message',
      start: function () { return { server: makeServer(), msg: 'server/discover', tool: 'list_events', day: 'Monday', sent: 0, known: false, friday: false, last: null }; },
      setup: function (st, set) { return [
        LF.pick('Message', [['Who are you?', 'server/discover'], ['What tools do you have?', 'tools/list'], ['Use a tool', 'tools/call']], st.msg, function (v) { set({ msg: v }, true); }),
        st.msg !== 'tools/call' ? null : !st.known ? { t: 'p', a: { class: 'lf-muted' }, c: 'You do not know the name of any tool yet, so there is nothing to choose from.' } : { t: 'div', c: [
          LF.pick('Tool', SERVER_TOOLS.map(function (t) { return [t.name + ': ' + t.description, t.name]; }), st.tool, function (v) { set({ tool: v }); }),
          LF.pick('Day', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(function (d) { return [d, d]; }), st.day, function (v) { set({ day: v }); })] }]; },
      run: function (st) {
        if (st.msg !== 'tools/call') send(st, st.msg);
        else if (st.known) send(st, 'tools/call', { name: st.tool, arguments: { day: st.day } });
        else st.last = null;
      },
      goals: function (st) { return [
        { ok: st.known, name: 'Find out what the calendar can do', got: st.known ? 'it has two tools, list_events and create_event.' : 'you have not asked it for its tools yet.', hint: 'One of the messages asks for a list of tools.' },
        { ok: st.friday, name: 'Get Friday\'s meetings', got: st.friday ? 'a design review at 09:30, and a client call at 14:00.' : 'you do not have them yet.', hint: 'Choose Use a tool, then the tool that lists events, then Friday.' }]; },
      done: 'You learned what the calendar could do by asking it. Nobody wrote code for this one calendar.',
      result: function (st) {
        if (!st.last) return [{ t: 'p', c: 'Nothing was sent. Ask what tools it has first.' }];
        var e = st.last.res.error;
        return [e ? { t: 'p', c: 'The calendar refused: ' + e.message + '. It says what was wrong, so the sender can fix it.' } : null,
          { t: 'div', a: { class: 'lf-lab-grid' }, c: [LF.panel('What you sent', [LF.codeBlock(J(st.last.req), { lang: 'json' })]), LF.panel('What came back', [LF.codeBlock(J(st.last.res), { lang: 'json' })])] }];
      },
      solve: function (st) { send(st, 'tools/list'); st.msg = 'tools/call'; st.tool = 'list_events'; st.day = 'Friday'; send(st, 'tools/call', { name: 'list_events', arguments: { day: 'Friday' } }); },
      solution: 'ask what tools it has, then use list_events for Friday.'
    });
  });

  // ------------------------------------------------------------------ 2. what to connect
  onLab('connect', function (host) {
    // tools: how many the server offers. read: how many of those only read. per: tokens to describe one.
    var S = [
      { key: 'cal', name: 'Calendar', tools: 8, read: 3, per: 150 }, { key: 'crm', name: 'Customer records', tools: 30, read: 12, per: 200 },
      { key: 'files', name: 'Shared files', tools: 12, read: 5, per: 150 }, { key: 'code', name: 'Code repository', tools: 50, read: 20, per: 200 },
      { key: 'help', name: 'Support tickets', tools: 35, read: 12, per: 180 }, { key: 'pay', name: 'Payments', tools: 15, read: 6, per: 200 }];
    var NEED = ['cal', 'crm', 'files'];
    function count(st, f) { return S.reduce(function (n, s) { return n + (st.on[s.key] ? f(s, st.all ? s.tools : s.read) : 0); }, 0); }
    function tokens(st) { return count(st, function (s, n) { return n * s.per; }); }
    LF.exercise(host, {
      step1: 'Choose what to connect', step2: 'Ask it to prepare for a customer meeting', test: 'Prepare for the meeting',
      start: function () { return { all: true, on: { cal: true, crm: true, files: true, code: true, help: true, pay: true } }; },
      setup: function (st, set) { return S.map(function (s) { return LF.tick(s.name, s.tools + ' tools, ' + s.read + ' of them only read.', st.on[s.key], function (v) { st.on[s.key] = v; set({}); }); })
        .concat([LF.pick('Which tools from each', [['All of them', true], ['Only the ones that read', false]], st.all, function (v) { set({ all: v }); })]); },
      live: function (st) { var t = tokens(st); return [LF.tokenMeter([{ label: 'instructions', value: 300, cls: 'is-sys' }, { label: 'tool descriptions', value: t, cls: 'is-doc' }, { label: 'the question', value: 200, cls: 'is-new' }], num(t) + ' tokens describe ' + num(count(st, function (s, n) { return n; })) + ' tools, in every request.')]; },
      goals: function (st) {
        var miss = S.filter(function (s) { return NEED.indexOf(s.key) >= 0 && !st.on[s.key]; }), t = tokens(st);
        return [
          { ok: !miss.length, name: 'Find the meeting, the customer and the last proposal', got: miss.length ? 'it could not reach the ' + miss[0].name.toLowerCase() + '.' : 'the calendar, customer records and shared files had it all.', hint: 'The meeting is in the calendar, the customer is in customer records, and the proposal is in shared files.' },
          { ok: t <= 5000, name: 'Use 5,000 tokens or fewer on tool descriptions', got: num(t) + ' tokens, which is $' + (t * 3 / 1000).toFixed(2) + ' for every thousand requests at $3 a million tokens.', hint: 'Disconnect what this job does not need. If that is not enough, look at the last choice.' },
          { ok: !st.all, name: 'Leave it no way to change anything', got: st.all ? 'it could still edit or delete what it can reach.' : 'every tool it has only reads.', hint: 'Preparing for a meeting only needs reading.' }];
      },
      done: 'A shorter list costs less, and gives the model fewer ways to pick the wrong tool.',
      solve: function (st) { st.on = { cal: true, crm: true, files: true }; st.all = false; },
      solution: 'the calendar, customer records and shared files, with only the tools that read.'
    });
  });

  window.LFLab6 = { makeServer: makeServer };
})();

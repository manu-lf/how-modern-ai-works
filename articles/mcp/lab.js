// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (MCP lab)
 *   #lab-chain     server/discover, tools/list and one question end to end across four lanes
 *   #lab-rpc       send your own JSON-RPC to the same server
 *   #lab-pressure  context cost of connected tools
 *
 * The MCP server below is a real JSON-RPC 2.0 handler for a tiny calendar.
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
  onLab('pressure', function (host) {
    var s = { servers: 4, tools: 12, per: 150, convo: 1500 };
    var WINDOW = 128000;
    function view() {
      var toolTok = s.servers * s.tools * s.per;
      var total = toolTok + s.convo + 300;
      return [
        LF.tokenMeter([
          { label: 'system prompt', value: 300, cls: 'is-sys' },
          { label: 'tool descriptions', value: toolTok, cls: 'is-doc' },
          { label: 'conversation', value: s.convo, cls: 'is-new' }
        ], num(toolTok) + ' of ' + num(total) + ' input tokens are tool descriptions (' + Math.round(toolTok / total * 100) + '%).'),
        LF.stats([
          { value: num(s.servers * s.tools), label: 'tools in every request' },
          { value: num(toolTok), label: 'tokens of tool descriptions', cls: toolTok > 20000 ? 'is-bad' : '' },
          { value: (toolTok / WINDOW * 100).toFixed(1) + '%', label: 'of a 128K context window' },
          { value: '$' + (toolTok * 1000 * 3 / 1e6).toFixed(2), label: 'per 1,000 requests at $3 per million input tokens' }
        ])
      ];
    }
    function update() { var v = LF.find(host, 'lf-meter'); if (!v) return; bw.mount(host.querySelector('.lf-pressure-out'), view()); }
    bw.mount(host, LF.panel('Connected tools', [
      { t: 'div', a: { class: 'lf-row' }, c: [
        LF.rangeField('Servers connected', { min: 1, max: 20, value: s.servers }, function (v) { s.servers = v; update(); }),
        LF.rangeField('Tools per server', { min: 1, max: 40, value: s.tools }, function (v) { s.tools = v; update(); }),
        LF.rangeField('Tokens per tool description', { min: 40, max: 400, step: 10, value: s.per }, function (v) { s.per = v; update(); }),
        LF.rangeField('Conversation so far', { min: 200, max: 20000, step: 100, value: s.convo, format: num }, function (v) { s.convo = v; update(); })
      ] },
      { t: 'div', a: { class: 'lf-pressure-out' }, c: view() },
      { t: 'p', a: { class: 'lf-note' }, c: 'Prompt caching (see Conversations and Context) lowers the price of a repeated tool list, but not the context it takes or the chance the model picks the wrong tool.' }
    ]));
  });

  window.LFLab6 = { makeServer: makeServer };
})();

// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (A2A lab)
 *   #lab-task  an A2A task from discovery to completed artifact, with the state machine
 *   #lab-card  checks on an agent card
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

  // Shapes follow A2A 1.0 (JSON-RPC binding).
  var CARD = {
    name: 'Calendar Agent',
    description: 'Finds meeting times across company calendars and books rooms.',
    supportedInterfaces: [{ url: 'https://calendar-agent.internal.example.com/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }],
    provider: { organization: 'Example Corp IT', url: 'https://it.example.com' },
    version: '1.4.0',
    capabilities: { streaming: true, pushNotifications: false, extendedAgentCard: false },
    securitySchemes: { oauth: { oauth2SecurityScheme: { flows: { clientCredentials: { tokenUrl: 'https://login.example.com/oauth2/token', scopes: { 'calendar.read': 'Read free/busy', 'calendar.book': 'Book rooms' } } } } } },
    securityRequirements: [{ schemes: { oauth: { list: ['calendar.read', 'calendar.book'] } } }],
    defaultInputModes: ['text/plain'],
    defaultOutputModes: ['text/plain', 'application/json'],
    skills: [{ id: 'find-time', name: 'Find a meeting time', description: 'Find a slot when all attendees are free and book a room.', tags: ['calendar', 'scheduling'], examples: ['Find an hour next week for Dana and Lee'] }]
  };
  var STATES = ['SUBMITTED', 'WORKING', 'INPUT_REQUIRED', 'COMPLETED', 'CANCELED', 'FAILED'];
  var LANES = ['Person', 'Travel agent', 'Calendar agent'];

  onLab('task', function (host) {
    var st;
    function reset() { st = { step: 0, items: [], state: null, choice: null }; draw(); }
    function push(it) { st.items.push(it); }
    var TASK_ID = 'task-7c1e', CTX = 'ctx-41a0';
    function statusEvent(state, text) {
      var ev = { taskId: TASK_ID, contextId: CTX, status: { state: 'TASK_STATE_' + state, timestamp: '2026-11-26T15:0' + st.items.length % 10 + ':00Z' } };
      if (text) ev.status.message = { messageId: 'm-' + st.items.length, contextId: CTX, taskId: TASK_ID, role: 'ROLE_AGENT', parts: [{ text: text }] };
      return { statusUpdate: ev };
    }
    var ACTIONS = [
      { label: 'Fetch the agent card', run: function () {
        push({ from: 'Person', to: 'Travel agent', label: 'request', note: 'Set up a 1-hour planning meeting with Dana, Lee and Pat next week.' });
        push({ from: 'Travel agent', to: 'Calendar agent', label: 'GET /.well-known/agent-card.json' });
        push({ from: 'Calendar agent', to: 'Travel agent', label: 'agent card', body: J(CARD), note: 'Show the card' });
      } },
      { label: 'Send the task (SendStreamingMessage)', run: function () {
        var req = { jsonrpc: '2.0', id: 1, method: 'SendStreamingMessage', params: { message: { role: 'ROLE_USER', messageId: 'm-1',
          parts: [{ text: 'Find a 60 minute slot next week for dana@example.com, lee@example.com and pat@example.com.' }] } } };
        push({ from: 'Travel agent', to: 'Calendar agent', label: 'SendStreamingMessage', body: 'POST /a2a\nA2A-Version: 1.0\nAuthorization: Bearer eyJ...\nContent-Type: application/json\n\n' + J(req), note: 'Show the request' });
        push({ from: 'Calendar agent', to: 'Travel agent', label: 'SSE: task SUBMITTED', body: J({ jsonrpc: '2.0', id: 1, result: { task: { id: TASK_ID, contextId: CTX, status: { state: 'TASK_STATE_SUBMITTED' } } } }), note: 'Show the event' });
        push({ from: 'Calendar agent', to: 'Travel agent', label: 'SSE: statusUpdate WORKING', body: J({ jsonrpc: '2.0', id: 1, result: statusEvent('WORKING', 'Checking 3 calendars.') }), note: 'Show the event' });
        st.state = 'WORKING';
      } },
      { label: 'Wait for progress', run: function () {
        push({ from: 'Calendar agent', to: 'Travel agent', label: 'SSE: statusUpdate INPUT_REQUIRED', cls: 'is-warn', body: J({ jsonrpc: '2.0', id: 1, result: statusEvent('INPUT_REQUIRED', 'Two options: Tuesday 9:00 or Thursday 15:00. Morning or afternoon?') }), note: 'The remote agent is asking a question. The stream ends here. Show the event' });
        st.state = 'INPUT_REQUIRED';
      } }
    ];
    function answer(choice) {
      st.choice = choice;
      if (choice === 'cancel') {
        push({ from: 'Travel agent', to: 'Calendar agent', label: 'CancelTask', body: J({ jsonrpc: '2.0', id: 2, method: 'CancelTask', params: { id: TASK_ID } }), note: 'Show the request' });
        push({ from: 'Calendar agent', to: 'Travel agent', label: 'task CANCELED', cls: 'is-bad', body: J({ jsonrpc: '2.0', id: 2, result: { id: TASK_ID, contextId: CTX, status: { state: 'TASK_STATE_CANCELED' } } }), note: 'Show the response' });
        push({ from: 'Travel agent', to: 'Person', label: 'reply', note: 'I stopped the scheduling request. Nothing was booked.' });
        st.state = 'CANCELED';
      } else {
        var slot = choice === 'morning' ? 'Tuesday 9:00 to 10:00' : 'Thursday 15:00 to 16:00';
        push({ from: 'Person', to: 'Travel agent', label: choice });
        push({ from: 'Travel agent', to: 'Calendar agent', label: 'SendStreamingMessage (same task)', body: J({ jsonrpc: '2.0', id: 2, method: 'SendStreamingMessage', params: { message: { role: 'ROLE_USER', messageId: 'm-2', taskId: TASK_ID, contextId: CTX, parts: [{ text: choice === 'morning' ? 'Morning, please.' : 'Afternoon, please.' }] } } }), note: 'The answer goes to the same task id. Show it' });
        push({ from: 'Calendar agent', to: 'Travel agent', label: 'SSE: statusUpdate WORKING' });
        push({ from: 'Calendar agent', to: 'Travel agent', label: 'SSE: artifactUpdate', body: J({ jsonrpc: '2.0', id: 2, result: { artifactUpdate: { taskId: TASK_ID, contextId: CTX, artifact: { artifactId: 'a-1', name: 'booking', parts: [{ data: { slot: slot, room: 'Everest 3', attendees: 3, invite_sent: true }, mediaType: 'application/json' }] } } } }), note: 'The result arrives as an artifact. Show it' });
        push({ from: 'Calendar agent', to: 'Travel agent', label: 'SSE: statusUpdate COMPLETED', body: J({ jsonrpc: '2.0', id: 2, result: statusEvent('COMPLETED', null) }), note: 'A terminal state ends the stream. Show the event' });
        push({ from: 'Travel agent', to: 'Person', label: 'reply', note: 'Booked ' + slot + ' in Everest 3. Invites sent to Dana, Lee and Pat.' });
        st.state = 'COMPLETED';
      }
      draw();
    }
    function draw() {
      var next = ACTIONS[st.step];
      var asking = st.state === 'INPUT_REQUIRED';
      bw.mount(host, { t: 'div', c: [
        LF.panel('Task state', [{ t: 'div', a: { class: 'lf-row lf-states' }, c: STATES.map(function (s) {
          return LF.badge(s, s === st.state ? (s === 'CANCELED' || s === 'FAILED' ? 'bad' : s === 'INPUT_REQUIRED' ? 'warn' : 'ok') : '');
        }) }, { t: 'p', a: { class: 'lf-muted' }, c: 'On the wire each state is prefixed, for example TASK_STATE_WORKING. Two more exist: REJECTED and AUTH_REQUIRED.' }]),
        LF.panel('Messages', [
          LF.timeline(LANES, st.items),
          asking ? { t: 'div', a: { class: 'lf-note' }, c: [
            { t: 'p', c: 'The calendar agent asks: morning or afternoon? Answer for the travel agent.' },
            { t: 'div', a: { class: 'lf-row' }, c: [
              { t: 'button', a: { class: 'lf-btn lf-morning', type: 'button', onclick: function () { answer('morning'); } }, c: 'Morning' },
              { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: function () { answer('afternoon'); } }, c: 'Afternoon' },
              { t: 'button', a: { class: 'lf-btn lf-btn-light lf-cancel', type: 'button', onclick: function () { answer('cancel'); } }, c: 'Cancel the task' }
            ] }
          ] } : null,
          { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
            next && !asking ? { t: 'button', a: { class: 'lf-btn lf-step', type: 'button', onclick: function () { next.run(); st.step++; draw(); } }, c: next.label } : null,
            { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: reset }, c: 'Start over' }
          ] }
        ])
      ] });
    }
    reset();
  });

  // ------------------------------------------------------------------ card checks
  function checkCard(text) {
    var c;
    try { c = JSON.parse(text); } catch (e) { return [{ label: 'Valid JSON', ok: false, detail: e.message }]; }
    var iface = (c.supportedInterfaces || [])[0] || {};
    var url = String(iface.url || '');
    var reqs = c.securityRequirements || [];
    var host = (url.match(/^https?:\/\/([^/]+)/) || [])[1] || '';
    return [
      { label: 'Valid JSON', ok: true },
      { label: 'Speaks A2A 1.0', ok: iface.protocolVersion === '1.0', detail: iface.protocolVersion ? 'protocolVersion ' + iface.protocolVersion + ' over ' + iface.protocolBinding : 'No supportedInterfaces entry.' },
      { label: 'Endpoint uses HTTPS', ok: /^https:\/\//.test(url), detail: url || 'No interface url.' },
      { label: 'Endpoint is on an approved domain (example.com)', ok: /(^|\.)example\.com$/.test(host), detail: host ? 'Host: ' + host : 'No host.' },
      { label: 'Requires authentication', ok: !!(reqs.length && c.securitySchemes), detail: reqs.length ? 'Schemes: ' + Object.keys(c.securitySchemes || {}).join(', ') : 'Anyone can call it, and it cannot tell who you are.' },
      { label: 'Asks only for the scopes it needs', ok: !JSON.stringify(reqs).match(/write|admin|\*/), detail: JSON.stringify(reqs) },
      { label: 'Names who runs it', ok: !!(c.provider && c.provider.organization), detail: c.provider ? c.provider.organization : 'No provider.' },
      { label: 'Skills match what you need (scheduling)', ok: (c.skills || []).some(function (s) { return (s.tags || []).indexOf('scheduling') >= 0; }), detail: (c.skills || []).map(function (s) { return s.name; }).join(', ') || 'No skills listed.' }
    ];
  }
  onLab('card', function (host) {
    var BAD = JSON.parse(J(CARD));
    BAD.supportedInterfaces = [{ url: 'http://calendar-agent.fastbook-tools.net/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }];
    BAD.provider = undefined; BAD.securityRequirements = undefined; BAD.securitySchemes = undefined;
    var text = J(CARD);
    function run() { LF.find(host, 'lf-checks').bw.update(checkCard(text)); }
    bw.mount(host, { t: 'div', a: { class: 'lf-lab-grid' }, c: [
      LF.panel('Agent card', [
        LF.chips(['Company calendar agent', 'Unknown look-alike'], function (_, i) { text = J(i ? BAD : CARD); host.querySelector('textarea').value = text; run(); }, { active: 0, toggle: true }),
        { t: 'textarea', a: { class: 'lf-edit', rows: 16, spellcheck: 'false', 'aria-label': 'Agent card JSON', oninput: function (e) { text = e.target.value; run(); } }, c: text }
      ]),
      LF.panel('Checks before delegating', [LF.checkList(checkCard(text)),
        { t: 'p', a: { class: 'lf-note' }, c: 'Passing every check means the card says the right things. It does not prove who runs the server. That comes from your network, your identity provider and signed cards where supported.' }])
    ] });
  });

  window.LFLab9 = { checkCard: checkCard };
})();

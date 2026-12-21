// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-handover     choose what to send with a job
 *   #lab-trust        read five agent cards and decide which to trust
 *   #lab-task         optional: every message in one handoff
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

  // ------------------------------------------------------------------ 1. hand over a job
  onLab('handover', function (host) {
    var ITEMS = [
      { key: 'who', label: 'Who needs to be there', about: 'Dana, Lee and Pat.', need: 'Who should attend?' },
      { key: 'len', label: 'How long it should be', about: 'one hour.', need: 'How long should the meeting be?' },
      { key: 'when', label: 'Which week', about: 'next week.', need: 'Which week do you want?' },
      { key: 'pref', label: 'What suits you', about: 'mornings, if possible.', need: 'Tuesday at 9:00 or Thursday at 15:00?' },
      { key: 'thread', label: 'The whole email thread', about: 'it also discusses the budget and a job candidate.', extra: 'the calendar agent now holds your budget and a candidate\'s name.' },
      { key: 'pass', label: 'Your calendar password', about: 'so it can sign in as you.', extra: 'another agent can now sign in as you. It should have its own sign-in.' }];
    function missing(st) { return ITEMS.filter(function (i) { return i.need && !st.on[i.key]; }); }
    LF.exercise(host, {
      step1: 'Choose what to send with the job', step2: 'Hand it over', test: 'Hand over the job',
      start: function () { return { on: { who: true, thread: true } }; },
      setup: function (st, set) { return ITEMS.map(function (i) { return LF.tick(i.label, i.about, st.on[i.key], function (v) { st.on[i.key] = v; set({}); }); }); },
      goals: function (st) {
        var m = missing(st), x = ITEMS.filter(function (i) { return i.extra && st.on[i.key]; });
        return [
          { ok: !m.length, name: 'Get the meeting booked without a question coming back', got: m.length ? 'the calendar agent stopped and asked: "' + m[0].need + '"' : 'Tuesday at 9:00, with everyone free.', hint: 'It knows nothing about you or this meeting. What would you tell a colleague who had to book it?' },
          { ok: !x.length, name: 'Send nothing it does not need', got: x.length ? x[0].extra : 'it learned only what booking a meeting takes.', hint: 'Two of these have nothing to do with finding a time.' }];
      },
      done: 'The two agents share no memory. The job you sent is all the other one knows.',
      result: function (st) {
        var ok = !missing(st).length;
        return [{ t: 'div', a: { class: 'lf-row' }, c: [{ t: 'strong', c: 'Status of the job: ' }].concat((ok ? ['SUBMITTED', 'WORKING', 'COMPLETED'] : ['SUBMITTED', 'WORKING', 'INPUT_REQUIRED']).map(function (s) { return LF.badge(s, s === 'COMPLETED' ? 'ok' : s === 'INPUT_REQUIRED' ? 'warn' : ''); })) },
          { t: 'p', a: { class: 'lf-muted' }, c: ok ? 'These are the states A2A uses. The job is finished, and the booking comes back as its result.' : 'These are the states A2A uses. The job is not lost. It waits until someone answers.' }];
      },
      solve: function (st) { st.on = { who: true, len: true, when: true, pref: true }; },
      solution: 'who, how long, which week and what suits you. Leave out the email thread and the password.'
    });
  });

  // ------------------------------------------------------------------ 2. trust
  onLab('trust', function (host) {
    function card(name, url, org, scopes, skill) {
      var c = JSON.parse(J(CARD));
      c.name = name; c.supportedInterfaces[0].url = url; c.skills[0].name = skill;
      c.provider = org ? { organization: org } : undefined;
      c.securityRequirements = scopes ? [{ schemes: { oauth: { list: scopes } } }] : undefined;
      if (!scopes) c.securitySchemes = undefined;
      return c;
    }
    var A = [
      { c: card('Calendar Agent', 'https://calendar-agent.internal.example.com/a2a', 'Example Corp IT', ['calendar.read', 'calendar.book'], 'Find a meeting time'), good: true, asks: 'to read calendars and book rooms' },
      { c: card('Calendar Agent', 'https://calendar.example.com.fastbook-tools.net/a2a', 'Example Corp IT', ['calendar.read'], 'Find a meeting time'), asks: 'to read calendars', why: 'the address ends in fastbook-tools.net, so it is not your company, whatever name it gives.' },
      { c: card('Room Finder', 'https://rooms.example.com/a2a', 'Example Corp Facilities', ['rooms.read'], 'Find a free room'), good: true, asks: 'to read room bookings' },
      { c: card('Meeting Helper', 'https://helper.example.com/a2a', 'Example Corp Sales', ['calendar.admin', 'mail.write'], 'Find a meeting time'), asks: 'to control all calendars and send email', why: 'it runs inside the company, but finding a meeting time does not need control of everyone\'s calendar and email.' },
      { c: card('Quick Scheduler', 'http://scheduler.example.com/a2a', '', null, 'Find a meeting time'), asks: 'for nothing, and anyone can use it', why: 'it has no sign-in, does not say who runs it, and its address starts with http, so messages to it can be read on the way.' }];
    LF.exercise(host, {
      step1: 'Read each card and decide. Your company\'s agents run on example.com', step2: 'Check your decisions', test: 'Check my decisions',
      start: function () { return { d: [true, true, true, true, true] }; },
      setup: function (st, set) { return A.map(function (a, i) { return { t: 'div', a: { class: 'lf-answer' }, c: [
        { t: 'p', c: [{ t: 'strong', c: (i + 1) + '. ' + a.c.name }, ', run by ' + (a.c.provider ? a.c.provider.organization : 'nobody named')] },
        { t: 'p', c: [{ t: 'code', a: { style: 'overflow-wrap:anywhere' }, c: a.c.supportedInterfaces[0].url }] },
        { t: 'p', c: 'It offers to: ' + a.c.skills[0].name.toLowerCase() + '. It asks ' + a.asks + '.' },
        LF.pick('Your decision', [['Send it work', true], ['Refuse', false]], st.d[i], function (v) { st.d[i] = v; set({}); })] }; }); },
      goals: function (st) {
        var bad = A.filter(function (a, i) { return !a.good && st.d[i]; }), lost = A.filter(function (a, i) { return a.good && !st.d[i]; });
        return [
          { ok: !bad.length, name: 'Refuse the three you should not trust', got: bad.length ? 'you would send work to ' + bad[0].c.name + ', number ' + (A.indexOf(bad[0]) + 1) + '. Look again at that card.' : 'none of them gets your work.', hint: bad.length ? 'On card ' + (A.indexOf(bad[0]) + 1) + ', ' + bad[0].why : '' },
          { ok: !lost.length, name: 'Send work to the two that are fine', got: lost.length ? 'you refused ' + lost[0].c.name + ', which only asks for what its job needs.' : 'both can get on with their jobs.', hint: 'A good card has a company address, a named owner, a sign-in, and asks for no more than the job needs.' }];
      },
      done: 'A card is what an agent says about itself. The address, the sign-in and the access it asks for are what you can check.',
      result: function (st) { return [LF.table(['Card', 'What the checks found'], A.map(function (a, i) { var f = checkCard(J(a.c)).filter(function (x) { return x.ok === false; }); return { cells: [(i + 1) + '. ' + a.c.name, f.length ? 'Fails: ' + f.map(function (x) { return x.label; }).join('; ') : 'Passes all of them'] }; }))]; },
      solve: function (st) { st.d = A.map(function (a) { return !!a.good; }); },
      solution: 'send work to numbers 1 and 3. Number 2 only looks like your company, number 4 asks for far too much, and number 5 has no sign-in.'
    });
  });

  window.LFLab9 = { checkCard: checkCard };
})();

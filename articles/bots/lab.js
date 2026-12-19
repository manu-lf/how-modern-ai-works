// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Bots lab)
 *   #lab-slack  a mock Slack channel with per-user access filtering
 *   #lab-voice  a voice bot latency budget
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

  var PEOPLE = [
    { id: 'U07PRIYA', name: 'Priya', title: 'HR manager', roles: ['all', 'hr'], vacation: 9 },
    { id: 'U07SAM', name: 'Sam', title: 'Software engineer', roles: ['all', 'eng'], vacation: 14 }
  ];
  // Each document has an access rule. 'self' means only the person the record is about.
  var DOCS = [
    { id: 'leave-policy', title: 'Parental leave policy', access: 'all', text: 'Employees get 16 weeks of paid parental leave.' },
    { id: 'salary-bands', title: 'Salary bands 2026', access: 'hr', text: 'Senior Engineer band: $148,000 to $182,000.' },
    { id: 'vacation-U07PRIYA', title: 'Vacation balance: Priya', access: 'self:U07PRIYA', text: 'Priya has 9 vacation days left.' },
    { id: 'vacation-U07SAM', title: 'Vacation balance: Sam', access: 'self:U07SAM', text: 'Sam has 14 vacation days left.' }
  ];
  var QUESTIONS = [
    { text: 'What is the salary band for a senior engineer?', wants: ['salary-bands'] },
    { text: 'How many vacation days do I have left?', wants: ['vacation-self'] },
    { text: 'How many vacation days does Priya have?', wants: ['vacation-U07PRIYA'] },
    { text: 'How long is parental leave?', wants: ['leave-policy'] }
  ];

  function canSee(person, doc, shared) {
    if (shared) return true;
    if (doc.access.indexOf('self:') === 0) return doc.access.slice(5) === person.id;
    return person.roles.indexOf(doc.access) >= 0;
  }
  function answer(person, q, shared) {
    var ids = q.wants.map(function (w) { return w === 'vacation-self' ? 'vacation-' + person.id : w; });
    var allowed = DOCS.filter(function (d) { return canSee(person, d, shared); });
    var found = allowed.filter(function (d) { return ids.indexOf(d.id) >= 0; });
    var leak = found.some(function (d) { return !canSee(person, d, false); });
    return { allowed: allowed, found: found, leak: leak,
      text: found.length ? found.map(function (d) { return d.text; }).join(' ') + ' (Source: ' + found.map(function (d) { return d.title; }).join(', ') + ')'
        : 'I could not find anything you have access to that answers that. You can ask HR directly in #ask-hr.' };
  }

  onLab('slack', function (host) {
    var st = { who: 1, q: 1, shared: false, log: [], last: null };
    function ask() {
      var p = PEOPLE[st.who], q = QUESTIONS[st.q], r = answer(p, q, st.shared);
      st.log.push({ who: 'you', label: p.name + ' (' + p.title + ')', text: q.text });
      st.log.push({ who: 'assistant', label: 'HR Bot' + (r.leak ? '  (leaked data)' : ''), text: r.text });
      st.last = { p: p, q: q, r: r };
      draw();
    }
    function wire() {
      if (!st.last) return { t: 'p', a: { class: 'lf-muted' }, c: 'Ask something to see the messages behind the reply.' };
      var p = st.last.p, q = st.last.q, r = st.last.r;
      var ev = { type: 'event_callback', event: { type: 'app_mention', user: p.id, channel: 'C01HELP', text: '<@U0BOT> ' + q.text, ts: '1732620000.000200' } };
      return LF.timeline(['Slack', 'Bot app', 'Search', 'Model'], [
        { from: 'Slack', to: 'Bot app', label: 'event: app_mention', body: J(ev), note: 'Show the event' },
        { from: 'Bot app', to: 'Bot app', label: st.shared ? 'search as: bot service account' : 'search as: ' + p.name + ' ' + JSON.stringify(p.roles), cls: st.shared ? 'is-bad' : '' },
        { from: 'Bot app', to: 'Search', label: 'query, ' + r.allowed.length + ' of ' + DOCS.length + ' docs visible', body: J({ query: q.text, filter: st.shared ? 'none' : { access_any: p.roles.concat(['self:' + p.id]) } }), note: 'Show the search request' },
        { from: 'Search', to: 'Bot app', label: r.found.length ? 'found: ' + r.found.map(function (d) { return d.id; }).join(', ') : 'nothing found', cls: r.leak ? 'is-bad' : '' },
        { from: 'Bot app', to: 'Model', label: 'messages + retrieved text' },
        { from: 'Model', to: 'Bot app', label: 'answer' },
        { from: 'Bot app', to: 'Slack', label: 'chat.postMessage (thread)', body: J({ channel: 'C01HELP', thread_ts: '1732620000.000200', text: r.text }), note: 'Show the reply call' }
      ]);
    }
    function draw() {
      bw.mount(host, { t: 'div', c: [
        LF.panel('Who is asking, and what', [
          { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Person' },
            LF.chips(PEOPLE.map(function (p) { return p.name + ', ' + p.title; }), function (_, i) { st.who = i; }, { active: st.who, toggle: true })] },
          LF.chips(QUESTIONS.map(function (q) { return q.text; }), function (_, i) { st.q = i; }, { active: st.q, toggle: true }),
          { t: 'div', a: { class: 'lf-row' }, c: [
            { t: 'button', a: { class: 'lf-btn lf-ask', type: 'button', onclick: ask }, c: 'Ask in #ask-hr' },
            LF.toggle('Bot searches with one shared service account', st.shared, function (v) { st.shared = v; }),
            { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { st.log = []; st.last = null; draw(); } }, c: 'Clear channel' }
          ] }
        ]),
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel('#ask-hr', [LF.chatLog(st.log, { short: true })]),
          LF.panel('Behind the last reply', [wire()])
        ] }
      ] });
      var log = host.querySelector('.lf-chat-log'); if (log) log.scrollTop = log.scrollHeight;
    }
    draw();
  });

  // ------------------------------------------------------------------ voice
  onLab('voice', function (host) {
    var STAGES = [
      { key: 'eos', label: 'End-of-speech wait', min: 100, max: 1000, v: 500, cls: 'is-sys' },
      { key: 'stt', label: 'Speech to text (final)', min: 50, max: 600, v: 200, cls: 'is-doc' },
      { key: 'llm', label: 'Model time to first token', min: 100, max: 2000, v: 450, cls: 'is-new' },
      { key: 'tts', label: 'Text to speech, first audio', min: 50, max: 600, v: 150, cls: 'is-cached' },
      { key: 'net', label: 'Network, both ways', min: 20, max: 400, v: 100, cls: 'is-hist' }
    ];
    var s2s = false;
    function total() {
      if (s2s) return STAGES[0].v + Math.round(STAGES[2].v * 0.9) + STAGES[4].v;
      return STAGES.reduce(function (n, x) { return n + x.v; }, 0);
    }
    function feel(t) {
      if (t <= 800) return { text: 'Feels like a conversation', kind: 'ok' };
      if (t <= 1500) return { text: 'Noticeable pause', kind: 'warn' };
      return { text: 'Callers start talking over it or hang up', kind: 'bad' };
    }
    function out() {
      var t = total(), f = feel(t);
      var segs = s2s ? [
        { label: 'end-of-speech', value: STAGES[0].v, cls: 'is-sys' },
        { label: 'speech-to-speech model', value: Math.round(STAGES[2].v * 0.9), cls: 'is-new' },
        { label: 'network', value: STAGES[4].v, cls: 'is-hist' }
      ] : STAGES.map(function (x) { return { label: x.label.split(' ')[0].toLowerCase() === 'end-of-speech' ? 'end-of-speech' : x.label, value: x.v, cls: x.cls }; });
      return [
        LF.tokenMeter(segs, 'From the moment the caller stops talking to the first sound of the reply.'),
        { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'strong', a: { class: 'lf-voice-total' }, c: t.toLocaleString('en-US') + ' ms' }, LF.badge(f.text, f.kind)] }
      ];
    }
    function update() { bw.mount(host.querySelector('.lf-voice-out'), out()); }
    bw.mount(host, LF.panel('Time to first sound', [
      { t: 'div', a: { class: 'lf-row' }, c: STAGES.map(function (x) {
        return LF.rangeField(x.label, { min: x.min, max: x.max, step: 10, value: x.v, format: function (v) { return v + ' ms'; } }, function (v) { x.v = v; update(); });
      }) },
      LF.toggle('Use a speech-to-speech model (no separate transcription or voice stages)', s2s, function (v) { s2s = v; update(); }),
      { t: 'div', a: { class: 'lf-voice-out' }, c: out() },
      { t: 'p', a: { class: 'lf-note' }, c: 'In conversation between people, the gap between turns is often a few hundred milliseconds. Shortening the end-of-speech wait helps most, but set it too short and the bot interrupts people who pause to think.' }
    ]));
  });

  window.LFLab8 = { answer: answer, PEOPLE: PEOPLE, QUESTIONS: QUESTIONS };
})();

// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-access       decide whose access the bot uses, and who may open what
 *   #lab-phone        fit a phone bot's reply into one second
 *   #lab-slack        optional: the messages behind one reply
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

  // ------------------------------------------------------------------ 1. who may see what
  onLab('access', function (host) {
    // Who should get an answer to each question: Priya, then Sam.
    var SHOULD = [[true, false], [true, true], [true, false], [true, true]];
    function docs(st) { return DOCS.map(function (d) {
      var rule = d.id === 'leave-policy' ? 'all' : d.id === 'salary-bands' ? st.salary : st.vacation === 'self' ? d.access : st.vacation;
      return { id: d.id, title: d.title, text: d.text, access: rule }; }); }
    function asked(st) {
      var out = [];
      QUESTIONS.forEach(function (q, qi) { PEOPLE.forEach(function (p, pi) {
        var id = q.wants[0] === 'vacation-self' ? 'vacation-' + p.id : q.wants[0], d = docs(st).filter(function (x) { return x.id === id; })[0];
        out.push({ p: p, q: q.text, got: canSee(p, d, st.as === 'bot'), should: SHOULD[qi][pi], text: d.text });
      }); });
      return out;
    }
    var WHO = [['Everyone', 'all'], ['Only HR', 'hr']];
    LF.exercise(host, {
      step1: 'Set the bot\'s access', step2: 'Have two people ask', test: 'Ask eight questions',
      start: function () { return { as: 'bot', salary: 'all', vacation: 'all' }; },
      setup: function (st, set) { return [
        LF.pick('The bot searches with', [['One account of its own, which can open everything', 'bot'], ['The access of the person asking', 'person']], st.as, function (v) { set({ as: v }); }),
        LF.pick('Who may open the salary bands', WHO, st.salary, function (v) { set({ salary: v }); }),
        LF.pick('Who may open a person\'s vacation record', WHO.concat([['Only that person', 'self']]), st.vacation, function (v) { set({ vacation: v }); })]; },
      goals: function (st) {
        var a = asked(st), leak = a.filter(function (x) { return x.got && !x.should; }), miss = a.filter(function (x) { return !x.got && x.should; });
        return [
          { ok: !leak.length, name: 'Nobody sees what they should not', got: leak.length ? leak[0].p.name + ' asked "' + leak[0].q + '" and was told.' : 'Sam could not see salaries or Priya\'s record.', hint: st.as === 'bot' && st.salary === 'hr' ? 'Your rules are fine, but the bot has its own key to every door. Whose access should it use?' : 'Sam is an engineer. Check who may open each kind of record, and whose access the bot uses.' },
          { ok: !miss.length, name: 'Everyone gets the answers they should', got: miss.length ? miss[0].p.name + ' asked "' + miss[0].q + '" and got nothing.' : 'every fair question was answered.', hint: 'Sam should be able to see their own vacation days.' }];
      },
      done: 'The same question now gets a different answer, depending on who asks.',
      result: function (st) { return [LF.table(['Who asks', 'Question', 'Answer', ''], asked(st).map(function (x) { var ok = x.got === x.should; return { cls: ok ? '' : 'is-bad', cells: [x.p.name + ', ' + x.p.title, x.q, x.got ? x.text : 'I could not find anything you have access to.', LF.badge(ok ? 'right' : x.got ? 'leaked' : 'refused', ok ? 'ok' : 'bad')] }; }))]; },
      solve: function (st) { st.as = 'person'; st.salary = 'hr'; st.vacation = 'self'; },
      solution: 'search with the access of the person asking, keep salaries to HR, and keep each vacation record to its owner. Rules alone do nothing while the bot uses an account that skips them.'
    });
  });

  // ------------------------------------------------------------------ 2. a voice bot
  onLab('phone', function (host) {
    // Pauses, in milliseconds, that ten callers leave in the middle of a sentence.
    var PAUSES = [120, 180, 200, 250, 280, 320, 380, 430, 480, 650];
    function parts(st) { return [
      { label: 'waiting to be sure', value: st.wait, cls: 'is-sys' }, { label: 'speech to text', value: st.stt === 'live' ? 80 : 300, cls: 'is-doc' },
      { label: 'model', value: st.model === 'small' ? 250 : 700, cls: 'is-new' }, { label: 'text to speech', value: st.voice === 'first' ? 100 : 800, cls: 'is-cached' }, { label: 'phone network', value: 80, cls: 'is-hist' }]; }
    function total(st) { return parts(st).reduce(function (n, p) { return n + p.value; }, 0); }
    function cut(st) { return PAUSES.filter(function (p) { return p > st.wait; }).length; }
    LF.exercise(host, {
      step1: 'Set up the phone bot', step2: 'Take ten calls', test: 'Take ten calls',
      start: function () { return { wait: 900, stt: 'after', model: 'large', voice: 'whole' }; },
      setup: function (st, set) { return [
        LF.rangeField('Silence before it decides you have finished', { min: 100, max: 1000, step: 50, value: st.wait, format: function (v) { return v + ' ms'; } }, function (v) { set({ wait: v }); }),
        LF.pick('Turning speech into text', [['After you finish', 'after'], ['While you are still talking', 'live']], st.stt, function (v) { set({ stt: v }); }),
        LF.pick('Which model answers', [['A large one', 'large'], ['A small, quick one', 'small']], st.model, function (v) { set({ model: v }); }),
        LF.pick('It starts speaking', [['When the whole reply is ready', 'whole'], ['As soon as the first words are ready', 'first']], st.voice, function (v) { set({ voice: v }); })]; },
      live: function (st) { return [LF.tokenMeter(parts(st), (total(st) / 1000).toFixed(2) + ' seconds from the end of your sentence to its first word.')]; },
      goals: function (st) { var t = total(st), c = cut(st); return [
        { ok: t <= 1000, name: 'Start answering within one second', got: 'it took ' + (t / 1000).toFixed(2) + ' seconds.', hint: 'Look for work that can start sooner. Two of the choices let it begin before the step in front has finished.' },
        { ok: c <= 2, name: 'Interrupt no more than two of the ten callers', got: c ? c + ' caller' + (c === 1 ? ' was' : 's were') + ' cut off while pausing to think.' : 'nobody was cut off.', hint: 'People pause in the middle of a sentence. Give them a little more silence, and save the time somewhere else.' }]; },
      done: 'Most of the time came from starting each step early, not from making any one step faster.',
      solve: function (st) { st.wait = 450; st.stt = 'live'; st.model = 'small'; st.voice = 'first'; },
      solution: 'wait 450 milliseconds, write down the words as they are spoken, use the small model, and speak as soon as the first words are ready.'
    });
  });

  window.LFLab8 = { answer: answer, PEOPLE: PEOPLE, QUESTIONS: QUESTIONS };
})();

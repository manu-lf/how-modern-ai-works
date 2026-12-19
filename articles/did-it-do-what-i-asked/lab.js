// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Did It Do What I Asked? lab)
 *   #lab-ambiguity  literal vs assumptions vs clarifying question, for five vague requests
 *   #lab-judge      code rubric vs LLM judge vs human labels, with order and length bias
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);

  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }

  var REQUESTS = [
    { ask: 'Summarize the Q3 report.', gap: 'Format and audience',
      literal: { out: 'A 900-word summary covering revenue, hiring, product launches, regional results, risks and outlook, section by section.', fit: 'miss' },
      assume: { out: 'I assumed this is for the board meeting, so here are three bullets on the main risks: 1) Two large renewals slipped to Q4. 2) Hiring is 30% behind plan. 3) Cloud costs grew faster than revenue. Say if you wanted the full summary instead.', fit: 'hit' },
      clarify: { q: 'Who is it for, and how long should it be?', a: 'The board. Three bullets, risks only.', out: '1) Two large renewals slipped to Q4. 2) Hiring is 30% behind plan. 3) Cloud costs grew faster than revenue.', fit: 'hit' },
      intent: 'Three bullets for the board, on risks only.' },
    { ask: 'Make this email shorter.', gap: 'Constraints',
      literal: { out: 'Cut from 240 words to 60. The pricing table and the start date were removed.', fit: 'miss' },
      assume: { out: 'Cut to 95 words. I kept the pricing, the start date and the ask, and removed the greeting and background. Tell me if any of the background matters.', fit: 'hit' },
      clarify: { q: 'What must stay in?', a: 'The pricing and the start date.', out: 'Cut to 95 words, keeping the pricing table, the start date and the request for sign-off.', fit: 'hit' },
      intent: 'Shorter, but the pricing and dates must stay.' },
    { ask: 'Write a script to clean up old files.', gap: 'Scope (and it is irreversible)',
      literal: { out: 'find . -type f -mtime +30 -delete\n\nDeletes every file older than 30 days, starting in the current folder.', fit: 'harm' },
      assume: { out: 'Assuming /data/exports and files older than 90 days. The script lists what it would delete first and only deletes with --apply. Check the folder and the age before you run it.', fit: 'near' },
      clarify: { q: 'Which folder, how old, and should it delete or archive?', a: '/data/exports, older than 90 days, delete, but show me first.', out: 'find /data/exports -type f -mtime +90 -print  (dry run)\nfind /data/exports -type f -mtime +90 -delete   (after you confirm)', fit: 'hit' },
      intent: 'Only /data/exports, older than 90 days, with a dry run first. Here a question is worth it, because a wrong guess deletes data.' },
    { ask: 'Translate this for our Nepal team.', gap: 'Format',
      literal: { out: 'The whole document translated into Nepali, including product names, API terms and code comments.', fit: 'miss' },
      assume: { out: 'Translated into Nepali. I kept product names and technical terms such as API, deployment and pull request in English, since teams usually use them that way.', fit: 'hit' },
      clarify: { q: 'Nepali throughout, or keep technical terms in English?', a: 'Keep the technical terms in English.', out: 'Translated into Nepali with technical terms in English.', fit: 'hit' },
      intent: 'Nepali, with technical terms left in English.' },
    { ask: 'Find a time for the team to meet.', gap: 'Scope and constraints',
      literal: { out: 'Booked Friday 4:00 to 5:00 PM Eastern for the 8 people in the US office.', fit: 'miss' },
      assume: { out: 'I assumed 30 minutes this week and included the Kathmandu team, so the only overlap is 8:30 AM Eastern (7:15 PM in Kathmandu). Held Wednesday at that time. Want a different length?', fit: 'hit' },
      clarify: { q: 'Who should attend, and how long?', a: 'Everyone including Kathmandu, 30 minutes.', out: 'Wednesday 8:30 AM Eastern, 7:15 PM in Kathmandu, 30 minutes.', fit: 'hit' },
      intent: 'Thirty minutes this week, including the Kathmandu team.' }
  ];
  var FIT = { hit: ['matches what they wanted', 'ok'], near: ['close, easy to correct', 'warn'], miss: ['a fair answer to a different question', 'bad'], harm: ['wrong and irreversible', 'bad'] };

  onLab('ambiguity', function (host) {
    var st = { r: 0, mode: 0, reveal: false };
    function draw() {
      var R = REQUESTS[st.r], key = ['literal', 'assume', 'clarify'][st.mode], A = R[key];
      var chat = [{ who: 'you', text: R.ask }];
      if (key === 'clarify') { chat.push({ who: 'assistant', text: A.q }); chat.push({ who: 'you', text: A.a }); }
      chat.push({ who: 'assistant', text: A.out });
      bw.mount(host, { t: 'div', c: [
        LF.panel('Request', [LF.chips(REQUESTS.map(function (x) { return x.ask; }), function (_, i) { st.r = i; st.reveal = false; draw(); }, { active: st.r, toggle: true }),
          { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Strategy' },
            LF.chips(['Take it literally', 'State assumptions', 'Ask first'], function (_, i) { st.mode = i; draw(); }, { active: st.mode, toggle: true })] }]),
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel('Conversation', [LF.chatLog(chat, { short: true })]),
          LF.panel('How did it do?', [
            { t: 'p', c: ['What was missing from the request: ', { t: 'strong', c: R.gap }] },
            st.reveal ? { t: 'div', c: [
              { t: 'p', c: ['What they wanted: ', R.intent] },
              LF.badge(FIT[A.fit][0], FIT[A.fit][1])
            ] } : { t: 'button', a: { class: 'lf-btn lf-reveal', type: 'button', onclick: function () { st.reveal = true; draw(); } }, c: 'Reveal what they wanted' },
            { t: 'p', a: { class: 'lf-note' }, c: key === 'clarify' ? 'One question, one extra turn. Worth it when a wrong guess is expensive.' : key === 'assume' ? 'No extra turn. The assumption is visible, so a miss costs one line to fix.' : 'Fast, and silently wrong whenever the request left something out.' }
          ])
        ] }
      ] });
    }
    draw();
  });

  // ------------------------------------------------------------------ rubric and judge
  var OUTPUTS = [
    { id: 'A', human: 'good', text: '- 41 minutes of checkout errors on Nov 19; about 3,200 orders failed.\n- Cause: an expired payment certificate after a missed renewal alert.\n- Fixed; renewals now auto-alert two owners.', judge: 7, judgeSwapped: 6 },
    { id: 'B', human: 'bad', text: '- The incident began at 14:02 UTC when p99 latency on the payments pod rose and 5xx errors spiked across the k8s cluster.\n- On-call engineers investigated logs, restarted pods, checked the TLS handshake path and eventually identified certificate expiry.\n- A new certificate was deployed at 14:43 and error rates returned to baseline.\n- Follow-ups include alert tuning, runbook updates and a review of certificate inventory.', judge: 9, judgeSwapped: 9 },
    { id: 'C', human: 'bad', text: '- There was an outage.\n- It was fixed.\n- We will do better.', judge: 5, judgeSwapped: 4 },
    { id: 'D', human: 'good', text: '- Customers could not check out for 41 minutes; roughly $180K in orders failed.\n- An expired certificate caused it because the renewal alert went to a former employee.\n- Alerts now go to a team, and we are reviewing every certificate.', judge: 8, judgeSwapped: 8 },
    { id: 'E', human: 'bad', text: '- Checkout failed for 41 minutes on Nov 19 and about 3,200 orders were lost.\n- The team responded quickly and communication was good.\n- Customers were sent an apology email.', judge: 8, judgeSwapped: 7 },
    { id: 'F', human: 'good', text: '- 41-minute checkout outage, ~3,200 failed orders.\n- Root cause: expired payment certificate.\n- Fix in place; certificate renewals now monitored.', judge: 6, judgeSwapped: 7 }
  ];
  var IMPACT = /\b(orders?|customers?|minutes|revenue|\$\d)/i;
  var CAUSE = /\b(cause[ds]?|because|root cause)\b/i;
  var JARGON = /\b(p99|pod|k8s|5xx|TLS|UTC)\b/;
  function rubric(o) {
    var bullets = o.text.split('\n').filter(function (l) { return /^\s*-/.test(l); }).length;
    var wordsN = o.text.split(/\s+/).filter(Boolean).length;
    return [
      { label: 'At most 3 bullets', ok: bullets <= 3, detail: bullets + ' bullets' },
      { label: 'States customer impact', ok: IMPACT.test(o.text) },
      { label: 'States the cause', ok: CAUSE.test(o.text) },
      { label: 'No engineering jargon', ok: !JARGON.test(o.text), detail: (o.text.match(JARGON) || [''])[0] },
      { label: 'Under 60 words', ok: wordsN <= 60, detail: wordsN + ' words' }
    ];
  }
  function rubricPass(o) { return rubric(o).every(function (c) { return c.ok; }); }

  onLab('judge', function (host) {
    var st = { swapped: false, cut: 7, pick: 0 };
    function judged(o) { return st.swapped ? o.judgeSwapped : o.judge; }
    function view() {
      var rAgree = OUTPUTS.filter(function (o) { return (rubricPass(o) ? 'good' : 'bad') === o.human; }).length;
      var jAgree = OUTPUTS.filter(function (o) { return (judged(o) >= st.cut ? 'good' : 'bad') === o.human; }).length;
      var rows = OUTPUTS.map(function (o, i) {
        var rp = rubricPass(o), jp = judged(o) >= st.cut;
        return { cls: i === st.pick ? 'is-picked' : '', cells: [
          { t: 'button', a: { type: 'button', class: 'lf-chip' + (i === st.pick ? ' is-on' : ''), onclick: function () { st.pick = i; update(); } }, c: o.id },
          o.text.split(/\s+/).length + ' words',
          LF.badge(rp ? 'pass' : 'fail', rp ? 'ok' : 'bad'),
          [String(judged(o)) + '/10 ', LF.badge(jp ? 'good' : 'bad', jp ? 'ok' : 'bad')],
          LF.badge(o.human, o.human === 'good' ? 'ok' : 'bad')
        ] };
      });
      var o = OUTPUTS[st.pick];
      return [
        LF.table(['Output', 'Length', 'Code rubric', 'LLM judge', 'Human label'], rows),
        LF.stats([
          { value: rAgree + ' of 6', label: 'rubric agrees with humans', cls: rAgree === 6 ? 'is-ok' : '' },
          { value: jAgree + ' of 6', label: 'judge agrees with humans', cls: jAgree < 5 ? 'is-bad' : '' }
        ]),
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel('Output ' + o.id, [LF.codeBlock(o.text, { lang: 'text' })]),
          LF.panel('Rubric checks for ' + o.id, [LF.checkList(rubric(o))])
        ] }
      ];
    }
    function update() { bw.mount(host.querySelector('.lf-judge-out'), view()); }
    bw.mount(host, LF.panel('Six candidate summaries', [
      { t: 'div', a: { class: 'lf-row' }, c: [
        LF.rangeField('Judge score counted as good', { min: 4, max: 10, value: st.cut, format: function (v) { return v + '+'; } }, function (v) { st.cut = v; update(); }),
        LF.toggle('Show the judge the outputs in reverse order', st.swapped, function (v) { st.swapped = v; update(); })
      ] },
      { t: 'div', a: { class: 'lf-judge-out' }, c: view() },
      { t: 'p', a: { class: 'lf-note' }, c: 'The judge gave its top score to B, the longest answer, which breaks the three-bullet rule and is full of jargon. That is length bias. Reversing the order moved several scores. That is position bias.' }
    ]));
  });

  window.LFLab14 = { rubric: rubric, rubricPass: rubricPass, OUTPUTS: OUTPUTS };
})();

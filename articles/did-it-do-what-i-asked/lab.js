// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-vague        choose how to handle five vague requests
 *   #lab-grade        grade six summaries so the result matches what people thought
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

  // ------------------------------------------------------------------ 1. vague requests
  onLab('vague', function (host) {
    var HOW = [['Just do it', 'literal'], ['Do it, and say what you assumed', 'assume'], ['Ask a question first', 'clarify']];
    LF.exercise(host, {
      step1: 'Choose how the assistant handles each request', step2: 'See what people wanted', test: 'Send the answers',
      start: function () { return { h: ['literal', 'literal', 'literal', 'literal', 'literal'] }; },
      setup: function (st, set) { return REQUESTS.map(function (q, i) { return LF.pick('"' + q.ask + '"', HOW, st.h[i], function (v) { st.h[i] = v; set({}); }); }); },
      goals: function (st) {
        var bad = REQUESTS.filter(function (q, i) { return q[st.h[i]].fit !== 'hit'; }), n = st.h.filter(function (h) { return h === 'clarify'; }).length;
        return [
          { ok: !bad.length, name: 'Give all five people what they wanted', got: bad.length ? bad.length + ' did not get it. For "' + bad[0].ask + '", they wanted: ' + LF.esc(bad[0].intent) : 'five for five.', hint: bad.length ? st.h.indexOf('literal') >= 0 ? 'Each request leaves something out. Doing it word for word hides the guess, so let people see it.' : 'One of these deletes files. A guess that turns out wrong cannot be taken back.' : '' },
          { ok: n <= 1, name: 'Ask no more than one question', got: n + ' question' + (n === 1 ? '' : 's') + ' asked. Each one makes someone stop and answer.', hint: 'Save the question for the request where a wrong guess does real damage.' }];
      },
      done: 'Stating the assumption cost nothing, and the question went where a mistake is permanent.',
      result: function (st) { return [LF.table(['Request', 'What they got', ''], REQUESTS.map(function (q, i) { var a = q[st.h[i]]; return { cls: a.fit === 'hit' ? '' : 'is-bad', cells: [q.ask, (a.q ? 'Asked: "' + a.q + '" Then: ' : '') + a.out, LF.badge({ hit: 'what they wanted', near: 'close, but risky', miss: 'not what they wanted', harm: 'files lost' }[a.fit], a.fit === 'hit' ? 'ok' : a.fit === 'near' ? 'warn' : 'bad')] }; }))]; },
      solve: function (st) { st.h = ['assume', 'assume', 'clarify', 'assume', 'assume']; },
      solution: 'state the assumption for four of them, and ask first about deleting files.'
    });
  });

  // ------------------------------------------------------------------ 2. grading
  onLab('grade', function (host) {
    var CH = [['short', 'Three bullets or fewer', 0], ['impact', 'Says how customers were affected', 1], ['cause', 'Says what caused it', 2], ['plain', 'No engineering jargon', 3]];
    function pass(st, o, swapped) { var r = rubric(o); return CH.every(function (c) { return !st[c[0]] || r[c[2]].ok; }) && (!st.judge || (swapped ? o.judgeSwapped : o.judge) >= st.cut); }
    LF.exercise(host, {
      step1: 'Choose how to grade them', step2: 'Compare with what people thought', test: 'Grade six summaries',
      start: function () { return { judge: true, cut: 7, short: false, impact: false, cause: false, plain: false }; },
      setup: function (st, set) { return [
        LF.tick('Ask an AI judge for a score out of 10', 'a second model reads each summary.', st.judge, function (v) { set({ judge: v }); }),
        LF.rangeField('Score that counts as good', { min: 4, max: 10, value: st.cut }, function (v) { set({ cut: v }); })]
        .concat(CH.map(function (c) { return LF.tick(c[1], 'checked by code.', st[c[0]], function (v) { var x = {}; x[c[0]] = v; set(x); }); })); },
      goals: function (st) {
        var bad = OUTPUTS.filter(function (o) { return pass(st, o) !== (o.human === 'good'); }), moved = OUTPUTS.filter(function (o) { return pass(st, o) !== pass(st, o, true); });
        return [
          { ok: !bad.length, name: 'Agree with people on all six', got: bad.length ? bad.length + ' came out differently. People said summary ' + bad[0].id + ' was ' + bad[0].human + ', and your grading said ' + (bad[0].human === 'good' ? 'bad' : 'good') + '.' : 'your grading and the people match.', hint: bad.length && bad[0].human === 'good' && st.judge ? 'The judge marks down a good, short summary. Lower the score it needs, or stop using the judge.' : 'The request was for three bullets with the customer impact and the cause. Check for what was asked.' },
          { ok: !moved.length, name: 'Get the same result when the order changes', got: moved.length ? 'the judge read them in reverse order, and changed its mind about ' + moved.map(function (o) { return o.id; }).join(' and ') + '.' : 'the order made no difference.', hint: 'Code gives the same answer in any order. The judge does not, and its scores sit close to your cut-off.' }];
      },
      done: 'Two plain checks, for what was actually asked, matched the people.',
      result: function (st) { return OUTPUTS.map(function (o) { var p = pass(st, o), ok = p === (o.human === 'good'); return { t: 'div', a: { class: 'lf-answer' }, c: [
        { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'strong', c: 'Summary ' + o.id }, LF.badge('your grading: ' + (p ? 'good' : 'bad'), ok ? 'ok' : 'bad'), { t: 'span', a: { class: 'lf-muted' }, c: 'People said ' + o.human + '. The judge gave it ' + o.judge + ' of 10.' }] },
        { t: 'p', a: { style: 'white-space:pre-line' }, c: o.text }] }; }); },
      solve: function (st) { st.judge = false; st.impact = st.cause = true; st.short = st.plain = false; },
      solution: 'turn the judge off, and check for the customer impact and the cause.'
    });
  });

  window.LFLab14 = { rubric: rubric, rubricPass: rubricPass, OUTPUTS: OUTPUTS };
})();

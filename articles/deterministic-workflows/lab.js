// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-steps        decide which steps go to the model, to code and to a person
 *   #lab-route        set the rules for which claims skip a person
 *   #lab-pipeline     optional: every step of one claim, with a time-out to switch on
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
  function money(n) { return '$' + n.toLocaleString('en-US'); }

  var POLICIES = {
    'AUTO-5521': { active: true, type: 'auto', limit: 25000 },
    'AUTO-7730': { active: false, type: 'auto', limit: 25000 },
    'HOME-2210': { active: true, type: 'home', limit: 50000 },
    'RENT-0912': { active: true, type: 'renters', limit: 10000, excludes: ['phone', 'laptop'] }
  };
  var CLAIMS = [
    { id: 'CLM-1001', name: 'Rear-ended at a light', correct: 'fast track',
      extract: { policy: 'AUTO-5521', date: '2026-11-18', amount: 2400, description: 'Rear-ended at a red light on Main St. Bumper and trunk damage. Police report 26-4471.', confidence: 0.98 },
      classify: { type: 'auto', confidence: 0.97, reason: 'Vehicle collision with police report.' } },
    { id: 'CLM-1002', name: 'Burst pipe, kitchen flooded', correct: 'human review',
      extract: { policy: 'HOME-2210', date: '2026-11-20', amount: 18500, description: 'Pipe under the sink burst overnight. Kitchen floor and cabinets damaged.', confidence: 0.95 },
      classify: { type: 'home', confidence: 0.91, reason: 'Water damage to a dwelling.' } },
    { id: 'CLM-1003', name: 'Handwritten: phone broken at a store', correct: 'human review',
      extract: { policy: 'RENT-0912', date: null, amount: 1150, description: 'slipped in the store, phone screen and back cracked, store said to file', confidence: 0.71 },
      classify: { type: 'renters', confidence: 0.62, reason: 'Personal property damage, but it may be store liability. Date missing.' } }
  ];

  // The workflow: each node is plain code. 'llm' nodes return what the model step returned.
  function runClaim(claim, opt) {
    var log = [], route = null, t = 0, tokens = 0, llmCalls = 0;
    function step(name, kind, input, output, ms, extra) {
      t += ms;
      log.push({ name: name, kind: kind, input: input, output: output, ms: ms, cls: extra && extra.cls, note: extra && extra.note });
    }
    step('receive', 'engine', { file: claim.id + '.pdf' }, { pages: 1, stored: 's3://claims/' + claim.id + '.pdf' }, 40);
    if (opt.fail) step('extract (attempt 1)', 'llm', { file: claim.id + '.pdf' }, { error: 'timeout after 30s' }, 30000, { cls: 'is-bad', note: 'The engine retries this one step. The receive step is not run again.' });
    llmCalls++; tokens += 1900;
    step('extract' + (opt.fail ? ' (attempt 2)' : ''), 'llm', { file: claim.id + '.pdf', schema: 'ClaimFields v3' }, claim.extract, 2100);
    llmCalls++; tokens += 450;
    step('classify', 'llm', { description: claim.extract.description }, claim.classify, 700);
    var pol = POLICIES[claim.extract.policy];
    var problems = [];
    if (!pol || !pol.active) problems.push('policy not active');
    if (pol && claim.extract.amount > pol.limit) problems.push('amount over policy limit');
    if (!claim.extract.date) problems.push('date of loss missing');
    if (pol && pol.excludes && pol.excludes.some(function (w) { return claim.extract.description.indexOf(w) >= 0; })) problems.push('item may be excluded (' + pol.excludes.join(', ') + ')');
    step('check policy', 'rule', { policy: claim.extract.policy, amount: claim.extract.amount }, { ok: !problems.length, problems: problems }, 15, { cls: problems.length ? 'is-warn' : '' });
    var reasons = [];
    if (claim.classify.confidence < opt.threshold) reasons.push('confidence ' + claim.classify.confidence + ' is below ' + opt.threshold);
    if (claim.extract.amount > opt.limit) reasons.push('amount ' + money(claim.extract.amount) + ' is over the ' + money(opt.limit) + ' auto-approve limit');
    if (opt.rules && problems.length) reasons.push('policy check: ' + problems.join(', '));
    route = reasons.length ? 'human review' : 'fast track';
    step('route', 'rule', { confidence: claim.classify.confidence, amount: claim.extract.amount, threshold: opt.threshold, limit: opt.limit }, { route: route, because: reasons.length ? reasons : ['all checks passed'] }, 5, { cls: route === claim.correct ? '' : 'is-bad' });
    llmCalls++; tokens += 800;
    step('draft letter', 'llm', { claim: claim.id, route: route }, { letter: route === 'fast track' ? 'Your claim ' + claim.id + ' is approved. Payment of ' + money(claim.extract.amount) + ' will arrive in 3 to 5 days.' : 'We received claim ' + claim.id + '. An adjuster will contact you within 2 business days.' }, 1500);
    if (route === 'human review') step('human review', 'human', { claim: claim.id, reasons: reasons }, { status: 'waiting for an adjuster' }, 0, { note: 'The workflow waits here, possibly for days. A durable engine keeps the state.' });
    else step('send', 'engine', { claim: claim.id }, { sent: true }, 60);
    return { log: log, route: route, ms: t, tokens: tokens, llmCalls: llmCalls, correct: route === claim.correct };
  }

  var settings = { threshold: 0.8, limit: 5000, fail: false, rules: true };
  var listeners = [];
  function changed() { listeners.forEach(function (f) { f(); }); }
  function settingsPanel() {
    return LF.panel('Workflow settings', [
      { t: 'div', a: { class: 'lf-row' }, c: [
        LF.rangeField('Confidence threshold', { min: 0.5, max: 0.99, step: 0.01, value: settings.threshold, format: function (v) { return v.toFixed(2); } }, function (v) { settings.threshold = v; changed(); }),
        LF.rangeField('Auto-approve limit', { min: 1000, max: 25000, step: 500, value: settings.limit, format: money }, function (v) { settings.limit = v; changed(); })
      ] },
      { t: 'div', a: { class: 'lf-row' }, c: [
        LF.toggle('Policy problems force review', settings.rules, function (v) { settings.rules = v; changed(); }),
        LF.toggle('Extraction times out on the first try', settings.fail, function (v) { settings.fail = v; changed(); })
      ] }
    ]);
  }
  var LANE = { engine: 'Engine', llm: 'Model step', rule: 'Rules', human: 'Person' };

  onLab('pipeline', function (host) {
    var pick = 0;
    function result() {
      var r = runClaim(CLAIMS[pick], settings);
      return [
        LF.timeline(['Engine', 'Model step', 'Rules', 'Person'], r.log.map(function (s) {
          return { from: 'Engine', to: LANE[s.kind], label: s.name + (s.ms ? '  ' + (s.ms >= 1000 ? (s.ms / 1000).toFixed(1) + 's' : s.ms + 'ms') : ''), cls: s.cls,
            body: J({ input: s.input, output: s.output }), note: s.note || 'Show input and output' };
        })),
        { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'strong', c: 'Route: ' }, LF.badge(r.route, r.route === 'fast track' ? 'ok' : 'warn'),
          r.correct ? LF.badge('matches the correct route', 'ok') : LF.badge('wrong: should be ' + CLAIMS[pick].correct, 'bad')] },
        LF.stats([
          { value: r.llmCalls, label: 'model calls (fixed by design)' },
          { value: r.tokens.toLocaleString('en-US'), label: 'tokens' },
          { value: (r.ms / 1000).toFixed(1) + ' s', label: 'machine time' }
        ])
      ];
    }
    function draw() {
      bw.mount(host, { t: 'div', c: [
        settingsPanel(),
        LF.panel('Claim', [
          LF.chips(CLAIMS.map(function (c) { return c.id + ': ' + c.name; }), function (_, i) { pick = i; bw.mount(host.querySelector('.lf-run-out'), result()); }, { active: pick, toggle: true }),
          { t: 'div', a: { class: 'lf-run-out' }, c: result() }
        ])
      ] });
    }
    listeners.push(function () { var o = host.querySelector('.lf-run-out'); if (o) bw.mount(o, result()); });
    draw();
  });

  // Three more claims for the routing experiment.
  var MORE = CLAIMS.concat([
    { id: 'CLM-1004', name: 'Chipped windshield', correct: 'fast track',
      extract: { policy: 'AUTO-5521', date: '2026-11-22', amount: 480, description: 'Stone chip on the windshield.', confidence: 0.99 }, classify: { type: 'auto', confidence: 0.99, reason: 'Glass damage.' } },
    { id: 'CLM-1005', name: 'Storm took roof tiles', correct: 'fast track',
      extract: { policy: 'HOME-2210', date: '2026-11-19', amount: 3900, description: 'Wind lifted tiles from the roof.', confidence: 0.94 }, classify: { type: 'home', confidence: 0.88, reason: 'Storm damage to a dwelling.' } },
    { id: 'CLM-1006', name: 'Dented door, policy had lapsed', correct: 'human review',
      extract: { policy: 'AUTO-7730', date: '2026-11-21', amount: 900, description: 'Door dented in a parking lot.', confidence: 0.97 }, classify: { type: 'auto', confidence: 0.96, reason: 'Vehicle damage.' } }]);

  // ------------------------------------------------------------------ 1. who does what
  onLab('steps', function (host) {
    var W = [['The AI model', 'ai'], ['Ordinary code', 'code'], ['A person', 'person']];
    var S = [
      { t: 'Read the handwritten claim', want: 'ai', no: { code: 'code cannot read handwriting it has never seen.', person: 'someone now types up every claim by hand.' } },
      { t: 'Check that the policy is still active', want: 'code', no: { ai: 'the model said the policy looked active. It had lapsed in June.', person: 'someone looks up every policy by hand.' } },
      { t: 'Compare the amount with the limit', want: 'code', no: { ai: 'the model gave a different answer on two runs of the same claim.', person: 'someone compares two numbers all day.' } },
      { t: 'Draft the letter to the customer', want: 'ai', no: { code: 'every customer gets the same form letter.', person: 'someone writes every letter from a blank page.' } },
      { t: 'Decide an $18,500 claim', want: 'person', no: { ai: 'the model approved $18,500 on its own.', code: 'a rule paid $18,500 with nobody looking.' } }];
    function wrong(st, w) { return S.map(function (s, i) { return { s: s, v: st.w[i] }; }).filter(function (x) { return x.s.want === w && x.v !== w; }); }
    function goal(st, w, name, good, hint) { var b = wrong(st, w)[0]; return { ok: !b, name: name, got: b ? b.s.no[b.v] : good, hint: hint }; }
    LF.exercise(host, {
      step1: 'Give each step to someone', step2: 'Run a day of claims', test: 'Run a day of claims',
      start: function () { return { w: ['ai', 'ai', 'ai', 'ai', 'ai'] }; },
      setup: function (st, set) { return S.map(function (s, i) { return LF.pick((i + 1) + '. ' + s.t, W, st.w[i], function (v) { st.w[i] = v; set({}); }); }); },
      goals: function (st) { return [
        goal(st, 'ai', 'Handle messy writing and plain language', 'the claims were read and the letters were drafted.', 'Two of the steps are about language, one coming in and one going out.'),
        goal(st, 'code', 'Get the same answer every time a rule applies', 'the same claim always gets the same check.', 'If you could write a step down as a rule, the model should not be guessing at it.'),
        goal(st, 'person', 'Have someone answer for the large payment', 'an adjuster decided, with the facts already gathered.', 'One step is a judgment about a lot of money. Who should put their name to it?')]; },
      done: 'The path never changes, so you can say afterward who did what, and why.',
      solve: function (st) { st.w = S.map(function (s) { return s.want; }); },
      solution: 'the model reads the claim and drafts the letter, code checks the policy and the limit, and a person decides the large claim.'
    });
  });

  // ------------------------------------------------------------------ 2. who skips the queue
  onLab('route', function (host) {
    function res(st) { return MORE.map(function (c) { var r = runClaim(c, { threshold: st.t, limit: st.limit, rules: st.rules }); return { c: c, r: r, why: r.log.filter(function (s) { return s.name === 'route'; })[0].output.because }; }); }
    var WHY = { 'CLM-1002': 'an $18,500 claim was paid without anyone looking.', 'CLM-1003': 'the handwritten claim has no date, and the policy does not cover phones.', 'CLM-1006': 'the model was 96 percent sure, and the policy had lapsed.' };
    LF.exercise(host, {
      step1: 'Set the rules for the fast lane', step2: 'Try them on six claims', test: 'Run six claims',
      start: function () { return { t: 0.5, limit: 25000, rules: false }; },
      setup: function (st, set) { return [
        LF.rangeField('How sure the model must be', { min: 0.5, max: 0.99, step: 0.01, value: st.t, format: function (v) { return Math.round(v * 100) + '%'; } }, function (v) { set({ t: v }); }),
        LF.rangeField('Largest claim to pay without a person', { min: 500, max: 25000, step: 500, value: st.limit, format: money }, function (v) { set({ limit: v }); }),
        LF.tick('Any problem with the policy goes to a person', 'lapsed, over its limit, not covered, or a date missing.', st.rules, function (v) { set({ rules: v }); })]; },
      goals: function (st) {
        var a = res(st), bad = a.filter(function (x) { return x.c.correct === 'human review' && x.r.route === 'fast track'; }), slow = a.filter(function (x) { return x.c.correct === 'fast track' && x.r.route !== 'fast track'; });
        return [
          { ok: !bad.length, name: 'Send the three doubtful claims to a person', got: bad.length ? bad.length + (bad.length === 1 ? ' was' : ' were') + ' paid. In "' + bad[0].c.name + '", ' + WHY[bad[0].c.id] : 'an adjuster saw all three.', hint: bad.length ? { 'CLM-1002': 'The burst pipe is a clear claim, but a large one. Which control is about size?', 'CLM-1003': 'The model was only 62 percent sure about the phone.', 'CLM-1006': 'The model was sure about the lapsed policy, so no confidence setting will catch it sensibly. You need a rule.' }[bad[0].c.id] : '' },
          { ok: !slow.length, name: 'Pay the three simple ones straight away', got: slow.length ? '"' + slow[0].c.name + '" waited for a person, because ' + slow[0].why.join(' and ').replace(/confidence ([\d.]+) is below ([\d.]+)/, 'the model was $1 sure and you asked for $2') + '.' : 'three customers heard back the same day.', hint: 'Your settings are stricter than they need to be. The largest simple claim is $3,900, and the least certain one is at 88 percent.' }];
      },
      done: 'How sure the model says it is helps, but the lapsed policy needed a plain rule.',
      result: function (st) { return [LF.table(['Claim', 'Amount', 'How sure', 'Went to', ''], res(st).map(function (x) { return { cls: x.r.correct ? '' : 'is-bad', cells: [x.c.name, money(x.c.extract.amount), Math.round(x.c.classify.confidence * 100) + '%', x.r.route === 'fast track' ? 'paid' : 'a person', LF.badge(x.r.correct ? 'right' : 'wrong', x.r.correct ? 'ok' : 'bad')] }; }))]; },
      solve: function (st) { st.t = 0.8; st.limit = 5000; st.rules = true; },
      solution: '80 percent, $5,000, and any policy problem goes to a person.'
    });
  });

  window.LFLab10 = { runClaim: runClaim, CLAIMS: CLAIMS, settings: settings };
})();

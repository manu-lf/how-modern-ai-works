// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Deterministic Workflows lab)
 *   #lab-pipeline  one claim through the workflow, step by step
 *   #lab-batch     all claims with the same settings, against the correct route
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

  onLab('batch', function (host) {
    function rows() {
      return CLAIMS.map(function (c) {
        var r = runClaim(c, settings);
        return { cls: r.correct ? 'is-ok' : 'is-bad', cells: [c.id, c.name, c.classify.confidence.toFixed(2), money(c.extract.amount), LF.badge(r.route, r.route === 'fast track' ? 'ok' : 'warn'), c.correct, r.correct ? 'yes' : 'no'] };
      });
    }
    function summary() {
      var res = CLAIMS.map(function (c) { return runClaim(c, settings); });
      var right = res.filter(function (r) { return r.correct; }).length, fast = res.filter(function (r) { return r.route === 'fast track'; }).length;
      return [
        { value: right + ' of ' + CLAIMS.length, label: 'routed correctly', cls: right === CLAIMS.length ? 'is-ok' : 'is-bad' },
        { value: fast, label: 'fast-tracked (no person)' },
        { value: CLAIMS.length - fast, label: 'sent to a person' }
      ];
    }
    bw.mount(host, LF.panel('Every claim, current settings (change them in section 1)', [
      LF.table(['Claim', 'Document', 'Confidence', 'Amount', 'Route', 'Correct route', 'Right?'], rows()),
      LF.stats(summary()),
      { t: 'p', a: { class: 'lf-note' }, c: 'Lower the threshold below 0.62 and switch off "Policy problems force review" to see the handwritten claim fast-tracked. That is the confident wrong answer from the article.' }
    ]));
    listeners.push(function () { LF.find(host, 'lf-table').bw.update(rows()); LF.find(host, 'lf-stats').bw.update(summary()); });
  });

  window.LFLab10 = { runClaim: runClaim, CLAIMS: CLAIMS, settings: settings };
})();

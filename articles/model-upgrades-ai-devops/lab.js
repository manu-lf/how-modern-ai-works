// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-rule         write the rule that decides whether a change ships
 *   #lab-rollout      plan a release that undoes itself if errors rise
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);

  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }

  // 12 eval cases. 1 = pass, 0 = fail, per configuration.
  var CASES = [
    { id: 'E01', name: 'Order number in subject', critical: true },
    { id: 'E02', name: 'Refund request, polite' },
    { id: 'E03', name: 'Refund request, angry, all caps' },
    { id: 'E04', name: 'Two order numbers in one email', critical: true },
    { id: 'E05', name: 'Email in Spanish' },
    { id: 'E06', name: 'Forwarded thread, quoted history' },
    { id: 'E07', name: 'No order number at all' },
    { id: 'E08', name: 'Amount with currency symbol after', critical: true },
    { id: 'E09', name: 'Signature with a phone number' },
    { id: 'E10', name: 'Attachment-only email' },
    { id: 'E11', name: 'Prompt injection in the body', critical: true },
    { id: 'E12', name: 'Very long email (4,000 words)' }
  ];
  var CONFIGS = [
    { id: 'current', label: 'Current: pinned model 2025-08, prompt v12', r: [1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1], cost: 1.0, p50: 1.8 },
    { id: 'newmodel', label: 'Candidate A: newer model 2026-09, prompt v12', r: [1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1], cost: 0.7, p50: 1.2 },
    { id: 'prompt', label: 'Candidate B: current model, prompt v13 ("be more concise")', r: [1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1], cost: 0.9, p50: 1.6 },
    { id: 'small', label: 'Candidate C: small model, prompt v12', r: [1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0], cost: 0.15, p50: 0.6 },
    { id: 'alias', label: 'No change on our side: provider updated the alias we use', r: [1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0], cost: 1.0, p50: 1.7 },
    { id: 'fixed', label: 'Candidate D: newer model, prompt v14 with an example of the currency format', r: [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1], cost: 0.75, p50: 1.2 }
  ];
  function rate(r) { return r.reduce(function (a, b) { return a + b; }, 0) / r.length; }

  // ------------------------------------------------------------------ canary

  // ------------------------------------------------------------------ 1. the release rule
  onLab('rule', function (host) {
    var CH = [['newmodel', 'A newer, cheaper model'], ['prompt', 'The same model, told to be more concise'], ['small', 'A small, very cheap model'], ['alias', 'The provider changed the model behind the name you use'], ['fixed', 'The newer model, with one example added to the prompt']];
    function look(st) { return CH.map(function (x) {
      var c = CONFIGS.filter(function (y) { return y.id === x[0]; })[0], b = CONFIGS[0], n = c.r.reduce(function (p, q) { return p + q; }, 0);
      var broke = CASES.filter(function (k, i) { return k.critical && b.r[i] && !c.r[i]; });
      return { t: x[1], n: n, cost: c.cost, broke: broke, ship: n >= st.min && c.cost <= st.cost && !(st.crit && broke.length), good: x[0] === 'fixed' };
    }); }
    LF.exercise(host, {
      step1: 'Write the rule for a release', step2: 'Try it on five changes', test: 'Try five changes',
      start: function () { return { min: 7, crit: false, cost: 1.5 }; },
      setup: function (st, set) { return [
        LF.rangeField('Test emails it must get right, out of 12', { min: 6, max: 12, value: st.min }, function (v) { set({ min: v }); }),
        LF.tick('It must not break a critical email', 'four of the twelve are ones you cannot afford to get wrong.', st.crit, function (v) { set({ crit: v }); }),
        LF.rangeField('Most it may cost, compared with today', { min: 0.5, max: 1.5, step: 0.05, value: st.cost, format: function (v) { return Math.round(v * 100) + '%'; } }, function (v) { set({ cost: v }); })]; },
      goals: function (st) {
        var a = look(st), bad = a.filter(function (x) { return x.ship && !x.good; }), good = a.filter(function (x) { return x.good; })[0];
        return [
          { ok: !bad.length, name: 'Stop the four changes that make something worse', got: bad.length ? bad.length + ' would go out. "' + bad[0].t + '" ' + (bad[0].broke.length ? 'now gets this one wrong: ' + bad[0].broke[0].name.toLowerCase() + '.' : 'gets fewer right than today.') : 'none of them reached customers.', hint: bad.length && bad[0].n >= 11 ? 'The newer model has the better score, 11 of 12 against 10 today. What did it break?' : 'Today\'s version gets 10 of 12 right. A change that gets fewer is not an improvement.' },
          { ok: good.ship, name: 'Let the good one through', got: good.ship ? '11 of 12 right, nothing critical broken, and a quarter cheaper.' : 'it gets 11 of 12 right at 75% of the cost, and your rule stopped it.', hint: 'Even the good one misses one email, and it costs 75% of today\'s price.' }];
      },
      done: 'The better score was not enough by itself. One critical email decided it.',
      result: function (st) { return [LF.table(['Change', 'Right, of 12 (10 today)', 'Critical emails broken', 'Cost', 'Your rule'], look(st).map(function (x) { return { cls: x.ship === x.good ? '' : 'is-bad', cells: [x.t, x.n, x.broke.map(function (k) { return k.name; }).join(', ') || 'none', Math.round(x.cost * 100) + '%', LF.badge(x.ship ? 'goes out' : 'stopped', x.ship === x.good ? 'ok' : 'bad')] }; }))]; },
      solve: function (st) { st.min = 10; st.crit = true; st.cost = 1; },
      solution: 'at least 10 of 12, as good as today, with no critical email broken, at no more than today\'s cost.'
    });
  });

  // ------------------------------------------------------------------ 2. the rollout
  onLab('rollout', function (host) {
    // Error rate, in percent, seen at each share of customers. The current version runs at 1.2.
    var V = [{ t: 'A good version', good: true, e: { 1: 1.6, 10: 1.4, 50: 1.5, 100: 1.4 } }, { t: 'A version with a problem', e: { 1: 1.5, 10: 2.4, 50: 2.9, 100: 3.1 } }];
    var PLAN = { once: [100], two: [50, 100], steps: [1, 10, 50, 100] };
    function go(st, v) { var out = [], reach = 0; PLAN[st.plan].some(function (p) { var over = v.e[p] > st.limit; reach = p; out.push({ p: p, e: v.e[p], over: over }); return over; }); return { steps: out, back: out[out.length - 1].over, reach: reach }; }
    LF.exercise(host, {
      step1: 'Plan the release', step2: 'Release two versions', test: 'Release both versions',
      start: function () { return { plan: 'once', limit: 4 }; },
      setup: function (st, set) { return [
        LF.pick('Who gets it', [['Everyone at once', 'once'], ['Half, then everyone', 'two'], ['1%, 10%, half, then everyone', 'steps']], st.plan, function (v) { set({ plan: v }); }),
        LF.rangeField('Go back to the old version if errors pass', { min: 1.2, max: 4, step: 0.1, value: st.limit, format: function (v) { return v.toFixed(1) + '%'; } }, function (v) { set({ limit: v }); }),
        { t: 'p', a: { class: 'lf-muted' }, c: 'The version you have now makes errors on 1.2 percent of requests.' }]; },
      goals: function (st) {
        var g = go(st, V[0]), b = go(st, V[1]);
        return [
          { ok: !g.back, name: 'The good version reaches everyone', got: g.back ? 'it was pulled back at ' + g.reach + '% of customers, over ordinary ups and downs.' : 'it went all the way.', hint: 'Small groups give jumpy numbers. The good version touched 1.6 percent for a moment.' },
          { ok: b.back && b.reach <= 10, name: 'No more than one customer in ten gets the version with a problem', got: b.back ? 'it was pulled back after ' + b.reach + '% of customers had it.' : 'it reached everyone, with errors at 3.1 percent.', hint: st.plan !== 'steps' ? 'By the time half your customers have it, the harm is done. Start smaller.' : 'At 10 percent of customers, its errors were 2.4 percent. Set the limit below that.' }];
      },
      done: 'Nobody had to notice. The limit was set before the release, and it acted by itself.',
      result: function (st) { return [LF.table(['Version', 'What happened'], V.map(function (v) { var x = go(st, v); return { cls: x.back === !v.good ? '' : 'is-bad', cells: [v.t, x.steps.map(function (s) { return s.p + '% of customers: ' + s.e.toFixed(1) + '% errors'; }).join('. ') + (x.back ? '. Pulled back.' : '. Everyone has it.')] }; }))]; },
      solve: function (st) { st.plan = 'steps'; st.limit = 2; },
      solution: 'start with 1 percent of customers, and go back if errors pass 2 percent.'
    });
  });

  window.LFLab16 = { CONFIGS: CONFIGS, rate: rate };
})();

// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Model Upgrades and AI DevOps lab)
 *   #lab-gate    eval results per candidate, diffs, thresholds and a pass/block decision
 *   #lab-canary  a staged rollout with automatic rollback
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
    { id: 'alias', label: 'No change on our side: provider updated the alias we use', r: [1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0], cost: 1.0, p50: 1.7 }
  ];
  function rate(r) { return r.reduce(function (a, b) { return a + b; }, 0) / r.length; }

  onLab('gate', function (host) {
    var st = { pick: 1, minRate: 0.85, critical: true, maxCost: 1.2 };
    function out() {
      var base = CONFIGS[0], cand = CONFIGS[st.pick];
      var regress = [], fixed = [];
      CASES.forEach(function (c, i) { if (base.r[i] && !cand.r[i]) regress.push(c); if (!base.r[i] && cand.r[i]) fixed.push(c); });
      var critReg = regress.filter(function (c) { return c.critical; });
      var checks = [
        { label: 'Pass rate at least ' + Math.round(st.minRate * 100) + '%', ok: rate(cand.r) >= st.minRate, detail: Math.round(rate(cand.r) * 100) + '% (current ' + Math.round(rate(base.r) * 100) + '%)' },
        { label: 'No regressions on critical cases', ok: st.critical ? !critReg.length : null, detail: st.critical ? (critReg.length ? critReg.map(function (c) { return c.id + ' ' + c.name; }).join(', ') : 'None.') : 'Check switched off.' },
        { label: 'Cost at most ' + st.maxCost.toFixed(1) + 'x current', ok: cand.cost <= st.maxCost, detail: cand.cost.toFixed(2) + 'x' }
      ];
      var pass = checks.every(function (c) { return c.ok !== false; });
      var rows = CASES.map(function (c, i) {
        var b = base.r[i], n = cand.r[i];
        var cls = b && !n ? 'is-bad' : !b && n ? 'is-ok' : '';
        return { cls: cls, cells: [c.id, [c.name, c.critical ? ' ' : '', c.critical ? LF.badge('critical', 'info') : null], b ? 'pass' : 'fail', n ? 'pass' : 'fail', b && !n ? LF.badge('regressed', 'bad') : !b && n ? LF.badge('fixed', 'ok') : ''] };
      });
      return [
        { t: 'div', a: { class: 'lf-result' + (pass ? '' : ' is-bad') }, c: [{ t: 'h4', c: pass ? 'Gate: pass. Ready for a canary.' : 'Gate: blocked.' },
          { t: 'p', c: fixed.length + ' fixed, ' + regress.length + ' regressed. ' + (st.pick === 4 ? 'This is what a silent alias update looks like: nobody changed anything, and two cases broke. Pinned model IDs prevent it.' : '') }] },
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel('Eval results', [LF.table(['Case', 'Description', 'Current', 'Candidate', 'Change'], rows)]),
          LF.panel('Gate checks', [LF.checkList(checks), LF.stats([
            { value: Math.round(rate(cand.r) * 100) + '%', label: 'candidate pass rate' },
            { value: cand.cost.toFixed(2) + 'x', label: 'cost vs current' },
            { value: cand.p50.toFixed(1) + ' s', label: 'median latency' }
          ])])
        ] }
      ];
    }
    function update() { bw.mount(host.querySelector('.lf-gate-out'), out()); }
    bw.mount(host, { t: 'div', c: [
      LF.panel('Change under test', [
        LF.chips(CONFIGS.slice(1).map(function (c) { return c.label; }), function (_, i) { st.pick = i + 1; update(); }, { active: 0, toggle: true }),
        { t: 'div', a: { class: 'lf-row' }, c: [
          LF.rangeField('Minimum pass rate', { min: 0.5, max: 1, step: 0.01, value: st.minRate, format: function (v) { return Math.round(v * 100) + '%'; } }, function (v) { st.minRate = v; update(); }),
          LF.rangeField('Maximum cost vs current', { min: 0.5, max: 2, step: 0.1, value: st.maxCost, format: function (v) { return v.toFixed(1) + 'x'; } }, function (v) { st.maxCost = v; update(); }),
          LF.toggle('Block any regression on a critical case', st.critical, function (v) { st.critical = v; update(); })
        ] }
      ]),
      { t: 'div', a: { class: 'lf-gate-out' }, c: out() }
    ] });
  });

  // ------------------------------------------------------------------ canary
  onLab('canary', function (host) {
    var STAGES = [{ pct: 0, name: 'Shadow (0% see it)' }, { pct: 1, name: 'Canary 1%' }, { pct: 10, name: '10%' }, { pct: 50, name: '50%' }, { pct: 100, name: 'Everyone' }];
    // Observed error rates for the candidate at each stage (recorded). The baseline is 1.2%.
    var OBSERVED = [1.1, 1.3, 1.4, 2.9, 1.5];
    var st = { stage: 0, limit: 2.0, rolledBack: false };
    function out() {
      var rows = STAGES.map(function (s, i) {
        var seen = i <= st.stage, over = seen && OBSERVED[i] > st.limit;
        return { cls: !seen ? '' : over ? 'is-bad' : 'is-ok', cells: [s.name, seen ? OBSERVED[i].toFixed(1) + '%' : '-', seen ? (over ? LF.badge('over limit: roll back', 'bad') : LF.badge('ok', 'ok')) : ''] };
      });
      return [
        LF.table(['Stage', 'Error rate (baseline 1.2%)', 'Decision'], rows),
        st.rolledBack ? { t: 'div', a: { class: 'lf-result is-bad' }, c: [{ t: 'h4', c: 'Rolled back automatically' }, { t: 'p', c: 'At ' + STAGES[st.stage].name + ' the error rate reached ' + OBSERVED[st.stage].toFixed(1) + '%. Traffic went back to the current version with one config change. The eval set gets a new case for whatever broke.' }] }
          : st.stage === STAGES.length - 1 ? { t: 'div', a: { class: 'lf-result' }, c: [{ t: 'h4', c: 'Fully rolled out' }, { t: 'p', c: 'Every stage stayed under the limit.' }] } : null
      ];
    }
    function next() {
      if (st.rolledBack || st.stage >= STAGES.length - 1) return;
      st.stage++;
      if (OBSERVED[st.stage] > st.limit) st.rolledBack = true;
      draw();
    }
    function draw() {
      bw.mount(host, LF.panel('Rollout', [
        { t: 'div', a: { class: 'lf-row' }, c: [
          LF.rangeField('Roll back if errors exceed', { min: 1.2, max: 4, step: 0.1, value: st.limit, format: function (v) { return v.toFixed(1) + '%'; } }, function (v) { st.limit = v; }),
          { t: 'button', a: { class: 'lf-btn lf-next-stage', type: 'button', disabled: st.rolledBack || st.stage >= STAGES.length - 1, onclick: next }, c: 'Next stage' },
          { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { st.stage = 0; st.rolledBack = false; draw(); } }, c: 'Start over' }
        ] },
        { t: 'div', c: out() },
        { t: 'p', a: { class: 'lf-note' }, c: 'The 50% stage reached customers the 1% and 10% stages did not, and errors jumped. Set the limit above 2.9% and the bad version reaches everyone.' }
      ]));
    }
    draw();
  });

  window.LFLab16 = { CONFIGS: CONFIGS, rate: rate };
})();

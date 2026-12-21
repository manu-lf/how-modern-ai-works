// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-write        write two tests that catch what six AI-written ones miss
 *   #lab-mutate       optional: every test against every planted bug, with the code
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);

  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }

  var SOURCE = [
    'function shippingFee(subtotal, country, express) {',
    '  if (subtotal >= 50 && country === "US") return express ? 15 : 0;',
    '  var base = country === "US" ? 7 : 20;',
    '  return express ? base * 2 : base;',
    '}'
  ].join('\n');
  var MUTANTS = [
    { id: 'M1', what: '>= 50 becomes > 50', from: 'subtotal >= 50', to: 'subtotal > 50' },
    { id: 'M2', what: '&& becomes ||', from: '>= 50 && country', to: '>= 50 || country' },
    { id: 'M3', what: 'US base 7 becomes 8', from: '? 7 : 20', to: '? 8 : 20' },
    { id: 'M4', what: 'express doubles becomes +2', from: 'base * 2', to: 'base + 2' },
    { id: 'M5', what: 'free shipping becomes 5', from: 'express ? 15 : 0', to: 'express ? 15 : 5' },
    { id: 'M6', what: '=== "US" becomes !== "US" (base)', from: 'var base = country === "US"', to: 'var base = country !== "US"' },
    { id: 'M7', what: 'express on free orders 15 becomes 10', from: 'express ? 15 : 0', to: 'express ? 10 : 0' }
  ];
  function compile(src) { return new Function(src + '\nreturn shippingFee;')(); }
  function eq(a, b) { if (a !== b) throw new Error('expected ' + b + ', got ' + a); }

  var GENERATED = [
    { name: 'returns a number', code: 'expect(typeof shippingFee(30, "US", false)).toBe("number")', run: function (f) { eq(typeof f(30, 'US', false), 'number'); } },
    { name: 'free shipping for large US orders', code: 'expect(shippingFee(80, "US", false)).toBe(0)', run: function (f) { eq(f(80, 'US', false), 0); } },
    { name: 'international standard rate', code: 'expect(shippingFee(30, "DE", false)).toBe(20)', run: function (f) { eq(f(30, 'DE', false), 20); } },
    { name: 'express doubles the rate', code: 'expect(shippingFee(30, "US", true)).toBe(14)', run: function (f) { eq(f(30, 'US', true), 14); } },
    { name: 'result is consistent', code: 'const r = shippingFee(10, "US", false)\nexpect(r).toBe(r)', run: function (f) { var r = f(10, 'US', false); eq(r, r); } },
    { name: 'US standard under 50', code: 'expect(shippingFee(30, "US", false)).toBe(7)', run: function (f) { eq(f(30, 'US', false), 7); } }
  ];
  var SUGGESTED = [
    { name: 'boundary: exactly 50 is free', code: 'expect(shippingFee(50, "US", false)).toBe(0)', run: function (f) { eq(f(50, 'US', false), 0); } },
    { name: 'large international order still pays', code: 'expect(shippingFee(80, "DE", false)).toBe(20)', run: function (f) { eq(f(80, 'DE', false), 20); } },
    { name: 'express on a free-shipping order', code: 'expect(shippingFee(80, "US", true)).toBe(15)', run: function (f) { eq(f(80, 'US', true), 15); } }
  ];

  function runAll(tests) {
    var orig = compile(SOURCE);
    var base = tests.map(function (t) { try { t.run(orig); return true; } catch (e) { return false; } });
    var matrix = MUTANTS.map(function (m) {
      var f = compile(SOURCE.replace(m.from, m.to));
      return tests.map(function (t) { try { t.run(f); return false; } catch (e) { return true; } });
    });
    return { base: base, matrix: matrix };
  }

  onLab('mutate', function (host) {
    var st = { added: 0, ran: false, pick: null };
    function tests() { return GENERATED.concat(SUGGESTED.slice(0, st.added)); }
    function srcFor() { return st.pick === null ? SOURCE : SOURCE.replace(MUTANTS[st.pick].from, MUTANTS[st.pick].to); }
    function marks() { return st.pick === null ? [] : [MUTANTS[st.pick].to]; }
    function draw() {
      var T = tests(), R = runAll(T);
      var killedBy = MUTANTS.map(function (_, mi) { return R.matrix[mi].some(Boolean); });
      var score = killedBy.filter(Boolean).length;
      var kills = T.map(function (_, ti) { return MUTANTS.filter(function (__, mi) { return R.matrix[mi][ti]; }).length; });
      var header = ['Test', 'Passes on the real code'].concat(st.ran ? MUTANTS.map(function (m, i) { return { t: 'button', a: { type: 'button', class: 'lf-chip' + (st.pick === i ? ' is-on' : ''), title: m.what, onclick: function () { st.pick = st.pick === i ? null : i; draw(); } }, c: m.id }; }) : []);
      var rows = T.map(function (t, ti) {
        var cells = [{ t: 'div', c: [t.name, ' ', ti >= GENERATED.length ? LF.badge('added', 'info') : null, st.ran && !kills[ti] ? LF.badge('catches nothing', 'bad') : null, { t: 'pre', a: { class: 'lf-test-code' }, c: t.code }] },
          R.base[ti] ? LF.badge('pass', 'ok') : LF.badge('fail', 'bad')];
        if (st.ran) MUTANTS.forEach(function (_, mi) { cells.push(R.matrix[mi][ti] ? { t: 'span', a: { class: 'lf-kill', title: 'fails on this mutant: caught it' }, c: 'caught' } : { t: 'span', a: { class: 'lf-miss' }, c: '-' }); });
        return { cls: st.ran && !kills[ti] ? 'is-bad' : '', cells: cells };
      });
      if (st.ran) rows.push({ cls: 'lf-tbl-foot', cells: [{ t: 'strong', c: 'Mutant survives?' }, ''].concat(killedBy.map(function (k) { return k ? LF.badge('killed', 'ok') : LF.badge('survived', 'bad'); })) });
      bw.mount(host, { t: 'div', c: [
        { t: 'div', a: { class: 'lf-lab-grid' }, c: [
          LF.panel(st.pick === null ? 'The function' : 'Mutant ' + MUTANTS[st.pick].id + ': ' + MUTANTS[st.pick].what, [LF.codeBlock(srcFor(), { lang: 'js', marks: marks() })]),
          LF.panel('Mutation score', [
            LF.stats([
              { value: T.filter(function (_, i) { return R.base[i]; }).length + ' of ' + T.length, label: 'tests pass on the real code', cls: 'is-ok' },
              { value: st.ran ? score + ' of ' + MUTANTS.length : '?', label: 'mutants caught', cls: st.ran ? (score === MUTANTS.length ? 'is-ok' : 'is-bad') : '' }
            ]),
            { t: 'div', a: { class: 'lf-row' }, c: [
              { t: 'button', a: { class: 'lf-btn lf-run-mut', type: 'button', onclick: function () { st.ran = true; draw(); } }, c: st.ran ? 'Run the mutants again' : 'Run the mutants' },
              { t: 'button', a: { class: 'lf-btn lf-btn-light lf-add-test', type: 'button', disabled: st.added >= SUGGESTED.length, onclick: function () { st.added++; draw(); } }, c: st.added >= SUGGESTED.length ? 'All suggested tests added' : 'Add: ' + SUGGESTED[st.added].name },
              { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { st = { added: 0, ran: false, pick: null }; draw(); } }, c: 'Start over' }
            ] },
            st.ran ? { t: 'p', a: { class: 'lf-muted' }, c: 'Click a mutant name in the table header to see the change in the code.' } : null
          ])
        ] },
        LF.panel('Tests', [LF.table(header, rows, 'lf-mut-tbl')])
      ] });
    }
    draw();
  });

  // ------------------------------------------------------------------ 1. write two tests
  onLab('write', function (host) {
    var WHAT = ['An order of exactly $50 no longer ships free', 'Large orders to other countries ship free', 'The US fee is $8, not $7', 'Express adds $2 instead of doubling the fee', 'Free shipping costs $5', 'The US and overseas fees are swapped', 'Express on a free order costs $10, not $15'];
    function mine(st) { return st.t.filter(function (x) { return x.total !== '' && x.fee !== ''; }).map(function (x) { return { x: x, run: function (f) { eq(f(+x.total, x.to, x.express), +x.fee); } }; }); }
    function look(st) {
      var m = mine(st), R = runAll(GENERATED.concat(m)), g = GENERATED.length;
      return { mine: m, wrong: m.filter(function (_, i) { return !R.base[g + i]; }), rows: R.matrix.map(function (row, i) { return { t: WHAT[i], ai: row.slice(0, g).some(Boolean), you: row.slice(g).some(function (k, j) { return k && R.base[g + j]; }) }; }) };
    }
    function say(x) { return '$' + (+x.total) + ' to ' + (x.to === 'US' ? 'the US' : 'Germany') + (x.express ? ', express' : ''); }
    LF.exercise(host, {
      step1: 'Write two tests of your own', step2: 'Break the code seven ways', test: 'Break the code',
      start: function () { return { t: [{ total: '', to: 'US', express: false, fee: '' }, { total: '', to: 'US', express: false, fee: '' }] }; },
      setup: function (st, set) { return [{ t: 'p', a: { class: 'lf-answer' }, c: 'The rule: US orders of $50 or more ship free, or for $15 by express. Below $50, the fee is $7 in the US. Other countries always pay $20. Express doubles those two fees.' }]
        .concat(st.t.map(function (x, i) { return { t: 'div', a: { class: 'lf-row', style: 'margin:.6rem 0' }, c: [
          { t: 'span', a: { class: 'lf-label' }, c: 'Test ' + (i + 1) },
          { t: 'label', a: { class: 'lf-select' }, c: ['Order total $', { t: 'input', a: { type: 'number', min: 0, max: 1000, style: 'width:5rem', value: x.total, oninput: function (e) { x.total = e.target.value; set({}); } } }] },
          LF.select('sent to', [{ value: 'US', label: 'the US' }, { value: 'DE', label: 'Germany' }], x.to, function (v) { x.to = v; set({}); }),
          LF.toggle('express', x.express, function (v) { x.express = v; set({}); }),
          { t: 'label', a: { class: 'lf-select' }, c: ['should cost $', { t: 'input', a: { type: 'number', min: 0, max: 1000, style: 'width:5rem', value: x.fee, oninput: function (e) { x.fee = e.target.value; set({}); } } }] }] }; })); },
      goals: function (st) {
        var L = look(st), left = L.rows.filter(function (x) { return !x.ai && !x.you; });
        return [
          { ok: L.mine.length > 0 && !L.wrong.length, name: 'Your tests agree with the rule', got: !L.mine.length ? 'you have not filled in a test yet.' : L.wrong.length ? 'by the rule, ' + say(L.wrong[0].x) + ' should not cost $' + (+L.wrong[0].x.fee) + '.' : 'both sides of the test match the rule.', hint: 'Fill in an order total and what it should cost, reading the answer from the rule above.' },
          { ok: !left.length, name: 'Catch all seven bugs', got: left.length ? left.length + ' would reach customers: ' + left.map(function (x) { return x.t.charAt(0).toLowerCase() + x.t.slice(1); }).join('; ') + '.' : 'every broken version failed at least one test.', hint: left.length ? { 0: 'Test the edge. What should an order of exactly $50 to the US cost?', 6: 'Nobody checked express shipping on an order that would otherwise be free.' }[L.rows.indexOf(left[0])] || 'Read the first bug above, and write an order that it would get wrong.' : '' }];
      },
      done: 'The six AI-written tests all passed, and still missed two bugs, both at the edges of the rule.',
      result: function (st) { return [LF.table(['What was broken', 'Six AI-written tests', 'Your tests'], look(st).rows.map(function (x) { return { cls: x.ai || x.you ? '' : 'is-bad', cells: [x.t, LF.badge(x.ai ? 'caught' : 'missed', x.ai ? 'ok' : 'bad'), x.you ? LF.badge('caught', 'ok') : '-'] }; }))]; },
      solve: function (st) { st.t = [{ total: '50', to: 'US', express: false, fee: '0' }, { total: '80', to: 'US', express: true, fee: '15' }]; },
      solution: 'an order of exactly $50 to the US costs $0, and an $80 US order by express costs $15.'
    });
  });

  window.LFLab13 = { runAll: runAll, GENERATED: GENERATED, SUGGESTED: SUGGESTED, MUTANTS: MUTANTS };
})();

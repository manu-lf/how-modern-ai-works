// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (AI in QA and Testing lab)
 *   #lab-mutate  real mutation testing of a small function against generated tests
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

  window.LFLab13 = { runAll: runAll, GENERATED: GENERATED, SUGGESTED: SUGGESTED, MUTANTS: MUTANTS };
})();

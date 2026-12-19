// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (How Transformers Work lab)
 *   #lab-align   one sentence lined up with its translations, click a word to see where it went
 *   #lab-attend  where a word looks: attention weights for chosen words in two sentence pairs
 *   #lab-math    the attention arithmetic with a query you set, scores, softmax and the blend
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 * The attention weights in #lab-attend are illustrative, in the shape real attention heads
 * show. The arithmetic in #lab-math is real and recomputes as you move the sliders.
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);

  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  // ====================================================================
  // 1. Word order and agreement across languages
  // Each translation token lists the English word positions it comes from.
  // ====================================================================
  var SENTS = [
    { en: ['The', 'red', 'table', 'is', 'in', 'the', 'kitchen'],
      tr: [
        { lang: 'Spanish', t: [['La', [0]], ['mesa', [2]], ['roja', [1]], ['está', [3]], ['en', [4]], ['la', [5]], ['cocina', [6]]],
          note: 'The adjective moves after the noun. "Mesa" is feminine, so "la" and "roja" take feminine endings to agree with it.' },
        { lang: 'German', t: [['Der', [0]], ['rote', [1]], ['Tisch', [2]], ['steht', [3]], ['in', [4]], ['der', [5]], ['Küche', [6]]],
          note: 'Word order matches here, but "Tisch" is masculine and "Küche" feminine, so "the" becomes "der" for both, for different grammatical reasons. German also says the table "stands" in the kitchen.' },
        { lang: 'Japanese', t: [['赤い', [1]], ['テーブルは', [0, 2]], ['台所に', [4, 5, 6]], ['あります', [3]]],
          note: 'There is no word for "the". Small particles mark roles instead, は for the topic and に for the place, and the verb comes last.' }
      ] },
    { en: ['I', 'have', 'to', 'read', 'this', 'book', 'tomorrow'],
      tr: [
        { lang: 'Spanish', t: [['Tengo', [0, 1]], ['que', [2]], ['leer', [3]], ['este', [4]], ['libro', [5]], ['mañana', [6]]],
          note: '"Tengo" carries both "I" and "have", so the pronoun is not needed. "Este" is masculine to agree with "libro".' },
        { lang: 'German', t: [['Ich', [0]], ['muss', [1, 2]], ['dieses', [4]], ['Buch', [5]], ['morgen', [6]], ['lesen', [3]]],
          note: 'With a helper verb like "muss", the main verb "lesen" moves to the very end of the sentence.' },
        { lang: 'Japanese', t: [['明日', [6]], ['この', [4]], ['本を', [5]], ['読まなければなりません', [1, 2, 3]]],
          note: '"Tomorrow" comes first, the verb comes last, and "have to read" is one long verb form. "I" is left out because it is clear from context.' }
      ] },
    { en: ['She', 'is', 'a', 'doctor'],
      tr: [
        { lang: 'Turkish', t: [['O', [0]], ['bir', [2]], ['doktor', [3]]],
          note: 'Turkish "o" means he, she or it, and there is no verb for "is" here. Translating back into English forces a choice the Turkish sentence never made.' },
        { lang: 'Spanish', t: [['Ella', [0]], ['es', [1]], ['médica', [2, 3]]],
          note: 'The word for doctor itself takes a gender, "médica" for a woman and "médico" for a man, and the article "a" is dropped for professions.' },
        { lang: 'Hawaiian', t: [['He', [2]], ['kauka', [3]], ['ʻo', []], ['ia', [0]]],
          note: 'The sentence starts with "a doctor" and ends with the pronoun. "Ia" is he or she, with no gender. ʻO marks the subject and has no English match.' }
      ] }
  ];

  onLab('align', function (el) {
    var st = { s: 0, w: -1 };
    function render() {
      var S = SENTS[st.s];
      var enRow = S.en.map(function (w, i) {
        return '<button type="button" class="lf-tok' + (i === st.w ? ' is-src' : '') + '" data-i="' + i + '">' + esc(w) + '</button>';
      }).join('');
      var rows = S.tr.map(function (r) {
        var toks = r.t.map(function (p) {
          var hit = st.w >= 0 && p[1].indexOf(st.w) >= 0;
          return '<span class="lf-tok' + (hit ? ' is-hit' : '') + (p[1].length === 0 ? ' is-none' : '') + '">' + esc(p[0]) + '</span>';
        }).join('');
        return '<div class="lf-align-row"><span class="lf-label">' + r.lang + '</span><div class="lf-toks">' + toks + '</div></div>' +
          '<p class="lf-note">' + esc(r.note) + '</p>';
      }).join('');
      el.querySelector('.lf-align-en').innerHTML = '<span class="lf-label">English</span><div class="lf-toks">' + enRow + '</div>';
      el.querySelector('.lf-align-tr').innerHTML = rows;
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-align' }, c: [
      { t: 'div', a: { class: 'lf-row' }, c: [
        { t: 'span', a: { class: 'lf-label' }, c: 'Sentence' },
        LF.chips(SENTS.map(function (s) { return s.en.join(' '); }), function (it, i) { st.s = i; st.w = -1; render(); }, { active: 0, toggle: true })
      ] },
      { t: 'p', a: { class: 'lf-note' }, c: 'Click an English word to see where it lands in each translation.' },
      { t: 'div', a: { class: 'lf-align-row lf-align-en' }, c: '' },
      { t: 'div', a: { class: 'lf-align-tr' }, c: '' }
    ] });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.lf-align-en .lf-tok');
      if (!b) return;
      var i = +b.getAttribute('data-i'); st.w = st.w === i ? -1 : i; render();
    });
    render();
  });

  // ====================================================================
  // 2. Where a word looks. Weights (percent) for selected words.
  // ====================================================================
  var PAIRS = [
    { label: 'The animal ... too tired / too wide', s: [
      { w: ['The', 'animal', "didn't", 'cross', 'the', 'street', 'because', 'it', 'was', 'too', 'tired'],
        att: { 7: [2, 62, 3, 4, 1, 9, 2, 0, 3, 2, 12], 10: [1, 34, 2, 3, 1, 4, 3, 30, 12, 10, 0], 3: [1, 38, 22, 0, 4, 28, 2, 2, 1, 1, 1] } },
      { w: ['The', 'animal', "didn't", 'cross', 'the', 'street', 'because', 'it', 'was', 'too', 'wide'],
        att: { 7: [2, 10, 3, 5, 2, 60, 2, 0, 3, 2, 11], 10: [1, 5, 2, 4, 2, 36, 3, 28, 9, 10, 0], 3: [1, 38, 22, 0, 4, 28, 2, 2, 1, 1, 1] } }
    ] },
    { label: 'The trophy ... too big / too small', s: [
      { w: ['The', 'trophy', "didn't", 'fit', 'in', 'the', 'suitcase', 'because', 'it', 'was', 'too', 'big'],
        att: { 8: [2, 58, 2, 8, 1, 1, 14, 3, 0, 2, 2, 7], 11: [1, 30, 2, 9, 1, 1, 6, 2, 30, 8, 10, 0] } },
      { w: ['The', 'trophy', "didn't", 'fit', 'in', 'the', 'suitcase', 'because', 'it', 'was', 'too', 'small'],
        att: { 8: [2, 13, 2, 8, 2, 2, 57, 3, 0, 2, 2, 7], 11: [1, 5, 2, 9, 1, 1, 33, 2, 28, 8, 10, 0] } }
    ] },
    { label: 'A bank by the river / at the bank', s: [
      { w: ['We', 'sat', 'on', 'the', 'bank', 'of', 'the', 'river'],
        att: { 4: [3, 18, 14, 6, 0, 8, 4, 47] } },
      { w: ['She', 'deposited', 'the', 'check', 'at', 'the', 'bank'],
        att: { 6: [4, 38, 3, 41, 6, 8, 0] } }
    ] }
  ];

  onLab('attend', function (el) {
    var st = { p: 0, s: 0, q: 7 };
    function first(sn) { return +Object.keys(sn.att)[0]; }
    function render() {
      var sn = PAIRS[st.p].s[st.s];
      if (!sn.att[st.q]) st.q = first(sn);
      var a = sn.att[st.q];
      var toks = sn.w.map(function (w, i) {
        var cls = 'lf-tok' + (sn.att[i] ? ' is-pick' : '') + (i === st.q ? ' is-src' : '');
        var v = i === st.q ? 0 : a[i];
        var bg = i === st.q ? '' : ' style="background:rgba(3,142,67,' + Math.min(1, v / 60).toFixed(2) + ');color:' + (v > 35 ? '#fff' : 'inherit') + '"';
        return '<span class="lf-attn-cell"><button type="button" class="' + cls + '" data-i="' + i + '"' + bg + (sn.att[i] ? '' : ' disabled') + '>' + esc(w) + '</button>' +
          '<span class="lf-attn-pct">' + (i === st.q ? 'query' : v + '%') + '</span></span>';
      }).join('');
      var ranked = a.map(function (v, i) { return [v, i]; }).filter(function (x) { return x[1] !== st.q; }).sort(function (x, y) { return y[0] - x[0]; }).slice(0, 4);
      var bars = ranked.map(function (x) {
        return '<div class="lf-bar-row"><span class="lf-bar-lbl">' + esc(sn.w[x[1]]) + '</span><span class="lf-bar"><span style="width:' + x[0] + '%"></span></span><span class="lf-bar-val">' + x[0] + '%</span></div>';
      }).join('');
      el.querySelector('.lf-attn-toks').innerHTML = toks;
      el.querySelector('.lf-attn-bars').innerHTML = '<div class="lf-panel-title">Where "' + esc(sn.w[st.q]) + '" looks most</div>' + bars;
    }
    var root = bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-attend' }, c: [
      { t: 'div', a: { class: 'lf-row' }, c: [
        { t: 'span', a: { class: 'lf-label' }, c: 'Example' },
        LF.chips(PAIRS.map(function (p) { return p.label; }), function (it, i) { st.p = i; st.s = 0; st.q = -1; renderVariant(); render(); }, { active: 0, toggle: true })
      ] },
      { t: 'div', a: { class: 'lf-row lf-attn-variant' }, c: '' },
      { t: 'div', a: { class: 'lf-attn-toks' }, c: '' },
      { t: 'p', a: { class: 'lf-note' }, c: 'Click a word with a dark outline to make it the query. Each other word is shaded by how much the query attends to it.' },
      { t: 'div', a: { class: 'lf-attn-bars' }, c: '' }
    ] });
    function renderVariant() {
      var host = el.querySelector('.lf-attn-variant');
      host.innerHTML = '';
      var p = PAIRS[st.p];
      bw.mount(host, { t: 'div', a: { class: 'lf-row' }, c: [
        { t: 'span', a: { class: 'lf-label' }, c: 'Version' },
        LF.chips(p.s.map(function (s) { return s.w.slice(-2).join(' '); }), function (it, i) { st.s = i; render(); }, { active: st.s, toggle: true })
      ] });
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.lf-attn-toks .lf-tok');
      if (!b || b.disabled) return;
      st.q = +b.getAttribute('data-i'); render();
    });
    renderVariant(); render();
    return root;
  });

  // ====================================================================
  // 3. The arithmetic: scores = q . k / sqrt(d), softmax, weighted blend.
  // Two-number vectors so every step can be shown.
  // ====================================================================
  var KEYS = [
    { w: 'animal', k: [2.0, 0.4], v: [1.0, 0.0] },
    { w: 'street', k: [0.3, 2.0], v: [0.0, 1.0] },
    { w: 'tired', k: [1.2, 0.2], v: [0.6, 0.1] },
    { w: 'the', k: [0.1, 0.1], v: [0.1, 0.1] }
  ];

  onLab('math', function (el) {
    var st = { q: [1.5, 0.5] };
    function f(n) { return (Math.round(n * 100) / 100).toFixed(2); }
    function compute() {
      var d = 2, scores = KEYS.map(function (k) { return (st.q[0] * k.k[0] + st.q[1] * k.k[1]) / Math.sqrt(d); });
      var mx = Math.max.apply(null, scores), ex = scores.map(function (s) { return Math.exp(s - mx); });
      var sum = ex.reduce(function (a, b) { return a + b; }, 0), wts = ex.map(function (e) { return e / sum; });
      var out = [0, 1].map(function (j) { return KEYS.reduce(function (a, k, i) { return a + wts[i] * k.v[j]; }, 0); });
      var rows = KEYS.map(function (k, i) {
        return '<tr><td>' + k.w + '</td><td class="lf-mono">[' + f(k.k[0]) + ', ' + f(k.k[1]) + ']</td><td class="lf-mono">' + f(scores[i]) + '</td>' +
          '<td><span class="lf-bar"><span style="width:' + (wts[i] * 100).toFixed(1) + '%"></span></span></td><td class="lf-mono">' + (wts[i] * 100).toFixed(0) + '%</td></tr>';
      }).join('');
      el.querySelector('.lf-math-tbl tbody').innerHTML = rows;
      el.querySelector('.lf-math-q').textContent = 'query for "it" = [' + f(st.q[0]) + ', ' + f(st.q[1]) + ']';
      el.querySelector('.lf-math-out').innerHTML = 'New value for "it" = [' + f(out[0]) + ', ' + f(out[1]) + ']. The first number tracks "animal", the second tracks "street". ' +
        (out[0] > out[1] + 0.2 ? 'Right now "it" mostly means the animal.' : out[1] > out[0] + 0.2 ? 'Right now "it" mostly means the street.' : 'Right now "it" is split between the two.');
    }
    function slider(i, label) {
      return { t: 'label', a: { class: 'lf-field' }, c: [
        { t: 'span', c: label },
        { t: 'input', a: { type: 'range', min: -2, max: 3, step: 0.1, value: st.q[i], oninput: function (e) { st.q[i] = +e.target.value; compute(); } } }
      ] };
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-math' }, c: [
      { t: 'p', a: { class: 'lf-note' }, c: 'Each word has a key (what it offers) and a value (what it passes on). Move the query for "it" and watch the scores, the softmax weights and the blended value change.' },
      { t: 'div', a: { class: 'lf-row' }, c: [slider(0, 'Query, first number (animal-like)'), slider(1, 'Query, second number (street-like)')] },
      { t: 'p', a: { class: 'lf-mono lf-math-q' }, c: '' },
      { t: 'table', a: { class: 'lf-math-tbl' }, c: [
        { t: 'thead', c: { t: 'tr', c: [
          { t: 'th', c: 'Word' }, { t: 'th', c: 'Key' }, { t: 'th', c: 'Score (q·k / √2)' }, { t: 'th', c: 'Weight after softmax' }, { t: 'th', c: '' }] } },
        { t: 'tbody', c: '' }
      ] },
      { t: 'p', a: { class: 'lf-math-out' }, c: '' }
    ] });
    compute();
  });
})();

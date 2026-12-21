// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (How Transformers Work lab)
 *   #lab-align   put a Spanish sentence together, then see where words go in other languages
 *   #lab-attend  try simple rules for what "it" means, then see where attention looks
 *   #lab-math    set a query so that "it" means the right word, with the real attention arithmetic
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

  var title = LF.title, button = LF.button, goalList = LF.goalList, firstHint = LF.firstHint, noteBox = LF.noteBox;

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

  // Tiles for the Spanish sentence. The answer is La mesa roja está en la cocina.
  var TILES = ['el', 'la', 'la', 'rojo', 'roja', 'mesa', 'está', 'en', 'cocina'];
  var WORD_FOR_WORD = [0, 3, 5, 6, 7, 1, 8], RIGHT = [1, 5, 4, 6, 7, 2, 8];
  function kind(w) { return w === 'el' || w === 'la' ? 'the' : w === 'rojo' || w === 'roja' ? 'red' : w; }
  onLab('align', function (el) {
    var st = { s: 0, w: -1, pick: WORD_FOR_WORD.slice(), tested: false, note: '' };
    function goals() {
      var got = st.pick.map(function (i) { return TILES[i]; }), want = RIGHT.map(function (i) { return TILES[i]; });
      var order = got.map(kind).join(' ') === want.map(kind).join(' ');
      var mesa = got.indexOf('mesa'), red = got.indexOf('roja') >= 0 && got.indexOf('rojo') < 0, the = got.indexOf('el') < 0 && got.indexOf('la') >= 0;
      return [
        { ok: order, name: 'The words are in Spanish order', got: got.length !== 7 ? 'the sentence needs seven words, and yours has ' + got.length + '.' : order ? 'every word is where a Spanish speaker expects it.' : 'something is out of place.', hint: 'In Spanish a color comes after the thing it describes, so "red table" becomes "table red".' },
        { ok: mesa >= 0 && red && the, name: 'The words agree with each other', got: mesa < 0 ? 'the table is missing.' : red && the ? '"la" and "roja" both match "mesa".' : (the ? '' : '"el" is the masculine "the". ') + (red ? '' : got.indexOf('rojo') >= 0 ? '"rojo" is the masculine "red". ' : '"red" is missing. ') + '"Mesa" is feminine.', hint: '"Mesa" and "cocina" are feminine words. They need "la" for "the", and a table that is red is "roja".' }
      ];
    }
    function drawBuild() {
      var q = function (c) { return el.querySelector(c); };
      q('.lf-al-mine').innerHTML = st.pick.length ? st.pick.map(function (t, i) { return '<button type="button" class="lf-tok is-src" data-out="' + i + '">' + TILES[t] + '</button>'; }).join('') : '<span class="lf-muted">Click words below to add them here.</span>';
      q('.lf-al-tiles').innerHTML = TILES.map(function (t, i) { return st.pick.indexOf(i) >= 0 ? '' : '<button type="button" class="lf-tok" data-in="' + i + '">' + t + '</button>'; }).join('') || '<span class="lf-muted">All used.</span>';
      q('.lf-al-note').innerHTML = st.note;
      q('.lf-al-result').innerHTML = st.tested ? goalList(goals(), 'La mesa roja está en la cocina.') : '<p>Not checked yet. Press Check my sentence.</p>';
    }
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
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-align lf-build' }, c: [
      title('Translate: The red table is in the kitchen'),
      { t: 'p', c: 'Your sentence, which starts as a word-for-word swap. Click a word to take it out.' },
      { t: 'div', a: { class: 'lf-toks lf-al-mine lf-answer' }, c: '' },
      { t: 'p', c: 'Words you can use. "El" and "la" both mean "the", and "rojo" and "roja" both mean "red". A clicked word goes on the end.' },
      { t: 'div', a: { class: 'lf-toks lf-al-tiles' }, c: '' },
      { t: 'div', a: { class: 'lf-row lf-controls', style: 'margin-top:.8rem' }, c: [
        button('Check my sentence', function () { st.tested = true; st.note = ''; drawBuild(); }, true),
        button('Clear the sentence', function () { st.pick = []; st.tested = false; st.note = ''; drawBuild(); }),
        button('Give me a hint', function () { st.tested = true; st.note = noteBox('Hint', firstHint(goals())); drawBuild(); }),
        button('Show the solution', function () { st.pick = RIGHT.slice(); st.tested = true; st.note = noteBox('The solution', '&quot;mesa&quot; decides the words around it. It is feminine, so it takes &quot;la&quot; and &quot;roja&quot;, and the color goes after it. You have to look at the table before you can translate &quot;the&quot;.'); drawBuild(); })] },
      { t: 'div', a: { class: 'lf-al-note', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-al-result', 'aria-live': 'polite' }, c: '' },
      title('Look inside: the same thing in other languages'),
      { t: 'div', a: { class: 'lf-row' }, c: [
        { t: 'span', a: { class: 'lf-label' }, c: 'Sentence' },
        LF.chips(SENTS.map(function (s) { return s.en.join(' '); }), function (it, i) { st.s = i; st.w = -1; render(); }, { active: 0, toggle: true })
      ] },
      { t: 'p', a: { class: 'lf-note' }, c: 'Click an English word to see where it lands in each translation.' },
      { t: 'div', a: { class: 'lf-align-row lf-align-en' }, c: '' },
      { t: 'div', a: { class: 'lf-align-tr' }, c: '' }
    ] });
    el.addEventListener('click', function (e) {
      var out = e.target.closest('[data-out]'), add = e.target.closest('[data-in]');
      if (out || add) {
        if (out) st.pick.splice(+out.getAttribute('data-out'), 1); else st.pick.push(+add.getAttribute('data-in'));
        st.tested = false; st.note = ''; drawBuild(); return;
      }
      var b = e.target.closest('.lf-align-en .lf-tok');
      if (!b) return;
      var i = +b.getAttribute('data-i'); st.w = st.w === i ? -1 : i; render();
    });
    render(); drawBuild();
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

  // Four sentences where "it" could mean either of two things. Same words, except the last one.
  var ITS = [[0, 0, 'animal', 'street'], [0, 1, 'animal', 'street'], [1, 0, 'trophy', 'suitcase'], [1, 1, 'trophy', 'suitcase']]
    .map(function (x) { var sn = PAIRS[x[0]].s[x[1]]; return { sn: sn, first: x[2], last: x[3], it: sn.w.indexOf('it') }; });
  ITS[0].is = 'animal'; ITS[1].is = 'street'; ITS[2].is = 'trophy'; ITS[3].is = 'suitcase';
  function looksAt(x) { var a = x.sn.att[x.it]; return a[x.sn.w.indexOf(x.first)] > a[x.sn.w.indexOf(x.last)] ? x.first : x.last; }
  var ITRULES = [
    { label: 'The first thing mentioned', f: function (x) { return x.first; }, say: 'Fixed rules look at position, and the position is the same in both versions of each sentence. Try another rule.' },
    { label: 'The closest thing before it', f: function (x) { return x.last; }, say: 'It gets the other two right this time. The only word that differs is the last one, and neither rule ever looks at it.' },
    { label: 'Attention', f: looksAt, say: 'Attention weighs every word in the sentence, including the last one, so "tired" points to the animal and "wide" points to the street.' }
  ];
  onLab('attend', function (el) {
    var st = { p: 0, s: 0, q: 7, rule: -1 };
    function drawRule() {
      var R = ITRULES[st.rule], host = el.querySelector('.lf-it-result');
      if (!R) { host.innerHTML = '<p>Pick a rule to test it on all four sentences.</p>'; return; }
      var n = ITS.filter(function (x) { return R.f(x) === x.is; }).length;
      host.innerHTML = '<p><strong>' + n + ' of 4 right.</strong> ' + R.say + '</p><ul class="lf-checks">' + ITS.map(function (x) {
        var g = R.f(x), ok = g === x.is;
        return '<li class="' + (ok ? 'is-pass' : 'is-fail') + '">' + esc(x.sn.w.join(' ')) + '.<small>The rule says "it" is the ' + g + (ok ? '.' : ', and it is the ' + x.is + '.') + '</small></li>'; }).join('') + '</ul>';
    }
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
          '<span class="lf-attn-pct">' + (i === st.q ? 'clicked' : v + '%') + '</span></span>';
      }).join('');
      var ranked = a.map(function (v, i) { return [v, i]; }).filter(function (x) { return x[1] !== st.q; }).sort(function (x, y) { return y[0] - x[0]; }).slice(0, 4);
      var bars = ranked.map(function (x) {
        return '<div class="lf-bar-row"><span class="lf-bar-lbl">' + esc(sn.w[x[1]]) + '</span><span class="lf-bar"><span style="width:' + x[0] + '%"></span></span><span class="lf-bar-val">' + x[0] + '%</span></div>';
      }).join('');
      el.querySelector('.lf-attn-toks').innerHTML = toks;
      el.querySelector('.lf-attn-bars').innerHTML = '<div class="lf-panel-title">Where "' + esc(sn.w[st.q]) + '" looks most</div>' + bars;
    }
    var root = bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-attend lf-build' }, c: [
      title('Step 1. Pick a rule for what "it" means'),
      LF.chips(ITRULES.map(function (x) { return x.label; }), function (it, i) { st.rule = i; drawRule(); }, { toggle: true }),
      { t: 'div', a: { class: 'lf-it-result', 'aria-live': 'polite', style: 'margin-top:.8rem' }, c: '' },
      title('Step 2. See where attention looks'),
      { t: 'div', a: { class: 'lf-row' }, c: [
        { t: 'span', a: { class: 'lf-label' }, c: 'Example' },
        LF.chips(PAIRS.map(function (p) { return p.label; }), function (it, i) { st.p = i; st.s = 0; st.q = -1; renderVariant(); render(); }, { active: 0, toggle: true })
      ] },
      { t: 'div', a: { class: 'lf-row lf-attn-variant' }, c: '' },
      { t: 'div', a: { class: 'lf-attn-toks' }, c: '' },
      { t: 'p', a: { class: 'lf-note' }, c: 'Click an outlined word. The darker another word is, the more attention the clicked word pays to it.' },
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
    renderVariant(); render(); drawRule();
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
    // The reader sets the query for "it". One goal at a time: the animal, then the street.
    var AIMS = [
      { word: 'animal', other: 'street', sol: [3, 0], hint: '"Animal" has a key with a large first number. A query that is also large in the first number will match it. Keep the second number low.', why: 'a query that is high in the first number and zero in the second. It lines up with the key for "animal", so that word scores highest.' },
      { word: 'street', other: 'animal', sol: [0, 3], hint: '"Street" has a key with a large second number. Raise the second slider and lower the first.', why: 'the opposite query, zero in the first number and high in the second. The keys and the arithmetic did not change, only what "it" was looking for.' }
    ];
    var st = { q: [0, 0], aim: 0, note: '' };
    var $ = function (q) { return el.querySelector(q); };
    function f(n) { return (Math.round(n * 100) / 100).toFixed(1); }
    function goals(w) {
      var A = AIMS[st.aim], i = KEYS.findIndex(function (k) { return k.w === A.word; });
      return [{ ok: w[i] >= 0.7, name: 'Give "' + A.word + '" at least 70% of the attention', got: 'it has ' + Math.round(w[i] * 100) + '%.', hint: A.hint }];
    }
    function compute() {
      var scores = KEYS.map(function (k) { return (st.q[0] * k.k[0] + st.q[1] * k.k[1]) / Math.sqrt(2); });
      var mx = Math.max.apply(null, scores), ex = scores.map(function (s) { return Math.exp(s - mx); });
      var sum = ex.reduce(function (a, b) { return a + b; }, 0), w = ex.map(function (e) { return e / sum; });
      var out = [0, 1].map(function (j) { return KEYS.reduce(function (a, k, i) { return a + w[i] * k.v[j]; }, 0); });
      $('.lf-math-tbl tbody').innerHTML = KEYS.map(function (k, i) {
        return '<tr><td>' + k.w + '</td><td class="lf-mono">' + f(k.k[0]) + ' and ' + f(k.k[1]) + '</td><td class="lf-mono">' + f(scores[i]) + '</td>' +
          '<td><span class="lf-bar"><span style="width:' + (w[i] * 100).toFixed(1) + '%"></span></span></td><td class="lf-mono">' + (w[i] * 100).toFixed(0) + '%</td></tr>'; }).join('');
      $('.lf-math-q0').textContent = f(st.q[0]); $('.lf-math-q1').textContent = f(st.q[1]);
      $('.lf-math-note').innerHTML = st.note;
      $('.lf-math-goal').innerHTML = goalList(goals(w), st.aim === 0 ? 'Now pick the street and do it again.' : '');
      $('.lf-math-out').innerHTML = '"It" becomes a blend of the four words in those proportions. It is now <strong>' + Math.round(out[0] * 100) + '% animal-like</strong> and <strong>' + Math.round(out[1] * 100) + '% street-like</strong>.';
      return w;
    }
    function put(q) { st.q = q.slice(); $('.lf-math-s0').value = q[0]; $('.lf-math-s1').value = q[1]; }
    function slider(i, label) {
      return { t: 'label', a: { class: 'lf-field' }, c: [
        { t: 'span', c: [label + ' ', { t: 'strong', a: { class: 'lf-math-q' + i }, c: '' }] },
        { t: 'input', a: { type: 'range', class: 'lf-math-s' + i, min: -1, max: 3, step: 0.1, value: st.q[i], oninput: function (e) { st.q[i] = +e.target.value; st.note = ''; compute(); } } }
      ] };
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-math lf-build' }, c: [
      title('Step 1. Pick what "it" should mean'),
      LF.chips(['The animal', 'The street'], function (it, i) { st.aim = i; st.note = ''; compute(); }, { active: 0, toggle: true }),
      title('Step 2. Set what "it" is looking for'),
      { t: 'div', a: { class: 'lf-two' }, c: [slider(0, 'First number:'), slider(1, 'Second number:')] },
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        button('Give me a hint', function () { st.note = noteBox('Hint', firstHint(goals(compute()))); compute(); }),
        button('Show a solution', function () { put(AIMS[st.aim].sol); st.note = noteBox('One solution', AIMS[st.aim].why); compute(); }),
        button('Start over', function () { put([0, 0]); st.note = ''; compute(); })] },
      { t: 'div', a: { class: 'lf-math-note', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-math-goal', 'aria-live': 'polite' }, c: '' },
      title('The arithmetic'),
      { t: 'div', a: { class: 'lf-scroll' }, c: { t: 'table', a: { class: 'lf-math-tbl' }, c: [
        { t: 'thead', c: { t: 'tr', c: [{ t: 'th', c: 'Word' }, { t: 'th', c: 'Its key' }, { t: 'th', c: 'Match' }, { t: 'th', c: 'Attention' }, { t: 'th', c: '' }] } },
        { t: 'tbody', c: '' }
      ] } },
      { t: 'p', a: { class: 'lf-math-out' }, c: '' },
      { t: 'p', a: { class: 'lf-note' }, c: 'Match = (first × first + second × second) ÷ √2. A step called softmax then turns the four matches into percentages that add up to 100.' }
    ] });
    compute();
  });
})();

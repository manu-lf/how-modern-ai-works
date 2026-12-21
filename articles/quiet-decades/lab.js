// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (The Quiet Decades lab)
 *   #lab-fuzzy    a plain fan with fixed limits against a fuzzy one, over an hour of drifting temperature
 *   #lab-hmm      a hidden Markov model: guess hidden machine states from sensor readings (Viterbi)
 *   #lab-bayes    a blocked-word list against a naive Bayes filter trained on a few messages
 *   #lab-classic  a fixed limit, nearest neighbors, a decision tree and a margin line on the same card payments
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 * Every method here runs for real in the page, on small examples written for this lab.
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);
  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function bar(label, v, extra) {
    return '<div class="lf-bar-row"><span class="lf-bar-lbl">' + label + '</span><span class="lf-bar"><span style="width:' + (v * 100).toFixed(1) + '%"></span></span><span class="lf-bar-val">' + (extra || pct(v)) + '</span></div>';
  }

  // ====================================================================
  // 1. Fuzzy fan controller
  // ====================================================================
  function tri(x, a, b, c) { return x <= a || x >= c ? 0 : x <= b ? (x - a) / (b - a) : (c - x) / (c - b); }
  function cold(t) { return t <= 16 ? 1 : t >= 22 ? 0 : (22 - t) / 6; }
  function warm(t) { return tri(t, 18, 24, 30); }
  function hot(t) { return t <= 26 ? 0 : t >= 32 ? 1 : (t - 26) / 6; }
  // The plain fan: three speeds with a fixed limit between each.
  function plainFan(t) { return t < 20 ? 0 : t < 28 ? 50 : 100; }
  function fuzzyFan(t) {
    var c = cold(t), w = warm(t), h = hot(t);
    return (w * 50 + h * 100) / (c + w + h);
  }
  // One hour of a room that drifts about a degree either side of the chosen temperature.
  function hour(t) {
    var out = [];
    for (var m = 0; m <= 60; m++) out.push(t + 0.8 * Math.sin(m * 2 * Math.PI / 12) + 0.25 * Math.sin(m * 1.9));
    return out;
  }
  function fanChart(temps) {
    var X = function (m) { return 34 + m * 5.2; }, Y = function (v) { return 118 - v; };
    var step = '', smooth = '';
    temps.forEach(function (t, m) {
      var p = plainFan(t);
      step += m ? 'H' + X(m).toFixed(1) + 'V' + Y(p) : 'M' + X(0) + ' ' + Y(p);
      smooth += (m ? 'L' : 'M') + X(m).toFixed(1) + ' ' + Y(fuzzyFan(t)).toFixed(1);
    });
    var grid = [0, 50, 100].map(function (v) {
      return '<line x1="34" x2="346" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#ddd"/><text x="28" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#555">' + v + '%</text>';
    }).join('');
    return '<svg viewBox="0 0 360 145" style="display:block;width:100%;max-width:560px;height:auto" role="img" aria-label="Fan speed over one hour. The plain fan is a stepped line and the fuzzy fan is a smooth one.">' + grid +
      '<path d="' + step + '" fill="none" stroke="#777" stroke-width="1.8" stroke-dasharray="4 3"/><path d="' + smooth + '" fill="none" stroke="#038E43" stroke-width="2.5"/>' +
      '<text x="34" y="138" font-size="11" fill="#555">now</text><text x="346" y="138" text-anchor="end" font-size="11" fill="#555">an hour later</text></svg>';
  }
  onLab('fuzzy', function (el) {
    var st = { t: 28 };
    function render() {
      var m = { cold: cold(st.t), warm: warm(st.t), hot: hot(st.t) }, fan = fuzzyFan(st.t), temps = hour(st.t);
      var changes = temps.filter(function (t, i) { return i && plainFan(t) !== plainFan(temps[i - 1]); }).length;
      var sp = temps.map(fuzzyFan), lo = Math.round(Math.min.apply(null, sp)), hi = Math.round(Math.max.apply(null, sp));
      el.querySelector('.lf-fz-t').textContent = st.t.toFixed(1) + ' °C';
      el.querySelector('.lf-fz-hour').innerHTML = '<div class="lf-panel-title">Fan speed over the next hour, as the room drifts about a degree either way</div>' + fanChart(temps) +
        '<p class="lf-note"><strong>Dashed gray:</strong> plain fan. <strong>Solid green:</strong> fuzzy fan.</p>' +
        '<p>' + (changes ? 'The plain fan switched speed <strong>' + changes + ' times</strong> in the hour, by half its full power each time.' : 'The plain fan did not switch at all, because the room stayed clear of its limits.') +
        (hi - lo > 1 ? ' The fuzzy fan moved gradually between ' + lo + '% and ' + hi + '%.' : ' The fuzzy fan held steady at about ' + hi + '%.') + '</p>';
      el.querySelector('.lf-fz-in').innerHTML = '<div class="lf-panel-title">How far ' + st.t.toFixed(1) + ' °C belongs to each group</div>' +
        bar('Cold', m.cold) + bar('Warm', m.warm) + bar('Hot', m.hot);
      el.querySelector('.lf-fz-out').innerHTML = '<div class="lf-panel-title">Each rule counts as much as it is true</div>' +
        '<p class="lf-mono">if cold, fan off (0%) &times; ' + m.cold.toFixed(2) + '<br>if warm, fan medium (50%) &times; ' + m.warm.toFixed(2) + '<br>if hot, fan high (100%) &times; ' + m.hot.toFixed(2) + '</p>' +
        bar('Fuzzy fan', fan / 100, Math.round(fan) + '%') + bar('Plain fan', plainFan(st.t) / 100, plainFan(st.t) + '%') +
        '<p class="lf-note">The fuzzy speed is the average of the three rules, weighted by how true each one is.</p>';
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-fuzzy' }, c: [
      { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: ['Room temperature: ', { t: 'strong', a: { class: 'lf-fz-t' }, c: '' }] },
        { t: 'input', a: { type: 'range', min: 12, max: 36, step: 0.5, value: st.t, oninput: function (e) { st.t = +e.target.value; render(); } } }] },
      { t: 'div', a: { class: 'lf-fz-hour' }, c: '' },
      { t: 'div', a: { class: 'lf-two' }, c: [{ t: 'div', a: { class: 'lf-fz-in' }, c: '' }, { t: 'div', a: { class: 'lf-fz-out' }, c: '' }] }
    ] });
    render();
  });

  // ====================================================================
  // 2. Hidden Markov model: a machine is Idle, Running or Faulty (hidden).
  // We only see a vibration reading each minute: low, medium or high.
  // ====================================================================
  var STATES = ['Idle', 'Running', 'Faulty'], OBS = ['low', 'medium', 'high'];
  var START = [0.6, 0.35, 0.05];
  var TRANS = [[0.80, 0.18, 0.02], [0.10, 0.82, 0.08], [0.05, 0.15, 0.80]];
  var EMIT = [[0.80, 0.18, 0.02], [0.15, 0.70, 0.15], [0.05, 0.25, 0.70]];
  function viterbi(seq) {
    var V = [START.map(function (p, s) { return Math.log(p) + Math.log(EMIT[s][seq[0]]); })], back = [];
    for (var t = 1; t < seq.length; t++) {
      var row = [], bk = [];
      for (var s = 0; s < 3; s++) {
        var best = -Infinity, arg = 0;
        for (var r = 0; r < 3; r++) { var v = V[t - 1][r] + Math.log(TRANS[r][s]); if (v > best) { best = v; arg = r; } }
        row.push(best + Math.log(EMIT[s][seq[t]])); bk.push(arg);
      }
      V.push(row); back.push(bk);
    }
    var last = V[V.length - 1], cur = last.indexOf(Math.max.apply(null, last)), path = [cur];
    for (var i = back.length - 1; i >= 0; i--) { cur = back[i][cur]; path.unshift(cur); }
    return path;
  }
  function naive(seq) { return seq.map(function (o) { var b = 0; for (var s = 1; s < 3; s++) if (EMIT[s][o] > EMIT[b][o]) b = s; return b; }); }
  var PRESETS = {
    'One noisy reading': [0, 0, 0, 0, 2, 0, 0, 0, 1, 1, 1, 1],
    'A fault developing': [1, 1, 1, 2, 1, 2, 2, 2, 1, 2, 2, 2],
    'A normal shift': [0, 0, 1, 1, 1, 2, 1, 1, 1, 0, 0, 0]
  };
  // How many separate times a guess goes into "faulty", which is how often it would call maintenance.
  function alarms(path) { return path.filter(function (v, i) { return v === 2 && path[i - 1] !== 2; }).length; }
  function times(n) { return n === 0 ? 'would not call maintenance' : 'would call maintenance ' + (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'); }
  onLab('hmm', function (el) {
    var st = { seq: PRESETS['One noisy reading'].slice() };
    function cells(arr, names, cls) {
      return arr.map(function (v, i) { return '<span class="lf-tok ' + cls + ' lf-hmm-' + names[v].toLowerCase() + '" data-i="' + i + '">' + names[v] + '</span>'; }).join('');
    }
    function render() {
      var vit = viterbi(st.seq), nai = naive(st.seq);
      el.querySelector('.lf-hmm-obs').innerHTML = '<span class="lf-label">Reading</span><div class="lf-toks">' + st.seq.map(function (o, i) {
        return '<button type="button" class="lf-tok lf-hmm-o' + o + '" data-i="' + i + '">' + OBS[o] + '</button>'; }).join('') + '</div>';
      el.querySelector('.lf-hmm-naive').innerHTML = '<span class="lf-label">One reading at a time</span><div class="lf-toks">' + cells(nai, STATES, '') + '</div>';
      el.querySelector('.lf-hmm-vit').innerHTML = '<span class="lf-label">Hidden Markov model</span><div class="lf-toks">' + cells(vit, STATES, '') + '</div>';
      var a = alarms(nai), b = alarms(vit);
      el.querySelector('.lf-hmm-note').innerHTML = 'Judging one reading at a time <strong>' + times(a) + '</strong>. The hidden Markov model <strong>' + times(b) + '</strong>.';
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-hmm' }, c: [
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Example' },
        LF.chips(Object.keys(PRESETS), function (it, i) { st.seq = PRESETS[Object.keys(PRESETS)[i]].slice(); render(); }, { active: 0, toggle: true })] },
      { t: 'p', a: { class: 'lf-note' }, c: 'One reading a minute, left to right. Click a reading to change it.' },
      { t: 'div', a: { class: 'lf-align-row lf-hmm-obs' }, c: '' },
      { t: 'div', a: { class: 'lf-align-row lf-hmm-naive' }, c: '' },
      { t: 'div', a: { class: 'lf-align-row lf-hmm-vit' }, c: '' },
      { t: 'p', a: { class: 'lf-hmm-note' }, c: '' },
      { t: 'details', a: { class: 'lf-aside' }, c: [{ t: 'summary', c: [{ t: 'span', a: { class: 'lf-aside-kicker' }, c: 'Model' }, ' The probabilities it uses'] },
        { t: 'div', a: { class: 'lf-aside-body' }, c: [
          { t: 'p', c: 'Each minute a machine stays in the same state about 80 percent of the time. Idle machines mostly read low, running machines medium, and faulty machines high, with some overlap. The model uses the Viterbi method to find the single most likely sequence of hidden states behind all the readings at once. Speech recognizers did the same thing with sounds in place of vibration and words in place of machine states.' }] }] }
    ] });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.lf-hmm-obs .lf-tok'); if (!b) return;
      var i = +b.getAttribute('data-i'); st.seq[i] = (st.seq[i] + 1) % 3; render();
    });
    render();
  });

  // ====================================================================
  // 3. Naive Bayes spam filter
  // ====================================================================
  var TRAIN = [
    ['spam', 'Win a free prize now, click here to claim your reward'],
    ['spam', 'Limited offer: cheap loans, act now, no credit check'],
    ['spam', 'Your account has won a cash prize, claim it today'],
    ['spam', 'Free gift card for you, click the link now'],
    ['ham', 'Can we move the project review to Thursday afternoon?'],
    ['ham', 'Here is the draft statement of work for your review'],
    ['ham', 'The client call is at 10, I will send the agenda'],
    ['ham', 'Please review the invoice and the timeline before Friday']
  ];
  function words(t) { return (t.toLowerCase().match(/[a-z']+/g) || []).filter(function (w) { return w.length > 2; }); }
  // The hand-written alternative: block any message with one of these words.
  var BLOCKED = ['free', 'prize', 'click', 'loans'];
  var SAMPLES = {
    'A colleague': 'Are you free Thursday to review the project timeline?',
    'Spam, reworded': 'You have won a cash reward, act now',
    'A new kind of spam': 'Please confirm the invoice, your payment details are overdue'
  };
  onLab('bayes', function (el) {
    var st = { text: SAMPLES['A colleague'], extra: [] };
    function model() {
      var c = { spam: {}, ham: {} }, n = { spam: 0, ham: 0 }, docs = { spam: 0, ham: 0 }, vocab = {};
      TRAIN.concat(st.extra).forEach(function (d) {
        docs[d[0]]++;
        words(d[1]).forEach(function (w) { c[d[0]][w] = (c[d[0]][w] || 0) + 1; n[d[0]]++; vocab[w] = 1; });
      });
      return { c: c, n: n, docs: docs, V: Object.keys(vocab).length };
    }
    function score() {
      var m = model(), ws = words(st.text), total = m.docs.spam + m.docs.ham;
      var ls = Math.log(m.docs.spam / total), lh = Math.log(m.docs.ham / total), rows = [];
      ws.forEach(function (w) {
        var ps = ((m.c.spam[w] || 0) + 1) / (m.n.spam + m.V), ph = ((m.c.ham[w] || 0) + 1) / (m.n.ham + m.V);
        ls += Math.log(ps); lh += Math.log(ph);
        rows.push([w, ps / (ps + ph)]);
      });
      var p = 1 / (1 + Math.exp(lh - ls));
      return { p: p, rows: rows };
    }
    function render() {
      var r = score();
      el.querySelector('.lf-nb-words').innerHTML = '<div class="lf-panel-title">How spam-like each word is, learned from the examples</div>' +
        (r.rows.length ? r.rows.map(function (x) { return bar(esc(x[0]), x[1]); }).join('') : '<p class="lf-note">Type a message to score it.</p>');
      var hit = words(st.text).filter(function (w) { return BLOCKED.indexOf(w) >= 0; });
      el.querySelector('.lf-nb-verdict').innerHTML = '<strong>Blocked-word list:</strong> ' + (hit.length ? 'spam folder, because it contains &quot;' + esc(hit[0]) + '&quot;.' : 'delivered, because no blocked word appears.') +
        '<br><strong>Learned filter:</strong> ' + (r.p > 0.5 ? 'spam folder' : 'delivered') + ', with a ' + pct(r.p) + ' chance of spam, from ' + (TRAIN.length + st.extra.length) + ' example messages.';
    }
    function teach(label) { if (words(st.text).length) { st.extra.push([label, st.text]); render(); } }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-bayes' }, c: [
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Message' },
        LF.chips(Object.keys(SAMPLES), function (it, i) { st.text = SAMPLES[Object.keys(SAMPLES)[i]]; el.querySelector('textarea').value = st.text; render(); }, { active: 0, toggle: true })] },
      { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: 'Edit it, or type your own' },
        { t: 'textarea', a: { rows: 2, oninput: function (e) { st.text = e.target.value; render(); } }, c: st.text }] },
      { t: 'p', a: { class: 'lf-nb-verdict' }, c: '' },
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: function () { teach('spam'); } }, c: 'Mark as spam' },
        { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { teach('ham'); } }, c: 'Mark as not spam' },
        { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { st.extra = []; render(); } }, c: 'Forget corrections' }] },
      { t: 'div', a: { class: 'lf-nb-words' }, c: '' },
      { t: 'details', a: { class: 'lf-aside' }, c: [{ t: 'summary', c: [{ t: 'span', a: { class: 'lf-aside-kicker' }, c: 'Data' }, ' The eight training messages'] },
        { t: 'div', a: { class: 'lf-aside-body' }, c: { t: 'ul', c: TRAIN.map(function (d) { return { t: 'li', c: [{ t: 'strong', c: d[0] === 'spam' ? 'Spam: ' : 'Not spam: ' }, d[1]] }; }) } }] }
    ] });
    render();
  });

  // ====================================================================
  // 4. Three classic learners on the same points
  // ====================================================================
  var START_PTS = [[-0.7, 0.6, 1], [-0.5, 0.8, 1], [-0.3, 0.4, 1], [-0.8, 0.2, 1], [0.6, 0.9, 1], [-0.2, 0.9, 1], [0.25, 0.45, 1],
    [0.6, -0.5, 0], [0.4, -0.2, 0], [0.8, -0.8, 0], [0.2, -0.7, 0], [0.8, 0.3, 0], [-0.1, -0.4, 0], [0.5, -0.9, 0]];
  function knn(pts, x, y) {
    var d = pts.map(function (p) { return [(p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y), p[2]]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3);
    return d.reduce(function (a, b) { return a + b[1]; }, 0) / d.length;
  }
  function gini(ps) { if (!ps.length) return 0; var p = ps.filter(function (q) { return q[2]; }).length / ps.length; return 2 * p * (1 - p); }
  function grow(ps, depth) {
    var p1 = ps.length ? ps.filter(function (q) { return q[2]; }).length / ps.length : 0.5;
    if (depth === 0 || ps.length < 2 || p1 === 0 || p1 === 1) return { leaf: p1 };
    var best = null;
    [0, 1].forEach(function (ax) {
      ps.forEach(function (q) {
        var th = q[ax], L = ps.filter(function (r) { return r[ax] <= th; }), R = ps.filter(function (r) { return r[ax] > th; });
        if (!L.length || !R.length) return;
        var g = (L.length * gini(L) + R.length * gini(R)) / ps.length;
        // Put the split halfway to the next point, so no point sits on the boundary.
        var next = Math.min.apply(null, R.map(function (r) { return r[ax]; }));
        if (!best || g < best.g) best = { g: g, ax: ax, th: (th + next) / 2, L: L, R: R };
      });
    });
    if (!best) return { leaf: p1 };
    return { ax: best.ax, th: best.th, l: grow(best.L, depth - 1), r: grow(best.R, depth - 1) };
  }
  function treeAt(t, x, y) { while (t.leaf == null) t = (t.ax ? y : x) <= t.th ? t.l : t.r; return t.leaf; }
  function treeText(t, pad) {
    pad = pad || '';
    if (t.leaf != null) return (t.leaf >= 0.5 ? 'genuine' : 'fraud') + '\n';
    return 'is "' + (t.ax ? 'usual for customer' : 'amount') + '" ' + Math.round((t.th + 1.2) / 2.4 * 100) + ' or less?\n' +
      pad + '  yes: ' + treeText(t.l, pad + '  ') + pad + '  no: ' + treeText(t.r, pad + '  ');
  }
  // A linear classifier trained to keep a margin (hinge loss), in the spirit of a support vector machine.
  function linear(pts) {
    var w = [0, 0], b = 0, lam = 0.01;
    for (var ep = 1; ep <= 400; ep++) {
      var eta = 1 / (lam * ep * 20 + 10);
      pts.forEach(function (p) {
        var yv = p[2] ? 1 : -1, m = yv * (w[0] * p[0] + w[1] * p[1] + b);
        w[0] -= eta * (lam * w[0] - (m < 1 ? yv * p[0] : 0)); w[1] -= eta * (lam * w[1] - (m < 1 ? yv * p[1] : 0)); b += eta * (m < 1 ? yv : 0);
      });
    }
    return function (x, y) { return 1 / (1 + Math.exp(-4 * (w[0] * x + w[1] * y + b))); };
  }
  // The hand-written alternative: one limit on the amount, and nothing else.
  var LIMIT = 0.15;
  onLab('classic', function (el) {
    var st = { method: 0, cls: 1, pts: START_PTS.map(function (p) { return p.slice(); }), depth: 5 };
    var cv;
    var NAMES = ['Fixed limit', 'Nearest neighbors', 'Decision tree', 'Margin line (SVM-style)'];
    function render() {
      var f, info = '';
      if (st.method === 0) { f = function (x) { return x <= LIMIT ? 1 : 0; }; info = 'Block every payment over a set amount. It ignores everything else we know about the customer.'; }
      else if (st.method === 1) { f = function (x, y) { return knn(st.pts, x, y); }; info = 'A new payment takes the vote of the three past payments most like it. There is no training, only memory.'; }
      else if (st.method === 2) { var t = grow(st.pts, st.depth); f = function (x, y) { return treeAt(t, x, y); }; info = 'It works out its own yes or no questions, one measurement at a time, so its regions are boxes. You can read its reasoning below.'; el.querySelector('.lf-cl-tree').textContent = treeText(t); }
      else { f = linear(st.pts); info = 'One straight line that uses both measurements, placed to leave as much room as it can on each side.'; }
      el.querySelector('.lf-cl-tree').hidden = st.method !== 2;
      var W = cv.width, H = cv.height, ctx = cv.getContext('2d'), img = ctx.createImageData(W, H);
      for (var py = 0; py < H; py += 4) for (var px = 0; px < W; px += 4) {
        var v = f((px / W) * 2.4 - 1.2, 1.2 - (py / H) * 2.4) >= 0.5 ? 1 : 0;
        for (var dy = 0; dy < 4; dy++) for (var dx = 0; dx < 4; dx++) { var i = ((py + dy) * W + px + dx) * 4; img.data[i] = v ? 196 : 250; img.data[i + 1] = v ? 232 : 250; img.data[i + 2] = v ? 210 : 250; img.data[i + 3] = 255; }
      }
      ctx.putImageData(img, 0, 0);
      st.pts.forEach(function (p) {
        ctx.beginPath(); ctx.arc(((p[0] + 1.2) / 2.4) * W, ((1.2 - p[1]) / 2.4) * H, 7, 0, Math.PI * 2);
        ctx.fillStyle = p[2] ? '#038E43' : '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = p[2] ? '#038E43' : '#777'; ctx.stroke();
      });
      var right = st.pts.filter(function (p) { return (f(p[0], p[1]) >= 0.5 ? 1 : 0) === p[2]; }).length;
      el.querySelector('.lf-cl-info').innerHTML = '<strong>' + NAMES[st.method] + ':</strong> ' + info + ' It gets <strong>' + right + ' of ' + st.pts.length + '</strong> past payments right.';
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-classic' }, c: [
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Method' },
        LF.chips(NAMES, function (it, i) { st.method = i; render(); }, { active: 0, toggle: true })] },
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Click adds' },
        LF.chips(['A genuine payment', 'A fraud'], function (it, i) { st.cls = i === 0 ? 1 : 0; }, { active: 0, toggle: true }),
        { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { st.pts = START_PTS.map(function (p) { return p.slice(); }); render(); } }, c: 'Reset' }] },
      { t: 'div', a: { class: 'lf-row' }, c: [
        { t: 'button', a: { class: 'lf-btn', type: 'button', onclick: function () { if (!st.pts.some(function (p) { return p[3]; })) st.pts.push([0.3, -0.45, 1, 1]); render(); } }, c: 'Add one odd payment' }] },
      { t: 'div', a: { class: 'lf-nn-grid' }, c: [
        { t: 'canvas', a: { width: 300, height: 300, class: 'lf-nn-cv lf-cl-cv', 'aria-label': 'Past card payments by amount, left to right, and how usual they are for the customer, bottom to top. The region each method would approve is shaded green.' } },
        { t: 'div', c: [{ t: 'p', a: { class: 'lf-cl-info' }, c: '' }, { t: 'pre', a: { class: 'lf-cl-tree', hidden: 'hidden' }, c: '' }] }
      ] },
      { t: 'p', a: { class: 'lf-note' }, c: 'Left to right: small to large amount. Bottom to top: unusual to usual for this customer. Green dots were genuine and white dots were fraud. The method approves anything in the green area.' }
    ] });
    cv = el.querySelector('canvas');
    cv.addEventListener('click', function (e) {
      var r = cv.getBoundingClientRect();
      st.pts.push([((e.clientX - r.left) / r.width) * 2.4 - 1.2, 1.2 - ((e.clientY - r.top) / r.height) * 2.4, st.cls]); render();
    });
    render();
  });
})();
